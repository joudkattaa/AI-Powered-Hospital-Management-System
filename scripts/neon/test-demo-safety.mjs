import fs from 'node:fs';
import {connectStaging} from './staging-connection.mjs';
const report={result:'pending',checks:[],productionModified:false};let db;
const check=(ok,label)=>{if(!ok)throw Error(label);report.checks.push(label);};
const origin='http://127.0.0.1:3100';
const credentials=JSON.parse(fs.readFileSync('secrets/neon/credentials.json','utf8'));
function session(){return {cookie:'',async call(path,method='GET',body){const form=body instanceof FormData;const r=await fetch(origin+path,{method,headers:{origin,...(this.cookie?{cookie:this.cookie}:{}),...(body&&!form?{'content-type':'application/json'}:{})},...(body?{body:form?body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(60000),redirect:'manual'});const cookie=r.headers.getSetCookie().find(v=>v.startsWith('hospital-session='));if(cookie)this.cookie=cookie.split(';')[0];let data;try{data=await r.json();}catch{}return {status:r.status,data};}};}
try{
  const connection=await connectStaging();db=connection.client;report.branchId=connection.branchId;
  await db.query('DELETE FROM security_rate_limits');
  const p=session(),d=session(),a=session(),extra=session();
  check((await extra.call('/api/auth/login-patients','POST',{tc:'00000000002',password:credentials.patientExtra.password})).status===403,'Secondary account excluded by demo allowlist');
  check((await p.call('/api/auth/login-patients','POST',{tc:'00000000000',password:credentials.patient.password})).status===200,'Primary demo patient login');
  check((await d.call('/api/giris','POST',{tc:'00000000001',password:credentials.doctor.password})).status===200,'Primary demo doctor login');
  check((await a.call('/api/auth/admin-login','POST',{username:credentials.admin.username,password:credentials.admin.password})).status===200,'Secure demo admin login');
  for(const path of ['/api/auth/register','/api/kayit','/api/auth/sifre-unuttum','/api/auth/sifre-yenile'])check((await p.call(path,'POST',{email:'synthetic@example.invalid',token:'a'.repeat(64),password:'synthetic-password'})).status===403,path+' blocked in demo');
  check((await p.call('/api/patient-profile','PUT',{name:'Synthetic change'})).status===403,'Demo identity/profile cannot be changed');
  check((await a.call('/api/admin/doctors','PUT',{doctorId:1,hospitalId:1,city:'ANKARA'})).status===403,'Demo doctors cannot be reassigned');
  check((await a.call('/api/admin/hospitals','POST',{name:'UNAPPROVED DEMO INPUT',city:'ANKARA',address:'Synthetic unapproved'})).status===403,'Arbitrary hospital submissions blocked');
  for(const [client,path,body]of [[p,'/api/yapay-zeka',{message:'Unapproved personal medical narrative'}],[d,'/api/ai-rapor',{notlar:'Unapproved medical note'}],[d,'/api/ai-ceviri',{metin:'Unapproved personal content',dil:'en'}]])check((await client.call(path,'POST',body)).status===403,path+' arbitrary medical text rejected');
  check((await p.call('/api/randevu-olustur','POST',{patient_id:1,doctor_id:2,tarih:'2030-01-01',saat:'09:00',notes:'',urgency:'Normal'})).status===403,'Booking restricted to approved demo doctor');
  const invalid=new FormData();invalid.set('file',new File(['%PDF-1.4\nSynthetic unapproved file\n%%EOF'],'synthetic.pdf',{type:'application/pdf'}));
  check((await p.call('/api/tahlil-ozeti','POST',invalid)).status===403,'Non-allowlisted PDF rejected by exact-byte hash');
  const approved=new FormData();approved.set('file',new File([fs.readFileSync('public/demo/synthetic-lab.pdf')],'synthetic-lab.pdf',{type:'application/pdf'}));
  check((await p.call('/api/tahlil-ozeti','POST',approved)).status===503,'Approved synthetic PDF passes safety gate; unverified paid AI remains blocked');
  check((await p.call('/api/yapay-zeka','POST',{message:'Merhaba'})).status===200,'Approved synthetic assistant greeting works');
  for(const [client,paths]of [[p,['/hasta/hasta-sayfasi','/hasta/hasta-profil','/hasta/randevu-al','/hasta/randevularim','/hasta/hasta-gecmis-randevular','/hasta/doktor-notlari']],[d,['/doktor','/doktor/saatlerim','/doktor/aktif-randevular','/doktor/arsiv','/doktor/profil']],[a,['/yonetici/yonetici-sayfasi','/yonetici/hastane-ekle']]])for(const path of paths)check((await client.call(path)).status===200,path+' authenticated server rendering');
  const cron=await fetch(origin+'/api/randevu-hatirlatici');check(cron.status===401,'Reminder endpoint remains inaccessible without scheduler secret');
  for(const client of[p,d,a])check((await client.call('/api/auth/logout','POST',{})).status===200,'Demo logout');
  report.result='passed';
}catch(error){report.result='failed';report.failure=error.message;process.exitCode=1;}
finally{if(db)await db.end().catch(()=>{});fs.writeFileSync('deployment/neon/demo-safety-results.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({result:report.result,checks:report.checks.length,failure:report.failure}));}
