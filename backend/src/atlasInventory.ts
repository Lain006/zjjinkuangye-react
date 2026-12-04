import { createPool, transaction } from './db.ts'

const optional = [
  'atlas_course_risk','atlas_research_records','atlas_keyword_evidence','document_source_checks',
  'document_ai_authorizations','document_audit','admin_sessions','lens_calls',
] as const

async function main() {
  const pool = createPool()
  try {
    const result = await transaction(pool, async db => {
      await db.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY')
      const schema = (await db.query(`
        SELECT table_name AS name, array_agg(column_name ORDER BY ordinal_position) AS columns
        FROM information_schema.columns WHERE table_schema=current_schema() GROUP BY table_name ORDER BY table_name`
      )).rows
      const names = new Set(schema.map(row => row.name))
      const migrations = names.has('schema_migrations') ? (await db.query(
        'SELECT filename FROM schema_migrations ORDER BY filename')).rows : []
      const documents = (await db.query(`SELECT id,legacy_id,title,status,source_url,region,category,publish_date,
        to_jsonb(d)->>'topic' AS topic,to_jsonb(d)->>'source_revision' AS source_revision
        FROM documents d ORDER BY status,id`)).rows
      const totals: Record<string, number | null> = {}
      for (const table of optional) {
        totals[table] = names.has(table) ? (await db.query<{count: number}>(
          'SELECT COUNT(*)::int AS count FROM '+table)).rows[0].count : null
      }
      const publicIndex = names.has('atlas_public_keyword_evidence') ? (await db.query(`
        SELECT count(*)::int AS edges,count(DISTINCT document_id)::int AS documents,count(DISTINCT term)::int AS terms,
          (SELECT COUNT(*)::int FROM (SELECT DISTINCT a.term AS first,b.term AS second
            FROM atlas_public_keyword_evidence a JOIN atlas_public_keyword_evidence b
            ON a.document_id=b.document_id AND a.term<b.term) pairs) AS pairs
        FROM atlas_public_keyword_evidence`)).rows[0] : null
      const authorization = names.has('document_ai_authorizations') ? (await db.query(`
        SELECT count(*) FILTER (WHERE a.includes_reviewed_index)::int AS course,
          count(*) FILTER (WHERE NOT a.includes_reviewed_index)::int AS other
        FROM documents d
        CROSS JOIN LATERAL (SELECT * FROM document_ai_authorizations WHERE document_id=d.id ORDER BY id DESC LIMIT 1) a
        CROSS JOIN LATERAL (SELECT * FROM document_source_checks WHERE document_id=d.id ORDER BY id DESC LIMIT 1) c
        WHERE d.status='published' AND a.decision='grant' AND c.state='excerpt-verified'
          AND d.source_revision=a.source_revision AND d.source_revision=c.source_revision`)).rows[0] : null
      return {migrations,schema,documents,totals,publicIndex,authorization}
    })
    console.log(JSON.stringify(result,null,2))
  } finally { await pool.end() }
}

await main().catch(() => {
  console.error('Read-only inventory failed. Check the database connection and catalogue read permissions.')
  process.exitCode = 1
})
