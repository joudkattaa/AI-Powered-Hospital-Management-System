import pool from "@/lib/db"; 
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const city = searchParams.get("city");

    // نستخدم اسم المتغير المستورد (pool) بدلاً من db
    const query = city 
      ? "SELECT * FROM hospitals WHERE city = $1 ORDER BY name ASC" 
      : "SELECT * FROM hospitals ORDER BY name ASC";
    
    const values = city ? [city] : [];
    
    // التعديل هنا: استخدام pool.query
    const result = await pool.query(query, values);
    
    return NextResponse.json(result.rows);
  } catch (error) {
    console.error("Database error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}