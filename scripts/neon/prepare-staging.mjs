import fs from 'node:fs';
import { readCloudConfig } from './cloud-config.mjs';
import { createStagingConfig,serializeStagingConfig,stagingFile } from './staging-config.mjs';

try {
  if(fs.existsSync(stagingFile)) throw new Error('An existing staging configuration will not be overwritten.');
  const report=JSON.parse(fs.readFileSync('deployment/neon/provisioning-verification.json','utf8'));
  if(report.result!=='passed') throw new Error('Successful provisioning verification required.');
  const {config}=readCloudConfig('.env.neon.local');
  if(decodeURIComponent(new URL(config.NEON_POOLED_URL).username)!=='hospital_app_runtime') throw new Error();
  const credentials=JSON.parse(fs.readFileSync(config.NEON_CREDENTIALS_FILE,'utf8'));
  const staging=createStagingConfig(fs.readFileSync('.env.example','utf8'),config.NEON_POOLED_URL,credentials,report.demoAccountIds,fs.readFileSync('public/demo/synthetic-lab.pdf'));
  fs.writeFileSync(stagingFile,serializeStagingConfig(staging),{flag:'wx',mode:0o600});
  console.log('Prepared private staging configuration in secrets/neon/staging.env. No server started; original environment files unchanged.');
} catch {
  console.error('Staging preparation stopped. Existing files and secret values withheld; inspect configuration privately.');
  process.exitCode=1;
}
