import fs from 'node:fs';
import {connectStaging} from './staging-connection.mjs';
let db;
try {
  const connection=await connectStaging();db=connection.client;
  const credentials=JSON.parse(fs.readFileSync('secrets/neon/credentials.json','utf8'));
  const origin='http://127.0.0.1:3100';
  const login=await fetch(origin+'/api/auth/admin-login',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({username:credentials.admin.username,password:credentials.admin.password})});
  if(login.status!==200)throw Error('Admin login failed');
  const cookie=login.headers.getSetCookie().find(value=>value.startsWith('hospital-session=')).split(';')[0];
  const hospital=(await db.query('SELECT h.id,h.name,h.city FROM hospitals h JOIN doctors d ON d.hospital=h.name WHERE d.id=2')).rows[0];
  const response=await fetch(origin+'/api/admin/doctors',{method:'PUT',headers:{origin,cookie,'content-type':'application/json'},body:JSON.stringify({doctorId:2,hospitalId:hospital.id,city:'UNTRUSTED SYNTHETIC CITY'})});
  if(response.status!==200)throw Error('Approval failed');
  const doctor=(await db.query('SELECT hospital_id,hospital,city,status FROM doctors WHERE id=2')).rows[0];
  if(doctor.hospital_id!==hospital.id||doctor.hospital!==hospital.name||doctor.city!==hospital.city||doctor.status!=='ACTIVE')throw Error('Hospital relationship mismatch');
  await fetch(origin+'/api/auth/logout',{method:'POST',headers:{origin,cookie,'content-type':'application/json'},body:'{}'});
  const report={result:'passed',branchId:connection.branchId,checks:['Real HTTP admin login','Real approval updates hospital foreign key and name together','City comes from selected hospital, not request data','Approval remains ACTIVE'],productionModified:false};
  fs.writeFileSync('deployment/neon/staging-approval-results.json',JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report));
}catch{console.error('Staging approval check failed; secret values withheld.');process.exitCode=1;}
finally{if(db)await db.end().catch(()=>{});}
