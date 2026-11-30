import { useId, useState, type ReactNode } from 'react'
import { ArrowRight, Layers3, MapPin, Orbit } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { useApi, withQuery, type Analytics } from './api'
import { LoadingBlock, StateBlock } from './components'
import { filterKeys, filterLabels, filterValue, readFilters } from './filters'
import CategoryDistribution from './CategoryDistribution'
import { MonthTimeline } from './EvidenceCharts'
import RegionGlobe from './RegionGlobe'
import './analytics.css'

const exhibits = [
  { view: 'topics', label: '主题', caption: '岩芯编录', icon: Layers3 },
  { view: 'time', label: '时间', caption: '地层剖面', icon: Orbit },
  { view: 'regions', label: '地区', caption: '全球测绘', icon: MapPin },
] as const

type View = typeof exhibits[number]['view']

function viewQuery(filters: URLSearchParams, view: View) {
  const query = new URLSearchParams(filters)
  if (view !== 'topics') query.set('view', view)
  return query
}

function ExhibitContent({ view, visible, data, params }: {
  view: View; visible: boolean; data: Analytics; params: URLSearchParams
}) {
  if (view === 'topics') return <CategoryDistribution items={data.topics} params={params} total={data.total} visible={visible} />
  if (view === 'time') return <MonthTimeline items={data.months} total={data.total} params={params} visible={visible} />
  return <RegionGlobe items={data.regions} params={params} visible={visible} />
}

function Exhibits({ data, params, view, onChange, status }: {
  data?: Analytics; params: URLSearchParams; view: View; onChange: (view: View) => void; status?: ReactNode
}) {
  const id = useId()
  const [visited, setVisited] = useState<ReadonlySet<View>>(() => new Set([view]))
  if (!visited.has(view)) setVisited(new Set([...visited, view]))

  return (
    <div className="exhibits">
      <div className="exhibit-tabs" role="tablist" aria-label="分析展品">
        {exhibits.map(({ view: tab, label, caption, icon: Icon }, position) => (
          <button key={tab} type="button" role="tab" id={id + '-tab-' + tab} className="exhibit-tab"
            aria-selected={view === tab} aria-controls={id + '-panel-' + tab}
            tabIndex={view === tab ? 0 : -1} onClick={() => { if (view !== tab) onChange(tab) }}
            onKeyDown={event => {
              const advance = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
              const next = event.key === 'Home' ? 0 : event.key === 'End' ? exhibits.length - 1
                : advance ? (position + advance + exhibits.length) % exhibits.length : null
              if (next === null) return
              event.preventDefault()
              onChange(exhibits[next].view)
              document.getElementById(id + '-tab-' + exhibits[next].view)?.focus()
            }}>
            <Icon size={15} aria-hidden />
            <span className="exhibit-tab-label">{label}</span>
            <span className="exhibit-tab-caption">{caption}</span>
          </button>
        ))}
      </div>
      {exhibits.map(({ view: tab }) => (
        <div key={tab} className="exhibit-panel" role="tabpanel" id={id + '-panel-' + tab}
          aria-labelledby={id + '-tab-' + tab} hidden={tab !== view} tabIndex={0}>
          {data && visited.has(tab) && <ExhibitContent view={tab} visible={tab === view} data={data} params={params} />}
          {!data && tab === view && status}
        </div>
      ))}
    </div>
  )
}

export default function AnalyticsPage() {
  const [query, setQuery] = useSearchParams()
  const params = readFilters(query)
  const view = exhibits.find(exhibit => exhibit.view === query.get('view'))?.view ?? 'topics'
  const analytics = useApi<Analytics>(withQuery('/analytics', params))
  const data = analytics.status === 'ready' && analytics.data.total > 0 ? analytics.data : undefined

  const status = analytics.status === 'loading' ? <LoadingBlock label="正在汇总文献" />
    : analytics.status === 'error' ? <StateBlock title="暂时无法读取数据分析" detail={analytics.message} retry={analytics.code === 400 ? undefined : analytics.retry} />
      : <StateBlock title="当前范围暂无数据" detail={params.size ? '清除当前筛选后，可以查看文献库整体分布。' : '发布文献后，这里会显示对应的分析。'} />

  return (
    <div className="analytics-page">
      <div className="container route-space analytics-inner">
        <header className="analysis-header">
          <div className="analysis-title">
            <p className="kicker">数据分析 · 当前文献范围</p>
            <h1>文献数据分析</h1>
          </div>
          <div className="analysis-scope">
            <div className="analysis-scope-content">
              {params.size > 0 ? filterKeys.map(key => {
                const value = params.get(key)
                return value ? <span className="chip" key={key}>{filterLabels[key]} · {filterValue(key, value)}</span> : null
              }) : <span className="analysis-scope-all">全部已发布文献</span>}
              {params.size > 0 && <button className="inline-button" type="button" onClick={() => setQuery(viewQuery(new URLSearchParams(), view))}>清除筛选</button>}
            </div>
            <div className="analysis-total">
              {analytics.status === 'ready' && <p><strong className="readout">{analytics.data.total.toLocaleString('zh-CN')}</strong><span>条文献</span></p>}
              <Link className="text-link" to={withQuery('/documents', params)}>查看范围内文献 <ArrowRight size={15} aria-hidden /></Link>
            </div>
          </div>
        </header>
        <Exhibits key={params.toString()} data={data} params={params} view={view} status={status}
          onChange={next => setQuery(viewQuery(params, next))} />
      </div>
    </div>
  )
}