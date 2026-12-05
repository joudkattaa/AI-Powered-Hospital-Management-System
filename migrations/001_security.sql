-- PREPARED ONLY. Do not run against the existing local database.
-- Apply to the separate synthetic demonstration database after its base schema exists.
BEGIN;
CREATE TABLE security_sessions (
  token_hash CHAR(64) PRIMARY KEY,
  principal_id TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('PATIENT', 'DOCTOR', 'ADMIN')),
  credential_version CHAR(64) NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX security_sessions_principal ON security_sessions (role, principal_id);
CREATE INDEX security_sessions_expiry ON security_sessions (expires_at);
CREATE TABLE security_rate_limits (
  key_hash CHAR(64) PRIMARY KEY,
  hits INTEGER NOT NULL CHECK (hits > 0),
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX security_rate_limits_expiry ON security_rate_limits (expires_at);
ALTER TABLE patients ADD COLUMN reset_token_hash CHAR(64);
ALTER TABLE doctors ADD COLUMN reset_token_hash CHAR(64);
CREATE UNIQUE INDEX patients_reset_token_hash ON patients (reset_token_hash) WHERE reset_token_hash IS NOT NULL;
CREATE UNIQUE INDEX doctors_reset_token_hash ON doctors (reset_token_hash) WHERE reset_token_hash IS NOT NULL;
COMMIT;
-- Schedule housekeeping on the demonstration database (not a public endpoint):
-- DELETE FROM security_sessions WHERE expires_at < NOW();
-- DELETE FROM security_rate_limits WHERE expires_at < NOW();
