import { NextResponse } from "next/server";
import pool from "@/lib/db";

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const { id, durum, not } = body;
    await pool.query(
      `UPDATE appointments SET status = $1, notes = $2 WHERE id = $3`,
      [durum, not, id]
    );

    return NextResponse.json({ message: "Randevu başarıyla güncellendi." }, { status: 200 });

  } catch (error) {
    console.error("Güncelleme hatası:", error);
    return NextResponse.json({ message: "Sunucu hatası" }, { status: 500 });
  }
}