import { Component, lazy, Suspense, useState, type ReactNode } from 'react'
import { BookOpen, Grid2X2, LibraryBig, Lightbulb, RotateCcw } from 'lucide-react'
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

export function AtlasMode({ explore, change }: { explore: boolean; change: (explore: boolean) => void }) {
  return <div className="atlas-mode" role="group" aria-label="文献浏览模式">
    <button type="button" aria-pressed={explore} onClick={() => change(true)}><LibraryBig size={16} aria-hidden /> 沉浸勘探</button>
    <button type="button" aria-pressed={!explore} onClick={() => change(false)}><Grid2X2 size={16} aria-hidden /> 高效研究</button>
  </div>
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

export default function AtlasRoom({ active, tallies, total, children, pick, close, hover, setHover, sourceNote, allowCanvas, onReady }: {
  active: string | null; tallies?: Tally[]; total?: number; children: ReactNode
  pick: (topic: string) => void; close: () => void; hover: string | null; setHover: (topic: string | null) => void
  sourceNote: ReactNode; allowCanvas: boolean; onReady: (topic: string | null) => void
}) {
  const [night, setNight] = useState(false)
  const motion = useStageMotion()
  const focus = active ?? hover
  const i = topicOptions.findIndex(topic => topic === focus)
  const count = tallies && focus ? tallies.find(tally => tally.label === focus)?.count ?? 0 : undefined
  const fallback = <div className="atlas-no-webgl"><strong>可从分册索引取书</strong><span>当前图形环境无法显示三维收藏室。</span></div>
  const lamp = () => setNight(value => !value)

  return <section className="atlas-room" aria-label="文献图鉴收藏室" data-active={active ? 'true' : 'false'}>
    <div className="atlas-scene" data-hover={hover !== null && !active} onPointerLeave={() => setHover(null)}>
      {allowCanvas ? <SceneBoundary fallback={fallback}>
        <Suspense fallback={<div className="atlas-no-webgl">正在照亮收藏室</div>}>
          <Scene topics={topicOptions} active={active} hover={hover} still={motion !== 'running'}
            onPick={pick} onHover={setHover} onReady={onReady} night={night} onLamp={lamp} />
        </Suspense>
      </SceneBoundary> : fallback}
      <div className="atlas-scene-edge" aria-hidden />
      {!active && <button type="button" className="atlas-lamp" onClick={lamp} aria-pressed={night}><Lightbulb size={16} aria-hidden /> 台灯</button>}
      {!active && <aside className="atlas-label" aria-label="馆藏读签">
        <p className="atlas-label-overline">{i >= 0 ? `图鉴 ${numerals[i]}` : 'GEOLOGICAL EXPEDITION ATLAS'}</p>
        <h2>{focus ?? '文献图鉴收藏室'}</h2>
        <p>{focus ? <>{count === undefined ? '正在读取馆藏' : `馆藏 ${count} 条文献`}{sourceNote}</> :
          <>{total === undefined ? '' : `${topicOptions.length} 册 · ${total} 条文献`}<span>从书架取册，或选择下方的分册索引。</span></>}</p>
      </aside>}
    </div>
    {active && <div className="atlas-desk-panel" role="region" aria-label="图鉴阅读台">
      <div className="atlas-desk-bar">
        <span><BookOpen size={17} aria-hidden />{active}</span>
        <button type="button" className="atlas-action" onClick={close}>合书归架 <RotateCcw size={15} aria-hidden /></button>
      </div>
      {children}
    </div>}
    <AtlasVolumes active={active} tallies={tallies} onPick={pick} onHover={setHover} />
  </section>
}
