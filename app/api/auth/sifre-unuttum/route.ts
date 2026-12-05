import { secureRoute } from '@/lib/security/api';
import 'server-only';
import { NextResponse, after } from 'next/server';
import pool from '@/lib/db'; 
import { randomBytes } from 'node:crypto';
import { digest } from '@/lib/security/session';
import { rateLimit } from '@/lib/security/rate-limit';
import { SecurityError } from '@/lib/security/config';
import nodemailer from 'nodemailer';

async function handlePOST(request: Request) {
  
  try {
    const appUrl = process.env.APP_URL;
    const smtpHost = process.env.SMTP_HOST;
    const smtpUser = process.env.SMTP_USER;
    const smtpPassword = process.env.SMTP_PASSWORD;
    const emailFrom = process.env.EMAIL_FROM;
    const smtpPort = Number(process.env.SMTP_PORT || '465');
    if (!appUrl || !smtpHost || !smtpUser || !smtpPassword || !emailFrom) {
      throw new Error('Password reset email configuration is incomplete.');
    }
    const baseUrl = new URL(appUrl);
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(baseUrl.hostname);
    if (baseUrl.username || baseUrl.password || baseUrl.search || baseUrl.hash ||
        baseUrl.pathname !== '/' ||
        (baseUrl.protocol !== 'https:' && !(local && baseUrl.protocol === 'http:' && process.env.NODE_ENV !== 'production'))) {
      throw new Error('APP_URL must be an HTTPS origin (HTTP localhost is allowed in development).');
    }
    if (![465, 587].includes(smtpPort)) {
      throw new Error('SMTP_PORT must be 465 or 587 for encrypted email delivery.');
    }

    const { email } = await request.json();
    if (typeof email !== 'string' || email.length > 254 || !email.includes('@')) throw new SecurityError(400);
    await rateLimit('password-reset-email', email.toLowerCase(), 3, 3600);
    const doctors = await pool.query('SELECT email, name FROM doctors WHERE email = $1', [email]);
    const patients = await pool.query('SELECT email, name FROM patients WHERE email = $1', [email]);
    const user = doctors.rows[0] || patients.rows[0];
    const role = doctors.rows[0] ? 'DOCTOR' : 'PATIENT';
    const targetTable = role === 'DOCTOR' ? 'doctors' : 'patients';
    const generic = () => NextResponse.json({ message: 'E-posta adresi kayıtlıysa şifre sıfırlama bağlantısı gönderilecektir.' });
    if (!user) return generic();
    const token = randomBytes(32).toString('hex');
    const expires = new Date(Date.now() + 3600000); 

    // SMTP work runs after the generic response, avoiding account-specific latency.
    after(async () => {
      try {
        await pool.query(
          `UPDATE ${targetTable} SET reset_token_hash = $1, reset_token = NULL, reset_token_expires = $2 WHERE email = $3`,
          [digest(token), expires, email]
        );

        const resetPath = role === 'PATIENT' 
          ? '/auth/hasta-sifre-yenile' 
          : '/auth/sifre-yenile';
    
        const resetUrl = new URL(resetPath, baseUrl);
        resetUrl.searchParams.set('token', token);
        const resetLink = resetUrl.toString();
    
        const transporter = nodemailer.createTransport({
          host: smtpHost,
          port: smtpPort,
          secure: smtpPort === 465,
          requireTLS: true,
          tls: { rejectUnauthorized: true },
          connectionTimeout: 10_000,
          greetingTimeout: 10_000,
          socketTimeout: 30_000,
          auth: {
            user: smtpUser,
            pass: smtpPassword,
          },
        });
    
        const escapedName = String(user.name || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
        await transporter.sendMail({
          from: emailFrom,
          to: email,
          subject: 'Şifre Sıfırlama Talebi',
          html: `
            <div style="direction: ltr; font-family: sans-serif; border: 1px solid #eee; padding: 20px; border-radius: 15px;">
              <h2 style="color: #5acad0;">Şifre Yenileme</h2>
              <p>Merhaba <strong>${escapedName}</strong>,</p>
              <p>Şifrenizi sıfırlamak için aşağıdaki butona tıklayın:</p>
              <div style="margin: 25px 0;">
                <a href="${resetLink}" style="background-color: #5acad0; color: white; padding: 12px 25px; text-decoration: none; border-radius: 8px; font-weight: bold;">
                  Şifreyi Değiştir
                </a>
              </div>
              <p>Bu bağlantı 1 saat boyunca geçerlidir.</p>
            </div>
          `,
        });
    
      } catch {
        console.error('Password reset delivery failed.');
      }
    });
    return generic();

  } catch (error) {
    if (error instanceof SecurityError) throw error;
    console.error('API operation completed or failed; sensitive details omitted.');
    return NextResponse.json({ message: 'E-posta gönderilemedi' }, { status: 500 });
  }
}
export const POST = secureRoute('/api/auth/sifre-unuttum', 'POST', handlePOST);
