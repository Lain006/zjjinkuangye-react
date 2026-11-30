import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { stageMotionState } from './stageMotion'

// Core break: two offset fracture lines cross the viewport after a route change.
// The band is 2px of vector line, so nothing on the page is scaled or filtered —
// text stays pinned to its pixel grid while the page beneath swaps.
export default function RouteBreak() {
  const { key } = useLocation()
  const first = useRef(true)
  const [cut, setCut] = useState(0)

  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    if (stageMotionState() !== 'running') return
    setCut((value) => value + 1)
  }, [key])

  return (
    <div key={cut} className={'core-break' + (cut ? ' is-active' : '')} aria-hidden="true">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false">
        <path className="core-break__line core-break__line--upper" d="M0 34 L18 31 L34 36 L52 30 L70 35 L86 31 L100 33" pathLength={1} />
        <path className="core-break__line core-break__line--lower" d="M0 62 L16 65 L33 60 L51 66 L69 61 L85 65 L100 62" pathLength={1} />
      </svg>
    </div>
  )
}
