import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import bcrypt from 'bcryptjs';

export async function POST(request: Request) {
  try {
    const { token, password } = await request.json();
    const userCheck = await pool.query(
      'SELECT * FROM users WHERE reset_token = $1 AND reset_token_expires > NOW()',
      [token]
    );
    if (userCheck.rows.length === 0) {
      return NextResponse.json(
        { message: 'Sıfırlama bağlantısı geçersiz veya süresi dolmuş.'},
        { status: 400 }
      );
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const userEmail = userCheck.rows[0].email;
    await pool.query(
      'UPDATE users SET password = $1, reset_token = NULL, reset_token_expires = NULL WHERE email = $2',
      [hashedPassword, userEmail]
    );
    return NextResponse.json({ message: 'Şifre BAŞARIYLA Değiştirildi!' });
  } catch (error: any) {
    console.error("Reset Password Error:", error);
    return NextResponse.json({ message: 'Sunucuda bir hata oluştu' }, { status: 500 });
  }
}