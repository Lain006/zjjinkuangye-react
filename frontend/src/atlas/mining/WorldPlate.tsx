import { useEffect, useRef, useState, type PointerEvent } from 'react'
import land from './assets/world-path.json'
import countries from './assets/country-outlines.json'
import { atlasPoint, mapRegionLabel, regionPosition, type AtlasSite } from './catalogue'
import { type AtlasRisk, riskBand } from './risk'
import type { DocumentRelation } from './documentRelations'
import type { Tally } from '../../api'

const WIDTH=1296,HEIGHT=540
const HOME={x:0,y:0,k:1}
const gridX=Array.from({length:13},(_,i)=>i*108)
const gridY=Array.from({length:6},(_,i)=>i*108+18)
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(v,b))
const limit=(pose:typeof HOME)=>({
  k:pose.k,x:clamp(pose.x,WIDTH*(1-pose.k),0),y:clamp(pose.y,HEIGHT*(1-pose.k),0),
})
const zoomAt=(old:typeof HOME,factor:number,x=WIDTH/2,y=HEIGHT/2)=>{
  const k=clamp(old.k*factor,1,6)
  const ratio=k/old.k
  return limit({k,x:x-(x-old.x)*ratio,y:y-(y-old.y)*ratio})
}
const countryLabel = (place: Country) => mapRegionLabel(place.name, place.id)
const countriesByName=[...countries].sort((a,b)=>countryLabel(a).localeCompare(countryLabel(b),'zh-CN'))
type Country=typeof countries[number]
const legacyPlaceNotes:Record<string,string>={
  BRA:'上学期巴西散点为示意定位，暂无可归属的项目坐标。',
  ZAF:'上学期南非散点为示意定位，暂无可归属的项目坐标。',
  IDN:'上学期印尼散点未指明矿区。波马拉项目的披露方为 PT Vale、华友钴业和福特，课程稿中的紫金归属缺少支持。',
  CHL:'上学期智利散点为示意定位，暂无可归属的项目坐标。',
}
const hasSite=(sites:readonly AtlasSite[],place:Country)=>sites.some(site=>site.countryCode===place.id)
function shareWorldMark(a:AtlasSite,b:AtlasSite) {
  return Math.hypot(a.point.lon-b.point.lon,a.point.lat-b.point.lat)<.8
}
type WorldProps={
  regions:Tally[]; sites:readonly AtlasSite[]; selected:string; risk:AtlasRisk|undefined
  relations:readonly DocumentRelation[]; motion:boolean; relationId:string; search:string
  onSite:(site:AtlasSite)=>void; onSiteMarker:(site:AtlasSite,neighbors:AtlasSite[])=>void; onRegion:(label:string)=>void; onRelation:(relation:DocumentRelation)=>void
}

export function WorldPlate({regions,sites,selected,risk,relations,motion,relationId,search,onSite,onSiteMarker,onRegion,onRelation}:WorldProps){
  const [pose,setPose]=useState(HOME)
  const [hover,setHover]=useState('')
  const [activeRegion, setActiveRegion] = useState('')
  const [activeArc, setActiveArc] = useState('')
  const touches = useRef(new Map<number, { x: number; y: number }>())
  const [directory,setDirectory]=useState(false)
  const [country,setCountry]=useState<Country>()
  const sheet=useRef<HTMLDivElement>(null)
  const drag=useRef<{x:number;y:number;id:number;moved:boolean}|null>(null)
  const consumed=useRef(false)

  useEffect(()=>{
    const element=sheet.current
    if(!element)return
    function wheel(event:WheelEvent){
      event.preventDefault()
      const box=element!.getBoundingClientRect()
      const x=(event.clientX-box.left)/box.width*WIDTH
      const y=(event.clientY-box.top)/box.height*HEIGHT
      setPose(value=>zoomAt(value,event.deltaY<0?1.14:1/1.14,x,y))
    }
    element.addEventListener('wheel',wheel,{passive:false})
    return ()=>element.removeEventListener('wheel',wheel)
  },[])

  const fromRegion = activeRegion || selected
  const focusRelation = relations.find(relation => relation.id === (activeArc || relationId))
  const visibleRelations = relations.filter(relation =>
    !fromRegion || relation.from === fromRegion || relation.to === fromRegion).slice(0, 4)
  if (focusRelation && !visibleRelations.includes(focusRelation)) {
    visibleRelations.splice(3, 1, focusRelation)
  }
  const arcReadout = relations.find(relation => relation.id === activeArc)
  const regionReadout = regions.find(region => region.label === activeRegion)
  const foundTaiwan=search && mapRegionLabel(search)==='中国台湾'
  const placeNote=country?legacyPlaceNotes[country.id]:undefined
  const lookup=new Map(risk?.regions.map(item=>[item.label,item]))
  const showCountry=(place:Country)=>{
    if(consumed.current)return
    setCountry(place)
    const local=sites.find(site=>site.countryCode===place.id)
    setDirectory(Boolean(local||legacyPlaceNotes[place.id]))
    if(local){
      const center=atlasPoint(local.point)
      setPose(limit({k:3,x:WIDTH/2-center.x*3,y:HEIGHT/2-center.y*3}))
    }
    if(place.id==='CHN'&&regions.some(item=>item.label==='中国'))onRegion('中国')
  }
  function move(event:PointerEvent<HTMLDivElement>){
    const pointers = touches.current
    const previous = pointers.get(event.pointerId)
    if (previous && pointers.size === 2) {
      const other = [...pointers].find(([id]) => id !== event.pointerId)?.[1]
      if (other) {
        const distance = Math.hypot(previous.x - other.x, previous.y - other.y)
        const box = event.currentTarget.getBoundingClientRect()
        const x = ((event.clientX + other.x) / 2 - box.left) / box.width * WIDTH
        const y = ((event.clientY + other.y) / 2 - box.top) / box.height * HEIGHT
        const dx = (event.clientX - previous.x) / 2 * WIDTH / box.width
        const dy = (event.clientY - previous.y) / 2 * HEIGHT / box.height
        if (distance > 0) setPose(value => zoomAt(limit({...value, x:value.x+dx, y:value.y+dy}),
          Math.hypot(event.clientX - other.x, event.clientY - other.y) / distance, x, y))
      }
      pointers.set(event.pointerId, {x:event.clientX, y:event.clientY})
      consumed.current=true
      return
    }
    if (previous) pointers.set(event.pointerId, {x:event.clientX, y:event.clientY})
    const track=drag.current
    if(!track||track.id!==event.pointerId)return
    const dx=event.clientX-track.x,dy=event.clientY-track.y
    if(!track.moved&&Math.hypot(dx,dy)<5)return
    if(!track.moved){track.moved=true;event.currentTarget.setPointerCapture(event.pointerId)}
    consumed.current=true
    track.x=event.clientX;track.y=event.clientY
    const box=event.currentTarget.getBoundingClientRect()
    setPose(value=>limit({...value,x:value.x+dx*WIDTH/box.width,y:value.y+dy*HEIGHT/box.height}))
  }
  function anchor(node:{lon:number;lat:number}){
    const p=atlasPoint(node)
    const x=p.x*pose.k+pose.x,y=p.y*pose.k+pose.y
    return {visible:x>10&&x<WIDTH-10&&y>10&&y<HEIGHT-10,left:x/WIDTH*100+'%',top:y/HEIGHT*100+'%'}
  }

  const release = (event: PointerEvent<HTMLDivElement>) => {
    touches.current.delete(event.pointerId)
    drag.current=null
  }
  return <>
    <div className="atlas-world-sheet" ref={sheet} tabIndex={0} role="region" aria-label="全球文献地图"
      onKeyDown={event=>{
        if(event.target!==event.currentTarget)return
        const key=event.key
        const offset:Record<string, [number, number]>={ArrowLeft:[64,0],ArrowRight:[-64,0],ArrowUp:[0,54],ArrowDown:[0,-54]}
        if (!(Object.hasOwn(offset,key) || ['+','=','-','Home'].includes(key))) return
        event.preventDefault()
        if(key==='Home')setPose(HOME)
        else if(offset[key])setPose(value=>limit({...value,x:value.x+offset[key][0],y:value.y+offset[key][1]}))
        else setPose(value=>zoomAt(value,key==='-'?1/1.22:1.22))
      }} onPointerDown={event=>{
      if(event.button!==0)return
      if(event.pointerType==='touch'){
        touches.current.set(event.pointerId,{x:event.clientX,y:event.clientY})
        if(touches.current.size>1){
          event.currentTarget.setPointerCapture(event.pointerId)
          consumed.current=true
          drag.current=null
          return
        }
      }
      consumed.current=false
      drag.current={x:event.clientX,y:event.clientY,id:event.pointerId,moved:false}
    }} onPointerMove={move} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}
       onPointerLeave={()=>setHover('')} onClickCapture={event=>{
         if(consumed.current&&event.detail!==0){event.preventDefault();event.stopPropagation();consumed.current=false}
       }}>
      <svg className="atlas-world-map" viewBox="0 0 1296 540" aria-label="全球地理底图" role="group">
        <defs>
          <pattern id="atlas-land-ink" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-37)">
            <path d="M 0 0 V 5" stroke="#51493a" strokeWidth=".75" opacity=".49"/>
          </pattern>
          <pattern id="atlas-sea-grid" width="21" height="21" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r=".64" fill="#675a41" opacity=".38"/>
          </pattern>
        </defs>
        <rect x="1" y="1" width="1294" height="537" fill="url(#atlas-sea-grid)"/>
        <g transform={`translate(${pose.x} ${pose.y}) scale(${pose.k})`}>
          <g className="atlas-graticule" aria-hidden="true">
            {gridX.map(x=><path key={x} d={'M '+x+' 2 V 538'}/>)}
            {gridY.map(y=><path key={y} d={'M 2 '+y+' H 1294'}/>)}
          </g>
          <path d={land} className="atlas-coasts" fillRule="evenodd"/>
          <path d={land} fill="url(#atlas-land-ink)" fillRule="evenodd" opacity=".70"/>
          <g className="atlas-countries">
            {countries.map(place=><path key={place.id} d={place.path} fillRule="evenodd"
              data-visited={country?.id===place.id} data-place={place.id}
              role={place.id==='TWN'?'button':undefined} tabIndex={place.id==='TWN'?0:undefined} aria-label={place.id==='TWN'?countryLabel(place):undefined}
              onFocus={()=>setHover(countryLabel(place))} onBlur={()=>setHover('')}
              onPointerEnter={()=>setHover(countryLabel(place))} onPointerLeave={()=>setHover('')}
              onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();showCountry(place)}}}
              onClick={()=>showCountry(place)}/>)}
          </g>
          <g className="atlas-map-labels" aria-hidden="true">
            <text x="171" y="296">N O R T H &nbsp; P A C I F I C</text>
            <text x="449" y="236">A T L A N T I C</text>
            <text x="851" y="431">I N D I A N &nbsp; O C E A N</text>
            <text x="454" y="472">S O U T H &nbsp; A T L A N T I C</text>
          </g>
          {visibleRelations.map((relation, index)=>{
            const from=atlasPoint(regionPosition(relation.from)),to=atlasPoint(regionPosition(relation.to))
            const span=Math.hypot(from.x-to.x,from.y-to.y)
            const path=`M${from.x},${from.y} Q${(from.x+to.x)*.5},${Math.min(from.y,to.y)-Math.min(80,20+span*.11)-index*3} ${to.x},${to.y}`
            const title=mapRegionLabel(relation.from)+' ↔ '+mapRegionLabel(relation.to)
            const label=title+'，共同主题 '+relation.themes.length+' 个，涉及 '+relation.count+' 条文献'
            return <g key={relation.id} className="atlas-document-arc" data-motion={motion} data-active={activeArc===relation.id||relationId===relation.id}
              data-relation={relation.id} role="button" tabIndex={0} aria-label={label}
              onFocus={()=>setActiveArc(relation.id)} onBlur={()=>setActiveArc('')}
              onPointerEnter={()=>setActiveArc(relation.id)} onPointerLeave={()=>setActiveArc('')}
              onClick={()=>onRelation(relation)} onKeyDown={event=>{
                if(event.key==='Enter'||event.key===' '){event.preventDefault();onRelation(relation)}
              }}>
              <path className="atlas-relation-hit" d={path}/>
              <path className="atlas-document-line" d={path}/>
              <path className="atlas-document-flow" d={path} pathLength="100" style={{animationDelay:`${-index*.9}s`}}/>
            </g>
          })}
        </g>
      </svg>
      <div className="atlas-world-pins">
        {regions.map(region=>{
          const point=regionPosition(region.label)
          if(!point || !region.count)return null
          const {visible,left,top}=anchor(point)
          if(!visible)return null
          const tally=lookup.get(region.label)
          return <button key={region.label} className="atlas-region-pin" data-selected={selected===region.label} data-region={region.label}
            data-risk={riskBand(tally?.mapIndex)} style={{left,top}} onClick={()=>onRegion(region.label)}
            onPointerEnter={()=>setActiveRegion(region.label)} onPointerLeave={()=>setActiveRegion('')}
            onFocus={()=>setActiveRegion(region.label)} onBlur={()=>setActiveRegion('')}
            aria-label={'查看'+mapRegionLabel(region.label)+'文献，'+region.count+'条'}>
            <span>{mapRegionLabel(region.label)} <b>{region.count}</b></span></button>
        })}
        {sites.filter((site,i)=>!sites.slice(0,i).some(other=>shareWorldMark(site,other))).map(site=>{
          const {visible,left,top}=anchor(site.point)
          if(!visible)return null
          const group=sites.filter(other=>shareWorldMark(site,other))
          return <button key={site.id} className="atlas-site-pin" style={{left,top}}
            aria-label={group.map(item=>item.label).join('、')+' 矿区档案与区域测绘'} aria-haspopup="dialog" onClick={()=>onSiteMarker(site,group)}>
            <i aria-hidden="true"/><span>{site.label}<b>{group.length>1?group.length+' 处矿区档案':'矿区档案'} ↗</b></span></button>
        })}
      </div>
    </div>
    {(arcReadout || regionReadout || hover || foundTaiwan || country?.id==='TWN') && <div className="atlas-map-slip" role="status">
      {arcReadout ? <>
        <strong>{mapRegionLabel(arcReadout.from)} ↔ {mapRegionLabel(arcReadout.to)}</strong>
        <span>共同主题 · {arcReadout.themes.map(theme=>theme.topic).join('、')} · {arcReadout.count} 条文献</span>
        <span>点击墨线核对文献 ↗</span>
      </> : regionReadout ? <>
        <strong>{mapRegionLabel(regionReadout.label)} · {regionReadout.count} 条文献</strong>
        <span>点击地区打开馆藏 ↗</span>
      </> : <strong>{hover||(foundTaiwan?'中国台湾':countryLabel(country!))}</strong>}
    </div>}
    <div className="atlas-mobile-locations atlas-mobile-regions" role="group" aria-label="地图馆藏地区">
      {regions.filter(region=>region.count && regionPosition(region.label)).map(region=><button key={region.label} type="button"
        data-risk={riskBand(lookup.get(region.label)?.mapIndex)} onClick={()=>onRegion(region.label)}>
        {mapRegionLabel(region.label)} · {region.count}
      </button>)}
    </div>
    <div className="atlas-site-register">
      <button type="button" aria-controls="atlas-site-register-list" aria-expanded={directory}
        onClick={()=>setDirectory(value=>!value)}>踏勘目录 · {sites.length} 处</button>
      <div id="atlas-site-register-list" hidden={!directory}>
        {placeNote&&<section className="atlas-site-register-note" aria-label={country && countryLabel(country)}>
          <h2>{country && countryLabel(country)}</h2>
          <p>{placeNote}</p>
          {country?.id==='IDN'&&<a href="https://www.vale.com/w/pt-sustainable-ev-industry" target="_blank" rel="noreferrer">波马拉项目原始披露 ↗</a>}
          <button type="button" onClick={()=>onRegion(country?.id==='IDN'&&regions.some(item=>item.label==='东南亚')?'东南亚':'')}>
            {country?.id==='IDN'?'查阅东南亚馆藏':'打开证据索引'} ↗
          </button>
        </section>}
        {!placeNote&&countriesByName.filter(place=>hasSite(sites,place))
          .filter(place=>!country||!hasSite(sites,country)||place.id===country.id)
          .map(place=><section key={place.id} aria-label={countryLabel(place)}>
            <h2>{countryLabel(place)}</h2>
            {sites.filter(site=>site.countryCode===place.id).map(site=><button key={site.id}
              type="button" onClick={()=>onSite(site)}>{site.label} <span aria-hidden="true">↗</span></button>)}
          </section>)}
        {country&&<button type="button" onClick={()=>{setCountry(undefined);setPose(HOME)}}>全部踏勘区</button>}
      </div>
    </div>
  </>
}
