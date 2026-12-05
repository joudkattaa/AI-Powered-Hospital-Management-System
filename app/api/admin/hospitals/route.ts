import { secureRoute } from '@/lib/security/api';
import pool from "@/lib/db"; 
import { NextResponse } from "next/server";
import { text } from '@/lib/validation';
import { SecurityError } from '@/lib/security/config';

async function handleGET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const city = searchParams.get("city"); // نأخذ اسم المدينة من الرابط

    let query;
    let values: string[] = [];

    if (city) {
      // ✅ هنا السر: نقوم بفلترة النتائج حسب المدينة الممررة
      query = "SELECT id, name, city, address, latitude, longitude FROM hospitals WHERE city = $1 ORDER BY name ASC";
      values = [city];
    } else {
      // إذا لم يرسل الآدمن مدينة، نجلب كل المشافي (اختياري)
      query = "SELECT id, name, city, address, latitude, longitude FROM hospitals ORDER BY name ASC";
    }

    const result = await pool.query(query, values);
    return NextResponse.json(result.rows);
  } catch {
    console.error('API operation completed or failed; sensitive details omitted.');
    return NextResponse.json({ error: "Veri çekilemedi" }, { status: 500 });
  }
}
export const GET = secureRoute('/api/admin/hospitals', 'GET', handleGET);

export const POST = secureRoute('/api/admin/hospitals', 'POST', async request => {
  const body = await request.json();
  const name = text(body.name, 200, true).toLocaleUpperCase('tr-TR');
  const city = text(body.city, 100, true).toLocaleUpperCase('tr-TR');
  const address = text(body.address, 500);
  const cities = await pool.query('SELECT name FROM cities');
  if (!cities.rows.some((row: { name: string }) => row.name.toLocaleUpperCase('tr-TR') === city)) throw new SecurityError(400, 'Geçerli bir şehir seçiniz.');
  const result = await pool.query(`INSERT INTO hospitals (name, city, address) VALUES ($1, $2, $3)
    RETURNING id, name, city, address, latitude, longitude`, [name, city, address || null]);
  return NextResponse.json({ message: 'Hastane başarıyla eklendi.', hospital: result.rows[0] }, { status: 201 });
});
