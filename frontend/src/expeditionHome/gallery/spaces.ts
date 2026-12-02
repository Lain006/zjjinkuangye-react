import exhibitUrl from '../../../reference/expedition-home/exhibits/beneath-the-surface.html?url&no-inline'
import library from './plates/library.webp'
import map from './plates/map.webp'
import instruments from './plates/instruments.webp'
import evidence from './plates/evidence.webp'
import archive from './plates/archive.webp'
import mining from './plates/mining.webp'

interface ResearchSpace {
  id: string
  title: string
  english: string
  plate: string
  pixelSize: [number, number]
  specimen: string
  description: string
  links: { title: string; href: string }[]
  planned: string[]
}

export const spaces: ResearchSpace[] = [
  {
    id: 'library', title: '图鉴收藏室', english: 'The Library', plate: library, pixelSize: [534, 386],
    specimen: '矿物图鉴 · 对开本',
    description: '从七册专题图鉴抽取一册，沿文献目录查到原文与出处。',
    links: [
      { title: '进入文献收藏室', href: '/documents?mode=explore' },
      { title: '检索馆藏文献', href: '/documents?mode=research' },
    ],
    planned: ['智能检索专项'],
  }, {
    id: 'map', title: '全球勘探图', english: 'The Survey Atlas', plate: map, pixelSize: [522, 362],
    specimen: '设色舆图 · 折页',
    description: '在全球总图上查阅地区证据，进入五处实地地景，观察矿区地表与测绘记录。',
    links: [{ title: '展开风险地图', href: '/map' }], planned: ['出海向导'],
  }, {
    id: 'instruments', title: '测绘仪器台', english: 'The Instrument Table', plate: instruments, pixelSize: [290, 500],
    specimen: '黄铜经纬仪 · 三脚架',
    description: '从主题矿脉、地层年轮与浮雕地球仪读出已发布文献的主题、时间和地区分布。',
    links: [{ title: '查看数据分析', href: '/analytics' }], planned: ['关键词分析', '风险评分', '风险大屏'],
  }, {
    id: 'evidence', title: '证据研究室', english: 'The Evidence Study', plate: evidence, pixelSize: [488, 452],
    specimen: '矿物晶簇 · 鉴定镜',
    description: '这里将按文献出处核对知识图谱中的关联，并记录合规问题的查证路径。',
    links: [], planned: ['知识图谱', '合规智能体'],
  }, {
    id: 'archive', title: '档案编目室', english: 'The Registry', plate: archive, pixelSize: [386, 466],
    specimen: '木质卡柜 · 编目签',
    description: '登录维护台账，核验采集材料、编辑草稿并回看发布和归档记录。',
    links: [{ title: '打开后台管理', href: '/admin' }], planned: ['AI 录入专项', '报告中心'],
  }, {
    id: 'mining', title: '矿业探索', english: 'Beneath the Surface', plate: mining, pixelSize: [556, 494],
    specimen: '地层剖面 · 采场模型',
    description: '在《地表之下》教学展厅操作采掘、装载、运输与破碎，沿工序领取矿石标本。',
    links: [{ title: '进入采矿交互展厅', href: exhibitUrl + (exhibitUrl.includes('?') ? '&' : '?') + 'lang=zh' }], planned: ['项目介绍'],
  },
]
