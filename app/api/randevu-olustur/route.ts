import { NextResponse } from "next/server";
import pool from "@/lib/db";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    // 🌟 1. استخراج الـ urgency من البيانات المرسلة
    const { patient_id, patient_name, doctor_id, tarih, saat, notes, ai_ozet, urgency } = body;

    await pool.query(
      // 🌟 2. إضافة عمود urgency إلى جملة الإدخال SQL
      `INSERT INTO appointments (patient_id, doctor_id, appointment_date, appointment_time, notes, ai_ozet, status, urgency)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      // 🌟 3. تمرير القيمة، مع وضع 'Normal' كقيمة افتراضية إذا لم يحددها الذكاء الاصطناعي
      [patient_id, doctor_id, tarih, saat, notes || null, ai_ozet || null, 'Bekliyor', urgency || 'Normal']
    );

    await pool.query(
      `UPDATE doctor_availabilities 
       SET is_booked = true 
       WHERE doctor_id = $1 AND available_date = $2 AND available_time = $3`,
      [doctor_id, tarih, saat]
    );

    const isimMetni = patient_name ? `Hasta ${patient_name}` : "Bir hasta";
    
    await pool.query(
      `INSERT INTO doctor_notifications (doctor_id, title, message) 
       VALUES ($1, $2, $3)`,
      [
        doctor_id, 
        '📅 Yeni Randevu Alındı', 
        `${isimMetni}, ${tarih} tarihinde saat ${saat} için randevu oluşturdu.`
      ]
    );

    return NextResponse.json({ message: "Randevu başarıyla oluşturuldu!" }, { status: 201 });

  } catch (error: any) {
    console.log("--------------------------");
    console.log("❌ خطأ في قاعدة البيانات:");
    console.log("Message:", error.message);
    console.log("Code:", error.code); 
    console.log("--------------------------");
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}