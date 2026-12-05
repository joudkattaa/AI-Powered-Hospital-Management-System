import { statusSql } from '@/lib/appointments/time';
import { secureRoute } from '@/lib/security/api';
import { NextResponse } from "next/server";
import pool from "@/lib/db";

export const dynamic = 'force-dynamic';

async function handleGET(request: Request) {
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
        
        -- أضفنا ::time لتحويل النص إلى وقت حتى يقبل المقارنة مع CURRENT_TIME
        ${statusSql} as durum,

        a.notes,
        a.doktor_notu,
        a.ai_ozet,
        a.urgency, -- 🌟 1. جلبنا مستوى الاستعجال الذي يحفظه المساعد الذكي
        
        -- 🌟 2. حساب العمر ديناميكياً من تاريخ الميلاد
        COALESCE(EXTRACT(YEAR FROM age((CURRENT_TIMESTAMP AT TIME ZONE 'Europe/Istanbul')::date, p.birth_date)), 0) as yas, 
        
        p.name as hasta
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      WHERE a.doctor_id = $1 
      ORDER BY a.appointment_date ASC, a.appointment_time ASC
    `, [doktor_id]);

    return NextResponse.json(result.rows, { status: 200 });

  } catch  {
    console.error('API operation completed or failed; sensitive details omitted.');
    return NextResponse.json({ message: "Sunucu hatası" }, { status: 500 });
  }
}
export const GET = secureRoute('/api/doktor-randevu-listesi', 'GET', handleGET);
