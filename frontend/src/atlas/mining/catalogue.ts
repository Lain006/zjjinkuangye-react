import { mapRegionLabel } from '../../../../backend/src/geography'
export { mapRegionLabel } from '../../../../backend/src/geography'
import kamoaElevation from './assets/kamoa-surface.png'
import kamoaOsm from './assets/kamoa-osm.png'
import kamoaProvenance from './assets/kamoa-metadata.json'
import buriticaElevation from './assets/buritica-surface.png'
import buriticaOsm from './assets/buritica-osm.png'
import buriticaProvenance from './assets/buritica-metadata.json'
import pekiElevation from './assets/cukaru-peki-surface.png'
import pekiOsm from './assets/cukaru-peki-osm.png'
import pekiProvenance from './assets/cukaru-peki-metadata.json'
import elevationTile from './assets/zijinshan-surface.png'
import osmTile from './assets/zijinshan-osm.png'
import provenance from './assets/surface-metadata.json'
import kriveljElevation from './assets/krivelj-surface.png'
import kriveljOsm from './assets/krivelj-osm.png'
import kriveljProvenance from './assets/krivelj-metadata.json'

import type { AtlasSite, GeoPoint } from '../terrain/geographic/types'
export type { AtlasSite, AtlasView, GeoPoint } from '../terrain/geographic/types'

export const sites:readonly AtlasSite[]=[{
  id:'zijinshan', ecology:'fujian', label:'紫金山金铜矿', region:'中国', countryCode:'CHN', areaLabel:'福建 · 上杭',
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
  id:'krivelj', ecology:'bor',label:'Veliki Krivelj 铜矿',region:'塞尔维亚',countryCode:'SRB',areaLabel:'塞尔维亚 · 波尔',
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
},{
  id:'cukaru-peki', ecology:'timok', label:'Čukaru Peki 铜金矿', region:'塞尔维亚', countryCode:'SRB', areaLabel:'塞尔维亚 · 波尔南部高地',
  point:{lon:22.13177,lat:44.02154},
  raster:pekiElevation, geography:pekiOsm,
  bounds:[22.076,44.001,22.187,44.078],
  sizeKm:[pekiProvenance.horizontalKm,pekiProvenance.verticalKm],
  minElevation:pekiProvenance.heightMeters[0],
  pigmentScale:[1.06,1.04,.88],
  viewpoints:[
    {name:'高地南缘',yaw:.13,pitch:.23,range:10.8,fov:46},
    {name:'耕地与林缘',target:{lon:22.146,lat:44.032},yaw:1.83,pitch:.4,range:11.6,fov:46},
    {name:'北坡回望',target:{lon:22.128,lat:44.039},yaw:-2.43,pitch:.31,range:10.6,fov:45},
  ],
  evidence:[
    {id:'peki-location',title:'Timok 项目技术报告 · 矿床代表点',institution:'EMX Royalty / SEC EDGAR',date:'2021-07-21',
      summary:'第 4.1 节给出 WGS84 UTM 34N 代表点 590706 E、4874888 N。地景展示矿区地表，地下矿体与矿权边界未绘制。',
      url:'https://www.sec.gov/Archives/edgar/data/1285786/000106299321006864/exhibit99-1.htm'},
    {id:'peki-operation',title:'Čukaru Peki 铜金矿 · 项目披露',institution:'紫金矿业',
      summary:'公司披露项目位于塞尔维亚波尔，采用地下开采。该披露独立于课程馆藏。',
      url:'https://www.zijinmining.com/global/program-detail-71735.htm'},
  ],
},{
  id:'buritica', ecology:'andes', label:'Buriticá 金矿', region:'哥伦比亚', countryCode:'COL', areaLabel:'哥伦比亚 · 安蒂奥基亚',
  point:{lon:-75.88851,lat:6.70761},
  raster:buriticaElevation, geography:buriticaOsm,
  bounds:[-75.938,6.663,-75.847,6.763],
  sizeKm:[buriticaProvenance.horizontalKm,buriticaProvenance.verticalKm],
  minElevation:buriticaProvenance.heightMeters[0],
  pigmentScale:[.89,1.08,.99],
  viewpoints:[
    {name:'安第斯峡谷',yaw:1.20,pitch:.30,range:12.7,fov:48},
    {name:'东缘侧望',target:{lon:-75.877,lat:6.711},yaw:.93,pitch:.49,range:10.8,fov:44},
    {name:'山脊回望',target:{lon:-75.892,lat:6.724},yaw:-1.25,pitch:.43,range:11.5,fov:46},
  ],
  evidence:[
    {id:'buritica-location',title:'Buriticá 项目技术报告 · 区位与进场道路',institution:'Continental Gold',date:'2019-03-18',
      summary:'第 4 章给出 UTM 18N 项目代表点 401800 E、741515 N，并说明矿区位于 Buriticá 镇南方。地景呈现安第斯峡谷与坡面。',
      url:'https://www.continentalgold.com/wp-content/uploads/2019/03/2019_03_18_CGI_NI43101_SM.pdf#page=42'},
    {id:'buritica-operation',title:'Buriticá 金矿 · 项目披露',institution:'紫金矿业',
      summary:'企业公开材料列明安蒂奥基亚在产地下金矿、项目权益及运营情况。',
      url:'https://www.zijinmining.com/global/program-detail-71741.htm'},
  ],
},{
  id:'kamoa', ecology:'miombo', label:'Kamoa–Kakula 铜矿', region:'刚果（金）', countryCode:'COD', areaLabel:'刚果（金） · 卢阿拉巴台地',
  point:{lon:25.25,lat:-10.76666667},
  raster:kamoaElevation, geography:kamoaOsm,
  bounds:[25.151,-10.89,25.32,-10.725],
  sizeKm:[kamoaProvenance.horizontalKm,kamoaProvenance.verticalKm],
  minElevation:kamoaProvenance.heightMeters[0],
  pigmentScale:[1.13,1.01,.86],
  viewpoints:[
    {name:'林草相间的台地',yaw:-.28,pitch:.18,range:9.1,fov:45},
    {name:'南部地表',target:{lon:25.218,lat:-10.841},yaw:2.12,pitch:.34,range:10.4,fov:48},
    {name:'高地与浅谷',target:{lon:25.276,lat:-10.8},yaw:.93,pitch:.38,range:11.3,fov:46},
  ],
  evidence:[
    {id:'kamoa-location',title:'Kamoa–Kakula 2023 综合开发计划 · 项目区位',institution:'Ivanhoe Mines',date:'2023-03-06',
      summary:'第 4 章以南纬 10°46′、东经 25°15′作整个项目代表落点。南部观察点用于地形取景。',
      url:'https://www.ivanhoemines.com/wp-content/uploads/22005kkidp23_230316rev1.pdf'},
    {id:'kamoa-operation',title:'Kamoa–Kakula 铜矿 · 项目披露',institution:'紫金矿业',
      summary:'披露项目位于卢阿拉巴、处于在产及扩建阶段，采用地下开采和浮选。',
      url:'https://www.zijinmining.com/global/program-detail-71734.htm'},
  ],
}]

const namedRegions:Record<string,GeoPoint>={
  '三亚·海南':{lon:109.5,lat:18.25}, '海南':{lon:110,lat:19.15}, '中国':{lon:104,lat:35},
  '海南自贸港':{lon:110,lat:19.15},
  '欧洲':{lon:15,lat:50}, '北美':{lon:-105,lat:46}, '东南亚':{lon:106,lat:10},
  '中国台湾':{lon:120.95,lat:23.7},
  '印尼':{lon:117,lat:-2}, '印度尼西亚':{lon:117,lat:-2},
  '澳大利亚':{lon:133,lat:-25}, '美国':{lon:-101,lat:39}, '加拿大':{lon:-104,lat:58},
  '巴西':{lon:-52,lat:-12}, '南非':{lon:25,lat:-29}, '俄罗斯':{lon:99,lat:61},
}
export function regionPosition(label:string){return namedRegions[mapRegionLabel(label)]}
export function atlasPoint(point:GeoPoint){
  return {x:(point.lon+180)*3.6,y:(85-point.lat)*3.6}
}
