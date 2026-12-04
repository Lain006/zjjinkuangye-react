import * as T from 'three'
import type { Ground } from './ground'
import { fieldEcologies, type CoverInk, type EcologyKey } from './fieldEcology'
import fujian from './botany/fujian.png'
import miombo from './botany/miombo.png'
import andes from './botany/andes.png'
import bor from './botany/bor.png'
import timok from './botany/timok.png'

const sheets = { fujian, miombo, andes, bor, timok }
const coverInks: readonly CoverInk[] = ['earth','wood','scrub','grass','crop','built','earth','earth','water','marsh','wood','grass']

// Pre-mix the base washes at the survey resolution. Hardware filtering softens boundaries
// without repeatedly decoding discrete cover IDs in the fragment shader.
export function fieldWashes(ground: Ground, key: EcologyKey) {
  const {width,height} = ground.data.image
  const {coverPixels:data,geographyPixels:map} = ground
  const colors = fieldEcologies[key].colors
  const palette = coverInks.map(ink => parseInt(colors[ink].slice(1),16))
  const regrowth = parseInt(colors.regrowth.slice(1),16)
  const rgba = new Uint8Array(width*height*4)
  for (let i=0; i<rgba.length; i+=4) {
    const cover = data[i+2]
    let rgb = palette[cover] ?? palette[0]
    // Low grass beside mapped workings is used for an interpretive restoration motif.
    // WorldCover cannot identify reclamation projects or their legal boundaries.
    const fringe = key==='fujian' && (cover===2 || cover===3) && map[i+1]>120
    if (fringe) rgb=regrowth
    rgba[i]=rgb>>16
    rgba[i+1]=rgb>>8
    rgba[i+2]=rgb
    rgba[i+3]=fringe?255:0
  }
  const texture = new T.DataTexture(rgba,width,height)
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.magFilter=T.LinearFilter
  texture.generateMipmaps=true
  texture.needsUpdate=true
  return texture
}

export function fieldSymbols(ground: Ground, key: EcologyKey, material: T.ShaderMaterial, redraw: ()=>void) {
  const ecology=fieldEcologies[key]
  const geometry=new T.PlaneGeometry(1,1).translate(0,.50,0)
  const placementData=new Float32Array(ecology.stamps*3)
  geometry.setAttribute('botanicalPlacement',new T.InstancedBufferAttribute(placementData,3))
  const mesh=new T.InstancedMesh(geometry,material,ecology.stamps)
  const sheet=new T.TextureLoader().load(sheets[key],redraw)
  material.uniforms.botany.value=sheet
  const placement=new T.Object3D()
  let seed=313367
  const rand=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
  let count=0
  for(let i=0;i<12000 && count<ecology.stamps;i++){
    const x=(rand()-.5)*ground.widthUnits*.97, z=(rand()-.5)*ground.depthUnits*.97
    const cover=ground.coverAt(x,z)
    const grass=key==='miombo' && cover===3
    if(!grass && cover!==1 && (cover!==2 || rand()>.35))continue
    if(ground.isQuarry(x,z)||ground.roadAt(x,z)>.15)continue
    const patch=Math.sin(x*1.1+Math.sin(z*1.6))+Math.cos(z*1.3-x*.7)
    if(patch<-.55 && rand()<.84)continue
    const width=ecology.stampWidth*(.48+rand()*.97)*(cover===2?.56:1)
    const slopeStep=.06
    const dx=(ground.altitude(x+slopeStep,z)-ground.altitude(x-slopeStep,z))/(2*slopeStep)
    const dz=(ground.altitude(x,z+slopeStep)-ground.altitude(x,z-slopeStep))/(2*slopeStep)
    const variant=grass?3:Math.floor(rand()*(key==='miombo'?3:4))
    placementData.set([dx,dz,variant],count*3)
    placement.scale.set(width,width*(.85+rand()*.36),1)
    placement.position.set(x,ground.altitude(x,z)-width*.035,z)
    placement.updateMatrix()
    mesh.setMatrixAt(count++,placement.matrix)
  }
  mesh.count=count
  // Billboards rotate in the shader and their deterministic positions span the plate.
  mesh.frustumCulled=false
  return {mesh, dispose(){sheet.dispose();geometry.dispose();mesh.dispose()}}
}
