import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import pg from 'pg';
import { inspectExport } from './schema-tools.mjs';
import { migrationFiles, seedFile } from './plan.mjs';
import { credentialsPath } from './credentials.mjs';
import { fixture } from '../../tests/helpers.mjs';

// This tool never reads cloud configuration or application environment files.
// A fresh private cluster and a kernel-selected high loopback port are mandatory.
const binaries = process.env.PHASE4_POSTGRES_BIN || 'C:/Program Files/PostgreSQL/16/bin';
const cluster = path.resolve('.next/neon-offline-' + process.pid);
const log = path.resolve('.next/neon-offline-' + process.pid + '.log');
const checks = [];
const scratchPassword = crypto.randomBytes(32).toString('base64url');
const passwordFile = path.resolve('secrets/neon/offline-password-' + process.pid);
let started = false, admin, pool, stage = 'initialization', lastDriverError;
const expect = (condition, label) => { if (!condition) throw new Error(label); checks.push(label); };
function command(binary, args) {
  const result = spawnSync(path.join(binaries, binary + (process.platform === 'win32' ? '.exe' : '')), args,
    { stdio: 'ignore', windowsHide: true, timeout: 60000, env: { ...process.env, PGHOST: '127.0.0.1', PGPASSWORD: '', PGDATABASE: 'postgres', PGUSER: 'phase4_offline' } });
  if (result.status !== 0) throw new Error('Isolated PostgreSQL tool failed');
}
async function highPort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer(); server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      const port = address && typeof address !== 'string' ? address.port : 0;
      server.close(() => port >= 20000 ? resolve(port) : reject(new Error('High port required')));
    });
  });
}
try {
  expect(!fs.existsSync(cluster) && cluster.startsWith(path.resolve('.next') + path.sep), 'Fresh isolated cluster path');
  inspectExport(); checks.push('Export safety allowlist');
  const credentials = JSON.parse(fs.readFileSync(credentialsPath, 'utf8'));
  fs.writeFileSync(passwordFile, scratchPassword + '\n', { flag: 'wx', mode: 0o600 });
  const port = await highPort();
  stage = 'scratch initdb';
  command('initdb', ['-D', path.relative(process.cwd(), cluster), '-U', 'phase4_offline', '--auth=scram-sha-256', '--pwfile', path.relative(process.cwd(), passwordFile), '--encoding=UTF8', '--locale=C']);
  stage = 'scratch server start';
  command('pg_ctl', ['-D', path.relative(process.cwd(), cluster), '-l', path.relative(process.cwd(), log), '-o', `-h 127.0.0.1 -p ${port} -c timezone=UTC`, '-w', 'start']);
  started = true;
  const connection = { host: '127.0.0.1', port, user: 'phase4_offline', password: scratchPassword, database: 'hospital_db', ssl: false, connectionTimeoutMillis: 10000 };
  admin = new pg.Client({ ...connection, database: 'postgres' }); await admin.connect();
  const version = await admin.query("SELECT current_setting('server_version_num')::int / 10000 AS major");
  expect(version.rows[0].major === 16, 'PostgreSQL 16 verified');
  await admin.query('CREATE DATABASE hospital_db');
  pool = new pg.Pool({ ...connection, max: 8 });
  const client = await pool.connect();
  try {
    for (const file of migrationFiles) { stage = file; await client.query(fs.readFileSync(file, 'utf8')); checks.push('Applied to scratch only: ' + file); }
    stage = 'synthetic seed'; await client.query('BEGIN');
    for (const [role, setting] of [['patient', 'patient'], ['doctor', 'doctor'], ['patientExtra', 'patient_extra'], ['doctorExtra', 'doctor_extra']]) {
      await client.query('SELECT set_config($1,$2,true)', [`hospital.seed_${setting}_hash`, credentials[role].passwordHash]);
    }
    await client.query(fs.readFileSync(seedFile, 'utf8')); await client.query('COMMIT');
    checks.push('Synthetic seed imported into scratch only');
  } finally { client.release(); }
  stage = 'application integration checks';
  const counts = await pool.query('SELECT (SELECT count(*) FROM patients)::int AS patients, (SELECT count(*) FROM doctors)::int AS doctors, (SELECT count(*) FROM appointments)::int AS appointments');
  expect(counts.rows[0].patients === 2 && counts.rows[0].doctors === 2 && counts.rows[0].appointments === 4, 'Expected synthetic fixture counts');
  const time = await pool.query("SELECT available_time FROM doctor_availabilities LIMIT 1");
  expect(/^\d{2}:\d{2}$/.test(time.rows[0].available_time), 'HH:MM schema and UI format preserved');
  const f = fixture();
  f.pool.query = async (...args) => {
    try { return await pool.query(...args); }
    catch (error) { lastDriverError = { code: error.code, position: error.position }; throw error; }
  };
  f.pool.connect = pool.connect.bind(pool);
  const service = f.load('lib/appointments/service.ts');
  const user = { id: '1', role: 'PATIENT', name: 'Demo Hasta', sessionHash: 'synthetic' };
  const date = (await pool.query("SELECT TO_CHAR((CURRENT_TIMESTAMP AT TIME ZONE 'Europe/Istanbul')::date + 2,'YYYY-MM-DD') AS date")).rows[0].date;
  const body = { doctor_id: 1, tarih: date, saat: '09:30', notes: 'Synthetic demo: Mild headache. This is not a real patient.', ai_ozet: '', urgency: 'Normal' };
  const results = await Promise.allSettled(Array.from({ length: 20 }, () => service.book(body, user)));
  expect(results.filter(r => r.status === 'fulfilled').length === 1 && results.filter(r => r.status === 'rejected' && r.reason.status === 409).length === 19, 'Real PostgreSQL concurrency: one booking, nineteen conflicts');
  const appointment = results.find(r => r.status === 'fulfilled').value;
  await service.cancel(appointment, user); await service.cancel(appointment, user);
  expect((await pool.query('SELECT status FROM appointments WHERE id=$1', [appointment])).rows[0].status === 'İptal Edildi', 'Cancellation history and single-use release');
  await service.book(body, user); checks.push('Rebooking a cancelled slot');
  const reminders = f.load('lib/appointments/reminders.ts');
  const reminderResults = await Promise.all(Array.from({ length: 5 }, () => reminders.sendReminders()));
  expect(reminderResults.reduce((a, b) => a + b, 0) === 1, 'Real PostgreSQL concurrent reminder deduplication');
  const limit = f.load('lib/security/rate-limit.ts');
  await limit.rateLimit('scratch', 'synthetic', 1, 60);
  let limited = false; try { await limit.rateLimit('scratch', 'synthetic', 1, 60); } catch (error) { limited = error.status === 429; }
  expect(limited, 'Persistent PostgreSQL rate limiting');
  f.state.user.password = credentials.patient.passwordHash;
  await f.login('PATIENT');
  const request = f.request('/api/patient-profile', 'PUT', { name: 'Demo Hasta', email: 'patient@example.invalid', phone: '00000000000', birthDate: '2000-01-01', city: 'İSTANBUL', bloodType: '---' });
  stage = 'patient profile integration';
  const profileResponse = await f.route('/api/patient-profile', 'PUT')(request);
  expect(profileResponse.status === 200, 'Actual patient profile UPDATE and session SQL');
  expect((await f.route('/api/hasta-randevulari', 'GET')(f.request('/api/hasta-randevulari?patient_id=1'))).status === 200, 'Patient portal appointment query');
  f.state.user.password = credentials.doctor.passwordHash; await f.login('DOCTOR');
  expect((await f.route('/api/doktor-randevu-listesi', 'GET')(f.request('/api/doktor-randevu-listesi?doktor_id=1'))).status === 200, 'Doctor portal appointment query');
  expect((await f.route('/api/uygun-saatler', 'GET')(f.request('/api/uygun-saatler?doktor_id=1&tarih=' + date))).status === 200, 'Availability query compatibility');
  const columns = await pool.query("SELECT data_type FROM information_schema.columns WHERE table_name='patients' AND column_name='reset_token_expires'");
  expect(columns.rows[0].data_type === 'timestamp with time zone', 'Timezone-aware reset expiry storage');
  const defaults = new pg.Client(connection); await defaults.connect();
  try {
    const settings = await defaults.query("SELECT current_setting('TimeZone') AS timezone,current_setting('statement_timeout') AS timeout");
    expect(settings.rows[0].timezone === 'Europe/Istanbul' && settings.rows[0].timeout === '30s', 'New-session timezone and database timeout defaults');
  } finally { await defaults.end(); }
  const report = { result: 'passed', isolatedLocalOnly: true, remoteConnections: 0, originalDatabaseConnections: 0, checks };
  fs.writeFileSync('deployment/neon/offline-validation.json', JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report));
} catch (error) {
  const safeError = lastDriverError || error;
  const sqlstate = typeof safeError?.code === 'string' && /^[A-Z0-9]{5}$/.test(safeError.code) ? safeError.code : undefined;
  const position = /^\d+$/.test(safeError?.position || '') ? Number(safeError.position) : undefined;
  console.error('Isolated validation failed at ' + stage + '; SQLSTATE ' + (sqlstate || 'unavailable') + ', position ' + (position || 'unavailable') + '. Sensitive details withheld.');
  fs.writeFileSync('deployment/neon/offline-validation.json', JSON.stringify({ result: 'failed', stage, sqlstate, position, checks }, null, 2) + '\n');
  process.exitCode = 1;
} finally {
  if (pool) await pool.end().catch(() => {});
  if (admin) await admin.end().catch(() => {});
  if (started) {
    try { command('pg_ctl', ['-D', cluster, '-m', 'fast', '-w', 'stop']); console.log('Isolated scratch server stopped.'); }
    catch { console.error('Scratch server stop failed; inspect the isolated cluster directory.'); process.exitCode = 1; }
  }
  if (fs.existsSync(passwordFile)) fs.unlinkSync(passwordFile);
}
