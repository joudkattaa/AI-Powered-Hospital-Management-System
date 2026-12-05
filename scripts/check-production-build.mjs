import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import bcrypt from 'bcryptjs';
const nodeRequire = createRequire(import.meta.url);
const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
import crypto from 'node:crypto';

// Explicit process variables take precedence over Next's .env.local loading.
// All service settings here are synthetic, and outbound services are blocked.
const env = { ...process.env, NODE_ENV: 'production', NEXT_TELEMETRY_DISABLED: '1',
  DATABASE_URL: 'postgresql://synthetic:placeholder@127.0.0.1:1/synthetic',
  DB_USER: 'synthetic', DB_PASSWORD: 'placeholder', DB_HOST: '127.0.0.1', DB_PORT: '1', DB_NAME: 'synthetic',
  APP_URL: 'https://demo.example.com', GEMINI_API_KEY: 'synthetic-invalid-key', GEMINI_MODEL: 'synthetic-model', DEMO_MODE: 'true',
  SMTP_HOST: '127.0.0.1', SMTP_PORT: '465', SMTP_USER: 'synthetic', SMTP_PASSWORD: 'placeholder', EMAIL_FROM: 'demo@example.com',
  SESSION_SECRET: crypto.randomBytes(48).toString('hex'), ADMIN_USERNAME: 'synthetic-admin',
  ADMIN_PASSWORD_HASH: bcrypt.hashSync('synthetic-build-only-password', 10),
  CRON_SECRET: crypto.randomBytes(32).toString('hex'),
  NODE_OPTIONS: `--import="${pathToFileURL(path.resolve(scriptDirectory, 'no-external-services.mjs')).href}"`,
};
const result = spawnSync(process.execPath, [nodeRequire.resolve('next/dist/bin/next'), 'build'], { env, stdio: 'inherit' });
if (result.error) console.error('Production build check could not start.');
process.exitCode = result.status ?? 1;
