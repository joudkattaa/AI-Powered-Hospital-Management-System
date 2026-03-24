import { NextResponse } from "next/server";
import pool from "@/lib/db"; 
import bcrypt from "bcryptjs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, tc_no, email, password, role, brans, city, hospital, phone, birthDate } = body;
    const hashedPassword = await bcrypt.hash(password, 10);
    let result;
    if (role === 'DOCTOR') {
      // التسجيل في جدول الأطباء
      result = await pool.query(
        `INSERT INTO doctors (name, email, password, brans, city, hospital, status) 
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
        [name, email, hashedPassword, brans || null, city || null, hospital || null, 'PENDING']
      );
    } else {
      // التسجيل في جدول المرضى 
      result = await pool.query(
        `INSERT INTO patients (name, tc_no, email, phone, birth_date, password, city) 
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
        [
          name,           
          tc_no,          
          email,         
          phone || null,  
          birthDate || null, 
          hashedPassword, 
          city || null  
        ]
      );
    }
    return NextResponse.json({ 
      message: "Kayıt başarılı", 
      id: result.rows[0].id 
    }, { status: 201 });

  } catch (error: any) {
    console.error("Database Error:", error);
    if (error.code === '23505') {
        return NextResponse.json({ 
          message: "Bu T.C. Kimlik No, Email veya Telefon zaten sistemde kayıtlı." 
        }, { status: 400 });
    }
    
    return NextResponse.json({ message: "Sunucu hatası" }, { status: 500 });
  }
}