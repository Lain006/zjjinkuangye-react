import wood from './materials/walnut.webp'
import agedPaper from './materials/paper-right.webp'

export function Materials({ id }: { id: string }) {
  return <defs>
    <linearGradient id={id+'-gold'} x1=".08" y1="0" x2=".89" y2="1" gradientUnits="objectBoundingBox">
      <stop stopColor="#775125"/><stop offset=".14" stopColor="#dfbb7b"/><stop offset=".29" stopColor="#94672e"/><stop offset=".5" stopColor="#e8d19a"/><stop offset=".62" stopColor="#98703b"/><stop offset=".83" stopColor="#ba944e"/><stop offset="1" stopColor="#5a3c24"/>
    </linearGradient>
    <linearGradient id={id+'-bronze'} x2="0" y2="1">
      <stop stopColor="#313b32"/><stop offset=".18" stopColor="#866f46"/><stop offset=".38" stopColor="#344638"/><stop offset=".65" stopColor="#65523c"/><stop offset="1" stopColor="#292b23"/>
    </linearGradient>
    <pattern id={id+'-wood'} width="150" height="63" patternUnits="userSpaceOnUse"><rect width="150" height="63" fill="#674328"/><image href={wood} width="150" height="63" preserveAspectRatio="none"/></pattern>
    <pattern id={id+'-paper'} width="440" height="380" patternUnits="userSpaceOnUse"><image href={agedPaper} width="440" height="380" preserveAspectRatio="none"/></pattern>
    <pattern id={id+'-hatch'} width="5" height="5" patternUnits="userSpaceOnUse"><path d="m-1 1 3-3m-2 7 6-6m-2 7 3-3" stroke="#433422" strokeOpacity=".45" strokeWidth=".7"/></pattern>
  </defs>
}

export function Ticks({ x, y, r, count=90 }: {x:number;y:number;r:number;count?:number}) {
  const paths = ['', '']
  for (let i=0; i<count; i++) {
    const angle=2*Math.PI*i/count, u=Math.sin(angle), v=-Math.cos(angle)
    const major=i%5===0, outer=r-1, inner=outer-(major ? 7 : 3.2)
    paths[major ? 1 : 0] += `M${(x+u*outer).toFixed(2)} ${(y+v*outer).toFixed(2)}L${(x+u*inner).toFixed(2)} ${(y+v*inner).toFixed(2)}`
  }
  return <g stroke="#443722"><path d={paths[0]}/><path d={paths[1]} strokeWidth="1.6"/></g>
}
