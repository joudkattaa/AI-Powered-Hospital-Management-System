import 'server-only';
import { timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { SecurityError, verifyOrigin } from './config';
import { requirePrincipal, type Principal, type Role } from './session';
import { clientIdentity, rateLimit } from './rate-limit';
import { demoMode, demoRequest, approveDemoOutput } from '@/lib/demo/policy';
import { publicDemoResponse } from '@/lib/demo/public';
import { validatePdf } from '@/lib/ai/pdf';

type Policy = 'public' | 'cron' | readonly Role[];
export const policies: Record<string, Record<string, Policy>> = {
  '/api/auth/demo-login': { GET: 'public', POST: 'public' },
  '/api/auth/login-patients': { POST: 'public' },
  '/api/giris': { POST: 'public' },
  '/api/auth/admin-login': { POST: 'public' },
  '/api/auth/register': { POST: 'public' },
  '/api/kayit': { POST: 'public' },
  '/api/auth/sifre-unuttum': { POST: 'public' },
  '/api/auth/sifre-yenile': { POST: 'public' },
  '/api/auth/logout': { POST: 'public' },
  '/api/auth/session': { GET: ['PATIENT', 'DOCTOR', 'ADMIN'] },
  '/api/cities': { GET: 'public' },
  '/api/hospitals': { GET: 'public' },
  '/api/hospitals/nearby': { GET: ['PATIENT', 'DOCTOR', 'ADMIN'] },
  '/api/doktorlar': { GET: ['PATIENT', 'DOCTOR', 'ADMIN'] },
  '/api/admin/doctors': { GET: ['ADMIN'], PUT: ['ADMIN'] },
  '/api/admin/hospitals': { GET: ['ADMIN'], POST: ['ADMIN'] },
  '/api/patient-profile': { GET: ['PATIENT'], PUT: ['PATIENT'] },
  '/api/bildirimler': { GET: ['PATIENT'], PATCH: ['PATIENT'] },
  '/api/doctor-bildirimler': { GET: ['DOCTOR'], PATCH: ['DOCTOR'] },
  '/api/hasta-randevulari': { GET: ['PATIENT'] },
  '/api/doktor-randevu-listesi': { GET: ['DOCTOR'] },
  '/api/doktor-randevulari': { GET: ['DOCTOR'] },
  '/api/doktor-saat-ekle': { POST: ['DOCTOR'] },
  '/api/uygun-saatler': { GET: ['PATIENT', 'DOCTOR'] },
  '/api/randevu-olustur': { POST: ['PATIENT'] },
  '/api/randevu-iptal': { DELETE: ['PATIENT'] },
  '/api/randevu-guncelle': { PUT: ['DOCTOR'] },
  '/api/randevu-hatirlatici': { GET: 'cron' },
  '/api/yapay-zeka': { POST: ['PATIENT'] },
  '/api/tahlil-ozeti': { POST: ['PATIENT'] },
  '/api/ai-rapor': { POST: ['DOCTOR'] },
  '/api/ai-ceviri': { POST: ['PATIENT', 'DOCTOR'] },
};

const aiPaths = new Set(['/api/yapay-zeka', '/api/tahlil-ozeti', '/api/ai-rapor', '/api/ai-ceviri']);
type Body = Record<string, unknown>;
function id(value: unknown) {
  const s = String(value ?? '');
  if (!/^[1-9]\d{0,15}$/.test(s)) throw new SecurityError(400, 'Geçersiz kimlik.');
  return s;
}
function own(value: unknown, principal: Principal) {
  if (id(value) !== principal.id) throw new SecurityError(403);
}

async function boundedBody(request: Request, maximum: number) {
  const reader = request.clone().body?.getReader();
  if (!reader) return;
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > maximum) { void reader.cancel(); throw new SecurityError(413, 'Dosya veya metin çok büyük.'); }
    }
  } finally { reader.releaseLock(); }
}

async function ownership(path: string, request: Request, body: Body, user: Principal) {
  const query = new URL(request.url).searchParams;
  if (['/api/hasta-randevulari', '/api/bildirimler'].includes(path) && request.method === 'GET') own(query.get('patient_id'), user);
  if (['/api/doktor-randevu-listesi', '/api/doktor-randevulari'].includes(path)) own(query.get('doktor_id'), user);
  if (path === '/api/doctor-bildirimler' && request.method === 'GET') own(query.get('doctor_id'), user);
  if (path === '/api/doktor-saat-ekle') own(body.doktor_id, user);
  if (path === '/api/uygun-saatler') {
    if (user.role === 'DOCTOR') own(query.get('doktor_id'), user);
    else {
      const result = await pool.query("SELECT id FROM doctors WHERE id = $1 AND status = 'ACTIVE'", [id(query.get('doktor_id'))]);
      if (!result.rows.length) throw new SecurityError(404);
    }
  }
  if (['/api/bildirimler', '/api/doctor-bildirimler'].includes(path) && request.method === 'PATCH') {
    const patient = user.role === 'PATIENT';
    const table = patient ? 'notifications' : 'doctor_notifications';
    const owner = patient ? 'patient_id' : 'doctor_id';
    const result = await pool.query(`SELECT id FROM ${table} WHERE id = $1 AND ${owner} = $2`, [id(body.id), user.id]);
    if (!result.rows.length) throw new SecurityError(404);
  }
  if (path === '/api/randevu-olustur') {
    own(body.patient_id, user);
    body.patient_id = user.id;
    body.patient_name = user.name;
    const result = await pool.query("SELECT id FROM doctors WHERE id = $1 AND status = 'ACTIVE'", [id(body.doctor_id)]);
    if (!result.rows.length) throw new SecurityError(404);
  }
  if (path === '/api/randevu-guncelle' || path === '/api/randevu-iptal') {
    const cancel = path === '/api/randevu-iptal';
    const owner = cancel ? 'patient_id' : 'doctor_id';
    const result = await pool.query(
      `SELECT doctor_id, TO_CHAR(appointment_date, 'YYYY-MM-DD') AS tarih, appointment_time AS saat
       FROM appointments WHERE id = $1 AND ${owner} = $2`, [id(cancel ? body.appointment_id : body.id), user.id]);
    if (!result.rows.length) throw new SecurityError(404);
    if (cancel) {
      // Slot and name come from authenticated records, never cancellation payloads.
      Object.assign(body, result.rows[0], { patient_name: user.name });
    }
  }
}

const forbidden = new Set(['password', 'password_hash', 'reset_token', 'reset_token_hash', 'reset_token_expires', 'credential_version', 'token_hash']);
function redact(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).filter(([k]) => !forbidden.has(k)).map(([k, v]) => [k, redact(v)]));
  return value;
}

export function secureRoute(path: string, method: string, handler: (request: Request) => Promise<Response>) {
  return async (request: Request): Promise<Response> => {
    try {
      const policy = policies[path]?.[method];
      demoMode();
      if (!policy || request.method !== method) throw new SecurityError(405);
      verifyOrigin(request);
      let user: Principal | undefined;
      if (policy === 'cron') {
        const expected = process.env.CRON_SECRET;
        const supplied = request.headers.get('authorization') || '';
        const wanted = `Bearer ${expected}`;
        if (!expected || expected.length < 32 || supplied.length !== wanted.length ||
            !timingSafeEqual(Buffer.from(supplied), Buffer.from(wanted))) throw new SecurityError(401);
      } else if (policy !== 'public') user = await requirePrincipal(policy);

      if (demoMode() && aiPaths.has(path)) throw new SecurityError(503, 'Yapay zekâ üretimi herkese açık demoda kullanılamıyor. Arayüzü inceleyebilirsiniz; hiçbir veri AI servisine gönderilmez.');
      if (demoMode() && policy === 'cron') throw new SecurityError(403, 'Demo modunda hatırlatıcılar kapalıdır.');
      if (aiPaths.has(path)) {
        await rateLimit('ai-minute', `${user!.role}:${user!.id}`, 10, 60);
        await rateLimit('ai-day', `${user!.role}:${user!.id}`, 100, 86400);
        await rateLimit('ai-global-day', 'all', 1000, 86400);
      } else if (method !== 'GET' && path !== '/api/auth/logout') {
        await rateLimit('write-minute', user ? `${user.role}:${user.demo ? user.sessionHash : user.id}` : clientIdentity(request), 30, 60);
        if (policy === 'public' && path !== '/api/auth/logout') await rateLimit(`public:${path}`, clientIdentity(request), 10, 900);
      }

      if (demoMode()) {
        const preview = publicDemoResponse(path, request, user);
        if (preview) return preview;
      }

      let body: Body = {};
      if (!['GET', 'HEAD'].includes(method)) {
        const multipart = request.headers.get('content-type')?.startsWith('multipart/form-data');
        if (multipart && path !== '/api/tahlil-ozeti') throw new SecurityError(415);
        await boundedBody(request, multipart ? 3_500_000 : 65_536);
        if (multipart) {
          const data = await request.clone().formData();
          const file = data.get('file');
          const text = data.get('text');
          if (typeof text === 'string' && text.length > 20_000) throw new SecurityError(413);
          if (file && typeof file !== 'string') await validatePdf(file);
          await demoRequest(path, {}, user, data);
        } else {
          if (!request.headers.get('content-type')?.startsWith('application/json')) throw new SecurityError(415);
          try { body = await request.clone().json(); } catch { throw new SecurityError(400); }
          if (!body || typeof body !== 'object' || Array.isArray(body)) throw new SecurityError(400);
          await demoRequest(path, body, user);
          if (user) await ownership(path, request, body, user);
          // Next's incoming Request can come from a different fetch implementation.
          // Rebuild from interoperable fields instead of passing it as RequestInfo.
          request = new Request(request.url, { method: request.method,
            headers: new Headers(request.headers), body: JSON.stringify(body) });
        }
      } else if (user) await ownership(path, request, body, user);

      const response = await handler(request);
      const headers = new Headers(response.headers);
      headers.set('Cache-Control', 'private, no-store');
      headers.set('X-Content-Type-Options', 'nosniff');
      if (response.status >= 500 && !aiPaths.has(path)) return NextResponse.json({ message: 'Sunucu hatası.' }, { status: 503, headers });
      if (headers.get('content-type')?.includes('application/json')) {
        const data: unknown = await response.json();
        if (response.ok && aiPaths.has(path)) await approveDemoOutput(data);
        return NextResponse.json(redact(data), { status: response.status, headers });
      }
      return new Response(response.body, { status: response.status, headers });
    } catch (error) {
      const status = error instanceof SecurityError ? error.status : 503;
      return NextResponse.json({ error: error instanceof SecurityError ? error.message : 'Sunucu hatası.', message: error instanceof SecurityError ? error.message : 'Sunucu hatası.' },
        { status, headers: { 'Cache-Control': 'private, no-store', ...(status === 429 ? { 'Retry-After': '60' } : {}) } });
    }
  };
}
