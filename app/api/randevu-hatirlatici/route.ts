import { NextResponse } from 'next/server';
import pool from '@/lib/db'; // نفس اتصال قاعدة البيانات اللي بتستخدميه

export async function GET(request: Request) {
  try {
    // 1. البحث عن المواعيد اللي تاريخها "بكرة" (بعد 24 ساعة) وحالتها "Bekliyor"
    // ملاحظة: تأكدي من مطابقة أسماء الجداول (randevular) والأعمدة مع قاعدة بياناتك
    const randevularQuery = `
      SELECT r.id, r.hasta_id, r.tarih, r.saat, d.name AS doktor_adi, d.hospital AS hastane_adi
      FROM randevular r
      JOIN doctors d ON r.doktor_id = d.id
      WHERE r.durum = 'Bekliyor' 
      AND r.tarih = CURRENT_DATE + INTERVAL '1 day' 
      AND r.bildirim_gonderildi = FALSE; -- شرط عشان ما نبعت نفس الإشعار 100 مرة
    `;
    
    const { rows: yaklasanRandevular } = await pool.query(randevularQuery);

    if (yaklasanRandevular.length === 0) {
      return NextResponse.json({ message: "Yaklaşan yeni randevu bulunamadı." });
    }

    // 2. توليد إشعار لكل موعد قريب
    for (const randevu of yaklasanRandevular) {
      const title = "🔔 Randevu Hatırlatması";
      const message = `Yarın saat ${randevu.saat}'te ${randevu.hastane_adi} hastanesinde Dr. ${randevu.doktor_adi} ile randevunuz yaklaşmaktadır. Lütfen 15 dakika erken geliniz.`;

      // إدخال الإشعار في جدول bildirimler للمريض
      await pool.query(
        `INSERT INTO bildirimler (patient_id, title, message, is_read, created_at) 
         VALUES ($1, $2, $3, false, NOW())`,
        [randevu.hasta_id, title, message]
      );

      // تحديث الموعد إنه "تم إرسال الإشعار" عشان ما ينبعت بكرة كمان مرة
      await pool.query(
        `UPDATE randevular SET bildirim_gonderildi = TRUE WHERE id = $1`,
        [randevu.id]
      );
    }

    return NextResponse.json({ 
      message: `${yaklasanRandevular.length} hastaya hatırlatma bildirimi gönderildi!` 
    }, { status: 200 });

  } catch (error) {
    console.error('Hatırlatıcı API Hatası:', error);
    return NextResponse.json({ message: 'Sunucu hatası oluştu.' }, { status: 500 });
  }
}