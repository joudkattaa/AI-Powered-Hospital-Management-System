# Vercel environment checklist — prepared, not deployed

Configure values privately in Vercel project settings. Never paste connection strings,
passwords, hashes, tokens or API keys into source, Git, PR text or chat. No secret uses
NEXT_PUBLIC_. Set production and preview scopes deliberately; never point mutation
tests or previews at the production demo database.

| Variable | Production requirement | Preview/staging requirement |
| --- | --- | --- |
| DATABASE_URL | Neon production **pooled** URL using hospital_app_runtime | Separate staging-branch pooled runtime URL |
| APP_URL | Exact public HTTPS origin, no path/query/trailing route | Exact preview HTTPS origin; configure per deployment |
| SESSION_SECRET | Independent random value, at least 32 characters | Separate random value; never reuse production secret |
| ADMIN_USERNAME | Private admin username | Private staging admin username |
| ADMIN_PASSWORD_HASH | bcrypt hash, cost 12 or higher; no plaintext password | Hash matching private staging credentials |
| DEMO_MODE | `true` | `true` for public previews |
| DEMO_PATIENT_ID | Primary synthetic patient ID from approved import (currently 1) | Primary synthetic ID in that branch |
| DEMO_DOCTOR_ID | Primary approved synthetic doctor ID (currently 1) | Primary approved synthetic doctor ID in that branch |
| DEMO_PDF_HASH | SHA-256 of exact public/demo/synthetic-lab.pdf bytes | Hash of the same approved fixture |
| GEMINI_API_KEY | Restricted, rotated if exposed; confirm billing/quota controls privately | Separate key/project preferred; free-tier verification before agent generation |
| GEMINI_MODEL | Supported text/PDF-capable generateContent model; gemini-2.5-flash was listed and the user manually verified AI | Tested model in that key's project |
| GEMINI_FALLBACK_MODELS | Optional comma-separated available models; leave empty if untested | Same constraint |
| GEMINI_TIMEOUT_MS | `20000` (supported range 1000–20000) | `20000` |
| SMTP_HOST | Approved provider, if configuring mail; no real delivery test performed | Leave unset unless explicitly testing a safe sink |
| SMTP_PORT | `465` for TLS or `587` with required STARTTLS | Same encrypted transport requirements |
| SMTP_USER | Private provider account | Private test account if required |
| SMTP_PASSWORD | Newly rotated app password/credential | Separate safe test credential |
| EMAIL_FROM | Approved sender identity | Synthetic/test sender |
| CRON_SECRET | Independent random value, at least 32 characters, even though scheduling remains inactive | Separate secret; no automatic schedule |

Public DEMO_MODE blocks registration, profile/account changes and password resets.
SMTP is not needed to exercise those blocked public demo paths. Configure the full
SMTP group together before any later non-demo email workflow; never bypass TLS.

Do **not** configure local DB_USER/DB_PASSWORD/DB_HOST/DB_PORT/DB_NAME when DATABASE_URL
is supplied. Never upload .env/.env.local/.env.neon.local, secrets/, migration-owner
NEON_DIRECT_URL, NEON_STAGING_DIRECT_URL, NEON_API_KEY, staging-cloud.json, test mail,
STAGING_CAPTURE_MAIL, NODE_OPTIONS preload hooks or ai-usage-approval.json to Vercel.
Vercel supplies NODE_ENV and VERCEL; do not override them to bypass demo enforcement.

Platform settings: repository root is this Next.js application; Node 24.x per package
engines; npm ci; npm run build; Next.js output auto-detection. vercel.json prepares
Frankfurt (fra1) API execution and 90-second duration. Verify plan support before launch.
The request guard limits multipart bodies to 3.5 MB; preserve it. No filesystem-backed
uploads or captured mail belong in serverless production. No crons are configured.

Before a separately approved deployment: revoke exposed credentials, complete reviewed
history cleanup, audit the exact commit to publish, verify environment scopes, check
DEMO_MODE and synthetic account IDs, then run HTTPS cookie/CSRF/login smoke tests.
Production must use Secure HttpOnly cookies; loopback development intentionally uses
development cookie behavior and is not evidence of HTTPS production cookie deployment.

Private staging credentials: secrets/neon/credentials.json. Local staging configuration:
secrets/neon/staging.env. Production configuration must be entered privately, not copied
wholesale from staging. Changing SESSION_SECRET invalidates cookies; changing the admin
hash invalidates existing admin sessions. Redeploy only after explicit approval.
