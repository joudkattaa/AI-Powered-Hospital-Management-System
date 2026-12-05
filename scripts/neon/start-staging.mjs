import fs from 'node:fs';
import { parseEnv } from 'node:util';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { readCloudConfig } from './cloud-config.mjs';
import { stagingFile,stagingEnvironment } from './staging-config.mjs';
import {readIsolatedStaging} from './staging-safety.mjs';
import pg from 'pg';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

try {
  if (process.env.VERCEL || process.env.NODE_ENV === 'production') throw new Error('Local staging launcher cannot run in public deployment.');
  if(process.argv.length>3 || (process.argv[2] && !['--check','--start','--workflow-tests'].includes(process.argv[2]))) throw new Error();
  const config=parseEnv(fs.readFileSync(stagingFile,'utf8'));
  const cloud=readCloudConfig('.env.neon.local').config;
  const isolated=readIsolatedStaging(config,cloud);
  const env=stagingEnvironment(fs.readFileSync('.env.example','utf8'),config,process.env);
  const approvalFile='secrets/neon/ai-usage-approval.json';
  const approval=fs.existsSync(approvalFile)?JSON.parse(fs.readFileSync(approvalFile,'utf8')):null;
  const liveAiEnabled=approval?.freeTierBillingDisabledConfirmed===true;
  if(!liveAiEnabled) env.GEMINI_API_KEY='';
  if(!['--start','--workflow-tests'].includes(process.argv[2])) {
    console.log(JSON.stringify({mode:'configuration check only; no server or network connection started',stagingBranchId:isolated.branchId,runtimeRole:'hospital_app_runtime',demoMode:true,localPort:3100,geminiConfigured:Boolean(config.GEMINI_API_KEY&&config.GEMINI_MODEL),liveAiEnabled,smtpConfigured:Boolean(config.SMTP_HOST&&config.SMTP_USER&&config.SMTP_PASSWORD)}));
  } else {
    const url=new URL(config.DATABASE_URL);
    for(const key of [...url.searchParams.keys()]) url.searchParams.delete(key);
    const client=new pg.Client({connectionString:url.toString(),ssl:{rejectUnauthorized:true,servername:url.hostname},connectionTimeoutMillis:15000,query_timeout:15000});
    client.on('error',()=>{});
    try {
      await client.connect();
      const {rows:[identity]}=await client.query("SELECT current_setting('neon.project_id',true) AS project,current_setting('neon.branch_id',true) AS branch,current_user AS role,current_database() AS database");
      if(!client.connection.stream.authorized || identity.project!==isolated.cloud.projectId || identity.branch!==isolated.branchId || identity.role!=='hospital_app_runtime' || identity.database!=='hospital_db') throw new Error();
    } finally {await client.end().catch(()=>{});}
    if(process.argv[2]==='--workflow-tests') {
      // Full workflows are tested only on the verified child branch and loopback.
      // The public demonstration configuration remains DEMO_MODE=true on disk.
      env.DEMO_MODE='false';
      env.STAGING_CAPTURE_MAIL='1';
      env.SMTP_HOST='capture.invalid';env.SMTP_USER='synthetic';env.SMTP_PASSWORD='synthetic';env.EMAIL_FROM='demo@example.invalid';
      env.NODE_OPTIONS=`--import="${pathToFileURL(path.resolve('scripts/neon/capture-staging-mail.mjs')).href}"`;
    }
    const require=createRequire(import.meta.url);
    const result=spawnSync(process.execPath,[require.resolve('next/dist/bin/next'),'dev','--hostname','127.0.0.1','--port','3100'],{env,stdio:'inherit',windowsHide:true});
    process.exitCode=result.status??1;
  }
} catch {
  console.error('Staging configuration check failed. Secrets and connection strings withheld.');
  process.exitCode=1;
}
