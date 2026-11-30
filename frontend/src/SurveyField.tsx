import { useEffect, useLayoutEffect, useRef } from 'react'
import { useStageMotion } from './stageMotion'
import './field.css'

// Contour rings are derived from a fixed seed: the cartography is identical on
// every load, so the field reads as printed survey work rather than random noise.
type Ring = { d: string; weight: number; tint: string }

const centres = [
  { x: 1180, y: 240, base: 210, tint: '#8fb7a3', phase: 0.4 },
  { x: 320, y: 700, base: 250, tint: '#b9a27a', phase: 2.1 },
  { x: 820, y: 470, base: 130, tint: '#9d8cb5', phase: 4.3 },
] as const

function ringPath(cx: number, cy: number, radius: number, phase: number) {
  const points: string[] = []
  for (let step = 0; step <= 96; step++) {
    const angle = (step / 96) * Math.PI * 2
    const wobble = 1 + 0.16 * Math.sin(angle * 3 + phase) + 0.09 * Math.sin(angle * 7 + phase * 1.7)
      + 0.05 * Math.sin(angle * 11 + phase * 0.6)
    const squash = 0.66 + 0.12 * Math.sin(angle * 2 + phase)
    const x = cx + Math.cos(angle) * radius * wobble
    const y = cy + Math.sin(angle) * radius * wobble * squash
    points.push((step ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1))
  }
  return points.join('') + 'Z'
}

const rings: Ring[] = centres.flatMap((centre, centreIndex) =>
  Array.from({ length: 7 }, (_, ringIndex) => {
    const radius = centre.base * (0.26 + ringIndex * 0.2)
    const tint = ['#a9c3b3', '#c2b392', '#b0a1c4'][centreIndex]
    return {
      d: ringPath(centre.x, centre.y, radius, centre.phase + ringIndex * 0.32),
      weight: ringIndex % 3 === 0 ? 1.15 : 0.7,
      tint,
    }
  }),
)

const beds = [
  { top: 0.62, ink: '#3f7a68', depth: 0.05 },
  { top: 0.7, ink: '#8a6f43', depth: 0.07 },
  { top: 0.78, ink: '#6f5c8c', depth: 0.06 },
  { top: 0.85, ink: '#8d4f38', depth: 0.08 },
  { top: 0.92, ink: '#4a5a50', depth: 0.1 },
]

function horizon(y: number, amplitude: number, phase: number) {
  const points: string[] = []
  for (let x = -80; x <= 1600; x += 40) {
    const value = y * 900 + Math.sin(x / 260 + phase) * amplitude + Math.sin(x / 97 + phase * 2) * amplitude * 0.36
    points.push((x <= -80 ? 'M' : 'L') + x + ' ' + value.toFixed(1))
  }
  return points.join('')
}

const bedPaths = beds.map((bed, index) => ({
  ...bed,
  openness: 0.55 + index * 0.08,
  line: horizon(bed.top, 16 + index * 5, index * 1.3),
}))

const depthTicks = Array.from({ length: 11 }, (_, index) => index * 10)

export default function SurveyField() {
  const motion = useStageMotion()
  const field = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    document.documentElement.dataset.motion = motion === 'running' ? 'running' : 'paused'
  }, [motion])

  useEffect(() => {
    const element = field.current
    if (!element) return
    const sync = () => element.toggleAttribute('data-sleeping', document.hidden)
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => document.removeEventListener('visibilitychange', sync)
  }, [])

  return (
    <div className="survey-field" ref={field} aria-hidden="true">
      <div className="survey-glow" />
      <svg className="survey-contours" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" focusable="false">
        <g className="survey-drift">
          {rings.map((ring, index) => <path key={index} d={ring.d} fill="none" stroke={ring.tint} strokeWidth={ring.weight} />)}
        </g>
      </svg>
      <svg className="survey-beds" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice" focusable="false">
        {bedPaths.map((bed, index) => (
          <g key={index} className="survey-bed" style={{ opacity: bed.openness }}>
            <path d={bed.line + `L1600 920L-80 920Z`} fill={bed.ink} opacity={bed.depth} />
            <path d={bed.line} fill="none" stroke={bed.ink} strokeWidth="1" opacity=".38" />
            <path d={bed.line} fill="none" stroke="#efe9dc" strokeWidth="1" opacity=".1" transform="translate(0 3)" />
          </g>
        ))}
      </svg>
      <div className="survey-ruler" aria-hidden="true">
        {depthTicks.map((tick) => <span key={tick} className={tick % 20 === 0 ? 'is-major' : undefined}>{tick % 20 === 0 ? tick : ''}</span>)}
      </div>
    </div>
  )
}