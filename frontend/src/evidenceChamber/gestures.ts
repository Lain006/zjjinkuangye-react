import { useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { select } from 'd3-selection'
import { zoom, zoomIdentity, type D3ZoomEvent, type ZoomBehavior } from 'd3-zoom'
import { drag, type D3DragEvent } from 'd3-drag'
import { clamp, origin, type Camera, type Point } from './model'

export function useCamera(surface: RefObject<HTMLDivElement | null>, saved: Camera, onCommit: (c: Camera) => void) {
  const behavior = useRef<ZoomBehavior<HTMLDivElement, unknown> | null>(null)
  const [camera, setCamera] = useState(saved)
  const applying = useRef(false)
  const commit = useRef(onCommit)
  useLayoutEffect(() => { commit.current = onCommit }, [onCommit])

  useLayoutEffect(() => {
    const el = surface.current
    if (!el) return
    const interaction = zoom<HTMLDivElement, unknown>()
      .scaleExtent([.7, 2]).clickDistance(8).tapDistance(8).duration(0)
      .filter(e => {
        if (e.type === 'wheel') return !e.target.closest('.ec-focus-body,.ec-relation-note')
        return !e.button && !e.target.closest('button,a,input,.ec-node,.ec-relation-note')
      })
      .constrain(t => zoomIdentity.translate(clamp(t.x, -2 * el.clientWidth, 2 * el.clientWidth),
        clamp(t.y, -2 * el.clientHeight, 2 * el.clientHeight)).scale(t.k))
    function read(event: D3ZoomEvent<HTMLDivElement, unknown>) {
      return { x: event.transform.x / Math.max(1, el!.clientWidth), y: event.transform.y / Math.max(1, el!.clientHeight), k: event.transform.k }
    }
    interaction.on('zoom.chamber', e => setCamera(read(e))).on('end.chamber', e => {
      if (!applying.current) commit.current(read(e))
    })
    behavior.current = interaction
    select(el).call(interaction).on('dblclick.zoom', null)
    return () => { select(el).on('.zoom', null); interaction.on('.chamber', null); behavior.current = null }
  }, [surface])

  useLayoutEffect(() => {
    const el = surface.current
    if (!el || !behavior.current) return
    function apply() {
      if (!el || !behavior.current) return
      applying.current = true
      select(el).call(behavior.current.transform, zoomIdentity.translate(saved.x * el.clientWidth, saved.y * el.clientHeight).scale(saved.k))
      applying.current = false
    }
    apply()
    const observer = new ResizeObserver(apply)
    observer.observe(el)
    return () => observer.disconnect()
  }, [surface, saved.x, saved.y, saved.k])

  function magnify(factor: number) {
    if (surface.current && behavior.current) select(surface.current).call(behavior.current.scaleBy, factor)
  }
  function shift(dx: number, dy: number) {
    if (surface.current && behavior.current) select(surface.current).call(behavior.current.translateBy, dx / camera.k, dy / camera.k)
  }
  return { camera, magnify, shift, reset: () => onCommit(origin) }
}

export function usePlateDrag(ref: RefObject<HTMLDivElement | null>, enabled: boolean, zoomFactor: number,
  start: Point, update: (p: Point | null, commit?: boolean) => void) {
  const latest = useRef({ zoomFactor, start, update })
  const suppress = useRef(0)
  useLayoutEffect(() => { latest.current = { zoomFactor, start, update } }, [zoomFactor, start, update])
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || !enabled) return
    let point: Point, initial: Point, moved = false
    type DragEvent = D3DragEvent<HTMLDivElement, unknown, unknown>
    const gesture = drag<HTMLDivElement, unknown>().container(() => el.closest('.ec-viewport')!)
      .filter(e => !e.button && !e.ctrlKey && (!e.touches || e.touches.length === 1))
      .clickDistance(8)
      .on('start', () => { initial = [...latest.current.start]; point = [...initial]; moved = false })
      .on('drag', (e: DragEvent) => {
        point = [point[0] + e.dx / latest.current.zoomFactor, point[1] + e.dy / latest.current.zoomFactor]
        if (!moved && Math.hypot(point[0] - initial[0], point[1] - initial[1]) * latest.current.zoomFactor <= 8) return
        moved = true
        latest.current.update(point)
      })
      .on('end', (e: DragEvent) => {
        if (!moved) return
        suppress.current = performance.now() + 400
        latest.current.update(e.sourceEvent?.type === 'touchcancel' ? null : point, true)
      })
    select(el).call(gesture)
    return () => { select(el).on('.drag', null); gesture.on('drag end start', null) }
  }, [ref, enabled])
  return () => performance.now() < suppress.current
}
