import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import pool from '@/lib/db';
import { secureRoute } from '@/lib/security/api';
import { digest } from '@/lib/security/session';
import { SecurityError } from '@/lib/security/config';

async function handlePOST(request: Request) {
  const { token, password } = await request.json();
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token) ||
      typeof password !== 'string' || password.length < 6 || Buffer.byteLength(password) > 72) {
    throw new SecurityError(400, 'Ge\u00e7ersiz ba\u011flant\u0131 veya \u015fifre.');
  }
  const hash = await bcrypt.hash(password, 10);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    let role = 'DOCTOR';
    let result = await client.query(
      `UPDATE doctors SET password = $1, reset_token_hash = NULL, reset_token = NULL, reset_token_expires = NULL
       WHERE reset_token_hash = $2 AND reset_token_expires > NOW() RETURNING id`, [hash, digest(token)]);
    if (!result.rows.length) {
      role = 'PATIENT';
      result = await client.query(
        `UPDATE patients SET password = $1, reset_token_hash = NULL, reset_token = NULL, reset_token_expires = NULL
         WHERE reset_token_hash = $2 AND reset_token_expires > NOW() RETURNING id`, [hash, digest(token)]);
    }
    if (!result.rows.length) throw new SecurityError(400, 'S\u0131f\u0131rlama ba\u011flant\u0131s\u0131 ge\u00e7ersiz veya s\u00fcresi dolmu\u015f.');
    await client.query('DELETE FROM security_sessions WHERE role = $1 AND principal_id = $2', [role, String(result.rows[0].id)]);
    await client.query('COMMIT');
    return NextResponse.json({ message: '\u015eifre ba\u015far\u0131yla g\u00fcncellendi!' });
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally { client.release(); }
}

export const POST = secureRoute('/api/auth/sifre-yenile', 'POST', handlePOST);
