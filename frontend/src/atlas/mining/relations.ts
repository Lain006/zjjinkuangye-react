import type { GeoPoint } from './catalogue'

type AtlasRelation={
  id:string; kind:'investment'; title:string; from:GeoPoint; to:GeoPoint
  date:string; institution:string; locator:string; summary:string; url:string
}

export const atlasRelations:readonly AtlasRelation[]=[{
  id:'rtb-bor-equity-2018',kind:'investment',title:'中国 → 塞尔维亚 · RTB Bor 股权投资',
  from:{lon:104,lat:35},to:{lon:22.11,lat:44.076},
  date:'2018-12-18',institution:'紫金矿业 2018 年年报',locator:'第 44 页，关键股权投资',
  summary:'紫金矿业完成对 RTB Bor 增资，以 3.5 亿美元取得 63% 股权。线端标示国家代表位置与波尔业务所在地。',
  url:'https://www.zijinmining.com/upload/file/2019/05/15/f4f97a694fb7431984ee2f562183ae16.pdf#page=45',
}]

export type { AtlasRelation }
