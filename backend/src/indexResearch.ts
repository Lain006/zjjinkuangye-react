import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { z } from 'zod'
import { createPool, transaction } from './db.ts'

const revision = '06e241c051702d3d02b219ed16a640fe23a7c443'
const sourcePath = 'src/data/complianceDocs.json'
const blobSha256 = '1606e90fd2c2bf14185031d742771e06698c261d49dd53116c2669b45c46791d'
const legacyDocument = z.object({
  id: z.number().int().positive(), keywords: z.array(z.string().trim().min(1).max(80)),
  sourceUrl: z.url(), publishDate: z.iso.date(), businessStage: z.string().trim().min(1),
})
const sourceDocument = z.object({
  id: z.string(), sourceUrl: z.url(), date: z.iso.date(), evidenceUrl: z.url().optional(),
  passages: z.array(z.object({ terms: z.array(z.string().min(1).max(80)), quote: z.string(), locator: z.string() })),
})
type Identity = { id: string; legacyId: number | null; date: string; sourceUrl: string }
type Legacy = z.infer<typeof legacyDocument>
type Edge = { kind: 'source-index' | 'legacy-index'; url: string; basis: string; locator: string }

function identifiesLegacy(row: Identity, old: Legacy) {
  // The Indonesian catalogue entry points to a different, supporting press release.
  if (old.id === 31 || old.id !== row.legacyId) return false
  if (old.id === 1) return row.date === '2020-06-01' && old.publishDate === row.date
    && old.sourceUrl === 'https://www.gov.cn/zhengce/202203/content_3635449.htm'
    && row.sourceUrl === 'https://app.www.gov.cn/govdata/gov/202006/01/459230/article.html'
  if (new URL(old.sourceUrl).href !== row.sourceUrl) return false
  if (row.date === old.publishDate) return true
  // The SAFE release dated March 13 corroborates the corrected date of this republication.
  return old.id === 5 && row.date === '2025-03-13' && old.publishDate === '2025-03-01'
}

async function main() {
  const repository = process.argv[2]
  if (!repository) throw new Error('Pass the path to the read-only Vue repository.')
  const database = new URL(process.env.DATABASE_URL ?? '')
  if (database.hostname !== '127.0.0.1' || database.port !== '55461' || database.pathname !== '/atlas_shared'
    || database.search || database.hash) throw new Error('E1 indexing requires local port 55461 and atlas_shared.')
  const bytes = execFileSync('git', ['-C', repository, 'show', revision + ':' + sourcePath])
  if (createHash('sha256').update(bytes).digest('hex') !== blobSha256) throw new Error('Legacy blob mismatch.')
  const originalText = bytes.toString('utf8')
  const originals = z.array(legacyDocument).parse(JSON.parse(originalText))
  const keywordLines = originalText.split('\n').flatMap((line, i) => /^\s*"keywords":/.test(line) ? [i + 1] : [])
  if (keywordLines.length !== originals.length) throw new Error('Missing keyword locators.')
  const legacyRecords = new Map(originals.map((old, index) => [old.id, { old, line: keywordLines[index] }]))
  const reviewed = z.array(sourceDocument).parse(JSON.parse(await readFile(
    new URL('../data/research-passages.json', import.meta.url), 'utf8')))
  const passages = new Map(reviewed.map(record => [record.id, record]))
  const pool = createPool()
  try {
    await transaction(pool, async client => {
      await client.query('SELECT pg_advisory_xact_lock(15531005)')
      const rows = await client.query<Identity>(`SELECT id, legacy_id AS "legacyId",
        publish_date::text AS date, source_url AS "sourceUrl" FROM documents FOR SHARE`)
      // These two private index tables are entirely derived from the fixed sources above.
      await client.query('DELETE FROM atlas_research_records')
      for (const row of rows.rows) {
        const origin = row.legacyId === null ? undefined : legacyRecords.get(row.legacyId)
        const edges = new Map<string, Edge>()
        let stage: string | null = null
        if (origin && identifiesLegacy(row, origin.old)) {
          stage = origin.old.businessStage
          for (const term of origin.old.keywords) edges.set(term, {
            kind: 'legacy-index', basis: `固定课程编目第 ${origin.old.id} 条将「${term}」列入关键词。`,
            locator: `06e241c · 记录 ${origin.old.id} · keywords · 第 ${origin.line} 行`,
            url: `https://github.com/Lain006/zjjinkuangye/blob/${revision}/${sourcePath}#L${origin.line}`,
          })
        }
        const source = passages.get(row.id)
        if (source && source.sourceUrl === row.sourceUrl && source.date === row.date) {
          for (const entry of source.passages) {
            for (const term of entry.terms) {
              if (!entry.quote.includes(term)) throw new Error('Source term missing from registered passage.')
              edges.set(term, { kind: 'source-index', basis: entry.quote,
                url: source.evidenceUrl ?? source.sourceUrl, locator: entry.locator })
            }
          }
        }
        if (!edges.size) continue
        await client.query(`INSERT INTO atlas_research_records
          (document_id, matched_legacy_id, matched_source_url, matched_publish_date, business_stage)
          VALUES ($1,$2,$3,$4,$5)`, [row.id, row.legacyId, row.sourceUrl, row.date, stage])
        for (const [term, edge] of edges) await client.query(`INSERT INTO atlas_keyword_evidence
          (document_id,term,kind,basis,source_url,locator) VALUES ($1,$2,$3,$4,$5,$6)`,
        [row.id, term, edge.kind, edge.basis, edge.url, edge.locator])
      }
    })
    console.log((await pool.query(`SELECT count(*)::int AS edges, count(DISTINCT term)::int AS keywords,
      count(DISTINCT document_id)::int AS documents FROM atlas_public_keyword_evidence`)).rows[0])
  } finally {
    await pool.end()
  }
}

await main().catch(error => { console.error(error instanceof Error ? error.message : 'Indexing failed.'); process.exitCode = 1 })
