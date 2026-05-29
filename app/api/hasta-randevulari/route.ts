import { NextResponse } from "next/server";
import pool from "@/lib/db";

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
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
        CASE 
          WHEN a.status = 'Tamamlandı' THEN 'Tamamlandı'
          WHEN a.status = 'İptal Edildi' THEN 'İptal Edildi'
          WHEN a.status = 'Bekliyor' AND (
            a.appointment_date < CURRENT_DATE OR 
            (a.appointment_date = CURRENT_DATE AND a.appointment_time::TIME < (CURRENT_TIME - INTERVAL '30 minutes')::TIME)
          ) THEN 'Kaçırıldı'
          ELSE a.status 
        END as durum
      FROM appointments a
      JOIN doctors d ON a.doctor_id = d.id
      WHERE a.patient_id = $1
      ORDER BY a.appointment_date DESC, a.appointment_time DESC
    `, [patient_id]);
    
    return NextResponse.json(result.rows, { status: 200 });

  } catch (error) {
    console.error("Randevuları getirme hatası:", error);
    return NextResponse.json({ message: "Sunucu hatası" }, { status: 500 });
  }
}