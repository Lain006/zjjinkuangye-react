import { memo } from 'react'
import Folio from './Folio'
import { Astrolabe, SurveyGlobe } from './Instruments'
import Evidence from './Evidence'
import Cabinet from './Cabinet'
import Core from './Core'
import './specimens.css'

const specimens = [Folio, SurveyGlobe, Astrolabe, Evidence, Cabinet, Core]

/** The orbit owns location, focus and input. Each specimen owns its articulated parts. */
function JournalSpecimen({ index }: { index: number }) {
  const Specimen = specimens[index]
  if (!Specimen) return null
  return <span className={'j-specimen j-specimen-'+index} aria-hidden="true"><Specimen/></span>
}

export default memo(JournalSpecimen)
