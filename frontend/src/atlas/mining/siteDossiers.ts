interface ProjectProfile {
  name: string
  location: string
  operator: string
  minerals: string
  method: string
  status: string
  projectUrl: string
  supporting?: { title: string; url: string }[]
}

// Percentages use the same reporting period and group-attributable basis across sites.
export const ownershipReport = 'https://www.zijinmining.com/investor/2026yeji.htm'

export const siteDossiers: Readonly<Record<string, ProjectProfile>> = {
  zijinshan: {
    name: '紫金山金铜矿',
    location: '中国 · 福建省龙岩市上杭县',
    operator: '紫金矿业自行运营，集团权益 100%。',
    minerals: '铜、金',
    method: '露天及地下开采',
    status: '在产',
    projectUrl: 'https://www.zijinmining.com/global/program-detail-71740.htm',
  },
  kamoa: {
    name: 'Kamoa–Kakula Copper Mine',
    location: '刚果民主共和国 · 卢阿拉巴省',
    operator: 'Kamoa Copper 合营项目。紫金集团权益 44.19%，包含经 Kamoa Holding 和艾芬豪矿业间接持有的份额。',
    minerals: '铜',
    method: '地下开采',
    status: '在产。2026 年三季度卡库拉西部已供矿，矿区继续排水及恢复作业。',
    projectUrl: 'https://www.zijinmining.com/global/program-detail-71734.htm',
    supporting: [{
      title: '艾芬豪矿业 · 2026 年三季度运营报告',
      url: 'https://www.ivanhoemines.com/news-stories/news-release/ivanhoe-mines-issues-2026-third-quarter-financial-results-overview-of-operations-and-exploration-activities/',
    }],
  },
  buritica: {
    name: 'Buriticá Gold Mine',
    location: '哥伦比亚 · 安蒂奥基亚省布里蒂卡市',
    operator: '大陆黄金运营。紫金矿业经紫金黄金国际持有，集团半年报列示权益 58.97%。',
    minerals: '金，伴产银、铜',
    method: '地下开采',
    status: '在产，推进扩建',
    projectUrl: 'https://www.zijinmining.com/global/program-detail-71741.htm',
  },
  krivelj: {
    name: 'Veliki Krivelj（Bor Copper Mine）',
    location: '塞尔维亚 · 波尔市克里韦利',
    operator: '属 Serbia Zijin Copper 的波尔铜矿业务，紫金集团持运营公司 63% 权益。',
    minerals: '铜',
    method: '露天开采',
    status: '在产',
    projectUrl: 'https://www.zijinmining.com/global/program-detail-71737.htm',
    supporting: [{
      title: '塞尔维亚矿业与能源部 · 露天矿废物管理许可（2026-11-17）',
      url: 'https://www.mre.gov.rs/tekst/sr/18427/17112026-serbia-zijin-copper-bor-resenje-kojim-se-izdaje-dozvola-za-upravljanje-rudarskim-otpadom-povrsinski-kop-veliki-krivelj.php',
    }],
  },
  'cukaru-peki': {
    name: 'Čukaru Peki Copper-Gold Mine',
    location: '塞尔维亚 · 波尔市南部',
    operator: '由 Serbia Zijin Mining 运营，紫金集团权益 100%。',
    minerals: '铜、金',
    method: '地下开采',
    status: '上部矿带在产，下部矿带一期在建',
    projectUrl: 'https://www.zijinmining.com/global/program-detail-71735.htm',
  },
  julong: {
    name: '西藏巨龙铜矿 · 驱龙矿区',
    location: '中国 · 西藏自治区拉萨市墨竹工卡县',
    operator: '西藏巨龙铜业运营。紫金集团合计权益 58.16%，含经藏格矿业间接持有的份额。',
    minerals: '铜，伴产钼、银',
    method: '露天开采',
    status: '在产，二期于 2026 年 1 月投产',
    projectUrl: 'https://www.zijinmining.com/global/program-detail-71738.htm',
  },
  rosebel: {
    name: 'Rosebel Gold Mine · Royal Hill',
    location: '苏里南 · 布罗科蓬多区',
    operator: 'Rosebel Gold Mines N.V. 运营，紫金黄金国际持项目公司 95%，折合紫金集团权益 80.75%。',
    minerals: '金',
    method: '露天开采',
    status: '罗斯贝尔在产，运营方于 2026 年 1 月披露 Royal Hill 复产安排。',
    projectUrl: 'https://www.zijinmining.com/global/program-detail-71791.htm',
    supporting: [{
      title: '罗斯贝尔运营方 · Royal Hill 复产公告',
      url: 'https://www.rosebelgoldmines.sr/government-rosebel-special-meeting-concludes-successfully-royal-hill-resumes-normal-operation/',
    }],
  },
  enterprise: {
    name: 'Enterprise Gold Mine · Enterprise Open Cut',
    location: '澳大利亚 · 西澳州奥拉班达',
    operator: '矿权登记于诺顿金田子公司 Paddington Gold。紫金集团经紫金黄金国际持诺顿金田 85% 权益。',
    minerals: '金',
    method: '历史露天开采，后转地下开采',
    status: '2025 年地下矿有产量。原计划于 2026 年 5 月左右停止地下作业，实际停采日期待核实。',
    projectUrl: 'https://www.zijinmining.com/global/program-detail-71742.htm',
    supporting: [{
      title: '诺顿金田 · Enterprise 露天矿采矿方案 §1.4',
      url: 'https://nortongoldfields.com.au/wp-content/uploads/2018/02/Enterprise-Mining-Proposal.pdf#page=14',
    }, {
      title: '西澳州监管档案 · 2024–2025 年度环境报告 §2',
      url: 'https://www.der.wa.gov.au/images/documents/our-work/licences-and-works-approvals/aacr/L8692/L8692%2001JAN24-31DEC25.pdf#page=5',
    }],
  },
}
