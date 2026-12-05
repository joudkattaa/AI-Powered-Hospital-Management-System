import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { secureRoute } from '@/lib/security/api';
import { requirePrincipal } from '@/lib/security/session';
import { SecurityError } from '@/lib/security/config';
import { text, dateOnly } from '@/lib/validation';
import { todayInIstanbul } from '@/lib/appointments/time';

const fields = 'id, name, tc_no, email, phone, TO_CHAR(birth_date, \'YYYY-MM-DD\') AS birth_date, city, blood_type';
export const GET = secureRoute('/api/patient-profile', 'GET', async () => {
  const user = await requirePrincipal(['PATIENT']);
  const result = await pool.query(`SELECT ${fields} FROM patients WHERE id = $1`, [user.id]);
  if (!result.rows[0]) throw new SecurityError(404);
  return NextResponse.json({ user: { ...result.rows[0], role: 'PATIENT' } });
});

export const PUT = secureRoute('/api/patient-profile', 'PUT', async request => {
  const user = await requirePrincipal(['PATIENT']);
  const body = await request.json();
  if (body.id !== undefined && String(body.id) !== user.id) throw new SecurityError(403);
  const name = text(body.name, 200, true), email = text(body.email, 254, true), phone = text(body.phone, 11, true);
  const birth = dateOnly(body.birthDate), city = text(body.city, 100), blood = text(body.bloodType, 10);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^0\d{10}$/.test(phone) || birth > todayInIstanbul() ||
      !['---', '', 'A RH+', 'A RH-', 'B RH+', 'B RH-', 'AB RH+', 'AB RH-', '0 RH+', '0 RH-'].includes(blood)) throw new SecurityError(400, 'Geçersiz profil bilgileri.');
  if (city) {
    const cities = await pool.query('SELECT name FROM cities WHERE name = $1', [city]);
    if (!cities.rows.length) throw new SecurityError(400, 'Geçerli bir şehir seçiniz.');
  }
  try {
    const result = await pool.query(`UPDATE patients SET name=$1, email=$2::text, phone=$3, birth_date=$4, city=$5, blood_type=$6,
      reset_token_hash = CASE WHEN email IS DISTINCT FROM $2 THEN NULL ELSE reset_token_hash END,
      reset_token_expires = CASE WHEN email IS DISTINCT FROM $2 THEN NULL ELSE reset_token_expires END,
      reset_token = NULL
      WHERE id=$7 RETURNING ${fields}`, [name, email, phone, birth, city || null, blood || null, user.id]);
    if (!result.rows[0]) throw new SecurityError(404);
    return NextResponse.json({ user: { ...result.rows[0], role: 'PATIENT' } });
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505') throw new SecurityError(409, 'Bu iletişim bilgileri kullanılıyor.');
    throw error;
  }
});
