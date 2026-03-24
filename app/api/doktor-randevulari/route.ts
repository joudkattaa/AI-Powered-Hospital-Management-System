import { NextResponse } from "next/server";
import pool from "@/lib/db";

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const doktor_id = searchParams.get('doktor_id');

    if (!doktor_id) {
      return NextResponse.json({ message: "Doktor ID gerekli." }, { status: 400 });
    }

    const result = await pool.query(`
      SELECT 
        a.id, 
        TO_CHAR(a.appointment_date, 'YYYY-MM-DD') as tarih, 
        a.appointment_time as saat, 
        p.name as hasta, 
        a.status as durum, 
        a.notes as not,
        a.ai_ozet,
        d.brans as poliklinik
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN doctors d ON a.doctor_id = d.id
      WHERE a.doctor_id = $1
      
      --  الفلتر الذكي مع تحويل النوع (Casting):
      AND (
        a.appointment_date > CURRENT_DATE 
        OR (
          a.appointment_date = CURRENT_DATE 
          -- نحول العمود النصي إلى نوع TIME لنتمكن من مقارنته
          AND a.appointment_time::TIME >= (CURRENT_TIME - INTERVAL '30 minutes')::TIME
        )
      )
      
      AND a.status = 'Bekliyor'
      ORDER BY a.appointment_date ASC, a.appointment_time ASC
    `, [doktor_id]);

    return NextResponse.json(result.rows, { status: 200 });

  } catch (error) {
    console.error("Randevuları getirme hatası:", error);
    return NextResponse.json({ message: "Sunucu hatası" }, { status: 500 });
  }
}