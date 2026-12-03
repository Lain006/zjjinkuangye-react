import { useCallback, useLayoutEffect, useRef, useState, type MouseEvent } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Pause, Play, X, Map as MapIcon, RotateCcw } from 'lucide-react'
import { OrbitEngine, type OrbitSnapshot } from '../expeditionMotion/orbit'
import { bindOrbitInput } from '../expeditionMotion/input'
import { journalObjectIndex, journalSpaces as spaces } from './spaces'
import { readFilters } from '../filters'
import { withQuery } from '../api'
import { stageMotionState, toggleStageMotion, useStageMotion } from '../stageMotion'
import JournalMap from './art/JournalMap'
import JournalSpecimen from './specimens/JournalSpecimen'
import './journal.css'

const openingTime = 11000
type Chapter = 'opening' | 'gallery' | 'plate'
type Entry = { pose?: OrbitSnapshot; fromGallery?: boolean }
const entry = (): Entry => history.state?.journal ?? {}
const itemInUrl = () => journalObjectIndex(new URLSearchParams(location.search))
const here = (journal: Entry) => history.replaceState({ ...history.state, journal }, '')
const fixed = (n: number) => n.toFixed(4)

function Compass() {
  return <svg viewBox="0 0 40 40" width="40" height="40" fill="none" aria-hidden="true"><g stroke="currentColor" strokeWidth=".85"><circle cx="20" cy="20" r="14.5"/><circle cx="20" cy="20" r="12.3"/><path d="M20 1v7m0 24v7M1 20h7m24 0h7M7 7l5 5m16 16 5 5M7 33l5-5m16-16 5-5"/><path d="m20 4 2.5 13.5L36 20l-13.5 2.5L20 36l-2.5-13.5L4 20l13.5-2.5Z"/><path d="m20 4-2.5 13.5L20 20Zm16 16-13.5-2.5L20 20ZM20 36l2.5-13.5L20 20ZM4 20l13.5 2.5L20 20Z" fill="currentColor"/></g></svg>
}

export default function Journal() {
  const [chapter, setChapter] = useState<Chapter>(() => {
    const view = new URL(location.href).searchParams.get('view')
    if (view === 'plate' || view === 'gallery') return view
    return itemInUrl() >= 0 || entry().pose || stageMotionState() === 'reduced' ? 'gallery' : 'opening'
  })
  const [state, setState] = useState<OrbitSnapshot | null>(null)
  const [entering, setEntering] = useState(false)
  const [plateTools, setPlateTools] = useState(false)
  const main = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), world = useRef<HTMLDivElement>(null)
  const lens = useRef<HTMLDivElement>(null), engine = useRef<OrbitEngine | null>(null)
  const departure = useRef<Animation | null>(null), token = useRef(0)
  const opening = useRef(0), manual = useRef(false), takeoverDelta = useRef(0)
  const motion = useStageMotion()
  const active = state?.active ?? 0, focus = state?.focused ?? null
  const current = spaces[focus ?? active]
  const { destination } = current
  const filters = readFilters(new URLSearchParams(location.search))
  if (current.id === 'map' && filters.size) filters.set('desk', '1')
  const href = destination && (current.id === 'archive' ? destination.href : withQuery(destination.href, filters))
  const auto = !!state?.autoplay
  useLayoutEffect(() => {
    if (chapter !== 'plate') return
    let timer = 0
    const reveal = () => {
      setPlateTools(true)
      clearTimeout(timer)
      timer = window.setTimeout(() => setPlateTools(false), 2200)
    }
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') main.current?.querySelector<HTMLAnchorElement>('.journal-plate-back')?.click()
    }
    reveal()
    window.addEventListener('pointerdown', reveal)
    window.addEventListener('keydown', escape)
    return () => { clearTimeout(timer); window.removeEventListener('pointerdown', reveal); window.removeEventListener('keydown', escape) }
  }, [chapter])
  function finishOpening(byHand: boolean, delta = 0) {
    manual.current = byHand
    takeoverDelta.current = delta
    setChapter('gallery')
  }
  const cancelFlight = useCallback(() => {
    token.current++
    departure.current?.cancel()
    departure.current = null
    setEntering(false)
  }, [])
  const closeFocus = useCallback(() => {
    cancelFlight()
    if (entry().fromGallery) history.back()
    else {
      const url = new URL(location.href); url.searchParams.delete('object')
      history.replaceState({ ...history.state, journal: {} }, '', url)
      void engine.current?.focus(null)
    }
  }, [cancelFlight])

  useLayoutEffect(() => {
    if (!main.current) return
    const root = main.current
    document.documentElement.dataset.motion = motion
    if (motion === 'paused') departure.current?.pause()
    else if (motion === 'reduced') departure.current?.finish()
    else departure.current?.play()
    engine.current?.setReduced(motion === 'reduced')
    engine.current?.setPaused(motion === 'paused')
    if (chapter === 'gallery') { root.style.setProperty('--unfold', '1'); return }
    if (motion === 'reduced' && chapter === 'opening') { finishOpening(true); return }
    if (chapter === 'plate') root.style.setProperty('--unfold', '1')
    if (motion !== 'running') return
    let frame = 0, then = 0, alive = true
    function tick(now: number) {
      const dt = then && !document.hidden ? Math.min(now - then, 64) : 0
      then = now
      if (chapter === 'opening') {
        opening.current = Math.min(1, opening.current + dt / openingTime)
        root.style.setProperty('--unfold', fixed(opening.current))
        if (opening.current >= 1) { finishOpening(false); return }
      }
      const t = chapter === 'opening' ? opening.current * 11 : now / 1000
      root.style.setProperty('--drift', fixed(.5 + .5 * Math.sin(t * .19)))
      root.style.setProperty('--float', fixed(.5 + .5 * Math.sin(t * .57)))
      if (alive) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => { alive = false; cancelAnimationFrame(frame) }
  }, [motion, chapter])

  useLayoutEffect(() => {
    if (chapter !== 'opening' || !main.current) return
    const root = main.current
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaY) < 2) return
      e.preventDefault(); finishOpening(true, e.deltaY)
    }
    let x = 0, y = 0
    const start = (e: TouchEvent) => { x = e.touches[0].clientX; y = e.touches[0].clientY }
    const slide = (e: TouchEvent) => {
      if (e.touches.length !== 1) return
      if (Math.hypot(e.touches[0].clientX - x, e.touches[0].clientY - y) > 14) finishOpening(true)
    }
    const key = (e: KeyboardEvent) => {
      if (['ArrowDown', 'ArrowRight', 'Escape'].includes(e.key)) { e.preventDefault(); finishOpening(true) }
    }
    root.addEventListener('wheel', wheel, { passive: false })
    root.addEventListener('touchstart', start, { passive: true })
    root.addEventListener('touchmove', slide, { passive: true })
    window.addEventListener('keydown', key)
    return () => { root.removeEventListener('wheel', wheel); root.removeEventListener('touchstart', start); root.removeEventListener('touchmove', slide); window.removeEventListener('keydown', key) }
  }, [chapter])

  useLayoutEffect(() => {
    if (chapter !== 'gallery' || !main.current || !stage.current || !world.current) return
    const root = main.current
    const items = Array.from(world.current.querySelectorAll<HTMLElement>('[data-orbit-item]'))
    const visibility = new IntersectionObserver(entries => {
      for (const observed of entries) {
        const pose = observed.target.parentElement
        if (pose) pose.dataset.inFrame = String(observed.isIntersecting)
      }
    }, { root: stage.current, rootMargin: '60px' })
    items.forEach(el => { const button = el.querySelector('button'); if (button) visibility.observe(button) })
    let prevPos = Number.NaN, prevFocus = Number.NaN, suppressUrlWrite = false
    const orbit = new OrbitEngine(stage.current, world.current, next => {
      setState(next)
      if (!suppressUrlWrite && next.focused === null && next.phase !== 'track' && itemInUrl() >= 0) removeObject()
    }, (position, depth, time) => {
      if (prevPos !== position) {
        root.style.setProperty('--position', fixed(position))
        prevPos = position
      }
      if (prevFocus !== depth) {
        root.style.setProperty('--focus', fixed(depth))
        prevFocus = depth
      }
      root.style.setProperty('--drift', fixed(.5 + .5 * Math.sin(time * .19)))
      const floating = fixed(.5 + .5 * Math.sin(time * .57))
      root.style.setProperty('--float', floating)
      items.forEach((el, i) => {
        const distance = i - position
        const near = distance > -1 && distance < 1.75
        const inFrame = el.dataset.inFrame !== 'false'
        const detail = String(near && inFrame)
        if (el.dataset.articulated !== detail) el.dataset.articulated = detail
        if (!inFrame) return
        const inclination = fixed(Math.max(-1, Math.min(1, distance)))
        if (el.style.getPropertyValue('--object-distance') !== inclination) el.style.setProperty('--object-distance', inclination)
        const specimenFocus = fixed(depth * Math.max(0, 1 - Math.abs(distance)))
        if (el.style.getPropertyValue('--focus') !== specimenFocus) el.style.setProperty('--focus', specimenFocus)
        if (near) el.style.setProperty('--float', floating)
      })
    })
    engine.current = orbit
    const unbind = bindOrbitInput(stage.current, orbit)
    function removeObject() {
      const url = new URL(location.href); url.searchParams.delete('object')
      history.replaceState({ ...history.state, journal: {} }, '', url)
      cancelFlight()
    }
    const restore = () => {
      cancelFlight()
      suppressUrlWrite = true
      const saved = entry().pose, index = itemInUrl()
      if (index >= 0) {
        const url = new URL(location.href)
        if (url.searchParams.get('object') !== spaces[index].id || url.searchParams.has('space')) {
          url.searchParams.delete('space')
          url.searchParams.set('object', spaces[index].id)
          history.replaceState(history.state, '', url)
        }
      }
      if (saved) orbit.restore(saved)
      if (index >= 0 && orbit.snapshot().focused !== index) void orbit.focus(index)
      else if (index < 0 && orbit.snapshot().focused !== null) void orbit.focus(null)
      suppressUrlWrite = false
    }
    const back = () => {
      cancelFlight()
      if (itemInUrl() < 0 && orbit.snapshot().focused !== null) {
        const saved = entry().pose, previous = orbit.snapshot().focused
        void orbit.focus(null, saved?.position).then(done => {
          if (!done) return
          if (saved) orbit.restore(saved)
          if (previous !== null) items[previous]?.querySelector('button')?.focus({ preventScroll: true })
        })
      } else restore()
    }
    const show = (event: PageTransitionEvent) => { if (event.persisted) restore() }
    const takeOver = (event: Event) => {
      if (event instanceof KeyboardEvent && event.key === 'Escape' && orbit.snapshot().focused !== null) {
        event.preventDefault()
        closeFocus()
      } else if (itemInUrl() >= 0 && orbit.snapshot().focused === null) removeObject()
    }
    orbit.setReduced(stageMotionState() === 'reduced')
    orbit.setPaused(stageMotionState() === 'paused')
    restore()
    if (manual.current && !entry().pose && itemInUrl() < 0) orbit.setAutoplay(false)
    if (takeoverDelta.current) { orbit.wheel(takeoverDelta.current); takeoverDelta.current = 0 }
    const surface = stage.current
    surface.addEventListener('wheel', takeOver)
    window.addEventListener('keydown', takeOver)
    window.addEventListener('popstate', back)
    window.addEventListener('pageshow', show)
    return () => {
      surface.removeEventListener('wheel', takeOver); window.removeEventListener('keydown', takeOver)
      window.removeEventListener('popstate', back); window.removeEventListener('pageshow', show)
      visibility.disconnect(); unbind(); orbit.dispose(); engine.current = null; departure.current?.cancel()
    }
  }, [chapter, cancelFlight, closeFocus])

  function inspect(i: number) {
    const orbit = engine.current
    if (!orbit) return
    if (orbit.snapshot().focused === i) {
      main.current?.querySelector<HTMLAnchorElement>('.journal-destination a')?.click()
      return
    }
    cancelFlight()
    const previous = itemInUrl()
    if (previous < 0) here({ pose: orbit.snapshot() })
    const url = new URL(location.href); url.searchParams.set('object', spaces[i].id)
    if (previous < 0) history.pushState({ journal: { fromGallery: true } }, '', url)
    else history.replaceState({ journal: { fromGallery: entry().fromGallery } }, '', url)
    void orbit.focus(i).then(done => { if (done && itemInUrl() === i) here({ ...entry(), pose: orbit.snapshot() }) })
  }
  async function enter(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
    if (current.id === 'archive') return
    const orbit = engine.current
    if (focus === null || !orbit || !lens.current || !stage.current) return
    event.preventDefault()
    if (entering) return
    setEntering(true)
    const seq = ++token.current, dest = event.currentTarget.href
    if (!(await orbit.focus(focus)) || seq !== token.current) return
    here({ ...entry(), pose: orbit.snapshot() })
    if (stageMotionState() === 'running') {
      const stageRect = stage.current.getBoundingClientRect()
      const target = world.current?.querySelectorAll('[data-orbit-art]')[focus]?.getBoundingClientRect()
      const [px, py] = getComputedStyle(stage.current).perspectiveOrigin.split(' ').map(parseFloat)
      const x = target ? (px - target.x + stageRect.x - target.width / 2) * .39 : 0
      const y = target ? (py - target.y + stageRect.y - target.height / 2) * .39 : 0
      departure.current = lens.current.animate([{ transform: 'translate3d(0,0,0)' },
        { transform: `translate3d(${x}px,${y}px,39px)` }], { duration: 860, easing: 'cubic-bezier(.28,.04,.62,1)', fill: 'forwards' })
      try { await departure.current.finished } catch { return }
    }
    if (seq === token.current) location.assign(dest)
  }
  const interactive = chapter === 'gallery'
  return <main className="journal" data-design="atlas" data-chapter={chapter} data-motion={motion} data-focused={focus !== null} data-entering={entering}
    ref={main}>
    <JournalMap />
    {chapter !== 'plate' && <>
      <header className="journal-mast">
        <div className="journal-imprint"><Compass/><span>紫金矿业<small>跨境合规与地质勘探研究</small></span></div>
        <nav aria-label="图版与动效">
          <a href="?view=plate" onClick={() => { if (engine.current) here({ ...entry(), pose: engine.current.snapshot() }) }} title="查看无展品遮挡的整张图版"><MapIcon size={17}/>全幅图版</a>
          <button type="button" disabled={motion === 'reduced'} onClick={toggleStageMotion} data-journal-control="playback">
            {motion === 'paused' ? <Play size={15}/> : <Pause size={15}/>}<span>{motion === 'paused' ? '继续' : motion === 'reduced' ? '减少动态' : '暂停'}</span></button>
        </nav>
      </header>
      {chapter === 'opening' ? <>
        <div className="journal-fold" aria-hidden="true">
          <div className="journal-first-leaf"><i className="journal-leaf-ink"/>
            <div className="journal-last-leaf"><i className="journal-leaf-ink"/>
              <small>紫金山<br/><em>地表测绘图版</em></small></div>
          </div>
        </div>
        <section className="journal-frontispiece" aria-label="日志序章">
          <p className="journal-kicker">GEOLOGICAL ATLAS <i/> PROLOGUE</p>
          <h1 lang="en">Explorer’s<br/><em>Journal</em></h1>
          <h2>紫金勘探手记</h2>
          <p className="journal-deck">查阅矿区地质、公开文献与跨境合规证据。</p>
        </section>
        <footer className="journal-opening-foot"><span className="journal-sequence"><i/>
          <span><b>展平图纸</b><b>校绘海岸</b><b>显影矿区</b></span></span>
          <button type="button" onClick={() => finishOpening(true)} data-journal-control="skip">跳过序章 <ArrowRight size={18}/></button></footer>
      </> : <>
        <a className="journal-folio" href="./" aria-label="重读紫金勘探手记序章"><span>Explorer’s Journal</span><i/> 空间总索引</a>
        <div className="journal-stage" ref={stage} tabIndex={0} role="region" aria-label="研究空间，滚动、拖动或用方向键巡览">
          <div className="journal-lens" ref={lens}><div className="journal-world" data-orbit-world ref={world}>
            {spaces.map((s, i) => <div key={s.id} className="journal-pose" data-orbit-item={s.id} data-front={active === i}>
              <button className="journal-object" data-orbit-art type="button" tabIndex={active === i ? 0 : -1}
                disabled={focus !== null && focus !== i} aria-label={focus === i && s.destination ? s.destination.title : `聚焦${s.title}`} aria-expanded={focus === i} onClick={() => inspect(i)}>
                <JournalSpecimen id={s.id}/>
                <span className="journal-label"><small>FIG. {s.numeral}</small><b>{s.title}</b><em>{s.english}</em></span>
              </button></div>)}
          </div></div>
        </div>
        <footer className="journal-foot" data-orbit-control="navigation">
          {focus === null ? <>
            <div className="journal-reading"><span>卷内索引</span><small>INDEX OF SPACES</small></div>
            <nav className="journal-index" aria-label="选择研究空间">{spaces.map((s,i) =>
              <button type="button" key={s.id} aria-label={s.title} aria-current={i === active ? 'step' : undefined}
                onClick={() => engine.current?.select(i)}>{s.numeral}</button>)}</nav>
            <div className="journal-step">
              <button aria-label="上一件" disabled={active===0} onClick={() => engine.current?.step(-1)}><ArrowLeft size={17}/></button>
              <button aria-label={auto?'改为手动巡览':'开启自动巡览'} aria-pressed={auto} disabled={motion==='reduced'}
                onClick={() => engine.current?.setAutoplay(!auto)}>{auto?'自动巡览':'手动巡览'}</button>
              <button aria-label="下一件" disabled={active===spaces.length-1} onClick={() => engine.current?.step(1)}><ArrowRight size={17}/></button>
            </div>
          </> : <>
            <div className="journal-caption"><small>图版 {current.numeral}</small><strong>{current.caption}</strong></div>
            <div className="journal-destination">{destination && href ? <a href={href} onClick={enter}>{destination.title}<ArrowUpRight size={16}/></a>
              : <small>循来源机构、发布日期和原文定位核对证据。</small>}</div>
            <button className="journal-close" onClick={closeFocus} aria-label="退出聚焦"><X size={17}/>收起</button>
          </>}
        </footer>
      </>}
    </>}
    {chapter === 'plate' && <a className="journal-plate-back" data-visible={plateTools} href="?view=gallery" aria-label="返回手记"
      onClick={e => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !document.referrer) return
        const previous = new URL(document.referrer)
        if (previous.origin === location.origin && previous.pathname === location.pathname) { e.preventDefault(); history.back() }
      }}><RotateCcw size={16}/> 返回手记</a>}
    {interactive && <span className="journal-sr" aria-live="polite">{current.title}，第 {active + 1} 个研究空间</span>}
  </main>
}
