import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { openDatabases } from './data.mjs'

const base = 'http://127.0.0.1:5290'
const api = base + '/api/registry-a1'
const headers = {'X-Registry-Preview':'A1'}
const read = () => fetch(api+'/dossiers',{headers})
const post = data => fetch(api+'/exercise',{method:'POST',headers:{...headers,Origin:base,'Content-Type':'application/json'},body:JSON.stringify(data)})
const {catalogue,qa} = openDatabases()
async function catalogueMark() {
  const data = await catalogue.query(`SELECT md5(string_agg(to_jsonb(d)::text,'|' ORDER BY id)) AS catalogue,
    (SELECT count(*)::int FROM document_audit) AS audits FROM documents d`)
  const profile = await readFile(new URL('../../.local/lens/verified-groq.json',import.meta.url))
  return {...data.rows[0],manifest:createHash('sha256').update(profile).digest('hex')}
}
async function save(action,current,note) {
  const response = await post({action,revision:current.revision,...(note===undefined?{}:{note})})
  assert.equal(response.status,200)
  return response.json()
}

try {
  const initial = await catalogueMark()
  assert.equal((await fetch(api+'/dossiers')).status,403)
  assert.equal((await fetch(api+'/dossiers',{headers:{...headers,Origin:'https://example.org'}})).status,403)
  assert.equal((await fetch('http://127.0.0.1:5291/api/registry-a1/dossiers',{headers})).status,403)
  const response = await read()
  assert.equal(response.status,200)
  assert.match(response.headers.get('cache-control'),/no-store/)
  const {records,exercise} = await response.json()
  assert.equal(records.length,6)
  const [draft,news,...pending] = records
  assert.equal(draft.status,'draft'); assert.equal(draft.publishDate,null); assert.equal(draft.excerpt,'')
  assert.equal(draft.aiState,'ineligible'); assert.equal(draft.sourceState,'original-unconfirmed')
  assert.equal(news.publishDate,'2024-08-05'); assert.equal(news.aiState,'excerpt-only')
  assert.equal(news.sourceState,'verified-release'); assert.match(news.evidenceLocator,/418/)
  assert.ok(pending.every(row=>row.status==='published' && row.aiState==='pending' && row.evidenceLocator && row.excerpt))
  assert.equal((await post({action:'archive',id:draft.id,revision:exercise.revision})).status,400)
  assert.equal((await fetch(api+'/exercise',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:'{}'})).status,403)
  let current = exercise
  try {
    if (current.state==='archived') current = await save('restore',current)
    current = await save('edit',current,'A1 自动验证，仅限测试库。')
    const competing = await Promise.all([post({action:'archive',revision:current.revision}),post({action:'archive',revision:current.revision})])
    assert.deepEqual(competing.map(r=>r.status).sort(),[200,409])
    const committed = await competing.find(r=>r.ok).json()
    assert.equal(committed.state,'archived'); assert.equal(committed.revision,current.revision+1)
    assert.deepEqual((await (await read()).json()).exercise,committed)
    assert.equal((await post({action:'edit',revision:committed.revision,note:'归档后保持封存'})).status,409)
  } finally {
    current = (await (await read()).json()).exercise
    if (current.state==='archived') current = await save('restore',current)
    if (current.note!==exercise.note) current = await save('edit',current,exercise.note)
    if (exercise.state==='archived') current = await save('archive',current)
  }
  assert.deepEqual(await catalogueMark(),initial)
  console.log(JSON.stringify({records:6,restrictedDraft:1,verifiedRelease:1,pendingPublished:4,
    missingHeader:403,foreignOrigin:403,directBridge:403,missingWriteOrigin:403,realIdWrite:400,
    simultaneousArchive:[200,409],archivedEdit:409,restoreAndOriginalNote:true,
    catalogueRowsAndAuditCountUnchanged:true,approvalManifestUnchanged:true},null,2))
} finally { await Promise.all([catalogue.end(),qa.end()]) }
