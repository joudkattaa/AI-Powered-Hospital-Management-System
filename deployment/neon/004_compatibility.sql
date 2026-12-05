-- CLOUD ONLY, PREPARED NOT EXECUTED. Run after 000_base and migrations 001/002/003.
-- Changes below use the actual PostgreSQL 16 export types, not inferred types.
BEGIN;
ALTER TABLE public.patients ALTER COLUMN name TYPE VARCHAR(200), ALTER COLUMN email TYPE VARCHAR(254);
ALTER TABLE public.doctors ALTER COLUMN name TYPE VARCHAR(200), ALTER COLUMN email TYPE VARCHAR(254),
  ALTER COLUMN hospital TYPE VARCHAR(255), ALTER COLUMN city TYPE VARCHAR(100);

-- Existing minute-precision strings and UI HH:MM output remain unchanged.
ALTER TABLE public.appointments ADD CONSTRAINT appointments_minute_time
  CHECK (appointment_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$');
ALTER TABLE public.doctor_availabilities ADD CONSTRAINT availability_minute_time
  CHECK (available_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$');
ALTER TABLE public.appointments ALTER COLUMN patient_id SET NOT NULL, ALTER COLUMN doctor_id SET NOT NULL,
  ALTER COLUMN status SET NOT NULL, ALTER COLUMN urgency SET NOT NULL;
ALTER TABLE public.doctor_availabilities ALTER COLUMN doctor_id SET NOT NULL, ALTER COLUMN is_booked SET NOT NULL;
ALTER TABLE public.doctor_notifications ALTER COLUMN doctor_id SET NOT NULL, ALTER COLUMN is_read SET NOT NULL;
ALTER TABLE public.notifications ALTER COLUMN is_read SET NOT NULL;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_patient_id_fkey
  FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON DELETE CASCADE;

-- Interpret historical wall-clock values explicitly. This import has no historical rows.
ALTER TABLE public.patients
  ALTER COLUMN created_at TYPE TIMESTAMPTZ USING created_at AT TIME ZONE 'Europe/Istanbul',
  ALTER COLUMN reset_token_expires TYPE TIMESTAMPTZ USING reset_token_expires AT TIME ZONE 'Europe/Istanbul';
ALTER TABLE public.doctors
  ALTER COLUMN created_at TYPE TIMESTAMPTZ USING created_at AT TIME ZONE 'Europe/Istanbul',
  ALTER COLUMN reset_token_expires TYPE TIMESTAMPTZ USING reset_token_expires AT TIME ZONE 'Europe/Istanbul';
ALTER TABLE public.appointments ALTER COLUMN created_at TYPE TIMESTAMPTZ USING created_at AT TIME ZONE 'Europe/Istanbul';
ALTER TABLE public.hospitals ALTER COLUMN created_at TYPE TIMESTAMPTZ USING created_at AT TIME ZONE 'Europe/Istanbul';
ALTER TABLE public.doctor_availabilities ALTER COLUMN created_at TYPE TIMESTAMPTZ USING created_at AT TIME ZONE 'Europe/Istanbul';
ALTER TABLE public.notifications ALTER COLUMN created_at TYPE TIMESTAMPTZ USING created_at AT TIME ZONE 'Europe/Istanbul';
ALTER TABLE public.doctor_notifications ALTER COLUMN created_at TYPE TIMESTAMPTZ USING created_at AT TIME ZONE 'Europe/Istanbul';

-- 002's extra index duplicates an existing exported UNIQUE constraint. Keep the constraint.
DROP INDEX public.doctor_availability_slot_unique;
CREATE UNIQUE INDEX hospitals_city_name_unique ON public.hospitals (city, name);
COMMIT;

-- Database defaults avoid unsupported PgBouncer startup parameters and timezone ambiguity.
-- These settings affect new sessions; current import statements already use explicit zones.
ALTER DATABASE hospital_db SET timezone TO 'Europe/Istanbul';
ALTER DATABASE hospital_db SET statement_timeout TO '30s';
