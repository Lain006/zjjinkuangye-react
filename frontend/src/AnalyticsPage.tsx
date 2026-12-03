import { useId, useState, type ReactNode } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link, useLocation, useNavigationType, useSearchParams } from 'react-router-dom'
import { useApi, withQuery, type Analytics } from './api'
import { LoadingBlock, StateBlock } from './components'
import { filterKeys, filterLabels, filterValue, readFilters } from './filters'
import CategoryDistribution from './CategoryDistribution'
import { MonthTimeline } from './EvidenceCharts'
import RegionGlobe from './RegionGlobe'
import ExpeditionShell from './atlas/ExpeditionShell'
import './analytics.css'
import './paper-exhibits.css'
import './atlas/survey/survey.css'

const exhibits = [
  { view: 'topics', numeral: 'I', label: '证据矿脉剖面' },
  { view: 'time', numeral: 'II', label: '文献年代测量仪' },
  { view: 'regions', numeral: 'III', label: '全球证据测绘仪' },
] as const

type View = typeof exhibits[number]['view']

function exhibitIndex(id: string, view: View, onChange: (view: View) => void) {
  return <div className="survey-index" role="tablist" aria-label="研究图版">
    {exhibits.map(({ view: tab, numeral, label }, index) => (
      <button key={tab} type="button" role="tab" id={id + '-tab-' + tab}
        aria-selected={view === tab} aria-controls={id + '-panel-' + tab}
        tabIndex={view === tab ? 0 : -1} onClick={() => { if (view !== tab) onChange(tab) }}
        onKeyDown={event => {
          const offset = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
          const next = event.key === 'Home' ? 0 : event.key === 'End' ? exhibits.length - 1
            : offset ? (index + offset + exhibits.length) % exhibits.length : null
          if (next === null) return
          event.preventDefault()
          document.getElementById(id + '-tab-' + exhibits[next].view)?.focus()
        }}><span aria-hidden="true">{numeral}</span><strong>{label}</strong></button>
    ))}
  </div>
}

function Exhibits({ data, previous, params, view, status, pending, selection, openWithInk, onChoose, onChange }: {
  data?: Analytics
  previous?: Analytics
  params: URLSearchParams
  view: View
  status?: ReactNode
  pending: boolean
  selection: string | null
  openWithInk: boolean
  onChoose: (label: string) => void
  onChange: (view: View) => void
}) {
  const id = useId()
  const [visited, setVisited] = useState<ReadonlySet<View>>(() => new Set([view]))
  if (!visited.has(view)) setVisited(new Set([...visited, view]))
  const themes = data ?? (pending ? previous : undefined)

  return <div className="survey-exhibits">
    {exhibits.map(({ view: tab }) => {
      const visible = tab === view
      return <div key={tab} className="survey-panel" role="tabpanel" id={id + '-panel-' + tab}
        aria-labelledby={id + '-tab-' + tab} hidden={!visible} tabIndex={0}
        aria-busy={visible && pending || undefined}>
        {tab === 'topics' && visited.has(tab) && themes &&
          <CategoryDistribution items={themes.topics} total={themes.total} params={params} visible={visible}
            pending={pending} selected={selection} onChoose={onChoose} openWithInk={openWithInk} />}
        {tab !== 'topics' && visited.has(tab) && data && data.total > 0 && (
          <section className="analytics-page survey-legacy" key={params.toString()}>
            <p className="survey-legacy-note">现有展品可操作 · 图版待精修</p>
            {tab === 'time'
              ? <MonthTimeline items={data.months} total={data.total} params={params} visible={visible} />
              : <RegionGlobe items={data.regions} params={params} visible={visible} />}
          </section>
        )}
        {visible && (tab === 'topics' ? !themes : !data || data.total === 0) && status}
      </div>
    })}
    {exhibitIndex(id, view, onChange)}
  </div>
}

export default function AnalyticsPage() {
  const [query, setQuery] = useSearchParams()
  const { key } = useLocation()
  const navigation = useNavigationType()
  const [openWithInk] = useState(() => navigation !== 'POP' || key === 'default')
  const params = readFilters(query)
  const view = exhibits.find(exhibit => exhibit.view === query.get('view'))?.view ?? 'topics'
  const analytics = useApi<Analytics>(withQuery('/analytics', params))
  const data = analytics.status === 'ready' ? analytics.data : undefined
  const [previous, setPrevious] = useState<Analytics>()
  if (data && previous !== data) setPrevious(data)
  const pending = analytics.status === 'loading'
  const status = pending ? <LoadingBlock label="正在汇总文献" />
    : analytics.status === 'error' ? <StateBlock title="暂时无法读取数据分析" detail={analytics.message}
      retry={analytics.code === 400 ? undefined : analytics.retry} />
      : <StateBlock title="当前范围暂无数据" detail={params.size ? '清除当前筛选后，可查看全馆分布。' : '发布文献后，可在这里查看分析。'} />
  const selection = query.get('vein')

  function openExhibit(nextView: View, keepFilters = true) {
    const next = keepFilters ? new URLSearchParams(params) : new URLSearchParams()
    if (nextView !== 'topics') next.set('view', nextView)
    if (selection) next.set('vein', selection)
    setQuery(next, { preventScrollReset: true })
    if (keepFilters) window.scrollTo({ top: 0, behavior: 'instant' })
  }

  function selectVein(label: string) {
    if (label === selection) return
    const next = new URLSearchParams(query)
    next.set('vein', label)
    setQuery(next, { replace: true, preventScrollReset: true })
  }

  return <ExpeditionShell surface="survey" position="第四站 / 数据分析">
    <div className="survey-page" data-exhibit={view}>
      <header className="survey-header">
        <hgroup>
          <h1>地质测绘与证据观测</h1>
          <p lang="en">The Survey Observatory</p>
        </hgroup>
        <div className="survey-scope">
          <div className="survey-filters" aria-label="文献范围">
            {params.size > 0 ? filterKeys.map(filter => {
              const value = params.get(filter)
              return value ? <span key={filter}>{filterLabels[filter]} · {filterValue(filter, value)}</span> : null
            }) : <span>全部已发布文献</span>}
            {params.size > 0 && <button className="survey-clear" type="button" onClick={() => openExhibit(view, false)}>清除筛选</button>}
          </div>
          <div className="survey-scope-result">
            {data && <strong className="analytics-total" role="status">{data.total.toLocaleString('zh-CN')} 条文献</strong>}
            <Link data-carry-link="" className="survey-text-link"
              to={params.size ? withQuery('/documents', params) : '/documents?catalog=1'}>查看范围内文献 <ArrowRight size={15} aria-hidden /></Link>
          </div>
        </div>
      </header>
      <Exhibits data={data} previous={previous} params={params} view={view} status={status} pending={pending}
        selection={selection} openWithInk={openWithInk} onChoose={selectVein} onChange={openExhibit} />
    </div>
  </ExpeditionShell>
}
