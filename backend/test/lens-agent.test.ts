import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { reserve, generate, evidencePacket, validateAnswer } from '../src/lensAgent.ts'
import type { Investigation } from '../src/lensTypes.ts'

const directory=mkdtempSync(join(tmpdir(),'lens-faults-'))
const source={id:'published',title:'夹具',sourceName:'测试机构',sourceUrl:'https://example.org',publishDate:'2026-01-01',topic:'测试',matchedTerms:['研究'],catalogueTerms:[],catalogued:[],passages:[
  {id:'published:p1',text:'仅供故障注入的测试原句。',kind:'source-excerpt' as const,locator:'第1段',sourceUrl:'https://example.org',matchedTerms:['研究']}]}
const data:Investigation={question:'测试研究问题',terms:['研究'],mode:'lookup',documents:[source,{...source,id:'excluded',title:'不得外发'}],comparison:[],sharedDocumentIds:[],gaps:[]}
const reference={doc:source.id,passage:source.passages[0].id,quote:source.passages[0].text,conclusion:source.passages[0].text}

test('仅当前授权材料与逐字完整原段可进入研究稿',()=>{
  const packet=evidencePacket(data,new Set([source.id]))
  assert.equal(packet.length,1)
  for(const ref of [{...reference,doc:'excluded'},{...reference,passage:'invented'},{...reference,quote:'伪造引文'},{...reference,conclusion:'虚构的结论'}])
    assert.equal(validateAnswer({sufficient:true,references:[ref]},packet).reason,'invalid-citation')
  const valid=validateAnswer({sufficient:true,references:[reference]},packet)
  assert.equal(valid.claims[0].locator,'第1段')
  assert.equal(valid.claims[0].conclusion,reference.quote)
})

test('站点额度跨进程；同时约束频率与并发',()=>{
  const db=join(directory,'quota.sqlite')
  const first=reserve(db,'a',5)
  const second=reserve(db,'b',5)
  assert.equal(reserve(db,'c',5).reason,'busy')
  first.release!();second.release!()
  reserve(db,'a',5).release!()
  assert.equal(reserve(db,'a',5).reason,'user-rate')
  const module=new URL('../src/lensAgent.ts',import.meta.url).href
  const check=spawnSync(process.execPath,['--input-type=module','-e',`import {reserve} from ${JSON.stringify(module)};console.log(reserve(process.argv[1],'other',3).reason)`,db],{encoding:'utf8'})
  assert.equal(check.stdout.trim(),'site-quota')
})

test('故障注入 · 同一生成入口仅使用注入的传输函数',async()=>{
  process.env.GEMINI_API_KEY=randomUUID()
  process.env.GEMINI_FREE_VERIFIED_ON=new Date().toISOString().slice(0,10)
  process.env.LENS_DAILY_LIMIT='30'
  process.env.LENS_PUBLIC_IDS=source.id
  process.env.LENS_USAGE_FILE=join(directory,'transport.sqlite')
  for(const [status,message,expected] of [[429,'limit','provider-quota'],[400,'User location is not supported','region-restricted'],[503,'down','service-unavailable'],[403,'denied','model-unavailable']] as const){
    const value=await generate(data,randomUUID(),new AbortController().signal,async()=>Response.json({error:{message}},{status}))
    assert.equal(value.reason,expected)
  }
  const controller=new AbortController()
  assert.equal((await generate(data,'cancel',controller.signal,async()=>{controller.abort();throw Error()})).reason,'cancelled')
  assert.equal((await generate(data,'timeout',AbortSignal.timeout(50),async(_,init)=>new Promise((_,reject)=>{
    init!.signal!.addEventListener('abort',()=>reject(init!.signal!.reason),{once:true})
    setTimeout(()=>reject(Error('deadline was not propagated')),100)
  }))).reason,'timeout')
  assert.equal((await generate(data,'retry',new AbortController().signal,async(_,init)=>{
    assert.ok(!String(init?.body).includes('不得外发'))
    return Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify({sufficient:true,references:[reference]})}]}}]})
  })).reason,'verified')
  assert.equal((await generate({...data,question:'请阅读未公开草稿'},'private',new AbortController().signal,async()=>assert.fail())).reason,'private-input')
  assert.equal((await generate({...data,question:'能否证明未经核实的企业风险结论？'},'risk',new AbortController().signal,async()=>assert.fail())).reason,'insufficient')
})
