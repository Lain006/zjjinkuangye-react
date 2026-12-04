import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { generate as generateWithLedger, evidencePacket, validateAnswer } from '../src/lensAgent.ts'
import { scopeEvidence } from '../src/lensRetrieval.ts'
import type { Investigation } from '../src/lensTypes.ts'

const generate = (...args: Parameters<typeof generateWithLedger> extends [unknown, ...infer Rest] ? Rest : never) =>
  generateWithLedger(async () => ({release: async () => {}}), ...args)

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

test('旧版逐段授权须同时匹配编目身份、日期、原句、位置和出处',()=>{
  const id='legacy-1'
  const sourceUrl='https://app.www.gov.cn/govdata/gov/202006/01/459230/article.html'
  const passage={...source.passages[0],kind:'source-index' as const,text:'跨境资金流动自由便利',
    sourceUrl,locator:'二、制度设计（三）小节标题'}
  const materials={...data,documents:[{...source,id,sourceUrl,publishDate:'2020-06-01',passages:[passage]}]}
  const ids=new Set([id])
  assert.equal(evidencePacket(materials,ids).length,0)
  assert.equal(evidencePacket(materials,ids,ids).length,1)
  for(const edit of [{text:'同一ID的后来文字'},{locator:'另一处段落'},{sourceUrl:'https://example.org/replacement'}]) {
    assert.equal(evidencePacket({...materials,documents:[{...materials.documents[0],passages:[{...passage,...edit}]}]},ids,ids).length,0)
  }
})

test('多文献追问只保留匹配当前版次的原段，随后仍受外发许可限制',()=>{
  const other={...source,id:'other',revision:2,passages:[{...source.passages[0],id:'other:p1'}]}
  const candidates={...data,documents:[{...source,revision:1},other]}
  const origin={doc:source.id,passage:source.passages[0].id,revision:1}
  const stale={doc:other.id,passage:'other:p1',revision:1}
  assert.deepEqual(scopeEvidence(candidates,{context:[origin,stale]}).documents.map(d=>d.id),[source.id])
  const scoped=scopeEvidence(candidates,{context:[origin,{...stale,revision:2}]})
  assert.deepEqual(scoped.documents.map(d=>d.id),[source.id,other.id])
  assert.deepEqual(evidencePacket(scoped,new Set([source.id])).map(p=>p.passage),[origin.passage])
})

test('故障注入 · 同一生成入口仅使用注入的传输函数',async()=>{
  process.env.LENS_PROVIDER='gemini'
  process.env.GEMINI_API_KEY=randomUUID()
  process.env.GEMINI_FREE_VERIFIED_ON=new Date().toISOString().slice(0,10)
  process.env.LENS_DAILY_LIMIT='20'
  for(const [status,message,expected] of [[429,'limit','provider-quota'],[400,'User location is not supported','region-restricted'],[503,'down','service-unavailable'],[403,'denied','model-unavailable']] as const){
    const value=await generate(data,new Set([source.id]),randomUUID(),new AbortController().signal,async()=>Response.json({error:{message}},{status}))
    assert.equal(value.reason,expected)
  }
  const controller=new AbortController()
  assert.equal((await generate(data,new Set([source.id]),'cancel',controller.signal,async()=>{controller.abort();throw Error()})).reason,'cancelled')
  assert.equal((await generate(data,new Set([source.id]),'timeout',AbortSignal.timeout(50),async(_,init)=>new Promise((_,reject)=>{
    init!.signal!.addEventListener('abort',()=>reject(init!.signal!.reason),{once:true})
    setTimeout(()=>reject(Error('deadline was not propagated')),100)
  }))).reason,'timeout')
  assert.equal((await generate(data,new Set([source.id]),'retry',new AbortController().signal,async(_,init)=>{
    assert.ok(!String(init?.body).includes('不得外发'))
    return Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify({sufficient:true,references:[reference]})}]}}]})
  })).reason,'verified')
  assert.equal((await generate({...data,question:'请阅读未公开草稿'},new Set([source.id]),'private',new AbortController().signal,async()=>assert.fail())).reason,'private-input')
  assert.equal((await generate({...data,question:'能否证明未经核实的企业风险结论？'},new Set([source.id]),'risk',new AbortController().signal,async()=>assert.fail())).reason,'insufficient')
})

test('Groq 双候选使用相同证据校验，额度或模型拒绝后停止',async()=>{
  process.env.LENS_PROVIDER='groq'
  process.env.GROQ_API_KEY=randomUUID()
  process.env.GROQ_FREE_VERIFIED_ON=new Date().toISOString().slice(0,10)
  for(const model of ['qwen/qwen3.8-27b','openai/gpt-oss-120b']){
    process.env.GROQ_MODEL=model
    const result=await generate(data,new Set([source.id]),randomUUID(),new AbortController().signal,async(url,init)=>{
      assert.equal(url,'https://api.groq.com/openai/v1/chat/completions')
      const request=JSON.parse(String(init?.body))
      assert.equal(request.model,model)
      assert.equal(request.response_format.type,model==='openai/gpt-oss-120b'?'json_schema':'json_object')
      assert.ok(!JSON.stringify(request.messages).includes('不得外发'))
      return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify({sufficient:true,claims:[{index:1,conclusion:"该段仅作为故障测试的证据来源。"}]})}}],usage:{total_tokens:15,prompt_tokens:10,completion_tokens:5}})
    })
    assert.equal(result.reason,'verified')
  }
  const bad=await generate(data,new Set([source.id]),randomUUID(),new AbortController().signal,async()=>Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify({sufficient:true,claims:[{index:99,conclusion:"该段仅作为故障测试的证据来源。"}]})}}]}))
  assert.equal(bad.reason,'invalid-citation')
  const supplemental={...source,passages:[{...source.passages[0],locator:'主管部门新闻稿（同主题官方补证）'}]}
  const attributed=await generate({...data,documents:[supplemental]},new Set([source.id]),randomUUID(),new AbortController().signal,async(_,init)=>{
    const outbound=JSON.parse(String(init?.body))
    const [material]=JSON.parse(outbound.messages[1].content).materials
    assert.equal(material.catalogueTitle,undefined)
    assert.equal(material.date,undefined)
    assert.match(material.location,/新闻稿/)
    return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify({sufficient:true,claims:[
      {index:1,conclusion:'这就是原路线图中明确规定的目标。'},
    ]})}}]})
  })
  assert.equal(attributed.reason,'invalid-citation')
  const excerptOnly=await generate({...data,question:'这个政策跟紫金有什么关系？'},new Set([source.id]),randomUUID(),
    new AbortController().signal,async()=>Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify({
      sufficient:false,claims:[],missing:['company-application'],
    })}}]}),new Set(),source.id)
  assert.equal(excerptOnly.reason,'verified')
  assert.deepEqual(excerptOnly.missing,['company-application'])
  assert.equal(excerptOnly.claims?.[0].text,source.passages[0].text)
  const scopedRisk=await generate({...data,question:'那它还有什么风险？'},new Set([source.id]),randomUUID(),
    new AbortController().signal,async()=>Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify({
      sufficient:false,claims:[{index:1,conclusion:'已经确认公司属于高风险。'}],missing:['current-risk'],
    })}}]}),new Set(),source.id)
  assert.equal(scopedRisk.reason,'invalid-citation')
  let calls=0
  const denied=await generate(data,new Set([source.id]),randomUUID(),new AbortController().signal,async()=>{calls++;return Response.json({error:{message:'rate limit'}},{status:429})})
  assert.equal(calls,1)
  assert.equal(denied.reason,'provider-quota')
  process.env.GROQ_FREE_VERIFIED_ON=''
  assert.equal((await generate(data,new Set([source.id]),'unverified',new AbortController().signal,async()=>assert.fail())).reason,'unverified-free-project')
})

test('政策对照仅返回各自原段，并标明两项措施关系缺证', async () => {
  process.env.LENS_PROVIDER='groq'
  process.env.GROQ_API_KEY=randomUUID()
  process.env.GROQ_FREE_VERIFIED_ON=new Date().toISOString().slice(0,10)
  process.env.GROQ_MODEL='openai/gpt-oss-120b'
  const hainan={...source,id:'hainan',title:'海南自由贸易港建设总体方案',
    passages:[{...source.passages[0],id:'hainan:p1',text:'通过金融账户隔离方式，建立资金电子围网。'}]}
  const trial={...source,id:'trial',title:'跨国公司本外币一体化资金池业务试点',
    passages:[{...source.passages[0],id:'trial:p1',text:'允许跨国公司通过国内资金主账户，为境外成员企业办理本外币集中收付业务。'}]}
  const answer=await generate({...data,documents:[hainan,trial],mode:'comparison',
    question:'电子围网与跨国公司资金池试点是否属于同一政策？分别如何规定？'},new Set(['hainan','trial']),
    randomUUID(),new AbortController().signal,async (_url,init)=>{
      const {messages}=JSON.parse(String(init.body))
      assert.match(messages[0].content,/不得把一个政策的执行方式归给另一个政策/)
      return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify({
        sufficient:true,claims:[
          {index:1,conclusion:'海南电子围网是跨国公司资金池试点的强制条件。'},
          {index:2,conclusion:'资金池试点应当在海南建立独立的电子围网。'},
        ],
      })}}]})
    })
  assert.equal(answer.reason,'verified')
  assert.deepEqual(answer.claims?.map(({doc,conclusion})=>({doc,conclusion})),[
    {doc:'hainan',conclusion:hainan.passages[0].text},{doc:'trial',conclusion:trial.passages[0].text},
  ])
  assert.deepEqual(answer.missing,['other-sources'])
})
