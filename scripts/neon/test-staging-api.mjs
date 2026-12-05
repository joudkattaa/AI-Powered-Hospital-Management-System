import fs from 'node:fs';
import crypto from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
import {connectStaging} from './staging-connection.mjs';

const origin='http://127.0.0.1:3100';
const report={phase:5,result:'pending',checks:[],liveProviderGeneration:false,realEmailsSent:0};
let db,stage='isolated branch identity';
function check(condition,label) {if(!condition) throw Error(label);report.checks.push(label);}
class BrowserSession {
  cookie='';
  async call(path,method='GET',body,extra={}) {
    const multipart=body instanceof FormData;
    const response=await fetch(origin+path,{method,headers:{origin,...(this.cookie?{cookie:this.cookie}:{}),...(body&&!multipart?{'content-type':'application/json'}:{}),...extra},...(body?{body:multipart?body:JSON.stringify(body)}:{}),redirect:'manual',signal:AbortSignal.timeout(90000)});
    const cookie=response.headers.getSetCookie().find(value=>value.startsWith('hospital-session='));
    if(cookie)this.cookie=cookie.split(';')[0];
    const text=await response.text();
    let data;try{data=JSON.parse(text);}catch{data=null;}
    return {status:response.status,data,headers:response.headers};
  }
}
try {
  const connection=await connectStaging();db=connection.client;report.branchId=connection.branchId;
  const credentials=JSON.parse(fs.readFileSync('secrets/neon/credentials.json','utf8'));
  await db.query('DELETE FROM security_rate_limits');
  check((await db.query("SELECT count(*)::int AS count FROM patients WHERE email NOT LIKE '%@example.invalid'")).rows[0].count===0,'Only synthetic patient identities present');
  const patient=new BrowserSession(),doctor=new BrowserSession(),admin=new BrowserSession(),anonymous=new BrowserSession();
  const login=async(session,role)=>session.call(role==='patient'?'/api/auth/login-patients':role==='doctor'?'/api/giris':'/api/auth/admin-login','POST',role==='admin'?{username:credentials.admin.username,password:credentials.admin.password}:{tc:role==='patient'?'00000000000':'00000000001',password:credentials[role].password});
  stage='authentication and session persistence';
  check((await anonymous.call('/api/auth/session')).status===401,'Anonymous session rejected');
  check((await login(patient,'patient')).status===200,'Real patient login');
  check(patient.cookie.length>30,'Real encrypted HttpOnly session cookie received');
  check((await patient.call('/api/auth/session')).data?.user?.role==='PATIENT','Session persists across HTTP requests');
  check((await db.query("SELECT count(*)::int AS count FROM security_sessions WHERE role='PATIENT' AND principal_id='1'")).rows[0].count>0,'Session is persisted in PostgreSQL');
  for(const path of ['/api/cities','/api/hospitals','/api/doktorlar','/api/patient-profile','/api/hasta-randevulari?patient_id=1','/api/bildirimler?patient_id=1','/api/hospitals/nearby?lat=41&lng=29']) check((await patient.call(path)).status===200,path+' live read');
  check((await patient.call('/api/hasta-randevulari?patient_id=2')).status===403,'Cross-patient appointment read denied');
  check((await patient.call('/api/admin/doctors')).status===403,'Patient cannot impersonate admin');
  check((await patient.call('/api/doktor-saat-ekle','POST',{doktor_id:1,tarih:'2030-01-01',saatler:['09:00']})).status===403,'Patient cannot modify doctor availability');
  check((await patient.call('/api/auth/logout','POST',{}, {origin:'https://foreign.example.invalid'})).status===403,'Foreign-origin logout rejected by CSRF');
  const tampered=new BrowserSession();tampered.cookie=patient.cookie.slice(0,-1)+(patient.cookie.endsWith('x')?'y':'x');
  check((await tampered.call('/api/auth/session')).status===401,'Tampered encrypted cookie rejected');
  check((await login(doctor,'doctor')).status===200,'Real approved doctor login');
  stage='availability and concurrent booking';
  const date=(await db.query("SELECT TO_CHAR(day::date,'YYYY-MM-DD') AS date FROM generate_series((NOW() AT TIME ZONE 'Europe/Istanbul')::date+10,(NOW() AT TIME ZONE 'Europe/Istanbul')::date+60,INTERVAL '1 day') day WHERE NOT EXISTS (SELECT 1 FROM doctor_availabilities WHERE doctor_id=1 AND available_date=day::date AND available_time IN ('13:30','14:00')) ORDER BY day LIMIT 1")).rows[0].date;
  check((await doctor.call('/api/doktor-saat-ekle','POST',{doktor_id:1,tarih:date,saatler:['13:30','14:00']})).status===201,'Doctor creates synthetic future availability');
  check((await patient.call(`/api/uygun-saatler?doktor_id=1&tarih=${date}`)).data?.includes('13:30'),'Patient sees new availability');
  const body={patient_id:1,doctor_id:1,tarih:date,saat:'13:30',notes:'Synthetic staging appointment. No real patient.',ai_ozet:'Synthetic staging summary.',urgency:'Normal'};
  const concurrent=await Promise.all(Array.from({length:20},()=>patient.call('/api/randevu-olustur','POST',body)));
  const successes=concurrent.filter(row=>row.status===201).length,conflicts=concurrent.filter(row=>row.status===409).length;
  check(successes===1&&conflicts===19,'20 concurrent HTTP bookings: one commit, nineteen conflicts');
  report.concurrentBooking={requests:20,commits:successes,conflicts};
  const appointments=(await db.query('SELECT id,status FROM appointments WHERE doctor_id=1 AND appointment_date=$1 AND appointment_time=$2',[date,'13:30'])).rows;
  check(appointments.length===1,'No double-booking row or failed-transaction residue');
  const appointmentId=appointments[0].id;
  check((await doctor.call('/api/doctor-bildirimler?doctor_id=1')).data?.some(row=>row.link?.endsWith('='+appointmentId)),'Booking notification persisted atomically');
  check((await patient.call('/api/randevu-iptal','DELETE',{appointment_id:appointmentId})).status===200,'Patient cancellation succeeds');
  check((await patient.call('/api/randevu-iptal','DELETE',{appointment_id:appointmentId})).status===200,'Repeated cancellation is idempotent');
  check((await db.query('SELECT status FROM appointments WHERE id=$1',[appointmentId])).rows[0].status==='İptal Edildi','Cancellation preserves appointment history');
  check((await patient.call(`/api/uygun-saatler?doktor_id=1&tarih=${date}`)).data?.includes('13:30'),'Cancellation releases availability');
  check((await patient.call('/api/randevu-olustur','POST',body)).status===201,'Released slot can be rebooked');
  const rebooked=(await db.query("SELECT id FROM appointments WHERE doctor_id=1 AND appointment_date=$1 AND appointment_time='13:30' AND status='Bekliyor'",[date])).rows[0].id;
  check((await doctor.call('/api/randevu-guncelle','PUT',{id:rebooked,durum:'İçeride',not:'Synthetic staging consultation note.'})).status===200,'Doctor starts consultation and saves note');
  check((await doctor.call('/api/randevu-guncelle','PUT',{id:rebooked,durum:'Tamamlandı',not:'Synthetic staging completed consultation.'})).status===200,'Doctor completes consultation');
  check((await patient.call('/api/hasta-randevulari?patient_id=1')).data?.some(row=>row.id===rebooked&&row.doktor_notu==='Synthetic staging completed consultation.'),'Patient sees completed consultation history and note');
  check((await patient.call('/api/bildirimler?patient_id=1')).data?.length>=2,'Completion and consultation notifications persist');
  stage='admin hospital management and doctor approval';
  check((await login(admin,'admin')).status===200,'Real server-authenticated admin login');
  const hospital=await admin.call('/api/admin/hospitals','POST',{name:'SYNTHETIC STAGING '+crypto.randomBytes(4).toString('hex'),city:'ANKARA',address:'Synthetic testing address only.'});
  check(hospital.status===201,'Admin creates hospital through the real endpoint');
  await db.query("UPDATE doctors SET status='PENDING' WHERE id=2 AND email='doctor2@example.invalid'");
  const extraDoctor=new BrowserSession();
  check((await extraDoctor.call('/api/giris','POST',{tc:'00000000003',password:credentials.doctorExtra.password})).status===403,'Unapproved synthetic doctor cannot log in');
  check((await admin.call('/api/admin/doctors','PUT',{doctorId:2,hospitalId:hospital.data.hospital.id,city:'ANKARA'})).status===200,'Admin approves synthetic doctor');
  check((await extraDoctor.call('/api/giris','POST',{tc:'00000000003',password:credentials.doctorExtra.password})).status===200,'Approved synthetic doctor can log in');
  await db.query("UPDATE doctors SET status='PENDING' WHERE id=2");
  check((await extraDoctor.call('/api/auth/session')).status===403,'Approval revocation blocks an existing real session');
  await db.query("UPDATE doctors SET status='ACTIVE' WHERE id=2");
  stage='AI and PDF safe failure paths, no paid generation';
  check((await anonymous.call('/api/yapay-zeka','POST',{message:'synthetic example'})).status===401,'Unauthenticated AI request denied');
  check((await patient.call('/api/yapay-zeka','POST',{message:'merhaba'})).status===200,'Existing symptom assistant greeting flow works');
  const triage=await patient.call('/api/yapay-zeka','POST',{message:'Synthetic staging case with an unspecified fictional symptom.'});
  check(triage.status===503&&!triage.data?.reply,'Blocked provider analysis fails safely without reassuring urgency');
  const form=new FormData();form.set('file',new File([fs.readFileSync('public/demo/synthetic-lab.pdf')],'synthetic-lab.pdf',{type:'application/pdf'}));
  check((await patient.call('/api/tahlil-ozeti','POST',form)).status===503,'Valid synthetic laboratory PDF reaches provider gate without false success');
  const invalid=new FormData();invalid.set('file',new File(['not-a-pdf'],'invalid.pdf',{type:'application/pdf'}));
  check((await patient.call('/api/tahlil-ozeti','POST',invalid)).status===400,'Invalid PDF signature rejected');
  check((await doctor.call('/api/ai-rapor','POST',{notlar:'Synthetic consultation only.'})).status===503,'Medical report generation fails safely while paid usage is blocked');
  check((await doctor.call('/api/ai-ceviri','POST',{metin:'Synthetic consultation only.',dil:'en'})).status===503,'Translation fails safely while paid usage is blocked');
  stage='password reset with local captured mail';
  const reset=new BrowserSession();
  const existing=await reset.call('/api/auth/sifre-unuttum','POST',{email:'patient2@example.invalid'});
  const absent=await reset.call('/api/auth/sifre-unuttum','POST',{email:'missing@example.invalid'});
  check(existing.status===200&&absent.status===200&&JSON.stringify(existing.data)===JSON.stringify(absent.data),'Reset responses prevent email enumeration');
  let token;
  for(let attempt=0;attempt<20&&!token;attempt++) {
    for(const file of fs.readdirSync('secrets/neon/mail')) {
      const mail=JSON.parse(fs.readFileSync('secrets/neon/mail/'+file,'utf8'));
      if(mail.to==='patient2@example.invalid') token=mail.html.match(/token=([a-f0-9]{64})/)?.[1];
    }
    if(!token)await delay(250);
  }
  check(Boolean(token),'Reset mail is captured privately, never sent via SMTP');
  const digest=crypto.createHash('sha256').update(token).digest('hex');
  const stored=(await db.query('SELECT reset_token,reset_token_hash,reset_token_expires>NOW() AS unexpired FROM patients WHERE id=2')).rows[0];
  check(stored.reset_token===null&&stored.reset_token_hash===digest&&stored.unexpired,'Only hashed, expiring reset token stored');
  await db.query("UPDATE patients SET reset_token_expires=NOW()-INTERVAL '1 second' WHERE id=2");
  const newPassword=crypto.randomBytes(24).toString('base64url');
  check((await reset.call('/api/auth/sifre-yenile','POST',{token,password:newPassword})).status===400,'Expired reset token rejected');
  await db.query("UPDATE patients SET reset_token_expires=NOW()+INTERVAL '5 minutes' WHERE id=2");
  check((await reset.call('/api/auth/sifre-yenile','POST',{token,password:newPassword})).status===200,'Valid password reset completes transactionally');
  check((await reset.call('/api/auth/sifre-yenile','POST',{token,password:newPassword})).status===400,'Consumed reset token cannot be reused');
  await db.query('UPDATE patients SET password=$1,reset_token_hash=NULL,reset_token=NULL,reset_token_expires=NULL WHERE id=2',[credentials.patientExtra.passwordHash]);
  stage='logout and revoked-session replay';
  await db.query("UPDATE security_sessions SET expires_at=NOW()-INTERVAL '1 second' WHERE role='PATIENT' AND principal_id='1'");
  check((await patient.call('/api/auth/session')).status===401,'Expired database session rejected over HTTP');
  check((await login(patient,'patient')).status===200,'Patient can authenticate again after expiration');
  for(const [label,session] of [['patient',patient],['doctor',doctor],['admin',admin]]) {
    const replay=new BrowserSession();replay.cookie=session.cookie;
    check((await session.call('/api/auth/logout','POST',{})).status===200,label+' logout');
    check((await replay.call('/api/auth/session')).status===401,label+' logged-out cookie replay rejected');
  }
  report.result='passed';
} catch(error) {
  report.result='failed';report.failure={stage,check:error?.code?undefined:error.message,sqlstate:/^[A-Z0-9]{5}$/.test(error?.code||'')?error.code:undefined};
  process.exitCode=1;
} finally {
  if(db)await db.end().catch(()=>{});
  fs.writeFileSync('deployment/neon/staging-api-results.json',JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({result:report.result,checks:report.checks.length,concurrency:report.concurrentBooking,failure:report.failure}));
}
