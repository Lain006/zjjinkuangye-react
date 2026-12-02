import MineralFaces from '../../MineralFaces'
import { MineralSurface } from '../../MineralSurface'
import { Materials } from './Physical'

export default function Core() {
  return <svg className="j-vector j-core" viewBox="19 58 650 347">
    <Materials id="jk"/>
    <defs>
      <linearGradient id="jk-front-light" x1="0" y1="0" x2=".8" y2="1"><stop stopColor="#d0ab6d" stopOpacity=".14"/><stop offset=".55" stopColor="#7e684c" stopOpacity=".06"/><stop offset="1" stopColor="#3c362c" stopOpacity=".32"/></linearGradient>
      <linearGradient id="jk-side-light" x1="0" y1=".9" x2="1" y2=".1"><stop stopColor="#6f5535" stopOpacity=".22"/><stop offset=".7" stopColor="#93794c" stopOpacity=".06"/><stop offset="1" stopColor="#ecca8e" stopOpacity=".2"/></linearGradient>
      <clipPath id="spec-top"><rect width="395" height="195"/></clipPath>
      <pattern id="sample-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(27)"><path d="M0 0v7" stroke="#354f43" strokeWidth="1.4" opacity=".47"/></pattern>
      <pattern id="sample-fleck" width="14" height="9" patternUnits="userSpaceOnUse"><circle cx="2" cy="4" r="1.1" fill="#525f51"/><path d="m9 7 2-1" stroke="#64745f" strokeWidth=".9"/></pattern>
      <g id="ore-seam" fill="none" stroke="currentColor" strokeLinejoin="miter"><path d="M-2 32H13L29 16H41L52 32H66" strokeWidth="6"/><path d="M-2 42H17L32 27H38L49 42H66" strokeWidth="2"/></g>
    </defs>
    <g transform="translate(15 57) scale(.96)">
      <path d="m57 282 196-99 396 60-188 101Z" fill="url(#jk-wood)" stroke="#493d2c" strokeWidth="2.3"/>
      <path d="m57 282 404 62 188-101v8L462 354 57 292Z" fill="url(#jk-bronze)" stroke="#493d2c" strokeWidth="1.6"/>
      <MineralFaces/>
      <g transform="matrix(1 .14 0 1 64 150)" clipPath="url(#ore-cut-front)"><rect width="395" height="140" fill="url(#jk-front-light)"/></g>
      <g transform="matrix(.92 -.49 0 1 459 205.3)" clipPath="url(#ore-cut-right)"><rect width="195" height="140" fill="url(#jk-side-light)"/></g>
      <g className="j-core-cap"><MineralSurface/>
        <g transform="translate(325 116)" stroke="#4b6155" strokeWidth="1.65">
          <path d="m-17 0-16-39 5-14 12 5 18 48Z" fill="#abbfad"/><path d="m-28-53 6 24 15 29 9 0-18-48Z" fill="#71927b"/>
          <path d="m-5 4-4-57 10-16 11 12 3 58Z" fill="#c8ddc2"/><path d="m1-69 1 21 4 52 9-3-3-58Z" fill="#7d9c83"/>
          <path d="m10 1 16-38 13-6 3 12-17 36Z" fill="#c2cdb0"/><path d="m39-43-12 26-8 20 6 2 17-36Z" fill="#819780"/>
        </g>
      </g>
      <g className="j-core-gauge" stroke="#54452f" strokeWidth="1.4" fill="url(#jk-gold)">
        <path d="m575 122 33-17 4 2-32 18v129l-5 2Z"/><path d="m575 257 5-3 20-10v6l-25 13Z"/>
        {Array.from({length:15},(_,i)=><path key={i} d={`m578 ${135+i*7.5} ${i%5===0?9:4} -2`} fill="none"/>)}
      </g>
    </g>
  </svg>
}
