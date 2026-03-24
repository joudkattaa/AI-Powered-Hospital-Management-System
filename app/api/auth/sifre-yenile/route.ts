import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import bcrypt from 'bcryptjs';

export async function POST(request: Request) {
  try {
    const { token, password } = await request.json();

    // البحث عن التوكن في جدول الأطباء ً
    let userCheck = await pool.query(
      'SELECT email FROM doctors WHERE reset_token = $1 AND reset_token_expires > NOW()',
      [token]
    );
    let targetTable = 'doctors';

    // إذا لم نجده عند الأطباء، نبحث في جدول المرضى
    if (userCheck.rows.length === 0) {
      userCheck = await pool.query(
        'SELECT email FROM patients WHERE reset_token = $1 AND reset_token_expires > NOW()',
        [token]
      );
      targetTable = 'patients';
    }

    //إذا لم نجد التوكن في أي جدول أو كان منتهي الصلاحية
    if (userCheck.rows.length === 0) {
      return NextResponse.json(
        { message: 'Sıfırlama bağlantısı geçersiz veya süresi dolmuş.' },
        { status: 400 }
      );
    }
    const userEmail = userCheck.rows[0].email;
    const hashedPassword = await bcrypt.hash(password, 10);
    await pool.query(
      `UPDATE ${targetTable} SET password = $1, reset_token = NULL, reset_token_expires = NULL WHERE email = $2`,
      [hashedPassword, userEmail]
    );

    return NextResponse.json({ message: 'Şifre başarıyla güncellendi!' });

  } catch (error: any) {
    console.error("Reset Password Error:", error);
    return NextResponse.json({ message: 'Sunucuda bir hata oluştu' }, { status: 500 });
  }
}