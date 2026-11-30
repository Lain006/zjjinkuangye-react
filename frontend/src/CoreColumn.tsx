import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { ArrowUpRight, MoveVertical } from 'lucide-react'
import { Link } from 'react-router-dom'
import { withQuery, type Tally } from './api'
import { useStageMotion } from './stageMotion'

// One mineral hue per primary topic. The hues are the same pigments used by every
// chart on the site (see DESIGN.md); a topic always keeps its colour.
const topicMinerals: Record<string, string> = {
  '跨境资金与金融合规': '#3E9276',
  '贸易与海关合规': '#C09A4E',
  '矿产政策与供应链尽调': '#6F5C8C',
  '环境、气候与矿山安全': '#3F7382',
  '数据跨境与隐私': '#9D88BD',
  '企业运营与治理': '#A2553B',
  '其他': '#7E8B79',
}
const fallbackMinerals = ['#3E9276', '#C09A4E', '#6F5C8C', '#3F7382', '#9D88BD', '#A2553B', '#7E8B79']

export function mineralFor(label: string, index: number) {
  return topicMinerals[label] ?? fallbackMinerals[index % fallbackMinerals.length]
}

const percent = new Intl.NumberFormat('zh-CN', { style: 'percent', maximumFractionDigits: 1 })

type Leader = { x1: number; y1: number; x2: number; y2: number }

export default function CoreColumn({ items, total }: { items: Tally[]; total: number }) {
  const [active, setActive] = useState(0)
  const [hovered, setHovered] = useState<number | null>(null)
  const [dragging, setDragging] = useState(false)
  const [interacted, setInteracted] = useState(false)
  const [leader, setLeader] = useState<Leader | null>(null)
  const rig = useRef<HTMLDivElement>(null)
  const barrel = useRef<HTMLDivElement>(null)
  const rows = useRef<(HTMLButtonElement | null)[]>([])
  const bands = useRef<(HTMLDivElement | null)[]>([])
  const drag = useRef<{ id: number; rect: DOMRect } | null>(null)
  const motion = useStageMotion()

  const safeTotal = Math.max(1, total)
  // Cumulative share bounds drive both the band heights and the drill position.
  const bounds = useMemo(() => {
    let running = 0
    return items.map((item) => {
      const from = running / safeTotal
      running += item.count
      return { from, to: running / safeTotal, middle: (from + running / safeTotal) / 2 }
    })
  }, [items, safeTotal])

  const shown = hovered ?? active
  const current = items[Math.min(shown, Math.max(0, items.length - 1))]
  const sampled = items.filter(item => item.count > 0).length
  const centre = bounds[Math.min(active, Math.max(0, bounds.length - 1))]?.middle ?? 0.5

  // Idle sampling: the drill advances by itself until the reader takes over.
  useEffect(() => {
    if (interacted || motion !== 'running' || items.length < 2 || !rig.current) return
    let inView = false
    const timer = window.setInterval(() => {
      if (inView && !document.hidden) setActive((value) => (value + 1) % items.length)
    }, 5200)
    const observer = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting })
    observer.observe(rig.current)
    return () => {
      window.clearInterval(timer)
      observer.disconnect()
    }
  }, [interacted, items.length, motion])

  // The leader line runs from the selected ledger row to its stratum midpoint.
  useLayoutEffect(() => {
    const container = rig.current
    const row = rows.current[shown]
    const band = bands.current[shown]
    if (!container || !row || !band) {
      setLeader(null)
      return
    }
    const measure = () => {
      const root = container.getBoundingClientRect()
      const from = row.getBoundingClientRect()
      const to = band.getBoundingClientRect()
      const x1 = from.right - root.left
      const x2 = to.left - root.left - 4
      if (x2 - x1 < 24) {
        setLeader(null)
        return
      }
      setLeader({
        x1,
        y1: from.top - root.top + from.height / 2,
        x2,
        y2: to.top - root.top + to.height / 2,
      })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(container)
    return () => observer.disconnect()
  }, [shown, items.length])

  const select = useCallback((index: number) => {
    setInteracted(true)
    setHovered(null)
    setActive(index)
  }, [])

  function pointerRatio(clientY: number) {
    const box = drag.current?.rect
    if (!box) return 0
    return Math.min(0.9999, Math.max(0, (clientY - box.top) / box.height))
  }

  function moveDrill(clientY: number) {
    const ratio = pointerRatio(clientY)
    rig.current?.style.setProperty('--marker', (ratio * 100).toFixed(2) + '%')
    const index = bounds.findIndex(({ to }) => ratio < to)
    const next = index === -1 ? items.length - 1 : index
    setActive((value) => (value === next ? value : next))
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0 || !barrel.current) return
    setInteracted(true)
    setHovered(null)
    drag.current = { id: event.pointerId, rect: barrel.current.getBoundingClientRect() }
    barrel.current.setPointerCapture(event.pointerId)
    setDragging(true)
    moveDrill(event.clientY)
  }
  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!drag.current || drag.current.id !== event.pointerId) return
    moveDrill(event.clientY)
  }
  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    if (!drag.current || drag.current.id !== event.pointerId) return
    drag.current = null
    setDragging(false)
    // Snap to the centre of the stratum under the pointer.
    moveDrill(event.clientY)
  }

  if (!items.length) {
    return <div className="core-rig core-rig--empty"><p className="core-empty">暂无可取芯的主题数据。</p></div>
  }

  return (
    <div className="core-rig" ref={rig} data-dragging={dragging || undefined}
      style={{ '--marker': (centre * 100).toFixed(2) + '%' } as CSSProperties}>
      <div className="core-ledger">
        <p className="core-ledger-title"><span>主题地层编录</span><span className="readout">{sampled} 层有样 / {items.length} 层</span></p>
        <div className="core-readout" aria-live="polite">
          <p className="core-readout-topic">{current?.label}</p>
          <p className="core-readout-figure">
            <strong className="readout">{current?.count.toLocaleString('zh-CN')}</strong>
            <span>{current && current.count > 0 ? '条公开文献 · 占 ' + percent.format(current.count / safeTotal) : '该层暂无公开文献'}</span>
          </p>
          {current && current.count > 0
            ? <Link className="text-link" to={withQuery('/documents', new URLSearchParams({ topic: current.label }))}>
                沿此层检索文献 <ArrowUpRight size={14} aria-hidden />
              </Link>
            : <span className="core-readout-empty">未取样</span>}
        </div>
        <ul className="core-rows" aria-label="主题地层"
          onKeyDown={(event) => {
            const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0
            const index = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1
              : step ? (Math.min(shown, items.length - 1) + step + items.length) % items.length : null
            if (index === null) return
            event.preventDefault()
            setInteracted(true)
            setHovered(null)
            setActive(index)
            rows.current[index]?.focus()
          }}>
          {items.map((item, index) => {
            const isActive = index === active
            return (
              <li key={item.label}>
                <button type="button" ref={(node) => { rows.current[index] = node }}
                  className="core-row" aria-pressed={isActive}
                  data-shown={index === shown ? 'true' : undefined}
                  onPointerEnter={(event) => { if (event.pointerType === 'mouse') setHovered(index) }}
                  onPointerLeave={() => setHovered((value) => (value === index ? null : value))}
                  onFocus={() => setHovered(index)}
                  onBlur={() => setHovered((value) => (value === index ? null : value))}
                  onClick={() => select(index)}>
                  <span className="core-row-swatch" style={{ background: mineralFor(item.label, index) }} aria-hidden />
                  <span className="core-row-name">{item.label}</span>
                  <span className="core-row-count readout">{item.count > 0 ? item.count.toLocaleString('zh-CN') : '—'}</span>
                  <span className="core-row-share readout">{item.count > 0 ? percent.format(item.count / safeTotal) : '未收录'}</span>
                </button>
              </li>
            )
          })}
        </ul>
        <p className="core-hint"><MoveVertical size={13} aria-hidden /> 拖动钻头取芯 · 键盘用 ↑ ↓ 选择地层</p>
      </div>

      <div className="core-barrel-col">
        <div className="core-barrel" ref={barrel}
          onPointerDown={onPointerDown} onPointerMove={onPointerMove}
          onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onLostPointerCapture={onPointerUp}
          aria-hidden="true">
          {items.map((item, index) => (
            <div key={item.label} ref={(node) => { bands.current[index] = node }}
              className="core-band" data-active={index === active ? 'true' : undefined}
              data-barren={item.count > 0 ? undefined : 'true'}
              style={{ flexGrow: Math.max(item.count, item.count > 0 ? 1 : 0.55), background: item.count > 0 ? mineralFor(item.label, index) : undefined }}
              onClick={() => select(index)} />
          ))}
          <div className="core-drill">
            <span className="core-drill-head" />
            <span className="core-drill-stem" />
          </div>
        </div>
      </div>

      <div className="core-scale" aria-hidden="true">
        {[0, 20, 40, 60, 80, 100].map((tick) => (
          <span key={tick} style={{ top: tick + '%' }}>{tick}<i>%</i></span>
        ))}
      </div>

      {leader && <svg className="core-leader" aria-hidden="true" focusable="false">
        <path d={`M ${leader.x1} ${leader.y1} H ${leader.x1 + 16} L ${leader.x2 - 14} ${leader.y2} H ${leader.x2}`} />
        <circle cx={leader.x2} cy={leader.y2} r="2.4" />
      </svg>}
    </div>
  )
}