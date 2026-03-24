import { NextResponse } from "next/server";
import pool from "@/lib/db";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { doktor_id, tarih, saatler } = body;

    if (!doktor_id || !tarih || !Array.isArray(saatler) || saatler.length === 0) {
      return NextResponse.json({ message: "Lütfen geçerli bir tarih ve en az bir saat seçin." }, { status: 400 });
    }

    const insertPromises = saatler.map((saat: string) => {
      // ON CONFLICT DO NOTHING
      //إذا الدكتور حفظ نفس الساعة لنفس اليوم تجاهلها ولا تظهر خطأ
      return pool.query(
        `INSERT INTO doctor_availabilities (doctor_id, available_date, available_time) 
         VALUES ($1, $2, $3) 
         ON CONFLICT (doctor_id, available_date, available_time) DO NOTHING`,
        [doktor_id, tarih, saat]
      );
    });
    await Promise.all(insertPromises);

    return NextResponse.json({ message: "Çalışma saatleri başarıyla kaydedildi." }, { status: 201 });

  } catch (error: any) {
    console.error("Saat ekleme hatası:", error);
    return NextResponse.json({ message: "Sunucu hatası, saatler kaydedilemedi." }, { status: 500 });
  }
}