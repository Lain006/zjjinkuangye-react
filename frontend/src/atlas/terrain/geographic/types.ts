export type GeoPoint = { lon:number; lat:number }
export type AtlasView = 'world'|'survey'|'field'
export type Viewpoint = { name:string; target?:GeoPoint; yaw:number; pitch:number; range:number; fov:number }
export type SiteEvidence = {
  id:string; title:string; institution:string; date:string; summary:string; url:string
}
export type AtlasSite = {
  id:string; label:string; region:string; areaLabel:string; point:GeoPoint
  raster:string; geography:string; bounds:readonly [number,number,number,number]
  sizeKm:readonly [number,number]; minElevation:number
  quarryNote?:string
  viewpoints: readonly Viewpoint[]
  evidence: readonly SiteEvidence[]
}
