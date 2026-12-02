import type { OrbitEngine } from './orbit'

const isControl = (target: EventTarget | null) =>
  target instanceof Element && !!target.closest('[data-orbit-control],input,textarea,select,[contenteditable="true"]')

/** One gesture stream for mouse, pen and touch. Native anchor/button activation stays with the view. */
export function bindOrbitInput(surface: HTMLElement, engine: OrbitEngine) {
  let pointer: { id: number; x: number; y: number; time: number; dragging: boolean } | null = null
  let suppressClick = false

  function wheel(event: WheelEvent) {
    if (event.ctrlKey || !event.deltaY || isControl(event.target)) return
    event.preventDefault()
    const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16
      : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? surface.clientHeight : 1
    engine.wheel(event.deltaY * unit)
  }

  function down(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0 || isControl(event.target)) return
    suppressClick = false
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp, dragging: false }
  }

  function move(event: PointerEvent) {
    const p = pointer
    if (!p || p.id !== event.pointerId) return
    if (event.pointerType === 'mouse' && event.buttons === 0) {
      if (p.dragging) engine.endDrag(event.timeStamp, true)
      pointer = null
      return
    }
    const dx = event.clientX - p.x, dy = event.clientY - p.y
    if (!p.dragging) {
      if (Math.hypot(dx, dy) <= 8) return
      p.dragging = true
      surface.setPointerCapture(event.pointerId)
      engine.beginDrag(p.time)
    }
    // Along the measured diagonal, +y and -x advance the same continuous target.
    engine.dragBy(Math.SQRT2 * (dy - dx), event.timeStamp)
    p.x = event.clientX
    p.y = event.clientY
    p.time = event.timeStamp
  }

  function end(event: PointerEvent) {
    const p = pointer
    if (!p || p.id !== event.pointerId) return
    // Touch implicitly captures the initial image. Transferring that capture
    // to the surface emits a bubbling loss on the image; the gesture continues.
    if (event.type === 'lostpointercapture' && event.target !== surface) return
    pointer = null
    if (!p.dragging) return
    suppressClick = true
    if (surface.hasPointerCapture(event.pointerId)) surface.releasePointerCapture(event.pointerId)
    engine.endDrag(event.timeStamp, event.type !== 'pointerup')
  }

  function click(event: MouseEvent) {
    if (suppressClick && event.detail !== 0) {
      event.preventDefault()
      event.stopImmediatePropagation()
      suppressClick = false
    }
  }

  function key(event: KeyboardEvent) {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
    const target = event.target
    if (target instanceof Element && (target.closest('input,textarea,select,[contenteditable="true"],dialog[open]') ||
        (target !== document.body && target !== document.documentElement && !surface.closest('main')?.contains(target)))) return
    switch (event.key) {
      case 'ArrowRight': case 'ArrowDown': engine.step(1); break
      case 'ArrowLeft': case 'ArrowUp': engine.step(-1); break
      case 'Home': engine.select(0); break
      case 'End': engine.select(Number.MAX_SAFE_INTEGER); break
      default: return
    }
    event.preventDefault()
  }

  surface.addEventListener('wheel', wheel, { passive: false })
  surface.addEventListener('pointerdown', down)
  surface.addEventListener('pointermove', move)
  surface.addEventListener('pointerup', end)
  surface.addEventListener('pointercancel', end)
  surface.addEventListener('lostpointercapture', end)
  surface.addEventListener('click', click, true)
  window.addEventListener('keydown', key)
  return () => {
    if (pointer && surface.hasPointerCapture(pointer.id)) surface.releasePointerCapture(pointer.id)
    surface.removeEventListener('wheel', wheel)
    surface.removeEventListener('pointerdown', down)
    surface.removeEventListener('pointermove', move)
    surface.removeEventListener('pointerup', end)
    surface.removeEventListener('pointercancel', end)
    surface.removeEventListener('lostpointercapture', end)
    surface.removeEventListener('click', click, true)
    window.removeEventListener('keydown', key)
  }
}
