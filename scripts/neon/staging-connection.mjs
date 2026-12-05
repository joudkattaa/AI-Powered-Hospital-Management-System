import fs from 'node:fs';
import {parseEnv} from 'node:util';
import pg from 'pg';
import {readCloudConfig} from './cloud-config.mjs';
import {readIsolatedStaging} from './staging-safety.mjs';
import {stagingFile} from './staging-config.mjs';

export async function connectStaging() {
  const staging=parseEnv(fs.readFileSync(stagingFile,'utf8'));
  const isolated=readIsolatedStaging(staging,readCloudConfig('.env.neon.local').config);
  const url=new URL(isolated.cloud.directUrl);
  for(const key of [...url.searchParams.keys()]) url.searchParams.delete(key);
  const client=new pg.Client({connectionString:url.toString(),ssl:{rejectUnauthorized:true,servername:url.hostname},connectionTimeoutMillis:15000,query_timeout:20000});
  client.on('error',()=>{});
  try {
    await client.connect();
    const {rows:[row]}=await client.query("SELECT current_setting('neon.project_id',true) AS project,current_setting('neon.branch_id',true) AS branch,current_database() AS database,current_user AS role");
    if(!client.connection.stream.authorized || row.project!==isolated.cloud.projectId || row.branch!==isolated.branchId || row.database!=='hospital_db' || row.role!=='hospital_db_owner') throw new Error();
    return {client,branchId:row.branch};
  } catch {await client.end().catch(()=>{});throw new Error('Isolated staging identity verification failed.');}
}
