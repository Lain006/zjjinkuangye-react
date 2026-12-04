import type { CSSProperties } from 'react'
import type { AtlasSite } from './catalogue'
import { alpineLichen, fieldEcologies, type CoverInk, type EcologyKey } from '../terrain/geographic/fieldEcology'

const coverLabels: Record<CoverInk,string> = {
  wood:'林地', scrub:'疏林 / 灌丛', grass:'草地', crop:'耕地', built:'建成地',
  earth:'裸地', water:'水面', marsh:'湿地', regrowth:'修复坡面意象', works:'道路 / 采场',
}

const signatures: Record<EcologyKey, readonly [CoverInk,string][]> = {
  fujian:[['wood','山林'],['earth','红土'],['water','水面']],
  miombo:[['scrub','疏林'],['grass','草原'],['marsh','湿地']],
  andes:[['wood','山地林'],['grass','草坡'],['earth','岩土']],
  bor:[['wood','落叶林'],['earth','裸地'],['works','采场']],
  timok:[['wood','林带'],['crop','耕地'],['built','建成地']],
  alpine:[['grass','高原草地'],['earth','裸岩'],['works','道路']],
  goldfields:[['scrub','灌丛'],['wood','疏林'],['earth','红土']],
  guiana:[['wood','低地林'],['earth','裸地'],['water','水面']],
}

export function FieldLegend({site}:{site:AtlasSite}){
  const {ecology,coverage}=site
  const counts=coverage.coverPixelCounts
  const present:Record<CoverInk,boolean>={
    wood:Boolean(counts[1]||counts[10]),scrub:Boolean(counts[2]),grass:Boolean(counts[3]),
    crop:Boolean(counts[4]),built:Boolean(counts[5]),earth:Boolean(counts[6]),water:Boolean(counts[8]),
    marsh:Boolean(counts[9]),regrowth:ecology==='fujian',works:coverage.roadWaysRead>0||coverage.quarryWayIds.length>0,
  }
  const colors=fieldEcologies[ecology].colors
  const swatch=(ink:CoverInk,label:string)=><span key={ink} className="atlas-cover-key">
    <i aria-hidden="true" data-cover={ink} style={{'--cover-ink':colors[ink]} as CSSProperties}/>{label}
  </span>
  const entries=(Object.keys(coverLabels) as CoverInk[]).filter(ink=>present[ink])
  return <details className="atlas-field-palette">
    <summary aria-label="地表设色图例"><span>地表设色</span>{signatures[ecology].filter(([ink])=>present[ink]).map(([ink,label])=>swatch(ink,label))}</summary>
    <div className="atlas-cover-list">{entries.map(ink=>swatch(ink,ink==='works'&&!coverage.quarryWayIds.length?'道路':coverLabels[ink]))}
      {Boolean(counts[7])&&<span className="atlas-cover-key"><i aria-hidden="true" style={{'--cover-ink':'#e5ece9'} as CSSProperties}/>常年积雪 / 冰</span>}
      {Boolean(counts[11])&&<span className="atlas-cover-key"><i aria-hidden="true" style={{'--cover-ink':alpineLichen} as CSSProperties}/>苔藓 / 地衣</span>}</div>
  </details>
}
