-- Atlas V2 live database verification. Run as the delivery read-only role.
-- All result sets omit credentials, session hashes and client identifiers.
BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;

SELECT current_database() AS database_name, current_schema() AS schema_name,
       current_user AS reader_role, current_setting('transaction_read_only') AS read_only,
       current_setting('server_version_num') AS postgres_version;

SELECT status, count(*) AS documents, count(*) FILTER (WHERE revision > 1) AS revised
FROM public.documents GROUP BY status ORDER BY status;

SELECT id, status, revision, source_revision
FROM public.documents
WHERE id IN ('legacy-31', 'esdm-press-418-2024')
ORDER BY id;

SELECT status, region, coalesce(nullif(topic,''),category) AS topic_or_original_category, count(*) AS documents
FROM public.documents GROUP BY 1,2,3 ORDER BY 1,2,3;

SELECT count(DISTINCT term) AS public_terms, count(*) AS public_links
FROM public.atlas_public_keyword_evidence;

SELECT state, count(*) AS source_checks FROM public.document_source_checks GROUP BY 1 ORDER BY 1;
SELECT decision, includes_reviewed_index, count(*) AS decisions
FROM public.document_ai_authorizations GROUP BY 1,2 ORDER BY 1,2;

SELECT action, count(*) AS audit_events FROM public.document_audit GROUP BY 1 ORDER BY 1;
SELECT count(expires_at) AS session_rows,
       count(expires_at) FILTER (WHERE expires_at>now()) AS active_sessions
FROM public.admin_sessions;

SELECT count(started_at) AS recorded_calls,
       count(started_at) FILTER (WHERE started_at >= date_trunc('day',now(),'UTC')) AS utc_day_calls,
       count(started_at) FILTER (WHERE active AND started_at > now()-interval '35 seconds') AS active_calls
FROM public.lens_calls;

SELECT filename, applied_at FROM public.schema_migrations ORDER BY filename;

SELECT c.relname AS relation, c.relkind AS kind,
       has_table_privilege(c.oid,'SELECT') AS full_table_read,
       has_table_privilege(c.oid,'INSERT,UPDATE,DELETE,TRUNCATE') AS any_table_write
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname='public' AND c.relkind IN ('r','p','v')
ORDER BY relation;

SELECT k.conrelid::regclass::text AS relation, k.conname AS constraint_name,
       pg_get_constraintdef(k.oid) AS key_expression
FROM pg_constraint k JOIN pg_namespace n ON n.oid=k.connamespace
WHERE n.nspname='public' AND k.contype IN ('p','f','u') ORDER BY relation, constraint_name;

ROLLBACK;
