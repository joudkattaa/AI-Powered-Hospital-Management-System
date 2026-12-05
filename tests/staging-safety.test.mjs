import test from 'node:test';
import assert from 'node:assert/strict';
import {validateIsolatedStaging} from '../scripts/neon/staging-safety.mjs';
import {target} from '../scripts/neon/plan.mjs';
import {fixture} from './helpers.mjs';
import {spawnSync} from 'node:child_process';

test('local workflow launcher refuses Vercel before reading private staging configuration',()=>{
  const result=spawnSync(process.execPath,['scripts/neon/start-staging.mjs','--workflow-tests'],{encoding:'utf8',env:{...process.env,VERCEL:'1'}});
  assert.equal(result.status,1);
  assert.ok(!result.stdout.includes('Ready'));
});

test('Vercel rejects workflow flags even when protected demo mode is configured',()=>{
  const f=fixture();f.env.VERCEL='1';f.env.DEMO_MODE='true';f.env.STAGING_CAPTURE_MAIL='1';
  assert.throws(()=>f.load('lib/demo/policy.ts').demoMode());
});

test('staging refuses production, mismatched branches and owner runtime credentials',()=>{
  const production={NEON_DIRECT_URL:'postgresql://hospital_db_owner:synthetic@ep-production.eu-central-1.aws.neon.tech/hospital_db'};
  const cloud={projectId:target.projectId,parentId:target.branchId,branchId:'br-synthetic-staging',branchName:'phase-5-staging',directUrl:'postgresql://hospital_db_owner:synthetic@ep-staging.eu-central-1.aws.neon.tech/hospital_db',pooledUrl:'postgresql://hospital_app_runtime:synthetic@ep-staging-pooler.eu-central-1.aws.neon.tech/hospital_db'};
  const staging={DATABASE_URL:cloud.pooledUrl};
  assert.equal(validateIsolatedStaging(staging,cloud,production).branchId,cloud.branchId);
  assert.throws(()=>validateIsolatedStaging(staging,{...cloud,branchId:target.branchId},production));
  assert.throws(()=>validateIsolatedStaging(staging,{...cloud,parentId:'br-other'},production));
  assert.throws(()=>validateIsolatedStaging(staging,{...cloud,directUrl:production.NEON_DIRECT_URL},production));
  assert.throws(()=>validateIsolatedStaging({DATABASE_URL:production.NEON_DIRECT_URL},cloud,production));
  const privileged={...cloud,pooledUrl:cloud.pooledUrl.replace('hospital_app_runtime','hospital_db_owner')};
  assert.throws(()=>validateIsolatedStaging({DATABASE_URL:privileged.pooledUrl},privileged,production));
});
