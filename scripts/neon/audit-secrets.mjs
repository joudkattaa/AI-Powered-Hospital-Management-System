import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
import {parseEnv} from 'node:util';

function git(args,encoding='utf8') {
  const result=spawnSync('git',args,{encoding,maxBuffer:100*1024*1024,windowsHide:true});
  if(result.status!==0)throw Error('Git audit command failed; output withheld.');
  return result.stdout;
}
const privateValues=new Set();
function collect(value,key='') {
  if(value&&typeof value==='object')for(const [k,v]of Object.entries(value))collect(v,k);
  else if(typeof value==='string'&&/password|secret|api.?key|url/i.test(key)&&value.length>=12&&!/replace_|placeholder|example\.com/.test(value)) {
    if(/url/i.test(key)&&!/^postgres(?:ql)?:\/\//.test(value))return;
    privateValues.add(value);
  }
}
for(const file of ['.env','.env.local','.env.neon.local','secrets/neon/staging.env','secrets/neon/credentials.json','secrets/neon/runtime.json','secrets/neon/staging-cloud.json'])if(fs.existsSync(file)) {
  const content=fs.readFileSync(file,'utf8');collect(file.endsWith('.json')?JSON.parse(content):parseEnv(content));
}
const patterns=[
  ['google-api-key',/AIza[\w-]{30,}/g],
  ['postgres-credential-url',/postgres(?:ql)?:\/\/[^\s'"`]+:[^\s'"`]+@[^\s'"`]+/g],
  ['private-key',/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g],
  ['github-token',/\b(?:ghp_|github_pat_)[A-Za-z0-9_]{25,}/g],
  ['literal-password',/\b(?:password|pass|DB_PASSWORD|SMTP_PASSWORD|SESSION_SECRET)\s*[:=]\s*['"]([^'"\r\n]{6,})['"]/gi],
];
function findings(content) {
  const result=[];
  for(const [kind,pattern]of patterns) {
    pattern.lastIndex=0;
    for(const match of content.matchAll(pattern)) {
      const value=match[1]||match[0];
      if(/synthetic|placeholder|replace_|example\.(?:com|invalid)|your_|process\.env|local-placeholder|owner-placeholder|hospital\.seed_|demo-password|test-password/i.test(value))continue;
      result.push({kind,line:content.slice(0,match.index).split('\n').length});
    }
  }
  if([...privateValues].some(value=>content.includes(value))) result.push({kind:'matches-current-private-secret',line:null});
  return result;
}
const tracked=git(['ls-files','-z']).split('\0').filter(Boolean);
const current=[],working=[];
for(const file of tracked) {
  const committed=git(['show','HEAD:'+file]);
  const found=findings(committed);if(found.length)current.push({file,findings:found});
  if(fs.existsSync(file)) {const found=findings(fs.readFileSync(file,'utf8'));if(found.length)working.push({file,findings:found});}
}
const history=[];
for(const entry of git(['rev-list','--objects','--all']).trim().split('\n')) {
  const split=entry.indexOf(' ');if(split<0)continue;
  const oid=entry.slice(0,split),file=entry.slice(split+1);
  if(git(['cat-file','-t',oid]).trim()!=='blob')continue;
  const content=git(['cat-file','blob',oid]);
  const found=findings(content);if(found.length)history.push({blob:oid,file,findings:found});
}
const untracked=[];
for(const file of git(['ls-files','--others','--exclude-standard','-z']).split('\0').filter(Boolean)) {
  const stat=fs.statSync(file);if(stat.size>2*1024*1024)continue;
  const content=fs.readFileSync(file,'utf8');if(content.includes('\0'))continue;
  const found=findings(content);if(found.length)untracked.push({file,findings:found});
}
const privatePaths=['.env.local','.env.neon.local','secrets/neon/credentials.json','secrets/neon/staging.env'];
const protection=privatePaths.map(file=>({file,tracked:tracked.includes(file),ignored:spawnSync('git',['check-ignore','-q',file],{windowsHide:true}).status===0}));
const report={scope:'all reachable Git blobs/refs, HEAD tracked files, working tracked files and untracked nonignored text',secretValuesPrinted:false,currentHead:current,workingTracked:working,history,untracked,privateFileProtection:protection,requiresRotation:current.length>0||history.length>0,limitation:'Pattern and known-secret matching cannot prove absence of every possible credential.'};
fs.writeFileSync('deployment/neon/secret-audit.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({headFilesWithFindings:current.length,workingTrackedFilesWithFindings:working.length,historicalBlobsWithFindings:history.length,untrackedFilesWithFindings:untracked.length,privateFilesProtected:protection.every(row=>!row.tracked&&row.ignored),valuesWithheld:true}));
