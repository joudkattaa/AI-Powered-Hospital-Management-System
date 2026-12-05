# Hospital Appointment Management System

A software engineering graduation project that combines patient scheduling, clinical workflows and hospital administration in a multilingual Next.js application. The public demonstration is designed for **synthetic data only**.

> Educational portfolio project. AI output is a demonstration aid, not a diagnosis or a substitute for professional medical care. Do not submit real medical records or personal identifiers to a public demo.

## Features

| Portal | Capabilities |
| --- | --- |
| Patient | Secure login/logout, profile management, hospital and doctor discovery, availability, appointment booking/cancellation, appointment history, notifications, consultation notes, symptom assistance and laboratory PDF analysis |
| Doctor | Approval-controlled access, availability management, appointment status updates, consultation notes, notifications, AI report drafting and medical translation |
| Administrator | Server-authenticated administration, doctor approval and hospital assignment, hospital creation and management |

The interface includes Turkish, Arabic and English translations, responsive layouts, light/dark themes and animated interactions. Public demo mode restricts account changes, text input and documents to approved synthetic examples; these restrictions intentionally differ from normal private development workflows.

## Architecture

```text
Browser: React UI + translations + animations
                     |
Next.js App Router: pages and server API routes
                     |
       Authentication / CSRF / role and ownership checks
              |                         |
      PostgreSQL via pg          Server-only integrations
      sessions + rate limits     Google Gemini / SMTP
      appointments + records
```

The deployment target is the entire Next.js application on Vercel, PostgreSQL on Neon, and existing AI features through Google Gemini. No separate backend service is required. SQL migrations are explicit; the application uses the existing `pg` driver rather than an ORM.

Booking and cancellation use PostgreSQL transactions. Slot claims and uniqueness constraints prevent concurrent double-booking while preserving appointment history and notifications. Dates and overdue status calculations use Europe/Istanbul consistently.

## Technology stack

- Node.js 24.x, Next.js 16.1.6, React 19 and TypeScript
- Tailwind CSS, Radix UI, Framer Motion and Lucide icons
- PostgreSQL 16 and `pg` connection pooling
- `iron-session`, bcrypt password hashes and database-backed session revocation
- `@google/genai`, Nodemailer, Leaflet/React Leaflet
- PDF analysis and export utilities, including PDF.js, pdf-lib and jsPDF
- ESLint and Node's test runner with synthetic fixtures and mocked providers

## Security and demo safeguards

- Server-side authentication with encrypted HttpOnly session cookies; Secure cookies in production, SameSite restrictions, expiration and revocation.
- Explicit patient/doctor/admin authorization, resource ownership checks, approved-doctor enforcement and exact-origin CSRF checks.
- Shared PostgreSQL rate limits suitable for multiple serverless instances.
- Hashed, expiring, single-use reset tokens with generic responses to reduce email enumeration.
- Sensitive response-field filtering and server-only database, mail and Gemini configuration.
- Verified TLS for cloud PostgreSQL, bounded pooling/timeouts and Vercel pool lifecycle handling.
- Strict PDF size/type/signature checks; public demo accepts only the approved sample's exact hash.
- Bounded AI retries and timeouts. Failed medical analysis returns an error rather than a successful or reassuring urgency result.
- Public Vercel production requires `DEMO_MODE=true`; local workflow-test configuration is rejected on Vercel.

This is a graduation project, not a claim of clinical validation, regulatory compliance or production medical-system certification.

## Repository layout

```text
app/                 Portal pages and API route handlers
components/          Shared interface components
context/ hooks/      Language, theme and browser-state handling
lib/                 Database, security, scheduling, AI and demo policies
migrations/          Security, reliability and demo migrations
public/demo/         Approved synthetic laboratory PDF
scripts/             Offline checks and guarded preparation tools
 tests/              Functional, security and deployment-preparation tests
 deployment/         Schema preparation, environment checklist and validation notes
```

## Local setup

1. Install Node.js 24.x and PostgreSQL 16, then run:

   ```sh
   npm ci
   ```

2. Create a private environment file without overwriting one you already use:

   ```sh
   cp .env.example .env.local
   ```

   On PowerShell, use `Copy-Item .env.example .env.local` only after confirming `.env.local` does not exist. All example values are placeholders. Never commit the private file.

3. Provision a **new, isolated synthetic database**, never an existing patient database. Review the schema and migrations in this order:

   - `deployment/neon/000_base.sql`
   - `migrations/001_security.sql`
   - `migrations/002_reliability.sql`
   - `migrations/003_demo.sql`
   - `deployment/neon/004_compatibility.sql`
   - `deployment/neon/005_synthetic_seed.sql`
   - `deployment/neon/006_runtime_grants.sql` for the reviewed Neon runtime role

   These files are not a generic automatic upgrade. Some contain explicit database/project/branch guards. Review them for your own isolated target before execution. The schema-only reference contains DDL, not patient records. The seed requires private transaction-local password-hash parameters; do not execute it blindly with psql.

4. Configure database access using **one** approach:

   - Local PostgreSQL: leave `DATABASE_URL` empty and configure `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`, `DB_NAME`.
   - Neon: set `DATABASE_URL` to the pooled URL of a least-privilege runtime role. Keep direct owner URLs in separate private migration configuration.

5. Configure `APP_URL`, a random `SESSION_SECRET` of at least 32 characters, private `ADMIN_USERNAME`, bcrypt `ADMIN_PASSWORD_HASH` and an independent `CRON_SECRET`. For synthetic account preparation, `node scripts/neon/prepare-credentials.mjs` creates an ignored private credentials file and refuses to overwrite an existing one; it does not provision database records by itself.

6. For a public-style local demo, set `DEMO_MODE=true`, the imported synthetic `DEMO_PATIENT_ID`/`DEMO_DOCTOR_ID`, and `DEMO_PDF_HASH`. Obtain the sample hash with PowerShell:

   ```powershell
   (Get-FileHash public/demo/synthetic-lab.pdf -Algorithm SHA256).Hash.ToLowerInvariant()
   ```

7. Optional services: configure `GEMINI_API_KEY`, an available `GEMINI_MODEL` and optional fallback models for AI; configure the complete SMTP variable group for approved private email workflows. Missing AI configuration fails safely. Do not send paid AI requests or real emails without checking authorization, billing and quotas.

8. Start local development:

   ```sh
   npm run dev
   ```

   Open http://localhost:3000. Generated demo credentials must be viewed privately in your own ignored credentials file; no shared passwords are included in this repository.

Existing Neon preparation scripts are pinned to the original project's reviewed target. They are reference tooling, not permission to connect to or modify that database. The port-3100 staging launcher additionally requires separately verified private branch configuration; it is not a substitute for the setup above.

## Validation

Run the build separately from tests: the build manages `.next`, which some tests use for temporary synthetic configuration.

```sh
npm run check:build
node --test tests/*.test.mjs
npx eslint . --max-warnings 0
npx tsc --noEmit --incremental false
npm run check:syntax
```

`check:build` supplies synthetic service settings and blocks outbound database, SMTP and AI access. Automated tests use synthetic fixtures and mocked providers; they do not require private keys. Live staging scripts require explicit isolated configuration and must never be redirected to a production database.

Validation before release: 64 automated tests, project-wide lint, TypeScript and blocked-service production build. Prior isolated staging covered persistent sessions, role/ownership checks, password-reset capture, hospital approval, appointment transactions and 20 concurrent booking attempts producing one success and 19 conflicts. AI functionality was also manually verified by the project owner; free-tier billing is not inferred from that verification. See release validation evidence for the results of the current checkout.

## Deployment preparation

See [the Vercel environment checklist](deployment/VERCEL_ENVIRONMENT_CHECKLIST.md). Production and preview scopes must use separate runtime credentials and appropriate database branches. Public production requires HTTPS `APP_URL`, protected demo mode and synthetic fixtures. No migration-owner URLs, private environments, captured mail, backups or workflow-test hooks belong in Vercel configuration.

`vercel.json` prepares Next.js builds, Frankfurt execution and bounded API duration. **Scheduled reminders are inactive**; the cron example is documentation only. Database preparation, repository publishing, deployment and schedule activation are separate reviewed actions.

## Current limitations

- Synthetic demonstration only; no real patient data is distributed.
- External AI availability, output quality and quotas depend on the provider.
- SMTP delivery requires an approved sender and private configuration.
- Browser/device coverage is partial; deployment requires HTTPS cookie/CSRF smoke tests.
- A role-based shared runtime database connection relies on server authorization; database credentials must remain server-only.

The application source, layout, animations and existing workflows are preserved. This release preparation does not activate hosting or external services.
