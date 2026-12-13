'use strict';
window.startDrive=()=>{
const glyph={
menu:'M3 6h18M3 12h18M3 18h18',close:'M6 6l12 12M6 18L18 6',right:'M9 5l7 7-7 7',left:'M15 5l-7 7 7 7',search:'M18 10.5A7.5 7.5 0 1 1 3 10.5a7.5 7.5 0 0 1 15 0M16 16l5 5',calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M3 10h18M8 3v4M16 3v4M8 14h1m3 0h1m3 0h1M8 17h1m3 0h1',link:'M10 13.5a5 5 0 0 0 7.3 0l3-3A5 5 0 0 0 13 3.6L11.6 5M14 10.5a5 5 0 0 0-7.3 0l-3 3A5 5 0 0 0 11 20.4l1.4-1.4',clock:'M3 5v5h5M3.4 10A9 9 0 1 1 4 16M12 7v5l3 2',copy:'M10 8h9q2 0 2 2v9q0 2-2 2h-9q-2 0-2-2v-9q0-2 2-2M15 5q0-2-2-2H5Q3 3 3 5v8q0 2 2 2',map:'M12 22S4 15 4 9a8 8 0 0 1 16 0c0 6-8 13-8 13ZM15 9a3 3 0 1 0-6 0 3 3 0 1 0 6 0',check:'M4 12l5 5L20 6',up:'M5 11l7-7 7 7M12 4v16',down:'M5 13l7 7 7-7M12 20V4',plus:'M12 5v14M5 12h14',swap:'M3 8h17l-4-4M21 16H4l4 4',list:'M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1',eye:'M2 12Q12-3 22 12Q12 27 2 12ZM15.5 12a3.5 3.5 0 1 0-7 0 3.5 3.5 0 1 0 7 0',person:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21v-2a8 6 0 0 1 16 0v2',device:'M5 3h14q2 0 2 2v10q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM8 21h8m-4-4v4',track:'M3 12h4l3-8 4 16 3-8h4',reset:'M3 5v6h6M3 11a9 9 0 1 1 2 7',out:'M10 4H5Q3 4 3 6v12q0 2 2 2h5M9 12h12m-5-5 5 5-5 5',truck:'M2 16V5h12v11M14 9h4l4 5v3h-2m-4 0H8M4 17H2v-1M8 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM20 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',edit:'M4 16 16 4a3 3 0 0 1 4 4L8 20l-5 1zM14 6l4 4',external:'M10 5H5a2 2 0 0 0-2 2v12q0 2 2 2h12q2 0 2-2v-5M14 3h7v7M21 3 10 14',file:'M14 3H6q-2 0-2 2v14q0 2 2 2h12q2 0 2-2V9l-6-6ZM14 3v6h6M8 13h8M8 17h6'};
const I=k=>'<svg aria-hidden="true" class="i" viewBox="0 0 24 24"><path d="'+glyph[k]+'"/></svg>',E=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const button=(name,cmd,icon='',cls='',val='')=>'<button type="button" class="btn '+cls+'" data-a="'+cmd+'" data-v="'+E(val)+'">'+(icon?I(icon):'')+name+'</button>';
const icon=(key,label,cmd,val='')=>'<button class="icon" aria-label="'+label+'" title="'+label+'" data-a="'+cmd+'" data-v="'+E(val)+'">'+I(key)+'</button>';
const logo='<img src="brand.svg" class="brandKmz" alt="КМЗ №1">';
const day=d=>new Date(d+'T12:00:00'),fmt=(d,opts={day:'numeric',month:'long'})=>day(d).toLocaleDateString('ru-RU',opts),cap=t=>t.charAt(0).toUpperCase()+t.slice(1),weekday=d=>cap(fmt(d,{weekday:'long'})),rname=r=>r=='6'?'Побережье':'Краснодар '+r;
const plural=n=>n+' '+([11,12,13,14].includes(n%100)?'точек':({1:'точка',2:'точки',3:'точки',4:'точки'}[n%10]||'точек'));
const norm=s=>String(s||'').toLowerCase().replace(/ё/g,'е').replace(/[^а-яa-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
const searchMatch=(p,s)=>norm(s).split(' ').every(k=>norm([p.n,p.addr,p.alias,p.note].join(' ')).includes(k));
const stats=r=>{let a=r.stops.filter(i=>r.marks[i]==='ok').length,b=r.stops.filter(i=>r.marks[i]&&r.marks[i]!=='ok').length;return [a,b,r.stops.length-a-b]};
const tag=(text,col='',sym='')=>'<span class="pill '+col+'">'+(sym?I(sym):'')+text+'</span>';

let activeDrive=false,driveBack='',dUn=null,dFilter='all',dQuery='',dShow=false,dFocus=null,lastMark=-Infinity;
let route,date,points=[],state,queue,localOnly=false,stale=false,posting=false,timer,stop=false,working=false,starting=true;
const trip=()=>state, dir=()=>points, exInfo={};
const stopFlag=i=>points[i]?.exchange?'Обмен':points[i]?.papers>1?points[i].papers+' накл.':'';
const byId=id=>document.getElementById(id),app=byId('app'),panel=byId('panel'),dArt=byId('night').innerHTML;
const msg=(text,retry=true)=>{
  app.innerHTML='<section class="message"><img class="brandKmz" src="brand.svg" alt="КМЗ №1"><h2>Рейс водителя</h2><p>'+E(text)+'</p>'+(retry?Dbtn('Повторить','reload','btn full solid','reset'):'')+'</section>';
};
function invalidate(){
  stop=true;activeDrive=false;model=null;points=[];state=null;dUn=null;clearTimeout(timer);
  if(panel.open)panel.close();if(byId('photoDialog').open)byId('photoDialog').close();
  for(const src of photoCache.values())if(src.startsWith('blob:'))URL.revokeObjectURL(src);
  photoCache.clear();queue?.clear().catch(()=>{});msg('Ссылка недоступна. Запросите актуальный рейс у диспетчера.',false);
}
function updateBanner(){
  const b=byId('dsync');if(!b)return;
  const conflict=state.blocks.findIndex(Boolean),n=state.waiting.filter(Boolean).length;
  let warning=preview?'Предпросмотр. Отметки отключены.':conflict!==-1?'У точки № '+(conflict+1)+' уже другая отметка. Сверьте результат.':
    n?(stale||!navigator.onLine?'На устройстве · ждут отправки '+n:'Отправка отметок · '+n):
    stale||!navigator.onLine?'Без связи · сохранённый рейс':localOnly?'Память устройства недоступна. Для отметок нужна связь.':'';
  b.innerHTML=E(warning)+(conflict!==-1?Dbtn('Сверить','resolve','','',conflict):!preview&&(n||stale)?Dbtn('Обновить','refresh'):'');
}
function hydrate(data,pending){
  route=String(data.route);date=data.date;model=data;model.status||={};
  points=data.stops.map((s,i)=>{
    if(s.exchange)exInfo[i]=[s.exchange];
    const url=yandexMap(s.url)||yandexMap(s.url2)||coordinatesMap(s.lat,s.lon);
    const more=[safeMap(s.url2),safeMap(s.url)].find(u=>u&&u!==url);
    return {...s,n:s.name||'Точка '+(i+1),url,more,alias:/орлова/i.test(s.name)?'Мамбетов':''};
  });
  let r={stops:points.map((_,i)=>i),marks:{},why:{},waiting:[],blocks:[]};
  for(const [i,s] of points.entries()){
    const item=pending.find(x=>x.id===s.id),base=data.status[s.id];
    const use=item&&(!item.ack||!base||base.at<=item.ack.at);
    const cur=use?item:base;
    if(item?.blocked)r.blocks[i]=item;
    if(use&&!item.ack)r.waiting[i]=true;
    if(cur?.state==='done')r.marks[i]='ok';
    if(cur?.state==='failed'){r.marks[i]='no';r.why[i]=cur.reason||''}
  }
  state=r;
}
async function refreshDisplay(focus=false){
  if(stop||!model)return;
  const waiting=queue?await queue.states().catch(()=>[]):[];
  if(stop||!model)return;
  const before=JSON.stringify([state?.marks,state?.why,state?.waiting,state?.blocks]);
  const prev=hereSafe();hydrate(model,waiting);
  if(focus||!activeDrive||dFocus===prev&&here()!==prev)dFocus=here();
  activeDrive=true;
  if(focus||!byId('dsync')||before!==JSON.stringify([state.marks,state.why,state.waiting,state.blocks])){
    if(!focus&&byId('dsync')&&before===JSON.stringify([state.marks,state.why,[],[]])){
      driveRows();updateBanner();
    }else if(!focus&&byId('dsync')&&document.activeElement?.id==='dq'){driveRows();updateBanner()}
    else drvPaint(focus?'top':'');
  }else updateBanner();
}
const hereSafe=()=>state?here():undefined;
const alarm=()=>{clearTimeout(timer);timer=setTimeout(invalidate,Math.max(0,model.expires-Date.now()))};
async function fetchLive(){
  const ctrl=new AbortController(),alarmId=setTimeout(()=>ctrl.abort(),8200);
  try{
    const res=await api('dispatch',{signal:ctrl.signal,credentials:'omit',redirect:'error'});
    if([401,403,404,410].includes(res.status)){invalidate();return}
    if(!res.ok)throw Error('network');
    const data=await res.json();
    if(!Array.isArray(data.stops)||!data.expires||!data.writePermit)throw Error('version');
    if(data.expires<=Date.now()){invalidate();return}
    if(stop)return;
    if(queue)try{await queue.snapshot(data);await queue.prune(data.status)}catch{localOnly=true}
    model=data;stale=false;alarm();await refreshDisplay();
  }finally{clearTimeout(alarmId)}
}
async function background(){
  if(!navigator.serviceWorker||!queue||stop)return;
  try{const reg=await navigator.serviceWorker.ready;await reg.sync?.register('kmz-'+queue.id)}catch{}
}
let rerun=false;
async function sync(reload=false){
  if(preview||stop||starting)return;
  if(working){rerun=true;return}working=true;
  try{
    if(model?.expires<=Date.now()){invalidate();return}
    if(!navigator.onLine)throw Error('offline');
    if(queue){
      const result=await KMZQueue.flush(queue.id);
      if(result==='expired'){invalidate();return}
      if(!stop)await refreshDisplay();
    }
    if(reload||stale)await fetchLive();
    stale=false;updateBanner();
  }catch{stale=true;updateBanner();if(queue&&state?.waiting.some(Boolean))background()}
  finally{working=false;if(rerun){rerun=false;sync(true)}}
}
async function dMark(i,val,why='',undo=false){
  if(posting||preview||stop||!activeDrive||!points[i])return;
  if(model.expires<=Date.now()){invalidate();return}
  posting=true;
  const line=byId('dsync');if(line)line.textContent='Сохраняю отметку…';
  const old=state.marks[i]||'',reason=state.why[i]||'',s=points[i];
  const kind=val==='ok'?'done':val==='no'?'failed':'pending';
  try{
    if(queue&&!localOnly)try{await queue.enqueue(model,s.id,kind,why)}
      catch{localOnly=true}
    if(!queue||localOnly){
      const response=await api('dispatch-status',{method:'POST',credentials:'omit',headers:{'content-type':'application/json'},body:JSON.stringify({id:s.id,state:kind,reason:why})});
      if([401,403,404,410].includes(response.status)){invalidate();return}
      if(!response.ok)throw Error('not saved');
      model.status[s.id]=(await response.json()).status;
    }
    if(stop)return;
    dUn=undo?null:{i,old,reason,label:(val?dstatName[val]:'Отметка снята')+' · '+s.n};
    dFilter='all';dQuery='';dShow=false;drvClose();report('');
    await refreshDisplay(true);
    if(undo||!val){dFocus=i;drvPaint('top')}
    if(queue&&!localOnly){background();sync(false)}
  }catch{
    let b=byId('dsync');if(panel.open)b=panel.querySelector('.error')||panel.querySelector('.body').appendChild(document.createElement('p'));
    if(b){if(panel.open)b.className='error';b.textContent='Отметка не сохранена. Проверьте связь и повторите.'}
  }finally{posting=false}
}
function attachExtras(){
  const s=points[dFocus];updateBanner();
  if(preview)app.querySelectorAll('[data-d="miss"],[data-d="done"],[data-d="clear"]').forEach(b=>b.disabled=true);
  if(!s)return;
  const btn=byId('photoStop');
  if(btn){
    btn.onclick=async()=>{
      btn.disabled=true;
      try{const url=await photoOf(s);if(btn.isConnected)showPhoto(s,url,btn)}
      catch{btn.textContent='Фото недоступно · повторить'}
      finally{btn.disabled=false}
    };
    photoOf(s).then(url=>{
      if(btn.isConnected){const img=new Image();img.alt='';img.src=url;img.onerror=()=>{img.remove();forgetPhoto(s,url)};btn.prepend(img)}
    }).catch(()=>{});
  }
}
async function boot(){
  panel.addEventListener('cancel',e=>{e.preventDefault();drvClose()});
  if(preview){
    if(parent===window)return msg('Откройте предпросмотр из окна проверки рейса.',false);
    window.addEventListener('message',event=>{
      if(event.origin!==origin||event.source!==parent)return;
      const m=event.data;
      if(m?.type==='kmz-driver-preview'&&!model&&['2','3'].includes(String(m.data?.route))&&Array.isArray(m.data?.stops)&&/^\d{4}-\d\d-\d\d$/.test(m.data.date)){
        hydrate({...m.data,status:m.data.status||{}},[]);activeDrive=true;dFocus=here();drvPaint('top');
      }else if(m?.type==='kmz-driver-preview-photo'){const f=previewLoads.get(m.id);if(f){previewLoads.delete(m.id);f(m.photo)}}
    });
    parent.postMessage({type:'kmz-driver-preview-ready'},origin);return;
  }
  if(!/^[a-zA-Z0-9_-]{32}$/.test(token))return msg('Откройте ссылку, которую прислал диспетчер.',false);
  navigator.serviceWorker?.register('./sw.js').catch(()=>{});
  try{queue=await KMZQueue.connect(token);await KMZQueue.sweep();const stored=await queue.read();
    if(stored&&stored.expires>Date.now()){model=stored;stale=true;alarm();await refreshDisplay(true)}
  }catch{queue=null;localOnly=true}
  try{if(!navigator.onLine)throw Error();await fetchLive()}
  catch{stale=true;if(!model&&!stop)msg('Нет сохранённого рейса. Для первого открытия нужна связь.');else updateBanner()}
  starting=false;
  if(!stop&&queue&&state?.waiting.some(Boolean)){background();sync()}
  addEventListener('beforeunload',e=>{if(posting){e.preventDefault();e.returnValue=''}});
  addEventListener('offline',()=>{stale=true;updateBanner()});
  addEventListener('online',()=>sync(true));
  addEventListener('pageshow',e=>{if(e.persisted)sync(true)});
  addEventListener('hashchange',()=>location.reload());
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync(true)});
  navigator.serviceWorker?.addEventListener('message',e=>{if(e.data?.run===queue?.id&&e.data?.type==='kmz-delivered')sync(true)});
  setInterval(()=>{if(navigator.onLine&&!stop&&(stale||state?.waiting.some(Boolean)))sync(true)},12000);
  setInterval(()=>{if(!document.hidden&&navigator.onLine&&!stop)sync(true)},45000);
}
const dvIcons={nav:'M4 10 21 3 14 21 11 13Z',info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5M12 8v.1',alert:'M12 7v6m0 4v.1M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0',flag:'M5 21V4q4-2 8 0t7 0v10q-4 2-8 0t-7 0'};
Object.assign(glyph,dvIcons);
const Dbtn=(label,act,cl='',g='',v='')=>'<button type="button" class="bare '+cl+'" data-d="'+act+'" data-v="'+E(v)+'">'+(g?I(g):'')+label+'</button>';
const dIcon=(title,act,g)=>'<button class="icon" aria-label="'+title+'" title="'+title+'" data-d="'+act+'">'+I(g)+'</button>';
const here=()=>trip().stops.find(i=>!trip().marks[i]);
const dstatName={ok:'Сдано',no:'Не сдано',wait:'Осталось',all:'Все точки'};
const dAddress=i=>dir()[i]?.addr||'Сверьте адрес с накладной';
function dProgress(){
let r=trip(),[a,b,c]=stats(r);
return '<div class="dstat">'+[['ok',a],['no',b],['wait',c]].map(([f,n])=>Dbtn('<b>'+n+'</b> '+dstatName[f],'filter','dvstatbtn '+(n?'is'+f:''),'',f)).join('')+'<div class="dsegments" aria-hidden="true">'+r.stops.map(i=>'<i class="'+(r.marks[i]||(i===dFocus?'here':''))+'"></i>').join('')+'</div></div>'}
function driveCard(){
let r=trip(),i=dFocus,p=dir()[i],res=r.marks[i],[a,b,c]=stats(r),why=r.why?.[i];
if(!p)return '<div class="dcard dcurr"><div class="dcongrats '+(b?'pending':'')+'">'+I(b?'flag':'check')+'</div><h2 class="dname">'+(b?'Все точки отмечены':'Рейс завершён')+'</h2><p>Сдано '+a+' из '+r.stops.length+(b?' · Не сдано '+b:'')+'</p>'+Dbtn(b?'Проверить несданные':'Посмотреть все точки','filter','btn full dmap '+(b?'honey':'solid'),'list',b?'no':'all')+'</div>';
let flag=stopFlag(i),note=[p.hours?'Приёмка · '+p.hours:'',p.instructions,p.note].filter(Boolean).join('\n'),ex=p.exchange;
let f=flag?(ex?Dbtn('Обмен '+I('right'),'exchange','pill warn','swap',i):tag(flag,'warn','file')):'';
return '<div class="dcard dcurr"><div class="markrow"><span class="dstep">Точка '+(r.stops.indexOf(i)+1)+' из '+r.stops.length+'</span><div class="flagset">'+f+'</div></div><h2 class="dname">'+E((p.n.length>=26&&p.n.includes(' · ')&&norm(p.addr).includes(norm(p.n.split(' · ')[1])))?p.n.split(' · ')[0]:p.n)+'</h2><p class="daddr">'+I('map')+E(dAddress(i))+'</p>'+
(res?'<div class="dnote '+(res==='no'?'miss':'')+'">'+I(res==='ok'?'check':'alert')+'<div><b>'+dstatName[res]+'</b>'+(why?' · '+E(why):'')+'</div></div>':'')+
(note?'<div class="dnote '+(p.papers>1||p.instructions?'high':'')+'">'+I('info')+'<div>'+E(note)+'</div></div>':'')+
(p.url?'<a class="btn honey full dmap" href="'+E(p.url)+'" rel="noopener noreferrer" target="_blank">'+I('nav')+'Открыть в Яндекс Картах'+I('external')+'</a>':'<p class="dnote">Нет метки. Уточните место выгрузки.</p>')+
(p.more?'<a class="btn text full" target="_blank" rel="noopener noreferrer" href="'+E(p.more)+'">Ещё карта</a>':'')+
(p.hasPhoto?'<button id="photoStop" class="btn photoButton">Фото выгрузки</button>':'')+
'<div class="dacts">'+(res==='ok'?Dbtn('Снять отметку','clear','btn','reset',i)+Dbtn('Не сдано','miss','btn fixbtn','close',i):Dbtn('Сдано','done','btn okbtn','check',i)+Dbtn(res?'Причина':'Не сдано','miss','btn fixbtn',res?'edit':'close',i))+'</div>'+
(res==='no'?Dbtn('Снять отметку','clear','dmore','',i):'')+
(i!==here()?Dbtn(here()===undefined?'К итогам рейса':'К следующей точке','next','btn text full drecover','right'):'')+'</div>'}
function driveRows(){
let r=trip(),list=byId('drows');if(!list)return;
let blocked=0;
let html=r.stops.map((i,k)=>{let p=dir()[i],m=r.marks[i],why=r.why?.[i],flag=stopFlag(i);if((dFilter!=='all'&&dFilter!==(m||'wait'))||!searchMatch(p,dQuery))return '';blocked++;
return Dbtn('<span class="dcounter '+(m||'')+'">'+(k+1)+'</span><span class="flex"><b>'+E(p.n)+'</b><small>'+E(dAddress(i))+'</small>'+(m?'<small class="'+(m==='ok'?'dgreen':'dred')+'">'+dstatName[m]+(why?' · '+E(why):'')+'</small>':'')+(r.waiting[i]?'<small class="queued">'+(r.blocks[i]?'Требуется сверка':'Ждёт отправки')+'</small>':'')+(flag?'<span class="dextra">'+E(flag)+'</span>':'')+'</span>'+I(m==='ok'?'check':'right'),'select','dstop '+(i===dFocus?'sel':''),'',i)}).join('');
list.innerHTML=html||'<div class="dvzero">'+(dQuery?'Таких точек нет':dFilter==='no'?'Несданных точек нет':dFilter==='ok'?'Пока нет сданных точек':'Остановок не осталось')+Dbtn('Все точки','resetfilter','btn text')+'</div>';byId('dtotal').textContent=blocked}
function driveList(){return '<div id="dlist" class="dcard dlist"><div class="dvlisthead"><h2>Все точки <em id="dtotal">'+trip().stops.length+'</em></h2>'+dIcon(dShow?'Закрыть поиск':'Найти точку','search',dShow?'close':'search')+'</div>'+(dFilter!=='all'?'<div class="dstate">'+Dbtn(dstatName[dFilter]+' '+I('close'),'resetfilter','btn mini')+'</div>':'')+(dShow?'<label class="search dlive">'+I('search')+'<input type="search" autocomplete="off" placeholder="Фамилия или улица" aria-label="Фамилия или улица" value="'+E(dQuery)+'" id="dq"></label>':'')+'<div class="dlrows" id="drows"></div></div>'}
function drvPaint(focus=''){
let r=trip(),[a,b,c]=stats(r),diff=here();
let top='<div class="driveHead"><div class="driveWrap"><div class="dwtop"><div class="dbadge">'+logo+'<span>'+(preview?'Просмотр':model.code?'Рейс № '+E(model.code):'Рейс водителя')+'</span></div>'+(driveBack?Dbtn('Вернуться','back','previewback','left'):Dbtn('Все точки','filter','dtoplist','list','all'))+'</div><div class="dwmain"><div><h1>'+rname(route)+'</h1><p>'+fmt(date)+' · '+fmt(date,{weekday:'long'})+'</p></div>'+dArt+'</div>'+dProgress()+'</div></div>';
let last=dUn?'<div class="driveUndo" role="status"><div>'+E(dUn.label)+'</div>'+Dbtn('Отменить','undo')+'</div>':'';
let issues=b&&dFocus!==undefined&&dFilter!=='no'?Dbtn('Не сдано · '+b+I('right'),'filter','callout','alert','no'):'';
let nextI=r.stops.find(x=>x!==dFocus&&!r.marks[x]);
let hint=nextI!==undefined?'<div class="dmute">Далее · № '+(r.stops.indexOf(nextI)+1)+'<b>'+E(dir()[nextI].n)+'</b></div>':'';
app.innerHTML='<div class="dv">'+top+'<div class="driveWrap dgrid"><div class="dstick" id="dcurrent"><div id="dsync" role="status"></div>'+driveCard()+last+issues+hint+'</div>'+driveList()+'</div><div class="dbtm">'+(preview?'Предпросмотр':model.expires?'Ссылка действует до '+new Date(model.expires).toLocaleString('ru-RU',{timeZone:'Europe/Moscow',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})+' МСК':'')+'</div>'+Dbtn(dFocus===undefined?'К итогам':'К точке '+(r.stops.indexOf(dFocus)+1),'upcard','btn solid dreturn','up')+'</div>';driveRows();attachExtras();
if(focus==='list'){byId('dlist').scrollIntoView({block:'nearest'});if(innerWidth<871)byId('dlist').scrollIntoView({block:'start'})}
if(focus==='top')window.scrollTo(0,0);
if(innerWidth>=871&&!dQuery){let wrap=byId('drows'),elem=wrap.querySelector('.sel');if(elem)wrap.scrollTop=Math.max(0,elem.getBoundingClientRect().top-wrap.getBoundingClientRect().top-22)}floatingBack()
}
function floatingBack(){if(!activeDrive)return;let b=app.querySelector('.dreturn');if(b)b.classList.toggle('show',innerWidth<871&&scrollY>420&&document.activeElement?.id!=='dq')}
window.addEventListener('scroll',floatingBack,{passive:true});window.addEventListener('focusin',floatingBack);
function drvClose(){if(panel.open)panel.close();panel.classList.remove('drvmodal')}
function dSheet(title,s,foot=''){drvClose();panel.classList.add('drvmodal');panel.innerHTML='<div class="hd"><h2 id="pTitle">'+title+'</h2>'+dIcon('Закрыть','cancel','close')+'</div><div class="body">'+s+'</div>'+(foot?'<div class="foot">'+foot+'</div>':'');panel.showModal()}
function dReason(i){let r=trip(),why=r.why?.[i]||'';dSheet('Не сдано','<div class="stack"><div class="dn">'+E(dir()[i].n)+'</div><div class="reuse">'+['Закрыто','Отказ','Нет на месте'].map(x=>Dbtn(x,'fill','btn','',x)).join('')+'</div><label class="field">Причина<textarea id="reason" maxlength="140" rows="3" placeholder="Выберите выше или напишите свою" required>'+E(why)+'</textarea></label></div>',Dbtn('Сохранить причину','save','btn solid full','check',i))}
document.addEventListener('click',e=>{
let target=e.target.closest('[data-d]');if(!target)return;if(target.dataset.d==='reload'){location.reload();return}if(!activeDrive)return;let v=target.dataset.v,i=Number(v),r=trip();
switch(target.dataset.d){
case 'refresh':sync(true);break;
case 'resolve':{
  const other=state.blocks[i]?.conflict?.state;
  if(!other)return;
  dSheet('Сверьте отметку','<div class="dn">'+E(points[i].n)+'</div><p class="section">С телефона · '+(dstatName[state.marks[i]]||'Без отметки')+'</p><p>На сайте · '+(other==='done'?'Сдано':other==='failed'?'Не сдано':'Без отметки')+'</p>',Dbtn('Оставить с сайта','server','btn','',i)+Dbtn('Отправить мою','mine','btn solid','',i));break}
case 'server':queue.discard(points[i].id).then(()=>{drvClose();dUn=null;sync(true)});break;
case 'mine':dMark(i,state.marks[i]||'',state.why[i]||'');break;
case 'cancel':drvClose();break;
case 'upcard':window.scrollTo(0,0);break;
case 'filter':dFilter=v;dShow=false;dQuery='';drvPaint('list');break;
case 'resetfilter':dFilter='all';dQuery='';dShow=false;drvPaint('list');break;
case 'select':dFocus=i;dShow=false;dFilter='all';dQuery='';drvPaint('top');break;
case 'search':dShow=!dShow;dQuery='';drvPaint('list');byId('dq')?.focus();break;
case 'next':dFocus=here();drvPaint('top');break;
case 'exchange':dSheet('Обмен на '+fmt(date),'<div class="dn">'+E(dir()[i].n)+'</div>'+exInfo[i].map(x=>'<div class="box" style="margin-top:12px">'+E(x)+'</div>').join(''),Dbtn('Готово','cancel','btn full solid','check'));break;
case 'done':if(e.timeStamp-lastMark<500)break;lastMark=e.timeStamp;dMark(i,'ok');break;
case 'miss':dReason(i);break;
case 'fill':byId('reason').value=v;byId('reason').setCustomValidity('');break;
case 'save':{let b=byId('reason');b.setCustomValidity(b.value.trim()?'':'Укажите причину');if(b.reportValidity())dMark(i,'no',b.value.trim());break}
case 'clear':dMark(i,'');break;
case 'undo':if(dUn){let {i,old,reason}=dUn;dMark(i,old,reason,true)}break;
}});
document.addEventListener('input',e=>{if(e.target.id==='dq'){dQuery=e.target.value;driveRows()}if(e.target.id==='reason')e.target.setCustomValidity('')});
boot().catch(()=>msg('Не удалось открыть рейс. Повторите попытку.'));
};
