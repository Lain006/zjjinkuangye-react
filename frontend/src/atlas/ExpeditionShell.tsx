import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { BookOpen, Compass, ListFilter, Pause, Play, X } from 'lucide-react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { toggleStageMotion, useStageMotion } from '../stageMotion'
import '@fontsource-variable/newsreader'
import './expedition.css'

export type ExpeditionSurface = 'room' | 'research' | 'record' | 'map'

export function ExpeditionModes({ explore, change }: { explore: boolean; change: (value: boolean) => void }) {
  return <div className="expedition-modes" role="group" aria-label="文献浏览模式">
    <button type="button" aria-pressed={explore} onClick={() => change(true)}><Compass size={17} aria-hidden /><span>沉浸勘探</span></button>
    <button type="button" aria-pressed={!explore} onClick={() => change(false)}><ListFilter size={17} aria-hidden /><span>高效研究</span></button>
  </div>
}

const locations = [
  { to: '/', name: '首页', description: '紫金矿业跨境合规证据工作台' },
  { to: '/documents', name: '文献库', description: '合规文献、目录与公开出处' },
  { to: '/map', name: '风险地图', description: '地景踏勘与跨境合规证据' },
  { to: '/analytics', name: '数据分析', description: '主题、时间和地区的证据分布' },
  { to: '/admin', name: '采集管理', description: '资料入库与核验' },
]

export default function ExpeditionShell({ surface, position, modes, tools, mapTo = '/map', children }: {
  surface: ExpeditionSurface
  position: string
  modes?: ReactNode
  tools?: ReactNode
  mapTo?: string
  children: ReactNode
}) {
  const motion = useStageMotion()
  const location = useLocation()
  const navigate = useNavigate()
  const stage = useRef<HTMLDivElement>(null)
  const departure = useRef<Animation>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const [indexOpen, setIndexOpen] = useState(false)
  useEffect(() => {
    const panel = dialog.current
    if (!indexOpen || !panel) return
    panel.showModal()
    return () => { if (panel.open) panel.close() }
  }, [indexOpen])

  useEffect(() => {
    document.documentElement.dataset.motion = motion === 'running' ? 'running' : 'paused'
  }, [motion])
  useEffect(() => () => departure.current?.cancel(), [])

  function depart(event: MouseEvent<HTMLAnchorElement>, to: string) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    setIndexOpen(false)
    if (to === location.pathname || to === location.pathname + location.search) return
    departure.current?.cancel()
    const go = () => navigate(to, { state: { expeditionFrom: location.pathname } })
    if (!stage.current || motion !== 'running') { go(); return }
    const exit = stage.current.animate([{ opacity: 1 }, { opacity: .12 }], {
      duration: 190, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards',
    })
    departure.current = exit
    void exit.finished.then(() => { if (departure.current === exit) go() }, () => undefined)
  }

  const dock = (tools || modes) && <div className="expedition-dock">{tools}{modes}</div>
  const motionLabel = motion === 'reduced' ? '已减少动效' : motion === 'paused' ? '播放全站动效' : '暂停全站动效'
  return <div className="expedition-shell" data-surface={surface} data-motion={motion}>
    <div className="expedition-frame" aria-hidden>
      <i /><i /><i /><i />
    </div>
    <div className="expedition-inscription">
      <Link className="expedition-brand" to="/documents">
        <span className="expedition-seal"><Compass aria-hidden size={24} strokeWidth={1.1} /></span>
        <span><strong>Expedition Atlas</strong><small>紫金矿业 · 地质勘探图鉴</small></span>
      </Link>
      <span className="expedition-location" aria-label="当前位置">{position}</span>
    </div>
    <div className="expedition-controls">
      <button className="expedition-motion" type="button" aria-label={motionLabel} title={motionLabel}
        disabled={motion === 'reduced'} onClick={toggleStageMotion}>
        {motion === 'running' ? <Pause size={17} aria-hidden /> : <Play size={17} aria-hidden />}
      </button>
      <button ref={toggle} className="expedition-route-trigger" type="button" aria-haspopup="dialog" aria-expanded={indexOpen} onClick={() => setIndexOpen(true)}>
        <BookOpen size={18} aria-hidden /><span>图鉴总索引</span>
      </button>
    </div>
    <dialog className="expedition-route-index" ref={dialog} aria-labelledby="expedition-index-title" onCancel={event => { event.preventDefault(); setIndexOpen(false) }}
      onClose={() => { if (!dialog.current?.open) toggle.current?.focus() }}>
      <div className="expedition-route-title">
        <h2 id="expedition-index-title">图鉴总索引</h2>
        <button type="button" aria-label="关闭图鉴总索引" onClick={() => setIndexOpen(false)}><X size={20} aria-hidden /></button>
      </div>
      <nav aria-label="主导航">
        {locations.map(({ to, name, description }) => <NavLink key={to} end={to === '/'} to={to === '/map' ? mapTo : to}
          onClick={event => depart(event, to === '/map' ? mapTo : to)}>
          <strong>{name}</strong><span>{description}</span>
        </NavLink>)}
      </nav>
    </dialog>
    {surface === 'research' && dock}
    <div ref={stage} className="expedition-surface" data-expedition-surface={surface} key={surface}>{children}</div>
    {surface !== 'research' && dock}
  </div>
}
