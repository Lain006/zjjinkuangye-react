import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, X } from 'lucide-react'
import { useStageMotion } from '../../stageMotion'
import { GalleryEngine } from './GalleryEngine'
import { spaces } from './spaces'
import './gallery.css'

function spaceFromLocation() {
  const id = new URLSearchParams(window.location.search).get('space')
  const index = spaces.findIndex(space => space.id === id)
  return index < 0 ? null : index
}

function SurveyGround() {
  return <svg className="h1g-ground" viewBox="0 0 1440 800" preserveAspectRatio="none" aria-hidden="true">
    <g transform="translate(555 379) rotate(-10)">
      {[80, 146, 211, 278, 344, 410, 476, 544, 612, 681, 751, 828, 900].map(r =>
        <ellipse key={r} rx={r * 1.5} ry={r * .42} />)}
      {[-140, -110, -86, -64, -42, -21, 0, 21, 42, 64, 86, 110, 140].map(angle =>
        <path key={angle} d="M-1020 0 Q-200 30 0 0 T1020 0" transform={`rotate(${angle}) scale(1 .35)`} />)}
    </g>
    <path className="h1g-transect" d="M-50 524 Q409 512 762 419 T1500 245" />
  </svg>
}

export default function GalleryIndex() {
  const track = useRef<HTMLElement>(null)
  const viewport = useRef<HTMLDivElement>(null)
  const art = useRef<HTMLDivElement>(null)
  const engine = useRef<GalleryEngine | null>(null)
  const returnButton = useRef<HTMLButtonElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDialogElement>(null)
  const departure = useRef<Animation | null>(null)
  const swipe = useRef<{ x: number; y: number; id: number; origin: number; dragging: boolean } | null>(null)
  const suppressClick = useRef(false)
  const restoreFocus = useRef(false)
  const motion = useStageMotion()
  const [active, setActive] = useState(0)
  const [focused, setFocused] = useState<number | null>(spaceFromLocation)
  const [inspected, setInspected] = useState<number | null>(null)
  const current = spaces[focused ?? active]

  useLayoutEffect(() => {
    if (!track.current || !viewport.current) return
    const scene = new GalleryEngine(track.current, viewport.current, setActive)
    engine.current = scene
    return () => { scene.dispose(); engine.current = null }
  }, [])

  useLayoutEffect(() => {
    engine.current?.setMotion(motion === 'running')
  }, [motion])

  useLayoutEffect(() => {
    engine.current?.setFocus(focused)
    if (focused !== null && panel.current) {
      const sheet = panel.current
      const previousOverflow = document.documentElement.style.overflow
      document.documentElement.style.overflow = 'hidden'
      sheet.showModal()
      closeButton.current?.focus({ preventScroll: true })
      return () => {
        sheet.close()
        document.documentElement.style.overflow = previousOverflow
      }
    }
    if (restoreFocus.current) {
      restoreFocus.current = false
      returnButton.current?.focus({ preventScroll: true })
    }
  }, [focused])

  useEffect(() => {
    let restoreFrame = 0
    const restore = (event: PageTransitionEvent | PopStateEvent) => {
      departure.current?.cancel()
      departure.current = null
      setInspected(null)
      const space = spaceFromLocation()
      setFocused(space)
      cancelAnimationFrame(restoreFrame)
      if (space === null && event.type === 'popstate') {
        const index = spaces.findIndex(item => item.id === history.state?.atlasGalleryReturn)
        if (index >= 0) {
          // The browser restores the fragment's scroll and focus after popstate.
          // Restore the chosen stop once that native navigation has settled.
          restoreFrame = requestAnimationFrame(() => {
            engine.current?.select(index)
            returnButton.current?.focus({ preventScroll: true })
          })
        }
      }
    }
    window.addEventListener('popstate', restore)
    window.addEventListener('pageshow', restore)
    return () => {
      window.removeEventListener('popstate', restore)
      window.removeEventListener('pageshow', restore)
      cancelAnimationFrame(restoreFrame)
      departure.current?.cancel()
    }
  }, [])

  const openSpace = useCallback((index: number) => {
    const url = new URL(window.location.href)
    history.replaceState({ ...history.state, atlasGalleryReturn: spaces[index].id }, '', url)
    url.searchParams.set('space', spaces[index].id)
    url.hash = 'world-index'
    history.pushState({ ...history.state, atlasGalleryFocus: true }, '', url)
    restoreFocus.current = true
    setInspected(null)
    setFocused(index)
  }, [])

  const closeSpace = useCallback(() => {
    departure.current?.cancel()
    departure.current = null
    restoreFocus.current = true
    if (history.state?.atlasGalleryFocus) history.back()
    else {
      const url = new URL(window.location.href)
      url.searchParams.delete('space')
      history.replaceState(history.state, '', url)
      setFocused(null)
    }
  }, [])

  function select(index: number) {
    setInspected(null)
    engine.current?.select(index)
  }

  function handleKey(event: KeyboardEvent<HTMLElement>) {
    if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return
    if (focused !== null && event.key === 'Escape') {
      event.preventDefault()
      closeSpace()
    } else if (focused === null && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
      event.preventDefault()
      if (event.key === 'Home') select(0)
      else if (event.key === 'End') select(spaces.length - 1)
      else select(active + (event.key === 'ArrowRight' ? 1 : -1))
    }
  }

  function startSwipe(event: PointerEvent<HTMLDivElement>) {
    suppressClick.current = false
    if (event.isPrimary && event.button === 0 && focused === null)
      swipe.current = { x: event.clientX, y: event.clientY, id: event.pointerId, origin: engine.current?.position ?? active, dragging: false }
  }

  function moveSwipe(event: PointerEvent<HTMLDivElement>) {
    const gesture = swipe.current
    if (!gesture || gesture.id !== event.pointerId) return
    const dx = event.clientX - gesture.x
    const dy = event.clientY - gesture.y
    if (!gesture.dragging) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { swipe.current = null; return }
      if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(dy) * 1.4) return
      gesture.dragging = true
      setInspected(null)
      event.currentTarget.setPointerCapture(event.pointerId)
    }
    const step = Math.min(360, Math.max(170, event.currentTarget.clientWidth * .44))
    engine.current?.select(gesture.origin - dx / step)
  }

  function finishSwipe(event: PointerEvent<HTMLDivElement>) {
    const gesture = swipe.current
    if (!gesture || gesture.id !== event.pointerId) return
    swipe.current = null
    if (gesture.dragging) {
      suppressClick.current = true
      if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
      select(Math.round(engine.current?.position ?? active))
    }
  }

  function depart(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey ||
        motion !== 'running' || !art.current) return
    event.preventDefault()
    const destination = event.currentTarget.href
    departure.current?.cancel()
    const animation = art.current.animate([{ opacity: 1 }, { opacity: .15, transform: 'scale(1.14)' }],
      { duration: 250, easing: 'cubic-bezier(.32,0,.67,.25)', fill: 'forwards' })
    departure.current = animation
    void animation.finished.then(() => {
      if (departure.current === animation) window.location.assign(destination)
    }, () => undefined)
  }

  return <section className="h1g-track" id="world-index" ref={track} aria-labelledby="gallery-title" aria-label="勘探世界总索引"
    tabIndex={-1} onKeyDown={handleKey}>
    <div className="h1g-page" data-focused={focused !== null} data-gallery-space={current.id}>
      <div className="h1g-survey" aria-hidden="true"><SurveyGround /></div>
      <header className="h1g-head">
        <div><span className="h1g-kicker" lang="en">Gallery of research spaces</span><h2 id="gallery-title">勘探世界总索引</h2></div>
        <span className="h1g-instruction"><ArrowDown size={14} /><span className="h1g-desktop">滚动巡览 · 点选物件查看空间</span>
          <span className="h1g-mobile">滑动巡览 · 轻触物件</span></span>
      </header>
      <div className="h1g-art" ref={art} onPointerDown={startSwipe} onPointerMove={moveSwipe}
        onPointerUp={finishSwipe} onPointerCancel={finishSwipe}>
        <div className="h1g-camera" ref={viewport}>
          {spaces.map((space, index) => <div key={space.id} data-gallery-plate={space.id} className="h1g-pose"
            data-front={active === index} data-inspecting={inspected === index}
            style={{ '--plate-w': space.pixelSize[0] + 'px', '--plate-h': space.pixelSize[1] + 'px' } as CSSProperties}>
            <button type="button" className="h1g-object" tabIndex={-1}
              aria-label={`查看${space.title}`} disabled={focused !== null}
              onPointerEnter={event => { if (event.pointerType === 'mouse') setInspected(index) }}
              onPointerLeave={() => setInspected(null)}
              onClick={event => {
                if (suppressClick.current) { suppressClick.current = false; return }
                if (event.detail !== 0 && Math.abs(index - active) > 0) select(index)
                else openSpace(index)
              }}>
              <img src={space.plate} alt="" decoding="async" loading={focused === index ? 'eager' : 'lazy'} draggable={false} />
              <span className="h1g-object-tag">{space.specimen}</span>
            </button>
          </div>)}
        </div>
      </div>
      {focused === null ? <>
        <div className="h1g-caption">
          <div key={current.id} className="h1g-caption-text" aria-live="polite" aria-atomic="true">
            <span className="h1g-latin" lang="en">{current.english}</span><h3>{current.title}</h3>
          </div>
          <button type="button" ref={returnButton} className="h1g-view" onClick={() => openSpace(active)}>
            查阅空间<ArrowUpRight size={16} aria-hidden="true" /></button>
        </div>
        <nav className="h1g-nav" aria-label="研究空间目录">
          <div className="h1g-counter"><b>{String(active + 1).padStart(2, '0')}</b><i />06</div>
          <div className="h1g-stops">{spaces.map((space, index) =>
            <button type="button" key={space.id} title={space.title} aria-label={`定位${space.title}`}
              aria-current={index === active ? 'step' : undefined}
              onFocus={event => { if (event.currentTarget.matches(':focus-visible')) select(index) }}
              onClick={() => select(index)}>
              <i /><span>{space.title}</span>
            </button>)}</div>
          <div className="h1g-arrows">
            <button type="button" aria-label="上一个研究空间" disabled={active === 0} onClick={() => select(active - 1)}><ArrowLeft size={20} /></button>
            <button type="button" aria-label="下一个研究空间" disabled={active === spaces.length - 1} onClick={() => select(active + 1)}><ArrowRight size={20} /></button>
          </div>
        </nav>
      </> : <dialog className="h1g-detail" ref={panel} aria-labelledby="gallery-detail-title"
        onCancel={event => { event.preventDefault(); closeSpace() }}>
        <button type="button" ref={closeButton} className="h1g-back" onClick={closeSpace}><X size={15} /> 返回总索引</button>
        <span lang="en" className="h1g-latin">{current.english}</span>
        <h3 id="gallery-detail-title">{current.title}</h3>
        <p>{current.description}</p>
        {current.links.length > 0 && <div className="h1g-links">{current.links.map(link =>
          <a key={link.href} href={link.href} onClick={depart}>{link.title}<ArrowUpRight size={18} /></a>)}</div>}
        <p className="h1g-planned"><strong>待开发</strong>{current.planned.join('、')}</p>
      </dialog>}
    </div>
  </section>
}
