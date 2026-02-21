import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';
import nodemailer from 'nodemailer';

export async function POST(request: Request) {
  try {
    const { email } = await request.json();
    const userCheck = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (userCheck.rows.length === 0) {
      return NextResponse.json({ message: 'E-posta adresi kayıtlı değil' }, { status: 404 });
    }

    const token = uuidv4();
    const expires = new Date(Date.now() + 3600000); // 1 hour from now
    await pool.query(
      'UPDATE users SET reset_token = $1, reset_token_expires = $2 WHERE email = $3',
      [token, expires, email]
    );

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: 'areljoud@gmail.com', 
        pass: 'synthetic-retired-smtp-password',    
      },
    });

    const resetLink = `http://192.168.1.3:3000/auth/sifre-yenile?token=${token}`;
    await transporter.sendMail({
      from: '"Hospital System" <no-reply@hospital.com>',
      to: email,
      subject: 'Şifreyi Sıfırla',
      html: `
        <h3>Şifre sıfırlama talebi</h3>
        <p>Şifrenizi değiştirmek için aşağıdaki bağlantıya tıklayın:</p>
        <a href="${resetLink}">Şifreyi Değiştir</a>
        <p>Bu bağlantı bir saat süreyle geçerlidir.</p>
      `,
    });
    return NextResponse.json({ message: "Şifre sıfırlama bağlantısı e-posta adresinize gönderildi." });
  } 
  catch (error: any) {
    console.error(error);
    return NextResponse.json({ message: 'E-posta gönderilemedi' }, { status: 500 });
  }
}