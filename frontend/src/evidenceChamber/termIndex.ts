import type { ResearchDocument } from '../../../backend/src/research'

export * from '../../../backend/src/termIndex'

export function coOccurrences(docs: ResearchDocument[], term: string) {
  const counts = new Map<string, number>()
  for (const doc of docs) {
    for (const other of new Set(doc.keywords.map(k => k.term))) {
      if (other !== term) counts.set(other, (counts.get(other) ?? 0) + 1)
    }
  }
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-CN'))
}
