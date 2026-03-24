import { NextResponse } from 'next/server';
import pool from '@/lib/db'; 
export async function GET() {
  try {
    // جلب البيانات من جدول doctors حصراً
    // أضفنا tc_no لعرضه في لوحة التحكم
    const query = `
      SELECT id, name, tc_no, email, brans, city, hospital, status 
      FROM doctors 
      ORDER BY status DESC, id DESC
    `;
    const result = await pool.query(query);
    
    return NextResponse.json(result.rows);
  } catch (error) {
    console.error('Error fetching doctors:', error);
    return NextResponse.json({ message: 'Sunucu hatası' }, { status: 500 });
  }
}

// 2. تحديث بيانات الطبيب وتفعيل حسابه
export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const { doctorId, hospital, city } = body;

    // التحديث يتم الآن في جدول doctors
    // نقوم بتعيين الحالة إلى 'ACTIVE' عند تحديد المشفى
    const query = `
      UPDATE doctors 
      SET hospital = $1, city = $2, status = 'ACTIVE' 
      WHERE id = $3
      RETURNING *
    `;
    const result = await pool.query(query, [hospital, city, doctorId]);

    if (result.rows.length === 0) {
      return NextResponse.json({ message: 'Doktor bulunamadı' }, { status: 404 });
    }

    return NextResponse.json({ 
      message: 'Güncelleme başarılı و تم تفعيل الحساب', 
      doctor: result.rows[0] 
    });
  } catch (error) {
    console.error('Error updating doctor:', error);
    return NextResponse.json({ message: 'Sunucu hatası' }, { status: 500 });
  }
}