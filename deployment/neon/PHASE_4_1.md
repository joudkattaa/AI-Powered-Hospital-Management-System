# Phase 4.1: direct connection and runtime role setup

The direct and pooled connections were verified against live Neon. No base schema,
application migration, seed or post-import grant file was executed remotely.
The application schema remains empty. The original local database was not accessed.

## Verified target

- Server-reported project: `mute-glitter-75249598`.
- Server-reported branch ID: `br-round-cloud-bhzdddak`.
- Database and owner: `hospital_db`, `hospital_db_owner`.
- PostgreSQL 16; verified hostname is in AWS Frankfurt (`eu-central-1`).
- Direct and runtime pooled connections: TLS 1.3, certificate and hostname verified,
  cipher TLS_AES_256_GCM_SHA384.
- Zero public tables, sequences, views, materialized views or foreign tables.

The branch's **name** `production` and organization are user-supplied control-plane
metadata. SQL independently confirms the project and branch IDs but does not resolve
branch names or organization membership. Match the observed branch ID to `production`
in Neon Console before approving import. The private configuration pins the verified
host and observed branch ID; future import now checks both project and branch IDs.

`pg_stat_ssl` reports the PostgreSQL-side connection as unencrypted because it is
behind Neon's proxy. Client socket verification, not that backend-only view, confirmed
the external TLS connection. Certificate verification was never disabled.

## Runtime role and committed changes

`hospital_app_runtime` was created through SQL, avoiding the administrative membership
automatically given to roles created through the default Console/API flow.

- LOGIN, connection limit 10; no SUPERUSER, CREATEDB, CREATEROLE, INHERIT,
  REPLICATION or BYPASSRLS; zero role memberships, including `neon_superuser`.
- CONNECT to hospital_db and USAGE on public; no schema creation or TEMP privilege.
- Role/database defaults: Europe/Istanbul, search_path public, statement timeout 30s,
  lock timeout 5s, idle-in-transaction timeout 30s. These are server-side defaults,
  not unsupported PgBouncer startup parameters.
- PUBLIC's CREATE on public and TEMPORARY on hospital_db were revoked. Revoking only
  from the runtime role would not remove privileges inherited from PUBLIC. Database
  ownership remains with hospital_db_owner.
- No application-table access has been granted yet because no tables exist.

The password is 32 cryptographically random bytes encoded as 43 base64url characters.
It is stored privately in ignored `secrets/neon/runtime.json`; never display it.
Neon requires the original password at creation and rejected a client-generated SCRAM
verifier. Those initial transactions rolled back and left no role. The successful
transaction supplied the password via a bound, transaction-local setting over verified
TLS and let PostgreSQL perform SCRAM-SHA-256 storage. Later verification never reset
or recreated the role.

`.env.neon.local` retains its owner/direct URL and other configuration. Only
NEON_EXPECTED_HOST, NEON_EXPECTED_BRANCH_ID and NEON_POOLED_URL were populated. The
pooled URL authenticates as hospital_app_runtime. `.env` and `.env.local` are unchanged.
Both private files are ignored by Git; no credentials are included in this report.

## Permission verification

Each probe ran inside BEGIN/ROLLBACK; no probe changes were committed. Creation of
public tables, schemas, temporary tables and roles; impersonation of the owner; renaming
or dropping public; and changing database defaults all returned insufficient-privilege
SQLSTATE 42501. SET ROLE neon_superuser returned Neon's nonstandard XX000 instead;
the command failed, membership and SET permission were false, and effective runtime
identity was checked after rollback. This is recorded separately, not classified as
a standard 42501 response. Zero public relations remained afterward.

TRUNCATE/ALTER/DROP of actual application tables must be checked after import because
there are currently no application tables. The prepared grants omit those privileges
and retain ownership with the migration owner. Row-level data safety continues to
depend on the existing authenticated server authorization and DEMO_MODE restrictions.

Machine-readable evidence: `connection-role-verification.json`.

## Prepared post-import grants (not executed)

`006_runtime_grants.sql` checks database, owner, project and branch before granting:

| Objects | Runtime privileges |
| --- | --- |
| cities | SELECT |
| hospitals | SELECT, INSERT |
| patients, doctors, appointments, doctor_availabilities, notifications, doctor_notifications, demo_approved_texts | SELECT, INSERT, UPDATE |
| appointment_reminder_receipts | SELECT, INSERT |
| security_sessions | SELECT, INSERT, DELETE |
| security_rate_limits | SELECT, INSERT, UPDATE, DELETE |
| Seven insert-used sequences | USAGE |

These match existing application SQL, including logout, password resets, shared rate
limiting and reminder housekeeping. No patient/doctor/appointment DELETE, sequence
setval, TRUNCATE, REFERENCES, TRIGGER, ownership, grant options or blanket future-object
grants are given. New tables require an explicit privilege review.

After approval: run the existing guarded import, then separately run/review 006 as
hospital_db_owner. It is deliberately not silently appended to the import plan.
Retest runtime workflows and actual table DDL/TRUNCATE denials before deployment.
Only the pooled runtime URL belongs in future Vercel DATABASE_URL. The direct owner
URL must remain private migration configuration. Scheduling stays inactive.

## Tools and repeatability

- `node scripts/neon/inspect-connection.mjs`: live read-only connection verification.
- `node scripts/neon/setup-runtime.mjs --verify-existing --confirm-project mute-glitter-75249598`:
  verify the existing role, run rolled-back probes and populate the three cloud keys;
  never rotates passwords or recreates existing roles.
- `--apply` is for first-time role creation only and refuses an existing role.
- `node --test tests/neon-runtime-role.test.mjs`: offline synthetic unit tests.

References: [Neon role management](https://neon.com/docs/manage/roles),
[Neon TLS requirements](https://neon.com/docs/security/security-overview),
[reported Neon SET ROLE SQLSTATE behavior](https://github.com/neondatabase/neon/issues/12959).
