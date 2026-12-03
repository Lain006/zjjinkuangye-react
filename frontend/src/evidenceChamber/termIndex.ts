import { topicOptions, type Topic } from '../../../backend/src/topics'
import type { ResearchIndex, ResearchDocument } from './model'

// Lookup aids only. Each target retains its own original evidence edges.
const aliases = new Map([
  ['CBAM', { names: ['Carbon Border Adjustment Mechanism', '碳边境调节机制'], source: 'https://taxation-customs.ec.europa.eu/carbon-border-adjustment-mechanism_en' }],
  ['EITI', { names: ['Extractive Industries Transparency Initiative'], source: 'https://eiti.org/our-mission' }],
  ['UFLPA', { names: ['Uyghur Forced Labor Prevention Act'], source: 'https://www.help.cbp.gov/s/article/Article1842' }],
  ['FATF', { names: ['Financial Action Task Force'], source: 'https://www.fatf-gafi.org/en/the-fatf.html' }],
])

export function normalizeTerm(value: string) {
  return value.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase()
}

export function buildTermIndex(data: ResearchIndex) {
  const byTerm = new Map<string, ResearchDocument[]>()
  for (const doc of data.documents) {
    for (const term of new Set(doc.keywords.map(edge => edge.term))) {
      const docs = byTerm.get(term) ?? []
      docs.push(doc)
      byTerm.set(term, docs)
    }
  }
  const entries = data.keywords.map(({ term }) => {
    const documents = byTerm.get(term) ?? []
    const topics = topicOptions.flatMap(topic => {
      const count = documents.filter(doc => doc.topic === topic).length
      return count ? [{ topic, count }] : []
    })
    return { term, count: documents.length, documents, topics }
  })
  return entries
}

export function findTerms(entries: ReturnType<typeof buildTermIndex>, phrase: string, topic?: Topic) {
  const query = normalizeTerm(phrase)
  return entries.flatMap(entry => {
    const count = topic ? entry.topics.find(item => item.topic === topic)?.count ?? 0 : entry.count
    if (!count) return []
    const name = normalizeTerm(entry.term)
    const alias = aliases.get(entry.term)
    const matchedAlias = query && alias?.names.find(text => normalizeTerm(text).includes(query))
    const kind = !query ? 'browse' : name === query ? 'exact' : matchedAlias ? 'alias' : name.includes(query) ? 'partial' : null
    if (!kind) return []
    return [{ ...entry, scopeCount: count, kind, alias: kind === 'alias' && alias ? { name: matchedAlias, source: alias.source } : null }]
  }).sort((a, b) => b.scopeCount - a.scopeCount || a.term.localeCompare(b.term, 'zh-CN'))
}

export function commonDocuments(documents: ResearchDocument[], other: string) {
  return documents.filter(doc => doc.keywords.some(edge => edge.term === other))
}
