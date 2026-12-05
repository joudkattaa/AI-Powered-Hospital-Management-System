# Phase 4: Neon preparation (not a remote import)

Target supplied by the project owner: project `hospital-management`, organization `org-crimson-butterfly-50005228`, project ID `mute-glitter-75249598`, branch `production`, database `hospital_db`, PostgreSQL 16, AWS Frankfurt (`eu-central-1`). Phase 4 was prepared offline. Phase 4.1 verified live connections and created a restricted runtime role. **Approved Phase 4.2 has now imported the schema, migrations, synthetic seed and runtime grants successfully. See [the current Phase 4.2 report](PHASE_4_2.md); do not rerun the historical import instructions below.**

## Export and compatibility findings

`../hospital_schema_only.sql` contains eight application tables and eight owned integer sequences. The preparation tool validates the export against a DDL/literal allowlist: no INSERT, COPY data, data-section markers, connection strings, email literals, API keys, private keys, executable functions, psql commands or credential assignments. Column names such as `password` describe schema only. The source export remains unchanged; its SHA-256 is recorded in `000_base.sql`.

The actual schema settles the earlier unknowns:

- All eight primary IDs are INTEGER with sequence defaults. Appointment, availability and notification foreign IDs are INTEGER.
- Appointment and availability dates are DATE; their times are **VARCHAR(5)**, not PostgreSQL TIME. Application normalization now writes HH:MM (and accepts HH:MM:00 by canonicalizing it); nonzero seconds are rejected. No UI formatting or local table alteration is needed.
- Patient/doctor names were VARCHAR(100), emails VARCHAR(100), and doctor hospital names VARCHAR(100). `004_compatibility.sql` widens them to match current validation and hospital assignment limits. These are cloud-only changes.
- Real PostgreSQL validation found SQLSTATE 42P08 in the profile update: the same email parameter was inferred as VARCHAR in SET and TEXT in comparison expressions. The existing query now casts the parameter to TEXT explicitly; PostgreSQL still enforces the column's size. This changes no fields, ownership checks or API format.
- The availability slot already has an exported UNIQUE constraint. Migration 002 adds a redundant index; 004 removes only that redundant index, retaining the original constraint.
- `notifications.patient_id` lacked a foreign key. 004 adds the INTEGER relationship to patients and tightens required appointment/availability references.
- `blood_type` and all security/demo tables are missing from the export and are supplied by migrations 001–003.
- Created/reset-expiry timestamps were TIMESTAMP WITHOUT TIME ZONE. The cloud compatibility file converts them to TIMESTAMPTZ with an explicit Istanbul interpretation. Date-only birth/appointment fields remain DATE.
- Doctor `hospital_id` already has a foreign key, but application assignment still uses hospital names. Both fields are populated consistently in the seed; existing application behavior is retained.

The prepared order is:

1. `000_base.sql`: schema-only definitions, sequences, defaults, indexes and existing relationships. No ownership transfer or CREATE DATABASE.
2. `../../migrations/001_security.sql`: revocable sessions, shared rate limits, reset-token hashes.
3. `../../migrations/002_reliability.sql`: occupied-slot uniqueness, profile blood type, reminder receipts and indexes.
4. `../../migrations/003_demo.sql`: approved synthetic AI output hashes.
5. `004_compatibility.sql`: verified schema corrections and database defaults.
6. `005_synthetic_seed.sql`: synthetic data only, executed with transaction-local password-hash parameters.

Approved Phase 4.2 applied `006_runtime_grants.sql` as the owner after the synthetic
seed. The guarded importer now includes it explicitly as the final dependency.

Do not edit or run the original local database. Do not import the raw dump plus the prepared base together. This is a **fresh-database import**, not an upgrade script. It refuses an existing application schema. Each migration is transactional; the whole multi-file plan is not one transaction because the reviewed existing migrations contain their own commits. After any partial failure, stop and review the target state; never automatically drop data or rerun.

## Synthetic accounts and fixtures

Private, random demonstration credentials were prepared offline in `secrets/neon/credentials.json`. This ignored folder is restricted to the workspace owner, the execution account and SYSTEM on Windows; on other systems directory/file permissions are 0700/0600. Passwords are independently generated (32 random base64url characters), with bcrypt cost 12. Existing private credential files are never overwritten. Open this file privately in your editor; do not paste it into chat, logs, SQL files or Git. Admin credentials, SESSION_SECRET and CRON_SECRET are included for private configuration.

The seed contains two fictional patients, two ACTIVE doctors, three cities, two hospitals with synthetic addresses, seven days of availability, pending/completed/cancelled/overdue examples, notifications and explicitly synthetic notes. The primary patient/doctor identities match `lib/demo/samples.ts` and use intentionally fictional all-zero identifiers and `example.invalid` emails. Names, notes and documents are invented. Password plaintext never appears in the seed SQL; hashes are injected over the direct TLS connection using parameterized `set_config` calls inside the seed transaction.

The import reports only the primary synthetic patient/doctor IDs. Use those for `DEMO_PATIENT_ID` and `DEMO_DOCTOR_ID`; no original IDs or records are copied. Admin login remains environment based, so no unnecessary admin table or authentication replacement is introduced. The second account pair is for private authorization testing; the public demo allowlist continues to expose only the configured primary pair.

The existing sample is `public/demo/synthetic-lab.pdf`. Obtain its SHA-256 privately with:

```powershell
(Get-FileHash -LiteralPath public/demo/synthetic-lab.pdf -Algorithm SHA256).Hash.ToLowerInvariant()
```

## Separate cloud configuration

The tools do **not** load, overwrite or merge `.env` or `.env.local`. Only an explicitly named cloud configuration is read. `deployment/neon/.env.neon.example` has placeholders and public target metadata only. The private `.env.neon.local`, credentials folder and Neon CLI context files are ignored by Git.

The cloud configuration requires:

| Name | Meaning |
| --- | --- |
| NEON_DIRECT_URL | Owner/migration connection for hospital_db, direct endpoint |
| NEON_POOLED_URL | Runtime pooled endpoint for the same database |
| NEON_EXPECTED_HOST | Exact direct hostname, copied independently from the correct Neon Console project/branch |
| NEON_EXPECTED_BRANCH_ID | Server-verified branch ID pinned during Phase 4.1; confirm its production name in Console |
| NEON_PROJECT_ID, NEON_ORG_ID, NEON_BRANCH, NEON_DATABASE | Supplied target metadata |
| NEON_CREDENTIALS_FILE | `secrets/neon/credentials.json` |

The importer pins the configured hostname, database, region and logical target; it cannot derive a Neon project ID from an opaque endpoint hostname. You must independently confirm the host belongs to this project's production branch. Both direct and pooled URLs must match that endpoint. Connection strings are never printed, passed in argv, committed or written into application environment files. Error output omits driver messages and record values.

Phase 4.1 additionally verified Neon's server-reported project/branch IDs. The importer
now compares both server IDs to the approved project and the privately pinned branch
before executing any schema SQL. The runtime pooled URL is already configured privately;
do not replace it with an owner-role pooled URL or overwrite the existing cloud config.

## Exact commands — preparation only now

From the repository root, these commands are offline:

```powershell
node scripts/neon/prepare-base.mjs
node scripts/neon/import.mjs --plan
node --test tests/neon-preparation.test.mjs
```

Credentials have already been generated. Only if the private file is missing, run `node scripts/neon/prepare-credentials.mjs`; it will refuse to overwrite an existing file.

## Exact import command — only after separate approval

First create a separate configuration without overwriting any existing file:

```powershell
if (Test-Path -LiteralPath .env.neon.local) { throw 'Cloud configuration already exists; review it privately.' }
Copy-Item -LiteralPath deployment/neon/.env.neon.example -Destination .env.neon.local
$taskCloudUser = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
icacls.exe .env.neon.local /inheritance:r /grant:r "${taskCloudUser}:F" '*S-1-5-18:F'
```

Fill the private placeholders in your editor using the Neon Console. Do not run commands that echo URLs. Then, **only after approval to connect and migrate**:

```powershell
node scripts/neon/import.mjs --apply --confirm-project mute-glitter-75249598 --config .env.neon.local
```

This single command validates the target is PostgreSQL 16/hospital_db and empty, applies the files in the documented order, and seeds synthetic records. Do not run the seed directly with psql: it requires private transaction-local credential parameters. No Vercel deployment or scheduling activation is part of this command.

## Neon CLI review

The CLI is optional: existing pg and the private import tool are sufficient. For this already-created project, do not run init/bootstrap/create-app, install an ORM or serverless driver, replace authentication, enable Neon Auth/Data API/Functions, or run CLI environment-sync commands that could overwrite local files.

If terminal access is wanted later, current official instructions use `npm.cmd install --global neon`, `neon --version`, and browser-based `neon login`. `neonctl` is a compatibility alias. These have **not** been run. To retrieve a URL later, capture command output into a private variable instead of printing it:

```powershell
$taskNeonDirect = neon connection-string production --project-id mute-glitter-75249598 --database-name hospital_db --ssl verify-full
$taskNeonPooled = neon connection-string production --project-id mute-glitter-75249598 --database-name hospital_db --ssl verify-full --pooled
```

Never display those variables or save terminal transcripts containing them. Console copy/paste into the ignored private config is simpler. No Neon API key is required by the application.

References: [CLI quickstart](https://neon.com/docs/cli/quickstart), [connection-string command](https://neon.com/docs/cli/connection-string), [schema-only migration](https://neon.com/docs/import/migrate-schema-only).

## Pool and future Vercel configuration

The application keeps pg, verified TLS, the existing local DB_* fallback, a shared five-connection pool, 10-second connection timeout and 35-second client query timeout. Vercel's lifecycle helper releases idle pooled connections before suspension. Cloud URLs have unsupported startup settings removed; PgBouncer can reject startup `statement_timeout`. The compatibility SQL instead configures a 30-second database default and Europe/Istanbul timezone. Local direct development keeps its original server timeout. No new driver or authentication system is needed.

Manual actions before a later deployment:

- Confirm production branch, PostgreSQL 16, hospital_db and Frankfurt endpoint metadata in the Console; confirm the application schema is empty.
- Select the migration owner and review runtime-role privileges. Prefer a dedicated runtime LOGIN with only CONNECT, schema USAGE, application table SELECT/INSERT/UPDATE/DELETE and sequence USAGE/SELECT; do not give it schema creation or role-management privileges. Have the owner apply/review those grants separately before using that runtime URL. Neon role membership must be checked; an owner/superuser-like role is not least privilege.
- Configure Vercel's DATABASE_URL with the pooled runtime URL, never the direct migration URL. Keep private migration config local.
- Configure APP_URL, SESSION_SECRET, ADMIN_USERNAME, ADMIN_PASSWORD_HASH, CRON_SECRET, GEMINI_API_KEY, GEMINI_MODEL and SMTP settings privately. Use DEMO_MODE=true and the primary seed IDs; set DEMO_PDF_HASH to the approved fixture hash. No local .env replacement is needed.
- Review the data and perform final synthetic-only staging checks after approved import. No real clinical data may enter the demo.
- Scheduling remains inactive. Credential rotation/history review from earlier phases still applies.

References: [Neon pooled startup restrictions](https://neon.com/docs/connect/connection-errors#unsupported-startup-parameter), [Vercel pool lifecycle](https://vercel.com/docs/functions/functions-api-reference/vercel-functions-package).

## Offline validation

`scripts/neon/validate-offline.mjs` creates a new temporary PostgreSQL 16 cluster under `.next`, binds a kernel-selected high loopback port, and stops it afterward. It cannot read a cloud config, connect to Neon, or use port 5432/the original cluster. It tests the actual SQL files, synthetic seed, real row-lock concurrency, cancellation/history, reminder deduplication, profile/session/portal queries and rate limits. Only synthetic fixture rows are present. Results are in `offline-validation.json`; scratch files remain ignored and the server is stopped. This supplements the mocked functional/security tests; remote Neon permissions, TLS and PgBouncer behavior still require later approved validation.
