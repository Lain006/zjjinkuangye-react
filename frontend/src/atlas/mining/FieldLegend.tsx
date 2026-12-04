import type { CSSProperties } from 'react'
import { fieldEcologies, type CoverInk, type EcologyKey } from '../terrain/geographic/fieldEcology'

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
}

export function FieldLegend({ecology}:{ecology:EcologyKey}){
  const colors=fieldEcologies[ecology].colors
  const swatch=(ink:CoverInk,label:string)=><span key={ink} className="atlas-cover-key">
    <i aria-hidden="true" data-cover={ink} style={{'--cover-ink':colors[ink]} as CSSProperties}/>{label}
  </span>
  const entries=(Object.keys(coverLabels) as CoverInk[]).filter(ink=>
    (ink!=='regrowth'||ecology==='fujian') && (ink!=='marsh'||ecology==='miombo'||ecology==='bor'))
  return <details className="atlas-field-palette">
    <summary aria-label="地表设色图例"><span>地表设色</span>{signatures[ecology].map(([ink,label])=>swatch(ink,label))}</summary>
    <div className="atlas-cover-list">{entries.map(ink=>swatch(ink,ink==='works'&&ecology!=='bor'&&ecology!=='fujian'?'道路':coverLabels[ink]))}</div>
  </details>
}
