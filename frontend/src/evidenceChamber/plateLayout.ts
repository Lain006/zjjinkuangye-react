export type Point = { x: number; y: number }
export type Size = { width: number; height: number }
export type Region = Point & { rx: number; ry: number; index: number }
export type Projection = Point & { scale: number }

const wideRegions = [
  [.207, .228, .160, .152],
  [.541, .210, .145, .139],
  [.448, .510, .162, .177],
  [.765, .452, .178, .167],
  [.146, .541, .111, .128],
  [.311, .805, .142, .125],
  [.680, .790, .154, .122],
]
const narrowRegions = [
  [.252, .142, .213, .105],
  [.748, .142, .213, .102],
  [.252, .367, .212, .111],
  [.747, .368, .217, .112],
  [.252, .610, .211, .105],
  [.746, .608, .215, .106],
  [.510, .830, .217, .097],
]

export function mapRegions({ width, height }: Size) {
  return (width < 600 ? narrowRegions : wideRegions).map(([x, y, rx, ry], index): Region => ({
    x: x * width, y: y * height, rx: rx * width, ry: ry * height, index,
  }))
}

export function contour(region: Region, scale = 1) {
  const points = Array.from({ length: 19 }, (_, i) => {
    const angle = i * (Math.PI * 2 / 19)
    const fold = angle + region.index * .79
    const shape = scale * (.91 + .075 * Math.sin(fold * 3) + .06 * Math.cos(fold * 5) + .03 * Math.sin(fold * 7))
    return { x: region.x + Math.cos(angle) * region.rx * shape, y: region.y + Math.sin(angle) * region.ry * shape }
  })
  const midpoint = (a: Point, b: Point) => `${(a.x + b.x) / 2} ${(a.y + b.y) / 2}`
  return `M ${midpoint(points[18], points[0])} ${points.map((p, i) =>
    `Q ${p.x} ${p.y} ${midpoint(p, points[(i + 1) % points.length])}`).join(' ')} Z`
}

export function overviewMarks(region: Region, count: number) {
  return Array.from({ length: count }, (_, index) => {
    const angle = index * 2.399963 + region.index * .8
    const radius = .18 + .56 * Math.sqrt(index / count)
    return { x: region.x + Math.cos(angle) * radius * region.rx, y: region.y + Math.sin(angle) * radius * region.ry }
  })
}

// Adapted from Headstart 196ce2b, vis/js/utils/scale.ts, getZoomScale (MIT).
// Keep its padded focus-domain-to-viewport mapping. Use the smaller axis so the plate retains its proportions.
function zoomAxis(center: number, radius: number, size: number, inset: number, paddingRatio: number) {
  const padding = radius * paddingRatio
  const start = center - radius + padding
  const end = center + radius - padding
  const scale = (size - 2 * inset) / (end - start)
  return { scale, offset: inset - start * scale }
}

export function mapProjection(size: Size, region: Region | undefined, focused: boolean): Projection {
  if (!region) return { x: 0, y: 0, scale: 1 }
  const inset = size.width < 600 ? 38 : 60
  const horizontal = zoomAxis(region.x, region.rx, size.width, inset, .08)
  const vertical = zoomAxis(region.y, region.ry, size.height, inset, .08)
  const scale = Math.min(horizontal.scale, vertical.scale) * (focused ? 1.16 : 1)
  return {
    scale,
    x: (horizontal.offset + region.x * horizontal.scale) - region.x * scale,
    y: (vertical.offset + region.y * vertical.scale) - region.y * scale,
  }
}

export function labelCapacity(width: number, focused: boolean) {
  if (focused) return width < 520 ? 7 : 10
  return width < 520 ? 10 : width < 820 ? 12 : 15
}

export function termPositions({ width, height }: Size, count: number, focused: boolean): Point[] {
  const narrow = width < 520
  if (focused) {
    const center = { x: width * .490, y: height * .500 }
    // Keep the hub at the aperture; arrange neighbors on both banks so their own links can cross the center.
    const slots = narrow
      ? [[.28,.18],[.73,.23],[.27,.76],[.73,.70],[.27,.40],[.73,.89],[.73,.36]]
      : [[.264,.23],[.691,.21],[.734,.74],[.283,.77],[.18,.48],[.83,.45],[.51,.12],[.51,.88],[.16,.87],[.82,.15]]
    return [center, ...slots.slice(0, Math.max(0, count - 1)).map(([x, y]) => ({ x: width * x, y: height * y }))]
  }
  const columns = narrow ? 2 : count > 10 && width >= 820 ? 4 : 3
  const rows = Math.ceil(count / columns)
  const gutter = narrow ? 49 : 64
  return Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / columns)
    const col = index % columns
    const slots = Math.min(columns, count - row * columns)
    const step = (width - gutter * 2) / columns
    return {
      x: width / 2 + (col - (slots - 1) / 2) * step + (narrow ? 0 : (row % 2 ? 9 : -9)),
      y: height * (.15 + .70 * ((row + .5) / rows)) + (col % 2 ? 13 : -11),
    }
  })
}

export function connection(a: Point, b: Point) {
  const x = b.x - a.x
  const y = b.y - a.y
  const mx = (a.x + b.x) * .5 - y * .09
  const my = (a.y + b.y) * .5 + x * .09
  return { path: `M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}`, x: (a.x + b.x + 2 * mx) / 4, y: (a.y + b.y + 2 * my) / 4 }
}
