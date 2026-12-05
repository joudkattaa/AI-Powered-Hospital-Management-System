import 'server-only';
import { redirect } from 'next/navigation';
import { requirePrincipal, type Role } from './session';
import { SecurityError } from './config';

export async function protectPage(role: Role) {
  try { await requirePrincipal([role]); }
  catch (error) {
    if (!(error instanceof SecurityError)) throw error;
    redirect(role === 'ADMIN' ? '/yonetici/yonetici-giris' : role === 'DOCTOR' ? '/auth/giris' : '/auth/hasta-giris');
  }
}
