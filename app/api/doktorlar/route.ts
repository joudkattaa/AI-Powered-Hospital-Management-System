import { NextResponse } from "next/server";
import pool from "@/lib/db";

export const dynamic = 'force-dynamic'; 

export async function GET() {
  try {
    // نجلب فقط الأطباء المقبولين في النظام 
    const result = await pool.query(`
      SELECT 
        id, 
        name as isim, 
        brans as poliklinik, 
        city as sehir, 
        hospital
      FROM doctors 
      WHERE status = 'ACTIVE' 
      ORDER BY name ASC
    `);
    return NextResponse.json(result.rows, { status: 200 });

  } catch (error) {
    console.error("Doktorları getirme hatası:", error);
    return NextResponse.json({ message: "Sunucu hatası, doktorlar yüklenemedi." }, { status: 500 });
  }
}