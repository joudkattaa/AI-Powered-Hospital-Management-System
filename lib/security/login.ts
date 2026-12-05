import 'server-only';
import bcrypt from 'bcryptjs';
import pool from '@/lib/db';
import { NextResponse } from 'next/server';
import { SecurityError } from './config';
import { rateLimit } from './rate-limit';
import { adminVersion, createSession, digest, type Role } from './session';
import { demoLoginIdentity, assertDemoAccount } from '@/lib/demo/policy';

// Used only to equalize password verification when an account is absent.
const dummyHash = bcrypt.hashSync('synthetic-non-account-placeholder', 10);
export async function login(request: Request, role: Role) {
  const body = await request.json();
  const identity = role === 'ADMIN' ? body.username : body.tc;
  if (typeof identity !== 'string' || identity.length > 100 || typeof body.password !== 'string' ||
      !body.password || Buffer.byteLength(body.password) > 72) throw new SecurityError(400, 'Geçersiz giriş bilgileri.');
  await rateLimit('login-account', `${role}:${identity}`, 10, 900);
  demoLoginIdentity(identity, role);
  if (role === 'ADMIN') {
    const hash = process.env.ADMIN_PASSWORD_HASH;
    const username = process.env.ADMIN_USERNAME;
    if (!hash || !/^\$2[aby]\$\d\d\$/.test(hash) || !username) throw new Error('Admin configuration missing.');
    const valid = await bcrypt.compare(body.password, hash);
    if (!valid || identity !== username) throw new SecurityError(401, 'Kullanıcı adı veya şifre hatalı!');
    await createSession(username, role, adminVersion());
    return NextResponse.json({ user: { name: 'Yönetici', role } });
  }
  if (!/^\d{11}$/.test(identity)) throw new SecurityError(401, 'Kimlik numarası veya şifre hatalı.');
  const table = role === 'PATIENT' ? 'patients' : 'doctors';
  const fields = role === 'PATIENT'
    ? "id, name, tc_no, email, phone, TO_CHAR(birth_date, 'YYYY-MM-DD') AS birth_date, city, to_jsonb(patients)->>'blood_type' AS blood_type, password"
    : 'id, name, tc_no, email, brans, city, hospital, status, password';
  const { rows } = await pool.query(`SELECT ${fields} FROM ${table} WHERE tc_no = $1`, [identity]);
  const user = rows[0];
  const valid = await bcrypt.compare(body.password, user?.password || dummyHash);
  if (!user || !valid) throw new SecurityError(401, 'Kimlik numarası veya şifre hatalı.');
  assertDemoAccount(String(user.id), role);
  if (role === 'DOCTOR' && user.status !== 'ACTIVE') throw new SecurityError(403, 'Hesabınız henüz onaylanmadı veya erişime kapalı.');
  await createSession(String(user.id), role, digest(user.password));
  const safeUser: Record<string, unknown> = {};
  for (const field of ['id', 'name', 'tc_no', 'email', 'phone', 'birth_date', 'city', 'blood_type', 'brans', 'hospital', 'status']) {
    if (user[field] !== undefined) safeUser[field] = user[field];
  }
  return NextResponse.json({ message: 'Giriş başarılı', user: { ...safeUser, role } });
}
