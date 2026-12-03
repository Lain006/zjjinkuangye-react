import { randomBytes } from 'node:crypto'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { createPool, transaction } from '../../backend/src/db.ts'
import { createApp } from '../../backend/src/app.ts'
import { migrate } from '../../backend/src/migrate.ts'

const cluster = 'postgresql://postgres@127.0.0.1:55461/'
const a2Database = 'atlas_registry_a2_qa'
const closeoutDatabase = 'atlas_five_final_acceptance_qa'

export async function baselineFingerprint() {
  const baseline = createPool(cluster+'atlas_shared?options=-c%20default_transaction_read_only%3Don')
  try {
    return (await baseline.query("SELECT md5(coalesce(string_agg(to_jsonb(d)::text,'' ORDER BY id),'')) AS fingerprint, count(*)::int AS total FROM documents d")).rows[0]
  } finally { await baseline.end() }
}

export async function clone(pool) {
  const {rows:[target]} = await pool.query('SELECT current_database() AS name, host(inet_server_addr()) AS host')
  if (!['127.0.0.1','::1'].includes(target.host) ||
    ![a2Database, closeoutDatabase, 'atlas_five_final_regression_qa'].includes(target.name)) {
    throw Error('验收种源只可复制到专用的本机隔离测试库。')
  }
  if ((await pool.query('SELECT count(*)::int AS n FROM documents')).rows[0].n) return
  const baseline = createPool(cluster+'atlas_shared?options=-c%20default_transaction_read_only%3Don')
  const snapshot = await transaction(baseline,async connection => {
    await connection.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY')
    const results = []
    for (const table of ['documents','atlas_research_records','atlas_keyword_evidence','atlas_course_risk','document_audit']) {
      const {rows} = await connection.query('SELECT row_to_json(t) AS entry FROM '+table+' t')
      results.push([table,rows.map(row=>row.entry)])
    }
    return results
  }).finally(()=>baseline.end())
  await transaction(pool,async connection=>{
    await connection.query('SELECT pg_advisory_xact_lock(2011403838)')
    if ((await connection.query('SELECT count(*)::int AS n FROM documents')).rows[0].n) return
    for (const [table,rows] of snapshot) {
      if (!rows.length) continue
      const columns = Object.keys(rows[0]).filter(key=>table!=='document_audit'||key!=='id').map(key=>'"'+key+'"').join(',')
      await connection.query(`INSERT INTO ${table}(${columns}) SELECT ${columns} FROM json_populate_recordset(NULL::${table},$1)`,
        [JSON.stringify(rows)])
    }
    await connection.query(`INSERT INTO document_source_checks(document_id,source_revision,state,basis,checked_at)
      SELECT d.id,d.source_revision,CASE WHEN d.id='legacy-31' THEN 'link-dead' ELSE 'excerpt-verified' END,
        CASE WHEN d.id='legacy-31' THEN '第四站来源复核：登记链接返回 HTTP 404，未找到对应的路线图原件。'
             ELSE '第四站来源复核：ESDM 第 418 号新闻稿正文首段；核对题名、日期、出处与摘录。' END,
        a.created_at FROM documents d JOIN LATERAL (
          SELECT created_at FROM document_audit WHERE document_id=d.id AND
           action=CASE WHEN d.id='legacy-31' THEN 'update' ELSE 'publish' END ORDER BY created_at DESC LIMIT 1
        ) a ON TRUE WHERE d.id IN ('legacy-31','esdm-press-418-2024')`)
  })
}

export async function start({port=5292, password=randomBytes(24).toString('base64url'), final=false, modelTransport,
  directory=fileURLToPath(new URL('../../frontend/dist/',import.meta.url))}={}) {
  const database = final ? closeoutDatabase : a2Database
  const pool = createPool(cluster+database)
  const maintenance = createPool(cluster+'postgres')
  try {
    if (!(await maintenance.query('SELECT 1 FROM pg_database WHERE datname=$1',[database])).rowCount) {
      try { await maintenance.query('CREATE DATABASE '+database+' TEMPLATE template0') }
      catch (error) { if (error.code !== '42P04') throw error }
    }
    await migrate(pool)
    await clone(pool)
    if (final) {
      await pool.query('SELECT registry_restore_reviewed_excerpts()')
    }
  } finally { await maintenance.end() }
  const manifest = new URL('../../.local/lens/verified-groq.json',import.meta.url)
  process.env.LENS_PUBLIC_IDS = !final && existsSync(manifest) ? JSON.parse(await readFile(manifest,'utf8')).publicIds.join(',') : ''
  delete process.env.GROQ_API_KEY
  delete process.env.GEMINI_API_KEY
  const origin = 'http://127.0.0.1:'+port
  const app = createApp({pool,adminPassword:password,staticDirectory:directory,publicOrigin:origin,modelTransport})
  const server = await new Promise((resolve,reject)=>{
    const listener = app.listen(port,'127.0.0.1',()=>resolve(listener))
    listener.once('error',reject)
  })
  return {pool,password,origin, close:async()=>{await new Promise(resolve=>server.close(resolve));await pool.end()}}
}
if (process.argv[1] && fileURLToPath(import.meta.url).toLowerCase()===process.argv[1].toLowerCase()) {
  const password = process.env.REGISTRY_A2_ADMIN_PASSWORD
  if (!password || password.length<12) throw Error('请在当前终端提供至少 12 位的独立验收口令。')
  const final = process.argv.includes('--final')
  const preview = await start({password,final,port:final?5305:5292})
  console.log(preview.origin+'/registry')
  process.once('SIGINT',()=>void preview.close())
}
