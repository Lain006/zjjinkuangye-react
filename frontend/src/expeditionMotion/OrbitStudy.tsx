import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react'
import { ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight, Pause, Play, X } from 'lucide-react'
import { stageMotionState, useStageMotion, toggleStageMotion } from '../stageMotion'
import libraryPlate from '../expeditionHome/gallery/plates/library.webp'
import mapPlate from '../expeditionHome/gallery/plates/map.webp'
import instrumentPlate from '../expeditionHome/gallery/plates/instruments.webp'
import archivePlate from '../expeditionHome/gallery/plates/archive.webp'
import { OrbitEngine, type OrbitSnapshot } from './orbit'
import { bindOrbitInput } from './input'
import './study.css'

const specimens = [
  { id: 'library', title: '图鉴收藏室', object: '矿物图鉴 · 对开本', image: libraryPlate,
    w: 534, h: 386, action: '进入文献收藏室', route: '/documents?mode=explore' },
  { id: 'map', title: '全球勘探图', object: '设色舆图 · 折页', image: mapPlate,
    w: 522, h: 362, action: '展开风险地图', route: '/map' },
  { id: 'instruments', title: '测绘仪器台', object: '黄铜经纬仪 · 三脚架', image: instrumentPlate,
    w: 290, h: 500, action: '打开数据分析', route: '/analytics' },
  { id: 'archive', title: '档案编目室', object: '木质卡柜 · 编目签', image: archivePlate,
    w: 386, h: 466, action: '打开后台管理', route: '/admin' },
] as const

function locationIndex() {
  const id = new URL(location.href).searchParams.get('object')
  return specimens.findIndex(specimen => specimen.id === id)
}

type HistoryPose = { pose?: OrbitSnapshot; origin?: OrbitSnapshot; fromOverview?: boolean }
function storedPose(): HistoryPose {
  return history.state?.orbitStudy ?? {}
}
function saveHere(value: HistoryPose) {
  history.replaceState({ ...history.state, orbitStudy: value }, '')
}

export default function OrbitStudy() {
  const viewport = useRef<HTMLDivElement>(null)
  const world = useRef<HTMLDivElement>(null)
  const lens = useRef<HTMLDivElement>(null)
  const engine = useRef<OrbitEngine | null>(null)
  const specimenButtons = useRef<(HTMLButtonElement | null)[]>([])
  const inspectLink = useRef<HTMLAnchorElement>(null)
  const departure = useRef<Animation | null>(null)
  const handoffSequence = useRef(0)
  const restoreIndex = useRef<number | null>(null)
  const [snapshot, setSnapshot] = useState<OrbitSnapshot | null>(null)
  const [entering, setEntering] = useState(false)
  const motion = useStageMotion()
  const focused = snapshot?.focused ?? null
  const active = snapshot?.active ?? 0
  const item = specimens[focused ?? active]

  const cancelHandoff = useCallback(() => {
    handoffSequence.current++
    departure.current?.cancel()
    departure.current = null
    setEntering(false)
  }, [])

  useLayoutEffect(() => {
    if (!viewport.current || !world.current) return
    let lastFocus: number | null = null
    let restoring = false
    const orbit = new OrbitEngine(viewport.current, world.current, next => {
      setSnapshot(next)
      if (!restoring && lastFocus !== null && next.focused === null && locationIndex() >= 0) {
        // A drag or wheel can take over a moving lens before its focus animation completes.
        cancelHandoff()
        const url = new URL(location.href)
        url.searchParams.delete('object')
        history.replaceState({ ...history.state, orbitStudy: { pose: next } }, '', url)
      }
      lastFocus = next.focused
    })
    engine.current = orbit
    const unbind = bindOrbitInput(viewport.current, orbit)
    const restorePage = () => {
      cancelHandoff()
      const { pose } = storedPose()
      const index = locationIndex()
      restoring = true
      if (pose && Number.isFinite(pose.position)) orbit.restore(pose)
      if (index >= 0 && orbit.snapshot().focused !== index) void orbit.focus(index)
      if (index === -1 && orbit.snapshot().focused !== null) void orbit.focus(null)
      restoring = false
    }
    const onHistory = () => {
      const previous = orbit.snapshot().focused
      if (locationIndex() < 0 && previous !== null) {
        cancelHandoff()
        // The return trip uses the same orbit from its current, possibly interrupted pose.
        const { pose } = storedPose()
        void orbit.focus(null, pose?.position).then(completed => {
          if (!completed || engine.current !== orbit) return
          if (pose) orbit.restore(pose)
          if (restoreIndex.current !== null) {
            specimenButtons.current[restoreIndex.current]?.focus({ preventScroll: true })
            restoreIndex.current = null
          }
        })
      } else restorePage()
    }
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) restorePage()
    }
    const pageKeys = (event: KeyboardEvent) => {
      if (event.target !== document.body && event.target !== document.documentElement) return
      if (event.ctrlKey || event.altKey || event.shiftKey || event.metaKey || event.defaultPrevented) return
      switch (event.key) {
        case 'Home': orbit.select(0); break
        case 'End': orbit.select(specimens.length - 1); break
        case 'ArrowLeft': case 'ArrowUp': orbit.step(-1); break
        case 'ArrowRight': case 'ArrowDown': orbit.step(1); break
        default: return
      }
      event.preventDefault()
    }
    orbit.setReduced(stageMotionState() === 'reduced')
    orbit.setPaused(stageMotionState() === 'paused')
    restorePage()
    setSnapshot(orbit.snapshot())
    window.addEventListener('popstate', onHistory)
    window.addEventListener('pageshow', onPageShow)
    window.addEventListener('keydown', pageKeys)
    return () => {
      window.removeEventListener('popstate', onHistory)
      window.removeEventListener('pageshow', onPageShow)
      window.removeEventListener('keydown', pageKeys)
      unbind()
      orbit.dispose()
      engine.current = null
      departure.current?.cancel()
    }
  }, [cancelHandoff])

  useLayoutEffect(() => {
    engine.current?.setReduced(motion === 'reduced')
    engine.current?.setPaused(motion === 'paused')
    const animation = departure.current
    if (animation && animation.playState !== 'finished') {
      if (motion === 'paused') {
        const time = animation.currentTime
        animation.pause()
        if (time !== null) animation.currentTime = time
      }
      else if (motion === 'reduced') animation.finish()
      else animation.play()
    }
  }, [motion])

  const closeFocus = useCallback(() => {
    const orbit = engine.current
    if (!orbit) return
    cancelHandoff()
    const selected = orbit.snapshot().focused
    if (selected === null) return
    restoreIndex.current = selected
    if (storedPose().fromOverview) {
      history.back()
    } else {
      const url = new URL(location.href)
      url.searchParams.delete('object')
      history.replaceState({ ...history.state, orbitStudy: {} }, '', url)
      void orbit.focus(null).then(done => {
        if (done) specimenButtons.current[selected]?.focus({ preventScroll:true })
      })
    }
  }, [cancelHandoff])

  useEffect(() => {
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && engine.current?.snapshot().focused != null) {
        event.preventDefault()
        closeFocus()
      }
    }
    window.addEventListener('keydown', escape, true)
    return () => window.removeEventListener('keydown', escape, true)
  }, [closeFocus])

  function inspect(index: number) {
    const orbit = engine.current
    if (!orbit) return
    if (orbit.snapshot().focused === index) { inspectLink.current?.click(); return }
    cancelHandoff()
    const origin = orbit.snapshot()
    saveHere({ pose: origin })
    const url = new URL(location.href)
    url.searchParams.set('object', specimens[index].id)
    history.pushState({ orbitStudy: { origin, fromOverview: true } }, '', url)
    void orbit.focus(index).then(completed => {
      if (completed && engine.current === orbit && orbit.snapshot().focused === index) {
        saveHere({ ...storedPose(), pose: orbit.snapshot() })
      }
    })
  }

  async function enter(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    const orbit = engine.current
    const selected = orbit?.snapshot().focused
    if (!orbit || selected == null || !lens.current || !viewport.current) return
    event.preventDefault()
    if (entering) return
    const destination = event.currentTarget.href
    const sequence = ++handoffSequence.current
    setEntering(true)
    const arrived = await orbit.focus(selected)
    if (sequence !== handoffSequence.current) return
    if (!arrived) { setEntering(false); return }
    const returnPose = orbit.snapshot()
    saveHere({ ...storedPose(), pose: returnPose })
    if (stageMotionState() === 'running') {
      const stage = viewport.current.getBoundingClientRect()
      const target = specimenButtons.current[selected]?.querySelector('img')?.getBoundingClientRect()
      const css = getComputedStyle(viewport.current)
      const [originX, originY] = css.perspectiveOrigin.split(' ').map(Number.parseFloat)
      const perspective = Number.parseFloat(css.perspective) || 100
      const z = perspective * .39
      // Translate along the selected object's ray; its centre stays put as the lens advances.
      const offsetX = target ? (originX - (target.left - stage.left + target.width / 2)) * z / perspective : 0
      const offsetY = target ? (originY - (target.top - stage.top + target.height / 2)) * z / perspective : 0
      const animation = lens.current.animate([
        { transform: 'translate3d(0,0,0)' },
        { transform: `translate3d(${offsetX}px,${offsetY}px,${z}px)` },
      ], { duration: 860, easing: 'cubic-bezier(.28,.04,.62,1)', fill: 'forwards' })
      departure.current = animation
      try { await animation.finished } catch { return }
    }
    if (sequence === handoffSequence.current) window.location.assign(destination)
  }

  const automatic = Boolean(snapshot?.autoplay) && focused === null
  return <main className="orbit-study" data-entering={entering} data-focused={focused !== null} data-motion={motion}
    data-dragging={snapshot?.dragging ?? false} data-orbit-mode={automatic ? 'automatic' : 'manual'}>
    <header className="orbit-study-head">
      <div className="orbit-study-name"><span>地质勘探图鉴</span><h1>空间运动校样</h1></div>
      <div className="orbit-controls">
        {focused === null ? <button type="button" className="orbit-play" data-orbit-control="autoplay"
          aria-label={automatic ? '切换到手动巡览' : '开启自动巡览'} aria-pressed={automatic}
          disabled={motion === 'reduced'} onClick={() => engine.current?.setAutoplay(!automatic)}>
          {automatic ? '自动巡览' : '手动巡览'}
        </button> : <button type="button" className="orbit-play" data-orbit-control="close" onClick={closeFocus}>
          <X aria-hidden="true" size={16} />退出聚焦</button>}
        <button type="button" className="orbit-play" onClick={toggleStageMotion}
          disabled={motion === 'reduced'} data-orbit-control="playback">
          {motion === 'running' ? <Pause aria-hidden="true" size={15} /> : <Play aria-hidden="true" size={15} />}
          {motion === 'reduced' ? '已减弱动效' : motion === 'paused' ? '继续动效' : '暂停动效'}
        </button>
      </div>
    </header>
    <div ref={viewport} className="orbit-viewport" data-orbit-viewport role="region" aria-label="空间巡览，方向键切换物件" tabIndex={0}>
      <div className="orbit-lens" ref={lens} data-orbit-lens>
        <div className="orbit-world" ref={world} data-orbit-world>
          {specimens.map((specimen, index) => <div data-orbit-item={specimen.id} className="orbit-pose" key={specimen.id}
            data-front={index === active} data-selected={index === focused}>
            <button type="button" className="orbit-object" ref={node => { specimenButtons.current[index] = node }}
              aria-label={index === focused ? specimen.action : `聚焦${specimen.title}`} aria-expanded={index === focused}
              disabled={focused !== null && index !== focused}
              tabIndex={focused === null || focused === index ? 0 : -1}
              onFocus={event => {
                if (focused === null && event.currentTarget.matches(':focus-visible') && restoreIndex.current === null) {
                  engine.current?.select(index)
                }
              }}
              onClick={() => inspect(index)}>
              <span className="orbit-specimen" data-orbit-art>
                <img alt="" width={specimen.w} height={specimen.h} src={specimen.image} draggable="false" />
                <span className="orbit-title"><b>{specimen.title}</b><small>{specimen.object}</small></span>
              </span>
            </button>
          </div>)}
        </div>
      </div>
    </div>
    <footer className="orbit-study-foot" data-orbit-control="navigation">
      {focused === null ? <>
        <p className="orbit-instructions"><ArrowDownRight size={17} aria-hidden="true" />
          <span className="orbit-wide-hint">滚动或拖动巡览，点选物件聚焦</span>
          <span className="orbit-touch-hint">滑动巡览，轻触物件聚焦</span></p>
        <nav aria-label="逐件巡览" className="orbit-step">
          <button type="button" data-orbit-control="previous" aria-label="上一件" disabled={active <= 0}
            onClick={() => engine.current?.step(-1)}><ArrowLeft size={20} aria-hidden="true" /></button>
          <span aria-label={`第 ${active + 1} 件，共 ${specimens.length} 件`}>{String(active + 1).padStart(2,'0')}<i>/</i>04</span>
          <button type="button" data-orbit-control="next" aria-label="下一件" disabled={active >= specimens.length - 1}
            onClick={() => engine.current?.step(1)}><ArrowRight size={20} aria-hidden="true" /></button>
        </nav>
      </> : <>
        <p className="orbit-instructions" role="status">{entering ? '正在进入' : '正在近看'} · {item.object}</p>
        <a href={item.route} className="orbit-enter" ref={inspectLink} onClick={enter} data-orbit-control="enter">
          {item.action} <ArrowUpRight size={18} aria-hidden="true" /></a>
      </>}
    </footer>
  </main>
}
