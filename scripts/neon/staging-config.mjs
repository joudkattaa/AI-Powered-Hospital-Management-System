import { parseEnv } from 'node:util';
import crypto from 'node:crypto';

export const stagingFile='secrets/neon/staging.env';
export function createStagingConfig(template,pooledUrl,credentials,ids,pdf) {
  const config=Object.fromEntries(Object.keys(parseEnv(template)).map(key=>[key,'']));
  Object.assign(config,{
    DATABASE_URL:pooledUrl,DB_HOST:'127.0.0.1',DB_PORT:'1',
    APP_URL:'http://127.0.0.1:3100',DEMO_MODE:'true',
    DEMO_PATIENT_ID:String(ids.patient),DEMO_DOCTOR_ID:String(ids.doctor),
    DEMO_PDF_HASH:crypto.createHash('sha256').update(pdf).digest('hex'),
    SESSION_SECRET:crypto.randomBytes(48).toString('base64url'),
    CRON_SECRET:crypto.randomBytes(48).toString('base64url'),
    ADMIN_USERNAME:credentials.admin.username,ADMIN_PASSWORD_HASH:credentials.admin.passwordHash,
    GEMINI_TIMEOUT_MS:'20000',SMTP_PORT:'465',
  });
  return config;
}

export function serializeStagingConfig(config) {
  return '# Private local staging only. Never commit or print. Configure external service credentials privately.\n'+Object.entries(config).map(([key,value])=>{
    if(!/^[A-Z][A-Z0-9_]*$/.test(key)||/[\r\n']/.test(value)) throw new Error('Unsafe staging configuration value.');
    return `${key}='${value}'`;
  }).join('\n')+'\n';
}

export function stagingEnvironment(template,config,inherited={}) {
  const expectedKeys=Object.keys(parseEnv(template));
  if(expectedKeys.some(key=>!(key in config)) || config.APP_URL!=='http://127.0.0.1:3100' || config.DEMO_MODE!=='true') throw new Error('Staging configuration is incomplete or unsafe.');
  const env={...inherited,...config,NODE_ENV:'development',VERCEL:'0',NEXT_TELEMETRY_DISABLED:'1'};
  // The application never needs migration-owner credentials.
  for(const key of ['NEON_DIRECT_URL','NEON_POOLED_URL','NEON_API_KEY']) delete env[key];
  return env;
}
