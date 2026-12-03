// Run from the E2-R repository root with Node 24. Optional argument writes the evidence JSON.
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {build} from 'esbuild'

const compiled=await build({entryPoints:['frontend/src/evidenceLens/retrieval.ts'],platform:'node',format:'esm',bundle:true,write:false})
const {investigate}=await import('data:text/javascript;base64,'+Buffer.from(compiled.outputFiles[0].contents).toString('base64'))
const base=process.env.LENS_API_BASE||'http://127.0.0.1:3051/api/v1'
const signal=()=>AbortSignal.timeout(15000)
const ask=question=>investigate(question,signal(),base)
const api=async path=>{
  const response=await fetch(base+path,{signal:signal()});assert.equal(response.status,200);return response.json()
}
const index=await api('/research')
const all=await api('/documents?pageSize=50')
const report={measuredUTC:new Date().toISOString(),origin:base,published:all.total,findings:[]}
function check(result){
  assert.equal(new Set(result.documents.map(doc=>doc.id)).size,result.documents.length)
  for(const doc of result.documents){
    const pub=all.items.find(item=>item.id===doc.id)
    assert.ok(pub && doc.title===pub.title && doc.publishDate===pub.publishDate && doc.sourceUrl===pub.sourceUrl)
    const record=index.documents.find(item=>item.id===doc.id)
    for(const passage of doc.passages){
      const exact=passage.kind==='source-excerpt'?pub.excerpt===passage.text&&pub.evidenceLocator===passage.locator&&
        (pub.evidenceSourceUrl||pub.sourceUrl)===passage.sourceUrl:
        record?.keywords.some(edge=>edge.kind==='source-index' && edge.basis===passage.text && edge.locator===passage.locator && edge.sourceUrl===passage.sourceUrl)
      assert.ok(exact,passage.id+' must locate an identical public excerpt')
      assert.ok(passage.id.startsWith(doc.id+':'))
    }
  }
  report.findings.push({question:result.question,terms:result.terms,mode:result.mode,docs:result.documents.length,
    compared:result.comparison.map(row=>({term:row.term,all:row.documentIds.length,original:row.directDocumentIds.length,catalogue:row.catalogueDocumentIds.length})),
    shared:result.sharedDocumentIds,gaps:result.gaps})
}
const terms=['跨境资金','资金集中运营','海外运营中心','CBAM','紫金矿业']
for(const term of terms){
  const result=await ask(term)
  assert.deepEqual(result.terms,[term])
  const ids=index.documents.filter(doc=>doc.keywords.some(edge=>edge.term===term)).map(doc=>doc.id).sort()
  assert.deepEqual(result.comparison[0].catalogueDocumentIds.toSorted(),ids)
  assert.ok(result.documents.some(doc=>doc.passages.some(p=>p.matchedTerms.includes(term))))
  check(result)
}
for(const [question,left,right] of [
  ['跨境资金与资金集中运营，哪些文献可以相互印证？','跨境资金','资金集中运营'],
  ['海外运营中心与紫金矿业有哪些共同出处？','海外运营中心','紫金矿业']
]){
  const result=await ask(question)
  assert.deepEqual(result.terms,[left,right]);assert.equal(result.mode,'co-occurrence')
  const ids=index.documents.filter(doc=>[left,right].every(t=>doc.keywords.some(edge=>edge.term===t))).map(doc=>doc.id)
  assert.deepEqual(result.sharedDocumentIds.toSorted(),ids.sort())
  assert.ok(result.gaps.some(g=>g.includes('独立印证')))
  check(result)
}
const complex=await ask('馆藏如何描述 CBAM 对矿业企业的要求？')
assert.deepEqual(complex.terms,['CBAM']);assert.ok(complex.gaps.some(g=>g.includes('法律适用')))
check(complex)
for(const q of ['跨境资金和火星资源税有哪些共同出处？','火星资源税','欧盟在何时对所有矿山实施 CBAM？','碳边境调节机制','三亚市投资促进局','矿产政策与供应链尽调','跨境资金与 CBAM 有何差异？']){
  const result=await ask(q)
  if(q.includes('火星')){assert.ok(result.terms.some(t=>t.includes('火星')));assert.equal(result.sharedDocumentIds.length,0);assert.ok(result.gaps.length)}
  if(q==='火星资源税')assert.equal(result.documents.length,0)
  if(q==='碳边境调节机制')assert.deepEqual(result.terms,['CBAM'])
  if(q.startsWith('欧盟'))assert.ok(result.gaps.some(g=>g.includes('未在命中段落中')))
  if(q.includes('差异'))assert.equal(result.mode,'comparison')
  check(result)
}
const indexed=new Set(index.documents.map(doc=>doc.id))
assert.equal(all.total,all.items.length,'Coverage must include the current full collection')
report.coverage=[]
for(const doc of all.items){
  const question=`馆里有没有《${doc.title}》可供查阅？`
  const result=await ask(question)
  assert.ok(result.documents.some(hit=>hit.id===doc.id),doc.id+' not found')
  report.coverage.push({id:doc.id,question,hasResearchIndex:indexed.has(doc.id),rank:result.documents.findIndex(hit=>hit.id===doc.id)+1})
}
for(const [question,term] of [['这个碳关税是怎么回事？','CBAM'],['馆里有 CTC 的政策吗？','资金集中运营']]){
  assert.ok((await ask(question)).documents.some(doc=>doc.catalogued.some(edge=>edge.term.includes(term))),question)
}
const unindexed=await ask('想了解印尼镍矿下游产业怎么发展')
assert.ok(unindexed.documents.some(hit=>!indexed.has(hit.id) && hit.id==='esdm-press-418-2024'))
let failure='none'
const visits=[]
const proxy=createServer(async(req,res)=>{
  const u=new URL(req.url,base)
  visits.push(u.pathname+u.search)
  if(failure==='503'){res.writeHead(503).end();return}
  if(failure==='html'){res.writeHead(200,{'Content-Type':'text/html'}).end('<html>no index</html>');return}
  if(failure==='slow'){const clock=setTimeout(()=>res.end(),900);res.on('close',()=>clearTimeout(clock));return}
  if(u.pathname.endsWith('/documents'))u.searchParams.set('pageSize','1')
  const upstream=await fetch(new URL(u.pathname+u.search,base),{signal:signal()})
  res.writeHead(upstream.status,{'Content-Type':'application/json'}).end(Buffer.from(await upstream.arrayBuffer()))
})
proxy.listen(0,'127.0.0.1');await once(proxy,'listening')
const alternate='http://127.0.0.1:'+proxy.address().port+'/api/v1'
try{
  const paged=await investigate('跨境资金',signal(),alternate)
  assert.deepEqual(paged.documents.map(d=>d.id), (await ask('跨境资金')).documents.map(d=>d.id))
  assert.ok(visits.some(u=>u.includes('page=2&')))
  failure='503';await assert.rejects(investigate('CBAM',signal(),alternate),/503/)
  failure='html';await assert.rejects(investigate('CBAM',signal(),alternate),/返回格式/)
  failure='slow'
  const controller=new AbortController()
  const pending=investigate('CBAM',controller.signal,alternate)
  setTimeout(()=>controller.abort(),30)
  await assert.rejects(pending,{name:'AbortError'})
  failure='none';assert.ok((await investigate('CBAM',signal(),alternate)).documents.length)
  report.faults={pagination:'使用同一馆藏，逐页一篇，与原服务 ID 和顺序一致',unavailable:503,badContract:'200 HTML',cancel:'AbortError',retry:'恢复真实记录'}
}finally{proxy.close();proxy.closeAllConnections()}
if(process.argv[2])await writeFile(process.argv[2],JSON.stringify(report,null,2)+'\n')
console.log(JSON.stringify(report,null,2))
