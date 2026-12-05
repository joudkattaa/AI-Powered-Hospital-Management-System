import { NextResponse } from 'next/server';
import { secureRoute } from '@/lib/security/api';
import { requirePrincipal } from '@/lib/security/session';
import { cancel } from '@/lib/appointments/service';

export const DELETE = secureRoute('/api/randevu-iptal', 'DELETE', async request => {
  const body = await request.json();
  await cancel(body.appointment_id, await requirePrincipal(['PATIENT']));
  return NextResponse.json({ message: 'Randevu iptal edildi ve saat bo\u015fa \u00e7\u0131kt\u0131.' }, { status: 200 });
});
