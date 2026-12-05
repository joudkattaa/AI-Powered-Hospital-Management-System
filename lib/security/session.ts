import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { sealData, unsealData } from 'iron-session';
import { cookies } from 'next/headers';
import pool from '@/lib/db';
import { SecurityError, sessionSecret } from './config';
import { assertDemoAccount, demoMode } from '@/lib/demo/policy';
import { demoCredential } from '@/lib/demo/public';

export type Role = 'PATIENT' | 'DOCTOR' | 'ADMIN';
export type Principal = { id: string; role: Role; name: string; sessionHash: string; demo?: boolean };
const ttl = 8 * 60 * 60;
export const cookieName = () => process.env.NODE_ENV === 'production' ? '__Host-hospital-session' : 'hospital-session';
export const digest = (value: string) => createHash('sha256').update(value).digest('hex');
export const adminVersion = () => digest(`${process.env.ADMIN_USERNAME}\0${process.env.ADMIN_PASSWORD_HASH}`);

export async function createSession(id: string, role: Role, credentialVersion: string) {
  const sid = randomBytes(32).toString('hex');
  const expires = Date.now() + ttl * 1000;
  const store = await cookies();
  // Rotate an existing session on login instead of leaving its replay valid.
  const previous = store.get(cookieName())?.value;
  if (previous) await revokeCookie(previous);
  const seal = await sealData({ sid, expires }, { password: sessionSecret(), ttl });
  await pool.query(
    `INSERT INTO security_sessions (token_hash, principal_id, role, credential_version, expires_at)
     VALUES ($1, $2, $3, $4, $5)`,
    [digest(sid), id, role, credentialVersion, new Date(expires)]
  );
  store.set(cookieName(), seal, { httpOnly: true, secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax', path: '/', maxAge: ttl, expires: new Date(expires) });
}

async function decode(value: string) {
  try {
    const data = await unsealData<{ sid?: string; expires?: number }>(value, { password: sessionSecret(), ttl });
    if (!data.sid || !/^[a-f0-9]{64}$/.test(data.sid) || !data.expires || data.expires <= Date.now()) return null;
    return data.sid;
  } catch { return null; }
}

async function revokeCookie(value: string) {
  const sid = await decode(value);
  if (sid) await pool.query('DELETE FROM security_sessions WHERE token_hash = $1', [digest(sid)]);
}

export async function logout() {
  const store = await cookies();
  const value = store.get(cookieName())?.value;
  if (value) await revokeCookie(value);
  store.set(cookieName(), '', { httpOnly: true, secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax', path: '/', maxAge: 0, expires: new Date(0) });
}

export async function requirePrincipal(roles?: readonly Role[]): Promise<Principal> {
  const value = (await cookies()).get(cookieName())?.value;
  const sid = value ? await decode(value) : null;
  if (!sid) throw new SecurityError(401, 'Oturum açmanız gerekiyor.');
  const { rows } = await pool.query(
    `SELECT principal_id, role, credential_version FROM security_sessions
     WHERE token_hash = $1 AND expires_at > NOW()`, [digest(sid)]);
  const session = rows[0];
  if (!session || !['PATIENT', 'DOCTOR', 'ADMIN'].includes(session.role)) throw new SecurityError(401);
  if (roles && !roles.includes(session.role)) throw new SecurityError(403);
  const validVersion = (version: string) => session.credential_version === version ||
    (demoMode() && session.credential_version === demoCredential(version));
  if (session.role === 'ADMIN') {
    if (!process.env.ADMIN_USERNAME || !process.env.ADMIN_PASSWORD_HASH ||
        session.principal_id !== process.env.ADMIN_USERNAME || !validVersion(adminVersion())) {
      throw new SecurityError(401);
    }
    return { id: session.principal_id, role: 'ADMIN', name: 'Yönetici', sessionHash: digest(sid), demo: demoMode() };
  }
  const table = session.role === 'DOCTOR' ? 'doctors' : 'patients';
  const { rows: users } = await pool.query(
    `SELECT id, name, password${session.role === 'DOCTOR' ? ', status' : ''} FROM ${table} WHERE id = $1`,
    [session.principal_id]);
  const user = users[0];
  if (!user || !validVersion(digest(user.password))) throw new SecurityError(401);
  assertDemoAccount(String(user.id), session.role);
  if (session.role === 'DOCTOR' && user.status !== 'ACTIVE') throw new SecurityError(403, 'Hesabınız henüz onaylanmadı.');
  return { id: String(user.id), role: session.role, name: user.name, sessionHash: digest(sid), demo: demoMode() };
}
