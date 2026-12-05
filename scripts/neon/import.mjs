import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { inspectExport, renderBase } from './schema-tools.mjs';
import { readCloudConfig } from './cloud-config.mjs';
import { target, migrationFiles, seedFile, runtimeGrantsFile } from './plan.mjs';

// Merely running this file never connects. Remote writes require all explicit flags.
const args = process.argv.slice(2);
if (!args.includes('--apply')) {
  inspectExport();
  console.log(JSON.stringify({ mode: 'OFFLINE PLAN ONLY', target, files: [...migrationFiles, seedFile, runtimeGrantsFile] }, null, 2));
} else {
  let client;
  let stage = 'configuration';
  const reportFile = 'deployment/neon/import-result.json';
  const report = { target, startedAt: new Date().toISOString(), result: 'pending', steps: [] };
  let mutationStarted = false;
  try {
    const confirm = args[args.indexOf('--confirm-project') + 1];
    const configFlag = args.indexOf('--config');
    if (!args.includes('--confirm-project') || confirm !== target.projectId || configFlag < 0 || !args[configFlag + 1]) throw new Error('Explicit target confirmation and separate configuration are required.');
    const { config, direct, hostname } = readCloudConfig(args[configFlag + 1]);
    inspectExport();
    if (fs.existsSync(reportFile)) throw new Error('Existing import report requires review; import will not rerun automatically.');
    const expected = fs.readFileSync('deployment/neon/000_base.sql', 'utf8');
    if (expected !== renderBase()) throw new Error('Prepared base does not match the inspected export.');
    const files = [...migrationFiles, seedFile, runtimeGrantsFile].map(file => {
      const sql = fs.readFileSync(file, 'utf8');
      return { file, sql, sha256: crypto.createHash('sha256').update(sql).digest('hex') };
    });
    const credentialsFile = path.resolve(config.NEON_CREDENTIALS_FILE || 'secrets/neon/credentials.json');
    if (!credentialsFile.startsWith(path.resolve('secrets') + path.sep)) throw new Error('Private seed credentials must remain under secrets/.');
    const credentials = JSON.parse(fs.readFileSync(credentialsFile, 'utf8'));
    const roles = ['patient', 'doctor', 'patientExtra', 'doctorExtra'];
    if (!roles.every(role => /^\$2[aby]\$12\$/.test(credentials[role]?.passwordHash || ''))) throw new Error('Prepare bcrypt demonstration credentials before importing.');
    for (const role of roles) if (!await bcrypt.compare(credentials[role].password, credentials[role].passwordHash)) throw new Error('Synthetic credentials do not match their prepared hashes.');
    // No DSN in argv, output, application .env files or driver error messages.
    client = new pg.Client({ connectionString: direct, ssl: { rejectUnauthorized: true, servername: hostname },
      connectionTimeoutMillis: 15000, statement_timeout: 60000, query_timeout: 65000 });
    client.on('error', () => {});
    stage = 'target validation'; await client.connect();
    const { rows } = await client.query("SELECT current_database() AS database, current_user AS role, current_setting('server_version_num')::int / 10000 AS major, current_setting('neon.project_id',true) AS project, current_setting('neon.branch_id',true) AS branch, pg_get_userbyid(datdba) AS owner FROM pg_database WHERE datname=current_database()");
    if (rows[0].database !== target.database || rows[0].major !== target.postgres || rows[0].project !== target.projectId || config.NEON_EXPECTED_BRANCH_ID !== target.branchId || rows[0].branch !== target.branchId || rows[0].role !== 'hospital_db_owner' || rows[0].owner !== 'hospital_db_owner' || !client.connection.stream.encrypted || !client.connection.stream.authorized) throw new Error('Server metadata mismatch.');
    const existing = await client.query("SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','p','v','m','S','f')");
    if (existing.rowCount) throw new Error('Application schema is not empty; import will not overwrite it.');
    report.preflight = { server: rows[0], tls: client.connection.stream.getProtocol(), certificateVerified: true, publicRelations: 0 };
    const record = entry => { report.steps.push({ file: entry.file, sha256: entry.sha256, result: 'committed' }); fs.writeFileSync(reportFile, JSON.stringify(report,null,2)+'\n'); console.log('Committed: ' + entry.file); };
    for (const file of migrationFiles) { stage = file; mutationStarted = true; const entry = files.find(item=>item.file===file); await client.query(entry.sql); record(entry); }
    stage = seedFile;
    await client.query('BEGIN');
    for (const [role, setting] of [['patient', 'patient'], ['doctor', 'doctor'], ['patientExtra', 'patient_extra'], ['doctorExtra', 'doctor_extra']]) {
      await client.query('SELECT set_config($1,$2,true)', [`hospital.seed_${setting}_hash`, credentials[role].passwordHash]);
    }
    await client.query(files.find(item=>item.file===seedFile).sql);
    await client.query('COMMIT');
    record(files.find(item=>item.file===seedFile));
    stage = runtimeGrantsFile;
    await client.query(files.find(item=>item.file===runtimeGrantsFile).sql);
    record(files.find(item=>item.file===runtimeGrantsFile));
    const ids = await client.query("SELECT 'PATIENT' AS role,id FROM patients WHERE tc_no='00000000000' UNION ALL SELECT 'DOCTOR',id FROM doctors WHERE tc_no='00000000001'");
    console.log('Synthetic schema and seed imported. Account IDs only: ' + JSON.stringify(ids.rows));
    console.log('Configure Vercel privately from the prepared credentials. Scheduling remains inactive.');
    report.result = 'passed'; report.finishedAt = new Date().toISOString();
    fs.writeFileSync(reportFile, JSON.stringify(report,null,2)+'\n');
  } catch (error) {
    if (client) { try { await client.query('ROLLBACK'); } catch { /* Connection may already be closed. */ } }
    const sqlstate = /^[A-Z0-9]{5}$/.test(error?.code || '') ? error.code : undefined;
    const position = /^\d+$/.test(error?.position || '') ? Number(error.position) : undefined;
    report.result = 'failed'; report.failure = { stage, sqlstate, position, mutationStarted, sensitiveDetailsWithheld: true };
    if (mutationStarted) fs.writeFileSync(reportFile, JSON.stringify(report,null,2)+'\n');
    console.error('Import stopped: ' + JSON.stringify(report.failure) + '. Do not rerun or reset the database automatically.');
    process.exitCode = 1;
  } finally { if (client) await client.end().catch(() => {}); }
}
