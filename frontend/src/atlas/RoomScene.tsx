import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import {
  ACESFilmicToneMapping, BoxGeometry, BufferGeometry, Euler, Group, PCFShadowMap, PerspectiveCamera,
  Quaternion, Vector3, type DirectionalLight, type HemisphereLight, type Texture,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { makeHeldPose, bookHeight, bookWidth, setRoomCamera } from './motion'
import { bookTexture, endpaperTexture, materialTexture } from './textures'
import { damp } from './easing'
import { volumes } from './edition'
import { CabinetCarving } from './CabinetCarving'
import RoomObjects, { WallSurvey } from './RoomObjects'
import PaperTurn from './PaperTurn'

type At = [number, number, number]
export type RoomProps = {
  topics: readonly string[]
  active: string | null
  hover: string | null
  still: boolean
  night: boolean
  onHover: (topic: string | null) => void
  onPick: (topic: string) => void
  onReady: (topic: string | null) => void
  onLeaf: (x: number, y: number, width: number, height: number) => void
  onLamp: () => void
  onMap: () => void
  record: string | null
  onTurn: (turning: boolean) => void
}

const hoverTravel = new Vector3(0, .05, .34)
const homeTurn = new Euler(-.075, .050, 0)
const cabinetX = -.86
const brass = '#a78352'
const lip = '#44271d'
const coverDepth = .048
const spineDepth = .27

function shelfSlot(index: number): At {
  const top = index < 4
  return [cabinetX + (index - (top ? 1.5 : 5)) * 1.03, top ? 3.42 : 1.81, -.96]
}

function Box({ at, size, color = '#8b6e50', map, shadow = true }: {
  at: At; size: At; color?: string; map?: Texture; shadow?: boolean
}) {
  return <mesh position={at} castShadow={shadow} receiveShadow>
    <boxGeometry args={size} />
    <meshStandardMaterial color={color} map={map} roughness={.86} />
  </mesh>
}

/* Adapted from Chronoscape room/Cabinet.tsx merge, © 2026 Ijlal Ahmad, MIT.
 * Batch static cabinet / furnishing pieces by material with explicit geometry ownership. */
function Batch({ parts, textures }: {
  parts: readonly { at: At; size: At; color: string; map?: string }[]
  textures: Record<string, Texture>
}) {
  const meshes = useMemo(() => {
    const colors = new Map<string, BufferGeometry[]>()
    for (const { at, size, color, map } of parts) {
      const indexed = new BoxGeometry(...size).translate(...at)
      const geometry = indexed.toNonIndexed()
      indexed.dispose()
      geometry.clearGroups()
      const key = [color, map ?? ''].join('|')
      const list = colors.get(key) ?? []
      list.push(geometry)
      colors.set(key, list)
    }
    return Array.from(colors, ([key, list]) => {
      const geometry = mergeGeometries(list)!
      list.forEach(part => part.dispose())
      geometry.computeBoundingSphere()
      const [color, map] = key.split('|')
      return { key, geometry, color, map }
    })
  }, [parts])
  useEffect(() => () => meshes.forEach(({ geometry }) => geometry.dispose()), [meshes])
  return meshes.map(({ key, geometry, color, map }) => <mesh key={key} geometry={geometry} castShadow receiveShadow>
    <meshStandardMaterial color={color} map={textures[map]} roughness={.82} />
  </mesh>)
}

type Part = { at: At; size: At; color: string; map?: string }

function cabinetParts() {
  const pieces: Part[] = []
  function wood(x: number, y: number, z: number, w: number, h: number, d: number, color = '#c2a080', map = 'wood') {
    pieces.push({ at: [cabinetX + x, y, z], size: [w, h, d], color, map })
  }
  wood(0, 2.39, -1.84, 4.6, 4.68, .2, '#856b61')
  wood(0, .29, -1.29, 4.65, .51, 1.13)
  for (const y of [.55, .96, 2.58, 4.24, 4.51]) {
    wood(0, y, -1.27, 4.61, .13, 1.11)
    wood(0, y + .075, -.66, 4.68, .028, .041, '#aa7f50', '')
    wood(0, y - .085, -.68, 4.6, .057, .078, lip, '')
  }
  for (const x of [-2.21, 2.21]) {
    wood(x, 2.52, -1.27, .23, 3.78, 1.1)
    wood(x, 2.53, -.675, .23, 3.80, .085, '#b88459')
    for (const offset of [-.058, 0, .058]) wood(x + offset, 2.55, -.625, .015, 3.53, .02, '#8c5938', '')
    for (const y of [1.04, 4.13]) wood(x, y, -.62, .31, .13, .13)
  }
  for (const x of [-1.035, 0, 1.035]) wood(x, 3.42, -1.34, .09, 1.53, 1, '#ac8067')
  for (const x of [-.515, .515]) wood(x, 1.77, -1.34, .09, 1.51, 1, '#ac8067')
  for (const x of [-1.45, 0, 1.45]) {
    wood(x, .73, -.70, 1.30, .27, .13, '#d0a375')
    wood(x, .73, -.62, 1.14, .17, .034, '#aa7753')
    wood(x, .73, -.58, .19, .063, .05, '#b39563', '')
  }
  for (let i = -18; i <= 18; i++) wood(i * .12, 4.38, -.67, .055, .075, .08, '#ae7750', '')
  wood(0, 4.66, -1.23, 4.85, .17, 1.27, '#b98759')
  return pieces
}
const cabinet = cabinetParts()

const furnishings: Part[] = [
  { at: [1.1, -.107, 0], size: [19, .21, 17], color: '#b28b62', map: 'stone' },
  { at: [0, 3.3, -2.77], size: [20, 8, .18], color: '#f0d7ae', map: 'plaster' },
  { at: [-5.26, 3.28, -2.61], size: [1.71, 2.69, .14], color: '#795336', map: 'wood' },
  { at: [-5.26, 3.28, -2.53], size: [1.51, 2.49, .065], color: '#6d6850' },
  ...[-5.63, -4.89].flatMap(x => [2.66, 3.9].map(y => ({
    at: [x, y, -2.485] as At, size: [.69, 1.15, .021] as At, color: '#f6dbad',
  }))),
  { at: [-5.26, 2.02, -2.42], size: [1.83, .10, .29], color: '#a88358', map: 'wood' },
  { at: [0, .54, -2.62], size: [20, 1.08, .13], color: '#554331', map: 'wood' },
  { at: [0, 1.13, -2.53], size: [20, .12, .19], color: '#8b603d', map: 'wood' },
  { at: [2.82, 1.29, .32], size: [2.79, .16, 1.39], color: '#c69e7d', map: 'wood' },
  { at: [2.82, 1.12, .82], size: [2.54, .28, .30], color: '#9c6c4d', map: 'wood' },
  { at: [2.82, 1.11, .99], size: [1.75, .15, .024], color: '#bb8757', map: 'wood' },
  { at: [2.82, 1.11, 1.016], size: [.16, .037, .041], color: '#ad8a51' },
  ...([1.63, 4.02].flatMap(x => [-.2, .83].map(z => ({
    at: [x, .56, z] as At, size: [.16, 1.12, .16] as At, color: '#b88c68', map: 'wood',
  })))),
  { at: [-3.98, 1.45, -1.94], size: [.94, .11, .75], color: '#bd9068', map: 'wood' },
  { at: [-3.98, .72, -1.94], size: [.73, 1.39, .62], color: '#74543e', map: 'wood' },
  { at: [2.64, 3.38, -2.56], size: [1.83, 2.0, .12], color: '#553828', map: 'wood' },
  { at: [2.64, 3.38, -2.48], size: [1.68, 1.83, .06], color: '#a37548' },
  ...Array.from({ length: 21 }, (_, i) => ({
    at: [i * .66 - 6.6, .001, 0] as At, size: [.018, .006, 17] as At, color: '#40362a',
  })),
  ...[-5.3, -4.2, 4.4, 5.5, 6.6].map(x => ({
    at: [x, .59, -2.53] as At, size: [1.04, .65, .11] as At, color: '#75593d', map: 'wood',
  })),
]

function Instrument({ night, onLamp }: Pick<RoomProps, 'night' | 'onLamp'>) {
  return <>
    <group position={[3.61, 1.39, .03]} onClick={event => { event.stopPropagation(); onLamp() }}>
      <mesh castShadow><cylinderGeometry args={[.23, .26, .065, 28]} /><meshStandardMaterial color={brass} metalness={.63} roughness={.33} /></mesh>
      <mesh position={[0, .36, 0]} castShadow><cylinderGeometry args={[.025, .049, .70, 16]} /><meshStandardMaterial color={brass} metalness={.54} roughness={.30} /></mesh>
      <mesh position={[0, .71, 0]} castShadow><cylinderGeometry args={[.12, .40, .32, 32, 1, true]} /><meshStandardMaterial color="#3e5349" metalness={.2} roughness={.42} side={2} /></mesh>
      <mesh position={[0, .56, 0]}><cylinderGeometry args={[.39, .39, .012, 32]} /><meshStandardMaterial color="#b18b4d" emissive="#f2ad53" emissiveIntensity={night ? 1.6 : .26} /></mesh>
      <mesh position={[0, .72, 0]}><cylinderGeometry args={[.44, .44, .65, 14]} /><meshBasicMaterial visible={false} /></mesh>
      <pointLight color="#ffbd70" intensity={night ? 8.8 : 2.4} position={[0, .49, 0]} distance={4.1} decay={2} />
    </group>
    <group position={[3.15, 1.53, .26]} rotation={[0, -.4, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[.24, .024, 12, 32]} /><meshStandardMaterial color={brass} metalness={.6} roughness={.33} />
      </mesh>
      <mesh rotation={[.32, 0, 0]} castShadow>
        <torusGeometry args={[.22, .015, 10, 32]} /><meshStandardMaterial color={brass} metalness={.48} roughness={.34} />
      </mesh>
      <mesh rotation={[.32, 0, Math.PI / 2]} castShadow>
        <torusGeometry args={[.22, .013, 10, 32]} /><meshStandardMaterial color="#835e38" metalness={.5} roughness={.3} />
      </mesh>
      <mesh position={[0, -.18, 0]}><cylinderGeometry args={[.13, .19, .08, 18]} /><meshStandardMaterial color={brass} metalness={.6} roughness={.33} /></mesh>
    </group>

    <group position={[-3.98, 1.57, -1.92]}>
      <Box at={[0, -.068, 0]} size={[.61, .08, .41]} color="#4e3930" />
      {([[-.18, .10, .02], [.02, .17, -.06], [.19, .07, .04]] as At[]).map((at, i) => (
        <mesh key={i} position={at} rotation={[i * .8, i * 1.5, .5]} castShadow scale={[1, 1.6, .81]}>
          <dodecahedronGeometry args={[.12 + .02 * (i % 2), 0]} />
          <meshStandardMaterial color={['#9c6b44', '#3f6b56', '#9b9e94'][i]} metalness={.29} roughness={.5} flatShading />
        </mesh>
      ))}
    </group>
  </>
}

function RoomBook({ index, topic, active, hover, still, leaves, onHover, onPick, onReady, onLeaf, record, onTurn }: RoomProps & {
  index: number; topic: string; leaves: Texture
}) {
  const out = useRef<Group>(null)
  const hinge = useRef<Group>(null)
  const { invalidate, size, camera } = useThree()
  const home = useMemo(() => new Vector3(...shelfSlot(index)), [index])
  const temp = useMemo(() => ({ to: new Vector3(), rot: new Quaternion(), home: new Quaternion().setFromEuler(homeTurn), held: makeHeldPose(), upper: new Vector3(), lower: new Vector3() }), [])
  const state = useRef({ cover: 0, transport: 0, hovering: 0, sent: false })
  const isOpen = active === topic
  const isHovered = hover === topic && active === null
  const textures = useMemo(() => ({
    spine: bookTexture(index, topic, 'spine'),
    cover: bookTexture(index, topic, 'cover'),
  }), [index, topic])
  const [inside, setInside] = useState<{ paper: Texture; lining: Texture }>()
  useEffect(() => {
    if (!isOpen || inside) return
    // An unopened atlas does not need to paint invisible interior pages.
    const frame = requestAnimationFrame(() => setInside({
      paper: bookTexture(index, topic, 'paper'),
      lining: endpaperTexture(index),
    }))
    return () => cancelAnimationFrame(frame)
  }, [index, topic, isOpen, inside])
  useEffect(() => () => Object.values(textures).forEach(texture => texture.dispose()), [textures])
  useEffect(() => () => { if (inside) Object.values(inside).forEach(texture => texture.dispose()) }, [inside])
  useEffect(() => { state.current.sent = false }, [isOpen])
  useEffect(() => { invalidate() }, [active, hover, still, size, invalidate])

  useFrame((_, dtRaw) => {
    const root = out.current
    const cover = hinge.current
    if (!root || !cover) return
    const s = state.current
    const dt = Math.min(dtRaw, .13)
    const oldCover = s.cover
    const oldTransport = s.transport
    const oldHover = s.hovering
    // The cover opens after the board clears its niche, and closes before most of the return.
    const openTarget = isOpen && (s.transport > .64 || still) ? 1 : 0
    const travelTarget = isOpen ? 1 : 0
    s.cover = still ? openTarget : damp(s.cover, openTarget, isOpen ? 9 : 15, dt)
    s.transport = still ? travelTarget : damp(s.transport, travelTarget, !isOpen && s.cover > .34 ? 2.6 : 7.8, dt)
    s.hovering = still ? 0 : damp(s.hovering, isHovered ? 1 : 0, 13, dt)

    const pose = temp.held(camera as PerspectiveCamera, size, s.cover)
    temp.to.copy(home).addScaledVector(hoverTravel, s.hovering)
    temp.rot.copy(temp.home)
    root.position.copy(temp.to).lerp(pose.p, s.transport)
    root.position.z += Math.sin(Math.PI * s.transport) * .62
    root.position.y += Math.sin(Math.PI * s.transport) * .22
    root.quaternion.copy(temp.rot).slerp(pose.q, s.transport)
    root.scale.setScalar(.91 + (pose.scale - .91) * s.transport)
    cover.rotation.y = -2.80 * s.cover
    if (isOpen && s.cover > .65) {
      root.updateMatrixWorld(true)
      temp.upper.set(-bookWidth * .449, bookHeight * .457, .215).applyMatrix4(root.matrixWorld).project(camera)
      temp.lower.set(bookWidth * .469, -bookHeight * .457, .215).applyMatrix4(root.matrixWorld).project(camera)
      onLeaf((temp.upper.x + 1) * 50, (1 - temp.upper.y) * 50,
        (temp.lower.x - temp.upper.x) * 50, (temp.upper.y - temp.lower.y) * 50)
    }
    if (isOpen && !s.sent && (still || s.cover > .78)) {
      s.sent = true
      onReady(topic)
    }
    if (!isOpen && s.sent) s.sent = false
    if (Math.abs(s.cover - oldCover) + Math.abs(s.transport - oldTransport) + Math.abs(s.hovering - oldHover) > .0003) invalidate()
  })

  const color = volumes[index].dye
  const hw = bookWidth / 2
  const at = shelfSlot(index)
  return <>
    <group ref={out} position={at} rotation={homeTurn}>
      <mesh position={[-hw, 0, .104]} receiveShadow>
        <boxGeometry args={[.059, bookHeight, spineDepth]} />
        <meshStandardMaterial color={color} roughness={.74} />
      </mesh>
      <mesh position={[-hw - .0301, 0, .104]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[spineDepth, bookHeight]} />
        <meshStandardMaterial map={textures.spine} roughness={.67} />
      </mesh>
      <mesh position={[0, 0, .002]} receiveShadow>
        <boxGeometry args={[bookWidth, bookHeight, coverDepth]} />
        <meshStandardMaterial color={color} roughness={.74} />
      </mesh>
      <mesh position={[.012, 0, .116]} receiveShadow>
        <boxGeometry args={[bookWidth * .94, bookHeight * .945, .187]} />
        <meshStandardMaterial map={leaves} roughness={.91} />
      </mesh>
      <mesh position={[.012, 0, .211]}>
        <planeGeometry args={[bookWidth * .938, bookHeight * .942]} />
        <meshStandardMaterial key={inside ? 'printed' : 'paper'} map={inside?.paper} color={inside ? '#ffffff' : '#d3bf94'} roughness={.93} />
      </mesh>
      <group ref={hinge} position={[-hw, 0, .235]}>
        <mesh position={[hw, 0, 0]} receiveShadow>
          <boxGeometry args={[bookWidth, bookHeight, coverDepth]} />
          <meshStandardMaterial color={color} roughness={.72} />
        </mesh>
        <mesh position={[hw, 0, coverDepth / 2 + .001]}>
          <planeGeometry args={[bookWidth, bookHeight]} />
          <meshStandardMaterial map={textures.cover} roughness={.72} />
        </mesh>
        <mesh position={[hw, -.426, .04]} rotation={[Math.PI/2,0,0]}>
          <cylinderGeometry args={[.064,.067,.024,20]} /><meshStandardMaterial color={index % 2 ? '#875044' : '#a0523b'} roughness={.48} />
        </mesh>
        <mesh position={[hw, -.426, .054]}><torusGeometry args={[.043,.004,7,22]} /><meshStandardMaterial color="#c18459" roughness={.59} /></mesh>
        <mesh position={[hw, -.426, .031]}><boxGeometry args={[bookWidth,.031,.01]} /><meshStandardMaterial color={color} roughness={.82} /></mesh>
        <mesh position={[hw, 0, -coverDepth / 2 - .001]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[bookWidth * .96, bookHeight * .968]} />
          <meshStandardMaterial key={inside ? 'printed' : 'paper'} map={inside?.lining} color={inside ? '#ffffff' : '#b7a57c'} roughness={.86} />
        </mesh>
      </group>
      {isOpen && <PaperTurn page={record} still={still} visible={Boolean(inside)} ink={inside?.paper} onTurn={onTurn} />}
    </group>
    <mesh position={[at[0] + .11, at[1], at[2] + .49]}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); if (!active && e.pointerType !== 'touch') onHover(topic) }}
      onPointerOut={(e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); onHover(null) }}
      onClick={(e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); if (!active) onPick(topic) }}>
      <boxGeometry args={[.91, bookHeight + .11, .30]} />
      <meshBasicMaterial visible={false} />
    </mesh>
  </>
}

function Daylight({ night, still }: Pick<RoomProps, 'night' | 'still'>) {
  const sun = useRef<DirectionalLight>(null)
  const fill = useRef<HemisphereLight>(null)
  const invalidate = useThree(s => s.invalidate)
  useEffect(()=>{invalidate()}, [night, still, invalidate])
  useFrame((_, delta) => {
    const lights = [sun.current, fill.current]
    let moving = false
    const targets = night ? [.65, 1.34] : [3.36, 2.2]
    targets.forEach((target, i) => {
      const light = lights[i]
      if (!light) return
      light.intensity = still ? target : damp(light.intensity,target,7,Math.min(delta,.12))
      moving ||= Math.abs(light.intensity - target) > .01
    })
    if(moving) invalidate()
  })
  return <>
    <hemisphereLight ref={fill} args={['#ffedcf', '#867568', 2.2]} />
    <directionalLight ref={sun} color="#ffe5bb" intensity={3.36} position={[-4.8, 8, 4.8]} castShadow
      shadow-mapSize={[2048, 2048]} shadow-camera-left={-7} shadow-camera-right={7} shadow-camera-top={7} shadow-camera-bottom={-7}
      shadow-normalBias={.028} shadow-bias={-.00022} />
    <directionalLight color="#e3dfcd" intensity={.83} position={[4.6, 3.5, 3.5]} />
  </>
}

function Room(props: RoomProps) {
  const { camera, size, invalidate, gl } = useThree()
  const textures = useMemo(() => ({
    wood: materialTexture('wood'), plaster: materialTexture('plaster'),
    leaves: materialTexture('leaves'), stone: materialTexture('stone'),
  }), [])
  useEffect(() => () => Object.values(textures).forEach(texture => texture.dispose()), [textures])
  useEffect(() => {
    setRoomCamera(camera as PerspectiveCamera, size.width, size.height)
    gl.shadowMap.needsUpdate = true
    invalidate()
  }, [camera, size, invalidate, gl])
  return <>
    <color attach="background" args={['#d5b991']} />
    <Daylight night={props.night} still={props.still} />
    <Batch parts={furnishings} textures={textures} />
    <Suspense fallback={null}><WallSurvey onMap={props.onMap} /></Suspense>
    <Batch parts={cabinet} textures={textures} />
    <CabinetCarving />
    <RoomObjects still={props.still} />
    <Instrument night={props.night} onLamp={props.onLamp} />
    {props.topics.map((topic, index) => <RoomBook key={topic} topic={topic} index={index} leaves={textures.leaves} {...props} />)}
  </>
}

export default function RoomScene(props: RoomProps) {
  return <Canvas className="atlas-canvas" aria-hidden="true" frameloop="demand" fallback={null} shadows={{ type: PCFShadowMap, autoUpdate: false, needsUpdate: true }}
    camera={{ near: .22, far: 55, fov: 32, position: [0, 3, 9.6] }}
    dpr={window.devicePixelRatio || 1}
    gl={{ antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: .98 }}
    onCreated={({ gl }) => { gl.domElement.dataset.atlasWebgl = 'ready' }}
    onPointerMissed={() => props.onHover(null)}>
    <Room {...props} />
  </Canvas>
}
