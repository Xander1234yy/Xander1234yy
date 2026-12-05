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
    { n: 'Valkenburg', d: 'Valkeberg', p: [0.5345, 0.524], act: 'Act 1 · Auw wieverbal' },
    { n: 'Venlo', p: [0.5045, 0.2675], act: 'Act 2 · Boerenbruiloft' },
    { n: 'Sittard', d: 'Zitterd', p: [0.5115, 0.405], act: 'Act 3 · Appelsienesjmiete' },
    { n: 'Maastricht', d: 'Mestreech', p: [0.4795, 0.5445], act: 'Act 4 · Zaate hermenie' },
    { n: 'Baek', p: PIN, act: 'Act 5 · Leechstoet' },
  ];
  const SCENES = [
    ['intro', 'Intro-film'], ['logo', 'Logo'], ['allewiel', 'Allewiel!'], ['brief', 'Brief Den Haag'], ['nieuws', 'Wat is loos in Baek'], ['live', 'Live vanuit…'],
    ['timelapse', 'Timelapse'], ['loterij', 'Loterij'], ['prins', 'Kluis + uitroepen'], ['applaus', 'Applaus'], ['tekst', 'Eigen tekst'],
    ['elfelf', 'Aftellen 14.11'], ['brievenbus', 'Brievenbus'], ['onthul', 'Prins-onthulling'], ['meter', 'Applausmeter'], ['videobel', 'Videobel'], ['aftiteling', 'Aftiteling'],
  ];
  const img = new Image(); img.src = 'zaal-logo.png';
  try { document.fonts?.load(`80px ${SLAB}`); } catch (e) { /* */ }

  /* ---------- hulpjes ---------- */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const seg = (u, a, b) => clamp((u - a) / (b - a), 0, 1);
  const eOut = (k) => 1 - Math.pow(1 - k, 3);
  const eBack = (k) => { const c = 1.9; return k <= 0 ? 0 : k >= 1 ? 1 : 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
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
  function font(px) { return `${px}px ${SLAB}`; }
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
    const tw = x.measureText(label).width, bw = tw + 84 * s;
    x.fillStyle = R; rrect(x, px - bw, py - 28 * s, bw, 56 * s, 28 * s); x.fill();
    x.fillStyle = '#fff'; x.globalAlpha = (Math.sin(t / 220) > -0.2) ? 1 : 0.25; x.beginPath(); x.arc(px - bw + 32 * s, py, 11 * s, 0, 7); x.fill();
    x.globalAlpha = 1; x.fillText(label, px - 24 * s, py + 2 * s); x.restore();
  }
  function rrect(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  function brand(x, w, h, txt = 'WAT IS LOOS IN BAEK') {
    const s = h / 1080; x.save();
    x.font = `700 ${26 * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${3 * s}px`; const tw = x.measureText(txt).width;
    x.fillStyle = G; x.fillRect(0, h - 74 * s, tw + 120 * s, 46 * s); x.fillStyle = O; x.fillRect(tw + 120 * s, h - 74 * s, 14 * s, 46 * s);
    x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.fillText(txt, 60 * s, h - 50 * s); x.restore();
  }
  /* logo in rijksoverheidsstijl (parodie): blauw lint met wapentje, woordmerk ernaast. Geeft de breedte terug. */
  function rijk(x, lx, ty, H, col = '#1a1a1a', lines = ['Ministerie van', 'Vastelaovend-zaken'], dry = false) {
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
    part(x, 'map', bx, by, L, { s: 1 + Math.sin(sec * 1.6) * 0.008 });
    const [mx, my] = routeAt(sec / 7), r = L * 0.011;
    x.save(); x.fillStyle = 'rgba(224,123,46,.35)'; x.beginPath(); x.arc(bx + mx * L, by + my * L, r * 2, 0, 7); x.fill();
    x.fillStyle = O; x.beginPath(); x.arc(bx + mx * L, by + my * L, r, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(bx + mx * L, by + my * L, r * 0.4, 0, 7); x.fill(); x.restore();
    pulse(x, bx + PIN[0] * L, by + PIN[1] * L, L * 0.02, t, R);
    const k = sec % 4, pop = k < 0.45 ? 1 + 0.045 * Math.sin((k / 0.45) * Math.PI) : 1;
    titleSheen(x, bx, by, L, t, pop);
    part(x, 'sub', bx, by, L);
  };
  /* ALLEWIEL! – drie keer, met confetti */
  SC.allewiel = (x, w, h, t, st, u) => {
    const sec = t / 1000, beats = [0.15, 0.8, 1.45], cols = [R, O, G];
    part(x, 'ring', w / 2 - (0.2765 + 0.20925) * h * 1.7, h * 0.47 - (0.1745 + 0.22025) * h * 1.7, h * 1.7, { r: sec * 0.25, a: 0.9 * eOut(seg(u, 0, 0.6)) });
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
  /* aangetekende brief uit Den Haag */
  SC.brief = (x, w, h, t, st, u) => {
    const s = h / 1080, ew = 760 * s, eh = 480 * s;
    const fly = eBack(seg(u, 0, 0.9)), ex = lerp(w + ew, w / 2, fly), ey = lerp(-eh, h * 0.55, fly), er = lerp(0.9, -0.04, fly);
    const open = eOut(seg(u, 1.4, 1.9)), slide = eOut(seg(u, 1.9, 2.7)), big = eOut(seg(u, 2.7, 3.4));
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
        x.fillText('Aan: de burgemeester van Baek', -pw / 2 + 60 * s, -ph / 2 + 170 * s);
        x.textAlign = 'right'; x.fillText('Den Haag, 11-11', pw / 2 - 60 * s, -ph / 2 + 170 * s);
        const f = fit(x, (st.brief || '').toUpperCase(), pw - 160 * s, ph * 0.5, 120 * s);
        f.L.forEach((l, i) => slab(x, l, 0, -f.size * 1.1 * (f.L.length - 1) / 2 + i * f.size * 1.1 + 20 * s, f.size, R, { depth: 0.05 }));
        /* stempel */
        const sa = eBack(seg(u, 3.5, 3.85));
        if (sa > 0) {
          x.save(); x.translate(pw / 2 - 230 * s, ph / 2 - 110 * s); x.rotate(-0.22); x.scale(lerp(2.4, 1, sa), lerp(2.4, 1, sa)); x.globalAlpha = Math.min(1, sa) * 0.9;
          x.strokeStyle = R; x.lineWidth = 6 * s; x.strokeRect(-170 * s, -42 * s, 340 * s, 84 * s);
          x.fillStyle = R; x.font = font(44 * s); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('AANGETEKEND', 0, 4 * s); x.restore();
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
        /* lakzegel */
        const sp = 1 + 0.06 * Math.sin(u * 8) * (u > 0.9 && u < 1.4 ? 1 : 0);
        x.save(); x.translate(0, -eh / 2 + eh * 0.55 * fk); x.scale(sp, sp); x.fillStyle = R; x.beginPath();
        for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, rr = (i % 2 ? 52 : 60) * s; x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } x.closePath(); x.fill();
        x.strokeStyle = DK; x.lineWidth = 4 * s; x.beginPath(); x.arc(0, 0, 38 * s, 0, 7); x.stroke();
        x.fillStyle = '#f5d5c9'; x.font = font(34 * s); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('DH', 0, 3 * s); x.restore();
      }
      x.font = `600 ${28 * s}px "IBM Plex Sans Condensed", sans-serif`; x.fillStyle = INK; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
      x.fillText('Aangetekend · Den Haag', -ew / 2 + 40 * s, eh / 2 - 40 * s);
      x.restore();
    }
    if (u >= 2.7) drawPaper();
  };
  /* Wat is loos in Baek – nieuwsopener met paparazzi-flitsen */
  SC.nieuws = (x, w, h, t, st, u) => {
    const s = h / 1080;
    rays(x, w / 2, h * 0.42, Math.hypot(w, h), t, 18, 'rgba(224,123,46,.10)', 1);
    const k1 = eBack(seg(u, 0.2, 0.6)), k2 = eBack(seg(u, 0.55, 0.95)), k3 = eBack(seg(u, 0.9, 1.3));
    if (k1 > 0) slab(x, 'WAT IS', w / 2, h * 0.22, h * 0.14, G, { s: lerp(2, 1, k1), r: -0.04 });
    if (k2 > 0) slab(x, 'LOOS', w / 2, h * 0.4, h * 0.22, R, { s: lerp(2.2, 1, k2), r: -0.04 });
    if (k3 > 0) slab(x, 'IN BAEK?', w / 2, h * 0.6, h * 0.17, O, { s: lerp(2, 1, k3), r: -0.04 });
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
      const bh = 96 * s, by = h - bh - 70 * s, lab = 'BREAKING';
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
    { c: '#1f4e8c', a: '#f2b632', sky: '#dce6f2', tag: 'Aan de Maos · Stad van de Jocus', sil: '#1f4e8c' }, // Venlo
    { c: '#e07b2e', a: '#2e5e3a', sky: '#fbe3c8', tag: 'Appelsienestad · De Markt', sil: '#b85a1c' }, // Sittard
    { c: '#c0402a', a: '#2b2b2b', sky: '#f6dcd2', tag: 'Mestreech · Vrijthof & Mooswief', sil: '#9a2f1e' }, // Maastricht
    { c: '#2e5e3a', a: '#f2b632', sky: '#f3e7c4', tag: 'Os Baek · Leechstoet & vleegveld', sil: '#24492e' }, // Baek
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
  /* statische silhouetten (één keer getekend en bewaard) */
  const SIL = [
    /* Valkenburg: kasteelruïne op de berg, Wilhelminatoren, kabelbaan */
    (g, b) => {
      b.hill(260, 1080, 660, 860); b.hill(1180, 1960, 1600, 900); g.fill(); g.beginPath();
      // ruïne
      g.moveTo(540, 900); g.lineTo(540, 800); b.jag(540, 620, 800, 18, 4); g.lineTo(620, 900); g.closePath();
      b.rect(600, 720, 660, 900); g.fill(); g.beginPath(); g.moveTo(600, 720); b.jag(600, 660, 720, 22, 3); g.lineTo(660, 740); g.lineTo(600, 740); g.closePath();
      g.moveTo(660, 900); g.lineTo(660, 780); b.jag(660, 780, 780, 16, 6); g.lineTo(780, 900); g.closePath(); g.fill(); g.beginPath();
      // Wilhelminatoren
      b.rect(1588, 760, 1612, 905); b.rect(1572, 742, 1628, 760); g.moveTo(1572, 742); g.lineTo(1600, 715); g.lineTo(1628, 742); g.closePath(); b.rect(1598, 690, 1602, 716); g.fill(); g.beginPath();
      // kerkje in het dal + huisjes
      b.rect(1060, 990, 1110, 1080); b.spire(1085, 50, 990, 900); b.rect(1110, 1020, 1200, 1080); b.gable(1110, 1200, 1020, 985);
      for (let i = 0; i < 5; i++) { const x0 = 860 + i * 40; b.rect(x0, 1035, x0 + 34, 1080); b.gable(x0 - 2, x0 + 36, 1035, 1010); }
      g.fill();
    },
    /* Venlo: stadhuis met twee torens, Sint-Martinuskerk, trapgevels */
    (g, b) => {
      b.rect(700, 900, 1060, 1080); b.step(820, 940, 900, 820, 3);
      for (const cx of [740, 1020]) { b.rect(cx - 26, 830, cx + 26, 900); b.rect(cx - 18, 780, cx + 18, 830); b.spire(cx, 36, 780, 690); }
      b.rect(1270, 760, 1350, 1080); b.rect(1282, 690, 1338, 760); b.spire(1310, 56, 690, 560); b.rect(1350, 920, 1580, 1080); b.gable(1350, 1580, 920, 860);
      [[300, 940], [360, 925], [420, 950], [480, 930], [540, 945], [600, 920], [1600, 935], [1660, 950], [1720, 925], [1780, 945]].forEach(([x0, y0]) => { b.rect(x0, y0, x0 + 56, 1080); b.step(x0, x0 + 56, y0, y0 - 46, 2); });
      g.fill();
    },
    /* Sittard: Grote Kerk (Sint-Petrus), vakwerkhuis aan de Markt, basiliek met koepel */
    (g, b) => {
      b.rect(1210, 730, 1290, 1080); b.spire(1250, 84, 730, 590); b.rect(1290, 900, 1520, 1080); b.gable(1290, 1520, 900, 845);
      b.rect(690, 880, 910, 1080); b.gable(680, 920, 880, 790);
      b.rect(360, 900, 500, 1080); b.dome(430, 900, 70); b.rect(422, 805, 438, 832); b.spire(430, 18, 806, 780);
      [[540, 960], [596, 945], [960, 950], [1016, 965], [1580, 950], [1636, 940], [1692, 960]].forEach(([x0, y0]) => { b.rect(x0, y0, x0 + 52, 1080); b.gable(x0 - 2, x0 + 54, y0, y0 - 34); });
      g.fill();
    },
    /* Maastricht: Sint-Servaasbrug, Sint-Janskerk (rode toren), Sint-Servaasbasiliek */
    (g, b) => {
      b.rect(180, 950, 1120, 985); for (let i = 0; i <= 6; i++) b.rect(180 + i * 156, 985, 210 + i * 156, 1080); g.fill(); g.beginPath();
      b.rect(1300, 720, 1390, 1080); b.rect(1312, 640, 1378, 720); b.rect(1322, 600, 1368, 640); b.spire(1345, 50, 600, 500);
      b.rect(1520, 860, 1780, 1080); for (const cx of [1550, 1750]) { b.rect(cx - 34, 760, cx + 34, 860); b.spire(cx, 76, 760, 690); } b.rect(1620, 800, 1680, 860); b.gable(1610, 1690, 800, 760);
      [[1130, 960], [1186, 945], [1800, 950], [1856, 965]].forEach(([x0, y0]) => { b.rect(x0, y0, x0 + 52, 1080); b.gable(x0 - 2, x0 + 54, y0, y0 - 34); });
      g.fill();
    },
    /* Baek: Sint-Martinuskerk, verkeerstoren van het vliegveld, huizen */
    (g, b) => {
      b.rect(760, 740, 840, 1080); b.spire(800, 84, 740, 590); b.rect(840, 900, 1060, 1080); b.gable(840, 1060, 900, 845);
      b.rect(1488, 820, 1516, 1080); g.moveTo(1460, 820); g.lineTo(1544, 820); g.lineTo(1532, 772); g.lineTo(1472, 772); g.closePath(); b.rect(1478, 762, 1526, 772); b.rect(1500, 720, 1504, 762);
      b.rect(1560, 1010, 1900, 1080); b.gable(1560, 1900, 1010, 985);
      [[300, 950], [356, 935], [412, 960], [468, 940], [524, 955], [1100, 950], [1156, 965], [1212, 940]].forEach(([x0, y0]) => { b.rect(x0, y0, x0 + 52, 1080); b.gable(x0 - 2, x0 + 54, y0, y0 - 34); });
      g.fill();
    },
  ];
  const silCache = {};
  function skyline(x, w, h, t, li, k) {
    const th = THEME[li], s = h / 1080, ox = (w - 1920 * s) / 2, key = li + ':' + w + 'x' + h;
    let c = silCache[key];
    if (!c) {
      c = document.createElement('canvas'); c.width = w; c.height = Math.round(h * 0.55);
      const g = c.getContext('2d'); g.translate(ox, c.height - h); g.scale(s, s);
      g.fillStyle = th.sil; g.beginPath(); SIL[li](g, B(g));
      /* raampjes: lichtere stipjes in de gebouwen */
      g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,240,200,.28)';
      for (let i = 0; i < 260; i++) { const px = rnd(i + li * 50) * 1920, py = 700 + rnd(i + 99) * 360; g.fillRect(px, py, 7, 11); }
      if (li === 2) { g.strokeStyle = 'rgba(255,240,200,.45)'; g.lineWidth = 5; g.beginPath(); for (let i = 0; i < 5; i++) { g.moveTo(700 + i * 50, 880); g.lineTo(700 + i * 50, 1080); } g.moveTo(690, 950); g.lineTo(910, 950); g.moveTo(700, 880); g.lineTo(900, 1010); g.moveTo(900, 880); g.lineTo(700, 1010); g.stroke(); }
      /* achter de tekst (rechts) de torens laten vervagen, zodat alles leesbaar blijft */
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-out';
      const end = c.height - h * 0.2, mg = g.createLinearGradient(0, 0, 0, end); mg.addColorStop(0, 'rgba(0,0,0,.92)'); mg.addColorStop(0.75, 'rgba(0,0,0,.6)'); mg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = mg; g.fillRect(w * 0.56, 0, w * 0.44, end);
      silCache[key] = c;
    }
    const rise = (1 - eOut(k)) * h * 0.45;
    x.save(); x.globalAlpha *= 0.32 + 0.08 * k; x.drawImage(c, 0, h - c.height + rise); x.restore();
    /* bewegende details per plaats */
    const sec = t / 1000, X = (v) => ox + v * s, Y = (v) => v * s + rise;
    x.save(); x.globalAlpha *= 0.55 * k;
    if (li === 0) { // kabelbaan met gondels
      x.strokeStyle = th.sil; x.lineWidth = 3 * s; x.beginPath(); x.moveTo(X(780), Y(850)); x.lineTo(X(1570), Y(905)); x.stroke();
      for (let i = 0; i < 3; i++) { const q = (sec * 0.06 + i / 3) % 1, gx = lerp(780, 1570, q), gy = lerp(850, 905, q); x.fillStyle = th.a; x.fillRect(X(gx) - 9 * s, Y(gy) + 8 * s, 18 * s, 14 * s); x.fillRect(X(gx) - 1, Y(gy), 2 * s, 9 * s); }
    } else if (li === 1 || li === 3) { // de Maas met golfjes
      x.strokeStyle = li === 1 ? th.c : '#1f4e8c'; x.lineWidth = 4 * s;
      for (let r = 0; r < 3; r++) { x.beginPath(); for (let px = 0; px <= w; px += 12 * s) { const py = h - (14 + r * 18) * s + Math.sin(px / (40 * s) + sec * 2 + r) * 4 * s + rise; px ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); }
    } else if (li === 2) { // stuiterende appelsienen
      for (let i = 0; i < 7; i++) { const px = ((rnd(i + 3) * 1920 + sec * 60) % 2000) - 40, b = Math.abs(Math.sin(sec * 2.4 + i)) * 70; x.fillStyle = '#f08a24'; x.beginPath(); x.arc(X(px), Y(1060 - b), 16 * s, 0, 7); x.fill(); x.fillStyle = '#2e5e3a'; x.fillRect(X(px) - 2 * s, Y(1060 - b) - 20 * s, 4 * s, 7 * s); }
    } else if (li === 4) { // vliegtuig boven het vliegveld en de leechstoet (lichtjes)
      const q = (sec * 0.07) % 1.4, px = lerp(-200, 2100, q), py = 640 - Math.sin(q * 2) * 60;
      x.save(); x.translate(X(px), Y(py)); x.rotate(-0.06); x.fillStyle = th.sil; x.beginPath(); x.ellipse(0, 0, 60 * s, 9 * s, 0, 0, 7); x.fill();
      x.beginPath(); x.moveTo(-5 * s, 0); x.lineTo(-25 * s, 34 * s); x.lineTo(5 * s, 34 * s); x.lineTo(20 * s, 0); x.closePath(); x.fill();
      x.beginPath(); x.moveTo(-50 * s, -2 * s); x.lineTo(-62 * s, -24 * s); x.lineTo(-44 * s, -24 * s); x.lineTo(-36 * s, -2 * s); x.closePath(); x.fill(); x.restore();
      x.globalAlpha = k;
      for (let i = 0; i < 26; i++) { const px = ((i * 80 + sec * 45) % 2100) - 90, py = 1062 + Math.sin(i * 1.7 + sec * 3) * 4; const on = 0.6 + 0.4 * Math.sin(sec * 6 + i * 2); x.fillStyle = [GOLD, '#ff6b3d', '#ffffff', '#ffd23f'][i % 4]; x.globalAlpha = k * on; x.beginPath(); x.arc(X(px), Y(py), 7 * s, 0, 7); x.fill(); }
    }
    x.restore();
  }
  SC.live = (x, w, h, t, st, u) => {
    const li = clamp(st.loc | 0, 0, LOCS.length - 1), s = h / 1080, loc = LOCS[li], L = h * 1.9, th = THEME[li];
    /* eigen kleur van de lucht bovenin, en het silhouet van de stad dat omhoog komt */
    { const g = x.createLinearGradient(0, 0, 0, h * 0.7); g.addColorStop(0, th.sky); g.addColorStop(1, 'rgba(255,255,255,0)'); x.save(); x.globalAlpha = eOut(seg(u, 0, 0.8)) * 0.85; x.fillStyle = g; x.fillRect(0, 0, w, h * 0.7); x.restore(); }
    skyline(x, w, h, t, li, seg(u, 0.2, 1.4));
    const slide = eOut(seg(u, 0, 0.7)), bx = w * 0.27 - 0.4858 * L - (1 - slide) * w * 0.6, by = h * 0.5 - 0.3948 * L;
    part(x, 'ring', bx, by, L, { r: Math.sin(t / 1000 * 0.5) * 0.05 + (1 - slide) * -1.2 });
    part(x, 'map', bx, by, L);
    const P0 = [bx + PIN[0] * L, by + PIN[1] * L], P1 = [bx + loc.p[0] * L, by + loc.p[1] * L];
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
      x.save(); x.font = font(44 * s); x.textAlign = loc.p[0] < 0.5 ? 'right' : 'left'; x.textBaseline = 'middle'; x.globalAlpha = seg(u, 1.6, 2);
      const tx = P1[0] + (loc.p[0] < 0.5 ? -70 : 70) * s; x.lineWidth = 10 * s; x.strokeStyle = CR; x.lineJoin = 'round'; x.strokeText(loc.d || loc.n, tx, P1[1] - 60 * s); x.fillStyle = G; x.fillText(loc.d || loc.n, tx, P1[1] - 60 * s); x.restore();
    }
    const tx = w * 0.58, mw = w * 0.38;
    const a1 = eOut(seg(u, 0.5, 1)); if (a1 > 0) { x.save(); x.globalAlpha = a1; x.font = `700 ${44 * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${8 * s}px`; x.fillStyle = th.c; x.textBaseline = 'middle'; x.fillText('LIVE OET', tx + (1 - a1) * 60 * s, h * 0.24); x.restore(); }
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
    x.fillText("'T WINNENDJ NÓMMER IS", w / 2, h * 0.2); x.restore();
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
  /* de kluis met de 11 punten, daarna het uitroepen */
  SC.prins = (x, w, h, t, st, u) => {
    const s = h / 1080, T = 0.6 + 11 * 0.42, sec = t / 1000;
    if (u < T + 0.5) {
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
      x.save(); x.translate(w / 2, h * 0.17 + Math.sin(sec * 2) * 6 * s); x.scale(ck, ck); const cw = 230 * s, ch = 140 * s;
      x.fillStyle = GOLD; x.strokeStyle = '#9c6a0a'; x.lineWidth = 7 * s; x.lineJoin = 'round';
      x.beginPath(); x.moveTo(-cw / 2, ch / 2); x.lineTo(-cw / 2, -ch * 0.25); x.lineTo(-cw / 4, ch * 0.08); x.lineTo(0, -ch / 2); x.lineTo(cw / 4, ch * 0.08); x.lineTo(cw / 2, -ch * 0.25); x.lineTo(cw / 2, ch / 2); x.closePath(); x.fill(); x.stroke();
      [[-cw / 2, -ch * 0.25], [0, -ch / 2], [cw / 2, -ch * 0.25]].forEach(([a, b]) => { x.fillStyle = R; x.beginPath(); x.arc(a, b, 15 * s, 0, 7); x.fill(); x.stroke(); });
      x.fillStyle = G; x.beginPath(); x.arc(0, ch * 0.22, 16 * s, 0, 7); x.fill(); x.restore();
    }
    const a1 = eOut(seg(v, 0.5, 0.9)); if (a1 > 0) { x.save(); x.globalAlpha = a1; x.font = `700 ${50 * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${10 * s}px`; x.fillStyle = G; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('OS NUJE', w / 2, h * 0.34); x.restore(); }
    const a2 = eBack(seg(v, 0.8, 1.2)); if (a2 > 0) slab(x, (st.ptitle || 'JEUGPRINS').toUpperCase(), w / 2, h * 0.47, h * 0.13, O, { s: lerp(1.8, 1, a2), r: -0.03, max: w * 0.85 });
    const a3 = eBack(seg(v, 1.5, 2)); if (a3 > 0) {
      const f = fit(x, st.pname || 'Naam', w * 0.86, h * 0.3, h * 0.2);
      f.L.forEach((l, i) => slab(x, l, w / 2, h * 0.7 + (i - (f.L.length - 1) / 2) * f.size * 1.05, f.size, R, { s: lerp(2.2, 1, a3) * (1 + 0.02 * Math.sin(sec * 3)), r: -0.03 }));
    }
    for (let i = 0; i < 4; i++) { const tb = st.t0 + (T + 1.5 + i * 1.6) * 1000; burst(x, w, h, t, tb, 80, 0, h, -1.0, 20 + i * 2, i % 2 === 1); burst(x, w, h, t, tb, 80, w, h, -Math.PI + 1.0, 21 + i * 2, i % 2 === 0); }
    if (v > 2) rain(x, w, h, t, 70, true);
  };
  /* applaus */
  SC.applaus = (x, w, h, t, st, u) => {
    const s = h / 1080, sec = t / 1000, word = 'APPLAUS!';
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
  /* eigen tekst */
  SC.tekst = (x, w, h, t, st, u) => {
    const s = h / 1080, L = h * 1.9;
    part(x, 'ring', w / 2 - 0.4858 * L, h / 2 - 0.3948 * L, L, { r: t / 1000 * 0.08, a: 0.25 });
    const k = eBack(seg(u, 0.1, 0.6)), f = fit(x, st.text || 'Merci!', w * 0.84, h * 0.6, h * 0.22);
    if (k > 0) f.L.forEach((l, i) => slab(x, l, w / 2, h * 0.46 + (i - (f.L.length - 1) / 2) * f.size * 1.08, f.size, i % 2 ? O : R, { s: lerp(1.6, 1, k), r: -0.03 }));
    const L2 = h * 1.1; part(x, 'sub', w / 2 - (0.2535 + 0.246) * L2, h * 0.88 - 0.9265 * L2, L2, { a: eOut(seg(u, 0.6, 1)) });
  };

  /* intro-film: speelt intro.mp4 af en loopt daarna naadloos door in het levende logo */
  const INTRO_LEN = 6.5;
  let vid = null;
  function introVid(t0) {
    if (!vid) {
      vid = document.createElement('video'); vid.src = 'intro.mp4'; vid.playsInline = true; vid.preload = 'auto'; vid.setAttribute('playsinline', '');
      vid.addEventListener('loadedmetadata', () => { vid.dataset.ok = '1'; });
    }
    if (vid.dataset.t0 !== String(t0)) {
      vid.dataset.t0 = String(t0);
      try { vid.currentTime = Math.max(0, (Date.now() - t0) / 1000); } catch (e) { /* */ }
      vid.muted = false; vid.volume = 1;
      const p = vid.play(); if (p && p.catch) p.catch(() => { vid.muted = true; vid.play().catch(() => {}); });
    }
    return vid;
  }
  function stopIntro() { if (vid && !vid.paused) vid.pause(); if (vid) vid.dataset.t0 = ''; }
  SC.intro = (x, w, h, t, st, u) => {
    if (u < INTRO_LEN + 0.2) {
      const v = introVid(st.t0);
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
      b.rect(1500, 850, 1560, 1080); b.spire(1530, 64, 850, 740); b.rect(1560, 980, 1700, 1080); b.gable(1560, 1700, 980, 940);
      [[460, 1000], [520, 990], [1130, 1000], [1410, 995], [1720, 1000], [1780, 990]].forEach(([x0, y0]) => { b.rect(x0, y0, x0 + 50, 1080); b.gable(x0 - 2, x0 + 52, y0, y0 - 30); });
      g.fill();
    },
    /* Den Haag: Ridderzaal met twee ronde torentjes, het Torentje, Hofvijver, torens erachter */
    denhaag: (g, b) => {
      b.rect(140, 760, 230, 1000); b.rect(260, 700, 330, 1000); b.rect(1640, 720, 1720, 1000); b.rect(1750, 780, 1830, 1000); // hoogbouw achter
      b.rect(620, 860, 1020, 1000); b.gable(620, 1020, 860, 700);
      for (const cx of [640, 1000]) { b.rect(cx - 30, 760, cx + 30, 1000); b.spire(cx, 70, 760, 690); }
      b.rect(1120, 900, 1300, 1000); b.gable(1120, 1300, 900, 870);
      b.rect(1330, 880, 1390, 1000); g.moveTo(1322, 880); g.lineTo(1360, 820); g.lineTo(1398, 880); g.closePath(); b.rect(1357, 795, 1363, 822);
      b.rect(380, 920, 600, 1000); b.gable(380, 600, 920, 890); b.rect(1410, 930, 1600, 1000);
      b.rect(0, 1000, 1920, 1012);
      g.fill();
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
      c = document.createElement('canvas'); c.width = w; c.height = Math.round(h * 0.55);
      const g = c.getContext('2d'); g.translate(ox, c.height - h); g.scale(s, s); g.fillStyle = col; g.beginPath();
      (SIL2[key] || SIL[key])(g, B(g));
      g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,240,200,.25)';
      for (let i = 0; i < 220; i++) g.fillRect(rnd(i + 7) * 1920, 760 + rnd(i + 51) * 300, 7, 11);
      if (fadeMid) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-out'; const mg = g.createLinearGradient(0, 0, 0, c.height * 0.6); mg.addColorStop(0, 'rgba(0,0,0,.9)'); mg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = mg; g.fillRect(w * 0.25, 0, w * 0.5, c.height * 0.6); }
      silCache2[ck] = c;
    }
    x.save(); x.globalAlpha *= alpha; x.drawImage(c, 0, h - c.height + rise); x.restore();
  }
  function skyTint(x, w, h, top, bot, a) { const g = x.createLinearGradient(0, 0, 0, h * 0.75); g.addColorStop(0, top); g.addColorStop(1, bot || 'rgba(255,255,255,0)'); x.save(); x.globalAlpha *= a; x.fillStyle = g; x.fillRect(0, 0, w, h * 0.75); x.restore(); }
  /* mensen (publiek / polonaise): silhouetjes, bewegen met de tijd */
  function crowd(x, w, h, t, col, a, o = {}) {
    const s = h / 1080, sec = t / 1000, n = o.n || 34, base = h + (o.rise || 0);
    x.save(); x.globalAlpha *= a; x.fillStyle = col; x.strokeStyle = col; x.lineCap = 'round';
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
      /* reportagewagen met schotel */
      const vx = ox + lerp(-300, 1180, eOut(seg(u, 0.4, 2))) * s, vy = h * 0.855 - 92 * s + rise;
      x.save(); x.globalAlpha *= 0.55 * k; x.fillStyle = '#c0402a'; x.fillRect(vx, vy, 230 * s, 70 * s); x.fillRect(vx + 230 * s, vy + 22 * s, 60 * s, 48 * s);
      x.fillStyle = '#2b2b2b'; for (const wx of [40, 200]) { x.beginPath(); x.arc(vx + wx * s, vy + 72 * s, 18 * s, 0, 7); x.fill(); }
      x.strokeStyle = '#2b2b2b'; x.lineWidth = 5 * s; x.beginPath(); x.moveTo(vx + 80 * s, vy); x.lineTo(vx + 80 * s, vy - 50 * s); x.stroke();
      x.save(); x.translate(vx + 80 * s, vy - 55 * s); x.rotate(-0.5 + Math.sin(t / 900) * 0.15); x.fillStyle = '#e8e2d0'; x.beginPath(); x.ellipse(0, 0, 34 * s, 14 * s, 0, 0, Math.PI); x.fill(); x.restore();
      x.fillStyle = '#fff'; x.font = `700 ${22 * s}px "IBM Plex Sans Condensed", sans-serif`; x.textBaseline = 'middle'; x.fillText('BAEK TV', vx + 20 * s, vy + 30 * s); x.restore();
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
  /* ===== 1. aftellen naar 14.11 u, daarna knal + ALLEWIEL! ===== */
  SC.elfelf = (x, w, h, t, st, u) => {
    const s = h / 1080, sec = t / 1000, [hh, mm] = String(st.tgt || '14:11').split(/[:.]/).map((n) => +n || 0);
    const tg = new Date(t); tg.setHours(hh, mm, 0, 0); const rem = (tg.getTime() - t) / 1000;
    if (rem > 0) {
      const cx = w * 0.26, cy = h * 0.52, r = h * 0.31, k = eBack(seg(u, 0, 0.7)), d = new Date(t);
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
      x.save(); x.rotate(sc2); x.strokeStyle = R; x.lineWidth = r * 0.016; x.beginPath(); x.moveTo(0, r * 0.15); x.lineTo(0, -r * 0.85); x.stroke(); x.restore();
      x.fillStyle = R; x.beginPath(); x.arc(0, 0, r * 0.05, 0, 7); x.fill();
      x.restore();
      const tx = w * 0.71, a1 = eOut(seg(u, 0.3, 0.8));
      x.save(); x.globalAlpha = a1; x.font = `700 ${46 * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${8 * s}px`; x.fillStyle = G; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText('NOG', tx, h * 0.3); x.restore();
      const S0 = Math.ceil(rem), hs = Math.floor(S0 / 3600), ms = Math.floor((S0 % 3600) / 60), ss = S0 % 60;
      const txt = hs > 0 ? `${hs}:${String(ms).padStart(2, '0')}:${String(ss).padStart(2, '0')}` : `${String(ms).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
      if (a1 > 0) slab(x, txt, tx, h * 0.47, h * (hs > 0 ? 0.15 : 0.2), R, { s: lerp(1.4, 1, eBack(seg(u, 0.4, 0.9))), max: w * 0.36 });
      x.save(); x.globalAlpha = eOut(seg(u, 0.7, 1.2)); x.font = font(48 * s); x.fillStyle = O; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(`tot de aftrap um ${hh}.${String(mm).padStart(2, '0')} oer`, tx, h * 0.64, w * 0.4); x.restore();
      /* de laatste 11 seconden: groot aftellen over het hele beeld */
      if (rem <= 11) { const n = Math.ceil(rem), f = rem - Math.floor(rem); x.save(); x.fillStyle = 'rgba(251,243,230,.92)'; x.fillRect(0, 0, w, h); x.restore(); slab(x, String(n), w / 2, h * 0.5, h * 0.55, n === 11 ? G : R, { s: 0.7 + 0.5 * f, depth: 0.06 }); }
    } else {
      const v = -rem, tb = tg.getTime();
      rays(x, w / 2, h * 0.45, Math.hypot(w, h), t, 22, 'rgba(242,182,50,.25)', eOut(seg(v, 0, 0.5)));
      for (let i = 0; i < 3; i++) { burst(x, w, h, t, tb + i * 700, 90, 0, h, -1.0, 40 + i, i === 1); burst(x, w, h, t, tb + i * 700, 90, w, h, -Math.PI + 1.0, 50 + i, i !== 1); }
      if (v < 0.4) { x.fillStyle = `rgba(255,255,255,${1 - v / 0.4})`; x.fillRect(0, 0, w, h); }
      slab(x, 'ALLEWIEL!', w / 2, h * 0.44, h * 0.24, R, { s: lerp(2.4, 1, eBack(seg(v, 0, 0.6))) * (1 + 0.02 * Math.sin(sec * 4)), r: -0.04, max: w * 0.9 });
      const a2 = eOut(seg(v, 0.6, 1.1)); if (a2 > 0) { x.save(); x.globalAlpha = a2; x.font = `700 ${50 * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${10 * s}px`; x.fillStyle = G; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('DE JEUGZITTING IS BEGONNE!', w / 2, h * 0.68); x.restore(); }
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
      x.font = `700 ${28 * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${6 * s}px`; x.fillStyle = '#e0bb5c'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('BORGEMEISTER · BAEK', w / 2, h * 0.09);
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
        x.font = `600 ${26 * s}px "IBM Plex Sans Condensed", sans-serif`; x.fillStyle = G; x.textAlign = 'left'; x.textBaseline = 'top'; x.fillText('Aan: de börgemeister van Baek', -lw / 2 + 40 * s, -lh / 2 + 34 * s);
        const f = fit(x, st.post || 'En ’t bès verkleide kindj is…', lw * 0.84, lh * 0.62, h * 0.11);
        f.L.forEach((l, i) => slab(x, l, 0, (i - (f.L.length - 1) / 2) * f.size * 1.08 + lh * 0.05, f.size, R, { depth: 0.05 }));
      }
      x.restore();
      if (big >= 1) { burst(x, w, h, t, st.t0 + 3000, 70, 0, h, -1.0, 61); burst(x, w, h, t, st.t0 + 3000, 70, w, h, -Math.PI + 1.0, 62); }
    }
  };

  /* ===== 3. prins-onthulling: kluisdeur zwaait open, goud licht, naam letter voor letter, kroon, vuurwerk ===== */
  SC.onthul = (x, w, h, t, st, u) => {
    const s = h / 1080, sec = t / 1000, cx = w / 2, cy = h * 0.5, dw = h * 0.62, dh = h * 0.72;
    const open = eOut(seg(u, 1.6, 2.6)), glow = seg(u, 1.6, 2.8);
    /* gouden gloed uit de kluis */
    if (glow > 0) {
      const g = x.createRadialGradient(cx, cy, 10 * s, cx, cy, Math.hypot(w, h) * 0.6 * glow);
      g.addColorStop(0, 'rgba(255,236,160,.95)'); g.addColorStop(0.35, 'rgba(242,182,50,.45)'); g.addColorStop(1, 'rgba(242,182,50,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      rays(x, cx, cy, Math.hypot(w, h), t, 28, 'rgba(242,182,50,.3)', glow);
    }
    if (open < 1) {
      const shake = u < 1.6 ? Math.sin(sec * 60) * 3 * s * seg(u, 0.8, 1.6) : 0;
      x.save(); x.translate(cx - dw / 2 + shake, cy - dh / 2);
      x.fillStyle = '#4a4744'; x.fillRect(-20 * s, -20 * s, dw + 40 * s, dh + 40 * s); // kozijn
      x.fillStyle = '#1a1208'; x.fillRect(0, 0, dw, dh); // binnenkant
      x.scale(1 - open, 1); // deur draait open (scharnier links)
      const g = x.createLinearGradient(0, 0, dw, dh); g.addColorStop(0, '#bdb8ad'); g.addColorStop(1, '#8e8a82'); x.fillStyle = g; x.fillRect(0, 0, dw, dh);
      x.lineWidth = 8 * s; x.strokeStyle = '#6e6a63'; x.strokeRect(24 * s, 24 * s, dw - 48 * s, dh - 48 * s);
      for (const [a, b] of [[40, 40], [dw / s - 40, 40], [40, dh / s - 40], [dw / s - 40, dh / s - 40]]) { x.fillStyle = '#6e6a63'; x.beginPath(); x.arc(a * s, b * s, 10 * s, 0, 7); x.fill(); }
      x.save(); x.translate(dw / 2, dh / 2); x.rotate(eOut(seg(u, 0.2, 1.5)) * Math.PI * 3);
      x.strokeStyle = '#4a4744'; x.lineWidth = 16 * s; x.beginPath(); x.arc(0, 0, dw * 0.22, 0, 7); x.stroke();
      for (let i = 0; i < 4; i++) { x.rotate(Math.PI / 2); x.fillRect(-7 * s, 0, 14 * s, dw * 0.3); x.beginPath(); x.arc(0, dw * 0.3, 16 * s, 0, 7); x.fillStyle = '#4a4744'; x.fill(); }
      x.fillStyle = GOLD; x.beginPath(); x.arc(0, 0, 30 * s, 0, 7); x.fill(); x.restore();
      x.restore();
      x.save(); x.globalAlpha = 1 - seg(u, 1.4, 1.8); x.font = `700 ${46 * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${8 * s}px`; x.fillStyle = G; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('EN DE NUJE ' + String(st.ptitle || 'Jeugprins').toUpperCase() + ' IS…', w / 2, h * 0.07); x.restore();
    }
    if (u < 2.4) return;
    const v = u - 2.4;
    const a1 = eOut(seg(v, 0, 0.4)); if (a1 > 0) { x.save(); x.globalAlpha = a1; x.font = `700 ${50 * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${10 * s}px`; x.fillStyle = G; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('OS NUJE ' + String(st.ptitle || 'Jeugprins').toUpperCase(), w / 2, h * 0.36); x.restore(); }
    /* naam letter voor letter */
    const name = st.pname || 'Naam', f = fit(x, name, w * 0.88, h * 0.26, h * 0.22), size = f.size, line = f.L.join(' ');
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
      x.save(); x.translate(w / 2, lerp(-h * 0.2, h * 0.17, ck) + Math.sin(sec * 2) * 6 * s); const cw = 240 * s, ch = 150 * s;
      x.fillStyle = GOLD; x.strokeStyle = '#9c6a0a'; x.lineWidth = 7 * s; x.lineJoin = 'round';
      x.beginPath(); x.moveTo(-cw / 2, ch / 2); x.lineTo(-cw / 2, -ch * 0.25); x.lineTo(-cw / 4, ch * 0.08); x.lineTo(0, -ch / 2); x.lineTo(cw / 4, ch * 0.08); x.lineTo(cw / 2, -ch * 0.25); x.lineTo(cw / 2, ch / 2); x.closePath(); x.fill(); x.stroke();
      [[-cw / 2, -ch * 0.25], [0, -ch / 2], [cw / 2, -ch * 0.25]].forEach(([a, b]) => { x.fillStyle = R; x.beginPath(); x.arc(a, b, 15 * s, 0, 7); x.fill(); x.stroke(); });
      x.restore();
    }
    if (v > done) { fireworks(x, w, h, t, seg(v, done, done + 0.5)); for (let i = 0; i < 3; i++) { const tb = st.t0 + (2.4 + done + i * 1.4) * 1000; burst(x, w, h, t, tb, 80, 0, h, -1.0, 70 + i, true); burst(x, w, h, t, tb, 80, w, h, -Math.PI + 1.0, 75 + i, true); } }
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
    x.fillText(st.lvl == null ? 'Doe de microfoon aan op de regie' : lv > 0.85 ? 'WAUW! Nog harder!' : lv > 0.5 ? 'Harder!' : 'Klappe mer!', w / 2, h * 0.93); x.restore();
    if (lv > 0.85) rain(x, w, h, t, 40, true);
  };

  /* ===== 8. videobel met Den Haag ===== */
  SC.videobel = (x, w, h, t, st, u) => {
    const s = h / 1080, sec = t / 1000, ring = 3.2, who = st.caller || 'Minister Christine Le Duc', sub = st.csub || 'Ministerie van Vastelaovend-zaken · Den Haag';
    const ini = who.replace(/^(minister|burgemeester|mw\.?|dhr\.?)\s+/i, '').split(/\s+/).map((p) => p[0]).filter(Boolean).slice(0, 3).join('').toUpperCase();
    const cw = lerp(w * 0.34, w * 0.8, eOut(seg(u, ring, ring + 0.5))), ch = lerp(h * 0.78, h * 0.8, eOut(seg(u, ring, ring + 0.5))), cx = w / 2, cy = h * 0.5;
    const k = eBack(seg(u, 0, 0.5));
    x.save(); x.translate(cx, cy); x.scale(k, k);
    x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 40 * s; x.fillStyle = '#1d2330'; rrect(x, -cw / 2, -ch / 2, cw, ch, 34 * s); x.fill(); x.shadowColor = 'transparent';
    if (u < ring) {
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
      const v = u - ring, vw = cw - 40 * s, vh = ch - 130 * s, vx = -vw / 2, vy = -ch / 2 + 90 * s;
      x.fillStyle = '#e8edf5'; x.font = `700 ${34 * s}px "IBM Plex Sans Condensed", sans-serif`; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(who, -cw / 2 + 36 * s, -ch / 2 + 46 * s, cw * 0.5);
      const tm = Math.floor(v), tt = `${String(Math.floor(tm / 60)).padStart(2, '0')}:${String(tm % 60).padStart(2, '0')}`;
      x.textAlign = 'right'; x.fillStyle = '#aab3c5'; x.fillText(tt, cw / 2 - 150 * s, -ch / 2 + 46 * s);
      x.fillStyle = '#e53935'; x.globalAlpha = Math.sin(sec * 5) > -0.3 ? 1 : 0.3; x.beginPath(); x.arc(cw / 2 - 110 * s, -ch / 2 + 46 * s, 10 * s, 0, 7); x.fill(); x.globalAlpha = 1; x.fillStyle = '#e8edf5'; x.font = `700 ${26 * s}px "IBM Plex Sans Condensed", sans-serif`; x.textAlign = 'left'; x.fillText('REC', cw / 2 - 92 * s, -ch / 2 + 47 * s);
      for (let i = 0; i < 4; i++) { x.fillStyle = i < 3 + (Math.sin(sec) > 0 ? 1 : 0) ? '#7ad3a0' : '#445'; x.fillRect(-cw / 2 + cw * 0.55 + i * 12 * s, -ch / 2 + 56 * s - i * 7 * s, 8 * s, 8 * s + i * 7 * s); }
      x.save(); rrect(x, vx, vy, vw, vh, 20 * s); x.clip();
      const feed = window.ZaalAnim && window.ZaalAnim.feed ? window.ZaalAnim.feed() : null;
      if (feed && (feed.videoWidth || feed.naturalWidth)) { const fw = feed.videoWidth || feed.naturalWidth, fh = feed.videoHeight || feed.naturalHeight, r = Math.max(vw / fw, vh / fh); x.drawImage(feed, vx + (vw - fw * r) / 2, vy + (vh - fh * r) / 2, fw * r, fh * r); }
      else {
        const g = x.createLinearGradient(0, vy, 0, vy + vh); g.addColorStop(0, '#d9e2ec'); g.addColorStop(1, '#b9c6d6'); x.fillStyle = g; x.fillRect(vx, vy, vw, vh);
        x.save(); x.translate(vx, vy); x.globalAlpha = 0.5; sil2(x, vw, vh, 'denhaag', '#33506e', 1, 0, false); x.restore();
        const bob = Math.sin(sec * 1.4) * 6 * s; x.fillStyle = '#c0402a'; x.beginPath(); x.ellipse(0, vy + vh + 40 * s, 190 * s, 230 * s, 0, Math.PI, 0); x.fill();
        x.fillStyle = '#f2c9a5'; x.beginPath(); x.arc(0, vy + vh * 0.48 + bob, 90 * s, 0, 7); x.fill(); x.fillStyle = '#5a3a22'; x.beginPath(); x.arc(0, vy + vh * 0.44 + bob, 96 * s, Math.PI * 1.05, Math.PI * 1.95); x.fill();
        x.fillStyle = INK; x.beginPath(); x.arc(-30 * s, vy + vh * 0.47 + bob, 8 * s, 0, 7); x.arc(30 * s, vy + vh * 0.47 + bob, 8 * s, 0, 7); x.fill();
        const talk = Math.abs(Math.sin(sec * 9)) * (Math.sin(sec * 1.7) > 0 ? 1 : 0.2); x.fillStyle = '#7a2418'; x.beginPath(); x.ellipse(0, vy + vh * 0.55 + bob, 22 * s, 6 * s + talk * 12 * s, 0, 0, 7); x.fill();
      }
      /* rijkslogo linksboven in beeld */
      { const LH = 150 * s, lw0 = rijk(x, 0, 0, LH, INK, undefined, true); x.fillStyle = 'rgba(255,255,255,.92)'; rrect(x, vx + 24 * s, vy, lw0 + 44 * s, LH + 18 * s, 10 * s); x.fill(); rijk(x, vx + 46 * s, vy, LH, INK); }
      /* eigen beeld rechtsonder: Baek */
      const pw = vw * 0.22, ph = pw * 9 / 16, px = vx + vw - pw - 20 * s, py = vy + vh - ph - 20 * s;
      x.fillStyle = '#f3e7c4'; rrect(x, px, py, pw, ph, 12 * s); x.fill(); x.save(); x.beginPath(); rrect(x, px, py, pw, ph, 12 * s); x.clip(); x.translate(px, py); sil2(x, pw, ph, 4, '#24492e', 0.6, 0, false); x.restore();
      x.fillStyle = '#fff'; x.font = `700 ${22 * s}px "IBM Plex Sans Condensed", sans-serif`; x.textAlign = 'left'; x.fillText('Burgemeester · Baek', px + 12 * s, py + 18 * s);
      x.restore();
      x.fillStyle = '#e53935'; x.beginPath(); x.arc(0, ch / 2 - 22 * s, 0, 0, 7); x.fill();
    }
    x.restore();
  };

  /* ===== 9. aftiteling ===== */
  const CREDITS = 'JEUGZITTING 2027\nVastelaovend blif van os\n\nPresentatore:\nRalph Huntjens – Burgemeester Gullit\nNoor Wishaupt – Minister Christine Le Duc\nFinn Rutten – Freddy Flits\nEsmee – Sofie Sensatie\n\nPaparazzi:\nBink en Senn\nDe Jeugraad\n\nActs:\nValkenburg – Auw wieverbal\nVenlo – Boerenbruiloft\nSittard – Appelsienesjmiete\nMaastricht – Zaate hermenie\nBaek – Leechstoet\n\nMerci aan:\nElmar & Co\nAlle awwers en verzorgers\nAlle vriewilligers\n\nALLEWIEL!';
  SC.aftiteling = (x, w, h, t, st, u) => {
    const s = h / 1080, lines = String(st.credits || CREDITS).split('\n'), sp = 70 * s;
    const items = []; let y = 0;
    for (const raw of lines) {
      const l = raw.trim();
      if (!l) { y += 50 * s; continue; }
      if (/:$/.test(l)) { y += 20 * s; items.push({ k: 'h', l: l.slice(0, -1).toUpperCase(), y }); y += 64 * s; }
      else if (l === l.toUpperCase() && /[A-Z]{3}/.test(l)) { items.push({ k: 'b', l, y: y + 60 * s }); y += 150 * s; }
      else { items.push({ k: 'n', l, y }); y += 70 * s; }
    }
    const total = y + h, off = ((u * sp) % (total + h * 0.2)) - h * 0.05;
    for (const it of items) {
      const py = h - off + it.y; if (py < -120 * s || py > h + 120 * s) continue;
      if (it.k === 'h') { x.save(); x.font = `700 ${34 * s}px "IBM Plex Sans Condensed", sans-serif`; x.letterSpacing = `${8 * s}px`; x.fillStyle = G; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(it.l, w / 2, py); x.restore(); }
      else if (it.k === 'b') slab(x, it.l, w / 2, py, h * 0.11, R, { max: w * 0.85, depth: 0.05 });
      else { x.save(); x.font = font(50 * s); x.fillStyle = INK; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(it.l, w / 2, py, w * 0.86); x.restore(); }
    }
    /* zacht weg boven en onder */
    for (const [a, b] of [[0, h * 0.16], [h, h * 0.84]]) { const g = x.createLinearGradient(0, a, 0, b); g.addColorStop(0, 'rgba(251,240,220,1)'); g.addColorStop(1, 'rgba(251,240,220,0)'); x.fillStyle = g; x.fillRect(0, Math.min(a, b), w, Math.abs(b - a)); }
  };
  function scene(x, w, h, t, st, name, t0) {
    const fn = SC[name] || SC.logo, u = (t - t0) / 1000;
    bg(x, w, h, t);
    if (DECOR[name]) { x.save(); try { DECOR[name](x, w, h, t, u); } catch (e) { /* decor mag nooit de animatie breken */ } x.restore(); }
    x.save(); fn(x, w, h, t, { ...st, t0 }, u); x.restore();
  }
  /** teken de huidige scène (met overvloeier van de vorige) */
  function draw(x, w, h, t, st) {
    st = st || {};
    if (st.scene !== 'intro' && st.prev !== 'intro') stopIntro();
    else if (st.scene !== 'intro' && (t - (st.t0 || 0)) > 450) stopIntro();
    const tc = st.t0 || 0, fade = (t - tc) / 450;
    if (st.prev && fade < 1) {
      scene(x, w, h, t, st, st.prev, st.prevT0 || 0);
      x.save(); x.globalAlpha = clamp(fade, 0, 1); scene(x, w, h, t, st, st.scene, tc); x.restore();
    } else scene(x, w, h, t, st, st.scene, tc);
  }
  window.ZaalAnim = { draw, SCENES, LOCS, ready, stopIntro, CREDITS, feed: null };
})();
