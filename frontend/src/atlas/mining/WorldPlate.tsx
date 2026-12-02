import { useEffect, useRef, useState, type PointerEvent } from 'react'
import land from './assets/world-path.json'
import countries from './assets/country-outlines.json'
import { atlasPoint, regionPosition, type AtlasSite } from './catalogue'
import { type AtlasRisk, riskBand } from './risk'
import type { AtlasRelation } from './relations'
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
const countriesByName=[...countries].sort((a,b)=>a.name.localeCompare(b.name,'zh-CN'))
type Country=typeof countries[number]
const legacyPlaceNotes:Record<string,string>={
  BRA:'上学期巴西散点为示意定位，暂无可归属的项目坐标。',
  ZAF:'上学期南非散点为示意定位，暂无可归属的项目坐标。',
  IDN:'上学期印尼散点未指明矿区。波马拉项目的披露方为 PT Vale、华友钴业和福特，课程稿中的紫金归属缺少支持。',
  CHL:'上学期智利散点为示意定位，暂无可归属的项目坐标。',
}
const hasSite=(sites:readonly AtlasSite[],place:Country)=>sites.some(site=>site.countryCode===place.id)
type WorldProps={
  regions:Tally[]; sites:readonly AtlasSite[]; selected:string; risk:AtlasRisk|undefined
  relations:readonly AtlasRelation[]; motion:boolean
  onSite:(site:AtlasSite)=>void; onRegion:(label:string)=>void; onRelation:(relation:AtlasRelation)=>void
}

export function WorldPlate({regions,sites,selected,risk,relations,motion,onSite,onRegion,onRelation}:WorldProps){
  const [pose,setPose]=useState(HOME)
  const [hover,setHover]=useState('')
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

  return <>
    <div className="atlas-world-sheet" ref={sheet} onPointerDown={event=>{
      if(event.button!==0)return
      consumed.current=false
      drag.current={x:event.clientX,y:event.clientY,id:event.pointerId,moved:false}
    }} onPointerMove={move} onPointerUp={()=>{drag.current=null}} onPointerCancel={()=>{drag.current=null}}
       onPointerLeave={()=>setHover('')} onClickCapture={event=>{
         if(consumed.current&&event.detail!==0){event.preventDefault();event.stopPropagation();consumed.current=false}
       }}>
      <svg className="atlas-world-map" viewBox="0 0 1296 540" aria-label="全球地理底图" role="img">
        <defs>
          <pattern id="atlas-land-ink" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-37)">
            <path d="M 0 0 V 5" stroke="#51493a" strokeWidth=".75" opacity=".49"/>
          </pattern>
          <pattern id="atlas-sea-grid" width="21" height="21" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r=".64" fill="#675a41" opacity=".38"/>
          </pattern>
          <marker id="atlas-investment-arrow" viewBox="0 0 10 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto">
            <path d="M1 1 8 4 1 7" fill="none" stroke="#794183" strokeWidth="1.1"/>
          </marker>
        </defs>
        <rect x="1" y="1" width="1294" height="537" fill="url(#atlas-sea-grid)"/>
        <g transform={`translate(${pose.x} ${pose.y}) scale(${pose.k})`}>
          <g className="atlas-graticule" aria-hidden="true">
            {gridX.map(x=><path key={x} d={'M '+x+' 2 V 538'}/>)}
            {gridY.map(y=><path key={y} d={'M 2 '+y+' H 1294'}/>)}
          </g>
          <path d={land} className="atlas-coasts" fillRule="evenodd"/>
          <path d={land} fill="url(#atlas-land-ink)" fillRule="evenodd" opacity=".70"/>
          <g className="atlas-countries" aria-hidden="true">
            {countries.map(place=><path key={place.id} d={place.path} fillRule="evenodd"
              data-visited={country?.id===place.id} onPointerEnter={()=>setHover(place.name)} onPointerLeave={()=>setHover('')}
              onClick={()=>showCountry(place)}/>)}
          </g>
          <g className="atlas-map-labels" aria-hidden="true">
            <text x="171" y="296">N O R T H &nbsp; P A C I F I C</text>
            <text x="449" y="236">A T L A N T I C</text>
            <text x="851" y="431">I N D I A N &nbsp; O C E A N</text>
            <text x="454" y="472">S O U T H &nbsp; A T L A N T I C</text>
          </g>
          {relations.map(relation=>{
            const from=atlasPoint(relation.from),to=atlasPoint(relation.to)
            const path=`M${from.x},${from.y} Q${(from.x+to.x)*.5},${Math.min(from.y,to.y)-72} ${to.x},${to.y}`
            return <g key={relation.id} className="atlas-relation-track" data-motion={motion}
              onClick={()=>onRelation(relation)} aria-hidden="true">
              <path className="atlas-relation-hit" d={path}/>
              <path className="atlas-relation-line" d={path} markerEnd="url(#atlas-investment-arrow)"/>
              <path className="atlas-relation-trace" d={path}/>
            </g>
          })}
        </g>
      </svg>
      <div className="atlas-world-pins">
        {regions.map(region=>{
          const point=regionPosition(region.label)
          if(!point)return null
          const {visible,left,top}=anchor(point)
          if(!visible)return null
          const tally=lookup.get(region.label)
          return <button key={region.label} className="atlas-region-pin" data-selected={selected===region.label} data-region={region.label}
            data-risk={riskBand(tally?.mapIndex)} style={{left,top}} onClick={()=>onRegion(region.label)}
            aria-label={'查看'+region.label+'文献，'+region.count+'条'}>
            <span>{region.label} <b>{region.count}</b></span></button>
        })}
        {sites.filter((site,i)=>!sites.slice(0,i).some(other=>
          Math.hypot(site.point.lon-other.point.lon,site.point.lat-other.point.lat)<.8)).map(site=>{
          const {visible,left,top}=anchor(site.point)
          if(!visible)return null
          return <button key={site.id} className="atlas-site-pin" style={{left,top}}
            aria-label={site.label+' 区域测绘'} onClick={()=>onSite(site)}><i aria-hidden="true"/><span>{site.label}<b>区域测绘 ↗</b></span></button>
        })}
      </div>
    </div>
    <div className="atlas-mobile-locations atlas-mobile-sites" role="group" aria-label="可踏勘矿区">
      {sites.slice(0,2).map(site=><button key={site.id} type="button" onClick={()=>onSite(site)}>{site.label} ↗</button>)}
    </div>
    <div className="atlas-mobile-locations atlas-mobile-regions" role="group" aria-label="地图馆藏地区">
      {regions.filter(region=>regionPosition(region.label)).map(region=><button key={region.label} type="button"
        data-risk={riskBand(lookup.get(region.label)?.mapIndex)} onClick={()=>onRegion(region.label)}>
        {region.label} · {region.count}
      </button>)}
    </div>
    <div className="atlas-map-instruments">
      <div className="atlas-country-readout" role="status">{hover||country?.name||'全球测绘'}{
        !hover&&country&&country.id!=='CHN'?' · 无独立国家编目':''}
      </div>
      <label><span>选国家或地区</span><select aria-label="选国家或地区" value={country?.id??''}
        onChange={event=>{
          const place=countries.find(value=>value.id===event.target.value)
          consumed.current=false
          if(place)showCountry(place)
        }}>
        <option value="" disabled>国家／地区</option>
        {countriesByName.map(place=><option key={place.id} value={place.id}>{place.name}</option>)}
      </select></label>
      <button aria-label="放大全球地图" onClick={()=>setPose(value=>zoomAt(value,1.33))} disabled={pose.k>=6}>＋</button>
      <button aria-label="缩小全球地图" onClick={()=>setPose(value=>zoomAt(value,1/1.33))} disabled={pose.k<=1}>−</button>
      <button aria-label="复位全球地图" onClick={()=>{setPose(HOME);setCountry(undefined);setDirectory(false)}}>复位</button>
    </div>
    <div className="atlas-site-register">
      <button type="button" aria-controls="atlas-site-register-list" aria-expanded={directory}
        onClick={()=>setDirectory(value=>!value)}>踏勘目录 · {sites.length} 处</button>
      <div id="atlas-site-register-list" hidden={!directory}>
        {placeNote&&<section className="atlas-site-register-note" aria-label={country?.name}>
          <h2>{country?.name}</h2>
          <p>{placeNote}</p>
          {country?.id==='IDN'&&<a href="https://www.vale.com/w/pt-sustainable-ev-industry" target="_blank" rel="noreferrer">波马拉项目原始披露 ↗</a>}
          <button type="button" onClick={()=>onRegion(country?.id==='IDN'&&regions.some(item=>item.label==='东南亚')?'东南亚':'')}>
            {country?.id==='IDN'?'查阅东南亚馆藏':'打开证据索引'} ↗
          </button>
        </section>}
        {!placeNote&&countriesByName.filter(place=>hasSite(sites,place))
          .filter(place=>!country||!hasSite(sites,country)||place.id===country.id)
          .map(place=><section key={place.id} aria-label={place.name}>
            <h2>{place.name}</h2>
            {sites.filter(site=>site.countryCode===place.id).map(site=><button key={site.id}
              type="button" onClick={()=>onSite(site)}>{site.label} <span aria-hidden="true">↗</span></button>)}
          </section>)}
        {country&&<button type="button" onClick={()=>{setCountry(undefined);setPose(HOME)}}>全部踏勘区</button>}
      </div>
    </div>
  </>
}
