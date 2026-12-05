-- PREPARED ONLY: run as hospital_db_owner AFTER 000, 001, 002, 003, 004 and seed.
-- Not part of the automatic import plan yet. No ownership or administrative rights.
BEGIN;
DO $$ BEGIN
  IF current_database() <> 'hospital_db' OR current_user <> 'hospital_db_owner' THEN
    RAISE EXCEPTION 'Wrong migration database or owner';
  END IF;
  IF current_setting('neon.project_id', true) IS DISTINCT FROM 'mute-glitter-75249598' THEN
    RAISE EXCEPTION 'Wrong Neon project';
  END IF;
  IF current_setting('neon.branch_id', true) IS DISTINCT FROM 'br-round-cloud-bhzdddak' THEN
    RAISE EXCEPTION 'Wrong Neon branch';
  END IF;
END $$;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM hospital_app_runtime;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM hospital_app_runtime;
GRANT CONNECT ON DATABASE hospital_db TO hospital_app_runtime;
GRANT USAGE ON SCHEMA public TO hospital_app_runtime;
GRANT SELECT ON public.cities TO hospital_app_runtime;
GRANT SELECT, INSERT ON public.hospitals TO hospital_app_runtime;
GRANT SELECT, INSERT, UPDATE ON public.patients, public.doctors,
  public.appointments, public.doctor_availabilities,
  public.notifications, public.doctor_notifications, public.demo_approved_texts
  TO hospital_app_runtime;
GRANT SELECT, INSERT ON public.appointment_reminder_receipts TO hospital_app_runtime;
GRANT SELECT, INSERT, DELETE ON public.security_sessions TO hospital_app_runtime;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.security_rate_limits TO hospital_app_runtime;
GRANT USAGE ON SEQUENCE public.patients_id_seq, public.doctors_id_seq,
  public.hospitals_id_seq, public.appointments_id_seq, public.doctor_availabilities_id_seq,
  public.notifications_id_seq, public.doctor_notifications_id_seq TO hospital_app_runtime;
-- Deliberately no blanket default grants: future tables require an explicit review.
-- No TRUNCATE, REFERENCES, TRIGGER, schema CREATE, ownership, or grant options.
COMMIT;
