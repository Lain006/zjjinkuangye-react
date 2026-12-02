/** Illustrative mineral plates. The numbered specimens describe habits, not sampled sites. */
const labels = ['PYRITE','FLUORITE','NATIVE COPPER','MALACHITE','QUARTZ','GALENA','AMMONITE']
const dyes = ['#b69553','#8283a0','#a26d52','#708269','#8d9d9c','#7d7a77','#a98962']

export function mineralArt(c: CanvasRenderingContext2D, w: number, h: number, i: number) {
  const ink = '#514235'
  c.save()
  c.translate(w / 2, h * .505)
  c.strokeStyle = ink
  c.lineWidth = 2.2
  c.fillStyle = '#bba98545'
  c.beginPath()
  c.ellipse(0,141,196,21,0,0,Math.PI*2)
  c.fill()
  const poly = (points: number[][], shade: string) => {
    c.beginPath()
    points.forEach(([x,y], n) => n === 0 ? c.moveTo(x,y) : c.lineTo(x,y))
    c.closePath()
    c.fillStyle=shade;c.fill();c.stroke()
    c.save();c.clip()
    c.strokeStyle=ink+'50';c.lineWidth=1
    for(let x=-400;x<400;x+=8){c.beginPath();c.moveTo(x,-240);c.lineTo(x+230,260);c.stroke()}
    c.restore()
  }
  const cube = (x:number,y:number,s:number) => {
    const a = .68*s, z = .33*s
    poly([[x-s,y],[x,y-z],[x+s,y],[x,y+z]],dyes[i])
    poly([[x-s,y],[x,y+z],[x,y+a+z],[x-s,y+a]],dyes[i]+'c9')
    poly([[x,y+z],[x+s,y],[x+s,y+a],[x,y+a+z]],'#66513d88')
  }
  if (i === 0) {
    const crystals = [[-96,-57,70],[78,-111,83],[0,-24,114],[114,47,55],[-121,40,49]]
    crystals.forEach(([x,y,size]) => cube(x,y,size))
  } else if (i === 5) {
    const cleavageSteps = [[78,-100,61],[13,-52,81],[-53,4,105],[110,56,48],[-148,72,33]]
    cleavageSteps.forEach(([x,y,size]) => cube(x,y,size))
  } else if (i === 1) {
    const octahedra = [[-84,4,76],[15,-29,116],[105,61,58]]
    for (const [x,y,scale] of octahedra) {
      poly([[x,y-scale],[x-scale*.7,y+scale*.17],[x,y+scale*.29]],'#a1a1b8')
      poly([[x,y-scale],[x,y+scale*.29],[x+scale*.73,y+scale*.16]],'#c2b9c7')
      poly([[x-scale*.7,y+scale*.17],[x,y+scale],[x,y+scale*.29]],'#8b849f')
      poly([[x,y+scale*.29],[x,y+scale],[x+scale*.73,y+scale*.16]],'#73778e')
    }
  } else if (i === 4) {
    for(const [x,y,s] of [[-104,55,105],[-40,99,192],[58,109,260],[122,122,118]]){
      const xx=x+s*.15
      poly([[x-33,y],[x-28,y-s*.72],[xx,y-s],[xx+25,y-s*.74],[x+23,y]],dyes[i])
      poly([[x-7,y],[x-3,y-s*.77],[xx,y-s],[xx+25,y-s*.74],[x+23,y]],'#f0e8d288')
      c.beginPath();c.moveTo(x-4,y-s*.77);c.lineTo(x+21,y-s*.72);c.stroke()
    }
  } else if(i===2) {
    c.lineCap='round'; c.strokeStyle=dyes[i];c.lineWidth=13
    const start = [[-94,142],[-64,74],[-31,19],[-52,-49],[-22,-133],[14,-165]]
    const stroke=(points:number[][])=>{c.beginPath();points.forEach(([x,y],n)=>n?c.lineTo(x,y):c.moveTo(x,y));c.stroke()}
    stroke(start)
    for(let n=0;n<13;n++){
      const root=start[n%(start.length-1)]
      const dir=n%2===0?1:-1
      const end=[root[0]+dir*(31+n*7),root[1]-62-(n%4)*13]
      c.lineWidth=2.3+n%5
      stroke([root,[root[0]+dir*25,root[1]-32],end])
      c.lineWidth=2;stroke([end,[end[0]+dir*19,end[1]-33],[end[0]+dir*33,end[1]-38]])
    }
  } else if(i===3) {
    for(let j=12;j>0;j--) {
      c.beginPath()
      for(let k=0;k<=120;k++){
        const t=k/120*Math.PI*2, r=j/12
        const n=1+.14*Math.cos(3*t)+.08*Math.sin(t*5)
        const x=Math.cos(t)*177*r*n,y=Math.sin(t)*130*r*n
        if(k===0)c.moveTo(x,y);else c.lineTo(x,y)
      }
      c.closePath()
      c.fillStyle=['#6d7c57','#87946b','#a4a781'][j%3];c.fill(); c.stroke()
    }
  } else {
    c.strokeStyle=dyes[i];c.lineWidth=9
    c.beginPath()
    for(let k=0;k<190;k++){
      const angle=k/191*Math.PI*5,r=12+k*.76
      const x=Math.cos(angle)*r,y=Math.sin(angle)*r*.85
      if (k) c.lineTo(x,y)
      else c.moveTo(x,y)
    }
    c.stroke()
    c.lineWidth=2
    for(let k=28;k<180;k+=5){
      const a=k/191*Math.PI*5,r=12+k*.76
      c.beginPath();c.moveTo(Math.cos(a)*r,Math.sin(a)*r*.85)
      c.lineTo(Math.cos(a+.23)*(r-18),Math.sin(a+.23)*(r-18)*.85);c.stroke()
    }
  }
  c.strokeStyle='#92734c';c.lineWidth=1
  c.beginPath();c.moveTo(-199,175);c.lineTo(-119,175)
  for(let j=0;j<=4;j++){c.moveTo(-199+j*20,171);c.lineTo(-199+j*20,180)}
  c.stroke()
  c.fillStyle=ink;c.font='22px Georgia';c.textAlign='center';c.fillText(labels[i],0,211)
  c.restore()
}
