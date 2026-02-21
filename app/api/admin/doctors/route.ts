import { NextResponse } from 'next/server';
import pool from '@/lib/db'; 
export async function GET() {
  try {
    const query = `SELECT id, name, email, brans, city, hospital, status, role 
      FROM users 
      WHERE role = 'DOCTOR'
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
    const { doctorId, hospital, city } = body;
    const query = `
      UPDATE users 
      SET hospital = $1, city = $2, status = 'ACTIVE' 
      WHERE id = $3
      RETURNING *
    `;
    const result = await pool.query(query, [hospital, city, doctorId]);
    return NextResponse.json({ message: 'Güncelleme başarılı', doctor: result.rows[0] });
  } catch (error) {
    console.error('Error updating doctor:', error);
    return NextResponse.json({ message: 'Sunucu hatası' }, { status: 500 });
  }
}