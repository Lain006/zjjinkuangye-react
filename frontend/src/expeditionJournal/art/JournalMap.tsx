import { memo, useId, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react'
import { sites } from '../../atlas/mining/catalogue'
import geography from './prints/world-copperplate.webp'
import zijinshanRelief from '../../expeditionHome/prologue/plates/zijinshan-print.webp'
import azurite from './prints/azurite.webp'
import malachite from './prints/malachite.webp'
import bloom from './prints/pigment-wick.webp'
import coastlines from './prints/coastlines.json'
import contours from './prints/zijinshan-contours.json'
import './journal-map.css'

const compact = window.matchMedia('(max-width: 700px), (max-width: 900px) and (orientation: portrait)')
function subscribe(update: () => void) {
  compact.addEventListener('change', update)
  return () => compact.removeEventListener('change', update)
}

const point = (lon: number, lat: number) => ({ x: 64 + (lon + 180) * 4.62, y: 108 + (80 - lat) * 5.1 })
const coordinates = (lon: number, lat: number) =>
  `${Math.abs(lat).toFixed(2)}°${lat<0?'S':'N'} · ${Math.abs(lon).toFixed(2)}°${lon<0?'W':'E'}`

// A portolan wind network is a geometric construction. Its chords carry no transport data.
function compassNet(cx: number, cy: number, radius: number) {
  const nodes = Array.from({length:16}, (_, i) => {
    const a = i * Math.PI / 8 - Math.PI / 2
    return {x: cx + Math.cos(a)*radius, y: cy + Math.sin(a)*radius}
  })
  const paths = ['', '', '']
  nodes.forEach((a, i) => nodes.slice(i+1).forEach((b, j) => {
    const dx=b.x-a.x, dy=b.y-a.y, length=Math.hypot(dx,dy)
    const vx=2600*dx/length, vy=2600*dy/length
    const ink = (2*i+j+1)%4 === 0 ? 2 : (2*i+j+1)%2 === 0 ? 1 : 0
    paths[ink] += `M${(a.x-vx).toFixed(1)} ${(a.y-vy).toFixed(1)}L${(b.x+vx).toFixed(1)} ${(b.y+vy).toFixed(1)}`
  }))
  return {paths,nodes}
}
const network = compassNet(863,541,552)
const continentLabels = [
  ['北美洲',-107,49],['南美洲',-59,-16],['欧洲',11,61],
  ['非洲',19,6],['亚洲',92,55],['大洋洲',135,-26],
] as const
const oceans = [['太平洋',-137,-18],['大西洋',-37,8],['印度洋',76,-25]] as const
const mineNotes = [
  { id:'buritica', name:'Buriticá', dx:-119,dy:-23 },
  { id:'krivelj', name:'波尔 · 两处踏勘点', dx:64,dy:-51 },
  { id:'kamoa',name:'Kamoa–Kakula', dx:43,dy:42 },
  { id:'zijinshan', name:'紫金山', dx:48,dy:31 },
]
const winds = ['N','NE','E','SE','S','SW','W','NW']

function Rose() {
  return <g className="jm-rose">
    <circle r="76" fill="#e9d9b7" fillOpacity=".72" stroke="#846a4e" strokeWidth=".8" />
    <circle r="70" fill="none" stroke="#786449" strokeWidth="1.2"/><circle r="63" fill="none" stroke="#786449" strokeWidth=".8"/>
    {Array.from({length:64},(_,i)=><path key={i} d={i%4===0?'M0-70v8':'M0-70v3'} transform={`rotate(${i*5.625})`} stroke="#745b3e" strokeWidth={i%4===0?1.2:.8}/>)}
    {Array.from({length:16},(_,i)=>{
      const size = i%4===0 ? 68 : i%2===0 ? 54 : 36
      const width = i%2===0 ? 8 : 4
      const tint = i%4===0 ? '#5b6754' : i%2===0 ? '#a36d4e' : '#877951'
      return <g key={i} transform={`rotate(${i*22.5})`}>
        <path d={`M0 ${-size}L${width} -6 0 0Z`} fill={tint} stroke="#68553e" strokeWidth=".7"/>
        <path d={`M0 ${-size}L${-width} -6 0 0Z`} fill="#e9d7a9" stroke="#68553e" strokeWidth=".7"/>
      </g>
    })}
    <circle r="6" fill="#ac7650" stroke="#594f38"/>
    {winds.map((wind,i)=><text key={wind} x={Math.sin(i*Math.PI/4)*92} y={-Math.cos(i*Math.PI/4)*92+4} textAnchor="middle">{wind}</text>)}
  </g>
}

function MeasuredSites() {
  return <g className="jm-sites">
    {sites.map((site, i) => {
      const p=point(site.point.lon,site.point.lat)
      return <g key={site.id} data-map-site={site.id} transform={`translate(${p.x} ${p.y})`}>
        <g className="jm-stamp" style={{'--site-order': i} as CSSProperties}>
        <title>{site.label} · {coordinates(site.point.lon,site.point.lat)}</title>
        <circle r="6.8" fill="#efe1bd" stroke="#833c31" strokeWidth="1.2"/><circle r="2.5" fill="#8e4335"/>
        <path d="M-10 0h4m12 0h4M0-10v4m0 12v4" fill="none" stroke="#8e4335" strokeWidth=".9"/>
        </g>
      </g>
    })}
    {mineNotes.map((note,i)=>{
      const site=sites.find(s=>s.id===note.id)!
      const p=point(site.point.lon,site.point.lat)
      return <g key={note.id} transform={`translate(${p.x} ${p.y})`}>
        <g className="jm-site-note" style={{'--site-order': i} as CSSProperties}>
          <path className="jm-leader" pathLength="1" d={`M0 0l${note.dx*.45} ${note.dy}h${note.dx*.55}`} />
          <text x={note.dx} y={note.dy-6} textAnchor={note.dx<0?'end':'start'}>{note.name}</text>
          {note.id==='zijinshan' && <text className="jm-latlon" x={note.dx} y={note.dy+11}>{coordinates(site.point.lon,site.point.lat)}</text>}
        </g>
      </g>
    })}
  </g>
}

function MapBody({id}: {id:string}) {
  return <>
    <g className="jm-grid">
      {Array.from({length:25},(_,i)=>{const p=point(-180+i*15,0);return <path key={i} pathLength="1" d={`M${p.x} 59v866`}/>})}
      {Array.from({length:11},(_,i)=>{const p=point(0,-75+i*15);return <path key={i} pathLength="1" d={`M54 ${p.y}h1704`}/>})}
    </g>
    <image className="jm-geo-wash" width="1800" height="1080" href={geography} mask={`url(#${id}wash)`}/>
    <g className="jm-traces">{coastlines.map((d,i)=><path key={i} d={d} pathLength="1" style={{'--trace-order':i} as CSSProperties}/>)}</g>
    <g className="jm-lands">{continentLabels.map(([name,lon,lat])=>{const p=point(lon,lat);return <text key={name} x={p.x} y={p.y}>{name}</text>})}</g>
    <g className="jm-seas">{oceans.map(([name,lon,lat])=>{const p=point(lon,lat);return <text key={name} x={p.x} y={p.y} transform={`rotate(-12 ${p.x} ${p.y})`}>{name}</text>})}</g>
  </>
}

function SpecimenNotes() {
  return <g className="jm-specimens">
    <image x="0" y="21" width="113" height="119" href={azurite}/>
    <image x="103" y="57" width="132" height="100" href={malachite}/>
    <text className="jm-figure" x="4" y="162">蓝铜矿</text><text className="jm-figure" x="115" y="179">致密孔雀石</text>
    <path d="M235 105h23l19-14h48" className="jm-leader"/>
    <text className="jm-vignette-title" x="279" y="83">含铜矿物</text><text className="jm-figure" x="278" y="109">矿物学比较图版</text>
  </g>
}

function Plane({name, view, children}: {name:string; view:string; children:ReactNode}) {
  return <div className={'jm-layer '+name}><svg viewBox={view} preserveAspectRatio="xMidYMid slice" aria-hidden="true">{children}</svg></div>
}

function TitleReserve({id, phone}: {id:string; phone:boolean}) {
  return <defs>
    <radialGradient id={id+'quiet'}><stop offset=".28" stopColor="#151515"/><stop offset=".64" stopColor="#535353"/><stop offset="1" stopColor="white"/></radialGradient>
    <mask id={id+'reserve'} maskUnits="userSpaceOnUse" x="-300" y="-200" width="2400" height="2000">
      <rect x="-300" y="-200" width="2400" height="2000" fill="white"/>
      {phone ? <ellipse cx="268" cy="842" rx="570" ry="435" fill={'url(#'+id+'quiet)'}/> : <ellipse cx="421" cy="511" rx="553" ry="392" fill={'url(#'+id+'quiet)'}/>}
    </mask>
  </defs>
}

function WashDefs({id}: {id:string}) {
  return <defs>
    <linearGradient id={id+'south'} x1="0" y1="0" x2="0" y2="1" gradientUnits="objectBoundingBox">
      <stop offset=".60" stopColor="white"/><stop offset=".72" stopColor="#c4c4c4"/><stop offset=".85" stopColor="#151515"/><stop offset=".91" stopColor="black"/>
    </linearGradient>
    <mask id={id+'tail'} maskUnits="userSpaceOnUse" x="0" y="0" width="1800" height="1080"><rect width="1800" height="1080" fill={'url(#'+id+'south)'}/></mask>
    <mask id={id+'wash'} maskUnits="userSpaceOnUse" x="0" y="0" width="1800" height="1080">
      <rect width="1800" height="1080" fill="#1a1a1a"/>
      <image className="jm-wick jm-wick-east" x="800" y="-65" width="1130" height="910" preserveAspectRatio="none" href={bloom}/>
      <image className="jm-wick jm-wick-west" x="-70" y="92" width="1010" height="830" preserveAspectRatio="none" href={bloom}/>
    </mask>
  </defs>
}

function SurveyGuides() {
  const {lon, lat}=sites.find(site=>site.id==='zijinshan')!.point
  const origin=point(lon,lat)
  const west=point(76,lat), south=point(lon,0)
  const degrees = Math.trunc(Math.abs(lat))
  const minutes = Math.floor((Math.abs(lat) - degrees) * 60)
  const latitude = `${degrees}°${String(minutes).padStart(2, '0')}′ ${lat < 0 ? 'S' : 'N'}`
  return <g className="jm-guides">
    <path className="jm-guide-parallel" pathLength="1" d={['M',origin.x,origin.y,'H',west.x].join(' ')}/>
    <path className="jm-guide-meridian" pathLength="1" d={['M',origin.x,origin.y,'V',south.y].join(' ')}/>
    <path className="jm-read-mark" d={['M',west.x,west.y-4,'v8 M',south.x-4,south.y,'h8'].join(' ')}/>
    <text className="jm-guide-note" x={west.x} y={west.y-10}>{latitude} · 纬度读线</text>
  </g>
}

function FieldSurvey() {
  return <g className="jm-field-survey">
    <text y="-11" className="jm-vignette-title">紫金山 · 局部等高线</text>
    <text y="4" className="jm-figure">300–900 m · Copernicus DEM</text>
    <g transform="translate(0 9) scale(.43)">{contours.map((d,i)=><path key={i} d={d} fill="none" stroke={['#6e7150','#6e744c','#88724c','#987250','#974f3f'][i]} strokeWidth="1.9"/>)}</g>
    <path d="M0 27v-13h13m111 0h13v13M0 131v13h13m111 0h13v-13" fill="none" stroke="#78664b" strokeWidth=".75"/>
  </g>
}

function JournalMap() {
  const phone=useSyncExternalStore(subscribe,()=>compact.matches)
  const id=useId().replaceAll(':','')
  const view=phone?'0 0 700 1350':'0 0 1800 1080'
  const projection=(phone?'translate(-780 28) scale(.88) ':'translate(6 12) ')+'rotate(-4 980 490)'
  const box=phone?'translate(531 640) scale(.64)':'translate(1294 660) scale(.75)'
  return <div className="journal-map jm-sheet" role="img" aria-label="全球地质勘探舆图。三色方位线、实际海岸河湖与五处矿区测点，叠印紫金山地表测绘及含铜矿物学比较图版。罗经线表示方位。">
    <div className="jm-stock"/>
    <Plane name="jm-rhumb-plane" view={view}>
      <TitleReserve id={id+'wind'} phone={phone}/>
      <g className="jm-title-mask" mask={'url(#'+id+'windreserve)'}><g transform={phone?'translate(-290 40) scale(.9)':undefined}>
        <g className="jm-winds">{network.paths.map((d,i)=><path key={i} d={d} className={'jm-rhumb-'+i}/>)}
          {network.nodes.map((p,i)=><circle key={i} cx={p.x} cy={p.y} r={i%4===0?3:1.8}/>)}
        </g>
      </g></g>
    </Plane>
    <Plane name="jm-atlas-plane jm-geographic" view={view}>
      <TitleReserve id={id+'map'} phone={phone}/><WashDefs id={id}/>
      <g className="jm-title-mask" mask={'url(#'+id+'mapreserve)'}><g transform={projection}>
        <g mask={'url(#'+id+'tail)'}><MapBody id={id}/></g>
      </g></g>
    </Plane>
    <Plane name="jm-site-plane jm-geographic" view={view}>
      <g transform={projection}><MeasuredSites/></g>
    </Plane>
    <Plane name="jm-guide-plane jm-geographic" view={view}>
      <g transform={projection}><SurveyGuides/></g>
    </Plane>
    <Plane name="jm-bearings" view={view}>
      <g transform={box}><Rose/><text className="jm-figure" textAnchor="middle" y="119">罗经 · 方位线网</text></g>
    </Plane>
    <Plane name="jm-alidade" view={view}>
      <g transform={box}><g transform="rotate(32)" fill="none" stroke="#974e38">
        <path d="M0-137V137M-4-129l4-8 4 8m-11 10h14m-14 239h14"/>
        {Array.from({length:29},(_,i)=><path key={i} d={'M-2 '+(i*9-126)+'h4'}/>)}
      </g><text className="jm-figure" textAnchor="middle" y="143">测向尺</text></g>
    </Plane>
    <Plane name="jm-history-plane" view={view}>
      <g transform={phone?'translate(418 956) scale(.49)':'translate(1336 752) scale(.86) rotate(-3)'}>
        <image href={zijinshanRelief} width="428" height="254" className="jm-zijinshan-print"/>
        <text className="jm-vignette-title" x="24" y="268">紫金山地表测绘</text>
        <text className="jm-figure" x="248" y="268">福建上杭</text>
      </g>
      <g transform={phone?'translate(56 1123) scale(.50)':'translate(591 870) scale(.72)'}>
        <path className="jm-leader" d="M7 64h318m-318 8h318m-318-8v-8m106 8v-8m106 8v-8m106 8v-8"/>
        <text className="jm-figure" x="7" y="55">文献编目</text>
        <text className="jm-figure" x="113" y="55">出处核对</text>
        <text className="jm-figure" x="219" y="55">矿区踏勘</text>
      </g>
    </Plane>
    <Plane name="jm-mineral-plane" view={view}>
      <g className="jm-mineral-register" transform={phone?'translate(260 790) scale(.65)':'translate(958 786) scale(.83)'}><SpecimenNotes/></g>
    </Plane>
    <Plane name="jm-field-plane jm-geographic" view={view}>
      <g transform={phone?'translate(465 542) scale(.78)':'translate(1466 570)'}><FieldSurvey/></g>
    </Plane>
    <div className="jm-creases"/><div className="jm-inner-rule"/>
  </div>
}

export default memo(JournalMap)
