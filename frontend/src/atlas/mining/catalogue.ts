import elevationTile from './assets/zijinshan-surface.png'
import osmTile from './assets/zijinshan-osm.png'
import provenance from './assets/surface-metadata.json'

import type { AtlasSite, GeoPoint } from '../terrain/geographic/types'
export type { AtlasSite, AtlasView, GeoPoint } from '../terrain/geographic/types'

export const sites:readonly AtlasSite[]=[{
  id:'zijinshan', label:'紫金山金铜矿', region:'中国', areaLabel:'福建 · 上杭',
  point:{lon:116.41,lat:25.19},
  raster:elevationTile,
  geography:osmTile,
  bounds:[116.356,25.142,116.464,25.239],
  sizeKm:[provenance.horizontalKm,provenance.verticalKm],
  minElevation:provenance.heightMeters[0],
  viewpoints:[
    {name:'主测点',yaw:.39,pitch:.19,range:10.1,fov:43},
    {name:'山岭侧视',target:{lon:116.42536,lat:25.21611},yaw:-.78,pitch:.29,range:9.8,fov:47},
    {name:'谷地斜视',target:{lon:116.43211,lat:25.17095},yaw:1.33,pitch:.33,range:11.3,fov:44},
  ],
  evidence:[
    {id:'waste-rock-2024', title:'紫金山含铜废石综合处理技改工程环境影响报告公示', institution:'紫金矿业', date:'2024-11-20',
      summary:'发布项目环境影响报告和公众参与说明。可查原报告及公示材料。',
      url:'https://es.zijinmining.com/global/emission-news-detail-121574.htm'},
    {id:'water-disclosure-2010', title:'紫金山铜矿废水池泄漏环境事件进展公告', institution:'紫金矿业', date:'2010-07-19',
      summary:'公告记录了调查组对 2010 年 7 月紫金山铜矿历史环境事件的调查结论。',
      url:'https://www.zijinmining.com/Portals/1/LTN20100719005-E.pdf#page=1'},
  ],
}]

const namedRegions:Record<string,GeoPoint>={
  '三亚·海南':{lon:109.5,lat:18.25}, '海南':{lon:110,lat:19.15}, '中国':{lon:104,lat:35},
  '印尼':{lon:117,lat:-2}, '印度尼西亚':{lon:117,lat:-2},
  '澳大利亚':{lon:133,lat:-25}, '美国':{lon:-101,lat:39}, '加拿大':{lon:-104,lat:58},
  '巴西':{lon:-52,lat:-12}, '南非':{lon:25,lat:-29}, '俄罗斯':{lon:99,lat:61},
  '欧盟':{lon:13,lat:50}, '欧洲':{lon:19,lat:51},
}
export function regionPosition(label:string){return namedRegions[label]}
export function atlasPoint(point:GeoPoint){
  return {x:(point.lon+180)*3.6,y:(85-point.lat)*3.6}
}
