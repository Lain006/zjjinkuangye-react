import { createRoot } from 'react-dom/client'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronDown, ChevronLeft, ChevronRight, Feather, Layers, LibraryBig, NotebookPen, X } from 'lucide-react'
import '@fontsource-variable/newsreader'
import '../atlas/tokens.css'
import './lens.css'
import { SourcePlate } from './SourcePlate'
import { Collation, Manuscript } from './Collation'
import { investigate, scopeEvidence } from './retrieval'
import type { Investigation } from './types'
import { sessionKey, savedSelection, entryScope, storedClips, letter, openQuestions, persist, questionText, readField, sameSelection, verifyClips, type Field, type Origin, type Clip } from './folio'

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
  const [panel,setPanel]=useState<'examples'|'ai'|'catalogue'|null>(null)
  const [toast,setToast]=useState('')
  const [revealCitation,setRevealCitation]=useState(()=>Number(new URLSearchParams(location.search).get('citation')==='1'))
  const panelRoot=useRef<HTMLDivElement>(null)
  const catalogueButton=useRef<HTMLButtonElement>(null)
  const study=useStudy(field.q)
  const [consent,setConsent]=useState(false)
  const manual=useRef(false)
  const prompt=useRef<HTMLTextAreaElement>(null)
  const motion=useStageMotion()
  useEffect(()=>{document.documentElement.dataset.motion=motion},[motion])
  const restoreStudy=study.restore
  const topic=field.q
  const originTerm=field.origin?.term
  const scopeKey=JSON.stringify(entryScope())
  const back=documentReturnAddress(new URLSearchParams(location.search),'researchReturn')??'/research'
  useEffect(()=>{
    if(!panel)return
    const outside=(e:Event)=>{
      if(e.target instanceof Node && !panelRoot.current?.contains(e.target))setPanel(null)
    }
    const escape=(e:KeyboardEvent)=>{
      if(e.key!=='Escape')return
      panelRoot.current?.querySelector('button')?.focus({preventScroll:true})
      setPanel(null)
    }
    document.addEventListener('pointerdown',outside)
    document.addEventListener('focusin',outside)
    document.addEventListener('keydown',escape)
    return ()=>{
      document.removeEventListener('pointerdown',outside)
      document.removeEventListener('focusin',outside)
      document.removeEventListener('keydown',escape)
    }
  },[panel])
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
    function restore(){const f=readField();restoreStudy(f.q);setField(f);setInput(f.q);setAnchor(null);setChoice(savedSelection(f.q));setPanel(null);setRevealCitation(Number(new URLSearchParams(location.search).get('citation')==='1'))}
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
    const next:Field={q:question,a:'',b:'',view:'read',clips:storedClips(question,context?.quote.doc??null),origin:context||undefined}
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
    setInput(question);setChoice(null);setAnchor(null);setPanel(null);setRevealCitation(0);setToast('')
  }
  function submit(e:FormEvent){e.preventDefault();ask(input,anchor)}
  function read(id:string,selection?:Clip){
    manual.current=true
    setChoice(selection??null)
    setRevealCitation(value=>selection?value+1:0)
    if(panel==='catalogue'||(!selection&&field.view!=='read'))catalogueButton.current?.focus({preventScroll:true})
    setPanel(null)
    change({...field,a:id,view:'read'})
  }
  function turnTo(view:Field['view']){
    manual.current=true
    if(view==='read')catalogueButton.current?.focus({preventScroll:true})
    setPanel(null)
    setRevealCitation(0)
    change({...field,view})
  }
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
    change({q:origin.question,a:origin.quote.doc,b:'',view:'read',clips:storedClips(origin.question,null)},true)
    study.restore(origin.question)
    setInput(origin.question);setChoice(origin.quote);setAnchor(null);setPanel(null);setRevealCitation(value=>value+1)
  }
  function editQuestion(){prompt.current?.focus();prompt.current?.select()}
  const docIndex=active?docs.indexOf(active):0
  const studyResult=study.entry.q===topic?study.entry.value:null
  return <div className="lens-app" data-design="atlas">
    <a className="skip" href="#research-question">跳至研究问题</a>
    <header className="lens-masthead">
      <a className="journal-home" href="/" aria-label="返回紫金勘探手记"><span aria-hidden="true">⌖</span><span>紫金勘探手记</span></a>
      <h1>证据透镜 <i lang="en">The Evidence Lens</i></h1>
      <nav aria-label="馆内导航"><a href={back}><ArrowLeft/>研究室</a><a href="/documents?catalog=1">文献馆藏 <ArrowUpRight/></a></nav>
    </header>
    <main className="lens-desk">
      <form className="inquiry" onSubmit={submit}>
        <div className="question-line">
          <label htmlFor="research-question"><Feather/><span>研究问题</span></label>
          <textarea id="research-question" ref={prompt} rows={1} maxLength={360} value={input} placeholder="输入研究问题…" onChange={e=>{e.target.setCustomValidity('');setInput(e.target.value)}} onKeyDown={e=>{
            if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();ask(input,anchor)}
          }}/>
          <button className="submit" disabled={!input.trim()}>调阅 <ArrowRight/></button>
        </div>
        <div className="question-tools">
          <div className="desk-disclosure" ref={panel==='ai'?panelRoot:undefined}>
            <button type="button" id="ai-trigger" aria-expanded={panel==='ai'} aria-controls="ai-options" onClick={()=>setPanel(panel==='ai'?null:'ai')}>
              <span className="ai-indicator" data-enabled={consent&&study.status==='ready'}/>AI 问答{consent&&study.status==='ready'?' · 已启用':''}<ChevronDown/>
            </button>
            {panel==='ai'&&<div className="desk-slip consent-slip" id="ai-options">
              <strong>{messages[study.status]??'模型状态未知'}</strong>
              {study.status==='ready'&&<label><input type="checkbox" checked={consent} onChange={e=>{setConsent(e.target.checked);if(!e.target.checked)study.cancel()}}/><span>同意将本次问题及已授权的公开摘录发送至 {study.provider}，用于生成有引用的研究稿。请仅输入公开信息。</span></label>}
            </div>}
          </div>
          {study.status!=='ready'&&study.status!=='checking'&&<span className="ai-state" role="status">{messages[study.status]??'模型状态未知'}</span>}
          <div className="desk-disclosure examples-trigger" ref={panel==='examples'?panelRoot:undefined}>
            <button type="button" aria-expanded={panel==='examples'} aria-controls="question-examples" onClick={()=>setPanel(panel==='examples'?null:'examples')}>示例问题 <ChevronDown/></button>
            {panel==='examples'&&<div className="desk-slip questions" id="question-examples">{openQuestions.map(q=><button type="button" key={q} onClick={()=>{prompt.current?.focus({preventScroll:true});ask(q)}}>{q} <ArrowRight/></button>)}</div>}
          </div>
        </div>
        {Object.values(entryScope()).some(Boolean)&&<a className="anchor" href={location.pathname+'?'+new URLSearchParams({q:topic,researchReturn:back})}>改为全馆检索</a>}
        {anchor&&<button type="button" className="anchor" onClick={()=>{setAnchor(null);prompt.current?.setCustomValidity('')}}>沿用引文 · {anchor.term} <X/></button>}
        {origin&&!anchor&&<details className="follow-origin"><summary>追问起点 · {origin.term}</summary><blockquote>{origin.quote.text}</blockquote><button type="button" onClick={()=>returnToOrigin(origin)}>回到起始引文 ↗</button></details>}
      </form>
      <div className="workspace">
        {studyResult&&<section className="study-feedback" aria-live="polite">
          <span>{messages[studyResult.reason]??'服务暂不可用'}</span>
          {studyResult.reason==='working'&&<button onClick={study.cancel}>取消自动研究</button>}
        </section>}
        {data&&active&&<div className="desk-tools">
          <div className="document-tools">
            <div className="desk-disclosure" ref={panel==='catalogue'?panelRoot:undefined}>
              <button className="catalogue-trigger" ref={catalogueButton} aria-label={`件目 · ${docs.length} 份文献`} aria-expanded={panel==='catalogue'} aria-controls="lens-catalogue" onClick={()=>setPanel(panel==='catalogue'?null:'catalogue')}><LibraryBig/>件目 <ChevronDown/></button>
              {panel==='catalogue'&&<nav className="desk-slip document-rail" id="lens-catalogue" aria-label="调阅卷宗">
                <div className="slip-caption">调阅卷宗 <span>{docs.length} 件</span></div>
                <ol>{docs.map((d,i)=><li key={d.id}><button onClick={()=>read(d.id)} aria-current={active.id===d.id?'true':undefined}><i>{letter(i)}</i><span>{d.title}<small>{d.sourceName}</small></span></button></li>)}</ol>
              </nav>}
            </div>
            {field.view==='read'&&<div className="plate-bar">
              <button aria-label="上一份文献" disabled={docIndex===0} onClick={()=>read(docs[docIndex-1].id)}><ChevronLeft/></button>
              <span aria-live="polite">{docIndex+1} / {docs.length}</span>
              <button aria-label="下一份文献" disabled={docIndex===docs.length-1} onClick={()=>read(docs[docIndex+1].id)}><ChevronRight/></button>
            </div>}
          </div>
          <nav className="reading-links" aria-label="研究视图">
            <button aria-pressed={field.view==='compare'} onClick={()=>turnTo('compare')}><Layers/>跨件对读</button>
            <button aria-pressed={field.view==='report'} onClick={()=>turnTo('report')}><NotebookPen/>对读稿{clips.length>0&&<sup>{clips.length}</sup>}</button>
          </nav>
        </div>}
        {!data?(state.phase==='error'&&state.q===topic?<section className="desk-state" role="alert"><h2>{topic.length>360?'研究问题过长':'馆藏暂未送达'}</h2><p>{state.message}</p><button className="brass-button" onClick={()=>topic.length>360?editQuestion():setRefresh(n=>n+1)}>{topic.length>360?'修改问题':'重新调阅'}</button></section>:<section className="desk-state" role="status"><h2>正在调阅馆藏</h2><p>读取已发布文献与编目关系…</p></section>):
        !docs.length?<section className="desk-state empty" role="status"><i>Open question</i><h2>这个问题仍缺原始材料。</h2><p>{data.gaps[0]||'本次查询在已发布馆藏中没有找到可核对的文献。'}</p><p className="question-echo">“{data.question}”</p><button className="brass-button" onClick={editQuestion}>修改问题</button></section>:
        field.view==='report'?<Manuscript data={data} clips={clips} conclusions={study.entry.q===topic&&study.entry.value?.synthesized
          ? (study.entry.value.claims??[]).flatMap(c=>verifyClips(data,[{doc:c.doc,passage:c.passage,text:c.text}]).map(clip=>({...clip,conclusion:c.conclusion})))
          : []} onConclusion={read} onRead={read} onRemove={c=>change({...field,clips:field.clips.filter(x=>!sameSelection(c,x))})} onReturn={()=>turnTo('read')}/>:
        field.view==='compare'?<Collation data={data} a={active} b={alt} onB={b=>{manual.current=true;change({...field,b})}} onRead={read} onPin={c=>addQuotes(c,true)}/>:
        <div className="reading-station" onPointerDownCapture={()=>{manual.current=true}} onKeyDownCapture={()=>{manual.current=true}}>
          <SourcePlate key={active.id} doc={active} number={docIndex} clip={clip} revealCitation={revealCitation} onClip={c=>{manual.current=true;setChoice(c)}} pinned={!!clip&&clips.some(c=>c.doc.id===clip.doc&&c.passage.id===clip.passage&&c.text===clip.text)} onPin={()=>clip&&addQuotes([clip])} onFollow={follow}/>
        </div>}
        {data&&docs.length>0&&field.view==='read'&&<details className="finding-basis"><summary>检索依据与材料边界</summary><p>{data.terms.length>1&&data.comparison.every(row=>row.catalogueDocumentIds.length>0)&&<>共同编目涉及 {data.sharedDocumentIds.length} 篇。</>}计数以本次发布馆藏中的文献为单位。</p>{data.comparison.map(c=><p key={c.term}>{c.term} · 精确编目 {c.catalogueDocumentIds.length} 件，全文候选 {c.fullTextDocumentIds.length} 件，联合候选 {c.documentIds.length} 件，{c.directDocumentIds.length} 件含可匹配的原句。</p>)}{data.gaps.map(g=><p key={g}>{g}</p>)}</details>}
      </div>
    </main>
    {toast&&<div className="status-toast" role="status">{toast}</div>}
  </div>
}
createRoot(document.getElementById('root')!).render(<App/>)
