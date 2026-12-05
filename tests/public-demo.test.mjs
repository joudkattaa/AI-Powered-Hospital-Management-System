import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './helpers.mjs';

const url = '/api/auth/demo-login';
function demo(role = 'PATIENT') {
  const f = fixture(); f.env.DEMO_MODE = 'true'; f.env.DEMO_PATIENT_ID = '1'; f.env.DEMO_DOCTOR_ID = '1';
  f.state.user.tc_no = role === 'DOCTOR' ? '00000000001' : '00000000000';
  return f;
}
async function enter(f, role) {
  const response = await f.route(url, 'POST')(f.request(url, 'POST', { role }));
  assert.equal(response.status, 200); return response.json();
}
test('demo disabled by default and strict role-only input rejects credential and ID injection', async () => {
  const f = fixture();
  assert.equal((await f.route(url, 'GET')(f.request(url))).status, 200);
  assert.equal((await f.route(url, 'POST')(f.request(url, 'POST', { role: 'ADMIN' }))).status, 404);
  f.env.DEMO_MODE = 'TRUE';
  assert.equal((await f.route(url, 'POST')(f.request(url, 'POST', { role: 'ADMIN' }))).status, 404);
  f.env.DEMO_MODE = 'true';
  for (const body of [{}, { role: 'ROOT' }, { role: 'ADMIN', id: '2' }, { role: 'ADMIN', password: 'x' }])
    assert.equal((await f.route(url, 'POST')(f.request(url, 'POST', body))).status, 400);
});
test('all three demo logins use secure sessions and never return secrets', async () => {
  for (const role of ['PATIENT', 'DOCTOR', 'ADMIN']) {
    const f = demo(role); const data = await enter(f, role);
    assert.equal(data.user.role, role); assert.equal(data.user.readOnly, true);
    assert.equal((await f.session.requirePrincipal()).demo, true);
    assert.equal(f.state.options.httpOnly, true); assert.equal(f.state.options.secure, true);
    assert.equal(f.state.options.sameSite, 'lax');
    for (const session of f.state.sessions.values()) assert.match(session.credential_version, /^[a-f0-9]{64}$/);
    assert.ok(!/password|credential|token_hash/.test(JSON.stringify(data)));
    const response = await f.route('/api/auth/session','GET')(f.request('/api/auth/session'));
    assert.equal((await response.json()).user.demo, true);
    f.env.DEMO_MODE = 'false'; await assert.rejects(f.session.requirePrincipal(), e => e.status === 401);
  }
});
test('missing, non-synthetic and unapproved existing accounts fail closed', async () => {
  for (const kind of ['missing', 'identity', 'status', 'configuration']) {
    const f = demo('DOCTOR');
    if (kind === 'missing') f.state.accountFound = false;
    if (kind === 'identity') f.state.user.tc_no = '11111111111';
    if (kind === 'status') f.state.user.status = 'PENDING';
    if (kind === 'configuration') delete f.env.DEMO_DOCTOR_ID;
    assert.ok((await f.route(url,'POST')(f.request(url,'POST',{role:'DOCTOR'}))).status >= 400);
    assert.equal(f.state.sessions.size, 0);
  }
});
test('demo login rejects foreign/missing origins and rate limits public authentication', async () => {
  const f = demo();
  for (const origin of ['', 'https://evil.invalid']) assert.equal((await f.route(url,'POST')(f.request(url,'POST',{role:'PATIENT'},{origin}))).status,403);
  for (let n=0;n<10;n++) await enter(f,'PATIENT');
  assert.equal((await f.route(url,'POST')(f.request(url,'POST',{role:'PATIENT'}))).status,429);
});
test('every role-policy route is read-only or denied before handler; new routes fail closed', async () => {
  for (const role of ['PATIENT','DOCTOR','ADMIN']) {
    const f=demo(role); await enter(f,role); let called=0;
    for (const [path,methods] of Object.entries(f.api.policies)) for (const [method,policy] of Object.entries(methods)) {
      if (!Array.isArray(policy)) continue;
      const before=f.state.calls.length;
      const response=await f.api.secureRoute(path,method,async()=>{called++;return new Response('{}');})(f.request(path,method,method==='GET'?undefined:{}));
      if (['/api/yapay-zeka','/api/tahlil-ozeti','/api/ai-rapor','/api/ai-ceviri'].includes(path) && policy.includes(role)) { assert.equal(response.status,503,path); continue; }
      assert.notEqual(response.status,503,path);
      if (!policy.includes(role) || method!=='GET') assert.equal(response.status,403,path);
      const queries=f.state.calls.slice(before).map(c=>c.sql);
      assert.ok(queries.every(sql=>sql.includes('security_sessions') || sql.includes('security_rate_limits') || /SELECT id, name, password/.test(sql)),path);
    }
    f.api.policies['/api/future']={GET:[role]};
    assert.equal((await f.api.secureRoute('/api/future','GET',async()=>{called++;})(f.request('/api/future'))).status,403);
    assert.equal(called,0);
    await f.login(role);
    assert.equal((await f.session.requirePrincipal()).demo,true);
    const mutation=role==='ADMIN'?'/api/admin/hospitals':role==='DOCTOR'?'/api/doktor-saat-ekle':'/api/randevu-olustur';
    assert.equal((await f.route(mutation,'POST')(f.request(mutation,'POST',{}))).status,403);
  }
});
test('public demo cannot escalate RBAC, see other owners, mutate shared data or affect another session', async () => {
  const f=demo(); await enter(f,'PATIENT');
  const cookie=f.state.cookies.get(f.session.cookieName());
  assert.equal((await f.route('/api/admin/doctors','GET')(f.request('/api/admin/doctors'))).status,403);
  assert.equal((await f.route('/api/hasta-randevulari','GET')(f.request('/api/hasta-randevulari?patient_id=2'))).status,403);
  const before=await (await f.route('/api/hasta-randevulari','GET')(f.request('/api/hasta-randevulari?patient_id=1'))).text();
  f.state.cookies.clear(); await enter(f,'PATIENT'); const second=f.state.cookies.get(f.session.cookieName());
  assert.notEqual(second,cookie); assert.equal(f.state.sessions.size,2);
  assert.equal((await f.route('/api/randevu-olustur','POST')(f.request('/api/randevu-olustur','POST',{}))).status,403);
  await f.session.logout(); f.state.cookies.set(f.session.cookieName(),cookie);
  assert.equal(await (await f.route('/api/hasta-randevulari','GET')(f.request('/api/hasta-randevulari?patient_id=1'))).text(),before);
  await enter(f,'PATIENT'); f.state.cookies.set(f.session.cookieName(),cookie);
  await assert.rejects(f.session.requirePrincipal(),e=>e.status===401);
});
test('AI and reminders stay disabled in demo mode even with provider credentials', async () => {
  const f=demo(); await enter(f,'PATIENT');
  const response=await f.route('/api/yapay-zeka','POST')(f.request('/api/yapay-zeka','POST',{message:'Hello'}));
  assert.equal(response.status,503); assert.match((await response.json()).message,/herkese açık demoda/);
  await assert.rejects(f.load('lib/ai/gemini.ts').generateMedicalText('Hello')); assert.equal(f.state.aiCalls,0);
  const reminder=await f.route('/api/randevu-hatirlatici','GET')(f.request('/api/randevu-hatirlatici','GET',undefined,{authorization:'Bearer '+f.env.CRON_SECRET}));
  assert.equal(reminder.status,403); assert.equal(f.state.mail.length,0);
});
test('credential rotation and database session revocation invalidate demo cookies',async()=>{
  const f=demo();await enter(f,'PATIENT');f.state.user.password='changed';
  await assert.rejects(f.session.requirePrincipal(),e=>e.status===401);
  const a=demo('ADMIN');await enter(a,'ADMIN');a.env.ADMIN_PASSWORD_HASH='changed';
  await assert.rejects(a.session.requirePrincipal(),e=>e.status===401);
});

test('demo responses deny real geolocation while private mode preserves browser permissions',async()=>{
  const f=fixture(); const config=f.load('next.config.ts').default;
  assert.equal((await config.headers()).length,0);
  f.env.DEMO_MODE='true';const headers=await config.headers();
  assert.equal(headers[0].source,'/:path*');assert.equal(headers[0].headers[0].key,'Permissions-Policy');
  assert.equal(headers[0].headers[0].value,'geolocation=()');
});
