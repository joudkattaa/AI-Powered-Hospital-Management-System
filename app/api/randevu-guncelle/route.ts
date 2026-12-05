import { secureRoute } from '@/lib/security/api';
import { NextResponse } from 'next/server';
import { requirePrincipal } from '@/lib/security/session';
import { updateAppointment } from '@/lib/appointments/service';

export const PUT = secureRoute('/api/randevu-guncelle', 'PUT', async request => {
  await updateAppointment(await request.json(), await requirePrincipal(['DOCTOR']));
  return NextResponse.json({ message: 'Randevu ba\u015far\u0131yla g\u00fcncellendi.' });
});
