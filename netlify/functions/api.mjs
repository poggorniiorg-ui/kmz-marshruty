import { getStore } from '@netlify/blobs';
import { randomBytes, timingSafeEqual, createHash } from 'node:crypto';
import { makeRunHandler } from '../lib/runs.mjs';

const handleDispatch = makeRunHandler(getStore);

/* Сервер приложения «Маршруты КМЗ №1».
   Разделы: /api/auth, /api/access, /api/keys, /api/route,
            /api/status, /api/visits, /api/photo, /api/resolve, /api/geocode
   Пароль редактирования — переменная окружения ADMIN_PASS. */

export const config = { path: "/api/*" };

/* Сайт-витрина живёт на GitHub Pages и обращается сюда с другого домена.
   Браузер такие запросы пропускает только с разрешением ниже. */
const ALLOWED_ORIGINS = [
  "https://poggorniiorg-ui.github.io"
];
const corsHeaders = (req) => {
  const o = req.headers.get("origin") || "";
  if (!ALLOWED_ORIGINS.includes(o)) return null;
  return {
    "access-control-allow-origin": o,
    "access-control-allow-methods": "GET,POST,DELETE,OPTIONS",
    "access-control-allow-headers": "content-type,x-pass,x-pass-encoded",
    "access-control-max-age": "86400",
    "vary": "origin"
  };
};

const PASS = () => process.env.ADMIN_PASS || '';
const isAdmin = value => {
  const expected = Buffer.from(PASS());
  const given = Buffer.from(typeof value === 'string' ? value : '');
  return expected.length > 0 && expected.length === given.length && timingSafeEqual(expected, given);
};
const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
});

// Сеанс привязан к этому браузеру. Список устройств не содержит секретов входа.
const DEVICE='__Host-kmz-device';
const hash = v => createHash('sha256').update(v).digest('hex');
const day=86400000;
const sameSite = req => {
  const o=req.headers.get('origin'), f=req.headers.get('sec-fetch-site');
  return (!o || o===new URL(req.url).origin) && (!f || f==='same-origin' || f==='none' || req.method==='GET');
};
const cookie=(res,v,seconds)=>{
  res.headers.set('set-cookie',DEVICE+'='+v+'; Path=/; HttpOnly; Secure; SameSite=Lax'+(seconds!=null?'; Max-Age='+seconds:''));
  return res;
};
const publicName=req=>{
  const ua=req.headers.get('user-agent')||'';
  const browser=/Edg/.test(ua)?'Edge':/Firefox|FxiOS/.test(ua)?'Firefox':/Chrome|CriOS/.test(ua)?'Chrome':/Safari/.test(ua)?'Safari':'Браузер';
  const os=/Android/.test(ua)?'Android':/iPhone/.test(ua)?'iPhone':/iPad/.test(ua)?'iPad':/Windows/.test(ua)?'Windows':/Macintosh/.test(ua)?'Mac':/Linux/.test(ua)?'Linux':'';
  return [browser,os].filter(Boolean).join(' · ');
};
const validDeviceId = v => typeof v==='string'&&/^[a-f0-9]{32}$/.test(v);
const deviceAuth=async(req,store)=>{
  const v=(req.headers.get('cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(DEVICE+'='))?.slice(DEVICE.length+1)||'';
  if(!/^[a-f0-9]{32}\.[a-f0-9]{64}$/.test(v)||!sameSite(req)||!PASS())return null;
  const id=v.split('.')[0],d=await store.get('d-'+id,{type:'json'});
  if(!d||d.expires<=Date.now()||d.verifier!==hash(v+'|'+PASS()))return null;
  if(await store.get('off-'+id,{type:'json'}))return null;
  return {id,v,d};
};
const makeSession=async(req,store,remember)=>{
  const id=randomBytes(16).toString('hex'),v=id+'.'+randomBytes(32).toString('hex');
  const created=Date.now(),lifetime=remember?365:1;
  await store.setJSON('d-'+id,{name:publicName(req),created,expires:created+lifetime*day,remember,verifier:hash(v+'|'+PASS())});
  return v;
};
const deviceList=async(store,current)=>{
  const out=[];
  for await(const {blobs} of store.list({prefix:'d-',paginate:true})){
    for(const {key} of blobs){
      const id=key.slice(2);if(!validDeviceId(id))continue;
      const d=await store.get(key,{type:'json'});if(!d)continue;
      if(d.expires<=Date.now()){await store.delete(key);await store.delete('off-'+id);continue}
      if(await store.get('off-'+id,{type:'json'}))continue;
      out.push({id,name:d.name,created:d.created,expires:d.expires,remember:d.remember,current:id===current});
    }
  }
  return out.sort((a,b)=>Number(b.current)-Number(a.current)||b.created-a.created);
};

const handle = async (req) => {
  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/api\/?/, "");
  const routes = getStore("kmz-routes");
  const keysStore = getStore("kmz-keys");
  const photos = getStore("kmz-photos");
  let device=null;
  const authed = () => {
    if (device) return true;
    const encoded = req.headers.get("x-pass-encoded");
    if (encoded === null) return isAdmin(req.headers.get("x-pass"));
    try { return isAdmin(decodeURIComponent(encoded)); }
    catch { return false; }
  };
  const getKeys = async () => await keysStore.get("keys", { type: "json" }) || null;
  const allowed = async (m) => {
    if (authed()) return true;
    const keys = await getKeys();
    if (!keys) return false;
    const k = url.searchParams.get("k") || "";
    return !!k && (k === keys.all || k === keys["r" + m]);
  };
  try {
    const devices=getStore('kmz-devices',{consistency:'strong'});
    const drv=req.headers.has('x-run-token')&&['dispatch-status','dispatch-photo','dispatch'].includes(path)&&!url.searchParams.has('route')&&!url.searchParams.has('id');
    if(!drv&&path!=='auth'&&!url.searchParams.has('k'))device=await deviceAuth(req,devices);
    if(path==='devices'){
      if(!device)return json({error:'Войдите в управление'},401);
      if(req.method==='GET')return json({devices:await deviceList(devices,device.id)});
      if(req.method==='DELETE'){
        const id=url.searchParams.get('id');
        if(!validDeviceId(id))return json({error:'Устройство не найдено'},400);
        await devices.setJSON('off-'+id,{closed:true});
        return id===device.id?cookie(json({ok:true}),'',0):json({ok:true});
      }
    }
    if(path==='logout'&&req.method==='POST'){
      if(!sameSite(req))return json({error:'Проверьте адрес сайта'},403);
      if(device)await devices.setJSON('off-'+device.id,{closed:true});
      return cookie(json({ok:true}),'',0);
    }
    if (["dispatch","dispatch-link","dispatch-photo","dispatch-status","dispatch-check","dispatch-lookup"].includes(path))
      return await handleDispatch({req,url,path,authed,routes,json});
    if (path === "auth" && req.method === "POST") {
      if (!PASS()) return json({ error: "Администратор должен настроить ADMIN_PASS в Netlify" }, 503);
      const {pass,remember}=await req.json();
      if(!isAdmin(pass))return json({ok:false});
      if(typeof remember!=='boolean')return json({ok:true});
      if(!sameSite(req))return json({error:'Проверьте адрес сайта'},403);
      const value=await makeSession(req,devices,remember);
      return cookie(json({ok:true}),value,remember?365*86400:null);
    }
    if (path === "route") {
      const m = url.searchParams.get("m") || "1";
      if (req.method === "GET") {
        if (!await allowed(m)) return json({ error: "\u041D\u0435\u0442 \u0434\u043E\u0441\u0442\u0443\u043F\u0430 \u043A \u044D\u0442\u043E\u043C\u0443 \u043C\u0430\u0440\u0448\u0440\u0443\u0442\u0443" }, 403);
        const data = await routes.get("route-" + m, { type: "json" });
        return json({ stops: data?.stops || [], day: data?.day || null, tpl: data?.tpl || null, updated: data?.updated || null });
      }
      if (req.method === "POST") {
        if (!authed()) return json({ error: "\u041D\u0443\u0436\u0435\u043D \u043F\u0430\u0440\u043E\u043B\u044C" }, 401);
        const body = await req.json();
        await routes.setJSON("route-" + m, {
          stops: body.stops || [],
          day: body.day || null,
          tpl: body.tpl || null,
          updated: (/* @__PURE__ */ new Date()).toISOString()
        });
        return json({ ok: true });
      }
    }
    if (path === "photo") {
      if (req.method === "GET") {
        const id = url.searchParams.get("id");
        const b64 = await photos.get("p-" + id);
        if (!b64) return new Response("\u043D\u0435\u0442 \u0442\u0430\u043A\u043E\u0433\u043E \u0444\u043E\u0442\u043E", { status: 404 });
        const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
        return new Response(bin, {
          headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=31536000" }
        });
      }
      if (req.method === "DELETE") {
        if (!authed()) return json({ error: "\u041D\u0443\u0436\u0435\u043D \u043F\u0430\u0440\u043E\u043B\u044C" }, 401);
        const id = url.searchParams.get("id");
        if (id) await photos.delete("p-" + id).catch(() => {
        });
        return json({ ok: true });
      }
      if (req.method === "POST") {
        if (!authed()) return json({ error: "\u041D\u0443\u0436\u0435\u043D \u043F\u0430\u0440\u043E\u043B\u044C" }, 401);
        const { data } = await req.json();
        const b64 = String(data || "").replace(/^data:image\/\w+;base64,/, "");
        if (!b64) return json({ error: "\u041F\u0443\u0441\u0442\u043E\u0435 \u0444\u043E\u0442\u043E" }, 400);
        const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
        await photos.set("p-" + id, b64);
        return json({ id });
      }
    }
    if (path === "access" && req.method === "GET") {
      const keys = await getKeys();
      if (authed()){
        const out=json({routes:['1','2','3','4','5','6'],admin:true});
        if(device?.d.remember&&device.d.expires<Date.now()+180*day){
          const revoked=await devices.get('off-'+device.id,{type:'json'});
          if(revoked)return json({routes:[]});
          await devices.setJSON('d-'+device.id,{...device.d,expires:Date.now()+365*day});
          return cookie(out,device.v,365*86400);
        }
        return out;
      }
      if (!keys) return json({ routes: [] });
      const k = url.searchParams.get("k") || "";
      if (!k) return json({ routes: [] });
      if (k === keys.all) return json({ routes: ["1", "2", "3", "4", "5", "6"] });
      const mine = [];
      for (let i = 1; i <= 6; i++) if (keys["r" + i] === k) mine.push(String(i));
      return json({ routes: mine });
    }
    if (path === "keys") {
      if (!authed()) return json({ error: "\u041D\u0443\u0436\u0435\u043D \u043F\u0430\u0440\u043E\u043B\u044C" }, 401);
      if (req.method === "POST") {
        const rnd = () => randomBytes(18).toString("base64url");
        const keys = { all: rnd() };
        for (let i = 1; i <= 6; i++) keys["r" + i] = rnd();
        await keysStore.setJSON("keys", keys);
        return json({ keys });
      }
      return json({ keys: await getKeys() });
    }
    if (path === "status") {
      const m = url.searchParams.get("m") || "1";
      const d = url.searchParams.get("d") || "";
      const stats = getStore("kmz-status");
      const visits = getStore("kmz-visits");
      if (req.method === "GET") {
        if (!await allowed(m)) return json({ error: "Нет доступа" }, 403);
        const key = "st-" + m + "-" + d;
        const st = await stats.get(key, { type: "json" });
        return json({ st: st || {} });
      }
      if (req.method === "POST") {
        if (!await allowed(m)) return json({ error: "\u041D\u0435\u0442 \u0434\u043E\u0441\u0442\u0443\u043F\u0430" }, 403);
        const body = await req.json();
        const key = "st-" + m + "-" + d;
        const st = await stats.get(key, { type: "json" }) || {};
        const id = body.id;
        if (!id) return json({ error: "\u043D\u0435\u0442 \u0442\u043E\u0447\u043A\u0438" }, 400);
        if (body.clear) delete st[id];
        else st[id] = { d: body.done ? 1 : 0, at: (/* @__PURE__ */ new Date()).toISOString(), r: body.reason || "" };
        await stats.setJSON(key, st);
        const vkey = "v-" + m;
        const v = await visits.get(vkey, { type: "json" }) || {};
        if (!body.clear) {
          const arr = (v[id] || []).filter((x) => x.day !== d);
          arr.push({ day: d, ok: body.done ? 1 : 0, r: body.reason || "" });
          v[id] = arr.slice(-30);
          await visits.setJSON(vkey, v);
        }
        return json({ ok: true });
      }
    }
    if (path === "visits" && req.method === "GET") {
      const m = url.searchParams.get("m") || "1";
      if (!await allowed(m)) return json({ error: "Нет доступа" }, 403);
      const v = await getStore("kmz-visits").get("v-" + m, { type: "json" });
      return json({ v: v || {} });
    }
    if (path === "resolve" && req.method === "GET") {
      if (!authed()) return json({ error: "\u041D\u0443\u0436\u0435\u043D \u043F\u0430\u0440\u043E\u043B\u044C" }, 401);
      const target = url.searchParams.get("url") || "";
      if (!/^https:\/\/(yandex\.[a-z.]+|(www\.)?2gis\.[a-z.]+)\//i.test(target)) return json({ error: "\u041F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u044E\u0442\u0441\u044F \u042F\u043D\u0434\u0435\u043A\u0441.\u041A\u0430\u0440\u0442\u044B \u0438 2\u0413\u0418\u0421" }, 400);
      const grab = (t) => {
        if (!t) return null;
        const dec = decodeURIComponent(t.replace(/%2C/gi, ","));
        const pats = [
          /whatshere\[point\]=(-?\d+\.\d+),(-?\d+\.\d+)/,
          /poi\[point\]=(-?\d+\.\d+),(-?\d+\.\d+)/,
          /[?&]pt=(-?\d+\.\d+),(-?\d+\.\d+)/,
          /"coordinates":\s*\[\s*(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/,
          /[?&]ll=(-?\d+\.\d+),(-?\d+\.\d+)/,
          /\/(-?\d+\.\d+),(-?\d+\.\d+)(?:[/?#]|$)/,
          /"(?:point|centroid|lon)"\s*:\s*"?(-?\d+\.\d+)[,\s]+"?(-?\d+\.\d+)/,
          /POINT\((-?\d+\.\d+)\s+(-?\d+\.\d+)\)/
        ];
        for (const re of pats) {
          const m = dec.match(re);
          if (m) return [parseFloat(m[2]), parseFloat(m[1]), re === pats[4] ? "center" : "exact"];
        }
        return null;
      };
      const UA = { "user-agent": "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36" };
      let cur = target, coords = grab(target), hops = 0;
      while (!coords && hops++ < 6) {
        const r = await fetch(cur, { redirect: "manual", headers: UA });
        const loc = r.headers.get("location");
        if (loc) {
          cur = loc.startsWith("http") ? loc : new URL(loc, cur).href;
          coords = grab(cur);
          continue;
        }
        const html = await r.text();
        coords = grab(html.slice(0, 4e5));
        break;
      }
      return coords ? json({ lat: coords[0], lon: coords[1], kind: coords[2] || "exact" }) : json({ error: "\u043A\u043E\u043E\u0440\u0434\u0438\u043D\u0430\u0442 \u043D\u0435\u0442 \u0432 \u0441\u0441\u044B\u043B\u043A\u0435" }, 404);
    }
    if (path === "geocode" && req.method === "GET") {
      if (!authed()) return json({ error: "\u041D\u0443\u0436\u0435\u043D \u043F\u0430\u0440\u043E\u043B\u044C" }, 401);
      const q = (url.searchParams.get("q") || "").trim();
      if (!q) return json({ error: "\u041F\u0443\u0441\u0442\u043E\u0439 \u0430\u0434\u0440\u0435\u0441" }, 400);
      const r = await fetch(
        "https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=ru&q=" + encodeURIComponent(q),
        { headers: { "user-agent": "kmz-routes/1.0 (logistics app)", "accept-language": "ru" } }
      );
      const d = await r.json();
      if (!d || !d[0]) return json({ error: "\u0430\u0434\u0440\u0435\u0441 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D" }, 404);
      return json({ lat: parseFloat(d[0].lat), lon: parseFloat(d[0].lon), found: d[0].display_name });
    }
    return json({ error: "\u041D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u044B\u0439 \u0437\u0430\u043F\u0440\u043E\u0441" }, 404);
  } catch (e) {
    return json({ error: "Не удалось выполнить запрос. Повторите позже." }, 500);
  }
};

export default async (req) => {
  const ch = corsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: ch || {} });
  const res = await handle(req);
  if (!ch) return res;
  const h = new Headers(res.headers);
  for (const k of Object.keys(ch)) h.set(k, ch[k]);
  return new Response(res.body, { status: res.status, headers: h });
};
