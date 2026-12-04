import * as THREE from 'three'
import type { AtlasSite, GeoPoint } from './types'

export const extent=23
export const verticalExaggeration=1.65

// Cache decoded pixels for these five fixed plates. Each renderer owns its textures and geometry.
const rasters = new Map<string, ReturnType<typeof decodeRaster>>()
function cachedRaster(url: string) {
  let raster = rasters.get(url)
  if (!raster) {
    raster = decodeRaster(url).catch(error => { rasters.delete(url); throw error })
    rasters.set(url, raster)
  }
  return raster
}

async function decodeRaster(url:string){
  const image=new Image()
  image.src=url
  await image.decode()
  const canvas=document.createElement('canvas')
  const width=canvas.width=image.width, height=canvas.height=image.height
  const context=canvas.getContext('2d',{willReadFrequently:true})
  if(!context)throw new Error('Raster decoding unavailable')
  context.drawImage(image,0,0)
  return {packed:new Uint8Array(context.getImageData(0,0,width,height).data),width,height}
}

export async function loadGround(site:AtlasSite){
  const [{packed,width,height},osm]=await Promise.all([cachedRaster(site.raster),cachedRaster(site.geography)])
  if(osm.width!==width||osm.height!==height)throw new Error('Terrain raster dimensions differ')
  const data=new THREE.DataTexture(packed,width,height)
  const geography=new THREE.DataTexture(osm.packed,width,height)
  data.needsUpdate=true
  geography.needsUpdate=true
  const [west,south,east,north]=site.bounds
  const widthUnits=extent, depthUnits=extent*site.sizeKm[1]/site.sizeKm[0]
  const metersPerUnit=site.sizeKm[0]*1000/extent
  const read=(i:number,j:number)=>packed[(j*width+i)*4]*256+packed[(j*width+i)*4+1]
  function meters(x:number,z:number){
    const i=THREE.MathUtils.clamp((x/widthUnits+.5)*width-.5,0,width-1)
    const j=THREE.MathUtils.clamp((z/depthUnits+.5)*height-.5,0,height-1)
    const a=Math.floor(i), b=Math.floor(j), c=Math.min(width-1,a+1), d=Math.min(height-1,b+1)
    return THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(read(a,b),read(c,b),i-a),
      THREE.MathUtils.lerp(read(a,d),read(c,d),i-a), j-b)
  }
  function altitude(x:number,z:number){return (meters(x,z)-site.minElevation)/metersPerUnit*verticalExaggeration}
  function indexAt(x:number,z:number){
    const i=THREE.MathUtils.clamp(Math.floor((x/widthUnits+.5)*width),0,width-1)
    const j=THREE.MathUtils.clamp(Math.floor((z/depthUnits+.5)*height),0,height-1)
    return (j*width+i)*4
  }
  const coverAt=(x:number,z:number)=>packed[indexAt(x,z)+2]
  const roadAt=(x:number,z:number)=>osm.packed[indexAt(x,z)]/255
  const isQuarry=(x:number,z:number)=>osm.packed[indexAt(x,z)+1]>120
  function fromGeo(point:GeoPoint){
    const x=((point.lon-west)/(east-west)-.5)*widthUnits
    const z=((north-point.lat)/(north-south)-.5)*depthUnits
    return new THREE.Vector3(x,altitude(x,z),z)
  }
  function toGeo(x:number,z:number){
    return {lon:west+(x/widthUnits+.5)*(east-west),lat:north-(z/depthUnits+.5)*(north-south)}
  }
  const segments=width>=512?384:256
  const geometry=new THREE.PlaneGeometry(widthUnits,depthUnits,segments,segments).rotateX(-Math.PI/2)
  const positions=geometry.getAttribute('position')
  for(let i=0;i<positions.count;i++)positions.setY(i,altitude(positions.getX(i),positions.getZ(i)))
  geometry.computeVertexNormals()
  return {data, geography, coverPixels:packed, geographyPixels:osm.packed, geometry, widthUnits, depthUnits, metersPerUnit, altitude, meters, coverAt, roadAt, isQuarry, fromGeo, toGeo,
    dispose(){data.dispose();geography.dispose();geometry.dispose()}}
}
export type Ground = Awaited<ReturnType<typeof loadGround>>

export function forestSymbols(ground:Ground, material:THREE.ShaderMaterial){
  const geometry=new THREE.IcosahedronGeometry(1,1)
  const symbols=new THREE.InstancedMesh(geometry,material,2400)
  const placement=new THREE.Object3D()
  const seed=(index:number)=>{
    const value=Math.sin(index*113.73+17.4)*13758.4
    return value-Math.floor(value)
  }
  let count=0
  for(let i=1;i<6000&&count<symbols.count;i++){
    const x=(seed(i*5)-.5)*ground.widthUnits*.94
    const z=(seed(i*5+1)-.5)*ground.depthUnits*.94
    if(ground.coverAt(x,z)!==1)continue
    const radius=.026+seed(i*5+2)*.067
    placement.position.set(x,ground.altitude(x,z)+radius*.82,z)
    placement.scale.set(radius,radius*(.92+seed(i*5+3)*.85),radius*.78)
    placement.rotation.y=seed(i*5+4)*Math.PI
    placement.updateMatrix()
    symbols.setMatrixAt(count++,placement.matrix)
  }
  symbols.count=count
  return symbols
}
