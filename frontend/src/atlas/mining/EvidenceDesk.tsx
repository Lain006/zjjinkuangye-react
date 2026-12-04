import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { displayDate, publicSource, type Analytics, type ComplianceDocument, type DocumentList, type Tally, useApi, withQuery } from '../../api'
import { mapRegionLabel, regionPosition, type AtlasSite } from './catalogue'
import type { DocumentRelation } from './documentRelations'
import type { AtlasRelation } from './relations'
import type { AtlasRisk, RiskRecord } from './risk'

export type EvidenceFilter={q:string;region:string;topic:string;category:string;sourceType:string;dateFrom:string;dateTo:string}

export function evidenceParams(filter:EvidenceFilter){
  const query=new URLSearchParams()
  if(filter.q.trim())query.set('q',filter.q.trim())
  if(filter.region)query.set('region',filter.region)
  for(const key of ['topic','category','sourceType','dateFrom','dateTo'] as const)if(filter[key])query.set(key,filter[key])
  return query
}

function ApiRecord({id,library,integrated}:{id:string;library:URLSearchParams;integrated:boolean}){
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
      {integrated?<Link to={withQuery('/documents/'+encodeURIComponent(id),library)}>完整文献 ↗</Link>:
        !import.meta.env.VITE_ATLAS_STANDALONE&&<a href={'/documents/'+encodeURIComponent(id)} target="_blank" rel="noreferrer">完整文献 ↗</a>}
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
    <small>旧编目 {mapRegionLabel(record.originalRegion)} / {mapRegionLabel(record.originalCountry)} · {record.originalPublishDate??'原日期未记录'} · 旧 ID {record.legacyId}</small>
    {oldSource&&<p><a href={oldSource} target="_blank" rel="noreferrer">旧稿原始出处 ↗</a></p>}
  </>
}

type EvidenceProps={
  filter:EvidenceFilter
  summary:Analytics|undefined
  regions:Tally[]|undefined
  sourceTypes:Tally[]
  risk:AtlasRisk|undefined
  openRisk:boolean
  relation:AtlasRelation|null
  documentLink?:DocumentRelation
  related:DocumentRelation[]
  onRelation:(link:DocumentRelation)=>void
  onInvestment:()=>void
  site:AtlasSite|undefined
  onSiteProfile:(site:AtlasSite)=>void
  page:number
  selected:string
  integrated:boolean
  mapReturn:string
  onFilter:(patch:Partial<EvidenceFilter>,replace?:boolean)=>void
  onPage:(page:number)=>void
  onSelected:(id:string)=>void
  onClose:()=>void
}

export function EvidenceDesk({filter,summary,regions,sourceTypes,risk,openRisk,relation,documentLink,related,onRelation,onInvestment,site,onSiteProfile,page,selected,integrated,mapReturn,onFilter,onPage,onSelected,onClose}:EvidenceProps){
  const typing=useRef(false)
  const heading=useRef<HTMLHeadingElement>(null)
  useEffect(()=>{heading.current?.focus({preventScroll:true})},[])
  const library=evidenceParams(filter)
  library.set('catalog','1')
  if(selected)library.set('record',selected)
  if(integrated)library.set('mapReturn',mapReturn)
  const libraryUrl=withQuery('/documents',library)
  const params=evidenceParams(filter)
  params.set('page',String(page));params.set('pageSize','6')
  const results=useApi<DocumentList>(withQuery('/documents',params))
  const years=Array.from(new Set((summary?.months??[]).map(item=>item.label.slice(0,4)))).sort().reverse()
  const year=years.find(y=>filter.dateFrom===y+'-01-01'&&filter.dateTo===y+'-12-31')??''
  const regionOptions=regions??summary?.regions??[]
  const unlocated=regionOptions.filter(item=>!regionPosition(item.label))
  const regionLabel=(item:Tally)=>mapRegionLabel(item.label)+(regions?' · '+item.count+' 条':'')
  const tally=risk?.overall
  const riskNote=useRef<HTMLDetailsElement>(null)
  const riskReady=openRisk && Boolean(tally) && results.status==='ready'
  useEffect(()=>{
    if(riskReady)riskNote.current?.scrollIntoView({block:'nearest',behavior:'instant'})
  },[riskReady])
  return <aside className="mining-evidence-desk" aria-label="证据索引">
    <header><div><span>FIELD REGISTER</span><h2 ref={heading} tabIndex={-1}>证据索引</h2></div><button onClick={onClose} aria-label="收起证据索引">关闭</button></header>
    <label className="atlas-search">文献检索<input value={mapRegionLabel(filter.q)} maxLength={160} placeholder="标题、来源或正文关键词"
      onBlur={()=>{typing.current=false}}
      onChange={event=>{onFilter({q:event.target.value},typing.current);typing.current=true}}/></label>
    <div className="atlas-filter-row">
      <label>地区<select aria-label="地区" value={filter.region} onChange={event=>onFilter({region:event.target.value})}>
        <option value="">全部地区</option>
        {filter.region&&!regionOptions.some(item=>item.label===filter.region)&&
          <option value={filter.region}>{regionLabel({label:filter.region,count:0})}</option>}
        {regionOptions.map(item=><option key={item.label} value={item.label}>{regionLabel(item)}</option>)}
      </select></label>
      <label>发布年份<select aria-label="发布年份" value={year} onChange={event=>{
        const value=event.target.value
        onFilter({dateFrom:value?value+'-01-01':'',dateTo:value?value+'-12-31':''})
      }}>
        <option value="">全部年份</option>
        {years.map(year=><option key={year}>{year}</option>)}
      </select></label>
    </div>
    <details className="atlas-extra-filters" open={Boolean(filter.topic||filter.sourceType||(!year&&(filter.dateFrom||filter.dateTo)))}>
      <summary>主题、来源与日期范围</summary>
      <div className="atlas-filter-row">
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
    </details>
    {filter.category&&<p>旧主题 · {filter.category} <button onClick={()=>onFilter({category:''})}>清除旧主题</button></p>}
    {integrated?<Link className="atlas-library-link" to={libraryUrl}>以同一条件打开文献库 ↗</Link>:
      !import.meta.env.VITE_ATLAS_STANDALONE&&<a className="atlas-library-link" href={libraryUrl}>以同一条件打开文献库 ↗</a>}

    {unlocated.length>0&&<details className="atlas-index-group atlas-index-directory">
      <summary>全球、跨区域及未定位馆藏 · {unlocated.length} 类</summary>
      {unlocated.map(item=><button type="button" key={item.label} aria-pressed={filter.region===item.label}
        onClick={()=>onFilter({region:item.label})}>{regionLabel(item)}</button>)}
    </details>}

    {documentLink && <section className="atlas-index-group" role="region" aria-label="文献关联依据">
      <h3>{mapRegionLabel(documentLink.from)} ↔ {mapRegionLabel(documentLink.to)}</h3>
      <p className="atlas-index-note">共同主题 {documentLink.themes.length} 个 · 涉及 {documentLink.count} 条已发布文献</p>
      {documentLink.themes.map(theme => <div key={theme.topic} className="atlas-theme-evidence">
        <strong>{theme.topic}</strong>
        {[{region:documentLink.from,count:theme.fromCount},{region:documentLink.to,count:theme.toCount}].map(item=>{
          const target=evidenceParams({...filter,region:item.region,topic:theme.topic})
          target.set('catalog','1')
          if(integrated)target.set('mapReturn',mapReturn)
          const href=withQuery('/documents',target)
          const label=mapRegionLabel(item.region)+' · '+item.count+' 条 ↗'
          return integrated?<Link key={item.region} to={href}>{label}</Link>:<a key={item.region} href={href}>{label}</a>
        })}
      </div>)}
    </section>}
    {!documentLink && related.length>0 && <details className="atlas-index-group atlas-index-directory">
      <summary>共同主题关联 · {related.length} 个地区</summary>
      {related.map(link=><button key={link.id} type="button" onClick={()=>onRelation(link)}>
        {mapRegionLabel(link.from===filter.region?link.to:link.from)} · {link.count} 条文献 ↗
      </button>)}
    </details>}
    {!relation && <button className="atlas-investment-index" type="button" onClick={onInvestment}>已核实股权投资关系 ↗</button>}

    {relation&&<section className="atlas-index-group" aria-label="跨境业务关系">
      <h3>{relation.title}</h3>
      <p className="atlas-index-note">已核实股权投资 · {relation.date}</p>
      <p>{relation.summary}</p>
      <p className="atlas-index-note">实际运输航线 · 尚未核实</p>
      <a href={relation.url} target="_blank" rel="noreferrer">{relation.institution} · {relation.locator} ↗</a>
    </section>}

    {site&&<section aria-label="矿区专属来源" className="atlas-index-group">
      <h3>{site.label} · 原始来源</h3>
      <button type="button" aria-haspopup="dialog" onClick={()=>onSiteProfile(site)}>查阅矿区档案 ↗</button>
      <p className="atlas-index-note">矿区独立原始资料 · {site.evidence.length} 份公开材料 · 按当前矿区展示</p>
      {site.evidence.map(item=><article key={item.id} className="atlas-record">
        <span>{item.institution} · {item.date??'披露页未标日期'}</span>
        <h4><a href={item.url} target="_blank" rel="noreferrer">{item.title} ↗</a></h4>
        <p>{item.summary}</p>
      </article>)}
    </section>}

    <section aria-label="已发布馆藏文献" className="atlas-index-group">
      <h3>{mapRegionLabel(filter.region)||'全部地区'} · 已发布馆藏</h3>
      {results.status==='loading'&&<p role="status">查阅发布目录…</p>}
      {results.status==='error'&&<p role="alert">{results.message} <button onClick={results.retry}>重试</button></p>}
      {results.status==='ready'&&<>
        <p className="atlas-index-note">正式馆藏 · {results.data.total} 条</p>
        <p className="atlas-index-note">正式企业风险评估 · 未评估</p>
        {tally&&<details ref={riskNote} className="atlas-index-group atlas-risk-summary" open={openRisk}>
          <summary>历史课程风险 · {tally.tagged} 条有标签</summary>
          <p>高 {tally.high} · 中 {tally.medium} · 低 {tally.low} · 无历史标签 {tally.unassessed}</p>
          <p>占当前 {tally.total} 条馆藏：低风险 {tally.total?Math.round(100*tally.low/tally.total)+'%':'—'} · 中高风险 {tally.total?Math.round(100*(tally.medium+tally.high)/tally.total)+'%':'—'}</p>
          <p>地图指数 {tally.mapIndex??'未评估'} · 四维平均 {tally.courseScore??'未评估'}</p>
          <small>法律 30% · 财务 25% · 运营 25% · 声誉 20%。分数来自历史课程模型。</small>
        </details>}
        {!results.data.total&&<p>当前条件下没有馆藏记录。</p>}
        {results.data.items.map(item=><article className="atlas-record" key={item.id}>
          <span>{item.sourceName} · {displayDate(item.publishDate)}</span>
          <h4><button aria-expanded={selected===item.id} onClick={()=>onSelected(selected===item.id?'':item.id)}>{item.title}</button></h4>
          {selected===item.id&&<ApiRecord id={item.id} library={library} integrated={integrated}/>}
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
