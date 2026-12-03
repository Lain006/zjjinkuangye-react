import type { ResearchIndex } from '../../../backend/src/research'
import { topicOptions } from '../../../backend/src/topics'
import { buildTermIndex, findTerms, normalizeTerm } from '../evidenceChamber/termIndex'

interface ResearchQuery {
  mode: 'keyword' | 'topic' | 'text' | 'all'
  value: string
  label: string
  scope: URLSearchParams
  aliasSource?: string
}

export function resolveResearchQuery(index: ResearchIndex | null, input: string): ResearchQuery {
  const text = input.trim()
  const normalized = normalizeTerm(text)
  if (!normalized) return { mode: 'all', value: '', label: '全部馆藏', scope: new URLSearchParams() }
  const topic = topicOptions.find(name => normalizeTerm(name) === normalized)
  if (topic) return { mode: 'topic', value: topic, label: '馆藏主题', scope: new URLSearchParams({ topic }) }

  if (index) {
    const matches = findTerms(buildTermIndex(index), text)
    const match = matches.find(entry => entry.kind === 'exact')
      ?? matches.find(entry => entry.alias?.name && normalizeTerm(entry.alias.name) === normalized)
    if (match) {
      return { mode: 'keyword', value: match.term, label: match.alias ? '已核别名' : '精确编目词', aliasSource: match.alias?.source,
        scope: new URLSearchParams({ keyword: match.term }) }
    }
  }
  return { mode: 'text', value: text, label: '馆藏全文', scope: new URLSearchParams({ q: text }) }
}

export function readingHref(scope: URLSearchParams, documentId?: string, term?: string) {
  const params = new URLSearchParams(scope)
  params.set('catalog', '1')
  if (documentId) params.set('record', documentId)
  const back = new URLSearchParams()
  const keyword = term || scope.get('keyword')
  if (keyword) back.set('term', keyword)
  else {
    back.set('view', 'terms')
    const phrase = scope.get('q')
    const topic = scope.get('topic')
    if (phrase) back.set('q', phrase)
    if (topic) back.set('indexTopic', topic)
  }
  params.set('researchReturn', '/research?' + back.toString())
  return '/documents?' + params.toString()
}

export function researchEvidence(index: ResearchIndex | null, documentId: string, term?: string) {
  const edges = index?.documents.find(doc => doc.id === documentId)?.keywords ?? []
  return term ? edges.filter(edge => edge.term === term) : edges
}
