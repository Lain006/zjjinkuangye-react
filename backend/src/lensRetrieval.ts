import { z } from 'zod'
import { topicOptions } from './topics.ts'
import { buildTermIndex, findTerms, normalizeTerm } from './termIndex.ts'
import type { EvidenceDocument, EvidencePassage, Investigation } from './lensTypes.ts'

const edgeSchema = z.object({
  term: z.string(), kind: z.enum(['legacy-index','source-index']), basis: z.string(), locator: z.string(), sourceUrl: z.string(),
})
const docSchema = z.object({
  revision:z.number().int().positive().optional(),
  id: z.string(), title: z.string(), sourceName: z.string(), sourceUrl: z.string(), publishDate: z.string().nullable(),
  summary:z.string().default(''), region:z.string().default(''), category:z.string().default(''), sourceType:z.string().default(''),
  topic: z.enum(topicOptions), excerpt: z.string(), evidenceLocator: z.string(), evidenceSourceUrl: z.string().nullable(),
})
const indexSchema = z.object({
  keywords: z.array(z.object({ term:z.string(), count:z.number().int().nonnegative() })),
  documents: z.array(docSchema.omit({region:true,sourceType:true}).extend({
    publishDate:z.string().nullable(), category:z.string(), summary:z.string(), keywords:z.array(edgeSchema),
    businessStage:z.string().nullable(), historicalRisk:z.enum(['高','中','低']).nullable(),
  })),
})
const pageSchema = z.object({
  items:z.array(docSchema), total:z.number().int().nonnegative(), page:z.number().int().positive(), pageSize:z.number().int().positive(),
})
type Index = z.infer<typeof indexSchema>
type Row = z.infer<typeof docSchema>
type Edge = z.infer<typeof edgeSchema>
type Key = {term:string; kind:'keyword'|'topic'|'text'; surface:string; at:number}

function sourceUrl(value: string | null | undefined) {
  try { const url = new URL(value || ''); return !url.username && !url.password && ['https:', 'http:'].includes(url.protocol) ? url.href : '' } catch { return '' }
}

async function read<T>(url:string, schema:z.ZodType<T>, signal:AbortSignal, label:string):Promise<T> {
  let res: Response
  try { res = await fetch(url, {signal,headers:{Accept:'application/json'}}) } catch (e) {
    signal.throwIfAborted()
    throw new Error(`${label}未能连接本地馆藏服务。`,{cause:e})
  }
  if (!res.ok) throw new Error(`${label}未能读取（HTTP ${res.status}）。请重试。`)
  try { return schema.parse(await res.json()) } catch (e) {
    signal.throwIfAborted()
    throw new Error(`${label}的返回格式与馆藏接口不一致。`,{cause:e})
  }
}

async function published(base:string, filter:string, value:string, signal:AbortSignal) {
  const all:Row[] = []
  const seen = new Set<string>()
  let total:number | undefined
  for (let page=1; ;page++) {
    const params=new URLSearchParams({page:String(page),pageSize:'50'})
    if(filter)params.set(filter,value)
    const data=await read(base+'/documents?'+params, pageSchema, signal,'文献目录')
    if (data.page!==page || (total!==undefined && total!==data.total) || data.items.some(doc=>seen.has(doc.id))) {
      throw new Error('馆藏分页发生变化，请重新查证。')
    }
    total=data.total
    for(const doc of data.items){seen.add(doc.id);all.push(doc)}
    if (all.length===total) return all
    if (!data.items.length || all.length>total) throw new Error('馆藏返回了不完整的分页，请重试。')
  }
}

const relation = /同篇|共同|共现|相互印证|交叉印证|互证|同一(?:篇|份|来源)|共同出处|共同提及|同时(?:涉及|提及|出现)/
const difference = /比较|对比|区别|差异|不同|异同|分别|相比|对照/
const boilerplate = /我想知道|想了解|帮我看看|说说|讲讲|是怎么回事|有什么说法|请(?:问|查找|检索|核查|帮我|列出|比较|介绍|说明|总结)?|(?:已发布的?|现有的?)?馆藏|资料库|文献库|已收录的?|查一下|查找|搜索|检索|关于|有哪些|有何|哪些|什么|如何|怎样|能否|是否|可以|有没有|相互印证|交叉印证|共同(?:出处|来源|文献|材料)|共同|同篇|共现|对比|比较|区别|差异|异同|文件|文献|材料|证据|原文|资料|条目|提到|说明|描述|涉及|相关|有无|记载|记录/g
function cleanPhrase(value:string) {
  return value.replace(boilerplate,' ').replace(/[？?！!。，“”‘’「」《》、：；;:]+/g,' ').replace(/^[\s的有]+|[\s的呢吗么]+$/g,'').trim()
}
function locate(question:string, surface:string) {
  const needle=normalizeTerm(surface)
  let at=question.indexOf(needle)
  while(at>=0){
    const end=at+needle.length
    const left=/[a-z0-9]/.test(needle[0]) && /[a-z0-9]/.test(question[at-1] || ' ')
    const right=/[a-z0-9]/.test(needle.at(-1) || ' ') && /[a-z0-9]/.test(question[end] || ' ')
    if (!left&&!right) return at
    at=question.indexOf(needle,at+1)
  }
  return -1
}

function identify(question:string,index:Index) {
  const q=normalizeTerm(question)
  const candidates:Key[]=[]
  const add=(term:string,kind:Key['kind'],surface=term)=>{
    const at=locate(q,surface)
    if(at>=0) candidates.push({term,kind,surface,at})
  }
  for(const item of index.keywords) add(item.term,'keyword')
  for(const topic of topicOptions) add(topic,'topic')
  for(const doc of index.documents){ add(doc.title,'text');add(doc.sourceName,'text') }
  // Ask the existing sourced alias register about substrings, then require its entire alias in the question.
  const entries=buildTermIndex(index)
  const seeds=new Set(q.match(/[a-z]{2,}/g) || [])
  for(let i=0;i+1<q.length;i++){const s=q.slice(i,i+2);if(/^[\u3400-\u9fff]{2}$/.test(s))seeds.add(s)}
  for(const seed of seeds) for(const hit of findTerms(entries,seed)){
    if(hit.alias?.name) add(hit.term,'keyword',hit.alias.name)
  }
  const chosen:Key[]=[]
  for(const key of candidates.sort((a,b)=>b.surface.length-a.surface.length || a.at-b.at)){
    if(chosen.some(c=>c.term===key.term || key.at>=c.at && key.at+key.surface.length<=c.at+c.surface.length))continue
    chosen.push(key)
  }
  // Keep the unrecognised side of a comparison; dropping it would invent corroboration.
  const clauses=q.split(/以及|并且|[与和、]|相比|对比|[，,？?。；;]/).filter(Boolean)
  for(const clause of clauses){
    if(chosen.some(k=>locate(clause,k.surface)>=0))continue
    const cleaned=cleanPhrase(clause)
    if(!cleaned || /^(?:的|有|能|是|请|怎么|对|互证|分别|列出|支持|及|在哪里|各自|给出)+$/.test(cleaned))continue
    if(chosen.length && !relation.test(q) && !difference.test(q))continue
    const surface=cleaned.replace(/^的|^与|^和/,'').trim()
    if(surface && !chosen.some(k=>k.term===surface))chosen.push({term:surface,kind:'text',surface,at:q.indexOf(clause)})
  }
  return chosen.sort((a,b)=>a.at-b.at)
}

function makePassages(doc:Row, edges:Edge[], terms:string[]) {
  const passages:EvidencePassage[]=[]
  const add=(text:string, locator:string, url:string, kind:EvidencePassage['kind'])=>{
    if(!text.trim() || !locator.trim() || !sourceUrl(url))return
    if(passages.some(p=>p.text===text && p.sourceUrl===url && p.locator===locator))return
    passages.push({id:doc.id+':p'+(passages.length+1),text,locator,sourceUrl:url,kind,
      matchedTerms:terms.filter(term=>locate(normalizeTerm(text),term)>=0)})
  }
  add(doc.excerpt,doc.evidenceLocator,doc.evidenceSourceUrl || doc.sourceUrl,'source-excerpt')
  for(const edge of edges) if(edge.kind==='source-index')add(edge.basis,edge.locator,edge.sourceUrl,'source-index')
  return passages
}

/** Uses only published GET endpoints. Server callers can explicitly supply the local public API base. */
export async function investigate(question:string, signal:AbortSignal, base='/api/v1', scope:LensScope={}):Promise<Investigation> {
  signal.throwIfAborted()
  const text=question.trim()
  if(!text || text.length>360) throw new Error('请用 1 至 360 个字符描述研究问题。')
  const index=await read(base+'/research',indexSchema,signal,'研究索引')
  return rankEvidence(text, signal, index, (filter,value)=>published(base,filter,value,signal), scope.doc)
}

// Search the published catalogue independently of the optional curated term index.
const equivalentTerms=[
  ['跨境资金集中运营','跨境资金集中管理','跨境资金归集','ctc'],
  ['资金池','资金归集','资金统筹'],
  ['碳边境调节机制','碳边境税','碳关税','cbam'],
  ['采掘业透明度倡议','采掘业透明度','eiti'],
  ['供应链尽职调查','供应链尽调'],
]
function lexicalMatches(question:string, corpus:Row[], indexById:Map<string,Index['documents'][number]>) {
  const query=cleanPhrase(normalizeTerm(question))
  const phrases:string[]=query.match(/[\p{Script=Han}]+|[a-z0-9][a-z0-9-]+/gu)??[]
  for(const group of equivalentTerms)if(group.some(term=>locate(query,term)>=0))
    phrases.push(...group)
  const fragments=new Set<string>()
  for(const phrase of phrases){
    if(!/^\p{Script=Han}+$/u.test(phrase)){fragments.add(phrase);continue}
    for(let start=0;start+3<=phrase.length;start++)
      for(let end=start+3;end<=Math.min(start+9,phrase.length);end++)fragments.add(phrase.slice(start,end))
  }
  const searchable=corpus.map(doc=>{
    const edges=indexById.get(doc.id)?.keywords??[]
    return {doc,heading:normalizeTerm(doc.title),fields:normalizeTerm([
      doc.title,doc.summary,doc.excerpt,doc.topic,doc.region,doc.category,doc.sourceType,doc.sourceName,
      ...edges.map(edge=>edge.term+' '+(edge.kind==='source-index'?edge.basis:'')),
    ].join(' '))}
  })
  const scores=new Map<string,number>()
  for(const fragment of fragments){
    const matches=searchable.filter(doc=>locate(doc.fields,fragment)>=0)
    if(!matches.length)continue
    const significance=Math.log2(1+corpus.length/matches.length)
    for(const {doc,heading} of matches){
      const score=fragment.length*significance+(locate(heading,fragment)>=0?3:0)
      if(score>(scores.get(doc.id)??0))scores.set(doc.id,score)
    }
  }
  return scores
}

export async function rankEvidence(text:string, signal:AbortSignal, index:Index, lookup:(filter:string,value:string)=>Promise<Row[]>, scopedDocument?:string):Promise<Investigation> {
  const keys=identify(text,index)
  const active=keys.slice(0,8)
  const terms=active.map(k=>k.term)
  const gaps:string[]=[]
  if(keys.length>active.length)gaps.push('本次查证覆盖问题中最先出现的八个对象，其余对象需分开检索。')
  const mode=relation.test(text)?'co-occurrence':difference.test(text)?'comparison':'lookup'
  const rows=new Map<string,Row>()
  const matches=new Map<string,Set<string>>()
  const indexById=new Map(index.documents.map(doc=>[doc.id,doc]))
  const corpus=await lookup('','')
  const comparison=await Promise.all(active.map(async key=>{
    const field=key.kind==='keyword'?'keyword':key.kind==='topic'?'topic':'q'
    if(key.term.length>160){gaps.push('一个检索片段超过馆藏接口的 160 字限制，请缩短该片段。');return {term:key.term,documentIds:[],directDocumentIds:[],fullTextDocumentIds:[],catalogueDocumentIds:[]}}
    const [primary,full]=await Promise.all([lookup(field,key.term),
      key.kind==='keyword'?lookup('q',key.term):Promise.resolve([])])
    const catalogueDocumentIds=key.kind==='keyword'?primary.map(d=>d.id):[]
    const ids=new Set<string>()
    for(const row of [...primary,...full]){
      ids.add(row.id)
      rows.set(row.id,row)
      const hit=matches.get(row.id) ?? new Set()
      hit.add(key.term);matches.set(row.id,hit)
    }
    return {term:key.term,documentIds:[...ids],directDocumentIds:[] as string[],fullTextDocumentIds:(field==='q'?primary:full).map(d=>d.id),catalogueDocumentIds}
  }))
  const allIndexed=active.length>=2 && active.every(key=>key.kind==='keyword')
  const sharedDocumentIds=allIndexed?comparison[0].catalogueDocumentIds.filter(id=>comparison.every(row=>row.catalogueDocumentIds.includes(id))):[]
  const lexical=lexicalMatches(text,corpus,indexById)
  // Preserve the intersection semantics of explicitly catalogued pairs.
  const minimumScore=rows.size?18:13
  const exactCoOccurrence=mode==='co-occurrence'&&allIndexed
  if(!exactCoOccurrence){
    for(const doc of corpus){
      const score=lexical.get(doc.id)??0
      const exactTitle=locate(normalizeTerm(text),doc.title)>=0
      if((exactTitle || score>=minimumScore) && !rows.has(doc.id))rows.set(doc.id,doc)
    }
  }
  const scopedRow=corpus.find(doc=>doc.id===scopedDocument)
  if(scopedRow)rows.set(scopedRow.id,scopedRow)
  const documents:EvidenceDocument[]=[...rows.values()].map(doc=>{
    const lookup=indexById.get(doc.id)
    const edges=lookup?.sourceUrl===doc.sourceUrl && lookup.publishDate===doc.publishDate?lookup.keywords:[]
    const passages=makePassages(doc,edges,terms)
    const matchedTerms=terms.filter(term=>matches.get(doc.id)?.has(term) || passages.some(p=>p.matchedTerms.includes(term)))
    for(const row of comparison){
      if(!matchedTerms.includes(row.term)) continue
      if(!row.documentIds.includes(doc.id))row.documentIds.push(doc.id)
      if(passages.some(p=>p.matchedTerms.includes(row.term)))row.directDocumentIds.push(doc.id)
    }
    return {id:doc.id,revision:doc.revision,title:doc.title,sourceName:doc.sourceName,sourceUrl:doc.sourceUrl,publishDate:doc.publishDate,topic:doc.topic,
      passages,matchedTerms,catalogueTerms:edges.filter(e=>e.kind==='legacy-index').map(e=>e.term),
      catalogued:edges.map(({term,kind,locator,sourceUrl})=>({term,kind,locator,sourceUrl}))}
  })
  const weight=(d:EvidenceDocument)=>Number(sharedDocumentIds.includes(d.id))*1000+
    d.matchedTerms.length*30+(exactCoOccurrence?0:Math.min(30,lexical.get(d.id)??0))+new Set(d.passages.flatMap(p=>p.matchedTerms)).size*20+Number(Boolean(d.passages.length))
  documents.sort((a,b)=>weight(b)-weight(a)||(b.publishDate || '').localeCompare(a.publishDate || '')||a.id.localeCompare(b.id))
  const order=new Map(documents.map((d,i)=>[d.id,i]))
  const byRank=(a:string,b:string)=>(order.get(a)??0)-(order.get(b)??0)
  sharedDocumentIds.sort(byRank)
  for(const row of comparison){
    row.directDocumentIds.sort(byRank);row.documentIds.sort(byRank);row.catalogueDocumentIds.sort(byRank)
    if(!row.documentIds.length)gaps.push(`馆藏未找到「${row.term}」对应的公开文献。`)
    else if(!row.directDocumentIds.length)gaps.push(`「${row.term}」的命中来自馆藏字段或编目；已收录的逐字摘录没有直接出现该词。`)
  }
  if(!terms.length)gaps.push('问题未包含可识别的研究对象，请补充地名、机构、研究词或原文片段。')
  if(mode==='co-occurrence' && !sharedDocumentIds.length)gaps.push('按这些研究对象的原编目，未能确立共同文献。')
  if(sharedDocumentIds.length)gaps.push('同篇编目只能证明共现。多篇转载或同一机构的表述不能单凭篇数视为独立印证。')
  let remainder=normalizeTerm(text)
  for(const key of active)remainder=remainder.replaceAll(normalizeTerm(key.surface),' ')
  const qualifiers=cleanPhrase(remainder).split(/[与和或及、,，。?？；;\s]+/).filter(s=>s.length>=2)
  const unsupported=qualifiers.filter(q=>!documents.some(doc=>doc.passages.some(p=>locate(normalizeTerm(p.text),q)>=0)))
  if(active.length && documents.length && unsupported.length)
    gaps.push(`问题中的「${unsupported.join('、')}」未在命中段落中得到逐字核对。`)
  if(/适用|必须|应当|义务|要求|豁免|违法|合法|可否|能否|处罚|罚款|税率|多少|百分之|\d+[%％]|限额|数值|阈值|门槛|截止|期限|预测|保证|是否|原因|为何/.test(text))
    gaps.push('当前摘录的事实、时间与适用范围需要逐项对照。仅凭这些馆藏命中，不能确定具体企业的法律适用、金额或义务。')
  gaps.push('馆藏检索覆盖已发布记录；可逐字核查的范围为馆藏摘录与已定位的原文索引。')
  signal.throwIfAborted()
  return {question:text,terms,mode,documents,comparison,sharedDocumentIds,gaps}
}

/** Entry scope is intersected with the published result, including its counting sets. */
export type LensScope = {term?:string;pair?:string;doc?:string;passage?:string;revision?:number}
export function scopeEvidence(data:Investigation,scope:LensScope):Investigation {
  if(!scope.term && !scope.pair && !scope.doc)return data
  const documents=data.documents.filter(d=>(!scope.doc||d.id===scope.doc) &&
    [scope.term,scope.pair].every(term=>!term||d.catalogued.some(edge=>edge.term===term)))
    .flatMap(doc=>{
      if(!scope.passage)return [doc]
      const passage=doc.passages.find(p=>p.id===scope.passage)
      return passage && scope.revision===doc.revision ? [{...doc,passages:[passage]}] : []
    })
  const ids=new Set(documents.map(d=>d.id))
  const retain=(xs:string[])=>xs.filter(id=>ids.has(id))
  return {...data,documents,sharedDocumentIds:retain(data.sharedDocumentIds),
    comparison:data.comparison.map(row=>({...row,documentIds:retain(row.documentIds),
      fullTextDocumentIds:retain(row.fullTextDocumentIds),directDocumentIds:retain(row.directDocumentIds),catalogueDocumentIds:retain(row.catalogueDocumentIds)})),
    gaps:[...(documents.length?[]:['当前研究范围内没有可核对的命中文献。']),...data.gaps]}
}
