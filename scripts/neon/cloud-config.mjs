import fs from 'node:fs';
import path from 'node:path';
import { parseEnv } from 'node:util';
import { target } from './plan.mjs';

export function readCloudConfig(file) {
  if (['.env', '.env.local'].includes(path.basename(file))) throw new Error('Use a separate Neon configuration file.');
  const config = parseEnv(fs.readFileSync(file, 'utf8'));
  if (config.NEON_PROJECT_ID !== target.projectId || config.NEON_ORG_ID !== target.organizationId ||
      config.NEON_BRANCH !== target.branch || config.NEON_DATABASE !== target.database) throw new Error('Cloud target metadata does not match the approved project.');
  const url = new URL(config.NEON_DIRECT_URL);
  const pooled = new URL(config.NEON_POOLED_URL);
  for (const candidate of [url, pooled]) {
    if (!['postgres:', 'postgresql:'].includes(candidate.protocol) || !candidate.username || !candidate.password ||
        decodeURIComponent(candidate.pathname) !== '/' + target.database ||
        !candidate.hostname.endsWith('.eu-central-1.aws.neon.tech') ||
        (candidate.port && candidate.port !== '5432') || candidate.hash) throw new Error('Cloud connection does not match the intended Neon database and region.');
  }
  if (url.hostname.includes('-pooler.') || url.hostname !== config.NEON_EXPECTED_HOST ||
      pooled.hostname !== url.hostname.replace('.', '-pooler.')) throw new Error('Pin the exact direct host and its matching pooled endpoint.');
  for (const name of ['sslmode', 'sslcert', 'sslkey', 'sslrootcert', 'ssl', 'uselibpqcompat', 'options', 'statement_timeout']) url.searchParams.delete(name);
  return { config, direct: url.toString(), hostname: url.hostname };
}
