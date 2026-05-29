import { NextResponse } from "next/server";
import pool from "@/lib/db";

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const doktor_id = searchParams.get('doktor_id');
    const tarih = searchParams.get('tarih');

    // التأكد من وصول المعايير المطلوبة
    if (!doktor_id || !tarih) {
      return NextResponse.json({ message: "Doktor ID ve Tarih gereklidir." }, { status: 400 });
    }

    // الاستعلام من جدول توافر الدكتور لجلب الساعات المحجوزة فقط
    const result = await pool.query(
      `SELECT available_time 
       FROM doctor_availabilities 
       WHERE doctor_id = $1 AND available_date = $2 AND is_booked = true 
       ORDER BY available_time ASC`,
      [doktor_id, tarih]
    );

    // تحويل النتائج إلى مصفوفة بسيطة من الساعات (مثل: ["09:30", "11:00"])
    const doluSaatler = result.rows.map(row => row.available_time);

    return NextResponse.json(doluSaatler, { status: 200 });

  } catch (error) {
    console.error("Dolu saatleri getirme hatası:", error);
    return NextResponse.json({ message: "Sunucu hatası" }, { status: 500 });
  }
}