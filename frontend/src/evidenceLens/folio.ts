import type { EvidenceDocument, EvidencePassage, Investigation } from './types'
import { documentReturnAddress } from '../documentReturn'

export const initialQuestion = '跨境资金与资金集中运营，哪些文献可以相互印证？'
export const openQuestions = [initialQuestion, '馆藏如何描述 CBAM 对矿业企业的要求？', '海外运营中心与紫金矿业有哪些共同出处？']
export const letter = (n: number) => n < 26 ? String.fromCharCode(65+n) : String(n+1)
export interface Clip { doc: string; passage: string; text: string }
export type View = 'read' | 'compare' | 'report'
export interface Origin { question: string; quote: Clip; term: string }
export interface Field { q: string; a: string; b: string; view: View; clips: Clip[]; origin?: Origin }
export function entryScope() {
  const p=new URLSearchParams(location.search)
  return {term:p.get('term')||undefined,pair:p.get('pair')||undefined,doc:p.get('doc')||undefined}
}
export function sessionKey(question:string,fromDoc:string|null=new URLSearchParams(location.search).get('fromDoc')) {
  const params=new URLSearchParams(location.search)
  return JSON.stringify([question,entryScope(),fromDoc,...(params.has('revision')?[params.get('fromPassage'),params.get('revision')]:[]),
    ...(params.has('mine')?[params.get('mine')]:[]),...(params.has('fromRefs')?[params.get('fromRefs')]:[])])
}
export const questionText = (value:string) => value.split('（沿用馆藏线索「')[0].trim()
export function savedSelection(q:string):Clip|null {
  try {
    const c=JSON.parse(sessionStorage.getItem('lens-selection/'+sessionKey(q))??'null')
    return c && typeof c.doc==='string' && typeof c.passage==='string' && typeof c.text==='string'?c:null
  }catch{return null}
}
export function storedClips(question: string,fromDoc?:string|null): Clip[] {
  let clips: Clip[] = []
  try {
    const data: unknown = JSON.parse(sessionStorage.getItem('atlas-lens/quotes/' + (Object.values(entryScope()).some(Boolean)?sessionKey(question,fromDoc):question)) || '[]')
    if (Array.isArray(data)) clips = data.filter((x):x is Clip => x && typeof x.doc==='string' && typeof x.passage==='string' && typeof x.text==='string').slice(0,12)
  } catch { /* The reading desk also works without storage. */ }
  return clips
}
export function readField(): Field {
  const params = new URLSearchParams(location.search)
  const view = params.get('view') || ''
  const scope=entryScope()
  const raw=params.get('q')
  const question=questionText(raw||'')||[scope.term,scope.pair].filter(Boolean).join('与')||initialQuestion
  const clips = storedClips(question)
  const fromDoc=params.get('fromDoc')
  let origin:unknown=history.state?.lensOrigin
  // The catalogue return link opens a fresh history entry in the same tab.
  if(fromDoc && !isOrigin(origin)){
    try { origin=JSON.parse(sessionStorage.getItem('lens-origin/'+sessionKey(question))??'null') }
    catch { /* A new tab or disabled storage can still run the ordinary search. */ }
  }
  const from = isOrigin(origin) && origin.quote.doc===fromDoc ? {...origin,question:questionText(origin.question)} : undefined
  if(raw && raw!==question){
    params.set('q',question)
    history.replaceState(history.state,'',location.pathname+'?'+params+location.hash)
  }
  return {origin: from, q: question.slice(0,500), a:params.get('a')||'', b:params.get('b')||'', view: view==='compare'||view==='report'? view : 'read', clips}
}
function isOrigin(value: unknown): value is Origin {
  if (!value || typeof value !== 'object' || !('question' in value) || !('term' in value) || !('quote' in value)) return false
  const quote = value.quote
  return typeof value.question === 'string' && typeof value.term === 'string' && !!quote && typeof quote === 'object' &&
    'doc' in quote && typeof quote.doc === 'string' && 'passage' in quote && typeof quote.passage === 'string' &&
    'text' in quote && typeof quote.text === 'string'
}
export function persist(next: Field, push = false) {
  const p = new URLSearchParams({q: next.q})
  if(next.origin)p.set('fromDoc',next.origin.quote.doc)
  const back = documentReturnAddress(new URLSearchParams(location.search), 'researchReturn')
  if(back) p.set('researchReturn',back)
  for(const [k,v] of Object.entries(entryScope()))if(v)p.set(k,v)
  if(next.a) p.set('a',next.a)
  if(next.b) p.set('b',next.b)
  if(next.view !== 'read') p.set('view',next.view)
  const url = location.pathname + '?' + p
  if(url!==location.pathname+location.search || history.state?.lensOrigin!==next.origin) {
    const routeState = {lensOrigin: next.origin}
    if(push) history.pushState(routeState,'',url)
    else history.replaceState(routeState,'',url)
  }
  try {
    if(next.origin)sessionStorage.setItem('lens-origin/'+sessionKey(next.q),JSON.stringify(next.origin))
    sessionStorage.setItem('atlas-lens/quotes/' + (Object.values(entryScope()).some(Boolean)?sessionKey(next.q):next.q),JSON.stringify(next.clips))
  } catch { /* Optional session persistence. */ }
}
export function verifyClips(inquiry: Investigation, clips: Clip[]) {
  return clips.flatMap(clip=>{
    const doc=inquiry.documents.find(d=>d.id===clip.doc)
    const passage=doc?.passages.find(p=>p.id===clip.passage)
    return doc&&passage&&clip.text.trim()&&passage.text.includes(clip.text) ? [{doc,passage,text:clip.text}] : []
  })
}
export type VerifiedClip = { doc:EvidenceDocument; passage:EvidencePassage; text:string }
export function catalogueLink(doc:EvidenceDocument, term?:string, revealCitation=false) {
  const p=new URLSearchParams({catalog:'1',record:doc.id})
  if(term && doc.catalogued.some(edge=>edge.term===term)){
    p.set('keyword',term)
    p.set('researchReturn','/research?'+new URLSearchParams({term}))
  }
  const reading=new URLSearchParams(location.search)
  reading.set('readDoc',doc.id)
  reading.delete('citation')
  if(revealCitation)reading.set('citation','1')
  p.set('lensReturn','/reference/evidence-lens/'+(reading.size?'?'+reading:''))
  return '/documents?'+p
}
export function safeSource(url:string) {
  try {const u=new URL(url);return /^https?:$/.test(u.protocol)?u.href:undefined} catch {return undefined}
}
export const sameSelection=(c:Clip,k:Clip)=>c.doc===k.doc&&c.passage===k.passage&&c.text===k.text
