import type { PoolClient } from 'pg'
import { createPool, transaction } from './db.ts'
import { topicAliases } from './topics.ts'

// R6 accepted IDs. QA rows, sessions and audit snapshots are deliberately outside this import.
const acceptedIds = [
  ...[1,3,4,5,6,7,8,9,10,11,12,13,16,17,19,20,21,22,23,24,25,26,27,28,29,30,31].map(n => 'legacy-'+n),
  '00f2aa77-0c4e-47cc-8663-96dc95917eb2','7e57b9ce-eccc-42d4-9c13-5285d4238fab',
  '86607266-c541-463d-97f1-a1f0a14d503a','d6fc57e6-b1d8-42c2-9cd5-f2cd2e37c3a1','esdm-press-418-2024',
]

const tables = {
  documents: { owner: 'id', keys: ['id'], generated: [] },
  atlas_course_risk: { owner: 'document_id', keys: ['document_id'], generated: [] },
  atlas_research_records: { owner: 'document_id', keys: ['document_id'], generated: [] },
  atlas_keyword_evidence: { owner: 'document_id', keys: ['document_id','term'], generated: [] },
  document_source_checks: { owner: 'document_id', keys: ['document_id'], generated: ['id'] },
  document_ai_authorizations: { owner: 'document_id', keys: ['document_id'], generated: ['id'] },
} as const
type Table = keyof typeof tables
type Row = Record<string, unknown>

async function readRows(db: PoolClient, table: Table, id: string): Promise<Row[]> {
  const {owner, keys, generated} = tables[table]
  const order = generated.length ? 'id' : keys.join(',')
  const { rows } = await db.query<{data: Row}>(
    'SELECT to_jsonb(t) - $2::text[] AS data FROM ' + table + ' t WHERE ' + owner + '=$1 ORDER BY ' + order,
    [id, generated],
  )
  return rows.map(row => row.data)
}

async function insertRows(db: PoolClient, table: Table, rows: Row[]) {
  for (const row of rows) {
    const fields = Object.keys(row).map(key => {
      if (!/^[a-z_]+$/.test(key)) throw new Error('Unexpected source field')
      return '"' + key + '"'
    }).join(',')
    await db.query('INSERT INTO ' + table + '(' + fields + ') SELECT ' + fields +
      ' FROM jsonb_populate_record(NULL::' + table + ', $1::jsonb)', [JSON.stringify(row)])
  }
}

function sameDocument(left: Row, right: Row, ignoreRevision = false) {
  const ignored = new Set(['updated_at', ...(ignoreRevision ? ['revision','source_revision','ai_evidence_changed'] : [])])
  return Object.keys(left).length === Object.keys(right).length &&
    Object.keys(left).every(key => ignored.has(key) || left[key] === right[key] ||
      (key === 'topic' && sameDerivedTopic(left,right)))
}

// The old API returned an effective topic even when the actual database field was NULL.
function sameDerivedTopic(target: Row, source: Row) {
  return target.topic === null && typeof target.category === 'string' && typeof source.topic === 'string' &&
    target.category === source.category && topicAliases.get(target.category) === source.topic
}

// Observed on the public Render detail on 2026-12-04. The current draft keeps the route URL.
const beforeNickelSplit = {
  title:'印尼能源与矿产资源部——《2025-2035年镍矿下游产业发展路线图》',
  status:'published',publish_date:'2025-05-12',summary:'',
  excerpt:'meningkatkan nilai tambah melalui hilirisasi nikel',
  evidence_locator:'印尼能源与矿产资源部 2024 年第418号新闻稿，正文第1段（同主题官方补证）',
  evidence_source_url:'https://www.esdm.go.id/id/media-center/arsip-berita/hilirisasi-nikel-hasilkan-nilai-tambah-industri-baterai-kendaraan-listrik',
  analysis:'把镍矿、冶炼与电池材料项目画成产业链，比较各节点的加工能力、能耗、环境许可和配套投资。引文仅核实印尼能源与矿产资源部推动镍产业下游增值的表述，旧编目所指2025—2035路线图的具体版本和时间表仍待核对。',
}
const pressId = 'esdm-press-418-2024'

function equivalentRelated(table: Table, current: Row[], source: Row[]) {
  const normalized = (rows: Row[]) => rows.map(row => {
    // Migration 007 independently records the same digest-based historical decision in each database.
    if (typeof row.basis !== 'string' || !row.basis.startsWith('沿用 E2-Final 逐篇公开摘录授权清册')) return row
    if (table === 'document_source_checks' && row.state === 'excerpt-verified') {
      const {checked_at: _checked, ...decision} = row
      return decision
    }
    if (table === 'document_ai_authorizations' && row.decision === 'grant' && row.includes_reviewed_index) {
      const {decided_at: _decided, ...decision} = row
      return decision
    }
    return row
  })
  return JSON.stringify(normalized(current)) === JSON.stringify(normalized(source))
}

async function findCollisions(to: PoolClient, row: Row) {
  return (await to.query<{data: Row}>(
    'SELECT to_jsonb(d) AS data FROM documents d WHERE id=$1 OR source_url=$2 OR legacy_id=$3 ORDER BY id',
    [row.id,row.source_url,row.legacy_id],
  )).rows.map(result => result.data)
}

function checkedEndpoint(value: string | undefined) {
  if (!value) throw new Error('Database connection is required')
  const url = new URL(value)
  if (!['postgresql:', 'postgres:'].includes(url.protocol) || url.searchParams.has('options')) {
    throw new Error('Unexpected connection parameters')
  }
  return url
}

async function main() {
  const args = process.argv.slice(2)
  const apply = args.includes('--apply')
  const splitNickel = args.includes('--split-reviewed-nickel')
  if (args.some(arg => arg !== '--apply' && arg !== '--split-reviewed-nickel')) throw new Error('Unknown argument')
  const sourceUrl = checkedEndpoint(process.env.ATLAS_SOURCE_DATABASE_URL)
  const targetUrl = checkedEndpoint(process.env.DATABASE_URL)
  const isLocal = targetUrl.hostname === '127.0.0.1'
  if (sourceUrl.hostname !== '127.0.0.1' || sourceUrl.pathname !== '/atlas_five_final_acceptance_qa' ||
      (isLocal && !/^\/atlas_p1_[a-z0-9_]+$/.test(targetUrl.pathname)) ||
      (!isLocal && (process.env.ATLAS_STAGING_HOST !== targetUrl.hostname ||
        !targetUrl.hostname.endsWith('.neon.tech') || targetUrl.searchParams.get('sslmode') !== 'verify-full'))) {
    throw new Error('Expected the frozen local source and an explicitly identified isolated target')
  }
  const source = createPool(sourceUrl.href)
  const target = createPool(targetUrl.href)
  try {
    const result = await transaction(source, async from => {
      await from.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY')
      await from.query("SET LOCAL TIME ZONE 'UTC'")
      return transaction(target, async to => {
        if (!apply) await to.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY')
        else {
          await to.query('SELECT pg_advisory_xact_lock(2011403839)')
          // Prevent a concurrent catalogue write from changing the replay plan.
          await to.query('LOCK TABLE documents, atlas_course_risk, atlas_research_records, atlas_keyword_evidence, document_source_checks, document_ai_authorizations IN SHARE ROW EXCLUSIVE MODE')
        }
        await to.query("SET LOCAL TIME ZONE 'UTC'")
        const plan: {id: string; title: unknown; state: unknown; operation: string; details?: string[]; derivedTopicPreserved?: boolean}[] = []
        const targetOnly = (await to.query<{id:string; status:string}>(
          'SELECT id,status FROM documents WHERE NOT (id=ANY($1)) ORDER BY id', [acceptedIds],
        )).rows
        for (const id of acceptedIds) {
          const [candidate] = await readRows(from,'documents',id)
          if (!candidate || candidate.status !== (id === 'legacy-31' ? 'draft' : 'published')) {
            throw new Error('Source catalogue differs from the accepted release')
          }
          const collisions = await findCollisions(to,candidate)
          const [existing] = collisions
          const entry = {id, title:candidate.title, state:candidate.status, operation:'unchanged', details:[] as string[],
            ...(existing && sameDerivedTopic(existing,candidate) ? {derivedTopicPreserved:true} : {})}
          plan.push(entry)
          let reviewedSplit = false
          if (existing && (collisions.length !== 1 || !sameDocument(existing,candidate,id === 'legacy-31'))) {
            if (splitNickel && id === 'legacy-31' && collisions.length === 1 &&
                sameDocument(existing,{...candidate,...beforeNickelSplit},true) &&
                existing.source_revision === 1 && !existing.ai_evidence_changed &&
                !(await readRows(to,'document_source_checks',id)).length &&
                !(await readRows(to,'document_ai_authorizations',id)).length) {
              const [press] = await readRows(from,'documents',pressId)
              const news = await findCollisions(to,press)
              // A competing press record must be reviewed before withdrawing the legacy item.
              if (press.status === 'published' && press.source_url === beforeNickelSplit.evidence_source_url && !news.length) {
                reviewedSplit = true
              }
            }
            if (!reviewedSplit) {
              entry.operation = 'conflict'
              entry.details.push('documents: ' + collisions.map(row => row.id).join(', '))
              continue
            }
          }
          const pending: {table: Table; rows: Row[]}[] = []
          for (const table of Object.keys(tables) as Table[]) {
            if (table === 'documents') continue
            const sourceRows = await readRows(from,table,id)
            const rows = id === 'legacy-31' && table === 'document_source_checks' ?
              sourceRows.map(row => row.state === 'link-dead' && row.source_revision === candidate.source_revision ?
                {...row,source_revision: reviewedSplit ? 2 : existing?.source_revision ?? candidate.source_revision} : row) :
              sourceRows
            const current = await readRows(to,table,id)
            if (!current.length) {
              if (rows.length) pending.push({table,rows})
            } else if (!equivalentRelated(table,current,rows)) {
              entry.details.push(table)
            }
          }
          if (entry.details.length) {
            entry.operation = 'conflict'
            continue
          }
          if (reviewedSplit) {
            entry.operation = 'reviewed-nickel-split'
            if (apply) {
              const { rows: [changed] } = await to.query<{data: Row}>(`
                UPDATE documents SET status='draft',title=$2,summary=$3,publish_date=NULL,
                excerpt='',evidence_locator='',evidence_source_url=NULL,analysis='',updated_at=now()
                WHERE id=$1 RETURNING to_jsonb(documents) AS data`, [id,candidate.title,candidate.summary])
              await to.query("INSERT INTO document_audit(document_id,action,before_document,after_document) VALUES ($1,'withdraw',$2,$3)",
                [id,JSON.stringify(existing),JSON.stringify({...changed.data,migration:'P1 reviewed nickel split'})])
            }
          } else if (!collisions.length) {
            entry.operation = 'insert'
            if (apply) {
              await insertRows(to,'documents',[candidate])
              await to.query("INSERT INTO document_audit(document_id,action,after_document) VALUES ($1,'create',$2)",
                [id,JSON.stringify({...candidate, migration:'P1 accepted Atlas catalogue'})])
            }
          } else if (pending.length) entry.operation = 'add-related'
          if (apply) for (const {table,rows} of pending) await insertRows(to,table,rows)
        }
        return {apply, targetOnly, plan}
      })
    })
    console.log(JSON.stringify(result,null,2))
    if (result.plan.some(entry => entry.operation === 'conflict')) process.exitCode = 2
  } finally {
    await Promise.all([source.end(),target.end()])
  }
}

await main().catch(() => {
  console.error('Atlas reconciliation failed. Verify the isolated target identity, schema, source and permissions.')
  process.exitCode = 1
})
