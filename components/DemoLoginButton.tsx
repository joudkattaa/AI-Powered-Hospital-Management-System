"use client";
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

type Props = { role: 'PATIENT' | 'DOCTOR' | 'ADMIN'; disabled?: boolean; patient?: boolean };
export function DemoLoginButton({ role, disabled, patient }: Props) {
  const router = useRouter();
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/auth/demo-login', { cache: 'no-store', signal: controller.signal })
      .then(async response => { if (response.ok) setEnabled((await response.json()).enabled === true); })
      .catch(() => {});
    return () => controller.abort();
  }, []);
  if (!enabled) return null;
  const enter = async () => {
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/auth/demo-login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Demo girişi tamamlanamadı.');
      if (role === 'ADMIN') localStorage.removeItem('user');
      else localStorage.setItem('user', JSON.stringify(data.user));
      router.push(role === 'ADMIN' ? '/yonetici/yonetici-sayfasi' : role === 'DOCTOR' ? '/doktor' : '/hasta/hasta-sayfasi');
      router.refresh();
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Demo girişi tamamlanamadı.');
      setBusy(false);
    }
  };
  return <div className="w-full space-y-2">
    <Button type="button" variant="outline" disabled={disabled || busy} onClick={enter}
      className={patient ? 'w-full h-12 rounded-xl font-bold border-[#5acad0] text-[#5acad0] hover:bg-[#5acad0]/10' : 'w-full h-12 rounded-xl font-bold border-primary text-primary hover:bg-primary/10'}>
      {busy && <Loader2 aria-hidden="true" className="mr-2 h-4 w-4 animate-spin" />}
      {busy ? 'Demo açılıyor...' : 'Demo Hesabı ile Giriş Yap'}
    </Button>
    <p className="text-xs text-muted-foreground text-center">Sentetik verilerle salt okunur önizleme. Değişiklikler kapalıdır.</p>
    {error && <p role="alert" className="text-sm text-destructive text-center">{error}</p>}
  </div>;
}
