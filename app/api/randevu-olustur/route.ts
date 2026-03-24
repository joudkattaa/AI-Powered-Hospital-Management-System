import { NextResponse } from "next/server";
import pool from "@/lib/db";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { patient_id, doctor_id, tarih, saat,notes, ai_ozet } = body;
    await pool.query(
      `INSERT INTO appointments (patient_id, doctor_id, appointment_date, appointment_time,notes, ai_ozet)
       VALUES ($1, $2, $3, $4,$5,$6)`,
      [patient_id, doctor_id, tarih, saat,notes||null, ai_ozet||null]
    );

    // تحديث حالة الساعة لتصبح
    await pool.query(
      `UPDATE doctor_availabilities 
       SET is_booked = true 
       WHERE doctor_id = $1 AND available_date = $2 AND available_time = $3`,
      [doctor_id, tarih, saat]
    );

    return NextResponse.json({ message: "Randevu başarıyla oluşturuldu!" }, { status: 201 });

  } catch (error) {
    console.error("Randevu oluşturma hatası:", error);
    return NextResponse.json({ message: "Sunucu hatası" }, { status: 500 });
  }
}