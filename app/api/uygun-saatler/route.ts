import { secureRoute } from '@/lib/security/api';
import { NextResponse } from "next/server";
import pool from "@/lib/db";

export const dynamic = 'force-dynamic'; 

async function handleGET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const doktor_id = searchParams.get('doktor_id');
    const tarih = searchParams.get('tarih');

    if (!doktor_id || !tarih) {
      return NextResponse.json({ message: "Doktor ID ve Tarih gereklidir." }, { status: 400 });
    }

    const result = await pool.query(
      `SELECT available_time 
       FROM doctor_availabilities 
       WHERE doctor_id = $1 AND available_date = $2 AND is_booked = false 
       ORDER BY available_time ASC`,
      [doktor_id, tarih]
    );

    const saatler = result.rows.map(row => row.available_time);

    return NextResponse.json(saatler, { status: 200 });

  } catch  {
    console.error('API operation completed or failed; sensitive details omitted.');
    return NextResponse.json({ message: "Sunucu hatası" }, { status: 500 });
  }
}
export const GET = secureRoute('/api/uygun-saatler', 'GET', handleGET);
