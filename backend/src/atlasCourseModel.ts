export const courseWeights={legal:.30,financial:.25,operational:.25,reputation:.20}

const legalBoost:Record<string,number>={'法律法规':15,'国际规则':10,'政策文件':5}
const finance=['税收','外汇','关税','结算','资金','企业所得税','跨境结算','反洗钱']
const stage:Record<string,number>={
  '跨境结算':78,'供应链物流':72,'海外运营':65,'海外贸易':58,'数据合规':55,'投资设立':48,
  '海外采购':45,'总部布局':32,'供应链物流与矿产资源':72,'海外贸易与出口管制':62,
}
const reputationTerms=['ESG','环保','人权','制裁','反腐','碳','CBAM','社区','反洗钱','出口管制','供应链尽职',
  '透明度','反腐败','环境义务','可持续发展','绿色贸易','劳工权益','信息披露']

export type CourseInputs={
  riskLevel:'高'|'中'|'低'
  sourceType:string
  category:string
  keywords:string[]
  businessStage:string
  summary:string
  analysis:string
}

// Use the original editorial inputs. Changes to the current catalogue do not recompute an old judgment.
export function scoreCourseDocument(source:CourseInputs){
  const high=source.riskLevel==='高', medium=source.riskLevel==='中'
  const legal=Math.min(100,(high?90:medium?55:20)+(legalBoost[source.sourceType]??0))
  const hits=finance.filter(term=>source.category.includes(term)||source.keywords.some(word=>word.includes(term))).length
  const financial=hits>=3?85:hits===2?70:hits===1?50:high?40:medium?25:10
  const operational=Math.min(100,(stage[source.businessStage]??50)+(high?8:0))
  const text=[source.category,source.keywords.join(' '),source.summary,source.analysis].join(' ')
  const reputation=Math.min(100,10+reputationTerms.filter(term=>text.includes(term)).length*18+(high?10:0))
  const score=Math.round(legal*courseWeights.legal+financial*courseWeights.financial+
    operational*courseWeights.operational+reputation*courseWeights.reputation)
  return {legal,financial,operational,reputation,score}
}
