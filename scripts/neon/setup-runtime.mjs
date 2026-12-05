import fs from 'node:fs';
import crypto from 'node:crypto';
import { parseEnv } from 'node:util';
import pg from 'pg';
import { target } from './plan.mjs';
import { runtimeRole, runtimeCredentialsFile, createRuntimePassword, updatePrivateConfig } from './runtime-role.mjs';

const clients = [];
let stage = 'explicit approval flags';
let inTransaction = false;
let owner;
const report = { phase: '4.1', schemaImported: false, migrationsExecuted: false, checks: [] };
const configFile = '.env.neon.local';
const originalEnvs = new Map(['.env', '.env.local'].map(file => [file, fs.existsSync(file) ? crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex') : null]));

async function connect(url) {
  const client = new pg.Client({ connectionString: url.toString(), ssl: { rejectUnauthorized: true, servername: url.hostname }, connectionTimeoutMillis: 15000, query_timeout: 15000 });
  clients.push(client);
  client.on('error', () => {});
  await client.connect();
  const socket = client.connection.stream;
  if (!socket.encrypted || !socket.authorized) throw new Error();
  const { rows: [row] } = await client.query("SELECT current_database() AS database, current_user AS role, current_setting('server_version_num')::int / 10000 AS major, current_setting('neon.project_id',true) AS project, current_setting('neon.branch_id',true) AS branch, pg_get_userbyid(datdba) AS owner FROM pg_database WHERE datname=current_database()");
  if (row.database !== target.database || row.major !== target.postgres || row.project !== target.projectId || row.owner !== 'hospital_db_owner' || !row.branch) throw new Error();
  return { client, row, tls: { protocol: socket.getProtocol(), verifiedCertificate: true, cipher: socket.getCipher()?.standardName } };
}

async function expectDenied(client, label, sql) {
  stage = 'permission probe: ' + label;
  await client.query('BEGIN');
  let denied = false;
  let rejectionCode;
  try { await client.query(sql); } catch (error) {
    const neonSetRole = label === 'Impersonate Neon administrator' && error.code === 'XX000';
    if (error.code !== '42501' && !neonSetRole) throw error;
    denied = true;
    rejectionCode = error.code;
  }
  finally { await client.query('ROLLBACK'); }
  if (!denied) throw new Error('Unexpected runtime permission.');
  const { rows: [identity] } = await client.query("SELECT current_user AS role, pg_has_role(current_user,'neon_superuser','SET') AS can_set_neon_admin, pg_has_role(current_user,'neon_superuser','MEMBER') AS neon_admin_member");
  if (identity.role !== runtimeRole || identity.can_set_neon_admin || identity.neon_admin_member) throw new Error();
  report.checks.push(`${label}: rejected (${rejectionCode}), rolled back; runtime identity and no admin membership verified`);
}

try {
  const verifyExisting = process.argv[2] === '--verify-existing';
  if (process.argv.slice(2).join(' ') !== `${verifyExisting ? '--verify-existing' : '--apply'} --confirm-project mute-glitter-75249598`) throw new Error();
  stage = 'private configuration validation';
  const original = fs.readFileSync(configFile,'utf8');
  const config = parseEnv(original);
  if (config.NEON_PROJECT_ID !== target.projectId || config.NEON_ORG_ID !== target.organizationId || config.NEON_BRANCH !== target.branch || config.NEON_DATABASE !== target.database) throw new Error();
  const direct = new URL(config.NEON_DIRECT_URL);
  if (!['postgres:', 'postgresql:'].includes(direct.protocol) || direct.hostname.includes('-pooler.') || !direct.hostname.endsWith('.eu-central-1.aws.neon.tech') || decodeURIComponent(direct.pathname) !== '/hospital_db' || decodeURIComponent(direct.username) !== 'hospital_db_owner' || !direct.password || (direct.port && direct.port !== '5432') || direct.hash) throw new Error();
  for (const key of [...direct.searchParams.keys()]) direct.searchParams.delete(key);
  stage = 'owner connection and target verification';
  const connection = await connect(direct);
  owner = connection.client;
  if (connection.row.role !== 'hospital_db_owner') throw new Error();
  report.target = { projectId: connection.row.project, branchId: connection.row.branch, configuredBranchName: target.branch, branchNameIndependentlyVerified: false, database: connection.row.database, postgres: connection.row.major, regionFromVerifiedHostname: target.region };
  report.directTls = connection.tls;
  const { rows: [schema] } = await owner.query("SELECT count(*)::int AS count FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','p','v','m','S','f')");
  if (schema.count !== 0) throw new Error();
  report.checks.push('Empty public application schema verified');
  const existing = await owner.query('SELECT 1 FROM pg_roles WHERE rolname=$1',[runtimeRole]);
  if (Boolean(existing.rowCount) !== verifyExisting) throw new Error('Role existence does not match the explicitly requested operation.');
  if (verifyExisting && !fs.existsSync(runtimeCredentialsFile)) throw new Error('Existing private runtime credentials are required.');
  const credentials = fs.existsSync(runtimeCredentialsFile) ? JSON.parse(fs.readFileSync(runtimeCredentialsFile,'utf8')) : { role: runtimeRole, password: createRuntimePassword(), projectId: target.projectId, branchId: connection.row.branch, database: target.database };
  if (credentials.role !== runtimeRole || credentials.projectId !== target.projectId || credentials.branchId !== connection.row.branch || credentials.database !== target.database || !/^[A-Za-z0-9_-]{43}$/.test(credentials.password)) throw new Error('Private recovery credentials do not match the verified target.');
  // Inherit the already restricted credentials directory; never print this file.
  if (!fs.existsSync('secrets/neon/credentials.json')) throw new Error('Private credentials directory must be prepared first.');
  if (!fs.existsSync(runtimeCredentialsFile)) fs.writeFileSync(runtimeCredentialsFile, JSON.stringify(credentials,null,2)+'\n', { flag: 'wx', mode: 0o600 });
  const pooled = new URL(direct);
  pooled.hostname = direct.hostname.replace('.', '-pooler.');
  pooled.username = runtimeRole;
  pooled.password = credentials.password;
  pooled.searchParams.set('sslmode','verify-full');
  // Validate the edit before remote mutation and preserve every unrelated entry.
  const updated = updatePrivateConfig(original, { NEON_EXPECTED_HOST: direct.hostname, NEON_EXPECTED_BRANCH_ID: connection.row.branch, NEON_POOLED_URL: pooled.toString() });
  stage = 'transactional role creation and baseline grants';
  if (!verifyExisting) {
  await owner.query('BEGIN'); inTransaction = true;
  stage = 'CREATE ROLE over verified TLS';
  // Neon requires the original password, not a client-generated SCRAM verifier.
  // Bind it privately; no password literal appears in the submitted DDL.
  await owner.query("SET LOCAL password_encryption TO 'scram-sha-256'");
  await owner.query("SELECT set_config('hospital.runtime_password',$1,true)",[credentials.password]);
  await owner.query(`DO $$ BEGIN EXECUTE format('CREATE ROLE ${runtimeRole} LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS CONNECTION LIMIT 10 PASSWORD %L', current_setting('hospital.runtime_password')); END $$`);
  stage = 'baseline privilege grants';
  await owner.query('REVOKE CREATE ON SCHEMA public FROM PUBLIC');
  // TEMP is inherited from PUBLIC by default; revocation from only the role is insufficient.
  await owner.query('REVOKE TEMPORARY ON DATABASE hospital_db FROM PUBLIC');
  await owner.query(`REVOKE ALL ON DATABASE hospital_db FROM ${runtimeRole}`);
  await owner.query(`GRANT CONNECT ON DATABASE hospital_db TO ${runtimeRole}`);
  await owner.query(`REVOKE ALL ON SCHEMA public FROM ${runtimeRole}`);
  await owner.query(`GRANT USAGE ON SCHEMA public TO ${runtimeRole}`);
  await owner.query(`ALTER ROLE ${runtimeRole} IN DATABASE hospital_db SET statement_timeout TO '30s'`);
  await owner.query(`ALTER ROLE ${runtimeRole} IN DATABASE hospital_db SET lock_timeout TO '5s'`);
  await owner.query(`ALTER ROLE ${runtimeRole} IN DATABASE hospital_db SET idle_in_transaction_session_timeout TO '30s'`);
  await owner.query(`ALTER ROLE ${runtimeRole} IN DATABASE hospital_db SET search_path TO public`);
  await owner.query(`ALTER ROLE ${runtimeRole} IN DATABASE hospital_db SET timezone TO 'Europe/Istanbul'`);
  stage = 'commit role and baseline grants';
  await owner.query('COMMIT'); inTransaction = false;
  }
  report.checks.push('SQL-created role with no administrative flags or inherited memberships');
  stage = 'runtime authentication and negative permission checks';
  stage = 'pooled runtime connection';
  const runtime = await connect(pooled);
  stage = 'runtime flags and membership verification';
  if (runtime.row.role !== runtimeRole || runtime.row.branch !== connection.row.branch) throw new Error();
  report.pooledTls = runtime.tls;
  report.runtimeRole = runtimeRole;
  const { rows: [flags] } = await runtime.client.query("SELECT rolsuper,rolcreatedb,rolcreaterole,rolinherit,rolreplication,rolbypassrls,rolcanlogin,rolconnlimit FROM pg_roles WHERE rolname=current_user");
  if (['rolsuper','rolcreatedb','rolcreaterole','rolinherit','rolreplication','rolbypassrls'].some(key=>flags[key]) || !flags.rolcanlogin) throw new Error();
  const memberships = await owner.query('SELECT 1 FROM pg_auth_members WHERE member=(SELECT oid FROM pg_roles WHERE rolname=$1)',[runtimeRole]);
  if (memberships.rowCount) throw new Error();
  report.roleFlags = flags;
  report.checks.push('No role memberships, including neon_superuser');
  const { rows: [privileges] } = await runtime.client.query("SELECT has_database_privilege(current_user,current_database(),'CONNECT') AS connect, has_database_privilege(current_user,current_database(),'CREATE') AS create_schema, has_database_privilege(current_user,current_database(),'TEMP') AS temp, has_schema_privilege(current_user,'public','USAGE') AS schema_usage, has_schema_privilege(current_user,'public','CREATE') AS schema_create");
  if (!privileges.connect || !privileges.schema_usage || privileges.create_schema || privileges.temp || privileges.schema_create) throw new Error();
  report.effectivePrivileges = privileges;
  const probe = '__phase41_permission_probe';
  for (const [label,sql] of [
    ['Create public table',`CREATE TABLE public.${probe} (id integer)`],
    ['Create schema',`CREATE SCHEMA ${probe}`],
    ['Create temporary table',`CREATE TEMP TABLE ${probe} (id integer)`],
    ['Create role',`CREATE ROLE ${probe} NOLOGIN`],
    ['Impersonate database owner','SET ROLE hospital_db_owner'],
    ['Impersonate Neon administrator','SET ROLE neon_superuser'],
    ['Alter public schema',`ALTER SCHEMA public RENAME TO ${probe}`],
    ['Drop public schema','DROP SCHEMA public'],
    ['Alter database defaults',"ALTER DATABASE hospital_db SET statement_timeout TO '1s'"],
  ]) await expectDenied(runtime.client,label,sql);
  const { rows: [after] } = await owner.query("SELECT count(*)::int AS count FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','p','v','m','S','f')");
  if (after.count !== 0) throw new Error();
  report.checks.push('Application schema remains empty after all probes');
  stage = 'private configuration update';
  if (fs.readFileSync(configFile,'utf8') !== original) throw new Error('Configuration changed while verification ran.');
  fs.writeFileSync(configFile, updated, { mode: 0o600 });
  for (const [file,hash] of originalEnvs) if ((fs.existsSync(file) ? crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex') : null) !== hash) throw new Error();
  report.checks.push('NEON_EXPECTED_HOST pinned and NEON_POOLED_URL uses the runtime role');
  report.checks.push('.env and .env.local unchanged');
  report.result = 'passed';
  fs.writeFileSync('deployment/neon/connection-role-verification.json',JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report,null,2));
} catch (error) {
  if (inTransaction) await owner.query('ROLLBACK').catch(()=>{});
  const code = typeof error?.code === 'string' && /^[A-Z0-9_]{1,40}$/.test(error.code) ? error.code : 'WITHHELD';
  const hints = Object.fromEntries(['password','transaction','unsupported','permission','neon','auth','connection'].map(word=>[word,Boolean(error?.message?.toLowerCase().includes(word))]));
  console.error(`Role setup stopped at ${stage} (${code}; diagnostic categories ${JSON.stringify(hints)}). Secrets and driver details withheld. Existing roles are never reset automatically.`);
  process.exitCode=1;
} finally {
  await Promise.all(clients.map(client=>client.end().catch(()=>{})));
}
