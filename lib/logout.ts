'use client';

export async function logoutSession() {
  const response = await fetch('/api/auth/logout', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}',
  });
  if (!response.ok) throw new Error('Çıkış yapılamadı. Lütfen tekrar deneyiniz.');
  localStorage.removeItem('user');
  localStorage.removeItem('yakinHastaneler');
  localStorage.removeItem('userLocation');
}
