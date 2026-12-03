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

/** Compute the bounding rectangle in plate coordinates. */
export function selectionBox(start: PlatePoint, end: PlatePoint, minMovement = 2): PlateBox | null {
  if ((end.x-start.x)**2 + (end.y-start.y)**2 <= minMovement**2) return null
  const [left,right] = [start.x,end.x].sort((a,b)=>a-b)
  const [top,bottom] = [start.y,end.y].sort((a,b)=>a-b)
  return {left, top, width:right-left, height:bottom-top}
}

export function intersects(a: PlateBox, b: PlateBox): boolean {
  const horizontal = Math.min(a.left+a.width,b.left+b.width) - Math.max(a.left,b.left)
  const vertical = Math.min(a.top+a.height,b.top+b.height) - Math.max(a.top,b.top)
  return horizontal >= 0 && vertical >= 0
}

export function selectionGradient(start: PlatePoint, end: PlatePoint): number {
  const horizontal = end.x > start.x ? -1 : 1
  const vertical = end.y > start.y ? 1 : -1
  return (360 + Math.atan2(horizontal,vertical)*180/Math.PI) % 360
}
