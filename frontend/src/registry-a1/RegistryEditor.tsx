import { useEffect, useState, type FormEvent } from 'react'
import { AdminApiError, adminApi, changedDraftFields, explainError, sourceStates,
  type DraftInput, type KeywordEvidence, type RegistryDocument, type SourceState } from '../admin/api'
import { emptyDraft, isSecureSource } from '../admin/DocumentEditor'
import { sourceLink } from './api'

const fields = [
  ['title','编目题名',200],['originalTitle','原始题名',300],['sourceName','发布机构',120],
  ['sourceType','来源类型',80],['region','地区',80],['category','原分类',80],
  ['sourceUrl','原始来源 URL',2048],['evidenceSourceUrl','引用来源 URL',2048],['evidenceLocator','证据定位',300],
] as const
const passages = [['excerpt','原文摘录',6000],['summary','摘要',1600],['analysis','课程分析',6000]] as const
const emptyWord:KeywordEvidence = {term:'',kind:'source-index',basis:'',locator:'',sourceUrl:''}
const initialFields = (doc?:RegistryDocument): DraftInput => Object.fromEntries(
  [...Object.keys(emptyDraft),'originalTitle','topic','evidenceSourceUrl','collectedAt']
    .map(key=>[key,doc?.[key as keyof DraftInput] ?? emptyDraft[key as keyof DraftInput]]),
) as DraftInput
type Working = {
  draft: DraftInput; revision?:number; baseline:DraftInput;
  state:SourceState|''; basis:string; keywords:KeywordEvidence[]; wordsChanged:boolean;
}
function initial(doc?:RegistryDocument, candidate?:DraftInput): Working {
  const baseline=initialFields(doc)
  return { draft:candidate??baseline, baseline, revision:doc?.revision, state:'',basis:'',
    keywords:doc?.registry.keywords??[],wordsChanged:false }
}
function restore(key:string, doc?:RegistryDocument,candidate?:DraftInput): Working {
  try {const raw=sessionStorage.getItem(key);if(raw && !candidate) return JSON.parse(raw) as Working}
  catch { /* Storage may be unavailable. */ }
  return initial(doc,candidate)
}

interface Props {
  doc?:RegistryDocument; candidate?:DraftInput; onSaved:(id:string)=>void; onClose:()=>void;
  onDirty:(dirty:boolean)=>void
}
export function RegistryEditor({doc,candidate,onSaved,onClose,onDirty}:Props) {
  const key='field-registry:'+(doc?.id??'new')
  const [working,setWorking]=useState(()=>restore(key,doc,candidate))
  const [topics,setTopics]=useState<string[]>([])
  const [topicError,setTopicError]=useState('')
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const [saved,setSaved]=useState(false)
  const [latest,setLatest]=useState<RegistryDocument|null>(null)
  const current=latest && (latest.revision??0)>=(doc?.revision??0)?latest:doc
  const {draft,baseline,state,basis,revision,keywords,wordsChanged}=working
  const changes=changedDraftFields(baseline,draft)
  const dirty=Object.keys(changes).length>0||Boolean(state||basis||wordsChanged)
  const stale=Boolean(current && current.revision!==revision)
  useEffect(()=>{
    const request=new AbortController()
    adminApi.topics(request.signal).then(setTopics).catch(failure=>{
      if(!request.signal.aborted)setTopicError(explainError(failure))
    })
    return ()=>request.abort()
  },[])
  useEffect(()=>{
    onDirty(dirty||busy)
    try {if(dirty) sessionStorage.setItem(key,JSON.stringify(working));else sessionStorage.removeItem(key)}
    catch { /* The open sheet still holds the working copy. */ }
    return ()=>onDirty(false)
  },[working,key,dirty,busy,onDirty])
  function patch(value:Partial<Working>){
    setSaved(false);setWorking(previous=>({...previous,...value}))
  }
  function field<K extends keyof DraftInput>(name:K,value:DraftInput[K]) {
    patch({draft:{...draft,[name]:value}})
  }
  async function submit(event:FormEvent) {
    event.preventDefault()
    if(busy||stale)return
    setBusy(true);setError('');setSaved(false)
    try {
      if(!doc){
        const result=await adminApi.create({...draft,category:draft.category||draft.topic||'未分类'})
        try { sessionStorage.removeItem(key) } catch { /* Optional recovery storage. */ }
        onDirty(false);onSaved(result.id)
        return
      }
      if(!revision)throw Error('资料版本不可用，请重新打开。')
      const result=await adminApi.saveRegistry(doc.id,{revision,fields:changes,
        ...(state?{check:{state,basis}}:{}),...(wordsChanged?{keywords}:{})})
      try { sessionStorage.removeItem(key) } catch { /* Optional recovery storage. */ }
      setWorking(initial(result));setLatest(result);setSaved(true);onDirty(false);onSaved(result.id)
    }catch(failure){
      setError(explainError(failure))
      if(failure instanceof AdminApiError && failure.code==='VERSION_CONFLICT'){
        try {setLatest(await adminApi.registryDocument(doc!.id))}
        catch {setError('文献已有新版。编辑已保留，刷新后可重新核对。')}
      }
    }finally{setBusy(false)}
  }
  function reconcile() {
    if(!current)return
    const base=initial(current)
    // Reapply only the fields changed by this tab after explicit review.
    patch({...base,draft:{...base.draft,...changes}})
    setError('')
  }
  const original = isSecureSource(draft.sourceUrl) ? sourceLink(draft.sourceUrl):undefined
  const citation=isSecureSource(draft.evidenceSourceUrl??'') ? sourceLink(draft.evidenceSourceUrl):original
  return <form className="rg-edit rg-fields" onSubmit={submit}>
    <fieldset disabled={busy}><legend>编目信息</legend>
      {fields.map(([name,label,max])=><label key={name}>{label}
        <input maxLength={max} required={['title','sourceName','sourceType','region','sourceUrl'].includes(name)}
          type={name.endsWith('Url')?'url':'text'} value={draft[name]??''}
          onChange={e=>field(name,name==='evidenceSourceUrl'&&!e.target.value?null:e.target.value)}/>
      </label>)}
      <label>发布日期<input type="date" value={draft.publishDate??''} onChange={e=>field('publishDate',e.target.value||null)}/></label>
      <label>合规主题<select value={draft.topic??''} onChange={e=>field('topic',e.target.value||undefined)}>
        <option value="">沿用原分类</option>
        {topics.map(topic=><option key={topic}>{topic}</option>)}</select></label>
      {topicError&&<p role="status">{topicError}</p>}
      {original&&<a href={original} target="_blank" rel="noreferrer">打开原始来源</a>}
      {citation&&<a href={citation} target="_blank" rel="noreferrer">打开引文出处核对原句</a>}
    </fieldset>
    <details open><summary>原句、定位与整理</summary><fieldset disabled={busy}>
      {passages.map(([name,label,max])=><label className="rg-full" key={name}>{label}
        <textarea rows={3} maxLength={max} value={draft[name]} onChange={e=>field(name,e.target.value)}/></label>)}
    </fieldset></details>
    {doc&&<><details open><summary>来源核验</summary><fieldset disabled={busy}>
      {current?.registry.check&&<p className="rg-full">上次 v{current.registry.check.sourceRevision} · {new Date(current.registry.check.checkedAt).toLocaleString()} · {sourceStates[current.registry.check.state]}<br/>{current.registry.check.basis}</p>}
      <label>本次核验状态<select aria-label="本次核验状态" value={state} onChange={e=>patch({state:e.target.value as SourceState|''})}>
        <option value="">本次只编辑字段</option>
        {Object.entries(sourceStates).map(([value,label])=><option value={value} key={value}>{label}</option>)}
      </select></label>
      <label>核验依据<textarea rows={2} required={Boolean(state)} disabled={!state} maxLength={1200}
        value={basis} onChange={e=>patch({basis:e.target.value})}/></label>
    </fieldset></details>
    <details><summary>研究词与依据（{keywords.length}）</summary>
      {keywords.map((row,index)=><fieldset key={index} disabled={busy}><legend>研究词 {index+1}</legend>
        {(['term','basis','locator','sourceUrl'] as const).map((name,i)=><label key={name}>{['研究词','依据','位置','引文 URL'][i]}
          <input required readOnly={row.kind==='legacy-index'} type={name==='sourceUrl'?'url':'text'} value={row[name]}
            onChange={e=>patch({wordsChanged:true,keywords:keywords.map((old,j)=>j===index?{...old,[name]:e.target.value}:old)})}/>
        </label>)}
        {row.kind==='legacy-index'&&<span>原课程编目依据</span>}
        <button type="button" onClick={()=>patch({wordsChanged:true,keywords:keywords.filter((_,j)=>j!==index)})}>移除这条研究词</button>
      </fieldset>)}
      <button type="button" disabled={busy||keywords.length>=80} onClick={()=>
        patch({wordsChanged:true,keywords:[...keywords,{...emptyWord,sourceUrl:citation??'',locator:draft.evidenceLocator??''}]})}>新增原文研究词</button>
    </details></>}
    {stale&&<div className="rg-conflict" role="alert">
      <p>此件已更新。你的修改仍在；请比较新版后重新保存。核验选择和研究词请按新版重新登记。</p>
      <dl>{Object.keys(changes).map(name=><div key={name}><dt>{fields.find(f=>f[0]===name)?.[1]??passages.find(f=>f[0]===name)?.[1]??name}</dt>
        <dd>新版：{(latest??doc)?.[name as keyof DraftInput]??'空'}<br/>本页：{draft[name as keyof DraftInput]??'空'}</dd></div>)}</dl>
      <button type="button" onClick={reconcile}>基于新版保留我的字段改动</button>
    </div>}
    {error&&<p role="alert" className="rg-error">{error}</p>}
    {current?.status==='published' && dirty && <p>保存已改动的证据或研究词后，本件将撤回草稿并需重新核验。</p>}
    {saved&&<p role="status" className="rg-proof-mark" data-stamped="true">已保存 · 服务器确认</p>}
    <div className="rg-ex-actions"><button className="rg-dark-btn" disabled={busy||stale||!dirty}>{busy?'正在保存':current&&current.status!=='draft'?'保存编目':'保存草稿'}</button>
      <button type="button" disabled={busy} onClick={onClose}>返回卷宗</button></div>
  </form>
}
