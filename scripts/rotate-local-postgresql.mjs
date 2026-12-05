import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {parseEnv} from 'node:util';
import {spawnSync} from 'node:child_process';
import pg from 'pg';

// Local-only maintenance. Never loads a cloud URL into a connection client.
let client,transaction=false,committed=false,stage='local configuration';
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const quote=name=>'"'+name.replaceAll('"','""')+'"';
const privateFolder='secrets/local-postgresql';
const report={operation:'local PostgreSQL role password rotation',result:'pending',passwordValuesPrinted:false};
const protectedFiles=['.env.neon.local','secrets/neon/staging.env','secrets/neon/staging-cloud.json','secrets/neon/runtime.json','secrets/neon/credentials.json'];
const protectedHashes=new Map(protectedFiles.filter(f=>fs.existsSync(f)).map(f=>[f,hash(fs.readFileSync(f))]));
function verifier(password){const salt=crypto.randomBytes(16),iterations=4096;const salted=crypto.pbkdf2Sync(password,salt,iterations,32,'sha256');const ck=crypto.createHmac('sha256',salted).update('Client Key').digest();return `SCRAM-SHA-256$${iterations}:${salt.toString('base64')}$${hashBuffer(ck)}:${crypto.createHmac('sha256',salted).update('Server Key').digest('base64')}`;}
function hashBuffer(value){return crypto.createHash('sha256').update(value).digest('base64');}
function pgConfig(env,password){if(!['localhost','127.0.0.1','::1'].includes(env.DB_HOST||'localhost')||env.DATABASE_URL)throw Error('Local-only configuration required');return {host:env.DB_HOST||'localhost',port:Number(env.DB_PORT||5432),database:env.DB_NAME,user:env.DB_USER,password,ssl:false,connectionTimeoutMillis:10000,query_timeout:120000};}
async function snapshot(){
  const tables=(await client.query("SELECT n.nspname AS schema,c.relname AS name FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE c.relkind IN ('r','p') AND n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_toast%' ORDER BY n.nspname,c.relname")).rows;
  const records=[];
  for(const table of tables){const rows=(await client.query(`SELECT to_jsonb(t)::text AS value FROM ${quote(table.schema)}.${quote(table.name)} t ORDER BY to_jsonb(t)::text COLLATE "C"`)).rows;const digest=crypto.createHash('sha256');for(const row of rows)digest.update(row.value+'\n');records.push({table:table.schema+'.'+table.name,count:rows.length,hash:digest.digest('hex')});}
  const sequences=(await client.query("SELECT schemaname,sequencename,last_value,start_value,min_value,max_value,increment_by,cycle FROM pg_sequences WHERE schemaname NOT IN ('pg_catalog','information_schema') ORDER BY schemaname,sequencename")).rows;
  return {tables:records,sequencesHash:hash(JSON.stringify(sequences))};
}
function schemaDump(config){const binary='C:/Program Files/PostgreSQL/16/bin/pg_dump.exe';const r=spawnSync(binary,['--schema-only','--no-password','--host',config.host,'--port',String(config.port),'--username',config.user,'--dbname',config.database],{env:{...process.env,PGPASSWORD:config.password},encoding:'utf8',maxBuffer:50*1024*1024,windowsHide:true});if(r.status!==0)throw Error('Schema baseline failed; output withheld');return hash(r.stdout.replace(/^\\(?:un)?restrict .*$/gm,''));}
try{
  if(process.argv[2]!=='--apply')throw Error('Explicit apply flag required');
  const env=parseEnv(fs.readFileSync('.env.local','utf8'));
  const config=pgConfig(env,env.DB_PASSWORD);
  if(!config.password||!config.database||!config.user)throw Error();
  report.role=config.user;report.database=config.database;report.host=config.host;report.port=config.port;
  client=new pg.Client(config);client.on('error',()=>{});await client.connect();
  const identity=(await client.query("SELECT current_user AS role,current_database() AS database,host(inet_server_addr()) AS address,current_setting('server_version_num')::int/10000 AS major")).rows[0];
  if(identity.role!==config.user||identity.database!==config.database||!['127.0.0.1','::1'].includes(identity.address)||identity.major!==16)throw Error('Unexpected local target');
  report.verifiedLocalTarget=true;
  const configurations=[];
  for(const file of ['.env.local','.env'])if(fs.existsSync(file)){
    const text=fs.readFileSync(file,'utf8'),c=parseEnv(text);
    if(!c.DATABASE_URL&&(c.DB_HOST||'localhost')===config.host&&Number(c.DB_PORT||5432)===config.port&&c.DB_USER===config.user&&c.DB_PASSWORD===config.password){
      if([...text.matchAll(/^DB_PASSWORD[ \t]*=[^\r\n]*/gm)].length!==1)throw Error('Ambiguous private password configuration');
      configurations.push({file,text});
    }
  }
  if(!configurations.some(c=>c.file==='.env.local'))throw Error();
  if(fs.existsSync(privateFolder+'/rotation.json'))throw Error('Existing rotation recovery file requires review; refusing repeat rotation');
  fs.mkdirSync(privateFolder,{recursive:true,mode:0o700});
  if(process.platform==='win32'){
    const sid=spawnSync('whoami.exe',['/user','/fo','csv','/nh'],{encoding:'utf8',windowsHide:true}).stdout?.match(/S-1-[0-9-]+/)?.[0];
    const owner=spawnSync('powershell.exe',['-NoProfile','-Command','(Get-Acl -LiteralPath .).Owner'],{encoding:'utf8',windowsHide:true}).stdout?.trim();
    if(!sid||!owner)throw Error();
    const acl=spawnSync('icacls.exe',[path.resolve(privateFolder),'/inheritance:r','/grant:r',`*${sid}:(OI)(CI)F`,`${owner}:(OI)(CI)F`,'*S-1-5-18:(OI)(CI)F'],{stdio:'pipe',windowsHide:true});if(acl.status!==0)throw Error('Private recovery ACL failed');
  }
  const password=crypto.randomBytes(32).toString('base64url');
  fs.writeFileSync(privateFolder+'/rotation.json',JSON.stringify({role:config.user,database:config.database,host:config.host,port:config.port,password,status:'prepared',createdAt:new Date().toISOString()},null,2)+'\n',{flag:'wx',mode:0o600});
  stage='read-only baseline';
  const schemaBefore=schemaDump(config);
  await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ');transaction=true;
  const lockTables=(await client.query("SELECT quote_ident(n.nspname)||'.'||quote_ident(c.relname) AS name FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE c.relkind IN ('r','p') AND n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_toast%' ORDER BY n.nspname,c.relname")).rows;
  await client.query("SET LOCAL lock_timeout='10s'");
  if(lockTables.length)await client.query('LOCK TABLE '+lockTables.map(r=>r.name).join(',')+' IN SHARE MODE');
  const before=await snapshot();
  stage='local role password change';
  await client.query(`ALTER ROLE ${quote(config.user)} PASSWORD '${verifier(password)}'`);
  const within=await snapshot();if(JSON.stringify(before)!==JSON.stringify(within))throw Error('Unexpected data change');
  for(const c of configurations)if(fs.readFileSync(c.file,'utf8')!==c.text)throw Error('Private configuration changed concurrently');
  await client.query('COMMIT');transaction=false;committed=true;
  stage='private configuration reconciliation';
  for(const c of configurations)fs.writeFileSync(c.file,c.text.replace(/^DB_PASSWORD[ \t]*=[^\r\n]*/m,()=>`DB_PASSWORD='${password}'`));
  stage='fresh application pool connectivity';
  const updated=parseEnv(fs.readFileSync('.env.local','utf8'));
  const pool=new pg.Pool({...pgConfig(updated,updated.DB_PASSWORD),max:5,idleTimeoutMillis:5000,connectionTimeoutMillis:10000,statement_timeout:30000,query_timeout:35000,allowExitOnIdle:true});pool.on('error',()=>{});
  try{const check=await pool.query('SELECT current_user AS role,current_database() AS database');if(check.rows[0].role!==config.user||check.rows[0].database!==config.database)throw Error();await pool.query('SELECT 1 FROM public.patients LIMIT 0');report.freshApplicationPoolConnection='passed';}finally{await pool.end();}
  const oldClient=new pg.Client(config);oldClient.on('error',()=>{});
  let rejected=false;try{await oldClient.connect();}catch(error){if(error.code==='28P01')rejected=true;else throw error;}finally{await oldClient.end().catch(()=>{});}
  if(!rejected)throw Error('Old credential still authenticates; review local authentication methods');
  report.oldPasswordRejected=true;
  stage='schema and records comparison';
  const after=await snapshot(),schemaAfter=schemaDump({...config,password});
  if(JSON.stringify(before)!==JSON.stringify(after)||schemaBefore!==schemaAfter)throw Error('Schema/data fingerprint mismatch');
  report.schemaUnchanged=true;report.allUserTableRecordsUnchanged=true;report.sequenceStateUnchanged=true;report.verifiedTableCount=before.tables.length;
  for(const[file,digest]of protectedHashes)if(hash(fs.readFileSync(file))!==digest)throw Error('Protected Neon file changed');
  report.neonFilesUnchanged=true;report.updatedPrivateFiles=configurations.map(c=>c.file);
  const recovery=JSON.parse(fs.readFileSync(privateFolder+'/rotation.json','utf8'));recovery.status='completed';fs.writeFileSync(privateFolder+'/rotation.json',JSON.stringify(recovery,null,2)+'\n',{mode:0o600});
  report.result='passed';
}catch(error){if(transaction)await client.query('ROLLBACK').catch(()=>{});report.result='failed';report.failure={stage,passwordChangeCommitted:committed,code:/^[A-Z0-9_]+$/.test(error?.code||'')?error.code:undefined,sensitiveDetailsWithheld:true};process.exitCode=1;}
finally{if(client)await client.end().catch(()=>{});if(fs.existsSync(privateFolder))fs.writeFileSync(privateFolder+'/verification.json',JSON.stringify(report,null,2)+'\n',{mode:0o600});console.log(JSON.stringify(report));}
