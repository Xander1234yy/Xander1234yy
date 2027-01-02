/* Regiebank – Zaal-tv: animaties in de stijl van het logo "Vastelaovend blif van os – Jeugdzitting Baek".
   Alles hangt af van de klok (geen toestand per canvas), zodat de regie, het voorbeeld en het zaal-tv-venster precies gelijk lopen. */
(function () {
  const R = '#c0402a', O = '#e07b2e', G = '#2e5e3a', CR = '#fbf3e6', DK = '#7a2418', INK = '#2b2b2b', PEACH = '#f2c9a5', GOLD = '#f2b632';
  const SLAB = 'Ultra, "Alfa Slab One", Rockwell, Georgia, serif';
  /* delen van het logo in zaal-logo.png: [sx, sy, sw, sh, x, y, w, h] (x..h als deel van het vierkante logo) */
  const P = {
    ring: [0, 0, 627, 660, 0.2765, 0.1745, 0.4185, 0.4405], map: [0, 664, 398, 552, 0.3635, 0.213, 0.2655, 0.368],
    left: [0, 1220, 429, 876, 0.047, 0.065, 0.286, 0.584], right: [0, 2100, 414, 793, 0.689, 0.101, 0.276, 0.529],
    title: [0, 2897, 1258, 366, 0.073, 0.647, 0.839, 0.244], sub: [0, 3267, 738, 43, 0.2535, 0.9265, 0.492, 0.029],
  };
  const PIN = [0.5045, 0.4325];
  /* de stippellijn op de kaart (de optocht) */
  const ROUTE = [[0.5045, 0.2675], [0.5175, 0.295], [0.5225, 0.33], [0.5235, 0.365], [0.5175, 0.395], [0.5115, 0.405], [0.5075, 0.425], [0.5045, 0.4475],
    [0.52, 0.49], [0.5345, 0.524], [0.505, 0.54], [0.4795, 0.5445], [0.469, 0.5], [0.47, 0.45], [0.4775, 0.375], [0.4825, 0.32], [0.4925, 0.28], [0.5045, 0.2675]];
  const LOCS = [
    { n: 'Valkenburg', d: 'Vallekeberg', k: 'Vallekeberg', p: [0.5345, 0.524], act: 'Act 1 · Auwt Wieverbal', fc: ['Kasteil', 'Fluweelegrot', 'Grendelpaort', 'Wilhelminatore'] },
    { n: 'Venlo', p: [0.5045, 0.2675], act: 'Act 2 · Boerebroelof', fc: ['Stadhoes', 'Martinuskèrk', 'Römertore', 'Aan de Maos'] },
    { n: 'Sittard', d: 'Zitterd', k: 'Zitterd', p: [0.5115, 0.405], act: 'Act 3 · Appelsienesjmiete', fc: ['De Mert', 'Petruskèrk', 'Basiliek', 'Fortuna-stadion'] },
    { n: 'Maastricht', d: 'Mestreech', k: 'Mestreech', p: [0.4795, 0.5445], act: 'Act 4 · Zaate hermenie', fc: ['Vriethof', 'Auw Maasbrök', 'Sint-Servaos', 'Helpaort'] },
    { n: 'Baek', p: PIN, act: 'Act 5 · Leechsjtoet', fc: ['Martinuskèrk', 'Kasteil Genbroek', 'Vleegveld', 'Aelsmuseum'] },
  ];
  const SCENES = [
    ['welkom', 'Wachtscherm binnenkomst'], ['intro', 'Intro-film'], ['logo', 'Logo'], ['draailogo', 'Draaiend logo'], ['straat', 'Lichtjes in de straat'], ['ident', 'EBU-intro'], ['allewiel', 'Allewiel!'], ['brief', 'Brief Den Haag'], ['nieuws', 'Wat is loos in Baek'], ['paparazzi', 'Jeugraad paparazzi'], ['oppad', 'Reporters op pad'], ['live', 'Live vanoet…'], ['kaart', 'Ansichtkaart'], ['act', 'Act-animatie'], ['sjmiete', 'Appelsienesjmiete (scorebord)'], ['vrijthof', 'Waar is het Vrijthof?'], ['mooswief', 'Het Mooswief gaat omhoog'], ['opkomst', 'Opkomst'],
    ['timelapse', 'Timelapse'], ['loterij', 'Loterij'], ['prins', 'Pottentaot/kluis + uitroepen'], ['applaus', 'Applaus'], ['merci', 'Merci oud-Jeugprins en Adjudant'], ['tekst', 'Eigen tekst'], ['eigen', 'Eigen animatie'],
    ['elfelf', 'Aftellen 14.11'], ['brievenbus', 'Brievenbus'], ['onthul', 'Onthulling (Pottentaot/kluis)'], ['meter', 'Applausmeter'], ['videobel', 'Videobel'], ['geheim', 'Geheime foto’s van de kluis'], ['raket', 'Raket naar de maan'], ['volkslied', 'Volkslied (vlag hijsen)'], ['gsm', 'Gsm: burgemeister belt'], ['dans', 'Danswedstrijd'], ['duif', 'Postduif: best verklede'], ['slot', 'Slotbeeld'],
  ];
  const img = new Image(); img.src = 'zaal-logo.png';
  try { document.fonts?.load(`80px ${SLAB}`); } catch (e) { /* */ }

  /* ---------- hulpjes ---------- */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const seg = (u, a, b) => clamp((u - a) / (b - a), 0, 1);
  const eOut = (k) => 1 - Math.pow(1 - k, 3);
  const eBack = (k) => { const c = 1.9; return k <= 0 ? 0 : k >= 1 ? 1 : 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
  const eInOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const eElastic = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : Math.pow(2, -9 * k) * Math.sin((k * 10 - 0.75) * (2 * Math.PI / 3)) + 1);
  const rnd = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const ready = () => img.complete && img.naturalWidth > 0;

  /** deel van het logo tekenen; L = grootte van het vierkante logo, (bx,by) linksboven */
  function part(x, k, bx, by, L, o = {}) {
    if (!ready()) return;
    const [sx, sy, sw, sh, px, py, pw, ph] = P[k];
    const w = pw * L, h = ph * L, cx = bx + (px + pw / 2) * L + (o.dx || 0), cy = by + (py + ph / 2) * L + (o.dy || 0), s = o.s ?? 1;
    if ((o.a ?? 1) <= 0 || s <= 0) return;
    x.save(); x.globalAlpha *= o.a ?? 1; x.translate(cx, cy); if (o.r) x.rotate(o.r); x.scale(s * (o.sx ?? 1), s);
    x.drawImage(img, sx, sy, sw, sh, -w / 2, -h / 2, w, h); x.restore();
  }
  /* logo-embleem (ring + kaart) of het hele logo, gecentreerd op (cx,cy) met doorsnede d */
  function logoMark(x, cx, cy, d, full) {
    if (!ready()) return;
    if (full) { const L = d * 0.9; for (const k of ['left', 'right', 'ring', 'map', 'title', 'sub']) part(x, k, cx - L / 2, cy - L / 2, L); return; }
    const L = d * 0.86 / 0.4405; for (const k of ['ring', 'map']) part(x, k, cx - 0.486 * L, cy - 0.3947 * L, L);
  }
  function font(px) { return `${px}px ${SLAB}`; }
  /* eigen teksten: elke tekst op de zaal-tv kan vervangen worden (st.txo = { 'origineel': 'nieuw' }). We vangen het tekenen van tekst af, zodat het voor alle animaties werkt. */
  let TXO = {}, SEEN = null;
  const TXK = (v) => typeof v === 'string' && /[A-Za-zÀ-ÿ].*[A-Za-zÀ-ÿ]/.test(v);
  /* teksten met een eigen naam in de tekst-editor: sleutel = [omschrijving, standaardtekst, seconde waarop hij in beeld is] */
  const TXL = { 'WAAR IS HET VRIJTHOF?': ['Titel', 'WAAR IS HET VRIJTHOF?', 1.2], 'vrijthof-bord-1': ['Wegwijzer: bord 1 (boven)', 'VRIJTHOF', 8], 'vrijthof-bord-2': ['Wegwijzer: bord 2', 'VRIJTHOF', 8], 'vrijthof-bord-3': ['Wegwijzer: bord 3', 'VRIJTHOF', 8], 'vrijthof-bord-4': ['Wegwijzer: bord 4 (onder)', 'VRIJTHOF ?', 8], 'GEVONDEN!': ['Als ze het vinden', 'GEVONDEN!', 38.6], 'HET LAG AL DIE TIJD ACHTER HEN': ['Regel onderaan', 'HET LAG AL DIE TIJD ACHTER HEN', 39.4] };
  const VR_TX = Object.keys(TXL);
  Object.assign(TXL, { 'HET MOOSWIEF GAAT OMHOOG!': ['Titel', 'HET MOOSWIEF GAAT OMHOOG!', 2], 'mooswief-lot': ['Lotnummer op het schort', '111', 2], 'NU KAN DE VASTELAOVEND BEGINNEN!': ['Als ze boven is', 'NU KAN DE VASTELAOVEND BEGINNEN!', 10] });
  const MW_TX = Object.keys(TXL).slice(VR_TX.length);
  /* merci: de bordjes voor en na de druk op AUWT! (st.mcT) */
  const MC_TX = [['OUD-JEUGPRINS', 'merci-auwt-jeugprins'], ['OUD-ADJUDANT', 'merci-auwt-adjudant']];
  Object.assign(TXL, { 'OUD-JEUGPRINS': ['Bordje links: eerst', 'JEUGPRINS', 5], 'merci-auwt-jeugprins': ['Bordje links: na de druk op AUWT!', 'AUWT JEUGPRINS', 5], 'OUD-ADJUDANT': ['Bordje rechts: eerst', 'ADJUDANT', 11], 'merci-auwt-adjudant': ['Bordje rechts: na de druk op AUWT!', 'AUWT ADJUDANT', 11] });
  /* slotbeeld: teksten van de beelden die later komen (seconde waarop ze te zien zijn) */
  Object.assign(TXL, { 'WEL THOES!': ['Wagens: titel', 'WEL THOES!', 22], 'de wagens gaon nao hoes': ['Wagens: regel', 'de wagens gaon nao hoes', 22], 'HAW PIN!': ['Wagens: bord van de duif', 'HAW PIN!', 31.5], 'WAT WAAR ET SJOEN!': ['Fotolijn: titel', 'WAT WAAR ET SJOEN!', 42], SJLAOP: ['Maan: boven', 'SJLAOP', 56], LEKKER: ['Maan: onder', 'LEKKER', 56], 'Baek geit nao bed · tot volgend jaor': ['Nacht: regel', 'Baek geit nao bed · tot volgend jaor', 56] });
  function TX(v) { if (!TXK(v)) return v; if (SEEN) SEEN.add(v); const o = TXO[v]; return typeof o === 'string' ? o : TXL[v] ? TXL[v][1] : v; }
  function txHook(x) {
    if (!x || x.__tx) return; const P = Object.getPrototypeOf(x); if (!P || !P.fillText) return; x.__tx = 1;
    x.fillText = function (v, ...a) { return P.fillText.call(this, TX(v), ...a); };
    x.strokeText = function (v, ...a) { return P.strokeText.call(this, TX(v), ...a); };
    x.measureText = function (v) { const q = SEEN; SEEN = null; try { return P.measureText.call(this, TX(v)); } finally { SEEN = q; } };
  }
  /** dikke slab-letters met diepte, zoals in het logo */
  function slab(x, txt, cx, cy, size, col, o = {}) {
    x.save(); x.translate(cx, cy); if (o.r) x.rotate(o.r); if (o.s) x.scale(o.s, o.s);
    x.font = font(size); x.textAlign = o.align || 'center'; x.textBaseline = 'middle';
    if (o.ls) x.letterSpacing = `${o.ls * size}px`;
    let mw = x.measureText(txt).width; if (o.max && mw > o.max) { const f = o.max / mw; x.scale(f, f); }
    const d = o.depth ?? 0.07, dc = o.dc || shade(col);
    if (d > 0) { x.fillStyle = dc; const n = 6; for (let i = n; i >= 1; i--) x.fillText(txt, (d * size * i) / n * 0.6, (d * size * i) / n); }
    x.fillStyle = col; x.fillText(txt, 0, 0);
    x.restore();
  }
  function shadeHex(c) { const n = parseInt(c.slice(1), 16), f = 0.62; return `rgb(${((n >> 16) & 255) * f | 0},${((n >> 8) & 255) * f | 0},${(n & 255) * f | 0})`; }
  function shade(c) { return c === R ? DK : c === O ? '#9a4d16' : c === G ? '#183623' : c === GOLD ? '#9c6a0a' : 'rgba(0,0,0,.35)'; }
  function wrap(x, txt, size, maxW) {
    x.font = font(size); const words = String(txt || '').split(/\s+/).filter(Boolean), lines = []; let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (x.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
    if (cur) lines.push(cur); return lines.length ? lines : [''];
  }
  /** tekst passend maken in een vak: geeft regels en lettergrootte */
  function fit(x, txt, maxW, maxH, start, lh = 1.08) {
    let size = start;
    for (let i = 0; i < 30; i++) { const L = wrap(x, txt, size, maxW); if (L.length * size * lh <= maxH && L.every((l) => x.measureText(l).width <= maxW)) return { L, size }; size *= 0.92; }
    return { L: wrap(x, txt, size, maxW), size };
  }

  /* ---------- achtergrond (crème papier met snippers, zoals de intro) ---------- */
  const bgCache = { w: 0, h: 0, c: null };
  function bg(x, w, h, t) {
    if (bgCache.w !== w || bgCache.h !== h) {
      const c = bgCache.c || document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
      const rg = g.createRadialGradient(w / 2, h * 0.45, h * 0.1, w / 2, h / 2, Math.hypot(w, h) * 0.62);
      rg.addColorStop(0, '#fffaf0'); rg.addColorStop(0.6, '#fbf0dc'); rg.addColorStop(1, '#ecd9b8');
      g.fillStyle = rg; g.fillRect(0, 0, w, h);
      Object.assign(bgCache, { w, h, c });
    }
    x.drawImage(bgCache.c, 0, 0);
    /* zwevende snippers */
    const cols = ['#e9b48f', '#d9a08a', '#a9bfa8', '#f0cf9a', '#e6a77d'], s = h / 1080, sec = t / 1000;
    for (let i = 0; i < 90; i++) {
      const px = ((rnd(i) * w + sec * (6 + rnd(i + 9) * 10) * s) % (w + 20)) - 10;
      const py = ((rnd(i + 3) * h + sec * (10 + rnd(i + 5) * 14) * s) % (h + 20)) - 10;
      x.save(); x.translate(px, py); x.rotate(rnd(i + 7) * 6 + sec * (rnd(i + 2) - 0.5));
      x.globalAlpha = 0.45; x.fillStyle = cols[i % 5]; x.fillRect(-4 * s, -1.6 * s, 8 * s, 3.2 * s); x.restore();
    }
  }

  /* ---------- confetti zonder toestand: positie volgt uit de tijd ---------- */
  const CONF = [R, O, G, GOLD, '#ffffff', '#e9573f'];
  function burst(x, w, h, t, tb, n, ox, oy, dir, seed = 0, gold = false) {
    const k = (t - tb) / 1000; if (k < 0 || k > 4.5) return;
    const s = h / 1080;
    for (let i = 0; i < n; i++) {
      const j = i + seed * 1000, ang = dir + (rnd(j) - 0.5) * 1.1, sp = (900 + rnd(j + 1) * 1100) * s;
      const drag = 1.6, vx = Math.cos(ang) * sp, vy = Math.sin(ang) * sp, e = (1 - Math.exp(-drag * k)) / drag;
      const px = ox + vx * e + Math.sin(k * 3 + j) * 25 * s, py = oy + vy * e + 380 * s * k * k * 0.5 + 120 * s * k;
      if (py > h + 30) continue;
      x.save(); x.translate(px, py); x.rotate(k * (4 + rnd(j + 2) * 8) + j); x.scale(1, Math.cos(k * (6 + rnd(j + 3) * 6)));
      x.globalAlpha = clamp(4.5 - k, 0, 1); x.fillStyle = gold ? (i % 3 ? GOLD : i % 2 ? '#fff3c4' : O) : CONF[i % CONF.length];
      x.fillRect(-7 * s, -4 * s, 14 * s, 8 * s); x.restore();
    }
  }
  function rain(x, w, h, t, n, gold = false) {
    const s = h / 1080, sec = t / 1000;
    for (let i = 0; i < n; i++) {
      const sp = (90 + rnd(i + 4) * 120) * s, py = ((rnd(i) * (h + 60) + sec * sp) % (h + 60)) - 30;
      const px = rnd(i + 1) * w + Math.sin(sec * 1.3 + i) * 30 * s;
      x.save(); x.translate(px, py); x.rotate(sec * (2 + rnd(i + 2) * 3) + i); x.scale(1, Math.cos(sec * (3 + rnd(i + 3) * 4) + i));
      x.fillStyle = gold ? (i % 3 ? GOLD : '#fff3c4') : CONF[i % CONF.length]; x.fillRect(-6 * s, -3.5 * s, 12 * s, 7 * s); x.restore();
    }
  }
  function rays(x, cx, cy, rad, t, n, col, a) {
    x.save(); x.translate(cx, cy); x.rotate(t / 1000 * 0.12); x.globalAlpha *= a; x.fillStyle = col;
    for (let i = 0; i < n; i++) { const a0 = (i / n) * Math.PI * 2, a1 = a0 + Math.PI / n; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, rad, a0, a1); x.closePath(); x.fill(); }
    x.restore();
  }
  function pinShape(x, cx, cy, r, col = R) {
    x.save(); x.translate(cx, cy);
    x.beginPath(); x.moveTo(0, r * 1.55); x.bezierCurveTo(-r * 0.35, r * 1.0, -r, r * 0.55, -r, 0); x.arc(0, 0, r, Math.PI, 0); x.bezierCurveTo(r, r * 0.55, r * 0.35, r * 1.0, 0, r * 1.55); x.closePath();
    x.fillStyle = col; x.fill(); x.lineWidth = r * 0.16; x.strokeStyle = INK; x.stroke();
    x.beginPath(); x.arc(0, 0, r * 0.32, 0, 7); x.fillStyle = '#fff'; x.fill(); x.lineWidth = r * 0.1; x.stroke();
    x.restore();
  }
  function pulse(x, cx, cy, r, t, col, period = 1600) {
    for (let k = 0; k < 2; k++) {
      const ph = ((t / period) + k / 2) % 1;
      x.save(); x.globalAlpha *= (1 - ph) * 0.9; x.strokeStyle = col; x.lineWidth = r * 0.18;
      x.beginPath(); x.arc(cx, cy, r * (0.4 + ph * 2.2), 0, 7); x.stroke(); x.restore();
    }
  }
  function routeAt(k) {
    const n = ROUTE.length - 1, f = (k % 1) * n, i = Math.floor(f), m = f - i;
    return [lerp(ROUTE[i][0], ROUTE[i + 1][0], m), lerp(ROUTE[i][1], ROUTE[i + 1][1], m)];
  }
  /* glimmende titel: één keer een lichtstreep eroverheen */
  const sheenC = document.createElement('canvas');
  function titleSheen(x, bx, by, L, t, s = 1) {
    if (!ready()) return;
    const [sx, sy, sw, sh, px, py, pw, ph] = P.title, w = Math.ceil(pw * L), h = Math.ceil(ph * L);
    if (sheenC.width !== w || sheenC.height !== h) { sheenC.width = w; sheenC.height = h; }
    const g = sheenC.getContext('2d'); g.clearRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; g.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
    const k = ((t / 1000) % 5) / 1.2;
    if (k < 1) {
      g.globalCompositeOperation = 'source-atop'; const cx = lerp(-0.3 * w, 1.3 * w, k);
      const lg = g.createLinearGradient(cx - w * 0.12, 0, cx + w * 0.12, h * 0.4);
      lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.5, 'rgba(255,240,210,.75)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = lg; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over';
    }
    const cx = bx + (px + pw / 2) * L, cy = by + (py + ph / 2) * L;
    x.save(); x.translate(cx, cy); x.scale(s, s); x.drawImage(sheenC, -w / 2, -h / 2); x.restore();
  }
  function livePill(x, w, h, t, label = 'LIVE') {
    const s = h / 1080, px = w - 60 * s, py = 60 * s;
    x.save(); x.font = `700 ${34 * s}px "IBM Plex Sans Condensed", sans-serif`; x.textBaseline = 'middle'; x.textAlign = 'right';
    const tw = x.measureText(label).width, bw = tw + 136 * s;
    x.fillStyle = R; rrect(x, px - bw, py - 28 * s, bw, 56 * s, 28 * s); x.fill();
    x.fillStyle = '#fff'; x.globalAlpha = (Math.sin(t / 220) > -0.2) ? 1 : 0.25; x.beginPath(); x.arc(px - bw + 32 * s, py, 11 * s, 0, 7); x.fill();
    /* camera-icoontje */
    x.globalAlpha = 1; const cx0 = px - bw + 56 * s; rrect(x, cx0, py - 12 * s, 30 * s, 24 * s, 5 * s); x.fill();
    x.beginPath(); x.moveTo(cx0 + 32 * s, py - 4 * s); x.lineTo(cx0 + 44 * s, py - 11 * s); x.lineTo(cx0 + 44 * s, py + 11 * s); x.lineTo(cx0 + 32 * s, py + 4 * s); x.closePath(); x.fill();
    x.fillText(label, px - 24 * s, py + 2 * s); x.restore();
  }
  /* lampje met gloed; k = 0..1 hoe fel */
  function blink(x, bx, by, r, col, k) {
    if (k <= 0) return;
    x.save(); x.globalAlpha *= k; const g = x.createRadialGradient(bx, by, 0, bx, by, r * 4.5); const c2 = col === '#ffffff' ? '#fff6c8' : col; g.addColorStop(0, c2); g.addColorStop(0.3, c2 + 'aa'); g.addColorStop(1, c2 + '00');
    x.fillStyle = g; x.beginPath(); x.arc(bx, by, r * 4.5, 0, 7); x.fill(); x.fillStyle = '#fff'; x.strokeStyle = col === '#ffffff' ? 'rgba(60,70,80,.55)' : col; x.lineWidth = r * 0.3; x.beginPath(); x.arc(bx, by, r * 0.6, 0, 7); x.fill(); x.stroke(); x.restore();
  }
  function rrect(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  function brand(x, w, h, txt = 'WAT IS LOOS IN BAEK') {
    const s = h / 1080; x.save();
    x.font = `700 ${26 * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${3 * s}px`; const tw = x.measureText(txt).width;
    x.fillStyle = G; x.fillRect(0, h - 74 * s, tw + 120 * s, 46 * s); x.fillStyle = O; x.fillRect(tw + 120 * s, h - 74 * s, 14 * s, 46 * s);
    x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.fillText(txt, 60 * s, h - 50 * s); x.restore();
  }
  /* logo in rijksoverheidsstijl (parodie): blauw lint met wapentje, woordmerk ernaast. Geeft de breedte terug. */
  function rijk(x, lx, ty, H, col = '#1a1a1a', lines = ['Ministerie', 'Vastelaoves Zaake'], dry = false) {
    const bw = H * 0.3, gap = H * 0.09, fs = H * 0.16;
    x.save(); x.font = `${fs}px Georgia, "Times New Roman", serif`; x.letterSpacing = '0px';
    const tw = Math.max(...lines.map((l) => x.measureText(l).width)), W = bw + gap + tw;
    if (dry) { x.restore(); return W; }
    x.fillStyle = '#154273'; x.fillRect(lx, ty, bw, H);
    const cx = lx + bw / 2, sw = bw * 0.62, sh = bw * 0.74, sy = ty + H * 0.56;
    x.fillStyle = '#fff'; x.beginPath(); x.moveTo(cx - sw / 2, sy); x.lineTo(cx + sw / 2, sy); x.lineTo(cx + sw / 2, sy + sh * 0.5);
    x.quadraticCurveTo(cx + sw / 2, sy + sh * 0.92, cx, sy + sh); x.quadraticCurveTo(cx - sw / 2, sy + sh * 0.92, cx - sw / 2, sy + sh * 0.5); x.closePath(); x.fill();
    const cb = sy - bw * 0.06, cwid = sw * 0.84, chh = bw * 0.2;
    x.beginPath(); x.moveTo(cx - cwid / 2, cb); x.lineTo(cx - cwid / 2, cb - chh * 0.7); x.lineTo(cx - cwid / 4, cb - chh * 0.35); x.lineTo(cx, cb - chh); x.lineTo(cx + cwid / 4, cb - chh * 0.35); x.lineTo(cx + cwid / 2, cb - chh * 0.7); x.lineTo(cx + cwid / 2, cb); x.closePath(); x.fill();
    x.fillStyle = '#154273'; x.font = `700 ${sh * 0.46}px Georgia, serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('11', cx, sy + sh * 0.44);
    x.fillStyle = col; x.font = `${fs}px Georgia, "Times New Roman", serif`; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    lines.forEach((l, i) => x.fillText(l, lx + bw + gap, ty + H * 0.6 + i * fs * 1.2));
    x.restore(); return W;
  }

  /* ---------- scènes ---------- */
  const SC = {};
  /* het logo, levend: sluit aan op het eindbeeld van de intro */
  SC.logo = (x, w, h, t) => {
    const L = Math.min(h * 0.97, w * 0.62), bx = (w - L) / 2, by = (h - L) / 2, sec = t / 1000;
    part(x, 'left', bx, by, L, { dy: Math.sin(sec * 1.3) * L * 0.006, r: Math.sin(sec * 0.9) * 0.012 });
    part(x, 'right', bx, by, L, { dy: Math.sin(sec * 1.3 + 2) * L * 0.006, r: Math.sin(sec * 0.9 + 1) * 0.012 });
    part(x, 'ring', bx, by, L, { r: Math.sin(sec * 0.55) * 0.07 });
    logoMap(x, bx, by, L, t);
    const k = sec % 4, pop = k < 0.45 ? 1 + 0.045 * Math.sin((k / 0.45) * Math.PI) : 1;
    titleSheen(x, bx, by, L, t, pop);
    part(x, 'sub', bx, by, L);
  };
  /* ALLEWIEL! – drie keer, met confetti */
  SC.allewiel = (x, w, h, t, st, u) => {
    const sec = t / 1000, beats = [0.15, 0.8, 1.45], cols = [R, GOLD, G];
    { const ka = eOut(seg(u, 0, 0.6)); x.save(); x.globalAlpha *= ka; rays(x, w / 2, h * 0.47, Math.hypot(w, h), t, 22, 'rgba(232,121,30,.10)', 1); x.restore(); }
    let bi = -1; beats.forEach((b, i) => { if (u >= b) bi = i; });
    if (bi >= 0) {
      const lb = u - beats[bi], k = eBack(seg(lb, 0, 0.35)), sh = Math.max(0, 1 - lb / 0.4) * h * 0.02;
      const idle = u > 2.2 ? 1 + 0.03 * Math.max(0, Math.sin((u - 2.2) * Math.PI / 0.6)) ** 6 : 1;
      slab(x, 'ALLEWIEL!', w / 2 + Math.sin(lb * 70) * sh, h * 0.47 + Math.cos(lb * 60) * sh, h * 0.26, u > 2.2 ? R : cols[bi],
        { s: lerp(1.9, 1, k) * idle, r: -0.05 + Math.sin(sec * 1.5) * 0.015, max: w * 0.86 });
      const dots = beats.length;
      for (let i = 0; i < dots; i++) { x.fillStyle = i <= bi ? cols[i] : 'rgba(0,0,0,.12)'; x.beginPath(); x.arc(w / 2 + (i - 1) * h * 0.06, h * 0.7, h * 0.016, 0, 7); x.fill(); }
    }
    const L = h * 1.1; part(x, 'sub', w / 2 - (0.2535 + 0.246) * L, h * 0.8 - 0.9265 * L, L, { a: eOut(seg(u, 1.6, 2.1)) });
    beats.forEach((b, i) => { const tb = st.t0 + b * 1000; burst(x, w, h, t, tb, 70, 0, h, -1.0, i * 2); burst(x, w, h, t, tb, 70, w, h, -Math.PI + 1.0, i * 2 + 1); });
    if (u > 2) rain(x, w, h, t, 50);
  };
  /* echt lakzegel: hoogtekaart (gesmolten rand, ingedrukte stempel, letters) en daarna per pixel belicht */
  let ZEGEL = null;
  function zegel() {
    if (ZEGEL) return ZEGEL;
    const N = 520, M = N / 2, mk = () => { const c = document.createElement('canvas'); c.width = c.height = N; return c; };
    const rand = (a) => 212 + 11 * Math.sin(a * 3 + 0.6) + 8 * Math.sin(a * 5 + 2.1) + 5 * Math.sin(a * 9 + 1) + 26 * Math.exp(-(((a - 1.95) / 0.2) ** 2)) + 19 * Math.exp(-(((a - 4.2) / 0.16) ** 2)) + 15 * Math.exp(-(((a - 0.35) / 0.15) ** 2));
    const S = mk(), q = S.getContext('2d', { willReadFrequently: true }); q.fillStyle = '#000'; q.fillRect(0, 0, N, N); q.strokeStyle = q.fillStyle = '#fff'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.filter = 'blur(1.6px)';
    q.lineWidth = 5; q.beginPath(); q.arc(M, M, 146, 0, 7); q.stroke(); q.lineWidth = 2.5; q.beginPath(); q.arc(M, M, 101, 0, 7); q.stroke();
    q.font = '700 25px "IBM Plex Sans Condensed", sans-serif'; [...'· MINISTERIE VASTELAOVES ZAAKE · DEN HAAG '].forEach((c, i, A) => { q.save(); q.translate(M, M); q.rotate(i / A.length * Math.PI * 2 - 1.35); q.fillText(c, 0, -123); q.restore(); });
    /* kroontje met DH */
    q.font = font(92); q.fillText('DH', M, M + 28); q.beginPath(); q.moveTo(M - 46, M - 26); q.lineTo(M - 56, M - 66); q.lineTo(M - 27, M - 46); q.lineTo(M, M - 78); q.lineTo(M + 27, M - 46); q.lineTo(M + 56, M - 66); q.lineTo(M + 46, M - 26); q.closePath(); q.fill(); for (const [a, b] of [[-56, -70], [0, -82], [56, -70]]) { q.beginPath(); q.arc(M + a, M + b, 6.5, 0, 7); q.fill(); }
    const sd = q.getImageData(0, 0, N, N).data, H = new Float32Array(N * N), A = new Float32Array(N * N);
    const gr = (a, b) => { const i = Math.floor(a), j = Math.floor(b), f = a - i, g = b - j, n = (p, r) => rnd(p * 57 + r * 131 + 7), s = f * f * (3 - 2 * f), t = g * g * (3 - 2 * g); return lerp(lerp(n(i, j), n(i + 1, j), s), lerp(n(i, j + 1), n(i + 1, j + 1), s), t); };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dx = x - M, dy = y - M, r = Math.hypot(dx, dy), a = (Math.atan2(dy, dx) + Math.PI * 2) % (Math.PI * 2), e = rand(a) - r, o = y * N + x; A[o] = clamp(e / 1.6, 0, 1); if (e <= 0) continue;
      let h = 30 * Math.sqrt(1 - (1 - clamp(e / 34, 0, 1)) ** 2); const wal = r - 158; h -= 15 * (1 - clamp((wal + 6) / 14, 0, 1) ** 2 * (3 - 2 * clamp((wal + 6) / 14, 0, 1))); h += 4 * Math.exp(-(((r - 172) / 9) ** 2)); h += gr(x / 34, y / 34) * 5 + gr(x / 11, y / 11) * 1.1; h += sd[o * 4] / 255 * 7; H[o] = h; }
    const C = mk(), c = C.getContext('2d'), I = c.createImageData(N, N), d = I.data, L = [-0.5, -0.62, 0.6], ll = Math.hypot(...L), hv = [L[0] / ll, L[1] / ll, L[2] / ll + 1], hm = Math.hypot(...hv);
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const o = y * N + x; if (!A[o]) continue; let nx = (H[o - 1] - H[o + 1]) * 0.62, ny = (H[o - N] - H[o + N]) * 0.62, nz = 1; const m = Math.hypot(nx, ny, nz); nx /= m; ny /= m; nz /= m;
      const df = Math.max(0, (nx * L[0] + ny * L[1] + nz * L[2]) / ll), sh = Math.max(0, (nx * hv[0] + ny * hv[1] + nz * hv[2]) / hm), sp = Math.pow(sh, 42) * 0.62 + Math.pow(sh, 9) * 0.12, am = 0.34 + 0.16 * nz, li = am + df * 0.72; d[o * 4] = Math.min(255, 176 * li + 255 * sp); d[o * 4 + 1] = Math.min(255, 24 * li + 225 * sp); d[o * 4 + 2] = Math.min(255, 26 * li + 215 * sp); d[o * 4 + 3] = A[o] * 255; }
    c.putImageData(I, 0, 0);
    /* breuk: grillige barsten vanuit één punt, de scherven delen precies dezelfde randen */
    const Z = [M + 18, M - 12], hoek = [0.25, 0.95, 1.6, 2.3, 3.05, 3.7, 4.45, 5.2, 5.75], lijn = hoek.map((a, i) => { const P = [Z.slice()]; for (let r = 26, k = 0; r < 300; r += 18 + rnd(i * 9 + k) * 16, k++) { const b = a + (rnd(i * 31 + k * 7 + 3) - 0.5) * 0.3; P.push([Z[0] + Math.cos(b) * r, Z[1] + Math.sin(b) * r]); } return P; });
    const sch = [], kn = (i) => 4 + (i % 2); for (let i = 0; i < lijn.length; i++) { const p = lijn[i], n = lijn[(i + 1) % lijn.length], a = Math.min(kn(i), p.length - 2), b = Math.min(kn(i), n.length - 2), mid = [(p[a][0] + n[b][0]) / 2 + (rnd(i + 80) - 0.5) * 22, (p[a][1] + n[b][1]) / 2 + (rnd(i + 90) - 0.5) * 22]; if (i % 3 !== 1) { sch.push([...p.slice(0, a + 1), mid, ...n.slice(0, b + 1).reverse()]); sch.push([...p.slice(a), ...n.slice(b).reverse(), mid]); } else sch.push([...p, ...n.slice().reverse()]); }
    const stuk = sch.map((P, i) => { let ax = 0, ay = 0, k = 0; P.forEach(([a, b]) => { const r = Math.hypot(a - M, b - M), f = r > 200 ? 200 / r : 1; ax += M + (a - M) * f; ay += M + (b - M) * f; k++; }); ax /= k; ay /= k; const g = Math.atan2(ay - Z[1], ax - Z[0]); return { P, x: ax, y: ay, vx: Math.cos(g) * (150 + rnd(i + 5) * 190), vy: Math.sin(g) * 150 - 170 - rnd(i + 15) * 170, w: (rnd(i + 25) - 0.5) * 7, k: rnd(i + 35) * 6.28, kw: 3 + rnd(i + 45) * 5 }; });
    ZEGEL = { N, M, C, lijn, stuk, Z }; return ZEGEL;
  }
  /* br: 0-1 barsten groeien; val: seconden na het breken (<0 = nog heel). R = straal op het scherm */
  function tekenZegel(x, R, br, val) {
    const Q = zegel(), f = R / 212; x.save(); x.scale(f, f); x.translate(-Q.M, -Q.M);
    if (val < 0) {
      x.save(); x.shadowColor = 'rgba(60,30,10,.5)'; x.shadowBlur = 22 * f; x.shadowOffsetX = 5 * f; x.shadowOffsetY = 9 * f; x.drawImage(Q.C, 0, 0); x.restore();
      if (br > 0) { x.save(); x.beginPath(); x.arc(Q.M, Q.M, 214, 0, 7); x.clip(); x.lineJoin = 'round'; for (const [dx, dy, c, w] of [[1.6, 2, 'rgba(255,150,130,.55)', 2.2], [0, 0, 'rgba(48,3,5,.95)', 2.8]]) { x.strokeStyle = c; Q.lijn.forEach((P, i) => { const k = clamp(br * 1.5 - (i * 5 % 9) * 0.055, 0, 1) * (P.length - 1); if (k <= 0) return; x.lineWidth = w * (0.5 + 0.7 * br); x.beginPath(); x.moveTo(P[0][0] + dx, P[0][1] + dy); for (let j = 1; j <= Math.ceil(k) && j < P.length; j++) { const q = Math.min(1, k - j + 1); x.lineTo(lerp(P[j - 1][0], P[j][0], q) + dx, lerp(P[j - 1][1], P[j][1], q) + dy); } x.stroke(); }); } x.restore(); }
    } else {
      const v = val;
      for (const s of Q.stuk) { const px = s.vx * v * 1.5, py = s.vy * v * 1.2 + 1050 * v * v, kp = Math.cos(Math.min(1.35, v * s.kw * 0.5)), al = 1 - seg(v, 0.75, 1.05); if (al <= 0) continue;
        x.save(); x.globalAlpha *= al; x.translate(s.x + px, s.y + py); x.rotate(s.w * v); x.scale(1, Math.max(0.25, kp)); x.translate(-s.x, -s.y);
        const pad = () => { x.beginPath(); s.P.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); };
        /* breukvlak: dezelfde scherf donkerder eronder geeft dikte */
        x.save(); x.translate(3, 13); pad(); x.clip(); x.drawImage(Q.C, 0, 0); x.globalCompositeOperation = 'source-atop'; x.restore(); x.save(); x.translate(3, 13); pad(); x.clip(); x.beginPath(); x.arc(Q.M, Q.M, 207, 0, 7); x.fillStyle = '#5d0a0e'; x.fill(); x.restore();
        pad(); x.clip(); x.drawImage(Q.C, 0, 0); x.restore(); }
      for (let i = 0; i < 70; i++) { const a = rnd(i + 200) * 6.283, sp = 160 + rnd(i + 300) * 620, r0 = rnd(i + 400) * 150, px = Q.Z[0] + Math.cos(a) * (r0 + sp * v), py = Q.Z[1] + Math.sin(a) * (r0 + sp * v * 0.8) - 140 * v + 1050 * v * v, r = 2 + rnd(i + 500) * 6, al = 1 - seg(v, 0.5, 0.95); if (al <= 0) continue; x.save(); x.globalAlpha *= al; x.translate(px, py); x.rotate(a + v * 9 * (rnd(i) - 0.5)); x.fillStyle = ['#8f1418', '#b3201f', '#6a0c10', '#cf4a3e'][i % 4]; x.beginPath(); x.moveTo(-r, -r * 0.5); x.lineTo(r * 0.7, -r * 0.8); x.lineTo(r, r * 0.4); x.lineTo(-r * 0.4, r * 0.8); x.closePath(); x.fill(); x.restore(); }
    }
    x.restore();
  }
  /* aangetekende brief uit Den Haag: eerst breekt het lakzegel van de minister, groot in beeld */
  const BR_D = 1.7;
  SC.brief = (x, w, h, t, st, u0) => {
    const u = u0 < 1 ? u0 : Math.max(1, u0 - BR_D), breek = u0 - 2.35, zoom = eInOut(seg(u0, 0.85, 1.5)) * (1 - eInOut(seg(u0, 2.75, 3.3)));
    const s = h / 1080, ew = 760 * s, eh = 480 * s;
    const fly = eBack(seg(u, 0, 0.9)), ex = lerp(w + ew, w / 2, fly), ey = lerp(-eh, h * 0.55, fly), er = lerp(0.9, -0.04, fly);
    const open = eOut(seg(u, 1.4, 1.9)), slide = eOut(seg(u, 1.9, 2.7)), big = eOut(seg(u, 2.7, 3.4));
    if (zoom > 0) { const zx = ex, zy = ey + 24 * h / 1080; x.save(); x.fillStyle = `rgba(30,20,10,${0.28 * zoom})`; x.fillRect(0, 0, w, h); x.translate(lerp(zx, w / 2, zoom), lerp(zy, h / 2, zoom)); x.scale(1 + 1.75 * zoom, 1 + 1.75 * zoom); x.translate(-zx, -zy); }
    const envA = 1 - seg(u, 2.9, 3.4);
    /* papier achter de envelop */
    const pw = lerp(ew * 0.88, Math.min(w * 0.78, h * 1.25), big), ph = lerp(eh * 0.8, h * 0.8, big);
    const pcx = lerp(ex, w / 2, big), pcy = lerp(ey - slide * eh * 0.55, h / 2, big);
    const drawPaper = () => {
      if (u < 1.9) return;
      x.save(); x.translate(pcx, pcy); x.rotate(lerp(er, 0.012, big));
      x.shadowColor = 'rgba(0,0,0,.18)'; x.shadowBlur = 30 * s; x.fillStyle = '#fffdf7'; x.fillRect(-pw / 2, -ph / 2, pw, ph); x.shadowBlur = 0;
      x.strokeStyle = PEACH; x.lineWidth = 3 * s; x.strokeRect(-pw / 2 + 18 * s, -ph / 2 + 18 * s, pw - 36 * s, ph - 36 * s);
      if (big > 0) {
        x.globalAlpha = big;
        x.font = `600 ${30 * s * big}px "IBM Plex Sans Condensed", sans-serif`; x.fillStyle = G; x.textAlign = 'left'; x.textBaseline = 'top';
        { const LH = 150 * s * big; rijk(x, -LH * 0.15, -ph / 2, LH, INK); }
        x.fillStyle = G; x.font = `600 ${28 * s * big}px "IBM Plex Sans Condensed", sans-serif`; x.textAlign = 'left'; x.textBaseline = 'top';
        x.fillText('Aan: de Burgemeister van Baek', -pw / 2 + 60 * s, -ph / 2 + 170 * s);
        x.textAlign = 'right'; x.fillText('Den Haag, 11-11', pw / 2 - 60 * s, -ph / 2 + 170 * s);
        const f = fit(x, (st.brief || '').toUpperCase(), pw - 160 * s, ph * 0.5, 120 * s);
        f.L.forEach((l, i) => slab(x, l, 0, -f.size * 1.1 * (f.L.length - 1) / 2 + i * f.size * 1.1 + 20 * s, f.size, R, { depth: 0.05 }));
        /* stempel */
        const sa = eBack(seg(u, 3.5, 3.85));
        if (sa > 0) {
          x.save(); x.translate(pw / 2 - 300 * s, ph / 2 - 130 * s); x.rotate(-0.22); x.scale(lerp(2.4, 1, sa), lerp(2.4, 1, sa)); x.globalAlpha = Math.min(1, sa) * 0.9;
          x.strokeStyle = R; x.lineWidth = 9 * s; x.strokeRect(-250 * s, -62 * s, 500 * s, 124 * s); x.lineWidth = 3 * s; x.strokeRect(-236 * s, -48 * s, 472 * s, 96 * s);
          x.fillStyle = R; x.font = font(62 * s); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('AANGETEIKEND', 0, 5 * s, 450 * s); x.restore();
        }
      }
      x.restore();
    };
    /* envelop: achterkant, papier, voorkant */
    if (envA > 0) {
      x.save(); x.globalAlpha = envA; x.translate(ex, ey); x.rotate(er);
      x.shadowColor = 'rgba(0,0,0,.2)'; x.shadowBlur = 30 * s; x.fillStyle = '#efe0c4'; x.fillRect(-ew / 2, -eh / 2, ew, eh); x.shadowBlur = 0;
      /* open klep naar achteren */
      if (open > 0.5) { x.fillStyle = '#e6d3b0'; x.beginPath(); x.moveTo(-ew / 2, -eh / 2); x.lineTo(ew / 2, -eh / 2); x.lineTo(0, -eh / 2 - eh * 0.55 * (open - 0.5) * 2); x.closePath(); x.fill(); }
      x.restore();
    }
    if (u < 2.7) drawPaper();
    if (envA > 0) {
      x.save(); x.globalAlpha = envA; x.translate(ex, ey); x.rotate(er);
      x.fillStyle = '#f6ead4'; x.beginPath(); x.moveTo(-ew / 2, -eh / 2); x.lineTo(0, eh * 0.08); x.lineTo(ew / 2, -eh / 2); x.lineTo(ew / 2, eh / 2); x.lineTo(-ew / 2, eh / 2); x.closePath(); x.fill();
      x.strokeStyle = '#d8c39d'; x.lineWidth = 3 * s; x.beginPath(); x.moveTo(-ew / 2, eh / 2); x.lineTo(-ew * 0.05, -eh * 0.02); x.moveTo(ew / 2, eh / 2); x.lineTo(ew * 0.05, -eh * 0.02); x.stroke();
      if (open <= 0.5) {
        const fk = 1 - open * 2; x.fillStyle = '#ead9b9'; x.beginPath(); x.moveTo(-ew / 2, -eh / 2); x.lineTo(ew / 2, -eh / 2); x.lineTo(0, -eh / 2 + eh * 0.55 * fk); x.closePath(); x.fill();
        x.strokeStyle = '#d8c39d'; x.stroke();
      }
      x.font = `600 ${28 * s}px "IBM Plex Sans Condensed", sans-serif`; x.fillStyle = INK; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
      x.fillText('Aangeteikend · Den Haag', -ew / 2 + 40 * s, eh / 2 - 40 * s);
      x.restore();
    }
    /* lakzegel: barst, breekt, de scherven vallen weg */
    if (breek < 1.1) { x.save(); x.translate(ex, ey); x.rotate(er); x.translate(0, -eh / 2 + eh * 0.55); const tr = breek < 0 ? seg(u0, 1.55, 2.35) : 0; x.translate(Math.sin(t * 0.09) * 1.6 * s * tr, Math.cos(t * 0.11) * 1.2 * s * tr); tekenZegel(x, 92 * s, seg(u0, 1.55, 2.3), breek); x.restore(); }
    if (zoom > 0) x.restore();
    if (u >= 2.7) drawPaper();
  };
  /* Wat is loos in Baek – nieuwsopener met paparazzi-flitsen */
  SC.nieuws = (x, w, h, t, st, u) => {
    const s = h / 1080;
    rays(x, w / 2, h * 0.42, Math.hypot(w, h), t, 18, 'rgba(224,123,46,.10)', 1);
    const k1 = eBack(seg(u, 0.2, 0.6)), k2 = eBack(seg(u, 0.55, 0.95)), k3 = eBack(seg(u, 0.9, 1.3));
    if (k1 > 0) slab(x, 'WAT IS', w / 2, h * 0.22, h * 0.14, R, { s: lerp(2, 1, k1), r: -0.04 });
    if (k2 > 0) slab(x, 'LOOS', w / 2, h * 0.4, h * 0.22, GOLD, { s: lerp(2.2, 1, k2), r: -0.04 });
    if (k3 > 0) slab(x, 'IN BAEK?', w / 2, h * 0.6, h * 0.17, G, { s: lerp(2, 1, k3), r: -0.04 });
    /* flitsen */
    for (let i = 0; i < 40; i++) {
      const tf = 0.3 + i * 0.27 + rnd(i) * 0.15, lu = u - tf; if (lu < 0 || lu > 0.35) continue;
      if (u > 3 && rnd(i + 50) > 0.45) continue;
      const px = rnd(i + 11) * w, py = rnd(i + 12) * h * 0.8 + h * 0.05, a = 1 - lu / 0.35, r = (60 + rnd(i + 13) * 90) * s * (1 + lu * 2);
      const gr = x.createRadialGradient(px, py, 0, px, py, r * 2.5); gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(0.3, `rgba(255,248,220,${a * 0.6})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = gr; x.fillRect(px - r * 2.5, py - r * 2.5, r * 5, r * 5);
      x.save(); x.translate(px, py); x.rotate(rnd(i) * 3); x.globalAlpha = a; x.fillStyle = '#fff';
      for (let j = 0; j < 4; j++) { x.rotate(Math.PI / 4); x.fillRect(-r * 1.2, -2 * s, r * 2.4, 4 * s); } x.restore();
      if (lu < 0.06 && rnd(i + 20) > 0.7) { x.fillStyle = `rgba(255,255,255,${0.5 * (1 - lu / 0.06)})`; x.fillRect(0, 0, w, h); }
    }
    /* breaking-balk */
    const bk = eOut(seg(u, 1.5, 2)); if (bk > 0 && st.nieuws) {
      const bh = 96 * s, by = h - bh - 70 * s, lab = 'BREAKEND NUUTS';
      x.save(); x.translate(lerp(-w, 0, bk), 0);
      x.fillStyle = '#fff'; x.fillRect(0, by, w, bh); x.fillStyle = R; x.font = font(46 * s); const lw = x.measureText(lab).width + 70 * s;
      x.fillRect(0, by, lw, bh); x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillText(lab, 35 * s, by + bh / 2 + 3 * s);
      x.beginPath(); x.rect(lw, by, w - lw, bh); x.clip();
      x.fillStyle = INK; x.font = `700 ${50 * s}px "IBM Plex Sans Condensed", sans-serif`; const tw = x.measureText(st.nieuws).width;
      const avail = w - lw - 60 * s, off = tw > avail ? ((u - 2) * 180 * s) % (tw + w) : 0;
      x.fillText(st.nieuws, lw + 30 * s + (tw > avail ? w - lw - off : 0), by + bh / 2 + 2 * s); x.restore();
    }
    livePill(x, w, h, t);
  };
  /* live vanuit een locatie in Limburg */
  /* ---------- eigen look & feel per plaats: kleuren, ondertitel en een silhouet van de bekende gebouwen ---------- */
  const THEME = [
    { c: '#2e5e3a', a: '#c9a24a', sky: '#dfe8d2', tag: 'Grotte, mergel & kasteile', sil: '#2e5e3a' }, // Valkenburg
    { c: '#1f4e8c', a: '#f2b632', sky: '#dce6f2', tag: 'Aan de Maos · Sjtad van lol en plezeer', sil: '#1f4e8c' }, // Venlo
    { c: '#e07b2e', a: '#2e5e3a', sky: '#fbe3c8', tag: 'Appelsienesjtad · De Mert', sil: '#b85a1c' }, // Sittard
    { c: '#c0402a', a: '#2b2b2b', sky: '#f6dcd2', tag: 'Vriethof & Mooswief', sil: '#9a2f1e' }, // Maastricht
    { c: '#2e5e3a', a: '#f2b632', sky: '#f3e7c4', tag: 'Ôs Baek · Leechsjtoet & vleegveld', sil: '#24492e' }, // Baek
  ];
  /* hulpjes om gebouwen te tekenen (op een 1920×1080-raster, grond = 1080) */
  function B(g) {
    return {
      rect: (x0, y0, x1, y1) => g.rect(x0, y0, x1 - x0, y1 - y0),
      spire: (cx, w, y0, y1) => { g.moveTo(cx - w / 2, y0); g.lineTo(cx, y1); g.lineTo(cx + w / 2, y0); g.closePath(); },
      gable: (x0, x1, y0, top) => { g.moveTo(x0, y0); g.lineTo((x0 + x1) / 2, top); g.lineTo(x1, y0); g.closePath(); },
      step: (x0, x1, y0, top, n = 3) => { const sw = (x1 - x0) / (2 * n + 1), sh = (y0 - top) / (n + 1); g.moveTo(x0, y0); for (let i = 0; i <= n; i++) { g.lineTo(x0 + i * sw, y0 - i * sh); g.lineTo(x0 + (i + 1) * sw, y0 - i * sh); } g.lineTo(x0 + (n + 1) * sw, top); g.lineTo(x1 - (n + 1) * sw, top); for (let i = n; i >= 0; i--) { g.lineTo(x1 - (i + 1) * sw, y0 - i * sh); g.lineTo(x1 - i * sw, y0 - i * sh); } g.closePath(); },
      dome: (cx, cy, r) => { g.moveTo(cx - r, cy); g.arc(cx, cy, r, Math.PI, 0); g.closePath(); },
      hill: (x0, x1, peak, ytop) => { g.moveTo(x0, 1080); g.bezierCurveTo(x0 + (peak - x0) * 0.5, 1080, peak - (x1 - x0) * 0.18, ytop, peak, ytop); g.bezierCurveTo(peak + (x1 - x0) * 0.18, ytop, x1 - (x1 - peak) * 0.5, 1080, x1, 1080); g.closePath(); },
      jag: (x0, x1, y, amp, n) => { const sw = (x1 - x0) / n; for (let i = 0; i < n; i++) g.lineTo(x0 + (i + 0.5) * sw, y - (i % 2 ? 0 : amp) - (Math.sin(i * 7.3) * amp * 0.4)), g.lineTo(x0 + (i + 1) * sw, y - (i % 2 ? amp : 0)); },
    };
  }
  /* statische silhouetten (één keer getekend en bewaard). Per plaats de echte bekende gebouwen, op een 1920×1080-raster (grond = 1080).
     SIL tekent de vormen, SILD daarna de lichtere details (ramen, klokken, poorten, vakwerk). */
  function B2(g) {
    const b = B(g);
    return Object.assign(b, {
      arch: (x0, y0, w, h) => { g.moveTo(x0, y0 + h); g.lineTo(x0, y0 + w / 2); g.arc(x0 + w / 2, y0 + w / 2, w / 2, Math.PI, 0); g.lineTo(x0 + w, y0 + h); g.closePath(); },
      circ: (cx, cy, r) => { g.moveTo(cx + r, cy); g.arc(cx, cy, r, 0, Math.PI * 2); },
      poly: (...p) => { g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); },
      crenel: (x0, x1, y, mh, n) => { const sw = (x1 - x0) / n; for (let i = 0; i < n; i += 2) b.rect(x0 + i * sw, y - mh, x0 + (i + 1) * sw, y + 1); },
      onion: (cx, y, r) => { g.moveTo(cx - r * 0.35, y); g.bezierCurveTo(cx - r * 1.25, y - r * 0.55, cx - r * 0.45, y - r * 1.35, cx, y - r * 2); g.bezierCurveTo(cx + r * 0.45, y - r * 1.35, cx + r * 1.25, y - r * 0.55, cx + r * 0.35, y); g.closePath(); },
      tree: (cx, y, r) => { b.rect(cx - r * 0.12, y - r * 0.9, cx + r * 0.12, y); g.moveTo(cx + r, y - r * 1.6); g.arc(cx, y - r * 1.6, r, 0, Math.PI * 2); g.moveTo(cx + r * 0.75, y - r * 2.2); g.arc(cx - r * 0.1, y - r * 2.25, r * 0.75, 0, Math.PI * 2); },
      houses: (x0, x1, base, seed, step) => { let x = x0, i = 0; while (x < x1 - 30) { const hw = 46 + rnd(seed + i) * 26, ht = 70 + rnd(seed + i + 40) * 55, y0 = base - ht; b.rect(x, y0, x + hw, base); if (step && i % 2) b.step(x, x + hw, y0, y0 - 40, 2); else b.gable(x - 2, x + hw + 2, y0, y0 - 30 - rnd(seed + i + 9) * 18); x += hw + 2; i++; } },
      wins: (x0, y0, cols, rows, dx, dy, ww, wh, arched) => { for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x = x0 + c * dx, y = y0 + r * dy; if (arched) b.arch(x, y, ww, wh); else b.rect(x, y, x + ww, y + wh); } },
      houseWins: (x0, x1, base, seed) => { let x = x0, i = 0; while (x < x1 - 30) { const hw = 46 + rnd(seed + i) * 26, ht = 70 + rnd(seed + i + 40) * 55; for (let r = 0; r < Math.floor(ht / 38); r++) { b.rect(x + 9, base - ht + 14 + r * 36, x + 19, base - ht + 30 + r * 36); b.rect(x + hw - 19, base - ht + 14 + r * 36, x + hw - 9, base - ht + 30 + r * 36); } x += hw + 2; i++; } },
    });
  }
  const SIL = [
    /* Valkenburg: kasteelruïne op de Heunsberg, Wilhelminatoren op de Cauberg, Geulpoort, Grendelpoort, Sint-Nicolaaskerk, kabelbaan */
    (g, b) => {
      /* heuvels achter: dicht, maar lichter van kleur, zodat de huizen ervoor goed uitkomen en er niets doorheen schijnt */
      b.hill(-60, 960, 430, 800); b.hill(980, 1980, 1480, 820); g.fill(); g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(251,243,230,.42)'; g.fill(); g.restore(); g.beginPath();
      b.hill(120, 1020, 560, 880); g.fill(); g.beginPath();
      // ruïne: ringmuur met kapotte bovenkant, donjon, tweede toren, poortgebouw
      b.poly(395, 890, 395, 812, 418, 806, 430, 820, 452, 800, 470, 812, 470, 790, 540, 790, 552, 805, 590, 798, 612, 812, 640, 800, 640, 760, 692, 760, 692, 810, 712, 822, 725, 836, 725, 890);
      b.poly(462, 892, 462, 700, 476, 692, 484, 708, 500, 686, 512, 700, 526, 690, 548, 704, 548, 892);
      b.crenel(636, 696, 760, 14, 5); b.rect(598, 830, 632, 892);
      b.rect(370, 850, 400, 892); b.spire(385, 40, 850, 815);
      [[250, 860, 26], [300, 868, 30], [760, 870, 28], [820, 875, 34], [900, 885, 30], [1120, 880, 34], [1190, 868, 30], [1700, 850, 30], [1760, 862, 34], [1830, 870, 28]].forEach(([cx, y, r]) => b.tree(cx, y, r));
      // Wilhelminatoren
      b.poly(1484, 842, 1491, 680, 1509, 680, 1516, 842); b.rect(1472, 664, 1528, 682); b.gable(1468, 1532, 664, 632); b.rect(1498, 596, 1502, 634); b.poly(1502, 598, 1530, 606, 1502, 614);
      // kabelbaanmasten
      for (const [mx, my] of [[960, 905], [1220, 892]]) b.poly(mx - 16, my, mx - 3, my - 80, mx + 3, my - 80, mx + 16, my);
      // Geulpoort: twee ronde torens met spitse daken en de poort
      b.rect(196, 940, 236, 1080); b.spire(216, 50, 940, 868); b.rect(300, 940, 340, 1080); b.spire(320, 50, 940, 868); b.rect(232, 965, 304, 1080); b.crenel(232, 304, 965, 12, 7);
      // huizen in het dal
      b.houses(352, 760, 1080, 3); b.houses(1200, 1960, 1080, 17);
      // station Valkenburg (oudste station van Nederland): neogotisch met middentoren
      b.rect(20, 990, 180, 1080); b.gable(16, 100, 992, 950); b.gable(100, 184, 992, 950); b.rect(84, 920, 116, 1000); b.spire(100, 40, 920, 868); b.rect(98, 846, 102, 870);
      b.houses(862, 990, 1080, 9);
      // Grendelpoort: vierkante toren met tentdak
      b.rect(790, 905, 860, 1080); b.poly(782, 905, 825, 845, 868, 905); b.rect(823, 815, 827, 848);
      // Sint-Nicolaaskerk
      b.rect(1040, 960, 1196, 1080); b.gable(1036, 1200, 962, 916); b.rect(992, 880, 1042, 1080); b.spire(1017, 54, 880, 760); b.rect(1015, 742, 1019, 762);
      g.fill();
    },
    /* Venlo: stadhuis (1597) met twee achtkantige hoektorens en bordes, Sint-Martinuskerk, Maasbrug, trapgevels */
    (g, b) => {
      b.houses(0, 1920, 1010, 71, true); g.fill(); g.beginPath();
      // Maasbrug
      b.rect(-10, 978, 470, 998); for (let i = 0; i < 5; i++) { const x0 = 20 + i * 100; b.rect(x0, 998, x0 + 22, 1080); b.poly(x0 + 22, 998, x0 + 22, 1022, x0 + 100, 1022, x0 + 100, 998); } for (let i = 0; i < 9; i++) b.rect(10 + i * 52, 950, 14 + i * 52, 978);
      // woonblokken aan de Maasboulevard achter de brug
      b.rect(30, 870, 150, 950); b.rect(168, 892, 300, 950); b.rect(318, 860, 452, 950); b.rect(60, 856, 90, 872); b.rect(360, 846, 400, 862);
      // stadhuis
      b.rect(560, 902, 900, 1080); b.poly(552, 904, 600, 818, 860, 818, 908, 904);
      for (const x of [645, 730, 815]) { b.rect(x - 15, 838, x + 15, 872); b.gable(x - 18, x + 18, 838, 814); }
      b.rect(724, 770, 736, 820); b.onion(730, 772, 12); b.rect(729, 732, 731, 752);
      for (const cx of [548, 912]) { b.rect(cx - 30, 806, cx + 30, 1080); b.rect(cx - 34, 798, cx + 34, 808); b.onion(cx, 800, 32); b.rect(cx - 10, 716, cx + 10, 738); b.onion(cx, 718, 11); b.spire(cx, 8, 698, 650); }
      b.poly(680, 1080, 690, 1030, 870, 1030, 880, 1080); b.rect(686, 1018, 694, 1032); b.rect(866, 1018, 874, 1032);
      // Sint-Martinuskerk
      b.rect(1140, 950, 1240, 1080); b.rect(1150, 700, 1230, 1080); b.rect(1162, 622, 1218, 702); b.rect(1172, 578, 1208, 624); b.spire(1190, 44, 578, 462); b.rect(1188, 436, 1192, 464);
      for (const cx of [1156, 1224]) b.spire(cx, 14, 702, 664);
      b.rect(1230, 884, 1470, 1080); b.gable(1226, 1474, 886, 820); b.spire(1360, 18, 836, 776); for (let i = 0; i < 5; i++) b.poly(1250 + i * 48, 1080, 1250 + i * 48, 930, 1262 + i * 48, 930, 1268 + i * 48, 1080);
      // trapgevels (o.a. Romerhuis)
      b.houses(960, 1110, 1080, 31, true); b.houses(1490, 1960, 1080, 47, true);
      g.fill();
    },
    /* Sittard: basiliek van het Heilig Hart, stadswal met ronde toren, Sint-Petruskerk (Grote Kerk), Sint-Michielskerk aan de Markt, vakwerkhuis (Kritzraedthuis) */
    (g, b) => {
      b.houses(0, 1920, 1015, 113); b.rect(0, 1010, 1920, 1080); g.fill(); g.beginPath();
      // basiliek
      b.rect(170, 900, 400, 1080); b.gable(166, 404, 902, 858); b.rect(244, 820, 336, 904); b.dome(290, 822, 50); b.rect(284, 752, 296, 774); b.spire(290, 12, 754, 726);
      b.rect(392, 760, 444, 1080); b.rect(398, 720, 438, 762); b.spire(418, 48, 720, 640);
      // stadswal + Fort Sanderbout-toren
      b.rect(450, 990, 640, 1080); b.crenel(450, 640, 990, 14, 13); b.rect(598, 930, 664, 1080); b.spire(631, 76, 930, 870);
      // Grote Kerk (Sint-Petrus)
      b.rect(770, 940, 892, 1080); b.rect(780, 722, 882, 1080); b.rect(796, 650, 866, 724); b.spire(831, 80, 650, 452); b.rect(829, 422, 833, 454);
      for (const cx of [786, 876]) b.spire(cx, 20, 724, 676); for (const cx of [800, 862]) b.spire(cx, 14, 652, 616);
      b.rect(882, 862, 1110, 1080); b.gable(878, 1114, 864, 788);
      for (let i = 0; i < 5; i++) b.poly(900 + i * 44, 1080, 900 + i * 44, 900, 910 + i * 44, 900, 916 + i * 44, 1080);
      // Sint-Michielskerk: barokgevel met krullen
      g.moveTo(1150, 1080); g.lineTo(1150, 882); g.quadraticCurveTo(1158, 852, 1186, 848); g.lineTo(1192, 812); g.quadraticCurveTo(1222, 782, 1252, 812); g.lineTo(1258, 848); g.quadraticCurveTo(1286, 852, 1294, 882); g.lineTo(1294, 1080); g.closePath();
      b.rect(1218, 770, 1226, 800); b.onion(1222, 772, 9); b.rect(1221, 738, 1223, 756);
      // Kritzraedthuis (vakwerk) met overstek
      b.rect(1324, 960, 1456, 1080); b.rect(1316, 916, 1464, 962); b.gable(1310, 1470, 918, 832);
      b.houses(1480, 1960, 1080, 59);
      b.houses(0, 166, 1080, 5); b.houses(666, 772, 1080, 77);
      g.fill();
    },
    /* Maastricht: Sint-Servaasbrug, Onze-Lieve-Vrouwebasiliek, Sint-Janskerk (rode toren), Sint-Servaasbasiliek, stadhuis, Helpoort, Mooswief */
    (g, b) => {
      b.houses(600, 1920, 1012, 151); b.hill(1640, 2100, 1900, 900); g.fill(); g.beginPath();
      // Sint-Servaasbrug: stenen bogen
      b.rect(-10, 962, 650, 990);
      for (let i = 0; i < 6; i++) { const x0 = -20 + i * 112, x1 = x0 + 112; b.rect(x0 - 12, 990, x0 + 14, 1080); b.poly(x0 - 22, 1080, x0, 1050, x0 + 4, 1080); g.moveTo(x0, 990); g.lineTo(x0, 1046); g.quadraticCurveTo((x0 + x1) / 2, 998, x1, 1046); g.lineTo(x1, 990); g.closePath(); }
      for (let i = 0; i < 13; i++) b.rect(i * 50, 944, i * 50 + 6, 962);
      // Onze-Lieve-Vrouwebasiliek: westwerk als een burcht
      b.rect(690, 790, 850, 1080); b.crenel(690, 850, 790, 14, 11); b.rect(676, 760, 712, 1080); b.spire(694, 40, 760, 712); b.rect(828, 760, 864, 1080); b.spire(846, 40, 760, 712);
      // Sint-Janskerk (rode toren)
      b.rect(940, 940, 1040, 1080); b.rect(950, 702, 1030, 1080); b.rect(960, 622, 1020, 704); b.rect(970, 566, 1010, 624); b.spire(990, 46, 566, 446); b.rect(988, 420, 992, 448);
      for (const cx of [954, 1026]) b.spire(cx, 14, 704, 668); b.rect(1030, 902, 1150, 1080); b.gable(1026, 1154, 904, 852);
      // Sint-Servaas: westwerk met twee torens en middengevel
      b.rect(1178, 822, 1332, 1080); b.rect(1166, 762, 1216, 1080); b.spire(1191, 56, 762, 688); b.rect(1294, 762, 1344, 1080); b.spire(1319, 56, 762, 688); b.gable(1214, 1296, 824, 770); b.rect(1236, 724, 1274, 790); b.spire(1255, 44, 724, 670);
      // stadhuis met torentje
      b.rect(1420, 922, 1610, 1080); b.poly(1414, 924, 1440, 888, 1590, 888, 1616, 924); b.rect(1500, 834, 1530, 890); b.dome(1515, 836, 18); b.rect(1510, 798, 1520, 820); b.spire(1515, 10, 800, 770);
      b.poly(1460, 1080, 1470, 1050, 1560, 1050, 1570, 1080);
      // Helpoort
      b.rect(1690, 950, 1810, 1080); b.crenel(1690, 1810, 950, 12, 9); b.rect(1680, 902, 1716, 1080); b.spire(1698, 42, 902, 846); b.rect(1784, 902, 1820, 1080); b.spire(1802, 42, 902, 846);
      // Mooswief
      b.circ(1872, 1012, 9); b.poly(1858, 1080, 1864, 1024, 1880, 1024, 1886, 1080); b.poly(1880, 1030, 1900, 1040, 1898, 1048, 1878, 1040);
      // Wyck achter de brug: Sint-Martinuskerk met spitse toren en een rij huizen
      b.rect(150, 780, 192, 962); b.spire(171, 46, 780, 676); b.rect(169, 652, 173, 678); b.rect(192, 880, 330, 962); b.gable(188, 334, 882, 836); b.houses(340, 650, 962, 23);
      // Bonnefantenmuseum met de raketkoepel
      b.rect(0, 900, 132, 962); b.rect(40, 820, 88, 900); g.moveTo(40, 822); g.bezierCurveTo(40, 730, 88, 730, 88, 822); g.closePath();
      // huizen in de gaten tussen de kerken
      b.houses(866, 942, 1080, 41); b.houses(1346, 1420, 1080, 61); b.houses(1612, 1680, 1080, 83);
      g.fill();
    },
    /* Baek (Beek): brug met boog, gebouw met schuin dak, Sint-Martinuskerk, de Pottentaot, Asta, verkeerstoren en hangar */
    (g, b) => {
      // brug met boog
      g.moveTo(70, 1080); g.arc(260, 1080, 190, Math.PI, 0); g.lineTo(420, 1080); g.arc(260, 1080, 158, 0, Math.PI, true); g.closePath(); b.rect(40, 1062, 480, 1080);
      // gebouw met schuin oplopend dak
      b.poly(470, 1080, 470, 972, 612, 984, 612, 1080); b.poly(592, 1080, 592, 956, 636, 952, 722, 902, 690, 952, 690, 1080);
      [[700, 1080, 22], [1060, 1080, 24]].forEach(([cx, y, r]) => b.tree(cx, y, r));
      // de Pottentaot op zijn sokkel
      g.moveTo(1088, 1080); g.bezierCurveTo(1088, 1056, 1106, 1052, 1104, 1036); g.lineTo(1166, 1036); g.bezierCurveTo(1164, 1052, 1182, 1056, 1182, 1080); g.closePath();
      g.fill(); g.save(); g.translate(1135 - 260 * 0.42, 1036 - 940 * 0.42); g.scale(0.42, 0.42); potShape(g); g.restore(); g.beginPath();
      // Asta: hoog blok met schuin dak
      b.poly(1196, 1080, 1196, 926, 1336, 872, 1336, 1080);
      // Sint-Martinuskerk (naar de foto): romaans schip met dakkapelletjes en zijbeuk, dwarsgevel, en rechts de vierkante toren met laag piramidedak en haan
      { const C = 990;
        b.rect(752, 1012, 952, 1080); b.poly(748, 1014, 772, 996, 952, 996, 952, 1014);                         // zijbeuk met lessenaarsdak
        b.rect(770, 948, 952, 1000); b.poly(764, 950, 790, 912, 952, 912, 952, 950);                              // schip met dak
        for (const dx of [828, 878]) { b.rect(dx - 7, 916, dx + 7, 930); b.gable(dx - 9, dx + 9, 917, 902); }     // dakkapelletjes
        b.rect(904, 944, 952, 1080); b.gable(900, 956, 946, 906);                                                  // dwarsgevel
        b.poly(C - 42, 1080, C - 40, 770, C + 40, 770, C + 42, 1080);                                              // toren (iets taps)
        b.rect(C - 44, 758, C + 44, 771);                                                                          // kroonlijst
        b.poly(C - 46, 759, C, 722, C + 46, 759);                                                                  // laag piramidedak
        b.rect(C - 1.2, 700, C + 1.2, 724); b.poly(C - 1, 706, C + 9, 702, C + 6, 708, C + 10, 710, C - 1, 710);   // spits met haan
        b.rect(C - 50, 1030, C + 50, 1080); b.gable(C - 54, C + 54, 1032, 1004); }                                 // portaal met puntgevel
      // verkeerstoren van Maastricht Aachen Airport: achtkantige schacht, uitkragende kraag met patrijspoorten, schuine glazen kanzel, dakrand en antennes
      { const C = 1455;
        b.rect(1340, 926, 1442, 1080); b.rect(1340, 1002, 1520, 1080);                                              // gebouwen ervoor (hoog en laag)
        b.rect(1376, 862, 1378, 926); b.rect(1385, 862, 1387, 926); for (let y = 866; y < 926; y += 9) b.rect(1376, y, 1387, y + 1.6); // vakwerkmast
        b.rect(C - 36, 853, C + 36, 1080);                                                                           // schacht
        b.poly(C - 44, 874, C - 60, 842, C - 60, 801, C - 56, 790, C + 56, 790, C + 60, 801, C + 60, 842, C + 44, 874);   // kraag: recht, onderkant schuin naar binnen
        b.poly(C - 56, 787, C - 60, 768, C - 50, 744, C - 48, 738, C + 48, 738, C + 50, 744, C + 60, 768, C + 56, 787); // glazen kanzel
        b.rect(C - 47, 724, C + 47, 739); b.poly(C - 47, 725, C - 40, 714, C + 40, 714, C + 47, 725);               // dakrand en dak
        b.rect(C + 20, 689, C + 22.5, 715); b.rect(C + 7, 703, C + 9, 715); b.rect(C - 9, 699, C - 7, 715);        // antennes
        b.poly(C - 14, 707, C - 8, 698, C - 2, 707, C - 3.5, 708, C - 8, 701.5, C - 12.5, 708);                       // pijlantenne
        b.rect(C + 31, 709, C + 32.5, 725); b.rect(C - 32, 714, C - 30.5, 725); }
      // hangar
      g.moveTo(1520, 1080); g.lineTo(1520, 982); g.quadraticCurveTo(1700, 902, 1880, 982); g.lineTo(1880, 1080); g.closePath();
      // windzak
      b.rect(1900, 960, 1904, 1080); b.poly(1904, 962, 1940, 968, 1940, 978, 1904, 984);
      g.fill();
    },
  ];
  const SILD = [
    (g, b) => { // Valkenburg
      b.arch(486, 730, 14, 32); b.arch(486, 790, 14, 32); b.arch(520, 760, 12, 28); b.arch(652, 784, 12, 26); b.arch(672, 784, 12, 26); b.arch(560, 830, 28, 50); b.arch(420, 836, 14, 30);
      b.arch(254, 990, 28, 90); b.wins(204, 980, 2, 2, 20, 50, 8, 18, true); b.wins(308, 980, 2, 2, 20, 50, 8, 18, true);
      b.circ(825, 935, 12); b.arch(812, 1010, 26, 70); b.wins(1004, 900, 2, 3, 18, 40, 8, 22, true); b.wins(1060, 990, 6, 1, 22, 0, 10, 50, true); b.circ(1118, 940, 10);
      b.rect(1480, 668, 1520, 676); b.houseWins(352, 760, 1080, 3); b.houseWins(1200, 1960, 1080, 17);
      b.wins(36, 1010, 6, 2, 24, 34, 10, 18, true); b.arch(90, 1030, 20, 50); b.circ(100, 940, 8); b.houseWins(862, 990, 1080, 9);
 b.wins(1238, 990, 6, 1, 26, 0, 8, 20, false); b.wins(1492, 700, 1, 5, 0, 26, 8, 12);
    },
    (g, b) => { // Venlo
      b.wins(578, 920, 8, 3, 40, 52, 16, 30); b.wins(530, 830, 2, 5, 22, 50, 10, 22); b.wins(894, 830, 2, 5, 22, 50, 10, 22); b.arch(764, 980, 32, 50);
      b.wins(1166, 720, 2, 2, 28, 80, 16, 58, true); b.circ(1190, 652, 16); b.wins(1182, 586, 2, 1, 12, 0, 6, 26, true); b.wins(1252, 940, 5, 1, 48, 0, 14, 80, true); b.circ(1350, 860, 14);
      b.houseWins(960, 1110, 1080, 31); b.houseWins(1490, 1960, 1080, 47);
      b.wins(40, 882, 8, 3, 14, 22, 6, 12); b.wins(178, 902, 9, 2, 14, 22, 6, 12); b.wins(328, 872, 9, 3, 14, 22, 6, 12);
      b.wins(620, 846, 6, 1, 22, 0, 10, 16, true); b.wins(1160, 960, 2, 2, 58, 50, 10, 30, true);
    },
    (g, b) => { // Sittard
      b.wins(190, 940, 5, 2, 44, 60, 16, 34, true); b.circ(290, 870, 14); b.wins(254, 834, 4, 1, 22, 0, 10, 22, true); b.wins(408, 780, 2, 3, 16, 60, 8, 30, true);
      b.wins(806, 744, 2, 3, 36, 70, 14, 50, true); b.circ(831, 686, 16); b.wins(904, 936, 5, 1, 44, 0, 14, 90, true); b.circ(996, 830, 16);
      b.arch(1206, 990, 32, 90); b.circ(1222, 860, 14); b.wins(1166, 900, 2, 2, 104, 70, 12, 40, true);
      g.rect(0, 0, 0, 0); g.fill(); g.beginPath(); g.lineWidth = 5; // vakwerk
      for (let i = 0; i <= 5; i++) { g.moveTo(1324 + i * 26.4, 962); g.lineTo(1324 + i * 26.4, 1080); g.moveTo(1316 + i * 29.6, 918); g.lineTo(1316 + i * 29.6, 962); }
      g.moveTo(1324, 1020); g.lineTo(1456, 1020); g.moveTo(1316, 940); g.lineTo(1464, 940); for (let i = 0; i < 5; i++) { g.moveTo(1324 + i * 26.4, 962); g.lineTo(1324 + (i + 1) * 26.4, 1020); g.moveTo(1316 + i * 29.6, 918); g.lineTo(1316 + (i + 1) * 29.6, 962); }
      g.moveTo(1340, 900); g.lineTo(1440, 900); g.moveTo(1390, 840); g.lineTo(1390, 918); g.stroke(); g.beginPath();
      b.houseWins(1480, 1960, 1080, 59);
      b.houseWins(0, 166, 1080, 5); b.houseWins(666, 772, 1080, 77); b.wins(606, 950, 3, 3, 18, 40, 8, 18, true); b.wins(460, 1010, 9, 1, 20, 0, 6, 10);
      b.wins(786, 960, 1, 2, 0, 50, 10, 30, true); b.wins(1336, 980, 5, 2, 24, 50, 10, 28);
    },
    (g, b) => { // Maastricht
      b.wins(706, 820, 6, 3, 24, 70, 10, 34, true); b.arch(752, 1010, 36, 70);
      b.wins(962, 724, 2, 3, 32, 66, 14, 46, true); b.circ(990, 660, 15); b.wins(978, 576, 2, 1, 14, 0, 7, 28, true); b.wins(1046, 940, 3, 1, 34, 0, 12, 70, true);
      b.wins(1176, 790, 2, 4, 18, 60, 10, 30, true); b.wins(1304, 790, 2, 4, 18, 60, 10, 30, true); b.circ(1255, 800, 18); b.arch(1236, 990, 38, 90);
      b.wins(1432, 940, 9, 2, 20, 56, 10, 30); b.circ(1515, 856, 10);
      b.arch(1732, 1000, 36, 80); b.wins(1690, 920, 2, 3, 16, 50, 6, 20, true); b.wins(1794, 920, 2, 3, 16, 50, 6, 20, true);
      b.wins(160, 800, 2, 4, 14, 40, 6, 22, true); b.circ(171, 760, 8); b.wins(206, 900, 5, 1, 24, 0, 10, 40, true); b.houseWins(340, 650, 962, 23);
      b.wins(8, 912, 2, 2, 14, 24, 6, 12); b.wins(96, 912, 2, 2, 14, 24, 6, 12); b.wins(50, 830, 3, 3, 12, 22, 5, 12);
      b.houseWins(866, 942, 1080, 41); b.houseWins(1346, 1420, 1080, 61); b.houseWins(1612, 1680, 1080, 83);
    },
    (g, b) => { // Baek
      { const C = 990; // kerk: galmgaten met boogjes, klok, smalle venstertjes, roosvenster, banden, portaaldeuren, ramen in schip en zijbeuk
        for (let i = 0; i < 5; i++) b.arch(C - 33 + i * 13.6, 776, 9, 24);
        b.rect(C - 41, 806, C + 41, 807.6); b.circ(C, 828, 10.5); b.rect(C - 40, 935, C + 40, 936.6);
        for (const o of [-12, 0, 12]) b.rect(C + o - 1.6, 878, C + o + 1.6, 897);
        b.circ(C, 978, 11); b.circ(C, 1018, 6);
        for (const o of [-20, 20]) b.arch(C + o - 9, 1048, 18, 32);
        b.wins(784, 958, 6, 1, 19, 0, 7, 16, true); b.wins(768, 1028, 7, 1, 19, 0, 8, 22, true); b.wins(916, 960, 3, 1, 9, 0, 5, 36, true); }
      { const C = 1455; // verkeerstoren: ruiten van de kanzel, naden, patrijspoorten; ramen in de gebouwen ervoor
        for (const [a0, a1] of [[-57, -47], [-45, -28], [-26, 0.5], [2.5, 27], [29, 48.5], [50.5, 57]]) b.poly(C + a0 * 0.97, 785, C + a0, 768, C + a0 * 0.86, 747, C + a1 * 0.86, 747, C + a1, 768, C + a1 * 0.97, 785);
        for (let i = -4; i < 4; i++) b.rect(C + i * 11.5 + 1, 740, C + i * 11.5 + 10.5, 744.5);
        for (const o of [-46, -31, -15.5, 0, 15.5, 31, 46]) b.rect(C + o - 0.6, 792, C + o + 0.6, 842); b.poly(C - 60, 842, C + 60, 842, C + 59, 844.5, C - 59, 844.5); b.poly(C - 54, 854, C + 54, 854, C + 52.5, 856, C - 52.5, 856);
        b.rect(1373, 862, 1390, 863.6); b.rect(1371, 874, 1392, 875.6);
        b.circ(C - 14, 815, 4.4); b.circ(C + 40, 816, 3.8); b.circ(C - 52, 816, 2.4); b.circ(C - 1, 954, 4.6);
        b.rect(C - 12.6, 856, C - 11.4, 1002); b.rect(C + 13.4, 856, C + 14.6, 1002); b.rect(C - 36, 905, C + 36, 906.2); b.rect(C - 36, 990, C + 36, 991.2);
        b.rect(C - 47, 731, C + 47, 732.2);
        b.rect(1350, 950, 1372, 990); b.rect(1380, 950, 1387, 990); b.wins(1394, 1028, 4, 1, 28, 0, 18, 36); b.rect(1503, 1028, 1514, 1064); }
      b.wins(1560, 1000, 8, 2, 40, 36, 24, 20);
      for (let i = 1; i < 14; i++) { const a = Math.PI + (i / 14) * Math.PI; b.circ(260 + Math.cos(a) * 174, 1080 + Math.sin(a) * 174, 6); } // gaatjes in de boog
      b.wins(1222, 960, 3, 3, 36, 36, 14, 18); // ramen Asta
    },
  ];
  const silCache = {};
  function skyline(x, w, h, t, li, k) {
    /* de stad iets kleiner en naar rechts, zodat de gebouwen naast de kaart van Limburg staan en niet erachter */
    const th = THEME[li], s = h / 1080, sS = s * 0.8, ox = w - 1920 * sS, key = li + ':' + w + 'x' + h;
    let c = silCache[key];
    if (!c) {
      c = document.createElement('canvas'); c.width = w; c.height = Math.round(h * 0.55);
      const g = c.getContext('2d'); g.translate(ox, c.height - 1080 * sS); g.scale(sS, sS);
      const bb = B2(g);
      g.fillStyle = th.sil; g.beginPath(); SIL[li](g, bb); g.globalAlpha = 1;
      /* details: ramen, klokken, poorten en vakwerk in een lichtere kleur */
      g.globalCompositeOperation = 'source-atop'; g.fillStyle = g.strokeStyle = 'rgba(255,240,205,.5)';
      g.beginPath(); SILD[li](g, bb); g.fill();
      /* achter de tekst (rechts) de torens laten vervagen, zodat alles leesbaar blijft */
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-out';
      const end = c.height - h * 0.24, mg = g.createLinearGradient(0, 0, 0, end); mg.addColorStop(0, 'rgba(0,0,0,.8)'); mg.addColorStop(0.7, 'rgba(0,0,0,.45)'); mg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = mg; g.fillRect(w * 0.56, 0, w * 0.44, end);
      silCache[key] = c;
    }
    const rise = (1 - eOut(k)) * h * 0.45;
    x.save(); x.globalAlpha *= 0.4 + 0.1 * k; x.drawImage(c, 0, h - c.height + rise); x.restore();
    /* bewegende details per plaats */
    const sec = t / 1000, X = (v) => ox + v * sS, Y = (v) => h - (1080 - v) * sS + rise;
    x.save(); x.globalAlpha *= 0.55 * k;
    if (li === 0) { // kabelbaan met gondels
      const KB = [[725, 846], [960, 826], [1220, 813], [1478, 800]];
      x.strokeStyle = th.sil; x.lineWidth = 3 * s; x.beginPath(); KB.forEach(([a, b2], i) => (i ? x.lineTo(X(a), Y(b2)) : x.moveTo(X(a), Y(b2)))); x.stroke();
      for (let i = 0; i < 4; i++) {
        const q = ((sec * 0.05 + i / 4) % 1) * 3, seg2 = Math.min(2, Math.floor(q)), f = q - seg2, [a0, b0] = KB[seg2], [a1, b1] = KB[seg2 + 1], gx = lerp(a0, a1, f), gy = lerp(b0, b1, f);
        x.fillStyle = th.a; x.fillRect(X(gx) - 10 * s, Y(gy) + 10 * s, 20 * s, 16 * s); x.fillRect(X(gx) - 1, Y(gy), 2 * s, 11 * s);
      }
    } else if (li === 1 || li === 3) { // de Maas met golfjes
      x.strokeStyle = li === 1 ? th.c : '#1f4e8c'; x.lineWidth = 4 * s;
      for (let r = 0; r < 3; r++) { x.beginPath(); for (let px = 0; px <= w; px += 12 * s) { const py = h - (14 + r * 18) * s + Math.sin(px / (40 * s) + sec * 2 + r) * 4 * s + rise; px ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); }
    } else if (li === 2) { // stuiterende appelsienen
      for (let i = 0; i < 7; i++) { const px = ((rnd(i + 3) * 1920 + sec * 60) % 2000) - 40, b = Math.abs(Math.sin(sec * 2.4 + i)) * 70; x.fillStyle = '#f08a24'; x.beginPath(); x.arc(X(px), Y(1060 - b), 16 * s, 0, 7); x.fill(); x.fillStyle = '#2e5e3a'; x.fillRect(X(px) - 2 * s, Y(1060 - b) - 20 * s, 4 * s, 7 * s); }
    } else if (li === 4) { // vliegtuig boven het vliegveld en de leechstoet (lichtjes)
      const q = (sec * 0.07) % 1.4, px = lerp(-200, 2100, q), py = 640 - Math.sin(q * 2) * 60;
      x.save(); x.translate(X(px), Y(py)); x.rotate(-0.06); x.fillStyle = th.sil; x.beginPath(); x.ellipse(0, 0, 60 * s, 9 * s, 0, 0, 7); x.fill();
      x.beginPath(); x.moveTo(-5 * s, 0); x.lineTo(-25 * s, 34 * s); x.lineTo(5 * s, 34 * s); x.lineTo(20 * s, 0); x.closePath(); x.fill();
      x.beginPath(); x.moveTo(-50 * s, -2 * s); x.lineTo(-62 * s, -24 * s); x.lineTo(-44 * s, -24 * s); x.lineTo(-36 * s, -2 * s); x.closePath(); x.fill();
      /* knipperlichten in de vleugel en op de staart: rood en wit wisselen elkaar af */
      { const ph = Math.sin(sec * 3.2) > 0, wing = [-10 * s, 33 * s], tail = [-54 * s, -23 * s];
        blink(x, wing[0], wing[1], 6 * s, ph ? '#ff2a1a' : '#ffffff', 1); blink(x, tail[0], tail[1], 6 * s, ph ? '#ffffff' : '#ff2a1a', 1); }
      x.restore();
      /* verkeerstoren: rood licht op de mast, witte lampjes op de rand van de kanzel */
      blink(x, X(1476.5), Y(688), 7 * s, '#ff2a1a', Math.sin(sec * 3.2) > 0 ? 1 : 0.15);
      { const on = Math.sin(sec * 3.2) <= 0; for (const tx of [1409, 1501]) blink(x, X(tx), Y(727), 6 * s, '#ffffff', on ? 1 : 0); }
      x.globalAlpha = k;
      for (let i = 0; i < 26; i++) { const px = ((i * 80 + sec * 45) % 2100) - 90, py = 1062 + Math.sin(i * 1.7 + sec * 3) * 4; const on = 0.6 + 0.4 * Math.sin(sec * 6 + i * 2); x.fillStyle = [GOLD, '#ff6b3d', '#ffffff', '#ffd23f'][i % 4]; x.globalAlpha = k * on; x.beginPath(); x.arc(X(px), Y(py), 7 * s, 0, 7); x.fill(); }
    }
    x.restore();
  }
  /* echte kaart van Limburg (gemeentegrenzen, bron: CBS/PDOK), getekend als een 3D-kaart: wit bovenvlak, grijze zijkant, schaduw */
  const LIM = {"w":0.4026,"gem":[[291.4,825.8,292.2,827.2,295.5,825.4,298.7,828.1,297.4,832.8,306.0,834.4,308.2,832.0,314.5,833.5,319.0,836.5,321.8,834.3,314.1,845.3,313.1,848.9,303.3,850.9,303.5,852.2,300.6,853.3,300.2,852.1,298.8,852.7,298.5,854.5,290.6,854.1,290.3,861.5,289.1,862.2,292.2,864.3,290.6,867.0,289.1,865.9,287.0,867.8,283.4,882.1,276.8,882.1,274.1,883.4,273.6,880.2,270.3,875.4,269.2,868.3,263.6,861.4,262.4,861.7,261.1,851.1,258.8,848.5,260.5,844.7,268.2,836.3,275.5,820.7,291.4,825.8],[162.3,808.4,166.1,809.2,166.9,805.7,172.1,811.0,175.4,809.3,177.3,811.7,176.4,819.5,173.5,826.8,167.9,835.2,163.3,835.0,161.7,835.8,161.8,837.8,143.0,840.3,137.8,844.3,131.9,841.5,129.7,843.8,127.1,843.5,117.4,855.8,115.5,854.9,118.1,846.7,126.5,831.7,125.8,826.7,129.1,822.7,129.9,816.3,132.7,812.7,129.9,811.9,130.4,810.4,135.4,807.7,138.5,804.0,143.9,808.4,150.2,801.1,162.3,808.4],[317.7,470.3,321.3,469.9,327.3,476.4,329.7,473.7,334.2,476.0,337.6,479.9,340.5,487.3,340.3,490.0,316.6,516.4,308.7,521.3,295.7,511.6,290.8,516.9,287.8,517.9,284.1,517.1,281.3,518.4,276.7,513.7,274.2,513.2,274.6,511.2,273.2,508.9,268.0,505.6,268.0,502.1,270.3,498.8,280.5,497.6,283.1,490.7,294.3,478.2,300.1,474.9,305.2,476.3,307.7,471.6,316.1,467.9,317.7,470.3],[286.8,102.9,308.6,111.6,310.6,110.7,313.0,112.0,312.9,113.8,316.5,112.5,318.3,115.5,322.4,115.6,325.2,117.2,326.6,114.7,336.4,119.3,335.0,121.9,335.7,124.5,331.1,128.1,332.5,130.2,330.3,132.9,325.1,150.8,323.7,153.4,321.7,152.1,322.0,158.9,320.2,168.0,338.5,180.8,344.0,192.1,354.0,202.3,360.2,206.2,372.3,233.4,386.3,244.3,393.7,257.9,394.5,263.3,388.8,266.7,379.2,266.0,367.6,267.9,366.0,263.3,363.0,259.4,353.6,254.5,337.4,240.0,332.7,226.0,328.2,224.1,313.6,225.3,309.4,223.1,302.3,216.6,293.8,214.1,289.7,209.0,287.5,203.4,288.7,191.6,280.5,178.0,278.9,170.7,278.3,155.4,276.6,152.4,262.0,137.8,250.2,131.1,265.4,120.0,268.6,119.2,273.8,113.2,279.5,115.3,283.8,112.4,279.2,105.8,283.9,99.6,285.6,100.6,283.7,101.2,286.8,102.9],[245.6,795.1,248.6,797.7,252.3,795.5,268.1,798.5,267.6,799.3,274.7,803.3,273.6,807.9,275.5,820.7,271.6,828.8,249.4,826.3,241.5,821.4,237.0,821.6,229.0,828.1,221.9,821.1,220.9,818.9,224.5,816.9,222.7,814.0,225.5,809.4,235.6,803.4,243.6,793.9,246.2,793.7,245.6,795.1],[235.4,34.9,237.1,39.4,248.2,38.2,260.9,39.2,268.7,44.6,282.1,51.4,284.5,55.5,285.8,55.8,286.0,59.1,287.8,58.8,287.5,57.1,291.8,60.0,290.1,63.5,284.1,63.6,281.8,65.0,280.3,68.0,283.8,83.7,281.7,86.5,284.0,91.1,282.6,97.7,283.9,99.6,279.2,105.8,283.8,112.4,279.5,115.3,273.8,113.2,268.6,119.2,265.4,120.0,250.2,131.1,244.6,125.8,243.0,122.4,242.2,117.9,242.9,100.2,237.9,76.8,237.3,67.6,232.0,63.4,215.4,59.2,216.5,55.2,224.1,44.2,224.5,37.8,235.2,33.3,236.0,29.7,235.4,34.9],[226.2,825.7,229.0,828.1,237.0,821.6,241.5,821.4,249.4,826.3,272.0,828.9,268.2,836.3,260.5,844.7,258.8,848.5,261.1,851.1,262.4,861.7,263.6,861.4,269.2,868.3,270.6,876.3,273.6,880.2,274.1,883.4,276.8,884.8,271.2,889.6,268.9,892.5,269.4,893.9,264.8,895.6,271.8,906.9,275.4,909.1,274.2,914.0,275.7,915.4,274.4,918.8,275.9,922.8,279.9,924.7,278.3,925.9,280.5,932.2,278.9,933.8,275.1,930.6,274.0,928.6,274.8,926.7,271.4,921.8,266.3,920.6,267.5,918.7,267.0,915.1,251.8,903.8,241.1,884.1,217.8,849.1,213.5,844.8,206.2,841.2,208.5,839.4,206.0,837.7,203.3,838.1,200.9,836.0,202.4,831.8,204.0,832.1,204.2,830.1,206.9,827.7,209.7,828.2,211.5,827.2,215.8,823.6,215.1,822.2,220.9,818.9,226.2,825.7],[313.2,851.6,310.4,863.7,312.8,867.4,313.0,871.8,314.8,871.5,317.1,874.0,317.6,875.4,316.3,877.5,318.1,881.3,315.3,888.7,313.8,889.0,313.8,890.9,311.7,892.4,309.7,906.5,299.0,902.1,298.6,896.1,290.1,901.9,285.3,902.5,281.4,905.4,276.0,906.7,275.4,909.1,274.0,909.1,264.8,895.6,269.4,893.9,268.9,892.5,271.2,889.6,276.8,884.8,274.9,883.2,276.8,882.1,283.4,882.1,287.0,867.8,289.1,865.9,290.6,867.0,292.2,864.3,289.1,862.2,290.3,861.5,290.6,854.1,298.5,854.5,298.8,852.7,300.2,852.1,300.6,853.3,303.5,852.2,303.3,850.9,313.1,848.9,313.2,851.6],[100.8,871.1,103.5,871.8,101.8,878.7,107.2,880.7,107.6,882.3,109.7,881.4,110.3,883.0,115.4,882.2,117.7,887.4,119.8,887.0,120.0,889.4,111.7,896.2,116.6,898.0,116.6,907.4,115.1,911.0,106.4,913.6,109.9,915.4,110.1,916.8,109.8,924.8,109.0,924.7,108.1,931.0,99.1,934.3,95.8,937.4,92.2,937.6,92.0,948.0,87.6,947.7,87.4,943.7,79.5,943.4,76.6,939.9,74.8,940.4,72.1,938.7,69.8,940.0,68.4,935.7,65.3,936.2,63.0,934.4,61.9,935.6,53.7,932.3,54.9,928.1,52.3,925.0,50.5,925.7,52.0,920.8,47.3,914.8,48.3,913.4,46.2,912.1,46.4,909.8,44.6,906.7,45.2,903.6,46.7,903.0,45.3,899.5,47.2,896.5,46.1,895.8,47.4,894.5,46.2,894.1,47.5,890.5,46.1,889.3,50.8,885.3,47.6,882.3,49.9,880.0,52.0,878.7,53.2,879.8,55.1,877.3,56.4,877.6,63.1,872.2,69.0,873.4,68.9,870.6,71.0,865.6,77.1,860.4,79.3,855.8,79.5,846.1,83.7,843.1,87.3,843.2,92.2,847.0,89.6,848.4,89.3,851.9,93.5,855.0,92.8,857.5,95.9,859.8,97.8,869.9,100.8,871.1],[111.4,814.6,111.0,816.6,112.2,816.3,111.3,819.6,115.4,823.6,116.7,823.1,123.4,827.1,125.8,826.7,126.6,829.6,125.0,835.7,118.1,846.7,115.5,854.9,117.4,855.8,127.1,843.5,129.7,843.8,131.9,841.5,137.8,844.3,143.0,840.3,144.0,841.2,143.2,846.0,140.5,847.2,143.9,852.1,141.9,853.5,143.6,853.7,144.7,856.4,143.5,858.1,142.9,856.2,140.5,856.7,140.6,862.5,142.5,868.4,141.6,871.2,136.2,871.4,135.9,870.1,132.9,871.6,129.0,870.3,125.9,877.0,126.1,881.4,122.5,880.5,120.8,883.9,121.0,886.7,117.7,887.4,115.4,882.2,110.3,883.0,109.7,881.4,107.6,882.3,107.2,880.7,101.8,878.7,103.5,871.8,97.8,869.9,95.9,859.8,92.8,857.5,93.5,855.0,89.3,851.9,89.6,848.4,92.2,847.0,90.7,846.2,94.1,846.6,96.6,844.2,98.2,839.1,98.0,831.3,101.5,825.1,106.5,820.2,109.7,812.3,111.4,814.6],[223.5,35.6,226.9,36.0,224.5,37.8,224.1,44.2,216.5,55.2,215.4,59.2,210.8,59.0,199.7,55.0,194.6,48.9,191.1,27.9,181.9,20.3,184.8,15.3,183.7,10.7,183.9,3.0,195.2,0.0,199.5,0.7,206.8,12.6,210.3,15.7,212.7,25.3,223.8,29.7,221.8,33.2,223.5,35.6],[173.4,473.7,165.7,485.2,166.6,487.1,163.2,489.8,171.1,508.7,173.0,507.7,176.1,510.5,176.5,514.8,175.1,519.4,174.4,520.3,170.5,518.4,167.2,519.2,164.3,522.5,153.6,521.9,147.6,523.4,144.4,525.9,139.4,526.7,137.6,526.2,129.1,513.7,111.9,502.8,108.5,499.2,104.2,488.5,99.7,483.8,87.0,481.4,73.4,484.2,66.1,487.8,62.8,487.5,55.4,485.2,50.4,479.9,47.5,474.6,64.6,450.8,167.1,419.9,162.1,428.5,174.3,445.3,190.0,449.3,179.6,454.9,173.4,473.7],[280.0,516.6,281.3,518.4,284.1,517.1,287.8,517.9,290.8,516.9,295.7,511.6,297.9,512.5,302.7,517.5,308.7,521.3,316.9,540.7,309.1,540.9,305.9,542.7,309.0,579.4,298.1,577.9,297.7,582.4,299.2,586.3,293.8,587.2,294.9,589.8,301.1,591.0,303.2,596.2,298.9,598.2,298.4,599.6,288.9,601.1,288.8,600.1,282.4,600.5,280.3,597.7,276.1,597.4,272.7,595.3,268.1,598.5,264.0,599.5,263.2,593.7,261.4,593.3,261.1,595.6,259.3,594.3,259.9,591.7,256.4,592.5,257.8,588.5,257.0,586.8,255.1,587.3,254.4,585.8,237.3,602.5,235.5,602.8,227.1,599.9,220.6,593.2,217.4,592.2,214.0,593.2,217.1,589.8,219.1,584.9,216.5,583.1,222.8,572.5,243.2,554.2,246.9,549.9,252.3,540.0,255.9,536.3,261.3,533.9,265.7,529.7,268.3,523.7,270.0,513.3,268.0,505.6,273.2,508.9,274.6,511.2,274.2,513.2,276.7,513.7,280.0,516.6],[247.0,895.5,251.8,903.8,267.0,915.1,267.5,918.7,266.3,920.6,271.4,921.8,274.8,926.7,274.0,928.6,275.1,930.6,278.9,933.6,277.9,935.4,279.4,936.2,279.5,938.2,274.5,942.2,270.5,947.9,266.7,950.3,259.2,943.9,255.3,941.6,254.4,942.3,252.0,937.6,245.8,935.3,247.3,931.1,239.8,924.3,237.4,917.3,238.2,916.9,237.2,906.1,236.0,904.8,236.5,901.6,240.5,898.4,240.9,899.2,243.0,898.1,245.8,893.3,247.0,895.5],[134.8,738.6,127.2,753.2,136.0,756.1,131.7,771.0,134.3,781.9,134.4,785.1,132.8,787.5,135.3,807.2,130.4,810.4,129.9,811.9,132.7,812.7,129.9,816.3,129.1,822.7,124.9,827.3,116.7,823.1,115.4,823.6,111.3,819.6,112.2,816.3,111.0,816.6,109.6,809.3,117.0,805.1,117.7,803.4,115.8,798.3,109.8,794.5,107.2,795.6,102.4,800.5,97.1,800.4,93.8,796.5,93.9,793.8,99.0,786.5,101.8,784.6,104.4,777.9,112.0,774.2,115.2,766.8,121.9,759.5,122.9,756.6,121.9,748.5,122.8,744.3,126.4,738.7,134.8,738.6],[249.7,949.4,249.2,953.7,252.2,956.4,257.3,957.5,261.9,961.4,261.9,963.9,268.4,969.3,276.8,974.6,280.3,975.5,281.4,977.2,275.6,987.4,277.2,996.2,273.0,995.4,264.0,997.4,254.2,997.6,248.7,995.3,249.3,992.7,247.8,990.9,240.5,988.2,225.3,993.6,224.6,992.1,221.9,991.6,223.1,989.8,221.8,988.1,218.8,987.0,218.5,983.9,216.0,981.6,218.1,975.8,222.3,975.9,225.4,979.5,229.9,977.9,230.9,969.6,229.1,961.0,231.2,956.0,235.0,957.7,243.0,949.4,245.6,950.5,250.2,948.5,249.7,949.4],[394.5,263.3,394.1,279.4,397.9,285.5,400.7,295.3,400.8,301.4,398.6,314.2,398.9,322.8,394.9,322.9,395.3,335.2,389.5,368.7,393.3,367.3,402.6,367.9,395.1,378.3,396.3,379.1,395.3,380.3,402.4,406.8,380.2,427.1,382.8,431.5,367.4,433.3,367.6,436.5,361.7,446.3,361.6,450.2,358.4,454.6,358.2,458.2,352.9,467.3,343.1,479.4,340.5,487.3,337.6,479.9,334.2,476.0,329.7,473.7,327.3,476.4,321.3,469.9,317.7,470.3,316.1,467.9,325.7,458.4,334.8,444.1,336.5,436.2,335.5,427.4,339.6,423.3,329.7,411.0,325.2,409.9,319.8,395.9,318.0,396.9,311.7,389.4,319.6,381.9,319.4,378.8,315.5,375.5,309.8,374.1,308.4,369.8,309.2,362.3,311.3,358.8,311.8,348.6,330.9,349.3,331.2,348.3,335.3,347.5,340.4,353.8,345.3,354.8,346.9,352.5,350.2,373.2,357.7,372.2,355.3,360.6,355.6,357.3,361.0,346.1,358.5,329.2,360.1,324.5,371.7,308.4,373.3,304.2,372.7,296.4,366.3,284.8,367.6,267.9,379.2,266.0,388.8,266.7,394.5,263.3],[275.6,209.3,283.8,220.0,284.4,215.8,287.2,214.4,289.4,215.9,291.5,215.1,290.6,213.9,291.6,213.5,292.7,214.9,293.8,214.1,298.9,214.9,302.3,216.6,309.4,223.1,313.6,225.3,328.2,224.1,332.7,226.0,337.4,240.0,350.4,252.0,344.9,259.8,341.8,257.0,338.8,261.0,329.4,253.1,329.7,249.7,326.0,248.9,322.7,249.9,317.6,248.0,313.2,248.6,311.2,246.8,305.1,247.9,303.8,255.3,304.8,263.2,309.4,275.6,306.1,282.7,302.0,283.3,294.6,280.3,288.8,282.7,285.9,288.1,282.9,290.5,261.0,295.0,235.8,306.4,188.3,322.9,186.3,319.5,179.6,278.7,174.6,266.9,165.9,206.4,198.3,212.4,207.6,220.3,225.1,218.8,248.2,211.6,267.0,202.6,275.6,209.3],[218.9,850.6,241.1,884.1,245.8,893.3,243.0,898.1,236.9,900.6,236.0,904.8,236.9,907.1,232.0,908.3,225.3,912.7,221.6,912.6,218.7,904.2,213.4,904.3,205.5,907.3,202.8,909.6,198.2,910.2,193.6,901.5,188.7,897.7,189.3,896.7,184.6,896.6,187.1,888.8,184.7,884.9,185.3,880.7,181.5,876.7,180.1,871.6,186.1,870.6,191.8,871.5,195.7,870.3,197.2,868.4,199.9,868.5,197.7,865.7,205.7,860.1,204.5,858.6,212.5,852.8,211.7,851.8,214.0,850.3,216.0,851.5,218.2,849.8,218.9,850.6],[62.8,487.5,66.1,487.8,73.4,484.2,87.0,481.4,99.7,483.8,104.2,488.5,108.5,499.2,111.9,502.8,129.1,513.7,137.6,526.2,131.5,543.1,127.9,544.2,126.2,548.0,118.6,546.7,113.2,549.5,111.6,554.5,115.7,556.1,113.9,557.7,113.2,562.6,109.6,568.7,110.0,571.9,106.1,575.8,105.8,577.5,105.1,575.9,92.5,577.9,87.3,581.8,86.5,580.2,82.4,579.7,82.6,578.5,79.5,578.3,78.8,579.7,75.4,576.9,67.3,579.5,67.2,577.9,64.9,576.7,60.0,576.0,56.1,577.5,51.0,568.9,53.7,568.3,52.8,565.0,0.0,542.4,17.2,537.4,17.3,539.2,32.1,534.1,35.0,515.1,36.5,491.1,47.5,474.6,50.4,479.9,55.4,485.2,62.8,487.5],[162.5,868.3,163.7,873.3,173.1,870.4,174.1,871.8,180.1,871.6,181.5,876.7,185.3,880.7,184.7,884.9,187.1,888.8,184.6,896.6,189.3,896.7,188.7,897.7,193.6,901.5,196.2,906.0,188.1,906.3,189.8,911.5,185.9,916.2,185.8,914.5,182.9,914.1,177.6,920.5,175.4,920.9,168.9,919.5,164.6,916.8,164.7,922.6,157.0,922.2,155.3,920.2,155.5,914.0,147.3,911.4,143.6,903.2,143.0,904.7,137.3,903.2,130.6,903.6,129.6,900.9,127.8,899.8,124.7,900.8,111.7,896.2,120.0,889.4,122.5,880.5,126.1,881.4,125.9,877.0,129.0,870.3,132.9,871.6,135.9,870.1,136.2,871.4,141.6,871.2,144.0,867.0,148.6,866.3,154.2,870.2,162.8,862.1,164.9,862.6,162.5,868.3],[311.2,246.8,313.2,248.6,317.6,248.0,322.7,249.9,326.0,248.9,329.7,249.7,329.4,253.1,338.8,261.0,341.8,257.0,344.9,259.8,350.4,252.0,363.0,259.4,366.0,263.3,367.6,267.9,366.3,284.8,372.7,296.4,373.3,304.2,371.7,308.4,360.1,324.5,358.5,329.2,361.0,346.1,355.6,357.3,355.3,360.6,357.7,372.2,350.2,373.2,346.9,352.5,345.3,354.8,340.4,353.8,335.3,347.5,331.2,348.3,330.9,349.3,314.3,348.2,311.8,348.6,311.3,358.8,308.3,366.6,309.0,372.4,275.9,385.5,258.3,389.4,238.7,389.5,232.4,384.6,222.6,383.0,188.3,322.9,235.8,306.4,261.0,295.0,282.9,290.5,285.9,288.1,288.8,282.7,294.6,280.3,302.0,283.3,306.1,282.7,309.4,275.6,304.8,263.2,303.8,255.3,305.1,247.9,311.2,246.8],[197.7,452.2,210.0,458.0,208.1,452.6,236.9,465.2,269.5,487.3,271.2,493.1,270.3,498.8,268.0,502.1,270.0,513.3,267.7,526.0,261.3,533.9,255.9,536.3,252.3,540.0,246.9,549.9,234.8,561.6,231.3,559.2,219.1,559.1,212.1,554.0,207.8,557.3,207.2,556.5,209.1,553.5,208.3,551.6,200.0,547.1,198.4,548.9,197.1,547.7,193.5,549.7,190.3,553.4,187.0,559.4,186.5,563.2,184.3,565.8,184.2,567.5,187.5,571.5,171.8,583.0,174.5,587.4,170.7,583.5,159.0,591.3,158.7,595.0,157.4,594.0,152.4,598.4,151.7,602.7,145.6,598.8,144.1,602.1,141.8,603.9,137.6,604.5,133.5,608.3,129.0,610.1,128.4,607.1,127.2,606.8,130.1,602.2,130.0,598.4,127.9,598.6,128.2,596.4,126.8,596.5,127.0,597.8,124.4,597.5,124.0,592.8,130.2,590.1,126.1,588.6,128.4,583.6,122.6,578.6,115.7,577.8,116.3,576.9,109.4,572.9,110.5,570.1,109.6,568.7,113.2,562.6,113.9,557.7,115.7,556.1,111.6,554.5,113.2,549.5,118.6,546.7,126.2,548.0,127.9,544.2,131.5,543.1,137.6,526.2,144.4,525.9,147.6,523.4,153.6,521.9,164.3,522.5,167.2,519.2,170.5,518.4,174.4,520.3,175.1,519.4,176.5,514.8,176.1,510.5,173.0,507.7,171.1,508.7,163.2,489.8,166.6,487.1,165.7,485.2,173.4,473.7,179.6,454.9,190.0,449.3,197.7,452.2],[200.0,547.1,208.3,551.6,209.1,553.5,207.2,556.5,207.8,557.3,212.1,554.0,219.1,559.1,231.3,559.2,234.8,561.6,222.8,572.5,219.1,577.8,216.5,583.1,219.1,584.9,217.1,589.8,214.0,593.2,217.4,592.2,220.6,593.2,229.4,601.2,237.3,602.5,210.6,629.0,208.4,626.1,205.6,627.8,202.2,625.0,197.8,626.5,195.4,625.9,193.1,627.5,192.3,626.1,186.6,625.8,173.7,651.0,172.2,650.7,169.8,654.8,165.5,656.8,163.0,660.4,162.9,656.3,160.2,653.1,156.9,651.8,151.0,652.5,149.2,651.3,147.3,646.3,148.6,642.0,157.0,632.0,159.3,630.7,167.0,630.0,168.4,628.6,170.5,620.3,176.5,616.5,164.7,607.8,166.1,604.4,162.6,602.5,162.9,600.4,159.7,597.4,158.5,594.0,159.0,591.3,170.7,583.5,174.5,587.4,171.8,583.0,187.5,571.5,184.2,567.5,184.3,565.8,186.5,563.2,187.0,559.4,190.3,553.4,193.5,549.7,197.1,547.7,198.4,548.9,200.0,547.1],[353.4,591.4,371.4,603.1,363.7,608.7,364.0,612.6,354.5,612.7,350.9,614.8,341.2,616.3,337.1,620.8,323.1,626.2,320.4,626.0,317.6,631.4,318.6,632.7,315.9,634.7,317.5,636.0,315.4,636.7,313.9,634.8,313.5,638.4,310.5,639.7,310.6,641.4,301.2,644.5,298.1,649.5,299.1,650.7,286.7,663.3,283.0,658.3,281.6,653.0,279.1,653.5,277.8,647.0,272.5,643.6,273.0,642.5,264.9,646.2,263.1,641.6,255.2,639.9,251.3,644.6,249.9,643.3,247.5,645.7,243.3,642.0,236.6,647.1,236.0,645.8,232.8,647.7,228.1,647.6,228.2,646.0,219.8,646.6,216.1,641.7,212.3,632.4,213.5,630.3,212.0,627.7,254.4,585.8,255.1,587.3,257.0,586.8,257.8,588.5,256.4,592.5,259.9,591.7,259.3,594.3,261.1,595.6,261.4,593.3,263.2,593.7,264.0,599.5,268.1,598.5,272.7,595.3,276.1,597.4,280.3,597.7,282.4,600.5,293.6,600.4,298.4,599.6,298.9,598.2,303.2,596.2,301.1,591.0,294.9,589.8,293.8,587.2,299.2,586.3,297.7,582.4,298.1,577.9,309.0,579.4,314.5,590.3,319.3,591.5,322.9,590.8,325.2,592.0,326.7,590.1,333.1,587.2,339.0,580.9,365.1,568.1,374.6,576.0,349.0,588.6,353.4,591.4],[202.5,626.1,205.6,627.8,208.4,626.1,210.6,629.0,212.0,627.7,213.5,630.3,212.3,632.4,216.1,641.7,219.8,646.6,228.2,646.0,228.1,647.6,232.8,647.7,236.0,645.8,236.6,647.1,243.3,642.0,247.5,645.7,249.9,643.3,251.3,644.6,255.2,639.9,263.1,641.6,264.9,646.2,273.0,642.5,272.5,643.6,277.8,647.0,279.1,653.5,281.6,653.0,283.0,658.3,286.7,663.3,277.1,666.9,275.2,665.2,273.0,668.3,270.3,668.9,263.1,675.3,257.4,684.7,252.4,686.9,253.3,689.6,246.2,698.4,246.6,700.8,245.0,703.2,246.4,704.5,245.1,707.6,245.7,711.7,244.3,714.3,239.0,717.2,239.8,720.0,238.6,723.5,236.4,721.7,231.2,721.4,226.7,723.1,224.6,717.1,219.5,710.3,214.9,695.0,211.6,692.2,198.6,705.5,183.2,707.1,183.6,712.2,190.1,720.7,189.5,726.1,177.1,729.5,174.6,728.7,172.5,721.7,174.7,720.1,172.2,712.2,167.7,712.7,164.1,709.6,159.2,711.0,157.2,686.7,154.5,686.6,146.8,701.2,144.5,701.2,142.2,698.8,143.2,695.0,140.5,687.4,145.5,681.4,144.3,676.7,140.8,673.4,139.6,670.1,142.6,665.6,145.8,663.9,151.1,664.3,157.3,667.4,160.2,665.4,165.5,656.8,169.8,654.8,172.2,650.7,173.7,651.0,186.6,625.8,192.3,626.1,193.1,627.5,195.4,625.9,197.8,626.5,201.4,625.0,202.5,626.1],[221.3,909.9,221.6,912.6,223.7,913.2,232.0,908.3,236.9,907.1,238.2,916.9,237.4,917.3,239.8,924.3,247.3,931.1,245.8,935.3,252.0,937.6,254.0,940.6,254.4,942.3,252.4,946.1,250.2,948.5,245.6,950.5,243.0,949.4,235.0,957.7,231.2,956.0,230.0,957.7,229.1,961.0,230.9,969.6,229.9,977.9,225.4,979.5,222.3,975.9,218.1,975.8,216.9,977.6,216.0,981.6,218.5,983.9,218.8,987.0,221.8,988.1,223.1,989.8,221.9,991.6,224.6,992.1,225.3,993.6,222.5,993.6,216.6,999.0,213.4,999.9,211.9,994.8,209.0,996.3,208.5,994.8,206.5,995.3,204.1,998.9,197.3,994.2,197.2,986.5,195.1,980.9,189.0,985.2,181.2,987.2,174.4,993.3,172.4,997.0,169.9,980.2,168.5,976.9,169.5,976.5,166.0,969.6,164.1,969.5,163.3,966.9,164.4,964.7,162.6,964.7,162.4,962.7,159.4,961.3,156.2,956.2,154.5,946.6,161.9,943.2,166.5,944.3,170.3,936.8,172.3,937.1,174.8,934.4,173.8,933.1,175.0,931.5,178.2,931.4,181.7,929.0,178.8,919.0,182.9,914.1,185.8,914.5,185.4,916.2,187.6,914.8,189.8,911.5,188.2,907.6,188.7,905.9,196.2,906.0,198.2,910.2,202.8,909.6,205.5,907.3,213.4,904.3,218.7,904.2,221.3,909.9],[157.0,692.3,159.2,711.0,164.1,709.6,167.7,712.7,172.2,712.2,174.7,720.1,172.5,721.7,174.6,728.7,182.4,728.9,189.5,726.1,188.0,728.8,190.5,739.5,193.9,744.2,196.4,744.1,200.9,746.5,200.8,752.6,206.9,755.1,205.7,769.7,199.1,776.5,201.7,781.7,198.1,782.4,197.9,784.7,195.4,787.9,190.0,792.4,189.4,791.5,187.4,793.4,184.7,789.7,182.7,792.3,178.5,789.7,176.9,791.5,174.4,788.3,168.9,792.7,166.8,799.0,166.1,809.2,162.3,808.4,150.2,801.1,143.9,808.4,138.5,804.0,135.4,807.7,132.8,787.5,134.4,785.1,134.3,781.9,131.7,771.0,136.0,756.1,127.2,753.2,134.8,738.6,126.4,738.7,128.2,735.4,127.6,732.8,126.0,730.5,118.7,728.0,117.0,724.5,124.8,709.4,125.3,699.0,127.1,696.0,129.8,696.1,138.4,700.3,142.2,698.8,144.5,701.2,146.8,701.2,154.5,686.6,157.2,686.7,157.0,692.3],[309.0,372.4,309.8,374.1,315.5,375.5,319.4,378.8,319.6,381.9,311.7,389.4,318.0,396.9,319.8,395.9,325.2,409.9,329.7,411.0,339.6,423.3,335.5,427.4,336.0,439.2,334.8,444.1,329.1,453.5,318.8,466.2,307.7,471.6,305.2,476.3,300.1,474.9,294.3,478.2,283.1,490.7,280.5,497.6,270.3,498.8,271.2,493.1,269.5,487.3,236.9,465.2,208.1,452.6,210.0,458.0,195.4,451.1,174.3,445.3,162.1,428.5,167.1,419.9,188.0,413.6,222.6,383.0,232.4,384.6,238.7,389.5,258.3,389.4,275.9,385.5,309.0,372.4],[123.7,900.2,127.8,899.8,129.6,900.9,130.6,903.6,137.3,903.2,143.0,904.7,143.6,903.2,147.3,911.4,155.5,914.0,155.3,920.2,157.0,922.2,164.7,922.6,164.6,916.8,173.0,920.7,177.6,920.5,178.8,919.0,181.7,929.0,178.2,931.4,175.0,931.5,173.8,933.1,174.8,934.4,172.3,937.1,170.3,936.8,166.5,944.3,161.9,943.2,154.5,946.6,156.2,956.2,159.4,961.3,162.4,962.7,162.6,964.7,164.4,964.7,163.3,966.9,164.1,969.5,166.0,969.6,169.5,976.5,168.5,976.9,169.9,980.2,170.0,985.4,165.6,987.6,161.3,992.1,156.4,991.8,151.4,994.4,147.0,994.4,138.4,980.7,133.1,983.7,130.2,976.7,128.8,968.3,126.5,968.0,121.7,968.7,110.3,980.4,106.3,987.6,107.0,989.5,105.5,993.5,100.2,993.1,94.0,986.0,91.2,990.8,89.1,989.7,85.9,992.3,83.4,991.8,81.3,995.1,78.6,995.7,74.6,994.8,74.2,992.9,70.7,993.0,71.2,989.4,77.8,980.0,80.9,971.6,78.0,955.0,77.9,941.6,79.5,943.4,87.4,943.7,86.8,947.0,92.0,948.0,92.2,937.6,95.8,937.4,99.1,934.3,108.1,931.0,109.0,929.4,110.1,916.8,109.9,915.4,106.4,913.6,115.1,911.0,116.6,907.4,116.6,898.0,123.7,900.2],[243.9,776.9,247.0,776.7,253.1,773.5,254.8,774.6,280.6,773.5,273.7,793.8,268.1,798.5,252.3,795.5,248.6,797.7,245.6,795.1,246.2,793.7,243.6,793.9,235.6,803.4,225.5,809.4,222.7,814.0,224.5,816.9,215.1,822.2,215.8,823.6,211.5,827.2,209.7,828.2,206.9,827.7,204.2,830.1,204.0,832.1,202.4,831.8,200.9,836.0,203.3,838.1,206.0,837.7,208.5,839.4,206.2,841.2,213.5,844.8,217.8,850.2,216.0,851.5,214.0,850.3,211.7,851.8,212.5,852.8,204.5,858.6,205.7,860.1,197.7,865.7,199.9,868.5,197.2,868.4,195.7,870.3,191.8,871.5,186.1,870.6,177.3,872.1,174.1,871.8,173.1,870.4,163.7,873.3,162.5,868.3,164.9,862.6,162.8,862.1,154.2,870.2,148.6,866.3,142.5,868.4,140.6,862.5,140.5,856.7,142.9,856.2,143.5,858.1,144.7,856.4,143.6,853.7,141.9,853.5,143.9,852.1,140.5,847.2,143.2,846.0,143.6,840.7,161.8,837.8,161.7,835.8,163.3,835.0,167.9,835.2,173.5,826.8,176.4,819.5,177.3,811.7,176.1,809.7,172.1,811.0,166.9,805.7,166.8,799.0,168.9,792.7,174.4,788.3,176.9,791.5,178.5,789.7,182.7,792.3,184.7,789.7,187.4,793.4,195.4,787.9,197.9,784.7,198.1,782.4,206.5,782.0,215.5,778.4,224.2,771.5,237.1,768.5,238.5,771.8,243.9,776.9]],"cities":{"Valkenburg":[0.1619,0.8884],"Venlo":[0.3691,0.397],"Sittard":[0.1847,0.7567],"Maastricht":[0.0761,0.9017],"Baek":[0.139,0.815]}};
  const limCache = {};
  function limMap(MH, style) {
    const key = Math.round(MH) + (style || ''); if (limCache[key]) return limCache[key];
    const lg = style === 'logo';
    const sc = MH / 1000, dep = Math.max(6, MH * 0.024), pad = Math.ceil(MH * 0.08), W2 = Math.ceil(LIM.w * MH) + pad * 2, H2 = Math.ceil(MH) + pad * 2;
    const c = document.createElement('canvas'); c.width = W2; c.height = H2; const g = c.getContext('2d');
    const path = (dx, dy) => { g.beginPath(); for (const r of LIM.gem) { g.moveTo(pad + dx + r[0] * sc, pad + dy + r[1] * sc); for (let i = 2; i < r.length; i += 2) g.lineTo(pad + dx + r[i] * sc, pad + dy + r[i + 1] * sc); g.closePath(); } };
    /* zachte schaduw op de grond */
    g.save(); g.shadowColor = lg ? 'rgba(120,45,20,.32)' : 'rgba(0,0,0,.38)'; g.shadowBlur = MH * 0.035; g.shadowOffsetX = MH * 0.012; g.shadowOffsetY = MH * 0.03; g.fillStyle = '#7d7a75'; path(0, dep); g.fill(); g.restore();
    /* dikte (zijkant) */
    for (let d = dep; d > 0; d -= 1) { const k = d / dep; g.fillStyle = lg ? `rgb(${Math.round(214 - 50 * k)},${Math.round(120 - 45 * k)},${Math.round(80 - 35 * k)})` : `rgb(${Math.round(150 - 40 * k)},${Math.round(147 - 40 * k)},${Math.round(142 - 40 * k)})`; path(0, d); g.fill(); }
    /* bovenvlak met lichtval */
    const gr = g.createLinearGradient(pad, pad, pad + LIM.w * MH, pad + MH); gr.addColorStop(0, lg ? '#fbe2cc' : '#fbfaf7'); gr.addColorStop(1, lg ? '#efc29e' : '#e4e1da');
    g.fillStyle = gr; path(0, 0); g.fill();
    g.strokeStyle = lg ? 'rgba(192,64,42,.45)' : 'rgba(120,115,105,.55)'; g.lineWidth = Math.max(1, MH * 0.0016); g.lineJoin = 'round'; g.stroke();
    limCache[key] = { c, pad };
    return limCache[key];
  }
  /* het logo met de echte 3D-kaart van Limburg (in de kleuren van het logo), route langs de vijf plaatsen en Baek met speld */
  function logoMap(x, bx, by, L, t) {
    const sec = t / 1000, MH = 0.405 * L, MP = limMap(MH, 'logo');
    x.save(); x.translate(bx + 0.4935 * L, by + 0.394 * L); const s0 = 1 + Math.sin(sec * 1.6) * 0.008; x.scale(s0, s0);
    const mx = -LIM.w * MH / 2, my = -MH / 2;
    x.drawImage(MP.c, mx - MP.pad, my - MP.pad);
    const cp = (n) => [mx + LIM.cities[n][0] * MH, my + LIM.cities[n][1] * MH];
    const P = ['Venlo', 'Sittard', 'Baek', 'Valkenburg', 'Maastricht'].map(cp);
    /* vloeiende route: midden tussen de punten, met de punten als bocht */
    const pts = []; const N = 24;
    pts.push(P[0]);
    for (let i = 1; i < P.length - 1; i++) {
      const a = i === 1 ? P[0] : [(P[i - 1][0] + P[i][0]) / 2, (P[i - 1][1] + P[i][1]) / 2], c = P[i], e = i === P.length - 2 ? P[i + 1] : [(P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2];
      for (let k = 1; k <= N; k++) { const q = k / N; pts.push([(1 - q) ** 2 * a[0] + 2 * (1 - q) * q * c[0] + q * q * e[0], (1 - q) ** 2 * a[1] + 2 * (1 - q) * q * c[1] + q * q * e[1]]); }
    }
    x.save(); x.strokeStyle = G; x.lineWidth = L * 0.0045; x.setLineDash([L * 0.011, L * 0.008]); x.lineDashOffset = -t / 40; x.lineCap = 'round'; x.lineJoin = 'round';
    x.beginPath(); pts.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py))); x.stroke(); x.restore();
    P.forEach(([px, py], i) => { if (i === 2) return; x.beginPath(); x.arc(px, py, L * 0.0072, 0, 7); x.fillStyle = O; x.fill(); x.lineWidth = L * 0.0025; x.strokeStyle = INK; x.stroke(); });
    /* bolletje dat over de route reist */
    { const len = []; let tot = 0; for (let i = 1; i < pts.length; i++) { tot += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); len.push(tot); }
      const d = ((sec / 7) % 1) * tot; let i = len.findIndex((v) => v >= d); if (i < 0) i = len.length - 1;
      const l0 = i ? len[i - 1] : 0, m = (d - l0) / Math.max(1e-6, len[i] - l0), qx = lerp(pts[i][0], pts[i + 1][0], m), qy = lerp(pts[i][1], pts[i + 1][1], m), r = L * 0.011;
      x.fillStyle = 'rgba(224,123,46,.35)'; x.beginPath(); x.arc(qx, qy, r * 2, 0, 7); x.fill();
      x.fillStyle = O; x.beginPath(); x.arc(qx, qy, r, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(qx, qy, r * 0.4, 0, 7); x.fill(); }
    /* Baek */
    const [kx, ky] = P[2];
    pulse(x, kx, ky, L * 0.02, t, R);
    pinShape(x, kx, ky - L * 0.029, L * 0.018, R);
    x.font = font(L * 0.026); x.textAlign = 'right'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    x.lineWidth = L * 0.008; x.strokeStyle = CR; x.strokeText('Baek', kx - L * 0.045, ky - L * 0.03); x.fillStyle = G; x.fillText('Baek', kx - L * 0.045, ky - L * 0.03);
    x.strokeStyle = G; x.lineWidth = L * 0.002; x.beginPath(); x.moveTo(kx - L * 0.04, ky - L * 0.03); x.lineTo(kx - L * 0.022, ky - L * 0.03); x.stroke();
    x.restore();
  }
  SC.live = (x, w, h, t, st, u) => {
    const li = clamp(st.loc | 0, 0, LOCS.length - 1), s = h / 1080, loc = LOCS[li], L = h * 1.9, th = THEME[li];
    /* eigen kleur van de lucht bovenin, en het silhouet van de stad dat omhoog komt */
    { const g = x.createLinearGradient(0, 0, 0, h * 0.7); g.addColorStop(0, th.sky); g.addColorStop(1, 'rgba(255,255,255,0)'); x.save(); x.globalAlpha = eOut(seg(u, 0, 0.8)) * 0.85; x.fillStyle = g; x.fillRect(0, 0, w, h * 0.7); x.restore(); }
    skyline(x, w, h, t, li, seg(u, 0.2, 1.4));
    const slide = eOut(seg(u, 0, 0.7)), MH = h * 0.88, MP = limMap(MH), mx = w * 0.27 - LIM.w * MH / 2 - (1 - slide) * w * 0.6, my = h * 0.06 + Math.sin(t / 1000 * 0.6) * 4 * s;
    x.drawImage(MP.c, mx - MP.pad, my - MP.pad);
    const cpos = (n) => { const c = LIM.cities[n]; return [mx + c[0] * MH, my + c[1] * MH]; };
    /* alle plaatsen als stipje met naam, de gekozen plaats wordt groot aangewezen */
    { const da = eOut(seg(u, 0.4, 0.9)); if (da > 0) { x.save(); x.globalAlpha *= da; x.font = `600 ${20 * s}px "IBM Plex Sans Condensed", sans-serif`; x.textBaseline = 'middle';
      LOCS.forEach((l, i) => { if (i === li) return; const [px, py] = cpos(l.n); x.fillStyle = G; x.beginPath(); x.arc(px, py, 7 * s, 0, 7); x.fill(); x.fillStyle = 'rgba(43,43,43,.75)'; x.textAlign = LIM.cities[l.n][0] < 0.2 ? 'right' : 'left'; x.fillText(l.d || l.n, px + (LIM.cities[l.n][0] < 0.2 ? -12 : 12) * s, py); });
      x.restore(); } }
    const P0 = cpos('Baek'), P1 = cpos(loc.n);
    const dk = eOut(seg(u, 0.6, 1.5));
    if (loc.p !== PIN && dk > 0) {
      x.save(); x.strokeStyle = R; x.lineWidth = 9 * s; x.setLineDash([22 * s, 16 * s]); x.lineDashOffset = -t / 20; x.lineCap = 'round';
      const cx = (P0[0] + P1[0]) / 2 + (P1[1] - P0[1]) * 0.35, cy = (P0[1] + P1[1]) / 2 - (P1[0] - P0[0]) * 0.35;
      x.beginPath(); x.moveTo(P0[0], P0[1]);
      const N = 30; for (let i = 1; i <= N * dk; i++) { const q = i / N; x.lineTo((1 - q) ** 2 * P0[0] + 2 * (1 - q) * q * cx + q * q * P1[0], (1 - q) ** 2 * P0[1] + 2 * (1 - q) * q * cy + q * q * P1[1]); }
      x.stroke(); x.restore();
    }
    const dp = eBack(seg(u, 1.4, 1.8));
    if (dp > 0) {
      pulse(x, P1[0], P1[1], 34 * s, t, R, 1300);
      pinShape(x, P1[0], P1[1] - lerp(300 * s, 0, dp) - 70 * s, 46 * s, R);
      const lft = LIM.cities[loc.n][0] < 0.2;
      x.save(); x.font = font(44 * s); x.textAlign = lft ? 'right' : 'left'; x.textBaseline = 'middle'; x.globalAlpha = seg(u, 1.6, 2);
      const tx = P1[0] + (lft ? -70 : 70) * s; x.lineWidth = 10 * s; x.strokeStyle = CR; x.lineJoin = 'round'; x.strokeText(loc.d || loc.n, tx, P1[1] - 60 * s); x.fillStyle = G; x.fillText(loc.d || loc.n, tx, P1[1] - 60 * s); x.restore();
    }
    const tx = w * 0.58, mw = w * 0.38;
    const a1 = eOut(seg(u, 0.5, 1)); if (a1 > 0) { x.save(); x.globalAlpha = a1; x.font = `700 ${44 * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${8 * s}px`; x.fillStyle = th.c; x.textBaseline = 'middle'; x.fillText('LIVE VANOET', tx + (1 - a1) * 60 * s, h * 0.24); x.restore(); }
    const a2 = eBack(seg(u, 0.8, 1.2)); if (a2 > 0) slab(x, (loc.d || loc.n).toUpperCase(), tx, h * 0.37, h * 0.16, th.c, { align: 'left', s: lerp(1.6, 1, a2), max: mw, r: -0.03, dc: 'rgba(0,0,0,.38)' });
    const a2b = eOut(seg(u, 1.0, 1.4)); if (a2b > 0) { x.save(); x.globalAlpha = a2b; x.font = `italic 600 ${36 * s}px "IBM Plex Sans Condensed", sans-serif`; x.fillStyle = th.a === '#2b2b2b' ? INK : shadeHex(th.a); x.textBaseline = 'middle'; x.fillText(th.tag, tx + (1 - a2b) * 60 * s, h * 0.48, mw); x.restore(); }
    const a3 = eOut(seg(u, 1.2, 1.6)); if (a3 > 0) { x.save(); x.globalAlpha = a3; x.font = font(54 * s); x.fillStyle = th.c === O ? R : O; x.textBaseline = 'middle'; x.fillText(st.act || loc.act, tx + (1 - a3) * 60 * s, h * 0.57, mw); x.restore(); }
    const a4 = eOut(seg(u, 1.6, 2)); if (a4 > 0) {
      x.save(); x.globalAlpha = a4; x.fillStyle = th.c; x.fillRect(tx, h * 0.645, 8 * s, 92 * s);
      x.font = `600 ${34 * s}px "IBM Plex Sans Condensed", sans-serif`; x.fillStyle = INK; x.textBaseline = 'top';
      x.fillText('Reporters', tx + 26 * s, h * 0.645); x.font = `700 ${40 * s}px "IBM Plex Sans Condensed", sans-serif`; x.fillText(st.rep || 'Freddy Flits & Sofie Sensatie', tx + 26 * s, h * 0.645 + 44 * s, mw - 26 * s); x.restore();
    }
    livePill(x, w, h, t); brand(x, w, h);
  };
  /* ===== reporters op pad: de reportagebus rijdt over de kaart van Limburg langs de plaatsen; rechts wordt het lijstje afgevinkt ===== */
  const OP_R = [['Valkenburg', 1.6, 3.0, 0], ['Venlo', 3.9, 6.0, 1], ['Sittard', 6.9, 8.8, 2], ['Maastricht', 9.7, 11.0, 3], ['Baek', 11.9, 12.9, 4]]; /* plaats, vertrek, aankomst, kleur */
  const OP_UIT = [13.5, 15.0];
  const OP_B = [0.05, -0.3, 0.16, -0.2, 0.5]; /* hoeveel bocht zit er in de weg */
  const opWeg = (i, q) => { const a = LIM.cities[i ? OP_R[i - 1][0] : 'Baek'], b = LIM.cities[OP_R[i][0]], cx = (a[0] + b[0]) / 2 - (b[1] - a[1]) * OP_B[i], cy = (a[1] + b[1]) / 2 + (b[0] - a[0]) * OP_B[i]; return [(1 - q) ** 2 * a[0] + 2 * (1 - q) * q * cx + q * q * b[0], (1 - q) ** 2 * a[1] + 2 * (1 - q) * q * cy + q * q * b[1]]; };
  SC.oppad = (x, w, h, t, st, u) => {
    const s = h / 1080, sec = t / 1000, bx = w * 0.045, by = h * 0.075, bw = w * 0.5, bh = h * 0.85, KL = ['#4f7d22', '#c0402a', '#e07b2e', '#2f6f8f', '#7a2f6a'];
    /* waar is de bus? */
    let nu = 0; while (nu < 4 && u >= OP_R[nu][2]) nu++; const rijd = OP_R.findIndex((r) => u > r[1] && u < r[2]);
    const seg1 = rijd >= 0 ? rijd : Math.max(0, OP_R.reduce((m, r, i) => (u >= r[2] ? i : m), 0)), q1 = rijd >= 0 ? eInOut(seg(u, OP_R[rijd][1], OP_R[rijd][2])) : u >= OP_R[0][2] ? 1 : 0, P = opWeg(seg1, q1), V = opWeg(seg1, Math.min(1, q1 + 0.02)), Va = opWeg(seg1, Math.max(0, q1 - 0.02));
    /* camera: dichtbij de bus, aan het eind heel Limburg */
    const uz = eInOut(seg(u, OP_UIT[0], OP_UIT[1])), Z0 = h * 1.95, Z = lerp(Z0, bh * 0.93, uz), vol = eInOut(seg(u, 0.2, 1.4));
    const cx = lerp(lerp(0.2, clamp(P[0], 0.135, 0.33), vol), LIM.w / 2, uz), cy = lerp(clamp(P[1], 0.24, 0.835), 0.5, uz);
    const op = eBack(seg(u, 0, 0.6)), M = limMap(Z0, 'logo'), kk = Z / Z0;
    const sp = (p) => [(p[0] - cx) * Z, (p[1] - cy) * Z];
    x.save(); x.translate(bx + bw / 2, by + bh / 2 + (1 - op) * h * 0.9); x.rotate(-0.012);
    x.fillStyle = 'rgba(60,30,10,.22)'; rrect(x, -bw / 2 + 12 * s, -bh / 2 + 18 * s, bw, bh, 30 * s); x.fill();
    x.save(); rrect(x, -bw / 2, -bh / 2, bw, bh, 30 * s); x.clip();
    x.fillStyle = '#cfe0d2'; x.fillRect(-bw / 2, -bh / 2, bw, bh);
    /* ruitjes van een wegenkaart die meeschuiven */
    x.strokeStyle = 'rgba(46,94,58,.14)'; x.lineWidth = 2 * s; { const st0 = 0.06 * Z, ox = ((-cx * Z) % st0 + st0) % st0, oy = ((-cy * Z) % st0 + st0) % st0; x.beginPath(); for (let i = -bw / 2 - st0 + ox; i < bw / 2 + st0; i += st0) { x.moveTo(i, -bh / 2); x.lineTo(i, bh / 2); } for (let i = -bh / 2 - st0 + oy; i < bh / 2 + st0; i += st0) { x.moveTo(-bw / 2, i); x.lineTo(bw / 2, i); } x.stroke(); }
    { const o = sp([0, 0]); x.drawImage(M.c, o[0] - M.pad * kk, o[1] - M.pad * kk, M.c.width * kk, M.c.height * kk); }
    /* de gereden weg */
    const lw = lerp(13, 7, uz) * s; x.lineCap = 'round'; x.lineJoin = 'round';
    for (let i = 0; i <= seg1; i++) { const e = i < seg1 ? 1 : q1; if (e <= 0) continue; for (const [c, l, d] of [[INK, lw * 1.5, 0], ['#6d625a', lw * 1.1, 0], ['#fbf3e6', lw * 0.22, 1]]) { x.strokeStyle = c; x.lineWidth = l; x.setLineDash(d ? [lw, lw] : []); x.beginPath(); for (let n = 0; n <= 30; n++) { const [px, py] = sp(opWeg(i, n / 30 * e)); n ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); } } x.setLineDash([]);
    for (const r of OP_R) { const [px, py] = sp(LIM.cities[r[0]]); x.fillStyle = '#fff'; x.strokeStyle = INK; x.lineWidth = 4 * s; x.beginPath(); x.arc(px, py, 12 * s * lerp(1, 0.78, uz), 0, 7); x.fill(); x.stroke(); }
    /* de bus zelf: rijdt met stof achter zich aan, de schotel gaat omhoog als hij stilstaat */
    { const [px, py] = sp(P), links = V[0] - Va[0] < -0.0004 || (rijd < 0 && [0, 0, 1, 1, 0][seg1] && u > OP_R[0][2]), stil = rijd < 0 ? 1 : 0, sinds = rijd < 0 ? u - (u < OP_R[0][1] ? 0.4 : OP_R[seg1][2]) : 0, dish = stil ? eOut(seg(sinds, 0.05, 0.5)) * (u < OP_R[0][1] ? 0 : seg1 < 4 && u > OP_R[seg1 + 1][1] - 0.35 ? 1 - seg(u, OP_R[seg1 + 1][1] - 0.35, OP_R[seg1 + 1][1]) : 1) : 0, z = lerp(0.42, 0.26, uz) * s * eBack(seg(u, 0.6, 1.1));
      if (!stil) for (let i = 0; i < 6; i++) { const q = (sec * 2.2 + i / 6) % 1; x.fillStyle = `rgba(150,120,90,${0.4 * (1 - q)})`; x.beginPath(); x.arc(px + (links ? 1 : -1) * (80 + q * 90) * s, py - (4 + rnd(i) * 18 + q * 16) * s, (6 + q * 16) * s, 0, 7); x.fill(); }
      if (z > 0) { x.save(); x.translate(px, py + 12 * s); x.scale(links ? -z : z, z); x.translate(-215, 0); regieWagen(x, t, dish, !stil, links); if (dish > 0.95) { x.strokeStyle = R; x.lineWidth = 9; x.lineCap = 'round'; for (let i = 0; i < 3; i++) { const q = (sec * 1.4 + i / 3) % 1; x.globalAlpha = 1 - q; x.beginPath(); x.arc(75, -350, 26 + q * 70, -2.5, -1.35); x.stroke(); } } x.restore(); } }
    /* plaatsen: stip, en een speld zodra de bus er is */
    const er = (i) => (i === 4 ? 1 : u >= OP_R[i][2] ? eBack(seg(u, OP_R[i][2], OP_R[i][2] + 0.45)) : 0), naam = (i) => { const l = LOCS[OP_R[i][3]]; return l.d || l.n; }, order = [1, 2, 4, 0, 3];
    for (const i of order) { const [px, py] = sp(LIM.cities[OP_R[i][0]]), e = er(i), z = lerp(1, 0.78, uz), li = i >= 3;
      if (e <= 0) continue;
      if (u < OP_R[i][2] + 1.2 && i < 4) pulse(x, px, py, 40 * s, t, KL[i], 700);
      const [qx, qy] = sp(P), dq = Math.hypot(qx - px, qy - py), op1 = eInOut(clamp(1.6 - dq / (lerp(130, 42, uz) * s), 0, 1)) * seg(u, 0.6, 1.1) * lerp(150, 78, uz) * s; /* staat de bus hier, dan zweeft de speld erboven */
      const by1 = py - 58 * s * z - op1 - (1 - Math.min(1, e)) * 260 * s; pinShape(x, px, by1, 38 * s * z, KL[i]);
      x.font = font(44 * s * z); x.textBaseline = 'middle'; x.textAlign = li ? 'right' : 'left'; const tx = px + (li ? -54 : 54) * s * z; x.lineWidth = 11 * s; x.strokeStyle = CR; x.globalAlpha = Math.min(1, e); x.strokeText(naam(i), tx, by1); x.fillStyle = KL[i]; x.fillText(naam(i), tx, by1); x.globalAlpha = 1; }
    x.restore();
    x.lineWidth = 14 * s; x.strokeStyle = '#fffaf0'; rrect(x, -bw / 2, -bh / 2, bw, bh, 30 * s); x.stroke(); x.lineWidth = 4 * s; x.strokeStyle = INK; rrect(x, -bw / 2 - 7 * s, -bh / 2 - 7 * s, bw + 14 * s, bh + 14 * s, 36 * s); x.stroke();
    x.restore();
    /* rechts: titel en het lijstje met wat er vanavond komt */
    const tx = w * 0.585, mw = w * 0.375, a1 = eBack(seg(u, 0.3, 0.75));
    if (a1 > 0) { slab(x, 'REPORTERS', tx + mw / 2, h * 0.135, h * 0.1, G, { s: lerp(1.6, 1, a1), max: mw }); } const a2 = eBack(seg(u, 0.55, 1)); if (a2 > 0) slab(x, 'OP PAD!', tx + mw / 2, h * 0.255, h * 0.125, R, { s: lerp(1.6, 1, a2), max: mw, r: -0.03, dc: DK });
    OP_R.forEach((r, i) => { const k = eOut(seg(u, 0.9 + i * 0.1, 1.4 + i * 0.1)); if (k <= 0) return; const y = h * (0.395 + i * 0.112), aan = i === 4 ? u >= r[2] : u >= r[2], b = aan ? eBack(seg(u, r[2], r[2] + 0.45)) : 0, H = h * 0.096, l = LOCS[r[3]], act = String((st.acts || {})[r[3]] || l.act).replace(/^act\s*\d+\s*·\s*/i, '');
      x.save(); x.globalAlpha = k; x.translate(tx + (1 - k) * 120 * s, y); x.fillStyle = 'rgba(60,30,10,.14)'; rrect(x, 6 * s, -H / 2 + 8 * s, mw, H, 18 * s); x.fill(); x.fillStyle = aan ? '#fffaf0' : 'rgba(255,250,240,.72)'; rrect(x, 0, -H / 2, mw, H, 18 * s); x.fill(); x.strokeStyle = aan ? KL[i] : 'rgba(43,43,43,.28)'; x.lineWidth = (aan ? 6 : 3) * s; x.stroke();
      x.fillStyle = aan ? KL[i] : '#b9ab98'; x.beginPath(); x.arc(56 * s, 0, 32 * s * (1 + (b > 0 ? Math.sin(Math.min(1, b) * Math.PI) * 0.35 : 0)), 0, 7); x.fill();
      if (aan) { const q = seg(u, r[2] + 0.1, r[2] + 0.4); x.strokeStyle = '#fff'; x.lineWidth = 9 * s; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(41 * s, 1 * s); if (q > 0) x.lineTo(lerp(41, 52, Math.min(1, q * 2)) * s, lerp(1, 13, Math.min(1, q * 2)) * s); if (q > 0.5) x.lineTo(lerp(52, 72, q * 2 - 1) * s, lerp(13, -13, q * 2 - 1) * s); x.stroke(); }
      else { x.font = font(36 * s); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(i + 1), 56 * s, 2 * s); }
      x.textAlign = 'left'; x.textBaseline = 'middle'; x.font = font(42 * s); x.fillStyle = aan ? KL[i] : '#8b7f70'; x.fillText((l.d || l.n), 108 * s, -17 * s, mw - 130 * s); x.font = `600 ${29 * s}px "IBM Plex Sans Condensed", sans-serif`; x.fillStyle = aan ? INK : '#8b7f70'; x.fillText(act, 108 * s, 24 * s, mw - 130 * s); x.restore(); });
  };
  /* timelapse met de grote klok */
  SC.timelapse = (x, w, h, t, st, u) => {
    const s = h / 1080, cx = w / 2, cy = h * 0.42, r = h * 0.28, k = eBack(seg(u, 0, 0.6)), sec = t / 1000;
    x.save(); x.translate(cx, cy); x.scale(k, k);
    for (let i = 0; i < 3; i++) { x.globalAlpha = 0.12 - i * 0.03; x.fillStyle = O; x.beginPath(); x.arc(0, 0, r * (1.15 + i * 0.12 + 0.03 * Math.sin(sec * 4 + i)), 0, 7); x.fill(); }
    x.globalAlpha = 1; x.fillStyle = '#fffaf0'; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); x.lineWidth = r * 0.07; x.strokeStyle = R; x.stroke();
    for (let i = 0; i < 12; i++) { x.save(); x.rotate((i / 12) * Math.PI * 2); x.fillStyle = G; x.fillRect(-r * 0.025, -r * 0.88, r * 0.05, i % 3 ? r * 0.1 : r * 0.17); x.restore(); }
    const spd = u < 0.5 ? 0 : 1, hr = (sec * 2.2) * spd, mn = hr * 12;
    x.lineCap = 'round';
    for (let i = 1; i <= 6; i++) { x.save(); x.rotate(mn - i * 0.09); x.strokeStyle = `rgba(224,123,46,${0.25 - i * 0.035})`; x.lineWidth = r * 0.05; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -r * 0.78); x.stroke(); x.restore(); }
    x.save(); x.rotate(hr); x.strokeStyle = INK; x.lineWidth = r * 0.075; x.beginPath(); x.moveTo(0, r * 0.08); x.lineTo(0, -r * 0.48); x.stroke(); x.restore();
    x.save(); x.rotate(mn); x.strokeStyle = O; x.lineWidth = r * 0.05; x.beginPath(); x.moveTo(0, r * 0.12); x.lineTo(0, -r * 0.78); x.stroke(); x.restore();
    x.fillStyle = R; x.beginPath(); x.arc(0, 0, r * 0.07, 0, 7); x.fill();
    x.restore();
    const a = eBack(seg(u, 0.4, 0.8)); if (a > 0) slab(x, (st.tl || 'Efkes later…').toUpperCase(), w / 2, h * 0.84, h * 0.11, R, { s: lerp(1.6, 1, a), r: -0.03, max: w * 0.85 });
  };
  /* loterij: rollende cijfers */
  SC.loterij = (x, w, h, t, st, u) => {
    const s = h / 1080, num = String(st.num || '0').replace(/[^0-9]/g, '').slice(0, 6) || '0', n = num.length;
    rays(x, w / 2, h * 0.55, Math.hypot(w, h), t, 20, 'rgba(224,123,46,.09)', 1);
    const a = eOut(seg(u, 0, 0.5));
    x.save(); x.globalAlpha = a; x.font = `700 ${44 * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${8 * s}px`; x.fillStyle = G; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('DE WINNAAR VAN DE LOTERIE', w / 2, h * 0.2, w * 0.9); x.restore();
    const bw = Math.min(220 * s, (w * 0.8) / n), bh = bw * 1.4, gap = bw * 0.14, tot = n * bw + (n - 1) * gap, y0 = h * 0.56;
    const stops = []; for (let i = 0; i < n; i++) stops.push(1.4 + i * 0.6);
    const done = stops[n - 1] + 0.3, pop = u > done ? 1 + 0.05 * Math.max(0, Math.sin((u - done) * Math.PI / 0.5)) ** 4 : 1;
    for (let i = 0; i < n; i++) {
      const cx = w / 2 - tot / 2 + i * (bw + gap) + bw / 2, d = +num[i];
      x.save(); x.translate(cx, y0); x.scale(pop, pop);
      x.fillStyle = 'rgba(0,0,0,.15)'; rrect(x, -bw / 2 + 8 * s, -bh / 2 + 12 * s, bw, bh, 18 * s); x.fill();
      x.fillStyle = '#fffdf7'; rrect(x, -bw / 2, -bh / 2, bw, bh, 18 * s); x.fill(); x.lineWidth = 6 * s; x.strokeStyle = R; x.stroke();
      x.beginPath(); rrect(x, -bw / 2, -bh / 2, bw, bh, 18 * s); x.clip();
      let pos;
      if (u < 0.3) pos = 0; else if (u < stops[i]) pos = (u - 0.3) * 22; else { const k = eElastic(seg(u, stops[i], stops[i] + 0.7)); pos = lerp(Math.ceil((stops[i] - 0.3) * 22 / 10) * 10 + d - 10, Math.ceil((stops[i] - 0.3) * 22 / 10) * 10 + d, k); }
      const base = Math.floor(pos), fr = pos - base;
      for (let j = -1; j <= 1; j++) { const dig = (((base + j) % 10) + 10) % 10; slab(x, String(dig), 0, (j - fr) * bh * 0.9 + bh * 0.03, bh * 0.62, u >= stops[i] + 0.2 ? R : INK, { depth: 0.04 }); }
      x.restore();
    }
    burst(x, w, h, t, st.t0 + done * 1000, 90, 0, h, -1.0, 7); burst(x, w, h, t, st.t0 + done * 1000, 90, w, h, -Math.PI + 1.0, 8);
    if (u > done + 1) rain(x, w, h, t, 40);
  };
  /* ===== de Pottentaot (beeld in Baek): hoge hoed, stok omhoog, één been op de rots ===== */
  /* tekent in de coördinaten van de silhouet-tekening (± 250 × 610), voeten op y=940 */
  function potShape(x) {
    x.beginPath(); // rots
    x.moveTo(150, 940); x.bezierCurveTo(150, 880, 165, 815, 195, 795); x.bezierCurveTo(215, 782, 245, 790, 262, 808);
    x.bezierCurveTo(285, 835, 300, 850, 330, 848); x.bezierCurveTo(365, 846, 392, 880, 395, 915); x.lineTo(396, 940); x.closePath(); x.fill();
    x.beginPath(); // standbeen
    x.moveTo(284, 612); x.lineTo(328, 612); x.lineTo(324, 700); x.lineTo(322, 838); x.lineTo(330, 852); x.lineTo(272, 856); x.lineTo(288, 836); x.lineTo(290, 700); x.closePath(); x.fill();
    x.beginPath(); // opgetild been: dij naar voren, scheen omlaag op de rots
    x.moveTo(242, 598); x.lineTo(304, 618); x.bezierCurveTo(290, 655, 262, 676, 222, 680); x.lineTo(205, 682);
    x.lineTo(214, 760); x.lineTo(222, 786); x.lineTo(176, 792); x.lineTo(184, 770); x.lineTo(176, 690);
    x.bezierCurveTo(160, 668, 164, 642, 182, 632); x.bezierCurveTo(205, 618, 226, 604, 242, 598); x.closePath(); x.fill();
    x.beginPath(); // jas met slip
    x.moveTo(248, 440); x.lineTo(318, 438); x.bezierCurveTo(336, 452, 340, 480, 334, 540); x.lineTo(332, 600); x.lineTo(350, 652); x.lineTo(318, 650);
    x.lineTo(300, 620); x.lineTo(246, 618); x.bezierCurveTo(236, 580, 234, 520, 238, 470); x.closePath(); x.fill();
    x.beginPath(); x.ellipse(287, 406, 26, 29, 0, 0, 7); x.fill(); // hoofd
    x.beginPath(); x.moveTo(262, 398); x.lineTo(252, 414); x.lineTo(263, 418); x.closePath(); x.fill(); // neus
    x.beginPath(); x.moveTo(266, 426); x.lineTo(306, 426); x.lineTo(304, 446); x.lineTo(270, 446); x.closePath(); x.fill(); // nek
    rrect(x, 248, 370, 76, 13, 5); x.fill(); // hoedrand
    x.beginPath(); x.moveTo(264, 372); x.lineTo(310, 372); x.lineTo(314, 332); x.quadraticCurveTo(287, 326, 260, 332); x.closePath(); x.fill(); // hoge hoed
    x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = x.fillStyle;
    x.lineWidth = 24; x.beginPath(); x.moveTo(306, 458); x.lineTo(276, 492); x.lineTo(226, 408); x.stroke(); // achterste arm
    x.lineWidth = 22; x.beginPath(); x.moveTo(256, 456); x.lineTo(236, 476); x.lineTo(198, 392); x.stroke(); // voorste arm
    x.beginPath(); x.arc(200, 388, 14, 0, 7); x.arc(226, 404, 14, 0, 7); x.fill(); // handen
    x.lineWidth = 8; x.beginPath(); x.moveTo(122, 516); x.lineTo(222, 322); x.stroke(); // stok
    x.beginPath(); x.arc(222, 320, 10, 0, 7); x.fill();
  }
  /* beeld + sokkel. cx = midden, by = onderkant sokkel, H = hoogte beeld; split = 0..1 (beeld splijt open), shake in px */
  function pottentaot(x, cx, by, H, o = {}) {
    const s = H / 610, split = o.split || 0, a = o.alpha ?? 1;
    const pw = H * 0.62, ph = H * 0.26;
    x.save(); x.globalAlpha = a; x.translate((o.shake || 0), 0);
    /* sokkel van natuursteen met naambord */
    /* ronde sokkel zoals bij het echte beeld: onderaan breed, naar boven smaller, grijs */
    x.fillStyle = '#626164'; x.beginPath(); x.moveTo(cx - pw / 2, by);
    x.bezierCurveTo(cx - pw / 2, by - ph * 0.55, cx - pw * 0.3, by - ph * 0.62, cx - pw * 0.34, by - ph); x.lineTo(cx + pw * 0.34, by - ph);
    x.bezierCurveTo(cx + pw * 0.3, by - ph * 0.62, cx + pw / 2, by - ph * 0.55, cx + pw / 2, by); x.closePath(); x.fill();
    x.fillStyle = '#7a797d'; x.beginPath(); x.ellipse(cx, by - ph, pw * 0.34, ph * 0.1, 0, 0, 7); x.fill();
    x.fillStyle = 'rgba(0,0,0,.14)'; x.beginPath(); x.ellipse(cx, by - ph * 0.02, pw * 0.5, ph * 0.06, 0, 0, 7); x.fill();
    x.fillStyle = '#3d3a35'; rrect(x, cx - pw * 0.38, by - ph * 0.7, pw * 0.76, ph * 0.3, 4 * s); x.fill();
    x.fillStyle = '#d9c38a'; x.font = `700 ${ph * 0.17}px "IBM Plex Sans Condensed", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.letterSpacing = `${ph * 0.03}px`;
    x.fillText('POTTENTAOT', cx, by - ph * 0.55); x.letterSpacing = '0px';
    /* bloemen voor de sokkel */
    if (o.flowers !== false) for (const fx of [-0.42, 0.42]) { for (let i = 0; i < 9; i++) { const ang = i * 2.4, rr = ph * 0.13 * Math.sqrt(i / 9); x.fillStyle = [R, GOLD, '#c8102e', O][i % 4]; x.beginPath(); x.arc(cx + pw * fx + Math.cos(ang) * rr, by - ph * 0.06 + Math.sin(ang) * rr * 0.6, ph * 0.05, 0, 7); x.fill(); } x.fillStyle = '#2e6b34'; x.beginPath(); x.ellipse(cx + pw * fx, by - ph * 0.0, ph * 0.16, ph * 0.05, 0, 0, 7); x.fill(); }
    /* het beeld (brons) — bij splijten twee helften die uit elkaar schuiven */
    const WX = 1.1, top = by - ph - H, ox = cx - 270 * s * WX, oy = top - 330 * s;
    const halves = split > 0 ? [[-1, 0, 270], [1, 270, 400]] : [[0, 0, 400]];
    for (const [dir, x0, x1] of halves) {
      x.save();
      if (split > 0) { const d = split * H * 0.55 * dir; x.translate(cx + d, by - ph); x.rotate(dir * split * 0.35); x.translate(-cx, -(by - ph)); x.globalAlpha = a * (1 - split * 0.9); }
      x.translate(ox, oy); x.scale(s * WX, s);
      if (split > 0) { x.beginPath(); x.rect(x0 === 0 ? -100 : x0, 300, (x1 === 400 ? 520 : x1) - (x0 === 0 ? -100 : x0), 660); x.clip(); }
      const g = x.createLinearGradient(130, 0, 400, 0); g.addColorStop(0, '#6f6e72'); g.addColorStop(0.45, '#58575b'); g.addColorStop(1, '#414044');
      x.fillStyle = g; potShape(x);
      x.restore();
    }
    x.restore();
  }
  const isPot = (st) => !/adjud/i.test(String(st.ptitle || 'Jeugprins'));
  /* rookwolkjes bij het openbreken */
  function puffs(x, cx, cy, r, k) {
    if (k <= 0 || k >= 1) return;
    x.save(); for (let i = 0; i < 14; i++) { const a = i * 0.45 + 0.3, d = r * (0.3 + k * 1.2) * (0.6 + (i % 3) * 0.25); x.globalAlpha = (1 - k) * 0.55; x.fillStyle = i % 2 ? '#f3ead8' : '#ffffff'; x.beginPath(); x.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.6, r * (0.12 + k * 0.2), 0, 7); x.fill(); } x.restore();
  }
  /* de kluis met de 11 punten, daarna het uitroepen */
  SC.prins = (x, w, h, t, st, u) => {
    const s = h / 1080, T = 0.6 + 11 * 0.42, sec = t / 1000;
    if (u < T + 0.5 && isPot(st)) {
      /* jeugprins: 11 sterren rond de Pottentaot tellen af, dan splijt het beeld open */
      const open = eOut(seg(u, T, T + 0.5)), rise = eBack(seg(u, 0, 0.6));
      const step = Math.floor(clamp((u - 0.6) / 0.42, 0, 11)), lk = ((u - 0.6) / 0.42) % 1;
      const shake = u > T - 1 && u < T ? Math.sin(sec * 60) * 4 * s : 0, cx = w / 2;
      pottentaot(x, cx, h * 0.98 + (1 - rise) * h * 0.9, h * 0.5, { shake, split: open });
      puffs(x, cx, h * 0.55, h * 0.3, seg(u, T, T + 0.8));
      for (let i = 0; i < 11; i++) {
        const ang = Math.PI * (1.08 + (i / 10) * 0.84), px = cx + Math.cos(ang) * h * 0.46 * Math.max(1, w / h * 0.62), py = h * 0.6 + Math.sin(ang) * h * 0.48;
        const lit = i < step, pop = lit && i === step - 1 ? 1 + 0.5 * (1 - eOut(clamp(lk * 3, 0, 1))) : 1, r = h * 0.035 * pop * (1 - open);
        if (r <= 0) continue;
        x.save(); x.translate(px, py); x.rotate(sec * (lit ? 0.8 : 0)); x.fillStyle = lit ? GOLD : 'rgba(46,94,58,.25)'; x.beginPath();
        for (let k = 0; k < 10; k++) { const rr = k % 2 ? r * 0.45 : r, a = (k / 10) * Math.PI * 2 - Math.PI / 2; x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
        x.closePath(); x.fill(); if (lit) { x.lineWidth = 3 * s; x.strokeStyle = '#9c6a0a'; x.stroke(); } x.restore();
      }
      if (step > 0 && open < 1) slab(x, String(step), w * 0.14, h * 0.5, h * 0.26, R, { s: 1 + 0.25 * (1 - eOut(clamp(lk * 3, 0, 1))), depth: 0.05 });
      x.save(); x.globalAlpha = eOut(seg(u, 0, 0.4)) * (1 - open); x.font = `700 ${46 * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${8 * s}px`; x.fillStyle = G; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText('DE 11 PUNTE', w / 2, h * 0.07); x.restore();
      if (u > T - 0.1) { const fl = 1 - seg(u, T, T + 0.6); x.fillStyle = `rgba(255,255,255,${fl})`; x.fillRect(0, 0, w, h); }
      if (u < T) return;
    } else if (u < T + 0.5) {
      const cx = w / 2, cy = h * 0.5, r = h * 0.36, open = eOut(seg(u, T, T + 0.5));
      x.save(); x.translate(cx, cy); x.scale(1 - open, 1);
      x.fillStyle = '#8e8a82'; x.beginPath(); x.arc(0, 0, r * 1.08, 0, 7); x.fill();
      const g = x.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r); g.addColorStop(0, '#d9d4c8'); g.addColorStop(1, '#a29d92');
      x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); x.lineWidth = 8 * s; x.strokeStyle = '#6e6a63'; x.stroke();
      for (let i = 0; i < 8; i++) { x.save(); x.rotate(i * Math.PI / 4); x.fillStyle = '#6e6a63'; x.beginPath(); x.arc(0, -r * 0.92, r * 0.035, 0, 7); x.fill(); x.restore(); }
      const step = Math.floor(clamp((u - 0.6) / 0.42, 0, 11)), lk = ((u - 0.6) / 0.42) % 1;
      const dial = step * 0.9 * (step % 2 ? 1 : -1) + (u > 0.6 && u < T ? Math.sin(lk * Math.PI) * 0.5 * (step % 2 ? -1 : 1) : 0);
      x.save(); x.rotate(dial); x.fillStyle = G; x.beginPath(); x.arc(0, 0, r * 0.52, 0, 7); x.fill(); x.lineWidth = 6 * s; x.strokeStyle = '#183623'; x.stroke();
      for (let i = 0; i < 11; i++) { x.save(); x.rotate((i / 11) * Math.PI * 2); x.fillStyle = i < step ? GOLD : '#cfe0cf'; x.fillRect(-r * 0.02, -r * 0.5, r * 0.04, r * 0.11); x.restore(); }
      x.fillStyle = O; x.fillRect(-r * 0.05, -r * 0.62, r * 0.1, r * 0.18); x.restore();
      x.fillStyle = '#fffaf0'; x.beginPath(); x.arc(0, 0, r * 0.3, 0, 7); x.fill();
      if (step > 0) slab(x, String(step), 0, r * 0.02, r * 0.36, R, { s: 1 + 0.25 * (1 - eOut(clamp(lk * 3, 0, 1))), depth: 0.05 });
      x.restore();
      x.save(); x.globalAlpha = eOut(seg(u, 0, 0.4)) * (1 - open); x.font = `700 ${46 * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${8 * s}px`; x.fillStyle = G; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText('DE 11 PUNTE', w / 2, h * 0.07); x.restore();
      if (u > T - 0.1) { const fl = 1 - seg(u, T, T + 0.6); x.fillStyle = `rgba(255,255,255,${fl})`; x.fillRect(0, 0, w, h); }
      if (u < T) return;
    }
    const v = u - T;
    rays(x, w / 2, h * 0.5, Math.hypot(w, h), t, 24, 'rgba(242,182,50,.22)', eOut(seg(v, 0, 0.6)));
    /* kroon */
    const ck = eBack(seg(v, 0.3, 0.8)); if (ck > 0) {
      x.save(); x.translate(w / 2, h * 0.28 + Math.sin(sec * 2) * 6 * s); x.scale(ck, ck); steekUitroep(x, 330 * s, sec, st); x.restore();
    }
    const a1 = eOut(seg(v, 0.5, 0.9)); if (a1 > 0) { x.save(); x.globalAlpha = a1; x.font = `700 ${50 * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${10 * s}px`; x.fillStyle = G; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ÔS NUUJE', w / 2, h * 0.34); x.restore(); }
    const a2 = eBack(seg(v, 0.8, 1.2)); if (a2 > 0) slab(x, (st.ptitle || 'JEUGPRINS').toUpperCase(), w / 2, h * 0.47, h * 0.13, O, { s: lerp(1.8, 1, a2), r: -0.03, max: w * 0.85 });
    const a3 = eBack(seg(v, 1.5, 2)); if (a3 > 0) {
      const f = fit(x, st.pname || '? ? ?', w * 0.86, h * 0.3, h * 0.2);
      f.L.forEach((l, i) => slab(x, l, w / 2, h * 0.7 + (i - (f.L.length - 1) / 2) * f.size * 1.05, f.size, R, { s: lerp(2.2, 1, a3) * (1 + 0.02 * Math.sin(sec * 3)), r: -0.03 }));
    }
    for (let i = 0; i < 4; i++) { const tb = st.t0 + (T + 1.5 + i * 1.6) * 1000; burst(x, w, h, t, tb, 80, 0, h, -1.0, 20 + i * 2, i % 2 === 1); burst(x, w, h, t, tb, 80, w, h, -Math.PI + 1.0, 21 + i * 2, i % 2 === 0); }
    if (v > 2) rain(x, w, h, t, 70, true);
  };
  /* applaus */
  /* ===== volkslied: de Limburgse vlag wordt langzaam gehesen en wappert daarna boven het heuvelland ===== */
  const VL_HIJS = 20; // seconden van onder tot boven in de mast
  let vlFlag = null;
  /* de leeuw van de Limburgse vlag: omtrek (in vlaghoogtes), r = rood (met gaten voor de witte lijntjes), h = witte rand eromheen */
  const VL_LEEUW = {"r":[[0.199,0.913,0.194,0.916,0.192,0.918,0.193,0.927,0.195,0.932,0.201,0.939,0.205,0.941,0.21,0.942,0.21,0.939,0.207,0.933,0.208,0.916,0.203,0.913],[0.507,0.902,0.504,0.905,0.503,0.917,0.505,0.923,0.51,0.931,0.515,0.932,0.515,0.922,0.52,0.912,0.52,0.909,0.516,0.903],[0.582,0.894,0.575,0.895,0.57,0.899,0.57,0.903,0.573,0.906,0.575,0.915,0.575,0.923,0.577,0.923,0.582,0.92,0.586,0.913,0.587,0.898],[0.276,0.894,0.27,0.894,0.265,0.897,0.262,0.901,0.262,0.904,0.271,0.917,0.271,0.924,0.273,0.924,0.277,0.918,0.28,0.907,0.279,0.897],[0.157,0.888,0.155,0.888,0.151,0.89,0.146,0.901,0.146,0.912,0.149,0.918,0.15,0.918,0.155,0.91,0.166,0.903,0.166,0.896,0.162,0.89],[0.467,0.856,0.462,0.858,0.452,0.867,0.45,0.873,0.45,0.883,0.46,0.876,0.473,0.873,0.473,0.864,0.47,0.859],[0.138,0.834,0.138,0.836,0.146,0.836,0.153,0.84,0.157,0.844,0.16,0.845,0.166,0.84,0.166,0.829,0.162,0.825,0.149,0.825,0.144,0.827],[0.475,0.803,0.475,0.805,0.477,0.805,0.482,0.812,0.485,0.816,0.486,0.821,0.488,0.824,0.494,0.824,0.5,0.819,0.501,0.812,0.492,0.803,0.486,0.801,0.479,0.801,0.477,0.803],[0.414,0.614,0.412,0.614,0.403,0.608,0.401,0.608,0.398,0.606,0.393,0.606,0.386,0.603,0.366,0.601,0.349,0.603,0.329,0.612,0.311,0.623,0.299,0.635,0.282,0.658,0.272,0.668,0.266,0.67,0.256,0.67,0.244,0.664,0.244,0.684,0.249,0.69,0.258,0.69,0.26,0.691,0.258,0.696,0.256,0.699,0.255,0.702,0.251,0.709,0.246,0.723,0.245,0.729,0.269,0.725,0.278,0.718,0.284,0.709,0.286,0.709,0.288,0.71,0.288,0.713,0.285,0.716,0.285,0.722,0.283,0.725,0.283,0.743,0.285,0.747,0.286,0.753,0.293,0.768,0.293,0.771,0.296,0.774,0.296,0.777,0.284,0.79,0.273,0.806,0.264,0.826,0.259,0.843,0.252,0.844,0.25,0.845,0.242,0.845,0.22,0.847,0.207,0.846,0.186,0.848,0.184,0.845,0.185,0.834,0.183,0.827,0.179,0.823,0.172,0.823,0.171,0.825,0.171,0.827,0.173,0.829,0.173,0.836,0.171,0.841,0.165,0.849,0.158,0.851,0.158,0.853,0.16,0.856,0.171,0.856,0.178,0.86,0.184,0.864,0.184,0.867,0.181,0.869,0.175,0.864,0.169,0.861,0.162,0.861,0.153,0.869,0.153,0.88,0.155,0.882,0.162,0.884,0.168,0.89,0.171,0.894,0.171,0.906,0.18,0.905,0.184,0.902,0.186,0.895,0.19,0.893,0.193,0.897,0.19,0.903,0.184,0.91,0.184,0.913,0.186,0.916,0.188,0.916,0.188,0.914,0.195,0.909,0.205,0.908,0.21,0.91,0.216,0.916,0.217,0.916,0.227,0.907,0.231,0.9,0.232,0.892,0.236,0.888,0.24,0.889,0.243,0.892,0.244,0.895,0.248,0.902,0.254,0.905,0.256,0.904,0.256,0.9,0.258,0.896,0.266,0.889,0.275,0.888,0.281,0.89,0.281,0.881,0.276,0.874,0.276,0.872,0.277,0.871,0.286,0.871,0.299,0.876,0.297,0.869,0.294,0.864,0.297,0.86,0.299,0.86,0.303,0.864,0.322,0.872,0.321,0.868,0.309,0.853,0.305,0.847,0.305,0.838,0.308,0.834,0.311,0.834,0.313,0.839,0.322,0.847,0.353,0.866,0.362,0.874,0.364,0.879,0.366,0.879,0.363,0.868,0.357,0.858,0.343,0.838,0.339,0.831,0.338,0.825,0.337,0.823,0.337,0.816,0.339,0.81,0.341,0.808,0.344,0.812,0.348,0.821,0.362,0.834,0.369,0.843,0.37,0.845,0.373,0.846,0.375,0.836,0.375,0.827,0.371,0.809,0.371,0.801,0.373,0.79,0.378,0.781,0.38,0.771,0.376,0.763,0.37,0.757,0.356,0.749,0.355,0.745,0.365,0.739,0.369,0.735,0.373,0.728,0.375,0.714,0.375,0.699,0.378,0.686,0.383,0.675,0.381,0.674,0.373,0.678,0.36,0.687,0.358,0.686,0.358,0.681,0.368,0.668,0.377,0.663,0.387,0.66,0.406,0.66,0.414,0.661,0.423,0.665,0.425,0.657,0.418,0.647,0.418,0.641,0.416,0.638,0.416,0.616],[0.136,0.585,0.131,0.588,0.131,0.596,0.133,0.603,0.137,0.61,0.146,0.614,0.144,0.602,0.148,0.59,0.141,0.585],[0.193,0.58,0.19,0.583,0.19,0.588,0.197,0.597,0.201,0.599,0.207,0.601,0.216,0.599,0.216,0.598,0.21,0.593,0.206,0.585,0.205,0.578,0.203,0.576,0.199,0.576],[0.406,0.553,0.406,0.557,0.415,0.569,0.425,0.59,0.425,0.6,0.423,0.604,0.421,0.619,0.421,0.633,0.423,0.642,0.425,0.649,0.428,0.649,0.43,0.64,0.438,0.623,0.44,0.605,0.438,0.59,0.432,0.575,0.413,0.556,0.409,0.553],[0.096,0.536,0.092,0.535,0.09,0.536,0.083,0.546,0.082,0.553,0.083,0.564,0.085,0.564,0.092,0.555,0.103,0.549,0.103,0.544,0.1,0.539],[0.087,0.463,0.087,0.465,0.094,0.466,0.097,0.469,0.105,0.478,0.108,0.478,0.114,0.472,0.116,0.467,0.115,0.462,0.107,0.458,0.095,0.458],[0.314,0.433,0.303,0.439,0.286,0.458,0.28,0.469,0.273,0.492,0.273,0.499,0.271,0.501,0.266,0.499,0.254,0.471,0.251,0.454,0.251,0.434,0.24,0.443,0.229,0.453,0.212,0.477,0.184,0.497,0.166,0.506,0.153,0.506,0.147,0.501,0.144,0.496,0.144,0.491,0.142,0.486,0.143,0.482,0.143,0.473,0.141,0.466,0.137,0.461,0.132,0.458,0.128,0.458,0.123,0.461,0.12,0.464,0.12,0.471,0.118,0.476,0.112,0.482,0.105,0.484,0.102,0.486,0.101,0.49,0.101,0.499,0.102,0.502,0.106,0.505,0.124,0.506,0.127,0.509,0.127,0.511,0.118,0.515,0.102,0.515,0.099,0.513,0.094,0.512,0.092,0.516,0.094,0.528,0.101,0.532,0.107,0.54,0.107,0.556,0.112,0.56,0.118,0.557,0.138,0.536,0.14,0.536,0.142,0.537,0.138,0.549,0.12,0.572,0.12,0.582,0.122,0.584,0.126,0.584,0.133,0.579,0.144,0.579,0.149,0.582,0.154,0.587,0.16,0.586,0.162,0.58,0.161,0.571,0.155,0.562,0.154,0.553,0.157,0.549,0.159,0.549,0.161,0.551,0.165,0.559,0.171,0.577,0.178,0.585,0.184,0.584,0.187,0.577,0.194,0.572,0.201,0.57,0.206,0.571,0.209,0.573,0.212,0.572,0.214,0.566,0.214,0.561,0.207,0.556,0.203,0.556,0.199,0.551,0.199,0.532,0.203,0.527,0.205,0.528,0.205,0.533,0.209,0.542,0.212,0.546,0.218,0.551,0.227,0.551,0.232,0.549,0.237,0.543,0.24,0.542,0.245,0.542,0.253,0.549,0.255,0.552,0.256,0.559,0.257,0.559,0.26,0.551,0.26,0.546,0.253,0.529,0.253,0.518,0.257,0.51,0.262,0.505,0.266,0.503,0.269,0.505,0.269,0.508,0.266,0.512,0.265,0.516,0.266,0.527,0.273,0.538,0.274,0.546,0.275,0.546,0.281,0.531,0.281,0.507,0.284,0.499,0.293,0.49,0.298,0.487,0.303,0.486,0.306,0.484,0.31,0.484,0.312,0.483,0.312,0.465,0.31,0.452,0.311,0.44,0.314,0.436],[0.596,0.416,0.595,0.425,0.603,0.438,0.606,0.438,0.607,0.434,0.598,0.416],[0.597,0.339,0.595,0.34,0.595,0.347,0.593,0.35,0.588,0.39,0.588,0.431,0.586,0.478,0.584,0.48,0.58,0.478,0.575,0.461,0.57,0.451,0.564,0.445,0.553,0.439,0.546,0.438,0.542,0.436,0.54,0.436,0.54,0.438,0.547,0.443,0.553,0.451,0.557,0.461,0.56,0.47,0.56,0.502,0.559,0.505,0.561,0.505,0.568,0.495,0.571,0.497,0.571,0.502,0.573,0.51,0.589,0.532,0.6,0.552,0.601,0.56,0.6,0.573,0.595,0.58,0.587,0.587,0.577,0.591,0.567,0.592,0.555,0.59,0.544,0.585,0.541,0.582,0.527,0.555,0.508,0.527,0.475,0.488,0.47,0.488,0.469,0.49,0.456,0.496,0.447,0.498,0.434,0.498,0.426,0.496,0.416,0.49,0.405,0.48,0.401,0.475,0.4,0.475,0.39,0.485,0.378,0.493,0.357,0.501,0.353,0.501,0.353,0.504,0.359,0.51,0.368,0.516,0.377,0.52,0.393,0.525,0.403,0.531,0.42,0.547,0.43,0.56,0.438,0.574,0.443,0.587,0.446,0.603,0.445,0.617,0.443,0.627,0.436,0.642,0.433,0.653,0.431,0.655,0.43,0.664,0.428,0.667,0.428,0.688,0.433,0.701,0.443,0.719,0.443,0.73,0.436,0.739,0.431,0.743,0.423,0.745,0.423,0.748,0.427,0.752,0.434,0.755,0.442,0.753,0.447,0.751,0.449,0.749,0.451,0.749,0.453,0.751,0.453,0.778,0.455,0.778,0.46,0.774,0.465,0.768,0.466,0.766,0.47,0.762,0.478,0.771,0.484,0.772,0.488,0.77,0.488,0.768,0.484,0.763,0.481,0.755,0.481,0.748,0.484,0.743,0.492,0.736,0.498,0.736,0.507,0.731,0.511,0.725,0.515,0.723,0.518,0.725,0.518,0.736,0.52,0.747,0.52,0.753,0.528,0.77,0.533,0.775,0.538,0.777,0.562,0.776,0.57,0.782,0.57,0.8,0.568,0.803,0.567,0.808,0.565,0.811,0.564,0.817,0.562,0.821,0.562,0.85,0.554,0.858,0.547,0.859,0.53,0.858,0.525,0.853,0.525,0.833,0.523,0.827,0.523,0.823,0.517,0.815,0.512,0.813,0.507,0.814,0.505,0.821,0.496,0.83,0.486,0.83,0.484,0.827,0.481,0.827,0.477,0.832,0.477,0.835,0.479,0.838,0.494,0.845,0.492,0.849,0.486,0.851,0.472,0.847,0.469,0.848,0.469,0.851,0.476,0.857,0.479,0.868,0.477,0.875,0.474,0.88,0.476,0.885,0.478,0.887,0.483,0.886,0.489,0.873,0.496,0.867,0.502,0.866,0.504,0.868,0.504,0.87,0.496,0.878,0.493,0.884,0.494,0.898,0.497,0.901,0.5,0.901,0.506,0.896,0.514,0.896,0.521,0.9,0.525,0.905,0.527,0.91,0.529,0.912,0.536,0.909,0.546,0.897,0.555,0.875,0.557,0.873,0.561,0.876,0.557,0.889,0.557,0.899,0.559,0.901,0.563,0.901,0.568,0.893,0.574,0.889,0.584,0.888,0.59,0.892,0.592,0.892,0.595,0.888,0.598,0.881,0.598,0.853,0.601,0.85,0.608,0.856,0.611,0.862,0.612,0.869,0.61,0.875,0.61,0.884,0.612,0.886,0.62,0.884,0.634,0.876,0.645,0.876,0.647,0.878,0.649,0.878,0.645,0.869,0.638,0.861,0.63,0.856,0.61,0.825,0.606,0.814,0.606,0.805,0.609,0.803,0.611,0.803,0.623,0.822,0.63,0.829,0.639,0.832,0.644,0.836,0.646,0.835,0.645,0.83,0.643,0.827,0.64,0.82,0.621,0.797,0.611,0.781,0.61,0.77,0.613,0.768,0.615,0.77,0.623,0.786,0.653,0.816,0.655,0.816,0.655,0.802,0.653,0.791,0.648,0.775,0.646,0.774,0.645,0.77,0.643,0.768,0.642,0.757,0.64,0.751,0.64,0.74,0.642,0.734,0.643,0.725,0.645,0.721,0.646,0.716,0.644,0.716,0.632,0.733,0.629,0.733,0.627,0.728,0.63,0.716,0.63,0.709,0.638,0.688,0.648,0.679,0.657,0.68,0.658,0.658,0.655,0.655,0.651,0.655,0.638,0.664,0.612,0.688,0.607,0.69,0.601,0.69,0.563,0.663,0.563,0.634,0.561,0.631,0.56,0.623,0.558,0.62,0.557,0.614,0.554,0.607,0.555,0.603,0.566,0.607,0.577,0.606,0.584,0.604,0.592,0.599,0.599,0.592,0.608,0.577,0.608,0.574,0.61,0.569,0.61,0.557,0.608,0.547,0.601,0.536,0.591,0.523,0.588,0.514,0.592,0.511,0.595,0.511,0.604,0.516,0.609,0.516,0.612,0.513,0.613,0.498,0.615,0.491,0.616,0.478,0.618,0.474,0.619,0.465,0.621,0.462,0.624,0.447,0.629,0.435,0.632,0.432,0.632,0.431,0.629,0.431,0.621,0.434,0.61,0.443,0.603,0.458,0.603,0.463,0.6,0.474,0.591,0.483,0.589,0.483,0.588,0.481,0.588,0.447,0.591,0.43,0.59,0.415,0.591,0.401,0.593,0.393,0.594,0.374,0.596,0.368,0.596,0.357,0.598,0.353,0.599,0.342],[0.616,0.279,0.598,0.277,0.594,0.278,0.587,0.278,0.58,0.281,0.567,0.289,0.56,0.301,0.558,0.309,0.558,0.334,0.56,0.34,0.56,0.346,0.562,0.349,0.562,0.354,0.568,0.37,0.581,0.399,0.582,0.399,0.582,0.387,0.573,0.37,0.566,0.352,0.566,0.347,0.564,0.344,0.564,0.338,0.561,0.331,0.561,0.314,0.566,0.3,0.572,0.292,0.582,0.284,0.587,0.284,0.589,0.286,0.589,0.29,0.583,0.301,0.583,0.313,0.591,0.327,0.606,0.343,0.611,0.349,0.614,0.356,0.616,0.355,0.616,0.349,0.619,0.341,0.619,0.331,0.614,0.316,0.615,0.314,0.62,0.314,0.623,0.314,0.627,0.319,0.63,0.324,0.63,0.345,0.622,0.368,0.622,0.386,0.624,0.386,0.625,0.371,0.635,0.347,0.638,0.343,0.638,0.338,0.64,0.336,0.64,0.331,0.643,0.323,0.643,0.312,0.64,0.302,0.633,0.29,0.625,0.283],[0.141,0.231,0.138,0.225,0.132,0.223,0.124,0.23,0.114,0.234,0.113,0.237,0.119,0.241,0.128,0.243,0.139,0.24,0.141,0.238],[0.273,0.215,0.271,0.223,0.271,0.233,0.273,0.241,0.278,0.25,0.284,0.256,0.294,0.261,0.305,0.262,0.309,0.263,0.323,0.263,0.334,0.261,0.344,0.261,0.351,0.259,0.356,0.259,0.36,0.257,0.37,0.256,0.37,0.255,0.358,0.255,0.346,0.258,0.316,0.258,0.307,0.255,0.301,0.251,0.297,0.247,0.293,0.236,0.293,0.232,0.296,0.225,0.301,0.221,0.307,0.218,0.316,0.221,0.314,0.213,0.311,0.207,0.302,0.201,0.292,0.2,0.287,0.203,0.284,0.203,0.276,0.209],[0.116,0.16,0.113,0.158,0.108,0.158,0.103,0.162,0.096,0.171,0.095,0.181,0.104,0.176,0.116,0.176,0.118,0.171],[0.579,0.14,0.566,0.148,0.56,0.155,0.553,0.166,0.553,0.17,0.551,0.173,0.55,0.185,0.551,0.194,0.553,0.197,0.553,0.2,0.565,0.221,0.567,0.223,0.568,0.225,0.573,0.231,0.58,0.243,0.585,0.256,0.585,0.26,0.588,0.26,0.594,0.253,0.596,0.248,0.597,0.241,0.596,0.231,0.593,0.225,0.581,0.212,0.575,0.201,0.573,0.188,0.573,0.177,0.575,0.171,0.584,0.162,0.593,0.16,0.599,0.161,0.606,0.164,0.616,0.175,0.625,0.188,0.63,0.205,0.63,0.214,0.631,0.218,0.63,0.25,0.627,0.257,0.627,0.263,0.623,0.274,0.625,0.277,0.628,0.277,0.633,0.258,0.635,0.254,0.635,0.25,0.638,0.243,0.638,0.237,0.64,0.229,0.64,0.197,0.638,0.19,0.638,0.186,0.627,0.164,0.612,0.147,0.599,0.14],[0.524,0.157,0.521,0.157,0.513,0.164,0.499,0.171,0.494,0.176,0.492,0.177,0.489,0.175,0.489,0.173,0.492,0.169,0.497,0.166,0.497,0.163,0.484,0.159,0.469,0.151,0.457,0.148,0.454,0.146,0.449,0.145,0.446,0.143,0.438,0.142,0.434,0.14,0.429,0.14,0.412,0.136,0.393,0.136,0.384,0.142,0.38,0.147,0.378,0.153,0.373,0.158,0.343,0.178,0.333,0.187,0.333,0.19,0.336,0.198,0.348,0.21,0.348,0.219,0.351,0.225,0.351,0.23,0.358,0.242,0.36,0.242,0.361,0.236,0.364,0.229,0.368,0.228,0.373,0.23,0.386,0.226,0.408,0.214,0.414,0.214,0.418,0.216,0.425,0.223,0.427,0.228,0.43,0.242,0.43,0.256,0.432,0.262,0.432,0.269,0.428,0.275,0.42,0.276,0.414,0.274,0.393,0.273,0.385,0.276,0.381,0.276,0.377,0.278,0.373,0.278,0.368,0.275,0.362,0.268,0.36,0.268,0.36,0.275,0.362,0.279,0.36,0.284,0.36,0.292,0.363,0.295,0.369,0.296,0.375,0.293,0.383,0.293,0.397,0.296,0.412,0.297,0.416,0.299,0.416,0.301,0.412,0.304,0.397,0.306,0.393,0.308,0.385,0.308,0.38,0.31,0.372,0.31,0.367,0.312,0.355,0.313,0.34,0.318,0.332,0.318,0.323,0.321,0.314,0.321,0.301,0.318,0.294,0.314,0.286,0.307,0.284,0.299,0.284,0.292,0.288,0.282,0.287,0.279,0.282,0.277,0.267,0.278,0.261,0.282,0.258,0.286,0.255,0.292,0.254,0.3,0.256,0.314,0.266,0.33,0.266,0.332,0.264,0.334,0.248,0.336,0.237,0.34,0.229,0.347,0.221,0.355,0.214,0.368,0.213,0.373,0.211,0.377,0.21,0.388,0.211,0.412,0.213,0.416,0.214,0.423,0.216,0.424,0.221,0.41,0.23,0.399,0.239,0.394,0.251,0.391,0.267,0.394,0.277,0.399,0.277,0.402,0.267,0.412,0.261,0.423,0.26,0.427,0.258,0.431,0.258,0.438,0.256,0.44,0.256,0.455,0.258,0.458,0.258,0.466,0.266,0.488,0.269,0.488,0.27,0.485,0.271,0.479,0.276,0.465,0.29,0.444,0.303,0.432,0.319,0.423,0.324,0.423,0.325,0.425,0.321,0.431,0.316,0.443,0.315,0.454,0.318,0.472,0.318,0.483,0.313,0.498,0.313,0.519,0.315,0.518,0.316,0.516,0.325,0.507,0.335,0.501,0.348,0.496,0.368,0.491,0.38,0.486,0.39,0.478,0.4,0.466,0.403,0.466,0.415,0.483,0.423,0.488,0.428,0.489,0.431,0.491,0.449,0.491,0.464,0.486,0.467,0.484,0.475,0.482,0.482,0.482,0.482,0.48,0.461,0.464,0.458,0.458,0.458,0.451,0.461,0.445,0.467,0.439,0.471,0.438,0.477,0.433,0.481,0.429,0.484,0.417,0.483,0.416,0.469,0.414,0.462,0.41,0.456,0.404,0.452,0.393,0.449,0.393,0.438,0.403,0.423,0.411,0.414,0.412,0.393,0.412,0.39,0.413,0.378,0.414,0.371,0.418,0.368,0.418,0.366,0.414,0.375,0.394,0.38,0.377,0.381,0.362,0.38,0.362,0.375,0.367,0.36,0.378,0.357,0.378,0.352,0.381,0.327,0.384,0.315,0.389,0.312,0.393,0.31,0.393,0.307,0.39,0.307,0.388,0.315,0.379,0.321,0.368,0.325,0.35,0.325,0.345,0.328,0.341,0.328,0.338,0.342,0.321,0.344,0.321,0.346,0.324,0.345,0.326,0.338,0.334,0.334,0.341,0.331,0.349,0.331,0.355,0.328,0.365,0.323,0.375,0.323,0.379,0.33,0.377,0.346,0.376,0.36,0.372,0.363,0.369,0.365,0.369,0.384,0.349,0.386,0.349,0.388,0.351,0.388,0.37,0.384,0.39,0.378,0.403,0.376,0.406,0.376,0.408,0.388,0.406,0.415,0.406,0.427,0.403,0.434,0.399,0.452,0.383,0.455,0.384,0.458,0.39,0.458,0.397,0.466,0.406,0.474,0.409,0.497,0.408,0.501,0.407,0.511,0.399,0.513,0.393,0.504,0.394,0.497,0.393,0.491,0.386,0.49,0.38,0.496,0.368,0.507,0.358,0.516,0.344,0.516,0.342,0.502,0.34,0.494,0.338,0.484,0.332,0.473,0.319,0.473,0.316,0.47,0.314,0.47,0.306,0.473,0.305,0.475,0.307,0.477,0.312,0.477,0.316,0.486,0.325,0.494,0.331,0.509,0.336,0.525,0.336,0.528,0.335,0.536,0.329,0.54,0.319,0.541,0.311,0.528,0.318,0.525,0.318,0.518,0.313,0.516,0.308,0.516,0.301,0.52,0.286,0.52,0.275,0.52,0.274,0.509,0.274,0.497,0.268,0.49,0.258,0.486,0.247,0.486,0.242,0.49,0.241,0.492,0.244,0.493,0.251,0.499,0.26,0.505,0.266,0.511,0.267,0.52,0.266,0.525,0.264,0.531,0.258,0.534,0.251,0.536,0.249,0.536,0.246,0.529,0.248,0.524,0.247,0.52,0.245,0.516,0.239,0.516,0.228,0.525,0.209,0.525,0.199,0.524,0.199,0.512,0.211,0.509,0.21,0.51,0.206,0.519,0.197,0.525,0.185,0.527,0.171],[0.386,0.158,0.39,0.151,0.395,0.149,0.399,0.149,0.409,0.151,0.429,0.161,0.435,0.166,0.436,0.171,0.433,0.173,0.423,0.164,0.414,0.161,0.412,0.169,0.408,0.173,0.402,0.173,0.399,0.172,0.395,0.168,0.394,0.158,0.391,0.16,0.39,0.166,0.388,0.168,0.385,0.165],[0.528,0.125,0.518,0.124,0.515,0.137,0.513,0.14,0.505,0.145,0.501,0.145,0.501,0.147,0.507,0.149,0.512,0.151,0.514,0.151,0.523,0.138],[0.536,0.124,0.536,0.125,0.538,0.126,0.542,0.125,0.542,0.123],[0.451,0.098,0.45,0.11,0.446,0.117,0.439,0.123,0.439,0.125,0.456,0.128,0.46,0.131,0.472,0.134,0.475,0.136,0.49,0.141,0.49,0.14,0.487,0.139,0.482,0.134,0.48,0.127,0.481,0.12,0.488,0.112,0.484,0.104,0.481,0.103,0.48,0.109,0.473,0.121,0.466,0.128,0.46,0.128,0.458,0.124,0.457,0.12,0.459,0.096,0.455,0.096],[0.16,0.093,0.158,0.102,0.151,0.11,0.146,0.113,0.135,0.113,0.133,0.118,0.133,0.126,0.136,0.131,0.144,0.138,0.157,0.143,0.16,0.149,0.156,0.153,0.151,0.154,0.132,0.142,0.127,0.14,0.122,0.14,0.116,0.147,0.115,0.152,0.119,0.155,0.123,0.162,0.123,0.175,0.12,0.179,0.116,0.182,0.116,0.185,0.122,0.188,0.124,0.188,0.14,0.181,0.145,0.177,0.149,0.177,0.149,0.179,0.144,0.188,0.13,0.204,0.126,0.213,0.126,0.216,0.134,0.216,0.14,0.22,0.145,0.227,0.147,0.24,0.151,0.24,0.155,0.236,0.161,0.225,0.164,0.217,0.165,0.216,0.169,0.217,0.168,0.226,0.171,0.236,0.184,0.258,0.186,0.266,0.186,0.279,0.18,0.29,0.175,0.295,0.169,0.298,0.168,0.3,0.174,0.303,0.184,0.303,0.19,0.301,0.2,0.292,0.201,0.292,0.203,0.293,0.203,0.296,0.2,0.303,0.2,0.322,0.208,0.344,0.208,0.348,0.21,0.348,0.212,0.331,0.217,0.322,0.22,0.322,0.221,0.324,0.221,0.343,0.219,0.345,0.219,0.348,0.221,0.348,0.227,0.341,0.238,0.334,0.243,0.331,0.256,0.328,0.256,0.325,0.251,0.317,0.251,0.312,0.249,0.309,0.249,0.294,0.256,0.281,0.256,0.28,0.229,0.244,0.228,0.234,0.223,0.219,0.21,0.201,0.201,0.18,0.199,0.17,0.199,0.164,0.202,0.155,0.224,0.133,0.229,0.124,0.229,0.119,0.223,0.113,0.217,0.116,0.212,0.115,0.207,0.113,0.201,0.107,0.199,0.102,0.199,0.099,0.196,0.096,0.193,0.096,0.189,0.101,0.188,0.11,0.183,0.124,0.176,0.132,0.171,0.132,0.169,0.13,0.169,0.126,0.176,0.113,0.176,0.1,0.173,0.095,0.171,0.093],[0.47,0.09,0.47,0.092,0.476,0.093,0.475,0.09,0.473,0.089],[0.126,0.087,0.126,0.089,0.13,0.09,0.134,0.096,0.14,0.108,0.143,0.108,0.149,0.105,0.153,0.099,0.153,0.096,0.146,0.088,0.14,0.085,0.13,0.085],[0.214,0.08,0.213,0.086,0.21,0.093,0.205,0.099,0.205,0.102,0.21,0.108,0.218,0.11,0.221,0.107,0.224,0.097,0.221,0.085,0.216,0.08],[0.389,0.077,0.39,0.08,0.393,0.084,0.403,0.089,0.405,0.092,0.403,0.099,0.403,0.116,0.407,0.118,0.414,0.118,0.418,0.12,0.413,0.112,0.413,0.097,0.416,0.091,0.391,0.077]],"h":[[0.476,0.086,0.469,0.086,0.466,0.093,0.452,0.093,0.448,0.095,0.447,0.107,0.443,0.114,0.436,0.12,0.436,0.135,0.423,0.136,0.414,0.133,0.414,0.123,0.421,0.123,0.421,0.116,0.416,0.11,0.416,0.098,0.418,0.095,0.418,0.088,0.394,0.074,0.386,0.074,0.386,0.082,0.388,0.085,0.4,0.092,0.4,0.119,0.406,0.122,0.406,0.132,0.39,0.133,0.381,0.139,0.377,0.144,0.375,0.151,0.37,0.155,0.34,0.175,0.33,0.184,0.33,0.193,0.333,0.201,0.345,0.212,0.346,0.225,0.348,0.228,0.348,0.232,0.353,0.242,0.353,0.253,0.343,0.255,0.319,0.255,0.306,0.25,0.3,0.244,0.298,0.24,0.299,0.228,0.305,0.223,0.319,0.223,0.319,0.216,0.316,0.209,0.31,0.201,0.305,0.198,0.286,0.198,0.275,0.204,0.271,0.21,0.268,0.22,0.268,0.236,0.275,0.253,0.285,0.261,0.295,0.264,0.326,0.266,0.337,0.264,0.357,0.264,0.357,0.295,0.36,0.298,0.365,0.299,0.364,0.31,0.353,0.31,0.337,0.315,0.325,0.316,0.304,0.315,0.297,0.312,0.289,0.304,0.288,0.289,0.29,0.285,0.29,0.277,0.285,0.275,0.257,0.275,0.233,0.244,0.226,0.216,0.213,0.198,0.203,0.174,0.203,0.161,0.205,0.158,0.223,0.14,0.232,0.127,0.232,0.116,0.227,0.111,0.226,0.09,0.223,0.082,0.218,0.077,0.21,0.077,0.21,0.084,0.205,0.093,0.19,0.093,0.188,0.095,0.178,0.095,0.175,0.091,0.171,0.09,0.153,0.09,0.143,0.082,0.125,0.083,0.123,0.084,0.123,0.092,0.127,0.093,0.132,0.1,0.132,0.11,0.13,0.115,0.13,0.137,0.119,0.138,0.112,0.146,0.112,0.155,0.105,0.155,0.1,0.159,0.093,0.168,0.092,0.184,0.099,0.184,0.103,0.181,0.113,0.181,0.114,0.188,0.119,0.191,0.127,0.192,0.127,0.202,0.123,0.21,0.123,0.225,0.118,0.23,0.11,0.232,0.11,0.24,0.122,0.246,0.131,0.246,0.139,0.243,0.153,0.243,0.158,0.239,0.168,0.239,0.181,0.261,0.182,0.266,0.181,0.282,0.173,0.292,0.165,0.296,0.165,0.303,0.171,0.306,0.197,0.306,0.197,0.325,0.205,0.347,0.205,0.351,0.214,0.351,0.214,0.361,0.208,0.374,0.207,0.386,0.207,0.41,0.211,0.426,0.218,0.427,0.221,0.418,0.227,0.409,0.233,0.402,0.242,0.397,0.248,0.395,0.264,0.397,0.266,0.398,0.266,0.407,0.258,0.42,0.254,0.431,0.247,0.431,0.226,0.45,0.209,0.474,0.181,0.494,0.166,0.503,0.154,0.503,0.149,0.498,0.147,0.493,0.146,0.47,0.144,0.465,0.14,0.458,0.135,0.456,0.113,0.457,0.11,0.455,0.092,0.455,0.089,0.456,0.084,0.46,0.084,0.468,0.091,0.469,0.099,0.476,0.098,0.509,0.09,0.51,0.09,0.531,0.08,0.543,0.079,0.551,0.08,0.567,0.087,0.567,0.095,0.557,0.104,0.557,0.109,0.562,0.117,0.562,0.118,0.585,0.119,0.586,0.128,0.587,0.128,0.599,0.13,0.606,0.134,0.612,0.142,0.616,0.149,0.616,0.149,0.597,0.151,0.59,0.162,0.589,0.164,0.587,0.187,0.588,0.19,0.595,0.199,0.602,0.204,0.603,0.218,0.602,0.218,0.595,0.211,0.587,0.211,0.577,0.215,0.575,0.217,0.569,0.217,0.555,0.23,0.554,0.238,0.549,0.247,0.549,0.252,0.555,0.253,0.562,0.26,0.562,0.264,0.549,0.278,0.549,0.284,0.534,0.284,0.51,0.288,0.5,0.293,0.494,0.3,0.49,0.31,0.49,0.31,0.522,0.317,0.522,0.319,0.518,0.327,0.51,0.338,0.503,0.349,0.503,0.35,0.507,0.365,0.519,0.39,0.528,0.403,0.536,0.407,0.54,0.407,0.55,0.403,0.551,0.403,0.56,0.415,0.577,0.42,0.591,0.419,0.608,0.41,0.608,0.406,0.606,0.392,0.601,0.375,0.598,0.364,0.598,0.347,0.601,0.333,0.606,0.318,0.614,0.303,0.625,0.28,0.655,0.266,0.666,0.256,0.666,0.248,0.662,0.241,0.662,0.241,0.686,0.245,0.692,0.249,0.694,0.249,0.705,0.243,0.72,0.242,0.732,0.28,0.728,0.28,0.745,0.289,0.769,0.289,0.779,0.271,0.803,0.261,0.823,0.256,0.84,0.232,0.843,0.188,0.844,0.187,0.828,0.181,0.821,0.169,0.821,0.167,0.823,0.146,0.823,0.141,0.825,0.137,0.829,0.136,0.838,0.143,0.839,0.155,0.847,0.155,0.862,0.15,0.869,0.15,0.886,0.143,0.899,0.143,0.914,0.145,0.92,0.153,0.92,0.156,0.914,0.162,0.909,0.18,0.909,0.181,0.917,0.189,0.919,0.189,0.925,0.193,0.935,0.202,0.944,0.213,0.944,0.213,0.936,0.211,0.933,0.211,0.92,0.22,0.919,0.23,0.91,0.234,0.903,0.244,0.903,0.246,0.905,0.251,0.907,0.26,0.907,0.268,0.92,0.269,0.927,0.275,0.927,0.281,0.918,0.284,0.879,0.301,0.879,0.302,0.871,0.312,0.871,0.318,0.875,0.325,0.875,0.325,0.859,0.337,0.86,0.351,0.869,0.362,0.881,0.368,0.881,0.368,0.873,0.362,0.86,0.362,0.849,0.375,0.849,0.377,0.825,0.375,0.813,0.375,0.796,0.381,0.784,0.382,0.768,0.38,0.762,0.368,0.751,0.368,0.741,0.372,0.738,0.376,0.729,0.378,0.717,0.378,0.701,0.381,0.689,0.386,0.679,0.386,0.665,0.39,0.662,0.403,0.662,0.425,0.668,0.425,0.69,0.43,0.704,0.438,0.717,0.439,0.729,0.433,0.736,0.428,0.74,0.42,0.743,0.42,0.751,0.424,0.755,0.431,0.757,0.449,0.757,0.45,0.781,0.458,0.781,0.466,0.774,0.487,0.775,0.49,0.773,0.491,0.765,0.486,0.757,0.486,0.745,0.494,0.739,0.501,0.738,0.503,0.736,0.514,0.736,0.52,0.764,0.528,0.776,0.536,0.779,0.561,0.779,0.567,0.785,0.567,0.797,0.56,0.819,0.56,0.847,0.555,0.852,0.548,0.856,0.533,0.855,0.529,0.851,0.528,0.83,0.525,0.821,0.52,0.812,0.514,0.81,0.504,0.81,0.495,0.801,0.489,0.798,0.477,0.798,0.475,0.8,0.472,0.8,0.472,0.807,0.479,0.814,0.479,0.823,0.475,0.829,0.475,0.843,0.467,0.844,0.466,0.845,0.466,0.852,0.459,0.855,0.449,0.864,0.447,0.87,0.447,0.886,0.454,0.886,0.46,0.88,0.47,0.88,0.471,0.884,0.475,0.89,0.49,0.89,0.491,0.901,0.494,0.904,0.501,0.905,0.501,0.92,0.503,0.929,0.51,0.935,0.518,0.935,0.518,0.925,0.523,0.915,0.536,0.913,0.546,0.903,0.566,0.904,0.57,0.909,0.572,0.916,0.572,0.926,0.58,0.926,0.588,0.918,0.59,0.91,0.59,0.896,0.595,0.895,0.599,0.888,0.616,0.888,0.634,0.88,0.652,0.881,0.652,0.874,0.648,0.866,0.641,0.858,0.634,0.854,0.628,0.846,0.628,0.836,0.638,0.836,0.641,0.838,0.648,0.838,0.649,0.82,0.658,0.819,0.658,0.799,0.656,0.788,0.651,0.773,0.646,0.765,0.644,0.753,0.644,0.739,0.646,0.727,0.649,0.721,0.649,0.714,0.636,0.714,0.636,0.702,0.64,0.69,0.649,0.683,0.66,0.683,0.661,0.655,0.658,0.653,0.648,0.653,0.635,0.662,0.61,0.685,0.6,0.685,0.566,0.661,0.566,0.631,0.563,0.623,0.563,0.61,0.58,0.609,0.595,0.602,0.606,0.59,0.613,0.571,0.613,0.555,0.608,0.538,0.601,0.529,0.601,0.52,0.612,0.519,0.615,0.516,0.616,0.501,0.621,0.468,0.627,0.449,0.635,0.435,0.635,0.428,0.627,0.428,0.619,0.431,0.61,0.431,0.601,0.414,0.595,0.412,0.595,0.399,0.599,0.357,0.61,0.357,0.611,0.359,0.619,0.36,0.619,0.388,0.627,0.388,0.628,0.374,0.643,0.338,0.643,0.334,0.646,0.326,0.646,0.309,0.64,0.294,0.632,0.284,0.633,0.27,0.638,0.257,0.643,0.232,0.643,0.195,0.638,0.175,0.63,0.161,0.614,0.144,0.601,0.138,0.584,0.137,0.576,0.138,0.57,0.14,0.557,0.152,0.548,0.17,0.547,0.19,0.55,0.203,0.577,0.246,0.582,0.258,0.582,0.262,0.591,0.262,0.597,0.256,0.6,0.244,0.599,0.228,0.596,0.223,0.584,0.209,0.576,0.191,0.576,0.179,0.578,0.174,0.586,0.165,0.598,0.164,0.606,0.169,0.614,0.177,0.622,0.19,0.625,0.198,0.629,0.221,0.627,0.247,0.621,0.274,0.595,0.274,0.584,0.275,0.577,0.278,0.564,0.286,0.56,0.294,0.555,0.306,0.555,0.337,0.56,0.357,0.568,0.38,0.578,0.401,0.584,0.402,0.584,0.449,0.573,0.449,0.565,0.44,0.545,0.433,0.538,0.433,0.538,0.44,0.544,0.446,0.55,0.453,0.557,0.473,0.556,0.508,0.569,0.508,0.573,0.518,0.586,0.535,0.597,0.555,0.597,0.57,0.586,0.583,0.575,0.588,0.56,0.588,0.552,0.586,0.544,0.579,0.53,0.553,0.516,0.531,0.486,0.495,0.485,0.477,0.463,0.46,0.464,0.448,0.484,0.431,0.486,0.423,0.486,0.412,0.504,0.41,0.514,0.401,0.516,0.397,0.516,0.39,0.499,0.39,0.496,0.386,0.496,0.375,0.516,0.353,0.519,0.347,0.519,0.34,0.529,0.338,0.538,0.332,0.543,0.322,0.544,0.308,0.537,0.308,0.533,0.312,0.523,0.312,0.52,0.309,0.52,0.296,0.523,0.288,0.523,0.269,0.528,0.266,0.536,0.258,0.536,0.253,0.538,0.251,0.538,0.243,0.523,0.242,0.52,0.238,0.52,0.228,0.528,0.212,0.529,0.168,0.527,0.155,0.523,0.153,0.523,0.143,0.531,0.129,0.545,0.128,0.545,0.12,0.515,0.121,0.512,0.134,0.507,0.14,0.503,0.142,0.493,0.142,0.492,0.137,0.49,0.136,0.485,0.131,0.485,0.12,0.49,0.114,0.49,0.107,0.486,0.101,0.479,0.1,0.479,0.089]],"ar":1.4986};
  function vlLion(g, fh) {
    const path = (L) => { g.beginPath(); for (const p of L) { g.moveTo(p[0] * fh, p[1] * fh); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i] * fh, p[i + 1] * fh); g.closePath(); } };
    g.fillStyle = '#ffffff'; path(VL_LEEUW.h); g.fill();
    g.fillStyle = '#d90c15'; path(VL_LEEUW.r); g.fill('evenodd');
  }
  function vlFlagCv(fw, fh) {
    const W2 = Math.ceil(fw), H2 = Math.ceil(fh);
    if (vlFlag && vlFlag.width === W2 && vlFlag.height === H2) return vlFlag;
    const c = vlFlag || document.createElement('canvas'); c.width = W2; c.height = H2; const g = c.getContext('2d');
    /* wit, blauw, geel (40 / 20 / 40) met de rode leeuw aan de mastkant, zoals de echte vlag */
    g.fillStyle = '#fdfdfc'; g.fillRect(0, 0, W2, H2 * 0.4); g.fillStyle = '#0f47af'; g.fillRect(0, H2 * 0.4, W2, H2 * 0.2 + 1); g.fillStyle = '#fcdd09'; g.fillRect(0, H2 * 0.6, W2, H2 * 0.4 + 1);
    g.save(); g.scale(W2 / (H2 * VL_LEEUW.ar), 1); vlLion(g, H2); g.restore();
    return (vlFlag = c);
  }
  /* alle vijf de skylines (Vallekeberg, Venlo, Zitterd, Mestreech, Baek) samen als één panorama aan de horizon */
  const vlSkyC = {};
  function vlSilPiece(li) {
    const k = 'p' + li; if (vlSkyC[k]) return vlSkyC[k];
    const c = document.createElement('canvas'); c.width = 1920; c.height = 1080; const g = c.getContext('2d'), bb = B2(g);
    g.fillStyle = '#000'; g.beginPath(); SIL[li](g, bb); g.globalAlpha = 1;
    /* ramen en details als aparte laag (die gaan straks warm oplichten) */
    const d = document.createElement('canvas'); d.width = 1920; d.height = 1080; const gd = d.getContext('2d'), bd = B2(gd);
    gd.fillStyle = gd.strokeStyle = '#000'; gd.beginPath(); SILD[li](gd, bd); gd.fill(); gd.globalCompositeOperation = 'destination-in'; gd.drawImage(c, 0, 0);
    const px = g.getImageData(0, 0, 1920, 1080).data; let x0 = 1920, x1 = 0, y0 = 1080;
    for (let y = 0; y < 1080; y += 2) for (let x = 0; x < 1920; x += 2) if (px[(y * 1920 + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; }
    return (vlSkyC[k] = { c, d, x0, x1: Math.max(x0 + 2, x1), y0: Math.min(y0, 1078) });
  }
  function vlSky(w, h) {
    const key = w + 'x' + h; if (vlSkyC[key]) return vlSkyC[key];
    const s = h / 1080, base = h * 0.815;
    const mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    const back = mk(), front = mk(), lite = mk(), gb = back.getContext('2d'), gf = front.getContext('2d'), gl = lite.getContext('2d');
    /* Vallekeberg, Venlo links · Baek groot in het midden · Zitterd, Mestreech rechts */
    const PL = [[0, 0.1, 0.36, back], [1, 0.3, 0.38, front], [3, 0.9, 0.36, back], [2, 0.71, 0.38, front], [4, 0.5, 0.5, front]];
    for (const [li, cx, sc0] of PL) {
      const p = vlSilPiece(li), pw = p.x1 - p.x0, sc = sc0 * s, dx = w * cx - (p.x0 + pw / 2) * sc, dy = base - 1080 * sc;
      const L = PL.find((q) => q[0] === li)[3], g = L.getContext('2d');
      g.drawImage(p.c, dx, dy, 1920 * sc, 1080 * sc);
      gl.drawImage(p.d, dx, dy, 1920 * sc, 1080 * sc);
    }
    /* kleuren: achterste rij nevelig blauw, voorste rij diep nachtblauw, ramen warm goud */
    const tint = (g, col) => { g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; };
    tint(gb, '#4a5b86'); tint(gf, '#1b2240');
    { const gg = gl.createLinearGradient(0, base - 300 * s, 0, base); gg.addColorStop(0, '#ffe3a0'); gg.addColorStop(1, '#ffb347'); gl.globalCompositeOperation = 'source-in'; gl.fillStyle = gg; gl.fillRect(0, 0, w, h); }
    return (vlSkyC[key] = { back, front, lite, base });
  }
  SC.volkslied = (x, w, h, t, st, u) => {
    const s = h / 1080, sec = t / 1000, sky = vlSky(w, h), base = sky.base;
    const k = seg(u, 1, 1 + VL_HIJS), up = eOut(seg(u, 1 + VL_HIJS * 0.85, 1 + VL_HIJS + 2)); // up: de vlag is boven
    /* avondlucht: diep blauw boven, gouden gloed aan de horizon (wordt warmer als de vlag stijgt) */
    { const g = x.createLinearGradient(0, 0, 0, base); g.addColorStop(0, '#0e1838'); g.addColorStop(0.45, '#2c3a6e'); g.addColorStop(0.78, '#c0716a'); g.addColorStop(1, '#f7c27a'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
    { const gx = w * 0.5, gy = base, g = x.createRadialGradient(gx, gy, 0, gx, gy, w * 0.55); g.addColorStop(0, `rgba(255,214,140,${0.55 + 0.35 * k})`); g.addColorStop(0.35, 'rgba(255,170,110,.22)'); g.addColorStop(1, 'rgba(255,170,110,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
    /* sterren die zachtjes twinkelen */
    for (let i = 0; i < 90; i++) { const a = (0.25 + 0.75 * Math.abs(Math.sin(sec * (0.4 + rnd(i) * 1.2) + i))) * (1 - rnd(i + 7) * 0.4); x.globalAlpha = a * 0.8; x.fillStyle = '#fff6dc'; x.beginPath(); x.arc(rnd(i + 1) * w, rnd(i + 2) * h * 0.45, (0.7 + rnd(i + 3) * 1.6) * s, 0, 7); x.fill(); }
    x.globalAlpha = 1;
    /* lichtbundels vanaf de horizon */
    x.save(); x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) { const ang = -Math.PI / 2 + Math.sin(sec * 0.25 + i * 1.7) * 0.5 + (i - 2) * 0.22, bx = w * (0.18 + i * 0.16), L2 = h * 1.1, sp = 0.05;
      const g = x.createLinearGradient(bx, base, bx + Math.cos(ang) * L2, base + Math.sin(ang) * L2); g.addColorStop(0, 'rgba(255,220,160,.16)'); g.addColorStop(1, 'rgba(255,220,160,0)');
      x.fillStyle = g; x.beginPath(); x.moveTo(bx, base); x.lineTo(bx + Math.cos(ang - sp) * L2, base + Math.sin(ang - sp) * L2); x.lineTo(bx + Math.cos(ang + sp) * L2, base + Math.sin(ang + sp) * L2); x.fill(); }
    x.restore();
    /* skylines: achterste rij, voorste rij, en de ramen gaan één voor één aan */
    x.drawImage(sky.back, 0, 0); x.drawImage(sky.front, 0, 0);
    x.save(); x.globalAlpha = 0.25 + 0.75 * eOut(seg(u, 0.3, 1 + VL_HIJS * 0.6)); x.globalCompositeOperation = 'lighter'; x.drawImage(sky.lite, 0, 0); x.restore();
    /* grond met een gouden rand */
    { const g = x.createLinearGradient(0, base, 0, h); g.addColorStop(0, '#141a33'); g.addColorStop(1, '#070a18'); x.fillStyle = g; x.fillRect(0, base - 1, w, h - base + 1); }
    { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(242,182,50,0)'); g.addColorStop(0.5, 'rgba(242,182,50,.9)'); g.addColorStop(1, 'rgba(242,182,50,0)'); x.fillStyle = g; x.fillRect(0, base, w, 3 * s); }
    /* mast: gepolijst met een gouden knop */
    const mx = w * 0.2, top = h * 0.085, foot = base + 40 * s, fh = 310 * s, fw = fh * 1.5;
    x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(mx, foot, 46 * s, 9 * s, 0, 0, 7); x.fill();
    { const g = x.createLinearGradient(mx - 8 * s, 0, mx + 8 * s, 0); g.addColorStop(0, '#8d95a8'); g.addColorStop(0.4, '#ffffff'); g.addColorStop(1, '#6d7488'); x.fillStyle = g; x.fillRect(mx - 7 * s, top, 14 * s, foot - top); }
    { const g = x.createRadialGradient(mx - 5 * s, top - 12 * s, 2 * s, mx, top - 6 * s, 18 * s); g.addColorStop(0, '#fff3c0'); g.addColorStop(0.5, GOLD); g.addColorStop(1, '#9a6a10'); x.fillStyle = g; x.beginPath(); x.arc(mx, top - 6 * s, 16 * s, 0, 7); x.fill(); }
    /* hijsen: rustig, met een klein schokje bij elke trek aan het touw */
    const kk = clamp(eInOut(k) + Math.sin(k * Math.PI * 22) * 0.004 * (1 - k) * (k > 0 ? 1 : 0), 0, 1);
    const fy = lerp(foot - fh - 40 * s, top + 12 * s, kk);
    x.strokeStyle = 'rgba(220,220,230,.6)'; x.lineWidth = 2 * s; x.beginPath(); x.moveTo(mx + 10 * s, top); x.lineTo(mx + 10 * s, foot - 50 * s); x.stroke();
    /* gloed achter de vlag als hij boven is */
    if (up > 0) { const cx = mx + fw * 0.5, cy = fy + fh * 0.5, g = x.createRadialGradient(cx, cy, 0, cx, cy, fw * 0.95); g.addColorStop(0, `rgba(255,226,160,${0.35 * up})`); g.addColorStop(1, 'rgba(255,226,160,0)'); x.fillStyle = g; x.fillRect(cx - fw, cy - fw, fw * 2, fw * 2); }
    /* de vlag wappert in stroken; hoe hoger, hoe meer wind */
    const wind = 0.25 + 0.75 * eOut(k), fc = vlFlagCv(fw, fh), n = Math.max(48, Math.round(fw / 3.5)), sw = fc.width / n;
    for (let i = 0; i < n; i++) {
      const q = i / n, ph = q * 7.5 - sec * 4.2, dy = (Math.sin(ph) * 22 + Math.sin(ph * 0.53 + 1) * 10) * s * q * wind, droop = (1 - wind) * q * q * fh * 0.55;
      const sq = 1 - (1 - wind) * q * 0.35, px = mx + 9 * s + i * sw * sq, py = fy + dy + droop, hh = fh * (1 - (1 - wind) * q * 0.25);
      x.drawImage(fc, i * sw, 0, sw + 0.6, fc.height, px, py, sw * sq + 1.2, hh);
      const shade = Math.cos(ph) * 0.2 * wind * (0.3 + q); x.fillStyle = shade > 0 ? `rgba(255,248,225,${shade})` : `rgba(10,15,40,${-shade * 1.3})`; x.fillRect(Math.round(px), py, Math.max(1, Math.round(px + sw * sq) - Math.round(px)), hh);
    }
    /* gouden lichtdeeltjes die opstijgen zodra de vlag boven is */
    if (up > 0) { x.save(); x.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 46; i++) { const q = (sec * (0.05 + rnd(i) * 0.05) + rnd(i + 11)) % 1, px = w * rnd(i + 3) + Math.sin(sec * 0.8 + i) * 30 * s, py = base - q * h * 0.75, r = (1.5 + rnd(i + 5) * 3) * s;
        x.globalAlpha = up * Math.sin(q * Math.PI) * 0.8; const g = x.createRadialGradient(px, py, 0, px, py, r * 4); g.addColorStop(0, '#fff1c4'); g.addColorStop(1, 'rgba(255,200,90,0)'); x.fillStyle = g; x.beginPath(); x.arc(px, py, r * 4, 0, 7); x.fill(); }
      x.restore(); }
    /* titel in goud, met sierlijnen; komt rustig op als de vlag halverwege is */
    const ta = eOut(seg(u, 1 + VL_HIJS * 0.45, 1 + VL_HIJS * 0.8)), tx0 = w * 0.75;
    if (ta > 0) { x.save(); x.globalAlpha = ta; const dy0 = (1 - ta) * 24 * s;
      x.font = `700 ${26 * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${12 * s}px`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#f7d58a'; x.fillText('BAEKER HOFKAPEL SPEELT', tx0, h * 0.17 + dy0);
      const gold = x.createLinearGradient(0, -h * 0.05, 0, h * 0.05); gold.addColorStop(0, '#fff0b8'); gold.addColorStop(0.5, GOLD); gold.addColorStop(1, '#c4861c');
      slab(x, 'LIMBURG', tx0, h * 0.255 + dy0, h * 0.105, gold, { max: w * 0.36, dc: '#5e3d06' });
      slab(x, 'MIEN VADERLAND', tx0, h * 0.355 + dy0, h * 0.062, '#fbf3e6', { max: w * 0.38, dc: '#3a2a10' });
      const lw = w * 0.13 * ta; x.strokeStyle = '#f2b632'; x.lineWidth = 2 * s; x.beginPath(); x.moveTo(tx0 - lw - 30 * s, h * 0.415 + dy0); x.lineTo(tx0 - 30 * s, h * 0.415 + dy0); x.moveTo(tx0 + 30 * s, h * 0.415 + dy0); x.lineTo(tx0 + lw + 30 * s, h * 0.415 + dy0); x.stroke();
      x.fillStyle = GOLD; x.save(); x.translate(tx0, h * 0.415 + dy0); x.rotate(Math.PI / 4); x.fillRect(-7 * s, -7 * s, 14 * s, 14 * s); x.restore();
      x.restore(); }
    /* plaatsnamen zacht onder de skylines */
    const na = eOut(seg(u, 2, 5)) * 0.85; if (na > 0) { x.save(); x.globalAlpha = na; x.font = `600 ${19 * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${7 * s}px`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#c9a85e';
      [[0, 0.1], [1, 0.3], [4, 0.5], [2, 0.71], [3, 0.9]].forEach(([li, cx]) => x.fillText(TX(LOCS[li].k || LOCS[li].d || LOCS[li].n).toUpperCase(), w * cx, base + 44 * s)); x.restore(); }
  };
  /* ===== gsm: de burgemeister belt Elmar op een ouderwetse gsm (klein groen schermpje met grove pixels) ===== */
  let gsmLcd = null;
  SC.gsm = (x, w, h, t, st, u) => {
    const s = h / 1080, sec = t / 1000, who = TX(st.gsmWie || 'Elmar'), RING = 6.5, opgen = u > RING;
    /* warm kantoorlicht met een spot op de telefoon */
    { const g = x.createRadialGradient(w / 2, h * 0.52, 0, w / 2, h * 0.52, w * 0.7); g.addColorStop(0, '#3b2a1f'); g.addColorStop(1, '#120c08'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
    rays(x, w / 2, h * 0.5, Math.hypot(w, h), t, 20, 'rgba(255,200,120,.05)', 1);
    /* telefoon komt omhoog, trilt tijdens het overgaan */
    const inK = eBack(seg(u, 0, 0.7)), buzz = !opgen && u > 0.4 && (sec * 2.2) % 1 < 0.62 ? 1 : 0;
    const pw = 330 * s, ph = 900 * s, cx = w / 2 + (buzz ? Math.sin(sec * 90) * 6 * s : 0), cy = lerp(h * 1.5, h * 0.53, inK), rot = (buzz ? Math.sin(sec * 70) * 0.025 : 0) - 0.04;
    /* trillingsboogjes en belgolven */
    if (buzz) { x.save(); x.strokeStyle = 'rgba(255,214,140,.7)'; x.lineWidth = 6 * s; x.lineCap = 'round';
      for (const d of [-1, 1]) for (let i = 0; i < 3; i++) { const r = (230 + i * 55) * s + ((sec * 120 * s) % (55 * s)); x.globalAlpha = 0.7 - i * 0.2; x.beginPath(); x.arc(cx, cy - 260 * s, r, d < 0 ? Math.PI * 0.82 : -Math.PI * 0.18, d < 0 ? Math.PI * 1.18 : Math.PI * 0.18); x.stroke(); }
      x.restore(); }
    x.save(); x.translate(cx, cy); x.rotate(rot);
    x.fillStyle = 'rgba(0,0,0,.45)'; rrect(x, -pw / 2 + 24 * s, -ph / 2 + 30 * s, pw, ph, 70 * s); x.fill();
    /* antennestompje */
    x.fillStyle = '#2b3442'; rrect(x, pw * 0.22, -ph / 2 - 70 * s, 44 * s, 110 * s, 18 * s); x.fill();
    /* behuizing */
    { const g = x.createLinearGradient(-pw / 2, 0, pw / 2, 0); g.addColorStop(0, '#3d4a5f'); g.addColorStop(0.45, '#6f819c'); g.addColorStop(1, '#2f3a4b'); x.fillStyle = g; rrect(x, -pw / 2, -ph / 2, pw, ph, 70 * s); x.fill(); }
    x.fillStyle = '#d9dee6'; rrect(x, -pw / 2 + 22 * s, -ph / 2 + 30 * s, pw - 44 * s, ph - 60 * s, 52 * s); x.fill();
    /* luidspreker */
    x.fillStyle = '#5a6478'; for (let i = 0; i < 5; i++) { rrect(x, -60 * s + i * 26 * s, -ph / 2 + 62 * s, 16 * s, 6 * s, 3 * s); x.fill(); }
    x.fillStyle = '#2d3646'; x.font = `700 ${22 * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${6 * s}px`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('BAEKIA', 0, -ph / 2 + 100 * s);
    /* schermpje: geelgroen met grove pixels (eerst klein tekenen, dan zonder gladmaken vergroten) */
    const sw2 = pw - 90 * s, sh2 = 250 * s, sx = -sw2 / 2, sy = -ph / 2 + 130 * s;
    x.fillStyle = '#1f2a1a'; rrect(x, sx - 10 * s, sy - 10 * s, sw2 + 20 * s, sh2 + 20 * s, 16 * s); x.fill();
    if (!gsmLcd) { gsmLcd = document.createElement('canvas'); gsmLcd.width = 84; gsmLcd.height = 48; }
    { const g = gsmLcd.getContext('2d'); g.fillStyle = '#a8c46a'; g.fillRect(0, 0, 84, 48); g.fillStyle = '#1e2b12'; g.textBaseline = 'top'; g.textAlign = 'left';
      g.font = '700 7px "IBM Plex Mono", monospace'; for (let i = 0; i < 4; i++) g.fillRect(2 + i * 2, 6 - i * 1.4, 1, 1 + i * 1.4); g.fillRect(70, 2, 10, 5); g.clearRect(79, 3, 1, 3); g.fillStyle = '#a8c46a'; g.fillRect(71, 3, 3, 3); g.fillStyle = '#1e2b12';
      g.textAlign = 'center'; g.font = '700 8px "IBM Plex Mono", monospace';
      if (!opgen) { g.fillText('Bellen' + '.'.repeat(1 + Math.floor(sec * 2) % 3), 42, 11); g.font = '700 11px "IBM Plex Mono", monospace'; g.fillText(String(who).toUpperCase().slice(0, 10), 42, 23);
        /* belicoontje */ g.fillRect(36, 37, 12, 3); g.fillRect(36, 35, 3, 3); g.fillRect(45, 35, 3, 3); }
      else { const v = Math.floor(u - RING); g.fillText('Verbonden', 42, 11); g.font = '700 11px "IBM Plex Mono", monospace'; g.fillText(String(who).toUpperCase().slice(0, 10), 42, 23); g.font = '700 8px "IBM Plex Mono", monospace'; g.fillText(`${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`, 42, 36); } }
    x.imageSmoothingEnabled = false; x.drawImage(gsmLcd, sx, sy, sw2, sh2); x.imageSmoothingEnabled = true;
    /* schermlicht knippert mee met het overgaan */
    if (buzz) { x.fillStyle = 'rgba(220,255,150,.18)'; x.fillRect(sx, sy, sw2, sh2); }
    { const g = x.createLinearGradient(sx, sy, sx + sw2, sy + sh2); g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(0.4, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(sx, sy, sw2, sh2); }
    /* navigatieknop en toetsen */
    const ky = sy + sh2 + 40 * s;
    x.fillStyle = '#4a5568'; rrect(x, -70 * s, ky, 140 * s, 56 * s, 28 * s); x.fill();
    x.fillStyle = opgen ? '#43a047' : (Math.floor(sec * 4) % 2 ? '#66bb6a' : '#43a047'); rrect(x, -pw / 2 + 40 * s, ky + 8 * s, 70 * s, 40 * s, 14 * s); x.fill();
    x.fillStyle = '#e53935'; rrect(x, pw / 2 - 110 * s, ky + 8 * s, 70 * s, 40 * s, 14 * s); x.fill();
    const K = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'], kw = 70 * s, kh = 44 * s;
    K.forEach((c, i) => { const r = Math.floor(i / 3), cl = i % 3, bx = (cl - 1) * 88 * s, by = ky + 90 * s + r * 62 * s; x.fillStyle = '#eef1f5'; rrect(x, bx - kw / 2, by, kw, kh, 18 * s); x.fill(); x.strokeStyle = '#9aa3b2'; x.lineWidth = 2 * s; x.stroke();
      x.fillStyle = '#2d3646'; x.font = `700 ${26 * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = '0px'; x.fillText(c, bx, by + kh / 2 + 1 * s); });
    x.restore();
    /* tekst links en rechts */
    const ta = eOut(seg(u, 0.5, 1.1));
    if (ta > 0) { x.save(); x.globalAlpha = ta;
      slab(x, opgen ? 'OPGENOMEN!' : 'DE BURGEMEISTER', w * 0.2, h * 0.42, h * 0.062, opgen ? '#7ddc6a' : GOLD, { max: w * 0.32, dc: opgen ? '#1d4a14' : undefined });
      slab(x, opgen ? '' : 'BELT…', w * 0.2, h * 0.52, h * 0.09, CR, { max: w * 0.3, dc: '#5e3d06' });
      slab(x, String(who).toUpperCase(), w * 0.8, h * 0.47, h * 0.11, R, { max: w * 0.32 });
      x.font = `700 ${24 * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${8 * s}px`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#e8c98a'; x.fillText(opgen ? 'HULP IS ONDERWEG' : 'WIE KAN ONS HELPEN?', w * 0.8, h * 0.58);
      x.restore(); }
  };
  /* ===== danswedstrijd: groot telefoonscherm zoals een dansfilmpje, met hartjes en likes ===== */
  SC.dans = (x, w, h, t, st, u) => {
    const s = h / 1080, sec = t / 1000, beat = sec * 2.1, bk = Math.pow(1 - (beat % 1), 3);
    /* feestelijke achtergrond in de kleuren van de zitting, pulseert op de maat */
    { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#2a0f3d'); g.addColorStop(0.5, '#4b1257'); g.addColorStop(1, '#16213e'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
    rays(x, w / 2, h * 0.5, Math.hypot(w, h), t * 3, 24, `rgba(255,120,200,${0.05 + 0.05 * bk})`, 1);
    for (let i = 0; i < 70; i++) { const q = (sec * (0.08 + rnd(i) * 0.08) + rnd(i + 4)) % 1, px = rnd(i + 1) * w, py = q * h * 1.1 - 40 * s; x.save(); x.translate(px, py); x.rotate(sec * 3 + i); x.fillStyle = [R, O, GOLD, G, '#ff5fb0', '#5fd3ff'][i % 6]; x.fillRect(-7 * s, -3 * s, 14 * s, 6 * s); x.restore(); }
    /* telefoon in het midden */
    const inK = eBack(seg(u, 0, 0.8)), ph = h * 0.88, pw = ph * 9 / 19.5, px = w / 2 - pw / 2, py = lerp(h * 1.2, h * 0.06, inK), r = 56 * s;
    x.save(); x.shadowColor = 'rgba(255,80,180,.55)'; x.shadowBlur = (40 + 30 * bk) * s; x.fillStyle = '#0a0a0f'; rrect(x, px - 14 * s, py - 14 * s, pw + 28 * s, ph + 28 * s, r + 12 * s); x.fill(); x.restore();
    x.save(); rrect(x, px, py, pw, ph, r); x.clip();
    /* het 'filmpje': podium met dansende kinderen */
    { const g = x.createLinearGradient(0, py, 0, py + ph); g.addColorStop(0, '#ff6fb5'); g.addColorStop(0.55, '#7a3cff'); g.addColorStop(1, '#1a1033'); x.fillStyle = g; x.fillRect(px, py, pw, ph); }
    for (let i = 0; i < 4; i++) { const a = -Math.PI / 2 + Math.sin(sec * 0.9 + i * 1.6) * 0.45, bx = px + pw * (0.15 + i * 0.23), L = ph; x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.16; x.fillStyle = ['#fff6b0', '#9ff', '#ffb0f0', '#fff'][i]; x.beginPath(); x.moveTo(bx, py + ph * 0.02); x.lineTo(bx + Math.cos(a - 0.12) * L, py + Math.sin(a - 0.12) * -L); x.lineTo(bx + Math.cos(a + 0.12) * L, py + Math.sin(a + 0.12) * -L); x.fill(); x.restore(); }
    const fy = py + ph * 0.8; x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(px, fy, pw, ph * 0.2);
    for (let i = 0; i < 5; i++) {
      const dx = px + pw * (0.12 + i * 0.135), sc = (0.72 + (i % 2) * 0.1) * s * (ph / (950 * s)), ph2 = (beat + i * 0.25) * Math.PI, hop = Math.abs(Math.sin(ph2)) * 16 * sc, by = fy - hop;
      const arm = Math.sin(ph2 * (i % 2 ? 1 : -1)), leg = Math.sin(ph2), col = ['#ffffff', '#ffe27a', '#ffffff', '#9fe8ff', '#ffffff'][i];
      x.strokeStyle = col; x.fillStyle = col; x.lineCap = 'round'; x.lineWidth = 13 * sc;
      const hip = [dx, by - 70 * sc], neck = [dx + arm * 4 * sc, by - 150 * sc];
      x.beginPath(); x.moveTo(hip[0], hip[1]); x.lineTo(neck[0], neck[1]); x.stroke();
      x.beginPath(); x.arc(neck[0], neck[1] - 30 * sc, 22 * sc, 0, 7); x.fill();
      x.beginPath(); x.moveTo(hip[0], hip[1]); x.lineTo(dx - 26 * sc - leg * 14 * sc, by); x.moveTo(hip[0], hip[1]); x.lineTo(dx + 26 * sc - leg * 14 * sc, by); x.stroke();
      x.beginPath(); x.moveTo(neck[0], neck[1] + 8 * sc); x.lineTo(dx - 50 * sc, neck[1] - 40 * sc * arm); x.moveTo(neck[0], neck[1] + 8 * sc); x.lineTo(dx + 50 * sc, neck[1] - 40 * sc * -arm); x.stroke();
    }
    /* knoppen rechts: hartje met aantal, reacties, delen */
    const likes = Math.floor(1111 * eOut(seg(u, 0.6, 9)) + Math.max(0, u - 9) * 37), fmt = (n) => n >= 10000 ? (n / 1000).toFixed(1).replace('.', ',') + 'k' : n.toLocaleString('nl-NL');
    const ix = px + pw - 70 * s; x.textAlign = 'center'; x.textBaseline = 'middle';
    [[ph * 0.42, 'h', fmt(likes)], [ph * 0.54, 'c', fmt(Math.floor(likes / 9))], [ph * 0.66, 's', 'Deel']].forEach(([oy, k, n], i) => {
      const iy = py + oy, pop = k === 'h' ? 1 + 0.18 * bk : 1; x.save(); x.translate(ix, iy); x.scale(pop, pop);
      x.fillStyle = k === 'h' ? '#ff2d55' : '#ffffff';
      if (k === 'h') heart(x, 0, 0, 30 * s); else if (k === 'c') { x.beginPath(); x.ellipse(0, 0, 30 * s, 24 * s, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(-12 * s, 18 * s); x.lineTo(-20 * s, 34 * s); x.lineTo(2 * s, 22 * s); x.fill(); }
      else { x.beginPath(); x.moveTo(-24 * s, 16 * s); x.quadraticCurveTo(-20 * s, -14 * s, 10 * s, -14 * s); x.lineTo(10 * s, -28 * s); x.lineTo(32 * s, -4 * s); x.lineTo(10 * s, 20 * s); x.lineTo(10 * s, 6 * s); x.quadraticCurveTo(-12 * s, 4 * s, -24 * s, 16 * s); x.fill(); }
      x.restore(); x.fillStyle = '#fff'; x.font = `700 ${24 * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = '0px'; x.fillText(n, ix, iy + 52 * s); });
    /* opstijgende hartjes */
    for (let i = 0; i < 16; i++) { const q = (sec * 0.35 + rnd(i + 50)) % 1, hx = ix + Math.sin(q * 9 + i) * 40 * s - q * 60 * s, hy = py + ph * 0.42 - q * ph * 0.38; x.save(); x.globalAlpha = (1 - q) * 0.9; x.fillStyle = ['#ff2d55', '#ff7aa8', '#ffd23f', '#ffffff'][i % 4]; heart(x, hx, hy, (14 + rnd(i) * 12) * s * (0.6 + q)); x.restore(); }
    /* onderschrift en muziek-balk */
    x.textAlign = 'left'; x.fillStyle = '#fff'; x.font = `700 ${30 * s}px "IBM Plex Sans Condensed", sans-serif`; x.fillText('@jeugzittingbaek', px + 30 * s, py + ph * 0.86);
    x.font = `500 ${24 * s}px "IBM Plex Sans Condensed", sans-serif`; x.fillText('Met z\'n allen dansen! #danswedstrijd #allewiel', px + 30 * s, py + ph * 0.9, pw - 140 * s);
    { const tx = TX('♫ Allewiel · Jeugzitting Baek · '), mw = x.measureText(tx).width, off = (sec * 70 * s) % mw; x.save(); x.beginPath(); x.rect(px + 30 * s, py + ph * 0.925, pw - 150 * s, 40 * s); x.clip(); x.fillText(tx + tx + tx, px + 30 * s - off, py + ph * 0.945); x.restore(); }
    { const dx2 = px + pw - 70 * s, dy2 = py + ph * 0.92; x.save(); x.translate(dx2, dy2); x.rotate(sec * 2); x.fillStyle = '#222'; x.beginPath(); x.arc(0, 0, 32 * s, 0, 7); x.fill(); x.fillStyle = GOLD; x.beginPath(); x.arc(0, 0, 12 * s, 0, 7); x.fill(); x.restore(); }
    /* bovenbalk van het scherm */
    x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(px, py, pw, 110 * s); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `700 ${26 * s}px "IBM Plex Sans Condensed", sans-serif`; x.fillText('Volgend   ·   Voor jou', w / 2, py + 70 * s);
    x.restore();
    /* grote titels links en rechts van de telefoon */
    const ta = eOut(seg(u, 0.6, 1.3));
    if (ta > 0) { x.save(); x.globalAlpha = ta;
      slab(x, 'DANS-', w * 0.18 - (1 - ta) * 80 * s, h * 0.4, h * 0.11, GOLD, { max: w * 0.3, r: -0.05 });
      slab(x, 'WEDSTRIJD', w * 0.18 - (1 - ta) * 80 * s, h * 0.53, h * 0.08, '#ffffff', { max: w * 0.3, r: -0.05, dc: '#5a1a6a' });
      slab(x, fmt(likes), w * 0.82 + (1 - ta) * 80 * s, h * 0.42, h * 0.1 * (1 + 0.06 * bk), '#ff4f8b', { max: w * 0.3, dc: '#6a0f2e' });
      x.font = `700 ${30 * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${10 * s}px`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ffd6ea'; x.fillText('LIKES', w * 0.82, h * 0.52);
      x.fillStyle = '#e9d7ff'; x.font = `700 ${24 * s}px "IBM Plex Sans Condensed", sans-serif`; x.fillText('JEUGZITTING BAEK', w * 0.18, h * 0.64);
      x.restore(); }
  };
  SC.applaus = (x, w, h, t, st, u) => {
    const s = h / 1080, sec = t / 1000, word = String(st.aword || '').trim() || 'APPLAUS!';
    rays(x, w / 2, h * 0.45, Math.hypot(w, h), t, 22, 'rgba(192,64,42,.08)', 1);
    x.font = font(h * 0.24); x.letterSpacing = '0px'; const ws = [...word].map((c) => x.measureText(c).width), tw = ws.reduce((a, b) => a + b, 0);
    const sc = Math.min(1, (w * 0.88) / tw); let px = w / 2 - (tw * sc) / 2;
    [...word].forEach((c, i) => {
      const k = eBack(seg(u, 0.1 + i * 0.07, 0.45 + i * 0.07)), j = Math.abs(Math.sin(sec * 5 - i * 0.6)) * h * 0.035 * seg(u, 1, 1.4);
      if (k > 0) slab(x, c, px + (ws[i] * sc) / 2, h * 0.45 - j, h * 0.24 * sc, i % 2 ? O : R, { s: k, r: Math.sin(sec * 3 + i) * 0.04 });
      px += ws[i] * sc;
    });
    if (st.applaus) { const a = eOut(seg(u, 0.9, 1.3)); x.save(); x.globalAlpha = a; slab(x, st.applaus, w / 2, h * 0.7, h * 0.08, G, { max: w * 0.85, depth: 0.05 }); x.restore(); }
    burst(x, w, h, t, st.t0 + 600, 80, 0, h, -1.0, 40); burst(x, w, h, t, st.t0 + 600, 80, w, h, -Math.PI + 1.0, 41);
    if (u > 1.2) rain(x, w, h, t, 45);
  };
  /* ===== act-animaties: na 'Live vanoet…' een eigen show per act ===== */
  /* ===== Leechsjtoet: praalwagens met ledlampjes ===== */
  const LS_PAL = [
    { c: ['#ff5fc0', '#7dff8a', '#ffb03a'], sk0: '#3a0f3a', sk1: '#5a1a5a' },
    { c: ['#5fffc8', '#ffb03a', '#ff7ad9'], sk0: '#0e3a3a', sk1: '#145a50' },
    { c: ['#ff9a2e', '#5fd8ff', '#ffe066'], sk0: '#2a1040', sk1: '#401a5e' },
    { c: ['#ff3a3a', '#ffd23f', '#ffffff'], sk0: '#3a0a0a', sk1: '#5a1414' },
  ];
  /* ---- de vier praalwagens (zelf nagetekend): olifant, draak met vogel, vleugelwagen, piratenschip; tekenen in eigen eenheden, de wagen is 560 breed, 0 = dek ---- */
  const lsLeds = (x, pts, r, cols, sec, ph = 0) => { const o = x.globalCompositeOperation; x.globalCompositeOperation = 'lighter'; const n0 = Math.floor(sec * 8); pts.forEach(([a, b], k) => led(x, a, b, r, cols[Math.floor((k + n0) / 2) % cols.length], 0.7 + 0.3 * Math.sin(sec * 5 + k + ph))); x.globalCompositeOperation = o; };
  const lsBez = (p0, p1, p2, p3, n) => { const o = []; for (let i = 0; i <= n; i++) { const q = i / n, m = 1 - q; o.push([m * m * m * p0[0] + 3 * m * m * q * p1[0] + 3 * m * q * q * p2[0] + q * q * q * p3[0], m * m * m * p0[1] + 3 * m * m * q * p1[1] + 3 * m * q * q * p2[1] + q * q * q * p3[1]]); } return o; };
  const lsGrad = (x, x0, y0, x1, y1, a, b) => { const g = x.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
  /* kleur mengen en een vlak 'gespoten' vullen: licht in het midden, donker naar de randen, zoals de geairbrushte praalwagens */
  const lsMix = (a, b, t) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  function lsShade(x, pts, base, dark = '#3a0d40', lx = 0.4, ly = 0.3) {
    let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [px, py] of pts) { a = Math.min(a, px); b = Math.min(b, py); c = Math.max(c, px); d = Math.max(d, py); }
    const w = c - a, h = d - b, g = x.createRadialGradient(a + w * lx, b + h * ly, 0, a + w * 0.5, b + h * 0.5, Math.max(w, h) * 0.72);
    g.addColorStop(0, lsMix(base, '#ffffff', 0.38)); g.addColorStop(0.45, base); g.addColorStop(0.85, lsMix(base, dark, 0.45)); g.addColorStop(1, lsMix(base, dark, 0.7)); return g;
  }
  /* vloeiende lijn door punten (Catmull-Rom), en een punt op die lijn */
  function lsPath(x, pts, closed = true) {
    const n = pts.length, P = (k) => pts[closed ? (k + n) % n : clamp(k, 0, n - 1)];
    x.beginPath(); x.moveTo(pts[0][0], pts[0][1]);
    for (let k = 0; k < (closed ? n : n - 1); k++) { const p0 = P(k - 1), p1 = P(k), p2 = P(k + 1), p3 = P(k + 2);
      x.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]); }
    if (closed) x.closePath();
  }
  function lsCR(pts, q) { const n = pts.length - 1, f = clamp(q, 0, 1) * n, k = Math.min(n - 1, Math.floor(f)), t = f - k, a = pts[k], b = pts[k + 1]; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; }
  /* de stoet: welke tekeningen op welke aanhanger staan (at = plek op de aanhanger, 0 = achter, 1 = voor) */
  const LS_STOET = [{ fw: 1040, pal: 0, draw: [[1, 0.24], [0, 0.73]] }, { fw: 560, pal: 2, draw: [[2, 0.5]] }, { fw: 660, pal: 3, draw: [[3, 0.49]] }];
  const E2 = (cx, cy, rx, ry, c) => { lsX.beginPath(); lsX.ellipse(cx, cy, rx, ry, 0, 0, 7); lsX.fillStyle = c; lsX.fill(); };
  let lsX = null;
  const LS_WAGEN = [
    /* roze olifant, punt voor punt overgenomen van de foto (fotocoördinaten, gespiegeld zodat hij naar rechts kijkt) */
    (x, sec, ref) => {
      x.save(); x.scale(-0.61, 0.61); x.translate(-650, -1066);
      const P = (pts, f, st, lw = 2.5) => { lsPath(x, pts); if (f) { x.fillStyle = typeof f === 'string' && f[0] === '#' && f.length === 7 ? lsShade(x, pts, f) : f; x.fill(); } if (st) { x.strokeStyle = st; x.lineWidth = lw; x.stroke(); } };
      const LG = (x0, y0, x1, y1, a, b) => lsGrad(x, x0, y0, x1, y1, a, b), OL = 'rgba(60,10,50,.45)';
      /* verre slagtand: vast aan de kop, naast de slurf naar voren-omlaag */
      P([[640, 790], [596, 860], [540, 940], [480, 1004], [440, 1036], [452, 1052], [500, 1030], [574, 966], [636, 890], [672, 820]], LG(640, 800, 440, 1050, '#d8e46a', '#e8a840'), OL);
      /* verre voorpoot */
      P([[505, 975], [640, 975], [645, 1030], [640, 1066], [500, 1066], [498, 1030]], '#c84090', OL); P([[505, 972], [645, 972], [648, 1028], [502, 1030]], '#48ba54', OL);
      for (const [nx, ny] of [[520, 1052], [560, 1056], [600, 1054]]) { x.fillStyle = '#f2c25e'; x.beginPath(); x.ellipse(nx, ny, 17, 11, 0, 0, 7); x.fill(); }
      /* achterpoot */
      P([[990, 900], [1095, 890], [1100, 1062], [995, 1062]], '#d8409a', OL); P([[988, 925], [1098, 918], [1100, 982], [990, 990]], '#48ba54', OL);
      for (const [nx, ny] of [[1010, 1050], [1060, 1052]]) { x.fillStyle = '#f2c25e'; x.beginPath(); x.ellipse(nx, ny, 18, 12, 0, 0, 7); x.fill(); }
      /* lijf */
      P([[760, 425], [900, 412], [1030, 435], [1092, 510], [1106, 680], [1098, 820], [1062, 892], [990, 908], [930, 900], [860, 885], [770, 862], [706, 770], [700, 560]], '#e0449a', OL);
      /* plooien in de huid */
      x.strokeStyle = 'rgba(90,20,90,.55)'; x.lineWidth = 6; x.lineCap = 'round'; for (const p of [[[740, 640], [790, 680], [800, 760]], [[760, 560], [800, 600]], [[720, 700], [760, 760], [770, 840]]]) { lsPath(x, p, false); x.stroke(); }
      /* voorpoot (dichtbij) */
      P([[800, 880], [870, 862], [930, 885], [940, 960], [935, 1062], [815, 1062], [805, 960]], '#e85aa8', OL);
      P([[792, 958], [942, 952], [946, 1015], [798, 1022]], '#4cc85a', OL);
      x.fillStyle = '#e8304a'; for (let k = 0; k < 8; k++) { x.beginPath(); x.arc(806 + k * 18, 962 + k * 0.6, 4, 0, 7); x.fill(); }
      for (const [nx, ny] of [[835, 1050], [878, 1054], [918, 1050]]) { x.fillStyle = '#f2c25e'; x.beginPath(); x.ellipse(nx, ny, 20, 13, 0, 0, 7); x.fill(); x.strokeStyle = OL; x.lineWidth = 3; x.stroke(); }
      /* kist op de rug: groen deksel en oranje rol */
      P([[790, 440], [1060, 470], [1065, 560], [810, 530]], '#ec7428', OL);
      P([[760, 385], [900, 395], [1060, 425], [1062, 478], [900, 452], [780, 440]], '#5cd66a', OL);
      x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 3; for (let k = 0; k < 5; k++) { x.beginPath(); x.moveTo(820 + k * 50, 398 + k * 6); x.lineTo(830 + k * 50, 446 + k * 5); x.stroke(); }
      for (let k = 0; k < 9; k++) { x.fillStyle = ['#f2efe6', '#d8e8f0', '#ffd86a', '#ff9a3a'][k % 4]; x.beginPath(); x.ellipse(780 + k * 30, 382 + k * 4 + Math.sin(k * 2) * 6, 22, 12, 0.3 * k, 0, 7); x.fill(); }
      /* dekkleed: blauw, oranje band met blauwe schijven, blauw, en een franje van gouden flappen */
      P([[825, 545], [950, 535], [1065, 575], [1085, 760], [870, 765], [850, 690]], '#4466a0', OL);
      x.strokeStyle = 'rgba(200,220,255,.35)'; x.lineWidth = 3; for (let k = 0; k < 12; k++) { x.beginPath(); x.moveTo(840 + k * 20, 548 + k * 2); x.lineTo(845 + k * 20, 600 + k * 2); x.stroke(); }
      P([[845, 600], [960, 600], [1070, 615], [1075, 685], [960, 680], [860, 680]], '#ec6a30', OL, 3);
      for (const [cx2, cy2] of [[897, 625], [945, 638], [990, 646], [1035, 652]]) { x.fillStyle = '#2f5a9a'; x.beginPath(); x.ellipse(cx2, cy2, 17, 20, 0, 0, 7); x.fill(); x.strokeStyle = '#ffb070'; x.lineWidth = 3; x.stroke(); x.fillStyle = '#ffd23f'; x.beginPath(); x.arc(cx2, cy2, 4, 0, 7); x.fill(); }
      x.strokeStyle = 'rgba(255,255,255,.28)'; x.lineWidth = 2; x.setLineDash([6, 5]); for (const yy of [604, 676, 700, 744]) { x.beginPath(); x.moveTo(850, yy); x.lineTo(1075, yy + 12); x.stroke(); } x.setLineDash([]);
      for (let k = 0; k < 7; k++) { const fx = 872 + k * 30; P([[fx, 752], [fx + 30, 754], [fx + 26, 800], [fx + 15, 816], [fx + 4, 800]], k % 2 ? '#d8c89a' : '#c0a870', OL, 2); x.fillStyle = '#58b848'; x.fillRect(fx + 10, 752, 10, 24); }
      /* oor */
      P([[698, 440], [722, 398], [760, 380], [800, 392], [822, 430], [826, 480], [806, 530], [770, 556], [724, 548], [700, 510]], '#f290c8', OL);
      x.strokeStyle = 'rgba(140,30,100,.5)'; x.lineWidth = 5; lsPath(x, [[730, 420], [780, 410], [800, 460], [780, 520]], false); x.stroke();
      /* slurf */
      const T = [[592, 840], [560, 900], [500, 925], [440, 905], [395, 870], [362, 815], [340, 745], [312, 670], [292, 625], [262, 594], [218, 588], [194, 610], [203, 642], [232, 660], [243, 705], [254, 785], [274, 865], [314, 935], [372, 980], [440, 1000], [520, 1000], [600, 972], [650, 915]];
      P(T, '#f07ab8', OL);
      x.strokeStyle = 'rgba(120,30,90,.45)'; x.lineWidth = 5; for (let k = 0; k < 9; k++) { const q = k / 9, a = lsCR(T.slice(0, 11), q), b = lsCR(T.slice(12).reverse(), q); x.beginPath(); x.moveTo(a[0] * 0.8 + b[0] * 0.2, a[1] * 0.8 + b[1] * 0.2); x.quadraticCurveTo((a[0] + b[0]) / 2 + 6, (a[1] + b[1]) / 2 + 8, a[0] * 0.2 + b[0] * 0.8, a[1] * 0.2 + b[1] * 0.8); x.stroke(); }
      x.fillStyle = '#e88ab8'; x.beginPath(); x.ellipse(222, 618, 30, 26, -0.5, 0, 7); x.fill(); x.strokeStyle = OL; x.lineWidth = 4; x.stroke();
      x.fillStyle = '#4a1236'; for (const [a, b] of [[212, 620], [234, 610]]) { x.beginPath(); x.ellipse(a, b, 7, 11, -0.5, 0, 7); x.fill(); }
      /* kop */
      P([[600, 380], [680, 400], [722, 470], [726, 600], [712, 740], [672, 850], [620, 905], [560, 918], [500, 900], [462, 840], [444, 740], [452, 600], [500, 450]], '#ec5aa8', OL);
      x.strokeStyle = 'rgba(110,20,80,.45)'; x.lineWidth = 5; for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(612 + k * 6, 700 + k * 40); x.quadraticCurveTo(650 + k * 4, 690 + k * 40, 690 - k * 6, 712 + k * 40); x.stroke(); }
      /* hoofdtooi: blauwe kap met lichte strepen, groene rand, oranje zijstuk met zilveren knoppen, gele medaille bovenop */
      P([[420, 640], [405, 540], [425, 450], [470, 370], [540, 330], [610, 338], [660, 372], [672, 410], [640, 450], [620, 540], [605, 640], [570, 720], [500, 770], [440, 760]], '#3a6ab8', OL);
      x.strokeStyle = 'rgba(220,235,255,.55)'; x.lineWidth = 2.5; for (let k = 0; k < 16; k++) { const a = -2.6 + k * 0.1; x.beginPath(); x.moveTo(540 + Math.cos(a) * 60, 540 + Math.sin(a) * 60); x.lineTo(540 + Math.cos(a) * 190, 540 + Math.sin(a) * 200); x.stroke(); }
      P([[470, 372], [510, 345], [535, 360], [520, 410], [485, 425], [462, 405]], '#f4e070', OL, 3);
      x.lineJoin = 'round'; x.strokeStyle = '#3fc45a'; x.lineWidth = 22; lsPath(x, [[672, 405], [640, 450], [622, 540], [606, 640], [570, 720], [500, 772], [430, 770]], false); x.stroke();
      x.fillStyle = '#8af08a'; for (let k = 0; k < 12; k++) { const p = lsCR([[672, 405], [640, 450], [622, 540], [606, 640], [570, 720], [500, 772], [430, 770]], k / 11); x.beginPath(); x.arc(p[0], p[1], 6, 0, 7); x.fill(); }
      P([[400, 490], [440, 470], [455, 560], [450, 650], [430, 690], [405, 640]], '#f47a30', OL);
      x.fillStyle = '#c8d0dc'; for (const [a, b] of [[420, 510], [418, 560], [420, 610], [428, 655]]) { x.beginPath(); x.arc(a, b, 7, 0, 7); x.fill(); }
      P([[420, 700], [560, 690], [600, 700], [560, 760], [470, 785], [425, 760]], '#1f3f80', OL, 3);
      /* wenkbrauw, oog en ooglid */
      P([[612, 455], [650, 440], [700, 455], [712, 495], [690, 480], [640, 478]], '#c0308a', OL, 3);
      x.fillStyle = '#fff'; x.beginPath(); x.ellipse(665, 520, 34, 40, 0.15, 0, 7); x.fill(); x.strokeStyle = OL; x.lineWidth = 4; x.stroke();
      x.fillStyle = '#f07a1a'; x.beginPath(); x.arc(662, 528, 23, 0, 7); x.fill(); x.fillStyle = '#1a0a0a'; x.beginPath(); x.arc(660, 530, 12, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(654, 522, 5, 0, 7); x.fill();
      P([[630, 500], [665, 478], [700, 495], [700, 512], [665, 500], [632, 515]], '#d8459a', OL, 3);
      /* kralen */
      x.fillStyle = '#f0a020'; for (let k = 0; k < 6; k++) { x.beginPath(); x.arc(712 + Math.sin(k) * 2, 745 + k * 11, 6, 0, 7); x.fill(); }
      /* slagtand dichtbij met gele kap, zwarte en groene band */
      P([[598, 705], [690, 700], [692, 800], [700, 900], [712, 1000], [700, 1045], [665, 1048], [645, 1000], [625, 900], [608, 800]], '#eef27a', OL);
      P([[598, 705], [690, 700], [690, 765], [600, 770]], '#e8ec70', OL, 3); P([[600, 768], [690, 763], [690, 782], [602, 786]], '#1e1e22'); P([[602, 785], [690, 780], [692, 815], [606, 820]], '#48ba54', OL, 3);
      P([[660, 1000], [705, 998], [712, 1040], [690, 1056], [652, 1048]], '#f7c04a', OL, 3);
      if (!ref) { lsLeds(x, lsBez([760, 384], [860, 390], [960, 405], [1060, 424], 12), 18, ['#ffd23f', '#ff5fc0'], sec);
        lsLeds(x, [[672, 405], [640, 450], [622, 540], [606, 640], [570, 720], [500, 772], [430, 770]].map((p, k, a) => p), 15, ['#7dff8a', '#ffffff'], sec, 2);
        lsLeds(x, lsBez([872, 800], [940, 812], [1010, 812], [1082, 800], 8), 14, ['#ffb03a', '#ffffff'], sec, 4);
        lsLeds(x, lsBez([870, 765], [940, 770], [1010, 770], [1085, 760], 9), 13, ['#5fd8ff', '#ffffff'], sec, 1);
        lsLeds(x, lsBez([810, 530], [900, 542], [990, 552], [1065, 560], 8), 13, ['#ffe066', '#ff5fc0'], sec, 6);
        lsLeds(x, T.slice(0, 11), 13, ['#ff7ad9', '#ffffff', '#ffd23f'], sec, 3);
        lsLeds(x, [[698, 440], [722, 398], [760, 380], [800, 392], [822, 430], [826, 480], [806, 530], [770, 556], [724, 548]], 11, ['#ffffff', '#ff9ad8'], sec, 5);
        for (const [lx, ly] of [[1078, 440], [660, 1000]]) glow(x, lx, ly, 60, '#ffd23f', 0.35 + 0.15 * Math.sin(sec * 3)); }
      x.restore();
    },
    /* draakwagen, punt voor punt naar de foto (gespiegeld, rijdt naar rechts): turquoise kop met gele hoorn en roze kam, oranje snuit en perzik gezicht; daarachter de groene vogel met oranje snavel en tandjes, roze vogeltje bovenop, groen hagedisje met roze speer en de rode paddenstoel */
    (x, sec, ref) => {
      const OL = 'rgba(40,20,40,.5)', P = (pts, c, dk, lx, ly) => { lsPath(x, pts); x.fillStyle = /^#[0-9a-f]{6}$/i.test(c) ? lsShade(x, pts, c, dk, lx, ly) : c; x.fill(); x.strokeStyle = OL; x.lineWidth = 2.5; x.stroke(); };
      const E = (cx, cy, rx, ry, c, r = 0) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, r, 0, 7); x.fillStyle = c; x.fill(); };
      const nod = Math.sin(sec * 1.3) * 0.03, blink = (sec % 4) > 3.85 ? 0.15 : 1, look = Math.sin(sec * 0.9) * 4;
      x.save(); x.scale(-0.74, 0.74); x.translate(-1415, -1010);
      /* onderbak: blauw-paarse golven met roze schubben */
      P([[1170, 1010], [1175, 930], [1230, 900], [1330, 920], [1440, 900], [1560, 910], [1660, 890], [1722, 930], [1725, 1010]], '#3a5ab8', '#1a1040', 0.5, 0.3);
      for (let k = 0; k < 11; k++) { const bx = 1190 + k * 50, by = 935 + Math.sin(k * 1.7) * 12; P([[bx - 24, by + 10], [bx, by - 22], [bx + 24, by + 10], [bx, by + 26]], k % 2 ? '#ff6fb0' : '#4ac0d8'); }
      /* groene vogel achteraan: verenlijf, vleugel en klauwen */
      P([[1478, 640], [1512, 560], [1580, 528], [1652, 548], [1700, 600], [1724, 690], [1720, 790], [1690, 870], [1620, 905], [1540, 895], [1488, 830], [1466, 740]], '#38c048', '#0e3a18', 0.35, 0.3);
      x.strokeStyle = 'rgba(10,60,20,.55)'; x.lineWidth = 3; for (let r = 0; r < 6; r++) for (let k = 0; k < 6; k++) { const fx = 1500 + k * 36 + (r % 2) * 18, fy = 700 + r * 32; if (fx > 1700 - r * 4) continue; x.beginPath(); x.arc(fx, fy, 16, 0.2, Math.PI - 0.2); x.stroke(); }
      P([[1640, 700], [1700, 690], [1735, 760], [1730, 850], [1700, 890], [1660, 860], [1640, 790]], '#2a9a8a', '#0a2a30');
      for (let k = 0; k < 4; k++) P([[1585 + k * 16, 800], [1600 + k * 16, 812], [1598 + k * 16, 862], [1588 + k * 16, 870], [1578 + k * 16, 830]], '#f07a2a');
      /* vogelkop: wenkbrauwen, oranje snavel met tandjes, ogen */
      P([[1505, 600], [1540, 570], [1600, 590], [1626, 640], [1612, 700], [1586, 742], [1546, 742], [1514, 700], [1500, 650]], '#f2922e', '#7a2a08', 0.35, 0.25);
      x.strokeStyle = '#8a3a10'; x.lineWidth = 3; x.beginPath(); x.moveTo(1520, 680); x.quadraticCurveTo(1560, 710, 1604, 690); x.stroke();
      P([[1548, 712], [1566, 712], [1566, 742], [1550, 744]], '#fff8ec'); P([[1570, 712], [1588, 710], [1590, 740], [1572, 742]], '#fff8ec');
      for (const [ex, ey, r] of [[1556, 586, 24], [1648, 632, 21]]) { E(ex, ey, r + 4, (r + 4) * blink, '#ff8ac0'); E(ex, ey, r, r * 0.9 * blink, '#ffffff'); if (blink > 0.5) E(ex + look * 0.6, ey + 3, r * 0.45, r * 0.5, '#1a1020'); }
      x.fillStyle = '#2a8a2a'; for (const [a, b] of [[1530, 556], [1630, 604]]) { x.beginPath(); x.ellipse(a + 22, b, 30, 9, 0.25, 0, 7); x.fill(); }
      /* roze vogeltje bovenop */
      P([[1510, 560], [1508, 500], [1520, 460], [1546, 462], [1560, 510], [1556, 560]], '#ff7ac0', '#7a1a50'); P([[1512, 448], [1520, 420], [1540, 416], [1552, 440], [1540, 466], [1518, 466]], '#ffd23a', '#8a5a08');
      P([[1512, 438], [1494, 446], [1512, 452]], '#ff8a1f'); E(1530, 436, 5, 5, '#1a1020');
      /* rode paddenstoel en groen hagedisje met roze speer */
      /* oranje garnaal: gekromd lijf met segmenten, staart omlaag, voelsprieten */
      for (let k = 6; k >= 0; k--) { const q = k / 6, an = lerp(-1.2, 2.3, q), cx = 1460 + Math.cos(an) * 50, cy = 770 + Math.sin(an) * 70; E(cx, cy, 46 - k * 3, 34 - k * 2, lsShade(x, [[cx - 30, cy - 24], [cx + 30, cy + 24]], k % 2 ? '#f08040' : '#e86a30', '#5a1a08'), an); }
      P([[1440, 812], [1418, 850], [1448, 862], [1470, 836]], '#f6a060', '#6a2a08');
      E(1494, 702, 9, 9, '#ffffff'); E(1496, 703, 5, 5, '#1a1020'); x.strokeStyle = '#c84a20';
      for (let k = 0; k < 4; k++) { x.lineWidth = 3; x.beginPath(); x.moveTo(1446 + k * 10, 790 + k * 4); x.lineTo(1430 + k * 10, 816 + k * 4); x.stroke(); }
      /* perzik buik van de draak onder de kop, met plooien */
      P([[1236, 700], [1300, 690], [1380, 700], [1420, 760], [1426, 860], [1400, 940], [1330, 960], [1260, 940], [1226, 860], [1222, 770]], '#f2c8a2', '#8a4a2a', 0.4, 0.3);
      x.strokeStyle = 'rgba(140,80,50,.55)'; x.lineWidth = 3; for (let k = 0; k < 5; k++) { x.beginPath(); x.moveTo(1250, 760 + k * 36); x.quadraticCurveTo(1320, 776 + k * 36, 1400, 760 + k * 36); x.stroke(); }
      /* groen hagedisje met roze vinnen en gele ogen */
      for (let k = 0; k < 5; k++) P([[1264 + k * 22, 770 - k * 4], [1272 + k * 22, 738 - k * 5], [1288 + k * 22, 768 - k * 4]], '#ff7ab8', '#7a1050');
      P([[1256, 800], [1280, 766], [1340, 756], [1382, 786], [1376, 842], [1340, 880], [1286, 884], [1256, 850]], '#7ad04a', '#1a4a14', 0.4, 0.3);
      P([[1276, 850], [1316, 836], [1360, 852], [1340, 880], [1296, 884]], '#ff9ac0', '#8a3a50');
      E(1300, 800, 10, 12, '#ffe23a'); E(1302, 802, 4, 6, '#1a1020'); E(1340, 798, 10, 12, '#ffe23a'); E(1342, 800, 4, 6, '#1a1020');
      P([[1270, 880], [1300, 900], [1296, 940], [1270, 936]], '#7ad04a', '#1a4a14');
      x.save(); x.lineCap = 'round'; x.strokeStyle = '#d84a90'; x.lineWidth = 12; x.beginPath(); x.moveTo(1290, 760); x.lineTo(1478, 1000); x.stroke(); x.strokeStyle = 'rgba(255,200,230,.6)'; x.lineWidth = 3; x.stroke(); x.restore();
      P([[1300, 970], [1380, 940], [1440, 960], [1420, 1000], [1320, 1004]], '#2ac0b0', '#0a3a40');
      /* draak: roze kam, turquoise kop met gele hoorn, perzik gezicht, oranje snuit */
      x.save(); x.translate(1300, 620); x.rotate(nod); x.translate(-1300, -620);
      for (let k = 0; k < 7; k++) { const q = k / 6, bx = lerp(1196, 1404, q), by = lerp(470, 540, q) - Math.sin(q * Math.PI) * 60, a = lerp(-2.2, -0.6, q); P([[bx - 26, by + 18], [bx + Math.cos(a) * 64, by + Math.sin(a) * 64], [bx + 26, by + 10]], k % 2 ? '#ff8ad0' : '#ff5fb0', '#7a1050'); }
      P([[1150, 660], [1196, 652], [1226, 690], [1218, 730], [1180, 738], [1146, 712]], '#ff6fb8', '#6a1048');
      P([[1190, 600], [1184, 520], [1210, 452], [1260, 412], [1322, 410], [1372, 440], [1402, 492], [1412, 562], [1396, 622], [1330, 584], [1260, 576]], '#2ac0a0', '#0a3a40', 0.3, 0.25);
      for (let k = 0; k < 12; k++) E(1220 + rnd(k) * 150, 450 + rnd(k + 5) * 100, 9, 6, 'rgba(255,190,120,.7)', rnd(k + 9) * 3);
      x.strokeStyle = 'rgba(10,80,80,.5)'; x.lineWidth = 2; for (let k = 0; k < 9; k++) { x.beginPath(); x.moveTo(1196 + k * 22, 596 - k); x.quadraticCurveTo(1200 + k * 22, 520, 1240 + k * 16, 440); x.stroke(); }
      P([[1224, 492], [1226, 420], [1238, 382], [1250, 378], [1258, 420], [1264, 492]], '#ffe25a', '#9a6a08', 0.3, 0.3);
      P([[1190, 590], [1260, 574], [1330, 580], [1396, 622], [1392, 682], [1344, 722], [1270, 722], [1220, 692], [1194, 650]], '#f6c49a', '#8a4a2a', 0.4, 0.3);
      x.strokeStyle = '#8a3a2a'; x.lineWidth = 4; x.beginPath(); x.moveTo(1212, 650); x.quadraticCurveTo(1270, 700, 1350, 672); x.stroke();
      x.lineWidth = 2; for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(1240 + k * 30, 600); x.quadraticCurveTo(1250 + k * 30, 620, 1244 + k * 30, 640); x.stroke(); }
      P([[1198, 598], [1150, 582], [1108, 598], [1092, 628], [1130, 648], [1204, 662]], '#f07a3a', '#6a1a08', 0.3, 0.3); E(1112, 618, 6, 4, '#5a1a08');
      E(1356, 518, 26, 30 * blink, '#ffffff'); if (blink > 0.5) { E(1360 + look, 522, 12, 15, '#1a1020'); E(1355 + look, 514, 4, 4, '#ffffff'); }
      x.fillStyle = '#1a8a80'; x.beginPath(); x.ellipse(1356, 500, 30, 16, 0, Math.PI, 0); x.fill();
      x.restore();
      x.restore();
      if (!ref) { x.save(); x.scale(-0.74, 0.74); x.translate(-1415, -1010);
        lsLeds(x, lsBez([1175, 930], [1330, 900], [1560, 900], [1722, 930], 16), 13, ['#b07aff', '#ffffff', '#5fd8ff'], sec);
        lsLeds(x, lsBez([1184, 520], [1220, 400], [1350, 380], [1412, 562], 10), 12, ['#ff7ad9', '#ffe066'], sec, 3);
        lsLeds(x, lsBez([1466, 740], [1490, 520], [1680, 500], [1724, 690], 10), 12, ['#7aff8a', '#ffb03a'], sec, 5);
        lsLeds(x, lsBez([1150, 700], [1200, 760], [1300, 760], [1400, 700], 9), 12, ['#ffe066', '#ffffff'], sec, 2);
        lsLeds(x, lsBez([1236, 700], [1220, 820], [1240, 920], [1300, 960], 7), 12, ['#5fffc8', '#ff7ad9'], sec, 4);
        lsLeds(x, lsBez([1480, 880], [1540, 905], [1640, 910], [1700, 870], 7), 12, ['#ffb03a', '#ffffff'], sec, 1);
        glow(x, 1244, 384, 46, '#fff2a0', 0.5 + 0.2 * Math.sin(sec * 4)); glow(x, 1530, 430, 34, '#ffe066', 0.4);
        x.restore(); }
    },
    /* vleugelwagen, punt voor punt naar de foto: bladertak links, paarse achtervleugel, turquoise 'hand' voorop, grote middenvleugel met bloemblaadjes, medaillon met gouden adelaar en gestreepte toren */
    (x, sec, ref) => {
      x.save(); x.scale(0.7, 0.7); x.translate(-400, -662);
      const fl = Math.sin(sec * 1.4) * 3;
      const cell = (cx, cy, rx, ry, rot, c) => { x.save(); x.translate(cx, cy); x.rotate(rot); const g = x.createRadialGradient(0, 0, 0, 0, 0, Math.max(rx, ry)); g.addColorStop(0, lsMix(c, '#ffffff', 0.45)); g.addColorStop(1, c); x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, rx, ry, 0, 0, 7); x.fill(); x.strokeStyle = '#f4f8ff'; x.lineWidth = 3; x.stroke(); x.restore(); };
      const wing = (pts, cells, inner = '#1a0f26') => { lsPath(x, pts); x.fillStyle = inner; x.fill(); x.save(); lsPath(x, pts); x.clip(); cells(); x.restore();
        lsPath(x, pts); x.lineJoin = 'round'; if (!ref) { x.shadowColor = '#ff7a1a'; x.shadowBlur = 28; } x.strokeStyle = '#ff5a14'; x.lineWidth = 22; x.stroke(); x.shadowBlur = 0; x.strokeStyle = '#ffb02a'; x.lineWidth = 12; x.stroke(); x.strokeStyle = '#ffe866'; x.lineWidth = 4; x.stroke(); };
      /* rode stellingbuizen en de gestreepte toren achteraan */
      x.strokeStyle = '#b8303a'; x.lineWidth = 9; for (const [a, b, c, d] of [[245, 180, 660, 172], [250, 235, 400, 230], [330, 240, 335, 330], [620, 180, 625, 300], [560, 190, 560, 300]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); }
      for (let k = 0; k < 7; k++) { x.fillStyle = k % 2 ? '#141414' : '#f0f0ec'; x.fillRect(530 + k * 16, 92, 16, 110); } x.fillStyle = '#e8e0c8'; x.fillRect(526, 80, 116, 14); x.fillStyle = '#c8a040'; x.beginPath(); x.ellipse(560, 140, 14, 18, 0, 0, 7); x.fill();
      /* bladertak */
      for (const [bx, by, tx, ty] of [[250, 150, 162, 72], [246, 196, 104, 128], [240, 240, 62, 186], [236, 284, 22, 250], [232, 326, 6, 304], [226, 362, 34, 352]]) {
        const len = Math.hypot(tx - bx, ty - by), an = Math.atan2(ty - by, tx - bx) + Math.sin(sec * 1.3 + bx) * 0.03; x.save(); x.translate(bx, by); x.rotate(an);
        const g = x.createLinearGradient(0, -len * 0.18, 0, len * 0.18); g.addColorStop(0, '#d8f88a'); g.addColorStop(0.55, '#8ac84a'); g.addColorStop(1, '#3a7a2a'); x.fillStyle = g;
        x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(len * 0.45, -len * 0.24, len, 0); x.quadraticCurveTo(len * 0.45, len * 0.24, 0, 0); x.fill(); x.strokeStyle = '#1e4a14'; x.lineWidth = 3; x.stroke();
        x.lineWidth = 2; x.beginPath(); x.moveTo(0, 0); x.lineTo(len * 0.96, 0); for (let k = 1; k < 6; k++) { x.moveTo(len * k / 6.5, 0); x.lineTo(len * (k / 6.5 + 0.08), -len * 0.1); x.moveTo(len * k / 6.5, 0); x.lineTo(len * (k / 6.5 + 0.08), len * 0.1); } x.stroke(); x.restore(); }
      /* donkere sokkel links onder */
      x.fillStyle = '#1a1220'; lsPath(x, [[120, 420], [215, 400], [255, 560], [140, 560]]); x.fill(); x.strokeStyle = '#ff7a1a'; x.lineWidth = 8; x.stroke();
      /* blauw dek en donkere onderbak */
      x.fillStyle = '#1a1424'; lsPath(x, [[100, 560], [780, 560], [790, 640], [110, 640]]); x.fill(); x.fillStyle = lsGrad(x, 0, 520, 0, 580, '#5a8ad8', '#2a4a90'); lsPath(x, [[90, 525], [300, 500], [780, 540], [790, 575], [100, 580]]); x.fill();
      /* medaillon met rode ringen, zwart-wit midden en gouden adelaar */
      x.save(); x.translate(690, 390 + fl * 0.3);
      x.fillStyle = '#2a1a40'; x.beginPath(); x.ellipse(0, 0, 88, 176, 0, 0, 7); x.fill(); x.strokeStyle = '#ffb02a'; x.lineWidth = 10; x.stroke(); x.strokeStyle = '#ff5a14'; x.lineWidth = 4; x.beginPath(); x.ellipse(0, 0, 78, 164, 0, 0, 7); x.stroke();
      for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; x.fillStyle = '#d83a3a'; x.beginPath(); x.ellipse(Math.cos(a) * 68, Math.sin(a) * 142, 11, 13, 0, 0, 7); x.fill(); x.strokeStyle = '#ffb02a'; x.lineWidth = 3; x.stroke(); }
      x.fillStyle = '#5ab8d8'; x.beginPath(); x.ellipse(0, 0, 44, 100, 0, 0, 7); x.fill();
      for (let k = 0; k < 5; k++) { x.fillStyle = k % 2 ? '#141414' : '#f0f0ec'; x.fillRect(-25 + k * 10, -95, 10, 190); }
      x.fillStyle = lsGrad(x, -60, 0, 60, 40, '#ffe08a', '#a8781c'); x.beginPath(); x.moveTo(0, -10); x.quadraticCurveTo(-40, 0, -70, 40); x.lineTo(-30, 34); x.lineTo(-16, 70); x.lineTo(16, 70); x.lineTo(30, 34); x.lineTo(70, 40); x.quadraticCurveTo(40, 0, 0, -10); x.fill(); x.beginPath(); x.ellipse(0, -16, 15, 20, 0, 0, 7); x.fill(); x.fillStyle = '#e8a020'; x.beginPath(); x.moveTo(-4, -8); x.lineTo(4, -8); x.lineTo(0, 4); x.fill();
      x.restore();
      /* achtervleugel (paars en rood) */
      wing([[205, 575], [192, 470], [200, 380], [222, 300], [246, 236], [232, 160], [218, 86], [262, 120], [302, 190], [332, 270], [336, 360], [312, 430], [276, 520]], () => {
        for (let k = 0; k < 8; k++) { const q = k / 7, cx = lerp(232, 268, q), cy = lerp(150, 520, q); cell(cx - 14, cy, 16, 34, -0.3, k % 2 ? '#b8306a' : '#7a3a9a'); cell(cx + 24, cy + 18, 12, 28, -0.2, k % 2 ? '#7a3a9a' : '#c84a78'); } });
      /* grote middenvleugel */
      wing([[396, 66], [382, 140], [384, 260], [392, 380], [414, 470], [452, 540], [504, 598], [566, 640], [630, 650], [640, 600], [620, 520], [590, 420], [560, 330], [540, 270], [512, 196], [470, 130], [428, 86]], () => {
        for (let k = 0; k < 11; k++) { const q = k / 10, cx = lerp(412, 560, q * q), cy = lerp(130, 610, q); cell(cx, cy, 13, 42, -0.35 + q * 0.5, k % 3 ? '#5fd0d0' : '#8a4aa8'); cell(cx + 40, cy - 6, 15, 30, 0.2 + q * 0.4, k % 2 ? '#3aa8b8' : '#6a3a90'); if (k > 3) cell(cx - 30, cy + 10, 10, 26, -0.6, '#4ac0c8'); } });
      /* bloemblaadjes op de rand van de middenvleugel */
      [[572, 330], [588, 382], [600, 432], [604, 482], [598, 532], [580, 578]].forEach(([cx, cy], k) => { x.save(); x.translate(cx + 14, cy); x.rotate(0.55 + Math.sin(sec * 1.5 + k) * 0.03);
        x.fillStyle = '#ff6a1a'; x.beginPath(); x.moveTo(-42, 0); x.quadraticCurveTo(0, -30, 42, 0); x.quadraticCurveTo(0, 30, -42, 0); x.fill(); x.fillStyle = '#ffd23a'; x.beginPath(); x.moveTo(-34, 0); x.quadraticCurveTo(0, -22, 34, 0); x.quadraticCurveTo(0, 22, -34, 0); x.fill();
        const g = x.createRadialGradient(0, 0, 2, 0, 0, 26); g.addColorStop(0, '#b8a0ff'); g.addColorStop(1, '#3a2a7a'); x.fillStyle = g; x.beginPath(); x.moveTo(-26, 0); x.quadraticCurveTo(0, -15, 26, 0); x.quadraticCurveTo(0, 15, -26, 0); x.fill(); x.restore(); });
      /* turquoise 'hand' voorop */
      wing([[312, 372], [296, 440], [300, 520], [326, 588], [380, 632], [460, 652], [560, 655], [596, 632], [540, 602], [480, 560], [440, 520], [410, 470], [380, 420], [350, 392]], () => {
        for (let k = 0; k < 14; k++) { const r = Math.floor(k / 5), c = k % 5, cx = 330 + c * 46 + r * 18, cy = 470 + r * 52 - c * 6; cell(cx, cy, 18, 24, 0.3, k % 3 ? '#4ac0c8' : '#7ae0e0'); } });
      /* kleine vleugel helemaal rechts */
      wing([[742, 540], [736, 440], [748, 360], [770, 300], [786, 360], [788, 460], [776, 540]], () => { for (let k = 0; k < 5; k++) cell(762, 330 + k * 44, 10, 18, 0, '#d84a3a'); });
      x.restore();
      if (!ref) { x.save(); x.scale(0.7, 0.7); x.translate(-400, -662);
        lsLeds(x, [[396, 66], [382, 140], [384, 260], [392, 380], [414, 470], [452, 540], [504, 598], [566, 640]].flatMap((p, k, a) => k < a.length - 1 ? [p, [(p[0] + a[k + 1][0]) / 2, (p[1] + a[k + 1][1]) / 2]] : [p]), 16, ['#ff9a2e', '#ffe066'], sec);
        lsLeds(x, Array.from({ length: 16 }, (_, k) => [690 + Math.cos(k / 16 * Math.PI * 2) * 94, 390 + Math.sin(k / 16 * Math.PI * 2) * 184]), 14, ['#5fd8ff', '#ffffff', '#ff9a2e'], sec, 2);
        lsLeds(x, [[205, 575], [192, 470], [200, 380], [222, 300], [246, 236], [232, 160], [218, 86], [262, 120], [302, 190], [332, 270]], 13, ['#ff5fc0', '#ffe066'], sec, 4);
        lsLeds(x, [[312, 372], [296, 440], [300, 520], [326, 588], [380, 632], [460, 652], [560, 655]], 13, ['#5fffe8', '#ffffff'], sec, 6);
        lsLeds(x, [[530, 92], [562, 92], [594, 92], [626, 92], [642, 140], [642, 200]], 11, ['#ffffff', '#ffd23f'], sec, 1);
        for (const [a, b] of [[160, 72], [104, 128], [62, 186], [22, 250], [6, 304], [34, 352]]) led(x, a, b, 12, '#b8ff6a', 0.6 + 0.4 * Math.sin(sec * 4 + a));
        glow(x, 690, 410, 120, '#ffd23f', 0.3 + 0.1 * Math.sin(sec * 2));
        x.restore(); }
    },
    /* piratenschip, punt voor punt naar de foto: houten zijwand met ballonnen, mast met rode vlag en touwen, rode bakstenen toren met houten balkon en spitsboograam, opgaande boeg met galerij, lantaarn en groene patrijspoort; de romp (op de foto achter de mensen) is erbij getekend */
    (x, sec, ref) => {
      const OL = 'rgba(30,12,6,.55)', P = (pts, c, dk, lx, ly, st) => { if (st) { x.beginPath(); pts.forEach(([u, v], k) => k ? x.lineTo(u, v) : x.moveTo(u, v)); x.closePath(); } else lsPath(x, pts); x.fillStyle = /^#[0-9a-f]{6}$/i.test(c) ? lsShade(x, pts, c, dk, lx, ly) : c; x.fill(); x.strokeStyle = OL; x.lineWidth = 3; x.stroke(); };
      const R = (a, b, c, d, col) => { x.fillStyle = col; x.fillRect(a, b, c - a, d - b); x.strokeStyle = OL; x.lineWidth = 3; x.strokeRect(a, b, c - a, d - b); };
      lsX = x; const roll = Math.sin(sec * 1.1) * 0.012;
      x.save(); x.scale(0.4, 0.4); x.translate(-1100, -900); x.translate(1100, 800); x.rotate(roll); x.translate(-1100, -800);
      /* touwen van de mast */
      x.strokeStyle = '#3a2a1a'; x.lineWidth = 3; for (const [a, b] of [[330, 545], [520, 545], [1150, 372], [1300, 300]]) { x.beginPath(); x.moveTo(905, 110); x.lineTo(a, b); x.stroke(); }
      /* mast met ra en rode vlag */
      x.fillStyle = lsGrad(x, 893, 0, 917, 0, '#c89a60', '#6a4420'); x.fillRect(893, 90, 24, 620); x.strokeStyle = OL; x.strokeRect(893, 90, 24, 620);
      R(830, 300, 980, 312, '#7a5028'); E2(905, 86, 14, 10, '#7a5028');
      const wv = (k) => Math.sin(sec * 3 + k) * 10;
      P([[893, 100], [820 - wv(0), 112], [750 - wv(1), 104 + wv(2) * 0.3], [770 - wv(1.5), 150], [750 - wv(2), 196], [820 - wv(2.5), 188], [893, 200]], '#d8202a', '#5a0808');
      /* houten zijwand links met plankjes en reling */
      P([[300, 545], [1160, 540], [1160, 705], [300, 705]], '#8a5530', '#3a1a08', 0.4, 0.2, 1);
      x.strokeStyle = 'rgba(40,20,8,.5)'; x.lineWidth = 2.5; for (let y = 570; y < 705; y += 26) { x.beginPath(); x.moveTo(302, y); x.lineTo(1158, y); x.stroke(); }
      for (let k = 0; k < 18; k++) { const px = 310 + k * 49; R(px, 500, px + 10, 545, '#9a6a3a'); } R(296, 494, 1164, 506, '#b07a42');
      /* wit trapje uiterst links */
      for (let k = 0; k < 4; k++) R(260 + k * 14, 560 - k * 22, 300, 568 - k * 22, '#e8e4dc');
      /* klein platform naast de toren */
      R(1040, 438, 1160, 456, '#a07040'); R(1050, 456, 1062, 540, '#7a5028');
      /* rode houten toren met spitsboograam */
      P([[1150, 372], [1440, 372], [1440, 705], [1150, 705]], '#b0383c', '#4a0a10', 0.4, 0.25, 1);
      x.strokeStyle = 'rgba(60,8,10,.45)'; x.lineWidth = 2.5; for (let y = 396; y < 705; y += 22) { x.beginPath(); x.moveTo(1152, y); x.lineTo(1438, y); x.stroke(); } x.lineWidth = 6; x.beginPath(); x.moveTo(1150, 380); x.lineTo(1150, 705); x.moveTo(1440, 380); x.lineTo(1440, 705); x.stroke();
      P([[1286, 660], [1286, 570], [1300, 534], [1330, 512], [1360, 534], [1374, 570], [1374, 660]], '#c8bca8', '#5a5040');
      P([[1300, 660], [1300, 576], [1312, 548], [1330, 534], [1348, 548], [1360, 576], [1360, 660]], '#2a2a40', '#0a0a18'); x.strokeStyle = '#c8bca8'; x.lineWidth = 4; x.beginPath(); x.moveTo(1330, 536); x.lineTo(1330, 660); x.moveTo(1300, 600); x.lineTo(1360, 600); x.stroke();
      /* houten balkon bovenop */
      R(1150, 360, 1444, 376, '#9a6a3a'); for (let k = 0; k < 17; k++) R(1158 + k * 17, 306, 1166 + k * 17, 360, '#c89a60'); R(1150, 298, 1444, 310, '#b07a42'); R(1150, 328, 1444, 336, '#b07a42');
      /* opgaande boeg met galerij, lantaarn en patrijspoort */
      P([[1440, 705], [1440, 556], [1620, 546], [1700, 506], [1800, 482], [1872, 466], [1880, 600], [1860, 705]], '#8a1c28', '#2a0408', 0.45, 0.25, 1);
      x.strokeStyle = 'rgba(30,4,8,.5)'; x.lineWidth = 2.5; for (let k = 1; k < 6; k++) { x.beginPath(); x.moveTo(1442, 556 + k * 25); x.quadraticCurveTo(1700, 540 + k * 26, 1876, 470 + k * 40); x.stroke(); }
      R(1440, 540, 1630, 550, '#c89a60'); for (let k = 0; k < 10; k++) R(1446 + k * 19, 506, 1452 + k * 19, 540, '#c89a60'); R(1440, 500, 1630, 508, '#b07a42');
      x.save(); x.strokeStyle = '#c8a050'; x.lineWidth = 8; x.beginPath(); x.moveTo(1620, 540); x.lineTo(1700, 500); x.lineTo(1874, 462); x.stroke(); x.restore();
      E2(1712, 620, 30, 30, '#c8a040'); E2(1712, 620, 22, 22, lsShade(x, [[1690, 598], [1734, 642]], '#3ab04a', '#0a3a10'));
      R(1758, 410, 1768, 476, '#5a3a1a'); const gl = 0.75 + Math.sin(sec * 7) * 0.12 + Math.sin(sec * 13) * 0.08;
      x.save(); x.globalCompositeOperation = 'lighter'; const g = x.createRadialGradient(1763, 396, 0, 1763, 396, 60); g.addColorStop(0, `rgba(255,210,110,${gl})`); g.addColorStop(1, 'rgba(255,160,40,0)'); x.fillStyle = g; x.beginPath(); x.arc(1763, 396, 60, 0, 7); x.fill(); x.restore();
      R(1748, 376, 1778, 414, 'rgba(255,220,140,.9)'); P([[1744, 378], [1763, 356], [1782, 378]], '#2a2a2a');
      /* boegspriet */
      x.save(); x.lineCap = 'round'; x.strokeStyle = '#7a5028'; x.lineWidth = 16; x.beginPath(); x.moveTo(1860, 520); x.lineTo(2010, 440); x.stroke(); x.restore();
      /* romp met goudrand, patrijspoorten en kanonnen */
      P([[290, 700], [1880, 690], [1890, 740], [1860, 800], [1800, 850], [1720, 880], [440, 880], [360, 850], [310, 790]], '#5a3018', '#1a0804', 0.45, 0.2, 1);
      x.strokeStyle = 'rgba(20,8,2,.5)'; x.lineWidth = 2.5; for (let y = 740; y < 880; y += 30) { x.beginPath(); x.moveTo(320, y); x.lineTo(1860, y - 8); x.stroke(); }
      R(286, 696, 1884, 710, '#d8a840'); R(340, 836, 1800, 846, '#d8a840');
      for (let k = 0; k < 10; k++) { const px = 440 + k * 140; E2(px, 776, 20, 20, '#d8a840'); E2(px, 776, 14, 14, '#141010'); x.fillStyle = '#2a2a2a'; x.fillRect(px + 8, 770, 22, 12); }
      /* ballonnen in rood, zwart en goud (zwaaien een beetje) */
      [[332, 612, 0], [300, 656, 2], [372, 556, 2], [422, 560, 1], [640, 636, 0], [690, 640, 0], [870, 600, 2], [984, 600, 0], [1024, 616, 1], [1236, 660, 0], [1250, 700, 1], [1352, 640, 2], [1392, 600, 0]].forEach(([bx, by, c], k) => {
        const sw = Math.sin(sec * 1.6 + k * 1.3) * 5, col = ['#e02a2a', '#1a1a1e', '#e0b030'][c];
        x.strokeStyle = 'rgba(40,30,20,.6)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(bx + sw, by + 30); x.quadraticCurveTo(bx, by + 60, bx - 4, by + 90); x.stroke();
        E2(bx + sw, by, 26, 31, lsShade(x, [[bx - 26, by - 31], [bx + 26, by + 31]], col, '#000000', 0.3, 0.25)); E2(bx + sw - 9, by - 12, 6, 9, 'rgba(255,255,255,.45)'); });
      x.restore();
      if (!ref) { x.save(); x.scale(0.4, 0.4); x.translate(-1100, -900);
        lsLeds(x, Array.from({ length: 22 }, (_, k) => [300 + k * 72, 702]), 18, ['#ffd23a', '#ff3a2a', '#ffffff'], sec);
        lsLeds(x, Array.from({ length: 10 }, (_, k) => [1158 + k * 31, 300]), 16, ['#ffd23a', '#ff9a2e'], sec, 3);
        for (const [a, b] of [[330, 545], [520, 545], [1150, 372], [1300, 300]]) lsLeds(x, Array.from({ length: 9 }, (_, k) => [lerp(905, a, (k + 1) / 10), lerp(110, b, (k + 1) / 10)]), 15, ['#ffd23a', '#ff3a2a', '#5fd8ff', '#ffffff'], sec, a);
        lsLeds(x, [[1440, 500], [1520, 500], [1630, 500], [1700, 496], [1780, 476], [1874, 460], [2010, 440]], 15, ['#ffffff', '#ffd23a'], sec, 2);
        for (let k = 0; k < 10; k++) led(x, 440 + k * 140, 776, 26, '#ffc860', 0.55 + 0.2 * Math.sin(sec * 2 + k));
        glow(x, 1330, 600, 70, '#ffd27a', 0.55); led(x, 905, 92, 26, '#ff3a2a', Math.sin(sec * 6) > 0 ? 1 : 0.3);
        x.restore(); }
    },
  ];
  const LED_SPR = {};
  function led(x, px, py, r, col, a) {
    let c = LED_SPR[col];
    if (!c) { c = LED_SPR[col] = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      rg.addColorStop(0, '#ffffff'); rg.addColorStop(0.12, '#ffffff'); rg.addColorStop(0.22, col); rg.addColorStop(0.5, col + '55'); rg.addColorStop(1, col + '00'); g.fillStyle = rg; g.fillRect(0, 0, 64, 64); }
    const o = x.globalAlpha; x.globalAlpha = o * a; x.drawImage(c, px - r, py - r, r * 2, r * 2); x.globalAlpha = o;
  }
  function heart(x, cx, cy, r) { x.beginPath(); x.moveTo(cx, cy + r * 0.9); x.bezierCurveTo(cx - r * 1.6, cy - r * 0.2, cx - r * 0.6, cy - r * 1.3, cx, cy - r * 0.45); x.bezierCurveTo(cx + r * 0.6, cy - r * 1.3, cx + r * 1.6, cy - r * 0.2, cx, cy + r * 0.9); x.closePath(); x.fill(); }
  /** zachte lichtvlek (optellend licht) */
  function glow(x, px, py, r, col, a = 1) {
    x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha *= a;
    const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); x.restore();
  }
  /** lichtbundels van boven die heen en weer zwaaien */
  function beams(x, w, h, sec, cols, a = 0.22) {
    x.save(); x.globalCompositeOperation = 'lighter';
    cols.forEach((c, i) => {
      const ox = w * (i + 0.5) / cols.length, ang = Math.sin(sec * (0.5 + i * 0.13) + i * 2) * 0.45, len = h * 1.25, spr = 0.16;
      x.save(); x.translate(ox, -20); x.rotate(ang);
      const g = x.createLinearGradient(0, 0, 0, len); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.globalAlpha = a; x.fillStyle = g; x.beginPath(); x.moveTo(-8, 0); x.lineTo(8, 0); x.lineTo(len * spr, len); x.lineTo(-len * spr, len); x.closePath(); x.fill(); x.restore();
    });
    x.restore();
  }
  function vignette(x, w, h, a) { const g = x.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, h * 1.05); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${a})`); x.fillStyle = g; x.fillRect(0, 0, w, h); }
  function bokeh(x, w, h, sec, col, n, s, seed = 0) {
    x.save(); x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) { const j = i + seed, r = (20 + rnd(j) * 50) * s, px = (rnd(j + 1) * w + sec * (8 + rnd(j + 2) * 20) * s) % (w + r * 2) - r, py = rnd(j + 3) * h + Math.sin(sec * 0.6 + j) * 30 * s; x.globalAlpha = 0.06 + 0.06 * Math.sin(sec + j); x.fillStyle = col; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); }
    x.restore();
  }
  function sparkle(x, px, py, r, col, a) { x.save(); x.globalAlpha *= a; x.fillStyle = col; x.beginPath(); x.moveTo(px, py - r); x.quadraticCurveTo(px, py, px + r, py); x.quadraticCurveTo(px, py, px, py + r); x.quadraticCurveTo(px, py, px - r, py); x.quadraticCurveTo(px, py, px, py - r); x.fill(); x.restore(); }
  /** vuurwerk: pijl omhoog, dan een bol (of hart) vonken met staartjes */
  function firework(x, w, h, sec, s, i, cols, shape, light = true) {
    const per = 3.2 + rnd(i) * 1.4, ph = (sec + rnd(i + 9) * per) % per, cyc = Math.floor((sec + rnd(i + 9) * per) / per) + i * 31;
    const bx = w * (0.15 + rnd(cyc) * 0.7), by = h * (0.18 + rnd(cyc + 1) * 0.22), col = cols[cyc % cols.length], up = 0.7;
    x.save(); if (light) x.globalCompositeOperation = 'lighter';
    if (ph < up) { const k = ph / up, py = lerp(h * 1.02, by, eOut(k)); x.fillStyle = '#fff3c4'; x.globalAlpha = 0.9; x.beginPath(); x.arc(bx, py, 4 * s, 0, 7); x.fill(); x.globalAlpha = 0.3; x.fillRect(bx - 1.5 * s, py, 3 * s, 60 * s); }
    else {
      const k = ph - up, n = 54, fade = clamp(1 - k / 2.1, 0, 1); if (fade <= 0) { x.restore(); return; }
      if (k < 0.15) glow(x, bx, by, 220 * s, col, (0.15 - k) * 5);
      x.lineCap = 'round';
      for (let p = 0; p < n; p++) {
        const a = (p / n) * Math.PI * 2; let dx = Math.cos(a), dy = Math.sin(a);
        if (shape === 'heart') { dx = Math.pow(Math.sin(a), 3); dy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16; }
        const sp = 300 * s * (shape === 'heart' ? 1 : 0.8 + rnd(p + cyc) * 0.35), e = 1 - Math.exp(-2.6 * k), g2 = 70 * s * k * k;
        const px = bx + dx * sp * e, py = by + dy * sp * e + g2, e0 = 1 - Math.exp(-2.6 * Math.max(0, k - 0.08)), qx = bx + dx * sp * e0, qy = by + dy * sp * e0 + 70 * s * (k - 0.08) * (k - 0.08);
        x.globalAlpha = fade * (0.6 + 0.4 * Math.sin(sec * 30 + p)); x.strokeStyle = p % 5 ? col : '#ffffff'; x.lineWidth = 4 * s; x.beginPath(); x.moveTo(qx, qy); x.lineTo(px, py); x.stroke();
      }
    }
    x.restore();
  }
  /* titel: letters vallen één voor één, eerst groot in het midden, dan naar boven; daarna glimt er licht overheen */
  let titleCv = null;
  function actTitle(x, w, h, u, sec, txt, col, dc, s, laag) {
    txt = TX(txt);
    if (!titleCv) titleCv = document.createElement('canvas');
    const size = 150 * s, c = titleCv; if (c.width !== w || c.height !== Math.round(size * 2.2)) { c.width = w; c.height = Math.round(size * 2.2); }
    const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
    g.font = font(size); g.textBaseline = 'middle'; g.textAlign = 'left';
    const L = [...txt], ws = L.map((ch) => g.measureText(ch).width), tw = ws.reduce((a, b) => a + b, 0), fs = Math.min(1, (w * 0.86) / tw);
    g.translate(w / 2, c.height / 2); g.scale(fs, fs); let px = -tw / 2;
    L.forEach((ch, i) => {
      const d0 = 0.35 + i * 0.05, k = seg(u, d0, d0 + 0.55), e = eBack(k), cw = ws[i];
      if (k > 0) {
        g.save(); g.translate(px + cw / 2, (1 - e) * -c.height * 1.6); g.rotate((1 - e) * (rnd(i) - 0.5) * 1.6); const sq = k > 0.45 && k < 0.7 ? 1 + Math.sin((k - 0.45) / 0.25 * Math.PI) * 0.12 : 1; g.scale(sq, 1 / sq);
        g.fillStyle = dc; for (let j = 7; j >= 1; j--) g.fillText(ch, -cw / 2 + j * size * 0.008, j * size * 0.012);
        g.fillStyle = col; g.fillText(ch, -cw / 2, 0);
        g.restore();
      }
      px += cw;
    });
    /* glimmend licht over de letters */
    const sh = ((sec * 0.35) % 1.6) - 0.3; if (u > 2.2 && sh < 1.1) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; const sx = lerp(-0.2, 1.2, sh) * w, gr = g.createLinearGradient(sx - 140 * s, 0, sx + 140 * s, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over'; }
    const mv = eOut(seg(u, 1.9, 2.6)), sc = lerp(1.12, laag ? 0.8 : 1, mv), cy = lerp(h * 0.45, h * (laag ? 0.835 : 0.15), mv);
    x.save(); x.translate(w / 2, cy); x.scale(sc, sc);
    x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 30 * s; x.shadowOffsetY = 10 * s;
    x.drawImage(c, -w / 2, -c.height / 2); x.restore();
    /* schokgolf op het moment dat de laatste letter landt */
    const land = 0.35 + L.length * 0.05 + 0.3, kw = seg(u, land, land + 0.9);
    if (kw > 0 && kw < 1) { x.save(); x.globalAlpha = (1 - kw) * 0.8; x.strokeStyle = '#fff'; x.lineWidth = 14 * s * (1 - kw); x.beginPath(); x.ellipse(w / 2, cy, w * 0.55 * eOut(kw), h * 0.3 * eOut(kw), 0, 0, 7); x.stroke(); x.restore(); }
    return land;
  }
  /** lint met 'ACT 4 · MESTREECH' onder de titel */
  function actRibbon(x, w, h, u, txt, col, s, laag) {
    const k = eElastic(seg(u, 2.3, 3.3)); if (k <= 0) return;
    x.save(); x.translate(w / 2, h * (laag ? 0.94 : 0.285)); x.scale(k, k);
    x.font = `700 ${34 * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${7 * s}px`; const tw = x.measureText(txt).width + 60 * s, rh = 56 * s;
    x.fillStyle = shadeHex(col); for (const d of [-1, 1]) { x.beginPath(); x.moveTo(d * (tw / 2 - 10 * s), -rh / 2 + 12 * s); x.lineTo(d * (tw / 2 + 50 * s), -rh / 2 + 12 * s); x.lineTo(d * (tw / 2 + 30 * s), 12 * s); x.lineTo(d * (tw / 2 + 50 * s), rh / 2 + 12 * s); x.lineTo(d * (tw / 2 - 10 * s), rh / 2 + 12 * s); x.closePath(); x.fill(); }
    x.fillStyle = col; x.fillRect(-tw / 2, -rh / 2, tw, rh); x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(-tw / 2, -rh / 2, tw, rh * 0.4);
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 3 * s, 2 * s); x.letterSpacing = '0px';
    x.restore();
  }
  /* ---- de vijf shows ---- */
  const ACTA = [
    /* Valkenburg – Auw wieverbal: balzaal met discobollen, een cancan-rij auw wieve met spiegelende dansvloer */
    (x, w, h, sec, s) => {
      const g0 = x.createRadialGradient(w / 2, h * 0.35, 0, w / 2, h * 0.35, h); g0.addColorStop(0, '#7a2a86'); g0.addColorStop(1, '#16061f'); x.fillStyle = g0; x.fillRect(0, 0, w, h);
      for (const d of [-1, 1]) { const cx0 = d < 0 ? 0 : w; for (let i = 0; i < 9; i++) { const fx = cx0 - d * i * 26 * s, sw = Math.sin(sec * 0.8 + i) * 4 * s; x.fillStyle = i % 2 ? '#8e1426' : '#b51e34'; x.fillRect(Math.min(fx, fx - d * 26 * s) + sw, 0, 27 * s, h); } }
      const fy = h * 0.8;
      const fg = x.createLinearGradient(0, fy, 0, h); fg.addColorStop(0, '#3a1446'); fg.addColorStop(1, '#12051a'); x.fillStyle = fg; x.fillRect(0, fy, w, h - fy);
      x.strokeStyle = 'rgba(255,255,255,.07)'; x.lineWidth = 2 * s; for (let i = -12; i <= 12; i++) { x.beginPath(); x.moveTo(w / 2 + i * 40 * s, fy); x.lineTo(w / 2 + i * 260 * s, h); x.stroke(); }
      beams(x, w, h, sec, ['#ff4fd8', '#4fd8ff', '#ffe14f', '#7dff6a'], 0.16);
      /* discobollen met draaiende spiegeltjes en lichtvlekken */
      for (const [bx, by] of [[w * 0.07, h * 0.36], [w * 0.93, h * 0.36]]) {
        const r = 72 * s; x.strokeStyle = '#999'; x.lineWidth = 3 * s; x.beginPath(); x.moveTo(bx, 0); x.lineTo(bx, by - r); x.stroke();
        x.save(); x.beginPath(); x.arc(bx, by, r, 0, 7); x.fillStyle = '#556'; x.fill(); x.clip();
        for (let la = -7; la <= 7; la++) { const lat = la / 8 * Math.PI / 2, ry = by + Math.sin(lat) * r, rr = Math.cos(lat) * r; const nn = Math.max(4, Math.round(16 * Math.cos(lat)));
          for (let lo = 0; lo < nn; lo++) { const lon = lo / nn * Math.PI * 2 + sec * 0.9, cz = Math.cos(lon); if (cz < 0) continue; const tx = bx + Math.sin(lon) * rr, b2 = 0.35 + 0.65 * rnd(la * 50 + lo + Math.floor(sec * 6 + lo) % 7); x.fillStyle = `rgba(${200 + 55 * b2 | 0},${200 + 55 * b2 | 0},255,${0.5 + 0.5 * b2 * cz})`; x.fillRect(tx - 5 * s * cz, ry - 4 * s, 10 * s * cz - 1, 8 * s - 1); } }
        x.restore(); glow(x, bx - r * 0.3, by - r * 0.3, r * 0.9, 'rgba(255,255,255,.5)');
        for (let i = 0; i < 4; i++) { const ph = (sec * 1.3 + i * 0.37) % 1; sparkle(x, bx + Math.cos(i * 2.1) * r * 0.7, by + Math.sin(i * 1.7) * r * 0.7, 26 * s * Math.sin(ph * Math.PI), '#fff', 1); }
        x.save(); x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 16; i++) { const a = i * 0.39 + sec * 0.5 * (bx < w / 2 ? 1 : -1), d = (200 + rnd(i) * 900) * s, px = bx + Math.cos(a) * d, py = by + Math.abs(Math.sin(a * 1.3)) * d * 0.7; x.globalAlpha = 0.35; x.fillStyle = ['#ff7ae0', '#7ae6ff', '#fff27a', '#ffffff'][i % 4]; x.beginPath(); x.ellipse(px, py, 16 * s, 10 * s, 0, 0, 7); x.fill(); } x.restore();
      }
      /* cancan-rij */
      const cols = ['#e04f8a', '#8e5bc4', '#2fa3a0', '#f08a24', '#d8323f', '#5b8de0', '#e0a92f'], n = 7;
      const lady = (i) => {
        const sc = s * 1.02, px = w / 2 + (i - (n - 1) / 2) * 185 * s, kick = Math.sin(sec * 4.6 + (i % 2) * Math.PI), hop = Math.abs(kick) * 10 * s, col = cols[i];
        x.save(); x.translate(px, fy - hop); x.rotate(Math.sin(sec * 2.3) * 0.04);
        const leg = (side, up) => { const ang = side * 0.08 - up * 1.75 * side * (side > 0 ? 1 : 1); x.save(); x.translate(side * 16 * sc, -120 * sc); x.rotate(up > 0 ? -up * 1.9 * (i % 2 ? 1 : -1) : side * 0.06); x.strokeStyle = '#f2c9a5'; x.lineWidth = 15 * sc; x.lineCap = 'round'; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, 112 * sc); x.stroke(); x.strokeStyle = '#fff'; x.lineWidth = 16 * sc; x.beginPath(); x.moveTo(0, 50 * sc); x.lineTo(0, 92 * sc); x.stroke(); x.fillStyle = '#1a1a1a'; rrect(x, -10 * sc, 104 * sc, 30 * sc, 14 * sc, 6 * sc); x.fill(); x.restore(); void ang; };
        leg(-1, kick < 0 ? -kick : 0); leg(1, kick > 0 ? kick : 0);
        const fl = Math.abs(kick); x.fillStyle = '#fff'; for (let k = -3; k <= 3; k++) { x.beginPath(); x.arc(k * 20 * sc, -118 * sc - fl * 22 * sc, 17 * sc, 0, 7); x.fill(); }
        x.fillStyle = col; x.beginPath(); x.moveTo(-80 * sc, -115 * sc - fl * 40 * sc); x.quadraticCurveTo(-60 * sc, -170 * sc, -26 * sc, -205 * sc); x.lineTo(26 * sc, -205 * sc); x.quadraticCurveTo(60 * sc, -170 * sc, 80 * sc, -115 * sc - fl * 40 * sc); x.quadraticCurveTo(0, -95 * sc - fl * 30 * sc, -80 * sc, -115 * sc - fl * 40 * sc); x.fill();
        x.fillStyle = 'rgba(255,255,255,.25)'; for (let k = -2; k <= 2; k++) { x.beginPath(); x.arc(k * 25 * sc, -140 * sc - fl * 20 * sc, 7 * sc, 0, 7); x.fill(); }
        x.fillStyle = col; rrect(x, -27 * sc, -285 * sc, 54 * sc, 90 * sc, 18 * sc); x.fill();
        x.fillStyle = '#fff'; for (let k = 0; k < 7; k++) { x.beginPath(); x.arc(-18 * sc + k * 6 * sc, -278 * sc + Math.sin(k / 6 * Math.PI) * 12 * sc, 4 * sc, 0, 7); x.fill(); }
        x.strokeStyle = '#f2c9a5'; x.lineWidth = 12 * sc; x.lineCap = 'round'; x.beginPath(); x.moveTo(-25 * sc, -272 * sc); x.lineTo(-100 * sc, -262 * sc); x.moveTo(25 * sc, -272 * sc); x.lineTo(100 * sc, -262 * sc); x.stroke();
        if (i === 0 || i === n - 1) { const d = i === 0 ? -1 : 1, sw = Math.sin(sec * 4.6) * 0.5; x.save(); x.translate(d * 100 * sc, -262 * sc); x.rotate(sw); x.strokeStyle = '#3a2a22'; x.lineWidth = 4 * sc; x.beginPath(); x.arc(0, 14 * sc, 13 * sc, Math.PI, 0); x.stroke(); x.fillStyle = '#3a2a22'; rrect(x, -21 * sc, 14 * sc, 42 * sc, 32 * sc, 7 * sc); x.fill(); x.fillStyle = GOLD; x.fillRect(-4 * sc, 18 * sc, 8 * sc, 6 * sc); x.restore(); }
        x.fillStyle = '#f2c9a5'; x.beginPath(); x.arc(0, -318 * sc, 30 * sc, 0, 7); x.fill();
        x.fillStyle = '#e4e4ea'; for (let k = -2; k <= 2; k++) { x.beginPath(); x.arc(k * 13 * sc, -340 * sc + Math.abs(k) * 6 * sc, 13 * sc, 0, 7); x.fill(); }
        x.fillStyle = '#1a1a1a'; rrect(x, -24 * sc, -326 * sc, 20 * sc, 12 * sc, 5 * sc); x.fill(); rrect(x, 4 * sc, -326 * sc, 20 * sc, 12 * sc, 5 * sc); x.fill(); x.fillRect(-4 * sc, -322 * sc, 8 * sc, 3 * sc);
        x.fillStyle = R; x.beginPath(); x.arc(0, -300 * sc, 7 * sc, 0, Math.PI); x.fill();
        x.fillStyle = col; x.beginPath(); x.ellipse(0, -352 * sc, 55 * sc, 12 * sc, 0, 0, 7); x.fill(); rrect(x, -27 * sc, -390 * sc, 54 * sc, 40 * sc, 12 * sc); x.fill();
        x.fillStyle = '#fff'; x.beginPath(); x.ellipse(24 * sc, -392 * sc, 9 * sc, 30 * sc, 0.5 + Math.sin(sec * 4.6 + i) * 0.2, 0, 7); x.fill();
        x.restore();
      };
      x.save(); x.beginPath(); x.rect(0, fy, w, h - fy); x.clip(); x.translate(0, fy * 2); x.scale(1, -1); x.globalAlpha = 0.18; for (let i = 0; i < n; i++) lady(i); x.restore();
      for (let i = 0; i < n; i++) lady(i);
      for (let i = 0; i < 24; i++) { const ph = (sec * 0.8 + rnd(i)) % 1; sparkle(x, rnd(i + 5) * w, rnd(i + 6) * h * 0.95, 14 * s * Math.sin(ph * Math.PI), i % 3 ? '#fff' : GOLD, 0.9); }
    },
    /* Venlo – Boerebroelof: gouden avondzon, heuvels met molen, bruidspaar dat kust, hartvormig vuurwerk */
    (x, w, h, sec, s) => {
      const g0 = x.createLinearGradient(0, 0, 0, h * 0.7); g0.addColorStop(0, '#ff6f61'); g0.addColorStop(0.55, '#ffa66b'); g0.addColorStop(1, '#ffe2a3'); x.fillStyle = g0; x.fillRect(0, 0, w, h);
      const sx = w / 2, sy = h * 0.6;
      x.save(); x.translate(sx, sy); x.rotate(sec * 0.08); x.globalCompositeOperation = 'lighter'; x.fillStyle = 'rgba(255,255,220,.13)'; for (let i = 0; i < 18; i++) { x.rotate(Math.PI / 9); x.beginPath(); x.moveTo(0, 0); x.lineTo(-60 * s, -h * 1.2); x.lineTo(60 * s, -h * 1.2); x.closePath(); x.fill(); } x.restore();
      glow(x, sx, sy, 420 * s, 'rgba(255,240,180,.9)'); x.fillStyle = '#fff4cf'; x.beginPath(); x.arc(sx, sy, 140 * s, 0, 7); x.fill();
      for (let i = 0; i < 4; i++) { const cx = ((rnd(i) * w + sec * (10 + i * 6) * s) % (w + 400 * s)) - 200 * s, cy = h * (0.12 + rnd(i + 2) * 0.2); x.fillStyle = 'rgba(255,240,230,.7)'; for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(cx + k * 38 * s, cy + Math.sin(k * 2) * 10 * s, (34 + rnd(i * 5 + k) * 20) * s, 0, 7); x.fill(); } }
      const hill = (base, amp, fq, ph, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, h); for (let px = 0; px <= w; px += 20 * s) x.lineTo(px, base + Math.sin(px / w * fq + ph) * amp); x.lineTo(w, h); x.closePath(); x.fill(); };
      hill(h * 0.66, 30 * s, 5, 1, '#b7c97a');
      /* molen */
      const mx = w * 0.2, my = h * 0.6; x.fillStyle = '#6b4a3a'; x.beginPath(); x.moveTo(mx - 34 * s, my + 30 * s); x.lineTo(mx - 20 * s, my - 120 * s); x.lineTo(mx + 20 * s, my - 120 * s); x.lineTo(mx + 34 * s, my + 30 * s); x.fill(); x.beginPath(); x.moveTo(mx - 26 * s, my - 120 * s); x.lineTo(mx, my - 150 * s); x.lineTo(mx + 26 * s, my - 120 * s); x.fill();
      x.save(); x.translate(mx, my - 125 * s); x.rotate(sec * 0.9); for (let k = 0; k < 4; k++) { x.rotate(Math.PI / 2); x.fillStyle = '#4a3328'; x.fillRect(-3 * s, 0, 6 * s, 120 * s); x.fillStyle = 'rgba(255,250,235,.85)'; x.fillRect(4 * s, 20 * s, 22 * s, 96 * s); } x.restore();
      hill(h * 0.72, 26 * s, 7, 3, '#8fb35c');
      /* schuur */
      const bx = w * 0.82, by = h * 0.71; x.fillStyle = '#b8332e'; x.fillRect(bx - 90 * s, by - 110 * s, 180 * s, 110 * s); x.beginPath(); x.moveTo(bx - 105 * s, by - 105 * s); x.lineTo(bx, by - 175 * s); x.lineTo(bx + 105 * s, by - 105 * s); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 6 * s; x.strokeRect(bx - 34 * s, by - 80 * s, 68 * s, 80 * s); x.beginPath(); x.moveTo(bx - 34 * s, by - 80 * s); x.lineTo(bx + 34 * s, by); x.moveTo(bx + 34 * s, by - 80 * s); x.lineTo(bx - 34 * s, by); x.stroke();
      hill(h * 0.86, 18 * s, 4, 0.4, '#6e9a45');
      firework(x, w, h, sec, s, 1, ['#ff2d6a', '#e0245e', '#ff4f8a'], 'heart', false); firework(x, w, h, sec + 1.6, s, 4, ['#d81b60', '#ff3d6e'], 'heart', false);
      /* bloemenboog + bruidspaar dat elke paar seconden kust */
      const cx = w / 2, gy = h * 0.86, R0 = 240 * s;
      for (let i = 0; i <= 30; i++) { const a = Math.PI + (i / 30) * Math.PI, ax = cx + Math.cos(a) * R0, ay = gy + Math.sin(a) * R0 * 1.3; x.fillStyle = G; x.beginPath(); x.ellipse(ax + 8 * s, ay + 6 * s, 20 * s, 10 * s, a, 0, 7); x.fill(); x.fillStyle = ['#ff5c8a', '#fff', GOLD, '#ff8fb1', R][i % 5]; for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(ax + Math.cos(k * 1.26) * 9 * s, ay + Math.sin(k * 1.26) * 9 * s, 9 * s, 0, 7); x.fill(); } x.fillStyle = GOLD; x.beginPath(); x.arc(ax, ay, 6 * s, 0, 7); x.fill(); }
      const kp = (sec % 5) / 5, kiss = kp > 0.55 && kp < 0.8 ? Math.sin((kp - 0.55) / 0.25 * Math.PI) : 0, sc = s * 1.25;
      x.save(); x.translate(cx - 55 * s + kiss * 22 * s, gy); x.rotate(kiss * 0.12); // bruid
      x.fillStyle = '#fff'; x.beginPath(); x.moveTo(-70 * sc, 0); x.quadraticCurveTo(-40 * sc, -90 * sc, -18 * sc, -150 * sc); x.lineTo(18 * sc, -150 * sc); x.quadraticCurveTo(40 * sc, -90 * sc, 70 * sc, 0); x.closePath(); x.fill(); x.strokeStyle = 'rgba(200,170,190,.6)'; x.lineWidth = 3 * s; for (let k = -2; k <= 2; k++) { x.beginPath(); x.moveTo(k * 8 * sc, -140 * sc); x.quadraticCurveTo(k * 22 * sc, -60 * sc, k * 30 * sc, 0); x.stroke(); }
      x.globalAlpha = 0.55; x.beginPath(); x.moveTo(-6 * sc, -200 * sc); x.quadraticCurveTo(-70 * sc + Math.sin(sec * 2.5) * 12 * sc, -110 * sc, -60 * sc + Math.sin(sec * 2.5) * 20 * sc, -20 * sc); x.lineTo(-20 * sc, -150 * sc); x.closePath(); x.fillStyle = '#fff'; x.fill(); x.globalAlpha = 1;
      x.fillStyle = '#f2c9a5'; x.beginPath(); x.arc(0, -178 * sc, 26 * sc, 0, 7); x.fill(); x.fillStyle = '#c98a3a'; x.beginPath(); x.arc(0, -188 * sc, 27 * sc, Math.PI * 0.95, Math.PI * 2.05); x.fill(); x.beginPath(); x.arc(-22 * sc, -172 * sc, 12 * sc, 0, 7); x.fill();
      x.fillStyle = '#fff'; for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(-16 * sc + k * 8 * sc, -210 * sc, 5 * sc, 0, 7); x.fill(); }
      for (let k = 0; k < 6; k++) { x.fillStyle = ['#ff5c8a', '#fff', GOLD][k % 3]; x.beginPath(); x.arc(32 * sc + Math.cos(k) * 12 * sc, -100 * sc + Math.sin(k) * 12 * sc, 9 * sc, 0, 7); x.fill(); }
      x.restore();
      x.save(); x.translate(cx + 55 * s - kiss * 22 * s, gy); x.rotate(-kiss * 0.12); // boer
      x.strokeStyle = '#2b3446'; x.lineWidth = 22 * sc; x.beginPath(); x.moveTo(-12 * sc, -70 * sc); x.lineTo(-14 * sc, 0); x.moveTo(12 * sc, -70 * sc); x.lineTo(14 * sc, 0); x.stroke();
      x.fillStyle = '#2b3446'; rrect(x, -32 * sc, -155 * sc, 64 * sc, 95 * sc, 14 * sc); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(-12 * sc, -155 * sc); x.lineTo(12 * sc, -155 * sc); x.lineTo(0, -118 * sc); x.closePath(); x.fill();
      x.fillStyle = R; x.beginPath(); x.moveTo(0, -146 * sc); x.lineTo(-13 * sc, -154 * sc); x.lineTo(-13 * sc, -138 * sc); x.closePath(); x.moveTo(0, -146 * sc); x.lineTo(13 * sc, -154 * sc); x.lineTo(13 * sc, -138 * sc); x.closePath(); x.fill();
      x.fillStyle = '#fff'; x.beginPath(); x.arc(-22 * sc, -132 * sc, 6 * sc, 0, 7); x.fill();
      x.fillStyle = '#f2c9a5'; x.beginPath(); x.arc(0, -182 * sc, 26 * sc, 0, 7); x.fill(); x.fillStyle = '#e8c25a'; x.beginPath(); x.ellipse(0, -202 * sc, 50 * sc, 10 * sc, 0, 0, 7); x.fill(); rrect(x, -25 * sc, -232 * sc, 50 * sc, 32 * sc, 8 * sc); x.fill(); x.fillStyle = R; x.fillRect(-25 * sc, -210 * sc, 50 * sc, 6 * sc);
      x.strokeStyle = '#d9b44a'; x.lineWidth = 3 * s; x.beginPath(); x.moveTo(20 * sc, -176 * sc); x.lineTo(46 * sc, -190 * sc); x.stroke();
      x.restore();
      if (kiss > 0.3) { x.save(); x.fillStyle = '#ff3d6e'; const hk = (kp - 0.6) / 0.2; x.globalAlpha = clamp(1 - hk, 0, 1); heart(x, cx, gy - 260 * s - hk * 80 * s, 30 * s * (0.6 + hk)); x.restore(); }
      /* duiven */
      for (let i = 0; i < 6; i++) { const ph = (sec * 0.18 + i / 6) % 1, d = i % 2 ? 1 : -1, px = cx + d * ph * w * 0.6, py = gy - 250 * s - ph * h * 0.5 + Math.sin(ph * 12 + i) * 20 * s, fl = Math.sin(sec * 14 + i) * 0.8; x.save(); x.translate(px, py); x.scale(d, 1); x.globalAlpha = clamp(Math.sin(ph * Math.PI) * 2, 0, 1); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(0, 0, 18 * s, 8 * s, 0, 0, 7); x.fill(); x.beginPath(); x.arc(16 * s, -4 * s, 6 * s, 0, 7); x.fill(); x.beginPath(); x.moveTo(-4 * s, 0); x.lineTo(-14 * s, -30 * s * fl); x.lineTo(8 * s, -2 * s); x.fill(); x.restore(); }
      /* trekker met een karretje en een groot spandoek 'PAS GETROUWD', blikjes erachter */
      const TS = 1.2, tx = ((sec * 150 * s + w * 0.3) % (w + 840 * s)) - 160 * s, ty = h * 0.985, bob = Math.sin(sec * 12) * 2 * s;
      x.save(); x.translate(tx, ty + bob); x.scale(TS, TS);
      /* blikjes aan touwtjes achter het karretje */
      x.strokeStyle = '#666'; x.lineWidth = 3 * s; for (let k = 0; k < 4; k++) { const cxk = -385 * s - k * 46 * s, cb = Math.abs(Math.sin(sec * 9 + k)) * 14 * s; x.beginPath(); x.moveTo(-335 * s, -30 * s); x.lineTo(cxk, -14 * s - cb); x.stroke(); x.fillStyle = ['#c0c4cc', '#d8323f', '#c0c4cc', GOLD][k]; rrect(x, cxk - 12 * s, -26 * s - cb, 24 * s, 24 * s, 4 * s); x.fill(); }
      /* karretje met dissel */
      x.fillStyle = '#5a3a22'; x.fillRect(-110 * s, -34 * s, 40 * s, 6 * s);
      x.fillStyle = '#8a5a32'; rrect(x, -335 * s, -62 * s, 228 * s, 30 * s, 5 * s); x.fill(); x.fillStyle = '#6e4426'; for (let k = 0; k < 6; k++) x.fillRect(-325 * s + k * 38 * s, -60 * s, 3 * s, 26 * s);
      for (const wx of [-290 * s, -150 * s]) { x.save(); x.translate(wx, -22 * s); x.rotate(sec * 7); x.fillStyle = '#222'; x.beginPath(); x.arc(0, 0, 22 * s, 0, 7); x.fill(); x.fillStyle = '#9a9a9a'; x.beginPath(); x.arc(0, 0, 9 * s, 0, 7); x.fill(); x.restore(); }
      /* spandoek tussen twee stokken, wappert een beetje */
      const bl = -322 * s, br = -120 * s, bt = -205 * s, bh = 78 * s;
      x.fillStyle = '#6e4426'; x.fillRect(bl - 5 * s, bt - 12 * s, 7 * s, -bt - 50 * s); x.fillRect(br - 2 * s, bt - 12 * s, 7 * s, -bt - 50 * s);
      const wv = (u2) => Math.sin(sec * 5 + u2 * 6) * 5 * s * Math.sin(u2 * Math.PI);
      x.beginPath(); for (let k = 0; k <= 20; k++) { const u2 = k / 20; x.lineTo(lerp(bl, br, u2), bt + wv(u2)); } for (let k = 20; k >= 0; k--) { const u2 = k / 20; x.lineTo(lerp(bl, br, u2), bt + bh + wv(u2) * 1.3); } x.closePath();
      x.fillStyle = '#fffaf0'; x.fill(); x.strokeStyle = '#d8323f'; x.lineWidth = 5 * s; x.stroke();
      x.save(); x.clip(); const sh = x.createLinearGradient(bl, 0, br, 0); sh.addColorStop(0, 'rgba(0,0,0,.08)'); sh.addColorStop(0.5, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.1)'); x.fillStyle = sh; x.fillRect(bl, bt - 10 * s, br - bl, bh + 20 * s); x.restore();
      { let F = 40 * s; x.font = `800 ${F}px "IBM Plex Sans Condensed", sans-serif`; const tw = x.measureText('PAS GETROUWD').width, maxw = (br - bl) - 30 * s; if (tw > maxw) { F *= maxw / tw; x.font = `800 ${F}px "IBM Plex Sans Condensed", sans-serif`; }
        x.fillStyle = R; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('PAS GETROUWD', (bl + br) / 2, bt + bh / 2 + wv(0.5) * 1.15); }
      x.fillStyle = '#ff5c8a'; heart(x, bl + 2 * s, bt - 18 * s, 11 * s); heart(x, br + 2 * s, bt - 18 * s, 11 * s);
      /* de trekker zelf */
      x.fillStyle = '#c62b2b'; rrect(x, -90 * s, -112 * s, 125 * s, 72 * s, 10 * s); x.fill(); rrect(x, 20 * s, -84 * s, 95 * s, 46 * s, 8 * s); x.fill(); x.fillStyle = '#cfe3ef'; rrect(x, -78 * s, -158 * s, 72 * s, 52 * s, 6 * s); x.fill(); x.fillStyle = '#c62b2b'; x.fillRect(-86 * s, -166 * s, 86 * s, 10 * s);
      x.fillStyle = '#ff5c8a'; heart(x, 70 * s, -100 * s, 12 * s);
      x.fillStyle = '#333'; x.fillRect(84 * s, -126 * s, 10 * s, 42 * s);
      for (const [wx, wr] of [[-50 * s, 50 * s], [88 * s, 29 * s]]) { x.save(); x.translate(wx, -wr); x.rotate(sec * 6); x.fillStyle = '#222'; x.beginPath(); x.arc(0, 0, wr, 0, 7); x.fill(); x.fillStyle = GOLD; x.beginPath(); x.arc(0, 0, wr * 0.45, 0, 7); x.fill(); x.fillStyle = '#222'; x.fillRect(-wr * 0.45, -2 * s, wr * 0.9, 4 * s); x.restore(); }
      for (let k = 0; k < 5; k++) { const q = (((sec * 1.5 + k / 5) % 1) + 1) % 1; x.globalAlpha = (1 - q) * 0.5; x.fillStyle = '#999'; x.beginPath(); x.arc(89 * s - q * 50 * s, -130 * s - q * 90 * s, (8 + q * 20) * s, 0, 7); x.fill(); } x.globalAlpha = 1;
      x.restore();
      /* rozenblaadjes */
      for (let i = 0; i < 40; i++) { const sp = (40 + rnd(i) * 60) * s, py = ((rnd(i + 1) * h + sec * sp) % (h + 40 * s)) - 20 * s, px = rnd(i + 2) * w + Math.sin(sec * 1.2 + i) * 50 * s, big = i < 6 ? 2.4 : 1; x.save(); x.translate(px, py); x.rotate(sec * 2 + i); x.scale(1, Math.cos(sec * 3 + i)); x.globalAlpha = i < 6 ? 0.5 : 0.85; x.fillStyle = i % 3 ? '#ff8fb1' : '#ffffff'; x.beginPath(); x.ellipse(0, 0, 9 * s * big, 6 * s * big, 0, 0, 7); x.fill(); x.restore(); }
    },
    /* Sittard – Appelsienesjmiete: zonnestralen, appelsienen vliegen op je af, en dan… SPLATS tegen het scherm */
    (x, w, h, sec, s) => {
      const cx = w / 2, cy = h * 0.55;
      x.fillStyle = '#ff9a1f'; x.fillRect(0, 0, w, h);
      x.save(); x.translate(cx, cy); x.rotate(sec * 0.12); x.fillStyle = '#ffb547'; for (let i = 0; i < 16; i++) { x.rotate(Math.PI / 8); x.beginPath(); x.moveTo(0, 0); x.lineTo(-w * 0.11, -w); x.lineTo(w * 0.11, -w); x.closePath(); x.fill(); } x.restore();
      const g1 = x.createRadialGradient(cx, cy, 0, cx, cy, h * 0.9); g1.addColorStop(0, 'rgba(255,245,200,.9)'); g1.addColorStop(0.4, 'rgba(255,220,130,.25)'); g1.addColorStop(1, 'rgba(150,50,0,.45)'); x.fillStyle = g1; x.fillRect(0, 0, w, h);
      const orange = (px, py, r, rot, a = 1) => { x.save(); x.globalAlpha *= a; x.translate(px, py); x.rotate(rot); const gg = x.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.1, 0, 0, r); gg.addColorStop(0, '#ffb24a'); gg.addColorStop(1, '#e06a0c'); x.fillStyle = gg; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.ellipse(-r * 0.38, -r * 0.4, r * 0.22, r * 0.13, -0.7, 0, 7); x.fill(); x.fillStyle = 'rgba(120,40,0,.18)'; for (let k = 0; k < 9; k++) { x.beginPath(); x.arc(Math.cos(k * 2.4) * r * 0.6, Math.sin(k * 1.9) * r * 0.6, r * 0.035, 0, 7); x.fill(); } x.fillStyle = '#3d7d2a'; x.beginPath(); x.ellipse(r * 0.25, -r * 0.98, r * 0.38, r * 0.15, -0.5, 0, 7); x.fill(); x.fillStyle = '#5a3a1a'; x.beginPath(); x.arc(0, -r * 0.95, r * 0.07, 0, 7); x.fill(); x.restore(); };
      const slice = (px, py, r, rot, a) => { x.save(); x.globalAlpha *= a; x.translate(px, py); x.rotate(rot); x.fillStyle = '#f07d14'; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); x.fillStyle = '#fff2d6'; x.beginPath(); x.arc(0, 0, r * 0.9, 0, 7); x.fill(); for (let k = 0; k < 10; k++) { x.fillStyle = '#ffa32b'; x.beginPath(); x.moveTo(Math.cos(k * 0.628 + 0.05) * r * 0.1, Math.sin(k * 0.628 + 0.05) * r * 0.1); x.arc(0, 0, r * 0.82, k * 0.628 + 0.06, (k + 1) * 0.628 - 0.06); x.closePath(); x.fill(); } x.restore(); };
      for (let i = 0; i < 6; i++) slice(rnd(i + 70) * w, ((rnd(i + 71) * h + sec * 30 * s) % (h + 300 * s)) - 150 * s, (90 + rnd(i) * 60) * s, sec * 0.4 * (i % 2 ? 1 : -1) + i, 0.35);
      /* appelsienen-'sterrenstelsel' op je af */
      const os = []; for (let i = 0; i < 34; i++) { const z = 1 - ((sec * 0.28 + rnd(i)) % 1), a = rnd(i + 3) * Math.PI * 2, d = (0.25 + rnd(i + 4) * 0.9) * w * 0.5; os.push([z, cx + Math.cos(a) * d / (z * 3 + 0.25), cy + Math.sin(a) * d * 0.7 / (z * 3 + 0.25), 26 * s / (z * 2.2 + 0.18), i]); }
      os.sort((a, b) => b[0] - a[0]).forEach(([z, px, py, r, i]) => { if (r < 300 * s) orange(px, py, r, sec * (1 + rnd(i)) + i, clamp((1 - z) * 4, 0, 1) * clamp(z * 6, 0, 1)); });
      /* publiek met armen omhoog */
      crowd(x, w, h, sec * 1000, '#7a2e00', 0.85, { arms: true, n: 30, hop: true, hopH: 12 });
      /* de grote: komt aanvliegen en spat op het scherm */
      const per = 6, ph = ((sec - 2.5) % per + per) % per;
      if (sec > 2.5) {
        if (ph < 1.1) { const k = ph / 1.1, r = lerp(30, 900, Math.pow(k, 3.2)) * s; orange(cx + Math.sin(k * 3) * 60 * s, cy - 60 * s + Math.sin(k * Math.PI) * -80 * s, r, k * 5); }
        else if (ph < 4.2) {
          const k = (ph - 1.1) / 3.1, a = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3, pop = eOut(clamp(k * 8, 0, 1));
          x.save(); x.globalAlpha = a * 0.92; x.fillStyle = '#ff8a12';
          x.beginPath(); for (let j = 0; j <= 40; j++) { const an = j / 40 * Math.PI * 2, rr = (340 + Math.sin(an * 7) * 60 + rnd(j) * 90) * s * pop; j ? x.lineTo(cx + Math.cos(an) * rr * 1.3, cy + Math.sin(an) * rr) : x.moveTo(cx + Math.cos(an) * rr * 1.3, cy + Math.sin(an) * rr); } x.closePath(); x.fill();
          for (let j = 0; j < 22; j++) { const an = rnd(j + 30) * Math.PI * 2, d = (420 + rnd(j + 31) * 420) * s * pop; x.beginPath(); x.arc(cx + Math.cos(an) * d * 1.3, cy + Math.sin(an) * d, (14 + rnd(j + 32) * 34) * s, 0, 7); x.fill(); }
          for (let j = 0; j < 12; j++) { const dx = cx + (rnd(j + 50) - 0.5) * 760 * s, len = clamp(k * 1.6 - rnd(j) * 0.3, 0, 1) * (200 + rnd(j + 51) * 380) * s; x.fillRect(dx - 11 * s, cy + 150 * s, 22 * s, len); x.beginPath(); x.arc(dx, cy + 150 * s + len, 15 * s, 0, 7); x.fill(); }
          x.fillStyle = 'rgba(255,255,255,.35)'; for (let j = 0; j < 8; j++) { x.beginPath(); x.ellipse(cx + (rnd(j + 80) - 0.5) * 600 * s, cy + (rnd(j + 81) - 0.5) * 400 * s, 30 * s * pop, 12 * s * pop, -0.6, 0, 7); x.fill(); }
          x.restore();
          if (k < 0.5) { const tk = eElastic(clamp(k * 4, 0, 1)); slab(x, 'SJMIET!', cx, cy, 170 * s, '#fff', { s: tk, r: -0.08, dc: '#b24a00' }); }
          if (k < 0.08) { x.save(); x.globalAlpha = (0.08 - k) * 10; x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.restore(); }
        }
      }
    },
    /* Maastricht – Zaate hermenie: avond in Mestreech, lantaarns, wiebelende fanfare; bij elke 'HIK!' ziet de camera dubbel */
    (x, w, h, sec, s, world) => {
      if (!world) {
        const g0 = x.createLinearGradient(0, 0, 0, h); g0.addColorStop(0, '#0f1a3a'); g0.addColorStop(0.6, '#3a2a55'); g0.addColorStop(1, '#5a3550'); x.fillStyle = g0; x.fillRect(0, 0, w, h);
        for (let i = 0; i < 60; i++) { x.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(sec * (0.6 + rnd(i)) + i)); x.fillStyle = '#fff'; x.fillRect(rnd(i + 1) * w, rnd(i + 2) * h * 0.5, 2.5 * s, 2.5 * s); } x.globalAlpha = 1;
        glow(x, w * 0.8, h * 0.17, 200 * s, 'rgba(255,245,210,.55)'); x.fillStyle = '#fff6dc'; x.beginPath(); x.arc(w * 0.8, h * 0.17, 55 * s, 0, 7); x.fill(); x.fillStyle = 'rgba(200,190,160,.5)'; x.beginPath(); x.arc(w * 0.79, h * 0.16, 9 * s, 0, 7); x.arc(w * 0.815, h * 0.185, 6 * s, 0, 7); x.fill();
        return;
      }
      const hic = (sec % 4.5) / 4.5, jolt = hic < 0.06 ? Math.sin(hic / 0.06 * Math.PI) : 0;
      x.save(); x.translate(w / 2, h / 2); x.rotate(Math.sin(sec * 0.7) * 0.025 + jolt * 0.03); x.translate(-w / 2, -h / 2 - jolt * 25 * s);
      sil2(x, w, h, 3, '#141a33', 1, -h * 0.17);
      const sy = h * 0.8; const sg = x.createLinearGradient(0, sy, 0, h); sg.addColorStop(0, '#4a3a48'); sg.addColorStop(1, '#2a2030'); x.fillStyle = sg; x.fillRect(-50 * s, sy, w + 100 * s, h - sy + 60 * s);
      x.fillStyle = 'rgba(0,0,0,.25)'; for (let r = 0; r < 6; r++) { const yy = sy + (r * r * 7 + r * 12) * s, ew = (22 + r * 9) * s; for (let c = -1; c < w / ew + 1; c++) { x.beginPath(); x.ellipse(c * ew * 1.1 + (r % 2) * ew * 0.55, yy, ew * 0.48, (5 + r * 2) * s, 0, 0, 7); x.fill(); } }
      for (const lx of [w * 0.08, w * 0.5, w * 0.92]) { x.fillStyle = '#1a1a22'; x.fillRect(lx - 5 * s, sy - 280 * s, 10 * s, 290 * s); x.fillRect(lx - 22 * s, sy - 300 * s, 44 * s, 26 * s); x.fillStyle = '#ffd68a'; x.fillRect(lx - 17 * s, sy - 296 * s, 34 * s, 18 * s); glow(x, lx, sy - 287 * s, 260 * s, 'rgba(255,190,90,.55)'); glow(x, lx, sy + 20 * s, 220 * s, 'rgba(255,170,80,.25)'); }
      /* vlaggetjeslijn */
      for (let r = 0; r < 2; r++) { const y0 = h * (0.36 + r * 0.06); x.strokeStyle = '#222'; x.lineWidth = 2 * s; x.beginPath(); for (let px = 0; px <= w; px += 10 * s) { const yy = y0 + Math.sin(px / w * Math.PI) * 60 * s + Math.sin(sec * 1.5 + r) * 6 * s; px ? x.lineTo(px, yy) : x.moveTo(px, yy); } x.stroke(); for (let k = 0; k < 22; k++) { const px = (k + 0.5) / 22 * w, yy = y0 + Math.sin(px / w * Math.PI) * 60 * s + Math.sin(sec * 1.5 + r) * 6 * s; x.save(); x.translate(px, yy); x.rotate(Math.sin(sec * 3 + k) * 0.15); x.fillStyle = [R, GOLD, G][(k + r) % 3]; x.beginPath(); x.moveTo(-14 * s, 0); x.lineTo(14 * s, 0); x.lineTo(0, 30 * s); x.closePath(); x.fill(); x.restore(); } }
      /* tamboer-maître met draaiende stok voorop, dan de fanfare */
      const n = 6, sc = s * 1.3, base = sy + 70 * s;
      for (let i = 0; i < n; i++) {
        const px = ((i / n) * (w + 1300 * s) + sec * 70 * s) % (w + 1300 * s) - 300 * s, ph = i * 1.3, wob = Math.sin(sec * 1.6 + ph) * 0.2 + Math.sin(sec * 4 + ph) * 0.05, step = Math.sin(sec * 4.4 + ph);
        x.save(); x.translate(px, base - Math.abs(step) * 10 * s);
        x.fillStyle = 'rgba(0,0,0,.3)'; x.beginPath(); x.ellipse(0, Math.abs(step) * 10 * s, 50 * sc, 10 * sc, 0, 0, 7); x.fill();
        x.rotate(wob);
        x.strokeStyle = '#f4f4f4'; x.lineWidth = 17 * sc; x.lineCap = 'round'; x.beginPath(); x.moveTo(-12 * sc, -95 * sc); x.lineTo(-14 * sc - step * 18 * sc, 0); x.moveTo(12 * sc, -95 * sc); x.lineTo(14 * sc + step * 18 * sc, 0); x.stroke();
        for (const d of [-1, 1]) { const fx = d * (14 + step * 18) * sc; x.fillStyle = '#111'; rrect(x, fx - 11 * sc, -9 * sc, 34 * sc, 15 * sc, 7 * sc); x.fill(); x.fillStyle = 'rgba(255,255,255,.35)'; rrect(x, fx + 6 * sc, -7 * sc, 11 * sc, 4 * sc, 2 * sc); x.fill(); }
        x.fillStyle = '#b3202c'; rrect(x, -38 * sc, -205 * sc, 76 * sc, 118 * sc, 16 * sc); x.fill(); x.fillStyle = GOLD; x.fillRect(-38 * sc, -205 * sc, 14 * sc, 14 * sc); x.fillRect(24 * sc, -205 * sc, 14 * sc, 14 * sc); x.fillRect(-38 * sc, -112 * sc, 76 * sc, 8 * sc); for (let k = 0; k < 4; k++) { x.beginPath(); x.arc(0, -188 * sc + k * 22 * sc, 4.5 * sc, 0, 7); x.fill(); }
        x.strokeStyle = GOLD; x.lineWidth = 3 * sc; x.beginPath(); x.moveTo(-36 * sc, -195 * sc); x.quadraticCurveTo(0, -150 * sc, 36 * sc, -195 * sc); x.stroke();
        x.fillStyle = '#f2c9a5'; x.beginPath(); x.arc(0, -238 * sc, 29 * sc, 0, 7); x.fill();
        glow(x, 12 * sc, -230 * sc, 22 * sc, 'rgba(255,60,60,.5)'); x.fillStyle = '#ff5a5a'; x.beginPath(); x.arc(12 * sc, -230 * sc, 9 * sc, 0, 7); x.fill();
        x.fillStyle = 'rgba(255,90,90,.35)'; x.beginPath(); x.arc(-14 * sc, -228 * sc, 8 * sc, 0, 7); x.fill();
        x.strokeStyle = INK; x.lineWidth = 3 * sc; for (const ex of [-10, 14]) { x.beginPath(); x.moveTo((ex - 7) * sc, -246 * sc); x.quadraticCurveTo(ex * sc, -241 * sc, (ex + 7) * sc, -246 * sc); x.stroke(); }
        x.beginPath(); x.arc(2 * sc, -222 * sc, 8 * sc, 0.2, Math.PI - 0.2); x.stroke();
        x.fillStyle = '#16161e'; rrect(x, -30 * sc, -300 * sc, 60 * sc, 50 * sc, 7 * sc); x.fill(); x.fillStyle = GOLD; x.fillRect(-30 * sc, -262 * sc, 60 * sc, 8 * sc); x.beginPath(); x.arc(0, -282 * sc, 7 * sc, 0, 7); x.fill();
        x.fillStyle = '#fff'; x.beginPath(); x.ellipse(16 * sc, -316 * sc, 9 * sc, 24 * sc, 0.4 + Math.sin(sec * 5 + i) * 0.2, 0, 7); x.fill(); x.fillStyle = R; x.beginPath(); x.ellipse(18 * sc, -326 * sc, 5 * sc, 12 * sc, 0.4, 0, 7); x.fill();
        const kind = i === n - 1 ? 9 : i % 4;
        if (kind === 9) { const tw = (sec * 1.1) % 3, up = tw > 2 ? Math.sin((tw - 2) * Math.PI) : 0; x.save(); x.translate(45 * sc, -210 * sc - up * 260 * sc); x.rotate(sec * (up > 0 ? 14 : 5)); x.fillStyle = '#ddd'; x.fillRect(-4 * sc, -90 * sc, 8 * sc, 180 * sc); x.fillStyle = GOLD; x.beginPath(); x.arc(0, -90 * sc, 16 * sc, 0, 7); x.fill(); x.beginPath(); x.arc(0, 90 * sc, 9 * sc, 0, 7); x.fill(); x.restore(); x.strokeStyle = '#f2c9a5'; x.lineWidth = 12 * sc; x.beginPath(); x.moveTo(30 * sc, -190 * sc); x.lineTo(48 * sc, -215 * sc - up * 50 * sc); x.stroke(); }
        else if (kind === 0) { x.strokeStyle = GOLD; x.lineWidth = 15 * sc; x.beginPath(); x.arc(28 * sc, -150 * sc, 48 * sc, -1.2, 2.4); x.stroke(); x.save(); x.translate(56 * sc, -222 * sc); x.rotate(-0.5); const gg = x.createLinearGradient(-44 * sc, 0, 44 * sc, 0); gg.addColorStop(0, '#b8860b'); gg.addColorStop(0.5, '#ffe28a'); gg.addColorStop(1, '#b8860b'); x.fillStyle = gg; x.beginPath(); x.ellipse(0, 0, 44 * sc, 18 * sc, 0, 0, 7); x.fill(); x.fillStyle = '#7a5208'; x.beginPath(); x.ellipse(0, 0, 31 * sc, 10 * sc, 0, 0, 7); x.fill(); x.restore(); }
        else if (kind === 1) { x.fillStyle = '#fff'; x.strokeStyle = '#b3202c'; x.lineWidth = 7 * sc; x.beginPath(); x.ellipse(0, -132 * sc, 50 * sc, 36 * sc, 0, 0, 7); x.fill(); x.stroke(); x.strokeStyle = GOLD; x.lineWidth = 3 * sc; x.beginPath(); for (let k = 0; k < 6; k++) { x.moveTo(-46 * sc + k * 18 * sc, -154 * sc); x.lineTo(-38 * sc + k * 16 * sc, -110 * sc); } x.stroke(); const hit = Math.abs(Math.sin(sec * 6 + ph)); x.strokeStyle = '#7a5a3a'; x.lineWidth = 6 * sc; x.beginPath(); x.moveTo(-34 * sc, -186 * sc); x.lineTo(-10 * sc, -164 * sc + hit * 30 * sc); x.moveTo(34 * sc, -186 * sc); x.lineTo(10 * sc, -164 * sc + (1 - hit) * 30 * sc); x.stroke(); }
        else if (kind === 2) { const ay = -236 * sc + Math.sin(sec * 3 + ph) * 22 * sc; x.strokeStyle = GOLD; x.lineWidth = 9 * sc; x.beginPath(); x.moveTo(10 * sc, -228 * sc); x.lineTo(95 * sc, ay); x.stroke(); x.fillStyle = GOLD; x.save(); x.translate(95 * sc, ay); x.beginPath(); x.moveTo(0, 0); x.lineTo(34 * sc, -20 * sc); x.lineTo(34 * sc, 20 * sc); x.closePath(); x.fill(); x.restore(); glow(x, 130 * sc, ay, 50 * sc, 'rgba(255,230,140,.5)'); }
        else { const c = Math.abs(Math.sin(sec * 5 + ph)) * 34 * sc; for (const d of [-1, 1]) { const gg = x.createRadialGradient(d * (16 * sc + c), -160 * sc, 0, d * (16 * sc + c), -160 * sc, 44 * sc); gg.addColorStop(0, '#fff3b0'); gg.addColorStop(1, '#c8960f'); x.fillStyle = gg; x.beginPath(); x.ellipse(d * (16 * sc + c), -160 * sc, 11 * sc, 44 * sc, 0, 0, 7); x.fill(); } if (c < 6 * sc) glow(x, 0, -160 * sc, 90 * sc, 'rgba(255,240,160,.8)'); }
        if (hic < 0.22 && i === 2) { const k = eElastic(clamp(hic / 0.08, 0, 1)); x.save(); x.translate(60 * sc, -330 * sc); x.scale(k, k); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(0, 0, 70 * sc, 42 * sc, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(-30 * sc, 30 * sc); x.lineTo(-50 * sc, 60 * sc); x.lineTo(-5 * sc, 36 * sc); x.fill(); x.fillStyle = R; x.font = `900 ${40 * sc}px "IBM Plex Sans Condensed", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('HIK!', 0, 2 * sc); x.restore(); }
        x.restore();
      }
      /* grote, kleurige, scheve muzieknoten */
      x.save(); x.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 18; i++) { const q = (sec * 0.22 + rnd(i)) % 1, px = rnd(i + 3) * w + Math.sin(sec * 1.5 + i) * 60 * s, py = h * (0.78 - q * 0.62), r = (16 + rnd(i + 8) * 14) * s; x.save(); x.globalAlpha = Math.sin(q * Math.PI) * 0.9; x.translate(px, py); x.rotate(Math.sin(sec * 3 + i) * 0.6); x.fillStyle = ['#ff6b8a', '#ffd23f', '#6be3ff', '#9dff6b'][i % 4]; x.beginPath(); x.ellipse(0, 0, r, r * 0.72, -0.4, 0, 7); x.fill(); x.fillRect(r * 0.75, -r * 3.4, r * 0.32, r * 3.4); if (i % 2) { x.fillRect(r * 0.75, -r * 3.4, r * 2.1, r * 0.5); x.beginPath(); x.ellipse(r * 2.2, 0, r, r * 0.72, -0.4, 0, 7); x.fill(); x.fillRect(r * 2.95, -r * 3.4, r * 0.32, r * 3.4); } else { x.beginPath(); x.moveTo(r * 1.05, -r * 3.4); x.quadraticCurveTo(r * 2.4, -r * 2.6, r * 1.6, -r * 1.4); x.lineTo(r * 1.05, -r * 2.6); x.fill(); } x.restore(); }
      x.restore();
      x.restore();
      return jolt;
    },
    /* Baek – Leechsjtoet: nacht boven Baek, vuurwerk, zoeklichten, verlichte praalwagens met weerspiegeling op de natte straat */
    (x, w, h, sec, s) => {
      const g0 = x.createLinearGradient(0, 0, 0, h); g0.addColorStop(0, '#050a1f'); g0.addColorStop(0.6, '#1c1a45'); g0.addColorStop(1, '#3a1d4a'); x.fillStyle = g0; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) { x.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(sec * (0.8 + rnd(i) * 2) + i)); x.fillStyle = '#fff'; x.beginPath(); x.arc(rnd(i + 1) * w, rnd(i + 2) * h * 0.6, (0.8 + rnd(i + 3) * 1.8) * s, 0, 7); x.fill(); } x.globalAlpha = 1;
      beams(x, w, h, sec, ['#9fd0ff', '#ffe6a0', '#d8a0ff'], 0.12);
      for (let i = 0; i < 4; i++) firework(x, w, h, sec, s, i, ['#ff4f6d', '#ffd23f', '#5fe08a', '#5fb4ff', '#ff7ae0', '#ffffff']);
      sil2(x, w, h, 4, '#0a0d22', 1, -h * 0.2);
      /* verkeerstoren en overvliegend vliegtuig met rood-witte knipperlichten */
      { const rs = -h * 0.2, SX = (v) => (w - 1920 * s) / 2 + v * s, SY = (v) => v * s + rs, ph = Math.sin(sec * 3.2) > 0;
        blink(x, SX(1476.5), SY(688), 8 * s, '#ff2a1a', ph ? 1 : 0.15);
        for (const tx of [1409, 1501]) blink(x, SX(tx), SY(727), 7 * s, '#ffffff', ph ? 0 : 1);
        const q = ((sec + 1.5) * 0.085) % 1.3, px = lerp(-0.12, 1.12, q) * w, py = h * (0.47 - q * 0.08), ps = s * 1.7;
        if (q < 1.25) {
          plane(x, px, py, ps, sec, ph);
        } }
      const sy = h * 0.8; const sg = x.createLinearGradient(0, sy, 0, h); sg.addColorStop(0, '#1a1630'); sg.addColorStop(1, '#0a0814'); x.fillStyle = sg; x.fillRect(0, sy, w, h - sy);
      /* drie wagens: olifant met draak en vogel samen op één lange aanhanger (zoals op de foto), de vleugelwagen en het piratenschip */
      const TL = 250 * s, LW = LS_STOET.map((o) => (o.fw + 40) * s + TL), span = Math.max(w + Math.max(...LW) * 1.25, LW.reduce((a, b) => a + b * 1.05, 0)), OFF = LW.map((_, i) => LW.slice(0, i).reduce((a, b) => a + b * 1.05, 0));
      const floatAt = (f, ref) => {
        const ST = LS_STOET[f], FW = ST.fw * s, L = LW[f], P = LS_PAL[ST.pal], px = ((OFF[f] + sec * 80 * s) % span + span) % span - L, by = sy, dk = by - 100 * s, cx = px + FW / 2, bob = Math.sin(sec * 5 + f) * 1.2 * s;
        x.save(); x.translate(0, bob);
        /* trekker (rijdt naar rechts) */
        const tx = px + FW + 40 * s;
        x.strokeStyle = '#05050c'; x.lineWidth = 7 * s; x.beginPath(); x.moveTo(px + FW - 10 * s, by - 40 * s); x.lineTo(tx + 30 * s, by - 44 * s); x.stroke();
        x.fillStyle = '#121225'; rrect(x, tx + 95 * s, by - 118 * s, 150 * s, 66 * s, 10 * s); x.fill();
        x.fillStyle = '#1b1b36'; x.fillRect(tx + 100 * s, by - 112 * s, 140 * s, 6 * s);
        x.fillStyle = '#0e0e1e'; rrect(x, tx + 10 * s, by - 222 * s, 120 * s, 172 * s, 8 * s); x.fill();
        if (!ref) { const wg = x.createLinearGradient(0, by - 210 * s, 0, by - 130 * s); wg.addColorStop(0, 'rgba(120,200,255,.28)'); wg.addColorStop(1, 'rgba(255,190,120,.35)'); x.fillStyle = wg; x.fillRect(tx + 22 * s, by - 210 * s, 96 * s, 78 * s);
          x.fillStyle = '#07070f'; x.beginPath(); x.arc(tx + 62 * s, by - 168 * s, 13 * s, 0, 7); x.fill(); x.fillRect(tx + 48 * s, by - 156 * s, 30 * s, 26 * s); x.fillRect(tx + 66 * s, by - 216 * s, 3 * s, 86 * s); }
        x.fillStyle = '#0e0e1e'; x.fillRect(tx + 2 * s, by - 230 * s, 136 * s, 12 * s);
        x.fillStyle = '#0b0b18'; x.fillRect(tx + 205 * s, by - 150 * s, 8 * s, 34 * s);
        const wheel = (wx, r) => { x.fillStyle = '#06060d'; x.beginPath(); x.arc(wx, by - r, r, 0, 7); x.fill(); x.strokeStyle = '#2a2a44'; x.lineWidth = 3 * s; x.beginPath(); x.arc(wx, by - r, r * 0.55, 0, 7); x.stroke();
          const ang = sec * 80 * s / r; for (let k = 0; k < 6; k++) { x.beginPath(); x.moveTo(wx + Math.cos(ang + k) * r * 0.55, by - r + Math.sin(ang + k) * r * 0.55); x.lineTo(wx + Math.cos(ang + k) * r * 0.95, by - r + Math.sin(ang + k) * r * 0.95); x.stroke(); } };
        wheel(tx + 70 * s, 58 * s); wheel(tx + 212 * s, 32 * s);
        /* aanhanger: chassis, rok met plooien en schulprand */
        x.fillStyle = '#06060d'; for (const wx of [px + 110 * s, px + 180 * s, ...(ST.fw > 800 ? [px + FW / 2 - 35 * s, px + FW / 2 + 35 * s] : []), px + FW - 160 * s, px + FW - 90 * s]) { x.beginPath(); x.arc(wx, by - 26 * s, 26 * s, 0, 7); x.fill(); }
        const sk = x.createLinearGradient(px, 0, px + FW, 0); for (let k = 0; k <= 16; k++) sk.addColorStop(k / 16, k % 2 ? P.sk1 : P.sk0);
        x.fillStyle = sk; x.beginPath(); x.moveTo(px, dk); x.lineTo(px + FW, dk); x.lineTo(px + FW, by - 40 * s);
        for (let k = 16; k >= 0; k--) { const xx = px + k * FW / 16; x.quadraticCurveTo(xx + FW / 32, by - 26 * s, xx, by - 40 * s); } x.closePath(); x.fill();
        const sh = x.createLinearGradient(0, dk, 0, by - 30 * s); sh.addColorStop(0, 'rgba(255,255,255,.10)'); sh.addColorStop(1, 'rgba(0,0,0,.55)'); x.fillStyle = sh; x.fillRect(px, dk, FW, 70 * s);
        x.fillStyle = '#0a0a16'; x.fillRect(px - 6 * s, dk - 10 * s, FW + 12 * s, 12 * s);
        /* het lichtbeeld: een van de vier nagetekende praalwagens */
        const n0 = Math.floor(sec * 9);
        for (const [wi, at] of ST.draw) { x.save(); x.translate(px + FW * at, dk); x.scale(s, s); LS_WAGEN[wi](x, sec, ref); x.restore(); }
        /* aanlichting: warme spots vanaf het dek die de wagen van onderen verlichten */
        if (!ref) { x.save(); x.globalCompositeOperation = 'lighter';
          for (const [, at] of ST.draw) { const ux = px + FW * at, ug = x.createRadialGradient(ux, dk + 20 * s, 0, ux, dk - 60 * s, 300 * s); ug.addColorStop(0, 'rgba(255,220,160,.32)'); ug.addColorStop(0.5, 'rgba(255,190,120,.12)'); ug.addColorStop(1, 'rgba(255,190,120,0)'); x.fillStyle = ug; x.fillRect(ux - 320 * s, dk - 380 * s, 640 * s, 400 * s);
            for (const [sx, c] of [[-0.42, '255,90,200'], [0.42, '90,200,255']]) { const bx = ux + sx * 260 * s, cg = x.createLinearGradient(0, dk, 0, dk - 360 * s); cg.addColorStop(0, `rgba(${c},.22)`); cg.addColorStop(1, `rgba(${c},0)`); x.fillStyle = cg; x.beginPath(); x.moveTo(bx - 10 * s, dk); x.lineTo(bx + 10 * s, dk); x.lineTo(bx - sx * 260 * s + 60 * s, dk - 360 * s); x.lineTo(bx - sx * 260 * s - 60 * s, dk - 360 * s); x.closePath(); x.fill(); led(x, bx, dk - 4 * s, 18 * s, c === '255,90,200' ? '#ff5ac8' : '#5ac8ff', 0.9); } }
          x.restore(); }
        /* lichtslingers langs de rand en de rok, lopend licht */
        x.save(); x.globalCompositeOperation = 'lighter';
        for (let k = 0, nL = Math.round(ST.fw / 14); k <= nL; k++) { const lx = px + k * FW / nL, on = ((k + n0) % 4) ? 0.9 : 0.35; led(x, lx, dk - 4 * s, 13 * s, P.c[k % P.c.length], on); }
        for (let k = 0; k <= 16; k++) { const lx = px + k * FW / 16; led(x, lx, by - 40 * s, 14 * s, P.c[(k + 1) % P.c.length], ((k + n0) % 2) ? 1 : 0.45); }
        for (let k = 0; k < 7; k++) led(x, tx + 12 * s + k * 19 * s, by - 228 * s, 10 * s, '#fff2c8', 0.8);
        /* zwaailicht en koplampen */
        const bz = Math.max(0, Math.sin(sec * 9)); led(x, tx + 70 * s, by - 240 * s, 26 * s, '#ffa21f', 0.3 + 0.7 * bz);
        if (!ref) { glow(x, tx + 70 * s, by - 240 * s, 70 * s, '#ff9a1f', 0.35 * bz);
          const hl = x.createLinearGradient(tx + 245 * s, 0, tx + 560 * s, 0); hl.addColorStop(0, 'rgba(255,245,210,.32)'); hl.addColorStop(1, 'rgba(255,245,210,0)'); x.fillStyle = hl;
          x.beginPath(); x.moveTo(tx + 245 * s, by - 98 * s); x.lineTo(tx + 560 * s, by - 150 * s); x.lineTo(tx + 560 * s, by - 10 * s); x.lineTo(tx + 245 * s, by - 84 * s); x.closePath(); x.fill(); }
        led(x, tx + 246 * s, by - 92 * s, 22 * s, '#fff6dc', 1);
        led(x, px - 2 * s, by - 60 * s, 14 * s, '#ff2a1a', 0.9);
        if (!ref) glow(x, cx, dk - 200 * s, 330 * s, P.c[0], 0.22);
        x.restore();
        x.restore();
      };
      x.save(); x.beginPath(); x.rect(0, sy, w, h - sy); x.clip(); x.translate(0, sy * 2); x.scale(1, -1); x.globalAlpha = 0.35; for (let f = 0; f < LS_STOET.length; f++) floatAt(f, true); x.restore();
      const rg = x.createLinearGradient(0, sy, 0, h); rg.addColorStop(0, 'rgba(10,8,20,0)'); rg.addColorStop(1, 'rgba(10,8,20,.85)'); x.fillStyle = rg; x.fillRect(0, sy, w, h - sy);
      for (let f = 0; f < LS_STOET.length; f++) floatAt(f, false);
      crowd(x, w, h, sec * 1000, '#03040c', 0.95, { arms: true, n: 38, rise: 50 * s });
      x.save(); x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 16; i++) { const px = (i + 0.5) / 16 * w + Math.sin(sec * 2 + i) * 30 * s, py = h * 0.93 + Math.sin(sec * 3 + i) * 12 * s, c = ['#ff4fd8', '#4fd8ff', '#ffe14f', '#7dff6a', '#ffffff'][i % 5]; glow(x, px, py, 30 * s, c, 0.9); x.fillStyle = c; x.beginPath(); x.arc(px, py, 4 * s, 0, 7); x.fill(); } x.restore();
    },
  ];
  const ACT_COL = [['#ffd23f', '#a0377f'], ['#ffffff', '#c2453a'], ['#ffffff', '#c24f00'], ['#ffd23f', '#7a1520'], ['#ffd23f', '#9a5a00']];
  const ACT_RIB = ['#a0377f', '#3a7d2c', '#d8323f', '#b3202c', '#3d3a8c'];
  SC.act = (x, w, h, t, st, u) => {
    const li = clamp(st.loc | 0, 0, 4), loc = LOCS[li], s = h / 1080, sec = u;
    const full = String(st.act || loc.act), name = full.split('·').pop().trim(), num = (full.match(/act\s*\d+/i) || [''])[0];
    /* Maastricht: de Zaate Hermenie geeft een concert op het Vrijthof (3D-film); de tekening hieronder is alleen nog reserve */
    const film = li === 3 && u > 0 ? lfLus('concert', u, w, CC_LUS, CC_STAP) : null;
    if (li === 3) { lfFilm('mooswief'); lfFilm('mooswief2'); }
    /* camera: zoomt in het begin langzaam uit, daarna ademt hij zacht mee */
    const cz = 1 + 0.14 * (1 - eOut(seg(u, 0, 3))) + 0.012 * (0.5 + 0.5 * Math.sin(sec * 0.5)); /* nooit kleiner dan 1: anders komt er een randje in beeld */
    x.save(); x.translate(w / 2, h / 2); x.scale(cz, cz); x.translate(-w / 2, -h / 2);
    if (film) { x.restore(); x.save(); lfVul(x, w, h, film); }
    else if (li === 3) { ACTA[3](x, w, h, sec, s, false); const j = ACTA[3](x, w, h, sec, s, true); if (j > 0) { x.save(); x.globalAlpha = 0.35 * j; x.translate(26 * s * j, 0); ACTA[3](x, w, h, sec, s, true); x.restore(); } }
    else ACTA[li](x, w, h, sec, s);
    x.restore();
    if (film) { const g = x.createLinearGradient(0, h * 0.7, 0, h); g.addColorStop(0, 'rgba(20,10,24,0)'); g.addColorStop(1, 'rgba(20,10,24,.62)'); x.globalAlpha = seg(u, 1.6, 2.6); x.fillStyle = g; x.fillRect(0, h * 0.7, w, h * 0.3); x.globalAlpha = 1; }
    else { bokeh(x, w, h, sec, li === 2 ? '#fff3c4' : '#ffffff', 10, s, li * 20); vignette(x, w, h, li === 2 || li === 1 ? 0.35 : 0.6); }
    /* titel, schokgolf, confetti en lint */
    const [tc, td] = ACT_COL[li];
    actTitle(x, w, h, u, sec, name.toUpperCase(), tc, td, s, !!film);
    burst(x, w, h, t, st.t0 + 1500, 70, w * 0.05, h * 1.02, -1.1, 3, li === 4); burst(x, w, h, t, st.t0 + 1500, 70, w * 0.95, h * 1.02, -2.04, 4, li === 4);
    actRibbon(x, w, h, u, `${num ? num.toUpperCase() + '  ·  ' : ''}${(loc.d || loc.n).toUpperCase()}`, ACT_RIB[li], s, !!film);
    /* spotlight dat opengaat */
    const ir = seg(u, 0, 0.9); if (ir < 1) { x.save(); x.fillStyle = '#000'; x.beginPath(); x.rect(0, 0, w, h); const irr = Math.max(1, eOut(ir) * w * 0.8); x.moveTo(w / 2 + irr, h * 0.45); x.arc(w / 2, h * 0.45, irr, 0, Math.PI * 2, true); x.fill('evenodd'); x.restore(); }
  };
  /* ===== het Mooswief gaat omhoog (act 4): 3D-film, ze begint meteen te stijgen als jij drukt en danst daarna boven door ===== */
  const CC_LUS = 5, CC_STAP = 3.84 * 8, MW_LUS = 8.44, MW_STAP = 3.84 * 10, MW_BOVEN = 8.2;
  /* waar het kaartje met het lotnummer hangt: zelfde camera en beweging als in Blender (x = tijd in de Blender-scene) */
  function mwKaart(q) {
    const f0 = Math.floor(q * 25 + 0.02), fr = f0 < 211 ? f0 : 211 + (f0 - 211) % 96, X = (85 + fr) / 25, ss = (a, b) => { const v = clamp((X - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
    const m = ss(4, 11.6), P = [0.9 + 0.5 * m, -6.6 - 1.2 * m, 1.9 - 0.7 * m]; let f = [-P[0], 3 + 3 * m - P[1], 2.9 + 3.7 * m - P[2]]; let l = Math.hypot(...f); f = f.map((v) => v / l); l = Math.hypot(f[0], f[1]);
    const r = [f[1] / l, -f[0] / l, 0], o = [r[1] * f[2], -r[0] * f[2], r[0] * f[1] - r[1] * f[0]], lv = clamp((X * 25 + 1 - 100) / 190, 0, 1), lens = 24 - 3 * lv * lv * (3 - 2 * lv);
    let z = 1.75; for (let k = 0; k < 8; k++) z += 6.1 / 8 * ss(3.84 + 0.98 * k, 3.84 + 0.98 * k + 0.72); z += 0.07 * Math.abs(Math.sin(X / 0.96 * Math.PI));
    const ry = 0.045 * Math.sin(X / 1.92 * 2 * Math.PI), rz = 0.16 * Math.sin(X / 3.84 * 2 * Math.PI), n0 = 1280 * lens / 36;
    return (a, b) => { const x0 = 1.35 * a, y0 = -1.35 * 1.345, z0 = 1.35 * b, x1 = x0 * Math.cos(ry) + z0 * Math.sin(ry), z1 = -x0 * Math.sin(ry) + z0 * Math.cos(ry), D = [x1 * Math.cos(rz) - y0 * Math.sin(rz) - P[0], 7.3 + x1 * Math.sin(rz) + y0 * Math.cos(rz) - P[1], z + z1 - P[2]], d = D[0] * f[0] + D[1] * f[1] + D[2] * f[2], n = n0 / d; return [640 + n * (D[0] * r[0] + D[1] * r[1]), 360 - n * (D[0] * o[0] + D[1] * o[1] + D[2] * o[2])]; };
  }
  const mwFoto = new Image(); mwFoto.src = 'huid/mooswief.jpg';
  SC.mooswief = (x, w, h, t, st, u) => {
    if (SEEN) { MW_TX.forEach(TX); return; }
    const s = h / 1080, sec = t / 1000, v = lfLus('mooswief', Math.max(u, 0.01), w, MW_LUS, MW_STAP);
    if (v) {
      const [f, ox, oy] = lfVul(x, w, h, v), lot = TX('mooswief-lot').trim();
      if (lot) { const q = v.currentTime ?? (u < MW_LUS ? u : MW_LUS + ((u - MW_LUS) % MW_STAP)), pt = mwKaart(q), c = pt(0, 0.95), l = pt(-0.25, 0.95), r = pt(0.25, 0.95), o = pt(0, 1.05), b = pt(0, 0.85);
        x.save(); x.translate(ox, oy); x.scale(f, f); x.transform((r[0] - l[0]) / 50, (r[1] - l[1]) / 50, (b[0] - o[0]) / 20, (b[1] - o[1]) / 20, c[0], c[1]); x.font = font(27); const tw = x.measureText(lot).width, k = Math.min(1, 58 / tw); x.scale(k, k); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#b3121d'; x.fillText(lot, 0, 1.2); x.restore(); }
    } else { x.fillStyle = '#26365f'; x.fillRect(0, 0, w, h); if (mwFoto.complete && mwFoto.naturalWidth) lfVul(x, w, h, mwFoto); } /* reserve als de film er (nog) niet is */
    /* boven: confetti uit de hoeken en vuurwerk in de lucht naast haar */
    const b = u - MW_BOVEN;
    if (b > 0) {
      if (b < 14) { x.save(); x.globalAlpha = 1 - seg(b, 11, 14); x.beginPath(); x.rect(0, 0, w * 0.41, h * 0.55); x.rect(w * 0.59, 0, w * 0.41, h * 0.55); x.clip(); for (let i = 0; i < 3; i++) firework(x, w, h, b, s, i, ['#ff4f6d', '#ffd23f', '#5fe08a']); x.restore(); }
      for (let i = 0; i < 110; i++) { const q = b * (0.13 + rnd(i) * 0.12) - rnd(i + 9) * 0.5; if (q < 0 || q > 1.1) continue; x.save(); x.translate(rnd(i + 3) * w + Math.sin(sec * 2 + i) * 30 * s, -30 * s + q * h * 1.05); x.rotate(sec * 3 + i); x.scale(1, Math.cos(sec * 5 + i)); x.fillStyle = [R, GOLD, G, '#ffffff'][i % 4]; x.fillRect(-10 * s, -5 * s, 20 * s, 10 * s); x.restore(); }
      burst(x, w, h, t, st.t0 + MW_BOVEN * 1000, 70, w * 0.03, h * 1.02, -1.1, 3); burst(x, w, h, t, st.t0 + MW_BOVEN * 1000, 70, w * 0.97, h * 1.02, -2.04, 4);
    }
    const regel = (tx, k) => { if (!(k > 0) || !tx.trim()) return; x.save(); x.translate(w / 2, h * 0.905); x.scale(k, k); x.font = font(72 * s); const mx = vrBalk(x, tx, 100 * s, 300 * s, w * 0.92, 124 * s); slab(x, tx, 0, 2 * s, 72 * s, GOLD, { max: mx }); x.restore(); };
    if (b < 0.2) regel(TX('HET MOOSWIEF GAAT OMHOOG!'), eBack(seg(u, 0.3, 0.9)) * (1 - eIn(seg(b, -0.2, 0.15)))); else regel(TX('NU KAN DE VASTELAOVEND BEGINNEN!'), eBack(seg(b, 0.2, 0.8)));
  };
  /* ===== opkomst: Opgerig en de Baeker Hofkapel komen samen op ===== */
  const OPK = {
    opgerig: { src: 'logo-opgerig.png', glow: 'rgba(255,200,70,.55)' },
    hofkapel: { src: 'logo-hofkapel.png', glow: 'rgba(170,255,190,.5)' },
  };
  const opkImg = {}, opkCv = {};
  function opkLoad(k) { if (!opkImg[k]) { const i = new Image(); i.src = OPK[k].src; opkImg[k] = i; } const i = opkImg[k]; return i.complete && i.naturalWidth ? i : null; }
  function opkDraw(x, k, im, cx, cy, LH, rot, sx, sy, shp, s) {
    const LW = LH * im.naturalWidth / im.naturalHeight, cw2 = Math.ceil(LW), ch2 = Math.ceil(LH);
    const c = opkCv[k] || (opkCv[k] = document.createElement('canvas')); if (c.width !== cw2 || c.height !== ch2) { c.width = cw2; c.height = ch2; }
    const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cw2, ch2); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, cw2, ch2);
    if (shp >= 0 && shp < 1) { g.globalCompositeOperation = 'source-atop'; const gx = lerp(-0.3, 1.3, shp) * cw2, gr = g.createLinearGradient(gx - cw2 * 0.18, 0, gx + cw2 * 0.18, ch2 * 0.3); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, cw2, ch2); g.globalCompositeOperation = 'source-over'; }
    x.save(); x.translate(cx, cy + LH / 2); x.rotate(rot); x.scale(sx, sy); x.translate(0, -LH / 2);
    x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = 40 * s; x.shadowOffsetY = 18 * s; x.drawImage(c, -LW / 2, -LH / 2); x.restore();
    return LW;
  }
  SC.opkomst = (x, w, h, t, st, u) => {
    const s = h / 1080, sec = u, A = opkLoad('opgerig'), B = opkLoad('hofkapel'), cy = h * 0.42, ARR = 1.7;
    /* achtergrond: rood (Opgerig) links, groen (Hofkapel) rechts */
    const g0 = x.createLinearGradient(0, 0, w, h * 0.3); g0.addColorStop(0, '#5a0f12'); g0.addColorStop(0.42, '#2a0a10'); g0.addColorStop(0.58, '#08251a'); g0.addColorStop(1, '#14532d'); x.fillStyle = g0; x.fillRect(0, 0, w, h);
    const gv = x.createRadialGradient(w / 2, h * 0.45, 0, w / 2, h * 0.45, h); gv.addColorStop(0, 'rgba(255,220,140,.22)'); gv.addColorStop(1, 'rgba(0,0,0,.35)'); x.fillStyle = gv; x.fillRect(0, 0, w, h);
    rays(x, w / 2, h * 0.45, Math.hypot(w, h), t, 26, 'rgba(242,182,50,.09)', 1);
    beams(x, w, h, sec, ['#ff4f4f', '#ffd23f', '#4fdc7a', '#ffffff'], 0.13);
    for (let i = 0; i < 34; i++) { const ph = (sec * 0.7 + rnd(i)) % 1; sparkle(x, rnd(i + 5) * w, rnd(i + 6) * h * 0.85, 12 * s * Math.sin(ph * Math.PI), [GOLD, '#fff', '#ff6b6b', '#6be38a'][i % 4], 0.8); }
    const k = seg(u, 0.3, ARR), m = eOut(k), after = u > ARR, beat = sec * 4.4;
    /* Opgerig galoppeert van links binnen */
    if (A) {
      const LH = Math.min(h * 0.6, w * 0.34 / (A.naturalWidth / A.naturalHeight)), cx = lerp(-w * 0.3, w * 0.255, m);
      const gal = Math.sin(sec * (after ? 5.2 : 11)), dy = -Math.abs(gal) * (after ? 14 : 34) * s, rot = gal * (after ? 0.035 : 0.09);
      glow(x, cx, cy, LH * 0.7 * (1 + 0.05 * Math.sin(sec * 3)), OPK.opgerig.glow, k);
      opkDraw(x, 'opgerig', A, cx, cy + dy, LH, rot, 1, 1, after ? ((sec - ARR) * 0.45) % 1.4 : -1, s);
      if (!after) for (let i = 0; i < 6; i++) { const q = (sec * 2.5 + i / 6) % 1; x.save(); x.globalAlpha = (1 - q) * 0.35 * k; x.fillStyle = '#d9c3a0'; x.beginPath(); x.arc(cx - LH * 0.25 - q * LH * 0.5, cy + LH * 0.45 - q * 20 * s, (10 + q * 40) * s, 0, 7); x.fill(); x.restore(); }
    }
    /* Hofkapel marcheert van rechts binnen, op de maat */
    if (B) {
      const ar = B.naturalWidth / B.naturalHeight, LH = Math.min(h * 0.48, w * 0.31 / ar), LW = LH * ar, cx = lerp(w * 1.3, w * 0.755, m);
      const b = Math.abs(Math.sin(beat)), dy = -b * (after ? 22 : 30) * s, sq = Math.pow(1 - b, 6) * 0.07, rot = Math.sin(beat / 2) * (after ? 0.03 : 0.06);
      glow(x, cx, cy, LH * 0.8 * (1 + 0.05 * Math.sin(sec * 3 + 1)), OPK.hofkapel.glow, k);
      opkDraw(x, 'hofkapel', B, cx, cy + dy, LH, rot, 1 + sq, 1 - sq, after ? ((sec - ARR - 0.7) * 0.45) % 1.4 : -1, s);
      if (u > 0.6) { const bx = cx - LW / 2 + 0.74 * LW, by = cy + dy - LH / 2 + 0.5 * LH;
        for (let i = 0; i < 12; i++) { const q = (sec * 0.45 + i / 12) % 1, px = bx + q * w * 0.24 + Math.sin(q * 9 + i) * 18 * s, py = by + h * 0.02 - q * h * 0.1 + Math.sin(q * 14 + i * 2) * 30 * s, r = (15 + rnd(i) * 10) * s;
          x.save(); x.globalAlpha = Math.min(1, Math.sin(q * Math.PI) * 2.2) * clamp((u - 0.6) * 2, 0, 1); x.translate(px, py); x.rotate(Math.sin(sec * 3 + i) * 0.4); x.fillStyle = [GOLD, '#ffffff', '#ff6b6b', '#6be38a'][i % 4];
          x.beginPath(); x.ellipse(0, 0, r, r * 0.72, -0.4, 0, 7); x.fill(); x.fillRect(r * 0.75, -r * 3.2, r * 0.3, r * 3.2); if (i % 2) { x.fillRect(r * 0.75, -r * 3.2, r * 2, r * 0.5); x.beginPath(); x.ellipse(r * 2.1, 0, r, r * 0.72, -0.4, 0, 7); x.fill(); x.fillRect(r * 2.85, -r * 3.2, r * 0.3, r * 3.2); } x.restore(); } }
    }
    /* samen: flits, schokgolf en een gouden & ertussen */
    const fl = seg(u, ARR - 0.05, ARR + 0.5); if (fl > 0 && fl < 1) { x.save(); x.globalAlpha = (1 - fl) * 0.55; x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.globalAlpha = (1 - fl) * 0.9; x.strokeStyle = GOLD; x.lineWidth = 16 * s * (1 - fl); x.beginPath(); x.ellipse(w / 2, cy, w * 0.6 * eOut(fl), h * 0.5 * eOut(fl), 0, 0, 7); x.stroke(); x.restore(); }
    const ka = eElastic(seg(u, ARR, ARR + 0.9)); if (ka > 0) { x.save(); x.translate(w / 2, cy + 10 * s); x.scale(ka, ka); x.rotate(Math.sin(sec * 2) * 0.06); x.font = font(200 * s); x.textAlign = 'center'; x.textBaseline = 'middle';
      x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 30 * s; x.lineWidth = 14 * s; x.strokeStyle = '#3a1d00'; x.strokeText('&', 0, 0); x.shadowBlur = 0; const gg = x.createLinearGradient(0, -90 * s, 0, 90 * s); gg.addColorStop(0, '#fff3b0'); gg.addColorStop(0.5, GOLD); gg.addColorStop(1, '#b8860b'); x.fillStyle = gg; x.fillText('&', 0, 0); x.restore(); }
    crowd(x, w, h, t, '#05030a', 0.85, { n: 34, clap: true, hop: 6, hopH: 8, rise: 30 * s });
    burst(x, w, h, t, st.t0 + ARR * 1000, 100, 0, h, -1.0, 51); burst(x, w, h, t, st.t0 + ARR * 1000, 100, w, h, -Math.PI + 1.0, 52);
    if (u > ARR + 0.4) rain(x, w, h, t, 45);
    actRibbon(x, w, h * 3.08, u - 0.6, 'BAEKER POTTENTAOTE  &  BAEKER HOFKAPEL', '#b8860b', s);
    vignette(x, w, h, 0.45);
    const ir = seg(u, 0, 0.6); if (ir < 1) { x.save(); x.fillStyle = '#000'; x.beginPath(); x.rect(0, 0, w, h); const irr = Math.max(1, eOut(ir) * w * 0.8); x.moveTo(w / 2 + irr, h * 0.45); x.arc(w / 2, h * 0.45, irr, 0, Math.PI * 2, true); x.fill('evenodd'); x.restore(); }
  };
  /* eigen tekst */
  SC.tekst = (x, w, h, t, st, u) => {
    const s = h / 1080, L = h * 1.9;
    rays(x, w / 2, h * 0.46, Math.hypot(w, h), t, 22, 'rgba(232,121,30,.07)', 1);
    const k = eBack(seg(u, 0.1, 0.6)), f = fit(x, st.text || 'Merci!', w * 0.84, h * 0.6, h * 0.22);
    if (k > 0) f.L.forEach((l, i) => slab(x, l, w / 2, h * 0.46 + (i - (f.L.length - 1) / 2) * f.size * 1.08, f.size, i % 2 ? O : R, { s: lerp(1.6, 1, k), r: -0.03 }));
    const L2 = h * 1.1; part(x, 'sub', w / 2 - (0.2535 + 0.246) * L2, h * 0.88 - 0.9265 * L2, L2, { a: eOut(seg(u, 0.6, 1)) });
  };

  /* ===== eigen animaties: zelf in elkaar gezet in de regie (st.myA = { n, bg, bgc, L: [{ t, fx, c, z, at }], x: {..}, snd, ls, d }) ===== */
  const MY = {
    FX: [['pop', 'Ploft erin'], ['klap', 'Klap / stempel'], ['typ', 'Typemachine'], ['letter', 'Letter voor letter'], ['stuiter', 'Stuiteren'], ['val', 'Valt omlaag'], ['wind', 'Waait binnen'], ['neon', 'Neon'], ['zoom', 'Zoomt groot'], ['zak', 'Zakt in (zielig)']],
    COL: [['rood', R], ['oranje', O], ['groen', G], ['goud', GOLD], ['wit', '#ffffff'], ['zwart', INK], ['roze', '#ff4fd8'], ['blauw', '#3fa9ff']],
    SIZE: [['s', 'Klein', 0.08], ['m', 'Middel', 0.13], ['l', 'Groot', 0.19], ['xl', 'Reuze', 0.27]],
    BG: [['papier', 'Baeks papier'], ['stralen', 'Stralen'], ['donker', 'Donker'], ['neon', 'Neon-muur'], ['nacht', 'Sterrenhemel'], ['woestijn', 'Woestijn'], ['regen', 'Regenwolk'], ['testbeeld', 'Testbeeld'], ['kleur', 'Eigen kleur']],
    X: [['confetti', 'Confetti'], ['schud', 'Schudden'], ['flits', 'Flits'], ['vuurwerk', 'Vuurwerk'], ['struik', 'Rollende struik'], ['krekels', 'Krekels (tekst)'], ['spot', 'Spotlicht']],
    SND: [['', 'Geen'], ['klap', 'Klap + bekken'], ['badum', 'Ba-dum-tss'], ['trombone', 'Zielige trombone'], ['drama', 'Dun dun dunnn'], ['fanfare', 'Fanfare'], ['roffel', 'Tromgeroffel'], ['applaus', 'Applaus'], ['krekels', 'Krekels'], ['tada', 'Ta-daa!']],
  };
  const myCol = (c) => (MY.COL.find(([k]) => k === c) || MY.COL[0])[1];
  const mySize = (z) => (MY.SIZE.find(([k]) => k === z) || MY.SIZE[1])[2];
  const tDt = (n) => Math.min(0.09, 2.2 / Math.max(1, n));
  const LETTERFX = ['typ', 'letter', 'stuiter', 'wind'];
  /* hoe lang een regel nodig heeft om binnen te komen (ook gebruikt door de geluiden) */
  const myInDur = (l) => { const n = String(l.t || '').replace(/\s/g, '').length; return LETTERFX.includes(l.fx) ? n * tDt(n) * (l.fx === 'stuiter' ? 1.2 : 1) + 0.45 : l.fx === 'neon' ? 0.7 : 0.45; };
  const myLines = (A) => (Array.isArray(A && A.L) ? A.L : []).filter((l) => l && String(l.t || '').trim());
  function myLayout(x, w, h, A) {
    const L = myLines(A), rows = [];
    L.forEach((l, li) => {
      const f = fit(x, String(l.t), w * 0.86, h * 0.62, h * mySize(l.z)); x.save(); x.font = font(f.size); x.letterSpacing = '0px';
      let n = 0;
      f.L.forEach((s) => { const lw = x.measureText(s).width; let px = -lw / 2; const ch = [];
        for (const c of s) { const cw = x.measureText(c).width; ch.push({ c, x: px + cw / 2, i: c.trim() ? n++ : -1 }); px += cw; }
        rows.push({ li, s, ch, size: f.size, w: lw }); });
      x.restore(); rows.forEach((r) => { if (r.li === li) r.n = n; });
    });
    const gap = (r, i) => (i && rows[i - 1].li !== r.li ? r.size * 0.25 : 0);
    let tot = 0; rows.forEach((r, i) => { tot += gap(r, i) + r.size * 1.1; });
    let y = h * 0.48 - tot / 2; rows.forEach((r, i) => { y += gap(r, i); r.y = y + r.size * 0.55; y += r.size * 1.1; });
    return { L, rows };
  }
  function myBg(x, w, h, t, A, u) {
    const s = h / 1080, bg = A.bg || 'papier';
    if (bg === 'stralen') rays(x, w / 2, h * 0.48, Math.hypot(w, h), t, 22, 'rgba(232,121,30,.12)', 1);
    else if (bg === 'donker') { const g = x.createRadialGradient(w / 2, h / 2, h * 0.1, w / 2, h / 2, h); g.addColorStop(0, '#2a2030'); g.addColorStop(1, '#0b0810'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
    else if (bg === 'neon') {
      x.fillStyle = '#14101c'; x.fillRect(0, 0, w, h); x.save(); x.strokeStyle = 'rgba(255,255,255,.05)'; x.lineWidth = 3 * s; const bh = 60 * s, bw = 150 * s;
      for (let r = 0; r * bh < h; r++) { x.beginPath(); x.moveTo(0, r * bh); x.lineTo(w, r * bh); x.stroke(); for (let c = -1; c * bw < w; c++) { const xx = c * bw + (r % 2 ? bw / 2 : 0); x.beginPath(); x.moveTo(xx, r * bh); x.lineTo(xx, r * bh + bh); x.stroke(); } }
      x.restore();
    } else if (bg === 'nacht') {
      const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#050a1f'); g.addColorStop(1, '#2a1d4a'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 110; i++) { x.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(u * (0.8 + rnd(i) * 2) + i)); x.fillStyle = '#fff'; x.beginPath(); x.arc(rnd(i + 1) * w, rnd(i + 2) * h, (0.8 + rnd(i + 3) * 1.8) * s, 0, 7); x.fill(); } x.globalAlpha = 1;
    } else if (bg === 'woestijn') {
      const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#f6d9a8'); g.addColorStop(0.7, '#f0c98c'); g.addColorStop(1, '#d9a764'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = 'rgba(255,240,190,.9)'; x.beginPath(); x.arc(w * 0.82, h * 0.16, 80 * s, 0, 7); x.fill();
      x.fillStyle = '#c98f4a'; x.beginPath(); x.moveTo(0, h * 0.82); for (let i = 0; i <= 20; i++) x.lineTo((i / 20) * w, h * 0.82 + Math.sin(i * 1.7) * 10 * s); x.lineTo(w, h); x.lineTo(0, h); x.fill();
      const cac = (cx, sz) => { x.save(); x.translate(cx, h * 0.84); x.scale(sz * s, sz * s); x.lineCap = 'round'; x.strokeStyle = '#4f7f4a'; x.lineWidth = 46; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -260); x.stroke(); x.lineWidth = 30; x.beginPath(); x.moveTo(0, -120); x.lineTo(-70, -120); x.lineTo(-70, -190); x.moveTo(0, -160); x.lineTo(60, -160); x.lineTo(60, -230); x.stroke(); x.restore(); };
      cac(w * 0.08, 1.1); cac(w * 0.92, 0.8);
    } else if (bg === 'regen') {
      x.fillStyle = '#7a8296'; x.fillRect(0, 0, w, h);
      x.save(); x.strokeStyle = 'rgba(215,225,245,.55)'; x.lineWidth = 3 * s; for (let i = 0; i < 80; i++) { const yy = ((rnd(i) * h + u * 900 * s) % (h + 60)) - 30, xx = rnd(i + 1) * w; x.beginPath(); x.moveTo(xx, yy); x.lineTo(xx - 6 * s, yy + 28 * s); x.stroke(); } x.restore();
      x.save(); x.fillStyle = '#4f5566'; x.translate(w / 2, h * 0.06); [[-260, 10, 110], [-120, -30, 140], [40, -10, 130], [190, 20, 100], [-40, 50, 120]].forEach(([a, b, r]) => { x.beginPath(); x.arc(a * s, b * s, r * s, 0, 7); x.fill(); }); x.restore();
    } else if (bg === 'testbeeld') {
      ['#c0c0c0', '#c0c000', '#00c0c0', '#00c000', '#c000c0', '#c00000', '#0000c0'].forEach((c, i) => { x.fillStyle = c; x.fillRect((i / 7) * w, 0, w / 7 + 1, h * 0.68); });
      ['#0000c0', '#131313', '#c000c0', '#131313', '#00c0c0', '#131313', '#c0c0c0'].forEach((c, i) => { x.fillStyle = c; x.fillRect((i / 7) * w, h * 0.68, w / 7 + 1, h * 0.08); });
      x.fillStyle = '#101010'; x.fillRect(0, h * 0.76, w, h * 0.24);
      x.save(); const fr = Math.floor(u * 30); for (let i = 0; i < 300; i++) { x.fillStyle = rnd(i + fr) > 0.5 ? 'rgba(255,255,255,.45)' : 'rgba(0,0,0,.45)'; x.fillRect(rnd(i * 3 + fr) * w, rnd(i * 7 + fr) * h, 4 * s, 3 * s); } x.restore();
      x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(0, 0, w, h);
    } else if (bg === 'kleur') { x.fillStyle = /^#[0-9a-f]{6}$/i.test(A.bgc || '') ? A.bgc : '#1d3557'; x.fillRect(0, 0, w, h); }
  }
  function star(x, cx, cy, r0, r1, n, rot) { x.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + (i / (n * 2)) * Math.PI * 2, r = i % 2 ? r0 : r1; x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.closePath(); }
  /* één regel tekenen; k = seconden sinds deze regel begon */
  function myRow(x, w, h, u, r, l, k, rowsOfLine) {
    const s = h / 1080, col = myCol(l.c), cx = w / 2, y = r.y, sz = r.size, fx = l.fx || 'pop', n = r.n || 1;
    const dt = tDt(n) * (fx === 'stuiter' ? 1.2 : 1), dark = col === INK ? 'rgba(0,0,0,.25)' : undefined;
    if (k <= 0) return;
    if (fx === 'pop') { const q = eBack(seg(k, 0, 0.5)); if (q > 0) slab(x, r.s, cx, y, sz, col, { s: lerp(1.6, 1, q) * q, r: -0.02, dc: dark }); }
    else if (fx === 'klap') {
      const q = seg(k, 0, 0.25), hit = k - 0.25; if (q <= 0) return;
      if (hit > 0 && r === rowsOfLine[0]) { const g = eBack(seg(hit, 0, 0.3)), ry = (rowsOfLine[rowsOfLine.length - 1].y - rowsOfLine[0].y) / 2 + y;
        x.save(); star(x, cx, ry, (sz * 1.1 + (rowsOfLine.length - 1) * sz * 0.5) * g, (sz * 1.8 + (rowsOfLine.length - 1) * sz * 0.6) * g, 14, 0.1); x.fillStyle = col === GOLD ? '#fff3c4' : GOLD; x.globalAlpha = 0.9; x.fill(); x.restore(); }
      slab(x, r.s, cx, y, sz, col, { s: lerp(5, 1, eOut(q)) * (hit > 0 ? 1 + 0.08 * Math.exp(-hit * 8) * Math.sin(hit * 40) : 1), r: -0.06, dc: dark });
      x.globalAlpha = 1;
    } else if (fx === 'typ' || fx === 'letter' || fx === 'stuiter' || fx === 'wind') {
      const base = (rowsOfLine.indexOf(r) ? rowsOfLine.slice(0, rowsOfLine.indexOf(r)).reduce((a, q) => a + q.ch.filter((c) => c.i >= 0).length, 0) : 0);
      let last = null;
      for (const c of r.ch) { if (c.i < 0) continue; const ci = c.i, kk = k - ci * dt; if (kk <= 0) continue; last = c;
        if (fx === 'typ') slab(x, c.c, cx + c.x, y, sz, col, { dc: dark, depth: 0.04 });
        else if (fx === 'letter') { const q = eBack(seg(kk, 0, 0.35)); if (q > 0) slab(x, c.c, cx + c.x, y - (k > n * dt + 0.8 ? Math.abs(Math.sin(u * 5 - ci * 0.5)) * 12 * s : 0), sz, col, { s: q, dc: dark }); }
        else if (fx === 'stuiter') { const fall = 0.35, yy = kk < fall ? -h * 0.7 * (1 - (kk / fall) ** 2) : -Math.abs(Math.sin((kk - fall) * 9)) * h * 0.12 * Math.exp(-(kk - fall) * 3.2), sq = kk > fall ? 1 + 0.25 * Math.exp(-(kk - fall) * 9) : 1;
          x.save(); x.translate(cx + c.x, y + yy + sz * 0.4); x.scale(sq, 1 / sq); slab(x, c.c, 0, -sz * 0.4, sz, col, { dc: dark }); x.restore(); }
        else { const q = eOut(seg(kk, 0, 0.9)); slab(x, c.c, lerp(w + sz * 2 + ci * 30 * s, cx + c.x, q), y + Math.sin((1 - q) * 9 + ci) * h * 0.12 * (1 - q), sz, col, { r: (1 - q) * 6 * (rnd(ci + base) > 0.5 ? 1 : -1) + (q >= 1 ? Math.sin(u * 3 + ci) * 0.05 : 0), dc: dark }); }
      }
      if (fx === 'typ') { const done = k > n * dt + 0.1, isLast = r === rowsOfLine[rowsOfLine.length - 1] || !rowsOfLine.slice(rowsOfLine.indexOf(r) + 1).some((q) => q.ch.some((c) => c.i >= 0 && k - c.i * dt > 0));
        if (last && isLast && (!done || Math.sin(u * 7) > 0)) { x.fillStyle = col; x.fillRect(cx + last.x + sz * 0.4, y - sz * 0.45, sz * 0.08, sz * 0.9); } }
    } else if (fx === 'val') { const q = seg(k, 0, 0.7), b = q < 1 ? 1 - Math.abs(Math.cos(q * Math.PI * 1.5)) * (1 - q) : 1; slab(x, r.s, cx, lerp(-h * 0.3, y, q < 0.45 ? (q / 0.45) ** 2 : b), sz, col, { dc: dark }); }
    else if (fx === 'zoom') { const q = eOut(seg(k, 0, 0.8)); if (q > 0) { x.save(); x.globalAlpha *= clamp(q * 2, 0, 1); slab(x, r.s, cx, y, sz, col, { s: q * (1 + Math.max(0, k - 0.8) * 0.04), dc: dark }); x.restore(); } }
    else if (fx === 'zak') { const q = eOut(seg(k, 0, 0.4)), sag = eInOut(seg(k, 0.9, 2.4)); x.save(); x.globalAlpha *= q; slab(x, r.s, cx, y + sag * sz * 0.5, sz, col, { r: sag * 0.22, s: 1 - sag * 0.12, dc: dark }); x.restore(); }
    else if (fx === 'neon') {
      const fl = k < 0.7 ? (rnd(Math.floor(k * 22) + r.li * 31) > 0.45 ? 1 : 0.15) : rnd(Math.floor(u * 9) + r.li * 7) > 0.985 ? 0.3 : 1;
      x.save(); x.font = `700 ${sz}px "IBM Plex Sans Condensed", ${SLAB}`; x.letterSpacing = `${sz * 0.03}px`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.globalAlpha *= fl; x.shadowColor = col; x.lineJoin = 'round';
      for (const [bl, lw] of [[60, 10], [30, 6], [12, 3]]) { x.shadowBlur = bl * s; x.strokeStyle = col; x.lineWidth = lw * s; x.strokeText(r.s, cx, y, w * 0.9); }
      x.shadowBlur = 8 * s; x.fillStyle = '#fffaff'; x.fillText(r.s, cx, y, w * 0.9); x.restore();
    }
  }
  SC.eigen = (x, w, h, t, st, u) => {
    const A = st.myA && typeof st.myA === 'object' ? st.myA : { L: [{ t: 'Eigen animatie', fx: 'pop', c: 'rood', z: 'l', at: 0 }] }, s = h / 1080, X = A.x || {};
    myBg(x, w, h, t, A, u);
    const { L, rows } = myLayout(x, w, h, A), at = (l) => Math.max(0, +l.at || 0), hits = L.map(at), ends = L.map((l) => at(l) + myInDur(l)), endAll = ends.length ? Math.max(...ends) : 0.5;
    if (X.spot) { const g = x.createRadialGradient(w / 2 + Math.sin(u * 0.9) * w * 0.25, h / 2, h * 0.1, w / 2, h / 2, h * 0.8); g.addColorStop(0, 'rgba(255,250,220,.0)'); g.addColorStop(0.5, 'rgba(0,0,0,.35)'); g.addColorStop(1, 'rgba(0,0,0,.75)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
    if (X.vuurwerk) fireworks(x, w, h, t, clamp((u - endAll + 0.3) * 1.5, 0, 1));
    if (X.struik) { const q = seg(u, 0.2, Math.max(3, (+A.d || 6) - 0.8)), tx = lerp(-0.15, 1.15, q) * w, ty = h * 0.86 - Math.abs(Math.sin(q * 14)) * 70 * s, r = 70 * s;
      x.save(); x.translate(tx, ty); x.rotate(q * 22); x.strokeStyle = '#8a5a2b'; x.lineWidth = 4 * s;
      for (let i = 0; i < 26; i++) { x.beginPath(); const a0 = rnd(i) * 7, a1 = a0 + 1.5 + rnd(i + 1) * 2, rr = r * (0.4 + rnd(i + 2) * 0.6); x.ellipse(0, 0, rr, rr * (0.5 + rnd(i + 3) * 0.5), rnd(i + 4) * 3, a0, a1); x.stroke(); }
      x.restore(); }
    if (X.krekels) [[0.8, 0.2, 0.18], [1.7, 0.78, 0.22], [2.6, 0.3, 0.86], [3.4, 0.72, 0.84]].forEach(([at0, px, py]) => { const k = seg(u, at0, at0 + 0.15) * (1 - seg(u, at0 + 0.9, at0 + 1.1)); if (k <= 0) return;
      x.save(); x.globalAlpha = k; x.font = `italic 700 ${56 * s}px "IBM Plex Sans Condensed", sans-serif`; x.textAlign = 'center'; x.fillStyle = ['donker', 'neon', 'nacht', 'regen', 'testbeeld', 'kleur'].includes(A.bg) ? '#f1e3d3' : '#5a3c1c'; x.fillText('krik… krik…', px * w + Math.sin(u * 40) * 2 * s, py * h); x.restore(); });
    /* schudden bij elke regel die binnenkomt */
    if (X.schud) { const sh = hits.reduce((a, h0, i) => { const hh = h0 + (L[i].fx === 'klap' ? 0.25 : 0.1); return Math.max(a, u > hh ? Math.exp(-(u - hh) * 9) : 0); }, 0) * 20 * s; if (sh > 0.3) x.translate(Math.sin(u * 90) * sh, Math.cos(u * 77) * sh); }
    else { const kl = hits.reduce((a, h0, i) => (L[i].fx === 'klap' && u > h0 + 0.25 ? Math.max(a, Math.exp(-(u - h0 - 0.25) * 9)) : a), 0) * 16 * s; if (kl > 0.3) x.translate(Math.sin(u * 90) * kl, Math.cos(u * 77) * kl); }
    L.forEach((l, li) => { const rl = rows.filter((r) => r.li === li); rl.forEach((r) => { x.save(); myRow(x, w, h, u, r, l, u - at(l), rl); x.restore(); }); });
    if (X.confetti) { const tb = st.t0 + (endAll + 0.1) * 1000; burst(x, w, h, t, tb, 110, 0, h, -1.0, 91); burst(x, w, h, t, tb, 110, w, h, -Math.PI + 1.0, 92); if (u > endAll + 0.8) rain(x, w, h, t, 40); }
    if (X.flits) { const fl = hits.reduce((a, h0, i) => { const hh = h0 + (L[i].fx === 'klap' ? 0.25 : 0); return Math.max(a, u > hh ? Math.exp(-(u - hh) * 8) : 0); }, 0); if (fl > 0.01) { x.fillStyle = `rgba(255,255,255,${fl * 0.7})`; x.fillRect(-w, -h, w * 3, h * 3); } }
  };
  /* Jeugraad als paparazzi: een fotorolletje schuift tik-voor-tik door, bij elke KLIK ontwikkelt een vakje zich van negatief naar foto, het laatste vakje is DE JEUGRAAD */
  function papaIcon(x, kind, sz) { /* klein plaatje in een vakje, gecentreerd, sz = breedte van het vak */
    x.save(); const q = sz / 260; x.scale(q, q); x.fillStyle = GOLD; x.strokeStyle = GOLD; x.lineWidth = 10;
    if (kind === 0) { rrect(x, -60, -30, 120, 80, 12); x.fill(); x.fillRect(-30, -48, 40, 22); x.fillStyle = '#2b3550'; x.beginPath(); x.arc(0, 10, 28, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(-8, 2, 8, 0, 7); x.fill(); }
    else if (kind === 1) { for (const dx of [-38, 38]) { x.beginPath(); x.arc(dx, 15, 34, 0, 7); x.fill(); x.fillRect(dx - 22, -45, 44, 55); } x.fillRect(-14, -20, 28, 30); x.fillStyle = '#9fd0ff'; for (const dx of [-38, 38]) { x.beginPath(); x.arc(dx, 15, 18, 0, 7); x.fill(); } }
    else if (kind === 2) { x.beginPath(); x.moveTo(15, -70); x.lineTo(-30, 10); x.lineTo(5, 10); x.lineTo(-15, 70); x.lineTo(40, -15); x.lineTo(5, -15); x.closePath(); x.fill(); }
    else if (kind === 3) { x.fillStyle = '#1a1420'; x.beginPath(); x.arc(0, -30, 38, 0, 7); x.fill(); x.beginPath(); x.ellipse(0, 70, 70, 60, 0, Math.PI, 0); x.fill(); x.fillStyle = GOLD; x.font = font(56); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', 0, -26); }
    else { x.beginPath(); x.ellipse(0, 0, 80, 44, 0, 0, 7); x.fill(); x.fillStyle = '#2b3550'; x.beginPath(); x.arc(0, 0, 30, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(-10, -10, 9, 0, 7); x.fill(); }
    x.restore();
  }
  const PAPA = [['KLIK!', '#3b5b8a', '#1d2540', 0], ['GESPOT!', '#6a3a5a', '#2a1426', 1], ['FLITS!', '#8a5a2a', '#3a2010', 2], ['WIE IS DAT?', '#2f6a4a', '#10281c', 3], ['WIJ ZIEN ALLES', '#7a2a2a', '#2a0e0e', 4]];
  /* vakjes: alleen die met een eigen foto (op volgorde); zonder foto's de 5 getekende */
  function papaAll(st) {
    const P = Array.isArray(st.papa) ? st.papa : [], ph = P.map((q, i) => ({ q, i })).filter((o) => o.q && o.q.img);
    if (ph.length) return ph.map((o, j) => ({ img: o.q.img, slot: o.i, cap: String(o.q.cap || '').trim() || PAPA[j % 5][0], c: PAPA[j % 5] }));
    return PAPA.map((c, j) => ({ img: '', slot: j, cap: String(P[j]?.cap || '').trim() || c[0], c }));
  }
  /* zelf kiezen wie komt: st.pps = [[tijd, vakje], ...], vakje -1 = DE JEUGRAAD (slot) */
  const papaPicks = (st) => (st.ppman && Array.isArray(st.pps) ? st.pps.filter((q) => Array.isArray(q)) : null);
  function papaList(st) {
    const A = papaAll(st), pk = papaPicks(st); if (!pk) return A;
    return pk.filter((q) => q[1] >= 0).map((q) => A.find((o) => o.slot === q[1])).filter(Boolean);
  }
  const papaFin = (st) => { const pk = papaPicks(st); return !pk || (pk.length > 0 && pk[pk.length - 1][1] === -1); };
  /* tijden: met veel foto's tikt het rolletje sneller door */
  function papaT(st) { const N = papaList(st).length, step = st.ppman ? 0.9 : N <= 5 ? 0.5 : N <= 8 ? 0.4 : 0.3, at = (i) => 0.85 + i * step; return { N, step, at, mv: Math.min(0.32, step * 0.62), last: at(N), dur: at(N) + 3.6 }; }
  /* zelf tikken: elke tik = volgend vakje (de laatste tik = DE JEUGRAAD); tussen de tikken wacht het rolletje */
  function papaU(st, t, real) {
    const T = papaT(st), taps = (papaPicks(st) || []).map((q) => +q[0] || 0), n = taps.length, hold = (k) => T.at(k) - T.mv - 0.02;
    if (!n) return Math.min(real, hold(0));
    if (!papaFin(st)) return hold(n - 1) + clamp((t - taps[n - 1]) / 1000, 0, T.mv + 0.54); /* doorschuiven, KLIK en helemaal ontwikkelen; dan wachten op de volgende */
    return hold(n - 1) + Math.max(0, (t - taps[n - 1]) / 1000);
  }
  SC.paparazzi = (x, w, h, t, st, u) => {
    const s = h / 1080, cx = w / 2, LST = papaList(st), T = papaT(st), N = T.N, papaAt = T.at, LAST = T.last, mv = T.mv, FIN = papaFin(st), MAN = !!papaPicks(st);
    /* donkere doka met rood lampje */
    x.fillStyle = '#0d080c'; x.fillRect(0, 0, w, h);
    const gl = x.createRadialGradient(w * 0.5, -h * 0.1, 0, w * 0.5, -h * 0.1, h * 1.1); gl.addColorStop(0, 'rgba(190,30,30,.35)'); gl.addColorStop(1, 'rgba(190,30,30,0)'); x.fillStyle = gl; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 50; i++) { x.fillStyle = `rgba(255,220,200,${0.04 + rnd(i) * 0.06})`; const px = (rnd(i + 1) * w + u * 8 * s * (rnd(i + 2) - 0.5)) % w, py = (rnd(i + 3) * h + u * 14 * s) % h; x.fillRect(px, py, 3 * s, 3 * s); }
    /* positie van de film: schuift eerst in beeld, dan per vakje een tik verder */
    let p = -3 + 2 * eOut(seg(u, 0, 0.55)); for (let i = 0; i <= N; i++) p += eInOut(seg(u, papaAt(i) - mv, papaAt(i)));
    const Z = eInOut(seg(u, LAST + 0.25, LAST + 1.0)), sc = 1 + Z * 0.7, cy = h * (0.52 - Z * 0.08);
    const fh = h * 0.36, fw = fh * 1.38, gap = fh * 0.14, step = fw + gap, sh = fh * 1.5;
    x.save(); x.translate(cx, cy); x.scale(sc, sc); x.translate(-cx, -cy);
    /* filmstrook */
    const y0 = cy - sh / 2; x.fillStyle = '#2a170c'; x.fillRect(-w, y0, w * 3, sh);
    x.fillStyle = 'rgba(255,170,90,.08)'; x.fillRect(-w, y0, w * 3, sh * 0.06);
    const hw = fh * 0.1, hh = fh * 0.075, hs = step / 6, off = ((-p * step) % hs + hs) % hs;
    x.fillStyle = '#0d080c'; for (let X = -w + off; X < w * 2; X += hs) { rrect(x, X, y0 + sh * 0.05, hw, hh, 3 * s); x.fill(); rrect(x, X, y0 + sh - sh * 0.05 - hh, hw, hh, 3 * s); x.fill(); }
    x.font = `700 ${fh * 0.07}px "IBM Plex Sans Condensed", sans-serif`; x.textBaseline = 'middle'; x.textAlign = 'center';
    for (let i = -3; i <= (FIN ? N : N + 3); i++) {
      const X = cx + (i - p) * step; if (X < -step * 2 || X > w + step * 2) continue;
      x.fillStyle = '#e07b2e'; x.fillText(i < 0 ? 'KODAK BAEK 400' : i === N && FIN ? '▶ ★' : `▶ ${i + 1}`, X, y0 + sh * 0.5 + fh * 0.5 + (sh - fh) * 0.22 - fh * 0.06);
      const fx = X - fw / 2, fy = cy - fh / 2;
      if (i < 0 || (i >= N && !FIN)) { x.fillStyle = '#120a06'; x.fillRect(fx, fy, fw, fh); continue; }
      const dev = seg(u, papaAt(i), papaAt(i) + 0.45);
      x.save(); x.beginPath(); x.rect(fx, fy, fw, fh); x.clip();
      if (i < N) {
        const it = LST[i], [, c1, c2, kind] = it.c, cap = it.cap, g = x.createLinearGradient(0, fy, 0, fy + fh); g.addColorStop(0, c1); g.addColorStop(1, c2); x.fillStyle = g; x.fillRect(fx, fy, fw, fh);
        const ZA = window.ZaalAnim, im = it.img && ZA && ZA.papaImg ? ZA.papaImg(it.slot, it.img) : null;
        if (im && im.naturalWidth) { /* eigen foto: vak vullen, iets naar boven zodat hoofden erin blijven */
          const k = Math.max(fw / im.naturalWidth, fh / im.naturalHeight), dw = im.naturalWidth * k, dh = im.naturalHeight * k;
          x.drawImage(im, X - dw / 2, fy + (fh - dh) * 0.3, dw, dh);
          const gb = x.createLinearGradient(0, fy + fh * 0.65, 0, fy + fh); gb.addColorStop(0, 'rgba(0,0,0,0)'); gb.addColorStop(1, 'rgba(0,0,0,.75)'); x.fillStyle = gb; x.fillRect(fx, fy + fh * 0.6, fw, fh * 0.4);
        } else { x.save(); x.translate(X, fy + fh * 0.44); papaIcon(x, kind, fw); x.restore(); }
        x.fillStyle = '#fff'; x.font = `italic 700 ${fh * (im ? 0.16 : 0.12)}px "IBM Plex Sans Condensed", sans-serif`; x.fillText(cap, X, fy + fh * 0.86, fw * 0.92);
      } else {
        const g = x.createLinearGradient(0, fy, 0, fy + fh); g.addColorStop(0, '#fff4d6'); g.addColorStop(1, '#f2c98a'); x.fillStyle = g; x.fillRect(fx, fy, fw, fh);
        x.save(); x.translate(X, fy + fh * 0.5); x.globalAlpha = 0.25; for (let r = 0; r < 16; r++) { x.rotate(Math.PI / 8); x.fillStyle = r % 2 ? GOLD : '#fff'; x.beginPath(); x.moveTo(0, 0); x.lineTo(fw, -fw * 0.2); x.lineTo(fw, fw * 0.2); x.fill(); } x.restore();
        slab(x, 'DE', X, fy + fh * 0.26, fh * 0.17, R, { max: fw * 0.85, depth: 0.05 });
        slab(x, 'JEUGRAAD', X, fy + fh * 0.58, fh * 0.3, R, { max: fw * 0.9, s: 1 + 0.03 * Math.sin(u * 4) * dev });
      }
      /* negatief tot de flits: omgekeerde kleuren en oranje waas */
      if (dev < 1) { x.globalCompositeOperation = 'difference'; x.fillStyle = `rgba(255,255,255,${1 - dev})`; x.fillRect(fx, fy, fw, fh); x.globalCompositeOperation = 'multiply'; x.fillStyle = `rgba(232,150,90,${1 - dev})`; x.fillRect(fx, fy, fw, fh); x.globalCompositeOperation = 'source-over'; }
      const fl = 1 - seg(u, papaAt(i), papaAt(i) + 0.25); if (u >= papaAt(i) && fl > 0) { x.fillStyle = `rgba(255,255,255,${fl})`; x.fillRect(fx, fy, fw, fh); }
      x.restore();
      /* buiten de middelste vakjes wat donkerder */
      const dk = Math.min(0.65, Math.abs(X - cx) / step * 0.35 + Z * 0.4 * Math.min(1, Math.abs(i - N))); if (dk > 0.02) { x.fillStyle = `rgba(13,8,12,${dk})`; x.fillRect(fx - 2, fy - 2, fw + 4, fh + 4); }
    }
    x.restore();
    /* teller zoals op een camera */
    const shot = [...Array(N + 1).keys()].filter((i) => u >= papaAt(i)).length;
    x.save(); x.fillStyle = '#e07b2e'; x.font = `700 ${40 * s}px "IBM Plex Sans Condensed", sans-serif`; x.textAlign = 'right'; x.textBaseline = 'middle'; x.globalAlpha = 1 - Z;
    x.fillText(`${shot ? '● ' : ''}${shot} / ${MAN ? papaAll(st).length + 1 : N + 1}`, w - 60 * s, 70 * s);
    x.textAlign = 'left'; x.fillText('KODAK BAEK 400', 60 * s, 70 * s); x.restore();
    /* bovenschrift en lint */
    const k0 = eOut(seg(u, 0.2, 0.7)) * (1 - Z); if (k0 > 0) { x.save(); x.globalAlpha = k0; slab(x, 'DE PAPARAZZI VAN BAEK', cx, h * 0.17, h * 0.07, GOLD, { max: w * 0.8, dc: '#7a4a05' }); x.restore(); }
    const k2 = eBack(seg(u, LAST + 0.9, LAST + 1.4));
    if (k2 > 0) { const bw = Math.min(w * 0.62, 780 * s), bh = 80 * s, by = h * 0.88 - bh / 2 + (1 - k2) * 40 * s; x.save(); x.globalAlpha = Math.min(1, k2);
      x.fillStyle = R; x.beginPath(); x.moveTo(cx - bw / 2 - 30 * s, by); x.lineTo(cx + bw / 2 + 30 * s, by); x.lineTo(cx + bw / 2, by + bh / 2); x.lineTo(cx + bw / 2 + 30 * s, by + bh); x.lineTo(cx - bw / 2 - 30 * s, by + bh); x.lineTo(cx - bw / 2, by + bh / 2); x.closePath(); x.fill();
      x.fillStyle = '#fff'; x.font = `700 ${46 * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${6 * s}px`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('DE PAPARAZZI VAN BAEK', cx, by + bh / 2 + 2 * s, bw * 0.95); x.restore(); }
    /* flitsen over het hele beeld */
    for (let i = 0; i <= N; i++) { const d = u - papaAt(i), a = i === N ? 0.9 : 0.28; if (d >= 0 && d < 0.3) { x.fillStyle = `rgba(255,255,255,${a * (1 - d / 0.3)})`; x.fillRect(0, 0, w, h); } }
    for (const fa of [LAST + 1.8, LAST + 2.6, LAST + 3.3]) { const d = u - fa; if (d > 0 && d < 0.15) { x.fillStyle = `rgba(255,255,255,${0.35 * (1 - d / 0.15)})`; x.fillRect(0, 0, w, h); } }
    vignette(x, w, h, 0.55);
  };
  /* intro-film: speelt intro.mp4 af en loopt daarna naadloos door in het levende logo */
  const INTRO_LEN = 6.5;
  let vid = null;
  /* stil voorbeeld (tijdens het slepen aan de balk): ZaalAnim.stil = het bevroren moment. De film staat dan stil op precies die plek; ZaalAnim.bezig = beeld nog onderweg */
  const stilOp = () => (window.ZaalAnim && ZaalAnim.stil) || 0;
  function stilZet(v, q) {
    v.muted = true; if (v.readyState < 1) { ZaalAnim.bezig = true; return; }
    if (!v.__wak && !v.currentTime) { v.__wak = 1; const p = v.play(); if (p && p.catch) p.catch(() => {}); }
    if (!v.paused) v.pause();
    if (!v.seeking && Math.abs(v.currentTime - q) > 0.05) v.currentTime = q;
    if (v.seeking || v.readyState < 2) ZaalAnim.bezig = true;
  }
  function introVid(t0) {
    if (!vid) {
      vid = document.createElement('video'); vid.src = 'intro.mp4'; vid.playsInline = true; vid.preload = 'auto'; vid.setAttribute('playsinline', '');
      vid.addEventListener('loadedmetadata', () => { vid.dataset.ok = '1'; });
    }
    if (stilOp()) { vid.dataset.t0 = ''; stilZet(vid, clamp((stilOp() - t0) / 1000, 0, INTRO_LEN)); return vid; }
    if (vid.dataset.t0 !== String(t0)) {
      vid.dataset.t0 = String(t0);
      try { vid.currentTime = Math.max(0, (Date.now() - t0) / 1000); } catch (e) { /* */ }
      vid.muted = !!window.__animStil;
      const p = vid.play(); if (p && p.catch) p.catch(() => { vid.muted = true; vid.play().catch(() => {}); });
    }
    return vid;
  }
  function stopIntro() { if (vid && !vid.paused) vid.pause(); if (vid) vid.dataset.t0 = ''; }
  SC.intro = (x, w, h, t, st, u) => {
    if (u < INTRO_LEN + 0.2) {
      const v = introVid(st.t0);
      { const vm = !!(window.RegieSfx && window.RegieSfx.isMuted && window.RegieSfx.isMuted('intro')); if (v.volume !== (vm ? 0 : 1)) v.volume = vm ? 0 : 1; }
      if (v.readyState >= 2 && v.videoWidth) {
        const vw = v.videoWidth, vh = v.videoHeight, sc = Math.max(h / vh, 0), dw = vw * sc, dh = vh * sc;
        x.drawImage(v, (w - dw) / 2, (h - dh) / 2, dw, dh);
        /* zachte randen zodat het vierkante filmpje opgaat in de achtergrond */
        const fw = w * 0.06, ex = (w - dw) / 2;
        if (ex > 0) {
          let g = x.createLinearGradient(ex, 0, ex + fw, 0); g.addColorStop(0, 'rgba(251,240,220,1)'); g.addColorStop(1, 'rgba(251,240,220,0)'); x.fillStyle = g; x.fillRect(ex - 1, 0, fw + 1, h);
          g = x.createLinearGradient(ex + dw, 0, ex + dw - fw, 0); g.addColorStop(0, 'rgba(251,240,220,1)'); g.addColorStop(1, 'rgba(251,240,220,0)'); x.fillStyle = g; x.fillRect(ex + dw - fw, 0, fw + 1, h);
        }
      }
    }
    const k = seg(u, INTRO_LEN - 0.5, INTRO_LEN);
    if (k > 0) { x.save(); x.globalAlpha *= k; if (k < 1) bg(x, w, h, t); SC.logo(x, w, h, t, st, u); x.restore(); }
  };

  /* ---------- eigen decor per animatie (lucht, silhouet onderin, bewegende details) ---------- */
  const SIL2 = {
    /* Limburg-panorama: ruïne Valkenburg, stadhuis Venlo, Grote Kerk Sittard, Sint-Jan Maastricht, kerk Baek */
    limburg: (g, b) => {
      b.hill(120, 640, 360, 930); g.fill(); g.beginPath(); g.moveTo(300, 935); g.lineTo(300, 880); b.jag(300, 420, 880, 16, 5); g.lineTo(420, 935); g.closePath(); b.rect(330, 840, 370, 900);
      b.rect(640, 960, 860, 1080); b.step(710, 790, 960, 900, 2); for (const cx of [665, 835]) { b.rect(cx - 18, 905, cx + 18, 960); b.spire(cx, 30, 905, 840); }
      b.rect(940, 860, 1000, 1080); b.spire(970, 64, 860, 760); b.rect(1000, 980, 1120, 1080); b.gable(1000, 1120, 980, 945);
      b.rect(1220, 820, 1290, 1080); b.rect(1230, 760, 1280, 820); b.spire(1255, 40, 760, 680); b.rect(1290, 990, 1400, 1080);
      b.rect(1500, 830, 1560, 1080); b.rect(1497, 820, 1563, 832); b.poly(1495, 821, 1530, 793, 1565, 821); b.rect(1529, 776, 1531, 795); b.rect(1380, 980, 1500, 1080); b.gable(1380, 1500, 980, 942);
      [[460, 1000], [520, 990], [1130, 1000], [1410, 995], [1720, 1000], [1780, 990]].forEach(([x0, y0]) => { b.rect(x0, y0, x0 + 50, 1080); b.gable(x0 - 2, x0 + 52, y0, y0 - 30); });
      g.fill();
    },
    /* Den Haag vanaf de Hofvijver: achter de torens van het centrum (Strijkijzer, Hoftoren, Castalia, De Kroon, Grote Kerk, New Babylon),
       vooraan het Binnenhof met de Ridderzaal, het Torentje en het Mauritshuis aan de Hofvijver */
    denhaag: (g, b) => {
      const R = (x0, y0, x1, y1) => g.rect(x0, y0, x1 - x0, y1 - y0);
      const P = (...p) => { g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); };
      const front = () => {
        // Binnenhof-vleugels links en rechts van de Ridderzaal, met dakkapellen
        R(560, 905, 830, 1000); P(560, 905, 580, 880, 810, 880, 830, 905); for (let x = 600; x < 800; x += 50) { R(x, 862, x + 18, 882); P(x - 3, 862, x + 9, 850, x + 21, 862); }
        R(1050, 900, 1300, 1000); b.step(1060, 1140, 900, 846, 3); b.step(1200, 1290, 900, 850, 3); R(1140, 885, 1200, 900);
        // Ridderzaal: hoge puntgevel, twee ronde torentjes met spitse hoedjes
        R(840, 850, 1040, 1000); P(840, 850, 940, 728, 1040, 850);
        for (const cx of [838, 1042]) { R(cx - 17, 790, cx + 17, 1000); P(cx - 20, 790, cx, 718, cx + 20, 790); }
        R(936, 712, 944, 732);
        // Het Torentje: achtkantig met koepeldakje en lantaarntje
        R(1328, 905, 1384, 1000); P(1322, 905, 1326, 890, 1386, 890, 1390, 905); g.moveTo(1328, 890); g.quadraticCurveTo(1356, 840, 1384, 890); g.closePath(); R(1350, 836, 1362, 852); P(1348, 836, 1356, 818, 1364, 836);
        // Mauritshuis: vierkant klassiek blok met schilddak en schoorstenen
        R(1420, 880, 1610, 1000); P(1412, 880, 1440, 848, 1590, 848, 1618, 880); R(1460, 830, 1472, 850); R(1558, 830, 1570, 850); P(1488, 880, 1515, 862, 1542, 880);
        // lage huizen tot de randen
        R(0, 935, 560, 1000); R(1290, 935, 1430, 1000); R(1610, 925, 1920, 1000);
        for (const [x0, top] of [[20, 905], [90, 915], [170, 900], [250, 912], [330, 905], [410, 915], [480, 902], [1630, 900], [1700, 910], [1840, 905]]) b.gable(x0, x0 + 64, 936, top);
      };
      // achter: de torens van het centrum
      R(70, 440, 150, 1000); g.moveTo(70, 440); g.quadraticCurveTo(110, 410, 150, 440); g.closePath();          // Strijkijzer (rond kopje)
      R(190, 420, 262, 1000); P(190, 420, 200, 405, 252, 405, 262, 420); P(208, 405, 226, 380, 244, 405); R(224, 360, 228, 382); // Hoftoren
      R(298, 570, 352, 1000); P(296, 570, 325, 470, 354, 570); R(368, 570, 422, 1000); P(366, 570, 395, 470, 424, 570); R(352, 640, 368, 1000); // Castalia
      R(470, 490, 548, 1000); P(466, 490, 470, 470, 482, 490, 494, 462, 509, 490, 524, 462, 536, 490, 548, 470, 552, 490);                   // De Kroon
      R(1680, 640, 1740, 1000); P(1676, 640, 1684, 610, 1736, 610, 1744, 640); R(1690, 560, 1730, 612); g.moveTo(1690, 560); g.quadraticCurveTo(1710, 520, 1730, 560); g.closePath(); R(1707, 500, 1713, 530); // Grote Kerk
      R(1780, 470, 1860, 1000); P(1780, 470, 1860, 430, 1860, 470);                                                // New Babylon (schuin dak)
      R(1240, 640, 1310, 900); R(600, 700, 660, 880); R(1460, 690, 1520, 850);                                      // kantoren erachter
      front();
      R(0, 1000, 1920, 1006);
      g.fill();
      // ramen en gevelopeningen uitsparen
      g.globalCompositeOperation = 'destination-out'; g.beginPath();
      const grid = (x0, x1, y0, y1, dx, dy, ww, wh) => { for (let y = y0; y + wh <= y1; y += dy) for (let x = x0; x + ww <= x1; x += dx) R(x, y, x + ww, y + wh); };
      grid(80, 142, 460, 990, 14, 20, 6, 11); grid(198, 256, 432, 990, 13, 18, 5, 10); grid(306, 346, 585, 990, 12, 22, 5, 12); grid(376, 416, 585, 990, 12, 22, 5, 12);
      grid(478, 542, 505, 990, 12, 18, 5, 10); grid(1788, 1854, 488, 990, 13, 19, 6, 11); grid(1248, 1304, 650, 895, 12, 18, 5, 10); grid(606, 656, 710, 875, 12, 18, 5, 9); grid(1466, 1516, 700, 845, 12, 18, 5, 9);
      grid(1426, 1606, 892, 990, 22, 34, 9, 20); for (let x = 1696; x < 1730; x += 14) R(x, 572, x + 6, 600);
      g.moveTo(966, 820); g.arc(940, 820, 26, 0, 7); g.moveTo(918, 1000); g.lineTo(918, 950); g.arc(940, 950, 22, Math.PI, 0); g.lineTo(962, 1000); g.closePath();
      for (const cx of [838, 1042]) for (let y = 810; y < 980; y += 40) R(cx - 4, y, cx + 4, y + 16);
      grid(860, 1030, 880, 940, 24, 60, 8, 34); grid(575, 825, 920, 990, 26, 32, 9, 16); grid(1065, 1295, 915, 990, 26, 32, 9, 16); grid(1336, 1380, 918, 990, 16, 30, 7, 16);
      g.fill(); g.globalCompositeOperation = 'source-over';
      g.beginPath();
    },
    /* kermis: tent en draaimolen (het reuzenrad draait apart) */
    kermis: (g, b) => {
      g.moveTo(180, 1080); g.lineTo(180, 960); g.lineTo(330, 860); g.lineTo(480, 960); g.lineTo(480, 1080); g.closePath(); b.rect(326, 820, 334, 862);
      b.rect(1380, 950, 1700, 1080); g.moveTo(1360, 950); g.quadraticCurveTo(1540, 830, 1720, 950); g.closePath(); b.rect(1536, 800, 1544, 850);
      b.rect(560, 1000, 760, 1080); b.gable(560, 760, 1000, 970); b.rect(1780, 990, 1900, 1080);
      g.fill();
    },
  };
  const silCache2 = {};
  function sil2(x, w, h, key, col, alpha, rise, fadeMid) {
    const ck = key + col + w + 'x' + h + (fadeMid ? 'f' : '');
    let c = silCache2[ck];
    if (!c) {
      const s = h / 1080, ox = (w - 1920 * s) / 2;
      c = document.createElement('canvas'); c.width = w; c.height = Math.round(h * 0.68);
      const g = c.getContext('2d'); g.translate(ox, c.height - h); g.scale(s, s); g.fillStyle = col; g.beginPath();
      if (SIL2[key]) SIL2[key](g, B(g)); else SIL[key](g, B2(g));
      if (key === 4) { /* verkeerstoren: de glazen kanzel brandt licht (vooral 's avonds mooi) */
        const C = 1455, bb = B2(g); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(175,240,225,.34)'; g.beginPath();
        for (const [a0, a1] of [[-57, -47], [-45, -28], [-26, 0.5], [2.5, 27], [29, 48.5], [50.5, 57]]) bb.poly(C + a0 * 0.97, 785, C + a0, 768, C + a0 * 0.86, 747, C + a1 * 0.86, 747, C + a1, 768, C + a1 * 0.97, 785);
        for (let i = -4; i < 4; i++) bb.rect(C + i * 11.5 + 1, 740, C + i * 11.5 + 10.5, 744.5);
        g.fill(); g.globalCompositeOperation = 'source-over'; }
      g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,240,200,.25)';
      for (let i = 0; i < 220; i++) g.fillRect(rnd(i + 7) * 1920, 760 + rnd(i + 51) * 300, 7, 11);
      if (fadeMid) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-out'; const mg = g.createLinearGradient(0, 0, 0, c.height * 0.6); mg.addColorStop(0, 'rgba(0,0,0,.9)'); mg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = mg; g.fillRect(w * 0.25, 0, w * 0.5, c.height * 0.6); }
      silCache2[ck] = c;
    }
    x.save(); x.globalAlpha *= alpha; x.drawImage(c, 0, h - c.height + rise); x.restore();
  }
  function skyTint(x, w, h, top, bot, a) { const g = x.createLinearGradient(0, 0, 0, h * 0.75); g.addColorStop(0, top); g.addColorStop(1, bot || 'rgba(255,255,255,0)'); x.save(); x.globalAlpha *= a; x.fillStyle = g; x.fillRect(0, 0, w, h * 0.75); x.restore(); }
  /* mensen (publiek / polonaise): silhouetjes, bewegen met de tijd */
  let crowdCv = null;
  /* reportagebus (zijaanzicht, rijdt naar rechts), 0,0 = linksonder op de weg; ongeveer 420 breed en 260 hoog */
  function regieWagen(x, t, dish, rijdt, spiegel) { /* spiegel: de bus rijdt naar links, de naam moet dan leesbaar blijven */
    /* reportagebus in dezelfde vlakke retrostijl als de titelkaart: vaste kleuren, donkerbruine omlijning, geen glans */
    const sec = t / 1000, wr = rijdt ? sec * 9 : 0, bump = rijdt ? Math.abs(Math.sin(sec * 11)) * 1.2 : 0;
    const INK = '#3a2a1a', CR = '#fbf3e2', RED = '#c62f24', YEL = '#f2b632', GRN = '#24492e', GRY = '#8f8676';
    const shape = (fill, draw, lw = 3) => { x.beginPath(); draw(); x.fillStyle = fill; x.fill(); x.strokeStyle = INK; x.lineWidth = lw; x.lineJoin = 'round'; x.stroke(); };
    x.fillStyle = 'rgba(58,42,26,.18)'; x.fillRect(0, -2, 430, 6);
    x.save(); x.translate(0, -bump);
    /* mast en schotel achter de bus */
    const mh = 10 + dish * 80;
    shape(GRY, () => x.rect(96, -218 - mh, 10, mh + 4), 2.5);
    x.save(); x.translate(101, -218 - mh); x.rotate(-1.3 + dish * 0.75);
    shape(CR, () => { x.moveTo(-46, -30); x.quadraticCurveTo(0, 14, 46, -30); x.closePath(); });
    x.strokeStyle = INK; x.lineWidth = 2.5; x.beginPath(); x.moveTo(0, -8); x.lineTo(0, -52); x.stroke(); shape(RED, () => x.arc(0, -54, 5, 0, 7), 2);
    x.restore();
    /* dakrek en antenne */
    x.strokeStyle = INK; x.lineWidth = 3; x.beginPath(); x.moveTo(20, -214); x.lineTo(20, -222); x.lineTo(270, -222); x.lineTo(270, -214); x.moveTo(145, -222); x.lineTo(145, -214); x.stroke();
    x.beginPath(); x.moveTo(250, -222); x.lineTo(250, -248); x.stroke();
    /* zwaailicht op de cabine (vlak: aan = geel, uit = oranje) */
    shape(Math.sin(sec * 8) > 0 ? YEL : '#d9772a', () => { x.moveTo(334, -178); x.lineTo(338, -190); x.lineTo(354, -190); x.lineTo(358, -178); x.closePath(); }, 2.5);
    /* carrosserie: hoge bak met schuine motorkap, één geheel zoals een echte bestelbus */
    shape(CR, () => { x.moveTo(6, -214); x.lineTo(300, -214); x.quadraticCurveTo(330, -214, 344, -178); x.lineTo(366, -122); x.lineTo(414, -104); x.quadraticCurveTo(428, -98, 428, -82); x.lineTo(428, -40); x.lineTo(0, -40); x.lineTo(0, -208); x.quadraticCurveTo(0, -214, 6, -214); x.closePath(); });
    /* rode band met gele bies */
    x.save(); x.beginPath(); x.moveTo(6, -214); x.lineTo(300, -214); x.quadraticCurveTo(330, -214, 344, -178); x.lineTo(366, -122); x.lineTo(414, -104); x.quadraticCurveTo(428, -98, 428, -82); x.lineTo(428, -40); x.lineTo(0, -40); x.lineTo(0, -208); x.closePath(); x.clip();
    x.fillStyle = RED; x.fillRect(0, -78, 430, 26); x.fillStyle = YEL; x.fillRect(0, -84, 430, 6); x.restore();
    x.strokeStyle = INK; x.lineWidth = 3; x.beginPath(); x.moveTo(0, -84); x.lineTo(428, -84); x.moveTo(0, -52); x.lineTo(428, -52); x.stroke();
    /* naam op de zijkant, in de letter van de titel */
    x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round';
    x.save(); if (spiegel) { x.translate(226, 0); x.scale(-1, 1); }
    x.font = font(28); x.fillStyle = INK; x.fillText('WAT IS LOOS', 22, -146, 186); x.fillStyle = RED; x.fillText('WAT IS LOOS', 20, -149, 186);
    x.font = font(28); x.fillStyle = INK; x.fillText('IN BAEK?', 22, -108, 186); x.fillStyle = GRN; x.fillText('IN BAEK?', 20, -111, 186); x.restore();
    /* schuifdeur en raam */
    x.strokeStyle = INK; x.lineWidth = 2.5; x.strokeRect(222, -196, 62, 112); shape('#6f8fa8', () => x.rect(230, -188, 46, 36), 2.5); x.fillStyle = INK; x.fillRect(232, -128, 14, 4);
    /* cabine: zijraam met stijl, deur, spiegel */
    shape('#6f8fa8', () => { x.moveTo(304, -200); x.lineTo(322, -200); x.quadraticCurveTo(334, -198, 342, -176); x.lineTo(360, -128); x.lineTo(304, -128); x.closePath(); }, 2.5);
    x.strokeStyle = INK; x.lineWidth = 2.5; x.beginPath(); x.moveTo(300, -206); x.lineTo(300, -84); x.moveTo(364, -122); x.lineTo(364, -84); x.stroke();
    shape(INK, () => x.rect(366, -136, 8, 18), 1); x.fillStyle = INK; x.fillRect(312, -116, 14, 4);
    /* koplamp en knipperlicht */
    shape(YEL, () => x.rect(416, -100, 10, 12), 2); shape('#d9772a', () => x.rect(418, -84, 8, 6), 1.5);
    /* bumpers */
    shape(GRY, () => x.rect(404, -44, 28, 10), 2.5); shape(GRY, () => x.rect(-4, -44, 16, 10), 2.5);
    /* wielen: zwart met crème velg en drie bouten die meedraaien */
    for (const wx of [70, 240, 364]) {
      x.fillStyle = CR; x.beginPath(); x.arc(wx, -36, 31, Math.PI, 0); x.fill();
      shape('#2b221a', () => x.arc(wx, -26, 26, 0, 7)); shape(CR, () => x.arc(wx, -26, 12, 0, 7), 2.5);
      x.fillStyle = INK; for (let k = 0; k < 3; k++) { const an = wr + k * 2.094; x.beginPath(); x.arc(wx + Math.cos(an) * 6, -26 + Math.sin(an) * 6, 2.2, 0, 7); x.fill(); } }
    x.restore();
  }
  function crowd(x0, w, h, t, col, a, o = {}) {
    /* eerst ondoorzichtig op een eigen laag, dan in één keer doorzichtig erop: geen donkere vlekken waar mensen overlappen */
    if (a >= 0.999) return crowdDraw(x0, w, h, t, col, o);
    if (a <= 0.003) return;
    if (!crowdCv) crowdCv = document.createElement('canvas');
    const ch = Math.ceil(h * 0.75), top = h - ch; if (crowdCv.width !== Math.ceil(w) || crowdCv.height !== ch) { crowdCv.width = Math.ceil(w); crowdCv.height = ch; }
    const g = crowdCv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, crowdCv.width, ch); g.translate(0, -top);
    crowdDraw(g, w, h, t, col, o);
    x0.save(); x0.globalAlpha *= a; x0.drawImage(crowdCv, 0, top); x0.restore();
  }
  function crowdDraw(x, w, h, t, col, o) {
    const s = h / 1080, sec = t / 1000, n = o.n || 34, base = h + (o.rise || 0);
    x.save(); x.fillStyle = col; x.strokeStyle = col; x.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const sc = (0.8 + rnd(i + 2) * 0.45) * s * (o.scale || 1);
      let px = (i + 0.5) / n * w + (rnd(i) - 0.5) * 30 * s;
      if (o.walk) px = ((px + sec * o.walk * s) % (w + 120 * s)) - 60 * s;
      const hop = Math.abs(Math.sin(sec * (o.hop || 3) + i * 0.9)) * (o.hopH || 10) * sc;
      const by = base - hop, hh = 150 * sc;
      x.beginPath(); x.ellipse(px, by - hh * 0.35, 34 * sc, hh * 0.45, 0, Math.PI, 0); x.lineTo(px + 34 * sc, by + 10); x.lineTo(px - 34 * sc, by + 10); x.closePath(); x.fill();
      x.beginPath(); x.arc(px, by - hh * 0.95, 21 * sc, 0, 7); x.fill();
      x.lineWidth = 11 * sc;
      if (o.clap) { const c = Math.sin(sec * 9 + i * 1.3), hx = px + (c > 0 ? 4 : 14) * sc; x.beginPath(); x.moveTo(px - 22 * sc, by - hh * 0.6); x.lineTo(hx - 6 * sc, by - hh * 1.15); x.moveTo(px + 22 * sc, by - hh * 0.6); x.lineTo(hx + 6 * sc, by - hh * 1.15); x.stroke(); }
      else if (o.arms && rnd(i + 5) > 0.45) { const wv = Math.sin(sec * 4 + i) * 0.3; x.beginPath(); x.moveTo(px - 22 * sc, by - hh * 0.6); x.lineTo(px - (40 + wv * 30) * sc, by - hh * 1.35); x.moveTo(px + 22 * sc, by - hh * 0.6); x.lineTo(px + (40 - wv * 30) * sc, by - hh * 1.35); x.stroke(); }
      else if (o.walk) { x.beginPath(); x.moveTo(px + 22 * sc, by - hh * 0.62); x.lineTo(px + 70 * sc, by - hh * 0.66); x.stroke(); }
    }
    x.restore();
  }
  /* vlaggetjeslijnen in rood-geel-groen */
  function bunting(x, w, h, t, a) {
    const s = h / 1080, sec = t / 1000, cols = ['#c8102e', '#f2b632', '#2e7d32'];
    x.save(); x.globalAlpha *= a;
    for (let r = 0; r < 2; r++) {
      const y0 = (40 + r * 70) * s, sag = (60 + r * 30) * s, n = 22 - r * 3;
      x.strokeStyle = 'rgba(80,60,40,.5)'; x.lineWidth = 2 * s; x.beginPath();
      for (let i = 0; i <= 40; i++) { const q = i / 40, px = q * w, py = y0 + Math.sin(q * Math.PI) * sag + Math.sin(sec * 1.5 + r) * 4 * s; i ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke();
      for (let i = 0; i < n; i++) {
        const q = (i + 0.5) / n, px = q * w, py = y0 + Math.sin(q * Math.PI) * sag + Math.sin(sec * 1.5 + r) * 4 * s, sw = Math.sin(sec * 2.2 + i) * 0.12;
        x.save(); x.translate(px, py); x.rotate(sw); x.fillStyle = cols[(i + r) % 3]; x.beginPath(); x.moveTo(-18 * s, 0); x.lineTo(18 * s, 0); x.lineTo(0, 40 * s); x.closePath(); x.fill(); x.restore();
      }
    }
    x.restore();
  }
  /* vliegtuig met lichtbundel en rood-witte knipperlichten */
  function plane(x, px, py, ps, sec, ph) {
          x.save(); x.translate(px, py); x.rotate(-0.07); x.scale(ps, ps);
          x.save(); x.globalCompositeOperation = 'lighter'; const lb = x.createLinearGradient(60, 0, 420, 0); lb.addColorStop(0, 'rgba(255,250,220,.35)'); lb.addColorStop(1, 'rgba(255,250,220,0)'); x.fillStyle = lb; x.beginPath(); x.moveTo(60, 2); x.lineTo(420, -40); x.lineTo(420, 50); x.closePath(); x.fill(); x.restore();
          x.fillStyle = '#4a4c72'; x.beginPath(); x.ellipse(0, 0, 62, 10, 0, 0, 7); x.fill();
          x.beginPath(); x.moveTo(-5, 0); x.lineTo(-25, 34); x.lineTo(5, 34); x.lineTo(20, 0); x.closePath(); x.fill();
          x.beginPath(); x.moveTo(-50, -2); x.lineTo(-63, -25); x.lineTo(-44, -25); x.lineTo(-36, -2); x.closePath(); x.fill();
          x.fillStyle = 'rgba(255,230,160,.8)'; for (let k = 0; k < 9; k++) x.fillRect(-34 + k * 8, -3, 4, 3);
          blink(x, -10, 33, 6, ph ? '#ff2a1a' : '#ffffff', 1); blink(x, -54, -24, 6, ph ? '#ffffff' : '#ff2a1a', 1);
          blink(x, 0, -10, 4, '#ff2a1a', Math.sin(sec * 9) > 0.6 ? 1 : 0);
          x.restore();
  }
  function fireworks(x, w, h, t, a) {
    const s = h / 1080, cols = [GOLD, '#ff6b3d', '#ffffff', '#c8102e', '#7ad3ff'];
    x.save(); x.globalAlpha *= a;
    for (let i = 0; i < 5; i++) {
      const per = 2.6 + rnd(i) * 1.4, ph = ((t / 1000) / per + rnd(i + 9)) % 1, cyc = Math.floor((t / 1000) / per + rnd(i + 9));
      const cx = (0.1 + rnd(i * 7 + cyc) * 0.8) * w, cy = (0.12 + rnd(i * 3 + cyc + 1) * 0.3) * h, R0 = (90 + rnd(i + cyc) * 70) * s;
      if (ph < 0.25) { const k = ph / 0.25; x.fillStyle = 'rgba(255,240,200,.8)'; x.fillRect(cx - 2 * s, cy + (1 - k) * h * 0.4, 4 * s, 18 * s); continue; }
      const k = (ph - 0.25) / 0.75, rr = R0 * eOut(k); x.fillStyle = cols[(i + cyc) % cols.length]; x.globalAlpha = a * (1 - k);
      for (let j = 0; j < 22; j++) { const an = j / 22 * Math.PI * 2; x.beginPath(); x.arc(cx + Math.cos(an) * rr, cy + Math.sin(an) * rr + k * k * 40 * s, 4 * s, 0, 7); x.fill(); }
    }
    x.restore();
  }
  function ferris(x, w, h, t, col, a, rise) {
    const s = h / 1080, ox = (w - 1920 * s) / 2, cx = ox + 1000 * s, cy = h - 300 * s + rise, R0 = 220 * s, rot = t / 1000 * 0.25;
    x.save(); x.globalAlpha *= a; x.strokeStyle = col; x.fillStyle = col; x.lineWidth = 7 * s;
    x.beginPath(); x.moveTo(cx - 150 * s, h + rise); x.lineTo(cx, cy); x.lineTo(cx + 150 * s, h + rise); x.stroke();
    x.beginPath(); x.arc(cx, cy, R0, 0, 7); x.stroke();
    for (let i = 0; i < 10; i++) { const an = rot + i / 10 * Math.PI * 2, px = cx + Math.cos(an) * R0, py = cy + Math.sin(an) * R0; x.lineWidth = 3 * s; x.beginPath(); x.moveTo(cx, cy); x.lineTo(px, py); x.stroke(); x.fillRect(px - 16 * s, py, 32 * s, 26 * s); }
    x.beginPath(); x.arc(cx, cy, 16 * s, 0, 7); x.fill();
    x.restore();
  }
  function lights(x, w, h, t, a, rise = 0) {
    const s = h / 1080, sec = t / 1000;
    x.save();
    for (let i = 0; i < 30; i++) { const px = ((i * 70 + sec * 40) % (w / s + 140)) - 70, py = 1062 + Math.sin(i * 1.7 + sec * 3) * 4; x.fillStyle = [GOLD, '#ff6b3d', '#ffffff', '#ffd23f'][i % 4]; x.globalAlpha = a * (0.6 + 0.4 * Math.sin(sec * 6 + i * 2)); x.beginPath(); x.arc(px * s, py * s + rise, 7 * s, 0, 7); x.fill(); }
    x.restore();
  }
  const DECOR = {
    logo: (x, w, h, t, u) => { sil2(x, w, h, 'limburg', '#c9a07a', 0.22 * eOut(seg(u, 0, 1.2)), (1 - eOut(seg(u, 0, 1.2))) * h * 0.3, true); },
    allewiel: (x, w, h, t, u) => {
      skyTint(x, w, h, 'rgba(242,182,50,.35)', null, eOut(seg(u, 0, 0.8)));
      bunting(x, w, h, t, eOut(seg(u, 0.1, 0.9)));
      crowd(x, w, h, t, '#7a2418', 0.26 * eOut(seg(u, 0.2, 1)), { n: 26, walk: 70, hop: 5, hopH: 12, scale: 0.7, rise: (1 - eOut(seg(u, 0.2, 1))) * h * 0.2 });
    },
    brief: (x, w, h, t, u) => {
      const k = eOut(seg(u, 0, 1.2)), rise = (1 - k) * h * 0.4;
      skyTint(x, w, h, '#d9e2ec', null, 0.8 * k);
      sil2(x, w, h, 'denhaag', '#33506e', 0.34 * k, rise, false);
      /* Hofvijver: golfjes */
      const s = h / 1080; x.save(); x.globalAlpha *= 0.4 * k; x.strokeStyle = '#33506e'; x.lineWidth = 3 * s;
      for (let r = 0; r < 4; r++) { x.beginPath(); for (let px = 0; px <= w; px += 14 * s) { const py = h - (16 + r * 18) * s + Math.sin(px / (50 * s) + t / 600 + r) * 3 * s + rise; px ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); }
      x.restore();
    },
    nieuws: (x, w, h, t, u) => {
      const k = eOut(seg(u, 0, 1.2)), rise = (1 - k) * h * 0.4, s = h / 1080, ox = (w - 1920 * s) / 2;
      sil2(x, w, h, 4, '#24492e', 0.28 * k, rise, true);
      /* de regiewagen: een echte reportagebus met schotel, mast en logo, rijdt het beeld in en zet de schotel op */
      const vx = ox + lerp(-460, 1475, eOut(seg(u, 0.4, 2.4))) * s, vy = h * 0.865 + rise, dish = eOut(seg(u, 2.4, 3.2));
      x.save(); x.globalAlpha *= k; x.translate(vx, vy); x.scale(s * 0.9, s * 0.9); regieWagen(x, t, dish, u < 2.4); x.restore();
    },
    timelapse: (x, w, h, t, u) => {
      /* dag en nacht wisselen in sneltreinvaart */
      const s = h / 1080, ph = ((t / 1000) * 0.18) % 1, night = 0.5 - 0.5 * Math.cos(ph * Math.PI * 2), k = eOut(seg(u, 0, 1));
      skyTint(x, w, h, `rgba(${lerp(250, 30, night) | 0},${lerp(220, 40, night) | 0},${lerp(170, 90, night) | 0},.7)`, null, k);
      const an = Math.PI + ph * Math.PI * 2, cx = w / 2 + Math.cos(an) * w * 0.42, cy = h * 0.75 + Math.sin(an) * h * 0.6;
      x.save(); x.globalAlpha *= k * 0.8; x.fillStyle = night > 0.5 ? '#f3efe0' : '#f2b632'; x.beginPath(); x.arc(cx, cy, 46 * s, 0, 7); x.fill(); x.restore();
      sil2(x, w, h, 4, night > 0.5 ? '#1c2a3a' : '#24492e', 0.35 * k, (1 - k) * h * 0.3, true);
      if (night > 0.55) lights(x, w, h, t, (night - 0.55) * 2 * k);
    },
    loterij: (x, w, h, t, u) => {
      const k = eOut(seg(u, 0, 1.2)), rise = (1 - k) * h * 0.4;
      skyTint(x, w, h, 'rgba(242,182,50,.3)', null, k);
      sil2(x, w, h, 'kermis', '#9a4d16', 0.3 * k, rise, false);
      ferris(x, w, h, t, '#9a4d16', 0.22 * k, rise);
      lights(x, w, h, t, 0.7 * k, rise);
    },
    prins: (x, w, h, t, u) => {
      const k = eOut(seg(u, 0, 1));
      skyTint(x, w, h, 'rgba(90,40,110,.28)', 'rgba(242,182,50,0)', k);
      if (u > 6) fireworks(x, w, h, t, seg(u, 6, 7));
      crowd(x, w, h, t, '#3a1f3f', 0.3 * k, { n: 30, arms: true, hop: 4, hopH: u > 6 ? 18 : 6, rise: (1 - k) * h * 0.2 });
    },
    applaus: (x, w, h, t, u) => {
      const k = eOut(seg(u, 0, 0.8));
      crowd(x, w, h, t, '#7a2418', 0.3 * k, { n: 30, clap: true, hop: 7, hopH: 6, rise: (1 - k) * h * 0.2 });
      crowd(x, w, h, t + 500, '#7a2418', 0.18 * k, { n: 24, clap: true, hop: 6, hopH: 5, scale: 0.75, rise: -h * 0.06 + (1 - k) * h * 0.2 });
    },
    tekst: (x, w, h, t, u) => {
      const k = eOut(seg(u, 0, 1.2));
      skyTint(x, w, h, 'rgba(40,40,90,.22)', null, k);
      sil2(x, w, h, 4, '#2b3550', 0.3 * k, (1 - k) * h * 0.4, true);
      lights(x, w, h, t, 0.9 * k, (1 - k) * h * 0.4);
    },
  };
  /* ===== aftellen rekken: de klok van het aftellen loopt 'rek' seconden achter (en staat stil zolang 'rekp' gezet is),
     zodat de wijzers en het aftellen toch precies op 14.11 uitkomen ===== */
  const rekOff = (st, now) => { const r = (+(st && st.rek) || 0) * 1000, p = +(st && st.rekp) || 0; return Math.max(0, r + (p ? Math.max(0, now - p) : 0)); };
  /* T = echte tijd (ms) waarop de knal komt, off = hoeveel de aftelklok achterloopt */
  function tgtAt(st, now) {
    const off = rekOff(st, now), tv = now - off, [hh, mm] = String((st && st.tgt) || '14:11').split(/[:.]/).map((n) => +n || 0);
    const d = new Date(tv); d.setHours(hh, mm, 0, 0); return { T: d.getTime() + off, off, tv, tg: d.getTime() };
  }
  /* ===== 1. aftellen naar 14.11 u, daarna knal + ALLEWIEL! ===== */
  SC.elfelf = (x, w, h, t, st, u) => {
    const s = h / 1080, sec = t / 1000, [hh, mm] = String(st.tgt || '14:11').split(/[:.]/).map((n) => +n || 0);
    const TA = tgtAt(st, t), tv = TA.tv, tg = new Date(TA.tg); const rem = (TA.tg - tv) / 1000;
    /* wacht op akkoord van de regie: de cijfers ademen zacht, de secondewijzer trilt (niet bevroren) */
    const hold = !!(st.akh && +st.rekp);
    if (rem > 0) {
      /* skyline van Baek onderin en het logo rechtsboven */
      skyline(x, w, h, t, 4, seg(u, 0.1, 1.3));
      { const LL = h * 0.33, W2 = LL / 0.62, H2 = LL / 0.97, ka = eBack(seg(u, 0.2, 0.9)); if (ka > 0) { const ls = t / 1000, pk = (ls % 2) < 0.3 ? Math.sin(((ls % 2) / 0.3) * Math.PI) * 0.06 : 0; x.save(); x.translate(w * 0.865, h * 0.01 + LL / 2 + Math.sin(ls * 1.7) * 12 * s); x.rotate(Math.sin(ls * 1.2) * 0.05); x.scale(ka * (1 + pk), ka * (1 + pk)); x.translate(-W2 / 2, -H2 / 2); SC.logo(x, W2, H2, t); x.restore(); } }
      const cx = w * 0.26, cy = h * 0.52, r = h * 0.31, k = eBack(seg(u, 0, 0.7)), d = new Date(tv);
      x.save(); x.translate(cx, cy); x.scale(k, k);
      for (let i = 0; i < 3; i++) { x.globalAlpha = 0.1 - i * 0.025; x.fillStyle = O; x.beginPath(); x.arc(0, 0, r * (1.12 + i * 0.1), 0, 7); x.fill(); }
      x.globalAlpha = 1; x.fillStyle = '#fffaf0'; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); x.lineWidth = r * 0.07; x.strokeStyle = R; x.stroke();
      /* het stuk tot de aftrap oplichten */
      const mNow = d.getMinutes() + d.getSeconds() / 60, left = Math.min(rem / 60, 59.9);
      if (left > 0) { x.fillStyle = 'rgba(224,123,46,.22)'; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, r * 0.9, (mNow / 60) * Math.PI * 2 - Math.PI / 2, ((mNow + left) / 60) * Math.PI * 2 - Math.PI / 2); x.closePath(); x.fill(); }
      for (let i = 0; i < 60; i++) { x.save(); x.rotate(i / 60 * Math.PI * 2); x.fillStyle = i % 5 ? '#b8b0a0' : G; x.fillRect(-r * (i % 5 ? 0.008 : 0.022), -r * 0.92, r * (i % 5 ? 0.016 : 0.044), r * (i % 5 ? 0.05 : 0.12)); x.restore(); }
      x.fillStyle = INK; x.font = font(r * 0.13); x.textAlign = 'center'; x.textBaseline = 'middle';
      for (const n of [12, 3, 6, 9]) { const a = n / 12 * Math.PI * 2 - Math.PI / 2; x.fillText(String(n), Math.cos(a) * r * 0.68, Math.sin(a) * r * 0.68); }
      const hr = ((d.getHours() % 12) + mNow / 60) / 12 * Math.PI * 2, mn = mNow / 60 * Math.PI * 2, sc2 = (d.getSeconds() + d.getMilliseconds() / 1000) / 60 * Math.PI * 2;
      x.lineCap = 'round';
      x.save(); x.rotate(hr); x.strokeStyle = INK; x.lineWidth = r * 0.07; x.beginPath(); x.moveTo(0, r * 0.08); x.lineTo(0, -r * 0.48); x.stroke(); x.restore();
      x.save(); x.rotate(mn); x.strokeStyle = G; x.lineWidth = r * 0.045; x.beginPath(); x.moveTo(0, r * 0.1); x.lineTo(0, -r * 0.78); x.stroke(); x.restore();
      x.save(); x.rotate(sc2 + (hold ? Math.sin(sec * 7) * 0.035 : 0)); x.strokeStyle = R; x.lineWidth = r * 0.016; x.beginPath(); x.moveTo(0, r * 0.15); x.lineTo(0, -r * 0.85); x.stroke(); x.restore();
      x.fillStyle = R; x.beginPath(); x.arc(0, 0, r * 0.05, 0, 7); x.fill();
      x.restore();
      const tx = w * 0.71, a1 = eOut(seg(u, 0.3, 0.8));
      x.save(); x.globalAlpha = a1; x.font = `700 ${46 * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${8 * s}px`; x.fillStyle = G; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText('NOG', tx, h * 0.415); x.restore();
      const S0 = Math.ceil(rem), hs = Math.floor(S0 / 3600), ms = Math.floor((S0 % 3600) / 60), ss = S0 % 60;
      const txt = hs > 0 ? `${hs}:${String(ms).padStart(2, '0')}:${String(ss).padStart(2, '0')}` : `${String(ms).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
      if (a1 > 0) slab(x, txt, tx, h * 0.555, h * (hs > 0 ? 0.13 : 0.17), R, { s: lerp(1.4, 1, eBack(seg(u, 0.4, 0.9))) * (hold ? 1 + 0.045 * Math.sin(sec * 4.2) : 1), max: w * 0.36 });
      x.save(); x.globalAlpha = eOut(seg(u, 0.7, 1.2)); x.font = font(48 * s); x.fillStyle = O; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.lineJoin = 'round'; x.lineWidth = 14 * s; x.strokeStyle = 'rgba(251,243,230,.92)'; x.strokeText(`tot de aftrap om ${hh}.${String(mm).padStart(2, '0')} oer`, tx, h * 0.7, w * 0.4); x.fillText(`tot de aftrap om ${hh}.${String(mm).padStart(2, '0')} oer`, tx, h * 0.7, w * 0.4); x.restore();
      /* de laatste 11 seconden: groot aftellen over het hele beeld */
      if (rem <= 11) { const n = Math.ceil(rem), f = rem - Math.floor(rem); x.save(); x.fillStyle = 'rgba(251,243,230,.92)'; x.fillRect(0, 0, w, h); x.restore(); slab(x, String(n), w / 2, h * 0.5, h * 0.55, n === 11 ? G : R, { s: 0.7 + 0.5 * f, depth: 0.06 }); }
    } else {
      const v = -rem, tb = TA.T;
      rays(x, w / 2, h * 0.45, Math.hypot(w, h), t, 22, 'rgba(242,182,50,.25)', eOut(seg(v, 0, 0.5)));
      for (let i = 0; i < 3; i++) { burst(x, w, h, t, tb + i * 700, 90, 0, h, -1.0, 40 + i, i === 1); burst(x, w, h, t, tb + i * 700, 90, w, h, -Math.PI + 1.0, 50 + i, i !== 1); }
      if (v < 0.4) { x.fillStyle = `rgba(255,255,255,${1 - v / 0.4})`; x.fillRect(0, 0, w, h); }
      slab(x, 'ALLEWIEL!', w / 2, h * 0.44, h * 0.24, R, { s: lerp(2.4, 1, eBack(seg(v, 0, 0.6))) * (1 + 0.02 * Math.sin(sec * 4)), r: -0.04, max: w * 0.9 });
      const a2 = eOut(seg(v, 0.6, 1.1)); if (a2 > 0) { x.save(); x.globalAlpha = a2; x.font = `700 ${50 * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${10 * s}px`; x.fillStyle = G; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('DE JEUGZITTING IS BEGOOSJ!', w / 2, h * 0.68); x.restore(); }
      if (v > 1.5) rain(x, w, h, t, 60);
    }
  };

  /* ===== 2. brievenbus: envelop valt binnen, gaat open, brief komt eruit ===== */
  SC.brievenbus = (x, w, h, t, st, u) => {
    const s = h / 1080, sec = t / 1000, sy = h * 0.2, sw = w * 0.34;
    /* deur met koperen brievenbus */
    const dk = 1 - eOut(seg(u, 2.2, 2.8));
    if (dk > 0) {
      x.save(); x.globalAlpha = dk;
      x.fillStyle = '#7a4a2a'; x.fillRect(w * 0.25, 0, w * 0.5, h); x.fillStyle = '#6a3e22';
      x.fillRect(w * 0.28, h * 0.42, w * 0.44, h * 0.5); x.fillRect(w * 0.28, h * 0.05, w * 0.44, h * 0.08);
      x.fillStyle = '#c9a24a'; rrect(x, w / 2 - sw / 2 - 18 * s, sy - 40 * s, sw + 36 * s, 80 * s, 14 * s); x.fill();
      x.fillStyle = '#2b1a10'; x.fillRect(w / 2 - sw / 2, sy - 12 * s, sw, 24 * s);
      const fl = Math.sin(seg(u, 0.2, 0.5) * Math.PI) * 0.9 + (u > 0.5 && u < 1.0 ? 0.6 * Math.sin((u - 0.5) * 12) * (1 - seg(u, 0.5, 1)) : 0);
      x.save(); x.translate(w / 2, sy - 12 * s); x.scale(1, Math.cos(fl)); x.fillStyle = '#e0bb5c'; x.fillRect(-sw / 2, 0, sw, 30 * s); x.restore();
      x.font = `700 ${28 * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${6 * s}px`; x.fillStyle = '#e0bb5c'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('BURGEMEISTER · BAEK', w / 2, h * 0.09);
      x.restore();
    }
    /* envelop */
    const ew = w * 0.3, eh = ew * 0.62;
    const fall = seg(u, 0.35, 1.3), ey = lerp(sy - eh, h * 0.6, eOut(fall)) + (fall >= 1 ? Math.sin((u - 1.3) * 14) * 10 * s * (1 - seg(u, 1.3, 1.8)) : 0);
    const er = (1 - eOut(fall)) * 0.5 + Math.sin(u * 3) * 0.03 * (1 - seg(u, 1.3, 2));
    const big = eOut(seg(u, 2.3, 3.0));
    if (u > 0.3 && big < 1) {
      x.save(); if (u < 0.9) { x.beginPath(); x.rect(0, sy, w, h); x.clip(); }
      x.translate(w / 2, ey); x.rotate(er); x.globalAlpha = 1 - big;
      x.fillStyle = '#f3e3c3'; x.strokeStyle = '#b89a6a'; x.lineWidth = 4 * s; x.fillRect(-ew / 2, -eh / 2, ew, eh); x.strokeRect(-ew / 2, -eh / 2, ew, eh);
      x.beginPath(); x.moveTo(-ew / 2, eh / 2); x.lineTo(0, 0); x.lineTo(ew / 2, eh / 2); x.stroke();
      const op = eOut(seg(u, 1.6, 2.1));
      x.save(); x.translate(0, -eh / 2); x.scale(1, 1 - op * 2); x.fillStyle = '#ead6ae'; x.beginPath(); x.moveTo(-ew / 2, 0); x.lineTo(0, eh * 0.55); x.lineTo(ew / 2, 0); x.closePath(); x.fill(); x.stroke(); x.restore();
      if (op < 0.5) { x.fillStyle = R; x.beginPath(); x.arc(0, eh * 0.05, 26 * s, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = font(26 * s); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('B', 0, eh * 0.06); }
      x.restore();
    }
    /* de brief zelf */
    if (u > 1.9) {
      const up = eOut(seg(u, 1.9, 2.5)), lw = lerp(ew * 0.9, w * 0.62, big), lh = lerp(eh * 0.9, h * 0.72, big);
      const ly = lerp(ey - eh * 0.2 - up * eh * 0.6, h * 0.52, big);
      x.save(); x.translate(w / 2, ly); x.rotate(lerp(-0.02, -0.015, big)); x.shadowColor = 'rgba(0,0,0,.25)'; x.shadowBlur = 30 * s; x.shadowOffsetY = 12 * s;
      x.fillStyle = '#fffdf6'; x.fillRect(-lw / 2, -lh / 2, lw, lh); x.shadowColor = 'transparent';
      if (big > 0.6) {
        x.globalAlpha = seg(big, 0.6, 1);
        x.font = `600 ${26 * s}px "IBM Plex Sans Condensed", sans-serif`; x.fillStyle = G; x.textAlign = 'left'; x.textBaseline = 'top'; x.fillText('Aan: de Burgemeister van Baek', -lw / 2 + 40 * s, -lh / 2 + 34 * s);
        const f = fit(x, st.post || 'En ’t bès verkleide kindj is…', lw * 0.84, lh * 0.62, h * 0.11);
        f.L.forEach((l, i) => slab(x, l, 0, (i - (f.L.length - 1) / 2) * f.size * 1.08 + lh * 0.05, f.size, R, { depth: 0.05 }));
      }
      x.restore();
      if (big >= 1) { burst(x, w, h, t, st.t0 + 3000, 70, 0, h, -1.0, 61); burst(x, w, h, t, st.t0 + 3000, 70, w, h, -Math.PI + 1.0, 62); }
    }
  };

  /* ===== de kluis van de Adjudant: het wiel draait, drie sloten klikken los (rood, geel, groen), de dikke deur zwaait open,
     goud licht, de steek ligt erin en dan vliegen we naar binnen. De postduif zit erbovenop. ===== */
  const KLUIS = { klik: [1.3, 2.15, 3.0], open: 3.7, wijd: 5.3, naam: 6.5 };
  const KL_K = ['#c8102e', GOLD, '#2e7d32'];
  /* de voorkant (n = 0) of de binnenkant (n = 1) van de ronde deur, los getekend zodat hij in perspectief kan draaien */
  let klCv = null;
  function kluisDeur(D, binnen, wiel, los) {
    const c = klCv || (klCv = document.createElement('canvas')), N = Math.ceil(D); if (c.width !== N) { c.width = N; c.height = N; }
    const y = c.getContext('2d'), R0 = N / 2, q = N / 600; y.setTransform(1, 0, 0, 1, 0, 0); y.clearRect(0, 0, N, N); y.translate(R0, R0);
    const ring = (r, vul, lijn, lw) => { y.beginPath(); y.arc(0, 0, r * q, 0, 7); if (vul) { y.fillStyle = vul; y.fill(); } if (lijn) { y.lineWidth = lw * q; y.strokeStyle = lijn; y.stroke(); } };
    const g = y.createLinearGradient(-R0, -R0, R0, R0); if (binnen) { g.addColorStop(0, '#d9c79a'); g.addColorStop(1, '#a98d55'); } else { g.addColorStop(0, '#d3cec2'); g.addColorStop(1, '#949087'); }
    ring(296, g, '#4a4744', 8); ring(250, null, 'rgba(74,71,68,.55)', 7);
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; y.fillStyle = '#5f5b55'; y.beginPath(); y.arc(Math.cos(a) * 273 * q, Math.sin(a) * 273 * q, 9 * q, 0, 7); y.fill(); y.fillStyle = 'rgba(255,255,255,.4)'; y.beginPath(); y.arc(Math.cos(a) * 273 * q - 2.5 * q, Math.sin(a) * 273 * q - 3 * q, 3 * q, 0, 7); y.fill(); }
    if (binnen) { /* tandwielen en stangen */
      y.strokeStyle = '#6e5a2e'; y.lineWidth = 22 * q; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.5; y.beginPath(); y.moveTo(0, 0); y.lineTo(Math.cos(a) * 225 * q, Math.sin(a) * 225 * q); y.stroke(); }
      for (const [a, b, r, n] of [[0, 0, 96, 14], [128, -62, 52, 9], [-118, 78, 52, 9]]) { y.save(); y.translate(a * q, b * q); y.rotate(wiel * (n === 14 ? 1 : -1.6)); y.fillStyle = '#8c7038'; for (let i = 0; i < n; i++) { y.rotate(Math.PI * 2 / n); y.fillRect(-9 * q, 0, 18 * q, (r + 14) * q); } ring(r, '#b8954a', '#6e5a2e', 7); ring(r * 0.35, '#6e5a2e'); y.restore(); }
      return c;
    }
    /* kleurband van de Vastelaovend om het wiel */
    KL_K.forEach((k, i) => { for (let j = 0; j < 3; j++) { y.beginPath(); y.arc(0, 0, 214 * q, (j * 3 + i) * Math.PI * 2 / 9 + 0.03, (j * 3 + i + 1) * Math.PI * 2 / 9 - 0.03); y.lineWidth = 26 * q; y.strokeStyle = k; y.globalAlpha = 0.88; y.stroke(); y.globalAlpha = 1; } });
    ring(188, 'rgba(255,255,255,.14)', 'rgba(74,71,68,.4)', 4);
    y.save(); y.rotate(wiel); y.shadowColor = 'rgba(40,30,20,.35)'; y.shadowBlur = 10 * q; y.shadowOffsetY = 8 * q;
    for (let i = 0; i < 5; i++) { y.rotate(Math.PI * 2 / 5); y.fillStyle = '#4a4744'; y.fillRect(-10 * q, 0, 20 * q, 158 * q); y.beginPath(); y.arc(0, 164 * q, 22 * q, 0, 7); y.fillStyle = R; y.fill(); y.lineWidth = 5 * q; y.strokeStyle = DK; y.stroke(); }
    ring(108, null, '#4a4744', 20); y.shadowColor = 'transparent'; ring(108, null, 'rgba(255,255,255,.16)', 5); ring(46, GOLD, '#9c6a0a', 7); y.fillStyle = 'rgba(255,255,255,.5)'; y.beginPath(); y.ellipse(-13 * q, -17 * q, 14 * q, 8 * q, -0.6, 0, 7); y.fill();
    y.restore(); return c;
  }
  function kluisTeken(x, w, h, u, sec, st, kaal) { /* kaal: alleen de kluis (voor de geheime foto's) */
    const s = h / 1080, K = KLUIS, cx = w / 2, cy = h * 0.572, RD = 296 * s, op = 0.5 - 0.5 * Math.cos(seg(u, K.open, K.wijd) * Math.PI), hoek = op * 2.15, zin = seg(u, K.naam - 1.05, K.naam), zoom = 1 + Math.pow(zin, 2.2) * 2.6;
    const val = eOut(seg(u, 0, 0.42)), plof = u > 0.42 && u < 0.9 ? Math.sin((u - 0.42) * 28) * Math.exp(-(u - 0.42) * 9) * 14 * s : 0;
    const klik = K.klik.reduce((a, k) => a + (u > k && u < k + 0.25 ? Math.sin((u - k) * 50) * (1 - (u - k) / 0.25) * 5 * s : 0), 0), druk = u > 3.25 && u < K.open + 0.1 ? Math.sin(sec * 60) * 3 * s : 0;
    /* het wiel draait in drie rukken, heen en terug */
    const wiel = [2.4, -1.9, 3.1].reduce((a, d, i) => a + d * eInOut(seg(u, K.klik[i] - 0.68, K.klik[i] - 0.04)), 0);
    if (!kaal) rays(x, cx, cy, Math.hypot(w, h), sec * 1000, 28, 'rgba(242,182,50,.3)', 0.25 * val + 0.75 * op);
    x.save(); x.translate(cx, cy); x.scale(zoom, zoom); x.translate(-cx + klik + druk, -cy + (1 - val) * -h * 1.1 + plof);
    /* schaduw op de grond, pootjes en de kast */
    const BW = 940 * s, BH = 756 * s, bx = cx - BW / 2, by = cy - BH / 2, r0 = 44 * s;
    x.fillStyle = 'rgba(90,60,20,.2)'; x.beginPath(); x.ellipse(cx, by + BH + 36 * s, BW * 0.56, 24 * s, 0, 0, 7); x.fill();
    for (const a of [-1, 1]) { x.fillStyle = '#3d3a37'; rrect(x, cx + a * BW * 0.36 - 60 * s, by + BH - 14 * s, 120 * s, 50 * s, 12 * s); x.fill(); }
    x.fillStyle = '#5a4a2a'; rrect(x, bx + 14 * s, by + 14 * s, BW, BH, r0); x.fill();
    const g = x.createLinearGradient(bx, by, bx + BW, by + BH); g.addColorStop(0, '#3f7350'); g.addColorStop(0.5, G); g.addColorStop(1, '#1f4329'); x.fillStyle = g; rrect(x, bx, by, BW, BH, r0); x.fill(); x.lineWidth = 8 * s; x.strokeStyle = '#173320'; x.stroke();
    x.lineWidth = 5 * s; x.strokeStyle = GOLD; rrect(x, bx + 26 * s, by + 26 * s, BW - 52 * s, BH - 52 * s, 26 * s); x.stroke();
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const px = cx + a * (BW / 2 - 72 * s), py = cy + b * (BH / 2 - 72 * s); x.fillStyle = GOLD; x.beginPath(); x.arc(px, py, 17 * s, 0, 7); x.fill(); x.lineWidth = 4 * s; x.strokeStyle = '#9c6a0a'; x.stroke(); x.beginPath(); x.moveTo(px - 9 * s, py - 6 * s); x.lineTo(px + 9 * s, py + 6 * s); x.stroke(); }
    /* drie lampjes: bij elke klik gaat er een aan */
    KL_K.forEach((k, i) => { const aan = u > K.klik[i], px = bx + BW - 60 * s, py = cy + (i - 1) * 118 * s; if (aan) { x.save(); x.globalCompositeOperation = 'lighter'; glow(x, px, py, 92 * s, k, 0.75); x.restore(); } x.fillStyle = '#173320'; x.beginPath(); x.arc(px, py, 30 * s, 0, 7); x.fill(); x.fillStyle = aan ? k : '#4c5a4e'; x.beginPath(); x.arc(px, py, 22 * s, 0, 7); x.fill(); x.fillStyle = `rgba(255,255,255,${aan ? 0.75 : 0.2})`; x.beginPath(); x.ellipse(px - 7 * s, py - 8 * s, 7 * s, 5 * s, -0.6, 0, 7); x.fill(); });
    /* het gat in de kast met goud licht */
    const RG = RD * 0.93; x.fillStyle = '#26231f'; x.beginPath(); x.arc(cx, cy, RD + 14 * s, 0, 7); x.fill();
    x.save(); x.beginPath(); x.arc(cx, cy, RG, 0, 7); x.clip();
    { const q = x.createRadialGradient(cx, cy - 20 * s, 10 * s, cx, cy, RG); q.addColorStop(0, '#fff6cf'); q.addColorStop(0.45, '#fbd465'); q.addColorStop(1, '#c98a1c'); x.fillStyle = q; x.fillRect(cx - RG, cy - RG, RG * 2, RG * 2); rays(x, cx, cy, RG * 1.2, sec * 1000, 18, 'rgba(255,250,215,.5)', 1);
      x.fillStyle = '#8a5a14'; x.fillRect(cx - RG, cy + RG * 0.56, RG * 2, RG); x.fillStyle = '#b57b22'; x.fillRect(cx - RG, cy + RG * 0.56, RG * 2, 12 * s);
      kussen(x, cx, cy + RG * 0.56 + 6 * s, 390 * s, s, 0); x.save(); x.translate(cx, cy + RG * 0.56 - 36 * s); steekUitroep(x, 350 * s, sec, st); x.restore(); }
    x.restore(); x.lineWidth = 10 * s; x.strokeStyle = '#6e6a63'; x.beginPath(); x.arc(cx, cy, RG + 4 * s, 0, 7); x.stroke();
    /* licht dat naar buiten valt */
    if (op > 0) { x.save(); x.beginPath(); x.rect(-w, -h, w * 3, h * 3); x.arc(cx, cy, RG, 0, 7); x.clip('evenodd'); glow(x, cx, cy, RD * (1.2 + op), '#8a6530', 0.8 * op); x.restore(); }
    else if (u > 3.25) { x.save(); x.globalAlpha = seg(u, 3.25, 3.6); x.lineWidth = 16 * s; x.strokeStyle = '#ffe9a0'; x.shadowColor = '#ffd75a'; x.shadowBlur = 40 * s; x.beginPath(); x.arc(cx, cy, RD + 5 * s, 0, 7); x.stroke(); x.restore(); }
    /* de deur: scharnier links, met echte dikte en perspectief */
    { const hx = cx - RD, F = 2300 * s, DK0 = 120 * s, ca = Math.cos(hoek), sa = Math.sin(hoek), P = (r, y, n) => { const X = r * ca + n * sa, Z = r * sa - n * ca, p = F / (F - Z); return [cx + (hx + X - cx) * p, cy + y * p]; };
      const schijf = (n, vul, lijn) => { x.beginPath(); for (let i = 0; i <= 60; i++) { const a = i * Math.PI / 30, [a1, b1] = P(RD + Math.cos(a) * RD * (n ? 0.93 : 1), Math.sin(a) * RD * (n ? 0.93 : 1), n); i ? x.lineTo(a1, b1) : x.moveTo(a1, b1); } x.closePath(); x.fillStyle = vul; x.fill(); if (lijn) { x.lineJoin = 'round'; x.lineWidth = 3 * s; x.strokeStyle = lijn; x.stroke(); } };
      const voor = P(RD * 2, 0, 0)[0] > P(0, 0, 0)[0], bn = P(RD * 2, 0, DK0)[0] < P(0, 0, DK0)[0], NL = 14;
      const scharnier = () => { for (const a of [-1, 1]) { x.fillStyle = '#6e6a63'; rrect(x, hx - 34 * s, cy + a * 110 * s - 42 * s, 42 * s, 84 * s, 10 * s); x.fill(); x.lineWidth = 5 * s; x.strokeStyle = '#3d3a37'; x.stroke(); } };
      if (op > 0.2) scharnier();
      if (op > 0) { if (bn) { for (let i = 0; i <= NL; i++) schijf(DK0 * i / NL, i % 4 === 3 ? '#77736b' : '#8f8b83'); } else for (let i = NL; i >= 0; i--) schijf(DK0 * i / NL, i % 4 === 3 ? '#77736b' : '#8f8b83'); }
      if (voor || bn) { const n = bn ? DK0 : 0, Rr = bn ? RD * 0.93 : RD, c = kluisDeur(Math.round(600 * Math.max(0.5, s)), bn, wiel + op * 0.6), M = 300; x.imageSmoothingQuality = 'high';
        if (op === 0) x.drawImage(c, cx - RD, cy - RD, RD * 2, RD * 2);
        else for (let i = 0; i < M; i++) { const [a, b] = P(RD - Rr + Rr * 2 * i / M, -Rr, n), [a2] = P(RD - Rr + Rr * 2 * (i + 1) / M, 0, n), hh = (cy - b) * 2, l = Math.min(a, a2), d = Math.abs(a2 - a); if (d > 0.05) x.drawImage(c, c.width * i / M, 0, c.width / M, c.height, l, b, d + 0.6, hh); } }
      if (op <= 0.2) scharnier(); }
    /* de drie grendels schuiven bij elke klik weg */
    for (let i = 0; i < 3; i++) { const o = eBack(seg(u, K.klik[i], K.klik[i] + 0.3)), a = (i - 1) * 0.42, px = cx + Math.cos(a) * RD + o * 38 * s, py = cy + Math.sin(a) * RD * 0.95; x.fillStyle = '#4a4744'; rrect(x, px - 34 * s, py - 21 * s, 66 * s, 42 * s, 9 * s); x.fill(); x.fillStyle = GOLD; rrect(x, px - 28 * s, py - 15 * s, 54 * s, 30 * s, 6 * s); x.fill(); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(px - 21 * s, py - 11 * s, 40 * s, 6 * s); }
    /* de postduif luistert mee en schrikt als de deur opengaat */
    if (!kaal) { const schrik = u > K.open && u < K.open + 0.9 ? Math.sin(seg(u, K.open, K.open + 0.9) * Math.PI) : 0, wip = K.klik.reduce((a, k) => a + (u > k && u < k + 0.3 ? Math.sin(seg(u, k, k + 0.3) * Math.PI) * 16 * s : 0), 0);
      duif(x, cx + 372 * s, by - 44 * s - schrik * 70 * s - wip, 1.05 * s, { dir: 1, look: 0.4, lookY: 0.9, f: schrik > 0 ? Math.sin(sec * 24) * 0.7 : -0.15 }); }
    x.restore();
    if (zin > 0) { x.save(); x.globalAlpha = Math.pow(zin, 3); x.fillStyle = '#fdeebb'; x.fillRect(0, 0, w, h); x.restore(); }
    if (kaal) return;
    x.save(); x.globalAlpha = eOut(seg(u, 0.3, 0.7)) * (1 - seg(u, K.open, K.open + 0.5)); x.font = `700 ${46 * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${8 * s}px`; x.fillStyle = G; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('EN DE NUUJE ' + String(st.ptitle || 'Adjudant').toUpperCase() + ' IS…', w / 2, h * 0.07); x.restore();
  }
  /* ===== geheime foto's van de kluis: in het donker door de zoeker, vier flitsen, vier scheve foto's en het stempel GEHEIM ===== */
  const GH = { flits: [0.9, 1.9, 2.8, 3.8], stempel: 5.0, vraag: 5.7 };
  const GH_F = [[0.185, 0.41, -0.13], [0.49, 0.265, 0.06], [0.8, 0.31, 0.13], [0.46, 0.625, -0.05]]; /* plek en draaiing van de foto's */
  let ghC = null;
  const ghDoek = (W, H, f) => { const c = document.createElement('canvas'); c.width = W; c.height = H; f(c.getContext('2d'), W, H); return c; };
  function ghMaak(st) {
    if (ghC) return ghC;
    const kamer = (y, W, H) => { const g = y.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#6d5a86'); g.addColorStop(0.8, '#51436c'); g.addColorStop(0.8, '#3a3050'); g.addColorStop(1, '#2b2440'); y.fillStyle = g; y.fillRect(0, 0, W, H); kluisTeken(y, W, H, 1, 1, st, true); };
    const alles = ghDoek(1280, 720, kamer), WF = 560, HF = 420;
    const uit = (y, zx, zy, z, r) => { y.save(); y.translate(WF / 2, HF / 2); y.rotate(r); y.scale(z, z); y.drawImage(alles, -1280 * zx, -720 * zy); y.restore(); };
    const flits = (y, a, b) => { const g = y.createRadialGradient(WF * a, HF * b, 10, WF * a, HF * b, WF * 0.75); g.addColorStop(0, 'rgba(255,252,235,.55)'); g.addColorStop(0.35, 'rgba(255,250,225,.12)'); g.addColorStop(1, 'rgba(15,8,30,.55)'); y.fillStyle = g; y.fillRect(0, 0, WF, HF); };
    ghC = { alles, foto: [
      /* 1: bewogen, alleen het wiel */
      ghDoek(WF, HF, (y) => { y.fillStyle = '#3a3050'; y.fillRect(0, 0, WF, HF); for (let i = 0; i < 9; i++) { y.globalAlpha = 1 / (i + 1); uit(y, 0.49 + i * 0.0035, 0.56 + i * 0.002, 1.5, -0.16); } y.globalAlpha = 1; flits(y, 0.6, 0.4); }),
      /* 2: de postduif springt voor de lens */
      ghDoek(WF, HF, (y) => { uit(y, 0.5, 0.52, 0.75, 0.05); flits(y, 0.5, 0.45); duif(y, WF * 0.46, HF * 0.62, 2.9, { dir: 1, look: 0.9, lookY: 0.1, f: 0.5, feet: false }); }),
      /* 3: vinger voor de lens */
      ghDoek(WF, HF, (y) => { uit(y, 0.56, 0.5, 0.95, 0.2); flits(y, 0.35, 0.5); y.save(); y.translate(WF * 0.93, HF * 1.02); y.rotate(-0.62); const g = y.createLinearGradient(-90, 0, 90, 0); g.addColorStop(0, '#e79a78'); g.addColorStop(0.5, '#f7c3a2'); g.addColorStop(1, '#d98863'); y.fillStyle = g; rrect(y, -88, -270, 176, 520, 88); y.fill(); y.fillStyle = 'rgba(255,232,220,.85)'; rrect(y, -52, -250, 104, 118, 50); y.fill(); y.strokeStyle = 'rgba(160,80,50,.4)'; y.lineWidth = 5; for (const q of [-70, -54]) { y.beginPath(); y.moveTo(-48, q); y.quadraticCurveTo(0, q + 12, 48, q); y.stroke(); } y.restore(); }),
      /* 4: eindelijk goed */
      ghDoek(WF, HF, (y) => { uit(y, 0.5, 0.56, 0.56, -0.02); flits(y, 0.42, 0.42); }) ] };
    return ghC;
  }
  SC.geheim = (x, w, h, t, st, u) => {
    const s = h / 1080, sec = t / 1000, C = ghMaak(st), F = GH.flits, n = F.filter((f) => u >= f).length, na = n ? u - F[n - 1] : 9, licht = n ? Math.exp(-na * 5) : 0, weg = eInOut(seg(u, F[3] + 0.2, F[3] + 0.9));
    /* de donkere kamer met de kluis; de camera beweegt een beetje (uit de hand) */
    x.fillStyle = '#0c0a18'; x.fillRect(0, 0, w, h);
    { const k = Math.max(w / 1280, h / 720) * 1.12, dx = (Math.sin(sec * 0.9) * 16 + Math.sin(sec * 2.3) * 6) * s, dy = (Math.cos(sec * 1.1) * 11 + Math.sin(sec * 2.9) * 5) * s; x.save(); x.translate(w / 2 + dx, h / 2 + dy); x.rotate(Math.sin(sec * 0.7) * 0.012); x.drawImage(C.alles, -640 * k, -360 * k, 1280 * k, 720 * k); x.restore(); }
    { const g = x.createRadialGradient(w / 2, h * 0.5, h * 0.05, w / 2, h * 0.5, Math.hypot(w, h) * 0.52), d = 1 - licht; g.addColorStop(0, `rgba(10,8,24,${0.74 * d})`); g.addColorStop(0.55, `rgba(10,8,24,${0.9 * d})`); g.addColorStop(1, `rgba(8,6,18,${0.97 * d})`); x.fillStyle = g; x.fillRect(0, 0, w, h); }
    /* de zoeker van het fototoestel */
    if (weg < 1) { const op = eOut(seg(u, 0, 0.4)) * (1 - weg), mx = w * 0.14, my = h * 0.12, L = 90 * s, sl = Math.sin(sec * 5) * 5 * s; x.save(); x.globalAlpha = op * 0.9; x.strokeStyle = '#fff'; x.lineWidth = 6 * s; x.lineCap = 'round'; x.lineJoin = 'round';
      for (const [a, b, c, d] of [[mx, my, 1, 1], [w - mx, my, -1, 1], [mx, h - my, 1, -1], [w - mx, h - my, -1, -1]]) { x.beginPath(); x.moveTo(a + c * L, b); x.lineTo(a, b); x.lineTo(a, b + d * L); x.stroke(); }
      const scherp = F.some((f) => u > f - 0.35 && u < f), R0 = (scherp ? 62 : 78) * s + sl; x.strokeStyle = scherp ? '#7ee08a' : 'rgba(255,255,255,.8)'; x.lineWidth = 5 * s; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(w / 2, h * 0.52, R0, i * Math.PI / 2 + 0.35, i * Math.PI / 2 + 1.22); x.stroke(); }
      if (Math.sin(sec * 6) > -0.3) { x.fillStyle = '#e2342b'; x.beginPath(); x.arc(mx + 46 * s, my + 46 * s, 14 * s, 0, 7); x.fill(); } x.restore(); }
    /* de foto's vallen een voor een op hun plek */
    const PW = Math.min(500 * s, w * 0.3), BR = PW * 0.05, FH = PW * 0.9 * 0.75, PH = FH + BR * 2 + PW * 0.12;
    GH_F.forEach(([fx, fy, r], i) => { const k = seg(u, F[i] + 0.12, F[i] + 0.62); if (k <= 0) return; const e = eOut(k), z = lerp(2.1, i === 3 ? 1.2 : 1, eBack(k)); x.save(); x.globalAlpha = Math.min(1, k * 4); x.translate(lerp(w / 2, w * fx, e), lerp(h * 0.55, h * fy, e)); x.rotate(r + (1 - e) * (i % 2 ? 0.7 : -0.7) + Math.sin(sec * 0.9 + i * 2) * 0.006); x.scale(z, z);
      x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 34 * s; x.shadowOffsetY = 16 * s; x.fillStyle = '#fbf6ea'; rrect(x, -PW / 2, -PH / 2, PW, PH, 7 * s); x.fill(); x.shadowColor = 'transparent';
      x.drawImage(C.foto[i], -PW * 0.45, -PH / 2 + BR, PW * 0.9, FH); const on = 1 - seg(u, F[i] + 0.3, F[i] + 1.1); if (on > 0) { x.fillStyle = `rgba(40,30,55,${on * 0.9})`; x.fillRect(-PW * 0.45, -PH / 2 + BR, PW * 0.9, FH); }
      x.strokeStyle = 'rgba(40,20,10,.25)'; x.lineWidth = 2 * s; x.strokeRect(-PW * 0.45, -PH / 2 + BR, PW * 0.9, FH); x.restore(); });
    /* flits */
    if (n && na < 0.3) { x.fillStyle = `rgba(255,255,250,${Math.pow(1 - na / 0.3, 1.4) * 0.95})`; x.fillRect(0, 0, w, h); }
    /* stempel */
    const sk = seg(u, GH.stempel, GH.stempel + 0.16);
    if (sk > 0) { const na2 = u - GH.stempel - 0.16, tr = na2 > 0 && na2 < 0.3 ? Math.sin(na2 * 70) * (1 - na2 / 0.3) * 7 * s : 0, z = lerp(2.6, 0.86, sk * sk), BW = 900 * s, BH = 236 * s; x.save(); x.globalAlpha = Math.min(1, sk * 1.5); x.translate(w * 0.745 + tr, h * 0.705); x.rotate(-0.12); x.scale(z, z); x.fillStyle = 'rgba(251,246,234,.93)'; rrect(x, -BW / 2, -BH / 2, BW, BH, 22 * s); x.fill(); x.strokeStyle = '#c3202a'; x.lineWidth = 17 * s; rrect(x, -BW / 2, -BH / 2, BW, BH, 22 * s); x.stroke(); x.lineWidth = 5 * s; rrect(x, -BW / 2 + 21 * s, -BH / 2 + 21 * s, BW - 42 * s, BH - 42 * s, 12 * s); x.stroke();
      slab(x, 'GEHEIM!', 0, 6 * s, 172 * s, '#c3202a', { max: BW - 90 * s, depth: 0 }); x.restore(); }
    const vk = eOut(seg(u, GH.vraag, GH.vraag + 0.5));
    if (vk > 0) { x.save(); x.globalAlpha = vk; x.font = `700 ${62 * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${8 * s}px`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = GOLD; x.shadowColor = 'rgba(0,0,0,.8)'; x.shadowBlur = 16 * s; x.fillText('WAT ZIT ER IN DE KLUIS?', w / 2, h * 0.925 + (1 - vk) * 30 * s, w * 0.9); x.restore(); }
  };
  /* ===== 3. prins-onthulling: kluisdeur zwaait open, goud licht, naam letter voor letter, kroon, vuurwerk ===== */
  SC.onthul = (x, w, h, t, st, u) => {
    const s = h / 1080, sec = t / 1000, cx = w / 2, cy = h * 0.5, dw = h * 0.62, dh = h * 0.72;
    const pot = isPot(st), V0 = pot ? 2.4 : KLUIS.naam, open = pot ? eOut(seg(u, 1.6, 2.6)) : 1, glow = pot ? seg(u, 1.6, 2.8) : eOut(seg(u, KLUIS.naam - 0.45, KLUIS.naam));
    if (!pot && u < KLUIS.naam) kluisTeken(x, w, h, u, sec, st);
    /* gouden gloed uit de kluis */
    if (glow > 0) {
      const g = x.createRadialGradient(cx, cy, 10 * s, cx, cy, Math.hypot(w, h) * 0.6 * glow);
      g.addColorStop(0, 'rgba(255,236,160,.95)'); g.addColorStop(0.35, 'rgba(242,182,50,.45)'); g.addColorStop(1, 'rgba(242,182,50,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      rays(x, cx, cy, Math.hypot(w, h), t, 28, 'rgba(242,182,50,.3)', glow);
    }
    if (open < 1 && isPot(st)) {
      /* jeugprins: de Pottentaot komt omhoog, gaat schudden en splijt open */
      const rise = eBack(seg(u, 0, 0.8)), shake = u < 1.6 ? Math.sin(sec * 60) * 4 * s * seg(u, 0.8, 1.6) : 0, H = h * 0.6;
      x.save(); x.globalAlpha = 0.35 * rise; const sp = x.createRadialGradient(cx, h * 0.62, 10 * s, cx, h * 0.62, h * 0.55); sp.addColorStop(0, 'rgba(255,240,200,.9)'); sp.addColorStop(1, 'rgba(255,240,200,0)'); x.fillStyle = sp; x.fillRect(0, 0, w, h); x.restore();
      pottentaot(x, cx, h * 0.98 + (1 - rise) * h * 0.9, H * 0.86, { shake, split: open });
      puffs(x, cx, h * 0.55, h * 0.3, seg(u, 1.6, 2.6));
      x.save(); x.globalAlpha = 1 - seg(u, 1.4, 1.8); x.font = `700 ${46 * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${8 * s}px`; x.fillStyle = G; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('EN DE NUUJE ' + String(st.ptitle || 'Jeugprins').toUpperCase() + ' IS…', w / 2, h * 0.07); x.restore();
    }
    if (u < V0) return;
    const v = u - V0;
    const a1 = eOut(seg(v, 0, 0.4)); if (a1 > 0) { x.save(); x.globalAlpha = a1; x.font = `700 ${50 * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${10 * s}px`; x.fillStyle = G; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ÔS NUUJE ' + String(st.ptitle || 'Jeugprins').toUpperCase(), w / 2, h * 0.36); x.restore(); }
    /* naam letter voor letter */
    const name = st.pname || '? ? ?', f = fit(x, name, w * 0.88, h * 0.26, h * 0.22), size = f.size, line = f.L.join(' ');
    x.save(); x.font = font(size); const full = x.measureText(line).width, sc0 = Math.min(1, (w * 0.9) / full); x.restore();
    const n = line.length, per = 0.11; let shown = 0;
    for (let i = 0; i < n; i++) {
      const k = eBack(seg(v, 0.4 + i * per, 0.4 + i * per + 0.35)); if (k <= 0) continue; shown = i + 1;
      x.save(); x.font = font(size); const px = w / 2 + (x.measureText(line.slice(0, i)).width - full / 2) * sc0, pw = x.measureText(line[i]).width * sc0; x.restore();
      slab(x, line[i], px + pw / 2, h * 0.58 - (1 - k) * h * 0.25, size * sc0, R, { s: lerp(2, 1, k) * (1 + 0.02 * Math.sin(sec * 3 + i)) });
    }
    const done = 0.4 + n * per + 0.3;
    /* kroon zakt neer */
    const ck = eBack(seg(v, done, done + 0.6)); if (ck > 0) {
      x.save(); x.translate(w / 2, lerp(-h * 0.2, h * 0.28, ck) + Math.sin(sec * 2) * 6 * s); steekUitroep(x, 330 * s, sec, st); x.restore();
    }
    if (v > done) { fireworks(x, w, h, t, seg(v, done, done + 0.5)); for (let i = 0; i < 3; i++) { const tb = st.t0 + (V0 + done + i * 1.4) * 1000; burst(x, w, h, t, tb, 80, 0, h, -1.0, 70 + i, true); burst(x, w, h, t, tb, 80, w, h, -Math.PI + 1.0, 75 + i, true); } }
    if (v > done + 1.5) rain(x, w, h, t, 60, true);
  };

  /* ===== 6. applausmeter: de microfoon van de regie meet hoe hard de zaal klapt ===== */
  SC.meter = (x, w, h, t, st, u) => {
    const s = h / 1080, sec = t / 1000, lv = clamp(st.lvl ?? 0, 0, 1), pk = clamp(st.peak ?? 0, 0, 1);
    slab(x, String(st.mtitle || 'Klappemeter').toUpperCase(), w / 2, h * 0.12, h * 0.1, R, { s: lerp(1.5, 1, eBack(seg(u, 0, 0.5))), max: w * 0.8, r: -0.02 });
    const x0 = w * 0.12, x1 = w * 0.88, y0 = h * 0.42, th = h * 0.16, bw = x1 - x0;
    x.save(); x.fillStyle = '#fffaf0'; rrect(x, x0 - 12 * s, y0 - 12 * s, bw + 24 * s, th + 24 * s, (th + 24 * s) / 2); x.fill(); x.lineWidth = 8 * s; x.strokeStyle = INK; x.stroke();
    x.beginPath(); rrect(x, x0, y0, bw, th, th / 2); x.clip();
    const g = x.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, '#2e7d32'); g.addColorStop(0.5, GOLD); g.addColorStop(0.8, O); g.addColorStop(1, '#c8102e');
    x.fillStyle = g; x.fillRect(x0, y0, bw * lv, th);
    x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(x0, y0 + th * 0.12, bw * lv, th * 0.18);
    x.restore();
    for (let i = 0; i <= 10; i++) { const px = x0 + bw * i / 10; x.fillStyle = INK; x.fillRect(px - 2 * s, y0 + th + 18 * s, 4 * s, i % 5 ? 16 * s : 30 * s); }
    if (pk > 0.02) { const px = x0 + bw * pk; x.fillStyle = R; x.beginPath(); x.moveTo(px, y0 - 16 * s); x.lineTo(px - 18 * s, y0 - 50 * s); x.lineTo(px + 18 * s, y0 - 50 * s); x.closePath(); x.fill(); x.font = `700 ${30 * s}px "IBM Plex Sans Condensed", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'bottom'; x.fillText('RECORD', px, y0 - 56 * s); }
    slab(x, `${Math.round(lv * 100)}%`, w / 2, h * 0.78, h * 0.17, lv > 0.85 ? '#c8102e' : lv > 0.5 ? O : G, { s: 1 + lv * 0.08 * Math.sin(sec * 20) });
    x.save(); x.font = font(44 * s); x.fillStyle = G; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(st.lvl == null ? 'Klappe mer!' : lv > 0.85 ? 'Nog heller klappe!' : lv > 0.5 ? 'Heller! Klappe!' : 'Klappe mer!', w / 2, h * 0.93); x.restore();
    if (lv > 0.85) rain(x, w, h, t, 40, true);
  };

  /* poppetje voor de videobel: lijf, armen met handen die gebaren, hoofd (foto of getekend) */
  const vbFaceCv = {};
  /** aangewezen mondpunten 'fotoId|lx,ly,rx,ry,mx,my,kx,ky' (0..1 in de foto); alleen geldig voor dezelfde foto */
  function vbMouth(v, id) { if (!v || !id) return null; const [pid, nums] = String(v).split('|'); if (pid !== id || !nums) return null; const a = nums.split(',').map(Number); return a.length === 8 && a.every((n) => isFinite(n)) && a[0] < a[4] && a[4] < a[2] ? a : null; }
  /** uitgeknipt gezicht 'fotoId|x,y,x,y,…' (rand langs het hoofd, 0..1 in de foto); alleen geldig voor dezelfde foto */
  const vbKnC = new Map();
  function vbKnip(v, id) { if (!v || !id) return null; const ky = id + ' ' + v; if (vbKnC.has(ky)) return vbKnC.get(ky); const [pid, nums] = String(v).split('|'), a = pid === id && nums ? nums.split(',').map(Number) : [], ok = a.length >= 12 && a.length <= 800 && a.length % 2 === 0 && a.every((n) => isFinite(n)) ? a : null; if (vbKnC.size > 12) vbKnC.clear(); vbKnC.set(ky, ok); return ok; }
  /* het hoofd één keer klein en klaar uitknippen en bewaren. Vroeger werd elk beeld honderden keren uit de grote foto getekend: dat haperde */
  const vbBakM = new WeakMap();
  function vbBak(pic, iw, ih, k, kn, reg) {
    let M = vbBakM.get(pic); if (!M) vbBakM.set(pic, M = { L: [] });
    let [rx, ry, rw, rh] = reg; rx = Math.max(0, Math.floor(rx)); ry = Math.max(0, Math.floor(ry)); rw = Math.min(iw, Math.ceil(reg[0] + reg[2])) - rx; rh = Math.min(ih, Math.ceil(reg[1] + reg[3])) - ry;
    if (!(rw > 1 && rh > 1)) return null;
    const q = Math.min(1, Math.pow(2, Math.ceil(Math.log2(k) * 2) / 2)), hit = M.L.find((b) => b.kn === kn && b.q === q && b.rx === rx && b.ry === ry && b.rw === rw && b.rh === rh); if (hit) return hit;
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(rw * q)); c.height = Math.max(1, Math.round(rh * q)); const g = c.getContext('2d'), qx = c.width / rw, qy = c.height / rh; g.imageSmoothingQuality = 'high';
    if (kn) { const n = kn.length / 2, X = (i) => (kn[(i % n) * 2] * iw - rx) * qx, Y = (i) => (kn[(i % n) * 2 + 1] * ih - ry) * qy; g.beginPath(); g.moveTo((X(0) + X(1)) / 2, (Y(0) + Y(1)) / 2); for (let i = 1; i <= n; i++) g.quadraticCurveTo(X(i), Y(i), (X(i) + X(i + 1)) / 2, (Y(i) + Y(i + 1)) / 2); g.closePath(); g.clip(); }
    g.drawImage(pic, rx, ry, rw, rh, 0, 0, c.width, c.height);
    const b = { kn, q, rx, ry, rw, rh, c, qx, qy }; M.L.push(b); if (M.L.length > 8) M.L.shift(); return b;
  }
  function vbDoll(x, cx, base, HR, top, sec, ph, talk, act, pic, P, L) {
    const u = HR / 125, bob = Math.sin(sec * 1.4 + ph) * 6 * u;
    const hy = Math.max(top + HR * 1.15 + 8 * u, base - 170 * u - HR * 1.15) + bob, shY = base - 150 * u + bob * 0.5;
    x.fillStyle = L.body; x.beginPath(); x.ellipse(cx, base + 40 * u, 190 * u, 230 * u, 0, Math.PI, 0); x.fill();
    if (L.chain) { x.fillStyle = GOLD; for (let i = 0; i <= 10; i++) { const an = Math.PI * (0.18 + 0.64 * i / 10); x.beginPath(); x.arc(cx + Math.cos(an) * 95 * u, hy + HR * 1.05 + Math.sin(an) * 70 * u - 30 * u, 9 * u, 0, 7); x.fill(); } x.beginPath(); x.arc(cx, hy + HR * 1.05 + 52 * u, 20 * u, 0, 7); x.fill(); }
    const hands = [];
    for (const sd of [-1, 1]) {
      const f = sec * (2.1 + (sd > 0 ? 0.43 : 0)) + ph + (sd > 0 ? 1.7 : 0);
      /* rust: handen gevouwen voor de buik; praten: handen omhoog en opzij, ze gebaren mee */
      const g = act * (0.7 + 0.3 * Math.sin(f)), ex = cx + sd * 225 * u, ey = base - 45 * u + bob * 0.5;
      let hx = cx + sd * lerp(70 * u, 215 * u + 30 * u * Math.sin(f * 0.7), act), hyy = lerp(base - 25 * u, base - 135 * u - 95 * u * g, act) + Math.sin(f * 2.6) * 12 * u * act + bob * 0.5;
      /* dag zeggen: één hand omhoog naast het hoofd en zwaaien */
      if (P.zw > 0 && sd > 0) { hx = lerp(hx, cx + 235 * u + Math.sin(sec * 10.5) * 42 * u, P.zw); hyy = lerp(hyy, Math.max(top + 45 * u, hy + HR * 0.2) - Math.abs(Math.cos(sec * 10.5)) * 8 * u, P.zw); }
      for (const [lw, col] of [[56 * u, 'rgba(0,0,0,.28)'], [46 * u, L.body]]) { x.strokeStyle = col; x.lineWidth = lw; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(cx + sd * 140 * u, shY); x.lineTo(ex, ey); x.lineTo(hx, hyy + 26 * u); x.stroke(); }
      hands.push([hx, hyy, sd, f]);
    }
    const wide = Array.isArray(talk) ? talk[1] : 1; talk = Array.isArray(talk) ? talk[0] : talk;
    if (pic) {
      const iw = pic.naturalWidth || pic.videoWidth || pic.width, ih = pic.naturalHeight || pic.videoHeight || pic.height, fx = +P.fx || 0.5, fy = +P.fy || 0.4, fz = +P.fz || 0.55, my = +P.my || 0.52;
      const k = (2 * HR) / (fz * iw), ix = cx - fx * iw * k, iy = hy - fy * ih * k, mY = iy + my * ih * k, gap = talk * HR * 0.3;
      /* hoofd knikt een heel klein beetje mee met het praten */
      x.save(); x.translate(cx, hy + HR); x.rotate(Math.sin(sec * 1.7 + ph) * 0.03 * act + talk * 0.015); x.translate(-cx, -hy - HR);
      const kn = P.kn || null; let reg = [fx * iw - HR / k * 1.03, fy * ih - HR / k * 1.18, HR / k * 2.06, HR / k * 2.36];
      if (kn) { let a = 9, b = 9, c = -9, d = -9; for (let i = 0; i < kn.length; i += 2) { a = Math.min(a, kn[i]); c = Math.max(c, kn[i]); b = Math.min(b, kn[i + 1]); d = Math.max(d, kn[i + 1]); } reg = [a * iw - 2, b * ih - 2, (c - a) * iw + 4, (d - b) * ih + 4]; }
      const B = pic.videoWidth ? { c: pic, rx: 0, ry: 0, rw: iw, rh: ih, qx: 1, qy: 1 } : vbBak(pic, iw, ih, k, kn, reg) || { c: pic, rx: 0, ry: 0, rw: iw, rh: ih, qx: 1, qy: 1 };
      const uit = (sx, sy, sw, sh, dx, dy, dw, dh) => { if (sh > 0) g.drawImage(B.c, (sx - B.rx) * B.qx, (sy - B.ry) * B.qy, sw * B.qx, sh * B.qy, dx, dy, dw, dh); };
      x.save(); if (!kn) { x.beginPath(); x.ellipse(cx, hy, HR, HR * 1.15, 0, 0, 7); x.clip(); }
      /* gezicht eerst los tekenen (pixel-recht), zodat de verschoven kolommen geen streepjes geven */
      const ow = Math.ceil(kn ? B.rw * k + HR * 0.2 : HR * 2) + 4, oh = Math.ceil(kn ? B.rh * k + HR * 0.5 : HR * 2.3) + 4, ox0 = Math.floor(kn ? ix + B.rx * k - HR * 0.1 : cx - ow / 2), oy0 = Math.floor(kn ? iy + B.ry * k : hy - oh / 2);
      const ocv = vbFaceCv[ph] || (vbFaceCv[ph] = document.createElement('canvas')); if (ocv.width !== ow || ocv.height !== oh) { ocv.width = ow; ocv.height = oh; }
      const g = ocv.getContext('2d'); g.setTransform(1, 0, 0, 1, -ox0, -oy0); g.clearRect(ox0, oy0, ow, oh);
      if (!kn) { g.fillStyle = '#3a2a22'; g.fillRect(cx - HR * 2, hy - HR * 2, HR * 4, HR * 4); }
      g.drawImage(B.c, ix + B.rx * k, iy + B.ry * k, B.rw * k, B.rh * k);
      /* mond: precies langs de aangewezen lippen (mondhoeken, midden, kin); anders geschat vanaf de mondlijn */
      const mp = P.mp, D = (px, py) => [ix + px * iw * k, iy + py * ih * k];
      const [Lx, Ly] = mp ? D(mp[0], mp[1]) : [cx - HR * 0.3, mY], [Rx, Ry] = mp ? D(mp[2], mp[3]) : [cx + HR * 0.3, mY];
      const [Cx, Cy] = mp ? D(mp[4], mp[5]) : [cx, mY], [Kx, Ky] = mp ? D(mp[6], mp[7]) : [cx, mY + HR * 0.55];
      const lipY = (X) => { const q = clamp(X, Lx, Rx); return Ly * ((q - Cx) * (q - Rx)) / ((Lx - Cx) * (Lx - Rx)) + Cy * ((q - Lx) * (q - Rx)) / ((Cx - Lx) * (Cx - Rx)) + Ry * ((q - Lx) * (q - Cx)) / ((Rx - Lx) * (Rx - Cx)); };
      const xm = (Lx + Rx) / 2, mw = Math.max(4, (Rx - Lx) / 2), gapM = talk * clamp((Ky - Cy) * 0.42, HR * 0.08, HR * 0.4);
      if (gapM > 0.6 && Rx - Lx > 6 && Ky > Cy + 4) {
        const mo = mw * clamp(wide, 0.7, 1), jw = Math.max(mw * 1.8, Math.abs(Kx - xm) + mw * 1.4);
        const offLip = (X) => { const q = (X - xm) / mo; return Math.abs(q) >= 1 ? 0 : gapM * Math.pow(1 - q * q, 0.6); };
        const offJaw = (X) => { const q = (X - Kx) / jw; return Math.abs(q) >= 1 ? 0 : gapM * 0.9 * Math.pow(Math.cos(q * Math.PI / 2), 2); };
        const band = 2.5 / k, SB = HR > 90 ? 2 : 1, onder = B.ry + B.rh;
        for (let X = Math.floor(Math.min(xm, Kx) - jw); X < Math.max(xm, Kx) + jw; X += SB) {
          const xh = X + SB / 2, oL = offLip(xh), oJ = offJaw(xh); if (X + SB <= ix + B.rx * k || X >= ix + (B.rx + B.rw) * k) continue; if (oL < 0.25 && oJ < 0.25) continue;
          const s0 = lipY(xh), sx = (X - ix) / k, ss = (s0 - iy) / k, sk = (Ky - iy) / k; if (sk <= ss + 1) continue;
          uit(sx, ss - band, SB / k, band, X, s0 - 2.5, SB, oL + 2.6);
          uit(sx, ss, SB / k, sk - ss, X, s0 + oL, SB, (Ky + oJ) - (s0 + oL));
          uit(sx, sk, SB / k, onder - sk, X, Ky + oJ, SB, (onder - sk) * k);
        }
        /* mondholte: tussen de bovenlip (blijft staan) en de onderlip (zakt mee) */
        const N = 32, topY = (X) => lipY(X) - offLip(X) * 0.06, botY = (X) => lipY(X) + offLip(X);
        const path = () => { g.beginPath(); for (let i = 0; i <= N; i++) { const X = xm - mo + (i / N) * 2 * mo; i ? g.lineTo(X, topY(X)) : g.moveTo(X, topY(X)); } for (let i = N; i >= 0; i--) { const X = xm - mo + (i / N) * 2 * mo; g.lineTo(X, botY(X)); } g.closePath(); };
        const cyM = lipY(xm);
        g.save(); path(); const mg = g.createLinearGradient(0, cyM, 0, cyM + gapM); mg.addColorStop(0, '#140505'); mg.addColorStop(1, '#3a1414'); g.fillStyle = mg; g.fill(); g.clip();
        g.fillStyle = 'rgba(150,64,66,.55)'; g.beginPath(); g.ellipse(xm, cyM + gapM * 1.05, mo * 0.55, gapM * 0.42, 0, 0, 7); g.fill();
        const sh = g.createLinearGradient(0, cyM - 2, 0, cyM + gapM * 0.45); sh.addColorStop(0, 'rgba(0,0,0,.6)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sh; g.fillRect(xm - mo, cyM - gapM, mo * 2, gapM * 1.5);
        g.restore();
        g.save(); path(); g.strokeStyle = 'rgba(70,25,25,.4)'; g.lineWidth = Math.max(0.8, HR * 0.008); g.stroke(); g.restore();
      }
      x.drawImage(ocv, ox0, oy0);
      x.restore(); x.restore();
      if (!kn) { x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 3 * u; x.beginPath(); x.ellipse(cx, hy, HR, HR * 1.15, 0, 0, 7); x.stroke(); }
    } else {
      x.fillStyle = L.skin; x.beginPath(); x.arc(cx, hy, HR * 0.95, 0, 7); x.fill();
      x.fillStyle = L.hair; x.beginPath(); x.arc(cx, hy - HR * 0.06, HR * 1.01, Math.PI * 1.05, Math.PI * 1.95); x.fill();
      x.fillStyle = INK; x.beginPath(); x.arc(cx - HR * 0.33, hy - HR * 0.02, HR * 0.09, 0, 7); x.arc(cx + HR * 0.33, hy - HR * 0.02, HR * 0.09, 0, 7); x.fill();
      x.fillStyle = '#7a2418'; x.beginPath(); x.ellipse(cx, hy + HR * 0.4, HR * 0.24, HR * 0.06 + talk * HR * 0.14, 0, 0, 7); x.fill();
    }
    for (const [hx, hyy, sd, f] of hands) {
      x.fillStyle = '#fff'; x.beginPath(); x.ellipse(hx, hyy + 30 * u, 27 * u, 12 * u, 0, 0, 7); x.fill();
      x.save(); x.translate(hx, hyy); x.rotate(sd * (0.25 + 0.25 * Math.sin(f * 1.3) * act));
      x.fillStyle = L.skin; x.strokeStyle = 'rgba(0,0,0,.22)'; x.lineWidth = 2.5 * u;
      x.beginPath(); x.ellipse(0, 0, 27 * u, 31 * u, 0, 0, 7); x.fill(); x.stroke();
      x.beginPath(); x.ellipse(-sd * 25 * u, 6 * u, 10 * u, 17 * u, -sd * 0.6, 0, 7); x.fill(); x.stroke();
      x.restore();
    }
  }
  const MIN_LOOK = { body: '#c0402a', skin: '#f2c9a5', hair: '#5a3a22' }, BM_LOOK = { body: '#2b3446', skin: '#f2c9a5', hair: '#3b2a1e', chain: true };

  /* het kantoor van de minister wordt per gesprek feestelijker: 1 = een slinger, 2 = ballonnen en serpentines, 3 = alles vol met confetti */
  const VBK = ['#d8323f', '#f2b51d', '#2f9a4a'];
  function vbFeest(x, X, Y, W, H, n, sec, voor) {
    if (!n) return;
    const s = H / 900, slinger = (y0, zak, k0, sw) => {
      const P = (q) => [X + q * W, Y + y0 * s + zak * s * 4 * q * (1 - q) + Math.sin(sec * 1.1 + q * 6 + k0) * 3 * s];
      x.strokeStyle = '#5b4a3a'; x.lineWidth = 3 * s; x.beginPath(); for (let i = 0; i <= 40; i++) { const p = P(i / 40); i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); } x.stroke();
      const N = Math.max(6, Math.round(W / (86 * s)));
      for (let i = 0; i < N; i++) { const a = P((i + 0.12) / N), b = P((i + 0.88) / N), mx = (a[0] + b[0]) / 2 + Math.sin(sec * 1.7 + i) * 4 * s, my = (a[1] + b[1]) / 2 + sw * s;
        x.fillStyle = VBK[(i + k0) % 3]; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.lineTo(mx, my); x.closePath(); x.fill();
        x.fillStyle = 'rgba(0,0,0,.13)'; x.beginPath(); x.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); x.lineTo(b[0], b[1]); x.lineTo(mx, my); x.closePath(); x.fill(); }
    };
    const ballon = (px, py, r, c, i) => { const bx = px + Math.sin(sec * 0.8 + i * 2) * 7 * s, by = py + Math.sin(sec * 1.1 + i) * 6 * s;
      x.strokeStyle = 'rgba(70,60,60,.55)'; x.lineWidth = 2 * s; x.beginPath(); x.moveTo(bx, by + r * 1.2); x.bezierCurveTo(bx + 10 * s, by + r * 2.2, px - 12 * s, by + r * 3, px, py + r * 4.4); x.stroke();
      x.fillStyle = c; x.beginPath(); x.moveTo(bx, by + r * 1.12); x.lineTo(bx - r * 0.13, by + r * 1.3); x.lineTo(bx + r * 0.13, by + r * 1.3); x.closePath(); x.fill();
      x.beginPath(); x.moveTo(bx, by + r * 1.18); x.bezierCurveTo(bx - r * 0.75, by + r * 0.8, bx - r * 1.05, by + r * 0.1, bx - r * 0.96, by - r * 0.25); x.bezierCurveTo(bx - r * 0.8, by - r * 1.3, bx + r * 0.8, by - r * 1.3, bx + r * 0.96, by - r * 0.25); x.bezierCurveTo(bx + r * 1.05, by + r * 0.1, bx + r * 0.75, by + r * 0.8, bx, by + r * 1.18); x.fill();
      const g = x.createRadialGradient(bx - r * 0.35, by - r * 0.45, r * 0.05, bx, by, r * 1.25); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(0.22, 'rgba(255,255,255,.18)'); g.addColorStop(0.6, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.34)'); x.fillStyle = g; x.fill(); };
    x.save(); x.beginPath(); x.rect(X, Y, W, H); x.clip();
    if (!voor) {
      if (n > 2) { const lg = x.createRadialGradient(X + W / 2, Y + H * 0.45, 0, X + W / 2, Y + H * 0.45, W * 0.7); lg.addColorStop(0, 'rgba(255,214,120,.55)'); lg.addColorStop(1, 'rgba(255,150,60,.22)'); x.fillStyle = lg; x.fillRect(X, Y, W, H); }
      if (n > 1) for (let i = 0; i < (n > 2 ? 9 : 5); i++) { const px = X + W * (n > 2 ? [0.30, 0.40, 0.50, 0.60, 0.70, 0.79, 0.88, 0.95, 0.22][i] : [0.33, 0.67, 0.78, 0.90, 0.24][i]); x.strokeStyle = VBK[(i + 1) % 3]; x.lineWidth = 9 * s; x.beginPath(); const L = (250 + 170 * rnd(i + 4)) * s; for (let q = 0; q <= 40; q++) { const yy = Y + L * q / 40, xx = px + Math.sin(q * 0.75 + sec * 0.9 + i) * 15 * s; q ? x.lineTo(xx, yy) : x.moveTo(xx, yy); } x.stroke(); }
      slinger(18, 62, 0, 74); if (n > 2) { slinger(96, 92, 1, 70); }
      if (n > 1) { const T = [[0.10, 0.52, 62], [0.165, 0.44, 56], [0.225, 0.55, 58], [0.80, 0.46, 60], [0.865, 0.38, 64], [0.93, 0.48, 58]]; const E = n > 2 ? [[0.05, 0.66, 60], [0.29, 0.42, 50], [0.735, 0.36, 52], [0.97, 0.62, 60], [0.30, 0.66, 46], [0.71, 0.60, 48]] : []; [...E, ...T].forEach((b, i) => ballon(X + b[0] * W, Y + b[1] * H, b[2] * s, VBK[i % 3], i)); }
    } else if (n > 2) {
      for (let i = 0; i < 130; i++) { const z = 0.5 + rnd(i + 9), q = (rnd(i) + sec * (0.05 + 0.05 * rnd(i + 3)) * z) % 1, px = X + ((rnd(i + 1) + 0.03 * Math.sin(sec * 1.3 + i)) % 1) * W, py = Y + q * (H + 40 * s) - 20 * s; x.save(); x.translate(px, py); x.rotate(sec * (1 + rnd(i + 2) * 2) + i); x.scale(1, Math.cos(sec * (2 + 3 * rnd(i + 5)) + i)); x.fillStyle = [...VBK, '#ffffff', '#3a78c9'][i % 5]; x.fillRect(-8 * s * z, -5 * s * z, 16 * s * z, 10 * s * z); x.restore(); }
      for (let i = 0; i < 90; i++) { x.save(); x.translate(X + rnd(i + 20) * W, Y + H - rnd(i + 21) * 16 * s); x.rotate(i); x.fillStyle = [...VBK, '#ffffff', '#3a78c9'][i % 5]; x.fillRect(-9 * s, -5 * s, 18 * s, 10 * s); x.restore(); }
    }
    x.restore();
  }

  /* ===== 8. videobel met Den Haag ===== */
  /* stilstaande stukken één keer tekenen en als plaatje bewaren */
  const vastM = new Map();
  function vast(x, key, X, Y, W, H, fn) {
    X = Math.floor(X); Y = Math.floor(Y); W = Math.ceil(W) + 1; H = Math.ceil(H) + 1; const ky = [key, X, Y, W, H].join('|'); let c = vastM.get(ky);
    if (!c) { c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.translate(-X, -Y); fn(g); if (vastM.size > 14) vastM.delete(vastM.keys().next().value); vastM.set(ky, c); }
    x.drawImage(c, X, Y);
  }
  /* ===== lichtjes in de donkere straat (punt 19): een straat in Beek bij nacht. Eerst alleen de maan, dan gaat van achter naar voren alles aan:
     de klok, de lantaarns en de lichtslingers over de straat. Wat aan is wordt één keer getekend en bewaard, dus het blijft licht voor de Mac ===== */
  const ST_F = 1150, ST_VX = 960, ST_VY = 640, ST_W = 5.2, ST_EIND = 52;
  const stP = (X, Y, Z) => [ST_VX + ST_F * X / Z, ST_VY - ST_F * (Y - 1.75) / Z];
  /* huizen: [kant, z voor, z achter, goothoogte, nok, kleur, gevel] ; gevel p = punt, t = trap, l = lijstgevel */
  const ST_H = (() => { const L = [], kl = ['#9a4f3a', '#d8c49a', '#7d3f33', '#c9a77a', '#8a5a48', '#e0d2b4', '#a5614a', '#b98d62'], G = 'ptlplpt'; for (const sd of [-1, 1]) { let z = 3.1, i = sd > 0 ? 3 : 0; while (z < 47) { const b = 4.3 + 2.4 * rnd(i * 3.3 + 1), go = 5 + 2.1 * rnd(i * 5.1 + 2); L.push({ sd, a: z, b: z + b, go, top: go + 2.2 + 1.3 * rnd(i * 2.7), k: kl[(i * 3 + (sd > 0 ? 2 : 0)) % 8], g: G[(i * 2 + (sd > 0 ? 1 : 0)) % 7], n: i }); z += b; i++; } } return L.sort((p, q) => q.a - p.a); })();
  /* lichtslingers van achter naar voren: [z, hoogte] */
  const ST_S = [[43, 7.6], [34, 7.4], [27, 7.2], [21.5, 7], [17, 6.9], [13.6, 6.8], [10.9, 6.6], [8.6, 6.2]];
  const ST_L = [[30, -1], [30, 1], [20, -1], [20, 1], [12.6, -1], [12.6, 1]];
  const ST_T0 = 2.6, ST_DT = 1.35, ST_KL = ['#ff4b3e', '#ffc93c', '#41c463', '#ffe9b0'];
  const stMix = (c, l, warm) => { const n = parseInt(c.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255; return warm ? `rgb(${r * l * 1.02 | 0},${g * l * 0.78 | 0},${b * l * 0.56 | 0})` : `rgb(${r * l * 0.62 | 0},${g * l * 0.72 | 0},${(b * l + 26) | 0})`; };
  const stPad = (x, P) => { x.beginPath(); P.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); };
  function stHuis(x, H, aan) {
    const { sd, a, b, go, top, g, n } = H, X = sd * ST_W, m = (a + b) / 2, F = (z, y) => stP(X, y, z), far = Math.min(1, 9 / a), l = aan ? 0.5 + 0.18 * far : 0.13 + 0.05 * far;
    /* dak en zijmuur, schuin naar achteren */
    const Q = (z, y) => stP(sd * (ST_W + 5), y, z);
    x.fillStyle = aan ? '#2a1a1e' : '#0d1022'; stPad(x, [F(a, 0), F(a, go), Q(a, go), Q(a, 0)]); x.fill();
    x.fillStyle = aan ? '#38231f' : '#10142a'; stPad(x, [F(a, go), Q(a, go), Q(m, top), F(m, top)]); x.fill();
    /* gevel */
    const P = [F(a, 0), F(a, go)]; if (g === 'p') P.push(F(m, top)); else if (g === 't') { const N = 4; for (let i = 0; i < N; i++) { const z = lerp(a, m - 0.35, i / N), z2 = lerp(a, m - 0.35, (i + 1) / N), y = lerp(go, top, (i + 1) / N); P.push(F(z, y), F(z2, y)); } for (let i = N - 1; i >= 0; i--) { const z = lerp(b, m + 0.35, (i + 1) / N), z2 = lerp(b, m + 0.35, i / N), y = lerp(go, top, (i + 1) / N); P.push(F(z, y), F(z2, y)); } } else P.push(F(a, go + 0.7), F(b, go + 0.7));
    P.push(F(b, go), F(b, 0)); stPad(x, P);
    const y0 = F(a, top)[1], y1 = F(a, 0)[1], gr = x.createLinearGradient(0, y0, 0, y1); if (aan) { gr.addColorStop(0, stMix(H.k, l * 0.62, true)); gr.addColorStop(0.45, stMix(H.k, l * 1.35, true)); gr.addColorStop(1, stMix(H.k, l * 0.8, true)); } else { gr.addColorStop(0, stMix(H.k, l * 1.25)); gr.addColorStop(1, stMix(H.k, l * 0.7)); } x.fillStyle = gr; x.fill();
    x.save(); x.clip();
    /* metselwerk en plint */
    x.strokeStyle = aan ? 'rgba(40,14,8,.17)' : 'rgba(0,0,10,.2)'; x.lineWidth = Math.max(0.6, 7 / a); if (a < 22) { /* losse bakstenen, hier en daar een donkerder of lichter */
      const N = a < 9 ? 150 : 60; for (let i = 0; i < N; i++) { const z = a + rnd(n * 11 + i * 1.3) * (b - a), y = 0.6 + Math.floor(rnd(n * 5 + i * 2.7) * 58) * 0.13; x.fillStyle = rnd(i + n) > 0.5 ? (aan ? 'rgba(50,14,6,.2)' : 'rgba(0,0,12,.22)') : (aan ? 'rgba(255,220,160,.16)' : 'rgba(150,170,230,.05)'); stPad(x, [F(z, y), F(z, y + 0.1), F(z + 0.27, y + 0.1), F(z + 0.27, y)]); x.fill(); } }
    x.fillStyle = aan ? 'rgba(30,14,14,.45)' : 'rgba(0,0,8,.4)'; stPad(x, [F(a, 0), F(a, 0.55), F(b, 0.55), F(b, 0)]); x.fill();
    x.restore();
    if (g === 'l') { x.fillStyle = stMix('#efe6d0', aan ? 0.72 : 0.2, aan); stPad(x, [F(a, go + 0.55), F(a, go + 0.95), F(b, go + 0.95), F(b, go + 0.55)]); x.fill(); }
    x.strokeStyle = aan ? 'rgba(20,8,8,.55)' : 'rgba(2,3,14,.7)'; x.lineWidth = Math.max(0.8, 10 / a); x.beginPath(); const e0 = F(a, 0), e1 = F(a, go); x.moveTo(e0[0], e0[1]); x.lineTo(e1[0], e1[1]); x.stroke();
    /* ramen: twee lagen en één in de punt; aan = warm licht achter de gordijnen */
    const br = b - a, W = (z, y, wz, hy, licht, luik) => {
      const kz = stMix('#efe6d0', aan ? 0.78 : 0.22, aan); x.fillStyle = kz; stPad(x, [F(z - 0.12, y - 0.12), F(z - 0.12, y + hy + 0.12), F(z + wz + 0.12, y + hy + 0.12), F(z + wz + 0.12, y - 0.12)]); x.fill();
      if (luik && a > 5) { x.fillStyle = stMix(n % 2 ? '#2f7a4a' : '#a83228', aan ? 0.75 : 0.24, aan); for (const [p, q] of [[z - 0.5, z - 0.14], [z + wz + 0.14, z + wz + 0.5]]) { stPad(x, [F(p, y - 0.05), F(p, y + hy + 0.05), F(q, y + hy + 0.05), F(q, y - 0.05)]); x.fill(); } }
      const A = F(z, y + hy), B2 = F(z, y), C = F(z + wz, y), D = F(z + wz, y + hy); stPad(x, [A, B2, C, D]);
      if (licht) { const q = x.createLinearGradient(0, A[1], 0, B2[1]); q.addColorStop(0, '#ffe6a0'); q.addColorStop(1, '#f2a03c'); x.fillStyle = q; } else x.fillStyle = aan ? '#2b2434' : '#0b1024'; x.fill();
      if (licht) { x.fillStyle = 'rgba(190,60,30,.5)'; for (const f of [0, 1]) { const zz = f ? z + wz : z, d = f ? -1 : 1; stPad(x, [F(zz, y + hy), F(zz + d * wz * 0.36, y + hy), F(zz + d * wz * 0.14, y + hy * 0.42), F(zz, y + hy * 0.3)]); x.fill(); } }
      else { x.fillStyle = 'rgba(150,180,230,.10)'; stPad(x, [F(z, y + hy), F(z + wz * 0.5, y + hy), F(z + wz * 0.15, y), F(z, y)]); x.fill(); }
      x.strokeStyle = kz; x.lineWidth = Math.max(0.7, 60 / (a * 9)); x.beginPath(); let p = F(z + wz / 2, y), q = F(z + wz / 2, y + hy); x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); p = F(z, y + hy * 0.62); q = F(z + wz, y + hy * 0.62); x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); x.stroke();
    };
    const dz = a + br * (n % 2 ? 0.12 : 0.66), wz = br * 0.2, licht = (i) => aan && rnd(n * 7.1 + i * 3.7 + H.sd) > 0.3;
    for (const [i, f] of [[0, 0.12], [1, 0.42], [2, 0.7]]) { const z = a + br * f; if (Math.abs(z - dz) > br * 0.2) W(z, 1.05, wz, 1.45, licht(i), true); if (go > 4) W(z, 3.55, wz, Math.min(1.35, go - 4), licht(i + 4), true); }
    if (g !== 'l' && top - go > 2.3) W(m - 0.35, go + 0.35, 0.7, 0.85, licht(9), false);
    /* voordeur met bovenlicht en stoepje */
    x.fillStyle = stMix('#efe6d0', aan ? 0.75 : 0.2, aan); stPad(x, [F(dz - 0.12, 0), F(dz - 0.12, 2.75), F(dz + 1.12, 2.75), F(dz + 1.12, 0)]); x.fill();
    x.fillStyle = stMix(['#2f6a45', '#a22f26', '#2c4a7a'][n % 3], aan ? 0.8 : 0.26, aan); stPad(x, [F(dz, 0.15), F(dz, 2.15), F(dz + 1, 2.15), F(dz + 1, 0.15)]); x.fill();
    x.fillStyle = aan ? '#ffd98a' : '#0b1024'; stPad(x, [F(dz, 2.25), F(dz, 2.65), F(dz + 1, 2.65), F(dz + 1, 2.25)]); x.fill();
  }
  /* de kerktoren van Beek achter in de straat, met de klok op elf over elf */
  function stKerk(x, aan) {
    const k = ST_F / 64, C = 960 - 8, G = stP(0, 0, 64)[1], c = aan ? '#5b4a5e' : '#161a36', d = aan ? '#453850' : '#10142c', R2 = (a, y, b, y2) => x.fillRect(C + a * k, G - y2 * k, (b - a) * k, (y2 - y) * k);
    x.fillStyle = d; R2(-9, 0, 9, 6.5); stPad(x, [[C - 9.4 * k, G - 6.5 * k], [C - 7 * k, G - 11 * k], [C + 7 * k, G - 11 * k], [C + 9.4 * k, G - 6.5 * k]]); x.fill();
    x.fillStyle = c; R2(-2.9, 0, 2.9, 20); x.fillStyle = 'rgba(0,0,12,.28)'; R2(1, 0, 2.9, 20); x.fillStyle = d; R2(-3.2, 19.6, 3.2, 20.2); R2(-3.1, 12.6, 3.1, 13);
    stPad(x, [[C - 3.3 * k, G - 20.2 * k], [C, G - 25 * k], [C + 3.3 * k, G - 20.2 * k]]); x.fill();
    x.strokeStyle = d; x.lineWidth = 2.2; x.beginPath(); x.moveTo(C, G - 25 * k); x.lineTo(C, G - 27 * k); x.moveTo(C - 0.55 * k, G - 26.2 * k); x.lineTo(C + 0.55 * k, G - 26.2 * k); x.stroke();
    x.fillStyle = aan ? '#ffc766' : '#080b1c'; for (const q of [-1.1, 1.1]) { x.beginPath(); x.moveTo(C + (q - 0.5) * k, G - 13.6 * k); x.lineTo(C + (q - 0.5) * k, G - 15 * k); x.arc(C + q * k, G - 15 * k, 0.5 * k, Math.PI, 0); x.lineTo(C + (q + 0.5) * k, G - 13.6 * k); x.fill(); }
    const cy = G - 17.6 * k; x.fillStyle = aan ? '#fff3cf' : '#2a3054'; x.beginPath(); x.arc(C, cy, 1.35 * k, 0, 7); x.fill(); x.strokeStyle = aan ? '#3a2417' : '#0b0f22'; x.lineWidth = 2.4; x.stroke(); x.lineCap = 'round'; x.beginPath();
    for (const [u, L] of [[(11 + 11 / 60) / 12, 0.72], [11 / 60, 1.05]]) { x.moveTo(C, cy); x.lineTo(C + Math.sin(u * 2 * Math.PI) * L * k, cy - Math.cos(u * 2 * Math.PI) * L * k); } x.stroke();
    if (aan) { const g = x.createRadialGradient(C, cy, 0, C, cy, 7 * k); g.addColorStop(0, 'rgba(255,220,140,.5)'); g.addColorStop(1, 'rgba(255,200,110,0)'); x.globalCompositeOperation = 'lighter'; x.fillStyle = g; x.fillRect(C - 8 * k, cy - 8 * k, 16 * k, 16 * k); x.globalCompositeOperation = 'source-over'; }
  }
  function stWeg(x) {
    const H0 = stP(0, 0, 60)[1], g = x.createLinearGradient(0, H0, 0, 1080); g.addColorStop(0, '#12152c'); g.addColorStop(1, '#1b1e36'); x.fillStyle = g; x.fillRect(0, H0, 1920, 1080 - H0);
    /* stoepen */
    for (const sd of [-1, 1]) { x.fillStyle = '#23263f'; stPad(x, [stP(sd * 5.2, 0, 2.4), stP(sd * 5.2, 0, 60), stP(sd * 3.7, 0, 60), stP(sd * 3.7, 0, 2.4)]); x.fill(); x.fillStyle = '#343858'; stPad(x, [stP(sd * 3.7, 0, 2.4), stP(sd * 3.7, 0, 60), stP(sd * 3.55, 0, 60), stP(sd * 3.55, 0, 2.4)]); x.fill(); }
    /* kinderkopjes, elke rij een beetje anders */
    let z = 3, r = 0; while (z < 34) { const dz = 0.3, N = 18; for (let i = 0; i < N; i++) { const a = -3.5 + (i + (r % 2 ? 0.5 : 0)) * 7 / N, l = rnd(r * 31 + i); const A = stP(a + 0.03, 0, z), B2 = stP(a + 7 / N - 0.03, 0, z), C = stP(a + 7 / N - 0.03, 0, z + dz * 0.86), D = stP(a + 0.03, 0, z + dz * 0.86); if (a + 7 / N > 3.6) continue; x.fillStyle = `rgba(${96 + l * 50 | 0},${104 + l * 46 | 0},${150 + l * 40 | 0},${(0.1 + l * 0.12) * Math.min(1, 10 / z)})`; stPad(x, [A, B2, C, D]); x.fill(); } z += dz * (1 + z * 0.035); r++; }
  }
  const stGl = {};
  function stGloed(col) { let c = stGl[col]; if (!c) { c = stGl[col] = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), n = parseInt(col.slice(1), 16), q = `${n >> 16},${(n >> 8) & 255},${n & 255}`, r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.11, 'rgba(255,255,255,.95)'); r.addColorStop(0.2, `rgba(${q},.85)`); r.addColorStop(0.45, `rgba(${q},.22)`); r.addColorStop(1, `rgba(${q},0)`); g.fillStyle = r; g.fillRect(0, 0, 64, 64); } return c; }
  const stFig = {};
  function stLampen(i) { /* alle lampjes van slinger i: [X, Y, straal, kleur, spiegelY] in 1920 × 1080 */
    if (stFig[i]) return stFig[i]; const [Z, H] = ST_S[i], L = [], N = Z > 30 ? 15 : 21, k = ST_F / Z, r = clamp(k * 0.24, 5, 25), hang = (q) => H - 0.95 * (1 - q * q);
    for (let j = 0; j <= N; j++) { const q = -1 + 2 * j / N, Y = hang(q) - 0.16, a = stP(q * ST_W, Y, Z), b = stP(q * ST_W, -Y, Z); L.push([a[0], a[1], r, ST_KL[j % 4], b[1]]); }
    return (stFig[i] = L);
  }
  function stDraad(x, i) { const [Z, H] = ST_S[i]; x.strokeStyle = 'rgba(8,8,20,.9)'; x.lineWidth = Math.max(1, 22 / Z); x.beginPath(); for (let j = 0; j <= 24; j++) { const q = -1 + j / 12, p = stP(q * ST_W, H - 0.95 * (1 - q * q), Z); j ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); } x.stroke(); }
  function stLamp(x, [Z, sd], aan, gloed = aan) { /* oude straatlantaarn op de stoep */
    const k = ST_F / Z, [px, py] = stP(sd * 4.25, 0, Z), T = py - 4.1 * k; x.fillStyle = aan ? '#2a2026' : '#080a18'; x.fillRect(px - 0.06 * k, T, 0.12 * k, 4.1 * k); x.fillRect(px - 0.14 * k, py - 0.7 * k, 0.28 * k, 0.7 * k); x.fillRect(px - 0.4 * k, T + 0.22 * k, 0.8 * k, 0.06 * k);
    stPad(x, [[px - 0.17 * k, T], [px + 0.17 * k, T], [px + 0.28 * k, T - 0.62 * k], [px - 0.28 * k, T - 0.62 * k]]); x.fillStyle = aan ? '#fff0bd' : '#1b2140'; x.fill(); x.strokeStyle = '#080a18'; x.lineWidth = Math.max(1, 0.05 * k); x.stroke();
    x.fillStyle = '#080a18'; stPad(x, [[px - 0.36 * k, T - 0.62 * k], [px, T - 1 * k], [px + 0.36 * k, T - 0.62 * k]]); x.fill();
    if (gloed) { x.save(); x.globalCompositeOperation = 'lighter'; const cy = T - 0.3 * k, R = 3.1 * k, g = x.createRadialGradient(px, cy, 0, px, cy, R); g.addColorStop(0, 'rgba(255,214,130,.6)'); g.addColorStop(0.16, 'rgba(255,190,95,.2)'); g.addColorStop(0.5, 'rgba(255,175,80,.06)'); g.addColorStop(1, 'rgba(255,170,70,0)'); x.fillStyle = g; x.fillRect(px - R, cy - R, R * 2, R * 2);
      x.translate(px, py); x.scale(1, 0.2); const g2 = x.createRadialGradient(0, 0, 0, 0, 0, 3.2 * k); g2.addColorStop(0, 'rgba(255,200,110,.24)'); g2.addColorStop(1, 'rgba(255,180,90,0)'); x.fillStyle = g2; x.fillRect(-3.3 * k, -3.3 * k, 6.6 * k, 6.6 * k); x.restore(); }
  }
  function stBasis(x) {
    const g = x.createLinearGradient(0, 0, 0, 700); g.addColorStop(0, '#060a1f'); g.addColorStop(0.6, '#131a40'); g.addColorStop(1, '#2b2a57'); x.fillStyle = g; x.fillRect(0, 0, 1920, 1080);
    for (let i = 0; i < 170; i++) { x.fillStyle = `rgba(255,255,240,${0.25 + 0.6 * rnd(i + 3)})`; const r = 0.8 + 1.5 * rnd(i + 9); x.beginPath(); x.arc(rnd(i) * 1920, rnd(i + 40) * 520, r, 0, 7); x.fill(); }
    { const mx = 1165, my = 118, q = x.createRadialGradient(mx, my, 30, mx, my, 210); q.addColorStop(0, 'rgba(250,240,200,.32)'); q.addColorStop(1, 'rgba(250,240,200,0)'); x.fillStyle = q; x.fillRect(mx - 210, my - 210, 420, 420); x.fillStyle = '#f3e9c2'; x.beginPath(); x.arc(mx, my, 44, 0, 7); x.fill(); x.fillStyle = 'rgba(190,175,130,.35)'; for (const [a, b, r] of [[-14, -10, 9], [12, 8, 12], [-6, 20, 6]]) { x.beginPath(); x.arc(mx + a, my + b, r, 0, 7); x.fill(); } }
    stKerk(x, false); stWeg(x); ST_H.forEach((H) => stHuis(x, H, false)); ST_L.forEach((L) => stLamp(x, L, false)); ST_S.forEach((_, i) => stDraad(x, i));
  }
  /* stap n: 0 = klok, 1 = lantaarns, daarna de slingers met de huizen eromheen */
  const ST_N = ST_S.length + 2, stTijd = (n) => (n === 0 ? 1.1 : n === 1 ? ST_T0 : ST_T0 + 1.2 + (n - 2) * ST_DT);
  const stRij = (H) => { let j = ST_S.length - 1; const m = (H.a + H.b) / 2; ST_S.forEach(([Z], i) => { if (Math.abs(Z - m) < Math.abs(ST_S[j][0] - m)) j = i; }); return j; };
  function stStap(x, n) {
    if (n === 0) { x.save(); x.beginPath(); x.rect(0, 0, 1920, stP(0, 0, 64)[1]); x.clip(); stKerk(x, true); x.restore(); ST_H.filter((H) => H.a > 38).forEach((H) => stHuis(x, H, false)); stDraad(x, 0); stDraad(x, 1); return; }
    if (n === 1) { ST_L.forEach((L) => stLamp(x, L, true)); return; }
    const i = n - 2, Z = ST_S[i][0];
    for (const H of ST_H) if (stRij(H) === i) { const xa = ST_F * ST_W / H.a; x.save(); x.beginPath(); x.rect(H.sd < 0 ? 960 - xa : 0, 0, H.sd < 0 ? 960 + xa : 960 + xa, 1080); x.clip(); stHuis(x, H, true); x.restore(); }
    ST_L.forEach((L) => { const eigen = stRij({ a: L[0], b: L[0] }) === i; if (eigen || L[0] < Z) stLamp(x, L, true, eigen && 0.6); });
    for (let j = i; j < ST_S.length; j++) stDraad(x, j);
    /* licht op straat en de lampjes met hun spiegeling op de natte stenen */
    x.save(); x.globalCompositeOperation = 'lighter'; { const [px, py] = stP(0, 0, Z), R = ST_F * 6.5 / Z; x.save(); x.translate(px, py); x.scale(1, 0.24); const g = x.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, 'rgba(255,170,80,.26)'); g.addColorStop(1, 'rgba(255,150,70,0)'); x.fillStyle = g; x.fillRect(-R, -R, R * 2, R * 2); x.restore(); }
    for (const [X, Y, r, c, sy] of stLampen(i)) { const s = stGloed(c); x.globalAlpha = 1; x.drawImage(s, X - r, Y - r, r * 2, r * 2); if (Math.abs(X - 960) < ST_F * 4.9 / Z && sy < 1200) { x.globalAlpha = 0.2; x.drawImage(s, X - r * 0.9, sy - r * 3.4, r * 1.8, r * 6.8); } }
    x.restore();
  }
  const stCs = new Map(), stWg = [];
  SC.straat = (x, w, h, t, st, u) => {
    const s = h / 1080, sec = t / 1000, mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.setTransform(w / 1920, 0, 0, s, 0, 0); return { c, g }; };
    const ck = w + 'x' + h; let stC = stCs.get(ck); if (!stC) { stC = { basis: mk(), nu: mk(), n: -1, stap: mk(), sn: -1 }; stBasis(stC.basis.g); if (stCs.size > 2) stCs.delete(stCs.keys().next().value); stCs.set(ck, stC); }
    let vol = 0; while (vol < ST_N && u >= stTijd(vol) + 0.75) vol++;
    if (stC.n < 0 || stC.n > vol) { stC.nu.g.drawImage(stC.basis.c, 0, 0, 1920, 1080); stC.n = 0; }
    while (stC.n < vol) stStap(stC.nu.g, stC.n++);
    x.save(); x.scale(w / 1920, s); x.drawImage(stC.nu.c, 0, 0, 1920, 1080);
    /* de volgende springt aan: twee keer knipperen, dan blijft hij aan */
    if (vol < ST_N && u > stTijd(vol)) { if (stC.sn !== vol) { stC.stap.g.save(); stC.stap.g.setTransform(1, 0, 0, 1, 0, 0); stC.stap.g.drawImage(stC.nu.c, 0, 0); stC.stap.g.restore(); stStap(stC.stap.g, vol); stC.sn = vol; }
      const e = (u - stTijd(vol)) / 0.75, a = e < 0.12 ? e / 0.12 * 0.7 : e < 0.24 ? 0.18 : e < 0.36 ? 0.85 : e < 0.46 ? 0.35 : lerp(0.35, 1, eOut((e - 0.46) / 0.54)); x.globalAlpha = a; x.drawImage(stC.stap.c, 0, 0, 1920, 1080); x.globalAlpha = 1; } else if (vol !== stC.sn) stC.sn = -1;
    /* achterin steekt af en toe een verlichte wagen de straat over */
    const na = u - stTijd(ST_N) - 0.6, D = 13;
    if (na > 0) { const n = Math.floor(na / D), q = (na % D) / 9; if (q < 1) { const i = [1, 0, 3, 2][n % 4]; if (!stWg[i]) { const c = document.createElement('canvas'); c.width = 640; c.height = 380; const g = c.getContext('2d'); g.translate(320, 350); g.scale(0.62, 0.62); LS_WAGEN[i](g, 1, true); g.fillStyle = '#2d1d52'; g.fillRect(-250, -34, 500, 46); g.fillStyle = '#0a0a18'; for (const q of [-170, -90, 90, 170]) { g.beginPath(); g.arc(q, 14, 24, 0, 7); g.fill(); } g.globalCompositeOperation = 'lighter'; for (let q = 0; q < 17; q++) g.drawImage(stGloed(ST_KL[q % 4]), -264 + q * 32, -46, 28, 28); stWg[i] = c; } const G = ST_F * 4.1 / ST_EIND, by = stP(0, 0, ST_EIND)[1]; x.save(); x.beginPath(); x.rect(960 - G, 300, G * 2, 420); x.clip(); x.drawImage(stWg[i], 960 + lerp(-G - 180, G + 5, q), by - 350 * 0.3 + Math.sin(sec * 7) * 0.5, 640 * 0.3, 380 * 0.3); x.restore(); } }
    /* lampjes fonkelen: steeds een paar andere iets feller */
    x.globalCompositeOperation = 'lighter'; for (let n = 2; n < vol; n++) { const L = stLampen(n - 2); for (let j = 0; j < L.length; j += 1) { const f = Math.sin(sec * 2.2 + j * 2.4 + n * 1.7); if (f < 0.72) continue; const [X, Y, r, c] = L[j]; x.globalAlpha = (f - 0.72) * 2.6; x.drawImage(stGloed(c), X - r * 1.35, Y - r * 1.35, r * 2.7, r * 2.7); } }
    x.restore();
  };

  /* ophangen (st.vbH = het moment van de knop): zwaaien, dan hapert het beeld, dan klapt het gesprek dicht */
  const VB_HAPER = 1.7, VB_DICHT = 2.7; let vbMini = null;
  function vbHaper(x, bx, by, bw, bh, q, zaad) {
    const M = x.getTransform(), C = x.canvas, X = M.e + M.a * bx, Y = M.f + M.d * by, W = M.a * bw, H = M.d * bh; if (!C || !(W > 8 && H > 8)) return;
    if (!vbMini) { vbMini = document.createElement('canvas'); vbMini.width = 48; vbMini.height = 27; }
    vbMini.getContext('2d').drawImage(C, X, Y, W, H, 0, 0, 48, 27);
    x.save(); x.beginPath(); rrect(x, bx, by, bw, bh, 20 * bh / 734); x.clip(); x.setTransform(1, 0, 0, 1, 0, 0);
    for (let i = 0; i < 8; i++) { const r = rnd(zaad * 13.7 + i), yy = Math.round(Y + r * H), hh = Math.round(H * (0.03 + 0.09 * rnd(zaad * 3.1 + i * 7))), dx = (rnd(zaad * 5.9 + i * 3) - 0.5) * W * 0.16 * q; x.drawImage(C, X, yy, W, hh, X + dx, yy, W, hh); }
    x.imageSmoothingEnabled = false;
    for (let i = 0; i < 34 * q; i++) { const a = 2 + Math.floor(rnd(zaad + i * 2.3) * 7), b = 1 + Math.floor(rnd(zaad + i * 4.1) * 3), cx = Math.floor(rnd(zaad * 7.3 + i) * (48 - a)), cy = Math.floor(rnd(zaad * 2.9 + i * 5) * (27 - b)); x.drawImage(vbMini, cx, cy, a, b, X + cx * W / 48, Y + cy * H / 27, a * W / 48, b * H / 27); }
    x.imageSmoothingEnabled = true; x.fillStyle = `rgba(12,16,28,${0.3 * q})`; x.fillRect(X, Y, W, H); x.restore();
  }
  SC.videobel = (x, w, h, t, st, u) => {
    const ring = 3.2, vH = +st.vbH ? u - (t - st.vbH) / 1000 : 0, hng = vH > ring && +st.vbH <= t ? (t - st.vbH) / 1000 : -1, dicht = eInOut(seg(hng, VB_DICHT, VB_DICHT + 0.45));
    /* vlak voor het haperen loopt het beeld al met schokjes, daarna staat het stil */
    const stop = hng < 1.25 ? 0 : hng < VB_HAPER ? (hng - 1.25) % 0.22 : hng - VB_HAPER;
    const s = h / 1080, sec = t / 1000 - stop, einde = hng >= VB_DICHT; if (SEEN) ['Verbinding verbroken', 'Gesprek duurde'].forEach(TX);
    const who = st.caller || 'Minister Christine Le Duc', sub = st.csub || 'Ministerie Vastelaoves Zaake · Den Haag';
    const ini = who.replace(/^(minister|burgemeester|burgemeister|mw\.?|dhr\.?)\s+/i, '').split(/\s+/).map((p) => p[0]).filter(Boolean).slice(0, 3).join('').toUpperCase();
    const open = eOut(seg(u, ring, ring + 0.5)) * (1 - dicht), cw = lerp(w * 0.34, w * 0.8, open), ch = lerp(h * 0.78, h * 0.8, open), cx = w / 2, cy = h * 0.5;
    const k = eBack(seg(u, 0, 0.5));
    x.save(); x.translate(cx, cy); x.scale(k, k);
    const stil = u < ring ? u > 0.6 : u > ring + 0.55 && !(dicht > 0 && dicht < 1), lijst = (x) => { x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 40 * s; x.fillStyle = '#1d2330'; rrect(x, -cw / 2, -ch / 2, cw, ch, 34 * s); x.fill(); x.shadowColor = 'transparent'; x.shadowBlur = 0; };
    if (stil) vast(x, 'lijst', -cw / 2 - 90 * s, -ch / 2 - 90 * s, cw + 180 * s, ch + 180 * s, lijst); else lijst(x);
    if (einde) {
      const a = eOut(seg(hng, VB_DICHT + 0.25, VB_DICHT + 0.7)), hk = eBack(seg(hng, VB_DICHT + 0.2, VB_DICHT + 0.65)), F = '"IBM Plex Sans Condensed", sans-serif', sc = Math.floor(vH - ring);
      x.globalAlpha = a; rijk(x, -w * 0.17 + 36 * s, -ch / 2, 170 * s, '#e8edf5');
      x.save(); x.translate(0, -ch * 0.1); x.scale(hk, hk); x.fillStyle = '#e53935'; x.beginPath(); x.arc(0, 0, 105 * s, 0, 7); x.fill();
      /* de hoorn ligt erop */
      x.rotate(-0.35 * (1 - eBack(seg(hng, VB_DICHT + 0.45, VB_DICHT + 0.95)))); x.strokeStyle = x.fillStyle = '#fff'; x.lineCap = 'butt'; x.lineWidth = 25 * s; x.beginPath(); x.arc(0, 42 * s, 58 * s, Math.PI * 1.13, Math.PI * 1.87); x.stroke();
      for (const d of [-1, 1]) { x.save(); x.translate(d * 53 * s, 22 * s); x.rotate(d * 0.32); rrect(x, -17 * s, -15 * s, 34 * s, 36 * s, 9 * s); x.fill(); x.restore(); }
      x.restore(); x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillStyle = '#fff'; x.font = `700 ${56 * s}px ${F}`; x.fillText('Verbinding verbroken', 0, ch * 0.13, w * 0.31);
      x.fillStyle = '#aab3c5'; x.font = `500 ${32 * s}px ${F}`; x.fillText(who, 0, ch * 0.205, w * 0.31);
      x.fillText('Gesprek duurde', 0, ch * 0.3, w * 0.31); x.fillStyle = '#e8edf5'; x.font = `700 ${50 * s}px ${F}`; x.fillText(`${String(Math.floor(sc / 60)).padStart(2, '0')}:${String(sc % 60).padStart(2, '0')}`, 0, ch * 0.36);
      x.globalAlpha = 1;
    } else if (u < ring) {
      rijk(x, -cw / 2 + 36 * s, -ch / 2, 170 * s, '#e8edf5');
      const sh = Math.sin(sec * 30) * (Math.sin(sec * 3) > 0 ? 4 : 0) * s;
      for (let i = 0; i < 3; i++) { const ph = ((sec * 0.8) + i / 3) % 1; x.globalAlpha = (1 - ph) * 0.5; x.strokeStyle = '#7ad3a0'; x.lineWidth = 6 * s; x.beginPath(); x.arc(0, -ch * 0.12, 110 * s * (1 + ph * 0.9), 0, 7); x.stroke(); }
      x.globalAlpha = 1; x.fillStyle = '#c0402a'; x.beginPath(); x.arc(sh, -ch * 0.12, 110 * s, 0, 7); x.fill();
      x.fillStyle = '#fff'; x.font = font(80 * s); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ini, sh, -ch * 0.12);
      x.font = `700 ${46 * s}px "IBM Plex Sans Condensed", sans-serif`; x.fillText(who, 0, ch * 0.1, cw * 0.9);
      x.font = `500 ${28 * s}px "IBM Plex Sans Condensed", sans-serif`; x.fillStyle = '#aab3c5'; x.fillText(sub, 0, ch * 0.17, cw * 0.9);
      x.fillStyle = '#e8edf5'; x.font = `600 ${34 * s}px "IBM Plex Sans Condensed", sans-serif`; x.fillText('belt' + '.'.repeat(1 + Math.floor(sec * 2.5) % 3), 0, ch * 0.25);
      for (const [bx, col] of [[-0.18, '#e53935'], [0.18, '#43a047']]) { x.fillStyle = col; x.beginPath(); x.arc(cw * bx, ch * 0.38, 46 * s, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = `700 ${40 * s}px sans-serif`; x.fillText(bx < 0 ? '✕' : '✆', cw * bx, ch * 0.38 + 2 * s); }
    } else {
      const v = (hng < 0 ? u : vH) - ring, zw = hng < 0 ? 0 : eOut(seg(hng, 0, 0.35)), vw = cw - 40 * s, vh = ch - 130 * s, vx = -vw / 2, vy = -ch / 2 + 90 * s;
      /* wie praat: om de beurt (minister begint), of vast één van beiden, of stil */
      const tw = st.talkw || ''; let spk = 0, a = 0, aH = 0;
      if (tw === 'min' || tw === 'bm') { spk = tw === 'bm' ? 1 : 0; a = aH = clamp(v / 0.5, 0, 1); }
      else if (tw !== 'stil') {
        let t0 = 0;
        for (let n = 0; n < 5000; n++) { const d = 2.6 + 1.8 * (((Math.sin(n * 91.7 + 1) * 4375.5) % 1 + 1) % 1); if (t0 + d > v) { spk = n % 2; const i0 = v - t0, o0 = t0 + d - v; a = clamp((Math.min(i0, o0) - 0.15) / 0.2, 0, 1); aH = clamp(Math.min(i0, o0) / 0.6, 0, 1); break; } t0 += d; }
      }
      if (hng >= 0) { a *= 1 - zw; aH *= 1 - zw; }
      /* spraak: lettergrepen (~5 per seconde) met wisselende openingen, korte pauzes tussen woorden; snel open, rustiger dicht */
      const mouth = (who2) => {
        if (who2 !== spk || a <= 0) return [0, 1];
        const sy = sec * 5.3 + who2 * 17.3, i = Math.floor(sy), f = sy - i, wd = Math.floor(sy / 4.2);
        const amp = (rnd(i * 3.1 + who2) < 0.13 || (sy / 4.2 - wd) > 0.86) ? 0.05 : 0.3 + 0.7 * rnd(i * 7.7 + who2);
        const env = f < 0.3 ? eOut(f / 0.3) : Math.pow(1 - (f - 0.3) / 0.7, 1.6);
        return [a * amp * env, 0.8 + 0.45 * rnd(i * 5.3 + 2 + who2)];
      };
      x.fillStyle = '#e8edf5'; x.font = `700 ${34 * s}px "IBM Plex Sans Condensed", sans-serif`; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(who, -cw / 2 + 36 * s, -ch / 2 + 46 * s, cw * 0.5);
      const tm = Math.floor(v), tt = `${String(Math.floor(tm / 60)).padStart(2, '0')}:${String(tm % 60).padStart(2, '0')}`;
      x.textAlign = 'right'; x.fillStyle = '#aab3c5'; x.fillText(tt, cw / 2 - 150 * s, -ch / 2 + 46 * s);
      x.fillStyle = '#e53935'; x.globalAlpha = Math.sin(sec * 5) > -0.3 ? 1 : 0.3; x.beginPath(); x.arc(cw / 2 - 110 * s, -ch / 2 + 46 * s, 10 * s, 0, 7); x.fill(); x.globalAlpha = 1; x.fillStyle = '#e8edf5'; x.font = `700 ${26 * s}px "IBM Plex Sans Condensed", sans-serif`; x.textAlign = 'left'; x.fillText('REC', cw / 2 - 92 * s, -ch / 2 + 47 * s);
      for (let i = 0; i < 4; i++) { x.fillStyle = i < 3 + (Math.sin(sec) > 0 ? 1 : 0) ? '#7ad3a0' : '#445'; x.fillRect(-cw / 2 + cw * 0.55 + i * 12 * s, -ch / 2 + 56 * s - i * 7 * s, 8 * s, 8 * s + i * 7 * s); }
      /* indeling: klein venster rechtsonder voor de burgemeester, of naast elkaar (even groot); groottes instelbaar */
      const nx = st.vbLay === 'naast', gap = 12 * s, cs = clamp(+st.vbCs || 1, 0.4, 2), bs = clamp(+st.vbBs || 1, 0.4, 2);
      const mx = vx, mw = nx ? (vw - gap) / 2 : vw;
      x.save(); rrect(x, mx, vy, mw, vh, 20 * s); x.clip();
      const feed = window.ZaalAnim && window.ZaalAnim.feed ? window.ZaalAnim.feed() : null;
      const stillPic = feed && !feed.videoWidth && feed.naturalWidth, inDoll = stillPic && st.callFace !== 'heel';
      if (feed && (feed.videoWidth || feed.naturalWidth) && !inDoll) {
        const fw = feed.videoWidth || feed.naturalWidth, fh = feed.videoHeight || feed.naturalHeight;
        if (feed.videoWidth) { const r = Math.max(mw / fw, vh / fh) * cs; x.drawImage(feed, mx + (mw - fw * r) / 2, vy + (vh - fh * r) / 2, fw * r, fh * r); }
        else {
          /* foto: vage versie als achtergrond, de hele foto erop; beweegt licht mee alsof ze echt belt */
          const rb = Math.max(mw / fw, vh / fh) * 1.1; x.save(); x.filter = 'blur(18px) brightness(.7)'; x.drawImage(feed, mx + (mw - fw * rb) / 2, vy + (vh - fh * rb) / 2, fw * rb, fh * rb); x.restore();
          const z = 1.04 + 0.015 * Math.sin(sec * 0.9), r = Math.min(vh / fh * z, mw / fw) * cs, dx = Math.sin(sec * 0.7) * 5 * s, dy = Math.sin(sec * 1.3) * 4 * s;
          x.drawImage(feed, mx + (mw - fw * r) / 2 + dx, vy + (vh - fh * r) * 0.5 + dy, fw * r, fh * r);
        }
      }
      else {
        const stad = (x) => { const g = x.createLinearGradient(0, vy, 0, vy + vh); g.addColorStop(0, '#d9e2ec'); g.addColorStop(1, '#b9c6d6'); x.fillStyle = g; x.fillRect(mx, vy, mw, vh); x.save(); x.translate(mx, vy); x.globalAlpha = 0.5; sil2(x, mw, vh, 'denhaag', '#33506e', 1, 0, false); x.restore(); };
        if (stil) vast(x, 'denhaag', mx, vy, mw, vh, stad); else stad(x);
        vbFeest(x, mx, vy, mw, vh, st.vbFeest | 0, sec, false);
        vbDoll(x, mx + mw / 2, vy + vh, Math.min(125 * s, vh * 0.36) * cs, vy, sec, 0, mouth(0), aH * (spk === 0 ? 1 : 0), inDoll ? feed : null, { zw, fx: st.cfx, fy: st.cfy, fz: st.cfz, my: st.cmy, mp: inDoll && !(+st.callIn) ? vbMouth(st.cmouth, st.callImg) : null, kn: inDoll && !(+st.callIn) ? vbKnip(st.cknip, st.callImg) : null }, MIN_LOOK);
      }
      vbFeest(x, mx, vy, mw, vh, st.vbFeest | 0, sec, true);
      if (spk === 0 && a > 0) { x.save(); x.globalAlpha = a; x.strokeStyle = '#7ad3a0'; x.lineWidth = 6 * s; rrect(x, mx + 3 * s, vy + 3 * s, mw - 6 * s, vh - 6 * s, 18 * s); x.stroke(); x.restore(); }
      /* rijkslogo linksboven in beeld */
      { const LH = (nx ? 110 : 150) * s, lw0 = rijk(x, 0, 0, LH, INK, undefined, true); x.fillStyle = 'rgba(255,255,255,.92)'; rrect(x, mx + 24 * s, vy, lw0 + 44 * s, LH + 18 * s, 10 * s); x.fill(); rijk(x, mx + 46 * s, vy, LH, INK); }
      if (nx) { x.restore(); x.save(); }
      /* burgemeester van Baek, ook als poppetje: klein venster rechtsonder, of even groot ernaast */
      const pwF = clamp(+st.vbW || 0.3, 0.15, 0.6), pw = nx ? mw : vw * pwF, ph = nx ? vh : pw * 9 / 16, px = nx ? vx + vw - pw : vx + vw - pw - 20 * s, py = nx ? vy : vy + vh - ph - 20 * s, pr = (nx ? 20 : 12) * s;
      const bm = window.ZaalAnim && window.ZaalAnim.feed2 ? window.ZaalAnim.feed2() : null;
      const baek = (x) => { x.fillStyle = '#f3e7c4'; rrect(x, px, py, pw, ph, pr); x.fill(); x.save(); x.beginPath(); rrect(x, px, py, pw, ph, pr); x.clip(); x.translate(px, py); sil2(x, pw, ph, 4, '#24492e', 0.6, 0, false); x.restore(); }; if (stil) vast(x, 'baek', px, py, pw, ph, baek); else baek(x);
      x.save(); x.beginPath(); rrect(x, px, py, pw, ph, pr); x.clip();
      vbDoll(x, px + pw / 2, py + ph, (nx ? Math.min(125 * s, ph * 0.36) : ph * 0.26) * bs, py, sec, 2.1, mouth(1), aH * (spk === 1 ? 1 : 0), bm && bm.naturalWidth ? bm : null, { zw: zw * seg(hng, 0.3, 0.65), fx: st.bfx, fy: st.bfy, fz: st.bfz, my: st.bmy, mp: vbMouth(st.bmouth, st.bmImg), kn: vbKnip(st.bknip, st.bmImg) }, BM_LOOK);
      x.restore();
      if (spk === 1 && a > 0) { x.save(); x.globalAlpha = a; x.strokeStyle = '#7ad3a0'; x.lineWidth = 5 * s; rrect(x, px, py, pw, ph, pr); x.stroke(); x.restore(); }
      x.font = `700 ${22 * s}px "IBM Plex Sans Condensed", sans-serif`; x.textAlign = 'left'; x.textBaseline = 'middle';
      const bl = st.bmName || 'Burgemeister · Baek', blw = x.measureText(bl).width; x.fillStyle = 'rgba(0,0,0,.55)'; rrect(x, px + 8 * s, py + ph - 38 * s, blw + 20 * s, 30 * s, 8 * s); x.fill(); x.fillStyle = '#fff'; x.fillText(bl, px + 18 * s, py + ph - 23 * s);
      x.restore();
      if (hng >= 1.25 && st.scene === 'videobel') vbHaper(x, vx, vy, vw, vh, hng < VB_HAPER ? 0.25 : clamp(0.4 + (hng - VB_HAPER) * 0.8, 0, 1), Math.floor(hng * 9));
    }
    x.restore();
  };

  /* ===== raket: vanuit Baek naar de maan, vlag van Baek erop ===== */
  function rocket(x, cx, cy, H, flame, sec, s) {
    const W = H * 0.3;
    x.save(); x.translate(cx, cy);
    if (flame > 0) { /* vlam onder de raket */
      for (let i = 0; i < 3; i++) { const fl = H * (0.35 + 0.45 * flame) * (1 - i * 0.25) * (0.9 + 0.12 * Math.sin(sec * 40 + i * 2)), fw = W * (0.42 - i * 0.1);
        const g = x.createLinearGradient(0, H * 0.5, 0, H * 0.5 + fl); g.addColorStop(0, ['#fff4c0', '#ffd23f', '#ff7a1a'][2 - i]); g.addColorStop(1, 'rgba(255,80,20,0)');
        x.fillStyle = g; x.beginPath(); x.moveTo(-fw, H * 0.48); x.quadraticCurveTo(-fw * 0.6, H * 0.5 + fl * 0.6, 0, H * 0.5 + fl); x.quadraticCurveTo(fw * 0.6, H * 0.5 + fl * 0.6, fw, H * 0.48); x.fill(); }
      x.save(); x.globalCompositeOperation = 'lighter'; const gg = x.createRadialGradient(0, H * 0.55, 0, 0, H * 0.55, H * 0.5); gg.addColorStop(0, `rgba(255,190,80,${0.5 * flame})`); gg.addColorStop(1, 'rgba(255,120,40,0)'); x.fillStyle = gg; x.fillRect(-H, 0, H * 2, H * 1.2); x.restore();
    }
    /* vinnen */
    x.fillStyle = R; for (const d of [-1, 1]) { x.beginPath(); x.moveTo(d * W * 0.45, H * 0.05); x.quadraticCurveTo(d * W * 1.05, H * 0.3, d * W * 0.95, H * 0.55); x.lineTo(d * W * 0.4, H * 0.42); x.closePath(); x.fill(); }
    x.fillStyle = '#5a5a66'; x.fillRect(-W * 0.3, H * 0.42, W * 0.6, H * 0.08);
    /* romp */
    const gb = x.createLinearGradient(-W / 2, 0, W / 2, 0); gb.addColorStop(0, '#c9c9d2'); gb.addColorStop(0.35, '#ffffff'); gb.addColorStop(1, '#9a9aa8');
    x.fillStyle = gb; x.beginPath(); x.moveTo(0, -H * 0.5); x.bezierCurveTo(W * 0.62, -H * 0.3, W * 0.55, H * 0.2, W * 0.42, H * 0.44); x.lineTo(-W * 0.42, H * 0.44); x.bezierCurveTo(-W * 0.55, H * 0.2, -W * 0.62, -H * 0.3, 0, -H * 0.5); x.fill();
    /* neus */
    x.save(); x.clip(); x.fillStyle = R; x.fillRect(-W, -H * 0.5, W * 2, H * 0.2); x.fillStyle = O; x.fillRect(-W, H * 0.3, W * 2, H * 0.05); x.restore();
    /* raampje met een kind erin */
    const pr = W * 0.24, py = -H * 0.14; x.fillStyle = '#7a7a88'; x.beginPath(); x.arc(0, py, pr * 1.2, 0, 7); x.fill();
    const gw = x.createRadialGradient(-pr * 0.3, py - pr * 0.3, 0, 0, py, pr); gw.addColorStop(0, '#bfe6ff'); gw.addColorStop(1, '#2a6fb0'); x.fillStyle = gw; x.beginPath(); x.arc(0, py, pr, 0, 7); x.fill();
    x.fillStyle = PEACH; x.beginPath(); x.arc(0, py + pr * 0.2, pr * 0.5, 0, 7); x.fill(); x.fillStyle = INK; x.beginPath(); x.arc(-pr * 0.18, py + pr * 0.12, pr * 0.07, 0, 7); x.arc(pr * 0.18, py + pr * 0.12, pr * 0.07, 0, 7); x.fill();
    x.strokeStyle = INK; x.lineWidth = pr * 0.06; x.beginPath(); x.arc(0, py + pr * 0.28, pr * 0.2, 0.2, Math.PI - 0.2); x.stroke();
    x.fillStyle = R; x.beginPath(); x.moveTo(-pr * 0.5, py - pr * 0.05); x.lineTo(0, py - pr * 0.75); x.lineTo(pr * 0.5, py - pr * 0.05); x.fill(); x.fillStyle = GOLD; x.beginPath(); x.arc(0, py - pr * 0.78, pr * 0.12, 0, 7); x.fill();
    /* tekst langs de romp */
    x.save(); x.translate(0, H * 0.13); x.rotate(-Math.PI / 2); x.font = font(W * 0.2); x.fillStyle = R; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('BAEK', 0, 0, H * 0.3); x.restore();
    x.restore();
  }
  function astro(x, cx, cy, S, walk, wave) {
    const st = Math.sin(walk * 9) * (walk > 0 ? 1 : 0);
    x.save(); x.translate(cx, cy); x.lineCap = 'round';
    x.strokeStyle = '#e8e8ee'; x.lineWidth = S * 0.16;
    x.beginPath(); x.moveTo(-S * 0.1, S * 0.2); x.lineTo(-S * 0.1 - st * S * 0.12, S * 0.55); x.moveTo(S * 0.1, S * 0.2); x.lineTo(S * 0.1 + st * S * 0.12, S * 0.55); x.stroke();
    x.fillStyle = '#c8c8d2'; rrect(x, -S * 0.36, -S * 0.2, S * 0.18, S * 0.38, S * 0.05); x.fill();
    x.fillStyle = '#f4f4f8'; rrect(x, -S * 0.22, -S * 0.25, S * 0.44, S * 0.5, S * 0.12); x.fill();
    x.fillStyle = R; x.fillRect(-S * 0.1, -S * 0.12, S * 0.2, S * 0.08);
    x.strokeStyle = '#f4f4f8'; x.lineWidth = S * 0.13; x.beginPath(); x.moveTo(S * 0.18, -S * 0.15); x.lineTo(S * 0.36, -S * 0.15 - wave * S * 0.25); x.moveTo(-S * 0.18, -S * 0.15); x.lineTo(-S * 0.3, S * 0.08); x.stroke();
    x.fillStyle = '#f4f4f8'; x.beginPath(); x.arc(0, -S * 0.45, S * 0.24, 0, 7); x.fill();
    const gv = x.createLinearGradient(0, -S * 0.6, 0, -S * 0.3); gv.addColorStop(0, '#ffe08a'); gv.addColorStop(1, '#b8860b'); x.fillStyle = gv; x.beginPath(); x.ellipse(S * 0.03, -S * 0.45, S * 0.17, S * 0.13, 0, 0, 7); x.fill();
    x.fillStyle = 'rgba(255,255,255,.7)'; x.beginPath(); x.ellipse(-S * 0.04, -S * 0.5, S * 0.05, S * 0.03, -0.5, 0, 7); x.fill();
    x.restore();
  }
  function baekFlag(x, px, py, S, sec, k) {
    x.save(); x.strokeStyle = '#d9d9e0'; x.lineWidth = S * 0.04; x.beginPath(); x.moveTo(px, py); x.lineTo(px, py - S * 1.3 * k); x.stroke();
    if (k >= 1) { const fw = S * 0.95, fh = S * 0.6, top = py - S * 1.28, N = 24;
      const wy = (i) => Math.sin(sec * 4 - i * 0.45) * S * 0.04 * (i / N);
      [R, CR, G].forEach((c, j) => { x.fillStyle = c; x.beginPath();
        for (let i = 0; i <= N; i++) x.lineTo(px + fw * i / N, top + fh * j / 3 + wy(i)); for (let i = N; i >= 0; i--) x.lineTo(px + fw * i / N, top + fh * (j + 1) / 3 + wy(i)); x.fill(); });
      x.font = font(S * 0.2); x.fillStyle = INK; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('BAEK', px + fw / 2, top + fh / 2 + wy(N / 2));
    }
    x.restore();
  }
  SC.raket = (x, w, h, t, st, u) => {
    const s = h / 1080, sec = u, T0 = 3.6, TS = 6.4, TM = 8.6;
    const stars = (n, sp, a) => { x.fillStyle = '#fff'; for (let i = 0; i < n; i++) { const yy = (rnd(i + 2) * h + sp) % h; x.globalAlpha = a * (0.4 + 0.6 * Math.abs(Math.sin(sec * (0.8 + rnd(i) * 2) + i))); const r = (0.8 + rnd(i + 3) * 1.8) * s; if (sp > 0 && a > 0) x.fillRect(rnd(i + 1) * w - r / 2, yy - r * 6, r, r * 12); else { x.beginPath(); x.arc(rnd(i + 1) * w, yy, r, 0, 7); x.fill(); } } x.globalAlpha = 1; };
    if (u < TS) {
      /* lancering in Baek */
      const lift = Math.max(0, u - T0), ry0 = h * 0.81, rise = lift * lift * h * 0.32, ry = ry0 - rise, cam = Math.max(0, h * 0.4 - ry), up = cam / h;
      const g0 = x.createLinearGradient(0, 0, 0, h); g0.addColorStop(0, `rgb(${lerp(14, 2, clamp(up, 0, 1))},${lerp(18, 3, clamp(up, 0, 1))},${lerp(52, 10, clamp(up, 0, 1))})`); g0.addColorStop(1, '#3a1d4a'); x.fillStyle = g0; x.fillRect(0, 0, w, h);
      stars(110, 0, 1);
      beams(x, w, h + cam, sec, ['#9fd0ff', '#ffe6a0', '#d8a0ff'], 0.1);
      sil2(x, w, h, 4, '#0a0d22', 1, h * 0.02 + cam);
      x.fillStyle = '#0a0d22'; x.fillRect(0, h * 0.97 + cam, w, h);
      /* lanceertoren */
      const H = h * 0.42, tx = w * 0.5 + H * 0.32, gy = h * 0.83 + cam; x.strokeStyle = '#59607a'; x.lineWidth = 6 * s;
      x.beginPath(); x.moveTo(tx, gy); x.lineTo(tx, gy - H * 1.05); for (let i = 0; i < 8; i++) { const yy = gy - i * H * 0.13; x.moveTo(tx, yy); x.lineTo(tx + 26 * s, yy - H * 0.065); x.lineTo(tx, yy - H * 0.13); } x.moveTo(tx + 26 * s, gy); x.lineTo(tx + 26 * s, gy - H * 1.05); x.stroke();
      const arm = 1 - eOut(seg(u, T0 - 0.8, T0)); x.beginPath(); x.moveTo(tx, gy - H * 0.75); x.lineTo(tx - H * 0.14 * arm, gy - H * 0.75); x.stroke();
      x.fillStyle = '#3a3f55'; x.fillRect(w * 0.5 - H * 0.35, gy - 8 * s, H * 0.7 + 40 * s, 30 * s);
      blink(x, tx + 13 * s, gy - H * 1.07, 7 * s, '#ff2a1a', Math.sin(sec * 3.2) > 0 ? 1 : 0.15);
      /* rook bij de start */
      const smoke = seg(u, T0 - 0.6, T0 + 0.4);
      if (smoke > 0) for (let i = 0; i < 26; i++) { const d = (i % 2 ? 1 : -1) * (0.2 + rnd(i) * 0.9) * w * 0.45 * eOut(clamp((u - T0 + 0.6 - rnd(i + 4) * 0.4) / 2.2, 0, 1)), r = (60 + rnd(i + 1) * 90) * s * (0.4 + smoke);
        x.globalAlpha = 0.85 * smoke * (1 - seg(u, T0 + 1.5, TS)); x.fillStyle = ['#d8d4e0', '#b9b4c6', '#eeeaf2'][i % 3]; x.beginPath(); x.arc(w / 2 + d, gy - r * 0.4 - rnd(i + 7) * 60 * s, r, 0, 7); x.fill(); } x.globalAlpha = 1;
      /* raket, licht trillend voor de start */
      const shake = u > T0 - 0.8 && u < T0 + 1.5 ? (rnd(Math.floor(sec * 30)) - 0.5) * 6 * s : 0;
      rocket(x, w / 2 + shake, Math.max(ry, h * 0.4) - H / 2 + (gy - h * 0.83 - cam), H, u > T0 - 0.6 ? clamp((u - T0 + 0.6) * 1.5, 0, 1) : 0, sec, s);
      /* aftellen */
      const cd = [[0.6, '3'], [1.6, '2'], [2.6, '1']];
      for (const [a, n] of cd) { const k = seg(u, a, a + 1); if (k > 0 && k < 1) { x.save(); x.globalAlpha = 1 - seg(k, 0.75, 1); slab(x, n, w * 0.2, h * 0.38, h * 0.32, n === '1' ? R : O, { s: lerp(1.6, 1, eBack(seg(k, 0, 0.35))), depth: 0.06 }); x.restore(); } }
      const kg = seg(u, T0 - 0.1, T0 + 1.4); if (kg > 0) { x.save(); x.globalAlpha = 1 - seg(kg, 0.8, 1); slab(x, 'OP NAO DE MAON!', w / 2, h * 0.16, h * 0.12, GOLD, { s: lerp(2, 1, eBack(seg(kg, 0, 0.15))), r: -0.03, max: w * 0.86 }); x.restore(); }
      if (u > T0 - 0.2 && u < T0 + 0.25) { x.fillStyle = `rgba(255,240,200,${0.5 * (1 - Math.abs(u - T0) / 0.25)})`; x.fillRect(0, 0, w, h); }
    } else if (u < TM) {
      /* door de ruimte */
      const k = seg(u, TS, TM);
      x.fillStyle = '#02030a'; x.fillRect(0, 0, w, h);
      stars(160, (u - TS) * h * 1.6, 1);
      const er = h * lerp(0.9, 0.18, eOut(k)), ey = h + er * lerp(0.55, -0.6, eOut(k)), ex = w * lerp(0.5, 0.2, eOut(k));
      const ge = x.createRadialGradient(ex - er * 0.3, ey - er * 0.3, 0, ex, ey, er); ge.addColorStop(0, '#6fc3ff'); ge.addColorStop(0.7, '#1f5fa8'); ge.addColorStop(1, '#0b2a55');
      x.fillStyle = ge; x.beginPath(); x.arc(ex, ey, er, 0, 7); x.fill();
      x.save(); x.beginPath(); x.arc(ex, ey, er, 0, 7); x.clip(); x.fillStyle = '#3f9a52'; for (let i = 0; i < 6; i++) { x.beginPath(); x.ellipse(ex + (rnd(i) - 0.5) * er * 1.4, ey + (rnd(i + 3) - 0.5) * er * 1.4, er * (0.18 + rnd(i + 5) * 0.2), er * (0.1 + rnd(i + 6) * 0.15), rnd(i) * 3, 0, 7); x.fill(); } x.restore();
      rocket(x, w / 2 + Math.sin(sec * 2) * 20 * s, h * 0.45, h * 0.36, 1, sec, s);
      if (k > 0.75) { x.fillStyle = `rgba(255,255,255,${(k - 0.75) * 4 * 0.6})`; x.fillRect(0, 0, w, h); }
    } else {
      /* op de maan */
      const v = u - TM;
      x.fillStyle = '#02030a'; x.fillRect(0, 0, w, h); stars(140, 0, 1);
      { const er = h * 0.09, ex = w * 0.13, ey = h * 0.45; const ge = x.createRadialGradient(ex - er * 0.3, ey - er * 0.3, 0, ex, ey, er); ge.addColorStop(0, '#6fc3ff'); ge.addColorStop(1, '#1f5fa8'); x.fillStyle = ge; x.beginPath(); x.arc(ex, ey, er, 0, 7); x.fill();
        x.save(); x.beginPath(); x.arc(ex, ey, er, 0, 7); x.clip(); x.fillStyle = '#3f9a52'; for (let i = 0; i < 4; i++) { x.beginPath(); x.ellipse(ex + (rnd(i) - 0.5) * er * 1.2, ey + (rnd(i + 3) - 0.5) * er * 1.2, er * 0.3, er * 0.18, rnd(i) * 3, 0, 7); x.fill(); } x.restore();
        x.fillStyle = R; x.beginPath(); x.arc(ex + er * 0.25, ey + er * 0.05, er * 0.08, 0, 7); x.fill(); }
      const surf = h * 0.78 + (1 - eOut(seg(v, 0, 1))) * h * 0.4;
      const gm = x.createLinearGradient(0, surf - h * 0.1, 0, h); gm.addColorStop(0, '#d6d3cc'); gm.addColorStop(1, '#8e8a84'); x.fillStyle = gm;
      x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= 40; i++) x.lineTo(w * i / 40, surf + Math.sin(i * 0.9) * 10 * s + Math.sin(i * 2.3) * 5 * s); x.lineTo(w, h); x.fill();
      x.fillStyle = 'rgba(0,0,0,.14)'; for (let i = 0; i < 9; i++) { x.beginPath(); x.ellipse(rnd(i + 20) * w, surf + (0.06 + rnd(i + 21) * 0.14) * h, (40 + rnd(i + 22) * 90) * s, (10 + rnd(i + 23) * 18) * s, 0, 0, 7); x.fill(); }
      /* landing */
      const H = h * 0.36, lk = eOut(seg(v, 0.2, 2.0)), rx = w * 0.4, ry = lerp(-H, surf - H * 0.5 - H * 0.04, lk);
      rocket(x, rx, ry, H, v < 2.0 ? 0.55 : 0, sec, s);
      const dust = seg(v, 1.6, 3); if (dust > 0 && dust < 1) for (let i = 0; i < 16; i++) { const d = (i % 2 ? 1 : -1) * (0.3 + rnd(i) * 0.7) * w * 0.25 * eOut(dust); x.globalAlpha = 0.6 * (1 - dust); x.fillStyle = '#e4e0d8'; x.beginPath(); x.arc(rx + d, surf - 10 * s, (30 + rnd(i + 2) * 40) * s * (0.5 + dust), 0, 7); x.fill(); } x.globalAlpha = 1;
      /* astronaut loopt naar rechts en plant de vlag */
      const S = h * 0.2, wk = seg(v, 2.6, 4.2), ax = lerp(rx + H * 0.15, w * 0.66, wk), fk = eOut(seg(v, 4.3, 4.9));
      if (v > 2.4) { x.save(); x.globalAlpha = seg(v, 2.4, 2.7); astro(x, ax, surf - S * 0.55 - Math.abs(Math.sin(wk * Math.PI * 4)) * 14 * s, S, wk > 0 && wk < 1 ? wk * 3 : 0, v > 5 ? 0.5 + 0.5 * Math.sin(sec * 6) : 0); x.restore(); }
      if (v > 4.3) baekFlag(x, w * 0.66 + S * 0.42, surf + 6 * s, S * 1.6, sec, fk);
      const kt = eBack(seg(v, 5, 5.6)); if (kt > 0) slab(x, 'BAEK OP DE MAON!', w / 2, h * 0.15, h * 0.12, GOLD, { s: lerp(2, 1, kt) * (1 + 0.015 * Math.sin(sec * 3)), r: -0.03, max: w * 0.86 });
      const ka = eBack(seg(v, 5.7, 6.3)); if (ka > 0) slab(x, 'ALLEWIEL!', w / 2, h * 0.3, h * 0.1, O, { s: lerp(2, 1, ka) * (1 + 0.03 * Math.abs(Math.sin(sec * 3.2))), r: 0.02, max: w * 0.6 });
      burst(x, w, h, t, st.t0 + (TM + 5) * 1000, 90, 0, h, -1.0, 71); burst(x, w, h, t, st.t0 + (TM + 5) * 1000, 90, w, h, -Math.PI + 1.0, 72);
      if (v > 5.5) rain(x, w, h, t, 35);
      if (v < 0.4) { x.fillStyle = `rgba(255,255,255,${0.6 * (1 - v / 0.4)})`; x.fillRect(0, 0, w, h); }
    }
    vignette(x, w, h, 0.4);
    const ir = seg(u, 0, 0.6); if (ir < 1) { x.save(); x.fillStyle = '#000'; x.beginPath(); x.rect(0, 0, w, h); const irr = Math.max(1, eOut(ir) * w * 0.8); x.moveTo(w / 2 + irr, h * 0.45); x.arc(w / 2, h * 0.45, irr, 0, Math.PI * 2, true); x.fill('evenodd'); x.restore(); }
  };
  /* ===== 9. slotbeeld: vuurwerk boven Baek, merci en tot volgend jaor ===== */
  /* ===== draaiend logo: draait links-rechts om zijn eigen as (als een draaideur), wacht even, en weer verder – eindeloos ===== */
  /* ===== ident (EBU-intro): speelt het aangeleverde filmpje ebu-ident.mp4 af (beeld én geluid, 16 s) en eindigt met BAEKER POTTENTAOTE / JEUGZITTING BAEK ===== */
  let identVid = null;
  function identVideo(t0) {
    if (!identVid) {
      identVid = document.createElement('video'); identVid.src = 'ebu-ident.mp4'; identVid.playsInline = true; identVid.preload = 'auto'; identVid.setAttribute('playsinline', '');
    }
    if (stilOp()) { identVid.dataset.t0 = ''; stilZet(identVid, clamp((stilOp() - t0) / 1000, 0, 15.9)); return identVid; }
    if (identVid.dataset.t0 !== String(t0)) {
      identVid.dataset.t0 = String(t0);
      const off = (Date.now() - t0) / 1000;
      try { identVid.currentTime = Math.max(0, Math.min(off, 15.9)); } catch (e) { /* */ }
      identVid.muted = !!window.__animStil;
      if (off < 16) { const p = identVid.play(); if (p && p.catch) p.catch(() => { identVid.muted = true; identVid.play().catch(() => {}); }); }
    }
    return identVid;
  }
  function stopIdent() { if (identVid) { if (!identVid.paused) identVid.pause(); identVid.dataset.t0 = ''; } }
  /* eindkaart: vanaf 13,5 s nemen we het over – de ring vliegt in de O van POTTENTAOTE, de letters schuiven eruit, JEUGZITTING BAEK eronder */
  let identBg = null;
  function identEnd(x, w, h, E) {
    if (!identBg) { identBg = new Image(); identBg.src = 'ident-bg.jpg'; }
    if (identBg.complete && identBg.naturalWidth) x.drawImage(identBg, 0, 0, w, h);
    else { const g = x.createLinearGradient(0, h, w, 0); g.addColorStop(0, '#232a3c'); g.addColorStop(0.6, '#2a7f93'); g.addColorStop(1, '#19d5f5'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
    const k = w / 1280, s = w / 1920, sec = E;
    /* daarna: skyline van Baek komt omhoog en het logo verschijnt boven het woord (het woord zakt iets) */
    const q = eInOut(seg(E, 15.3, 16.3)), sk = eOut(seg(E, 15.2, 16.6));
    if (sk > 0) sil2(x, w, h, 4, '#e6fbff', 0.16 * sk, h * 0.08 + (1 - sk) * h * 0.3);
    let F = lerp(200, 140, q) * s; const cy = lerp(h * 0.455, h * 0.73, q);
    if (q > 0) {
      const LL = h * 0.40, W2 = LL / 0.62, H2 = LL / 0.97, ka = Math.max(0, eBack(seg(E, 15.7, 16.45))), lcy = h * 0.30 + (E > 16.3 ? Math.sin((E - 16.3) * 1.1) * 5 * s : 0), rr2 = LL * 0.66;
      x.save(); x.globalAlpha *= clamp(ka, 0, 1); x.translate(w / 2, lcy); x.scale(ka, ka);
      x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 40 * s; x.shadowOffsetY = 10 * s;
      x.fillStyle = CR; x.beginPath(); x.arc(0, 0, rr2, 0, Math.PI * 2); x.fill(); x.shadowColor = 'transparent';
      x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 10 * s; x.beginPath(); x.arc(0, 0, rr2 + 14 * s, 0, Math.PI * 2); x.stroke();
      x.translate(-W2 / 2, -H2 / 2 + LL * 0.02); SC.logo(x, W2, H2, E * 1000); x.restore();
    }
    x.save(); x.font = `700 ${F}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${4 * s}px`; x.textBaseline = 'alphabetic';
    const LT = 'BAEKER P';
    { const t0 = x.measureText(LT).width + x.measureText('TTENTAOTE').width + F * 0.8, mx = w * 0.9; if (t0 > mx) { F *= mx / t0; x.font = `700 ${F}px "IBM Plex Sans Condensed", sans-serif`; } }
    const capH = F * 0.70, R = capH / 2 + 2 * s, gap = 10 * s;
    const wL = x.measureText(LT).width, wR = x.measureText('TTENTAOTE').width, tot = wL + gap + 2 * R + gap + wR;
    const ox = (w - tot) / 2 + wL + gap + R, oy = cy - capH / 2;
    /* ring: van de plek in het filmpje naar de O */
    const m = eInOut(seg(E, 13.5, 14.15));
    const rx = lerp(622 * k, ox, m), ry = lerp(365 * k, oy, m), rr = lerp(102 * k, R, m), th = lerp(0.40, 0.33, m);
    const c1 = `rgb(${Math.round(lerp(110, 255, m))},${Math.round(lerp(240, 255, m))},${Math.round(lerp(250, 255, m))})`, c2 = `rgb(${Math.round(lerp(90, 255, m))},${Math.round(lerp(175, 255, m))},${Math.round(lerp(235, 255, m))})`;
    const rg = x.createLinearGradient(rx, ry - rr, rx, ry + rr); rg.addColorStop(0, c1); rg.addColorStop(1, c2);
    x.fillStyle = rg; x.beginPath(); x.moveTo(rx + rr, ry); x.arc(rx, ry, rr, 0, Math.PI * 2); x.moveTo(rx + rr * (1 - th), ry); x.arc(rx, ry, rr * (1 - th), 0, Math.PI * 2, true); x.fill();
    /* letters schuiven uit de ring */
    const a = eOut(seg(E, 14.0, 14.75));
    if (a > 0) {
      x.fillStyle = '#fff'; const base = cy;
      x.save(); x.beginPath(); x.rect(0, 0, ox - R - gap * 0.3, h); x.clip(); x.textAlign = 'left'; x.fillText(LT, ox - R - gap - wL + (1 - a) * (wL + gap), base); x.restore();
      x.save(); x.beginPath(); x.rect(ox + R + gap * 0.3, 0, w, h); x.clip(); x.textAlign = 'left'; x.fillText('TTENTAOTE', ox + R + gap - (1 - a) * (wR + gap), base); x.restore();
      /* glinstering: om de 3,5 s glijdt er een lichtstreep over het woord, met een sterretje */
      const gp = E > 15.0 && a >= 1 ? ((E - 15.0) % 3.5) / 1.1 : 2;
      if (gp < 1) {
        const L0 = ox - R - gap - wL, L1 = ox + R + gap + wR, sx = lerp(L0 - 160 * s, L1 + 160 * s, eInOut(gp));
        const lg = x.createLinearGradient(sx - 110 * s, base - capH, sx + 110 * s, base);
        lg.addColorStop(0, 'rgba(120,235,255,0)'); lg.addColorStop(0.5, 'rgba(120,235,255,.95)'); lg.addColorStop(1, 'rgba(120,235,255,0)');
        x.save(); x.fillStyle = lg; x.shadowColor = 'rgba(140,240,255,.8)'; x.shadowBlur = 18 * s;
        x.fillText(LT, L0, base); x.fillText('TTENTAOTE', ox + R + gap, base);
        x.beginPath(); x.moveTo(ox + R, oy); x.arc(ox, oy, R, 0, Math.PI * 2); x.moveTo(ox + R * 0.67, oy); x.arc(ox, oy, R * 0.67, 0, Math.PI * 2, true); x.fill('evenodd'); x.restore();
        const sp = Math.sin(clamp((gp - 0.25) / 0.6, 0, 1) * Math.PI);
        if (sp > 0) { const zx = sx, zy = base - capH - 6 * s, zr = 34 * s * sp; x.save(); x.fillStyle = '#fff'; x.shadowColor = 'rgba(160,245,255,1)'; x.shadowBlur = 20 * s; x.translate(zx, zy); x.rotate(gp * 2);
          x.beginPath(); for (let i = 0; i < 8; i++) { const rr = i % 2 ? zr * 0.18 : zr, an = i * Math.PI / 4; i ? x.lineTo(Math.cos(an) * rr, Math.sin(an) * rr) : x.moveTo(rr, 0); } x.closePath(); x.fill(); x.restore(); }
      }
    }
    x.restore();
    const b = eOut(seg(E, 14.55, 15.2));
    if (b > 0) {
      x.save(); x.globalAlpha = b; x.fillStyle = '#fff'; x.font = `500 ${64 * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${14 * s}px`; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
      x.font = `500 ${lerp(64, 50, q) * s}px "IBM Plex Sans Condensed", sans-serif`; x.fillText('JEUGZITTING BAEK', w / 2 + 7 * s, cy + lerp(120, 92, q) * s + (1 - b) * 24 * s); x.restore();
    }
  }
  /* ===== ansichtkaart vóór elke act (zoals de filmpjes per land op het Songfestival) =====
     een oude ansichtkaart vliegt binnen, krijgt een postzegel en stempel, we zoomen erin:
     de plaatsnaam valt letter voor letter op zijn plek en daaronder de act */
  /* postduif met postpetje (grappig): f = vleugelslag (-1..1), pk = pikken (0..1), op = snavel open (0..1) */
  function duif(x, px, py, z, o = {}) {
    const f = o.f || 0, pk = o.pk || 0, dir = o.dir || 1, sq = o.sq || 0;
    x.save(); x.translate(px, py); x.scale(dir * z, z * (1 - sq * 0.12)); x.lineJoin = 'round'; x.lineCap = 'round';
    const IK = '#33304a';
    /* pootjes */
    if (o.feet !== false) { x.strokeStyle = '#e0763a'; x.lineWidth = 5; const st = o.step || 0;
      for (const [fx, ph] of [[-8, 0], [10, Math.PI]]) { const lift = Math.max(0, Math.sin(st + ph)) * 10; x.beginPath(); x.moveTo(fx, 40); x.lineTo(fx + Math.sin(st + ph) * 8, 66 - lift); x.lineTo(fx + Math.sin(st + ph) * 8 + 10, 68 - lift); x.stroke(); } }
    /* staart */
    x.fillStyle = '#6f7894'; x.beginPath(); x.moveTo(-50, 5); x.lineTo(-100, -8 + f * 4); x.lineTo(-96, 20 + f * 4); x.closePath(); x.fill();
    x.fillStyle = IK; x.fillRect(-100, -8 + f * 4, 6, 28);
    /* lijf */
    x.fillStyle = '#9aa3bd'; x.beginPath(); x.ellipse(-5, 8, 62, 42, -0.12, 0, 7); x.fill();
    x.fillStyle = '#c9cfdf'; x.beginPath(); x.ellipse(14, 22, 40, 24, -0.2, 0, 7); x.fill();
    /* nek (glanzend groen-paars) en kop, pikkend */
    x.save(); x.translate(38, -18); x.rotate(pk * 0.9);
    x.fillStyle = '#5f8f7e'; x.beginPath(); x.ellipse(0, 4, 22, 26, 0.3, 0, 7); x.fill();
    x.fillStyle = '#8c6aa8'; x.globalAlpha = 0.5; x.beginPath(); x.ellipse(-4, 12, 18, 14, 0.3, 0, 7); x.fill(); x.globalAlpha = 1;
    x.fillStyle = '#8e98b4'; x.beginPath(); x.arc(10, -22, 27, 0, 7); x.fill();
    /* snavel */
    const op = (o.op || 0) * 0.35; x.fillStyle = '#e8a23a';
    x.beginPath(); x.moveTo(30, -28); x.lineTo(58, -22 - op * 20); x.lineTo(32, -18); x.closePath(); x.fill();
    x.beginPath(); x.moveTo(31, -18); x.lineTo(54, -16 + op * 30); x.lineTo(30, -12); x.closePath(); x.fill();
    x.fillStyle = '#f4efe6'; x.beginPath(); x.ellipse(30, -30, 6, 4, 0, 0, 7); x.fill();
    /* grote gekke ogen */
    for (const [ex, er] of [[6, 13], [22, 11]]) { x.fillStyle = '#fff'; x.beginPath(); x.arc(ex, -30, er, 0, 7); x.fill(); x.strokeStyle = IK; x.lineWidth = 2.5; x.stroke();
      const lx = o.look != null ? o.look : 0.4, ly = o.lookY || 0; x.fillStyle = IK; x.beginPath(); x.arc(ex + lx * er * 0.45, -30 + ly * er * 0.45, er * 0.48, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(ex + lx * er * 0.45 + 2, -33 + ly * er * 0.45, 2.2, 0, 7); x.fill(); }
    /* postpetje */
    x.save(); x.translate(8, -50); x.rotate(-0.18 + (o.capT || 0));
    x.fillStyle = '#1f3b7a'; x.beginPath(); x.moveTo(-26, 6); x.quadraticCurveTo(-24, -24, 6, -24); x.quadraticCurveTo(30, -22, 30, 6); x.closePath(); x.fill();
    x.fillStyle = '#f2b632'; x.fillRect(-27, -2, 58, 9);
    x.fillStyle = '#152a59'; x.beginPath(); x.ellipse(36, 8, 22, 6, 0.1, 0, 7); x.fill();
    x.fillStyle = '#fff'; x.fillRect(-4, -18, 18, 12); x.strokeStyle = '#c0402a'; x.lineWidth = 2; x.beginPath(); x.moveTo(-4, -18); x.lineTo(5, -11); x.lineTo(14, -18); x.stroke();
    x.restore();
    x.restore();
    /* vleugel */
    x.save(); x.translate(-10, -4); x.rotate(-0.25 - f * 0.9);
    x.fillStyle = '#7d87a5'; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(-30, -70, -78, -60); x.quadraticCurveTo(-70, -30, -60, -18); x.quadraticCurveTo(-40, 6, 0, 10); x.closePath(); x.fill();
    x.strokeStyle = IK; x.lineWidth = 3; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(-30 - i * 14, -30 - i * 8); x.lineTo(-44 - i * 14, -18 - i * 6); x.stroke(); }
    x.restore();
    x.restore();
  }
  /* veertje dat naar beneden dwarrelt */
  function veer(x, px, py, z, r) { x.save(); x.translate(px, py); x.rotate(r); x.scale(z, z); x.fillStyle = '#e9ecf5'; x.beginPath(); x.ellipse(0, 0, 8, 26, 0, 0, 7); x.fill(); x.strokeStyle = '#9aa3bd'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, -26); x.lineTo(0, 32); x.stroke(); x.restore(); }
  function kussen(x, cx, cy, W, s, sq) {
    /* rood fluwelen kussen met gouden bies en kwastjes; sq = indrukken bij de landing */
    const H = W * 0.27 * (1 - sq * 0.25), a = W / 2 * (1 + sq * 0.04);
    x.save(); x.translate(cx, cy); const g = x.createLinearGradient(0, -H, 0, 0); g.addColorStop(0, '#cf4a40'); g.addColorStop(0.55, '#a3272a'); g.addColorStop(1, '#6d1519');
    for (const d of [-1, 1]) { x.strokeStyle = GOLD; x.lineWidth = 5 * s; for (let k = -2; k <= 2; k++) { x.beginPath(); x.moveTo(d * a, -H * 0.28); x.lineTo(d * (a + 9 * s) + k * 4 * s, 24 * s); x.stroke(); } x.fillStyle = GOLD; x.beginPath(); x.arc(d * a, -H * 0.28, 10 * s, 0, 7); x.fill(); }
    x.beginPath(); x.moveTo(-a, -H * 0.3); x.quadraticCurveTo(-a * 0.94, -H * 0.98, -a * 0.6, -H * 0.96); x.quadraticCurveTo(0, -H * (0.86 - sq * 0.2), a * 0.6, -H * 0.96); x.quadraticCurveTo(a * 0.94, -H * 0.98, a, -H * 0.3); x.quadraticCurveTo(a * 0.92, 0, a * 0.6, 0); x.lineTo(-a * 0.6, 0); x.quadraticCurveTo(-a * 0.92, 0, -a, -H * 0.3); x.closePath();
    x.fillStyle = g; x.fill(); x.strokeStyle = GOLD; x.lineWidth = 5 * s; x.beginPath(); x.moveTo(-a, -H * 0.3); x.quadraticCurveTo(0, -H * 0.12, a, -H * 0.3); x.stroke();
    x.restore();
  }
  /* ===== de echte prinsesteek van de Baeker Jeug Pottentaote, van opzij nagetekend (maten in foto-eenheden, 1400 breed):
     wit satijn, zwart fluweel, zilveren bies, geborduurde bloemen met steentjes, belletjes, kwast en fazantenveren ===== */
  const SK = { c: {}, VX: 950, VY: 1125 };
  function skCR(P, step) { /* vloeiende lijn door punten, op gelijke afstand bemonsterd: [x, y, hoek] */
    const D = []; for (let i = 0; i < P.length - 1; i++) { const a = P[i - 1] || P[i], b = P[i], c = P[i + 1], d = P[i + 2] || c; for (let k = 0; k < 24; k++) { const t = k / 24, t2 = t * t, t3 = t2 * t; D.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3))); } } D.push(P[P.length - 1]);
    const O = [D[0]]; let rest = step; for (let i = 1; i < D.length; i++) { let [ax, ay] = D[i - 1]; const [bx, by] = D[i]; let L = Math.hypot(bx - ax, by - ay); while (L >= rest) { const f = rest / L; ax += (bx - ax) * f; ay += (by - ay) * f; O.push([ax, ay]); L -= rest; rest = step; } rest -= L; }
    return O.map((p, i) => { const a = O[Math.max(0, i - 1)], b = O[Math.min(O.length - 1, i + 1)]; return [p[0], p[1], Math.atan2(b[1] - a[1], b[0] - a[0])]; }); }
  function skPad(x, P) { skCR(P, 6).forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); }
  /* zilveren bies: koord dat in lussen heen en weer gaat over een geweven kern */
  function skBies(x, P, W) {
    SK.rec && SK.rec.push(['bies', P]); W *= 0.92; const pts = skCR(P, 12.5); x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
    const lijn = () => { x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); };
    x.shadowColor = 'rgba(10,10,20,.5)'; x.shadowBlur = 8; x.shadowOffsetY = 4; lijn(); x.strokeStyle = '#6b6a6c'; x.lineWidth = W * 0.98; x.lineCap = 'butt'; x.stroke(); x.shadowColor = 'transparent';
    lijn(); x.setLineDash([2.2, 2.6]); x.strokeStyle = '#b4b2ad'; x.lineWidth = W * 0.86; x.stroke(); x.setLineDash([]); for (const o of [0.5, 0.17]) { lijn(); x.strokeStyle = 'rgba(80,78,80,.35)'; x.lineWidth = W * o; x.stroke(); } x.lineCap = 'round';
    const lus = () => { x.beginPath(); pts.forEach(([a, b, h], i) => { const s = i % 2 ? 1 : -1, nx = -Math.sin(h) * W * 0.47 * s, ny = Math.cos(h) * W * 0.47 * s, tx = Math.cos(h) * 6.2, ty = Math.sin(h) * 6.2; if (!i) x.moveTo(a - tx, b - ty); x.lineTo(a - tx + nx * 0.7, b - ty + ny * 0.7); x.quadraticCurveTo(a - tx + nx * 1.12, b - ty + ny * 1.12, a + nx * 1.12, b + ny * 1.12); x.quadraticCurveTo(a + tx + nx * 1.12, b + ty + ny * 1.12, a + tx + nx * 0.7, b + ty + ny * 0.7); }); };
lus(); x.strokeStyle = '#58575b'; x.lineWidth = 7.4; x.stroke(); lus(); x.strokeStyle = '#bdbbb6'; x.lineWidth = 5.4; x.stroke(); x.translate(-0.8, -1.1); lus(); x.setLineDash([3, 1.6]); x.strokeStyle = '#f3f1ea'; x.lineWidth = 2.3; x.stroke(); x.setLineDash([]); x.restore();
  }
  function skSteen(x, a, b, r) { const g = x.createRadialGradient(a - r * 0.3, b - r * 0.4, 0, a, b, r); g.addColorStop(0, '#fff'); g.addColorStop(0.45, '#dfe7f3'); g.addColorStop(0.75, '#8b93a6'); g.addColorStop(1, '#4e5364'); x.fillStyle = g; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); x.fillStyle = 'rgba(255,214,150,.75)'; x.beginPath(); x.moveTo(a, b); x.lineTo(a + r * 0.8, b + r * 0.1); x.lineTo(a + r * 0.35, b + r * 0.75); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(a, b); x.lineTo(a - r * 0.7, b - r * 0.35); x.lineTo(a - r * 0.1, b - r * 0.8); x.fill(); SK.st && SK.st.push([a, b]); }
  const skDraad = (x, w, f) => { f(); x.strokeStyle = 'rgba(80,78,82,.9)'; x.lineWidth = w + 3; x.stroke(); f(); x.strokeStyle = '#bfbdb8'; x.lineWidth = w; x.stroke(); f(); x.setLineDash([3, 4]); x.strokeStyle = '#fafbff'; x.lineWidth = w * 0.45; x.stroke(); x.setLineDash([]); };
  /* bloemblad: smal bij het hart, rond aan de punt, gebogen; rijen koord in de lengte zoals het borduursel */
  function skBlad(x, L, B, k) {
    const y = (q) => -k * q * q, br = (q) => B * (0.34 + 0.66 * Math.pow(Math.sin(Math.min(1, q / 0.68) * Math.PI / 2), 1.3)) * (q > 0.72 ? Math.sqrt(Math.max(0, 1 - Math.pow((q - 0.72) / 0.28, 2))) : 1);
    const rij = (o, e) => { x.beginPath(); for (let i = 0; i <= 16; i++) { const q = 0.03 + (e - 0.03) * i / 16; x[i ? 'lineTo' : 'moveTo'](q * L, y(q) + br(q) * o); } };
    x.beginPath(); for (let i = 0; i <= 26; i++) { const q = i / 26; x.lineTo(q * L, y(q) - br(q)); } for (let i = 26; i >= 0; i--) { const q = i / 26; x.lineTo(q * L, y(q) + br(q)); } x.closePath();
    x.fillStyle = '#8b8a88'; x.fill(); x.lineJoin = 'round'; x.strokeStyle = '#5b5a5c'; x.lineWidth = 5.5; x.stroke(); x.strokeStyle = '#d3d2ce'; x.lineWidth = 3.6; x.stroke(); x.setLineDash([2.4, 2.8]); x.strokeStyle = '#f6f5f0'; x.lineWidth = 1.7; x.stroke(); x.setLineDash([]);
    for (const [o, e] of [[-0.62, 0.9], [-0.31, 0.95], [0, 0.96], [0.31, 0.95], [0.62, 0.9]]) { rij(o, e); x.strokeStyle = '#5f5e60'; x.lineWidth = B * 0.3; x.stroke(); rij(o, e); x.strokeStyle = '#c4c3bf'; x.lineWidth = B * 0.2; x.stroke(); x.setLineDash([2.4, 2.8]); x.strokeStyle = '#f0efe9'; x.lineWidth = B * 0.09; x.stroke(); x.setLineDash([]); }
  }
  function skBloem(x, a, b, r, rot, n = 5) {
    SK.rec && SK.rec.push(['bloem', a, b, r, rot]);
    x.save(); x.lineCap = 'round'; const M = [];
    for (let i = 0; i < n; i++) { const h = rot + i * Math.PI * 2 / n; x.save(); x.translate(a, b); x.rotate(h); skBlad(x, r, r * 0.15, r * (i % 2 ? 0.34 : 0.26)); x.restore(); M.push([a + Math.cos(h - 0.2) * r * 0.66, b + Math.sin(h - 0.2) * r * 0.66]); }
    M.forEach(([p, q]) => skSteen(x, p, q, r * 0.07)); skSteen(x, a, b, r * 0.12); x.restore();
  }
  function skLoof(x, a, b, L, rot) { x.save(); x.translate(a, b); x.rotate(rot); skBlad(x, L, L * 0.16, L * 0.26); x.restore(); }
  function skKrul(x, a, b, r, d, h0) { x.save(); x.lineCap = 'round'; skDraad(x, 5, () => { x.beginPath(); for (let i = 0; i <= 40; i++) { const q = i / 40, h = h0 + d * q * 8.2, rr = r * (1 - q * 0.62); x[i ? 'lineTo' : 'moveTo'](a + Math.cos(h) * rr, b + Math.sin(h) * rr); } }); skSteen(x, a, b, r * 0.34); x.restore(); }
  function skRank(x, P) { x.save(); x.lineCap = 'round'; skDraad(x, 5, () => { x.beginPath(); skPad(x, P); }); x.restore(); }
  function skBel(x, a, b, r) { x.save(); x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 8; x.shadowOffsetY = 4; const g = x.createRadialGradient(a - r * 0.35, b - r * 0.4, r * 0.05, a, b, r); g.addColorStop(0, '#fff'); g.addColorStop(0.3, '#dcdcdc'); g.addColorStop(0.62, '#8c8a86'); g.addColorStop(0.85, '#4b4845'); g.addColorStop(1, '#a9a7a3'); x.fillStyle = g; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); x.shadowColor = 'transparent'; x.strokeStyle = '#3d3b3a'; x.lineWidth = r * 0.1; x.beginPath(); x.ellipse(a, b + r * 0.12, r * 0.98, r * 0.2, 0.05, 0, Math.PI); x.stroke(); x.fillStyle = '#1c1b1d'; x.beginPath(); x.ellipse(a, b + r * 0.6, r * 0.42, r * 0.09, 0, 0, 7); x.fill(); x.restore(); }
  /* geborduurd wapen op de voorpunt (andere kant van de steek), overgetrokken van het logo: 400 x 600, lijnen in halve punten */
  const WAPEN = 'M467 1016l5 2 4-1-1-2zM320 1012l0 2 4 5 0 2 2 1-1 1 3 2 4 1 0-1-8-7zM213 965l-2 0-2 3-2-4-1 7 2 3 1-2-1-1 0-1 6-1-4-1zM440 940l0 27 2 1 3-1 0-9 1-1 4 1 5 9 4 0 0-3-4-7 0-2 4-5 0-5-4-5-2 0 2 2 0 1-4-2-9 0zM442 953l3-2 0-6 1-1 6 0 1 2 1 4 1 0-2 3-1 1zM464 939l0 2 4 23 3 2 3-2 0-4-4-20-1-1-2 1zM419 937l-2 3-4 23 5 2 12 2 2-2-1-3-2 0 0 1-3 1-7-3 3 0-2-2 2-6 8 1 1-4-1-1-2 2-6-1-1-2 2-1 1-5 10 1 1-3-1-2-2 2-12-1zM410 934l-2-1-1 2-9 0-3 1-4 5 0-1 3-6-3 3-3 4 0 7 0 4 5 5 5 2 5 0 4-3 3-6 0-1-1-2-3 1-5-1-1-1-1 0 1 3 4 1-1 3 2-1-3 4-5 0-4-4 5 1-4-4 0-6 1-3 5-3 4 0 3 3 3 0 2-2zM493 933l-2 0 1 1-6 1-4 3-3 5 0-3 3-5-1 0-4 7-1 5 2 6 3 5 5 2 8 0 6-5 2-3-1-7-2-2-2 1-6 3-1 0 1-2-3 2 2 3 4-1 2 1-1 3-3 3 5-4 1 1-8 5-5-2 4 0-5-4-2-4 0-4 5-6 7 0 1-4zM389 924l-3-3-1 2-5-3-4 0 0-2-13 19 0 3 4 1 5-7 7 4 8-2 3-7zM368 932l-2 5 0-2zM379 923l3 1 3 4 0 2-3 3 3-1-2 3-4-1-5-2zM513 913l-1 7 1 3 2 0 3-3 14 14 4-2 0-4-18-17-1 1 11 12-10-9-4-1zM367 907l-10-1-3 1-4 2 0-1-1 0-5 8 1 6 2 4 7 4 4 0 7-4 5-9 0-4zM361 909l3 6-4 7 5-5-2 5-2 3-6 1-3-1 0-1 2 0-3-3 1-7 4-5zM245 903l-3 1-5 11-7 9-13 7-6 9-3 12 1 10 3 0 20-19 7-12 2 0-4 7-23 25 1 4 5-5 10-12 6-6 7-10 4-12-2-3 2-13zM242 925l-1 5 0-4zM240 916l-1 12-3 7-7 9-1 0 0-3-16 17 0-11 2-7 6-7 10-6zM525 893l-3 4-1 4 4 7 3 2 4 0 2 3 4 4 7 0 5-4 2-5 0-5-3-5-3-1 2 2 0 1-3-2-5 1-2-6-4-3 1 3-3-1-7 4zM544 902l3 3 0 3-5 4 2 0 5-4 0 0-4 6-6 0-1-2 3 0-3-3 1-5 3-2zM532 896l3 3-1 4 2 1-2 2-5 1-3-2 3 0-2-6 2-2zM692 878l-5 6-6 3-16 2 7 1 9-2 8-5zM532 872l-2 2 0 6 2 3 6 4 4 0 5-3 2-4 1-6 2 1 4 5 0 2-3 3 3-1-3 3-2-2-1 2 1 2 6 0 3-5 1-4-1-4-6-6-1 1 3 2 1 2-5-3-7-3-6 0-3 2-2 3-1-1 1-3zM540 872l3 1 1 2 0 4-1 2 3-1-1 2-3 2-4 0-3-3 4 1-3-4 0-3zM748 852l-1 1-2-4-3-1-8 1-11 12-4 7 1 2 6 2 14-1 5-5 5-10 0 5-3 6-9 6-6 1 11 1 6-4 1-3 1-1-1-2 2-5zM744 854l1 3-1 5-4 5-6 2-9 0-2-1 7-11 5-4 5-1zM561 848l-3-4-3-1 0 1-6 2-3 3 1-5-2 2-1 5 0 4 4 3 5 0-4-4 0-4 3-2 2 0 2 1 1 6-3 3 4-3 0 1-4 4-9-1-1 1-7-4 0-1 6 3-5-6 2-5-1-3-3 3-1-1-2 1 0 7 2 5 3 2 6 2 11 0 4-2 2-4zM384 794l2 5 6 8-4-8-1-4zM636 794l-1 13 3 4 2 0-2-5-1-9zM470 782l-7 24-4 7 5-7 5-9 2-9zM400 771l-28 4 3 1 12 0 3-2 5 0 0-2zM316 762l-3 1-2 6 4-3zM461 742l-11 7 9-4zM298 667l-14 3 0 5-1 2-3 16-7 25-8 22-14 23 11 34-7-29 0-6 13-26 7-19 7-27 2-14 4-3zM573 652l1 29 2 5 0 4 2 3 0-4-2-11-2-20zM508 622l-2 4 1 8zM499 607l-35 19-24 10-30 10-18 3-3 2-47 7-1 6 5 0 2-2-2-3 2-1 1 3 3-2 1 2 2-2 3 1 2-2 10-1 10-4 10-1 4-2 3 1 1-2 5 0 2-2 2 1 6-3 6 0 6-3 8-1 2-2 4 0 16-6 7-4 3-1 1-1 9-4 19-12zM403 590l-2 1-1 7 2 0 2-6zM244 580l-2-1-11 10-4 2-2 0-11 7-6 6 0 2 1 1 22-15 13-10zM299 577l-1 4-5 11-8 2-7-2 5 3 5 1 8-8 3-7zM345 537l-7 1-6 3 1 1 6-4zM590 527l-3 1-1 4-2 4-1 2 3 3 0 3 5-6-1-5 1-1-2-2zM315 519l-4-3-7 0-18 9-14 12-7 8-7 13-4 11 0 10 1 0 0-8 5-9 17-23 18-14 9-3 1 1 6-1zM285 488l-2 3-7 17-7 7-1-1 4-10-1-1-9 15 1 3 6 0 6-7 9-17zM655 487l1 1 18 0 12 4 2-2-1-2-8-3-17 0zM275 482l-2 2-1 5-5 8 1 2 6-7 2-5zM260 471l-10 19 1 4 2-1 5-9 3-9zM253 467l-2 1-10 18 1 3 3-2 5-9 4-8zM181 458l-7 9-2 4 0 1 4-2 4-7zM192 457l-2 2-6 10 0 3 2 0 2-2 5-12zM142 456l-41 5 7 1 20-3zM32 441l-3 0-4 5 0 4 3 7 1-2 6-1 3-3 0-5zM113 402l-2 0-1 3-1 1 0-2-4 2-1 4 2 3 6 2 4-4 1-2-5 4-2 0 3-3 1-4 1-1 2 1zM468 402l1 2-2 0-1 5-3 3 0 2 2 3 2-2 3 3 3-4 3 0-2 4 0 4-1 3-9-5-10-4-1 1 13 17 2-1-1-8 1-2 9 6 3 0-6-11 4-2 3-4-7 0-3-9zM463 422l2 1-1 2-1-1zM223 397l-11 1 1 1 5-1 1 1 0 6-4 16 1 5 3-1 1-2 4-24zM230 396l-4 1-1 1-1 12 1 2 3-7 2-1 2-6zM261 358l-11 4-25 19-13 5 3 1 13-6 18-13 2-3 3 0zM277 312l-2 1-3 5 0 3 1 1 2-1 3-5 0-3zM269 307l-2 0-4 7 2 2 2-1 3-5zM332 284l-1 2 1 4 2 2 5-1 2-3-1-4-2-1zM401 253l-1 1 1 2 2-1 1 1 0 1 2-1-1-3zM340 246l-1 1 1 2-2 1-2 0 1-3-2 1-1 2 0 4 3 1 3 0 3-2 0-4zM353 220l-15 17-6 1-6-3 6 3 4 0 7-5zM379 218l-2 2-4-1 0 4 1 1 3 1 3-2 0-2zM334 215l-1 0-1 3-2 0 1-2-2 1-1 3 4 3 3-1 2-2-1-2zM343 113l1 3 6 3 0 9 1 2 4 0 9-5 1-1-2-1-7-2 0-4 6-2-1-3-8 0-2 1 5 0 2 2-5 3 0 3-1-3-5-3 3-2zM352 124l3-2 7 2 1 1-7 4-3-2zM299 10l-7 3-6 8 0 4 0 9 6 9 3 1 4 0 4-4 0-2-2-1 0 2-5 4 0-2-4-2 0-3 1 0 2 3 2 0 2-2 2-1-2-3 1-2 4-2 2-1 4 0 11 7 11 15 2 9 1 14-2 5 1-8-2 6-6 6-4 12 1 16 10 11 0 3-6 11 0 4 7 5 1 10 5 5 0 8 2 6 5 6 4-1 1-2 2 0-4 6-4-2-8 5-16 3-1 2 1 1-4 1-2-1 1-1-3 0-6 4-3 5-4 1-9 5-5 10 1 14-9 3-7 4-6 7-9 14-4 15 0 11-12 26 0 7 2 4 7 7 6 4 12 7 14 4 5 0 10-3 6 6-1 4-18 23-6 5-8 3 0 2 4 3 14 9 6 2 6 0 2 2-4 4 0 2-17 6-39 10 0 2-4-1 0-28 12-7 5-6 13-18 10-9-3-2-11 2-20 7-14 11-10 5-12 4-18 0-6 4-3 6 0 2 1 1 4-4 0 2 6-2 0-2-3-1 2-2 21-2 9-2 10-6 20-15 10-3 5-1 1 1-6 5-9 15-11 10-14 5-11 1-18 1-8 1-8 3 1 2 6 0-3 1 6 0 8-1-10-1 3-1 31-3 8 0 3 8-1 20-4 1-2 3-3 0 0-2-8 4-11 1-5 2 4 1-4 2-11-1-53 12 7 0-8 2 0-2-1 0-7 1 2 1 0 1-3 0-2-2-13 4-15 2 1-2 5 0 17-11 1 1-5 3 0 2 11-7 3-1 4-5 6-3 1-3-2-1 1-1 2 0 1 5 2 12 4-1-1-7-2-10-7-2 6 0 0-1-4-1-6-7 5-8-5 3 1-5 2-2-4 3-14-14-1-2-3-1 6-6 2-1 2 4 9 6 7 9 0 2 4 1 6 4 0 6-1 5 2 1 1-5 4 13 3 13 3-1-2-15-3-9-1 0-2-2 7-4 4-4 0-3 3-2-3 1-9 5-7-6 13-7 2-3-1-1-4 1-10 8-8-12-12-10 1-2 4 0 2-1 14-19 0 1-2 7 1 5 2 0 7-6 1 2-1 6 2 3 2 1 2-3 4-1 2-3 1 9 5 3 7-6 12-5 27-2 6-1 6-5 8-10 0 3-6 8 4 1 7-12 1-4 0-8-2-1-23 9-18 3-11 4-8 5-11 13-1-1 1-9-1-1-8 3-4 3-1 0 0-7-6 4-1-1 3-10-3-3-6 4-6 5-11 13-11 4-2 4-10 9 2 3 6 4 10 9 3 7-3-1-6-4-2-1 0-1 4-1-3-4-3-2 2 4-2 1-1 0-6-7 3 0 4 1-8-5-3 0-47 34-1 1 1 3-1 1-11-6-1 4 1 5-8-2-4 0-10 5-5 4-3 4-1 11-8 12 1 5 3 2 6 3 12 2 10 0 1 1-3 2-6 0-10 3-2 2 1 4 6 3 10 1 12-1 12-5 9-6 18 4 16 0 28-4 6-3 15-3 3 4 10 6 14 1 10-2 2 8-2 17 3 4 2-1 4-5 0-6-4-10 11-2 9 9 7-1 11 6 10 10 4 9 0 7-4 10-6 11-22 26-35 33-13 11-16 26-13 16-14 15-16 14-14 26-13 15-2 5 3 3 4 2 11 1 2 1 6-3 11-1 12-20 6-9 5-4 6-1 3-3 8-15 10-18 34-45 7-6 22-10 14-9 1-2 2 1 1-3 2 1 1-1-1-1 2-1 8 12 13 9-14 11-24 17-8 12-20 21-47 41-13 23-16 15-1 4 4 3 5 1 7 0 7-2 5 1 2-1 0 1-4 4 1 1 20-28 5-4 5-2 16-18 20-16 3 0 0-2 2-1 1 2-2 3-1 1-1-2-6 23 10 12 7 12 8 19 6 17 9 37 0 22-2 5-5 12-5 6-7 5-6 0-5-2-3-5 0-12 1-4-4 0-6 9-3 0-2-3 0-4 1-10-1-2-2 1-7 11-3 10 0 12 5 12-9 2-3 1-4 5-1 11 2 3 0 2-17-2-15-5-11-6-7-9-2-7 0-5 6-7 6-1 2 1-1 9 1 2 5-2 7-7 2-5 0-8-4-6-6-3-8 0-6 2-9 8-6 10-9-4-8-6-2-5 0-6 2-5 4-2 1 1 0 6 0 1 3 1 6-5 4-8 0-8-4-5-4-1-8 1-4 2-6 5-1 3 1 0-3 5 1-5 0 0-4 8-3 13-10-2-9 0-4 3 0 6 2 2 10 0 4 2 17 15 10 5 1 14 4 11 6 10 13 12 17 9 4 0-5-3 11 3-5 0 2 1 5 1-2-2 16 2 12-1 1 1-6 18 0 10 1 12 6 12 2 3 2 0 7-11 1-1 3 11 5 9 8 6 8 3 15 0 1 0-2-1 11-5-3 3 6-5 6-8 2-7 0-9-3-10-2-2-3 0-1 7-3 6-5 5-4 2-4 0-3-2-2-3 0-7 4-10 3-5 8-6 15-14 7-11 4-12 1 0 20 31 4 12 0 17-2 8-9 21-2 13 2 10 3 7 4 5 5 3 4 0 2 3 16 2 3-3 5 1 7-5 4-4 8-13 0-13-3-5-4-4-4 0 1 10-2 4-3 3-4-2-3-3-4-9 0-12 6-29-1-17 14 11 0 5 3 13 7 9 5 1-1-2-3-2-3-4-4-16 3 0 3 3 5 9 2 0-1 2 1 8-1 2 3 7 4 3 6 2 4-2 2 6 4 4 5 1 3-1 2-3 3 8 5 3 4 0 5-3 3 5 3 3 8 0 4-4 3 7 4 3 8 0 5-4 4 6 4 1 6 0 7 7-6 5-3 4 0 4-11 11-4 9-2 8 3 1 12-7-1 0-7 3-3 0 14-12 10 2 2-3 6 1 5-2 2 0 8 5 4 5-1 1-11-4-3 4-7-5-2 6-3 2-5-6-3 1 0 2-4 7-2 9-1 15 1 5 2 0 7-7 1 0 2 22 3 12 2 1 5-7 4-17 0-11-1-3 1-1 6 6 3 0 0-13-7-19 2-1 7 2 6 4 3-1-5-13-5-6-6-5 0-4-2-4-8-7 6-7 3 0-2-2 2-7-2-3 5-1 4 3-1 1 3 6-3 3 5-2 2-5 6 2 8 0 4-3 2-4 10 1 6-4 2-4 5 0 8-2 3-4 1-5 8 0 5-2 3-4 1-3 0-4 6 0 8-4 4-7-1-5 4-1-7-3-2-3 0-2 2-3 6-5 3-1 2 2 0 2-5 0-4 2-1 2 10-2 5 3 0 2-4 4 2-1 4-6-1-6 5-2-7-2-2-4 4-3 11-3 2 4-6 7 0 1 6-4 3-5-1-8-5-3-2 1-1-1 1-1 0-4 3-4 2 1 9-1 2-2 0 6-2 4-5 4 6-3 2-4 2-6-2-6 4-2 5-7 1-4-1-7 3-3 2-6-7 2-7 0 0-2 15-3 9-4 0 4 1 3 8 7 10 4 7 0 14-1 6-2 2-3 0 1 2 0 0-1-2 0 5-3 1 1 5-3 9 5 9 3 5 11 6 8 8 4 10 2 12-1 8-5 8-9 5-15 0-4-2-2-2 0-11 10-11 4-6 0-10-4 0-2 13-12 8-12 2-8-1-13-4-8-4-3-7-4-12-1-13 5 0-11-4-11-8-9-9-5-11-1-6 1-4 3 10 9 5 10 0 12-5 10-7 6-5 2-9 0-4-2 1-6 0-14-4-14-3-6 8-16 5-13 1-16-2-14-6-11-8-11-12-9-22-13-8-7-6-12-1-11 2-2 10 8 11 5 8 2 10-1 1-1 4-1 11-5 9-9 3-9 1-8 0-9-3-9-7-13-25-23-6-3-1 3 4 9-1 3-10-3-5 0-4 3 10 12 1 4-3 4-9 0-10-4-12-9-34-37-15-14-18-14-18-10-3-7 2-1 14 3 15-1 10-2 12-5 6 8 7 13 2 2 4-2 6-8 6-2 5 6 0 8-1 3-7 8-4 2-8 0-1 3 5 4 8 4 14 0 8-4 9-9 5-11 1-11-3-11-2-4-5-6 6-9 0-5-3-1-11 3-7 0-4-1 21-17 4-1 13-1 23 2 14 5 6 7 0 5-2 3-6 7-8 3-12 0-1 1 0 2 3 3 8 6 11 3 10-3 5-2 8-7 4-8 2-5 1-1 2 7 0 12-6 11-4 3-8 2-7-2-5-5-3-1-3 7 0 6 2 7 3 5 7 7 9 4 17 0 7-1 12-6 0-3 2 0 0 1 12-12 8-17 2-6 1-10 0-15-1-7-5-11-9-14-11-9-11-5-19-5-20 0-15 2-38 10-27 9-14 3-2-1 11-11 10-14 18-41 8-14 7-9 12-8 11-4 16 0 7 3 4 5 0 5-3 7-6 6-6 4-12 2-9-2-8-4-2 1-1 3 2 6 5 8 5 4 11 6 8 1 9 0 12-3 11-7 5-4 6-11 2-7 0-10-1-11-2-6-4-7-7-9-12-7-15-5-21 1-6 1-12 5-7 5-6 5-1 0-1-4 1-8 6-13 5-5 5-1 1 1 1 6 3 1 5-4 4-6 0-10-1-1-5-5-3 0-9 0-7 4-16 15-4-1-3-3-4-9-3 0-3 8 0 10 4 9 7 7 1 10 5 12-14 28-11 28-8 1-2-1-3-14-3-4-7-9-5-3-11-4-15 1-10 4-7 7-5 9-3 7 2 7 2 1 6-7 8-3 8 1 6 3 6 8 1 10-2 5-3 3-2 1-5-5-3 0 0 18-6 8-18-8-32-11-8-4 2-8 5-5 5-2 11 1 6-4 2-6 0-14-3-8-5-5-7-6-15-8 3-5 0-3-15 1-5-2-16-12 37-17 58-32 1 1 0 7 4 4 6-2 5-5 1 7 4 4 4 0 4-3 4-1 2-5 3 0 5-4 5-10 2-17-2-18-4-5-6-4-2-9-6-8-9-6-9-4-3-9 1-1 21 1 13-1 37-10 4 5 6 3 2-2-6-4-1-4 4-6 4-1 5 0 1-1 3 3 0 6-4 5-5 1 1 3 3 0 1-3 2 0 3-2 2-8-2-7-3-4-4-2-9 1-2 2 1 1 0 1-2-1-4 5-3 1-27 4-19 0-10-1-8 0 0-2-15 0 1-2 3 1 1 0-2-4 1-1 14-2 5-3 18-3 44-15 9 7 3 0 2-1 4 1 7-6 1-4-1-7-4-5-3-2-8 0-3 2-1 4-3 0-1 3-2 2-63 13-13 2-14 0-17-1-31-7-5-4-11-4-21 0-19-7-17-11 4-12 1-9-1-17-5-13-7-10-1-8-7-16-9-9-11-9-5-12-17-20-6-3-12-1-8-3-13-7zM480 1071l4 7 5 20-1 1-6-5-1 0 0 22-2 8-3 6-2-8-3-27-1 0-8 8-1 0 0-2 5-27 1-1 5 6 1 1 5-8zM455 1060l2-3 5-4 13 4 1-3 3 2 3-2 0 1 6-1 2 3-1 1-7 0-8 2-4-3-7-2zM464 1049l6-6 4 2 4-2-2-1-7 0 6-5 7 7 3 7-5 2-6 0zM457 1015l1 2 0 3 1 6-1 2-3-2 0-3-1-1-1-5zM500 1017l6-3 11 4-2 3-5 2-7-2zM467 1011l7 0 6 3-1 8 1 2 0 5-4 6-2-2-2-7-2 0-1 1 1 6-6-5 1-13-2-1zM502 1014l1-3 3-1 7 2 0 1zM433 1009l5 0 6 7 3 6-3 3-7-1-3-3-1-3 3-6-3-1zM345 1006l3 4 2 6 0 9-2 5-4 4-3 2-3 0-3-2 0-2 10-10 1-4zM301 1004l1 8 3 12 5 10 6 7 0 1-6-2-6-6-4-9-2-13zM521 1004l7-1 1 2-8 2-1 1 2 1 2-1 7 0 3 2 1 2-6 4-7 0-4-5zM415 1003l6 1 1 2-3 0 4 1 2 3 2 7-3 2-3 0-6-3zM533 1001l11-2 3 1 5 1 1 2-2 2-5 3-5 0-4-2zM298 999l-2 8-1 7 2 13 7 12 11 6 1 2-7-2-7-5-5-5-3-7-1-16 3-9zM399 995l5 4 3 3 2 9-3 3-5-1-4-7zM548 997l-1 1-2-1-9 1 1-2 8-2zM569 991l0 2-2 2-7 3-8-4 0-2 4-2 1-2 4 1 2-1 3 2 2-1zM384 988l6 5 3 10-3 4-6-2-2-3 0-11-1-1zM255 986l-6 6-6 2-6-2 1-1 6 1 4-2zM565 986l-9 1-5 3 4-5 7-1zM368 976l6 6 3 7 0 7-4 1-1 1-5-4-1-4 1-9-2-1 0-2zM586 972l0 1-6 0 0-2-6 2-3 3 1 1 5-3 9 2 0 4-5 3-7 2-6-4 1-3 2 2-1-4 3-6 8-2 2 2 0 1zM541 958l-1 2-8 7-4 2zM548 950l0 2-4 3 1-2zM615 937l-10 3-4 4-2 0 3-4 5-3zM626 918l0 2-9 0-6 2 4-4 5-2 3 0zM635 902l-1 6-6 6-2-1-5 0-1-1 2-7 3-2 3-1 5 1 1-2zM138 890l5 5-1 0zM637 891l-1 2-5 3 3 3-1 1-6-1-6 4 4-5 4-2-3-1 0-4 10-1zM284 890l2 1 0 3 4 7 6 6 2-1 0 3 6 5 8 12 9 11-1 1-16-8-11-11-7-19 0-6zM476 873l5 5-3 0zM652 880l10-8 23 4-3 3-7 4-10 1zM460 864l10 12 6 5-4 4-9 4-3-2zM254 861l-5 7-8 6-6 1-7-3 2 0-1-2 7 3 7-2 7-6 3-4zM257 867l-2 7-5 8-2 0 2-3-4 5-8 3-15 0 6 1 0 3 7 0-2 4-7 4-17 6-13-1-4-3-1-4 2 1 1-5 3-2 6-1 3 1 2-1-9-3-4 2-2 3 1-4 3-2 8 0 14 4 7 0-10-1 0-3-9-4-3-8 7 6-2-2-3-10-1-13 1-7 4 8 2 2 3 0 4-5-4 7 4-2 1 6-2 1 0 1 5 7 6 5 5 0 5-1 1 2 3 0 6-5 3-6 1 2-3 7 5-9zM706 840l-3 8-8 7-9 2-11 0-1-1-2 1 0-2 2-1 10 1 6 0 8-5zM453 824l2 5-1 3-2-2 1 3 7 20 6 10 9 12 0 1-4-4-12-15-3-3 2 13 0 23 7-2 10-4 3-3 0-3 5 3 7-1 0-1-3-2 6-3 9 1 2 3-7 8-10 7-27 10-14 2-6-3 0-3 3-3 9-6 1 3 1 1 2-2 1-7-3-17-4-15-12-24zM121 823l-9 2-7 4-1-1 5-4 6-3 4 0zM668 815l3 9 0 14-2 12-6 13-11 12-7 5-6 3-14 2-12-2-6-4-5-5-4-7-1-10 4-10 4-6 1 1-1 8 0 8 3 7 3 4 6-10 2 10 2 3 3-3 6-11 1 1 1 8 4 5 4-1 10-8 4-8 2-12-3 7 0-8-3-1-3 2-2-1 1-2-1-2 3-8-1-5-5-6 3 1 10 10 3-1 5-4-3 5-2 2-3 0 1 1 3 0 8-5 1-6 0-4-2-2 1-1zM619 814l-1 5-4 10 1-7zM700 806l5-2 5 2 7 3 8 8 3 7 0 1-1-1-1 1 2 2 0 13 1 1 9-5 9-3 8 1 5 3-2 1-5-2-7 0-18 7-2-2 0-4-1-1-1 8 1 3 4-3 1 1 11-6 14-2 1 1 2 0 4 3 6 7 1 5 0 5-2 9-4 7-17 17 0 2 2 3 0 2-2-1 2 3 11 4 2 0 3 1 1-1 9 0 7-5 4-5-8 6-13 4-10-3-5-3 12 3 12-2 9-5 6-7 0 4-3 9-3 7-6 7-9 3-12 0-7-3-9-8-4-7-3-7-9-2-11-6-18 9-8 2-14 0-11-6 1-1-2-1 1-1 12 0 9-2 4-3 5-6-1-3-12 0-12-3-1-1 6-9 3 2 3-2 12 1 7-2 6-4 1-2 2-1-1-1 4-6 2-6 1-17-1-2-3-1-2-4-5-6zM693 803l5-2 7 0 10 4 4 3-7-3-5-2-10 0-3 1zM424 783l-1 2-5 0zM620 773l0 10-1-7zM155 758l3 0 0 0-2 2zM242 754l2 4 0 2-2-3zM473 752l3 32-3 11-5 13-10 9-7 5-10 4-11 1-11-1-6-2-4-2 10 1-8-2-9-4-5-5 5 6-5-3-9-8-10-15 1-1 18 1 6-1 2-1 11-1 2-1 6-2 4-3 6-1 12-6 3 0 2-1 1-3 12-9-13 9-9 5-6 1 17-9 13-10 6-7zM665 737l2 3-1 2-2-3zM474 746l-1 2-2 0-11 12-18 12-15 7-17 6-14 2-19 1-2-2-4-10-3-3 2-2 3 2 12-1 2-1 12-2 23-8 15-7 11-7 1 1 2-1-2-1 9-6 1-1 0 1 8-7 2 2 1 5-2-4-4 4 3 2 3-1 2 5zM463 730l-1 2-15 11-27 13-28 10-19 3-7 0 5-11 20-8 48-16 16-4zM95 724l-1 2-6 4zM635 719l5 1 14 6 5 8 2 9-7-6-12-7-5-6zM597 685l24 35 14 22 0 3-3-1-13-14-3 0-2-4 13 10-15-16-7-5zM274 674l0 1-1 11-7 26-11 28-7 13 0 1 2-2 7-12-8 15-1 0 1 3-1 1-3-3-1-5-10-17-2-2 7 12 1 4-13-18 2-4-3-4 5 5 13 20 2 1-8-16-9-12 3-22 2-4 10-8 13-6zM566 674l3 15 8 20 7 10 24 31 8 16 2 10 1 12-5 25-8 21-10 17 0 2-2 2 0 12 6 11 8 7 10 3 5 1 1 1 0 4-7 8-1 13-5 3-4 4 0 9 1 4-6 2-5 5-2 5 0 4-7 2-4 3-3 5 0 3-1 2-6 1-5 5-3 3-1 7-5-1-5 1-5 5-1 6-12 0-5 5-1 3-7 0-5 2-3 3 0 4-11-1-5 1-4 6-6-3-5 1-3-3-10-4-8 2-4 5-2 0 1-2-1 0-8 4-6-7-4-2-6 0-5 2-5-6-4-2-4 0-5 3-4-6-5-4-7 1-3-5-5-4-7 1-6-9-4-3-6 1-3-7 16 8 25 9 28 4 42 0 24-4 14-5 10-5 15-10 14-13 12-16 12-23 7-25 4-35-1-20-3-21-9-38-15-45-16-46-1-5 1-1 6 3 7 1 5-2zM383 668l0 7-3 35-9 32-9 25-10 23-20 38-20 31-8 7-28-32-9-14 12-12 14-17 11-19 10-18 16-42 4-20 3-16zM668 660l-2 4-3 3 0-2zM528 656l2 1 0 4-1 0zM332 656l0 1-5 37-5 19-8 24-19 39-21 30-8 9-2 0-6-25-8-25-2-1 10-16 10-21 8-25 6-30-2-2-2 2-3 0-5 2-3 0 12-5 9-1 13-4 6 0 3-2 1 1-2 1 7-2-3 0 6-2-2 2 2 0 1-3zM555 636l-2 7-4 3-8 1-3-2 1-1 4 2 5-1zM485 635l-9 5-4 0 10-5zM498 634l1 3-1 3 2 0 2 12 0 4 2 0 10 34 16 40-1 1 2 2 0 3 4 5 4 12 1 6 1 1 11 32-1 2 1 0 4 13 0 2 2 4 2 9 2 5 0 2 6 22 1 11-1 13-3 16-7 21-10 19-7 9-18 17-17 12-17 7-24 5-32 0-18-4-3 0-4-2-6 0-25-11-12-8-21-18-16-20-8-14-7-16-6-16 11-13 25-39 21-44 11 23 7 10 10 9 11 8 10 4 21 2 8 16 6 16 4 21 0 1-10 4-6 6-2 4 0 4 2 3 5 2 11 0 21-5 21-10 14-12 2-6-1-3-4-3-9-1-8 3-5 3-7-8-8-14-8-23 0-8 7-6 8-9 5-13-1-1 0-1 2-3-1-4 1-4 1-2 0-13-4-17-4-15-4-6-5-3-9 0-21 4-5 2-2 0-15 5-9 4-4 1-1 1-9 3-4 3-8 2-4 3-1-1-2 1 1-4 1-1 1 2 8-27 5-27 1-28 1-1 7-1 44-11 33-11zM366 633l5 3-4 0zM559 632l3 5 3 11 0 13-4 12-2 1-4 3-3 1-6-1-3-4-4-1-6-12-1-5 1-1 0-14 1 0 1 1-1 3 1 3 4 1 4 3-1 4 2-2 3 1 8-10 1-4 3-3zM555 624l2 4-2 5zM668 620l7 7 8 13 3 13-1 7-2 5-5 10-8 6-5 3-7 2-12 0-8-2-9-6-7-6 3 0 8 3 15 0-2 1-8 1 0 1 13-1 11-5 10-12 3-9 0-9 0-6-2-2 1 9-1 0-1-10 1 0 1-3-2-1 0 3-4-12zM505 615l-2 8 0 4-6 1 3-2zM654 614l0 2-4 3-8-2-3 1-5-3 2-1 4 0 11 3 2-5zM300 608l-14 35 2 1 4-1 16-15 0 2-3 8-15 12-29 18-4 4-2-1-12 6-25 17-18 16-17 18-2 2-3 0-4 3-18 25-18 2-3-3 11-11 8-10 11-19 36-31 11-8 3-5 12-10 7-8 2 0 5-7-3 1 2-3 22-15 17-14 1-3-2-2 4 1 1 1 4 0zM376 606l6 2 5 0-1 1-6 0zM302 604l-2 3-2 0 3-3zM349 602l-14 8 3-3 5-4zM520 595l-1 12 0 15 5 29 8 28 20 54 16 47 5 23 2 14 1 1 2 41-2 28-7 23-8 17-9 15-18 19-18 12-13 6 18-7 1 1-4 2-12 6-21 5-16 2-32 0-15-2-24-5-17-6-16-7-15-10-13-10-19-23-18-29-8-22-5-16 1-3-2-1-1 6-1-9-2-1-1 16 0 8 2 1 0-6 4 15 2 1 0-3 1 1 8 22-1 0-4-5-11-23-2 1-2 7-1 18 1 2 1-13 1-1 1 5 3 4 3 11 9 14 12 9 17 9-2 1-14-7 5 6 6 2 2 0 4 7 0 20-1 2-4 28 2 10 3 6 2 3 8 3-3 6-1 0 1-2-2 1-1 4 1 3 5 3 4 0-1 2-6 4-7 0-6-3-3-3-9-15-4-14 0-17-3-1 3-8 2-9 0-11-2-9-6-14-14-20-7-14-3 1-3 13-12 23-4 1-14 14-6 8-3 7 0 9 4 7-5-2 1 3 5 4 8 2 5-2 8-7 2-8 0-8 0-1 2 5 1 7-3 12-4 6-7 6-7 2-11 0-7-4-8-6-8-22-3 2-7 11-1-2-4-13-1-7 3-19 3-8-1-4-2-2-11 2-18-2-14-3-10-5-9-8-10-13 0-4-3-5-1-17-10-4-11-8-3-1-2-2 0-2-2-2-8-4-4 0 6-2 4 1 0-1-11-3-6 2 2-3 5 0 15 3 2-4 0-4 1 0 1 4 2-8 6-10 6-5 8-2 1 5-2 1 1 1 4-1 1 1-2 6-5 4 0-6-3-4-5 3-4 5-2 10 6 10 14 8 3 0 4-7 2-1-4 8-4 4 4-1 5-9 6-6 3-1 7 1 0-2 2 0 3-4-9 0-9 5 0-2 4-3 6-2 7-1 7 4-2 0 2 6 2 3 0 4-8 9-1-1 0-7-5-5-2 0-7 4-4 6-2 8 3 10-1 2 8 9 12 7 21 8 2 0 2 1 2 0 6 2 3 3 23 0 2-2 5 0 5-3 2 1 4-6 0-2 2 0 0-1-2-1-2 0-1-1-2 2-4 0-15 4-27 0-15-3-13-6 19 6 33 1 12-3 9-3 11-7 7-6 6-6 7-13 5-28 0-16 2 0 15 20 11 10 10 8-1 2-4-4 4 15 11 25 15 23 19 22 12 9 14 9 16 8 17 6 26 5 3 0 3-2 19 1 20-2 18-4 24-11 20-16 15-17 11-23 5-12 5-22 0-21-7-34-19-62-33-89-10-37-1-7 7-14 9-17zM526 591l13 14 9 15 2 5 0 11-5 6-4-1-9-7-2 2 2 8-2 1-2-3-3-23 0-26zM351 590l2 2-1 4-2-5zM521 586l-7 8-4 8-11 23-16 9-29 12-34 10-18 4-10 1-12 4-8 0-32 6-2-1 2-14 52-8 15-4 30-10 27-10 21-11 12-9 22-17zM314 585l0 3-2 4-1-2zM429 575l1 4-2 7 0-7zM415 576l-1 3-4 5-4 1-3 0 7-3zM330 573l-1 5-2 1 0-2zM418 568l0 4-2 2zM608 568l-4 3-1 1 3-4zM431 567l0 6-2 2 0-5zM518 584l-20 14-22 14-30 14-20 8-40 10-24 4-2 1-33 4-2 1-15 2-6 3-3 0-30 9 18-12 14-11 1 8 1 3 2 0 7-14 4-3 13-22 9-8 8-5 2 0 1 1 4 17 6 11 9 6 11 2 10-2 10-6 5-7 7-14 5-4 3 1 1 8 1 3 3 1 6-26 5-10 9-10 10-7 11-3 18 0 9 3 10 5zM284 563l4 2 4 6 0 9-2 5-4 3-4-3-3-7 2-10zM338 563l6 5 2 5 3 26-10 4-9 8-11 16-11 17 0-5 3-13 7-16-1 0-9 11-12 11 10-26-1-2 3-1 9-12 5-12 2 1 2 4 2 0 4-10 1-11 1-1zM333 560l1-1 4 2-4 1zM633 558l0 2-3 6zM424 554l-2 6-1-2zM288 552l-2 4 0-2zM608 545l10 3 2-1 2 1-2 2-3 0-8-3zM435 543l-1 4 1-1 1 2-8 19-3 14-1 23-1 0-3-1-3 0-7 5-10 18-7 7 1 1 3-1 0 1-4 3-9 3-5-3-9-3-6-7-4-6-4-19 0-8-2-3 12-7 0 14 5 11 7 5 7 0 6-3 4-4 3-7 2-13 7 1 4-1 7-8 0 3-4 4-8 5 6 0 6-5 3-6 0-2 1-3 0-6-1-1 3-4-1-2 1 0 4-5 0-2-2 1 0-1 2-4zM444 545l1 1-5 9 2 1 1-1-1-3 3 1 1-2 3-1 2-3 2 1 2-2 9-1-3-1 0 0 8 0 2-2 27 1-2-1 1-1 2 0 0 2 13 3 18 8 13 9 17 15-1 0-20-16-16-9-1 1 15 10 7 7 22 16 43 46 14 6 13 3 8-2 4-5 0-6-1 0-1 5-4 4-4 2-7 0-17-7-7-6 13 7 16 4 6-2 3-4 0-5-5-9 2 0 3 3 3 5 0-3 2 1 3-2 6-6-1-4-6-5-1-2 3 1 7 8 6 18 0 16-1 3 1 4-3 5-9 8-10 4-15-1-8-3-5-3-2 0 0 5-2 5 0 11 4 9 6 8 8 7 15 9-3 0-12-6-7-6 3 9 7 12 20 13 7 10 4-1 0 2-2 1 1 1 2-1 1-4-2-3 0-4 4-1 0 3 2 4-1 2 2 0 4 9-4-14-6-9-2-1-4-7 8 8 7 10 4 12 0 10 1 2-1 2 1 1 0 3-9 21-9 15-18-6-1-10 2-2 0-2-2-1 1-1-6-20-8-17-9-13 3-1 13 11 2 0-1-4 2-1-3 0 1-3-2 0-3-8-4-4-28-45-8-18-1-2-3 2 12 45 4 9 7 6-4-3-2 0 17 43-1-10 2 0-5-7-6-15 13 18 9 17-1 2 4 20 0 10 1 1 1-1 1-6 1 9-3 0 2 3 5 2-4 2 18 2 3 2-1 2-4 6 6-4-5 6-3 1-13-11-4 0-1 11 3 15 3 4 3 0 3-3 1 1-1 9-3 2 0 2-8 11-1 0-2-2-3-13-2-4-3 5 0 2-1 0-3 7-2 0-1-17-3 4-5 9-2 2-1-1-1-10 4-15 8-20 3-12 0-26-4-12-6-15-10-14-12-13-8-11-8-16-4-20-1-22-1-8-5-14-7-13-17-22-24-22-17-10-14-5-21 0-13 6-12 9-11 15 1-12 4-15 3-8zM448 542l2-1 6 1 1 2-9-1zM440 536l3 2 1 2 2-1 0 1-5 6-7 14 5-17-2 0-1-4-3-2 1-1zM718 536l0 4-4 7-7 6-10 2-6 0-1-1 14-1 9-8zM328 538l9-4 7-1 8 3 6 6 4 9 1 11-4 12-5 8-2 0-1-9-4-8-4-4-9-5-2-9zM623 528l7 10 2 8 0 6-1 8-4 6-7 8-8 4-13 0-4-2-2-2 7 2 2-3 6-1 3-5 5-13 2-1 2 1 3-3 3-19-4-2-3 2-1 3-3-3 6-4zM418 525l-1 3-2 2zM251 524l0 8-3 5 0-1zM626 520l-1 3-6 4-6 2 1-3 3 0zM324 518l7 2 5-1 1 1-4 2-6-1zM416 517l-1 8-4 4 4-12zM625 517l-5 5-10 7 8 11-1 4-4 0-5-3-9 0-7 3-4 6-2-1-7-12 4-4 3-8 6-2 8-6 1 2 1-4 13 3zM319 515l1 0 1-1 2 4-2 0zM604 511l-8 7-8 5-3 0 17-12zM394 548l5-1 11-5 9-7 3-2 1-2 1 1 2-5-3-3 2 0 0-2-1-1 2-8 4 0 3 5 5 0 0 1 2 1-1 2 3 2 0 2 4 0 7 2 3-1-2-3-7-4-3-3-15-5-5 1-4 11-2 1 3-11 0-4 1-2 10 1 19 7 16 12 7 9-2 2-2 1-12 1-9-2-1-2-3-2-11 0-6 2-22 12-5 1zM196 500l1 4-3 2 0-4 1-2zM382 494l3 6-2 2-1 0-2 2 0-1 0-3-2 2-2-5 3 0 1-2zM372 490l6 17 3 1 4-3 2 7 3 3-4 5-3 1-1-1-2 0-8-3 2-3-2-14zM455 483l5 5 6 11 8 9-1 1-10-12zM620 483l-6 4-6 3-22 1 31-9zM193 482l1 1 0 2-2-2zM548 485l1-6 11 2-4 3-7 1zM218 479l-3 4-4 1zM354 473l-1 5-1-2zM426 472l2 1-1 5 3-3 3 6 3 26 9 1 1-3-2-2-5 1-1-3 4-1 10-14 3 3 21 28 2 1 3 4 6 3 6 6 5 3 2 0 2 2-1 1 2 2-6 0-1-1-17 0-13-14-12-8-17-7-14-2-1-1 1-5 1 1 2-2 0-3-2-1 2-10zM634 472l-10 3 5-2zM318 472l3 0 2 1-3 14 1 10 2 8 4 7-1 2-4-1-2-4-4-9 1-3 2 4-2-9zM739 493l-1 1-11-7-7-3-1 1 5 6 2-1 2 4-3 2-18-11 1 3 7 8 1 3 0 2-17-11 1 3 8 9 1 4-2 0-1 2-1-3-2-1-2 0-1 8-3 6-9 10 10-8 6-11 3 2-1 7-2 5-6 7-9 5-8 3-9-2-8-6 13-2 8-5 6-8 1-9-2-4-4-4-18-5-24-2-15 0-28 20-21 10-1 2 3 2-2 6 2-1 1 1-4 3-3-2-13-15 20-9 39-21 13-5 7 0 4-3 3 1 1-2 3 0 0-1 6-1 2-1 13-3 7 0-2 1-3 0 1 2 2-1 2 1 20-1 9 2 5-1 5 1-12-4-15-1-7 1-4-1 5-1 17 0 10 2 13 6 8 9zM317 470l1 2-2 4-1 12-1-10 1-5zM339 469l4 11 0 25-5 12-2 1-4 1-4-2-1-3 1-1 4 1 3-3 1 1 1-2-2 1 0-5-2 5-2 1-3 0-2-4-3-10 1-5 0-15 3-5 6 9 2 7-1 2 1 3 0 9 1-1 1 1 0 6 2-1-1-12-4-15-4-8zM650 467l-7 2 2-1zM377 467l3 1 5 10 1 10 0 6-2 0-3-4-3 4-2 0 0-8-2-1-2 2-1-1 1-9 2-7zM338 465l-1 3-8 4-2-1 1-1zM662 465l-4 1-2 0zM334 465l-8 6-2-1 9-6zM67 462l4 4-3-1zM146 453l-4 18-4 2-17 4-18 2-18 0-9-3 1-8 5-2 4-3-2-5 1-2 2 3 2 0zM381 452l9 4 4 5 4 6 3 14-1 17-4 11-4 3-2-4-1-25-2-7-3-8-3-3-2-1-4 0-5 6-2 11-1 12 3 22-2 0-6-6 0 2-5-7-2-12-1-12 1-1 1 2 1-1 0-2 6-12 7-6 6-2 7 0 5 0 4 3-4-4-6-2 0 2-10-2-8 5-4 3 1-2 7-6 7-3zM162 450l-2 2-2 10-5 9-7 0 1-4 1-1 1 2 3-13-3-2zM72 449l5 0 4 3 2 7-4 5-5 0-6-3 1-2 2 1-1-3 2-5-3 0zM590 444l0 3-3 7-4 5-1-11zM212 443l-9 21-7 11-4 3-10 3-9 0-8-3-7-6-1 2-2-2 1-1 2 0 3-5 4-16 28-4 17-4zM177 438l-8 2-3 0 1-1zM232 437l1 3-3 12-10 18-10 10-7 4-5 0-1-1 13-23 7-15 1-4 2 0-1 1 0 5 2 1 5-8zM358 437l-10 17-8 3-14 10-3 0-1-1-1-3 1-6 4-6 4-5 2 0 0 5 1 2 5 0 3-3 0-2 5-5 9-6zM550 436l2 3 0 11-2 2zM128 435l-4 3-2 0zM135 429l-2 3-4 1zM52 425l9 7 9 13-1 2-2 0-3 6 0 7 0 3 8 5 1 2-3 5-6 5-9 5-11 3-12 0-7-3 6 0 17-9 4-4-2-1-7 1-11 0-8-2-8-4-3-4 7-7 2-9 3-4 5-3 8-1 2-3-10 0-6 4-2 4-2-3 3-3 15-7 1 2 5 0 4 3-1 2 4 10 2 0 2-2 0-4-4-15zM536 424l3 0 6 5zM351 424l-9 4-13 7 0 0 6-5 8-4 6-2zM418 423l6 1 5 3-2 0-9-3zM406 420l1-1 3 2-2 0zM306 404l-7 2-2 0 3-2zM552 404l2 0 6 2zM131 402l3 3-1 1-2-1zM541 403l1-1 7 0 2 1-9 1zM145 398l4 1 2 2zM421 418l-7 0-25-3-29 2-18 6-13 7-3 3 1 1-3 3 1-3-2 2-1 2 2 0-4 5-2 0 1 2-4 3 1 4-2 0-1 2 0 14-2 6 3 24 4 10-3-1-19 2-13 7-13 8-12 16-7 15-2 7-1 13 3 15-31 18-16 7-5 5-41 54-6 10-6 14-8 3-6 5-8 11-9 15-5 1-15 6-6 0-3-2 1-3 6-4 8-10 0-2 2 0-1-2 10-19 2-6 9-7 17-17 12-15 21-31 6-4 26-25 30-31 5-6-1-3 6-5 5-10 4-13-1-8-2-2 0-1 1 1-2-7-6-5 6 8 0 2-13-14-10-5-8-1-7-7 6-4 1 1 1-2 1 1 6-7 7-15 2-8-1 3 0-3 2-5 12 2 3 2 0 3 6-1 4 2 0 3 5 1 3 2 1 5 3 1 2 1 1 4 3 0 1 1 1 5 4 1 4 10 4 2-1 6-3 11 3 1 2-2 2-7 0-7-4-4-3-11-5-1 0-4-3-3-1-4-2 0-7-8-5-2-5-6-7-3-17-3-1-1 1-3 1 2 11 1 1-2-2-3 1-2 40-10 20-5-1 1 0 1 2-1-1-1 2 1 4 0 1-2 2 2 2-4 3 0 1-2 9-2 8-4 4 1 1-3 5 0 4-3 3 1 0-2 2 1 1-1 3-2 2 1 2-2 5-2 4 0 1-1 6 1 9 6 12 6 7 6 6 0zM331 396l-5 1 1-1zM390 394l2-1 1 3-2 0zM469 393l14 7 12 12 3 8 0 8-1 3-3 3-10 0-7 2-8 5-1 1 1 3-1 3-5-2 5 4-1 1-21-16-4-5-2 0-6-4-2-5 30-24 2 0-3 3 5-2 1-2-2 1-1-1zM106 393l10 8 8 10 3-3 2 0 3 2 0 2-2 1 6 9-23 17-19 13-7 2-5-7 4 1 13-10 20-13 4-3 7-4 0-2-2-1-6 3-40 29-3 0-1-1 8-4 22-17 19-12-2-1-3 2-46 31-2-2-8-15 32-22 10-8 0-2-1-1-33 22-11 7-1 0zM698 390l0 5-4 9-5 5-7 4-8 3-13 0-5-2 13 1 10-3 6-2 5-5 4-5 1-6 0-5 1 0zM289 392l4-5 2 5-5 0zM390 390l9-4 1 0-2 2 10-4 1 1 3-1 4 5 8 6 5 1 4-4 3 3 5 3 10 2-11 9 12-9 3-1-26 22-2-1 0 2-1 0-3-2 2-1 1-3zM617 380l-2 6-3 4 2-5zM411 381l23-9 4 4 9 7 11 3 11-1 1 2-2 4-2-2 1-2-9 7-12 1-11-4-3-3-2 0-1 4-2 1zM140 366l-6 5-4 2-2-1 1-2 6-1zM337 362l-3 3 0-1zM328 360l0 1-22 31-4 4 0-2 24-33zM325 359l-1 4-21 27-1 0-1-2 20-29 1-1zM404 365l-2 2-35 14-50 18 4 0-1 1-8 3-5 0 6-3-2 0-1-2 11-12 2-4 7-8 1-3 2-2 4 1-1-3 1-2 7 0 4 1 22-1 22-6 6-4 3 4-3 5zM648 355l-8 3 3-2zM713 377l4 11 1 7-2 9-3 8-5 7-6 5-8 5-8 2-12 0-9-2-8-6-5-7 9 3 12 1 8-3 10-6 7-11 0-2 4-3 2-3-2 0-2 3-1-1 3-4 0-7-12-13-8-3-8 0 12 3 7 6-11-6-6-1-10 0-16 5-11 5-13 9-5-2-2 3 1 2 4 1 9-4 17-12 7-2 11-2 8 0 10 2 10 6 2 4-1 2-8-7-6-2-14-1-11 3-10 5-14 12-6 10-11 22-9 22-3 0-7 13-12 13-7 6 0 1 2 1 4 0 23-4 14-5 2 1-3 2 4-1 29-9 27-5 26 0 10 2 11 5 9 7 8 9-1-2 1-1 4 7 5 12 0 7 1 2 0 18-6 18-6 10-9 9-9 5-13 3-12 0-6-3-5-3-4-6-4-10 1-4 3 6 4 4 8 0 6-2 9-5 7-10 2-5 0-8-2-3-1 9 0-10 1 0 1-1-3-1-7-20 6 4 3-1 1-1-1-3-2-4 1-1 12 6 1-1-1-7 12 7 4 0-3-8-9-13-8-6-10-4-13-3-15 0-14 2-39 10-12 4-1-3-6 0-28 7-7 2-2-1-2 2 0 3 2 1 18 0 4-1 1 1-18 10-25 12 1 3 7 10 0 2-7 4-21 3-7-1-18-6-4 0-18-9-15-14-8-9-15-23-6-6-3 4 0 7-2 4 3 0-1 8-4 6-1-1 1-3-2-2-2-15-5-13-5-5-4 0-2-4-4-4-3-1-9 0-11 3-8-3-9-2-6 2-7 3-3 4-5 12-2 0 0-2-1 2-2 7 0 16 2 8 4 10 7 7 13 5 5 0 5-1 7-4-4 4-6 3 6-2 11-9 0-3 3-4 2-11 0-10-1-10-2-8-7-11 10-3 7 0 4 4 2 4 2 14-1 16-5 22-3 9-5 7-10 9-9 3 0 2-2 0 0 1 1 3 6 4 11 0 4-1 16-9 5-2 2 1-9 11-12 28-3 2-3 1-5-1-3 1-2 11-5 10-3 3-6 0-5-5-3-9-1-15-11 6-2 0 9-12 2-7-2-2 0-6 2-2-4-12-5-7-5-4-6-2-3-2-8 0-11 5-3-2 1 4-5-4-6 0 6 4 5 8 4 11-1 18-2 3-2-12-2-2-1 0 0 9-2 10-2 1-1-3 0-10-2-4 0 14-5 18-1-1 0-19-4-10-4-5-5-2-8 0-1-2 6-7 6-4 10 2-2-1 1-1 6 6 3-1 0-3-3-4-5-3-5 0-1-2 0-2 5-3 4 2 1-1-3-2 1-1-4 1-4 3-1-2 1-2-4 3 0 6 4 3-10 2-6 4-8 11-3 9 0 8 2 9 5 5 5 0 6-5 4-9 0-7-3-6 2-1 6 6 3 8 0 9-2 9-3 5-6 5-7 4-12 0-7-4-7-6-5-10-3-12-1-12 3-5-1-2 1 0 8-19 11-12 12-8 10-5 2 1 0-2 4-2 12-1 5 7-2 2 4 0 2 3-1-3 1 0 5 3 7 0 8-8 0 2-5 7 1 0 5-7 2-5 0-21-2-22 2-1 8-1 1-4-3 2-2-1-7 1 0 1 3 1-3 1-5-4 4-3 7-2 5-5 6-11 2-6 0-2-4-1-8 3-15 13-2-3 1-4-3-1-12 15-1 6 1 3-3 0 2-12 4-7 9-10 9-5 24-9 11-2 15 0 26 5 14 7 13 11 17 16 16 10 8 1 21 9 26 14 16 0 6-3 2 0 8-6-11 5-9 1-13 0-7-4-1-5-52-18-7-5 1-1 2 0-11-9 20 11 33 12 17 8 1 1-2 3 1 3 2 2 4 1 1-2-3-3 0-1 5-5 6-12 0 2-1 5-8 11 7 0 4-5 0-12-4-11 3 1 2 3 3 0-3-1 5-2 5-7 1-10-6-11-4-4-6-3-9-1-4 1-8 4-1-1 2-3 1 0 5-5 4-2-7 2 4-3 5-2 12 1 6 4 6 7 0 3 2 2 3 6 0 10-2 12-5 7-4 3-4-4 2 7 0 7-1 4 1 3-4 2-8 1-1 2 13 0 15-5 4-4-2-3-10 0-3-2 8-9 3-7-7 11-3 3-1-1 7-9 4-10 1-10-1-12-5-10-7-7-6-3-11-2-7 2-1-1 5-3-1-1 2-1 6-2-6 4 9-3 6 0 13 4 6 3 2-1 7 11 1 1-1 1 1 3 2-2 0 10 4 3 12-2 3-4 0 4-3 2 2 1-1 1-11 2-2 2-2 18 2 3 2 0 2 3 0-2-1-1 6-6-1 3 2-3-1-1 4-6 0-3 5-19 4-8 1-6 14-29 3-8 6-10-1-1-6 8-1-3 5-6 5 1-2 2-3 12 0 3 2 1 19-12 13-5 16-2-15 0-8 2-11 5-11 8-1-3 2-6 10-9 19-6 2-2 4-2 14 0 10 2 6 3 2 2 11 8zM662 351l-13 3 6-2zM678 351l5 0 2 1-6 0zM441 350l-10 6-1-1 10-5zM309 349l10 7-5 6 0 2 2-1-17 23-7-1-3 2-2 0 0-5 3 0 0-1-4-5 12-13 9-14zM330 348l6 2-2 1zM451 345l-8 5-1-1 7-4zM245 341l-6 9-9 8-8 3-19 0-11 4-4 0-6 3 12-11 8-3 25-5zM460 340l-4 3-5 1 7-4zM277 337l7 1 1 1-4 1zM466 337l-2 2-4 1 4-3zM603 333l5 3 2-1 3 3-4 14-7-9-2-7zM343 331l5 2-3 0zM651 323l2 3 0 6-4 6-3 1 1-4-3-3-5 0-7 3-6 7-3 7-1 7 1 11-4 4-2 0-3-7 0-9 6-13 3-6 6-7 9-6 4 0 7 2zM637 321l-12 9 4-5 6-4zM538 316l1 2-2 2 0 5-1-6zM553 314l1 5-2 2 0-7zM324 311l5 0 10 6 2 4 2 0-1 1-2 0 0 3 2 5-1 0-3-3 1-3-1-2-3 1 2 5 3 4 6 2 5 1 1 2-3 4-9-1-10-9-2 0 0 4 4 4 8 5 5 1 1 1-2 3-6 0-10-5-4-4-2 1 1 3 3 3 11 7-2 3-3 0 2 2-1 1-4-1 0-1 1-1-7-4-3 0-8-6-5-6 1-1-2-2 2-10 5-8 6-6zM533 316l-3 3-40 22-56 27-70 29-55 19-43 12-4 0-2 1 2 0-2 1-3 1 1-2-2 0-2 1-5 1-1 1 1 1-1 1-5 1-22 3-3 2-7 1 0-2-6 3-3-2-4 2 3 0-1 1-5 1 0-2-2 0-3 3-5-1-5 2-1 1-4 0-1 1-2 0 0-1-4 0-2 1-4 0-3 2-11 2-7-1-30 4-7 0 6-2 15-1 33-7 5 0 44-10 9 0 16-5 2-2 7-2 10-2 16-5 17-3 14-6 25-7 28-10 6-1 23-10 4-2 8-2 7-4 15-6 4-3 4 0 60-31 23-15 4-1 3-3 6-3 6-1zM333 308l2 0 4 3zM515 304l-5 5-18 13-26 14 33-21 15-12zM569 303l1 6-2 1zM535 299l4 2 1 4-1 7-3 3-2-5 1-7-3 5 0-4zM543 290l-3 7 0 4-3-3zM378 280l4 3-4 6-30 39-3 2-4-3 0-2 32-40zM567 274l4 2 7 15 0 19-4 10-3 3-3 1-1 3-1 2-1-3 1-4 1-8 1-2 0 5 1-1 3-11 0-7-2 0 0-3 2-1-3-3-3 4-1 19-4 16-2 3-3 0-1-4 1-3 1-9-1 0 0-13 0 0 1 9 1-17-2-2-2 4-2 12-5 13-6 5-2-1 0-2 3-8 2-10-2-8 9-14 4-3 1-2 6-5zM528 260l4 1 4 4 3 0 5 8-2 1-7-9zM510 251l12 3 7 4zM406 248l4 4 1 6-2 2-3 1-1 1 3 0 0 1-16 9-4-4 4-6 1 1 6-5-2-3 0-3 1-2 4 0-6-1 2-2zM546 282l-5 9-9 9-1-1-2 3-1 3 2 4-16-9-23 19-30 18-49 25 2 0 8-3-6 4-12 5-3 0 11-6-8-7 0-5 1-4 0-4-6 0-1-6 1-13 5-14 12-17 4-21 3-11 11-21 14 7 11 3 11 0 14-4 11 7 24 6 8 4 11 9 5 9-1 3-9 13 4-3 7-11zM490 243l1-1 6 1 15-6 9-1 12 1 3 1 2 3-2 3 1 2 18 8 7 6 4 8-3 3-6 2-8 6-7-12-14-12-16-6-19-4zM282 234l-14 11 6-7 6-5zM427 229l-2 2-3 0 2-3zM293 208l-2 6 0 10-1 1-1-1 0-10zM627 207l-1 4-3 1-2 0 3-5zM303 201l-3 3-2 0 4-3zM552 196l-4 2-3-1zM501 196l17 2 22 0 0 1-9 1-22-1zM471 188l-5 4-13 9-22 22-3 0-11 11 1 2 2 0 7-3 1 2-8 17 1 3-7 13-4 22-4 6-10 1-7 2 2 3 12-1-6 8-11 1-4 2 2 2 12 0-4 6-7 2-3 2 1 2 9 0-1 4 0 10 2 5 2-2-1-11 2-3 0 12 3 1 2 3-10 7-9 4-14 2-28 0 2-3 0-3 7-1 2-3 0-4 5-4 0-4-4-7 32-41 3-3 4 0 3-3 0-6 14-8 4-4 2-6 0-6-3-4-5-4-8 0-5 3-1 3-1 7-5 9-2 2-2 0 0 2 4 1 4 6-1 3-2 2-4-2-6-7 3-5-3 1-1 3-1 6-20 25-11 17-1 0 2-4-1-2-7-7-3-2-10 0-9 5-3 3 1 3-1 2-2-2 0 3-5 8-4 11-2-4 5-8 1-8-6 6-2 4-1 7-6 2-1-8 4-10 5-3 4 1 3-1 2-2 3 0-3-3-7 0-2 1-2 4-1 0 4-6 6-3-1-5-8-7 1-8 9 5 2-1 0-1-10-7 2-13 0-12-1-1-2 2 0 5-2 4-4-3-4 1 3 3 6 3-2 8-11-6-2 2 1 2 10 5-2 5-5 2 3 2-2 4 6 1 7 6-7 7-2 5-1 1-1-1-2 1-3 10 1 10-6-1-10-4-10 0-7-5 1-1 2 1 2-1 9 4-12-7-4-4-1-4 1-6 11-24-1-7 4-17 8-13 7-6 4-3 1 0 1 3 5-1 3-4 3-21 4-6 7-3 7 11-5-9-1-7 3 3 1 7 5 10 12 13 2 2 5 0 3-2 6-6 7-9 7-7 2 5-1 3 2 1 3 14 4 7 5 0 4-2 11-6-9 7-1 2 6-2 4-5 2 1 4-7 3-1 1-3 8-5 10-11 3 0 0-2 3-2 0-1 2 0 6-5 4-1 1-2 2 0 10-7 11-5 9 0zM352 183l7 9 0 16-1 2-1 2-3-1-6 6-10 13 4-2-4 4-3 1-4-1-7-6-11-18-2-8 5-4 18-5zM620 183l-1 2-48 15-46 11 5 1 1 2-13-1-15 1 2-2-6 2 0 2 2 1-1 1 4-2 23 0 41 7 23-1 1 0-9 0 0-1 24-5 3 1-2 1-12 2-2 1 7 0 10-3 1-1-2 0 4-3 1 1 0 2 2 2-1 1-30 8-13 1-4 1-29-1 1 3-4-2-17-1-6 1-30 11-1 3-12 2-11 0-12-4-12-6-3-5-4-1 6-6 1 0 0 1-2 3 29-25 14-8 5 0 10 3 16 3 28 0 24-5-5 0 1-1 6-1 0 2 4 0 1-1-2-1 1-1 5 0 0 1 7-1 2-3 5 0 1 1 4-3 2 1 2-1 2 0 1-1 4 0 16-5zM451 183l1-1 9 0zM629 173l3 2 2 3 5-1 2 4-1 7-7 4-5-2-2-3-1-3 4-4-3-2 0-2zM394 158l0 3-3 7zM395 149l0 7-1 1zM349 146l0 4-3 2 0 1 1 1 2-1 0 1-4 4 1 2-2 4-2-2 2-5-1-4-2-2 2-1 3 0zM338 142l1 0 1 1 4 0 2 3 0 2-5 0zM337 124l-2 7-3 3 1-4zM328 113l0-1 4 3 2 3-1 1zM383 105l7 16 1 8zM335 106l16-4 9 0 7 2 6 5 7 13 3 11 3 15 0 11 2-3 0-6 0-17-2-9-7-12 0-4-3-3-2-3 2 0 3 3 8 16 4 15-2 21-2 7-9 6-11 4-7 0-1-1 3-8 11-11 1-10-2-2-2 0 0 10-9 10-4 11-7 3-1-1-1-8 4-12-1-11-4-6-1 1-10 0-3 1-1-1 0-2 3-2 4-8 0-9-9-7zM326 108l5-5 8-4 12-3 5-1-6 0-7 1-7 3-8 6 0-4 7-13 3-2-1-2 2 1 0 1 4 0 13 3 18 0 6 12 0 2-3-3-11-4-3 0 5 2-4 0-1 2-3-3-8 0-11 3-8 5zM332 81l1 2-4 1-3 5 0-2 1-4 3-2zM295 27l3 1-2 4 0 3-5-3 1-3zM298 16l7-1 22 9 15 1 8 8 7 9 9 18 10 10 8 10 7 17 2 2 0 3 7 9 4 7 4 14-1 16-5 12 1 1 2-1-1 2 2 2-4 2-9 11-5 3-4-1-1 3 3 1 6-1 3-2 5-6 4-8 2 3 16 9 13 5 7-1-32 25-24 24-12 8-3 0-2-2-5-16-1-28-7-14 1-1 11 0 15-5 4-4 1 3-3 4 4 1 11-11-1-3-9 10-4 2 9-10-1-3 3-13-2-2 0-13-3-15-9-19-4-13-21 1-3-2 18 0-18-1-1 1-4 0-2 0 0-2-11-4 3-10 0-10-2-8-4-8-12-13-14-8-6-1 1 2 4 1-10 1-1-2-6 4 0-3 3-5zM301 13l-3 3-3-1 0-1 3-2z';
  const WAPEN_OM = 'M145 5L143 9L143 19L147 22L153 21L153 18L152 18L152 15L156 15L159 18L162 19L162 22L164 22L166 26L167 33L165 38L162 44L161 53L163 58L163 60L162 61L164 61L165 65L163 68L164 71L167 72L167 75L166 75L167 76L167 78L166 79L170 80L170 83L171 88L172 88L172 90L160 94L154 94L153 98L149 99L149 100L146 103L144 103L144 114L135 117L128 130L126 142L124 146L122 147L122 150L120 154L120 158L125 164L125 167L112 172L103 173L98 173L98 175L96 175L93 178L92 178L92 179L89 179L88 178L79 178L79 175L80 175L79 173L73 173L73 176L71 176L71 177L69 177L69 180L66 184L58 186L58 188L57 189L55 189L54 194L52 194L50 196L47 197L46 200L43 202L40 201L38 205L35 206L35 207L32 209L24 209L23 214L14 214L14 216L8 218L8 226L7 228L5 228L4 231L5 234L11 239L11 242L9 242L15 246L30 245L30 243L33 244L33 242L35 242L36 241L43 242L54 242L66 240L67 242L67 240L68 239L72 239L72 240L72 238L77 238L79 240L79 242L86 243L96 242L95 254L96 256L98 256L100 253L99 245L104 244L106 249L114 249L116 250L116 254L119 253L122 256L124 263L123 266L122 266L122 268L120 269L120 273L117 274L117 277L114 278L113 282L110 282L109 286L107 286L107 288L105 290L101 292L100 295L98 297L96 297L96 299L92 303L89 303L89 305L82 311L79 316L77 316L77 319L75 320L75 323L72 324L72 327L70 327L69 331L66 331L67 331L67 333L61 339L58 340L58 342L53 346L50 355L47 356L47 358L46 360L44 360L43 363L41 363L40 367L38 367L40 368L40 370L39 371L46 371L47 373L47 371L51 371L52 370L58 370L60 369L61 365L62 364L63 362L64 360L66 360L66 357L67 356L69 355L70 353L74 352L75 350L76 350L76 347L80 341L82 341L82 338L83 338L83 335L89 328L91 328L91 325L93 322L95 322L95 319L98 318L100 315L103 314L102 310L108 307L114 307L114 304L117 302L122 302L123 299L127 299L128 302L129 302L132 304L132 310L129 313L126 313L126 314L122 316L122 318L120 318L119 320L117 320L116 323L113 324L113 327L110 327L110 330L106 332L106 334L104 337L102 337L101 340L97 340L96 344L94 344L94 346L92 346L90 350L85 352L84 354L82 354L76 364L74 364L75 367L74 369L71 370L71 372L69 374L66 374L65 379L68 381L76 381L77 383L80 383L81 380L84 380L84 376L88 369L91 368L92 367L95 367L95 364L97 363L98 361L101 359L102 357L104 356L104 355L106 355L108 352L111 352L110 364L112 364L115 368L116 373L119 376L119 379L121 380L122 386L123 386L129 411L129 422L122 433L118 433L115 432L115 430L113 430L113 427L114 427L113 426L113 424L115 424L114 421L114 422L111 423L110 425L106 425L106 418L106 416L100 428L101 441L97 441L96 440L96 442L94 442L94 452L86 452L79 449L74 447L74 445L72 445L70 442L71 439L69 439L70 435L72 435L72 436L79 438L79 436L81 436L83 431L83 427L81 423L75 422L75 420L74 422L69 425L65 425L66 429L64 432L59 431L59 428L61 428L55 427L55 424L57 424L64 419L64 413L63 410L58 410L50 413L46 424L38 424L38 423L38 424L35 426L34 428L36 430L41 430L44 431L45 433L49 436L49 438L51 438L57 441L57 448L60 457L63 459L63 462L66 463L67 465L78 469L93 471L93 472L94 473L94 488L97 498L100 499L100 497L104 496L106 499L105 502L109 503L109 506L119 507L128 505L133 495L132 486L129 482L128 483L128 488L126 490L126 491L124 493L119 493L118 486L121 482L123 482L123 480L133 470L135 469L137 464L140 463L143 465L143 468L147 471L151 481L150 491L149 495L147 496L147 500L144 501L146 501L145 507L146 516L147 519L152 523L157 524L157 526L164 525L171 521L173 518L176 518L177 505L171 502L171 508L170 509L166 509L163 505L163 499L166 478L170 478L172 480L173 488L176 493L181 495L181 498L185 500L189 500L192 505L197 505L197 507L206 508L206 510L215 511L216 515L217 514L223 514L223 515L230 516L231 517L230 524L228 525L227 528L224 528L224 532L222 539L224 540L227 538L230 538L228 547L229 556L229 555L230 554L234 554L236 567L238 569L241 561L242 552L246 552L247 549L245 537L248 536L251 538L253 538L252 537L247 526L244 525L244 520L242 520L242 515L254 513L259 510L262 510L262 509L266 508L269 505L276 505L278 500L283 499L286 495L288 495L288 493L293 491L295 488L295 485L299 484L302 481L302 477L310 474L309 468L315 464L315 457L318 454L320 447L321 447L322 443L326 443L331 447L337 449L351 448L351 446L353 446L354 445L358 445L364 447L366 454L367 454L368 456L371 458L372 460L372 459L386 460L386 459L392 454L395 446L395 443L394 442L384 448L377 448L376 447L376 445L379 443L382 439L384 439L383 436L386 431L386 425L383 419L383 416L382 417L372 415L366 416L363 406L359 402L355 400L354 397L353 399L345 400L344 403L347 404L348 406L349 406L351 410L352 416L351 420L349 420L349 423L345 425L337 425L337 414L334 404L336 403L336 401L338 399L339 394L340 394L341 374L339 374L334 366L334 363L331 363L326 359L326 358L324 358L324 356L317 354L316 351L312 350L311 348L311 346L309 345L309 340L312 340L313 342L318 343L318 345L318 344L330 345L337 343L338 340L341 340L340 337L344 330L344 323L340 316L341 313L338 313L330 304L330 301L326 301L323 299L323 305L315 305L315 308L319 311L320 315L317 317L314 317L308 314L298 306L298 302L294 301L294 298L292 298L292 296L289 296L289 292L287 292L287 290L284 289L283 286L281 286L280 282L280 284L277 284L272 279L272 278L268 277L264 273L262 273L262 270L274 270L282 268L286 268L287 272L289 272L291 275L290 278L294 279L294 277L297 276L298 273L302 274L303 276L303 281L301 281L300 284L293 286L293 290L303 291L310 290L313 287L315 287L315 284L318 277L318 271L315 265L316 255L313 256L310 256L310 255L309 257L307 257L307 254L311 252L311 250L314 249L315 248L327 248L338 249L340 253L344 254L344 257L342 259L339 258L339 261L338 262L330 263L329 268L334 268L338 270L338 277L342 287L345 287L346 288L346 290L347 289L353 289L353 292L354 289L364 287L369 284L371 284L372 281L374 280L377 273L378 273L380 261L379 253L374 242L375 239L372 239L370 235L354 230L344 229L333 230L312 236L309 235L309 237L303 239L297 239L297 237L301 233L303 233L303 230L304 230L304 227L306 226L306 223L309 217L310 216L312 210L314 209L314 207L315 207L316 201L326 192L332 190L338 190L338 191L339 190L341 190L344 192L344 194L343 195L344 200L342 202L338 203L337 205L329 205L324 202L322 203L322 207L326 214L331 216L331 217L340 218L348 216L351 214L356 214L355 211L357 210L358 207L360 206L360 193L358 186L352 180L344 175L343 173L343 174L327 174L317 178L314 178L314 173L316 172L316 170L319 167L321 167L321 170L323 172L326 172L328 165L328 159L329 159L323 158L317 159L314 158L312 162L310 162L309 166L304 166L302 161L300 162L299 170L301 176L304 178L306 187L304 195L303 197L301 197L302 197L302 200L295 217L290 217L288 209L288 206L285 205L283 202L275 200L265 200L257 209L255 209L255 213L252 213L249 204L244 199L244 197L240 197L238 196L237 191L235 189L235 191L229 191L227 190L227 188L225 189L222 187L223 183L228 182L231 179L238 175L242 175L242 176L242 174L250 170L253 170L254 167L257 167L257 166L260 164L263 164L264 161L267 162L266 165L269 166L274 165L275 167L278 168L282 168L285 164L288 164L292 152L291 138L292 137L290 136L289 135L286 134L283 125L280 125L273 121L273 117L288 116L288 117L288 116L304 112L308 112L308 115L318 115L320 109L321 109L320 109L320 106L316 100L316 102L309 103L307 106L294 109L273 108L271 107L271 104L302 95L306 95L308 94L310 94L310 96L313 96L313 98L314 97L317 97L321 94L321 86L314 84L310 85L310 87L308 88L308 90L305 91L301 90L301 91L274 97L259 98L249 96L248 94L244 94L240 94L237 90L221 89L215 87L214 85L211 86L208 83L208 82L204 81L206 73L206 64L203 53L202 53L200 50L197 38L195 38L186 29L185 24L182 23L182 20L180 20L179 17L176 15L176 13L162 10L154 6L154 4z';
  function skWapen(x) { /* midden bovenaan = (0,0), 600 hoog */
    const p = new Path2D(WAPEN), om = new Path2D(WAPEN_OM); x.save(); x.translate(-200, 0); x.fillStyle = 'rgba(150,152,168,.16)'; x.fill(om); x.scale(0.5, 0.5); x.lineJoin = 'round'; x.strokeStyle = '#8b8d97'; x.lineWidth = 5; x.stroke(p); x.fillStyle = '#4a4d59'; x.fill(p, 'evenodd'); x.setLineDash([4, 4]); x.strokeStyle = 'rgba(245,246,250,.6)'; x.lineWidth = 1.4; x.stroke(p); x.restore();
    x.fillStyle = '#5a5d69'; x.font = '700 42px Ultra, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const boog = (T, h0, h1) => [...T].forEach((c, i) => { const h = lerp(h0, h1, i / (T.length - 1)); x.save(); x.translate(8 + Math.cos(h) * 238, 392 + Math.sin(h) * 238); x.rotate(h - Math.PI / 2); x.scale(0.62, 1); x.fillText(c, 0, 0); x.restore(); });
    boog('BAEKER JEUG', 2.72, 1.75); boog('POTTENTAOTE', 1.39, 0.42);
  }
  /* de steek zelf (zonder veren), eenmalig op een eigen doek; kant 1 = met het wapen op de voorpunt */
  function skDoek(kant) {
    if (SK.c[kant]) return SK.c[kant];
    const Q = 1, c = document.createElement('canvas'); c.width = 1460 * Q; c.height = 1040 * Q; const x = c.getContext('2d'); x.scale(Q, Q); x.translate(-220, -130); x.lineJoin = 'round'; SK.st = []; SK.rec = [];
    const VEL = (a, b, c2, d) => { const g = x.createLinearGradient(a, b, c2, d); g.addColorStop(0, '#23222f'); g.addColorStop(0.5, '#100f18'); g.addColorStop(1, '#1d1c29'); g.zw = 1; return g; };
    const SAT = (a, b, c2, d) => { const g = x.createLinearGradient(a, b, c2, d); [[0, '#d9d6de'], [0.2, '#fbfafc'], [0.38, '#dcd9e2'], [0.55, '#ffffff'], [0.75, '#cfccd8'], [1, '#f3f1f5']].forEach(([o, k]) => g.addColorStop(o, k)); return g; };
    const vlak = (P, f, zw) => { SK.rec.push([zw || f.zw ? 'zwart' : 'wit', P]); x.beginPath(); P.forEach((p, i) => p.length > 2 ? x.bezierCurveTo(...p) : i ? x.lineTo(...p) : x.moveTo(...p)); x.closePath(); x.fillStyle = f; x.fill(); };
    /* kwast aan de achterkant */
    for (let i = 0; i < 26; i++) { const j2 = (i * 11) % 26, a = 246 + j2 * 3.9, sw = Math.sin(i * 1.7) * 6; skDraadje(x, 285 + (j2 - 13) * 1.3, 706, a - 8 + sw, 846 + Math.cos(i * 2.3) * 18); } x.fillStyle = '#b9bcc4'; x.beginPath(); x.ellipse(283, 700, 24, 17, 0, 0, 7); x.fill(); x.strokeStyle = '#666972'; x.lineWidth = 3; for (let k = -1; k < 2; k++) { x.beginPath(); x.moveTo(262, 700 + k * 9); x.lineTo(304, 700 + k * 9); x.stroke(); }
    /* achterflap (satijn, grote boog) */
    vlak([[292, 585], [268, 420, 420, 262, 600, 205], [760, 155, 960, 178, 1080, 240], [1180, 288, 1260, 345, 1335, 415], [1290, 850], [560, 860], [445, 640], [430, 590, 360, 570, 292, 585]], SAT(300, 200, 1250, 640));
    x.save(); x.beginPath(); x.rect(280, 170, 1060, 500); x.clip(); x.filter = 'blur(9px)'; for (let i = 0; i < 13; i++) { const a = 380 + i * 74; x.strokeStyle = i % 2 ? 'rgba(255,255,255,.75)' : 'rgba(110,100,140,.2)'; x.lineWidth = 16 + rnd(i) * 16; x.beginPath(); x.moveTo(a, 235 + Math.abs(i - 6) * 14); x.quadraticCurveTo(a + 26 - rnd(i + 3) * 50, 360, a - 20 + rnd(i + 5) * 40, 480); x.stroke(); } x.restore();
    /* borduursel achterflap */
    skRank(x, [[404, 462], [385, 425], [420, 395], [500, 425]]); skKrul(x, 412, 458, 24, 1, -0.6); skLoof(x, 360, 500, 74, -1.25); skRank(x, [[505, 420], [545, 345], [610, 285], [690, 290], [765, 400]]); skKrul(x, 535, 292, 34, 1, 0.9); skKrul(x, 632, 332, 42, -1, -1.6); skLoof(x, 738, 302, 66, -0.75);
    skRank(x, [[770, 415], [820, 350], [905, 305], [975, 350], [1030, 455]]); skLoof(x, 905, 298, 76, -2.35); skLoof(x, 968, 335, 100, -0.05); skKrul(x, 920, 378, 34, -1, 2.6); skLoof(x, 645, 465, 74, -1.75); skRank(x, [[770, 420], [700, 470], [640, 480], [585, 520]]); skKrul(x, 565, 522, 28, 1, -0.4); skKrul(x, 1185, 470, 34, 1, 2.8);
    skBloem(x, 505, 425, 104, -1.6); skBloem(x, 772, 418, 118, -1.35); skBloem(x, 1036, 468, 116, -0.75);
    /* zwart hoekje achter */
    vlak([[276, 645], [330, 680, 480, 720, 520, 860], [375, 905], [358, 800, 320, 720, 276, 645]], VEL(290, 650, 500, 880)); skRank(x, [[312, 690], [345, 705], [372, 765], [402, 830]]); skKrul(x, 345, 722, 18, 1, 0); skBloem(x, 404, 830, 76, -1.7);
    /* panelen om en om wit en zwart */
    vlak([[452, 660], [480, 610, 540, 600, 556, 650], [626, 850], [530, 868]], SAT(460, 620, 620, 860)); skRank(x, [[540, 725], [560, 780], [578, 850]]); skBloem(x, 540, 716, 74, -1.5);
    vlak([[556, 645], [590, 560, 680, 520, 742, 562], [806, 835], [628, 858]], VEL(560, 560, 780, 840)); skRank(x, [[684, 690], [705, 760], [745, 830]]); skBloem(x, 684, 688, 96, -1.6);
    vlak([[744, 558], [800, 495, 920, 480, 1004, 548], [1010, 806], [806, 830]], SAT(750, 510, 1000, 820)); skRank(x, [[866, 655], [876, 730], [914, 810]]); skBloem(x, 866, 655, 104, -1.5);
    vlak([[1004, 550], [1040, 460, 1170, 450, 1246, 512], [1188, 800], [1012, 806]], VEL(1010, 480, 1220, 800)); skRank(x, [[1096, 620], [1104, 700], [1128, 795]]); skBloem(x, 1096, 618, 106, -1.45);
    /* voorpunt */
    vlak([[1330, 415], [1420, 380, 1520, 330, 1625, 282], [1600, 390, 1555, 470, 1538, 560], [1516, 680, 1510, 740, 1506, 825], [1180, 795], [1215, 640, 1240, 520, 1330, 415]], SAT(1210, 400, 1560, 800));
    if (kant) { x.save(); x.translate(1376, 420); x.scale(-0.53, 0.53); x.rotate(0.06); skWapen(x); x.restore(); }
    else { skRank(x, [[1412, 540], [1450, 600], [1440, 650], [1390, 690], [1345, 735], [1318, 790]]); skKrul(x, 1318, 655, 32, 1, -0.4); skRank(x, [[1340, 635], [1362, 660], [1362, 712]]); skKrul(x, 1450, 692, 34, 1, -2.4); skLoof(x, 1322, 618, 54, -1.6); skRank(x, [[1470, 480], [1480, 425], [1500, 392], [1545, 385]]); skKrul(x, 1522, 416, 32, 1, -2.2); skLoof(x, 1545, 388, 62, -1.05); skBloem(x, 1414, 540, 100, -1.75); }
    /* biezen */
    skBies(x, [[290, 584], [280, 500], [350, 380], [470, 272], [600, 206], [740, 173], [900, 178], [1040, 220], [1160, 280], [1260, 350], [1335, 414]], 48);
    skBies(x, [[1335, 414], [1430, 376], [1530, 326], [1622, 284]], 44); skBies(x, [[1335, 414], [1280, 490], [1244, 580], [1214, 690], [1190, 792]], 44);
    skBies(x, [[278, 640], [350, 672], [440, 724], [500, 790], [524, 852]], 38); skBies(x, [[290, 588], [360, 574], [430, 596], [440, 650]], 34);
    skBies(x, [[440, 652], [478, 616], [520, 600], [554, 636]], 34); skBies(x, [[552, 638], [598, 572], [660, 536], [744, 556]], 36); skBies(x, [[744, 556], [800, 516], [870, 496], [940, 506], [1002, 548]], 36); skBies(x, [[1002, 546], [1040, 490], [1108, 464], [1180, 472], [1248, 510]], 36);
    /* fluwelen band met rank */
    vlak([[352, 925], [520, 880, 690, 842, 860, 822], [1100, 792, 1340, 800, 1546, 842], [1536, 950, 1490, 1030, 1412, 1112], [1100, 1118, 640, 1106, 372, 1018]], VEL(400, 850, 1450, 1110));
    skRank(x, [[362, 978], [470, 984], [560, 958], [640, 976], [700, 990], [740, 965], [812, 952]]); skLoof(x, 520, 968, 54, -0.85); skLoof(x, 600, 966, 48, -0.8); skKrul(x, 692, 926, 32, 1, 2.0); skRank(x, [[812, 952], [880, 948], [930, 918], [985, 925], [1030, 975], [1090, 985], [1150, 950], [1240, 950], [1320, 958]]); skKrul(x, 954, 962, 32, -1, -1.4); skLoof(x, 982, 926, 70, -0.75); skKrul(x, 1096, 912, 36, 1, 1.4); skLoof(x, 1158, 946, 72, -1.15); skRank(x, [[1320, 958], [1375, 915], [1430, 885], [1490, 895], [1512, 858]]); skKrul(x, 1460, 938, 34, 1, -1.8); skBloem(x, 814, 952, 102, -2.1, 5); skBloem(x, 1322, 958, 116, -2.15, 5);
    skBies(x, [[350, 925], [520, 882], [690, 850], [860, 828], [1040, 808], [1200, 806], [1380, 816], [1546, 842]], 42);
    skBies(x, [[366, 1004], [480, 1040], [620, 1066], [800, 1080], [1000, 1084], [1200, 1092], [1434, 1084]], 26); skBies(x, [[380, 1026], [480, 1060], [620, 1086], [800, 1100], [1000, 1106], [1200, 1114], [1420, 1106]], 26);
    for (const [a, b, r] of [[322, 618, 21], [508, 602, 26], [658, 532, 26], [862, 512, 27], [1110, 472, 26], [1560, 298, 31], [1528, 786, 25]]) skBel(x, a, b, r);
    c.st = SK.st; c.rec = SK.rec; SK.st = SK.rec = null; return (SK.c[kant] = c);
  }
  function skDraadje(x, a, b, c, d) { x.lineCap = 'round'; for (const [col, w] of [['#5d6069', 8], ['#c6c9d0', 5.5], ['#fff', 1.8]]) { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(c, (b + d) / 2, c, d); x.stroke(); } }
  /* lange staartveer van een fazant: bruine kant, wit-zwart gebandeerde kant en rafels */
  function skVeer(x, L, B, seed) {
    const mid = (q) => Math.sin(q * 1.5) * L * 0.1 * (seed % 2 ? 1 : 0.7), br = (q) => B * Math.pow(Math.sin(Math.PI * Math.min(1, q * 0.8 + 0.2)), 0.7) * (1 - q * 0.45);
    for (const d of [-1, 1]) { x.save(); x.beginPath(); x.moveTo(mid(0), 0); for (let i = 0; i <= 44; i++) { const q = i / 44; x.lineTo(mid(q) + d * br(q) * (d < 0 ? 1.1 : 0.85) * (i % 6 === 5 && d < 0 ? 0.8 : 1), -L * q); } for (let i = 44; i >= 0; i--) x.lineTo(mid(i / 44), -L * i / 44); x.closePath(); x.clip();
      x.fillStyle = d < 0 ? '#a4713d' : '#e9e4da'; x.fillRect(-L, -L * 1.05, 2 * L, L * 1.1); if (d < 0) { const g = x.createLinearGradient(-B, 0, 0, 0); g.addColorStop(0, 'rgba(70,36,12,.55)'); g.addColorStop(0.5, 'rgba(210,150,85,.5)'); g.addColorStop(1, 'rgba(90,52,22,.35)'); x.fillStyle = g; x.fillRect(-L, -L * 1.05, 2 * L, L * 1.1); }
      const N = 26; for (let i = 0; i < N; i++) { const q = (i + 0.5) / N, y = -L * q, m = mid(q); x.fillStyle = '#1b1410'; x.beginPath(); if (d > 0) { x.moveTo(m, y - L * 0.008); x.quadraticCurveTo(m + B * 0.5, y - L * 0.03, m + B * 1.3, y - L * 0.012); x.lineTo(m + B * 1.3, y + L * 0.01); x.quadraticCurveTo(m + B * 0.5, y - L * 0.004, m, y + L * 0.013); } else { x.moveTo(m, y); x.lineTo(m - B * 0.42, y - L * 0.014); x.lineTo(m - B * 0.36, y + L * 0.006); x.lineTo(m, y + L * 0.012); } x.fill(); }
      x.restore(); }
    x.strokeStyle = '#3b2716'; x.lineWidth = B * 0.16; x.lineCap = 'round'; x.beginPath(); for (let i = 0; i <= 30; i++) { const q = i / 30; x[i ? 'lineTo' : 'moveTo'](mid(q), -L * q); } x.stroke(); x.strokeStyle = 'rgba(255,240,210,.6)'; x.lineWidth = B * 0.05; x.stroke();
  }
  /* W = breedte, midden onderaan = (0,0); o: veren (Jeugprins wel, adjudant niet), wapen (voorpunt met wapen), glans */
  function steekEcht(x, W, sec, o = {}) {
    const k = W / 1400; x.save(); x.scale(k, k); x.translate(-SK.VX, -SK.VY);
    if (o.veren) for (const [a, b, h, L, B, sd] of [[735, 330, -0.2, 1010, 40, 1], [765, 330, -0.09, 1120, 44, 2], [790, 330, 0.03, 930, 38, 3]]) { x.save(); x.translate(a, b); x.rotate(h + Math.sin(sec * 1.5 + sd) * 0.022); skVeer(x, L * (o.vl || 1), B, sd); x.restore(); }
    const c = skDoek(o.wapen ? 1 : 0); x.imageSmoothingQuality = 'high'; x.drawImage(c, 220, 130, 1460, 1040);
    if (o.glans !== 0) c.st.forEach(([a, b], i) => { const g = Math.pow(Math.max(0, Math.sin(sec * 1.9 + i * 2.39)), 22); if (g > 0.05) sparkle(x, a, b, 44 * g, '#ffffff', g); });
    x.restore();
  }
  /* steek bij het uitroepen: Jeugprins met veren, adjudant zonder veren (andere kant, met het wapen) */
  function steekUitroep(x, W, sec, st) { const adj = !isPot(st); if (adj) x.scale(-1, 1); steekEcht(x, adj ? W : W * 0.83, sec, { veren: !adj, wapen: adj, vl: 0.6 }); }
  /* ===== Merci: droneshow boven Baek voor de oud-Jeugprins en oud-Adjudant ===== */
  const DRK = ['246,248,255', '255,203,70', '255,44,52', '236,150,66', '92,112,235', '120,235,150'];
  const drSpr = {}; function drSprite(k) { if (drSpr[k]) return drSpr[k]; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(0.13, '#fff'); r.addColorStop(0.2, `rgba(${DRK[k]},1)`); r.addColorStop(0.3, `rgba(${DRK[k]},.42)`); r.addColorStop(1, `rgba(${DRK[k]},0)`); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return (drSpr[k] = c); }
  const DRF = {};
  function drFormaties() { /* punten in 1920x1080: [x, y, kleur, grootte] */
    if (DRF.v) return DRF.v;
    const g = document.createElement('canvas').getContext('2d');
    const hoed = (veren, wapen, cx, by, W, sp) => {
      const k = W / 1400, O = [], zet = (a, b, c, z = 1) => O.push([cx + (a - SK.VX) * k * (sp ? -1 : 1), by + (b - SK.VY) * k, c, z]), rec = skDoek(wapen ? 1 : 0).rec;
      const vol = document.createElement('canvas'); vol.width = 1800; vol.height = 1200; const vx = vol.getContext('2d', { willReadFrequently: true });
      for (const r of rec) if (r[0] === 'zwart' || r[0] === 'wit') { vx.beginPath(); r[1].forEach((p, i) => p.length > 2 ? vx.bezierCurveTo(...p) : i ? vx.lineTo(...p) : vx.moveTo(...p)); vx.closePath(); vx.fillStyle = r[0] === 'zwart' ? '#0000ff' : '#ffffff'; vx.fill(); }
      const D = vx.getImageData(0, 0, 1800, 1200).data; const bezet = [];
      for (const r of [...rec, ['bies', [[1618, 300], [1555, 470], [1522, 650], [1508, 770]]], ['bies', [[1545, 860], [1520, 960], [1470, 1040], [1425, 1092]]], ['bies', [[354, 930], [360, 980], [372, 1015]]]]) if (r[0] === 'bies') skCR(r[1], 21).forEach((p) => { if (!bezet.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 15)) { zet(p[0], p[1], 0, 1); bezet.push(p); } });
      for (const r of rec) if (r[0] === 'bloem') { const [, a, b, R0, rot] = r; zet(a, b, 1, 1.15); bezet.push([a, b]); for (let i = 0; i < 5; i++) { const h = rot + i * Math.PI * 2 / 5; for (const [q, dh] of [[0.36, 0], [0.64, 0.1], [0.92, -0.04], [0.68, -0.26]]) { const p = [a + Math.cos(h - q * 0.25 + dh) * R0 * q, b + Math.sin(h - q * 0.25 + dh) * R0 * q]; zet(p[0], p[1], 0, 0.72); bezet.push(p); } } }
      for (let b = 190, n = 0; b < 1120; b += 30, n++) for (let a = 260 + (n % 2) * 17; a < 1640; a += 34) { const i = (b * 1800 + Math.round(a)) * 4; if (D[i + 3] < 200 || D[i] > 128 || bezet.some((q) => Math.hypot(q[0] - a, q[1] - b) < 24)) continue; zet(a, b, 4, 0.62); }
      for (const [a, b] of [[508, 602], [658, 532], [862, 512], [1110, 472], [1560, 298], [1528, 786]]) zet(a, b, 1, 1.7);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) zet(268 + i * 15 - j * 2 + i * j * 0.8, 712 + j * 30, 0, 0.8);
      if (wapen) { const vp = new Path2D(WAPEN_OM), y = document.createElement('canvas').getContext('2d'); for (let b = 6, n = 0; b < 600; b += 27, n++) for (let a = (n % 2) * 15; a < 400; a += 30) if (y.isPointInPath(vp, a, b)) zet(1392 - (a - 200) * 0.56, 412 + b * 0.56, 1, 0.8); }
      if (veren) for (const [h, L] of [[-0.34, 290], [-0.07, 350], [0.2, 280]]) for (let i = 1; i < 14; i++) { const q = i / 13, m = Math.sin(q * 1.5) * L * 0.1, r = 13 * (1 - q * 0.7); for (const d of [-1, 1]) { const px = m + d * r, py = -L * q; zet(765 + h * 160 + Math.cos(h) * px - Math.sin(h) * py, 190 + Math.sin(h) * px + Math.cos(h) * py, d < 0 ? 3 : i % 2 ? 0 : 3, 0.95); } }
      /* drones houden afstand van elkaar, anders lopen de lichtjes in elkaar over */
      const uit = []; for (const p of O) if (!uit.some((q) => Math.abs(q[0] - p[0]) < 11 && Math.hypot(q[0] - p[0], q[1] - p[1]) < (p[3] < 0.7 || q[3] < 0.7 ? 9.2 : 10.4))) uit.push(p);
      return uit; };
    const tekst = (T, sz, cx, cy, st, kl) => { const c = document.createElement('canvas'); c.width = 1920; c.height = 700; const y = c.getContext('2d', { willReadFrequently: true }); y.font = font(sz); y.textAlign = 'center'; y.textBaseline = 'middle'; y.letterSpacing = '10px'; y.fillText(T, cx, cy); const D = y.getImageData(0, 0, 1920, 700).data, O = []; for (let b = 4, n = 0; b < 700; b += st * 0.87, n++) for (let a = (n % 2) * st / 2; a < 1920; a += st) if (D[(Math.round(b) * 1920 + Math.round(a)) * 4 + 3] > 120) O.push([a, b, kl, 1]); return O; };
    const hart = []; { g.beginPath(); const cx = 960, cy = 462, r = 118; g.moveTo(cx, cy + r); g.bezierCurveTo(cx - r * 1.9, cy - r * 0.1, cx - r * 0.95, cy - r * 1.35, cx, cy - r * 0.45); g.bezierCurveTo(cx + r * 0.95, cy - r * 1.35, cx + r * 1.9, cy - r * 0.1, cx, cy + r); for (let b = 320, n = 0; b < 600; b += 14, n++) for (let a = 760 + (n % 2) * 8; a < 1160; a += 16) if (g.isPointInPath(a, b)) hart.push([a, b, 2, 1.05]); }
    const F = [hoed(1, 0, 985, 645, 670, 0), hoed(0, 1, 960, 630, 820, 1), [...tekst('MERCI!', 268, 960, 190, 15, 1), ...hart]];
    const N = Math.max(...F.map((f) => f.length)), start = []; for (let i = 0; i < N; i++) start.push([420 + (i % 60) * 18.3, 905 + Math.floor(i / 60) * 6, 0, 0.5]);
    const rij = (f) => { const u2 = f.map((p) => [...p, 1]); for (let i = 0; u2.length < N; i++) { const p = f[(i * 37) % f.length]; u2.push([p[0], p[1], p[2], p[3], 0]); } const kol = Math.ceil(Math.sqrt(N) / 1.3), per = Math.ceil(N / kol); u2.sort((a, b) => a[0] - b[0]); const uit = []; for (let i = 0; i < N; i += per) uit.push(...u2.slice(i, i + per).sort((a, b) => a[1] - b[1])); return uit; };
    return (DRF.v = [rij(start), ...F.map(rij)]);
  }
  SC.merci = (x, w, h, t, st, u) => {
    if (SEEN) MC_TX.flat().forEach(TX);
    const ma = +st.mcT ? Math.max(0, (t - st.mcT) / 1000) : -1; /* seconden sinds AUWT! */
    const s = h / 1080, sec = t / 1000, ox = (w - 1920 * s) / 2, MU = h * 0.838;
    /* wisselmomenten: opstijgen, Jeugprins, adjudant, MERCI! */
    const TF = [[1.2, 3.6], [7.2, 9.4], [12.8, 15]], ML = 15, F = drFormaties();
    { const g = x.createLinearGradient(0, 0, 0, h * 0.86); g.addColorStop(0, '#050a1f'); g.addColorStop(0.55, '#14204f'); g.addColorStop(0.85, '#4a3266'); g.addColorStop(1, '#a5574f'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
    for (let i = 0; i < 150; i++) { x.globalAlpha = (0.25 + 0.6 * rnd(i + 9)) * (0.7 + 0.3 * Math.sin(sec * (0.6 + rnd(i)) + i)); x.fillStyle = '#fff'; x.beginPath(); x.arc(rnd(i + 1) * w, rnd(i + 2) * h * 0.6, (0.7 + rnd(i + 3) * 1.4) * s, 0, 7); x.fill(); } x.globalAlpha = 1;
    x.save(); x.translate(0, -h * 0.125); sil2(x, w, h, 4, '#080b1c', 1, 0); x.restore(); x.fillStyle = '#080b1c'; x.fillRect(0, h * 0.86, w, h * 0.14);
    /* licht van de drones op de stad */
    { const k = eOut(seg(u, 2, 4)); x.save(); x.globalCompositeOperation = 'lighter'; glow(x, w / 2, h * 0.4, h * 0.75, u > ML - 1 ? '#8a5a20' : '#2c3c8c', 0.38 * k); x.restore(); }
    /* de drones */
    let fi = 0, q0 = 0; TF.forEach(([a, b], i) => { if (u >= a) { fi = i; q0 = (u - a) / (b - a); } }); const A = F[fi], B = F[fi + 1], N = A.length, beat = u > ML ? 1 + 0.055 * Math.pow(Math.max(0, Math.sin((u - ML) * 3.6)), 3) : 1;
    x.save(); x.globalCompositeOperation = 'lighter'; const R0 = 15.5 * s;
    for (let i = 0; i < N; i++) {
      const a = A[i], b = B[i], dl = rnd(i * 3 + fi) * 0.28, q = eInOut(clamp((q0 - dl) / 0.72, 0, 1)), boog = Math.sin(q * Math.PI);
      let px = lerp(a[0], b[0], q) + boog * (rnd(i * 5 + 2) - 0.5) * 130, py = lerp(a[1], b[1], q) + boog * (rnd(i * 7 + 1) - 0.5) * 90;
      px += Math.sin(sec * 1.1 + i * 1.7) * 0.9; py += Math.cos(sec * 0.9 + i * 2.1) * 0.9;
      const kl = q < 0.5 ? a[2] : b[2]; if (fi === 2 && kl === 2 && q >= 1) { px = 960 + (px - 960) * beat; py = 462 + (py - 462) * beat; }
      let al = lerp(a[4], b[4], q) * (1 - boog * 0.35), z = lerp(a[3], b[3], q);
      if (fi === 0 && q <= 0) al *= Math.floor(sec * 3 + i * 0.13) % 2 ? 0.9 : 0.25; else al *= 0.86 + 0.14 * Math.sin(px * 0.011 - sec * 3.2);
      if (al < 0.02) continue; if (fi === 2 && kl === 1 && q >= 1) z *= 1 + 0.5 * Math.pow(Math.max(0, Math.sin(px * 0.004 - u * 1.7)), 12);
      const r = R0 * z; x.globalAlpha = Math.min(1, al); x.drawImage(drSprite(kl), ox + px * s - r, py * s - r, 2 * r, 2 * r);
    }
    /* gouden vonkenregen onder MERCI! */
    if (u > ML && u < ML + 5) { const spr = drSprite(1); for (let i = 0; i < 240; i++) { const t0 = rnd(i * 3) * 3.2, v = u - ML - t0; if (v < 0 || v > 1.7) continue; const px = lerp(380, 1540, rnd(i * 11 + 4)) + Math.sin(i) * v * 26, py = 300 + v * 70 + v * v * 95, r = 9 * s * (1 - v / 1.8); x.globalAlpha = (1 - v / 1.7) * 0.9; x.drawImage(spr, ox + px * s - r, py * s - r * 1.7, 2 * r, 3.4 * r); } }
    x.restore();
    /* mergelmuur op de voorgrond */
    { const g = x.createLinearGradient(0, MU, 0, h); g.addColorStop(0, '#c9a876'); g.addColorStop(0.12, '#a98656'); g.addColorStop(1, '#5e4630'); x.fillStyle = g; x.fillRect(0, MU, w, h - MU);
      for (let r = 0; r < 4; r++) for (let i = -1; i < 14; i++) { const bw = 158 * s, a = i * bw + (r % 2) * bw / 2, b = MU + (22 + r * 42) * s; x.fillStyle = `rgba(${rnd(i * 7 + r) > 0.5 ? '255,226,170' : '50,28,14'},${0.05 + rnd(i + r * 9) * 0.1})`; x.fillRect(a + 2 * s, b + 2 * s, bw - 4 * s, 38 * s); x.strokeStyle = 'rgba(45,26,14,.45)'; x.lineWidth = 2.5 * s; x.strokeRect(a, b, bw, 42 * s); }
      x.fillStyle = '#e3c797'; x.fillRect(0, MU - 4 * s, w, 20 * s); x.fillStyle = 'rgba(50,28,14,.5)'; x.fillRect(0, MU + 16 * s, w, 7 * s); const d = x.createLinearGradient(0, 0, w, 0); d.addColorStop(0, 'rgba(8,8,28,.1)'); d.addColorStop(0.5, 'rgba(8,8,28,.55)'); d.addColorStop(1, 'rgba(8,8,28,.1)'); x.fillStyle = d; x.fillRect(0, MU - 4 * s, w, h); }
    /* de echte steken op een kussen; het licht gaat aan bij wie bedankt wordt */
    [0, 1].forEach((i) => {
      const cx = i ? w - 300 * s : 300 * s, W = 430 * s, aan = u > ML - 1 ? eOut(seg(u, ML - 1, ML)) : 0, k = Math.max(aan, i ? eOut(seg(u, 8.4, 9.2)) : eOut(seg(u, 2.8, 3.6)) * (1 - seg(u, 7.4, 8.4) * 0.65)), by = MU - 44 * s;
      if (k > 0) { x.save(); x.globalCompositeOperation = 'lighter'; glow(x, cx, by - 120 * s, 380 * s, '#8a6530', 0.6 * k); x.restore(); }
      kussen(x, cx, MU - 2 * s, W * 1.02, s, 0);
      x.save(); x.translate(cx, by); if (i) x.scale(-1, 1); const op = { veren: !i, wapen: i, glans: k > 0.5 ? 1 : 0 };
      if (k >= 1) steekEcht(x, W, sec + i, op); else { /* nog in het donker: via een klein hulpdoek dimmen */ const cw = Math.ceil(W * 1.2), ch = Math.ceil(W * 1.6), c = SK.dim || (SK.dim = document.createElement('canvas')); if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; } const y = c.getContext('2d'); y.clearRect(0, 0, cw, ch); y.save(); y.translate(cw / 2, ch - 10 * s); steekEcht(y, W, sec + i, op); y.restore(); y.save(); y.globalCompositeOperation = 'source-atop'; y.fillStyle = `rgba(6,7,20,${(0.66 * (1 - k)).toFixed(3)})`; y.fillRect(0, 0, cw, ch); y.restore(); x.drawImage(c, -cw / 2, 10 * s - ch); }
      x.restore();
      const nm = String((i ? st.bdA : st.bdP) || '').trim(), pk = eBack(seg(u, i ? 9.4 : 3.8, i ? 9.9 : 4.3)); if (pk <= 0) return;
      const PW = 520 * s, PH = (nm ? 134 : 88) * s; x.save(); x.translate(cx, MU + 88 * s); x.scale(pk, pk);
      /* AUWT!: het bordje draait om, halverwege wisselt de tekst */
      const fl = ma < 0 ? 0 : seg(ma, i * 0.18, 0.7 + i * 0.18), auwt = fl >= 0.5; if (fl > 0 && fl < 1) x.scale(1, Math.max(0.03, Math.abs(Math.cos(eInOut(fl) * Math.PI)))); const g = x.createLinearGradient(0, -PH / 2, 0, PH / 2); g.addColorStop(0, '#ffe08a'); g.addColorStop(0.5, '#e9ae35'); g.addColorStop(1, '#b67a16'); x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 16 * s; x.shadowOffsetY = 6 * s; x.fillStyle = g; rrect(x, -PW / 2, -PH / 2, PW, PH, 12 * s); x.fill(); x.shadowColor = 'transparent'; x.strokeStyle = 'rgba(90,50,6,.55)'; x.lineWidth = 3 * s; rrect(x, -PW / 2 + 9 * s, -PH / 2 + 9 * s, PW - 18 * s, PH - 18 * s, 7 * s); x.stroke();
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#5a2f06'; x.font = `700 ${(nm ? 34 : 44) * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${5 * s}px`; x.fillText(MC_TX[i][auwt ? 1 : 0], 0, nm ? -30 * s : 2 * s, PW - 50 * s); x.letterSpacing = '0px'; if (nm) slab(x, nm, 0, 25 * s, 54 * s, '#7a1a16', { max: PW - 50 * s, depth: 0 }); x.restore();
    });
    /* de duif zit op de muur en kijkt omhoog */
    duif(x, w / 2, MU - 46 * s, 1.15 * s, { dir: u > 7.2 && u < ML ? 1 : -1, look: 0.5, lookY: -0.9, f: u > ML && u < ML + 1.6 ? Math.sin(sec * 20) * 0.6 : -0.15 });
    /* eigen regel op de muur */
    { const l = eOut(seg(u, ML + 0.6, ML + 1.3)); if (l > 0) { x.save(); x.globalAlpha = l; x.font = `700 ${54 * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${8 * s}px`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = CR; x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 10 * s; x.fillText(String(st.bdR || 'VEUR ALLES').toUpperCase(), w / 2 + 4 * s, MU + 100 * s, w - 1240 * s); x.restore(); } }
  };
  /* ===== postduif: best verklede — de duif brengt een rolletje, dat wordt een perkament met BEST VERKLEDE, twee rozetten
     (jongen en meisje) en wat het formulier zegt over hoe ze verkleed zijn (typ je zelf); daarna zit de duif trots op de rol ===== */
  SC.duif = (x, w, h, t, st, u) => {
    const s = h / 1080, sec = t / 1000, z = 1.25 * s;
    bg(x, w, h, t);
    const SW = Math.min(w * 0.7, h * 1.3), SH = h * 0.62, cx = w / 2, topY = h * 0.27, RR = 26 * s;
    const DROP = 1.5, LAND = 2.0, OPEN = 2.85;
    /* het rolletje: in de snavel tot DROP, valt dan naar de plek van de bovenste rol en groeit */
    const fly = eInOut(seg(u, 0, DROP)), bx = lerp(w + 220 * s, cx + SW * 0.12, fly), by = lerp(h * 0.2, h * 0.16, fly) - Math.sin(fly * Math.PI) * 30 * s + Math.sin(sec * 8) * 6 * s;
    const beak = [bx - 52 * z, by - 18 * z];
    const fk = eIn(seg(u, DROP, LAND)), grow = eBack(seg(u, LAND - 0.1, LAND + 0.35));
    const ok = eOut(seg(u, LAND + 0.2, OPEN)), paperH = (SH - 2 * RR) * ok;
    /* schaduw onder het perkament */
    if (u >= LAND) { x.save(); x.globalAlpha = 0.16 * Math.min(1, grow); x.fillStyle = '#5e3d06'; x.beginPath(); x.ellipse(cx, topY + RR + paperH + RR + 40 * s, SW * 0.42, 18 * s, 0, 0, 7); x.fill(); x.restore(); }
    const roll = (yy, ww) => { const g = x.createLinearGradient(0, yy - RR, 0, yy + RR); g.addColorStop(0, '#e8cf9e'); g.addColorStop(0.45, '#fbecc8'); g.addColorStop(1, '#b8945a'); x.fillStyle = g; rrect(x, cx - ww / 2, yy - RR, ww, RR * 2, RR); x.fill(); x.strokeStyle = '#8a6a3a'; x.lineWidth = 3 * s; x.stroke();
      for (const sd of [-1, 1]) { x.fillStyle = '#8a1f14'; x.beginPath(); x.ellipse(cx + sd * (ww / 2 + 8 * s), yy, 12 * s, RR * 0.8, 0, 0, 7); x.fill(); x.fillStyle = GOLD; x.beginPath(); x.arc(cx + sd * (ww / 2 + 16 * s), yy, 8 * s, 0, 7); x.fill(); } };
    if (u < LAND) {
      /* klein rolletje met een rood lintje */
      const rx = u < DROP ? beak[0] : lerp(beak[0], cx, fk), ry = u < DROP ? beak[1] + 14 * z : lerp(beak[1] + 14 * z, topY, fk), sc = u < DROP ? 1 : lerp(1, 1.6, fk);
      x.save(); x.translate(rx, ry); x.rotate(u < DROP ? -0.15 : -0.15 + fk * 6.4); x.scale(sc, sc);
      x.fillStyle = '#fbecc8'; rrect(x, -60 * s, -16 * s, 120 * s, 32 * s, 16 * s); x.fill(); x.strokeStyle = '#8a6a3a'; x.lineWidth = 3 * s; x.stroke();
      x.fillStyle = R; x.fillRect(-7 * s, -17 * s, 14 * s, 34 * s); x.restore();
    } else {
      const ww = lerp(240 * s, SW, Math.min(1, grow));
      /* perkament */
      if (paperH > 1) { const py = topY + RR - 4 * s; const g = x.createLinearGradient(0, py, 0, py + paperH); g.addColorStop(0, '#fbf0d6'); g.addColorStop(1, '#f3dfb4'); x.fillStyle = g; x.fillRect(cx - ww / 2 + 14 * s, py, ww - 28 * s, paperH + 8 * s);
        x.strokeStyle = PEACH; x.lineWidth = 3 * s; x.strokeRect(cx - ww / 2 + 40 * s, py + 22 * s, ww - 80 * s, Math.max(0, paperH - 36 * s));
        /* inhoud, alleen het stuk dat al is uitgerold */
        x.save(); x.beginPath(); x.rect(cx - ww / 2, py, ww, paperH + 6 * s); x.clip();
        const ta = eOut(seg(u, OPEN - 0.2, OPEN + 0.3));
        x.globalAlpha = ta; x.font = `600 ${30 * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${6 * s}px`; x.fillStyle = G; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillText(TX('ROEKOE! DE UITSLAG IS BINNEN'), cx, py + 72 * s); x.letterSpacing = '0px'; x.globalAlpha = 1;
        const tb = eBack(seg(u, OPEN, OPEN + 0.5)); if (tb > 0) slab(x, TX('BEST VERKLEDE'), cx, py + 170 * s, 118 * s, R, { s: lerp(1.5, 1, tb), max: SW * 0.84 });
        /* twee rozetten die erop gestempeld worden */
        [[-1, 'JONGEN', '#2f6fc0', st.vkJ], [1, 'MEISJE', '#d94a8a', st.vkM]].forEach(([sd, lab, col, kos], i) => {
          const k = eBack(seg(u, OPEN + 0.6 + i * 0.35, OPEN + 1.0 + i * 0.35)); if (k <= 0) return;
          const rx = cx + sd * SW * 0.24, ry = py + 358 * s + Math.sin(sec * 1.6 + i * 2) * 4 * s;
          const rs = 1.15 * lerp(2.2, 1, Math.min(1, k)) * Math.min(1, k * 1.2); x.save(); x.translate(rx, ry); x.scale(rs, rs); x.rotate(sd * -0.06);
          /* lintjes */
          for (const a of [-1, 1]) { x.fillStyle = col === '#2f6fc0' ? '#1d4a85' : '#9c2c5e'; x.beginPath(); x.moveTo(a * 18 * s, 40 * s); x.lineTo(a * 46 * s, 118 * s); x.lineTo(a * 28 * s, 106 * s); x.lineTo(a * 12 * s, 124 * s); x.lineTo(a * -6 * s, 48 * s); x.closePath(); x.fill(); }
          /* geschulpte rand */
          x.fillStyle = col; x.beginPath(); for (let j = 0; j < 48; j++) { const r = (j % 2 ? 84 : 96) * s, a = j / 48 * Math.PI * 2; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill();
          x.fillStyle = CR; x.beginPath(); x.arc(0, 0, 70 * s, 0, 7); x.fill(); x.strokeStyle = col; x.lineWidth = 5 * s; x.beginPath(); x.arc(0, 0, 60 * s, 0, 7); x.stroke();
          x.font = font(30 * s); x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(TX(lab), 0, 4 * s, 108 * s);
          x.restore();
          /* hoe ze verkleed zijn (van het formulier, zelf getypt) */
          const na = eOut(seg(u, OPEN + 1.3 + i * 0.3, OPEN + 1.8 + i * 0.3)); if (na > 0 && kos) { x.save(); x.globalAlpha = na; x.font = `italic 600 ${44 * s}px "IBM Plex Sans Condensed", sans-serif`; x.fillStyle = INK; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(TX(kos), rx, py + 556 * s, SW * 0.44); x.restore(); }
        });
        x.restore(); }
      roll(topY, ww);
      roll(topY + RR + paperH + RR - 4 * s, ww);
    }
    /* veertjes die nadwarrelen */
    for (let i = 0; i < 7; i++) { const q = (u - DROP + rnd(i) * 0.6) * 0.32; if (q < 0 || q > 1.2) continue; { x.save(); x.translate(cx + (rnd(i + 3) - 0.5) * SW * 1.1 + Math.sin(sec * 2 + i) * 40 * s, h * 0.12 + q * h * 0.9); x.rotate(Math.sin(sec * 2.4 + i) * 0.8); x.scale(1.6 * s, 1.6 * s); x.fillStyle = '#c3cadc'; x.beginPath(); x.moveTo(0, -26); x.quadraticCurveTo(12, -6, 0, 30); x.quadraticCurveTo(-12, -6, 0, -26); x.fill(); x.strokeStyle = '#7d87a5'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(0, -24); x.lineTo(0, 34); x.stroke(); x.restore(); } }
    /* de duif: vliegt binnen, laat los, landt op de bovenste rol en roept af en toe roekoe */
    const perch = [cx - SW / 2 + 120 * s, topY - RR - 62 * z];
    let dx, dy, o;
    if (u < DROP + 0.15) { dx = bx; dy = by; o = { f: Math.sin(sec * 22), feet: false, dir: -1, look: 0.6, op: u > DROP - 0.1 ? 1 : 0 }; }
    else if (u < LAND + 0.5) { const k = eInOut(seg(u, DROP + 0.15, LAND + 0.5)); dx = lerp(bx, perch[0], k); dy = lerp(by, perch[1], k) - Math.sin(k * Math.PI) * 30 * s; o = { f: Math.sin(sec * 20) * (1 - k * 0.6), feet: k > 0.7, dir: -1, look: 0.4 }; }
    else { const v = (u - LAND - 0.5) % 3.2, coo = v > 1.6 && v < 2.5, hop = v > 2.6 && v < 2.9 ? Math.sin(seg(v, 2.6, 2.9) * Math.PI) : 0;
      dx = perch[0]; dy = perch[1] - hop * 26 * s; o = { feet: true, dir: v < 1.4 ? 1 : -1, look: v < 0.8 ? 0.9 : -0.2, lookY: 0.3, op: coo ? Math.abs(Math.sin(sec * 9)) : 0, pk: v > 0.5 && v < 1.2 ? -0.3 * Math.sin(seg(v, 0.5, 1.2) * Math.PI * 2) : 0, sq: hop * 0.5 }; }
    duif(x, dx, dy, z, o);
    /* roekoe-wolkje */
    const coo1 = u > 0.35 && u < 1.35, v2 = (u - LAND - 0.5) % 3.2, coo2 = u > LAND + 0.5 && v2 > 1.6 && v2 < 2.5;
    if (coo1 || coo2) { const k = coo1 ? seg(u, 0.35, 1.35) : seg(v2, 1.6, 2.5), a = Math.min(1, k * 6, (1 - k) * 6), side = 1;
      const qx = dx + (coo1 ? 190 : 170) * z, qy = dy + (coo1 ? 30 : -100) * z; x.save(); x.globalAlpha = a; x.translate(qx, qy); x.scale(0.8 + eBack(Math.min(1, k * 4)) * 0.2, 0.8 + eBack(Math.min(1, k * 4)) * 0.2);
      x.fillStyle = '#fff'; x.strokeStyle = INK; x.lineWidth = 4 * s; rrect(x, -120 * s, -42 * s, 240 * s, 84 * s, 40 * s); x.fill(); x.stroke();
      x.beginPath(); x.moveTo(-side * 40 * s, 40 * s); x.lineTo(-side * 70 * s, 78 * s); x.lineTo(-side * 8 * s, 40 * s); x.fill(); x.stroke(); x.fillRect(-side * 44 * s - 20 * s, 34 * s, 60 * s, 8 * s);
      x.font = font(40 * s); x.fillStyle = R; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(TX('ROEKOE!'), 0, 4 * s, 210 * s); x.restore(); }
  };
  /* ===== appelsienesjmiete (Sittard): scorebord TEAM APPEL tegen TEAM SIEN; jij tikt de punten, op het eind WINNAAR: HEEL SITTARD! ===== */
  function appel(x, cx, cy, r, sq = 0) {
    x.save(); x.translate(cx, cy); x.scale(1 + sq * 0.15, 1 - sq * 0.15);
    x.fillStyle = '#6a8f2a'; x.beginPath(); x.moveTo(0, -r * 0.78); x.bezierCurveTo(r * 0.5, -r * 1.15, r * 1.05, -r * 0.7, r * 0.98, -r * 0.05); x.bezierCurveTo(r * 0.95, r * 0.65, r * 0.45, r * 1.02, 0, r * 0.86); x.bezierCurveTo(-r * 0.45, r * 1.02, -r * 0.95, r * 0.65, -r * 0.98, -r * 0.05); x.bezierCurveTo(-r * 1.05, -r * 0.7, -r * 0.5, -r * 1.15, 0, -r * 0.78); x.fill();
    x.fillStyle = '#9cc43c'; x.beginPath(); x.ellipse(-r * 0.12, -r * 0.05, r * 0.72, r * 0.72, 0, 0, 7); x.fill();
    x.fillStyle = 'rgba(255,255,255,.45)'; x.beginPath(); x.ellipse(-r * 0.42, -r * 0.32, r * 0.16, r * 0.26, -0.5, 0, 7); x.fill();
    x.strokeStyle = '#5a3a1a'; x.lineWidth = r * 0.1; x.lineCap = 'round'; x.beginPath(); x.moveTo(0, -r * 0.72); x.quadraticCurveTo(r * 0.04, -r * 1.05, r * 0.16, -r * 1.2); x.stroke();
    x.fillStyle = '#3f7a2a'; x.beginPath(); x.ellipse(r * 0.38, -r * 1.08, r * 0.3, r * 0.13, -0.4, 0, 7); x.fill(); x.restore();
  }
  function sien(x, cx, cy, r, sq = 0, rot = 0) {
    x.save(); x.translate(cx, cy); x.rotate(rot); x.scale(1 + sq * 0.15, 1 - sq * 0.15);
    x.fillStyle = '#e8701c'; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill();
    x.fillStyle = '#f7952e'; x.beginPath(); x.arc(-r * 0.1, -r * 0.08, r * 0.82, 0, 7); x.fill();
    x.fillStyle = 'rgba(180,80,10,.35)'; for (let i = 0; i < 14; i++) { const a = i * 2.4, d = r * (0.25 + (i % 4) * 0.17); x.beginPath(); x.arc(Math.cos(a) * d, Math.sin(a) * d, r * 0.035, 0, 7); x.fill(); }
    x.fillStyle = 'rgba(255,255,255,.4)'; x.beginPath(); x.ellipse(-r * 0.4, -r * 0.38, r * 0.14, r * 0.24, -0.6, 0, 7); x.fill();
    x.fillStyle = '#3f7a2a'; x.beginPath(); x.ellipse(r * 0.16, -r * 0.92, r * 0.28, r * 0.12, 0.35, 0, 7); x.fill(); x.fillStyle = '#5a3a1a'; x.beginPath(); x.arc(0, -r * 0.9, r * 0.07, 0, 7); x.fill(); x.restore();
  }
  /* de winnaar: de twee borden zijn tegen elkaar geknald en vormen samen één bord. HEEL SITTARD! */
  function sjWinnaar(x, w, h, s, sec, wt) {
    const t = wt - 0.72; if (t <= 0) return;
    /* klap: witte ster en rondvliegende schijfjes */
    if (t < 0.5) { const k = t / 0.5, r = lerp(120, 620, eOut(k)) * s; x.save(); x.translate(w / 2, h * 0.55); x.globalAlpha = 1 - k; x.fillStyle = '#fffbe9'; x.beginPath(); for (let i = 0; i < 28; i++) { const q = i / 28 * Math.PI * 2, d = i % 2 ? r * 0.55 : r * (0.85 + rnd(i) * 0.3); x.lineTo(Math.cos(q) * d, Math.sin(q) * d); } x.fill(); x.restore(); }
    const pl = eBack(seg(t, 0, 0.35)), BW = lerp(w * 0.66, w * 0.78, pl), BH = lerp(h * 0.5, h * 0.56, pl), wip = Math.sin(t * 13) * Math.exp(-t * 3.5) * 0.035 + Math.sin(sec * 1.1) * 0.006;
    x.save(); x.translate(w / 2, h * 0.52); x.rotate(wip);
    x.fillStyle = 'rgba(0,0,0,.16)'; rrect(x, -BW / 2 + 12 * s, -BH / 2 + 16 * s, BW, BH, 40 * s); x.fill();
    x.save(); rrect(x, -BW / 2, -BH / 2, BW, BH, 40 * s); x.clip(); x.fillStyle = CR; x.fillRect(-BW / 2, -BH / 2, BW, BH);
    /* de helft van Appel en de helft van Sien lopen in elkaar over met een breuklijn */
    const zig = (y0, y1) => { const n = 9; for (let i = 0; i <= n; i++) x.lineTo((i % 2 ? 1 : -1) * 16 * s, lerp(y0, y1, i / n)); };
    x.fillStyle = 'rgba(106,143,42,.2)'; x.beginPath(); x.moveTo(-BW / 2, -BH / 2); zig(-BH / 2, BH / 2); x.lineTo(-BW / 2, BH / 2); x.fill();
    x.fillStyle = 'rgba(232,112,28,.2)'; x.beginPath(); x.moveTo(BW / 2, -BH / 2); zig(-BH / 2, BH / 2); x.lineTo(BW / 2, BH / 2); x.fill();
    const KH = 118 * s; x.fillStyle = '#4f7d22'; x.fillRect(-BW / 2, -BH / 2, BW / 2, KH); x.fillStyle = '#d9621a'; x.fillRect(0, -BH / 2, BW / 2, KH);
    x.beginPath(); x.moveTo(-16 * s, -BH / 2); x.lineTo(16 * s, -BH / 2 + KH * 0.5); x.lineTo(-16 * s, -BH / 2 + KH); x.lineTo(0, -BH / 2 + KH); x.lineTo(0, -BH / 2); x.fillStyle = '#d9621a'; x.fill(); x.restore();
    x.lineWidth = 12 * s; const g = x.createLinearGradient(-BW / 2, 0, BW / 2, 0); g.addColorStop(0, '#4f7d22'); g.addColorStop(0.49, '#4f7d22'); g.addColorStop(0.51, '#d9621a'); g.addColorStop(1, '#d9621a'); x.strokeStyle = g; rrect(x, -BW / 2, -BH / 2, BW, BH, 40 * s); x.stroke();
    const ka = eOut(seg(t, 0.3, 0.7)); x.save(); x.globalAlpha = ka; x.font = font(56 * s); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(TX('EN DE WINNAAR IS…'), 0, -BH / 2 + KH * 0.52, BW - 80 * s); x.restore();
    const hk = seg(t, 0.95, 1.2); if (hk > 0) slab(x, TX('HEEL SITTARD!'), 0, BH * 0.02, 196 * s, R, { s: lerp(2.2, 1, hk * hk), max: BW * 0.86, dc: DK, r: -0.025 });
    x.restore();
    /* appel en sien rollen van links en rechts aan en staan samen te juichen */
    [[appel, -1], [sien, 1]].forEach(([fr, sd], i) => { const q = eOut(seg(t, 1.1, 2.0)), px = w / 2 + sd * lerp(w * 0.62, 104 * s, q), hop = q >= 1 ? Math.abs(Math.sin(sec * 4.2 + i * 1.1)) * 26 * s : 0, r = 98 * s, py = h * 0.795 - hop; if (q <= 0) return;
      x.fillStyle = 'rgba(0,0,0,.14)'; x.beginPath(); x.ellipse(px, h * 0.895, r * (0.9 - hop / (90 * s) * 0.6), 12 * s, 0, 0, 7); x.fill();
      x.save(); x.translate(px, py); x.rotate(sd * (1 - q) * 7); x.strokeStyle = fr === appel ? '#4f7d22' : '#c9560f'; x.lineWidth = 15 * s; x.lineCap = 'round';
      const zw = Math.sin(sec * 6 + i) * 0.18; if (q >= 1) { x.beginPath(); x.moveTo(sd * r * 0.85, -r * 0.05); x.quadraticCurveTo(sd * r * 1.45, -r * 0.1, sd * r * (1.5 + zw), -r * 0.95); x.stroke(); }
      fr(x, 0, 0, r, 0);
      x.fillStyle = '#fff'; for (const e of [-1, 1]) { x.beginPath(); x.ellipse(e * r * 0.28, -r * 0.16, r * 0.17, r * 0.22, 0, 0, 7); x.fill(); } x.fillStyle = INK; for (const e of [-1, 1]) { x.beginPath(); x.arc(e * r * 0.28 - sd * r * 0.05, -r * 0.13, r * 0.09, 0, 7); x.fill(); }
      x.fillStyle = '#7a1d12'; x.beginPath(); x.moveTo(-r * 0.36, r * 0.2); x.quadraticCurveTo(0, r * 0.3, r * 0.36, r * 0.2); x.quadraticCurveTo(r * 0.26, r * 0.66, 0, r * 0.66); x.quadraticCurveTo(-r * 0.26, r * 0.66, -r * 0.36, r * 0.2); x.fill(); x.fillStyle = '#e8806a'; x.beginPath(); x.ellipse(0, r * 0.54, r * 0.17, r * 0.09, 0, 0, 7); x.fill(); x.restore(); });
  }
  SC.sjmiete = (x, w, h, t, st, u) => {
    const s = h / 1080, sec = t / 1000, now = t;
    /* zonnige oranje-gele strepen */
    x.fillStyle = '#fbe3a6'; x.fillRect(0, 0, w, h);
    x.save(); x.translate(w / 2, h * 1.1); x.rotate(sec * 0.04); for (let i = 0; i < 24; i++) { x.rotate(Math.PI / 12); x.fillStyle = i % 2 ? 'rgba(242,150,46,.18)' : 'rgba(255,255,255,.12)'; x.beginPath(); x.moveTo(0, 0); x.lineTo(-w * 0.13, -w * 1.3); x.lineTo(w * 0.13, -w * 1.3); x.fill(); } x.restore();
    const win = st.sjW || 0, wt = win ? (now - win) / 1000 : 0, bots = win ? Math.pow(seg(wt, 0.35, 0.72), 2.4) : 0, terug = win ? Math.sin(seg(wt, 0, 0.35) * Math.PI / 2) * (1 - bots) : 0; /* borden: aanloopje naar buiten en dan tegen elkaar */
    if (win && wt > 0.72 && wt < 1.15) { const q = (1 - (wt - 0.72) / 0.43) * 16 * s; x.translate(Math.sin(wt * 90) * q, Math.cos(wt * 77) * q * 0.6); }
    /* bij de winnaar regent het appels en siennen (achter de borden) */
    if (wt > 0.72) for (let i = 0; i < 26; i++) { const q = ((wt - 0.72) * (0.22 + rnd(i) * 0.15) + ((i * 0.377) % 1.15) * Math.min(1, (wt - 0.72) / 4)) % 1.15; const px = ((i * 0.618) % 1) * w + Math.sin(sec * 1.5 + i) * 30 * s, py = -80 * s + q * (h + 160 * s); (i % 2 ? appel : sien)(x, px, py, (30 + rnd(i + 5) * 22) * s, 0, sec * (rnd(i) - 0.5) * 3); }
    /* titel */
    const ta = eBack(seg(u, 0.1, 0.6));
    if (ta > 0) slab(x, 'APPELSIENESJMIETE', w / 2, h * 0.12, h * 0.095, O, { s: lerp(1.5, 1, ta), max: w * 0.8, dc: '#8a3a0a' });
    /* twee teams */
    const TEAMS = [['TEAM APPEL', +st.sjA || 0, st.sjTa || 0, '#4f7d22', appel, -1], ['TEAM SIEN', +st.sjS || 0, st.sjTs || 0, '#d9621a', sien, 1]];
    TEAMS.forEach(([lab, n, tp, col, fruit, sd], i) => {
      const k = eBack(seg(u, 0.4 + i * 0.15, 1.0 + i * 0.15)); if (k <= 0) return;
      const pw = w * 0.34, ph = h * 0.56, cx = w / 2 + sd * lerp(w * 0.21, pw * 0.5, bots) + sd * terug * w * 0.05 + (1 - k) * sd * w * 0.6, cy = h * 0.55; if (win && wt > 0.72) return;
      x.save(); x.translate(cx, cy); x.rotate(sd * (terug * 0.07 - bots * 0.04));
      /* bordje met dikke rand */
      x.fillStyle = 'rgba(0,0,0,.15)'; rrect(x, -pw / 2 + 10 * s, -ph / 2 + 14 * s, pw, ph, 36 * s); x.fill();
      x.fillStyle = CR; rrect(x, -pw / 2, -ph / 2, pw, ph, 36 * s); x.fill(); x.lineWidth = 10 * s; x.strokeStyle = col; x.stroke();
      x.fillStyle = col; rrect(x, -pw / 2, -ph / 2, pw, 110 * s, 36 * s); x.fill(); x.fillRect(-pw / 2, -ph / 2 + 60 * s, pw, 50 * s);
      x.font = font(56 * s); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(TX(lab), 0, -ph / 2 + 58 * s, pw - 50 * s);
      /* fruit dat wiebelt */
      fruit(x, -pw / 2 + 92 * s, ph / 2 - 92 * s, 52 * s, 0, Math.sin(sec * 2 + i) * 0.1);
      /* de score: springt op bij een nieuw punt */
      const pk = tp ? clamp((now - tp) / 600, 0, 1) : 1, bump = tp && pk < 1 ? Math.sin(pk * Math.PI) * (1 - pk) : 0;
      slab(x, String(n), 0, 50 * s, 300 * s * (1 + bump * 0.35), col, { max: pw * 0.8, dc: shade(col) });
      if (tp && now - tp < 900) { const q = (now - tp) / 900; x.save(); x.globalAlpha = 1 - q; x.font = font(70 * s); x.fillStyle = col; x.fillText('+1', pw * 0.3, -40 * s - q * 120 * s); x.restore(); }
      x.restore();
      /* bij een punt valt er een appel of sien in het bord en stuitert */
      if (tp && now - tp < 1100 && !win) { const q = (now - tp) / 1100, yy = q < 0.55 ? lerp(-h * 0.1, cy - h * 0.05, (q / 0.55) ** 2) : cy - h * 0.05 - Math.abs(Math.sin((q - 0.55) / 0.45 * Math.PI * 2)) * h * 0.12 * (1 - q); fruit(x, cx + sd * pw * 0.32, yy, 70 * s, q > 0.5 && q < 0.6 ? 0.8 : 0, q * 6); }
    });
    /* nog geen punten: uitleg-ondertitel */
    if (!win) { const a = eOut(seg(u, 1.1, 1.6)); x.save(); x.globalAlpha = a; x.font = `600 ${34 * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${8 * s}px`; x.fillStyle = '#8a3a0a'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(TX('ESTAFETTE · BALANCEREN · HET GROTE SJMIETE'), w / 2, h * 0.92); x.restore(); }
    if (win) sjWinnaar(x, w, h, s, sec, (now - win) / 1000, st);
  };
  /* ===== Maastricht: de harmonie zoekt het Vrijthof (0:00–0:40) — een tubaspeler loopt 's avonds door de oude straatjes,
     staat bij een wegwijzer die alle kanten op wijst, loopt vast aan de Maas, rent terug… en het Vrijthof lag al die tijd achter hen (3D-film met de hele kapel; de tekening is de reserve) ===== */
  function tubaMan(x, px, py, z, sec, walk, dir, look, run) {
    x.save(); x.translate(px, py); x.scale(dir * z, z); x.lineJoin = 'round'; x.lineCap = 'round';
    const IK = '#22202e', sp = run ? 15 : 9, st = walk ? Math.sin(sec * sp) : 0, bob = walk ? Math.abs(Math.cos(sec * sp)) * 5 : 0;
    /* schaduw */
    x.fillStyle = 'rgba(0,0,0,.25)'; x.beginPath(); x.ellipse(0, 92, 46, 9, 0, 0, 7); x.fill();
    x.translate(0, -bob);
    x.save(); x.translate(-22, -34); x.rotate(0.42 + Math.sin(sec * 3) * 0.03);
    { const g = x.createLinearGradient(-36, 0, 36, 0); g.addColorStop(0, '#a8781c'); g.addColorStop(0.45, '#f2c84b'); g.addColorStop(0.6, '#fff0b0'); g.addColorStop(1, '#b8861c'); x.fillStyle = g; }
    x.beginPath(); x.moveTo(-9, 0); x.quadraticCurveTo(-12, -52, -42, -104); x.lineTo(42, -104); x.quadraticCurveTo(12, -40, 9, 0); x.closePath(); x.fill();
    x.fillStyle = '#f7d977'; x.beginPath(); x.ellipse(0, -104, 43, 13, 0, 0, 7); x.fill(); x.fillStyle = '#5e3d06'; x.beginPath(); x.ellipse(0, -104, 34, 8.5, 0, 0, 7); x.fill();
    x.restore();
    /* benen: donkere broek met rode bies */
    for (const [lx, ph, bk] of [[-11, 1, 1], [11, -1, 0]]) { const fx = lx + st * ph * 16; x.strokeStyle = bk ? '#141b33' : '#1d2747'; x.lineWidth = 17; x.beginPath(); x.moveTo(lx, 34); x.lineTo(fx, 84 + bob); x.stroke(); x.strokeStyle = '#c0402a'; x.lineWidth = 3; x.beginPath(); x.moveTo(lx + 6, 36); x.lineTo(fx + 6, 82 + bob); x.stroke(); x.fillStyle = IK; x.beginPath(); x.ellipse(fx + 7, 89 + bob, 14, 6.5, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.ellipse(fx + 11, 87 + bob, 4, 1.6, 0, 0, 7); x.fill(); }
    /* uniformjas met rode kraag, gouden knopen, witte riem en epauletten */
    { const g = x.createLinearGradient(-32, 0, 32, 0); g.addColorStop(0, '#1c3268'); g.addColorStop(0.55, '#2c4c94'); g.addColorStop(1, '#1a2c5c'); x.fillStyle = g; }
    x.beginPath(); x.moveTo(-30, -38); x.quadraticCurveTo(-36, 10, -28, 40); x.lineTo(28, 40); x.quadraticCurveTo(36, 10, 30, -38); x.quadraticCurveTo(0, -48, -30, -38); x.fill();
    x.fillStyle = '#c0402a'; x.beginPath(); x.moveTo(-14, -42); x.lineTo(0, -28); x.lineTo(14, -42); x.lineTo(10, -46); x.lineTo(-10, -46); x.closePath(); x.fill();
    x.fillStyle = '#f3efe4'; x.fillRect(-30, 18, 60, 7); x.fillStyle = GOLD; x.fillRect(-5, 17, 10, 9);
    x.fillStyle = GOLD; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(0, -22 + i * 13, 3.2, 0, 7); x.fill(); }
    for (const sx of [-1, 1]) { x.fillStyle = GOLD; x.beginPath(); x.ellipse(sx * 26, -40, 11, 5, sx * 0.2, 0, 7); x.fill(); x.strokeStyle = '#a8781c'; x.lineWidth = 1.5; for (let k = -2; k <= 2; k++) { x.beginPath(); x.moveTo(sx * 26 + k * 4, -36); x.lineTo(sx * 26 + k * 4, -30); x.stroke(); } }
    /* hoofd: blozende wangen, snorretje */
    x.fillStyle = '#f2c9a5'; x.beginPath(); x.arc(0, -64, 23, 0, 7); x.fill();
    x.fillStyle = 'rgba(230,110,90,.35)'; x.beginPath(); x.arc(13, -56, 6, 0, 7); x.fill();
    x.fillStyle = '#fff'; for (const ex of [-3, 11]) { x.beginPath(); x.ellipse(ex + look * 2, -67, 5, 5.5, 0, 0, 7); x.fill(); }
    x.fillStyle = IK; for (const ex of [-3, 11]) { x.beginPath(); x.arc(ex + look * 3.5, -66.5, 2.8, 0, 7); x.fill(); }
    x.fillStyle = '#e0a888'; x.beginPath(); x.ellipse(20, -60, 5, 4, 0, 0, 7); x.fill();
    x.fillStyle = '#5a3a22'; x.beginPath(); x.moveTo(4, -52); x.quadraticCurveTo(12, -58, 22, -53); x.quadraticCurveTo(13, -48, 4, -52); x.fill();
    /* kepi met klep, gouden band en pluim */
    x.fillStyle = '#1c3268'; x.beginPath(); x.moveTo(-20, -80); x.lineTo(-16, -104); x.lineTo(18, -104); x.lineTo(22, -80); x.closePath(); x.fill();
    x.fillStyle = GOLD; x.fillRect(-20, -86, 42, 5); x.beginPath(); x.arc(2, -95, 4, 0, 7); x.fill();
    x.fillStyle = IK; x.beginPath(); x.moveTo(6, -80); x.quadraticCurveTo(24, -82, 32, -76); x.quadraticCurveTo(20, -74, 6, -77); x.fill();
    x.fillStyle = '#c0402a'; x.beginPath(); x.ellipse(-12 + Math.sin(sec * 6) * 2, -116, 6, 13, -0.2, 0, 7); x.fill();
    /* sousafoon: glanzende buis om het lijf, ventielen, witte handschoen, grote beker naar voren boven het hoofd */
    const brass = (lw, col) => { x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); x.ellipse(-6, 6, 44, 33, 0.18, 0.5, Math.PI * 2.05); x.stroke(); };
    brass(16, '#b8861c'); brass(10, '#e2b33a'); brass(3, '#fff0b0');
    x.fillStyle = '#c9971f'; for (let k = 0; k < 3; k++) { x.fillRect(16 + k * 7, -8, 5, 16); x.fillStyle = '#fff0b0'; x.fillRect(16 + k * 7, -12, 5, 4); x.fillStyle = '#c9971f'; }
    x.fillStyle = '#f3efe4'; x.beginPath(); x.ellipse(26, 6, 10, 8, 0, 0, 7); x.fill();
    x.restore();
  }
  /* een Maastrichts huis: baksteen met mergelbanden, trapgevel of klokgevel, verlichte ramen met luiken */
  function mHuis(x, bx, gy, i, s, sec) {
    const r = (k) => rnd(i * 13 + k), W = 220 * s, H = (300 + r(1) * 170) * s, top = gy - H;
    const BR = ['#8e3b2a', '#a5492f', '#7a3324', '#94563a', '#b0603c'][Math.floor(r(2) * 5)], ML = '#e6dcc2', LUIK = ['#2e5e3a', '#7a2418', '#24407a'][Math.floor(r(3) * 3)];
    x.fillStyle = BR; x.fillRect(bx, top, W, H);
    /* gevel */
    const gt = r(4);
    x.beginPath();
    if (gt < 0.45) { const st = 4, sw = W / (st * 2); x.moveTo(bx, top); for (let k = 0; k < st; k++) { x.lineTo(bx + k * sw, top - (k + 1) * 26 * s); x.lineTo(bx + (k + 1) * sw, top - (k + 1) * 26 * s); } for (let k = st; k > 0; k--) { x.lineTo(bx + W - (k) * sw, top - k * 26 * s); x.lineTo(bx + W - (k - 1) * sw, top - (k - 1) * 26 * s); } }
    else if (gt < 0.75) { x.moveTo(bx, top); x.quadraticCurveTo(bx + W * 0.05, top - 60 * s, bx + W * 0.3, top - 70 * s); x.quadraticCurveTo(bx + W * 0.5, top - 130 * s, bx + W * 0.7, top - 70 * s); x.quadraticCurveTo(bx + W * 0.95, top - 60 * s, bx + W, top); }
    else { x.moveTo(bx, top); x.lineTo(bx + W / 2, top - 90 * s); x.lineTo(bx + W, top); }
    x.closePath(); x.fill();
    /* mergelbanden */
    x.fillStyle = ML; for (let k = 0; k < 3; k++) x.fillRect(bx, top + (k + 1) * H / 3.6, W, 8 * s); x.fillRect(bx, gy - 26 * s, W, 26 * s);
    /* ramen */
    const rows = Math.max(2, Math.floor(H / (110 * s))), cols = 2;
    for (let ry = 0; ry < rows; ry++) for (let cx = 0; cx < cols; cx++) {
      const wx = bx + W * (0.2 + cx * 0.42), wy = top + 30 * s + ry * (H - 120 * s) / rows, ww = W * 0.22, wh = 64 * s;
      if (ry === rows - 1 && cx === (r(5) < 0.5 ? 0 : 1)) { x.fillStyle = '#3a2418'; rrect(x, wx, gy - 26 * s - 96 * s, ww, 96 * s, 10 * s); x.fill(); x.fillStyle = GOLD; x.beginPath(); x.arc(wx + ww * 0.8, gy - 75 * s, 3 * s, 0, 7); x.fill(); continue; }
      const lit = r(10 + ry * 3 + cx) > 0.28, fl = lit ? 0.85 + Math.sin(sec * 2 + i + ry) * 0.05 : 0;
      x.fillStyle = LUIK; x.fillRect(wx - 12 * s, wy, 10 * s, wh); x.fillRect(wx + ww + 2 * s, wy, 10 * s, wh);
      x.fillStyle = ML; x.fillRect(wx - 4 * s, wy - 6 * s, ww + 8 * s, 6 * s); x.fillRect(wx - 4 * s, wy + wh, ww + 8 * s, 6 * s);
      x.fillStyle = lit ? `rgba(255,${200 + Math.round(fl * 20)},120,${fl})` : '#2a2236'; x.fillRect(wx, wy, ww, wh);
      if (lit) glow(x, wx + ww / 2, wy + wh / 2, 70 * s, '#ffcf6a', 0.25);
      x.strokeStyle = '#efe6d0'; x.lineWidth = 3 * s; x.beginPath(); x.moveTo(wx + ww / 2, wy); x.lineTo(wx + ww / 2, wy + wh); x.moveTo(wx, wy + wh * 0.42); x.lineTo(wx + ww, wy + wh * 0.42); x.stroke();
    }
    /* naad tussen de huizen */
    x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(bx + W - 3 * s, top, 3 * s, H);
  }
  /* de letters over de film (of over de tekening als de film er niet is) */
  /* donker balkje dat meegroeit met de (zelf getypte) tekst; leeg = geen balkje */
  function vrBalk(x, tx, pad, min, max, hoog) { const tw = x.measureText(tx).width, b = clamp(tw + pad, min, max); x.fillStyle = 'rgba(20,14,34,.75)'; rrect(x, -b / 2, -hoog / 2, b, hoog, hoog / 2); x.fill(); return b - pad; }
  function vrTekst(x, w, h, u, sec, FOUND, film) {
    const s = h / 1080;
    /* titel */
    if (u < FOUND) { const tx = TX('WAAR IS HET VRIJTHOF?'), ta = eBack(seg(u, 0.3, 0.9)) * (film ? 1 - eIn(seg(u, 6.2, 6.7)) + eBack(seg(u, 32.4, 33)) : 1); if (ta > 0 && tx.trim()) { x.save(); x.translate(w / 2, h * 0.09); x.scale(ta, ta); x.font = font(64 * s); const mx = vrBalk(x, tx, 80 * s, 300 * s, w * 0.92, 112 * s); slab(x, tx, 0, 4 * s, 64 * s, GOLD, { max: mx }); x.restore(); } }
    else {
      const g2 = eBack(seg(u, FOUND, FOUND + 0.6));
      for (let i = 0; i < 70; i++) { const qq = ((u - FOUND) * (0.22 + rnd(i) * 0.2) + rnd(i + 9) * 0.2); if (qq > 1.1) continue; x.save(); x.translate(rnd(i + 3) * w + Math.sin(sec * 2 + i) * 30 * s, -30 * s + qq * h); x.rotate(sec * 4 + i); x.fillStyle = [R, GOLD, G, '#ff5ac8', '#5fd8ff'][i % 5]; x.fillRect(-9 * s, -4 * s, 18 * s, 8 * s); x.restore(); }
      const gy2 = film ? 0.08 : 0.13, gs = film ? 0.72 : 1, sy = film ? 0.945 : 0.24, t1 = TX('GEVONDEN!'), t2 = TX('HET LAG AL DIE TIJD ACHTER HEN'); /* in de film blijven de torens vrij */
      if (g2 > 0 && t1.trim()) { x.save(); x.translate(w / 2, h * gy2); x.scale(g2 * gs, g2 * gs); x.font = font(100 * s); const mx = vrBalk(x, t1, 150 * s, 420 * s, w * 0.92 / gs, 160 * s); slab(x, t1, 0, -6 * s, 100 * s, GOLD, { max: mx }); x.restore(); }
      const g3 = eOut(seg(u, FOUND + 0.7, FOUND + 1.2)); if (g3 > 0 && t2.trim()) { x.save(); x.globalAlpha = g3; x.translate(w / 2, h * sy); x.font = `600 ${34 * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${8 * s}px`; const mx = vrBalk(x, t2, 60 * s, 240 * s, w * 0.94, 60 * s); x.fillStyle = '#fff4d6'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t2, 4 * s, 0, mx); x.restore(); }
    }
  }
  /* wegwijzer in de film (7-13 s): zelf getypte tekst komt precies op de plek van het bord. Zelfde camerabaan als in Blender. [hoogte, draai, kant, kleur bij paal, kleur bij punt] */
  const VRB = [[3.55, 0.16, -1, '#c3b8ae', '#cfc5ba'], [3.12, -0.12, 1, '#cec3b9', '#bab1aa'], [2.69, 0.05, -1, '#c7bdb4', '#d6cbc0'], [2.26, -0.22, 1, '#d0c5bb', '#bcb2aa']];
  function vrBordPunt(q) {
    const e = seg(q, 0, 6), m = e * e * (3 - 2 * e), P = [-0.9 + 1.1 * m, -6.5 + m, 1.35 + 0.35 * m];
    let f = [0.45 - P[0], 1.5 - P[1], 2 - P[2]], l = Math.hypot(...f); f = f.map((v) => v / l); l = Math.hypot(f[0], f[1]);
    const r = [f[1] / l, -f[0] / l, 0], o = [r[1] * f[2], -r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    return ([z, ri, g], a, b) => { const k = 0.035 * g, x0 = g * a * Math.cos(k) + b * Math.sin(k), z0 = -g * a * Math.sin(k) + b * Math.cos(k), X = [1.75 + x0 * Math.cos(ri) - P[0], -0.29 + x0 * Math.sin(ri) - P[1], z + z0 - P[2]], d = X[0] * f[0] + X[1] * f[1] + X[2] * f[2], n = 1280 * 24 / 36 / d; return [640 + n * (X[0] * r[0] + X[1] * r[1]), 360 - n * (X[0] * o[0] + X[1] * o[1] + X[2] * o[2])]; };
  }
  let vrPx = null;
  function vrBorden(x, v, tf, f, ox, oy, iw) {
    if (tf < 6.8 || tf > 13.2 || !VR_TX.slice(1, 5).some((k) => TX(k) !== TXL[k][1])) return;
    const pt = vrBordPunt(clamp(tf, 7, 12.99) - 7), k = iw / 1280;
    /* rond de sceneovergang eerst kijken of het bord echt al (of nog) in beeld staat */
    if (tf < 7.3 || tf > 12.7) { try { if (!vrPx) { vrPx = document.createElement('canvas'); vrPx.width = 3; vrPx.height = 1; } const c = vrPx.getContext('2d', { willReadFrequently: true }); [0, 2, 3].forEach((i, n) => { const p = pt(VRB[i], 1.36, 0); c.drawImage(v, (p[0] - 2) * k, (p[1] - 2) * k, 4 * k, 4 * k, n, 0, 1, 1); }); const d = c.getImageData(0, 0, 3, 1).data; for (let i = 0; i < 12; i += 4) if (d[i] < 165 || d[i + 1] < 155 || d[i + 2] < 145 || d[i] - d[i + 2] > 45) return; } catch (e) { return; } }
    x.save(); x.translate(ox, oy); x.scale(f * k, f * k);
    VRB.forEach((B, i) => {
      const V = [[-0.095, -0.158], [1.41, -0.158], [1.64, 0], [1.41, 0.158], [-0.095, 0.158]].map(([a, b]) => pt(B, a, b)), a0 = pt(B, -0.1, 0), a1 = pt(B, 1.6, 0), gr = x.createLinearGradient(a0[0], a0[1], a1[0], a1[1]);
      gr.addColorStop(0, B[3]); gr.addColorStop(1, B[4]); x.fillStyle = gr; x.beginPath(); V.forEach((p, n) => (n ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); x.fill();
      const tx = TX(VR_TX[i + 1]); if (!tx.trim()) return;
      const c = pt(B, 0.68, 0), l = pt(B, 0.68 - 0.5 * B[2], 0), r = pt(B, 0.68 + 0.5 * B[2], 0), o = pt(B, 0.68, -0.1), b = pt(B, 0.68, 0.1);
      x.save(); x.transform((r[0] - l[0]) / 100, (r[1] - l[1]) / 100, (o[0] - b[0]) / 20, (o[1] - b[1]) / 20, c[0], c[1]); /* 100 eenheden = 1 meter */
      x.font = font(19); const tw = x.measureText(tx).width, q = Math.min(1, 132 / tw); x.scale(q, q); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#a92a28'; x.fillText(tx, 0, 0.6); x.restore();
    });
    x.restore();
  }
  SC.vrijthof = (x, w, h, t, st, u) => {
    const s = h / 1080, sec = t / 1000, gy = h * 0.83, FOUND = 38;
    if (SEEN) { VR_TX.forEach(TX); return; } /* tekst-editor: alle teksten op volgorde */
    const rond = st.vrman && !+st.vrT ? st.vrRond | 0 : 0, sp = st.vrman && +st.vrT ? 'vrijthof2' : 'vrijthof';
    if (u > 8) { lfFilm('concert'); lfFilm('concert2'); } /* komt hierna */
    if (st.vrman && !+st.vrT) { lfParkeer('vrijthof2', VR_ZOEK); const F2 = lfFilms.vrijthof2; if (F2) F2.baas = null; }
    { const v = lfKlaar(sp) && u > 0 ? lfBeeld(sp, vrTijd(u), w, VR_PV) : (lfFilm(sp), null);
      if (v) { const iw = v.videoWidth || v.width, ih = v.videoHeight || v.height, f = Math.max(w / iw, h / ih); x.imageSmoothingQuality = 'low'; x.drawImage(v, (w - iw * f) / 2, (h - ih * f) / 2, iw * f, ih * f); vrBorden(x, v, v.currentTime ?? vrTijd(u), f, (w - iw * f) / 2, (h - ih * f) / 2, iw); vrTekst(x, w, h, u, sec, FOUND, true);
        /* nog niet gevonden: aan het eind zacht door donker en opnieuw gaan zoeken */
        if (st.vrman && !+st.vrT) { const a = Math.max(seg(u, VR_ZOEK - 0.35, VR_ZOEK - 0.05), rond ? 1 - seg(u, 0.12, 0.5) : 0); if (a > 0) { x.save(); x.globalAlpha = a; x.fillStyle = '#141022'; x.fillRect(-2, -2, w + 4, h + 4); x.restore(); } }
        return; }
      if (lfKlaar(sp)) { x.fillStyle = '#141022'; x.fillRect(0, 0, w, h); if (u > 0.5) vrTekst(x, w, h, u, sec, FOUND, true); return; } /* de speler springt net: heel even donker */
      if (u < 1.2) { x.fillStyle = '#141022'; x.fillRect(0, 0, w, h); return; } }
    /* waar loopt hij (wereld-x) en welke kant op */
    const SEG = [[0, 9, 0, 2300], [9, 12.5, 2300, 2300], [12.5, 21, 2300, 4500], [21, 24, 4500, 4500], [24, 37.4, 4500, -1500], [37.4, 1e9, -1500, -1500]];
    const sg = SEG.find((g) => u < g[1]) || SEG[SEG.length - 1], kq = clamp((u - sg[0]) / (sg[1] - sg[0]), 0, 1), sm = kq * kq * (3 - 2 * kq);
    const X = lerp(sg[2], sg[3], sg[1] - sg[0] > 4 ? lerp(kq, sm, 0.5) : sm), moving = sg[2] !== sg[3];
    const dir = u < 22.4 ? 1 : -1, run = u > 24 && u < 37.4, xm = w * 0.5 + (u < 22.4 ? -w * 0.12 : w * 0.12) * Math.min(1, u < 22.4 ? 1 : (u - 22.4) / 2);
    const SX = (wx, par = 1) => xm + (wx - X) * s * par;
    /* avondlucht */
    { const g = x.createLinearGradient(0, 0, 0, gy); g.addColorStop(0, '#1b1838'); g.addColorStop(0.55, '#4a2d5a'); g.addColorStop(1, '#d9785a'); x.fillStyle = g; x.fillRect(0, 0, w, gy); }
    for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(255,255,255,${0.3 + 0.5 * Math.abs(Math.sin(sec * 1.3 + i))})`; x.fillRect(rnd(i) * w, rnd(i + 5) * h * 0.45, 2.4 * s, 2.4 * s); }
    x.fillStyle = '#fff4d6'; x.beginPath(); x.arc(w * 0.82, h * 0.14, 46 * s, 0, 7); x.fill(); x.fillStyle = '#4a2d5a'; x.globalAlpha = 0.0; x.globalAlpha = 1; glow(x, w * 0.82, h * 0.14, 160 * s, '#fff4d6', 0.25);
    /* verre daken (langzamer) */
    x.fillStyle = '#2a1f40'; for (let k = -2; k < 14; k++) { const fx = ((k * 260 - X * 0.3 * s) % (w + 520) + w + 520) % (w + 520) - 260, fh = (120 + rnd(k + 40) * 120) * s; x.fillRect(fx, gy - 250 * s - fh, 262 * s, fh + 260 * s); x.beginPath(); x.moveTo(fx, gy - 250 * s - fh); x.lineTo(fx + 131 * s, gy - 330 * s - fh); x.lineTo(fx + 262 * s, gy - 250 * s - fh); x.fill(); }
    /* het Vrijthof (links van het begin): plein met de Sint-Servaas en de rode Sint-Jan */
    const VX = -1500;
    if (SX(VX) > -w && SX(VX) < w * 2) {
      const cx = SX(VX - 120), ry = gy;
      /* Sint-Servaas: brede westbouw met twee torens */
      x.fillStyle = '#cfc4a4'; x.fillRect(cx - 520 * s, ry - 420 * s, 360 * s, 420 * s);
      for (const tx of [-520, -260]) { x.fillStyle = '#c2b694'; x.fillRect(cx + tx * s, ry - 600 * s, 100 * s, 200 * s); x.fillStyle = '#4e5f58'; x.beginPath(); x.moveTo(cx + (tx - 8) * s, ry - 600 * s); x.lineTo(cx + (tx + 50) * s, ry - 720 * s); x.lineTo(cx + (tx + 108) * s, ry - 600 * s); x.fill(); x.fillStyle = '#ffd88a'; x.fillRect(cx + (tx + 38) * s, ry - 560 * s, 24 * s, 60 * s); }
      x.fillStyle = '#4e5f58'; x.beginPath(); x.moveTo(cx - 530 * s, ry - 420 * s); x.lineTo(cx - 340 * s, ry - 500 * s); x.lineTo(cx - 150 * s, ry - 420 * s); x.fill();
      x.fillStyle = '#3a2418'; rrect(x, cx - 380 * s, ry - 170 * s, 80 * s, 170 * s, 40 * s); x.fill();
      x.fillStyle = '#ffd88a'; for (const wx of [-470, -230]) { rrect(x, cx + wx * s, ry - 330 * s, 36 * s, 90 * s, 18 * s); x.fill(); }
      /* Sint-Jan: rode gotische toren */
      x.fillStyle = '#d8ccb0'; x.fillRect(cx - 120 * s, ry - 300 * s, 220 * s, 300 * s);
      x.fillStyle = '#b8402e'; x.fillRect(cx - 50 * s, ry - 700 * s, 90 * s, 400 * s); x.fillStyle = '#9a3224'; x.fillRect(cx - 50 * s, ry - 700 * s, 14 * s, 400 * s);
      x.fillStyle = '#b8402e'; x.beginPath(); x.moveTo(cx - 60 * s, ry - 700 * s); x.lineTo(cx - 5 * s, ry - 880 * s); x.lineTo(cx + 50 * s, ry - 700 * s); x.fill();
      x.fillStyle = '#ffd88a'; for (let k = 0; k < 3; k++) { rrect(x, cx - 18 * s, ry - (660 - k * 110) * s, 26 * s, 64 * s, 13 * s); x.fill(); }
      /* lichtjes over het plein */
      for (let k = 0; k < 3; k++) { const ax = cx - 560 * s + k * 230 * s, bx2 = ax + 230 * s; for (let j = 0; j <= 12; j++) { const q = j / 12, lx = lerp(ax, bx2, q), ly = ry - 330 * s + Math.sin(q * Math.PI) * 50 * s; led(x, lx, ly, 5 * s, ['#ffd23f', '#ff5ac8', '#5fd8ff'][(j + k) % 3], 0.6 + 0.4 * Math.sin(sec * 4 + j)); } }
      /* bomen */
      for (let k = 0; k < 4; k++) { const tx = cx + (180 + k * 150) * s; x.fillStyle = '#4a3020'; x.fillRect(tx - 6 * s, ry - 120 * s, 12 * s, 120 * s); x.fillStyle = '#2f4a2a'; x.beginPath(); x.arc(tx, ry - 160 * s, 60 * s, 0, 7); x.fill(); for (let j = 0; j < 6; j++) led(x, tx + Math.cos(j * 1.2 + k) * 42 * s, ry - 160 * s + Math.sin(j * 1.9) * 36 * s, 4 * s, '#ffe9a0', 0.5 + 0.5 * Math.sin(sec * 3 + j + k)); }
    }
    /* de straat met huizen (tussen het plein en de Maas) */
    const K0 = Math.floor((X - (xm / s) - 400) / 220), K1 = Math.ceil((X + (w - xm) / s + 400) / 220);
    for (let k = K0; k <= K1; k++) { const wx = k * 220; if (wx < -1000 || wx > 4400) continue; mHuis(x, SX(wx), gy, k + 50, s, sec); }
    /* de Maas met een kade en de brug in de verte */
    if (SX(4620) < w) { const qx = SX(4620); x.fillStyle = '#1e2a4a'; x.fillRect(qx, gy - 6 * s, w - qx + 10, h - gy + 6 * s);
      x.fillStyle = '#3a3050'; for (let k = 0; k < 6; k++) { x.beginPath(); x.arc(qx + (300 + k * 260) * s, gy - 40 * s, 110 * s, Math.PI, 0); x.lineTo(qx + (410 + k * 260) * s, gy - 40 * s); x.fill(); } x.fillRect(qx + 190 * s, gy - 175 * s, 1600 * s, 30 * s);
      for (let k = 0; k < 14; k++) { x.fillStyle = `rgba(255,210,120,${0.25 + 0.2 * Math.sin(sec * 2 + k)})`; x.fillRect(qx + (40 + k * 110) * s + Math.sin(sec + k) * 8 * s, gy + (30 + (k % 4) * 34) * s, 60 * s, 4 * s); }
      x.strokeStyle = '#2b2b2b'; x.lineWidth = 6 * s; x.beginPath(); x.moveTo(qx, gy - 60 * s); x.lineTo(qx + 2000 * s, gy - 60 * s); x.stroke(); for (let k = 0; k < 20; k++) { x.beginPath(); x.moveTo(qx + k * 60 * s, gy - 60 * s); x.lineTo(qx + k * 60 * s, gy); x.stroke(); }
      x.font = font(60 * s); x.fillStyle = 'rgba(255,255,255,.25)'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('MAAS', qx + 600 * s, gy + 110 * s); }
    /* kasseien */
    { const ex = Math.min(w, SX(4620)); x.fillStyle = '#4a4458'; x.fillRect(0, gy, ex, h - gy); x.fillStyle = '#5a536a'; for (let r2 = 0; r2 < 5; r2++) for (let k = -2; k < 30; k++) { const cx = ((k * 70 + (r2 % 2) * 35) * s - (X * s) % (70 * s)), cy = gy + (14 + r2 * 34) * s; if (cx > ex) continue; rrect(x, cx, cy, 60 * s, 26 * s, 10 * s); x.fill(); } }
    /* vlaggetjes en lichtjes boven de straat */
    for (let k = Math.floor((X - 1600) / 440); k <= Math.ceil((X + 1600) / 440); k++) { const ax = SX(k * 440), bx2 = SX(k * 440 + 440), yy = gy - 470 * s; if (k * 440 < -1000 || k * 440 > 4200) continue;
      x.strokeStyle = 'rgba(30,20,30,.7)'; x.lineWidth = 2 * s; x.beginPath(); for (let j = 0; j <= 16; j++) { const q = j / 16; x.lineTo(lerp(ax, bx2, q), yy + Math.sin(q * Math.PI) * 60 * s); } x.stroke();
      for (let j = 1; j < 16; j++) { const q = j / 16, fx = lerp(ax, bx2, q), fy = yy + Math.sin(q * Math.PI) * 60 * s; if (j % 2) { x.fillStyle = [R, GOLD, G][(j + k) % 3]; x.beginPath(); x.moveTo(fx - 12 * s, fy); x.lineTo(fx + 12 * s, fy); x.lineTo(fx + Math.sin(sec * 3 + j) * 3 * s, fy + 30 * s); x.fill(); } else led(x, fx, fy + 4 * s, 5 * s, '#ffe9a0', 0.55 + 0.45 * Math.sin(sec * 5 + j + k)); } }
    /* de wegwijzer die alle kanten op wijst */
    { const px = SX(2560); if (px > -300 * s && px < w + 300 * s) { const py = gy;
      x.fillStyle = '#5a4030'; x.fillRect(px - 8 * s, py - 420 * s, 16 * s, 420 * s);
      [[-1, 0, -0.08, VR_TX[1]], [1, 1, 0.06, VR_TX[2]], [-1, 2, 0.2, VR_TX[4]]].forEach(([d2, k, rot, tx]) => { x.save(); x.translate(px, py - (390 - k * 74) * s); x.rotate(rot + Math.sin(sec * 2 + k) * 0.02); x.scale(d2, 1);
        x.fillStyle = CR; x.beginPath(); x.moveTo(0, -28 * s); x.lineTo(230 * s, -28 * s); x.lineTo(268 * s, 0); x.lineTo(230 * s, 28 * s); x.lineTo(0, 28 * s); x.closePath(); x.fill(); x.strokeStyle = R; x.lineWidth = 4 * s; x.stroke();
        x.scale(d2, 1); x.font = font(30 * s); x.fillStyle = R; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(tx, d2 * 120 * s, 2 * s, 210 * s); x.restore(); }); } }
    /* tubaspeler met muzieknootjes */
    const walking = moving && u < FOUND, look = !moving ? Math.sin(sec * 2.6) : dir > 0 ? 1 : 1;
    if (walking || u >= FOUND) for (let i = 0; i < 5; i++) { const ph = (sec * (run ? 1.2 : 0.7) + i * 0.2) % 1; x.save(); x.globalAlpha = Math.sin(ph * Math.PI); x.fillStyle = u >= FOUND ? GOLD : '#fff4d6'; x.font = `${46 * s}px serif`; x.textAlign = 'center'; x.fillText(i % 2 ? '♪' : '♫', xm + dir * (50 + ph * 170) * s + Math.sin(ph * 8 + i) * 16 * s, gy - (400 + ph * 200) * s); x.restore(); }
    tubaMan(x, xm, gy - 92 * 1.7 * s, 1.7 * s, sec, walking, dir, look, run);
    /* vraagtekens */
    if (!moving && u < FOUND) { const v = u - sg[0]; for (let i = 0; i < 3; i++) { const a = clamp(v * 2.5 - i * 0.45, 0, 1); if (a <= 0) continue; slab(x, '?', xm + (i - 1) * 70 * s, gy - 470 * s - Math.sin(sec * 4 + i) * 12 * s - (i % 2) * 24 * s, (80 + i * 14) * s * eBack(a), GOLD, {}); } }
    vrTekst(x, w, h, u, sec, FOUND, false);
  };
  /* klein polaroidje rechts op de kaart met een voorproefje van de act-animatie (die als derde komt) */
  function teaser(x, cw, ch, u, li, S) {
    const k = u - 4.4, gone = seg(k, 4, 4.4), pop = eBack(clamp(k / 0.55, 0, 1)) * (1 - gone * gone); if (pop <= 0.01) return;
    const iw = cw * 0.18, ih = iw * 9 / 16, pad = iw * 0.05, fw = iw + pad * 2, fh = ih + pad * 4.2;
    const px = cw * 0.865, py = ch * 0.69 + Math.sin(u * 1.6) * 4 * S, rot = 0.07 + Math.sin(u * 1.1) * 0.015 + (1 - clamp(k / 0.55, 0, 1)) * 0.5;
    x.save(); x.translate(px, py); x.rotate(rot); x.scale(pop, pop);
    /* schaduw en wit fotokader */
    x.save(); x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 24 * S; x.shadowOffsetY = 10 * S; x.fillStyle = '#fffdf7'; x.fillRect(-fw / 2, -fh / 2, fw, fh); x.restore();
    /* het filmpje: de act-animatie zelf, klein en al bewegend */
    const ix = -iw / 2, iy = -fh / 2 + pad, s2 = ih / 1080, sec = 2.5 + k;
    x.save(); x.beginPath(); x.rect(ix, iy, iw, ih); x.clip(); x.translate(ix, iy);
    try { if (li === 3) { ACTA[3](x, iw, ih, sec, s2, false); ACTA[3](x, iw, ih, sec, s2, true); } else ACTA[li](x, iw, ih, sec, s2); } catch (e) { x.fillStyle = '#333'; x.fillRect(0, 0, iw, ih); }
    /* glans en een rood opname-bolletje */
    { const g = x.createLinearGradient(0, 0, iw, ih); g.addColorStop(0, 'rgba(255,255,255,.18)'); g.addColorStop(0.45, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, iw, ih); }
    if ((u % 1.2) < 0.75) { x.fillStyle = '#e53935'; x.beginPath(); x.arc(iw - 16 * S, 16 * S, 7 * S, 0, 7); x.fill(); }
    x.restore();
    x.strokeStyle = 'rgba(0,0,0,.12)'; x.lineWidth = 2 * S; x.strokeRect(ix, iy, iw, ih);
    /* onderschrift, met de hand */
    x.fillStyle = INK; x.font = `italic 700 ${30 * S}px Georgia, serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(TX('Straks op ’t podium!'), 0, fh / 2 - pad * 1.6, fw - pad * 2);
    /* plakbandje */
    x.save(); x.translate(0, -fh / 2); x.rotate(-0.06); x.fillStyle = 'rgba(242,214,140,.85)'; x.fillRect(-iw * 0.18, -12 * S, iw * 0.36, 24 * S); x.restore();
    x.restore();
  }
  function kaartInhoud(x, cw, ch, t, u, li, zoom) {
    const S = ch / 1080, th = THEME[li], loc = LOCS[li], sec = t / 1000;
    { const g = x.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, th.sky); g.addColorStop(0.75, '#fffaf0'); g.addColorStop(1, '#fff'); x.fillStyle = g; x.fillRect(0, 0, cw, ch); }
    rays(x, cw / 2, ch * 0.98, Math.hypot(cw, ch), t, 18, 'rgba(255,255,255,.55)', 0.5);
    { const rz = ch * 0.1 + (1 - eOut(seg(u, 0.4, 2.2))) * ch * 0.45;
      sil2(x, cw, ch, li, th.sil, 1, rz);
      if (li === 0) { /* kabelbaan van de ruïne naar de Wilhelminatoren, met gondeltjes */
        const X = (v) => (cw - 1920 * S) / 2 + v * S, Y = (v) => v * S + rz, KB = [[725, 846], [960, 826], [1220, 813], [1478, 800]];
        x.save(); x.strokeStyle = th.sil; x.lineWidth = Math.max(1.5, 3 * S); x.beginPath(); KB.forEach(([a, b2], i) => (i ? x.lineTo(X(a), Y(b2)) : x.moveTo(X(a), Y(b2)))); x.stroke();
        for (let i = 0; i < 5; i++) {
          const q = ((sec * 0.04 + i / 5) % 1) * 3, sg = Math.min(2, Math.floor(q)), f = q - sg, [a0, b0] = KB[sg], [a1, b1] = KB[sg + 1], gx = X(lerp(a0, a1, f)), gy = Y(lerp(b0, b1, f));
          x.fillStyle = th.sil; x.fillRect(gx - 1 * S, gy, 2 * S, 12 * S); rrect(x, gx - 11 * S, gy + 11 * S, 22 * S, 17 * S, 3 * S); x.fill();
          x.fillStyle = th.a || '#f2c84b'; x.fillRect(gx - 8 * S, gy + 14 * S, 16 * S, 6 * S);
        }
        x.restore(); }
    }
    /* 'Groete vanoet' */
    const ga = eOut(seg(u, 0.8, 1.4));
    if (ga > 0) { x.save(); x.globalAlpha *= ga; x.fillStyle = th.c; x.font = `italic 600 ${64 * S}px Georgia, serif`; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText('Groete vanoet', cw / 2, ch * 0.2 + (1 - ga) * 20 * S); x.restore(); }
    /* plaatsnaam: letter voor letter */
    /* naam op de kaart: k = zoals ze het daar zelf zeggen (bv. Zitterd), anders de gewone naam */
    const N = TX((loc.k || loc.n).toUpperCase()), base = ch * 0.4;
    let F = 250 * S; x.save(); x.font = font(F); x.textBaseline = 'alphabetic'; x.lineJoin = 'round';
    { const w0 = x.measureText(N).width + (N.length - 1) * 6 * S + F * 0.14; if (w0 > cw * 0.86) { F *= cw * 0.86 / w0; x.font = font(F); } }
    const ws = [...N].map((c) => x.measureText(c).width), tot = ws.reduce((a, b) => a + b, 0) + (N.length - 1) * 6 * S;
    let px = (cw - tot) / 2;
    [...N].forEach((c, i) => {
      const k = eBack(seg(u, 1.0 + i * 0.08, 1.55 + i * 0.08)), wob = u > 4 ? Math.sin(sec * 2.2 + i * 0.7) * 4 * S : 0;
      if (k > 0) { x.save(); x.translate(px + ws[i] / 2, base - (1 - k) * ch * 0.5 + wob); x.rotate((1 - k) * (i % 2 ? 0.5 : -0.5));
        x.shadowColor = 'rgba(0,0,0,.25)'; x.shadowBlur = 12 * S; x.shadowOffsetY = 8 * S;
        x.lineWidth = F * 0.14; x.strokeStyle = '#fff'; x.textAlign = 'center'; x.strokeText(c, 0, 0); x.shadowColor = 'transparent';
        x.fillStyle = th.c; x.fillText(c, 0, 0); x.restore(); }
      px += ws[i] + 6 * S;
    });
    /* glinstering over de naam */
    const gp = u > 4.3 ? ((u - 4.3) % 3) / 0.9 : 2;
    if (gp < 1) { const sx = lerp((cw - tot) / 2 - 200 * S, (cw + tot) / 2 + 200 * S, eInOut(gp)), lg = x.createLinearGradient(sx - 90 * S, 0, sx + 90 * S, 0);
      lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.5, 'rgba(255,255,255,.85)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
      x.globalCompositeOperation = 'source-atop'; x.fillStyle = lg; let qx = (cw - tot) / 2; [...N].forEach((c, i) => { x.textAlign = 'center'; x.fillText(c, qx + ws[i] / 2, base); qx += ws[i] + 6 * S; }); x.globalCompositeOperation = 'source-over';
      const sp = Math.sin(clamp((gp - 0.2) / 0.6, 0, 1) * Math.PI); if (sp > 0) sparkle(x, sx, base - F * 0.75, 40 * S * sp, '#fff', 1); }
    x.restore();
    /* ondertitel van de plaats */
    const ta = eOut(seg(u, 1.9, 2.5));
    if (ta > 0) { x.save(); x.globalAlpha *= ta; x.fillStyle = INK; x.font = `600 ${40 * S}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${4 * S}px`; x.textAlign = 'center'; x.fillText(th.tag.toUpperCase(), cw / 2, base + 66 * S); x.restore(); }
    /* de act in een pil: staat uit (alleen 'Groete vanoet …' op de kaart) */
    const pa = 0;
    if (pa > 0) {
      const txt = loc.act.toUpperCase(); x.save(); x.font = `700 ${58 * S}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${5 * S}px`;
      const tw = x.measureText(txt).width, pw = tw + 90 * S, ph = 96 * S, py = base + 105 * S;
      x.translate(cw / 2, py + ph / 2); x.scale(pa, pa);
      x.shadowColor = 'rgba(0,0,0,.3)'; x.shadowBlur = 20 * S; x.shadowOffsetY = 8 * S; x.fillStyle = th.c; rrect(x, -pw / 2, -ph / 2, pw, ph, ph / 2); x.fill(); x.shadowColor = 'transparent';
      x.strokeStyle = th.a; x.lineWidth = 5 * S; x.stroke();
      x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 0, 4 * S); x.restore();
    }
    /* postzegel en stempel (verdwijnen als we inzoomen) */
    const za = 1 - zoom, st = seg(u, 1.5, 1.75);
    if (za > 0 && st > 0) {
      x.save(); x.globalAlpha *= za; const sw = 190 * S, sh = 230 * S, sx = cw - sw - 60 * S, sy = 55 * S, sk = lerp(1.8, 1, eOut(st));
      x.translate(sx + sw / 2, sy + sh / 2); x.rotate(0.06); x.scale(sk, sk); x.globalAlpha *= clamp(st * 2, 0, 1);
      x.shadowColor = 'rgba(0,0,0,.2)'; x.shadowBlur = 8 * S; x.fillStyle = '#fff'; x.fillRect(-sw / 2, -sh / 2, sw, sh); x.shadowColor = 'transparent';
      x.fillStyle = th.sky; const pr = 7 * S;
      for (let i = 0; i <= 10; i++) { const fx = -sw / 2 + i * sw / 10; x.beginPath(); x.arc(fx, -sh / 2, pr, 0, 7); x.arc(fx, sh / 2, pr, 0, 7); x.fill(); }
      for (let i = 0; i <= 12; i++) { const fy = -sh / 2 + i * sh / 12; x.beginPath(); x.arc(-sw / 2, fy, pr, 0, 7); x.arc(sw / 2, fy, pr, 0, 7); x.fill(); }
      x.fillStyle = th.c; x.fillRect(-sw / 2 + 16 * S, -sh / 2 + 16 * S, sw - 32 * S, sh - 32 * S);
      x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = font(92 * S); x.fillText('11', 0, -14 * S);
      x.font = `700 ${26 * S}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${3 * S}px`; x.fillText('LIMBURG', 0, 62 * S);
      x.restore();
      /* poststempel */
      const pk = seg(u, 1.75, 1.95);
      if (pk > 0) { x.save(); x.globalAlpha *= za * 0.6 * pk; x.strokeStyle = INK; x.fillStyle = INK; x.lineWidth = 5 * S; const cx = cw - 300 * S, cy = 200 * S, r = 95 * S;
        x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke(); x.beginPath(); x.arc(cx, cy, r * 0.72, 0, 7); x.stroke();
        x.font = `700 ${30 * S}px "IBM Plex Sans Condensed", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('BAEK', cx, cy - 14 * S); x.fillText('11·11', cx, cy + 20 * S);
        for (let r2 = 0; r2 < 4; r2++) { x.beginPath(); for (let k = 0; k <= 30; k++) { const qx = cx - r * 3.2 + k * 10 * S, qy = cy - 45 * S + r2 * 30 * S + Math.sin(k * 0.7) * 7 * S; k ? x.lineTo(qx, qy) : x.moveTo(qx, qy); } x.stroke(); }
        x.restore(); }
    }
    /* teaser van de act-animatie: een polaroidje met de act al bewegend erin, 'straks!' */
    /* polaroidje met een voorproefje van de act: staat uit */
    /* confetti na het inzoomen */
    if (zoom > 0.5) { const cols = [th.c, th.a, GOLD, R, '#fff']; for (let i = 0; i < 40; i++) { const fy = ((sec * (60 + rnd(i) * 70) * S + rnd(i + 9) * ch) % (ch + 40 * S)) - 20 * S, fx = rnd(i + 3) * cw + Math.sin(sec * 1.5 + i) * 30 * S;
      x.save(); x.globalAlpha *= 0.8 * clamp((zoom - 0.5) * 2, 0, 1); x.translate(fx, fy); x.rotate(sec * 2 + i); x.fillStyle = cols[i % cols.length]; x.fillRect(-8 * S, -4 * S, 16 * S, 8 * S); x.restore(); } }
  }
  /* ansichtkaart: eerst vliegt de postduif met de kaart als silhouet langs een grote gouden maan (filmopening), dan brengt hij de kaart,
     en tot slot vliegt hij recht op de camera af: zijn vleugel veegt over het beeld en daarachter staat de grote kaart */
  const KAART_IN = 2.6, eIn = (k) => k * k * k;
  let kaartSil = null;
  function kaartMaan(x, w, h, t, u) {
    const s = h / 1080, sec = t / 1000, a = 1 - seg(u, 2.35, 2.8); if (a <= 0) return;
    x.save(); x.globalAlpha *= a;
    { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#05081a'); g.addColorStop(1, '#141a3a'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
    for (let i = 0; i < 70; i++) { x.globalAlpha = a * (0.25 + 0.6 * Math.abs(Math.sin(sec * (0.7 + rnd(i) * 1.6) + i))); x.fillStyle = '#fff'; x.beginPath(); x.arc(rnd(i + 1) * w, rnd(i + 2) * h * 0.8, (0.7 + rnd(i + 3) * 1.6) * s, 0, 7); x.fill(); }
    x.globalAlpha = a;
    const mx = w * 0.56, my = h * 0.45 - eOut(seg(u, 0, 1.6)) * h * 0.04, mr = h * 0.34 * (0.94 + 0.06 * eOut(seg(u, 0, 1.2)));
    { const g = x.createRadialGradient(mx, my, mr * 0.95, mx, my, mr * 1.9); g.addColorStop(0, 'rgba(242,182,50,.45)'); g.addColorStop(1, 'rgba(242,182,50,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
    { const g = x.createRadialGradient(mx - mr * 0.3, my - mr * 0.3, mr * 0.1, mx, my, mr); g.addColorStop(0, '#fff3cf'); g.addColorStop(0.7, '#f7cf6a'); g.addColorStop(1, '#eab34a'); x.fillStyle = g; x.beginPath(); x.arc(mx, my, mr, 0, 7); x.fill(); }
    x.save(); x.globalAlpha = a * 0.22; x.fillStyle = '#c98a1a'; for (const [p, q, r] of [[-0.35, -0.2, 0.16], [0.28, 0.18, 0.11], [0.05, 0.42, 0.08], [0.4, -0.35, 0.06]]) { x.beginPath(); x.arc(mx + p * mr, my + q * mr, r * mr, 0, 7); x.fill(); } x.restore();
    /* de duif met de kaart, als zwart silhouet: vliegt in een boog langs de maan */
    const k = seg(u, 0.1, 2.75), px = lerp(-w * 0.18, w * 1.2, k), py = my - mr * 0.15 + Math.sin(k * Math.PI) * -h * 0.08 + Math.sin(sec * 7) * 6 * s, z = h / 1080 * 1.5, r0 = -0.08 + Math.sin(sec * 3.5) * 0.03;
    if (!kaartSil) kaartSil = document.createElement('canvas');
    if (kaartSil.width !== w || kaartSil.height !== h) { kaartSil.width = w; kaartSil.height = h; }
    const y = kaartSil.getContext('2d'); y.clearRect(0, 0, w, h); y.save(); y.translate(px, py); y.rotate(r0);
    y.save(); y.translate(20 * z, 72 * z); y.rotate(0.1 + Math.sin(sec * 3.5 + 1) * 0.05); y.fillRect(-150 * z, 0, 300 * z, 190 * z); y.restore();
    duif(y, 0, 0, z, { f: Math.sin(sec * 16), feet: true }); y.restore();
    y.globalCompositeOperation = 'source-in'; y.fillStyle = '#070a18'; y.fillRect(0, 0, w, h); y.globalCompositeOperation = 'source-over';
    x.drawImage(kaartSil, 0, 0);
    /* heuvels van Limburg onderaan */
    x.fillStyle = '#070a18'; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= 24; i++) x.lineTo(i / 24 * w, h * (0.88 + Math.sin(i * 1.3) * 0.025 + Math.sin(i * 0.45) * 0.03)); x.lineTo(w, h); x.closePath(); x.fill();
    x.restore();
  }
  /* na 'Groete vanoet …': de postduif komt nog een paar keer terug en laat telkens een polaroid met een foto van de plaats op de kaart vallen */
  const KF_T0 = 3.55, KF_DT = 1.3;
  function kfList(st, li) {
    const A0 = Array.isArray(st.kfoto) && Array.isArray(st.kfoto[li]) ? st.kfoto[li] : [], out = [];
    for (let i = 0; i < 4; i++) { const q = A0[i]; if (q && q.img) out.push({ i, img: String(q.img), cap: q.cap == null || q.cap === '' ? ((LOCS[li].fc || [])[i] || '') : String(q.cap).trim(), cr: String(q.cr || '').trim(), boom: q.boom == null ? li === 0 && i === 3 : q.boom === '1', leef: q.leef !== '0' }); }
    { let een = 0; out.forEach((q) => { if (q.boom && !een && kfToren(li, q)) { q.boom = false; q.leef = q.duif = true; een = 1; return; } q.leef = q.leef && !q.boom && !een && kfLeef(li, q); if (q.leef) een = 1; }); }
    return out;
  }
  /* is dit de foto van de Wilhelminatoren? dan loopt de instorting met het filmpje van de duif */
  function kfToren(li, q) { const im = window.ZaalAnim && ZaalAnim.kfImg ? ZaalAnim.kfImg(li, q.i, q.img) : null; return im && WT.has(im) ? !!WT.get(im) : li === 0 && q.i === 3; }
  const kfMaak = (q, im) => (q.duif ? duifMaak(im) : lfMaak(im));
  /* komt deze foto tot leven? zolang de foto nog laadt geldt de vaste plek */
  function kfLeef(li, q) { const im = window.ZaalAnim && ZaalAnim.kfImg ? ZaalAnim.kfImg(li, q.i, q.img) : null; return im && (im.naturalWidth || im.width) ? !!lfKind(im)?.k : LF_DEF[li] === q.i; }
  const KF_GR = 0.9, KF_KL = 1.1; /* foto wordt groot voordat het gebouw instort, en gaat daarna kapot terug naar zijn plek */
  const kaartT = (st) => { const li = clamp((st && st.loc) | 0, 0, LOCS.length - 1), L = kfList(st || {}, li), n = L.length, b = L.filter((q) => q.boom), lv = L.some((q) => q.leef); L.forEach((q) => { if (q.boom || q.leef) kfWarm(li, q); }); return n ? Math.round((KAART_IN + KF_T0 + (n - 1) * KF_DT + (b.length || lv ? 1.5 + b.length * (KF_GR + WT_T + KF_KL) + (lv ? KF_GR + LF_T + KF_KL : 0) : 2.4)) * 10) / 10 : 8; };
  /* de simulatie alvast klaarzetten zodra de foto geladen is, dan hapert de kaart niet */
  function kfWarm(li, q) { const im = window.ZaalAnim && ZaalAnim.kfImg ? ZaalAnim.kfImg(li, q.i, q.img) : null; if (im && (im.naturalWidth || im.width) && !kfWarm.b && (q.leef && !q.duif ? lfKind(im).k && !lfKind(im).R : !WT.has(im))) { kfWarm.b = 1; setTimeout(() => { if (q.leef && !q.duif) lfMaak(im); else wtMake(im); kfWarm.b = 0; }, 30); } return im; }
  /* de toren op de foto stort in: eerst scheuren, dan zakt hij scheef weg en klapt van onder naar boven in elkaar,
     met brokken in de kleur van de steen, een opwaaiende stofwolk die langzaam wegtrekt en een puinhoop op de voet */
  const KF_SKY = new WeakMap(), KF_CUT = new WeakMap();
  /* de toren los van de lucht: blauwe lucht-pixels worden doorzichtig, zodat alleen de steen wegzakt */
  function kfCut(im, sx, sy, sw, sh) {
    let c = KF_CUT.get(im); if (c) return c;
    c = document.createElement('canvas'); const sc = Math.min(1, 500 / Math.max(sw, sh)); c.width = Math.max(1, Math.round(sw * sc)); c.height = Math.max(1, Math.round(sh * sc));
    const y = c.getContext('2d'); y.drawImage(im, sx, sy, sw, sh, 0, 0, c.width, c.height);
    try { const D = y.getImageData(0, 0, c.width, c.height), d = D.data;
      for (let i = 0; i < d.length; i += 4) { const r = d[i], g = d[i + 1], b = d[i + 2], blue = b - Math.max(r, g * 0.9), lum = (r + g + b) / 3; let a = 1 - clamp((blue - 8) / 22, 0, 1); if (lum > 225 && Math.abs(r - b) < 18) a = Math.min(a, 1 - clamp((lum - 225) / 20, 0, 1) * 0.0 + 0); d[i + 3] = Math.round(d[i + 3] * a); }
      y.putImageData(D, 0, 0); c.al = new Uint8Array(d.length / 4); for (let i = 0; i < c.al.length; i++) c.al[i] = d[i * 4 + 3]; } catch (e) { /* */ }
    KF_CUT.set(im, c); return c;
  }
  function kfStone(im, sx, sy, sw, sh) {
    let c = KF_SKY.get(im); if (c) return c;
    c = { d: '#8d8170', m: '#b3a58c', l: '#d8cbb0', dust: '222,210,188' };
    try { const k = document.createElement('canvas'); k.width = 1; k.height = 1; const y = k.getContext('2d'); y.drawImage(im, sx, sy, sw, sh, 0, 0, 1, 1); const [r, g, b] = y.getImageData(0, 0, 1, 1).data;
      const sh2 = (f) => `rgb(${Math.round(Math.min(255, r * f))},${Math.round(Math.min(255, g * f))},${Math.round(Math.min(255, b * f))})`;
      c = { d: sh2(0.62), m: sh2(0.95), l: sh2(1.25), dust: `${Math.round(r * 0.5 + 115)},${Math.round(g * 0.5 + 108)},${Math.round(b * 0.5 + 98)}` }; } catch (e) { /* */ }
    KF_SKY.set(im, c); return c;
  }
  function kfBoom(x, im, ix, iy, iw, ih, ox, oy, r, bm) {
    const cx0 = ix + iw * 0.37, cw = iw * 0.24, top = iy, bot = iy + ih * 0.86, chH = bot - top, mx = cx0 + cw / 2, DUR = 2.7;
    const ST = kfStone(im, (cx0 + cw * 0.35 - ox) / r, (top + chH * 0.4 - oy) / r, (cw * 0.3) / r, (chH * 0.5) / r);
    const K = kfCut(im, (cx0 - ox) / r, (top - oy) / r, cw / r, chH / r), kx = K.width / cw, ky = K.height / chH;
    const solid = (lx, ly) => { if (!K.al) return true; const px = clamp(Math.round(lx * kx), 0, K.width - 1), py = clamp(Math.round(ly * ky), 0, K.height - 1); return K.al[py * K.width + px] > 140; };
    /* tijdlijn: 0-0.25 scheuren en trillen, 0.25-0.68 de toren klapt van onder naar boven in elkaar, stof tot het eind */
    const C0 = 0.25, CL = 0.43, cT = clamp((bm - C0) / CL, 0, 1), D = chH * cT * cT + (bm < C0 ? eInOut(seg(bm, 0.12, C0)) * chH * 0.015 : chH * 0.015);
    const crack = seg(bm, 0, 0.22), tilt = 0.035 * eInOut(seg(bm, 0.1, C0)) + 0.3 * Math.pow(cT, 1.5);
    const crushAt = (ly) => C0 + CL * Math.sqrt(clamp((chH - ly) / chH, 0, 1));
    /* lucht achter de toren */
    x.save(); x.beginPath(); x.rect(cx0 - 1, top, cw + 2, chH + 1); x.clip();
    try { x.drawImage(im, (cx0 - 2 - ox) / r, (top - oy) / r, 1 / r, chH / r, cx0 - 1, top, cw + 2, chH); x.globalAlpha = 0.5; x.drawImage(im, (cx0 + cw + 1 - ox) / r, (top - oy) / r, 1 / r, chH / r, cx0 - 1, top, cw + 2, chH); } catch (e) { /* */ }
    x.restore();
    /* wat nog staat: zakt weg in de voet en helt steeds verder over; alles onder de voet is verbrijzeld */
    if (cT < 1) {
      const jit = bm < C0 ? Math.sin(bm * 520) * cw * 0.008 * crack : 0;
      x.save(); x.beginPath(); x.rect(ix, iy, iw, bot - iy); x.clip();
      x.translate(mx, bot); x.rotate(tilt); x.translate(-mx + jit, -bot + D);
      x.drawImage(K, cx0, top, cw, chH);
      if (crack > 0) { x.strokeStyle = `rgba(28,22,16,${0.85 * crack})`; x.lineWidth = Math.max(1, cw * 0.012); x.lineJoin = 'round';
        for (let c = 0; c < 5; c++) { let px = cx0 + cw * (0.36 + rnd(c + 300) * 0.28), py = top + chH * (0.3 + rnd(c + 310) * 0.6); x.beginPath(); x.moveTo(px, py);
          const n = Math.ceil(8 * crack); for (let i = 0; i < n; i++) { px += (rnd(c * 11 + i + 320) - 0.5) * cw * 0.14; py += (0.3 + rnd(c * 13 + i + 330)) * chH * 0.035; x.lineTo(px, py); } x.stroke(); } }
      x.restore();
    }
    /* puinheuvel op de voet, met de steen van de toren erin */
    const hill = eOut(seg(bm, C0 + 0.05, C0 + CL + 0.08));
    if (hill > 0) {
      const hw = cw * (1.1 + 0.6 * hill), hh = chH * 0.1 * hill, b0 = bot + chH * 0.03;
      x.save(); x.beginPath(); x.moveTo(mx - hw / 2, b0);
      for (let i = 0; i <= 16; i++) { const f = i / 16, bump = Math.pow(Math.sin(f * Math.PI), 0.8) * (0.7 + rnd(i + 860) * 0.5); x.lineTo(mx - hw / 2 + f * hw + Math.sin(tilt) * hh, b0 - hh * bump - chH * 0.012 * rnd(i + 870)); }
      x.lineTo(mx + hw / 2, b0); x.closePath(); x.clip();
      for (let i = 0; i < 4; i++) x.drawImage(K, 0, K.height * (0.25 + i * 0.15), K.width, K.height * 0.2, mx - hw / 2 + (i % 2) * hw * 0.5, b0 - hh * 1.1, hw * 0.55, hh * 1.2);
      const gg = x.createLinearGradient(0, b0 - hh, 0, b0); gg.addColorStop(0, 'rgba(255,245,225,.12)'); gg.addColorStop(1, 'rgba(30,24,18,.45)'); x.fillStyle = gg; x.fillRect(mx - hw / 2, b0 - hh * 1.3, hw, hh * 1.4);
      x.restore();
    }
    /* brokken: stukjes van de echte toren die op het breekpunt loskomen, wegspatten en op de voet blijven liggen */
    const g = chH * 5.5;
    for (let i = 0; i < 170; i++) {
      const lx = rnd(i + 700) * cw, ly = Math.pow(rnd(i + 710), 0.8) * chH; if (!solid(lx, ly)) continue;
      const tb = crushAt(ly); if (bm < tb) continue;
      const big = i % 4 === 0, b = cw * (big ? 0.1 + rnd(i + 720) * 0.1 : 0.04 + rnd(i + 730) * 0.06);
      const t = (bm - tb) * DUR, side = (lx / cw - 0.5) * 2 + (rnd(i + 740) - 0.5);
      const vx = side * cw * (i % 3 ? 0.5 + rnd(i + 750) * 0.8 : 1.4 + rnd(i + 750) * 1.6) + Math.sin(tilt) * cw * 1.5, vy = -(0.1 + rnd(i + 760) * 0.5) * chH * (big ? 0.4 : 0.9);
      const x0 = cx0 + lx + Math.sin(tilt) * (chH - ly) * 0.3, y0 = bot - chH * 0.01;
      const fx = x0 - mx, rest = Math.abs(fx + vx * 0.5) < cw * 1.25 ? bot + chH * 0.02 - chH * (0.02 + rnd(i + 770) * 0.1) * (1 - Math.min(1, Math.abs(fx + vx * 0.4) / (cw * 1.3))) : iy + ih * 1.3;
      /* wanneer valt hij op de hoop: oplossen y0 + vy t + g t^2 / 2 = rest */
      const A = g / 2, Bq = vy, Cq = y0 - rest, disc = Bq * Bq - 4 * A * Cq, tl = disc > 0 ? (-Bq + Math.sqrt(disc)) / (2 * A) : 9, tt = Math.min(t, tl);
      const px = x0 + vx * tt, py = y0 + vy * tt + A * tt * tt; if (py > iy + ih + b) continue;
      const ro = (rnd(i + 780) - 0.5) * 9 * tt + rnd(i + 790) * 3;
      x.save(); x.translate(px, py); x.rotate(ro);
      x.beginPath(); x.moveTo(-b * 0.5, -b * 0.3); x.lineTo(b * (rnd(i + 800) * 0.3), -b * 0.5); x.lineTo(b * 0.5, -b * 0.05); x.lineTo(b * 0.2, b * 0.45); x.lineTo(-b * 0.45, b * 0.3); x.closePath(); x.clip();
      try { x.drawImage(K, (lx - b / 2) * kx, (ly - b / 2) * ky, b * kx, b * ky, -b / 2, -b / 2, b, b); } catch (e) { /* */ }
      x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(-b / 2, b * 0.1, b, b * 0.4);
      x.restore();
    }
    /* stof: dichte wolk die bij het breekpunt opbolt, over de grond wegrolt, langzaam stijgt en met de wind wegtrekt */
    for (let j = 0; j < 56; j++) {
      const tb = C0 + 0.02 + (j / 56) * CL * 1.05, a = (bm - tb) * DUR; if (a <= 0) continue;
      const roll = j % 3 === 0, sd = rnd(j + 900) - 0.5;
      const rr = cw * (0.16 + 0.5 * Math.sqrt(a)) * (0.65 + rnd(j + 910) * 0.7) * (roll ? 1.15 : 1);
      const px = mx + sd * cw * (0.9 + (roll ? 2.6 : 1.2) * Math.sqrt(a)) + a * cw * 0.22, py = bot - chH * (roll ? 0.02 + a * 0.03 : (0.05 + rnd(j + 920) * 0.25) * (1 - D / chH * 0.5) + a * 0.12);
      const al = 0.4 * Math.min(1, a * 6) * Math.pow(Math.max(0, 1 - a / (1.4 + rnd(j + 930) * 0.5)), 1.5); if (al < 0.01) continue;
      const gr = x.createRadialGradient(px - rr * 0.2, py - rr * 0.25, rr * 0.05, px, py, rr);
      gr.addColorStop(0, `rgba(${ST.dust},${al})`); gr.addColorStop(0.45, `rgba(${ST.dust},${al * 0.55})`); gr.addColorStop(1, `rgba(${ST.dust},0)`);
      x.fillStyle = gr; x.beginPath(); x.arc(px, py, rr, 0, 7); x.fill();
    }
  }
  /* ---- Wilhelminatoren: natuurgetrouwe instorting. De toren wordt uit de foto gesneden en in honderden steenblokken verdeeld; de voet bezwijkt,
     de schacht zakt met echte zwaartekracht (12 beeldpunten per meter) in de voet, breekt bij de lijst en kantelt, de blokken vormen een puinhoop
     en een mergelstofwolk rolt weg. Eén steunbeer blijft staan, zoals in het echt. Maten in beeldpunten van de foto (500 x 599) ---- */
  const WT = new WeakMap(), WT_W = 500, WT_H = 599, WT_Q = 1.5, WT_T = 7.2;
  const WT_F = [[193, 393], [200, 386], [201, 383], [204, 379], [204, 371], [208, 367], [212, 369], [221, 360], [212, 359], [212, 353], [215, 346], [214, 310], [214, 303], [217, 298], [217, 258], [216, 255], [218, 247], [218, 216], [209, 206], [213, 193], [214, 190], [213, 180], [211, 171], [217, 163], [221, 158], [243, 154], [266, 157], [273, 165], [279, 171], [276, 180], [277, 193], [280.5, 206], [273, 215], [273, 247], [274, 258], [273, 296], [277, 303], [277, 310], [276, 345], [281, 346], [281, 359], [284, 361], [281, 368], [298, 379], [317, 393], [321, 392], [325, 380], [330, 378], [330, 391], [335, 393], [337, 408], [338, 471], [200, 467], [200, 418], [194, 420], [189, 423], [191, 416], [195, 411], [191, 404], [196, 399]];
  const WT_GAT = [[291, 469], [291, 410], [297, 411], [304, 416], [309, 424], [312, 435], [312, 469]];
  const wtRnd = (a, b, i) => a + (b - a) * rnd(i);
  function wtMake(im) {
    if (WT.has(im)) return WT.get(im);
    let R = null; try { R = wtBuild(im); } catch (e) { R = null; }
    WT.set(im, R); return R;
  }
  function wtBuild(im) {
    const nw = im.naturalWidth || im.width, nh = im.naturalHeight || im.height; if (!nw || Math.abs(nw / nh - WT_W / WT_H) > 0.012) return null;
    const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; };
    const A = cv(WT_W, WT_H), a = A.getContext('2d', { willReadFrequently: true }); a.drawImage(im, 0, 0, WT_W, WT_H);
    const I = a.getImageData(0, 0, WT_W, WT_H), d = I.data, at = (x, y) => ((y | 0) * WT_W + (x | 0)) * 4;
    /* is het deze foto wel? wit kruis, blauwe lucht, witte bestelbus */
    const lum = (x, y) => { const o = at(x, y); return (d[o] + d[o + 1] + d[o + 2]) / 3; }, bl = (x, y) => { const o = at(x, y); return d[o + 2] - d[o]; };
    if (!(lum(245, 120) > 190 && bl(120, 120) > 35 && bl(380, 200) > 25 && lum(250, 540) > 170 && Math.abs(bl(245, 280)) < 60)) return null;
    /* 1. achtergrond zonder toren, kabels en mensen */
    const src = new Uint8ClampedArray(d), P = new ImageData(new Uint8ClampedArray(d), WT_W, WT_H), p = P.data;
    for (let y = 205; y < 512; y++) for (let x = 0; x < 214; x++) { if (y > (x < 34 ? 520 : 999)) continue; if (y > 476 - Math.max(0, 163 - x) * 0.33 && x > 100) continue; if (x > 160 && y > 385) continue;
      for (let c = 0; c < 3; c++) { const v = []; for (let k = -5; k <= 5; k++) v.push(src[at(clamp(x + k, 0, 210), y) + c]); v.sort((m, n) => m - n); p[at(x, y) + c] = v[6]; } }
    const mix = (x0, x1, y0, y1, l0, l1, r0, r1) => { const cp = new Uint8ClampedArray(p); const pp = (q, n) => { q %= 2 * n; return q < n ? q : 2 * n - 1 - q; };
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const f = eInOut((x - x0) / (x1 - x0)), L = at(l1 - 1 - pp(x - x0, l1 - l0), y), Rr = at(r0 + pp(x1 - 1 - x, r1 - r0), y), o = at(x, y); for (let c = 0; c < 3; c++) p[o + c] = cp[L + c] * (1 - f) + cp[Rr + c] * f; } };
    mix(186, 204, 258, 296, 166, 186, 204, 211);
    mix(120, 141, 502, 531, 143, 160, 143, 160); mix(0, 24, 544, 580, 41, 56, 41, 56);
    const heel = new ImageData(new Uint8ClampedArray(p), WT_W, WT_H);
    mix(205, 285, 84, 366, 150, 205, 285, 340);
    /* onder: links stopt bij de steunbeer die blijft staan */
    { const cp = new Uint8ClampedArray(p), pp = (q, n) => { q %= 2 * n; return q < n ? q : 2 * n - 1 - q; };
      for (let y = 358; y < 472; y++) { const x0 = 184, x1 = 341; for (let x = x0; x < x1; x++) { const f = eInOut((x - x0) / (x1 - x0)), L = at(158 - pp(x - x0, 40), y), Rr = at(341 + pp(x1 - 1 - x, 40), y), o = at(x, y); for (let c = 0; c < 3; c++) p[o + c] = cp[L + c] * (1 - f) + cp[Rr + c] * f; } } }
    const PL = cv(WT_W, WT_H); PL.getContext('2d').putImageData(P, 0, 0);
    const HL = cv(WT_W, WT_H); HL.getContext('2d').putImageData(heel, 0, 0);
    const pad = (g, L) => { L.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
    /* alleen binnen de omtrek van de toren (iets ruimer) is de lucht nagemaakt; de rest blijft de echte foto */
    { const M = cv(WT_W, WT_H), g = M.getContext('2d'); g.save(); g.beginPath(); pad(g, [[0, 0], [500, 0], [500, 471.5], [338, 470.5], [207, 466], [200, 465], [0, 465]]); g.clip(); g.beginPath(); pad(g, WT_F); g.rect(203, 88, 84, 74); g.moveTo(219, 222); g.arc(212, 222, 7, 0, 7); g.moveTo(218, 354); g.arc(212, 354, 6, 0, 7); g.fill(); g.lineWidth = 5; g.lineJoin = 'round'; g.stroke(); g.restore(); g.globalCompositeOperation = 'source-in'; g.drawImage(PL, 0, 0); const y = PL.getContext('2d'); y.drawImage(HL, 0, 0); y.drawImage(M, 0, 0); }
    /* de steunbeer links weer terugzetten */
    { const g = PL.getContext('2d'); g.save(); g.beginPath(); pad(g, [[163, 480], [162, 420], [165, 405], [170, 404], [171, 394], [175, 394], [177, 403], [181, 404], [193, 393], [196, 399], [191, 404], [195, 411], [191, 416], [189, 423], [185, 432], [184, 446], [184, 470], [200, 466], [200, 480]]); g.clip(); g.drawImage(HL, 0, 0); g.restore(); }
    /* 2. de toren zelf: veelhoek, met kruis, hekje en antennes erbij (alles wat van de lucht afwijkt) */
    const T = cv(WT_W, WT_H), tg = T.getContext('2d', { willReadFrequently: true }); tg.drawImage(HL, 0, 0); tg.globalCompositeOperation = 'destination-in'; tg.beginPath(); pad(tg, WT_F); pad(tg, WT_GAT); tg.fill('evenodd'); tg.globalCompositeOperation = 'source-over';
    { const TI = tg.getImageData(200, 86, 90, 76), q = TI.data; for (let y = 0; y < 76; y++) for (let x = 0; x < 90; x++) { const o = (y * 90 + x) * 4, s = at(x + 200, y + 86); if (q[o + 3] > 200) continue; const df = Math.abs(heel.data[s] - p[s]) + Math.abs(heel.data[s + 1] - p[s + 1]) + Math.abs(heel.data[s + 2] - p[s + 2]); const al = clamp((df - 60) / 90, 0, 1); if (al * 255 > q[o + 3]) { q[o] = heel.data[s]; q[o + 1] = heel.data[s + 1]; q[o + 2] = heel.data[s + 2]; q[o + 3] = al * 255; } } tg.putImageData(TI, 200, 86); }
    /* donkere binnenkant van de voet: je kijkt niet meteen door de toren heen als de buitenmuur loskomt */
    const BK = cv(WT_W, WT_H); { const g = BK.getContext('2d'); g.beginPath(); g.rect(203, 366, 80, 102); g.clip(); g.drawImage(T, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(30,24,16,.62)'; g.fillRect(0, 0, WT_W, WT_H); }
    /* 3. voorgrond die voor het puin blijft: heg, auto's, boom */
    const V = cv(WT_W, WT_H); { const g = V.getContext('2d'); g.beginPath(); pad(g, [[219, 520], [222, 507], [232, 503], [243, 500], [254, 495], [266, 499], [274, 493], [282, 497], [296, 497], [305, 499], [317, 507], [325, 513], [322, 525], [340, 530], [500, 520], [500, 599], [0, 599], [0, 545], [170, 545], [200, 540], [219, 537]]); g.clip(); g.drawImage(PL, 0, 0); }
    /* 4. blokken: verschoven rooster met gedeelde hoekpunten, dus zonder naden zolang de toren staat */
    const cw = 9.5, rh = 7.5, X0 = 188, Y0 = 154, NX = 17, NY = 43, vx = (i, j) => X0 + i * cw + (rnd(i * 131 + j * 17 + 5) - 0.5) * 5, vy = (i, j) => Y0 + j * rh + (rnd(i * 37 + j * 211 + 9) - 0.5) * 3.6;
    const alp = tg.getImageData(0, 0, WT_W, WT_H).data, B = [], done = new Set();
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { if (done.has(i + j * 99)) continue; const k = i + j * 99; let sx = 1, sy = 1; const q = rnd(k + 4100);
      if (q > 0.86 && !done.has(k + 1) && i < NX - 1) sx = 2; if (q > 0.93 && j < NY - 1) sy = 2;
      for (let m = 0; m < sx; m++) for (let n = 0; n < sy; n++) done.add(i + m + (j + n) * 99);
      const L = sx === 1 && sy === 1 ? [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]] : sy === 1 ? [[i, j], [i + 1, j], [i + 2, j], [i + 2, j + 1], [i + 1, j + 1], [i, j + 1]] : [[i, j], [i + 1, j], [i + 2, j], [i + 2, j + 1], [i + 2, j + 2], [i + 1, j + 2], [i, j + 2], [i, j + 1]];
      const V2 = L.map(([m, n]) => [vx(m, n), vy(m, n)]); let mx = 0, my = 0; V2.forEach((o) => { mx += o[0]; my += o[1]; }); mx /= V2.length; my /= V2.length;
      let n = 0, s = 0; for (let e = -2; e <= 2; e++) for (let f = -2; f <= 2; f++) { const o = at(clamp(mx + e * sx * 2, 0, 499), clamp(my + f * sy * 1.6, 0, 598)); s++; if (alp[o + 3] > 120) n++; } if (n < 3) continue;
      B.push({ x: mx, y: my, v: V2, ar: cw * rh * sx * sy * n / s, r: Math.max(...V2.map((o) => Math.hypot(o[0] - mx, o[1] - my))) + 1.5 }); }
    /* vaste stukken: kruis en hekje (één geheel) */
    B.push({ x: 244, y: 124, v: [[202, 86], [288, 86], [288, 156.5], [266, 158], [243, 155.5], [221, 159], [202, 161]], ar: 120, r: 52, kruis: true });
    const S2 = 2, AT = [0, 1, 2].map(() => cv(1024, 1024)), G = AT.map((c) => c.getContext('2d')); let ax = 0, ay = 0, ah = 0;
    B.forEach((b) => { const z = Math.ceil(b.r * 2 * S2); if (ax + z > 1024) { ax = 0; ay += ah + 1; ah = 0; } b.ax = ax; b.ay = ay; b.z = z; ax += z + 1; ah = Math.max(ah, z);
      G.forEach((g, m) => { g.save(); g.translate(b.ax + z / 2, b.ay + z / 2); g.scale(S2, S2); g.beginPath(); b.v.forEach(([px, py], i) => { const l = Math.hypot(px - b.x, py - b.y) || 1, e = m ? 0 : 0.55, X = px - b.x + (px - b.x) / l * e, Y = py - b.y + (py - b.y) / l * e; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.closePath(); g.clip(); g.drawImage(T, -b.x, -b.y);
        if (m && !b.kruis) { g.globalCompositeOperation = 'source-atop'; const q = g.createLinearGradient(-b.r * 0.4, -b.r * 0.8, b.r * 0.3, b.r * 0.8); if (m === 1) { q.addColorStop(0, 'rgba(236,222,190,.62)'); q.addColorStop(0.5, 'rgba(206,190,156,.34)'); q.addColorStop(1, 'rgba(60,48,32,.55)'); } else { q.addColorStop(0, 'rgba(120,104,78,.35)'); q.addColorStop(1, 'rgba(24,18,12,.72)'); } g.fillStyle = q; g.fillRect(-b.r, -b.r, b.r * 2, b.r * 2); }
        g.restore(); }); });
    /* 5. beweging: schacht (onder en boven de lijst op y = 303) als starre stukken, tot elk blok het breekvlak raakt */
    const g0 = 120, T0 = 1.25, T1 = 2.0;
    const drop = (t) => { const q = Math.max(0, t - T0); return 0.5 * 92 * q * q; };
    const seg0 = (t) => ({ a: -0.02 * eInOut(seg(t, 0.7, T0)) - 0.05 * Math.pow(Math.max(0, t - T0), 1.6), dx: -2 * Math.max(0, t - T0), dy: drop(t) });
    const pose = (b, t) => { /* plek van een blok dat nog vastzit */
      const L = seg0(t), c = Math.cos(L.a), s = Math.sin(L.a), px = 246, py = 366; const f = (x, y) => [px + L.dx + (x - px) * c - (y - py) * s, py + L.dy + (x - px) * s + (y - py) * c];
      if (b.y > 303) { const q = f(b.x, b.y); return [q[0], q[1], L.a]; }
      const th = 0.2 * Math.pow(Math.max(0, t - T1), 2), k = 262, kk = f(k, 303), a2 = L.a + th, c2 = Math.cos(a2), s2 = Math.sin(a2); return [kk[0] + (b.x - k) * c2 - (b.y - 303) * s2, kk[1] + (b.x - k) * s2 + (b.y - 303) * c2, a2]; };
    const HB = 2, HX = 110, HN = 150, H = new Float32Array(HN), GR = 512, hAt = (x) => { const i = clamp((x - HX) / HB, 0, HN - 1.01), n = i | 0; return H[n] + (H[n + 1] - H[n]) * (i - n); };
    B.forEach((b, i) => { const R = (n) => rnd(i * 7.3 + n * 97.1 + 6000); let t = 0;
      if (b.kruis) { b.t = 2.55; const p1 = pose(b, b.t), p0 = pose(b, b.t - 0.03); Object.assign(b, { x0: p1[0], y0: p1[1], a0: p1[2], vx: (p1[0] - p0[0]) / 0.03 + 16, vy: (p1[1] - p0[1]) / 0.03 * 0.7, w: 0.95 }); return; }
      if (b.y > 366) { /* voet: bezwijkt vanuit het midden, de rechter steunbeer volgt en valt naar buiten */
        const wing = b.x > 284; t = wing ? 1.75 + (471 - b.y) / 105 * 0.3 + (338 - b.x) / 54 * -0.25 + R(1) * 0.22 : T0 - 0.12 + Math.abs(b.x - 246) / 60 * 0.45 + Math.abs(b.y - 400) / 90 * 0.3 + R(1) * 0.16;
        const s = clamp((b.x - 246) / 45, -1, 1.6); b.t = t; Object.assign(b, { x0: b.x, y0: b.y, a0: 0, vx: s * (wing ? 20 : 34) + (R(2) - 0.5) * 34, vy: -R(3) * (wing ? 8 : 26), w: (R(4) - 0.5) * (wing ? 3 : 6) + (wing ? 0.8 : 0) }); return; }
      const lim = 452 + (R(1) - 0.5) * 46, los = R(5) < 0.13 ? 0.15 + R(6) * 0.8 : 0; t = T0; while (t < 5 && pose(b, t)[1] < lim) t += 1 / 60; if (los) t = Math.max(T0 + 0.25, t - los);
      const p1 = pose(b, t), p0 = pose(b, t - 0.03), VX = (p1[0] - p0[0]) / 0.03, VY = (p1[1] - p0[1]) / 0.03, s = clamp((b.x - 246) / 30, -1, 1);
      Object.assign(b, { t, x0: p1[0], y0: p1[1], a0: p1[2], vx: VX * 0.6 + (los ? s * 14 : s * 40 + (R(2) - 0.5) * 92), vy: los ? VY * 0.9 : VY * 0.12 - R(3) * 62, w: (R(4) - 0.5) * (los ? 3 : 8) }); });
    /* landen in volgorde: elk blok maakt de hoop hoger, te steile hellingen glijden af */
    const fly = (b, q) => [b.x0 + b.vx * (1 - Math.exp(-0.5 * q)) / 0.5, b.y0 + b.vy * q + g0 / 2 * q * q];
    const Hs = [];
    [...B].sort((m, n) => m.t - n.t).forEach((b, i) => { let q = 0, P2; do { q += 1 / 60; P2 = fly(b, q); } while (q < 5 && P2[1] < GR - hAt(P2[0]));
      let x = P2[0]; for (let k = 0; k < 14; k++) { const sl = hAt(x + 3) - hAt(x - 3); if (Math.abs(sl) < 3.2) break; x -= Math.sign(sl) * 2.4; }
      x = clamp(x, HX + 12, HX + HN * HB - 12); b.q = q; b.lx = P2[0]; b.ly = P2[1]; b.la = b.a0 + b.w * q; b.rx = x; b.ry = GR - hAt(x) + b.r * 0.15; b.ra = b.la + (x - P2[0]) * 0.12; b.rt = 0.12 + Math.abs(x - P2[0]) / 60; b.m = b.kruis ? 0 : rnd(i + 5200) < 0.5 ? 1 : rnd(i + 5300) < 0.75 ? 2 : 0;
      if (b.kruis) { b.ra = 1.9; b.ry += 2; } const n = Math.max(3, Math.round(b.r / HB)), c = Math.round((x - HX) / HB); for (let k = -n; k <= n; k++) if (H[c + k] !== undefined) H[c + k] += b.ar * 0.4 / ((2 * n + 1) * HB);
      for (let s = 0; s < 12; s++) for (let k = 1; k < HN; k++) { const df = H[k] - H[k - 1], mxs = 1.15; if (Math.abs(df) > mxs) { const v = (Math.abs(df) - mxs) / 2 * Math.sign(df); H[k] -= v; H[k - 1] += v; } }
      Hs.push(b.t + q); });
    Hs.sort((m, n) => m - n);
    /* 6. gruis: kleine steentjes die met de blokken meespatten */
    const gr = []; for (let i = 0; i < 620; i++) { const b = B[(rnd(i + 7000) * B.length) | 0]; if (b.kruis) continue; const an = rnd(i + 7100) * 6.28, sp = 20 + 120 * Math.pow(rnd(i + 7200), 2); gr.push({ t: b.t + rnd(i + 7300) * 0.15, x: b.x0 + (rnd(i + 7400) - 0.5) * 10, y: b.y0, vx: Math.cos(an) * sp + b.vx * 0.5, vy: Math.sin(an) * sp * 0.8 - 30 + b.vy * 0.3, r: 0.5 + 1.5 * Math.pow(rnd(i + 7500), 3), c: rnd(i + 7600), g: GR + 6 + rnd(i + 7700) * 30 }); }
    for (let i = 0; i < 90; i++) gr.push({ t: 0.25 + 1.1 * Math.sqrt(rnd(i + 7800)), x: 222 + rnd(i + 7900) * 50, y: rnd(i + 8000) < 0.6 ? 364 + rnd(i + 8100) * 40 : 304, vx: (rnd(i + 8200) - 0.5) * 14, vy: 0, r: 0.4 + rnd(i + 8300) * 0.8, c: rnd(i + 8400), g: 470 });
    const kz = []; for (let i = 0; i < 1500; i++) { const X1 = 246 + (rnd(i + 12000) + rnd(i + 12500) - 1) * 118, hh = hAt(X1), q = rnd(i + 13000); if (hh < 2) continue; kz.push([X1, GR + 2 - hh * (0.04 + 0.98 * Math.sqrt(q)), 0.35 + 1.5 * Math.pow(rnd(i + 13500), 2.4), rnd(i + 14000)]); }
    /* 7. stof: wolkjes met echt reliëf (ruis, belicht van linksboven), die uitwaaieren, afremmen, stijgen en met de wind wegtrekken */
    const N = 112, PU = []; for (let m = 0; m < 10; m++) { const dk = m > 5 ? 0.74 : m > 3 ? 0.9 : 1, c = cv(N, N), y = c.getContext('2d'), D = y.createImageData(N, N), h = new Float32Array(N * N);
      const vn = (px, py, sd) => { const ix = Math.floor(px), iy = Math.floor(py), fx = px - ix, fy = py - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), k = (e, f) => rnd(e * 57.3 + f * 131.7 + sd * 911.1); return (k(ix, iy) * (1 - u) + k(ix + 1, iy) * u) * (1 - v) + (k(ix, iy + 1) * (1 - u) + k(ix + 1, iy + 1) * u) * v; };
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let f = 0, am = 0.5, fr = 4; for (let o = 0; o < 5; o++) { f += am * (1 - Math.abs(2 * vn(i / N * fr, j / N * fr, m * 7 + o) - 1)); am *= 0.5; fr *= 2.05; } const r = Math.hypot(i - N / 2, j - N / 2) / (N / 2); h[j * N + i] = Math.sqrt(Math.max(0, 1 - r * r)) * 0.9 + f * 0.75 - r * 0.5; }
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = j * N + i, e = h[Math.min(N - 1, i + 2) + j * N] - h[Math.max(0, i - 2) + j * N], f = h[i + Math.min(N - 1, j + 2) * N] - h[i + Math.max(0, j - 2) * N], li = clamp(0.56 + (e * 0.75 + f * 1.15) * 1.7, 0, 1), r = Math.hypot(i - N / 2, j - N / 2) / (N / 2), al = clamp((h[o] - 0.3) / 0.95, 0, 1) * clamp((1 - r) / 0.5, 0, 1);
        D.data[o * 4] = (112 + 128 * li) * dk; D.data[o * 4 + 1] = (99 + 128 * li) * dk; D.data[o * 4 + 2] = (80 + 126 * li) * dk; D.data[o * 4 + 3] = 255 * al * al * (3 - 2 * al); }
      y.putImageData(D, 0, 0); PU.push(c); }
    const st = []; let sn = 9000; const puf = (n, f) => { for (let i = 0; i < n; i++) { const R = (k) => rnd(sn + i * 13.7 + k * 71.3); st.push({ m: (R(20) * 6) | 0, dk: R(23), ro: R(21) * 6.28, wr: (R(22) - 0.5) * 0.5, ...f(R, i / n) }); } sn += 5000; };
    puf(16, (R) => ({ t: 0.3 + R(1) * 0.9, x: R(9) < 0.5 ? 220 + R(2) * 55 : 214 + R(2) * 6, y: R(3) < 0.5 ? 366 : 304 + R(3) * 8, vx: (R(4) - 0.5) * 16, vy: 12, r0: 2, r1: 9 + R(5) * 8, a: 0.4, l: 1.1, b: 0.6 }));
    /* eerste klap: stof schiet onder uit de bogen */
    puf(34, (R, f) => ({ t: T0 - 0.12 + f * 0.5, x: 246 + (R(1) - 0.5) * 74, y: 425 + R(2) * 46, vx: (R(3) < 0.5 ? -1 : 1) * (30 + R(4) * 170), vy: -4 - R(5) * 20, r0: 8, r1: 22 + R(6) * 26, a: 0.8, l: 2 + R(7), b: 0.4 }));
    /* kolom die opbolt terwijl de schacht in de voet zakt */
    puf(92, (R, f) => ({ t: T0 + 0.2 + f * 2.45, x: 248 + (R(1) - 0.5) * 84, y: 490 - R(2) * 62, vx: (R(3) + R(9) - 1) * 230, vy: -10 - Math.pow(R(4), 1.6) * 120, r0: 9, r1: 20 + Math.pow(R(5), 1.5) * 58, a: 0.78, l: 2 + R(6) * 1.7, b: 0.9 }));
    /* de kop slaat in: tweede stoot, vooral naar rechts */
    puf(42, (R, f) => ({ t: 3.3 + f * 0.75, x: 268 + (R(1) - 0.5) * 120, y: 492 - R(2) * 44, vx: (R(3) - 0.4) * 320, vy: -8 - Math.pow(R(4), 1.5) * 96, r0: 11, r1: 26 + R(5) * 48, a: 0.74, l: 2 + R(6) * 1.4, b: 0.8 }));
    /* lage stofgolf over de parkeerplaats */
    puf(78, (R, f) => ({ t: T0 + 0.55 + f * 2.4, x: 246 + (R(1) - 0.5) * 150, y: 494 + R(2) * 34, vx: (R(3) < 0.5 ? -1 : 1) * (40 + R(4) * 250), vy: 4 + R(5) * 18, r0: 8, r1: 20 + R(6) * 38, a: 0.55, l: 1.8 + R(7) * 1.2, b: 0.3, voor: true }));
    /* dunne sluier die blijft hangen */
    puf(16, (R, f) => ({ t: 2.6 + f * 1.6, x: 250 + (R(1) - 0.5) * 220, y: 440 - R(2) * 90, vx: (R(3) - 0.3) * 90, vy: -10, r0: 30, r1: 90 + R(4) * 50, a: 0.26, l: 3 + R(5), b: 1 }));
    const X = cv(WT_W * WT_Q, WT_H * WT_Q);
    return { BK, PL, HL, T, V, B, AT, S2, pose, fly, g0, T0, H, HX, HB, HN, GR, Hs, gr, kz, PU, st, X, seg0 };
  }
  function wtDraw(R, t) {
    const c = R.X; if (R.klaar && t >= 9) return c; R.klaar = t >= 9; /* eindbeeld hoeft maar één keer getekend */
    const x = c.getContext('2d'); x.setTransform(WT_Q, 0, 0, WT_Q, 0, 0); x.imageSmoothingQuality = 'high'; x.globalAlpha = 1;
    x.drawImage(R.PL, 0, 0);
    const beef = seg(t, 1.2, 1.5) * (1 - seg(t, 3.6, 4.3)) * 0.9; x.translate(Math.sin(t * 61) * beef, Math.sin(t * 47 + 1) * beef);
    if (beef > 0) x.drawImage(R.PL, 0, 0);
    /* staalkabels van de kabelbaan: hangen aan de toren en vallen slap als hij gaat */
    { const los = 1.55, an = R.pose({ x: 218, y: 222 }, Math.min(t, los)), q = Math.max(0, t - los), ex = an[0] - 34 * q, ey = Math.min(500, an[1] + 30 * q + 60 * q * q); if (q < 2.6) for (const y1 of [486, 541]) { x.strokeStyle = `rgba(52,56,68,${0.75 * (1 - seg(q, 1.8, 2.6))})`; x.lineWidth = 0.8; x.beginPath(); x.moveTo(0, y1); const mx = ex * 0.5, my = (y1 + ey) / 2 + 5 + Math.min(1, q * 1.4) * Math.max(0, (520 - (y1 + ey) / 2)) * 0.8 + Math.sin(q * 14) * 6 * Math.min(1, q * 3) * Math.max(0, 1 - q / 2); x.quadraticCurveTo(mx, my, ex, ey); x.stroke(); } }
    const dust = (voor) => { for (const p of R.st) { if (!!p.voor !== voor) continue; const a = t - p.t; if (a <= 0 || a > p.l) continue; const e = 1 - Math.exp(-1.7 * a), px = p.x + p.vx * e / 1.7 + 9 * a * a * 0.5 + 5 * a, py = p.y + p.vy * e / 1.7 - p.b * 7 * a, r = p.r0 + (p.r1 - p.r0) * (1 - Math.exp(-1.5 * a)) + a * 3; const al = p.a * Math.min(1, a / 0.14) * Math.pow(1 - a / p.l, 1.15); if (al < 0.01) continue;
        x.save(); x.globalAlpha = al; x.translate(px, py); x.rotate(Math.sin(p.ro) * 0.7 + p.wr * a); x.scale(p.ro > 3.1 ? 1.12 : 0.95, 0.92); const laag = clamp((py - 400) / 110, 0, 1) * 0.55 + clamp((px - 250) / 160, 0, 1) * 0.25; x.drawImage(R.PU[p.dk < laag ? 6 + (p.m & 3) : p.m], -r, -r, r * 2, r * 2); x.restore(); } };
    if (t < 0.02) x.drawImage(R.T, 0, 0);
    else {
      if (t < R.T0 + 1.25) { x.save(); x.globalAlpha = 1 - seg(t, R.T0 + 0.75, R.T0 + 1.25); x.drawImage(R.BK, 0, Math.max(0, t - R.T0) * 22); x.restore(); }
      /* puinhoop eronder: groeit mee met wat er geland is */
      let n = 0; while (n < R.Hs.length && R.Hs[n] < t) n++; const f = n / R.Hs.length;
      if (f > 0) { x.beginPath(); x.moveTo(R.HX, R.GR + 3); for (let i = 0; i < R.HN; i++) x.lineTo(R.HX + i * R.HB, R.GR + (R.H[i] > 0.3 ? 3 : 3) - R.H[i] * f * 0.93); x.lineTo(R.HX + R.HN * R.HB, R.GR + 3); x.closePath(); const g = x.createLinearGradient(0, 420, 0, 515); g.addColorStop(0, '#8d7d5f'); g.addColorStop(1, '#4b4030'); x.fillStyle = g; x.fill(); }
      const spr = (b, px, py, a, m, al) => { const h = b.z / R.S2 / 2; x.save(); if (al !== undefined) x.globalAlpha = al; x.translate(px, py); x.rotate(a); x.drawImage(R.AT[m], b.ax, b.ay, b.z, b.z, -h, -h, h * 2, h * 2); x.restore(); };
      const rust = [], lucht = [];
      for (const b of R.B) { if (t < b.t) { if (b.y > 366 && !b.kruis) spr(b, b.x, b.y, 0, 0); else { const p = R.pose(b, t); spr(b, p[0], p[1], p[2], 0); } } else if (t < b.t + b.q) lucht.push(b); else rust.push(b); }
      rust.sort((p, q) => p.t + p.q - q.t - q.q);
      for (const b of rust) { const k = eOut(clamp((t - b.t - b.q) / b.rt, 0, 1)); spr(b, lerp(b.lx, b.rx, k), lerp(b.ly, b.ry, k), lerp(b.la, b.ra, k), b.m); }
      for (let i = 0, m = R.kz.length * f; i < m; i++) { const [a, b, z, k] = R.kz[i], v = k < 0.35 ? 58 + k * 90 : 120 + k * 110; x.fillStyle = `rgb(${v | 0},${v * 0.92 | 0},${v * 0.76 | 0})`; x.fillRect(a - z, b - z * 0.7, z * 2, z * 1.4); }
      for (const b of lucht) { const q = t - b.t, p = R.fly(b, q), v = b.vy + R.g0 * q; if (v > 90) { const o = R.fly(b, Math.max(0, q - 0.022)); spr(b, o[0], o[1], b.a0 + b.w * q, 0, 0.4); } spr(b, p[0], p[1], b.a0 + b.w * q, 0); }
      /* scheuren vanuit de voet omhoog, net voor hij gaat */
      const ck = seg(t, 0.15, 1.2); if (ck > 0 && t < R.T0 + 0.5) { x.lineJoin = 'round'; for (let c2 = 0; c2 < 6; c2++) { let px = 232 + c2 * 8 + rnd(c2 + 60) * 6, py = c2 % 2 ? 418 : 366; const nn = 13 * clamp(ck * 1.5 - c2 * 0.08, 0, 1); x.beginPath(); x.moveTo(px, py); for (let i = 0; i < nn; i++) { px += (rnd(c2 * 31 + i + 70) - 0.5) * 6.5; py -= 2 + rnd(c2 * 17 + i + 90) * 4; x.lineTo(px, py); } x.lineWidth = 0.5 + 0.9 * ck; x.strokeStyle = 'rgba(22,17,11,.82)'; x.stroke(); } }
      for (const p of R.gr) { const q = t - p.t; if (q <= 0) continue; const py = p.y + p.vy * q + R.g0 / 2 * q * q; if (py > p.g) continue; const v = 170 * p.c; x.fillStyle = `rgb(${70 + v * 0.85 | 0},${60 + v * 0.8 | 0},${44 + v * 0.65 | 0})`; x.fillRect(p.x + p.vx * q - p.r, py - p.r, p.r * 2, p.r * 2 + Math.min(2.5, Math.abs(p.vy + R.g0 * q) * 0.008)); }
    }
    dust(false); x.drawImage(R.V, 0, 0); dust(true);
    { const z = seg(t, 1.8, 3.4) * (1 - seg(t, 4.2, 6.8)); if (z > 0) { x.fillStyle = `rgba(214,201,172,${0.17 * z})`; x.fillRect(-5, -5, WT_W + 10, WT_H + 10); } }
    return c;
  }
  /* ===== levende foto's: in Venlo, Sittard, Maastricht en Baek komt één foto naar voren en komt tot leven (rustiger dan de toren) =====
     alles gebeurt met de pixels van de foto zelf; een andere foto wordt niet herkend en blijft gewoon een polaroid */
  const LF_PV = 6.8, LF_T = 7 + LF_PV, LF_DEF = { 1: 3, 2: 3, 3: 1, 4: 2 };
  const LF = {
    boot: { w: 1280, h: 853, sig: '67968a78a79b89b89b555778677667555334663653553443443433552552552552553552', fx: 0.74, fy: 0.62, z: 1.85 },
    stad: { w: 1200, h: 630, sig: '9aa9aa99a89967856789889978778789a77799989a89a999988666997aaa89a689777344', fx: 0.5, fy: 0.12, z: 1.12 },
    brug: { w: 1245, h: 951, sig: 'fffffffffffffffddd777898999aaaa99777777888777666665555999999999899665543', fx: 0.42, fy: 0.5, z: 1.1 },
    vlieg: { w: 1280, h: 627, sig: 'abcbcdccdddedeedef67778888899aabbccd444333555566566777665776775775776877', fx: 0.5, fy: 0, z: 1.02 },
  };
  const LFM = new WeakMap();
  const lfC = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  /* welke foto is dit? 24 gemiddelde kleuren vergelijken */
  function lfKind(im) {
    const nw = im.naturalWidth || im.width, nh = im.naturalHeight || im.height; if (!nw) return null;
    let m = LFM.get(im); if (m) return m;
    m = { k: '', R: null }; LFM.set(im, m);
    try {
      const c = lfC(48, 32), y = c.getContext('2d', { willReadFrequently: true }); const v = lfC(192, 128), vy = v.getContext('2d'); vy.imageSmoothingQuality = 'high'; vy.drawImage(im, 0, 0, 192, 128); y.imageSmoothingQuality = 'high'; y.drawImage(v, 0, 0, 48, 32);
      const d = y.getImageData(0, 0, 48, 32).data, A = [];
      for (let r = 0; r < 4; r++) for (let q = 0; q < 6; q++) { const s = [0, 0, 0]; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const o = ((r * 8 + j) * 48 + q * 8 + i) * 4; s[0] += d[o]; s[1] += d[o + 1]; s[2] += d[o + 2]; } A.push(s[0] / 64, s[1] / 64, s[2] / 64); }
      for (const k in LF) { const L = LF[k]; if (Math.abs(nw / nh - L.w / L.h) > 0.03) continue; let e = 0; for (let i = 0; i < 72; i++) e += Math.abs(A[i] - parseInt(L.sig[i], 16) * 17); if (e / 72 < 14) m.k = k; }
    } catch (e) { /* */ }
    return m;
  }
  function lfMaak(im) { const m = lfKind(im); if (!m || !m.k) return null; if (!m.R) { try { m.R = LFB[m.k](im, LF[m.k]); m.R.L = LF[m.k]; m.R.k = m.k; } catch (e) { m.k = ''; m.R = null; } } return m.R; }
  /* Wilhelminatoren: de foto staat heel, dan zit je als duif op de toren, en daarna is hij op de foto ingestort. Zonder filmpje stort hij gewoon op de foto in */
  function duifMaak(im) { const W = wtMake(im); if (!W) return null; return W.duif ||= { k: 'duif', L: { w: WT_W, h: WT_H, z: 1, fx: 0.5, fy: 0.3 }, teken(x, t) { const p = LF_P0.duif; x.drawImage(wtDraw(W, clamp(!lfKlaar('duif') ? t : t <= p ? t * 0.7 : 5.2 + (t - p), 0, 9)), 0, 0, WT_W, WT_H); } }; }
  const lfPad = (x, P) => { x.beginPath(); P.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); };
  const lfGlow = (x, cx, cy, r, col, a) => { if (a <= 0) return; const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(0.25, `rgba(${col},${a * 0.38})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); };
  /* water: rijen van de foto schuiven zacht heen en weer, dichterbij groter */
  const lfWater = (x, src, P, W, y0, y1, t, amp) => { x.save(); lfPad(x, P); x.clip(); for (let y = y0; y < y1;) { const k = (y - y0) / (y1 - y0), rh = 2 + k * 3, a = amp * (0.25 + k); const dx = Math.sin(y * 0.33 / (0.4 + k) + t * 2.1) * a + Math.sin(y * 0.11 - t * 1.3) * a * 0.7, dy = Math.sin(y * 0.21 / (0.5 + k) - t * 1.7) * a * 0.5; x.drawImage(src, 0, clamp(y + dy, y0, y1), W, rh, dx, y, W, rh + 0.6); y += rh; } x.restore(); };
  const LFB = {
    /* Venlo: het bootje dat op de foto aangemeerd ligt vaart weg over de Maas, onder de brug door */
    boot(im, L) {
      const W = L.w, H = L.h, P = lfC(W, H), y = P.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(im, 0, 0, W, H);
      const O = lfC(W, H); O.getContext('2d').drawImage(P, 0, 0);
      /* de ligplaats leeg: kade en paal van iets verderop, met een zachte rand */
      const zet = (bx, by, bw, bh, dx, dy, f, uit) => { const c = lfC(bw, bh), q = c.getContext('2d'); q.drawImage(O, bx + dx, by + dy, bw, bh, 0, 0, bw, bh); q.globalCompositeOperation = 'destination-in'; q.filter = `blur(${f}px)`; if (uit) { lfPad(q, uit.map((p) => [p[0] - bx, p[1] - by])); q.fill(); } else q.fillRect(f * 1.6, f * 1.6, bw - f * 3.2, bh - f * 3.2); y.drawImage(c, bx, by); };
      zet(985, 566, 125, 34, -122, -26, 5); zet(975, 538, 135, 38, -128, -1, 4); zet(975, 520, 90, 36, -110, 11, 3);
      zet(980, 466, 124, 60, -136, -9, 1.2, [[984, 470], [1096, 470], [1096, 520], [1066, 526], [990, 518]]);
      zet(984, 512, 92, 34, -100, 18, 1.6, [[988, 519], [1062, 524], [1062, 541], [988, 541]]);
      /* het bootje zelf, los van de foto */
      const S = 3, B = lfC(120 * S, 80 * S), b = B.getContext('2d'); b.imageSmoothingQuality = 'high'; b.scale(S, S); b.translate(-984, -470);
      const omtrek = [[991, 513], [992, 505], [1000, 503], [1007, 499], [1012, 495], [1006, 494], [1006, 488], [1012, 487], [1014.4, 474.8], [1016.3, 475], [1024, 487], [1027, 492], [1026.5, 498.6], [1040, 498], [1074, 499], [1080, 490.5], [1082, 491.5], [1081.5, 499.6], [1088, 501], [1091, 507], [1095, 509], [1096, 517], [1093.5, 522], [1088, 536], [1072, 538.5], [1000, 540.4], [997.5, 533], [993, 523]];
      b.save(); b.filter = 'blur(.35px)'; lfPad(b, omtrek); b.fill(); b.filter = 'none'; b.globalCompositeOperation = 'source-atop'; b.drawImage(O, 0, 0);
      /* romp achter de steiger bijgewerkt */
      const ro = b.createLinearGradient(0, 520, 0, 541); ro.addColorStop(0, '#0b0a0e'); ro.addColorStop(0.8, '#070609'); ro.addColorStop(0.86, '#43171a'); ro.addColorStop(1, '#3a1518'); b.fillStyle = ro; lfPad(b, [[1056, 523.5], [1080, 521.6], [1094, 519.4], [1096, 540], [1056, 541]]); b.fill(); b.restore();
      const wat = [[395, 495], [470, 488], [620, 494], [700, 502], [860, 520], [985, 538], [1100, 541], [1280, 546], [1280, 665], [1130, 640], [1000, 600], [880, 575], [760, 565], [640, 548], [540, 527], [440, 512]];
      const pad = [[1043, 540, 1], [1000, 552, 1.02], [900, 556, 0.96], [780, 543, 0.83], [680, 526, 0.69], [600, 512, 0.58], [530, 504, 0.5]];
      const waar = (k) => { const f = clamp(k, 0, 1) * (pad.length - 1), i = Math.min(pad.length - 2, Math.floor(f)), q = f - i, g = (n) => { const a = pad[Math.max(0, i - 1)][n], c = pad[i][n], d = pad[i + 1][n], e = pad[Math.min(pad.length - 1, i + 2)][n]; return c + 0.5 * q * (d - a + q * (2 * a - 5 * c + 4 * d - e + q * (3 * (c - d) + e - a))); }; return [g(0), g(1), g(2)]; };
      const kk0 = (v) => { const q = clamp((v - 0.5) / 6.6, 0, 1); return q * q * (1.6 - 0.6 * q); };
      return { waarT: (t) => { const p = waar(kk0(t)); return [p[0], p[1] - 24]; }, leeg(x, t) { x.drawImage(P, 0, 0); lfWater(x, P, wat, W, 488, 665, t, 1.3); }, teken(x, t) {
        const kk = (v) => { const q = clamp((v - 0.5) / 6.6, 0, 1); return q * q * (1.6 - 0.6 * q); };
        x.drawImage(P, 0, 0); lfWater(x, P, wat, W, 488, 665, t, 1.3);
        const [bx, by, bs] = waar(kk(t)), wieg = Math.sin(t * 2.2) * 0.008, vaart = seg(t, 0.8, 2.2);
        x.save(); lfPad(x, wat); x.clip();
        /* spiegeling en schaduw op het water */
        x.save(); x.translate(bx, by); x.scale(bs, bs); x.globalAlpha = 0.34; for (let i = 0; i < 24; i++) { const dx = Math.sin(i * 1.1 + t * 5) * (0.6 + i * 0.09); x.drawImage(B, 0, (70 - (i + 1) * 2.4) * S, 120 * S, 2.4 * S, -59 + dx, i * 1.9 - 1, 120, 2); } x.restore();
        x.save(); x.globalAlpha = 0.4; x.fillStyle = '#15130d'; x.filter = 'none'; x.beginPath(); x.ellipse(bx, by + 0.5, 50 * bs, 3 * bs, 0, 0, 7); x.fill(); x.restore();
        /* hekgolf: een V van lichte en donkere ribbels die achter de boot uitloopt */
        for (let i = 1; i < 46; i++) { const a = i * 0.075, tt = t - a; if (tt < 0.75) break; const [px, py, ps] = waar(kk(tt)), al = (1 - i / 46) * 0.5 * vaart, sp = (4 + a * 15) * ps, st0 = 44 * ps;
          for (const sd of [-1, 1]) { const wx = px + st0 + Math.sin(i * 1.7) * 2, wy = py - 1 + sd * sp * (sd < 0 ? 0.28 : 0.62) + 1; x.strokeStyle = i % 2 ? `rgba(226,222,200,${al * 0.75})` : `rgba(30,26,14,${al * 0.7})`; x.lineWidth = (1.1 + a * 0.35) * ps; x.beginPath(); x.moveTo(wx - 7 * ps, wy + sd * 0.8); x.quadraticCurveTo(wx, wy - 0.8, wx + 8 * ps, wy + sd * 1.1); x.stroke(); }
          if (i < 22) { x.fillStyle = `rgba(238,236,222,${al * 0.55 * (1 - i / 22)})`; x.beginPath(); x.ellipse(px + st0 + Math.sin(i * 3.1) * 2, py + Math.sin(i * 2.3 + t * 4) * 1.2 * ps, (4 + a * 4) * ps, (1.3 + a) * ps, 0, 0, 7); x.fill(); } }
        x.restore();
        x.save(); x.translate(bx, by + Math.sin(t * 2.7) * 0.5); x.rotate(wieg); x.scale(bs, bs); x.imageSmoothingQuality = 'high'; x.drawImage(B, -59, -70, 120, 80); x.restore();
        /* boeggolf */
        if (vaart > 0) { x.save(); x.lineCap = 'round'; for (let i = 0; i < 5; i++) { x.strokeStyle = `rgba(240,238,226,${0.5 * vaart * (1 - i / 6)})`; x.lineWidth = (1.5 - i * 0.2) * bs; x.beginPath(); const q = i * 7 + Math.sin(t * 9 + i) * 1.2; x.moveTo(bx + (-47 + q) * bs, by - 0.5 * bs + i * 0.7 * bs); x.lineTo(bx + (-41 + q) * bs, by + (0.7 + i * 0.7) * bs); x.stroke(); } x.restore(); }
      } };
    },
    /* Sittard: het wordt avond, de lichtmasten van het stadion springen aan en er gaat vuurwerk de lucht in */
    stad(im, L) {
      const W = L.w, H = L.h, D = lfC(W, H), y = D.getContext('2d', { willReadFrequently: true }); y.drawImage(im, 0, 0, W, H);
      const px = y.getImageData(0, 0, W, H).data;
      /* nacht: donker en blauw, met de lucht als verloop */
      const N = lfC(W, H), n = N.getContext('2d'); n.drawImage(D, 0, 0); n.globalCompositeOperation = 'multiply'; { const g = n.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0e1738'); g.addColorStop(0.09, '#33406e'); g.addColorStop(0.135, '#4a4a72'); g.addColorStop(0.17, '#1f2947'); g.addColorStop(1, '#242f55'); n.fillStyle = g; n.fillRect(0, 0, W, H); }
      /* ramen: donkere vakjes in de blauwe gevel krijgen warm licht */
      const gevel = [[96, 318], [116, 262], [430, 395], [600, 492], [676, 480], [672, 586], [600, 602], [470, 585], [330, 480], [160, 370]], M = lfC(W, H), m = M.getContext('2d'); lfPad(m, gevel); m.fill(); lfPad(m, [[845, 330], [1040, 205], [1040, 262], [850, 412]]); m.fill();
      const md = m.getImageData(0, 0, W, H), q = md.data; for (let i = 0; i < q.length; i += 4) { const l = (px[i] + px[i + 1] + px[i + 2]) / 3, a = q[i + 3] > 100 && l < 88 ? clamp((92 - l) / 30, 0, 1) : 0, v = 0.6 + 0.4 * rnd(((i / 4) % W >> 5) * 7 + (((i / 4 / W) | 0) >> 5) * 13); q[i] = 255; q[i + 1] = 205; q[i + 2] = 128; q[i + 3] = a * 235 * v; } m.putImageData(md, 0, 0); { const z = lfC(W, H), zx = z.getContext('2d'); zx.filter = 'blur(1px)'; zx.drawImage(M, 0, 0); zx.drawImage(M, 0, 0); m.clearRect(0, 0, W, H); m.drawImage(z, 0, 0); }
      /* veld en tribunes in het volle licht */
      const V = lfC(W, H), v = V.getContext('2d'); v.save(); v.filter = 'blur(2px)'; lfPad(v, [[262, 219], [650, 156], [905, 172], [560, 297], [450, 268]]); v.fill(); v.globalCompositeOperation = 'destination-out'; v.fillStyle = '#000'; v.globalAlpha = 0.75; v.fillRect(552, 100, 9, 200); v.restore(); v.globalCompositeOperation = 'source-in'; v.drawImage(D, 0, 0); v.globalCompositeOperation = 'source-atop'; v.globalCompositeOperation = 'lighter'; v.globalAlpha = 0.22; v.drawImage(V, 0, 0);
      const mast = [[552, 112, 1.25, 1.9], [926, 80, 0.85, 2.25], [652, 76, 0.6, 2.55], [239, 95, 0.6, 2.8]];
      const stad = Array.from({ length: 95 }, (_, i) => [rnd(i + 900) * W, 88 + rnd(i + 1000) * 62, 0.5 + rnd(i + 1100) * 0.9, 1 + rnd(i + 1200) * 1.6]).filter(([a, b]) => !(a > 250 && a < 960 && b > 138));
      const KL = ['255,196,90', '255,92,84', '110,220,140', '255,236,190', '255,150,60'];
      const pijl = [[3.3, 455, 62, 0], [3.75, 705, 48, 2], [4.2, 575, 40, 1], [4.75, 390, 58, 4], [5.0, 800, 55, 0], [5.4, 640, 52, 3], [5.65, 500, 36, 2], [6.0, 730, 44, 1], [6.2, 430, 48, 0], [6.35, 585, 42, 3]].map(([a, b, c, d], i) => ({ t: a, x: b, y: c, c: d, van: [560 + (rnd(i + 5) - 0.5) * 150, 222 + rnd(i + 9) * 24], s: Array.from({ length: 170 }, (_, j) => { const an = rnd(i * 97 + j) * 6.283, z = rnd(i * 53 + j + 400) * 2 - 1, r = Math.sqrt(1 - z * z) * (0.9 + rnd(i * 31 + j + 70) * 0.14); return [Math.cos(an) * r, z * (0.9 + rnd(j) * 0.1), rnd(j + i * 7)]; }) }));
      return { teken(x, t) {
        const na = eInOut(seg(t, 0.1, 1.9)); x.drawImage(D, 0, 0); x.globalAlpha = na; x.drawImage(N, 0, 0); x.globalAlpha = 1;
        const aan = mast.map(([, , , t0]) => { const q2 = t - t0; return q2 < 0 ? 0 : q2 < 0.34 ? [0.7, 0.1, 0.9, 0.35][Math.floor(q2 / 0.085)] : 1; }), licht = (aan[0] * 1.4 + aan[1] + aan[2] + aan[3]) / 4.4;
        x.globalAlpha = seg(t, 1.2, 2.2); x.drawImage(M, 0, 0); x.globalAlpha = licht; x.drawImage(V, 0, 0); x.globalAlpha = 1;
        x.save(); x.globalCompositeOperation = 'lighter';
        stad.forEach(([a, b, r, t0], i) => { const al = seg(t, t0, t0 + 0.4) * (0.65 + 0.2 * Math.sin(t * 2 + i)); if (al > 0) { x.fillStyle = `rgba(255,${190 + (i % 4) * 12},${110 + (i % 3) * 40},${al})`; x.fillRect(a, b, r * 1.5, r * 1.3); } });
        lfGlow(x, 570, 225, 300, '190,215,255', 0.2 * licht);
        mast.forEach(([a, b, r], i) => { const k = aan[i]; if (!k) return; lfGlow(x, a, b, 85 * r, '205,225,255', 0.55 * k); for (let c = 0; c < 6; c++) for (let d = 0; d < 2; d++) { x.fillStyle = `rgba(255,255,250,${k})`; x.beginPath(); x.arc(a + (c - 2.5) * 5.6 * r, b + d * 9 * r - 3, 2.3 * r, 0, 7); x.fill(); } });
        /* vuurwerk: pijl omhoog, bol van vonken die uitwaaiert, zakt en dooft; de kleur valt op de daken */
        pijl.forEach((p) => { const q2 = t - p.t; if (q2 < 0 || q2 > 2.6) return; const c = KL[p.c];
          if (q2 < 0.55) { const k = eOut(q2 / 0.55); for (let i = 0; i < 9; i++) { const kk = Math.max(0, k - i * 0.022); x.fillStyle = `rgba(255,220,160,${0.8 * (1 - i / 9)})`; x.fillRect(lerp(p.van[0], p.x, kk) - 0.9, lerp(p.van[1], p.y, kk), 1.8, 3); } return; }
          const a = q2 - 0.55, uit = 1 - Math.exp(-3.2 * a), dov = Math.pow(clamp(1 - a / 2, 0, 1), 1.4); lfGlow(x, p.x, p.y, 230, c, 0.45 * Math.exp(-a * 5)); lfGlow(x, 560, 330, 420, c, 0.13 * Math.exp(-a * 2.6));
          /* vonken in vier helderheden gebundeld: evenveel vonken, veel minder tekenopdrachten */
          const bak = [null, null, null, null], uit0 = 1 - Math.exp(-3.2 * Math.max(0, a - 0.16)), zak0 = Math.max(0, a - 0.16) ** 2 * 13;
          for (const [sx, sy, r] of p.s) { const fl = a > 0.8 ? 0.45 + 0.55 * Math.sin(t * 34 + r * 50) : 1; if (fl <= 0.02) continue; const B = bak[Math.min(3, Math.floor(fl * 4))] ||= new Path2D(); B.moveTo(p.x + sx * 98 * uit0, p.y + sy * 98 * uit0 + zak0); B.lineTo(p.x + sx * 98 * uit, p.y + sy * 98 * uit + a * a * 13 + 0.6); }
          x.lineWidth = (a < 0.16 ? 0.9 : 1.5) * (0.6 + dov * 0.5); bak.forEach((B, i) => { if (B) { x.strokeStyle = `rgba(${a < 0.16 ? '255,250,235' : c},${dov * (a > 0.8 ? (i + 0.5) / 4 : 1)})`; x.stroke(B); } }); });
        x.restore();
      } };
    },
    /* Maastricht: de zon gaat onder achter de Maasbrug, de lantaarns gaan aan en spiegelen in het stromende water */
    brug(im, L) {
      const W = L.w, H = L.h, D = lfC(W, H); D.getContext('2d').drawImage(im, 0, 0, W, H);
      const kleur = (st) => { const c = lfC(W, H), q = c.getContext('2d'); q.drawImage(D, 0, 0); q.globalCompositeOperation = 'multiply'; const g = q.createLinearGradient(0, 0, 0, H); st.forEach(([a, b]) => g.addColorStop(a, b)); q.fillStyle = g; q.fillRect(0, 0, W, H); return c; };
      const Z = kleur([[0, '#8fa3cf'], [0.16, '#e6b59a'], [0.3, '#ffb066'], [0.4, '#ffbe7c'], [0.56, '#e2a27c'], [0.62, '#e8a26c'], [1, '#7e7ba2']]), N = kleur([[0, '#121d45'], [0.14, '#2f3a72'], [0.27, '#8a5876'], [0.36, '#c97c62'], [0.42, '#5c5473'], [0.57, '#3a4068'], [0.62, '#6a5a78'], [1, '#1d2750']]);
      const wat = [[0, 548], [215, 556], [300, 566], [405, 580], [535, 598], [640, 597], [712, 619], [832, 621], [832, 702], [1245, 703], [1245, 951], [0, 951]];
      const lamp = [[602, 290, 1], [612, 287, 1], [627, 303, 0.8], [636, 303, 0.8], [768, 268, 1.25], [785, 268, 1.25], [797, 284, 1], [473, 312, 0.75], [484, 312, 0.75], [508, 325, 0.7], [519, 325, 0.7], [288, 352, 0.6], [297, 352, 0.6]];
      const raam = [[27, 336, 18, 28], [53, 336, 18, 28], [80, 336, 18, 28], [1, 376, 16, 26], [27, 376, 18, 26], [53, 376, 18, 26], [226, 336, 16, 24], [258, 336, 16, 24], [285, 336, 15, 24], [311, 336, 16, 24], [226, 378, 16, 24], [258, 378, 16, 24], [285, 378, 15, 24], [311, 378, 16, 24], [344, 363, 15, 25], [367, 363, 16, 25], [390, 363, 14, 25], [472, 353, 10, 24], [500, 353, 10, 24], [526, 353, 10, 24]];
      const boog = [[398, 562, 34], [526, 574, 50], [682, 592, 70]];
      const meeuw = [[0.2, 210, 0.9], [0.5, 170, 1.1], [0.75, 235, 0.75], [1.5, 120, 1.3]];
      return { teken(x, t) {
        const a = eInOut(seg(t, 0.1, 2.1)), b = eInOut(seg(t, 2, 4.4)); if (a < 1) x.drawImage(D, 0, 0); if (a > 0 && b < 1) { x.globalAlpha = a; x.drawImage(Z, 0, 0); } if (b > 0) { x.globalAlpha = b; x.drawImage(N, 0, 0); } x.globalAlpha = 1;
        if (a < 1) lfWater(x, D, wat, W, 548, 951, t, 2.6); if (a > 0 && b < 1) { x.save(); x.globalAlpha = a; lfWater(x, Z, wat, W, 548, 951, t, 2.6); x.restore(); } if (b > 0) { x.save(); x.globalAlpha = b; lfWater(x, N, wat, W, 548, 951, t, 2.6); x.restore(); }
        x.save(); x.globalCompositeOperation = 'lighter';
        raam.forEach(([rx, ry, rw, rh], i) => { if (i % 5 === 3) return; const k = seg(t, 2.6 + rnd(i + 40) * 2.2, 2.8 + rnd(i + 40) * 2.2); if (k <= 0) return; x.fillStyle = `rgba(255,${176 + (i % 3) * 14},92,${0.5 * k})`; x.fillRect(rx + 1, ry + 1, rw - 2, rh - 2); lfGlow(x, rx + rw / 2, ry + rh / 2, 34, '255,170,80', 0.16 * k); });
        lamp.forEach(([lx, ly, s], i) => { const q = t - 2.9 - Math.floor(i / 2) * 0.16, k = q < 0 ? 0 : q < 0.2 ? (Math.floor(q * 25) % 2 ? 0.25 : 0.9) : 1; if (!k) return; lfGlow(x, lx, ly + 3, 50 * s, '255,190,105', 0.42 * k); lfGlow(x, lx, ly + 3, 12 * s, '255,240,205', 0.95 * k); });
        /* de bogen warm uitgelicht */
        x.restore(); x.save(); x.beginPath(); x.rect(0, 380, W, 240); x.clip(); x.globalCompositeOperation = 'lighter'; boog.forEach(([bx, by, r], i) => lfGlow(x, bx, by - r * 0.4, r * 1.6, '255,150,62', 0.42 * seg(t, 3.7 + i * 0.13, 4.5 + i * 0.13))); x.restore();
        /* spiegeling: trillende lichtstrepen */
        x.save(); lfPad(x, wat); x.clip(); x.globalCompositeOperation = 'lighter';
        const str = (sx, y0, y1, wd, c, al) => { if (al <= 0) return; for (let y = y0, i = 0; y < y1; i++) { const k = (y - y0) / (y1 - y0), hh = 1.6 + k * 2.6, br = wd * (0.5 + k * 0.9) * (0.45 + 0.55 * Math.abs(Math.sin(i * 1.93 + t * 3.1) * Math.cos(i * 0.71 - t * 1.9))), dx = Math.sin(i * 0.9 + t * 2.6) * wd * 0.35 * (0.3 + k); x.fillStyle = `rgba(${c},${al * (1 - k) * (0.5 + 0.5 * Math.sin(i * 2.7 + t * 5))})`; x.fillRect(sx + dx - br * 0.43, y - hh * 0.42, br * 0.86, hh * 0.84); y += hh * 1.12; } };
        lamp.forEach(([lx, , s], i) => str(lx, 556 + clamp((lx - 215) * 0.105, 0, 68), 730 + s * 90, 11 * s, '255,186,105', 0.62 * Math.min(1, s) * seg(t, 3.1 + i * 0.08, 3.6 + i * 0.08)));
        boog.forEach(([bx, by, r], i) => { str(bx, by + 8, by + 140, r * 0.7, '255,140,60', 0.3 * seg(t, 3.9, 4.8)); });
        /* zon op de golven, dooft als het nacht wordt */
        for (let i = 0; i < 70; i++) { const gy = 565 + rnd(i + 30) ** 1.4 * 370, gx = rnd(i + 130) * W, al = Math.max(0, Math.sin(t * (1.6 + rnd(i) * 2) + i * 2.4)) ** 5 * (0.55 * a * (1 - b) + 0.12); if (al > 0.02) { x.fillStyle = `rgba(255,214,160,${al})`; x.beginPath(); x.ellipse(gx, gy, 5 + (gy - 560) * 0.03, 0.9 + (gy - 560) * 0.003, 0, 0, 7); x.fill(); } }
        x.restore();
        /* meeuwen */
        meeuw.forEach(([t0, my, s], i) => { const q = (t - t0) / 5.2; if (q <= 0 || q >= 1) return; const mx = lerp(-40, W * 0.86, q), yy = my + Math.sin(q * 7 + i) * 16 - q * 40, gl = Math.sin(t * 1.3 + i * 2) > 0.25, f = gl ? 0.35 : Math.sin(t * 11 + i * 2.1), sp = 15 * s; x.save(); x.translate(mx, yy); x.rotate(-0.06); x.fillStyle = `rgba(52,50,66,${0.85 * Math.min(1, q * 8, (1 - q) * 8)})`; for (const d of [-1, 1]) { x.beginPath(); x.moveTo(0, -1.2 * s); x.quadraticCurveTo(d * sp * 0.42, -f * sp * 0.55 - 3.4 * s, d * sp, -f * sp * 0.38 + 0.6 * s); x.quadraticCurveTo(d * sp * 0.45, -f * sp * 0.48 - 0.4 * s, 0, 1.5 * s); x.fill(); } x.beginPath(); x.ellipse(1 * s, 0.2 * s, 5.2 * s, 1.5 * s, 0, 0, 7); x.fill(); x.restore(); });
      } };
    },
    /* Baek: een vliegtuig stijgt op, komt achter de verkeerstoren vandaan en vliegt laag over de vertrekhal */
    vlieg(im, L) {
      const W = L.w, H = L.h, D = lfC(W, H); { const q = D.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(im, 0, 0, W, H); }
      const voor = [[[1016, 166], [1026, 136], [1048, 132], [1048, 122], [1096, 122], [1102, 134], [1112, 150], [1121, 190], [1117, 212], [1098, 246], [1097, 420], [1034, 420], [1034, 246], [1019, 214]], [[995, 280], [1034, 345], [1100, 350], [1280, 375], [1280, 627], [0, 627], [0, 130], [160, 150], [400, 186], [600, 212], [850, 250], [994, 280]], [[412, 185], [455, 136], [500, 144], [560, 156], [602, 166], [858, 208], [856, 250], [600, 215]], [[313, 84], [321, 84], [328, 190], [322, 285], [311, 285], [310, 160]], [[574, 119], [612, 121], [624, 136], [626, 220], [617, 220], [616, 134], [598, 128], [576, 126]], [[862, 184], [868, 184], [874, 260], [862, 262]], [[1090, 226], [1128, 230], [1136, 242], [1136, 360], [1130, 360], [1129, 240], [1091, 230]], [[1210, 254], [1216, 262], [1230, 340], [1211, 340]]];
      /* 3D-model: romp als omwentelingslichaam, vleugels, staart en motoren; x = vooruit, y = omhoog, z = links */
      const F = [], add = (P, c, sp = 0.25) => F.push({ P, c, sp }), WIT = [243, 244, 246], ROOD = [206, 32, 40], GEEL = [246, 190, 38], GROEN = [22, 128, 66], GRIJS = [168, 174, 182];
      const NR = 22, prof = [[17.6, 0.05, -0.55], [17.2, 0.5, -0.48], [16.4, 0.98, -0.32], [15.2, 1.45, -0.14], [13.6, 1.78, -0.03], [11.5, 1.88, 0], [8, 1.88, 0], [4, 1.88, 0], [0, 1.88, 0], [-4, 1.88, 0], [-8, 1.88, 0], [-10.5, 1.72, 0.14], [-13, 1.36, 0.46], [-15.4, 0.86, 0.86], [-17.4, 0.4, 1.2], [-18.4, 0.12, 1.34]];
      for (let i = 0; i < prof.length - 1; i++) for (let j = 0; j < NR; j++) { const p = (q, a) => [prof[q][0], prof[q][2] + Math.sin(a) * prof[q][1], Math.cos(a) * prof[q][1]], a0 = j / NR * 6.2832, a1 = (j + 1) / NR * 6.2832, am = Math.sin((a0 + a1) / 2), mx = (prof[i][0] + prof[i + 1][0]) / 2; add([p(i, a0), p(i + 1, a0), p(i + 1, a1), p(i, a1)], am < -0.55 ? [204, 208, 214] : mx < -10 && am > -0.2 ? (mx < -14 ? GROEN : mx < -12 ? GEEL : ROOD) : WIT, 0.5); }
      const vl = (P, d, c, sp) => { const o = P.map((p) => [p[0], p[1] + d, p[2]]); add(P, c.map((v) => v * 0.97), sp); add(o, c, sp); for (let i = 0; i < P.length; i++) { const k = (i + 1) % P.length; add([P[i], P[k], o[k], o[i]], c.map((v) => v * 0.9), sp); } };
      for (const s of [-1, 1]) {
        for (let i = 0; i < 4; i++) { const g = (k) => [[lerp(4.6, -3.4, k), lerp(-1.1, 1.0, k * k * 0.5 + k * 0.5), s * lerp(1.4, 17, k)], [lerp(-3, -5.2, Math.min(1, k * 1.0)), lerp(-1.1, 1.0, k * k * 0.5 + k * 0.5), s * lerp(1.4, 17, k)]], a = g(i / 4), b = g((i + 1) / 4); vl([a[0], b[0], b[1], a[1]], 0.3 * (1 - i / 5), GRIJS, 0.3); }
        add([[-3.4, 1, s * 17], [-5.2, 1, s * 17], [-6, 3, s * 17.6], [-5, 3, s * 17.6]], ROOD);
        vl([[-13.6, 0.9, s * 0.7], [-17.2, 1.3, s * 6.3], [-18.6, 1.3, s * 6.3], [-17, 0.9, s * 0.5]], 0.16, GRIJS, 0.3);
        const e = [[5.6, 0.92], [5.2, 1.1], [3.6, 1.14], [1.8, 0.86], [0.9, 0.55]]; for (let i = 0; i < e.length - 1; i++) for (let j = 0; j < 14; j++) { const p = (q, a) => [e[q][0], -2.15 + Math.sin(a) * e[q][1], s * 5.6 + Math.cos(a) * e[q][1]], a0 = j / 14 * 6.2832, a1 = (j + 1) / 14 * 6.2832; add([p(i, a0), p(i + 1, a0), p(i + 1, a1), p(i, a1)], i === 0 ? [214, 218, 224] : i < 3 ? WIT : [96, 98, 104], 0.5); }
        add(Array.from({ length: 14 }, (_, j) => [5.45, -2.15 + Math.sin(j / 14 * 6.2832) * 0.88, s * 5.6 + Math.cos(j / 14 * 6.2832) * 0.88]), [30, 32, 38], 0);
        add([[4.2, -1.15, s * 5.6], [0.6, -0.75, s * 5.6], [0.4, -1.7, s * 5.6], [3.6, -1.7, s * 5.6]], WIT);
        for (let i = 0; i < 30; i++) { const wx = 11.4 - i * 0.74; add([[wx, 0.5, s * 1.845], [wx - 0.34, 0.5, s * 1.845], [wx - 0.34, 0.98, s * 1.66], [wx, 0.98, s * 1.66]].map((p) => [p[0], p[1], p[2] * 1.01]), [46, 56, 74], 0); }
        add([[16.05, 0.42, s * 0.72], [15.2, 0.5, s * 1.3], [15.0, 1.02, s * 1.0], [15.65, 0.86, s * 0.6]].map((p) => [p[0], p[1], p[2] * 1.03]), [28, 34, 46], 0);
      }
      add([[16.25, 0.42, 0.7], [16.25, 0.42, -0.7], [15.6, 0.98, -0.55], [15.6, 0.98, 0.55]], [28, 34, 46], 0);
      { const st = (a, b, c) => { const g = (k) => [[lerp(-11.4, -16.6, k), lerp(1.3, 7.6, k)], [lerp(-17.2, -18.8, k), lerp(1.3, 7.6, k)]], p = g(a), q = g(b); for (const z of [-0.13, 0.13]) add([[...p[0], z], [...q[0], z], [...q[1], z], [...p[1], z]], c, 0.3); }; st(0, 0.36, ROOD); st(0.36, 0.68, GEEL); st(0.68, 1, GROEN); }
      const nrm = (P) => { const a = P[0], b = P[1], c = P[2], d = P[P.length - 1], u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v = [d[0] - b[0], d[1] - b[1], d[2] - b[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; return n.map((q) => q / l); };
      F.forEach((f) => { f.n = nrm(f.P); });
      const f0 = 1080, HX = 640, HY = 432;
      /* baan over het beeld: [x, hoogte, afstand] */
      const BN = [[1330, 62, 940], [1210, 84, 800], [1070, 114, 680], [890, 134, 560], [640, 141, 450], [300, 134, 365], [-190, 121, 310]];
      const pos = (k) => { const f = clamp(k, 0, 1) * 6, i = Math.min(5, Math.floor(f)), q = f - i, g = (n) => { const a = BN[Math.max(0, i - 1)][n], c = BN[i][n], d = BN[i + 1][n], e = BN[Math.min(6, i + 2)][n]; return c + 0.5 * q * (d - a + q * (2 * a - 5 * c + 4 * d - e + q * (3 * (c - d) + e - a))); }; const Z = g(2); return [(g(0) - HX) * Z / f0, g(1), Z]; };
      const zon = (() => { const l = [-0.45, 0.75, -0.5], m = Math.hypot(...l); return l.map((q) => q / m); })();
      return { D, teken(x, t) {
        x.drawImage(D, 0, 0); const k = (t - 0.3) / 6.3; if (k <= 0 || k >= 1) return;
        const p = pos(clamp(k, 0, 1.12)), p2 = pos(clamp(k, 0, 0.99) + 0.005), p1 = pos(clamp(k, 0, 0.99)), v = [p2[0] - p1[0], (p2[1] - p1[1]) + 0.0, p2[2] - p1[2]], vl2 = Math.hypot(...v);
        if (!Number.isFinite(p[2])) return;
        /* assen: vooruit = vliegrichting met de neus iets omhoog; rolt een beetje */
        const hd = [v[0] / vl2, 0, v[2] / vl2], hl = Math.hypot(hd[0], hd[2]); hd[0] /= hl; hd[2] /= hl; const pi = 0.17, fw = [hd[0] * Math.cos(pi), Math.sin(pi), hd[2] * Math.cos(pi)], li0 = [-hd[2], 0, hd[0]], rol = 0.05 + 0.1 * Math.sin(k * 3), up0 = [li0[1] * fw[2] - li0[2] * fw[1], li0[2] * fw[0] - li0[0] * fw[2], li0[0] * fw[1] - li0[1] * fw[0]], sg = up0[1] < 0 ? -1 : 1;
        const up = [0, 1, 2].map((i) => up0[i] * sg * Math.cos(rol) + li0[i] * Math.sin(rol)), le = [0, 1, 2].map((i) => li0[i] * Math.cos(rol) - up0[i] * sg * Math.sin(rol));
        const R = (q0) => { const q = [q0[0] * 1.7, q0[1] * 1.7, q0[2] * 1.7]; return [fw[0] * q[0] + up[0] * q[1] + le[0] * q[2], fw[1] * q[0] + up[1] * q[1] + le[1] * q[2], fw[2] * q[0] + up[2] * q[1] + le[2] * q[2]]; };
        const sc = [], nevel = clamp((p[2] - 200) / 900, 0, 1) * 0.42;
        for (const f of F) { let zz = 0; const P = f.P.map((q) => { const a = R(q), X = p[0] + a[0], Y = p[1] + a[1], Z = p[2] + a[2]; zz += Math.hypot(X, Y, Z); return [HX + f0 * X / Z, HY - f0 * Y / Z]; }); let n = R(f.n).map((q) => q / 1.7); const c0 = R(f.P[0]), dir = [p[0] + c0[0], p[1] + c0[1], p[2] + c0[2]]; if (n[0] * dir[0] + n[1] * dir[1] + n[2] * dir[2] > 0) n = n.map((q) => -q);
          const dif = Math.max(0, n[0] * zon[0] + n[1] * zon[1] + n[2] * zon[2]), amb = 0.5 + 0.2 * n[1], spc = Math.pow(dif, 14) * f.sp * 120, li = amb + dif * 0.62; sc.push([zz / P.length - (f.sp === 0 ? 0.35 : 0), P, f.c.map((q, i) => { const w = Math.min(255, q * li + spc); return Math.round(lerp(w, [196, 210, 226][i], nevel)); })]); }
        sc.sort((a, b) => b[0] - a[0]);
        x.save(); x.lineJoin = 'round'; x.lineWidth = 0.5; for (const [, P, c] of sc) { x.fillStyle = x.strokeStyle = `rgb(${c})`; lfPad(x, P); x.fill(); x.stroke(); }
        /* landingslichten en rood knipperlicht */
        x.globalCompositeOperation = 'lighter'; for (const s of [-1, 1]) { const a = R([4.4, -1, s * 2.4]), Z = p[2] + a[2]; lfGlow(x, HX + f0 * (p[0] + a[0]) / Z, HY - f0 * (p[1] + a[1]) / Z, 5 + 2400 / Z, '255,250,225', 0.85 * (1 - seg(k, 0.6, 0.85))); } if (t % 1 < 0.1) { const a = R([0, -2, 0]), Z = p[2] + a[2]; lfGlow(x, HX + f0 * (p[0] + a[0]) / Z, HY - f0 * (p[1] + a[1]) / Z, 4 + 2600 / Z, '255,50,40', 0.9); } x.restore();
        /* wat ervoor staat (toren, gebouw, masten) weer eroverheen */
        x.save(); x.beginPath(); voor.forEach((P) => { P.forEach((q, i) => (i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]))); x.closePath(); }); x.clip('nonzero'); x.drawImage(D, 0, 0);
        /* de schaduw schiet over de weg en de gevel */
        { const q = seg(t, 3.9, 6.2); if (q > 0 && q < 1) { const sx = lerp(1420, -260, q); x.translate(sx, 540); x.scale(1, 0.24); const g = x.createRadialGradient(0, 0, 0, 0, 0, 250); g.addColorStop(0, 'rgba(12,14,22,.32)'); g.addColorStop(0.5, 'rgba(12,14,22,.18)'); g.addColorStop(1, 'rgba(12,14,22,0)'); x.fillStyle = g; x.fillRect(-260, -260, 520, 520); } }
        x.restore();
      } };
    },
  };
  /* 'in de huid': de foto duikt het ding in en een 3D-filmpje vult het hele scherm (stuurhut, spits van Fortuna, meeuw, vliegtuigraampje) */
  const LF_P0 = { boot: 3.4, stad: 3.3, brug: 2.1, vlieg: 4.3, duif: 2 }, lfFilms = {}, lfBlob = {};
  const lfDuik = { boot: (R) => R.waarT(3.4), stad: () => [560, 225], brug: () => [290, 205], vlieg: () => [560, 82], duif: () => [252, 175] };
  /* het filmpje wordt eerst helemaal opgehaald, zodat het in de zaal nooit hapert op het netwerk */
  function lfFilm(k) {
    if (lfFilms[k]) return lfFilms[k];
    const F = lfFilms[k] = { ok: 0, v: null }, mis = () => { setTimeout(() => { if (!F.ok) delete lfFilms[k]; }, 5000); };
    (lfBlob[k.replace('2', '')] ||= fetch(`huid/${k.replace('2', '')}.mp4`).then((r) => { if (!r.ok) throw 0; return r.blob(); }).catch((e) => { delete lfBlob[k.replace('2', '')]; throw e; })).then((b) => { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.onloadeddata = () => { F.ok = 1; }; v.onerror = mis; v.src = URL.createObjectURL(b.type ? b : new Blob([b], { type: 'video/mp4' })); v.load(); F.v = v; }).catch(mis);
    return F;
  }
  /* er is per film maar een speler. Het grootste beeld is de baas over de tijd; kleine voorbeelden kijken alleen mee,
     anders trekken ze de film steeds naar hun eigen moment. Bijsturen gaat zacht via de snelheid: springen in een film hapert. */
  /* de harmonie zoekt het Vrijthof: 43,84 s film, daarna juicht de kapel door in een lus (in het bestand 10x achter elkaar) */
  const VR_LUS = 41.92, VR_PV = 63, VR_STAP = 1.92 * 10;
  /* zelf bepalen wanneer ze hem vinden (st.vrman): ze blijven zoeken (0 - VR_ZOEK in een lus) tot st.vrT, het moment van de knop. Dan staan ze op het Vrijthof en gaan 0,6 s later de lichten aan. */
  const VR_ZOEK = 37.4;
  const vrU = (st, t, u) => (!st.vrman ? u : +st.vrT ? VR_ZOEK + Math.max(0, (t - st.vrT) / 1000) : u % VR_ZOEK);
  const vrTijd = (u) => (u < VR_LUS ? u : VR_LUS + ((u - VR_LUS) % VR_STAP));
  function lfBeeld(k, q, w = 0, duur = LF_PV) {
    if (window.ZaalAnim && ZaalAnim.lfTest) return ZaalAnim.lfTest(k, q);
    const F = lfFilm(k), v = F.v; if (!F.ok) { if (stilOp()) ZaalAnim.bezig = true; return null; }
    const nu = performance.now(), begin = nu - q * 1000, b = F.baas;
    if (stilOp()) { F.baas = { begin, w, t: nu }; F.sprong = 0; stilZet(v, clamp(q, 0, duur - 0.05)); return v.readyState >= 2 ? v : null; }
    if (b && Math.abs(b.begin - begin) > 250 && nu - b.t < 600 && b.w > w) return v.readyState >= 2 ? v : null;
    const wissel = !b || Math.abs(b.begin - begin) > 250; F.baas = { begin, w: wissel ? w : Math.max(w, b.w), t: nu };
    if (q > 0 && q < duur - 0.1) {
      const mis = q - v.currentTime;
      if (!v.seeking && Math.abs(mis) > (wissel ? 0.3 : 1.2) && nu - (F.sprong || 0) > (wissel ? 0 : 1500)) { F.sprong = nu; v.currentTime = clamp(q + 0.05, 0, duur - 0.05); }
      const r = Math.abs(mis) < 0.08 ? 1 : clamp(1 + mis * 0.35, 0.85, 1.2); if (Math.abs(v.playbackRate - r) > 0.03) v.playbackRate = r;
      if (v.paused) v.play().catch(() => {});
    } else { if (!v.paused) v.pause(); if (q <= 0 && v.currentTime > 0.05 && !v.seeking) v.currentTime = 0; }
    clearTimeout(F.wacht); F.wacht = setTimeout(() => v.pause(), 700);
    return v.readyState >= 2 ? v : null;
  }
  /* tweede speler klaarzetten op het moment dat ze het vinden, zodat de knop meteen werkt */
  function lfParkeer(k, q) { if (window.ZaalAnim && ZaalAnim.lfTest) return; const F = lfFilm(k), v = F.v; if (F.ok && !F.baas && !v.seeking && Math.abs(v.currentTime - q) > 0.04) v.currentTime = q; }
  /* film met een lus aan het eind (lus = begin van de lus, stap = lengte in het bestand). Twee spelers om en om, zodat het nooit hapert bij het terugspringen */
  function lfLus(k, u, w, lus, stap) {
    const r = Math.max(0, Math.floor((u - lus) / stap)), q = u < lus ? u : lus + ((u - lus) % stap), a = r % 2 ? k + '2' : k, b = r % 2 ? k : k + '2';
    if (!lfKlaar(a)) { lfFilm(a); lfFilm(b); return null; }
    lfFilm(b); { const B = lfFilms[b]; if (B && B.baas && performance.now() - B.baas.t > 900) B.baas = null; if (u > 1) lfParkeer(b, lus); }
    return lfBeeld(a, q, w, lus + stap + 0.4);
  }
  const lfVul = (x, w, h, v) => { const iw = v.videoWidth || v.width, ih = v.videoHeight || v.height, f = Math.max(w / iw, h / ih); x.imageSmoothingQuality = 'low'; x.drawImage(v, (w - iw * f) / 2, (h - ih * f) / 2, iw * f, ih * f); return [f * iw / 1280, (w - iw * f) / 2, (h - ih * f) / 2]; };
  const lfKlaar = (k) => !!(window.ZaalAnim && ZaalAnim.lfTest) || !!lfFilm(k).ok;
  function lfKijk(x, R, t, z) {
    const L = R.L, k = R.k, P0 = LF_P0[k], q = t - P0; if (q < -0.6 || !lfKlaar(k)) { R.teken(x, t); return; }
    const vw = L.w / z, vh = L.h / z, vx = L.w * L.fx * (1 - 1 / z), vy = L.h * L.fy * (1 - 1 / z);
    const d = q < LF_PV / 2 ? eIn(seg(q, -0.6, 0.15)) : 1 - eOut(seg(q, LF_PV - 0.2, LF_PV + 0.65)), ts = q < 0 ? t : q < LF_PV ? P0 : t - LF_PV;
    x.save(); if (d > 0) { const o = lfDuik[k](R), f = 1 + 7 * d; x.translate(lerp(o[0], vx + vw / 2, d), lerp(o[1], vy + vh / 2, d)); x.scale(f, f); x.translate(-o[0], -o[1]); } R.teken(x, ts); x.restore();
  }
  /* bedekt de film het hele scherm? dan hoeft de kaart erachter niet getekend te worden */
  const lfDekt = (R, t, w) => { const q = t - LF_P0[R.k]; return q > 0.3 && q < LF_PV - 0.32 && lfKlaar(R.k) && !!lfBeeld(R.k, q, w); };
  /* schermvullend filmpje dat uit de foto groeit en er weer in terugzakt; r = plek van de foto [midden x, midden y, breedte, hoogte] */
  function lfVol(x, w, h, R, t, r) {
    if (R.k === 'brug') { lfFilm('vrijthof'); lfFilm('vrijthof2'); } /* alvast klaarzetten: komt hierna */
    const q = t - LF_P0[R.k]; if (q < -2.5) { lfFilm(R.k); return; }
    const g = eInOut(seg(q, -0.2, 0.28)) * (1 - eInOut(seg(q, LF_PV - 0.3, LF_PV + 0.18))), a = seg(q, -0.2, 0.02) * (1 - seg(q, LF_PV - 0.02, LF_PV + 0.18)), v = lfBeeld(R.k, q, w); if (!(a > 0) || !v) return;
    const cx = lerp(r[0], w / 2, g), cy = lerp(r[1], h / 2, g), W = lerp(r[2], w, g) + 1, H = lerp(r[3], h, g) + 1, iw = v.videoWidth || v.width, ih = v.videoHeight || v.height, f = Math.max(W / iw, H / ih);
    x.save(); x.globalAlpha *= a; x.beginPath(); x.rect(cx - W / 2, cy - H / 2, W, H); x.clip(); x.imageSmoothingQuality = 'low'; x.drawImage(v, cx - iw * f / 2, cy - ih * f / 2, iw * f, ih * f); x.restore();
  }
  function polaroid(x, im, cx, cy, pw, rot, cap, cr, s, bm = 0, vh = 0.8, wt = null, hoog = 0.12, lf = null) {
    const ip = pw * 0.065, iw = pw - ip * 2, ih = iw * vh, ph = ip + ih + pw * (0.24 - (lf ? 0.1 * lf.k : 0));
    x.save(); x.translate(cx, cy); x.rotate(rot);
    x.shadowColor = 'rgba(0,0,0,.38)'; x.shadowBlur = 22 * s; x.shadowOffsetY = 10 * s; x.fillStyle = '#fbfaf5'; x.fillRect(-pw / 2, -ph / 2, pw, ph); x.shadowColor = 'transparent';
    const ix = -pw / 2 + ip, iy = -ph / 2 + ip;
    x.save(); x.beginPath(); x.rect(ix, iy, iw, ih); x.clip(); if (lf && lf.z > 1) { const zx = ix + iw * lf.fx, zy = iy + ih * lf.fy; x.translate(zx, zy); x.scale(lf.z, lf.z); x.translate(-zx, -zy); }
    if (im && (im.naturalWidth || im.width)) { const nw = im.naturalWidth || im.width, nh = im.naturalHeight || im.height, r = Math.max(iw / nw, ih / nh), dw = nw * r, dh = nh * r; const ox = ix + (iw - dw) / 2, oy = iy + (ih - dh) * (nh > nw * 1.05 ? hoog : 0.4); x.drawImage(im, ox, oy, dw, dh); /* staande foto (toren): bovenkant houden */
      if (lf) { x.save(); x.translate(ox, oy); x.scale(dw / lf.R.L.w, dh / lf.R.L.h); lfKijk(x, lf.R, lf.t, lf.z); x.restore(); } else if (wt) x.drawImage(wt, ox, oy, dw, dh); else if (bm > 0) kfBoom(x, im, ix, iy, iw, ih, ox, oy, r, bm); }
    else { const g = x.createLinearGradient(0, iy, 0, iy + ih); g.addColorStop(0, '#9fb4cc'); g.addColorStop(1, '#d9cfb8'); x.fillStyle = g; x.fillRect(ix, iy, iw, ih); }
    { const g = x.createLinearGradient(ix, iy, ix + iw, iy + ih); g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(0.45, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(ix, iy, iw, ih); }
    x.restore(); x.strokeStyle = 'rgba(0,0,0,.12)'; x.lineWidth = 1.5 * s; x.strokeRect(ix, iy, iw, ih);
    const by = iy + ih, bh = ph / 2 - by;
    if (cap) { x.fillStyle = '#2a2838'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `italic 600 ${pw * (0.105 - (lf ? 0.045 * lf.k : 0))}px Georgia, serif`; x.fillText(cap, 0, by + bh * 0.5, iw); }
    x.restore();
    return ph;
  }
  /* de foto die naar voren komt: polaroid met levende foto, en daaroverheen het filmpje */
  const kfAcht = new Map(); let kfAlleenAchter = false;
  function kfGroot(x, w, h, R, t2, k, im, tx, ty, rot, q, pw, s) {
    const G = R.L, v0 = G.h / G.w, vh = lerp(0.8, v0, k), PW = lerp(pw, Math.min(h * 0.94 / (0.205 + 0.87 * v0), w * 0.84), k);
    if (!lfDekt(R, t2, w)) polaroid(x, im, lerp(tx, w / 2, k), lerp(ty, h / 2, k) - Math.sin(k * Math.PI) * h * 0.03, PW, rot * (1 - k) - 0.008 * k, q.cap, q.cr, s * (1 + k), 0, vh, null, q.duif && t2 > LF_T / 2 ? 0.78 : 0.12, { R, k, t: clamp(t2, 0, 60), z: 1 + (G.z - 1) * eInOut(seg(t2, 0, 3.2)) * k, fx: G.fx, fy: G.fy });
    lfVol(x, w, h, R, t2, [w / 2, h / 2 - PW * 0.055, PW * 0.87, PW * 0.87 * v0]);
  }
  function kaartFotos(x, w, h, t, st, li, u) {
    const L = kfList(st, li), n = L.length; if (!n) return;
    const s = h / 1080, sec = t / 1000, ZA = window.ZaalAnim, pw = h * 0.34, ph = pw * (0.065 + 0.87 * 0.8 + 0.24), z = h / 1080 * 1.05;
    const ROT = [-0.07, 0.05, -0.035, 0.08];
    let bird = null, nb = 0; const groot = [];
    L.forEach((q, j) => {
      if (q.boom) { q.bt = u - (KF_T0 + (n - 1) * KF_DT + 1.5 + nb++ * (KF_GR + WT_T + KF_KL)); }
      if (q.leef) q.bt = u - (KF_T0 + (n - 1) * KF_DT + 1.5 + L.filter((o) => o.boom).length * (KF_GR + WT_T + KF_KL));
      const p = u - (KF_T0 + j * KF_DT); if (p < 0) return;
      const im = ZA && ZA.kfImg ? ZA.kfImg(li, q.i, q.img) : null;
      const tx = w * (0.5 + (j - (n - 1) / 2) * 0.23), ty = h * 0.735, rot = ROT[j % 4], fromR = j % 2 === 0, dir = fromR ? -1 : 1;
      const hx = tx + (fromR ? 1 : -1) * w * 0.02, hy = ty - h * 0.4;
      const grip = (bx, by) => [bx, by + 58 * z + ph * 0.55 / 2];
      if (p < 0.65) {
        const k = eOut(p / 0.65), bx = lerp(fromR ? w * 1.15 : -w * 0.15, hx, k), by = lerp(h * 0.08, hy, k) + Math.sin(k * Math.PI) * -h * 0.06 + Math.sin(sec * 9) * 4 * s;
        const [px, py] = grip(bx, by); polaroid(x, im, px, py, pw * 0.55, Math.sin(sec * 4 + j) * 0.06, q.cap, q.cr, s);
        bird = { x: bx, y: by, dir, f: Math.sin(sec * 22), feet: true };
      } else {
        const k = seg(p, 0.65, 1.15), [px0, py0] = grip(hx, hy);
        if (k < 1) { const ke = eOut(k); polaroid(x, im, lerp(px0, tx, ke), lerp(py0, ty, k * k), pw * lerp(0.55, 1, ke), lerp(0, rot, ke) + Math.sin(k * Math.PI * 2.5) * 0.18 * (1 - k), q.cap, q.cr, s); }
        else if ((q.boom || (q.leef && im && kfMaak(q, im))) && q.bt > 0) groot.push({ q, im, tx, ty, rot });
        else { const b = seg(p, 1.15, 1.45), sq = Math.sin(b * Math.PI) * 0.035; polaroid(x, im, tx, ty, pw * (1 + sq), rot, q.cap, q.cr, s); }
        const k2 = seg(p, 0.65, 1.45);
        if (k2 < 1) { const ke = k2 * k2; bird = { x: lerp(hx, fromR ? -w * 0.2 : w * 1.2, ke), y: lerp(hy, -h * 0.25, ke) - Math.sin(k2 * Math.PI) * h * 0.05, dir, f: Math.sin(sec * 26), feet: false }; }
      }
    });
    /* het gebouw dat instort: de polaroid komt naar voren en wordt groot, met de hele foto in beeld */
    groot.forEach(({ q, im, tx, ty, rot }) => {
      if (q.leef) { const R = kfMaak(q, im), t2 = q.bt - KF_GR, k = eInOut(seg(q.bt, 0, KF_GR)) * (1 - eInOut(seg(t2, LF_T, LF_T + KF_KL)));
        x.fillStyle = `rgba(6,8,16,${0.62 * k})`; x.fillRect(0, 0, w, h); if (kfAlleenAchter) return;
        const B = t2 > LF_T && t2 < LF_T + 0.5 ? kfAcht.get([w, h, li, Math.round(sec * 4 - (u + KAART_IN) * 4)].join()) : null; if (B) { x.save(); x.globalAlpha *= 1 - (t2 - LF_T) / 0.5; x.drawImage(B, 0, 0, w, h); x.restore(); }
        kfGroot(x, w, h, R, t2, k, im, tx, ty, rot, q, pw, s); return; }
      const t2 = q.bt - KF_GR, k = eInOut(seg(q.bt, 0, KF_GR)) * (1 - eInOut(seg(t2, WT_T, WT_T + KF_KL))), R = im ? wtMake(im) : null, vh = lerp(0.8, R ? WT_H / WT_W : 0.8, k), PW = lerp(pw, h * (R ? 0.72 : 0.94), k);
      x.fillStyle = `rgba(6,8,16,${0.62 * k})`; x.fillRect(0, 0, w, h);
      polaroid(x, im, lerp(tx, w / 2, k), lerp(ty, h / 2, k) - Math.sin(k * Math.PI) * h * 0.03, PW, rot * (1 - k) - 0.012 * k, q.cap, q.cr, s * (1 + k), R ? 0 : clamp(t2 / 3.4, 0, 1), vh, R ? wtDraw(R, clamp(t2, 0, 9)) : null, R && t2 > WT_T / 2 ? 0.78 : 0.12); });
    if (bird) duif(x, bird.x, bird.y, z, { f: bird.f, feet: bird.feet, dir: bird.dir, look: 0.3 });
  }
  SC.kaart = (x, w, h, t, st, u0) => {
    const li = clamp(st.loc | 0, 0, LOCS.length - 1), th = THEME[li], s = h / 1080, sec = t / 1000;
    /* vult het filmpje het hele scherm, dan niets tekenen wat er toch achter verstopt zit (scheelt heel veel rekenwerk) */
    { const L = kfList(st, li), q = L.find((o) => o.leef), ZA = window.ZaalAnim, im = q && ZA && ZA.kfImg ? ZA.kfImg(li, q.i, q.img) : null, R = im ? kfMaak(q, im) : null;
      if (R) { const t2 = Math.max(0, u0 - KAART_IN) - (KF_T0 + (L.length - 1) * KF_DT + 1.5 + L.filter((o) => o.boom).length * (KF_GR + WT_T + KF_KL)) - KF_GR; if (lfDekt(R, t2, w)) { lfVol(x, w, h, R, t2, [w / 2, h / 2, w, h]); return; }
        /* staat de foto groot in beeld, dan de donkere achtergrond maar een keer tekenen en daarna hergebruiken */
        if (t2 >= 0.02 && !kfAlleenAchter) { const key = [w, h, li, Math.round(sec * 4 - u0 * 4)].join(); let B = kfAcht.get(key);
          if (!B && t2 < LF_T) { const c = lfC(Math.round(w), Math.round(h)), bx = c.getContext('2d'); txHook(bx); kfAlleenAchter = true; try { SC.kaart(bx, w, h, t, st, u0); } finally { kfAlleenAchter = false; } if (kfAcht.size > 2) kfAcht.delete(kfAcht.keys().next().value); kfAcht.set(key, B = c); }
          if (B && t2 < LF_T) { x.drawImage(B, 0, 0, w, h); kfGroot(x, w, h, R, t2, 1, im, w / 2, h / 2, 0, q, 0, s); return; } } } }
    /* podium: donker met lichtbundels in de kleur van de plaats */
    x.fillStyle = '#0b0f1c'; x.fillRect(0, 0, w, h);
    { const g = x.createRadialGradient(w / 2, h * 0.55, 0, w / 2, h * 0.55, w * 0.7); g.addColorStop(0, th.c); g.addColorStop(1, 'rgba(11,15,28,0)'); x.save(); x.globalAlpha = 0.55; x.fillStyle = g; x.fillRect(0, 0, w, h); x.restore(); }
    for (let i = 0; i < 6; i++) { const bx = w * (0.08 + i * 0.168), an = Math.sin(sec * 0.9 + i * 1.3) * 0.35, len = h * 1.3;
      x.save(); x.translate(bx, -20 * s); x.rotate(an); const g = x.createLinearGradient(0, 0, 0, len); g.addColorStop(0, i % 2 ? 'rgba(255,255,255,.28)' : th.a); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.globalAlpha = 0.35; x.fillStyle = g; x.beginPath(); x.moveTo(-14 * s, 0); x.lineTo(14 * s, 0); x.lineTo(140 * s, len); x.lineTo(-140 * s, len); x.closePath(); x.fill(); x.restore(); }
    bokeh(x, w, h, sec, 'rgba(255,255,255,.5)', 16, s, 7);
    /* de kaart: de duif brengt hem binnen en zet hem neer; daarna vliegt hij op de camera af en zijn vleugel veegt naar de grote kaart */
    const u = Math.max(0, u0 - KAART_IN), WIPE = 2.88;
    const fly = eOut(seg(u, 0, 1.1)), zoom = u >= WIPE ? 1 : 0, cw = w * 0.6, ch = h * 0.6;
    const sc = lerp(lerp(0.35, 1, fly), w / cw, zoom), rot = lerp(lerp(-0.6, -0.045, fly) + Math.sin(sec * 1.3) * 0.012, 0, zoom);
    const cx = lerp(lerp(-w * 0.25, w / 2, fly), w / 2, zoom), cy = lerp(h / 2 + (1 - fly) * h * 0.25 + fly * h * 0.06 + Math.sin(sec * 1.1) * 6 * s, h / 2, zoom);
    x.save(); x.translate(cx, cy); x.rotate(rot); x.scale(sc, sc); x.translate(-cw / 2, -ch / 2);
    const bd = cw * 0.028 * (1 - zoom);
    if (zoom < 1) { x.save(); x.shadowColor = `rgba(0,0,0,${0.5 * (1 - zoom)})`; x.shadowBlur = 50 * s; x.shadowOffsetY = 20 * s; x.fillStyle = CR; x.fillRect(-bd, -bd, cw + bd * 2, ch + bd * 2); x.restore(); }
    x.beginPath(); x.rect(0, 0, cw, ch); x.clip();
    kaartInhoud(x, cw, ch, t, u, li, zoom);
    x.restore();
    /* de postduif: brengt de kaart, zit even trots op de rand, en vliegt dan recht op de camera af */
    if (u0 >= KAART_IN && u < 3.15) {
      const hold = (lx) => { const ly = -ch / 2 * sc, c = Math.cos(rot), sn = Math.sin(rot); return [cx + lx * sc * c - ly * sn, cy + lx * sc * sn + ly * c]; };
      const z = h / 1080 * 1.25 * lerp(0.6, 1, fly), fl = Math.sin(sec * 22), L1 = -cw * 0.12;
      const perch = (lx) => { const [px, py] = hold(lx); return [px, py - 68 * z]; };
      if (u < 1.15) { const [hx, hy] = hold(0); duif(x, hx - 30 * z, hy - 70 * z, z, { f: fl, feet: true, op: 1, look: 0.8, lookY: 0.4 }); }
      else if (u < 1.6) { const k = eInOut(seg(u, 1.15, 1.6)), [ax, ay] = hold(0), [bx, by] = perch(L1); duif(x, lerp(ax - 30 * z, bx, k), lerp(ay - 70 * z, by, k) - Math.sin(k * Math.PI) * 50 * s, z, { f: Math.sin(sec * 26) * (1 - k), look: 0.6 }); }
      else if (u < 2.55) { const [px, py] = perch(L1), k = seg(u, 1.6, 2.55); duif(x, px, py, z, { feet: true, look: k < 0.45 ? 0.9 : 0, lookY: k < 0.45 ? 0.6 : 0, pk: k > 0.75 ? -0.25 * Math.sin(seg(k, 0.75, 1) * Math.PI) : 0, sq: k > 0.85 ? seg(k, 0.85, 1) * 0.8 : 0 }); }
      else {
        /* op de camera af: groeit tot zijn vleugel het hele beeld bedekt, dan schiet hij er links uit */
        const q = seg(u, 2.55, 3.15), k1 = eIn(clamp(q / 0.55, 0, 1)), k2 = seg(q, 0.55, 1), [px, py] = perch(L1);
        const zz = z * Math.pow(26, k1) * (1 + eIn(k2) * 0.6), X = lerp(px, w * 0.62, k1) - eOut(k2) * w * 2.4, Y = lerp(py, h * 0.42, k1) - eOut(k2) * h * 0.3;
        x.save(); x.globalAlpha *= 0.35 * Math.sin(q * Math.PI); x.strokeStyle = '#fff'; x.lineWidth = 3 * s; x.lineCap = 'round';
        for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2 + 0.3, r1 = h * (0.25 + rnd(i) * 0.2), r2 = r1 + h * (0.25 + k1 * 0.5); x.beginPath(); x.moveTo(w / 2 + Math.cos(a) * r1, h / 2 + Math.sin(a) * r1); x.lineTo(w / 2 + Math.cos(a) * r2, h / 2 + Math.sin(a) * r2); x.stroke(); } x.restore();
        duif(x, X, Y, zz, { f: Math.sin(sec * 18) * 0.4 - 0.6, feet: false, look: -0.2, lookY: 0.1 });
      }
    }
    if (zoom) kaartFotos(x, w, h, t, st, li, u);
    kaartMaan(x, w, h, t, u0);
  };
  SC.ident = (x, w, h, t, st, u) => {
    x.fillStyle = '#1d2333'; x.fillRect(0, 0, w, h);
    if (!st.t0) return;
    const v = identVideo(st.t0), E = (t - st.t0) / 1000;
    { const vm = !!(window.RegieSfx && window.RegieSfx.isMuted && window.RegieSfx.isMuted('ident')); if (v.volume !== (vm ? 0 : 1)) v.volume = vm ? 0 : 1; }
    const cf = seg(E, 13.5, 13.62);
    if (cf < 1 && v.readyState >= 2 && v.videoWidth) {
      const sc = Math.max(w / v.videoWidth, h / v.videoHeight), dw = v.videoWidth * sc, dh = v.videoHeight * sc;
      x.drawImage(v, (w - dw) / 2, (h - dh) / 2, dw, dh);
    }
    if (cf > 0) { x.save(); x.globalAlpha = cf; identEnd(x, w, h, E); x.restore(); }
  };
  SC.draailogo = (x, w, h, t, st, u) => {
    const s = h / 1080, sec = t / 1000, P = 3, TURN = 1.1;
    { const ka = eOut(seg(u, 0, 0.8)); x.save(); x.globalAlpha *= ka * 0.8; rays(x, w / 2, h / 2, Math.hypot(w, h), t * 0.3, 22, 'rgba(232,121,30,.08)', 1); x.restore(); }
    bokeh(x, w, h, sec * 0.5, 'rgba(242,182,50,.16)', 14, s, 3);
    const ph = Math.max(0, u - 0.6), n = Math.floor(ph / P), f = ph - n * P, k = f < TURN ? eOut(f / TURN) : 1;
    /* elke keer een halve slag: beide kanten tonen het logo gewoon leesbaar */
    const ang = (n + k) * Math.PI, c = Math.cos(ang), sx = Math.max(0.02, Math.abs(c)), dir = Math.sin(ang);
    const LL = h * 0.8, W2 = LL / 0.62, H2 = LL / 0.97, ka = eBack(seg(u, 0, 0.7)), bob = Math.sin(sec * 1.3) * 6 * s;
    { const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, LL * 0.62); g.addColorStop(0, 'rgba(255,250,235,.85)'); g.addColorStop(1, 'rgba(255,250,235,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
    /* schaduw op de grond die meedraait */
    x.save(); x.globalAlpha *= 0.12 * ka; x.fillStyle = '#5a3a1a'; x.beginPath(); x.ellipse(w / 2, h * 0.93, LL * 0.42 * (0.35 + 0.65 * sx), LL * 0.035, 0, 0, 7); x.fill(); x.restore();
    x.save(); x.translate(w / 2, h / 2 + bob); x.transform(sx * ka, dir * 0.06 * ka, 0, ka, 0, 0); x.translate(-W2 / 2, -H2 / 2); SC.logo(x, W2, H2, t); x.restore();
    /* glans die over het logo schuift tijdens het draaien */
    if (f < TURN && ph > 0) { const a = Math.sin((f / TURN) * Math.PI); x.save(); x.globalAlpha *= 0.25 * a * (1 - sx * 0.5); x.globalCompositeOperation = 'lighter'; const gx = w / 2 + dir * LL * 0.3; const g = x.createRadialGradient(gx, h / 2, 0, gx, h / 2, LL * 0.35 * sx + 10); g.addColorStop(0, 'rgba(255,240,200,1)'); g.addColorStop(1, 'rgba(255,240,200,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.restore();
      for (let i = 0; i < 6; i++) sparkle(x, w / 2 + (rnd(n * 9 + i) - 0.5) * LL * 1.1, h / 2 + (rnd(n * 7 + i) - 0.5) * LL * 0.9, (12 + rnd(i + n) * 14) * s, GOLD, a); }
  };
  /* ===== wachtscherm bij binnenkomst: rustig, loopt eindeloos door ===== */
  SC.welkom = (x, w, h, t, st, u) => {
    const s = h / 1080, sec = t / 1000, [hh, mm] = String(st.tgt || '14:11').split(/[:.]/).map((n) => +n || 0);
    { const ka = eOut(seg(u, 0, 1.2)); x.save(); x.globalAlpha *= ka * 0.7; rays(x, w / 2, h * 0.3, Math.hypot(w, h), t * 0.35, 20, 'rgba(232,121,30,.07)', 1); x.restore(); }
    bokeh(x, w, h, sec * 0.5, 'rgba(242,182,50,.16)', 14, s, 7);
    skyline(x, w, h, t, 4, seg(u, 0.2, 1.6));
    /* logo groot in het midden, zacht wiegend */
    { const LL = h * 0.43, W2 = LL / 0.62, H2 = LL / 0.97, ka = eBack(seg(u, 0.1, 1)); if (ka > 0) { x.save(); x.translate(w / 2, h * 0.255 + Math.sin(sec * 1.1) * 8 * s); x.rotate(Math.sin(sec * 0.7) * 0.025); x.scale(ka, ka); x.translate(-W2 / 2, -H2 / 2); SC.logo(x, W2, H2, t); x.restore(); } }
    const a1 = eOut(seg(u, 0.6, 1.2));
    x.save(); x.globalAlpha *= a1; x.font = `700 ${44 * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${12 * s}px`; x.fillStyle = G; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('WELKOM BIJ DE', w / 2, h * 0.535); x.restore();
    if (a1 > 0) slab(x, 'JEUGZITTING BAEK', w / 2, h * 0.635, h * 0.115, R, { s: lerp(1.25, 1, eBack(seg(u, 0.7, 1.3))) * (1 + 0.012 * Math.sin(sec * 1.6)), max: w * 0.8 });
    /* aanvangstijd */
    const tl = String(st.wtime || '').trim() || `We beginne om ${hh}.${String(mm).padStart(2, '0')} oer`;
    x.save(); x.globalAlpha *= eOut(seg(u, 1.1, 1.6)); x.font = font(54 * s); x.fillStyle = O; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineJoin = 'round'; x.lineWidth = 14 * s; x.strokeStyle = 'rgba(251,243,230,.92)'; x.strokeText(tl, w / 2, h * 0.745, w * 0.8); x.fillText(tl, w / 2, h * 0.745, w * 0.8); x.restore();
    /* wisselende berichtjes in een label */
    const ms = String(st.wmsg || '').split('|').map((m) => m.trim()).filter(Boolean);
    if (ms.length && u > 1.8) {
      const per = 6, q = (sec / per), i = Math.floor(q) % ms.length, f = q - Math.floor(q), ka = Math.min(eOut(seg(f, 0, 0.08)), 1 - seg(f, 0.92, 1)) * eOut(seg(u, 1.8, 2.3));
      x.save(); x.globalAlpha *= ka; x.font = `600 ${36 * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = '0px';
      const tw = Math.min(x.measureText(ms[i]).width, w * 0.7), bw = tw + 70 * s, bh = 66 * s, by = h * 0.865 + (1 - ka) * 14 * s;
      x.fillStyle = G; rrect(x, w / 2 - bw / 2, by - bh / 2, bw, bh, bh / 2); x.fill();
      x.fillStyle = '#fbf3e6'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ms[i], w / 2, by + 2 * s, w * 0.7); x.restore();
    }
    /* klokje rechtsonder */
    { const d = new Date(t), ct = `${d.getHours()}.${String(d.getMinutes()).padStart(2, '0')}`; x.save(); x.globalAlpha *= 0.75 * eOut(seg(u, 1.5, 2)); x.font = `700 ${34 * s}px "IBM Plex Sans Condensed", sans-serif`; x.fillStyle = G; x.textAlign = 'right'; x.textBaseline = 'bottom'; x.fillText(ct, w - 40 * s, h - 30 * s); x.restore(); }
    /* af en toe een twinkeling bij het logo */
    for (let i = 0; i < 6; i++) { const ph = (sec * 0.6 + i * 0.37) % 1, a = Math.sin(ph * Math.PI); sparkle(x, w / 2 + (rnd(i + 11) - 0.5) * h * 0.55, h * 0.06 + rnd(i + 23) * h * 0.4, (10 + rnd(i) * 12) * s, GOLD, a * 0.8 * eOut(seg(u, 1, 1.5))); }
  };
  const slVuur = (x, w, h, t, st, u) => {
    const s = h / 1080, sec = u;
    const g0 = x.createLinearGradient(0, 0, 0, h); g0.addColorStop(0, '#050a1f'); g0.addColorStop(0.6, '#1c1a45'); g0.addColorStop(1, '#3a1d4a'); x.fillStyle = g0; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 110; i++) { x.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(sec * (0.8 + rnd(i) * 2) + i)); x.fillStyle = '#fff'; x.beginPath(); x.arc(rnd(i + 1) * w, rnd(i + 2) * h * 0.65, (0.8 + rnd(i + 3) * 1.8) * s, 0, 7); x.fill(); } x.globalAlpha = 1;
    beams(x, w, h, sec, ['#9fd0ff', '#ffe6a0', '#d8a0ff', '#ff9a9a'], 0.13);
    /* vuurwerk: begint met een salvo, daarna doorlopend */
    { const fa = clamp(u * 1.5, 0, 1); x.save(); x.globalAlpha = fa; for (let i = 0; i < 10; i++) firework(x, w, h, sec + 2 + i * 0.37, s * 1.35, i, ['#ff4f6d', '#ffd23f', '#5fe08a', '#5fb4ff', '#ff7ae0', '#ffffff', GOLD]); x.restore(); fireworks(x, w, h, t, fa); }
    /* skyline van Baek komt omhoog */
    const rise = h * 0.02 + (1 - eOut(seg(u, 0, 1.4))) * h * 0.45;
    { const q = ((sec + 4) * 0.08) % 1.4, ph = Math.sin(sec * 3.2) > 0; if (q < 1.25) plane(x, lerp(-0.12, 1.12, q) * w, h * (0.7 - q * 0.12) + rise * 0.3, s * 1.5, sec, ph); }
    sil2(x, w, h, 4, '#0a0d22', 1, rise);
    { const SX = (v) => (w - 1920 * s) / 2 + v * s, SY = (v) => v * s + rise, ph = Math.sin(sec * 3.2) > 0;
      blink(x, SX(1476.5), SY(688), 8 * s, '#ff2a1a', ph ? 1 : 0.15); for (const tx of [1409, 1501]) blink(x, SX(tx), SY(727), 7 * s, '#ffffff', ph ? 0 : 1);
    }
    /* tekst */
    const cap = eOut(seg(u, 0.5, 1)); if (cap > 0) { x.save(); x.globalAlpha = cap; x.font = `700 ${40 * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${12 * s}px`; x.fillStyle = '#ffe6a0'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('JEUGZITTING BAEK', w / 2, h * 0.12); x.restore(); }
    const km = eBack(seg(u, 0.7, 1.3)); if (km > 0) slab(x, 'MERCI!', w / 2, h * 0.27, h * 0.19, R, { s: lerp(2, 1, km) * (1 + 0.015 * Math.sin(sec * 3)), r: -0.03, max: w * 0.8 });
    const kt = eOut(seg(u, 1.5, 2.1)); if (kt > 0) { x.save(); x.globalAlpha = kt; x.font = font(64 * s); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 12 * s; x.strokeStyle = 'rgba(5,10,31,.8)'; x.strokeText('en tot volgend jaor', w / 2, h * 0.42 + (1 - kt) * 30 * s); x.fillStyle = '#fff6e0'; x.fillText('en tot volgend jaor', w / 2, h * 0.42 + (1 - kt) * 30 * s); x.restore(); }
    const ka = eBack(seg(u, 2.3, 2.9)); if (ka > 0) slab(x, 'ALLEWIEL!', w / 2, h * 0.55, h * 0.13, O, { s: lerp(2.2, 1, ka) * (1 + 0.035 * Math.abs(Math.sin(sec * 3.2))), r: 0.02, max: w * 0.7 });
    burst(x, w, h, t, st.t0 + 2300, 100, 0, h, -1.0, 61); burst(x, w, h, t, st.t0 + 2300, 100, w, h, -Math.PI + 1.0, 62);
    if (u > 3) rain(x, w, h, t, 35);
    vignette(x, w, h, 0.4);
    const ir = seg(u, 0, 0.7); if (ir < 1) { x.save(); x.fillStyle = '#000'; x.beginPath(); x.rect(0, 0, w, h); const irr = Math.max(1, eOut(ir) * w * 0.8); x.moveTo(w / 2 + irr, h * 0.45); x.arc(w / 2, h * 0.45, irr, 0, Math.PI * 2, true); x.fill('evenodd'); x.restore(); }
  };
  /* ---------- slotbeeld: wisselt vanzelf af. Vuurwerk → de wagens gaon nao hoes → de fotolijn → Baek geit nao bed → weer vuurwerk ---------- */
  const SLOT_T = [18, 18, 16, 15], SLOT_C = SLOT_T.reduce((a, b) => a + b, 0);
  const slLucht = (x, w, h, cols, ster, sec) => {
    const s = h / 1080, g = x.createLinearGradient(0, 0, 0, h); cols.forEach((c, i) => g.addColorStop(i / (cols.length - 1), c)); x.fillStyle = g; x.fillRect(0, 0, w, h);
    if (ster) { x.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { x.globalAlpha = 0.25 + 0.6 * Math.abs(Math.sin(sec * (0.5 + rnd(i)) + i)); x.beginPath(); x.arc(rnd(i + 1) * w, rnd(i + 2) * h * 0.6, (0.8 + rnd(i + 3) * 1.6) * s, 0, 7); x.fill(); } x.globalAlpha = 1; }
  };
  const slRegel = (x, tx, cx, y, z, k) => { if (k <= 0) return; x.save(); x.globalAlpha *= k; x.font = font(z); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = z * 0.18; x.strokeStyle = 'rgba(5,10,31,.75)'; const f = Math.min(1, 1700 * z / 54 / Math.max(1, x.measureText(tx).width)); x.translate(cx, y + (1 - k) * z * 0.5); x.scale(f, f); x.strokeText(tx, 0, 0); x.fillStyle = '#fff6e0'; x.fillText(tx, 0, 0); x.restore(); };
  /* de praalwagens rijden door de nacht naar huis, de postduif loopt achteraan met het laatste bord */
  function slWagens(x, w, h, t, u) {
    const s = h / 1080, sec = u; slLucht(x, w, h, ['#071033', '#26295f', '#5a3a6e'], 1, sec);
    x.fillStyle = '#fff3c4'; x.save(); x.shadowColor = '#fff3c4'; x.shadowBlur = 60 * s; x.beginPath(); x.arc(w * 0.87, h * 0.3, 52 * s, 0, 7); x.fill(); x.restore();
    sil2(x, w, h, 4, '#10122c', 1, -95 * s);
    x.fillStyle = '#17142b'; x.fillRect(0, h * 0.875, w, h * 0.125); x.fillStyle = '#322d55'; x.fillRect(0, h * 0.875, w, 7 * s);
    const V = 282 * s, X0 = -330 * s, by = h * 0.945, dk = by - 78 * s;
    LS_WAGEN.forEach((f, i) => { const px = X0 + V * u - i * 640 * s; if (px < -420 * s || px > w + 420 * s) return;
      const H = 250 * s; x.fillStyle = '#07070f'; for (const a of [-170, -100, 100, 170]) { x.beginPath(); x.arc(px + a * s, by - 25 * s, 25 * s, 0, 7); x.fill(); x.save(); x.translate(px + a * s, by - 25 * s); x.rotate(u * V / (25 * s)); x.strokeStyle = '#4b4670'; x.lineWidth = 3 * s; x.beginPath(); x.arc(0, 0, 12 * s, 0, 7); x.moveTo(-12 * s, 0); x.lineTo(12 * s, 0); x.moveTo(0, -12 * s); x.lineTo(0, 12 * s); x.stroke(); x.restore(); }
      x.fillStyle = ['#7c1f4f', '#1f6b52', '#8a4a12', '#2b3f86'][i % 4]; x.beginPath(); x.moveTo(px - H, dk); x.lineTo(px + H, dk); x.lineTo(px + H, by - 34 * s); for (let k = 9; k >= 0; k--) { const a = px - H + k * H * 0.2; x.quadraticCurveTo(a + H * 0.1, by - 18 * s, a, by - 34 * s); } x.closePath(); x.fill();
      for (let k = 0; k <= 12; k++) glow(x, px - H + k * H / 6, dk + 5 * s, 13 * s, (k + Math.floor(sec * 4)) % 2 ? '#ffd98a' : '#ff9a6a', 0.95);
      x.save(); x.translate(px, dk + Math.sin(sec * 5 + i) * 2 * s); x.scale(0.8 * s, 0.8 * s); f(x, sec, false); x.restore(); });
    /* de postduif, hij trippelt zo hard hij kan */
    { const q = X0 + V * u - 4 * 640 * s + 120 * s; if (q > -420 * s) { const y = by - 62 * s - Math.abs(Math.sin(sec * 11)) * 9 * s;
      x.save(); x.translate(q - 60 * s, y - 10 * s); x.rotate(Math.sin(sec * 11) * 0.03); x.fillStyle = '#7a4a22'; x.fillRect(-7 * s, -120 * s, 14 * s, 130 * s); x.fillStyle = '#fbf2dc'; rrect(x, -250 * s, -235 * s, 500 * s, 122 * s, 14 * s); x.fill(); x.lineWidth = 7 * s; x.strokeStyle = R; x.stroke(); x.font = font(56 * s); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = R; const tx = 'HAW PIN!', f = Math.min(1, 440 * s / Math.max(1, x.measureText(tx).width)); x.translate(0, -172 * s); x.scale(f, f); x.fillText(tx, 0, 0); x.restore();
      duif(x, q, y, 1.0 * s, { dir: 1, step: sec * 22, f: 0.1, look: 0.7 }); } }
    crowd(x, w, h, t, '#05050d', 1, { arms: true, n: 32, rise: 88 * s, hopH: 7 });
    bunting(x, w, h, t, 1);
    const k1 = eBack(seg(u, 0.6, 1.2)); if (k1 > 0) slab(x, 'WEL THOES!', w / 2, h * 0.27, h * 0.13, R, { r: -0.02, s: lerp(1.8, 1, k1) * (1 + 0.012 * Math.sin(sec * 3)), max: w * 0.8 });
    slRegel(x, 'de wagens gaon nao hoes', w / 2, h * 0.39, 50 * s, eOut(seg(u, 1.2, 1.8))); vignette(x, w, h, 0.3);
  }
  /* de postduif vliegt langs de lijn en hangt de foto's op */
  const SL_FOTO = [['kaart', 'VENLO'], ['vrijthof', 'MESTREECH'], ['sjmiete', 'ZITTERD'], ['mooswief', '’T MOOSWIEF'], ['merci', 'MERCI']], slIm = {};
  const slFoto = (k) => { if (!slIm[k]) { slIm[k] = new Image(); slIm[k].src = `thumbs/${k}.jpg`; } const im = slIm[k]; return im.complete && im.naturalWidth ? im : null; };
  function slLijn(x, w, h, t, u) {
    const s = h / 1080, sec = u; slLucht(x, w, h, ['#fbe7bd', '#f7cf8f', '#ef9f6a']); x.save(); x.globalAlpha = 0.5; rays(x, w / 2, h * 1.02, w * 0.7, t, 12, '#fff1c9', 0.35); x.restore(); sil2(x, w, h, 4, '#8a3d2b', 0.85, 20 * s);
    const LY = (a) => h * (0.29 + 0.28 * a * (1 - a)), T0 = 1.5, T1 = 6.7, da = seg(u, T0, T1), dx = lerp(-0.1, 1.12, da);
    x.strokeStyle = '#5b3a22'; x.lineWidth = 6 * s; x.beginPath(); for (let i = 0; i <= 30; i++) x.lineTo(i / 30 * w, LY(i / 30)); x.stroke();
    SL_FOTO.forEach(([k, cap], i) => { const a = (i + 0.5) / 5, th = T0 + (a + 0.1) / 1.22 * (T1 - T0), q = u - th; if (q < 0) return;
      const g = eBack(clamp(q / 0.35, 0, 1)), zw = [-0.05, 0.035, -0.02, 0.05, -0.04][i] + Math.sin(q * 5) * Math.exp(-q * 0.9) * 0.3 + Math.sin(sec * 1.3 + i) * 0.012;
      x.save(); x.translate(w * a, LY(a)); x.rotate(zw); x.scale(g, g); x.shadowColor = 'rgba(60,20,0,.4)'; x.shadowBlur = 20 * s; x.shadowOffsetY = 9 * s; x.fillStyle = '#fffdf6'; x.fillRect(-168 * s, 14 * s, 336 * s, 285 * s); x.shadowColor = 'transparent';
      const im = slFoto(k), W = 304 * s, H = 206 * s; x.fillStyle = '#d9c39a'; x.fillRect(-W / 2, 30 * s, W, H);
      if (im) { const sc = Math.max(im.naturalWidth && W / im.naturalWidth, H / im.naturalHeight), sw = W / sc, sh = H / sc; x.imageSmoothingQuality = 'high'; x.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, -W / 2, 30 * s, W, H); }
      const fl = 1 - clamp(q / 0.3, 0, 1); if (fl > 0) { x.fillStyle = `rgba(255,255,255,${fl})`; x.fillRect(-W / 2, 30 * s, W, H); }
      x.font = font(34 * s); x.fillStyle = '#3a2418'; x.textAlign = 'center'; x.textBaseline = 'middle'; const f = Math.min(1, 310 * s / Math.max(1, x.measureText(cap).width)); x.save(); x.translate(0, 268 * s); x.scale(f, f); x.fillText(cap, 0, 0); x.restore();
      x.fillStyle = '#c98f4a'; x.fillRect(-9 * s, -14 * s, 18 * s, 54 * s); x.fillStyle = '#8f5f2a'; x.fillRect(-9 * s, 8 * s, 18 * s, 5 * s); x.restore(); });
    const k1 = eBack(seg(u, 0.5, 1.1)); if (k1 > 0) slab(x, 'WAT WAAR ET SJOEN!', w / 2, h * 0.14, h * 0.115, R, { r: -0.015, s: lerp(1.6, 1, k1) * (1 + 0.01 * Math.sin(sec * 3)), max: w * 0.9 });
    /* vliegt eerst de foto's langs, komt dan terug en landt onderaan */
    if (u > T0 && u < T1) duif(x, dx * w, LY(clamp(dx, 0, 1)) - 30 * s + Math.sin(sec * 6) * 10 * s, 1.2 * s, { dir: 1, f: Math.sin(sec * 22) * 0.8, feet: false, look: 0.5 });
    else if (u >= T1 + 0.5) { const l = eOut(seg(u, T1 + 0.5, T1 + 2.2)), y0 = h * 0.777; duif(x, lerp(w * 1.12, w * 0.455, l), lerp(h * 0.45, y0, l), 1.35 * s, l < 1 ? { dir: -1, f: Math.sin(sec * 22) * 0.8, look: 0.5 } : { dir: -1, f: -0.15, look: 0.4, lookY: -0.7, op: u > T1 + 3 && u < T1 + 4.4 ? Math.abs(Math.sin(sec * 9)) : 0 }); }
  }
  /* de maan komt op, de lampjes in Baek gaan één voor één uit, de duif valt in slaap */
  const slLicht = {};
  function slRaam(w, h, k) {
    const id = `${w}x${h}:${k}`; if (slLicht[id]) return slLicht[id]; const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), s = h / 1080;
    sil2(g, w, h, 4, '#060918', 1, 20 * s); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#ffd98a'; g.beginPath(); for (let i = k; i < 220; i += 6) g.rect((w - 1920 * s) / 2 + (rnd(i + 7) * 1920 - 1) * s, (760 + rnd(i + 51) * 300 + 20 - 1) * s, 10 * s, 14 * s); g.fill();
    if (Object.keys(slLicht).length > 24) for (const q in slLicht) delete slLicht[q]; return slLicht[id] = c;
  }
  function slSlaap(x, w, h, t, u) {
    const s = h / 1080, sec = u, op = eOut(seg(u, 0.2, 2)); slLucht(x, w, h, ['#030719', '#10183f', '#27305e'], 1, sec);
    { const q = seg(u, 6.4, 7.2); if (q > 0 && q < 1) { const a = lerp(w * 0.12, w * 0.32, q), b = lerp(h * 0.1, h * 0.27, q), g = x.createLinearGradient(a, b, a - 190 * s, b - 90 * s); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.strokeStyle = g; x.lineWidth = 5 * s; x.lineCap = 'round'; x.beginPath(); x.moveTo(a, b); x.lineTo(a - 190 * s, b - 90 * s); x.stroke(); } }
    const mx = w * 0.5, my = lerp(h * 0.95, h * 0.33, op), r = 215 * s; x.save(); x.fillStyle = '#fff0b8'; x.shadowColor = '#ffe9a0'; x.shadowBlur = 100 * s; x.beginPath(); x.arc(mx, my, r, 0, 7); x.fill(); x.restore();
    x.fillStyle = '#e8d592'; for (const [a, b, c] of [[-120, -110, 30], [105, -138, 22], [128, 118, 34], [-90, 132, 24], [10, 165, 14]]) { x.beginPath(); x.arc(mx + a * s, my + b * s, c * s, 0, 7); x.fill(); }
    const kt = eOut(seg(u, 1.9, 2.6)); if (kt > 0) { x.save(); x.globalAlpha = kt; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#6a3b2a'; ['SJLAOP', 'LEKKER'].forEach((v, i) => { x.font = font(74 * s); const f = Math.min(1, 350 * s / Math.max(1, x.measureText(v).width)); x.save(); x.translate(mx, my + (i ? 44 : -38) * s); x.scale(f, f); x.fillText(v, 0, 0); x.restore(); }); x.restore(); }
    sil2(x, w, h, 4, '#060918', 1, 20 * s);
    for (let k = 0; k < 6; k++) { const a = 1 - seg(u, 3.4 + k * 1.15, 3.7 + k * 1.15); if (a > 0) { x.save(); x.globalAlpha = a; x.drawImage(slRaam(w, h, k), 0, 0); x.restore(); } }
    slRegel(x, 'Baek geit nao bed · tot volgend jaor', mx, h * 0.62, 54 * s, eOut(seg(u, 2.6, 3.3)));
    /* duif op de boog: gaapt, ogen zakken dicht, snurkt */
    const zz = 1.05 * s, bx = (w - 1920 * s) / 2 + 270 * s, dy = h * 0.843 - 68 * zz, dicht = clamp(seg(u, 5, 7.5) - (u > 5.9 && u < 6.3 ? 0.4 : 0), 0, 1), gaap = u > 4 && u < 5.2 ? Math.sin((u - 4) / 1.2 * Math.PI) : 0, adem = u > 7.5 ? Math.sin(sec * 2) : 0;
    duif(x, bx, dy, zz, { dir: 1, f: -0.15, op: gaap * 2.4, look: 0.2, lookY: 0.6, sq: adem * 0.25 });
    if (dicht > 0) { x.save(); x.translate(bx, dy); x.scale(zz, zz * (1 - adem * 0.03)); for (const [ex, er] of [[44, 13], [60, 11]]) { const lb = -48 - er - 1.5 + dicht * (er * 2 + 3); x.save(); x.beginPath(); x.arc(ex, -48, er + 1.5, 0, 7); x.clip(); x.fillStyle = '#8e98b4'; x.fillRect(ex - 20, -80, 40, lb + 80); x.restore(); if (dicht < 1) { x.strokeStyle = '#33304a'; x.lineWidth = 2.5; const hw = Math.sqrt(Math.max(0, (er + 1) ** 2 - (lb + 48) ** 2)); x.beginPath(); x.moveTo(ex - hw, lb); x.lineTo(ex + hw, lb); x.stroke(); } else { x.strokeStyle = '#33304a'; x.lineWidth = 3; x.lineCap = 'round'; x.beginPath(); x.arc(ex, -52, er * 0.75, 0.35, Math.PI - 0.35); x.stroke(); } } x.restore(); }
    if (u > 7.5) for (let i = 0; i < 3; i++) { const q = ((u - 7.5) / 2.7 + i / 3) % 1; if ((u - 7.5) / 2.7 + i / 3 < 1 && i) continue; x.save(); x.globalAlpha = Math.sin(q * Math.PI); x.font = font((26 + q * 40) * s); x.fillStyle = '#dfe6ff'; x.translate(bx + (70 - q * 90 + Math.sin(q * 7) * 14) * s, dy - (95 + q * 190) * s); x.rotate(0.2); x.fillText('Z', 0, 0); x.restore(); }
    vignette(x, w, h, 0.4);
  }
  const slIris = (x, w, h, k) => { if (k >= 1) return; const r = Math.max(1, k * w * 0.62); x.save(); x.fillStyle = '#000'; x.beginPath(); x.rect(0, 0, w, h); x.moveTo(w / 2 + r, h * 0.45); x.arc(w / 2, h * 0.45, r, 0, Math.PI * 2, true); x.fill('evenodd'); x.restore(); };
  SC.slot = (x, w, h, t, st, u) => {
    let q = u % SLOT_C, i = 0; while (q >= SLOT_T[i]) q -= SLOT_T[i++];
    if (!i) { const m = SL_FOTO.find(([k]) => !slIm[k]); if (m && q > 4) slFoto(m[0]); } /* foto's alvast ophalen, één per keer */
    x.save(); [() => slVuur(x, w, h, t, { ...st, t0: t - q * 1000 }, q), () => slWagens(x, w, h, t, q), () => slLijn(x, w, h, t, q), () => slSlaap(x, w, h, t, q)][i](); x.restore();
    if (i) slIris(x, w, h, eOut(seg(q, 0, 0.7))); slIris(x, w, h, 1 - eIn(seg(q, SLOT_T[i] - 0.6, SLOT_T[i])));
  };
  const BROKEN = {};
  /* zelf klikken: voor de 1e tik wacht het beeld op 0 punten; na tik n blijft punt n staan; na tik 11 loopt alles vanzelf door */
  function manU(taps, t, real) {
    const n = Math.min(11, taps.length), P0 = 0.6, ST = 0.42;
    if (!n) return Math.min(real, P0);
    if (n < 11) return P0 + n * ST + clamp((t - taps[n - 1]) / 1000, 0, ST - 0.01);
    return P0 + 11 * ST + Math.max(0, (t - taps[10]) / 1000);
  }
  function scene(x, w, h, t, st, name, t0) {
    /* kapotte animatie: 4 seconden het logo, daarna opnieuw proberen (een eenmalige fout blijft zo niet de hele avond hangen) */
    const fn = (!(BROKEN[name] && Date.now() - BROKEN[name].t < 4000) && SC[name]) || SC.logo;
    let u = Math.max(0, (t - t0) / 1000);
    /* 11 punten in eigen tempo: de tijd van de animatie volgt de tikken */
    if (name === 'prins' && st.pman && isPot(st) && Array.isArray(st.ptap)) { u = manU(st.ptap, t, u); t0 = t - u * 1000; }
    else if (name === 'paparazzi' && st.ppman) { u = papaU(st, t, u); t0 = t - u * 1000; }
    else if (name === 'vrijthof' && st.vrman) { const r = Math.floor(u / VR_ZOEK); u = vrU(st, t, u); t0 = t - u * 1000; st = { ...st, vrRond: r }; }
    bg(x, w, h, t);
    if (DECOR[name]) { x.save(); try { DECOR[name](x, w, h, t, u); } catch (e) { /* decor mag nooit de animatie breken */ } x.restore(); }
    /* een fout in één animatie mag nooit de zaal-tv of de regie op zwart zetten: dan het logo laten zien */
    x.save();
    try { fn(x, w, h, t, { ...st, t0 }, u); }
    catch (e) { const wasB = BROKEN[name]; BROKEN[name] = { m: String(e && e.message || e), t: Date.now() }; if (!wasB) console.warn('Zaal-tv animatie', name, 'faalt:', e); x.restore(); x.save(); try { SC.logo(x, w, h, t, st, u); } catch (e2) { /* */ } }
    x.restore();
  }
  /** teken de huidige scène (met overvloeier van de vorige) */
  function draw(x, w, h, t, st) {
    st = st || {};
    TXO = st.txo && typeof st.txo === 'object' ? st.txo : {}; txHook(x);
    if (st.scene !== 'intro' && st.prev !== 'intro') stopIntro();
    else if (st.scene !== 'intro' && (t - (st.t0 || 0)) > 800) stopIntro();
    if (st.scene !== 'ident' && !(st.prev === 'ident' && (t - (st.t0 || 0)) < 800)) stopIdent();
    const tc0 = st.t0 || 0, tr = ZTR_OF(st, st.scene), bmp = bumpOf(st), tc = tc0 + (bmp ? BD : 0), dur = tr === 'confetti' ? 900 : tr === 'flits' ? 550 : tr === 'cut' ? 1 : 750, fade = (t - tc) / dur;
    /* tekst aangepast terwijl de animatie loopt: oude tekst zacht laten overvloeien in de nieuwe (animatie loopt gewoon door) */
    const tx = st.tx && t - st.tx.t < 600 && !(st.prev && fade < 1) ? st.tx : null;
    if (bmp && t - tc0 < BUMP) {
      const k = clamp((t - tc0) / BUMP, 0, 1);
      if (k < 0.5) scene(x, w, h, t, st, st.prev, st.prevT0 || 0); else scene(x, w, h, t, st, st.scene, tc);
      bumperFx(x, w, h, t, k);
    } else if (st.prev && fade < 1 && tr === 'flits') {
      scene(x, w, h, t, st, st.scene, tc);
      x.save(); x.globalAlpha = 1 - eOut(clamp(fade, 0, 1)); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.restore();
    } else if (st.prev && fade < 1 && tr === 'confetti') {
      /* schuine veeg van links naar rechts met een rand van confetti */
      const k = eOut(clamp(fade, 0, 1)), sl = h * 0.35, ex = lerp(-sl, w + sl, k);
      scene(x, w, h, t, st, st.prev, st.prevT0 || 0);
      x.save(); x.beginPath(); x.moveTo(0, 0); x.lineTo(ex + sl / 2, 0); x.lineTo(ex - sl / 2, h); x.lineTo(0, h); x.closePath(); x.clip(); scene(x, w, h, t, st, st.scene, tc); x.restore();
      const s = h / 1080, cols = [R, O, GOLD, G, '#ffffff', '#ff6b9a'];
      for (let i = 0; i < 160; i++) { const v = rnd(i), yy = v * h, bx = ex + sl / 2 - v * sl + (rnd(i + 1) - 0.5) * 90 * s, r = (6 + rnd(i + 2) * 10) * s;
        x.save(); x.translate(bx, yy); x.rotate(rnd(i + 3) * 6 + t / 200); x.fillStyle = cols[i % cols.length]; x.fillRect(-r, -r * 0.45, r * 2, r * 0.9); x.restore(); }
    } else if (st.prev && fade < 1 && tr !== 'cut') {
      /* zachte overvloeier zoals op tv: rustig in en uit, de nieuwe animatie zoomt een klein beetje mee in */
      const k = eInOut(clamp(fade, 0, 1)), zm = 1 + 0.035 * (1 - k);
      scene(x, w, h, t, st, st.prev, st.prevT0 || 0);
      x.save(); x.globalAlpha = k; x.translate(w / 2, h / 2); x.scale(zm, zm); x.translate(-w / 2, -h / 2); scene(x, w, h, t, st, st.scene, tc); x.restore();
    } else if (tx) {
      scene(x, w, h, t, { ...st, ...tx.old }, st.scene, tc);
      x.save(); x.globalAlpha = eOut(clamp((t - tx.t) / 600, 0, 1)); scene(x, w, h, t, st, st.scene, tc); x.restore();
    } else scene(x, w, h, t, st, st.scene, tc);
    /* aftellen wacht op akkoord en de regie koos 'logo': het logo vloeit eroverheen (en weer weg bij akkoord) */
    if (st.scene === 'elfelf') { const on = +st.akl || 0, off = +st.akl0 || 0, la = on ? eInOut(clamp((t - on) / 700, 0, 1)) : off ? 1 - eInOut(clamp((t - off) / 700, 0, 1)) : 0;
      if (la > 0) { x.save(); x.globalAlpha *= la; scene(x, w, h, t, st, 'logo', on || off - 4000); x.restore(); } }
    /* oefenmodus: klein label in de hoek, zodat iedereen weet dat het een repetitie is */
    if (st.oefen) { const s = h / 1080, pw = 250 * s, ph = 62 * s, px = 28 * s, py = 26 * s, a = 0.75 + 0.25 * Math.sin(t / 400);
      x.save(); x.globalAlpha = a; x.fillStyle = '#c62828'; rrect(x, px, py, pw, ph, 12 * s); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 3 * s; x.stroke();
      x.fillStyle = '#fff'; x.font = `700 ${34 * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${6 * s}px`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('OEFENEN', px + pw / 2, py + ph / 2 + 2 * s); x.restore(); }
  }
  /* overgang per animatie: st.ztr = 'scene:type;scene:type' (type: fade, flits, confetti, cut) */
  const ZTR = [['fade', 'Overvloeien'], ['flits', 'Witte flits'], ['confetti', 'Confetti-veeg'], ['bumper', 'Bumper (logo ertussen)'], ['cut', 'Direct']];
  /* bumper: kort tussenfilmpje met het draaiende logo; de nieuwe animatie begint pas als de bumper opengaat */
  const BUMP = 1800, BD = 1250;
  const bumpOf = (st) => !!(st && st.prev && ZTR_OF(st, st.scene) === 'bumper');
  function bumperFx(x, w, h, t, k) {
    const r = k < 0.3 ? eInOut(k / 0.3) : k < 0.7 ? 1 : 1 - eInOut((k - 0.7) / 0.3); if (r <= 0) return;
    const s = h / 1080, R0 = Math.hypot(w, h) / 2 * r, cx = w / 2, cy = h / 2;
    x.save(); x.beginPath(); x.arc(cx, cy, R0, 0, 7); x.clip();
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(w, h) / 2); g.addColorStop(0, '#d9532f'); g.addColorStop(0.6, R); g.addColorStop(1, DK); x.fillStyle = g; x.fillRect(0, 0, w, h);
    rays(x, cx, cy, Math.hypot(w, h), t * 3, 20, 'rgba(242,182,50,.35)', 0.6);
    const lk = clamp((k - 0.08) / 0.42, 0, 1), sp = eBack(lk), ang = (1 - eOut(lk)) * -Math.PI * 2, L = h * 0.44, br = L * 0.62;
    if (lk > 0) { x.save(); x.translate(cx, cy - h * 0.04); x.rotate(ang); x.scale(sp, sp);
      x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 40 * s; x.fillStyle = CR; x.beginPath(); x.arc(0, 0, br, 0, 7); x.fill(); x.shadowColor = 'transparent';
      x.strokeStyle = GOLD; x.lineWidth = 10 * s; x.beginPath(); x.arc(0, 0, br + 12 * s, 0, 7); x.stroke();
      logoMark(x, 0, 0, br * 2, true);
      x.restore(); }
    const ta = clamp((k - 0.35) / 0.2, 0, 1) * (k > 0.7 ? 1 - (k - 0.7) / 0.15 : 1);
    if (ta > 0) { x.save(); x.globalAlpha = clamp(ta, 0, 1); x.fillStyle = CR; x.font = `700 ${46 * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${14 * s}px`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('JEUGZITTING BAEK', cx + 7 * s, cy + h * 0.33); x.restore(); }
    x.restore();
    x.save(); x.strokeStyle = GOLD; x.lineWidth = 14 * s; x.beginPath(); x.arc(cx, cy, R0, 0, 7); x.stroke(); x.restore();
  }
  function ZTR_OF(st, sc) { const m = String(st.ztr || '').split(';').map((p) => p.split(':')).find((p) => p[0] === sc); return m && ZTR.some((z) => z[0] === m[1]) ? m[1] : 'fade'; }
  /* voor de geluiden (sfx.js): dezelfde animatietijd als het beeld, ook bij de prins in eigen tempo */
  const uOf = (st, t) => { const u = (t - (st.t0 || 0) - (bumpOf(st) ? BD : 0)) / 1000; return st.scene === 'prins' && st.pman && isPot(st) && Array.isArray(st.ptap) ? manU(st.ptap, t, u) : st.scene === 'paparazzi' && st.ppman ? papaU(st, t, u) : st.scene === 'vrijthof' ? vrU(st, t, u) : u; };
  /* alle teksten van een animatie verzamelen (voor de tekst-editor): de animatie onzichtbaar op een paar momenten tekenen */
  let txCv = null;
  const TX_SEC = [0.6, 1.2, 2, 3, 4.5, 6, 8, 11, 15, 20, 26];
  function texts(k, st, secs = TX_SEC) {
    if (!SC[k] || k === 'intro' || k === 'ident') return [];
    if (!txCv) { txCv = document.createElement('canvas'); txCv.width = 640; txCv.height = 360; }
    const x = txCv.getContext('2d'); txHook(x); const now = Date.now(), set = new Set(), keep = TXO; TXO = {};
    if (k === 'slot') secs = secs.map((q) => ({ 11: 21, 15: 35, 20: 42, 26: 56 })[q] || q); /* het slotbeeld wisselt af: ook de latere beelden bekijken */
    for (const sec of secs) {
      SEEN = set; x.save();
      try { const s2 = { ...st, scene: k, prev: '', t0: now - sec * 1000, tx: null }; SC[k](x, 640, 360, now, s2, sec); } catch (e) { /* */ }
      x.restore(); SEEN = null;
    }
    TXO = keep; return [...set];
  }
  function preview(x, w, h, t, st) { TXO = st.txo && typeof st.txo === 'object' ? st.txo : {}; txHook(x); x.save(); scene(x, w, h, t, st, st.scene, st.t0 || 0); x.restore(); }
  window.ZaalAnim = { leeft: (im) => (im ? lfKind(im)?.k || "" : ""), wagen: (x, f, sec, ref = false) => LS_WAGEN[f](x, sec, ref), texts, TX_SEC, TXL, VR_ZOEK, preview, draw, SCENES, papaT, kaartT, kfList, papaAll, MY, myInDur, myLines, LOCS, ready, stopIntro, ZTR, ZTR_OF, feed: null, uOf, rnd, isPot, KLUIS, GH, OP_R, OP_UIT, bumpOf, BUMP_DELAY: BD, logoMark, rekOff, tgtAt };
})();
