import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import nodemailer from 'nodemailer';

// Test-only transport: no SMTP socket or real email delivery is possible.
if (process.env.STAGING_CAPTURE_MAIL === '1') {
  const cloud = JSON.parse(fs.readFileSync('secrets/neon/staging-cloud.json', 'utf8'));
  if (process.env.NODE_ENV !== 'development' || cloud.branchId === 'br-round-cloud-bhzdddak' || process.env.APP_URL !== 'http://127.0.0.1:3100') throw Error('Mail capture requires isolated loopback staging.');
  const folder = path.resolve('secrets/neon/mail');
  fs.mkdirSync(folder, { recursive: true, mode: 0o700 });
  nodemailer.createTransport = () => ({
    async sendMail(mail) {
      if (!String(mail.to).endsWith('@example.invalid')) throw Error('Synthetic recipients only.');
      fs.writeFileSync(path.join(folder, crypto.randomUUID() + '.json'), JSON.stringify(mail), { flag: 'wx', mode: 0o600 });
      return { accepted: [mail.to], messageId: 'local-synthetic-capture' };
    },
  });
}
