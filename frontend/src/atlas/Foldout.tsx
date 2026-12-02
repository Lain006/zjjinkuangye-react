import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Map, X } from 'lucide-react'
import { useStageMotion } from '../stageMotion'
import { damp, span } from './easing'

const plate = '/atlas/south-america-geology.webp'
const source = 'https://pubs.usgs.gov/publication/mf868A'
const aspect = 1502.28 / 1828.8
const columns = [0, 1, 2, 3]

/* Chronoscape ui/Flight.tsx, © 2026 Ijlal Ahmad, MIT.
 * Its 4 × 2 accordion is retained, with reversible progress and a static image after the last fold. */
export default function Foldout({ inBook = false }: { inBook?: boolean }) {
  const trigger = useRef<HTMLButtonElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const progress = useRef(0)
  const [unfolded, setUnfolded] = useState(false)
  const [viewing, setViewing] = useState(false)
  const [flat, setFlat] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)
  const motion = useStageMotion()
  const still = motion !== 'running'

  useEffect(() => {
    const root = dialog.current
    if (!viewing || !root) return
    root.showModal()
    return () => { if (root.open) root.close() }
  }, [viewing])

  useEffect(() => {
    const node = sheet.current
    if (!viewing || !node || !loaded) return
    let frame = 0
    let previous = performance.now()
    const hinges = Array.from(node.querySelectorAll<HTMLElement>('[data-fold-col]'))
    const lower = node.querySelector<HTMLElement>('[data-fold-row]')!
    let stage = node.parentElement!.getBoundingClientRect()
    const start = (trigger.current?.querySelector('.atlas-paper-packet') ?? trigger.current)?.getBoundingClientRect()
    function draw(now: number) {
      if (!node) return
      const target = unfolded ? 1 : 0
      const dt = Math.min(.064, (now - previous) / 1000)
      previous = now
      const next = still ? target : damp(progress.current, target, unfolded ? 4.6 : 6.2, dt)
      progress.current = Math.abs(next - target) < .006 ? target : next
      const t = progress.current
      const row = span(t, .25, .72)
      const col = [span(t, .37, .76), span(t, .45, .86), span(t, .57, .985)]
      lower.style.transform = `rotateX(${-179.4 * (1 - row)}deg)`
      for (const h of hinges) {
        const index = Number(h.dataset.foldCol) - 1
        h.style.transform = `rotateY(${(index % 2 ? -1 : 1) * 179.4 * (1 - col[index])}deg)`
      }
      const fly = span(t, 0, .42)
      const sx = start ? start.x + start.width / 2 - stage.left : stage.width / 2
      const sy = start ? start.y + start.height / 2 - stage.top : stage.height / 2
      const x = sx + (stage.width / 2 - sx) * fly
      const y = sy + (stage.height / 2 - sy) * fly
      const scale = (start ? Math.max(.17, Math.min(.82, start.width * 4 / stage.width)) : .4) * (1 - fly) + fly
      const openW = (1 + col.reduce((total, v) => total + v, 0)) * stage.width / 4
      const openH = (1 + row) * stage.height / 2
      node.style.transform = `translate3d(${x - openW * scale / 2}px,${y - openH * scale / 2}px,0) scale(${scale}) rotateZ(${-5 * (1 - fly)}deg)`
      if (t !== target) {
        frame = requestAnimationFrame(draw)
        return
      }
      if (unfolded) setFlat(true)
      else {
        setFlat(false)
        setViewing(false)
        trigger.current?.focus()
      }
    }
    draw(previous)
    const resize = () => {
      stage = node.parentElement!.getBoundingClientRect()
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(draw)
    }
    window.addEventListener('resize', resize)
    return () => { cancelAnimationFrame(frame); window.removeEventListener('resize', resize) }
  }, [unfolded, viewing, loaded, still])

  function open() {
    setFlat(false)
    setViewing(true)
    setUnfolded(true)
  }

  function close() {
    if (!loaded || failed || still) {
      setViewing(false)
      progress.current = 0
      trigger.current?.focus()
    }
    setFlat(false)
    setUnfolded(false)
  }

  return <>
    <button className="atlas-foldout-trigger" type="button" ref={trigger} onClick={open}>
      {inBook ? <i className="atlas-paper-packet" aria-hidden /> : <Map size={20} aria-hidden />}<span><strong>南美洲地质图</strong><small>展开 USGS 地质图版</small></span><span aria-hidden>↗</span>
    </button>
    <dialog ref={dialog} className={inBook ? `atlas-foldout atlas-plate-flight${flat ? ' is-fully-open' : ''}` : 'atlas-foldout'} aria-label="南美洲地质图折页" onClose={() => { if (!dialog.current?.open) trigger.current?.focus() }} onCancel={event => { event.preventDefault(); close() }}>
      {viewing && <>
        <header>
          <div><h2>南美洲地质图</h2><a href={source} target="_blank" rel="noreferrer">美国地质调查局 · MF-868-A <ArrowUpRight size={14} aria-hidden /></a></div>
          <button type="button" className="atlas-action" onClick={close}><X size={18} aria-hidden /> 收起图版</button>
        </header>
        <div className="atlas-map-stage" style={{ aspectRatio: aspect }}>
          <img className={flat ? 'atlas-map-on' : 'atlas-map-source'} src={plate}
            alt="USGS 南美洲地质图，图内以颜色与纹样标识地质单元，右下为原版图例。" onLoad={() => { setFailed(false); setLoaded(true) }} onError={() => setFailed(true)} />
          {!loaded && !failed && <p role="status">正在读取图版</p>}
          {failed && <p role="alert">本地图版暂不可读。<a href="https://pubs.usgs.gov/mf/0868a/plate-1.pdf">查看原版 PDF</a></p>}
          {loaded && <div ref={sheet} className="atlas-map-sheet" aria-hidden="true" style={{ visibility: flat ? 'hidden' : 'visible' }}>
            <MapRow row={0} /><div className="atlas-map-lower" data-fold-row=""><MapRow row={1} /></div>
          </div>}
        </div>
        <a className="atlas-map-original" href="https://pubs.usgs.gov/mf/0868a/plate-1.pdf" target="_blank" rel="noreferrer">原版 PDF 与图例 <ArrowUpRight size={14} aria-hidden /></a>
      </>}
    </dialog>
  </>
}

function MapRow({ row, column = 0 }: { row: number; column?: number }) {
  return <>
    <div className="atlas-map-tile" style={{ backgroundPosition: `${columns[column] * 100 / 3}% ${row * 100}%` }} />
    {column < 3 && <div className="atlas-map-hinge" data-fold-col={column + 1}>
      <MapRow row={row} column={column + 1} />
    </div>}
  </>
}
