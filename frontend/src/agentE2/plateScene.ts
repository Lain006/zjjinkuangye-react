import * as T from 'three'
import { loadGround, verticalExaggeration } from '../atlas/terrain/geographic/ground'
import { reliefMaterial, printMaterial } from '../atlas/terrain/geographic/reliefInk'
import type { AtlasSite, GeoPoint } from '../atlas/terrain/geographic/types'

export const markers = ['mine', 'summit', 'footprint'] as const
export type Mark = typeof markers[number]
export interface Projected { x: number; y: number; meters: number; point: GeoPoint }
export type SurveyMarks = Record<Mark, Projected>

export async function openPlate(canvas: HTMLCanvasElement, site: AtlasSite, signal: AbortSignal,
  project: (marks: SurveyMarks, north: number, scale: number) => void) {
  const ground = await loadGround(site)
  if (signal.aborted) { ground.dispose(); return }
  let renderer: T.WebGLRenderer
  try { renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' }) }
  catch (error) { ground.dispose(); throw error }
  const camera = new T.OrthographicCamera(-18, 18, 10, -10, .1, 110)
  const land = new T.Scene(), print = new T.Scene(), mount = new T.Scene()
  const target = new T.WebGLRenderTarget(1, 1, { count: 2, minFilter: T.LinearFilter, magFilter: T.LinearFilter })
  const material = reliefMaterial(ground)
  const paper = printMaterial(target)
  // Preserve Terrain's two-pass engraving. Expose the real cut edge against
  // the atlas sheet and vary pigment by the world-space sampling position.
  material.fragmentShader = material.fragmentShader
    .replace('uniform float wash,', 'uniform float lens,metresPerY,baseMetres; uniform float wash,')
    .replace('inkData=vec4(opacity,engrave,', `float pool=1.-smoothstep(1.9,2.55,distance(p,origin)+(field-.5)*.85);
      float localized=mix(.66,.16+.84*pool,lens);
      float contour=line((surface.y*metresPerY+baseMetres)/50.,.025);
      inkData=vec4(1.,min(.96,engrave*1.12+contour*.22),`)
    .replace('viewDepth/55.,0.,1.),soak)', 'viewDepth/85.,0.,1.),soak*localized)')
  material.uniforms.lens = { value: 0 }
  material.uniforms.metresPerY = { value: ground.metersPerUnit/verticalExaggeration }
  material.uniforms.baseMetres = { value: site.minElevation }
  material.uniforms.wash.value = 1
  paper.transparent = true
  paper.fragmentShader = paper.fragmentShader.replace('vec4(outColor,1.)','vec4(outColor,step(.01,data.b))')
  const surface = new T.Mesh(ground.geometry,material)
  land.add(surface)
  const quad = new T.PlaneGeometry(2,2), screen = new T.Camera()
  print.add(new T.Mesh(quad,paper))

  // The plinth closes the actual sampled perimeter to a common plane. Its ruled
  // face is a mounting convention and makes no claim about underground strata.
  const d = ground.depthUnits / 2, w = ground.widthUnits / 2
  const perimeter = [[-w,-d],[w,-d],[w,d],[-w,d],[-w,-d]]
  const positions:number[] = [], uvs:number[] = []
  for (let side=0;side<4;side++) {
    const [a,b]=[perimeter[side],perimeter[side+1]]
    for(let i=0;i<128;i++) {
      const edge=(n:number) => {
        const f=n/128, x=T.MathUtils.lerp(a[0],b[0],f), z=T.MathUtils.lerp(a[1],b[1],f)
        return [x,ground.altitude(x,z),z]
      }
      const l=edge(i), r=edge(i+1), lb=[l[0],-1.05,l[2]], rb=[r[0],-1.05,r[2]]
      for (const v of [l,r,lb,r,rb,lb]) {
        positions.push(...v); uvs.push(side%2===0?v[0]:v[2],v[1])
      }
    }
  }
  const rimGeo = new T.BufferGeometry()
  rimGeo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  rimGeo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
  const rimInk = new T.ShaderMaterial({side:T.DoubleSide,
    vertexShader:'varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 p;
    void main(){float a=abs(fract(p.x*5.7+p.y*2.8)-.5);
     float hair=1.-smoothstep(.05,.05+fwidth(a),a);
     float rule=1.-smoothstep(.012,.012+fwidth(p.y),abs(p.y+.82));
     vec3 c=mix(vec3(.80,.67,.46),vec3(.50,.41,.27),clamp(.33-.13*p.y,0.,1.));
     gl_FragColor=vec4(c-(hair*.105+rule*.19),1.);}`})
  mount.add(new T.Mesh(rimGeo,rimInk))
  const mine = ground.fromGeo(site.point)
  const grid = ground.data.image
  const bytes = grid.data as Uint8Array
  let peak = -1, top = 0, sumX=0, sumZ=0, count=0
  for(let i=0;i<grid.width*grid.height;i++) {
    const metres=bytes[i*4]*256+bytes[i*4+1]
    if(metres>peak){peak=metres;top=i}
    if((ground.geography.image.data as Uint8Array)[i*4+1]>120){
      sumX+=i%grid.width+.5; sumZ+=Math.floor(i/grid.width)+.5; count++
    }
  }
  const fromPixel=(i:number,j:number)=>{
    const x=(i/grid.width-.5)*2*w,z=(j/grid.height-.5)*2*d
    return new T.Vector3(x,ground.altitude(x,z),z)
  }
  const points={mine,summit:fromPixel(top%grid.width+.5,Math.floor(top/grid.width)+.5),
    footprint:count?fromPixel(sumX/count,sumZ/count):mine.clone()}
  const scratch=new T.Vector3(), ray=new T.Raycaster(), pointer=new T.Vector2()
  const clock = new T.Object3D()
  const mixer = new T.AnimationMixer(clock)
  let width=0,height=0, visible=true, reduced=false, frame=0, last=0, level=0, goal=0
  let lens=0, lensGoal=0, disposed=false, frameCount=0, active= false
  const inkOrigin = new T.Vector2(mine.x,mine.z), aim=inkOrigin.clone()
  let action:T.AnimationAction | undefined
  function track(){
    if(action){action.stop();mixer.uncacheClip(action.getClip())}
    // x = azimuth, y = elevation angle, z = vertical framing. On portrait
    // screens the plate stays broader and the camera takes a shorter arc.
    const narrow=width/height<1.5
    const poses=narrow ? [-.57,.53,1, -.36,.78,1.04, -.02,1.54,1.03] :
      [-.68,.51,1, -.43,.79,1.06, -.02,1.54,1.03]
    const clip=new T.AnimationClip('sheet-to-plan',1,[new T.VectorKeyframeTrack('.position',[0,.49,1],poses,T.InterpolateSmooth)])
    action=mixer.clipAction(clip); action.setLoop(T.LoopOnce,1); action.clampWhenFinished=true; action.play()
  }
  function measure(){
    const rect=canvas.getBoundingClientRect()
    if(!rect.width||!rect.height)return
    width=rect.width;height=rect.height
    renderer.setPixelRatio(window.devicePixelRatio||1);renderer.setSize(width,height,false)
    const pixels=renderer.getDrawingBufferSize(new T.Vector2())
    target.setSize(pixels.x,pixels.y);paper.uniforms.resolution.value.copy(pixels);paper.uniforms.dpr.value=renderer.getPixelRatio()
    track();schedule()
  }
  function schedule(){if(!frame&&!disposed&&visible&&!document.hidden)frame=requestAnimationFrame(paint)}
  function paint(now:number){
    frame=0
    if(disposed||!visible||document.hidden||!width)return
    const dt=Math.min((now-last)/1000,.075);last=now
    const approach=(v:number,g:number,rate:number)=>reduced||Math.abs(v-g)<.001?g:T.MathUtils.damp(v,g,rate,dt)
    level=approach(level,goal,6.7);lens=approach(lens,lensGoal,10.2)
    if(reduced)inkOrigin.copy(aim)
    else inkOrigin.lerp(aim,1-Math.exp(-15*dt))
    if(action) {action.paused=false; mixer.setTime(Math.min(level,.999999))}
    const {x:yaw,y:pitch,z:zoom}=clock.position
    const aspect=width/height
    const half=Math.max(9.65+4.3*level,(17.25-3*level)/aspect)*zoom
    camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half
    camera.position.set(Math.sin(yaw)*Math.cos(pitch)*46,1+Math.sin(pitch)*46,Math.cos(yaw)*Math.cos(pitch)*46)
    camera.lookAt(0,.8,0);camera.updateProjectionMatrix();camera.updateMatrixWorld()
    material.uniforms.origin.value.copy(inkOrigin);material.uniforms.lens.value=lens
    renderer.setClearColor(0,0);renderer.autoClear=true;renderer.setRenderTarget(target);renderer.render(land,camera)
    renderer.setRenderTarget(null);renderer.render(mount,camera)
    renderer.autoClear=false;renderer.render(print,screen)
    const marks={} as SurveyMarks
    for(const key of markers){
      const v=points[key];scratch.copy(v).project(camera)
      marks[key]={x:(scratch.x+1)*width/2,y:(1-scratch.y)*height/2,point:ground.toGeo(v.x,v.z),meters:Math.round(ground.meters(v.x,v.z))}
    }
    const center = scratch.copy(mine).project(camera)
    const cx=center.x, cy=center.y
    scratch.copy(mine);scratch.z-=1;scratch.project(camera)
    const north=Math.atan2((scratch.x-cx)*width,(scratch.y-cy)*height)*180/Math.PI
    scratch.copy(mine);scratch.x+=1000/ground.metersPerUnit;scratch.project(camera)
    const scale=Math.hypot((scratch.x-cx)*width,(scratch.y-cy)*height)/2
    project(marks,north,scale);canvas.dataset.frames=String(++frameCount)
    if(level!==goal||lens!==lensGoal||inkOrigin.distanceToSquared(aim)>.0001)schedule()
  }
  function hit(clientX:number,clientY:number) {
    const rect=canvas.getBoundingClientRect()
    pointer.set((clientX-rect.left)/rect.width*2-1,1-(clientY-rect.top)/rect.height*2)
    ray.setFromCamera(pointer,camera)
    return ray.intersectObject(surface,false)[0]?.point
  }
  const observer=new ResizeObserver(measure);observer.observe(canvas)
  const viewport=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)schedule();else {cancelAnimationFrame(frame);frame=0}})
  viewport.observe(canvas);document.addEventListener('visibilitychange',schedule)
  measure()
  return {
    focus(on:boolean){goal=on?1:0;schedule()},
    reduce(on:boolean){reduced=on;schedule()},
    hover(x:number,y:number){if(active)return;const p=hit(x,y);if(p)aim.set(p.x,p.z);lensGoal=p?1:0;schedule()},
    leave(){if(!active){lensGoal=0;schedule()}},
    select(key:Mark|null){active=key!==null;lensGoal=key?1:0;if(key)aim.set(points[key].x,points[key].z);schedule()},
    dispose(){disposed=true;cancelAnimationFrame(frame);observer.disconnect();viewport.disconnect();document.removeEventListener('visibilitychange',schedule)
      mixer.stopAllAction();mixer.uncacheRoot(clock);material.dispose();paper.dispose();quad.dispose();rimGeo.dispose();rimInk.dispose();target.dispose();ground.dispose();renderer.dispose();renderer.forceContextLoss()},
  }
}
export type PlateScene=NonNullable<Awaited<ReturnType<typeof openPlate>>>
