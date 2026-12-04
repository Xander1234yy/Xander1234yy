/* Regiebank – live videomixer in de browser */
{
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const W = 1280, H = 720, PW = 640, PH = 360, N = 8;

/* ---------- state ---------- */
const TYPES = { none: 'Leeg', camera: 'Camera', video: 'Videobestand', image: 'Afbeelding', color: 'Kleur', bars: 'Testbeeld', demo: 'Demobeeld' };
const defInputs = () => [
  { name: 'Cam 1', type: 'camera' }, { name: 'Demo A', type: 'demo' }, { name: 'Demo B', type: 'demo' },
  { name: 'Blauw', type: 'color', color: '#1e4fd8' }, { name: 'In 5' }, { name: 'In 6' }, { name: 'In 7' }, { name: 'In 8' },
].map((o, i) => ({ type: 'none', color: '#202020', fit: 'cover', deviceId: '', loop: true, startOnAir: false, ...o, i }));

const S = {
  inputs: defInputs(),
  pgm: 1, pvw: 2, prog: 0, auto: false, tFromTop: true,
  trans: { style: 'mix', wipe: 'h', dip: '#000000', rate: 1 },
  ftb: { on: false, a: 0 },
  key: { on: false, a: 0, src: 0, mode: 'pip', size: 0.33, x: 0.62, y: -0.55, border: 4, bcolor: '#ffffff', kcolor: '#00ff00', sim: 0.18, smooth: 0.10, spill: 0.5 },
  dsk1: { on: false, a: 0, name: 'Jan Jansen', sub: 'Presentator', accent: '#ff3b30', pos: 'left' },
  dsk2: { on: false, a: 0, corner: 'tr', size: 0.14, opacity: 0.9 },
  audio: { master: 0, monitor: true, mic: { on: false, db: 0, mute: false, afv: false, deviceId: '' }, ch: {} },
};
const live = { src: [], logo: null, ac: null, nodes: {}, recorder: null, recStart: 0, recs: [], devices: [] };

function save() {
  try {
    const keep = (o, ks) => Object.fromEntries(ks.map((k) => [k, o[k]]));
    localStorage.setItem('regiebank', JSON.stringify({
      inputs: S.inputs.map((x) => keep(x, ['name', 'type', 'color', 'fit', 'deviceId', 'loop', 'startOnAir'])),
      trans: S.trans,
      key: keep(S.key, ['src', 'mode', 'size', 'x', 'y', 'border', 'bcolor', 'kcolor', 'sim', 'smooth', 'spill']),
      dsk1: keep(S.dsk1, ['name', 'sub', 'accent', 'pos']), dsk2: keep(S.dsk2, ['corner', 'size', 'opacity']),
      audio: { master: S.audio.master, monitor: S.audio.monitor, mic: { ...S.audio.mic, on: false }, ch: S.audio.ch },
    }));
  } catch (e) { /* opslag niet beschikbaar */ }
}
function load() {
  try {
    const d = JSON.parse(localStorage.getItem('regiebank') || 'null');
    if (!d) return;
    d.inputs?.forEach((x, i) => {
      if (!S.inputs[i]) return;
      // bestanden komen niet terug na herladen
      if (x.type === 'video' || x.type === 'image') x.type = 'none';
      Object.assign(S.inputs[i], x);
    });
    Object.assign(S.trans, d.trans); Object.assign(S.key, d.key);
    Object.assign(S.dsk1, d.dsk1); Object.assign(S.dsk2, d.dsk2);
    if (d.audio) { S.audio.master = d.audio.master ?? 0; S.audio.monitor = d.audio.monitor ?? true; Object.assign(S.audio.mic, d.audio.mic); S.audio.ch = d.audio.ch || {}; }
  } catch (e) { /* negeren */ }
}

/* ---------- canvases ---------- */
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const pgmC = mk(W, H), pgmX = pgmC.getContext('2d');
const pvwC = mk(PW, PH), pvwX = pvwC.getContext('2d');
const keyC = mk(480, 270), keyX = keyC.getContext('2d', { willReadFrequently: true });
const mv = $('#mv'), mvX = mv.getContext('2d');
const fsC = $('#fsCanvas'), fsX = fsC.getContext('2d');
fsC.width = W; fsC.height = H;
// Safari levert pas frames aan captureStream als het canvas in het document staat
pgmC.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:0.01;pointer-events:none';
document.body.appendChild(pgmC);

/* ---------- sources ---------- */
function stopSource(i) {
  const s = live.src[i];
  if (!s) return;
  s.stream?.getTracks().forEach((t) => t.stop());
  if (s.el && s.el.tagName === 'VIDEO') { s.el.pause(); }
  if (s.url) URL.revokeObjectURL(s.url);
  disconnectChannel(i);
  live.src[i] = null;
}
async function startCamera(i) {
  stopSource(i);
  const inp = S.inputs[i];
  const video = Object.assign(document.createElement('video'), { muted: true, playsInline: true, autoplay: true });
  video.setAttribute('playsinline', '');
  live.src[i] = { el: video, status: 'Camera starten…' };
  try {
    const vc = { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } };
    if (inp.deviceId) vc.deviceId = { exact: inp.deviceId };
    else vc.facingMode = i % 2 ? 'environment' : 'user';
    const stream = await navigator.mediaDevices.getUserMedia({ video: vc, audio: false });
    if (S.inputs[i].type !== 'camera') { stream.getTracks().forEach((t) => t.stop()); return; }
    video.srcObject = stream;
    await video.play().catch(() => {});
    live.src[i] = { el: video, stream, status: '' };
    const tr = stream.getVideoTracks()[0];
    tr.addEventListener('ended', () => { if (live.src[i]) live.src[i].status = 'Camera gestopt'; });
    tr.addEventListener('mute', () => { if (live.src[i]) live.src[i].status = 'Camera gepauzeerd door iPadOS'; });
    tr.addEventListener('unmute', () => { if (live.src[i]) live.src[i].status = ''; });
    await listDevices();
  } catch (e) {
    live.src[i] = { status: e.name === 'NotAllowedError' ? 'Geen toegang tot camera' : 'Camera niet beschikbaar' };
    toast(`Ingang ${i + 1}: ${live.src[i].status}`);
  }
  renderInputs();
}
function loadVideoFile(i, file) {
  stopSource(i);
  const url = URL.createObjectURL(file);
  const v = Object.assign(document.createElement('video'), { src: url, playsInline: true, loop: S.inputs[i].loop, preload: 'auto' });
  v.setAttribute('playsinline', '');
  live.src[i] = { el: v, url, file: file.name, status: '' };
  connectChannel(i, v);
  v.play().catch(() => {});
  if (!S.inputs[i].name || /^In \d$/.test(S.inputs[i].name)) S.inputs[i].name = file.name.replace(/\.[^.]+$/, '').slice(0, 14);
  renderAll();
}
function loadImage(file, cb) {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => cb(img, url);
  img.onerror = () => toast('Afbeelding kon niet geladen worden');
  img.src = url;
}
function setType(i, type) {
  stopSource(i);
  S.inputs[i].type = type;
  if (type === 'camera') startCamera(i);
  renderAll(); save();
}
async function listDevices() {
  try {
    const d = await navigator.mediaDevices.enumerateDevices();
    live.devices = d;
  } catch (e) { live.devices = []; }
}

/* ---------- drawing sources ---------- */
function fitRect(sw, sh, w, h, fit) {
  if (fit === 'fill' || !sw || !sh) return [0, 0, w, h];
  const r = fit === 'cover' ? Math.max(w / sw, h / sh) : Math.min(w / sw, h / sh);
  const dw = sw * r, dh = sh * r;
  return [(w - dw) / 2, (h - dh) / 2, dw, dh];
}
const BARS = ['#c0c0c0', '#c0c000', '#00c0c0', '#00c000', '#c000c0', '#c00000', '#0000c0'];
function drawBars(x, w, h) {
  const bw = w / 7;
  BARS.forEach((c, k) => { x.fillStyle = c; x.fillRect(k * bw, 0, bw + 1, h * 0.75); });
  const low = ['#0000c0', '#111', '#c000c0', '#111', '#00c0c0', '#111', '#c0c0c0'];
  low.forEach((c, k) => { x.fillStyle = c; x.fillRect(k * bw, h * 0.75, bw + 1, h * 0.08); });
  x.fillStyle = '#00214c'; x.fillRect(0, h * 0.83, w * 0.18, h);
  x.fillStyle = '#fff'; x.fillRect(w * 0.18, h * 0.83, w * 0.18, h);
  x.fillStyle = '#32006a'; x.fillRect(w * 0.36, h * 0.83, w * 0.18, h);
  x.fillStyle = '#131313'; x.fillRect(w * 0.54, h * 0.83, w, h);
}
function drawDemo(x, i, w, h, t) {
  const hue = (i * 67 + t * 12) % 360;
  const g = x.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, `hsl(${hue},70%,32%)`); g.addColorStop(1, `hsl(${(hue + 60) % 360},70%,14%)`);
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  for (let k = 0; k < 5; k++) {
    const a = t * (0.4 + k * 0.13) + k * 1.7;
    x.fillStyle = `hsla(${(hue + k * 40) % 360},80%,60%,.35)`;
    x.beginPath(); x.arc(w * (0.5 + 0.38 * Math.cos(a)), h * (0.5 + 0.32 * Math.sin(a * 1.3)), h * (0.08 + k * 0.03), 0, 7); x.fill();
  }
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `700 ${Math.round(h * 0.16)}px "Barlow Condensed", sans-serif`;
  x.fillText(S.inputs[i].name || `Ingang ${i + 1}`, w / 2, h * 0.46);
  x.font = `500 ${Math.round(h * 0.06)}px Barlow, sans-serif`;
  const d = new Date();
  x.fillText(d.toLocaleTimeString('nl-NL'), w / 2, h * 0.62);
}
/** Teken bron src (0..7, 'black', 'bars') vol in rechthoek */
function drawSrc(x, src, w, h, t, forMv) {
  if (src === 'black') { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); return; }
  if (src === 'bars') { drawBars(x, w, h); return; }
  const inp = S.inputs[src], s = live.src[src];
  switch (inp.type) {
    case 'color': x.fillStyle = inp.color; x.fillRect(0, 0, w, h); return;
    case 'bars': drawBars(x, w, h); return;
    case 'demo': drawDemo(x, src, w, h, t); return;
    case 'image':
    case 'camera':
    case 'video': {
      x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
      const el = s?.el;
      const ok = el && (el.tagName === 'IMG' ? el.complete && el.naturalWidth : el.readyState >= 2);
      if (ok) {
        const sw = el.videoWidth || el.naturalWidth, sh = el.videoHeight || el.naturalHeight;
        const [dx, dy, dw, dh] = fitRect(sw, sh, w, h, inp.type === 'image' && inp.fit === 'cover' ? 'contain' : inp.fit);
        if (inp.type === 'camera' && inp.mirror) { x.save(); x.translate(w, 0); x.scale(-1, 1); x.drawImage(el, w - dx - dw, dy, dw, dh); x.restore(); }
        else x.drawImage(el, dx, dy, dw, dh);
      } else if (forMv) noSignal(x, w, h, s?.status || (inp.type === 'camera' ? 'Camera starten…' : 'Kies een bestand'));
      return;
    }
    default:
      x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
      if (forMv) noSignal(x, w, h, 'Geen signaal');
  }
}
function noSignal(x, w, h, msg) {
  x.fillStyle = '#6b7078'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `500 ${Math.max(10, Math.round(h * 0.09))}px Barlow, sans-serif`;
  x.fillText(msg, w / 2, h / 2);
}

/* ---------- transitions ---------- */
function drawAt(x, src, w, h, t, ox = 0, oy = 0) {
  x.save(); x.translate(ox, oy); drawSrc(x, src, w, h, t); x.restore();
}
function drawTransition(x, a, b, p, w, h, t) {
  const tr = S.trans;
  if (tr.style === 'mix') {
    drawSrc(x, a, w, h, t); x.globalAlpha = p; drawSrc(x, b, w, h, t); x.globalAlpha = 1;
  } else if (tr.style === 'dip') {
    drawSrc(x, p < 0.5 ? a : b, w, h, t);
    x.globalAlpha = p < 0.5 ? p * 2 : (1 - p) * 2; x.fillStyle = tr.dip; x.fillRect(0, 0, w, h); x.globalAlpha = 1;
  } else if (tr.style === 'push') {
    drawAt(x, a, w, h, t, -w * p, 0); drawAt(x, b, w, h, t, w * (1 - p), 0);
  } else {
    drawSrc(x, a, w, h, t);
    x.save(); x.beginPath();
    if (tr.wipe === 'h') x.rect(0, 0, w * p, h);
    else if (tr.wipe === 'v') x.rect(0, 0, w, h * p);
    else if (tr.wipe === 'circle') x.arc(w / 2, h / 2, Math.hypot(w, h) / 2 * p, 0, Math.PI * 2);
    else { const r = (w + h) / 2 * p * 1.05; x.moveTo(w / 2, h / 2 - r); x.lineTo(w / 2 + r, h / 2); x.lineTo(w / 2, h / 2 + r); x.lineTo(w / 2 - r, h / 2); x.closePath(); }
    x.clip(); drawSrc(x, b, w, h, t); x.restore();
  }
}

/* ---------- keyers ---------- */
function keyRect(w, h) {
  const k = S.key, kw = w * k.size, kh = h * k.size;
  const cx = w / 2 + k.x * (w - kw) / 2, cy = h / 2 + k.y * (h - kh) / 2;
  return [cx - kw / 2, cy - kh / 2, kw, kh];
}
function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function chroma(t) {
  const k = S.key, w = keyC.width, h = keyC.height;
  drawSrc(keyX, k.src, w, h, t);
  const img = keyX.getImageData(0, 0, w, h), d = img.data;
  const [kr, kg, kb] = hexRgb(k.kcolor);
  const kcb = -0.169 * kr - 0.331 * kg + 0.5 * kb, kcr = 0.5 * kr - 0.419 * kg - 0.081 * kb;
  const kl = Math.hypot(kcb, kcr) || 1;
  const sim = k.sim * 255, sm = Math.max(1, k.smooth * 255), spill = k.spill;
  const gDom = kg >= kr && kg >= kb, bDom = kb > kg && kb >= kr;
  for (let p = 0; p < d.length; p += 4) {
    const r = d[p], g = d[p + 1], b = d[p + 2];
    const cb = -0.169 * r - 0.331 * g + 0.5 * b, cr = 0.5 * r - 0.419 * g - 0.081 * b;
    const dist = Math.hypot(cb - kcb, cr - kcr);
    const a = clamp((dist - sim) / sm, 0, 1);
    d[p + 3] = a * 255;
    if (a > 0 && spill > 0 && (cb * kcb + cr * kcr) / kl > 0) {
      if (gDom) { const lim = (r + b) / 2; if (g > lim) d[p + 1] = g - (g - lim) * spill; }
      else if (bDom) { const lim = (r + g) / 2; if (b > lim) d[p + 2] = b - (b - lim) * spill; }
    }
  }
  keyX.putImageData(img, 0, 0);
}
function drawKey(x, w, h, t, a) {
  const k = S.key;
  if (a <= 0 || k.src == null) return;
  const [rx, ry, rw, rh] = keyRect(w, h);
  x.save(); x.globalAlpha = a;
  if (k.mode === 'chroma') {
    if (x === pgmX || !live.keyFrameDone) { chroma(t); live.keyFrameDone = true; }
    x.drawImage(keyC, rx, ry, rw, rh);
  } else {
    if (k.border > 0) { x.fillStyle = k.bcolor; x.fillRect(rx - k.border, ry - k.border, rw + k.border * 2, rh + k.border * 2); }
    x.beginPath(); x.rect(rx, ry, rw, rh); x.clip();
    x.translate(rx, ry); drawSrc(x, k.src, rw, rh, t);
  }
  x.restore();
}
function roundRect(x, X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
function drawTitle(x, w, h, a) {
  const d = S.dsk1;
  if (a <= 0 || (!d.name && !d.sub)) return;
  const s = w / 1280;
  x.save(); x.globalAlpha = a;
  x.font = `700 ${46 * s}px "Barlow Condensed", sans-serif`;
  const nw = x.measureText(d.name).width;
  x.font = `500 ${26 * s}px Barlow, sans-serif`;
  const sw = x.measureText(d.sub).width;
  const bw = Math.max(nw, sw) + 56 * s, bh = (d.sub ? 104 : 72) * s;
  const slide = (1 - a) * -40 * s;
  const bx = (d.pos === 'center' ? (w - bw) / 2 : d.pos === 'right' ? w - bw - 80 * s : 80 * s) + slide, by = h - bh - 70 * s;
  x.fillStyle = 'rgba(14,15,18,.86)'; roundRect(x, bx, by, bw, bh, 8 * s); x.fill();
  x.fillStyle = d.accent; x.fillRect(bx, by, 8 * s, bh);
  x.fillStyle = '#fff'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
  x.font = `700 ${46 * s}px "Barlow Condensed", sans-serif`; x.fillText(d.name, bx + 30 * s, by + 54 * s);
  if (d.sub) { x.fillStyle = '#cfd3d9'; x.font = `500 ${26 * s}px Barlow, sans-serif`; x.fillText(d.sub, bx + 30 * s, by + 88 * s); }
  x.restore();
}
function drawLogo(x, w, h, a) {
  const d = S.dsk2, img = live.logo;
  if (a <= 0 || !img) return;
  const lw = w * d.size, lh = lw * img.naturalHeight / img.naturalWidth, m = w * 0.03;
  const lx = d.corner.includes('l') ? m : w - lw - m, ly = d.corner.includes('t') ? m : h - lh - m;
  x.save(); x.globalAlpha = a * d.opacity; x.drawImage(img, lx, ly, lw, lh); x.restore();
}

/* ---------- compose ---------- */
function compose(x, w, h, t, isPgm) {
  if (isPgm) {
    if (S.prog > 0) drawTransition(x, S.pgm, S.pvw, S.prog, w, h, t);
    else drawSrc(x, S.pgm, w, h, t);
  } else drawSrc(x, S.pvw, w, h, t);
  drawKey(x, w, h, t, isPgm ? S.key.a : (S.key.on ? 1 : 0));
  drawLogo(x, w, h, isPgm ? S.dsk2.a : (S.dsk2.on ? 1 : 0));
  drawTitle(x, w, h, isPgm ? S.dsk1.a : (S.dsk1.on ? 1 : 0));
  if (isPgm && S.ftb.a > 0) { x.globalAlpha = S.ftb.a; x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.globalAlpha = 1; }
}

/* ---------- multiview ---------- */
let mvLayout = [];
function sizeMv() {
  const r = mv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
  mv.width = Math.round(r.width * dpr); mv.height = Math.round(r.height * dpr);
  const w = mv.width, bh = w / 2 * 9 / 16, sw = w / 4, sh = sw * 9 / 16;
  mvLayout = [{ id: 'pvw', x: 0, y: 0, w: w / 2, h: bh }, { id: 'pgm', x: w / 2, y: 0, w: w / 2, h: bh }];
  for (let i = 0; i < N; i++) mvLayout.push({ id: i, x: (i % 4) * sw, y: bh + Math.floor(i / 4) * sh, w: sw, h: sh });
}
const mvRO = new ResizeObserver(sizeMv); mvRO.observe(mv);
function label(x, txt, cx, by, size, bg) {
  x.font = `600 ${size}px "Barlow Condensed", sans-serif`;
  const tw = x.measureText(txt).width + size;
  x.fillStyle = bg || 'rgba(0,0,0,.65)'; x.fillRect(cx - tw / 2, by - size * 1.5, tw, size * 1.4);
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, cx, by - size * 0.8);
}
function drawMv(t) {
  const x = mvX, w = mv.width;
  if (!w) return;
  x.fillStyle = '#000'; x.fillRect(0, 0, mv.width, mv.height);
  const ls = Math.max(10, Math.round(w / 70));
  for (const c of mvLayout) {
    x.save(); x.translate(c.x, c.y);
    if (c.id === 'pvw') x.drawImage(pvwC, 0, 0, c.w, c.h);
    else if (c.id === 'pgm') x.drawImage(pgmC, 0, 0, c.w, c.h);
    else { x.beginPath(); x.rect(0, 0, c.w, c.h); x.clip(); drawSrc(x, c.id, c.w, c.h, t, true); }
    x.restore();
    const onPgm = c.id === 'pgm' || c.id === S.pgm || (S.prog > 0 && c.id === S.pvw) || (S.key.a > 0 && c.id === S.key.src);
    const onPvw = c.id === 'pvw' || (c.id === S.pvw && !onPgm);
    const lw = Math.max(2, w / 400);
    x.lineWidth = lw; x.strokeStyle = onPgm ? '#ff3b30' : onPvw ? '#22d36b' : '#2a2c30';
    x.strokeRect(c.x + lw / 2, c.y + lw / 2, c.w - lw, c.h - lw);
    const name = c.id === 'pvw' ? 'Preview' : c.id === 'pgm' ? 'Programma' : `${c.id + 1}  ${S.inputs[c.id].name}`;
    label(x, name, c.x + c.w / 2, c.y + c.h - 4, c.id === 'pvw' || c.id === 'pgm' ? ls * 1.2 : ls, onPgm && typeof c.id === 'number' ? 'rgba(255,59,48,.85)' : onPvw && typeof c.id === 'number' ? 'rgba(20,150,70,.85)' : null);
  }
  if (live.recorder) { x.fillStyle = '#ff3b30'; x.beginPath(); x.arc(w - ls * 1.5, ls * 1.5, ls * 0.6, 0, 7); x.fill(); }
}
mv.addEventListener('click', (e) => {
  const r = mv.getBoundingClientRect(), sx = mv.width / r.width;
  const px = (e.clientX - r.left) * sx, py = (e.clientY - r.top) * sx;
  const c = mvLayout.find((c) => typeof c.id === 'number' && px >= c.x && px < c.x + c.w && py >= c.y && py < c.y + c.h);
  if (c) setPvw(c.id);
});

/* ---------- switching ---------- */
const srcKey = (s) => (typeof s === 'number' ? s : s);
function onAirStart(src) {
  if (typeof src !== 'number') return;
  const inp = S.inputs[src], el = live.src[src]?.el;
  if (inp.type === 'video' && el && inp.startOnAir) { el.currentTime = 0; el.play().catch(() => {}); }
}
function setPvw(src) { if (S.prog > 0) return; S.pvw = srcKey(src); renderBuses(); }
function setPgm(src) { S.prog = 0; S.auto = false; S.pgm = srcKey(src); onAirStart(S.pgm); renderBuses(); updateTbar(); }
function cut() {
  const a = S.pgm; S.pgm = S.pvw; S.pvw = a; S.prog = 0; S.auto = false;
  onAirStart(S.pgm); renderBuses(); updateTbar();
}
function finishTrans() {
  const a = S.pgm; S.pgm = S.pvw; S.pvw = a; S.prog = 0; S.auto = false;
  S.tFromTop = !S.tFromTop; renderBuses(); updateTbar();
}
function auto() {
  if (S.auto) return;
  if (S.prog === 0) onAirStart(S.pvw);
  S.auto = true; $('#autoBtn').classList.add('lit');
}
function toggleFtb() { S.ftb.on = !S.ftb.on; }
function toggleKeyer(k) { S[k].on = !S[k].on; renderKeys(); }

/* ---------- T-bar ---------- */
const tbar = $('#tbar'), thandle = $('.thandle', tbar);
function updateTbar() {
  const p = S.prog, pos = S.tFromTop ? p : 1 - p;
  const r = tbar.clientHeight - thandle.offsetHeight;
  thandle.style.top = `${pos * r}px`;
  tbar.setAttribute('aria-valuenow', Math.round(p * 100));
  $('#autoBtn').classList.toggle('lit', S.auto);
}
let tbDrag = null;
function tbarMove(e) {
  const r = tbar.getBoundingClientRect(), range = r.height - thandle.offsetHeight;
  const pos0 = S.tFromTop ? tbDrag.p : 1 - tbDrag.p;
  const pos = clamp(pos0 + (e.clientY - tbDrag.y) / range, 0, 1);
  const p = S.tFromTop ? pos : 1 - pos;
  if (S.prog === 0 && p > 0) onAirStart(S.pvw);
  S.auto = false; S.prog = p;
  if (p >= 0.999) { tbDrag = null; finishTrans(); } else updateTbar();
}
tbar.addEventListener('pointerdown', (e) => { tbar.setPointerCapture(e.pointerId); S.auto = false; tbDrag = { y: e.clientY, p: S.prog }; updateTbar(); });
tbar.addEventListener('pointermove', (e) => { if (tbDrag) tbarMove(e); });
tbar.addEventListener('pointerup', () => { tbDrag = null; });
tbar.addEventListener('pointercancel', () => { tbDrag = null; });
tbar.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    const d = (e.key === 'ArrowDown') === S.tFromTop ? 0.1 : -0.1;
    S.prog = clamp(S.prog + d, 0, 1); if (S.prog >= 0.999) finishTrans(); else updateTbar();
  }
});
const tbRO = new ResizeObserver(updateTbar); tbRO.observe(tbar);

/* ---------- audio ---------- */
const dbToGain = (db) => (db <= -60 ? 0 : 10 ** (db / 20));
function ensureAudio() {
  if (live.ac) { if (live.ac.state === 'suspended') live.ac.resume(); return live.ac; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  const ac = new AC();
  const master = ac.createGain(), an = ac.createAnalyser(), mon = ac.createGain();
  an.fftSize = 1024;
  const dest = ac.createMediaStreamDestination();
  master.connect(an); master.connect(mon); mon.connect(ac.destination); master.connect(dest);
  live.ac = ac; live.nodes.master = { gain: master, an, mon, dest };
  applyAudio();
  return ac;
}
function mkChain(src) {
  const ac = live.ac, fader = ac.createGain(), afv = ac.createGain(), an = ac.createAnalyser();
  an.fftSize = 1024;
  src.connect(fader); fader.connect(afv); afv.connect(an); an.connect(live.nodes.master.gain);
  return { src, fader, afv, an };
}
function connectChannel(i, el) {
  if (!ensureAudio()) return;
  try {
    live.nodes[i] = mkChain(live.ac.createMediaElementSource(el));
    S.audio.ch[i] = S.audio.ch[i] || { db: 0, mute: false, afv: true };
  } catch (e) { /* audio niet koppelbaar */ }
  applyAudio();
}
function disconnectChannel(i) {
  const n = live.nodes[i];
  if (!n) return;
  try { n.an.disconnect(); n.src.disconnect(); } catch (e) { /* al los */ }
  delete live.nodes[i];
}
async function setMic(on) {
  S.audio.mic.on = on;
  const old = live.nodes.mic;
  if (old) { old.stream.getTracks().forEach((t) => t.stop()); try { old.an.disconnect(); } catch (e) { /* */ } delete live.nodes.mic; }
  if (on && ensureAudio()) {
    try {
      const c = { echoCancellation: true, noiseSuppression: true };
      if (S.audio.mic.deviceId) c.deviceId = { exact: S.audio.mic.deviceId };
      const stream = await navigator.mediaDevices.getUserMedia({ audio: c });
      live.nodes.mic = { ...mkChain(live.ac.createMediaStreamSource(stream)), stream };
      await listDevices();
    } catch (e) { S.audio.mic.on = false; toast('Geen toegang tot de microfoon'); }
  }
  applyAudio(); renderAudio();
}
function onAirWeight(i) {
  let w = 0;
  if (S.pgm === i) w = Math.max(w, 1 - S.prog);
  if (S.prog > 0 && S.pvw === i) w = Math.max(w, S.prog);
  if (S.key.src === i) w = Math.max(w, S.key.a);
  return w * (1 - S.ftb.a);
}
function applyAudio() {
  const m = live.nodes.master;
  if (!m) return;
  const t = live.ac.currentTime;
  m.gain.gain.setTargetAtTime(dbToGain(S.audio.master), t, 0.02);
  m.mon.gain.setTargetAtTime(S.audio.monitor ? 1 : 0, t, 0.02);
  for (const k of Object.keys(live.nodes)) {
    if (k === 'master') continue;
    const n = live.nodes[k], c = k === 'mic' ? S.audio.mic : S.audio.ch[k];
    if (!c) continue;
    n.fader.gain.setTargetAtTime(c.mute ? 0 : dbToGain(c.db), t, 0.02);
    n.afv.gain.setTargetAtTime(c.afv && k !== 'mic' ? onAirWeight(+k) : 1, t, 0.03);
  }
}
const fbuf = new Float32Array(1024);
function level(an) {
  an.getFloatTimeDomainData(fbuf);
  let pk = 0; for (let k = 0; k < fbuf.length; k++) pk = Math.max(pk, Math.abs(fbuf[k]));
  const db = 20 * Math.log10(pk || 1e-6);
  return clamp((db + 60) / 60, 0, 1);
}
function updateMeters() {
  for (const m of $$('#audioList .meter i')) {
    const n = live.nodes[m.dataset.ch];
    m.style.width = n ? `${level(n.an) * 100}%` : '0%';
  }
}

/* ---------- recording ---------- */
function pickMime() {
  const opts = ['video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  return opts.find((m) => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || '';
}
function toggleRec() {
  if (live.recorder) { live.recorder.stop(); return; }
  if (!window.MediaRecorder || !pgmC.captureStream) { toast('Opnemen wordt niet ondersteund in deze browser'); return; }
  ensureAudio();
  const stream = pgmC.captureStream(30);
  live.nodes.master?.dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
  const mime = pickMime();
  let rec;
  try { rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 6e6 } : {}); }
  catch (e) { toast('Opname kon niet starten'); return; }
  const chunks = [];
  rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  rec.onstop = () => {
    const type = rec.mimeType || mime || 'video/webm';
    const blob = new Blob(chunks, { type });
    const ext = type.includes('mp4') ? 'mp4' : 'webm';
    const d = new Date(), pad = (n) => String(n).padStart(2, '0');
    const name = `regiebank-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}.${ext}`;
    live.recs.unshift({ name, blob, url: URL.createObjectURL(blob), dur: (Date.now() - live.recStart) / 1000 });
    live.recorder = null; $('#recBtn').classList.remove('on'); $('#recTime').textContent = 'REC';
    renderOut(); toast('Opname klaar. Bewaar hem bij Uitvoer.');
  };
  rec.start(1000);
  live.recorder = rec; live.recStart = Date.now();
  $('#recBtn').classList.add('on');
}
async function shareRec(r) {
  const file = new File([r.blob], r.name, { type: r.blob.type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: r.name }); } catch (e) { /* geannuleerd */ }
  } else toast('Delen kan hier niet; gebruik Downloaden.');
}
function still() {
  pgmC.toBlob((blob) => {
    if (!blob) return;
    const free = S.inputs.findIndex((x) => x.type === 'none');
    const i = free < 0 ? N - 1 : free;
    stopSource(i);
    const url = URL.createObjectURL(blob), img = new Image();
    img.onload = () => {
      S.inputs[i].type = 'image'; S.inputs[i].name = `Still ${i + 1}`; S.inputs[i].fit = 'contain';
      live.src[i] = { el: img, url, status: '' }; renderAll(); toast(`Still opgeslagen op ingang ${i + 1}`);
    };
    img.src = url;
  }, 'image/png');
}

/* ---------- fullscreen output ---------- */
function openFs() {
  const fs = $('#fs'); fs.hidden = false;
  const req = fs.requestFullscreen || fs.webkitRequestFullscreen;
  if (req) try { const p = req.call(fs); if (p && p.catch) p.catch(() => {}); } catch (e) { /* */ }
}
function closeFs() {
  $('#fs').hidden = true;
  const ex = document.exitFullscreen || document.webkitExitFullscreen;
  if ((document.fullscreenElement || document.webkitFullscreenElement) && ex) ex.call(document).catch?.(() => {});
}

/* ---------- UI: buses ---------- */
const busSrcs = () => [...Array(N).keys(), 'black', 'bars'];
const busName = (s) => (s === 'black' ? ['BLK', 'Zwart'] : s === 'bars' ? ['BARS', 'Testbeeld'] : [String(s + 1), S.inputs[s].name]);
function renderBuses() {
  for (const [id, cur] of [['pgmBus', S.pgm], ['pvwBus', S.pvw]]) {
    $('#' + id).innerHTML = busSrcs().map((s) => {
      const [a, b] = busName(s);
      return `<button class="bk ${s === cur ? (id === 'pgmBus' ? 'pgm' : 'pvw') : ''}" data-s="${s}">${esc(a)}<small>${esc(b)}</small></button>`;
    }).join('');
  }
  $('#onAir').classList.toggle('live', S.pgm !== 'black' && S.ftb.a < 1);
  $$('#inputList .num').forEach((n) => { const i = +n.dataset.i; n.className = `num ${i === S.pgm ? 'pgm' : i === S.pvw ? 'pvw' : ''}`; });
}
const parseSrc = (v) => (/^\d$/.test(v) ? +v : v);
$('#pgmBus').addEventListener('click', (e) => { const b = e.target.closest('.bk'); if (b) setPgm(parseSrc(b.dataset.s)); });
$('#pvwBus').addEventListener('click', (e) => { const b = e.target.closest('.bk'); if (b) setPvw(parseSrc(b.dataset.s)); });

const STYLES = [['mix', 'Mix'], ['dip', 'Dip'], ['wipe', 'Wipe'], ['push', 'Push']];
const RATES = [0.5, 1, 2];
function renderTransSel() {
  $('#styles').innerHTML = STYLES.map(([k, n]) => `<button data-st="${k}" class="${S.trans.style === k ? 'on' : ''}">${n}</button>`).join('');
  $('#rates').innerHTML = RATES.map((r) => `<button data-r="${r}" class="${S.trans.rate === r ? 'on' : ''}">${String(r).replace('.', ',')} s</button>`).join('');
}
$('#styles').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; S.trans.style = b.dataset.st; renderTransSel(); renderKeysPane(); save(); });
$('#rates').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; S.trans.rate = +b.dataset.r; renderTransSel(); save(); });
function renderKeys() { $$('.key').forEach((b) => b.classList.toggle('on', S[b.dataset.k].on)); }
$$('.key').forEach((b) => b.addEventListener('click', () => toggleKeyer(b.dataset.k)));
$('#cutBtn').addEventListener('click', cut);
$('#autoBtn').addEventListener('click', auto);
$('#ftbBtn').addEventListener('click', toggleFtb);
$('#recBtn').addEventListener('click', toggleRec);
$('#fullBtn').addEventListener('click', openFs);
$('#fsClose').addEventListener('click', closeFs);

/* ---------- UI: tabs ---------- */
$$('.tab').forEach((t) => t.addEventListener('click', () => {
  $$('.tab').forEach((x) => x.classList.toggle('on', x === t));
  $$('.pane').forEach((p) => p.classList.toggle('on', p.id === 'pane-' + t.dataset.tab));
  if (t.dataset.tab === 'audio') renderAudio();
  if (t.dataset.tab === 'out') renderOut();
}));

/* ---------- UI: inputs pane ---------- */
function inputCard(inp, i) {
  const s = live.src[i];
  const typeSel = `<select data-f="type">${Object.entries(TYPES).map(([k, n]) => `<option value="${k}" ${inp.type === k ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
  let extra = '';
  if (inp.type === 'camera') {
    const cams = live.devices.filter((d) => d.kind === 'videoinput');
    extra = `<div class="row"><label>Apparaat</label><select data-f="deviceId"><option value="">${i % 2 ? 'Achtercamera' : 'Voorcamera'} (standaard)</option>${cams.map((d, k) => `<option value="${esc(d.deviceId)}" ${inp.deviceId === d.deviceId ? 'selected' : ''}>${esc(d.label || 'Camera ' + (k + 1))}</option>`).join('')}</select></div>
      <div class="row"><label>Beeld</label>${fitSel(inp)}<button class="sbtn ${inp.mirror ? 'on' : ''}" data-act="mirror">Spiegel</button><button class="sbtn" data-act="restart">Herstart</button></div>`;
  } else if (inp.type === 'video') {
    extra = `<div class="row"><span class="sbtn file">Kies video<input type="file" accept="video/*" data-f="file"></span><span class="note">${esc(s?.file || 'Geen bestand')}</span></div>
      ${s?.el ? `<div class="row"><button class="sbtn" data-act="play">Afspelen</button><button class="sbtn" data-act="pause">Pauze</button><button class="sbtn" data-act="rewind">Naar begin</button></div>` : ''}
      <div class="row"><button class="sbtn ${inp.loop ? 'on' : ''}" data-act="loop">Herhalen</button><button class="sbtn ${inp.startOnAir ? 'on' : ''}" data-act="soa">Start bij live</button>${fitSel(inp)}</div>`;
  } else if (inp.type === 'image') {
    extra = `<div class="row"><span class="sbtn file">Kies afbeelding<input type="file" accept="image/*" data-f="img"></span>${fitSel(inp)}</div>`;
  } else if (inp.type === 'color') {
    extra = `<div class="row"><label>Kleur</label><input type="color" data-f="color" value="${esc(inp.color)}"></div>`;
  }
  const st = s?.status ? `<p class="note warn">${esc(s.status)}</p>` : '';
  return `<div class="card" data-i="${i}"><h3><span class="num" data-i="${i}">${i + 1}</span>${esc(TYPES[inp.type])}</h3>
    <div class="row"><label>Naam</label><input type="text" maxlength="16" data-f="name" value="${esc(inp.name)}"></div>
    <div class="row"><label>Bron</label>${typeSel}</div>${extra}${st}</div>`;
}
function fitSel(inp) {
  return `<select data-f="fit" style="flex:0 1 130px">${[['cover', 'Vullen'], ['contain', 'Passend'], ['fill', 'Uitrekken']].map(([k, n]) => `<option value="${k}" ${inp.fit === k ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
}
function renderInputs() {
  $('#inputList').innerHTML = `<p class="note">Tik op een ingang in de multiview om hem in preview te zetten. iPadOS laat meestal maar één camera tegelijk draaien; gebruik video's, afbeeldingen en kleuren voor de andere ingangen.</p>` + S.inputs.map(inputCard).join('');
  renderBuses();
}
const inputList = $('#inputList');
inputList.addEventListener('change', (e) => {
  const card = e.target.closest('.card'); if (!card) return;
  const i = +card.dataset.i, f = e.target.dataset.f, inp = S.inputs[i];
  if (f === 'type') return setType(i, e.target.value);
  if (f === 'deviceId') { inp.deviceId = e.target.value; startCamera(i); }
  if (f === 'fit') inp.fit = e.target.value;
  if (f === 'color') inp.color = e.target.value;
  if (f === 'file' && e.target.files[0]) loadVideoFile(i, e.target.files[0]);
  if (f === 'img' && e.target.files[0]) loadImage(e.target.files[0], (img, url) => { stopSource(i); live.src[i] = { el: img, url, status: '' }; renderInputs(); });
  save();
});
inputList.addEventListener('input', (e) => {
  const card = e.target.closest('.card'); if (!card) return;
  const i = +card.dataset.i;
  if (e.target.dataset.f === 'name') { S.inputs[i].name = e.target.value; renderBuses(); save(); }
  if (e.target.dataset.f === 'color') S.inputs[i].color = e.target.value;
});
inputList.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const i = +b.closest('.card').dataset.i, inp = S.inputs[i], el = live.src[i]?.el;
  const a = b.dataset.act;
  if (a === 'mirror') inp.mirror = !inp.mirror;
  if (a === 'restart') startCamera(i);
  if (a === 'play') el?.play().catch(() => {});
  if (a === 'pause') el?.pause();
  if (a === 'rewind' && el) el.currentTime = 0;
  if (a === 'loop') { inp.loop = !inp.loop; if (el) el.loop = inp.loop; }
  if (a === 'soa') inp.startOnAir = !inp.startOnAir;
  if (['mirror', 'loop', 'soa'].includes(a)) { b.classList.toggle('on'); save(); }
});

/* ---------- UI: audio pane ---------- */
function chRow(id, name, c, hasAfv) {
  return `<div class="card" data-ch="${id}"><h3>${esc(name)}</h3>
    <div class="row"><input type="range" min="-60" max="10" step="1" value="${c.db}" data-a="db" aria-label="Volume ${esc(name)}"><span class="val">${c.db <= -60 ? '−∞' : (c.db > 0 ? '+' : '') + c.db + ' dB'}</span></div>
    <div class="meter"><i data-ch="${id}"></i></div>
    <div class="row"><button class="sbtn red ${c.mute ? 'on' : ''}" data-a="mute">Dempen</button>${hasAfv ? `<button class="sbtn ${c.afv ? 'on' : ''}" data-a="afv" title="Audio volgt video">Volgt beeld</button>` : ''}</div></div>`;
}
function renderAudio() {
  const mics = live.devices.filter((d) => d.kind === 'audioinput');
  const m = S.audio.mic;
  let h = `<div class="card" data-ch="master"><h3>Master</h3>
    <div class="row"><input type="range" min="-60" max="10" step="1" value="${S.audio.master}" data-a="db" aria-label="Mastervolume"><span class="val">${S.audio.master <= -60 ? '−∞' : (S.audio.master > 0 ? '+' : '') + S.audio.master + ' dB'}</span></div>
    <div class="meter"><i data-ch="master"></i></div>
    <div class="row"><button class="sbtn ${S.audio.monitor ? 'on' : ''}" data-a="monitor">Meeluisteren</button></div>
    <p class="note">Meeluisteren speelt de mix af via speaker of koptelefoon. Zet het uit als je microfoon rondzingt.</p></div>`;
  h += `<div class="card" data-ch="mic"><h3>Microfoon</h3>
    <div class="row"><button class="sbtn ${m.on ? 'on' : ''}" data-a="micon">${m.on ? 'Aan' : 'Uit'}</button>
    <select data-a="micdev"><option value="">Standaard microfoon</option>${mics.map((d, k) => `<option value="${esc(d.deviceId)}" ${m.deviceId === d.deviceId ? 'selected' : ''}>${esc(d.label || 'Microfoon ' + (k + 1))}</option>`).join('')}</select></div>
    <div class="row"><input type="range" min="-60" max="10" step="1" value="${m.db}" data-a="db" aria-label="Volume microfoon"><span class="val">${m.db <= -60 ? '−∞' : (m.db > 0 ? '+' : '') + m.db + ' dB'}</span></div>
    <div class="meter"><i data-ch="mic"></i></div>
    <div class="row"><button class="sbtn red ${m.mute ? 'on' : ''}" data-a="mute">Dempen</button></div></div>`;
  const vids = S.inputs.filter((x) => x.type === 'video' && live.nodes[x.i]);
  h += vids.map((x) => chRow(x.i, `${x.i + 1}  ${x.name}`, S.audio.ch[x.i], true)).join('');
  if (!vids.length) h += `<p class="note">Videobestanden op een ingang krijgen hier automatisch een eigen kanaal. Met "Volgt beeld" hoor je ze alleen als ze live staan.</p>`;
  $('#audioList').innerHTML = h;
}
const audioList = $('#audioList');
function chState(id) { return id === 'mic' ? S.audio.mic : id === 'master' ? null : S.audio.ch[id]; }
audioList.addEventListener('input', (e) => {
  if (e.target.dataset.a !== 'db') return;
  const id = e.target.closest('.card').dataset.ch, v = +e.target.value;
  if (id === 'master') S.audio.master = v; else chState(id).db = v;
  e.target.nextElementSibling.textContent = v <= -60 ? '−∞' : (v > 0 ? '+' : '') + v + ' dB';
  applyAudio();
});
audioList.addEventListener('change', (e) => {
  if (e.target.dataset.a === 'micdev') { S.audio.mic.deviceId = e.target.value; if (S.audio.mic.on) setMic(true); }
  save();
});
audioList.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-a]'); if (!b) return;
  const id = b.closest('.card').dataset.ch, a = b.dataset.a;
  if (a === 'monitor') S.audio.monitor = !S.audio.monitor;
  else if (a === 'micon') { setMic(!S.audio.mic.on); return; }
  else { const c = chState(id); c[a] = !c[a]; }
  b.classList.toggle('on'); applyAudio(); save();
});

/* ---------- UI: keys pane ---------- */
function rng(f, label, min, max, step, val, fmt) {
  return `<div class="row"><label>${label}</label><input type="range" data-f="${f}" min="${min}" max="${max}" step="${step}" value="${val}"><span class="val">${fmt(val)}</span></div>`;
}
const pct = (v) => Math.round(v * 100) + '%';
function renderKeysPane() {
  const k = S.key, d1 = S.dsk1, d2 = S.dsk2, tr = S.trans;
  const srcOpts = S.inputs.map((x, i) => `<option value="${i}" ${k.src === i ? 'selected' : ''}>${i + 1}  ${esc(x.name)}</option>`).join('');
  $('#keyForm').innerHTML = `
  <div class="card" data-g="key"><h3>Key (beeld-in-beeld of green screen)</h3>
    <div class="row"><label>Bron</label><select data-f="src">${srcOpts}</select></div>
    <div class="row"><label>Soort</label><button class="sbtn ${k.mode === 'pip' ? 'on' : ''}" data-mode="pip">Beeld-in-beeld</button><button class="sbtn ${k.mode === 'chroma' ? 'on' : ''}" data-mode="chroma">Chroma key</button></div>
    <div class="row"><label>Plaats</label>${[['lb', -1, 0.6], ['rb', 1, 0.6], ['lo', -1, -0.6], ['ro', 1, -0.6]].map(([n, x, y]) => `<button class="sbtn" data-pos="${x},${y}">${{ lb: 'Links boven', rb: 'Rechts boven', lo: 'Links onder', ro: 'Rechts onder' }[n]}</button>`).join('')}<button class="sbtn" data-pos="0,0,1">Volledig</button></div>
    ${rng('size', 'Grootte', 0.1, 1, 0.01, k.size, pct)}
    ${rng('x', 'Horizontaal', -1, 1, 0.01, k.x, (v) => Math.round(v * 100))}
    ${rng('y', 'Verticaal', -1, 1, 0.01, -k.y, (v) => Math.round(v * 100))}
    ${k.mode === 'pip' ? `${rng('border', 'Rand', 0, 20, 1, k.border, (v) => v + ' px')}<div class="row"><label>Randkleur</label><input type="color" data-f="bcolor" value="${esc(k.bcolor)}"></div>`
      : `<div class="row"><label>Sleutelkleur</label><button class="sbtn" data-kc="#00ff00">Groen</button><button class="sbtn" data-kc="#0040ff">Blauw</button><input type="color" data-f="kcolor" value="${esc(k.kcolor)}"></div>
      ${rng('sim', 'Bereik', 0, 0.6, 0.01, k.sim, pct)}${rng('smooth', 'Zachte rand', 0.01, 0.4, 0.01, k.smooth, pct)}${rng('spill', 'Groenzweem', 0, 1, 0.05, k.spill, pct)}
      <p class="note">Zet de key aan en bekijk de preview. Vergroot "Bereik" tot de achtergrond weg is.</p>`}
  </div>
  <div class="card" data-g="dsk1"><h3>Titel (naambalk)</h3>
    <div class="row"><label>Naam</label><input type="text" data-f="name" maxlength="40" value="${esc(d1.name)}"></div>
    <div class="row"><label>Functie</label><input type="text" data-f="sub" maxlength="60" value="${esc(d1.sub)}"></div>
    <div class="row"><label>Plaats</label>${[['left', 'Links'], ['center', 'Midden'], ['right', 'Rechts']].map(([v, n]) => `<button class="sbtn ${d1.pos === v ? 'on' : ''}" data-tpos="${v}">${n}</button>`).join('')}<input type="color" data-f="accent" value="${esc(d1.accent)}" aria-label="Accentkleur"></div>
  </div>
  <div class="card" data-g="dsk2"><h3>Logo</h3>
    <div class="row"><span class="sbtn file">Kies logo<input type="file" accept="image/*" data-f="logo"></span><span class="note">${live.logo ? 'Logo geladen' : 'Nog geen logo'}</span></div>
    <div class="row"><label>Hoek</label>${[['tl', 'Links boven'], ['tr', 'Rechts boven'], ['bl', 'Links onder'], ['br', 'Rechts onder']].map(([v, n]) => `<button class="sbtn ${d2.corner === v ? 'on' : ''}" data-corner="${v}">${n}</button>`).join('')}</div>
    ${rng('size', 'Grootte', 0.05, 0.4, 0.01, d2.size, pct)}${rng('opacity', 'Dekking', 0.1, 1, 0.05, d2.opacity, pct)}
  </div>
  <div class="card" data-g="trans"><h3>Overgang</h3>
    ${tr.style === 'wipe' ? `<div class="row"><label>Patroon</label>${[['h', 'Horizontaal'], ['v', 'Verticaal'], ['circle', 'Cirkel'], ['diamond', 'Ruit']].map(([v, n]) => `<button class="sbtn ${tr.wipe === v ? 'on' : ''}" data-wipe="${v}">${n}</button>`).join('')}</div>` : ''}
    ${tr.style === 'dip' ? `<div class="row"><label>Dipkleur</label><input type="color" data-f="dip" value="${esc(tr.dip)}"></div>` : ''}
    <p class="note">Kies Mix, Dip, Wipe of Push op het paneel. Toetsenbord: 1–8 preview, Shift+1–8 direct live, spatie = cut, Enter = auto, F = fade to black, K/T/L = keyers, R = opnemen.</p>
  </div>`;
}
const keyForm = $('#keyForm');
function grp(e) { const c = e.target.closest('.card'); return c ? c.dataset.g : null; }
keyForm.addEventListener('input', (e) => {
  const g = grp(e), f = e.target.dataset.f; if (!g || !f || f === 'logo') return;
  const o = g === 'trans' ? S.trans : S[g];
  let v = e.target.type === 'range' ? +e.target.value : e.target.value;
  if (g === 'key' && f === 'y') v = -v;
  if (g === 'key' && f === 'src') v = +v;
  o[f] = v;
  if (e.target.type === 'range') { const sp = e.target.nextElementSibling; sp.textContent = ['size', 'sim', 'smooth', 'spill', 'opacity'].includes(f) ? pct(+e.target.value) : f === 'border' ? e.target.value + ' px' : Math.round(e.target.value * 100); }
  save();
});
keyForm.addEventListener('change', (e) => {
  const f = e.target.dataset.f;
  if (f === 'src') { S.key.src = +e.target.value; save(); }
  if (f === 'logo' && e.target.files[0]) loadImage(e.target.files[0], (img) => { live.logo = img; renderKeysPane(); toast('Logo geladen. Zet hem live met de Logo-knop.'); });
});
keyForm.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const ds = b.dataset;
  if (ds.mode) S.key.mode = ds.mode;
  else if (ds.pos) { const [x, y, full] = ds.pos.split(',').map(Number); if (full) { S.key.size = 1; S.key.x = 0; S.key.y = 0; } else { S.key.x = x; S.key.y = y; if (S.key.size > 0.6) S.key.size = 0.33; } }
  else if (ds.kc) S.key.kcolor = ds.kc;
  else if (ds.tpos) S.dsk1.pos = ds.tpos;
  else if (ds.corner) S.dsk2.corner = ds.corner;
  else if (ds.wipe) S.trans.wipe = ds.wipe;
  else return;
  renderKeysPane(); save();
});

/* ---------- UI: output pane ---------- */
function renderOut() {
  const mime = pickMime();
  $('#outForm').innerHTML = `
  <div class="card"><h3>Opnemen</h3>
    <div class="row"><button class="sbtn red ${live.recorder ? 'on' : ''}" data-o="rec">${live.recorder ? 'Stop opname' : 'Start opname'}</button><span class="note">${mime ? esc(mime.split(';')[0]) + ', 720p' : 'Niet ondersteund'}</span></div>
    <p class="note">Neemt het programmabeeld op met de audiomix. Bewaar de opname daarna in Foto's of Bestanden.</p>
    <div class="recs">${live.recs.map((r, k) => `<div class="row"><span class="note" style="flex:1">${esc(r.name)} · ${Math.round(r.dur)} s · ${(r.blob.size / 1e6).toFixed(1)} MB</span><button class="sbtn" data-share="${k}">Bewaar / deel</button><a class="sbtn file" style="text-decoration:none;color:inherit;display:inline-flex;align-items:center" href="${r.url}" download="${esc(r.name)}">Download</a></div>`).join('') || '<p class="note">Nog geen opnames.</p>'}</div>
  </div>
  <div class="card"><h3>Uitvoer en stills</h3>
    <div class="row"><button class="sbtn" data-o="fs">Programma schermvullend</button><button class="sbtn" data-o="still">Still vastleggen</button></div>
    <p class="note">Wil je het beeld op een tv of beamer? Sluit de iPad aan via USB-C/HDMI of gebruik Scherm-synchronisatie (AirPlay) en kies "Programma schermvullend".</p>
    <p class="note">Een still wordt op de eerste lege ingang gezet.</p>
  </div>
  <div class="card"><h3>Installeren</h3>
    <p class="note">Tik in Safari op het deelicoon en kies "Zet op beginscherm". Dan opent Regiebank schermvullend als app.</p>
    <div class="row"><button class="sbtn" data-o="reset">Instellingen herstellen</button></div>
  </div>`;
}
$('#outForm').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.share) return shareRec(live.recs[+b.dataset.share]);
  const o = b.dataset.o;
  if (o === 'rec') { toggleRec(); setTimeout(renderOut, 50); }
  if (o === 'fs') openFs();
  if (o === 'still') still();
  if (o === 'reset') {
    for (let i = 0; i < N; i++) stopSource(i);
    try { localStorage.removeItem('regiebank'); } catch (err) { /* */ }
    S.inputs = defInputs(); S.pgm = 1; S.pvw = 2;
    if (S.inputs[0].type === 'camera') startCamera(0);
    renderAll(); toast('Instellingen hersteld');
  }
});

/* ---------- keyboard ---------- */
document.addEventListener('keydown', (e) => {
  if (e.target.matches('input, select, textarea')) return;
  if (e.target.matches('button') && (e.code === 'Space' || e.key === 'Enter')) return;
  const n = parseInt(e.code.replace('Digit', ''), 10);
  if (e.code.startsWith('Digit') && n >= 1 && n <= N) { e.preventDefault(); e.shiftKey ? setPgm(n - 1) : setPvw(n - 1); return; }
  const k = e.key.toLowerCase();
  if (e.code === 'Space') { e.preventDefault(); cut(); }
  else if (e.key === 'Enter') { e.preventDefault(); auto(); }
  else if (k === 'f') toggleFtb();
  else if (k === 'k') toggleKeyer('key');
  else if (k === 't') toggleKeyer('dsk1');
  else if (k === 'l') toggleKeyer('dsk2');
  else if (k === 'r') toggleRec();
  else if (e.key === 'Escape') closeFs();
});

/* ---------- misc ---------- */
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 3200); }
function renderAll() { renderBuses(); renderTransSel(); renderKeys(); renderInputs(); renderKeysPane(); if ($('#pane-audio').classList.contains('on')) renderAudio(); }

/* ---------- main loop ---------- */
let last = performance.now();
function approach(o, dt, rate) { const tgt = o.on ? 1 : 0; const st = dt / rate; o.a = o.a < tgt ? Math.min(tgt, o.a + st) : Math.max(tgt, o.a - st); }
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  const t = now / 1000;
  if (S.auto) {
    S.prog += dt / S.trans.rate;
    if (S.prog >= 1) finishTrans(); else updateTbar();
  }
  const ftbBefore = S.ftb.a;
  approach(S.ftb, dt, S.trans.rate); approach(S.key, dt, 0.4); approach(S.dsk1, dt, 0.4); approach(S.dsk2, dt, 0.4);
  if (ftbBefore !== S.ftb.a || (S.ftb.a === 1) !== $('#ftbBtn').classList.contains('blink')) {
    $('#ftbBtn').classList.toggle('blink', S.ftb.on);
    $('#onAir').classList.toggle('live', S.pgm !== 'black' && S.ftb.a < 1);
  }
  live.keyFrameDone = false;
  compose(pgmX, W, H, t, true);
  compose(pvwX, PW, PH, t, false);
  drawMv(t);
  if (!$('#fs').hidden) fsX.drawImage(pgmC, 0, 0);
  applyAudio();
  if ($('#pane-audio').classList.contains('on')) updateMeters();
  if (live.recorder) {
    const s = Math.floor((Date.now() - live.recStart) / 1000);
    $('#recTime').textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }
  requestAnimationFrame(frame);
}

/* ---------- start ---------- */
load();
renderAll();
requestAnimationFrame(frame);
$('#startBtn').addEventListener('click', async () => {
  $('#splash').hidden = true;
  ensureAudio();
  await listDevices();
  S.inputs.forEach((x, i) => { if (x.type === 'camera') startCamera(i); });
  if (S.audio.mic.on) setMic(true);
});
document.addEventListener('pointerdown', () => { if (live.ac && live.ac.state === 'suspended') live.ac.resume(); }, { passive: true });
navigator.mediaDevices?.addEventListener?.('devicechange', async () => { await listDevices(); renderInputs(); });
if (!navigator.mediaDevices?.getUserMedia) toast('Camera vereist HTTPS. Open Regiebank via een https-adres.');
}
