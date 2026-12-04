import * as T from 'three'
import { GPUComputationRenderer } from 'three/addons/misc/GPUComputationRenderer.js'
import type { AtlasSite, AtlasView, GeoPoint } from './types'
import { fieldWashes, fieldSymbols } from './fieldPlate'
import { fieldEcologies } from './fieldEcology'
import type { Ground } from './ground'
import { printMaterial, reliefMaterial, wetFragment, wetSimulation, wetVertex } from './reliefInk'

type Pose={target:T.Vector3;yaw:number;pitch:number;range:number;fov:number}
type RegionView=Exclude<AtlasView,'world'>
type Transition={start:number; duration:number; from:Pose; to:Pose}
export type SurveyReadout={x:number;y:number; visible:boolean; heading:number; scale:number; scaleMeters:number; overhead:number}
const clamp=T.MathUtils.clamp
const lerp=T.MathUtils.lerp
const spanAround=(start:number,end:number)=>Math.atan2(Math.sin(end-start),Math.cos(end-start))
const smooth=(value:number)=>{
  const t=clamp(value,0,1)
  return t*t*t*(t*(t*6-15)+10)
}

function createWetPaint(renderer:T.WebGLRenderer, ground:Ground, target:T.WebGLRenderTarget){
  const size=48
  const gpu=new GPUComputationRenderer(size,size,renderer)
  const seeds=gpu.createTexture(), start=gpu.createTexture()
  const seedData=seeds.image.data, startData=start.image.data
  if(!seedData||!startData){gpu.dispose();seeds.dispose();start.dispose();return null}
  const uv=new Float32Array(size*size*2)
  for(let i=0;i<size*size;i++){
    uv.set([(i%size+.5)/size,(Math.floor(i/size)+.5)/size],i*2)
  }
  const seedTerrain=(next:Ground)=>{
    for(let i=0;i<size*size;i++){
      const x=(Math.sin(i*4.84)*.5)*next.widthUnits*.83
      const z=(Math.sin(i*16.74+2.8)*.5)*next.depthUnits*.83
      const y=next.altitude(x,z)+.04
      seedData.set([x,y,z,((i*137)%457)/457],i*4)
      startData.set([x,y,z,((i*37)%167)/167],i*4)
    }
    seeds.needsUpdate=true
    start.needsUpdate=true
  }
  seedTerrain(ground)
  const variable=gpu.addVariable('wetState',wetSimulation,start)
  Object.assign(variable.material.uniforms,{seeds:{value:seeds}, age:{value:0}, stepTime:{value:0}})
  gpu.setVariableDependencies(variable,[variable])
  if(gpu.init()){gpu.dispose();seeds.dispose();return null}
  const material=new T.ShaderMaterial({
    uniforms:{seeds:{value:seeds},particles:{value:start},wash:{value:0},origin:{value:new T.Vector2()},pixelRatio:{value:1},
      occlusion:{value:target.textures[0]},renderSize:{value:new T.Vector2(1,1)}},
    vertexShader:wetVertex,fragmentShader:wetFragment,transparent:true,depthWrite:false,depthTest:false,
  })
  const shape=new T.BufferGeometry()
  shape.setAttribute('position',new T.BufferAttribute(new Float32Array(size*size*3),3))
  shape.setAttribute('uv',new T.BufferAttribute(uv,2))
  const points=new T.Points(shape,material)
  points.frustumCulled=false
  return {points,reset(next:Ground){
    seedTerrain(next)
    gpu.renderTexture(start,gpu.getCurrentRenderTarget(variable))
    gpu.renderTexture(start,gpu.getAlternateRenderTarget(variable))
  },update(age:number,dt:number,wash:number,dpr:number,origin:T.Vector3){
    variable.material.uniforms.age.value=age
    variable.material.uniforms.stepTime.value=dt
    gpu.compute()
    material.uniforms.wash.value=wash
    material.uniforms.origin.value.set(origin.x,origin.z)
    material.uniforms.pixelRatio.value=dpr
    material.uniforms.renderSize.value.set(target.width,target.height)
    material.uniforms.particles.value=gpu.getCurrentRenderTarget(variable).texture
  },dispose(){shape.dispose();material.dispose();seeds.dispose();gpu.dispose()}}
}

// The map owns one WebGL context for its lifetime. A site owns its terrain, washes
// and plant instances; switching sites does not re-link the same three programs.
export function createAtlasRenderer(canvas:HTMLCanvasElement, ground:Ground){
  const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance'})
  renderer.autoClear=false
  const target=new T.WebGLRenderTarget(1,1,{count:2,minFilter:T.LinearFilter,magFilter:T.LinearFilter})
  const print=printMaterial(target), relief=reliefMaterial(ground,{fieldPlate:true})
  const leaves=reliefMaterial(ground,{botanical:true})
  const quad=new T.PlaneGeometry(2,2), page=new T.Scene(), screen=new T.Camera()
  page.add(new T.Mesh(quad,print))
  let paint:ReturnType<typeof createWetPaint>|undefined
  return {renderer,target,print,relief,leaves,page,screen,wet(next:Ground){
    if(paint===undefined)paint=createWetPaint(renderer,next,target)
    else paint?.reset(next)
    return paint
  },dispose(){
    paint?.dispose()
    print.dispose();relief.dispose();leaves.dispose();quad.dispose();target.dispose()
    renderer.dispose()
    if(!renderer.getContext().isContextLost())renderer.forceContextLoss()
  }}
}
export type AtlasRenderer=ReturnType<typeof createAtlasRenderer>

export function createAtlasScene(canvas:HTMLCanvasElement, site:AtlasSite, ground:Ground,
  onReadout:(reading:SurveyReadout)=>void, shared?:AtlasRenderer){
  const press=shared??createAtlasRenderer(canvas,ground)
  const {renderer,target,print,relief,leaves,page,screen}=press
  const land=new T.Scene(), overlay=new T.Scene()
  const camera=new T.PerspectiveCamera(42,1,.12,65)
  const ecology=fieldEcologies[site.ecology]
  // Filtering the traced coverage keeps streams and roads thin at the survey scale.
  ground.geography.magFilter=T.LinearFilter
  ground.geography.minFilter=T.LinearMipmapLinearFilter
  ground.geography.generateMipmaps=true
  const symbols=fieldSymbols(ground,site.ecology,leaves)
  const washes=fieldWashes(ground,site.ecology,symbols.shade)
  for(const material of [relief,leaves]){
    const uniforms=material.uniforms
    uniforms.surfaceMap.value=ground.data
    uniforms.geography.value=ground.geography
    uniforms.gridSize.value.set(ground.widthUnits,ground.depthUnits)
    uniforms.pixels.value=ground.data.image.width
  }
  relief.uniforms.fieldMap.value=washes
  relief.uniforms.alpine.value=site.ecology==='alpine'?1:0
  relief.uniforms.contourHeight.value.set(ground.heightMetersPerUnit/ground.contourInterval,site.minElevation/ground.contourInterval)
  relief.uniforms.worksColor.value.set(ecology.colors.works).convertLinearToSRGB()
  relief.uniforms.waterColor.value.set(ecology.colors.water).convertLinearToSRGB()
  const surface=new T.Mesh(ground.geometry,relief)
  land.add(surface,symbols.mesh)
  print.uniforms.ecoMist.value=ecology.mist
  let pigment:ReturnType<typeof createWetPaint>|undefined
  let point=ground.fromGeo(site.point)
  const defaultPoint=point.clone()
  let selection=false
  let quarrySelection=false
  let view:RegionView='survey'
  let pose:Pose=destination('survey',0)
  let transition:Transition|undefined
  let visible=true, reduced=false, pointerFx=true
  let raf=0, width=0, height=0, dpr=1, elapsed=0
  let wash=0, washTarget=0, timestamp=performance.now()
  const eye=new T.Vector3(), focus=new T.Vector3()
  const projected=new T.Vector3(), second=new T.Vector3()
  const raycaster=new T.Raycaster(), pointer=new T.Vector2()

  function destination(next:RegionView, index:number):Pose{
    if(next==='survey')return {target:defaultPoint.clone().multiplyScalar(.48),yaw:.003,pitch:1.552,range:26.0,fov:48}
    const camera=site.viewpoints[index]??site.viewpoints[0]
    const target=selection || !camera.target ? point.clone() : ground.fromGeo(camera.target)
    target.y+=.18
    return {target,yaw:camera.yaw,pitch:camera.pitch,range:camera.range,fov:camera.fov}
  }

  function move(now:number){
    if(!transition)return
    const t=clamp((now-transition.start)/transition.duration,0,1)
    const {from,to}=transition
    if(t===1){pose=to;transition=undefined;return}
    const settle=smooth(t)
    const steer=smooth((t-.05)/.83)
    const descend=smooth((t-.20)/.80)
    const delta=clamp((from.pitch-to.pitch)*.92,-1,1)
    const arc=Math.sin(Math.PI*settle)
    pose={
      target:from.target.clone().lerp(to.target,smooth((t-.025)/.94)),
      yaw:from.yaw+spanAround(from.yaw,to.yaw)*steer+arc*delta*.18,
      pitch:lerp(from.pitch,to.pitch,delta>=0?descend:smooth(t*1.14)),
      range:Math.exp(lerp(Math.log(from.range),Math.log(to.range),settle))+arc*2.7*Math.abs(delta),
      fov:lerp(from.fov,to.fov,smooth((t-.08)/.90))+arc*5.6*Math.abs(delta),
    }
  }

  function cameraAt(){
    const horizontal=pose.range*Math.cos(pose.pitch)
    focus.copy(pose.target)
    eye.set(focus.x+Math.sin(pose.yaw)*horizontal,focus.y+Math.sin(pose.pitch)*pose.range,focus.z+Math.cos(pose.yaw)*horizontal)
    const clearance=ground.altitude(eye.x,eye.z)+.38
    if(eye.y<clearance)eye.y=clearance
    camera.position.copy(eye)
    const fov=pose.fov+(camera.aspect<1.1?Math.min(30,(1.1-camera.aspect)*43):0)
    if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
    camera.lookAt(focus)
    camera.updateMatrixWorld()
  }

  function report(){
    projected.copy(point).project(camera)
    const x=(projected.x*.5+.5)*width, y=(.5-projected.y*.5)*height
    let scale=0, scaleMeters=1000
    if(pose.pitch>1.35){
      second.copy(point)
      second.x+=1000/ground.metersPerUnit
      second.project(camera)
      const km=Math.hypot((second.x-projected.x)*width*.5,(second.y-projected.y)*height*.5)
      scaleMeters=[1000,500,200,100,50,20,10].find(m=>km*m/1000<=width*.36)??10
      scale=km*scaleMeters/1000
    }
    onReadout({x,y,heading:pose.yaw*180/Math.PI,scale,scaleMeters,overhead:smooth((pose.pitch-.24)/1.16),
      visible:projected.z<1&&x>16&&x<width-16&&y>28&&y<height-28})
  }

  function frame(now:number){
    raf=0
    if(!visible||document.hidden||!width)return
    const dt=clamp((now-timestamp)/1000,.008,.065)
    timestamp=now
    move(now)
    const amount=dpr>1.5?.39:.45
    if(reduced)wash=washTarget
    else if(wash<washTarget)wash=Math.min(washTarget,wash+dt*amount)
    else if(wash>washTarget)wash=Math.max(washTarget,wash-dt*.95)
    cameraAt()
    symbols.update(camera,height*dpr)
    const surveyInk=smooth((pose.pitch-1.23)/.30)
    for(const material of [relief,leaves]){
      material.uniforms.surveyInk.value=surveyInk
      material.uniforms.wash.value=wash
      material.uniforms.origin.value.set(point.x,point.z)
      material.uniforms.selection.value=selection?1:0
      material.uniforms.selectedQuarry.value=quarrySelection?1:0
    }
    print.uniforms.wash.value=wash
    print.uniforms.field.value=1-smooth((pose.pitch-.15)/1.28)
    renderer.setRenderTarget(target)
    renderer.setClearColor(0,0)
    renderer.clear(true,true,false)
    renderer.render(land,camera)
    renderer.setRenderTarget(null)
    renderer.render(page,screen)
    if(pigment&&pointerFx&&!reduced&&view==='field'&&wash>.015&&wash<.98&&washTarget===1){
      elapsed+=dt
      pigment.update(elapsed,dt,wash,dpr,point)
      renderer.render(overlay,camera)
    }
    report()
    if(transition||wash!==washTarget)invalidate()
  }

  function invalidate(){if(!raf&&visible&&!document.hidden)raf=requestAnimationFrame(frame)}
  function resize(){
    const size=canvas.getBoundingClientRect()
    const nextDpr=window.devicePixelRatio||1
    if(!size.width||!size.height||(size.width===width&&size.height===height&&nextDpr===dpr))return
    width=size.width
    height=size.height
    dpr=nextDpr
    const previous=renderer.getSize(new T.Vector2())
    if(previous.x!==width||previous.y!==height||renderer.getPixelRatio()!==dpr)renderer.setDrawingBufferSize(width,height,dpr)
    const pixels=renderer.getDrawingBufferSize(new T.Vector2())
    target.setSize(pixels.x,pixels.y)
    print.uniforms.resolution.value.copy(pixels)
    print.uniforms.dpr.value=dpr
    camera.aspect=width/height
    camera.updateProjectionMatrix()
    invalidate()
  }
  const observer=new ResizeObserver(resize)
  observer.observe(canvas)
  window.addEventListener('resize',resize)
  document.addEventListener('visibilitychange',invalidate)
  resize()

  return {
    go(next:RegionView,index=0,immediate=false){
      view=next
      const now=performance.now()
      move(now)
      const goal=destination(next,index)
      const atGoal=pose.yaw===goal.yaw&&pose.pitch===goal.pitch&&pose.range===goal.range&&pose.fov===goal.fov&&pose.target.equals(goal.target)
      if(immediate||reduced||atGoal){pose=goal;transition=undefined}
      else transition={start:now,duration:next==='survey'?1420:1850,from:pose,to:goal}
      invalidate()
    },
    show(value:boolean){
      visible=value
      if(value){timestamp=performance.now();resize();invalidate()}
      else {cancelAnimationFrame(raf);raf=0}
    },
    setReduced(value:boolean){
      reduced=value
      if(value&&transition){pose=transition.to;transition=undefined}
      invalidate()
    },
    setPaint(value:boolean,immediate=false){
      washTarget=value?1:0
      if(immediate)wash=washTarget
      if(value&&!immediate&&!reduced&&pigment===undefined){
        pigment=press.wet(ground)
        if(pigment)overlay.add(pigment.points)
      }
      timestamp=performance.now()
      invalidate()
    },
    setParticleOverlay(value:boolean){pointerFx=value;invalidate()},
    holdFlight(){
      move(performance.now())
      transition=undefined
      invalidate()
    },
    orbit(dx:number,dy:number){
      if(view!=='field')return
      move(performance.now());transition=undefined
      pose={...pose,yaw:pose.yaw+dx*.008,pitch:clamp(pose.pitch+dy*.005,.10,1.23)}
      invalidate()
    },
    zoom(delta:number){
      move(performance.now());transition=undefined
      const bounds=view==='field'?[3.5,22]:[9,31]
      pose={...pose,range:clamp(pose.range*Math.exp(delta*.0017),bounds[0],bounds[1])}
      invalidate()
    },
    hit(x:number,y:number){
      const rect=canvas.getBoundingClientRect()
      pointer.set((x-rect.left)/rect.width*2-1,1-(y-rect.top)/rect.height*2)
      raycaster.setFromCamera(pointer,camera)
      const hit=raycaster.intersectObject(surface,false)[0]
      if(!hit)return null
      return {...ground.toGeo(hit.point.x,hit.point.z),meters:ground.meters(hit.point.x,hit.point.z),quarry:ground.isQuarry(hit.point.x,hit.point.z)}
    },
    mark(geo:GeoPoint|null){
      point=geo?ground.fromGeo(geo):defaultPoint.clone()
      selection=Boolean(geo)
      quarrySelection=selection&&ground.isQuarry(point.x,point.z)
      invalidate()
    },
    dispose(){
      cancelAnimationFrame(raf)
      observer.disconnect()
      window.removeEventListener('resize',resize)
      document.removeEventListener('visibilitychange',invalidate)
      overlay.clear()
      symbols.dispose();washes.dispose();ground.dispose()
      land.clear()
      for(const material of [relief,leaves]){
        material.uniforms.surfaceMap.value=null
        material.uniforms.geography.value=null
        material.uniforms.fieldMap.value=null
      }
      if(!shared)press.dispose()
    },
  }
}
export type AtlasScene=ReturnType<typeof createAtlasScene>
