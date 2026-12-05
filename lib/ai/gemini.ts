import 'server-only';
import { GoogleGenAI, type Part } from '@google/genai';
import { NextResponse } from 'next/server';
import { SecurityError } from '@/lib/security/config';

export class AIServiceError extends Error {
  constructor(public status: 429 | 503) { super('AI service unavailable'); }
}
function providerStatus(error: unknown) {
  return typeof error === 'object' && error !== null && 'status' in error && typeof error.status === 'number' ? error.status : undefined;
}
export async function generateMedicalText(input: string | Part[]) {
  if (process.env.DEMO_MODE === 'true') throw new AIServiceError(503);
  const key = process.env.GEMINI_API_KEY;
  const models = [process.env.GEMINI_MODEL, ...(process.env.GEMINI_FALLBACK_MODELS || '').split(',')]
    .map(name => name?.trim()).filter((name): name is string => !!name);
  if (!key || !models.length || models.some(name => !/^[a-zA-Z0-9._-]+$/.test(name))) throw new AIServiceError(503);
  const timeout = Number(process.env.GEMINI_TIMEOUT_MS || 20000);
  if (!Number.isInteger(timeout) || timeout < 1000 || timeout > 20000) throw new AIServiceError(503);
  const client = new GoogleGenAI({ apiKey: key });
  const deadline = Date.now() + 60000;
  // At most three attempts in total, including configured fallback models.
  for (let attempt = 0; attempt < 3; attempt++) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) break;
    const model = models[Math.min(attempt, models.length - 1)];
    try {
      const signal = AbortSignal.timeout(Math.min(timeout, remaining));
      const result = await client.models.generateContent({ model, contents: input,
        config: { abortSignal: signal, maxOutputTokens: 4096, httpOptions: { timeout: Math.min(timeout, remaining), retryOptions: { attempts: 1 } } } });
      const output = result.text?.trim() || '';
      if (!output || output.length > 30000) throw new AIServiceError(503);
      return output;
    } catch (error) {
      const status = providerStatus(error);
      if (status === 429) throw new AIServiceError(429);
      // Retry transient/network/timeouts or a retired model, never bad credentials/input.
      if (status && ![404, 408, 500, 502, 503, 504].includes(status)) throw new AIServiceError(503);
      if (attempt === 2) throw new AIServiceError(503);
    }
  }
  throw new AIServiceError(503);
}

export function aiFailure(error: unknown) {
  const status = error instanceof SecurityError ? error.status : error instanceof AIServiceError ? error.status : 503;
  const message = status === 429 ? 'Çok fazla istek. Lütfen daha sonra tekrar deneyiniz.' :
    status === 400 ? 'Geçersiz analiz girdisi.' : 'Analiz tamamlanamadı. Aciliyet değerlendirilemedi. Lütfen tekrar deneyiniz.';
  return NextResponse.json({ error: message, message }, { status, headers: status === 429 ? { 'Retry-After': '60' } : {} });
}
