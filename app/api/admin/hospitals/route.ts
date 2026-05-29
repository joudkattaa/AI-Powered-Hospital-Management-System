// app/api/admin/hospitals/route.ts
import pool from "@/lib/db"; 
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const city = searchParams.get("city"); // نأخذ اسم المدينة من الرابط

    let query;
    let values: any[] = [];

    if (city) {
      // ✅ هنا السر: نقوم بفلترة النتائج حسب المدينة الممررة
      query = "SELECT * FROM hospitals WHERE city = $1 ORDER BY name ASC";
      values = [city];
    } else {
      // إذا لم يرسل الآدمن مدينة، نجلب كل المشافي (اختياري)
      query = "SELECT * FROM hospitals ORDER BY name ASC";
    }

    const result = await pool.query(query, values);
    return NextResponse.json(result.rows);
  } catch (error) {
    console.error("Database error:", error);
    return NextResponse.json({ error: "Veri çekilemedi" }, { status: 500 });
  }
}