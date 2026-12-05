import { NextResponse } from 'next/server';
import { secureRoute } from '@/lib/security/api';
import { logout } from '@/lib/security/session';

export const POST = secureRoute('/api/auth/logout', 'POST', async () => {
  await logout();
  return NextResponse.json({ message: 'Çıkış yapıldı.' });
});
