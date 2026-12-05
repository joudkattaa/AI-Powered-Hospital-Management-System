import { NextResponse } from 'next/server';
import { secureRoute } from '@/lib/security/api';
import { requirePrincipal } from '@/lib/security/session';

export const GET = secureRoute('/api/auth/session', 'GET', async () => {
  const user = await requirePrincipal();
  return NextResponse.json({ user: { id: user.id, name: user.name, role: user.role } });
});
