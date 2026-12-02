/* Part of the cabinet construction is adapted from Chronoscape room/Cabinet.tsx.
 * Copyright (c) 2026 Ijlal Ahmad. MIT, see /atlas/CHRONOSCAPE-LICENSE.txt. */
import { useEffect, useMemo } from 'react'
import { BoxGeometry, CubicBezierCurve, CylinderGeometry, ExtrudeGeometry, LatheGeometry, Shape, Vector2, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { imprint } from './textures'
import { numerals } from './edition'

function swanNeck(x0: number, x1: number, height: number) {
  const curve = new CubicBezierCurve(new Vector2(x0, .03), new Vector2(x0 - .15, height * .95),
    new Vector2(x1 + .6, height * .15), new Vector2(x1, height))
  const points = curve.getPoints(28)
  const up: Vector2[] = [], down: Vector2[] = []
  const tangent = new Vector2()
  for (const [i, point] of points.entries()) {
    tangent.subVectors(points[Math.min(points.length - 1, i + 1)], points[Math.max(0, i - 1)]).normalize()
    const normal = new Vector2(-tangent.y, tangent.x)
    up.push(point.clone().addScaledVector(normal, .07))
    down.push(point.clone().addScaledVector(normal, -.07))
  }
  return new ExtrudeGeometry(new Shape([...up, ...down.reverse()]),
    { depth: .12, bevelEnabled: true, bevelThickness: .014, bevelSize: .011, bevelSegments: 1 })
}

function combine(parts: BufferGeometry[]) {
  const surfaces = parts.map(part => {
    if (!part.index) return part
    const result = part.toNonIndexed()
    part.dispose()
    return result
  })
  const result = mergeGeometries(surfaces)!
  surfaces.forEach(surface => surface.dispose())
  return result
}

function arch() {
  const shape = new Shape()
  shape.moveTo(-.513, 0)
  shape.quadraticCurveTo(0, .40, .513, 0)
  shape.lineTo(.513, .254)
  shape.lineTo(-.513, .254)
  shape.closePath()
  return new ExtrudeGeometry(shape, { depth: .068, bevelEnabled: true, bevelThickness: .009, bevelSize: .008, bevelSegments: 1, curveSegments: 20 })
}

const base = -.86
const centers = Array.from({ length: 7 }, (_, i) => ({
  x: base + (i - (i < 4 ? 1.5 : 5)) * 1.03,
  y: i < 4 ? 3.982 : 2.322,
  shelf: i < 4 ? 2.59 : .974,
}))

export function CabinetCarving() {
  const [walnut, molding, bronze, plaques] = useMemo(() => {
    const walnut: BufferGeometry[] = [], molding: BufferGeometry[] = [], bronze: BufferGeometry[] = []
    const section = arch()
    for (const { x, y, shelf } of centers) {
      walnut.push(section.clone().translate(x, y, -.71))
      bronze.push(new BoxGeometry(.083, .096, .046).translate(x, y + .203, -.615))
      bronze.push(new BoxGeometry(.194, .064, .035).translate(x, shelf - .016, -.581))
      for (const sign of [-1, 1]) {
        bronze.push(new CylinderGeometry(.031, .033, .021, 10).rotateX(Math.PI / 2).translate(x + sign * .36, y + .126, -.629))
      }
    }
    section.dispose()
    for (const sign of [-1, 1]) {
      const carving = swanNeck(2.38, .91, .45)
      if (sign < 0) carving.rotateY(Math.PI)
      molding.push(carving.translate(base, 4.72, sign === 1 ? -.84 : -.72))
      bronze.push(new CylinderGeometry(.09, .09, .045, 24).rotateX(Math.PI / 2).translate(base + sign * .92, 5.15, -.67))
      walnut.push(new LatheGeometry([[0,0],[.105,0],[.115,.04],[.062,.075],[.047,.12],[.096,.2],[.087,.27],[.05,.31],[0,.365]].map(([x,y]) => new Vector2(x,y)), 24).translate(base + sign * 2.17, 4.72, -.78))
      walnut.push(new LatheGeometry([[0,0],[.13,.01],[.15,.06],[.12,.12],[.08,.15],[0,.15]].map(([x,y]) => new Vector2(x,y)), 20).translate(base + sign * 1.90, .02, -.85))
    }
    walnut.push(new BoxGeometry(1.39,.32,.17).translate(base,4.94,-.79))
    molding.push(new BoxGeometry(1.31,.24,.026).translate(base,4.94,-.689))
    const plaques = imprint(1024, 192, c => {
      c.fillStyle = '#584633'
      c.fillRect(0,0,1024,192)
      c.strokeStyle = '#d2ae68'
      c.lineWidth = 4
      c.strokeRect(13,13,998,166)
      c.strokeRect(24,24,976,144)
      c.fillStyle = '#efdaae'
      c.textAlign = 'center'
      c.font = 'bold 63px SimSun, serif'
      c.fillText('地 质 图 鉴',512,94)
      c.font = '26px Georgia'
      c.fillText('A T L A S   G E O L O G I C U S',512,143)
    })
    return [combine(walnut), combine(molding), combine(bronze), plaques] as const
  }, [])
  useEffect(() => () => [walnut, molding, bronze, plaques].forEach(item => item.dispose()), [walnut, molding, bronze, plaques])
  const badges = useMemo(() => centers.map((_, i) => imprint(160, 55, c => {
    c.fillStyle = '#bd965a'; c.fillRect(0,0,160,55)
    c.strokeStyle = '#6d502d'; c.strokeRect(7,6,146,43)
    c.fillStyle = '#382818'; c.font = '31px Georgia'; c.textAlign = 'center'; c.fillText(numerals[i], 80, 38)
  })), [])
  useEffect(() => () => badges.forEach(t => t.dispose()), [badges])
  return <>
    <mesh geometry={walnut} castShadow receiveShadow><meshStandardMaterial color="#704129" roughness={.68} /></mesh>
    <mesh geometry={molding} castShadow><meshStandardMaterial color="#a1683d" roughness={.60} /></mesh>
    <mesh geometry={bronze}><meshStandardMaterial color="#c8994d" metalness={.41} roughness={.43} /></mesh>
    <mesh position={[base,4.94,-.67]}><planeGeometry args={[1.24,.218]} /><meshStandardMaterial map={plaques} roughness={.71} /></mesh>
    {centers.map(({ x, shelf }, i) => <mesh key={i} position={[x, shelf - .016, -.561]}>
      <planeGeometry args={[.181,.054]} /><meshStandardMaterial map={badges[i]} roughness={.59} /></mesh>)}
  </>
}
