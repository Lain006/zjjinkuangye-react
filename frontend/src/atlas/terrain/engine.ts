import * as T from 'three'
import { GPUComputationRenderer } from 'three/addons/misc/GPUComputationRenderer.js'
import { compositeMaterial, dataMaterial, highlightMaterial, pigmentFragment, pigmentUpdate, pigmentVertex } from './ink'
import { sampleTerrain, type TerrainDataset, type PlateLayer, type SurveyAnchor, type SurveyPlot } from './survey'

const LAYERS: Record<PlateLayer,number>={print:0,opacity:1,hatch:2,depth:3}
const topEye=new T.Vector3(0,25,.08)
const obliqueEye=new T.Vector3(-10,15,18.5)
const groundEye=new T.Vector3(-3.8,3.25,9.4)
const topLook=new T.Vector3(0,0,0)
const obliqueLook=new T.Vector3(0,.28,-.8)
const groundLook=new T.Vector3(2.6,1.45,-5.0)

export type TerrainEngineOptions = {
  initialView: 'plate'|'map'
  onAnchor: (anchor:SurveyAnchor|null) => void
  onView?: (progress:number) => void
  dataset?: TerrainDataset
}

function createPigment(renderer:T.WebGLRenderer, dataset:TerrainDataset, maps:ReturnType<TerrainDataset['createMaps']>) {
  if(!dataset.plots.length)return null
  const size=52
  const gpu=new GPUComputationRenderer(size,size,renderer)
  const initial=gpu.createTexture()
  const origins=gpu.createTexture()
  const initialData=initial.image.data
  const originData=origins.image.data
  if(!initialData||!originData){initial.dispose();origins.dispose();return null}
  const uv=new Float32Array(size*size*2)
  const position=new Float32Array(size*size*3)
  const xz = (i:number) => {
    const n=Math.sin(i*254.89+2)*73411.32
    return (n-Math.floor(n)-.5)*5.1
  }
  for(let i=0;i<size*size;i++){
    const plot=dataset.plots[i%dataset.plots.length]
    let x:number=plot.x,z:number=plot.z
    for(let attempt=0;attempt<30;attempt++){
      const seed=(i+1)*67+attempt*3
      const sx=plot.x+xz(seed), sz=plot.z+xz(seed+1)
      if(maps.plotAt(sx,sz)===plot.id){x=sx;z=sz;break}
    }
    const y=dataset.elevation(x,z)+.04
    const at=i*4
    originData.set([x,y,z,plot.id],at)
    initialData.set([x,y,z,((i*13)%97)/97],at)
    uv.set([(i%size+.5)/size,(Math.floor(i/size)+.5)/size],i*2)
  }
  const state=gpu.addVariable('pigmentState',pigmentUpdate,initial)
  Object.assign(state.material.uniforms,{
    originTexture:{value:origins}, parcels:{value:maps.parcels}, extent:{value:dataset.extent}, elapsed:{value:0},deltaTime:{value:0},
  })
  gpu.setVariableDependencies(state,[state])
  const error=gpu.init()
  if(error){gpu.dispose();origins.dispose();return null}
  const material=new T.ShaderMaterial({
    uniforms:{positions:{value:initial},origins:{value:origins},dpr:{value:1},plot:{value:0},
      spread:{value:0},impact:{value:new T.Vector2()},tint:{value:new T.Color()}},
    vertexShader:pigmentVertex, fragmentShader:pigmentFragment, transparent:true, depthTest:false, depthWrite:false,
  })
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(position,3))
  geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
  const ink=new T.Points(geometry,material)
  ink.frustumCulled=false
  return { ink, material, update(dt:number,elapsed:number){
    state.material.uniforms.deltaTime.value=dt
    state.material.uniforms.elapsed.value=elapsed
    gpu.compute()
    material.uniforms.positions.value=gpu.getCurrentRenderTarget(state).texture
  },dispose(){geometry.dispose();material.dispose();origins.dispose();gpu.dispose()} }
}

export function createTerrainEngine(canvas: HTMLCanvasElement, options: TerrainEngineOptions) {
  const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'})
  renderer.autoClear=false
  const scene=new T.Scene()
  const highlightScene=new T.Scene()
  const compScene=new T.Scene()
  const overlay=new T.Scene()
  const camera=new T.PerspectiveCamera(45,1,.15,60)
  const screen=new T.Camera()
  const dataset=options.dataset??sampleTerrain
  const maps=dataset.createMaps()
  const groundGeometry=dataset.createSurface()
  const groundMaterial=dataMaterial(maps,dataset.extent)
  const siteMaterial=dataMaterial(maps,dataset.extent,true)
  const washMaterial=highlightMaterial(maps.parcels,dataset.extent)
  const assets=dataset.createStructures?.(siteMaterial)
  const surface=new T.Mesh(groundGeometry,groundMaterial)
  scene.add(surface)
  if(assets)scene.add(assets)
  highlightScene.add(new T.Mesh(groundGeometry,washMaterial))

  const data=new T.WebGLRenderTarget(1,1,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true})
  const wash=new T.WebGLRenderTarget(1,1,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false})
  const paper=compositeMaterial(data.texture,wash.texture)
  const quad=new T.PlaneGeometry(2,2)
  compScene.add(new T.Mesh(quad,paper))

  let pigment: ReturnType<typeof createPigment> | undefined
  const ray=new T.Raycaster()
  const ndc=new T.Vector2()
  const projection=new T.Vector3()
  const eye=new T.Vector3(), look=new T.Vector3()
  const measurementPoint=new T.Vector2()
  const aim=new T.Vector2()
  let selected:SurveyPlot|undefined
  let width=0,height=0,dpr=1
  let reduced=false,dirty=true, progress=0,to=0,from=0,age=0
  let transitionStart=0, elapsed=0, previous=performance.now()
  let raf=0, visible=!document.hidden
  let layer: PlateLayer='print'
  let dataDirty=true, washDirty=true, lastProgress=-1
  let usesParticles=false
  const baseView=options.initialView
  const initialEye=baseView==='plate'?obliqueEye:topEye
  const initialLook=baseView==='plate'?obliqueLook:topLook

  function updateCamera(){
    const t=progress
    eye.copy(initialEye).lerp(groundEye,t)
    eye.z+=Math.sin(t*Math.PI)*3.1
    look.copy(initialLook).lerp(groundLook,t)
    camera.fov=baseView==='plate'?43:48-(t*7)
    if(camera.aspect<1.05) camera.fov+=Math.min(28,(1.05-camera.aspect)*51)
    camera.position.copy(eye)
    camera.lookAt(look)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
  function updateAnchor(){
    if(!selected){options.onAnchor(null);return}
    projection.set(selected.x,dataset.elevation(selected.x,selected.z)+.035,selected.z).project(camera)
    options.onAnchor({
      x:(projection.x*.5+.5)*width, y:(.5-projection.y*.5)*height,
      visible:projection.z<1 && Math.abs(projection.x)<.95 && Math.abs(projection.y)<.94,
    })
  }
  function size(){
    const rect=canvas.getBoundingClientRect()
    if(!rect.width||!rect.height)return
    width=rect.width;height=rect.height
    dpr=window.devicePixelRatio||1
    renderer.setPixelRatio(dpr)
    renderer.setSize(width,height,false)
    const buffer=renderer.getDrawingBufferSize(new T.Vector2())
    data.setSize(buffer.x,buffer.y)
    wash.setSize(Math.max(1,Math.ceil(buffer.x*.25)),Math.max(1,Math.ceil(buffer.y*.25)))
    paper.uniforms.pixels.value.copy(buffer)
    paper.uniforms.density.value=dpr
    camera.aspect=width/height
    dataDirty=true
    washDirty=true
    dirty=true
  }
  function render(){
    if(lastProgress!==progress){
      lastProgress=progress
      dataDirty=true
      washDirty=true
      options.onView?.(progress)
    }
    if(dataDirty){
      updateCamera()
      renderer.setClearColor(0,0)
      renderer.setRenderTarget(data)
      renderer.clear(true,true,false)
      renderer.render(scene,camera)
      dataDirty=false
    }
    if(washDirty){
      renderer.setClearColor(0,0)
      renderer.setRenderTarget(wash)
      renderer.clear(true,false,false)
      if(selected){
        washMaterial.uniforms.age.value=age
        renderer.render(highlightScene,camera)
      }
      washDirty=false
    }
    renderer.setRenderTarget(null)
    renderer.render(compScene,screen)
    if(pigment && usesParticles && layer==='print') renderer.render(overlay,camera)
    updateAnchor()
  }
  function frame(now:number){
    raf=0
    const dt=Math.min(.05,(now-previous)/1000)
    previous=now
    if(!visible||!width)return
    const moving=progress!==to
    if(moving){
      const t=reduced?1:Math.min(1,(now-transitionStart)/1050)
      const ease=t*t*t*(t*(t*6-15)+10)
      progress=t===1?to:from+(to-from)*ease
      dirty=true
    }
    if(selected && age<1.55){age=reduced?1.55:Math.min(age+dt,1.55);dirty=true;washDirty=true}
    const animateParticles=Boolean(pigment && selected && usesParticles && !reduced && age<3.10)
    if(animateParticles && pigment){
      elapsed+=dt
      pigment.update(dt,elapsed)
      if(age>=1.55)age+=dt
      dirty=true
    }
    if(pigment){
      pigment.ink.visible=Boolean(selected && usesParticles)
      pigment.material.uniforms.spread.value=age
    }
    if(dirty){dirty=false;render()}
    if(moving||(selected&&age<1.55)||animateParticles)invalidate()
  }
  function invalidate(){
    if(!raf && visible)raf=requestAnimationFrame(frame)
  }
  function resize(){size();invalidate()}
  function visibility(){
    visible=!document.hidden
    previous=performance.now()
    if(visible){dirty=true;invalidate()}
  }
  const observer=new ResizeObserver(resize)
  observer.observe(canvas)
  window.addEventListener('resize',resize)
  document.addEventListener('visibilitychange',visibility)
  resize()

  return {
    setReduced(value:boolean){
      reduced=value
      if(value && pigment) pigment.update(0,elapsed)
      dirty=true;invalidate()
    },
    refresh(){
      dataDirty=true
      washDirty=true
      dirty=true
      if(pigment) pigment.update(0,elapsed)
      invalidate()
    },
    setLayer(value:PlateLayer){layer=value;paper.uniforms.layer.value=LAYERS[value];dirty=true;invalidate()},
    setView(value:number, animate:boolean){
      to=T.MathUtils.clamp(value,0,1)
      from=progress
      transitionStart=performance.now()
      if(!animate||reduced)progress=to
      dirty=true;invalidate()
    },
    select(value:SurveyPlot|undefined, at?:{x:number;z:number}, particles=false){
      if(selected===value&&usesParticles===particles)return
      selected=value
      usesParticles=particles
      washDirty=true
      age=reduced?1.55:0
      previous=performance.now()
      if(particles && pigment===undefined){
        pigment=createPigment(renderer,dataset,maps)
        if(pigment){
          overlay.add(pigment.ink)
          pigment.update(0,elapsed)
        }
      }
      washMaterial.uniforms.plot.value=value?.id??0
      if(value){
        aim.set(at?.x??value.x,at?.z??value.z)
        washMaterial.uniforms.origin.value.copy(aim)
        paper.uniforms.tint.value.set(value.color)
      }
      if(pigment){
        pigment.material.uniforms.plot.value=value?.id??0
        pigment.material.uniforms.impact.value.copy(aim)
        pigment.material.uniforms.tint.value.copy(paper.uniforms.tint.value)
        pigment.material.uniforms.dpr.value=dpr
      }
      dirty=true;invalidate()
    },
    findPlot(clientX:number,clientY:number){
      const r=canvas.getBoundingClientRect()
      ndc.set((clientX-r.left)/r.width*2-1,1-(clientY-r.top)/r.height*2)
      ray.setFromCamera(ndc,camera)
      const hit=ray.intersectObject(surface,false)[0]
      if(!hit)return undefined
      measurementPoint.set(hit.point.x,hit.point.z)
      if(Math.abs(measurementPoint.x)>dataset.extent/2||Math.abs(measurementPoint.y)>dataset.extent/2)return undefined
      const plot=dataset.plots.find(item=>item.id===maps.plotAt(measurementPoint.x,measurementPoint.y))
      return plot?{plot,x:measurementPoint.x,z:measurementPoint.y}:undefined
    },
    dispose(){
      cancelAnimationFrame(raf)
      observer.disconnect()
      window.removeEventListener('resize',resize)
      document.removeEventListener('visibilitychange',visibility)
      assets?.traverse(mesh=>{
        if(mesh instanceof T.InstancedMesh){mesh.geometry.dispose();mesh.dispose()}
        else if(mesh instanceof T.Mesh)mesh.geometry.dispose()
      })
      groundGeometry.dispose();groundMaterial.dispose();siteMaterial.dispose();washMaterial.dispose()
      quad.dispose();paper.dispose();data.dispose();wash.dispose()
      maps.height.dispose();maps.ground.dispose();maps.parcels.dispose()
      pigment?.dispose()
      renderer.dispose()
    },
  }
}
