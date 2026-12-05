import fs from 'node:fs';
import {parseEnv} from 'node:util';
import {GoogleGenAI} from '@google/genai';
import {stagingFile,serializeStagingConfig} from './staging-config.mjs';

// Metadata requests only: never generate text/PDF output or send medical inputs.
try {
  const local=parseEnv(fs.readFileSync('.env.local','utf8'));
  const staging=parseEnv(fs.readFileSync(stagingFile,'utf8'));
  if(!local.GEMINI_API_KEY || local.GEMINI_API_KEY.startsWith('replace')) throw new Error();
  const client=new GoogleGenAI({apiKey:local.GEMINI_API_KEY});
  const pager=await client.models.list({config:{pageSize:100,httpOptions:{timeout:15000,retryOptions:{attempts:1}}}});
  const supported=[];
  for await(const model of pager) {
    if(model.supportedActions?.includes('generateContent') && /^models\/gemini-[a-zA-Z0-9._-]+$/.test(model.name||'')) supported.push(model.name.replace('models/',''));
    if(supported.length>200) throw new Error();
  }
  const preferred=[local.GEMINI_MODEL,'gemini-2.5-flash','gemini-2.5-flash-lite',...supported.filter(name=>name.includes('flash')&&!/image|audio|tts|robotics/.test(name))];
  const selected=preferred.find(name=>supported.includes(name));
  if(!selected) throw new Error();
  staging.GEMINI_API_KEY=local.GEMINI_API_KEY;
  staging.GEMINI_MODEL=selected;
  staging.GEMINI_FALLBACK_MODELS='';
  fs.writeFileSync(stagingFile,serializeStagingConfig(staging),{mode:0o600});
  const report={result:'passed',operation:'models.list only',selectedModel:selected,supportedGenerateContentModels:supported,inferenceRequests:0,billingTierVerified:false,paidUsageApproved:false};
  fs.writeFileSync('deployment/neon/gemini-staging-models.json',JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({result:'passed',selectedModel:selected,supportedModels:supported.length,inferenceRequests:0,key:'privately copied to ignored staging configuration',billingTierVerified:false}));
} catch(error) {
  const status=typeof error?.status==='number'?error.status:undefined;
  console.error('Gemini metadata verification stopped: '+JSON.stringify({status,secretsAndProviderDetailsWithheld:true}));
  process.exitCode=1;
}
