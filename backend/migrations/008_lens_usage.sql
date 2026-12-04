CREATE TABLE lens_calls (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  started_at timestamptz DEFAULT clock_timestamp(),
  client_hash text CHECK (client_hash ~ '^[0-9a-f]{64}$'),
  active boolean NOT NULL DEFAULT true,
  model text,
  input_tokens bigint CHECK (input_tokens >= 0),
  output_tokens bigint CHECK (output_tokens >= 0),
  total_tokens bigint CHECK (total_tokens >= 0),
  legacy_key text UNIQUE,
  CHECK (started_at IS NOT NULL OR (legacy_key IS NOT NULL AND NOT active AND model IS NOT NULL))
);
CREATE INDEX lens_calls_started_at ON lens_calls (started_at);
