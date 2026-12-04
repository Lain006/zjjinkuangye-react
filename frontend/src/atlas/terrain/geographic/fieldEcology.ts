export type EcologyKey = 'fujian' | 'miombo' | 'andes' | 'bor' | 'timok'
export type CoverInk = 'wood' | 'scrub' | 'grass' | 'crop' | 'built' | 'earth' | 'water' | 'marsh' | 'regrowth' | 'works'

interface Ecology {
  colors: Record<CoverInk, string>
  mist: number
  stands: number
  treeHeight: number
}

export const fieldEcologies: Record<EcologyKey, Ecology> = {
  fujian: {
    colors: {wood:'#608351', scrub:'#829669', grass:'#9baa72', crop:'#bab076', built:'#90867a', earth:'#ce8c65', water:'#639e9c', marsh:'#849d82', regrowth:'#8ca46e', works:'#998475'},
    mist:.23, stands:1580, treeHeight:.27,
  },
  miombo: {
    colors: {wood:'#929952', scrub:'#b3ae64', grass:'#d3c274', crop:'#af9c66', built:'#a89a85', earth:'#c89e69', water:'#79958a', marsh:'#adbf8b', regrowth:'#859275', works:'#a79683'},
    mist:.15, stands:920, treeHeight:.29,
  },
  andes: {
    colors: {wood:'#42795c', scrub:'#659575', grass:'#79a076', crop:'#87886d', built:'#867e73', earth:'#aa9178', water:'#6caaa0', marsh:'#719587', regrowth:'#739276', works:'#918a7d'},
    mist:.46, stands:1920, treeHeight:.32,
  },
  bor: {
    colors: {wood:'#81895c', scrub:'#a1a77e', grass:'#b9b983', crop:'#c7b37d', built:'#92938c', earth:'#ceaa7f', water:'#7aa5a2', marsh:'#9caa95', regrowth:'#889877', works:'#a79c8e'},
    mist:.15, stands:760, treeHeight:.22,
  },
  timok: {
    colors: {wood:'#88945a', scrub:'#9da571', grass:'#b4b37a', crop:'#d1bc7f', built:'#98938a', earth:'#c99970', water:'#79928d', marsh:'#98a58c', regrowth:'#889877', works:'#9a968e'},
    mist:.21, stands:840, treeHeight:.21,
  },
}
