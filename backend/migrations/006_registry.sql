ALTER TABLE documents
  ADD COLUMN original_title text NOT NULL DEFAULT '',
  ADD COLUMN revision integer NOT NULL DEFAULT 1,
  ADD COLUMN source_revision integer NOT NULL DEFAULT 1,
  ADD COLUMN ai_evidence_changed boolean NOT NULL DEFAULT false;

CREATE FUNCTION registry_document_revision() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.revision := OLD.revision + 1;
  IF ROW(NEW.title, NEW.original_title, NEW.source_name, NEW.source_url, NEW.source_type,
      NEW.publish_date, NEW.excerpt, NEW.evidence_locator, NEW.evidence_source_url, NEW.summary,
      NEW.topic, NEW.category, NEW.region, NEW.analysis)
    IS DISTINCT FROM ROW(OLD.title, OLD.original_title, OLD.source_name, OLD.source_url, OLD.source_type,
      OLD.publish_date, OLD.excerpt, OLD.evidence_locator, OLD.evidence_source_url, OLD.summary,
      OLD.topic, OLD.category, OLD.region, OLD.analysis) THEN
    NEW.source_revision := OLD.source_revision + 1;
    NEW.ai_evidence_changed := true;
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER registry_document_revision BEFORE UPDATE ON documents
  FOR EACH ROW EXECUTE FUNCTION registry_document_revision();

CREATE TABLE document_source_checks (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  document_id text NOT NULL REFERENCES documents ON DELETE CASCADE,
  source_revision integer NOT NULL,
  state text NOT NULL CHECK (state IN ('unchecked','link-dead','original-missing','metadata-pending','excerpt-verified')),
  basis text NOT NULL CHECK (length(btrim(basis)) BETWEEN 1 AND 1200),
  checked_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX document_source_checks_latest ON document_source_checks(document_id,id DESC);
ALTER TABLE atlas_research_records ALTER COLUMN matched_publish_date DROP NOT NULL;
