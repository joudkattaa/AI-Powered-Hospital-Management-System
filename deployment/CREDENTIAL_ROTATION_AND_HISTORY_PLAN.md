# Credential rotation and Git-history cleanup plan — not executed

The audit scans reachable Git object history, current HEAD, working tracked files and
untracked nonignored text, using credential patterns and known private-secret matching.
Only filenames, blob IDs, categories and line numbers are recorded in
neon/secret-audit.json. Values are never printed. This is a bounded audit, not proof that
every possible credential has been detected. Unreachable objects, external clones,
hosting caches and existing logs require separate review.

Confirmed finding: literal SMTP password in the committed password-reset route,
app/api/auth/sifre-unuttum/route.ts, including an older historical version. The working
source uses environment variables and does not contain that literal. Private env and
secrets files are ignored; no credential rotation or history rewriting was performed.

## Rotation first

1. Privately revoke the historical SMTP app password at its provider. Treat it as
   compromised even if the repository was never intentionally public. Do not reproduce
   it in commands, issue text or reports. Review provider account access/activity.
2. Generate a replacement only if mail is required; enter it privately in the intended
   environment. Do not overwrite .env or .env.local during this task. Do not send a real
   test email without approval.
3. Check whether any database credential, Gemini key or other secret was reused or
   exposed in prior exports, screenshots, shell transcripts or repository hosting. Rotate
   every affected credential; do not claim all keys are compromised based only on a
   credential-pattern finding. Review secret-audit.json privately for affected paths.
4. If database credentials need rotation, rotate owner and runtime roles separately,
   update their private configurations, test verified TLS/runtime permissions, then
   invalidate old connections. Keep owner credentials out of application deployment.
5. Use independent production session/cron secrets. Rotate admin credentials if shared
   publicly. Store private demo login details only in the ignored credentials file.

## History cleanup after explicit approval

The current working tree contains substantial user work. Do not reset, stash, discard,
commit, rebase or force-push it automatically. History rewriting changes commit IDs and
must be separately approved and coordinated with any collaborators/remotes.

1. Inventory local refs, tags, remote tracking refs and hosting exposure without printing
   remote credentials. Create a private, access-restricted backup after approval; such a
   backup still contains compromised history and must never be uploaded publicly.
2. Perform cleanup in a **separate disposable clone**, preserving the original working
   tree and all user changes. Use a reviewed git-filter-repo replacement operation with
   exact secret matches kept in a private replacement file. Do not pass secrets in argv
   or delete the whole route: preserve application history where feasible.
3. Scan every rewritten ref and the intended final publish tree. Scan again after the
   reviewed application changes are committed by an authorized person. Verify builds,
   tests and .gitignore protections. Removing a secret from the newest source alone does
   not remove earlier commits.
4. If ever pushed, coordinate replacement of affected remote refs, hosting cache/PR
   cleanup and collaborator re-clones using the host's sensitive-data removal procedure.
   No force-push is authorized in this phase. Rotation remains mandatory even after
   rewriting; copies may persist outside the repository.
5. Remove private replacement material/backups only under an explicit retention/deletion
   decision. Never auto-delete the original repository, patient database or user files.

Publication remains blocked until credential revocation is confirmed and the approved
history-remediation/publish strategy is complete. No Git state was rewritten here.
