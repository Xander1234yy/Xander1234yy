/* Regiebank – live videomixer in de browser */
{
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pad2 = (n) => String(n).padStart(2, '0');
const W = 1280, H = 720, PW = 640, PH = 360, N = 8;
const FONT = '"IBM Plex Sans Condensed", sans-serif';

/* ================= state ================= */
const TYPES = { none: 'Leeg', camera: 'Camera (iPad)', remote: 'iPhone-camera', video: 'Videobestand', image: 'Afbeelding', color: 'Kleur', bars: 'Testbeeld', demo: 'Klok' };
const defInputs = () => [
  { name: 'CAM 1', type: 'camera' }, { name: 'CAM 2', type: 'remote' }, { name: 'Bars', type: 'bars' },
  { name: 'Klok', type: 'demo' }, { name: 'In 5' }, { name: 'In 6' }, { name: 'In 7' }, { name: 'In 8' },
].map((o, i) => ({ type: 'none', color: '#000000', fit: 'cover', deviceId: '', loop: true, startOnAir: false, mirror: false, mediaId: '', ...o, i }));
const defEq = () => ({ hp: false, low: 0, mid: 0, high: 0, comp: false });
const defMacros = () => Array.from({ length: 8 }, (_, i) => ({ name: `Macro ${i + 1}`, steps: [] }));

const S = {
  inputs: defInputs(),
  pgm: 2, pvw: 0, prog: 0, auto: false, tFromTop: true,
  trans: { style: 'mix', wipe: 'h', dip: '#000000', rate: 1 },
  ftb: { on: false, a: 0 },
  key: { on: false, a: 0, src: 0, mode: 'pip', size: 0.33, x: 0.62, y: -0.55, border: 4, bcolor: '#ffffff', kcolor: '#00ff00', sim: 0.18, smooth: 0.10, spill: 0.5 },
  ss: { layout: '2', boxes: [0, 1, 2, 3], bg: '#101010', border: 3, bcolor: '#ffffff' },
  dsk1: { on: false, a: 0, name: 'Jan Jansen', sub: 'Presentator', accent: '#e0201b', pos: 'left' },
  dsk2: { on: false, a: 0, corner: 'tr', size: 0.14, opacity: 0.9, mediaId: '' },
  ticker: { on: false, a: 0, text: 'Welkom bij de uitzending  •  Volg ons online', speed: 120, bg: '#e0201b' },
  score: { on: false, a: 0, mode: 'tennis', p1: 'Speler 1', p2: 'Speler 2', sets: [[0, 0]], pts: [0, 0], serve: 0, hist: [] },
  count: { on: false, a: 0, label: 'We beginnen over', mins: 5, remain: 300, end: 0, running: false },
  brb: { on: false, a: 0, title: 'Zo terug', sub: 'De uitzending gaat zo verder', bg: '#101010' },
  audio: { master: 0, monitor: true, limiter: true, mic: { on: false, db: 0, mute: false, afv: false, deviceId: '', eq: defEq() }, ch: {} },
  macros: defMacros(),
  iso: false,
  stream: { url: '', token: '' },
};
const KEYERS = ['key', 'dsk1', 'dsk2', 'ticker', 'score', 'count', 'brb'];
const live = { src: [], logo: null, ac: null, nodes: {}, recorder: null, isoRecs: [], recStart: 0, recs: [], devices: [], media: [], pcs: {}, sig: null, macro: null, mrec: null, whip: null };
let room = '';
try { room = localStorage.getItem('regiebank-room') || ''; } catch (e) { /* */ }
if (!room) { room = window.RBSignal ? RBSignal.rid(6) : 'LOCAL'; try { localStorage.setItem('regiebank-room', room); } catch (e) { /* */ } }

/* ---------- snapshot / persist ---------- */
const keep = (o, ks) => Object.fromEntries(ks.map((k) => [k, o[k]]));
function snapshot() {
  return JSON.parse(JSON.stringify({
    inputs: S.inputs.map((x) => keep(x, ['name', 'type', 'color', 'fit', 'deviceId', 'loop', 'startOnAir', 'mirror', 'mediaId'])),
    pgm: S.pgm, pvw: S.pvw, trans: S.trans,
    key: keep(S.key, ['src', 'mode', 'size', 'x', 'y', 'border', 'bcolor', 'kcolor', 'sim', 'smooth', 'spill']),
    ss: S.ss,
    dsk1: keep(S.dsk1, ['name', 'sub', 'accent', 'pos']), dsk2: keep(S.dsk2, ['corner', 'size', 'opacity', 'mediaId']),
    ticker: keep(S.ticker, ['text', 'speed', 'bg']), score: keep(S.score, ['mode', 'p1', 'p2', 'sets', 'pts', 'serve']),
    count: keep(S.count, ['label', 'mins']), brb: keep(S.brb, ['title', 'sub', 'bg']),
    onAir: Object.fromEntries(KEYERS.map((k) => [k, S[k].on])),
    audio: { master: S.audio.master, monitor: S.audio.monitor, limiter: S.audio.limiter, mic: { ...S.audio.mic, on: false }, ch: S.audio.ch },
  }));
}
function assignSnap(d) {
  ['trans', 'key', 'ss', 'dsk1', 'dsk2', 'ticker', 'score', 'count', 'brb'].forEach((k) => { if (d[k]) Object.assign(S[k], d[k]); });
  if (d.audio) {
    S.audio.master = d.audio.master ?? 0; S.audio.monitor = d.audio.monitor ?? true; S.audio.limiter = d.audio.limiter ?? true;
    Object.assign(S.audio.mic, d.audio.mic, { on: S.audio.mic.on }); S.audio.mic.eq = { ...defEq(), ...(d.audio.mic?.eq || {}) };
    S.audio.ch = d.audio.ch || {};
  }
  if (d.pgm !== undefined) S.pgm = d.pgm;
  if (d.pvw !== undefined) S.pvw = d.pvw;
}
let saveT;
function save() {
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    try {
      localStorage.setItem('regiebank', JSON.stringify(snapshot()));
      localStorage.setItem('regiebank-macros', JSON.stringify(S.macros));
      localStorage.setItem('regiebank-misc', JSON.stringify({ iso: S.iso, stream: S.stream }));
    } catch (e) { /* opslag vol of uit */ }
  }, 150);
}
function load() {
  try {
    const d = JSON.parse(localStorage.getItem('regiebank') || 'null');
    if (d) {
      d.inputs?.forEach((x, i) => { if (S.inputs[i]) Object.assign(S.inputs[i], x); });
      assignSnap(d);
    }
    const m = JSON.parse(localStorage.getItem('regiebank-macros') || 'null');
    if (Array.isArray(m)) m.forEach((x, i) => { if (S.macros[i]) S.macros[i] = { name: x.name, steps: x.steps || [] }; });
    const misc = JSON.parse(localStorage.getItem('regiebank-misc') || 'null');
    if (misc) { S.iso = !!misc.iso; Object.assign(S.stream, misc.stream); }
  } catch (e) { /* negeren */ }
}

/* ================= media pool (IndexedDB) ================= */
const MediaDB = (() => {
  let dbp = null;
  const open = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open('regiebank', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('media', { keyPath: 'id' });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
  const tx = async (mode, fn) => { const db = await open(); return new Promise((res, rej) => { const t = db.transaction('media', mode); const st = t.objectStore('media'); const q = fn(st); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); }); };
  return {
    put: (rec) => tx('readwrite', (s) => s.put(rec)),
    get: (id) => tx('readonly', (s) => s.get(id)),
    all: () => tx('readonly', (s) => s.getAll()),
    del: (id) => tx('readwrite', (s) => s.delete(id)),
  };
})();
async function refreshMedia() {
  try { live.media = (await MediaDB.all()).map(({ blob, ...r }) => ({ ...r, size: blob.size })).sort((a, b) => b.added - a.added); }
  catch (e) { live.media = []; }
  renderMediaPool();
}
async function addMedia(file) {
  const kind = file.type.startsWith('video') ? 'video' : file.type.startsWith('image') ? 'image' : null;
  if (!kind) { toast('Alleen video of afbeelding'); return null; }
  const id = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  try { await MediaDB.put({ id, name: file.name, kind, blob: file, added: Date.now() }); }
  catch (e) { toast('Opslag vol; bestand alleen voor deze sessie'); return { id: null, kind, blob: file, name: file.name }; }
  await refreshMedia();
  return { id, kind, blob: file, name: file.name };
}
async function mediaBlob(id) { try { return await MediaDB.get(id); } catch (e) { return null; } }

/* ================= canvases ================= */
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

/* ================= sources ================= */
function stopSource(i) {
  const s = live.src[i];
  if (s) {
    if (S.inputs[i].type !== 'remote' || s.ownStream) s.stream?.getTracks().forEach((t) => t.stop());
    if (s.el && s.el.tagName === 'VIDEO') s.el.pause();
    if (s.url) URL.revokeObjectURL(s.url);
  }
  if (live.pcs[i]) { try { live.pcs[i].pc.close(); } catch (e) { /* */ } delete live.pcs[i]; }
  disconnectChannel(i);
  live.src[i] = null;
}
function newVideo(muted) {
  const v = document.createElement('video');
  v.muted = muted; v.playsInline = true; v.autoplay = true; v.setAttribute('playsinline', '');
  return v;
}
async function startCamera(i) {
  stopSource(i);
  const inp = S.inputs[i];
  const video = newVideo(true);
  live.src[i] = { el: video, status: 'Camera starten…' };
  try {
    const vc = { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } };
    if (inp.deviceId) vc.deviceId = { exact: inp.deviceId }; else vc.facingMode = 'user';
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
  }
  renderInputs();
}
function useVideoBlob(i, blob, name) {
  stopSource(i);
  const url = URL.createObjectURL(blob);
  const v = newVideo(false);
  v.autoplay = false; v.src = url; v.loop = S.inputs[i].loop; v.preload = 'auto';
  live.src[i] = { el: v, url, file: name, status: '' };
  connectChannel(i, v);
  v.play().catch(() => {});
}
function useImageBlob(i, blob, name) {
  stopSource(i);
  const url = URL.createObjectURL(blob), img = new Image();
  img.src = url;
  live.src[i] = { el: img, url, file: name, status: '' };
}
async function attachMedia(i, id) {
  const inp = S.inputs[i];
  inp.mediaId = id;
  const rec = id ? await mediaBlob(id) : null;
  if (!rec) { stopSource(i); if (id) live.src[i] = { status: 'Bestand niet meer in media pool' }; return; }
  inp.type = rec.kind;
  if (rec.kind === 'video') useVideoBlob(i, rec.blob, rec.name); else useImageBlob(i, rec.blob, rec.name);
  if (/^In \d$/.test(inp.name)) inp.name = rec.name.replace(/\.[^.]+$/, '').slice(0, 14);
}
async function startInput(i) {
  const t = S.inputs[i].type;
  if (t === 'camera') return startCamera(i);
  if (t === 'remote') { stopSource(i); live.src[i] = { status: 'Wacht op iPhone…' }; requestRemote(i); return; }
  if ((t === 'video' || t === 'image') && S.inputs[i].mediaId) return attachMedia(i, S.inputs[i].mediaId);
  stopSource(i);
}
function setType(i, type) {
  S.inputs[i].type = type;
  if (type !== 'video' && type !== 'image') S.inputs[i].mediaId = '';
  startInput(i).then(renderAll);
  renderAll(); save();
}
async function listDevices() {
  try { live.devices = await navigator.mediaDevices.enumerateDevices(); } catch (e) { live.devices = []; }
}

/* ================= remote cameras (WebRTC) ================= */
function initSignal() {
  if (!window.RBSignal) return;
  live.sig = RBSignal.connect(room, onSig, (st) => {
    const el = $('#netSt'); el.className = `net ${st}`; el.title = st === 'online' ? `Regie ${room} online` : 'Geen verbinding';
    if (st === 'online') { requestRemote('all'); sendTally(); }
  });
}
function requestRemote(slot) { live.sig?.send({ type: 'request', slot }); }
async function onSig(m) {
  if (m.type === 'offer') {
    const i = m.slot;
    if (!(i >= 0 && i < N)) return;
    if (S.inputs[i].type === 'none') { S.inputs[i].type = 'remote'; if (/^In \d$/.test(S.inputs[i].name)) S.inputs[i].name = `CAM ${i + 1}`; renderAll(); save(); }
    if (S.inputs[i].type !== 'remote') return;
    stopSource(i);
    live.sig.send({ type: 'kick', slot: i, keep: m.from });
    const pc = new RTCPeerConnection({ iceServers: RBSignal.ICE });
    const entry = { pc, cid: m.from, pending: [], ready: false };
    live.pcs[i] = entry;
    const video = newVideo(true);
    live.src[i] = { el: video, status: 'iPhone verbinden…' };
    pc.ontrack = (e) => {
      const stream = e.streams[0] || new MediaStream([e.track]);
      if (video.srcObject !== stream) { video.srcObject = stream; video.play().catch(() => {}); }
      live.src[i] = { el: video, stream, status: '' };
      if (e.track.kind === 'audio') connectStream(i, stream);
      renderInputs();
    };
    pc.onicecandidate = (e) => { if (e.candidate) live.sig.send({ type: 'ice', to: m.from, cand: e.candidate.toJSON() }); };
    pc.onconnectionstatechange = () => {
      if (live.pcs[i] !== entry) return;
      const s = pc.connectionState;
      if (live.src[i]) live.src[i].status = s === 'connected' ? '' : s === 'failed' ? 'Verbinding mislukt' : s === 'disconnected' ? 'Verbinding weg…' : live.src[i].status;
      if (s === 'connected') sendTally();
    };
    await pc.setRemoteDescription({ type: 'offer', sdp: m.sdp });
    entry.ready = true;
    for (const c of entry.pending) { try { await pc.addIceCandidate(c); } catch (e) { /* */ } }
    const ans = await pc.createAnswer();
    await pc.setLocalDescription(ans);
    live.sig.send({ type: 'answer', to: m.from, sdp: pc.localDescription.sdp });
  } else if (m.type === 'ice' && m.to === 'mixer') {
    const e = live.pcs[m.slot];
    if (!e || e.cid !== m.from) return;
    if (e.ready) { try { await e.pc.addIceCandidate(m.cand); } catch (err) { /* */ } } else e.pending.push(m.cand);
  }
}
let lastTally = '';
function sendTally(force) {
  if (!live.sig) return;
  const pgm = [], pvw = [];
  for (let i = 0; i < N; i++) { if (onAirWeight(i) > 0) pgm.push(i); else if (involves(S.pvw, i)) pvw.push(i); }
  const msg = { type: 'tally', pgm, pvw, names: S.inputs.map((x) => x.name) };
  const k = JSON.stringify(msg);
  if (force || k !== lastTally) { lastTally = k; live.sig.send(msg); }
}
setInterval(() => sendTally(true), 3000);
function camLink(i) { return `${location.origin}${location.pathname.replace(/[^/]*$/, '')}camera.html#${room}-${i + 1}`; }
function qrSvg(text) {
  if (!window.qrcode) return '';
  const q = window.qrcode(0, 'M'); q.addData(text); q.make();
  return q.createSvgTag({ cellSize: 3, margin: 2, scalable: true });
}

/* ================= drawing sources ================= */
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
  ['#0000c0', '#111', '#c000c0', '#111', '#00c0c0', '#111', '#c0c0c0'].forEach((c, k) => { x.fillStyle = c; x.fillRect(k * bw, h * 0.75, bw + 1, h * 0.08); });
  x.fillStyle = '#00214c'; x.fillRect(0, h * 0.83, w * 0.18, h);
  x.fillStyle = '#fff'; x.fillRect(w * 0.18, h * 0.83, w * 0.18, h);
  x.fillStyle = '#32006a'; x.fillRect(w * 0.36, h * 0.83, w * 0.18, h);
  x.fillStyle = '#131313'; x.fillRect(w * 0.54, h * 0.83, w, h);
}
function drawClock(x, w, h) {
  x.fillStyle = '#0a0a0a'; x.fillRect(0, 0, w, h);
  const d = new Date(), f = Math.floor((d.getMilliseconds() / 1000) * 25);
  x.fillStyle = '#e8e8e8'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `500 ${Math.round(h * 0.17)}px ui-monospace, Menlo, monospace`;
  x.fillText(`${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}:${pad2(f)}`, w / 2, h / 2);
}
const SS_LAYOUTS = {
  '2': [[0.02, 0.265, 0.47, 0.47], [0.51, 0.265, 0.47, 0.47]],
  '3': [[0.02, 0.18, 0.64, 0.64], [0.68, 0.18, 0.3, 0.3], [0.68, 0.52, 0.3, 0.3]],
  '4': [[0.01, 0.01, 0.485, 0.485], [0.505, 0.01, 0.485, 0.485], [0.01, 0.505, 0.485, 0.485], [0.505, 0.505, 0.485, 0.485]],
};
const ssBoxes = () => S.ss.boxes.slice(0, SS_LAYOUTS[S.ss.layout].length);
function drawSS(x, w, h, t, forMv) {
  x.fillStyle = S.ss.bg; x.fillRect(0, 0, w, h);
  const b = S.ss.border * w / W;
  SS_LAYOUTS[S.ss.layout].forEach(([rx, ry, rw, rh], k) => {
    const X = rx * w, Y = ry * h, BW = rw * w, BH = rh * h;
    if (b > 0) { x.fillStyle = S.ss.bcolor; x.fillRect(X - b, Y - b, BW + 2 * b, BH + 2 * b); }
    x.save(); x.beginPath(); x.rect(X, Y, BW, BH); x.clip(); x.translate(X, Y);
    drawSrc(x, S.ss.boxes[k], BW, BH, t, forMv); x.restore();
  });
}
/** Teken bron src (0..7, 'ss', 'black', 'bars') vol in rechthoek */
function drawSrc(x, src, w, h, t, forMv) {
  if (src === 'black') { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); return; }
  if (src === 'bars') { drawBars(x, w, h); return; }
  if (src === 'ss') { drawSS(x, w, h, t, forMv); return; }
  const inp = S.inputs[src], s = live.src[src];
  if (!inp) return;
  switch (inp.type) {
    case 'color': x.fillStyle = inp.color; x.fillRect(0, 0, w, h); return;
    case 'bars': drawBars(x, w, h); return;
    case 'demo': drawClock(x, w, h); return;
    case 'image': case 'camera': case 'remote': case 'video': {
      x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
      const el = s?.el;
      const ok = el && (el.tagName === 'IMG' ? el.complete && el.naturalWidth : el.readyState >= 2 && el.videoWidth);
      if (ok) {
        const sw = el.videoWidth || el.naturalWidth, sh = el.videoHeight || el.naturalHeight;
        const [dx, dy, dw, dh] = fitRect(sw, sh, w, h, inp.type === 'image' && inp.fit === 'cover' ? 'contain' : inp.fit);
        if (inp.mirror) { x.save(); x.translate(w, 0); x.scale(-1, 1); x.drawImage(el, w - dx - dw, dy, dw, dh); x.restore(); }
        else x.drawImage(el, dx, dy, dw, dh);
      } else if (forMv) noSignal(x, w, h, s?.status || (inp.type === 'camera' ? 'Camera starten…' : inp.type === 'remote' ? 'Wacht op iPhone…' : 'Kies een bestand'));
      return;
    }
    default:
      x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
      if (forMv) noSignal(x, w, h, 'Geen signaal');
  }
}
function noSignal(x, w, h, msg) {
  x.fillStyle = '#6b6b6b'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `500 ${Math.max(10, Math.round(h * 0.09))}px ${FONT}`;
  x.fillText(msg, w / 2, h / 2);
}
const involves = (src, i) => src === i || (src === 'ss' && ssBoxes().includes(i));

/* ================= transitions ================= */
function drawAt(x, src, w, h, t, ox) { x.save(); x.translate(ox, 0); drawSrc(x, src, w, h, t); x.restore(); }
function drawTransition(x, a, b, p, w, h, t) {
  const tr = S.trans;
  if (tr.style === 'mix') {
    drawSrc(x, a, w, h, t); x.globalAlpha = p; drawSrc(x, b, w, h, t); x.globalAlpha = 1;
  } else if (tr.style === 'dip') {
    drawSrc(x, p < 0.5 ? a : b, w, h, t);
    x.globalAlpha = p < 0.5 ? p * 2 : (1 - p) * 2; x.fillStyle = tr.dip; x.fillRect(0, 0, w, h); x.globalAlpha = 1;
  } else if (tr.style === 'push') {
    drawAt(x, a, w, h, t, -w * p); drawAt(x, b, w, h, t, w * (1 - p));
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

/* ================= keyers & graphics ================= */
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
    const a = clamp((Math.hypot(cb - kcb, cr - kcr) - sim) / sm, 0, 1);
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
    if (k.border > 0) { const b = k.border * w / W; x.fillStyle = k.bcolor; x.fillRect(rx - b, ry - b, rw + b * 2, rh + b * 2); }
    x.beginPath(); x.rect(rx, ry, rw, rh); x.clip();
    x.translate(rx, ry); drawSrc(x, k.src, rw, rh, t);
  }
  x.restore();
}
function drawTitle(x, w, h, a) {
  const d = S.dsk1;
  if (a <= 0 || (!d.name && !d.sub)) return;
  const s = w / W;
  x.save(); x.globalAlpha = a;
  x.font = `700 ${46 * s}px ${FONT}`; const nw = x.measureText(d.name).width;
  x.font = `500 ${26 * s}px ${FONT}`; const sw = x.measureText(d.sub).width;
  const bw = Math.max(nw, sw) + 56 * s, bh = (d.sub ? 104 : 72) * s;
  const bx = (d.pos === 'center' ? (w - bw) / 2 : d.pos === 'right' ? w - bw - 80 * s : 80 * s) + (1 - a) * -40 * s;
  const by = h - bh - (S.ticker.a > 0 ? 110 : 70) * s;
  x.fillStyle = 'rgba(14,14,14,.88)'; x.fillRect(bx, by, bw, bh);
  x.fillStyle = d.accent; x.fillRect(bx, by, 8 * s, bh);
  x.fillStyle = '#fff'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
  x.font = `700 ${46 * s}px ${FONT}`; x.fillText(d.name, bx + 30 * s, by + 54 * s);
  if (d.sub) { x.fillStyle = '#cfcfcf'; x.font = `500 ${26 * s}px ${FONT}`; x.fillText(d.sub, bx + 30 * s, by + 88 * s); }
  x.restore();
}
function drawLogo(x, w, h, a) {
  const d = S.dsk2, img = live.logo;
  if (a <= 0 || !img || !img.naturalWidth) return;
  const lw = w * d.size, lh = lw * img.naturalHeight / img.naturalWidth, m = w * 0.03;
  const lx = d.corner.includes('l') ? m : w - lw - m, ly = d.corner.includes('t') ? m : h - lh - m;
  x.save(); x.globalAlpha = a * d.opacity; x.drawImage(img, lx, ly, lw, lh); x.restore();
}
function drawTicker(x, w, h, a, t) {
  const d = S.ticker;
  if (a <= 0 || !d.text) return;
  const s = w / W, bh = 52 * s, by = h - bh;
  x.save(); x.globalAlpha = a;
  x.fillStyle = 'rgba(10,10,10,.92)'; x.fillRect(0, by, w, bh);
  x.fillStyle = d.bg; x.fillRect(0, by, 6 * s, bh);
  x.beginPath(); x.rect(0, by, w, bh); x.clip();
  x.font = `500 ${26 * s}px ${FONT}`; x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.textAlign = 'left';
  const txt = d.text + '        ', tw = x.measureText(txt).width || 1;
  let off = -((t * d.speed * s) % tw);
  for (let X = off; X < w; X += tw) x.fillText(txt, X + 20 * s, by + bh / 2);
  x.restore();
}
const TENNIS = ['0', '15', '30', '40'];
function scoreRows() {
  const sc = S.score;
  if (sc.mode === 'simple') return { rows: [[sc.p1, String(sc.pts[0])], [sc.p2, String(sc.pts[1])]], cols: 1 };
  const cur = sc.sets[sc.sets.length - 1], tb = cur[0] === 6 && cur[1] === 6;
  let p = sc.pts.map(String);
  if (!tb) {
    const [a, b] = sc.pts;
    if (a >= 3 && b >= 3) p = a === b ? ['40', '40'] : a > b ? ['AD', '40'] : ['40', 'AD'];
    else p = [TENNIS[Math.min(a, 3)], TENNIS[Math.min(b, 3)]];
  }
  return { rows: [0, 1].map((k) => [k ? sc.p2 : sc.p1, ...sc.sets.map((st) => String(st[k])), p[k]]), cols: sc.sets.length + 1 };
}
function drawScore(x, w, h, a) {
  if (a <= 0) return;
  const s = w / W, { rows, cols } = scoreRows(), sc = S.score;
  const rh = 40 * s, nw = 210 * s, cw = 44 * s, X = 50 * s, Y = 40 * s;
  x.save(); x.globalAlpha = a; x.textBaseline = 'middle';
  rows.forEach((r, k) => {
    const y = Y + k * (rh + 2 * s);
    x.fillStyle = 'rgba(12,12,12,.92)'; x.fillRect(X, y, nw + cw * cols, rh);
    if (sc.mode === 'tennis' && sc.serve === k) { x.fillStyle = '#f0d000'; x.beginPath(); x.arc(X + 14 * s, y + rh / 2, 5 * s, 0, 7); x.fill(); }
    x.fillStyle = '#fff'; x.textAlign = 'left'; x.font = `600 ${22 * s}px ${FONT}`;
    x.fillText(r[0], X + 28 * s, y + rh / 2, nw - 36 * s);
    for (let c = 1; c < r.length; c++) {
      const last = c === r.length - 1, cx = X + nw + (c - 1) * cw;
      if (last) { x.fillStyle = '#e0201b'; x.fillRect(cx, y, cw, rh); }
      x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `${last ? 700 : 500} ${22 * s}px ${FONT}`;
      x.fillText(r[c], cx + cw / 2, y + rh / 2);
    }
  });
  x.restore();
}
function countRemain() { const c = S.count; return c.running ? Math.max(0, (c.end - Date.now()) / 1000) : c.remain; }
function drawCount(x, w, h, a) {
  if (a <= 0) return;
  const s = w / W, r = Math.ceil(countRemain()), txt = `${pad2(Math.floor(r / 60))}:${pad2(r % 60)}`;
  const bw = 360 * s, bh = 150 * s, bx = (w - bw) / 2, by = h - bh - 80 * s;
  x.save(); x.globalAlpha = a;
  x.fillStyle = 'rgba(12,12,12,.9)'; x.fillRect(bx, by, bw, bh);
  x.fillStyle = '#bdbdbd'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `500 ${24 * s}px ${FONT}`;
  x.fillText(S.count.label, w / 2, by + 34 * s, bw - 30 * s);
  x.fillStyle = '#fff'; x.font = `500 ${72 * s}px "IBM Plex Mono", ui-monospace, monospace`;
  x.fillText(txt, w / 2, by + 96 * s);
  x.restore();
}
function drawBrb(x, w, h, a) {
  if (a <= 0) return;
  const s = w / W, d = S.brb;
  x.save(); x.globalAlpha = a;
  x.fillStyle = d.bg; x.fillRect(0, 0, w, h);
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `600 ${84 * s}px ${FONT}`; x.fillText(d.title, w / 2, h * 0.45, w * 0.9);
  x.fillStyle = '#9a9a9a'; x.font = `500 ${30 * s}px ${FONT}`; x.fillText(d.sub, w / 2, h * 0.45 + 80 * s, w * 0.9);
  x.restore();
}

/* ================= compose ================= */
function compose(x, w, h, t, isPgm) {
  if (isPgm) { if (S.prog > 0) drawTransition(x, S.pgm, S.pvw, S.prog, w, h, t); else drawSrc(x, S.pgm, w, h, t); }
  else drawSrc(x, S.pvw, w, h, t);
  const A = (k) => (isPgm ? S[k].a : S[k].on ? 1 : 0);
  drawKey(x, w, h, t, A('key'));
  drawLogo(x, w, h, A('dsk2'));
  drawScore(x, w, h, A('score'));
  drawTicker(x, w, h, A('ticker'), t);
  drawTitle(x, w, h, A('dsk1'));
  drawCount(x, w, h, A('count'));
  drawBrb(x, w, h, A('brb'));
  if (isPgm && S.ftb.a > 0) { x.globalAlpha = S.ftb.a; x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.globalAlpha = 1; }
}

/* ================= multiview ================= */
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
  x.font = `500 ${size}px ${FONT}`;
  const tw = x.measureText(txt).width + size;
  x.fillStyle = bg || '#000'; x.fillRect(cx - tw / 2, by - size * 1.5, tw, size * 1.4);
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
    const num = typeof c.id === 'number';
    const onPgm = c.id === 'pgm' || (num && onAirWeight(c.id) > 0);
    const onPvw = c.id === 'pvw' || (num && involves(S.pvw, c.id) && !onPgm);
    const lw = Math.max(2, w / 400);
    x.lineWidth = lw; x.strokeStyle = onPgm ? '#e0201b' : onPvw ? '#14a84b' : '#262626';
    x.strokeRect(c.x + lw / 2, c.y + lw / 2, c.w - lw, c.h - lw);
    const name = c.id === 'pvw' ? 'PREVIEW' : c.id === 'pgm' ? 'PROGRAM' : `${c.id + 1}  ${S.inputs[c.id].name}`;
    label(x, name, c.x + c.w / 2, c.y + c.h - 4, num ? ls : ls * 1.2, num && onPgm ? '#c8141a' : num && onPvw ? '#0b8a3e' : null);
    if (num && live.nodes[c.id]) {
      const lv = level(live.nodes[c.id].an), mh = c.h * 0.6;
      x.fillStyle = '#111'; x.fillRect(c.x + c.w - 8 * lw, c.y + 4 * lw, 3 * lw, mh);
      x.fillStyle = lv > 0.9 ? '#e0201b' : lv > 0.7 ? '#d6b400' : '#14a84b';
      x.fillRect(c.x + c.w - 8 * lw, c.y + 4 * lw + mh * (1 - lv), 3 * lw, mh * lv);
    }
  }
  if (live.recorder) { x.fillStyle = '#e0201b'; x.beginPath(); x.arc(w - ls * 1.5, ls * 1.5, ls * 0.6, 0, 7); x.fill(); }
}
mv.addEventListener('click', (e) => {
  const r = mv.getBoundingClientRect(), sx = mv.width / r.width;
  const px = (e.clientX - r.left) * sx, py = (e.clientY - r.top) * sx;
  const c = mvLayout.find((c) => typeof c.id === 'number' && px >= c.x && px < c.x + c.w && py >= c.y && py < c.y + c.h);
  if (c) act('pvw', c.id);
});

/* ================= switching ================= */
function onAirStart(src) {
  const list = src === 'ss' ? ssBoxes() : typeof src === 'number' ? [src] : [];
  for (const i of list) {
    const inp = S.inputs[i], el = live.src[i]?.el;
    if (inp.type === 'video' && el && inp.startOnAir) { el.currentTime = 0; el.play().catch(() => {}); }
  }
}
function setPvw(src) { if (S.prog > 0) return; S.pvw = src; renderBuses(); }
function setPgm(src) { S.prog = 0; S.auto = false; S.pgm = src; onAirStart(src); renderBuses(); updateTbar(); }
function cut() { const a = S.pgm; S.pgm = S.pvw; S.pvw = a; S.prog = 0; S.auto = false; onAirStart(S.pgm); renderBuses(); updateTbar(); }
function finishTrans() { const a = S.pgm; S.pgm = S.pvw; S.pvw = a; S.prog = 0; S.auto = false; S.tFromTop = !S.tFromTop; renderBuses(); updateTbar(); }
function auto() { if (S.auto) return; if (S.prog === 0) onAirStart(S.pvw); S.auto = true; $('#autoBtn').classList.add('lit'); }
function setKeyer(k, on) { S[k].on = on; if (k === 'count' && on && !S.count.running && S.count.remain > 0) countStart(); renderKeys(); sendTally(); }

/* ---------- central action dispatcher (macros record from here) ---------- */
const ACTIONS = {
  pvw: { n: 'Preview', v: 'src' }, pgm: { n: 'Programma', v: 'src' }, cut: { n: 'Cut' }, auto: { n: 'Auto' }, ftb: { n: 'Fade to black' },
  on: { n: 'Keyer aan', v: 'keyer' }, off: { n: 'Keyer uit', v: 'keyer' }, style: { n: 'Overgang', v: 'style' }, rate: { n: 'Duur (s)', v: 'num' },
  wait: { n: 'Wacht (s)', v: 'num' }, rec: { n: 'Opname start/stop' }, scene: { n: 'Scène laden', v: 'scene' },
};
function exec(a, v) {
  switch (a) {
    case 'pvw': setPvw(v); break;
    case 'pgm': setPgm(v); break;
    case 'cut': cut(); break;
    case 'auto': auto(); break;
    case 'ftb': S.ftb.on = !S.ftb.on; break;
    case 'on': setKeyer(v, true); break;
    case 'off': setKeyer(v, false); break;
    case 'style': S.trans.style = v; renderTransSel(); renderKeysPane(); break;
    case 'rate': S.trans.rate = +v; renderTransSel(); break;
    case 'rec': toggleRec(); break;
    case 'scene': recallScene(v); break;
    default: break;
  }
}
function act(a, v) {
  const r = live.mrec;
  if (r) {
    const now = Date.now(), gap = (now - r.t) / 1000;
    if (r.steps.length && gap >= 0.3) r.steps.push({ a: 'wait', v: Math.round(gap * 10) / 10 });
    r.steps.push(v === undefined ? { a } : { a, v }); r.t = now;
  }
  exec(a, v);
  save();
}

/* ================= T-bar ================= */
const tbar = $('#tbar'), thandle = $('.thandle', tbar);
function updateTbar() {
  const p = S.prog, pos = S.tFromTop ? p : 1 - p;
  thandle.style.top = `${pos * (tbar.clientHeight - thandle.offsetHeight)}px`;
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
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  e.preventDefault();
  const d = (e.key === 'ArrowDown') === S.tFromTop ? 0.1 : -0.1;
  S.prog = clamp(S.prog + d, 0, 1); if (S.prog >= 0.999) finishTrans(); else updateTbar();
});
const tbRO = new ResizeObserver(updateTbar); tbRO.observe(tbar);

/* ================= audio ================= */
const dbToGain = (db) => (db <= -60 ? 0 : 10 ** (db / 20));
function ensureAudio() {
  if (live.ac) { if (live.ac.state === 'suspended') live.ac.resume(); return live.ac; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  const ac = new AC();
  const master = ac.createGain(), lim = ac.createDynamicsCompressor(), an = ac.createAnalyser(), mon = ac.createGain();
  an.fftSize = 1024;
  const dest = ac.createMediaStreamDestination();
  master.connect(lim); lim.connect(an); lim.connect(mon); mon.connect(ac.destination); lim.connect(dest);
  live.ac = ac; live.nodes.master = { gain: master, lim, an, mon, dest };
  applyAudio();
  return ac;
}
function mkChain(src) {
  const ac = live.ac;
  const hp = ac.createBiquadFilter(); hp.type = 'highpass';
  const low = ac.createBiquadFilter(); low.type = 'lowshelf'; low.frequency.value = 120;
  const mid = ac.createBiquadFilter(); mid.type = 'peaking'; mid.frequency.value = 1500; mid.Q.value = 0.9;
  const high = ac.createBiquadFilter(); high.type = 'highshelf'; high.frequency.value = 7000;
  const comp = ac.createDynamicsCompressor();
  const fader = ac.createGain(), afv = ac.createGain(), an = ac.createAnalyser();
  an.fftSize = 1024;
  src.connect(hp); hp.connect(low); low.connect(mid); mid.connect(high); high.connect(comp); comp.connect(fader); fader.connect(afv); afv.connect(an); an.connect(live.nodes.master.gain);
  return { src, hp, low, mid, high, comp, fader, afv, an };
}
function chDefaults(i) { S.audio.ch[i] = { db: 0, mute: false, afv: true, ...(S.audio.ch[i] || {}) }; S.audio.ch[i].eq = { ...defEq(), ...(S.audio.ch[i].eq || {}) }; }
function connectChannel(i, el) {
  if (!ensureAudio()) return;
  try { live.nodes[i] = mkChain(live.ac.createMediaElementSource(el)); chDefaults(i); } catch (e) { /* niet koppelbaar */ }
  applyAudio();
}
function connectStream(i, stream) {
  if (!ensureAudio() || live.nodes[i]) return;
  try { live.nodes[i] = mkChain(live.ac.createMediaStreamSource(stream)); chDefaults(i); } catch (e) { /* */ }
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
  if (involves(S.pgm, i)) w = Math.max(w, 1 - S.prog);
  if (S.prog > 0 && involves(S.pvw, i)) w = Math.max(w, S.prog);
  if (S.key.src === i) w = Math.max(w, S.key.a);
  return w * (1 - S.ftb.a) * (1 - S.brb.a);
}
function applyEq(n, eq, t) {
  n.hp.frequency.setTargetAtTime(eq.hp ? 90 : 10, t, 0.02);
  n.low.gain.setTargetAtTime(eq.low, t, 0.02); n.mid.gain.setTargetAtTime(eq.mid, t, 0.02); n.high.gain.setTargetAtTime(eq.high, t, 0.02);
  n.comp.threshold.setTargetAtTime(eq.comp ? -24 : 0, t, 0.02); n.comp.ratio.setTargetAtTime(eq.comp ? 4 : 1, t, 0.02);
  n.comp.knee.value = 6; n.comp.attack.value = 0.005; n.comp.release.value = 0.15;
}
function applyAudio() {
  const m = live.nodes.master;
  if (!m) return;
  const t = live.ac.currentTime;
  m.gain.gain.setTargetAtTime(dbToGain(S.audio.master), t, 0.02);
  m.mon.gain.setTargetAtTime(S.audio.monitor ? 1 : 0, t, 0.02);
  m.lim.threshold.setTargetAtTime(S.audio.limiter ? -2 : 0, t, 0.02); m.lim.ratio.setTargetAtTime(S.audio.limiter ? 20 : 1, t, 0.02);
  m.lim.knee.value = 0; m.lim.attack.value = 0.002; m.lim.release.value = 0.1;
  for (const k of Object.keys(live.nodes)) {
    if (k === 'master') continue;
    const n = live.nodes[k], c = k === 'mic' ? S.audio.mic : S.audio.ch[k];
    if (!c) continue;
    n.fader.gain.setTargetAtTime(c.mute ? 0 : dbToGain(c.db), t, 0.02);
    n.afv.gain.setTargetAtTime(c.afv && k !== 'mic' ? onAirWeight(+k) : 1, t, 0.03);
    if (c.eq) applyEq(n, c.eq, t);
  }
}
const fbuf = new Float32Array(1024);
function level(an) {
  an.getFloatTimeDomainData(fbuf);
  let pk = 0; for (let k = 0; k < fbuf.length; k++) pk = Math.max(pk, Math.abs(fbuf[k]));
  return clamp((20 * Math.log10(pk || 1e-6) + 60) / 60, 0, 1);
}
function updateMeters() {
  for (const m of $$('#audioList .meter i')) { const n = live.nodes[m.dataset.ch]; m.style.width = n ? `${level(n.an) * 100}%` : '0%'; }
}

/* ================= recording (programma + ISO) ================= */
function pickMime() {
  const opts = ['video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  return opts.find((m) => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || '';
}
const stamp = () => { const d = new Date(); return `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}-${pad2(d.getHours())}${pad2(d.getMinutes())}${pad2(d.getSeconds())}`; };
function startRecorder(stream, label, bps, onDone) {
  const mime = pickMime();
  let rec;
  try { rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: bps } : {}); } catch (e) { return null; }
  const chunks = [], t0 = Date.now(), st = stamp();
  rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  rec.onstop = () => {
    const type = rec.mimeType || mime || 'video/webm', blob = new Blob(chunks, { type });
    const name = `regiebank-${label}-${st}.${type.includes('mp4') ? 'mp4' : 'webm'}`;
    live.recs.unshift({ name, blob, url: URL.createObjectURL(blob), dur: (Date.now() - t0) / 1000 });
    onDone && onDone(); renderOut();
  };
  rec.start(1000);
  return rec;
}
function programStream() {
  const stream = pgmC.captureStream(30);
  live.nodes.master?.dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
  return stream;
}
function toggleRec() {
  if (live.recorder) { live.recorder.stop(); live.isoRecs.forEach((r) => r.stop()); live.isoRecs = []; return; }
  if (!window.MediaRecorder || !pgmC.captureStream) { toast('Opnemen niet ondersteund'); return; }
  ensureAudio();
  const rec = startRecorder(programStream(), 'pgm', 6e6, () => { live.recorder = null; $('#recBtn').classList.remove('on'); $('#recTime').textContent = 'REC'; toast('Opname opgeslagen'); });
  if (!rec) { toast('Opname kon niet starten'); return; }
  live.recorder = rec; live.recStart = Date.now();
  $('#recBtn').classList.add('on');
  if (S.iso) {
    for (let i = 0; i < N; i++) {
      const s = live.src[i];
      if (s?.stream && (S.inputs[i].type === 'camera' || S.inputs[i].type === 'remote')) {
        const r = startRecorder(s.stream, `iso${i + 1}`, 5e6);
        if (r) live.isoRecs.push(r);
      }
    }
  }
}
async function shareRec(r) {
  const file = new File([r.blob], r.name, { type: r.blob.type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: r.name }); } catch (e) { /* geannuleerd */ }
  } else toast('Delen niet beschikbaar');
}
function still() {
  pgmC.toBlob(async (blob) => {
    if (!blob) return;
    const free = S.inputs.findIndex((x) => x.type === 'none');
    const i = free < 0 ? N - 1 : free;
    const file = new File([blob], `still-${stamp()}.png`, { type: 'image/png' });
    const m = await addMedia(file);
    S.inputs[i].type = 'image'; S.inputs[i].name = `Still ${i + 1}`; S.inputs[i].fit = 'contain';
    if (m?.id) await attachMedia(i, m.id); else useImageBlob(i, blob, file.name);
    renderAll(); save(); toast(`Still → ingang ${i + 1}`);
  }, 'image/png');
}

/* ================= livestream (WHIP) ================= */
async function startStream() {
  const url = S.stream.url.trim();
  if (!/^https:\/\//.test(url)) { toast('Vul een https WHIP-adres in'); return; }
  ensureAudio();
  setStreamState('Verbinden…');
  const pc = new RTCPeerConnection({ iceServers: RBSignal ? RBSignal.ICE : [] });
  const stream = programStream();
  stream.getTracks().forEach((t) => pc.addTransceiver(t, { direction: 'sendonly', streams: [stream] }));
  try {
    const vt = pc.getTransceivers().find((t) => t.sender.track?.kind === 'video');
    const caps = RTCRtpSender.getCapabilities?.('video');
    if (vt && caps && vt.setCodecPreferences) vt.setCodecPreferences([...caps.codecs.filter((c) => /h264/i.test(c.mimeType)), ...caps.codecs.filter((c) => !/h264/i.test(c.mimeType))]);
    const p = vt.sender.getParameters(); p.encodings = p.encodings?.length ? p.encodings : [{}]; p.encodings[0].maxBitrate = 4.5e6; await vt.sender.setParameters(p).catch(() => {});
  } catch (e) { /* standaard codec */ }
  live.whip = { pc, location: null };
  pc.onconnectionstatechange = () => {
    const s = pc.connectionState;
    setStreamState(s === 'connected' ? 'Live' : s === 'failed' ? 'Mislukt' : s === 'disconnected' ? 'Onderbroken…' : 'Verbinden…');
    $('#streamSt').hidden = s !== 'connected';
  };
  try {
    await pc.setLocalDescription(await pc.createOffer());
    await new Promise((res) => { if (pc.iceGatheringState === 'complete') res(); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') res(); }); setTimeout(res, 2500); });
    const headers = { 'Content-Type': 'application/sdp' };
    if (S.stream.token) headers.Authorization = `Bearer ${S.stream.token}`;
    const r = await fetch(url, { method: 'POST', headers, body: pc.localDescription.sdp });
    if (!r.ok) throw new Error(`Server antwoordde ${r.status}`);
    const loc = r.headers.get('Location');
    live.whip.location = loc ? new URL(loc, url).href : null;
    await pc.setRemoteDescription({ type: 'answer', sdp: await r.text() });
  } catch (e) {
    setStreamState(`Fout: ${e.message || e}`); try { pc.close(); } catch (err) { /* */ } live.whip = null;
  }
  renderOut();
}
async function stopStream() {
  const w = live.whip; if (!w) return;
  live.whip = null;
  try { w.pc.close(); } catch (e) { /* */ }
  if (w.location) { const headers = S.stream.token ? { Authorization: `Bearer ${S.stream.token}` } : {}; fetch(w.location, { method: 'DELETE', headers }).catch(() => {}); }
  $('#streamSt').hidden = true; setStreamState('Gestopt'); renderOut();
}
let streamState = 'Niet verbonden';
function setStreamState(s) { streamState = s; const el = $('#streamState'); if (el) el.textContent = s; }

/* ================= output window / fullscreen ================= */
window.regiebankOutput = pgmC;
function openWin() { const w = window.open('output.html', 'regiebank-uit', 'popup,width=1280,height=720'); if (!w) toast('Venster geblokkeerd'); }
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

/* ================= scenes ================= */
let scenes = [];
try { scenes = JSON.parse(localStorage.getItem('regiebank-scenes') || '[]'); } catch (e) { scenes = []; }
const saveScenes = () => { try { localStorage.setItem('regiebank-scenes', JSON.stringify(scenes)); } catch (e) { toast('Opslag vol'); } };
async function recallScene(name) {
  const sc = scenes.find((s) => s.name === name);
  if (!sc) return;
  const d = sc.data;
  d.inputs.forEach((x, i) => {
    const cur = S.inputs[i];
    const changed = cur.type !== x.type || cur.mediaId !== x.mediaId || cur.deviceId !== x.deviceId;
    Object.assign(cur, x);
    if (changed) startInput(i).then(renderInputs);
  });
  assignSnap(d);
  S.prog = 0; S.auto = false;
  KEYERS.forEach((k) => { S[k].on = !!d.onAir?.[k]; });
  if (S.dsk2.mediaId) loadLogo(S.dsk2.mediaId);
  renderAll(); updateTbar(); applyAudio(); toast(`Scène: ${name}`);
}

/* ================= macros ================= */
async function runMacro(i) {
  const m = S.macros[i];
  if (!m.steps.length) { toast('Macro is leeg'); return; }
  if (live.macro) { live.macro.stop = true; if (live.macro.i === i) return; }
  const run = { i, stop: false }; live.macro = run; renderMacroBtns();
  for (const st of m.steps) {
    if (run.stop) break;
    if (st.a === 'wait') { const end = Date.now() + st.v * 1000; while (Date.now() < end && !run.stop) await sleep(30); }
    else exec(st.a, st.v);
  }
  if (live.macro === run) live.macro = null;
  renderMacroBtns(); save();
}
function describe(st) {
  const A = ACTIONS[st.a]; if (!A) return st.a;
  let v = '';
  if (A.v === 'src') v = srcName(st.v);
  else if (A.v === 'keyer') v = KEYER_NAMES[st.v] || st.v;
  else if (A.v) v = String(st.v);
  return v ? `${A.n}: ${v}` : A.n;
}
const KEYER_NAMES = { key: 'Key 1', dsk1: 'Naambalk', dsk2: 'Logo', ticker: 'Lichtkrant', score: 'Scorebord', count: 'Aftelklok', brb: 'Pauzescherm' };
const srcName = (s) => (s === 'black' ? 'Zwart' : s === 'bars' ? 'Testbeeld' : s === 'ss' ? 'SuperSource' : `${s + 1} ${S.inputs[s]?.name || ''}`);

/* ================= tennis score ================= */
function scorePoint(w) {
  const sc = S.score, o = 1 - w;
  sc.hist.push(JSON.stringify({ sets: sc.sets, pts: sc.pts, serve: sc.serve }));
  if (sc.hist.length > 200) sc.hist.shift();
  if (sc.mode === 'simple') { sc.pts[w]++; return; }
  const cur = sc.sets[sc.sets.length - 1], tb = cur[0] === 6 && cur[1] === 6;
  sc.pts[w]++;
  const need = tb ? 7 : 4;
  if (sc.pts[w] >= need && sc.pts[w] - sc.pts[o] >= 2) {
    cur[w]++; sc.pts = [0, 0]; sc.serve = 1 - sc.serve;
    if (((cur[w] >= 6 && cur[w] - cur[o] >= 2) || cur[w] === 7) && sc.sets.length < 5) sc.sets.push([0, 0]);
  }
}
function scoreUndo() { const sc = S.score, h = sc.hist.pop(); if (h) Object.assign(sc, JSON.parse(h)); }
function scoreReset() { Object.assign(S.score, { sets: [[0, 0]], pts: [0, 0], serve: 0, hist: [] }); }
function countStart() { const c = S.count; if (c.remain <= 0) c.remain = c.mins * 60; c.end = Date.now() + c.remain * 1000; c.running = true; }
function countPause() { const c = S.count; c.remain = countRemain(); c.running = false; }
function countReset() { const c = S.count; c.running = false; c.remain = c.mins * 60; }

/* ================= UI: buses / panel ================= */
const busSrcs = () => [...Array(N).keys(), 'ss', 'black', 'bars'];
const busName = (s) => (s === 'black' ? ['BLK', 'Zwart'] : s === 'bars' ? ['BARS', 'Test'] : s === 'ss' ? ['SSRC', 'Super'] : [String(s + 1), S.inputs[s].name]);
function renderBuses() {
  for (const [id, cur] of [['pgmBus', S.pgm], ['pvwBus', S.pvw]]) {
    $('#' + id).innerHTML = busSrcs().map((s) => {
      const [a, b] = busName(s);
      return `<button class="bk ${s === cur ? (id === 'pgmBus' ? 'pgm' : 'pvw') : ''}" data-s="${s}">${esc(a)}<small>${esc(b)}</small></button>`;
    }).join('');
  }
  $('#onAir').classList.toggle('live', S.pgm !== 'black' && S.ftb.a < 1);
  $$('#inputList .num').forEach((n) => { const i = +n.dataset.i; n.className = `num ${onAirWeight(i) > 0 ? 'pgm' : involves(S.pvw, i) ? 'pvw' : ''}`; });
  sendTally();
}
const parseSrc = (v) => (/^\d$/.test(v) ? +v : v);
$('#pgmBus').addEventListener('click', (e) => { const b = e.target.closest('.bk'); if (b) act('pgm', parseSrc(b.dataset.s)); });
$('#pvwBus').addEventListener('click', (e) => { const b = e.target.closest('.bk'); if (b) act('pvw', parseSrc(b.dataset.s)); });
const STYLES = [['mix', 'MIX'], ['dip', 'DIP'], ['wipe', 'WIPE'], ['push', 'PUSH']];
const RATES = [0.5, 1, 2];
function renderTransSel() {
  $('#styles').innerHTML = STYLES.map(([k, n]) => `<button data-st="${k}" class="${S.trans.style === k ? 'on' : ''}">${n}</button>`).join('');
  $('#rates').innerHTML = RATES.map((r) => `<button data-r="${r}" class="${S.trans.rate === r ? 'on' : ''}">${String(r).replace('.', ',')}s</button>`).join('');
}
function renderMacroBtns() {
  $('#macroBtns').innerHTML = [0, 1, 2, 3].map((i) => `<button data-m="${i}" class="${live.macro?.i === i ? 'on' : ''} ${S.macros[i].steps.length ? '' : 'empty'}" title="${esc(S.macros[i].name)}">M${i + 1}</button>`).join('');
}
$('#styles').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) act('style', b.dataset.st); });
$('#rates').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) act('rate', +b.dataset.r); });
$('#macroBtns').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) runMacro(+b.dataset.m); });
function renderKeys() { $$('.key').forEach((b) => b.classList.toggle('on', S[b.dataset.k].on)); }
$$('.key').forEach((b) => b.addEventListener('click', () => { const k = b.dataset.k; act(S[k].on ? 'off' : 'on', k); }));
$('#cutBtn').addEventListener('click', () => act('cut'));
$('#autoBtn').addEventListener('click', () => act('auto'));
$('#ftbBtn').addEventListener('click', () => act('ftb'));
$('#recBtn').addEventListener('click', () => act('rec'));
$('#fullBtn').addEventListener('click', openFs);
$('#winBtn').addEventListener('click', openWin);
$('#fsClose').addEventListener('click', closeFs);

/* ================= UI: tabs ================= */
const paneOn = (id) => $('#pane-' + id).classList.contains('on');
$$('.tab').forEach((t) => t.addEventListener('click', () => {
  $$('.tab').forEach((x) => x.classList.toggle('on', x === t));
  $$('.pane').forEach((p) => p.classList.toggle('on', p.id === 'pane-' + t.dataset.tab));
  ({ audio: renderAudio, out: renderOut, macros: renderMacros, scenes: renderScenes, keys: renderKeysPane })[t.dataset.tab]?.();
}));

/* ================= UI: media pool ================= */
const mb = (n) => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.round(n / 1e3)} kB`);
function renderMediaPool() {
  $('#mediaPool').innerHTML = `<div class="card"><h3>Media pool <span class="note" style="margin-left:auto">${live.media.length} bestand${live.media.length === 1 ? '' : 'en'}</span></h3>
    <div class="row"><span class="sbtn file">Toevoegen<input type="file" accept="video/*,image/*" multiple data-mp="add"></span></div>
    ${live.media.map((m) => `<div class="row mrow"><span class="mk">${m.kind === 'video' ? 'VID' : 'IMG'}</span><span class="mname">${esc(m.name)}</span><span class="note">${mb(m.size)}</span><button class="sbtn x" data-del="${esc(m.id)}" aria-label="Verwijder">✕</button></div>`).join('')}
  </div>`;
}
$('#mediaPool').addEventListener('change', async (e) => {
  if (e.target.dataset.mp !== 'add') return;
  for (const f of e.target.files) await addMedia(f);
  renderInputs(); renderKeysPane();
});
$('#mediaPool').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-del]'); if (!b) return;
  if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Zeker?'; setTimeout(() => { if (b.isConnected) { b.dataset.sure = ''; b.textContent = '✕'; } }, 2500); return; }
  await MediaDB.del(b.dataset.del).catch(() => {});
  await refreshMedia(); renderInputs();
});

/* ================= UI: inputs pane ================= */
function mediaSel(kind, cur, f = 'media') {
  const items = live.media.filter((m) => m.kind === kind);
  return `<select data-f="${f}"><option value="">${items.length ? 'Kies uit media pool…' : 'Media pool is leeg'}</option>${items.map((m) => `<option value="${esc(m.id)}" ${cur === m.id ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select>`;
}
function fitSel(inp) {
  return `<select data-f="fit" style="flex:0 1 120px">${[['cover', 'Vullen'], ['contain', 'Passend'], ['fill', 'Uitrekken']].map(([k, n]) => `<option value="${k}" ${inp.fit === k ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
}
function inputCard(inp, i) {
  const s = live.src[i];
  const typeSel = `<select data-f="type">${Object.entries(TYPES).map(([k, n]) => `<option value="${k}" ${inp.type === k ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
  let extra = '';
  if (inp.type === 'camera') {
    const cams = live.devices.filter((d) => d.kind === 'videoinput');
    extra = `<div class="row"><label>Apparaat</label><select data-f="deviceId"><option value="">Voorcamera (standaard)</option>${cams.map((d, k) => `<option value="${esc(d.deviceId)}" ${inp.deviceId === d.deviceId ? 'selected' : ''}>${esc(d.label || 'Camera ' + (k + 1))}</option>`).join('')}</select></div>
      <div class="row"><label>Beeld</label>${fitSel(inp)}<button class="sbtn ${inp.mirror ? 'on' : ''}" data-act="mirror">Spiegel</button><button class="sbtn" data-act="restart">Herstart</button></div>`;
  } else if (inp.type === 'remote') {
    const link = camLink(i), connected = s?.stream && !s.status;
    extra = `<div class="remote"><div class="qr">${qrSvg(link)}</div><div class="rinfo">
      <p class="note">${connected ? '<span class="ok">● Verbonden</span>' : 'Scan met de iPhone-camera. Zelfde wifi als de iPad.'}</p>
      <p class="note mono">Regie ${esc(room)} · ingang ${i + 1}</p>
      <div class="row"><button class="sbtn" data-act="copy">Kopieer link</button><button class="sbtn" data-act="reconnect">Opnieuw</button></div></div></div>
      <div class="row"><label>Beeld</label>${fitSel(inp)}<button class="sbtn ${inp.mirror ? 'on' : ''}" data-act="mirror">Spiegel</button></div>`;
  } else if (inp.type === 'video') {
    extra = `<div class="row">${mediaSel('video', inp.mediaId)}<span class="sbtn file">Nieuw<input type="file" accept="video/*" data-f="file"></span></div>
      ${s?.el ? `<div class="row"><button class="sbtn" data-act="play">Afspelen</button><button class="sbtn" data-act="pause">Pauze</button><button class="sbtn" data-act="rewind">Naar begin</button></div>` : ''}
      <div class="row"><button class="sbtn ${inp.loop ? 'on' : ''}" data-act="loop">Herhalen</button><button class="sbtn ${inp.startOnAir ? 'on' : ''}" data-act="soa">Start bij live</button>${fitSel(inp)}</div>`;
  } else if (inp.type === 'image') {
    extra = `<div class="row">${mediaSel('image', inp.mediaId)}<span class="sbtn file">Nieuw<input type="file" accept="image/*" data-f="file"></span></div><div class="row"><label>Beeld</label>${fitSel(inp)}</div>`;
  } else if (inp.type === 'color') {
    extra = `<div class="row"><label>Kleur</label><input type="color" data-f="color" value="${esc(inp.color)}"></div>`;
  }
  const st = s?.status ? `<p class="note warn">${esc(s.status)}</p>` : '';
  return `<div class="card" data-i="${i}"><h3><span class="num" data-i="${i}">${i + 1}</span>${esc(TYPES[inp.type])}</h3>
    <div class="row"><label>Naam</label><input type="text" maxlength="16" data-f="name" value="${esc(inp.name)}"></div>
    <div class="row"><label>Bron</label>${typeSel}</div>${extra}${st}</div>`;
}
function renderInputs() {
  if (document.activeElement?.closest?.('#inputList') && document.activeElement.matches('input[type=text]')) { renderBuses(); return; }
  $('#inputList').innerHTML = S.inputs.map(inputCard).join('');
  renderBuses();
}
const inputList = $('#inputList');
inputList.addEventListener('change', async (e) => {
  const card = e.target.closest('.card'); if (!card) return;
  const i = +card.dataset.i, f = e.target.dataset.f, inp = S.inputs[i];
  if (f === 'type') return setType(i, e.target.value);
  if (f === 'deviceId') { inp.deviceId = e.target.value; startCamera(i); }
  if (f === 'fit') inp.fit = e.target.value;
  if (f === 'color') inp.color = e.target.value;
  if (f === 'media') { await attachMedia(i, e.target.value); renderAll(); }
  if (f === 'file' && e.target.files[0]) {
    const file = e.target.files[0], m = await addMedia(file);
    if (m?.id) await attachMedia(i, m.id);
    else { inp.type = m.kind; if (m.kind === 'video') useVideoBlob(i, file, file.name); else useImageBlob(i, file, file.name); }
    renderAll();
  }
  save();
});
inputList.addEventListener('input', (e) => {
  const card = e.target.closest('.card'); if (!card) return;
  const i = +card.dataset.i;
  if (e.target.dataset.f === 'name') { S.inputs[i].name = e.target.value; renderBuses(); save(); }
  if (e.target.dataset.f === 'color') S.inputs[i].color = e.target.value;
});
inputList.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const i = +b.closest('.card').dataset.i, inp = S.inputs[i], el = live.src[i]?.el;
  const a = b.dataset.act;
  if (a === 'mirror') inp.mirror = !inp.mirror;
  if (a === 'restart') startCamera(i);
  if (a === 'reconnect') { stopSource(i); live.src[i] = { status: 'Wacht op iPhone…' }; requestRemote(i); renderInputs(); }
  if (a === 'copy') { try { await navigator.clipboard.writeText(camLink(i)); toast('Link gekopieerd'); } catch (err) { toast(camLink(i)); } }
  if (a === 'play') el?.play().catch(() => {});
  if (a === 'pause') el?.pause();
  if (a === 'rewind' && el) el.currentTime = 0;
  if (a === 'loop') { inp.loop = !inp.loop; if (el) el.loop = inp.loop; }
  if (a === 'soa') inp.startOnAir = !inp.startOnAir;
  if (['mirror', 'loop', 'soa'].includes(a)) { b.classList.toggle('on'); save(); }
});

/* ================= UI: audio pane ================= */
const dbTxt = (v) => (v <= -60 ? '−∞' : (v > 0 ? '+' : '') + v + ' dB');
function eqBlock(c) {
  const eq = c.eq || defEq();
  const r = (f, n) => `<div class="row"><label>${n}</label><input type="range" min="-12" max="12" step="1" value="${eq[f]}" data-eq="${f}"><span class="val">${(eq[f] > 0 ? '+' : '') + eq[f]} dB</span></div>`;
  return `<div class="eq"><div class="row"><button class="sbtn ${eq.hp ? 'on' : ''}" data-eqt="hp">Laag-cut</button><button class="sbtn ${eq.comp ? 'on' : ''}" data-eqt="comp">Compressor</button></div>${r('low', 'Laag')}${r('mid', 'Midden')}${r('high', 'Hoog')}</div>`;
}
function chCard(id, name, c, opts = {}) {
  return `<div class="card" data-ch="${id}"><h3>${esc(name)}${opts.head || ''}</h3>
    ${opts.top || ''}
    <div class="row"><input type="range" min="-60" max="10" step="1" value="${c.db}" data-a="db" aria-label="Volume ${esc(name)}"><span class="val">${dbTxt(c.db)}</span></div>
    <div class="meter"><i data-ch="${id}"></i></div>
    <div class="row"><button class="sbtn red ${c.mute ? 'on' : ''}" data-a="mute">Dempen</button>${opts.afv ? `<button class="sbtn ${c.afv ? 'on' : ''}" data-a="afv" title="Audio volgt video">Volgt beeld</button>` : ''}<button class="sbtn ${live.eqOpen?.[id] ? 'on' : ''}" data-a="eqo">EQ</button></div>
    ${live.eqOpen?.[id] ? eqBlock(c) : ''}</div>`;
}
function renderAudio() {
  live.eqOpen = live.eqOpen || {};
  const mics = live.devices.filter((d) => d.kind === 'audioinput'), m = S.audio.mic;
  let h = `<div class="card" data-ch="master"><h3>Master</h3>
    <div class="row"><input type="range" min="-60" max="10" step="1" value="${S.audio.master}" data-a="db" aria-label="Mastervolume"><span class="val">${dbTxt(S.audio.master)}</span></div>
    <div class="meter"><i data-ch="master"></i></div>
    <div class="row"><button class="sbtn ${S.audio.monitor ? 'on' : ''}" data-a="monitor">Meeluisteren</button><button class="sbtn ${S.audio.limiter ? 'on' : ''}" data-a="limiter">Limiter</button></div></div>`;
  h += chCard('mic', 'Microfoon (iPad)', m, { top: `<div class="row"><button class="sbtn ${m.on ? 'on' : ''}" data-a="micon">${m.on ? 'Aan' : 'Uit'}</button><select data-a="micdev"><option value="">Standaard microfoon</option>${mics.map((d, k) => `<option value="${esc(d.deviceId)}" ${m.deviceId === d.deviceId ? 'selected' : ''}>${esc(d.label || 'Microfoon ' + (k + 1))}</option>`).join('')}</select></div>` });
  const chs = S.inputs.filter((x) => live.nodes[x.i]);
  h += chs.map((x) => chCard(x.i, `${x.i + 1}  ${x.name}`, S.audio.ch[x.i], { afv: true })).join('');
  if (!chs.length) h += `<p class="note">Videobestanden en iPhone-camera's krijgen hier vanzelf een kanaal.</p>`;
  $('#audioList').innerHTML = h;
}
const audioList = $('#audioList');
const chState = (id) => (id === 'mic' ? S.audio.mic : id === 'master' ? null : S.audio.ch[id]);
audioList.addEventListener('input', (e) => {
  const id = e.target.closest('.card')?.dataset.ch, v = +e.target.value;
  if (e.target.dataset.a === 'db') {
    if (id === 'master') S.audio.master = v; else chState(id).db = v;
    e.target.nextElementSibling.textContent = dbTxt(v);
  } else if (e.target.dataset.eq) {
    chState(id).eq[e.target.dataset.eq] = v; e.target.nextElementSibling.textContent = `${v > 0 ? '+' : ''}${v} dB`;
  } else return;
  applyAudio(); save();
});
audioList.addEventListener('change', (e) => {
  if (e.target.dataset.a === 'micdev') { S.audio.mic.deviceId = e.target.value; if (S.audio.mic.on) setMic(true); }
  save();
});
audioList.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const id = b.closest('.card').dataset.ch, a = b.dataset.a;
  if (b.dataset.eqt) { const c = chState(id); c.eq[b.dataset.eqt] = !c.eq[b.dataset.eqt]; b.classList.toggle('on'); applyAudio(); save(); return; }
  if (a === 'monitor') S.audio.monitor = !S.audio.monitor;
  else if (a === 'limiter') S.audio.limiter = !S.audio.limiter;
  else if (a === 'micon') { setMic(!S.audio.mic.on); return; }
  else if (a === 'eqo') { live.eqOpen[id] = !live.eqOpen[id]; renderAudio(); return; }
  else { const c = chState(id); c[a] = !c[a]; }
  b.classList.toggle('on'); applyAudio(); save();
});

/* ================= UI: graphics pane ================= */
function rng(f, lbl, min, max, step, val, fmt) {
  return `<div class="row"><label>${lbl}</label><input type="range" data-f="${f}" min="${min}" max="${max}" step="${step}" value="${val}" data-fmt="${fmt}"><span class="val">${FMT[fmt](val)}</span></div>`;
}
const FMT = { pct: (v) => Math.round(v * 100) + '%', int: (v) => Math.round(v * 100), px: (v) => v + ' px', raw: (v) => v, neg: (v) => Math.round(-v * 100) };
const txt = (f, lbl, val, max = 60) => `<div class="row"><label>${lbl}</label><input type="text" data-f="${f}" maxlength="${max}" value="${esc(val)}"></div>`;
const onBtn = (k) => `<button class="sbtn red ${S[k].on ? 'on' : ''}" data-onair="${k}" style="margin-left:auto">${S[k].on ? 'LIVE' : 'Uit'}</button>`;
const inSel = (f, cur, attr = 'data-f') => `<select ${attr}="${f}">${S.inputs.map((x, i) => `<option value="${i}" ${cur === i ? 'selected' : ''}>${i + 1}  ${esc(x.name)}</option>`).join('')}</select>`;
function renderKeysPane() {
  if (document.activeElement?.closest?.('#keyForm') && document.activeElement.matches('input[type=text]')) return;
  const k = S.key, d1 = S.dsk1, d2 = S.dsk2, tr = S.trans, ss = S.ss, tk = S.ticker, sc = S.score, ct = S.count, bb = S.brb;
  const nBox = SS_LAYOUTS[ss.layout].length;
  $('#keyForm').innerHTML = `
  <div class="card" data-g="key"><h3>Key 1 ${onBtn('key')}</h3>
    <div class="row"><label>Bron</label>${inSel('src', k.src)}</div>
    <div class="row"><label>Soort</label><button class="sbtn ${k.mode === 'pip' ? 'on' : ''}" data-mode="pip">Beeld-in-beeld</button><button class="sbtn ${k.mode === 'chroma' ? 'on' : ''}" data-mode="chroma">Chroma key</button></div>
    <div class="row"><label>Plaats</label>${[['LB', -1, -1], ['RB', 1, -1], ['LO', -1, 1], ['RO', 1, 1]].map(([n, x, y]) => `<button class="sbtn" data-pos="${x},${y}">${n}</button>`).join('')}<button class="sbtn" data-pos="0,0,1">Vol</button></div>
    ${rng('size', 'Grootte', 0.1, 1, 0.01, k.size, 'pct')}${rng('x', 'Horizontaal', -1, 1, 0.01, k.x, 'int')}${rng('y', 'Verticaal', -1, 1, 0.01, k.y, 'int')}
    ${k.mode === 'pip' ? `${rng('border', 'Rand', 0, 20, 1, k.border, 'px')}<div class="row"><label>Randkleur</label><input type="color" data-f="bcolor" value="${esc(k.bcolor)}"></div>`
      : `<div class="row"><label>Sleutelkleur</label><button class="sbtn" data-kc="#00ff00">Groen</button><button class="sbtn" data-kc="#0040ff">Blauw</button><input type="color" data-f="kcolor" value="${esc(k.kcolor)}"></div>
      ${rng('sim', 'Bereik', 0, 0.6, 0.01, k.sim, 'pct')}${rng('smooth', 'Zachte rand', 0.01, 0.4, 0.01, k.smooth, 'pct')}${rng('spill', 'Groenzweem', 0, 1, 0.05, k.spill, 'pct')}`}
  </div>
  <div class="card" data-g="ss"><h3>SuperSource</h3>
    <div class="row"><label>Indeling</label>${[['2', '2 naast elkaar'], ['3', '1 groot + 2'], ['4', '4 vakken']].map(([v, n]) => `<button class="sbtn ${ss.layout === v ? 'on' : ''}" data-ssl="${v}">${n}</button>`).join('')}</div>
    ${Array.from({ length: nBox }, (_, b) => `<div class="row"><label>Vak ${b + 1}</label>${inSel(b, ss.boxes[b], 'data-box')}</div>`).join('')}
    ${rng('border', 'Rand', 0, 12, 1, ss.border, 'px')}
    <div class="row"><label>Kleuren</label><input type="color" data-f="bg" value="${esc(ss.bg)}" aria-label="Achtergrond"><input type="color" data-f="bcolor" value="${esc(ss.bcolor)}" aria-label="Rand"></div>
  </div>
  <div class="card" data-g="dsk1"><h3>Naambalk ${onBtn('dsk1')}</h3>
    ${txt('name', 'Naam', d1.name, 40)}${txt('sub', 'Functie', d1.sub)}
    <div class="row"><label>Plaats</label>${[['left', 'Links'], ['center', 'Midden'], ['right', 'Rechts']].map(([v, n]) => `<button class="sbtn ${d1.pos === v ? 'on' : ''}" data-tpos="${v}">${n}</button>`).join('')}<input type="color" data-f="accent" value="${esc(d1.accent)}" aria-label="Accentkleur"></div>
  </div>
  <div class="card" data-g="dsk2"><h3>Logo ${onBtn('dsk2')}</h3>
    <div class="row">${mediaSel('image', d2.mediaId, 'logomedia')}<span class="sbtn file">Nieuw<input type="file" accept="image/*" data-f="logo"></span></div>
    <div class="row"><label>Hoek</label>${[['tl', 'LB'], ['tr', 'RB'], ['bl', 'LO'], ['br', 'RO']].map(([v, n]) => `<button class="sbtn ${d2.corner === v ? 'on' : ''}" data-corner="${v}">${n}</button>`).join('')}</div>
    ${rng('size', 'Grootte', 0.05, 0.4, 0.01, d2.size, 'pct')}${rng('opacity', 'Dekking', 0.1, 1, 0.05, d2.opacity, 'pct')}
  </div>
  <div class="card" data-g="ticker"><h3>Lichtkrant ${onBtn('ticker')}</h3>
    ${txt('text', 'Tekst', tk.text, 300)}${rng('speed', 'Snelheid', 30, 300, 10, tk.speed, 'raw')}
    <div class="row"><label>Accent</label><input type="color" data-f="bg" value="${esc(tk.bg)}"></div>
  </div>
  <div class="card" data-g="score"><h3>Scorebord ${onBtn('score')}</h3>
    <div class="row"><label>Soort</label><button class="sbtn ${sc.mode === 'tennis' ? 'on' : ''}" data-smode="tennis">Tennis</button><button class="sbtn ${sc.mode === 'simple' ? 'on' : ''}" data-smode="simple">Punten</button></div>
    ${txt('p1', 'Speler 1', sc.p1, 24)}${txt('p2', 'Speler 2', sc.p2, 24)}
    <div class="scoreview mono">${scoreRows().rows.map((r) => esc(r.join('  '))).join('<br>')}</div>
    <div class="row"><button class="sbtn big2" data-sc="p0">+ ${esc(sc.p1)}</button><button class="sbtn big2" data-sc="p1">+ ${esc(sc.p2)}</button></div>
    <div class="row"><button class="sbtn" data-sc="undo">Ongedaan</button>${sc.mode === 'tennis' ? '<button class="sbtn" data-sc="serve">Opslag wisselen</button>' : ''}<button class="sbtn" data-sc="reset">Reset</button></div>
  </div>
  <div class="card" data-g="count"><h3>Aftelklok ${onBtn('count')}</h3>
    ${txt('label', 'Tekst', ct.label, 40)}${rng('mins', 'Minuten', 1, 60, 1, ct.mins, 'raw')}
    <div class="row"><button class="sbtn ${ct.running ? 'on' : ''}" data-ct="start">Start</button><button class="sbtn" data-ct="pause">Pauze</button><button class="sbtn" data-ct="reset">Reset</button><span class="val mono" id="ctView" style="width:auto;margin-left:auto"></span></div>
  </div>
  <div class="card" data-g="brb"><h3>Pauzescherm ${onBtn('brb')}</h3>
    ${txt('title', 'Titel', bb.title, 40)}${txt('sub', 'Ondertitel', bb.sub, 80)}
    <div class="row"><label>Achtergrond</label><input type="color" data-f="bg" value="${esc(bb.bg)}"></div>
  </div>
  <div class="card" data-g="trans"><h3>Overgang</h3>
    ${tr.style === 'wipe' ? `<div class="row"><label>Patroon</label>${[['h', 'Horizontaal'], ['v', 'Verticaal'], ['circle', 'Cirkel'], ['diamond', 'Ruit']].map(([v, n]) => `<button class="sbtn ${tr.wipe === v ? 'on' : ''}" data-wipe="${v}">${n}</button>`).join('')}</div>` : ''}
    ${tr.style === 'dip' ? `<div class="row"><label>Dipkleur</label><input type="color" data-f="dip" value="${esc(tr.dip)}"></div>` : `<p class="note">${tr.style === 'mix' || tr.style === 'push' ? 'Geen extra instellingen.' : ''}</p>`}
    <p class="note kbd">1–8 preview · ⇧1–8 live · 9 SSRC · spatie cut · ↵ auto · F ftb · K key · T naam · L logo · R rec · ⌥1–4 macro</p>
  </div>`;
}
const keyForm = $('#keyForm');
const grp = (e) => e.target.closest('.card')?.dataset.g;
const grpObj = (g) => (g === 'trans' ? S.trans : S[g]);
keyForm.addEventListener('input', (e) => {
  const g = grp(e), f = e.target.dataset.f; if (!g || !f || f === 'logo' || f === 'logomedia') return;
  if (e.target.tagName === 'SELECT') return;
  const o = grpObj(g);
  o[f] = e.target.type === 'range' ? +e.target.value : e.target.value;
  if (e.target.type === 'range') e.target.nextElementSibling.textContent = FMT[e.target.dataset.fmt](+e.target.value);
  if (g === 'count' && f === 'mins' && !S.count.running) S.count.remain = S.count.mins * 60;
  if (g === 'score') { const v = $('.scoreview', keyForm); if (v) v.innerHTML = scoreRows().rows.map((r) => esc(r.join('  '))).join('<br>'); }
  save();
});
async function loadLogo(id) {
  const rec = id ? await mediaBlob(id) : null;
  if (!rec) { live.logo = null; return; }
  const img = new Image(); img.src = URL.createObjectURL(rec.blob); live.logo = img;
}
keyForm.addEventListener('change', async (e) => {
  const f = e.target.dataset.f, g = grp(e);
  if (e.target.dataset.box !== undefined) { S.ss.boxes[+e.target.dataset.box] = +e.target.value; renderBuses(); save(); return; }
  if (g === 'key' && f === 'src') { S.key.src = +e.target.value; save(); }
  if (f === 'logomedia') { S.dsk2.mediaId = e.target.value; await loadLogo(S.dsk2.mediaId); save(); }
  if (f === 'logo' && e.target.files[0]) {
    const m = await addMedia(e.target.files[0]);
    if (m?.id) { S.dsk2.mediaId = m.id; await loadLogo(m.id); } else { const img = new Image(); img.src = URL.createObjectURL(e.target.files[0]); live.logo = img; }
    renderKeysPane(); save();
  }
});
keyForm.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const ds = b.dataset;
  if (ds.onair) { act(S[ds.onair].on ? 'off' : 'on', ds.onair); }
  else if (ds.mode) S.key.mode = ds.mode;
  else if (ds.pos) { const [x, y, full] = ds.pos.split(',').map(Number); if (full) Object.assign(S.key, { size: 1, x: 0, y: 0 }); else { Object.assign(S.key, { x, y }); if (S.key.size > 0.6) S.key.size = 0.33; } }
  else if (ds.kc) S.key.kcolor = ds.kc;
  else if (ds.ssl) { S.ss.layout = ds.ssl; renderBuses(); }
  else if (ds.tpos) S.dsk1.pos = ds.tpos;
  else if (ds.corner) S.dsk2.corner = ds.corner;
  else if (ds.wipe) S.trans.wipe = ds.wipe;
  else if (ds.smode) { S.score.mode = ds.smode; scoreReset(); }
  else if (ds.sc) { if (ds.sc === 'p0') scorePoint(0); else if (ds.sc === 'p1') scorePoint(1); else if (ds.sc === 'undo') scoreUndo(); else if (ds.sc === 'serve') S.score.serve = 1 - S.score.serve; else if (ds.sc === 'reset') scoreReset(); }
  else if (ds.ct) { if (ds.ct === 'start') countStart(); else if (ds.ct === 'pause') countPause(); else countReset(); }
  else return;
  renderKeysPane(); save();
});

/* ================= UI: macros pane ================= */
function valueField(a, v) {
  const A = ACTIONS[a];
  if (!A?.v) return '';
  if (A.v === 'src') return `<select data-mv>${busSrcs().map((s) => `<option value="${s}" ${v === s ? 'selected' : ''}>${esc(srcName(s))}</option>`).join('')}</select>`;
  if (A.v === 'keyer') return `<select data-mv>${KEYERS.map((k) => `<option value="${k}" ${v === k ? 'selected' : ''}>${KEYER_NAMES[k]}</option>`).join('')}</select>`;
  if (A.v === 'style') return `<select data-mv>${STYLES.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select>`;
  if (A.v === 'scene') return `<select data-mv>${scenes.length ? scenes.map((s) => `<option value="${esc(s.name)}">${esc(s.name)}</option>`).join('') : '<option value="">Geen scènes</option>'}</select>`;
  return `<input type="text" inputmode="decimal" data-mv value="${a === 'wait' ? 1 : 1}" style="flex:0 1 70px">`;
}
function renderMacros() {
  const rec = live.mrec;
  $('#macroForm').innerHTML = S.macros.map((m, i) => `<div class="card" data-m="${i}">
    <h3>M${i + 1}<input type="text" class="mname-in" data-mn value="${esc(m.name)}" maxlength="24" aria-label="Naam macro ${i + 1}"></h3>
    <ol class="steps">${m.steps.map((st, k) => `<li><span>${esc(describe(st))}</span><button class="sbtn x" data-delstep="${k}" aria-label="Verwijder stap">✕</button></li>`).join('') || '<li class="note">Nog geen stappen</li>'}</ol>
    <div class="row addstep"><select data-ma>${Object.entries(ACTIONS).map(([k, A]) => `<option value="${k}">${A.n}</option>`).join('')}</select><span class="mvslot">${valueField('pvw', 0)}</span><button class="sbtn" data-addstep>+</button></div>
    <div class="row"><button class="sbtn ${live.macro?.i === i ? 'on' : ''}" data-run>${live.macro?.i === i ? 'Stop' : 'Afspelen'}</button><button class="sbtn red ${rec?.i === i ? 'on' : ''}" data-rec>${rec?.i === i ? 'Stop opnemen' : 'Opnemen'}</button><button class="sbtn" data-clear>Wissen</button></div>
  </div>`).join('') + '<p class="note">Opnemen legt vast wat je op het paneel doet, met de wachttijden ertussen. M1–M4 staan op het paneel.</p>';
}
const macroForm = $('#macroForm');
macroForm.addEventListener('change', (e) => {
  if (e.target.matches('[data-ma]')) e.target.parentElement.querySelector('.mvslot').innerHTML = valueField(e.target.value, undefined);
});
macroForm.addEventListener('input', (e) => {
  if (!e.target.matches('[data-mn]')) return;
  S.macros[+e.target.closest('.card').dataset.m].name = e.target.value; renderMacroBtns(); save();
});
macroForm.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const card = b.closest('.card'), i = +card.dataset.m, m = S.macros[i];
  if (b.dataset.delstep !== undefined) m.steps.splice(+b.dataset.delstep, 1);
  else if (b.dataset.addstep !== undefined) {
    const a = $('[data-ma]', card).value, fld = $('[data-mv]', card), A = ACTIONS[a];
    let v = fld ? fld.value : undefined;
    if (A.v === 'src') v = parseSrc(v); else if (A.v === 'num') { v = parseFloat(String(v).replace(',', '.')); if (!(v > 0)) { toast('Vul een getal in'); return; } }
    m.steps.push(v === undefined ? { a } : { a, v });
  } else if (b.dataset.run !== undefined) { if (live.macro?.i === i) live.macro.stop = true; else runMacro(i); }
  else if (b.dataset.rec !== undefined) {
    if (live.mrec?.i === i) { m.steps = live.mrec.steps; live.mrec = null; toast(`M${i + 1}: ${m.steps.length} stappen`); }
    else { live.mrec = { i, steps: [], t: Date.now() }; toast(`M${i + 1} neemt op`); }
  } else if (b.dataset.clear !== undefined) m.steps = [];
  else return;
  renderMacros(); renderMacroBtns(); save();
});

/* ================= UI: scenes pane ================= */
function renderScenes() {
  $('#sceneForm').innerHTML = `<div class="card"><h3>Nieuwe scène</h3>
    <div class="row"><input type="text" id="sceneName" maxlength="30" placeholder="Bijv. Interview" aria-label="Naam scène"><button class="sbtn" data-sv>Bewaar</button></div>
    <p class="note">Bewaart ingangen, overgang, keyers, graphics en audio. Bestanden uit de media pool komen mee terug.</p></div>
    ${scenes.map((s, k) => `<div class="card scene" data-k="${k}"><h3>${esc(s.name)}<span class="note" style="margin-left:auto">${esc(new Date(s.at).toLocaleString('nl-NL', { dateStyle: 'short', timeStyle: 'short' }))}</span></h3>
      <div class="row"><button class="sbtn" data-load>Laden</button><button class="sbtn" data-over>Overschrijven</button><button class="sbtn x" data-del>Verwijder</button></div></div>`).join('')}`;
}
$('#sceneForm').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.sv !== undefined) {
    const name = $('#sceneName').value.trim() || `Scène ${scenes.length + 1}`;
    const ex = scenes.findIndex((s) => s.name === name), sc = { name, at: Date.now(), data: snapshot() };
    if (ex >= 0) scenes[ex] = sc; else scenes.push(sc);
    saveScenes(); renderScenes(); toast(`Scène "${name}" bewaard`); return;
  }
  const k = +b.closest('.scene').dataset.k;
  if (b.dataset.load !== undefined) act('scene', scenes[k].name);
  else if (b.dataset.over !== undefined) { scenes[k] = { ...scenes[k], at: Date.now(), data: snapshot() }; saveScenes(); toast('Overschreven'); }
  else if (b.dataset.del !== undefined) {
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Zeker?'; return; }
    scenes.splice(k, 1); saveScenes();
  }
  renderScenes();
});

/* ================= UI: output pane ================= */
function renderOut() {
  if (!paneOn('out')) return;
  if (document.activeElement?.closest?.('#outForm') && document.activeElement.matches('input')) return;
  const mime = pickMime();
  $('#outForm').innerHTML = `
  <div class="card"><h3>Opnemen</h3>
    <div class="row"><button class="sbtn red ${live.recorder ? 'on' : ''}" data-o="rec">${live.recorder ? 'Stop opname' : 'Start opname'}</button><span class="note">${mime ? esc(mime.split(';')[0]) + ', 720p' : 'Niet ondersteund'}</span></div>
    <div class="row"><button class="sbtn ${S.iso ? 'on' : ''}" data-o="iso">ISO per camera</button><span class="note">Neemt camera's ook los op</span></div>
    <div class="recs">${live.recs.map((r, k) => `<div class="row"><span class="note" style="flex:1 1 100%">${esc(r.name)} · ${Math.round(r.dur)} s · ${mb(r.blob.size)}</span><button class="sbtn" data-share="${k}">Bewaar / deel</button><a class="sbtn file" href="${r.url}" download="${esc(r.name)}">Download</a></div>`).join('') || '<p class="note">Nog geen opnames.</p>'}</div>
  </div>
  <div class="card"><h3>Livestream (WHIP)</h3>
    <div class="row"><label>WHIP-adres</label><input type="text" data-st="url" value="${esc(S.stream.url)}" placeholder="https://…" autocomplete="off" spellcheck="false"></div>
    <div class="row"><label>Token</label><input type="text" data-st="token" value="${esc(S.stream.token)}" placeholder="optioneel" autocomplete="off" spellcheck="false" class="secret"></div>
    <div class="row"><button class="sbtn red ${live.whip ? 'on' : ''}" data-o="stream">${live.whip ? 'Stop stream' : 'Start stream'}</button><span class="note" id="streamState">${esc(streamState)}</span></div>
    <p class="note">Werkt met diensten die WHIP ondersteunen, zoals Cloudflare Stream. Die kan het weer doorsturen naar YouTube of Twitch.</p>
  </div>
  <div class="card"><h3>Tv / beamer</h3>
    <div class="row"><button class="sbtn" data-o="win">Uitvoervenster</button><button class="sbtn" data-o="fs">Schermvullend</button><button class="sbtn" data-o="still">Still</button></div>
  </div>
  <div class="card"><h3>Draadloze camera's</h3>
    <p class="note mono">Regie ${esc(room)}</p>
    <div class="row"><button class="sbtn" data-o="newroom">Nieuwe regiecode</button></div>
  </div>
  <div class="card"><h3>Overig</h3>
    <div class="row"><button class="sbtn" data-o="reset">Instellingen herstellen</button></div>
  </div>`;
}
$('#outForm').addEventListener('input', (e) => { const k = e.target.dataset.st; if (k) { S.stream[k] = e.target.value; save(); } });
$('#outForm').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.share) return shareRec(live.recs[+b.dataset.share]);
  const o = b.dataset.o;
  if (o === 'rec') { act('rec'); setTimeout(renderOut, 50); }
  if (o === 'iso') { S.iso = !S.iso; save(); renderOut(); }
  if (o === 'stream') { if (live.whip) stopStream(); else startStream(); }
  if (o === 'fs') openFs();
  if (o === 'win') openWin();
  if (o === 'still') still();
  if (o === 'newroom') {
    room = RBSignal.rid(6); try { localStorage.setItem('regiebank-room', room); } catch (err) { /* */ }
    live.sig?.close(); initSignal(); renderInputs(); renderOut(); toast(`Nieuwe code ${room}; scan de QR-codes opnieuw`);
  }
  if (o === 'reset') {
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Zeker weten?'; return; }
    for (let i = 0; i < N; i++) stopSource(i);
    try { localStorage.removeItem('regiebank'); localStorage.removeItem('regiebank-macros'); } catch (err) { /* */ }
    S.inputs = defInputs(); S.macros = defMacros(); S.pgm = 2; S.pvw = 0;
    S.inputs.forEach((x, i) => startInput(i));
    renderAll(); toast('Instellingen hersteld');
  }
});

/* ================= keyboard ================= */
document.addEventListener('keydown', (e) => {
  if (e.target.matches('input, select, textarea')) return;
  if (e.target.matches('button') && (e.code === 'Space' || e.key === 'Enter')) return;
  const n = parseInt(e.code.replace('Digit', ''), 10);
  if (e.code.startsWith('Digit') && e.altKey && n >= 1 && n <= 4) { e.preventDefault(); runMacro(n - 1); return; }
  if (e.code.startsWith('Digit') && n >= 1 && n <= N) { e.preventDefault(); act(e.shiftKey ? 'pgm' : 'pvw', n - 1); return; }
  if (e.code === 'Digit9') { e.preventDefault(); act(e.shiftKey ? 'pgm' : 'pvw', 'ss'); return; }
  const k = e.key.toLowerCase();
  const tog = (kk) => act(S[kk].on ? 'off' : 'on', kk);
  if (e.code === 'Space') { e.preventDefault(); act('cut'); }
  else if (e.key === 'Enter') { e.preventDefault(); act('auto'); }
  else if (k === 'f') act('ftb');
  else if (k === 'k') tog('key');
  else if (k === 't') tog('dsk1');
  else if (k === 'l') tog('dsk2');
  else if (k === 'r') act('rec');
  else if (e.key === 'Escape') closeFs();
});

/* ================= misc ================= */
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 3000); }
function renderAll() {
  renderBuses(); renderTransSel(); renderKeys(); renderMacroBtns(); renderInputs(); renderMediaPool();
  if (paneOn('keys')) renderKeysPane();
  if (paneOn('audio')) renderAudio();
  if (paneOn('macros')) renderMacros();
}

/* ================= main loop ================= */
let last = performance.now();
const clockEl = $('#clock');
function approach(o, dt, rate) { const tgt = o.on ? 1 : 0, st = dt / rate; o.a = o.a < tgt ? Math.min(tgt, o.a + st) : Math.max(tgt, o.a - st); }
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  const t = now / 1000;
  if (S.auto) { S.prog += dt / S.trans.rate; if (S.prog >= 1) finishTrans(); else updateTbar(); }
  approach(S.ftb, dt, S.trans.rate);
  for (const k of KEYERS) approach(S[k], dt, k === 'brb' ? 0.6 : 0.35);
  $('#ftbBtn').classList.toggle('blink', S.ftb.on);
  $('#onAir').classList.toggle('live', S.pgm !== 'black' && S.ftb.a < 1);
  if (S.count.running && countRemain() <= 0) { S.count.running = false; S.count.remain = 0; }
  live.keyFrameDone = false;
  compose(pgmX, W, H, t, true);
  compose(pvwX, PW, PH, t, false);
  drawMv(t);
  if (!$('#fs').hidden) fsX.drawImage(pgmC, 0, 0);
  applyAudio();
  if (paneOn('audio')) updateMeters();
  const cv = $('#ctView'); if (cv) { const r = Math.ceil(countRemain()); cv.textContent = `${pad2(Math.floor(r / 60))}:${pad2(r % 60)}`; }
  const d = new Date(), tc = `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
  if (clockEl.textContent !== tc) clockEl.textContent = tc;
  if (live.recorder) { const s = Math.floor((Date.now() - live.recStart) / 1000); $('#recTime').textContent = `${pad2(Math.floor(s / 60))}:${pad2(s % 60)}`; }
  requestAnimationFrame(frame);
}

/* ================= start ================= */
load();
S.count.remain = S.count.mins * 60;
renderAll();
refreshMedia();
requestAnimationFrame(frame);
$('#startBtn').addEventListener('click', async () => {
  $('#splash').hidden = true;
  ensureAudio();
  await listDevices();
  initSignal();
  S.inputs.forEach((x, i) => startInput(i));
  if (S.dsk2.mediaId) loadLogo(S.dsk2.mediaId);
  if (S.audio.mic.on) setMic(true);
  renderAll();
});
document.addEventListener('pointerdown', () => { if (live.ac && live.ac.state === 'suspended') live.ac.resume(); }, { passive: true });
navigator.mediaDevices?.addEventListener?.('devicechange', async () => { await listDevices(); renderInputs(); });
if (!navigator.mediaDevices?.getUserMedia) toast('Camera vereist https');
window.__rb = { S, live, act, exec };
}
