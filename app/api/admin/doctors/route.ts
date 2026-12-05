import { secureRoute } from '@/lib/security/api';
import { NextResponse } from 'next/server';
import pool from '@/lib/db'; 
import { identifier } from '@/lib/validation';
async function handleGET() {
  try {
    const query = `
      SELECT id, name, tc_no, email, brans, city, hospital, status 
      FROM doctors 
      ORDER BY status DESC, id DESC
    `;
    const result = await pool.query(query);
    
    return NextResponse.json(result.rows);
  } catch  {
    console.error('API operation completed or failed; sensitive details omitted.');
    return NextResponse.json({ message: 'Sunucu hatası' }, { status: 500 });
  }
}

async function handlePUT(request: Request) {
  try {
    const body = await request.json();
    
    // 1. استخراج المتغيرات كما تصل تماماً من الواجهة (لاحظي استلمنا hospitalId)
    const { doctorId, hospitalId } = body;

    if (!doctorId || !hospitalId) {
      return NextResponse.json({ message: 'Eksik veri: ID veya Hastane bulunamadı' }, { status: 400 });
    }

    // 2. جلب اسم المشفى من جدول المشافي باستخدام الـ ID
    const doctor = identifier(doctorId), hospital = identifier(hospitalId);
    const hospitalSearch = await pool.query("SELECT name, city FROM hospitals WHERE id = $1", [hospital]);
    
    if (hospitalSearch.rows.length === 0) {
      return NextResponse.json({ message: 'Seçilen hastane sistemde bulunamadı' }, { status: 404 });
    }

    const hospitalName = hospitalSearch.rows[0].name;

    // 3. تحديث بيانات الطبيب باستخدام "اسم المشفى" الذي وجدناه
    const query = `
      UPDATE doctors 
      SET hospital = $1, city = $2, status = 'ACTIVE', hospital_id = $4
      WHERE id = $3
      RETURNING id, name, tc_no, email, brans, city, hospital, status
    `;
    
    const result = await pool.query(query, [hospitalName, hospitalSearch.rows[0].city, doctor, hospital]);

    return NextResponse.json({ 
      message: 'Güncelleme başarılı! Doktor aktif edildi.', 
      doctor: result.rows[0] 
    });

  } catch  {
    console.error('API operation completed or failed; sensitive details omitted.');
    return NextResponse.json({ message: 'Sunucu hatası' }, { status: 500 });
  }
}
export const GET = secureRoute('/api/admin/doctors', 'GET', handleGET);
export const PUT = secureRoute('/api/admin/doctors', 'PUT', handlePUT);
