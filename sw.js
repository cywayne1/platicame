// Keeps the app working offline. Change the number after editing any file.
const CACHE='platicame-3',FILES=['./','index.html','lessons.js','avatar.js','app.js','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const u=new URL(e.request.url),own=u.origin===location.origin;
 const net=()=>fetch(e.request,own?{cache:'no-cache'}:undefined).then(r=>{if(r.ok&&(own||/fonts\.(googleapis|gstatic)\.com/.test(u.host))){const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c))}return r});
 e.respondWith(own?net().catch(()=>caches.match(e.request,{ignoreSearch:true})):caches.match(e.request).then(h=>h||net()))});
