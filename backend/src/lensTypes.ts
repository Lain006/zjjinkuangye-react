export interface EvidencePassage {
  /** Stable within this published document, including its exact locator and source text. */
  id: string
  text: string
  locator: string
  sourceUrl: string
  kind: 'source-excerpt' | 'source-index'
  matchedTerms: string[]
}

export interface EvidenceDocument {
  revision?: number
  id: string
  title: string
  sourceName: string
  sourceUrl: string
  publishDate: string | null
  topic: string
  passages: EvidencePassage[]
  matchedTerms: string[]
  /** Course catalogue attribution; these entries support discovery only. */
  catalogueTerms: string[]
  catalogued: { term: string; kind: 'legacy-index' | 'source-index'; locator: string; sourceUrl: string }[]
}

export interface ComparisonRow {
  term: string
  documentIds: string[]
  fullTextDocumentIds: string[]
  directDocumentIds: string[]
  catalogueDocumentIds: string[]
}

export interface Investigation {
  question: string
  terms: string[]
  mode: 'lookup' | 'comparison' | 'co-occurrence'
  documents: EvidenceDocument[]
  comparison: ComparisonRow[]
  /** Intersection of original catalogue links when every term has an exact catalogue meaning. */
  sharedDocumentIds: string[]
  gaps: string[]
}

export const missingEvidence = ['full-text', 'company-application', 'current-risk', 'other-sources'] as const
