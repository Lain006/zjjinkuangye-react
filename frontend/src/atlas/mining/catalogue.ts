import elevationTile from './assets/zijinshan-surface.png'
import osmTile from './assets/zijinshan-osm.png'
import provenance from './assets/surface-metadata.json'
import kriveljElevation from './assets/krivelj-surface.png'
import kriveljOsm from './assets/krivelj-osm.png'
import kriveljProvenance from './assets/krivelj-metadata.json'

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
},{
  id:'krivelj',label:'Veliki Krivelj 铜矿',region:'塞尔维亚',areaLabel:'塞尔维亚 · 波尔',
  point:{lon:22.1139,lat:44.1236},
  raster:kriveljElevation,geography:kriveljOsm,
  bounds:[22.045,44.085,22.149,44.160],
  sizeKm:[kriveljProvenance.horizontalKm,kriveljProvenance.verticalKm],
  minElevation:kriveljProvenance.heightMeters[0],
  quarryNote:'参考轮廓',
  viewpoints:[
    {name:'主测点',yaw:.36,pitch:.29,range:10.4,fov:44},
    {name:'西南侧视',yaw:-.93,pitch:.35,range:10.3,fov:47},
    {name:'东北斜视',yaw:1.43,pitch:.42,range:11.8,fov:46},
  ],
  evidence:[
    {id:'krivelj-water-eia',title:'Veliki Krivelj 浮选厂供水项目环评范围公告',institution:'塞尔维亚环境保护部',date:'2026-09-08',
      summary:'主管部门确定项目需要环境影响评价，并规定研究范围和内容，公告编号 002129344 2026。',
      url:'https://www.ekologija.gov.rs/oglasna-tabla/%D1%80%D0%B5%D1%88%D0%B5%D1%9A%D0%B5-%D0%BE-%D0%BF%D0%BE%D1%82%D1%80%D0%B5%D0%B1%D0%B8-%D0%BF%D1%80%D0%BE%D1%86%D0%B5%D0%BD%D0%B5-%D1%83%D1%82%D0%B8%D1%86%D0%B0%D1%98%D0%B0-zijin-copper-serbia/?pismo=lat'},
    {id:'rtb-2018-announcement',title:'完成对塞尔维亚 RTB Bor 的投资交割',institution:'紫金矿业',date:'2018-12-21',
      summary:'公司公告回顾 2018 年 12 月 18 日在塞尔维亚完成投资。此为公司业务关系证据。',
      url:'https://www.zijinmining.com/sustainable/esg-message-detail-118999.htm'},
  ],
}]

const namedRegions:Record<string,GeoPoint>={
  '三亚·海南':{lon:109.5,lat:18.25}, '海南':{lon:110,lat:19.15}, '中国':{lon:104,lat:35},
  '海南自贸港':{lon:110,lat:19.15},
  '印尼':{lon:117,lat:-2}, '印度尼西亚':{lon:117,lat:-2},
  '澳大利亚':{lon:133,lat:-25}, '美国':{lon:-101,lat:39}, '加拿大':{lon:-104,lat:58},
  '巴西':{lon:-52,lat:-12}, '南非':{lon:25,lat:-29}, '俄罗斯':{lon:99,lat:61},
}
export function regionPosition(label:string){return namedRegions[label]}
export function atlasPoint(point:GeoPoint){
  return {x:(point.lon+180)*3.6,y:(85-point.lat)*3.6}
}
