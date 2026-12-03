// Reads the local published collection. The five questions are never submitted for generation by this check.
import { research, modelStatus } from '../../backend/src/lensAgent.ts'
import { createPool } from '../../backend/src/db.ts'
import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const pool=createPool('postgresql://postgres@127.0.0.1:55461/atlas_shared?options=-c%20default_transaction_read_only%3Don')
const questions=['跨境资金集中运营有哪些政策依据？','紫金矿业海外运营中心有哪些公开资料？','CBAM 对矿产贸易有哪些涉及本馆藏的要求？','现有资料能否证明某个未经核实的企业风险结论？','斯瓦尔巴群岛冰川融水同位素许可']
try {
  const records=[]
  for(const question of questions){
    const data=await research(pool,question,AbortSignal.timeout(10000))
    records.push({question,terms:data.terms,candidates:data.documents.length,common:data.sharedDocumentIds.length,
      counts:data.comparison.map(row=>({term:row.term,catalogue:row.catalogueDocumentIds.length,fullText:row.fullTextDocumentIds.length,direct:row.directDocumentIds.length})),
      sources:data.documents.flatMap(d=>d.passages.map(p=>({doc:d.id,passage:p.id,locator:p.locator,url:p.sourceUrl})))})
  }
  assert.equal(records[0].candidates,10)
  assert.equal(records[0].common,3)
  assert.equal(records[2].counts.find(e=>e.term==='CBAM').direct,1)
  assert.equal(records[4].candidates,0)
  const report={accountStatus:modelStatus(),measuredUTC:new Date().toISOString(),modelRequests:0,records}
  if(process.argv[2]) await writeFile(process.argv[2],JSON.stringify(report,null,2))
  console.log(records.map(({question,candidates,common})=>({question,candidates,common})))
} finally {await pool.end()}
