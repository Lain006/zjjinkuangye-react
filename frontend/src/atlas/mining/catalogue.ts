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
import julongSurface from './assets/julong-surface.png'
import julongOsm from './assets/julong-osm.png'
import julongMeta from './assets/julong-metadata.json'
import enterpriseSurface from './assets/enterprise-surface.png'
import enterpriseOsm from './assets/enterprise-osm.png'
import enterpriseMeta from './assets/enterprise-metadata.json'
import rosebelSurface from './assets/rosebel-surface.png'
import rosebelOsm from './assets/rosebel-osm.png'
import rosebelMeta from './assets/rosebel-metadata.json'

import type { AtlasSite, GeoPoint } from '../terrain/geographic/types'
export type { AtlasSite, AtlasView, GeoPoint } from '../terrain/geographic/types'

function surveyExtent(meta:AtlasSite['coverage'] & {
  bounds:readonly number[]; horizontalKm:number; verticalKm:number; heightMeters:readonly number[]
}):Pick<AtlasSite,'bounds'|'sizeKm'|'minElevation'|'coverage'> {
  const [west,south,east,north]=meta.bounds
  const {coverPixelCounts,roadWaysRead,quarryWayIds}=meta
  return {bounds:[west,south,east,north],sizeKm:[meta.horizontalKm,meta.verticalKm],
    minElevation:meta.heightMeters[0],coverage:{coverPixelCounts,roadWaysRead,quarryWayIds}}
}

export const sites:readonly AtlasSite[]=[{
  id:'zijinshan', ecology:'fujian', label:'紫金山金铜矿', region:'中国', countryCode:'CHN', areaLabel:'福建 · 上杭',
  point:{lon:116.41,lat:25.19},
  raster:elevationTile,
  geography:osmTile,
  ...surveyExtent(provenance),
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
  ...surveyExtent(kriveljProvenance),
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
  ...surveyExtent(pekiProvenance),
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
  ...surveyExtent(buriticaProvenance),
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
  ...surveyExtent(kamoaProvenance),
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
},{
  id:'julong', ecology:'alpine', label:'巨龙铜矿（驱龙矿床）', region:'中国', countryCode:'CHN', areaLabel:'西藏 · 墨竹工卡',
  point:{lon:91.6,lat:29.616667},
  raster:julongSurface, geography:julongOsm,
  ...surveyExtent(julongMeta),
  viewpoints:[
    {name:'主测点',yaw:0.7,pitch:0.31,range:10.6,fov:45},
    {name:'侧向踏勘',yaw:-0.71,pitch:.35,range:11.1,fov:46},
    {name:'反向回望',yaw:2.74,pitch:.41,range:11.5,fov:46},
  ],
  evidence:[
    {id:'julong-location',title:'驱龙矿床的地质特征与区位',institution:'Ore Geology Reviews',
      summary:'研究论文提供矿床代表点，矿床与采坑边界分别标注。',url:'https://www.sciencedirect.com/science/article/abs/pii/S0169136809000250'},
    {id:'julong-operation',title:'巨龙铜矿 · 项目披露',institution:'紫金矿业',
      summary:'企业披露项目区位、权益和业务范围。',url:'https://www.zijinmining.com/global/program-detail-71738.htm'},
  ],
},{
  id:'enterprise', ecology:'goldfields', label:'Enterprise 露天金矿', region:'澳大利亚', countryCode:'AUS', areaLabel:'西澳大利亚 · 奥拉班达',
  point:{lon:121.088414,lat:-30.372122},
  raster:enterpriseSurface, geography:enterpriseOsm,
  ...surveyExtent(enterpriseMeta), quarryNote:'公开图斑',
  viewpoints:[
    {name:'主测点',yaw:-0.61,pitch:0.36,range:9,fov:45},
    {name:'侧向踏勘',yaw:-2.02,pitch:.35,range:9.5,fov:46},
    {name:'反向回望',yaw:1.43,pitch:.41,range:9.9,fov:46},
  ],
  evidence:[
    {id:'enterprise-location',title:'Enterprise 矿区年度环境合规报告',institution:'西澳大利亚州环境主管部门',
      summary:'披露既有露天坑与地下作业，项目档案分别说明其运营状态。',url:'https://www.der.wa.gov.au/images/documents/our-work/licences-and-works-approvals/aacr/L8692/L8692%2001JAN24-31DEC25.pdf#page=5'},
    {id:'enterprise-operation',title:'诺顿金田 · 项目披露',institution:'紫金矿业',
      summary:'企业披露项目区位、权益和业务范围。',url:'https://www.zijinmining.com/global/program-detail-71742.htm'},
  ],
},{
  id:'rosebel', ecology:'guiana', label:'罗斯贝尔金矿（Royal Hill）', region:'苏里南', countryCode:'SUR', areaLabel:'布罗科蓬多 · Royal Hill',
  point:{lon:-55.23204,lat:5.08024},
  raster:rosebelSurface, geography:rosebelOsm,
  ...surveyExtent(rosebelMeta), quarryNote:'公开图斑',
  viewpoints:[
    {name:'主测点',yaw:1.04,pitch:0.35,range:9.3,fov:45},
    {name:'侧向踏勘',yaw:-0.37,pitch:.35,range:9.8,fov:46},
    {name:'反向回望',yaw:3.08,pitch:.41,range:10.2,fov:46},
  ],
  evidence:[
    {id:'rosebel-location',title:'Royal Hill 露天采场地表范围',institution:'OpenStreetMap 贡献者',
      summary:'实测点位于具名露天采场图斑内，其余生产区域沿用地理数据中的独立分类。',url:'https://www.openstreetmap.org/way/229643673'},
    {id:'rosebel-operation',title:'罗斯贝尔金矿 · 项目披露',institution:'紫金矿业',
      summary:'企业披露项目区位、权益和业务范围。',url:'https://www.zijinmining.com/global/program-detail-71791.htm'},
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
