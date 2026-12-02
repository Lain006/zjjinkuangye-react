import { lastPage, PageControls, PageJump } from './Pagination'
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, lazy, Suspense, type FormEvent } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { ArrowLeft, ArrowRight, ArrowUpRight, FileText, Filter, Search, X } from 'lucide-react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { displayDate, publicSource, useApi, withQuery, type Analytics, type ComplianceDocument, type DocumentList } from './api'
import { LoadingBlock, StateBlock } from './components'
import { changeFilter, facetOptions, filterKeys, filterLabels, filterValue, readFilters, type Facets } from './filters'
import AtlasRoom, { AtlasVolumes, supportsWebGL } from './atlas/AtlasRoom'
import ExpeditionShell, { ExpeditionModes } from './atlas/ExpeditionShell'
import { atlasReturn, mapForLibrary } from './atlas/mining/navigation'
import { topicOptions } from '../../backend/src/topics'

import FolioPlate from './atlas/FolioPlate'
import './atlas/research.css'

const Foldout = lazy(() => import('./atlas/Foldout'))
const mapVolume = topicOptions[2]

const facetList = [
  ['region', 'regions'],
  ['topic', 'topics'],
  ['sourceType', 'sourceTypes'],
] as const

function DocumentFilters({ params, facets, onApply }: { params: URLSearchParams; facets?: Facets; onApply: (params: URLSearchParams) => void }) {
  const [validation, setValidation] = useState('')

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const from = String(fields.get('dateFrom') ?? '')
    const to = String(fields.get('dateTo') ?? '')
    if (from && to && from > to) {
      setValidation('起始日期应早于或等于结束日期。')
      return
    }

    const next = new URLSearchParams()
    for (const key of ['q', 'category']) {
      const value = params.get(key)
      if (value) next.set(key, value)
    }
    for (const key of filterKeys.slice(1)) {
      const value = String(fields.get(key) ?? '').trim()
      if (value) next.set(key, value)
    }
    setValidation('')
    onApply(next)
  }

  return (
    <form className="filters-form" onSubmit={apply}>
      {facetList.map(([key, field]) => {
        const selection = params.get(key) ?? ''
        return (
          <label className="field-label" data-applied={selection ? 'true' : undefined} key={key}>
            <span>{filterLabels[key]}</span>
            <select className="field-control" name={key} defaultValue={selection}>
              <option value="">全部</option>
              {facetOptions(facets?.[field], selection).map(({ label, count }) => (
                <option value={label} key={label}>{label}{count > 0 ? ` (${count})` : ''}</option>
              ))}
            </select>
          </label>
        )
      })}
      <fieldset className="date-fields">
        <legend>发布日期</legend>
        <label className="field-label"><span>起始</span><input name="dateFrom" type="date" className="field-control" defaultValue={params.get('dateFrom') ?? ''} /></label>
        <label className="field-label"><span>结束</span><input name="dateTo" type="date" className="field-control" defaultValue={params.get('dateTo') ?? ''} /></label>
      </fieldset>
      {validation && <p className="field-error" role="alert">{validation}</p>}
      <button className="button button--primary" type="submit">应用筛选 <ArrowRight size={16} aria-hidden /></button>
    </form>
  )
}

function FilterSheet({ params, facets, onApply }: { params: URLSearchParams; facets?: Facets; onApply: (params: URLSearchParams) => void }) {
  const [open, setOpen] = useState(false)
  const filterCount = Array.from(params.keys()).filter((key) => key !== 'q').length

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button type="button" className="button button--outline filter-trigger">
          <Filter size={17} aria-hidden /> 筛选{filterCount > 0 && <span className="filter-count">{filterCount}</span>}
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="expedition-filter-overlay" />
        <Dialog.Content className="expedition-filter-sheet">
          <div className="dialog-heading">
            <Dialog.Title>筛选文献</Dialog.Title>
            <Dialog.Close asChild><button type="button" className="icon-button" aria-label="关闭筛选"><X size={20} aria-hidden /></button></Dialog.Close>
          </div>
          <Dialog.Description>可以按地区、主题、来源与发布日期缩小范围。</Dialog.Description>
          <DocumentFilters key={params.toString()} params={params} facets={facets} onApply={(next) => {
            onApply(next)
            setOpen(false)
          }} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function ActiveFilters({ params, href }: { params: URLSearchParams; href: (next: URLSearchParams) => string }) {
  if (!params.size) return null

  return (
    <div className="active-filters" aria-label="当前筛选条件">
      {filterKeys.map((key) => {
        const value = params.get(key)
        return value ? (
          <Link className="filter-chip" key={key} to={href(changeFilter(params, key, ''))} aria-label={`清除${filterLabels[key]} ${value}`}>
            <span>{filterLabels[key]} · {filterValue(key, value)}</span><X size={13} aria-hidden />
          </Link>
        ) : null
      })}
      <Link className="text-link clear-filters" to={href(new URLSearchParams())}>清除全部</Link>
    </div>
  )
}

function pageUrl(params: URLSearchParams, page: number) {
  const query = new URLSearchParams(params)
  if (page > 1) query.set('page', String(page))
  return withQuery('/documents', query)
}

function OriginalSource({ doc, compact = false }: { doc: ComplianceDocument; compact?: boolean }) {
  const source = publicSource(doc.sourceUrl)
  return source
    ? <a className={compact ? 'text-link result-original' : 'button button--primary'} href={source} target="_blank" rel="noopener noreferrer">{compact ? '原文' : '打开原始出处'} <ArrowUpRight size={15} aria-hidden /></a>
    : compact ? null : <p className="muted">该记录暂未提供可访问的出处链接。</p>
}

function Preview({ doc, from, detail }: { doc: ComplianceDocument; from: string; detail: (id: string) => string }) {
  return (
    <div className="source-preview">
      <h3>{doc.sourceName || '来源机构未记录'}</h3>
      <dl className="source-facts">
        <div><dt>发布日期</dt><dd>{displayDate(doc.publishDate)}</dd></div>
        <div><dt>采集日期</dt><dd>{displayDate(doc.collectedAt)}</dd></div>
        <div><dt>来源类型</dt><dd>{doc.sourceType || '未记录'}</dd></div>
      </dl>
      <OriginalSource doc={doc} />
      {doc.excerpt && <div className="preview-excerpt"><h4>正文摘录</h4><blockquote>{doc.excerpt}</blockquote></div>}
      <Link className="text-link" state={{ from }} to={detail(doc.id)}>阅读完整记录 <ArrowRight size={16} aria-hidden /></Link>
    </div>
  )
}

function DocumentResults({ data, params, from, selected, setSelected, detail, reset }: {
  data: DocumentList; params: URLSearchParams; from: string; selected: string | null
  setSelected: (id: string) => void; detail: (id: string) => string; reset: string
}) {
  const navigate = useNavigate()
  const active = data.items.find((doc) => doc.id === selected) ?? data.items[0]
  const preview = useRef<HTMLElement>(null)
  const wire = useRef<SVGPathElement>(null)
  const drawing = useRef<Animation | null>(null)
  const frame = useRef(0)

  useEffect(() => {
    const stop = () => {
      cancelAnimationFrame(frame.current)
      drawing.current?.cancel()
    }
    window.addEventListener('scroll', stop, { passive: true })
    window.addEventListener('resize', stop)
    return () => {
      stop()
      window.removeEventListener('scroll', stop)
      window.removeEventListener('resize', stop)
    }
  }, [])

  function selectRecord(id: string, trigger: HTMLButtonElement) {
    const title = trigger.closest('li')?.querySelector('h3 a')
    setSelected(id)
    drawing.current?.cancel()
    cancelAnimationFrame(frame.current)
    if (!title || document.documentElement.dataset.motion === 'paused' || matchMedia('(prefers-reduced-motion: reduce), (max-width: 1090px)').matches) return
    frame.current = requestAnimationFrame(() => {
      const destination = preview.current?.getBoundingClientRect()
      const path = wire.current
      if (!path || !destination?.width) return
      const titleLines = title.getClientRects()
      const lastLine = titleLines.item(titleLines.length - 1)
      if (!lastLine) return

      const x = Math.min(lastLine.right + 3, destination.left - 18)
      const y = lastLine.bottom - 1
      const elbow = destination.left - 12
      const corner = destination.top + 12
      path.setAttribute('d', `M ${x} ${y} H ${elbow - 5} Q ${elbow} ${y} ${elbow} ${y + (corner >= y ? 5 : -5)} V ${corner} H ${destination.left} V ${destination.top} H ${destination.right - 2} V ${destination.top + 30}`)
      drawing.current = path.animate([
        { strokeDashoffset: '1', opacity: 1 },
        { offset: .6, strokeDashoffset: '0', opacity: 1 },
        { strokeDashoffset: '0', opacity: 0 },
      ], { duration: 820, easing: 'cubic-bezier(.24,.70,.34,1)' })
    })
  }

  if (!active) {
    return (
      <div className="empty-results" data-carry-destination>
        <StateBlock title="没有找到文献" detail={params.size ? '试试缩短关键词，或清除筛选条件扩大搜索范围。' : '文献发布后会在这里显示。'}>
          {params.size > 0 && <Link className="button button--outline" to={reset}>清除筛选</Link>}
        </StateBlock>
      </div>
    )
  }

  return (
    <>
      <div className="library-results">
        <div className="results-top" data-carry-destination><h2 id="library-results-heading" tabIndex={-1}>检索结果</h2><span role="status">{data.total.toLocaleString('zh-CN')} 条文献</span>
          <PageJump data={data} label="跳到文献页码" onPage={page => navigate(pageUrl(params, page))} />
        </div>
        <ol className="result-list">
          {data.items.map((doc, index) => (
            <li className={`result-item${doc.id === active.id ? ' result-item--selected' : ''}`} key={doc.id}>
              <span className="research-entry-number" aria-hidden>{String((data.page - 1) * data.pageSize + index + 1).padStart(2, '0')}</span>
              <div className="research-entry">
              <div className="result-title-row">
                <h3><Link state={{ from }} to={detail(doc.id)}>{doc.title}</Link></h3>
                <OriginalSource doc={doc} compact />
                <button type="button" className="inline-button preview-action" aria-controls="document-preview" aria-pressed={doc.id === active.id} onClick={(event) => selectRecord(doc.id, event.currentTarget)}>
                  {doc.id === active.id ? '预览中' : '预览'} <ArrowRight size={15} aria-hidden />
                </button>
              </div>
              <div className="result-source">
                <span>{doc.sourceName || '来源待补充'}</span>
                {doc.publishDate && <time dateTime={doc.publishDate}>{displayDate(doc.publishDate)}</time>}
                <span className="result-classification">{doc.sourceType && <span>{doc.sourceType}</span>}{doc.region && <span>{doc.region}</span>}</span>
              </div>
              {doc.summary && <p>{doc.summary}</p>}
              </div>
            </li>
          ))}
        </ol>
        <PageControls data={data} label="文献分页" href={page => pageUrl(params, page)} />
      </div>
      <aside ref={preview} id="document-preview" className="library-preview panel" aria-label="文献预览">
        <h2 className="preview-heading"><FileText size={17} aria-hidden /> 来源核对</h2>
        <Preview doc={active} from={from} detail={detail} />
      </aside>
      <svg className="archive-source-wire" aria-hidden="true" focusable="false"><path ref={wire} pathLength={1} /></svg>
    </>
  )
}

function ShelfSource({ topic, scope }: { topic: string; scope: URLSearchParams }) {
  const query = new URLSearchParams(scope)
  query.set('topic', topic)
  query.set('pageSize', '1')
  const result = useApi<DocumentList>(withQuery('/documents', query))
  if (result.status !== 'ready') return null
  const source = result.data.items[0]?.sourceName
  return source ? <span>馆藏来源之一 · {source}</span> : null
}

function DeskRecord({ id, back, detail }: { id: string; back: () => void; detail: string }) {
  const record = useApi<ComplianceDocument>(`/documents/${encodeURIComponent(id)}`)
  return <div className="atlas-desk-body">
    <button type="button" className="atlas-action" onClick={back}><ArrowLeft size={16} aria-hidden /> 返回目录</button>
    {record.status === 'loading' && <LoadingBlock />}
    {record.status === 'error' && <StateBlock title="暂时无法读取详情" detail={record.message} retry={record.retry} />}
    {record.status === 'ready' && <><DocumentDetail doc={record.data} inline /><Link className="text-link atlas-map-original" to={detail}>打开独立文献页 <ArrowUpRight size={15} aria-hidden /></Link></>}
  </div>
}

export function LibraryPage() {
  const [query, setQuery] = useSearchParams()
  const location = useLocation()
  const [hover, setHover] = useState<string | null>(null)
  const focusTarget = useRef<{ selector: string; reading?: boolean } | null>(null)
  const [settled, setSettled] = useState<string | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const searchButton = useRef<HTMLButtonElement>(null)
  const [allowCanvas] = useState(supportsWebGL)
  const params = readFilters(query)
  const explore = query.get('mode') === 'explore' || (!query.has('mode') && !params.size && !query.has('page'))
  const selectedTopic = topicOptions.find(topic => topic === params.get('topic')) ?? null
  const active = explore ? selectedTopic : null
  const record = query.get('record')
  const searchInput = useRef<HTMLInputElement>(null)
  const submittedSearch = params.get('q') ?? ''
  const apiQuery = new URLSearchParams(params)
  apiQuery.set('pageSize', '8')
  const page = query.get('page')
  if (page && /^[1-9]\d{0,5}$/.test(page)) apiQuery.set('page', page)
  const documents = useApi<DocumentList>(withQuery('/documents', apiQuery))
  const results = documents.status === 'ready' ? documents.data : null
  const finalPage = results ? lastPage(results) : 1
  const outOfBounds = Boolean(results && results.page > finalPage)
  const facets = results?.facets
  const lastLoadedPage = useRef<number | undefined>(undefined)
  const visiblePage = outOfBounds ? undefined : results?.page
  const scope = new URLSearchParams(params)
  scope.delete('topic')
  const chronologyScope = new URLSearchParams(scope)
  chronologyScope.delete('dateFrom')
  chronologyScope.delete('dateTo')
  const analytics = useApi<Analytics>(withQuery('/analytics', scope))
  const tallies = analytics.status === 'ready' ? analytics.data.topics : undefined

  useEffect(() => {
    if (!visiblePage) return
    if (lastLoadedPage.current !== undefined && lastLoadedPage.current !== visiblePage) {
      document.getElementById('library-results-heading')?.focus({ preventScroll: true })
    }
    lastLoadedPage.current = visiblePage
  }, [visiblePage])

  useEffect(() => {
    if (searchInput.current) searchInput.current.value = submittedSearch
    if (searchOpen) searchInput.current?.focus()
  }, [submittedSearch, searchOpen])

  useEffect(() => {
    if (!outOfBounds) return
    const corrected = new URLSearchParams(query)
    if (finalPage === 1) corrected.delete('page')
    else corrected.set('page', String(finalPage))
    setQuery(corrected, { replace: true })
  }, [finalPage, outOfBounds, query, setQuery])

  function intended(next: URLSearchParams) {
    const updated = new URLSearchParams(next)
    const mapReturn = atlasReturn(query)
    if (mapReturn) updated.set('mapReturn', mapReturn)
    if (query.has('mode') || explore) updated.set('mode', explore ? 'explore' : 'research')
    return updated
  }
  function apply(next: URLSearchParams, forResearch = false) {
    const updated = intended(next)
    if (forResearch && explore && !topicOptions.some(topic => topic === next.get('topic'))) updated.set('mode', 'research')
    setQuery(updated, { preventScrollReset: true })
  }
  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = String(new FormData(event.currentTarget).get('q') ?? '')
    setSearchOpen(false)
    apply(changeFilter(params, 'q', value), true)
  }
  function pick(topic: string) {
    if (selectedTopic === topic) return
    setHover(null)
    setSettled(null)
    const next = intended(changeFilter(params, 'topic', topic))
    next.set('mode', explore ? 'explore' : 'research')
    setQuery(next, { preventScrollReset: true })
  }
  function close() {
    if (!active) return
    const index = topicOptions.indexOf(active)
    setHover(null)
    setSettled(null)
    focusTarget.current = { selector: `.atlas-room [data-volume="${index}"]` }
    apply(changeFilter(params, 'topic', ''))
  }

  function changeMode(nextExplore: boolean) {
    if (explore === nextExplore) return
    const next = new URLSearchParams(query)
    next.set('mode', nextExplore ? 'explore' : 'research')
    setQuery(next, { preventScrollReset: true })
  }
  function selectRecord(id: string | null, focusReader = false) {
    const next = new URLSearchParams(query)
    if (id) next.set('record', id)
    else next.delete('record')
    if (focusReader) {
      const previous = record ? `[data-atlas-record="${CSS.escape(record)}"]` : '.atlas-index button'
      focusTarget.current = { selector: id ? '.atlas-desk-body .atlas-action' : previous, reading: Boolean(id) }
    }
    setQuery(next, { preventScrollReset: true })
  }

  useLayoutEffect(() => {
    const target = focusTarget.current
    if (!target) return
    const node = document.querySelector<HTMLButtonElement>(target.selector)
    if (!node) return
    if (target.reading) {
      const desk = document.querySelector('.atlas-desk-panel')
      if (desk) desk.scrollTop = 0
      const spread = document.querySelector('.atlas-spread')
      if (spread) spread.scrollTop = 0
    }
    node.focus({ preventScroll: true })
    if (target.reading !== undefined) node.scrollIntoView({ block: 'nearest', behavior: 'instant' })
    focusTarget.current = null
  }, [active, record, visiblePage])

  function detail(id: string) {
    const next = new URLSearchParams(query)
    next.set('record', id)
    next.set('mode', explore ? 'explore' : 'research')
    return withQuery(`/documents/${encodeURIComponent(id)}`, next)
  }

  const reset = withQuery('/documents', intended(new URLSearchParams()))
  const loadState = <>
    {(documents.status === 'loading' || outOfBounds) && <div className="empty-results"><LoadingBlock /></div>}
    {documents.status === 'error' && <div className="empty-results"><StateBlock title="暂时无法读取文献" detail={documents.message} retry={documents.code === 400 ? undefined : () => {
      if (explore && !active) changeMode(false)
      documents.retry()
    }}>
      {documents.code === 400 && <Link className="button button--outline" to={reset}>清除筛选</Link>}
    </StateBlock></div>}
  </>
  const paging = intended(params)
  if (record) paging.set('record', record)
  const fold = <Suspense fallback={null}><Foldout /></Suspense>
  const currentDocument = record ? results?.items.find(doc => doc.id === record) : undefined

  function filterYear(year: string) {
    const next = changeFilter(params, 'dateFrom', year ? year + '-01-01' : '')
    if (year) next.set('dateTo', year + '-12-31')
    else next.delete('dateTo')
    apply(next)
  }

  const handleEscape = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== 'Escape' || event.defaultPrevented || document.querySelector('dialog[open], [role="dialog"]')) return
    if (searchOpen) { setSearchOpen(false); searchButton.current?.focus(); return }
    if (!active) return
    event.preventDefault()
    if (record) selectRecord(null, true)
    else close()
  })
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => handleEscape(event)
    window.addEventListener('keydown', keydown)
    return () => window.removeEventListener('keydown', keydown)
  }, [])

  const searchForm = <form className="expedition-search" onSubmit={search}>
    <Search size={18} aria-hidden />
    <input ref={searchInput} aria-label="检索文献关键词" name="q" type="search" maxLength={120} defaultValue={submittedSearch} placeholder="标题、摘要或正文摘录" />
    <button type="submit" className="expedition-ink-button">检索</button>
  </form>
  const filters = <FilterSheet params={params} facets={facets} onApply={next => apply(next, true)} />
  const chips = <ActiveFilters params={params} href={next => withQuery('/documents', intended(next))} />
  const dock = explore ? <div className="expedition-field-tools">
    <button ref={searchButton} type="button" aria-expanded={searchOpen} onClick={() => setSearchOpen(value => !value)}><Search size={17} aria-hidden /> 检索</button>
    {filters}
    {searchOpen && <div className="expedition-search-sheet">{searchForm}{chips}</div>}
  </div> : null

  return (
    <ExpeditionShell surface={explore ? 'room' : 'research'} mapTo={mapForLibrary(query)}
      position={explore ? (active ? `收藏室 / ${active}` : '第一站 / 收藏室') : '收藏室 / 研究台'}
      modes={<ExpeditionModes explore={explore} change={changeMode} />} tools={dock}>
      {!explore && <div className="expedition-ledger">
        <header className="expedition-ledger-head">
          <div><p>馆藏编目 · Geological Expedition Atlas</p><h1>合规文献库</h1></div>
          <div className="research-search-field">
            {searchForm}
            <div className="expedition-ledger-tools">{filters}<Link className="text-link" to={mapForLibrary(query)}>{atlasReturn(query) ? '返回勘探图' : '在风险地图核查'} <ArrowUpRight size={15} aria-hidden /></Link><Link className="text-link" to={withQuery('/analytics', params)}>分析当前范围 <ArrowUpRight size={15} aria-hidden /></Link></div>
          </div>
          {chips}
        </header>
        <div className="research-catalogue">
          <aside className="atlas-research-volumes" aria-label="分册索引">
            <h2>分册索引</h2>
            <AtlasVolumes active={selectedTopic} tallies={tallies} onPick={pick} />
            {selectedTopic === mapVolume && fold}
          </aside>
          <div className="library-layout expedition-ledger-content">
            {loadState}
            {results && !outOfBounds && <DocumentResults key={apiQuery.toString()} data={results} params={paging}
              from={location.pathname + location.search} selected={record} setSelected={id => selectRecord(id)} detail={detail} reset={reset} />}
          </div>
        </div>
      </div>}
      {explore && !active && documents.status === 'error' && <div className="expedition-room-error">{loadState}</div>}
      {explore && <AtlasRoom active={active} tallies={tallies} total={analytics.status === 'ready' ? analytics.data.total : undefined}
        pick={pick} close={close} hover={hover} setHover={value => { if (!focusTarget.current || !value) setHover(value) }} allowCanvas={allowCanvas} ready={settled === active || !allowCanvas} onReady={setSettled}
        record={record} folioPage={results?.page ?? 1} region={params.get('region') ?? ''} regions={facets?.regions.map(tally => tally.label) ?? []}
        onRegion={region => apply(changeFilter(params, 'region', region), true)} scope={chronologyScope.toString()} from={params.get('dateFrom') ?? ''} to={params.get('dateTo') ?? ''} onYear={filterYear}
        notes={<>
          <span className="atlas-notebook-index">馆藏图鉴 · {active}</span>
          <h2>{currentDocument ? '核查笔记' : '分册手记'}</h2>
          {currentDocument ? <>
            <h3>{currentDocument.title}</h3>
            <p>{currentDocument.sourceName} · {displayDate(currentDocument.publishDate)}</p>
            {currentDocument.evidenceLocator && <p className="atlas-note-locator">{currentDocument.evidenceLocator}</p>}
            {(currentDocument.summary || currentDocument.excerpt) && <p>{currentDocument.summary || currentDocument.excerpt}</p>}
          </> : <>
            {active && <FolioPlate index={topicOptions.indexOf(active)} />}
            <p>{results && !outOfBounds ? `本册当前范围共 ${results.total} 条文献。` : '等待核对馆藏条目。'}</p>
          </>}
          {active === mapVolume && <Suspense fallback={null}><Foldout inBook /></Suspense>}
        </>}
        sourceNote={hover && <ShelfSource topic={hover} scope={scope} />}>
        {record ? <DeskRecord id={record} back={() => selectRecord(null, true)} detail={detail(record)} /> :
          <div className="atlas-desk-body" data-book-open={settled === active || !allowCanvas}
            key={active}>
            <header><h2 id="library-results-heading" tabIndex={-1}>图鉴目录</h2>
              {results && !outOfBounds && <span>{results.total} 条文献</span>}
            </header>
            {loadState}
            {results && !outOfBounds && <div className={settled === active ? 'atlas-catalog-transition' : undefined}>
              {results.items.length ? <ol className="atlas-index">
                {results.items.map(doc => <li key={doc.id}><button type="button" data-atlas-record={doc.id} onClick={() => selectRecord(doc.id, true)}>
                  <strong>{doc.title}</strong><small>{doc.sourceName || '来源机构未记录'}{doc.publishDate ? ' · ' + displayDate(doc.publishDate) : ''}</small><ArrowRight size={17} aria-hidden />
                </button></li>)}
              </ol> : <p>此册在当前筛选范围内没有已发布文献。</p>}
              <PageJump data={results} label="跳到文献页码" onPage={target => {
                const next = new URLSearchParams(paging)
                if (target > 1) next.set('page', String(target))
                setQuery(next)
              }} />
              <PageControls data={results} label="文献分页" href={target => pageUrl(paging, target)} />
            </div>}
          </div>}
      </AtlasRoom>}
    </ExpeditionShell>
  )
}

export function DocumentPage() {
  const { id = '' } = useParams()
  const location = useLocation()
  const from = location.state?.from
  const libraryUrl = location.search ? `/documents${location.search}` : typeof from === 'string' && (from === '/documents' || from.startsWith('/documents?')) ? from : '/documents'
  const document = useApi<ComplianceDocument>(`/documents/${encodeURIComponent(id)}`)
  const query = new URLSearchParams(location.search)
  const mapTo = mapForLibrary(query)

  return (
    <ExpeditionShell surface="record" position="收藏室 / 原始证据" mapTo={mapTo}>
    <div className="expedition-ledger expedition-record reading-page">
      <Link className="text-link detail-back" to={libraryUrl}><ArrowLeft size={17} aria-hidden /> 返回文献库</Link>
      {atlasReturn(query) && <Link className="text-link detail-back" to={mapTo}>返回勘探图</Link>}
      {document.status === 'loading' && <LoadingBlock />}
      {document.status === 'error' && <StateBlock
        title={document.code === 404 ? '文献不可用' : '暂时无法读取详情'}
        detail={document.message}
        retry={document.code === 404 ? undefined : document.retry}
      >
        {document.code === 404 && <Link className="button button--outline" to="/documents">浏览已发布文献</Link>}
      </StateBlock>}
      {document.status === 'ready' && <DocumentDetail doc={document.data} />}
    </div>
    </ExpeditionShell>
  )
}

function EvidenceLocator({ doc }: { doc: ComplianceDocument }) {
  if (!doc.evidenceLocator) return null
  const url = doc.evidenceSourceUrl && publicSource(doc.evidenceSourceUrl)
  return <p className="evidence-locator">出处位置：{url
    ? <a className="text-link" href={url} target="_blank" rel="noopener noreferrer">{doc.evidenceLocator} <ArrowUpRight size={13} aria-hidden /></a>
    : doc.evidenceLocator}</p>
}

function DocumentDetail({ doc, inline = false }: { doc: ComplianceDocument; inline?: boolean }) {
  const Title = inline ? 'h2' : 'h1'
  const Heading = inline ? 'h3' : 'h2'
  const topicQuery = new URLSearchParams(doc.topic ? { topic: doc.topic } : {})
  if (inline) topicQuery.set('mode', 'explore')
  return (
    <article className="evidence-record">
      <header className="record-heading">
        <div className="record-title">
          <div className="result-classification">{doc.sourceType && <span>{doc.sourceType}</span>}{doc.region && <span>{doc.region}</span>}</div>
          <Title>{doc.title}</Title>
        </div>
        <div className="record-provenance">
          <div><strong>{doc.sourceName || '来源机构未记录'}</strong><span>发布日期 {displayDate(doc.publishDate)}</span></div>
          <OriginalSource doc={doc} />
        </div>
      </header>
      <div className="record-columns">
        <div className="record-body">
          {doc.summary && <section className="record-summary"><Heading>资料摘要</Heading><p>{doc.summary}</p>{!doc.excerpt && <EvidenceLocator doc={doc} />}</section>}
          <section className="record-excerpt">
            <Heading>正文摘录</Heading>
            {doc.excerpt ? <><blockquote>{doc.excerpt}</blockquote><EvidenceLocator doc={doc} /></> : <p className="muted">暂未提供可核实的正文摘录。</p>}
          </section>
          <section className="record-analysis"><Heading>课程分析</Heading>{doc.analysis ? <p>{doc.analysis}</p> : <p className="muted">待补充课程分析。</p>}</section>
        </div>
        <aside className="record-catalog" aria-label="编目记录">
          <Heading>编目记录</Heading>
          <dl className="source-facts">
            <div><dt>主题</dt><dd>{doc.topic
              ? <Link className="text-link" to={withQuery('/documents', topicQuery)}>{doc.topic}</Link>
              : '未分类'}</dd></div>
            <div><dt>采集日期</dt><dd>{displayDate(doc.collectedAt)}</dd></div>
          </dl>
        </aside>
      </div>
    </article>
  )
}
