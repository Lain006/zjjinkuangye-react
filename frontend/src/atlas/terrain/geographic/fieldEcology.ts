export type EcologyKey = 'fujian' | 'miombo' | 'andes' | 'bor' | 'timok'
export type CoverInk = 'wood' | 'scrub' | 'grass' | 'crop' | 'built' | 'earth' | 'water' | 'marsh' | 'regrowth' | 'works'

interface Ecology {
  colors: Record<CoverInk, string>
  mist: number
  stamps: number
  stampWidth: number
}

export const fieldEcologies: Record<EcologyKey, Ecology> = {
  fujian: {
    colors: {wood:'#335d4d', scrub:'#64795e', grass:'#829078', crop:'#a69c77', built:'#90867a', earth:'#b56f50', water:'#588780', marsh:'#849d82', regrowth:'#779171', works:'#998475'},
    mist:.30, stamps:1580, stampWidth:.27,
  },
  miombo: {
    colors: {wood:'#889058', scrub:'#aba76c', grass:'#c8ba7e', crop:'#af9c66', built:'#a89a85', earth:'#be9872', water:'#79958a', marsh:'#9daa7f', regrowth:'#859275', works:'#a79683'},
    mist:.15, stamps:920, stampWidth:.29,
  },
  andes: {
    colors: {wood:'#294e4b', scrub:'#4d6860', grass:'#637c6a', crop:'#87886d', built:'#867e73', earth:'#928078', water:'#648882', marsh:'#719587', regrowth:'#739276', works:'#918a7d'},
    mist:.86, stamps:1920, stampWidth:.32,
  },
  bor: {
    colors: {wood:'#687059', scrub:'#8e9177', grass:'#aaa687', crop:'#bcac85', built:'#92938c', earth:'#b8997e', water:'#7a9693', marsh:'#9caa95', regrowth:'#889877', works:'#a79c8e'},
    mist:.15, stamps:760, stampWidth:.22,
  },
  timok: {
    colors: {wood:'#777957', scrub:'#939372', grass:'#afa682', crop:'#c9b98e', built:'#98938a', earth:'#b08c6e', water:'#79928d', marsh:'#98a58c', regrowth:'#889877', works:'#9a968e'},
    mist:.21, stamps:840, stampWidth:.21,
  },
}
