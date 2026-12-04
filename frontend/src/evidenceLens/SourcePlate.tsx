import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react'
import { ArrowUpRight, ChevronDown, Scan, BookmarkPlus, CornerUpLeft, X } from 'lucide-react'
import type { EvidenceDocument, EvidencePassage } from './types'
import { catalogueLink, letter, safeSource, type Clip } from './folio'
import { Optic, magnification } from './Optic'
import { intersects, selectionBox, selectionGradient, type PlatePoint } from '../agentE2/selection'
import './source-annotation.css'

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
interface FaceProps {
  doc: EvidenceDocument
  number: number
  active: string
  noteOpen: boolean
  noteId?: string
  onToggle?: (passage: EvidencePassage) => void
}
function PrintFace({doc, number, active, noteOpen, noteId, onToggle}:FaceProps) {
  const passages=doc.passages.filter((p,i,all)=>all.findIndex(s=>s.text===p.text)===i)
  const focusText=doc.passages.find(p=>p.id===active)?.text
  return <div className="print-face">
    <div className="sheet-cap"><span>馆藏校读本</span><span>Folio {String(number+1).padStart(2,'0')}</span></div>
    <h3>{doc.title}</h3>
    <div className="sheet-byline"><span>{doc.sourceName}</span><time>{doc.publishDate?.slice(0,10) || '日期待核'}</time></div>
    {passages.map((p,i)=><div key={p.id} className="printed-passage" data-passage={p.id} data-focus={p.text===focusText}>
      <div className="passage-head">
        <i aria-hidden="true">§ {i+1}</i><small>{p.kind==='source-index'?'原文索引引句':'馆藏所录原句'}</small>
        <button type="button" className="witness-toggle" aria-expanded={noteOpen && p.text===focusText}
          aria-controls={noteOpen && p.text===focusText ? noteId : undefined} aria-label={'查看第 '+(i+1)+' 段引据'} onClick={()=>onToggle?.(p)}>引据 <ChevronDown/></button>
      </div>
      <p>{(p.text.match(/[^，。！？；：、,;.!?\n]+[，。！？；：、,;.!?\n]*|[\s\S]/gu)||[p.text]).map((run,j)=><span key={j} data-run={j}>{ink(run,doc.matchedTerms)}</span>)}</p>
      {noteOpen && p.text===focusText && <div className="witness-space" aria-hidden="true"/>}
    </div>)}
    {!doc.passages.length&&<p className="paper-empty">此条馆藏只有发现线索，尚无可摘引的原句。</p>}
    <div className="sheet-end"><span/><i>{doc.topic}</i><span/></div>
  </div>
}
// A model or a hand selection may cite only a few words in the middle of a paragraph.
function quotePosition(paragraph: HTMLElement, quote: string) {
  let offset=(paragraph.textContent??'').indexOf(quote)
  if(offset<0 || !quote)return
  const walker=document.createTreeWalker(paragraph,NodeFilter.SHOW_TEXT)
  let node: Node|null
  while((node=walker.nextNode())){
    if(offset>=node.textContent!.length){offset-=node.textContent!.length;continue}
    const range=document.createRange()
    range.setStart(node,offset)
    range.setEnd(node,Math.min(offset+1,node.textContent!.length))
    return range.getClientRects()[0]
  }
}
interface Props {doc:EvidenceDocument;number:number;clip:Clip|null;onClip:(c:Clip)=>void;onPin:()=>void;pinned:boolean;onFollow:()=>void;revealCitation?:number}
export function SourcePlate({doc,number,clip,onClip,onPin,pinned,onFollow,revealCitation=0}:Props){
  const sheet=useRef<HTMLDivElement>(null), print=useRef<HTMLDivElement>(null)
  const note=useRef<HTMLElement>(null), noteId=useId()
  const alignNote=useRef<(()=>void)|null>(null)
  const box=useRef<HTMLDivElement>(null), spot=useRef({x:0,y:0})
  const handPosition=useRef('')
  const measuredWidth=useRef(0)
  const movedPassage=useRef<{id:string;lineOffset:number;viewportY:number}|null>(null)
  const gesture=useRef<{mode:'glass'|'brush';id:number;start:PlatePoint;offset:PlatePoint}|null>(null)
  const [brush,setBrush]=useState(false),[message,setMessage]=useState('')
  const [noteOpen,setNoteOpen]=useState(revealCitation>0)
  const lastReveal=useRef(0)
  const focusNote=useRef(false)
  const current=doc.passages.find(p=>p.id===clip?.passage) || doc.passages[0]
  const uniqueTexts=Array.from(new Set(doc.passages.map(p=>p.text)))
  const origins=current?doc.passages.filter(p=>p.text===current.text):[]
  const sectionNumber=current?uniqueTexts.indexOf(current.text)+1:0
  const surfaceStyle={'--optical-scale':magnification} as CSSProperties
  const selectedText=clip?.text
  function locate(x:number,y:number){
    const el=sheet.current
    if(!el)return
    const w=el.clientWidth,h=el.clientHeight
    const radius=parseFloat(getComputedStyle(el).getPropertyValue('--r'))||70
    spot.current={x:Math.min(w-radius*.48,Math.max(radius*.48,x)),y:Math.min(h-radius*.5,Math.max(radius*.5,y))}
    el.dataset.handleSide=spot.current.x+radius*3.45>w+12?'left':'right'
    const noteEdge=spot.current.x>w/2?'left':'right'
    if(el.dataset.noteEdge!==noteEdge)el.dataset.noteEdge=noteEdge
    el.style.setProperty('--lx',spot.current.x+'px');el.style.setProperty('--ly',spot.current.y+'px')
  }
  useLayoutEffect(()=>{
    const target=sheet.current!, real=print.current!
    if(revealCitation && revealCitation!==lastReveal.current)handPosition.current=''
    const measure=()=>{
      const width=target.clientWidth
      if(measuredWidth.current!==width){handPosition.current='';measuredWidth.current=width}
      target.style.setProperty('--sheet-width', width+'px')
      const paragraph=real.querySelector<HTMLElement>('[data-focus=true] p')
      const moved=movedPassage.current
      if(current && paragraph && moved?.id===current.id){
        // Moving an open annotation may shift the new paragraph. Keep its ink under the same screen point.
        const nextY=paragraph.getBoundingClientRect().top+moved.lineOffset
        movedPassage.current=null
        locate(spot.current.x,nextY-target.getBoundingClientRect().top)
        window.scrollBy({top:nextY-moved.viewportY,behavior:'instant'})
      }
      if(current?.id && handPosition.current===current.id)return
      const focus=paragraph?.querySelector<HTMLElement>('mark') ?? paragraph?.querySelector<HTMLElement>('[data-run]')
      const exact=paragraph && selectedText && selectedText!==current?.text ? quotePosition(paragraph,selectedText) : undefined
      const line=exact ?? focus?.getClientRects()[0], sr=target.getBoundingClientRect()
      locate(line?line.left-sr.left+Math.min(line.width*.5,54):target.clientWidth*.67,line?line.top-sr.top+line.height*.5:target.clientHeight*.60)
    }
    let live=true
    const ro=new ResizeObserver(measure);ro.observe(real);measure()
    void document.fonts.ready.then(()=>{if(live)measure()})
    return ()=>{live=false;ro.disconnect()}
  },[current,selectedText,noteOpen,revealCitation])
  useLayoutEffect(()=>{
    const target=sheet.current, panel=note.current, slot=print.current?.querySelector<HTMLElement>('.witness-space')
    if(!noteOpen || !target || !panel || !slot)return
    // Both print layers reserve this exact space. The sheet carries a single interactive annotation.
    const align=()=>{
      const paper=target.getBoundingClientRect(), anchor=slot.getBoundingClientRect()
      const previousGap=parseFloat(target.style.getPropertyValue('--witness-gap'))||0
      const naturalTop=anchor.top-paper.top-previousGap
      const housing=target.querySelector('.lens-optic')?.getBoundingClientRect()
      // Account for the full photographed housing and handle once the glass has stopped on this passage.
      const gap=housing && spot.current.y<=naturalTop ? Math.max(0,Math.ceil(housing.bottom-paper.top+8-naturalTop)) : 0
      target.style.setProperty('--witness-gap',gap+'px')
      Object.assign(panel.style,{left:anchor.left-paper.left+'px',top:naturalTop+gap+'px',width:anchor.width+'px'})
      target.style.setProperty('--witness-height',panel.offsetHeight+'px')
    }
    align()
    if(focusNote.current){
      focusNote.current=false
      panel.focus({preventScroll:true})
      const top=panel.getBoundingClientRect().top
      if(top>innerHeight-112)window.scrollBy({top:top-innerHeight+112,behavior:'instant'})
    }
    const observer=new ResizeObserver(align)
    alignNote.current=align
    observer.observe(print.current!);observer.observe(slot);observer.observe(panel)
    return ()=>{observer.disconnect();alignNote.current=null}
  },[current?.id,noteOpen,selectedText,brush])
  useLayoutEffect(()=>{
    if(!revealCitation){lastReveal.current=0;return}
    if(lastReveal.current===revealCitation||!current)return
    if(!noteOpen){setNoteOpen(true);return}
    lastReveal.current=revealCitation
    note.current?.focus({preventScroll:true})
    sheet.current?.querySelector('.probe-control')?.scrollIntoView({block:'center',behavior:'instant'})
  },[revealCitation,noteOpen,current])
  function local(e:ReactPointerEvent){const r=sheet.current!.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}
  function select(p:EvidencePassage,text=p.text,open=true){
    if(gesture.current?.mode!=='glass')handPosition.current=''
    onClip({doc:doc.id,passage:p.id,text})
    if(open)setNoteOpen(true)
    setMessage('')
  }
  function closeNote(){
    setNoteOpen(false)
    const marker=print.current?.querySelector<HTMLButtonElement>('[data-focus=true] .witness-toggle')
    marker?.focus({preventScroll:true})
    if(marker)requestAnimationFrame(()=>{if(document.activeElement===marker)marker.scrollIntoView({block:'nearest',behavior:'instant'})})
  }
  function toggleNote(p:EvidencePassage){
    if(p.text===current?.text && noteOpen){closeNote();return}
    focusNote.current=true
    if(p.text===current?.text)setNoteOpen(true)
    else select(p)
  }
  function chooseLocator(id:string) {
    const passage=doc.passages.find(p=>p.id===id)
    if(!passage)return
    select(passage,passage.text===current?.text?clip?.text:passage.text)
    requestAnimationFrame(()=>note.current?.scrollIntoView({block:'nearest',behavior:'instant'}))
  }
  function textAtGlass(){
    const y=sheet.current!.getBoundingClientRect().top+spot.current.y
    return Array.from(print.current!.querySelectorAll<HTMLElement>('.printed-passage p')).find(paragraph=>{
      const rect=paragraph.getBoundingClientRect()
      return y>=rect.top && y<=rect.bottom
    })
  }
  function passageFor(node:Element|undefined){
    return doc.passages.find(p=>p.id===node?.closest<HTMLElement>('[data-passage]')?.dataset.passage)
  }
  function clearNoteUnderGlass(){
    if(!note.current || !sheet.current)return
    const panel=note.current.getBoundingClientRect(), paper=sheet.current.getBoundingClientRect()
    const x=paper.left+spot.current.x, y=paper.top+spot.current.y
    if(x<panel.left || x>panel.right || y<panel.top || y>panel.bottom)return
    // The annotation stays readable. Restore the lens to its source when released over the note itself.
    const paragraph=print.current?.querySelector<HTMLElement>('[data-focus=true] p')
    const rect=paragraph && quotePosition(paragraph,selectedText||current?.text||'')
    if(rect){handPosition.current='';locate(rect.x+rect.width/2-paper.left,rect.y+rect.height/2-paper.top)}
  }
  function clearBox(){if(box.current)box.current.hidden=true;print.current?.querySelectorAll('[data-brushed]').forEach(n=>n.removeAttribute('data-brushed'))}
  function cancel(){
    const g=gesture.current;gesture.current=null
    if(g&&sheet.current?.hasPointerCapture(g.id))sheet.current.releasePointerCapture(g.id)
    if(g?.mode==='glass' && sheet.current)delete sheet.current.dataset.glassMoving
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
    if((e.target as Element).closest('.witness-tab,.witness-toggle'))return
    const pos=local(e), glass=!!(e.target as Element).closest('.probe-control')
    if(!glass&&!brush)return
    e.preventDefault()
    if(glass)(e.target as Element).closest<HTMLElement>('.probe-control')?.focus({preventScroll:true})
    else sheet.current?.focus({preventScroll:true})
    gesture.current={mode:glass?'glass':'brush',id:e.pointerId,start:pos,offset:{x:pos.x-spot.current.x,y:pos.y-spot.current.y}}
    if(glass)sheet.current!.dataset.glassMoving='true'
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
    if(!g&&target.closest('.witness-tab,.witness-toggle'))return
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
      const paragraph=textAtGlass(), p=passageFor(paragraph)
      const end=local(e), tap=Math.hypot(end.x-g.start.x,end.y-g.start.y)<5
      if(p&&paragraph&&current?.text!==p.text){
        handPosition.current=p.id
        if(noteOpen){
          const viewportY=sheet.current!.getBoundingClientRect().top+spot.current.y
          movedPassage.current={id:p.id,lineOffset:viewportY-paragraph.getBoundingClientRect().top,viewportY}
        }
        select(p,p.text,tap)
      }
      else if(p&&tap)setNoteOpen(true)
      else if(!p)clearNoteUnderGlass()
      if(noteOpen&&(!p||p.text===current?.text))alignNote.current?.()
      cancel();return
    }
    const p=doc.passages.find(s=>s.id===target.closest<HTMLElement>('[data-passage]')?.dataset.passage)
    if(p){const picked=window.getSelection()?.toString().trim();select(p,picked&&p.text.includes(picked)?picked:p.text)}
  }
  const face={doc,number,active:current?.id??'',noteOpen}
  return <section className="folio-work" aria-label="文献校读">
    <div className="leaf-stack"><div className="back-leaf" aria-hidden="true"/><div className="source-sheet" ref={sheet} style={surfaceStyle} data-brush={brush} tabIndex={-1}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel} onLostPointerCapture={cancel}
      onKeyDown={e=>{if(e.key==='Escape'){cancel();setBrush(false);if(noteOpen)closeNote()}}}>
      <div ref={print} className="print-master"><PrintFace {...face} noteId={noteId} onToggle={toggleNote}/></div>
      {!brush&&current&&<div className="probe">
        <div className="lens-window" aria-hidden="true" inert><div className="optical-carrier"><div className="optical-type"><PrintFace {...face}/></div></div><div className="lens-light"/></div>
        <Optic/><button type="button" className="probe-control" aria-label="移动放大镜，方向键移镜，回车定位原句" title="拖动镜柄或用方向键移镜" onKeyUp={e=>{if(e.key.startsWith('Arrow')){clearNoteUnderGlass();alignNote.current?.()}}} onKeyDown={e=>{
          const shifts:Record<string,[number,number]>={ArrowLeft:[-14,0],ArrowRight:[14,0],ArrowDown:[0,14],ArrowUp:[0,-14]}
          if(shifts[e.key]){e.preventDefault();handPosition.current=current.id;const [x,y]=shifts[e.key];locate(spot.current.x+x,spot.current.y+y)}
          if(e.key==='Enter'||e.key===' '){e.preventDefault();const p=passageFor(textAtGlass());if(p){if(p.text===current.text)setNoteOpen(true);else select(p)}else setMessage('请将镜面移至原句，或使用段旁的引据按钮。')}
        }}/>
      </div>}
      <div ref={box} hidden className="word-brush"/>
    {noteOpen&&current&&<aside id={noteId} ref={note} className="witness-tab" tabIndex={-1} aria-label="镜下引据"><div className="tab-head"><span>镜下引据</span><i>{letter(number)} · § {sectionNumber}</i><button type="button" onClick={closeNote} aria-label="收起镜下引据"><X/></button></div>
      <blockquote>{clip?.text||current.text}</blockquote>
      <a href={safeSource(current.sourceUrl||doc.sourceUrl)} target="_blank" rel="noreferrer">{current.locator||'查阅原始出处'} <ArrowUpRight size={13}/></a>
      {origins.length>1&&<small className="locator-count">同段出处 {origins.indexOf(current)+1} / {origins.length}</small>}
      {doc.passages.length>1&&<label className="locator-choice">引据定位<select aria-label="选择引文及来源位置" value={current.id} onChange={e=>chooseLocator(e.target.value)}>{doc.passages.map((p,i)=><option value={p.id} key={p.id}>§ {uniqueTexts.indexOf(p.text)+1} · {p.locator||'原始出处 '+(i+1)}</option>)}</select></label>}
      <div className="witness-buttons"><button onClick={onPin} disabled={pinned}><BookmarkPlus size={15}/>{pinned?'已收入对读稿':'摘入对读稿'}</button>
      <button className="follow" onClick={onFollow}>据此追问 ↗</button></div>
    </aside>}
    </div></div>
    <div className="plate-actions"><button type="button" aria-pressed={brush} onClick={()=>{cancel();setBrush(!brush)}} disabled={!current}>{brush?<CornerUpLeft/>:<Scan/>}{brush?'退出圈句':'圈选原句'}</button>
      <a href={catalogueLink(doc,doc.matchedTerms[0],noteOpen)}>读馆藏正文 <ArrowUpRight/></a></div>
    {message&&<p role="status" className="interaction-note">{message}</p>}
  </section>
}
