import { useEffect, useRef } from 'react'
import { ArrowUpRight, X } from 'lucide-react'

export default function WallMapInspection({ open, close }: { open: boolean; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const node = dialog.current
    if (!open || !node) return
    node.showModal()
    return ()=>{if(node.open)node.close()}
  },[open])
  return <dialog ref={dialog} className="atlas-foldout atlas-wall-inspection" aria-label="墙面地质图版" onCancel={e=>{e.preventDefault();close()}}>
    {open && <>
      <header>
        <div><h2>南美洲地质图</h2><a href="https://pubs.usgs.gov/publication/mf868A" target="_blank" rel="noreferrer">美国地质调查局 · MF-868-A <ArrowUpRight size={14} aria-hidden /></a></div>
        <button className="atlas-action" type="button" onClick={close}><X size={17} aria-hidden /> 关闭墙图</button>
      </header>
      <img src="/atlas/south-america-geology.webp" alt="南美洲地质图原版，地质单元的图例位于右下方。" />
    </>}
  </dialog>
}
