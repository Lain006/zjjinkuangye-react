import { Materials } from './Physical'

function Drawer({ x,y,number,loose }: {x:number;y:number;number:string;loose?:boolean}) {
  return <g transform={`translate(${x} ${y})`}>
    <rect width="114" height="51" x="-1" y="-1" fill="#2a261d" stroke="#3a2b1d" strokeWidth="3"/>
    <g className={loose?'j-open-drawer':undefined}>
      {loose && <g>
        <path d="M0 14-4-12l15-19 91 2 14 16-5 31Z" fill="#5b4328" stroke="#33291f" strokeWidth="2"/>
        <g className="j-cards">
          <path d="m5-9 14-25h69l11 5 3 22Z" fill="#bc9565" stroke="#5e4a34"/>
          <path d="m1-5 12-23h26l4-6h24l5 6 26 1 4 22Z" fill="url(#jc-paper)" stroke="#746240"/>
          <path d="m5 2 8-16h77l9 20Z" fill="#c9b482" stroke="#716046"/>
          <path d="M23-21h21m9 0h21m-56 13h69" stroke="#6d5b42" strokeWidth="1.1"/>
        </g>
        <path d="m2 11-6-23 7-9L9 6m91 2 4-23 10 5-3 21" fill="#a57a44" stroke="#4b3826"/>
      </g>}
      <rect width="110" height="46" x="1" y="2" rx="1.4" fill="url(#jc-wood)" stroke="#543e29" strokeWidth="2"/>
      <path d="M4 45V5h104m-3 4H8v32" stroke="#b28b58" fill="none" opacity=".8"/>
      <rect x="34" y="8" width="43" height="15" rx="2" fill="url(#jc-gold)" stroke="#403323" strokeWidth="1.2"/>
      <rect x="40" y="11" width="31" height="8.5" fill="#d3c498"/><text x="55.5" y="17.8" fontFamily="Georgia,serif" textAnchor="middle" fontSize="6.2" fill="#493e2e">{number}</text>
      <path d="M44 30q10 15 22 0" fill="none" stroke="#352e22" strokeWidth="4.5"/><path d="M44 29q10 13 22 0" fill="none" stroke="url(#jc-gold)" strokeWidth="3.5"/>
      <circle cx="44" cy="28" r="2.8" fill="url(#jc-gold)"/><circle cx="66" cy="28" r="2.8" fill="url(#jc-gold)"/>
    </g>
  </g>
}

export default function Cabinet() {
  return <svg className="j-vector j-cabinet" viewBox="75 58 425 320">
    <Materials id="jc"/>
    <g transform="rotate(-3 295 218)" strokeLinejoin="round">
      <path d="m133 317 12 30 21-3 7-21m205-1 5 25 22-3 6-33m30-12 6 21 14-6 3-20" fill="url(#jc-wood)" stroke="#453324" strokeWidth="2"/>
      <path d="m120 115 64-31 283 12-62 31Z" fill="url(#jc-wood)" stroke="#51402d" strokeWidth="2"/>
      <path d="m405 127 62-31-4 202-57 30Z" fill="url(#jc-wood)" stroke="#4c3928" strokeWidth="2"/>
      <path d="m405 127 62-31-4 202-57 30Z" fill="#302416" opacity=".28"/>
      <path d="m414 137 41-22-2 170-38 22Zm4 5 31-16-2 154-27 16Z" fill="none" stroke="#b18b5e" opacity=".62"/>
      <path d="m124 118 281 10 1 199-282-5Z" fill="url(#jc-wood)" stroke="#453323" strokeWidth="2.2"/>
      <path d="m119 112 285 10 66-33-1 11-64 33-285-9Zm-2 203 289 5 59-31v13l-58 32-290-8Z" fill="url(#jc-wood)" stroke="#473524" strokeWidth="1.8"/>
      <g transform="matrix(1 .023 0 1 144 139)">
        <Drawer x={0} y={0} number="A · I"/><Drawer x={125} y={0} number="A · II"/>
        <Drawer x={0} y={57} number="B · I"/><Drawer x={125} y={57} number="B · II"/>
        <Drawer x={125} y={114} number="C · II"/><Drawer x={0} y={114} number="C · I" loose/>
      </g>
      <path d="m127 125 9 1v20l-9-2Zm267 9 8-1v19l-8 2Z" fill="url(#jc-gold)" stroke="#51402b" strokeWidth=".8"/>
    </g>
  </svg>
}
