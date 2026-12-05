# Phase 6: isolated Git-history remediation

Completed locally, without push or deployment. The original repository, its refs, working files and private configurations were verified unchanged. No local or Neon database was connected to during cleanup.

## Backup and isolated result

The restricted folder secrets/history-remediation contains backup/repository.git (independent mirror without hardlinks), backup/working-tree (all source/private files excluding dependencies/build output), and a SHA-256 manifest plus original Git status. The backup intentionally contains retired secrets and private records/configuration if present in original files; never publish or deploy it. Access is restricted to the workspace owner and SYSTEM.

The cleaned working copy is secrets/history-remediation/cleaned. It has no remote configured. Five legitimate commits retain authors, timestamps, messages and topology; affected IDs changed. Five historical blobs were sanitized for SMTP, local PostgreSQL and retired client-side admin credentials. Internal agent snapshot refs and remote-tracking refs were removed only from the cleaned clone, then its reflogs/obsolete objects were pruned. The original refs are untouched. No new application commit was created.

All 111 application/UI/assets files are byte-identical to the original working source. Current work remains uncommitted in the cleaned clone, including prior security/deployment changes. The rewritten historical HEAD alone is not the release-ready application: review and commit the preserved working changes only after approval.

## Scan and exclusions

All 151 reachable historical blobs were scanned for the identified retired credentials, current private-secret matches, key/token signatures and prohibited private paths. No findings remained. Twelve private files were excluded from the clean working copy; private env files, secrets/, credential stores and binary data dumps are not tracked. Added .pgpass, pgpass.conf, *.dump, *.backup and *.bak ignore rules in the clone only. The original ignore file is unchanged. Safe .env.example templates remain includable.

No patient/doctor record export was found. Schema-only SQL is retained as deployment/test DDL, along with explicitly synthetic seed SQL and the synthetic laboratory PDF. These are intentional project artifacts, not a data-bearing database backup. The schema-only export passed the strict DDL/literal allowlist. UI images remain intact. The scan cannot establish absence of secrets in external clones, hosting caches, screenshots or unreachable external backups.

## Validation

- All 64 automated tests passed after cleanup.
- Project-wide ESLint: zero errors/warnings.
- TypeScript and syntax checks passed.
- Production build passed with outbound database/AI/mail services blocked.
- An initial test/build concurrency collision involved a temporary .next file; a full rerun after build passed without suppressions or code changes.
- Next.js warned about workspace-root inference because this clone is nested. Move/copy the release checkout outside the original project before publishing and rerun validation there. No original files were changed by this build.

## Next steps ? require further approval

1. Keep the secure backup local. Do not push from the original repository or upload the enclosing project folder.
2. Establish a top-level clean release checkout from this remediated repository and copy its reviewed, uncommitted working changes. Exclude secrets, dependencies, build output and backup directories. Recheck source hashes and rerun validation there.
3. Review git status, git diff and the exact staged file list. Run a staged-content secret/data scan. Only then approve creation of a release commit containing the preserved current application. No commit was authorized/executed here.
4. Prefer a new empty private GitHub repository. After separate push approval, add its credential-free HTTPS remote and push only the reviewed release branch. Never use git push --mirror and never push the backup/original clone.
5. If replacing an existing published repository, separately approve coordinated branch/tag replacement and any force-with-lease operations. Request host cache/PR cleanup and collaborator re-clones where necessary. Do not execute a blanket force push. Credential retirement still matters even after cleanup.
6. Before Vercel: privately configure deployment/VERCEL_ENVIRONMENT_CHECKLIST.md, using the pooled production runtime role only, DEMO_MODE=true, synthetic IDs/PDF hash, exact HTTPS APP_URL, independent session/admin/cron secrets and reviewed Gemini quota/billing settings. Do not upload migration-owner URLs or local test hooks.
7. After separate deployment approval, import only the clean GitHub release repository into Vercel, verify Node 24/Next.js/Frankfurt configuration, deploy, then perform HTTPS cookie/CSRF/auth/AI smoke tests with synthetic data. Scheduling remains inactive.

User reports Gmail App Passwords list empty; no active historical Gmail app password is identified. Local PostgreSQL rotation was completed earlier. Historical admin credentials remain retired. No literal Gemini key was found in reachable source/history. Never paste credential values into GitHub/Vercel issue text or chat.
