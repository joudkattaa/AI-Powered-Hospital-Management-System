export const TIME_ZONE = 'Europe/Istanbul';
export function todayInIstanbul(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}
export function appointmentInstant(date: string, time: string) {
  return new Date(`${date.slice(0, 10)}T${time.slice(0, 8).padEnd(8, ':00')}+03:00`);
}
export function appointmentStatus(status: string, date: string, time: string, now = new Date()) {
  return status === 'Bekliyor' && appointmentInstant(date, time).getTime() + 30 * 60_000 < now.getTime() ? 'Kaçırıldı' : status;
}
// Explicit zone and full timestamp comparison avoid UTC defaults and midnight wrap.
export const statusSql = `CASE WHEN a.status = 'Bekliyor'
  AND (a.appointment_date::date + a.appointment_time::time + INTERVAL '30 minutes')
      < (CURRENT_TIMESTAMP AT TIME ZONE 'Europe/Istanbul')
  THEN 'Kaçırıldı' ELSE a.status END`;
