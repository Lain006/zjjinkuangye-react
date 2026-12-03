import { Component, lazy, Suspense, useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react'
import { BookOpen, RotateCcw, Stamp } from 'lucide-react'
import { topicOptions } from '../../../backend/src/topics'
import { type Analytics, useApi, withQuery } from '../api'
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

function BookReadout({ topic, scope, children }: { topic: string; scope: string; children: ReactNode }) {
  const tallies = useApi<Analytics>(withQuery('/analytics', new URLSearchParams(scope)))
  const count = tallies.status === 'ready' ? tallies.data.topics.find(tally => tally.label === topic)?.count ?? 0 : undefined
  return <aside className="atlas-object-tip" aria-label="馆藏读签">
    <strong>图鉴 {numerals[topicOptions.findIndex(item => item === topic)]} · {topic}</strong>
    {count !== undefined && <span>馆藏 {count} 条文献</span>}
    {children}
  </aside>
}

export default function AtlasRoom({ active, catalogue, direct, unsealOnArrival, onCatalogue, tallyScope, children, pick, close, hover, setHover, sourceNote, onReady, ready, record, notes, folioPage, scope, from, to, onYear, region, regions, onRegion, returnLink }: {
  active: string | null; catalogue: boolean; direct: boolean; unsealOnArrival: boolean; onCatalogue: () => void; tallyScope: string; children: ReactNode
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
  const register = useRoom(s => s.register)
  const [spinRequest, setSpin] = useState(0)
  const [released, setReleased] = useState<string | null>(record ? active : null)
  const reading = Boolean(active || catalogue)
  const openTrigger = useRef<HTMLButtonElement>(null)
  const hadSelection = useRef<string | null>(null)
  const unsealed = Boolean(active && (released === active || record || unsealOnArrival))
  const spin = () => setSpin(value => value + 1)
  const unlock = () => setReleased(active)
  const pickVolume = (topic: string) => {
    if (active !== topic) setReleased(null)
    pick(topic)
  }
  const shelve = () => { setReleased(null); close() }
  useEffect(() => {
    if (active && active !== hadSelection.current && !unsealed && allowCanvas) {
      openTrigger.current?.focus({ preventScroll: true })
    }
    hadSelection.current = active
  }, [active, allowCanvas, unsealed])
  const openRegister = useEffectEvent(onCatalogue)
  useEffect(() => {
    if (!register) return
    openRegister()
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
  const keyboardTrigger = useRef<HTMLElement>(null)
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
  const fallback = <div className="atlas-no-webgl" data-scene-unavailable=""><span>当前图形环境无法显示三维收藏室。</span></div>
  const lamp = () => useRoom.getState().toggleEvening()

  return <section ref={room} className="atlas-room" aria-label="文献图鉴收藏室" data-active={reading} data-catalogue={catalogue} data-direct={direct}>
    {!direct && <div className="atlas-scene" data-hover={hover !== null && !active} onPointerLeave={() => setHover(null)}>
      {allowCanvas && webgl ? <SceneBoundary fallback={fallback} onFailure={() => setSceneFailed(true)}>
        <Suspense fallback={<div className="atlas-no-webgl">正在照亮收藏室</div>}>
          <Scene topics={topicOptions} active={active} hover={hover} still={motion !== 'running'}
            onPick={pickVolume} onHover={setHover} onReady={topic => { setProjectedTopic(topic); if (room.current) room.current.dataset.pageTurning = 'false'; onReady(topic) }} night={night} unsealed={unsealed} onUnseal={unlock} spinRequest={spinRequest} onSpin={spin} region={region} regions={regions} onRegion={onRegion} onMap={() => setInspectWall(true)} record={record}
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
    <h1 className="atlas-room-heading">文献图鉴收藏室</h1>
    {!reading && focus && <BookReadout topic={focus} scope={tallyScope}>{sourceNote}</BookReadout>}
    {!reading && !focus && tip && <aside className="atlas-object-tip"><strong>{tip.title}</strong>{tip.hint && <span>{tip.hint}</span>}</aside>}
    {!reading && <details className="atlas-keyboard-objects">
      <summary ref={keyboardTrigger}>收藏室物件操作</summary>
      <button ref={wallTrigger} type="button" onClick={() => setInspectWall(true)}>墙面地质图</button>
      <button type="button" onClick={spin}>转动地球仪</button>
      {(['instruments', 'writing'] as const).map(kind => <button key={kind} type="button" onClick={() => {
        const state = useRoom.getState()
        state.setDrawer(state.drawer === kind ? null : kind)
      }}>{kind === 'instruments' ? '仪器抽屉' : '笔墨抽屉'}</button>)}
      <button type="button" onClick={lamp} aria-pressed={night}>台灯</button>
    </details>}
    <WallMapInspection open={inspectWall} close={() => { setInspectWall(false); requestAnimationFrame(() => (wallTrigger.current?.closest('details')?.open ? wallTrigger.current : keyboardTrigger.current)?.focus({ preventScroll: true })) }} />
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
    {!reading && <AtlasChronology onCatalogue={onCatalogue} scope={scope} focus={focus} from={from} to={to} onYear={onYear} onHover={setHover} onPick={pickVolume} />}
  </section>
}
