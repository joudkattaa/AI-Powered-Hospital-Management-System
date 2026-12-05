import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseEnv } from 'node:util';
import { createStagingConfig,serializeStagingConfig,stagingEnvironment } from '../scripts/neon/staging-config.mjs';
import { renderBase,inspectExport } from '../scripts/neon/schema-tools.mjs';
import { migrationFiles,seedFile,runtimeGrantsFile } from '../scripts/neon/plan.mjs';

test('import dependency order includes seed before least-privilege grants',()=>{
  const plan=[...migrationFiles,seedFile,runtimeGrantsFile];
  assert.deepEqual(plan,['deployment/neon/000_base.sql','migrations/001_security.sql','migrations/002_reliability.sql','migrations/003_demo.sql','deployment/neon/004_compatibility.sql','deployment/neon/005_synthetic_seed.sql','deployment/neon/006_runtime_grants.sql']);
  assert.equal(fs.readFileSync(plan[0],'utf8'),renderBase(inspectExport()));
});

test('staging configuration overrides every local service setting and contains only runtime credentials',()=>{
  const template=fs.readFileSync('.env.example','utf8');
  const pooled='postgresql://hospital_app_runtime:synthetic@ep-synthetic-pooler.eu-central-1.aws.neon.tech/hospital_db?sslmode=verify-full';
  const config=createStagingConfig(template,pooled,{admin:{username:'synthetic-admin',passwordHash:'synthetic-hash'}},{patient:1,doctor:1},Buffer.from('synthetic sample'));
  const parsed=parseEnv(serializeStagingConfig(config));
  assert.deepEqual({...parsed},config);
  const env=stagingEnvironment(template,config,{DATABASE_URL:'local-placeholder',SMTP_PASSWORD:'local-placeholder',GEMINI_API_KEY:'local-placeholder',NEON_DIRECT_URL:'owner-placeholder',NEON_API_KEY:'placeholder'});
  assert.equal(env.DATABASE_URL,pooled);
  assert.equal(env.SMTP_PASSWORD,'');assert.equal(env.GEMINI_API_KEY,'');
  assert.equal(env.DB_PASSWORD,'');assert.equal(env.DB_PORT,'1');
  assert.equal(env.DEMO_MODE,'true');assert.equal(env.NODE_ENV,'development');
  assert.ok(!('NEON_DIRECT_URL' in env));assert.ok(!('NEON_API_KEY' in env));
  assert.equal(Buffer.from(config.SESSION_SECRET,'base64url').length,48);
  assert.notEqual(config.SESSION_SECRET,config.CRON_SECRET);
  assert.throws(()=>stagingEnvironment(template,{...config,DEMO_MODE:'false'}));
  assert.throws(()=>serializeStagingConfig({APP_URL:'unsafe\nvalue'}));
});

test('production verifier uses read-only transactions and mocks session and quota writes',()=>{
  const source=fs.readFileSync('scripts/neon/verify-provisioning.mjs','utf8');
  assert.ok(source.includes('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY'));
  assert.ok(source.includes('Production application writes are forbidden'));
  assert.ok(source.includes('mockedQuery(sql,args)'));
  assert.ok(!/await\s+\w+\.query\(['"`](?:DROP|TRUNCATE|ALTER|INSERT|UPDATE|DELETE)\b/i.test(source));
});
