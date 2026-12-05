import { prepareBase } from './schema-tools.mjs';
try {
  const report = prepareBase();
  console.log(JSON.stringify({ result: 'Schema-only safety checks passed; Neon base prepared offline.', ...report }));
} catch {
  console.error('Schema preparation failed. No connection was attempted; export contents withheld.');
  process.exitCode = 1;
}
