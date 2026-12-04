import { ArrowDownRight, ArrowRight, ArrowUpRight, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { KeywordEvidence, ResearchDocument } from '../../../backend/src/research'
import { displayDate, publicSource } from '../api'
import type { Catalogue, Entry, Pair, Territory } from './graphIndex'

type Props = {
  catalogue: Catalogue
  territory?: Territory
  group?: string
  matches: { entry: Entry; count: number }[]
  word?: Entry
  neighborCount: number
  pair?: Pair
  shared: ResearchDocument[]
  record?: ResearchDocument
  documents: ResearchDocument[]
  chooseTerm: (term: string, record?: string) => void
  chooseRecord: (id: string) => void
  openRelations: () => void
  close: () => void
  read: (id: string) => string
  lensUrl?: string
}

function EvidenceSource({ edge }: { edge: KeywordEvidence }) {
  const href = publicSource(edge.sourceUrl)
  return <div className="rp-basis">
    <strong>{edge.term} · {edge.kind === 'legacy-index' ? '原课程编目' : '已核原文索引'}</strong>
    <p>{edge.basis}</p>
    {href
      ? <a className="rp-link" href={href} target="_blank" rel="noreferrer">{edge.locator}<ArrowUpRight size={13} aria-hidden /></a>
      : <small>{edge.locator}</small>}
  </div>
}

function DocumentList({ items, choose }: { items: ResearchDocument[]; choose: (id: string) => void }) {
  return <ul className="rp-record-list">
    {items.map(doc => <li key={doc.id} data-document-id={doc.id}>
      <button type="button" onClick={() => choose(doc.id)}>
        <span>{doc.title}</span><ArrowDownRight size={15} aria-hidden />
      </button>
      <small>{doc.sourceName} · {displayDate(doc.publishDate)}</small>
    </li>)}
  </ul>
}

export default function ResearchMargin({
  catalogue, territory, group, matches, word, neighborCount, pair, shared, record, documents,
  chooseTerm, chooseRecord, openRelations, close, read, lensUrl,
}: Props) {
  const title = record ? '证据手记' : pair ? '共同文献' : word ? '编目文献' : territory ? '主题词目' : '读图索引'
  const panel = record ? 'record' : pair ? 'pair' : word ? 'term' : territory ? 'topic' : 'overview'
  const count = pair ? shared.length : word ? documents.length : territory ? matches.length : undefined
  const sharedTopics = pair ? catalogue.words.get(pair.a)?.topics.filter(
    ({ topic }) => catalogue.words.get(pair.b)?.topics.some(item => item.topic === topic),
  ) ?? [] : []
  const crossTopic = catalogue.terms.filter(entry => entry.topics.length > 1)
    .sort((a, b) => b.topics.length - a.topics.length || b.count - a.count).slice(0, 4)
  const basis = pair ? [pair.a, pair.b] : [word?.term ?? '']
  const preview = record?.excerpt || record?.summary
  const sourced = record && publicSource(record.evidenceSourceUrl ?? record.sourceUrl)

  return <aside className="rp-margin" aria-labelledby="rp-margin-title" data-panel={panel}>
    <header className="rp-margin-head">
      <h2 id="rp-margin-title" tabIndex={-1}>{title}</h2>
      {!record && count !== undefined && <small>{count} {panel === 'topic' ? '词' : '篇'}</small>}
      {(pair || record) && <button type="button" className="rp-close" onClick={close}
        aria-label={record ? '合上证据手记' : '关闭共同文献'}><X size={18} aria-hidden /></button>}
    </header>
    <div className="rp-margin-body" key={panel + (record?.id ?? '')}>
      {record ? <div className="rp-record">
        <h3>{record.title}</h3>
        <p className="rp-annotation">{record.sourceName} · {displayDate(record.publishDate)}<br />{record.topic}</p>
        <div className="rp-reading">
          <Link className="rp-ink-action" to={read(record.id)}>阅读文献正文<ArrowUpRight size={15} aria-hidden /></Link>
          {lensUrl && <a className="rp-link" href={lensUrl}>用证据透镜查阅<ArrowUpRight size={14} aria-hidden /></a>}
        </div>
        {preview && <>
          <blockquote>{preview}</blockquote>
          <p className="rp-annotation">{record.excerpt ? '馆藏正文摘录' : '馆藏摘要'}{record.evidenceLocator ? ` · ${record.evidenceLocator}` : ''}</p>
        </>}
        {sourced && <a className="rp-link" href={sourced} target="_blank" rel="noreferrer">查看原始出处<ArrowUpRight size={14} aria-hidden /></a>}
        {record.keywords.some(edge => basis.includes(edge.term)) && <details className="rp-disclose">
          <summary>{pair ? '核对两词的编目依据' : '查阅本词的编目依据'}</summary>
          {record.keywords.filter(edge => basis.includes(edge.term)).map(edge => <EvidenceSource key={edge.term} edge={edge} />)}
        </details>}
        <details className="rp-disclose">
          <summary>本篇其他研究词</summary>
          <ul className="rp-index-rows">{record.keywords.filter(edge => edge.term !== word?.term).map(({ term }) =>
            <li key={term}><button type="button" onClick={() => chooseTerm(term, record.id)}>{term}<ArrowRight size={14} aria-hidden /></button></li>
          )}</ul>
        </details>
      </div> : pair ? <>
        <div className="rp-pair-terms" aria-label="共同文献的研究词">
          <button type="button" onClick={() => chooseTerm(pair.a)}>{pair.a}</button>
          <span aria-hidden="true" />
          <button type="button" onClick={() => chooseTerm(pair.b)}>{pair.b}</button>
        </div>
        <p className="rp-annotation">{word ? '全馆' : group || territory?.topic || '全馆'} · 下列文献同时编有两个词。</p>
        <p className="rp-shared-topics">共同主题 <span>{sharedTopics.length ? sharedTopics.map(item => item.topic).join('、') : '无'}</span></p>
        {shared.length ? <ul className="rp-record-list">
          {shared.map(doc => <li key={doc.id} data-document-id={doc.id}>
            <Link to={read(doc.id)}><span>{doc.title}</span><ArrowUpRight size={15} aria-hidden /></Link>
            <small>{doc.sourceName} · {displayDate(doc.publishDate)}</small>
            <details className="rp-disclose">
              <summary>核对两词的编目依据</summary>
              {doc.keywords.filter(edge => basis.includes(edge.term)).map(edge => <EvidenceSource key={edge.term} edge={edge} />)}
            </details>
          </li>)}
        </ul> : <p className="rp-annotation">当前范围内暂无共同文献。</p>}
      </> : word ? <>
        <p className="rp-annotation">所属主题</p>
        <ul className="rp-topic-summary">{word.topics.map(item => <li key={item.topic}>{item.topic}<small>{item.count} 篇</small></li>)}</ul>
        {neighborCount === 0 && <p className="rp-annotation">这些文献暂无可共同查证的其他研究词。</p>}
        <button type="button" className="rp-inline-action" onClick={openRelations}>
          全部关系 <small>{neighborCount} 个共现词</small><ArrowRight size={15} aria-hidden />
        </button>
        <DocumentList items={documents} choose={chooseRecord} />
      </> : territory ? <>
        <p className="rp-annotation">{documents.length} 篇编目文献</p>
        {matches.length > 0 && <ul className="rp-index-rows">{matches.map(({ entry, count: scopeCount }) =>
          <li key={entry.term}><button type="button" onClick={() => chooseTerm(entry.term)}>
            <span>{entry.term}</span><small>{scopeCount} 篇<ArrowRight size={13} aria-hidden /></small>
          </button></li>
        )}</ul>}
      </> : <>
        <dl className="rp-total">
          <div><dt>合规主题</dt><dd>{catalogue.topics.length}</dd></div>
          <div><dt>研究词</dt><dd>{catalogue.terms.length}</dd></div>
          <div><dt>编目文献</dt><dd>{catalogue.documents.length}</dd></div>
        </dl>
        <p className="rp-instruction">{catalogue.terms.length ? '打开主题区域查找研究词。沿朱砂线查看同时编有两个词的文献。' : '尚无可公开的研究词。'}</p>
        {crossTopic.length > 0 && <>
          <h3 className="rp-margin-subhead">跨主题研究词</h3>
          <ul className="rp-index-rows">{crossTopic.map(entry => <li key={entry.term}>
            <button type="button" onClick={() => chooseTerm(entry.term)}><span>{entry.term}</span>
              <small>{entry.topics.length} 个主题<ArrowRight size={13} aria-hidden /></small>
            </button>
          </li>)}</ul>
        </>}
      </>}
    </div>
  </aside>
}
