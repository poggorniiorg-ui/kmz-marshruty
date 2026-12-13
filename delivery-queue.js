/* Очередь одной ссылки. Данные рейса читаются только при наличии ключа из ссылки.
   Фоновая отправка получает отдельное разрешение только на отметки. */
(() => {
  const enc=new TextEncoder(), dec=new TextDecoder();
  const hex=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('');
  const rand=()=>hex(crypto.getRandomValues(new Uint8Array(16)));
  const digest=async value=>crypto.subtle.digest('SHA-256',enc.encode(value));
  async function pack(key,obj){
    const iv=crypto.getRandomValues(new Uint8Array(12));
    return {iv,data:await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify(obj)))};
  }
  async function unpack(key,v){
    return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:v.iv},key,v.data)));
  }
  let pending;
  function open(){
    if(!pending)pending=new Promise((resolve,reject)=>{
      const req=indexedDB.open('kmz-driver-1',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('data');
      req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
    }).catch(e=>{pending=null;throw e});
    return pending;
  }
  async function access(action,mode='readonly'){
    const db=await open();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('data',mode),s=tx.objectStore('data'),req=action(s);
      tx.oncomplete=()=>resolve(req?.result);
      tx.onerror=tx.onabort=()=>reject(tx.error||new Error('Хранилище недоступно'));
    });
  }
  const read=k=>access(s=>s.get(k)),put=(k,v)=>access(s=>s.put(v,k),'readwrite');
  const all=()=>access(s=>s.getAllKeys());
  const prefix=id=>'q/'+id+'/';
  const jobs=async id=>(await all()).filter(k=>k.startsWith(prefix(id)));
  async function remove(id){
    const keys=await jobs(id);
    await access(s=>{s.delete('r/'+id);for(const k of keys)s.delete(k)},'readwrite');
  }
  async function sweep(){
    for(const k of await all()){
      const row=await read(k);
      if(row?.expires<=Date.now())await access(s=>s.delete(k),'readwrite');
    }
  }
  const locked=(key,f)=>navigator.locks?.request?navigator.locks.request('kmz:'+key,f):f();
  async function connect(token){
    const id=hex(await digest(token)),rk='r/'+id;
    const key=await crypto.subtle.importKey('raw',await digest('offline/v1/'+token),'AES-GCM',false,['encrypt','decrypt']);
    return {
      id,
      async snapshot(d){await put(rk,{expires:d.expires,...await pack(key,d)})},
      async read(){
        const r=await read(rk);
        if(!r||r.expires<=Date.now())return null;
        return unpack(key,r);
      },
      async states(){
        const out=[];
        for (const k of await jobs(id)){
          const item=await read(k);
          if(!item||item.expires<=Date.now())continue;
          const data=await unpack(item.key,item);
          out.push({...data.body,blocked:item.blocked,ack:item.ack,conflict:item.conflict});
        }
        return out;
      },
      async prune(status){
        for (const k of await jobs(id))await locked(k,async()=>{
          const j=await read(k);
          if(!j?.ack)return;
          const {body}=await unpack(j.key,j),current=status[body.id];
          if(current?.op===j.op||current?.at>=j.ack.at)await access(s=>s.delete(k),'readwrite');
        });
      },
      async enqueue(route,stop,state,reason){
        const k=prefix(id)+stop;
        if(route.expires<=Date.now()||!route.writePermit?.startsWith(id+'.'))throw Error('refresh');
        await locked(k,async()=>{
          const old=await read(k),base=route.status[stop]||null,op=rand();
          const before=old?await unpack(old.key,old):null;
          const after=before?[...(before.body.after||[]),old.op].slice(-15):[];
          const prior=old?.blocked?old.conflict?.at||null:old?.ack?.at||before?.body.prior||base?.at||null;
          const body={id:stop,state,reason,op,prior,after};
          const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
          await put(k,{op,key,expires:route.expires,...await pack(key,{permit:route.writePermit,body})});
        });
      },
      discard:stop=>locked(prefix(id)+stop,()=>access(s=>s.delete(prefix(id)+stop),'readwrite')),
      clear:()=>remove(id)
    };
  }
  async function pushOne(k){
    const job=await read(k);
    if(!job||job.ack||job.blocked)return;
    const id=k.split('/')[1];
    if(job.expires<=Date.now()){await remove(id);return}
    const {permit,body}=await unpack(job.key,job);
    const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),10000);
    let res,data;
    try{
      res=await fetch(new URL('api/dispatch-status',self.location.href),{method:'POST',credentials:'omit',cache:'no-store',redirect:'error',signal:ctl.signal,
        headers:{'content-type':'application/json','x-delivery':permit},body:JSON.stringify(body)});
      data=await res.json();
    }finally{clearTimeout(timer)}
    if([401,403,404,410].includes(res.status)){await remove(id);return 'expired'}
    const change=res.status===409?{blocked:true,conflict:{at:data.current?.at||null,state:data.current?.state}}:
      res.ok&&data.status?.op===job.op?{ack:{op:job.op,at:data.status.at}}:null;
    if(!change)throw Error('Повторите попытку');
    await locked(k,async()=>{
      const current=await read(k);
      if(current?.op===job.op)await put(k,{...current,...change});
    });
  }
  async function flush(id){
    return locked('send/'+id,async()=>{
      for(const k of await jobs(id))if(await pushOne(k)==='expired')return 'expired';
      return 'sent';
    });
  }
  self.KMZQueue={connect,flush,sweep};
})();
