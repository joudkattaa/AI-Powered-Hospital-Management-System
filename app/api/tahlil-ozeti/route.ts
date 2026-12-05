import { secureRoute } from '@/lib/security/api';
import { NextResponse } from 'next/server';
import { generateMedicalText, aiFailure } from '@/lib/ai/gemini';
import type { Part } from '@google/genai';
import { validatePdf } from '@/lib/ai/pdf';
import { text as validateText } from '@/lib/validation';

export const dynamic = 'force-dynamic';
export const maxDuration = 90;

async function handlePOST(request: Request) {
  try {
    const formData = await request.formData();
    const text = validateText(formData.get('text'), 20000);
    const uploaded = formData.get('file');
    const file = uploaded && typeof uploaded !== 'string' ? uploaded : null;
    const parts: Part[] = [{ text: 'Hasta Notu: ' + (text || 'Ek not yok.') }];
    if (file) {
      const bytes = await validatePdf(file);
      parts.push({ inlineData: { mimeType: 'application/pdf', data: bytes.toString('base64') } });
    }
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
    return NextResponse.json({ summary: await generateMedicalText(parts) });
  } catch (error: unknown) { return aiFailure(error); }
}
export const POST = secureRoute('/api/tahlil-ozeti', 'POST', handlePOST);
