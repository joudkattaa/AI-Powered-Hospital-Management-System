import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';
import ts from 'typescript';
import { inspectExport } from '../scripts/neon/schema-tools.mjs';
import { readCloudConfig } from '../scripts/neon/cloud-config.mjs';
import { target } from '../scripts/neon/plan.mjs';
import { fixture } from './helpers.mjs';

test('schema-only export passes a strict DDL and literal allowlist', () => {
  const audit = inspectExport();
  assert.equal(audit.tableCount, 8); assert(Object.values(audit.checks).every(Boolean));
  const base = fs.readFileSync('deployment/neon/000_base.sql', 'utf8');
  assert(base.includes(audit.sha256)); assert(!/\bOWNER TO\b|^COPY |^INSERT /m.test(base));
  assert(base.includes('appointment_time character varying(5)'));
});

test('minute-precision application writes match the verified varchar(5) schema', () => {
  const { timeOnly } = fixture().load('lib/validation.ts');
  assert.equal(timeOnly('09:30'), '09:30'); assert.equal(timeOnly('09:30:00'), '09:30');
  assert.throws(() => timeOnly('09:30:15'), e => e.status === 400);
});

test('Neon pool retains verified TLS and bounded pooling without unsupported startup settings', () => {
  const source = ts.transpileModule(fs.readFileSync('lib/db.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const make = env => {
    let configuration, attached = 0;
    class Pool { constructor(config) { configuration = config; } on() {} }
    const context = { exports: {}, URL, process: { env }, console: { error() {} }, require: name =>
      name === 'pg' ? { Pool } : name === '@vercel/functions' ? { attachDatabasePool() { attached++; } } : {} };
    vm.runInNewContext(source, context);
    return { configuration, attached };
  };
  const cloud = make({ VERCEL: '1', DATABASE_URL: 'postgresql://synthetic:placeholder@ep-synthetic-pooler.eu-central-1.aws.neon.tech/hospital_db?sslmode=no-verify&options=unsafe&statement_timeout=0' });
  assert.equal(cloud.configuration.ssl.rejectUnauthorized, true); assert.equal(cloud.configuration.max, 5);
  assert.equal(cloud.configuration.statement_timeout, undefined); assert.equal(cloud.configuration.query_timeout, 35000);
  assert(!cloud.configuration.connectionString.includes('sslmode')); assert(!cloud.configuration.connectionString.includes('options='));
  assert.equal(cloud.attached, 1);
  const local = make({ DB_USER: 'synthetic', DB_PASSWORD: 'placeholder', DB_NAME: 'synthetic' });
  assert.equal(local.configuration.ssl, false); assert.equal(local.configuration.statement_timeout, 30000); assert.equal(local.attached, 0);
});

test('separate cloud configuration rejects wrong host, region, database and local env paths', () => {
  const file = '.next/neon-test-config-' + process.pid;
  const config = {
    NEON_DIRECT_URL: 'postgresql://synthetic:placeholder@ep-synthetic.eu-central-1.aws.neon.tech/hospital_db',
    NEON_POOLED_URL: 'postgresql://synthetic:placeholder@ep-synthetic-pooler.eu-central-1.aws.neon.tech/hospital_db',
    NEON_EXPECTED_HOST: 'ep-synthetic.eu-central-1.aws.neon.tech', NEON_PROJECT_ID: target.projectId,
    NEON_ORG_ID: target.organizationId, NEON_BRANCH: target.branch, NEON_DATABASE: target.database,
  };
  const write = value => fs.writeFileSync(file, Object.entries(value).map(([k, v]) => `${k}=${v}`).join('\n'));
  try {
    write(config); assert.equal(readCloudConfig(file).hostname, config.NEON_EXPECTED_HOST);
    for (const override of [{ NEON_BRANCH: 'other' }, { NEON_EXPECTED_HOST: 'different.example.com' }, { NEON_DIRECT_URL: 'postgresql://synthetic:placeholder@localhost/hospital_db' }]) {
      write({ ...config, ...override }); assert.throws(() => readCloudConfig(file));
    }
    assert.throws(() => readCloudConfig('.env.local')); assert.throws(() => readCloudConfig('.env'));
  } finally { fs.unlinkSync(file); }
});

test('import plan is offline by default and contains no connection strings', () => {
  const result = spawnSync(process.execPath, ['scripts/neon/import.mjs', '--plan'], { encoding: 'utf8' });
  assert.equal(result.status, 0); const plan = JSON.parse(result.stdout);
  assert.equal(plan.mode, 'OFFLINE PLAN ONLY'); assert.equal(plan.target.projectId, target.projectId);
  assert(!/postgres(?:ql)?:\/\//.test(result.stdout));
});
