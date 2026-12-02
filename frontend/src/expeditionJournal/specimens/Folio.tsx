import azurite from '../art/prints/azurite.webp'
import landscape from '../../expeditionHome/prologue/plates/zijinshan-print.webp'
import type { CSSProperties } from 'react'

/* Same 20 paired stations and sine curl envelope as atlas/PaperTurn (Chronoscape MIT).
 * Adjacent strips share their physical endpoints while the orbit supplies the turn angle. */
const tissueStrips = Array.from({length:20}, (_, i) => {
  const u = i / 20, next = (i + 1) / 20, bow = Math.sin(Math.PI * u)
  return { '--u':u, '--bow':bow, '--bow-step':Math.sin(Math.PI * next) - bow } as CSSProperties
})

function BookPage({ left }: { left: boolean }) {
  return <span className={'j-page j-page-' + (left ? 'left' : 'right')}>
    <span className="j-page-ink">
      <span className="j-running-title">{left ? 'GÉOLOGIE DES TERRAINS' : 'HISTOIRE NATURELLE'}</span>
      <span className="j-book-heading">{left ? 'Field Atlas' : 'Azurite.'}</span>
      <span className="j-book-subtitle">{left ? 'PLATE I · ZIJINSHAN' : 'THE MINERAL KINGDOM'}</span>
      <img className={left ? 'j-book-hill' : 'j-book-crystal'} src={left ? landscape : azurite} alt="" draggable="false"/>
      <span className="j-fig-caption">{left ? 'Fig. 1.  Montagnes de Zijinshan.' : 'Plate XVI, fig. 4. — Azurite.'}</span>
      <span className="j-folio-rule"/><span className="j-folio-rule short"/>
      <span className="j-book-folio">{left ? '—  12  —' : '—  13  —'}</span>
    </span>
  </span>
}

export default function Folio() {
  return <span className="j-book">
    <span className="j-book-body">
      <span className="j-cover j-cover-left"/><span className="j-cover j-cover-right"/>
      <span className="j-book-spine"/><span className="j-page-block j-block-left"/><span className="j-page-block j-block-right"/>
      <BookPage left/><BookPage left={false}/>
      <span className="j-tissue">{tissueStrips.map((style, i)=><span key={i} className="j-tissue-strip" style={style}/>)}</span>
      <span className="j-loose-sheet"><span className="j-sheet-edge"/></span><span className="j-book-ribbon"/>
      <svg className="j-wax" viewBox="0 0 110 118">
        <path d="M16 8c26 10 33 25 33 38l6 26m-2-31q16-4 25-22" fill="none" stroke="#815a34" strokeWidth="2.7"/>
        <path d="M18 9c25 12 29 26 29 33m8 5q12-7 21-24" fill="none" stroke="#dac298" strokeWidth="1.1"/>
        <path d="M52 46q15-6 22 6 12 2 12 16 7 14-4 21-3 12-17 14-13 6-21-2-16 1-20-13-9-7-3-20-2-11 9-15 5-9 22-7Z" fill="#984734" stroke="#693b2e" strokeWidth="2.2"/>
        <circle cx="54" cy="75" r="24" fill="#874533" stroke="#b57954" strokeWidth="1.8"/>
        <circle cx="54" cy="75" r="19.5" fill="none" stroke="#60382c" strokeWidth="1.1" strokeDasharray="1.5 2"/>
        <path d="m39 81 15-22 15 22-16-8Zm7-6 7-4 4-7m-16 22h27" fill="none" stroke="#c08b66" strokeWidth="2"/>
      </svg>
    </span>
  </span>
}
