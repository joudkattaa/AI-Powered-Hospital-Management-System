import 'server-only';
import pool from '@/lib/db';
import { SecurityError } from '@/lib/security/config';
import type { Principal } from '@/lib/security/session';
import { identifier, dateOnly, timeOnly, text } from '@/lib/validation';
import { appointmentInstant } from './time';

export async function book(body: Record<string, unknown>, user: Principal) {
  const doctor = identifier(body.doctor_id);
  const date = dateOnly(body.tarih), time = timeOnly(body.saat);
  if (appointmentInstant(date, time).getTime() <= Date.now()) throw new SecurityError(400, 'Geçmiş bir saate randevu alınamaz.');
  const notes = text(body.notes, 20_000), summary = text(body.ai_ozet, 30_000);
  const urgency = body.urgency === 'Yüksek' ? 'Yüksek' : body.urgency === 'Normal' ? 'Normal' : null;
  if (!urgency) throw new SecurityError(400, 'Geçerli bir aciliyet değerlendirmesi gerekli.');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const doctorResult = await client.query("SELECT id FROM doctors WHERE id = $1 AND status = 'ACTIVE' FOR SHARE", [doctor]);
    if (!doctorResult.rows.length) throw new SecurityError(404);
    // One atomic claim serializes contenders on the slot row; only one can win.
    const slot = await client.query(`UPDATE doctor_availabilities SET is_booked = true
      WHERE doctor_id = $1 AND available_date = $2 AND available_time = $3 AND is_booked = false RETURNING doctor_id`, [doctor, date, time]);
    if (slot.rows.length !== 1) throw new SecurityError(409, 'Bu saat artık müsait değil.');
    const result = await client.query(`INSERT INTO appointments
      (patient_id, doctor_id, appointment_date, appointment_time, notes, ai_ozet, status, urgency)
      VALUES ($1, $2, $3, $4, $5, $6, 'Bekliyor', $7) RETURNING id`, [user.id, doctor, date, time, notes || null, summary || null, urgency]);
    const appointmentId = result.rows[0].id;
    await client.query(`INSERT INTO doctor_notifications (doctor_id, title, message, link) VALUES ($1, $2, $3, $4)`,
      [doctor, '📅 Yeni Randevu Alındı', `Hasta ${user.name}, ${date} tarihinde saat ${time.slice(0, 5)} için randevu oluşturdu.`, `/doktor/aktif-randevular?randevu_id=${appointmentId}`]);
    await client.query('COMMIT');
    return appointmentId;
  } catch (error) {
    await client.query('ROLLBACK');
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505') throw new SecurityError(409, 'Bu saat artık müsait değil.');
    throw error;
  } finally { client.release(); }
}

export async function cancel(appointmentId: unknown, user: Principal) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(`SELECT doctor_id, status,
      TO_CHAR(appointment_date, 'YYYY-MM-DD') AS tarih, appointment_time AS saat
      FROM appointments WHERE id = $1 AND patient_id = $2 FOR UPDATE`, [identifier(appointmentId), user.id]);
    const appointment = rows[0];
    if (!appointment) throw new SecurityError(404);
    if (appointment.status === 'İptal Edildi') { await client.query('COMMIT'); return; }
    if (appointment.status !== 'Bekliyor' || appointmentInstant(appointment.tarih, appointment.saat).getTime() <= Date.now()) throw new SecurityError(409, 'Bu randevu iptal edilemez.');
    // Retain the record for patient and doctor history instead of deleting it.
    await client.query("UPDATE appointments SET status = 'İptal Edildi' WHERE id = $1 AND patient_id = $2", [appointmentId, user.id]);
    const slot = await client.query(`UPDATE doctor_availabilities SET is_booked = false
      WHERE doctor_id = $1 AND available_date = $2 AND available_time = $3 RETURNING doctor_id`, [appointment.doctor_id, appointment.tarih, appointment.saat]);
    if (slot.rows.length !== 1) throw new SecurityError(409, 'Randevu saati doğrulanamadı.');
    await client.query(`INSERT INTO doctor_notifications (doctor_id, title, message) VALUES ($1, $2, $3)`,
      [appointment.doctor_id, '❌ Randevu İptali', `${user.name} Hastamız , ${appointment.tarih} tarihindeki saat ${appointment.saat} randevusunu iptal etti. Bu saat dilimi tekrar randevuya açılmıştır.`]);
    await client.query('COMMIT');
  } catch (error) { await client.query('ROLLBACK'); throw error; }
  finally { client.release(); }
}

export async function updateAppointment(body: Record<string, unknown>, user: Principal) {
  const id = identifier(body.id), suppliedNote = body.not === undefined ? null : text(body.not, 30_000);
  const status = text(body.durum, 30, true);
  if (!['Bekliyor', 'İçeride', 'Tamamlandı'].includes(status)) throw new SecurityError(400, 'Geçersiz randevu durumu.');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(`SELECT patient_id, status, doktor_notu,
      TO_CHAR(appointment_date, 'YYYY-MM-DD') AS tarih, appointment_time AS saat
      FROM appointments WHERE id = $1 AND doctor_id = $2 FOR UPDATE`, [id, user.id]);
    const previous = rows[0];
    if (!previous) throw new SecurityError(404);
    const note = suppliedNote ?? previous.doktor_notu ?? '';
    if (previous.status === 'İptal Edildi' || (previous.status === 'Tamamlandı' && status !== 'Tamamlandı')) throw new SecurityError(409, 'Bu randevu durumu değiştirilemez.');
    if (previous.status === 'Bekliyor' && appointmentInstant(previous.tarih, previous.saat).getTime() + 30 * 60_000 < Date.now()) throw new SecurityError(409, 'Randevu süresi geçti.');
    await client.query('UPDATE appointments SET status=$1, doktor_notu=$2 WHERE id=$3 AND doctor_id=$4', [status, note || null, id, user.id]);
    if (status === 'Tamamlandı' && previous.status !== status) await client.query(`INSERT INTO notifications (patient_id, title, message) VALUES ($1, $2, $3)`,
      [previous.patient_id, 'Randevunuz Tamamlandı ✅', "Randevunuz başarıyla tamamlandı. Geçmiş olsun dileklerimizle! ŞifaRandevu'yu tercih ettiğiniz için teşekkür ederiz."]);
    if (note && note !== previous.doktor_notu) await client.query(`INSERT INTO notifications (patient_id, title, message) VALUES ($1, $2, $3)`,
      [previous.patient_id, 'Doktordan Yeni Not 📝', 'Doktorunuz randevunuz için yeni bir tıbbi not/reçete ekledi. Profilinizden inceleyebilirsiniz.']);
    await client.query('COMMIT');
  } catch (error) { await client.query('ROLLBACK'); throw error; }
  finally { client.release(); }
}
