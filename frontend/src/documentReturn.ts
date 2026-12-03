const returnPaths = { registryReturn:'/registry', lensReturn:'/reference/evidence-lens/', mapReturn: '/map', veinReturn: '/analytics', researchReturn: '/research' } as const

export function documentReturnAddress(query: URLSearchParams, key: keyof typeof returnPaths) {
  const path = returnPaths[key]
  const target = query.get(key)
  if (!target || (target !== path && !target.startsWith(path + '?'))) return null
  const url = new URL(target, window.location.origin)
  if (url.pathname !== path || url.origin !== window.location.origin || url.hash) return null
  if (key === 'veinReturn' && ['time', 'regions'].includes(url.searchParams.get('view') ?? '')) return null
  return url.pathname + url.search
}
