import { StrictMode, useLayoutEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { useStageMotion } from '../stageMotion'
import './preview.css'
import AtlasPrologue from './prologue/AtlasPrologue'
import GalleryIndex from './gallery/GalleryIndex'

function ExpeditionHome() {
  const motion = useStageMotion()
  useLayoutEffect(() => {
    // The browser can resolve the initial fragment before React has mounted its target.
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
    if (navigation?.type === 'back_forward' || window.location.hash !== '#world-index' ||
        document.querySelector('dialog[open]') || window.scrollY > 0) return
    const index = document.getElementById('world-index')
    index?.scrollIntoView({ block: 'start', behavior: 'instant' })
    index?.focus({ preventScroll: true })
  }, [])
  useLayoutEffect(() => {
    document.documentElement.dataset.motion = motion
  }, [motion])

  return (
    <main>
      <a className="expedition-skip" href="#world-index">跳到空间总索引</a>
      <AtlasPrologue />
      <GalleryIndex />
    </main>
  )
}

const container = document.getElementById('root')
if (container) createRoot(container).render(<StrictMode><ExpeditionHome /></StrictMode>)
