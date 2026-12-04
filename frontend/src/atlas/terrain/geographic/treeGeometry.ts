import * as T from 'three'
import type { EcologyKey } from './fieldEcology'

type Habit = { spread:number; crownDepth:number; fork:number; limbs:number; lower:string; upper:string; bark:string }
const habits:Record<EcologyKey,Habit>={
  fujian:{spread:.42,crownDepth:.23,fork:.27,limbs:8,lower:'#426b48',upper:'#a6b968',bark:'#86704d'},
  miombo:{spread:.72,crownDepth:.13,fork:.40,limbs:6,lower:'#717c41',upper:'#c4bf6c',bark:'#8b6944'},
  andes:{spread:.52,crownDepth:.26,fork:.34,limbs:8,lower:'#386951',upper:'#90b778',bark:'#77694d'},
  bor:{spread:.55,crownDepth:.22,fork:.23,limbs:6,lower:'#657147',upper:'#b0ad66',bark:'#897356'},
  timok:{spread:.33,crownDepth:.24,fork:.19,limbs:7,lower:'#637944',upper:'#b0b96d',bark:'#877751'},
  alpine:{spread:.53,crownDepth:.14,fork:.11,limbs:4,lower:'#83874f',upper:'#c3b973',bark:'#847358'},
  goldfields:{spread:.43,crownDepth:.16,fork:.27,limbs:5,lower:'#79825a',upper:'#bac18a',bark:'#ac8e69'},
  guiana:{spread:.57,crownDepth:.24,fork:.44,limbs:8,lower:'#3f7650',upper:'#a4bd72',bark:'#896e50'},
}

export function seededRandom(seed:number){
  return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
}

export function treeGeometry(key:EcologyKey,variant:number,level:'stand'|'tree'|'twigs'){
  const detail=level==='twigs', distant=level==='stand'
  const h=habits[key], rand=seededRandom(859+variant*1109+key.charCodeAt(1))
  const positions:number[]=[], colors:number[]=[], parts:number[]=[], indices:number[]=[]
  const pigment=(hex:string)=>new T.Color(hex).convertLinearToSRGB()
  const wood=pigment(h.bark), lower=pigment(h.lower), upper=pigment(h.upper)
  const vec=(x:number,y:number,z:number)=>new T.Vector3(x,y,z)
  function vertex(point:T.Vector3,ink:T.Color){
    parts.push(ink===wood?0:1)
    colors.push(ink.r,ink.g,ink.b)
    positions.push(point.x,point.y,point.z)
    return positions.length/3-1
  }
  function connect(a:number[],b:number[]){
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length
      indices.push(a[i],b[i],a[j],a[j],b[i],b[j])
    }
  }
  function branch(start:T.Vector3,end:T.Vector3,foot:number,tip:number){
    const axis=end.clone().sub(start).normalize()
    const u=vec(0,0,1).cross(axis).normalize(),v=u.clone().cross(axis).normalize()
    const sides=detail?5:4, a:number[]=[],b:number[]=[]
    for(let i=0;i<sides;i++){
      const angle=i*2*Math.PI/sides
      const radial=u.clone().multiplyScalar(Math.cos(angle)).addScaledVector(v,Math.sin(angle))
      a.push(vertex(start.clone().addScaledVector(radial,foot),wood))
      b.push(vertex(end.clone().addScaledVector(radial,tip),wood))
    }
    connect(a,b)
  }
  // Each spray has a tilted, scalloped skirt, a broken shoulder and an off-centre sunlit top.
  function spray(center:T.Vector3,r:number,height:number,seed:number,tone:number,secondary=false){
    const feathered=detail&&!secondary
    const jitter=seededRandom(seed), sides=feathered?13:distant?5:7
    const phase=jitter()*6.28, lean=jitter()*.33-.17, stretch=.72+jitter()*.28
    const outline=Array.from({length:sides},(_,i)=>.77+.16*Math.sin(i*2.35+phase)+jitter()*.27)
    const depth=feathered?[[-.61,.30],[-.32,1.00],[.25,.88],[.66,.43]]:
      distant?[[-.32,.70],[.13,1]]:[[-.55,.25],[-.10,1],[.56,.59]]
    const shoulder:T.Vector3[]=[]
    let prev:number[]=[]
    for(const [level,width] of depth){
      const ring:number[]=[]
      for(let i=0;i<sides;i++){
        const theta=phase+i/sides*Math.PI*2
        const radius=r*outline[i]*width
        const pt=vec(center.x+Math.cos(theta)*radius+level*r*lean,
          center.y+height*(level+(jitter()-.5)*.46),
          center.z+Math.sin(theta)*radius*stretch)
        ring.push(vertex(pt,lower.clone().lerp(upper,T.MathUtils.clamp(tone+.30*level+(jitter()-.5)*.16,0,1))))
        if(feathered&&level===.25)shoulder.push(pt)
      }
      if(prev.length)connect(prev,ring)
      else for(let i=1;i<sides-1;i++)indices.push(ring[0],ring[i],ring[i+1])
      prev=ring
    }
    const apex=vertex(center.clone().add(vec(lean*r,height*.94,-r*.10)),lower.clone().lerp(upper,tone+.23))
    for(let i=0;i<sides;i++)indices.push(prev[i],apex,prev[(i+1)%sides])
    if(!feathered)return
    // Small, solid leaf fans fracture the outline and catch light above the larger masses.
    for(let i=0;i<shoulder.length;i+=2){
      const shoot=shoulder[i], a=phase+i*2*Math.PI/sides
      for(const side of [-1,1]){
        const th=a+side*.52, size=r*(.17+jitter()*.19),sx=Math.cos(th),sz=Math.sin(th)
        const vein=lower.clone().lerp(upper,.52+jitter()*.42)
        const base=vertex(shoot,lower)
        const offset=vec(shoot.x+sx*size*.55,shoot.y+size*.35,shoot.z+sz*size*.55)
        const l=vertex(offset.clone().add(vec(-sz*size*.36,-size*.12,sx*size*.36)),vein)
        const m=vertex(offset.clone().add(vec(0,size*.16,0)),vein)
        const rr=vertex(offset.clone().add(vec(sz*size*.36,-size*.12,-sx*size*.36)),vein)
        const tip=vertex(shoot.clone().add(vec(sx*size,size*.11,sz*size)),vein)
        indices.push(base,l,m,base,m,rr,l,tip,m,m,tip,rr,base,tip,l,base,rr,tip)
      }
    }
  }
  if(variant===3){
    // Folded, three-sided blades keep isolated grass tufts readable from the side.
    for(let i=0;i<(detail?17:distant?3:8);i++){
      const a=rand()*6.28, reach=.18+rand()*.68, height=.26+rand()*.6
      const dx=Math.cos(a), dz=Math.sin(a), root=vec(dx*.08,0,dz*.08)
      const knee=vec(dx*reach*.40,height*.70,dz*reach*.40)
      const left=vertex(root.clone().add(vec(-dz*.045,0,dx*.045)),lower)
      const right=vertex(root.clone().add(vec(dz*.045,0,-dx*.045)),lower)
      const ridge=vertex(knee,upper),tip=vertex(vec(dx*reach,height,dz*reach),upper)
      indices.push(left,ridge,right,left,tip,ridge,ridge,tip,right,left,right,tip)
    }
  }else{
    const shrub=variant===2
    const spread=h.spread*(shrub?1.28:variant===1?.88:1)
    const foot=vec(0,-.09,0), fork=vec((rand()-.5)*.10,shrub?.14:h.fork,(rand()-.5)*.09)
    branch(foot,fork,shrub?.037:.046,.031)
    const leader=vec(fork.x+.077,.78,fork.z-.046)
    branch(fork,leader,.032,.009)
    const angle0=rand()*6.28, limbs=distant?3:h.limbs-(shrub?1:0)
    for(let i=0;i<limbs;i++){
      const t=i/(limbs-1),theta=angle0+i*2.39996+(rand()-.5)*.42
      const dx=Math.cos(theta),dz=Math.sin(theta)
      const reach=spread*(1.02-.65*t)*(.85+rand()*.24)
      const y=(key==='miombo'?.75+.21*t:.46+.53*t)*(shrub?.80:1)
      const joint=fork.clone().lerp(leader,t*.81)
      const elbow=vec(joint.x+dx*reach*.48,joint.y+(y-joint.y)*.42,joint.z+dz*reach*.48)
      const tip=vec(dx*reach,y,dz*reach)
      if(!distant){
        branch(joint,elbow,.027-.010*t,.018)
        branch(elbow,tip,.019,.007)
      }
      const r=spread*((distant?.58:.38)+rand()*.13),height=h.crownDepth*(.68+rand()*.45)
      const seed=Math.floor(rand()*1e8),tone=.29+.23*t+rand()*.14
      spray(tip,r,height,seed,tone)
      if(detail){
        const side=vec(tip.x-dz*r*.81-dx*r*.28,tip.y-height*.46,tip.z+dx*r*.81-dz*r*.28)
        branch(elbow,side,.012,.004)
        spray(side,r*.71,height*.69,seed+7,tone-.11,true)
        spray(tip.clone().add(vec(dz*r*.52,height*.34,-dx*r*.52)),r*.62,height*.59,seed+13,tone+.06,true)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setAttribute('plantPart',new T.Float32BufferAttribute(parts,1))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
