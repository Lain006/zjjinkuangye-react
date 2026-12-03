import type { RegistryMeta } from '../admin/api'

export interface RegistryRecord {
  id: string
  title: string
  originalTitle?: string
  sourceName: string
  sourceUrl: string
  sourceType: string
  region: string
  topic: string
  publishDate: string | null
  summary: string
  excerpt: string
  evidenceLocator: string
  evidenceSourceUrl: string | null
  status: 'draft' | 'published' | 'archived'
  sourceState: 'original-unconfirmed' | 'verified-release' | 'located-excerpt'
  aiState: 'pending' | 'excerpt-only' | 'ineligible'
  keywords: string[]
  catalogue?: RegistryMeta
}
export interface Exercise {
  id: 'registry-a1-proof'
  state: 'ready' | 'archived'
  revision: number
  note: string
}
export interface Dossiers {
  records: RegistryRecord[]
  exercise: Exercise | null
}
export type ExerciseAction = 'archive' | 'restore' | 'edit'
const base = '/api/registry-a1'
const headers = { 'X-Registry-Preview': 'A1' }
export async function readDossiers(signal?: AbortSignal): Promise<Dossiers> {
  const response = await fetch(base + '/dossiers', { headers, signal, cache: 'no-store' })
  if (!response.ok) throw new Error('隔离资料库暂未接通。')
  const payload: Dossiers = await response.json()
  if (!Array.isArray(payload.records) || !payload.exercise) throw new Error('编目数据格式不完整。')
  return payload
}
export async function writeExercise(action: ExerciseAction, revision: number, note?: string): Promise<Exercise> {
  const response = await fetch(base + '/exercise', {
    method: 'POST', credentials: 'same-origin',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, revision, ...(action === 'edit' ? {note} : {}) }),
  })
  if (!response.ok) throw new Error(response.status === 409
    ? '试卷已在另一处更新。请重读试卷后再操作。'
    : '本次操作未确认，请重读试卷核对状态。')
  return response.json() as Promise<Exercise>
}
export const publicationLabel: Record<RegistryRecord['status'], string> = {
  draft: '未公开草稿', published: '已公开发布', archived: '已归档',
}
export const sourceLabel: Record<RegistryRecord['sourceState'], string> = {
  'original-unconfirmed': '原件待核', 'verified-release': '新闻稿已核', 'located-excerpt': '摘录有定位',
}
export const authorizationLabel: Record<RegistryRecord['aiState'], string> = {
  pending: '授权待确认 · 仅人工查阅', 'excerpt-only': '仅已核摘录可用', ineligible: '不具备外发资格',
}
export function sourceLink(value?: string | null) {
  try {
    const candidate = new URL(value ?? '')
    return candidate.protocol === 'https:' || candidate.protocol === 'http:' ? candidate.href : undefined
  } catch { return undefined }
}
