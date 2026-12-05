import { secureRoute } from '@/lib/security/api';
import { NextResponse } from 'next/server';
import { generateMedicalText, aiFailure } from '@/lib/ai/gemini';
import { text } from '@/lib/validation';

export const dynamic = 'force-dynamic';
export const maxDuration = 90;

async function handlePOST(request: Request) {
  try {
    const body = await request.json();
    const notlar = text(body.notlar, 20000, true);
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
    return NextResponse.json({ rapor: await generateMedicalText(prompt) });
  } catch (error: unknown) { return aiFailure(error); }
}
export const POST = secureRoute('/api/ai-rapor', 'POST', handlePOST);
