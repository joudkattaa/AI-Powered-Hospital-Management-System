import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const { text } = await request.json();
    if (!text) return NextResponse.json({ summary: "Hasta ek bilgi girmemiştir." }, { status: 200 });

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error("API Key eksik");

    // خطوة الذكاء: نسأل جوجل أولاً "ما هي الموديلات المسموحة لمفتاحي؟"
    const listRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
    const listData = await listRes.json();
    const validModels = listData.models?.filter((m: any) => 
      m.name.includes("gemini") && m.supportedGenerationMethods?.includes("generateContent")
    );
    
    console.log(" İzin verilen modeller:", validModels?.map((m: any) => m.name));

    if (!validModels || validModels.length === 0) {
       console.error("Bu API Anahtarının hiçbir modele erişimi yok! (Yeni hesap/anahtar gerekebilir)");
       throw new Error("Erişilebilir model bulunamadı");
    }

    const selectedModel = validModels[0].name; 
    console.log(" Seçilen Otomatik Model:", selectedModel);

    const prompt = `
      Sen uzman bir klinik asistansın. Hastanın girdiği şikayetleri kısaca özetle.
      Sadece önemli bulguları vurgula.
      Hastanın Girdisi: "${text}"
      
      Özet Formatı:
      - Kritik Bulgular: 
      - AI Değerlendirmesi:
    `;
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/${selectedModel}:generateContent?key=${apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }]
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error("Google'dan Gelen Gerçek Hata:", errorData);
      throw new Error("Google API reddetti.");
    }

    const data = await response.json();
    const aiSummary = data.candidates[0].content.parts[0].text;

    return NextResponse.json({ summary: aiSummary }, { status: 200 });

  } catch (error) {
    console.error("AI Özet Hatası:", error);
    return NextResponse.json({ 
      summary: "AI Sistemi Bilgisi:\n\nHastanın notu kaydedildi ancak Google AI sunucusuna ulaşılamıyor. Lütfen hastanın orijinal notunu inceleyiniz." 
    }, { status: 200 });
  }
}