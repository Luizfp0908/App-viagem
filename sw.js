// Rota da Família: works offline with the last planned trip
const V='rota-v3', TILES='rota-tiles';
const SHELL=['./','index.html','manifest.webmanifest','icon-180.png','icon-512.png',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css','https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'];
self.addEventListener('install',e=>{ e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())); });
self.addEventListener('activate',e=>{ e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!==TILES).map(k=>caches.delete(k)))).then(()=>self.clients.claim())); });
self.addEventListener('fetch',e=>{
  const req=e.request, u=new URL(req.url);
  if(req.method!=='GET') return;
  // map tiles: keep what was seen, so the route map opens without signal
  if(u.hostname.endsWith('tile.openstreetmap.org')){
    e.respondWith(caches.open(TILES).then(async c=>{ const hit=await c.match(req); if(hit) return hit;
      try{ const r=await fetch(req); if(r.ok||r.type==='opaque') c.put(req,r.clone()); return r; }catch(err){ return new Response('',{status:504}); } }));
    return;
  }
  // the page itself: newest when online, cached when offline
  if(req.mode==='navigate'){
    e.respondWith(fetch(req).then(r=>{ caches.open(V).then(c=>c.put('index.html',r.clone())); return r; }).catch(()=>caches.match('index.html')));
    return;
  }
  // libraries and fonts: cache first
  if(u.origin===location.origin||/unpkg\.com|fonts\.(googleapis|gstatic)\.com/.test(u.hostname)){
    e.respondWith(caches.match(req).then(hit=>hit||fetch(req).then(r=>{ const cp=r.clone(); caches.open(V).then(c=>c.put(req,cp)); return r; })));
  }
  // route and map searches (OSRM, Nominatim, Overpass, Photon) always go to the network
});
