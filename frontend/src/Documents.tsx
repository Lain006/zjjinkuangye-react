import { lastPage, PageControls, PageJump } from './Pagination'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { ArrowLeft, ArrowRight, ArrowUpRight, FileText, Filter, FolderOpen, Search, X } from 'lucide-react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { displayDate, publicSource, useApi, withQuery, type ComplianceDocument, type DocumentList } from './api'
import { LoadingBlock, StateBlock } from './components'
import { changeFilter, facetOptions, filterKeys, filterLabels, filterValue, readFilters, type Facets } from './filters'
import './library.css'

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
      <button className="button button--primary" type="submit">应用筛选 <ArrowRight size={15} aria-hidden /></button>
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
          <Filter size={16} aria-hidden /> 筛选{filterCount > 0 && <span className="filter-count">{filterCount}</span>}
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content className="dialog filter-sheet">
          <div className="dialog-heading">
            <Dialog.Title>筛选文献</Dialog.Title>
            <Dialog.Close asChild><button type="button" className="icon-button" aria-label="关闭筛选"><X size={19} aria-hidden /></button></Dialog.Close>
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

function ActiveFilters({ params }: { params: URLSearchParams }) {
  if (!params.size) return null

  return (
    <div className="active-filters" aria-label="当前筛选条件">
      {filterKeys.map((key) => {
        const value = params.get(key)
        return value ? (
          <Link className="chip" key={key} to={withQuery('/documents', changeFilter(params, key, ''))} aria-label={`清除${filterLabels[key]} ${value}`}>
            <span>{filterLabels[key]} · {filterValue(key, value)}</span><X size={12} aria-hidden />
          </Link>
        ) : null
      })}
      <Link className="text-link clear-filters" to="/documents">清除全部</Link>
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
    ? <a className={compact ? 'text-link result-original' : 'button button--primary'} href={source} target="_blank" rel="noopener noreferrer">{compact ? '原文' : '打开原始出处'} <ArrowUpRight size={14} aria-hidden /></a>
    : compact ? null : <p className="muted">该记录暂未提供可访问的出处链接。</p>
}

function Preview({ doc, from }: { doc: ComplianceDocument; from: string }) {
  return (
    <div className="source-preview">
      <h3>{doc.sourceName || '来源机构未记录'}</h3>
      <dl className="source-facts">
        <div><dt>发布日期</dt><dd>{displayDate(doc.publishDate)}</dd></div>
        <div><dt>采集日期</dt><dd>{displayDate(doc.collectedAt)}</dd></div>
        <div><dt>来源类型</dt><dd>{doc.sourceType || '未记录'}</dd></div>
        <div><dt>地区</dt><dd>{doc.region || '未记录'}</dd></div>
      </dl>
      <OriginalSource doc={doc} />
      {doc.excerpt && <div className="preview-excerpt"><h4>正文摘录</h4><blockquote>{doc.excerpt}</blockquote></div>}
      <Link className="text-link" state={{ from }} to={`/documents/${encodeURIComponent(doc.id)}`}>阅读完整记录 <ArrowRight size={15} aria-hidden /></Link>
    </div>
  )
}

function RecordRow({ doc, active, from, onSelect, onPreview, onPreviewEnd }: {
  doc: ComplianceDocument; active: boolean; from: string
  onSelect: () => void; onPreview: () => void; onPreviewEnd: () => void
}) {
  return (
    <li className={'result-item' + (active ? ' result-item--selected' : '')}
      onPointerEnter={(event) => { if (event.pointerType === 'mouse') onPreview() }}
      onPointerLeave={onPreviewEnd}>
      <div className="result-title-row">
        <h3><Link state={{ from }} to={`/documents/${encodeURIComponent(doc.id)}`}>{doc.title}</Link></h3>
        <OriginalSource doc={doc} compact />
        <button type="button" className="inline-button preview-action" aria-controls="document-preview"
          aria-pressed={active} onFocus={onSelect} onClick={onSelect}>
          {active ? '核对中' : '预览'} <ArrowRight size={14} aria-hidden />
        </button>
      </div>
      <div className="result-source">
        <span>{doc.sourceName || '来源待补充'}</span>
        {doc.publishDate && <time dateTime={doc.publishDate}>{displayDate(doc.publishDate)}</time>}
        <span className="result-classification">{doc.sourceType && <span>{doc.sourceType}</span>}{doc.region && <span>{doc.region}</span>}</span>
      </div>
      {doc.summary && <p className="result-summary">{doc.summary}</p>}
      <div className="result-cut" aria-hidden="true">
        <span className="result-blade" />
        <dl className="result-cut-facts">
          <div><dt>来源</dt><dd>{doc.sourceName || '未记录'}</dd></div>
          <div><dt>发布</dt><dd>{displayDate(doc.publishDate)}</dd></div>
          <div><dt>采集</dt><dd>{displayDate(doc.collectedAt)}</dd></div>
          <div><dt>出处</dt><dd>{doc.evidenceLocator || '见原文'}</dd></div>
        </dl>
        <p className="result-cut-excerpt">{doc.excerpt || doc.summary || '正文摘录待补充。'}</p>
      </div>
    </li>
  )
}

function DocumentResults({ data, params, from }: { data: DocumentList; params: URLSearchParams; from: string }) {
  const navigate = useNavigate()
  const [selected, setSelected] = useState<string>()
  const active = data.items.find((doc) => doc.id === selected) ?? data.items[0]
  const preview = useRef<HTMLElement>(null)
  const wire = useRef<SVGPathElement>(null)
  const drawing = useRef<Animation | null>(null)
  const frame = useRef(0)
  const hoverTimer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(hoverTimer.current), [])

  function selectRecord(id: string) {
    setSelected(id)
    drawing.current?.cancel()
    cancelAnimationFrame(frame.current)
    if (!preview.current || document.documentElement.dataset.motion === 'paused' || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    frame.current = requestAnimationFrame(() => {
      const destination = preview.current?.getBoundingClientRect()
      const path = wire.current
      const row = preview.current?.closest('.library-layout')?.querySelector('.result-item--selected')
      if (!path || !destination?.width || !row) return
      const origin = row.getBoundingClientRect()
      const startX = origin.right - 18
      const startY = origin.top + 26
      path.setAttribute('d', `M ${startX} ${startY} H ${destination.left - 26} L ${destination.left - 6} ${destination.top + 18} H ${destination.left}`)
      drawing.current = path.animate([
        { strokeDashoffset: '1', opacity: 0.9 },
        { offset: 0.62, strokeDashoffset: '0', opacity: 0.8 },
        { strokeDashoffset: '0', opacity: 0 },
      ], { duration: 640, easing: 'cubic-bezier(.22,1,.36,1)' })
    })
  }

  function previewRecord(id: string) {
    window.clearTimeout(hoverTimer.current)
    hoverTimer.current = window.setTimeout(() => setSelected(id), 240)
  }

  function cancelPreview() {
    window.clearTimeout(hoverTimer.current)
  }

  if (!active) {
    return (
      <div className="empty-results">
        <StateBlock title="没有找到文献" detail={params.size ? '试试缩短关键词，或清除筛选条件扩大搜索范围。' : '文献发布后会在这里显示。'}>
          {params.size > 0 && <Link className="button button--outline" to="/documents">清除筛选</Link>}
        </StateBlock>
      </div>
    )
  }

  return (
    <>
      <section className="library-results" aria-label="检索结果">
        <div className="results-top">
          <h2 id="library-results-heading" tabIndex={-1}>检索结果</h2>
          <span className="results-count readout" role="status">{data.total.toLocaleString('zh-CN')} 条</span>
          <PageJump data={data} label="跳到文献页码" onPage={page => navigate(pageUrl(params, page))} />
        </div>
        <ul className="result-list">
          {data.items.map((doc) => (
            <RecordRow key={doc.id} doc={doc} active={doc.id === active.id} from={from}
              onSelect={() => selectRecord(doc.id)}
              onPreview={() => previewRecord(doc.id)} onPreviewEnd={cancelPreview} />
          ))}
        </ul>
        <PageControls data={data} label="文献分页" href={page => pageUrl(params, page)} />
      </section>
      <aside ref={preview} id="document-preview" className="library-preview" aria-label="来源核对">
        <h2 className="preview-heading"><FileText size={15} aria-hidden /> 来源核对</h2>
        <div key={active.id} className="preview-body">
          <Preview doc={active} from={from} />
        </div>
      </aside>
      <svg className="archive-source-wire" aria-hidden="true" focusable="false"><path ref={wire} pathLength={1} /></svg>
    </>
  )
}

export function LibraryPage() {
  const [query, setQuery] = useSearchParams()
  const location = useLocation()
  const params = readFilters(query)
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

  useEffect(() => {
    if (!visiblePage) return
    if (lastLoadedPage.current !== undefined && lastLoadedPage.current !== visiblePage) {
      document.getElementById('library-results-heading')?.focus()
    }
    lastLoadedPage.current = visiblePage
  }, [visiblePage])

  useEffect(() => {
    if (searchInput.current) searchInput.current.value = submittedSearch
  }, [submittedSearch])

  useEffect(() => {
    if (!outOfBounds) return
    const corrected = new URLSearchParams(query)
    if (finalPage === 1) corrected.delete('page')
    else corrected.set('page', String(finalPage))
    setQuery(corrected, { replace: true })
  }, [finalPage, outOfBounds, query, setQuery])

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = String(new FormData(event.currentTarget).get('q') ?? '')
    setQuery(changeFilter(params, 'q', value))
  }

  return (
    <div className="library-page sheet-surface">
      <div className="container route-space library-workbench">
        <header className="library-head">
          <div className="library-title">
            <p className="kicker">证据档案 · 检索</p>
            <h1><FolderOpen aria-hidden size={26} strokeWidth={1.5} />合规文献库</h1>
            <p>按关键词、地区、主题、来源与发布日期检索；每条记录保留来源机构、发布日期与原始出处。</p>
          </div>
          <form className="search-field library-search" role="search" onSubmit={search}>
            <Search size={18} aria-hidden />
            <input ref={searchInput} aria-label="检索文献关键词" name="q" type="search" maxLength={120} defaultValue={submittedSearch} placeholder="搜索标题、摘要或正文摘录" />
            <button type="submit" className="button button--primary">检索</button>
          </form>
          <div className="library-tools">
            <FilterSheet params={params} facets={facets} onApply={setQuery} />
            <Link className="text-link library-analysis" to={withQuery('/analytics', params)}>分析当前范围 <ArrowUpRight size={15} aria-hidden /></Link>
          </div>
        </header>
        <ActiveFilters params={params} />
        <div className="library-layout">
          <aside className="library-filters" aria-label="文献筛选">
            <div className="panel-title"><Filter size={15} aria-hidden /><h2>编目筛选</h2></div>
            <DocumentFilters key={params.toString()} params={params} facets={facets} onApply={setQuery} />
          </aside>
          {(documents.status === 'loading' || outOfBounds) && <div className="empty-results"><LoadingBlock /></div>}
          {documents.status === 'error' && <div className="empty-results"><StateBlock title="暂时无法读取文献" detail={documents.message} retry={documents.code === 400 ? undefined : documents.retry}>
            {documents.code === 400 && <Link className="button button--outline" to="/documents">清除筛选</Link>}
          </StateBlock></div>}
          {results && !outOfBounds && <DocumentResults key={apiQuery.toString()} data={results} params={params} from={location.pathname + location.search} />}
        </div>
      </div>
    </div>
  )
}

export function DocumentPage() {
  const { id = '' } = useParams()
  const location = useLocation()
  const from = location.state?.from
  const libraryUrl = typeof from === 'string' && (from === '/documents' || from.startsWith('/documents?')) ? from : '/documents'
  const document = useApi<ComplianceDocument>(`/documents/${encodeURIComponent(id)}`)

  return (
    <div className="reading-page sheet-surface">
      <div className="container route-space reading-inner">
        <Link className="text-link detail-back" to={libraryUrl}><ArrowLeft size={16} aria-hidden /> 返回文献库</Link>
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
    </div>
  )
}

function EvidenceLocator({ doc }: { doc: ComplianceDocument }) {
  if (!doc.evidenceLocator) return null
  const url = doc.evidenceSourceUrl && publicSource(doc.evidenceSourceUrl)
  return <p className="evidence-locator">出处位置：{url
    ? <a className="text-link" href={url} target="_blank" rel="noopener noreferrer">{doc.evidenceLocator} <ArrowUpRight size={12} aria-hidden /></a>
    : doc.evidenceLocator}</p>
}

function DocumentDetail({ doc }: { doc: ComplianceDocument }) {
  return (
    <article className="evidence-record">
      <header className="record-heading">
        <div className="record-classification">
          {doc.sourceType && <span className="tag">{doc.sourceType}</span>}
          {doc.region && <span className="tag">{doc.region}</span>}
          {doc.publishDate && <span className="tag tag--accent">发布于 {displayDate(doc.publishDate)}</span>}
        </div>
        <h1>{doc.title}</h1>
        <div className="record-provenance">
          <div className="record-source">
            <span className="data-label">来源机构</span>
            <strong>{doc.sourceName || '来源机构未记录'}</strong>
          </div>
          <dl className="record-dates">
            <div><dt>发布日期</dt><dd>{displayDate(doc.publishDate)}</dd></div>
            <div><dt>采集日期</dt><dd>{displayDate(doc.collectedAt)}</dd></div>
          </dl>
          <OriginalSource doc={doc} />
        </div>
        <ol className="evidence-chain" aria-label="证据链">
          <li><span className="chain-node" aria-hidden /><span className="chain-label">来源</span><b>{doc.sourceName || '待补'}</b><small>{displayDate(doc.publishDate)}</small></li>
          <li><span className="chain-node" aria-hidden /><span className="chain-label">采集</span><b>录入文献库</b><small>{displayDate(doc.collectedAt)}</small></li>
          <li><span className="chain-node" aria-hidden /><span className="chain-label">发布</span><b>公开可检索</b><small>{displayDate(doc.publishDate)}</small></li>
        </ol>
      </header>
      <div className="record-columns">
        <div className="record-body">
          {doc.summary && <section className="record-summary"><h2>资料摘要</h2><p>{doc.summary}</p>{!doc.excerpt && <EvidenceLocator doc={doc} />}</section>}
          <section className="record-excerpt">
            <h2>正文摘录</h2>
            {doc.excerpt ? <><blockquote>{doc.excerpt}</blockquote><EvidenceLocator doc={doc} /></> : <p className="muted">暂未提供可核实的正文摘录。</p>}
          </section>
          <section className="record-analysis"><h2>课程分析</h2>{doc.analysis ? <p>{doc.analysis}</p> : <p className="muted">待补充课程分析。</p>}</section>
        </div>
        <aside className="record-catalog" aria-label="编目记录">
          <h2>编目记录</h2>
          <dl className="source-facts">
            <div><dt>主题</dt><dd>{doc.topic
              ? <Link className="text-link" to={withQuery('/documents', new URLSearchParams({ topic: doc.topic }))}>{doc.topic}</Link>
              : '未分类'}</dd></div>
            <div><dt>来源类型</dt><dd>{doc.sourceType || '未记录'}</dd></div>
            <div><dt>地区</dt><dd>{doc.region || '未记录'}</dd></div>
            <div><dt>采集日期</dt><dd>{displayDate(doc.collectedAt)}</dd></div>
          </dl>
          <p className="record-note">记录由小组成员从公开渠道采集，发布前核对来源与摘录位置；页面不提供未公开数据。</p>
        </aside>
      </div>
    </article>
  )
}