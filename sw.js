// Keeps the app working offline. Change the number after editing any file.
const CACHE='platicame-2',FILES=['./','index.html','lessons.js','avatar.js','app.js','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request).then(r=>{const u=new URL(e.request.url);if(r.ok&&(u.origin===location.origin||/fonts\.(googleapis|gstatic)\.com/.test(u.host))){const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c))}return r})))});
