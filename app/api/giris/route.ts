import { NextResponse } from 'next/server';
import pool from '@/lib/db'; 
import bcrypt from 'bcryptjs'; 

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { tc, password } = body; 

    const query = `SELECT * FROM doctors WHERE tc_no = $1`;
    const result = await pool.query(query, [tc]);

    if (result.rows.length === 0) {
      return NextResponse.json(
        { message: 'Bu T.C. Kimlik Numarası ile kayıtlı doktor bulunamadı.' }, 
        { status: 401 } 
      );
    }
    const user = result.rows[0];
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return NextResponse.json(
        { message: 'Hatalı şifre girdiniz.' }, 
        { status: 401 }
      );
    }

    return NextResponse.json({
      message: 'Giriş işlemi başarılı.',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        tc_no:user.tc_no,
        role: 'DOCTOR', 
        status: user.status, 
        hospital: user.hospital,
        city: user.city,
        brans: user.brans
      }
    }, { status: 200 });

  } catch (error) {
    console.error('Login API Error:', error);
    return NextResponse.json(
      { message: 'Sunucu hatası oluştu.' }, 
      { status: 500 }
    );
  }
}