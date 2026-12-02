export type RiskTally={
  total:number;tagged:number;high:number;medium:number;low:number;unassessed:number
  mapIndex:number|null;courseScore:number|null
}

export type AtlasRisk={model:string;overall:RiskTally;regions:(RiskTally&{label:string})[]}

export type RiskRecord={
  legacyId:number;sourceRevision:string;originalRegion:string;originalCountry:string
  originalSourceUrl:string;originalPublishDate:string|null
  level:'高'|'中'|'低';rationale:string;legal:number;financial:number;operational:number;reputation:number;score:number
}

export function riskBand(index:number|null|undefined){
  if(index==null)return 'unassessed'
  if(index>=80)return 'high'
  if(index>=60)return 'higher'
  if(index>=40)return 'medium'
  if(index>=20)return 'lower'
  return 'lowest'
}
