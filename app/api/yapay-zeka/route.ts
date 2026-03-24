import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

export async function POST(request: Request) {
  try {
    const { message } = await request.json();
    if (!message) return NextResponse.json({ message: "Mesaj boş olamaz." }, { status: 400 });

    const msgLower = message.toLowerCase().trim();

    try {
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" }); 

      const prompt = `
        Sen profesyonel bir "Akıllı Hastane Triage AI" asistanısın. 
        GÖREVLERİN:
        1. Hastanın şikayetini veya tahlil sonucunu (Örn: HGB, TSH, Şeker) analiz et.
        2. Tahlil sonucuysa, değerin ne anlama gelebileceğini kısaca (tıbbi teşhis koymadan) açıkla.
        3. Aciliyet durumunu belirle (Düşük/Orta/Yüksek). Eğer hayati tehlike varsa ACİL SERVİS de.
        4. En sonunda mutlaka şu formatı ekle: [POLIKLINIK: BölümAdı] [ACILIYET: Seviye] [NOT: Tavsiye]

        Hasta Mesajı: "${message}"`;

      const result = await model.generateContent(prompt);
      const text = result.response.text();

      return NextResponse.json({ reply: text }, { status: 200 });

    } catch (apiError) {
      let poliklinik = "Dahiliye";
      let aciliyet = "Düşük";
      let tahlilNotu = "";

if (msgLower.includes("kalp") || msgLower.includes("çarpıntı") || msgLower.includes("sıkış") || msgLower.includes("göğüs") || 
    msgLower.includes("felç") || msgLower.includes("inme") || msgLower.includes("konuşam") || msgLower.includes("yüzde kayma") || 
    msgLower.includes("nefes alam") || msgLower.includes("boğaz şiş")) {
    
    poliklinik = "Acil Servis / Kardiyoloji / Nöroloji";
    aciliyet = "Yüksek";
    tahlilNotu = "DİKKAT: Hayati tehlike belirtileri! Lütfen hemen 112'yi arayın veya en yakın Acil Servis'e gidin.";
}

else if (msgLower.includes("kanama") || msgLower.includes("kan kus") || msgLower.includes("kanlı öksürük")) {
    poliklinik = "Acil Servis / Genel Cerrahi";
    aciliyet = "Yüksek";
    tahlilNotu = "Ciddi kanama tespiti! Acil müdahale gerekebilir.";
}

else if (msgLower.includes("şiddetli baş ağrısı") || msgLower.includes("bayıl") || msgLower.includes("nöbet")) {
    poliklinik = "Nöroloji / Acil Servis";
    aciliyet = "Yüksek";
    tahlilNotu = "Nörolojik aciliyet durumu. Zaman kaybetmeden muayene olunuz.";
}

else if (msgLower.includes("yüksek ateş") && (msgLower.includes("boyun tut") || msgLower.includes("ense sert"))) {
    poliklinik = "Enfeksiyon Hastalıkları / Acil";
    aciliyet = "Yüksek";
    tahlilNotu = "Ciddi enfeksiyon belirtisi (Menenjit şüphesi). Acil tıbbi yardım alın!";
}
else if (msgLower.includes("diş") || msgLower.includes("çürük") || msgLower.includes("dolgu") || msgLower.includes("kanal")) {
    poliklinik = "Diş Hekimliği";
} 
else if (msgLower.includes("göz") || msgLower.includes("bulanık") || msgLower.includes("görm") || msgLower.includes("kaşıntı")) {
    poliklinik = "Göz Hastalıkları";
} 
else if (msgLower.includes("kemik") || msgLower.includes("kırık") || msgLower.includes("diz") || msgLower.includes("bel") || msgLower.includes("bacak") || msgLower.includes("kol")) {
    poliklinik = "Ortopedi";
} 
else if (msgLower.includes("çocuk") || msgLower.includes("bebek") || msgLower.includes("oğlum") || msgLower.includes("kızım") || msgLower.includes("aşı")) {
    poliklinik = "Çocuk Hastalıkları";
} 
else if (msgLower.includes("hamile") || msgLower.includes("gebe") || msgLower.includes("adet") || msgLower.includes("kadın")) {
    poliklinik = "Kadın Hastalıkları ve Doğum";
} 
else if (msgLower.includes("boğaz") || msgLower.includes("kulak") || msgLower.includes("yutkun")) {
    poliklinik = "Kulak Burun Boğaz (KBB)";
} 
else if (msgLower.includes("cilt") || msgLower.includes("leke") || msgLower.includes("sivilce")) {
    poliklinik = "Cildiye";
} 
else if (msgLower.includes("baş") || msgLower.includes("migren") || msgLower.includes("beyin") || msgLower.includes("unutkanlık")) {
    poliklinik = "Nöroloji";
} 
else if (msgLower.includes("şeker") || msgLower.includes("diyabet") || msgLower.includes("tsh") || msgLower.includes("hormon")) {
    poliklinik = "Endokrinoloji";
} 
else if (msgLower.includes("hgb") || msgLower.includes("kan") || msgLower.includes("demir")) {
    poliklinik = "Dahiliye";
    tahlilNotu = "Düşük HGB değerleri kansızlık belirtisi olabilir.";
} 
else if (msgLower.includes("mide") || msgLower.includes("ateş") || msgLower.includes("öksürük") || msgLower.includes("karın") || msgLower.includes("bulantı") || msgLower.includes("ağrı")) {
    poliklinik = "Dahiliye";
} 
else {
    poliklinik = "Dahiliye"; 
}

      const fallbackReply = `[Sistem Notu: Yapay zeka şu an çevrimdışı analiz yapıyor] 
      Anladığım kadarıyla şikayetiniz için ${poliklinik} bölümü uygun. ${tahlilNotu} 
      [POLIKLINIK: ${poliklinik}] [ACILIYET: ${aciliyet}]`;
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      return NextResponse.json({ reply: fallbackReply }, { status: 200 });
    }

  } catch (error) {
    return NextResponse.json({ message: "Sunucu hatası." }, { status: 500 });
  }
}