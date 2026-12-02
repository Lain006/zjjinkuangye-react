import land from './assets/world-path.json'
import { atlasPoint, regionPosition, type AtlasSite } from './catalogue'
import type { Tally } from '../../api'

export function WorldPlate({regions,sites,selected,onSite,onRegion}:{regions:Tally[];sites:readonly AtlasSite[];selected:string;
  onSite:(site:AtlasSite)=>void;onRegion:(label:string)=>void}){
  const graticuleX=Array.from({length:13},(_,i)=>i*108)
  const graticuleY=Array.from({length:6},(_,i)=>i*108+18)
  return <div className="atlas-world-sheet">
    <svg className="atlas-world-map" viewBox="0 0 1296 540" aria-label="全球地理底图">
      <defs>
        <pattern id="atlas-land-ink" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-37)">
          <path d="M 0 0 V 5" stroke="#51493a" strokeWidth=".75" opacity=".49"/>
        </pattern>
        <pattern id="atlas-sea-grid" width="21" height="21" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r=".64" fill="#675a41" opacity=".38"/>
        </pattern>
      </defs>
      <rect x="1" y="1" width="1294" height="537" fill="url(#atlas-sea-grid)"/>
      <g className="atlas-graticule" aria-hidden="true">
        {graticuleX.map(x=><path key={x} d={'M '+x+' 2 V 538'}/>)}
        {graticuleY.map(y=><path key={y} d={'M 2 '+y+' H 1294'}/>)}
      </g>
      <path d={land} className="atlas-coasts" fillRule="evenodd"/>
      <path d={land} fill="url(#atlas-land-ink)" fillRule="evenodd" opacity=".70"/>
      <g className="atlas-map-labels" aria-hidden="true">
        <text x="171" y="296">N O R T H &nbsp; P A C I F I C</text>
        <text x="449" y="236">A T L A N T I C</text>
        <text x="851" y="431">I N D I A N &nbsp; O C E A N</text>
        <text x="454" y="472">S O U T H &nbsp; A T L A N T I C</text>
      </g>
    </svg>
    <div className="atlas-world-pins">
      {regions.map(region=>{
        const point=regionPosition(region.label)
        if(!point)return null
        const map=atlasPoint(point)
        return <button key={region.label} className="atlas-region-pin" data-selected={selected===region.label}
          style={{left:map.x/1296*100+'%',top:map.y/540*100+'%'}} onClick={()=>onRegion(region.label)}
          aria-label={'查看'+region.label+'文献，'+region.count+'条'}><span>{region.label} <b>{region.count}</b></span></button>
      })}
      {sites.map(site=>{
        const point=atlasPoint(site.point)
        return <button key={site.id} className="atlas-site-pin" style={{left:point.x/1296*100+'%',top:point.y/540*100+'%'}}
          onClick={()=>onSite(site)}><i aria-hidden="true"/><span>{site.label}<b>区域测绘 ↗</b></span></button>
      })}
    </div>
  </div>
}
