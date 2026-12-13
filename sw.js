/* Оболочка приложения. API, пароли и заголовки рейса не попадают в Cache Storage. */
importScripts('./delivery-queue.js');
const V='kmz-app-v28';
const SHELL=['./','./index.html','./manifest.json','./dispatch-admin.js','./plan-import.js','./office.html','./office.js','./brand.svg','./routes.css','./driver.html','./driver.js','./driver-screen.js','./delivery-queue.js'];
const paths=new Map(SHELL.map(k=>[new URL(k,self.registration.scope).pathname,k]));
for(const name of ['office','driver','index'])paths.set(new URL(name,self.registration.scope).pathname,'./'+name+'.html');
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(V);
 await cache.addAll(SHELL.map(k=>new Request(new URL(k,self.registration.scope),{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 await Promise.all((await caches.keys()).filter(k=>k.startsWith('kmz-app-')&&k!==V).map(k=>caches.delete(k)));
 await self.clients.claim();await KMZQueue.sweep().catch(()=>{});
})()));
self.addEventListener('fetch',e=>{
 const req=e.request,u=new URL(req.url);
 if(req.method!=='GET'||u.origin!==self.location.origin)return;
 if(u.pathname==='/api/photo'){
   e.respondWith((async()=>{
     const c=await caches.open('kmz-photos'),hit=await c.match(req);if(hit)return hit;
     const res=await fetch(req);if(res.ok)await c.put(req,res.clone()).catch(()=>{});return res;
   })());return;
 }
 if(u.pathname.startsWith('/api/'))return;
 const p=paths.get(u.pathname);if(!p)return;
 e.respondWith((async()=>{
   const cache=await caches.open(V);
   const hit=await cache.match(p);
   if(hit&&p!=='./'&&p!=='./index.html'&&p!=='./office.html'&&p!=='./office.js')return hit;
   const c=new AbortController(),tm=setTimeout(()=>c.abort(),3300);
   try{const r=await fetch(req,{signal:c.signal});return !r.ok&&hit?hit:r}
   catch{return hit||Response.error()}finally{clearTimeout(tm)}
 })())
});
self.addEventListener('sync',e=>{
 if(!/^kmz-[a-f0-9]{64}$/.test(e.tag))return;
 const run=e.tag.slice(4);
 e.waitUntil((async()=>{
   await KMZQueue.flush(run);
   for(const client of await self.clients.matchAll({type:'window'}))client.postMessage({type:'kmz-delivered',run});
 })());
});
