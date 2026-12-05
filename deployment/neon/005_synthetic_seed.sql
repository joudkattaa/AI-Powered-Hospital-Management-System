-- SYNTHETIC DATA ONLY. Executed inside a transaction by import.mjs after explicit approval.
-- Password hashes arrive via transaction-local parameters; no passwords are committed here.
DO $seed_guard$ BEGIN
  IF EXISTS (SELECT FROM public.patients) OR EXISTS (SELECT FROM public.doctors)
     OR EXISTS (SELECT FROM public.appointments) THEN
    RAISE EXCEPTION 'Seed requires an empty synthetic application database';
  END IF;
  IF current_setting('hospital.seed_patient_hash', true) IS NULL
     OR current_setting('hospital.seed_doctor_hash', true) IS NULL THEN
    RAISE EXCEPTION 'Prepared private seed credentials required';
  END IF;
END $seed_guard$;

INSERT INTO public.cities (name) VALUES ('İSTANBUL'), ('ANKARA'), ('İZMİR');
INSERT INTO public.hospitals (name, city, address, latitude, longitude) VALUES
  ('DEMO HASTANESİ', 'İSTANBUL', 'Sentetik gösterim adresi', 41.015137, 28.979530),
  ('SENTETİK ANKARA HASTANESİ', 'ANKARA', 'Yalnızca sentetik gösterim adresi', 39.933365, 32.859742);

INSERT INTO public.patients (name, tc_no, email, phone, birth_date, city, blood_type, password) VALUES
  ('Demo Hasta', '00000000000', 'patient@example.invalid', '00000000000', '2000-01-01', 'İSTANBUL', '---', current_setting('hospital.seed_patient_hash')),
  ('Demo Hasta 2', '00000000002', 'patient2@example.invalid', '00000000002', '1990-01-01', 'ANKARA', '---', current_setting('hospital.seed_patient_extra_hash'));

INSERT INTO public.doctors (name, tc_no, email, password, brans, city, hospital, hospital_id, status)
SELECT 'Demo Doktor', '00000000001', 'doctor@example.invalid', current_setting('hospital.seed_doctor_hash'),
  'Dahiliye', h.city, h.name, h.id, 'ACTIVE' FROM public.hospitals h WHERE h.name='DEMO HASTANESİ';
INSERT INTO public.doctors (name, tc_no, email, password, brans, city, hospital, hospital_id, status)
SELECT 'Demo Doktor 2', '00000000003', 'doctor2@example.invalid', current_setting('hospital.seed_doctor_extra_hash'),
  'Kardiyoloji', h.city, h.name, h.id, 'ACTIVE' FROM public.hospitals h WHERE h.name='SENTETİK ANKARA HASTANESİ';

INSERT INTO public.doctor_availabilities (doctor_id, available_date, available_time, is_booked)
SELECT d.id, (CURRENT_TIMESTAMP AT TIME ZONE 'Europe/Istanbul')::date + day,
  slot, false FROM public.doctors d CROSS JOIN generate_series(1,7) day
  CROSS JOIN (VALUES ('09:00'),('09:30'),('10:00'),('10:30'),('11:00'),('13:00')) slots(slot);

INSERT INTO public.appointments (patient_id, doctor_id, appointment_date, appointment_time, status, notes, ai_ozet, urgency)
SELECT p.id, d.id, (CURRENT_TIMESTAMP AT TIME ZONE 'Europe/Istanbul')::date + 1, '10:00', 'Bekliyor',
  'Sentetik demo: Hafif baş ağrısı. Gerçek bir hastaya ait değildir.',
  'Synthetic demo: Mild headache. This is not a real patient.', 'Normal'
FROM public.patients p CROSS JOIN public.doctors d WHERE p.tc_no='00000000000' AND d.tc_no='00000000001';
UPDATE public.doctor_availabilities v SET is_booked=true FROM public.appointments a
WHERE v.doctor_id=a.doctor_id AND v.available_date=a.appointment_date AND v.available_time=a.appointment_time;

INSERT INTO public.appointments (patient_id, doctor_id, appointment_date, appointment_time, status, notes, doktor_notu, urgency)
SELECT p.id, d.id, (CURRENT_TIMESTAMP AT TIME ZONE 'Europe/Istanbul')::date - 1, examples.slot, examples.status,
  'Sentetik demo: Hafif baş ağrısı. Gerçek bir hastaya ait değildir.',
  CASE WHEN examples.status='Tamamlandı' THEN 'Sentetik demo muayenesi tamamlandı. Gerçek bir hastaya ait değildir.' END, 'Normal'
FROM public.patients p CROSS JOIN public.doctors d
CROSS JOIN (VALUES ('09:00','Tamamlandı'),('10:00','İptal Edildi'),('11:00','Bekliyor')) examples(slot,status)
WHERE p.tc_no='00000000000' AND d.tc_no='00000000001';
INSERT INTO public.doctor_availabilities (doctor_id, available_date, available_time, is_booked)
SELECT doctor_id, appointment_date, appointment_time, status <> 'İptal Edildi'
FROM public.appointments WHERE appointment_date < (CURRENT_TIMESTAMP AT TIME ZONE 'Europe/Istanbul')::date;

INSERT INTO public.notifications (patient_id, title, message)
SELECT id, 'Sentetik demo bildirimi', 'Bu bildirim yalnızca sentetik gösterim verisidir.' FROM public.patients;
INSERT INTO public.doctor_notifications (doctor_id, title, message, link)
SELECT doctor_id, '📅 Yeni Randevu Alındı',
  'Hasta Demo Hasta, ' || appointment_date || ' tarihinde saat ' || appointment_time || ' için randevu oluşturdu.',
  '/doktor/aktif-randevular?randevu_id=' || id
FROM public.appointments WHERE status='Bekliyor' AND appointment_date > (CURRENT_TIMESTAMP AT TIME ZONE 'Europe/Istanbul')::date;
