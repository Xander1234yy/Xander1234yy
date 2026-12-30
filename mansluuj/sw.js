/* zonder internet blijft alles werken: eerst het netwerk, na 3 seconden de bewaarde kopie */
const CACHE = 'mansluuj-v6';
const LIJST = ['img/welkom.webp', './', 'index.html', 'tv.html', 'beeld.css', 'paneel.css', 'dias.js', 'beeld.js', 'bewerk.js', 'paneel.js', 'img/d01.mp4', 'img/d01.webp', 'img/d02.webp', 'img/d03.webp', 'img/d04.webp', 'img/d05.webp', 'img/d06.webp', 'img/d07.webp', 'img/d08.webp', 'img/d09.webp', 'img/d10.webp', 'img/d11.webp', 'img/d12.webp', 'img/d13.webp', 'img/d14.webp', 'img/d15.webp', 'img/d16.webp', 'img/d17.webp', 'img/d18.webp', 'img/d19.mp4', 'img/d19.webp', 'img/d20.webp', 'img/d21.webp', 'img/d22.webp', 'img/d23.webp', 'img/d24.webp', 'img/d25.webp', 'img/d26.webp', 'img/d27.webp', 'img/d28.webp', 'img/d29.webp', 'img/d30.webp', 'img/d31.webp', 'img/d32.webp', 'img/d33.webp', 'img/d34.webp', 'img/d35.webp', 'img/d36.webp', 'img/d37.webp', 'img/d38.webp', 'img/d39.webp', 'img/d40.webp', 'img/d41.webp', 'img/d42.webp', 'img/d43.webp', 'img/d44.webp', 'img/logo.png', 'fonts/fonts.css', 'fonts/ibm-plex-sans-condensed-400-latin-ext.woff2', 'fonts/ibm-plex-sans-condensed-400-latin.woff2', 'fonts/ibm-plex-sans-condensed-500-latin-ext.woff2', 'fonts/ibm-plex-sans-condensed-500-latin.woff2', 'fonts/ibm-plex-sans-condensed-600-latin-ext.woff2', 'fonts/ibm-plex-sans-condensed-600-latin.woff2', 'fonts/ibm-plex-sans-condensed-700-latin-ext.woff2', 'fonts/ibm-plex-sans-condensed-700-latin.woff2', 'fonts/ultra-400-latin-ext.woff2', 'fonts/ultra-400-latin.woff2'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => Promise.all(LIJST.map((u) => c.add(new Request(u, { cache: 'no-cache' })).catch(() => {})))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const kopie = () => caches.match(e.request, { ignoreSearch: true });
  /* plaatjes en letters veranderen niet: meteen uit de kopie */
  if (/\/(img|fonts)\//.test(u.pathname)) { e.respondWith(kopie().then((m) => m || fetch(e.request))); return; }
  const net = fetch(new Request(u.href, { cache: 'no-cache' })).then((r) => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then((k) => k.put(u.pathname, c)); } return r; });
  const traag = new Promise((q) => setTimeout(q, 3000)).then(kopie).then((m) => m || net);
  e.respondWith(Promise.race([net, traag]).catch(() => kopie().then((m) => m || Response.error())));
});
