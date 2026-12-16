// Opens the app without a connection. Tries the network first so updates arrive, then falls back to the saved copy.
const CACHE='workout-log-v1',SHELL=['./','index.html','style.css','app.js','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('workout-log-')&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url),own=u.origin===location.origin&&u.href.startsWith(self.registration.scope),font=/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if(e.request.method!=='GET'||!(own||font))return;
  e.respondWith((async()=>{
    const c=await caches.open(CACHE),hit=await c.match(e.request,{ignoreSearch:own});
    if(font&&hit)return hit;
    const net=fetch(e.request,own?{cache:'no-cache'}:{}).then(r=>{if(r.ok||r.type==='opaque')c.put(e.request,r.clone());return r});
    if(!hit)return net;
    return Promise.race([net.catch(()=>hit),new Promise(r=>setTimeout(r,2500,hit))]);
  })());
});
