/* Curved two-faced leaf adapted from Chronoscape room/Furnishings.tsx (AtlasLeaf).
 * Copyright (c) 2026 Ijlal Ahmad. MIT: /atlas/CHRONOSCAPE-LICENSE.txt. */
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { BufferAttribute, BufferGeometry, Float32BufferAttribute, Group, type Texture } from 'three'
import { bookHeight, bookWidth } from './motion'

const segments = 20
const width = bookWidth * .956
const height = bookHeight * .932

export default function PaperTurn({ page, still, visible, ink, onTurn }: {
  page: string | null; still: boolean; visible: boolean; ink?: Texture; onTurn: (turning: boolean) => void
}) {
  const layer = useRef<Group>(null)
  const motion = useRef({ page, progress: 1, forward: true })
  const turning = useRef(false)
  const invalidate = useThree(s => s.invalidate)
  const [front, back] = useMemo(() => {
    const pos = new BufferAttribute(new Float32Array((segments + 1) * 6), 3)
    return [false, true].map(reverse => {
      const geometry = new BufferGeometry()
      const indices: number[] = [], uv: number[] = []
      for (let step = 0; step <= segments; step++) {
        const fraction = step / segments
        for (let edge = 0; edge < 2; edge++) uv.push(reverse ? 1 - fraction : fraction, 1 - edge)
        if (step === segments) continue
        const a = step * 2
        indices.push(...(reverse ? [a,a+2,a+1,a+2,a+3,a+1] : [a,a+1,a+2,a+2,a+1,a+3]))
      }
      geometry.setAttribute('position', pos)
      geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
      geometry.setIndex(indices)
      return geometry
    })
  }, [])
  useEffect(() => () => { front.dispose(); back.dispose() }, [front, back])
  useEffect(() => { invalidate() }, [page, still, visible, invalidate])

  useFrame((_, delta) => {
    if (!layer.current) return
    const current = motion.current
    if (current.page !== page) {
      const direction = Boolean(page)
      current.progress = visible && !still ? (current.progress < 1 && current.forward !== direction ? 1 - current.progress : 0) : 1
      current.forward = direction
      current.page = page
    }
    if (still || !visible) current.progress = 1
    layer.current.visible = current.progress < 1
    if (turning.current !== layer.current.visible) {
      turning.current = layer.current.visible
      onTurn(turning.current)
    }
    if (!layer.current.visible) return
    current.progress = Math.min(1, current.progress + Math.min(delta, .09) / .52)
    const t = current.forward ? current.progress : 1 - current.progress
    const theta = Math.PI * (t * t * (3 - 2 * t))
    const cos = Math.cos(theta), sin = Math.sin(theta)
    const positions = front.getAttribute('position') as BufferAttribute
    for (let i = 0; i <= segments; i++) {
      const u = i / segments
      const distance = u * width
      const curl = Math.sin(Math.PI * u) * sin * .154
      for (let edge = 0; edge < 2; edge++) positions.setXYZ(2 * i + edge,
        distance * cos + curl * sin, (.5 - edge) * height, .298 + distance * sin + curl * cos)
    }
    positions.needsUpdate = true
    front.computeVertexNormals()
    back.computeVertexNormals()
    invalidate()
  })
  return <group ref={layer} position={[-bookWidth / 2,0,0]} visible={false}>
    <mesh geometry={front} frustumCulled={false}><meshStandardMaterial key={ink ? 'ink' : 'blank'} map={ink} color={ink ? '#fff9e8' : '#e7d3a5'} roughness={.91} /></mesh>
    <mesh geometry={back} frustumCulled={false}><meshStandardMaterial color="#e4d3ad" roughness={.92} /></mesh>
  </group>
}
