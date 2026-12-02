import { useRef, type PointerEvent } from 'react'
import westPlate from './plates/western.webp'
import eastPlate from './plates/eastern.webp'

export type HemisphereSide = 'western' | 'eastern'

const radius = 182
const center = 214
const degrees = Math.PI / 180
const centralMeridians = { western: -94, eastern: 86 }
const themes = {
  western: { chinese: '西半球', title: 'Hemisphærium Occidentale', land: [
    ['AMERICA', -105, 45], ['BOREALIS', -101, 39], ['AMERICA', -60, -13], ['AUSTRALIS', -61, -19],
    ['Oceanus', -129, -15], ['Pacificus', -129, -21],
  ] },
  eastern: { chinese: '东半球', title: 'Hemisphærium Orientale', land: [
    ['ASIA', 92, 43], ['AFRICA', 40, 9], ['AUSTRALIA', 132, -25],
    ['Oceanus', 75, -18], ['Indicus', 76, -25],
  ] },
} as const

function project(lon: number, lat: number, meridian: number) {
  return {
    x: center + radius * Math.cos(lat * degrees) * Math.sin((lon - meridian) * degrees),
    y: center - radius * Math.sin(lat * degrees),
  }
}

function grid(meridian: number) {
  const lines: string[] = []
  for (let i = -75; i <= 75; i += 15) {
    const points = []
    for (let lat = -90; lat <= 90; lat += 2) {
      const p = project(meridian + i, lat, meridian)
      points.push(`${p.x.toFixed(2)} ${p.y.toFixed(2)}`)
    }
    lines.push(`M${points.join('L')}`)
  }
  for (let lat = -75; lat <= 75; lat += 15) {
    const left = project(meridian - 90, lat, meridian)
    const right = project(meridian + 90, lat, meridian)
    lines.push(`M${left.x.toFixed(2)} ${left.y.toFixed(2)}H${right.x.toFixed(2)}`)
  }
  return lines.join('')
}

const graticules = { western: grid(-94), eastern: grid(86) }
const degreeTicks = Array.from({ length: 180 }, (_, i) => {
  const a = i * 2 * degrees
  const end = i % 5 === 0 ? 193 : 189
  return `M${(center + Math.sin(a) * 185).toFixed(2)} ${(center - Math.cos(a) * 185).toFixed(2)}L${(center + Math.sin(a) * end).toFixed(2)} ${(center - Math.cos(a) * end).toFixed(2)}`
}).join('')

export function Hemisphere({side, active, site}: {
  side: HemisphereSide
  active: boolean
  site: { id: string; label: string; point: { lon: number; lat: number } }
}) {
  const instrument = useRef<SVGSVGElement>(null)
  const readout = useRef<HTMLOutputElement>(null)
  const centerMeridian = centralMeridians[side]
  const caption = themes[side]
  const sitePoint = project(site.point.lon, site.point.lat, centerMeridian)
  const format = (lon: number, lat: number) =>
    `${Math.abs(lat).toFixed(2)}°${lat < 0 ? 'S' : 'N'}  ${Math.abs(lon).toFixed(2)}°${lon < 0 ? 'W' : 'E'}`
  const defaultReading = format(site.point.lon, site.point.lat)

  function reset() {
    instrument.current?.style.setProperty('--probe-x', `${sitePoint.x}px`)
    instrument.current?.style.setProperty('--probe-y', `${sitePoint.y}px`)
    if (readout.current) readout.current.value = defaultReading
  }
  function measure(event: PointerEvent<SVGSVGElement>) {
    if (event.pointerType === 'touch') return
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width * 428
    const y = (event.clientY - rect.top) / rect.height * 428
    const u = (x - center) / radius
    const v = (center - y) / radius
    const z2 = 1 - u * u - v * v
    if (z2 < 0) { reset(); return }
    const lon = ((centerMeridian + Math.atan2(u, Math.sqrt(z2)) / degrees + 540) % 360) - 180
    const lat = Math.asin(v) / degrees
    if (readout.current) readout.current.value = format(lon, lat)
    event.currentTarget.style.setProperty('--probe-x', `${x}px`)
    event.currentTarget.style.setProperty('--probe-y', `${y}px`)
  }

  return <figure className={`frontispiece-sphere frontispiece-sphere--${side}`} data-active={active || undefined}>
    <figcaption><span>{caption.chinese}</span><i lang="la">{caption.title}</i></figcaption>
    <div className="frontispiece-globe">
      <svg ref={instrument} viewBox="0 0 428 428" role="img" aria-label={`${caption.chinese}正射投影舆图`}
        onPointerMove={measure} onPointerLeave={reset}>
        <circle cx={center} cy={center} r="194" fill="#e8dfc7" stroke="#907f5f" strokeWidth=".8" />
        <image x={center-radius} y={center-radius} width={radius*2} height={radius*2}
          href={side === 'western' ? westPlate : eastPlate} />
        <g fill="none" stroke="#5d6352"><path d={graticules[side]} strokeWidth=".64" opacity=".71" />
          <circle cx={center} cy={center} r={radius} strokeWidth="1.4" />
          <circle cx={center} cy={center} r="185" strokeWidth=".7" /><path d={degreeTicks} strokeWidth="1" />
          <circle cx={center} cy={center} r="190.3" strokeWidth=".6" />
        </g>
        <path className="frontispiece-sounding" d="M214 32 A80 182 0 0 1 214 396" fill="none" stroke="#99533b" strokeWidth="1.15" />
        <g className="frontispiece-map-type">{caption.land.map(([label, lon, lat]) => {
          const p = project(lon, lat, centerMeridian)
          return <text key={label} x={p.x} y={p.y} className={label === label.toUpperCase() ? '' : 'frontispiece-water'}>
            {label}
          </text>
        })}</g>
        <g className="frontispiece-degrees" fill="#76684f" textAnchor="middle" fontSize="8">
          <text x="214" y="15">90° N</text><text x="214" y="421">90° S</text>
          <text x="10" y="216">O.</text><text x="417" y="216">E.</text>
        </g>
        <g className="frontispiece-probe" fill="none" stroke="#762f21" strokeWidth="1" aria-hidden="true">
          <circle r="7" /><path d="M-13 0h8m10 0h8M0-13v8m0 10v8" />
        </g>
      </svg>
      <a className="frontispiece-pin" style={{left:`${sitePoint.x/428*100}%`,top:`${sitePoint.y/428*100}%`}}
        href={`/map?site=${site.id}`} aria-label={`在风险地图查看${site.label}`} title={`在风险地图查看${site.label}`}>
        <span aria-hidden="true" />
      </a>
    </div>
    <output ref={readout} aria-live="off" aria-label={`${caption.chinese}测绘坐标`}>{defaultReading}</output>
  </figure>
}
