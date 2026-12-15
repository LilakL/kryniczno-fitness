// Kryniczno Fitness. Only cache public panel HTML. Never intercept API calls.
const base=self.registration.scope, cacheName='kf-shell-'+new URL(base).pathname;
const key=base+'__verified_panel__';
async function valid(r){
 if(!r||!r.ok||r.redirected||!r.headers.get('content-type')?.includes('text/html'))return false;
 const s=await r.clone().text();
 return s.length>120000 && s.includes('id="boot13"') && /KRYNICZNO FITNESS • R\d+/.test(s) &&
 s.includes('id="startBtn"') && s.includes('id="clientDialog"') &&
 s.includes('function previewQr(') && s.trimEnd().toLowerCase().endsWith('</html>');
}
async function download(path){
 const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),4800);
 try{
  const response=await fetch(base+path+'?kf='+Date.now(),{cache:'no-store',signal:ctl.signal,credentials:'omit'});
  return await valid(response)?response:null;
 }catch{return null;}finally{clearTimeout(timer);}
}
async function remember(r){
 try{const c=await caches.open(cacheName);await c.put(key,r.clone());return true;}catch{return false;}
}
async function saved(){
 try{const c=await caches.open(cacheName),r=await c.match(key);if(await valid(r))return r;}catch{}
 return null;
}
async function load(){
 let r=await download('');
 if(r){await remember(r);return r;}
 const copy=await saved();
 if(copy){
  const html=await copy.text();
  return new Response(html.replace('<html lang="pl">','<html lang="pl" data-copy="1">'),{headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'}});
 }
 r=await download('index.html');
 if(r){await remember(r);return r;}
 return new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="background:#10182b;color:white;padding:2em;font:18px system-ui"><h2>Kryniczno Fitness</h2><p>S01 · Brak pełnego panelu i kopii. Sprawdź internet.</p><a style="color:cyan" href="./">Spróbuj ponownie</a>',{status:503,headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'}});
}
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method==='GET'&&e.request.mode==='navigate'&&[base,base+'index.html'].includes(u.origin+u.pathname))e.respondWith(load());
});
self.addEventListener('message',e=>{
 if(e.data!=='verify' || !e.ports[0])return;
 e.waitUntil((async()=>{
  const r=await download('')||await download('index.html');
  const ok=r?await remember(r):false;
  const version=r?(await r.text()).match(/KRYNICZNO FITNESS • R(\d+)/)?.[1]:null;
  e.ports[0].postMessage({ok:ok||!!(await saved()),version});
 })());
});
