import { SecurityError } from './security/config';

export function text(value: unknown, max: number, required = false) {
  if (value === undefined || value === null) value = '';
  if (typeof value !== 'string' || value.length > max || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value)) throw new SecurityError(400, 'Geçersiz metin.');
  if (required && !value.trim()) throw new SecurityError(400, 'Gerekli alanları doldurunuz.');
  return value.trim();
}
export function identifier(value: unknown) {
  const id = String(value ?? '');
  if (!/^[1-9]\d{0,15}$/.test(id)) throw new SecurityError(400, 'Geçersiz kimlik.');
  return id;
}
export function dateOnly(value: unknown) {
  const date = text(value, 10, true);
  const parsed = new Date(date + 'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) throw new SecurityError(400, 'Geçersiz tarih.');
  return date;
}
export function timeOnly(value: unknown) {
  const time = text(value, 8, true);
  // The verified schema stores minute-precision slots in varchar(5).
  if (!/^([01]\d|2[0-3]):[0-5]\d(?::00)?$/.test(time)) throw new SecurityError(400, 'Geçersiz saat.');
  return time.slice(0, 5);
}
