import 'server-only';
import { createHmac } from 'node:crypto';
import { isIP } from 'node:net';
import pool from '@/lib/db';
import { SecurityError, sessionSecret } from './config';

export async function rateLimit(scope: string, identity: string, limit: number, seconds: number) {
  const key = createHmac('sha256', sessionSecret()).update(`${scope}:${identity}`).digest('hex');
  // Atomic shared counter: works across Vercel instances and concurrent requests.
  const { rows } = await pool.query(
    `INSERT INTO security_rate_limits (key_hash, hits, expires_at) VALUES ($1, 1, NOW() + $2 * INTERVAL '1 second')
     ON CONFLICT (key_hash) DO UPDATE SET
       hits = CASE WHEN security_rate_limits.expires_at <= NOW() THEN 1 ELSE security_rate_limits.hits + 1 END,
       expires_at = CASE WHEN security_rate_limits.expires_at <= NOW() THEN EXCLUDED.expires_at ELSE security_rate_limits.expires_at END
     RETURNING hits`, [key, seconds]);
  if (!rows[0] || Number(rows[0].hits) > limit) throw new SecurityError(429, 'Çok fazla istek. Lütfen daha sonra tekrar deneyin.');
}

export function clientIdentity(request: Request) {
  // Vercel supplies x-forwarded-for. Use the final hop, not an injected first hop.
  // Outside Vercel use a shared conservative bucket, not a spoofable client header.
  if (process.env.VERCEL !== '1') return 'local';
  const address = request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim();
  return address && isIP(address) ? address : 'unknown';
}
