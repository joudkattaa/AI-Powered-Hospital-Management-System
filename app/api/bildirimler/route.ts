import { secureRoute } from '@/lib/security/api';
import { NextResponse } from "next/server";
import pool from "@/lib/db";

export const dynamic = 'force-dynamic';

async function handleGET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const patient_id = searchParams.get('patient_id');

    if (!patient_id) {
      return NextResponse.json({ message: "Hasta ID gerekli." }, { status: 400 });
    }

    // جلب الإشعارات من الأحدث للأقدم
    const result = await pool.query(
      `SELECT id, patient_id, title, message, is_read, created_at FROM notifications 
       WHERE patient_id = $1 
       ORDER BY created_at DESC 
       LIMIT 10`, // بنجيب أحدث 10 إشعارات بس عشان الأداء
      [patient_id]
    );

    return NextResponse.json(result.rows, { status: 200 });
  } catch  {
    console.error('API operation completed or failed; sensitive details omitted.');
    return NextResponse.json({ message: "Sunucu hatası" }, { status: 500 });
  }
}

// دالة لتحديث حالة الإشعار إلى "مقروء"
// دالة لتحديث حالة الإشعار إلى "مقروء"
async function handlePATCH(request: Request) {
  try {
    const { id } = await request.json();
    
    const result = await pool.query(
      `UPDATE notifications SET is_read = true WHERE id = $1 RETURNING id`,
      [id]
    );

    // إضافة تحقق صغير للتأكد من أن السطر تم تحديثه فعلاً
    if (result.rowCount === 0) {
      console.error('API operation completed or failed; sensitive details omitted.');
      return NextResponse.json({ message: "Bildirim bulunamadı" }, { status: 404 });
    }

    console.error('API operation completed or failed; sensitive details omitted.');
    return NextResponse.json({ success: true }, { status: 200 });
    
  } catch  {
    // 🌟 هذا السطر هو الأهم! سيكشف لنا الخطأ المخفي في شاشة الـ Terminal
    console.error('API operation completed or failed; sensitive details omitted.');
    return NextResponse.json({ message: "Sunucu hatası" }, { status: 500 });
  }
}
export const GET = secureRoute('/api/bildirimler', 'GET', handleGET);
export const PATCH = secureRoute('/api/bildirimler', 'PATCH', handlePATCH);
