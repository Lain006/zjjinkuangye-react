import { forceCollide, forceSimulation, forceX, forceY, type SimulationNodeDatum } from 'd3-force'

import type { ResearchDocument } from '../../../backend/src/research'
export type { ResearchDocument, ResearchIndex } from '../../../backend/src/research'

export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))
export type Point = [number, number]
export interface Camera { x: number; y: number; k: number }
export const origin: Camera = { x: 0, y: 0, k: 1 }

export function restoredCamera(value: string | null): Camera {
  const parts = value?.split(',').map(Number)
  if (!parts || parts.length !== 3 || parts.some(n => !Number.isFinite(n))) return origin
  return { x: clamp(parts[0], -2, 2), y: clamp(parts[1], -2, 2), k: clamp(parts[2], .7, 2) }
}

export function restoredPins(value: string | null) {
  const result = new Map<string, Point>()
  for (const item of (value ?? '').split('~').slice(-16)) {
    const [id, x, y] = item.split(',')
    if (id && Number.isFinite(Number(x)) && Number.isFinite(Number(y))) {
      result.set(id, [clamp(Number(x), .10, .90), clamp(Number(y), .10, .90)])
    }
  }
  return result
}

interface Plate extends SimulationNodeDatum {
  id: string
  x: number
  y: number
  anchor: Point
  radius: number
}

// Positions are composed in the manuscript's reading plane. The stopped solver
// resolves local overlaps once, so a reader's target never drifts after settling.
export function layout(ids: string[], width: number, height: number, narrow: boolean, pins: Map<string, Point>) {
  const center: Point = narrow ? [width * .52, height * .43] : [width * .50, height * .42]
  const anchors: Point[] = narrow
    ? [[.37,.13], [.63,.72]]
    : [[.245,.17], [.80,.24], [.715,.67], [.31,.81]]
  const leaf = narrow ? Math.min(210, width * .62) : Math.min(262, width * .244)
  const plates: Plate[] = ids.map((id, index) => {
    const [u, v] = pins.get(id) ?? anchors[index % anchors.length]
    const anchor: Point = [clamp(width * u, leaf / 2 + 5, width - leaf / 2 - 5), clamp(height * v, 49, height - 55)]
    return { id, anchor, x: anchor[0], y: anchor[1], radius: Math.min(leaf * .38, 82) }
  })
  const hub: Plate = { id: '', anchor: center, x: center[0], y: center[1], fx: center[0], fy: center[1], radius: narrow ? 48 : 88 }
  const simulation = forceSimulation<Plate>([hub, ...plates]).stop()
    .force('x', forceX<Plate>(p => p.anchor[0]).strength(.46))
    .force('y', forceY<Plate>(p => p.anchor[1]).strength(.46))
    .force('collision', forceCollide<Plate>(p => p.radius + 5).iterations(3))
  simulation.tick(54)
  plates.forEach(p => {
    p.x = clamp(p.x, leaf / 2 + 5, width - leaf / 2 - 5)
    p.y = clamp(p.y, 49, height - 55)
  })
  return { center, plates, leaf }
}

export function coOccurrences(docs: ResearchDocument[], term: string) {
  const counts = new Map<string, number>()
  for (const doc of docs) {
    for (const other of new Set(doc.keywords.map(k => k.term))) {
      if (other !== term) counts.set(other, (counts.get(other) ?? 0) + 1)
    }
  }
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-CN'))
}
