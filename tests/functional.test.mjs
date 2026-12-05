import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fixture } from './helpers.mjs';

const booking = { doctor_id: 7, tarih: '2099-01-01', saat: '09:00', notes: 'Synthetic note', ai_ozet: 'Synthetic summary', urgency: 'Normal' };
const principal = { id: '1', role: 'PATIENT', name: 'Synthetic Demo', sessionHash: 'synthetic' };

// Simulates row-lock serialization and transactional commit/rollback, not a real database.
function appointmentDatabase(f) {
  const state = { booked: false, appointments: [], notifications: [], failInsert: false, active: true, sql: [] };
  let tail = Promise.resolve();
  f.pool.connect = async () => {
    let unlock, pendingSlot, pendingAppointment, pendingCancel;
    let pendingNotifications = [];
    const lock = async () => {
      if (unlock) return;
      const previous = tail; tail = new Promise(resolve => { unlock = resolve; }); await previous;
    };
    return { release() { if (unlock) { unlock(); unlock = undefined; } }, async query(sql, args = []) {
      state.sql.push(sql);
      if (sql === 'BEGIN') return { rows: [] };
      if (sql === 'COMMIT') {
        if (pendingSlot !== undefined) state.booked = pendingSlot;
        if (pendingAppointment) state.appointments.push(pendingAppointment);
        if (pendingCancel) pendingCancel.status = 'İptal Edildi';
        state.notifications.push(...pendingNotifications);
        pendingNotifications = [];
        if (unlock) { unlock(); unlock = undefined; }
        return { rows: [] };
      }
      if (sql === 'ROLLBACK') { if (unlock) { unlock(); unlock = undefined; } return { rows: [] }; }
      if (sql.includes('FROM doctors')) return { rows: state.active ? [{ id: 7 }] : [] };
      if (sql.includes('SET is_booked = true')) {
        await lock();
        if (state.booked) return { rows: [] };
        pendingSlot = true; return { rows: [{ doctor_id: 7 }] };
      }
      if (sql.includes('INSERT INTO appointments')) {
        if (state.failInsert) throw Error('Synthetic insertion failure');
        pendingAppointment = { id: state.appointments.length + 1, patient_id: args[0], doctor_id: args[1], tarih: args[2], saat: args[3], status: 'Bekliyor' };
        return { rows: [{ id: pendingAppointment.id }] };
      }
      if (sql.includes('FROM appointments') && sql.includes('FOR UPDATE')) {
        await lock(); const appointment = state.appointments.find(a => String(a.id) === String(args[0]) && a.patient_id === args[1]);
        return { rows: appointment ? [appointment] : [] };
      }
      if (sql.includes("SET status = 'İptal Edildi'")) { pendingCancel = state.appointments.find(a => String(a.id) === String(args[0])); return { rows: [] }; }
      if (sql.includes('SET is_booked = false')) { pendingSlot = false; return { rows: [{ doctor_id: 7 }] }; }
      if (sql.includes('INSERT INTO doctor_notifications')) { pendingNotifications.push(args); return { rows: [] }; }
      throw Error('Unexpected synthetic transaction query');
    } };
  };
  return state;
}

test('20 concurrent bookings produce one appointment, one notification and 19 conflicts', async () => {
  const f = fixture(); const db = appointmentDatabase(f); const { book } = f.load('lib/appointments/service.ts');
  const result = await Promise.allSettled(Array.from({ length: 20 }, () => book(booking, principal)));
  assert.equal(result.filter(r => r.status === 'fulfilled').length, 1);
  assert(result.filter(r => r.status === 'rejected').every(r => r.reason.status === 409));
  assert.equal(db.appointments.length, 1); assert.equal(db.notifications.length, 1); assert.equal(db.booked, true);
  assert(db.sql.some(sql => sql.includes('AND is_booked = false RETURNING')));
});

test('failed booking rolls back the availability claim and all notifications', async () => {
  const f = fixture(); const db = appointmentDatabase(f); db.failInsert = true;
  await assert.rejects(f.load('lib/appointments/service.ts').book(booking, principal));
  assert.equal(db.booked, false); assert.equal(db.appointments.length, 0); assert.equal(db.notifications.length, 0);
  assert(db.sql.includes('ROLLBACK'));
});

test('cancellation retains history, releases the slot, and is idempotent before rebooking', async () => {
  const f = fixture(); const db = appointmentDatabase(f); const { book, cancel } = f.load('lib/appointments/service.ts');
  const id = await book(booking, principal); await cancel(id, principal); await cancel(id, principal);
  assert.equal(db.appointments[0].status, 'İptal Edildi'); assert.equal(db.booked, false); assert.equal(db.notifications.length, 2);
  await book(booking, principal); assert.equal(db.appointments.length, 2); assert.equal(db.booked, true);
});

test('cross-account cancellation and inactive-doctor booking fail without mutations', async () => {
  const f = fixture(); const db = appointmentDatabase(f); const service = f.load('lib/appointments/service.ts');
  const id = await service.book(booking, principal);
  await assert.rejects(service.cancel(id, { ...principal, id: '2' }), e => e.status === 404);
  assert.equal(db.booked, true); db.active = false;
  await assert.rejects(service.book(booking, principal), e => e.status === 404);
  assert.equal(db.appointments.length, 1);
});

test('invalid dates, past slots, and unknown urgency cannot create appointments', async () => {
  const f = fixture(); const db = appointmentDatabase(f); const { book } = f.load('lib/appointments/service.ts');
  for (const body of [{ ...booking, tarih: '2099-02-30' }, { ...booking, tarih: '2000-01-01' }, { ...booking, urgency: '' }, { ...booking, saat: '25:00' }]) {
    await assert.rejects(book(body, principal), e => e.status === 400);
  }
  assert.equal(db.appointments.length, 0);
});

test('Istanbul midnight/year boundaries and overdue grace are identical in both portals', () => {
  const f = fixture(); const time = f.load('lib/appointments/time.ts');
  assert.equal(time.todayInIstanbul(new Date('2026-12-31T21:00:00Z')), '2027-01-01');
  assert.equal(time.todayInIstanbul(new Date('2026-12-31T20:59:59Z')), '2026-12-31');
  assert.equal(time.appointmentStatus('Bekliyor', '2026-12-31', '23:50', new Date('2026-12-31T21:20:00Z')), 'Bekliyor');
  assert.equal(time.appointmentStatus('Bekliyor', '2026-12-31', '23:50', new Date('2026-12-31T21:20:01Z')), 'Kaçırıldı');
  for (const status of ['Tamamlandı', 'İptal Edildi', 'İçeride']) assert.equal(time.appointmentStatus(status, '2026-01-01', '00:00', new Date('2027-01-01')), status);
  for (const path of ['hasta-randevulari', 'doktor-randevu-listesi']) assert(fs.readFileSync(`app/api/${path}/route.ts`, 'utf8').includes('${statusSql}'));
});

test('hospital POST validates input and city, then returns the created hospital', async () => {
  const f = fixture(); await f.login('ADMIN'); const original = f.pool.query;
  f.pool.query = async (sql, args) => sql === 'SELECT name FROM cities' ? { rows: [{ name: 'İSTANBUL' }] } :
    sql.includes('INSERT INTO hospitals') ? { rows: [{ id: 1, name: args[0], city: args[1], address: args[2] }] } : original(sql, args);
  const url = '/api/admin/hospitals';
  const valid = await f.route(url, 'POST')(f.request(url, 'POST', { name: 'Synthetic Hospital', city: 'İSTANBUL', address: 'Synthetic Address' }));
  assert.equal(valid.status, 201); assert.equal((await valid.json()).hospital.name, 'SYNTHETİC HOSPİTAL');
  const invalid = await f.route(url, 'POST')(f.request(url, 'POST', { name: '', city: 'unknown' })); assert.equal(invalid.status, 400);
});

test('patient profile persists only to the authenticated row and rejects cross-account input', async () => {
  const f = fixture(); await f.login('PATIENT'); const original = f.pool.query; let update;
  f.pool.query = async (sql, args) => {
    if (sql.startsWith('UPDATE patients SET name=')) { update = { sql, args }; return { rows: [{ id: 1, name: args[0], email: args[1] }] }; }
    return original(sql, args);
  };
  const url = '/api/patient-profile'; const body = { name: 'Synthetic Updated', email: 'demo@example.invalid', phone: '00000000000', birthDate: '2000-01-01', city: '', bloodType: 'A RH+' };
  assert.equal((await f.route(url, 'PUT')(f.request(url, 'PUT', body))).status, 200);
  assert.equal(update.args[6], '1'); assert(update.sql.includes('WHERE id=$7'));
  assert.equal((await f.route(url, 'PUT')(f.request(url, 'PUT', { ...body, id: 2 }))).status, 403);
});

test('concurrent reminders claim one receipt; query uses only appointments and notifications', async () => {
  const f = fixture(); let claimed = false, sent = 0;
  f.pool.connect = async () => ({ release() {}, async query(sql) {
    if (sql.includes('WITH upcoming AS')) {
      assert(sql.includes('ON CONFLICT (appointment_id) DO NOTHING')); assert(sql.includes('Europe/Istanbul'));
      assert(!/\brandevular\b|\bbildirimler\b/.test(sql));
      if (claimed) return { rows: [] }; claimed = true; sent++; return { rows: [{ id: 1 }] };
    }
    return { rows: [] };
  } });
  const reminders = f.load('lib/appointments/reminders.ts');
  const results = await Promise.all([reminders.sendReminders(), reminders.sendReminders()]);
  assert.equal(results.reduce((a, b) => a + b, 0), 1); assert.equal(sent, 1);
});

test('Gemini retries are bounded, switch configured models, and carry abort deadlines', async () => {
  const f = fixture(); f.env.GEMINI_FALLBACK_MODELS = 'synthetic-fallback'; f.state.aiErrors = [{ status: 503 }, { status: 503 }];
  const ai = f.load('lib/ai/gemini.ts'); assert.equal(await ai.generateMedicalText('Synthetic input'), 'Synthetic translation');
  assert.equal(f.state.aiCalls, 3); assert.equal(f.state.aiInputs[1].model, 'synthetic-fallback');
  assert.equal(f.state.aiInputs[0].config.httpOptions.retryOptions.attempts, 1);
  assert(f.state.aiInputs[0].config.abortSignal instanceof AbortSignal);
  f.state.aiErrors = [{ status: 503 }, { status: 503 }, { status: 503 }];
  await assert.rejects(ai.generateMedicalText('Synthetic input'), e => e.status === 503); assert.equal(f.state.aiCalls, 6);
});

test('quota and bad credentials are not retried; empty responses never count as analysis success', async () => {
  for (const status of [429, 401]) {
    const f = fixture(); f.state.aiErrors = [{ status }];
    await assert.rejects(f.load('lib/ai/gemini.ts').generateMedicalText('Synthetic'), e => e.status === (status === 429 ? 429 : 503));
    assert.equal(f.state.aiCalls, 1);
  }
  const f = fixture(); f.state.aiOutput = '';
  await assert.rejects(f.load('lib/ai/gemini.ts').generateMedicalText('Synthetic'), e => e.status === 503);
  assert.equal(f.state.aiCalls, 3);
});

test('all four AI interfaces preserve success fields using mocked providers', async () => {
  for (const [role, url, body, field] of [
    ['DOCTOR', '/api/ai-rapor', { notlar: 'Synthetic note' }, 'rapor'],
    ['DOCTOR', '/api/ai-ceviri', { metin: 'Synthetic note', dil: 'en' }, 'ceviri'],
    ['PATIENT', '/api/yapay-zeka', { message: 'Synthetic unknown symptom for model processing' }, 'reply'],
  ]) {
    const f = fixture(); await f.login(role);
    if (field === 'reply') f.state.aiOutput = 'Synthetic [POLIKLINIK: Dahiliye] [ACILIYET: Yüksek]';
    const r = await f.route(url, 'POST')(f.request(url, 'POST', body)); assert.equal(r.status, 200); assert.equal(typeof (await r.json())[field], 'string');
  }
  const f = fixture(); await f.login('PATIENT'); const data = new FormData(); data.set('file', new File([fs.readFileSync('public/demo/synthetic-lab.pdf')], 'sample.pdf', { type: 'application/pdf' }));
  const r = await f.route('/api/tahlil-ozeti', 'POST')(new Request(f.env.APP_URL + '/api/tahlil-ozeti', { method: 'POST', headers: { origin: f.env.APP_URL }, body: data }));
  assert.equal(r.status, 200); assert.equal(typeof (await r.json()).summary, 'string');
});

test('triage failure never returns normal urgency and failed PDF analysis is not HTTP 200', async () => {
  for (const url of ['/api/yapay-zeka', '/api/tahlil-ozeti']) {
    const f = fixture(); await f.login('PATIENT'); f.state.aiErrors = [{ status: 503 }, { status: 503 }, { status: 503 }];
    let request;
    if (url.includes('tahlil')) { const body = new FormData(); body.set('text', 'Synthetic note'); request = new Request(f.env.APP_URL + url, { method: 'POST', headers: { origin: f.env.APP_URL }, body }); }
    else request = f.request(url, 'POST', { message: 'Synthetic unknown symptom' });
    const r = await f.route(url, 'POST')(request); assert.equal(r.status, 503); const response = await r.json();
    assert(!JSON.stringify(response).includes('[ACILIYET: Normal]')); assert.equal(response.summary, undefined);
  }
});

test('demo mode blocks registration, account changes, arbitrary notes and personal identifiers', async () => {
  const f = fixture(); f.env.DEMO_MODE = 'true'; f.env.DEMO_PATIENT_ID = '1'; f.env.DEMO_DOCTOR_ID = '7';
  await f.login('PATIENT'); const demo = f.load('lib/demo/policy.ts');
  assert.throws(() => demo.demoLoginIdentity('11111111111', 'PATIENT'), e => e.status === 403);
  assert.throws(() => demo.assertDemoAccount('2', 'PATIENT'), e => e.status === 403);
  for (const path of ['/api/auth/register', '/api/auth/sifre-yenile', '/api/patient-profile', '/api/admin/doctors']) {
    await assert.rejects(demo.demoRequest(path, {}, principal), e => e.status === 403);
  }
  f.pool.query = async () => ({ rows: [] });
  await assert.rejects(demo.demoRequest('/api/yapay-zeka', { message: 'Unapproved visitor medical record' }, principal), e => e.status === 403);
  const samples = f.load('lib/demo/samples.ts').demoSamples;
  await demo.demoRequest('/api/yapay-zeka', { message: samples.notes[0] }, principal);
});

test('demo permits only the approved sample PDF and leaves normal local mode unrestricted', async () => {
  const f = fixture(); f.env.DEMO_MODE = 'true'; f.env.DEMO_PATIENT_ID = '1';
  const bytes = fs.readFileSync('public/demo/synthetic-lab.pdf'); f.env.DEMO_PDF_HASH = crypto.createHash('sha256').update(bytes).digest('hex');
  const demo = f.load('lib/demo/policy.ts'); const form = new FormData(); form.set('file', new File([bytes], 'sample.pdf', { type: 'application/pdf' }));
  await demo.demoRequest('/api/tahlil-ozeti', {}, principal, form);
  form.set('file', new File(['%PDF-private-record-%%EOF'], 'private.pdf', { type: 'application/pdf' }));
  await assert.rejects(demo.demoRequest('/api/tahlil-ozeti', {}, principal, form), e => e.status === 403);
  f.env.DEMO_MODE = 'false'; await demo.demoRequest('/api/tahlil-ozeti', {}, principal, form);
  f.env.VERCEL = '1'; assert.throws(() => demo.demoMode());
});

test('scheduling remains inactive in the prepared Vercel configuration', () => {
  const deployment = JSON.parse(fs.readFileSync('vercel.json', 'utf8'));
  assert(!deployment.crons || deployment.crons.length === 0);
  const configuration = JSON.parse(fs.readFileSync('deployment/vercel.cron.example.json', 'utf8'));
  assert.equal(configuration.crons[0].path, '/api/randevu-hatirlatici'); assert.equal(configuration.crons[0].schedule, '0 6 * * *');
});

test('terminal appointment states cannot be reopened and notes/status updates commit together', async () => {
  for (const previousStatus of ['İptal Edildi', 'Tamamlandı']) {
    const f = fixture(); const queries = [];
    f.pool.connect = async () => ({ release() {}, async query(sql) {
      queries.push(sql);
      return { rows: sql.includes('FOR UPDATE') ? [{ patient_id: 1, status: previousStatus, doktor_notu: 'Synthetic', tarih: '2099-01-01', saat: '09:00' }] : [] };
    } });
    const service = f.load('lib/appointments/service.ts');
    await assert.rejects(service.updateAppointment({ id: 1, durum: 'Bekliyor' }, { ...principal, role: 'DOCTOR' }), e => e.status === 409);
    assert(queries.includes('ROLLBACK')); assert(!queries.some(q => q.startsWith('UPDATE appointments')));
  }
  const f = fixture(); const queries = [];
  f.pool.connect = async () => ({ release() {}, async query(sql, args) {
    queries.push({ sql, args });
    return { rows: sql.includes('FOR UPDATE') ? [{ patient_id: 1, status: 'Bekliyor', doktor_notu: 'Synthetic saved note', tarih: '2099-01-01', saat: '09:00' }] : [] };
  } });
  await f.load('lib/appointments/service.ts').updateAppointment({ id: 1, durum: 'Tamamlandı' }, { ...principal, role: 'DOCTOR' });
  assert(queries.some(q => q.sql === 'COMMIT'));
  assert.equal(queries.find(q => q.sql.startsWith('UPDATE appointments')).args[1], 'Synthetic saved note');
  assert.equal(queries.filter(q => q.sql.startsWith('INSERT INTO notifications')).length, 1);
});

test('malformed triage output is rejected instead of assuming normal urgency', async () => {
  const f = fixture(); await f.login('PATIENT'); f.state.aiOutput = 'Incomplete synthetic answer without urgency markers';
  const url = '/api/yapay-zeka'; const r = await f.route(url, 'POST')(f.request(url, 'POST', { message: 'Synthetic unknown symptom for model analysis' }));
  assert.equal(r.status, 503); assert.equal((await r.json()).reply, undefined);
});

test('PDF EOF validation rejects truncation and full multipart limit rejects oversized payloads', async () => {
  const f = fixture(); const { validatePdf } = f.load('lib/ai/pdf.ts');
  await assert.rejects(validatePdf(new File(['%PDF-1.7 truncated'], 'sample.pdf', { type: 'application/pdf' })), e => e.status === 400);
  await f.login('PATIENT'); const data = new FormData(); data.set('text', 'x'.repeat(3_600_000));
  const url = '/api/tahlil-ozeti';
  const r = await f.route(url, 'POST')(new Request(f.env.APP_URL + url, { method: 'POST', headers: { origin: f.env.APP_URL }, body: data }));
  assert.equal(r.status, 413); assert.equal(f.state.aiCalls, 0);
});
