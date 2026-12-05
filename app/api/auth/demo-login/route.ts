import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { secureRoute } from '@/lib/security/api';
import { SecurityError } from '@/lib/security/config';
import { createSession, adminVersion, digest, type Role } from '@/lib/security/session';
import { demoMode, assertDemoAccount } from '@/lib/demo/policy';
import { demoSamples } from '@/lib/demo/samples';
import { demoCredential, publicDemoUser } from '@/lib/demo/public';

export const POST = secureRoute('/api/auth/demo-login', 'POST', async request => {
  if (!demoMode()) throw new SecurityError(404);
  const body = await request.json();
  if (Object.keys(body).length !== 1 || !['PATIENT', 'DOCTOR', 'ADMIN'].includes(body.role)) throw new SecurityError(400);
  const role = body.role as Role;
  const user = publicDemoUser(role);
  let version: string;
  if (role === 'ADMIN') {
    if (!process.env.ADMIN_USERNAME || !process.env.ADMIN_PASSWORD_HASH) throw new SecurityError(503);
    version = adminVersion();
  } else {
    if (!/^[1-9]\d{0,15}$/.test(user.id || '')) throw new SecurityError(503);
    const table = role === 'PATIENT' ? 'patients' : 'doctors';
    const result = await pool.query(
      'SELECT id, tc_no, password' + (role === 'DOCTOR' ? ', status' : '') + ' FROM ' + table + ' WHERE id = $1', [user.id]);
    const account = result.rows[0];
    const expected = role === 'PATIENT' ? demoSamples.patient.tc_no : demoSamples.doctor.tc_no;
    if (!account || account.tc_no !== expected || typeof account.password !== 'string' || !/^\$2[aby]\$\d\d\$/.test(account.password) ||
        (role === 'DOCTOR' && account.status !== 'ACTIVE')) throw new SecurityError(403);
    assertDemoAccount(String(account.id), role);
    version = digest(account.password);
  }
  await createSession(role === 'ADMIN' ? process.env.ADMIN_USERNAME! : user.id, role, demoCredential(version));
  return NextResponse.json({ user });
});
export const GET = secureRoute('/api/auth/demo-login', 'GET', async () =>
  NextResponse.json({ enabled: demoMode() }));
