import 'server-only';

export function sessionSecret() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32 || secret.startsWith('replace_')) {
    throw new Error('Configure a random SESSION_SECRET of at least 32 characters.');
  }
  return secret;
}

export function applicationOrigin() {
  const url = new URL(process.env.APP_URL || 'http://localhost:3000');
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.username || url.password || url.pathname !== '/' || url.search || url.hash ||
      (url.protocol !== 'https:' && !(process.env.NODE_ENV !== 'production' && local && url.protocol === 'http:'))) {
    throw new Error('APP_URL must be an HTTPS origin.');
  }
  return url.origin;
}

export class SecurityError extends Error {
  constructor(public status: number, message = 'Bu işlem için yetkiniz yok.') { super(message); }
}

export function verifyOrigin(request: Request) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) return;
  // Requiring the exact Origin also protects login, reset and multipart uploads.
  if (request.headers.get('origin') !== applicationOrigin() ||
      request.headers.get('sec-fetch-site') === 'cross-site') {
    throw new SecurityError(403);
  }
}
