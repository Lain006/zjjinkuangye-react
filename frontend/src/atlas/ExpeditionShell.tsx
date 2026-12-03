import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { BookOpen, Compass, Pause, Play, X } from 'lucide-react'
import { Link, NavLink, useLocation, useNavigate, useNavigationType } from 'react-router-dom'
import { toggleStageMotion, useStageMotion } from '../stageMotion'
import { journalSpaces } from '../expeditionJournal/spaces'
import '@fontsource-variable/newsreader'
import './expedition.css'

export type ExpeditionSurface = 'room' | 'record' | 'map' | 'survey' | 'research'

const descriptions = {
  library: '文献库、主题目录与原始出处',
  map: '风险地图、地区文献与矿区踏勘',
  veins: '主题数据分析与发布馆藏下钻',
  evidence: '研究词、共同文献与证据透镜',
  archive: '采集管理、来源核验与发布',
}

export default function ExpeditionShell({ surface, position, tools, mapTo = '/map', children }: {
  surface: ExpeditionSurface
  position: string
  tools?: ReactNode
  mapTo?: string
  children: ReactNode
}) {
  const motion = useStageMotion()
  const location = useLocation()
  const navigate = useNavigate()
  const navigation = useNavigationType()
  const resume = Boolean(location.state?.archiveReturn) || (navigation === 'POP' && location.key !== 'default')
  const stage = useRef<HTMLDivElement>(null)
  const departure = useRef<Animation>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const [opened, setIndexOpen] = useState(false)
  const about = new URLSearchParams(location.search).get('about') === '1'
  const indexOpen = opened || about
  function closeIndex() {
    setIndexOpen(false)
    if (about) {
      const params = new URLSearchParams(location.search)
      params.delete('about')
      navigate({pathname: location.pathname, search: params.toString()}, {replace:true, preventScrollReset:true})
    }
  }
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
    if (to === location.pathname + location.search) { closeIndex(); return }
    departure.current?.cancel()
    const go = () => navigate(to, { state: { expeditionFrom: location.pathname } })
    if (!stage.current || motion !== 'running') { go(); return }
    const exit = stage.current.animate([{ opacity: 1 }, { opacity: .12 }], {
      duration: 190, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards',
    })
    departure.current = exit
    void exit.finished.then(() => { if (departure.current === exit) go() }, () => undefined)
  }

  const dock = tools && <div className="expedition-dock">{tools}</div>
  const motionLabel = motion === 'reduced' ? '已减少动效' : motion === 'paused' ? '播放全站动效' : '暂停全站动效'
  return <div className="expedition-shell" data-surface={surface} data-motion={motion} data-resume={resume}>
    <div className="expedition-frame" aria-hidden>
      <i /><i /><i /><i />
    </div>
    {surface !== 'room' && <div className="expedition-inscription">
      <Link className="expedition-brand" to="/">
        <span className="expedition-seal"><Compass aria-hidden size={24} strokeWidth={1.1} /></span>
        <span><strong>Expedition Atlas</strong><small>紫金矿业 · 地质勘探图鉴</small></span>
      </Link>
      <span className="expedition-location" aria-label="当前位置">{position}</span>
    </div>}
    <div className="expedition-controls">
      <button className="expedition-motion" type="button" aria-label={motionLabel} title={motionLabel}
        disabled={motion === 'reduced'} onClick={toggleStageMotion}>
        {motion === 'running' ? <Pause size={17} aria-hidden /> : <Play size={17} aria-hidden />}
      </button>
      <button ref={toggle} className="expedition-route-trigger" type="button" aria-haspopup="dialog" aria-expanded={indexOpen} onClick={() => setIndexOpen(true)}>
        <BookOpen size={18} aria-hidden /><span>图鉴总索引</span>
      </button>
    </div>
    <dialog className="expedition-route-index" ref={dialog} aria-labelledby="expedition-index-title" onCancel={event => { event.preventDefault(); closeIndex() }}
      onClose={() => { if (!dialog.current?.open) toggle.current?.focus() }}>
      <div className="expedition-route-title">
        <h2 id="expedition-index-title">图鉴总索引</h2>
        <button type="button" aria-label="关闭图鉴总索引" onClick={closeIndex}><X size={20} aria-hidden /></button>
      </div>
      <nav aria-label="主导航">
        {journalSpaces.map(space => {
          const to = space.id === 'map' ? mapTo : space.destination.href
          return <NavLink key={space.id} to={to} onClick={event => depart(event, to)}>
            <strong>{space.numeral} · {space.title}</strong><span>{descriptions[space.id]}</span>
          </NavLink>
        })}
      </nav>
      <details className="expedition-preface" open={about}>
        <summary>图鉴序言 · 项目介绍</summary>
        <p>本课程项目整理紫金矿业跨境经营涉及的政策和公开资料。文献按主题编目，读者可以核对来源机构、发布日期、摘录与原文位置。历史课程风险标签仅供课堂分析。</p>
        <p>管理员在编目室核验来源后发布。授权针对具体版本，证据透镜只向模型提交获准使用的材料。React 通过 Node.js 接口读取 PostgreSQL 馆藏。</p>
        <Link to="/" onClick={event=>depart(event,'/')}>返回手记首页</Link>
      </details>
    </dialog>
    <div ref={stage} className="expedition-surface" data-expedition-surface={surface} key={surface}>{children}</div>
    {dock}
  </div>
}
