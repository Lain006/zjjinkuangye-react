import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import type { Server } from 'node:http'
import test from 'node:test'
import { createApp } from '../src/app.ts'
import { backfillEvidence } from '../src/documents.ts'
import { createPool } from '../src/db.ts'
import { sources } from '../src/intake.ts'
import { migrate } from '../src/migrate.ts'
import { reserveLensCall } from '../src/lensUsage.ts'
import type { Document } from '../src/model.ts'
import { seed } from '../src/seed.ts'

const databaseUrl = process.env.TEST_DATABASE_URL
const sample = { title: '跨境资金测试资料', sourceName: '项目测试来源', sourceUrl: 'https://example.com/seed',
  sourceType: '政策文件', region: '海南自贸港', category: '资金', publishDate: '2026-07-01',
  collectedAt: '2026-07-02T00:00:00Z' }
const credentials = randomUUID()

async function start(app: ReturnType<typeof createApp>) {
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('Missing test server address')
  return { server, url: `http://127.0.0.1:${address.port}/api/v1` }
}

function close(server: Server) {
  return new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
}

test('PostgreSQL-backed publication, collection, visibility, audit and session lifecycle', {
  skip: !databaseUrl && 'TEST_DATABASE_URL is required for the PostgreSQL integration test',
}, async () => {
  assert.ok(databaseUrl)
  const controlPool = createPool(databaseUrl)
  const schema = `api_test_${randomUUID().replaceAll('-', '')}`
  const schemaUrl = new URL(databaseUrl)
  schemaUrl.searchParams.set('options', `-c search_path=${schema}`)
  const pool = createPool(schemaUrl.toString())
  let server: Server | undefined

  try {
    await controlPool.query(`CREATE SCHEMA ${schema}`)
    assert.deepEqual(await migrate(pool), ['001_initial.sql', '002_document_editorial.sql',
      '003_evidence_source_url.sql', '004_atlas_course_risk.sql', '005_research_index.sql', '006_registry.sql', '007_registry_publication.sql','008_lens_usage.sql'])
    assert.deepEqual(await migrate(pool), [])
    const seeds = [{ ...sample, legacyId: 1, status: 'published' },
      { ...sample, sourceUrl: 'https://example.com/legacy', legacyId: 2 }]
    assert.deepEqual(await seed(pool, seeds), { inserted: 2, existing: 0 })
    assert.deepEqual(await seed(pool, seeds), { inserted: 0, existing: 2 })

    const options = { pool, adminPassword: credentials, fetchArticle: async (url: string | URL | Request) => {
      if (url === sources[1].url) return new Response('', { status: 503 })
      assert.equal(url, sources[0].url)
      return new Response(`<!doctype html><meta charset="utf-8"><meta name="ArticleTitle" content="资金座谈会">
        <meta name="PubDate" content="2026-07-27 12:41:43">`, { headers: { 'content-type': 'text/html' } })
    } }
    const first = await start(createApp(options))
    server = first.server
    let base = first.url
    let cookie = ''
    const request = async (path: string, method = 'GET', data?: unknown, headers: Record<string, string> = {}) => {
      const action = method === 'POST' && /\/(publish|withdraw|archive)$/.test(path)
      if ((method === 'PATCH' || action) && cookie && !headers['If-Match']) {
        const observed = await fetch(base+(action ? path.slice(0,path.lastIndexOf('/')) : path),{headers:{cookie}})
        if (observed.ok) headers = {...headers,'If-Match':'"'+(await observed.json()).revision+'"'}
      }
      return fetch(`${base}${path}`, { method, headers: {
        ...(cookie ? { cookie } : {}), ...(data === undefined ? {} : { 'content-type': 'application/json' }), ...headers,
      }, body: data === undefined ? undefined : JSON.stringify(data) })
    }

    const verify = async (id:string,fields:Record<string,string>={}) => {
      const path='/admin/documents/'+id
      const current=await (await request(path)).json()
      const res=await request(path+'?registry=1','PATCH',{revision:current.revision,fields,check:{
        state:'excerpt-verified',basis:'隔离测试核对第 1 段'}})
      assert.equal(res.status,200)
    }

    assert.deepEqual(await (await request('/livez')).json(), { status: 'ok' })
    assert.deepEqual(await (await request('/health')).json(), { status: 'ok' })
    const filtered = await (await request(`/documents?q=${encodeURIComponent('跨境 资金')}&dateFrom=2026-07-01`)).json()
    assert.equal(filtered.total, 1)
    assert.equal(filtered.items[0].id, 'legacy-1')
    assert.deepEqual(filtered.facets.regions, [{ label: '海南自贸港', count: 1 }])
    assert.equal((await request('/documents/legacy-2')).status, 404)
    assert.equal((await request('/documents?page=-1')).status, 400)
    assert.equal((await request('/documents?pageSize=51')).status, 400)
    assert.equal((await (await request('/documents')).json()).pageSize, 20)
    assert.deepEqual(await (await request('/research')).json(), { keywords: [], documents: [] })
    await pool.query(`INSERT INTO atlas_research_records
      (document_id,matched_legacy_id,matched_source_url,matched_publish_date)
      SELECT id,legacy_id,source_url,publish_date FROM documents`)
    const evidenceInsert = `INSERT INTO atlas_keyword_evidence (document_id,term,kind,basis,source_url,locator)
      SELECT id,'验证词','legacy-index','测试来源中的词条',source_url,'测试记录' FROM documents`
    await pool.query(evidenceInsert)
    await assert.rejects(pool.query(evidenceInsert), { code: '23505' })
    assert.deepEqual((await (await request('/research')).json()).keywords, [{ term: '验证词', count: 1 }])
    const scoped = '?keyword=' + encodeURIComponent('验证词')
    assert.equal((await (await request('/documents' + scoped)).json()).total, 1)
    assert.equal((await (await request('/analytics' + scoped)).json()).total, 1)
    // Changing catalogue identity or withdrawing a publication must invalidate both views.
    await pool.query("UPDATE documents SET publish_date='2026-07-02' WHERE id='legacy-1'")
    assert.equal((await (await request('/documents' + scoped)).json()).total, 0)
    assert.deepEqual((await (await request('/research')).json()).keywords, [])
    await pool.query("UPDATE documents SET publish_date='2026-07-01',status='archived' WHERE id='legacy-1'")
    assert.deepEqual((await (await request('/research')).json()).documents, [])
    await pool.query("UPDATE documents SET status='published' WHERE id='legacy-1'")
    assert.equal((await (await request('/research')).json()).documents.length, 1)
    const noRisk = await (await request('/atlas/risk')).json()
    assert.equal(noRisk.overall.unassessed, 1)
    assert.equal(noRisk.overall.mapIndex, null)
    await pool.query(`INSERT INTO atlas_course_risk (document_id,legacy_id,source_revision,
      matched_source_url,matched_publish_date,original_region,original_country,original_source_url,
      level,rationale,legal,financial,operational,reputation,score)
      VALUES ('legacy-1',1,'fixture',$1,'2026-07-01','海南自贸港','中国',$1,'高','课程理由',90,40,58,20,56)`, [sample.sourceUrl])
    const riskScoped = await (await request('/atlas/risk?dateFrom=2026-07-01&dateTo=2026-07-31')).json()
    assert.equal(riskScoped.overall.total, 1)
    assert.equal(riskScoped.overall.high, 1)
    assert.equal(riskScoped.overall.mapIndex, 99)
    assert.equal((await (await request('/atlas/risk/legacy-1')).json()).record.rationale, '课程理由')
    assert.equal((await request('/atlas/risk/legacy-2')).status, 404)
    await pool.query("UPDATE atlas_course_risk SET matched_source_url='https://example.com/previous' WHERE legacy_id=1")
    assert.equal((await (await request('/atlas/risk/legacy-1')).json()).record, null)
    assert.equal((await request('/admin/documents')).status, 401)
    assert.equal((await request('/admin/session', 'POST', { password: credentials }, { origin: 'https://unrelated.invalid' })).status, 403)
    const login = await request('/admin/session', 'POST', { password: credentials })
    assert.equal(login.status, 200)
    const setCookie = login.headers.get('set-cookie') ?? ''
    assert.match(setCookie, /HttpOnly/i)
    assert.match(setCookie, /SameSite=Strict/i)
    cookie = setCookie.split(';')[0]
    assert.deepEqual(await (await request('/admin/session')).json(), { authenticated: true })

    assert.equal((await request('/admin/intake', 'POST', { sourceId: 'unlisted' })).status, 404)
    assert.equal((await request('/admin/intake', 'POST', { sourceId: sources[1].id })).status, 502)
    const extraction = await request('/admin/intake', 'POST', { sourceId: sources[0].id })
    assert.equal(extraction.status, 200)
    const draft: unknown = await extraction.json()
    const write = await request('/admin/documents', 'POST', draft)
    assert.equal(write.status, 201)
    const document: Document = await write.json()
    assert.equal(document.status, 'draft')
    assert.equal((await request(`/documents/${document.id}`)).status, 404)
    assert.equal((await request('/admin/documents', 'POST', draft)).status, 409)
    const source = new URL(document.sourceUrl)
    const alternativeUrl = source.href.replace(source.host, source.hostname.toUpperCase() + ':443')
    assert.equal((await request('/admin/documents', 'POST', { ...sample, sourceUrl: alternativeUrl })).status, 409)
    const incomplete = await request(`/admin/documents/${document.id}/publish`, 'POST')
    assert.equal(incomplete.status, 409)
    assert.equal((await incomplete.json()).error.code, 'INCOMPLETE_PUBLICATION')
    await verify(document.id,{excerpt:'已定位的测试引文',summary:'已核对的测试摘要',analysis:'课程证据说明',evidenceLocator:'原文正文第1段'})
    const publish = await request(`/admin/documents/${document.id}/publish`, 'POST')
    assert.equal(publish.status, 200)
    assert.equal((await publish.json()).status, 'published')
    assert.equal((await request(`/admin/documents/${document.id}/publish`, 'POST')).status, 200)

    await close(server)
    const restarted = await start(createApp(options))
    server = restarted.server
    base = restarted.url
    const guest = await fetch(`${base}/documents/${document.id}`)
    assert.equal(guest.status, 200)
    assert.equal((await guest.json()).summary, '已核对的测试摘要')
    const analytics = await (await request(`/analytics?region=${encodeURIComponent('海南自贸港')}`)).json()
    assert.equal(analytics.total, 2)
    assert.ok(analytics.latestCollectedAt)
    assert.deepEqual(analytics.months, [{ label: '2026-07', count: 2 }])
    const primary = '跨境资金与金融合规'
    assert.deepEqual(analytics.topics, [{ label: primary, count: 2 }])
    const down = await (await request(`/documents?topic=${encodeURIComponent(primary)}&pageSize=1&page=2`)).json()
    assert.equal(down.total, analytics.total)
    assert.equal(down.items[0].category, '资金')
    assert.equal(down.items[0].topic, primary)

    // A failed audit must roll the associated document transition back as well.
    await pool.query(`ALTER TABLE document_audit ADD CONSTRAINT test_reject_archive CHECK (action <> 'archive')`)
    assert.equal((await request(`/admin/documents/${document.id}/archive`, 'POST')).status, 500)
    assert.equal((await request(`/documents/${document.id}`)).status, 200)
    await pool.query('ALTER TABLE document_audit DROP CONSTRAINT test_reject_archive')
    assert.equal((await request(`/admin/documents/${document.id}/archive`, 'POST')).status, 200)
    assert.equal((await request(`/documents/${document.id}`)).status, 404)
    const audit = await (await request('/admin/audit')).json()
    assert.deepEqual(audit.items.map((item: { action: string }) => item.action), ['archive', 'publish', 'update', 'create'])
    const newDraft = { ...sample, sourceUrl: 'https://example.com/imported' }
    const badBatch = await request('/admin/documents/import', 'POST', { documents: [newDraft, { ...newDraft, sourceUrl: 'file:///test' }] })
    assert.equal(badBatch.status, 400)
    assert.match((await badBatch.json()).error.message, /第 2 条/)
    const imported = await request('/admin/documents/import', 'POST', { documents: [
      newDraft, { ...newDraft, sourceUrl: 'https://EXAMPLE.com:443/imported' },
    ] })
    assert.deepEqual(await imported.json(), { created: 1, skipped: 1 })
    const repeated = await request('/admin/documents/import', 'POST', { documents: [newDraft] })
    assert.deepEqual(await repeated.json(), { created: 0, skipped: 1 })
    const importedRow = await pool.query('SELECT status FROM documents WHERE source_url = $1', [newDraft.sourceUrl])
    assert.deepEqual(importedRow.rows, [{ status: 'draft' }])
    const importAudit = await pool.query(`SELECT a.action FROM document_audit a JOIN documents d ON a.document_id = d.id WHERE d.source_url = $1`, [newDraft.sourceUrl])
    assert.deepEqual(importAudit.rows, [{ action: 'create' }])
    const reviewed = [{ id: 'legacy-1', sourceUrl: sample.sourceUrl, summary: '可回查原文摘要',
      excerpt: '经核验的测试摘录', analysis: '来源支持范围', evidenceLocator: '第1段' }]
    const preview = await backfillEvidence(pool, reviewed, false)
    assert.equal(preview[0].fields.length, 4)
    assert.equal((await (await request('/documents/legacy-1')).json()).excerpt, '')
    assert.equal((await backfillEvidence(pool, reviewed, true))[0].fields.length, 4)
    assert.equal((await request('/documents/legacy-1')).status,404)
    await verify('legacy-1')
    assert.equal((await request('/admin/documents/legacy-1/publish','POST')).status,200)
    assert.deepEqual((await backfillEvidence(pool, reviewed, true))[0].fields, [])
    assert.equal((await (await request('/documents/legacy-1')).json()).excerpt, reviewed[0].excerpt)

    const draftReview = { ...reviewed[0], id: 'legacy-2', sourceUrl: 'https://example.com/legacy',
      evidenceSourceUrl: 'https://example.com/primary-source' }
    await backfillEvidence(pool, [draftReview], true, true)
    assert.equal((await request('/documents/legacy-2')).status, 404)
    const completedDraft = await (await request('/admin/documents/legacy-2')).json()
    assert.equal(completedDraft.status, 'draft')
    assert.equal(completedDraft.evidenceSourceUrl, draftReview.evidenceSourceUrl)
    assert.equal((await request('/admin/documents/legacy-2/publish', 'POST')).status,409)
    await verify('legacy-2')
    assert.equal((await request('/admin/documents/legacy-2/publish', 'POST')).status, 200)
    const visibleDraft = await (await request('/documents/legacy-2')).json()
    assert.equal(visibleDraft.excerpt, draftReview.excerpt)
    assert.equal(visibleDraft.analysis, draftReview.analysis)
    assert.equal(visibleDraft.evidenceSourceUrl, draftReview.evidenceSourceUrl)
    assert.equal((await request('/admin/documents/legacy-2/archive', 'POST')).status, 200)


    const unknown = { ...newDraft, sourceUrl: 'https://example.com/unknown', category: '特别主题',
      summary: '可回查摘要', analysis: '适用范围', evidenceLocator: '第三段' }
    await request('/admin/documents/import', 'POST', { documents: [unknown] })
    const { items: unknownRows } = await (await request(`/admin/documents?category=${encodeURIComponent(unknown.category)}`)).json()
    const unknownId = unknownRows[0].id
    assert.equal(unknownRows[0].topicConfirmed, false)
    assert.equal((await request(`/admin/documents/${unknownId}/publish`, 'POST')).status, 409)
    await verify(unknownId,{topic:primary,excerpt:'测试资料摘录'})
    assert.equal((await request(`/admin/documents/${unknownId}/publish`, 'POST')).status, 200)
    const newTopicResults = await (await request(`/documents?topic=${encodeURIComponent(primary)}`)).json()
    assert.equal(newTopicResults.total, 2)
    assert.equal(newTopicResults.items.find((item: Document) => item.id === unknownId).category, unknown.category)

    const rotated = await start(createApp({ ...options, adminPassword: randomUUID() }))
    try {
      const priorSession = await fetch(`${rotated.url}/admin/session`, { headers: { cookie } })
      assert.deepEqual(await priorSession.json(), { authenticated: false })
    } finally {
      await close(rotated.server)
    }
    assert.equal((await request('/admin/session', 'DELETE')).status, 204)
    assert.equal((await request('/admin/audit')).status, 401)
  } finally {
    if (server) await close(server)
    await pool.end()
    await controlPool.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`)
    await controlPool.end()
  }
})

test('Preview protects model calls with a separate secure administrator session', {
  skip: !databaseUrl && 'Requires isolated PostgreSQL',
}, async () => {
  assert.ok(databaseUrl)
  const url=new URL(databaseUrl)
  const schema='preview_'+randomUUID().replaceAll('-','')
  const control=createPool(url.href)
  url.searchParams.set('options','-c search_path='+schema)
  const pool=createPool(url.href)
  const previousKey=process.env.GROQ_API_KEY
  delete process.env.GROQ_API_KEY
  const servers:Server[]=[]
  const origin='https://atlas-preview.invalid'
  const previewSecret=randomUUID()
  const options={pool,adminPassword:credentials,publicOrigin:origin,secureCookies:true}
  try {
    await control.query('CREATE SCHEMA '+schema)
    await migrate(pool)
    const preview=await start(createApp({...options,previewSessionSecret:previewSecret}))
    servers.push(preview.server)
    const data={question:'跨境资金',consent:true}
    const post=(url:string,path:string,body:object,cookie?:string,currentOrigin=origin)=>fetch(url+path,{
      method:'POST',headers:{Origin:currentOrigin,'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},
      body:JSON.stringify(body),
    })
    assert.equal((await fetch(preview.url+'/documents')).status,200)
    assert.equal((await fetch(preview.url+'/admin/documents')).status,401)
    assert.equal((await post(preview.url,'/lens/study',data)).status,401)
    assert.equal((await post(preview.url,'/admin/session',{password:credentials},undefined,'https://other.invalid')).status,403)
    const signed=await post(preview.url,'/admin/session',{password:credentials})
    assert.equal(signed.status,200)
    const header=signed.headers.get('set-cookie')!
    assert.match(header,/^zj_preview_session=/)
    assert.match(header,/Path=\/api\/v1;/)
    assert.match(header,/HttpOnly; Secure; SameSite=Strict/)
    const cookie=header.split(';')[0]
    assert.equal((await post(preview.url,'/lens/study',data,cookie)).status,200)
    await close(preview.server)
    servers.pop()
    const restarted=await start(createApp({...options,previewSessionSecret:previewSecret}))
    servers.push(restarted.server)
    assert.equal((await post(restarted.url,'/lens/study',data,cookie)).status,200)
    const rotated=await start(createApp({...options,previewSessionSecret:randomUUID()}))
    servers.push(rotated.server)
    assert.equal((await post(rotated.url,'/lens/study',data,cookie)).status,401)
  }finally{
    if(previousKey===undefined)delete process.env.GROQ_API_KEY
    else process.env.GROQ_API_KEY=previousKey
    for(const server of servers)await close(server)
    await pool.end()
    await control.query('DROP SCHEMA '+schema+' CASCADE')
    await control.end()
  }
})

test('Registry gates the live provider payload, all public readers and stale administrative writes', {
  skip: !databaseUrl && 'Requires isolated PostgreSQL',
}, async () => {
  assert.ok(databaseUrl)
  const url = new URL(databaseUrl)
  const schema = 'registry_' + randomUUID().replaceAll('-','')
  const control = createPool(url.href)
  url.searchParams.set('options','-c search_path='+schema)
  const pool = createPool(url.href)
  let server: Server | undefined
  const payloads:string[]=[]
  let whileGenerating: (()=>Promise<void>)|undefined
  const testEnv = {
    LENS_PROVIDER:'groq', GROQ_API_KEY:randomUUID(), GROQ_MODEL:'openai/gpt-oss-120b',
    GROQ_FREE_VERIFIED_ON:new Date().toISOString().slice(0,10),
    LENS_DAILY_LIMIT:'3',
  }
  const previous = Object.fromEntries(Object.keys(testEnv).map(key=>[key,process.env[key]]))
  Object.assign(process.env,testEnv)
  try {
    await control.query('CREATE SCHEMA '+schema)
    await migrate(pool)
    const started = await start(createApp({pool,adminPassword:credentials,modelTransport:async (_,input)=>{
      payloads.push(String(input?.body))
      await whileGenerating?.()
      return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify({
        sufficient:true,claims:[{index:1,conclusion:'测试资料表明本条摘录用于核对来源。'}],
      })}}]})
    }}))
    server=started.server
    let cookie=''
    const request=(path:string,method='GET',body?:unknown,version?:number)=>fetch(started.url+path,{
      method,headers:{cookie,'content-type':'application/json',...(version?{'If-Match':'"'+version+'"'}:{})},
      body:body===undefined ? undefined : JSON.stringify(body),
    })
    const login=await request('/admin/session','POST',{password:credentials})
    cookie=login.headers.get('set-cookie')!.split(';')[0]
    const input={...sample,publishDate:null,excerpt:'隔离主摘录，仅用于来源核对。',evidenceLocator:'来源第1段',analysis:'课程分析'}
    let doc=await (await request('/admin/documents','POST',input)).json()
    const path='/admin/documents/'+doc.id
    const patch=(body:object,rev=doc.revision)=>request(path+'?registry=1','PATCH',{fields:{},revision:rev,...body})
    const go=(action:string,rev=doc.revision)=>request(path+'/'+action,'POST',undefined,rev)
    const grant={decision:'grant',basis:'隔离测试许可，仅主摘录'}
    const verify={state:'excerpt-verified',basis:'已核对来源与第1段'}
    const keyword={term:'资金',kind:'source-index',basis:'本索引独立材料严禁出站',sourceUrl:sample.sourceUrl,locator:'第2段'}
    const question='跨境资金测试资料'
    const ask=async()=> (await request('/lens/study','POST',{question:question+'（沿用馆藏线索「旧题名」，所选摘录「未授权的旧摘录」）',scope:{doc:doc.id},consent:true})).json()
    const readCounts=async()=>{
      const paths=['/documents','/analytics','/atlas/risk','/research']
      const [list,analytics,map,index]=await Promise.all(paths.map(async p=>(await request(p)).json()))
      return [list.total,analytics.total,map.overall.total,index.documents.length]
    }

    assert.equal((await request(path+'/publish','POST')).status,428)
    assert.equal((await go('publish')).status,409)
    assert.equal((await patch({authorization:grant})).status,400)
    doc=await (await patch({check:verify,keywords:[keyword]})).json()
    assert.equal(doc.registry.sourceState,'excerpt-verified')
    doc=await (await go('publish')).json()
    assert.deepEqual(await readCounts(),[1,1,1,1])
    assert.equal((await ask()).reason,'no-authorized-evidence')
    assert.equal(payloads.length,0)
    const attempts=await Promise.all([patch({authorization:grant}),patch({authorization:grant})])
    assert.deepEqual(attempts.map(r=>r.status).sort(),[200,409])
    doc=await attempts.find(r=>r.status===200)!.json()
    assert.equal(doc.registry.aiState,'excerpt-only')
    const result=await ask()
    assert.equal(result.reason,'verified')
    assert.equal(result.claims[0].text,input.excerpt)
    assert.equal(payloads.length,1)
    const packet=JSON.parse(JSON.parse(payloads[0]).messages[1].content)
    assert.equal(packet.question,question)
    assert.deepEqual(packet.materials.map((m:{text:string})=>m.text),[input.excerpt])
    assert.doesNotMatch(payloads[0],/独立材料严禁出站|未授权的旧摘录/)

    const follow = (passage: string, revision: number) => request('/lens/study','POST',{
      question:'这一段明确说明了什么？', scope:{doc:doc.id,passage,revision}, consent:true,
    }).then(response=>response.json())
    assert.equal((await follow(doc.id+':p2',doc.revision)).reason,'no-authorized-evidence')
    assert.equal((await follow(doc.id+':p1',doc.revision-1)).reason,'insufficient')
    assert.equal(payloads.length,1)
    const scoped = await follow(doc.id+':p1',doc.revision)
    assert.equal(scoped.reason,'verified')
    assert.equal(scoped.claims[0].passage,doc.id+':p1')
    const scopedPacket=JSON.parse(JSON.parse(payloads[1]).messages[1].content)
    assert.deepEqual(scopedPacket.materials.map((m:{text:string})=>m.text),[input.excerpt])

    const stale=doc.revision
    doc=await (await patch({authorization:{decision:'revoke',basis:'撤销测试'}})).json()
    assert.equal((await go('archive',stale)).status,409)
    assert.equal((await ask()).reason,'no-authorized-evidence')
    doc=await (await patch({authorization:grant})).json()
    // The request has already reached the isolated provider. A concurrent revocation must
    // finish promptly and suppress its pending answer before anything is returned to the reader.
    whileGenerating=async()=>{
      const revoked=await patch({authorization:{decision:'revoke',basis:'模型生成期间撤销授权'}})
      assert.equal(revoked.status,200)
      doc=await revoked.json()
    }
    assert.equal((await ask()).reason,'no-authorized-evidence')
    whileGenerating=undefined
    doc=await (await patch({authorization:grant})).json()
    assert.equal((await ask()).reason,'site-quota')
    assert.equal(payloads.length,3)
    const oldSourceRevision=doc.registry.sourceRevision
    doc=await (await patch({keywords:[{...keyword,basis:'变更后的索引测试'}]})).json()
    assert.equal(doc.status,'draft')
    assert.equal(doc.registry.sourceRevision,oldSourceRevision+1)
    assert.equal(doc.registry.sourceState,'unchecked')
    assert.deepEqual(await readCounts(),[0,0,0,0])
    doc=await (await patch({check:verify})).json()
    doc=await (await go('publish')).json()
    assert.equal(doc.registry.aiState,'pending')
    doc=await (await go('withdraw')).json()
    assert.equal(doc.status,'draft')
    assert.equal((await request('/documents/'+doc.id)).status,404)
    assert.deepEqual(await readCounts(),[0,0,0,0])
    doc=await (await go('archive')).json()
    assert.equal(doc.status,'archived')
    const audit=await (await request('/admin/audit?pageSize=50')).json()
    assert.deepEqual(audit.items.slice(0,4).map((a:{action:string})=>a.action),['archive','withdraw','publish','update'])
    await request('/admin/session','DELETE')
    for(const action of ['publish','withdraw','archive']) assert.equal((await go(action)).status,401)
    assert.equal((await patch({authorization:grant})).status,401)
  } finally {
    if(server) await close(server)
    await pool.end()
    await control.query('DROP SCHEMA IF EXISTS '+schema+' CASCADE')
    await control.end()
    for(const [key,value] of Object.entries(previous)) {
      if(value===undefined) delete process.env[key]
      else process.env[key]=value
    }
  }
})


test('PostgreSQL ledger shares concurrency, site quota and rate limits across connections', {
  skip: !databaseUrl && 'Requires isolated PostgreSQL',
}, async () => {
  assert.ok(databaseUrl)
  const url = new URL(databaseUrl)
  const schema = 'quota_' + randomUUID().replaceAll('-','')
  const control = createPool(url.href)
  url.searchParams.set('options','-c search_path='+schema)
  const first = createPool(url.href)
  const second = createPool(url.href)
  try {
    await control.query('CREATE SCHEMA '+schema)
    await migrate(first)
    const hash = (n: number) => n.toString(16).padStart(64,'0')
    const simultaneous = await Promise.all(Array.from({length:3}, (_, i) =>
      reserveLensCall(i % 2 ? first : second, hash(i), 20)))
    assert.equal(simultaneous.filter(slot => slot.reason === 'busy').length,1)
    for (const slot of simultaneous) await slot.release?.({model:'fixture',input:4,output:5,total:9})
    await first.end()
    assert.equal((await reserveLensCall(second,hash(3),2)).reason,'site-quota')
    for (let i=0;i<6;i++) {
      const slot = await reserveLensCall(second,hash(4),20)
      assert.ok(slot.release)
      await slot.release()
    }
    assert.equal((await reserveLensCall(second,hash(4),20)).reason,'user-rate')
    assert.equal((await reserveLensCall(second,hash(5),21)).reason,'site-quota')
    assert.equal((await second.query('SELECT sum(total_tokens)::int AS tokens FROM lens_calls')).rows[0].tokens,18)
  } finally {
    if (!first.ended) await first.end()
    await second.end()
    await control.query('DROP SCHEMA '+schema+' CASCADE')
    await control.end()
  }
})
