/* Astrolabe star positions and eccentric rete geometry adapted from Chronoscape.
 * Copyright (c) 2026 Ijlal Ahmad. MIT, see /atlas/CHRONOSCAPE-LICENSE.txt. */
import { Materials, Ticks } from './Physical'
import eastern from '../../expeditionHome/prologue/plates/eastern.webp'
import plate from './materials/astrolabe.webp'
import rings from '../../assets/laminated-stone.webp'
import terrain from '../../expeditionHome/prologue/plates/zijinshan-print.webp'

export function SurveyGlobe() {
  return <svg className="j-vector j-globe" viewBox="104 15 411 396">
    <Materials id="jg"/>
    <defs><clipPath id="jg-sphere"><circle cx="299" cy="171" r="123"/></clipPath>
      <radialGradient id="jg-shade" cx="37%" cy="30%" r="75%"><stop offset="0" stopColor="#fff2ce" stopOpacity=".12"/><stop offset=".62" stopColor="#a69260" stopOpacity="0"/><stop offset=".87" stopColor="#453b24" stopOpacity=".25"/><stop offset="1" stopColor="#372f1b" stopOpacity=".75"/></radialGradient>
    </defs>
    <g stroke="#4e3b27" strokeWidth="1.7" strokeLinejoin="round">
      <path d="M271 290q4 25-4 42l-17 31q-3 7 7 8l20-4 24-48 28 49 23 6q8-1 4-9l-20-38-5-39Z" fill="url(#jg-wood)"/>
      <path d="m282 324-25 43 10-2 24-43m32 4 21 42 6 1-20-43" fill="none" stroke="#c49457"/>
      <path d="M247 371q53 9 102 1l10 6q-54 14-119 0Z" fill="url(#jg-gold)"/>
      <path d="M285 283v24q13 13 32-1v-23Z" fill="url(#jg-gold)"/>
      <g className="j-globe-saddle">
        <path d="M237 41c-88 51-112 153-62 224 51 70 145 88 217 23l-8-10c-61 56-148 48-196-21-45-65-24-160 55-204Z" fill="url(#jg-gold)"/>
        <circle cx="299" cy="171" r="124" fill="#cbbd83"/>
        <g clipPath="url(#jg-sphere)">
          <image href={eastern} x="174" y="46" width="250" height="250"/>
          <g fill="none" stroke="#544c32" strokeWidth=".75" opacity=".55" transform="rotate(-16 299 171)">
            <ellipse cx="299" cy="171" rx="69" ry="123"/><ellipse cx="299" cy="171" rx="24" ry="123"/><ellipse cx="299" cy="171" rx="108" ry="123"/>
            <path d="M177 169q120 15 245 1M188 123q107 28 221 4M187 212q108 8 223-3M215 85q83 23 164 6M219 262q77-6 159-9"/></g>
          <circle cx="299" cy="171" r="123" fill="url(#jg-shade)"/>
        </g>
        <g className="j-globe-axis">
          <path d="M245 40c-41 31-43 102 0 175 46 77 119 113 156 75" fill="none" stroke="#4c3b28" strokeWidth="8"/>
          <path d="M245 40c-41 31-43 102 0 175 46 77 119 113 156 75" fill="none" stroke="url(#jg-gold)" strokeWidth="5"/>
          <path d="m240 44-4-9q0-7 6-5l8 10m142 246 8 11q6 4 9-2l-8-14" fill="url(#jg-gold)"/>
        </g>
      </g>
      <path d="M157 197q126 70 285 4l-.7 7q-157 68-282-4Z" fill="url(#jg-gold)"/>
      <path d="M155 198q124 65 286 3" fill="none" stroke="#e0c688"/>
      <g className="j-survey-leaf">
        <g transform="matrix(.98 -.15 .31 .68 -64 147)">
          <path d="m386 300 77-2 37-9 3 75-31 9-81-1Z" fill="url(#jg-paper)" stroke="#756244" strokeWidth="1.4"/>
          <path d="m389 300 74-2 3 73-74 1Z" fill="#483e26" opacity=".08"/>
          <image href={terrain} x="392" y="312" width="100" height="41" preserveAspectRatio="xMidYMid slice"/>
          <path d="m463 299 3 72m-66-13h58" stroke="#8c805b" fill="none" strokeWidth="1"/>
          <text x="397" y="310" fontSize="6.2" letterSpacing="1.4" fill="#453b29" stroke="none">ZIJINSHAN</text>
          <text x="400" y="365" fontSize="4.9" fill="#55462b" stroke="none" fontFamily="Georgia,serif">TOPOGRAPHIC SURVEY</text>
        </g>
      </g>
    </g>
  </svg>
}

const stars = [[.55,.3,.5],[.62,1.5,-1],[.4,2.4,2.2],[.7,3.4,1.4],[.5,4.3,-.4],[.66,5.2,2.8],[.3,5.9,.9]]

export function Astrolabe() {
  return <svg className="j-vector j-astrolabe" viewBox="132 7 341 395">
    <Materials id="ja"/><defs><clipPath id="ja-plate"><circle cx="305" cy="213" r="135"/></clipPath></defs>
    <g stroke="#483720" strokeWidth="2" strokeLinejoin="round">
      <path d="m229 361 78-12 70 15-71 22Z" fill="url(#ja-wood)"/><path d="m229 361 77 22 71-19-3 12-67 21-78-23Z" fill="url(#ja-wood)"/>
      <path d="m239 375 69 19 56-17" fill="none" stroke="#aa8255" strokeWidth="2"/>
      <path d="M280 333v26q4 13 27 13t26-13v-28" fill="url(#ja-bronze)"/>
      <path d="m264 351 13-23 12 9-13 22Zm70-20 16 21-11 6-14-24Z" fill="url(#ja-gold)"/>
      <ellipse cx="305" cy="212" rx="142" ry="145" fill="url(#ja-bronze)"/><circle cx="301" cy="209" r="138" fill="url(#ja-gold)"/>
      <image href={plate} x="169" y="77" width="267" height="267" clipPath="url(#ja-plate)"/>
      <circle cx="301" cy="209" r="90" fill="none" stroke="#96875a" strokeWidth="5"/>
      <defs><clipPath id="ja-strata"><circle cx="301" cy="209" r="89"/></clipPath></defs>
      <image href={rings} x="212" y="120" width="178" height="178" clipPath="url(#ja-strata)" opacity=".29"/>
      <circle cx="301" cy="209" r="130" fill="none" stroke="url(#ja-gold)" strokeWidth="7"/><Ticks x={301} y={209} r={134} count={144}/>
      <g className="j-rete" fill="none" stroke="url(#ja-bronze)">
        <circle cx="301" cy="209" r="106" strokeWidth="8"/><circle cx="301" cy="177" r="64" strokeWidth="6"/>
        <path d="M197 208q49 12 102 0t108 0m-106-105v209m-77-26 153-153" strokeWidth="6"/>
        {stars.map(([r,a,t])=><path key={a} d="M-3 2Q3-16 7-19Q5-9 6 4L3 12Z" fill="#504d37" stroke="#a58c52" strokeWidth="1.4" transform={`translate(${301+Math.cos(a)*r*132} ${209+Math.sin(a)*r*132}) rotate(${t*57})`}/>)}
      </g>
      <g className="j-alidade"><path d="m201 246 178-77 27-4-19 17-180 74-13-4Z" fill="url(#ja-gold)"/><path d="m218 235 2 11 12-6-2-12m142-58 3 11 12-6-3-12" fill="url(#ja-bronze)"/></g>
      <circle cx="301" cy="209" r="8" fill="url(#ja-gold)"/><circle cx="301" cy="209" r="3" fill="#4c402a"/>
      <path d="m277 74 12-17 2-12 18-2 6 12 10 16" fill="url(#ja-gold)"/>
      <circle cx="299" cy="36" r="16" fill="none" stroke="#4a392a" strokeWidth="9"/><circle cx="298" cy="35" r="16" fill="none" stroke="url(#ja-gold)" strokeWidth="5"/>
    </g>
  </svg>
}
