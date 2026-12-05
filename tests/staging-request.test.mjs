import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './helpers.mjs';

test('security wrapper accepts a framework request from a different fetch implementation',async()=>{
  const f=fixture();
  const native=f.request('/api/auth/login-patients','POST',{tc:'00000000000',password:'synthetic-password'});
  const frameworkRequest={url:native.url,method:native.method,headers:native.headers,clone:()=>native.clone()};
  const response=await f.route('/api/auth/login-patients','POST')(frameworkRequest);
  assert.equal(response.status,200);
  assert.equal((await response.json()).user.role,'PATIENT');
  assert.equal(f.state.sessions.size,1);
});

test('doctor approval keeps the hospital foreign key, name and canonical city consistent',async()=>{
  const f=fixture();await f.login('ADMIN');
  const query=f.pool.query.bind(f.pool);let parameters;
  f.pool.query=async(sql,args)=>{
    if(sql.includes('SELECT name, city FROM hospitals'))return {rows:[{name:'SYNTHETIC HOSPITAL',city:'ANKARA'}]};
    if(sql.includes('UPDATE doctors')) {parameters=args;return {rows:[{id:2,status:'ACTIVE'}]};}
    return query(sql,args);
  };
  const response=await f.route('/api/admin/doctors','PUT')(f.request('/api/admin/doctors','PUT',{doctorId:2,hospitalId:3,city:'UNTRUSTED CITY'}));
  assert.equal(response.status,200);
  assert.deepEqual([...parameters],['SYNTHETIC HOSPITAL','ANKARA','2','3']);
});
