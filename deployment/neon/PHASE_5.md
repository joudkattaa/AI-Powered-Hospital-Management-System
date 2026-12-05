# Phase 5 historical preparation notes

**Superseded by [the final Phase 5 assessment](PHASE_5_FINAL.md).** The notes below
describe the earlier blocked preparation state, not current staging status.

This phase is **not complete**. No staging branch has been created and no staging
server has been started. The previous staging file still contains a production URL;
the launcher now refuses that configuration before starting the application. No
production demo records or original local database records were changed.

## Completed preparation and checks

- Prepared `vercel.json`: Next.js, npm ci/build, Frankfurt region and 90-second API
  function duration. There are no cron entries; reminders remain inactive. Node 24
  remains selected by the existing package engines. Nothing was deployed.
- Added staging isolation checks rejecting the production branch, incorrect parent
  metadata, mismatched endpoints and owner-role application connections.
- Prepared `scripts/neon/provision-staging-branch.mjs`. With private Neon API access,
  it verifies the project and creates/finds `phase-5-staging` as a child of the approved
  production branch. It uses the existing pg driver and authentication system, verifies
  the staging endpoint, saves private staging connection configuration under secrets/,
  and repoints only the isolated staging environment. It does not reset production.
- Privately copied the existing Gemini key from .env.local to the ignored staging file.
  The original .env.local was read, never overwritten. A models.list metadata request
  succeeded and advertised 19 generateContent-capable Gemini models; gemini-2.5-flash
  was selected. Metadata availability does not guarantee successful generation or
  free-tier eligibility. No inference requests or medical inputs were sent.
- Live Gemini generation remains blocked by the launcher until the user confirms
  billing is disabled or approves a bounded usage budget. No approval record exists yet.
- All 60 automated tests passed. The scheduling test now checks for absence of active
  cron entries rather than requiring the deployment configuration file to be absent.
- Project-wide ESLint passed with zero errors/warnings; TypeScript passed; syntax
  diagnostics were zero.
- Production build passed with external services blocked. No application UI/source
  behavior was changed in this phase.

## Required private input

SQL connection credentials cannot create Neon branches. The browser access host is
unavailable and native browser controls did not reliably target the intended controls,
so no branch-creation action was submitted through the Console.
One mis-targeted browser click added a Neon Console bookmark; browser automation was
stopped rather than attempting further changes through unreliable controls.

Privately add `NEON_API_KEY` to `.env.neon.local`, then tell the assistant it is ready.
Do not paste the key into chat. Alternatively, manually create a child branch named
`phase-5-staging` from production and privately add its owner direct connection as
`NEON_STAGING_DIRECT_URL`. Keep the original production connection entries intact.

Then the authorized provisioning command is:

```powershell
node scripts/neon/provision-staging-branch.mjs --apply --confirm-project mute-glitter-75249598
```

Also confirm that the Gemini key's billing is disabled (free-tier requests only), or
approve a small budget before live AI generation. Model listing itself made no generation
calls. No real email delivery is authorized.

## Pending validation

After staging isolation is verified: configuration check, local server start, real
browser/API portal flows, persistent database sessions, mutations/concurrency,
password-reset behavior with captured mail, responsive layouts, navigation and browser
console/network checks. These have **not** been reported as passing. Write tests must
never be redirected to production to bypass the missing staging branch.

Planned local URL: `http://127.0.0.1:3100` (not running yet).
Private demo credentials: `secrets/neon/credentials.json`.
Private Gemini/application configuration: `secrets/neon/staging.env`.

No GitHub push, commit, Vercel deployment or scheduler activation occurred.
