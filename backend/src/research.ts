import type { Pool } from 'pg'
import { resolveTopic, type Topic } from './topics.ts'

export type KeywordEvidence = {
  term: string
  kind: 'legacy-index' | 'source-index'
  basis: string
  sourceUrl: string
  locator: string
}

export type ResearchDocument = {
  id: string
  title: string
  sourceName: string
  sourceUrl: string
  publishDate: string | null
  summary: string
  excerpt: string
  evidenceLocator: string
  evidenceSourceUrl: string | null
  category: string
  topic: Topic
  businessStage: string | null
  historicalRisk: '高' | '中' | '低' | null
  keywords: KeywordEvidence[]
}

export interface ResearchIndex {
  keywords: { term: string; count: number }[]
  documents: ResearchDocument[]
}

export async function getResearchIndex(pool: Pool): Promise<ResearchIndex> {
  const { rows } = await pool.query<Omit<ResearchDocument, 'topic'> & { topic: Topic | null }>(`SELECT d.id, d.title,
    d.source_name AS "sourceName", d.source_url AS "sourceUrl", d.publish_date::text AS "publishDate",
    d.summary, d.excerpt, d.evidence_locator AS "evidenceLocator", d.evidence_source_url AS "evidenceSourceUrl",
    d.category, d.topic, e.business_stage AS "businessStage", r.level AS "historicalRisk",
    json_agg(json_build_object('term', e.term, 'kind', e.kind, 'basis', e.basis,
      'sourceUrl', e.source_url, 'locator', e.locator) ORDER BY e.term COLLATE "C") AS keywords
    FROM atlas_public_keyword_evidence e JOIN documents d ON d.id = e.document_id
    LEFT JOIN atlas_course_risk r ON r.document_id = d.id AND r.legacy_id = d.legacy_id
      AND r.matched_source_url = d.source_url AND r.matched_publish_date = d.publish_date
    GROUP BY d.id, e.business_stage, r.level ORDER BY d.publish_date DESC, d.id`)

  const documents = rows.map(doc => ({ ...doc, topic: resolveTopic(doc.category, doc.topic) }))
  // The table's (document_id, term) primary key makes this a distinct-document count.
  const counts = new Map<string, number>()
  for (const document of documents) {
    for (const { term } of document.keywords) counts.set(term, (counts.get(term) ?? 0) + 1)
  }
  const keywords = Array.from(counts, ([term, count]) => ({ term, count }))
    .sort((a, b) => b.count - a.count || a.term.localeCompare(b.term, 'zh-CN'))
  return { keywords, documents }
}
