'use strict';
const byId=id=>document.getElementById(id),app=byId('app'),panel=byId('panel'),art=byId('vehicle').innerHTML;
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

const q=new URLSearchParams(location.search),supported=['2','3'],all=['1','2','3','4','5','6'];
const msk=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow'}).format(new Date());
let route=all.includes(q.get('m'))?q.get('m'):'2',date=msk(),tday=msk(),next=addDay(tday,1);
let db={points:{}},runs=[],loaded=false,admin=false,mode='trip',query='',tmp='',tab='all',back=null,selection=[],draftNotes={},label='',cur=null,sequence=0,selected='',timer=null,loading=false;
const draftKey=()=> 'kmz.draft.1.'+route+'.'+date;
const trip=()=>cur,dir=()=>db.points[route]||[],enabled=()=>supported.includes(route);
const active=r=>!r.revoked&&r.expires>Date.now();
const byDate=(m,d)=>runs.filter(r=>r.route===m&&r.date===d&&active(r));
const pickDay=(items,today,chosen)=>items.filter(r=>active(r)&&r.date>=today&&(!chosen||r.route===chosen)).sort((a,b)=>a.date.localeCompare(b.date)||b.created-a.created)[0];
const when=x=>new Date(x).toLocaleString('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Moscow'})+' МСК';
const eraseSecrets=()=>{try{sessionStorage.removeItem('kmz_pass');for(const k of Object.keys(localStorage))if(/^kmz_cache_v2_.*_admin$/.test(k))localStorage.removeItem(k)}catch{}};
async function api(path,data,method=data?'POST':'GET'){
  const c=new AbortController(),tm=setTimeout(()=>c.abort(),23000);
  try{
    const res=await fetch('/api/'+path,{method,headers:{'content-type':'application/json'},body:data?JSON.stringify(data):undefined,cache:'no-store',signal:c.signal,redirect:'error'});
    if(res.status===401||res.status===403){login('Войдите в управление');throw Error('Требуется вход')}
    const json=await res.json();
    if(!res.ok)throw Error(json.error||'Сервис не ответил');
    return json;
  }catch(err){
    if(err.name==='AbortError'||err instanceof TypeError||err instanceof SyntaxError)throw Error('Нет связи с сайтом. Повторите попытку.');
    throw err;
  }finally{clearTimeout(tm)}
}
function clean(){
  clearInterval(timer);sequence++;loaded=false;loading=false;admin=false;db={points:{}};runs=[];cur=null;selection=[];query='';dismiss();panel.replaceChildren();eraseSecrets();
}
function login(message=''){
  clean();
  app.innerHTML='<form class="message stack" id="signin"><img src="brand.svg" class="brandKmz" alt="КМЗ №1"><h1>Маршруты</h1><label class="field">Пароль управления<input id="password" type="password" required name="password" autocomplete="current-password"></label><label class="fl"><input type="checkbox" id="remember" checked>Запомнить это устройство</label><div role="status" class="help" id="warning">'+E(message)+'</div><button class="btn solid" type="submit">Войти</button></form>';
  byId('signin').onsubmit=async e=>{
    e.preventDefault();const b=e.target.querySelector('button');b.disabled=true;
    try{const out=await api('auth',{pass:byId('password').value,remember:byId('remember').checked});
      if(!out.ok)throw Error('Пароль не подошёл. Проверьте ввод.');
      byId('password').value='';try{localStorage.removeItem('kmz_k')}catch{}
      await start(true);
    }catch(e){if(byId('warning'))byId('warning').textContent=e.message}finally{b.disabled=false}
  }
}
function errorPage(message){
  dismiss();app.innerHTML='<div class="message"><img class="brandKmz" src="brand.svg" alt="КМЗ №1"><h2>Маршруты</h2><p>'+E(message)+'</p>'+button('Обновить','reload','reset','solid full')+'</div>';
}
async function loadRuns(){
  const lists=await Promise.all(supported.map(m=>api('dispatch?route='+m+'&brief=1')));
  runs=lists.flatMap(x=>x.runs).sort((a,b)=>b.date.localeCompare(a.date)||b.created-a.created);
}
function stopData(s){
  let url='',more='';
  for(const v of [s.url,s.url2]){
    try{const u=new URL(v);
      if(u.protocol!=='https:'||u.username||u.password||!/^(?:www\.)?(?:yandex\.(?:ru|com|com\.tr|kz|by)|ya\.ru|2gis\.(?:ru|com|kz))$/i.test(u.hostname))continue;
      if(/2gis/i.test(u.hostname)){more=u.href;continue}
      if(!url)url=u.href;
    }catch{}
  }
  if(!url&&Number.isFinite(s.lat)&&Number.isFinite(s.lon))url='https://yandex.ru/maps/?rtext=~'+s.lat+','+s.lon+'&rtt=auto';
  return {...s,n:s.name||'Без названия',url:url||more,alias:/орлова/i.test(s.name)?'Мамбетов':''};
}
async function loadDirectory(m){
  const response=await api('route?m='+m);
  return {points:response.stops.map(stopData),day:response.day};
}
function makeRun(data){
  let r={...data,state:active(data)?'issued':'past',stops:[],marks:{},why:{},points:data.rows.map(stopData)};
  data.rows.forEach((s,i)=>{r.stops.push(i);if(s.status?.state==='done')r.marks[i]='ok';if(s.status?.state==='failed'){r.marks[i]='no';r.why[i]=s.status.reason}});
  return r;
}
function getDraft(day){
  let saved=null;try{saved=JSON.parse(localStorage.getItem(draftKey()))}catch{}
  let ids=saved?.ids||((day?.date===date&&Array.isArray(day.ids))?day.ids:[]);
  if(!enabled()||!ids.length)return null;
  const stops=ids.map(id=>dir().findIndex(s=>s.id===id));
  if(stops.includes(-1)||new Set(stops).size!==stops.length){
    toast('Справочник изменился. Проверьте состав черновика.');return null;
  }
  draftNotes=saved?.notes||{};label=saved?.label||'';
  return {state:'draft',marks:{},stops};
}
function saveDraft(){
  cur=selection.length?{stops:[...selection],state:'draft',marks:{}}:null;
  try{localStorage.setItem(draftKey(),JSON.stringify({ids:selection.map(i=>dir()[i].id),notes:draftNotes,label}))}
  catch{toast('Черновик останется только в этой вкладке')}
  mode=cur?'trip':'all';query='';render();
}
async function go(m,d,id='',forceNew=false){
  if(!admin||!all.includes(String(m)))return;
  dismiss();menuClose();clearInterval(timer);const version=++sequence;
  route=String(m);date=d;query='';cur=null;selected='';selection=[];draftNotes={};label='';loading=true;
  history.replaceState(null,'','./office.html?m='+route);
  app.innerHTML=nav()+'<main><div class="sheet">'+pagebar()+'<div class="blank">Открываю '+E(rname(route))+' · '+E(fmt(date))+'…</div></div></main>';
  const row=id?runs.find(r=>r.id===id&&r.route===route):byDate(route,date)[0];
  try{
    const [info,details]=await Promise.all([loadDirectory(route),row?api('dispatch?id='+row.id):Promise.resolve(null)]);
    if(version!==sequence)return;
    db.points[route]=info.points;
    cur=details?makeRun(details):getDraft(info.day);selected=details?.id||'';
    mode=cur?'trip':'all';loading=false;render();window.scrollTo(0,0);
    if(forceNew&&!cur&&enabled())build();
    if(id&&cur?.state==='past')statusPanel();
  }catch(e){if(version===sequence&&admin){loading=false;errorPage(e.message)}}
}
async function start(signed=false){
  try{
    let old='';try{old=sessionStorage.getItem('kmz_pass')||''}catch{}
    let access=await api('access');
    if(!access.admin&&old&&!q.has("login")){const migrated=await api('auth',{pass:old,remember:true});if(migrated.ok)access=await api('access')}
    eraseSecrets();
    if(!access.admin){
      if(signed){login('Разрешите cookie для сохранения входа в этом браузере.');return}
      let key=false;try{key=!!localStorage.getItem('kmz_k')}catch{}
      if(key&&!q.has('login')){location.replace('./?view=1&m='+route);return}
      login();return;
    }
    admin=true;app.innerHTML='<section class="message"><img class="brandKmz" src="brand.svg" alt="КМЗ №1"><h2>Загружаю рейсы…</h2></section>';
    await loadRuns();loaded=true;
    const first=pickDay(runs,tday,all.includes(q.get('m'))?q.get('m'):null);
    if(first)route=first.route;
    await go(route,first?.date||tday);
    if(!q.has('m'))history.replaceState(null,'','./office.html');
    if(admin&&q.get('devices')==='1')account();
  }catch(e){errorPage(e.message)}
}
function tags(i,r=trip()){
  const m=r?.marks[i],p=r?.points?.[i]||dir()[i],n=r?.state==='draft'?draftNotes[p?.id]:p;
  return (n?.exchange?tag('Обмен','info','swap'):'')+(n?.papers>1?tag(n.papers+' накл.','warn'):'')+(m?m==='ok'?tag('Сдано','','check'):tag('Не сдано','bad'):'');
}

let toastTimer;
function toast(v){let t=byId('toast');(panel.open?panel:document.body).append(t);t.textContent=v;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{t.textContent=''},3200)}
function nav(){return '<div class="veil" data-a="menu"></div><aside><div class="logo">'+logo+'<div class="brand flex">Маршруты<small>КМЗ №1</small></div><span class="mobile">'+icon('close','Закрыть меню','menu')+'</span></div><div class="eyebrow">Направления</div>'+[1,2,3,4,5,6].map(n=>'<button class="route '+(n==route?'cur':'')+'" data-a="route" data-v="'+n+'"><span>'+n+'</span>'+rname(n)+(byDate(String(n),date).length?'<span class="indicator" title="Есть рейс"></span>':'')+'</button>').join('')+'<div class="sep"></div><button class="nav" data-a="history">'+I('clock')+'История рейсов</button><button class="nav" data-a="newdate">'+I('plus')+'Новый рейс</button><button class="nav" data-a="guide">'+I('edit')+'Справочник</button><div class="sidepad"></div><button class="who bare" data-a="account"><span class="avatar">ЕП</span><span class="flex"><strong>Евгений</strong><small>Вход и устройства</small></span>'+I('right')+'</button></aside>'}
function pagebar(){return '<div class="pagebar between"><div class="fl barTitle"><span class="mobile">'+icon('menu','Открыть меню','menu')+'</span><h1>'+rname(route)+'</h1></div><div class="daybar">'+[[tday,'Сегодня'],[next,'Завтра']].map(([d,t])=>'<button class="pick '+(d===date?'cur':'')+'" data-a="date" data-v="'+d+'">'+t+'<span>'+day(d).getDate()+'</span></button>').join('')+'<button class="pick cal '+([tday,next].includes(date)?'':'cur')+'" aria-label="Выбрать дату" data-a="calendar">'+I('calendar')+'</button></div></div>'}
function hero(){if(!enabled())return '<section class="hero">'+art+'<div class="narrative">'+tag('Справочник')+'<h2>'+plural(dir().length)+'</h2><p>'+rname(route)+'</p><div class="actions">'+button('Изменить точки','guide','edit','solid')+'</div></div></section>';
let r=trip(),isLink=r?.state==='issued',draft=r?.state==='draft',past=r?.state==='past',done=r?stats(r)[0]:0;
let badge=isLink?'<span class="chip">Ссылка действует</span>':tag(draft?'Черновик':past?'Рейс завершён':'Рейса пока нет');
let first=isLink?button('Ссылка водителю','link','link','solid'):draft?button('Продолжить сборку','build','edit','solid'):past?button('Смотреть итоги','status','track','solid'):button('Выбрать точки','build','plus','solid');
let second=isLink?button('Ход рейса','status','track'):draft?button('Проверить рейс','review','list'):past?'':button('Вставить список','paste','file');
return '<section class="hero">'+art+'<div class="narrative">'+badge+'<h2>'+cap(fmt(date))+'</h2><p>'+weekday(date)+(isLink&&byDate(route,date).length>1?'<i></i>№ '+E(r.code):'')+(r?'<i></i>'+plural(r.stops.length)+(isLink&&done?'<i></i>Сдано '+done:''):'<i></i>'+rname(route))+'</p><div class="actions">'+first+second+'</div></div></section>'}
const search=(id,value='',label='Поиск по всем маршрутам')=>'<label class="search">'+I('search')+'<input type="search" id="'+id+'" aria-label="'+label+'" placeholder="'+label+'" value="'+E(value)+'" autocomplete="off">'+(id==='q'?'<kbd>/</kbd>':'')+'</label>';
function row(i,k,a='point',r=trip()){
let p=r?.points?.[i]||dir()[i],m=r?.marks[i],extra=tags(i,r);
return '<button class="row" data-a="'+a+'" data-v="'+i+'"><span class="num '+(m?m==='ok'?'ok':'fail':k===0&&mode==='trip'?'first':'')+'">'+(m?I(m==='ok'?'check':'close'):k+1)+'</span><div class="flex"><div class="title">'+E(p.n)+'</div>'+(p.addr?'<div class="subtitle">'+E(p.addr)+'</div>':'')+(m==='no'&&r.why?.[i]?'<div class="subtitle red" style="overflow-wrap:anywhere">'+E(r.why[i])+'</div>':'')+'<div class="mobnum">'+extra+'</div></div><div class="tags">'+extra+'</div><span class="arrow">'+I('right')+'</span></button>'}
const empty=(ti,sub,btn='',ic='search')=>'<div class="blank"><div class="big">'+I(ic)+'</div><h3>'+ti+'</h3><p>'+sub+'</p>'+btn+'</div>';
function listRows(){let r=trip(),ids=mode==='trip'?r?.stops||[]:dir().map((_,i)=>i);
const inRun=mode==='trip', items=inRun&&r?.points?r.points:dir();
let rows=ids.map((i,k)=>searchMatch(items[i],query)?row(i,k,'point',inRun||r?.state==='draft'?r:null):'').join('');
let cross=mode==='trip'&&query&&dir().some((p,i)=>!(r?.points?r.points.some(x=>x.id===p.id):ids.includes(i))&&searchMatch(p,query));
let box=byId('rows');if(!box)return;
box.innerHTML=rows||(query?empty('В этом списке ничего нет',cross?'Есть совпадения в справочнике маршрута.':'Попробуйте фамилию или улицу.',cross?button('Искать во всех точках','allfound','search'):button('Сбросить поиск','clear','close')):empty('Нет выбранных точек','Добавьте остановки из справочника.',button('Выбрать точки','build','plus'),'list'));
if(rows&&cross)box.innerHTML+='<div class="mid" style="padding:10px">'+button('Ещё совпадения в справочнике','allfound','search','text')+'</div>';if(norm(query).length>=2){let rest=Object.keys(db.points).filter(n=>n!==route&&db.points[n].some(p=>searchMatch(p,query)));if(rest.length)box.innerHTML+='<div class="box"><b>В других направлениях</b><div class="fl wrap" style="margin-top:12px">'+rest.map(n=>button(rname(n)+' · '+db.points[n].filter(p=>searchMatch(p,query)).length,'otherroute','search','mini',n)).join('')+'</div></div>'}}
function menuClose(){document.body.classList.remove('menuopen')}
function headerTabs(){let r=trip();return '<div class="tabsbox"><div class="tabs">'+(r?'<button class="bare tab '+(mode==='trip'?'cur':'')+'" data-a="tab" data-v="trip">'+(r.state==='draft'?'В черновике':'В рейсе')+'<span class="count">'+r.stops.length+'</span></button>':'')+'<button class="bare tab '+(mode==='all'?'cur':'')+'" data-a="tab" data-v="all">Все точки <span class="count">'+dir().length+'</span></button></div>'+search('q',query)+'</div>'}

function otherDay(){
  const others=byDate(route,date).filter(x=>x.id!==selected);
  const option=!cur?pickDay(runs,tday,route):others[0];
  if(!option)return '';
  return '<button class="dateNote card bare" data-a="historygo" data-v="'+E(option.id)+'"><span class="nmark">'+I('calendar')+'</span><span class="flex"><b>'+(cur?'Другой рейс на ':'Есть рейс на ')+fmt(option.date)+'</b><div class="subtitle">'+plural(option.count)+' · '+E(option.label||option.code)+'</div></span>'+I('right')+'</button>';
}
function render(){
  if(!admin)return;
  menuClose();if(!cur)mode='all';
  app.innerHTML=nav()+'<main><div class="sheet">'+pagebar()+hero()+otherDay()+headerTabs()+'<section id="rows" aria-label="Список точек" class="card list '+(mode==='trip'?'intrip':'')+'"></section><div class="footer">'+(cur?.state==='draft'?'Черновик на этом устройстве':'КМЗ №1 · Маршруты')+'</div></div></main>';listRows();
}
function dismiss(){clearInterval(timer);panel.classList.remove('drvmodal');document.body.append(byId('toast'));if(panel.open)panel.close();back=null;panel.replaceChildren()}
function show(title,html,foot='',fn=null){clearInterval(timer);if(!admin)return;menuClose();back=fn;document.body.append(byId('toast'));byId('toast').textContent='';panel.innerHTML='<div class="hd">'+(fn?icon('left','Назад','back'):'')+'<h2 id="pTitle">'+title+'</h2>'+icon('close','Закрыть','dismiss')+'</div><div class="body">'+html+'</div>'+(foot?'<div class="foot">'+foot+'</div>':'');if(!panel.open)panel.showModal();panel.querySelector('.body').scrollTop=0}
function menuRow(ico,title,text,a,v=''){return '<button class="menurow" data-a="'+a+'" data-v="'+E(v)+'"><span class="nmark">'+I(ico)+'</span><span class="flex"><div class="title">'+E(title)+'</div><div class="subtitle">'+E(text)+'</div></span>'+I('right')+'</button>'}
function chooseDate(newrun=false){let suggested=newrun?(date<tday?tday:trip()?.state==='issued'?addDay(date,1):date):date;show(newrun?'Новый рейс':'Дата рейса','<div class="stack"><label class="field">Направление<select id="routeChoice">'+(newrun?supported:all).map(n=>'<option value="'+n+'" '+(n===route?'selected':'')+'>'+rname(n)+'</option>').join('')+'</select></label><label class="field">Дата доставки<input type="date" id="dayChoice" required value="'+suggested+'"></label><p class="help">Для передачи водителю доступны Краснодар 2 и 3. Если рейс уже есть, откроется он.</p></div>',button('Открыть','choose','right','solid full'))}
function addDay(d,n){let t=day(d);t.setDate(t.getDate()+n);return [t.getFullYear(),String(t.getMonth()+1).padStart(2,'0'),String(t.getDate()).padStart(2,'0')].join('-')}


function request(fn){return (...args)=>Promise.resolve().then(()=>fn(...args)).catch(e=>{if(admin)toast(e.message||'Повторите попытку')})}
async function account(){
  const {devices}=await api('devices');
  show('Вход и устройства','<div class="stack"><p class="help">На каждом устройстве вход сохраняется отдельно. При потере телефона завершите его сеанс здесь.</p>'+devices.map(d=>'<div class="box"><b>'+E(d.name)+(d.current?' · Здесь':'')+'</b><div class="subtitle">Вход '+when(d.created)+'</div><div class="subtitle">'+(d.remember?'До '+new Date(d.expires).toLocaleDateString('ru-RU',{timeZone:'Europe/Moscow'}):'До закрытия браузера, максимум сутки')+'</div>'+button(d.current?'Выйти здесь':'Завершить вход','logoutDevice','out','mini text',d.id)+'</div>').join('')+'</div>');
}
function confirmDevice(id){
  show('Завершить вход?','<p>При следующем открытии на выбранном устройстве потребуется пароль. Водительские ссылки сохранятся.</p>',button('Отмена','back')+button('Завершить вход','kill','out','solid',id),request(account));
}
async function historyPanel(){
  show('История рейсов','<p class="help">Проверяю ссылки…</p>');
  const box=panel.querySelector('.help');await loadRuns();if(!box?.isConnected)return;
  const drafts=[];
  try{for(const k of Object.keys(localStorage)){
    const m=k.match(/^kmz\.draft\.1\.([23])\.(\d{4}-\d{2}-\d{2})$/);
    if(!m||byDate(m[1],m[2]).length)continue;
    const d=JSON.parse(localStorage.getItem(k));if(d?.ids?.length)drafts.push(menuRow('edit',rname(m[1])+' · '+fmt(m[2]),'Черновик · '+plural(d.ids.length),'draftgo',m[1]+'|'+m[2]));
  }}catch{}
  show('История рейсов','<div class="stack">'+drafts.join('')+(runs.map(r=>menuRow(active(r)?'link':'clock',rname(r.route)+' · '+fmt(r.date)+' · '+(r.label||'№ '+r.code),plural(r.count)+' · '+(r.revoked?'Отозван':active(r)?'Ссылка действует':'Срок истёк')+(r.created?' · '+when(r.created):''),'historygo',r.id)).join('')||'<p>Выданных ссылок пока нет</p>')+button('Найти по ссылке','lookup','search')+'</div>');
}
function attachLink(id=''){
  show(id?'Сохранить старую ссылку':'Найти рейс','<div class="stack"><p class="help">'+(id?'Вставьте уже отправленную ссылку. Проверим номер рейса и сохраним её без замены.':'Вставьте ссылку водителя с этого сайта.')+'</p><label class="field">Ссылка водителю<input id="priorUrl" type="url" required autocomplete="off" placeholder="https://…"></label></div>',button(id?'Проверить и сохранить':'Найти','lookupGo','link','solid full',id),id?request(()=>openLink()):request(historyPanel));
}
async function findRun(id){
  let value;try{const u=new URL(byId('priorUrl').value.trim());if(u.origin!==location.origin||!/^\/driver(?:\.html)?$/.test(u.pathname))throw Error();value=new URLSearchParams(u.hash.slice(1)).get('t');if(!/^[\w-]{32}$/.test(value))throw Error()}catch{throw Error('Проверьте ссылку водителя')}
  let r=await api('dispatch-lookup',{token:value,id,remember:!!id});
  if(id)return openLink(value);
  runs=[r,...runs.filter(x=>x.id!==r.id)];await go(r.route,r.date,r.id);if(cur?.id===r.id)statusPanel();
}
const shareUrl=token=>{const u=new URL('./driver.html',location.href);u.hash='t='+encodeURIComponent(token);return u.href};
async function openLink(value){
  const r=trip();if(!r?.id||!active(r))throw Error('Нет действующей ссылки');
  const src=value||(await api('dispatch-link?id='+r.id)).token;
  if(cur!==r||!admin)return;
  const content='<div class="box"><span class="chip">Ссылка действует</span><h3>'+rname(route)+' · '+fmt(date)+'</h3><div class="subtitle">№ '+E(r.code)+' · '+plural(r.stops.length)+'</div><div class="subtitle">До '+when(r.expires)+'</div></div>';
  show('Ссылка водителю','<div class="stack">'+content+(src?
    '<div class="url"><input id="driverUrl" aria-label="Ссылка водителю" readonly value="'+E(shareUrl(src))+'"></div>'+button('Скопировать ссылку','copy','copy','solid full')+(navigator.share?button('Поделиться','send','out','full'):''):
    '<p class="help">Ссылка выдана до обновления. Она появится здесь после открытия водителем. Можно добавить её сейчас.</p>'+button('Добавить выданную ссылку','attach','link','solid full',r.id))+
    button('Глазами водителя','preview','eye','full')+menuRow('track','Ход рейса','Сдано '+stats(r)[0]+' из '+r.stops.length,'status')+
    '<details><summary>Управление доступом</summary>'+button('Отозвать ссылку','revoke','close','mini red',r.id)+'</details></div>');
}
async function copyLink(){
  const field=byId('driverUrl');field.focus();field.select();
  if(!cur||!active(cur))throw Error('Срок ссылки истёк');
  try{await navigator.clipboard.writeText(field.value)}catch{if(!document.execCommand('copy'))throw Error('Выделено. Выберите «Копировать»')}
  toast('Ссылка скопирована');
}
function point(i,fromStatus=false){
  const frozen=fromStatus||mode==='trip'&&cur?.points;
  const p=frozen?cur.points[i]:dir()[i],r=frozen||cur?.state==='draft'?cur:null;
  const pos=r?.stops.indexOf(i)??-1,info=r?.state==='draft'?draftNotes[p.id]:p;
  const message=[p.hours,info?.instructions,info?.exchange?'Обмен · '+info.exchange:'',p.note,r?.why?.[i]].filter(Boolean).join('\n');
  const controls=enabled()&&(!cur||cur.state==='draft')?button(pos>=0?'Убрать из черновика':'Добавить в рейс','chooseone',pos>=0?'close':'plus','solid full',i):button('Готово','dismiss','check','full');
  show('Карточка точки','<div class="stack"><div class="fl wrap">'+tag(pos>=0?'№ '+(pos+1)+' в рейсе':'Справочник')+tags(i,r)+'</div><h2>'+E(p.n)+'</h2><p class="muted">'+E(p.addr||'Адрес не заполнен')+'</p>'+(message?'<div class="box pre">'+E(message)+'</div>':'')+(p.url?'<a class="btn" href="'+E(p.url)+'" target="_blank" rel="noopener noreferrer">'+I('map')+'Яндекс Карты</a>':'')+(!frozen?button('Править в справочнике','editpoint','edit','text',i):'')+'</div>',controls,fromStatus?statusPanel:null);
}
function showPreview(draft=false){
  const r=cur;
  if(!r)return;
  const points=r.points||r.stops.map(i=>({...dir()[i],...draftNotes[dir()[i].id],hasPhoto:!!dir()[i].photo}));
  const stops=points.map(s=>({id:s.id,name:s.n,addr:s.addr,hours:s.hours,lat:s.lat,lon:s.lon,note:s.note,url:s.url,url2:s.url2,hasPhoto:s.hasPhoto,exchange:s.exchange,instructions:s.instructions,papers:s.papers}));
  const status=Object.fromEntries(points.map(p=>[p.id,p.status]));
  show('Глазами водителя','<iframe id="preview" title="Предпросмотр водителя" src="./driver.html?preview=1"></iframe>','',draft?()=>review():request(()=>openLink()));
  const frame=byId('preview');
  const send=data=>frame.contentWindow?.postMessage(data,location.origin);
  const receive=async e=>{
    if(!frame.isConnected||frame.contentWindow!==e.source||e.origin!==location.origin||!admin)return;
    if(e.data?.type==='kmz-driver-preview-ready')send({type:'kmz-driver-preview',data:{route,date,stops,status}});
    if(e.data?.type==='kmz-driver-preview-photo-request'){
      const id=e.data.id,p=points.find(s=>s.id===id);if(!p?.hasPhoto)return;
      try{
        const token=r.id?(await api('dispatch-link?id='+r.id)).token:'';
        const res=token?await fetch('/api/dispatch-photo?stop='+encodeURIComponent(id),{credentials:'omit',headers:{'x-run-token':token}}):p.photo?await fetch('/api/photo?id='+encodeURIComponent(p.photo)):null;
        if(!res?.ok)throw Error();send({type:'kmz-driver-preview-photo',id,photo:await res.blob()});
      }catch{send({type:'kmz-driver-preview-photo',id,photo:null})}
    }
  };
  window.addEventListener('message',receive);
  const obs=new MutationObserver(()=>{if(!frame.isConnected){obs.disconnect();window.removeEventListener('message',receive)}});
  obs.observe(panel,{childList:true,subtree:true});
}
async function refreshRun(){
  const id=selected;
  if(!admin||!id||loading||document.hidden)return;
  const r=await api('dispatch?id='+id);
  if(id!==selected||!admin)return;
  const updated=makeRun(r),changed=JSON.stringify(cur?.rows)!==JSON.stringify(r.rows)||cur?.state!==updated.state;
  if(!changed)return;
  cur=updated;render();
  if(panel.open&&byId('pTitle')?.textContent==='Ход рейса')statusPanel();
  else if(panel.open&&byId('driverUrl')&&!active(cur))dismiss();
}

function progress(r){const [a,b,c]=stats(r),n=r.stops.length;return '<div class="summary3">'+[[a,'Сдано'],[b,'Не сдано'],[c,'Осталось']].map(x=>'<div><b>'+x[0]+'</b><small>'+x[1]+'</small></div>').join('')+'</div><div class="linebar"><b style="width:'+a*100/n+'%"></b><i style="width:'+b*100/n+'%"></i></div>'}
const nextStop=r=>r.points.find((_,i)=>!r.marks[i]);
function statusPanel(){let r=trip();if(!r)return;let ids=r.stops,first=nextStop(r);let list=ids.map((i,k)=>{let status=r.marks[i];return tab==='all'||tab==='ok'&&status==='ok'||tab==='wait'&&!status||tab==='no'&&status&&status!=='ok'?row(i,k,'statpoint',r):''}).join('');
show(r.state==='past'?'Итоги рейса':'Ход рейса','<div class="box"><strong>'+rname(route)+' · '+fmt(date)+' · № '+E(r.code)+'</strong><div style="margin-top:15px">'+progress(r)+'</div><div class="help">'+(first!==undefined?'Следующая · '+E(first.n):'Все точки отмечены')+'</div></div><div class="fl section wrap" style="gap:5px">'+[['all','Все'],['wait','Осталось'],['ok','Сдано'],['no','Не сдано']].map(([v,n])=>button(n,'statfilter','','mini '+(tab===v?'solid':''),v)).join('')+'</div><div style="margin-top:10px">'+(list||empty('Здесь пока пусто','В этой группе нет точек.','','list'))+'</div>',r.state==='issued'?button('Вид водителя','driverstatus','eye')+button('Ссылка водителю','link','link','solid') :'');if(r.state==='issued')timer=setInterval(request(refreshRun),15000)}
function build(fresh=true){if(trip()&&trip().state!=='draft')return openLink();if(fresh){selection=[...(trip()?.stops||[])];tmp=''}
show('Выбор точек','<div class="toolbar"><p class="help" style="margin-bottom:11px">'+rname(route)+' · '+fmt(date)+' · по порядку развоза</p>'+search('buildQ',tmp,'Найти точку или улицу')+'<div class="between" style="margin-top:9px">'+button('Вставить список','paste','file','mini')+button('Снять выбор','none','','mini text')+'</div></div><div id="choices"></div>','<div style="width:100%" id="buildBottom"></div>');paintOptions()}
function paintOptions(){let c=byId('choices');if(!c)return;let text=dir().map((p,i)=>searchMatch(p,tmp)?'<button class="row" data-a="flip" data-v="'+i+'" aria-pressed="'+selection.includes(i)+'"><span class="check '+(selection.includes(i)?'yes':'')+'">'+(selection.includes(i)?I('check'):'')+'</span><div class="flex"><div class="title">'+E(p.n)+'</div>'+(p.addr?'<div class="subtitle">'+E(p.addr)+'</div>':'')+'</div></button>':'').join('');c.innerHTML=text||empty('Не найдено','Поищите по части названия.');byId('buildBottom').innerHTML=selection.length?button('Проверить рейс · '+selection.length,'review','list','solid full'):'<p class="help">Выберите хотя бы одну точку для проверки рейса.</p>'}
function flip(i){if(selection.includes(i))selection=selection.filter(x=>x!==i);else{selection.push(i);if(route==='2')selection.sort((a,b)=>a-b)}saveDraft();paintOptions()}
function paste(){selection=[...(trip()?.stops||[])];show('Вставить список','<div class="stack"><p class="help">По одной точке в строке. Совпадения проверим по справочнику и расставим по правилам маршрута.</p><label class="field">Названия точек<textarea rows="7" id="pasted" placeholder="Одна точка в строке"></textarea></label><label class="field">Или файл .txt<input type="file" accept="text/plain,.txt" id="uploadList"></label><div id="matchresult" class="help"></div></div>',button('Сверить со справочником','parse','search','solid full'),()=>build())}

function parsePaste(){
 const inputs=KMZPlan.parse(byId('pasted').value),points=dir();
 const matches=KMZPlan.match(inputs,points),bad=matches.filter(v=>['missing','ambiguous'].includes(v.state));
 if(!inputs.length||bad.length){byId('matchresult').innerHTML=bad.length?'<div class="box warn">'+bad.map(x=>E(x.row)+(x.state==='missing'?' · нет совпадения':' · несколько адресов')).join('<br>')+'</div>':'Вставьте список точек';return}
 const incoming=matches.filter(x=>x.state==='found').map(x=>x.stop);
 selection=[...new Set([...selection,...KMZPlan.orderImportedStops(route,points,incoming).map(p=>points.indexOf(p))])];
 if(route==='2')selection.sort((a,b)=>a-b);
 saveDraft();tmp='';build(false);toast('Выбрано · '+selection.length);
}
function noteCard(i){
 const p=dir()[i],n=draftNotes[p.id]||{},pos=panel.querySelector('.body').scrollTop;
 show('Для водителя','<div class="stack"><h3>'+E(p.n)+'</h3><p class="help">'+E(p.addr||'')+' · Только на '+fmt(date)+'</p><label class="field">Состав обмена<textarea id="dex" maxlength="450" rows="3">'+E(n.exchange)+'</textarea></label><label class="field">Количество накладных<input type="number" min="1" max="25" required id="dpk" value="'+E(n.papers||1)+'"></label><label class="field">Указание по выгрузке<textarea rows="3" id="din" maxlength="320">'+E(n.instructions)+'</textarea></label></div>',button('Сохранить','keepnote','check','solid full',i),()=>review(pos));
}
function keepNote(i){
 const p=dir()[i];if(!byId('dpk').reportValidity())return;
 draftNotes[p.id]={papers:Number(byId('dpk').value),exchange:byId('dex').value.trim(),instructions:byId('din').value.trim()};saveDraft();back();
}
function review(pos=0){
  if(cur?.state!=='draft')return;selection=[...cur.stops];
  const data=selection.map(i=>dir()[i]),ids=data.map(p=>p.id);
  let s=selection.map((i,k)=>'<div class="optrow"><div class="num">'+(k+1)+'</div><button class="flex bare pointbtn" data-a="notes" data-v="'+i+'"><b>'+E(dir()[i].n)+'</b><div class="subtitle">'+E(dir()[i].addr||'Без адреса')+'</div>'+tags(i)+'<small>'+E(draftNotes[dir()[i].id]?.instructions||'Пометка водителю')+'</small></button><div class="choice fl" style="gap:1px">'+(k?icon('up','Переместить выше','up',k):'')+(k<selection.length-1?icon('down','Переместить ниже','down',k):'')+icon('close','Убрать из черновика','remove',i)+'</div></div>').join('');
  show('Проверка рейса','<div class="box"><h3>'+rname(route)+' · '+fmt(date)+'</h3><p class="subtitle" id="mapinfo">'+plural(ids.length)+' · Проверяю адреса и фото…</p></div><div class="section stack">'+button('Глазами водителя','checkview','eye','full')+'<label class="field">Название рейса по желанию<input id="dlabel" maxlength="80" value="'+E(label)+'"></label><p class="help">Нажмите на точку, чтобы указать обмен, количество накладных или детали выгрузки.</p></div>'+s,button('Изменить','build','edit')+button('Создать ссылку','issue','link','solid'),()=>build());
  panel.querySelector('.body').scrollTop=pos;
  const status=byId('mapinfo'),b=panel.querySelector('[data-a="issue"]');b.disabled=true;
  api('dispatch-check',{route,ids}).then(d=>{
    if(!status.isConnected)return;
    if(d.rows.length!==ids.length||!d.rows.every((s,i)=>ids[i]===s.id))throw Error('Справочник изменился. Откройте заново.');
    const missing=d.rows.map((s,i)=>s.map?null:i+1).filter(Boolean);
    status.textContent=plural(ids.length)+' · '+(missing.length?'Без карты № '+missing.join(', '):'У всех есть навигация')+' · С фото '+d.rows.filter(s=>s.photo==='ok').length;
    b.disabled=false;
  }).catch(e=>status.textContent=e.message);
}
let issuing=false;
async function issue(b){
  if(issuing||!enabled()||cur?.state!=='draft'||!selection.length||!b.isConnected)return;
  const currentVersion=sequence;
  if(date<tday||date>addDay(tday,14))throw Error('Выберите сегодняшнюю дату или ближайшие 14 дней');
  const ids=selection.map(i=>dir()[i].id),notes=Object.fromEntries(ids.filter(id=>Object.hasOwn(draftNotes,id)).map(id=>[id,draftNotes[id]]));
  issuing=true;b.disabled=true;
  try{
    await loadRuns();if(!b.isConnected||currentVersion!==sequence)return;
    if(byDate(route,date).length){await go(route,date);toast('Уже есть рейс. Открыта действующая ссылка.');if(cur?.id)await openLink();return}
    const payload={route,date,label,ids,notes};
    const data=await api('dispatch',payload);if(currentVersion!==sequence)return;
    try{localStorage.removeItem(draftKey())}catch{}
    const record={...data,route,date,label,created:Date.now()};delete record.token;runs.unshift(record);
    cur=makeRun({...record,rows:selection.map(i=>({...dir()[i],...notes[dir()[i].id],hasPhoto:!!dir()[i].photo}))});
    selected=data.id;mode='trip';render();await openLink(data.token);
  }finally{issuing=false;b.disabled=false}
}
function footerMove(k,shift){let p=panel.querySelector('.body').scrollTop;selection=[...trip().stops];let j=k+shift;if(j<0||j>=selection.length)return;[selection[j],selection[k]]=[selection[k],selection[j]];saveDraft();review(p)}


function leave(){dismiss();render()}
let findTimer;
function fetchOthers(){
 clearTimeout(findTimer);if(norm(query).length<2)return;
 findTimer=setTimeout(async()=>{
   const current=route;const rest=all.filter(x=>x!==current&&!db.points[x]);
   await Promise.allSettled(rest.map(async m=>{const data=await loadDirectory(m);if(admin&&route===current)db.points[m]=data.points}));
   if(admin&&current===route&&query)listRows();
 },280)
}
document.addEventListener('click',request(async e=>{
 let a=e.target.closest('[data-a]');
 if(!a){if(e.target===panel&&e.clientX<panel.getBoundingClientRect().left)leave();return}
 let v=a.dataset.v,i=Number(v),cmd=a.dataset.a;
 if(cmd==='reload'){location.reload();return}
 if(!admin)return;
 switch(cmd){
 case 'dismiss':leave();break;
 case 'back':if(back)back();else leave();break;
 case 'menu':document.body.classList.toggle('menuopen');break;
 case 'route':await go(v,pickDay(runs,tday,v)?.date||tday);break;
 case 'otherroute':{let q=query;await go(v,date);mode='all';query=q;render();break}
 case 'date':await go(route,v);break;
 case 'calendar':chooseDate();break;
 case 'newdate':chooseDate(true);break;
 case 'choose':{let d=byId('dayChoice');if(!d.reportValidity())return;await go(byId('routeChoice').value,d.value,'',true);break}
 case 'history':await historyPanel();break;
 case 'historygo':{const r=runs.find(x=>x.id===v);if(r)await go(r.route,r.date,r.id);break}
 case 'draftgo':await go(...v.split('|'));break;
 case 'guide':location.assign('./?edit=1&m='+route);break;
 case 'editpoint':location.assign('./?edit=1&m='+route+'&point='+encodeURIComponent(dir()[i].id));break;
 case 'tab':mode=v;query='';render();break;
 case 'point':point(i);break;
 case 'allfound':mode='all';render();break;
 case 'clear':query='';byId('q').value='';listRows();byId('q').focus();break;
 case 'link':await openLink();break;
 case 'copy':await copyLink();break;
 case 'send':try{if(active(cur))await navigator.share({url:byId('driverUrl').value})}catch(e){if(e.name!=='AbortError')toast('Скопируйте ссылку вручную')}break;
 case 'lookup':attachLink();break;
 case 'attach':attachLink(v);break;
 case 'lookupGo':await findRun(v);break;
 case 'revoke':show('Отозвать ссылку?','<p>'+rname(route)+' · '+fmt(date)+' · № '+E(cur.code)+'</p><p class="section">Водитель потеряет доступ при следующем подключении. Новые отметки по этой ссылке сайт не примет.</p>',button('Отмена','back')+button('Отозвать ссылку','revokeYes','close','solid',v),request(()=>openLink()));break;
 case 'revokeYes':if(cur?.id===v){await api('dispatch?id='+v,null,'DELETE');await loadRuns();await go(route,date);toast('Ссылка отозвана')}break;
 case 'status':tab='all';statusPanel();await refreshRun();break;
 case 'statfilter':tab=v;statusPanel();break;
 case 'statpoint':point(i,true);break;
 case 'account':await account();break;
 case 'logoutDevice':confirmDevice(v);break;
 case 'kill':{const wasCurrent=(await api('devices')).devices.some(d=>d.id===v&&d.current);await api('devices?id='+v,null,'DELETE');if(wasCurrent)login('Вход завершён');else{await account();toast('Вход завершён')}break}
case 'chooseone':selection=[...(trip()?.stops||[])];flip(i);dismiss();break;
case 'build':build();break;
case 'none':selection=[];saveDraft();paintOptions();break;
case 'flip':flip(i);break;
case 'paste':paste();break;

case 'parse':parsePaste();break;
case 'review':review();break;
case 'up':footerMove(i,-1);break;
case 'down':footerMove(i,1);break;
case 'remove':{let scroll=panel.querySelector('.body').scrollTop;selection=selection.filter(n=>n!==i);saveDraft();if(!selection.length)build();else review(scroll);break}

 case 'notes':noteCard(i);break;
 case 'keepnote':keepNote(i);break;
 case 'issue':await issue(a);break;
 case 'checkview':showPreview(true);break;
 case 'preview':case 'driverstatus':showPreview();break;
 }
}));
document.addEventListener('change',request(async e=>{if(e.target.id==='uploadList'&&e.target.files.length){const f=e.target.files[0];if(f.size>250000)throw Error('Слишком большой список');const raw=await f.text();if(byId('pasted'))byId('pasted').value=raw}}));
document.addEventListener('input',e=>{
 if(e.target.id==='q'){query=e.target.value;listRows();fetchOthers()}
 if(e.target.id==='buildQ'){tmp=e.target.value;paintOptions()}
 if(e.target.id==='dlabel'){label=e.target.value;saveDraft()}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.open)menuClose();if(e.key==='/'&&!panel.open&&!e.target.matches('input,textarea')&&byId('q')){e.preventDefault();byId('q').focus()}});
panel.addEventListener('cancel',e=>{e.preventDefault();leave()});
async function checkSession(){
 if(!admin||document.hidden)return;
 try{
   const access=await api('access');
   if(!access.admin){login('Вход на этом устройстве завершён');return}
   if(loading||issuing||!loaded)return;
   const old=tday;tday=msk();next=addDay(tday,1);
   if(old!==tday&&!panel.open){await loadRuns();const pin=new URLSearchParams(location.search).get('m'),nearest=pickDay(runs,tday,pin);await go(nearest?.route||route,nearest?.date||tday);if(!pin)history.replaceState(null,'','./office.html');return}
   if(!panel.open&&cur?.id)await refreshRun();
   if(!panel.open&&!cur&&enabled()){
     await loadRuns();
     if(!cur&&!panel.open&&byDate(route,date).length)await go(route,date);
   }
 }catch{}
}
document.addEventListener('visibilitychange',checkSession);
window.addEventListener('pageshow',e=>{if(e.persisted)checkSession()});
setInterval(checkSession,45000);
navigator.serviceWorker?.register('./sw.js').catch(()=>{});
start();
