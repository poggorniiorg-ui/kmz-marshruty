import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeRunHandler} from './netlify/lib/runs.mjs';
import {randomBytes,createHash} from 'node:crypto';
const stores=new Map();
function getStore(n){
  if(!stores.has(n)) stores.set(n,new Map());
  const m=stores.get(n);
  return {get:async k=>structuredClone(m.get(k)),setJSON:async(k,v)=>m.set(k,structuredClone(v)),delete:async k=>m.delete(k),
    async *list({prefix}){yield {blobs:Array.from(m.keys()).filter(k=>k.startsWith(prefix)).map(key=>({key}))}}};
}
const src=(await readFile(new URL('./netlify/functions/api.mjs',import.meta.url),'utf8')).replace(/^import \{ (getStore|makeRunHandler) .*$/gm,'').replace('export const config','const config').replace('export default async','return async').replace("import { randomBytes, timingSafeEqual, createHash } from 'node:crypto';",'');
const {timingSafeEqual}=await import('node:crypto');
const api=Function('getStore','makeRunHandler','createHash','randomBytes','timingSafeEqual',src)(getStore,makeRunHandler,createHash,randomBytes,timingSafeEqual);
const origin='https://office.example.test';
const request=(path,cookie='',body,opts={})=>api(new Request(origin+'/api/'+path,{method:opts.method||(body?'POST':'GET'),headers:{origin,cookie,...opts.headers},body:body?JSON.stringify(body):undefined}));
const pass=randomBytes(18).toString('hex');
process.env.ADMIN_PASS=pass;
const signin=async(remember=true)=>{
 const r=await request('auth','',{pass,remember});
 const header=r.headers.get('set-cookie');
 assert.ok(header.includes('HttpOnly; Secure; SameSite=Lax'));
 assert.equal(header.includes('Max-Age=31536000'),remember);
 return header.split(';')[0];
};
test('Сохранение устройства и адресное завершение сеанса',async()=>{
 const a=await signin(),b=await signin(false);
 assert.equal((await (await request('access',a)).json()).admin,true);
 const list=(await (await request('devices',a)).json()).devices;
 assert.equal(list.length,2);
 assert.ok(!JSON.stringify(list).includes('verifier'));
 const id=list.find(d=>!d.current).id;
 assert.equal((await request('devices?id='+id,a,null,{method:'DELETE',headers:{origin:'https://other.example.test'}})).status,401);
 assert.equal((await request('devices?id='+id,a,null,{method:'DELETE'})).status,200);
 assert.equal((await request('devices',b)).status,401);
 assert.equal((await (await request('devices',a)).json()).devices.length,1);
 assert.equal((await request('logout',a,{})).status,200);
 assert.equal((await request('devices',a)).status,401);
});
test('Повтор ссылки, пометки, автономная очередь, конфликт и отзыв',async()=>{
 const cookie=await signin(),date=new Date().toISOString().slice(0,10);
 await getStore('kmz-routes').setJSON('route-2',{stops:[{id:'a',name:'A'},{id:'b',name:'B'}]});
 const issued=await (await request('dispatch',cookie,{route:'2',date,ids:['b','a'],notes:{b:{exchange:'Пример',papers:2}}})).json();
 const {token,id}=issued;
 assert.ok(token);
 const path='dispatch-link?id='+id;
 assert.equal((await request(path)).status,401);
 assert.equal((await (await request(path,cookie)).json()).token,token);
 const store=getStore('kmz-dispatches');assert.ok(!JSON.stringify(await store.get('link-'+id)).includes(token));
 await store.delete('link-'+id);
 assert.equal((await (await request(path,cookie)).json()).token,null);
 const data=await (await request('dispatch','',null,{headers:{'x-run-token':token}})).json();
 assert.equal((await (await request(path,cookie)).json()).token,token);
 assert.equal(data.stops[0].papers,2);assert.equal(data.stops[0].exchange,'Пример');
 assert.equal((await request('dispatch','',null,{headers:{'x-delivery':data.writePermit}})).status,404);
 const write=body=>request('dispatch-status','',body,{headers:{'x-delivery':data.writePermit}});
 const job={id:'b',op:randomBytes(16).toString('hex'),prior:null,state:'done'};
 const mark=await (await write(job)).json();assert.equal(mark.status.state,'done');
 assert.deepEqual(await (await write(job)).json(),mark);
 assert.equal((await write({...job,op:'b'.repeat(32)})).status,409);
 assert.equal((await write({...job,op:'c'.repeat(32),after:[job.op],state:'pending'})).status,200);
 await request('dispatch?id='+id,cookie,null,{method:'DELETE'});
 assert.equal((await write(job)).status,404);
 assert.equal((await request(path,cookie)).status,410);
});
test('Дата рейса, затем ближайшая будущая, запрет выбора отозванной ссылки',async()=>{
 const js=await readFile(new URL('./office.js',import.meta.url),'utf8');
 const pick=Function(js.match(/const active=r=>.*$/m)[0]+'\n'+js.match(/const pickDay=.*$/m)[0]+'\nreturn pickDay')();
 const days=['2026-12-11','2026-12-16','2026-12-14','2026-12-13'];
 const data=days.map((date,index)=>({date,expires:Date.now()+600000,route:index===3?'3':'2'}));
 assert.equal(pick(data,days[3]).date,days[3]);
 assert.equal(pick(data,days[3],'2').date,days[2]);
 data[3].revoked=true;assert.equal(pick(data,days[3]).date,days[2]);
 data[2].expires=0;assert.equal(pick(data,days[3]).date,days[1]);
});
test('Следующая точка из выданного рейса, даже если справочник начинается с другой',async()=>{
 const js=await readFile(new URL('./office.js',import.meta.url),'utf8');
 const next=Function(js.match(/const nextStop=.*$/m)[0]+'\nreturn nextStop')();
 const r={points:[{id:'c',n:'Третья'},{id:'a',n:'Первая'},{id:'f',n:'Шестая'}],marks:{}};
 assert.equal(next(r).id,'c');
 r.marks[0]='ok';assert.equal(next(r).id,'a');
 r.marks[1]='no';assert.equal(next(r).id,'f');
 r.marks[2]='ok';assert.equal(next(r),undefined);
});
