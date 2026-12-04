import type { EcologyKey } from './fieldEcology'

export type GeoPoint = { lon:number; lat:number }
export type AtlasView = 'world'|'survey'|'field'
export type Viewpoint = { name:string; target?:GeoPoint; yaw:number; pitch:number; range:number; fov:number }
export type SiteEvidence = {
  id:string; title:string; institution:string; date?:string; summary:string; url:string
}
export type AtlasSite = {
  id:string; label:string; region:string; areaLabel:string; countryCode:string; point:GeoPoint
  ecology:EcologyKey
  coverage:{coverPixelCounts:Readonly<Record<string,number>>;roadWaysRead:number;quarryWayIds:readonly string[]}
  raster:string; geography:string; bounds:readonly [number,number,number,number]
  sizeKm:readonly [number,number]; minElevation:number
  quarryNote?:string
  pigmentScale?:readonly [number,number,number]
  viewpoints: readonly Viewpoint[]
  evidence: readonly SiteEvidence[]
}
