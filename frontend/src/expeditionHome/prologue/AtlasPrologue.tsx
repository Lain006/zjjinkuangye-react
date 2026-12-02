import { useEffect, useRef, useState } from 'react'
import { sites } from '../../atlas/mining/catalogue'
import { toggleStageMotion, useStageMotion } from '../../stageMotion'
import { Hemisphere, type HemisphereSide } from './Hemisphere'
import terrainPrint from './plates/zijinshan-print.webp'
import './prologue.css'

const zijinshan = sites.find(site => site.id === 'zijinshan')!
const buritica = sites.find(site => site.id === 'buritica')!

function Compass({ className = '' }: { className?: string }) {
  return <svg className={className} viewBox="-54 -54 108 108" fill="none" aria-hidden="true">
    <circle r="32" stroke="currentColor" strokeWidth=".55" /><circle r="36" stroke="currentColor" strokeWidth=".85" />
    {Array.from({length: 8}, (_, i) => <g key={i} transform={`rotate(${i * 45})`}>
      <path d={i % 2 ? 'M0-31 5-5 0 0Z' : 'M0-46 6-7 0 0Z'} fill="currentColor" />
      <path d={i % 2 ? 'M0-31-5-5 0 0Z' : 'M0-46-6-7 0 0Z'} fill="#e3d7b6" stroke="currentColor" strokeWidth=".65" />
    </g>)}<circle r="3" fill="#aa5b3d" stroke="currentColor" strokeWidth=".8" />
  </svg>
}

function BookplateMark() {
  return <svg viewBox="0 0 36 36" width="32" height="32" aria-hidden="true" fill="none" stroke="currentColor">
    <circle cx="18" cy="18" r="15" strokeWidth=".8" /><circle cx="18" cy="18" r="13" strokeWidth=".5" />
    <path d="M6 24 15 9l4.2 8.6 3.4-5.4L30 24H6Zm4.4-1.7 5.2-8.6 1.2 3.6-2.2 3.1m6.1-3.8 1.5 2.2 1.6-.7 2.3 4.3M9 26h18M12 28h12" strokeWidth="1.05" />
  </svg>
}

function Arrow() {
  return <svg width="30" height="16" viewBox="0 0 30 16" fill="none" stroke="currentColor" aria-hidden="true">
    <path d="M2 8h25m-8-6 8 6-8 6" strokeWidth="1.2" />
  </svg>
}

export default function AtlasPrologue() {
  const [side, setSide] = useState<HemisphereSide>('eastern')
  const motion = useStageMotion()
  const sheet = useRef<HTMLElement>(null)
  const citations = useRef<HTMLDialogElement>(null)
  const citeTrigger = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const section = sheet.current
    if (!section) return
    if (motion !== 'running') {
      section.style.setProperty('--folio-travel', '0')
      return
    }
    let frame = 0
    let inView = true
    const update = () => {
      frame = 0
      const rect = section.getBoundingClientRect()
      const progress = Math.max(0, Math.min(1, -rect.top / rect.height))
      section.style.setProperty('--folio-travel', progress.toFixed(4))
    }
    const schedule = () => {
      if (inView && !frame) frame = requestAnimationFrame(update)
    }
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      if (inView) schedule()
    })
    observer.observe(section)
    window.addEventListener('scroll', schedule, {passive:true})
    schedule()
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', schedule)
      cancelAnimationFrame(frame)
    }
  }, [motion])

  return <section id="prologue" className="frontispiece" aria-labelledby="frontispiece-title" ref={sheet}>
    <header className="frontispiece-imprint">
      <span className="frontispiece-imprint-name"><BookplateMark /><span>紫金矿业<span className="frontispiece-imprint-slash">／</span>跨境合规研究</span></span>
      <button type="button" className="frontispiece-motion" disabled={motion === 'reduced'} onClick={toggleStageMotion}>
        <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" fill="currentColor">
          {motion === 'running' ? <path d="M3.6 3h2.5v10H3.6zm6 0h2.5v10H9.6z" /> : <path d="M4 2.5 13 8l-9 5.5z" />}
        </svg>{motion === 'reduced' ? '已减弱动效' : motion === 'paused' ? '继续动效' : '暂停动效'}
      </button>
    </header>
    <div className="frontispiece-sheet">
      <div className="frontispiece-heading">
        <p className="frontispiece-folio"><span />图鉴序章<span /></p>
        <h1 id="frontispiece-title">地质勘探图鉴</h1>
        <p className="frontispiece-subtitle" lang="en">Geological Expedition Atlas</p>
      </div>
      <div className="frontispiece-contents">
        <div className="frontispiece-tabs" role="group" aria-label="选择图版半球">
          {(['western', 'eastern'] as const).map(value => <button type="button" key={value}
            aria-pressed={side === value} onClick={() => setSide(value)}>{value === 'western' ? '西半球' : '东半球'}</button>)}
        </div>
        <div className="frontispiece-illustration">
          <div className="frontispiece-hemispheres">
            <Hemisphere side="western" site={buritica} active={side === 'western'} />
            <div className="frontispiece-meridian" aria-hidden="true"><span>N</span><Compass /><i>S</i></div>
            <Hemisphere side="eastern" site={zijinshan} active={side === 'eastern'} />
          </div>
          <div className="frontispiece-relief">
            <span className="frontispiece-field-note"><b>紫金山</b><i lang="en">Mt. Zijin</i></span>
            <img alt="根据福建上杭紫金山高程数据制成的斜视地貌版画" src={terrainPrint} decoding="async" />
            <span className="frontispiece-terrain-rule"><i />190–1,042 m</span>
          </div>
        </div>
      </div>
      <footer className="frontispiece-foot">
        <button className="frontispiece-source" ref={citeTrigger} onClick={() => citations.current?.showModal()} type="button">
          <span aria-hidden="true">※</span> 图版出处
        </button>
        <a className="frontispiece-open" href="#world-index">翻开空间总索引 <Arrow /></a>
        <span className="frontispiece-scale">正射投影 <i lang="en">Orthographic</i></span>
      </footer>
    </div>
    <dialog className="frontispiece-citations" ref={citations} aria-labelledby="frontispiece-citations-title"
      onClose={() => citeTrigger.current?.focus()}>
      <h2 id="frontispiece-citations-title">序章图版出处</h2>
      <p>东西半球以正射投影绘制。海岸线取自 Natural Earth，地表明暗取自 NASA Blue Marble。赤色落点可打开对应矿区的正式地图。</p>
      <p>紫金山图版从既有高程栅格重绘。山体设色与垂直夸张用于辨识地貌，图底取纸层刻纹。</p>
      <p lang="en">Produced using Copernicus WorldDEM-30 © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018 provided under COPERNICUS by the European Union and ESA. © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium. © OpenStreetMap contributors.</p>
      <p className="frontispiece-credit-links"><a href="https://www.naturalearthdata.com/about/terms-of-use/">Natural Earth</a>
        <a href="https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/">NASA</a>
        <a href="https://doi.org/10.5281/zenodo.7254221">WorldCover</a>
        <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
        <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a></p>
      <button type="button" onClick={() => citations.current?.close()}>合上图注</button>
    </dialog>
  </section>
}
