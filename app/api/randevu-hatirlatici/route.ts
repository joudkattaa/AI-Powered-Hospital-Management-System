import { secureRoute } from '@/lib/security/api';
import { NextResponse } from 'next/server';
import { sendReminders } from '@/lib/appointments/reminders';

export const GET = secureRoute('/api/randevu-hatirlatici', 'GET', async () => {
  const count = await sendReminders();
  return NextResponse.json({ message: count + ' hastaya hat\u0131rlatma bildirimi g\u00f6nderildi!' });
});
