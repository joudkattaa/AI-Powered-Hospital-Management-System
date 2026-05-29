import { NextResponse } from "next/server";
import pool from "@/lib/db";

export async function DELETE(request: Request) {
  try {
    const body = await request.json();
    // نستقبل بيانات الموعد المراد إلغاؤه من الواجهة
    const { appointment_id, doctor_id, tarih, saat, patient_name } = body;

    // 1. حذف الموعد من جدول المواعيد (حتى يختفي من عند الدكتور والمريض)
    await pool.query(
      `DELETE FROM appointments WHERE id = $1`,
      [appointment_id]
    );

    // 2. ✨ السحر هنا: نرجع نفتح الوقت عند الدكتور ليقدر مريض آخر يحجزه ✨
    await pool.query(
      `UPDATE doctor_availabilities 
       SET is_booked = false 
       WHERE doctor_id = $1 AND available_date = $2 AND available_time = $3`,
      [doctor_id, tarih, saat]
    );

    // إرسال الإشعار للدكتور
    const hastaIsmi = patient_name || "Bir hasta"; 
    await pool.query(
      `INSERT INTO doctor_notifications (doctor_id, title, message) 
       VALUES ($1, $2, $3)`,
      [
        doctor_id, 
        '❌ Randevu İptali', 
        `${hastaIsmi} Hastamız , ${tarih} tarihindeki saat ${saat} randevusunu iptal etti. Bu saat dilimi tekrar randevuya açılmıştır.`
      ]
    );

    return NextResponse.json({ message: "Randevu iptal edildi ve saat boşa çıktı." }, { status: 200 });

  } catch (error: any) {
    console.log("--------------------------");
    console.log("❌ İptal API Hatası:", error.message);
    console.log("--------------------------");
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}