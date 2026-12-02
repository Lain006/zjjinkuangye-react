import { useEffect, useRef } from 'react'
import { mineralArt } from './mineralArt'

const minerals = ['黄铁矿', '萤石', '自然铜', '孔雀石', '石英', '方铅矿', '菊石']

export default function FolioPlate({ index }: { index: number }) {
  const plate = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = plate.current
    const ink = canvas?.getContext('2d')
    if (!canvas || !ink) return
    const dpr = window.devicePixelRatio || 1
    canvas.width = 440 * dpr
    canvas.height = 272 * dpr
    ink.setTransform(dpr, 0, 0, dpr, 0, 0)
    ink.translate(55, 1)
    ink.scale(.75, .75)
    mineralArt(ink, 440, 330, index)
  }, [index])
  return <figure className="atlas-folio-plate">
    <canvas ref={plate} aria-hidden="true" />
    <figcaption>{minerals[index]} · 图鉴示意图版</figcaption>
  </figure>
}
