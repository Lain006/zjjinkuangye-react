import { useEffect, useState } from 'react'

export interface ComplianceDocument {
  id: string
  title: string
  sourceName: string
  sourceUrl: string
  sourceType: string
  region: string
  category: string
  topic: string
  evidenceLocator: string
  evidenceSourceUrl: string | null
  publishDate: string | null
  collectedAt: string
  summary: string
  excerpt: string
  analysis: string
  status: string
  legacyId: string | null
}

export interface Tally {
  label: string
  count: number
}

export interface DocumentList {
  items: ComplianceDocument[]
  total: number
  page: number
  pageSize: number
  facets: {
    regions: Tally[]
    categories: Tally[]
    topics: Tally[]
    sourceTypes: Tally[]
  }
}

export interface Analytics {
  total: number
  latestCollectedAt: string | null
  months: Tally[]
  businessStages?: Tally[]
  topicYears: { topic: string; first: number; last: number }[]
  regions: Tally[]
  categories: Tally[]
  topics: Tally[]
}

type ApiState<T> =
  | { status: 'loading' }
  | { status: 'ready'; data: T }
  | { status: 'error'; message: string; code?: number }

class ApiError extends Error {
  constructor(public readonly status: number) {
    const messages: Record<number, string> = {
      400: '当前查询条件无效。请调整关键词、日期或清除筛选。',
      404: '未找到这份已发布文献。',
    }
    super(messages[status] ?? '服务暂时无法返回数据。')
  }
}

const apiBase = import.meta.env.DEV ? (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '') : ''

const publicationEvents = typeof BroadcastChannel === 'function' ? new BroadcastChannel('zijin-publication') : null
const publicationKey = 'zijin-publication-change'

export function publicationEdition() {
  try { return localStorage.getItem(publicationKey) ?? '' } catch { return '' }
}

export function notifyPublishedChange() {
  try { localStorage.setItem(publicationKey, crypto.randomUUID()) } catch { /* Other tabs can still receive the broadcast. */ }
  publicationEvents?.postMessage('documents-changed')
  window.dispatchEvent(new Event(publicationKey))
}

export function watchPublication(reload: () => void) {
  const broadcast = (event: MessageEvent) => { if (event.data === 'documents-changed') reload() }
  const stored = (event: StorageEvent) => { if (event.key === publicationKey) reload() }
  const restored = (event: PageTransitionEvent) => { if (event.persisted) reload() }
  publicationEvents?.addEventListener('message', broadcast)
  if (!publicationEvents) window.addEventListener('storage', stored)
  window.addEventListener(publicationKey, reload)
  window.addEventListener('pageshow', restored)
  return () => {
    publicationEvents?.removeEventListener('message', broadcast)
    window.removeEventListener('storage', stored)
    window.removeEventListener(publicationKey, reload)
    window.removeEventListener('pageshow', restored)
  }
}

export function useApi<T>(path: string): ApiState<T> & { retry: () => void } {
  const [attempt, setAttempt] = useState(0)
  const [response, setResponse] = useState<{ key: string; state: ApiState<T> }>()
  const key = JSON.stringify([path, attempt])
  useEffect(() => watchPublication(() => setAttempt(value => value + 1)), [])

  useEffect(() => {
    const controller = new AbortController()

    async function load() {
      try {
        const result = await fetch(`${apiBase}/api/v1${path}`, {
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        })
        if (!result.ok) throw new ApiError(result.status)
        const data: T = await result.json()
        if (!controller.signal.aborted) setResponse({ key, state: { status: 'ready', data } })
      } catch (error) {
        if (controller.signal.aborted) return
        const state: ApiState<T> = error instanceof ApiError
          ? { status: 'error', message: error.message, code: error.status }
          : { status: 'error', message: '无法连接数据服务，请检查网络后重试。' }
        setResponse({ key, state })
      }
    }

    void load()
    return () => controller.abort()
  }, [key, path])

  const state = response?.key === key ? response.state : { status: 'loading' as const }
  return { ...state, retry: () => setAttempt((value) => value + 1) }
}

export function withQuery(path: string, query: URLSearchParams) {
  const params = query.toString()
  return params ? `${path}?${params}` : path
}

export function displayDate(value: string | null | undefined) {
  return value?.slice(0, 10) || '未记录'
}

export function publicSource(url: string) {
  try {
    const parsed = new URL(url)
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.href
  } catch {
    // Older records can omit or contain an incomplete source address.
  }
  return null
}
