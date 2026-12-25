/* NEO Studio — kesh xızmeti.
   1) Server geyde 503 qaytaradı: hár sorawdı 3 retke shekem qaytalaydı.
   2) Kod (html/js/css) — internetten aldın, bolmasa keshten: obyektte internet joq bolsa da ashıladı.
   3) Tekstura, súwret, vendor — keshten (jańa núsqa shıqqanda kesh tazalanadı). */
const VER = new URL(self.location.href).searchParams.get('v') || '0';
const CACHE = 'neo-studio-' + VER;
const BASE = new URL('./', self.location.href).pathname;
const CORE = ['./', 'index.html', 'studio.css', 'config.js', 'catalog.js', 'model.js', 'app.js', 'engine.js', 'pdf.js']
  .map((f) => (f === './' || f === 'index.html' ? f : f + '?v=' + VER))
  .concat(['vendor/three.min.js', 'vendor/OrbitControls.js', 'vendor/RoundedBoxGeometry.js', 'vendor/RoomEnvironment.js']);

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function net(req, tries = 3) {
  let last = null;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await (i ? fetch(typeof req === 'string' ? req : req.url, { cache: 'reload', credentials: 'same-origin' }) : fetch(req));
      if (r.ok || r.status < 500) return r;
      last = r;
    } catch (e) { last = e; }
    if (i < tries - 1) await wait(400 * (i + 1) * (i + 1));
  }
  if (last instanceof Response) return last;
  throw last || new Error('tarmaq');
}

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(CORE.map((u) => net(u).then((r) => r.ok && c.put(u, r)).catch(() => null)))));
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const ks = await caches.keys();
    await Promise.all(ks.filter((k) => k.startsWith('neo-studio-') && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});
// bet barlıq tekstura dizimin jiberedi — fonda keshke alamız (obyektte internetsiz islew ushın)
self.addEventListener('message', (e) => {
  const d = e.data || {};
  if (!Array.isArray(d.pre)) return;
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    for (const u of d.pre.slice(0, 400)) {
      if (typeof u !== 'string' || await c.match(u)) continue;
      try { const r = await net(u); if (r.ok) await c.put(u, r); } catch (er) { /* keyin */ }
    }
  })());
});

async function netFirst(req) {
  const c = await caches.open(CACHE);
  try {
    const r = await net(req);
    if (r.ok) c.put(req, r.clone());
    else if (r.status >= 500) { const h = await c.match(req, { ignoreSearch: true }); if (h) return h; }
    return r;
  } catch (e) {
    const h = (await c.match(req)) || (await c.match(req, { ignoreSearch: true })) || (req.mode === 'navigate' ? (await c.match('./')) || (await c.match('index.html')) : null);
    if (h) return h;
    throw e;
  }
}
async function cacheFirst(req) {
  const c = await caches.open(CACHE);
  const h = await c.match(req);
  if (h) return h;
  const r = await net(req);
  if (r.ok) c.put(req, r.clone());
  return r;
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin !== self.location.origin || !u.pathname.startsWith(BASE)) return;
  const p = u.pathname.slice(BASE.length);
  const asset = /^(tex|img|vendor)\//.test(p) || /\.(jpe?g|png|webp|svg|woff2?|ttf)$/i.test(p);
  e.respondWith(asset ? cacheFirst(req) : netFirst(req));
});
