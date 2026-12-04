import { lazy, Suspense, useEffect, useEffectEvent, useMemo, useRef, useState, type PointerEvent as ReactPointer } from 'react'
import { useLocation, useNavigationType, useSearchParams } from 'react-router-dom'
import { type Analytics, type DocumentList, type Tally, useApi, withQuery } from '../../api'
import { useStageMotion } from '../../stageMotion'
import type { AtlasRenderer, AtlasScene } from '../terrain/geographic/atlasScene'
import { atlasPoint, mapRegionLabel, sites, type AtlasSite, type AtlasView, type GeoPoint } from './catalogue'
import { FieldLegend } from './FieldLegend'
import { EvidenceDesk, evidenceParams, type EvidenceFilter } from './EvidenceDesk'
import { WorldPlate } from './WorldPlate'
import { documentRelations, type RegionTopic } from './documentRelations'
import { atlasRelations, type AtlasRelation } from './relations'
import type { AtlasRisk } from './risk'
import geographicNotices from '../../../reference/mining-atlas/GEOGRAPHY-NOTICES.md?url'

const views:Record<AtlasView,string>={world:'全球总图',survey:'区域测绘',field:'地景踏勘'}
const SiteDossier=lazy(()=>import('./SiteDossier'))
const firstSite=sites[0]
function formatCoordinate(value:number,positive:string,negative:string){
  return Math.abs(value).toFixed(4)+'°'+(value<0?negative:positive)
}

function readFilters(query:URLSearchParams,siteRegion?:string):EvidenceFilter{
  const year=query.get('year')??''
  const formerYear=/^[1-9]\d{3}$/.test(year)?year:''
  return {
    q:(query.get('q')??'').slice(0,160),region:mapRegionLabel((query.get('region')??siteRegion??'').slice(0,80)),
    topic:(query.get('topic')??'').slice(0,80), category:(query.get('category')??'').slice(0,80),sourceType:(query.get('sourceType')??'').slice(0,80),
    dateFrom:query.get('dateFrom')??(formerYear?formerYear+'-01-01':''),
    dateTo:query.get('dateTo')??(formerYear?formerYear+'-12-31':''),
  }
}

function localizeTallies(tallies: readonly Tally[]) {
  const counts = new Map<string, number>()
  for (const { label: raw, count } of tallies) {
    const label = mapRegionLabel(raw)
    counts.set(label, (counts.get(label) ?? 0) + count)
  }
  return Array.from(counts, ([label, count]) => ({ label, count }))
}

export function MiningAtlas({integrated=false}:{integrated?:boolean}){
  const [query,setQuery]=useSearchParams()
  const navigationType=useNavigationType()
  const location=useLocation()
  const selection=sites.find(candidate=>candidate.id===query.get('site'))
  const site=selection??firstSite
  const explicitView=query.get('view')
  const view:AtlasView=explicitView==='world'?'world':explicitView==='field'?'field':explicitView==='survey'||selection?'survey':'world'
  const returning=Boolean(location.state?.archiveReturn)||(navigationType==='POP'&&location.key!=='default')
  const restoreScene=useRef(view!=='world'&&returning)
  const restorePaint=useRef(view==='field'&&returning)
  const filter=readFilters(query,view!=='world'?selection?.region:undefined)
  const page=/^[1-9]\d{0,5}$/.test(query.get('page')??'')?Number(query.get('page')):1
  const selected=query.get('record')??''
  const paint=query.get('paint')==='1'
  const angle=site.viewpoints[Number(query.get('angle'))]?Number(query.get('angle')):0
  const index=query.get('desk')==='1'||Boolean(selected)
  const relation=atlasRelations.find(item=>item.id===query.get('relation'))??null
  const [load,setLoad]=useState<{site:string;status:'loading'|'ready'|'failed'}>()
  const [retry,setRetry]=useState(0)
  const [tour,setTour]=useState(0)
  const [folio,setFolio]=useState<{site:AtlasSite;neighbors:AtlasSite[];route:string}|null>(null)
  const dossier=folio?.route===location.key?folio.site:null
  function openDossier(next:AtlasSite,neighbors:AtlasSite[]=[]){
    setFolio({site:next,neighbors,route:location.key})
  }
  const [pin,setPin]=useState<(GeoPoint&{meters:number;quarry:boolean})|null>(null)
  const [hover,setHover]=useState<(GeoPoint&{x:number;y:number})|null>(null)
  const motion=useStageMotion()
  const reduced=motion!=='running'
  const canvas=useRef<HTMLCanvasElement>(null), plate=useRef<HTMLElement>(null)
  const mark=useRef<HTMLButtonElement>(null), scale=useRef<HTMLDivElement>(null), heading=useRef<HTMLElement>(null)
  const indexButton=useRef<HTMLButtonElement>(null)
  const scene=useRef<AtlasScene|null>(null)
  const renderer=useRef<AtlasRenderer|null>(null)
  const lastHover=useRef(0)
  const drag=useRef<{x:number;y:number;distance:number}|null>(null)
  const touches=useRef(new Map<number,{x:number;y:number}>())
  const usedPinch=useRef(false)
  const ready=load?.site===site.id?load.status:'loading'
  const canExplore=ready==='ready'
  const requested=view!=='world'||load?.site===site.id
  const all=useApi<Analytics>('/analytics')
  const sources=useApi<DocumentList>('/documents?pageSize=1')
  const geography=useApi<Analytics>(withQuery('/analytics',evidenceParams({...filter,region:''})))
  const mapRisk=useApi<AtlasRisk>(withQuery('/atlas/risk',evidenceParams({...filter,region:''})))
  const deskRisk=useApi<AtlasRisk>(withQuery('/atlas/risk',evidenceParams(filter)))
  const relationStats=useApi<RegionTopic[]>(withQuery('/atlas/geography',evidenceParams({...filter,region:''})))
  const relationRows=relationStats.status==='ready'?relationStats.data:undefined
  const documentLinks=useMemo(()=>documentRelations(relationRows??[]),[relationRows])
  const relationId=query.get('documentRelation')??''
  const documentLink=documentLinks.find(item=>item.id===relationId)
  const displayed=geography.status==='ready'?localizeTallies(geography.data.regions):[]
  const total=geography.status==='ready'?(filter.region?displayed.find(item=>item.label===filter.region)?.count??0:geography.data.total):null
  const allRegions=all.status==='ready'?localizeTallies(all.data.regions):displayed
  const regions=allRegions.map(item=>({...item,count:displayed.find(row=>row.label===item.label)?.count??0}))
  const yearSummary=all.status==='ready'?all.data:undefined

  function updateRoute(patch:Record<string,string>,replace=false){
    setQuery(previous=>{
      const next=new URLSearchParams(previous)
      for(const [key,value] of Object.entries(patch)){
        if(value||key==='region')next.set(key,value)
        else next.delete(key)
      }
      return next
    },{replace,preventScrollReset:true})
  }

  const cancelPoppedTour=useEffectEvent(()=>{
    if(navigationType==='POP')setTour(0)
  })
  useEffect(()=>{cancelPoppedTour()},[query])
  useEffect(()=>{
    setPin(null)
    drag.current=null
    touches.current.clear()
  },[site.id])
  useEffect(()=>{setHover(null)},[site.id,view])

  useEffect(()=>{
    const el=canvas.current
    if(!el||!requested)return
    let active=true
    const setReady=(status:'loading'|'ready'|'failed')=>setLoad({site:site.id,status})
    setReady('loading')
    function lost(event:Event){event.preventDefault();setReady('failed')}
    el.addEventListener('webglcontextlost',lost)
    async function loadScene(element:HTMLCanvasElement){
      const [{createAtlasScene,createAtlasRenderer},{loadGround}]=await Promise.all([
        import('../terrain/geographic/atlasScene'),import('../terrain/geographic/ground'),
      ])
      if(!active)return
      if(renderer.current?.renderer.getContext().isContextLost()){
        setRetry(value=>value+1)
        return
      }
      const ground=await loadGround(site)
      if(!active){ground.dispose();return}
      try{
        renderer.current??=createAtlasRenderer(element,ground)
        const contourLabel='等高距 '+ground.contourInterval+' m'
        const engine=createAtlasScene(element,site,ground,readout=>{
          plate.current?.style.setProperty('--overhead',String(readout.overhead))
          if(mark.current){
            mark.current.dataset.visible=String(readout.visible)
            mark.current.style.setProperty('--mark-x',readout.x+'px')
            mark.current.style.setProperty('--mark-y',readout.y+'px')
            mark.current.style.setProperty('--mark-flip',readout.x>element.clientWidth*.73?'-1':'1')
          }
          if(heading.current)heading.current.style.setProperty('--heading',readout.heading+'deg')
          if(scale.current){
            if(scale.current.title!==contourLabel)scale.current.title=contourLabel
            scale.current.style.width=readout.scale+'px'
            scale.current.hidden=readout.scale<28
            const unit=scale.current.lastElementChild
            if(unit){const label=readout.scaleMeters===1000?'1 km':readout.scaleMeters+' m';if(unit.textContent!==label)unit.textContent=label}
          }
        },renderer.current)
        scene.current=engine
        setReady('ready')
      }catch{
        ground.dispose()
        setReady('failed')
      }
    }
    void loadScene(el).catch(()=>{if(active)setReady('failed')})
    return ()=>{
      active=false
      el.removeEventListener('webglcontextlost',lost)
      scene.current?.dispose()
      scene.current=null
    }
  },[site,retry,requested])

  useEffect(()=>()=>{renderer.current?.dispose();renderer.current=null},[retry])

  useEffect(()=>{scene.current?.setReduced(reduced)},[ready,reduced])
  useEffect(()=>{
    if(!canExplore)return
    const engine=scene.current
    engine?.show(view!=='world')
    if(view!=='world'){engine?.go(view,angle,restoreScene.current);restoreScene.current=false}
    else engine?.mark(null)
  },[canExplore,view,angle])
  useEffect(()=>{
    if(!canExplore)return
    scene.current?.setPaint(view==='field'&&paint,restorePaint.current)
    restorePaint.current=false
  },[canExplore,paint,view])

  const advanceTour=useEffectEvent(()=>{
    if(tour===1){updateRoute({view:'field'},true);setTour(2)}
    else if(tour===2){updateRoute({paint:'1'},true);setTour(3)}
    else if(tour===3){updateRoute({angle:'1'},true);setTour(4)}
    else setTour(0)
  })
  useEffect(()=>{
    if(!tour||!canExplore||motion==='paused')return
    const delay=motion==='reduced'?2200:tour===1?2900:tour===2?2500:tour===3?4500:2750
    const timer=window.setTimeout(()=>advanceTour(),delay)
    return ()=>window.clearTimeout(timer)
  },[tour,canExplore,motion])

  function updateFilter(patch:Partial<EvidenceFilter>,replace=false){
    updateRoute({...patch,page:'',record:'',documentRelation:'',
      ...(patch.dateFrom!==undefined||patch.dateTo!==undefined?{year:''}:{})},replace)
  }
  function clearReadout(){
    setHover(null)
    setPin(null)
    scene.current?.mark(null)
  }
  function moveTo(next:AtlasView){
    setTour(0)
    if(view===next)return
    if(next==='world')clearReadout()
    updateRoute({site:site.id,view:next,...(next==='world'?{paint:'',angle:''}:{})})
  }
  function openSite(next:AtlasSite){
    setTour(0)
    clearReadout()
    updateRoute({site:next.id,view:'survey',region:next.region,paint:'',angle:'',relation:'',documentRelation:'',page:'',record:''})
  }
  function handleStartTour(){
    if(tour){setTour(0);scene.current?.holdFlight();return}
    clearReadout()
    updateRoute({site:site.id,view:'survey',region:site.region,desk:'',paint:'',angle:'',record:'',relation:'',documentRelation:'',page:''})
    setTour(1)
  }
  function pickRegion(region:string){
    updateRoute({region,desk:'1',relation:'',documentRelation:'',page:'',record:''})
  }
  function closeIndex(){
    updateRoute({desk:'',record:'',relation:'',documentRelation:''})
    indexButton.current?.focus()
  }
  function openRelation(value:AtlasRelation){
    updateRoute({desk:'1',relation:value.id,documentRelation:''})
  }
  function pointerMove(event:ReactPointer<HTMLCanvasElement>){
    if(event.pointerType==='touch'){
      const pointers=touches.current
      const prior=pointers.get(event.pointerId)
      const other=[...pointers].find(([id])=>id!==event.pointerId)?.[1]
      if(prior)pointers.set(event.pointerId,{x:event.clientX,y:event.clientY})
      if(prior&&other){
        const before=Math.hypot(prior.x-other.x,prior.y-other.y)
        const next=Math.hypot(event.clientX-other.x,event.clientY-other.y)
        if(before>0&&next>0){setTour(0);scene.current?.zoom(Math.log(before/next)/.0017)}
        return
      }
    }
    if(drag.current&&view==='field'){
      const dx=event.clientX-drag.current.x,dy=event.clientY-drag.current.y
      drag.current={x:event.clientX,y:event.clientY,distance:drag.current.distance+Math.abs(dx)+Math.abs(dy)}
      if(drag.current.distance>4){setTour(0);scene.current?.orbit(-dx,dy);return}
    }
    if(view==='survey'&&event.pointerType!=='touch'){
      if(event.timeStamp-lastHover.current<35)return
      lastHover.current=event.timeStamp
      const hit=scene.current?.hit(event.clientX,event.clientY)??null
      const rect=event.currentTarget.getBoundingClientRect()
      setHover(hit?{...hit,x:event.clientX-rect.left,y:event.clientY-rect.top}:null)
    }
  }
  function pointerUp(event:ReactPointer<HTMLCanvasElement>){
    const wasDrag=(drag.current?.distance??0)>4
    touches.current.delete(event.pointerId)
    drag.current=null
    if(wasDrag||usedPinch.current)return
    const hit=scene.current?.hit(event.clientX,event.clientY)
    if(hit){setTour(0);setPin(hit);scene.current?.mark(hit)}
  }
  const readableSite=view!=='world'||(selection&&filter.region===selection.region)?site:undefined
  const field=view==='field'&&canExplore
  const regionShown=view!=='world'&&canExplore
  const coordinate=pin??site.point
  const scaleLabel=hover&&view==='survey'?hover:coordinate
  const loupe=atlasPoint(site.point)

  const Surface=integrated?'div':'main'
  const returnQuery=new URLSearchParams(query)
  evidenceParams(filter).forEach((value,key)=>returnQuery.set(key,value))
  const mapReturn=withQuery('/map',returnQuery)
  return <Surface className="mining-atlas" data-design="atlas" onKeyDown={event=>{
    if(event.key!=='Escape'||event.defaultPrevented)return
    if(index)closeIndex()
    else if(tour){setTour(0);scene.current?.holdFlight()}
    else if(view!=='world')moveTo('world')
  }}>
    <header className="atlas-masthead">
      <span className="atlas-edition"><i aria-hidden="true">✳</i> 地质勘探图鉴</span>
      <nav aria-label="勘探尺度">
        {(Object.keys(views) as AtlasView[]).map(item=><button key={item} type="button" aria-current={view===item?'location':undefined} onClick={()=>moveTo(item)}>
          {views[item]}
        </button>)}
      </nav>
      <button ref={indexButton} type="button" aria-expanded={index}
        onClick={()=>index?closeIndex():updateRoute({desk:'1'})}>证据索引{total!==null?' · 馆藏 '+total:''}</button>
    </header>
    <section className="atlas-plate" ref={plate} data-atlas-view={view} data-visible={regionShown} data-paint={paint} aria-label="勘探图版">
      <canvas key={retry} ref={canvas} className="atlas-relief" aria-label={site.label+'地表与镜头'}
        tabIndex={regionShown?0:-1}
        onPointerDown={event=>{
          if(event.button!==0)return
          if(event.pointerType==='touch'){
            if(!touches.current.size)usedPinch.current=false
            touches.current.set(event.pointerId,{x:event.clientX,y:event.clientY})
            event.currentTarget.setPointerCapture(event.pointerId)
            if(touches.current.size>1){usedPinch.current=true;drag.current=null;return}
          }else usedPinch.current=false
          drag.current={x:event.clientX,y:event.clientY,distance:0}
          if(view==='field'&&event.pointerType!=='touch')event.currentTarget.setPointerCapture(event.pointerId)
        }}
        onPointerMove={pointerMove}
        onPointerLeave={()=>{setHover(null);if(view!=='field')drag.current=null}}
        onPointerCancel={event=>{touches.current.delete(event.pointerId);drag.current=null;setHover(null)}}
        onPointerUp={pointerUp}
        onWheel={event=>{if(regionShown){setTour(0);scene.current?.zoom(event.deltaY)}}}
        onKeyDown={event=>{
          if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-'].includes(event.key))return
          event.preventDefault();setTour(0)
          const [x,y]=event.key==='ArrowLeft'?[-21,0]:event.key==='ArrowRight'?[21,0]:event.key==='ArrowUp'?[0,-21]:[0,21]
          if(event.key==='+'||event.key==='-')scene.current?.zoom(event.key==='+'?-160:160)
          else scene.current?.orbit(x,y)
        }}/>
      <div className="atlas-world-wrap" inert={regionShown} aria-hidden={regionShown}
        style={{'--loupe-x':loupe.x/1296*100+'%','--loupe-y':loupe.y/540*100+'%'} as React.CSSProperties}>
        <WorldPlate regions={geography.status==='ready'?regions:[]} sites={sites} selected={filter.region}
          risk={mapRisk.status==='ready'?mapRisk.data:undefined} motion={!reduced&&view==='world'}
          relations={documentLinks} relationId={relationId} search={filter.q}
          onRelation={link=>updateRoute({documentRelation:link.id,relation:'',desk:'1',record:'',page:''})}
          onSite={openSite} onSiteMarker={openDossier} onRegion={pickRegion}/>
      </div>
      <div className="atlas-engraved-frame" aria-hidden="true"/>
      {regionShown&&<div className="atlas-survey-grid" aria-hidden="true"/>}
      <div className="atlas-plate-heading">
        <p>GLOBAL MINING ATLAS</p>
        <h1>{view==='world'?'全球矿业合规勘探图':site.label}</h1>
        <span>{view==='world'?'文献地理索引与实地踏勘':
          site.areaLabel+'　｜　'+(view==='survey'?'区域等高版图':paint?'地表设色':'近地版画')}</span>
      </div>
      {view!=='world'&&ready!=='ready'&&<div className="atlas-load" role={ready==='failed'?'alert':'status'}>
        {ready==='failed'?<>地表暂不可绘制。仍可使用全球总图和证据索引。 <button onClick={()=>{setLoad({site:site.id,status:'loading'});setRetry(value=>value+1)}}>重试地景</button></>:'正在装入区域地表…'}
      </div>}
      {regionShown&&<>
        {hover&&view==='survey'&&<span className="atlas-survey-hover" aria-hidden="true" style={{left:hover.x,top:hover.y}}/>}
        <button className="atlas-ground-mark" ref={mark} type="button" data-visible="false"
          aria-label={pin?'恢复矿区主测点':'查看'+site.label+'矿区档案'} aria-haspopup={pin?undefined:'dialog'} onClick={()=>{
            if(pin){setPin(null);scene.current?.mark(null)}else {setTour(0);scene.current?.holdFlight();openDossier(site)}
          }}><i aria-hidden="true"/><span>{pin?.quarry?'OSM 采掘图斑':pin?'地表读数':site.label}
            <b>{pin?(pin.quarry?(site.quarryNote??'待补绘')+' · ':'')+Math.round(pin.meters)+' m':'矿区档案 ↗'}</b></span></button>
        <div className="atlas-compass" aria-hidden="true"><b>N</b><i ref={heading}>↑</i></div>
        <div className="atlas-scale" ref={scale} hidden aria-label="区域比例尺"><span>0</span><span>1 km</span></div>
        <div className="atlas-coordinate">WGS84 · {pin||hover?'':'约 '}{formatCoordinate(scaleLabel.lat,'N','S')}{'  '}{formatCoordinate(scaleLabel.lon,'E','W')}</div>
      </>}
      {view==='world'&&<div className="atlas-map-legend">
        <span><b>●</b>地区馆藏</span><span><b>⌁</b>共同主题</span><span><b>◇</b>可踏勘矿区</span>
        <details><summary>课程风险图例</summary><div className="atlas-risk-legend">
          <span data-risk="high">≥80</span><span data-risk="higher">60–79</span><span data-risk="medium">40–59</span>
          <span data-risk="lower">20–39</span><span data-risk="lowest">＜20</span><span data-risk="unassessed">未评估</span>
        </div></details>
      </div>}
      {field&&paint&&<FieldLegend site={site}/>}
    </section>
    <footer className="atlas-controls">
      <div className="atlas-flight-tools">
        <button className="atlas-primary" type="button" onClick={()=>view==='world'?openSite(site):moveTo(view==='survey'?'field':'world')}
          disabled={view==='survey'&&!canExplore}>{view==='world'?(site.id==='zijinshan'?'勘探紫金山 ↗':'勘探 '+site.label+' ↗'):view==='survey'?'进入地景 ↓':'返回总图 ↑'}</button>
        {field&&<button type="button" aria-pressed={paint} onClick={()=>{setTour(0);updateRoute({paint:paint?'':'1'})}}>{paint?'回到版画':'铺开彩色地景'}</button>}
        <button type="button" aria-pressed={Boolean(tour)} onClick={handleStartTour} disabled={ready==='failed'||motion==='paused'}>{tour?'手动接管':'引导踏勘'}</button>
      </div>
      {view==='world'&&<div className="atlas-unmapped">
        {all.status==='error'?<span role="alert">馆藏服务暂不可用。 <button onClick={()=>{all.retry();geography.retry();mapRisk.retry();deskRisk.retry();relationStats.retry()}}>重试</button></span>:
          <button onClick={()=>updateRoute({desk:'1',relation:'',documentRelation:''})}>地区文献索引{allRegions.length>0?' · '+allRegions.length+' 个入档地区':''} ↗</button>}
      </div>}
      <div className="atlas-provenance">{view==='world'?'Natural Earth · 地区点为文献索引':<>
        Copernicus GLO-30 · ESA WorldCover · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a>
      </>} <a href={geographicNotices} download="GEOGRAPHY-NOTICES.md">地理来源 ↧</a>
      {regionShown&&<small>垂直夸张 1.65× · 林地符号与艺术设色</small>}</div>
    </footer>
    {index&&<EvidenceDesk filter={filter} summary={yearSummary} regions={geography.status==='ready'?regions:undefined}
      sourceTypes={sources.status==='ready'?sources.data.facets.sourceTypes:[]}
      risk={deskRisk.status==='ready'?deskRisk.data:undefined} openRisk={query.get('risk')==='1'} relation={relation}
      documentLink={documentLink} related={filter.region ? documentLinks.filter(link=>link.from===filter.region||link.to===filter.region) : []}
      onRelation={link=>updateRoute({documentRelation:link.id,relation:'',record:'',page:''})}
      onInvestment={()=>openRelation(atlasRelations[0])}
      site={readableSite} onSiteProfile={openDossier} page={page} selected={selected} integrated={integrated} mapReturn={mapReturn}
      onFilter={updateFilter} onPage={value=>updateRoute({record:'',page:value===1?'':String(value)})}
      onSelected={record=>updateRoute({record,desk:'1'})} onClose={closeIndex}/>}
    {dossier&&folio&&<Suspense fallback={null}><SiteDossier site={dossier} fromWorld={view==='world'}
      neighbors={folio.neighbors} onNeighbor={next=>openDossier(next,folio.neighbors)}
      onClose={()=>setFolio(null)} onSurvey={()=>{setFolio(null);openSite(dossier)}}
      onSources={()=>{setFolio(null);pickRegion(dossier.region)}}/></Suspense>}
  </Surface>
}
