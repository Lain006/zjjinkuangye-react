import housing from './loupe.webp'

// The specimen in expeditionJournal/specimens/Evidence.tsx uses the same
// 1.85× optical sampling. Match the photographed aperture to 54 drawing units.
// Alpha segmentation of the transparent opening: center (385.38,386.76),
// radii (307.5,315) at the original 1536×1024 resolution.
export const magnification = 1.85
export function Optic() {
  return <svg className="lens-optic" viewBox="-70 -70 278 185" aria-hidden="true">
    <image href={housing} x={-385.38*54/307.5} y={-386.76*54/315} width={1536*54/307.5} height={1024*54/315} preserveAspectRatio="none"/>
  </svg>
}
