import { mapRegionLabel, taiwanAliases } from './geography.ts'
import { randomUUID } from 'node:crypto'
import type { Pool, PoolClient } from 'pg'
import { applyRegistryChange, registryMetadata, RegistryValidation, VersionConflict, type RegistryChange } from './registry.ts'
import { transaction } from './db.ts'
import { completeDocument } from './model.ts'
import { courseWeights } from './atlasCourseModel.ts'
import { knownTopic, otherTopic, resolveTopic, topicAliases } from './topics.ts'
import type { Document, DocumentInput, DocumentStatus, Facet, Filters, ListFilters } from './model.ts'

type DocumentRow = {
  id: string
  title: string
  original_title: string
  revision: number
  source_name: string
  source_url: string
  source_type: string
  region: string
  category: string
  topic: Document['topic']
  evidence_locator: string
  evidence_source_url: string | null
  publish_date: string | null
  collected_at: Date | string
  summary: string
  excerpt: string
  analysis: string
  status: DocumentStatus
  legacy_id: number | null
}

type Facets = { regions: Facet[]; categories: Facet[]; topics: Facet[]; sourceTypes: Facet[] }
type Analytics = Omit<Facets, 'sourceTypes'> & {
  total: number
  latestCollectedAt: Date | string | null
  months: Facet[]
  businessStages: Facet[]
  topicYears: { topic: string; first: number; last: number }[]
}

const columns = `id, title, source_name, source_url, source_type, region, category,
  original_title, revision, to_char(publish_date, 'YYYY-MM-DD') AS publish_date, collected_at, summary, excerpt, analysis, status, legacy_id, topic, evidence_locator, evidence_source_url`

function mapDocument(row: DocumentRow): Document {
  return {
    id: row.id,
    title: row.title,
    originalTitle: row.original_title,
    revision: row.revision ?? undefined,
    sourceName: row.source_name,
    sourceUrl: row.source_url,
    sourceType: row.source_type,
    region: row.region,
    category: row.category,
    topic: row.topic,
    evidenceLocator: row.evidence_locator,
    evidenceSourceUrl: row.evidence_source_url,
    publishDate: row.publish_date,
    collectedAt: new Date(row.collected_at).toISOString(),
    summary: row.summary,
    excerpt: row.excerpt,
    analysis: row.analysis,
    status: row.status,
    legacyId: row.legacy_id,
  }
}

function present(doc: Document) {
  return { ...doc, topic: resolveTopic(doc.category, doc.topic), topicConfirmed: Boolean(doc.topic || knownTopic(doc.category)) }
}

export class IncompletePublication extends Error {}

const topicLookup = JSON.stringify(Object.fromEntries(topicAliases))

function baseFilter(filters: Filters, status?: DocumentStatus) {
  const values: (string | string[] | number)[] = []
  const param = (value: string | string[] | number) => `$${values.push(value)}`
  const where: string[] = []
  const topicColumn = `COALESCE(topic, (${param(topicLookup)}::jsonb ->> category), ${param(otherTopic)})`
  if (status) where.push(`status = ${param(status)}`)
  if (filters.keyword) where.push(`EXISTS (SELECT 1 FROM atlas_public_keyword_evidence e
    WHERE e.document_id = documents.id AND e.term = ${param(filters.keyword)})`)
  if (filters.dateFrom) where.push(`publish_date >= ${param(filters.dateFrom)}::date`)
  if (filters.dateTo) where.push(`publish_date <= ${param(filters.dateTo)}::date`)
  if (filters.q && mapRegionLabel(filters.q) === '中国台湾') {
    // A regional alias is exact metadata. In running text the English phrase also occurs in references to the PRC.
    const textAliases = taiwanAliases.filter(label => label !== 'twn' && label !== 'republic of china')
    where.push(`(lower(btrim(region)) = ANY(${param(taiwanAliases)}::text[]) OR EXISTS (
      SELECT 1 FROM unnest(${param(textAliases)}::text[]) alias
      WHERE strpos(lower(concat_ws(' ', title, original_title, summary, excerpt, analysis, source_name, ${topicColumn})), alias) > 0))`)
  } else if (filters.q) {
    const terms = param(filters.q.toLowerCase().split(/\s+/))
    where.push(`NOT EXISTS (SELECT 1 FROM unnest(${terms}::text[]) term
      WHERE strpos(lower(concat_ws(' ', title, original_title, summary, excerpt, analysis, source_name, region, category, ${topicColumn})), term) = 0)`)
  }
  const dimensions = {
    topic: filters.topic ? `resolved_topic = ${param(filters.topic)}` : 'TRUE',
    region: filters.region
      ? mapRegionLabel(filters.region) === '中国台湾'
        ? `lower(btrim(region)) = ANY(${param(taiwanAliases)}::text[])`
        : `region = ${param(filters.region)}`
      : 'TRUE',
    category: filters.category ? `category = ${param(filters.category)}` : 'TRUE',
    source_type: filters.sourceType ? `source_type = ${param(filters.sourceType)}` : 'TRUE',
  }
  return { values, param, topicColumn, where: where.join(' AND ') || 'TRUE', dimensions }
}

export async function listDocuments(pool: Pool | PoolClient, filters: ListFilters, status?: DocumentStatus) {
  const { values, param, topicColumn, where, dimensions } = baseFilter(filters, status)
  const page = filters.page ?? 1
  const pageSize = filters.pageSize ?? 20
  const publicationOrder = {
    'published-desc': 'publish_date DESC NULLS LAST, ',
    'published-asc': 'publish_date ASC NULLS LAST, ',
  }
  const order = (filters.sort ? publicationOrder[filters.sort] : '') + 'collected_at DESC, id DESC'
  const limit = param(pageSize)
  const offset = param((page - 1) * pageSize)
  const { region, category, topic, source_type: sourceType } = dimensions

  const result = await pool.query<{ items: DocumentRow[]; total: number; facets: Facets }>(`WITH base AS (
    SELECT *, ${topicColumn} AS resolved_topic FROM documents WHERE ${where}
  ), filtered AS (
    SELECT * FROM base WHERE ${region} AND ${category} AND ${topic} AND ${sourceType}
  ), page_items AS (
    SELECT ${columns} FROM filtered ORDER BY ${order} LIMIT ${limit} OFFSET ${offset}
  ) SELECT
    COALESCE((SELECT json_agg(page_items ORDER BY ${order}) FROM page_items), '[]') AS items,
    (SELECT count(*)::int FROM filtered) AS total,
    json_build_object(
      'regions', COALESCE((SELECT json_agg(f ORDER BY count DESC, label) FROM
        (SELECT region AS label, count(*)::int FROM base WHERE ${category} AND ${topic} AND ${sourceType} GROUP BY region) f), '[]'),
      'categories', COALESCE((SELECT json_agg(f ORDER BY count DESC, label) FROM
        (SELECT category AS label, count(*)::int FROM base WHERE ${region} AND ${topic} AND ${sourceType} GROUP BY category) f), '[]'),
      'topics', COALESCE((SELECT json_agg(f ORDER BY count DESC, label) FROM
        (SELECT resolved_topic AS label, count(*)::int FROM base WHERE ${region} AND ${category} AND ${sourceType} GROUP BY resolved_topic) f), '[]'),
      'sourceTypes', COALESCE((SELECT json_agg(f ORDER BY count DESC, label) FROM
        (SELECT source_type AS label, count(*)::int FROM base WHERE ${region} AND ${category} AND ${topic} GROUP BY source_type) f), '[]')
    ) AS facets`, values)

  const row = result.rows[0]
  return { items: row.items.map(row => present(mapDocument(row))), total: row.total, page, pageSize, facets: row.facets }
}

export async function getAnalytics(pool: Pool, filters: Filters): Promise<Analytics> {
  const { values, topicColumn, where, dimensions } = baseFilter(filters, 'published')
  const { region, category, topic, source_type: sourceType } = dimensions
  const result = await pool.query<Analytics>(`WITH base AS (
    SELECT *, ${topicColumn} AS resolved_topic FROM documents WHERE ${where}
  ), filtered AS (
    SELECT * FROM base WHERE ${region} AND ${category} AND ${topic} AND ${sourceType}
  ) SELECT
    count(*)::int AS total, max(collected_at) AS "latestCollectedAt",
    COALESCE((SELECT json_agg(b ORDER BY label) FROM (SELECT to_char(publish_date, 'YYYY-MM') AS label,
      count(*)::int FROM filtered WHERE publish_date IS NOT NULL GROUP BY 1) b), '[]') AS months,
    COALESCE((SELECT json_agg(span ORDER BY topic) FROM (
      SELECT resolved_topic AS topic, extract(year FROM min(publish_date))::int AS first,
        extract(year FROM max(publish_date))::int AS last
      FROM filtered WHERE publish_date IS NOT NULL GROUP BY resolved_topic
    ) span), '[]') AS "topicYears",
    COALESCE((SELECT json_agg(b ORDER BY count DESC, label) FROM
      (SELECT region AS label, count(*)::int FROM filtered GROUP BY region) b), '[]') AS regions,
    COALESCE((SELECT json_agg(b ORDER BY count DESC, label) FROM
      (SELECT category AS label, count(*)::int FROM filtered GROUP BY category) b), '[]') AS categories,
    COALESCE((SELECT json_agg(b ORDER BY count DESC, label) FROM
      (SELECT e.business_stage AS label, count(DISTINCT e.document_id)::int AS count
       FROM filtered f JOIN atlas_public_keyword_evidence e ON e.document_id = f.id
       WHERE NULLIF(btrim(e.business_stage), '') IS NOT NULL GROUP BY e.business_stage) b), '[]') AS "businessStages",
    COALESCE((SELECT json_agg(b ORDER BY count DESC, label) FROM
      (SELECT resolved_topic AS label, count(*)::int FROM filtered GROUP BY resolved_topic) b), '[]') AS topics
    FROM filtered`, values)
  const row = result.rows[0]
  return { ...row, latestCollectedAt: row.latestCollectedAt && new Date(row.latestCollectedAt).toISOString() }
}

export async function getAtlasGeography(pool: Pool, filters: Filters) {
  const { values, topicColumn, where, dimensions } = baseFilter(filters, 'published')
  const { region, category, topic, source_type: sourceType } = dimensions
  const result = await pool.query<{ region: string; topic: string; count: number }>(`WITH base AS (
    SELECT region, category, source_type, ${topicColumn} AS resolved_topic FROM documents WHERE ${where}
  )
  SELECT region, resolved_topic AS topic, count(*)::int AS count FROM base
  WHERE ${region} AND ${category} AND ${topic} AND ${sourceType}
  GROUP BY region, resolved_topic ORDER BY region, resolved_topic`, values)
  return result.rows
}

export async function getDocument(pool: Pool, id: string, publishedOnly: boolean): Promise<Document | null> {
  // A1 still reads its frozen catalogue before the registry migration.
  const readable = columns.replace('original_title, revision,',
    "COALESCE(to_jsonb(documents)->>'original_title','') AS original_title, (to_jsonb(documents)->>'revision')::int AS revision,")
  const result = await pool.query<DocumentRow>(`SELECT ${readable} FROM documents
    WHERE id = $1 AND ($2::boolean = false OR status = 'published')`, [id, publishedOnly])
  return result.rows[0] ? present(mapDocument(result.rows[0])) : null
}

const courseRiskJoin = `r.document_id = d.id AND r.legacy_id = d.legacy_id AND
  r.matched_source_url = d.source_url AND r.matched_publish_date IS NOT DISTINCT FROM d.publish_date`

export async function getAtlasRisk(pool: Pool, filters: Filters) {
  const { values, topicColumn, where, dimensions } = baseFilter(filters, 'published')
  const { region, category, topic, source_type: sourceType } = dimensions
  const result = await pool.query(`WITH base AS (
    SELECT *, ${topicColumn} AS resolved_topic FROM documents WHERE ${where}
  ), filtered AS (
    SELECT * FROM base WHERE ${region} AND ${category} AND ${topic} AND ${sourceType}
  ), groups AS (
    SELECT CASE WHEN grouping(d.region)=1 THEN NULL ELSE d.region END AS label,
      count(d.id)::int AS total, count(r.document_id)::int AS tagged,
      count(*) FILTER (WHERE r.level='高')::int AS high,
      count(*) FILTER (WHERE r.level='中')::int AS medium,
      count(*) FILTER (WHERE r.level='低')::int AS low,
      (count(d.id)-count(r.document_id))::int AS unassessed,
      round(avg(CASE r.level WHEN '高' THEN 3 WHEN '中' THEN 2 WHEN '低' THEN 1 END)*33)::int AS "mapIndex",
      round(avg(r.score))::int AS "courseScore"
    FROM filtered d LEFT JOIN atlas_course_risk r ON ${courseRiskJoin}
    GROUP BY GROUPING SETS ((d.region), ())
  ) SELECT
    (SELECT to_jsonb(groups)-'label' FROM groups WHERE label IS NULL) AS overall,
    COALESCE((SELECT jsonb_agg(groups ORDER BY total DESC,label) FROM groups WHERE label IS NOT NULL),'[]') AS regions`,values)
  return {model:'legacy-course-vue-06e241c',weights:courseWeights,...result.rows[0]}
}

export async function getAtlasRiskRecord(pool:Pool,id:string) {
  const result=await pool.query(`SELECT r.legacy_id AS "legacyId", r.source_revision AS "sourceRevision",
    r.original_region AS "originalRegion", r.original_country AS "originalCountry",
    r.original_source_url AS "originalSourceUrl", r.original_publish_date::text AS "originalPublishDate",
    r.level,r.rationale,r.legal,r.financial,r.operational,r.reputation,r.score
    FROM documents d JOIN atlas_course_risk r ON ${courseRiskJoin}
    WHERE d.id=$1 AND d.status='published'`,[id])
  return result.rows[0]??null
}

const documentValues = (doc: Document) => [
  doc.id, doc.title, doc.sourceName, doc.sourceUrl, doc.sourceType, doc.region, doc.category,
  doc.publishDate, doc.collectedAt, doc.summary, doc.excerpt, doc.analysis, doc.status, doc.legacyId, doc.topic, doc.evidenceLocator, doc.evidenceSourceUrl, doc.originalTitle,
]

export async function insertDocument(client: PoolClient, doc: Document, skipExisting = false) {
  const result = await client.query<DocumentRow>(`INSERT INTO documents (
      id, title, source_name, source_url, source_type, region, category, publish_date,
      collected_at, summary, excerpt, analysis, status, legacy_id, topic, evidence_locator, evidence_source_url, original_title
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
    ${skipExisting ? 'ON CONFLICT DO NOTHING' : ''} RETURNING ${columns}`, documentValues(doc))
  return result.rows[0] ? mapDocument(result.rows[0]) : null
}

type AuditAction = 'create' | 'update' | 'publish' | 'withdraw' | 'archive' | 'grant' | 'revoke'

async function audit(client: PoolClient, action: AuditAction, before: (Document & { registry?: unknown }) | null, after: Document & { registry?: unknown }) {
  await client.query(`INSERT INTO document_audit(document_id, action, before_document, after_document)
    VALUES ($1,$2,$3,$4)`, [after.id, action, before, after])
}

export async function createDocument(pool: Pool, input: DocumentInput) {
  return transaction(pool, async (client) => {
    const document = completeDocument(input, randomUUID(), 'draft', null)
    const saved = (await insertDocument(client, document))!
    await audit(client, 'create', null, saved)
    return present(saved)
  })
}

export async function importDocuments(pool: Pool, inputs: DocumentInput[]) {
  return transaction(pool, async (client) => {
    let created = 0
    for (const input of inputs) {
      const draft = completeDocument(input, randomUUID(), 'draft', null)
      const inserted = await insertDocument(client, draft, true)
      if (!inserted) continue
      await audit(client, 'create', null, inserted)
      created += 1
    }
    return { created, skipped: inputs.length - created }
  })
}

export async function reviseDocument(
  pool: Pool,
  id: string,
  change: { action: 'update'; fields: Partial<DocumentInput>; registry?: RegistryChange } | { action: 'publish' | 'withdraw' | 'archive' },
  expectedRevision: number,
) {
  return transaction(pool, async (client) => {
    const current = await client.query<DocumentRow>(`SELECT ${columns} FROM documents WHERE id = $1 FOR UPDATE`, [id])
    if (!current.rows[0]) return null
    const before = mapDocument(current.rows[0])
    if (before.revision !== expectedRevision) throw new VersionConflict()
    const registry = change.action === 'update' ? change.registry : undefined
    const [previous] = await registryMetadata(client,[id],true)
    if (change.action === 'withdraw' && before.status !== 'published')
      throw new RegistryValidation('仅已发布文献可以撤回。')
    const status = change.action === 'publish' ? 'published' : change.action === 'archive' ? 'archived' :
      change.action === 'withdraw' ? 'draft' : before.status
    if (change.action !== 'update' && before.status === status) return {...present(before),registry:previous}
    const after: Document = change.action === 'update' ? { ...before, ...change.fields } : { ...before, status }
    // Changes to indexed material also require checking the new source revision.
    const wordsChanged = registry?.keywords !== undefined && (registry.keywords.length !== previous.keywords.length ||
      registry.keywords.some(row => !previous.keywords.some(old => old.term === row.term && old.kind === row.kind &&
        old.basis === row.basis && old.locator === row.locator && old.sourceUrl === row.sourceUrl)))
    if (after.status === 'published' && registry?.check && registry.check.state !== 'excerpt-verified') after.status = 'draft'

    if (change.action === 'publish') {
      const missing = [
        previous.sourceState !== 'excerpt-verified' && '当前资料版本的摘录核验',
        !after.topic && !knownTopic(after.category) && '一级主题',
        !after.analysis.trim() && '课程分析',
        (!after.evidenceLocator.trim() || (!after.excerpt.trim() && !after.summary.trim())) && '原文摘录或核实摘要及出处定位',
      ].filter(Boolean)
      if (missing.length) throw new IncompletePublication(`发布前请补齐：${missing.join('、')}。`)
    }

    const written = await client.query<DocumentRow & {source_revision:number}>(`UPDATE documents SET title=$2, source_name=$3, source_url=$4, source_type=$5,
      region=$6, category=$7, publish_date=$8, collected_at=$9, summary=$10, excerpt=$11,
      analysis=$12, status=$13, legacy_id=$14, topic=$15, evidence_locator=$16, evidence_source_url=$17, original_title=$18, source_revision=source_revision+$19, updated_at=now() WHERE id=$1
      RETURNING ${columns}, source_revision`, [...documentValues(after),wordsChanged ? 1 : 0])
    const saved = mapDocument(written.rows[0])
    if (registry) await applyRegistryChange(client, saved, written.rows[0].source_revision, registry, previous.keywords)
    const [next] = await registryMetadata(client,[id],true)
    await audit(client, registry?.authorization?.decision ?? change.action,
      {...before,registry:previous}, {...saved,registry:next})
    return {...present(saved),registry:next}
  })
}


export async function listAudit(pool: Pool, page = 1, pageSize = 10) {
  const result = await pool.query<{ items: { id: string; action: AuditAction; documentId: string; documentTitle: string; createdAt: Date }[]; total: number }>(`
    WITH page_items AS (
      SELECT id, action, document_id AS "documentId", after_document->>'title' AS "documentTitle", created_at AS "createdAt"
      FROM document_audit ORDER BY id DESC LIMIT $1 OFFSET $2
    )
    SELECT COALESCE((SELECT json_agg(json_build_object(
      'id', id::text, 'action', action, 'documentId', "documentId", 'documentTitle', COALESCE("documentTitle", "documentId"), 'createdAt', "createdAt"
    ) ORDER BY id DESC) FROM page_items), '[]') AS items,
    (SELECT count(*)::int FROM document_audit) AS total`, [pageSize, (page - 1) * pageSize])
  return { ...result.rows[0], page, pageSize }
}

type EvidenceFields = Pick<Document, 'summary' | 'excerpt' | 'analysis' | 'evidenceLocator'>
type ReviewedEvidence = { id: string; sourceUrl: string; evidenceSourceUrl?: string | null } & EvidenceFields

function evidencePatch(doc: Document, evidence: ReviewedEvidence) {
  const patch: Partial<EvidenceFields & Pick<Document, 'evidenceSourceUrl'>> = {}
  if (!doc.analysis.trim() && evidence.analysis) patch.analysis = evidence.analysis
  if (!doc.summary.trim() && evidence.summary) patch.summary = evidence.summary

  // A locator must stay attached to the text it was checked against.
  if (evidence.excerpt && evidence.evidenceLocator && (!doc.excerpt.trim() || doc.excerpt === evidence.excerpt)
      && (!doc.evidenceLocator.trim() || doc.evidenceLocator === evidence.evidenceLocator)
      && (!doc.evidenceSourceUrl || doc.evidenceSourceUrl === evidence.evidenceSourceUrl)) {
    if (!doc.excerpt.trim()) patch.excerpt = evidence.excerpt
    if (!doc.evidenceLocator.trim()) patch.evidenceLocator = evidence.evidenceLocator
    if (!doc.evidenceSourceUrl && evidence.evidenceSourceUrl) patch.evidenceSourceUrl = evidence.evidenceSourceUrl
  } else if (!evidence.excerpt && !doc.excerpt.trim() && !doc.evidenceLocator.trim()
      && evidence.evidenceLocator && evidence.summary && (patch.summary || doc.summary === evidence.summary)) {
    patch.evidenceLocator = evidence.evidenceLocator
    if (!doc.evidenceSourceUrl && evidence.evidenceSourceUrl) patch.evidenceSourceUrl = evidence.evidenceSourceUrl
  }
  return patch
}

export async function backfillEvidence(pool: Pool, reviewed: ReviewedEvidence[], apply: boolean, all = false) {
  const byId = new Map(reviewed.map(item => [item.id, item]))
  return transaction(pool, async client => {
    const result = await client.query<DocumentRow>(`SELECT ${columns} FROM documents
      ${all ? '' : "WHERE status = 'published'"} ORDER BY id ${apply ? 'FOR UPDATE' : ''}`)
    const review = []
    for (const row of result.rows) {
      const before = mapDocument(row)
      const evidence = byId.get(before.id)
      const matched = evidence?.sourceUrl === before.sourceUrl
      const patch = matched ? evidencePatch(before, evidence) : {}
      const fields = Object.keys(patch)
      const after = { ...before, ...patch }
      if (apply && fields.length) {
        const saved = await client.query<DocumentRow>(`UPDATE documents SET summary=$2, excerpt=$3, analysis=$4,
          evidence_locator=$5, evidence_source_url=$6, updated_at=now() WHERE id=$1 RETURNING ${columns}`,
        [after.id, after.summary, after.excerpt, after.analysis, after.evidenceLocator, after.evidenceSourceUrl])
        await audit(client, 'update', before, mapDocument(saved.rows[0]))
      }
      const gaps = [
        !after.analysis.trim() && 'analysis',
        !after.excerpt.trim() && 'excerpt',
        !after.evidenceLocator.trim() && 'evidenceLocator',
      ].filter(Boolean)
      review.push({ id: before.id, status: before.status, verifiedSourceMatch: matched, fields, gaps })
    }
    return review
  })
}
