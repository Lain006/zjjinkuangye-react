import { siteDossiers } from '../atlas/mining/siteDossiers'
import { referenceIntent } from './retrieval'

// Search aliases only. All displayed facts and source links come from the map's verified dossiers.
const names: Record<string, string[]> = {
  zijinshan: ['紫金山', '上杭', '福建'],
  julong: ['巨龙', '驱龙', '墨竹工卡', '西藏'],
  kamoa: ['卡莫阿', '卡库拉', '刚果', '刚果金', '刚果(金)', 'drc', 'congo', '卢阿拉巴'],
  buritica: ['布里蒂卡', '布里提卡', '哥伦比亚', '安蒂奥基亚'],
  krivelj: ['克里韦利', '克里维利', '波尔', '塞尔维亚'],
  'cukaru-peki': ['丘卡卢佩吉', '丘卡卢-佩吉', '佩基', '佩吉', '波尔', '塞尔维亚'],
  enterprise: ['诺顿', '西澳', '澳大利亚', '澳洲'],
  rosebel: ['罗斯贝尔', '苏里南'],
}
const domestic = new Set(['zijinshan', 'julong'])
const normalize = (value: string) => value.normalize('NFKC').toLowerCase()
const foreign = /海外|国外|境外|出海|国际/
const company = /紫金(?:矿业|集团)?/
const industry = /主业|业务|经营|干嘛|干什么|干啥|做什么|做啥|采什么|产什么|挖什么|开采|生产|产什么/
const projects = /矿|项目|矿山|业务版图|布局/
const warrantsRegion = /资料|材料|档案|矿|项目|在哪|哪儿|运营|生产|开采|权益|风险|介绍|情况/
const risk = /风险|违法|合规|事故|评级|处罚/

export function matchDossiers(question: string, prior?: string, scopedDocument = false) {
  const text = normalize(question)
  const entries = Object.entries(siteDossiers)
  const projectIds = entries.filter(([id, profile]) => {
    const aliases = [...names[id], ...profile.name.split(/[·（–\-\s]+/u).filter(word => word.length >= 4 &&
      !/^(?:copper|gold|mine|open|cut|royal|hill)$/i.test(word))]
    return aliases.some(alias => new RegExp(/^[a-z]+$/i.test(alias) ? '\\b'+alias+'\\b' : escape(alias), 'i').test(text))
  }).map(([id]) => id)
  const overview = company.test(text) && industry.test(text) && !foreign.test(text) && !risk.test(text) &&
    !/政策|关系|法规|债务|股价|税/.test(text)
  const portfolio = foreign.test(text) && projects.test(text) && (company.test(text) || !scopedDocument) && !risk.test(text)
  const domesticPortfolio = /国内|境内|中国/.test(text) && projects.test(text) && company.test(text) && !risk.test(text)
  const explicit = projectIds.length > 0 && (warrantsRegion.test(text) || text.length < 18)
  const priorId = !explicit && !scopedDocument && referenceIntent(question) && prior &&
    Object.hasOwn(siteDossiers,prior) ? prior : undefined
  const ids = explicit ? projectIds : priorId ? [priorId] : portfolio
    ? entries.map(([id]) => id).filter(id => !domestic.has(id))
    : domesticPortfolio ? [...domestic] : overview ? [...domestic, ...entries.map(([id])=>id).filter(id=>!domestic.has(id))] : []
  return { profiles: ids.map(id => ({id, ...siteDossiers[id]})), overview, portfolio,
    directoryOnly: overview || portfolio || domesticPortfolio, risk: risk.test(text) }
}

function escape(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
