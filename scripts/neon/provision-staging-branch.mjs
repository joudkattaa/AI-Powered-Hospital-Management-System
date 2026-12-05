import fs from 'node:fs';
import {parseEnv} from 'node:util';
import pg from 'pg';
import {target} from './plan.mjs';
import {readCloudConfig} from './cloud-config.mjs';
import {stagingFile,serializeStagingConfig} from './staging-config.mjs';

const privateFile='secrets/neon/staging-cloud.json';
let client;
let stage='private control-plane configuration';
try {
  if(process.argv.slice(2).join(' ')!=='--apply --confirm-project mute-glitter-75249598') throw new Error();
  if(fs.existsSync(privateFile)) throw new Error('Existing staging branch configuration requires review.');
  const {config}=readCloudConfig('.env.neon.local');
  const request=async(path,method='GET',body)=>{
    const response=await fetch('https://console.neon.tech/api/v2'+path,{method,headers:{authorization:'Bearer '+config.NEON_API_KEY,'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(20000)});
    if(!response.ok) {const error=new Error('Neon control-plane request failed');error.status=response.status;throw error;}
    return response.json();
  };
  let branch,host,direct;
  if(config.NEON_STAGING_DIRECT_URL) {
    direct=new URL(config.NEON_STAGING_DIRECT_URL);
    host=direct.hostname;
  } else {
    if(!config.NEON_API_KEY) throw new Error('Privately configure Neon API access or a manually created staging endpoint.');
    stage='control-plane project verification';
    const {project}=await request('/projects/'+target.projectId);
    if(project.id!==target.projectId || project.org_id!==target.organizationId || project.region_id!=='aws-eu-central-1' || project.pg_version!==16) throw new Error();
    const path='/projects/'+target.projectId+'/branches';
    const existing=await request(path);
    branch=existing.branches.find(item=>item.name==='phase-5-staging');
    if(branch && branch.parent_id!==target.branchId) throw new Error();
    if(!branch) {
      stage='creating child staging branch';
      const created=await request(path,'POST',{branch:{name:'phase-5-staging',parent_id:target.branchId},endpoints:[{type:'read_write',autoscaling_limit_min_cu:0.25,autoscaling_limit_max_cu:0.25,suspend_timeout_seconds:300}]});
      branch=created.branch;
      host=created.endpoints?.find(endpoint=>endpoint.type==='read_write')?.host;
      // Preserve recoverable branch identity immediately; never create a duplicate blindly.
      fs.writeFileSync('deployment/neon/staging-branch.json',JSON.stringify({projectId:target.projectId,branchId:branch.id,name:branch.name,parentId:branch.parent_id,result:'created; endpoint verification pending'},null,2)+'\n');
    }
    if(!host) {
      const endpoints=await request('/projects/'+target.projectId+'/endpoints');
      host=endpoints.endpoints.find(endpoint=>endpoint.branch_id===branch.id && endpoint.type==='read_write')?.host;
    }
    direct=new URL(config.NEON_DIRECT_URL);direct.hostname=host;
  }
  stage='staging endpoint and cloned owner verification';
  if(!host || host===config.NEON_EXPECTED_HOST || host.includes('-pooler.') || !host.endsWith('.eu-central-1.aws.neon.tech') || decodeURIComponent(direct.pathname)!=='/hospital_db' || decodeURIComponent(direct.username)!=='hospital_db_owner') throw new Error();
  for(const key of [...direct.searchParams.keys()]) direct.searchParams.delete(key);
  client=new pg.Client({connectionString:direct.toString(),ssl:{rejectUnauthorized:true,servername:host},connectionTimeoutMillis:15000,query_timeout:15000});
  client.on('error',()=>{});await client.connect();
  const {rows:[metadata]}=await client.query("SELECT current_database() AS database,current_user AS role,current_setting('neon.project_id',true) AS project,current_setting('neon.branch_id',true) AS branch,current_setting('server_version_num')::int/10000 AS major");
  if(!client.connection.stream.authorized || metadata.project!==target.projectId || metadata.branch===target.branchId || metadata.database!==target.database || metadata.major!==16 || metadata.role!=='hospital_db_owner' || (branch && metadata.branch!==branch.id)) throw new Error();
  const pooled=new URL(config.NEON_POOLED_URL);pooled.hostname=host.replace('.','-pooler.');
  const staging=parseEnv(fs.readFileSync(stagingFile,'utf8'));
  staging.DATABASE_URL=pooled.toString();
  const privateConfig={projectId:target.projectId,branchId:metadata.branch,parentId:target.branchId,branchName:'phase-5-staging',directUrl:direct.toString(),pooledUrl:pooled.toString()};
  fs.writeFileSync(privateFile,JSON.stringify(privateConfig,null,2)+'\n',{flag:'wx',mode:0o600});
  fs.writeFileSync(stagingFile,serializeStagingConfig(staging),{mode:0o600});
  const report={projectId:target.projectId,branchId:metadata.branch,name:'phase-5-staging',parentId:target.branchId,database:target.database,result:'verified isolated staging; production records untouched'};
  fs.writeFileSync('deployment/neon/staging-branch.json',JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report));
} catch(error) {
  console.error(JSON.stringify({result:'stopped',stage,httpStatus:error?.status,sqlstate:/^[A-Z0-9]{5}$/.test(error?.code||'')?error.code:undefined,secretsWithheld:true,noAutomaticRetry:true}));process.exitCode=1;
} finally {if(client)await client.end().catch(()=>{});}
