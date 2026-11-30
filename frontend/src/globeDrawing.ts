import landCoordinates from './globeLand.json'
import type { GlobeRelief } from './globeRelief'

const radians = Math.PI / 180
export const turn = 2 * Math.PI
export type Vector = [number, number, number]
export type Orientation = { yaw: number; pitch: number }
export type GlobePin = { label: string; vector: Vector }
export type Hit = { label: string; x: number; y: number }

export function globeVector(latitude: number, longitude: number): Vector {
  const lat = latitude * radians
  const lon = longitude * radians
  return [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)]
}

export function faceRegion(latitude: number, longitude: number): Orientation {
  return { yaw: -longitude * radians, pitch: latitude * radians }
}

export function angleDistance(from: number, to: number) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from))
}

export function globeFrame(width: number, height: number) {
  return { radius: Math.min(width * .4, height * .43), cx: width / 2, cy: height / 2 }
}

type Projected = { label: string; x: number; y: number; z: number }

export function projectPins(pins: GlobePin[], orientation: Orientation, width: number, height: number): Projected[] {
  const { radius, cx, cy } = globeFrame(width, height)
  const yawSin = Math.sin(orientation.yaw)
  const yawCos = Math.cos(orientation.yaw)
  const pitchSin = Math.sin(orientation.pitch)
  const pitchCos = Math.cos(orientation.pitch)
  return pins.map(pin => {
    const [x, y, z] = pin.vector
    const depth = z * yawCos - x * yawSin
    return {
      label: pin.label,
      x: cx + radius * (x * yawCos + z * yawSin),
      y: cy - radius * (y * pitchCos - depth * pitchSin),
      z: y * pitchSin + depth * pitchCos,
    }
  })
}

// Natural Earth v5.1.2 physical land, sampled on a Fibonacci sphere.
const land = new Float32Array(landCoordinates.length / 2 * 3)
for (let i = 0; i < landCoordinates.length; i += 2) {
  land.set(globeVector(landCoordinates[i] / 100, landCoordinates[i + 1] / 100), i / 2 * 3)
}

const meridians = Array.from({ length: 12 }, (_, i) =>
  Array.from({ length: 91 }, (_, step) => globeVector(step * 2 - 90, i * 30)))
const parallels = Array.from({ length: 9 }, (_, i) =>
  Array.from({ length: 181 }, (_, step) => globeVector(i * 15 - 60, step * 2)))

function gridVisible(orientation: Orientation) {
  const yawSin = Math.sin(orientation.yaw)
  const yawCos = Math.cos(orientation.yaw)
  const pitchSin = Math.sin(orientation.pitch)
  const pitchCos = Math.cos(orientation.pitch)
  return ([x, y, z]: Vector) => {
    const depth = z * yawCos - x * yawSin
    return y * pitchSin + depth * pitchCos
  }
}

function drawGraticule(ctx: CanvasRenderingContext2D, orientation: Orientation, width: number, height: number) {
  const { radius, cx, cy } = globeFrame(width, height)
  const yawSin = Math.sin(orientation.yaw)
  const yawCos = Math.cos(orientation.yaw)
  const pitchSin = Math.sin(orientation.pitch)
  const pitchCos = Math.cos(orientation.pitch)
  const depthOf = gridVisible(orientation)
  const project = ([x, y, z]: Vector) => {
    const depth = z * yawCos - x * yawSin
    return {
      x: cx + radius * (x * yawCos + z * yawSin),
      y: cy - radius * (y * pitchCos - depth * pitchSin),
      z: depthOf([x, y, z]),
    }
  }
  ctx.save()
  for (const [index, line] of [...meridians, ...parallels].entries()) {
    const isEquator = index === meridians.length + 4
    ctx.beginPath()
    let visible = false
    for (const point of line) {
      const p = project(point)
      if (p.z >= 0) {
        if (visible) ctx.lineTo(p.x, p.y)
        else ctx.moveTo(p.x, p.y)
      }
      visible = p.z >= 0
    }
    ctx.lineWidth = isEquator ? 0.8 : 0.55
    ctx.strokeStyle = isEquator ? 'rgba(233,226,210,.28)' : 'rgba(233,226,210,.13)'
    ctx.stroke()
  }
  ctx.restore()
}

const labelFont = '600 12px "JetBrains Mono", "Cascadia Mono", Consolas, monospace'

function drawPlate(ctx: CanvasRenderingContext2D, x: number, y: number, label: string, accent: boolean, alignRight: boolean, bounds: number) {
  ctx.font = labelFont
  const width = ctx.measureText(label).width + 20
  const wanted = alignRight ? x - width : x
  const left = Math.max(4, Math.min(bounds - width - 4, wanted))
  const top = y - 11
  ctx.beginPath()
  ctx.rect(left + .5, top + .5, width - 1, 21)
  ctx.fillStyle = 'rgba(10,16,17,.92)'
  ctx.fill()
  ctx.strokeStyle = accent ? 'rgba(217,181,109,.9)' : 'rgba(239,233,220,.4)'
  ctx.lineWidth = 1
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(alignRight ? left + width : left, y - 11)
  ctx.lineTo(alignRight ? left + width : left, y + 10)
  ctx.strokeStyle = accent ? 'rgba(217,181,109,.9)' : 'rgba(239,233,220,.22)'
  ctx.stroke()
  ctx.fillStyle = accent ? '#f0e3c6' : '#d7d2c4'
  ctx.textBaseline = 'middle'
  ctx.fillText(label, left + 10, y + 1)
}

// Bearing ring around the specimen: fixed to the instrument, not the globe.
function drawReticle(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const { radius, cx, cy } = globeFrame(width, height)
  const ring = Math.min(radius + 15, Math.min(width, height) / 2 - 11)
  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, cy, ring, 0, turn)
  ctx.strokeStyle = 'rgba(239,233,220,.15)'
  ctx.lineWidth = 1
  ctx.stroke()
  for (let index = 0; index < 72; index++) {
    const angle = (index / 72) * turn - Math.PI / 2
    const major = index % 18 === 0
    const medium = index % 6 === 0
    const length = major ? 10 : medium ? 5 : 2.6
    ctx.beginPath()
    ctx.moveTo(cx + Math.cos(angle) * ring, cy + Math.sin(angle) * ring)
    ctx.lineTo(cx + Math.cos(angle) * (ring + length), cy + Math.sin(angle) * (ring + length))
    ctx.strokeStyle = major ? 'rgba(217,181,109,.6)' : medium ? 'rgba(239,233,220,.34)' : 'rgba(239,233,220,.2)'
    ctx.lineWidth = major ? 1.2 : 1
    ctx.stroke()
  }
  ctx.restore()
}

export function drawAnnotations(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  orientation: Orientation,
  pins: GlobePin[],
  active: string,
  hovered: string | null,
  pulse: number,
): Hit[] {
  drawReticle(ctx, width, height)
  drawGraticule(ctx, orientation, width, height)
  const projected = projectPins(pins, orientation, width, height)
    .filter(pin => pin.z > .03)
    .sort((a, b) => Number(a.label === active) - Number(b.label === active) || a.z - b.z)
  const hits: Hit[] = []
  for (const pin of projected) {
    const { x, y } = pin
    const selected = pin.label === active
    const hot = selected || pin.label === hovered
    const ring = selected ? 8 + pulse * 15 : hot ? 9 : 6
    const squash = Math.max(.36, pin.z)
    const radialAngle = Math.atan2(y - (height / 2), x - (width / 2))

    if (hot) {
      // Plumb line: a measured drop from the station to the reading plate.
      const drop = selected ? 30 : 26
      ctx.beginPath()
      ctx.moveTo(x, y + 3)
      ctx.lineTo(x, y + drop)
      ctx.strokeStyle = selected ? 'rgba(217,181,109,.8)' : 'rgba(239,233,220,.45)'
      ctx.lineWidth = 1
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(x - 4, y + drop)
      ctx.lineTo(x + 4, y + drop)
      ctx.stroke()
      const alignRight = x > width * .68
      drawPlate(ctx, alignRight ? x - 8 : x + 8, y + drop + 14, pin.label, selected, alignRight, width)
    }

    ctx.beginPath()
    ctx.ellipse(x, y, ring * squash, ring, radialAngle, 0, turn)
    ctx.strokeStyle = selected ? `rgba(217,181,109,${.95 - pulse * .8})` : hot ? 'rgba(239,233,220,.6)' : 'rgba(239,233,220,.32)'
    ctx.lineWidth = 1
    ctx.stroke()

    const size = selected ? 4.4 : hot ? 3.7 : 2.8
    ctx.beginPath()
    ctx.arc(x, y, size + 1.1, 0, turn)
    ctx.fillStyle = 'rgba(9,14,15,.9)'
    ctx.fill()
    ctx.beginPath()
    ctx.arc(x, y, size, 0, turn)
    ctx.fillStyle = selected ? '#e6c482' : hot ? '#efe9dc' : '#b9c2b7'
    ctx.fill()
    if (selected) {
      ctx.beginPath()
      ctx.arc(x, y, 1.3, 0, turn)
      ctx.fillStyle = '#0b1112'
      ctx.fill()
    }
    hits.push({ label: pin.label, x, y })
  }
  return hits
}

// Canvas 2D fallback: the complete specimen render used when WebGL is absent.
export function drawGlobe(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  orientation: Orientation,
  pins: GlobePin[],
  active: string,
  pulse: number,
  relief?: GlobeRelief,
  hovered: string | null = null,
): Hit[] {
  const { radius, cx, cy } = globeFrame(width, height)
  const yawSin = Math.sin(orientation.yaw)
  const yawCos = Math.cos(orientation.yaw)
  const pitchSin = Math.sin(orientation.pitch)
  const pitchCos = Math.cos(orientation.pitch)

  ctx.clearRect(0, 0, width, height)
  ctx.save()
  ctx.translate(cx + radius * .08, cy + radius * 1.04)
  ctx.scale(1, .19)
  const shadow = ctx.createRadialGradient(0, 0, radius * .18, 0, 0, radius * 1.22)
  shadow.addColorStop(0, '#05090a99')
  shadow.addColorStop(1, '#05090a00')
  ctx.fillStyle = shadow
  ctx.fillRect(-radius * 1.22, -radius * 1.22, radius * 2.44, radius * 2.44)
  ctx.restore()

  ctx.beginPath()
  ctx.arc(cx, cy, radius, 0, turn)
  const ocean = ctx.createRadialGradient(cx - radius * .34, cy - radius * .38, 0, cx, cy, radius * 1.14)
  ocean.addColorStop(0, '#35604f')
  ocean.addColorStop(.52, '#1f433a')
  ocean.addColorStop(.84, '#122a28')
  ocean.addColorStop(1, '#0a1b1d')
  ctx.fillStyle = ocean
  ctx.fill()
  ctx.save()
  ctx.clip()
  relief?.(ctx, cx, cy, radius, orientation.yaw, orientation.pitch)
  if (!relief) drawLandFallback(ctx, cx, cy, radius, yawSin, yawCos, pitchSin, pitchCos)
  ctx.restore()

  ctx.beginPath()
  ctx.arc(cx, cy, radius, 0, turn)
  const rim = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius)
  rim.addColorStop(0, '#e6edd5bc')
  rim.addColorStop(.48, '#8caa91b3')
  rim.addColorStop(1, '#263f35bc')
  ctx.strokeStyle = rim
  ctx.lineWidth = 1.4
  ctx.stroke()
  return drawAnnotations(ctx, width, height, orientation, pins, active, hovered, pulse)
}

function drawLandFallback(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number,
  yawSin: number, yawCos: number, pitchSin: number, pitchCos: number) {
  const bands = ['#6e9078', '#97b396', '#bdd1aa', '#ebdfae'].map(color => ({ color, path: new Path2D() }))
  for (let i = 0; i < land.length; i += 3) {
    const x = land[i] * yawCos + land[i + 2] * yawSin
    const depth = land[i + 2] * yawCos - land[i] * yawSin
    const y = land[i + 1] * pitchCos - depth * pitchSin
    const z = land[i + 1] * pitchSin + depth * pitchCos
    if (z <= 0) continue
    const light = Math.max(0, -.34 * x + .44 * y + .67 * z)
    const size = Math.max(.5, radius * (.003 + .0045 * z))
    bands[Math.min(3, Math.floor(light * 4.8))].path.rect(cx + radius * x, cy - radius * y, size, size)
  }
  for (const band of bands) {
    ctx.fillStyle = band.color
    ctx.fill(band.path)
  }
}