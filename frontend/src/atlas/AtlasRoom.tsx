import { Component, lazy, Suspense, useRef, useState, type ReactNode } from 'react'
import { BookOpen, Lightbulb, RotateCcw } from 'lucide-react'
import { topicOptions } from '../../../backend/src/topics'
import type { Tally } from '../api'
import { useStageMotion } from '../stageMotion'
import { numerals, volumes } from './edition'
import './atlas.css'

const Scene = lazy(() => import('./RoomScene'))

class SceneBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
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

export function AtlasVolumes({ active, tallies, onPick, onHover }: {
  active: string | null; tallies?: Tally[]; onPick: (topic: string) => void; onHover?: (topic: string | null) => void
}) {
  return <nav className="atlas-volumes" aria-label="一级主题分册">
    {topicOptions.map((topic, i) => <button type="button" key={topic} data-volume={i}
      aria-pressed={topic === active} style={{ '--volume-dye': volumes[i].dye } as React.CSSProperties}
      onFocus={event => { if (event.currentTarget.matches(':focus-visible')) onHover?.(topic) }} onBlur={() => onHover?.(null)}
      onPointerEnter={event => { if (event.pointerType !== 'touch') onHover?.(topic) }} onPointerLeave={() => onHover?.(null)}
      onClick={() => onPick(topic)}>
      <span className="atlas-volume-num" aria-hidden>{numerals[i]}</span>
      <strong>{topic}</strong>
      {tallies && <span className="atlas-volume-count">{tallies.find(tally => tally.label === topic)?.count ?? 0} 条</span>}
    </button>)}
  </nav>
}

export default function AtlasRoom({ active, tallies, total, children, pick, close, hover, setHover, sourceNote, allowCanvas, onReady, ready }: {
  active: string | null; tallies?: Tally[]; total?: number; children: ReactNode
  pick: (topic: string) => void; close: () => void; hover: string | null; setHover: (topic: string | null) => void
  sourceNote: ReactNode; allowCanvas: boolean; ready: boolean; onReady: (topic: string | null) => void
}) {
  const [night, setNight] = useState(false)
  const leaf = useRef<HTMLDivElement>(null)
  const [projectedTopic, setProjectedTopic] = useState<string | null>(null)
  const motion = useStageMotion()
  const focus = active ?? hover
  const i = topicOptions.findIndex(topic => topic === focus)
  const count = tallies && focus ? tallies.find(tally => tally.label === focus)?.count ?? 0 : undefined
  const fallback = <div className="atlas-no-webgl" data-scene-unavailable=""><strong>可从分册索引取书</strong><span>当前图形环境无法显示三维收藏室。</span></div>
  const lamp = () => setNight(value => !value)

  return <section className="atlas-room" aria-label="文献图鉴收藏室" data-active={active ? 'true' : 'false'}>
    <div className="atlas-scene" data-hover={hover !== null && !active} onPointerLeave={() => setHover(null)}>
      {allowCanvas ? <SceneBoundary fallback={fallback}>
        <Suspense fallback={<div className="atlas-no-webgl">正在照亮收藏室</div>}>
          <Scene topics={topicOptions} active={active} hover={hover} still={motion !== 'running'}
            onPick={pick} onHover={setHover} onReady={topic => { setProjectedTopic(topic); onReady(topic) }} night={night} onLamp={lamp}
            onLeaf={(x, y, width, height) => {
              const style = leaf.current?.style
              if (!style) return
              style.setProperty('--leaf-x', `${x}%`)
              style.setProperty('--leaf-y', `${y}%`)
              style.setProperty('--leaf-w', `${width}%`)
              style.setProperty('--leaf-h', `${height}%`)
            }} />
        </Suspense>
      </SceneBoundary> : fallback}
      <div className="atlas-scene-edge" aria-hidden />
    </div>
    <div className="atlas-room-inscription" data-reading={Boolean(active)}>
      <div className="atlas-room-platen" aria-hidden><span /><i /><span /></div>
      <p className="atlas-room-subtitle">The Archive Room</p>
      <h1 aria-label="文献图鉴收藏室，合规文献库">文献图鉴<br className="atlas-title-break" />收藏室</h1>
      {!active && <aside className="atlas-label" aria-label="馆藏读签">
        {focus ? <><p className="atlas-label-overline">图鉴 {numerals[i]}</p><h2>{focus}</h2>
          <p>{count === undefined ? '正在读取馆藏' : `馆藏 ${count} 条文献`}{sourceNote}</p></> :
          <p>{total === undefined ? '' : `${topicOptions.length} 册 · ${total} 条文献`}<span>从书架取册，或选择下方分册。</span></p>}
      </aside>}
    </div>
    {!active && <button type="button" className="atlas-lamp" onClick={lamp} aria-pressed={night}><Lightbulb size={17} aria-hidden /> 台灯</button>}
    {active && <div ref={leaf} className="atlas-desk-panel" role="region" aria-label="图鉴阅读台" data-leaf-ready={!allowCanvas || (ready && projectedTopic === active)}>
      <div className="atlas-desk-bar">
        <span><BookOpen size={17} aria-hidden />{active}</span>
        <button type="button" className="atlas-action" onClick={close}>合书归架 <RotateCcw size={15} aria-hidden /></button>
      </div>
      {children}
    </div>}
    <AtlasVolumes active={active} tallies={tallies} onPick={pick} onHover={setHover} />
  </section>
}
