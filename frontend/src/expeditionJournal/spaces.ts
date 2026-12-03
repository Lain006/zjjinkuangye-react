export const journalSpaces = [
  { id: 'library', numeral: 'I', title: '图鉴收藏室', english: 'The Library', caption: '矿物图鉴与蜡印',
    destination: { title: '进入文献收藏室', href: '/documents' } },
  { id: 'map', numeral: 'II', title: '全球勘探图', english: 'The Survey Atlas', caption: '地球与实地测绘',
    destination: { title: '展开风险地图', href: '/map' } },
  { id: 'veins', numeral: 'III', title: '证据矿脉图', english: 'The Evidence Veins', caption: '矿脉与岩层剖面',
    destination: { title: '查阅证据矿脉剖面', href: '/analytics' } },
  { id: 'evidence', numeral: 'IV', title: '证据研究室', english: 'The Evidence Chamber', caption: '研究手稿与鉴定镜',
    destination: { title: '进入证据研究室', href: '/research' } },
  { id: 'archive', numeral: 'V', title: '档案编目室', english: 'The Registry', caption: '编目柜与索引',
    destination: { title: '进入档案编目室', href: '/registry' } },
] as const

export type JournalSpaceId = typeof journalSpaces[number]['id']

export function journalObjectIndex(query: URLSearchParams) {
  const id = query.get('object') ?? query.get('space')
  const current = id === 'mining' ? 'map' : id === 'instruments' ? 'veins' : id
  return journalSpaces.findIndex(space => space.id === current)
}
