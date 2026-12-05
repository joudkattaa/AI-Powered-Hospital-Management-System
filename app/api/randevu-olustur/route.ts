import { NextResponse } from 'next/server';
import { secureRoute } from '@/lib/security/api';
import { requirePrincipal } from '@/lib/security/session';
import { book } from '@/lib/appointments/service';

export const POST = secureRoute('/api/randevu-olustur', 'POST', async request => {
  await book(await request.json(), await requirePrincipal(['PATIENT']));
  return NextResponse.json({ message: 'Randevu ba\u015far\u0131yla olu\u015fturuldu!' }, { status: 201 });
});
