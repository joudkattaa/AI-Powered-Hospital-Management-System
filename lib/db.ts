import { Pool } from 'pg';
const pool = new Pool({
  user: 'postgres',
  password: 'synthetic-retired-local-db-password',
  host: 'localhost',
  port: 5432,
  database: 'hospital_db',
});
export default pool;