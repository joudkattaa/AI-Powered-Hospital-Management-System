import { demoMode } from '@/lib/demo/policy';

export function PublicDemoNotice() {
  if (!demoMode()) return null;
  return <aside role="note" className="mx-6 mt-4 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-foreground">
    <strong>Demo önizlemesi:</strong> Yalnızca sentetik veriler gösterilir. Hesap ve kayıt değişiklikleri kapalıdır.
    {' '}Yapay zekâ üretimi herkese açık demoda kullanılamıyor; AI arayüzünü inceleyebilirsiniz.
    {' '}E-posta ve otomatik hatırlatıcılar gönderilmez.
  </aside>;
}
