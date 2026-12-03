import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import {
  ACESFilmicToneMapping, BoxGeometry, BufferGeometry, Euler, Group, PCFShadowMap, PerspectiveCamera,
  Quaternion, Vector3, Mesh, CylinderGeometry, PlaneGeometry, type DirectionalLight, type HemisphereLight, type Texture,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { makeHeldPose, bookHeight, bookWidth, setRoomCamera } from './motion'
import { bookTexture, folioPaper, materialTexture } from './textures'
import { damp } from './easing'
import { volumes } from './edition'
import { cabinetColumns, cabinetRows, cabinetWidth, cabinetX, cabinetZ, deskAt, portraitBounds, shelfScale, shelfSlot } from './roomLayout'
import { Cabinet, merge, sealHalves } from './chronoscape/Cabinet'
import { Desk, GLOBE_AT, LAMP_AT } from './chronoscape/Desk'
import { LightShaft } from './chronoscape/LightShaft'
import { Globe } from './chronoscape/Globe'
import { labelTexture } from './chronoscape/toon'
import { useRoom } from './chronoscape/roomState'
import PaperTurn from './PaperTurn'

const Furnishings = lazy(() => import('./chronoscape/Furnishings').then(module => ({ default: module.Furnishings })))
const Portraits = lazy(() => import('./chronoscape/Portraits').then(module => ({ default: module.Portraits })))
const paperTextures = new Map<string, Texture>()
function roomTexture(key: string, make: () => Texture) {
  let template = paperTextures.get(key)
  if (!template) {
    template = make()
    paperTextures.set(key, template)
  }
  return template.clone()
}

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
  onLeaf: (side: 'left' | 'right', x: number, y: number, width: number, height: number) => void
  unsealed: boolean
  onUnseal: () => void
  spinRequest: number
  onSpin: () => void
  region: string
  regions: readonly string[]
  onRegion: (region: string) => void
  onMap: () => void
  record: string | null
  onTurn: (turning: boolean) => void
}

const hoverTravel = new Vector3(0, .05, .34)
const homeTurn = new Euler(-.075, .025, 0)
const globeAt: At = [deskAt[0] + GLOBE_AT.x, GLOBE_AT.y, deskAt[2] + GLOBE_AT.z]
const coverDepth = .048
const spineDepth = .27
function pageShape(left: boolean) {
  const page = new PlaneGeometry(bookWidth * .947, bookHeight * .95, 24, 3)
  const vertex = page.getAttribute('position')
  for (let i = 0; i < vertex.count; i++) {
    const along = vertex.getX(i) / (bookWidth * .947) + .5
    const fromSpine = left ? 1 - along : along
    vertex.setZ(i, .025 * Math.sin(Math.PI * fromSpine) + .007 * fromSpine ** 5)
  }
  page.computeVertexNormals()
  return page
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

const furnishings: Part[] = [
  { at: [1.1, -.107, 0], size: [34, .21, 17], color: '#b28b62', map: 'stone' },
  { at: [0, 3.3, -2.77], size: [34, 8, .18], color: '#f0d7ae', map: 'plaster' },
  { at: [-5.26, 3.28, -2.61], size: [1.71, 2.69, .14], color: '#795336', map: 'wood' },
  { at: [-5.26, 3.28, -2.53], size: [1.51, 2.49, .065], color: '#6d6850' },
  ...[-5.63, -4.89].flatMap(x => [2.66, 3.9].map(y => ({
    at: [x, y, -2.485] as At, size: [.69, 1.15, .021] as At, color: '#f6dbad',
  }))),
  { at: [-5.26, 2.02, -2.42], size: [1.83, .10, .29], color: '#a88358', map: 'wood' },
  { at: [0, .54, -2.62], size: [34, 1.08, .13], color: '#554331', map: 'wood' },
  { at: [0, 1.13, -2.53], size: [34, .12, .19], color: '#8b603d', map: 'wood' },
  ...Array.from({ length: 49 }, (_, i) => ({
    at: [(i - 24) * .66, .001, 0] as At, size: [.018, .006, 17] as At, color: '#40362a',
  })),
  ...Array.from({length: 28}, (_, i) => (i - 13.5) * 1.13).map(x => ({
    at: [x, .59, -2.53] as At, size: [1.04, .65, .11] as At, color: '#75593d', map: 'wood',
  })),
]

function RoomBook({ index, topic, active, hover, still, leaves, onHover, onPick, onReady, onLeaf, record, onTurn, unsealed, onUnseal, paper, pages }: RoomProps & {
  index: number; topic: string; leaves: Texture; paper?: { left: Texture; right: Texture }; pages?: { left: PlaneGeometry; right: PlaneGeometry }
}) {
  const out = useRef<Group>(null)
  const hinge = useRef<Group>(null)
  const band = useRef<Mesh>(null)
  const wax = useRef<(Mesh | null)[]>([])
  const { invalidate, size, camera } = useThree()
  const home = useMemo(() => new Vector3(...shelfSlot(index)), [index])
  const temp = useMemo(() => ({
    to: new Vector3(), rot: new Quaternion(), home: new Quaternion().setFromEuler(homeTurn),
    held: makeHeldPose(), upper: new Vector3(), lower: new Vector3(), scale: new Vector3(),
  }), [])
  const state = useRef({ cover: 0, transport: 0, release: 0, sent: false })
  const isOpen = active === topic
  const [hasOpened, setHasOpened] = useState(false)
  useEffect(() => { if (isOpen && unsealed) setHasOpened(true) }, [isOpen, unsealed])
  const isHovered = hover === topic && active === null
  const textures = useMemo(() => ({
    spine: roomTexture(topic+'-spine', () => bookTexture(index, topic, 'spine')),
    cover: roomTexture(topic+'-cover', () => bookTexture(index, topic, 'cover')),
    label: roomTexture(topic+'-label', () => labelTexture(String(index + 1).padStart(2, '0'), 128, 64, { bg: '#d4a653', fg: '#54371f', size: 36 })),
  }), [index, topic])
  const bindings = useMemo(() => {
    const width = bookWidth + .018, back = -.017, face = .27, depth = face - back
    const make = (w: number, h: number, d: number, x: number, y: number, z: number) =>
      ({ g: new BoxGeometry(w, h, d).translate(x, y, z), c: 'ribbon' })
    const ribbon = merge([
      make(width, .052, .014, 0, -.385, face), make(width, .052, .014, 0, -.385, back),
      ...[-1, 1].map(side => make(.014, .052, depth, side * width / 2, -.385, (back + face) / 2)),
      { g: new CylinderGeometry(.017,.025,.16,6).rotateZ(.2).translate(.22,-.466,face+.002), c: 'ribbon' },
    ])[0].geom
    return { ribbon, halves: sealHalves() }
  }, [])
  useEffect(() => () => Object.values(textures).forEach(texture => texture.dispose()), [textures])
  useEffect(() => () => { bindings.ribbon.dispose(); bindings.halves.forEach(half => half.dispose()) }, [bindings])
  useEffect(() => { invalidate() }, [active, hover, still, size, unsealed, invalidate])

  useFrame(({ clock, pointer }, dtRaw) => {
    const root = out.current, cover = hinge.current
    if (!root || !cover) return
    const s = state.current
    const dt = Math.min(dtRaw, .05)
    // Keep upstream cover damping and split-wax / slipping-ribbon trajectories.
    if (isOpen) {
      s.release = unsealed ? (still ? 1 : Math.min(1, s.release + dt)) : 0
    } else {
      s.sent = false
      if (s.transport < .015 || still) s.release = 0
      if (hasOpened && (s.cover < .015 || still)) setHasOpened(false)
    }
    if (!isOpen && !isHovered && s.transport < .0001 && s.cover < .0001 && root.position.distanceToSquared(home) < .000001 && Math.abs(root.scale.x - shelfScale) < .0001) return
    const travelTarget = isOpen ? 1 : 0
    s.transport = still ? travelTarget : damp(s.transport, travelTarget, !isOpen && s.cover > .29 ? 2.6 : 7, dt)
    const opening = isOpen && unsealed && (still || (s.release > .31 && s.transport > .74))
    s.cover = still ? Number(opening) : damp(s.cover, Number(opening), opening ? 5 : 9, dt)
    if (s.cover > .998) s.cover = 1
    const base = isHovered ? 1.04 : 1
    const pose = s.transport > .0001 ? temp.held(camera as PerspectiveCamera, size, s.cover, still ? 0 : clock.elapsedTime, pointer) : null
    temp.to.copy(home).addScaledVector(hoverTravel, isHovered && !still ? 1 : 0)
    temp.rot.copy(temp.home)
    if (pose) {
      temp.to.lerp(pose.p, s.transport)
      temp.rot.slerp(pose.q, s.transport)
    }
    const k = still ? 1 : 1 - Math.exp(-14 * dt)
    root.position.lerp(temp.to, k)
    root.quaternion.slerp(temp.rot, k)
    root.scale.lerp(temp.scale.setScalar(shelfScale * base + ((pose?.scale ?? shelfScale * base) - shelfScale * base) * s.transport), k)
    // The reading hinge ends flatter than upstream so both printed pages have the same reading plane.
    cover.rotation.y = -Math.PI * s.cover
    cover.position.z = .235 - .049 * s.cover
    const t = s.release
    wax.current.forEach((half, i) => {
      if (!half) return
      const sign = i ? 1 : -1
      half.position.set(.222 + sign * t * .35, -.385 - t * t * 2.2, .287 + t * .4)
      half.rotation.z = sign * t * 4
      half.visible = t < .9
    })
    if (band.current) {
      band.current.position.y = -t * t * 3
      band.current.visible = t < .7
    }
    if (isOpen && s.cover > .90) {
      root.updateMatrixWorld(true)
      for (const side of ['left', 'right'] as const) {
        const mesh = side === 'left' ? cover : root
        const origin = bookWidth / 2
        const z = side === 'left' ? -.029 : .216
        const left = side === 'left' ? origin + bookWidth * .472 : origin - bookWidth * .966
        const right = side === 'left' ? origin - bookWidth * .472 : origin - bookWidth * .024
        temp.upper.set(left, bookHeight * .470, z).applyMatrix4(mesh.matrixWorld).project(camera)
        temp.lower.set(right, -bookHeight * .470, z).applyMatrix4(mesh.matrixWorld).project(camera)
        onLeaf(side, (temp.upper.x + 1) * 50, (1 - temp.upper.y) * 50,
          (temp.lower.x - temp.upper.x) * 50, (temp.upper.y - temp.lower.y) * 50)
      }
      if (!s.sent && s.cover > .986) { s.sent = true; onReady(topic) }
    }
  })

  const color = volumes[index].dye
  const hw = bookWidth / 2
  const at = shelfSlot(index)
  return <>
    <group ref={out} position={at} rotation={homeTurn} scale={shelfScale}>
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
      {hasOpened && pages && paper && <mesh position={[.012, 0, .211]} >
        <primitive object={pages.right} attach="geometry" />
        <meshBasicMaterial map={paper.right} toneMapped={false} />
      </mesh>}
      <group ref={hinge} position={[-hw, 0, .235]}>
        <mesh position={[hw, 0, 0]} receiveShadow>
          <boxGeometry args={[bookWidth, bookHeight, coverDepth]} />
          <meshStandardMaterial color={color} roughness={.72} />
        </mesh>
        <mesh position={[hw, 0, coverDepth / 2 + .001]}>
          <planeGeometry args={[bookWidth, bookHeight]} />
          <meshStandardMaterial map={textures.cover} roughness={.72} />
        </mesh>
        {hasOpened && pages && paper && <mesh position={[hw, 0, -coverDepth / 2 - .001]} rotation={[0, Math.PI, 0]} >
          <primitive object={pages.left} attach="geometry" />
          <meshBasicMaterial map={paper.left} toneMapped={false} />
        </mesh>}
      </group>
      <mesh ref={band} geometry={bindings.ribbon}><meshStandardMaterial color={color} roughness={.65} /></mesh>
      {bindings.halves.map((half, i) => <mesh key={i} ref={mesh => { wax.current[i] = mesh }} geometry={half} position={[.222, -.385, .287]}>
        <meshStandardMaterial color={index % 2 ? '#77342e' : '#843e24'} roughness={.55} />
      </mesh>)}
      {isOpen && !unsealed && <mesh position={[0, 0, .30]}
        onClick={e => { e.stopPropagation(); onUnseal() }}>
        <planeGeometry args={[bookWidth, bookHeight]} /><meshBasicMaterial visible={false} />
      </mesh>}
      {isOpen && unsealed && paper && <PaperTurn page={record} still={still} visible={state.current.sent} ink={paper.right} onTurn={onTurn} />}
    </group>
    <mesh position={[at[0], at[1] - bookHeight * shelfScale / 2 + .014, cabinetZ + .445]}>
      <planeGeometry args={[.17,.067]} /><meshBasicMaterial map={textures.label} />
    </mesh>
    <mesh position={[at[0], at[1], at[2] + .33]}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); if (!active && e.pointerType !== 'touch') onHover(topic) }}
      onPointerOut={(e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); onHover(null) }}
      onClick={(e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); if (!active) onPick(topic) }}>
      <boxGeometry args={[bookWidth * shelfScale + .06, bookHeight * shelfScale + .04, .16]} />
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
    <pointLight color="#ffbf75" intensity={night ? 12 : 0}
      position={[deskAt[0] + LAMP_AT.x, 1.5, deskAt[2] + LAMP_AT.z]} distance={6} decay={1.8} />
    <directionalLight color="#e3dfcd" intensity={.83} position={[4.6, 3.5, 3.5]} />
  </>
}

function Room(props: RoomProps) {
  const { camera, size, invalidate, gl } = useThree()
  useEffect(() => useRoom.getState().setStill(props.still), [props.still])
  const [details, setDetails] = useState(false)
  useEffect(() => {
    let next = 0
    const frame = requestAnimationFrame(() => { next = requestAnimationFrame(() => setDetails(true)) })
    return () => { cancelAnimationFrame(frame); cancelAnimationFrame(next) }
  }, [])
  const textures = useMemo(() => ({
    wood: roomTexture('wood', () => materialTexture('wood')),
    plaster: roomTexture('plaster', () => materialTexture('plaster')),
    leaves: roomTexture('leaves', () => materialTexture('leaves')),
    stone: roomTexture('stone', () => materialTexture('stone')),
  }), [])
  useEffect(() => () => Object.values(textures).forEach(texture => texture.dispose()), [textures])
  const [paper, setPaper] = useState<{ left: Texture; right: Texture }>()
  const [pages, setPages] = useState<{ left: PlaneGeometry; right: PlaneGeometry }>()
  useEffect(() => {
    if (!props.active || !props.unsealed || paper) return
    setPaper({ left: roomTexture('folio-left', () => folioPaper('left')), right: roomTexture('folio-right', () => folioPaper('right')) })
    setPages({ left: pageShape(true), right: pageShape(false) })
  }, [props.active, props.unsealed, paper])
  useEffect(() => () => {
    if (paper && pages) [...Object.values(paper), ...Object.values(pages)].forEach(resource => resource.dispose())
  }, [paper, pages])
  useEffect(() => {
    setRoomCamera(camera as PerspectiveCamera, size.width, size.height, 0)
    gl.shadowMap.needsUpdate = true
    invalidate()
  }, [camera, size, invalidate, gl])
  return <>
    <color attach="background" args={['#d5b991']} />
    <Daylight night={props.night} still={props.still} />
    <Batch parts={furnishings} textures={textures} />
    <LightShaft night={props.night} still={props.still} />
    <group position={[cabinetX, 0, cabinetZ]}><Cabinet cols={cabinetColumns} rows={cabinetRows} /></group>
    <Desk at={deskAt} />
    {details && <Suspense fallback={null}>
      <group position={[cabinetX, 0, 0]}><Furnishings cabW={cabinetWidth} /></group>
      <Portraits {...portraitBounds}
        pick={index => {
          if (props.active) return
          if (index === undefined) props.onMap()
          else props.onPick(props.topics[index])
        }} />
      <RefreshRoomShadows />
    </Suspense>}
    <Globe at={globeAt} region={props.region} regions={props.regions} onRegion={props.onRegion}
      onSpin={props.onSpin} spinRequest={props.spinRequest} still={props.still} />
    {props.topics.map((topic, index) => <RoomBook key={topic} topic={topic} index={index} leaves={textures.leaves} paper={paper} pages={pages} {...props} />)}
  </>
}

function RefreshRoomShadows() {
  const { gl, invalidate } = useThree()
  useEffect(() => {
    gl.domElement.dataset.atlasDetails = 'ready'
    gl.shadowMap.needsUpdate = true
    invalidate()
  }, [gl, invalidate])
  return null
}

export default function RoomScene(props: RoomProps) {
  const [hidden, setHidden] = useState(() => document.hidden)
  useEffect(() => {
    const visibility = () => setHidden(document.hidden)
    document.addEventListener('visibilitychange', visibility)
    return () => document.removeEventListener('visibilitychange', visibility)
  }, [])
  return <Canvas className="atlas-canvas" aria-hidden="true" frameloop={hidden ? 'never' : props.still ? 'demand' : 'always'} fallback={null} shadows={{ type: PCFShadowMap, autoUpdate: false, needsUpdate: true }}
    camera={{ near: .22, far: 55, fov: 32, position: [0, 3, 9.6] }}
    dpr={window.devicePixelRatio || 1}
    gl={{ antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: .98 }}
    onCreated={({ gl }) => { gl.domElement.dataset.atlasWebgl = 'ready' }}
    onPointerMissed={() => props.onHover(null)}>
    <Room {...props} />
  </Canvas>
}
