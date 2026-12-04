import { useEffect, useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Search, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { displayDate, publicSource } from '../api'
import { topicOptions, type Topic } from '../../../backend/src/topics'
import type { KeywordEvidence } from '../../../backend/src/research'
import type { ResearchDocument } from './model'
import type { Edit, Reader } from './Space'
import { coOccurrences, commonDocuments, findTerms } from './termIndex'

export default function IndexSheet({ lensLink, view, term, docs, entries, query, edit, choose, read, fullText, queryTopic, compare, indexButton }: {
  lensLink: ReactNode
  view: string
  term: string
  docs: ResearchDocument[]
  entries: Parameters<typeof findTerms>[0]
  query: URLSearchParams
  edit: Edit
  choose: (term: string) => void
  read: Reader
  fullText: (q: string) => string
  queryTopic?: Topic
  compare: (term: string) => void
  indexButton: RefObject<HTMLButtonElement | null>
}) {
  const sheet = useRef<HTMLDialogElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const close = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const dialog = sheet.current
    if (!dialog) return
    const opener = document.activeElement
    const fallback = indexButton.current
    dialog.showModal()
    return () => {
      dialog.close()
      if (opener instanceof HTMLElement && opener.isConnected && opener !== document.body) opener.focus({ preventScroll: true })
      else fallback?.focus({ preventScroll: true })
    }
  }, [indexButton])
  useLayoutEffect(() => {
    sheet.current?.scrollTo({top:0, behavior:'instant'})
  }, [view, queryTopic])
  useEffect(() => {
    const entry = view === 'terms' ? search.current : close.current
    entry?.focus({preventScroll:true})
  }, [view])

  const phrase = query.get('q') ?? ''
  const searching = phrase.trim().length > 0
  const termView = view === 'terms'
  const pairView = view === 'pair'
  const pair = entries.find(entry => entry.term === query.get('pair') && entry.term !== term)
  const pairedDocs = pair ? commonDocuments(docs, pair.term) : []
  const matching = termView && (searching || queryTopic) ? findTerms(entries, phrase, queryTopic) : []
  const common = view === 'relations' ? coOccurrences(docs,term) : []
  const activeEntry = entries.find(entry => entry.term === term)
  const title = termView ? '研究词索引' : pairView ? '共同文献' : term + '的完整关系'
  function closeSheet() { edit({view:null,pair:null}) }
  function renderDocuments(items: ResearchDocument[], pairedTerm?: string) {
    return <ul className="ec-related-list">{items.map(doc => <li key={doc.id} data-document-id={doc.id}>
      {pairedTerm ? <Link className="ec-pair-reader" to={read(doc.id)}>{doc.title}<ArrowUpRight size={15}/></Link>
        : <button onClick={() => edit({view:null,doc:doc.id,edge:null})}><span>{doc.title}</span><ArrowUpRight size={16}/></button>}
      <small>{doc.sourceName} · {displayDate(doc.publishDate)} · {doc.topic}</small>
      {pairedTerm && <details className="ec-basis-details"><summary>核对两词的编目依据</summary>
        {doc.keywords.filter(edge => edge.term === term || edge.term === pairedTerm).map(edge => <Attribution key={edge.term} edge={edge}/>)}
      </details>}
    </li>)}</ul>
  }

  return <dialog className="ec-sheet ec-register-sheet" ref={sheet} aria-labelledby="ec-sheet-title"
    onCancel={event => {event.preventDefault();closeSheet()}}
    onClick={event => {
      if (event.target !== sheet.current) return
      const box = sheet.current.getBoundingClientRect()
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) closeSheet()
    }}>
    <header><h2 id="ec-sheet-title">{title}</h2>
      <button ref={close} onClick={closeSheet} aria-label="合上索引"><X size={20}/></button></header>
    {lensLink}
    {termView ? <>
      <div className="ec-search">
        <Search size={17} aria-hidden/>
        <input ref={search} value={phrase} maxLength={120} onChange={event => edit({q:event.target.value || null},true)}
          placeholder={queryTopic ? '在本主题查找研究词' : '跨主题查找编目词或核实简称'} aria-label="按名称查找研究词"/>
        {phrase && <button onClick={() => {edit({q:null},true);search.current?.focus()}} aria-label="清除搜索"><X size={16}/></button>}
      </div>
      {searching || queryTopic ? <>
        <label className="ec-topic-select">检索范围
          <select value={queryTopic ?? ''} onChange={event => edit({indexTopic:event.target.value || null})}>
            <option value="">全部主题</option>
            {topicOptions.map(topic => <option key={topic}>{topic}</option>)}
          </select>
        </label>
        <p className="ec-desk-note" role="status">{matching.length ? `${matching.length} 个研究词 · 按${queryTopic ? '本主题' : '全馆'}关联文献数排序`
          : searching ? `没有与“${phrase}”匹配的研究词。` : '此主题暂未收录研究词。'}</p>
        {matching.length > 0 && <ul className="ec-term-list ec-index-results">{matching.map(entry => <li key={entry.term} data-research-term={entry.term}>
          <button onClick={() => choose(entry.term)} aria-current={entry.term === term ? 'true' : undefined}>
            <strong>{entry.term}</strong><span>{entry.scopeCount} 篇 <ArrowRight size={14}/></span></button>
          <p className="ec-term-topics">{entry.topics.map(topic => topic.topic).join('／')}
            {queryTopic && entry.scopeCount !== entry.count && <> · 全馆 {entry.count} 篇</>}</p>
          {searching && <p className="ec-match">{entry.kind === 'exact' ? '精确编目词' : entry.alias
            ? <><span>别名匹配 · {entry.alias.name}</span> · <a href={entry.alias.source} target="_blank" rel="noreferrer">名称出处</a></>
            : '编目词名称包含检索词'}</p>}
        </li>)}</ul>}
        {searching && <Link className="ec-sheet-read" to={fullText(phrase.trim())}><BookOpen size={15}/> 到馆藏检索全文 <ArrowRight size={14}/></Link>}
        {searching && <p className="ec-desk-note">全文检索包含正文摘录及其他馆藏字段，结果使用馆藏搜索口径。</p>}
      </> : <ul className="ec-term-list ec-topic-register" aria-label="七个合规主题">
        {topicOptions.map(topic => <li key={topic}><button onClick={() => edit({indexTopic:topic})}>
          <strong>{topic}</strong><span>{entries.filter(entry => entry.topics.some(item => item.topic === topic)).length} 词 <ArrowRight size={14}/></span>
        </button></li>)}
      </ul>}
    </> : pairView ? <>
      <button className="ec-pair-back" onClick={() => edit({view:'relations',pair:null})}><ArrowLeft size={15}/> 返回完整关系</button>
      {pair && pairedDocs.length ? <>
        <div className="ec-pair-tally">
          <span>{term}<strong>{docs.length} 篇</strong><small>{activeEntry?.topics.map(item => item.topic).join('／')}</small></span>
          <span>{pair.term}<strong>{pair.count} 篇</strong><small>{pair.topics.map(item => item.topic).join('／')}</small></span>
        </div>
        <h3>共同文献 <span>{pairedDocs.length} 篇</span></h3>
        <p className="ec-desk-note">下列文献同时编有两个词。逐篇可查课程编目或原文位置。引用关系须有原文引证。</p>
        {renderDocuments(pairedDocs, pair.term)}
        <button className="ec-pair-back" onClick={() => choose(pair.term)}>聚焦{pair.term} <ArrowRight size={15}/></button>
      </> : <p>当前两个研究词没有可查的共同文献。</p>}
    </> : <>
      <p className="ec-desk-note">所属主题 · {activeEntry?.topics.map(item => `${item.topic}（${item.count} 篇）`).join('／')}</p>
      <h3>编目文献 <span>{docs.length} 篇</span></h3>
      {renderDocuments(docs)}
      <Link className="ec-sheet-read" to={read()}><BookOpen size={15}/> 打开筛选目录 <ArrowRight size={14}/></Link>
      <h3>同篇共现词</h3>
      <p className="ec-desk-note">共同文献表示同篇编目。同主题来自馆藏分类，别名来自词名出处，引用须另有原文引证。</p>
      {common.length ? <ul className="ec-term-list ec-relation-register">{common.map(([key,count]) => <li key={key}>
        <button onClick={() => choose(key)}><strong>{key}</strong></button>
        <button onClick={() => compare(key)} aria-label={`查看与${key}的共同文献 ${count} 篇`}><span>{count} 篇<ArrowRight size={14}/></span></button>
      </li>)}</ul> : <p>这些文献尚无其他已核实词条。</p>}
    </>}
  </dialog>
}

function Attribution({edge}: {edge: KeywordEvidence}) {
  const source = publicSource(edge.sourceUrl)
  return <section className="ec-pair-source">
    <strong>{edge.term} · {edge.kind === 'legacy-index' ? '原课程编目' : '已核原文索引'}</strong>
    <p>{edge.basis}</p>
    {source ? <a href={source} target="_blank" rel="noreferrer">{edge.locator} <ArrowUpRight size={13}/></a> : <small>{edge.locator}</small>}
  </section>
}
