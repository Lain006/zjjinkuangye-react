import { readFile } from 'node:fs/promises'
import { z } from 'zod'
import { createPool } from '../../backend/src/db.ts'
import { getDocument } from '../../backend/src/documents.ts'

// Fixed acceptance databases. Never inherit a deployment URL from the environment.
const cluster = 'postgresql://postgres@127.0.0.1:55461/'
const testDatabase = 'atlas_registry_a1_qa'
const draftId = 'legacy-31'
const releaseId = 'esdm-press-418-2024'
const ids = [draftId, releaseId, 'legacy-29', 'legacy-28', 'legacy-27', 'legacy-20']
const readOnly = '?options=-c%20default_transaction_read_only%3Don'
const approvalProfile = new URL('../../.local/lens/verified-groq.json', import.meta.url)
const profileSchema = z.object({publicIds: z.array(z.string().min(1))})

export async function setupExerciseDatabase() {
  const maintenance = createPool(cluster + 'postgres')
  try {
    const exists = await maintenance.query('SELECT 1 FROM pg_database WHERE datname = $1', [testDatabase])
    if (!exists.rowCount) {
      try { await maintenance.query('CREATE DATABASE atlas_registry_a1_qa TEMPLATE template0') }
      catch (error) { if (error.code !== '42P04') throw error }
    }
  } finally { await maintenance.end() }
  const qa = createPool(cluster + testDatabase)
  try {
    if ((await qa.query('SELECT current_database() AS name')).rows[0].name !== testDatabase) {
      throw new Error('测试库不匹配。')
    }
    await qa.query(`CREATE TABLE IF NOT EXISTS registry_a1_proof (
      id text PRIMARY KEY CHECK(id='registry-a1-proof'),
      state text NOT NULL CHECK(state IN ('ready','archived')),
      revision integer NOT NULL DEFAULT 0 CHECK(revision>=0),
      note text NOT NULL DEFAULT '' CHECK(length(note)<=300)
    )`)
    await qa.query(`INSERT INTO registry_a1_proof(id,state) VALUES('registry-a1-proof','ready') ON CONFLICT DO NOTHING`)
  } finally { await qa.end() }
}

export function openDatabases() {
  return { catalogue: createPool(cluster + 'atlas_shared' + readOnly), qa: createPool(cluster + testDatabase) }
}

function checkSources(documents, reviews) {
  const [draft, news] = documents
  const review = reviews.find(row=>row.document_id===releaseId)?.after_document
  const original = reviews.find(row=>row.document_id===draftId)?.after_document
  if (documents.some(doc => !doc) || draft.status !== 'draft' || draft.publishDate || draft.excerpt ||
      draft.evidenceLocator || draft.evidenceSourceUrl || draft.sourceUrl !== original?.source_url ||
      draft.title !== original?.title || news.status !== 'published' || !review ||
      !news.excerpt || !news.evidenceLocator || !['title','sourceName','sourceUrl','publishDate','excerpt',
        'evidenceLocator','evidenceSourceUrl'].every(key => news[key] === review[key])) {
    throw new Error('印尼来源记录与已核对的两件卷宗不一致。')
  }
  if (documents.slice(2).some(doc => doc.status !== 'published' || !doc.excerpt || !doc.evidenceLocator)) {
    throw new Error('授权复核材料的公开状态或原文定位已发生变化。')
  }
}

export async function readDossiers(catalogue) {
  const {publicIds} = profileSchema.parse(JSON.parse(await readFile(approvalProfile,'utf8')))
  const approved = new Set(publicIds)
  const client = await catalogue.connect()
  try {
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY')
    const {rows:[identity]} = await client.query(`SELECT current_database() AS db, current_setting('transaction_read_only') AS mode`)
    if (identity.db !== 'atlas_shared' || identity.mode !== 'on') throw new Error('未连接隔离只读馆藏。')
    const documents = []
    for (const id of ids) documents.push(await getDocument(client,id,false))
    const {rows: reviews} = await client.query(`SELECT DISTINCT ON (document_id) document_id,after_document FROM document_audit
      WHERE (document_id=$1 AND action='publish') OR (document_id=$2 AND action='update'
        AND after_document->>'status'='draft' AND before_document->>'status'='published')
      ORDER BY document_id,id`,[releaseId,draftId])
    checkSources(documents, reviews)
    const {rows: keywords} = await client.query(`SELECT document_id,term FROM atlas_public_keyword_evidence
      WHERE document_id=ANY($1) ORDER BY term`,[ids])
    await client.query('COMMIT')
    return documents.map(doc => {
      const {id,title,sourceName,sourceUrl,sourceType,region,topic,publishDate,summary,excerpt,
        evidenceLocator,evidenceSourceUrl,status} = doc
      return {id,title,sourceName,sourceUrl,sourceType,region,topic,publishDate,summary,excerpt,
        evidenceLocator,evidenceSourceUrl,status,keywords:keywords.filter(k=>k.document_id===id).map(k=>k.term),
        sourceState:id===draftId?'original-unconfirmed':id===releaseId?'verified-release':'located-excerpt',
        aiState:status!=='published'?'ineligible':approved.has(id)?'excerpt-only':'pending'}
    })
  } catch(error) {
    await client.query('ROLLBACK')
    throw error
  } finally { client.release() }
}

const proofColumns = 'id,state,revision,note'
export async function readExercise(qa) {
  const result = await qa.query(`SELECT ${proofColumns} FROM registry_a1_proof WHERE id='registry-a1-proof'`)
  if (!result.rows[0]) throw new Error('测试签缺失。')
  return result.rows[0]
}

const revision = z.number().int().nonnegative().max(2147483646)
export const exerciseInput = z.discriminatedUnion('action', [
  z.strictObject({action:z.literal('archive'),revision}),
  z.strictObject({action:z.literal('restore'),revision}),
  z.strictObject({action:z.literal('edit'),revision,note:z.string().trim().max(300).refine(text=>!text.includes('\0'))}),
])

export async function saveExercise(qa, input) {
  // Conditional single-row updates make a stale tab harmless without locking the catalogue.
  const change = input.action === 'edit'
    ? { next:'ready', expected:'ready', note:input.note }
    : { next:input.action==='archive'?'archived':'ready', expected:input.action==='archive'?'ready':'archived', note:null }
  const result = await qa.query(`UPDATE registry_a1_proof SET state=$1, note=COALESCE($2,note), revision=revision+1
    WHERE id='registry-a1-proof' AND revision=$3 AND state=$4 RETURNING ${proofColumns}`,
    [change.next,change.note,input.revision,change.expected])
  return result.rows[0] ?? null
}
