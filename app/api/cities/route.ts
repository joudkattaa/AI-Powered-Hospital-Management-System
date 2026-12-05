import { secureRoute } from '@/lib/security/api';
import { NextResponse } from 'next/server';
import pool from '@/lib/db'; 

async function handleGET() {
  try {
    // 1. جلب المدن بدون فرز من القاعدة (لتجنب خطأ Collation)
    const query = 'SELECT name FROM cities';
    const result = await pool.query(query);
    
    // 2. تحويل النتيجة لمصفوفة نصوص
    const cities = result.rows.map(row => row.name);
    
    // 3. فرز المدن برمجياً باستخدام لغة المتصفح/السيرفر (يدعم الأحرف التركية تماماً)
    cities.sort((a, b) => a.localeCompare(b, 'tr-TR'));
    
    return NextResponse.json(cities);
  } catch  {
    console.error('API operation completed or failed; sensitive details omitted.');
    return NextResponse.json({ message: 'Şehirler yüklenemedi' }, { status: 500 });
  }
}
export const GET = secureRoute('/api/cities', 'GET', handleGET);
