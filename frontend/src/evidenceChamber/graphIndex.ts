import { topicOptions, type Topic } from '../../../backend/src/topics'
import type { ResearchDocument, ResearchIndex } from '../../../backend/src/research'
import { buildTermIndex, coOccurrences, commonDocuments } from './termIndex'

export type Entry = ReturnType<typeof buildTermIndex>[number]
export type Pair = { a: string; b: string }
export type Relation = Pair & { id: string; count: number }

export function makeResearchCatalogue(data: ResearchIndex) {
  const terms = buildTermIndex(data).filter(entry => entry.count > 0)
  const words = new Map(terms.map(entry => [entry.term, entry]))
  const topics = topicOptions.map(topic => {
    const documents = data.documents.filter(doc => doc.topic === topic)
    const entries = terms.filter(entry => entry.topics.some(item => item.topic === topic))
    const groups = [...new Set(documents.map(doc => doc.category))].sort((a, b) => a.localeCompare(b, 'zh-CN'))
    const leaders = [...entries].sort((a, b) =>
      (b.topics.find(item => item.topic === topic)?.count ?? 0)
      - (a.topics.find(item => item.topic === topic)?.count ?? 0)
      || a.term.localeCompare(b.term, 'zh-CN'),
    ).slice(0, 2).map(entry => entry.term)
    return { topic, documents, entries, groups, leaders }
  })
  return { terms, words, topics, documents: data.documents }
}

export type Catalogue = ReturnType<typeof makeResearchCatalogue>
export type Territory = Catalogue['topics'][number]

export function scopeTopic(value: string | null | undefined) {
  return topicOptions.find(topic => topic === value)
}

export function primaryTopic(entry: Entry) {
  return entry.topics.reduce<Entry['topics'][number] | undefined>(
    (primary, item) => !primary || item.count > primary.count ? item : primary, undefined,
  )?.topic
}

export function documentsIn(territory: Territory | undefined, group: string | undefined) {
  if (!territory) return []
  return group ? territory.documents.filter(doc => doc.category === group) : territory.documents
}

export function territoryEntries(territory: Territory, documents: ResearchDocument[]) {
  const ids = new Set(documents.map(doc => doc.id))
  return territory.entries
    .map(entry => ({ entry, count: entry.documents.filter(doc => ids.has(doc.id)).length }))
    .filter(({ count }) => count > 0)
    .sort((a, b) => b.count - a.count || a.entry.term.localeCompare(b.entry.term, 'zh-CN'))
}

export function neighbors(entry: Entry, words: Catalogue['words']) {
  return coOccurrences(entry.documents, entry.term)
    .filter(([term]) => words.has(term))
    .map(([term, count]) => ({ term, count }))
}

export function relationId(a: string, b: string) {
  return JSON.stringify(a < b ? [a, b] : [b, a])
}

export function visibleRelations(documents: ResearchDocument[], terms: string[]) {
  const visible = new Set(terms)
  const pairs = new Map<string, Relation>()
  for (const doc of documents) {
    const inDocument = [...new Set(doc.keywords.map(edge => edge.term))].filter(term => visible.has(term)).sort()
    for (const [index, a] of inDocument.entries()) {
      for (const b of inDocument.slice(index + 1)) {
        const id = relationId(a, b)
        const relation = pairs.get(id)
        if (relation) relation.count += 1
        else pairs.set(id, { id, a, b, count: 1 })
      }
    }
  }
  return [...pairs.values()].sort((a, b) => b.count - a.count || a.id.localeCompare(b.id, 'zh-CN'))
}

export function evidenceFor(documents: ResearchDocument[], pair: Pair) {
  return pair.a === pair.b ? [] : commonDocuments(commonDocuments(documents, pair.a), pair.b)
}

export type ResearchScope = { topic?: Topic; term?: string; group?: string }

export function readTrail(value: string | null, catalogue: Catalogue): ResearchScope[] {
  if (!value || value.length > 2000) return []
  try {
    const history: unknown = JSON.parse(value)
    if (!Array.isArray(history)) return []
    return history.slice(-8).flatMap((item: unknown) => {
      if (!Array.isArray(item)) return []
      const [topicValue, termValue, groupValue]: unknown[] = item
      const topic = typeof topicValue === 'string' ? scopeTopic(topicValue) : undefined
      const term = typeof termValue === 'string' && catalogue.words.has(termValue) ? termValue : undefined
      const groups = catalogue.topics.find(territory => territory.topic === topic)?.groups ?? []
      const group = typeof groupValue === 'string' && groups.includes(groupValue) ? groupValue : undefined
      return [{ topic, term, group }]
    })
  } catch {
    return []
  }
}

export function writeTrail(trail: ResearchScope[]) {
  const entries = trail.slice(-8).map(({ topic, term, group }) => [topic ?? '', term ?? '', group ?? ''])
  return entries.length ? JSON.stringify(entries) : null
}
