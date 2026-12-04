import { useLayoutEffect, useRef } from 'react'
import type { AtlasSite } from './catalogue'
import { ownershipReport, siteDossiers } from './siteDossiers'

type Props = {
  site: AtlasSite
  fromWorld: boolean
  neighbors: AtlasSite[]
  onNeighbor: (site: AtlasSite) => void
  onClose: () => void
  onSurvey: () => void
  onSources: () => void
}

export default function SiteDossier({ site, fromWorld, neighbors, onNeighbor, onClose, onSurvey, onSources }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const profile = siteDossiers[site.id]
  useLayoutEffect(() => {
    const element = dialog.current
    if (!element) return
    const trigger = document.activeElement
    element.showModal()
    return () => {
      element.close()
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({preventScroll: true})
    }
  }, [])
  return <dialog ref={dialog} className="atlas-project-folio" aria-labelledby="atlas-folio-name"
    onCancel={event => { event.preventDefault(); onClose() }}
    onKeyDown={event => { if (event.key === 'Escape') event.stopPropagation() }}>
    <header>
      <p>矿区档案</p>
      <button type="button" aria-label="合上矿区档案" onClick={onClose}>合上</button>
    </header>
    <h2 id="atlas-folio-name">{profile.name}</h2>
    {neighbors.length>1 && <nav className="atlas-folio-neighbors" aria-label="邻近矿区">
      {neighbors.map(neighbor=><button key={neighbor.id} type="button" aria-pressed={neighbor.id===site.id}
        onClick={()=>onNeighbor(neighbor)}>{neighbor.label}</button>)}
    </nav>}
    <p className="atlas-folio-location">{profile.location}</p>
    <p className="atlas-folio-location">图版代表点 · WGS84 · {Math.abs(site.point.lat).toFixed(4)}°{site.point.lat < 0 ? 'S' : 'N'}
      {'　'}{Math.abs(site.point.lon).toFixed(4)}°{site.point.lon < 0 ? 'W' : 'E'}</p>
    <dl>
      <dt>矿种</dt><dd>{profile.minerals}</dd>
      <dt>开采方式</dt><dd>{profile.method}</dd>
      <dt>运营状态</dt><dd>{profile.status}</dd>
      <dt>经营与权益</dt><dd>{profile.operator}</dd>
    </dl>
    <p className="atlas-folio-note">权益口径截至 <time dateTime="2026-06-30">2026-06-30</time>，项目资料核对于 <time dateTime="2026-12-04">2026-12-04</time>。图版依据公开高程、土地覆盖绘制。树形与水彩设色为生态演绎。</p>
    <details>
      <summary>项目资料出处</summary>
      <a href={profile.projectUrl} target="_blank" rel="noreferrer">紫金矿业 · 项目概况 ↗</a>
      <a href={ownershipReport} target="_blank" rel="noreferrer">紫金矿业 · 2026 年上半年主要矿山权益 ↗</a>
      {profile.supporting?.map(source => <a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.title} ↗</a>)}
    </details>
    <footer>
      {fromWorld ? <button type="button" onClick={onSurvey}>进入区域测绘 ↗</button>
        : <button type="button" onClick={onSources}>查看矿区原始来源 ↗</button>}
    </footer>
  </dialog>
}
