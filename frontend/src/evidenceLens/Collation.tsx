import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { ArrowLeft, ArrowUpRight, BookOpen, BookmarkPlus, Trash2 } from 'lucide-react'
import { catalogueLink, letter, safeSource, type Clip, type VerifiedClip } from './folio'
import type { EvidenceDocument, EvidencePassage, Investigation } from './types'
import './collation-optics.css'

function matchLabel(doc:EvidenceDocument, selected:EvidencePassage|undefined, term:string) {
  if(selected?.matchedTerms.includes(term))return '本段含词'
  if(doc.passages.some(p=>p.matchedTerms.includes(term)))return '同件其他段含词'
  if(doc.catalogued.some(e=>e.term===term))return '编目关联'
  if(doc.matchedTerms.includes(term))return '馆藏字段命中'
  return '未检出'
}

interface Sheet { side:'甲'|'乙'; doc:EvidenceDocument; passage?:EvidencePassage; folio:string }
type OpenSource = (id:string, selection?:Clip)=>void
interface CollationProps {
  data:Investigation; a:EvidenceDocument; b?:EvidenceDocument
  onB:(id:string)=>void; onRead:OpenSource; onPin:(clips:Clip[])=>void
}
function passageLabel(doc:EvidenceDocument,p:EvidencePassage) {
  const texts=Array.from(new Set(doc.passages.map(s=>s.text)))
  const origins=doc.passages.filter(s=>s.text===p.text)
  return '§ '+(texts.indexOf(p.text)+1)+' · 出处 '+(origins.findIndex(s=>s.id===p.id)+1)
}
function passageClip(doc:EvidenceDocument,p?:EvidencePassage):Clip|undefined {
  return p?{doc:doc.id,passage:p.id,text:p.text}:undefined
}

function highlights(text:string, terms:string[]) {
  const folded=text.toLowerCase()
  const intervals:{start:number;end:number}[]=[]
  for(const term of terms.filter(Boolean)) {
    const needle=term.toLowerCase()
    for(let i=folded.indexOf(needle);i!==-1;i=folded.indexOf(needle,i+needle.length)){
      intervals.push({start:i,end:i+needle.length})
    }
  }
  const merged:{start:number;end:number}[]=[]
  for(const item of intervals.sort((a,b)=>a.start-b.start)){
    const last=merged.at(-1)
    if(last && item.start<=last.end)last.end=Math.max(last.end,item.end)
    else merged.push(item)
  }
  let from=0
  const runs=merged.flatMap(({start,end})=>{
    const plain=text.slice(from,start)
    from=end
    return [plain,<mark key={start}>{text.slice(start,end)}</mark>]
  })
  return [...runs,text.slice(from)]
}

function useDeskValue<T>(key:string,initial:T) {
  const [value,setValue]=useState<T>(()=>{
    try{return JSON.parse(sessionStorage.getItem(key)??'null')??initial}catch{return initial}
  })
  useEffect(()=>{try{sessionStorage.setItem(key,JSON.stringify(value))}catch{/* Optional. */}},[key,value])
  return [value,setValue] as const
}

function RegisteredPlane({first,second}:{first:Sheet;second:Sheet}) {
  const instructionId=useId()
  const pairKey='lens-pair/'+location.search+'/'+first.passage!.id+'/'+second.passage!.id
  const [percent,setPercent]=useDeskValue(pairKey+'/position',50), [picked,setPicked]=useDeskValue<string|undefined>(pairKey+'/term',undefined)
  const drag=useRef<{id:number;initial:number;offset:number}|null>(null)
  const presetTouch=useRef<{id:number;x:number;y:number}|null>(null)
  const common=first.passage!.matchedTerms.filter(t=>
    second.passage!.matchedTerms.includes(t) && [first,second].every(s=>s.passage!.text.toLowerCase().includes(t.toLowerCase())))
  const anchor=picked==='' || common.includes(picked||'') ? picked||'' : common[0]||''
  function pointerPercent(e:PointerEvent<HTMLDivElement>) {
    const rect=e.currentTarget.getBoundingClientRect()
    return (e.clientX-rect.left)/rect.width*100
  }
  function place(value:number){setPercent(Math.round(Math.max(0,Math.min(100,value))*10)/10)}
  function finish(el:HTMLElement,rollback:boolean){
    const g=drag.current
    if(!g)return
    drag.current=null
    if(rollback)setPercent(g.initial)
    if(el.hasPointerCapture(g.id))el.releasePointerCapture(g.id)
  }
  function down(e:PointerEvent<HTMLDivElement>){
    if(!e.isPrimary||e.button!==0||drag.current)return
    const value=pointerPercent(e)
    const onBlade=(e.target as Element).closest('.co-blade-hit')!==null
    drag.current={id:e.pointerId,initial:percent,offset:onBlade?percent-value:0}
    e.currentTarget.focus({preventScroll:true})
    e.currentTarget.setPointerCapture(e.pointerId)
    if(!onBlade)place(value)
  }
  function move(e:PointerEvent<HTMLDivElement>){
    if(drag.current?.id===e.pointerId)place(pointerPercent(e)+drag.current.offset)
  }
  function key(e:KeyboardEvent<HTMLDivElement>){
    if(e.key==='Escape' && drag.current){e.preventDefault();finish(e.currentTarget,true);return}
    const positions:Record<string,number>={Home:0,End:100,ArrowLeft:percent-1,ArrowDown:percent-1,
      ArrowRight:percent+1,ArrowUp:percent+1,PageDown:percent-10,PageUp:percent+10}
    if(e.key in positions){e.preventDefault();finish(e.currentTarget,false);place(positions[e.key])}
  }
  return <div className="co-optic">
    <div className="co-config">
      {common.length?<label>原句配准点<select value={anchor} onChange={e=>setPicked(e.target.value)}>
        <option value="">段首</option>{common.map(t=><option key={t}>{t}</option>)}
      </select></label>:<span>按段首配准 · 两段没有共同命中的研究词</span>}
      <div className="co-stops" aria-label="直接展开稿面">
        {([['甲稿',100],['叠读',50],['乙稿',0]] as const).map(([label,value])=>
          <button key={label} type="button" aria-pressed={percent===value} onClick={()=>place(value)}
            onPointerDown={e=>{if(e.pointerType==='touch' && e.isPrimary)presetTouch.current={id:e.pointerId,x:e.clientX,y:e.clientY}}}
            onPointerCancel={()=>{presetTouch.current=null}}
            onPointerUp={e=>{
              const start=presetTouch.current
              presetTouch.current=null
              // A touch immediately after a swipe may omit its compatibility click.
              if(start?.id===e.pointerId && Math.hypot(e.clientX-start.x,e.clientY-start.y)<8)place(value)
            }}>{label}</button>)}
      </div>
    </div>
    <div className="co-stage" style={{'--co-cut':percent+'%'} as CSSProperties}>
      {[first,second].map(sheet=>{
        const p=sheet.passage!, i=anchor?p.text.toLowerCase().indexOf(anchor.toLowerCase()):0
        return <div className="co-impression" data-side={sheet.side} aria-hidden="true" key={sheet.side}>
          <div className="co-prior">{p.text.slice(0,i)}</div>
          <div className="co-following">{highlights(p.text.slice(i),p.matchedTerms)}</div>
          <small>{sheet.side}稿 · 件 {sheet.folio} / {passageLabel(sheet.doc,p)}</small>
        </div>
      })}
      <div className="co-rule-control" role="slider" tabIndex={0} aria-label="配准滑尺" aria-orientation="horizontal"
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-valuetext={'左侧甲稿 '+percent+'%，右侧乙稿 '+Number((100-percent).toFixed(1))+'%'}
        aria-describedby={instructionId} onKeyDown={key} onPointerDown={down} onPointerMove={move}
        onPointerUp={e=>{if(drag.current?.id===e.pointerId){move(e);finish(e.currentTarget,false)}}}
        onPointerCancel={e=>{if(drag.current?.id===e.pointerId)finish(e.currentTarget,true)}}
        onLostPointerCapture={e=>{if(drag.current?.id===e.pointerId)finish(e.currentTarget,true)}}
        onBlur={e=>finish(e.currentTarget,true)}>
        <span className="co-rail" aria-hidden="true">{[0,25,50,75,100].map(n=><i key={n}>{n}</i>)}</span>
        <span className="co-blade-hit" aria-hidden="true"><span className="co-wire"/><span className="co-grip"/></span>
      </div>
    </div>
    <p className="co-instruction" id={instructionId}>拖动黄铜滑尺，或用左右方向键微调。按 Esc 撤销本次拖动。</p>
  </div>
}

export function Collation({data,a,b,onB,onPin,onRead}:CollationProps){
  const [selected,setSelected]=useDeskValue<Record<string,string>>('lens-passages/'+data.question,{})
  function sheet(doc:EvidenceDocument,side:Sheet['side']):Sheet{
    return {doc,side,folio:letter(data.documents.indexOf(doc)),passage:doc.passages.find(p=>p.id===selected[doc.id])||doc.passages[0]}
  }
  const first=sheet(a,'甲'), second=b?sheet(b,'乙'):undefined
  const pair=second?[first,second]:[first]
  const clips=pair.map(s=>passageClip(s.doc,s.passage)).filter((c):c is Clip=>!!c)
  return <section className="collation co-desk" aria-label="跨文献对读">
    <header className="mode-heading"><div><i>Comparative reading</i><h2>滑移描图校读台</h2></div><button onClick={()=>onRead(a.id,passageClip(a,first.passage))}><ArrowLeft/>回到原件</button></header>
    {b&&<label className="co-choose">对读材料<select value={b.id} onChange={e=>onB(e.target.value)}>{data.documents.filter(d=>d.id!==a.id).map(d=><option value={d.id} key={d.id}>{d.title}</option>)}</select></label>}
    <div className="co-identities">{pair.map(({doc,side,folio})=><div key={doc.id} data-side={side}>
      <span className="co-sigil">{side}</span><div><small>{side==='甲'?'主读':'对读'} · 件 {folio}</small><h3>{doc.title}</h3>
      <p>{doc.sourceName} · <time dateTime={doc.publishDate?.slice(0,10)}>{doc.publishDate?.slice(0,10)||'日期待核'}</time></p></div>
    </div>)}</div>
    {first.passage && second?.passage?<RegisteredPlane key={first.passage.id+' / '+second.passage.id} first={first} second={second}/>:
      <p className="co-unpaired">{second?'有一份材料缺少可配准的逐字原句。':'当前只检出一件材料，缺少可供跨文献对读的第二件。'}</p>}
    <div className="co-transcripts">{pair.map(({doc,passage,side})=><article key={doc.id} data-side={side} data-record={doc.id} data-passage={passage?.id} aria-label={side+'稿原句'}>
      <div className="co-transcript-label"><strong>{side}稿原句</strong>{doc.passages.length>1&&
        <select aria-label={side+'稿段落'} value={passage?.id} onChange={e=>setSelected({...selected,[doc.id]:e.target.value})}>
          {doc.passages.map(p=><option key={p.id} value={p.id}>{passageLabel(doc,p)}</option>)}
        </select>}</div>
      <div>{passage?<><blockquote>{highlights(passage.text,passage.matchedTerms)}</blockquote>
        <a href={safeSource(passage.sourceUrl)} target="_blank" rel="noreferrer">{doc.sourceName} · {passage.locator} <ArrowUpRight/></a></>:<p>馆藏未收录可摘引的原句。</p>}</div>
      <button onClick={()=>onRead(doc.id,passageClip(doc,passage))}><BookOpen/>校读{side}稿原件</button>
    </article>)}</div>
    {second && <table className="co-table" aria-label="逐词核对"><thead><tr><th scope="col">逐词核对</th><th scope="col">甲稿 · 件 {first.folio}</th><th scope="col">乙稿 · 件 {second.folio}</th></tr></thead>
      <tbody>{data.terms.map(term=><tr key={term}><th scope="row">{term}</th><td>{matchLabel(a,first.passage,term)}</td><td>{matchLabel(second.doc,second.passage,term)}</td></tr>)}</tbody></table>}
    <div className="co-bottom">{b&&<p>{a.sourceName===b.sourceName?'两件材料署名机构相同，独立性需要另行核实。':'两件材料署名机构不同，仍需核实是否转引了同一原始材料。'}</p>}
      <button className="brass-button" disabled={!clips.length} onClick={()=>onPin(clips)}><BookmarkPlus/>摘引并成稿</button></div>
  </section>
}

export function Manuscript({data,clips,conclusions,onConclusion,onRemove,onRead,onReturn}:{data:Investigation;clips:VerifiedClip[];conclusions:(VerifiedClip & {conclusion:string})[];onConclusion:(id:string,clip:Clip)=>void;onRemove:(c:Clip)=>void;onRead:OpenSource;onReturn:()=>void}){
  const ids=new Set(clips.map(c=>c.doc.id)), names=new Set(clips.map(c=>c.doc.sourceName))
  const seen = data.terms.map(term=>({term, items:clips.map((c,index)=>({c,index})).filter(({c})=>c.text.toLowerCase().includes(term.toLowerCase()))}))
  return <section className="manuscript" aria-label="考证对读稿"><div className="report-brow"><span>紫金矿业跨境合规研究</span><i>Research memorandum</i></div>
    <header><h2>考证对读稿</h2><button onClick={onReturn}><ArrowLeft/>回校读台</button></header>
    <h3 className="report-question">{data.question}</h3>
    {conclusions.length>0&&<section aria-label="馆藏研究结论">
      <h4>馆藏研究结论</h4>
      <ol className="cited manuscript-conclusions">{conclusions.map(({doc,passage,text,conclusion},i)=><li key={passage.id+conclusion}>
        <b>[{i+1}]</b><div>
          <p><button type="button" onClick={()=>onConclusion(doc.id,{doc:doc.id,passage:passage.id,text})}>{conclusion}</button></p>
          <p>{doc.title} · {doc.sourceName} · {passage.locator}</p>
        </div>
      </li>)}</ol>
    </section>}
    {clips.length?<><p>本稿选入 {ids.size} 份文献、{names.size} 家署名机构的 {clips.length} 段引文。以下为所选文本的逐字核对。</p>
      <h4>从摘引中能核对什么</h4><ul className="coverage">{seen.map(({term,items})=><li key={term}><strong>{term}</strong><span>{items.length?'可在所选原句中定位':'所选引文未出现这一表述'}</span>{items.map(({index})=><a key={index} href={'#citation-'+(index+1)}>[{index+1}]</a>)}</li>)}</ul>
      <h4>引文与出处</h4><ol className="cited">{clips.map(({doc,passage,text},i)=><li key={doc.id+passage.id+text} className="manuscript-quote" id={'citation-'+(i+1)}>
        <b>[{i+1}]</b><div><blockquote>{text}</blockquote><p>{doc.title} · {doc.sourceName}</p><p><a href={safeSource(passage.sourceUrl||doc.sourceUrl)} target="_blank" rel="noreferrer">{passage.locator||'核对原出处'} <ArrowUpRight/></a><button onClick={()=>onRead(doc.id,{doc:doc.id,passage:passage.id,text})}>回到图版</button><a href={catalogueLink(doc)}>读馆藏正文</a></p></div>
        <button aria-label={'移除引文 '+(i+1)} onClick={()=>onRemove({doc:doc.id,passage:passage.id,text})}><Trash2/></button>
      </li>)}</ol></>:<p>当前尚未摘入引文。请在校读台选择原句，或从两份材料的对读视图摘引成稿。</p>}
      <h4>仍待核实</h4><ul>{data.gaps.map(t=><li key={t}>{t}</li>)}{names.size<2&&<li>所选引文缺少不同署名机构的交叉印证。</li>}</ul>
      <footer>{conclusions.length?'AI 依据授权摘录成稿。点击结论可核对对应原句。':'整理方式 · 馆藏检索与摘引核对。'}</footer>
  </section>
}
