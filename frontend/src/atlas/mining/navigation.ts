import { withQuery } from '../../api'
import { filterKeys, readFilters } from '../../filters'

export function atlasReturn(query: URLSearchParams) {
  const target = query.get('mapReturn')
  return target && (target === '/map' || target.startsWith('/map?')) ? target : null
}

export function mapForLibrary(query: URLSearchParams) {
  const back = atlasReturn(query)
  const params = new URLSearchParams(back?.split('?')[1])
  const filters = readFilters(query)
  if (readFilters(params).toString() !== filters.toString()) {
    params.delete('page')
    params.delete('record')
  }
  params.delete('year')
  for (const key of filterKeys) params.delete(key)
  filters.forEach((value, key) => params.set(key, value))
  // An explicitly unfiltered claim must survive the site's default region.
  if (back && params.has('site') && !filters.has('region')) params.set('region', '')
  params.set('desk', '1')
  return withQuery('/map', params)
}
