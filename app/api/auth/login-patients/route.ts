import { NextResponse } from "next/server";
import pool from "@/lib/db";
import bcrypt from "bcryptjs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { tc, password } = body;
    const result = await pool.query(
      "SELECT * FROM patients WHERE tc_no = $1", 
      [tc]
    );
    if (result.rows.length === 0) {
      return NextResponse.json({ message: "Hasta kaydı bulunamadı." }, { status: 404 });
    }

    const user = result.rows[0];
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return NextResponse.json({ message: "Hatalı şifre." }, { status: 401 });
    }
    const { password: _, ...userWithoutPassword } = user;
    const finalUser = { ...userWithoutPassword, role: 'PATIENT' };

    return NextResponse.json({ 
      message: "Giriş başarılı", 
      user: finalUser 
    }, { status: 200 });

  } catch (error) {
    console.error("Login Error:", error);
    return NextResponse.json({ message: "Sunucu hatası" }, { status: 500 });
  }
}