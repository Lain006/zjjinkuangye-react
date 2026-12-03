import { memo } from 'react'
import Folio from './Folio'
import { SurveyGlobe } from './Instruments'
import Evidence from './Evidence'
import Cabinet from './Cabinet'
import Core from './Core'
import type { JournalSpaceId } from '../spaces'
import './specimens.css'

const specimens = { library: Folio, map: SurveyGlobe, veins: Core, evidence: Evidence, archive: Cabinet }

/** The orbit owns location, focus and input. Each specimen owns its articulated parts. */
function JournalSpecimen({ id }: { id: JournalSpaceId }) {
  const Specimen = specimens[id]
  return <span className="j-specimen" aria-hidden="true"><Specimen/></span>
}

export default memo(JournalSpecimen)
