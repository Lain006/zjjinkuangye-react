import { z } from 'zod'
import type { Pool, PoolClient } from 'pg'
import { documentInput, type Document } from './model.ts'

export const checkStates = ['unchecked','link-dead','original-missing','metadata-pending','excerpt-verified'] as const
const basis = (max: number) => z.string().trim().min(1).max(max).refine(s => !s.includes('\0'))
const keyword = z.strictObject({
  term: basis(80), basis: basis(1200), locator: basis(300),
  sourceUrl: documentInput.shape.sourceUrl,
  kind: z.enum(['legacy-index','source-index']),
})
export const registryChange = z.strictObject({
  revision: z.number().int().positive(),
  fields: documentInput.partial(),
  check: z.strictObject({ state: z.enum(checkStates), basis: basis(1200) }).optional(),
  keywords: z.array(keyword).max(80).refine(rows => new Set(rows.map(r => r.term)).size === rows.length).optional(),
}).refine(value => Object.keys(value.fields).length || value.check || value.keywords)
export type RegistryChange = z.infer<typeof registryChange>
export class VersionConflict extends Error {}
export class RegistryValidation extends Error {}

export async function registryMetadata(db: Pool | PoolClient, ids: string[], includeTerms = false) {
  const approvals = new Set(process.env.LENS_PUBLIC_IDS?.split(',').map(id => id.trim()))
  const { rows } = await db.query<{
    id: string; revision: number; sourceRevision: number; changed: boolean; status: string;
    check: { state: string; basis: string; checkedAt: string; sourceRevision: number } | null;
    keywords: z.infer<typeof keyword>[];
  }>(`
    SELECT d.id,d.revision,d.source_revision AS "sourceRevision",d.ai_evidence_changed AS changed,d.status,
      (SELECT json_build_object('state',c.state,'basis',c.basis,'checkedAt',c.checked_at,'sourceRevision',c.source_revision)
         FROM document_source_checks c WHERE c.document_id=d.id ORDER BY c.id DESC LIMIT 1) AS "check",
      ${includeTerms ? `COALESCE((SELECT json_agg(json_build_object('term',e.term,'basis',e.basis,'kind',e.kind,
          'locator',e.locator,'sourceUrl',e.source_url) ORDER BY e.term) FROM atlas_keyword_evidence e WHERE e.document_id=d.id),'[]')` : "'[]'::json"} AS keywords
    FROM documents d WHERE d.id=ANY($1)`, [ids])
  return rows.map(({changed,status,...row}) => ({
    ...row, sourceState: row.check?.sourceRevision === row.sourceRevision ? row.check.state : 'unchecked',
    aiState: status !== 'published' ? 'ineligible' : !changed && approvals.has(row.id) ? 'excerpt-only' : 'pending',
  }))
}

export async function applyRegistryChange(client: PoolClient, doc: Document, sourceRevision: number,
  change: RegistryChange, previousKeywords: Awaited<ReturnType<typeof registryMetadata>>[number]['keywords']) {
  if (change.check?.state === 'excerpt-verified' && (!doc.excerpt || !doc.evidenceLocator)) {
    throw new RegistryValidation('核对摘录需要原句及出处位置。')
  }
  if (change.check) await client.query(`INSERT INTO document_source_checks(document_id,source_revision,state,basis)
    VALUES($1,$2,$3,$4)`, [doc.id,sourceRevision,change.check.state,change.check.basis])
  if (!change.keywords) return
  for (const row of change.keywords) {
    const previous = previousKeywords.find(item => item.term === row.term)
    if (row.kind === 'legacy-index' && (!previous || previous.kind !== row.kind ||
      previous.locator !== row.locator || previous.sourceUrl !== row.sourceUrl || previous.basis !== row.basis)) {
      throw new RegistryValidation('历史编目词的原始依据可保留或移除。修改依据时请选择原文索引。')
    }
  }
  const hasHistoricalTerms = change.keywords.some(row => row.kind === 'legacy-index')
  const match = await client.query(`INSERT INTO atlas_research_records(document_id,matched_legacy_id,matched_source_url,matched_publish_date)
    VALUES($1,$2,$3,$4) ON CONFLICT(document_id) DO UPDATE
    SET matched_legacy_id=EXCLUDED.matched_legacy_id, matched_source_url=EXCLUDED.matched_source_url,
        matched_publish_date=EXCLUDED.matched_publish_date
    WHERE NOT $5::boolean OR (atlas_research_records.matched_source_url = EXCLUDED.matched_source_url
      AND atlas_research_records.matched_publish_date IS NOT DISTINCT FROM EXCLUDED.matched_publish_date)`,
  [doc.id,doc.legacyId,doc.sourceUrl,doc.publishDate,hasHistoricalTerms])
  if (!match.rowCount) throw new RegistryValidation('来源变更后请重新提供原文索引依据，或移除旧研究词。')
  await client.query('DELETE FROM atlas_keyword_evidence WHERE document_id=$1',[doc.id])
  for (const row of change.keywords) await client.query(
    'INSERT INTO atlas_keyword_evidence(document_id,term,kind,basis,source_url,locator) VALUES($1,$2,$3,$4,$5,$6)',
    [doc.id,row.term,row.kind,row.basis,row.sourceUrl,row.locator])
  await client.query('UPDATE documents SET ai_evidence_changed=true WHERE id=$1 AND NOT ai_evidence_changed',[doc.id])
}
