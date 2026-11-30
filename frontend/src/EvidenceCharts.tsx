import { useEffect, useId, useMemo, useState, type CSSProperties } from 'react'
import { ArrowUpRight, ChevronDown, Play, Square } from 'lucide-react'
import { Link } from 'react-router-dom'
import { withQuery, type Tally } from './api'
import { useStageMotion } from './stageMotion'

function monthDocuments(params: URLSearchParams, month: string) {
  const lastDate = new Date(month + '-01T00:00:00Z')
  lastDate.setUTCMonth(lastDate.getUTCMonth() + 1, 0)
  const start = month + '-01'
  const end = month + '-' + lastDate.getUTCDate()
  const currentStart = params.get('dateFrom')
  const currentEnd = params.get('dateTo')
  const dates = new URLSearchParams(params)
  dates.set('dateFrom', currentStart && currentStart > start ? currentStart : start)
  dates.set('dateTo', currentEnd && currentEnd < end ? currentEnd : end)
  return withQuery('/documents', dates)
}

const monthNames = Array.from({ length: 12 }, (_, index) => String(index + 1).padStart(2, '0'))
const plotWidth = 1200
const plotHeight = 320
const baseline = 268
const topPadding = 34

// Monthly publication volume drawn as a stratigraphic profile: the silhouette is
// the section through the year, the vertical rule is the survey cursor.
export function MonthTimeline({ items, total, params, visible }: { items: Tally[]; total: number; params: URLSearchParams; visible: boolean }) {
  const id = useId()
  const motion = useStageMotion()
  const animated = visible && motion === 'running'
  const dated = useMemo(() => items.filter(item => /^\d{4}-(0[1-9]|1[0-2])$/.test(item.label)).map(item => {
    const [year, month] = item.label.split('-').map(Number)
    return { ...item, year, month }
  }).sort((a, b) => a.year - b.year || a.month - b.month), [items])
  const [selection, setSelection] = useState('')
  const [playing, setPlaying] = useState(false)
  const years = useMemo(() => [...new Set(dated.map(item => item.year))].reverse(), [dated])
  const active = dated.find(item => item.label === selection) ?? dated[dated.length - 1]
  const yearMonths = useMemo(() => {
    const year = active?.year
    return monthNames.map((_, index) => dated.find(item => item.year === year && item.month === index + 1))
  }, [active?.year, dated])
  const max = Math.max(1, ...yearMonths.map(item => item?.count ?? 0))
  const index = active ? active.month - 1 : 11
  const nextIndex = yearMonths.findIndex((item, position) => position > index && item)
  const replaying = Boolean(playing && animated && nextIndex >= 0)
  const missing = total - dated.reduce((sum, item) => sum + item.count, 0)

  useEffect(() => {
    if (!replaying) return
    const timer = window.setTimeout(() => {
      const next = yearMonths[nextIndex]
      if (next) setSelection(next.label)
    }, 1250)
    return () => window.clearTimeout(timer)
  }, [nextIndex, replaying, yearMonths])

  useEffect(() => {
    if (!animated) setPlaying(false)
  }, [animated])

  useEffect(() => {
    const stopOnHide = () => { if (document.hidden) setPlaying(false) }
    document.addEventListener('visibilitychange', stopOnHide)
    return () => document.removeEventListener('visibilitychange', stopOnHide)
  }, [])

  function selectMonth(label: string) {
    setPlaying(false)
    setSelection(label)
  }

  if (!active) return <p className="muted chart-empty">暂无按月分布的数据。</p>

  const points = yearMonths.map((item, position) => {
    const x = (position + 0.5) / 12 * plotWidth
    const y = baseline - (item ? item.count / max : 0) * (baseline - topPadding)
    return { x, y, item, position }
  })
  const line = points.map((point, position) => (position ? 'L' : 'M') + point.x.toFixed(1) + ' ' + point.y.toFixed(1)).join('')
  const area = line + 'L' + points[points.length - 1].x.toFixed(1) + ' ' + baseline + 'L' + points[0].x.toFixed(1) + ' ' + baseline + 'Z'
  const cursor = points[index]

  return (
    <section className="exhibit profile-exhibit" aria-labelledby={id}>
      <header className="exhibit-head">
        <div>
          <p className="kicker">编录 · 时间</p>
          <h2 id={id}>发布地层剖面</h2>
          <p>横轴是发布月份，纵轴是文献量；剖面下的横线标出这一年每个月的沉积厚度。</p>
        </div>
        <div className="profile-controls">
          <label className="year-picker">
            <select className="field-control" aria-label="选择发布年份" value={active.year} onChange={event => {
              const year = Number(event.target.value)
              const lastMonth = dated.filter(item => item.year === year).at(-1)
              if (lastMonth) selectMonth(lastMonth.label)
            }}>{years.map(year => <option key={year} value={year}>{year} 年</option>)}</select>
            <ChevronDown size={15} aria-hidden />
          </label>
          {animated && yearMonths.filter(Boolean).length > 1 && <button type="button" className="button button--outline profile-replay" onClick={() => {
            if (replaying) setPlaying(false)
            else {
              const first = yearMonths.find(Boolean)
              if (first) setSelection(first.label)
              setPlaying(true)
            }
          }}>{replaying ? <Square size={13} aria-hidden /> : <Play size={13} aria-hidden />}
            {replaying ? '停止回放' : '回放这一年'}
          </button>}
        </div>
      </header>
      <div className="profile-layout">
        <div className="profile-plot">
          <svg viewBox={`0 0 ${plotWidth} ${plotHeight}`} role="img"
            aria-label={`${active.year} 年逐月文献量剖面，共 ${yearMonths.reduce((sum, item) => sum + (item?.count ?? 0), 0)} 条`}>
            <defs>
              <linearGradient id={id + '-fill'} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#54a98c" stopOpacity=".46" />
                <stop offset="100%" stopColor="#2f7d63" stopOpacity=".08" />
              </linearGradient>
              <pattern id={id + '-hatch'} width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
                <path d="M0 0V14" stroke="#e9e2d2" strokeOpacity=".14" strokeWidth="1" />
              </pattern>
            </defs>
            {[0, .25, .5, .75, 1].map(fraction => (
              <line key={fraction} x1="0" x2={plotWidth} y1={baseline - fraction * (baseline - topPadding)} y2={baseline - fraction * (baseline - topPadding)}
                stroke="#e9e2d2" strokeOpacity={fraction ? '.1' : '.24'} strokeWidth="1" />
            ))}
            <path d={area} fill={`url(#${id}-fill)`} />
            <path d={area} fill={`url(#${id}-hatch)`} opacity=".6" />
            <path d={line} fill="none" stroke="#8fd3b8" strokeWidth="1.6" strokeLinejoin="round" />
            {points.map(point => point.item ? <circle key={point.position} cx={point.x} cy={point.y} r={point.position === index ? 5 : 3}
              fill={point.position === index ? '#d9b56d' : '#e9e2d2'} stroke="#0b1112" strokeWidth="1" /> : null)}
            <line x1={cursor.x} x2={cursor.x} y1={topPadding - 12} y2={baseline + 16}
              stroke="#d9b56d" strokeOpacity=".85" strokeWidth="1" strokeDasharray="3 3" />
            <text x={Math.min(plotWidth - 90, cursor.x + 10)} y={topPadding - 16} fill="#f0e3c6" fontSize="20"
              fontFamily="JetBrains Mono, Consolas, monospace">{active.count.toLocaleString('zh-CN')} 条 / {active.label}</text>
            <line x1="0" x2={plotWidth} y1={baseline} y2={baseline} stroke="#e9e2d2" strokeOpacity=".55" strokeWidth="1.4" />
            <text x="0" y={baseline - (baseline - topPadding) - 8} fill="#9aa79c" fontSize="16"
              fontFamily="JetBrains Mono, Consolas, monospace">{max}</text>
            <text x="0" y={baseline - 8} fill="#9aa79c" fontSize="16"
              fontFamily="JetBrains Mono, Consolas, monospace">0</text>
          </svg>
          <div className="profile-axis" role="group" aria-label={`${active.year} 年月份`}>
            {monthNames.map((name, position) => {
              const item = yearMonths[position]
              return <button key={name} type="button" disabled={!item}
                aria-label={item ? `选择 ${item.label}，${item.count} 条` : `${active.year} 年 ${name} 月无文献`}
                aria-pressed={item?.label === active.label}
                onPointerEnter={(event) => { if (event.pointerType === 'mouse' && item) setSelection(item.label) }}
                onClick={() => { if (item) selectMonth(item.label) }}>{name}</button>
            })}
          </div>
        </div>
        <aside className="profile-readout">
          <p className="data-label">所选月份</p>
          <p className="profile-month">{active.year} 年 {active.month} 月</p>
          <p className="profile-figure"><strong className="readout">{active.count.toLocaleString('zh-CN')}</strong><span>条文献</span></p>
          <div className="profile-meter" aria-hidden="true">
            <span style={{ width: active.count / max * 100 + '%' } as CSSProperties} />
          </div>
          <p className="profile-note">这一年已收录 {yearMonths.reduce((sum, item) => sum + (item?.count ?? 0), 0)} 条，最厚的月份是 {max} 条。</p>
          <Link className="text-link" to={monthDocuments(params, active.label)}>查看当月文献 <ArrowUpRight size={14} aria-hidden /></Link>
        </aside>
      </div>
      {missing > 0 && <p className="missing-dates">{missing} 条文献缺少发布日期。</p>}
    </section>
  )
}