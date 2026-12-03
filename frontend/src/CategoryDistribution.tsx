import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { topicOptions } from '../../backend/src/topics'
import { withQuery, type Tally } from './api'
import { changeFilter } from './filters'
import { stageMotionState, useStageMotion } from './stageMotion'
import VeinEngraving, { veinPercent } from './atlas/survey/VeinEngraving'
import { topicPigments } from './atlas/survey/veinGeometry'

const compactPlate = window.matchMedia('(max-width: 670px)')
function subscribePlate(notify: () => void) {
  compactPlate.addEventListener('change', notify)
  return () => compactPlate.removeEventListener('change', notify)
}

function useIdleVeinFlow(items: readonly string[], enabled: boolean) {
  const plate = useRef<HTMLDivElement>(null)
  const last = useRef('')
  const [flow, setFlow] = useState<{ label: string; cycle: number } | null>(null)

  useEffect(() => {
    if (!enabled || !plate.current || items.length === 0) {
      setFlow(null)
      return
    }
    let visible = false
    let timer: number | undefined
    function schedule(initial: boolean) {
      window.clearTimeout(timer)
      if (!visible || document.hidden) {
        setFlow(null)
        return
      }
      timer = window.setTimeout(() => {
        // Retain the V1 idle handoff without repeating the seam just traced.
        const choices = items.length > 1 ? items.filter(label => label !== last.current) : items
        const label = choices[Math.floor(Math.random() * choices.length)]
        last.current = label
        setFlow(previous => ({ label, cycle: (previous?.cycle ?? 0) + 1 }))
        schedule(false)
      }, initial ? 160 : 3300 + Math.random() * 650)
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      schedule(true)
    })
    const onVisibility = () => schedule(true)
    observer.observe(plate.current)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.clearTimeout(timer)
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [enabled, items])

  return { plate, flow: enabled ? flow : null, stopFlow: () => setFlow(null) }
}

function useVeinShares(items: Tally[], total: number, animated: boolean) {
  const target = useMemo(() => items.map(({ count }) => total ? count / total : 0), [items, total])
  const [display, setDisplay] = useState(target)
  const current = useRef(target)

  useLayoutEffect(() => {
    const start = current.current
    if (target.every((value, index) => value === start[index])) return
    if (!animated || document.hidden) {
      current.current = target
      setDisplay(target)
      return
    }

    let frame = 0
    const began = performance.now()
    function update(now: number) {
      const fraction = Math.min(1, (now - began) / 520)
      const eased = 1 - (1 - fraction) ** 3
      const next = fraction === 1 ? target : target.map((value, index) => start[index] + (value - start[index]) * eased)
      current.current = next
      setDisplay(next)
      if (fraction < 1) frame = requestAnimationFrame(update)
    }
    frame = requestAnimationFrame(update)
    return () => cancelAnimationFrame(frame)
  }, [target, animated])

  return animated ? display : target
}

export default function CategoryDistribution({
  items, total, params, visible, pending, selected, onChoose, openWithInk,
}: {
  items: Tally[]
  total: number
  params: URLSearchParams
  visible: boolean
  pending: boolean
  selected: string | null
  onChoose: (label: string) => void
  openWithInk: boolean
}) {
  const id = useId()
  const motion = useStageMotion()
  const [intro, setIntro] = useState(() => openWithInk && stageMotionState() === 'running' && total > 0)
  const [hovered, setHovered] = useState<string | null>(null)
  const [focused, setFocused] = useState<string | null>(null)
  const [pulse, setPulse] = useState(0)
  const compact = useSyncExternalStore(subscribePlate, () => compactPlate.matches)
  const running = visible && motion === 'running' && !pending
  const tracing = running && intro
  const topics = useMemo(() => {
    const counts = new Map(items.map(({ label, count }) => [label, count]))
    return topicOptions.map(label => ({ label, count: counts.get(label) ?? 0 }))
  }, [items])
  const liveLabels = useMemo(() => topics.filter(({ count }) => count > 0).map(({ label }) => label), [topics])
  const topicFilter = params.get('topic')
  const initialTopic = topicFilter ?? items.find(({ count }) => count > 0)?.label ?? topics[0].label
  const chosen = topics.find(({ label }) => label === selected) ?? topics.find(({ label }) => label === initialTopic)
  const previewed = visible ? hovered ?? focused : null
  const reading = topics.find(({ label }) => label === previewed) ?? chosen
  const canDrill = reading && (!topicFilter || reading.label === topicFilter)
  const { plate, flow, stopFlow } = useIdleVeinFlow(liveLabels, running && !tracing && !previewed)
  const shares = useVeinShares(topics, total, visible && motion === 'running' && !tracing)

  useEffect(() => {
    if (!running) {
      setIntro(false)
      setPulse(0)
    }
    if (!visible || pending) {
      setHovered(null)
      setFocused(null)
    }
  }, [pending, running, visible])

  function preview(label: string, pointerType: string) {
    if (pointerType !== 'mouse' || pending) return
    stopFlow()
    setHovered(label)
  }

  function choose(label: string) {
    setIntro(false)
    setHovered(null)
    stopFlow()
    setPulse(value => running ? value + 1 : 0)
    onChoose(label)
  }

  return <section className="survey-plate" aria-labelledby={id} onPointerLeave={() => setHovered(null)}>
    <div className="survey-plate-heading">
      <div><span className="survey-figure-number">图版 I</span><h2 id={id}>证据矿脉剖面</h2></div>
      <span className="survey-method">矿脉宽度 ∝ 文献条数</span>
    </div>
    {pending && <p className="survey-updating" role="status">正在汇总新范围，图版暂时停留在上次读数。</p>}
    <div className="survey-plate-layout" inert={pending}>
      <figure className="survey-figure">
        <div className="survey-print" ref={plate} onPointerMove={event => {
          if (event.target instanceof Element && !event.target.closest('.vein-branch')) setHovered(null)
        }}>
          <VeinEngraving items={topics} shares={shares} total={total} compact={compact} tracing={tracing}
            active={reading?.label} selected={chosen?.label} previewed={previewed ?? undefined} hovered={running ? hovered : null}
            flow={flow} pulse={pulse} onChoose={choose} onPreview={preview} onFocus={setFocused}
            onExitTrace={() => setIntro(false)} />
        </div>
        <figcaption>矿脉为文献主题分布示意。图版没有实际矿床断面或矿石储量数据。</figcaption>
      </figure>
      <aside className="survey-ledger" aria-label="测绘记录">
        <div className="survey-reading" data-preview={Boolean(previewed && previewed !== chosen?.label)}>
          <div className="survey-reading-heading"><span>测绘记录</span><span>{previewed && previewed !== chosen?.label ? '预览' : '已选主题'}</span></div>
          {reading && <>
            <h3>{reading.label}</h3>
            <p className="survey-measures"><strong>{reading.count.toLocaleString('zh-CN')}</strong><span> 条文献</span>
              <i aria-hidden="true" /><b>{veinPercent.format(total ? reading.count / total : 0)}</b></p>
            {canDrill ? <Link data-carry-link="" className="survey-drill"
              to={withQuery('/documents', changeFilter(params, 'topic', reading.label))}
              aria-label={`查看所选主题文献（${reading.label}）`}>查看所选主题文献 <ArrowUpRight size={16} aria-hidden /></Link>
              : <span className="survey-drill survey-drill-unavailable">当前主题筛选之外</span>}
          </>}
        </div>
        <div className="survey-legend-labels" aria-hidden="true"><span>主题图例</span><span>条数</span><span>占比</span></div>
        <ul className="survey-legend" aria-label="各主题文献数量与占比">
          {topics.map(({ label, count }) => (
            <li key={label}>
              <button type="button" aria-pressed={chosen?.label === label}
                data-hovered={previewed === label} data-zero={count === 0}
                onPointerEnter={event => preview(label, event.pointerType)}
                onFocus={event => { if (event.currentTarget.matches(':focus-visible')) setFocused(label) }}
                onBlur={() => setFocused(null)} onClick={() => choose(label)}>
                <span aria-hidden="true" className="survey-swatch" style={{ '--ore-color': topicPigments[label].color } as CSSProperties} />
                <span>{label}</span>
                <span className="theme-count">{count.toLocaleString('zh-CN')}</span>
                <span className="theme-share">{veinPercent.format(total ? count / total : 0)}</span>
              </button>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  </section>
}
