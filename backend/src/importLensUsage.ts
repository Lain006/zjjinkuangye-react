import { DatabaseSync } from 'node:sqlite'
import { createPool, transaction } from './db.ts'

async function main() {
  const [path, source, mode, ...extra] = process.argv.slice(2)
  if (!path || !/^[a-z][a-z0-9-]{2,63}$/.test(source ?? '') || (mode && mode !== '--apply') || extra.length) {
    throw new Error('Usage: importLensUsage <stopped SQLite snapshot> <stable source label> [--apply]')
  }
  const snapshot = new DatabaseSync(path, {readOnly: true})
  try {
    const tables = new Set(snapshot.prepare("SELECT name FROM sqlite_schema WHERE type='table'").all().map(row => row.name))
    if (!tables.has('calls')) throw new Error('Missing SQLite calls table')
    const rows = tables.has('usage') ? snapshot.prepare(`
      SELECT c.id,c.started,c.client,u.model,u.input,u.output,u.total FROM calls c LEFT JOIN usage u USING (id)
      UNION ALL
      SELECT u.id,NULL,NULL,u.model,u.input,u.output,u.total FROM usage u LEFT JOIN calls c USING (id) WHERE c.id IS NULL
      ORDER BY 1`).all() :
      snapshot.prepare('SELECT id,started,client,NULL AS model,NULL AS input,NULL AS output,NULL AS total FROM calls').all()
    if (rows.some(row => !Number.isSafeInteger(row.id) || (row.started !== null &&
      (!Number.isSafeInteger(row.started) || !/^[a-f0-9]{64}$/.test(String(row.client)))))) throw new Error('Invalid ledger row')
    let inserted = 0
    if (mode) {
      const pool = createPool()
      try {
        await transaction(pool, async db => {
          await db.query('SELECT pg_advisory_xact_lock(2011403838)')
          for (const row of rows) {
            const result = await db.query(`
              INSERT INTO lens_calls(legacy_key,started_at,client_hash,active,model,input_tokens,output_tokens,total_tokens)
              VALUES($1,to_timestamp($2::double precision/1000),$3,false,$4,$5,$6,$7)
              ON CONFLICT (legacy_key) DO NOTHING`,
            [source+':'+row.id,row.started,row.client,row.model,row.input,row.output,row.total])
            inserted += result.rowCount ?? 0
          }
        })
      } finally { await pool.end() }
    }
    console.log(JSON.stringify({apply:mode === '--apply',rows:rows.length,undated:rows.filter(r=>r.started === null).length,inserted}))
  } finally { snapshot.close() }
}

await main().catch(() => {
  console.error('Lens ledger import failed. Check the stopped snapshot, source label and migrated target database.')
  process.exitCode = 1
})
