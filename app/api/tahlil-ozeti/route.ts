import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const text = formData.get('text') as string;
    const file = formData.get('file') as File | null;
    
    // لم نعد بحاجة لاستقبال لغة المريض هنا، لأننا سنجبر النظام دائماً على التركية
    const parts: any[] = [];

    // تنبيه النظام أن ملاحظة المريض قد تكون بلغة مختلفة
    parts.push({ text: `Hasta Notu (Farklı bir dilde olabilir): ${text || "Ek not yok."}` });

    if (file) {
      const buffer = await file.arrayBuffer();
      const base64Data = Buffer.from(buffer).toString("base64");
      parts.push({
        inline_data: {
          mime_type: "application/pdf",
          data: base64Data
        }
      });
    }

    const apiKey = process.env.GEMINI_API_KEY;

    // 1. جلب قائمة الموديلات المتاحة في الحساب ديناميكياً لتفادي أخطاء الـ Quota
    const listRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
    const listData = await listRes.json();
    
    const availableModels = listData.models
      ?.filter((m: any) => 
        m.supportedGenerationMethods?.includes("generateContent") && 
        (m.name.includes("flash") || m.name.includes("pro"))
      )
      .map((m: any) => m.name.replace("models/", "")) || ["gemini-2.5-flash", "gemini-1.5-flash", "gemini-1.5-pro"];

    let aiData: any = null;
    let secilenModel = "";

    // 2. بناء الـ Prompt الاستراتيجي: اقرأ بأي لغة، لخص بالتركي فقط
    let prompt = "";
    if (file) {
      prompt = `
        Sen profesyonel bir doktorsun. Ekli PDF tahlil sonuçlarını (belge İNGİLİZCE, ARAPÇA veya başka bir dilde olabilir) dikkatlice oku ve analiz et.
        Çıkarımlarını referans dışı (H/L) değerleri ve vitamin eksikliklerini SADECE ve SADECE TÜRKÇE dilinde özetle.
        DİKKAT: Sadece belgede olan değerleri yaz, ASLA hayali değer uydurma.
        
        LÜTFEN YANITINI AŞAĞIDAKİ GİBİ DÜZENLE (Kesinlikle Markdown yıldızları '**' KULLANMA, sadece düz metin ve tire '-' kullan):

        VİTAMİN VE MİNERAL EKSİKLİKLERİ:
        - Eksiklik 1: (Değer) - Kısa açıklama

        DİĞER ÖNEMLİ BULGULAR:
        - Yüksek/Düşük Değer 1: (Değer) - Kısa açıklama
        
        KLİNİK DEĞERLENDİRME:
        Kısa ve net bir doktor yorumu.
      `;
    } else {
      prompt = `
        Sen profesyonel bir doktorsun. Hasta sisteme herhangi bir TAHLİL DOSYASI YÜKLEMEDİ. 
        Sadece şu notu yazdı (bu not İNGİLİZCE, ARAPÇA veya başka bir dilde olabilir): "${text || 'Belirtilmedi'}"
        
        DİKKAT: Dosya olmadığı için HİÇBİR tahlil değeri, vitamin veya mineral eksikliği UYDURMA. 
        Tüm değerlendirmeni SADECE ve SADECE TÜRKÇE dilinde yaz.
        
        Lütfen yanıtını AŞAĞIDAKİ GİBİ DÜZENLE (Kesinlikle Markdown yıldızları '**' KULLANMA, sadece düz metin ve tire '-' kullan):

        SİSTEM NOTU:
        - Hastaya ait güncel bir tahlil dosyası sisteme yüklenmemiştir.

        KLİNİK DEĞERLENDİRME:
        Hastanın belirttiği şikayeti dikkate alarak TÜRKÇE kısa bir değerlendirme yap veya sadece "Tahlil verisi olmadığı için detaylı analiz yapılamamıştır." yaz.
      `;
    }

    parts.push({ text: prompt });

    // 3. حلقة التكرار الذكية (Loop) لضمان عدم تعطل النظام
    for (const modelName of availableModels) {
      console.log(`⏳ Tahlil Özeti için deneniyor: ${modelName} (Hedef Dil: Sabit TÜRKÇE)...`);
      
      try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: parts }]
          })
        });

        const data = await response.json();

        // إذا نجح الرد نكسر الحلقة
        if (!data.error) {
          aiData = data;
          secilenModel = modelName;
          console.log(`✅ Özet Başarılı! Kullanılan Model: ${secilenModel}`);
          break; 
        } else {
          console.warn(`⚠️ ${modelName} meşgul veya hata verdi:`, data.error.message);
        }
      } catch (err) {
        console.warn(`❌ ${modelName} bağlantı hatası, sıradakine geçiliyor...`);
      }
    }

    // إذا فشلت كل الموديلات بسبب ضغط هائل
    if (!aiData) {
      console.error("Tüm modeller şu an meşgul.");
      return NextResponse.json({ summary: "Sistem şu an yoğun, klinik özeti oluşturulamadı ancak randevunuz başarıyla kaydedildi." }, { status: 200 });
    }

    const aiSummary = aiData.candidates?.[0]?.content?.parts?.[0]?.text || "Özet oluşturulamadı.";
    return NextResponse.json({ summary: aiSummary }, { status: 200 });

  } catch (error: any) {
    console.error("Kritik Hata:", error.message);
    return NextResponse.json({ summary: "Sistem hatası: Analiz başarısız." }, { status: 200 });
  }
}