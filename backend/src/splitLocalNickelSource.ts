import { readFile } from 'node:fs/promises'
import { z } from 'zod'
import { createPool, transaction } from './db.ts'
import { insertDocument } from './documents.ts'
import { completeDocument, seedDocument } from './model.ts'

// A one-off catalogue correction for the isolated Atlas acceptance database.
const pool = createPool('postgresql://postgres@127.0.0.1:55461/atlas_shared')
try {
  const seed = z.array(seedDocument).parse(JSON.parse(await readFile(
    new URL('../data/seed.json', import.meta.url), 'utf8')))
  const pending = seed.find(row => row.legacyId === 31)
  const release = seed.find(row => row.id === 'esdm-press-418-2024')
  if (!pending || !release || pending.status !== 'draft' || release.status !== 'published') {
    throw new Error('Expected separate route and press release seed records')
  }
  const news = completeDocument(release, 'esdm-press-418-2024', 'published', null)
  const result = await transaction(pool, async client => {
    if ((await client.query('SELECT current_database() AS name')).rows[0].name !== 'atlas_shared') {
      throw new Error('Unexpected catalogue database')
    }
    const {rows:[old]} = await client.query(
      'SELECT d.*, to_jsonb(d) AS snapshot FROM documents d WHERE id=$1 FOR UPDATE', ['legacy-31'])
    if (!old || old.legacy_id !== 31 || old.source_url !== pending.sourceUrl) {
      throw new Error('Historical catalogue record differs from the expected source')
    }
    const {rows:[existing]} = await client.query('SELECT * FROM documents WHERE id=$1', [news.id])
    if (old.status === 'draft' && old.title === pending.title && !old.excerpt && !old.evidence_source_url &&
      existing?.status === 'published' && existing.source_url === news.sourceUrl && existing.excerpt === news.excerpt) {
      return 'already applied'
    }
    if (existing || old.status !== 'published' || old.evidence_source_url !== news.sourceUrl || old.excerpt !== news.excerpt) {
      throw new Error('Catalogue state differs from the reviewed split')
    }
    const {rows:[changed]} = await client.query(`UPDATE documents SET status='draft',title=$2,summary=$3,
      publish_date=NULL,excerpt='',evidence_locator='',evidence_source_url=NULL,analysis='',updated_at=now()
      WHERE id=$1 RETURNING to_jsonb(documents) AS snapshot`, ['legacy-31', pending.title, pending.summary])
    const inserted = await insertDocument(client, news)
    if (!inserted) throw new Error('Press release was not inserted')
    await client.query(`INSERT INTO document_audit(document_id,action,before_document,after_document)
      VALUES ($1,'update',$2,$3),($4,'publish',NULL,$5)`,
    ['legacy-31',old.snapshot,changed.snapshot,news.id,inserted])
    return 'applied'
  })
  console.log('Local nickel catalogue split:', result)
} finally {
  await pool.end()
}
