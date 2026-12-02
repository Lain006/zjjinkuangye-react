CREATE TABLE atlas_course_risk (
  document_id text PRIMARY KEY REFERENCES documents(id) ON DELETE CASCADE,
  legacy_id integer NOT NULL UNIQUE,
  source_revision text NOT NULL,
  matched_source_url text NOT NULL,
  matched_publish_date date,
  original_region text NOT NULL,
  original_country text NOT NULL,
  original_source_url text NOT NULL,
  original_publish_date date,
  level text NOT NULL CHECK (level IN ('高', '中', '低')),
  rationale text NOT NULL CHECK (length(btrim(rationale)) > 0),
  legal integer NOT NULL CHECK (legal BETWEEN 0 AND 100),
  financial integer NOT NULL CHECK (financial BETWEEN 0 AND 100),
  operational integer NOT NULL CHECK (operational BETWEEN 0 AND 100),
  reputation integer NOT NULL CHECK (reputation BETWEEN 0 AND 100),
  score integer NOT NULL CHECK (score BETWEEN 0 AND 100)
);
