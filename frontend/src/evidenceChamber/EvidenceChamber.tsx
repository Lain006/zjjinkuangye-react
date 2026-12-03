import { useEffect, useRef } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Search, X } from 'lucide-react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { useApi } from '../api'
import ExpeditionShell from '../atlas/ExpeditionShell'
import { useStageMotion } from '../stageMotion'
import Space, { type Edit, type Reader } from './Space'
import { coOccurrences, type ResearchDocument, type ResearchIndex } from './model'
import './chamber.css'

function IndexSheet({ view, term, docs, data, query, edit, choose, read }: {
  view:string; term:string; docs:ResearchDocument[]; data:ResearchIndex; query:URLSearchParams; edit:Edit; choose:(t:string)=>void; read:Reader
}) {
  const sheet = useRef<HTMLDialogElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const close = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const dialog = sheet.current
    if (!dialog) return
    const opener = document.activeElement
    dialog.showModal()
    const entry = view === 'terms' ? search.current : close.current
    entry?.focus({preventScroll:true})
    return () => { dialog.close(); if (opener instanceof HTMLElement && opener.isConnected) opener.focus({preventScroll:true}) }
  }, [view])
  const phrase = query.get('q') ?? ''
  const matching = data.keywords.filter(k => k.term.toLocaleLowerCase().includes(phrase.trim().toLocaleLowerCase()))
  const common = view === 'relations' ? coOccurrences(docs,term) : []
  return <dialog className="ec-sheet" ref={sheet} aria-labelledby="ec-sheet-title" onCancel={e => {e.preventDefault();edit({view:null})}}
    onClick={e => {if (e.target === sheet.current) { const box=sheet.current.getBoundingClientRect(); if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) edit({view:null}) }}}>
    <header><div><span>{view === 'terms' ? 'INDEX OF TERMS' : 'EVIDENCE REGISTER'}</span><h2 id="ec-sheet-title">{view === 'terms' ? '研究词索引' : term + '的完整关系'}</h2></div>
      <button ref={close} onClick={() => edit({view:null})} aria-label="合上索引"><X size={20}/></button></header>
    {view === 'terms' ? <>
      <label className="ec-search"><Search size={17}/><input ref={search} value={phrase} maxLength={120}
        onChange={e => edit({q:e.target.value || null},true)} placeholder="输入研究词" aria-label="按名称查找研究词" />
        {phrase && <button onClick={() => {edit({q:null},true); search.current?.focus()}} aria-label="清除搜索"><X size={16}/></button>}</label>
      <p className="ec-desk-note">每篇文献对同一研究词计一次。</p>
      {matching.length ? <ul className="ec-term-list">{matching.map(k => <li key={k.term}><button onClick={() => choose(k.term)} aria-current={k.term === term ? 'true' : undefined}>
        <strong>{k.term}</strong><span>{k.count} 篇 <ArrowRight size={14}/></span></button></li>)}</ul>
        : <div className="ec-empty"><p>没有与“{phrase}”匹配的研究词。</p><button onClick={() => edit({q:null},true)}>清除搜索</button></div>}
    </> : <>
      <h3>编目文献 <span>{docs.length} 篇</span></h3>
      <ul className="ec-related-list">{docs.map(d => <li key={d.id}><button onClick={() => edit({view:null,doc:d.id,edge:null})}>
        <span>{d.title}</span><ArrowUpRight size={16}/></button><small>{d.sourceName} · {d.publishDate?.slice(0,10) ?? '日期未记录'}</small></li>)}</ul>
      <Link className="ec-sheet-read" to={read()}><BookOpen size={15}/> 打开筛选目录 <ArrowRight size={14}/></Link>
      <h3>同篇共现词</h3>
      <p className="ec-desk-note">数字为同时编有两个词的文献数。连线表示编目关联，引用须另有原文依据。</p>
      {common.length ? <ul className="ec-term-list">{common.map(([key,count]) => <li key={key}><button onClick={() => choose(key)}>
        <strong>{key}</strong><span>{count} 篇 <ArrowRight size={14}/></span></button></li>)}</ul> : <p>这些文献尚无其他已核实词条。</p>}
    </>}
  </dialog>
}

export default function EvidenceChamber() {
  const api = useApi<ResearchIndex>('/research')
  const [query,setQuery] = useSearchParams()
  const loc = useLocation()
  const motion = useStageMotion()
  const data = api.status === 'ready' ? api.data : null
  const selected = query.get('term') || data?.keywords[0]?.term || ''
  const word = data?.keywords.find(k => k.term === selected)
  const docs = data?.documents.filter(d => d.keywords.some(k => k.term === selected)) ?? []
  const view = query.get('view')
  const edit: Edit = (patch, replace = false) => {
    const next = new URLSearchParams(query)
    Object.entries(patch).forEach(([key, val]) => { if (val == null) next.delete(key); else next.set(key,val) })
    if (next.toString() !== query.toString()) setQuery(next,{ replace, preventScrollReset:true })
  }
  function choose(term:string) { edit({term,doc:null,edge:null,view:null,page:null}) }
  const read: Reader = id => {
    const back = new URLSearchParams(loc.search)
    if (!back.has('term') && selected) back.set('term',selected)
    const params = new URLSearchParams({catalog:'1',keyword:selected,researchReturn:'/research?' + back.toString()})
    if (id) params.set('record',id)
    return '/documents?' + params.toString()
  }
  // Keep the current term next to the terms it actually shares documents with.
  const nearby = coOccurrences(docs,selected).slice(0,3).map(([t]) => t)
  const popular = data?.keywords.filter(k => k.term !== selected && !nearby.includes(k.term)).map(k => k.term) ?? []
  const switches = [selected,...nearby,...popular].filter(Boolean).slice(0,4)
  return <ExpeditionShell surface="research" position="第四站 · 证据研究室">
    <article className="ec-manuscript" aria-labelledby="ec-title">
      <header className="ec-mast">
        <div className="ec-identity"><span className="ec-en">The Evidence Chamber</span><h1 id="ec-title">证据研究室</h1></div>
        <div className="ec-register"><span className="ec-plate-sign">Plate IV</span>
          <button onClick={() => edit({view:'terms'})} disabled={!data} aria-haspopup="dialog"><Search size={16}/> 研究词索引</button></div>
      </header>
      <nav className="ec-termstrip" aria-label="切换研究词">
        <span>研究词</span>
        {switches.map(t => <button key={t} aria-pressed={selected === t} onClick={() => choose(t)}>{t}</button>)}
      </nav>
      {data && word && <Space term={selected} documents={docs} query={query} edit={edit} read={read}
        still={motion !== 'running'} onRelations={() => edit({view:'relations',edge:null})}/>}
      {(!data || !word) && <div className="ec-unavailable">
        <div className="ec-terrain" aria-hidden="true"/>
        <section role={api.status === 'error' ? 'alert' : 'status'}>
          {api.status === 'loading' ? <h2>正在读取馆藏编目…</h2> : api.status === 'error' ? <>
            <h2>暂时无法读取研究词</h2><p>{api.message}</p><button onClick={api.retry}>重新读取</button></> : <>
            <h2>{data?.keywords.length ? '未找到该研究词' : '尚无可公开的研究词'}</h2>
            {data && data.keywords.length > 0 && <button onClick={() => choose(data.keywords[0].term)}><ArrowLeft size={15}/> 返回已编目研究词</button>}</>}
        </section></div>}
      {data && (view === 'terms' || view === 'relations' && word) &&
        <IndexSheet view={view} term={selected} docs={docs} data={data} query={query} edit={edit} choose={choose} read={read}/>}
    </article>
  </ExpeditionShell>
}
