import crypto from 'node:crypto';

export const runtimeRole = 'hospital_app_runtime';
export const runtimeCredentialsFile = 'secrets/neon/runtime.json';

export function createRuntimePassword() {
  return crypto.randomBytes(32).toString('base64url');
}

// Preserve unrelated private entries, comments, and the original line endings.
export function updatePrivateConfig(text, updates) {
  const newline = text.includes('\r\n') ? '\r\n' : '\n';
  let result = text;
  for (const [key,value] of Object.entries(updates)) {
    if (!/^NEON_[A-Z_]+$/.test(key) || /[\r\n'\\]/.test(value)) throw new Error('Unsafe private configuration entry.');
    const pattern = new RegExp(`^${key}[ \\t]*=[^\\r\\n]*`, 'gm');
    const matches = [...result.matchAll(pattern)];
    if (matches.length > 1) throw new Error('Duplicate private configuration entries require review.');
    const entry = `${key}='${value}'`;
    result = matches.length ? result.replace(pattern, () => entry) : result.replace(/[\r\n]*$/, '') + newline + entry + newline;
  }
  return result;
}
