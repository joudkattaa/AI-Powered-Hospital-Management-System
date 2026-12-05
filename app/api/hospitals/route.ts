import { secureRoute } from '@/lib/security/api';
import pool from "@/lib/db"; 
import { NextResponse } from "next/server";

async function handleGET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const city = searchParams.get("city");

    // نستخدم اسم المتغير المستورد (pool) بدلاً من db
    const query = city 
      ? "SELECT id, name, city, address, latitude, longitude FROM hospitals WHERE city = $1 ORDER BY name ASC" 
      : "SELECT id, name, city, address, latitude, longitude FROM hospitals ORDER BY name ASC";
    
    const values = city ? [city] : [];
    
    // التعديل هنا: استخدام pool.query
    const result = await pool.query(query, values);
    
    return NextResponse.json(result.rows);
  } catch {
    console.error('API operation completed or failed; sensitive details omitted.');
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
export const GET = secureRoute('/api/hospitals', 'GET', handleGET);
