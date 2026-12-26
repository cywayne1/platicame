// Keeps the app working offline. Change the number after editing any file.
const CACHE='platicame-4',FILES=['./','index.html','lessons.js','avatar.js','app.js','ear.js','human.js','three.module.min.js','three.core.min.js','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
// Only this app's old copies are removed. The speech model keeps its own cache.
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('platicame-')&&x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const u=new URL(e.request.url),own=u.origin===location.origin,big=own&&/\/human\/|three\./.test(u.pathname),lib=/^(fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net)$/.test(u.host);if(!own&&!lib)return;
 const net=()=>fetch(e.request,own&&!big?{cache:'no-cache'}:undefined).then(r=>{if(r.ok){const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c))}return r});
 e.respondWith(own&&!big?net().catch(()=>caches.match(e.request,{ignoreSearch:true})):caches.match(e.request).then(h=>h||net()))});
