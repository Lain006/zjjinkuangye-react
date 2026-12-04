import * as T from 'three'
import type { Ground } from './ground'
import { alpineLichen, fieldEcologies, type CoverInk, type EcologyKey } from './fieldEcology'
import { treeGeometry, seededRandom } from './treeGeometry'

const coverInks: readonly CoverInk[] = ['earth','wood','scrub','grass','crop','built','earth','earth','water','marsh','wood','grass']

// Pre-mix the base washes at the survey resolution. Hardware filtering softens boundaries
// without repeatedly decoding discrete cover IDs in the fragment shader.
export function fieldWashes(ground: Ground, key: EcologyKey, shade: Uint8Array) {
  const {width,height} = ground.data.image
  const {coverPixels:data,geographyPixels:map} = ground
  const colors = fieldEcologies[key].colors
  const palette = coverInks.map(ink => parseInt(colors[ink].slice(1),16))
  palette[7] = 0xe5ece9 // WorldCover 70 — permanent snow or ice.
  if(key==='alpine')palette[11]=parseInt(alpineLichen.slice(1),16)
  const regrowth = parseInt(colors.regrowth.slice(1),16)
  const rgba = new Uint8Array(width*height*4)
  for (let i=0; i<rgba.length; i+=4) {
    const cover = data[i+2]
    let rgb = palette[cover] ?? palette[0]
    // Low grass beside mapped workings is used for an interpretive restoration motif.
    // WorldCover cannot identify reclamation projects or their legal boundaries.
    const fringe = key==='fujian' && (cover===2 || cover===3) && map[i+1]>120
    if (fringe) rgb=regrowth
    const penumbra=shade[i/4]/255
    rgba[i]=(rgb>>16)*(1-.16*penumbra)
    rgba[i+1]=((rgb>>8)&255)*(1-.14*penumbra)
    rgba[i+2]=(rgb&255)*(1-.07*penumbra)
    // The alpine plate uses the filtered alpha as a signed grass/rock mask.
    rgba[i+3]=key==='alpine'?(cover===6?255:cover===3?0:128):fringe?255:0
  }
  const texture = new T.DataTexture(rgba,width,height)
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.magFilter=T.LinearFilter
  texture.generateMipmaps=true
  texture.needsUpdate=true
  return texture
}

export function fieldSymbols(ground: Ground, key: EcologyKey, material: T.ShaderMaterial) {
  const ecology=fieldEcologies[key]
  const rand=seededRandom(313367), root=new T.Group(), pose=new T.Object3D()
  const plants:{position:T.Vector3;matrix:T.Matrix4;form:number;size:number;lod:number}[]=[]
  const {width,height}=ground.data.image
  const shade=new Uint8Array(width*height)
  function contact(x:number,z:number,r:number){
    const cx=(x/ground.widthUnits+.5)*width-.5, cz=(z/ground.depthUnits+.5)*height-.5
    const radius=Math.max(.64,r*width/ground.widthUnits*.44)
    for(let j=Math.max(0,Math.floor(cz-radius*1.3));j<=Math.min(height-1,Math.ceil(cz+radius));j++){
      for(let i=Math.max(0,Math.floor(cx-radius));i<=Math.min(width-1,Math.ceil(cx+radius*1.6));i++){
        const dx=(i-cx)/radius-.29,dz=(j-cz)/radius+.18
        const weight=Math.max(0,1-dx*dx*.76-dz*dz*1.55)
        shade[j*width+i]=Math.max(shade[j*width+i],Math.round(weight*weight*255))
      }
    }
  }
  for(let i=0;i<15000 && plants.length<ecology.stands;i++){
    const x=(rand()-.5)*ground.widthUnits*.97,z=(rand()-.5)*ground.depthUnits*.97
    const cover=ground.coverAt(x,z)
    const grass=cover===3 && (key==='miombo'||key==='alpine')
    const woodland=cover===1 || (cover===10 && key==='guiana')
    if(!grass && !woodland && (cover!==2 || rand()>.45))continue
    if(ground.isQuarry(x,z)||ground.roadAt(x,z)>.15)continue
    const patch=Math.sin(x*1.1+Math.sin(z*1.6))+Math.cos(z*1.3-x*.7)
    if(patch<-.55 && rand()<.78)continue
    const form=grass?3:cover===2||rand()<.13?2:rand()<.51?1:0
    const size=ecology.treeHeight*(.53+rand()*.94)*(form===2?.61:grass?.26:1)
    const girth=size*(.86+rand()*.32)
    pose.scale.set(girth,size,girth*(.83+rand()*.30))
    pose.rotation.set((rand()-.5)*.10,rand()*Math.PI*2,(rand()-.5)*.09)
    pose.position.set(x,ground.altitude(x,z),z)
    pose.updateMatrix()
    if(ground.streamAt(x,z)>.25)continue
    plants.push({position:pose.position.clone(),matrix:pose.matrix.clone(),form,size,lod:0})
    if(!grass)contact(x,z,girth)
  }
  const forms=key==='miombo'||key==='alpine'?4:3
  const levels=['stand','tree','twigs'] as const
  const batches=Array.from({length:forms*levels.length},(_,i)=>{
    const form=Math.floor(i/levels.length),capacity=plants.filter(p=>p.form===form).length
    if(!capacity)return null
    const mesh=new T.InstancedMesh(treeGeometry(key,form,levels[i%levels.length]),material,capacity)
    mesh.count=0
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    // Visible instances are compacted below using individual crown bounds.
    mesh.frustumCulled=false
    root.add(mesh)
    return mesh
  })
  const frustum=new T.Frustum(), transform=new T.Matrix4(), bounds=new T.Sphere()
  const previous=new T.Matrix4().makeScale(0,0,0)
  function update(camera:T.PerspectiveCamera,pixelHeight:number){
    transform.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    if(previous.equals(transform)&&lastHeight===pixelHeight)return
    previous.copy(transform)
    lastHeight=pixelHeight
    frustum.setFromProjectionMatrix(transform)
    for(const mesh of batches)if(mesh)mesh.count=0
    const focal=pixelHeight/(2*Math.tan(T.MathUtils.degToRad(camera.fov*.5)))
    for(const plant of plants){
      bounds.center.copy(plant.position)
      bounds.center.y+=plant.size*.49
      bounds.radius=plant.size*1.12
      if(!frustum.intersectsSphere(bounds))continue
      const pixels=plant.size*focal/Math.max(.15,camera.position.distanceTo(bounds.center))
      // Hysteresis avoids alternating between twig meshes at a silhouette threshold.
      if(pixels<(plant.form===3?3.4:2.4))continue
      if(pixels>(plant.lod===2?34:42))plant.lod=2
      else plant.lod=pixels>(plant.lod>=1?12:15)?1:0
      const batch=batches[plant.form*levels.length+plant.lod]
      if(batch)batch.setMatrixAt(batch.count++,plant.matrix)
    }
    for(const mesh of batches)if(mesh?.count){
      mesh.instanceMatrix.clearUpdateRanges()
      mesh.instanceMatrix.addUpdateRange(0,mesh.count*16)
      mesh.instanceMatrix.needsUpdate=true
    }
  }
  let lastHeight=0
  return {mesh:root,shade,update,dispose(){for(const batch of batches){batch?.geometry.dispose();batch?.dispose()}}}
}
