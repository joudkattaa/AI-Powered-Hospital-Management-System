-- PREPARED ONLY. Review against the schema-only export; never execute on the local patient database.
-- Existing IDs/date/time/status types are deliberately not recreated or altered.
BEGIN;
CREATE UNIQUE INDEX IF NOT EXISTS doctor_availability_slot_unique
  ON doctor_availabilities (doctor_id, available_date, available_time);
CREATE UNIQUE INDEX IF NOT EXISTS appointment_occupied_slot_unique
  ON appointments (doctor_id, appointment_date, appointment_time)
  WHERE status <> 'İptal Edildi';
-- New application field. Existing field type, if present, must be verified first.
ALTER TABLE patients ADD COLUMN IF NOT EXISTS blood_type TEXT;
-- Snapshot existing column types without guessing appointment/patient/notification ID types.
CREATE TABLE appointment_reminder_receipts AS
  SELECT id AS appointment_id, patient_id, appointment_date FROM appointments WITH NO DATA;
ALTER TABLE appointment_reminder_receipts ALTER COLUMN appointment_id SET NOT NULL;
ALTER TABLE appointment_reminder_receipts ADD PRIMARY KEY (appointment_id);
ALTER TABLE appointment_reminder_receipts ADD FOREIGN KEY (appointment_id) REFERENCES appointments(id);
CREATE INDEX appointments_patient_date ON appointments (patient_id, appointment_date);
CREATE INDEX appointments_doctor_date ON appointments (doctor_id, appointment_date);
CREATE INDEX notifications_patient_created ON notifications (patient_id, created_at);
COMMIT;
-- Duplicate slots must be reviewed in the synthetic database before this migration.
-- No automatic deletions or data repair are performed here.
