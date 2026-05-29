import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

export async function POST(request: Request) {
  try {
    const { message } = await request.json();
    
    if (!message) {
      return NextResponse.json({ message: "Mesaj boş olamaz." }, { status: 400 });
    }

    const msgLower = message.toLowerCase().trim();

    let poliklinik = "";
    // 🌟 التعديل 1: جعلنا القيمة الافتراضية Normal لتتناسب مع قاعدة البيانات
    let aciliyet = "Normal"; 
    let tahlilNotu = "";

    // 1. الترحيب (تركي، عربي، إنجليزي)
    const selamlasmalar = ["merhaba", "selam", "hello", "hi", "salam", "مرحبا", "مرحباً", "سلام", "السلام عليكم", "أهلا", "هلا", "hey", "iyi günler"];
    const isJustGreeting = selamlasmalar.some(word => msgLower.includes(word)) && message.trim().length < 25;

    if (isJustGreeting) {
      return NextResponse.json({ 
        reply: "Merhaba! Ben Akıllı Hastane Asistanı. Şikayetinizi dinliyorum, sizi doğru bölüme yönlendirebilirim.\n\nمرحباً! أنا مساعد المستشفى الذكي. تفضل بذكر الأعراض التي تشعر بها لتوجيهك للقسم الصحيح.\n\nHello! I am the Smart Hospital Assistant. Please tell me your symptoms." 
      }, { status: 200 });
    }

    // 2. الطوارئ والقلبية (Safety First)
    if (msgLower.includes("kalp") || msgLower.includes("kalb") || msgLower.includes("çarpıntı") || msgLower.includes("nefes alam") || msgLower.includes("göğüs") || msgLower.includes("felç") ||
        msgLower.includes("heart") || msgLower.includes("chest") || msgLower.includes("breath") || msgLower.includes("stroke") || msgLower.includes("palpitation") ||
        msgLower.includes("قلب") || msgLower.includes("صدر") || msgLower.includes("تنفس") || msgLower.includes("خفقان") || msgLower.includes("جلطة") || msgLower.includes("شلل")) {
      poliklinik = "Acil Servis / Kardiyoloji";
    } 
    
    // 3. طب الأسنان
    else if (msgLower.includes("diş") || msgLower.includes("çürük") || msgLower.includes("dolgu") || msgLower.includes("kanal") ||
             msgLower.includes("tooth") || msgLower.includes("teeth") || msgLower.includes("dental") || msgLower.includes("cavity") || msgLower.includes("gum") ||
             msgLower.includes("سن") || msgLower.includes("أسنان") || msgLower.includes("اسنان") || msgLower.includes("تسوس") || msgLower.includes("عصب") || msgLower.includes("لثة")) {
      poliklinik = "Diş Hekimliği";
    } 
    
    // 4. العيون
    else if (msgLower.includes("göz") || msgLower.includes("bulanık") || msgLower.includes("görm") || msgLower.includes("kaşıntı") ||
             msgLower.includes("eye") || msgLower.includes("vision") || msgLower.includes("blur") || msgLower.includes("sight") ||
             msgLower.includes("عين") || msgLower.includes("نظر") || msgLower.includes("رؤية") || msgLower.includes("ضباب")) {
      poliklinik = "Göz Hastalıkları";
    } 
    
    // 5. العظام 
    else if (msgLower.includes("kemik") || msgLower.includes("kırık") || msgLower.includes("diz") || msgLower.includes("ayak") || msgLower.includes("ayağ") || msgLower.includes("düştü") || msgLower.includes("bel") || msgLower.includes("kol") || msgLower.includes("çarp") || msgLower.includes("burkul") ||
             msgLower.includes("bone") || msgLower.includes("break") || msgLower.includes("broken") || msgLower.includes("knee") || msgLower.includes("foot") || msgLower.includes("feet") || msgLower.includes("fall") || msgLower.includes("back") || msgLower.includes("arm") || msgLower.includes("sprain") ||
             msgLower.includes("عظم") || msgLower.includes("كسر") || msgLower.includes("ركبة") || msgLower.includes("قدم") || msgLower.includes("رجل") || msgLower.includes("وقع") || msgLower.includes("طاح") || msgLower.includes("سقط") || msgLower.includes("ظهر") || msgLower.includes("ذراع") || msgLower.includes("التواء")) {
      poliklinik = "Ortopedi ve Travmatoloji";
    }
    
    // 6. الأطفال
    else if (msgLower.includes("çocuk") || msgLower.includes("bebek") || msgLower.includes("oğlum") || msgLower.includes("kızım") ||
             msgLower.includes("child") || msgLower.includes("baby") || msgLower.includes("kid") || msgLower.includes("son") || msgLower.includes("daughter") ||
             msgLower.includes("طفل") || msgLower.includes("رضيع") || msgLower.includes("ابني") || msgLower.includes("بنتي") || msgLower.includes("ولد")) {
      poliklinik = "Çocuk Sağlığı ve Hastalıkları";
    }
    
    // 7. الجلدية
    else if (msgLower.includes("cilt") || msgLower.includes("leke") || msgLower.includes("sivilce") || msgLower.includes("saç dökülme") ||
             msgLower.includes("skin") || msgLower.includes("acne") || msgLower.includes("pimple") || msgLower.includes("hair loss") || msgLower.includes("rash") ||
             msgLower.includes("جلد") || msgLower.includes("بقع") || msgLower.includes("حب شباب") || msgLower.includes("تساقط") || msgLower.includes("شعر") || msgLower.includes("طفح")) {
      poliklinik = "Dermatoloji (Cildiye)";
    }

    // 8. الأنف والأذن والحنجرة
    else if (msgLower.includes("kulak") || msgLower.includes("burun") || msgLower.includes("bademcik") || msgLower.includes("sinüzit") || msgLower.includes("işitme") || msgLower.includes("boğaz") ||
             msgLower.includes("ear") || msgLower.includes("nose") || msgLower.includes("throat") || msgLower.includes("tonsil") || msgLower.includes("sinus") || msgLower.includes("hearing") ||
             msgLower.includes("أذن") || msgLower.includes("اذن") || msgLower.includes("أنف") || msgLower.includes("انف") || msgLower.includes("حنجرة") || msgLower.includes("لوزت") || msgLower.includes("جيوب") || msgLower.includes("سمع") || msgLower.includes("حلق")) {
      poliklinik = "Kulak Burun Boğaz Hastalıkları - KBB";
    }

    // 9. النسائية والتوليد
    else if (msgLower.includes("hamile") || msgLower.includes("gebe") || msgLower.includes("adet") || msgLower.includes("rahim") || msgLower.includes("kadın") ||
             msgLower.includes("pregnant") || msgLower.includes("period") || msgLower.includes("menstruation") || msgLower.includes("uterus") || msgLower.includes("woman") ||
             msgLower.includes("حامل") || msgLower.includes("حمل") || msgLower.includes("دورة") || msgLower.includes("طمث") || msgLower.includes("رحم") || msgLower.includes("نساء")) {
      poliklinik = "Kadın Hastalıkları ve Doğum";
    }

    // 10. المسالك البولية
    else if (msgLower.includes("idrar") || msgLower.includes("böbrek") || msgLower.includes("prostat") || msgLower.includes("testis") ||
             msgLower.includes("urine") || msgLower.includes("pee") || msgLower.includes("kidney") || msgLower.includes("prostate") || msgLower.includes("testicle") ||
             msgLower.includes("بول") || msgLower.includes("تبول") || msgLower.includes("كلى") || msgLower.includes("كلية") || msgLower.includes("بروستات") || msgLower.includes("خصية")) {
      poliklinik = "Üroloji";
    }

    // 11. العصبية (أعراض الرأس والأعصاب غير الطارئة)
    else if (msgLower.includes("baş ağrısı") || msgLower.includes("migren") || msgLower.includes("unutkanlık") || msgLower.includes("baş dönmesi") || msgLower.includes("titreme") ||
             msgLower.includes("headache") || msgLower.includes("migraine") || msgLower.includes("memory") || msgLower.includes("dizzy") || msgLower.includes("dizziness") || msgLower.includes("tremor") ||
             msgLower.includes("صداع") || msgLower.includes("وجع رأس") || msgLower.includes("راس") || msgLower.includes("شقيقة") || msgLower.includes("نسيان") || msgLower.includes("دوخة") || msgLower.includes("رجفة") || msgLower.includes("رعشة")) {
      poliklinik = "Nöroloji (Beyin ve Sinir Hastalıkları)";
    }

    // 12. الطب النفسي
    else if (msgLower.includes("stres") || msgLower.includes("depresyon") || msgLower.includes("uykusuz") || msgLower.includes("psikoloji") || msgLower.includes("kaygı") || msgLower.includes("üzgün") ||
             msgLower.includes("stress") || msgLower.includes("depression") || msgLower.includes("sleep") || msgLower.includes("insomnia") || msgLower.includes("anxiety") || msgLower.includes("sad") ||
             msgLower.includes("قلق") || msgLower.includes("توتر") || msgLower.includes("اكتئاب") || msgLower.includes("أرق") || msgLower.includes("ارق") || msgLower.includes("نوم") || msgLower.includes("نفسية") || msgLower.includes("حزين")) {
      poliklinik = "Psikiyatri";
    }

    // 13. الصدرية
    else if (msgLower.includes("öksür") || msgLower.includes("balgam") || msgLower.includes("astım") || msgLower.includes("hırıltı") ||
             msgLower.includes("cough") || msgLower.includes("phlegm") || msgLower.includes("asthma") || msgLower.includes("wheez") ||
             msgLower.includes("سعال") || msgLower.includes("كحة") || msgLower.includes("بلغم") || msgLower.includes("ربو") || msgLower.includes("تصفير")) {
      poliklinik = "Göğüs Hastalıkları";
    }

    // 14. الداخلية (الأعراض العامة: معدة، أمعاء، حرارة)
    else if (msgLower.includes("mide") || msgLower.includes("ishal") || msgLower.includes("kabız") || msgLower.includes("kusma") || msgLower.includes("karın") || msgLower.includes("ateş") ||
             msgLower.includes("stomach") || msgLower.includes("diarrhea") || msgLower.includes("constipat") || msgLower.includes("vomit") || msgLower.includes("belly") || msgLower.includes("fever") || msgLower.includes("temp") ||
             msgLower.includes("معدة") || msgLower.includes("بطن") || msgLower.includes("إسهال") || msgLower.includes("اسهال") || msgLower.includes("إمساك") || msgLower.includes("امساك") || msgLower.includes("قيء") || msgLower.includes("استفراغ") || msgLower.includes("حرارة") || msgLower.includes("حمى") || msgLower.includes("مغص")) {
      poliklinik = "Dahiliye - İç Hastalıkları";
    }

    // 🌟 التعديل 2: فلتر الطوارئ الشامل (Global Urgency Check)
    // حتى لو تم تحديد قسم مثل الداخلية أو العظام، إذا كانت هناك كلمات تدل على خطر، سيصبح الموعد Yüksek
    const acilKelimeler = ["kanama", "kan kus", "bayıl", "bilinç", "dayanılmaz", "çok şiddetli", "22/", "500", "kriz", "uyuşu", "نزيف", "إغماء", "غيبوبة", "لا أحتمل", "خطير", "bleeding", "faint", "severe", "unbearable"];
    
    if (acilKelimeler.some(word => msgLower.includes(word)) || poliklinik === "Acil Servis / Kardiyoloji") {
      aciliyet = "Yüksek";
      tahlilNotu = "🚨 DİKKAT: Şikayetleriniz aciliyet gerektirebilir. \n🚨 تنبيه: تبدو الأعراض خطيرة وعاجلة. \n🚨 WARNING: Your symptoms seem urgent.";
    }

    // إذا تم العثور على تخصص يدوياً، نرد فوراً
    if (poliklinik !== "") {
      return NextResponse.json({ 
        reply: `Anladığım kadarıyla şikayetiniz için **${poliklinik}** bölümü uygun görünüyor. \n\n يبدو أن قسم **${poliklinik}** هو الأنسب لحالتك بناءً على شكواك. \n\n Based on your symptoms, the **${poliklinik}** department seems appropriate.\n\n${tahlilNotu} \n\n [POLIKLINIK: ${poliklinik}] [ACILIYET: ${aciliyet}]` 
      }, { status: 200 });
    }

    // --- المرحلة 2: استشارة الذكاء الاصطناعي (Gemini) للحالات غير المدرجة أعلاه ---
    try {
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" }); 
      
      // 🌟 التعديل 3: تحديث أمر الذكاء الاصطناعي ليكون حازماً في تحديد الحالات الطارئة
      const prompt = `
        Sen profesyonel bir "Akıllı Hastane Triage AI" asistanısın. 
        GÖREVİN: Hastanın şikayetini analiz edip EN UYGUN polikliniği seçmek.
        
        ÖNEMLİ KURALLAR:
        - Yanıtın nazik ve kısa olsun.
        - Hastanın yazdığı dile göre (Türkçe, Arapça veya İngilizce) yanıt ver.
        - Asla ilaç ismi verme veya teşhis koyma.
        - Yanıtın sonunda mutlaka şu formatı ekle: [POLIKLINIK: BölümAdı] [ACILIYET: Seviye]
        - 🚨 ÇOK ÖNEMLİ DİKKAT: Eğer hastada hayati tehlike, dayanılmaz şiddetli ağrı, kanama, aşırı yüksek tansiyon (örn: 22/12) veya aşırı yüksek şeker (örn: 500) gibi belirtiler varsa KESİNLİKLE [ACILIYET: Yüksek] yaz. Aksi halde [ACILIYET: Normal] yaz.
        
        Hasta Mesajı: "${message}"`;

      const result = await model.generateContent(prompt);
      const aiResponse = result.response.text();

      return NextResponse.json({ reply: aiResponse }, { status: 200 });

    } catch (apiError) {
      return NextResponse.json({ 
        reply: `Şikayetiniz için genel bir kontrol amacıyla Dahiliye bölümü uygun görünmektedir. \n [POLIKLINIK: Dahiliye - İç Hastalıkları] [ACILIYET: Normal]` 
      }, { status: 200 });
    }

  } catch (error) {
    console.error("Server Error:", error);
    return NextResponse.json({ message: "Sunucu hatası oluştu." }, { status: 500 });
  }
}