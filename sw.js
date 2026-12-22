/* Hors ligne : réponse immédiate depuis le cache, mise à jour en arrière-plan.
   Après une modification de fichier, incrémenter CACHE. */
const CACHE = 'fpv-v1';
const ASSETS = ['./', './index.html', './styles.css', './js/program.js', './js/store.js', './js/sync.js', './js/app.js',
  './manifest.webmanifest', './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png',
  './fonts/b612-latin-400-normal.woff2', './fonts/b612-latin-700-normal.woff2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // Ne toucher qu'à nos caches : d'autres apps peuvent partager le même domaine github.io.
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('fpv-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(req).then(hit => {
    const net = fetch(req).then(res => {
      if (res.status === 200) c.put(req, res.clone());
      return res;
    });
    if (!hit) return net;
    e.waitUntil(net.catch(() => {}));
    return hit;
  })));
});
