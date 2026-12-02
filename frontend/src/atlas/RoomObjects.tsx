/* Roll construction follows Chronoscape room/Furnishings.tsx (rollParts / lying).
 * Copyright (c) 2026 Ijlal Ahmad. MIT: /atlas/CHRONOSCAPE-LICENSE.txt. */
import { useFrame, useLoader, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { Group, SRGBColorSpace, TextureLoader } from 'three'
import land from '../globeLand.json'
import { imprint } from './textures'

const metal = '#ad783b'
const paper = '#e7d1a0'
const rollPatterns = [
  { x: -.20, y: .37, z: .08, angle: -.26, length: .61, shade: '#e8d5a9', band: '#88463a' },
  { x: .01, y: .43, z: -.13, angle: .08, length: .77, shade: '#ddbc88', band: '#585f4a' },
  { x: .19, y: .38, z: .074, angle: .34, length: .68, shade: '#e8d5a9', band: '#a77d48' },
]

function RollStand() {
  return <group position={[-3.76, .27, -.33]}>
    <mesh position={[0,.13,0]} castShadow><cylinderGeometry args={[.35,.29,.53,22,1,true]} /><meshStandardMaterial side={2} color="#946337" roughness={.83} /></mesh>
    {[-.12,.34].map(y => <mesh key={y} position={[0,y,0]} rotation={[Math.PI/2,0,0]}>
      <torusGeometry args={[.32,.018,6,24]} /><meshStandardMaterial color={metal} metalness={.45} roughness={.6} />
    </mesh>)}
    {rollPatterns.map(({x,y,z,angle,length,shade,band}) => <group key={x} position={[x,y,z]} rotation={[angle,0,-angle]}>
      <mesh castShadow><cylinderGeometry args={[.085,.085,length,14]} /><meshStandardMaterial color={shade} roughness={.88} /></mesh>
      <mesh position={[0,length / 2 + .002,0]}><cylinderGeometry args={[.057,.057,.006,13]} /><meshStandardMaterial color="#a18759" /></mesh>
      <mesh position={[0,.065,0]}><cylinderGeometry args={[.090,.090,.034,14]} /><meshStandardMaterial color={band} /></mesh>
    </group>)}
  </group>
}

function SurveyGlobe({ still }: { still: boolean }) {
  const globe = useRef<Group>(null)
  const invalidate = useThree(s => s.invalidate)
  const spin = useRef(0)
  const surface = useMemo(() => imprint(1024,512,c => {
    c.fillStyle = '#d8c298'; c.fillRect(0,0,1024,512)
    c.strokeStyle = '#9a825b'; c.lineWidth = .8
    for(let x=0;x<1024;x+=1024/24){c.beginPath();c.moveTo(x,0);c.lineTo(x,512);c.stroke()}
    for(let y=0;y<512;y+=512/12){c.beginPath();c.moveTo(0,y);c.lineTo(1024,y);c.stroke()}
    for(let i=0;i<land.length;i+=2){
      const x=((land[i+1]/100+180)/360)*1024, y=((90-land[i]/100)/180)*512
      c.fillStyle = ['#6c7351','#827b59','#97805a'][i%3];c.fillRect(x,y,2.5,2)
    }
    c.font = '15px Georgia'; c.fillStyle = '#5b4a34'; c.fillText('OCEANUS', 380,256)
  }), [])
  useEffect(() => () => surface.dispose(), [surface])
  useFrame((_,delta) => {
    if (!globe.current || spin.current <= 0) return
    if(still){globe.current.rotation.y += spin.current * .3;spin.current=0;return}
    const dt=Math.min(delta,.08)
    globe.current.rotation.y += spin.current * dt
    spin.current *= Math.exp(-3.5 * dt)
    if(spin.current < .025) spin.current=0
    else invalidate()
  })
  return <group position={[2.31,1.95,.16]} onClick={e => { e.stopPropagation();spin.current=3.1;invalidate() }}>
    <mesh castShadow position={[0,-.52,0]}><cylinderGeometry args={[.28,.34,.07,24]} /><meshStandardMaterial color="#583725" roughness={.65} /></mesh>
    <mesh position={[0,-.37,0]}><cylinderGeometry args={[.055,.10,.24,18]} /><meshStandardMaterial color={metal} metalness={.57} roughness={.46} /></mesh>
    <group rotation={[0,0,-.27]}>
      <mesh castShadow><torusGeometry args={[.49,.02,9,44]} /><meshStandardMaterial color={metal} metalness={.57} roughness={.43} /></mesh>
      <group ref={globe} rotation={[0,-.62,0]}><mesh castShadow>
        <sphereGeometry args={[.444,40,25]} /><meshStandardMaterial map={surface} roughness={.88} />
      </mesh></group>
    </group>
  </group>
}

function Notebook() {
  const paperTexture = useMemo(() => imprint(640,428,c => {
    c.fillStyle = '#eddfba';c.fillRect(0,0,640,428)
    c.strokeStyle = '#967a4d';c.strokeRect(17,17,606,394)
    c.beginPath();c.moveTo(320,13);c.lineTo(320,418);c.stroke()
    c.fillStyle='#513d2b';c.font='22px Georgia';c.fillText('FIELD NOTES',31,58)
    c.font='13px Georgia'
    const notes=['Cross-section at the upper ridge','Bedding follows the western face','Thin vein enclosed by sandstone','Specimen labels in the lower tray']
    notes.forEach((note,i)=>c.fillText(note,33,125+i*34))
    for(let j=0;j<16;j++) {
      c.beginPath()
      for(let x=346;x<610;x+=4){
        const y=124+j*9+Math.sin(x*.03+j*.15)*23+Math.cos(x*.042)*8
        if(x===346)c.moveTo(x,y);else c.lineTo(x,y)
      }
      c.stroke()
    }
  }), [])
  useEffect(()=>()=>paperTexture.dispose(),[paperTexture])
  return <group position={[2.96,1.407,.73]} rotation={[0,.10,0]}>
    <mesh castShadow position={[0,-.012,0]}><boxGeometry args={[.82,.034,.57]} /><meshStandardMaterial color="#784938" roughness={.79} /></mesh>
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,.009,0]}>
      <planeGeometry args={[.78,.531]} /><meshStandardMaterial map={paperTexture} roughness={.87} />
    </mesh>
    <mesh position={[.20,.043,.117]} rotation={[-Math.PI/2,0,0]}><torusGeometry args={[.115,.014,9,36]} />
      <meshStandardMaterial color={metal} metalness={.62} roughness={.32} />
    </mesh>
    <mesh position={[.30,.046,.236]} rotation={[0,Math.PI*.16,-Math.PI/2]}><cylinderGeometry args={[.014,.029,.21,12]} />
      <meshStandardMaterial color="#67452e" roughness={.65} />
    </mesh>
  </group>
}

export function WallSurvey({ onMap }: { onMap: () => void }) {
  const map = useLoader(TextureLoader, '/atlas/wall-plate.webp')
  useEffect(() => { map.colorSpace=SRGBColorSpace; map.needsUpdate=true }, [map])
  return <group position={[2.64,3.38,-2.411]} onClick={e=>{e.stopPropagation();onMap()}}>
    <mesh><planeGeometry args={[1.52,1.72]} /><meshStandardMaterial color={paper} roughness={.94} /></mesh>
    <mesh position={[0,.024,.005]}><planeGeometry args={[1.14,1.39]} /><meshStandardMaterial map={map} roughness={.92} /></mesh>
    <mesh position={[0,-.76,.013]}><boxGeometry args={[.65,.039,.02]} /><meshStandardMaterial color="#7e5c35" roughness={.71} /></mesh>
  </group>
}

function CompassDial() {
  const dial = useMemo(() => imprint(256,256,c=>{
    c.fillStyle = '#eadab2'; c.fillRect(0,0,256,256)
    c.strokeStyle = '#705236'; c.lineWidth=1.8
    for (const r of [103,111,118]) { c.beginPath(); c.arc(128,128,r,0,Math.PI*2); c.stroke() }
    for(let i=0;i<48;i++){
      const angle=i*Math.PI/24, inner=i%4===0?102:108
      c.beginPath();c.moveTo(128+Math.cos(angle)*inner,128+Math.sin(angle)*inner)
      c.lineTo(128+Math.cos(angle)*118,128+Math.sin(angle)*118);c.stroke()
    }
    c.fillStyle='#533826'; c.font='19px Georgia';c.textAlign='center'
    const bearings = ['N','E','S','W']
    bearings.forEach((letter,i)=>{
      const angle=(i-1)*Math.PI/2;c.fillText(letter,128+Math.cos(angle)*81,134+Math.sin(angle)*81)
    })
    c.fillStyle='#984532';c.beginPath();c.moveTo(128,55);c.lineTo(143,135);c.lineTo(114,135);c.fill()
    c.fillStyle='#594535';c.beginPath();c.moveTo(128,196);c.lineTo(143,124);c.lineTo(114,124);c.fill()
  }),[])
  useEffect(()=>()=>dial.dispose(),[dial])
  return <group position={[3.42,1.415,.63]} rotation={[0,-.32,0]}>
    <mesh castShadow><cylinderGeometry args={[.155,.165,.05,36]} /><meshStandardMaterial color={metal} metalness={.6} roughness={.40} /></mesh>
    <mesh position={[0,.026,0]} rotation={[-Math.PI/2,0,0]}>
      <circleGeometry args={[.138,36]} /><meshStandardMaterial map={dial} roughness={.58} />
    </mesh>
  </group>
}

function BeddingPlate() {
  const print = useMemo(()=>imprint(576,432,c=>{
    c.fillStyle='#e6cca0';c.fillRect(0,0,576,432)
    c.strokeStyle='#70533d';c.strokeRect(14,14,548,404);c.strokeRect(20,20,536,392)
    c.font='bold 27px SimSun,serif';c.textAlign='center';c.fillStyle='#61452f';c.fillText('岩 层 剖 面 示 意',288,71)
    const tones=['#9c7558','#a6a078','#b6875a','#c1a371','#94684c']
    for(let line=0;line<28;line++){
      c.beginPath();c.lineWidth=1+line%4*.25;c.strokeStyle=tones[line%tones.length]
      for(let x=45;x<=530;x+=3){
        const y=116+line*7.8+28*Math.sin((x+line*5)*.014)+Math.cos(x*.024)*8
        if(x===45)c.moveTo(x,y)
        else c.lineTo(x,y)
      }
      c.stroke()
    }
    c.font='15px Georgia';c.fillText('ILLUSTRATIVE STRATIGRAPHIC SECTION',288,391)
  }),[])
  useEffect(()=>()=>print.dispose(),[print])
  return <group position={[-4.24,2.29,-2.45]}>
    <mesh castShadow><boxGeometry args={[1.20,.97,.08]} /><meshStandardMaterial color="#593827" roughness={.64} /></mesh>
    <mesh position={[0,0,.043]}><planeGeometry args={[1.12,.89]} /><meshStandardMaterial map={print} roughness={.90} /></mesh>
  </group>
}

export default function RoomObjects({ still }: { still: boolean }) {
  return <><RollStand /><SurveyGlobe still={still} /><Notebook /><CompassDial /><BeddingPlate /></>
}
