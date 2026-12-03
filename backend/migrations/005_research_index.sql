CREATE TABLE atlas_research_records (
  document_id text PRIMARY KEY REFERENCES documents(id) ON DELETE CASCADE,
  matched_legacy_id integer,
  matched_source_url text NOT NULL,
  matched_publish_date date NOT NULL,
  business_stage text
);

CREATE TABLE atlas_keyword_evidence (
  document_id text NOT NULL REFERENCES atlas_research_records(document_id) ON DELETE CASCADE,
  term text NOT NULL CHECK (length(btrim(term)) BETWEEN 1 AND 80),
  kind text NOT NULL CHECK (kind IN ('legacy-index', 'source-index')),
  basis text NOT NULL CHECK (length(btrim(basis)) > 0),
  source_url text NOT NULL,
  locator text NOT NULL CHECK (length(btrim(locator)) > 0),
  PRIMARY KEY (document_id, term)
);
CREATE INDEX atlas_keyword_lookup ON atlas_keyword_evidence (term, document_id);

-- Re-identification or withdrawal of a document also withdraws its public edges.
CREATE VIEW atlas_public_keyword_evidence AS
SELECT e.*, r.business_stage
FROM atlas_keyword_evidence e
JOIN atlas_research_records r USING (document_id)
JOIN documents d ON d.id = e.document_id
  AND d.legacy_id IS NOT DISTINCT FROM r.matched_legacy_id
  AND d.source_url = r.matched_source_url
  AND d.publish_date = r.matched_publish_date
WHERE d.status = 'published';
