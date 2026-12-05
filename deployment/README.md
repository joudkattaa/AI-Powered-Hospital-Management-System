# Phase 3 deployment preparation

No migration or scheduler is active. The application is still a single Next.js application for Vercel, with Neon PostgreSQL and server-only Gemini credentials. Node 24.x is pinned in package.json; the maintained Gemini SDK requires Node 22 or later. Use the same Node major locally and on Vercel.

## Schema information required before provisioning

The repository still has no authoritative base-schema migration. Obtain a **schema-only** PostgreSQL export or the output of `schema-inspection.sql`. Do not export data, take a patient-data dump, or copy local records into the demonstration environment. Review the export privately before sharing it.

Exact types, defaults, identity/sequence definitions, nullability, foreign keys, indexes, triggers, enum definitions, collation and PostgreSQL version remain unverified. Do not recreate identifiers as guessed INTEGER/UUID columns. Date/time storage must be checked carefully: appointment and availability dates must represent Istanbul calendar dates, and times must represent Istanbul wall-clock times. Code casts existing values to date/time explicitly; it does not convert or alter stored records.

Required existing tables and columns, inferred from application queries:

| Table | Required columns |
| --- | --- |
| patients | id, name, tc_no, email, password, phone, birth_date, city, blood_type, reset_token, reset_token_hash, reset_token_expires |
| doctors | id, name, tc_no, email, password, brans, city, hospital, status, reset_token, reset_token_hash, reset_token_expires |
| hospitals | id, name, city, address, latitude, longitude |
| cities | name |
| appointments | id, patient_id, doctor_id, appointment_date, appointment_time, notes, ai_ozet, doktor_notu, status, urgency |
| doctor_availabilities | doctor_id, available_date, available_time, is_booked |
| notifications | id, patient_id, title, message, is_read, created_at |
| doctor_notifications | id, doctor_id, title, message, link, is_read, created_at |

The application expects generated IDs and defaults for notification creation time/read state and unbooked availability. Account identity/email uniqueness and appropriate NOT NULL constraints must be confirmed. Preserve the existing status vocabulary: `PENDING`, `ACTIVE`, `REJECTED` for doctors; `Bekliyor`, `İçeride`, `Tamamlandı`, `İptal Edildi` for stored appointments. `Kaçırıldı` is computed consistently after a 30-minute grace period; terminal states are preserved.

Relationships to verify in the base schema: appointments -> patients/doctors; availability -> doctors; notifications -> patients; doctor_notifications -> doctors. Doctor hospital assignment currently stores the hospital **name**; do not change it to a foreign-key ID without a separate feature migration. Check ID-type compatibility before adding any missing foreign keys. No guessed base-schema DDL is provided.

## Prepared migrations, never executed here

1. `migrations/001_security.sql`: sessions, shared rate limits, hashed reset tokens.
2. `migrations/002_reliability.sql`: unique availability slots, one non-cancelled appointment per slot, profile blood type, reminder receipts and lookup indexes. Receipt column types are copied from the actual appointments table using CREATE TABLE AS, rather than guessed. TEXT is the proposed type only for the new blood_type field; if that field already exists, inspect its actual type first.
3. `migrations/003_demo.sql`: hashes of approved synthetic AI output, with expiry.

Apply only after reviewing the authoritative base schema and creating a separate synthetic database. Existing duplicate slots must be reviewed before creating the unique indexes. These migrations do not delete duplicates or repair records. Existing availability/appointment inconsistencies must be reconciled in the synthetic database before opening the demo. Validate required relationships and defaults there. Run a real PostgreSQL concurrency/rollback integration test in isolated staging before deployment: the automated tests in this phase use simulated row locks, not a real server.

## Synthetic demo setup

Set `DEMO_MODE=true` for public Vercel production; public production fails closed otherwise. Normal local development can leave it false. Use a dedicated synthetic database, never the local database or a restored patient-data dump.

Create synthetic patient/doctor rows after inspecting the real schema, using the fictional identities and notes in `lib/demo/samples.ts`. The identifiers are intentionally not valid national identities. Use independently generated bcrypt password hashes, not committed passwords. The doctor must be ACTIVE and assigned to the synthetic hospital. Create future availability using the doctor portal. Set `DEMO_PATIENT_ID` and `DEMO_DOCTOR_ID` to the resulting IDs. Do not publish admin credentials.

Demo restrictions are server enforced. Registration, password resets, profile/account changes and doctor reassignment are blocked to protect shared accounts. Hospital creation accepts only the provided synthetic hospital fields. Appointment creation/cancellation and doctor notes operate on the synthetic accounts; free text accepts only the sample strings or AI outputs previously generated from approved synthetic inputs. Arbitrary visitor text is rejected before storage or forwarding to Gemini. This cannot prevent a person sending an HTTP payload; it prevents accepting, storing or analyzing unapproved input.

Download `/demo/synthetic-lab.pdf` and use it in the existing upload control. Set `DEMO_PDF_HASH` to SHA-256 of the exact PDF bytes. Other PDFs are rejected in demo mode. `scripts/create-demo-pdf.mjs` regenerates the clearly labeled synthetic fixture without contacting services. Supported notes are in Turkish, English and Arabic in `lib/demo/samples.ts`. No real identifiers, patient histories or documents are required.

Demo output hash rows expire after two days. Arrange database maintenance to delete expired rows from demo_approved_texts, security_sessions and security_rate_limits. The reminder job cleans the security tables; demo hash cleanup remains separate maintenance.

## Gemini and PDF behavior

All four features use the maintained `@google/genai` SDK. Configure `GEMINI_MODEL` to an available text/PDF model and optionally `GEMINI_FALLBACK_MODELS` (comma-separated). There is no assumed retired model default. Availability, output quality and quota must be verified privately using only the sample data before deployment. The legacy SDK was removed.

`GEMINI_TIMEOUT_MS` defaults to 20000 and is capped at 20000. A request has at most three total attempts and a 60-second deadline; the SDK's internal retries are disabled. 429 and credential/input failures are not retried. Timeouts, transient failures and missing model IDs can use configured fallback models. Error responses contain no provider details. Empty/blocked output is an error. Failed PDF analysis is never HTTP 200. Failed triage never becomes a normal-urgency recommendation. Clinical triage output must include department and urgency markers.

PDFs are limited to 3,000,000 bytes; the entire multipart request is limited to 3,500,000 bytes, below Vercel's default 4.5 MB limit. MIME, signature and EOF marker are checked. This is structural validation, not a guarantee that every PDF is safe or parseable. Gemini failures are reported as failures. Original documents are not retained; summaries and notes are stored with appointments. Report downloads remain browser generated.

## Scheduling remains inactive

`vercel.cron.example.json` is deliberately outside the root and is **not** named `vercel.json`. It is a reference only. The daily expression `0 6 * * *` means 06:00 UTC / 09:00 Europe/Istanbul. After separate approval, merge it into a reviewed Vercel configuration and configure `CRON_SECRET`. The endpoint requires `Authorization: Bearer <CRON_SECRET>`. Do not activate it yet. A unique transactional receipt prevents duplicate reminders. No precise minute delivery guarantee is assumed for a free hosting tier.

## Checks

- `npm run test:security`: Phase 2 security tests, adapted to the new SDK and added profile route.
- `npm run test:functional`: concurrency simulation, transactions, reminders, profiles, hospital creation, time boundaries, AI and demo safeguards.
- `npm run check:syntax` and `npx tsc --noEmit --incremental false`.
- `npm run lint`: project-wide lint review; unrelated existing UI diagnostics must be reported rather than hidden.
- `npm run check:build`: production build with synthetic settings and external-service blocking; never use its synthetic build as a deployment artifact.

No dependency lockfile, test, build or migration command implicitly provisions a database or enables scheduling.
