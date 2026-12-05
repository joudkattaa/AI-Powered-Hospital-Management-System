import 'server-only';
import pool from '@/lib/db';

export async function sendReminders() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // Claim receipts and create notifications in one statement/transaction.
    // A unique receipt makes concurrent scheduler invocations idempotent.
    const result = await client.query(`WITH upcoming AS (
      SELECT a.id, a.patient_id, a.appointment_date, a.appointment_time, d.name, d.hospital
      FROM appointments a JOIN doctors d ON d.id = a.doctor_id
      WHERE a.status = 'Bekliyor'
        AND a.appointment_date = (CURRENT_TIMESTAMP AT TIME ZONE 'Europe/Istanbul')::date + 1
    ), claimed AS (
      INSERT INTO appointment_reminder_receipts (appointment_id, patient_id, appointment_date)
      SELECT id, patient_id, appointment_date FROM upcoming
      ON CONFLICT (appointment_id) DO NOTHING RETURNING appointment_id
    ) INSERT INTO notifications (patient_id, title, message, is_read, created_at)
      SELECT u.patient_id, '🔔 Randevu Hatırlatması',
        'Yarın saat ' || u.appointment_time || ' tarihinde ' || COALESCE(u.hospital, '') ||
        ' hastanesinde Dr. ' || u.name || ' ile randevunuz yaklaşmaktadır. Lütfen 15 dakika erken geliniz.', false, NOW()
      FROM upcoming u JOIN claimed c ON c.appointment_id = u.id RETURNING id`);
    await client.query('DELETE FROM security_sessions WHERE expires_at < NOW()');
    await client.query('DELETE FROM security_rate_limits WHERE expires_at < NOW()');
    await client.query('COMMIT');
    return result.rows.length;
  } catch (error) { await client.query('ROLLBACK'); throw error; }
  finally { client.release(); }
}
