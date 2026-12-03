import { withQuery } from './api'
import { monthBounds, readFilters } from './filters'

export function legacyAnalysisTarget(query: URLSearchParams) {
  const view = query.get('view')
  if (view !== 'time' && view !== 'regions') return null
  const filters = readFilters(query)
  if (view === 'regions') {
    filters.set('desk', '1')
    return withQuery('/map', filters)
  }

  // The published month links already contain the exact date range. Some
  // bookmarks also carry just a year or month; reconstruct their calendar bounds.
  const year = query.get('year') ?? ''
  const month = query.get('month') ?? ''
  const period = /^\d{1,2}$/.test(month) && /^[1-9]\d{3}$/.test(year)
    ? year + '-' + month.padStart(2, '0') : month || year
  const bounds = /^[1-9]\d{3}$/.test(period)
    ? { from: period + '-01-01', to: period + '-12-31' } : monthBounds(period)
  if (bounds) {
    const { from, to } = bounds
    const start = filters.get('dateFrom')
    const end = filters.get('dateTo')
    // Published bounds take precedence over a conflicting auxiliary bookmark.
    if ((!start || start <= to) && (!end || end >= from)) {
      filters.set('dateFrom', start && start > from ? start : from)
      filters.set('dateTo', end && end < to ? end : to)
    }
  }
  return withQuery('/documents', filters)
}
