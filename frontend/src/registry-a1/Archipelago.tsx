import { useId } from 'react'
import geography from '../expeditionJournal/art/prints/world-copperplate.webp'

// Same equirectangular coordinates as JournalMap / prepare_prints.py, framed on the archipelago.
const west = 93, east = 143, north = 9, south = -13
const mapX = (lon: number) => 14 + (lon - west) * 10
const mapY = (lat: number) => 14 + (north - lat) * 10
const coastBox = [64 + (west + 180) * 4.62, 108 + (80 - north) * 5.1,
  (east - west) * 4.62, (north - south) * 5.1].join(' ')
export function Archipelago() {
  const hatch = useId()
  return <svg className="rg-atlas-plate" viewBox="0 0 530 255" aria-hidden="true">
    <defs><pattern id={hatch} width="3" height="3" patternUnits="userSpaceOnUse">
      <path d="M0 3l3-3" stroke="currentColor" strokeWidth=".35" opacity=".45"/>
    </pattern></defs>
    <rect x="12" y="12" width="504" height="224" fill="none" stroke="currentColor" strokeWidth=".8"/>
    <rect x="15" y="15" width="498" height="218" fill={'url(#' + hatch + ')'} opacity=".12"/>
    <svg x="14" y="14" width="500" height="220" viewBox={coastBox} preserveAspectRatio="none">
      <image href={geography} width="1800" height="1080" preserveAspectRatio="none"/>
    </svg>
    {[95,100,105,110,115,120,125,130,135,140].map(lon => <g key={lon}>
      <path d={`M${mapX(lon)} 10v226`} stroke="currentColor" strokeWidth=".45" opacity=".48"/>
      {lon % 10 === 0 && <text x={mapX(lon)} y="8" textAnchor="middle">{lon}° E</text>}
    </g>)}
    {[5,0,-5,-10].map(lat => <g key={lat}>
      <path d={`M9 ${mapY(lat)}h509`} stroke="currentColor" strokeWidth={lat === 0 ? '.8' : '.45'} strokeDasharray={lat === 0 ? '4 3' : undefined} opacity=".55"/>
      <text x="518" y={mapY(lat)+2}>{Math.abs(lat)}°</text>
    </g>)}
    <g className="rg-map-names"><text x={mapX(97)} y={mapY(1)} transform={`rotate(38 ${mapX(97)} ${mapY(1)})`}>Sumatra</text>
      <text x={mapX(111)} y={mapY(.6)}>Borneo</text><text x={mapX(108)} y={mapY(-8.2)}>Java</text>
      <text x={mapX(118.8)} y={mapY(-4.4)}>Sulawesi</text><text x={mapX(134)} y={mapY(-5.1)}>New Guinea</text></g>
    <text className="rg-map-sea" x={mapX(96)} y={mapY(-8)}>Indian Ocean</text>
    <path d="M470 33v24m-4-17 4-9 4 9-4-2z" fill="currentColor" stroke="currentColor" strokeWidth=".8"/>
    <text x="470" y="28" textAnchor="middle">N</text>
    <text x="14" y="247">NATURAL EARTH  ·  NASA BLUE MARBLE</text><text x="514" y="247" textAnchor="end">93°–143° E</text>
  </svg>
}
