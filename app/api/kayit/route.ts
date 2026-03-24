import { NextResponse } from "next/server";
import pool from "@/lib/db"; 
import bcrypt from "bcryptjs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, tc_no, email, password, role, brans, city } = body;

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

  } catch (error: any) {
    console.error("Kayit API Error:", error);
    if (error.code === '23505') {
        return NextResponse.json({ message: "Bu T.C. Kimlik No veya Email zaten kayıtlı." }, { status: 400 });
    }
    return NextResponse.json({ message: "Sunucu hatası oluştu." }, { status: 500 });
  }
}