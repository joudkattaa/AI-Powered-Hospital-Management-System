import { secureRoute } from '@/lib/security/api';
import { NextResponse } from "next/server";
import pool from "@/lib/db";

export const dynamic = 'force-dynamic'; 

async function handleGET() {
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

  } catch  {
    console.error('API operation completed or failed; sensitive details omitted.');
    return NextResponse.json({ message: "Sunucu hatası, doktorlar yüklenemedi." }, { status: 500 });
  }
}
export const GET = secureRoute('/api/doktorlar', 'GET', handleGET);
