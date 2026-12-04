import { createRoot } from 'react-dom/client'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Feather, X } from 'lucide-react'
import '@fontsource-variable/newsreader'
import '../atlas/tokens.css'
import './lens.css'
import { SourcePlate } from './SourcePlate'
import { investigate, referenceIntent, scopeEvidence, type LensScope } from './retrieval'
import { matchDossiers } from './dossiers'
import type { EvidenceDocument, Investigation } from './types'
import { catalogueLink, questionText, savedSelection, sessionKey, verifyClips, type Clip } from './folio'
import { useStageMotion } from '../stageMotion'
import { messages, missingLabels, useStudy } from './useStudy'
import { watchPublication } from '../api'
import { documentReturnAddress } from '../documentReturn'

type Lookup = { key: string } & ({ data: Investigation } | { error: string })
type Follow = { doc: EvidenceDocument; quote: Clip }

function scopeFor(query: URLSearchParams): LensScope {
  const term = query.get('term') || undefined
  const pair = query.get('pair') || undefined
  const doc = query.get('fromDoc') || query.get('doc') || undefined
  const revision = Number(query.get('revision'))
  const passage = query.get('fromPassage') || undefined
  const refs = (query.get('fromRefs') ?? '').split(',').slice(0,5).flatMap(value=>{
    const match = /^([a-z\d-]{1,80}:p\d+)@([1-9]\d{0,8})$/i.exec(value)
    return match ? [{doc:match[1].split(':')[0],passage:match[1],revision:Number(match[2])}] : []
  })
  return { term, pair, doc, passage, revision: revision > 0 ? revision : undefined, context:!doc && refs.length ? refs : undefined }
}

function writeAddress(query: URLSearchParams, push = false) {
  const target = location.pathname + (query.size ? '?' + query : '')
  if (target === location.pathname + location.search) return
  if (push) history.pushState(null, '', target)
  else history.replaceState(history.state, '', target)
}

function storageGet(key: string) {
  try { return sessionStorage.getItem(key) } catch { return null }
}

function storageSet(key: string, value: string) {
  try { sessionStorage.setItem(key, value) } catch { /* The current view still works without storage. */ }
}

function App() {
  const [search, setSearch] = useState(location.search)
  const query = new URLSearchParams(search)
  const question = questionText(query.get('q') ?? '')
  const scopeKey = JSON.stringify(scopeFor(query))
  const lookupKey = JSON.stringify([question, scopeKey])
  const [input, setInput] = useState(() => question || [query.get('term'), query.get('pair')].filter(Boolean).join('与'))
  const [lookup, setLookup] = useState<Lookup>()
  const [refresh, setRefresh] = useState(0)
  const [consent, setConsent] = useState(false)
  const [follow, setFollow] = useState<Follow>()
  const [selected, setSelected] = useState<Clip | null>(() => savedSelection(question))
  const [reveal, setReveal] = useState(Number(query.get('citation') === '1'))
  const prompt = useRef<HTMLTextAreaElement>(null)
  const resultLinks = useRef<(HTMLButtonElement | null)[]>([])
  const returnFocus = useRef<number | null>(null)
  const conclusionHeading = useRef<HTMLHeadingElement>(null)
  const [returning, setReturning] = useState(false)
  const study = useStudy(question)
  const restoreStudy = study.restore
  const motion = useStageMotion()
  const back = documentReturnAddress(query, 'researchReturn') ?? '/research'

  useEffect(() => { document.documentElement.dataset.motion = motion }, [motion])
  useEffect(() => watchPublication(() => {
    setLookup(undefined)
    setFollow(undefined)
    setRefresh(value => value + 1)
  }), [])
  useEffect(() => {
    if (!question) return
    const controller = new AbortController()
    const scope: LensScope = JSON.parse(scopeKey)
    investigate(question, controller.signal, undefined, scope).then(data => {
      if (!controller.signal.aborted) setLookup({ key: lookupKey, data: scopeEvidence(data, scope) })
    }).catch(error => {
      if (!controller.signal.aborted) setLookup({ key: lookupKey, error: error instanceof Error ? error.message : '馆藏服务暂时无法连接。' })
    })
    return () => controller.abort()
  }, [question, scopeKey, lookupKey, refresh])

  useEffect(() => {
    function restore() {
      const params = new URLSearchParams(location.search)
      const q = questionText(params.get('q') ?? '')
      setSearch(location.search)
      setInput(q || [params.get('term'), params.get('pair')].filter(Boolean).join('与'))
      setFollow(undefined)
      setSelected(savedSelection(q))
      setReveal(value => params.get('citation') === '1' ? value + 1 : 0)
      restoreStudy(q)
    }
    addEventListener('popstate', restore)
    return () => removeEventListener('popstate', restore)
  }, [restoreStudy])

  useEffect(() => {
    if (!returning) return
    const target = (returnFocus.current === null ? null : resultLinks.current[returnFocus.current]) ?? conclusionHeading.current
    target?.focus()
    target?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
    returnFocus.current = null
    setReturning(false)
  }, [returning])

  const current = lookup?.key === lookupKey ? lookup : undefined
  const data = current && 'data' in current ? current.data : undefined
  const error = current && 'error' in current ? current.error : undefined
  const result = study.entry.q === question ? study.entry.value : null
  const claims = result?.reason === 'verified' ? result.claims ?? [] : []
  const citations = data ? claims.flatMap(claim => verifyClips(data, [claim]).map(clip => ({ ...clip, conclusion: claim.conclusion }))) : []
  const verified = claims.length > 0 && citations.length === claims.length
  const archives = matchDossiers(question, query.get('mine') ?? undefined, Boolean(scopeFor(query).doc))
  const citationDoc = data?.documents.find(doc => doc.id === query.get('a'))
  const passageId = query.get('passage')
  const citationPassage = citationDoc?.passages.find(p => p.id === (passageId ?? selected?.passage))
  const citationRevision = query.get('citationRevision')
  const citationRequested = query.get('citation') === '1'
  const openCitation = citationRequested && citationDoc && citationPassage &&
    (!citationRevision || String(citationDoc.revision) === citationRevision) &&
    !(selected?.doc === citationDoc.id && selected.passage === citationPassage.id && !citationPassage.text.includes(selected.text))
    ? { doc: citationDoc, passage: citationPassage } : null
  const clip = openCitation ? {
    doc: openCitation.doc.id,
    passage: openCitation.passage.id,
    text: selected?.doc === openCitation.doc.id && selected.passage === openCitation.passage.id && openCitation.passage.text.includes(selected.text)
      ? selected.text : openCitation.passage.text,
  } : null
  const working = result?.reason === 'working'
  const unavailable = result?.reason === 'verified' ? 'invalid-citation' : result?.reason ?? study.status
  const previous = query.has('fromDoc') || query.has('fromRefs') || query.has('mine') ? storageGet('lens-r5-origin/' + sessionKey(question)) : null

  function update(params: URLSearchParams, push = false) {
    writeAddress(params, push)
    setSearch(location.search)
  }

  function ask() {
    const q = questionText(input)
    if (!q || q.length > 360 || working) return
    const params = new URLSearchParams(search)
    const previousSearch = location.search
    const intent = referenceIntent(q)
    const uniqueCitations = new Set(citations.map(citation=>citation.doc.id))
    const recent = uniqueCitations.size === 1 ? citations[0] : undefined
    const recentQuote = recent && {doc:recent.doc.id,passage:recent.passage.id,text:recent.text}
    const quote = clip ?? selected ?? recentQuote
    const readingDoc = data?.documents.find(doc=>doc.id===(clip?.doc ?? query.get('readDoc') ?? quote?.doc ?? scopeFor(query).doc))
    const simplifyAll = !clip && !query.has('readDoc') && uniqueCitations.size>1 && /大白话|简单(?:一)?点|说得?通俗|再(?:概括|总结)/.test(q)
    const implicit = !simplifyAll && intent && readingDoc?.revision ? readingDoc : undefined
    params.set('q', q)
    for (const key of ['a', 'b', 'view', 'citation', 'passage', 'citationRevision', 'readDoc']) params.delete(key)
    if (q!==question || follow || implicit) params.delete('fromRefs')
    if (follow?.doc.revision) {
      params.set('fromDoc', follow.doc.id)
      params.set('fromPassage', follow.quote.passage)
      params.set('revision', String(follow.doc.revision))
    } else if (implicit) {
      params.set('fromDoc', implicit.id)
      params.set('revision', String(implicit.revision))
      if (intent !== 'document' && quote?.doc === implicit.id) params.set('fromPassage', quote.passage)
      else params.delete('fromPassage')
    } else if (q !== question || simplifyAll) {
      for (const key of ['fromDoc', 'fromPassage', 'revision']) params.delete(key)
      if(simplifyAll){
        const refs=citations.flatMap(c=>c.doc.revision ? [c.passage.id+'@'+c.doc.revision] : [])
        if(refs.length)params.set('fromRefs',refs.join(','))
      }
    }
    if (intent && !params.has('fromDoc') && archives.profiles.length === 1) params.set('mine', archives.profiles[0].id)
    else if (q !== question) params.delete('mine')
    const scope = scopeFor(params)
    const nextArchives = matchDossiers(q, params.get('mine') ?? undefined, Boolean(scope.doc))
    const oldOrigin = previous
    update(params, q !== question || JSON.stringify(scopeFor(params)) !== scopeKey)
    if (q !== question && (follow || implicit || params.has('mine') || params.has('fromRefs'))) storageSet('lens-r5-origin/' + sessionKey(q), previousSearch)
    else if (oldOrigin && (params.has('fromDoc') || params.has('fromRefs'))) storageSet('lens-r5-origin/' + sessionKey(q), oldOrigin)
    restoreStudy(q)
    setSelected(null)
    setReveal(0)
    setFollow(undefined)
    setLookup(undefined)
    setRefresh(value => value + 1)
    if (consent && study.status === 'ready' && !nextArchives.directoryOnly && !params.has('mine')) void study.ask(q, scope)
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    ask()
  }

  function selectCitation(next: Clip, open = false) {
    const params = new URLSearchParams(search)
    params.set('citation', '1')
    params.set('a', next.doc)
    params.set('passage', next.passage)
    const revision = data?.documents.find(doc => doc.id === next.doc)?.revision
    if (revision) params.set('citationRevision', String(revision))
    storageSet('lens-selection/' + sessionKey(question), JSON.stringify(next))
    update(params, open)
    setSelected(next)
    if (open) setReveal(value => value + 1)
  }

  function closeCitation() {
    const params = new URLSearchParams(search)
    for (const key of ['a', 'passage', 'citation', 'citationRevision']) params.delete(key)
    update(params)
    setReveal(0)
    setReturning(true)
  }

  return <div className="lens-app" data-design="atlas">
    <a className="skip" href="#research-question">跳至研究问题</a>
    <header className="lens-masthead">
      <a className="journal-home" href="/" aria-label="返回紫金勘探手记"><span aria-hidden="true">⌖</span><span>紫金勘探手记</span></a>
      <h1>证据透镜</h1>
      <nav aria-label="馆内导航"><a href={back}><ArrowLeft/>研究室</a></nav>
    </header>
    <main className="lens-desk">
      <form className="inquiry" onSubmit={submit}>
        <div className="question-line">
          <label htmlFor="research-question"><Feather/><span>研究问题</span></label>
          <textarea id="research-question" ref={prompt} rows={1} maxLength={360} value={input}
            placeholder="想查证什么？" onChange={event => setInput(event.target.value)}
            onKeyDown={event => {
              if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault()
                ask()
              }
            }}/>
          <button className="submit" disabled={!input.trim() || working}>提问 <ArrowRight/></button>
        </div>
        {study.status === 'ready' && <label className="model-consent">
          <input type="checkbox" checked={consent} onChange={event => {
            setConsent(event.target.checked)
            if (!event.target.checked && working) study.cancel()
          }}/>
          <span>同意向 {study.provider} 发送本页提问和获准的公开摘录。请仅输入公开信息。</span>
        </label>}
        {follow && <button type="button" className="anchor" onClick={() => setFollow(undefined)}>
          据此追问 · {follow.doc.title} <X aria-label="取消追问引用"/>
        </button>}
      </form>

      {question && <div className="workspace">
        {working ? <div className="study-feedback">
          <span role="status">{messages.working}</span>
          <button type="button" onClick={study.cancel}>取消问答</button>
        </div> : error ? <section className="study-result" role="alert">
          <h2>暂时无法核对馆藏</h2>
          <p>{error}</p>
          <button className="brass-button" onClick={() => { setLookup(undefined); setRefresh(value => value + 1) }}>重新读取馆藏</button>
        </section> : !data ? <p className="study-feedback" role="status">正在核对已发布馆藏…</p>
          : openCitation && clip ? <section className="reading-station" aria-label="核查引用">
            <button className="result-link" type="button" onClick={closeCitation}><ArrowLeft/>返回结论</button>
            <SourcePlate key={openCitation.doc.id} doc={{
              ...openCitation.doc, passages: openCitation.doc.passages.filter(p => p.text === openCitation.passage.text),
            }} clip={clip}
              revealCitation={reveal} onClip={selectCitation} onFollow={() => {
                setFollow({ doc: openCitation.doc, quote: clip })
                setInput('')
                prompt.current?.focus()
                prompt.current?.scrollIntoView({ block: 'center', behavior: 'instant' })
              }}/>
          </section> : <section className="study-result" aria-labelledby="study-result-title">
            <h2 id="study-result-title" tabIndex={-1} ref={conclusionHeading}>{verified ? '研究结论' : archives.profiles.length ? '查证结果' : data.documents.length ? '相关馆藏' : '暂缺可核对的材料'}</h2>
            {citationRequested && <p role="status">该引文已无法与当前馆藏版本核对。</p>}
            {verified ? <ol className="study-citations">
              {citations.map((citation, index) => <li key={citation.passage.id + index}>
                <p>{citation.conclusion}</p>
                <button className="result-link" type="button" ref={node => { resultLinks.current[index] = node }} onClick={() => {
                  returnFocus.current = index
                  selectCitation({ doc: citation.doc.id, passage: citation.passage.id, text: citation.text }, true)
                }}>
                  [{index + 1}] {citation.doc.title} <ArrowUpRight/>
                </button>
                <small>{citation.doc.sourceName} · {citation.passage.locator}</small>
              </li>)}
            </ol> : !archives.directoryOnly && !query.has('mine') && archives.profiles.length>0 &&
              unavailable==='insufficient' && !data.documents.length ? <p>已找到对应矿区档案。正式馆藏暂无命中。</p>
            : !archives.directoryOnly && !query.has('mine') && <>
              <p role="status">{unavailable === 'ready' ? '勾选授权并提问后可生成结论。' : messages[unavailable] ?? '模型服务暂不可用。'}</p>
              {data.documents.length ? <ul className="study-citations" aria-label="相关馆藏">
                {data.documents.slice(0, 5).map(doc => <li key={doc.id}>
                  <a className="result-link" href={catalogueLink(doc)}>{doc.title} <ArrowUpRight/></a>
                  <small>{doc.sourceName} · {doc.publishDate?.slice(0, 10) || '日期待核'}</small>
                </li>)}
              </ul> : <p>在当前研究范围内没有找到相关的已发布文献。{referenceIntent(question) && !scopeFor(query).doc ? '可先打开一条引用，再问它的内容。' : '可补充文件名、机构或研究词后再试。'}</p>}
            </>}
            {result?.missing?.length ? <p role="status">尚缺{result.missing.map(item=>missingLabels[item]).join('、')}。</p> : null}
            {archives.profiles.length > 0 && <>
              <h3>已核实矿区档案</h3>
              {archives.overview && <p>馆内已核档案记录了紫金矿业参与运营或持有权益的矿区，涉及{[...new Set(archives.profiles.flatMap(profile=>profile.minerals.split(/[、，]/).filter(mineral=>/^[铜金银钼]$/.test(mineral))))].join('、')}等矿产。以下项目可查阅采矿方式及公开出处。</p>}
              {archives.portfolio && <p>以下为本馆已核实的境外项目，完整海外资产范围需查阅集团披露。</p>}
              <ul className="study-citations" aria-label="已核实矿区档案">
                {archives.profiles.map(profile=><li key={profile.id}>
                  <a className="result-link" href={profile.projectUrl} target="_blank" rel="noreferrer">{profile.name} <ArrowUpRight/></a>
                  <small>{profile.location} · {profile.minerals} · {profile.method}</small>
                  {!archives.overview && !archives.portfolio && <><p>{profile.operator} {profile.status}</p>
                    {profile.supporting?.map(source=><a key={source.url} className="result-link" href={source.url} target="_blank" rel="noreferrer">{source.title} <ArrowUpRight/></a>)}</>}
                </li>)}
              </ul>
              {archives.risk && <p>档案可核对已披露的运营事项。判断当前风险还需监管、事故或近期运营资料。</p>}
            </>}
            {previous?.startsWith('?') && <a className="result-link" href={location.pathname + previous}><ArrowLeft/>返回追问起点</a>}
          </section>}
      </div>}
    </main>
  </div>
}
createRoot(document.getElementById('root')!).render(<App/>)
