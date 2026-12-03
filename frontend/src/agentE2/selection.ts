// Selection geometry adapted for this atlas from Animorio's Drawing error finder,
// script.js / drag(). Site-use license and pinned digest: docs/geological-expedition-atlas/e2-heron.md.
export interface PlatePoint {
  x: number
  y: number
}

export interface PlateBox {
  left: number
  top: number
  width: number
  height: number
}

/** Pass points and tolerance in the same coordinate space (normally CSS pixels). */
export function selectionBox(start: PlatePoint, end: PlatePoint, minMovement = 2): PlateBox | null {
  const dx = end.x - start.x
  const dy = end.y - start.y
  if (Math.hypot(dx, dy) <= minMovement) return null

  return {
    left: Math.min(start.x, end.x),
    top: Math.min(start.y, end.y),
    width: Math.abs(dx),
    height: Math.abs(dy),
  }
}

/** Edge contact counts, including contact with a zero-area point on the plate. */
export function intersects(a: PlateBox, b: PlateBox): boolean {
  return a.left <= b.left + b.width && b.left <= a.left + a.width
    && a.top <= b.top + b.height && b.top <= a.top + a.height
}

/** Keep pigment under the moving corner, whichever quadrant is being sampled. */
export function selectionGradient(start: PlatePoint, end: PlatePoint): number {
  const down = end.y > start.y
  if (end.x > start.x) return down ? 315 : 225
  return down ? 45 : 135
}
