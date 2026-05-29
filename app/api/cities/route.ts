import { NextResponse } from 'next/server';
import pool from '@/lib/db'; 

export async function GET() {
  try {
    // 1. جلب المدن بدون فرز من القاعدة (لتجنب خطأ Collation)
    const query = 'SELECT name FROM cities';
    const result = await pool.query(query);
    
    // 2. تحويل النتيجة لمصفوفة نصوص
    let cities = result.rows.map(row => row.name);
    
    // 3. فرز المدن برمجياً باستخدام لغة المتصفح/السيرفر (يدعم الأحرف التركية تماماً)
    cities.sort((a, b) => a.localeCompare(b, 'tr-TR'));
    
    return NextResponse.json(cities);
  } catch (error: any) {
    console.error('Cities Fetch Error:', error.message);
    return NextResponse.json({ message: 'Şehirler yüklenemedi' }, { status: 500 });
  }
}