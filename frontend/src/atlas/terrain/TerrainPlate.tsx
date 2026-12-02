import { useEffect, useRef, useState } from 'react'
import { createTerrainEngine } from './engine'
import { elevation, plots, type PlateLayer, type SurveyAnchor, type SurveyPlot } from './survey'
import './terrain.css'

export type TerrainStudy = 'print'|'pigment'|'flight'
const pages = {
  print: { key:'A', title:'地形版画', caption:'高程、路线与地表纹理', body:'逐层查看石墨版印如何成形。' },
  pigment: { key:'B', title:'矿物显影', caption:'取样、显影与测线', body:'移过可测地块，或用下方索引选择。' },
  flight: { key:'C', title:'从图纸到现场', caption:'平面测绘与低角度踏勘', body:'沿同一地表推进，核对选定的地块。' },
} as const
const channels: [PlateLayer,string][]=[['print','合成图版'],['opacity','R · 覆盖'],['hatch','G · 排线'],['depth','B · 深度']]

export function TerrainPlate({ study, sampleNavigation = false }: { study: TerrainStudy; sampleNavigation?:boolean }) {
  const sheet=useRef<HTMLElement>(null)
  const canvas=useRef<HTMLCanvasElement>(null)
  const renderer=useRef<ReturnType<typeof createTerrainEngine>>(null)
  const hovered=useRef<SurveyPlot|undefined>(undefined)
  const pinned=useRef<SurveyPlot|undefined>(undefined)
  const [active,setActive]=useState<SurveyPlot>()
  const [locked,setLocked]=useState(false)
  const [anchor,setAnchor]=useState<SurveyAnchor|null>(null)
  const [layer,setLayer]=useState<PlateLayer>('print')
  const [view,setView]=useState(0)
  const [unavailable,setUnavailable]=useState(false)
  const info=pages[study]

  useEffect(()=>{
    const surface=canvas.current
    if(!surface)return
    const media=window.matchMedia('(prefers-reduced-motion: reduce)')
    function motion(){renderer.current?.setReduced(media.matches)}
    function contextLost(event:Event){event.preventDefault();setUnavailable(true)}
    function contextRestored(){renderer.current?.refresh();setUnavailable(false)}
    try{
      renderer.current=createTerrainEngine(surface,{
        initialView:study==='print'?'plate':'map',
        onAnchor:setAnchor,
        onView:value=>sheet.current?.style.setProperty('--map-grid',String(Math.max(0,1-value*1.7))),
      })
      if(study==='flight'){
        pinned.current=plots[1]
        renderer.current.select(plots[1])
      }
      motion()
    }catch(error){
      console.error('Terrain Engine initialization failed',error)
      setUnavailable(true)
    }
    media.addEventListener('change',motion)
    surface.addEventListener('webglcontextlost',contextLost)
    surface.addEventListener('webglcontextrestored',contextRestored)
    return ()=>{
      media.removeEventListener('change',motion)
      surface.removeEventListener('webglcontextlost',contextLost)
      surface.removeEventListener('webglcontextrestored',contextRestored)
      renderer.current?.dispose()
      renderer.current=null
    }
  },[study])

  function choose(plot:SurveyPlot|undefined, position?:{x:number;z:number}, lock=false){
    if(lock){pinned.current=plot;setLocked(Boolean(plot))}
    hovered.current=plot
    renderer.current?.select(plot,position,study==='pigment')
    setActive(plot)
  }
  function clear(){
    pinned.current=undefined
    setLocked(false)
    choose(undefined)
  }
  function camera(value:number, animate:boolean){
    setView(value)
    renderer.current?.setView(value,animate)
  }

  const selected=active??(study==='flight'?plots[1]:undefined)
  const showGrid=study!=='print'
  return (
    <main className={`terrain-book terrain-${study}`} onKeyDown={event=>{
      if(event.key==='Escape'&&study==='pigment')clear()
    }}>
      <header className="terrain-head">
        <div className="terrain-series"><i aria-hidden="true">✳</i> 地质勘探图鉴 <span> / </span> 玄岭试验场</div>
        {sampleNavigation&&<nav aria-label="测绘样板">
          {(Object.entries(pages) as [TerrainStudy,typeof info][]).map(([slug,page])=>
            <a key={slug} href={`${slug}.html`} aria-current={slug===study?'page':undefined}><span>{page.key}</span> {page.title}</a>)}
        </nav>}
      </header>

      <section ref={sheet} className="terrain-sheet" data-layer={layer} aria-labelledby="terrain-title">
        <canvas
          ref={canvas}
          aria-label="玄岭试验场三维测绘图"
          data-active={selected?.code??''}
          onPointerMove={event=>{
            if(study!=='pigment'||event.pointerType==='touch'||pinned.current)return
            const hit=renderer.current?.findPlot(event.clientX,event.clientY)
            event.currentTarget.style.cursor=hit?'crosshair':'default'
            if(hovered.current!==hit?.plot)choose(hit?.plot,hit)
          }}
          onPointerLeave={()=>{if(study==='pigment'&&!pinned.current&&hovered.current)choose(undefined)}}
          onClick={event=>{
            if(study!=='pigment')return
            const hit=renderer.current?.findPlot(event.clientX,event.clientY)
            if(hit)choose(hit.plot,hit,true)
            else clear()
          }}
        />
        {showGrid&&<div className="terrain-grid" aria-hidden="true"/>}
        <div className="terrain-frame" aria-hidden="true"/>
        <div className="terrain-title">
          <span>{info.caption}</span>
          <h1 id="terrain-title">{info.title}</h1>
          <p>{info.body}</p>
        </div>
        {showGrid&&<div className="terrain-north" aria-hidden="true"><b>N</b><span>↑</span></div>}
        <div className="terrain-scale">等高距约 26 m</div>

        {selected&&anchor?.visible&&!unavailable&&(
          <div className={`survey-anchor${anchor.x>(canvas.current?.clientWidth??0)*.68?' survey-anchor--left':''}`}
            key={selected.id} style={{left:anchor.x,top:anchor.y,'--survey-ink':selected.color} as React.CSSProperties} aria-hidden="true">
            <div className="survey-reticle"/>
            <svg width="68" height="37" viewBox="0 0 68 37" fill="none"><path d="M1 35 28 3H67"/><path d="M10 29h5m5-12h5m11-17v7"/></svg>
            <span>{selected.code} · {Math.round(elevation(selected.x,selected.z)*100+400)} m</span>
          </div>
        )}
        {unavailable&&<p className="terrain-fallback" role="status">当前浏览器无法绘制 WebGL 地形。地块索引仍可读取。</p>}

        {selected&&<div className="terrain-reading" aria-live={locked?'polite':'off'}>
          <span>{selected.code} / {selected.material}</span>
          <b>{selected.name}</b>
          <small>东距 {((selected.x+11.5)*100).toFixed(0)} m · 北距 {((11.5-selected.z)*100).toFixed(0)} m</small>
        </div>}
      </section>

      <footer className="terrain-foot">
        {study==='print'&&<div className="terrain-controls" role="group" aria-label="渲染数据通道">
          {channels.map(([value,label])=><button key={value} type="button" aria-pressed={layer===value} disabled={unavailable} onClick={()=>{
            setLayer(value);renderer.current?.setLayer(value)
          }}>{label}</button>)}
        </div>}
        {study==='pigment'&&<div className="terrain-controls" role="group" aria-label="测绘地块">
          {plots.map(plot=><button key={plot.id} type="button" aria-pressed={locked&&active===plot} className={active===plot?'active':''}
            onClick={()=>choose(plot,undefined,true)}><i aria-hidden="true" style={{backgroundColor:plot.color}}/> {plot.name}</button>)}
          <button type="button" onClick={clear} disabled={!active}>清除</button>
        </div>}
        {study==='flight'&&<div className="terrain-controls terrain-flight-controls" role="group" aria-label="视点控制">
          <button type="button" aria-pressed={view===0} disabled={unavailable} onClick={()=>camera(0,true)}>俯视地图</button>
          <input aria-label="地景转换进度" aria-valuetext={`${Math.round(view*100)}%`} type="range" min="0" max="1" step=".01" value={view}
            disabled={unavailable} onChange={event=>camera(Number(event.currentTarget.value),false)}/>
          <button type="button" aria-pressed={view===1} disabled={unavailable} onClick={()=>camera(1,true)}>进入地景</button>
        </div>}
        <span className="terrain-provenance">合成高程 · 非实地测量</span>
      </footer>
    </main>
  )
}
