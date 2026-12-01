/* TennisOS service worker: app opent ook zonder internet.
 * Pagina eerst van het netwerk (zodat je altijd de nieuwste versie krijgt),
 * terugvallen op de opgeslagen kopie als je offline bent. OCR-bestanden van
 * het CDN worden door tesseract.js zelf bewaard en hier niet aangeraakt. */
const CACHE = 'tennisos-v27-3';
const SHELL = ['./', 'index.html', 'knltb-parser.js', 'knltb-import.js', 'tennisos-extra.js', 'tennisos-sync.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(SHELL.map(u => c.add(u)))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(fetch(req).then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; })
    .catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
