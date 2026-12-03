import { createRoot } from 'react-dom/client'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowRight, ArrowUpRight, ChevronDown, ChevronLeft, ChevronRight, CircleDot, Feather, Layers, LibraryBig, Search, X } from 'lucide-react'
import '@fontsource-variable/newsreader'
import '../atlas/tokens.css'
import './lens.css'
import { SourcePlate } from './SourcePlate'
import { Collation, Manuscript } from './Collation'
import { investigate, scopeEvidence } from './retrieval'
import type { Investigation } from './types'
import { sessionKey, savedSelection, entryScope, storedClips, letter, openQuestions, persist, questionText, readField, sameSelection, verifyClips, type Field, type Origin, type Clip } from './folio'
import azurite from '../expeditionJournal/art/prints/azurite.webp'

import { useStageMotion } from '../stageMotion'
import { useStudy, messages } from './useStudy'
import { watchPublication } from '../api'
import { documentReturnAddress } from '../documentReturn'

type Load = {q:string; phase:'loading'} | {q:string;phase:'error';message:string} | {q:string;phase:'ready';data:Investigation}
function App(){
  const [field,setField]=useState(readField)
  const [input,setInput]=useState(field.q),[refresh,setRefresh]=useState(0)
  const [state,setState]=useState<Load>({q:field.q,phase:'loading'})
  const [choice,setChoice]=useState<Clip|null>(()=>savedSelection(field.q)),[anchor,setAnchor]=useState<Origin|null>(null)
  const [examples,setExamples]=useState(false),[listOpen,setListOpen]=useState(false),[toast,setToast]=useState('')
  const study=useStudy(field.q)
  const [consent,setConsent]=useState(false)
  const manual=useRef(false)
  const jumpToClaim=useRef(false)
  const prompt=useRef<HTMLTextAreaElement>(null)
  const motion=useStageMotion()
  useEffect(()=>{document.documentElement.dataset.motion=motion},[motion])
  const restoreStudy=study.restore
  const topic=field.q
  const originTerm=field.origin?.term
  const scopeKey=JSON.stringify(entryScope())
  const back=documentReturnAddress(new URLSearchParams(location.search),'researchReturn')??'/research'
  useEffect(()=>watchPublication(()=>{
    setState({q:topic,phase:'loading'})
    setRefresh(value=>value+1)
    setChoice(null)
    setAnchor(null)
  }),[topic])
  useEffect(()=>{
    const controller=new AbortController()
    setState({q:topic,phase:'loading'})
    const scope=entryScope()
    // An origin title helps local retrieval. Only a matching, currently published passage may be displayed.
    const lookup=originTerm && topic.length<360 ? (topic+' '+originTerm).slice(0,360) : topic
    investigate(lookup,controller.signal).then(data=>{
      if(!controller.signal.aborted)setState({q:topic,phase:'ready',data:scopeEvidence({...data,question:topic},scope)})
    }).catch(e=>{
      if(!controller.signal.aborted)setState({q:topic,phase:'error',message:e instanceof Error?e.message:'馆藏服务暂时无法连接。'})
    })
    return ()=>controller.abort()
  },[topic,originTerm,refresh,scopeKey])
  useEffect(()=>{
    function restore(){const f=readField();restoreStudy(f.q);setField(f);setInput(f.q);setAnchor(null);setChoice(savedSelection(f.q));setExamples(false);setListOpen(false)}
    addEventListener('popstate',restore)
    return ()=>removeEventListener('popstate',restore)
  },[restoreStudy])
  useEffect(()=>{if(!toast)return;const t=setTimeout(()=>setToast(''),2600);return()=>clearTimeout(t)},[toast])
  useEffect(()=>{
    if(choice)try{sessionStorage.setItem('lens-selection/'+sessionKey(topic),JSON.stringify(choice))}catch{/* optional */}
  },[topic,choice])
  const data=state.q===topic&&state.phase==='ready'?state.data:null
  const docs=data?.documents||[]
  const active=docs.find(d=>d.id===field.a)||docs[0]
  const alt=docs.find(d=>d.id===field.b&&d.id!==active?.id)||docs.find(d=>d.id!==active?.id)
  const current=active?.passages.find(p=>p.id===choice?.passage&&active.id===choice.doc)||active?.passages[0]
  const clip:Clip|null=active&&current?(choice?.doc===active.id&&current.id===choice.passage&&current.text.includes(choice.text)?choice:{doc:active.id,passage:current.id,text:current.text}):null
  const clips=data?verifyClips(data,field.clips):[]
  const originMatch=data && field.origin && verifyClips(data,[field.origin.quote])[0]
  const origin=originMatch && field.origin ? {...field.origin,term:originMatch.doc.title} : null
  function change(f:Field,push=false){persist(f,push);setField(f)}
  function ask(raw:string,context:Origin|null=null){
    const question=questionText(raw)
    if(!question){prompt.current?.focus();return}
    if(question.length>360){prompt.current?.setCustomValidity('研究问题最多 360 个字符。');prompt.current?.reportValidity();return}
    const next:Field={q:question,a:'',b:'',view:'read',clips:storedClips(question),origin:context||undefined}
    if(question!==field.q){
      change(next,true)
    }else {change({...field,view:'read',origin:context??field.origin});setRefresh(n=>n+1)}
    manual.current=false
    study.restore(question)
    if(consent && study.status==='ready') void study.ask(question,context?.quote.doc,(clips,synthesized)=>{
      if(manual.current || !clips.length)return
      const first=clips[0], second=clips.find(c=>c.doc!==first.doc)
      setField(f=>{
        if(f.q!==question)return f
        const merged=[...f.clips,...clips.filter(c=>!f.clips.some(k=>sameSelection(k,c)))]
        const selected={...f,view:synthesized?'report' as const:f.view,a:first.doc,b:second?.doc??'',clips:merged.slice(0,12)}
        persist(selected)
        return selected
      })
      setChoice(first)
    })
    setInput(question);setChoice(null);setAnchor(null);setExamples(false);setListOpen(false);setToast('')
  }
  function submit(e:FormEvent){e.preventDefault();ask(input,anchor)}
  function read(id:string,selection?:Clip){manual.current=true;setChoice(selection||null);setListOpen(false);change({...field,a:id,view:'read'})}
  function readConclusion(id:string,selection:Clip){
    jumpToClaim.current=true
    read(id,selection)
  }
  const focusedPassage=clip?.passage
  useEffect(()=>{
    if(field.view!=='read'||!focusedPassage||!jumpToClaim.current)return
    jumpToClaim.current=false
    const witness=document.querySelector<HTMLElement>('.witness-tab')
    witness?.focus({preventScroll:true})
    witness?.scrollIntoView({block:'nearest',behavior:'instant'})
  },[field.view,focusedPassage])
  function addQuotes(incoming:Clip[],report=false){
    const next=[...field.clips]
    for(const c of incoming)if(!next.some(x=>sameSelection(x,c))&&next.length<12)next.push(c)
    change({...field,clips:next,view:report?'report':field.view})
    setToast(next.length===field.clips.length?'此引文已收录或本稿已满十二条。':'引文和原始出处已收入对读稿。')
  }
  function follow(){
    if(!clip||!active)return
    const term=active.title.length<=130?active.title:active.title.slice(0,130)
    setAnchor({question:topic,quote:clip,term});setInput('');prompt.current?.focus();prompt.current?.scrollIntoView({block:'center',behavior:'instant'})
  }
  function returnToOrigin(origin:Origin){
    change({q:origin.question,a:origin.quote.doc,b:'',view:'read',clips:storedClips(origin.question)},true)
    setInput(origin.question);setChoice(origin.quote);setAnchor(null);setListOpen(false)
  }
  function editQuestion(){prompt.current?.focus();prompt.current?.select()}
  return <div className="lens-app" data-design="atlas">
    <a className="skip" href="#research-question">跳至研究问题</a>
    <header className="lens-nav"><a className="atlas-sign" href="/"><span className="sign-mark" aria-hidden="true">⌖</span>紫金勘探手记</a>
      <span className="nav-divider"/><span className="nav-context">跨境合规研究</span><nav><a href={back}><span className="nav-full">证据</span>研究室 <ArrowUpRight/></a><a href="/documents?catalog=1">文献馆藏 <ArrowUpRight/></a></nav></header>
    <main>
      <section className="lens-head" aria-label="提出研究问题">
        <div className="lens-title"><div className="series">GEOLOGICAL EXPEDITION ATLAS</div><h1>证据透镜<span>The Evidence Lens</span></h1></div>
        <form className="inquiry" onSubmit={submit}><label htmlFor="research-question"><Feather/> 研究问题</label>
          <div className="inquiry-line"><textarea id="research-question" ref={prompt} rows={2} maxLength={360} value={input} onChange={e=>{e.target.setCustomValidity('');setInput(e.target.value)}} placeholder="提出问题，寻找可逐字核对的出处…" onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();ask(input,anchor)}}}/><button className="submit" disabled={!input.trim()}><span>调阅</span><ArrowRight/></button></div>
          {Object.values(entryScope()).some(Boolean)&&<a className="anchor" href={location.pathname+'?'+new URLSearchParams({q:topic,researchReturn:back})}>改为全馆检索</a>}
          {anchor&&<button type="button" className="anchor" onClick={()=>{setAnchor(null);prompt.current?.setCustomValidity('')}}>沿用引文 · {anchor.term} <X/></button>}
          <div className="prompt-meta"><button type="button" aria-expanded={examples} onClick={()=>setExamples(!examples)}>换一道考题 <ChevronDown/></button><span><i/> {messages[study.status]??'模型状态未知'}</span></div>
          {study.status==='ready'&&<label><input type="checkbox" checked={consent} onChange={e=>{setConsent(e.target.checked);if(!e.target.checked)study.cancel()}}/> 自动研究 · 同意将本次问题及授权公开摘录发送给 {study.provider} 处理。请仅输入公开信息。</label>}
          {study.entry.q===topic&&study.entry.value?.reason==='working'&&<button type="button" onClick={study.cancel}>取消自动研究</button>}
          {examples&&<div className="questions">{openQuestions.map(q=><button type="button" key={q} onClick={()=>ask(q)}>{q} <ArrowRight/></button>)}</div>}
          {origin&&!anchor&&<details className="follow-origin"><summary>追问起点 · {origin.term}</summary><blockquote>{origin.quote.text}</blockquote><button type="button" onClick={()=>returnToOrigin(origin)}>回到起始引文 ↗</button></details>}
        </form>
      </section>
      <div className="workspace">
        <div className="work-heading"><h2><CircleDot/> 考证台</h2><nav aria-label="研究视图">{(['read','compare','report'] as const).map((v,i)=><button key={v} aria-pressed={(docs.length?field.view:'read')===v} onClick={()=>{manual.current=true;setListOpen(false);change({...field,view:v})}} disabled={v!=='read'&&!active}>
          {i===0?<Search/>:i===1?<Layers/>:<Feather/>}{['校读原件','跨件对读','对读稿'][i]}{v==='report'&&clips.length>0&&<sup>{clips.length}</sup>}</button>)}</nav></div>
        {study.entry.q===topic&&study.entry.value&&<section className="finding-basis" aria-live="polite"><strong>{messages[study.entry.value.reason]??'服务暂不可用'}</strong>
          {data&&study.entry.value.reason==='verified'&&field.view!=='report'&&<button onClick={()=>change({...field,view:'report'})}>查看对读稿</button>}</section>}
        {!data?(state.phase==='error'&&state.q===topic?<section className="desk-state" role="alert"><h2>{topic.length>360?'研究问题过长':'馆藏暂未送达'}</h2><p>{state.message}</p><button className="brass-button" onClick={()=>topic.length>360?editQuestion():setRefresh(n=>n+1)}>{topic.length>360?'修改问题':'重新调阅'}</button></section>:<section className="desk-state" role="status"><h2>正在调阅馆藏</h2><p>读取已发布文献与编目关系…</p></section>):
        !docs.length?<section className="desk-state empty" role="status"><i>Open question</i><h2>这个问题仍缺原始材料。</h2><p>{data.gaps[0]||'本次查询在已发布馆藏中没有找到可核对的文献。'}</p><p className="question-echo">“{data.question}”</p><button className="brass-button" onClick={editQuestion}>修改问题</button></section>:
        field.view==='report'?<Manuscript data={data} clips={clips} conclusions={study.entry.q===topic&&study.entry.value?.synthesized
          ? (study.entry.value.claims??[]).flatMap(c=>verifyClips(data,[{doc:c.doc,passage:c.passage,text:c.text}]).map(clip=>({...clip,conclusion:c.conclusion})))
          : []} onConclusion={readConclusion} onRead={read} onRemove={c=>change({...field,clips:field.clips.filter(x=>!sameSelection(c,x))})} onReturn={()=>change({...field,view:'read'})}/>:
        field.view==='compare'?<Collation data={data} a={active} b={alt} onB={b=>{manual.current=true;change({...field,b})}} onRead={read} onPin={c=>addQuotes(c,true)}/>:
        <div className="reading-station" onPointerDownCapture={()=>{manual.current=true}}>
          <aside className="document-rail" data-open={listOpen}><div className="rail-title"><span><LibraryBig/>调阅卷宗</span><small>{docs.length} 件</small><button aria-label="展开或收起文献目录" aria-expanded={listOpen} onClick={()=>setListOpen(!listOpen)}><ChevronDown/></button></div>
            <ol>{docs.map((d,i)=><li key={d.id}><button onClick={()=>read(d.id)} aria-current={active.id===d.id?'true':undefined}><i>{letter(i)}</i><span>{d.title}<small>{d.sourceName}</small></span></button></li>)}</ol>
            <div className="rail-index"><img src={azurite} alt=""/><span>Azurite <i>·</i> Kurr, 1859<small>图鉴藏版 · 蓝铜矿</small></span></div>
          </aside>
          <div className="active-document">
            <div className="plate-bar"><span><i>{letter(docs.indexOf(active))}</i> 文献校读</span><div><button aria-label="上一份文献" disabled={docs.indexOf(active)===0} onClick={()=>read(docs[docs.indexOf(active)-1].id)}><ChevronLeft/></button><span>{docs.indexOf(active)+1} / {docs.length}</span><button aria-label="下一份文献" disabled={docs.indexOf(active)===docs.length-1} onClick={()=>read(docs[docs.indexOf(active)+1].id)}><ChevronRight/></button></div></div>
            <SourcePlate key={active.id} doc={active} number={docs.indexOf(active)} clip={clip} onClip={c=>{manual.current=true;setChoice(c)}} pinned={!!clip&&clips.some(c=>c.doc.id===clip.doc&&c.passage.id===clip.passage&&c.text===clip.text)} onPin={()=>clip&&addQuotes([clip])} onFollow={follow}/>
          </div>
        </div>}
        {data&&docs.length>0&&field.view==='read'&&<details className="finding-basis"><summary>检索依据与材料边界 <span>{data.terms.join(' · ')}</span></summary><p>{data.terms.length>1&&data.comparison.every(row=>row.catalogueDocumentIds.length>0)&&<>共同编目涉及 {data.sharedDocumentIds.length} 篇。</>}计数以本次发布馆藏中的文献为单位。</p>{data.comparison.map(c=><p key={c.term}>{c.term} · 精确编目 {c.catalogueDocumentIds.length} 件，全文候选 {c.fullTextDocumentIds.length} 件，联合候选 {c.documentIds.length} 件，{c.directDocumentIds.length} 件含可匹配的原句。</p>)}{data.gaps.map(g=><p key={g}>{g}</p>)}</details>}
      </div>
    </main>
    {toast&&<div className="status-toast" role="status">{toast}</div>}
  </div>
}
createRoot(document.getElementById('root')!).render(<App/>)
