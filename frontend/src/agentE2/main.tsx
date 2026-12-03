import { useEffect, useLayoutEffect, useRef, useState, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Compass, Pause, Play, Search } from 'lucide-react'
import '@fontsource-variable/newsreader'
import { useApi } from '../api'
import type { ResearchIndex } from '../evidenceChamber/model'
import { toggleStageMotion, useStageMotion } from '../stageMotion'
import { readField, SurveyPlate, type FieldState } from './SurveyPlate'
import contours from '../expeditionJournal/art/prints/zijinshan-contours.json'
import globe from '../expeditionHome/prologue/plates/eastern.webp'
import '../atlas/tokens.css'
import './desk.css'

const EvidenceRegister = lazy(()=>import('./EvidenceRegister'))
const path='/reference/agent-e2/'
const readQuery=()=>new URLSearchParams(location.search).get('q')
function writtenField(field:FieldState){
  const params=new URLSearchParams()
  if(field.sample.length)params.set('points',field.sample.join(','))
  if(field.plan)params.set('pose','plan')
  return params
}

function App(){
  const [query,setQuery]=useState<string|null>(readQuery),[value,setValue]=useState(readQuery()??'')
  const input=useRef<HTMLInputElement>(null)
  const [field,setField]=useState(readField)
  const frame=useRef<HTMLDivElement>(null), previous=useRef<DOMRect|null>(null)
  const motion=useStageMotion(), data=useApi<ResearchIndex>('/research')
  useEffect(()=>{
    const back=()=>{const q=readQuery();setQuery(q);setValue(q??'');setField(readField())}
    window.addEventListener('popstate',back)
    return ()=>window.removeEventListener('popstate',back)
  },[])
  function search(term:string|null){
    const next=term===null?null:term.trim()
    if(next===query){setValue(next??'');return}
    const params=writtenField(field)
    if(next!==null)params.set('q',next)
    const url=params.size?path+'?'+params:path
    previous.current=frame.current?.getBoundingClientRect()??null
    if(location.pathname+location.search!==url)history.pushState(null,'',url)
    setQuery(next);setValue(next??'')
    if(next!==null)window.scrollTo({top:0,behavior:'instant'})
  }
  function updateField(next:FieldState){
    const params=new URLSearchParams(location.search)
    params.delete('points')
    params.delete('pose')
    writtenField(next).forEach((value,key)=>params.set(key,value))
    history.replaceState(null,'',params.size?path+'?'+params:path)
    setField(next)
  }
  const queryActive=query!==null
  const fieldOrigin=queryActive&&field.sample.length>0
  useLayoutEffect(()=>{
    const from=previous.current, el=frame.current
    previous.current=null
    if(!from||!el||motion!=='running')return
    const to=el.getBoundingClientRect()
    const animation=el.animate([{transformOrigin:'0 0',transform:`translate(${from.x-to.x}px,${from.y-to.y}px) scale(${from.width/to.width},${from.height/to.height})`,opacity:.75},{transformOrigin:'0 0',transform:'none',opacity:1}],{duration:460,easing:'cubic-bezier(.22,.75,.28,1)'})
    return ()=>animation.cancel()
  },[queryActive,motion])
  return <div className="e2-desk" data-design="atlas" data-query={queryActive} data-origin={fieldOrigin} data-motion={motion}>
    <a className="skip-link" href="#e2-query">跳至馆藏检索</a>
    <header className="desk-mast"><a className="mast-brand" href={path}><span className="mast-emblem"><Compass strokeWidth={1.15}/></span><span>紫金勘探手记<small>GEOLOGICAL EXPEDITION ATLAS</small></span></a>
      <nav aria-label="研究导航"><a href="/research"><BookOpen size={15}/>证据研究室 <ArrowUpRight size={13}/></a><button type="button" onClick={toggleStageMotion} disabled={motion==='reduced'} aria-label={motion==='running'?'暂停动效':'恢复动效'}>{motion==='running'?<Pause size={15}/>:<Play size={15}/>}</button></nav></header>
    <main>
      <section className="survey-sheet" aria-label="矿地考证工作台">
        <div className="contour-folio" aria-hidden="true"><svg viewBox="0 0 320 320">{contours.map((d,i)=><path d={d} key={i}/>)}</svg></div>
        <div className="desk-prose">
          <div className="desk-series"><span/>FIELD INVESTIGATIONS <i>·</i> 矿业合规</div>
          <h1>矿地考证台<span lang="en">The Surveyor’s Desk</span></h1>
          <p className="desk-intro">在矿区图版上取样，从馆藏文献中追查政策与证据。</p>
          <form className="desk-search" id="e2-query" onSubmit={e=>{e.preventDefault();search(value)}} role="search">
            <label htmlFor="query">馆藏查证</label><div><Search size={19}/><input ref={input} id="query" type="search" aria-label="查找研究词、政策或文献" maxLength={160}
              value={value} onChange={e=>setValue(e.target.value)} placeholder="输入研究词、政策或文献标题"/><button>查证 <ArrowRight size={16}/></button></div>
          </form>
          <div className="desk-examples"><span>试查</span>{['紫金矿业','CBAM','跨境资金'].map(k=><button key={k} onClick={()=>search(k)}>{k}</button>)}</div>
          {!queryActive&&<div className="desk-attribution"><img src={globe} alt=""/><span><i>Field station</i>中国 · 福建上杭<small>北纬 25°11′ 东经 116°24′</small></span></div>}
          {queryActive&&<button className="return-plate" onClick={()=>search(null)}><ArrowLeft size={14}/> 返回矿区图版</button>}
        </div>
        {(!queryActive||fieldOrigin)&&<div className="desk-art" ref={frame}>
          {fieldOrigin&&<span className="field-origin-label">取样起点 · 紫金山</span>}
          <SurveyPlate reduced={motion!=='running'} compact={fieldOrigin} field={field} onField={updateField} onSearch={search}/></div>}
      </section>
      {queryActive?<div className="desk-register"><Suspense fallback={<p role="status">正在展开文献索引…</p>}><EvidenceRegister key={query} query={query} onQuery={search} index={data}/></Suspense></div>
      :<section className="desk-terms" aria-label="馆藏研究入口"><header><span className="small-caps">CATALOGUE INDEX</span><h2>从研究词入手</h2></header>
        <div className="term-entries">{['环境社会风险','矿产资源','海外运营中心'].map(term=>{
          const row=data.status==='ready'?data.data.keywords.find(k=>k.term===term):undefined
          if(data.status==='ready'&&!row)return null
          return <button key={term} onClick={()=>search(term)}><span>{term}<small>{row?row.count+' 篇关联文献':'检索馆藏'}</small></span><ArrowUpRight size={18}/></button>
        })}<button onClick={()=>search('')}><span>全部文献<small>按馆藏编目查阅</small></span><ArrowRight size={18}/></button></div></section>}
    </main>
    <footer className="desk-foot"><span>紫金矿业跨境合规研究 / 实验图版 E2</span><a href="/reference/agent-e2/geography.html" target="_blank" rel="noreferrer">图版来源与许可 ↗</a></footer>
  </div>
}
createRoot(document.getElementById('root')!).render(<App/>)
