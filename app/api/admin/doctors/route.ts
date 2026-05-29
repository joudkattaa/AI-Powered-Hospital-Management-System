import { NextResponse } from 'next/server';
import pool from '@/lib/db'; 
export async function GET() {
  try {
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

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    
    // 1. استخراج المتغيرات كما تصل تماماً من الواجهة (لاحظي استلمنا hospitalId)
    const { doctorId, hospitalId, city } = body;

    if (!doctorId || !hospitalId) {
      return NextResponse.json({ message: 'Eksik veri: ID veya Hastane bulunamadı' }, { status: 400 });
    }

    // 2. جلب اسم المشفى من جدول المشافي باستخدام الـ ID
    const hospitalSearch = await pool.query("SELECT name FROM hospitals WHERE id = $1", [hospitalId]);
    
    if (hospitalSearch.rows.length === 0) {
      return NextResponse.json({ message: 'Seçilen hastane sistemde bulunamadı' }, { status: 404 });
    }

    const hospitalName = hospitalSearch.rows[0].name;

    // 3. تحديث بيانات الطبيب باستخدام "اسم المشفى" الذي وجدناه
    const query = `
      UPDATE doctors 
      SET hospital = $1, city = $2, status = 'ACTIVE' 
      WHERE id = $3
      RETURNING *
    `;
    
    const result = await pool.query(query, [hospitalName, city, doctorId]);

    return NextResponse.json({ 
      message: 'Güncelleme başarılı! Doktor aktif edildi.', 
      doctor: result.rows[0] 
    });

  } catch (error) {
    console.error('Error updating doctor:', error);
    return NextResponse.json({ message: 'Sunucu hatası' }, { status: 500 });
  }
}