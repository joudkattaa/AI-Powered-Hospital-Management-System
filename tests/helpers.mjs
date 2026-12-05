import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import ts from 'typescript';
import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server.js';
const nodeRequire = createRequire(import.meta.url);

// Every database, mail, AI and Next cookie operation is isolated per fixture.
// Never load .env.local, lib/db.ts, pg, or a network client in these tests.
export function fixture() {
  const env = { NODE_ENV: 'production', APP_URL: 'https://demo.example.com',
    SESSION_SECRET: crypto.randomBytes(48).toString('hex'), ADMIN_USERNAME: 'synthetic-admin',
    ADMIN_PASSWORD_HASH: bcrypt.hashSync('synthetic-admin-password', 10),
    SMTP_HOST: 'smtp.example.com', SMTP_USER: 'synthetic', SMTP_PASSWORD: 'placeholder', EMAIL_FROM: 'demo@example.com',
    GEMINI_API_KEY: 'synthetic-invalid-key', GEMINI_MODEL: 'synthetic-model', CRON_SECRET: crypto.randomBytes(32).toString('hex') };
  const state = { cookies: new Map(), options: {}, sessions: new Map(), counters: new Map(), calls: [],
    user: { id: 1, name: 'Synthetic Demo', password: bcrypt.hashSync('synthetic-password', 10), status: 'ACTIVE' },
    ownerFound: true, accountFound: true, resetValid: true, pending: [], mail: [], aiCalls: 0 };
  const pool = { async query(sql, args = []) {
    state.calls.push({ sql, args });
    if (state.queryHandler) return state.queryHandler(sql, args);
    if (sql.includes('INSERT INTO security_rate_limits')) {
      const n = (state.counters.get(args[0]) || 0) + 1; state.counters.set(args[0], n);
      return { rows: [{ hits: n }] };
    }
    if (sql.includes('INSERT INTO security_sessions')) {
      state.sessions.set(args[0], { principal_id: args[1], role: args[2], credential_version: args[3], expires: +args[4] });
      return { rows: [] };
    }
    if (sql.includes('FROM security_sessions') && sql.startsWith('SELECT')) {
      const s = state.sessions.get(args[0]); return { rows: s && s.expires > Date.now() ? [s] : [] };
    }
    if (sql.startsWith('DELETE FROM security_sessions WHERE token_hash')) { state.sessions.delete(args[0]); return { rows: [] }; }
    if (sql.startsWith('DELETE FROM security_sessions WHERE role')) {
      for (const [key, s] of state.sessions) if (s.role === args[0] && s.principal_id === args[1]) state.sessions.delete(key);
      return { rows: [] };
    }
    if (sql.includes('SET password =')) {
      assert(sql.includes('reset_token_hash = $2 AND reset_token_expires > NOW()'));
      if (!state.resetValid) return { rows: [] };
      state.resetValid = false; state.user.password = args[0]; return { rows: [{ id: 1 }] };
    }
    if (sql.includes('reset_token_hash = $1')) { state.storedResetHash = args[0]; return { rows: [] }; }
    if (sql.includes('WHERE email = $1')) return { rows: state.accountFound ? [{ name: '<Synthetic>', email: 'synthetic@example.com' }] : [] };
    if (sql.includes('FROM appointments WHERE')) return { rows: state.ownerFound ? [{ doctor_id: 7, tarih: '2030-01-01', saat: '09:00' }] : [] };
    if (sql.includes('FROM notifications WHERE') || sql.includes('FROM doctor_notifications WHERE')) return { rows: state.ownerFound ? [{ id: 1 }] : [] };
    if (sql.includes('FROM patients WHERE') || sql.includes('FROM doctors WHERE')) return { rows: state.accountFound ? [state.user] : [] };
    if (['BEGIN', 'COMMIT', 'ROLLBACK'].includes(sql)) return { rows: [] };
    throw new Error('Unexpected mock query: ' + sql);
  }, async connect() { return { query: pool.query, release() {} }; } };
  const cache = new Map();
  function load(filename) {
    filename = path.resolve(filename);
    if (!path.extname(filename)) filename += '.ts';
    if (cache.has(filename)) return cache.get(filename).exports;
    const record = { exports: {} }; cache.set(filename, record);
    const code = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
    }).outputText;
    const requireMock = name => {
      if (name === 'server-only') return {};
      if (name === '@/lib/db') return pool;
      if (name === 'next/headers') return { cookies: async () => ({
        get: key => state.cookies.has(key) ? { value: state.cookies.get(key) } : undefined,
        set: (key, value, options) => { state.cookies.set(key, value); state.options = options; },
      }) };
      if (name === 'next/server') return { NextResponse, after: callback => state.pending.push(callback) };
      if (name === 'nodemailer') return { createTransport: () => ({ sendMail: async mail => state.mail.push(mail) }) };
      if (name === '@google/genai') return { GoogleGenAI: class {
        models = { generateContent: async input => { state.aiCalls++; (state.aiInputs ||= []).push(input);
          if (state.aiErrors?.length) throw state.aiErrors.shift();
          return { text: state.aiOutput ?? 'Synthetic translation' }; } };
      } };
      if (name.startsWith('@/')) return load(name.slice(2));
      if (name.startsWith('.')) return load(path.resolve(path.dirname(filename), name));
      if (['node:crypto', 'node:net', 'iron-session', 'bcryptjs'].includes(name)) return nodeRequire(name);
      throw Error('Unapproved test import: ' + name);
    };
    vm.runInNewContext(code, { module: record, exports: record.exports, require: requireMock, process: { env },
      URL, Request, Response, Headers, Buffer, File, FormData, AbortSignal, setTimeout, clearTimeout, console: { error() {} },
      fetch() { throw Error('Network access forbidden in security tests'); } }, { filename });
    return record.exports;
  }
  const session = load('lib/security/session.ts');
  const api = load('lib/security/api.ts');
  const request = (url, method = 'GET', body, extra = {}) => new Request(env.APP_URL + url, {
    method, headers: { origin: env.APP_URL, ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...extra },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const login = async role => session.createSession(role === 'ADMIN' ? env.ADMIN_USERNAME : '1', role,
    role === 'ADMIN' ? session.adminVersion() : session.digest(state.user.password));
  const route = (url, method) => load('app' + url + '/route.ts')[method];
  return { env, state, pool, load, session, api, request, login, route };
}

