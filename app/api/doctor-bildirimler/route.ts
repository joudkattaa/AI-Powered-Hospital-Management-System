import { secureRoute } from '@/lib/security/api';
import { NextResponse } from 'next/server';
import pool from '@/lib/db'; // تأكدي من مسار الاتصال بقاعدة البيانات عندك

// 1. جلب الإشعارات الخاصة بالدكتور (GET)
async function handleGET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const doctorId = searchParams.get('doctor_id');

    if (!doctorId) {
      return NextResponse.json(
        { message: 'Doctor ID gerekli.' }, 
        { status: 400 }
      );
    }

    // جلب أحدث 50 إشعار للدكتور وترتيبهم من الأحدث للأقدم
    const query = `
      SELECT id, doctor_id, title, message, is_read, created_at, link FROM doctor_notifications 
      WHERE doctor_id = $1 
      ORDER BY created_at DESC 
      LIMIT 50
    `;
    const result = await pool.query(query, [doctorId]);

    return NextResponse.json(result.rows, { status: 200 });

  } catch  {
    console.error('API operation completed or failed; sensitive details omitted.');
    return NextResponse.json(
      { message: 'Sunucu hatası oluştu.' }, 
      { status: 500 }
    );
  }
}

// 2. تحديث الإشعار ليصبح "مقروء" (PATCH)
async function handlePATCH(request: Request) {
  try {
    const body = await request.json();
    const { id } = body; // رقم الإشعار (Notification ID)

    if (!id) {
      return NextResponse.json(
        { message: 'Bildirim ID gerekli.' }, 
        { status: 400 }
      );
    }

    const query = `
      UPDATE doctor_notifications 
      SET is_read = TRUE 
      WHERE id = $1 
      RETURNING id, doctor_id, title, message, is_read, created_at, link
    `;
    const result = await pool.query(query, [id]);

    if (result.rowCount === 0) {
      return NextResponse.json(
        { message: 'Bildirim bulunamadı.' }, 
        { status: 404 }
      );
    }

    return NextResponse.json(
      { message: 'Bildirim okundu olarak işaretlendi.', notification: result.rows[0] }, 
      { status: 200 }
    );

  } catch  {
    console.error('API operation completed or failed; sensitive details omitted.');
    return NextResponse.json(
      { message: 'Sunucu hatası oluştu.' }, 
      { status: 500 }
    );
  }
}
export const GET = secureRoute('/api/doctor-bildirimler', 'GET', handleGET);
export const PATCH = secureRoute('/api/doctor-bildirimler', 'PATCH', handlePATCH);
