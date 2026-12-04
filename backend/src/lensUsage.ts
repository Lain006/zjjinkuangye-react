import type { Pool } from 'pg'
import { transaction } from './db.ts'

type TokenUsage = { model: string; input: number; output: number; total: number }
type Reservation = { reason: 'site-quota' | 'user-rate' | 'busy'; release?: never } |
  { release: (usage?: TokenUsage) => Promise<void>; reason?: never }
export type ReserveLensCall = (clientHash: string, limit: number) => Promise<Reservation>

export async function reserveLensCall(pool: Pool, clientHash: string, limit: number): Promise<Reservation> {
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 20) return { reason: 'site-quota' }
  return transaction(pool, async client => {
    await client.query('SELECT pg_advisory_xact_lock(2011403838)')
    const {rows: [counts]} = await client.query<{daily: number; recent: number; busy: number}>(`
      WITH timing AS (SELECT clock_timestamp() AS ts)
      SELECT count(*) FILTER (WHERE started_at >= date_trunc('day',ts,'UTC') AND started_at <= ts)::int AS daily,
        count(*) FILTER (WHERE client_hash=$1 AND started_at > ts-interval '60 seconds')::int AS recent,
        count(*) FILTER (WHERE active AND started_at > ts-interval '35 seconds')::int AS busy
      FROM lens_calls CROSS JOIN timing WHERE started_at > ts-interval '1 day'`, [clientHash])
    if (counts.daily >= limit) return { reason: 'site-quota' }
    if (counts.recent >= 6) return { reason: 'user-rate' }
    if (counts.busy >= 2) return { reason: 'busy' }
    await client.query("UPDATE lens_calls SET client_hash=NULL WHERE client_hash IS NOT NULL AND started_at < now()-interval '2 days'")
    const {rows: [{id}]} = await client.query<{id: string}>(
      'INSERT INTO lens_calls(client_hash) VALUES ($1) RETURNING id', [clientHash],
    )
    return {release: async (usage?: TokenUsage) => {
      await pool.query('UPDATE lens_calls SET active=false, model=$2, input_tokens=$3, output_tokens=$4, total_tokens=$5 WHERE id=$1',
        [id, usage?.model ?? null, usage?.input ?? null, usage?.output ?? null, usage?.total ?? null])
    }}
  })
}
