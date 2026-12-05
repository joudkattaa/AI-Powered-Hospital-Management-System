import { dateOnly, timeOnly } from '@/lib/validation';
import { SecurityError } from '@/lib/security/config';
import { secureRoute } from '@/lib/security/api';
import { NextResponse } from "next/server";
import pool from "@/lib/db";

async function handlePOST(request: Request) {
  try {
    const body = await request.json();
    const { doktor_id, tarih, saatler } = body;

    if (!doktor_id || !tarih || !Array.isArray(saatler) || saatler.length === 0) {
      return NextResponse.json({ message: "Lütfen geçerli bir tarih ve en az bir saat seçin." }, { status: 400 });
    }

    const date = dateOnly(tarih);
    if (saatler.length > 48) throw new SecurityError(400);
    const times = [...new Set(saatler.map((value: unknown) => timeOnly(value)))];
    const insertPromises = times.map((saat: string) => {
      // ON CONFLICT DO NOTHING
      //إذا الدكتور حفظ نفس الساعة لنفس اليوم تجاهلها ولا تظهر خطأ
      return pool.query(
        `INSERT INTO doctor_availabilities (doctor_id, available_date, available_time) 
         VALUES ($1, $2, $3) 
         ON CONFLICT (doctor_id, available_date, available_time) DO NOTHING`,
        [doktor_id, date, saat]
      );
    });
    await Promise.all(insertPromises);

    return NextResponse.json({ message: "Çalışma saatleri başarıyla kaydedildi." }, { status: 201 });

  } catch (error: unknown) {
    if (error instanceof SecurityError) throw error;
    console.error('API operation completed or failed; sensitive details omitted.');
    return NextResponse.json({ message: "Sunucu hatası, saatler kaydedilemedi." }, { status: 500 });
  }
}
export const POST = secureRoute('/api/doktor-saat-ekle', 'POST', handlePOST);
