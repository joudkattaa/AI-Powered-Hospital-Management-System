-- READ-ONLY METADATA ONLY. Prepared for manual use; not executed by this phase.
-- Does not SELECT from patients, appointments, notes, or uploaded documents.
SELECT table_name, column_name, data_type, udt_name, is_nullable, column_default,
       character_maximum_length, datetime_precision
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name IN (
  'patients', 'doctors', 'hospitals', 'cities', 'appointments', 'doctor_availabilities',
  'notifications', 'doctor_notifications', 'security_sessions', 'security_rate_limits'
) ORDER BY table_name, ordinal_position;

SELECT c.relname AS table_name, con.conname, pg_get_constraintdef(con.oid) AS definition
FROM pg_constraint con JOIN pg_class c ON c.oid = con.conrelid
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' ORDER BY c.relname, con.conname;

SELECT tablename, indexname, indexdef FROM pg_indexes WHERE schemaname = 'public'
ORDER BY tablename, indexname;
SELECT name, setting FROM pg_settings WHERE name IN ('server_version', 'TimeZone', 'lc_collate', 'lc_ctype');
SELECT extname, extversion FROM pg_extension;
