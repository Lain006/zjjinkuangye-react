import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { BookOpen, Globe2, Lightbulb, Map, RotateCcw, Stamp } from 'lucide-react'
import { topicOptions } from '../../../backend/src/topics'
import type { Tally } from '../api'
import { useStageMotion } from '../stageMotion'
import { numerals } from './edition'
import AtlasChronology from './AtlasChronology'
import { useRoom } from './chronoscape/roomState'
import WallMapInspection from './WallMapInspection'
import './atlas.css'
import './room-refinement.css'

const Scene = lazy(() => import('./RoomScene'))

class SceneBoundary extends Component<{ children: ReactNode; fallback: ReactNode; onFailure: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { this.props.onFailure() }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}

export function supportsWebGL() {
  try {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('webgl2')
    context?.getExtension('WEBGL_lose_context')?.loseContext()
    return Boolean(context)
  } catch { return false }
}

export default function AtlasRoom({ active, catalogue, direct, unsealOnArrival, onCatalogue, tallies, total, children, pick, close, hover, setHover, sourceNote, onReady, ready, record, notes, folioPage, scope, from, to, onYear, region, regions, onRegion, returnLink }: {
  active: string | null; catalogue: boolean; direct: boolean; unsealOnArrival: boolean; onCatalogue: () => void; tallies?: Tally[]; total?: number; children: ReactNode
  pick: (topic: string) => void; close: () => void; hover: string | null; setHover: (topic: string | null) => void
  sourceNote: ReactNode; notes: ReactNode; record: string | null; folioPage: number; scope: string; from: string; to: string; onYear: (year: string) => void
  region: string; regions: readonly string[]; onRegion: (region: string) => void
  ready: boolean; onReady: (topic: string | null) => void; returnLink: ReactNode
}) {
  const [sceneFailed, setSceneFailed] = useState(false)
  const [webgl, setWebgl] = useState<boolean>()
  useEffect(() => {
    if (!direct && webgl === undefined) setWebgl(supportsWebGL())
  }, [direct, webgl])
  const allowCanvas = !direct && !sceneFailed && webgl !== false
  const night = useRoom(s => s.evening)
  const tip = useRoom(s => s.tip)
  const drawer = useRoom(s => s.drawer)
  const register = useRoom(s => s.register)
  const [zone, setZone] = useState(0)
  const [spinRequest, setSpin] = useState(0)
  const [released, setReleased] = useState<string | null>(record ? active : null)
  const reading = Boolean(active || catalogue)
  const catalogueTrigger = useRef<HTMLButtonElement>(null)
  const openTrigger = useRef<HTMLButtonElement>(null)
  const hadSelection = useRef<string | null>(null)
  const unsealed = Boolean(active && (released === active || record || unsealOnArrival))
  const spin = () => setSpin(value => value + 1)
  const unlock = () => setReleased(active)
  const pickVolume = (topic: string) => {
    if (active !== topic) setReleased(null)
    setZone(0)
    pick(topic)
  }
  const shelve = () => { setReleased(null); close() }
  useEffect(() => {
    if (active && active !== hadSelection.current && !unsealed && allowCanvas) {
      openTrigger.current?.focus({ preventScroll: true })
    }
    hadSelection.current = active
  }, [active, allowCanvas, unsealed])
  useEffect(() => {
    if (!register) return
    catalogueTrigger.current?.click()
    useRoom.getState().setRegister(false)
  }, [register])
  useEffect(() => () => {
    const scene = useRoom.getState()
    scene.setTip(null)
    scene.setDrawer(null)
    document.body.style.cursor = ''
  }, [])
  const leaf = useRef<HTMLDivElement>(null)
  const closePage = useRef<HTMLButtonElement>(null)
  const leftPage = useRef<HTMLElement>(null)
  const room = useRef<HTMLElement>(null)
  useEffect(() => {
    if (catalogue && !record && document.activeElement === document.body) closePage.current?.focus({ preventScroll: true })
  }, [catalogue, record])
  const wallTrigger = useRef<HTMLButtonElement>(null)
  const [inspectWall, setInspectWall] = useState(false)

  const [projectedTopic, setProjectedTopic] = useState<string | null>(null)
  const motion = useStageMotion()
  const projected = Boolean(active && allowCanvas && ready && projectedTopic === active)
  const showPaper = catalogue || !allowCanvas || projected || (motion === 'reduced' && unsealed)
  useEffect(() => {
    const element = room.current
    if (!allowCanvas || !element) return
    const lost = () => setSceneFailed(true)
    element.addEventListener('webglcontextlost', lost, true)
    // If an opened book never produces a usable projection, hand off to the paper reader.
    const fallback = unsealed && !projected ? window.setTimeout(lost, 10000) : undefined
    return () => {
      element.removeEventListener('webglcontextlost', lost, true)
      window.clearTimeout(fallback)
    }
  }, [allowCanvas, projected, unsealed, active])
  useEffect(() => {
    if (showPaper && active && !record && allowCanvas && !openTrigger.current) {
      const target = document.activeElement
      if (target === document.body || target?.closest('.atlas-seal-actions')) closePage.current?.focus({ preventScroll: true })
    }
  }, [showPaper, active, record, allowCanvas])
  const folioNumber = (side: 'left' | 'right') =>
    String(folioPage * 2 - Number(side === 'left')).padStart(2, '0')
  const focus = active ?? hover
  const i = topicOptions.findIndex(topic => topic === focus)
  const count = tallies && focus ? tallies.find(tally => tally.label === focus)?.count ?? 0 : undefined
  const fallback = <div className="atlas-no-webgl" data-scene-unavailable=""><span>当前图形环境无法显示三维收藏室。</span></div>
  const lamp = () => useRoom.getState().toggleEvening()

  return <section ref={room} className="atlas-room" aria-label="文献图鉴收藏室" data-active={reading} data-catalogue={catalogue} data-direct={direct}>
    {!direct && <div className="atlas-scene" data-hover={hover !== null && !active} onPointerLeave={() => setHover(null)}>
      {allowCanvas && webgl ? <SceneBoundary fallback={fallback} onFailure={() => setSceneFailed(true)}>
        <Suspense fallback={<div className="atlas-no-webgl">正在照亮收藏室</div>}>
          <Scene topics={topicOptions} active={active} hover={hover} still={motion !== 'running'}
            onPick={pickVolume} onHover={setHover} onReady={topic => { setProjectedTopic(topic); if (room.current) room.current.dataset.pageTurning = 'false'; onReady(topic) }} night={night} zone={zone} unsealed={unsealed} onUnseal={unlock} spinRequest={spinRequest} onSpin={spin} region={region} regions={regions} onRegion={onRegion} onMap={() => setInspectWall(true)} record={record}
            onTurn={turning => { if (room.current) room.current.dataset.pageTurning = String(turning) }}
            onLeaf={(side, x, y, width, height) => {
              const style = leaf.current?.style
              if (!style) return
              style.setProperty(`--${side}-x`, `${x}%`)
              style.setProperty(`--${side}-y`, `${y}%`)
              style.setProperty(`--${side}-w`, `${width}%`)
              style.setProperty(`--${side}-h`, `${height}%`)
            }} />
        </Suspense>
      </SceneBoundary> : (webgl === false || sceneFailed) && fallback}
      <div className="atlas-scene-edge" aria-hidden />
    </div>}
    <div className="atlas-room-inscription" data-reading={reading}>
      <div className="atlas-room-platen" aria-hidden><span /><i /><span /></div>
      <p className="atlas-room-subtitle">The Archive Room</p>
      <h1 aria-label="文献图鉴收藏室，合规文献库">文献图鉴收藏室</h1>
      {!reading && <aside className="atlas-label" aria-label="馆藏读签">
        {focus ? <><p className="atlas-label-overline">图鉴 {numerals[i]}</p><h2>{focus}</h2>
          <p>{count === undefined ? '正在读取馆藏' : `馆藏 ${count} 条文献`}{sourceNote}</p></> :
          <p>{total === undefined ? '' : `${topicOptions.length} 册 · ${total} 条文献`}<span>从书架取册，或打开馆藏目录。</span></p>}
      </aside>}
    </div>
    {!reading && tip && <aside className="atlas-object-tip"><strong>{tip.title}</strong>{tip.hint && <span>{tip.hint}</span>}</aside>}
    {!reading && <div className="atlas-object-controls">
      <button ref={catalogueTrigger} type="button" className="atlas-object-action atlas-catalogue-trigger" onClick={onCatalogue}><BookOpen size={17} aria-hidden /> 馆藏目录</button>
      <div className="atlas-room-zones" role="group" aria-label="收藏室视角">
        {[[-4, '测绘台'], [0, '藏书柜'], [4.3, '书桌']].map(([offset, label]) =>
          <button key={offset} type="button" className="atlas-object-action" aria-pressed={zone === offset}
            onClick={() => setZone(Number(offset))}>{label}</button>)}
      </div>
      <button ref={wallTrigger} type="button" className="atlas-object-action" onClick={()=>setInspectWall(true)}><Map size={16} aria-hidden /> 墙面地质图</button>
      <button type="button" className="atlas-object-action" onClick={spin}><Globe2 size={16} aria-hidden /> 转动地球仪</button>
      <button type="button" className="atlas-object-action" aria-pressed={drawer === 'instruments'}
        onClick={() => useRoom.getState().setDrawer(drawer === 'instruments' ? null : 'instruments')}>仪器抽屉</button>
      <button type="button" className="atlas-object-action" aria-pressed={drawer === 'writing'}
        onClick={() => useRoom.getState().setDrawer(drawer === 'writing' ? null : 'writing')}>笔墨抽屉</button>
      <button type="button" className="atlas-object-action" onClick={lamp} aria-pressed={night}><Lightbulb size={17} aria-hidden /> 台灯</button>
    </div>}
    <WallMapInspection open={inspectWall} close={() => { setInspectWall(false); requestAnimationFrame(() => wallTrigger.current?.focus()) }} />
    {active && allowCanvas && !showPaper && <div className="atlas-seal-actions" data-unsealing={unsealed}>
      <span>{active}</span>
      {!unsealed && <button ref={openTrigger} type="button" className="atlas-action" onClick={unlock}>
        <Stamp size={17} aria-hidden /> 解开绸带与蜡封
      </button>}
      <button type="button" className="atlas-action" onClick={shelve}>取消取册</button>
    </div>}
    {reading && <div ref={leaf} className="atlas-spread" data-leaf-ready={showPaper} data-projected={projected}>
      {!catalogue && <aside ref={leftPage} tabIndex={-1} className="atlas-left-panel" aria-label="图鉴左页">
        {notes}
        <p className="atlas-folio-number" aria-hidden>{folioNumber('left')}</p>
      </aside>}
      <div className="atlas-desk-panel" role="region" aria-label="图鉴阅读台" data-leaf-ready={showPaper}>
        <div className="atlas-desk-bar">
          <span><BookOpen size={17} aria-hidden />{active ?? '全馆目录'}</span>
          {!catalogue && <button type="button" className="atlas-action atlas-note-jump" onClick={() => {
            leftPage.current?.focus({ preventScroll: true })
            leftPage.current?.scrollIntoView({ block: 'start', behavior: 'instant' })
          }}>手记</button>}
          <button ref={closePage} type="button" className="atlas-action" onClick={shelve}>{catalogue ? '收起目录' : '合书归架'} <RotateCcw size={15} aria-hidden /></button>
        </div>
        {returnLink}
        {children}
        <p className="atlas-folio-number atlas-folio-number--right" aria-hidden>{folioNumber('right')}</p>
      </div>
    </div>}
    {!reading && <AtlasChronology scope={scope} focus={focus} from={from} to={to} onYear={onYear} onHover={setHover} onPick={pickVolume} />}
  </section>
}
