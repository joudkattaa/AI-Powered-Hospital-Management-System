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

    // جلب الإشعارات من الأحدث للأقدم
    const result = await pool.query(
      `SELECT * FROM notifications 
       WHERE patient_id = $1 
       ORDER BY created_at DESC 
       LIMIT 10`, // بنجيب أحدث 10 إشعارات بس عشان الأداء
      [patient_id]
    );

    return NextResponse.json(result.rows, { status: 200 });
  } catch (error) {
    console.error("Bildirim getirme hatası:", error);
    return NextResponse.json({ message: "Sunucu hatası" }, { status: 500 });
  }
}

// دالة لتحديث حالة الإشعار إلى "مقروء"
export async function PATCH(request: Request) {
  try {
    const { id } = await request.json();
    
    await pool.query(
      `UPDATE notifications SET is_read = true WHERE id = $1`,
      [id]
    );

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ message: "Sunucu hatası" }, { status: 500 });
  }
}