import fs from 'node:fs';
import crypto from 'node:crypto';

export const tables = ['appointments', 'cities', 'doctor_availabilities', 'doctor_notifications', 'doctors', 'hospitals', 'notifications', 'patients'];
export const exportPath = 'deployment/hospital_schema_only.sql';

export function inspectExport() {
  const sql = fs.readFileSync(exportPath, 'utf8');
  const literalAllowlist = new Set(['UTF8', 'search_path', '', 'Bekliyor', 'Normal', 'PENDING', ...tables.map(t => `public.${t}_id_seq`)]);
  const literals = [...sql.matchAll(/'((?:''|[^'])*)'/g)].map(m => m[1]);
  const checks = {
    copy: !/^\s*COPY\b/im.test(sql), dataBlocks: !/^\\\.$/m.test(sql),
    recordWrites: !/^\s*(INSERT|UPDATE|DELETE|TRUNCATE)\b/im.test(sql),
    credentials: !/postgres(?:ql)?:\/\/|AIza[\w-]{20,}|-----BEGIN .*PRIVATE KEY|\bPASSWORD\s*['"]|[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(sql),
    knownLiteralsOnly: literals.every(value => literalAllowlist.has(value)),
    noPsqlCommands: !/^\\/m.test(sql), noExecutableFunctions: !/^\s*(?:DO\b|CREATE\s+(?:FUNCTION|PROCEDURE|TRIGGER|EXTENSION)\b)/im.test(sql),
  };
  if (Object.values(checks).some(ok => !ok)) throw new Error('Schema export failed the safety allowlist; details withheld.');
  const statements = sql.split('\n').filter(line => !line.trim().startsWith('--')).join('\n').split(';').map(s => s.trim()).filter(Boolean);
  if (!statements.every(statement => /^(SET\s|SELECT pg_catalog\.set_config\(|CREATE (TABLE|SEQUENCE) public\.|ALTER (TABLE ONLY|SEQUENCE) public\.)/i.test(statement))) throw new Error('Unexpected export statement; review privately.');
  const ddl = statements.filter(statement => /^(CREATE|ALTER)\b/.test(statement));
  const actual = [...sql.matchAll(/^CREATE TABLE public\.(\w+) \(/gm)].map(m => m[1]).sort();
  if (JSON.stringify(actual) !== JSON.stringify([...tables].sort())) throw new Error('Unexpected schema objects.');
  return { sql, ddl, checks, sha256: crypto.createHash('sha256').update(sql).digest('hex'), tableCount: actual.length };
}

export function renderBase(audit = inspectExport()) {
  const sql = `-- Derived only from the verified schema-only export. No row data or ownership changes.\n-- Source SHA-256: ${audit.sha256}\n-- Empty PostgreSQL 16 database only; do not run against the original local database.\nBEGIN;\nSET LOCAL search_path = public, pg_catalog;\nDO $guard$ BEGIN\n  IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema='public' AND table_name IN ('patients','doctors','appointments')) THEN\n    RAISE EXCEPTION 'Import requires an empty application schema';\n  END IF;\nEND $guard$;\n\n${audit.ddl.join(';\n\n')};\nCOMMIT;\n`;
  return sql;
}

export function prepareBase() {
  const audit = inspectExport();
  const sql = renderBase(audit);
  fs.mkdirSync('deployment/neon', { recursive: true });
  fs.writeFileSync('deployment/neon/000_base.sql', sql);
  return { sha256: audit.sha256, tableCount: audit.tableCount, checks: audit.checks };
}
