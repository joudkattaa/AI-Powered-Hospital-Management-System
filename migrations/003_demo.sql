-- PREPARED ONLY: apply exclusively to the synthetic demonstration database.
BEGIN;
CREATE TABLE demo_approved_texts (
  text_hash CHAR(64) PRIMARY KEY,
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX demo_approved_texts_expiry ON demo_approved_texts (expires_at);
COMMIT;
