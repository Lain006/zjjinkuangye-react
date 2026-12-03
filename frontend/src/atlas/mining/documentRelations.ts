import { mapRegionLabel, regionPosition } from './catalogue'

export type RegionTopic = { region: string; topic: string; count: number }
export type DocumentRelation = {
  id: string
  from: string
  to: string
  themes: { topic: string; fromCount: number; toCount: number }[]
  count: number
}

export function documentRelations(rows: readonly RegionTopic[]) {
  const byRegion = new Map<string, Map<string, number>>()
  for (const row of rows) {
    const region = mapRegionLabel(row.region)
    const { topic, count } = row
    if (!regionPosition(region)) continue
    const themes = byRegion.get(region) ?? new Map<string, number>()
    themes.set(topic, (themes.get(topic) ?? 0) + count)
    byRegion.set(region, themes)
  }
  const regions = [...byRegion].sort(([a], [b]) => a.localeCompare(b, 'zh-CN'))
  const result: DocumentRelation[] = []
  regions.forEach(([from, topics], index) => {
    for (const [to, otherTopics] of regions.slice(index + 1)) {
      const themes = [...topics].flatMap(([topic, fromCount]) => {
        const toCount = otherTopics.get(topic)
        return toCount ? [{ topic, fromCount, toCount }] : []
      })
      if (!themes.length) continue
      const count = themes.reduce((sum, theme) => sum + theme.fromCount + theme.toCount, 0)
      result.push({ id: JSON.stringify([from, to]), from, to, count, themes })
    }
  })
  return result.sort((a, b) => b.themes.length - a.themes.length || b.count - a.count)
}
