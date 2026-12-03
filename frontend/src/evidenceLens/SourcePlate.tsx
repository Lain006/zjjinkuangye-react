import { useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react'
import { ArrowUpRight, Focus, Scan, BookmarkPlus, CornerUpLeft } from 'lucide-react'
import type { EvidenceDocument, EvidencePassage } from './types'
import { catalogueLink, letter, safeSource, type Clip } from './folio'
import { Optic, magnification } from './Optic'
import { intersects, selectionBox, selectionGradient, type PlatePoint } from '../agentE2/selection'

function ink(text:string, terms:string[]) {
  const hits=terms.filter(Boolean).sort((a,b)=>b.length-a.length)
  if(!hits.length)return text
  const result: React.ReactNode[]=[]
  let start=0, pos=0
  while(pos<text.length) {
    const word=hits.find(t=>text.slice(pos,pos+t.length).toLowerCase()===t.toLowerCase())
    if(!word){pos++;continue}
    result.push(text.slice(start,pos),<mark key={pos}>{text.slice(pos,pos+word.length)}</mark>)
    pos+=word.length; start=pos
  }
  result.push(text.slice(start))
  return result
}
function PrintFace({doc, number, active}:{doc:EvidenceDocument;number:number;active:string}) {
  const passages=doc.passages.filter((p,i,all)=>all.findIndex(s=>s.text===p.text)===i)
  const focusText=doc.passages.find(p=>p.id===active)?.text
  return <div className="print-face">
    <div className="sheet-cap"><span>馆藏校读本</span><span>Folio {String(number+1).padStart(2,'0')}</span></div>
    <h3>{doc.title}</h3>
    <div className="sheet-byline"><span>{doc.sourceName}</span><time>{doc.publishDate?.slice(0,10) || '日期待核'}</time></div>
    {passages.map((p,i)=><div key={p.id} className="printed-passage" data-passage={p.id} data-focus={p.text===focusText}>
      <i aria-hidden="true">§ {i+1}</i><div><small>{p.kind==='source-index'?'原文索引引句':'馆藏所录原句'}</small>
      <p>{(p.text.match(/[^，。！？；：、,;.!?\n]+[，。！？；：、,;.!?\n]*|[\s\S]/gu)||[p.text]).map((run,j)=><span key={j} data-run={j}>{ink(run,doc.matchedTerms)}</span>)}</p></div>
    </div>)}
    {!doc.passages.length&&<p className="paper-empty">此条馆藏只有发现线索，尚无可摘引的原句。</p>}
    <div className="sheet-end"><span/><i>{doc.topic}</i><span/></div>
  </div>
}
interface Props {doc:EvidenceDocument;number:number;clip:Clip|null;onClip:(c:Clip)=>void;onPin:()=>void;pinned:boolean;onFollow:()=>void}
export function SourcePlate({doc,number,clip,onClip,onPin,pinned,onFollow}:Props){
  const sheet=useRef<HTMLDivElement>(null), print=useRef<HTMLDivElement>(null)
  const work=useRef<HTMLElement>(null), guide=useRef<SVGPathElement>(null)
  const box=useRef<HTMLDivElement>(null), spot=useRef({x:0,y:0})
  const handPosition=useRef('')
  const gesture=useRef<{mode:'glass'|'brush';id:number;start:PlatePoint;offset:PlatePoint}|null>(null)
  const [brush,setBrush]=useState(false),[message,setMessage]=useState('')
  const current=doc.passages.find(p=>p.id===clip?.passage) || doc.passages[0]
  const uniqueTexts=Array.from(new Set(doc.passages.map(p=>p.text)))
  const origins=current?doc.passages.filter(p=>p.text===current.text):[]
  const sectionNumber=current?uniqueTexts.indexOf(current.text)+1:0
  const surfaceStyle={'--optical-scale':magnification} as CSSProperties
  function locate(x:number,y:number){
    const el=sheet.current
    if(!el)return
    const w=el.clientWidth,h=el.clientHeight
    const radius=parseFloat(getComputedStyle(el).getPropertyValue('--r'))||70
    spot.current={x:Math.min(w-radius*.48,Math.max(radius*.48,x)),y:Math.min(h-radius*.5,Math.max(radius*.5,y))}
    el.dataset.handleSide=spot.current.x+radius*3.45>w+12?'left':'right'
    el.style.setProperty('--lx',spot.current.x+'px');el.style.setProperty('--ly',spot.current.y+'px')
  }
  useLayoutEffect(()=>{
    const target=sheet.current!, real=print.current!
    const measure=()=>{
      target.style.setProperty('--sheet-width', target.clientWidth+'px')
      if(current?.id && handPosition.current===current.id)return
      const focus=real.querySelector<HTMLElement>('[data-focus=true] mark') || real.querySelector<HTMLElement>('[data-focus=true] [data-run]')
      const sr=target.getBoundingClientRect(), line=focus?.getClientRects()[0]
      // Set the lens on the first line, leaving most of the passage available for reading.
      locate(line?line.left-sr.left+line.width*.5:target.clientWidth*.67,line?line.top-sr.top+line.height*.5:target.clientHeight*.60)
    }
    let live=true
    const ro=new ResizeObserver(measure);ro.observe(real);measure()
    void document.fonts.ready.then(()=>{if(live)measure()})
    return ()=>{live=false;ro.disconnect()}
  },[doc.id,current?.id])
  useLayoutEffect(()=>{
    const root=work.current!, el=sheet.current!, real=print.current!
    const note=root.querySelector<HTMLElement>('.tab-head')!
    const draw=()=>{
      const mark=real.querySelector<HTMLElement>('[data-focus=true] mark') || real.querySelector<HTMLElement>('[data-focus=true] [data-run]')
      const rect=mark?.getClientRects()[0]
      if(!rect||!guide.current)return
      const r=root.getBoundingClientRect(), n=note.getBoundingClientRect(), page=el.getBoundingClientRect()
      const x=rect.right-r.left, y=rect.bottom-r.top+3
      const far=page.right-r.left-9, nx=n.left-r.left-3, ny=n.top-r.top+9
      guide.current.setAttribute('d',`M ${x-9} ${y+3} Q ${x+6} ${y} ${x+9} ${y+2} L ${far-14} ${y+2} L ${far+2} ${y-8} L ${nx-9} ${ny} H ${nx}`)
    }
    const observer=new ResizeObserver(draw);observer.observe(root);observer.observe(note);draw()
    let live=true;void document.fonts.ready.then(()=>{if(live)draw()})
    return ()=>{live=false;observer.disconnect()}
  },[current?.id,doc.id,clip?.text])
  function local(e:ReactPointerEvent){const r=sheet.current!.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}
  function select(p:EvidencePassage,text=p.text){if(gesture.current?.mode!=='glass')handPosition.current='';onClip({doc:doc.id,passage:p.id,text});setMessage('')}
  function clearBox(){if(box.current)box.current.hidden=true;print.current?.querySelectorAll('[data-brushed]').forEach(n=>n.removeAttribute('data-brushed'))}
  function cancel(){
    const g=gesture.current;gesture.current=null
    if(g&&sheet.current?.hasPointerCapture(g.id))sheet.current.releasePointerCapture(g.id)
    clearBox()
  }
  function brushed(start:PlatePoint,end:PlatePoint){
    const b=selectionBox(start,end),el=sheet.current!, origin=el.getBoundingClientRect()
    if(!b)return []
    const chosen=Array.from(print.current!.querySelectorAll<HTMLElement>('[data-run]')).filter(n=>Array.from(n.getClientRects()).some(r=>intersects(b,{left:r.left-origin.left,top:r.top-origin.top,width:r.width,height:r.height})))
    return chosen
  }
  function down(e:ReactPointerEvent){
    if(!e.isPrimary||e.button!==0)return
    const pos=local(e), glass=!!(e.target as Element).closest('.probe-control')
    if(!glass&&!brush)return
    e.preventDefault()
    if(glass)(e.target as Element).closest<HTMLElement>('.probe-control')?.focus({preventScroll:true})
    else sheet.current?.focus({preventScroll:true})
    gesture.current={mode:glass?'glass':'brush',id:e.pointerId,start:pos,offset:{x:pos.x-spot.current.x,y:pos.y-spot.current.y}}
    sheet.current!.setPointerCapture(e.pointerId)
  }
  function move(e:ReactPointerEvent) {
    const g=gesture.current;if(!g||g.id!==e.pointerId)return
    const end=local(e)
    if(g.mode==='glass'){handPosition.current=current?.id??'';locate(end.x-g.offset.x,end.y-g.offset.y);return}
    clearBox()
    const b=selectionBox(g.start,end)
    if(!b||!box.current)return
    Object.assign(box.current.style,{left:b.left+'px',top:b.top+'px',width:b.width+'px',height:b.height+'px',backgroundImage:'linear-gradient('+selectionGradient(g.start,end)+'deg,color-mix(in srgb,var(--atlas-cinnabar) 18%,transparent),transparent)'})
    box.current.hidden=false
    for(const n of brushed(g.start,end))n.dataset.brushed=''
  }
  function up(e:ReactPointerEvent){
    const g=gesture.current
    const target=e.target as Element
    if(g&&g.id!==e.pointerId)return
    if(g?.mode==='brush'){
      const nodes=brushed(g.start,local(e))
      const first=nodes[0]?.closest<HTMLElement>('[data-passage]')
      const last=nodes.at(-1)?.closest<HTMLElement>('[data-passage]')
      const p=doc.passages.find(s=>s.id===first?.dataset.passage)
      if(p&&first===last){
        const line=Array.from(first!.querySelectorAll<HTMLElement>('[data-run]'))
        const text=line.slice(line.indexOf(nodes[0]),line.indexOf(nodes.at(-1)!)+1).map(n=>n.textContent).join('')
        if(text&&p.text.includes(text))select(p,text)
      } else setMessage(first?'每次摘引来自一个原段，请缩小选区。':'未圈中原句，可直接点选正文。')
      cancel();setBrush(false);return
    }
    if(g?.mode==='glass'){
      const rect=sheet.current!.getBoundingClientRect(), y=rect.top+spot.current.y
      const hit=Array.from(print.current!.querySelectorAll<HTMLElement>('.printed-passage')).find(n=>{const b=n.getBoundingClientRect();return y>=b.top&&y<=b.bottom})
      const p=doc.passages.find(s=>s.id===hit?.dataset.passage)
      if(p&&current?.text!==p.text){handPosition.current=p.id;select(p)}
      cancel();return
    }
    const p=doc.passages.find(s=>s.id===target.closest<HTMLElement>('[data-passage]')?.dataset.passage)
    if(p){const picked=window.getSelection()?.toString().trim();select(p,picked&&p.text.includes(picked)?picked:p.text)}
  }
  return <section className="folio-work" ref={work} aria-label="文献校读">
    <svg className="citation-leader" aria-hidden="true"><path ref={guide} pathLength="1" /></svg>
    <div className="leaf-stack"><div className="back-leaf" aria-hidden="true"/><div className="source-sheet" ref={sheet} style={surfaceStyle} data-brush={brush} tabIndex={-1}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel} onLostPointerCapture={cancel}
      onKeyDown={e=>{if(e.key==='Escape'){cancel();setBrush(false)}}}>
      <div ref={print} className="print-master"><PrintFace doc={doc} number={number} active={current?.id||''}/></div>
      {!brush&&current&&<div className="probe">
        <div className="lens-window" aria-hidden="true"><div className="optical-carrier"><div className="optical-type"><PrintFace doc={doc} number={number} active={current.id}/></div></div><div className="lens-light"/></div>
        <Optic/><button type="button" className="probe-control" aria-label="移动放大镜，方向键移镜，回车定位原句" title="拖动镜柄或用方向键移镜" onKeyDown={e=>{
          const shifts:Record<string,[number,number]>={ArrowLeft:[-14,0],ArrowRight:[14,0],ArrowDown:[0,14],ArrowUp:[0,-14]}
          if(shifts[e.key]){e.preventDefault();const [x,y]=shifts[e.key];locate(spot.current.x+x,spot.current.y+y)}
          if(e.key==='Enter'||e.key===' '){e.preventDefault();const sr=sheet.current!.getBoundingClientRect();const passages=Array.from(print.current!.querySelectorAll<HTMLElement>('.printed-passage'));const nearest=passages.sort((a,b)=>Math.abs(a.getBoundingClientRect().top-sr.top-spot.current.y)-Math.abs(b.getBoundingClientRect().top-sr.top-spot.current.y))[0];const p=doc.passages.find(q=>q.id===nearest?.dataset.passage);if(p)select(p)}
        }}/>
      </div>}
      <div ref={box} hidden className="word-brush"/>
    </div></div>
    <div className="plate-actions"><button type="button" aria-pressed={brush} onClick={()=>{cancel();setBrush(!brush)}} disabled={!current}>{brush?<CornerUpLeft/>:<Scan/>}{brush?'退出圈句':'圈选原句'}</button>
      <a href={catalogueLink(doc,doc.matchedTerms[0])}>读馆藏正文 <ArrowUpRight/></a></div>
    {message&&<p role="status" className="interaction-note">{message}</p>}
    <aside className="witness-tab" tabIndex={-1} aria-label="镜下引据"><div className="tab-head"><Focus size={17}/><span>镜下引据</span><i>{letter(number)} · § {sectionNumber||'—'}</i></div>
      {current?<><blockquote>{clip?.text||current.text}</blockquote>
      <a href={safeSource(current.sourceUrl||doc.sourceUrl)} target="_blank" rel="noreferrer">{current.locator||'查阅原始出处'} <ArrowUpRight size={13}/></a>
      {current&&origins.length>1&&<small className="locator-count">同段出处 {origins.indexOf(current)+1} / {origins.length}</small>}
      {doc.passages.length>1&&<label className="locator-choice">引据定位<select aria-label="选择引文及来源位置" value={current.id} onChange={e=>{const p=doc.passages.find(s=>s.id===e.target.value);if(p)select(p)}}>{doc.passages.map((p,i)=><option value={p.id} key={p.id}>§ {uniqueTexts.indexOf(p.text)+1} · {p.locator||'原始出处 '+(i+1)}</option>)}</select></label>}
      <div className="witness-buttons"><button onClick={onPin} disabled={pinned}><BookmarkPlus size={15}/>{pinned?'已收入对读稿':'摘入对读稿'}</button>
      <button className="follow" onClick={onFollow}>据此追问 ↗</button></div></>:<p>只有编目线索，可先打开来源核对。</p>}
    </aside>
  </section>
}
