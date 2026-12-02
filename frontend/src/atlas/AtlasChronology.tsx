/* Date ribbons and the shared hover identity follow Chronoscape room/EraRuler.tsx.
 * Copyright (c) 2026 Ijlal Ahmad. MIT: /atlas/CHRONOSCAPE-LICENSE.txt. */
import type { CSSProperties } from 'react'
import { type Analytics, useApi, withQuery } from '../api'
import { numerals, volumes } from './edition'

function Ribbon({ index, topic, years, scope, focus, onHover, onPick }: {
  index: number; topic: string; years: number[]; scope: string; focus: string | null
  onHover: (topic: string | null) => void; onPick: (topic: string) => void
}) {
  const query = new URLSearchParams(scope)
  query.set('topic', topic)
  const data = useApi<Analytics>(withQuery('/analytics',query))
  const dates = data.status === 'ready' ? data.data.months.map(item => Number(item.label.slice(0,4))) : []
  if (!dates.length || !years.length) return null
  const from = Math.min(...dates), to = Math.max(...dates)
  const first = years[0], last = years.at(-1)!
  const scale = (year: number) => (year - first) / Math.max(1,last - first + 1) * 100
  return <button
    className="atlas-era-ribbon" style={{ '--volume-dye': volumes[index].dye, '--era-start': scale(from) + '%',
      '--era-span': Math.max(3,scale(to + 1)-scale(from)) + '%','--era-lane': index } as CSSProperties}
    type="button" data-lit={focus === topic}
    aria-label={`按年代定位 ${topic}，${from} 至 ${to} 年`} title={`${topic} · ${from}–${to}`}
    onFocus={()=>onHover(topic)} onBlur={()=>onHover(null)} onPointerEnter={e=>{if(e.pointerType!=='touch')onHover(topic)}}
    onPointerLeave={()=>onHover(null)} onClick={()=>onPick(topic)}>
    <span aria-hidden>{numerals[index]}</span>
  </button>
}

export default function AtlasChronology({ topics, scope, focus, from, to, onYear, onHover, onPick }: {
  topics: readonly string[]; scope: string; focus: string | null; from: string; to: string
  onYear: (year: string) => void; onHover: (topic: string | null) => void; onPick: (topic: string) => void
}) {
  const result = useApi<Analytics>(withQuery('/analytics',new URLSearchParams(scope)))
  const years = result.status === 'ready'
    ? [...new Set(result.data.months.map(item=>Number(item.label.slice(0,4))))].filter(Number.isFinite).sort((a,b)=>a-b)
    : []
  const isYear = from.endsWith('-01-01') && to === from.slice(0,4)+'-12-31' && years.includes(Number(from.slice(0,4)))
  return <section className="atlas-chronology" aria-label="文献年代索引">
    <label className="atlas-era-select"><span>出版年代</span>
      <select value={isYear ? from.slice(0,4) : from || to ? 'custom' : ''} aria-label="按发布年份筛选" onChange={e=>onYear(e.target.value)}>
        <option value="">全部年份</option>
        {!isYear && (from || to) && <option value="custom" disabled>自定义日期范围</option>}
        {years.map(year=><option key={year} value={year}>{year} 年</option>)}
      </select>
    </label>
    {years.length > 0 && <div className="atlas-era-index">
      <div className="atlas-era-ribbons">{topics.map((topic,index)=><Ribbon key={topic} index={index} topic={topic} years={years}
        scope={scope} focus={focus} onHover={onHover} onPick={onPick} />)}</div>
      <div className="atlas-era-axis" aria-hidden><span>{years[0]}</span><span>{years[Math.floor(years.length/2)]}</span><span>{years.at(-1)}</span></div>
    </div>}
  </section>
}
