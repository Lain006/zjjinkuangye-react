import { useEffect, useId, useMemo, useState } from 'react'
import { ArrowRight, ArrowUpRight, BookOpen, ChevronDown } from 'lucide-react'
import type { ResearchIndex } from '../../../backend/src/research'
import { coOccurrences } from '../evidenceChamber/model'
import { displayDate, publicSource, useApi, withQuery, type ComplianceDocument, type DocumentList } from '../api'
import { readingHref, researchEvidence, resolveResearchQuery } from './research'
import './e2-register.css'

interface RegisterProps {
  query: string
  onQuery: (value: string) => void
}

function selection() {
  const url = new URL(window.location.href)
  const page = Number(url.searchParams.get('resultPage') || 1)
  return { record: url.searchParams.get('record'), page: Number.isSafeInteger(page) && page > 0 ? page : 1 }
}

function SourceNote({ doc, index, term, onQuery, href }: {
  doc: ComplianceDocument
  index: ResearchIndex
  term?: string
  onQuery: RegisterProps['onQuery']
  href: string
}) {
  const edges = researchEvidence(index, doc.id)
  const edge = edges.find(item => item.term === term)
  const source = publicSource(doc.evidenceSourceUrl || doc.sourceUrl)
  const edgeSource = edge && publicSource(edge.sourceUrl)
  const other = edges.filter(item => item.term !== term)
  return <div className="e2-reg-note">
    {doc.excerpt ? <blockquote>{doc.excerpt}</blockquote> : <p>馆藏尚未收录这篇文献的摘录。</p>}
    <p className="e2-reg-locator">{source
      ? <a href={source} target="_blank" rel="noreferrer">{doc.evidenceLocator || '原始出处'} <ArrowUpRight size={14} aria-hidden="true" /></a>
      : doc.evidenceLocator || '原始出处待补'}</p>
    {edge && <details className="e2-reg-basis">
      <summary>{edge.kind === 'legacy-index' ? '核对课程编目' : '核对原文索引'} · {edge.term}</summary>
      <p>{edge.basis}</p>
      {edgeSource ? <a href={edgeSource} target="_blank" rel="noreferrer">{edge.locator} <ArrowUpRight size={14} aria-hidden="true" /></a>
        : <small>{edge.locator}</small>}
    </details>}
    {other.length > 0 && <div className="e2-reg-terms" aria-label="沿本篇编目继续研究"><span>同篇编目</span>
      {other.map(item => <button type="button" key={item.term} onClick={() => onQuery(item.term)}>{item.term} <ArrowRight size={12} aria-hidden="true" /></button>)}
    </div>}
    <a className="e2-reg-read" href={href}><BookOpen size={16} aria-hidden="true" /> 阅读馆藏正文 <ArrowRight size={14} aria-hidden="true" /></a>
  </div>
}

function RelatedTerms({ term, related, onQuery }: {
  term: string
  related: ReturnType<typeof coOccurrences>
  onQuery: RegisterProps['onQuery']
}) {
  const height = related.length * 48
  return <figure className="e2-reg-graph" aria-label="共同文献测绘">
    <figcaption>共同文献</figcaption>
    <div className="e2-reg-web">
      <strong>{term}</strong>
      <svg viewBox={'0 0 50 ' + height} preserveAspectRatio="none" aria-hidden="true">
        {related.map(([other], i) => {
          const y = 24 + i * 48
          return <g key={other}>
            <path d={`M4 ${height / 2} H11 L36 ${y} H47`} vectorEffect="non-scaling-stroke" />
            <circle cx="47" cy={y} r="2" />
          </g>
        })}
        <path className="e2-reg-station" d={`M1 ${height / 2} l3 -3 3 3 -3 3 Z`} />
      </svg>
      <ul>{related.map(([other, count]) => <li key={other}>
        <a href={withQuery('/research', new URLSearchParams({term, view:'pair', pair:other}))}
          aria-label={`核对${term}与${other}的 ${count} 篇共同文献`}>{count} 篇</a>
        <button type="button" onClick={() => onQuery(other)} aria-label={'继续查证' + other}>{other}<ArrowRight size={12} aria-hidden="true" /></button>
      </li>)}</ul>
    </div>
  </figure>
}

function Entries({ query, onQuery, index }: RegisterProps & { index: ResearchIndex }) {
  const prefix = useId()
  const resolved = useMemo(() => resolveResearchQuery(index, query), [index, query])
  const [current, setCurrent] = useState(selection)
  useEffect(() => {
    const restore = () => setCurrent(selection())
    window.addEventListener('popstate', restore)
    return () => window.removeEventListener('popstate', restore)
  }, [])
  const params = new URLSearchParams(resolved.scope)
  params.set('pageSize', '50')
  params.set('page', String(current.page))
  params.set('sort', 'published-desc')
  const result = useApi<DocumentList>(withQuery('/documents', params))
  function select(record: string | null, page = current.page) {
    const url = new URL(window.location.href)
    if (record) url.searchParams.set('record', record)
    else url.searchParams.delete('record')
    if (page > 1) url.searchParams.set('resultPage', String(page))
    else url.searchParams.delete('resultPage')
    window.history.replaceState(window.history.state, '', url)
    setCurrent({ record, page })
  }
  const keyword = resolved.scope.get('keyword') || undefined
  const related = useMemo(() => keyword
    ? coOccurrences(index.documents.filter(doc => doc.keywords.some(edge => edge.term === keyword)), keyword).slice(0, 3)
    : [], [index, keyword])
  const data = result.status === 'ready' ? result.data : null
  const pageCount = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1
  return <>
    <header className="e2-reg-head">
      <div><h2>证据批注</h2><p>{resolved.label}{resolved.value && <> · {resolved.value}</>}
        {resolved.aliasSource && <> · <a href={resolved.aliasSource} target="_blank" rel="noreferrer">名称出处</a></>}</p></div>
      {data && <p className="e2-reg-count" role="status"><strong>{data.total}</strong> 篇馆藏</p>}
    </header>
    {result.status === 'loading' && <p role="status">正在调阅已发布馆藏…</p>}
    {result.status === 'error' && <div className="e2-reg-state" role="alert"><p>{result.message}</p>
      <button onClick={result.retry}>重试馆藏查询</button></div>}
    {data && <>
      {current.record && !data.items.some(doc => doc.id === current.record) && <div className="e2-reg-state" role="status">
        当前结果页未收录这条文献。 <button onClick={() => select(null)}>清除文献定位</button></div>}
      {data.total === 0 ? <div className="e2-reg-state"><p>没有找到与当前条件匹配的公开馆藏。</p>
        {query && <button onClick={() => onQuery('')}>查看全部馆藏</button>}</div>
      : <div className="e2-reg-folio"><ol className="e2-reg-list" aria-label="查证命中">
        {data.items.map((doc, position) => {
          const open = current.record === doc.id
          const panel = prefix + '-' + position
          return <li key={doc.id} data-document-id={doc.id} data-open={open || undefined}>
            <button className="e2-reg-toggle" type="button" aria-expanded={open} aria-controls={panel} onClick={() => select(open ? null : doc.id)}>
              <time>{displayDate(doc.publishDate)}</time>
              <span><strong>{doc.title}</strong><small>{doc.sourceName} · {doc.topic}</small></span>
              <ChevronDown size={19} aria-hidden="true" />
            </button>
            <div id={panel} hidden={!open}>{open && <SourceNote doc={doc} index={index} term={keyword}
              onQuery={onQuery} href={readingHref(resolved.scope, doc.id)} />}</div>
          </li>
        })}
      </ol>
        {keyword && related.length > 0 && <RelatedTerms term={keyword} related={related} onQuery={onQuery} />}
      </div>}
      {(pageCount > 1 || current.page > 1) && <nav className="e2-reg-pages" aria-label="分批读取">
        <button disabled={current.page === 1} onClick={() => select(null, Math.min(pageCount, current.page - 1))}>上一批</button>
        <span>第 {current.page} 批 / 共 {pageCount} 批</span>
        <button disabled={current.page >= pageCount} onClick={() => select(null, current.page + 1)}>下一批</button>
      </nav>}
      <footer><a href={readingHref(resolved.scope)}>打开筛选目录 <ArrowRight size={15} aria-hidden="true" /></a></footer>
    </>}
  </>
}

export default function EvidenceRegister({ index, ...props }: RegisterProps & { index: ReturnType<typeof useApi<ResearchIndex>> }) {
  return <section className="e2-register" aria-label="馆藏查证结果">
    {index.status === 'loading' && <p role="status">正在读取馆藏研究索引…</p>}
    {index.status === 'error' && <div role="alert" className="e2-reg-state"><p>{index.message}</p>
      <button onClick={index.retry}>重试研究索引</button></div>}
    {index.status === 'ready' && <Entries key={props.query} {...props} index={index.data} />}
  </section>
}
