import { useEffect, useRef } from 'react'
import { displayDate, publicSource, type Analytics, type ComplianceDocument, type DocumentList, type Tally, useApi, withQuery } from '../../api'
import { regionPosition, type AtlasSite } from './catalogue'
import type { AtlasRelation } from './relations'
import type { AtlasRisk, RiskRecord } from './risk'

export type EvidenceFilter={q:string;region:string;topic:string;sourceType:string;dateFrom:string;dateTo:string}

export function evidenceParams(filter:EvidenceFilter){
  const query=new URLSearchParams()
  if(filter.q.trim())query.set('q',filter.q.trim())
  if(filter.region)query.set('region',filter.region)
  for(const key of ['topic','sourceType','dateFrom','dateTo'] as const)if(filter[key])query.set(key,filter[key])
  return query
}

function ApiRecord({id}:{id:string}){
  const result=useApi<ComplianceDocument>('/documents/'+encodeURIComponent(id))
  const risk=useApi<{record:RiskRecord|null}>('/atlas/risk/'+encodeURIComponent(id))
  if(result.status==='loading')return <p role="status">读取核对页…</p>
  if(result.status==='error')return <p role="alert">{result.message} <button onClick={result.retry}>重试</button></p>
  const record=result.data
  const link=publicSource(record.evidenceSourceUrl??record.sourceUrl)
  return <div className="atlas-record-expanded">
    {record.summary&&<p>{record.summary}</p>}
    {record.excerpt&&<blockquote>{record.excerpt}</blockquote>}
    {record.evidenceLocator&&<p>出处位置 · {record.evidenceLocator}</p>}
    {record.analysis&&<p>整理说明 · {record.analysis}</p>}
    <section className="atlas-course-record" aria-label="历史课程标签">
      <p>正式企业风险 · 未评估</p>
      {risk.status==='error'&&<p>课程标签读取失败 <button onClick={risk.retry}>重试</button></p>}
      {risk.status==='ready'&&(risk.data.record?<CourseRecord record={risk.data.record}/>:<p>此文献无匹配的历史标签。</p>)}
    </section>
    <div className="atlas-evidence-links">
      {!import.meta.env.VITE_ATLAS_STANDALONE&&
        <a href={'/documents/'+encodeURIComponent(id)} target="_blank" rel="noreferrer">完整文献 ↗</a>}
      {link&&<a href={link} target="_blank" rel="noreferrer">打开原始出处 ↗</a>}
    </div>
  </div>
}

function CourseRecord({record}:{record:RiskRecord}){
  const oldSource=publicSource(record.originalSourceUrl)
  return <>
    <p>课程标签 · {record.level} · 四维得分 {record.score}</p>
    <p>{record.rationale}</p>
    <p>法律 {record.legal} · 财务 {record.financial} · 运营 {record.operational} · 声誉 {record.reputation}</p>
    <small>旧编目 {record.originalRegion} / {record.originalCountry} · {record.originalPublishDate??'原日期未记录'} · 旧 ID {record.legacyId}</small>
    {oldSource&&<p><a href={oldSource} target="_blank" rel="noreferrer">旧稿原始出处 ↗</a></p>}
  </>
}

type EvidenceProps={
  filter:EvidenceFilter
  summary:Analytics|undefined
  regions:Tally[]
  sourceTypes:Tally[]
  risk:AtlasRisk|undefined
  relation:AtlasRelation|null
  site:AtlasSite|undefined
  page:number
  selected:string
  onFilter:(patch:Partial<EvidenceFilter>)=>void
  onPage:(page:number)=>void
  onSelected:(id:string)=>void
  onClose:()=>void
}

export function EvidenceDesk({filter,summary,regions,sourceTypes,risk,relation,site,page,selected,onFilter,onPage,onSelected,onClose}:EvidenceProps){
  const heading=useRef<HTMLHeadingElement>(null)
  useEffect(()=>{heading.current?.focus({preventScroll:true})},[])
  const params=evidenceParams(filter)
  params.set('page',String(page));params.set('pageSize','6')
  const results=useApi<DocumentList>(withQuery('/documents',params))
  const evidence=site?.evidence.filter(item=>(!filter.dateFrom||(item.date&&item.date>=filter.dateFrom))&&(!filter.dateTo||(item.date&&item.date<=filter.dateTo))&&
    (!filter.q||[item.title,item.summary,item.institution].some(text=>text.toLowerCase().includes(filter.q.trim().toLowerCase()))))
  const years=Array.from(new Set([...(summary?.months??[]).map(item=>item.label.slice(0,4)),
    ...(site?.evidence??[]).flatMap(item=>item.date?[item.date.slice(0,4)]:[])])).sort().reverse()
  const year=years.find(y=>filter.dateFrom===y+'-01-01'&&filter.dateTo===y+'-12-31')??''
  const unlocated=regions.filter(item=>!regionPosition(item.label))
  const tally=risk?.overall
  return <aside className="atlas-index" aria-label="证据索引">
    <header><div><span>FIELD REGISTER</span><h2 ref={heading} tabIndex={-1}>证据索引</h2></div><button onClick={onClose} aria-label="收起证据索引">关闭</button></header>
    <label className="atlas-search">文献检索<input value={filter.q} maxLength={160} placeholder="标题、来源或正文关键词"
      onChange={event=>onFilter({q:event.target.value})}/></label>
    <div className="atlas-filter-row">
      <label>地区<select aria-label="地区" value={filter.region} onChange={event=>onFilter({region:event.target.value})}>
        <option value="">全部地区</option>
        {Array.from(new Set([...regions.map(item=>item.label),filter.region])).filter(Boolean).map(label=>
          <option key={label}>{label}</option>)}
      </select></label>
      <label>发布年份<select aria-label="发布年份" value={year} onChange={event=>{
        const value=event.target.value
        onFilter({dateFrom:value?value+'-01-01':'',dateTo:value?value+'-12-31':''})
      }}>
        <option value="">全部年份</option>
        {years.map(year=><option key={year}>{year}</option>)}
      </select></label>
      <label>主题<select aria-label="主题" value={filter.topic} onChange={event=>onFilter({topic:event.target.value})}>
        <option value="">全部主题</option>
        {summary?.topics.map(item=><option key={item.label}>{item.label}</option>)}
      </select></label>
      <label>来源类型<select aria-label="来源类型" value={filter.sourceType} onChange={event=>onFilter({sourceType:event.target.value})}>
        <option value="">全部来源</option>
        {sourceTypes.map(item=><option key={item.label}>{item.label}</option>)}
      </select></label>
      <label>起始日期<input type="date" max={filter.dateTo||undefined} value={filter.dateFrom}
        onChange={event=>onFilter({dateFrom:event.target.value})}/></label>
      <label>结束日期<input type="date" min={filter.dateFrom||undefined} value={filter.dateTo}
        onChange={event=>onFilter({dateTo:event.target.value})}/></label>
    </div>
    {!import.meta.env.VITE_ATLAS_STANDALONE&&<a className="atlas-library-link"
      href={withQuery('/documents',new URLSearchParams([...evidenceParams(filter),['mode','research']]))}>以同一条件打开文献库 ↗</a>}

    {unlocated.length>0&&<details className="atlas-index-group atlas-index-directory">
      <summary>全球、跨区域及未定位馆藏 · {unlocated.length} 类</summary>
      {unlocated.map(item=><button type="button" key={item.label} aria-pressed={filter.region===item.label}
        onClick={()=>onFilter({region:item.label})}>{item.label} · {item.count}</button>)}
    </details>}

    {relation&&<section className="atlas-index-group" aria-label="跨境业务关系">
      <h3>{relation.title}</h3>
      <p className="atlas-index-note">资本业务关联 · {relation.date} · 航运路径未知</p>
      <p>{relation.summary}</p>
      <a href={relation.url} target="_blank" rel="noreferrer">{relation.institution} · {relation.locator} ↗</a>
    </section>}

    {site&&<section aria-label="矿区专属来源" className="atlas-index-group">
      <h3>{site.label} · 原始来源</h3>
      <p className="atlas-index-note">单独核对的公开材料，不计入下方馆藏数量。</p>
      {evidence?.length===0&&<p>当前筛选没有矿区来源。</p>}
      {evidence?.map(item=><article key={item.id} className="atlas-record">
        <span>{item.institution} · {item.date??'披露页未标日期'}</span>
        <h4><a href={item.url} target="_blank" rel="noreferrer">{item.title} ↗</a></h4>
        <p>{item.summary}</p>
      </article>)}
    </section>}

    <section aria-label="已发布馆藏文献" className="atlas-index-group">
      <h3>{filter.region||'全球'} · 已发布馆藏</h3>
      {results.status==='loading'&&<p role="status">查阅发布目录…</p>}
      {results.status==='error'&&<p role="alert">{results.message} <button onClick={results.retry}>重试</button></p>}
      {results.status==='ready'&&<>
        <p className="atlas-index-note">{results.data.total} 条发布文献 · 正式企业风险未评估</p>
        {tally&&<details className="atlas-index-group atlas-risk-summary" open>
          <summary>历史课程风险 · {tally.tagged} 条有标签</summary>
          <p>高 {tally.high} · 中 {tally.medium} · 低 {tally.low} · 未评估 {tally.unassessed}</p>
          <p>地图指数 {tally.mapIndex??'未评估'} · 四维平均 {tally.courseScore??'未评估'}</p>
          <small>法律 30% · 财务 25% · 运营 25% · 声誉 20%。分数来自历史课程模型。</small>
        </details>}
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
