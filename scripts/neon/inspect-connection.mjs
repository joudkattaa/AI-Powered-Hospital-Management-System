import fs from 'node:fs';
import { parseEnv } from 'node:util';
import pg from 'pg';
import { target } from './plan.mjs';

let client;
let stage = 'configuration';
try {
  const config = parseEnv(fs.readFileSync('.env.neon.local', 'utf8'));
  if (config.NEON_PROJECT_ID !== target.projectId || config.NEON_ORG_ID !== target.organizationId || config.NEON_BRANCH !== target.branch || config.NEON_DATABASE !== target.database) throw new Error();
  const url = new URL(config.NEON_DIRECT_URL);
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || url.hostname.includes('-pooler.') || !url.hostname.endsWith('.eu-central-1.aws.neon.tech') || decodeURIComponent(url.pathname) !== '/hospital_db' || decodeURIComponent(url.username) !== 'hospital_db_owner' || !url.password || (url.port && url.port !== '5432') || url.hash) throw new Error();
  for (const key of [...url.searchParams.keys()]) url.searchParams.delete(key);
  client = new pg.Client({ connectionString: url.toString(), ssl: { rejectUnauthorized: true, servername: url.hostname }, connectionTimeoutMillis: 15000, query_timeout: 15000 });
  client.on('error', () => {});
  stage = 'TLS connection';
  await client.connect();
  stage = 'server metadata';
  const { rows: [server] } = await client.query("SELECT current_database() AS database, current_user AS role, current_setting('server_version_num')::int / 10000 AS major, current_setting('neon.project_id',true) AS project_id, current_setting('neon.branch_id',true) AS branch_id, pg_get_userbyid(datdba) AS owner FROM pg_database WHERE datname=current_database()");
  const { rows: [tls] } = await client.query('SELECT ssl,version AS protocol,bits FROM pg_stat_ssl WHERE pid=pg_backend_pid()');
  const { rows: [schema] } = await client.query("SELECT count(*)::int AS public_relations FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','p','v','m','S','f')");
  const { rows: settings } = await client.query("SELECT name,setting FROM pg_settings WHERE name IN ('neon.project_id','neon.branch_id','neon.endpoint_id','neon.region_id')");
  const socket = client.connection.stream;
  const report = { targetMetadata: target, server, postgresBackendTls: tls, clientTls: { encrypted: socket.encrypted === true, verifiedCertificate: socket.authorized === true, protocol: socket.getProtocol(), cipher: socket.getCipher()?.standardName }, schema, providerIdentitySettings: settings, regionFromHostname: 'eu-central-1', hostnameWithheld: true };
  console.log(JSON.stringify(report,null,2));
  if (server.database !== target.database || server.major !== target.postgres || server.project_id !== target.projectId || server.branch_id !== target.branchId || url.hostname !== config.NEON_EXPECTED_HOST || config.NEON_EXPECTED_BRANCH_ID !== target.branchId || server.role !== 'hospital_db_owner' || server.owner !== 'hospital_db_owner' || !report.clientTls.encrypted || !report.clientTls.verifiedCertificate || schema.public_relations !== 0) process.exitCode=1;
} catch (error) {
  const code = typeof error?.code === 'string' && /^[A-Z0-9_]{1,40}$/.test(error.code) ? error.code : 'WITHHELD';
  console.error(`Direct connection verification failed at ${stage} (${code}). Connection strings, credentials and driver details withheld.`);
  process.exitCode=1;
} finally { if (client) await client.end().catch(()=>{}); }
