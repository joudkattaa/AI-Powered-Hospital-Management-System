// Preloaded only by check-production-build.mjs. Never used by the deployed app.
import net from 'node:net';
const originalConnect = net.Socket.prototype.connect;
net.Socket.prototype.connect = function (...args) {
  const normalized = Array.isArray(args[0]) ? args[0] : args;
  const options = normalized[0];
  if (typeof options === 'string' && (options.startsWith('\\\\.\\pipe\\') || options.startsWith('/'))) {
    return originalConnect.apply(this, args);
  }
  const host = typeof options === 'object' ? options.host : typeof normalized[1] === 'string' ? normalized[1] : 'localhost';
  const port = typeof options === 'object' ? options.port : options;
  if (Number(port) === 1 || !['localhost', '127.0.0.1', '::1', undefined].includes(host)) {
    throw new Error('External services are disabled during the production build check.');
  }
  return originalConnect.apply(this, args);
};
globalThis.fetch = async () => { throw new Error('External HTTP services are disabled during the production build check.'); };
