import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const { notlar } = await request.json();

    if (!notlar) {
      return NextResponse.json({ message: "Notlar eksik." }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY || "";
    
    // 1. جلب الموديلات المتاحة ديناميكياً (فكرتك الممتازة)
    const listRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
    const listData = await listRes.json();
    
    // فلترة الموديلات التي تدعم توليد النصوص وتحتوي على flash أو pro
    const availableModels = listData.models
      ?.filter((m: any) => m.supportedGenerationMethods?.includes("generateContent") && (m.name.includes("flash") || m.name.includes("pro")))
      .map((m: any) => m.name.replace("models/", "")) || ["gemini-1.5-flash", "gemini-1.5-pro"]; // قائمة احتياطية في حال فشل الجلب

    console.log("🚀 Müsait Modeller (List):", availableModels);

    const genAI = new GoogleGenerativeAI(apiKey);
    const prompt = `
      Sen profesyonel bir tıbbi sekretersin. Aşağıdaki notları, hastane sistemine kaydedilmeye uygun, 
      resmi ve profesyonel bir TIBBİ MUAYENE RAPORUNA dönüştür.

      DİKKAT - DİL KURALI (ZORUNLU): 
      Gelen notlar hangi dilde olursa olsun (Arapça, İngilizce vb.), 
      RAPORU MUTLAKA VE SADECE TÜRKÇE HAZIRLA. 
      Başka bir dile çeviri yapma, sadece Türkçe yaz.

      Raporu şu başlıklara ayırarak yaz:
      - Şikayet ve Bulgular
      - Teşhis (Öngörülen)
      - Tedavi ve Tavsiyeler

      KRİTİK KURALLAR:
      1. Sadece rapor metnini döndür, açıklama ekleme.
      2. Markdown formatı (**) KULLANMA, düz metin yaz.
      3. Rapor sonuna 'İmza' veya 'Tarih' gibi bölümler ekleme.
      Doktorun Notları: "${notlar}"

    `;
    

    let result: any = null;
    let usedModel = "";

    // 2. السر هنا: "يدور عاللي شغال ويستعملو"
    for (const modelName of availableModels) {
      try {
        console.log(`⏳ Deneniyor: ${modelName}...`);
        const model = genAI.getGenerativeModel({ model: modelName });
        
        result = await model.generateContent(prompt);
        
        // إذا نجح الطلب ولم يعطِ Error 503، نخرج من اللوب
        if (result && result.response) {
            usedModel = modelName;
            console.log(`✅ Başarılı! Kullanılan Model: ${usedModel}`);
            break; 
        }
      } catch (err: any) {
        console.warn(`❌ ${modelName} meşgul veya hata verdi, sıradakine geçiliyor...`);
        continue; // الموديل مشغول؟ اذهب للموديل الذي يليه فوراً
      }
    }

    // إذا جرب كل الموديلات وفشلت جميعها
    if (!result || !result.response) {
       throw new Error("Tüm modeller şu an meşgul.");
    }

    const response = await result.response;
    const aiRapor = response.text();

    return NextResponse.json({ rapor: aiRapor }, { status: 200 });

  } catch (error: any) {
    console.error("AI Hatası:", error);
    
    if (error.message?.includes("429") || error.status === 429) {
      return NextResponse.json(
        { error: "Çok fazla istek gönderildi. Lütfen 1 dakika bekleyip tekrar deneyin." }, 
        { status: 429 }
      );
    }

    return NextResponse.json(
      { error: "Yapay zeka şu an çok yoğun. Lütfen analiz için biraz bekleyip tekrar deneyin." }, 
      { status: 503 }
    );
  }
}