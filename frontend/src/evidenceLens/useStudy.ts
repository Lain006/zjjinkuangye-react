import { useCallback, useEffect, useRef, useState } from 'react'
import { z } from 'zod'
import { entryScope, sessionKey, type Clip } from './folio'
import { publicationEdition, watchPublication } from '../api'

const claim=z.object({doc:z.string(),passage:z.string(),conclusion:z.string(),text:z.string()})
const result=z.object({reason:z.string(),model:z.string().optional(),synthesized:z.literal(true).optional(),claims:z.array(claim).max(5).optional()})
type Result=z.infer<typeof result>
function saved(q:string):Result|null {
  try {
    const stored=JSON.parse(sessionStorage.getItem('lens-study/'+sessionKey(q))??'null')
    return stored?.edition===publicationEdition()?result.safeParse(stored.value).data??null:null
  } catch {return null}
}
export const messages:Record<string,string>={
  'missing-key':'馆藏检索 · 模型密钥未配置','unverified-free-project':'免费账户资格待核验','no-authorized-evidence':'公开摘录授权待配置',
  'model-unavailable':'模型访问权限或型号不可用','region-restricted':'模型在当前地区不可用','site-quota':'本站今日额度已用尽',
  'provider-quota':'Groq 等上游模型服务的额度或速率已达上限','busy':'研究请求已满，请稍后重试','user-rate':'本站提问过于频繁，请稍后重试',
  'service-unavailable':'模型服务暂不可用','timeout':'模型请求超时','cancelled':'已取消自动研究','working':'正在核查已授权摘录…',
  'insufficient':'现有证据不足以支持该结论。','invalid-citation':'引文核验失败，本次未生成研究稿。','incomplete-output':'模型输出不完整，本次未生成研究稿。',
  'private-input':'问题含可能敏感的信息，已保留在馆藏检索。请删去私人信息后重新提问。',
  'ready':'免费模型可用','verified':'研究稿 · 已逐段核对引文','checking':'正在核对模式'
}
export function useStudy(initial:string) {
  const [status,setStatus]=useState('checking'),[entry,setEntry]=useState(()=>({q:initial,value:saved(initial)}))
  const [provider,setProvider]=useState('GroqCloud')
  const [revision,setRevision]=useState(0)
  const pending=useRef<AbortController|null>(null)
  const stop=useCallback(()=>{pending.current?.abort();pending.current=null},[])
  const restore=useCallback((q:string)=>{stop();setEntry({q,value:saved(q)})},[stop])
  useEffect(()=>watchPublication(()=>{
    stop()
    setEntry(previous=>({q:previous.q,value:null}))
    setRevision(value=>value+1)
  }),[stop])
  useEffect(()=>{
    const ac=new AbortController()
    fetch('/api/v1/lens/status',{signal:ac.signal}).then(async r=>{
      if(!r.ok)throw Error()
      const s=await r.json()
      if(!ac.signal.aborted){setStatus(s.reason);setProvider(s.provider==='gemini'?'Google Gemini':'GroqCloud')}
    }).catch(()=>{if(!ac.signal.aborted)setStatus('service-unavailable')})
    return ()=>{ac.abort();stop()}
  },[stop,revision])
  async function ask(q:string, sourceDocument:string|undefined, focus:(clips:Clip[],synthesized:boolean)=>void){
    stop()
    const controller=new AbortController()
    pending.current=controller
    setEntry({q,value:{reason:'working'}})
    try{
      const scope=entryScope()
      if(sourceDocument)scope.doc=sourceDocument
      const r=await fetch('/api/v1/lens/study',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:q,scope,consent:true}),signal:controller.signal})
      if(!r.ok) throw Error()
      const value=result.parse(await r.json())
      if(controller.signal.aborted)return
      setEntry({q,value})
      if(value.reason==='verified'||value.reason==='insufficient'){
        try{sessionStorage.setItem('lens-study/'+sessionKey(q),JSON.stringify({edition:publicationEdition(),value}))}catch{/* optional */}
        if(value.claims?.length)focus(value.claims.map(c=>({doc:c.doc,passage:c.passage,text:c.text})),value.synthesized===true)
      }
    }catch{if(!controller.signal.aborted)setEntry({q,value:{reason:'service-unavailable'}})}
    finally{if(pending.current===controller)pending.current=null}
  }
  function cancel(){stop();setEntry(e=>({...e,value:{reason:'cancelled'}}))}
  return {provider,status,entry,restore,ask,cancel,stop}
}
