import { lastPage, PageControls, PageJump } from './Pagination'
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, lazy, Suspense, type FormEvent } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { ArrowLeft, ArrowRight, ArrowUpRight, Filter, Search, X } from 'lucide-react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { displayDate, publicSource, useApi, withQuery, type Analytics, type ComplianceDocument, type DocumentList } from './api'
import { LoadingBlock, StateBlock } from './components'
import { changeFilter, facetOptions, filterKeys, filterLabels, filterValue, monthBounds, readFilters, type Facets } from './filters'
import AtlasRoom from './atlas/AtlasRoom'
import ExpeditionShell from './atlas/ExpeditionShell'
import { atlasReturn, mapForLibrary } from './atlas/mining/navigation'
import { documentReturnAddress } from './documentReturn'
import { topicOptions } from '../../backend/src/topics'

import FolioPlate from './atlas/FolioPlate'
import './atlas/record.css'

const Foldout = lazy(() => import('./atlas/Foldout'))
const mapVolume = topicOptions[2]

const facetList = [
  ['region', 'regions'],
  ['topic', 'topics'],
  ['sourceType', 'sourceTypes'],
] as const

function DocumentFilters({ params, facets, onApply }: { params: URLSearchParams; facets?: Facets; onApply: (params: URLSearchParams) => void }) {
  const [validation, setValidation] = useState('')
  const [from, setFrom] = useState(params.get('dateFrom') ?? '')
  const [to, setTo] = useState(params.get('dateTo') ?? '')
  const month = from.slice(0, 7)
  const wholeMonth = monthBounds(month)

  function selectMonth(value: string) {
    const range = monthBounds(value)
    setFrom(range?.from ?? '')
    setTo(range?.to ?? '')
  }

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    if (from && to && from > to) {
      setValidation('起始日期应早于或等于结束日期。')
      return
    }

    const next = new URLSearchParams()
    for (const key of ['q', 'category', 'keyword']) {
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
        <label className="field-label"><span>按月选取</span><input type="month" className="field-control"
          value={from === wholeMonth?.from && to === wholeMonth.to ? month : ''}
          onChange={event => selectMonth(event.target.value)} /></label>
        <label className="field-label"><span>起始</span><input name="dateFrom" type="date" className="field-control" value={from} onChange={event => setFrom(event.target.value)} /></label>
        <label className="field-label"><span>结束</span><input name="dateTo" type="date" className="field-control" value={to} onChange={event => setTo(event.target.value)} /></label>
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
        <Dialog.Overlay data-design="atlas" className="expedition-filter-overlay" />
        <Dialog.Content data-design="atlas" className="expedition-filter-sheet">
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

function DocumentReturnLink({ query }: { query: URLSearchParams }) {
  const registry = documentReturnAddress(query,'registryReturn')
  if (registry) return <a className="text-link detail-back atlas-origin-link" href={registry}><ArrowLeft size={17}/> 返回档案编目室</a>
  const research = documentReturnAddress(query, 'researchReturn')
  const veins = documentReturnAddress(query, 'veinReturn')
  const lens = documentReturnAddress(query,'lensReturn')
  if(lens) return <a className="text-link detail-back atlas-origin-link" href={lens}><ArrowLeft size={17}/> 返回证据透镜</a>
  const target = research ?? veins ?? atlasReturn(query)
  return target && <Link className="text-link detail-back atlas-origin-link" to={target}
    state={veins ? { returnToVeins: true } : undefined}>
    <ArrowLeft size={17} aria-hidden />{research ? '返回证据研究室' : veins ? '返回证据矿脉剖面' : '返回全球勘探图'}
  </Link>
}

export function LibraryPage() {
  const [query, setQuery] = useSearchParams()
  const { state } = useLocation()
  const [hover, setHover] = useState<string | null>(null)
  const focusTarget = useRef<{ selector: string; reading?: boolean } | null>(null)
  const [settled, setSettled] = useState<string | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const searchButton = useRef<HTMLButtonElement>(null)
  const [shelfPick, setShelfPick] = useState<string | null>(null)
  const params = readFilters(query)
  const topic = params.get('topic')
  const knownTopic = topicOptions.find(option => option === topic)
  // A URL restores a query. Only an explicit pick in this mounted room can start book transport.
  const active = state?.fromShelf === true && knownTopic && shelfPick === knownTopic ? knownTopic : null
  const fromOrigin = Boolean(atlasReturn(query) || documentReturnAddress(query, 'veinReturn') || documentReturnAddress(query, 'researchReturn'))
  const direct = !active && Boolean(topic || fromOrigin || params.has('keyword')) && query.get('catalog') !== '0'
  const sort = query.get('sort') ?? ''
  const catalogue = query.get('catalog') === '1' || query.get('mode') === 'research'
  const page = query.get('page')
  const hasScope = [...params.keys()].some(key => key !== 'topic')
  const showCatalogue = !active && query.get('catalog') !== '0' && (direct || catalogue || hasScope || Boolean(page || sort || query.get('record')))
  const record = query.get('record')
  const searchInput = useRef<HTMLInputElement>(null)
  const submittedSearch = params.get('q') ?? ''
  const apiQuery = new URLSearchParams(params)
  apiQuery.set('pageSize', '8')
  if (sort) apiQuery.set('sort', sort)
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
    const registryReturn = documentReturnAddress(query,'registryReturn')
    if (registryReturn) updated.set('registryReturn',registryReturn)
    const mapReturn = atlasReturn(query)
    const veinReturn = documentReturnAddress(query, 'veinReturn')
    const researchReturn = documentReturnAddress(query, 'researchReturn')
    if (mapReturn) updated.set('mapReturn', mapReturn)
    if (veinReturn) updated.set('veinReturn', veinReturn)
    const lensReturn=documentReturnAddress(query,'lensReturn')
    if(lensReturn) updated.set('lensReturn',lensReturn)
    if (researchReturn) updated.set('researchReturn', researchReturn)
    if (sort) updated.set('sort', sort)
    return updated
  }
  useEffect(() => {
    if (!query.has('mode')) return
    const next = new URLSearchParams(query)
    if (next.get('mode') === 'research') next.set('catalog', '1')
    next.delete('mode')
    setQuery(next, { replace: true, preventScrollReset: true })
  }, [query, setQuery])

  function apply(next: URLSearchParams) {
    const updated = intended(next)
    updated.set('catalog', '1')
    setQuery(updated, { preventScrollReset: true })
  }

  function openCatalogue() {
    const next = new URLSearchParams(query)
    next.set('catalog', '1')
    setQuery(next, { preventScrollReset: true })
  }

  function changeSort(value: string) {
    const next = new URLSearchParams(query)
    if (value) next.set('sort', value)
    else next.delete('sort')
    next.delete('page')
    setQuery(next, { preventScrollReset: true })
  }
  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = String(new FormData(event.currentTarget).get('q') ?? '')
    setSearchOpen(false)
    searchButton.current?.focus()
    focusTarget.current = { selector: '#library-results-heading' }
    apply(changeFilter(params, 'q', value))
  }
  function pick(topic: string) {
    if (active === topic) return
    setShelfPick(topic)
    setHover(null)
    setSettled(null)
    setQuery(intended(changeFilter(params, 'topic', topic)), { preventScrollReset: true, state: { fromShelf: true } })
  }
  function close() {
    setShelfPick(null)
    setHover(null)
    setSettled(null)
    focusTarget.current = { selector: '.atlas-catalogue-trigger' }
    const next = intended(changeFilter(params, 'topic', ''))
    if (next.size) next.set('catalog', '0')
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
    setQuery(next, { preventScrollReset: true, state })
  }

  useLayoutEffect(() => {
    const target = focusTarget.current
    if (!target) return
    const node = document.querySelector<HTMLButtonElement>(target.selector)
    if (!node || getComputedStyle(node).visibility !== 'visible' || !node.getClientRects().length) return
    if (target.reading) {
      const desk = document.querySelector('.atlas-desk-panel')
      if (desk) desk.scrollTop = 0
      const spread = document.querySelector('.atlas-spread')
      if (spread) spread.scrollTop = 0
    }
    node.focus({ preventScroll: true })
    if (target.reading !== undefined) node.scrollIntoView({ block: 'nearest', behavior: 'instant' })
    focusTarget.current = null
  }, [active, record, visiblePage, settled, showCatalogue])

  function detail(id: string) {
    const next = new URLSearchParams(query)
    next.set('record', id)
    next.delete('mode')
    return withQuery(`/documents/${encodeURIComponent(id)}`, next)
  }

  const resetParams = intended(new URLSearchParams())
  resetParams.delete('sort')
  const reset = withQuery('/documents', resetParams)
  const loadState = <>
    {(documents.status === 'loading' || outOfBounds) && <div className="empty-results"><LoadingBlock /></div>}
    {documents.status === 'error' && <div className="empty-results"><StateBlock title="暂时无法读取文献" detail={documents.message} retry={documents.code === 400 ? undefined : documents.retry}>
      {documents.code === 400 && <Link className="button button--outline" to={reset}>清除筛选</Link>}
    </StateBlock></div>}
  </>
  const paging = intended(params)
  if (catalogue || showCatalogue) paging.set('catalog', '1')
  const currentDocument = record ? results?.items.find(doc => doc.id === record) : undefined

  function filterYear(year: string) {
    const next = changeFilter(params, 'dateFrom', year ? year + '-01-01' : '')
    if (year) next.set('dateTo', year + '-12-31')
    else next.delete('dateTo')
    focusTarget.current = { selector: '#library-results-heading' }
    apply(next)
  }

  const handleEscape = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== 'Escape' || event.defaultPrevented || document.querySelector('dialog[open], [role="dialog"]')) return
    if (searchOpen) { setSearchOpen(false); searchButton.current?.focus(); return }
    if (!active && !showCatalogue) return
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
  const filters = <FilterSheet params={params} facets={facets} onApply={apply} />
  const chips = <ActiveFilters params={params} href={next => {
    const updated = intended(next)
    updated.set('catalog', '1')
    return withQuery('/documents', updated)
  }} />
  const dock = <div className="expedition-field-tools">
    <button ref={searchButton} type="button" aria-expanded={searchOpen} onClick={() => setSearchOpen(value => !value)}><Search size={17} aria-hidden /> 检索</button>
    {filters}
    {searchOpen && <div className="expedition-search-sheet">{searchForm}{chips}</div>}
  </div>

  return (
    <ExpeditionShell surface="room" mapTo={mapForLibrary(query)}
      position={active ? `收藏室 / ${active}` : '文献图鉴 / 收藏室'} tools={dock}>
      {!active && !showCatalogue && documents.status === 'error' && <div className="expedition-room-error">{loadState}</div>}
      <AtlasRoom active={active} catalogue={showCatalogue} direct={direct} unsealOnArrival={Boolean(page || sort)}
        onCatalogue={openCatalogue} tallies={tallies} total={analytics.status === 'ready' ? analytics.data.total : undefined}
        pick={pick} close={close} hover={hover} setHover={value => { if (!focusTarget.current || !value) setHover(value) }} ready={settled === active} onReady={setSettled}
        returnLink={<DocumentReturnLink query={query} />}
        record={record} folioPage={results?.page ?? 1} region={params.get('region') ?? ''} regions={facets?.regions.map(tally => tally.label) ?? []}
        onRegion={region => apply(changeFilter(params, 'region', region))} scope={chronologyScope.toString()} from={params.get('dateFrom') ?? ''} to={params.get('dateTo') ?? ''} onYear={filterYear}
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
          <div className="atlas-desk-body" data-book-open={settled === active}
            key={active}>
            <header data-carry-destination><h2 id="library-results-heading" tabIndex={-1}>图鉴目录</h2>
              {results && !outOfBounds && <span role="status">{results.total} 条文献</span>}
            </header>
            {chips}
            <label className="atlas-order">排序
              <select value={sort} onChange={event => changeSort(event.target.value)}>
                <option value="">最近采集</option>
                <option value="published-desc">发布日期从新到旧</option>
                <option value="published-asc">发布日期从旧到新</option>
              </select>
            </label>
            {!atlasReturn(query) && !params.has('keyword') && <Link className="text-link" to={mapForLibrary(query)}>在风险地图核查 <ArrowUpRight size={15} aria-hidden /></Link>}
            {loadState}
            {results && !outOfBounds && <div className={settled === active ? 'atlas-catalog-transition' : undefined}>
              {results.items.length ? <ol className="atlas-index">
                {results.items.map(doc => <li key={doc.id}>
                  <button type="button" data-atlas-record={doc.id} onClick={() => selectRecord(doc.id, true)}>
                    <strong>{doc.title}</strong><small>{doc.sourceName || '来源机构未记录'}{doc.publishDate ? ' · ' + displayDate(doc.publishDate) : ''}</small><ArrowRight size={17} aria-hidden />
                  </button>
                  <OriginalSource doc={doc} compact />
                </li>)}
              </ol> : <p>当前筛选范围内没有已发布文献。</p>}
              <PageJump data={results} label="跳到文献页码" onPage={target => {
                const next = new URLSearchParams(paging)
                if (target > 1) next.set('page', String(target))
                setQuery(next)
              }} />
              <PageControls data={results} label="文献分页" href={target => pageUrl(paging, target)} />
            </div>}
          </div>}
      </AtlasRoom>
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
    <div className="expedition-ledger expedition-record">
      <Link className="text-link detail-back" to={libraryUrl}><ArrowLeft size={17} aria-hidden /> 返回文献库</Link>
      <DocumentReturnLink query={query} />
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
  const [query] = useSearchParams()
  const topicQuery = new URLSearchParams(doc.topic ? { topic: doc.topic } : {})
  const registryReturn = documentReturnAddress(query,'registryReturn')
  if (registryReturn) topicQuery.set('registryReturn',registryReturn)
  const researchReturn = documentReturnAddress(query, 'researchReturn')
  const lensReturn=documentReturnAddress(query,'lensReturn')
  if(lensReturn) topicQuery.set('lensReturn',lensReturn)
  if (researchReturn) topicQuery.set('researchReturn', researchReturn)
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
          {doc.analysis && <section className="record-analysis"><Heading>课程分析</Heading><p>{doc.analysis}</p></section>}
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
