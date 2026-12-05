import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import bcrypt from 'bcryptjs';

export const credentialsPath = 'secrets/neon/credentials.json';
export function prepareCredentials() {
  if (fs.existsSync(credentialsPath)) throw new Error('Private credentials already exist; they will not be overwritten.');
  const folder = path.dirname(credentialsPath);
  fs.mkdirSync(folder, { recursive: true, mode: 0o700 });
  if (process.platform === 'win32') {
    const who = spawnSync('whoami.exe', ['/user', '/fo', 'csv', '/nh'], { encoding: 'utf8', windowsHide: true });
    const sid = who.stdout?.match(/S-1-[0-9-]+/)?.[0];
    if (!sid) throw new Error('Cannot determine the current account for private file permissions.');
    const owner = spawnSync('powershell.exe', ['-NoProfile', '-Command', '(Get-Acl -LiteralPath .).Owner'], { encoding: 'utf8', windowsHide: true }).stdout?.trim();
    if (!owner || /[\r\n]/.test(owner)) throw new Error('Cannot determine the workspace owner.');
    const acl = spawnSync('icacls.exe', [path.resolve(folder), '/inheritance:r', '/grant:r', `*${sid}:(OI)(CI)F`, '*S-1-5-18:(OI)(CI)F', `${owner}:(OI)(CI)F`], { windowsHide: true, stdio: 'pipe' });
    if (acl.status !== 0) throw new Error('Could not restrict private credentials directory permissions.');
  } else fs.chmodSync(folder, 0o700);
  const account = () => {
    const password = crypto.randomBytes(24).toString('base64url');
    return { password, passwordHash: bcrypt.hashSync(password, 12) };
  };
  const credentials = {
    patient: account(), doctor: account(), patientExtra: account(), doctorExtra: account(),
    admin: { username: 'demo-admin-' + crypto.randomBytes(8).toString('hex'), ...account() },
    sessionSecret: crypto.randomBytes(48).toString('base64url'), cronSecret: crypto.randomBytes(48).toString('base64url'),
  };
  fs.writeFileSync(credentialsPath, JSON.stringify(credentials, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
  return credentialsPath;
}
