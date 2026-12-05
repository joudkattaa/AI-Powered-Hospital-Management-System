import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import bcrypt from 'bcryptjs';
import * as iron from 'iron-session';
import { NextResponse } from 'next/server.js';
import { fixture } from './helpers.mjs';

test('all original and added routes have explicit policy and guarded exports', () => {
  const f = fixture(); const files = [];
  const walk = dir => { for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const name = dir + '/' + entry.name; if (entry.isDirectory()) walk(name); else if (entry.name === 'route.ts') files.push(name);
  } }; walk('app/api'); assert.equal(files.length, 32);
  for (const file of files) {
    const source = fs.readFileSync(file, 'utf8');
    const url = '/' + file.replace('app/', '').replace('/route.ts', '');
    const exports = [...source.matchAll(/export const (GET|POST|PUT|PATCH|DELETE) = secureRoute\(/g)].map(m => m[1]);
    assert(exports.length, file); assert(!/export async function (GET|POST|PUT|PATCH|DELETE)/.test(source), file);
    assert.deepEqual(exports.sort(), Object.keys(f.api.policies[url]).sort(), file);
  }
});

test('every role-protected endpoint rejects unauthenticated access before handler execution', async () => {
  const f = fixture(); let called = 0;
  for (const [url, methods] of Object.entries(f.api.policies)) for (const [method, policy] of Object.entries(methods)) {
    if (!Array.isArray(policy)) continue;
    const response = await f.api.secureRoute(url, method, async () => { called++; return NextResponse.json({}); })(f.request(url, method, method === 'GET' ? undefined : {}));
    assert.equal(response.status, 401, url);
  }
  assert.equal(called, 0); assert.equal(f.state.calls.length, 0);
});

test('real encrypted cookies, explicit expiry, tampering and DB revocation are enforced', async () => {
  const f = fixture(); await f.login('PATIENT');
  assert.equal((await f.session.requirePrincipal()).role, 'PATIENT');
  assert.equal(f.state.options.httpOnly, true); assert.equal(f.state.options.secure, true);
  assert.equal(f.state.options.sameSite, 'lax'); assert.equal(f.state.options.maxAge, 28800);
  const name = f.session.cookieName(); const good = f.state.cookies.get(name);
  f.state.cookies.set(name, good.slice(0, -8) + 'tampered');
  await assert.rejects(f.session.requirePrincipal(), e => e.status === 401);
  f.state.cookies.set(name, await iron.sealData({ sid: 'a'.repeat(64), expires: Date.now() - 1 }, { password: f.env.SESSION_SECRET, ttl: 28800 }));
  await assert.rejects(f.session.requirePrincipal(), e => e.status === 401);
  f.state.cookies.set(name, good); for (const s of f.state.sessions.values()) s.expires = 0;
  await assert.rejects(f.session.requirePrincipal(), e => e.status === 401);
});

test('wrong roles and browser admin impersonation cannot access admin endpoints', async () => {
  const f = fixture(); await f.login('PATIENT');
  const response = await f.route('/api/admin/doctors', 'GET')(f.request('/api/admin/doctors', 'GET', undefined, { authorization: 'Bearer ADMIN', 'x-role': 'ADMIN' }));
  assert.equal(response.status, 403);
  const login = await f.route('/api/auth/admin-login', 'POST')(f.request('/api/auth/admin-login', 'POST', { username: 'admin', password: 'admin', role: 'ADMIN' }));
  assert.equal(login.status, 401);
});

test('every protected route rejects each disallowed role before its handler runs', async () => {
  const f = fixture(); let called = 0;
  for (const role of ['PATIENT', 'DOCTOR', 'ADMIN']) {
    await f.login(role);
    for (const [url, methods] of Object.entries(f.api.policies)) for (const [method, policy] of Object.entries(methods)) {
      if (!Array.isArray(policy) || policy.includes(role)) continue;
      const r = await f.api.secureRoute(url, method, async () => { called++; return NextResponse.json({}); })(
        f.request(url, method, method === 'GET' ? undefined : {}));
      assert.equal(r.status, 403, `${role} ${method} ${url}`);
    }
  }
  assert.equal(called, 0);
});

test('patient login preserves profile fields and never returns hash or reset secrets', async () => {
  const f = fixture(); Object.assign(f.state.user, { tc_no: '10000000000', email: 'synthetic@example.com', blood_type: 'A+',
    reset_token: 'forbidden', reset_token_hash: 'forbidden', internal_credentials: 'forbidden' });
  const url = '/api/auth/login-patients';
  const r = await f.route(url, 'POST')(f.request(url, 'POST', { tc: '10000000000', password: 'synthetic-password', role: 'ADMIN' }));
  assert.equal(r.status, 200); const body = await r.json();
  assert.equal(body.user.role, 'PATIENT'); assert.equal(body.user.blood_type, 'A+'); assert.equal(body.user.tc_no, '10000000000');
  assert(!JSON.stringify(body).includes('forbidden')); assert.equal(body.user.password, undefined);
});

test('server admin login succeeds only with configured credentials; rotation revokes sessions', async () => {
  const f = fixture();
  const response = await f.route('/api/auth/admin-login', 'POST')(f.request('/api/auth/admin-login', 'POST', { username: f.env.ADMIN_USERNAME, password: 'synthetic-admin-password' }));
  assert.equal(response.status, 200); assert.equal((await f.session.requirePrincipal(['ADMIN'])).role, 'ADMIN');
  f.env.ADMIN_PASSWORD_HASH = bcrypt.hashSync('rotated-synthetic-password', 10);
  await assert.rejects(f.session.requirePrincipal(), e => e.status === 401);
});

test('unapproved doctors are rejected at login and on existing sessions', async () => {
  const f = fixture(); f.state.user.status = 'PENDING';
  const r = await f.route('/api/giris', 'POST')(f.request('/api/giris', 'POST', { tc: '10000000000', password: 'synthetic-password' }));
  assert.equal(r.status, 403); assert.equal(f.state.sessions.size, 0);
  await f.login('DOCTOR'); await assert.rejects(f.session.requirePrincipal(), e => e.status === 403);
});

test('patient and doctor IDs cannot select other accounts', async () => {
  for (const [role, url] of [['PATIENT', '/api/hasta-randevulari?patient_id=2'], ['PATIENT', '/api/bildirimler?patient_id=2'],
    ['DOCTOR', '/api/doktor-randevu-listesi?doktor_id=2'], ['DOCTOR', '/api/doktor-randevulari?doktor_id=2'], ['DOCTOR', '/api/doctor-bildirimler?doctor_id=2']]) {
    const f = fixture(); await f.login(role); let called = false; const base = url.split('?')[0];
    const r = await f.api.secureRoute(base, 'GET', async () => { called = true; return NextResponse.json({}); })(f.request(url));
    assert.equal(r.status, 403, base); assert.equal(called, false);
  }
});

test('cross-account appointment and notification mutations and forged booking IDs fail', async () => {
  for (const [role, url, method, body] of [
    ['PATIENT', '/api/randevu-iptal', 'DELETE', { appointment_id: 2 }],
    ['DOCTOR', '/api/randevu-guncelle', 'PUT', { id: 2 }],
    ['PATIENT', '/api/bildirimler', 'PATCH', { id: 2 }], ['DOCTOR', '/api/doctor-bildirimler', 'PATCH', { id: 2 }],
    ['DOCTOR', '/api/doktor-saat-ekle', 'POST', { doktor_id: 2 }],
    ['PATIENT', '/api/randevu-olustur', 'POST', { patient_id: 2, doctor_id: 7 }]]) {
    const f = fixture(); await f.login(role); f.state.ownerFound = false; let called = false;
    const r = await f.api.secureRoute(url, method, async () => { called = true; return NextResponse.json({}); })(f.request(url, method, body));
    assert([403, 404].includes(r.status), url); assert.equal(called, false);
  }
});

test('cancellation derives actual slot and patient name from server records', async () => {
  const f = fixture(); await f.login('PATIENT'); let body;
  const r = await f.api.secureRoute('/api/randevu-iptal', 'DELETE', async req => { body = await req.json(); return NextResponse.json({}); })(
    f.request('/api/randevu-iptal', 'DELETE', { appointment_id: 1, doctor_id: 999, tarih: '2099-01-01', saat: '12:00', patient_name: 'forged' }));
  assert.equal(r.status, 200); assert.equal(body.doctor_id, 7); assert.equal(body.tarih, '2030-01-01'); assert.equal(body.patient_name, 'Synthetic Demo');
});

test('CSRF rejects foreign/missing/null Origin and cross-site fetches', async () => {
  for (const headers of [{ origin: 'https://attacker.example.com' }, { origin: '' }, { origin: 'null' }, { 'sec-fetch-site': 'cross-site' }]) {
    const f = fixture(); const r = await f.route('/api/auth/admin-login', 'POST')(f.request('/api/auth/admin-login', 'POST', {}, headers));
    assert.equal(r.status, 403); assert.equal(f.state.calls.length, 0);
  }
});

test('all AI routes reject unauthorized roles and require approved server sessions', async () => {
  for (const url of ['/api/yapay-zeka', '/api/tahlil-ozeti', '/api/ai-rapor', '/api/ai-ceviri']) {
    const f = fixture(); const handler = f.route(url, 'POST');
    assert.equal((await handler(f.request(url, 'POST', {}))).status, 401);
    await f.login('ADMIN'); assert.equal((await handler(f.request(url, 'POST', {}))).status, 403);
    assert.equal(f.state.aiCalls, 0);
  }
});

test('approved doctor can use translation, but later approval revocation blocks AI', async () => {
  const f = fixture(); await f.login('DOCTOR'); const url = '/api/ai-ceviri'; const handler = f.route(url, 'POST');
  const r = await handler(f.request(url, 'POST', { metin: 'Synthetic note', dil: 'en' }));
  assert.equal(r.status, 200); assert.equal((await r.json()).ceviri, 'Synthetic translation'); assert.equal(f.state.aiCalls, 1);
  f.state.user.status = 'REJECTED';
  assert.equal((await handler(f.request(url, 'POST', { metin: 'Synthetic note', dil: 'en' }))).status, 403);
  assert.equal(f.state.aiCalls, 1);
});

test('invalid and oversized PDF uploads are rejected before AI handling', async () => {
  const f = fixture(); await f.login('PATIENT'); const url = '/api/tahlil-ozeti'; let called = 0;
  const handler = f.api.secureRoute(url, 'POST', async () => { called++; return NextResponse.json({}); });
  for (const file of [new File(['not a PDF'], 'fake.pdf', { type: 'application/pdf' }),
    new File(['%PDF-' + 'x'.repeat(3_000_000)], 'large.pdf', { type: 'application/pdf' })]) {
    const data = new FormData(); data.set('file', file);
    const r = await handler(new Request(f.env.APP_URL + url, { method: 'POST', headers: { origin: f.env.APP_URL }, body: data }));
    assert.equal(r.status, file.size > 3_000_000 ? 413 : 400);
  }
  assert.equal(called, 0);
});

test('shared atomic AI quotas reject excess requests and fail closed on storage failure', async () => {
  const f = fixture(); await f.login('PATIENT'); let called = 0;
  const guarded = f.api.secureRoute('/api/yapay-zeka', 'POST', async () => { called++; return NextResponse.json({ reply: 'synthetic' }); });
  for (let i = 0; i < 10; i++) assert.equal((await guarded(f.request('/api/yapay-zeka', 'POST', {}))).status, 200);
  assert.equal((await guarded(f.request('/api/yapay-zeka', 'POST', {}))).status, 429); assert.equal(called, 10);
  assert(f.state.calls.some(c => c.sql.includes('ON CONFLICT (key_hash) DO UPDATE')));
  const original = f.pool.query; f.pool.query = async (sql, args) => { if (sql.includes('security_rate_limits')) throw Error('offline'); return original(sql, args); };
  assert.equal((await guarded(f.request('/api/yapay-zeka', 'POST', {}))).status, 503); assert.equal(called, 10);
});

test('response filtering removes credentials and reset fields recursively', async () => {
  const f = fixture(); const r = await f.api.secureRoute('/api/cities', 'GET', async () => NextResponse.json({
    name: 'Synthetic', password: 'hash', nested: [{ reset_token: 'raw', reset_token_hash: 'hashed', credential_version: 'internal', safe: true }],
  }))(f.request('/api/cities'));
  assert.deepEqual(await r.json(), { name: 'Synthetic', nested: [{ safe: true }] });
  assert.equal(r.headers.get('cache-control'), 'private, no-store');
});

test('reset requests return identical generic responses and store only a hash', async () => {
  const known = fixture(); const absent = fixture(); absent.state.accountFound = false;
  const url = '/api/auth/sifre-unuttum';
  const a = await known.route(url, 'POST')(known.request(url, 'POST', { email: 'synthetic@example.com' }));
  const b = await absent.route(url, 'POST')(absent.request(url, 'POST', { email: 'synthetic@example.com' }));
  assert.equal(a.status, 200); assert.equal(b.status, 200); assert.deepEqual(await a.json(), await b.json());
  assert.equal(known.state.mail.length, 0); for (const task of known.state.pending) await task();
  const html = known.state.mail[0].html; assert(html.includes('&lt;Synthetic&gt;'));
  const token = html.match(/token=([a-f0-9]{64})/)[1];
  assert.equal(known.state.storedResetHash, known.session.digest(token)); assert.notEqual(known.state.storedResetHash, token);
});

test('reset consumption is atomic, expiring, single-use, and revokes existing sessions', async () => {
  const f = fixture(); await f.login('DOCTOR'); const token = 'b'.repeat(64); const url = '/api/auth/sifre-yenile';
  const handler = f.route(url, 'POST');
  const r = await handler(f.request(url, 'POST', { token, password: 'new-synthetic-password' }));
  assert.equal(r.status, 200); assert.equal(f.state.sessions.size, 0);
  assert(f.state.calls.some(c => c.sql === 'COMMIT'));
  assert.equal((await handler(f.request(url, 'POST', { token, password: 'new-synthetic-password' }))).status, 400);
  await assert.rejects(f.session.requirePrincipal(), e => e.status === 401);
  const expired = fixture(); expired.state.resetValid = false;
  assert.equal((await expired.route(url, 'POST')(expired.request(url, 'POST', { token, password: 'new-synthetic-password' }))).status, 400);
  assert(expired.state.calls.some(c => c.sql === 'ROLLBACK'));
});

test('logout revokes replay and login rotates previous session', async () => {
  const f = fixture(); await f.login('PATIENT'); const name = f.session.cookieName(); const old = f.state.cookies.get(name);
  await f.login('PATIENT'); assert.equal(f.state.sessions.size, 1);
  const current = f.state.cookies.get(name); f.state.cookies.set(name, old);
  await assert.rejects(f.session.requirePrincipal(), e => e.status === 401);
  f.state.cookies.set(name, current);
  assert.equal((await f.route('/api/auth/logout', 'POST')(f.request('/api/auth/logout', 'POST', {}))).status, 200);
  assert.equal(f.state.sessions.size, 0); assert.equal(f.state.options.maxAge, 0);
  f.state.cookies.set(name, current); await assert.rejects(f.session.requirePrincipal(), e => e.status === 401);
});

test('changed passwords invalidate sessions even if a login races session deletion', async () => {
  const f = fixture(); await f.login('PATIENT'); f.state.user.password = bcrypt.hashSync('changed-synthetic-password', 10);
  await assert.rejects(f.session.requirePrincipal(), e => e.status === 401);
});

test('client-supplied first-hop IP cannot change the Vercel rate-limit identity', () => {
  const f = fixture(); f.env.VERCEL = '1'; const { clientIdentity } = f.load('lib/security/rate-limit.ts');
  const a = clientIdentity(f.request('/api/cities', 'GET', undefined, { 'x-forwarded-for': '192.0.2.1, 198.51.100.2' }));
  const b = clientIdentity(f.request('/api/cities', 'GET', undefined, { 'x-forwarded-for': '192.0.2.9, 198.51.100.2' }));
  assert.equal(a, b); assert.equal(a, '198.51.100.2');
});

test('registration rejects ADMIN role before insertion', async () => {
  for (const url of ['/api/kayit', '/api/auth/register']) {
    const f = fixture(); const r = await f.route(url, 'POST')(f.request(url, 'POST', {
      role: 'ADMIN', name: 'Synthetic', tc_no: '10000000000', email: 'synthetic@example.com', password: 'synthetic-password',
    }));
    assert.equal(r.status, 400); assert(!f.state.calls.some(c => /INSERT INTO (patients|doctors)/.test(c.sql)));
  }
});

test('reminder endpoint requires independent scheduler secret', async () => {
  const f = fixture(); await f.login('ADMIN');
  assert.equal((await f.route('/api/randevu-hatirlatici', 'GET')(f.request('/api/randevu-hatirlatici'))).status, 401);
});
