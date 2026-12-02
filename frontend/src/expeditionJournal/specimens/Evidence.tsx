import malachite from '../art/prints/malachite.webp'
import { Materials } from './Physical'

function StudyInk() {
  return <g>
    <image href={malachite} x="157" y="139" width="172" height="129"/>
    <g stroke="#5f5944" strokeWidth="1.05" fill="none">
      <path d="m193 167-25-35h-41m147 24 16-30h45m-63 119 38 12h20"/><path d="M126 319h224m-224 4h224"/>
      <path className="j-ink-trace" d="M136 301c29-20 48 17 100-12 42-25 75 12 105-4" stroke="#894d35" strokeWidth="2" pathLength="1"/>
    </g>
    <g fill="#554b34" fontFamily="Georgia,serif" fontStyle="italic" fontSize="11"><text x="121" y="129">a.</text><text x="337" y="127">b.</text><text x="335" y="262">c.</text>
      <text x="145" y="336">Plate XVI. — Compact malachite. Fig. 12.</text></g>
  </g>
}

export default function Evidence() {
  return <svg className="j-vector j-evidence" viewBox="54 28 467 348">
    <Materials id="je"/>
    <defs><clipPath id="je-lens"><circle cx="355" cy="230" r="53"/></clipPath>
      <linearGradient id="je-glass" x2=".7" y2="1"><stop stopColor="#eef5e3" stopOpacity=".1"/><stop offset=".42" stopColor="#ffffe9" stopOpacity=".34"/><stop offset=".46" stopColor="#fff" stopOpacity=".04"/><stop offset="1" stopColor="#72928e" stopOpacity=".35"/></linearGradient>
    </defs>
    <g transform="rotate(-9 291 212)" strokeLinejoin="round">
      <path d="m134 73 279-5 11 282-270 10Z" fill="#b19a70" stroke="#66523b"/>
      <path d="m129 69 280-5 11 283-270 12Z" fill="url(#je-paper)" stroke="#99805a"/>
      <path d="m102 63 278-10 11 294-280 12Z" fill="url(#je-paper)" stroke="#705e44" strokeWidth="1.8"/>
      <path d="m115 76 253-10 10 267-254 12Z" fill="none" stroke="#635638" strokeWidth=".65"/>
      <g fontFamily="Georgia,serif" fill="#423929">
        <text x="132" y="89" fontSize="8" letterSpacing="2">THE MINERAL KINGDOM</text><text x="320" y="84" fontSize="8">PL. XVI.</text>
        <text x="130" y="118" fontStyle="italic" fontSize="23">Compact malachite.</text>
      </g>
      <StudyInk/>
      <g transform="translate(-48 -8)"><g className="j-loupe">
        <path d="m390 267 16-14 26 19-10 14Z" fill="url(#je-gold)" stroke="#52402b" strokeWidth="2"/>
        <path d="m420 274q3-7 11-2l62 42q9 9 0 17-7 4-14-2l-58-44q-5-5-1-11Z" fill="url(#je-wood)" stroke="#473827" strokeWidth="2.3"/>
        <path d="m424 276 8 8m-4-11 9 8" stroke="#c7a260" strokeWidth="2.4"/>
        <circle cx="355" cy="230" r="62" fill="url(#je-bronze)" stroke="#463a2a" strokeWidth="2"/>
        <g clipPath="url(#je-lens)"><circle cx="355" cy="230" r="54" fill="url(#je-paper)"/>
          <image className="j-loupe-sample" href={malachite} x="77.5" y="76.5" width="318.2" height="238.65"/>
          <circle cx="355" cy="230" r="54" fill="url(#je-glass)"/>
        </g>
        <circle cx="355" cy="230" r="57" fill="none" stroke="url(#je-gold)" strokeWidth="6"/>
        <path d="M308 211q11-28 36-32m35 102 10-7" stroke="#f1e6ba" fill="none" strokeWidth="2.5"/>
      </g></g>
    </g>
  </svg>
}
