import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { AnimatePresence, motion, useIsPresent } from 'motion/react'
import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Crosshair, Minus, Plus, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { displayDate, publicSource } from '../api'
import { damp } from '../atlas/easing'
import { useCamera, usePlateDrag } from './gestures'
import { clamp, layout, origin, restoredCamera, restoredPins, type Camera, type Point, type ResearchDocument } from './model'

export type Edit = (patch: Record<string, string | null>, replace?: boolean) => void
export type Reader = (id?: string) => string
const cameraCode = (c: Camera) => c.k === 1 && !c.x && !c.y ? null : [c.x,c.y,c.k].map(v => v.toFixed(4)).join(',')
function InkRelation({id,active,dim,still,children}: {id:string;active:boolean;dim:boolean;still:boolean;children:ReactNode}) {
  const present = useIsPresent()
  return <motion.g data-edge-id={id} data-active={active} data-present={present} style={{opacity:dim ? .22 : 1}}
    exit={{opacity:0,transition:{duration:still ? 0 : .16}}}>{children}</motion.g>
}

// Use the Gallery's time-based camera damping for a continuous focus pull.
// Restarting after a second selection starts at the leaf's actual inclination.
function useInclination(target: number, still: boolean) {
  const [angle,setAngle] = useState(target)
  const value = useRef(target)
  useLayoutEffect(() => {
    let frame = 0, previous = performance.now()
    function tick(now: number) {
      const next = damp(value.current,target,14,Math.min(.06,(now - previous)/1000))
      previous = now
      value.current = still || Math.abs(next - target) < .02 ? target : next
      setAngle(value.current)
      if (value.current !== target) frame = requestAnimationFrame(tick)
    }
    if (value.current !== target) tick(previous)
    return () => cancelAnimationFrame(frame)
  },[target,still])
  return angle
}

function Leaf({ doc, term, index, point, depth, width, camera, focused, muted, still, dragging,
  onFocus, onClose, onDrag, read, onExplore, onCompare }: {
    doc: ResearchDocument; term: string; index: number; point: Point; depth: number; width: number; camera: Camera
    focused: boolean; muted: boolean; still: boolean; dragging: boolean
    onFocus: () => void; onClose: () => void; onDrag: (p: Point | null, commit?: boolean) => void; read: Reader
    onExplore: (term: string, id: string) => void; onCompare: (term: string) => void
  }) {
  const root = useRef<HTMLDivElement>(null)
  const present = useIsPresent()
  const closeButton = useRef<HTMLButtonElement>(null)
  const sourceButton = useRef<HTMLButtonElement>(null)
  const wasFocused = useRef(false)
  const suppressed = usePlateDrag(root, !focused, camera.k, point, onDrag)
  const attribution = doc.keywords.find(k => k.term === term)
  const inclination = useInclination(focused ? 0 : [-1.7,1.1,-.7,1.4][index % 4],still)
  useEffect(() => {
    if (focused) closeButton.current?.focus({ preventScroll: true })
    else if (wasFocused.current) sourceButton.current?.focus({ preventScroll: true })
    wasFocused.current = focused
  }, [focused])
  const scale = focused ? 1 / camera.k : depth
  return <motion.div ref={root} className="ec-node" data-doc-id={doc.id} data-focused={focused} data-dragging={dragging} data-present={present}
    style={{ width, zIndex:focused ? 11 : Math.round(depth * 5), transformOrigin:'0 0', opacity:muted ? .20 : 1,
      transform:`translate3d(${point[0]}px,${point[1]}px,0) scale(${scale})` }}
    exit={{ opacity:0, transition:{duration:still ? 0 : .18} }}>
    <div className="ec-leaf" data-open={focused} style={{ transform:`translate(-50%,-50%) rotate(${inclination}deg)` }}>
      {focused && <button ref={closeButton} className="ec-close-leaf" onClick={onClose} aria-label="收起证据手记"><X size={18}/></button>}
      <button ref={sourceButton} type="button" className="ec-doc-target" aria-expanded={focused}
        onClick={() => { if (!suppressed()) { if (focused) onClose(); else onFocus() } }}>
        <span className="ec-sr-only">{focused ? '收起文献手记' : '聚焦文献'} · </span>
        <span className="ec-specimen-mark"><i/>{String(index + 1).padStart(2,'0')}<span> / </span>{displayDate(doc.publishDate)}</span>
        <strong>{doc.title}</strong>
        <span className="ec-byline">{doc.sourceName}</span>
      </button>
      {focused && <section className="ec-focus-body" aria-label="证据手记">
        <p className="ec-summary">{doc.summary || (doc.excerpt ? '馆藏原文摘录 · ' + doc.excerpt : '该条馆藏尚未编目摘要。')}</p>
        {attribution && <details className="ec-basis-details">
          <summary>关联依据 · {term}</summary>
          <p>{attribution.kind === 'legacy-index' ? '原课程编目' : '已核原文索引'} · {attribution.basis}</p>{attribution.locator && <small>{attribution.locator}</small>}
          {publicSource(attribution.sourceUrl) && <a href={attribution.sourceUrl} target="_blank" rel="noreferrer">核对来源 <ArrowUpRight size={13}/></a>}
        </details>}
        <details className="ec-basis-details"><summary>文献编目</summary>
          <dl className="ec-record-fields">
            <dt>馆藏主题</dt><dd>{doc.topic}</dd>
            <dt>政策类别</dt><dd>{doc.category || '未编目'}</dd>
            <dt>业务环节</dt><dd>{doc.businessStage || '未编目'}</dd>
            <dt>历史课程风险标签</dt><dd>{doc.historicalRisk || '未评估'}</dd>
          </dl>
          {doc.historicalRisk && <small>此标签源自课程编目，企业风险评级须另行核查。</small>}
        </details>
        {doc.keywords.some(edge => edge.term !== term) && <details className="ec-basis-details">
          <summary>本篇其他研究词</summary>
          <ul className="ec-reference-terms">{doc.keywords.filter(edge => edge.term !== term).map(edge => <li key={edge.term}>
            <button onClick={() => onExplore(edge.term,doc.id)}>{edge.term}<ArrowRight size={13}/></button>
            <button onClick={() => onCompare(edge.term)} aria-label={`查看与${edge.term}的共同文献`}>共同文献</button>
          </li>)}</ul>
        </details>}
        <div className="ec-read-row"><Link to={read(doc.id)}><BookOpen size={15}/> 阅读文献正文 <ArrowRight size={15}/></Link></div>
      </section>}
    </div>
  </motion.div>
}

function curve(center: Point, target: Point) {
  const [cx,cy] = center, [x,y] = target
  const bend = (x - cx) * .49
  return `M${cx},${cy} C${cx + bend},${cy} ${x - bend * .65},${y} ${x},${y}`
}

export default function Space({term, documents, query, edit, read, still, onRelations, onExplore, onCompare}: {
  term: string; documents: ResearchDocument[]; query: URLSearchParams; edit: Edit; read: Reader; still: boolean; onRelations: () => void
  onExplore: (term: string, id: string) => void; onCompare: (term: string) => void
}) {
  const stage = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 1000, height: 440 })
  useLayoutEffect(() => {
    const el = stage.current
    if (!el) return
    function measure() { if (el) setSize({ width: el.clientWidth, height: el.clientHeight }) }
    measure()
    const resize = new ResizeObserver(measure)
    resize.observe(el)
    return () => resize.disconnect()
  }, [])
  const { width, height } = size
  const narrow = width < 660, limit = narrow ? 2 : 4
  const totalPages = Math.max(1, Math.ceil(documents.length / limit))
  const page = clamp(Math.trunc(Number(query.get('page')) || 1), 1, totalPages)
  const selected = documents.find(d => d.id === query.get('doc'))
  const edge = documents.find(d => d.id === query.get('edge'))
  const [hover, setHover] = useState<string | null>(null)
  const hoverDoc = documents.find(d => d.id === hover)
  const annotated = edge ?? hoverDoc
  const basis = annotated?.keywords.find(k => k.term === term)
  const subset = documents.slice((page - 1) * limit, page * limit)
  if (selected && !subset.some(d => d.id === selected.id)) subset[subset.length - 1] = selected
  const ids = subset.map(d => d.id).join(',')
  const pins = useMemo(() => restoredPins(query.get('pins')), [query])
  const arrangement = useMemo(() => layout(ids ? ids.split(',') : [], width, height, narrow, pins), [ids, width, height, narrow, pins])
  const [held, setHeld] = useState<{ id: string; at: Point } | null>(null)
  const saved = restoredCamera(query.get('cam'))
  const { camera, magnify, shift } = useCamera(stage, saved, c => {
    const next = cameraCode(c)
    if (next !== (query.get('cam') || null)) edit({ cam: next }, true)
  })
  const [cx,cy] = arrangement.center
  const focusPoint: Point = [(width * .5 - camera.x * width) / camera.k, (height * .5 - camera.y * height) / camera.k]
  function dragNode(id: string, point: Point | null, commit = false) {
    if (commit) {
      setHeld(null)
      if (!point) return
      const next = new Map(pins)
      next.delete(id)
      next.set(id, [clamp(point[0] / width, .1,.9),clamp(point[1] / height, .1,.9)])
      edit({ pins: [...next].slice(-16).map(([key,p]) => [key,...p.map(n => n.toFixed(4))].join(',')).join('~') }, true)
    } else if (point) setHeld({ id, at: point })
  }
  const eye: Point = [cx - camera.x * width / camera.k, cy - camera.y * height / camera.k]
  const depths = arrangement.plates.map((_,i) => {
    // Perspective projection f/(f-z): rear plates recede, foreground plates
    // travel farther when the manuscript is panned. Type remains live DOM.
    const z = (narrow ? [-45,24] : [-92,-59,26,52])[i]
    return 780 / (780 - z)
  })
  function project(point: Point, factor: number): Point {
    return [eye[0] + (point[0]-eye[0])*factor,eye[1] + (point[1]-eye[1])*factor]
  }
  const spots = arrangement.plates.map((p,i) => project(held?.id === p.id ? held.at : [p.x,p.y],depths[i]))
  function clearFocus() { edit({ doc:null, edge:null }) }
  function reset() { edit({ cam:cameraCode(origin), pins:null, edge:null, doc:null }, true) }
  function key(event: KeyboardEvent<HTMLDivElement>) {
    if (event.ctrlKey || event.metaKey || event.altKey || event.target instanceof HTMLInputElement) return
    if (event.key === 'Escape') { if (selected || edge) { event.preventDefault(); clearFocus() }; return }
    if (event.target !== stage.current) return
    switch (event.key) {
      case '+': case '=': magnify(1.18); break
      case '-': magnify(1 / 1.18); break
      case 'ArrowLeft': shift(35,0); break
      case 'ArrowRight': shift(-35,0); break
      case 'ArrowUp': shift(0,35); break
      case 'ArrowDown': shift(0,-35); break
      case 'Home': reset(); break
      default: return
    }
    event.preventDefault()
  }
  return <>
    <div className="ec-scene" data-still={still} data-dragging={!!held}>
      <div className="ec-terrain" aria-hidden="true" />
      <div className="ec-axis" aria-hidden="true" />
      <div ref={stage} className="ec-viewport" role="group" aria-label="文献与研究词关系图，可用方向键平移，加减键缩放，Home 复位"
        tabIndex={0} onKeyDown={key} onClick={e => {
          if ((selected || edge) && !(e.target as Element).closest('button,a,.ec-node,.ec-edge-hit,details')) clearFocus()
        }}>
        <div className="ec-world" style={{ transform:`translate3d(${camera.x * width}px,${camera.y * height}px,0) scale(${camera.k})` }}>
          <svg className="ec-edges" width={width} height={height} aria-label="文献编目关系">
            <AnimatePresence>
              {subset.map((d,i) => {
                const path = curve(arrangement.center,selected?.id === d.id ? focusPoint : spots[i])
                const active = annotated?.id === d.id
                const dim = Boolean(selected && selected.id !== d.id)
                return <InkRelation key={d.id} id={d.id} active={active} dim={dim} still={still}>
                  <path className="ec-line" pathLength={1} d={path}
                    style={{d:`path("${path}")`, transitionDelay:`0s,${i * .09}s`}}/>
                  <path className="ec-edge-hit" d={path} style={{d:`path("${path}")`}} role="button" tabIndex={selected ? -1 : 0}
                    aria-label={`查看${term}与《${d.title}》的关联依据`} onPointerEnter={() => setHover(d.id)} onPointerLeave={() => setHover(null)}
                    onFocus={() => setHover(d.id)} onBlur={() => setHover(null)} onClick={() => edit({ edge:d.id,doc:null })}
                    onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); edit({edge:d.id,doc:null}) } }}/>
                </InkRelation>
              })}
            </AnimatePresence>
          </svg>
          <button type="button" className="ec-hub" onClick={onRelations}
            style={{left:cx,top:cy,opacity:selected ? .18 : 1}}>
            <span className="ec-hub-ring" aria-hidden="true"><i/><i/></span>
            <span className="ec-hub-paper"><small>研究词</small><strong>{term}</strong><em>{documents.length} 篇关联文献</em></span>
            <span className="ec-sr-only">，查看完整关系</span>
          </button>
          <AnimatePresence>
            {subset.map((d,i) => {
              const active = d.id === selected?.id
              const depth = depths[i]
              return <Leaf key={d.id} doc={d} term={term} index={(page - 1) * limit + i}
                point={active ? focusPoint : spots[i]} depth={depth} camera={camera} width={active ? Math.min(450,width - 20) : arrangement.leaf}
                focused={active} muted={!!selected && !active} still={still} dragging={held?.id === d.id}
                onDrag={(p,c) => dragNode(d.id,p ? project(p,1/depth) : null,c)} onFocus={() => {setHover(null); edit({ doc:d.id,edge:null })}}
                onClose={clearFocus} read={read} onExplore={onExplore} onCompare={onCompare}/>
            })}
          </AnimatePresence>
        </div>
      </div>
      {annotated && basis && !selected && <div className="ec-relation-note" role="status">
        {edge && <button aria-label="收起关联依据" onClick={() => {setHover(null); edit({edge:null})}}><X size={16}/></button>}
        <small>关联依据 · {term}</small><p>{basis.basis}</p>
        {edge && <button className="ec-note-open" onClick={() => edit({doc:edge.id,edge:null})}>聚焦文献 <ArrowRight size={14}/></button>}
      </div>}
    </div>
    <div className="ec-caption">
      <div className="ec-caption-copy"><span className="ec-key"><i/> 文献编目关联</span>
        <button onClick={onRelations}>全部关系 <ArrowUpRight size={13}/></button></div>
      <div className="ec-manipulate" aria-label="图版操作">
        {totalPages > 1 && <span className="ec-paging">
          <button aria-label="上一组文献" disabled={page === 1} onClick={() => edit({page:String(page - 1),doc:null,edge:null})}><ArrowLeft size={14}/></button>
          <small>{page} / {totalPages}</small>
          <button aria-label="下一组文献" disabled={page === totalPages} onClick={() => edit({page:String(page + 1),doc:null,edge:null})}><ArrowRight size={14}/></button></span>}
        <button aria-label="缩小图版" disabled={camera.k < .705} onClick={() => magnify(1 / 1.18)}><Minus size={16}/></button>
        <button aria-label="放大图版" disabled={camera.k > 1.995} onClick={() => magnify(1.18)}><Plus size={16}/></button>
        <button aria-label="复位图版" onClick={reset}><Crosshair size={17}/></button>
      </div>
    </div>
  </>
}
