import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseEnv } from 'node:util';
import { createRuntimePassword, updatePrivateConfig } from '../scripts/neon/runtime-role.mjs';

test('runtime passwords use independent 32-byte cryptographic random values', () => {
  const first = createRuntimePassword();
  assert.match(first,/^[A-Za-z0-9_-]{43}$/);
  assert.equal(Buffer.from(first,'base64url').length,32);
  assert.notEqual(first,createRuntimePassword());
});

test('private configuration updates preserve the direct URL, comments and CRLF', () => {
  const input = "# synthetic only\r\nNEON_DIRECT_URL='postgres://owner:synthetic@example.invalid/db'\r\nNEON_EXPECTED_HOST=placeholder\r\nNEON_POOLED_URL=placeholder\r\n";
  const result = updatePrivateConfig(input,{NEON_EXPECTED_HOST:'synthetic.example.invalid',NEON_POOLED_URL:'postgres://runtime:synthetic@example.invalid/db'});
  assert.equal(parseEnv(result).NEON_DIRECT_URL,parseEnv(input).NEON_DIRECT_URL);
  assert.equal(parseEnv(result).NEON_EXPECTED_HOST,'synthetic.example.invalid');
  assert.ok(result.startsWith('# synthetic only\r\n'));
  assert.ok(!result.replaceAll('\r\n','').includes('\n'));
  assert.throws(()=>updatePrivateConfig('NEON_EXPECTED_HOST=a\nNEON_EXPECTED_HOST=b\n',{NEON_EXPECTED_HOST:'c'}));
  assert.throws(()=>updatePrivateConfig('',{DATABASE_URL:'synthetic'}));
  assert.throws(()=>updatePrivateConfig('',{NEON_EXPECTED_HOST:'a\nb'}));
});

test('future grants are explicit, preserve workflows, and omit destructive schema privileges', () => {
  const sql=fs.readFileSync('deployment/neon/006_runtime_grants.sql','utf8');
  const grants=sql.split('\n').filter(line=>!line.trim().startsWith('--')).join('\n');
  assert.ok(!/GRANT\s+ALL|WITH GRANT OPTION|ALTER DEFAULT PRIVILEGES|GRANT\s+TRUNCATE/i.test(grants));
  for (const table of ['patients','doctors','appointments','doctor_availabilities','notifications','doctor_notifications','hospitals','cities','security_sessions','security_rate_limits','appointment_reminder_receipts','demo_approved_texts']) assert.ok(grants.includes('public.'+table));
  assert.match(grants,/GRANT SELECT, INSERT, DELETE ON public.security_sessions/);
  assert.match(grants,/GRANT SELECT, INSERT, UPDATE, DELETE ON public.security_rate_limits/);
});
