import fs from 'node:fs';
import pg from 'pg';
import bcrypt from 'bcryptjs';
import { readCloudConfig } from './cloud-config.mjs';
import { target } from './plan.mjs';
import { fixture } from '../../tests/helpers.mjs';

// Live production checks are strictly read-only. No DDL/DML, nextval, setval,
// destructive permission probes, paid AI calls or mail are executed here.
const report = { phase: '4.2', result: 'pending', productionChecksReadOnly: true, checks: [] };
const clients = [];
let stage = 'explicit confirmation';
function expect(condition,label) { if (!condition) throw new Error(label); report.checks.push(label); }
async function connect(connectionString,expectedRole) {
  const url=new URL(connectionString);
  for (const key of [...url.searchParams.keys()]) url.searchParams.delete(key);
  const client=new pg.Client({connectionString:url.toString(),ssl:{rejectUnauthorized:true,servername:url.hostname},connectionTimeoutMillis:15000,query_timeout:20000});
  clients.push(client); client.on('error',()=>{}); await client.connect();
  const socket=client.connection.stream;
  expect(socket.encrypted && socket.authorized,expectedRole+' verified TLS');
  await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
  const {rows:[metadata]}=await client.query("SELECT current_database() AS database,current_user AS role,current_setting('server_version_num')::int/10000 AS major,current_setting('neon.project_id',true) AS project,current_setting('neon.branch_id',true) AS branch");
  expect(metadata.database===target.database && metadata.project===target.projectId && metadata.branch===target.branchId && metadata.major===16 && metadata.role===expectedRole,expectedRole+' approved target and role');
  return client;
}

try {
  if (process.argv.slice(2).join(' ')!=='--confirm-project mute-glitter-75249598') throw new Error();
  const {config,direct}=readCloudConfig('.env.neon.local');
  if(config.NEON_EXPECTED_BRANCH_ID!==target.branchId || decodeURIComponent(new URL(config.NEON_POOLED_URL).username)!=='hospital_app_runtime') throw new Error();
  stage='verified read-only connections';
  const owner=await connect(direct,'hospital_db_owner');
  const runtime=await connect(config.NEON_POOLED_URL,'hospital_app_runtime');
  stage='catalog verification';
  const tables=(await owner.query("SELECT c.relname AS name,pg_get_userbyid(c.relowner) AS owner FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','p') ORDER BY c.relname")).rows;
  const expectedTables=['appointments','cities','doctor_availabilities','doctor_notifications','doctors','hospitals','notifications','patients','security_sessions','security_rate_limits','appointment_reminder_receipts','demo_approved_texts'].sort();
  expect(JSON.stringify(tables.map(row=>row.name))===JSON.stringify(expectedTables),'All 12 required tables exist');
  expect(tables.every(row=>row.owner==='hospital_db_owner'),'Migration owner retains every table');
  const counts={};
  for(const table of expectedTables) counts[table]=Number((await runtime.query(`SELECT count(*) AS count FROM public.${table}`)).rows[0].count);
  report.recordCounts=counts;
  const expectedCounts={patients:2,doctors:2,cities:3,hospitals:2,appointments:4,doctor_availabilities:87,notifications:2,doctor_notifications:1,security_sessions:0,security_rate_limits:0,appointment_reminder_receipts:0,demo_approved_texts:0};
  expect(Object.entries(expectedCounts).every(([table,count])=>counts[table]===count),'Exact synthetic record counts, no security test residue');
  const columns=(await owner.query("SELECT table_name,column_name,data_type,udt_name,character_maximum_length,is_nullable,column_default FROM information_schema.columns WHERE table_schema='public' ORDER BY table_name,ordinal_position")).rows;
  report.columns=columns;
  for(const table of ['appointments','cities','doctor_availabilities','doctor_notifications','doctors','hospitals','notifications','patients']) expect(columns.some(row=>row.table_name===table && row.column_name==='id' && row.data_type==='integer'),table+' actual integer identifier type');
  for(const [table,column] of [['appointments','appointment_time'],['doctor_availabilities','available_time']]) expect(columns.some(row=>row.table_name===table && row.column_name===column && row.character_maximum_length===5),table+' minute-precision string type');
  expect(columns.some(row=>row.table_name==='patients' && row.column_name==='blood_type' && row.data_type==='text'),'Profile blood type column');
  for(const table of ['patients','doctors']) {
    expect(columns.some(row=>row.table_name===table && row.column_name==='reset_token_hash' && row.character_maximum_length===64),table+' hashed reset token column');
    expect(columns.some(row=>row.table_name===table && row.column_name==='reset_token_expires' && row.data_type==='timestamp with time zone'),table+' timezone-aware reset expiration');
  }
  expect(columns.filter(row=>row.column_name==='created_at').every(row=>row.data_type==='timestamp with time zone'),'All created timestamps are timezone aware');
  const constraints=(await owner.query("SELECT c.conname AS name,t.relname AS table_name,c.contype AS type,c.convalidated AS validated,pg_get_constraintdef(c.oid) AS definition FROM pg_constraint c JOIN pg_class t ON t.oid=c.conrelid JOIN pg_namespace n ON n.oid=t.relnamespace WHERE n.nspname='public' ORDER BY t.relname,c.conname")).rows;
  report.constraints=constraints;
  expect(constraints.every(row=>row.validated),'All constraints are validated');
  expect(constraints.filter(row=>row.type==='p').length===12,'All 12 primary keys');
  expect(constraints.filter(row=>row.type==='f').length===7,'All seven foreign keys');
  expect(constraints.filter(row=>row.type==='c').length===4,'All four check constraints');
  expect(constraints.filter(row=>row.type==='u').length===6,'All six exported unique constraints');
  const base=fs.readFileSync('deployment/neon/000_base.sql','utf8');
  const baseConstraints=[...base.matchAll(/ADD CONSTRAINT (\w+)/g)].map(match=>match[1]);
  expect(baseConstraints.every(name=>constraints.some(row=>row.name===name)),'Every exported constraint is preserved');
  const foreignKeys=constraints.filter(row=>row.type==='f');
  for(const row of foreignKeys) {
    const match=row.definition.match(/^FOREIGN KEY \((\w+)\) REFERENCES (?:public\.)?(\w+)\((\w+)\)/);
    if(!match) throw new Error('Unexpected foreign key definition');
    const [,column,parent,parentColumn]=match;
    const orphan=await owner.query(`SELECT count(*)::int AS count FROM public.${row.table_name} child LEFT JOIN public.${parent} parent ON child.${column}=parent.${parentColumn} WHERE child.${column} IS NOT NULL AND parent.${parentColumn} IS NULL`);
    expect(orphan.rows[0].count===0,row.name+' no orphaned records');
  }
  const indexes=(await owner.query("SELECT t.relname AS table_name,c.relname AS name,i.indisvalid AS valid,i.indisready AS ready,pg_get_indexdef(c.oid) AS definition FROM pg_index i JOIN pg_class c ON c.oid=i.indexrelid JOIN pg_class t ON t.oid=i.indrelid JOIN pg_namespace n ON n.oid=t.relnamespace WHERE n.nspname='public' ORDER BY c.relname")).rows;
  report.indexes=indexes;
  expect(indexes.length===29 && indexes.every(row=>row.valid && row.ready),'All 29 indexes are valid and ready');
  const expectedIndexes=['appointment_occupied_slot_unique','patients_reset_token_hash','doctors_reset_token_hash','security_sessions_principal','security_sessions_expiry','security_rate_limits_expiry','appointments_patient_date','appointments_doctor_date','notifications_patient_created','demo_approved_texts_expiry','hospitals_city_name_unique'];
  expect(expectedIndexes.every(name=>indexes.some(row=>row.name===name)),'All security, reliability, demo and compatibility indexes');
  expect(!indexes.some(row=>row.name==='doctor_availability_slot_unique'),'Redundant availability index removed, original unique retained');
  const sequences=(await owner.query("SELECT c.relname AS name,pg_get_userbyid(c.relowner) AS owner,t.relname AS table_name,a.attname AS column_name FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace LEFT JOIN pg_depend d ON d.objid=c.oid AND d.deptype='a' LEFT JOIN pg_class t ON t.oid=d.refobjid LEFT JOIN pg_attribute a ON a.attrelid=t.oid AND a.attnum=d.refobjsubid WHERE n.nspname='public' AND c.relkind='S' ORDER BY c.relname")).rows;
  expect(sequences.length===8 && sequences.every(row=>row.owner==='hospital_db_owner' && row.column_name==='id' && expectedTables.includes(row.table_name)),'All eight owned sequences and dependencies');
  for(const sequence of sequences) {
    const state=(await owner.query(`SELECT last_value,is_called FROM public.${sequence.name}`)).rows[0];
    const max=Number((await owner.query(`SELECT max(id) AS maximum FROM public.${sequence.table_name}`)).rows[0].maximum);
    expect(Number(state.last_value)>=max && state.is_called,sequence.name+' safely follows seeded identifiers');
  }
  report.sequences=sequences;
  stage='runtime effective permissions';
  const {rows:[flags]}=await runtime.query('SELECT rolsuper,rolcreatedb,rolcreaterole,rolinherit,rolreplication,rolbypassrls FROM pg_roles WHERE rolname=current_user');
  expect(Object.values(flags).every(value=>value===false),'No runtime administrative role attributes');
  const memberships=await owner.query('SELECT 1 FROM pg_auth_members WHERE member=(SELECT oid FROM pg_roles WHERE rolname=$1)',['hospital_app_runtime']);
  expect(memberships.rowCount===0,'Runtime has no inherited or assumable role memberships');
  const effective=(await runtime.query("SELECT c.relname AS table_name,has_table_privilege(current_user,c.oid,'SELECT') AS select,has_table_privilege(current_user,c.oid,'INSERT') AS insert,has_table_privilege(current_user,c.oid,'UPDATE') AS update,has_table_privilege(current_user,c.oid,'DELETE') AS delete,has_table_privilege(current_user,c.oid,'TRUNCATE') AS truncate,has_table_privilege(current_user,c.oid,'REFERENCES') AS references,has_table_privilege(current_user,c.oid,'TRIGGER') AS trigger,pg_has_role(current_user,c.relowner,'USAGE') AS owner_rights FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind='r' ORDER BY c.relname")).rows;
  report.runtimeTablePermissions=effective;
  const insertOnly=new Set(['hospitals','appointment_reminder_receipts']);
  for(const row of effective) {
    const expected={select:true,insert:row.table_name!=='cities',update:!['cities','security_sessions',...insertOnly].includes(row.table_name),delete:['security_sessions','security_rate_limits'].includes(row.table_name),truncate:false,references:false,trigger:false,owner_rights:false};
    expect(Object.entries(expected).every(([key,value])=>row[key]===value),row.table_name+' exact least-privilege grants; no ALTER/DROP ownership or TRUNCATE');
  }
  const {rows:[scope]}=await runtime.query("SELECT has_database_privilege(current_user,current_database(),'CREATE') AS database_create,has_database_privilege(current_user,current_database(),'TEMP') AS temp,has_schema_privilege(current_user,'public','CREATE') AS schema_create,pg_has_role(current_user,'hospital_db_owner','SET') AS can_set_owner,pg_has_role(current_user,'neon_superuser','SET') AS can_set_admin,pg_has_role(current_user,(SELECT nspowner FROM pg_namespace WHERE nspname='public'),'USAGE') AS schema_owner");
  expect(Object.values(scope).every(value=>value===false),'No schema creation, temp, schema ownership, owner or admin impersonation rights');
  const sequenceRights=(await runtime.query("SELECT c.relname AS name,has_sequence_privilege(current_user,c.oid,'USAGE') AS usage,has_sequence_privilege(current_user,c.oid,'SELECT') AS select,has_sequence_privilege(current_user,c.oid,'UPDATE') AS update FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind='S' ORDER BY c.relname")).rows;
  expect(sequenceRights.every(row=>row.usage===(row.name!=='cities_id_seq') && !row.select && !row.update),'Sequence USAGE only where inserts require it; no setval rights');
  const settings=(await runtime.query("SELECT current_setting('TimeZone') AS timezone,current_setting('statement_timeout') AS timeout,current_setting('lock_timeout') AS lock_timeout,current_setting('idle_in_transaction_session_timeout') AS idle_timeout,current_setting('transaction_read_only') AS read_only")).rows[0];
  expect(settings.timezone==='Europe/Istanbul' && settings.timeout==='30s' && settings.lock_timeout==='5s' && settings.idle_timeout==='30s' && settings.read_only==='on','Pooled runtime timeouts, timezone and read-only validation');
  report.runtimeSettings=settings;
  stage='synthetic fixtures and private credential comparison';
  const credentials=JSON.parse(fs.readFileSync(config.NEON_CREDENTIALS_FILE,'utf8'));
  const accounts={};
  for(const [role,table,identity] of [['patient','patients','00000000000'],['patientExtra','patients','00000000002'],['doctor','doctors','00000000001'],['doctorExtra','doctors','00000000003']]) {
    const row=(await runtime.query(`SELECT id,name,email,tc_no,password,reset_token,reset_token_hash,reset_token_expires${table==='doctors'?',status':''} FROM public.${table} WHERE tc_no=$1`,[identity])).rows[0];
    expect(Boolean(row) && row.name.startsWith('Demo ') && row.email.endsWith('@example.invalid') && !row.reset_token && !row.reset_token_hash && !row.reset_token_expires && (table!=='doctors'||row.status==='ACTIVE'),'Synthetic '+role+' metadata, approval and no reset secrets');
    expect(await bcrypt.compare(credentials[role].password,row.password),'Synthetic '+role+' private password matches stored bcrypt hash');
    expect(!await bcrypt.compare('synthetic-incorrect-password',row.password),'Synthetic '+role+' rejects incorrect password');
    accounts[role]={id:row.id,passwordHash:row.password};
  }
  expect(await bcrypt.compare(credentials.admin.password,credentials.admin.passwordHash),'Prepared environment admin password/hash match (no admin table required)');
  const fixtures=(await runtime.query("SELECT (SELECT count(*)::int FROM appointments WHERE notes NOT LIKE 'Sentetik demo:%') AS unexpected_notes,(SELECT count(*)::int FROM appointments WHERE doktor_notu IS NOT NULL AND doktor_notu NOT LIKE 'Sentetik demo%') AS unexpected_medical_notes,(SELECT count(*)::int FROM doctors d JOIN hospitals h ON h.id=d.hospital_id WHERE d.hospital<>h.name OR d.city<>h.city) AS hospital_mismatches,(SELECT count(*)::int FROM appointments a JOIN doctor_availabilities v ON v.doctor_id=a.doctor_id AND v.available_date=a.appointment_date AND v.available_time=a.appointment_time WHERE v.is_booked<>(a.status<>'İptal Edildi')) AS booking_mismatches")).rows[0];
  expect(Object.values(fixtures).every(value=>value===0),'Synthetic notes, doctor hospital relationships and slot booking state');
  report.appointmentStates=(await runtime.query('SELECT status,count(*)::int AS count FROM appointments GROUP BY status ORDER BY status')).rows;
  report.syntheticMedicalNotes=Number((await runtime.query('SELECT count(*) AS count FROM appointments WHERE doktor_notu IS NOT NULL')).rows[0].count);
  expect(report.syntheticMedicalNotes===1,'Synthetic completed consultation note exists');
  stage='application handlers with live read-only SQL';
  const f=fixture();
  Object.assign(f.env,{DEMO_MODE:'true',DEMO_PATIENT_ID:String(accounts.patient.id),DEMO_DOCTOR_ID:String(accounts.doctor.id),ADMIN_USERNAME:credentials.admin.username,ADMIN_PASSWORD_HASH:credentials.admin.passwordHash});
  const mockedQuery=f.pool.query.bind(f.pool);
  let liveReads=0;
  f.pool.query=async(sql,args=[])=>{
    if(/\bsecurity_(sessions|rate_limits)\b/.test(sql)) return mockedQuery(sql,args);
    if(!/^\s*SELECT\b/i.test(sql)) throw new Error('Production application writes are forbidden during verification');
    liveReads++; return runtime.query(sql,args);
  };
  f.pool.connect=async()=>{throw new Error('Transactional application mutations are forbidden during verification');};
  const invoke=async(path,method='GET',body)=>f.route(path.split('?')[0],method)(f.request(path,method,body));
  const assertResponse=async(path,status=200)=>{const response=await invoke(path);expect(response.status===status,path.split('?')[0]+' expected HTTP '+status);return response.json();};
  for(const path of ['/api/cities','/api/hospitals']) await assertResponse(path);
  expect((await invoke('/api/auth/login-patients','POST',{tc:'00000000000',password:credentials.patient.password})).status===200,'Actual patient login handler verifies live stored hash (session/quota writes mocked)');
  for(const path of ['/api/auth/session','/api/patient-profile',`/api/hasta-randevulari?patient_id=${accounts.patient.id}`,`/api/bildirimler?patient_id=${accounts.patient.id}`,'/api/doktorlar']) await assertResponse(path);
  const date=(await runtime.query("SELECT TO_CHAR((CURRENT_TIMESTAMP AT TIME ZONE 'Europe/Istanbul')::date+1,'YYYY-MM-DD') AS date")).rows[0].date;
  await assertResponse(`/api/uygun-saatler?doktor_id=${accounts.doctor.id}&tarih=${date}`);
  await assertResponse(`/api/hasta-randevulari?patient_id=${accounts.patientExtra.id}`,403);
  await assertResponse('/api/admin/doctors',403);
  expect((await invoke('/api/giris','POST',{tc:'00000000001',password:credentials.doctor.password})).status===200,'Actual approved doctor login handler verifies live stored hash');
  for(const path of [`/api/doktor-randevu-listesi?doktor_id=${accounts.doctor.id}`,`/api/doktor-randevulari?doktor_id=${accounts.doctor.id}&tarih=${date}`,`/api/doctor-bildirimler?doctor_id=${accounts.doctor.id}`]) await assertResponse(path);
  await assertResponse(`/api/doktor-randevu-listesi?doktor_id=${accounts.doctorExtra.id}`,403);
  expect((await invoke('/api/auth/admin-login','POST',{username:credentials.admin.username,password:credentials.admin.password})).status===200,'Actual environment admin login handler with private credentials');
  for(const path of ['/api/admin/doctors','/api/admin/hospitals']) await assertResponse(path);
  report.applicationLiveReads=liveReads;
  report.sessionAndQuotaWrites='mocked in memory; no production sessions or quotas created';
  report.demoAccountIds={patient:accounts.patient.id,doctor:accounts.doctor.id};
  expect(f.state.mail.length===0 && f.state.aiCalls===0,'No emails or AI requests during integration verification');
  const after={};
  for(const table of expectedTables) after[table]=Number((await runtime.query(`SELECT count(*) AS count FROM public.${table}`)).rows[0].count);
  expect(JSON.stringify(after)===JSON.stringify(counts),'All production record counts unchanged by verification');
  report.result='passed';
  report.finishedAt=new Date().toISOString();
  fs.writeFileSync('deployment/neon/provisioning-verification.json',JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({result:report.result,counts,checks:report.checks.length,applicationLiveReads:liveReads,destructiveProductionTests:false,externalAiOrEmailCalls:0}));
} catch(error) {
  report.result='failed'; report.failure={stage,sqlstate:/^[A-Z0-9]{5}$/.test(error?.code||'')?error.code:undefined,sensitiveDetailsWithheld:true};
  fs.writeFileSync('deployment/neon/provisioning-verification.json',JSON.stringify(report,null,2)+'\n');
  console.error('Read-only verification stopped: '+JSON.stringify(report.failure)); process.exitCode=1;
} finally {
  await Promise.all(clients.map(async client=>{await client.query('ROLLBACK').catch(()=>{});await client.end().catch(()=>{});}));
}
