import { createRoot } from 'react-dom/client'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight, BookMarked, FilePenLine, ListFilter, Pause, Play, X } from 'lucide-react'
import '@fontsource-variable/newsreader'
import '../atlas/tokens.css'
import { toggleStageMotion, useStageMotion } from '../stageMotion'
import relief from '../expeditionHome/prologue/plates/zijinshan-print.webp'
import { readDossiers, type Dossiers, type Exercise, type RegistryRecord } from './api'
import { groups, inGroup, quantity, romans } from './groups'
import { Archipelago } from './Archipelago'
import { FolderStack } from './FolderStack'
import { RecordSheet } from './RecordSheet'
import { ExerciseSheet } from './ExerciseSheet'
import { adminApi, explainError, type DraftInput, type RegistryDocument } from '../admin/api'
import { RegistrySession, managedDossiers, entry } from './managed'
import { notifyPublishedChange } from '../api'
import { RegistryEditor } from './RegistryEditor'
import { initialIndex, RegistryIndex, RegistryReceipts } from './RegistryTools'
import './registry.css'
import './managed.css'

const managed = document.documentElement.dataset.registry === 'managed'

type Panel = 'index' | 'map' | 'receipts' | null
const dataKey = () => new URLSearchParams(location.search).get('file')

// The animated duplicate is visual only. Its live counterpart underneath owns focus and input.
function paperImpression(element: HTMLElement) {
  const copy = element.cloneNode(true) as HTMLElement
  copy.setAttribute('aria-hidden', 'true')
  copy.inert = true
  for (const node of [copy, ...copy.querySelectorAll<HTMLElement>('[id],[data-testid],[aria-labelledby],[for]')]) {
    for (const attr of ['id', 'data-testid', 'aria-labelledby', 'for']) node.removeAttribute(attr)
  }
  return copy
}

function Registry({onLogout}:{onLogout?:()=>void}) {
  const [data, setData] = useState<Dossiers | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [indexState,setIndexState]=useState(initialIndex)
  const [auditPage,setAuditPage]=useState(1)
  const [selection, setSelection] = useState(() => ({file:dataKey(), from:null as string | null, direct:true}))
  const {file} = selection
  const byKeyboard = useRef(false)
  const oldPaper = useRef<HTMLElement | null>(null)
  const layers = useRef<HTMLDivElement>(null)
  const [panel, setPanel] = useState<Panel>(()=>managed && new URLSearchParams(location.search).get('panel')==='receipts' ? 'receipts' : null)
  const [editor,setEditor]=useState<'new'|'record'|null>(null)
  const [detail,setDetail]=useState<RegistryDocument>()
  const [candidate,setCandidate]=useState<DraftInput>()
  const [receipt,setReceipt]=useState('')
  const [issue,setIssue]=useState('')
  const [detailAttempt, retryDetail]=useState(0)
  const dirty=useRef(false)
  const onDirty=useCallback((value:boolean)=>{dirty.current=value},[])
  const canLeave=()=>!dirty.current||window.confirm('此页有未保存的编辑。可在本标签页恢复，仍要离开吗？')
  const [search, setSearch] = useState('')
  const [unanimated, setUnanimated] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const motion = useStageMotion()
  const newestExercise = useRef<Exercise | null>(null)
  const activeRecord = data?.records.find(record => record.id === file)
  const exerciseOpen = file === 'exercise' && Boolean(data?.exercise)
  const editing=editor==='new'||(editor==='record'&&Boolean(activeRecord))
  const active = activeRecord ? groups.findIndex(g => inGroup([activeRecord], g).length > 0) : null
  const opened = exerciseOpen || editing || active !== null
  const previous = data?.records.find(record => record.id === selection.from)
  const sameFolder = Boolean(previous && active !== null && inGroup([previous], groups[active]).length)
  const turn = !opened ? 'closed' : motion !== 'running' || selection.direct ? 'direct' :
    !previous || active === null ? 'open' : sameFolder ? 'leaf' : 'folder'
  const turnMillis = turn === 'leaf' ? 480 : turn === 'folder' ? 540 : turn === 'open' ? 650 : 0
  const changeFile = useCallback((id: string | null, direct: boolean) => {
    const old = document.querySelector<HTMLElement>('[data-testid="registry-sheet"]')
    oldPaper.current = old && !direct ? paperImpression(old) : null
    setSelection(current => current.file === id ? current : {file:id, from:current.file, direct})
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    const read=managed?managedDossiers:readDossiers
    read(controller.signal).then(payload => {
      if (!controller.signal.aborted) {newestExercise.current = payload.exercise;setData(payload); setLoadError(false)}
    })
      .catch(() => { if (!controller.signal.aborted) setLoadError(true) })
    return () => controller.abort()
  }, [attempt])
  useEffect(() => {
    const pop = () => {
      if(dirty.current && !window.confirm('当前编辑未保存。仍要离开吗？')){
        const url=new URL(location.href)
        if(file)url.searchParams.set('file',file);else url.searchParams.delete('file')
        history.pushState(null,'',url);return
      }
      setEditor(null);changeFile(dataKey(), true); setPanel(null)
    }
    window.addEventListener('popstate', pop)
    return () => window.removeEventListener('popstate', pop)
  }, [changeFile,file])
  useEffect(()=>{
    const warn=(event:BeforeUnloadEvent)=>{if(dirty.current){event.preventDefault();event.returnValue=''}}
    window.addEventListener('beforeunload',warn)
    return ()=>window.removeEventListener('beforeunload',warn)
  },[])
  useEffect(()=>{
    if(editor!=='record'||!file)return
    const request=new AbortController()
    adminApi.registryDocument(file,request.signal).then(setDetail).catch(failure=>{
      if(!request.signal.aborted)setIssue(explainError(failure))
    })
    return ()=>request.abort()
  },[editor,file,detailAttempt])
  useEffect(() => {
    if (panel && dialog.current && !dialog.current.open) dialog.current.showModal()
    if (!panel && dialog.current?.open) dialog.current.close()
  }, [panel])
  useLayoutEffect(() => {
    if (opened) document.querySelector<HTMLElement>('#rg-read-title,#rg-ex-title,#rg-edit-title')?.focus({preventScroll:true})
  }, [file, opened, editing])
  useLayoutEffect(() => {
    const host = layers.current
    const paper = document.querySelector<HTMLElement>('[data-testid="registry-sheet"]')
    const outgoing = oldPaper.current
    oldPaper.current = null
    if (!host || !paper || !outgoing || !previous || !activeRecord || active === null || !data || (turn !== 'leaf' && turn !== 'folder')) return
    const groupAt = (record: RegistryRecord) => groups.findIndex(group => inGroup([record], group).length)
    const backward = turn === 'leaf'
      ? data.records.indexOf(previous) > data.records.indexOf(activeRecord)
      : groupAt(previous) > active
    host.dataset.direction = backward ? 'backward' : 'forward'
    Object.assign(host.style, {left:paper.offsetLeft+'px', top:paper.offsetTop+'px', width:paper.offsetWidth+'px', height:paper.offsetHeight+'px'})
    const animations: Animation[] = []
    const animate = (element: HTMLElement, frames: Keyframe[], duration = turnMillis) => {
      const animation = element.animate(frames, {duration,easing:'cubic-bezier(.33,1,.68,1)',fill:'forwards'})
      animations.push(animation)
      return animation
    }
    const keepUnder = () => {
      host.append(outgoing)
      animate(outgoing, [{opacity:1},{opacity:.94,offset:.32},{opacity:0}], turnMillis * .76)
    }
    let movement: Animation
    if (turn === 'leaf') {
      const leaf = backward ? paperImpression(paper) : outgoing
      if (backward) keepUnder()
      leaf.classList.add('rg-turning-leaf')
      host.append(leaf)
      const frames = [{transform:'rotateY(0deg)',opacity:1},{transform:'rotateY(-27deg)',opacity:1,offset:.30},
        {transform:'rotateY(-110deg)',opacity:.84,offset:.77},{transform:'rotateY(-164deg)',opacity:0}]
      if (backward) {
        movement = animate(leaf, [{transform:'rotateY(-164deg)',opacity:0},{transform:'rotateY(-74deg)',opacity:1,offset:.29},{transform:'rotateY(0deg)',opacity:1}])
      } else movement = animate(leaf, frames)
    } else {
      keepUnder()
      const packet = paperImpression(paper)
      packet.classList.add('rg-moving-packet', 'rg-' + groups[active].className)
      host.append(packet)
      const from = backward ? -1 : 1
      const frames = [{transform:`translate(${from * 32}%, -4%) rotate(${from * 3}deg)`},
        {transform:`translate(${from * 7}%, -1%) rotate(${from * .7}deg)`,offset:.5},{transform:'none'}]
      movement = animate(packet, frames)
      const back = document.querySelector<HTMLElement>('[data-folder][data-active=true] .rg-file-back')
      if (back) animate(back, frames)
    }
    function clear() {
      for (const animation of animations) animation.cancel()
      host?.replaceChildren()
    }
    movement.addEventListener('finish', clear, {once:true})
    return clear
  }, [turn, turnMillis, active, previous, activeRecord, data])
  function navigate(id: string | null, saved=false) {
    if(!saved&&!canLeave())return
    setEditor(null);setIssue('')
    if (dialog.current?.open) dialog.current.close()
    const url = new URL(location.href)
    url.searchParams.delete('panel')
    if (id) url.searchParams.set('file', id)
    else url.searchParams.delete('file')
    if (url.href !== location.href) history.pushState(null, '', url)
    changeFile(id, byKeyboard.current || motion !== 'running')
    setPanel(null)
    if (id && id === file) requestAnimationFrame(() => document.querySelector<HTMLElement>('#rg-read-title,#rg-ex-title')?.focus({preventScroll:true}))
    if (window.scrollY > 0) window.scrollTo({top: 0, behavior:'instant'})
  }
  function select(record: RegistryRecord) {navigate(record.id)}
  function openGroup(index: number) {
    const documents=inGroup(data?.records ?? [],groups[index])
    // The illustrated Indonesian enquiry opens its own source sheet while that case is on file.
    const first=(index===0 ? documents.find(doc=>doc.id==='legacy-31') : undefined) ?? documents[0]
    if (first) select(first)
  }
  function close() {
    if(!canLeave())return
    navigate(null,true)
    requestAnimationFrame(() => {
      const focus = exerciseOpen ? document.querySelector<HTMLButtonElement>('[data-testid="registry-test"]') :
        document.querySelectorAll<HTMLButtonElement>('[data-testid="folder-tab"]')[active ?? 0]
      focus?.focus({preventScroll:true})
    })
  }
  function advance(step: number) {
    if (!data || !activeRecord) return
    const ordered = groups.flatMap(group => inGroup(data.records, group))
    const index = ordered.findIndex(r => r.id === file)
    const record = ordered[(index + step + ordered.length) % ordered.length]
    if (record) select(record)
  }
  const patchExercise = useCallback((next: Exercise) => {
    if (newestExercise.current && newestExercise.current.revision > next.revision) return
    newestExercise.current = next
    setData(previous => previous ? {...previous, exercise: next} : previous)
  }, [])
  async function reloadExercise() {
    const result = await readDossiers()
    if (!result.exercise) throw Error('测试卷未加载')
    patchExercise(result.exercise)
    return newestExercise.current ?? result.exercise
  }
  function openEditor(mode:'new'|'record', next?:DraftInput) {
    if(!canLeave())return
    setDetail(undefined);setIssue('');setCandidate(next);setPanel(null);setEditor(mode)
  }
  function recordSaved(id:string) {
    setAttempt(value=>value+1)
    notifyPublishedChange()
    if(editor==='new'){navigate(id,true);setReceipt('草稿已保存。')}
  }
  function updateRecord(next:RegistryDocument) {
    setData(current=>current && {...current,records:current.records.map(row=>row.id===next.id ? entry(next) : row)})
    setAttempt(n=>n+1)
    notifyPublishedChange()
  }
  const matches = (data?.records ?? []).filter(r => [r.title,r.sourceName,r.id,r.region,r.topic].join(' ').toLowerCase().includes(search.trim().toLowerCase()))
  return <main className="rg-room" data-design="atlas" data-open={opened} data-motion={motion} data-keyboard={unanimated}
    data-managed={managed || undefined} onPointerDown={() => {byKeyboard.current = false; setUnanimated(false)}} onKeyDown={event => {
      byKeyboard.current = true; setUnanimated(true)
      if (panel || editing || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return
      if ((event.target as HTMLElement).closest('input,textarea,select,[contenteditable="true"]')) return
      if (event.key === 'Escape' && opened) {event.preventDefault();close()}
      if (activeRecord && (event.key === 'ArrowRight' || event.key === 'ArrowLeft')) {
        event.preventDefault();advance(event.key === 'ArrowRight' ? 1 : -1)
      }
    }}>
    <div className="rg-room-inner">
      <header className="rg-masthead">
        <a className="rg-imprint" href="/?object=archive" title="返回勘探手记第五站"><img src="/mineral-mark.svg" alt=""/><span>紫金矿业勘探图鉴<small>GEOLOGICAL EXPEDITION ATLAS</small></span></a>
        <nav aria-label="编目工具"><button data-testid="registry-index" onClick={() => {setSearch('');setPanel('index')}}><ListFilter size={16}/> 直接索引</button>
          {managed ? <button onClick={()=>setPanel('receipts')}><FilePenLine size={16}/> 收件</button> :
            <button data-testid="registry-test" disabled={!data} onClick={() => navigate('exercise')}><FilePenLine size={16}/> 归档试卷</button>}
          <button className="rg-motion" title={motion === 'running' ? '暂停动效' : '启用动效'} aria-label={motion === 'running' ? '暂停动效' : '启用动效'}
            aria-pressed={motion !== 'running'} disabled={motion === 'reduced'} onClick={toggleStageMotion}>{motion === 'running' ? <Pause size={15}/> : <Play size={15}/>}</button>
        </nav>
      </header>
      <div className="rg-headwrap"><section className="rg-heading">
        <div className="rg-titling"><div className="rg-kicker"><span>STATION V</span><i/> 紫金矿业勘探档案</div>
          <h1>档案编目室</h1><p>The Field <em>Registry</em></p>
        </div>
        <figure className="rg-frontis"><img src={relief} alt=""/><figcaption>紫金山地貌图 <span>·</span> <a href="/GEOGRAPHY-NOTICES.txt" target="_blank" rel="noreferrer">图版来源</a></figcaption></figure>
      </section></div>
      <div className="rg-deskline"><span><BookMarked size={15}/> {opened ? '编目案台' : '案头卷宗'}</span><i/>
        <small>{data ? (managed?'馆藏件目　':'本次选件　') + quantity(data.records.length) : '正在读取件目'}</small></div>
      {loadError && <div className="rg-data-error" role="alert">未能读取卷宗。<button onClick={() => {setLoadError(false);setAttempt(a => a + 1)}}>重新读取</button></div>}
      {data && file && !activeRecord && !exerciseOpen && !editing && !loadError && <p className="rg-receipt" role="status">本目录未找到该档号。<button onClick={()=>setPanel('index')}>查找件目</button></p>}
      <section className="rg-table" aria-label="实体卷宗与核验单" data-turn={turn} data-turn-ms={turnMillis}>
        <FolderStack records={data?.records ?? []} active={active} ready={Boolean(data)} opened={opened}
          onOpen={openGroup} onPlate={() => setPanel('map')}/>
        {!editing && data && activeRecord && active !== null && active >= 0 && <RecordSheet key={activeRecord.id} current={activeRecord}
          records={inGroup(data.records, groups[active])} group={groups[active]} onRecord={select} onMove={advance} onClose={close} onEdit={managed?()=>openEditor('record'):undefined} onUpdate={managed?updateRecord:undefined} onPlate={() => setPanel('map')}/>}
        {data?.exercise && exerciseOpen && <ExerciseSheet exercise={data.exercise} onUpdate={patchExercise} onReload={reloadExercise} onClose={close}/>}
        {editing&&<article className="rg-reading rg-managed-sheet" aria-labelledby="rg-edit-title">
          <h2 id="rg-edit-title" tabIndex={-1}>{editor==='new'?'新收件 · 草稿':detail?.title??activeRecord?.title}</h2>
          {issue&&<p role="alert">{issue} <button onClick={()=>{setIssue('');retryDetail(n=>n+1)}}>重试</button></p>}
          {(editor==='new'||(detail?.id===file&&detail))?<RegistryEditor key={editor==='new'?'new':file} doc={editor==='record'?detail:undefined}
            candidate={candidate} onSaved={recordSaved} onDirty={onDirty}
            onClose={()=>{if(canLeave()){setEditor(null);setIssue('')}}}/>:!issue&&<p role="status">正在读取核验表。</p>}
        </article>}
        <div ref={layers} className="rg-turn-layers" inert aria-hidden="true"/>
      </section>
       {receipt&&<p role="status" className="rg-receipt">{receipt}</p>}
      <footer className="rg-footer">{managed&&<button onClick={()=>{if(canLeave())onLogout?.()}}>退出登录</button>}<span>紫金矿业 · 勘探档案编目室</span><span>{opened ? '← → 连续换件　 ·　 Esc 合卷' : '抽取卷签，或从直接索引选件'}</span></footer>
    </div>
    <dialog ref={dialog} className={'rg-dialog rg-dialog-' + panel} aria-labelledby="rg-dialog-title"
      onCancel={() => setPanel(null)} onKeyDownCapture={event => {
        if (event.key === 'Escape') {event.preventDefault();event.stopPropagation();setPanel(null)}
      }} onClick={event => {
        if (event.target === dialog.current) {
          const rect = dialog.current.getBoundingClientRect()
          if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) setPanel(null)
        }
      }}>
      <div className="rg-dialog-head"><span className="rg-eyebrow"><i/>{panel === 'map' ? 'Geographical plate' : 'Finding aid'}</span>
        <button aria-label="关闭" onClick={() => setPanel(null)}><X size={18}/></button></div>
      <h2 id="rg-dialog-title">{panel === 'map' ? '群岛地理索引' : panel==='receipts'?'收件与审计':'直接索引'}</h2>
      {!panel ? null : panel === 'map' ? <><Archipelago/><p>据 Natural Earth 海岸线与 NASA Blue Marble 地形图版编绘。此图用于定位文献涉及的地区。</p></> :
       panel==='receipts'?<RegistryReceipts auditPage={auditPage} setAuditPage={setAuditPage} onNew={candidate=>openEditor('new',candidate)}
          onImported={(created,skipped)=>{setReceipt('导入草稿 '+created+' 件，重复跳过 '+skipped+' 件。');setPanel(null);setAttempt(n=>n+1)}}/>:
       managed?<RegistryIndex records={data?.records??[]} onSelect={select} state={indexState} setState={setIndexState}/>:
       <><label className="rg-find"><span>查找件目</span><input autoFocus type="search" value={search} placeholder="题名、机构或档号" onChange={e => setSearch(e.target.value)}/></label>
         <div className="rg-index-list">{matches.map(r => {
           const i = groups.findIndex(g => inGroup([r], g).length)
           return <button key={r.id} onClick={() => select(r)}><i>{romans[i]}</i><span>{r.title}<small>{r.sourceName} · {r.id}</small></span><ArrowRight size={16}/></button>
         })}{!matches.length && <p>{data ? '没有符合条件的件目。' : '等待隔离资料库连接。'}</p>}</div>
       </>}
    </dialog>
  </main>
}
createRoot(document.getElementById('root')!).render(managed?<RegistrySession>{logout=><Registry onLogout={logout}/>}</RegistrySession>:<Registry/>)
