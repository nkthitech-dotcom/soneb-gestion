/* SONEB — service worker : ouvre l'application même sans connexion.
   Les données passent toujours par Supabase (jamais mises en cache ici). */
const CACHE = 'soneb-v3';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // page de l'application : réseau d'abord (toujours la dernière version), copie locale si hors ligne
  if (req.mode === 'navigate' || (url.origin === self.location.origin && /\/(index\.html)?$/.test(url.pathname))) {
    // réseau d'abord, mais si la connexion est lente ou coupée (5 s), on ouvre la copie locale
    e.respondWith(new Promise(resolve => {
      let done = false;
      const local = () => caches.match('./index.html').then(hit => hit || caches.match('./'));
      const t = setTimeout(() => { local().then(hit => { if (hit && !done) { done = true; resolve(hit); } }); }, 5000);
      fetch(req, { cache: 'no-cache' }).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); }
        if (!done) { done = true; clearTimeout(t); resolve(res); }
      }).catch(() => local().then(hit => { if (!done) { done = true; clearTimeout(t); resolve(hit || Response.error()); } }));
    }));
    return;
  }
  // icônes, manifeste, polices : copie locale d'abord
  if (url.origin === self.location.origin || url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(
      caches.match(req).then(hit => hit || fetch(req).then(res => {
        if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      }))
    );
  }
  // tout le reste (Supabase…) : pas d'interception
});
