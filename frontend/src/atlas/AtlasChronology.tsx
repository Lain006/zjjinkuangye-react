/* Ribbon layout and shelf interaction adapted from Chronoscape room/EraRuler.tsx.
 * Copyright (c) 2026 Ijlal Ahmad. MIT: /atlas/CHRONOSCAPE-LICENSE.txt. */
import { useEffect, useRef, useState } from 'react'
import { topicOptions } from '../../../backend/src/topics'
import { type Analytics, useApi, withQuery } from '../api'
import { volumes } from './edition'

function visibleTicks(years: number[], width: number, span: number) {
  const first = years[0]
  const last = years.at(-1)!
  if (first === last) return [first]
  const minimumGap = 42 * span / Math.max(width, 1)
  const ticks = [first]
  for (const year of years.slice(1, -1)) {
    if (year - ticks.at(-1)! >= minimumGap && last - year >= minimumGap) ticks.push(year)
  }
  return [...ticks, last]
}

export default function AtlasChronology({ scope, focus, from, to, onYear, onHover, onPick, onCatalogue }: {
  scope: string; focus: string | null; from: string; to: string
  onCatalogue: () => void
  onYear: (year: string) => void; onHover: (topic: string | null) => void; onPick: (topic: string) => void
}) {
  const result = useApi<Analytics>(withQuery('/analytics', new URLSearchParams(scope)))
  const track = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    if (!track.current) return
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(track.current)
    return () => observer.disconnect()
  }, [])

  const counts = new Map<number, number>()
  if (result.status === 'ready') {
    for (const { label, count } of result.data.months) {
      const year = Number(label.slice(0, 4))
      counts.set(year, (counts.get(year) ?? 0) + count)
    }
  }
  const years = [...counts.keys()].sort((a, b) => a - b)
  const first = years[0] ?? 0
  const span = (years.at(-1) ?? first) - first + 1
  const position = (year: number) => (year - first) * 100 / span
  const laneEnds: number[] = []
  const ribbons = (result.status === 'ready' ? result.data.topicYears ?? [] : [])
    .slice().sort((a, b) => a.first - b.first || a.last - b.last)
    .map(ribbon => {
      const end = position(ribbon.last + 1)
      const start = position(ribbon.first)
      const left = Math.min(start, 100 - 4)
      const size = Math.max(4, end - left)
      const freeLane = laneEnds.findIndex(prior => prior + 1.2 <= left)
      const lane = freeLane < 0 ? laneEnds.length : freeLane
      laneEnds[lane] = left + size
      return { ...ribbon, left, size, lane }
    })
  const selectedYear = from.slice(0, 4)
  const isYear = from === selectedYear + '-01-01' && to === selectedYear + '-12-31' && counts.has(Number(selectedYear))

  return <section className="atlas-chronology" aria-label="文献年代索引">
    <div className="atlas-era-heading">
      <span>发表年代</span>
      <select value={isYear ? selectedYear : from || to ? 'custom' : ''} aria-label="按发布年份筛选" onChange={event => onYear(event.target.value)}>
        <option value="">全部年份</option>
        {!isYear && (from || to) && <option value="custom" disabled>自定义日期范围</option>}
        {years.map(year => <option key={year} value={year}>{year} 年 · {counts.get(year)} 条</option>)}
      </select>
      <button className="atlas-action atlas-catalogue-trigger" type="button" onClick={onCatalogue}>馆藏目录</button>
    </div>
    <div className="atlas-era-track" ref={track}>
      {years.length > 0 ? <>
        <div className="atlas-era-lanes" style={{ height: laneEnds.length * 15 + 4 }}>
          {ribbons.map(({ topic, first, last, left, size, lane }) => {
            const order = topicOptions.findIndex(option => option === topic)
            const yearsLabel = first === last ? String(first) : `${first}–${last}`
            const label = `${topic} · ${yearsLabel}`
            return <button key={topic} type="button" className="atlas-era-ribbon"
              style={{ left: left + '%', width: size + '%', top: lane * 15, background: volumes[order]?.dye }}
              data-lit={focus === topic} title={label} aria-label={label}
              onFocus={() => onHover(topic)} onBlur={() => onHover(null)}
              onPointerEnter={event => { if (event.pointerType !== 'touch') onHover(topic) }}
              onPointerLeave={() => onHover(null)} onClick={() => onPick(topic)}>
              <span aria-hidden>{topic}</span>
            </button>
          })}
        </div>
        <div className="atlas-era-axis" aria-hidden>
          {visibleTicks(years, width, span).map(year =>
            <span key={year} style={{ left: position(year) + '%' }}>{year}</span>)}
        </div>
      </> : <p className="atlas-era-message" role="status">
        {result.status === 'loading' ? '正在读取发布年份' : result.status === 'error' ? '暂时无法读取年代统计' : '当前范围暂无已知发布日期'}
        {result.status === 'error' && <button type="button" onClick={result.retry}>重试</button>}
      </p>}
    </div>
  </section>
}
