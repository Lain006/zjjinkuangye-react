ALTER TABLE document_audit DROP CONSTRAINT document_audit_action_check;
ALTER TABLE document_audit ADD CHECK (action IN ('create','update','publish','withdraw','archive','grant','revoke'));

CREATE TABLE document_ai_authorizations (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  document_id text NOT NULL REFERENCES documents ON DELETE CASCADE,
  source_revision integer NOT NULL,
  decision text NOT NULL CHECK (decision IN ('grant','revoke')),
  basis text NOT NULL CHECK (length(btrim(basis)) BETWEEN 1 AND 1200),
  includes_reviewed_index boolean NOT NULL DEFAULT false,
  decided_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX document_ai_authorizations_latest ON document_ai_authorizations(document_id,id DESC);

-- The 27 short excerpts were checked in the E2 release and its A2 frozen copy.
-- The digest includes the precise material, provenance and catalogue context. IDs alone confer no rights.
CREATE FUNCTION registry_restore_reviewed_excerpts() RETURNS integer LANGUAGE plpgsql AS $$
DECLARE
  item record;
  restored integer := 0;
  provenance text := '沿用 E2-Final 逐篇公开摘录授权清册与 A2 冻结快照：题名、来源、日期、原句、定位和编目内容的 SHA-256 匹配。仅用于本地课程问答的主摘录，以及既有逐字核准的原文索引。';
BEGIN
  FOR item IN
    SELECT d.id, d.source_revision FROM documents d JOIN (VALUES
      ('00f2aa77-0c4e-47cc-8663-96dc95917eb2','7c9d3dcb2b2c8b8479252885b538e85ead190b14d9939ffad98e6bfd8725f988'),
      ('7e57b9ce-eccc-42d4-9c13-5285d4238fab','379668b68d2890421c5f3e666813b639d7e92a447fe4dd0ba81b1dd995300a44'),
      ('86607266-c541-463d-97f1-a1f0a14d503a','f1f023b984de045b10336a8d176bdd87d52ab7e52f72d6742099e6ffe8157b9e'),
      ('d6fc57e6-b1d8-42c2-9cd5-f2cd2e37c3a1','dcdc0a3e0b7faaea179c9175b9e7f044b4111e78cb2fede1ff9e9998f4171bfc'),
      ('esdm-press-418-2024','4942ad99465a81715fda9cea558ed1c61d08fad4331c1e612ca050023130bf7a'),
      ('legacy-1','143bb302ae418409da0e26ad3910a3881e012d656dc69b6b4cd859f2adbecda4'),
      ('legacy-10','eb7a2997146c6d5ef9df7414b97a6643310f3aa3414fdd2be9ac4d9ad343f14b'),
      ('legacy-11','3e1aa9d3d4eb44fa0d838c43780541c2315a9f1ea3444805906038e3cf33de44'),
      ('legacy-12','32f6e5f65f60568a9f993c79017ff22db2a93df56f1baf6d04e219a52de66c5a'),
      ('legacy-13','c0a62e8bfcd7d8740b5c087a1dad2c799d6d3197878f3205da4dc64de516c7e3'),
      ('legacy-16','95ca367ee9c9f9f162a65ea9587e0c454f430738148fbb2dcd8690afd4f307e1'),
      ('legacy-17','9fd4e7194121c215650930607f10a30dd422476b67ffdac33f31b073155540c6'),
      ('legacy-19','ad84d40349e979c412e4a9050367095c21457e8087cdf6a50c95ec6458c30839'),
      ('legacy-21','d7a4e5e5b62eed06960ba1d3977149f76331339402b66afe7a5d99f05908065a'),
      ('legacy-22','57f4fdfef6b5f4d73b871bd88f5db42b628e06485151627e0b0b56e7710421b2'),
      ('legacy-23','3178b5cd1fbc9065e37221bad01dfbeb1debcac4774b737e1346f886de241928'),
      ('legacy-24','bee26934de60d4abcf665958ff42ab3c2efb17ff5ede037e58712a795840f4ad'),
      ('legacy-25','59968fef54e5809e2b959d2f3759fe5bc1576ee6e7f7965d0f4ebe370ca6d1de'),
      ('legacy-26','500f4f77b0821b0c0b0948eb471046082ec51f934ba65ce6d3c5b78442d3b1e5'),
      ('legacy-3','0edc1937ef285b383603921e4584415c35f1c4d53f6b236c8ce17dd1af35970d'),
      ('legacy-30','b4734b19383119758723ed8c6de34b0740816a17494ef9c46300c35f447583e4'),
      ('legacy-4','175d9500ab3838b773ef8ab8a141b57c9a31a0bfb90fa82705354c68e7fb37bb'),
      ('legacy-5','9371110ef40f59a1f00c81a42e9a3501990da93bd83219c0e1adf4365f372fe1'),
      ('legacy-6','ec1df8c7944ff8affe8ef3e849373259b95cbb1e322b4998067a03427bb025aa'),
      ('legacy-7','6a6d28ec0684adfb5f20bbd00431456e6a47a8b35c3c2c06280364c1f3d5248a'),
      ('legacy-8','d9b98b2836db894b6798e5ff0eefbcf457c7e0b9f1fa6c764527fbbbaa5135cd'),
      ('legacy-9','acba6700f98e45f9cab397c39a87c33dfd8612dd75c7a7e5a32f30152107bfca')
    ) AS approved(id,digest) ON approved.id=d.id
    WHERE d.status='published' AND d.source_revision=1 AND d.original_title='' AND NOT d.ai_evidence_changed
      AND approved.digest=encode(sha256(convert_to(jsonb_build_array(d.id,d.title,d.source_name,d.source_url,
        d.source_type,d.region,d.category,d.topic,to_char(d.publish_date,'YYYY-MM-DD'),
        d.excerpt,d.evidence_locator,d.evidence_source_url,d.summary,d.analysis)::text,'UTF8')),'hex')
    ORDER BY d.id FOR UPDATE OF d
  LOOP
    IF EXISTS(SELECT FROM document_ai_authorizations WHERE document_id=item.id)
      OR COALESCE((SELECT state <> 'excerpt-verified' FROM document_source_checks
          WHERE document_id=item.id ORDER BY id DESC LIMIT 1),false) THEN CONTINUE; END IF;
    IF NOT EXISTS(SELECT FROM document_source_checks WHERE document_id=item.id) THEN
      INSERT INTO document_source_checks(document_id,source_revision,state,basis)
        VALUES(item.id,item.source_revision,'excerpt-verified',provenance);
    END IF;
    INSERT INTO document_ai_authorizations(document_id,source_revision,decision,basis,includes_reviewed_index)
      VALUES(item.id,item.source_revision,'grant',provenance,true);
    restored := restored + 1;
  END LOOP;
  RETURN restored;
END $$;
SELECT registry_restore_reviewed_excerpts();

CREATE OR REPLACE FUNCTION registry_document_revision() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.revision := OLD.revision + 1;
  IF ROW(NEW.title, NEW.original_title, NEW.source_name, NEW.source_url, NEW.source_type,
      NEW.publish_date, NEW.excerpt, NEW.evidence_locator, NEW.evidence_source_url, NEW.summary,
      NEW.topic, NEW.category, NEW.region, NEW.analysis)
    IS DISTINCT FROM ROW(OLD.title, OLD.original_title, OLD.source_name, OLD.source_url, OLD.source_type,
      OLD.publish_date, OLD.excerpt, OLD.evidence_locator, OLD.evidence_source_url, OLD.summary,
      OLD.topic, OLD.category, OLD.region, OLD.analysis) THEN
    NEW.source_revision := OLD.source_revision + 1;
  END IF;
  IF NEW.source_revision <> OLD.source_revision THEN
    NEW.ai_evidence_changed := true;
    IF OLD.status='published' AND NEW.status='published' THEN NEW.status := 'draft'; END IF;
  END IF;
  RETURN NEW;
END $$;

CREATE OR REPLACE VIEW atlas_public_keyword_evidence AS
SELECT e.*, r.business_stage
FROM atlas_keyword_evidence e
JOIN atlas_research_records r USING (document_id)
JOIN documents d ON d.id = e.document_id
  AND d.legacy_id IS NOT DISTINCT FROM r.matched_legacy_id
  AND d.source_url = r.matched_source_url
  AND d.publish_date IS NOT DISTINCT FROM r.matched_publish_date
WHERE d.status = 'published';
