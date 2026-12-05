import fs from 'node:fs';
import {target} from './plan.mjs';

export function validateIsolatedStaging(staging,cloud,production) {
  if(cloud.projectId!==target.projectId || cloud.parentId!==target.branchId || cloud.branchId===target.branchId || !/^br-[a-z0-9-]+$/.test(cloud.branchId) || cloud.branchName!=='phase-5-staging') throw new Error('An independently identified staging child branch is required.');
  const direct=new URL(cloud.directUrl),pooled=new URL(cloud.pooledUrl),prod=new URL(production.NEON_DIRECT_URL);
  if(staging.DATABASE_URL!==cloud.pooledUrl || direct.hostname===prod.hostname || direct.hostname.includes('-pooler.') || !direct.hostname.endsWith('.eu-central-1.aws.neon.tech') || pooled.hostname!==direct.hostname.replace('.','-pooler.') || decodeURIComponent(direct.username)!=='hospital_db_owner' || decodeURIComponent(pooled.username)!=='hospital_app_runtime') throw new Error('Staging endpoints must be separate from production and use the runtime role.');
  for(const url of [direct,pooled]) if(!['postgres:','postgresql:'].includes(url.protocol)||decodeURIComponent(url.pathname)!=='/hospital_db'||!url.password||(url.port&&url.port!=='5432')||url.hash) throw new Error('Invalid staging endpoint.');
  return {branchId:cloud.branchId,host:direct.hostname};
}

export function readIsolatedStaging(staging,production) {
  const cloud=JSON.parse(fs.readFileSync('secrets/neon/staging-cloud.json','utf8'));
  return {cloud,...validateIsolatedStaging(staging,cloud,production)};
}
