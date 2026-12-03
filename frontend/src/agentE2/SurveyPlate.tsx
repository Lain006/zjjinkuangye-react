import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { ArrowDownRight, ArrowUpRight, Layers2, ScanLine } from 'lucide-react'
import { sites } from '../atlas/mining/catalogue'
import { intersects, selectionBox, selectionGradient, type PlatePoint, type PlateBox } from './selection'
import type { Mark, PlateScene, SurveyMarks } from './plateScene'
import reliefPrint from '../expeditionHome/prologue/plates/zijinshan-print.webp'
import { publicSource } from '../api'

const site = sites[0]
const tags = {mine:'矿区代表点',summit:'图幅最高点',footprint:'采掘参考面'} as const
const letters = {mine:'A',summit:'B',footprint:'C'} as const
const keys = Object.keys(tags) as Mark[]
const notices = '/reference/agent-e2/geography.html'
export interface FieldState {sample:Mark[];plan:boolean}
export function readField():FieldState{
  const params=new URLSearchParams(location.search)
  const sample=[...new Set((params.get('points')??'').split(',').filter((key):key is Mark=>keys.includes(key as Mark)))]
  return {sample,plan:params.get('pose')==='plan'}
}
type Props={reduced:boolean;compact:boolean;field:FieldState;onField:(state:FieldState)=>void;onSearch:(term:string)=>void}

export function SurveyPlate({reduced,compact,field,onField,onSearch}: Props){
  const canvas=useRef<HTMLCanvasElement>(null), layer=useRef<HTMLDivElement>(null)
  const scene=useRef<PlateScene|null>(null), projection=useRef<SurveyMarks|null>(null)
  const [state,setState]=useState<'loading'|'live'|'paper'>('loading')
  const {plan,sample}=field
  const [touchBrush,setTouchBrush]=useState(false)
  const [empty,setEmpty]=useState(false)
  const active=sample[0]??null
  const control=useRef({reduced,plan:plan||compact,active})
  const drag=useRef<{id:number;start:PlatePoint}|null>(null)
  const rect=useRef<HTMLDivElement>(null), pointerFrame=useRef(0)
  const note=useRef<HTMLDivElement>(null)
  const readout=useRef<HTMLSpanElement>(null)
  useEffect(()=>{control.current={reduced,plan:plan||compact,active};scene.current?.reduce(reduced);scene.current?.focus(plan||compact);scene.current?.select(active)},[reduced,plan,active,compact])
  useEffect(()=>{
    const element=canvas.current!
    const controller=new AbortController()
    let intentional=false
    const fallback=()=>{
      if(intentional)return
      scene.current?.dispose();scene.current=null
      if(!controller.signal.aborted)setState('paper')
    }
    element.addEventListener('webglcontextlost',fallback)
    async function load(){
      try{
        const {openPlate}=await import('./plateScene')
        if(controller.signal.aborted)return
        const engine=await openPlate(element,site,controller.signal,(marks,north,scale)=>{
          projection.current=marks
          const key=control.current.active
          if(key&&readout.current){
            const r=marks[key]
            readout.current.textContent=r.point.lon.toFixed(4)+'° E '+r.point.lat.toFixed(4)+'° N · '+r.meters+' m'
          }
          layer.current?.style.setProperty('--north',north+'deg')
          layer.current?.style.setProperty('--scale',scale+'px')
          for(const key of keys) {
            const node=layer.current?.querySelector<HTMLElement>('[data-mark="'+key+'"]')
            node?.style.setProperty('--sx',marks[key].x+'px')
            node?.style.setProperty('--sy',marks[key].y+'px')
          }
        })
        if(!engine)return
        if(controller.signal.aborted){engine.dispose();return}
        scene.current=engine
        const values=control.current
        engine.reduce(values.reduced);engine.focus(values.plan);engine.select(values.active)
        setState('live')
      }catch{fallback()}
    }
    void load()
    return ()=>{intentional=true;controller.abort();element.removeEventListener('webglcontextlost',fallback);cancelAnimationFrame(pointerFrame.current);scene.current?.dispose();scene.current=null}
  },[])
  function choose(keys:Mark[]){
    onField({...field,sample:keys});setEmpty(keys.length===0)
    if(keys.length&&matchMedia('(max-width:660px)').matches)requestAnimationFrame(()=>{
      const top=note.current?.getBoundingClientRect().top
      if(top!==undefined&&top>window.innerHeight-95)window.scrollBy({top:top-window.innerHeight+120,behavior:'instant'})
    })
  }
  function toggleView(){onField({...field,plan:!plan})}
  const local=(event:ReactPointerEvent)=>{const r=layer.current!.getBoundingClientRect();return{x:event.clientX-r.left,y:event.clientY-r.top}}
  function find(box:PlateBox){
    const m=projection.current
    return m?keys.filter(key=>intersects(box,{left:m[key].x-9,top:m[key].y-9,width:18,height:18})):[]
  }
  function hideBox(){
    if(rect.current)rect.current.hidden=true
    layer.current?.querySelectorAll('[data-candidate]').forEach(node=>node.removeAttribute('data-candidate'))
  }
  function resetDrag(){
    const held=drag.current, surface=layer.current
    drag.current=null
    if(held&&surface?.hasPointerCapture(held.id))surface.releasePointerCapture(held.id)
    hideBox()
  }
  function move(event:ReactPointerEvent){
    const cursor=local(event), held=drag.current
    if(held&&held.id===event.pointerId){
      const box=selectionBox(held.start,cursor)
      if(!box){hideBox();return}
      if(!rect.current)return
      rect.current.hidden=false
      Object.assign(rect.current.style,{left:box.left+'px',top:box.top+'px',width:box.width+'px',height:box.height+'px',
        backgroundImage:'linear-gradient('+selectionGradient(held.start,cursor)+'deg, #9c452832, #ce985d0b)'})
      const candidates=find(box)
      rect.current.textContent=candidates.map(key=>letters[key]).join(' · ')
      layer.current?.querySelectorAll<HTMLElement>('.plate-pin').forEach(el=>{
        el.toggleAttribute('data-candidate',candidates.includes(el.dataset.mark as Mark))
      })
    }else if(!held&&event.pointerType==='mouse'&&!pointerFrame.current){
      const {clientX,clientY}=event
      pointerFrame.current=requestAnimationFrame(()=>{pointerFrame.current=0;scene.current?.hover(clientX,clientY)})
    }
  }
  const reading=active&&projection.current?.[active]
  return <section className="e2-plate" aria-label="紫金山可交互测绘图版" data-render={state} data-compact={compact}
    onKeyDown={e=>{if(e.key==='Escape'){resetDrag();setEmpty(false);setTouchBrush(false);onField({...field,sample:[]})}}}>
    <div className="plate-heading"><span>FIG. I <i>/</i> 福建 · 上杭</span><span className="plate-help">{state==='paper'?'点图例读取依据':'拖框或点字母取样'}</span></div>
    <div ref={layer} className="plate-surface" tabIndex={-1} data-plan={plan||compact} data-touch-brush={touchBrush} aria-label="可框选 A、B、C 三处测绘标记"
      onPointerDown={e=>{
        if(compact||state!=='live'||!e.isPrimary||e.button!==0||(e.pointerType==='touch'&&!touchBrush)|| (e.target as Element).closest('button'))return
        e.currentTarget.focus({preventScroll:true})
        drag.current={id:e.pointerId,start:local(e)};e.currentTarget.setPointerCapture(e.pointerId)
      }} onPointerMove={move} onPointerUp={e=>{
        const held=drag.current;if(!held||held.id!==e.pointerId)return
        const pos=local(e),box=selectionBox(held.start,pos)
        choose(find(box??{left:pos.x-7,top:pos.y-7,width:14,height:14}));resetDrag()
      }} onPointerLeave={()=>{cancelAnimationFrame(pointerFrame.current);pointerFrame.current=0;scene.current?.leave()}} onPointerCancel={resetDrag}
      onLostPointerCapture={resetDrag}>
      <div className="plate-compass" aria-hidden="true"><span>N</span><svg viewBox="0 0 50 75"><path d="M25 4 34 55 25 46 16 55Z M25 4V65 M6 46H43" fill="none" stroke="currentColor"/><path d="M25 4V46L16 55Z" fill="currentColor"/></svg></div>
      <img className="plate-fallback" src={reliefPrint} alt="紫金山金铜矿数字高程斜投影图版" />
      <canvas ref={canvas} aria-hidden="true"/>
      {keys.map(key=><button key={key} type="button" className="plate-pin" data-mark={key} data-selected={sample.includes(key)} aria-label={letters[key]+' '+tags[key]} aria-pressed={sample.includes(key)}
        hidden={state!=='live'} tabIndex={compact?-1:0} onClick={()=>choose([key])}><b>{letters[key]}</b>{active===key&&<em>{tags[key]}</em>}</button>)}
      <div className="plate-brush" ref={rect} hidden/>
      <span className="plate-margin" aria-hidden="true">GLO–30 / WORLD COVER</span>
      <span className="plate-scale" aria-hidden="true"><b/>1 km · 东西向投影</span>
    </div>
    <div className="plate-caption"><div><i>Fig. I.</i> <strong>紫金山金铜矿</strong><small>{state==='paper'?'静态地形印版':plan?'俯视测图':'地形斜投影'} · 数字高程图</small></div>
      <div className="plate-tools"><button type="button" className="touch-brush" disabled={state!=='live'} aria-pressed={touchBrush} onClick={()=>setTouchBrush(!touchBrush)}><ScanLine size={15}/>{touchBrush?'退出框选':'手指框选'}</button><button type="button" disabled={state!=='live'} onClick={toggleView} aria-pressed={plan}><Layers2 size={15}/>{plan?'返回斜视':'转为俯视'}</button></div></div>
    <div className="plate-key" aria-label="测绘图例">{keys.map(key=><button type="button" key={key} onClick={()=>choose([key])} aria-pressed={sample.includes(key)}><i>{letters[key]}</i>{tags[key]}</button>)}</div>
    {(active||empty)&&<div className="plate-note" ref={note} aria-live="polite">
      {active?<><header><span>{sample.map(key=>letters[key]).join(' · ')} 测绘批注</span><button aria-label="收起测绘批注" onClick={()=>{setEmpty(false);onField({...field,sample:[]})}}>×</button></header>
        {sample.length>1&&<div className="note-tabs">{sample.map(key=><button key={key} aria-pressed={key===active} onClick={()=>onField({...field,sample:[key,...sample.filter(k=>k!==key)]})}>{tags[key]}</button>)}</div>}
        <h3>{tags[active]}</h3>
        <span ref={readout} className="plate-geo">{reading&&<>{reading.point.lon.toFixed(4)}° E {reading.point.lat.toFixed(4)}° N · {reading.meters} m</>}</span>
        {active==='mine'?<><p>正式矿区登记有两份可核查的项目材料。</p>{site.evidence.map(e=><a key={e.id} href={publicSource(e.url)??undefined} target="_blank" rel="noreferrer">{e.title}<ArrowUpRight size={14}/></a>)}<button className="note-query" onClick={()=>onSearch('紫金矿业')}>在馆藏查「紫金矿业」<ArrowDownRight size={15}/></button></>
          :active==='summit'?<><p>本图幅数字高程栅格的最大采样值为 1,042 米。此读数取自 Copernicus GLO-30。</p><a href={notices} target="_blank" rel="noreferrer">查阅高程数据来源 <ArrowUpRight size={14}/></a></>
          :<><p>锚点取自 OpenStreetMap 采掘参考面栅格的中心。登记的矿权及用地范围需另查权属文件。</p><a href="https://www.openstreetmap.org/way/247068516" target="_blank" rel="noreferrer">查阅原始图斑 247068516 <ArrowUpRight size={14}/></a></>}
      </>:empty?<p>选区内没有测点。可点图例定位 A、B 或 C。</p>:null}
    </div>}
    <p className="plate-instruction">高程 190–1,042 m · 图幅 10.87 × 10.79 km</p>
  </section>
}
