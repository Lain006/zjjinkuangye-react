import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link, useLocation, useNavigationType, useSearchParams } from 'react-router-dom'
import { useApi, withQuery, type Analytics } from './api'
import { LoadingBlock, StateBlock } from './components'
import { filterKeys, filterLabels, filterValue, readFilters } from './filters'
import CategoryDistribution from './CategoryDistribution'
import ExpeditionShell from './atlas/ExpeditionShell'
import './atlas/survey/survey.css'

export default function AnalyticsPage() {
  const [query, setQuery] = useSearchParams()
  const { key, state } = useLocation()
  const navigation = useNavigationType()
  const [openWithInk] = useState(() => !state?.returnToVeins && (navigation !== 'POP' || key === 'default'))
  const params = readFilters(query)
  const analytics = useApi<Analytics>(withQuery('/analytics', params))
  const data = analytics.status === 'ready' ? analytics.data : undefined
  const [previous, setPrevious] = useState<Analytics>()
  if (data && previous !== data) setPrevious(data)
  const pending = analytics.status === 'loading'
  const themes = data ?? (pending ? previous : undefined)
  const selection = query.get('vein')
  function libraryHref(filters: URLSearchParams) {
    const target = new URLSearchParams(filters)
    const origin = new URLSearchParams(query)
    if (!origin.has('vein')) {
      const selected = params.get('topic') ?? themes?.topics.find(item => item.count > 0)?.label
      if (selected) origin.set('vein', selected)
    }
    target.set('veinReturn', withQuery('/analytics', origin))
    return withQuery('/documents', target)
  }

  function clearFilters() {
    const next = new URLSearchParams()
    if (selection) next.set('vein', selection)
    setQuery(next, { preventScrollReset: true })
  }

  function selectVein(label: string) {
    if (label === selection) return
    const next = new URLSearchParams(query)
    next.set('vein', label)
    setQuery(next, { replace: true, preventScrollReset: true })
  }

  return <ExpeditionShell surface="survey" position="第三站 / 数据分析">
    <div className="survey-page">
      <header className="survey-header">
        <h1 id="survey-title">证据矿脉剖面</h1>
        <div className="survey-scope">
          {params.size > 0 && <div className="survey-filters" aria-label="文献范围">
            {filterKeys.map(filter => {
              const value = params.get(filter)
              return value ? <span key={filter}>{filterLabels[filter]} · {filterValue(filter, value)}</span> : null
            })}
            <button className="survey-clear" type="button" onClick={clearFilters}>清除筛选</button>
          </div>}
          <div className="survey-scope-result">
            {data && <strong className="analytics-total" role="status">{data.total.toLocaleString('zh-CN')} 条文献</strong>}
            <Link data-carry-link="" className="survey-text-link"
              to={libraryHref(params)}>查看范围内文献 <ArrowRight size={15} aria-hidden /></Link>
          </div>
        </div>
      </header>
      <div className="survey-panel" aria-busy={pending || undefined}>
        {themes ? <CategoryDistribution items={themes.topics} total={themes.total} params={params}
          pending={pending} selected={selection} onChoose={selectVein} openWithInk={openWithInk} libraryHref={libraryHref} />
          : analytics.status === 'error' ? <StateBlock title="暂时无法读取数据分析" detail={analytics.message}
            retry={analytics.code === 400 ? undefined : analytics.retry} />
          : <LoadingBlock label="正在汇总文献" />}
      </div>
    </div>
  </ExpeditionShell>
}
