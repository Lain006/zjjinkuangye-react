import { useEffect, useRef } from 'react'
import { displayDate, publicSource, type Analytics, type ComplianceDocument, type DocumentList, type Tally, useApi, withQuery } from '../../api'
import type { AtlasSite } from './catalogue'

export type EvidenceFilter={q:string;year:string;region:string}

export function evidenceParams(filter:EvidenceFilter){
  const query=new URLSearchParams()
  if(filter.q.trim())query.set('q',filter.q.trim())
  if(filter.region)query.set('region',filter.region)
  if(filter.year){query.set('dateFrom',filter.year+'-01-01');query.set('dateTo',filter.year+'-12-31')}
  return query
}

function ApiRecord({id}:{id:string}){
  const result=useApi<ComplianceDocument>('/documents/'+encodeURIComponent(id))
  if(result.status==='loading')return <p role="status">读取核对页…</p>
  if(result.status==='error')return <p role="alert">{result.message} <button onClick={result.retry}>重试</button></p>
  const record=result.data
  const link=publicSource(record.evidenceSourceUrl??record.sourceUrl)
  return <div className="atlas-record-expanded">
    {record.summary&&<p>{record.summary}</p>}
    {record.excerpt&&<blockquote>{record.excerpt}</blockquote>}
    {record.evidenceLocator&&<p>出处位置 · {record.evidenceLocator}</p>}
    {record.analysis&&<p>整理说明 · {record.analysis}</p>}
    <div className="atlas-evidence-links">
      {!import.meta.env.VITE_ATLAS_STANDALONE&&
        <a href={'/documents/'+encodeURIComponent(id)} target="_blank" rel="noreferrer">完整文献 ↗</a>}
      {link&&<a href={link} target="_blank" rel="noreferrer">打开原始出处 ↗</a>}
    </div>
  </div>
}

type EvidenceProps={
  filter:EvidenceFilter
  summary:Analytics|undefined
  regions:Tally[]
  site:AtlasSite|undefined
  page:number
  selected:string
  onFilter:(patch:Partial<EvidenceFilter>)=>void
  onPage:(page:number)=>void
  onSelected:(id:string)=>void
  onClose:()=>void
}

export function EvidenceDesk({filter,summary,regions,site,page,selected,onFilter,onPage,onSelected,onClose}:EvidenceProps){
  const heading=useRef<HTMLHeadingElement>(null)
  useEffect(()=>{heading.current?.focus({preventScroll:true})},[])
  const params=evidenceParams(filter)
  params.set('page',String(page));params.set('pageSize','6')
  const results=useApi<DocumentList>(withQuery('/documents',params))
  const evidence=site?.evidence.filter(item=>(!filter.year||item.date.startsWith(filter.year))&&
    (!filter.q||[item.title,item.summary,item.institution].some(text=>text.toLowerCase().includes(filter.q.trim().toLowerCase()))))
  const years=Array.from(new Set([...(summary?.months??[]).map(item=>item.label.slice(0,4)),
    ...(site?.evidence??[]).map(item=>item.date.slice(0,4))])).sort().reverse()
  return <aside className="atlas-index" aria-label="证据索引">
    <header><div><span>FIELD REGISTER</span><h2 ref={heading} tabIndex={-1}>证据索引</h2></div><button onClick={onClose} aria-label="收起证据索引">关闭</button></header>
    <label className="atlas-search">文献检索<input value={filter.q} maxLength={160} placeholder="标题、来源或正文关键词"
      onChange={event=>onFilter({q:event.target.value})}/></label>
    <div className="atlas-filter-row">
      <label>地区<select value={filter.region} onChange={event=>onFilter({region:event.target.value})}>
        <option value="">全部地区</option>
        {Array.from(new Set([...regions.map(item=>item.label),filter.region])).filter(Boolean).map(label=>
          <option key={label}>{label}</option>)}
      </select></label>
      <label>发布年份<select value={filter.year} onChange={event=>onFilter({year:event.target.value})}>
        <option value="">全部年份</option>
        {years.map(year=><option key={year}>{year}</option>)}
      </select></label>
    </div>

    {site&&<section aria-label="矿区专属来源" className="atlas-index-group">
      <h3>{site.label} · 原始来源</h3>
      <p className="atlas-index-note">单独核对的公开材料，不计入下方馆藏数量。</p>
      {evidence?.length===0&&<p>当前筛选没有矿区来源。</p>}
      {evidence?.map(item=><article key={item.id} className="atlas-record">
        <span>{item.institution} · {item.date}</span>
        <h4><a href={item.url} target="_blank" rel="noreferrer">{item.title} ↗</a></h4>
        <p>{item.summary}</p>
      </article>)}
    </section>}

    <section aria-label="已发布馆藏文献" className="atlas-index-group">
      <h3>{filter.region||'全球'} · 已发布馆藏</h3>
      {results.status==='loading'&&<p role="status">查阅发布目录…</p>}
      {results.status==='error'&&<p role="alert">{results.message} <button onClick={results.retry}>重试</button></p>}
      {results.status==='ready'&&<>
        <p className="atlas-index-note">{results.data.total} 条发布文献 · 风险等级尚无可核验字段</p>
        {!results.data.total&&<p>当前条件下没有馆藏记录。</p>}
        {results.data.items.map(item=><article className="atlas-record" key={item.id}>
          <span>{item.sourceName} · {displayDate(item.publishDate)}</span>
          <h4><button aria-expanded={selected===item.id} onClick={()=>onSelected(selected===item.id?'':item.id)}>{item.title}</button></h4>
          {selected===item.id&&<ApiRecord id={item.id}/>}
        </article>)}
        {results.data.total>results.data.pageSize&&<div className="atlas-pagination">
          <button disabled={page<=1} onClick={()=>onPage(page-1)}>上一页</button>
          <span>{page} / {Math.ceil(results.data.total/results.data.pageSize)}</span>
          <button disabled={page*results.data.pageSize>=results.data.total} onClick={()=>onPage(page+1)}>下一页</button>
        </div>}
      </>}
    </section>
  </aside>
}
