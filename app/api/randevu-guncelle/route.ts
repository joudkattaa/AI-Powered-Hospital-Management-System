import { NextResponse } from "next/server";
import pool from "@/lib/db";

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    // id هنا هو رقم الموعد
    const { id, durum, not } = body;
  
    // 1. تحديث الموعد (الكود الأساسي تبعك)
    await pool.query(
      `UPDATE appointments SET status = $1, doktor_notu = $2 WHERE id = $3`,
      [durum, not, id]
    );

    // ==========================================
    // 🔔 2. نظام الإشعارات الذكي
    // ==========================================
    try {
      // جلب رقم المريض صاحب هذا الموعد
      const patientResult = await pool.query(
        `SELECT patient_id FROM appointments WHERE id = $1`,
        [id]
      );

      if (patientResult.rows.length > 0) {
        const patient_id = patientResult.rows[0].patient_id;

        // إشعار 1: إذا الدكتور غير الحالة إلى "مكتمل"
        if (durum === 'Tamamlandı') {
          const bildirimBaslik = "Randevunuz Tamamlandı ✅";
          const bildirimMesaj = "Randevunuz başarıyla tamamlandı. Geçmiş olsun dileklerimizle! ŞifaRandevu'yu tercih ettiğiniz için teşekkür ederiz.";
          
          await pool.query(
            `INSERT INTO notifications (patient_id, title, message) VALUES ($1, $2, $3)`,
            [patient_id, bildirimBaslik, bildirimMesaj]
          );
        }

        // إشعار 2: إذا الدكتور كتب نوتة / ملاحظة
        if (not && not.trim() !== '') {
          const bildirimBaslik = "Doktordan Yeni Not 📝";
          const bildirimMesaj = "Doktorunuz randevunuz için yeni bir tıbbi not/reçete ekledi. Profilinizden inceleyebilirsiniz.";
          
          await pool.query(
            `INSERT INTO notifications (patient_id, title, message) VALUES ($1, $2, $3)`,
            [patient_id, bildirimBaslik, bildirimMesaj]
          );
        }
      }
    } catch (bildirimHatasi) {
      // وضعنا الإشعارات داخل try-catch منفصل لضمان عدم تعطل حفظ الموعد الأساسي إذا حدث خطأ بالإشعار
      console.error("Bildirim gönderilirken hata oluştu:", bildirimHatasi);
    }
    // ==========================================

    return NextResponse.json({ message: "Randevu başarıyla güncellendi." }, { status: 200 });

  } catch (error) {
    console.error("Güncelleme hatası:", error);
    return NextResponse.json({ message: "Sunucu hatası" }, { status: 500 });
  }
}