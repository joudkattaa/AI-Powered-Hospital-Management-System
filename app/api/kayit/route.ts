import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import bcrypt from 'bcrypt';
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, tc_no, email, brans, city, password } = body;
    if (!name || !tc_no || !email || !password || !city || !brans) {
      return NextResponse.json(
        { message: 'Tüm alanların doldurulması zorunludur.' },
        { status: 400 }
      );
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const query = `
      INSERT INTO users (name, tc_no, email, password, brans, city, role, status, hospital)
      VALUES ($1, $2, $3, $4, $5, $6, 'DOCTOR', 'PENDING', NULL)
      RETURNING id, name, email;
    `;
    const values = [name, tc_no, email, hashedPassword, brans, city];
    const result = await pool.query(query, values);
    return NextResponse.json({ 
      message: 'Kayıt başarılı! Yönetici onayı bekleniyor.',
      user: result.rows[0] 
    }, { status: 201 });

  } catch (error: any) {
    console.error('Database Error:', error);
    if (error.code === '23505') {
        return NextResponse.json({ message: 'Bu T.C. veya E-posta zaten kayıtlı.' }, { status: 409 });
    }
    return NextResponse.json({ message: 'Sunucu hatası oluştu.' }, { status: 500 });
  }
}