import { secureRoute } from '@/lib/security/api';
import { NextResponse } from 'next/server';
import pool from '@/lib/db';

async function handleGET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const lat = searchParams.get('lat'); // خط عرض المريض
    const lng = searchParams.get('lng'); // خط طول المريض

    if (!lat || !lng) {
      return NextResponse.json({ message: 'Konum bilgisi eksik' }, { status: 400 });
    }

    // استعلام SQL ذكي: يحسب المسافة بالكيلومتر ويرتب النتائج من الأقرب للأبعد
    const query = `
      SELECT id, name, city, address, latitude, longitude,
        (6371 * acos(
          cos(radians($1)) * cos(radians(latitude)) * cos(radians(longitude) - radians($2)) + 
          sin(radians($1)) * sin(radians(latitude))
        )) AS distance
      FROM hospitals
      WHERE latitude IS NOT NULL AND longitude IS NOT NULL
      ORDER BY distance ASC
      LIMIT 10; -- نجلب أقرب 10 مشافي فقط
    `;

    const result = await pool.query(query, [lat, lng]);

    return NextResponse.json(result.rows);
  } catch  {
    console.error('API operation completed or failed; sensitive details omitted.');
    return NextResponse.json({ message: 'Sunucu hatası' }, { status: 500 });
  }
}
export const GET = secureRoute('/api/hospitals/nearby', 'GET', handleGET);
