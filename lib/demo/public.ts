import 'server-only';
import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import { SecurityError } from '@/lib/security/config';
import type { Principal, Role } from '@/lib/security/session';
import { demoSamples } from './samples';

// Keep the existing CHAR(64) credential_version schema; no migration required.
export const demoCredential = (version: string) => createHash('sha256').update('public-demo-readonly-v1:' + version).digest('hex');
export function publicDemoUser(role: Role) {
  if (role === 'ADMIN') return { id: 'demo-admin', name: 'Demo Yönetici', role, demo: true, readOnly: true };
  if (role === 'DOCTOR') return { ...demoSamples.doctor, id: process.env.DEMO_DOCTOR_ID!, role, brans: 'Dahiliye', city: demoSamples.hospital.city, hospital: demoSamples.hospital.name, status: 'ACTIVE', demo: true, readOnly: true };
  return { ...demoSamples.patient, id: process.env.DEMO_PATIENT_ID!, role, birth_date: demoSamples.patient.birthDate, blood_type: demoSamples.patient.bloodType, demo: true, readOnly: true };
}

// Immutable synthetic preview: no application-data queries, writes or shared mutable state.
// Every new route is denied until explicitly reviewed and added to this allowlist.
export function publicDemoResponse(path: string, request: Request, user?: Principal): Response | undefined {
  if (!user?.demo && !['/api/cities', '/api/hospitals'].includes(path)) return;
  if (path === '/api/auth/logout') return;
  if (request.method !== 'GET') throw new SecurityError(403, 'Demo önizlemesi salt okunurdur. Değişiklik yapılamaz.');
  const query = new URL(request.url).searchParams;
  const ownerKey = path === '/api/hasta-randevulari' || path === '/api/bildirimler' ? 'patient_id'
    : path === '/api/doctor-bildirimler' ? 'doctor_id'
    : ['/api/doktor-randevu-listesi', '/api/doktor-randevulari'].includes(path) ? 'doktor_id' : undefined;
  if (ownerKey && query.get(ownerKey) !== user?.id) throw new SecurityError(403);
  if (path === '/api/uygun-saatler' && query.get('doktor_id') !== process.env.DEMO_DOCTOR_ID) throw new SecurityError(403);
  const hospital = { ...demoSamples.hospital, id: 900000003, latitude: 41.0082, longitude: 28.9784, distance: 0 };
  const doctor = publicDemoUser('DOCTOR');
  let data: unknown;
  switch (path) {
    case '/api/auth/session': data = { user: publicDemoUser(user!.role) }; break;
    case '/api/patient-profile': data = { user: publicDemoUser('PATIENT') }; break;
    case '/api/cities': data = [hospital.city]; break;
    case '/api/hospitals': case '/api/admin/hospitals': case '/api/hospitals/nearby':
      data = query.has('city') && query.get('city') !== hospital.city ? [] : [hospital]; break;
    case '/api/admin/doctors': data = [doctor]; break;
    case '/api/doktorlar': data = [{ ...doctor, isim: doctor.name, poliklinik: 'Dahiliye', sehir: hospital.city }]; break;
    case '/api/hasta-randevulari': case '/api/doktor-randevu-listesi':
    case '/api/doktor-randevulari': case '/api/bildirimler': case '/api/doctor-bildirimler': case '/api/uygun-saatler': data = []; break;
    default: throw new SecurityError(403, 'Bu özellik demo önizlemesinde kapalıdır.');
  }
  return NextResponse.json(data, { headers: { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } });
}
