import { statusSql } from '@/lib/appointments/time';
import { secureRoute } from '@/lib/security/api';
import { NextResponse } from "next/server";
import pool from "@/lib/db";

export const dynamic = 'force-dynamic';

async function handleGET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const patient_id = searchParams.get('patient_id');

    if (!patient_id) {
      return NextResponse.json({ message: "Hasta ID gerekli." }, { status: 400 });
    }
    const result = await pool.query(`
      SELECT 
        a.id, 
        a.doctor_id,
        TO_CHAR(a.appointment_date, 'YYYY-MM-DD') as tarih,
        a.appointment_time as saat, 
        d.name as doktor, 
        d.brans as poliklinik,
        d.hospital as hastane,
        a.notes as not,
        a.doktor_notu, 
        a.ai_ozet,
        a.urgency, -- 🌟 هذا هو السطر الذي سيجلب حالة الاستعجال للمريض
        ${statusSql} as durum
      FROM appointments a
      JOIN doctors d ON a.doctor_id = d.id
      WHERE a.patient_id = $1
      ORDER BY a.appointment_date DESC, a.appointment_time DESC
    `, [patient_id]);
    
    return NextResponse.json(result.rows, { status: 200 });

  } catch  {
    console.error('API operation completed or failed; sensitive details omitted.');
    return NextResponse.json({ message: "Sunucu hatası" }, { status: 500 });
  }
}
export const GET = secureRoute('/api/hasta-randevulari', 'GET', handleGET);
