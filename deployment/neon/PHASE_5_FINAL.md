# Phase 5 final assessment

User verification: the project owner manually tested the staging website and confirmed
AI functionality works. This is recorded as **manual user verification**, without
claiming the agent independently verified each live Gemini feature, its billing tier or
provider quota. No additional Gemini inference requests were made during finalization.
Free-tier-only billing remains unverified, so the automated staging launcher continues
to block live generation. Do not infer billing status from model-list availability.

## Isolation and functionality

Staging branch phase-5-staging is br-frosty-wave-bhm8vzw0 in project
mute-glitter-75249598, distinct from production br-round-cloud-bhzdddak. Verified TLS
and server-reported identities protect staging operations. The user confirmed branch
parentage in Console. Production demo records and the original local database were
not mutated. .env and .env.local were not overwritten. Existing UI/design/translations
remain intact. No commits, pushes, scheduler activation or Vercel deployment occurred.

The full staging workflow suite previously passed 60 live HTTP/database checks:
patient/doctor/admin login/logout, PostgreSQL sessions, replay/tamper/expiry rejection,
roles/ownership, availability, booking/cancellation/rebooking/history, consultation
notes/notifications, hospital creation and doctor approval. Twenty simultaneous booking
requests produced one committed appointment and nineteen conflicts. Password-reset
tests captured synthetic mail locally, verified hashed/expiring/single-use tokens, and
sent no real emails. The secondary patient's original synthetic hash was restored.
An additional four-check live approval test verified canonical hospital city/name/ID.

Protected DEMO_MODE was restored and the 35-check live demo-safety suite passed again
during finalization. It rejects secondary accounts, registration, password-reset
submissions, profile changes, doctor reassignment, arbitrary hospital submissions,
unapproved medical text, cross-demo-doctor booking and non-allowlisted PDFs. The approved
PDF reaches the blocked-provider error path safely rather than returning a false result.
All 13 protected patient/doctor/admin page routes rendered successfully. Reminder access
without the scheduler secret remains rejected; scheduling stays inactive.

Browser evidence from earlier Phase 5 turns: patient login/logout/dashboard/booking
method screens, doctor login/dashboard/availability screen, desktop and narrow-window
doctor layout. Browser console/network inspection and every remaining visual interaction
were not comprehensively completed because Computer Use stopped. The user then reported
manual site/AI verification. This finalization intentionally used **no Computer Use**.

## Fixes and safeguards

- lib/security/api.ts rebuilds framework requests from URL/method/headers/body, fixing
  the real Next.js login failure while preserving CSRF, body limits and authorization.
- app/api/admin/doctors/route.ts updates hospital_id with the selected hospital's name
  and canonical city, rather than leaving a stale foreign key or trusting a supplied city.
- next.config.ts keeps nodemailer external so the isolated test transport captures
  reset mail without invoking a bundled independent SMTP transport.
- Local-only workflow mode requires a verified child branch and loopback binding.
  start-staging.mjs refuses VERCEL or production execution before reading private config.
  Application demo enforcement also rejects STAGING_CAPTURE_MAIL on Vercel and fails
  closed if public production is configured without DEMO_MODE=true.
- Staging tests, email capture, secret audit and sanitized evidence are under
  scripts/neon and deployment/neon; private connections/mail stay under ignored secrets/.
- vercel.json prepares Next.js/npm/Frankfurt/90-second API execution with no cron entries.

## Verification and evidence

- Final automated suite: **64 passed, zero failed** (all eight existing test files).
- Final project-wide ESLint: **zero errors/warnings**.
- Final TypeScript --noEmit: passed; syntax diagnostics: zero.
- Final production build: passed, 48 routes generated, with external services blocked.
- Live protected demo: **35 checks passed**; staging workflow: **60 passed**; focused
  hospital approval: **4 passed**. Latest workflow corrections have regression tests.
- Evidence: staging-api-results.json, staging-approval-results.json,
  demo-safety-results.json, staging-branch.json, secret-audit.json and final-checks.json.

The secret audit confirms historical/HEAD SMTP credential exposure; working application
source is clean. Rotation plus separately approved history cleanup is required before
publication. The audit is intentionally value-free. See ../CREDENTIAL_ROTATION_AND_HISTORY_PLAN.md.

## Deployment handoff and blockers

Complete environment checklist: ../VERCEL_ENVIRONMENT_CHECKLIST.md. It covers pooled
runtime URLs, environment scopes, exact HTTPS APP_URL, session/admin secrets, Gemini,
SMTP, independent scheduler secret and synthetic demo controls, plus settings that must
never be uploaded. No separate backend or driver/authentication replacement is needed.

Remaining blockers: revoke historical SMTP credential; approve/complete the history
cleanup or other reviewed clean-publication strategy; configure private Vercel variables
and HTTPS origin; confirm provider billing/quota controls; and perform post-deployment
HTTPS cookie/CSRF smoke tests only after deployment is separately authorized. Comprehensive
browser console/network and device coverage remains a stated validation limitation.

Local inspection URL: http://127.0.0.1:3100. The server is left in protected demo mode;
launch command is node scripts/neon/start-staging.mjs --start. Private demo credentials:
secrets/neon/credentials.json (admin.username/admin.password and patient/doctor passwords).
Never paste that file into chat. Staging configuration is secrets/neon/staging.env.

Phase 5's available validation and preparation are finalized with the above explicit
manual evidence and deployment blockers. This is not approval to publish or deploy.
