import { useEffect, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import DocumentImport from '../admin/DocumentImport'
import { adminApi, explainError, sourceStates, type DraftInput, type AuditEntry, type Source } from '../admin/api'
import { authorizationLabel, publicationLabel, type RegistryRecord } from './api'

const emptyFilters={region:'',topic:'',status:'',source:'',ai:''}

export function RegistryIndex({records,onSelect}:{records:RegistryRecord[];onSelect:(record:RegistryRecord)=>void}) {
  const [search,setSearch]=useState('')
  const [filters,setFilters]=useState(emptyFilters)
  const [page,setPage]=useState(1)
  const options = {
    region:Object.fromEntries([...new Set(records.map(row=>row.region))].sort().map(value=>[value,value])),
    topic:Object.fromEntries([...new Set(records.map(row=>row.topic))].sort().map(value=>[value,value])),
    status:publicationLabel,source:sourceStates,ai:authorizationLabel,
  }
  const matches=records.filter(row=>
    [row.title,row.originalTitle,row.id,row.sourceName].join(' ').toLowerCase().includes(search.trim().toLowerCase()) &&
    (!filters.region||row.region===filters.region) && (!filters.topic||row.topic===filters.topic) &&
    (!filters.status||row.status===filters.status) && (!filters.source||row.catalogue?.sourceState===filters.source) &&
    (!filters.ai||row.aiState===filters.ai))
  const pages=Math.max(1,Math.ceil(matches.length/10))
  const current=Math.min(pages,page)
  return <>
    <label className="rg-find"><span>查找件目</span><input autoFocus type="search" placeholder="题名、机构或档号"
      value={search} onChange={event=>{setSearch(event.target.value);setPage(1)}}/></label>
    <div className="rg-filters">
      {([['region','地区'],['topic','主题'],['status','发布状态'],['source','来源核验'],['ai','AI 使用']] as const)
        .map(([name,label])=><label key={name}>{label}
          <select aria-label={label} value={filters[name]} onChange={e=>{setFilters({...filters,[name]:e.target.value});setPage(1)}}>
            <option value="">全部</option>
            {Object.entries(options[name]).map(([key,label])=><option key={key} value={key}>{label}</option>)}
          </select></label>)}
    </div>
    <div className="rg-index-list">
      {matches.slice((current-1)*10,current*10).map(row=><button key={row.id} onClick={()=>onSelect(row)}>
        <span>{row.title}<small>{publicationLabel[row.status]} · {row.catalogue && sourceStates[row.catalogue.sourceState]} · {authorizationLabel[row.aiState]}</small></span>
        <ArrowRight size={16} aria-hidden="true"/></button>)}
      {!matches.length&&<p>没有符合条件的件目。</p>}
    </div>
    <div className="rg-ex-actions">
      <button disabled={current===1} onClick={()=>setPage(current-1)}>上一页</button>
      <button onClick={()=>{setSearch('');setFilters(emptyFilters);setPage(1)}}>清除筛选</button>
      <span role="status">{matches.length} 件 · 第 {current} / {pages} 页</span>
      <button disabled={current===pages} onClick={()=>setPage(current+1)}>下一页</button>
    </div>
  </>
}

type Props = {onNew:(draft?:DraftInput)=>void;onImported:(created:number,skipped:number)=>void}
export function RegistryReceipts({onNew,onImported}:Props) {
  const [view,setView]=useState<'receipt'|'import'|'audit'>('receipt')
  const [sources,setSources]=useState<Source[]>([])
  const [audit,setAudit]=useState<AuditEntry[]>([])
  const [auditPage,setAuditPage]=useState(1)
  const [auditTotal,setAuditTotal]=useState(0)
  const [source,setSource]=useState('')
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  useEffect(()=>{
    const controller=new AbortController()
    const work=view==='audit'?adminApi.audit(auditPage,controller.signal).then(page=>{
      setAudit(page.items);setAuditTotal(page.total)
    }):view==='receipt'?adminApi.sources(controller.signal).then(setSources):Promise.resolve()
    work.catch(failure=>{if(!controller.signal.aborted)setError(explainError(failure))})
    return ()=>controller.abort()
  },[view,auditPage])
  async function collect() {
    setBusy(true);setError('')
    try {onNew(await adminApi.intake(source,AbortSignal.timeout(12000)))}
    catch(failure){setError(explainError(failure))}
    finally{setBusy(false)}
  }
  return <div className="rg-fields">
    {view==='receipt'?<>
      <div className="rg-ex-actions"><button onClick={()=>onNew()}>手动新增</button>
        <button onClick={()=>setView('import')}>批量导入</button>
        <button onClick={()=>setView('audit')}>操作审计</button></div>
      <label>固定官方来源<select value={source} onChange={e=>setSource(e.target.value)}>
        <option value="">选择官方来源</option>{sources.map(row=><option value={row.id} key={row.id}>{row.label}</option>)}</select></label>
      <button disabled={!source||busy} onClick={()=>void collect()}>{busy?'正在采集':'提取候选字段'}</button>
    </>:view==='import'?<DocumentImport inline onClose={()=>setView('receipt')} restoreFocus={()=>{}}
      onError={explainError} onImported={onImported}/>:<>
      <h3>操作审计</h3>
      <ol>{audit.map(row=><li key={row.id}>{new Date(row.createdAt).toLocaleString()} · {row.documentTitle} · {row.action}</li>)}</ol>
      <div className="rg-ex-actions"><button onClick={()=>setView('receipt')}>返回收件</button>
        <button disabled={auditPage===1} onClick={()=>setAuditPage(auditPage-1)}>前一页</button>
        <button disabled={auditPage*10>=auditTotal} onClick={()=>setAuditPage(auditPage+1)}>后一页</button></div>
    </>}
    {error&&<p className="rg-error" role="alert">{error}</p>}
  </div>
}
