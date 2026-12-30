/* Regiebank – offline: eerst netwerk, anders uit de cache */
const CACHE = 'regiebank-v225';
const CORE = ['./', 'index.html', 'sw.js', 'style.css', 'glas.css', 'glas.js', 'knip.js', 'app.js', 'gl.js', 'sig.js', 'pin.js', 'camera.html', 'mic.html', 'remote.html', 'tv.html', 'output.html', 'anim.js', 'sfx.js', 'prompt.js', 'prompter.html', 'zaal-logo.png', 'logo-pottentaote.png', 'logo-opgerig.png', 'logo-hofkapel.png', 'intro.mp4', 'huid/boot.mp4', 'huid/stad.mp4', 'huid/brug.mp4', 'huid/vlieg.mp4', 'huid/duif.mp4', 'huid/vrijthof.mp4', 'huid/concert.mp4', 'huid/mooswief.mp4', 'huid/mooswief.jpg', 'ebu-ident.mp4', 'ident-bg.jpg', 'thumbs/welkom.jpg', 'thumbs/draailogo.jpg', 'thumbs/straat.jpg', 'thumbs/ident.jpg', 'thumbs/intro.jpg', 'thumbs/logo.jpg', 'thumbs/allewiel.jpg', 'thumbs/brief.jpg', 'thumbs/nieuws.jpg', 'thumbs/paparazzi.jpg', 'thumbs/live.jpg', 'thumbs/kaart.jpg', 'thumbs/act.jpg', 'thumbs/opkomst.jpg', 'thumbs/timelapse.jpg', 'thumbs/loterij.jpg', 'thumbs/prins.jpg', 'thumbs/applaus.jpg', 'thumbs/merci.jpg', 'thumbs/tekst.jpg', 'thumbs/eigen.jpg', 'thumbs/elfelf.jpg', 'thumbs/brievenbus.jpg', 'thumbs/onthul.jpg', 'thumbs/meter.jpg', 'thumbs/videobel.jpg', 'thumbs/raket.jpg', 'thumbs/volkslied.jpg', 'thumbs/gsm.jpg', 'thumbs/dans.jpg', 'thumbs/duif.jpg', 'thumbs/sjmiete.jpg', 'thumbs/vrijthof.jpg', 'thumbs/mooswief.jpg', 'thumbs/geheim.jpg', 'thumbs/oppad.jpg', 'thumbs/slot.jpg', 'manifest.webmanifest', 'icon.svg',
  'fonts/barlow-semi-condensed-500-latin-ext.woff2', 'fonts/barlow-semi-condensed-500-latin.woff2', 'fonts/barlow-semi-condensed-600-latin-ext.woff2', 'fonts/barlow-semi-condensed-600-latin.woff2', 'fonts/barlow-semi-condensed-700-latin-ext.woff2', 'fonts/barlow-semi-condensed-700-latin.woff2', 'fonts/fonts.css', 'fonts/ibm-plex-mono-500-latin-ext.woff2', 'fonts/ibm-plex-mono-500-latin.woff2', 'fonts/ibm-plex-sans-condensed-400-latin-ext.woff2', 'fonts/ibm-plex-sans-condensed-400-latin.woff2', 'fonts/ibm-plex-sans-condensed-500-latin-ext.woff2', 'fonts/ibm-plex-sans-condensed-500-latin.woff2', 'fonts/ibm-plex-sans-condensed-600-latin-ext.woff2', 'fonts/ibm-plex-sans-condensed-600-latin.woff2', 'fonts/ibm-plex-sans-condensed-700-latin-ext.woff2', 'fonts/ibm-plex-sans-condensed-700-latin.woff2', 'fonts/ultra-400-latin-ext.woff2', 'fonts/ultra-400-latin.woff2',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js',
  'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js', 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js',
  'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js', 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js',
  'https://cdn.jsdelivr.net/npm/pptx-preview@1.0.7/dist/pptx-preview.umd.js', 'https://cdn.jsdelivr.net/npm/html-to-image@1.11.11/dist/html-to-image.js'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(CORE.map((u) => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  const ok = u.origin === location.origin || /cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/.test(u.host);
  if (!ok) return;
  /* eigen bestanden altijd bij de server navragen (geen oude kopie uit de browsercache), zodat een nieuwe versie meteen binnenkomt */
  const net = u.origin === location.origin ? fetch(new Request(r.url, { cache: 'no-cache', credentials: 'same-origin' })) : fetch(r);
  const fromCache = () => caches.match(r, { ignoreSearch: true }).then((m) => m || (r.mode === 'navigate' ? caches.match('index.html') : null));
  const saved = net.then((res) => {
    if (res.ok || res.type === 'opaque') { const cp = res.clone(); caches.open(CACHE).then((c) => c.put(r, cp)).catch(() => {}); }
    return res;
  });
  /* slechte wifi in de zaal (verbonden maar geen internet): niet blijven wachten, na 3 seconden de bewaarde kopie gebruiken */
  const slow = new Promise((ok) => setTimeout(ok, 3000)).then(fromCache).then((m) => m || saved);
  e.respondWith(Promise.race([saved, slow]).catch(() => fromCache().then((m) => m || Response.error())));
});
