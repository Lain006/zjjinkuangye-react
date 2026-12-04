import { useMemo, useRef } from 'react'
import { ArrowLeft, Search } from 'lucide-react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { useApi, withQuery } from '../api'
import ExpeditionShell from '../atlas/ExpeditionShell'
import { useStageMotion } from '../stageMotion'
import Space, { type Edit, type Reader } from './Space'
import { topicOptions } from '../../../backend/src/topics'
import { coOccurrences, type ResearchIndex } from './model'
import { buildTermIndex } from './termIndex'
import IndexSheet from './IndexSheet'
import './chamber.css'

export default function EvidenceChamber() {
  const api = useApi<ResearchIndex>('/research')
  const lens=useApi<{integrated:boolean}>('/lens/status')
  const [query,setQuery] = useSearchParams()
  const loc = useLocation()
  const motion = useStageMotion()
  const data = api.status === 'ready' ? api.data : null
  const index = useMemo(() => data ? buildTermIndex(data) : null, [data])
  const selected = query.get('term') || data?.keywords[0]?.term || ''
  const word = index?.find(k => k.term === selected)
  const docs = word?.documents ?? []
  const view = query.get('view')
  const edit: Edit = (patch, replace = false) => {
    const next = new URLSearchParams(query)
    Object.entries(patch).forEach(([key, val]) => { if (val == null) next.delete(key); else next.set(key,val) })
    if (next.toString() !== query.toString()) setQuery(next,{ replace, preventScrollReset:true })
  }
  function choose(term:string, id?: string) {
    if (term === selected && !id) return
    edit({term,doc:id ?? null,edge:null,view:null,pair:null,page:null})
  }
  function compare(pair: string) { edit({ view:'pair', pair }) }
  function returnAddress() {
    const back = new URLSearchParams(loc.search)
    if (!back.has('term') && word) back.set('term',selected)
    return withQuery('/research',back)
  }
  const read: Reader = id => {
    const params = new URLSearchParams({catalog:'1',keyword:selected,researchReturn:returnAddress()})
    if (id) params.set('record',id)
    return '/documents?' + params.toString()
  }
  const nearby = coOccurrences(docs,selected).slice(0,3)
  const openIndex = useRef<HTMLButtonElement>(null)
  const queryTopic = topicOptions.find(topic => topic === query.get('indexTopic'))
  function fullText(q: string) {
    const params = new URLSearchParams({catalog:'1', q, researchReturn:returnAddress()})
    if (queryTopic) params.set('topic', queryTopic)
    return withQuery('/documents', params)
  }
  const lensScope=new URLSearchParams()
  if(query.has('term')||view==='pair')lensScope.set('term',selected)
  const pairTerm=view==='pair'?query.get('pair'):null
  const document=docs.find(d=>d.id===query.get('doc'))
  if(pairTerm)lensScope.set('pair',pairTerm)
  if(document){lensScope.set('doc',document.id);lensScope.set('q',document.title)}
  if(loc.search)lensScope.set('researchReturn',returnAddress())
  const lensLink=lens.status==='ready'&&lens.data.integrated ? <a className="atlas-action" href={'/reference/evidence-lens/?'+lensScope}>证据透镜 · 智能研究</a> : null
  return <ExpeditionShell surface="research" position="第四站 · 证据研究室">
    <article className="ec-manuscript" aria-labelledby="ec-title">
      <header className="ec-mast">
        <div className="ec-identity"><span className="ec-en">The Evidence Chamber</span><h1 id="ec-title">证据研究室</h1></div>
        <div className="ec-register"><span className="ec-plate-sign">Plate IV</span>
          {!['terms','relations','pair'].includes(view??'')&&lensLink}
          <button ref={openIndex} onClick={() => edit({view:'terms',pair:null})} disabled={!data} aria-haspopup="dialog"><Search size={16}/> 研究词索引</button></div>
      </header>
      <nav className="ec-termstrip" aria-label="切换研究词">
        {word && <button type="button" aria-pressed="true" onClick={() => edit({view:'relations',pair:null})} title={word.topics.map(t => t.topic).join('／')}>{selected} <small>{word.count} 篇</small></button>}
        {word && <span className="ec-current-topics">{word.topics.map(t => t.topic).join(' / ')}</span>}
        {nearby.length > 0 && <span className="ec-related-label">共同文献</span>}
        {nearby.map(([term,count]) => <div className="ec-related-term" key={term}>
          <button aria-pressed="false" onClick={() => choose(term)}
            title={index?.find(entry => entry.term === term)?.topics.map(item => item.topic).join('／')}>{term}</button>
          <button type="button" onClick={() => compare(term)} aria-label={`查看与${term}的共同文献 ${count} 篇`} title="查看共同文献">{count} 篇</button>
        </div>)}
      </nav>
      {data && word && <Space term={selected} documents={docs} query={query} edit={edit} read={read}
        still={motion !== 'running'} onRelations={() => edit({view:'relations',edge:null,pair:null})}
        onExplore={choose} onCompare={compare}/>}
      {(!data || !word) && <div className="ec-unavailable">
        <div className="ec-terrain" aria-hidden="true"/>
        <section role={api.status === 'error' ? 'alert' : 'status'}>
          {api.status === 'loading' ? <h2>正在读取馆藏编目…</h2> : api.status === 'error' ? <>
            <h2>暂时无法读取研究词</h2><p>{api.message}</p><button onClick={api.retry}>重新读取</button></> : <>
            <h2>{data?.keywords.length ? '未找到该研究词' : '尚无可公开的研究词'}</h2>
            {data && data.keywords.length > 0 && <button onClick={() => choose(data.keywords[0].term)}><ArrowLeft size={15}/> 返回已编目研究词</button>}</>}
        </section></div>}
      {index && (view === 'terms' || (view === 'relations' || view === 'pair') && word) &&
        <IndexSheet lensLink={lensLink} view={view} term={selected} docs={docs} entries={index} query={query} edit={edit}
          choose={term => term === selected ? edit({view:null,pair:null}) : choose(term)} read={read}
          fullText={fullText} queryTopic={queryTopic} compare={compare} indexButton={openIndex}/>}
    </article>
  </ExpeditionShell>
}
