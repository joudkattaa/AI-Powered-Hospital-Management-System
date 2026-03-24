import { NextResponse } from 'next/server';
import pool from '@/lib/db'; 
import { v4 as uuidv4 } from 'uuid'; 
import nodemailer from 'nodemailer';

export async function POST(request: Request) {
  
  try {
    const { email } = await request.json();
    let result = await pool.query('SELECT * FROM doctors WHERE email = $1', [email]);
    let user = result.rows[0];
    let role = 'DOCTOR';
    let targetTable = 'doctors';

    if (!user) {
      result = await pool.query('SELECT * FROM patients WHERE email = $1', [email]);
      user = result.rows[0];
      role = 'PATIENT';
      targetTable = 'patients';
    }

    if (!user) {
      return NextResponse.json({ message: 'E-posta adresi kayıtlı değil' }, { status: 404 });
    }

    const token = uuidv4();
    const expires = new Date(Date.now() + 3600000); 

    await pool.query(
      `UPDATE ${targetTable} SET reset_token = $1, reset_token_expires = $2 WHERE email = $3`,
      [token, expires, email]
    );

    const resetPath = role === 'PATIENT' 
      ? '/auth/hasta-sifre-yenile' 
      : '/auth/sifre-yenile';

    const resetLink = `http://192.168.1.13:3000${resetPath}?token=${token}`;

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: 'areljoud@gmail.com', 
        pass: 'synthetic-retired-smtp-password', 
      },
    });

    await transporter.sendMail({
      from: '"Hospital System" <no-reply@hospital.com>',
      to: email,
      subject: 'Şifre Sıfırlama Talebi',
      html: `
        <div style="direction: ltr; font-family: sans-serif; border: 1px solid #eee; padding: 20px; border-radius: 15px;">
          <h2 style="color: #5acad0;">Şifre Yenileme</h2>
          <p>Merhaba <strong>${user.name || ''}</strong>,</p>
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

    return NextResponse.json({ message: "Şifre sıfırlama bağlantısı e-posta adresinize gönderildi." });

  } catch (error: any) {
    console.error("Forgot Password Error:", error);
    return NextResponse.json({ message: 'E-posta gönderilemedi' }, { status: 500 });
  }
}