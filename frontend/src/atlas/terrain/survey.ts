import * as T from 'three'

export const span = 23
export const plots = [
  { id: 1, name: '赤铁坡', material: '赤铁矿', code: 'H-04', x: -5.1, z: 2.9, color: '#a0432d' },
  { id: 2, name: '铜脉谷', material: '孔雀石', code: 'C-07', x: 1.6, z: 1.9, color: '#386054' },
  { id: 3, name: '黄铜岭', material: '黄铜矿', code: 'P-12', x: 5.9, z: -3.2, color: '#a5722f' },
] as const

export type SurveyPlot = {
  id: number
  name: string
  material: string
  code: string
  x: number
  z: number
  color: string
}
export type PlateLayer = 'print' | 'opacity' | 'hatch' | 'depth'
export type SurveyAnchor = { x: number; y: number; visible: boolean }

const fieldSeeds = [
  [-8.8,-7.6], [-6,-8.1], [-3.2,-8], [0,-8.6], [3.8,-8.9], [7.8,-8.0],
  [-9.3,-3.6], [-5.9,-4.7], [-3.6,-4.9], [.6,-5.9], [3.8,-5.7], [5.9,-3.2], [9.2,-5.0],
  [-9,-.1], [-6.8,-1.7], [-3,-1.9], [.1,-2.4], [3.6,-1.7], [7,-.5], [9.6,-1.3],
  [-8.8,3.9], [-5.1,2.9], [-2.1,1.9], [1.6,1.9], [4.8,2.8], [8,2.8],
  [-8.5,8], [-5.7,7], [-2.7,5.9], [.6,6.5], [4.2,6.8], [7.9,7.3],
]
const roadPaths = [
  [[-12,3],[-8.6,2.1],[-6.8,.65],[-4.5,.05],[-2.5,-.3],[.2,-1.4],[2.3,-2.3],[4.6,-3.5],[7.7,-4.5],[12,-5]],
  [[-4.2,12],[-3.55,7.5],[-3.1,4.3],[-2.5,1.4],[-2.5,-.3],[-2.7,-3],[-3.7,-6],[-5.1,-12]],
  [[12,5],[8.2,4],[6.1,3.1],[3.8,2.25],[.9,1.4],[-1.1,.2],[-2.5,-.3]],
]
const styles = [0.22, .65, -.45, 1.2, -1.12, .72, -.6]
const objects: {x:number; z:number; size:number; type:'tree'|'house'; phase:number}[] = []
const clamp = (x: number, min=0, max=1) => Math.max(min, Math.min(max, x))
const spot = (x:number,z:number,cx:number,cz:number,width:number,depth:number) =>
  Math.exp(-(((x-cx)/width)**2+((z-cz)/depth)**2))
const random = (n: number) => { const v=Math.sin(n*123.421+83.13)*43758.5453; return v-Math.floor(v) }

export function elevation(x:number, z:number) {
  const ridge = spot(x,z,-4.6,-4.9,6.2,4.0)*2.7 + spot(x,z,4.5,-6,3.3,5.1)*2.25
  const slopes = spot(x,z,-7.8,2.6,4.2,5.0)*1.58 + spot(x,z,5.2,2.8,4.8,3.4)*1.15
  const gullies = spot(x,z,.5,1.6,2.4,8)*.64 + spot(x,z,-6.1,-1.1,3.1,1.4)*.47
  return .2 + ridge + slopes - gullies + Math.sin(x*.49+z*.28)*.20 + Math.cos(z*.69-x*.21)*.13
}

function distanceToRoad(x:number,z:number) {
  let minimum=10
  for (const path of roadPaths) {
    for (let i=1;i<path.length;i++) {
      const [ax,az]=path[i-1], [bx,bz]=path[i]
      const dx=bx-ax, dz=bz-az
      const t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz))
      minimum=Math.min(minimum, (x-ax-dx*t)**2+(z-az-dz*t)**2)
    }
  }
  return Math.sqrt(minimum)
}

function surveyObjects() {
  if(objects.length) return objects
  for(let i=0;i<2900;i++){
    const x=(random(i*4)-.5)*22, z=(random(i*4+1)-.5)*21
    const grove=spot(x,z,-6.3,-6.0,4.1,1.6)+spot(x,z,6.45,-6.2,2.65,1.9)
      +spot(x,z,-7,-.2,1.6,2.4)+spot(x,z,6.5,4.8,2.8,1.3)+spot(x,z,3.0,-2.0,1.35,2.6)*.55
    if (random(i*4+2) < grove*.88 && distanceToRoad(x,z)>.18){
      objects.push({x,z,size:.10+random(i*4+3)*.15,type:'tree',phase:random(i+1732)})
    }
  }
  for(let i=0;i<112;i++){
    const cluster=i%3
    const x=[-2.7,-.4,7.2][cluster]+(random(6000+i*3)-.5)*[3.6,2.4,2.7][cluster]
    const z=[-.8,-1.9,1.3][cluster]+(random(6001+i*3)-.5)*[1.8,1.35,1.9][cluster]
    if (distanceToRoad(x,z)>.17) objects.push({x,z,size:.11+random(6002+i*3)*.14,type:'house',phase:random(i+8990)})
  }
  return objects
}

function makeTexture(data: Uint8Array, size: number, linear: boolean) {
  const texture=new T.DataTexture(data,size,size)
  texture.minFilter=linear?T.LinearFilter:T.NearestFilter
  texture.magFilter=texture.minFilter
  texture.needsUpdate=true
  return texture
}

export function mapData(size=512) {
  const terrain=new Uint8Array(size*size*4)
  const features=new Uint8Array(size*size*4)
  const surfaces=new Uint8Array(size*size*4)
  const texel=span/size
  for (let j=0;j<size;j++) for (let i=0;i<size;i++){
    const x=((i+.5)/size-.5)*span, z=((j+.5)/size-.5)*span
    const wx=x+Math.sin(z*.7)*.23+Math.cos(x*.8+z*.7)*.10
    const wz=z+Math.sin(x*.8)*.22+Math.sin(z*.9-x*.55)*.12
    let nearest=Infinity, second=Infinity, field=0
    for(let k=0;k<fieldSeeds.length;k++){
      const [sx,sz]=fieldSeeds[k]
      const d=(wx-sx)**2+(wz-sz)**2
      if(d<nearest){second=nearest;nearest=d;field=k}
      else if(d<second) second=d
    }
    const h=elevation(x,z)
    const normal=new T.Vector3(elevation(x-.10,z)-elevation(x+.10,z),.20,elevation(x,z-.10)-elevation(x,z+.10)).normalize()
    const envelope=clamp((span*.5-Math.max(Math.abs(x),Math.abs(z)))/2.2)
    const opacity=envelope*envelope*clamp((1.09-Math.hypot(x/13.2,z/12.4)+Math.sin(z*.77+x*.48)*.045)*4.9)
    const at=(j*size+i)*4
    terrain.set([clamp((h+.8)/4.6)*255,opacity*255,0,255],at)
    features.set([(normal.x*.5+.5)*255,(normal.z*.5+.5)*255,clamp((.115-distanceToRoad(x,z))*9+.43)*255,255],at)
    surfaces.set([[21,23,11].indexOf(field)+1,clamp((Math.sqrt(second)-Math.sqrt(nearest))*3.8)*255,
      (styles[field%styles.length]+1.57)/3.14*255, 255],at)
  }
  for(const object of surveyObjects()){
    const ox=object.x+object.size*.75, oz=object.z+object.size*.5
    const range=Math.ceil(object.size*2.3/texel)
    const cx=Math.floor((ox/span+.5)*size), cz=Math.floor((oz/span+.5)*size)
    for(let j=Math.max(0,cz-range);j<Math.min(size,cz+range);j++) for(let i=Math.max(0,cx-range);i<Math.min(size,cx+range);i++){
      const shade=spot(i,j,cx,cz,range*.55,range*.49)
      const index=(j*size+i)*4+3
      features[index]=Math.min(features[index],255-shade*145)
    }
  }
  const height=makeTexture(terrain,size,true)
  const ground=makeTexture(features,size,true)
  const parcels=makeTexture(surfaces,size,false)
  return { height, ground, parcels, size, plotAt(x:number,z:number) {
    const i=Math.floor((x/span+.5)*size),j=Math.floor((z/span+.5)*size)
    if(i<0||j<0||i>=size||j>=size) return 0
    return surfaces[(j*size+i)*4]
  } }
}

export function surfaceGeometry() {
  const geometry=new T.PlaneGeometry(span,span,192,192)
  geometry.rotateX(-Math.PI/2)
  const position=geometry.getAttribute('position')
  const uv=geometry.getAttribute('uv')
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),z=position.getZ(i)
    position.setY(i,elevation(x,z))
    uv.setXY(i,x/span+.5,z/span+.5)
  }
  geometry.computeVertexNormals()
  return geometry
}

export function structures(material: T.ShaderMaterial) {
  const group=new T.Group()
  const trees=surveyObjects().filter(x=>x.type==='tree')
  const houses=surveyObjects().filter(x=>x.type==='house')
  const roofShape=new T.Shape()
  roofShape.moveTo(-1,-.12);roofShape.lineTo(1,-.12);roofShape.lineTo(1,.03);roofShape.lineTo(0,.74)
  roofShape.lineTo(-1,.03);roofShape.closePath()
  const roof=new T.ExtrudeGeometry(roofShape,{depth:1.52,bevelEnabled:false}).translate(0,0,-.76)
  const model=new T.Object3D()
  const add=(list:typeof trees, geometry:T.BufferGeometry, scale:number[], y:number)=>{
    const mesh=new T.InstancedMesh(geometry,material,list.length)
    list.forEach((o,i)=>{
      model.position.set(o.x,elevation(o.x,o.z)+o.size*y,o.z)
      model.scale.set(scale[0]*o.size,scale[1]*o.size,scale[2]*o.size)
      model.rotation.set(0,o.phase*Math.PI,0)
      model.updateMatrix()
      mesh.setMatrixAt(i,model.matrix)
    })
    group.add(mesh)
  }
  add(trees,new T.IcosahedronGeometry(1,0),[.93,1.42,.86],1.42)
  add(trees,new T.CylinderGeometry(.16,.28,1,5),[1,1.6,1],.8)
  add(houses,new T.BoxGeometry(1,1,1),[1.75,.9,1.36],.43)
  add(houses,roof,[1,.85,1],.87)
  return group
}

export type TerrainDataset = {
  extent: number
  plots: readonly SurveyPlot[]
  elevation: (x:number, z:number) => number
  createMaps: () => ReturnType<typeof mapData>
  createSurface: () => T.BufferGeometry
  createStructures?: (material:T.ShaderMaterial) => T.Group
}

export const sampleTerrain:TerrainDataset = {
  extent:span, plots, elevation, createMaps:mapData, createSurface:surfaceGeometry, createStructures:structures,
}
