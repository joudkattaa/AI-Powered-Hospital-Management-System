import { secureRoute } from '@/lib/security/api';
import { NextResponse } from 'next/server';
import { generateMedicalText, aiFailure } from '@/lib/ai/gemini';
import { text } from '@/lib/validation';

export const dynamic = 'force-dynamic';
export const maxDuration = 90;

async function handlePOST(request: Request) {
  try {
    const body = await request.json();
    const metin = text(body.metin, 20000, true);
    const languages: Record<string, string> = { tr: 'T\u00fcrk\u00e7e', en: 'English', ar: 'Arabic' };
    const hedefDil = languages[text(body.dil, 2)] || languages.tr;
    const prompt = `
      Sen sadece bir tıbbi çeviri motorusun. Aşağıdaki metni SADECE ve SADECE ${hedefDil} diline çevir.
      Hiçbir açıklama, giriş cümlesi, tıbbi tavsiye, teşhis veya yorum ekleme.
      Sadece çevrilmiş metni ver. Nokta.
      
      Metin: "${metin}"
    `;
    return NextResponse.json({ ceviri: await generateMedicalText(prompt) });
  } catch (error: unknown) { return aiFailure(error); }
}
export const POST = secureRoute('/api/ai-ceviri', 'POST', handlePOST);
