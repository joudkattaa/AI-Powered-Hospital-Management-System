import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    // 🌟 التعديل 1: استلام النص واللغة الهدف من الواجهة الأمامية
    const { metin, dil } = await request.json();
    
    if (!metin) {
      return NextResponse.json({ message: "Çevrilecek metin eksik." }, { status: 400 });
    }

    // 🌟 التعديل 2: تحديد اسم اللغة الكامل بناءً على الرمز
    const dilİsimleri: Record<string, string> = {
      "tr": "Türkçe",
      "en": "İngilizce (English)",
      "ar": "Arapça (Arabic)"
    };
    
    // إذا لم يتم تمرير لغة أو كانت غير معروفة، نجعل التركية هي الافتراضية
    const hedefDil = dilİsimleri[dil] || "Türkçe";

    const apiKey = process.env.GEMINI_API_KEY || "";
    
    const listRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
    const listData = await listRes.json();
    
    const availableModels = listData.models
      ?.filter((m: any) => m.supportedGenerationMethods?.includes("generateContent") && (m.name.includes("flash") || m.name.includes("pro")))
      .map((m: any) => m.name.replace("models/", "")) || ["gemini-1.5-flash", "gemini-1.5-pro"];

    console.log(`🚀 Müsait Modeller (Çeviri Listesi - Hedef: ${hedefDil}):`, availableModels);

    const genAI = new GoogleGenerativeAI(apiKey);
    let result: any = null;
    let usedModel = "";

    // 🌟 التعديل 3: جعل الـ Prompt ديناميكياً يطلب الترجمة للغة المحددة
    const prompt = `
      Sen sadece bir tıbbi çeviri motorusun. Aşağıdaki metni SADECE ve SADECE ${hedefDil} diline çevir.
      Hiçbir açıklama, giriş cümlesi, tıbbi tavsiye, teşhis veya yorum ekleme.
      Sadece çevrilmiş metni ver. Nokta.
      
      Metin: "${metin}"
    `;

    for (const modelName of availableModels) {
      try {
        console.log(`⏳ Çeviri için deneniyor: ${modelName}...`);
        const model = genAI.getGenerativeModel({ model: modelName });
        
        result = await model.generateContent(prompt);
        
        if (result && result.response) {
            usedModel = modelName;
            console.log(`✅ Çeviri Başarılı! Kullanılan Model: ${usedModel}`);
            break; 
        }
      } catch (err: any) {
        console.warn(`❌ ${modelName} meşgul, sıradakine geçiliyor...`);
        continue; 
      }
    }

    if (!result || !result.response) {
      throw new Error("Tüm modeller şu an meşgul.");
    }

    const response = await result.response;
    return NextResponse.json({ ceviri: response.text().trim() }, { status: 200 });

  } catch (error: any) {
    console.error("AI Çeviri Genel Hata:", error);
    
    if (error.message?.includes("429") || error.status === 429) {
      return NextResponse.json(
        { error: "Çok fazla istek gönderildi. Lütfen 1 dakika bekleyip tekrar deneyin." }, 
        { status: 429 }
      );
    }

    return NextResponse.json(
      { error: "Şu an tüm çeviri sistemleri yoğun, lütfen az sonra tekrar deneyin." }, 
      { status: 503 }
    );
  }
}