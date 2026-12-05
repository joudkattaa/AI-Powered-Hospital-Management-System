# Phase 4.2: imported synthetic Neon database

The project owner confirmed production branch `br-round-cloud-bhzdddak` and the
organization in Neon Console. Live preflight independently verified the project ID,
branch ID, hospital_db, hospital_db_owner, PostgreSQL 16, Frankfurt endpoint, verified
TLS and zero public relations before any schema SQL was executed.

## Import result

The approved guarded command completed successfully once:

```powershell
node scripts/neon/import.mjs --apply --confirm-project mute-glitter-75249598 --config .env.neon.local
```

Committed order:

1. `000_base.sql`
2. `migrations/001_security.sql`
3. `migrations/002_reliability.sql`
4. `migrations/003_demo.sql`
5. `004_compatibility.sql`
6. `005_synthetic_seed.sql`
7. `006_runtime_grants.sql`

`import-result.json` records preflight, timestamps and each committed file's SHA-256.
Do not rerun the import: the importer refuses an existing audit report or application
schema. There was no failed import and no automatic retry, reset or data deletion.

## Synthetic inventory

| Table | Rows |
| --- | ---: |
| patients | 2 |
| doctors (both ACTIVE) | 2 |
| cities | 3 |
| hospitals | 2 |
| doctor_availabilities | 87 |
| appointments | 4 |
| notifications | 2 |
| doctor_notifications | 1 |
| security_sessions | 0 |
| security_rate_limits | 0 |
| appointment_reminder_receipts | 0 |
| demo_approved_texts | 0 |

Appointments include two pending, one completed and one cancelled example, with one
explicitly synthetic consultation note. No records were copied from the local database.
Primary demonstration IDs are patient 1 and doctor 1; no passwords or hashes are in
the report. All four account passwords were checked privately against stored bcrypt
hashes, including negative password checks. Prepared admin credentials were verified
against their environment-based hash; authentication was not replaced.

## Schema and runtime verification

`provisioning-verification.json` contains schema metadata and safe aggregate results:
12 tables, eight owned integer sequences, 12 primary keys, seven foreign keys, six
unique constraints, four check constraints and 29 valid/ready indexes. Every exported
constraint remains present, each foreign key has no orphaned rows, sequence values
follow seeded IDs, and reset/profile/timezone columns match the prepared migrations.
The redundant availability index is absent while its original unique constraint remains.

Both the direct owner and pooled runtime connections passed certificate/hostname
verification. Runtime role settings retain Istanbul timezone and bounded timeouts.
The application uses hospital_app_runtime, not the owner, through the pooled endpoint.

All table grants were checked individually against 006. Runtime has no table ownership,
schema/database CREATE, TEMP, administrative flags, role memberships, owner/admin SET
permission, table TRUNCATE/REFERENCES/TRIGGER or sequence UPDATE/setval rights. ALTER
and DROP require owner rights, which the runtime role cannot obtain. This establishes
denials using effective privileges and ownership; destructive DROP/TRUNCATE statements
were deliberately not executed against the populated production branch.

The only DELETE grants are on security_sessions and security_rate_limits, required for
logout, password-reset invalidation and housekeeping. Patient/doctor/appointment record
deletion remains ungranted. Clinical resource ownership checks remain in application RBAC.

## Integration tests and limits

`verify-provisioning.mjs` uses explicit REPEATABLE READ READ ONLY transactions, performs
101 checks and executes 28 live application SELECTs through the runtime pooled connection.
It tests actual patient, doctor and admin login handlers; patient profiles, appointments,
availability, notifications, doctor listings and admin listings; plus role and cross-account
rejections. Credential comparison uses live stored hashes. Cookie/session persistence and
quota writes are mocked in memory, so no sessions, quotas or test appointments are left
in production. No emails or AI requests were made. Production record counts are unchanged.

This verifies handlers against the live schema, not an HTTP/browser end-to-end deployment.
Persistent session creation, writes, concurrent booking and reminders were tested previously
against an isolated PostgreSQL 16 cluster and mocked security/functional services. Future
write-heavy staging tests should use a separate Neon branch rather than production.

Final local checks: all 59 automated tests passed; project-wide ESLint completed with
zero errors and warnings; TypeScript passed; syntax diagnostics were zero. The import
audit's seven file hashes were checked again against the executed SQL sources. No
application source changed, so the previously passing production build was not repeated.

## Isolated application staging configuration

Prepared ignored `secrets/neon/staging.env` under the existing restricted credentials
directory. It contains the pooled runtime URL, synthetic IDs, approved PDF hash,
environment-based admin configuration and independent session/cron secrets.

SMTP and Gemini credentials are intentionally empty. Every application setting in
`.env.example` is supplied explicitly, including empty values, so Next's local env-file
loading cannot substitute the original local DB, mail or AI settings. The launcher also
removes migration-owner Neon connection variables from the child process environment.
The original `.env`, `.env.local` and `.env.neon.local` were not overwritten.

Offline check (already passed; no network/server start):

```powershell
node scripts/neon/start-staging.mjs --check
```

When local application staging is desired:

```powershell
node scripts/neon/start-staging.mjs --start
```

It binds Next development mode to `http://127.0.0.1:3100`, with DEMO_MODE=true and the
runtime connection only. This remains a local server, not a Vercel deployment. No server
was started in Phase 4.2. Do not use `npm run dev` for cloud staging: that would load the
original local environment. Development cookies are appropriate for this loopback HTTP
server; a public production deployment must use HTTPS and the existing Secure cookie mode.

To test Gemini later, privately configure GEMINI_API_KEY and a tested GEMINI_MODEL in
the staging file. These tests can consume provider quota and were not performed here.
SMTP configuration is needed only for later approved email testing; public DEMO_MODE
continues to prohibit account changes and password-reset submissions.

## Remaining steps

- Perform local browser/HTTP staging with synthetic accounts and the approved sample PDF.
- Configure/test Gemini privately; verify model availability and quota without real medical data.
- Use an isolated Neon staging branch for persistent session and mutation/concurrency tests.
- Review Neon free-tier capacity, backup/restore settings and owner-credential handling.
- Later configure Vercel environment variables with the pooled runtime URL and HTTPS APP_URL.
- Vercel deployment, commits, pushes and scheduler activation have not occurred.

The schema-only export, original local database, application UI and application source
were unchanged in this phase. Changes are limited to Neon preparation tooling, evidence,
tests, documentation and the new ignored staging configuration.
