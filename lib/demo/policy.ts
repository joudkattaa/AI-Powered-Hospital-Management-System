import 'server-only';
import { createHash } from 'node:crypto';
import pool from '@/lib/db';
import { SecurityError } from '@/lib/security/config';
import type { Principal, Role } from '@/lib/security/session';
import { demoSamples } from './samples';

export function demoMode() {
  if (process.env.VERCEL === '1' && process.env.STAGING_CAPTURE_MAIL === '1') {
    throw new Error('Workflow-test configuration is forbidden on Vercel.');
  }
  if (process.env.VERCEL === '1' && process.env.NODE_ENV === 'production' && process.env.DEMO_MODE !== 'true') {
    throw new Error('Public deployment requires DEMO_MODE=true.');
  }
  return process.env.DEMO_MODE === 'true';
}
export function assertDemoAccount(id: string, role: Role) {
  if (!demoMode() || role === 'ADMIN') return;
  const expected = role === 'PATIENT' ? process.env.DEMO_PATIENT_ID : process.env.DEMO_DOCTOR_ID;
  if (!expected || id !== expected) throw new SecurityError(403, 'Yalnızca sentetik demo hesapları kullanılabilir.');
}
export function demoLoginIdentity(identity: string, role: Role) {
  if (!demoMode() || role === 'ADMIN') return;
  const expected = role === 'PATIENT' ? demoSamples.patient.tc_no : demoSamples.doctor.tc_no;
  if (identity !== expected) throw new SecurityError(403, 'Yalnızca sentetik demo kimlik bilgilerini kullanınız.');
}
const hash = (value: string | Uint8Array) => createHash('sha256').update(value).digest('hex');
async function allowedText(value: unknown, user: Principal) {
  if (value === undefined || value === null || value === '') return;
  if (typeof value !== 'string') throw new SecurityError(400);
  if (demoSamples.notes.includes(value.trim())) return;
  const result = await pool.query(`SELECT text_hash FROM demo_approved_texts
    WHERE text_hash = $1 AND expires_at > NOW()`, [hash(value.trim())]);
  if (!result.rows.length) throw new SecurityError(403, 'Demo modunda yalnızca sağlanan sentetik örnek metinleri kullanınız.');
  assertDemoAccount(user.id, user.role);
}
export async function demoRequest(path: string, body: Record<string, unknown>, user?: Principal, form?: FormData) {
  if (!demoMode()) return;
  if (user) assertDemoAccount(user.id, user.role);
  if (['/api/kayit', '/api/auth/register', '/api/auth/sifre-unuttum', '/api/auth/sifre-yenile'].includes(path) ||
      path === '/api/patient-profile' || path === '/api/admin/doctors') throw new SecurityError(403, 'Demo hesap bilgileri değiştirilemez.');
  if (path === '/api/admin/hospitals') {
    if (body.name !== demoSamples.hospital.name || body.city !== demoSamples.hospital.city || body.address !== demoSamples.hospital.address) throw new SecurityError(403, 'Yalnızca sentetik demo hastanesi eklenebilir.');
  }
  if (user) {
    if (path === '/api/randevu-olustur' && String(body.doctor_id) !== process.env.DEMO_DOCTOR_ID) throw new SecurityError(403);
    for (const key of ['message', 'notlar', 'metin', 'notes', 'ai_ozet', 'not']) if (key in body) await allowedText(body[key], user);
    if (form) {
      await allowedText(form.get('text'), user);
      const file = form.get('file');
      if (file && typeof file !== 'string') {
        if (hash(Buffer.from(await file.arrayBuffer())) !== process.env.DEMO_PDF_HASH) throw new SecurityError(403, 'Demo modunda yalnızca sentetik örnek PDF kullanılabilir.');
      }
    }
  }
}
export async function approveDemoOutput(value: unknown) {
  if (!demoMode() || !value || typeof value !== 'object') return;
  for (const key of ['reply', 'summary', 'rapor', 'ceviri']) {
    if (key in value) {
      const output = (value as Record<string, unknown>)[key];
      if (typeof output === 'string') await pool.query(`INSERT INTO demo_approved_texts (text_hash, expires_at)
        VALUES ($1, NOW() + INTERVAL '2 days') ON CONFLICT (text_hash) DO UPDATE SET expires_at = EXCLUDED.expires_at`, [hash(output.trim())]);
    }
  }
}
