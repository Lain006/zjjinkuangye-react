import { lazy, Suspense, useEffect, useMemo, useRef } from 'react'
import { ArrowLeft, ChevronRight, ScanLine, Search } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { useApi, withQuery } from '../api'
import ExpeditionShell from '../atlas/ExpeditionShell'
import { useStageMotion } from '../stageMotion'
import type { Topic } from '../../../backend/src/topics'
import type { ResearchIndex } from '../../../backend/src/research'
import ResearchPlate from './ResearchPlate'
import ResearchMargin from './ResearchMargin'
import {
  documentsIn, evidenceFor, makeResearchCatalogue, neighbors, primaryTopic, readTrail, scopeTopic,
  territoryEntries, writeTrail, type Pair, type ResearchScope,
} from './graphIndex'
import './researchPlate.css'

const LegacyChamber = lazy(() => import('./LegacyChamber'))
const IndexSheet = lazy(async () => {
  await import('./chamber.css')
  return import('./IndexSheet')
})

export default function EvidenceChamber() {
  const [query] = useSearchParams()
  // The original canvas remains available for bookmarks that encode coordinates or pinned papers.
  return ['cam', 'pins', 'page'].some(key => query.has(key)) || query.get('plate') === 'classic'
    ? <LegacyChamber /> : <ResearchAtlas />
}

function ResearchAtlas() {
  const api = useApi<ResearchIndex>('/research')
  const lens = useApi<{ integrated: boolean }>('/lens/status')
  const [query, setQuery] = useSearchParams()
  const motion = useStageMotion()
  const data = api.status === 'ready' ? api.data : null
  const catalogue = useMemo(() => data ? makeResearchCatalogue(data) : null, [data])
  const requestedTerm = query.get('term') ?? ''
  const word = catalogue?.words.get(requestedTerm)
  const preferred = scopeTopic(query.get('topic'))
  const topic = word && !word.topics.some(item => item.topic === preferred) ? primaryTopic(word) : preferred
  const territory = catalogue?.topics.find(item => item.topic === topic)
  const requestedGroup = query.get('group') ?? ''
  const group = !word && territory?.groups.includes(requestedGroup) ? requestedGroup : undefined
  const scopedDocuments = useMemo(() => documentsIn(territory, group), [territory, group])
  const matches = useMemo(() => territory ? territoryEntries(territory, scopedDocuments) : [], [territory, scopedDocuments])
  const related = useMemo(() => word && catalogue ? neighbors(word, catalogue.words) : [], [word, catalogue])
  const entries = useMemo(() => word && catalogue
    ? [{ term: word.term, count: word.count }, ...related.map(({ term }) => ({
      term, count: catalogue.words.get(term)?.count ?? 0,
    }))]
    : matches.map(({ entry, count }) => ({ term: entry.term, count })), [word, catalogue, related, matches])

  const documents = word?.documents ?? scopedDocuments
  const view = query.get('view')
  const queryTopic = scopeTopic(query.get('indexTopic'))
  const pairA = query.get('pairFrom') || word?.term
  const pairB = query.get('pair')
  const pair: Pair | undefined = view === 'pair' && pairA && pairB
    && catalogue?.words.has(pairA) && catalogue.words.has(pairB) && pairA !== pairB
    ? { a: pairA, b: pairB } : undefined
  const shared = pair ? evidenceFor(word ? catalogue?.documents ?? [] : scopedDocuments, pair) : []
  const documentId = query.get('doc') || query.get('edge')
  const record = (pair ? shared : documents).find(doc => doc.id === documentId)
  const previous = catalogue ? readTrail(query.get('trail'), catalogue) : []
  const openIndex = useRef<HTMLButtonElement>(null)
  const atlas = useRef<HTMLElement>(null)
  const panelFocus = useRef(false)
  const graphFocus = useRef(false)
  const panelTrigger = useRef<HTMLElement | SVGElement | null>(null)
  const activePane = record?.id ?? (pair ? JSON.stringify(pair) : '')
  const graphKey = JSON.stringify([topic, word?.term])
  const available = catalogue && (!requestedTerm || word)
  const indexOpen = view === 'terms' || view === 'relations' && Boolean(word)

  useEffect(() => {
    if (!activePane || !panelFocus.current) return
    panelFocus.current = false
    const title = atlas.current?.querySelector<HTMLElement>('#rp-margin-title')
    if (!title) return
    title.focus({ preventScroll: true })
    if (window.matchMedia('(max-width: 790px)').matches) {
      title.scrollIntoView({ block: 'start', behavior: motion === 'running' ? 'smooth' : 'instant' })
    }
  }, [activePane, motion])

  useEffect(() => {
    if (!graphFocus.current) return
    graphFocus.current = false
    atlas.current?.querySelector<HTMLElement>('.rp-context-current')?.focus({ preventScroll: true })
  }, [graphKey])

  function edit(patch: Record<string, string | null>, replace = false) {
    const next = new URLSearchParams(query)
    for (const [key, value] of Object.entries(patch)) {
      if (value === null) next.delete(key)
      else next.set(key, value)
    }
    if (next.toString() !== query.toString()) setQuery(next, { replace, preventScrollReset: true })
  }

  function setScope(scope: ResearchScope, trail: ResearchScope[], id?: string) {
    edit({ topic: scope.topic ?? null, term: scope.term ?? null, group: scope.group ?? null,
      trail: writeTrail(trail), doc: id ?? null, view: null, pair: null, pairFrom: null, edge: null })
  }

  const currentScope = { topic, term: word?.term, group }
  function chooseTopic(next: Topic) {
    if (!word && topic === next && !group) return
    graphFocus.current = Boolean(atlas.current?.querySelector('.rp-graph')?.contains(document.activeElement))
    setScope({ topic: next }, [...previous, currentScope])
  }

  function chooseTerm(term: string, id?: string) {
    const entry = catalogue?.words.get(term)
    if (!entry) return
    if (word?.term === term) {
      edit({ view: null, pair: null, pairFrom: null, edge: null, doc: id ?? null })
      return
    }
    const nextTopic = entry.topics.some(item => item.topic === topic) ? topic : primaryTopic(entry)
    graphFocus.current = Boolean(atlas.current?.querySelector('.rp-margin')?.contains(document.activeElement))
    if (id) panelFocus.current = true
    setScope({ term, topic: nextTopic }, [...previous, currentScope], id)
  }

  function goBack() {
    const fallback = word && topic ? { topic } : {}
    const last = previous.at(-1)
    setScope(last ?? fallback, last ? previous.slice(0, -1) : [])
  }

  function showPanel() {
    const active = document.activeElement
    panelTrigger.current = active instanceof HTMLElement || active instanceof SVGElement ? active : null
    panelFocus.current = true
  }

  function compare(a: string, b: string) {
    if (pair?.a === a && pair.b === b && !record) return
    showPanel()
    edit({ view: 'pair', pairFrom: a === word?.term ? null : a, pair: b, edge: null, doc: null })
  }

  function chooseRecord(id: string) {
    if (id === record?.id) return
    showPanel()
    edit({ doc: id, edge: null })
  }

  function closePanel() {
    if (record) edit({ doc: null, edge: null })
    else edit({ view: null, pair: null, pairFrom: null })
    requestAnimationFrame(() => {
      if (panelTrigger.current?.isConnected) panelTrigger.current.focus({ preventScroll: true })
      else atlas.current?.querySelector<HTMLElement>('.rp-context-current')?.focus({ preventScroll: true })
      if (window.matchMedia('(max-width: 790px)').matches) {
        atlas.current?.querySelector('.rp-nav')?.scrollIntoView({ block: 'start', behavior: 'instant' })
      }
    })
  }

  function returnAddress() { return withQuery('/research', query) }

  function read(id?: string) {
    const params = new URLSearchParams({ catalog: '1', researchReturn: returnAddress() })
    const term = pair?.a ?? word?.term
    if (term) params.set('keyword', term)
    if (id) params.set('record', id)
    return withQuery('/documents', params)
  }

  function fullText(phrase: string) {
    const params = new URLSearchParams({ catalog: '1', q: phrase, researchReturn: returnAddress() })
    if (queryTopic) params.set('topic', queryTopic)
    return withQuery('/documents', params)
  }

  const lensScope = new URLSearchParams({ researchReturn: returnAddress() })
  if (pair || word) lensScope.set('term', pair?.a ?? word?.term ?? '')
  if (pair) lensScope.set('pair', pair.b)
  if (record) {
    lensScope.set('doc', record.id)
    lensScope.set('q', record.title)
  }
  const lensUrl = lens.status === 'ready' && lens.data.integrated
    ? withQuery('/reference/evidence-lens/', lensScope) : undefined
  const lensLink = lensUrl && <a className="rp-tool" href={lensUrl}><ScanLine size={16} aria-hidden />证据透镜</a>
  const overview = () => setScope({}, [])
  const contextLabel = word?.term ?? topic ?? '知识全景'

  return <ExpeditionShell surface="research" position="第四站 · 证据研究室">
    <article className="research-plate" ref={atlas} aria-labelledby="rp-title" onKeyDown={event => {
      if (event.key === 'Escape' && !indexOpen && (pair || record)) {
        event.preventDefault()
        closePanel()
      }
    }}>
      <header className="rp-mast">
        <div><h1 id="rp-title">证据研究室</h1><p>合规知识图鉴</p></div>
        <div className="rp-tools">
          <button ref={openIndex} type="button" className="rp-tool" disabled={!catalogue}
            aria-haspopup="dialog" aria-expanded={indexOpen}
            onClick={() => edit({ view: 'terms' })}><Search size={16} aria-hidden />研究词索引</button>
          {lensLink}
        </div>
      </header>
      {available ? <>
        <nav className="rp-nav" aria-label="研究焦点">
          {topic || word ? <>
            <button type="button" className="rp-back" onClick={goBack}><ArrowLeft size={16} aria-hidden /><span>上一焦点</span></button>
            <button type="button" onClick={overview}>知识全景</button>
            <ChevronRight size={13} aria-hidden />
            {word && topic && <>
              <button type="button" onClick={() => chooseTopic(topic)}>{topic}</button>
              <ChevronRight size={13} aria-hidden />
            </>}
          </> : null}
          <strong className="rp-context-current" tabIndex={-1} aria-current="location">{contextLabel}</strong>
          {word && <span className="rp-scope-count">{word.count} 篇 · {related.length} 个共现词</span>}
          {!word && territory && territory.groups.length > 1 && <label className="rp-category">
            <span>馆藏类别</span>
            <select value={group ?? ''} onChange={event => edit({
              group: event.target.value || null, view: null, pair: null, pairFrom: null, doc: null, edge: null,
            })}>
              <option value="">全部类别</option>
              {territory.groups.map(category => <option key={category}>{category}</option>)}
            </select>
          </label>}
        </nav>
        <div className="rp-body">
          <div className="rp-visual">
            <ResearchPlate catalogue={catalogue} topic={topic} term={word?.term} entries={entries}
              documents={word ? catalogue.documents : scopedDocuments} selectedPair={pair}
              still={motion !== 'running'} chooseTopic={chooseTopic} chooseTerm={chooseTerm} compare={compare} />
            <div className="rp-legend" aria-label="图例">
              <span><i className="rp-key-territory" />馆藏主题</span>
              <span><i className="rp-key-term" />研究词</span>
              <span><i className="rp-key-evidence" />同篇共现</span>
              <details>
                <summary>关系说明</summary>
                <p>同篇共现指两词编入同一篇文献。共同主题取两词各自所属的馆藏主题交集。引用以原文引证为据，馆藏索引暂无文献间引证登记。</p>
              </details>
            </div>
          </div>
          <ResearchMargin catalogue={catalogue} territory={territory} group={group} matches={matches}
            word={word} neighborCount={related.length} pair={pair} shared={shared} record={record} documents={documents}
            chooseTerm={chooseTerm} chooseRecord={chooseRecord} openRelations={() => edit({ view: 'relations' })}
            close={closePanel} read={read} lensUrl={lensUrl} />
        </div>
      </> : <section className="rp-status" role={api.status === 'error' ? 'alert' : 'status'}>
        {api.status === 'loading' ? <h2>正在读取馆藏编目…</h2> : api.status === 'error' ? <>
          <h2>暂时无法读取研究词</h2><p>{api.message}</p><button type="button" onClick={api.retry}>重新读取</button>
        </> : <>
          <h2>{catalogue?.terms.length ? '未找到该研究词' : '尚无可公开的研究词'}</h2>
          <button type="button" onClick={overview}><ArrowLeft size={15} aria-hidden />返回知识全景</button>
        </>}
      </section>}
      {indexOpen && catalogue && <Suspense fallback={<p className="rp-sheet-loading" role="status">正在打开研究词索引…</p>}>
        <div className="ec-manuscript">
          <IndexSheet lensLink={lensLink} view={view ?? 'terms'} term={word?.term ?? ''} docs={word?.documents ?? []}
            entries={catalogue.terms} query={query} edit={edit} choose={term => chooseTerm(term)} read={read}
            fullText={fullText} queryTopic={queryTopic} compare={term => { if (word) compare(word.term, term) }}
            indexButton={openIndex} />
        </div>
      </Suspense>}
    </article>
  </ExpeditionShell>
}
