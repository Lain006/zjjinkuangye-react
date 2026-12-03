import { useEffect, useRef, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link, useLocation, useNavigationType, useSearchParams } from 'react-router-dom'
import { useApi, withQuery, type Analytics } from './api'
import { LoadingBlock, StateBlock } from './components'
import { changeFilter, filterKeys, filterLabels, filterValue, readFilters } from './filters'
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
  const courseRequested = query.get('course') === '1'
  const courseLedger = useRef<HTMLDetailsElement>(null)
  const courseReady = courseRequested && Boolean(data)
  useEffect(() => {
    if (courseReady) courseLedger.current?.scrollIntoView({block:'start',behavior:'instant'})
  }, [courseReady])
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

  return <ExpeditionShell surface="survey" position="第三站 / 证据矿脉图">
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
      {data && <details className="survey-course" ref={courseLedger} open={courseRequested}>
        <summary>课堂编目 · 原类别与业务环节</summary>
        <div>
          <section><h2>原类别</h2>
            {data.categories.length ? <ul>{data.categories.map(item=><li key={item.label}>
              <Link to={libraryHref(changeFilter(params,'category',item.label))}>{item.label}</Link>
              <span>{item.count} 条 · {Math.round(100 * item.count / data.total)}%</span>
            </li>)}</ul> : <p>当前范围没有已发布文献。</p>}
          </section>
          <section><h2>业务环节</h2>
            {data.businessStages ? <ul>{data.businessStages.map(item=><li key={item.label}>{item.label}<span>{item.count} 条</span></li>)}
              <li>未编目<span>{data.total-data.businessStages.reduce((sum,item)=>sum+item.count,0)} 条</span></li></ul>
              : <p>当前服务版本未提供环节统计。</p>}
          </section>
        </div>
      </details>}
    </div>
  </ExpeditionShell>
}
