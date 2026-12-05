import { SecurityError } from '@/lib/security/config';
import { secureRoute } from '@/lib/security/api';
import { NextResponse } from "next/server";
import pool from "@/lib/db"; 
import bcrypt from "bcryptjs";

async function handlePOST(request: Request) {
  try {
    const body = await request.json();
    const { name, tc_no, email, password, role, brans, city } = body;

    if (!['PATIENT', 'DOCTOR'].includes(role) || typeof name !== 'string' || !name.trim() || name.length > 200 ||
        typeof email !== 'string' || email.length > 254 || !email.includes('@') ||
        typeof tc_no !== 'string' || !/^\d{11}$/.test(tc_no) ||
        typeof password !== 'string' || password.length < 6 || Buffer.byteLength(password) > 72) {
      throw new SecurityError(400, 'Ge\u00e7ersiz kay\u0131t bilgileri.');
    }
    const hashedPassword = await bcrypt.hash(password, 10);

    if (role === 'DOCTOR') {
      const result = await pool.query(
        `INSERT INTO doctors (name, tc_no, email, password, brans, city, status) 
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
        [name, tc_no, email, hashedPassword, brans, city, 'PENDING']
      );
      return NextResponse.json({ message: "Doktor kaydı başarılı", id: result.rows[0].id }, { status: 201 });
    }

    const patientResult = await pool.query(
      "INSERT INTO patients (name, tc_no, email, password) VALUES ($1, $2, $3, $4) RETURNING id",
      [name, tc_no, email, hashedPassword]
    );
    return NextResponse.json({ message: "Hasta kaydı başarılı", id: patientResult.rows[0].id }, { status: 201 });

  } catch (error: unknown) {
    if (error instanceof SecurityError) throw error;
    console.error('API operation completed or failed; sensitive details omitted.');
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505') {
        return NextResponse.json({ message: "Bu T.C. Kimlik No veya Email zaten kayıtlı." }, { status: 400 });
    }
    return NextResponse.json({ message: "Sunucu hatası oluştu." }, { status: 500 });
  }
}
export const POST = secureRoute('/api/kayit', 'POST', handlePOST);
