/* Regiebank – live videomixer in de browser */
{
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pad2 = (n) => String(n).padStart(2, '0');
const mmss = (s) => { s = Math.max(0, Math.ceil(s)); return `${pad2(Math.floor(s / 60))}:${pad2(s % 60)}`; };
let W = 1280, H = 720;
const PW = 960, PH = 540, N = 8;
const FONT = '"IBM Plex Sans Condensed", sans-serif';
const sc = (w) => w / 1280;

/* ================= state ================= */
const TYPES = { none: 'Leeg', camera: 'HDMI / camera (via USB-kabel)', remote: 'iPhone / laptop', screen: 'Scherm / venster (bv. PowerPoint live)', video: 'Videobestand', playlist: 'Afspeellijst', image: 'Afbeelding', color: 'Kleur', bars: 'Testbeeld', demo: 'Klok', zaal: 'Zaal-tv (animaties)', vak: 'Vakje van een multiviewer' };
/* vak: één kwart van een andere ingang (bv. een HDMI quad-multiviewer met 4 camera's in één beeld) */
const VAKKEN = ['Linksboven', 'Rechtsboven', 'Linksonder', 'Rechtsonder'];
const isVak = (inp) => inp?.type === 'vak' && S.inputs[inp.from]?.type && S.inputs[inp.from].type !== 'vak';
const isMed = (inp) => !!inp && (MEDIA_TYPES.includes(inp.type) || inp.type === 'vak');
const MEDIA_TYPES = ['image', 'camera', 'remote', 'video', 'playlist', 'screen'];
const defInputs = () => [
  { name: 'CAM 1', type: 'camera' }, { name: 'CAM 2', type: 'remote' }, { name: 'ZAAL-TV', type: 'zaal' },
  { name: 'In 4' }, { name: 'In 5' }, { name: 'In 6' }, { name: 'Bars', type: 'bars' }, { name: 'Klok', type: 'demo' },
].map((o, i) => ({ type: 'none', color: '#000000', fit: 'cover', deviceId: '', loop: true, startOnAir: false, mirror: false, mediaId: '', list: [], ptz: [null, null, null, null], ...o, i }));
const defEq = () => ({ hp: false, low: 0, mid: 0, high: 0, comp: false });
const defMacros = () => Array.from({ length: 8 }, (_, i) => ({ name: `Macro ${i + 1}`, steps: [] }));

const S = {
  inputs: defInputs(),
  pgm: 6, pvw: 0, prog: 0, auto: false, tFromTop: true, stingRun: false,
  trans: { style: 'mix', wipe: 'h', dip: '#000000', rate: 1, dve: 'slide', dir: 'l', soft: 0, bw: 0, bc: '#ffffff' },
  sting: { mediaId: '', cut: 0.5, luma: false },
  ftb: { on: false, a: 0 },
  key: { on: false, a: 0, src: 0, mode: 'pip', size: 0.33, x: 0.62, y: -0.55, border: 4, bcolor: '#ffffff', kcolor: '#00ff00', sim: 0.18, smooth: 0.10, spill: 0.5 },
  ss: { layout: '2', boxes: [0, 1, 2, 3], bg: '#101010', border: 3, bcolor: '#ffffff' },
  dsk1: { on: false, a: 0, name: 'Ralph Huntjens', sub: 'Burgemeister Gullit', accent: '#e0201b', pos: 'left', people: null, cur: 0, cur2: -1 },
  dsk2: { on: false, a: 0, corner: 'tr', size: 0.09, opacity: 0.85, mediaId: '' },
  ticker: { on: false, a: 0, text: 'Welkom bij de Jeugzitting Baek  •  Allewiel!', speed: 120, bg: '#e0201b' },
  pres: { on: false, a: 0, mode: 'full', idx: 0, name: '', src: 'file' },
  count: { on: false, a: 0, label: 'We beginnen over', mins: 5, remain: 300, end: 0, running: false },
  brb: { on: false, a: 0, title: 'Zo terug', sub: 'De uitzending gaat zo verder', bg: '#101010' },
  zaal: { on: false, a: 0, scene: 'logo', t0: 0, prev: '', prevT0: 0, loc: 0, act: '', rep: 'Freddy Flits & Sofie Sensatie', brief: 'Vastelaovend wurd aafgesjaf!',
    nieuws: 'Breef oet Den Haag: Vastelaovend in gevaar!', tl: 'Efkes later…', num: '11', pman: '1', ptap: [], ptitle: 'Jeugprins', pname: '', aword: 'APPLAUS!', applaus: '', text: 'Bedank alle vriewilligers van de jeugzitting', my: [], myA: null, myc: '',
    tgt: '14:11', wtime: '', wmsg: 'Zet diene telefoon op stil|Pak get te drinke en gaot zitte|Allewiel!', post: 'En ’t bès verkleide kindj is…', mtitle: 'Klappemeter', caller: 'Minister Christine Le Duc', csub: 'Ministerie Vastelaoves Zaake · Den Haag', callIn: 0, papa: [], ppman: '1', pps: [], vrman: '1', vrT: 0, mcT: 0, vbH: 0, vbOph: '', vbFeest: 0, vbFm: '', callImg: '', callFace: '', cfx: '0.5', cfy: '0.4', cfz: '0.55', cmy: '0.52', bmImg: '', bfx: '0.5', bfy: '0.4', bfz: '0.55', bmy: '0.52', talkw: '', vbLay: '', vbW: '0.3', vbCs: '1', vbBs: '1', credits: '' },
  audio: { master: 0, monitor: true, limiter: true, mic: { on: false, db: 0, mute: false, afv: false, deviceId: '', delay: 0, eq: defEq() }, ch: {} },
  macros: defMacros(),
  iso: false, res: '1080', gpu: true,
  replay: { on: false, src: 'pgm', speed: 0.5, len: 8, auto: true },
  fps: 30, lite: false, macCam: false,
  autodir: { on: false, cams: [0, 1], wide: '', hold: 4, sens: -45, style: 'cut', mode: 'praat' },
  stream: { url: '', token: '' },
  turn: { url: '', user: '', cred: '' },
};
const KEYERS = ['key', 'dsk1', 'dsk2', 'ticker', 'pres', 'count', 'brb', 'zaal'];
const ZAAL_KEYS = ['scene', 'pman', 'vrman', 'vbFeest', 'vbFm', 'loc', 'act', 'rep', 'brief', 'nieuws', 'tl', 'num', 'ptitle', 'pname', 'aword', 'applaus', 'text', 'myA', 'myc', 'papa', 'ppman', 'pps', 'kfoto', 'tgt', 'post', 'mtitle', 'caller', 'csub', 'callIn', 'callImg', 'callFace', 'cfx', 'cfy', 'cfz', 'cmy', 'bmImg', 'bfx', 'bfy', 'bfz', 'bmy', 'talkw', 'vbOph', 'vbLay', 'vbW', 'vbCs', 'vbBs', 'credits', 'cmouth', 'bmouth', 'cknip', 'bknip', 'opk', 'ztr', 'oefen', 'wtime', 'wmsg', 'znext', 'zhide', 'zhand', 'rek', 'rekp', 'rekd', 'akk', 'akkok', 'akh', 'akl', 'akl0', 'sjA', 'sjS', 'sjTa', 'sjTs', 'sjW', 'bdP', 'bdA', 'bdR', 'vkJ', 'vkM'];
/* ATEM Mini Extreme (via Companion): instellingen; de rest staat onderaan bij de ATEM-koppeling */
const ATEM = { on: false, url: 'http://127.0.0.1:8000', label: 'atem', page: 10, mac: 8, names: ['Camera 1', 'Camera 2', 'Camera 3', 'Camera 4', 'Camera 5', 'Camera 6', 'Camera 7', 'Mac (Regiebank)'] };
try { const e = JSON.parse(localStorage.getItem('regiebank-atem') || 'null'); if (e && typeof e === 'object') { Object.assign(ATEM, e); ATEM.names = Array.from({ length: 8 }, (_, i) => String((e.names || [])[i] ?? ATEM.names[i]).slice(0, 24)); } } catch (e) { /* */ }
const atemSave = () => { try { localStorage.setItem('regiebank-atem', JSON.stringify(ATEM)); } catch (e) { /* */ } };
const zLen = (k) => (k === 'credits' ? 3000 : k === 'ztr' || k === 'znext' ? 800 : k === 'zhide' ? 400 : k === 'wmsg' ? 300 : 120);
const live = { tvs: {}, zoom: [], zt: [], log: [], replies: {}, rp: { frames: [], busy: 0, last: 0, play: null }, src: [], logo: null, ac: null, nodes: {}, recorder: null, isoRecs: [], recStart: 0, recs: [], memRecs: [], devices: [], media: [], pcs: {}, sig: null, macro: null, mrec: null, whip: null, gl: null, sting: null, ask: [], wake: null };
let room = '';
try { room = localStorage.getItem('regiebank-room') || ''; } catch (e) { /* */ }
if (!room) { room = window.RBSignal ? RBSignal.rid(8) : 'LOCAL'; try { localStorage.setItem('regiebank-room', room); } catch (e) { /* */ } }
let approved = [];
try { approved = JSON.parse(localStorage.getItem('regiebank-approved') || '[]'); } catch (e) { approved = []; }
const isApproved = (id, kind) => approved.some((a) => a.id === id && (!kind || a.kind === kind));
const saveApproved = () => { try { localStorage.setItem('regiebank-approved', JSON.stringify(approved)); } catch (e) { /* */ } };

/* ---------- snapshot / persist ---------- */
const keep = (o, ks) => Object.fromEntries(ks.map((k) => [k, o[k]]));
function snapshot() {
  return JSON.parse(JSON.stringify({
    inputs: S.inputs.map((x) => keep(x, ['name', 'type', 'color', 'fit', 'deviceId', 'loop', 'startOnAir', 'mirror', 'mediaId', 'list', 'ptz', 'from', 'q', 'trim', 'vc', 'vcn'])),
    pgm: S.pgm, pvw: S.pvw, trans: S.trans, sting: S.sting,
    key: keep(S.key, ['src', 'mode', 'size', 'x', 'y', 'border', 'bcolor', 'kcolor', 'sim', 'smooth', 'spill']),
    ss: S.ss,
    dsk1: keep(S.dsk1, ['name', 'sub', 'accent', 'pos', 'people', 'cur', 'cur2']), dsk2: keep(S.dsk2, ['corner', 'size', 'opacity', 'mediaId']),
    ticker: keep(S.ticker, ['text', 'speed', 'bg']), pres: keep(S.pres, ['mode', 'idx', 'name', 'src']),
    count: keep(S.count, ['label', 'mins']), brb: keep(S.brb, ['title', 'sub', 'bg']), zaal: { ...keep(S.zaal, ZAAL_KEYS), acts: S.zaal.acts || {}, txo: S.zaal.txo || {}, my: S.zaal.my || [] },
    onAir: Object.fromEntries(KEYERS.map((k) => [k, S[k].on])),
    audio: { master: S.audio.master, monitor: S.audio.monitor, limiter: S.audio.limiter, mic: { ...S.audio.mic, on: false }, ch: S.audio.ch },
  }));
}
function assignSnap(d) {
  ['trans', 'sting', 'key', 'ss', 'dsk1', 'dsk2', 'ticker', 'pres', 'count', 'brb', 'zaal'].forEach((k) => { if (d[k]) Object.assign(S[k], d[k]); });
  if (!S.zaal.txo || typeof S.zaal.txo !== 'object' || Array.isArray(S.zaal.txo)) S.zaal.txo = {};
  if (!Array.isArray(S.zaal.my)) S.zaal.my = [];
  if (!S.zaal.acts || typeof S.zaal.acts !== 'object') S.zaal.acts = S.zaal.act ? { [S.zaal.loc | 0]: S.zaal.act } : {};
  if (d.audio) {
    S.audio.master = d.audio.master ?? 0; S.audio.monitor = d.audio.monitor ?? true; S.audio.limiter = d.audio.limiter ?? true;
    Object.assign(S.audio.mic, d.audio.mic, { on: S.audio.mic.on }); S.audio.mic.eq = { ...defEq(), ...(d.audio.mic?.eq || {}) };
    S.audio.ch = d.audio.ch || {};
  }
  if (d.pgm !== undefined) S.pgm = d.pgm;
  if (d.pvw !== undefined) S.pvw = d.pvw;
}
let saveT;
const miscObj = () => ({ actClip: S.actClip !== false, iso: S.iso, stream: S.stream, turn: S.turn, res: S.res, gpu: S.gpu, fps: S.fps, lite: S.lite, bewaak: S.bewaak !== false, macCam: S.macCam, replay: S.replay, autodir: S.autodir });
/* automatisch opslaan: bij elke wijziging, elke 3 seconden als controle, en bij sluiten of wegklikken van de pagina */
let lastSaved = '', saveOk = true, savedAt = 0;
function autoSave(force) {
  if (window.__rbNoSave) return;
  try {
    const a = JSON.stringify(snapshot()), b = JSON.stringify(S.macros), c = JSON.stringify(miscObj()), sig = a + b + c;
    if (!force && sig === lastSaved) return;
    localStorage.setItem('regiebank', a); localStorage.setItem('regiebank-macros', b); localStorage.setItem('regiebank-misc', c);
    lastSaved = sig; saveOk = true; savedAt = Date.now();
  } catch (e) { saveOk = false; }
  showSaved();
}
/* belastingsmeter: echte beelden per seconde en hoe zwaar elk beeld is */
let fpsCnt = 0, fpsT = performance.now(), fpsReal = 0;
/* bewaker: hapert een animatie op het scherm, dan vanzelf een lichtere stand voor díe animatie (1 = 30 beelden, 2 = ook kleiner tekenen, 3 = nog kleiner en 25 beelden).
   Per animatie onthouden tot de regiebank opnieuw opent, zodat de andere animaties gewoon op volle kwaliteit blijven */
const BEW = { per: {}, was: {}, vast: {}, k: '', sinds: 0, n: 0, som: 0, mis: 0 };
const bewAan = () => (S.bewaak !== false || !!live.soep) && typeof anOn === 'function' && anOn();
const bewStand = () => (bewAan() ? BEW.per[S.zaal.scene] || 0 : 0);
const doelFps = () => { const l = bewStand(); return l > 2 ? Math.min(S.fps, 25) : l ? Math.min(S.fps, 30) : S.fps; };
const bewBreed = () => [1920, 1920, 1280, 960][bewStand()];
function bewReset() { BEW.per = {}; BEW.was = {}; BEW.vast = {}; BEW.k = ''; if (typeof soepLaad === 'function') soepLaad(); /* wat de Soepeltest vond blijft gelden */ }
function bewTik(dur) { /* elke seconde één meting; de eerste seconden van een animatie (laden) en lange stiltes (venster weg) tellen niet */
  const id = `${S.zaal.scene}|${S.zaal.t0}`, nu = performance.now();
  if (BEW.k !== id || dur > 2500 || document.hidden || !bewAan() || live.soep || live.pauze || live.recorder || live.whip || live.knipBezig) { BEW.k = id; BEW.sinds = nu; BEW.n = BEW.som = 0; return; }
  if (nu - BEW.sinds < 2500) return;
  BEW.n++; BEW.som += fpsReal; if (BEW.n < 3) return;
  const gem = BEW.som / BEW.n, doel = doelFps(), l = bewStand(); BEW.n = BEW.som = 0; const sc = S.zaal.scene, w = BEW.was[sc]; if (gem >= doel * 0.7 || BEW.vast[sc]) return;
  /* kleiner tekenen hielp niet echt: dan liever weer scherp, en verder afblijven */
  if (w && l > 1 && gem < w.gem * 1.15) { BEW.per[sc] = w.l || (S.fps > 30 ? 1 : 0); BEW.vast[sc] = true; BEW.sinds = nu; logEv(`Bewaker: ${anScene(sc)} werd niet vloeiender, weer scherp gezet`); return; }
  if (l > 2) return;
  let naar = Math.max(l + 1, gem < 14 ? 2 : 1); if (naar === 1 && S.fps <= 30) naar = 2;
  BEW.was[sc] = { l, gem }; BEW.per[sc] = naar; BEW.sinds = nu; logEv(`Bewaker: ${anScene(S.zaal.scene)} haperde (${Math.round(gem)} van ${doel} beelden), lichtere stand ${naar}`); toast('Dit beeld haperde: ik heb het vanzelf wat lichter gezet'); save();
}
function showPerf() {
  const el = document.getElementById('perfSt'); if (!el) return;
  const doel = doelFps(), licht = bewStand(), load = Math.round(((live.perfMs || 0) / (1000 / doel)) * 100), slow = fpsReal < doel * 0.8 || load > 80;
  el.className = `perfst ${slow ? (fpsReal < doel * 0.55 || load > 110 ? 'bad' : 'warn') : 'ok'}`;
  el.textContent = `${fpsReal}/${doel} FPS · ${load}%${licht ? ' · LICHT' : ''}`;
  el.title = `De regie haalt ${fpsReal} van de ${doel} beelden per seconde${licht ? ' (de bewaker heeft deze animatie lichter gezet)' : ''}; elk beeld kost ${Math.round(live.perfMs || 0)} ms (${load}% van de beschikbare tijd). Resolutie ${S.res}, ${S.lite ? 'lichte modus aan' : 'lichte modus uit'}, ${live.gl ? 'grafische chip' : 'processor'}, ${(live.outs || []).length} venster(s).`;
}
function showSaved() {
  const el = document.getElementById('saveSt'); if (!el) return;
  el.className = `savest ${saveOk ? 'ok' : 'bad'}${Date.now() - savedAt < 1200 ? ' flash' : ''}`;
  el.textContent = saveOk ? '✓ OPGESLAGEN' : '! NIET OPGESLAGEN';
  el.title = saveOk ? `Alles wordt automatisch bewaard op dit apparaat${savedAt ? ' · laatst ' + new Date(savedAt).toLocaleTimeString('nl-NL') : ''}` : 'Opslag vol of uitgeschakeld: maak ruimte (Uitvoer › opnames/media) of exporteer de show';
}
function save() {
  clearTimeout(saveT);
  if (window.__rbNoSave) return;
  saveT = setTimeout(() => autoSave(true), 150);
}
/* automatische back-ups: elke 5 minuten (alleen als er iets veranderd is), de laatste 12 blijven bewaard */
const BK_KEY = 'regiebank-backups';
function backups() { try { return JSON.parse(localStorage.getItem(BK_KEY) || '[]'); } catch (e) { return []; } }
function makeBackup(force) {
  if (window.__rbNoSave) return;
  autoSave();
  const ls = showLs();
  const list = backups(), sig = JSON.stringify(ls);
  if (!force && list[0] && JSON.stringify(list[0].ls) === sig) return;
  list.unshift({ at: Date.now(), ls });
  for (let n = 12; n > 0; n--) { try { localStorage.setItem(BK_KEY, JSON.stringify(list.slice(0, n))); return; } catch (e) { /* te vol: minder bewaren */ } }
}
function restoreBackup(i) {
  const b = backups()[i]; if (!b) return;
  if (!confirm(`Back-up van ${new Date(b.at).toLocaleString('nl-NL')} terugzetten? De huidige stand wordt eerst zelf als back-up bewaard. Media blijven staan.`)) return;
  fourEyes('Back-up terugzetten', () => restoreBackupGo(b));
}
function restoreBackupGo(b) {
  makeBackup(true);
  const keepMisc = localStorage.getItem('regiebank-misc');
  for (const k of Object.keys(b.ls)) { try { if (showKey(k)) localStorage.setItem(k, b.ls[k]); } catch (e) { /* */ } }
  if (keepMisc) try { localStorage.setItem('regiebank-misc', keepMisc); } catch (e) { /* */ }
  clearTimeout(saveT); window.__rbNoSave = true; window.rbMagWeg = true; location.reload();
}
/* ---------- elk uur een back-up als bestand, buiten de browser ----------
   Chrome/Edge: in een map naar keuze (kies je Dropbox-map op de Mac, dan staat hij vanzelf ook in Dropbox).
   Safari: elk uur een download in de map Downloads. Hetzelfde volledige bestand als 'Show exporteren', dus mét foto's en films. */
const FBK = (() => { try { return Object.assign({ mode: '', last: 0, name: '', n: 0 }, JSON.parse(localStorage.getItem('regiebank-fbk') || '{}')); } catch (e) { return { mode: '', last: 0, name: '', n: 0 }; } })();
const FBK_EVERY = 60 * 60 * 1000, FBK_KEEP = 48;
let fbkDir = null, fbkPerm = '';
const fbkSave = () => { try { localStorage.setItem('regiebank-fbk', JSON.stringify(FBK)); } catch (e) { /* */ } };
const fbkCan = () => typeof window.showDirectoryPicker === 'function';
/* de gekozen map onthouden (eigen kleine database, los van de media) */
function fbkKv(mode, fn) {
  return new Promise((res, rej) => {
    const r = indexedDB.open('regiebank-kv', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onerror = () => rej(r.error);
    r.onsuccess = () => { const t = r.result.transaction('kv', mode), q = fn(t.objectStore('kv')); t.oncomplete = () => res(q?.result); t.onerror = () => rej(t.error); };
  });
}
async function fbkLoad() {
  if (FBK.mode !== 'dir' || !fbkCan()) return;
  try { fbkDir = await fbkKv('readonly', (s) => s.get('bkdir')) || null; fbkPerm = fbkDir ? await fbkDir.queryPermission({ mode: 'readwrite' }) : ''; } catch (e) { fbkDir = null; }
  if (paneOn('out')) renderBackups();
}
const fbkName = () => `regiebank-backup-${stamp()}.regiebank`;
let fbkBezig = false;
async function fbkWrite(why) {
  if (fbkBezig) return false; fbkBezig = true;
  try { return await fbkSchrijf(why); } catch (e) { toast('Back-up mislukt: ' + (e.message || e)); return false; } finally { fbkBezig = false; }
}
async function fbkSchrijf(why) {
  const { file, n } = await showFile(), nm = fbkName();
  if (FBK.mode === 'dir') {
    if (!fbkDir) { await fbkLoad(); if (!fbkDir) return false; }
    try { fbkPerm = await fbkDir.queryPermission({ mode: 'readwrite' }); } catch (e) { fbkPerm = ''; }
    if (fbkPerm !== 'granted') { if (why === 'klik') { try { fbkPerm = await fbkDir.requestPermission({ mode: 'readwrite' }); } catch (e) { /* */ } } if (fbkPerm !== 'granted') { if (paneOn('out')) renderBackups(); return false; } }
    try {
      const fh = await fbkDir.getFileHandle(nm, { create: true }), w = await fh.createWritable(); await w.write(file); await w.close();
      /* de nieuwste 48 bewaren (2 dagen); met grote films erin minder, zodat de map niet volloopt (samen zo'n 2 GB, altijd minstens 4) */
      const old = []; for await (const [n, h] of fbkDir.entries()) if (h.kind === 'file' && /^regiebank-backup-.*\.(json|regiebank)$/.test(n)) old.push(n);
      old.sort().reverse().slice(Math.max(4, Math.min(FBK_KEEP, Math.floor(2e9 / file.size)))).forEach((n) => fbkDir.removeEntry(n).catch(() => {}));
    } catch (e) { toast('Back-up naar de map mislukt: ' + (e.message || e)); return false; }
  } else if (FBK.mode === 'dl') {
    const url = URL.createObjectURL(file);
    const a = Object.assign(document.createElement('a'), { href: url, download: nm }); document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } else return false;
  FBK.last = Date.now(); FBK.name = nm; FBK.n++; fbkSave(); logEv(`Back-up-bestand bewaard: ${nm} (${n} foto's en films mee)`);
  if (paneOn('out')) renderBackups();
  return true;
}
async function fbkPick() {
  if (!fbkCan()) { FBK.mode = 'dl'; fbkSave(); toast('Deze browser kan geen map kiezen: elk uur komt er een back-up in Downloads'); fbkWrite('klik'); return; }
  try {
    const d = await window.showDirectoryPicker({ id: 'regiebank-backup', mode: 'readwrite', startIn: 'documents' });
    fbkDir = d; fbkPerm = 'granted'; FBK.mode = 'dir'; FBK.dir = d.name || 'gekozen map'; fbkSave();
    await fbkKv('readwrite', (s) => s.put(d, 'bkdir'));
    if (await fbkWrite('klik')) toast(`Back-up-map: ${FBK.dir}. Elk uur komt er een bestand bij`);
  } catch (e) { if (e.name !== 'AbortError') toast('Map kiezen mislukt: ' + (e.message || e)); }
}
function fbkOff() { FBK.mode = ''; fbkSave(); fbkDir = null; fbkKv('readwrite', (s) => s.delete('bkdir')).catch(() => {}); renderBackups(); toast('Back-up-bestanden staan uit (de back-ups in de browser lopen gewoon door)'); }
async function fbkOpen(file) {
  try {
    if (await file.slice(0, SHOW_MAGIC.length).text() === SHOW_MAGIC) { importShow(file); return; }
    /* ouder back-up-bestand (.json): alleen instellingen */
    const d = JSON.parse(await file.text());
    if (d.app !== 'regiebank-backup' || !d.ls) throw new Error('dit is geen back-up van de regiebank');
    if (!confirm(`Back-up van ${new Date(d.at).toLocaleString('nl-NL')} terugzetten? Dit is een ouder bestand: er zitten geen foto\'s en films in. De huidige stand wordt eerst zelf als back-up bewaard.`)) return;
    fourEyes('Back-up-bestand terugzetten', () => restoreBackupGo({ ls: d.ls }));
  } catch (e) { toast('Openen mislukt: ' + (e.message || e)); }
}
/* elke minuut kijken of het uur om is */
function fbkTick() { if (FBK.mode && Date.now() - (FBK.last || 0) >= FBK_EVERY) fbkWrite('uur'); }
function fbkHtml() {
  const ago = FBK.last ? Math.round((Date.now() - FBK.last) / 60000) : -1, when = ago < 0 ? 'nog niet' : ago < 1 ? 'net' : ago < 90 ? `${ago} min geleden` : new Date(FBK.last).toLocaleString('nl-NL', { weekday: 'short', hour: '2-digit', minute: '2-digit' });
  const need = FBK.mode === 'dir' && fbkDir && fbkPerm && fbkPerm !== 'granted';
  const st = !FBK.mode ? '<span class="fbk off">○ uit</span>' : need ? '<span class="fbk warn">⚠ map opnieuw toestaan</span>' : `<span class="fbk on">● elk uur · laatste ${esc(when)}</span>`;
  return `<div class="fbkbox"><div class="row"><b>📁 Elk uur een back-up-bestand</b>${st}</div>
    <div class="row">${fbkCan() ? `<button class="sbtn ${FBK.mode === 'dir' ? 'on' : ''}" data-o="fbkdir">${FBK.mode === 'dir' ? `📂 ${esc(FBK.dir || 'map')} · andere map` : '📂 Kies een map'}</button>` : ''}<button class="sbtn ${FBK.mode === 'dl' ? 'on' : ''}" data-o="fbkdl">⬇ Elk uur downloaden</button>${need ? '<button class="sbtn red" data-o="fbknow">Toestaan en nu bewaren</button>' : FBK.mode ? '<button class="sbtn" data-o="fbknow">Nu bewaren</button>' : ''}${FBK.mode ? '<button class="sbtn" data-o="fbkoff">Uit</button>' : ''}<span class="sbtn file">Back-up-bestand openen<input type="file" accept=".regiebank,.json,application/json" data-f="fbkimp"></span></div>
    <p class="note">${fbkCan() ? 'Kies je <b>Dropbox-map</b> op de Mac (bv. Dropbox › Regiebank): dan staat elke back-up vanzelf ook in Dropbox, ook als de Mac kapotgaat. ' : 'Deze browser kan geen map kiezen: de back-up komt elk uur in <b>Downloads</b>. Zet in Safari › Instellingen › Algemeen de downloadmap eventueel op je Dropbox-map. '}Alles zit erin: foto's, films, teksten, draaiboek en instellingen. De nieuwste 48 blijven in de map staan (minder als er grote films in zitten).${need ? ' <b>Na het herladen vraagt de browser opnieuw om toestemming voor de map:</b> tik op <b>Toestaan en nu bewaren</b>.' : ''}</p></div>`;
}
/* ---------- show bewaren / openen: alle instellingen + media in één .regiebank-bestand ---------- */
/* SHOW_EXTRA: draaiboek, camera's per punt/animatie en eigen woorden (sinds versie 2 van het bestand) */
const SHOW_EXTRA = ['regiebank-dbeigen', 'regiebank-cue', 'regiebank-zcam', 'regiebank-dbwords', 'regiebank-spiek'];
const SHOW_KEYS = ['regiebank', 'regiebank-macros', 'regiebank-misc', 'regiebank-scenes', 'regiebank-keys', 'regiebank-tvq2', 'regiebank-prompt', ...SHOW_EXTRA];
/* Alles gaat mee, behalve wat bij één apparaat hoort: koppelcode, pincode, goedgekeurde apparaten, de back-ups zelf en tijdelijke dingen.
   Nieuwe instellingen komen zo vanzelf in het bestand (sinds versie 3) */
const SHOW_NIET = new Set(['room', 'pin', 'approved', 'cid', 'ok', 'rw', 'backups', 'fbk', 'sess', 'soepel', 'zloop', 'zaal-laatst', 'dnd', 'chkauto', 'bkt'].map((k) => `regiebank-${k}`));
const showKey = (k) => /^regiebank(-|$)/.test(k) && !SHOW_NIET.has(k) && !k.startsWith('regiebank-pinh-');
const lsKeys = () => Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).filter(Boolean);
function showLs() { const ls = {}; try { for (const k of lsKeys().filter(showKey).sort()) ls[k] = localStorage.getItem(k); } catch (e) { /* */ } return ls; }
const SHOW_MAGIC = 'REGIEBANK-SHOW-1\n';
async function showFile() {
  clearTimeout(saveT); autoSave(true);
  if (!saveOk) throw new Error('opslag vol, de laatste wijzigingen staan er niet in');
  const ls = showLs();
  /* wachtwoorden en tokens gaan niet mee in het bestand */
  try { const m = JSON.parse(ls['regiebank-misc'] || '{}'); if (m.stream) m.stream.token = ''; if (m.turn) m.turn.cred = ''; ls['regiebank-misc'] = JSON.stringify(m); } catch (e) { /* */ }
  /* lukt het lezen van de foto's niet, dan liever een fout dan een stil onvolledig bestand */
  const media = await DB.all('media');
  const parts = [], list = [];
  let off = 0;
  for (const r of media) {
    if (!r.blob) continue;
    const { blob, ...meta } = r;
    list.push({ ...meta, type: blob.type, size: blob.size, off });
    parts.push(blob); off += blob.size;
  }
  const head = JSON.stringify({ app: 'regiebank', v: 3, at: Date.now(), ls, media: list });
  const hb = new TextEncoder().encode(head);
  const file = new Blob([SHOW_MAGIC, String(hb.length).padStart(12, '0'), hb, ...parts], { type: 'application/octet-stream' });
  return { file, n: list.length };
}
async function exportShow() {
  try {
    const { file, n } = await showFile(), url = URL.createObjectURL(file);
    const a = Object.assign(document.createElement('a'), { href: url, download: `regiebank-show-${stamp()}.regiebank` });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 120000);
    try { localStorage.setItem('regiebank-bkt', String(Date.now())); } catch (e) { /* */ }
    toast(`Back-up staat in Downloads (${mb(file.size)}): ${n} foto's en films mee`); if (typeof renderChk === 'function' && !$('#chk').hidden) renderChk();
  } catch (e) { toast('Bewaren mislukt: ' + (e.message || e)); }
}
/* laatste back-up als bestand (zelf gemaakt of de automatische van elk uur) */
function bkOud() {
  let t = 0; try { t = +localStorage.getItem('regiebank-bkt') || 0; } catch (e) { /* */ } t = Math.max(t, +FBK.last || 0); if (!t) return null;
  const m = Math.max(0, Math.round((Date.now() - t) / 60000)), u = Math.round(m / 60), d = Math.round(m / 1440);
  return { oud: m >= 1440, t: m < 2 ? 'net gemaakt' : m < 60 ? `${m} minuten geleden` : u < 24 ? `${u} uur geleden` : d < 2 ? '1 dag geleden' : `${d} dagen geleden` };
}
async function importShow(file) {
  try {
    const magic = await file.slice(0, SHOW_MAGIC.length).text();
    if (magic !== SHOW_MAGIC) throw new Error('dit is geen Regiebank-show');
    const hl = +(await file.slice(SHOW_MAGIC.length, SHOW_MAGIC.length + 12).text());
    const start = SHOW_MAGIC.length + 12, head = JSON.parse(await file.slice(start, start + hl).text()), base = start + hl;
    if (head.app !== 'regiebank') throw new Error('onbekend bestand');
    const M = head.media || [], tot = M.reduce((n, m) => Math.max(n, m.off + m.size), 0);
    if (file.size < base + tot) throw new Error('het bestand is niet compleet, kopieer het opnieuw');
    if (!confirm(`Show openen van ${new Date(head.at).toLocaleString('nl-NL')}? Er zitten ${M.length} foto's en films in. Je huidige instellingen en media op dit apparaat worden vervangen. Opnames blijven staan.`)) return;
    if (!await feWait('Andere show openen (alles wordt vervangen)')) return;
    toast('Show openen…');
    /* oude wachtwoorden op dit apparaat bewaren */
    /* wachtwoorden én apparaat-instellingen (resolutie, beelden/sec, lichte modus, grafische chip) van dít apparaat houden:
       een Mac kan 4K/8K aan, een iPad niet */
    let keep = {}; try { const m = JSON.parse(localStorage.getItem('regiebank-misc') || '{}'); keep = { token: m.stream?.token || '', cred: m.turn?.cred || '', res: m.res || '1080', fps: m.fps || 30, lite: !!m.lite, gpu: m.gpu !== false, macCam: !!m.macCam }; } catch (e) { keep = { res: '1080', fps: 30, lite: false, gpu: true }; }
    /* eerst alles erbij zetten, dan pas het oude weg: gaat er iets mis, dan is er niets kwijt */
    for (const m of M) {
      const { off, size, type, ...meta } = m;
      /* echte kopie van de bytes opslaan: een 'verwijzing' naar het gekozen bestand werkt op iPad/Safari na herladen niet meer
         (iOS geeft maar tijdelijk toegang tot dat bestand), waardoor logo's en dia's leeg bleven */
      const bytes = await file.slice(base + off, base + off + size).arrayBuffer();
      await DB.put('media', { ...meta, blob: new Blob([bytes], { type: type || '' }) });
    }
    const ids = new Set(M.map((m) => m.id)), nu = await DB.all('media');
    if (nu.filter((r) => ids.has(r.id) && r.blob && r.blob.size).length < ids.size) throw new Error("niet alle foto's zijn opgeslagen, is de schijf vol?");
    for (const r of nu) if (!ids.has(r.id)) await DB.del('media', r.id).catch(() => {});
    clearTimeout(saveT); window.__rbNoSave = true;
    if (head.v >= 3) { for (const k of lsKeys()) if (showKey(k) && head.ls[k] == null) localStorage.removeItem(k); for (const k of Object.keys(head.ls)) if (showKey(k)) localStorage.setItem(k, head.ls[k]); }
    else for (const k of SHOW_KEYS) { try { if (head.ls[k] != null) localStorage.setItem(k, head.ls[k]); else if (!SHOW_EXTRA.includes(k) || head.v >= 2) localStorage.removeItem(k); } catch (e) { /* */ } }
    for (const k of ['regiebank-sess', 'regiebank-zloop']) localStorage.removeItem(k); /* anders komt het beeld van vóór het openen terug */
    try { sessionStorage.setItem('regiebank-terug', String(M.length)); } catch (e) { /* */ }
    try { const m = JSON.parse(localStorage.getItem('regiebank-misc') || '{}'); if (m.stream && !m.stream.token) m.stream.token = keep.token; if (m.turn && !m.turn.cred) m.turn.cred = keep.cred; if (head.v < 3 || IS_TABLET) Object.assign(m, { res: keep.res, fps: keep.fps, lite: keep.lite, gpu: keep.gpu, macCam: !!keep.macCam }); localStorage.setItem('regiebank-misc', JSON.stringify(m)); } catch (e) { /* */ }
    clearTimeout(saveT); window.__rbNoSave = true; window.rbMagWeg = true;
    location.reload();
  } catch (e) { window.__rbNoSave = false; toast('Openen mislukt: ' + (e.message || e)); }
}
/* na het openen en inloggen even laten zien dat alles er is */
{ let n = null; try { n = sessionStorage.getItem('regiebank-terug'); sessionStorage.removeItem('regiebank-terug'); } catch (e) { /* */ }
  if (n != null) { const t = setInterval(() => { if (!$('#splash').hidden) return; clearInterval(t); setTimeout(() => toast(`Alles staat terug: ${n} foto's en films`), 1500); }, 500); } }
function load() {
  try {
    const d = JSON.parse(localStorage.getItem('regiebank') || 'null');
    if (d) { d.inputs?.forEach((x, i) => { if (S.inputs[i]) Object.assign(S.inputs[i], x, { ptz: x.ptz || [null, null, null, null] }); }); assignSnap(d); }
    const m = JSON.parse(localStorage.getItem('regiebank-macros') || 'null');
    if (Array.isArray(m)) m.forEach((x, i) => { if (S.macros[i]) S.macros[i] = { name: x.name, steps: x.steps || [] }; });
    const misc = JSON.parse(localStorage.getItem('regiebank-misc') || 'null');
    if (misc) { S.actClip = misc.actClip !== false; S.iso = !!misc.iso; Object.assign(S.stream, misc.stream); Object.assign(S.turn, misc.turn); S.res = misc.res || '720'; S.gpu = misc.gpu !== false; S.fps = [25, 30, 60].includes(misc.fps) ? misc.fps : 30; S.lite = !!misc.lite; S.bewaak = misc.bewaak !== false; S.macCam = !!misc.macCam; Object.assign(S.replay, misc.replay); Object.assign(S.autodir, misc.autodir); }
  } catch (e) { /* negeren */ }
}

/* ================= IndexedDB: media pool + opnames ================= */
const DB = (() => {
  let dbp = null;
  const open = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open('regiebank', 2);
    r.onupgradeneeded = () => {
      const db = r.result;
      if (!db.objectStoreNames.contains('media')) db.createObjectStore('media', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('chunks')) db.createObjectStore('chunks', { keyPath: ['rec', 'seq'] });
      if (!db.objectStoreNames.contains('recs')) db.createObjectStore('recs', { keyPath: 'id' });
    };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
  const tx = async (store, mode, fn) => {
    const db = await open();
    return new Promise((res, rej) => {
      const t = db.transaction(store, mode), q = fn(t.objectStore(store));
      t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
    });
  };
  const range = (id) => IDBKeyRange.bound([id, 0], [id, Infinity]);
  return {
    put: (st, rec) => tx(st, 'readwrite', (s) => s.put(rec)),
    get: (st, id) => tx(st, 'readonly', (s) => s.get(id)),
    all: (st) => tx(st, 'readonly', (s) => s.getAll()),
    del: (st, id) => tx(st, 'readwrite', (s) => s.delete(id)),
    chunks: (id) => tx('chunks', 'readonly', (s) => s.getAll(range(id))),
    delChunks: (id) => tx('chunks', 'readwrite', (s) => s.delete(range(id))),
  };
})();
async function refreshMedia() {
  try { live.media = (await DB.all('media')).filter((r) => r.kind !== 'pres').map(({ blob, ...r }) => ({ ...r, size: blob.size })).sort((a, b) => b.added - a.added); }
  catch (e) { live.media = []; }
  renderMediaPool();
}
async function addMedia(file) {
  const kind = file.type.startsWith('video') ? 'video' : file.type.startsWith('image') ? 'image' : null;
  if (!kind) { toast('Alleen video of afbeelding'); return null; }
  const id = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  try { await DB.put('media', { id, name: file.name, kind, blob: file, added: Date.now() }); }
  catch (e) { toast('Opslag vol; bestand alleen voor deze sessie'); return { id: null, kind, blob: file, name: file.name }; }
  await refreshMedia();
  return { id, kind, blob: file, name: file.name };
}
/* de intro-film van de Jeugdzitting staat standaard in de media pool (één keer toevoegen) */
async function addIntroMedia() {
  try {
    let id = (live.media || []).find((m) => m.name === 'Intro Vastelaovend.mp4')?.id;
    if (!id && !localStorage.getItem('regiebank-intro')) {
      const r = await fetch('intro.mp4'); if (!r.ok) return;
      const b = await r.blob(), m = await addMedia(new File([b], 'Intro Vastelaovend.mp4', { type: 'video/mp4' }));
      id = m?.id;
    }
    if (id) localStorage.setItem('regiebank-intro', '1');
    /* scherpe intro (1080×1080, 30 beelden/sec) over de oudere versie heen zetten (eenmalig) */
    if (id && !localStorage.getItem('regiebank-intro3')) {
      const r = await fetch('intro.mp4', { cache: 'reload' });
      if (r.ok) {
        const rec = await mediaBlob(id), b = await r.blob();
        if (rec && b.size > 400000 && b.size < 650000) { await DB.put('media', { ...rec, blob: new Blob([b], { type: 'video/mp4' }) }); localStorage.setItem('regiebank-intro3', '1'); }
        S.inputs.forEach((x, i) => { if (x.type === 'video' && x.mediaId === id && $('#splash').hidden) attachMedia(i, id); });
      }
    }
    /* intro op ingang 3 zetten als die daarvoor klaarstaat */
    const inp = S.inputs[2];
    if (id && inp.type === 'video' && !inp.mediaId && inp.name === 'INTRO') {
      inp.mediaId = id;
      if (!$('#splash').hidden) { save(); return; }
      await attachMedia(2, id); inp.name = 'INTRO'; renderAll(); save();
    }
  } catch (e) { /* offline: later opnieuw */ }
}
async function mediaBlob(id) { try { return await DB.get('media', id); } catch (e) { return null; } }

/* ================= canvases ================= */
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const pgmC = mk(W, H), pgmX = pgmC.getContext('2d');
const pvwC = mk(PW, PH), pvwX = pvwC.getContext('2d');
const keyC = mk(480, 270), keyX = keyC.getContext('2d', { willReadFrequently: true });
const ovC = mk(W, H), ovX = ovC.getContext('2d');
const ovPC = mk(PW, PH), ovPX = ovPC.getContext('2d');
const glC = mk(W, H + PH); // boven: programma (W×H), daaronder: de hele multiview, alles op de grafische chip
const mv = $('#mv'), mvX = mv.getContext('2d');
const fsC = $('#fsCanvas'), fsX = fsC.getContext('2d');
fsC.width = W; fsC.height = H;
// Safari levert pas frames aan captureStream als het canvas in het document staat
pgmC.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:0.01;pointer-events:none';
document.body.appendChild(pgmC);
const gen = {};
let curT = 0, frameNo = 0;
const RES = { 720: 1280, 1080: 1920, 2160: 3840, 4320: 7680 };
const IS_TABLET = /iPad|iPhone|Android/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 0);
const resName = (r) => (r === '4320' ? '8K' : r === '2160' ? '4K' : r + 'p');
let maxTex = 0;
function gpuMax() {
  if (maxTex) return maxTex;
  try { const g = document.createElement('canvas').getContext('webgl'); maxTex = Math.min(g.getParameter(g.MAX_TEXTURE_SIZE), g.getParameter(g.MAX_RENDERBUFFER_SIZE), g.getParameter(g.MAX_VIEWPORT_DIMS)[0]); } catch (e) { maxTex = 4096; }
  return maxTex;
}
function setRes(r) {
  if (live.recorder || live.whip) { toast('Stop eerst opname/stream'); return; }
  r = String(r); if (!RES[r]) r = '720';
  /* iPad/iPhone: maximaal 4K (8K past niet in het geheugen van een tablet en maakt alles traag) */
  if (IS_TABLET && RES[r] > 3840) { if (S.res !== r) toast('8K kan niet op een iPad: 4K gekozen'); r = '2160'; }
  if (RES[r] > 1920 && (!live.gl || RES[r] > gpuMax())) { toast(live.gl ? `Deze grafische chip kan maximaal ${gpuMax()} pixels breed` : 'Zet eerst Rekenen op Grafische chip voor 4K/8K'); if (S.res === r) r = '1080'; else return; }
  S.res = r;
  W = RES[r]; H = W * 9 / 16;
  pgmC.width = W; pgmC.height = H;
  sizeGLC();
  Object.keys(gen).forEach((k) => delete gen[k]);
}
/* het GPU-canvas zelf staat (bijgesneden) onder de multiview: geen kopie van GPU naar beeld nodig.
   Het multiview-canvas erboven is doorzichtig en tekent alleen randen en namen. */
let glcKey = '';
function placeGLC() {
  if (!live.gl || !mv.width) return;
  const key = [glC.width, glC.height, mv.width, mv.height, mv.clientWidth, mv.clientHeight, mv.offsetLeft, mv.offsetTop, H].join();
  if (key === glcKey && glC.parentNode === mv.parentNode) return;
  glcKey = key;
  const wrap = mv.parentNode;
  if (glC.parentNode !== wrap) { wrap.style.position = 'relative'; glC.className = 'glview'; wrap.insertBefore(glC, mv); mv.classList.add('over'); }
  const sx = mv.clientWidth / mv.width, sy = mv.clientHeight / mv.height;
  glC.style.width = `${glC.width * sx}px`; glC.style.height = `${glC.height * sy}px`;
  glC.style.left = `${mv.offsetLeft}px`; glC.style.top = `${mv.offsetTop - H * sy}px`;
  glC.style.clipPath = `inset(${H * sy}px ${(glC.width - mv.width) * sx}px ${(glC.height - H - mv.height) * sy}px 0)`;
}
function sizeGLC() {
  const mw = mv.width || PW, mh = mv.height || PH, cw = Math.max(W, mw, PW), ch = H + Math.max(mh, PH);
  let ch2 = false;
  if (glC.width !== cw) { glC.width = cw; ch2 = true; }
  if (glC.height !== ch) { glC.height = ch; ch2 = true; }
  if (ch2) placeGLC();
}
function initGL() {
  live.gl = S.gpu && window.RBGL ? window.RBGL(glC) : null;
}

/* ================= sources ================= */
function stopSource(i) {
  const s = live.src[i];
  if (s) {
    if (S.inputs[i].type !== 'remote') s.stream?.getTracks().forEach((t) => t.stop());
    if (s.el && s.el.tagName === 'VIDEO') { s.el.pause(); s.el.removeAttribute('src'); }
    if (s.url) URL.revokeObjectURL(s.url);
  }
  if (live.pcs[i]) { try { live.pcs[i].pc.close(); } catch (e) { /* */ } delete live.pcs[i]; }
  disconnectChannel(i);
  live.gl?.forget('in' + i);
  live.src[i] = null;
}
function newVideo(muted) {
  const v = document.createElement('video');
  v.muted = muted; v.playsInline = true; v.autoplay = true; v.setAttribute('playsinline', '');
  return v;
}
/* scherm of venster van deze computer, bijvoorbeeld PowerPoint met animaties en video */
async function startScreen(i) {
  stopSource(i);
  const video = newVideo(true);
  live.src[i] = { el: video, status: 'Venster kiezen…', screen: true };
  try {
    if (!navigator.mediaDevices?.getDisplayMedia) throw new Error('niet ondersteund');
    const stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: 30 }, width: { ideal: Math.min(W, 3840) }, height: { ideal: Math.min(H, 2160) } }, audio: true });
    if (S.inputs[i].type !== 'screen') { stream.getTracks().forEach((t) => t.stop()); return; }
    stream.getVideoTracks().forEach((t) => { try { t.contentHint = 'detail'; } catch (e) { /* */ } t.addEventListener('ended', () => { if (live.src[i]?.stream === stream) live.src[i] = { status: 'Delen gestopt: klik op Kies venster', screen: true }; renderInputs(); }); });
    video.srcObject = stream; await video.play().catch(() => {});
    live.src[i] = { el: video, stream, status: '', screen: true };
    if (stream.getAudioTracks().length) connectStream(i, stream);
  } catch (e) {
    live.src[i] = { status: e.name === 'NotAllowedError' ? 'Geen toestemming: klik op Kies venster' : 'Scherm delen kan niet in deze browser', screen: true };
  }
  renderInputs();
}
/* ingebouwde laptopcamera (FaceTime HD e.d.): staat standaard uit, die kost de Mac veel rekenkracht */
const isBuiltinCam = (d) => !!d && /facetime|built-?in|ingebouwd|isight|integrated|interne/i.test(d.label || '') && !/iphone|continuity|desk view/i.test(d.label || '');
const skipBuiltin = () => !IS_TABLET && !S.macCam;
async function startCamera(i) {
  stopSource(i);
  const inp = S.inputs[i], video = newVideo(true);
  live.src[i] = { el: video, status: 'Camera starten…' };
  if (skipBuiltin()) {
    if (!live.devices?.some((d) => d.kind === 'videoinput' && d.label)) await listDevices();
    const cams = (live.devices || []).filter((d) => d.kind === 'videoinput');
    const cur = cams.find((d) => d.deviceId === inp.deviceId);
    if (!cur || isBuiltinCam(cur)) {
      const others = cams.filter((d) => d.label && !isBuiltinCam(d));
      const used = new Set(S.inputs.filter((x, k) => k !== i && x.type === 'camera').map((x) => x.deviceId));
      const pick = others.find((d) => !used.has(d.deviceId));
      if (!pick) { live.src[i] = { status: cams.length && !cams.some((d) => d.label) ? 'Klik bij Ingangen op Alle camera\'s' : 'Mac-camera staat uit · sluit een camera aan' }; renderInputs(); return; }
      inp.deviceId = pick.deviceId; save();
    }
  }
  try {
    /* minstens Full HD vragen: goedkope HDMI-sticks geven anders een klein (wazig) beeld, en de 4 vakjes hebben de pixels nodig */
    const vc = { width: { ideal: clamp(W, 1920, 3840) }, height: { ideal: clamp(H, 1080, 2160) }, frameRate: { ideal: 30 } };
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
  const url = URL.createObjectURL(blob), v = newVideo(false);
  v.autoplay = false; v.src = url; v.loop = S.inputs[i].loop; v.preload = 'auto';
  live.src[i] = { el: v, url, file: name, status: '' };
  connectChannel(i, v);
  /* 'start bij live' (zoals de intro): stil op het eerste beeld wachten tot de ingang op programma gaat */
  if (!S.inputs[i].startOnAir || S.pgm === i) v.play().catch(() => {});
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
/* ---------- afspeellijst ---------- */
async function playlistStart(i, idx) {
  const inp = S.inputs[i], list = inp.list || [];
  if (!list.length) { stopSource(i); live.src[i] = { status: 'Afspeellijst is leeg' }; renderInputs(); return; }
  idx = ((idx % list.length) + list.length) % list.length;
  const s = live.src[i];
  let el = s?.pl ? s.el : null;
  if (!el) {
    stopSource(i);
    el = newVideo(false); el.autoplay = false; el.preload = 'auto';
    el.addEventListener('ended', () => {
      const s2 = live.src[i]; if (!s2 || s2.el !== el) return;
      const n = s2.idx + 1;
      if (n < (S.inputs[i].list || []).length || S.inputs[i].loop) playlistStart(i, n);
    });
    connectChannel(i, el);
  }
  const rec = await mediaBlob(list[idx]);
  if (!rec) { live.src[i] = { el, pl: true, idx, status: 'Clip ontbreekt in media pool' }; return; }
  if (s?.url) URL.revokeObjectURL(s.url);
  const url = URL.createObjectURL(rec.blob);
  el.loop = false; el.src = url;
  live.src[i] = { el, pl: true, idx, url, file: rec.name, status: '' };
  el.play().catch(() => {});
  renderInputs();
}
async function startInput(i) {
  const t = S.inputs[i].type;
  if (t === 'camera') return startCamera(i);
  if (t === 'screen') { if (live.src[i]?.stream && live.src[i].screen) return; stopSource(i); live.src[i] = { status: 'Klik op Kies venster (bij Ingangen)' }; return; }
  if (t === 'remote') { stopSource(i); live.src[i] = { status: 'Wacht op iPhone…' }; requestRemote(i); return; }
  if (t === 'playlist') { stopSource(i); return playlistStart(i, 0); }
  if ((t === 'video' || t === 'image') && S.inputs[i].mediaId) return attachMedia(i, S.inputs[i].mediaId);
  stopSource(i);
}
function setType(i, type) {
  S.inputs[i].type = type;
  if (type !== 'video' && type !== 'image') S.inputs[i].mediaId = '';
  if (type === 'screen') { startScreen(i); renderAll(); save(); return; }
  startInput(i).then(renderAll);
  renderAll(); save();
}
async function listDevices() {
  try { live.devices = await navigator.mediaDevices.enumerateDevices(); } catch (e) { live.devices = []; }
}
async function loadSting(id) {
  if (live.sting) { live.sting.el.pause(); URL.revokeObjectURL(live.sting.url); live.gl?.forget('sting'); live.sting = null; }
  const rec = id ? await mediaBlob(id) : null;
  if (!rec || rec.kind !== 'video') return;
  const url = URL.createObjectURL(rec.blob), el = newVideo(true);
  el.autoplay = false; el.preload = 'auto'; el.src = url;
  live.sting = { el, url, ready: false };
  el.addEventListener('loadeddata', () => { if (live.sting?.el === el) live.sting.ready = true; });
  el.load();
}

/* ================= devices: toestemming, iPhone-camera's, afstandsbediening ================= */
/* wacht tot de netwerkadressen verzameld zijn, zodat ze in het aanbod zelf meegaan */
const gather = (pc, ms) => new Promise((res) => { if (pc.iceGatheringState === 'complete') return res(); const t = setTimeout(res, ms); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); res(); } }); });
function iceServers() {
  const list = [...(window.RBSignal ? RBSignal.ICE : [])];
  if (S.turn.url.trim()) list.push({ urls: S.turn.url.split(/[\s,]+/).filter(Boolean), username: S.turn.user, credential: S.turn.cred });
  return list;
}
function initSignal() {
  netShow(window.RBSignal && window.supabase ? 'connecting' : 'offline');
  if (!window.RBSignal) return;
  const real = RBSignal.connect(room, onSig, (st) => {
    netShow(st);
    if (st === 'online') { requestRemote('all'); sendTally(true); }
  });
  /* alles wat de regie verstuurt gaat via internet én rechtstreeks naar toestellen die zonder internet gekoppeld zijn */
  live.sig = { real, send: (m) => { try { real && real.send(m); } catch (e) { /* */ } offBroadcast(m); }, close: () => { try { real && real.close(); } catch (e) { /* */ } } };
}
/* ================= koppelen zonder internet: QR heen (link), QR terug (camera van de Mac) ================= */
live.offl = [];
function offBroadcast(m) {
  if (!live.offl.length) return;
  let t = null;
  for (const o of live.offl) if (o.dc && o.dc.readyState === 'open') { try { o.dc.send(t || (t = JSON.stringify(m))); } catch (e) { /* */ } }
}
const OFF_KINDS = { cam: 'Camera-iPhone', ctl: 'iPad-bediening', mic: 'Microfoon-telefoon', tv: 'Tv-scherm' };
const OP = { kind: 'cam', slot: 0, run: null };
function offLink(kind, slot) { return kind === 'cam' ? camLink(slot) : kind === 'ctl' ? ctlLink() : kind === 'mic' ? micLink() : tvLink(slot === 1 ? 'mv' : ''); }
function offLabel(kind, slot) { return kind === 'cam' ? `${S.inputs[slot]?.name || 'CAM'} (ingang ${slot + 1})` : kind === 'tv' ? (slot === 1 ? 'Tv (multiview)' : 'Tv (programma)') : OFF_KINDS[kind]; }
function offEl() {
  let o = document.getElementById('offPair'); if (o) return o;
  o = document.createElement('div'); o.id = 'offPair'; o.className = 'offpair'; o.hidden = true;
  o.innerHTML = `<div class="offbox"><div class="offhd"><b>KOPPELEN ZONDER INTERNET</b><button class="sbtn" id="offX">Sluiten</button></div>
    <div class="offkind" id="offKind"></div>
    <div class="offsteps"><div class="offst"><h4>Stap 1 · scan met het toestel</h4><div id="offQr" class="offqr"></div><p class="note">Open de gewone camera-app van de iPhone of iPad en richt hem op deze code. Tik op de link die verschijnt. <b>Gebruik je de regiebank als app op het beginscherm?</b> Open dan die app en tik linksonder op <b>📶 Koppelen zonder internet</b>: de app scant deze code zelf (iOS houdt apps op het beginscherm los van Safari).</p></div>
    <div class="offst"><h4>Stap 2 · houd het toestel hier voor</h4><video id="offCam" playsinline muted autoplay></video><p class="note" id="offMsg">Het toestel toont daarna een eigen QR-code. Houd dat scherm voor de camera van deze Mac.</p></div></div>
    <p class="note"><b>Eén keer koppelen is genoeg:</b> daarna verbindt elk toestel vanzelf, ook na herladen, scherm op slot of wifi even weg. Werkt als alle toestellen op hetzelfde wifi-netwerk of dezelfde hotspot zitten, ook zonder internet. Open elke link wel één keer vooraf mét internet, dan staat de pagina op het toestel klaar.</p>
    <div id="offList" class="offlist"></div></div>`;
  document.body.appendChild(o);
  o.querySelector('#offX').addEventListener('click', () => offClose());
  o.querySelector('#offKind').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; OP.kind = b.dataset.ok; OP.slot = +b.dataset.os || 0; offStart(); });
  return o;
}
function offKinds() {
  const cams = S.inputs.map((x, i) => i).filter((i) => ['remote', 'none'].includes(S.inputs[i].type));
  const b = (k, sl, t) => `<button class="sbtn ${OP.kind === k && OP.slot === sl ? 'on' : ''}" data-ok="${k}" data-os="${sl}">${esc(t)}</button>`;
  $('#offKind').innerHTML = `<div class="row"><label>Camera</label>${cams.map((i) => b('cam', i, `${i + 1} ${S.inputs[i].type === 'none' ? 'leeg' : S.inputs[i].name}`)).join('')}</div>
    <div class="row"><label>Overig</label>${b('ctl', 0, 'iPad-bediening')}${b('mic', 0, 'Microfoon-telefoon')}${b('tv', 0, 'Tv (programma)')}${b('tv', 1, 'Tv (multiview)')}</div>`;
}
async function offOpen(kind, slot) {
  offEl().hidden = false;
  if (kind) { OP.kind = kind; OP.slot = slot || 0; }
  if (OP.kind === 'cam' && !['remote', 'none'].includes(S.inputs[OP.slot]?.type)) {
    const k = S.inputs.findIndex((x, j) => x.type === 'remote' && !live.pcs[j]); const k2 = k >= 0 ? k : S.inputs.findIndex((x) => x.type === 'remote' || x.type === 'none');
    if (k2 >= 0) OP.slot = k2; else OP.kind = 'ctl';
  }
  await offStart();
}
function offClose() {
  const o = document.getElementById('offPair'); if (o) o.hidden = true;
  offStopScan();
  if (OP.run && !OP.run.done) { try { OP.run.pc.close(); } catch (e) { /* */ } }
  OP.run = null;
}
function offStopScan() { clearInterval(OP.scanT); OP.scanT = null; if (OP.cam) { OP.cam.getTracks().forEach((t) => t.stop()); OP.cam = null; } }
async function offScanner() {
  if (OP.dec) return OP.dec;
  if ('BarcodeDetector' in window) { try { const bd = new BarcodeDetector({ formats: ['qr_code'] }); OP.dec = async (c) => { const r = await bd.detect(c); return r[0]?.rawValue || ''; }; return OP.dec; } catch (e) { /* */ } }
  if (!window.jsQR) await new Promise((res) => { const sc = document.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js'; sc.onload = res; sc.onerror = res; document.head.appendChild(sc); });
  if (!window.jsQR) return null;
  OP.dec = async (c) => { const x = c.getContext('2d', { willReadFrequently: true }), d = x.getImageData(0, 0, c.width, c.height); const r = window.jsQR(d.data, d.width, d.height, { inversionAttempts: 'dontInvert' }); return r ? r.data : ''; };
  return OP.dec;
}
async function offStart() {
  offKinds();
  if (OP.run && !OP.run.done) { try { OP.run.pc.close(); } catch (e) { /* */ } }
  const run = OP.run = { kind: OP.kind, slot: OP.slot, done: false };
  const msg = (t) => { if (OP.run === run) $('#offMsg').textContent = t; };
  $('#offQr').innerHTML = '<p class="note">QR-code maken…</p>';
  /* eerst de camera van de Mac aan: dan geeft de browser ook het echte wifi-adres vrij */
  if (!OP.cam) {
    try { const ds = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput'); const bi = ds.find((d) => /facetime|ingebouwd|built-in|macbook/i.test(d.label));
      OP.cam = await navigator.mediaDevices.getUserMedia({ video: { ...(bi ? { deviceId: { exact: bi.deviceId } } : {}), width: { ideal: 1280 }, height: { ideal: 720 } } });
      $('#offCam').srcObject = OP.cam;
    } catch (e) { msg('De camera van de Mac mag niet aan: sta hem toe (adresbalk › camera), anders kan de Mac het antwoord niet lezen.'); }
  }
  let o;
  try { o = await RBSignal.offerOffline(); } catch (e) { $('#offQr').innerHTML = `<p class="note">Lukt niet: ${esc(e.message || e)}</p>`; return; }
  if (OP.run !== run) { try { o.pc.close(); } catch (e) { /* */ } return; }
  Object.assign(run, o);
  const url = `${offLink(run.kind, run.slot)}~x=${o.code}`;
  $('#offQr').innerHTML = qrSvg(url, 'L') || '<p class="note">QR-bibliotheek niet geladen</p>';
  window.__rbOffUrl = url;
  msg(`Voor ${offLabel(run.kind, run.slot)}. Het toestel toont daarna een eigen QR-code: houd dat scherm voor de camera van deze Mac.`);
  o.dc.onopen = () => offLinked(run);
  o.pc.onconnectionstatechange = () => { if (o.pc.connectionState === 'failed' && OP.run === run) msg('Verbinden mislukt: zitten beide toestellen op hetzelfde wifi-netwerk of dezelfde hotspot?'); };
  const dec = await offScanner(), cv = document.createElement('canvas');
  clearInterval(OP.scanT);
  let busy = false;
  const take = async (txt) => {
    if (!/^RB1:/.test(txt || '') || run.ans) return;
    run.ans = true; msg('Antwoord gelezen ✓ · verbinden…');
    try { await o.answer(txt); } catch (e) { run.ans = false; msg('Deze QR-code hoort bij een oude koppeling: scan stap 1 opnieuw met het toestel.'); }
  };
  window.__rbOffAnswer = take;
  if (!dec) { msg('Kan hier geen QR-codes lezen (geen internet bij de eerste keer laden?).'); return; }
  OP.scanT = setInterval(async () => {
    const v = $('#offCam'); if (busy || run.ans || !v || !v.videoWidth) return;
    busy = true;
    try { const w = Math.min(960, v.videoWidth); cv.width = w; cv.height = Math.round(w * v.videoHeight / v.videoWidth); cv.getContext('2d').drawImage(v, 0, 0, cv.width, cv.height); await take(await dec(cv)); } catch (e) { /* */ }
    busy = false;
  }, 250);
}
/* ---- vaste koppelingen: elk toestel één keer koppelen, daarna verbindt het vanzelf (ook na herladen of als het scherm op slot ging) ---- */
live.rbk = {};
let rbkList = [];
const rbkSave = () => RBSignal.kvSet('rbk-regie', rbkList.map((x) => ({ pid: x.pid, peer: x.peer, spares: x.spares, meta: x.meta })));
/* bericht van een toestel dat fysiek met deze Mac gekoppeld is: welkom, en door naar de gewone afhandeling */
function rbkMsg(rec, m) {
  if (m.type === 'hello' && typeof m.from === 'string' && ['cam', 'ctl', 'tv'].includes(m.kind || 'cam') && !isApproved(m.from, m.kind || 'cam')) {
    approved = approved.filter((a) => a.id !== m.from); approved.push({ id: m.from, kind: m.kind || 'cam', name: m.name || offLabel(rec.meta.kind, rec.meta.slot), at: Date.now() }); saveApproved();
  }
  onSig(m);
}
function rbkStart(rec, run) {
  const label = () => offLabel(rec.meta.kind, rec.meta.slot);
  let item = null, seen = false;
  const P = RBSignal.peer(rec, {
    save: () => rbkSave(),
    meta: () => ({ kind: rec.meta.kind, slot: rec.meta.slot }),
    onMsg: (m) => rbkMsg(rec, m),
    onOpen: () => {
      if (!item) { item = { get dc() { return P.cur && P.cur.dc; }, pid: rec.pid, kind: rec.meta.kind, slot: rec.meta.slot, label: label(), t: Date.now() }; live.offl.push(item); }
      if (rec.meta.kind === 'cam') live.sig.send({ type: 'request', slot: rec.meta.slot });
      sendTally(true); offListRender(); offBtnPaint();
      if (seen) { toast(`${label()}: weer verbonden (vaste koppeling) ✓`); logEv(`${label()}: vanzelf weer verbonden zonder internet`); }
      seen = true;
    },
    onDown: () => {
      live.offl = live.offl.filter((x) => x !== item); item = null;
      toast(`${label()}: verbinding weg, komt vanzelf terug zodra het toestel er weer is`); logEv(`${label()}: verbinding zonder internet weg (vaste koppeling wacht)`);
      offListRender(); offBtnPaint();
    },
  });
  P.forget = () => rbkForget(rec.pid, true);
  live.rbk[rec.pid] = P;
  if (run) P.adopt(run.pc, run.dc);
  return P;
}
function rbkForget(pid, fromDev) {
  const P = live.rbk[pid]; if (P) { if (!fromDev) P.send({ type: 'rbk-bye' }); P.stop(); delete live.rbk[pid]; }
  const rec = rbkList.find((x) => x.pid === pid); rbkList = rbkList.filter((x) => x.pid !== pid); rbkSave();
  live.offl = live.offl.filter((x) => x.pid !== pid);
  if (rec) logEv(`Vaste koppeling vergeten: ${offLabel(rec.meta.kind, rec.meta.slot)}`);
  offListRender(); offBtnPaint();
}
setTimeout(async () => {
  if (!window.RBSignal?.peer) return;
  const L = await RBSignal.kvGet('rbk-regie'); if (!Array.isArray(L)) return;
  rbkList = L.filter((x) => x && x.pid && x.meta);
  for (const rec of rbkList) rbkStart(rec);
  offBtnPaint();
}, 1500);
function offLinked(run) {
  run.done = true;
  /* een nieuwe koppeling voor dezelfde plek vervangt de oude */
  rbkList.filter((x) => x.meta.kind === run.kind && (x.meta.slot | 0) === (run.slot | 0)).forEach((x) => rbkForget(x.pid));
  const rec = { pid: RBSignal.rid(10), peer: null, spares: [], meta: { kind: run.kind, slot: run.slot | 0 } };
  rbkList.push(rec); rbkSave();
  const lab = offLabel(run.kind, run.slot);
  rbkStart(rec, run);
  toast(`${lab} gekoppeld ✓ Vanaf nu verbindt hij vanzelf`); logEv(`${lab} vast gekoppeld zonder internet`);
  $('#offMsg').textContent = `✓ ${lab} is gekoppeld en onthouden: de volgende keer verbindt hij vanzelf. Kies hierboven het volgende toestel.`;
  $('#offQr').innerHTML = '<div class="offok">✓</div>';
  clearInterval(OP.scanT); OP.scanT = null;
  offListRender();
}
function offBtnPaint() { const b = document.getElementById('offBtn'); if (!b) return; const on = live.offl.length, n = rbkList.length; const m = b.closest('#insM') ? ' Zonder internet koppelen' : ''; b.textContent = n ? `📶${m} ${on}/${n}` : `📶${m}`; b.classList.toggle('warn', n > 0 && on < n); }
(() => { const cb = document.getElementById('chkBtn'); if (!cb || document.getElementById('offBtn')) return; const b = document.createElement('button'); b.id = 'offBtn'; b.className = 'tbtn'; b.textContent = '📶'; b.title = 'Koppelen zonder internet: iPhones, iPad, microfoon-telefoon en tv via QR-codes'; b.addEventListener('click', () => offOpen()); cb.before(b); })();
function offListRender() {
  const el = document.getElementById('offList'); if (!el) return;
  el.innerHTML = rbkList.length ? `<b>Vaste koppelingen</b> <span class="note">(één keer gekoppeld, verbinden vanzelf)</span>${rbkList.map((x) => { const st = live.rbk[x.pid]?.state() || 'wacht';
    return `<div class="offrow"><span class="dot ${st}"></span><b>${esc(offLabel(x.meta.kind, x.meta.slot))}</b><span class="note">${st === 'open' ? 'verbonden' : st === 'zoekt' ? 'zoekt het toestel…' : 'wacht tot het toestel er is'}</span><button class="sbtn" data-offforget="${esc(x.pid)}">Vergeten</button></div>`; }).join('')}
    <p class="note">Komt een toestel niet vanzelf terug? Dan zijn de regie en dat toestel allebei dicht geweest: koppel het hierboven nog één keer.</p>` : '';
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-offforget]'); if (!b) return; const rec = rbkList.find((x) => x.pid === b.dataset.offforget); if (rec && confirm(`Vaste koppeling met ${offLabel(rec.meta.kind, rec.meta.slot)} vergeten? Dan moet je dat toestel opnieuw koppelen.`)) rbkForget(rec.pid); });
setInterval(() => { const o = document.getElementById('offPair'); if (o && !o.hidden) offListRender(); }, 2000);
let netLast = 'connecting';
function netShow(st) {
  netLast = st = st || netLast;
  const el = $('#netSt'), off = !navigator.onLine || (st !== 'online' && st !== 'connecting');
  el.className = `net ${off ? 'cable' : st}`; el.textContent = off ? 'KABEL' : 'NET';
  el.title = st === 'online' ? `Regie ${room} online` : 'Geen netwerk: kabel-camera\'s, kabel-uitgang, opnemen en alles in de regie werken gewoon door';
}
window.addEventListener('online', () => netShow());
window.addEventListener('offline', () => netShow());
function requestRemote(slot) { live.sig?.send({ type: 'request', slot }); }
function welcome(m) {
  live.sig.send({ type: 'go', to: m.from, ice: iceServers() });
  sendTally(true);
  if (m.kind === 'tv') startTv(m);
}
/* ---------- tv-uitgangen via het netwerk ---------- */
async function startTv(m) {
  try { await startTv2(m); } catch (e) { const t = live.tvs[m.from]; if (t) { t.state = `Fout: ${e.message || e}`; renderOut(); } console.error(e); }
}
async function startTv2(m) {
  stopTv(m.from, true);
  await RBSignal.unlockIce();
  const view = m.view === 'mv' ? 'mv' : 'pgm';
  ensureAudio();
  const stream = view === 'mv' ? mv.captureStream(25) : programStream();
  const pc = new RTCPeerConnection({ iceServers: iceServers() });
  const q = tvQ();
  stream.getVideoTracks().forEach((t) => { try { t.contentHint = q === 'scherp' ? '' : 'motion'; } catch (e) { /* */ } });
  stream.getTracks().forEach((t) => pc.addTrack(t, stream));
  RBSignal.preferH264(pc);
  try {
    const vs = pc.getSenders().find((x) => x.track && x.track.kind === 'video');
    const p = vs.getParameters(); p.encodings = p.encodings && p.encodings.length ? p.encodings : [{}];
    const big = view === 'pgm' && H > 720;
    /* via wifi maximaal 4K (8K past niet door een draadloos netwerk); 8K gaat via de kabel-uitgang */
    Object.assign(p.encodings[0], q === 'scherp'
      ? { maxBitrate: H >= 2160 ? 25e6 : big ? 14e6 : 8e6, maxFramerate: 30, priority: 'high', networkPriority: 'high', scaleResolutionDownBy: view === 'pgm' && H > 2160 ? H / 2160 : 1 }
      : { maxBitrate: 5e6, maxFramerate: 30, scaleResolutionDownBy: big ? H / 720 : 1 });
    p.degradationPreference = q === 'scherp' ? 'maintain-resolution' : 'maintain-framerate';
    await vs.setParameters(p).catch(() => {});
  } catch (e) { /* standaard */ }
  const tv = { pc, view, name: String(m.name || 'Tv').slice(0, 30), stream, pending: [], ready: false, state: 'Verbinden…', t: Date.now(), oid: RBSignal.rid(6), me: {}, them: {}, ans: 'nee' };
  tv.diagT = setInterval(() => {
    if (live.tvs[m.from] !== tv) return clearInterval(tv.diagT);
    if (pc.connectionState === 'connected') { tvStats(tv); return; }
    tv.state = `Verbinden… ice:${pc.iceConnectionState} · antwoord:${tv.ans} · regie ${RBSignal.fmt(tv.me)} · tv ${RBSignal.fmt(tv.them)}`; tvStateShow(m.from);
  }, 1000);
  pc.addEventListener('icecandidate', (e) => { if (e.candidate) RBSignal.count(e.candidate, tv.me); });
  live.tvs[m.from] = tv;
  pc.onicecandidate = (e) => { if (e.candidate) live.sig.send({ type: 'tvice', to: m.from, oid: tv.oid, cand: e.candidate.toJSON() }); };
  pc.onconnectionstatechange = () => {
    if (live.tvs[m.from] !== tv) return;
    if (pc.connectionState === 'failed' && !RBSignal.ipUnlocked()) toast('Tv mislukt: sta microfoon toe in Safari (alleen nodig om het wifi-adres te vinden)');
    const st = pc.connectionState;
    tv.state = st === 'connected' ? 'Verbonden' : st === 'failed' ? `Mislukt · regie ${RBSignal.fmt(tv.me)} · tv ${RBSignal.fmt(tv.them)}` : st === 'disconnected' ? 'Onderbroken…' : tv.state;
    if (st === 'closed') stopTv(m.from);
    if (st === 'failed') setTimeout(() => { if (live.tvs[m.from] === tv) stopTv(m.from); }, 20000);
    if (st === 'connected') logEv(`Tv "${tv.name}" verbonden`);
    renderOut();
  };
  await pc.setLocalDescription(await pc.createOffer());
  await gather(pc, 2500);
  if (live.tvs[m.from] !== tv) return;
  live.sig.send({ type: 'tvoffer', to: m.from, oid: tv.oid, sdp: pc.localDescription.sdp });
  renderOut();
}
function tvQ() { try { return localStorage.getItem('regiebank-tvq2') || 'scherp'; } catch (e) { return 'scherp'; } }
function tvStateShow(id) {
  const t = live.tvs[id], el = document.querySelector(`[data-tvst="${CSS.escape(id)}"]`);
  if (t && el) el.textContent = t.state; else if (t && !el) renderOut();
}
async function tvStats(tv) {
  const now = Date.now(); if (now - (tv.stT || 0) < 2000) return;
  try {
    const r = await tv.pc.getStats(); let o = null, pair = null;
    r.forEach((s) => { if (s.type === 'outbound-rtp' && (s.kind || s.mediaType) === 'video') o = s; if (s.type === 'candidate-pair' && s.nominated && s.state === 'succeeded') pair = s; });
    if (!o) return;
    const dt = (o.timestamp - (tv.lastTs || o.timestamp)) / 1000, db = o.bytesSent - (tv.lastB || o.bytesSent);
    tv.lastTs = o.timestamp; tv.lastB = o.bytesSent; tv.stT = now;
    const mbit = dt > 0 ? (db * 8 / dt / 1e6).toFixed(1) : '…';
    const rtt = pair && pair.currentRoundTripTime != null ? ` · ${Math.round(pair.currentRoundTripTime * 1000)} ms` : '';
    const lim = o.qualityLimitationReason && o.qualityLimitationReason !== 'none' ? ` · beperkt door ${o.qualityLimitationReason === 'bandwidth' ? 'wifi' : o.qualityLimitationReason === 'cpu' ? 'rekenkracht' : o.qualityLimitationReason}` : '';
    const id = Object.keys(live.tvs).find((k) => live.tvs[k] === tv);
    tv.state = `Verbonden · ${o.frameHeight || '?'}p ${Math.round(o.framesPerSecond || 0)} fps · ${mbit} Mbit/s${rtt}${lim}`;
    if (id) tvStateShow(id);
  } catch (e) { /* */ }
}
function stopTv(id, silent) {
  const t = live.tvs[id]; if (!t) return;
  delete live.tvs[id];
  try { t.pc.close(); } catch (e) { /* */ }
  t.stream.getVideoTracks().forEach((tr) => tr.stop());
  clearInterval(t.diagT);
  if (!silent) renderOut();
}
const tvLink = (view) => `${baseUrl()}tv.html#${room}${view === 'mv' ? '-mv' : ''}`;
function askNext() {
  const box = $('#ask'), m = live.ask[0];
  if (!m) { box.hidden = true; return; }
  $('#askText').textContent = m.kind === 'ctl'
    ? `${m.name || 'Een apparaat'} wil de regie bedienen als afstandsbediening.`
    : m.kind === 'tv' ? `${m.name || 'Een scherm'} wil het ${m.view === 'mv' ? 'multiview-beeld' : 'programmabeeld'} tonen (tv-uitgang).`
    : `${m.name || 'Een iPhone'} wil verbinden als camera op ingang ${m.slot + 1}.`;
  box.hidden = false;
}
$('#askYes').addEventListener('click', () => {
  const m = live.ask.shift(); if (!m) return;
  if (m.kind === 'tv') RBSignal.unlockIce();
  approved = approved.filter((a) => a.id !== m.from);
  approved.push({ id: m.from, kind: m.kind, name: m.name || (m.kind === 'ctl' ? 'Afstandsbediening' : m.kind === 'tv' ? 'Tv' : 'iPhone'), at: Date.now() });
  saveApproved(); welcome(m); askNext(); renderOut();
});
$('#askNo').addEventListener('click', () => { const m = live.ask.shift(); if (m) live.sig.send({ type: 'deny', to: m.from }); askNext(); });
async function onSig(m) {
  if (m.type === 'hello') {
    const kind = m.kind === 'ctl' ? 'ctl' : m.kind === 'tv' ? 'tv' : 'cam';
    if (kind === 'cam' && !(m.slot >= 0 && m.slot < N)) return;
    m.kind = kind;
    if (kind === 'cam') live.camNames = { ...live.camNames, [m.from]: String(m.name || '') };
    if (!pinCheckHello(m)) return;
    const busy = kind === 'tv' && live.tvs[m.from];
    if (busy && (busy.pc.connectionState === 'connected' || Date.now() - busy.t < 10000)) return;
    if (isApproved(m.from, kind)) welcome(m);
    /* iPad met de goede code: meteen binnen, geen Toestaan meer nodig op de Mac */
    else if (kind === 'ctl' && live.pin && live.pinOk[m.from]) {
      approved = approved.filter((a) => a.id !== m.from);
      approved.push({ id: m.from, kind, name: m.name || 'Afstandsbediening', at: Date.now() }); saveApproved();
      live.ask = live.ask.filter((a) => a.from !== m.from); askNext();
      welcome(m); renderOut(); toast(`${m.name || 'iPad'} gekoppeld met de code ✓`); logEv(`${m.name || 'iPad'}: gekoppeld met de goede code`);
    }
    else if (!live.ask.some((a) => a.from === m.from)) { live.ask.push(m); askNext(); }
  } else if (m.type === 'offer') {
    const i = m.slot;
    if (!(i >= 0 && i < N) || !isApproved(m.from, 'cam')) return;
    if (S.inputs[i].type === 'none') { S.inputs[i].type = 'remote'; if (/^In \d$/.test(S.inputs[i].name)) S.inputs[i].name = /Laptop/.test(live.camNames?.[m.from] || '') ? `LAPTOP ${i + 1}` : `CAM ${i + 1}`; renderAll(); save(); }
    if (S.inputs[i].type !== 'remote') return;
    stopSource(i);
    live.sig.send({ type: 'kick', slot: i, keep: m.from });
    const pc = new RTCPeerConnection({ iceServers: iceServers() });
    const entry = { pc, cid: m.from, pending: [], ready: false };
    live.pcs[i] = entry;
    const video = newVideo(true);
    live.src[i] = { el: video, status: 'Verbinden…' };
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
      if (live.src[i]) live.src[i].status = s === 'connected' ? '' : s === 'failed' ? 'Verbinding mislukt (ander netwerk? stel TURN in)' : s === 'disconnected' ? 'Verbinding weg…' : live.src[i].status;
      if (s === 'connected') sendTally(true);
    };
    await pc.setRemoteDescription({ type: 'offer', sdp: m.sdp });
    entry.ready = true;
    for (const c of entry.pending) { try { await pc.addIceCandidate(c); } catch (e) { /* */ } }
    await pc.setLocalDescription(await pc.createAnswer());
    await gather(pc, 2000);
    if (live.pcs[i] !== entry) return;
    live.sig.send({ type: 'answer', to: m.from, sdp: pc.localDescription.sdp });
  } else if (m.type === 'ice' && m.to === 'mixer') {
    const e = live.pcs[m.slot];
    if (!e || e.cid !== m.from) return;
    if (e.ready) { try { await e.pc.addIceCandidate(m.cand); } catch (err) { /* */ } } else e.pending.push(m.cand);
  } else if (m.type === 'michello' && typeof m.from === 'string' && m.from.startsWith('mic-')) {
    const r = live.rmicRtc; if (r && r.from === m.from && (r.pc.connectionState === 'connected' || (['new', 'connecting'].includes(r.pc.connectionState) && Date.now() - r.t < 8000))) return;
    live.sig?.send({ type: 'micgo', to: m.from, ice: iceServers() });
  } else if (m.type === 'micoffer' && typeof m.from === 'string' && m.from.startsWith('mic-') && m.sdp) {
    rmicRtcStart(m);
  } else if (m.type === 'mic' && typeof m.from === 'string' && m.from.startsWith('mic-') && Number.isFinite(+m.db)) {
    live.rmic = { db: clamp(+m.db, -100, 0), t: Date.now(), from: m.from };
    if (Date.now() - (live.rmicAck || 0) > 800) { live.rmicAck = Date.now(); live.sig?.send({ type: 'micack', to: m.from, on: S.zaal.scene === 'meter' || !!live.zmeter, use: meterPhone() }); }
  } else if (m.type === 'ctl' && isApproved(m.from, 'ctl')) { m._bc = false; if (!live.pin || live.pinOk[m.from]) handleCtl(m); else live.sig.send({ type: 'pinask', to: m.from }); }
  else if (m.type === 'tvanswer' && live.tvs[m.from]) {
    const tv = live.tvs[m.from];
    if (m.oid && m.oid !== tv.oid) return;
    if (tv.ready) return;
    RBSignal.countSdp(m.sdp, tv.them);
    try { await tv.pc.setRemoteDescription({ type: 'answer', sdp: m.sdp }); tv.ans = 'ja'; } catch (e) { tv.ans = 'fout ' + (e.name || ''); return; }
    tv.ready = true;
    for (const c of tv.pending) { try { await tv.pc.addIceCandidate(c); } catch (e) { /* */ } }
  } else if (m.type === 'tvice' && m.to === 'mixer' && live.tvs[m.from]) {
    const tv = live.tvs[m.from];
    if (m.oid && m.oid !== tv.oid) return;
    RBSignal.count(m.cand, tv.them);
    if (tv.ready) { try { await tv.pc.addIceCandidate(m.cand); } catch (e) { /* */ } } else tv.pending.push(m.cand);
  } else if (m.type === 'bye' && live.tvs[m.from]) stopTv(m.from);
  else if (m.type === 'camst' && m.slot >= 0 && m.slot < N && live.pcs[m.slot]?.cid === m.from) cqCam(m.slot, m);
  else if (m.type === 'reply' && isApproved(m.from, 'cam') && m.slot >= 0 && m.slot < N) {
    const text = String(m.text || '').slice(0, 40);
    live.replies[m.slot] = { text, t: Date.now() };
    toast(`${S.inputs[m.slot].name}: ${text}`); logEv(`${S.inputs[m.slot].name} meldt: ${text}`);
  }
}
/* instellingen vanaf de iPad: alleen deze velden, met controle op de waarden */
function remoteSet(k, v) {
  const str = (n) => String(v ?? '').slice(0, n), num = (a, b) => clamp(+v || 0, a, b);
  if (k === 'people' && Array.isArray(v)) {
    const d = S.dsk1;
    d.people = v.slice(0, 40).map((p) => ({ name: String(p?.[0] ?? '').slice(0, 40), sub: String(p?.[1] ?? '').slice(0, 60) }));
    fixPeople(); d.name = d.people[d.cur].name; d.sub = d.people[d.cur].sub;
  }
  else if (k === 'name' && Array.isArray(v) && S.inputs[v[0]]) S.inputs[v[0]].name = String(v[1] ?? '').slice(0, 20) || `In ${v[0] + 1}`;
  else if (k === 'pos' && ['left', 'center', 'right'].includes(v)) S.dsk1.pos = v;
  else if (k === 'ticker') S.ticker.text = str(300);
  else if (k === 'speed') S.ticker.speed = num(30, 300);
  else if (k === 'corner' && ['tl', 'tr', 'bl', 'br'].includes(v)) S.dsk2.corner = v;
  else if (k === 'size') S.dsk2.size = num(0.05, 0.4);
  else if (k === 'ctLabel') S.count.label = str(60);
  else if (k === 'mins') { S.count.mins = Math.round(num(1, 180)); if (!S.count.running) S.count.remain = S.count.mins * 60; }
  else if (k === 'brbT') S.brb.title = str(60);
  else if (k === 'brbS') S.brb.sub = str(80);
  else if (k === 'accent' && /^#[0-9a-f]{6}$/i.test(v)) S.dsk1.accent = v;
  else if (k === 'tbg' && /^#[0-9a-f]{6}$/i.test(v)) S.ticker.bg = v;
  else if (k === 'opacity') S.dsk2.opacity = num(0.1, 1);
  else if (k === 'master') S.audio.master = Math.round(num(-60, 10));
  else if (k === 'backup') { makeBackup(true); toast('Back-up gemaakt (via iPad)'); }
  else if (typeof k === 'string' && k.startsWith('z.') && zTextKey(k.slice(2))) { zaalText(k.slice(2), v); if (paneOn('keys')) renderKeysPane(); return; }
  else if (typeof k === 'string' && k.startsWith('z.') && ZAAL_KEYS.includes(k.slice(2)) && k !== 'z.scene' && k !== 'z.zhide' && k !== 'z.myA' && k !== 'z.papa' && k !== 'z.kfoto' && k !== 'z.pps' && k !== 'z.ppman') { const zk = k.slice(2); S.zaal[zk] = zk === 'loc' ? clamp(+v | 0, 0, 4) : zk === 'callIn' ? clamp(+v | 0, 0, N) : String(v ?? '').slice(0, zLen(zk)); if (zk === 'loc') zActSync(); else if (zk === 'act') zActStore(); }
  else if (k === 'res' && RES[v]) { if (live.recorder || live.whip) toast('Stop eerst opname/stream'); else setRes(v); }
  else if (k === 'fps' && [25, 30, 60].includes(+v)) { if (!(live.recorder || live.whip)) { S.fps = +v; perfWarned = false; bewReset(); } }
  else if (k === 'lite') { S.lite = !!v; perfWarned = true; }
  else if (k === 'macCam') { S.macCam = !!v; S.inputs.forEach((x, i) => { if (x.type === 'camera') startCamera(i); }); }
  else if (k === 'tvq' && ['snel', 'scherp'].includes(v)) {
    try { localStorage.setItem('regiebank-tvq2', v); } catch (e) { /* */ }
    Object.keys(live.tvs).forEach((id) => { const t = live.tvs[id]; startTv({ from: id, view: t.view, name: t.name }); });
  }
  else return;
  save(); renderBuses(); renderInputs();
  if (paneOn('keys')) renderKeysPane();
  if (paneOn('out')) renderOut();
}
/* bedieningspaneel op dezelfde Mac (apart venster, bv. naar de iPad gesleept via Sidecar met een USB-C-kabel):
   praat rechtstreeks met de regie, zonder internet */
try {
  live.bc = new BroadcastChannel('regiebank-local');
  live.bc.onmessage = (e) => {
    const m = e.data || {};
    if (m.type === 'hello' && m.kind === 'ctl') { live.bc.postMessage({ type: 'go', to: m.from }); sendTally(true); }
    else if (m.type === 'ctl') { m._bc = true; handleCtl(m); }
  };
} catch (e) { live.bc = null; }
const panelLink = () => `${baseUrl()}remote.html#local`;
function openPanel() {
  if (IS_TABLET) { toast('Het paneel-venster is voor de Mac. Op de iPad: scan de QR-code die op de Mac staat.'); return; }
  const w = window.open(panelLink(), 'rbpanel', 'popup,width=1180,height=820');
  if (!w) toast('Venster geblokkeerd: sta pop-ups toe');
}
/* ontvangstbewijs naar de iPad/iPhone: die trilt of kleurt dan groen (of rood als het op slot zit) */
function ctlAck(m, ok, why) {
  const msg = { type: 'ack', to: m.from, id: m.id, ok, ...(why ? { why } : {}) };
  try { if (m._dc) lnSend(m.from, msg); else if (m._bc) live.bc?.postMessage(msg); else live.sig?.send(msg); } catch (e) { /* */ }
}
function handleCtl(m) {
  const { a, v } = m;
  /* emb = de animatieknoppen in het eigen scherm van de Mac: dat is geen iPad, dus telt niet als verbonden en mag niets goedkeuren */
  live.ctlLast = Date.now(); if (!m.emb) live.padLast = live.ctlLast; if (m.thumbs) live.thumbWant = Date.now();
  if (a === 'ping' && !m.emb) { if (m.wake !== undefined) live.padWake = m.wake; if (m.bat !== undefined) live.padBat = m.bat; if (typeof m.vast === 'string') { live.padVast = m.vast; live.padVastT = Date.now(); } }
  if (thCtl(m)) return;
  if (lnCtl(m)) return;
  if (a === 'ping') return;
  /* tik die is blijven hangen (iPad was even zonder wifi): niet alsnog uitvoeren, want de iPad heeft al gemeld dat hij niet aankwam */
  if (m.id && m.ts > 0 && Date.now() - m.ts > 2500 && Date.now() - m.ts < 864e5) { ctlAck(m, false, 'laat'); logEv(`Tik van de iPad kwam ${Math.round((Date.now() - m.ts) / 1000)} s te laat binnen: niet uitgevoerd`); return; }
  if (a === 'pauze') { pauzeSet(v === undefined || v === null ? !live.pauze : !!v); if (m.id) ctlAck(m, true); return; }
  if (live.pauze) { if (m.id) ctlAck(m, false); pauzeWarn(); sendTally(true); return; }
  /* pas groen als het ook echt gelukt is: deze melding gaat weg nadat de opdracht hieronder klaar is */
  live.ctlNee = 'fout'; if (m.id) queueMicrotask(() => ctlAck(m, !live.ctlNee, live.ctlNee)); ctlDoe(m); if (live.ctlNee === 'fout') live.ctlNee = '';
}
function ctlDoe(m) {
  const { a, v } = m;
  if (live.soep) { soepStop(); if (a !== 'panic') { toast('Er werd op de iPad gedrukt: de Soepeltest is gestopt'); return; } setTimeout(() => ctlDoe(m), 1900); return; }
  if (a === 'inst') { instCtl(m); return; }
  if (a === 'instf') { instFoto(m); return; }
  if (ctlExtra(a, v)) { sendTally(true); return; }
  if (a === 'test') { testCard(!live.test); return; }
  if (['pvw', 'pgm'].includes(a)) act(a, typeof v === 'string' && /^\d$/.test(v) ? +v : v);
  else if (['cut', 'auto', 'ftb', 'rec', 'replay', 'panic'].includes(a)) act(a);
  else if (a === 'ptz') act('ptz', v);
  else if ((a === 'on' || a === 'off') && KEYERS.includes(v)) act(a, v);
  else if (a === 'macro' && v >= 0 && v < 8) runMacro(v);
  else if (a === 'pres') presGo(v);
  else if (a === 'style' && STYLES.some(([k]) => k === v)) act('style', v);
  else if (a === 'rate' && RATES.includes(+v)) act('rate', +v);
  else if (a === 'qname' && v && typeof v === 'object') {
    const n = String(v.n || '').trim().slice(0, 40), sb = String(v.s || '').trim().slice(0, 60); if (!n) return;
    fixPeople(); const d = S.dsk1; let i = d.people.findIndex((p) => (p.name || '').toLowerCase() === n.toLowerCase());
    if (i < 0) { d.people.push({ name: n, sub: sb }); if (d.people.length > 30) d.people.shift(); i = d.people.length - 1; } else if (sb) d.people[i].sub = sb;
    pickPerson(i);
    if (v.live) { if (S.dsk1.on) setKeyer('dsk1', true); else act('on', 'dsk1'); toast(`Naambalk in beeld: ${n}`); } else toast(`In de lijst gezet: ${n}`);
    if (paneOn('keys')) renderKeysPane(); save(); sendTally(true); if (m.id) ctlAck(m, true);
  }
  else if (a === 'person') { act('person', +v); if (m.live && !S.dsk1.on) act('on', 'dsk1'); }
  else if (a === 'person2') { act('person2', +v); if (m.live && S.dsk1.cur2 >= 0 && !S.dsk1.on) act('on', 'dsk1'); }
  else if (a === 'scene' && typeof v === 'string') act('scene', v);
  else if (a === 'set') remoteSet(m.k, v);
  else if (a === 'zaal' && typeof v === 'string') { zaalGo(v); }
  else if (a === 'zspoel' && Array.isArray(v)) zSpoel(String(v[0]), +v[1], !!v[2]);
  else if (a === 'ptap') pTap(+v < 0 ? -1 : 1);
  else if (a === 'sj') sjDo(String(v));
  else if (a === 'pppick') papaPick(v === 'terug' ? 'terug' : +v);
  else if (a === 'ppord' && Array.isArray(v)) papaMove(+v[0], +v[1]);
  else if (a === 'ppth') papaThumbSend();
  else if (a === 'zverder') zVerder();
  else if (a === 'db') { if (v === 'go') dbVolgende(true); else if (v === 'next') dbGo(DB_.idx + 1); else if (v === 'prev') dbGo(DB_.idx - 1); else if (v === 'mic') dbListen(!(DB_.listen && live.sr)); else if (v === 'probe') probeer(); else if (v === 'oefa' || v === 'oefa30') oefAvond(v === 'oefa30' ? 30 : 12); else if (v === 'oefp') oefPause(); else if (v === 'probeinf') probeer(true); else if (v === 'follow') { DB_.follow = !DB_.follow; dbSave(); sendTally(true); } else if (typeof v === 'number') dbGo(v, 'force'); }
  else if (a === 'zaalset' && Array.isArray(v) && zTextKey(v[0])) { zaalText(v[0], v[1]); if (paneOn('keys')) renderKeysPane(); }
  else if (a === 'zaalset' && Array.isArray(v) && ZAAL_KEYS.includes(v[0]) && v[0] !== 'scene' && v[0] !== 'zhide' && v[0] !== 'myA' && v[0] !== 'papa' && v[0] !== 'kfoto' && v[0] !== 'pps') { S.zaal[v[0]] = v[0] === 'loc' ? clamp(+v[1] | 0, 0, 4) : v[0] === 'callIn' ? clamp(+v[1] | 0, 0, N) : String(v[1] ?? '').slice(0, zLen(v[0])); if (v[0] === 'loc') zActSync(); else if (v[0] === 'act') zActStore(); if (paneOn('keys')) renderKeysPane(); save(); }
  else if (a === 'vid' && Array.isArray(v) && S.inputs[v[0]]) {
    const i = v[0], el = live.src[i]?.el;
    if (v[1] === 'play') el?.play?.().catch(() => {}); else if (v[1] === 'pause') el?.pause?.(); else if (v[1] === 'rewind' && el) el.currentTime = 0;
    else if (v[1] === 'loop') { S.inputs[i].loop = !S.inputs[i].loop; if (el) el.loop = S.inputs[i].loop; save(); }
  }
  else if (a === 'assign' && Array.isArray(v) && S.inputs[v[0]] && (live.media || []).some((m) => m.id === v[1])) {
    const i = v[0]; S.inputs[i].type = 'video'; attachMedia(i, v[1]).then(() => { renderAll(); sendTally(true); }); save(); renderAll();
  }
  else if (a === 'tbar' && !S.stingRun) tbarSet(clamp(+v || 0, 0, 1));
  else if (a === 'pt') ptToggle(v === undefined || v === null ? !live.pt : !!v);
  else if (a === 'count') { if (v === 'start') countStart(); else if (v === 'pause') countPause(); else if (v === 'reset') countReset(); if (paneOn('keys')) renderKeysPane(); }
  sendTally(true);
}
let lastTally = '';
/* de naam van de nieuwe Jeugprins gaat pas naar de iPad als hij ook echt op de tv komt (na punt 11), niet eerder */
function naamGeheim() { const z = S.zaal; return regieWeg() && !(z.scene === 'onthul' || (z.scene === 'prins' && (!z.pman || (z.ptap || []).length >= 11))); }
function sendTally(force) {
  if (!live.sig && !live.bc) return;
  const pgm = [], pvw = [];
  for (let i = 0; i < N; i++) { if (onAirWeight(i) > 0) pgm.push(i); else if (involves(S.pvw, i)) pvw.push(i); }
  const msg = {
    type: 'tally', pgm, pvw, names: S.inputs.map((x) => x.name),
    bus: { pgm: S.pgm, pvw: S.pvw }, pvwNo: SAFE.on && !hasSignal(S.pvw), keyers: Object.fromEntries(KEYERS.map((k) => [k, S[k].on])),
    ftb: S.ftb.on, atem: typeof atemTally === 'function' ? atemTally() : null, dskOut: dskOutSec(), panic: !!live.panic, bwa: BW.src >= 0 && !BW.done && !BW.cancel ? live.bwAlarm : null, pauze: !!live.pauze, test: !!live.test, ...(Date.now() - (live.ctlLast || 0) < 20000 && typeof ctlTally === 'function' ? ctlTally() : {}), db: typeof dbTally === 'function' ? dbTally() : null, rec: !!live.recorder, pres: { idx: S.pres.idx, n: live.slides.length, name: S.pres.name },
    macros: S.macros.map((x) => (x.steps.length ? x.name : '')), count: S.count.running,
    style: S.trans.style, rate: S.trans.rate, prog: Math.round(curP() * 100) / 100, pt: !!live.pt, tTop: S.tFromTop,
    ct: Math.ceil(countRemain()), ctMins: S.count.mins,
    rw: regieWeg() ? 1 : 0, vul: regieWeg() ? vulLijst().filter((q) => !q.foto).map((q) => (q.geheim ? [q.id, q.p, q.t, '', '', 0, 1] : [q.id, q.p, q.t, q.v, q.ph || '', q.max || 40, 0, q.num ? 1 : 0])) : null, slot: live.locked ? 1 : 0, donker: document.body.classList.contains('dark') ? 1 : 0,
    zn: ZN, zt: { nu: Date.now(), t0: S.zaal.t0 || 0, prev: S.zaal.prev || '', prevT0: S.zaal.prevT0 || 0, uit: (live.outs || []).some((o) => !o.win.closed && o.zaal && outStatus(o).other !== false), ntx: DRAAIBOEK[DB_.idx + 1]?.tx || '' }, zaal: { ...zDurTally(), myl: (S.zaal.my || []).map((a) => [a.id, String(a.n || 'Eigen animatie').slice(0, 40)]), myc: S.zaal.myc || '', ...papaTally(), act: String(S.zaal.act || window.ZaalAnim?.LOCS?.[S.zaal.loc | 0]?.act || '').slice(0, 60), scene: S.zaal.scene, oefen: !!S.zaal.oefen, loc: S.zaal.loc, num: S.zaal.num, pname: naamGeheim() ? '' : S.zaal.pname, ptitle: S.zaal.ptitle, text: S.zaal.text, brief: S.zaal.brief, pman: !!S.zaal.pman, ptap: (S.zaal.ptap || []).length, sjA: +S.zaal.sjA || 0, sjS: +S.zaal.sjS || 0, sjW: !!S.zaal.sjW },
    vids: S.inputs.map((x, i) => {
      if (x.type !== 'video' && x.type !== 'playlist') return null;
      const el = live.src[i]?.el, d = el && isFinite(el.duration) ? el.duration : 0;
      return [i, x.name, !!(el && !el.paused), d ? Math.ceil(d - el.currentTime) : 0, x.mediaId || ''];
    }).filter(Boolean),
    media: (live.media || []).filter((m) => m.kind === 'video').slice(0, 40).map((m) => [m.id, m.name]),
    people: (fixPeople(), S.dsk1.people.map((p) => [p.name, p.sub])), pcur: S.dsk1.cur, pcur2: S.dsk1.cur2, scenes: scenes.map((x) => x.name),
    cfg: {
      pos: S.dsk1.pos, ticker: S.ticker.text, speed: S.ticker.speed, corner: S.dsk2.corner, size: S.dsk2.size,
      ctLabel: S.count.label, mins: S.count.mins, brbT: S.brb.title, brbS: S.brb.sub,
      res: S.res, fps: S.fps, lite: S.lite, macCam: S.macCam, tvq: tvQ(), gpu: !!live.gl, tablet: IS_TABLET,
      accent: S.dsk1.accent, tbg: S.ticker.bg, opacity: S.dsk2.opacity, master: S.audio.master, saved: saveOk,
      perf: `${fpsReal}/${doelFps()} FPS · ${Math.round(((live.perfMs || 0) / (1000 / doelFps())) * 100)}%`,
      perfLvl: fpsReal < doelFps() * 0.55 ? 'bad' : fpsReal < doelFps() * 0.8 ? 'warn' : 'ok',
      ...Object.fromEntries(ZAAL_KEYS.filter((k) => k !== 'scene' && k !== 'kfoto').map((k) => [`z.${k}`, S.zaal[k]])),
    },
  };
  const k = JSON.stringify(msg);
  if (force || k !== lastTally) { lastTally = k; live.sig?.send(msg); try { live.bc?.postMessage(msg); } catch (e) { /* */ } lnBroadcast(k); }
}
setInterval(() => sendTally(true), 3000);
setInterval(() => { if (S.count.running || S.inputs.some((x, i) => (x.type === 'video' || x.type === 'playlist') && live.src[i]?.el && !live.src[i].el.paused)) sendTally(); }, 1000);
const baseUrl = () => `${location.origin}${location.pathname.replace(/[^/]*$/, '')}`;
const camLink = (i) => `${baseUrl()}camera.html#${room}-${i + 1}`;
const ctlLink = () => `${baseUrl()}remote.html${regieWeg() ? '?ani=1' : ''}#${room}`;
function qrSvg(text, lvl) {
  if (!window.qrcode) return '';
  const q = window.qrcode(0, lvl || 'M'); q.addData(text); q.make();
  return q.createSvgTag({ cellSize: 3, margin: 2, scalable: true });
}

/* ================= digitale zoom per ingang ================= */
const Z0 = () => ({ z: 1, x: 0.5, y: 0.5 });
const zoomOf = (i) => live.zoom[i] || Z0();
function cropOf(i, sw, sh, mirror) {
  let z = zoomOf(i); const vi = S.inputs[i];
  /* virtuele cameraman: zweven = het shot beweegt heel zacht mee, zoals een camera uit de hand */
  if (vi?.vc?.drift && z.z > 1.05) { const tt = performance.now() / 1000; z = { z: z.z, x: z.x + (Math.sin(tt * 0.55 + i) * 0.7 + Math.sin(tt * 1.3 + i * 3) * 0.3) * 0.009, y: z.y + (Math.sin(tt * 0.41 + i * 2) * 0.7 + Math.sin(tt * 1.1 + i) * 0.3) * 0.006 }; }
  let bx = 0, by = 0, bw = sw, bh = sh;
  if (vi?.type === 'vak') { const q = clamp(vi.q | 0, 0, 3), tr = clamp(+vi.trim || 0, 0, 0.2); bw = sw / 2; bh = sh / 2; bx = (q % 2) * bw; by = (q >> 1) * bh; bx += bw * tr; by += bh * tr; bw *= 1 - 2 * tr; bh *= 1 - 2 * tr; }
  if (z.z <= 1.001) return [bx, by, bw, bh];
  const cw = bw / z.z, ch = bh / z.z, zx = mirror ? 1 - z.x : z.x;
  return [bx + clamp(zx * bw - cw / 2, 0, bw - cw), by + clamp(z.y * bh - ch / 2, 0, bh - ch), cw, ch];
}
function stepZoom(dt) {
  const k = 1 - Math.exp(-dt * 4), now = performance.now();
  live.zt.forEach((t, i) => {
    if (!t) return;
    /* virtuele cameraman: vloeiend in een vaste tijd, in 'uitsnede-ruimte' (midden + breedte), zodat zoomen en schuiven natuurlijk voelt */
    if (t.t0) {
      const e = eio(clamp((now - t.t0) / t.dur, 0, 1)), f = t.from, w = lerp(1 / f.z, 1 / t.z, e);
      live.zoom[i] = { z: 1 / w, x: lerp(f.x, t.x, e), y: lerp(f.y, t.y, e) };
      if (e >= 1) { live.zoom[i] = { z: t.z, x: t.x, y: t.y }; live.zt[i] = null; }
      return;
    }
    const c = { ...zoomOf(i) };
    let done = true;
    for (const f of ['z', 'x', 'y']) { c[f] += (t[f] - c[f]) * k; if (Math.abs(t[f] - c[f]) > 0.002) done = false; }
    live.zoom[i] = done ? { ...t } : c;
    if (done) live.zt[i] = null;
  });
}
/* jouw keuze blijft staan: kies je zelf een shot (of het draaiboek doet dat), dan wisselt de auto-regie op die camera niet meer van shot,
   tot je de auto-regie opnieuw aanzet */
live.vcHold = {};
function vcHoldSet(v) {
  const i = +String(v).split(':')[0]; if (!S.inputs[i]) return;
  if (S.autodir.on && S.autodir.mode === 'act' && !live.vcHold[i]) toast(`${srcName(i)}: jouw shot blijft staan. De auto-regie wisselt hier niet meer zelf van shot (opnieuw aanzetten = weer automatisch)`);
  live.vcHold[i] = true;
}
function ptzGo(v, how) {
  const [i, k] = String(v).split(':').map(Number);
  if (!S.inputs[i]) return;
  const p = k < 0 ? Z0() : S.inputs[i].ptz?.[k];
  if (!p) { toast(`${k < 4 ? `Shot ${k + 1}` : 'Preset'} van ingang ${i + 1} is leeg`); return; }
  const c = vcOf(i), mv = how || c.move, tg = { z: Math.max(1, +p.z || 1), x: +p.x, y: +p.y };
  live.vcCur[i] = k;
  if (mv === 'cut') { live.zoom[i] = tg; live.zt[i] = null; }
  else live.zt[i] = { ...tg, from: { ...zoomOf(i) }, t0: performance.now(), dur: clamp(+c.dur || 2, 0.3, 8) * 1000 };
  sendTally(true);
}

/* ================= virtuele cameraman: één brede camera, meerdere shots (uitsnedes) ================= */
const eio = (k) => k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
live.vcCur = {}; live.vcf = {};
const lerp = (a, b, k) => a + (b - a) * k;
const VC_NAMES = ['LINKS', 'MIDDEN', 'RECHTS', 'SHOT 4'], VC_COL = ['#42a5f5', '#ffb21a', '#ab47bc', '#26a69a'];
function vcOf(i) { return Object.assign({ move: 'glide', dur: 2, drift: false, follow: false }, S.inputs[i]?.vc || {}); }
function vcSet(i, k, v) {
  const inp = S.inputs[i]; if (!inp) return;
  const c = vcOf(i);
  if (k === 'move') c.move = v === 'cut' ? 'cut' : 'glide';
  else if (k === 'dur') c.dur = clamp(+v || 2, 0.5, 6);
  else if (k === 'drift') c.drift = !!(v === true || v === '1' || v === 1);
  else if (k === 'follow') { c.follow = !!(v === true || v === '1' || v === 1); live.vcf[i] = null; }
  else return;
  inp.vc = c; save(); sendTally(true); if (!$('#vcEd').hidden && VCE.i === i) vceSide();
  logEv(`Virtuele camera ${srcName(i)}: ${k === 'move' ? (c.move === 'cut' ? 'direct wisselen' : 'vloeiend bewegen') : k === 'dur' ? `${c.dur} s` : k === 'drift' ? (c.drift ? 'zweven aan' : 'zweven uit') : c.follow ? 'volg de actie aan' : 'volg de actie uit'}`);
}
/* eigen naam per shot (bv. 'Bun 1'): blijft ook bewaard als het kader nog leeg is of opnieuw getekend wordt */
const vcName = (i, k) => (S.inputs[i]?.vcn?.[k] || S.inputs[i]?.ptz?.[k]?.n || VC_NAMES[k] || `Shot ${k + 1}`);
function vcRename(i, k, v) {
  const inp = S.inputs[i]; if (!inp || k < 0 || k > 3) return;
  v = String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, 16) || VC_NAMES[k];
  inp.vcn = [0, 1, 2, 3].map((q) => (q === k ? v : inp.vcn?.[q] || inp.ptz?.[q]?.n || VC_NAMES[q]));
  if (inp.ptz?.[k]) inp.ptz[k].n = v;
  save(); sendTally(true); logEv(`Virtuele camera ${srcName(i)}: shot ${k + 1} heet nu ${v}`);
}
const vcShots = (i) => (S.inputs[i]?.ptz || []).map((p, k) => p ? { k, ...p, n: vcName(i, k) } : null).filter(Boolean);
/* hoe scherp blijft een uitsnede: vergelijk de pixels van de bron met de uitgang */
function vcQual(i, z) {
  const el = srcReady(i), sw = el ? (el.videoWidth || el.naturalWidth || 0) / (S.inputs[i]?.type === 'vak' ? 2 : 1) : 0, out = RES[S.res] || 1920;
  if (!sw) return { t: `${(+z).toFixed(1).replace('.', ',')}×`, c: '#777' };
  /* echte pixels in het uitsnede-kader: 4K-bron op 2× = nog steeds Full HD */
  const cw = sw / z, zt = `${(+z).toFixed(1).replace('.', ',')}×`;
  return cw >= out * 0.95 ? { t: `${zt} · scherp`, c: '#43a047' } : cw >= 1800 ? { t: `${zt} · Full HD`, c: '#43a047' } : cw >= 1150 ? { t: `${zt} · nog goed`, c: '#f9a825' } : { t: `${zt} · te vaag${sw < 3000 ? ' (bron is geen 4K)' : ''}`, c: '#e53935' };
}
/* beweging in het beeld meten (32×18), ook per gebied: voor 'volg de actie' en voor de auto-regie */
const VCM = { c: document.createElement('canvas'), prev: {}, grid: {}, last: {} };
VCM.c.width = 32; VCM.c.height = 18; VCM.x = VCM.c.getContext('2d', { willReadFrequently: true });
function vcMotion(i, now) {
  if (now - (VCM.last[i] || 0) < 100) return VCM.grid[i] || null;
  VCM.last[i] = now;
  const el = srcReady(i); if (!el) return null;
  try {
    VCM.x.drawImage(el, 0, 0, 32, 18);
    const d = VCM.x.getImageData(0, 0, 32, 18).data, p = VCM.prev[i], cur = new Float32Array(576), g = new Float32Array(576);
    for (let k = 0, j = 0; k < d.length; k += 4, j++) { cur[j] = d[k] * 0.3 + d[k + 1] * 0.59 + d[k + 2] * 0.11; if (p) { const df = Math.abs(cur[j] - p[j]); g[j] = df > 10 ? df : 0; } }
    VCM.prev[i] = cur; if (S.inputs[i]?.mirror) for (let r = 0; r < 18; r++) g.subarray(r * 32, r * 32 + 32).reverse();
    VCM.grid[i] = window.__rbVcGrid?.[i] || (p ? g : null); return VCM.grid[i];
  } catch (e) { return null; }
}
/* som van de beweging binnen een uitsnede */
function vcMotionIn(g, s) { if (!g) return 0; const w = 1 / s.z, x0 = clamp(s.x - w / 2, 0, 1 - w), y0 = clamp(s.y - w / 2, 0, 1 - w); let sum = 0, n = 0;
  for (let r = Math.floor(y0 * 18); r < Math.ceil((y0 + w) * 18); r++) for (let c = Math.floor(x0 * 32); c < Math.ceil((x0 + w) * 32); c++) { sum += g[r * 32 + c] || 0; n++; } return n ? sum / n : 0; }
/* volg de actie: het kader loopt rustig achter de beweging aan */
function vcFollowTick(now) {
  S.inputs.forEach((inp, i) => {
    if (!inp?.vc?.follow || live.zt[i]) return;
    const z = zoomOf(i); if (z.z <= 1.05) return;
    const g = vcMotion(i, now); if (!g) return;
    let sx = 0, sy = 0, sw = 0; for (let j = 0; j < 576; j++) if (g[j]) { sx += (j % 32 + 0.5) * g[j]; sy += (Math.floor(j / 32) + 0.5) * g[j]; sw += g[j]; }
    if (sw < 60) return;
    const f = live.vcf[i] = live.vcf[i] || { x: z.x, y: z.y }, tx = sx / sw / 32, ty = sy / sw / 18;
    f.x += (tx - f.x) * 0.05; f.y += (ty - f.y) * 0.03;
    const w = 1 / z.z, nx = clamp(f.x, w / 2, 1 - w / 2), ny = clamp(f.y - w * 0.08, w / 2, 1 - w / 2);
    /* dode zone: kleine bewegingen niet volgen, anders wiebelt het */
    if (Math.abs(nx - z.x) > w * 0.06 || Math.abs(ny - z.y) > w * 0.06) live.zoom[i] = { z: z.z, x: z.x + (nx - z.x) * 0.12, y: z.y + (ny - z.y) * 0.08 };
  });
}
/* kleine beeldjes van elke uitsnede voor de iPad-knoppen */
const VCT = mk(192, 108), VCTX = VCT.getContext('2d'); let vcThLast = 0;
function vcThumbs(now) {
  if (!(live.thumbWant && Date.now() - live.thumbWant < 12000) || now - vcThLast < 1500 || (!live.sig && !live.bc)) return;
  vcThLast = now; const out = {};
  S.inputs.forEach((inp, i) => {
    const sh = vcShots(i); if (sh.length < 1) return; const el = srcReady(i); if (!el) return;
    const sw = el.videoWidth || el.naturalWidth, shh = el.videoHeight || el.naturalHeight; out[i] = {};
    for (const s of [{ k: -1, z: 1, x: 0.5, y: 0.5 }, ...sh]) { const bw = sw / s.z, bh = shh / s.z, zx = inp.mirror ? 1 - s.x : s.x;
      try { VCTX.save(); if (inp.mirror) { VCTX.translate(192, 0); VCTX.scale(-1, 1); } VCTX.drawImage(el, clamp(zx * sw - bw / 2, 0, sw - bw), clamp(s.y * shh - bh / 2, 0, shh - bh), bw, bh, 0, 0, 192, 108); VCTX.restore(); out[i][s.k] = VCT.toDataURL('image/jpeg', 0.5); } catch (e) { /* */ } }
  });
  if (!Object.keys(out).length) return;
  const msg = { type: 'vcth', th: out }; live.sig?.send(msg); try { live.bc?.postMessage(msg); } catch (e) { /* */ } lnBroadcast(JSON.stringify(msg));
}
function vcTally() {
  return S.inputs.map((inp, i) => { const sh = vcShots(i); if (!sh.length) return null; const c = vcOf(i); return { i, nm: inp.name, sh: sh.map((s) => ({ k: s.k, n: s.n })), cur: live.vcCur[i] ?? null, move: c.move, dur: c.dur, drift: c.drift, follow: c.follow, pgm: S.pgm === i, pvw: S.pvw === i }; }).filter(Boolean);
}

/* ---------- uitsnedes instellen: kader slepen in het beeld van de brede camera ---------- */
const VCE = { i: -1, sel: 0, drag: null, raf: 0 };
function vcOpen(i) {
  VCE.i = i; VCE.sel = Math.max(0, [0, 1, 2, 3].find((k) => !S.inputs[i].ptz?.[k]) ?? 0); VCE.drag = null;
  $('#vcEdT').textContent = `VIRTUELE CAMERAMAN · ${srcName(i)}`; $('#vcEd').hidden = false; vceSide();
  cancelAnimationFrame(VCE.raf); const loop = () => { if ($('#vcEd').hidden) return; vceDraw(); VCE.raf = requestAnimationFrame(loop); }; loop();
}
function vceRect() { const cv = $('#vcEdC'), r = cv.getBoundingClientRect(); return { cv, r }; }
function vceDraw() {
  const i = VCE.i, inp = S.inputs[i], cv = $('#vcEdC'), x = cv.getContext('2d'), W = cv.width, H = cv.height, el = srcReady(i);
  x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
  if (el) { const sw = el.videoWidth || el.naturalWidth, sh = el.videoHeight || el.naturalHeight, nh = Math.round(960 * sh / sw); if (nh > 100 && cv.height !== nh) { cv.height = nh; return; } x.save(); if (inp.mirror) { x.translate(W, 0); x.scale(-1, 1); } x.drawImage(el, 0, 0, sw, sh, 0, 0, W, H); x.restore(); }
  else { x.fillStyle = '#888'; x.font = '600 18px system-ui'; x.textAlign = 'center'; x.fillText(live.src[i]?.status || 'Nog geen beeld van deze ingang', W / 2, H / 2); }
  const box = (s, col, lbl, dash, th) => { const w = W / s.z, h = H / s.z, bx = clamp(s.x * W - w / 2, 0, W - w), by = clamp(s.y * H - h / 2, 0, H - h); x.strokeStyle = col; x.lineWidth = th || 3; x.setLineDash(dash ? [10, 6] : []); x.strokeRect(bx, by, w, h); x.setLineDash([]);
    if (lbl) { x.font = '800 13px system-ui'; const tw = x.measureText(lbl).width + 14; x.fillStyle = col; x.fillRect(bx, by, tw, 22); x.fillStyle = '#111'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(lbl, bx + 7, by + 11); } };
  (inp.ptz || []).forEach((p, k) => { if (p && !(VCE.drag && VCE.sel === k)) box(p, VC_COL[k], vcName(VCE.i, k), k !== VCE.sel, k === VCE.sel ? 4 : 2); });
  if (VCE.drag?.s) box(VCE.drag.s, VC_COL[VCE.sel], vcName(i, VCE.sel), false, 4);
  /* waar de camera nu kijkt */
  const z = zoomOf(i); if (z.z > 1.01) box(z, '#e53935', 'NU', false, 2);
}
function vceSide() {
  const i = VCE.i, inp = S.inputs[i], c = vcOf(i);
  $('#vcEdS').innerHTML = [0, 1, 2, 3].map((k) => { const p = inp.ptz?.[k], q = p ? vcQual(i, p.z) : null;
    return `<div class="vcs ${VCE.sel === k ? 'on' : ''}" data-vcsel="${k}"><i style="background:${VC_COL[k]}"></i><input data-vcn="${k}" maxlength="16" value="${esc(vcName(i, k))}" title="Tik om de naam te veranderen, bv. Bun 1" aria-label="Naam shot ${k + 1}">${p ? `<em style="background:${q.c}">${q.t}</em><button class="sbtn" data-vcgo="${k}">▶</button><button class="sbtn" data-vcdel="${k}" title="Wissen">✕</button>` : '<span class="note">sleep een kader</span>'}</div>`; }).join('') +
    `<div class="vcs" data-vcgo="-1"><i style="background:#bdbdbd"></i><b>TOTAAL</b><span class="note">het hele beeld</span><button class="sbtn" data-vcgo="-1">▶</button></div>
    <div class="row"><label>Beweging</label><button class="sbtn ${c.move === 'cut' ? 'on' : ''}" data-vcset="move:cut">Direct</button><button class="sbtn ${c.move !== 'cut' ? 'on' : ''}" data-vcset="move:glide">Vloeiend</button></div>
    ${c.move !== 'cut' ? `<div class="row"><label>Duur</label>${[1, 2, 3, 4].map((d) => `<button class="sbtn ${+c.dur === d ? 'on' : ''}" data-vcset="dur:${d}">${d} s</button>`).join('')}</div>` : ''}
    <div class="row"><button class="sbtn ${c.drift ? 'on' : ''}" data-vcset="drift:${c.drift ? 0 : 1}">🎥 Zweven</button><button class="sbtn ${c.follow ? 'on' : ''}" data-vcset="follow:${c.follow ? 0 : 1}">🏃 Volg de actie</button></div>
    <p class="note"><b>Naam veranderen:</b> tik op de naam (bv. LINKS) en typ wat je wilt, bv. <b>Bun 1</b>. Kies links een shot en sleep in het beeld een kader. Groen = scherp, oranje = nog goed, rood = te vaag (zet de iPhone op 4K, de camera dichterbij of zoom minder ver in). <b>Zweven</b>: het beeld beweegt zacht mee. <b>Volg de actie</b>: het kader loopt vanzelf mee met wie beweegt.</p>`;
}
(() => {
  const ed = $('#vcEd'); if (!ed) return;
  const pos = (e) => { const { cv, r } = vceRect(); return [clamp((e.clientX - r.left) / r.width, 0, 1), clamp((e.clientY - r.top) / r.height, 0, 1)]; };
  $('#vcEdC').addEventListener('pointerdown', (e) => { const [px, py] = pos(e); VCE.drag = { x0: px, y0: py, s: null }; e.target.setPointerCapture?.(e.pointerId); });
  $('#vcEdC').addEventListener('pointermove', (e) => { const d = VCE.drag; if (!d) return; const [px, py] = pos(e);
    /* altijd in de verhouding van het beeld: breedte bepaalt de zoom */
    const w = clamp(Math.max(Math.abs(px - d.x0), Math.abs(py - d.y0)), 0.08, 1), x0 = px < d.x0 ? d.x0 - w : d.x0, y0 = py < d.y0 ? d.y0 - w : d.y0;
    d.s = { z: 1 / w, x: clamp(x0 + w / 2, w / 2, 1 - w / 2), y: clamp(y0 + w / 2, w / 2, 1 - w / 2) }; });
  const up = () => { const d = VCE.drag; VCE.drag = null; if (!d?.s || d.s.z < 1.05) return; const inp = S.inputs[VCE.i], k = VCE.sel;
    inp.ptz[k] = { z: +d.s.z.toFixed(3), x: +d.s.x.toFixed(4), y: +d.s.y.toFixed(4), n: vcName(VCE.i, k) }; save(); logEv(`Virtuele camera ${srcName(VCE.i)}: shot ${inp.ptz[k].n} ingesteld`);
    const nx = [0, 1, 2, 3].find((q) => !inp.ptz[q]); if (nx != null) VCE.sel = nx; vceSide(); sendTally(true); };
  $('#vcEdC').addEventListener('pointerup', up); $('#vcEdC').addEventListener('pointercancel', () => { VCE.drag = null; });
  ed.addEventListener('click', (e) => { const b = e.target.closest('[data-vcgo],[data-vcdel],[data-vcset],[data-vcsel],[data-vcclose]'); if (!b || e.target.matches('input')) return; const d = b.dataset, i = VCE.i, inp = S.inputs[i];
    if (d.vcclose !== undefined) { ed.hidden = true; renderInputs(); return; }
    if (d.vcgo !== undefined) { vcHoldSet(`${i}:${d.vcgo}`); ptzGo(`${i}:${d.vcgo}`); return; }
    if (d.vcdel !== undefined) { inp.ptz[+d.vcdel] = null; VCE.sel = +d.vcdel; save(); vceSide(); sendTally(true); return; }
    if (d.vcset) { const [k, v] = d.vcset.split(':'); vcSet(i, k, v); vceSide(); return; }
    if (d.vcsel !== undefined) { VCE.sel = +d.vcsel; vceSide(); } });
  ed.addEventListener('change', (e) => { const k = e.target.dataset.vcn; if (k === undefined) return; vcRename(VCE.i, +k, e.target.value); e.target.value = vcName(VCE.i, +k); });
  ed.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.dataset?.vcn !== undefined) e.target.blur(); });
  ed.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); ed.hidden = true; renderInputs(); } });
})();

/* ================= replay (herhaling met slow-motion) ================= */
const RW = 960, RH = 540; // replay-geheugen (lichter voor de Mac, scherp genoeg voor herhalingen)
const rpC = mk(RW, RH), rpX = rpC.getContext('2d');
const rpOut = mk(RW, RH), rpOX = rpOut.getContext('2d');
rpOX.fillStyle = '#000'; rpOX.fillRect(0, 0, RW, RH);
// kies het snelste beeldformaat op dit apparaat (Safari: JPEG, Chrome: WebP)
let rpFmt = 'image/jpeg';
(async () => {
  const t = mk(RW, RH), tx = t.getContext('2d'); tx.fillStyle = '#345'; tx.fillRect(0, 0, RW, RH);
  const time = (type) => new Promise((res) => { const t0 = performance.now(); t.toBlob((b) => res(b && b.type === type ? performance.now() - t0 : 1e9), type, 0.72); });
  const j = await time('image/jpeg'), w = await time('image/webp');
  rpFmt = w < j * 0.7 ? 'image/webp' : 'image/jpeg';
})();
function rpCapture(now) {
  const r = live.rp, src = S.replay.src;
  /* het replay-geheugen kost veel (elk beeld van de chip halen en inpakken): alleen als het aan staat */
  if (!S.replay.on) { if (r.frames.length) r.frames = []; return; }
  if (now - r.last < (S.lite ? 66 : 40) || r.busy > 1) return;
  if (src === 'pgm' ? (S.pgm === 'rpl' || (S.prog > 0 && S.pvw === 'rpl')) : typeof src !== 'number') return;
  r.last = now;
  if (src === 'pgm') drawPgmTo(rpX, RW, RH); else drawSrc(rpX, src, RW, RH, curT);
  r.busy++;
  rpC.toBlob((b) => {
    r.busy--;
    if (!b) return;
    r.frames.push({ t: now, b });
    while (r.frames.length && r.frames[0].t < now - 30000) r.frames.shift();
  }, rpFmt, 0.8);
}
const rpSeconds = () => { const f = live.rp.frames; return f.length > 1 ? (f[f.length - 1].t - f[0].t) / 1000 : 0; };
function replayStart(onAir) {
  const r = live.rp, end = performance.now();
  if (!S.replay.on) { S.replay.on = true; save(); if (paneOn('dir')) renderDir(); toast('Replay-geheugen staat nu aan: over een paar seconden kun je herhalen'); return false; }
  const frames = r.frames.filter((f) => f.t >= end - S.replay.len * 1000);
  if (frames.length < 5) { toast('Nog te weinig beeld in het replay-geheugen'); return false; }
  if (r.play) r.play.cache.forEach((bm) => bm && bm.close());
  const ret = S.pgm === 'rpl' ? r.play?.ret : S.pgm;
  r.play = { frames, t0: frames[0].t, i: 0, pos: 0, cache: new Map(), done: false, hold: 0, ret, shown: -1 };
  logEv(`Replay ${S.replay.len} s · ${Math.round(S.replay.speed * 100)}%`);
  if (onAir && S.pgm !== 'rpl' && S.prog === 0 && !S.stingRun) { S.pvw = 'rpl'; renderBuses(); auto(); }
  return true;
}
function replayStep(dt) {
  const p = live.rp.play;
  if (!p) return;
  if (!p.done) {
    p.pos += dt * 1000 * S.replay.speed;
    const target = p.t0 + p.pos;
    while (p.i < p.frames.length - 1 && p.frames[p.i + 1].t <= target) p.i++;
    if (p.i >= p.frames.length - 1) { p.done = true; p.hold = 0; }
  } else p.hold += dt;
  for (let k = p.i; k < Math.min(p.frames.length, p.i + 8); k++) {
    if (p.cache.has(k)) continue;
    p.cache.set(k, null);
    createImageBitmap(p.frames[k].b).then((bm) => { if (live.rp.play === p) p.cache.set(k, bm); else bm.close(); }).catch(() => {});
  }
  for (const [k, bm] of p.cache) if (k < p.i - 2) { if (bm) bm.close(); p.cache.delete(k); }
  for (let k = p.i; k >= Math.max(0, p.i - 8); k--) {
    const bm = p.cache.get(k);
    if (bm) { if (p.shown !== k) { rpOX.drawImage(bm, 0, 0, RW, RH); p.shown = k; } break; }
  }
  if (p.done && p.hold > 0.6 && S.replay.auto && S.pgm === 'rpl' && !S.auto && S.prog === 0 && p.ret != null && p.ret !== 'rpl') {
    S.pvw = p.ret; p.ret = null; renderBuses(); auto();
  }
}
function drawReplay(x, w, h) {
  x.drawImage(rpOut, 0, 0, w, h);
  const s = sc(w), txt = `HERHALING${S.replay.speed < 1 ? `  ${Math.round(S.replay.speed * 100)}%` : ''}`;
  x.font = `700 ${22 * s}px ${FONT}`;
  const tw = x.measureText(txt).width + 24 * s;
  x.fillStyle = 'rgba(224,32,27,.92)'; x.fillRect(40 * s, 36 * s, tw, 36 * s);
  x.fillStyle = '#fff'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(txt, 52 * s, 54 * s);
}

/* ================= auto-regie: schakelen op wie er praat ================= */
const AD = { last: 0, cand: null, candT: 0, lastSwitch: 0, quiet: 0, lv: {} };
const rbuf = new Float32Array(512);
function rmsDb(an) {
  an.getFloatTimeDomainData(rbuf);
  let sum = 0; for (let k = 0; k < rbuf.length; k++) sum += rbuf[k] * rbuf[k];
  return 10 * Math.log10(sum / rbuf.length + 1e-12);
}
/* ---- act-stand: bij dans en muziek kiest hij zelf het beste shot op beweging, met afwisseling (zoals een echte regisseur) ---- */
const ADM = { c: document.createElement('canvas'), prev: {}, m: {}, last: 0, shotT: 0, dur: 0, n: 0, lowT: 0 };
ADM.c.width = 32; ADM.c.height = 18; ADM.x = ADM.c.getContext('2d', { willReadFrequently: true });
function adMotion(now, cams) {
  if (now - ADM.last < 200) return; ADM.last = now;
  for (const i of cams) {
    let v = 0;
    if (window.__rbMotion) v = window.__rbMotion[i] ?? 0;
    else { const el = srcReady(i); if (el) { try { ADM.x.drawImage(el, 0, 0, 32, 18); const d = ADM.x.getImageData(0, 0, 32, 18).data, p = ADM.prev[i], cur = new Uint8Array(576); let s = 0; for (let k = 0, j = 0; k < d.length; k += 4, j++) { cur[j] = (d[k] * 3 + d[k + 1] * 6 + d[k + 2]) / 10; if (p) s += Math.abs(cur[j] - p[j]); } ADM.prev[i] = cur; v = p ? s / 576 : 0; } catch (e) { v = 0; } } }
    ADM.m[i] = (ADM.m[i] ?? v) * 0.7 + v * 0.3;
  }
}
/* staat er een virtuele camera (met shots) op programma, dan regisseert de act-stand binnen die camera: shot naar shot, vloeiend */
const ADV = { t: 0, dur: 0, n: 0, low: 0 };
function vcDirector(now, a, i) {
  if (live.vcHold[i]) { ADV.t = now; return; }
  if (S.prog > 0 || S.auto || S.stingRun || live.zt[i]?.t0) { ADV.t = now; return; }
  const sh = vcShots(i), g = vcMotion(i, now), cur = live.vcCur[i] ?? -1, mv = (k) => k < 0 ? 0.5 : vcMotionIn(g, sh.find((s) => s.k === k));
  if (!ADV.dur) { ADV.t = now; ADV.dur = (a.hold + Math.random() * a.hold * 0.8) * 1000; }
  const held = now - ADV.t, others = sh.filter((s) => s.k !== cur).map((s) => [s.k, mv(s.k) + Math.random() * 1.2]).sort((p, q) => q[1] - p[1]);
  if (cur >= 0 && mv(cur) < 1 && others.length && others[0][1] > 3) ADV.low += 0.1; else ADV.low = 0;
  const minHold = Math.max(2500, a.hold * 500), maxHold = cur < 0 ? Math.min(ADV.dur, 6000) : ADV.dur;
  if (!(held >= maxHold || (held >= minHold && ADV.low > 1.5))) return;
  const want = cur >= 0 && ADV.n % 3 === 2 ? -1 : others.length ? others[0][0] : -1;
  ADV.n++; ADV.t = now; ADV.dur = (a.hold + Math.random() * a.hold * 0.8) * 1000; ADV.low = 0;
  if (want !== cur) ptzGo(`${i}:${want}`, a.style === 'cut' ? 'cut' : 'glide');
}
function actDirector(now, a) {
  if (typeof S.pgm === 'number' && vcShots(S.pgm).length >= 2) { vcDirector(now, a, S.pgm); return; }
  const wide = a.wide === '' ? null : +a.wide, cams = a.cams.filter((i) => hasSignal(i)), pool = [...new Set([...cams, ...(wide == null || !hasSignal(wide) ? [] : [wide])])];
  if (pool.length < 2 || !pool.includes(S.pgm) || S.prog > 0 || S.auto || S.stingRun) { ADM.shotT = now; return; }
  adMotion(now, pool);
  if (!ADM.dur) { ADM.shotT = now; ADM.dur = (a.hold + Math.random() * a.hold * 0.8) * 1000; }
  const held = now - ADM.shotT, mv = (i) => ADM.m[i] ?? 0, cur = S.pgm, onWide = cur === wide;
  /* het huidige shot is 'dood' (niets beweegt) terwijl het elders wel beweegt: eerder wisselen */
  const best = pool.filter((i) => i !== cur).sort((p, q) => mv(q) - mv(p))[0];
  if (mv(cur) < 1.2 && best != null && mv(best) > 3) ADM.lowT += 0.1; else ADM.lowT = 0;
  const minHold = Math.max(2000, a.hold * 500), maxHold = onWide ? Math.min(ADM.dur, 6000) : ADM.dur * (mv(cur) > 6 ? 1.3 : 1);
  if (!(held >= maxHold || (held >= minHold && ADM.lowT > 1.5))) return;
  /* volgende shot: om de paar keer het totaalshot, anders de camera met de meeste beweging (nooit twee keer hetzelfde) */
  let want;
  const tot = pool.reduce((s, i) => s + mv(i), 0);
  if (wide != null && pool.includes(wide) && !onWide && (ADM.n % 3 === 2 || tot < 2)) want = wide;
  else { const c = cams.filter((i) => i !== cur && i !== wide).map((i) => [i, mv(i) + Math.random() * 1.5]).sort((p, q) => q[1] - p[1]); want = c.length ? c[0][0] : wide; }
  if (want == null || want === cur) { ADM.shotT = now; return; }
  ADM.n++; ADM.shotT = now; ADM.dur = (a.hold + Math.random() * a.hold * 0.8) * 1000; ADM.lowT = 0;
  S.pvw = want; renderBuses();
  if (a.style === 'cut') cut(); else auto();
}
function autoDirector(now) {
  const a = S.autodir;
  if (!a.on || regieWeg() || now - AD.last < 100) return;
  if (a.mode === 'act') { AD.last = now; actDirector(now, a); return; }
  AD.last = now;
  const wide = a.wide === '' ? null : +a.wide;
  const pool = [...a.cams, ...(wide == null ? [] : [wide])];
  if (!a.cams.length || !pool.includes(S.pgm) || S.prog > 0 || S.auto || S.stingRun) { AD.cand = null; return; }
  const lv = a.cams.map((i) => {
    const n = live.nodes[i], test = window.__rbLevels;
    const db = test ? (test[i] ?? -90) : n?.pre ? rmsDb(n.pre) : -90;
    AD.lv[i] = (AD.lv[i] ?? db) * 0.6 + db * 0.4;
    return [i, AD.lv[i]];
  }).sort((p, q) => q[1] - p[1]);
  const active = lv.filter(([, d]) => d > a.sens);
  let want = null;
  if (!active.length) { AD.quiet += 0.1; if (AD.quiet > 5 && wide != null) want = wide; }
  else {
    AD.quiet = 0;
    want = active.length > 1 && active[0][1] - active[1][1] < 4 && wide != null ? wide : active[0][0];
  }
  if (want == null || want === S.pgm) { AD.cand = null; return; }
  if (AD.cand !== want) { AD.cand = want; AD.candT = now; return; }
  if (now - AD.candT < 700 || now - AD.lastSwitch < a.hold * 1000) return;
  AD.lastSwitch = now; AD.cand = null;
  S.pvw = want; renderBuses();
  if (a.style === 'cut') cut(); else auto();
}

/* ================= logboek ================= */
function logEv(text, kind = '') {
  live.log.push({ t: Date.now(), text, kind });
  if (live.log.length > 1000) live.log.shift();
  if (paneOn('dir')) renderDirLog();
}
function logPgm() { if (S.pgm !== live.lastLogged) { live.lastLogged = S.pgm; logEv(srcName(S.pgm), 'pgm'); } }
const hms = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600); return `${h ? h + ':' : ''}${pad2(Math.floor(s / 60) % 60)}:${pad2(s % 60)}`; };
function chapters() {
  const start = live.lastRecStart || live.log[0]?.t || Date.now();
  const ev = live.log.filter((e) => e.kind === 'pgm' && e.t >= start - 1000);
  const before = [...live.log].reverse().find((e) => e.kind === 'pgm' && e.t < start - 1000);
  const out = [{ t: start, text: before?.text || ev[0]?.text || 'Begin' }];
  for (const e of ev) {
    if (e.t - start < 10000) { out[0].text = e.text; continue; }
    const last = out[out.length - 1];
    if (e.t - last.t < 10000) { if (out.length > 1) { last.text = e.text; } continue; }
    if (last.text !== e.text) out.push(e);
  }
  return out.map((e) => `${hms(e.t - start)} ${e.text.replace(/^\d+ /, '')}`).join('\n');
}

/* ================= berichten aan cameramensen ================= */
function say(slot, text) {
  text = String(text || '').trim().slice(0, 80);
  if (!text || !live.sig) { if (!live.sig) toast('Geen verbinding'); return; }
  live.sig.send({ type: 'say', slot, text });
  toast(`Naar ${slot === 'all' ? "alle camera's" : S.inputs[slot]?.name || 'camera'}: ${text}`);
}
const SAY_QUICK = ['Inzoomen', 'Uitzoomen', 'Stil houden', 'Zo live', 'Je bent live', 'Klaar, vrij'];

/* ================= drawing sources (2D) ================= */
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
  /* beweging: zo zie je meteen of het beeld nog loopt (staat het stil, dan hapert er iets) */
  const now = Date.now(), d = new Date(now), u = h / 1080, sy = h * 0.75, sh = h * 0.08;
  { const q = (now % 3000) / 3000, k = q < 0.5 ? q * 2 : 2 - q * 2, bw2 = Math.max(8, 70 * u); x.fillStyle = '#fff'; x.fillRect(k * (w - bw2), sy, bw2, sh); }
  { const cx = w * 0.6, cy = h * 0.915, r = h * 0.055, a = (now / 1000) * Math.PI * 2;
    x.strokeStyle = '#444'; x.lineWidth = Math.max(2, 6 * u); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke();
    x.strokeStyle = '#ffd23f'; x.beginPath(); x.arc(cx, cy, r, a, a + 1.6); x.stroke();
    x.fillStyle = d.getMilliseconds() < 500 ? '#ff3b30' : '#5a1210'; x.beginPath(); x.arc(cx, cy, r * 0.32, 0, 7); x.fill(); }
  { const tc = `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}:${pad2(Math.floor(d.getMilliseconds() / 40))}`;
    x.fillStyle = '#fff'; x.font = `600 ${Math.round(h * 0.075)}px "IBM Plex Mono", ui-monospace, Menlo, monospace`; x.textAlign = 'left'; x.textBaseline = 'middle';
    x.fillText(tc, w * 0.66, h * 0.9); x.fillStyle = '#9a9a9a'; x.font = `600 ${Math.round(h * 0.03)}px "IBM Plex Sans Condensed", sans-serif`; x.fillText('TESTBEELD · LIVE', w * 0.66, h * 0.96); }
  if (live.test) testOverlay(x, w, h);
}
/* testkaart: randen (valt er iets weg op de tv?), veilige zones, cirkel (scheef/uitgerekt?) en fijne lijnen (scherp?) */
function testOverlay(x, w, h) {
  const u = h / 1080; x.save();
  x.strokeStyle = '#fff'; x.lineWidth = Math.max(2, 3 * u); x.strokeRect(x.lineWidth / 2, x.lineWidth / 2, w - x.lineWidth, h - x.lineWidth);
  x.setLineDash([12 * u, 10 * u]); x.lineWidth = 2 * u;
  for (const f of [0.05, 0.1]) { x.strokeStyle = f === 0.05 ? '#fff' : '#ffd23f'; x.strokeRect(w * f, h * f, w * (1 - 2 * f), h * (1 - 2 * f)); }
  x.setLineDash([]);
  x.fillStyle = '#fff'; const a = 46 * u;
  for (const [cx, cy, dx, dy] of [[0, 0, 1, 1], [w, 0, -1, 1], [0, h, 1, -1], [w, h, -1, -1]]) { x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + dx * a, cy); x.lineTo(cx, cy + dy * a); x.closePath(); x.fill(); }
  x.strokeStyle = '#fff'; x.lineWidth = 4 * u; x.beginPath(); x.arc(w / 2, h / 2, h * 0.36, 0, 7); x.stroke();
  x.beginPath(); x.moveTo(w / 2 - 40 * u, h / 2); x.lineTo(w / 2 + 40 * u, h / 2); x.moveTo(w / 2, h / 2 - 40 * u); x.lineTo(w / 2, h / 2 + 40 * u); x.stroke();
  /* fijne lijnen: 1, 2 en 4 pixels breed */
  const gx = w / 2 - 330 * u, gy = h / 2 + 70 * u;
  [1, 2, 4].forEach((lw, k) => { for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#000' : '#fff'; x.fillRect(Math.round(gx + k * 230 * u + i * lw), gy, lw, 70 * u); } x.fillStyle = '#fff'; x.font = `600 ${18 * u}px "IBM Plex Sans Condensed",sans-serif`; x.textAlign = 'left'; x.textBaseline = 'top'; x.fillText(`${lw} px`, gx + k * 230 * u, gy + 76 * u); });
  const pw = 760 * u, ph = 120 * u; x.fillStyle = 'rgba(0,0,0,.82)'; x.fillRect(w / 2 - pw / 2, h / 2 - ph - 20 * u, pw, ph);
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `700 ${44 * u}px "IBM Plex Sans Condensed",sans-serif`; x.fillText('REGIEBANK · TESTBEELD', w / 2, h / 2 - ph * 0.68 - 20 * u);
  x.font = `500 ${26 * u}px "IBM Plex Mono",monospace`; x.fillText(`${w}×${h} · toon 1 kHz −18 dB`, w / 2, h / 2 - ph * 0.26 - 20 * u);
  x.restore();
}
/* testbeeld + toon aan/uit: zet het testbeeld op programma met een 1 kHz-piep, en daarna weer terug zoals het was */
function testCard(on) {
  if (!!live.test === !!on) return;
  if (on) {
    live.test = { prev: S.pgm };
    setPgm('bars');
    try {
      const ac = ensureAudio(), o = ac.createOscillator(), g = ac.createGain();
      o.frequency.value = 1000; g.gain.value = dbToGain(-18); o.connect(g); g.connect(live.nodes.master.gain); o.start();
      Object.assign(live.test, { o, g });
    } catch (e) { /* geen geluid */ }
    logEv('Testbeeld + toon aan'); toast('Testbeeld + toon (1 kHz) staan op programma. Nog een keer = terug');
  } else {
    const t = live.test; live.test = null;
    try { t.o?.stop(); t.g?.disconnect(); } catch (e) { /* */ }
    if (S.pgm === 'bars' && t.prev !== 'bars') setPgm(t.prev);
    logEv('Testbeeld uit'); toast('Testbeeld uit');
  }
  $('#testBtn')?.classList.toggle('on', !!live.test); sendTally(true);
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
  const b = S.ss.border * sc(w);
  SS_LAYOUTS[S.ss.layout].forEach(([rx, ry, rw, rh], k) => {
    const X = rx * w, Y = ry * h, BW = rw * w, BH = rh * h;
    if (b > 0) { x.fillStyle = S.ss.bcolor; x.fillRect(X - b, Y - b, BW + 2 * b, BH + 2 * b); }
    x.save(); x.beginPath(); x.rect(X, Y, BW, BH); x.clip(); x.translate(X, Y);
    drawSrc(x, S.ss.boxes[k], BW, BH, t, forMv); x.restore();
  });
}
function srcReady(i) {
  const vi = S.inputs[i]; if (vi?.type === 'vak') return isVak(vi) ? srcReady(vi.from) : null;
  const el = live.src[i]?.el;
  return el && (el.tagName === 'IMG' ? el.complete && el.naturalWidth : el.readyState >= 2 && el.videoWidth) ? el : null;
}
const srcFit = (inp) => (inp.type === 'image' && inp.fit === 'cover' ? 'contain' : inp.fit);
/** Teken bron src (0..7, 'ss', 'black', 'bars') vol in rechthoek */
function drawSrc(x, src, w, h, t, forMv) {
  if (src === 'black') { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); return; }
  if (src === 'bars') { drawBars(x, w, h); return; }
  if (src === 'ss') { drawSS(x, w, h, t, forMv); return; }
  if (src === 'rpl') { drawReplay(x, w, h); return; }
  const inp = S.inputs[src], s = live.src[src];
  if (!inp) return;
  if (inp.type === 'color') { x.fillStyle = inp.color; x.fillRect(0, 0, w, h); return; }
  if (inp.type === 'bars') { drawBars(x, w, h); return; }
  if (inp.type === 'demo') { drawClock(x, w, h); return; }
  if (inp.type === 'zaal') { let ok = false; if (window.ZaalAnim) { x.save(); try { ZaalAnim.draw(x, w, h, Date.now(), S.zaal); ok = true; } catch (e) { console.warn(e); } x.restore(); } if (!ok) { x.fillStyle = '#fbf0dc'; x.fillRect(0, 0, w, h); } return; }
  x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
  if (isMed(inp)) {
    const el = srcReady(src);
    if (el) {
      const sw = el.videoWidth || el.naturalWidth, sh = el.videoHeight || el.naturalHeight;
      const [cx, cy, cw, ch] = cropOf(src, sw, sh, inp.mirror);
      const [dx, dy, dw, dh] = fitRect(cw, ch, w, h, srcFit(inp));
      if (inp.mirror) { x.save(); x.translate(w, 0); x.scale(-1, 1); x.drawImage(el, cx, cy, cw, ch, w - dx - dw, dy, dw, dh); x.restore(); }
      else x.drawImage(el, cx, cy, cw, ch, dx, dy, dw, dh);
    } else if (forMv) noSignal(x, w, h, inp.type === 'vak' ? (isVak(inp) ? `Wacht op ingang ${(inp.from | 0) + 1}…` : 'Kies de multiviewer-ingang') : s?.status || (inp.type === 'camera' ? 'Camera starten…' : inp.type === 'remote' ? 'Wacht op iPhone…' : 'Kies een bestand'));
  } else if (forMv) noSignal(x, w, h, 'Geen signaal');
}
function noSignal(x, w, h, msg) {
  x.fillStyle = '#6b6b6b'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `500 ${Math.max(10, Math.round(h * 0.09))}px ${FONT}`;
  x.fillText(msg, w / 2, h / 2, w * 0.9);
}
const involves = (src, i) => src === i || (src === 'ss' && ssBoxes().includes(i));

/* ================= transitions (2D) ================= */
function drawAt(x, src, w, h, t, ox, oy = 0) { x.save(); x.translate(ox, oy); drawSrc(x, src, w, h, t); x.restore(); }
/* DVE: per beeld een verschuiving, schaal, draaiing en doorzichtigheid (zelfde voor 2D en GPU) */
const DIRS = { l: [-1, 0], r: [1, 0], u: [0, -1], d: [0, 1] };
const easeIO = (p) => (p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) * (1 - p));
function dvePlan(style, p, w, h) {
  const tr = S.trans, [dx, dy] = DIRS[tr.dir] || DIRS.l, e = easeIO(p), A = { ox: 0, oy: 0, s: 1, r: 0, a: 1 }, B = { ...A };
  let back = 'A', dark = 0;
  if (style === 'push') { Object.assign(A, { ox: dx * w * e, oy: dy * h * e }); Object.assign(B, { ox: dx * w * (e - 1), oy: dy * h * (e - 1) }); }
  else switch (tr.dve) {
    case 'zoom': { const q = 1 - (1 - p) ** 3; Object.assign(B, { s: 0.05 + 0.95 * q, a: Math.min(1, p * 3) }); dark = 0.4 * e; break; }
    case 'spin': Object.assign(B, { s: 0.02 + 0.98 * e, r: (1 - e) * Math.PI * 1.5, a: Math.min(1, p * 4) }); dark = 0.45 * e; break;
    case 'swoosh': back = 'B'; Object.assign(A, { ox: dx * w * 1.15 * p * p, oy: dy * h * 1.15 * p * p, s: 1 - 0.3 * p, r: (dx || dy) * 0.12 * p }); dark = 0.45 * (1 - e); break;
    case 'squeeze': back = 'B'; Object.assign(A, { s: Math.max(0.001, 1 - e), a: Math.min(1, (1 - p) * 3) }); dark = 0.45 * (1 - e); break;
    default: Object.assign(B, { ox: -dx * w * (1 - e), oy: -dy * h * (1 - e) }); dark = 0.35 * e; /* slide: nieuw beeld schuift over het oude */
  }
  return { A, B, back, dark };
}
function drawXf(x, src, w, h, t, f) {
  if (f.a <= 0 || f.s <= 0) return;
  x.save(); x.globalAlpha = f.a; x.translate(w / 2 + f.ox, h / 2 + f.oy); if (f.r) x.rotate(f.r); if (f.s !== 1) x.scale(f.s, f.s); x.translate(-w / 2, -h / 2);
  drawSrc(x, src, w, h, t); x.restore();
}
function wipePath(x, w, h, p, pad) {
  const tr = S.trans, m = (a, b) => a + (b - a) * p; x.beginPath();
  if (tr.wipe === 'h') x.rect(0, 0, m(-pad, w + pad), h);
  else if (tr.wipe === 'v') x.rect(0, 0, w, m(-pad, h + pad));
  else if (tr.wipe === 'circle') x.arc(w / 2, h / 2, Math.max(0, m(-pad, Math.hypot(w, h) / 2 + pad)), 0, Math.PI * 2);
  else if (tr.wipe === 'barn') { const hw = Math.max(0, m(-pad, w / 2 + pad)); x.rect(w / 2 - hw, 0, hw * 2, h); }
  else if (tr.wipe === 'box') { const hw = Math.max(0, m(-pad, w / 2 + pad)), hh = hw * h / w; x.rect(w / 2 - hw, h / 2 - hh, hw * 2, hh * 2); }
  else { const r = Math.max(0, m(-pad, (w + h) / 2 + pad)); x.moveTo(w / 2, h / 2 - r); x.lineTo(w / 2 + r, h / 2); x.lineTo(w / 2, h / 2 + r); x.lineTo(w / 2 - r, h / 2); x.closePath(); }
}
function drawTransition(x, a, b, p, w, h, t) {
  const tr = S.trans, style = tr.style === 'sting' ? 'mix' : tr.style;
  if (style === 'mix') { drawSrc(x, a, w, h, t); x.globalAlpha = p; drawSrc(x, b, w, h, t); x.globalAlpha = 1; }
  else if (style === 'dip') {
    drawSrc(x, p < 0.5 ? a : b, w, h, t);
    x.globalAlpha = p < 0.5 ? p * 2 : (1 - p) * 2; x.fillStyle = tr.dip; x.fillRect(0, 0, w, h); x.globalAlpha = 1;
  } else if (style === 'push' || style === 'dve') {
    const P = dvePlan(style, p, w, h), bg = P.back === 'A' ? [a, P.A] : [b, P.B], fg = P.back === 'A' ? [b, P.B] : [a, P.A];
    x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
    drawXf(x, bg[0], w, h, t, bg[1]);
    if (P.dark > 0) { x.globalAlpha = P.dark; x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.globalAlpha = 1; }
    drawXf(x, fg[0], w, h, t, fg[1]);
  } else {
    const k = w / 1920, soft = (tr.soft || 0) * k, bw = (tr.bw || 0) * k, pad = soft + bw + 1;
    drawSrc(x, a, w, h, t);
    x.save(); wipePath(x, w, h, p, pad);
    x.clip(); drawSrc(x, b, w, h, t); x.restore();
    if (bw > 0) { x.save(); wipePath(x, w, h, p, pad); x.lineWidth = bw; x.strokeStyle = tr.bc || '#fff'; x.stroke(); x.restore(); }
  }
}

/* ================= keyers & graphics ================= */
function keyRect(w, h) {
  const k = S.key, kw = w * k.size, kh = h * k.size;
  const cx = w / 2 + k.x * (w - kw) / 2, cy = h / 2 + k.y * (h - kh) / 2;
  return [cx - kw / 2, cy - kh / 2, kw, kh];
}
function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function keyParams() {
  const k = S.key, [kr, kg, kb] = hexRgb(k.kcolor);
  return {
    cb: -0.169 * kr - 0.331 * kg + 0.5 * kb, cr: 0.5 * kr - 0.419 * kg - 0.081 * kb,
    sim: k.sim, smooth: k.smooth, spill: k.spill, dom: kg >= kr && kg >= kb ? 1 : kb > kg && kb >= kr ? 2 : 0,
  };
}
function chroma(t) {
  const k = S.key, w = keyC.width, h = keyC.height, kp = keyParams();
  drawSrc(keyX, k.src, w, h, t);
  const img = keyX.getImageData(0, 0, w, h), d = img.data;
  const kl = Math.hypot(kp.cb, kp.cr) || 1, sim = kp.sim * 255, sm = Math.max(1, kp.smooth * 255);
  for (let p = 0; p < d.length; p += 4) {
    const r = d[p], g = d[p + 1], b = d[p + 2];
    const cb = -0.169 * r - 0.331 * g + 0.5 * b, cr = 0.5 * r - 0.419 * g - 0.081 * b;
    const a = clamp((Math.hypot(cb - kp.cb, cr - kp.cr) - sim) / sm, 0, 1);
    d[p + 3] = a * 255;
    if (a > 0 && kp.spill > 0 && (cb * kp.cb + cr * kp.cr) / kl > 0) {
      if (kp.dom === 1) { const lim = (r + b) / 2; if (g > lim) d[p + 1] = g - (g - lim) * kp.spill; }
      else if (kp.dom === 2) { const lim = (r + g) / 2; if (b > lim) d[p + 2] = b - (b - lim) * kp.spill; }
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
    if (k.border > 0) { const b = k.border * sc(w); x.fillStyle = k.bcolor; x.fillRect(rx - b, ry - b, rw + b * 2, rh + b * 2); }
    x.beginPath(); x.rect(rx, ry, rw, rh); x.clip();
    x.translate(rx, ry); drawSrc(x, k.src, rw, rh, t);
  }
  x.restore();
}
function drawTitle(x, w, h, a) {
  const d = S.dsk1;
  if (a <= 0) return;
  const p2 = d.cur2 >= 0 && d.cur2 !== d.cur ? d.people?.[d.cur2] : null;
  /* twee presentatoren: eerste links, tweede rechts (ieder met eigen balk) */
  if (p2 && (p2.name || p2.sub)) { titleBox(x, w, h, a, d.name, d.sub, 'left'); titleBox(x, w, h, a, p2.name, p2.sub, 'right'); return; }
  titleBox(x, w, h, a, d.name, d.sub, d.pos);
}
/* ---- huisstijl Baek: alle balkjes komen met dezelfde beweging (logo-rondje ploft, balk veegt open, tekst schuift in) ---- */
const GC = { r: '#c0402a', dk: '#7a2418', cr: '#fbf3e6', gold: '#f2b632', ink: '#2b2b2b' };
const gHuis = () => (S.dsk1.gs || 'baek') === 'baek';
const gSeg = (a, p, q) => clamp((a - p) / (q - p), 0, 1);
const gE = (k) => 1 - Math.pow(1 - k, 3);
const gBack = (k) => { const c = 1.9; return k <= 0 ? 0 : k >= 1 ? 1 : 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
function gBadge(x, k, cx, cy, r) {
  if (k <= 0) return; const sp = gBack(k);
  x.save(); x.translate(cx, cy); x.rotate((1 - gE(k)) * -2.4); x.scale(sp, sp);
  x.fillStyle = GC.cr; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill();
  x.strokeStyle = GC.gold; x.lineWidth = r * 0.12; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke();
  try { window.ZaalAnim?.logoMark?.(x, 0, 0, r * 1.7); } catch (e) { /* */ }
  x.restore();
}
function titleBaek(x, w, h, a, name, sub, pos) {
  const s = sc(w);
  x.font = `700 ${48 * s}px ${FONT}`; const nw = x.measureText(name).width;
  x.font = `600 ${27 * s}px ${FONT}`; const sw = x.measureText(sub.toUpperCase()).width + sub.length * 3 * s;
  const r = 62 * s, nh = 78 * s, shh = sub ? 44 * s : 0, bw = Math.min(Math.max(nw, sw) + 70 * s, w * 0.46), tw = r * 2 + bw - r * 0.6;
  const bx = pos === 'center' ? (w - tw) / 2 : pos === 'right' ? w - tw - 80 * s : 80 * s;
  const by = h - nh - shh - (S.ticker.a > 0 ? 110 : 64) * s, cx = bx + r, cy = by + (nh + shh) / 2, px = bx + r * 1.4;
  const kB = gSeg(a, 0, 0.45), kP = gE(gSeg(a, 0.2, 0.7)), kS = gE(gSeg(a, 0.4, 0.85)), kT = gE(gSeg(a, 0.5, 1));
  x.save();
  if (kP > 0) { const g = x.createLinearGradient(px, by, px, by + nh); g.addColorStop(0, '#d24a30'); g.addColorStop(1, GC.dk);
    x.save(); x.beginPath(); x.rect(px, by - 4 * s, bw * kP, nh + shh + 8 * s); x.clip();
    x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 18 * s; x.fillStyle = g; x.fillRect(px, by, bw, nh); x.shadowColor = 'transparent';
    x.fillStyle = GC.gold; x.fillRect(px, by + nh - 4 * s, bw, 4 * s);
    if (sub && kS > 0) { x.fillStyle = GC.cr; x.fillRect(px, by + nh, bw * kS, shh); }
    x.globalAlpha = kT; x.textAlign = 'left'; x.textBaseline = 'middle'; const ox = (1 - kT) * -30 * s;
    x.fillStyle = '#fff'; x.font = `700 ${48 * s}px ${FONT}`; x.fillText(name, px + r * 0.75 + ox, by + nh / 2 + 2 * s, bw - r - 20 * s);
    if (sub) { x.fillStyle = GC.dk; x.font = `600 ${27 * s}px ${FONT}`; x.letterSpacing = `${3 * s}px`; x.fillText(sub.toUpperCase(), px + r * 0.75 + ox, by + nh + shh / 2 + 1 * s, bw - r - 20 * s); x.letterSpacing = '0px'; }
    x.restore(); }
  gBadge(x, kB, cx, cy, r);
  x.restore();
}
function tickerBaek(x, w, h, a, t) {
  const d = S.ticker, s = sc(w), bh = 56 * s, by = h - bh, k = gE(gSeg(a, 0, 0.6)), kT = gSeg(a, 0.4, 1), r = 40 * s;
  x.save(); x.beginPath(); x.rect(0, by - r, w * k, bh + r); x.clip();
  const g = x.createLinearGradient(0, by, 0, h); g.addColorStop(0, '#a83420'); g.addColorStop(1, GC.dk); x.fillStyle = g; x.fillRect(0, by, w, bh);
  x.fillStyle = GC.gold; x.fillRect(0, by, w, 4 * s);
  x.save(); x.beginPath(); x.rect(r * 2.4, by, w, bh); x.clip(); x.globalAlpha = kT;
  x.font = `600 ${27 * s}px ${FONT}`; x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.textAlign = 'left';
  const txt = d.text + '   •   ', tw = x.measureText(txt).width || 1;
  for (let X = -((t * d.speed * s) % tw); X < w; X += tw) x.fillText(txt, X + r * 2.6, by + bh / 2 + 2 * s);
  x.restore(); x.restore();
  gBadge(x, gSeg(a, 0, 0.45), r * 1.3, by + bh / 2 - 6 * s, r);
}
function countBaek(x, w, h, a) {
  const s = sc(w), bw = 400 * s, bh = 170 * s, bx = (w - bw) / 2, by = h - bh - 80 * s, k = gBack(gSeg(a, 0.1, 0.7)), kT = gSeg(a, 0.5, 1);
  x.save(); x.translate(w / 2, by + bh / 2); x.scale(k, k); x.translate(-w / 2, -(by + bh / 2));
  if (k > 0) { x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 20 * s; x.fillStyle = GC.cr; x.fillRect(bx, by, bw, bh); x.shadowColor = 'transparent';
    x.fillStyle = GC.r; x.fillRect(bx, by, bw, 50 * s); x.fillStyle = GC.gold; x.fillRect(bx, by + 50 * s, bw, 4 * s);
    x.globalAlpha = kT; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#fff'; x.font = `700 ${26 * s}px ${FONT}`; x.letterSpacing = `${3 * s}px`; x.fillText(String(S.count.label || '').toUpperCase(), w / 2 + 20 * s, by + 27 * s, bw - 110 * s); x.letterSpacing = '0px';
    x.fillStyle = GC.dk; x.font = `600 ${78 * s}px "IBM Plex Mono", ui-monospace, monospace`; x.fillText(mmss(countRemain()), w / 2, by + 114 * s); }
  x.restore();
  gBadge(x, gSeg(a, 0, 0.45), bx + 6 * s, by + 6 * s, 44 * s);
}
function brbBaek(x, w, h, a) {
  const s = sc(w), d = S.brb, k = gE(gSeg(a, 0, 0.7)), kT = gE(gSeg(a, 0.45, 1)), cx = w / 2, cy = h / 2, t = Date.now() / 1000, D = Math.hypot(w, h) / 2;
  x.save(); x.beginPath(); x.arc(cx, cy, D * k, 0, 7); x.clip();
  const g = x.createRadialGradient(cx, cy * 0.8, 0, cx, cy, D); g.addColorStop(0, '#d9532f'); g.addColorStop(0.6, GC.r); g.addColorStop(1, GC.dk); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.save(); x.translate(cx, cy * 0.7); x.rotate(t * 0.08); x.fillStyle = 'rgba(242,182,50,.12)';
  for (let i = 0; i < 18; i++) { x.rotate(Math.PI / 9); x.beginPath(); x.moveTo(0, 0); x.lineTo(D * 2, -D * 0.12); x.lineTo(D * 2, D * 0.12); x.closePath(); x.fill(); } x.restore();
  x.restore();
  gBadge(x, gSeg(a, 0.25, 0.75), cx, h * 0.33, 130 * s);
  x.save(); x.globalAlpha = kT; x.textAlign = 'center'; x.textBaseline = 'middle'; const oy = (1 - kT) * 30 * s;
  x.fillStyle = GC.cr; x.font = `${88 * s}px "Ultra", Georgia, serif`; x.fillText(d.title, cx, h * 0.6 + oy, w * 0.9);
  x.fillStyle = GC.gold; x.fillRect(cx - 120 * s, h * 0.6 + 62 * s + oy, 240 * s, 5 * s);
  x.fillStyle = '#fff'; x.font = `600 ${32 * s}px ${FONT}`; x.fillText(d.sub, cx, h * 0.6 + 110 * s + oy, w * 0.9);
  x.restore();
}
function titleBox(x, w, h, a, name, sub, pos) {
  const d = S.dsk1;
  name = name || ''; sub = sub || '';
  if (!name && !sub) return;
  if (gHuis()) { titleBaek(x, w, h, a, name, sub, pos); return; }
  const s = sc(w);
  x.save(); x.globalAlpha = a;
  x.font = `700 ${46 * s}px ${FONT}`; const nw = x.measureText(name).width;
  x.font = `500 ${26 * s}px ${FONT}`; const sw = x.measureText(sub).width;
  const bw = Math.min(Math.max(nw, sw) + 56 * s, w * 0.44), bh = (sub ? 104 : 72) * s;
  const bx = (pos === 'center' ? (w - bw) / 2 : pos === 'right' ? w - bw - 80 * s : 80 * s) + (1 - a) * (pos === 'right' ? 40 : -40) * s;
  const by = h - bh - (S.ticker.a > 0 ? 110 : 70) * s;
  x.fillStyle = 'rgba(14,14,14,.88)'; x.fillRect(bx, by, bw, bh);
  x.fillStyle = d.accent; x.fillRect(bx, by, 8 * s, bh);
  x.fillStyle = '#fff'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
  x.font = `700 ${46 * s}px ${FONT}`; x.fillText(name, bx + 30 * s, by + 54 * s, bw - 44 * s);
  if (sub) { x.fillStyle = '#cfcfcf'; x.font = `500 ${26 * s}px ${FONT}`; x.fillText(sub, bx + 30 * s, by + 88 * s, bw - 44 * s); }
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
  if (gHuis()) { tickerBaek(x, w, h, a, t); return; }
  const s = sc(w), bh = 52 * s, by = h - bh;
  x.save(); x.globalAlpha = a;
  x.fillStyle = 'rgba(10,10,10,.92)'; x.fillRect(0, by, w, bh);
  x.fillStyle = d.bg; x.fillRect(0, by, 6 * s, bh);
  x.beginPath(); x.rect(0, by, w, bh); x.clip();
  x.font = `500 ${26 * s}px ${FONT}`; x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.textAlign = 'left';
  const txt = d.text + '        ', tw = x.measureText(txt).width || 1;
  for (let X = -((t * d.speed * s) % tw); X < w; X += tw) x.fillText(txt, X + 20 * s, by + bh / 2);
  x.restore();
}
/* ---------- presentatie (PowerPoint/Keynote/Google Slides als PDF, of losse afbeeldingen) ---------- */
live.slides = []; live.slideCache = new Map();
function presImg(k) {
  const sl = live.slides[k]; if (!sl) return null;
  const c = live.slideCache.get(k); if (c && c !== 'busy') return c;
  if (!c) {
    live.slideCache.set(k, 'busy');
    createImageBitmap(sl.blob).then((bm) => {
      live.slideCache.set(k, bm);
      for (const key of [...live.slideCache.keys()]) if (Math.abs(key - S.pres.idx) > 2) { const v = live.slideCache.get(key); if (v && v.close) v.close(); live.slideCache.delete(key); }
    }).catch(() => live.slideCache.delete(k));
  }
  return null;
}
let presLast = null;
function drawPres(x, w, h, a) {
  if (a <= 0) return;
  let img, iw, ih;
  if (typeof S.pres.src === 'number') {
    /* PowerPoint live: het gedeelde PowerPoint-venster, exact en met animaties */
    const el = live.src[S.pres.src]?.el; if (!el || !el.videoWidth) return;
    img = el; iw = el.videoWidth; ih = el.videoHeight;
  } else {
    if (!live.slides.length) return;
    const k = S.pres.idx; presImg(k + 1); presImg(k - 1);
    img = presImg(k) || presLast; if (!img) return;
    presLast = img; iw = img.width; ih = img.height;
  }
  const s = sc(w), m = S.pres.mode;
  let bw, bh, bx, by;
  const fit = (mw, mh) => { const r = Math.min(mw / iw, mh / ih); return [iw * r, ih * r]; };
  if (m === 'side') { [bw, bh] = fit(w * 0.66, h * 0.86); bx = w - bw - 40 * s; by = (h - bh) / 2; }
  else if (m === 'pip') { [bw, bh] = fit(w * 0.32, h * 0.32); bx = w - bw - 40 * s; by = h - bh - 40 * s; }
  else { [bw, bh] = fit(w, h); bx = (w - bw) / 2; by = (h - bh) / 2; }
  x.save(); x.globalAlpha = a;
  if (m === 'full') { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); }
  else { x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 24 * s; x.fillStyle = '#000'; x.fillRect(bx, by, bw, bh); x.shadowBlur = 0; }
  x.imageSmoothingQuality = 'high';
  x.drawImage(img, bx, by, bw, bh);
  x.restore();
}
function presGo(v) {
  const n = live.slides.length; if (!n) { toast('Laad eerst een presentatie (Graphics › Presentatie)'); return; }
  const k = v === 'next' ? S.pres.idx + 1 : v === 'prev' ? S.pres.idx - 1 : v === 'first' ? 0 : +v;
  S.pres.idx = clamp(isFinite(k) ? k : 0, 0, n - 1);
  presImg(S.pres.idx);
  if (paneOn('keys')) renderKeysPane();
  sendTally(true); save();
}
let pdfjsP = null;
function loadPdfJs() {
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  return pdfjsP || (pdfjsP = new Promise((res, rej) => {
    const sc = document.createElement('script');
    sc.src = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js';
    sc.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js'; res(window.pdfjsLib); };
    sc.onerror = () => { pdfjsP = null; rej(new Error('pdf.js niet geladen (eerst één keer met internet openen)')); };
    document.head.appendChild(sc);
  }));
}
const loadScript = (src) => new Promise((res, rej) => { if (document.querySelector(`script[src="${src}"]`)?.dataset.ok) return res(); const sc = document.createElement('script'); sc.src = src; sc.onload = () => { sc.dataset.ok = '1'; res(); }; sc.onerror = () => { sc.remove(); rej(new Error('kon de PowerPoint-lezer niet laden (eerst één keer met internet openen)')); }; document.head.appendChild(sc); });
const PPTX_JS = 'https://cdn.jsdelivr.net/npm/pptx-preview@1.0.7/dist/pptx-preview.umd.js', H2I_JS = 'https://cdn.jsdelivr.net/npm/html-to-image@1.11.11/dist/html-to-image.js';
/* PowerPoint (.pptx) direct in de browser: dia's opbouwen en daarna als beeld vastleggen */
async function pptxSlides(file, tw, onProg) {
  await loadScript(PPTX_JS); await loadScript(H2I_JS);
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:-100000px;top:0;pointer-events:none';
  document.body.appendChild(box);
  try {
    const v = window.pptxPreview.init(box, { width: tw, height: Math.round(tw * 9 / 16), mode: 'list' });
    await v.preview(await file.arrayBuffer());
    await new Promise((r) => setTimeout(r, 300));
    if (document.fonts?.ready) await document.fonts.ready;
    const wrap = box.querySelector('.pptx-preview-wrapper'); if (wrap) { wrap.style.height = 'auto'; wrap.style.overflow = 'visible'; }
    const els = [...box.querySelectorAll('.pptx-preview-slide-wrapper')], out = [];
    for (const [k, el] of els.entries()) {
      onProg(k + 1, els.length);
      const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight), opt = { width: w, height: h, pixelRatio: 1, backgroundColor: '#ffffff', style: { margin: '0' } };
      let c = await window.htmlToImage.toCanvas(el, opt);
      if (RBSignal.webkit) c = await window.htmlToImage.toCanvas(el, opt); // Safari tekent plaatjes pas bij de tweede keer
      out.push({ blob: await toJpeg(c) }); c.width = c.height = 0;
    }
    try { v.destroy(); } catch (e) { /* */ }
    return out;
  } finally { box.remove(); }
}
const toJpeg = (c) => new Promise((r) => c.toBlob(r, 'image/jpeg', 0.92));
async function loadPresFiles(files) {
  files = [...files]; if (!files.length) return;
  if (files.some((f) => /\.(ppt|key|odp)$/i.test(f.name))) {
    live.presMsg = 'ppt'; renderKeysPane();
    if (files.every((f) => /\.(ppt|key|odp)$/i.test(f.name))) return;
  }
  live.presMsg = '';
  const slides = [], tw = Math.min(Math.max(W, 1920), 3840);
  let name = files[0].name.replace(/\.[^.]+$/, '');
  try {
    for (const f of files.sort((a, b) => a.name.localeCompare(b.name, 'nl', { numeric: true }))) {
      if (/\.pptx$/i.test(f.name)) {
        live.presMsg = 'PowerPoint openen…'; renderKeysPane();
        slides.push(...await pptxSlides(f, tw, (k, n) => { live.presMsg = `Dia ${k} van ${n} klaarzetten…`; renderKeysPane(); }));
      } else if (/pdf$/i.test(f.type) || /\.pdf$/i.test(f.name)) {
        const lib = await loadPdfJs();
        const doc = await lib.getDocument({ data: await f.arrayBuffer() }).promise;
        for (let p = 1; p <= doc.numPages; p++) {
          live.presMsg = `Dia ${p} van ${doc.numPages} omzetten…`; renderKeysPane();
          const page = await doc.getPage(p), v1 = page.getViewport({ scale: 1 });
          const vp = page.getViewport({ scale: tw / v1.width });
          const c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
          const cx = c.getContext('2d', { alpha: false }); cx.fillStyle = '#fff'; cx.fillRect(0, 0, c.width, c.height);
          await page.render({ canvasContext: cx, viewport: vp }).promise;
          slides.push({ blob: await toJpeg(c) });
          c.width = c.height = 0;
        }
      } else if (/^image\//.test(f.type)) slides.push({ blob: f });
    }
  } catch (e) { live.presMsg = 'Kon de presentatie niet laden: ' + (e.message || e); renderKeysPane(); return; }
  if (!slides.length) { live.presMsg = 'Geen dia\'s gevonden. Kies een PDF of afbeeldingen.'; renderKeysPane(); return; }
  live.slideCache.forEach((v) => v && v.close && v.close()); live.slideCache.clear(); presLast = null;
  live.slides.forEach((sl) => sl.url && URL.revokeObjectURL(sl.url));
  live.slides = slides; S.pres.idx = 0; S.pres.name = name; live.presMsg = '';
  presImg(0);
  try {
    for (const r of await DB.all('media')) if (r.kind === 'pres') await DB.del('media', r.id);
    for (const [k, sl] of slides.entries()) await DB.put('media', { id: `pres:${String(k).padStart(4, '0')}`, kind: 'pres', name, blob: sl.blob, added: 0 });
  } catch (e) { /* alleen in geheugen */ }
  toast(`Presentatie "${name}" geladen: ${slides.length} dia's`);
  renderKeysPane(); sendTally(true); save();
}
async function restorePres() {
  try {
    const rs = (await DB.all('media')).filter((r) => r.kind === 'pres').sort((a, b) => (a.id < b.id ? -1 : 1));
    if (rs.length) { live.slides = rs.map((r) => ({ blob: r.blob })); S.pres.idx = clamp(S.pres.idx, 0, rs.length - 1); presImg(S.pres.idx); }
  } catch (e) { /* */ }
}
function countRemain() { const c = S.count; return c.running ? Math.max(0, (c.end - Date.now()) / 1000) : c.remain; }
function drawCount(x, w, h, a) {
  if (a <= 0) return;
  if (gHuis()) { countBaek(x, w, h, a); return; }
  const s = sc(w), bw = 360 * s, bh = 150 * s, bx = (w - bw) / 2, by = h - bh - 80 * s;
  x.save(); x.globalAlpha = a;
  x.fillStyle = 'rgba(12,12,12,.9)'; x.fillRect(bx, by, bw, bh);
  x.fillStyle = '#bdbdbd'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `500 ${24 * s}px ${FONT}`;
  x.fillText(S.count.label, w / 2, by + 34 * s, bw - 30 * s);
  x.fillStyle = '#fff'; x.font = `500 ${72 * s}px "IBM Plex Mono", ui-monospace, monospace`;
  x.fillText(mmss(countRemain()), w / 2, by + 96 * s);
  x.restore();
}
function drawBrb(x, w, h, a) {
  if (a <= 0) return;
  if (gHuis()) { brbBaek(x, w, h, a); return; }
  const s = sc(w), d = S.brb;
  x.save(); x.globalAlpha = a;
  x.fillStyle = d.bg; x.fillRect(0, 0, w, h);
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `600 ${84 * s}px ${FONT}`; x.fillText(d.title, w / 2, h * 0.45, w * 0.9);
  x.fillStyle = '#9a9a9a'; x.font = `500 ${30 * s}px ${FONT}`; x.fillText(d.sub, w / 2, h * 0.45 + 80 * s, w * 0.9);
  x.restore();
}
/* Zaal-tv: animaties met het logo (anim.js), schermvullend */
function drawZaal(x, w, h, a) {
  if (a <= 0 || !window.ZaalAnim) return;
  x.save(); x.globalAlpha = a; try { ZaalAnim.draw(x, w, h, Date.now(), S.zaal); } catch (e) { console.warn(e); } x.restore();
}
/* ---- animaties verwijderen (met code) ---- */
const zHidden = () => String(S.zaal.zhide || '').split(',').filter((k) => k && k !== 'logo');
const zIsHidden = (k) => zHidden().includes(k);
const zName = (k) => (window.ZaalAnim?.SCENES.find(([q]) => q === k) || [, k])[1];
function zCode(title, sub, fn) {
  if (live.pin) { pinAsk(title, sub, fn); return; }
  toast('Stel eerst een code in'); pinSet(() => pinAsk(title, sub, fn), true);
}
function zDel(k) {
  if (k === 'logo') { toast('Het logo kan niet weg: dat is het noodbeeld'); return; }
  zCode(`${zName(k)} verwijderen?`, 'Tik de code van de regie. Je kunt hem later terugzetten bij ‘Verwijderde animaties’.', () => {
    const h = zHidden(); if (!h.includes(k)) h.push(k); S.zaal.zhide = h.join(',');
    if (live.zedit === k) live.zedit = null;
    if (S.zaal.scene === k) zaalGo('logo');
    logEv(`Zaal-tv: animatie ${zName(k)} verwijderd`); toast(`🗑 ${zName(k)} verwijderd`);
    save(); sendTally(true); renderKeysPane();
  });
}
function zUndel(k) {
  zCode(`${zName(k)} terugzetten?`, 'Tik de code van de regie.', () => {
    S.zaal.zhide = zHidden().filter((q) => q !== k).join(',');
    logEv(`Zaal-tv: animatie ${zName(k)} teruggezet`); toast(`↩ ${zName(k)} staat er weer`);
    save(); sendTally(true); renderKeysPane();
  });
}
/* hoe ver de lopende animatie is (starttijd, gegeven punten, AUWT, gevonden): na herladen of een vastloper gaat hij precies daar verder */
const LOOP_K = ['scene', 't0', 'ptap', 'mcT', 'vbH', 'vrT', 'pps'];
let loopWas = '';
function loopSave() {
  if (window.__rbNoSave || !S.zaal.t0) return; const o = {}; for (const k of LOOP_K) o[k] = S.zaal[k]; const j = JSON.stringify(o); if (j === loopWas && Date.now() % 10000 > 400) return;
  loopWas = j; try { localStorage.setItem('regiebank-zloop', JSON.stringify({ ...o, at: Date.now() })); } catch (e) { /* */ }
}
setInterval(loopSave, 300); window.addEventListener('pagehide', loopSave);
function zaalGo(scene) {
  if (live.soep) { live.ctlNee = 'test'; toast('De Soepeltest loopt nog. Stop die eerst'); return; }
  if (live.pauze) { pauzeWarn(); return; }
  if (typeof scene === 'string' && scene.startsWith('eigen:')) { const a = myGet(scene.slice(6)); if (!a) { toast('Deze eigen animatie bestaat niet meer'); return; } S.zaal.myA = myClean(a); S.zaal.myc = a.id; scene = 'eigen'; logEv(`Zaal-tv: eigen animatie "${a.n || ''}"`); }
  if (!window.ZaalAnim?.SCENES.some(([k]) => k === scene)) { live.ctlNee = 'weg'; return; }
  if (zIsHidden(scene)) { live.ctlNee = 'weg'; toast('Deze animatie is verwijderd. Zet hem eerst terug (met code).'); return; }
  const z = S.zaal; if (scene === 'sjmiete' && z.scene !== 'sjmiete') Object.assign(z, { sjA: 0, sjS: 0, sjTa: 0, sjTs: 0, sjW: 0 });
  z.prev = z.scene; z.prevT0 = z.t0; z.scene = scene; z.t0 = Date.now(); live.zedit = null;
  if (scene === 'prins') z.ptap = [];
  if (scene === 'vrijthof') z.vrT = 0;
  if (scene === 'merci') z.mcT = 0;
  if (scene === 'videobel') { z.vbFeest = vbFeestOf(DB_.idx); z.vbH = 0; }
  if (scene === 'paparazzi') z.pps = [];
  if (scene === 'elfelf') akkNew();
  if (paneOn('keys')) renderKeysPane();
}
/* ---- daarna automatisch een andere animatie ---- */
/* standaardduur: het moment dat de animatie 'klaar' is (seconden na de start) */
/* standaardduur; de ansichtkaart duurt langer als er foto's van de plaats zijn */
const zDefOf = (k, loc) => (k === 'kaart' && window.ZaalAnim?.kaartT ? ZaalAnim.kaartT({ ...S.zaal, loc: loc ?? S.zaal.loc }) : k === 'onthul' && window.ZaalAnim?.isPot && !ZaalAnim.isPot(S.zaal) ? 13 : ZNEXT_DEF[k]); /* de kluis van de Adjudant duurt langer dan de Pottentaot */
/* eigen animatie die bij een act hoort: Sittard = scorebord, Maastricht = Vrijthof */
/* videobel: het kantoor van de minister wordt per gesprek feestelijker (1e gesprek = 1, 2e = 2, 3e en later = 3), of zelf gekozen */
const vbFeestOf = (i) => (S.zaal.vbFm !== '' && S.zaal.vbFm != null ? clamp(+S.zaal.vbFm | 0, 0, 3) : Math.min(3, DRAAIBOEK.slice(0, i + 1).filter((x) => x.z === 'videobel').length));
const ACT_EXTRA = { 2: ['sjmiete', 'Scorebord Appelsienesjmiete'], 3: ['vrijthof', 'Waar is het Vrijthof?'] };
const ZNEXT_DEF = { merci: 20, volkslied: 21, gsm: 8, dans: 6, duif: 10, oppad: 16, sjmiete: 30, vrijthof: 40, mooswief: 10, geheim: 8, kaart: 8, welkom: 10, intro: 7, logo: 6, draailogo: 8, straat: 16, ident: 17, allewiel: 5, brief: 8, nieuws: 4.5, paparazzi: 7, live: 4.5, act: 7, opkomst: 6, timelapse: 4.5, loterij: 7, prins: 9, applaus: 5, tekst: 5, eigen: 6, elfelf: 4, brievenbus: 4.5, onthul: 9, meter: 15, videobel: 20, raket: 16, slot: 10 };
/* eigen duur (seconden) van een animatie, ook als er daarna niets vanzelf komt: 'scene:volgende:seconden' of 'scene::seconden' */
function zSecRaw(k) { const p = String(S.zaal.znext || '').split(';').find((q) => q.split(':')[0] === k); if (!p) return null; const v = p.split(':')[2]; return v === '' || v == null || !isFinite(+v) ? null : +v; }
function zNextOf(k) {
  const p = String(S.zaal.znext || '').split(';').find((q) => q.split(':')[0] === k);
  /* Maastricht: na Live vanoet komt eerst het eigen punt 'Waar is het Vrijthof?', en daarna pas de act-animatie */
  if (k === 'live' && (!p || p.split(':')[1] === 'act')) { const j = DRAAIBOEK.findIndex((x) => x.z === 'kaart' && x.loc === S.zaal.loc); if (j >= 0 && DRAAIBOEK[j + 1]?.z === 'vrijthof') return DB_.idx === j ? null : { next: 'vrijthof', sec: null }; }
  /* ansichtkaart gaat standaard vanzelf door naar Live vanoet en daarna naar de act-animatie (zelfde plaats, bv. Venlo › Boerebroelof), tenzij je iets anders kiest */
  if (!p) return k === 'kaart' ? { next: 'live', sec: null } : k === 'live' ? { next: 'act', sec: null } : k === 'volkslied' ? { next: 'nieuws', sec: null } : k === 'vrijthof' ? { next: 'act', sec: null } : k === 'act' && +S.zaal.loc === 3 ? { next: 'mooswief', sec: null } : (k === 'logo' || k === 'straat') && ghPunt() ? { next: 'geheim', sec: null } : null; /* Maastricht: tijdens het concert druk jij als het Mooswief in de zaal omhoog gaat */
  const [, next, sec] = p.split(':'); if (!next) return null;
  return { next, sec: sec === '' || sec == null ? null : +sec };
}
/* ansichtkaart → Live vanoet → act: standaard tik je zelf door (VOLGENDE/VERDER), met dezelfde vloeiende overgang. 'auto' = vanzelf na de ingestelde tijd. Tijdens de oefenavond loopt het vanzelf. */
/* volkslied: de vlag blijft wapperen tot het lied uit is, dan tik jij VERDER (hoe lang de Hofkapel speelt weet alleen jij) */
/* intermezzo voor act 5: eerst de lichtjes in de straat, en als ze stiekem foto's van de kluis maken druk jij FLITS! */
const ghPunt = () => { const a = DRAAIBOEK[DB_.idx], b = DRAAIBOEK[DB_.idx + 1]; return (a?.z === 'logo' || a?.z === 'straat') && b?.z === 'kaart' && +b.loc === 4; };
/* de 11 punten zelf klikken (alleen de Pottentaot van de Jeugprins heeft punten) */
const pMan = () => !!S.zaal.pman && (!window.ZaalAnim?.isPot || ZaalAnim.isPot(S.zaal));
const pWacht = () => S.zaal.scene === 'prins' && pMan() && (S.zaal.ptap || []).length < 11;
/* scorebord Sittard: eerste druk = WINNAAR (de borden botsen), daarna pas het volgende punt */
const sjWacht = () => S.zaal.scene === 'sjmiete' && !+S.zaal.sjW;
const zHandOf = (k) => !live.oefa && (((k === 'logo' || k === 'straat') && ghPunt()) || k === 'volkslied' || k === 'vrijthof' || (k === 'act' && zNextOf('act')?.next === 'mooswief') || ((k === 'kaart' || k === 'live') && S.zaal.zhand !== 'auto'));
/* Waar is het Vrijthof: jij bepaalt wanneer ze het vinden. Eerste druk = GEVONDEN!, daarna pas VERDER */
const vrZoekt = () => S.zaal.scene === 'vrijthof' && !!S.zaal.vrman && !+S.zaal.vrT;
function vrVind(auto) {
  if (!vrZoekt()) return false;
  if (live.pauze) { pauzeWarn(); return true; }
  S.zaal.vrT = Date.now(); logEv(`Zaal-tv: het Vrijthof is gevonden${auto ? '' : ' (zelf gedrukt)'}`);
  if (paneOn('keys')) renderKeysPane(); if (typeof anInfo === 'function') anInfo(true); save(); sendTally(true); return true;
}
/* Merci: eerst staat er JEUGPRINS en ADJUDANT; eerste druk = AUWT erbij, daarna pas het volgende punt */
const mcWacht = () => S.zaal.scene === 'merci' && !+S.zaal.mcT;
function mcAuwt(auto) {
  if (!mcWacht()) return false;
  if (live.pauze) { pauzeWarn(); return true; }
  S.zaal.mcT = Date.now(); logEv(`Zaal-tv: bordjes naar AUWT${auto ? '' : ' (zelf gedrukt)'}`);
  if (typeof anInfo === 'function') anInfo(true); save(); sendTally(true); return true;
}
/* videobel: eerste druk = OPHANGEN (zwaaien, haperen, verbinding verbroken), daarna pas het volgende punt. Pas als er verbinding is */
const vbWacht = () => S.zaal.scene === 'videobel' && S.zaal.vbOph !== 'uit' && !+S.zaal.vbH && zEl() > 3.4;
function vbOphangen(auto) {
  if (!vbWacht()) return false;
  if (live.pauze) { pauzeWarn(); return true; }
  S.zaal.vbH = Date.now(); logEv(`Zaal-tv: videobel opgehangen${auto ? '' : ' (zelf gedrukt)'}`);
  if (typeof anInfo === 'function') anInfo(true); save(); sendTally(true); return true;
}
function zVerder(ver) {
  if (S.zaal.scene === 'prins' && pMan()) { /* elke druk = een punt; dubbele tik telt niet en na punt 11 even wachten met doorgaan */
    const n = Date.now(), tp = Array.isArray(S.zaal.ptap) ? S.zaal.ptap : [], l = tp[tp.length - 1] || 0;
    if (tp.length >= 11) { if (n - l < 2500) return true; }
    else { if (live.pauze) { pauzeWarn(); return true; } if ((!ver && n - l < 250) || n - S.zaal.t0 < 700) return true; pTap(1); if (typeof anInfo === 'function') anInfo(true); return true; }
  }
  if (S.zaal.scene === 'sjmiete') { const n = Date.now(); if (sjWacht()) { if (live.pauze) { pauzeWarn(); return true; } if (n - S.zaal.t0 < 1500) return true; sjDo('win'); logEv('Zaal-tv: winnaar is heel Sittard'); if (typeof anInfo === 'function') anInfo(true); return true; } if (n - S.zaal.sjW < 2000) return true; }
  if (mcAuwt()) return true; if (S.zaal.scene === 'merci' && Date.now() - S.zaal.mcT < 1200) return true; /* dubbele tik */
  if (vbOphangen()) return true; if (S.zaal.scene === 'videobel' && Date.now() - S.zaal.vbH < 1200) return true;
  if (vrVind()) return true; if (S.zaal.scene === 'vrijthof' && S.zaal.vrman && Date.now() - S.zaal.vrT < 1200) return true; /* dubbele tik: niet meteen door */
  if (S.zaal.scene === 'geheim' && ['logo', 'straat'].includes(S.zaal.prev) && Date.now() - S.zaal.t0 < 1500) return true;
  if (S.zaal.scene === 'mooswief' && S.zaal.prev === 'act' && Date.now() - S.zaal.t0 < 1500) return true; /* ook niet bij OMHOOG! */
  const z = S.zaal, r = zNextOf(z.scene); if (!r || !zHandOf(z.scene) || zIsHidden(r.next) || !window.ZaalAnim?.SCENES.some(([q]) => q === r.next)) return false;
  if (live.pauze) { pauzeWarn(); return true; }
  const from = z.scene; live.znDone = z.t0; zaalGo(r.next);
  logEv(`Zaal-tv: zelf verder van ${(window.ZaalAnim.SCENES.find(([q]) => q === from) || [, from])[1]} naar ${(window.ZaalAnim.SCENES.find(([q]) => q === r.next) || [, r.next])[1]}`);
  save(); sendTally(true); return true;
}
/* hoe lang een animatie duurt (seconden), voor de knoppen op de iPad */
const zDurOf = (k) => { const s0 = zSecRaw(k); return k === 'elfelf' && s0 == null ? -1 : k === 'prins' && pMan() ? -2 : k === 'paparazzi' && S.zaal.ppman ? -2 : k === 'vrijthof' && S.zaal.vrman ? -2 : +(s0 != null ? s0 : k === 'eigen' ? clamp(+S.zaal.myA?.d || 6, 2, 60) : k === 'paparazzi' && window.ZaalAnim?.papaT ? Math.round(ZaalAnim.papaT(S.zaal).dur * 10) / 10 : zDefOf(k) ?? 0) || 0; };
function zDurTally() {
  const z = S.zaal, zd = {}; for (const k of Object.keys(ZNEXT_DEF)) zd[k] = zDurOf(k);
  const r = zNextOf(z.scene), bd = window.ZaalAnim?.bumpOf?.(z) ? window.ZaalAnim.BUMP_DELAY : 0;
  return { zd, zage: z.t0 ? Math.max(0, (Date.now() - z.t0 - bd) / 1000) : 0, zauto: r && !zIsHidden(r.next) ? r.next : '', zhand: S.zaal.zhand !== 'auto', zwait: r && zHandOf(z.scene) && !zIsHidden(r.next) ? r.next : '', ztgt: z.tgt || '14:11', vrman: z.vrman || '', vrT: +z.vrT || 0, vrz: vrZoekt(), mcT: +z.mcT || 0, mcz: mcWacht(), vbH: +z.vbH || 0, vbz: vbWacht(), pz: pWacht(), sjz: sjWacht(), sjWt: +S.zaal.sjW || 0, ...(z.scene === 'merci' || z.scene === 'geheim' || z.scene === 'vrijthof' || z.scene === 'mooswief' ? { vrx: Object.fromEntries(Object.keys(window.ZaalAnim?.TXL || {}).filter((t) => z.txo?.[t] != null).map((t) => [t, z.txo[t]])) } : {}) };
}
function zNextTick() {
  if (live.soep) return;
  if (live.oefa && !live.oefa.paused && pWacht() && !live.pauze && zEl() > 0.8 && Date.now() - ((S.zaal.ptap || []).at(-1) || 0) > 600) pTap(1);
  if (live.oefa && !live.oefa.paused && sjWacht() && !live.pauze && zEl() > 22) sjDo('win');
  if (live.oefa && mcWacht() && !live.pauze && zEl() > 17) mcAuwt(true);
  if (live.oefa && !live.oefa.paused && vbWacht() && !live.pauze && zEl() > 14) vbOphangen(true);
  if (live.oefa && vrZoekt() && !live.pauze && zEl() > (window.ZaalAnim?.VR_ZOEK || 37.4) - 0.6) vrVind(true); /* oefenavond loopt vanzelf */
  const z = S.zaal, r = zNextOf(z.scene); if (!r || !z.t0 || live.pauze || live.znDone === z.t0) return;
  if (!window.ZaalAnim?.SCENES.some(([q]) => q === r.next) || zIsHidden(r.next) || zHandOf(z.scene)) return;
  let sec = r.sec ?? zDefOf(z.scene) ?? 6, el;
  const now = Date.now();
  if (z.scene === 'elfelf') { if (+z.rekp) return; el = (now - window.ZaalAnim.tgtAt(z, now).T) / 1000; if (r.sec == null) sec = 4; }
  else if (z.scene === 'prins' && pMan()) { const tp = Array.isArray(z.ptap) ? z.ptap : []; if (tp.length < 11) return; el = (now - tp[10]) / 1000; if (r.sec == null) sec = 4; }
  else if (z.scene === 'vrijthof' && z.vrman) { if (!+z.vrT) return; el = (now - z.vrT) / 1000; if (r.sec == null) sec = 3; }
  else if (z.scene === 'paparazzi' && z.ppman) { const f = papaFinAt(); if (!f) return; el = (now - f) / 1000; if (r.sec == null) sec = 3.6; }
  else el = (now - z.t0 - (window.ZaalAnim.bumpOf?.(z) ? window.ZaalAnim.BUMP_DELAY : 0)) / 1000;
  if (el < sec) return;
  live.znDone = z.t0;
  const from = z.scene; zaalGo(r.next);
  logEv(`Zaal-tv: na ${(window.ZaalAnim.SCENES.find(([q]) => q === from) || [, from])[1]} vanzelf verder met ${(window.ZaalAnim.SCENES.find(([q]) => q === r.next) || [, r.next])[1]}`);
  save(); sendTally(true);
}
setInterval(zNextTick, 100);
/* paparazzi: zelf kiezen wie er komt. v = vakje (0..13), -1 = DE JEUGRAAD (slot), 'terug' = laatste ongedaan */
function papaFinAt() { const p = S.zaal.pps; const l = Array.isArray(p) && p.length ? p[p.length - 1] : null; return l && l[1] === -1 ? l[0] : 0; }
function papaWho() { const A = window.ZaalAnim?.papaAll ? ZaalAnim.papaAll(S.zaal) : []; return A.map((o) => [o.slot, String(papaArr()[o.slot]?.cap || '').trim() || `Jongen ${o.slot + 1}`]); }
function papaTally() { const z = S.zaal, p = Array.isArray(z.pps) ? z.pps : []; let v = ''; try { v = papaThumbV(); } catch (e) { /* */ } return { ppman: !!z.ppman, ppl: papaWho(), ppd: p.map((q) => q[1]), ppth: v }; }
/* volgorde van de Jeugraad: de jongen op plek a gaat naar plek b, de rest schuift op (foto, naam en wie er al geweest is gaan mee) */
function papaMove(a, b) {
  const P = papaArr(), s = (window.ZaalAnim?.papaAll ? ZaalAnim.papaAll(S.zaal) : []).map((o) => o.slot);
  if (!Number.isInteger(a) || !Number.isInteger(b) || a === b || a < 0 || b < 0 || a >= s.length || b >= s.length) return;
  const r = s.slice(); r.splice(b, 0, r.splice(a, 1)[0]);
  for (const A of [P, papaPics, papaTh]) { const w = r.map((k) => A[k]); w.forEach((q, i) => { A[s[i]] = q; }); }
  if (Array.isArray(S.zaal.pps)) S.zaal.pps = S.zaal.pps.map(([t, k]) => [t, k < 0 || !r.includes(k) ? k : s[r.indexOf(k)]]);
  papaLoad(); save(); if (paneOn('keys')) renderKeysPane(); sendTally(true);
}
function papaPick(v) {
  const z = S.zaal; if (!Array.isArray(z.pps)) z.pps = [];
  if (v === 'terug') { if (papaFinAt()) { toast('DE JEUGRAAD staat al in beeld: start de animatie opnieuw om over te doen'); return; } if (!z.pps.length) return; z.pps.pop(); }
  else {
    const k = +v; if (!Number.isInteger(k) || k < -1 || k >= PAPA_N) return;
    if (z.scene !== 'paparazzi' || !z.ppman) { z.ppman = '1'; zaalGo('paparazzi'); }
    if (papaFinAt()) { toast('DE JEUGRAAD staat al in beeld'); return; }
    if (k >= 0 && z.pps.some((q) => q[1] === k)) { toast('Die is al geweest'); return; }
    z.pps.push([Date.now(), k]); logEv(`Paparazzi: ${k < 0 ? 'DE JEUGRAAD' : (papaWho().find((q) => q[0] === k) || [, `vakje ${k + 1}`])[1]}`);
  }
  if (paneOn('keys')) renderKeysPane();
  save(); sendTally(true);
}
/* 11 punten in eigen tempo: elke tik = volgend punt (d = -1: laatste terug). Na het 11e punt gaat het vanzelf verder. */
function pTap(d) {
  const z = S.zaal;
  if (z.scene !== 'prins') { if (d < 0) return; z.pman = '1'; zaalGo('prins'); }
  if (!Array.isArray(z.ptap)) z.ptap = [];
  if (d < 0) { if (z.ptap.length && z.ptap.length < 11) z.ptap.pop(); else if (z.ptap.length >= 11) { toast('Punt 11 is al gegeven: ↻ Opnieuw om over te doen'); return; } }
  else if (!z.pman) { z.pman = '1'; toast('Tempo: zelf klikken'); }
  else if (z.ptap.length < 11) z.ptap.push(Date.now());
  else return;
  if (paneOn('keys')) renderKeysPane();
  save(); sendTally(true);
}
/* appelsienesjmiete: punten voor team Appel / team Sien, en op het eind WINNAAR: HEEL SITTARD! */
function sjDo(op) {
  const z = S.zaal; if (z.scene !== 'sjmiete') { if (op !== 'a+' && op !== 's+') return; zaalGo('sjmiete'); }
  const now = Date.now();
  if (op === 'a+') { z.sjA = (+z.sjA || 0) + 1; z.sjTa = now; z.sjW = 0; }
  else if (op === 's+') { z.sjS = (+z.sjS || 0) + 1; z.sjTs = now; z.sjW = 0; }
  else if (op === 'a-') { z.sjA = Math.max(0, (+z.sjA || 0) - 1); z.sjTa = 0; }
  else if (op === 's-') { z.sjS = Math.max(0, (+z.sjS || 0) - 1); z.sjTs = 0; }
  else if (op === 'win') z.sjW = z.sjW ? 0 : now;
  else if (op === 'reset') Object.assign(z, { sjA: 0, sjS: 0, sjTa: 0, sjTs: 0, sjW: 0 });
  else return;
  if (op.endsWith('+')) window.RegieSfx?.sj?.('punt'); else if (op === 'win' && z.sjW) window.RegieSfx?.sj?.('win');
  if (paneOn('keys')) renderKeysPane();
  save(); sendTally(true);
}
/** Graphics bovenop het beeld. Geeft true als er iets zichtbaar is. */
function drawOverlays(x, w, h, t, isPgm) {
  const A = (k) => (isPgm ? S[k].a : S[k].on ? 1 : 0);
  if (!['dsk1', 'dsk2', 'ticker', 'pres', 'count', 'brb', 'zaal'].some((k) => A(k) > 0)) return false;
  drawPres(x, w, h, A('pres'));
  drawLogo(x, w, h, A('dsk2'));
  drawZaal(x, w, h, A('zaal'));
  drawTicker(x, w, h, A('ticker'), t);
  drawTitle(x, w, h, A('dsk1'));
  drawCount(x, w, h, A('count'));
  drawBrb(x, w, h, A('brb'));
  return true;
}

/* ================= compose: CPU (2D) ================= */
function stingBg() { return S.prog < S.sting.cut ? S.pgm : S.pvw; }
function compose(x, w, h, t, isPgm) {
  if (isPgm && S.stingRun) {
    drawSrc(x, stingBg(), w, h, t);
    const el = live.sting?.el;
    if (el) { x.save(); if (S.sting.luma) x.globalCompositeOperation = 'screen'; x.drawImage(el, 0, 0, w, h); x.restore(); }
  } else if (isPgm) { if (S.prog > 0) drawTransition(x, S.pgm, S.pvw, S.prog, w, h, t); else drawSrc(x, S.pgm, w, h, t); }
  else if (live.pt && live.ptP > 0) drawTransition(x, S.pgm, S.pvw, live.ptP, w, h, t);
  else drawSrc(x, S.pvw, w, h, t);
  drawKey(x, w, h, t, isPgm ? S.key.a : (S.key.on ? 1 : 0));
  drawOverlays(x, w, h, t, isPgm);
  if (isPgm && S.ftb.a > 0) { x.globalAlpha = S.ftb.a; x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.globalAlpha = 1; }
}

/* ================= compose: GPU (WebGL) ================= */
function genCanvas(src) {
  const zl = typeof src === 'number' && S.inputs[src]?.type === 'zaal', key = String(src), [cw, ch] = src === 'ss' ? [W, H] : zl ? [Math.min(W, 1920), Math.min(H, 1080)] : [960, 540];
  let g = gen[key];
  if (!g || g.c.width !== cw) { g = gen[key] = { c: mk(cw, ch), f: -1 }; g.x = g.c.getContext('2d'); }
  const v = genVer(src);
  if (g.f !== frameNo && (v == null || v !== g.v)) { drawSrc(g.x, src, cw, ch, curT); g.v = v; }
  g.f = frameNo;
  return g.c;
}
/* stilstaande bronnen (testbeeld) maar één keer tekenen; de klok alleen als de tijd verspringt */
function genVer(src) {
  const inp = typeof src === 'number' ? S.inputs[src] : null;
  if (src === 'bars' || inp?.type === 'bars') return (live.test ? 't' : 'b') + Math.floor(Date.now() / 40);
  if (inp?.type === 'demo') { const d = new Date(); return Math.floor(d.getTime() / 40); }
  return null;
}
/* versie van het huidige beeld van een video/afbeelding: telt op bij elk nieuw videoframe (requestVideoFrameCallback),
   zodat de grafische chip alleen nieuwe beelden hoeft te krijgen */
function frameVer(el) {
  if (el.tagName !== 'VIDEO') return el.currentSrc || el.src || 1;
  if (el.requestVideoFrameCallback) {
    if (!el.__rbvf) { el.__rbv = 1; el.__rbvf = true; const tick = () => { el.__rbv++; el.requestVideoFrameCallback(tick); }; el.requestVideoFrameCallback(tick); }
    return el.__rbv + ':' + el.videoWidth;
  }
  return el.currentTime + ':' + el.videoWidth + ':' + (el.paused ? 0 : frameNo);
}
function srcGL(src, x, y, w, h, alpha, extra = {}) {
  const g = live.gl;
  const black = () => g.draw({ x, y, w, h, color: [0, 0, 0, 1], alpha, ...extra });
  if (src === 'black') return black();
  const inp = typeof src === 'number' ? S.inputs[src] : null;
  if (inp && inp.type === 'color') { const [r, gg, b] = hexRgb(inp.color); return g.draw({ x, y, w, h, color: [r / 255, gg / 255, b / 255, 1], alpha, ...extra }); }
  if (isMed(inp)) {
    const el = srcReady(src);
    if (!el) return extra.chroma ? null : black();
    const tex = g.tex('in' + (inp.type === 'vak' ? inp.from : src), el, frameVer(el));
    if (!tex) return black();
    const sw = el.videoWidth || el.naturalWidth, sh = el.videoHeight || el.naturalHeight, fit = srcFit(inp);
    const [cx, cy, cw, ch] = cropOf(src, sw, sh, inp.mirror);
    let u0 = cx / sw, v0 = cy / sh, du = cw / sw, dv = ch / sh, dx = x, dy = y, dw = w, dh = h;
    if (fit === 'cover') { const r = Math.max(w / cw, h / ch), fu = (w / r) / cw, fv = (h / r) / ch; u0 += du * (1 - fu) / 2; v0 += dv * (1 - fv) / 2; du *= fu; dv *= fv; }
    else if (fit === 'contain') { if (!extra.chroma) black(); const r = Math.min(w / cw, h / ch); dw = cw * r; dh = ch * r; dx = x + (w - dw) / 2; dy = y + (h - dh) / 2; }
    let uv = [u0, v0, u0 + du, v0 + dv];
    if (inp.mirror) uv = [uv[2], uv[1], uv[0], uv[3]];
    return g.draw({ tex, x: dx, y: dy, w: dw, h: dh, uv, alpha, ...extra });
  }
  const gc = genCanvas(src), tex = g.tex('gen' + String(src), gc, gen[String(src)]?.v ?? undefined);
  return tex ? g.draw({ tex, x, y, w, h, alpha, ...extra }) : black();
}
function transGL(a, b, p, vw, vh) {
  const g = live.gl, tr = S.trans, style = tr.style === 'sting' ? 'mix' : tr.style;
  const full = (src, alpha, extra) => srcGL(src, 0, 0, vw, vh, alpha, extra);
  if (style === 'mix') { full(a, 1); full(b, p); }
  else if (style === 'dip') { full(p < 0.5 ? a : b, 1); const [r, gg, bb] = hexRgb(tr.dip); g.draw({ color: [r / 255, gg / 255, bb / 255, 1], alpha: p < 0.5 ? p * 2 : (1 - p) * 2 }); }
  else if (style === 'push' || style === 'dve') {
    const P = dvePlan(style, p, vw, vh);
    const put = (src, f) => { if (f.a <= 0 || f.s <= 0) return; const w2 = vw * f.s, h2 = vh * f.s; srcGL(src, (vw - w2) / 2 + f.ox, (vh - h2) / 2 + f.oy, w2, h2, f.a, f.r ? { rot: f.r } : undefined); };
    if (P.back === 'A') put(a, P.A); else put(b, P.B);
    if (P.dark > 0) g.draw({ color: [0, 0, 0, 1], alpha: P.dark });
    if (P.back === 'A') put(b, P.B); else put(a, P.A);
  } else {
    const k = vw / 1920, [r, gg, bb] = hexRgb(tr.bc || '#ffffff');
    full(a, 1); full(b, 1, { wipe: { type: tr.wipe, p, soft: (tr.soft || 0) * k, bw: (tr.bw || 0) * k, bc: [r / 255, gg / 255, bb / 255] } });
  }
}
function composeGL(isPgm, rx = 0, ry = 0, vw = W, vh = H, main = true) {
  const g = live.gl;
  g.viewport(rx, ry, vw, vh, glC.height);
  const full = (src, alpha, extra) => srcGL(src, 0, 0, vw, vh, alpha, extra);
  if (isPgm && S.stingRun) {
    full(stingBg(), 1);
    const el = live.sting?.el;
    if (el && el.readyState >= 2) { const tex = g.tex('sting', el, frameVer(el)); if (tex) g.draw({ tex, luma: S.sting.luma }); }
  } else if (isPgm && S.prog > 0) transGL(S.pgm, S.pvw, S.prog, vw, vh);
  else if (!isPgm && live.pt && live.ptP > 0) transGL(S.pgm, S.pvw, live.ptP, vw, vh);
  else full(isPgm ? S.pgm : S.pvw, 1);
  const ka = isPgm ? S.key.a : (S.key.on ? 1 : 0), k = S.key;
  if (ka > 0 && k.src != null) {
    const [rx, ry, rw, rh] = keyRect(vw, vh);
    if (k.mode === 'chroma') srcGL(k.src, rx, ry, rw, rh, ka, { chroma: keyParams() });
    else {
      if (k.border > 0) { const b = k.border * sc(vw), [r, gg, bb] = hexRgb(k.bcolor); g.draw({ x: rx - b, y: ry - b, w: rw + 2 * b, h: rh + 2 * b, color: [r / 255, gg / 255, bb / 255, 1], alpha: ka }); }
      srcGL(k.src, rx, ry, rw, rh, ka);
    }
  }
  const oc = isPgm ? ovC : ovPC, ox = isPgm ? ovX : ovPX, ok = isPgm ? 'ov' : 'ovp';
  if (main) {
    /* graphics-laag: op 4K/8K tekenen we die op max. 4K (lichte modus 1080p) en schaalt de chip hem op; leeg = niets wissen of uploaden */
    if (isPgm) { const ow = Math.min(W, S.lite ? 1920 : 3840); if (oc.width !== ow) { oc.width = ow; oc.height = ow * 9 / 16; live.ovDirty = live.ovDirty || {}; live.ovDirty[ok] = false; } }
    live.ovDirty = live.ovDirty || {};
    if (live.ovDirty[ok]) ox.clearRect(0, 0, oc.width, oc.height);
    live.ovDirty[ok] = drawOverlays(ox, oc.width, oc.height, curT, isPgm);
  }
  if (live.ovDirty?.[ok]) { const tex = g.tex(ok, oc); if (tex) g.draw({ tex }); }
  if (isPgm && S.ftb.a > 0) g.draw({ color: [0, 0, 0, 1], alpha: S.ftb.a });
}

/* ================= multiview ================= */
let mvLayout = [];
function sizeMv() {
  const r = mv.getBoundingClientRect(), dpr = Math.min(live.outs?.length ? 1 : 1.5, window.devicePixelRatio || 1, 1600 / Math.max(1, r.width));
  mv.width = Math.round(r.width * dpr); mv.height = Math.round(r.height * dpr);
  const w = mv.width, bh = w / 2 * 9 / 16, sw = w / 4, sh = sw * 9 / 16;
  if (live.gl) { sizeGLC(); placeGLC(); }
  mvLayout = [{ id: 'pvw', x: 0, y: 0, w: w / 2, h: bh }, { id: 'pgm', x: w / 2, y: 0, w: w / 2, h: bh }];
  for (let i = 0; i < N; i++) mvLayout.push({ id: i, x: (i % 4) * sw, y: bh + Math.floor(i / 4) * sh, w: sw, h: sh });
}
const mvRO = new ResizeObserver(sizeMv); mvRO.observe(mv);
function label(x, text, cx, by, size, bg) {
  x.font = `500 ${size}px ${FONT}`;
  const tw = x.measureText(text).width + size;
  x.fillStyle = bg || '#000'; x.fillRect(cx - tw / 2, by - size * 1.5, tw, size * 1.4);
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, cx, by - size * 0.8);
}
/* multiview op de grafische chip: elk vakje wordt direct op de juiste (kleine) maat getekend,
   met dezelfde texturen als het programmabeeld. Daarna is het één kopie naar het scherm. */
function composeMvGL() {
  const g = live.gl;
  if (!mv.width) return false;
  for (const c of mvLayout) {
    const x0 = Math.round(c.x), y0 = Math.round(c.y), w0 = Math.round(c.x + c.w) - x0, h0 = Math.round(c.y + c.h) - y0;
    if (c.id === 'pvw') composeGL(false, x0, H + y0, w0, h0, true);
    else if (c.id === 'pgm') composeGL(true, x0, H + y0, w0, h0, false);
    else { g.viewport(x0, H + y0, w0, h0, glC.height); srcGL(c.id, 0, 0, w0, h0, 1); }
  }
  return true;
}
function noSigMsg(i) {
  const inp = S.inputs[i], s = live.src[i];
  if (!inp || ['color', 'bars', 'demo', 'zaal'].includes(inp.type)) return null;
  if (inp.type === 'vak') return srcReady(i) ? null : isVak(inp) ? `Wacht op ingang ${(inp.from | 0) + 1}` : 'Kies de multiviewer-ingang';
  if (MEDIA_TYPES.includes(inp.type)) return srcReady(i) ? null : s?.status || (inp.type === 'camera' ? 'Camera starten…' : inp.type === 'remote' ? 'Wacht op iPhone…' : 'Kies een bestand');
  return 'Geen signaal';
}
function drawMv(t, gpu) {
  const x = mvX, w = mv.width;
  if (!w) return;
  if (gpu) x.clearRect(0, 0, w, mv.height);
  else { x.fillStyle = '#000'; x.fillRect(0, 0, mv.width, mv.height); }
  glC.style.visibility = gpu ? 'visible' : 'hidden';
  const ls = Math.max(10, Math.round(w / 70));
  for (const c of mvLayout) {
    x.save(); x.translate(c.x, c.y);
    if (gpu) { if (typeof c.id === 'number') { const m = noSigMsg(c.id); if (m) noSignal(x, c.w, c.h, m); } }
    else if (c.id === 'pvw') { if (live.fromGL) x.drawImage(glC, 0, H, PW, PH, 0, 0, c.w, c.h); else x.drawImage(pvwC, 0, 0, c.w, c.h); }
    else if (c.id === 'pgm') drawPgmTo(x, c.w, c.h);
    else { x.beginPath(); x.rect(0, 0, c.w, c.h); x.clip(); drawSrc(x, c.id, c.w, c.h, t, true); }
    x.restore();
    const num = typeof c.id === 'number';
    const onPgm = c.id === 'pgm' || (num && onAirWeight(c.id) > 0);
    const onPvw = c.id === 'pvw' || (num && involves(S.pvw, c.id) && !onPgm);
    const lw = Math.max(2, w / 400);
    x.lineWidth = lw; x.strokeStyle = onPgm ? '#e0201b' : onPvw ? '#14a84b' : '#262626';
    x.strokeRect(c.x + lw / 2, c.y + lw / 2, c.w - lw, c.h - lw);
    /* preview zonder beeld: knipperende rode rand + melding, vóórdat iemand op CUT drukt */
    if (c.id === 'pvw' && SAFE.on && !hasSignal(S.pvw)) {
      const on = Date.now() % 900 < 550, bw = lw * 4;
      if (on) { x.lineWidth = bw; x.strokeStyle = '#ff1a1a'; x.strokeRect(c.x + bw / 2, c.y + bw / 2, c.w - bw, c.h - bw); }
      const t1 = '⚠ GEEN BEELD', fs = ls * 1.6; x.font = `700 ${fs}px ${FONT}`;
      const tw = x.measureText(t1).width + fs; x.fillStyle = on ? '#d00000' : '#7a0000'; x.fillRect(c.x + (c.w - tw) / 2, c.y + ls * 1.2, tw, fs * 1.6);
      x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t1, c.x + c.w / 2, c.y + ls * 1.2 + fs * 0.8);
      x.font = `500 ${ls}px ${FONT}`; x.fillStyle = '#ffb3b3'; x.fillText(`${srcName(S.pvw)}: ${noSigMsg(S.pvw) || 'geen signaal'}`, c.x + c.w / 2, c.y + ls * 1.2 + fs * 1.6 + ls * 0.8, c.w * 0.9);
    }
    const name = c.id === 'pvw' ? 'PREVIEW' : c.id === 'pgm' ? 'PROGRAM' : `${c.id + 1}  ${S.inputs[c.id].name}`;
    label(x, name, c.x + c.w / 2, c.y + c.h - 4, num ? ls : ls * 1.2, num && onPgm ? '#c8141a' : num && onPvw ? '#0b8a3e' : null);
    const rep = num && live.replies[c.id];
    if (rep && Date.now() - rep.t < 6000) label(x, rep.text, c.x + c.w / 2, c.y + ls * 2.2, ls, '#b86a00');
    if (num && zoomOf(c.id).z > 1.01) { x.font = `500 ${ls}px ${FONT}`; x.fillStyle = '#f08c00'; x.textAlign = 'right'; x.textBaseline = 'top'; x.fillText(`${zoomOf(c.id).z.toFixed(1)}×`, c.x + c.w - 12 * lw, c.y + 4 * lw); }
    if (num && live.nodes[c.id]) {
      const lv = level(live.nodes[c.id].an), mh = c.h * 0.6;
      x.fillStyle = '#111'; x.fillRect(c.x + c.w - 8 * lw, c.y + 4 * lw, 3 * lw, mh);
      x.fillStyle = lv > 0.9 ? '#e0201b' : lv > 0.7 ? '#d6b400' : '#14a84b';
      x.fillRect(c.x + c.w - 8 * lw, c.y + 4 * lw + mh * (1 - lv), 3 * lw, mh * lv);
    }
    if (num && (S.inputs[c.id].type === 'video' || S.inputs[c.id].type === 'playlist')) {
      const el = live.src[c.id]?.el;
      if (el && isFinite(el.duration) && el.duration > 0) {
        const rem = el.duration - el.currentTime, s = live.src[c.id];
        const txt = `${s.pl ? `${s.idx + 1}/${S.inputs[c.id].list.length}  ` : ''}-${mmss(rem)}`;
        x.font = `500 ${ls}px "IBM Plex Mono", monospace`;
        const tw = x.measureText(txt).width + ls * 0.8;
        x.fillStyle = rem < 10 && !el.paused ? '#c8141a' : '#000'; x.fillRect(c.x + 4 * lw, c.y + 4 * lw, tw, ls * 1.4);
        x.fillStyle = '#fff'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(txt, c.x + 4 * lw + ls * 0.4, c.y + 4 * lw + ls * 0.7);
      }
    }
    /* video met 'start bij live' die nog wacht: duidelijk laten zien dat hij klaarstaat */
    const wid = num ? c.id : c.id === 'pvw' && typeof S.pvw === 'number' ? S.pvw : null;
    if (wid != null && S.inputs[wid]?.startOnAir && ['video', 'playlist'].includes(S.inputs[wid].type) && !(onAirWeight(wid) > 0)) {
      const el = live.src[wid]?.el;
      if (el && el.paused && el.currentTime < 0.2) {
        const big = c.id === 'pvw', fs = big ? ls * 1.5 : ls, t1 = '▶ KLAAR · START BIJ LIVE', t2 = big ? 'Druk op CUT of AUTO' : 'CUT / AUTO';
        x.font = `600 ${fs}px ${FONT}`; const bw = Math.max(x.measureText(t1).width, x.measureText(t2).width) + fs * 1.6, bh = fs * 3.2;
        const bx = c.x + (c.w - bw) / 2, by = c.y + (c.h - bh) / 2 - fs * 0.6;
        x.fillStyle = 'rgba(11,138,62,.92)'; x.fillRect(bx, by, bw, bh);
        x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t1, c.x + c.w / 2, by + bh * 0.33);
        x.font = `500 ${fs * 0.8}px ${FONT}`; x.fillStyle = '#d6ffe2'; x.fillText(t2, c.x + c.w / 2, by + bh * 0.72);
      }
    }
  }
  if (live.recorder) { x.fillStyle = '#e0201b'; x.beginPath(); x.arc(w - ls * 1.5, ls * 1.5, ls * 0.6, 0, 7); x.fill(); }
}
/* video of afbeelding op een vakje van de multiview slepen = die ingang speelt hem af */
const mvWrap = mv.parentNode;
mvWrap.addEventListener('dragover', (e) => { if ([...(e.dataTransfer?.items || [])].some((it) => it.kind === 'file')) { e.preventDefault(); mvWrap.classList.add('drop'); } });
mvWrap.addEventListener('dragleave', () => mvWrap.classList.remove('drop'));
mvWrap.addEventListener('drop', async (e) => {
  e.preventDefault(); mvWrap.classList.remove('drop');
  const files = [...(e.dataTransfer?.files || [])].filter((f) => /^(video|image)\//.test(f.type));
  if (!files.length) { toast('Sleep een video of afbeelding'); return; }
  const r = mv.getBoundingClientRect(), sx = mv.width / r.width;
  const px = (e.clientX - r.left) * sx, py = (e.clientY - r.top) * sx;
  let c = mvLayout.find((c) => typeof c.id === 'number' && px >= c.x && px < c.x + c.w && py >= c.y && py < c.y + c.h);
  let i = c ? c.id : S.inputs.findIndex((x) => x.type === 'none');
  if (i < 0) { toast('Sleep de video op een van de 8 vakjes'); return; }
  for (const f of files) {
    const m = await addMedia(f);
    if (!m?.id) continue;
    S.inputs[i].type = m.kind; S.inputs[i].name = f.name.replace(/\.[^.]+$/, '').slice(0, 16);
    await attachMedia(i, m.id);
    toast(`${f.name} staat nu op ingang ${i + 1}`);
    i = S.inputs.findIndex((x) => x.type === 'none'); if (i < 0) break;
  }
  save(); renderAll(); sendTally(true);
});
/* knop 'Video importeren': bestand kiezen, dan kiezen op welke ingang (1-8) */
let vidPending = null;
$('#vidBtn').addEventListener('click', () => { $('#vidFile').value = ''; $('#vidFile').click(); });
$('#vidFile').addEventListener('change', () => {
  const f = $('#vidFile').files[0]; if (!f) return;
  vidPending = f;
  $('#vidAskName').textContent = f.name;
  $('#vidAskBtns').innerHTML = S.inputs.map((x, i) => `<button class="sbtn ${x.type === 'none' ? 'on' : ''}" data-vin="${i}"><b>${i + 1}</b><small>${esc(x.name)}</small></button>`).join('');
  $('#vidAsk').hidden = false;
});
$('#vidAskNo').addEventListener('click', () => { vidPending = null; $('#vidAsk').hidden = true; });
$('#vidAskBtns').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-vin]'); if (!b || !vidPending) return;
  const i = +b.dataset.vin, f = vidPending; vidPending = null; $('#vidAsk').hidden = true;
  toast('Importeren…');
  const m = await addMedia(f); if (!m) return;
  S.inputs[i].type = m.kind; S.inputs[i].name = f.name.replace(/\.[^.]+$/, '').slice(0, 16);
  if (m.id) await attachMedia(i, m.id); else if (m.kind === 'video') useVideoBlob(i, f, f.name); else useImageBlob(i, f, f.name);
  save(); renderAll(); sendTally(true);
  toast(`${f.name} staat op ingang ${i + 1}. Kies hem bij Preview of op de iPad bij Video's.`);
});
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
    if ((inp.type === 'video' || inp.type === 'playlist') && el && inp.startOnAir) { el.currentTime = 0; el.play().catch(() => {}); }
    /* zaal-tv gaat live: de animatie begint van voren af aan */
    if (inp.type === 'zaal') { const z = S.zaal; z.prev = ''; z.t0 = Date.now(); }
  }
}
function stopSting() { if (S.stingRun) { S.stingRun = false; live.sting?.el.pause(); } }
/* ================= lege ingang blokkeren: geen zwart/"wacht op iPhone" per ongeluk live ================= */
const SAFE = { on: (() => { try { return localStorage.getItem('regiebank-safe') !== '0'; } catch (e) { return true; } })() };
function hasSignal(src) {
  if (typeof src !== 'number') return true; /* SSRC, replay, zwart, testbeeld: bewust gekozen */
  const inp = S.inputs[src]; if (!inp || inp.type === 'none') return false;
  if (isMed(inp)) return !!srcReady(src);
  return true;
}
live.blk = null;
function guardLive(src) {
  if (!SAFE.on || live.probe || hasSignal(src)) return true;
  const k = String(src), now = Date.now(), b = live.blk;
  if (b && b.k === k && now - b.t0 < 5000 && now - b.tl > 300) { live.blk = null; logEv(`Toch live zonder beeld: ${srcName(src)}`); return true; }
  if (b && b.k === k && now - b.t0 < 5000) { b.tl = now; return false; }
  live.blk = { k, t0: now, tl: now };
  toast(`⚠ ${srcName(src)} heeft geen beeld: niet live gezet. Nog een keer drukken = toch live`);
  logEv(`Geblokkeerd: ${srcName(src)} zonder beeld`);
  return false;
}
function setPvw(src) { if (S.prog > 0) return; S.pvw = src; renderBuses(); }
function setPgm(src) { if (live.test && src !== 'bars') { const t = live.test; live.test = null; try { t.o?.stop(); t.g?.disconnect(); } catch (e) { /* */ } $('#testBtn')?.classList.remove('on'); } stopSting(); S.prog = 0; S.auto = false; S.pgm = src; onAirStart(src); cueAfterCut(); renderBuses(); updateTbar(); logPgm(); }
function cut() { if (!guardLive(S.pvw)) return; if (live.test) testCard(false); stopSting(); const a = S.pgm; S.pgm = S.pvw; S.pvw = a; S.prog = 0; S.auto = false; onAirStart(S.pgm); cueAfterCut(); renderBuses(); updateTbar(); logPgm(); }
function finishTrans() { stopSting(); const a = S.pgm; S.pgm = S.pvw; S.pvw = a; S.prog = 0; S.auto = false; S.tFromTop = !S.tFromTop; cueAfterCut(); renderBuses(); updateTbar(); logPgm(); }
function auto() {
  if (live.pt) { if (S.prog > 0 || S.stingRun) return; if (live.ptP >= 0.999) live.ptP = 0; live.ptAuto = true; updateTbar(); return; }
  if (S.auto || S.stingRun) return;
  if (S.prog === 0 && !guardLive(S.pvw)) return;
  if (S.trans.style === 'sting' && S.prog === 0) {
    if (live.sting?.ready) { const v = live.sting.el; v.currentTime = 0; v.play().catch(() => {}); S.stingRun = true; onAirStart(S.pvw); $('#autoBtn').classList.add('lit'); return; }
    toast('Kies eerst een stinger-video (Graphics › Overgang)');
  }
  if (S.prog === 0) onAirStart(S.pvw);
  S.auto = true; $('#autoBtn').classList.add('lit');
}
/* naambalk vanzelf weg na een paar seconden (zoals op tv); 0 = blijft staan */
const dskOutSec = () => { const v = S.dsk1.out; return v === undefined || v === null || v === '' ? 6 : +v || 0; };
function dskOutArm() {
  clearTimeout(live.dskOutT); live.dskOutT = 0; live.dskOutEnd = 0;
  const sec = dskOutSec(); if (!S.dsk1.on || !sec) return;
  live.dskOutEnd = Date.now() + sec * 1000;
  live.dskOutT = setTimeout(() => { live.dskOutT = 0; live.dskOutEnd = 0; if (S.dsk1.on) { setKeyer('dsk1', false); logEv(`Naambalk vanzelf weg na ${sec} s`); } }, sec * 1000);
}
function setKeyer(k, on) { if (k === 'dsk1') setTimeout(dskOutArm, 0); if (S[k].on !== on) { logEv(`${KEYER_NAMES[k]} ${on ? 'aan' : 'uit'}`); if (['dsk1', 'ticker', 'count', 'brb'].includes(k) && gHuis() && S.dsk1.gsnd !== '0') window.RegieSfx?.gfx?.(on); } S[k].on = on; if (k === 'count' && on && !S.count.running && S.count.remain > 0) countStart(); renderKeys(); sendTally(); }

/* ---------- central action dispatcher (macros record from here) ---------- */
const ACTIONS = {
  pvw: { n: 'Preview', v: 'src' }, pgm: { n: 'Programma', v: 'src' }, cut: { n: 'Cut' }, auto: { n: 'Auto' }, ftb: { n: 'Fade to black' },
  on: { n: 'Keyer aan', v: 'keyer' }, off: { n: 'Keyer uit', v: 'keyer' }, style: { n: 'Overgang', v: 'style' }, rate: { n: 'Duur (s)', v: 'num' },
  replay: { n: 'Replay op programma' }, ptz: { n: 'Zoom-preset', v: 'ptz' }, person: { n: 'Presentator kiezen', v: 'person' },
  wait: { n: 'Wacht (s)', v: 'num' }, rec: { n: 'Opname start/stop' }, scene: { n: 'Scène laden', v: 'scene' },
};
/* naambalk: lijst met presentatoren; de gekozen persoon staat in beeld */
const DEF_PEOPLE = [{ name: 'Ralph Huntjens', sub: 'Burgemeister Gullit' }, { name: 'Noor Wishaupt', sub: 'Minister Christine Le Duc' }, { name: 'Finn Rutten', sub: 'Freddy Flits' }, { name: 'Esmee', sub: 'Sofie Sensatie' }];
function fixPeople() {
  const d = S.dsk1;
  /* nog het voorbeeld (Jan Jansen) of leeg: de presentatoren van de Jeugzitting erin zetten */
  const demo = !Array.isArray(d.people) || !d.people.length ? (!d.name || d.name === 'Jan Jansen' || d.name === DEF_PEOPLE[0].name) : d.people.length === 1 && d.people[0].name === 'Jan Jansen' && d.people[0].sub === 'Presentator';
  if (demo) { d.people = DEF_PEOPLE.map((x) => ({ ...x })); d.cur = 0; d.name = d.people[0].name; d.sub = d.people[0].sub; }
  else if (!Array.isArray(d.people) || !d.people.length) d.people = [{ name: d.name || '', sub: d.sub || '' }];
  d.cur = clamp(+d.cur || 0, 0, d.people.length - 1);
  const c2 = Number(d.cur2); d.cur2 = Number.isInteger(c2) && c2 >= 0 && c2 < d.people.length && c2 !== d.cur ? c2 : -1;
}
/* tweede naam erbij (staat rechts naast de eerste). Nog eens = weer weg */
function pick2(i) {
  fixPeople(); const d = S.dsk1;
  if (!d.people[i]) return;
  d.cur2 = d.cur2 === i || i === d.cur ? -1 : i;
  logEv(d.cur2 >= 0 ? `Naambalk: tweede naam ${d.people[i].name || '(leeg)'}` : 'Naambalk: tweede naam weg'); sendTally(true); save();
}
function pickPerson(i) {
  fixPeople();
  const d = S.dsk1, p = d.people[i];
  if (!p) return;
  if (d.cur2 === i) d.cur2 = -1;
  d.cur = i; d.name = p.name; d.sub = p.sub;
  logEv(`Naambalk: ${p.name || '(leeg)'}`); sendTally(); save();
}
function exec(a, v) {
  if (live.pauze) { pauzeWarn(); return; }
  switch (a) {
    case 'pvw': setPvw(v); break;
    case 'pgm': if (S.pgm !== v && !guardLive(v)) break; setPgm(v); break;
    case 'cut': cut(); break;
    case 'panic': panic(); break;
    case 'auto': auto(); break;
    case 'ftb': S.ftb.on = !S.ftb.on; break;
    case 'on': if (KEYERS.includes(v)) setKeyer(v, true); break;
    case 'off': if (KEYERS.includes(v)) setKeyer(v, false); break;
    case 'style': S.trans.style = v; renderTransSel(); if (paneOn('keys')) renderKeysPane(); break;
    case 'rate': S.trans.rate = +v; renderTransSel(); break;
    case 'rec': toggleRec(); break;
    case 'scene': recallScene(v); break;
    case 'replay': replayStart(true); break;
    case 'ptz': vcHoldSet(v); ptzGo(v); break;
    case 'person': pickPerson(+v); if (paneOn('keys')) renderKeysPane(); break;
    case 'person2': pick2(+v); if (paneOn('keys')) renderKeysPane(); break;
    default: break;
  }
}
/* NOODKNOP: alles in één keer veilig — logo op programma én zaal-tv, graphics weg. Nog een keer = terug zoals het was. */
/* ---------- beeldbewaker: camera op programma valt weg of bevriest → alarm, na 3 s vanzelf naar het reservebeeld ---------- */
const BW_FB = [['zaal', 'Zaal-tv'], ['cam', 'Andere camera'], ['logo', 'Logo (noodknop)']];
const bwFb = () => (BW_FB.some(([k]) => k === S.zaal.bwfb) ? S.zaal.bwfb : 'zaal');
const BW = { src: -1, since: 0, fr: null, frT: 0, cancel: false, done: false };
function bwBeep() { try { const A = live.bwAc || (live.bwAc = new (window.AudioContext || window.webkitAudioContext)()); [0, 0.22, 0.44].forEach((d) => { const o = A.createOscillator(), g = A.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(0.0001, A.currentTime + d); g.gain.exponentialRampToValueAtTime(0.25, A.currentTime + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, A.currentTime + d + 0.16); o.connect(g).connect(A.destination); o.start(A.currentTime + d); o.stop(A.currentTime + d + 0.2); }); } catch (e) { /* */ } }
function bwTarget(lost) {
  const fb = bwFb(), z = zaalIn();
  const cam = S.inputs.map((x, i) => i).find((i) => i !== lost && ['camera', 'remote', 'vak'].includes(S.inputs[i].type) && srcReady(i));
  if (fb === 'logo') return 'logo';
  if (fb === 'cam' && cam != null) return cam;
  if (z >= 0) return z;
  return cam != null ? cam : 'logo';
}
function bwLost(i) {
  const inp = S.inputs[i]; if (!inp || !['camera', 'remote', 'vak'].includes(inp.type)) return '';
  const el = srcReady(i); if (!el) return 'geen beeld';
  const ve = inp.type === 'vak' ? srcReady(inp.from) || el : el, tr = ve.srcObject?.getVideoTracks?.()[0];
  if (tr && tr.readyState === 'ended') return 'de camera is losgekoppeld (kabel of stick los?)';
  /* nieuw beeld = één van de tellers loopt nog: elk nieuw videoframe (requestVideoFrameCallback) of de afspeelteller van de browser.
     Safari (en Chrome bij een video die niet zichtbaar op de pagina staat) houdt die afspeelteller soms stil terwijl er gewoon beeld binnenkomt:
     alleen als álle tellers stilstaan is het beeld echt weg. */
  if (ve.tagName === 'VIDEO') frameVer(ve);
  const tf = stFrames(ve), rv = ve.__rbvf ? ve.__rbv : null, now = Date.now();
  if (tf == null && rv == null) return '';
  const f = `${rv}|${tf}`;
  if (BW.frSrc !== i) { BW.fr = f; BW.frSrc = i; BW.frT = now; BW.rv = rv; BW.tf = tf; return ''; }
  if ((rv != null && rv !== BW.rv) || (tf != null && tf !== BW.tf)) { BW.rv = rv; BW.tf = tf; BW.frT = now; return ''; }
  return now - BW.frT > 2500 ? 'er komt geen beeld meer binnen (kabel of stick los?)' : '';
}
function bwShow(h) { let el = $('#bwAlarm'); if (!el) { el = document.createElement('div'); el.id = 'bwAlarm'; document.body.appendChild(el); el.addEventListener('click', (e) => { const a = e.target.closest('[data-bw]')?.dataset.bw; if (a === 'now') bwSwitch(); else if (a === 'no') { BW.cancel = true; bwShow(''); toast('Oké: je blijft op deze camera'); } }); } el.hidden = !h; if (h && el.__h !== h) { el.innerHTML = h; el.__h = h; } }
function bwSwitch() {
  const lost = BW.src, t = bwTarget(lost), nm = `${lost + 1} ${S.inputs[lost]?.name || ''}`.trim();
  BW.done = true; bwShow('');
  if (t === 'logo') { if (!live.panic) panic(); } else { if (S.stingRun) stopSting(); setPgm(t); }
  S.pvw = lost; renderBuses(); sendTally(true);
  logEv(`Beeldbewaker: ${nm} viel weg, naar ${t === 'logo' ? 'logo' : `${t + 1} ${S.inputs[t].name}`}`);
  toast(`Beeld weg op ${nm}: nu op ${t === 'logo' ? 'het logo' : S.inputs[t].name}. ${nm} staat op preview.`);
}
setInterval(() => {
  if (S.zaal.bw === '0' || !$('#splash').hidden) { bwShow(''); return; }
  const i = S.pgm; if (typeof i !== 'number' || S.prog > 0 || S.auto || live.probe || live.test || live.panic) { BW.src = -1; bwShow(''); return; }
  const why = bwLost(i), now = Date.now();
  if (!why) { if (BW.src === i && BW.since && !BW.done) { toast(`✓ ${S.inputs[i].name} heeft weer beeld`); logEv(`Beeldbewaker: ${S.inputs[i].name} weer goed`); } BW.src = -1; BW.since = 0; bwShow(''); if (live.bwAlarm) { live.bwAlarm = null; live.bwSent = null; sendTally(true); } return; }
  if (BW.src !== i) { BW.src = i; BW.since = now; BW.cancel = false; BW.done = false; bwBeep(); logEv(`Beeldbewaker: ${S.inputs[i].name} ${why}`); }
  if (BW.done || BW.cancel) { bwShow(''); return; }
  const left = Math.max(0, 2 - (now - BW.since) / 1000), t = bwTarget(i);
  live.bwAlarm = { n: `${i + 1} ${S.inputs[i].name}`, why, left: Math.ceil(left) };
  bwShow(`<b>⚠ BEELD WEG</b><span>${esc(`${i + 1} ${S.inputs[i].name}`)}: ${why}${live.pauze ? ' · pauzestand: wissel zelf' : ` · over ${Math.ceil(left)} s naar ${t === 'logo' ? 'het logo' : esc(S.inputs[t].name)}`}</span><button data-bw="now">Nu wisselen</button><button data-bw="no">Blijf op deze camera</button>`);
  if (live.bwSent !== live.bwAlarm.left) { live.bwSent = live.bwAlarm.left; sendTally(true); }
  if (left <= 0 && !live.pauze) bwSwitch();
}, 400);
function panic() {
  if (live.soep) { soepStop(); const w = setInterval(() => { if (!live.soep) { clearInterval(w); panic(); } }, 60); return; }
  const z = zaalIn();
  if (live.panic) {
    const p = live.panic; live.panic = null;
    if (S.stingRun) stopSting(); S.prog = 0; S.auto = false;
    if (p.pgm != null) setPgm(p.pgm);
    KEYERS.forEach((k) => { if (p.keys[k]) setKeyer(k, true); });
    if (p.zscene && p.zscene !== 'logo') zaalGo(p.zscene);
    logEv('Noodknop uit: terug naar de show'); toast('Terug naar de show');
  } else {
    live.panic = { pgm: S.pgm, keys: Object.fromEntries(KEYERS.map((k) => [k, S[k].on])), zscene: S.zaal.scene };
    if (S.stingRun) stopSting(); S.prog = 0; S.auto = false; S.ftb.on = false; S.ftb.a = 0;
    KEYERS.forEach((k) => { if (S[k].on) setKeyer(k, false); S[k].a = 0; });
    if (S.zaal.scene !== 'logo') zaalGo('logo');
    setPgm(z >= 0 ? z : 'black');
    logEv('NOODKNOP: logo op alle schermen'); toast('NOODKNOP: logo op alle schermen. Nog een keer = terug');
  }
  renderPanic(); renderAll(); updateTbar(); sendTally(true);
}
/* pauzestand: logo op alles en alle knoppen op slot (regie, iPads, iPhones, toetsen) tot je hem weer uitzet */
function pauzeWarn() { if (Date.now() - (live.pauzeWarnT || 0) > 2500) { live.pauzeWarnT = Date.now(); toast('Pauzestand: alles staat op slot. Zet eerst PAUZE UIT'); } }
function pauzeSet(on) {
  on = !!on; if (on === !!live.pauze) { renderPauze(); return; }
  if (on) { if (!live.panic) panic(); live.pauze = true; logEv('PAUZESTAND aan: logo op alles, knoppen op slot'); toast('Pauzestand: logo op alles, alle knoppen op slot'); }
  else { live.pauze = false; if (live.panic) panic(); logEv('Pauzestand uit: terug naar de show'); toast('Pauzestand uit: terug naar de show'); }
  renderPauze(); sendTally(true);
}
function renderPauze() {
  document.body.classList.toggle('pauze', !!live.pauze);
  const b = $('#pauzeBtn'); if (b) { b.classList.toggle('on', !!live.pauze); b.textContent = live.pauze ? '⏸ PAUZE UIT' : '⏸ PAUZE'; }
}
function renderPanic() { const b = $('#panicBtn'); if (b) { b.classList.toggle('on', !!live.panic); b.textContent = live.panic ? 'TERUG NAAR SHOW' : 'NOOD: LOGO'; } }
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
/* PREV TRANS: AUTO en de hendel spelen de overgang af op het previewscherm; programma blijft staan */
const curP = () => (live.pt ? live.ptP || 0 : S.prog);
function tbarSet(p) {
  if (live.pauze) { pauzeWarn(); updateTbar(); return; }
  if (live.pt) { live.ptAuto = false; live.ptP = p; if (p >= 0.999) ptDone(); else updateTbar(); return; }
  if (S.prog === 0 && p > 0) { if (!guardLive(S.pvw)) { tbDrag = null; updateTbar(); return; } onAirStart(S.pvw); }
  S.auto = false; S.prog = p;
  if (p >= 0.999) finishTrans(); else updateTbar();
}
function ptDone() { live.ptP = 0; live.ptAuto = false; S.tFromTop = !S.tFromTop; updateTbar(); sendTally(true); }
function ptToggle(on) {
  on = !!on; if (!!live.pt === on) return;
  if (on && (S.prog > 0 || S.auto || S.stingRun)) { toast('Wacht tot de overgang klaar is'); return; }
  live.pt = on; live.ptP = 0; live.ptAuto = false;
  logEv(`PREV TRANS ${on ? 'aan' : 'uit'}`);
  if (on) toast('PREV TRANS aan: AUTO en de hendel proberen de overgang op preview. CUT gaat wél live.');
  updateTbar(); sendTally(true);
}
function updateTbar() {
  const p = curP(), pos = S.tFromTop ? p : 1 - p;
  thandle.style.top = `${pos * (tbar.clientHeight - thandle.offsetHeight)}px`;
  tbar.setAttribute('aria-valuenow', Math.round(p * 100));
  $('#autoBtn').classList.toggle('lit', S.auto || S.stingRun || !!live.ptAuto);
  $('#autoBtn').classList.toggle('pt', !!live.pt); tbar.classList.toggle('pt', !!live.pt);
  const pb = $('#ptBtn'); if (pb) pb.classList.toggle('on', !!live.pt);
}
let tbDrag = null;
function tbarMove(e) {
  const r = tbar.getBoundingClientRect(), range = r.height - thandle.offsetHeight;
  const pos0 = S.tFromTop ? tbDrag.p : 1 - tbDrag.p;
  const pos = clamp(pos0 + (e.clientY - tbDrag.y) / range, 0, 1);
  const p = S.tFromTop ? pos : 1 - pos;
  if (p >= 0.999) tbDrag = null;
  tbarSet(p);
}
tbar.addEventListener('pointerdown', (e) => { if (S.stingRun) return; tbar.setPointerCapture(e.pointerId); if (live.pt) live.ptAuto = false; else S.auto = false; tbDrag = { y: e.clientY, p: curP() }; updateTbar(); });
tbar.addEventListener('pointermove', (e) => { if (tbDrag) tbarMove(e); });
tbar.addEventListener('pointerup', () => { tbDrag = null; });
tbar.addEventListener('pointercancel', () => { tbDrag = null; });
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
  const sink = ac.createGain(); sink.gain.value = 0; sink.connect(ac.destination);
  master.connect(lim); lim.connect(an); lim.connect(mon); mon.connect(ac.destination); lim.connect(dest);
  live.ac = ac; live.nodes.master = { gain: master, lim, an, mon, dest, sink };
  applyAudio();
  return ac;
}
function mkChain(src) {
  const ac = live.ac;
  const dl = ac.createDelay(1.0);
  const hp = ac.createBiquadFilter(); hp.type = 'highpass';
  const low = ac.createBiquadFilter(); low.type = 'lowshelf'; low.frequency.value = 120;
  const mid = ac.createBiquadFilter(); mid.type = 'peaking'; mid.frequency.value = 1500; mid.Q.value = 0.9;
  const high = ac.createBiquadFilter(); high.type = 'highshelf'; high.frequency.value = 7000;
  const comp = ac.createDynamicsCompressor();
  const fader = ac.createGain(), afv = ac.createGain(), an = ac.createAnalyser();
  an.fftSize = 1024;
  src.connect(dl); dl.connect(hp); hp.connect(low); low.connect(mid); mid.connect(high); high.connect(comp); comp.connect(fader); fader.connect(afv); afv.connect(an); an.connect(live.nodes.master.gain);
  const pre = ac.createAnalyser(); pre.fftSize = 512; comp.connect(pre); pre.connect(live.nodes.master.sink);
  return { src, dl, hp, low, mid, high, comp, fader, afv, an, pre };
}
function chDefaults(i) { S.audio.ch[i] = { db: 0, mute: false, afv: true, delay: 0, ...(S.audio.ch[i] || {}) }; S.audio.ch[i].eq = { ...defEq(), ...(S.audio.ch[i].eq || {}) }; }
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
  try { n.an.disconnect(); n.pre?.disconnect(); n.src.disconnect(); } catch (e) { /* al los */ }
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
  if (S.stingRun) { if (involves(stingBg(), i)) w = 1; }
  else {
    if (involves(S.pgm, i)) w = Math.max(w, 1 - S.prog);
    if (S.prog > 0 && involves(S.pvw, i)) w = Math.max(w, S.prog);
  }
  if (S.key.src === i) w = Math.max(w, S.key.a);
  return w * (1 - S.ftb.a) * (1 - S.brb.a);
}
function applyEq(n, eq, t) {
  n.hp.frequency.setTargetAtTime(eq.hp ? 90 : 10, t, 0.02);
  n.low.gain.setTargetAtTime(eq.low, t, 0.02); n.mid.gain.setTargetAtTime(eq.mid, t, 0.02); n.high.gain.setTargetAtTime(eq.high, t, 0.02);
  n.comp.threshold.setTargetAtTime(eq.comp ? -24 : 0, t, 0.02); n.comp.ratio.setTargetAtTime(eq.comp ? 4 : 1, t, 0.02);
}
function applyAudio() {
  const m = live.nodes.master;
  if (!m) return;
  const t = live.ac.currentTime;
  m.gain.gain.setTargetAtTime(dbToGain(S.audio.master), t, 0.02);
  m.mon.gain.setTargetAtTime(S.audio.monitor ? 1 : 0, t, 0.02);
  m.lim.threshold.setTargetAtTime(S.audio.limiter ? -2 : 0, t, 0.02); m.lim.ratio.setTargetAtTime(S.audio.limiter ? 20 : 1, t, 0.02);
  for (const k of Object.keys(live.nodes)) {
    if (k === 'master') continue;
    const n = live.nodes[k], c = k === 'mic' ? S.audio.mic : S.audio.ch[k];
    if (!c) continue;
    n.fader.gain.setTargetAtTime(c.mute ? 0 : dbToGain(c.db), t, 0.02);
    n.afv.gain.setTargetAtTime(c.afv && k !== 'mic' ? onAirWeight(+k) : 1, t, 0.03);
    n.dl.delayTime.setTargetAtTime((c.delay || 0) / 1000, t, 0.05);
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

/* ================= opnemen (veilig, in stukjes naar opslag) ================= */
function pickMime() {
  const mp4 = ['video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4'], webm = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  // Safari levert MP4 per seconde aan; Chrome pas aan het eind, daar dus WebM voor veilig wegschrijven
  const safari = /Safari/.test(navigator.userAgent) && !/Chrome|Chromium|CriOS|Edg/.test(navigator.userAgent);
  const opts = safari ? [...mp4, ...webm] : [...webm, ...mp4];
  return opts.find((m) => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || '';
}
const stamp = () => { const d = new Date(); return `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}-${pad2(d.getHours())}${pad2(d.getMinutes())}${pad2(d.getSeconds())}`; };
async function refreshRecs() {
  let list = [];
  try { list = await DB.all('recs'); } catch (e) { list = []; }
  live.recs = [...live.memRecs, ...list.sort((a, b) => b.at - a.at)];
  renderOut();
}
function startRecorder(stream, label, bps, onDone, extra) {
  const mime = pickMime();
  let rec;
  try { rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: bps } : {}); } catch (e) { return null; }
  const type = (mime || 'video/webm').split(';')[0];
  const id = 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const meta = { id, name: `regiebank-${label}-${stamp()}.${type.includes('mp4') ? 'mp4' : 'webm'}`, type, at: Date.now(), dur: 0, size: 0, done: false, ...(extra || {}) };
  let seq = 0, chain = DB.put('recs', meta).catch(() => { meta.mem = true; });
  const mem = [];
  rec.ondataavailable = (e) => {
    if (!e.data.size) return;
    const n = seq++, blob = e.data;
    meta.size += blob.size; meta.dur = (Date.now() - meta.at) / 1000;
    chain = chain.then(() => (meta.mem ? Promise.reject() : DB.put('chunks', { rec: id, seq: n, blob })))
      .then(() => { if (n % 10 === 0) return DB.put('recs', { ...meta }); })
      .catch(() => { mem.push(blob); });
  };
  rec.onstop = () => {
    chain = chain.then(async () => {
      meta.done = true; meta.dur = (Date.now() - meta.at) / 1000;
      if (mem.length) {
        // opslag faalde (deels): bewaar in het geheugen
        const parts = meta.mem ? [] : (await DB.chunks(id).catch(() => [])).map((c) => c.blob);
        live.memRecs.unshift({ ...meta, blob: new Blob([...parts, ...mem], { type }) });
        await DB.del('recs', id).catch(() => {}); await DB.delChunks(id).catch(() => {});
      } else await DB.put('recs', { ...meta }).catch(() => {});
      await refreshRecs();
      onDone && onDone(meta);
    });
  };
  rec.start(1000);
  return rec;
}
async function recBlob(r) {
  if (r.blob) return r.blob;
  const parts = await DB.chunks(r.id);
  return new Blob(parts.map((c) => c.blob), { type: r.type });
}
async function recoverRecs() {
  try {
    const list = await DB.all('recs');
    const broken = list.filter((r) => !r.done);
    for (const r of broken) { const parts = await DB.chunks(r.id).catch(() => []); r.size = parts.reduce((n, c) => n + c.blob.size, 0); r.done = true; r.name = r.name.replace(/(\.\w+)$/, '-hersteld$1'); await DB.put('recs', r); }
    if (broken.length) toast(`${broken.length} onderbroken opname${broken.length > 1 ? 's' : ''} hersteld (zie Uitvoer)`);
  } catch (e) { /* */ }
  refreshRecs();
}
function programStream() {
  const stream = pgmC.captureStream(S.fps);
  live.nodes.master?.dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
  return stream;
}
/* filmpje per act: naast de hele opname loopt een tweede, lichtere opname die bij elk nieuw draaiboekpunt een nieuw bestand begint */
const actSlug = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'punt';
function actRecStop() { const r = live.actRec; live.actRec = null; if (r && r.state !== 'inactive') try { r.stop(); } catch (e) { /* */ } }
function actRecStart(i) {
  actRecStop();
  if (!live.recorder || S.actClip === false) return;
  const it = DRAAIBOEK[i]; if (!it) return;
  const r = startRecorder(programStream(), `${pad2(i + 1)}-${actSlug(it.t)}`, H >= 1080 ? 5e6 : 3.5e6, (m) => {
    /* te korte stukjes (snel doorgeklikt) niet bewaren */
    if (m && m.dur < 8) { const x = live.recs.find((q) => q.id === m.id) || (m.blob ? m : null); if (x) deleteRec(x); else { DB.del('recs', m.id).catch(() => {}); DB.delChunks(m.id).catch(() => {}); } }
  }, { act: it.t, ai: i });
  live.actRec = r;
}
function toggleRec() {
  if (live.recorder) { actRecStop(); live.recorder.stop(); live.isoRecs.forEach((r) => r.stop()); live.isoRecs = []; return; }
  if (!window.MediaRecorder || !pgmC.captureStream) { toast('Opnemen niet ondersteund'); return; }
  ensureAudio();
  const rec = startRecorder(programStream(), 'pgm', H >= 4320 ? 100e6 : H >= 2160 ? 45e6 : H >= 1080 ? 12e6 : 6e6, () => toast('Opname opgeslagen'));
  if (!rec) { toast(H > 1080 ? `Opnemen in ${resName(S.res)} lukt niet in deze browser: zet de resolutie lager` : 'Opname kon niet starten'); return; }
  rec.addEventListener('stop', () => { logEv('Opname gestopt'); live.recorder = null; $('#recBtn').classList.remove('on'); $('#recTime').textContent = 'REC'; insPlaats(anOn()); sendTally(true); });
  live.recorder = rec; insPlaats(anOn()); live.storeWarn = {}; updateStorage(); live.recStart = Date.now(); live.lastRecStart = live.recStart; logEv('Opname gestart'); live.lastLogged = null; logPgm();
  actRecStart(DB_.idx);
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
  sendTally(true);
}
async function shareRec(r) {
  const blob = await recBlob(r);
  const file = new File([blob], r.name, { type: blob.type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: r.name }); } catch (e) { /* geannuleerd */ }
  } else downloadRec(r);
}
async function downloadRec(r) {
  const blob = await recBlob(r), url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: r.name });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
const actRecs = () => live.recs.filter((r) => r.act && r.done).sort((a, b) => a.at - b.at);
async function actShare() {
  const L = actRecs(); if (!L.length) return;
  try {
    const files = []; for (const r of L) { const b = await recBlob(r); files.push(new File([b], r.name, { type: b.type })); }
    if (navigator.canShare && navigator.canShare({ files })) { await navigator.share({ files, title: 'Filmpjes per act' }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  toast('Delen van meerdere filmpjes kan hier niet: ze worden gedownload'); for (const r of L) { await downloadRec(r); await new Promise((ok) => setTimeout(ok, 700)); }
}
async function deleteRec(r) {
  if (r.blob) live.memRecs = live.memRecs.filter((x) => x !== r);
  else { await DB.del('recs', r.id).catch(() => {}); await DB.delChunks(r.id).catch(() => {}); }
  refreshRecs();
}
function still() { live.stillWant = 3; setTimeout(still2, 150); }
function still2() {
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
  const pc = new RTCPeerConnection({ iceServers: iceServers() });
  const stream = programStream();
  stream.getTracks().forEach((t) => pc.addTransceiver(t, { direction: 'sendonly', streams: [stream] }));
  try {
    const vt = pc.getTransceivers().find((t) => t.sender.track?.kind === 'video');
    const caps = RTCRtpSender.getCapabilities?.('video');
    if (vt && caps && vt.setCodecPreferences) vt.setCodecPreferences([...caps.codecs.filter((c) => /h264/i.test(c.mimeType)), ...caps.codecs.filter((c) => !/h264/i.test(c.mimeType))]);
    const p = vt.sender.getParameters(); p.encodings = p.encodings?.length ? p.encodings : [{}]; p.encodings[0].maxBitrate = H >= 2160 ? 20e6 : H >= 1080 ? 6e6 : 4.5e6; if (H > 2160) p.encodings[0].scaleResolutionDownBy = H / 2160; await vt.sender.setParameters(p).catch(() => {});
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

/* ================= output window / fullscreen / scherm wakker ================= */
window.regiebankOutput = pgmC;
window.regiebankMV = mv;
/* kabel-uitgang: venster voor een tv/beamer via HDMI/USB-C of een iPad via Sidecar. Werkt zonder wifi of internet. */
async function extScreen(kind) {
  /* Chrome/Edge: het tweede scherm (tv) opzoeken; alleen zonder vraag als er al toestemming is */
  if (!window.getScreenDetails) return { can: false };
  let st = 'prompt';
  try { st = (await navigator.permissions.query({ name: 'window-management' })).state; } catch (e) { /* oudere Chrome */ }
  if (st === 'denied' || (st !== 'granted' && window.screen.isExtended === false)) return { can: true, st };
  /* de eerste keer vraagt Chrome hier om toestemming; dat moet vóór het openen van het venster, anders mag het niet meer */
  try { schermKlaar(await window.getScreenDetails()); return schermKies(kind); } catch (e) { return { can: true, st: 'denied' }; }
}
function schermKlaar(d) { if (live.scrD) return; live.scrD = d; let t = 0; d.addEventListener('screenschange', () => { clearTimeout(t); t = setTimeout(schermWissel, 900); }); }
/* meerdere schermen (bv. zaal-tv via HDMI + Apple TV via AirPlay): zaal-tv liefst op de kabel, multiview op een ander scherm dan de zaal-tv */
function schermKies(kind) {
  const d = live.scrD, others = d.screens.filter((x) => x !== d.currentScreen);
  const air = (x) => /airplay|apple ?tv/i.test(x.label || ''), key = (x) => `${x.left},${x.top},${x.width}x${x.height}`;
  const zaalAt = (live.outScr || {}).zaal;
  let pick = null;
  if (kind === 'zaal') pick = others.find((x) => !air(x) && !x.isPrimary) || others.find((x) => !air(x));
  else if (kind === 'mv') pick = others.find((x) => key(x) !== zaalAt && air(x)) || others.find((x) => key(x) !== zaalAt && !x.isPrimary) || others.find((x) => key(x) !== zaalAt);
  pick = pick || others.find((x) => !x.isPrimary) || others[0] || null;
  if (pick && kind) { live.outScr = live.outScr || {}; live.outScr[kind] = key(pick); }
  return { can: true, st: 'granted', ext: pick };
}
/* al toestemming van een vorige keer: de schermen alvast opzoeken, dan opent het venster straks meteen bij de klik (nodig voor schermvullend) */
(async () => { try { if (window.getScreenDetails && (await navigator.permissions.query({ name: 'window-management' })).state === 'granted') schermKlaar(await window.getScreenDetails()); } catch (e) { /* */ } })();
const winSoort = (o) => (o.mv ? 'mv' : o.zaal ? 'zaal' : undefined);
function winPlaats(o, e) { try { o.win.moveTo(e.availLeft, e.availTop); o.win.resizeTo(e.availWidth, e.availHeight); o.ext = { l: e.left, t: e.top, n: e.label || '' }; } catch (x) { /* */ } }
/* schermvullend mag alleen na een klik of toets: die geven we hier door aan het venster op de tv */
function winVol(o) {
  try { if (o.win.closed || outStatus(o).fs) return; o.win.postMessage({ rbVol: o.ext || 1 }, { targetOrigin: location.origin, delegate: 'fullscreen' }); }
  catch (e) { try { o.win.postMessage({ rbVol: o.ext || 1 }, location.origin); } catch (x) { /* */ } }
}
/* lukte schermvullend niet meteen, dan gaat het vanzelf bij de eerstvolgende klik of toets in de regie */
function winVolAlsnog() { (live.outs || []).forEach((o) => { if (o.vol || o.win.closed || !o.ext) return; const st = outStatus(o); if (st.fs) o.vol = true; else if (st.other) winVol(o); }); }
['pointerup', 'keyup'].forEach((n) => window.addEventListener(n, () => setTimeout(winVolAlsnog, 0), true));
/* kabel eruit: het venster mag niet over de knoppen op de Mac heen vallen. Kabel er weer in: vanzelf terug naar de tv */
async function schermWissel() {
  for (const o of (live.outs || []).filter((q) => !q.win.closed)) {
    const { ext } = await extScreen(winSoort(o)), st = outStatus(o);
    if (ext) { if (st.other && st.fs) continue; o.vol = false; if (st.fs) { try { await o.win.document.exitFullscreen(); } catch (e) { /* */ } } winPlaats(o, ext); winVol(o); toast(`Beeld staat weer op ${ext.label || 'het tweede scherm'}`); }
    else { o.ext = null; o.vol = false; try { if (st.fs) await o.win.document.exitFullscreen(); o.win.resizeTo(640, 400); o.win.moveTo(40, 40); } catch (e) { /* */ } window.focus(); toast('De tv of ATEM is losgeraakt: steek de kabel erin, dan gaat het beeld vanzelf terug'); }
  }
  setTimeout(() => { anInfo(true); chkBadge(); }, 1200); anInfo(true); chkBadge();
}
function winMeld(o, sc) {
  if (o.win.closed) return; const st = outStatus(o), n = o.ext?.n || 'het tweede scherm', wat = o.zaal ? 'De animatie' : o.mv ? 'De multiview' : 'Het tv-beeld';
  anInfo(true); chkBadge();
  if (st.other) { if (st.fs) o.vol = true; toast(st.fs ? `${wat} staat schermvullend op ${n}` : `${wat} staat op ${n}. Klik ergens, dan wordt het schermvullend`); return; }
  if (window.screen.isExtended === false) toast('Geen tweede scherm gevonden. Zet de tv of ATEM op de Mac op Uitgebreid scherm (Systeeminstellingen › Beeldschermen) en klik nog een keer');
  else if (!sc.can) toast('Deze browser kan het venster niet zelf verplaatsen: sleep het naar de tv en klik erin. In Chrome gaat het vanzelf');
  else if (sc.st === 'denied') toast('Chrome mag het venster niet verplaatsen. Klik links naast het webadres, zet Vensterbeheer aan en klik nog een keer');
  else toast('Sleep het venster naar de tv en klik erin voor schermvullend');
}
async function openWin(kind) {
  const mvw = kind === 'mv', zw = kind === 'zaal';
  const url = mvw ? 'output.html#mv' : zw ? 'output.html#zaal' : 'output.html', name = mvw ? 'regiebank-uit-mv' : zw ? 'regiebank-zaal' : 'regiebank-uit';
  const sc = live.scrD ? schermKies(kind) : await extScreen(kind), ext = sc.ext;
  let o = (live.outs || []).find((q) => !q.win.closed && winSoort(q) === (mvw ? 'mv' : zw ? 'zaal' : undefined));
  if (!o) {
    const w = window.open(url, name, ext ? `popup,left=${ext.availLeft},top=${ext.availTop},width=${ext.availWidth},height=${ext.availHeight}` : 'popup,width=1280,height=720');
    if (!w) { toast(ext ? 'Gelukt met de toestemming. Klik nog één keer op de knop' : 'Venster geblokkeerd: sta pop-ups toe voor deze site'); return; }
    live.outs = (live.outs || []).filter((q) => q.win !== w && !q.win.closed);
    o = { win: w, mv: mvw, zaal: zw, x: null }; live.outs.push(o); setTimeout(sizeMv, 50);
    /* wachten tot het venster klaar is om het verzoek voor schermvullend te horen */
    for (let i = 0; i < 60 && !w.closed; i++) { let ok = false; try { ok = !!w.rbKlaar; } catch (e) { /* */ } if (ok) break; await new Promise((q) => setTimeout(q, 50)); }
  }
  o.vol = false;
  if (ext) { if (!outStatus(o).other) winPlaats(o, ext); else o.ext = { l: ext.left, t: ext.top, n: ext.label || '' }; winVol(o); }
  setTimeout(() => winMeld(o, sc), 1100);
}
/* kabel-uitgang: elk nieuw beeld direct in het venster op de tv zetten, in hetzelfde ritme als de regie (geen haperingen door twee klokken) */
function pgmNeeded() {
  if (live.stillWant > 0) { live.stillWant--; return true; }
  return !!(live.recorder || live.whip || Object.keys(live.tvs).length || live.isoRecs?.length || (live.outs || []).some((o) => !o.x));
}
function drawPgmTo(x, w, h) { if (live.fromGL) x.drawImage(glC, 0, 0, W, H, 0, 0, w, h); else x.drawImage(pgmC, 0, 0, w, h); }
/* niemand gebruikt het samengestelde programmabeeld: geen opname, stream, schermvullend, gewoon uitvoervenster of live-beeld naar een telefoon */
const rustig = () => regieWeg() && anOn() && !live.recorder && !live.whip && $('#fs').hidden && !Object.keys(live.thPcs).length && !(live.outs || []).some((o) => !o.zaal && !o.win.closed) && !Object.keys(live.tvs).length && !(live.stillWant > 0) && !live.isoRecs?.length;
function pushOuts() {
  if (!live.outs?.length) return;
  live.outs = live.outs.filter((o) => {
    try {
      if (o.win.closed) return false;
      if (!o.x) { const c = o.win.document.getElementById('c'); if (!c) return true; o.c = c; o.x = c.getContext('2d', { alpha: false }); }
      /* niet groter tekenen dan het scherm waar het venster op staat (8K-regie op een 4K-tv = 4× minder werk) */
      /* altijd scherp: volle programmaresolutie, maar niet groter dan het scherm (max 1080p, dat is wat een tv-kabel vloeiend trekt) */
      const scr = Math.round((o.win.screen?.width || W) * (o.win.devicePixelRatio || 1)), pw = Math.min(W, Math.max(1280, scr), 1920);
      const zp = Math.min(Math.max(1280, scr), 1920), sw = o.mv ? mv.width : o.zaal ? zp : pw, sh = o.mv ? mv.height : Math.round((o.zaal ? zp : pw) * 9 / 16);
      /* zaal-tv: het venster tekent zelf, in het ritme van zijn eigen scherm (60 beelden/s, los van de regie) */
      if (o.zaal) { o.win.rbZ = { w: sw, h: sh }; o.win.rbLast = Date.now(); return true; }
      if (o.c.width !== sw || o.c.height !== sh) { o.c.width = sw; o.c.height = sh; }
      if (o.mv) { if (live.fromGL) o.x.drawImage(glC, 0, H, mv.width, mv.height, 0, 0, sw, sh); o.x.drawImage(mv, 0, 0); } else drawPgmTo(o.x, sw, sh);
      o.win.rbLast = Date.now();
      return true;
    } catch (e) { o.x = null; return !o.win.closed; }
  });
  if (!live.outs.length) sizeMv();
}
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
async function keepAwake() {
  try { if (navigator.wakeLock && (!live.wake || live.wake.released)) live.wake = await navigator.wakeLock.request('screen'); } catch (e) { /* niet toegestaan */ }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && $('#splash').hidden) keepAwake(); });

/* ================= scenes ================= */
let scenes = [];
try { scenes = JSON.parse(localStorage.getItem('regiebank-scenes') || '[]'); } catch (e) { scenes = []; }
const saveScenes = () => { try { localStorage.setItem('regiebank-scenes', JSON.stringify(scenes)); } catch (e) { toast('Opslag vol'); } };
async function recallScene(name) {
  const scn = scenes.find((s) => s.name === name);
  if (!scn) return;
  const d = scn.data;
  d.inputs.forEach((x, i) => {
    const cur = S.inputs[i];
    const changed = cur.type !== x.type || cur.mediaId !== x.mediaId || cur.deviceId !== x.deviceId || JSON.stringify(cur.list || []) !== JSON.stringify(x.list || []);
    Object.assign(cur, x);
    if (changed) startInput(i).then(renderInputs);
  });
  const oldSting = S.sting.mediaId;
  assignSnap(d);
  stopSting(); S.prog = 0; S.auto = false;
  KEYERS.forEach((k) => { S[k].on = !!d.onAir?.[k]; });
  loadLogo(S.dsk2.mediaId);
  if (S.sting.mediaId !== oldSting) loadSting(S.sting.mediaId);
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
const KEYER_NAMES = { key: 'Key 1', dsk1: 'Naambalk', dsk2: 'Logo', ticker: 'Lichtkrant', pres: 'Presentatie', count: 'Aftelklok', brb: 'Pauzescherm', zaal: 'Zaal-tv' };
const srcName = (s) => (s === 'rpl' ? 'Replay' : s === 'black' ? 'Zwart' : s === 'bars' ? 'Testbeeld' : s === 'ss' ? 'SuperSource' : `${s + 1} ${S.inputs[s]?.name || ''}`);
function describe(st) {
  const A = ACTIONS[st.a]; if (!A) return st.a;
  let v = '';
  if (A.v === 'src') v = srcName(st.v);
  else if (A.v === 'keyer') v = KEYER_NAMES[st.v] || st.v;
  else if (A.v === 'ptz') { const [i, k] = String(st.v).split(':').map(Number); v = k < 0 ? `${srcName(i)} reset` : `${srcName(i)} P${k + 1}`; }
  else if (A.v) v = String(st.v);
  return v ? `${A.n}: ${v}` : A.n;
}

/* ================= aftelklok ================= */
function countStart() { const c = S.count; if (c.remain <= 0) c.remain = c.mins * 60; c.end = Date.now() + c.remain * 1000; c.running = true; }
function countPause() { const c = S.count; c.remain = countRemain(); c.running = false; }
function countReset() { const c = S.count; c.running = false; c.remain = c.mins * 60; }

/* ================= UI: buses / panel ================= */
const busSrcs = () => [...Array(N).keys(), 'ss', 'rpl', 'black', 'bars'];
const busName = (s) => (s === 'rpl' ? ['RPL', 'Replay'] : s === 'black' ? ['BLK', 'Zwart'] : s === 'bars' ? ['BARS', 'Test'] : s === 'ss' ? ['SSRC', 'Super'] : [String(s + 1), S.inputs[s].name]);
function renderBuses() {
  for (const [id, cur] of [['pgmBus', S.pgm], ['pvwBus', S.pvw]]) {
    $('#' + id).innerHTML = busSrcs().map((s) => {
      const [a, b] = busName(s);
      return `<button class="bk ${s === cur ? (id === 'pgmBus' ? 'pgm' : 'pvw') : ''}" data-s="${s}"><span class="cap">${esc(a)}</span><small>${esc(b)}</small></button>`;
    }).join('');
  }
  $('#onAir').classList.toggle('live', S.pgm !== 'black' && S.ftb.a < 1);
  $$('#inputList .num').forEach((n) => { const i = +n.dataset.i; n.className = `num ${onAirWeight(i) > 0 ? 'pgm' : involves(S.pvw, i) ? 'pvw' : ''}`; });
  sendTally();
  keyHintsSoon();
}
let khT = 0;
function keyHintsSoon() { if (khT) return; khT = requestAnimationFrame(() => { khT = 0; if (typeof keyHints === 'function') keyHints(); }); }
const parseSrc = (v) => (/^\d$/.test(v) ? +v : v);
$('#pgmBus').addEventListener('click', (e) => { const b = e.target.closest('.bk'); if (b) act('pgm', parseSrc(b.dataset.s)); });
$('#pvwBus').addEventListener('click', (e) => { const b = e.target.closest('.bk'); if (b) act('pvw', parseSrc(b.dataset.s)); });
const STYLES = [['mix', 'MIX'], ['dip', 'DIP'], ['wipe', 'WIPE'], ['push', 'PUSH'], ['dve', 'DVE'], ['sting', 'STING']];
const DVES = [['slide', 'Inschuiven'], ['zoom', 'Inzoomen'], ['spin', 'Draaien'], ['swoosh', 'Wegzwiepen'], ['squeeze', 'Wegknijpen']];
const RATES = [0.5, 1, 2];
function renderTransSel() {
  $('#styles').innerHTML = STYLES.map(([k, n]) => `<button data-st="${k}" class="${S.trans.style === k ? 'on' : ''}">${n}</button>`).join('');
  $('#rates').innerHTML = RATES.map((r) => `<button data-r="${r}" class="${S.trans.rate === r ? 'on' : ''}">${String(r).replace('.', ',')}s</button>`).join('');
  keyHintsSoon();
}
function renderMacroBtns() {
  $('#macroBtns').innerHTML = [0, 1, 2, 3].map((i) => `<button data-m="${i}" class="${live.macro?.i === i ? 'on' : ''} ${S.macros[i].steps.length ? '' : 'empty'}" title="${esc(S.macros[i].name)}">M${i + 1}</button>`).join('');
  keyHintsSoon();
}
$('#styles').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) act('style', b.dataset.st); });
$('#ptBtn')?.addEventListener('click', () => { ptToggle(!live.pt); if (paneOn('keys')) renderKeysPane(); });
$('#rates').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) act('rate', +b.dataset.r); });
$('#macroBtns').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) runMacro(+b.dataset.m); });
function renderKeys() { $$('.key[data-k]').forEach((b) => b.classList.toggle('on', S[b.dataset.k].on)); }
$$('.key[data-k]').forEach((b) => b.addEventListener('click', () => { const k = b.dataset.k; act(S[k].on ? 'off' : 'on', k); }));
$('#cutBtn').addEventListener('click', () => act('cut'));
$('#autoBtn').addEventListener('click', () => act('auto'));
$('#panicBtn').addEventListener('click', () => act('panic'));
$('#pauzeBtn').addEventListener('click', () => pauzeSet(!live.pauze));
$('#fullBtn').addEventListener('click', openFs);
/* alleen beeld: de Mac toont alleen de multiview, bedienen doe je op de iPad (afstandsbediening) */
function setMvOnly(on) {
  if (on && regieWeg()) return;
  if (on && document.body.classList.contains('animonly')) setAnOnly(false);
  document.body.classList.toggle('mvonly', on);
  if (!on) { document.body.classList.remove('drawer'); $('#setBtn').classList.remove('on'); }
  $('#mvOnlyBtn').classList.toggle('on', on);
  try { localStorage.setItem('regiebank-view', on ? 'mv' : ''); } catch (e) { /* */ }
  showPadHint(on && !live.ctlSeen);
  requestAnimationFrame(() => { sizeMv(); updateTbar(); });
}
$('#mvOnlyBtn').addEventListener('click', () => setMvOnly(!document.body.classList.contains('mvonly')));
/* de volledige regie (camera's, CUT/AUTO, multiview) staat weg: alleen het animatiescherm is er nog. Niets is gewist:
   ⚙ Instellingen › Kwaliteit › Volledige regie terughalen zet alles terug zoals het was. Onthouden per Mac. */
const regieWeg = () => document.body.classList.contains('regieweg');
function setRegieWeg(weg) {
  try { localStorage.setItem('regiebank-regie', weg ? '' : '1'); } catch (e) { /* */ }
  document.body.classList.toggle('regieweg', weg); sendTally(true);
  if (weg) { if (!anOn()) setAnOnly(true); } else setAnOnly(false);
  renderOut();
}
/* ---- alleen animaties: de Mac stuurt alleen de animaties uit (zaal-tv-venster → tv of ATEM-ingang 8), alles bedienen op de Mac, geen iPad nodig ---- */
const anOn = () => document.body.classList.contains('animonly');
function setAnOnly(on) {
  if (!on && regieWeg()) on = true;
  if (on && document.body.classList.contains('mvonly')) setMvOnly(false);
  document.body.classList.toggle('animonly', on); $('#anView').hidden = !on; $('#anOnlyBtn').classList.toggle('on', on);
  const pad = $('#anPad'); pad.hidden = !on; if (on && !pad.src) pad.src = 'remote.html?an=1#local';
  insPlaats(on); insOpen(false);
  if (!on) { document.body.classList.remove('anset', 'anq'); $('#anSet').classList.remove('on'); $('#anQ').classList.remove('on'); }
  try { localStorage.setItem('regiebank-view', on ? 'an' : ''); } catch (e) { /* */ }
  if (on) {
    if (!DB_.follow) { DB_.follow = true; dbSave(); }
    $('.tab[data-tab="keys"]')?.click();
    if (!(live.outs || []).some((o) => !o.win.closed && o.zaal)) toast('Klik op "📺 Naar tv / ATEM" om het animatiebeeld op de HDMI-uitgang te zetten');
    logEv('Alleen animaties aan');
  } else logEv('Alleen animaties uit');
  live.anInfo = ''; anInfo(true);
  requestAnimationFrame(() => { sizeMv(); updateTbar(); });
}
$('#anOnlyBtn').addEventListener('click', () => setAnOnly(!anOn()));
$('#anBack').addEventListener('click', () => setAnOnly(false));
let zakPad = false;
const zakLink = () => `${baseUrl()}remote.html?${zakPad ? 'ani' : 'zak'}=1#${room}`;
/* zelfde venster voor de telefoon (één grote knop) en de iPad (hetzelfde scherm als hier) */
function zakShow(pad) {
  zakPad = pad; const d = $('#zakQr');
  d.querySelector('#zakQrT').textContent = pad ? '📲 IPAD: ALLEEN ANIMATIES' : '📱 ZAKBEDIENING';
  d.querySelector('p').innerHTML = pad ? 'Scan met de iPad. Je krijgt hetzelfde scherm als hier: de tijdlijn, het beeld dat naar buiten gaat, <b>VOLGENDE</b> en alle animatieknoppen. Leg de iPad op zijn kant.' : 'Scan met je telefoon. Je krijgt één grote knop <b>VOLGENDE</b> en een knop <b>TERUG</b>, net als spatie en ← op de Mac. Per ongeluk twee keer tikken telt maar één keer.';
  d.querySelector('.qr').innerHTML = qrSvg(zakLink()); d.querySelector('code').textContent = zakLink(); d.hidden = false;
}
$('#anZak').addEventListener('click', () => zakShow(false));
$('#anPadQr').addEventListener('click', () => zakShow(true));
$('#zakQr').addEventListener('click', (e) => {
  if (e.target.closest('[data-zakx]') || e.target === e.currentTarget) $('#zakQr').hidden = true;
  else if (e.target.closest('[data-zakcopy]')) navigator.clipboard?.writeText(zakLink()).then(() => toast('Link gekopieerd'), () => toast(zakLink()));
});
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#zakQr').hidden) { e.preventDefault(); e.stopImmediatePropagation(); $('#zakQr').hidden = true; } }, true);
function anSide(k) {
  const B = document.body, cur = B.classList.contains('anset') ? (B.classList.contains('anq') ? 'q' : 'db') : '';
  const want = cur === k ? '' : k;
  B.classList.toggle('anset', !!want); B.classList.toggle('anq', want === 'q');
  $('#anSet').classList.toggle('on', want === 'db'); $('#anQ').classList.toggle('on', want === 'q');
  const tab = $(`.tab[data-tab="${want === 'q' ? 'out' : 'keys'}"]`); if (tab && !tab.classList.contains('on')) tab.click();
  insPaint();
  if (want === 'q') renderOut(); else if (want === 'db' && paneOn('keys')) renderKeysPane();
}
/* in het animatiescherm staan deze knoppen in het menu; in de volledige regie gaan ze terug naar hun eigen plek in de balk.
   Loopt er een opname, dan blijft REC altijd zichtbaar bovenin */
const INS_PLEK = {};
function insPlaats(on) {
  [['offBtn', '#insB'], ['srBtn', '#insC'], ['darkBtn', '#insD'], ['zlvl', '#insC'], ['waBtn', '#insC'], ['recBtn', '#insC']].forEach(([id, naar]) => {
    const el = document.getElementById(id); if (!el) return;
    if (!INS_PLEK[id]) { INS_PLEK[id] = document.createComment(id); el.before(INS_PLEK[id]); }
    if (on && !(id === 'recBtn' && live.recorder)) { if (!el.closest(naar)) $(naar).append(el); } else if (el.closest('#insM')) INS_PLEK[id].after(el);
  });
  offBtnPaint();
}
/* 🎬 Begin van de show: alles van het oefenen eraf, klaar voor het wachtscherm. Vraagt altijd eerst of je het zeker weet */
function begKlaar(wie) {
  if (live.probe) { toast('Stop eerst de probeermodus'); return false; }
  if (live.oefa) oefStop();
  if (live.pauze) pauzeSet(false); if (live.panic) panic();
  S.ftb.on = false; S.ftb.a = 0; countReset();
  Object.assign(S.zaal, { oefen: '', ptap: [], sjA: 0, sjS: 0, sjTa: 0, sjTs: 0, sjW: 0, vrT: 0, mcT: 0, vbH: 0 });
  rekDo('reset'); akkNew();
  { const now = Date.now(), I = cdInfo(); if (I) { for (const [k, at] of cdList(I)) if (at > now) delete cdFired[`${I.T}-${k}`]; try { localStorage.setItem('regiebank-cdfired', JSON.stringify(cdFired)); } catch (e) { /* */ } } }
  const zi = zaalIn(); if (regieWeg() && zi >= 0 && S.pgm !== zi) setPgm(zi);
  DB_.follow = true; dbGo(0, 'force'); showLastHtml = ''; showTick(); renderPanic(); renderAll(); anInfo(true); sendTally(true);
  logEv(`Begin van de show klaargezet${wie ? ` (${wie})` : ''}`); toast('Alles staat klaar: punt 1, wachtscherm aan'); return true;
}
function begOpen(on) {
  $('#beg').hidden = !on; if (!on) return;
  const n = vulLijst().filter((q) => !q.geheim && !q.v).length, tv = (live.outs || []).some((o) => !o.win.closed && o.zaal), w = $('#begW');
  w.hidden = !(DB_.idx > 0 && SHOW.start); w.textContent = `Let op: je zit nu op punt ${DB_.idx + 1} (${DRAAIBOEK[DB_.idx].t}). Tijdens de zitting niet doen!`;
  const z0 = DRAAIBOEK[0].z;
  $('#begL').innerHTML = [`Draaiboek op punt 1: ${esc(DRAAIBOEK[0].t)}`, `${esc(anScene(z0))} op de zaal-tv`, 'Score van Appelsienesjmiete op 0 – 0', 'De 11 punten op nul', 'Aftellen op de echte klok, akkoord opnieuw nodig', 'Oefenen, noodknop en pauze uit', 'Showklok op nul'].map((t) => `<li>${t}</li>`).join('')
    + (tv ? '' : '<li class="let">Er is nog geen beeld op de tv: klik daarna op 📺 Naar tv / ATEM</li>') + (n ? `<li class="let">Nog ${n} ${n > 1 ? 'dingen' : 'ding'} leeg: kijk bij 📝 Invullen</li>` : '');
  $('#begNo').focus();
}
$('#begBtn').addEventListener('click', () => begOpen(true));
$('#begNo').addEventListener('click', () => begOpen(false));
$('#begYes').addEventListener('click', () => { begOpen(false); begKlaar(); });
$('#beg').addEventListener('click', (e) => { if (e.target.id === 'beg') begOpen(false); });
window.addEventListener('keydown', (e) => { if ($('#beg').hidden) return; if (e.key === 'Escape') { e.preventDefault(); begOpen(false); } if (!['Tab', 'Enter', ' '].includes(e.key)) e.preventDefault(); e.stopImmediatePropagation(); }, true);
/* ⚙ Instellingen: alles wat je maar af en toe nodig hebt zit onder één knop bovenin. 📶 hoort er ook bij, die knop stond eerst op deze plek */
function insOpen(on) {
  const m = $('#insM'), b = $('#insBtn'); m.hidden = !on; b.setAttribute('aria-expanded', on ? 'true' : 'false'); insPaint();
  if (on) { const q = b.getBoundingClientRect(); m.style.top = `${Math.round(q.bottom + 8)}px`; m.style.left = `${Math.round(clamp(q.left, 8, innerWidth - m.offsetWidth - 8))}px`; }
}
function insPaint() { $('#insBtn').classList.toggle('on', !$('#insM').hidden || document.body.classList.contains('anset')); }
$('#insBtn').addEventListener('click', () => insOpen($('#insM').hidden));
$('#insM').addEventListener('click', (e) => { if (e.target.closest('button') && !e.target.closest('#insD')) insOpen(false); });
document.addEventListener('pointerdown', (e) => { if (!$('#insM').hidden && !e.target.closest('#insM, #insBtn')) insOpen(false); }, true);
window.addEventListener('blur', () => insOpen(false));
window.addEventListener('resize', () => insOpen(false));
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#insM').hidden) { e.preventDefault(); e.stopImmediatePropagation(); insOpen(false); } }, true);
window.addEventListener('keydown', (e) => { const o = document.getElementById('offPair'); if (e.key === 'Escape' && o && !o.hidden) { e.preventDefault(); e.stopImmediatePropagation(); offClose(); } }, true);
{ const x = document.createElement('button'); x.id = 'anSideX'; x.className = 'sbtn'; x.textContent = '✕ Terug naar de animaties'; x.addEventListener('click', () => anSide(document.body.classList.contains('anq') ? 'q' : 'db')); $('.side').prepend(x); }
$('#anSet').addEventListener('click', () => anSide('db'));
$('#anQ').addEventListener('click', () => anSide('q'));
/* back-up in één klik, zonder de volledige regie terug te halen */
$('#bkUit').addEventListener('click', () => exportShow());
$('#bkIn').addEventListener('click', () => $('#bkFile').click());
$('#bkFile').addEventListener('change', (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) fbkOpen(f); });
$('#anSpM').addEventListener('click', () => { if (document.body.classList.contains('anset')) anSide(''); $('#anSpE').click(); });
$('#anWin').addEventListener('click', () => openWin('zaal'));
/* het moment van de echte druk telt, niet wanneer een drukke Mac eraan toekomt */
const drukMs = (e) => performance.timeOrigin + e.timeStamp;
$('#anNext').addEventListener('click', (e) => { const t = e.isTrusted ? drukMs(e) : live.drukT; live.drukT = 0; dbVolgende(false, t); anInfo(true); });
$('#anPrev').addEventListener('click', () => { const f = DB_.follow; DB_.follow = true; dbGo(DB_.idx - 1); DB_.follow = f; anInfo(true); });
window.addEventListener('keydown', (e) => {
  if (!anOn() || e.metaKey || e.ctrlKey || e.altKey || e.target.matches?.('input, select, textarea, [contenteditable]')) return;
  if (!$('#ask').hidden || !$('#dbEd').hidden || !$('#txEd').hidden || !$('#chk').hidden || !$('#vul').hidden || !$('#beg').hidden || !$('#soep').hidden || !$('#vast').hidden || !$('#sr').hidden) return;
  if (e.code === 'Space' || e.code === 'ArrowRight' || e.code === 'PageDown') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) { live.drukT = drukMs(e); $('#anNext').click(); } }
  else if (e.code === 'ArrowLeft' || e.code === 'PageUp') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) $('#anPrev').click(); }
}, true);
window.addEventListener('message', (e) => {
  if (e.origin !== location.origin || !anOn() || !e.data?.rbKey) return;
  const c = e.data.rbKey; if (c === 'Space' || c === 'ArrowRight' || c === 'PageDown') $('#anNext').click(); else if (c === 'ArrowLeft' || c === 'PageUp') $('#anPrev').click();
});
const anScene = (k) => (window.ZaalAnim?.SCENES.find(([q]) => q === k) || [, k || ''])[1];
/* spiekregel: onder de grote knop staat in één zin waar je op wacht voordat je drukt. Alleen voor de regie, komt nooit op de tv.
   De zin hoort bij het punt dat gaat komen, dus hij verhuist mee als je de volgorde van het draaiboek aanpast. */
const SPIEK_STD = { elf: 'Druk als iedereen zit: dan begint het aftellen', brief: 'Druk als BG de brief opent', loos: 'Druk als de Hofkapel het Volkslied inzet', jr: 'Druk als de Jeugraad naar voren wordt geroepen', plan: 'Druk als BG de reporters FF en SS op pad stuurt', bel1: 'Druk als BG de telefoon pakt om CLD te bellen',
  a1: 'Druk als CLD bij BG binnen is en Valkenburg aan de beurt is', im1: 'Druk als de dans klaar is en BG weer praat', a2: 'Druk als FF en SS in Venlo zijn aangekomen', lot2: 'Druk als FF en SS het nummer op de rug zien', bv: 'Druk als de postduif met de duivenmelker opkomt', a3: 'Druk als BG zegt: “We zijn nog niet klaar!”', sjm: 'Druk als de teams worden geroepen',
  im2: 'Druk als de polonaise klaar is en CLD weer praat', a4: 'Druk als BG over de hoofdstad Maastricht begint', vrijt: 'Druk als de harmonie in de zaal begint te spelen', lot4: 'Druk als het Mooswief boven is en lot 111 laat zien', im3: 'Druk als het applaus klaar is en BG over de wagens begint', a5: 'Druk als BG roept: “Daar weg!”', lot5: 'Druk als het lotnummer op de locomotief te zien is',
  flash: 'Druk als ze roepen: “Een TikTok-wedstrijd!”', im4: 'Druk als BG iemand gaat bellen (Nokia-tune)', aftr: 'Druk als de oude prinsen gaan aftreden', kluis: 'Druk als de 11 punten gaan beginnen', uitr: 'Druk als de naam bekend is en de Adjudant aan de beurt is', bedank: 'Druk als de bedankjes beginnen', slot: 'Druk als de laatste medaille is uitgedeeld' };
let SPIEK = {}; try { const o = JSON.parse(localStorage.getItem('regiebank-spiek') || '{}'); if (o && typeof o === 'object') SPIEK = o; } catch (e) { /* */ }
const spiekVan = (it) => (!it ? '' : typeof SPIEK[it.id] === 'string' ? SPIEK[it.id] : SPIEK_STD[it.id] || '');
function spiekZet(it, v) { if (!it) return; v = String(v || '').trim().slice(0, 120); if (!v || v === SPIEK_STD[it.id]) delete SPIEK[it.id]; else SPIEK[it.id] = v; try { localStorage.setItem('regiebank-spiek', JSON.stringify(SPIEK)); } catch (e) { /* */ } anInfo(true); sendTally(true); }
/* tussenstap binnen hetzelfde punt (kaart › Live vanoet › act) */
function spiekStap() { const k = S.zaal.scene, r = zNextOf(k); if (vbWacht()) return 'Druk als ze uitgepraat zijn: dan hangt ze op'; if (pWacht() || mcWacht() || sjWacht() || !r || !zHandOf(k) || zIsHidden(r.next)) return ''; return k === 'kaart' ? 'Druk als de zaal de kaart gezien heeft' : k === 'volkslied' ? 'Druk als het Volkslied uit is' : r.next === 'act' ? (k === 'vrijthof' ? (vrZoekt() ? '' : 'Druk als de harmonie op het podium gaat spelen') : 'Druk als de act op het podium begint') : ''; }
function spiekNu() { const st = spiekStap(); if (st) return st; const nx = DRAAIBOEK[DB_.idx + 1], v = spiekVan(nx); if (!nx) return 'Klaar! Dit beeld blijft staan'; const r = zNextOf(S.zaal.scene), eerst = pWacht() || mcWacht() || vbWacht() || sjWacht() || (r && zHandOf(S.zaal.scene) && !zIsHidden(r.next)); return v ? (eerst ? `Daarna: ${v[0].toLowerCase()}${v.slice(1)}` : v) : ''; }
/* waar zijn we in draaiboek 10B: regelnummer (zoals in de kantlijn), act of onderdeel, en wat daar staat.
   Per punt één of meer stappen, omdat je binnen een punt soms nog eens drukt. Hoort bij het punt zelf, dus verhuist mee met de volgorde. */
const REGELS = { welkom: [[28, 'Inloop', 'Vrijwilligers in de schminkruimte']], elf: [[30, 'Inloop', 'Aftellen en de aftrap om 14.11 u']], brief: [[54, 'Begin, Beek', 'BG opent de brief']], loos: [[59, 'Begin, Beek', 'Hofkapel speelt het Volkslied'], [63, 'Begin, Beek', 'Cameraploeg: Wat is loos in Baek']], jr: [[72, 'Jeugraad', 'Jeugraad komt naar voren']], plan: [[86, 'Reporters op stap', 'BG stuurt de reporters op stap']], bel1: [[101, 'Voor act 1', 'BG belt met CLD']],
  a1: [[111, 'Act 1, Valkenburg', 'Introductiefilmpje'], [113, 'Act 1, Valkenburg', 'Auwt Wieverbal begint']], im1: [[156, 'Na act 1', 'Terug naar de burgemeesterskamer']], a2: [[167, 'Act 2, Venlo', 'Introductiefilmpje'], [169, 'Act 2, Venlo', 'Boerenbruiloft begint']], lot2: [[185, 'Act 2, Venlo', 'Nummer op de rug van een kind']], bv: [[203, 'Na act 2', 'De postduif komt opnieuw']], a3: [[211, 'Act 3, Sittard', 'Introfilmpje'], [213, 'Act 3, Sittard', 'Appelsienesjmiete begint']],
  sjm: [[223, 'Act 3, Sittard', 'De teams worden geroepen'], [240, 'Act 3, Sittard', 'Team appel wint: tik +1 APPEL'], [252, 'Act 3, Sittard', 'Allebei gewonnen: tik +1 APPEL en +1 SIEN'], [262, 'Act 3, Sittard', 'Team sien wint: tik +1 SIEN'], [270, 'Act 3, Sittard', 'Op de eerste plaats: heel Sittard']], im2: [[286, 'Na act 3', 'BG en CLD over het appelsienesjmiete']], a4: [[301, 'Act 4, Maastricht', 'Introfilmpje']],
  vrijt: [[305, 'Act 4, Maastricht', 'De harmonie zoekt het Vrijthof'], [310, 'Act 4, Maastricht', 'De kinderen komen het podium op'], [315, 'Act 4, Maastricht', 'De kinderen beginnen met optreden'], [323, 'Act 4, Maastricht', 'Snollebollekes: het Mooswief gaat omhoog']], lot4: [[325, 'Act 4, Maastricht', 'Lot 111 wint de vierde prijs']], im3: [[334, 'Na act 4', 'BG vertelt over de wagens'], [338, 'Na act 4', 'Foto’s maken van de kluis']], a5: [[341, 'Act 5, Beek', 'Introfilmpje'], [343, 'Act 5, Beek', 'Leechstoet begint']], lot5: [[346, 'Act 5, Beek', 'Nummer op de locomotief']],
  flash: [[359, 'Flashmob', 'De flashmob begint']], im4: [[370, 'Na de flashmob', 'BG belt: Nokia-tune']], aftr: [[380, 'Aftreden', 'De oude prinsen treden af'], [381, 'Aftreden', 'Ze zijn afgetreden: AUWT!']], kluis: [[390, 'Uitroepen', 'De 11 punten'], [392, 'Uitroepen', 'De nieuwe Jeugprins']], uitr: [[393, 'Uitroepen', 'De nieuwe Adjudant']], bedank: [[397, 'Bedankjes', 'Ouders naar voren, bedankjes']], slot: [[399, 'Slot', 'Medailles uitgedeeld']] };
/* camera-moment tussen twee punten (draaiboek 10B): alleen een geheugensteun voor de regie, hij drukt zelf op de ATEM. Hoort bij het punt, dus verhuist mee */
const CAMTIP = { lot2: ['Zwaai cam', 'Camera op de kinderen: macro 4. Na 20 tot 30 tellen macro 5, dan pas Volgende'], lot4: ['Kiss cam', 'Camera op grote mensen: macro 3. Na 20 tot 30 tellen macro 5, dan pas Volgende'] };
function regelNu() {
  const it = DRAAIBOEK[DB_.idx], nx = DRAAIBOEK[DB_.idx + 1], z = S.zaal, k = z.scene, L = REGELS[it?.id], N = REGELS[nx?.id]; let i = 0, st = null;
  if (L) {
    const rn = zNextOf(k), hand = rn && zHandOf(k) && !zIsHidden(rn.next), stap = (j) => { i = j; };
    if (it.id === 'loos') { if (k !== 'volkslied') stap(1); } else if (it.id === 'sjm') { const n = (+z.sjA || 0) + (+z.sjS || 0); stap(+z.sjW ? 4 : n < 1 ? 0 : n < 3 ? 1 : n < 4 ? 2 : 3); }
    else if (it.id === 'vrijt') stap(k === 'mooswief' ? 3 : k === 'act' ? 2 : vrZoekt() ? 0 : 1); else if (it.id === 'im3') stap(k === 'geheim' ? 1 : 0); else if (it.id === 'aftr') stap(+z.mcT ? 1 : 0); else if (it.id === 'kluis') stap(k === 'prins' && !pWacht() ? 1 : 0); else if (L.length === 2) stap(k === 'act' ? 1 : 0);
    if (k === 'kaart' && hand) st = [L[0][0], L[0][1], 'Als het filmpje klaar is: Live vanoet']; else if (it.id === 'kluis' && pWacht()) { const n = (z.ptap || []).length; st = [L[0][0], L[0][1], `Bij punt ${n + 1} van de 11`]; } else if (L[i + 1] && (hand || sjWacht() || mcWacht() || vrZoekt())) st = L[i + 1];
  }
  const a = L?.[i], b = st || N?.[0], tot = a && b && b[0] - 1 > a[0] ? b[0] - 1 : 0;
  const cam = CAMTIP[it?.id] || null;
  if (a && vbWacht()) return { cam, nu: [tot ? `${a[0]}–${tot}` : `${a[0]}`, a[1], a[2]], st: [`${tot || a[0]}`, a[1], 'Einde van het gesprek: ze hangt op'] };
  return { cam, nu: a ? [tot ? `${a[0]}–${tot}` : `${a[0]}`, a[1], a[2].replace(/: (tik .*|AUWT!)$/, '')] : null, st: b ? [`${b[0]}`, b[1], b[2]] : null };
}
const regelHtml = (l, a, c) => (a ? `<div class="${c}"><small>${l}</small><b>regel ${a[0]}</b><span><strong>${esc(a[1])}</strong> ${esc(a[2])}</span></div>` : '');
$('#anSpE').addEventListener('click', () => {
  if ($('#anSpI')) return; const it = DRAAIBOEK[DB_.idx + 1]; if (!it) return;
  const T = $('#anSpT'), i = document.createElement('input'); i.id = 'anSpI'; i.maxLength = 120; i.value = spiekVan(it); i.placeholder = 'Waar wacht je op? (leeg = standaardzin)'; T.hidden = true; T.after(i); i.focus(); i.select(); let klaar = false;
  const dicht = (ok) => { if (klaar) return; klaar = true; const v = i.value; i.remove(); T.hidden = false; if (ok) spiekZet(it, v); else anInfo(true); };
  i.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); dicht(true); } else if (e.key === 'Escape') { e.preventDefault(); dicht(false); } }); i.addEventListener('blur', () => dicht(true));
});
function anInfo(force) {
  if (!anOn()) return;
  const z = S.zaal, r = zNextOf(z.scene), verder = r && zHandOf(z.scene) && !zIsHidden(r.next);
  const it = DRAAIBOEK[DB_.idx], nx = DRAAIBOEK[DB_.idx + 1];
  const zv = (live.outs || []).filter((o) => !o.win.closed && o.zaal), zo = zv.length > 0, zMac = zo && zv.every((o) => outStatus(o).other === false);
  const vz = vbWacht(), key = [z.scene, z.t0, z.vrT, z.mcT, vz, z.scene === 'prins' ? (z.ptap || []).length + '/' + z.pman + z.ptitle : '', z.scene === 'sjmiete' ? +z.sjW || 0 : '', spiekNu(), JSON.stringify(regelNu()), DB_.idx, verder, zo, zMac, DRAAIBOEK.length].join('|');
  if (!force && key === live.anInfo) return; live.anInfo = key;
  $('#anNow').textContent = `Nu: ${anScene(z.scene)}${it ? ` · punt ${DB_.idx + 1}. ${it.t}` : ''}`;
  const b = $('#anNext');
  const mc = mcWacht(), pw = pWacht(), pn = (z.ptap || []).length, gh = verder && r.next === 'geheim', sw = sjWacht(); b.classList.toggle('verder', !!verder || mc || pw || sw || vz); b.classList.toggle('end', !verder && !nx && !mc && !pw && !sw && !vz);
  b.querySelector('b').textContent = pw ? `★ PUNT ${pn + 1}` : gh ? '★ FLITS!' : sw ? '★ WINNAAR!' : mc ? '★ AUWT!' : vz ? '★ OPHANGEN' : verder && vrZoekt() ? '★ GEVONDEN!' : verder && r.next === 'mooswief' ? '★ OMHOOG!' : verder ? '▶ VERDER' : nx ? '▶ VOLGENDE' : '■ EINDE';
  $('#anNextT').textContent = pw ? (pn < 10 ? `Elke druk is een punt · ${pn} van 11 gegeven` : 'Het laatste punt: daarna gaat de Pottentaot vanzelf open') : gh ? 'Druk als ze foto’s maken van de kluis' : sw ? 'Druk na het grote sjmiete: HEEL SITTARD! · daarna VOLGENDE' : mc ? 'Bordjes: AUWT JEUGPRINS en AUWT ADJUDANT · daarna VOLGENDE' : vz ? 'De minister zwaait en de verbinding valt weg · daarna VOLGENDE' : verder && vrZoekt() ? 'Druk als ze het Vrijthof vinden · daarna VERDER' : verder && r.next === 'mooswief' ? 'Druk als het Mooswief omhoog gaat' : verder ? `Animatie: ${anScene(r.next)}` : nx ? `${DB_.idx + 2}. ${nx.t}${nx.z ? ` · animatie: ${anScene(nx.z)}` : ' · geen animatie'}` : 'Dit was het laatste punt';
  { const g = regelNu(); $('#anRg').innerHTML = regelHtml('NU', g.nu, 'nu') + regelHtml('DRUK BIJ', g.st, 'st') + (g.cam ? `<div class="cam"><b>${esc(g.cam[0])}</b><span>${esc(g.cam[1])}</span></div>` : ''); }
  { const c = spiekNu(), m = $('#anSpM'); $('#anNextC').textContent = c; m.disabled = !nx || !!spiekStap(); }
  if (!$('#anSpI')) { $('#anSpT').textContent = spiekNu() || 'Nog geen spiekregel: klik op ✎ om er een te schrijven'; $('#anSp').classList.toggle('leeg', !spiekNu()); $('#anSpE').hidden = !nx || !!spiekStap(); }
  const o = $('#anOut'); o.className = 'an-out ' + (zo && !zMac ? 'ok' : 'bad');
  o.textContent = !zo ? '○ Nog niet op de tv' : zMac ? '○ Venster staat nog op de Mac' : '● Staat op de tv / ATEM';
}
/* voortgangsbalk: hoe lang loopt de animatie nog */
const AN_LOOP = ['straat', 'welkom', 'draailogo', 'slot', 'logo'];
function anProg() {
  const z = S.zaal, k = z.scene, el = $('#anProg'); if (!el || !k) return;
  const nm = anScene(k), dur = zDurOf(k), t = Math.max(0, zEl()), r = zNextOf(k), more = typeof zMore === 'function' && zMore(k), nx = more ? anScene(r.next) : '';
  let w = 0, txt = '', cls = '';
  if (pWacht()) { cls = ''; w = (z.ptap || []).length / 11; txt = `${(z.ptap || []).length} van 11 punten · druk VOLGENDE of spatie voor elk punt`; }
  else if (k === 'prins' && pMan()) { cls = 'done'; w = 1; txt = 'Alle 11 punten gegeven · blijft staan'; }
  else if ((k === 'logo' || k === 'straat') && more) { cls = 'loop'; txt = 'Druk op FLITS! als ze foto’s maken van de kluis'; }
  else if (k === 'sjmiete') { const n = sjWacht(); cls = n ? 'loop' : 'done'; w = 1; txt = n ? `Scorebord ${+z.sjA || 0} – ${+z.sjS || 0} · druk op WINNAAR! na het grote sjmiete` : 'Heel Sittard heeft gewonnen · blijft staan'; }
  else if (AN_LOOP.includes(k)) { cls = 'loop'; txt = `${nm} · loopt door tot je iets anders kiest`; }
  else if (k === 'videobel' && +z.vbH) { cls = 'done'; w = 1; txt = 'Opgehangen · verbinding verbroken, blijft staan'; }
  else if (vbWacht()) { cls = 'loop'; txt = 'Het gesprek loopt · druk op OPHANGEN als ze uitgepraat zijn'; }
  else if (vrZoekt()) { cls = 'loop'; txt = `Ze blijven zoeken (${Math.floor(t / 60)}:${pad2(Math.floor(t % 60))}) · druk op GEVONDEN! als ze het Vrijthof vinden`; }
  else if (k === 'vrijthof' && z.vrman) { cls = 'done'; w = 1; txt = `Gevonden! Ze blijven juichen${more ? ` · druk VERDER voor: ${nx}` : ''}`; }
  else if (dur > 0) {
    const done = zDoneNow(k); w = Math.min(1, t / dur);
    if (done) { cls = 'done'; w = 1; txt = more ? `${nm} klaar · ${zHandOf(k) ? 'druk VERDER voor' : 'zo meteen'}: ${nx}` : `${nm} · klaar, blijft staan`; }
    else if (t >= dur && k === 'merci') { cls = 'done'; w = 1; txt = mcWacht() ? 'Druk op AUWT! als ze afgetreden zijn' : `${nm} · klaar, blijft staan`; }
    else txt = `${nm} · nog ${Math.ceil(dur - t)} s${more ? ` · daarna ${nx}` : ''}`;
  } else { const d2 = zDoneNow(k); cls = d2 ? 'done' : 'loop'; w = d2 ? 1 : 0; txt = d2 ? `${nm} · klaar, blijft staan` : k === 'elfelf' ? `${nm} · telt af naar ${z.tgt || '14:11'}` : `${nm} · jij tikt het tempo`; }
  el.classList.toggle('done', cls === 'done'); el.classList.toggle('loop', cls === 'loop'); el.classList.toggle('spoel', !!zSpoelbaar()); $('#anProgI').style.width = (w * 100).toFixed(1) + '%';
  if (voorB) { $('#anProgI').style.width = (voorB.sec / voorB.d * 100).toFixed(1) + '%'; txt = `${Math.round(voorB.sec)} van ${Math.round(voorB.d)} s · laat los, dan springt de tv`; }
  txt = Glas.mooi(txt); if ($('#anProgT').textContent !== txt) $('#anProgT').textContent = txt;
}
/* door de animatie spoelen (balk verslepen op de Mac of iPad): de starttijd verschuift, dus tv, iPad en geluid gaan vanzelf mee */
const zSpoelbaar = () => { const z = S.zaal, k = z.scene; if (!z.t0 || !k || AN_LOOP.includes(k) || ['sjmiete', 'elfelf', 'prins'].includes(k) || (k === 'vrijthof' && z.vrman)) return null; const d = zDurOf(k); return d > 0 ? { k, d, id: z.t0 } : null; };
function zSpoel(k, sec, slot = true) {
  const q = zSpoelbaar(), z = S.zaal; if (!q || q.k !== k || !isFinite(sec)) return;
  if (live.pauze) { pauzeWarn(); return; }
  const nu = Date.now(), oud = z.t0, t0 = Math.round(nu - clamp(sec, 0, Math.max(0, q.d - 0.3)) * 1000);
  z.prev = ''; z.t0 = t0; if (+z.mcT) z.mcT = Math.min(nu, z.mcT + t0 - oud); if (+z.vbH) z.vbH = 0;
  /* een camera die na deze animatie komt, wacht gewoon verder */
  if (live.camJob?.t0 === oud) live.camJob.t0 = t0; if (live.zcamDone === oud) live.zcamDone = t0;
  anProg(); sendTally(true); if (slot) { save(); logEv(`Zaal-tv: ${anScene(k)} gespoeld naar ${Math.round(sec)} s`); }
}
/* tijdens het slepen kijk alleen jij: een los, stil voorbeeld op de Mac. De tv loopt gewoon door en springt pas als je loslaat.
   Het voorbeeld heeft een eigen tekenaar (verborgen frame) met eigen films, anders zou de film op de tv mee verspringen. */
let voorA = null, voorC = null, voorB = null;
function voorKlaar() {
  if (voorA) return voorA.ok ? voorA.w.ZaalAnim : null;
  const f = document.createElement('iframe'); f.hidden = true; f.title = 'voorbeeld'; f.tabIndex = -1; document.body.append(f);
  const w = f.contentWindow, s = w.document.createElement('script'); voorA = { ok: false, w }; w.__animStil = true;
  s.onload = () => { voorA.ok = !!w.ZaalAnim; }; s.onerror = () => { f.remove(); voorA = null; }; s.src = new URL('anim.js', location.href).href; w.document.head.append(s); return null;
}
function zVoor(k, sec, d) {
  const b = !!k && !live.pauze; if (b) { voorKlaar(); voorB = { k, sec, d, id: S.zaal.t0, nu: Date.now(), sinds: voorB?.sinds || performance.now(), v: voorB?.v || false, vers: true }; } else voorB = null;
  $('.an-stage').classList.toggle('kijkt', b); anProg();
}
/* tekent het voorbeeld in het grote beeld; true = gedaan */
function voorDraw(x, c) {
  const q = voorB; if (!q) return false;
  if (S.zaal.scene !== q.k || S.zaal.t0 !== q.id) { zVoor(null); return false; }
  const A = voorKlaar(); if (!A) return false;
  if (!voorC || voorC.width !== c.width) { voorC = mk(c.width, c.height); q.vers = true; }
  if (q.vers) {
    ['feed', 'feed2', 'papaImg', 'kfImg'].forEach((n) => { A[n] = window.ZaalAnim[n]; });
    const z = S.zaal, t0 = q.nu - q.sec * 1000, vx = voorC.getContext('2d'); A.stil = q.nu; A.bezig = false;
    vx.save(); try { A.draw(vx, voorC.width, voorC.height, q.nu, { ...z, prev: '', t0, tx: null, ...(+z.mcT ? { mcT: Math.min(q.nu, z.mcT + t0 - z.t0) } : {}), vbH: 0 }); } catch (e) { console.warn(e); } vx.restore(); A.stil = 0;
    /* film nog onderweg naar deze plek: het vorige beeld even laten staan in plaats van te knipperen */
    if (A.bezig && performance.now() - q.sinds < 4000) { if (!q.v) return false; x.drawImage(q.v, 0, 0, c.width, c.height); return true; }
    if (!q.v || q.v.width !== c.width) q.v = mk(c.width, c.height); q.v.getContext('2d').drawImage(voorC, 0, 0); q.vers = A.bezig || Date.now() - q.nu < 1500 /* foto's en simulaties die net klaar zijn */; q.sinds = performance.now();
  }
  x.drawImage(q.v, 0, 0, c.width, c.height); return true;
}
Glas.spoel($('#anProg'), zSpoelbaar, zSpoel, zVoor);
$('#anProg').addEventListener('pointerenter', voorKlaar);
let anB = null;
function anDraw() {
  if (!anOn()) return;
  const c = $('#anC'), x = c.getContext('2d');
  /* scherp op het scherm van de Mac: het beeld net zo groot tekenen als het getoond wordt (retina meegeteld, max 1080p) */
  if (frameNo % 30 === 0) { const pw = Math.min(1920, Math.round((c.clientWidth || 1280) * (window.devicePixelRatio || 1) / 16) * 16); if (pw >= 640 && pw !== c.width) { c.width = pw; c.height = Math.round(pw * 9 / 16); } }
  /* de animatie één keer tekenen: jouw scherm en de tv krijgen allebei hetzelfde beeld */
  const tv = (live.outs || []).some((o) => o.zaal && !o.win.closed), bw = Math.min(bewBreed(), tv ? 1920 : c.width), bh = Math.round(bw * 9 / 16);
  if (!anB || anB.c.width !== bw || anB.c.height !== bh) { const q = mk(bw, bh); anB = { c: q, x: q.getContext('2d'), t: 0 }; }
  if (window.ZaalAnim) { const nu = Date.now(); anB.x.save(); try { ZaalAnim.draw(anB.x, bw, bh, nu, S.zaal); anB.t = nu; anB.licht = bewStand() > 1; if (live.soep) live.soep.mac.push(performance.now()); } catch (e) { console.warn(e); } anB.x.restore(); }
  if (voorDraw(x, c)) { /* alleen jij ziet dit */ }
  else { x.imageSmoothingQuality = 'high'; x.drawImage(anB.c, 0, 0, c.width, c.height); }
  if (frameNo % 8 === 0) { anInfo(); anTl(); }
  if (frameNo % 3 === 0) anProg();
  if (frameNo % (S.lite ? 12 : 6) === 0) anNxDraw();
}
/* tijdlijn: alle draaiboekpunten als blokjes; waar je nu bent licht rood op, het volgende groen */
function anTl() {
  const el = $('#anTl'); if (!el) return;
  const sig = DRAAIBOEK.map((p) => p.t).join('|');
  if (el.dataset.sig !== sig) {
    el.dataset.sig = sig; el.textContent = '';
    DRAAIBOEK.forEach((p, i) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.i = i; b.title = `${i + 1}. ${p.t}${p.z ? ' · animatie: ' + anScene(p.z) : ''}`; const n = document.createElement('span'); n.textContent = i + 1; const t = document.createElement('i'); t.textContent = p.t; b.append(n, t); el.append(b); });
    el.dataset.idx = '';
  }
  if (el.dataset.idx === String(DB_.idx)) return; el.dataset.idx = DB_.idx;
  /* daaronder groot en leesbaar: het vorige punt, waar je nu bent en wat er komt */
  { const n = DRAAIBOEK.length, van = clamp(DB_.idx - 1, 0, Math.max(0, n - 5));
    $('#anTlG').innerHTML = DRAAIBOEK.slice(van, van + 5).map((p, k) => { const i = van + k; return `<button type="button" data-i="${i}" class="${i < DB_.idx ? 'done' : i === DB_.idx ? 'now' : i === DB_.idx + 1 ? 'nx' : ''}"><b>${i + 1}</b><span>${esc(p.t)}</span></button>`; }).join(''); }
  [...el.children].forEach((b, i) => { b.className = i < DB_.idx ? 'done' : i === DB_.idx ? 'now' : i === DB_.idx + 1 ? 'nx' : ''; });
}
['#anTl', '#anTlG'].forEach((q) => $(q).addEventListener('click', (e) => { const b = e.target.closest('button[data-i]'); if (!b) return; const f = DB_.follow; DB_.follow = true; dbGo(+b.dataset.i); DB_.follow = f; anInfo(true); anTl(); }));
/* kijkje vooruit: de volgende animatie klein laten spelen (los van wat er naar buiten gaat) */
function anNxDraw() {
  const c = $('#anNxC'); if (!c || !window.ZaalAnim?.preview) return;
  const z = S.zaal, r = zNextOf(z.scene), verder = r && zHandOf(z.scene) && !zIsHidden(r.next), nx = DRAAIBOEK[DB_.idx + 1];
  const k = verder ? r.next : nx?.z || '', box = c.parentElement, x = c.getContext('2d'), now = Date.now();
  box.classList.toggle('none', !k);
  const lbl = k ? anScene(k) : nx ? 'geen animatie bij dit punt' : 'einde draaiboek';
  if ($('#anNxN').textContent !== lbl) $('#anNxN').textContent = lbl;
  if (!k) { x.fillStyle = '#111'; x.fillRect(0, 0, c.width, c.height); return; }
  if (box.dataset.k !== k) { box.dataset.k = k; box.dataset.t0 = now; }
  /* steeds het stuk van 1 tot 7 seconden herhalen: dan staat er altijd iets in beeld */
  const t0 = now - 1000 - ((now - +box.dataset.t0) % 6000);
  /* de plaats (en tekst/lotnummer) van het volgende draaiboekpunt, niet die van nu: anders toont Baek de kaart van Mestreech */
  const ov = !verder && nx ? { ...(nx.z === 'videobel' ? { vbFeest: vbFeestOf(DB_.idx + 1) } : {}), ...(nx.loc != null ? { loc: nx.loc } : {}), ...(nx.tx && nx.z === 'tekst' ? { text: nx.tx } : {}), ...(nx.tx && nx.z === 'loterij' ? { num: nx.tx.replace(/[^0-9]/g, '').slice(0, 6) } : {}) } : {};
  x.save(); try { ZaalAnim.preview(x, c.width, c.height, now, { ...S.zaal, ...ov, scene: k, prev: '', t0, tx: null, vrman: '', pman: '' }); } catch (e) { x.fillStyle = '#111'; x.fillRect(0, 0, c.width, c.height); } x.restore();
}
/* in 'alleen beeld': instellingen als uitschuifpaneel rechts (standaard op Uitvoer) */
$('#setBtn').addEventListener('click', () => {
  const on = !document.body.classList.contains('drawer');
  document.body.classList.toggle('drawer', on); $('#setBtn').classList.toggle('on', on);
  if (on && !$('.tab.on[data-tab="out"]') && !live.drawerUsed) $('.tab[data-tab="out"]').click();
  live.drawerUsed = true;
});
$('#mvPanelWin').addEventListener('click', openPanel);
function showPadHint(on) {
  const card = $('#mvHint');
  card.hidden = !on;
  if (on) { card.querySelector('.qr').innerHTML = qrSvg(ctlLink()); card.querySelector('code').textContent = ctlLink(); }
  $('#padBtn').classList.toggle('on', on);
}
$('#padBtn').addEventListener('click', () => showPadHint($('#mvHint').hidden));
$('#mvHintClose').addEventListener('click', () => { live.ctlSeen = true; showPadHint(false); });
try { document.body.classList.toggle('regieweg', localStorage.getItem('regiebank-regie') !== '1'); } catch (e) { document.body.classList.add('regieweg'); }
try { const v = regieWeg() ? 'an' : localStorage.getItem('regiebank-view'); if (v === 'mv') setTimeout(() => setMvOnly(true), 0); else if (v === 'an') setTimeout(() => setAnOnly(true), 0); } catch (e) { /* */ }
$('#rplBtn').addEventListener('click', () => act('replay'));
$('#winBtn').addEventListener('click', () => openWin());
$('#fsClose').addEventListener('click', closeFs);

/* ================= UI: tabs ================= */
const paneOn = (id) => $('#pane-' + id).classList.contains('on');
$$('.tab').forEach((t) => t.addEventListener('click', () => {
  $$('.tab').forEach((x) => x.classList.toggle('on', x === t));
  $$('.pane').forEach((p) => p.classList.toggle('on', p.id === 'pane-' + t.dataset.tab));
  ({ audio: renderAudio, out: renderOut, macros: renderMacros, scenes: renderScenes, keys: renderKeysPane, dir: renderDir, kb: renderKbPane })[t.dataset.tab]?.();
}));
const typing = (sel) => document.activeElement?.closest?.(sel) && document.activeElement.matches('input[type=text], input:not([type])');

/* ================= UI: media pool ================= */
const mb = (n) => (n > 1e9 ? `${(n / 1e9).toFixed(1)} GB` : n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.round(n / 1e3)} kB`);
function renderMediaPool() {
  $('#mediaPool').innerHTML = `<div class="card"><h3>Media pool <span class="note" style="margin-left:auto">${live.media.length} bestand${live.media.length === 1 ? '' : 'en'}</span></h3>
    <div class="row"><span class="sbtn file">Toevoegen<input type="file" accept="video/*,image/*" multiple data-mp="add"></span></div>
    ${live.media.map((m) => `<div class="row mrow"><span class="mk">${m.kind === 'video' ? 'VID' : 'IMG'}</span><span class="mname">${esc(m.name)}</span><span class="note">${mb(m.size)}</span><button class="sbtn x" data-del="${esc(m.id)}" aria-label="Verwijder">✕</button></div>`).join('')}
  </div>`;
}
$('#mediaPool').addEventListener('change', async (e) => {
  if (e.target.dataset.mp !== 'add') return;
  for (const f of e.target.files) await addMedia(f);
  renderInputs(); if (paneOn('keys')) renderKeysPane();
});
$('#mediaPool').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-del]'); if (!b) return;
  if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Zeker?'; setTimeout(() => { if (b.isConnected) { b.dataset.sure = ''; b.textContent = '✕'; } }, 2500); return; }
  await DB.del('media', b.dataset.del).catch(() => {});
  await refreshMedia(); renderInputs();
});

/* ================= UI: inputs pane ================= */
function mediaSel(kind, cur, f = 'media', none = '') {
  const items = live.media.filter((m) => m.kind === kind);
  return `<select data-f="${f}"><option value="">${none || (items.length ? 'Kies uit media pool…' : 'Media pool is leeg')}</option>${items.map((m) => `<option value="${esc(m.id)}" ${cur === m.id ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select>`;
}
function fitSel(inp) {
  return `<select data-f="fit" style="flex:0 1 120px">${[['cover', 'Vullen'], ['contain', 'Passend'], ['fill', 'Uitrekken']].map(([k, n]) => `<option value="${k}" ${inp.fit === k ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
}
const mediaName = (id) => live.media.find((m) => m.id === id)?.name || 'Ontbrekend bestand';
function inputCard(inp, i) {
  const s = live.src[i];
  const typeSel = `<select data-f="type">${Object.entries(TYPES).map(([k, n]) => `<option value="${k}" ${inp.type === k ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
  let extra = '';
  if (inp.type === 'camera') {
    const cams = live.devices.filter((d) => d.kind === 'videoinput');
    extra = `<div class="row"><label>Apparaat</label><select data-f="deviceId"><option value="">Voorcamera (standaard)</option>${cams.map((d, k) => `<option value="${esc(d.deviceId)}" ${inp.deviceId === d.deviceId ? 'selected' : ''}>${esc(d.label || 'Camera ' + (k + 1))}${skipBuiltin() && isBuiltinCam(d) ? ' (uit)' : ''}</option>`).join('')}</select></div>
      <div class="row"><label>Beeld</label>${fitSel(inp)}<button class="sbtn ${inp.mirror ? 'on' : ''}" data-act="mirror">Spiegel</button><button class="sbtn" data-act="restart">Herstart</button></div>`;
  } else if (inp.type === 'remote') {
    const link = camLink(i), connected = s?.stream && !s.status;
    extra = `<div class="remote"><div class="qr">${qrSvg(link)}</div><div class="rinfo">
      <p class="note">${connected ? '<span class="ok">● Verbonden</span>' : 'iPhone: scan de QR-code. Laptop: open de link hieronder en kies Camera of Deel scherm. Je krijgt hier de vraag om hem toe te staan.'}</p>
      <p class="note mono">Regie ${esc(room)} · ingang ${i + 1}</p>
      ${connected ? '' : `<p class="note mono linktxt">${esc(link)}</p>`}
      <div class="row"><button class="sbtn" data-act="copy">Kopieer link</button><button class="sbtn" data-act="reconnect">Opnieuw</button>${live.pcs[i] ? '<button class="sbtn" data-act="camrestart" title="De iPhone zet zijn camera en verbinding opnieuw op">↻ Herstart iPhone</button>' : ''}<button class="sbtn" data-act="offpair" title="Koppelen via QR-codes, werkt ook zonder internet">📶 Zonder internet</button></div></div></div>
      ${connected ? `<div class="cqbox" data-cq="${i}">${cqHtml(i)}</div>` : ''}
      <div class="row"><label>Beeld</label>${fitSel(inp)}<button class="sbtn ${inp.mirror ? 'on' : ''}" data-act="mirror">Spiegel</button></div>`;
  } else if (inp.type === 'screen') {
    extra = `<div class="row"><button class="sbtn on" data-act="pickscreen">${s?.stream ? 'Ander venster' : 'Kies venster'}</button>${fitSel(inp)}</div>
      <p class="note">Kies het PowerPoint-, Keynote- of browservenster. Start de diavoorstelling in een venster (PowerPoint: Diavoorstelling › Instellen › Bladeren door een persoon (venster)) zodat je je Mac-scherm vrij houdt.</p>`;
  } else if (inp.type === 'video') {
    extra = `<div class="row">${mediaSel('video', inp.mediaId)}<span class="sbtn file">Nieuw<input type="file" accept="video/*" data-f="file"></span></div>
      ${s?.el ? `<div class="row"><button class="sbtn" data-act="play">Afspelen</button><button class="sbtn" data-act="pause">Pauze</button><button class="sbtn" data-act="rewind">Naar begin</button></div>` : ''}
      <div class="row"><button class="sbtn ${inp.loop ? 'on' : ''}" data-act="loop">Herhalen</button><button class="sbtn ${inp.startOnAir ? 'on' : ''}" data-act="soa">Start bij live</button>${fitSel(inp)}</div>`;
  } else if (inp.type === 'playlist') {
    const list = inp.list || [];
    extra = `<ol class="steps plist">${list.map((id, k) => `<li class="${s?.idx === k ? 'cur' : ''}"><span>${esc(mediaName(id))}</span><span><button class="sbtn x" data-plgo="${k}" aria-label="Speel deze">▶</button><button class="sbtn x" data-pldel="${k}" aria-label="Verwijder">✕</button></span></li>`).join('') || '<li class="note">Voeg clips toe uit de media pool</li>'}</ol>
      <div class="row">${mediaSel('video', '', 'pladd')}<span class="sbtn file">Nieuw<input type="file" accept="video/*" multiple data-f="plfile"></span></div>
      <div class="row"><button class="sbtn" data-act="plprev">Vorige</button><button class="sbtn" data-act="play">Afspelen</button><button class="sbtn" data-act="pause">Pauze</button><button class="sbtn" data-act="plnext">Volgende</button></div>
      <div class="row"><button class="sbtn ${inp.loop ? 'on' : ''}" data-act="loop">Lijst herhalen</button><button class="sbtn ${inp.startOnAir ? 'on' : ''}" data-act="soa">Start bij live</button>${fitSel(inp)}</div>`;
  } else if (inp.type === 'image') {
    extra = `<div class="row">${mediaSel('image', inp.mediaId)}<span class="sbtn file">Nieuw<input type="file" accept="image/*" data-f="file"></span></div><div class="row"><label>Beeld</label>${fitSel(inp)}</div>`;
  } else if (inp.type === 'vak') {
    const srcs = S.inputs.map((x, k) => [x, k]).filter(([x, k]) => k !== i && MEDIA_TYPES.includes(x.type));
    extra = `<div class="row"><label>Van ingang</label><select data-f="vfrom"><option value="">Kies…</option>${srcs.map(([x, k]) => `<option value="${k}" ${inp.from === k ? 'selected' : ''}>${k + 1}  ${esc(x.name)}</option>`).join('')}</select></div>
      <div class="row"><label>Vakje</label>${VAKKEN.map((n, q) => `<button class="sbtn ${(inp.q | 0) === q ? 'on' : ''}" data-vq="${q}" title="${n}">${['◰', '◳', '◱', '◲'][q]} ${n}</button>`).join('')}</div>
      <div class="row"><label>Rand weg</label><input type="range" min="0" max="0.1" step="0.005" value="${+inp.trim || 0}" data-f="vtrim"><span class="val">${Math.round((+inp.trim || 0) * 100)}%</span></div>
      <p class="note">Laat een stukje van een ander beeld zien. Handig met een HDMI quad-multiviewer: 4 camera's in één beeld, via één capture-stick. Heeft de multiviewer zwarte randjes of tekst in de vakjes, schuif dan <b>Rand weg</b> op.</p>`;
  } else if (inp.type === 'color') {
    extra = `<div class="row"><label>Kleur</label><input type="color" data-f="color" value="${esc(inp.color)}"></div>`;
  }
  if (GD_TYPES.includes(inp.type)) extra += `<div class="gdbox" data-gd="${i}">${gdHtml(i)}</div>`;
  if (MEDIA_TYPES.includes(inp.type) && inp.type !== 'image' && inp.type !== 'vak') extra += `<div class="row"><button class="sbtn" data-act="split4" title="Voor een quad-multiviewer: maakt 4 nieuwe ingangen, één per vakje">⊞ Opsplitsen in 4 vakjes</button></div>`;
  if (isMed(inp)) {
    const z = live.zt[i] || zoomOf(i), saving = live.pzSave === i;
    extra += `<div class="row"><label>Zoom</label><input type="range" min="1" max="4" step="0.05" value="${z.z}" data-z="z"><span class="val">${z.z.toFixed(1)}×</span></div>
      ${z.z > 1.01 ? `<div class="row"><label>Positie</label><input type="range" min="0" max="1" step="0.01" value="${z.x}" data-z="x" aria-label="Links-rechts"><input type="range" min="0" max="1" step="0.01" value="${z.y}" data-z="y" aria-label="Boven-onder"></div>` : ''}
      <div class="row"><label>Presets</label>${[0, 1, 2, 3].map((k) => `<button class="sbtn ${inp.ptz?.[k] ? 'set' : ''}" data-pz="${k}">P${k + 1}</button>`).join('')}<button class="sbtn ${saving ? 'on' : ''}" data-act="pzsave">${saving ? 'Kies vak' : 'Bewaar'}</button><button class="sbtn" data-act="pzreset">Heel</button></div>${inp.type !== 'image' ? `<div class="row"><button class="sbtn ${vcShots(i).length ? 'on' : ''}" data-act="vcam">🎥 Virtuele cameraman${vcShots(i).length ? ` (${vcShots(i).length} shots)` : ''}</button></div>` : ''}`;
  }
  if (inp.type === 'remote' && s?.stream) {
    extra += `<div class="row talk">${SAY_QUICK.map((q) => `<button class="sbtn" data-say="${esc(q)}">${esc(q)}</button>`).join('')}</div>
      <div class="row"><input type="text" maxlength="80" data-f="saytxt" placeholder="Bericht aan cameraman" aria-label="Bericht"><button class="sbtn" data-act="say">Stuur</button></div>`;
  }
  const st = s?.status ? `<p class="note warn">${esc(s.status)}</p>` : '';
  const rv = srcReady(i), rw = rv?.videoWidth, rh = rv?.videoHeight;
  if (rw && (inp.type === 'camera' || inp.type === 'vak')) { const vw = inp.type === 'vak' ? rw / 2 : rw, vh = inp.type === 'vak' ? rh / 2 : rh;
    extra += `<p class="note ${vh < 540 || (inp.type === 'camera' && rh < 1080) ? 'warn' : ''}">Ontvangt ${Math.round(vw)}×${Math.round(vh)}${inp.type === 'camera' && rh < 1080 ? ' · lager dan Full HD: zet het apparaat dat beeld stuurt op 1920×1080 en klik Herstart' : ''}</p>`; }
  return `<div class="card" data-i="${i}"><h3><span class="num" data-i="${i}">${i + 1}</span>${esc(TYPES[inp.type])}</h3>
    <div class="row"><label>Naam</label><input type="text" maxlength="16" data-f="name" value="${esc(inp.name)}"></div>
    <div class="row"><label>Bron</label>${typeSel}</div>${extra}${st}</div>`;
}
/* ---------- kabel-camera's: alles wat via USB/HDMI-capture/iPhone-kabel aan de Mac hangt ---------- */
const camLabel = (d, k) => (d.label || `Camera ${k + 1}`).replace(/\s*\([0-9a-f]{4}:[0-9a-f]{4}\)\s*$/i, '').replace(/^(FaceTime HD Camera|FaceTime HD-camera).*$/i, 'Mac-camera').slice(0, 18);
async function addAllCams() {
  try { const s = await navigator.mediaDevices.getUserMedia({ video: true }); s.getTracks().forEach((t) => t.stop()); } catch (e) { toast('Geen toegang tot de camera\'s: sta camera toe in de browser'); return; }
  await listDevices();
  const cams = live.devices.filter((d) => d.kind === 'videoinput' && !(skipBuiltin() && isBuiltinCam(d)));
  if (!cams.length) { toast(skipBuiltin() ? 'Geen kabel-camera\'s gevonden (de Mac-camera staat uit): sluit ze aan met een kabel' : 'Geen camera\'s gevonden: sluit ze aan met een kabel'); return; }
  S.inputs.forEach((x) => { if (x.type === 'camera' && !x.deviceId) x.deviceId = cams[0].deviceId; });
  const used = new Set(S.inputs.filter((x) => x.type === 'camera').map((x) => x.deviceId));
  const added = [];
  for (const [k, d] of cams.entries()) {
    if (used.has(d.deviceId)) continue;
    const i = S.inputs.findIndex((x) => x.type === 'none' || (x.type === 'remote' && !live.pcs[x.i]));
    if (i < 0) { toast('Alle 8 ingangen zijn bezet'); break; }
    const inp = S.inputs[i];
    inp.type = 'camera'; inp.deviceId = d.deviceId; inp.mediaId = ''; inp.name = camLabel(d, k);
    used.add(d.deviceId); added.push(i);
  }
  save(); renderAll();
  for (const i of added) { await startCamera(i).catch(() => {}); await new Promise((r) => setTimeout(r, 400)); }
  renderAll();
  const failed = added.filter((i) => !live.src[i]?.stream);
  toast(added.length ? `${added.length} kabel-camera${added.length > 1 ? '\'s' : ''} toegevoegd${failed.length ? ` (${failed.length} startte niet${RBSignal.webkit ? ': Safari opent soms maar één camera tegelijk, gebruik dan Chrome' : ''})` : ''}` : 'Alle aangesloten camera\'s staan er al in');
}
function renderCableBar() {
  const n = (live.devices || []).filter((d) => d.kind === 'videoinput').length;
  $('#cableBar').innerHTML = `<div class="card"><h3>Kabel-camera's (geen wifi nodig)</h3>
    <div class="row"><button class="sbtn on" data-cable="add">Alle aangesloten camera's toevoegen</button><span class="note">${n ? `${n} gevonden` : ''}</span></div>
    <p class="note">USB-webcam, HDMI-naar-USB-capturestick (voor echte camera's, GoPro, spelcomputer) of iPhone met kabel. Meerdere tegelijk via een USB-hub.</p></div>`;
}
$('#cableBar').addEventListener('click', (e) => { if (e.target.closest('[data-cable="add"]')) addAllCams(); });
/* quad-multiviewer: 4 lege (of test-)ingangen worden de 4 vakjes van ingang i */
function split4(i) {
  const have = S.inputs.map((x, k) => [x, k]).filter(([x]) => x.type === 'vak' && x.from === i).map(([, k]) => k);
  const free = S.inputs.map((x, k) => [x, k]).filter(([x, k]) => k !== i && !have.includes(k) && ['none', 'bars', 'demo'].includes(x.type)).sort((a, b) => (a[0].type === 'none' ? 0 : 1) - (b[0].type === 'none' ? 0 : 1)).map(([, k]) => k);
  const need = [0, 1, 2, 3].filter((q) => !have.some((k) => (S.inputs[k].q | 0) === q));
  if (!need.length) { toast('Deze ingang is al opgesplitst'); return; }
  if (free.length < need.length) { toast(`Maak eerst ${need.length - free.length} ingang${need.length - free.length > 1 ? 'en' : ''} leeg (Bron: Leeg)`); return; }
  const base = (S.inputs[i].name || 'Multi').slice(0, 10);
  need.forEach((q, n) => { const k = free[n], x = S.inputs[k]; stopSource(k); Object.assign(x, { type: 'vak', from: i, q, trim: 0, mediaId: '', name: `${base} ${q + 1}` }); live.src[k] = {}; });
  logEv(`Ingang ${i + 1} opgesplitst in 4 vakjes`); toast(`4 vakjes gemaakt: ingang ${need.map((q, n) => free[n] + 1).join(', ')}. Geef ze een naam, bv. PTZ 1`);
  save(); renderAll();
}
function renderInputs() {
  renderCableBar();
  if (typing('#inputList')) { renderBuses(); return; }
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
  if (f === 'vfrom') { inp.from = e.target.value === '' ? -1 : +e.target.value; renderAll(); }
  if (f === 'vtrim') { inp.trim = +e.target.value; renderInputs(); }
  if (f === 'color') inp.color = e.target.value;
  if (f === 'media') { await attachMedia(i, e.target.value); renderAll(); }
  if (f === 'pladd' && e.target.value) { inp.list = [...(inp.list || []), e.target.value]; if (!live.src[i]?.url) await playlistStart(i, inp.list.length - 1); renderInputs(); }
  if (f === 'plfile') {
    for (const file of e.target.files) { const m = await addMedia(file); if (m?.id) inp.list = [...(inp.list || []), m.id]; }
    if (!live.src[i]?.url) await playlistStart(i, 0);
    renderInputs();
  }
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
  const zf = e.target.dataset.z;
  if (zf) {
    live.zt[i] = null; const z = { ...zoomOf(i) }; z[zf] = +e.target.value; live.zoom[i] = z;
    if (zf === 'z') { e.target.nextElementSibling.textContent = `${z.z.toFixed(1)}×`; if ((z.z > 1.01) !== !!card.querySelector('[data-z="x"]')) renderInputs(); }
  }
  if (e.target.dataset.f === 'color') S.inputs[i].color = e.target.value;
});
inputList.addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const i = +b.closest('.card').dataset.i, inp = S.inputs[i], s = live.src[i], el = s?.el;
  if (b.dataset.plgo !== undefined) { await playlistStart(i, +b.dataset.plgo); return; }
  if (b.dataset.vq !== undefined) { inp.q = +b.dataset.vq; save(); renderAll(); return; }
  if (b.dataset.act === 'split4') { split4(i); return; }
  if (b.dataset.say) { say(i, b.dataset.say); return; }
  if (b.dataset.cqq) { cqSet(i, b.dataset.cqq); return; }
  if (b.dataset.cqd) { const e2 = live.pcs[i]; if (e2) live.sig?.send({ type: 'camset', to: e2.cid, dark: +b.dataset.cqd }); if (CQ[i]?.cam) CQ[i].cam.dk = b.dataset.cqd === '1'; cqPaint(i); return; }
  if (b.dataset.gd) { gdAct(i, b.dataset.gd); return; }
  if (b.dataset.cql) { cqLens(i, +b.dataset.cql); return; }
  if (b.dataset.pz !== undefined) {
    const k = +b.dataset.pz;
    if (live.pzSave === i) { inp.ptz[k] = { ...(live.zt[i] || zoomOf(i)) }; live.pzSave = null; toast(`Preset P${k + 1} bewaard`); save(); }
    else act('ptz', `${i}:${k}`);
    renderInputs(); return;
  }
  if (b.dataset.pldel !== undefined) {
    const k = +b.dataset.pldel; inp.list.splice(k, 1);
    if (s?.pl && s.idx === k) await playlistStart(i, k); else if (s?.pl && s.idx > k) s.idx--;
    renderInputs(); save(); return;
  }
  const a = b.dataset.act; if (!a) return;
  if (a === 'pzsave') { live.pzSave = live.pzSave === i ? null : i; renderInputs(); return; }
  if (a === 'pzreset') { act('ptz', `${i}:-1`); setTimeout(renderInputs, 50); return; }
  if (a === 'vcam') { vcOpen(i); return; }
  if (a === 'say') { const f = b.closest('.card').querySelector('[data-f="saytxt"]'); say(i, f.value); f.value = ''; return; }
  if (a === 'pickscreen') { startScreen(i); return; }
  if (a === 'mirror') inp.mirror = !inp.mirror;
  if (a === 'restart') startCamera(i);
  if (a === 'camrestart') { camRestart(i); return; }
  if (a === 'offpair') { offOpen('cam', i); return; }
  if (a === 'reconnect') { stopSource(i); live.src[i] = { status: 'Wacht op iPhone…' }; requestRemote(i); renderInputs(); }
  if (a === 'copy') { try { await navigator.clipboard.writeText(camLink(i)); toast('Link gekopieerd'); } catch (err) { toast(camLink(i)); } }
  if (a === 'play') el?.play().catch(() => {});
  if (a === 'pause') el?.pause();
  if (a === 'rewind' && el) el.currentTime = 0;
  if (a === 'plprev') playlistStart(i, (s?.idx || 0) - 1);
  if (a === 'plnext') playlistStart(i, (s?.idx || 0) + 1);
  if (a === 'loop') { inp.loop = !inp.loop; if (el && inp.type === 'video') el.loop = inp.loop; }
  if (a === 'soa') inp.startOnAir = !inp.startOnAir;
  if (['mirror', 'loop', 'soa'].includes(a)) { b.classList.toggle('on'); save(); }
});

/* ================= UI: audio pane ================= */
const dbTxt = (v) => (v <= -60 ? '−∞' : (v > 0 ? '+' : '') + v + ' dB');
function eqBlock(c) {
  const eq = c.eq || defEq();
  const r = (f, n) => `<div class="row"><label>${n}</label><input type="range" min="-12" max="12" step="1" value="${eq[f]}" data-eq="${f}"><span class="val">${(eq[f] > 0 ? '+' : '') + eq[f]} dB</span></div>`;
  return `<div class="eq"><div class="row"><button class="sbtn ${eq.hp ? 'on' : ''}" data-eqt="hp">Laag-cut</button><button class="sbtn ${eq.comp ? 'on' : ''}" data-eqt="comp">Compressor</button></div>${r('low', 'Laag')}${r('mid', 'Midden')}${r('high', 'Hoog')}
    <div class="row"><label>Vertraging</label><input type="range" min="0" max="500" step="10" value="${c.delay || 0}" data-a="delay"><span class="val">${c.delay || 0} ms</span></div></div>`;
}
function chCard(id, name, c, opts = {}) {
  return `<div class="card" data-ch="${id}"><h3>${esc(name)}</h3>
    ${opts.top || ''}
    <div class="row"><input type="range" min="-60" max="10" step="1" value="${c.db}" data-a="db" aria-label="Volume ${esc(name)}"><span class="val">${dbTxt(c.db)}</span></div>
    <div class="meter"><i data-ch="${id}"></i></div>
    <div class="row"><button class="sbtn red ${c.mute ? 'on' : ''}" data-a="mute">Dempen</button>${opts.afv ? `<button class="sbtn ${c.afv ? 'on' : ''}" data-a="afv" title="Audio volgt video">Volgt beeld</button>` : ''}<button class="sbtn ${live.eqOpen?.[id] ? 'on' : ''}" data-a="eqo">EQ / sync</button></div>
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
  h += `<p class="note">Loopt het geluid van een iPhone voor of achter op het beeld? Stel bij "EQ / sync" de vertraging in.</p>`;
  $('#audioList').innerHTML = h;
}
const audioList = $('#audioList');
const chState = (id) => (id === 'mic' ? S.audio.mic : id === 'master' ? null : S.audio.ch[id]);
audioList.addEventListener('input', (e) => {
  const id = e.target.closest('.card')?.dataset.ch, v = +e.target.value;
  if (e.target.dataset.a === 'db') {
    if (id === 'master') S.audio.master = v; else chState(id).db = v;
    e.target.nextElementSibling.textContent = dbTxt(v);
  } else if (e.target.dataset.a === 'delay') {
    chState(id).delay = v; e.target.nextElementSibling.textContent = `${v} ms`;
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
const FMT = { pct: (v) => Math.round(v * 100) + '%', int: (v) => Math.round(v * 100), px: (v) => v + ' px', raw: (v) => v };
function rng(f, lbl, min, max, step, val, fmt) {
  return `<div class="row"><label>${lbl}</label><input type="range" data-f="${f}" min="${min}" max="${max}" step="${step}" value="${val}" data-fmt="${fmt}"><span class="val">${FMT[fmt](val)}</span></div>`;
}
const txt = (f, lbl, val, max = 60) => `<div class="row"><label>${lbl}</label><input type="text" data-f="${f}" maxlength="${max}" value="${esc(val)}"></div>`;
const onBtn = (k) => `<button class="sbtn red ${S[k].on ? 'on' : ''}" data-onair="${k}" style="margin-left:auto">${S[k].on ? 'LIVE' : 'Uit'}</button>`;
const inSel = (f, cur, attr = 'data-f') => `<select ${attr}="${f}">${S.inputs.map((x, i) => `<option value="${i}" ${cur === i ? 'selected' : ''}>${i + 1}  ${esc(x.name)}</option>`).join('')}</select>`;
function renderKeysPane() {
  if (typing('#keyForm') || document.querySelector('#keyForm .zpend') || document.activeElement?.matches?.('#keyForm [data-prt]')) return;
  const k = S.key, d1 = S.dsk1, d2 = S.dsk2, tr = S.trans, ss = S.ss, tk = S.ticker, pr = S.pres, ct = S.count, bb = S.brb;
  const nBox = SS_LAYOUTS[ss.layout].length;
  $('#keyForm').innerHTML = `${dbCard()}
  <div class="card" data-g="pres"><h3>Presentatie ${onBtn('pres')}</h3>
    <div class="row"><label>Bron</label><button class="sbtn ${pr.src === 'file' ? 'on' : ''}" data-psrc="file">Bestand</button><button class="sbtn ${typeof pr.src === 'number' ? 'on' : ''}" data-psrc="live">PowerPoint live (exact)</button></div>
    ${typeof pr.src === 'number' ? `<p class="note">${live.src[pr.src]?.stream ? '<span class="ok">● PowerPoint-venster verbonden</span> (ingang ' + (pr.src + 1) + ')' : 'Nog geen venster gekozen'}. Dit is je echte PowerPoint: lettertypes, animaties, overgangen en video's precies zoals jij ze gemaakt hebt.</p>
    <p class="note"><b>Zo doe je het:</b> open je .pptx in PowerPoint, kies <b>Diavoorstelling › Diavoorstelling instellen › Bladeren door een persoon (venster)</b> en start de voorstelling. Klik hier op <b>Kies venster</b> en kies het PowerPoint-venster. Bladeren doe je in PowerPoint (klik erin, of gebruik je clicker).</p>
    <div class="row"><button class="sbtn on" data-psrc="pick">${live.src[pr.src]?.stream ? 'Ander venster' : 'Kies venster'}</button></div>` : `
    <div class="row"><span class="sbtn file on">Presentatie laden<input type="file" accept=".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation,.pdf,application/pdf,image/*,.ppt,.key,.odp" multiple data-f="presfile"></span><span class="note">${live.slides.length ? `${esc(pr.name || 'Presentatie')} · dia ${pr.idx + 1} van ${live.slides.length}` : 'Nog niets geladen'}</span></div>
    ${live.presMsg === 'ppt' ? `<p class="note warn">Dit is een oud PowerPoint-bestand (.ppt) of Keynote. Bewaar hem als <b>.pptx</b> (PowerPoint: Bestand › Bewaar als › PowerPoint-presentatie; Keynote: Archief › Exporteer naar › PowerPoint) of als PDF, en laad hem opnieuw.</p>` : live.presMsg ? `<p class="note">${esc(live.presMsg)}</p>` : ''}
    ${live.slides.length ? `<div class="row"><button class="sbtn big2" data-pgo="prev">◀ Vorige</button><button class="sbtn big2" data-pgo="next">Volgende ▶</button></div>
    <div class="slides">${live.slides.map((sl, k) => `<button class="slide ${k === pr.idx ? 'on' : ''}" data-pgo="${k}" title="Dia ${k + 1}"><img alt="" src="${sl.url || (sl.url = URL.createObjectURL(sl.blob))}"><span>${k + 1}</span></button>`).join('')}</div>
    <p class="note">Ziet een dia er anders uit dan in PowerPoint (lettertype, effect)? Laad dan de PDF-versie (Bestand › Exporteren › PDF) voor een exacte kopie, of zet een ingang op <b>Scherm / venster</b> voor PowerPoint live met animaties.</p>` : '<p class="note">Kies je PowerPoint (.pptx), een PDF of een reeks afbeeldingen. Bladeren kan met de knoppen, de pijltjestoetsen, [ en ], of een presentatieclicker.</p>'}
    `}
    <div class="row"><label>Plaats</label><button class="sbtn ${pr.mode === 'full' ? 'on' : ''}" data-pmode="full">Volledig beeld</button><button class="sbtn ${pr.mode === 'side' ? 'on' : ''}" data-pmode="side">Groot rechts</button><button class="sbtn ${pr.mode === 'pip' ? 'on' : ''}" data-pmode="pip">Klein</button></div>
  </div>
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
    <div class="people">${(fixPeople(), d1.people).map((p, i) => `<div class="row person ${i === d1.cur ? 'cur' : ''}">
      <button class="sbtn ${i === d1.cur ? 'on' : ''}" data-person="${i}" title="Deze presentator kiezen">${i + 1}</button>
      <input type="text" data-pp="${i}" data-pk="name" maxlength="40" value="${esc(p.name)}" placeholder="Naam" aria-label="Naam ${i + 1}">
      <input type="text" data-pp="${i}" data-pk="sub" maxlength="60" value="${esc(p.sub)}" placeholder="Functie" aria-label="Functie ${i + 1}">
      <button class="sbtn ${i === d1.cur && d1.on ? 'live' : ''}" data-plive="${i}" title="Kiezen en meteen in beeld">LIVE</button>
      <button class="sbtn ${i === d1.cur2 ? 'on' : ''}" data-p2="${i}" title="Als tweede naam erbij (rechts naast de eerste). Nog eens = weer weg" ${i === d1.cur ? 'disabled' : ''}>+2</button>
      ${d1.people.length > 1 ? `<button class="sbtn" data-pdel="${i}" title="Verwijderen" aria-label="Presentator ${i + 1} verwijderen">×</button>` : ''}
    </div>`).join('')}</div>
    <div class="row"><button class="sbtn" data-padd>+ Presentator</button></div>
    <div class="row"><label>Plaats</label>${[['left', 'Links'], ['center', 'Midden'], ['right', 'Rechts']].map(([v, n]) => `<button class="sbtn ${d1.pos === v ? 'on' : ''}" data-tpos="${v}">${n}</button>`).join('')}<input type="color" data-f="accent" value="${esc(d1.accent)}" aria-label="Accentkleur"></div>
    <div class="row"><label>Huisstijl</label>${[['baek', 'Baek (rood, logo)'], ['klassiek', 'Klassiek (zwart)']].map(([v, n]) => `<button class="sbtn ${(d1.gs || 'baek') === v ? 'on' : ''}" data-gs="${v}">${n}</button>`).join('')}<button class="sbtn ${d1.gsnd !== '0' ? 'on' : ''}" data-gsnd="1" title="Woesj + belletje als een balk in of uit beeld gaat">🔔 Geluidje</button></div>
    <div class="row"><label>Vanzelf weg</label>${[[4, '4 s'], [6, '6 s'], [8, '8 s'], [12, '12 s'], [0, 'Blijft staan']].map(([v, n]) => `<button class="sbtn ${dskOutSec() === v ? 'on' : ''}" data-dsko="${v}" title="${v ? `De naambalk gaat na ${v} seconden vanzelf uit beeld (zoals op tv)` : 'De naambalk blijft staan tot je hem zelf weghaalt'}">${n}</button>`).join('')}</div>
    <p class="note">Huisstijl geldt voor álle balkjes: naambalk, ticker, aftelklok en pauzescherm komen op dezelfde manier in beeld (logo ploft, balk veegt open), met hetzelfde geluidje.</p>
  </div>
  <div class="card" data-g="dsk2"><h3>Logo ${onBtn('dsk2')}</h3>
    <div class="row">${mediaSel('image', d2.mediaId, 'logomedia', 'Baeker Pottentaote (standaard)')}<span class="sbtn file">Nieuw<input type="file" accept="image/*" data-f="logo"></span></div>
    <div class="row"><label>Hoek</label>${[['tl', 'LB'], ['tr', 'RB'], ['bl', 'LO'], ['br', 'RO']].map(([v, n]) => `<button class="sbtn ${d2.corner === v ? 'on' : ''}" data-corner="${v}">${n}</button>`).join('')}</div>
    ${rng('size', 'Grootte', 0.05, 0.4, 0.01, d2.size, 'pct')}${rng('opacity', 'Dekking', 0.1, 1, 0.05, d2.opacity, 'pct')}
  </div>
  <div class="card" data-g="ticker"><h3>Lichtkrant ${onBtn('ticker')}</h3>
    ${txt('text', 'Tekst', tk.text, 300)}${rng('speed', 'Snelheid', 30, 300, 10, tk.speed, 'raw')}
    <div class="row"><label>Accent</label><input type="color" data-f="bg" value="${esc(tk.bg)}"></div>
  </div>
  <div class="card" data-g="count"><h3>Aftelklok ${onBtn('count')}</h3>
    ${txt('label', 'Tekst', ct.label, 40)}${rng('mins', 'Minuten', 1, 120, 1, ct.mins, 'raw')}
    <div class="row"><button class="sbtn ${ct.running ? 'on' : ''}" data-ct="start">Start</button><button class="sbtn" data-ct="pause">Pauze</button><button class="sbtn" data-ct="reset">Reset</button><span class="val mono" id="ctView" style="width:auto;margin-left:auto"></span></div>
  </div>
  ${zaalCard()}
  ${myCard()}
  <div class="card" data-g="brb"><h3>Pauzescherm ${onBtn('brb')}</h3>
    ${txt('title', 'Titel', bb.title, 40)}${txt('sub', 'Ondertitel', bb.sub, 80)}
    <div class="row"><label>Achtergrond</label><input type="color" data-f="bg" value="${esc(bb.bg)}"></div>
  </div>
  <div class="card" data-g="trans"><h3>Overgang</h3>
    ${tr.style === 'wipe' ? `<div class="row"><label>Patroon</label>${[['h', 'Horizontaal'], ['v', 'Verticaal'], ['circle', 'Cirkel'], ['diamond', 'Ruit'], ['barn', 'Deur'], ['box', 'Kader']].map(([v, n]) => `<button class="sbtn ${tr.wipe === v ? 'on' : ''}" data-wipe="${v}">${n}</button>`).join('')}</div>
      ${rng('soft', 'Zachte rand', 0, 300, 5, tr.soft || 0, 'px')}
      ${rng('bw', 'Kader', 0, 60, 1, tr.bw || 0, 'px')}
      ${(tr.bw || 0) > 0 ? `<div class="row"><label>Kaderkleur</label><input type="color" data-f="bc" value="${esc(tr.bc || '#ffffff')}"></div>` : ''}
      ${!live.gl && (tr.soft || 0) > 0 ? '<p class="note warn">Zachte rand werkt alleen met de grafische chip aan (Instellingen).</p>' : ''}` : ''}
    ${tr.style === 'dve' ? `<div class="row"><label>Beweging</label>${DVES.map(([v, n]) => `<button class="sbtn ${(tr.dve || 'slide') === v ? 'on' : ''}" data-dve="${v}">${n}</button>`).join('')}</div>` : ''}
    ${tr.style === 'push' || (tr.style === 'dve' && ['slide', 'swoosh'].includes(tr.dve || 'slide')) ? `<div class="row"><label>Richting</label>${[['l', '← Links'], ['r', 'Rechts →'], ['u', '↑ Omhoog'], ['d', 'Omlaag ↓']].map(([v, n]) => `<button class="sbtn ${(tr.dir || 'l') === v ? 'on' : ''}" data-dir="${v}">${n}</button>`).join('')}</div>` : ''}
    ${tr.style === 'dip' ? `<div class="row"><label>Dipkleur</label><input type="color" data-f="dip" value="${esc(tr.dip)}"></div>` : ''}
    ${tr.style === 'sting' ? `<div class="row"><label>Stinger</label>${mediaSel('video', S.sting.mediaId, 'sting')}</div>
      <div class="row"><label>Wisselpunt</label><input type="range" data-sf="cut" min="0.1" max="0.9" step="0.05" value="${S.sting.cut}"><span class="val">${Math.round(S.sting.cut * 100)}%</span></div>
      <div class="row"><button class="sbtn ${S.sting.luma ? 'on' : ''}" data-sluma>Zwart doorzichtig</button><span class="note">${live.sting?.ready ? 'Klaar' : S.sting.mediaId ? 'Laden…' : 'Geen video gekozen'}</span></div>
      <p class="note">Gebruik een video met een doorzichtige achtergrond, of met een zwarte achtergrond en "Zwart doorzichtig". Start met AUTO.</p>` : ''}
    ${tr.style === 'mix' ? '<p class="note">Geen extra instellingen.</p>' : ''}
    <div class="row"><button class="sbtn ${live.pt ? 'on pt' : ''}" data-ptk>PREV TRANS</button><span class="note">Overgang eerst op het previewscherm proberen; er gaat niets live.</span></div>
    <p class="note">Sneltoetsen: zie het tabblad Toetsen.</p>
  </div>`;
  myKick();
}
const keyForm = $('#keyForm');
const zaalIn = () => S.inputs.findIndex((x) => x.type === 'zaal');
const zTextKey = (k) => ZAAL_KEYS.includes(k) && !['scene', 'myA', 'myc', 'papa', 'kfoto', 'vrman', 'vbFeest', 'vbFm', 'ppman', 'pps', 'pman', 'loc', 'callIn', 'callImg', 'callFace', 'cfx', 'cfy', 'cfz', 'cmy', 'bmImg', 'bfx', 'bfy', 'bfz', 'bmy', 'talkw', 'vbOph', 'vbLay', 'vbW', 'vbCs', 'vbBs', 'cmouth', 'bmouth', 'cknip', 'bknip', 'opk', 'ztr', 'oefen', 'znext', 'zhide', 'rek', 'rekp', 'rekd', 'zhand', 'akk', 'akkok', 'akh', 'akl', 'akl0'].includes(k);
function zPendMark(el, k) {
  const same = el.value === String(S.zaal[k] ?? '');
  el.classList.toggle('zpend', !same);
  let b = el.parentNode.querySelector(`[data-zapply="${k}"]`);
  if (!same && !b) { b = document.createElement('button'); b.className = 'sbtn zapply'; b.dataset.zapply = k; b.type = 'button'; b.title = 'Zet deze tekst op de zaal-tv (Enter). Esc = terug naar wat er nu staat'; b.textContent = zEditOff() ? '✓ Opslaan' : '✓ Zet live'; el.after(b); }
  if (same && b) b.remove();
}
/* bewerk je de instellingen van een animatie die nu niet speelt? */
const zEditOff = () => !!(live.zedit && live.zedit !== S.zaal.scene);
/* tekst op de zaal-tv aanpassen zonder dat de animatie opnieuw begint: zacht overvloeien */
function zaalText(k, v) {
  if (!zTextKey(k)) return;
  v = String(v ?? '').slice(0, zLen(k));
  if (String(S.zaal[k] ?? '') === v) return;
  S.zaal.tx = { old: { [k]: S.zaal[k] }, t: Date.now() };
  S.zaal[k] = v; if (k === 'act') zActStore(); save(); sendTally(true);
  logEv(`Zaal-tv tekst aangepast (${k})`);
}
/* eigen act-tekst per plaats: Valkenburg, Venlo, Sittard, Maastricht en Baek elk apart (leeg = vaste act) */
function zActStore() { S.zaal.acts = { ...(S.zaal.acts || {}), [S.zaal.loc | 0]: S.zaal.act || '' }; }
function zActSync() { S.zaal.act = (S.zaal.acts || {})[S.zaal.loc | 0] || ''; }
function zApplyEl(el) {
  const k = el.dataset.f; if (!k) return; if (k === 'num') live.numDb = false;
  zaalText(k, el.value); el.value = String(S.zaal[k] ?? ''); zPendMark(el, k);
  toast(zEditOff() ? 'Opgeslagen: staat klaar voor als je die animatie start' : 'Tekst staat op de zaal-tv');
}
keyForm.addEventListener('click', (e) => {
  const b = e.target.closest('[data-zapply]'); if (!b) return;
  const el = b.parentNode.querySelector(`[data-f="${b.dataset.zapply}"]`); if (el) zApplyEl(el);
});
keyForm.addEventListener('keydown', (e) => {
  const el = e.target; if (!el.dataset || !el.dataset.f || grp(e) !== 'zaal' || !zTextKey(el.dataset.f)) return;
  if (e.key === 'Enter' && (el.tagName !== 'TEXTAREA' || e.metaKey || e.ctrlKey)) { e.preventDefault(); zApplyEl(el); }
  else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); el.value = String(S.zaal[el.dataset.f] ?? ''); zPendMark(el, el.dataset.f); }
});
/* ===== eigen animaties: zelf in elkaar zetten (tekstregels, achtergrond, effecten, geluid) ===== */
const MYID = () => 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const myGet = (id) => (S.zaal.my || []).find((a) => a && a.id === id);
function myClean(a) {
  const M = window.ZaalAnim?.MY || { FX: [], COL: [], SIZE: [], BG: [], X: [], SND: [] }, has = (L, v) => L.some(([k]) => k === v);
  return {
    id: String(a.id || MYID()), n: String(a.n || 'Eigen animatie').slice(0, 40),
    bg: has(M.BG, a.bg) ? a.bg : 'papier', bgc: /^#[0-9a-f]{6}$/i.test(a.bgc || '') ? a.bgc : '#1d3557',
    L: (Array.isArray(a.L) ? a.L : []).slice(0, 4).map((l) => ({ t: String(l.t || '').slice(0, 90), fx: has(M.FX, l.fx) ? l.fx : 'pop', c: has(M.COL, l.c) ? l.c : 'rood', z: has(M.SIZE, l.z) ? l.z : 'm', at: clamp(Math.round((+l.at || 0) * 2) / 2, 0, 30) })),
    x: Object.fromEntries(M.X.map(([k]) => [k, !!(a.x && a.x[k])]).filter(([, v]) => v)),
    snd: has(M.SND, a.snd) ? a.snd : '', ls: a.ls !== false, d: clamp(+a.d || 6, 2, 60),
  };
}
function myNew() {
  const n = (S.zaal.my || []).length + 1;
  return myClean({ n: `Mijn animatie ${n}`, bg: 'stralen', L: [{ t: 'Typ hier je tekst', fx: 'klap', c: 'rood', z: 'l', at: 0 }], x: { confetti: true }, snd: '', d: 6 });
}
const MYTH = new Map();
function myThumb(a) {
  const key = JSON.stringify(a); if (MYTH.has(key)) return MYTH.get(key);
  let url = 'thumbs/eigen.jpg';
  try {
    const c = document.createElement('canvas'); c.width = 320; c.height = 180; const ZA = window.ZaalAnim, L = ZA.myLines(a);
    const end = L.length ? Math.max(...L.map((l) => (+l.at || 0) + ZA.myInDur(l))) : 0.5, t0 = 1e9;
    ZA.preview(c.getContext('2d'), 320, 180, t0 + Math.min(end + 0.7, a.d || 6) * 1000, { ...S.zaal, scene: 'eigen', myA: a, t0 });
    url = c.toDataURL('image/jpeg', 0.7);
  } catch (e) { /* */ }
  if (MYTH.size > 60) MYTH.clear(); MYTH.set(key, url); return url;
}
function myTiles() {
  const z = S.zaal;
  return (z.my || []).map((a) => `<button class="sbtn zt ${z.scene === 'eigen' && z.myc === a.id ? 'on' : ''}" data-zs="eigen:${esc(a.id)}"><img src="${myThumb(a)}" alt="" decoding="async"><span>🎬 ${esc(a.n)}</span><b class="zgear" data-myed="${esc(a.id)}" title="Deze animatie aanpassen">✏️</b></button>`).join('');
}
function myCard() {
  const M = window.ZaalAnim?.MY; if (!M) return '';
  const list = S.zaal.my || [], a = myGet(live.myEd) || null;
  const sel = (L, v, attr) => `<select ${attr}>${L.map(([k, n]) => `<option value="${esc(k)}" ${k === v ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
  let h = `<div class="card" data-g="my"><h3>🎬 Eigen animaties <span class="note" style="margin-left:auto">zelf maken, ze komen als tegel bij de zaal-tv</span></h3>
    <div class="row">${list.map((q) => `<button class="sbtn ${a && a.id === q.id ? 'on' : ''}" data-myed="${esc(q.id)}">✏️ ${esc(q.n)}</button>`).join('')}<button class="sbtn" data-mya="new">＋ Nieuwe animatie</button></div>`;
  if (!a) return h + `<p class="note">${list.length ? 'Kies een animatie om aan te passen, of maak een nieuwe.' : 'Nog geen eigen animaties. Tik op <b>＋ Nieuwe animatie</b>: typ je tekst, kies hoe hij binnenkomt, een achtergrond, effecten en een geluid.'}</p></div>`;
  const isLive = S.zaal.scene === 'eigen' && S.zaal.myc === a.id, changed = isLive && JSON.stringify(myClean(a)) !== JSON.stringify(S.zaal.myA);
  h += `<div class="mywrap"><div class="myform">
    <div class="row"><label>Naam</label><input type="text" data-myf="n" maxlength="40" value="${esc(a.n)}"></div>
    <p class="note" style="margin:6px 0 2px"><b>Tekstregels</b> (max. 4). "Na" = hoeveel seconden na de start de regel komt.</p>
    ${a.L.map((l, i) => `<div class="myl"><input type="text" data-myl="${i}" data-k="t" maxlength="90" value="${esc(l.t)}" placeholder="Typ je tekst">
      <div class="row">${sel(M.FX, l.fx, `data-myl="${i}" data-k="fx" title="Hoe komt hij binnen"`)}${sel(M.COL.map(([k]) => [k, k]), l.c, `data-myl="${i}" data-k="c" title="Kleur"`)}${sel(M.SIZE, l.z, `data-myl="${i}" data-k="z" title="Grootte"`)}<label class="myat">na <input type="number" min="0" max="30" step="0.5" data-myl="${i}" data-k="at" value="${l.at}"> s</label>
      <button class="sbtn" data-myup="${i}" ${i ? '' : 'disabled'} title="Omhoog">↑</button><button class="sbtn x" data-mydel="${i}" title="Regel weg">✕</button></div></div>`).join('')}
    ${a.L.length < 4 ? '<div class="row"><button class="sbtn" data-mya="line">＋ Regel</button></div>' : ''}
    <div class="row"><label>Achtergrond</label>${M.BG.map(([k, n]) => `<button class="sbtn ${a.bg === k ? 'on' : ''}" data-mybg="${k}">${esc(n)}</button>`).join('')}${a.bg === 'kleur' ? `<input type="color" data-myf="bgc" value="${esc(a.bgc)}">` : ''}</div>
    <div class="row"><label>Effecten</label>${M.X.map(([k, n]) => `<button class="sbtn ${a.x[k] ? 'on' : ''}" data-myx="${k}">${esc(n)}</button>`).join('')}</div>
    <div class="row"><label>Geluid</label>${sel(M.SND, a.snd, 'data-myf="snd"')}<label><input type="checkbox" data-myf="ls" ${a.ls ? 'checked' : ''}> geluidjes bij elke regel</label></div>
    <div class="row"><label>Duur</label><input type="number" min="2" max="60" step="0.5" data-myf="d" value="${a.d}" style="width:70px"> s <span class="note">daarna kan hij vanzelf door (Daarna-instelling van "Eigen animatie")</span></div>
    </div><div class="myprev"><canvas id="myPrev" width="640" height="360"></canvas><small class="note">Voorbeeld (alleen hier, niet in de zaal)</small></div></div>
    <div class="row"><button class="sbtn" data-mya="try">↻ Voorbeeld opnieuw</button><button class="sbtn" data-mya="snd">🔊 Proberen met geluid</button><button class="sbtn ${isLive ? 'on' : ''} red" data-mya="live">📺 ${isLive ? (changed ? 'Wijzigingen live zetten' : 'Opnieuw live') : 'Zet live'}</button><button class="sbtn" data-mya="copy">⧉ Kopiëren</button><button class="sbtn x" data-mya="del">🗑 Weggooien</button><button class="sbtn" data-mya="close">Klaar</button></div>
    ${changed ? '<p class="note warn">Deze animatie staat nu op de zaal-tv. Je wijzigingen zie je pas in de zaal als je op <b>Wijzigingen live zetten</b> tikt.</p>' : ''}
    <p class="note">🔊 Proberen speelt het geluid af op deze laptop: hangt die aan de zaalboxen, dan hoort de zaal het ook.</p></div>`;
  return h;
}
const mySave = () => { clearTimeout(live.mySaveT); live.mySaveT = setTimeout(() => { save(); sendTally(true); }, 300); };
function myLoop() {
  const c = document.getElementById('myPrev'), a = myGet(live.myEd);
  if (!c || !a || !paneOn('keys')) { live.myRaf = 0; return; }
  const now = Date.now(); if (!live.myT0 || now - live.myT0 > (a.d + 1) * 1000) live.myT0 = now;
  try { window.ZaalAnim.preview(c.getContext('2d'), c.width, c.height, now, { ...S.zaal, scene: 'eigen', myA: myClean(a), t0: live.myT0 }); } catch (e) { /* */ }
  live.myRaf = requestAnimationFrame(myLoop);
}
function myKick() { if (!live.myRaf && document.getElementById('myPrev')) live.myRaf = requestAnimationFrame(myLoop); }
async function mySound(a) {
  try {
    const buf = await window.RegieSfx.renderScore('eigen', { myA: myClean(a) }, Math.min(a.d + 2, 20));
    live.myAc = live.myAc || new (window.AudioContext || window.webkitAudioContext)(); if (live.myAc.state === 'suspended') await live.myAc.resume();
    try { live.mySrc?.stop(); } catch (e) { /* */ }
    const src = live.myAc.createBufferSource(); src.buffer = buf; src.connect(live.myAc.destination); src.start(); live.mySrc = src; live.myT0 = Date.now();
  } catch (e) { toast('Geluid proberen lukt niet in deze browser'); live.myT0 = Date.now(); }
}
keyForm.addEventListener('click', (e) => {
  const g = e.target.closest('[data-myed]'); if (!g) return;
  e.preventDefault(); e.stopImmediatePropagation(); if (document.activeElement?.closest?.('#keyForm')) document.activeElement.blur();
  live.myEd = live.myEd === g.dataset.myed && g.tagName === 'BUTTON' ? null : g.dataset.myed; live.myT0 = 0; renderKeysPane();
  if (live.myEd) keyForm.querySelector('[data-g="my"]')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}, true);
keyForm.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b || !b.closest('[data-g="my"]')) return;
  if (document.activeElement?.closest?.('[data-g="my"]') && document.activeElement !== b) document.activeElement.blur(); /* anders wacht het scherm tot je klaar bent met typen */
  const ds = b.dataset, a = myGet(live.myEd);
  if (ds.mya === 'new') { const n = myNew(); S.zaal.my = [...(S.zaal.my || []), n]; live.myEd = n.id; live.myT0 = 0; mySave(); renderKeysPane(); setTimeout(() => keyForm.querySelector('[data-myl="0"][data-k="t"]')?.select(), 50); return; }
  if (!a) return;
  if (ds.mya === 'line') { if (a.L.length < 4) { const last = a.L[a.L.length - 1]; a.L.push({ t: '', fx: 'pop', c: last ? (last.c === 'rood' ? 'oranje' : 'rood') : 'rood', z: 'm', at: last ? Math.min(30, (+last.at || 0) + 1) : 0 }); } }
  else if (ds.mydel !== undefined) a.L.splice(+ds.mydel, 1);
  else if (ds.myup !== undefined) { const i = +ds.myup; if (i > 0) [a.L[i - 1], a.L[i]] = [a.L[i], a.L[i - 1]]; }
  else if (ds.mybg) a.bg = ds.mybg;
  else if (ds.myx) a.x = { ...a.x, [ds.myx]: !a.x[ds.myx] };
  else if (ds.mya === 'try') { live.myT0 = Date.now(); return; }
  else if (ds.mya === 'snd') { mySound(a); return; }
  else if (ds.mya === 'live') { zaalGo('eigen:' + a.id); save(); sendTally(true); return; }
  else if (ds.mya === 'copy') { const c = myClean({ ...JSON.parse(JSON.stringify(a)), id: MYID(), n: `${a.n} (kopie)`.slice(0, 40) }); S.zaal.my = [...S.zaal.my, c]; live.myEd = c.id; }
  else if (ds.mya === 'del') { if (!confirm(`"${a.n}" weggooien?`)) return; S.zaal.my = S.zaal.my.filter((q) => q.id !== a.id); live.myEd = null; if (S.zaal.scene === 'eigen' && S.zaal.myc === a.id) zaalGo('logo'); }
  else if (ds.mya === 'close') live.myEd = null;
  else return;
  Object.assign(a, myClean(a)); live.myT0 = 0; mySave(); renderKeysPane();
});
function myField(e) {
  const el = e.target, a = myGet(live.myEd); if (!a || !el.closest?.('[data-g="my"]')) return false;
  if (el.dataset.myl !== undefined) { const l = a.L[+el.dataset.myl]; if (!l) return true; const k = el.dataset.k; l[k] = k === 'at' ? clamp(+el.value || 0, 0, 30) : el.value; }
  else if (el.dataset.myf) { const k = el.dataset.myf; a[k] = k === 'ls' ? el.checked : k === 'd' ? clamp(+el.value || 6, 2, 60) : el.value; }
  else return false;
  live.myT0 = 0; mySave(); return true;
}
keyForm.addEventListener('input', (e) => { myField(e); });
keyForm.addEventListener('change', (e) => { if (myField(e) && e.target.tagName !== 'INPUT') renderKeysPane(); else if (e.target.closest?.('[data-g="my"]') && e.target.dataset.myf === 'n') renderKeysPane(); });
/* Jeugraad als paparazzi: per vakje van het fotorolletje een eigen foto (media pool, blijft op deze laptop) en een bijschrift */
const PAPA_N = 14, PAPA_CAP = ['KLIK!', 'GESPOT!', 'FLITS!', 'WIE IS DAT?', 'WIJ ZIEN ALLES'];
function papaArr() { const z = S.zaal; if (!Array.isArray(z.papa)) z.papa = []; for (let i = 0; i < PAPA_N; i++) { const q = z.papa[i]; z.papa[i] = { img: String(q?.img || ''), cap: String(q?.cap || '').slice(0, 30) }; } z.papa.length = PAPA_N; return z.papa; }
function papaCard() {
  const P = papaArr(), imgs = live.media.filter((m) => m.kind === 'image'), n = P.filter((q) => q.img).length;
  const W = papaWho(), done = (Array.isArray(S.zaal.pps) ? S.zaal.pps : []).map((q) => q[1]), fin = !!papaFinAt(), on = S.zaal.scene === 'paparazzi';
  const pick = S.zaal.ppman ? `<div class="ppgrid">${W.map(([k, n]) => `<button class="sbtn ${done.includes(k) ? 'done' : ''}" data-pppick="${k}" ${on && (done.includes(k) || fin) ? 'disabled' : ''}>${done.includes(k) ? '✓ ' : '📸 '}${esc(n)}</button>`).join('')}<button class="sbtn zpunt ppfin" data-pppick="-1" ${on && fin ? 'disabled' : ''}>★ DE JEUGRAAD (slot)</button><button class="sbtn" data-pppick="terug" ${on && done.length && !fin ? '' : 'disabled'}>↶ Terug</button></div><p class="note">Tik op de jongen die op het podium komt: het rolletje tikt door en zijn foto flitst in beeld. Volgorde maakt niet uit. Als iedereen er is: <b>★ DE JEUGRAAD</b>. Kan ook op de iPad.${on ? ` · ${done.filter((k) => k >= 0).length} van ${W.length} geweest` : ''}</p>` : '';
  return `<div class="row"><label>Wie komt</label><button class="sbtn ${S.zaal.ppman ? 'on' : ''}" data-zppm="1">Zelf kiezen (live)</button><button class="sbtn ${S.zaal.ppman ? '' : 'on'}" data-zppm="">Automatisch op volgorde</button></div>${pick}
    <details class="pporde" ${live.ppOrdD ? '' : 'open'}><summary>↕ Volgorde aanpassen</summary><div class="ppol">${W.map(([k, nm], i) => `<div class="ppo" data-ppo="${i}"><span class="ppg" title="Sleep naar een andere plek">☰</span><b>${i + 1}</b>${papaTh[k]?.d && papaPics[k].img ? `<img src="${papaTh[k].d}" alt="">` : ''}<span class="ppn">${esc(nm)}</span><button class="sbtn" data-ppom="${i}:-1" title="Naar voren" ${i ? '' : 'disabled'}>↑</button><button class="sbtn" data-ppom="${i}:1" title="Naar achteren" ${i < W.length - 1 ? '' : 'disabled'}>↓</button></div>`).join('')}</div><p class="note">Sleep aan ☰ of gebruik de pijltjes. Foto en naam gaan samen mee. DE JEUGRAAD komt altijd als laatste. Kan ook op de iPad.</p></details>
    <p class="note">Een fotorolletje schuift tik voor tik door. Bij elke KLIK wordt een vakje van negatief een echte foto, het laatste vakje is DE JEUGRAAD. Alleen de vakjes met een foto komen in beeld (nu ${n || 'geen: dan 5 getekende plaatjes'}). Hoe meer foto's, hoe sneller het rolletje tikt (14 foto's ≈ ${String(window.ZaalAnim?.papaT ? Math.round(ZaalAnim.papaT({ papa: Array.from({ length: 14 }, () => ({ img: 'x' })) }).dur) : 9)} s). De foto's blijven alleen op deze laptop (media pool) en gaan niet op internet.</p>
    <div class="row"><span class="sbtn file">📷 Meerdere foto's tegelijk<input type="file" accept="image/*" multiple data-ppmulti></span>${n ? '<button class="sbtn" data-ppclr="1">✕ Alle foto\'s eruit</button>' : ''}</div>
    <details class="ppfoto" ${n && !live.ppOpen ? '' : 'open'}><summary>📷 Foto's en namen (${n} van ${PAPA_N})</summary>
    ${P.map((q, i) => `<div class="row ppr"><label>${i + 1}</label><select data-ppimg="${i}" style="flex:1;min-width:0"><option value="">${i < 5 ? 'Geen foto' : '–'}</option>${imgs.map((m) => `<option value="${esc(m.id)}" ${q.img === m.id ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select><span class="sbtn file" title="Foto kiezen">📷<input type="file" accept="image/*" data-ppfile="${i}"></span><button class="sbtn" data-ppmv="${i}:-1" title="Hoger in de volgorde" ${i ? '' : 'disabled'}>↑</button><button class="sbtn" data-ppmv="${i}:1" title="Lager in de volgorde" ${i < PAPA_N - 1 ? '' : 'disabled'}>↓</button></div>
    <div class="row"><label></label><input type="text" data-ppcap="${i}" maxlength="30" placeholder="Bijschrift (bv. naam)" value="${esc(q.cap)}"></div>`).join('')}</details>
    <div class="row"><canvas id="ppPrev" width="480" height="270" style="width:100%;border-radius:6px;background:#111"></canvas></div>`;
}
function zaalCard() {
  const z = S.zaal, A0 = window.ZaalAnim; if (!A0) return '';
  const hid = zHidden(), A = { ...A0, SCENES: A0.SCENES.filter(([k]) => !hid.includes(k)) };
  const f = (k, lbl, max = 80) => `<div class="row"><label>${lbl}</label><input type="text" data-f="${k}" maxlength="${max}" value="${esc(z[k] || '')}"></div>`;
  const per = {
    live: `<div class="row"><label>Locatie</label>${A.LOCS.map((l, i) => `<button class="sbtn ${z.loc === i ? 'on' : ''}" data-zloc="${i}">${esc(l.n)}</button>`).join('')}</div>
      ${f('act', 'Act-tekst')}<p class="note">Leeg = ${esc(A.LOCS[z.loc]?.act || '')}. Een eigen act-tekst geldt alleen voor deze plaats.</p>${f('rep', 'Reporters')}<div class="row"><button class="sbtn" data-zkloc="${z.loc | 0}">✉ Eerst ansichtkaart</button><button class="sbtn" data-zaloc="${z.loc | 0}">▶ Naar act-animatie</button></div>`,
    kaart: `<div class="row"><label>Plaats</label>${A.LOCS.map((l, i) => `<button class="sbtn ${z.loc === i ? 'on' : ''}" data-zkloc="${i}">${esc(l.n)}</button>`).join('')}</div><p class="note">Zoals de filmpjes per land op het Songfestival: een ansichtkaart vliegt binnen, krijgt een postzegel en stempel, de duif veegt met zijn vleugel naar de grote kaart en de plaatsnaam valt letter voor letter op zijn plek. Daarna brengt de duif de foto's van de plaats (hieronder). Na ${String(zNextOf('kaart')?.sec ?? zDefOf('kaart')).replace('.', ',')} s gaat hij vanzelf door naar <b>${esc(zName(zNextOf('kaart')?.next || '') || 'niets (blijft staan)')}</b>; dat stel je in bij ‘Daarna automatisch’. In het draaiboek start elke act met de ansichtkaart.</p>${kfCard()}`,
    opkomst: `<p class="note">De Baeker Pottentaote (Opgerig) galoppeert van links binnen, de Baeker Hofkapel marcheert op de maat van rechts. In het midden komen ze samen, met een flits, een gouden &amp;, confetti en applaus.</p>`,
    act: `<div class="row"><label>Act</label>${A.LOCS.map((l, i) => `<button class="sbtn ${z.loc === i ? 'on' : ''}" data-zaloc="${i}">${esc(((z.acts || {})[i] || l.act).split('·').pop().trim())}</button>`).join('')}</div><p class="note">Eigen animatie per act: auw wieve (Valkenburg), boerebroelof (Venlo), appelsienen (Sittard), zaate hermenie (Maastricht), leechsjtoet (Baek). Gebruikt dezelfde act-tekst als Live vanoet.</p><div class="row"><button class="sbtn" data-zkloc="${z.loc | 0}">✉ Ansichtkaart van ${esc(A.LOCS[z.loc | 0]?.n || '')}</button></div>`,
    brief: f('brief', 'Tekst brief', 90), nieuws: f('nieuws', 'Breakend-nuuts-balk', 120), timelapse: f('tl', 'Tekst', 40),
    loterij: f('num', 'Nummer', 6), applaus: `${f('aword', 'Grote tekst', 24)}${f('applaus', 'Onderregel', 60)}<p class="note">Grote tekst leeg = APPLAUS!. Bv. BRAVO!, MERCI!, ALLEWIEL! of een naam. Onderregel = kleine regel eronder.</p>`, tekst: f('text', 'Tekst', 90),
    elfelf: `${f('tgt', 'Aftrap om', 5)}<p class="note">Telt af tot deze tijd (bv. 14:11). De laatste 11 seconden groot in beeld, daarna knal + ALLEWIEL!</p>${rekBtns()}`,
    brievenbus: f('post', 'Tekst brief', 90),
    onthul: `<div class="row"><label>Titel</label>${['Jeugprins', 'Adjudant'].map((v) => `<button class="sbtn ${z.ptitle === v ? 'on' : ''}" data-zpt="${v}">${v}</button>`).join('')}</div>${f('pname', 'Naam', 40)}<p class="note"><b>Jeugprins</b> komt uit de <b>Pottentaot</b> (het beeld splijt open), <b>Adjudant</b> uit de <b>kluis</b>: het wiel draait, drie sloten klikken los, na 4 seconden zwaait de deur open en na 6,5 seconden komt de naam. Daarna komt de naam letter voor letter. Vul de naam pas vlak voor het moment in.</p>`,
    meter: `${f('mtitle', 'Titel', 40)}<p class="note">${live.meter?.an ? '<span class="ok">● Microfoon meet mee</span>' : live.meter?.err ? '<span class="warn">' + esc(live.meter.err) + '</span>' : 'Microfoon start vanzelf zodra je de applausmeter kiest.'} Gemeten met de microfoon van deze Mac. Opnieuw kiezen = record wissen.</p><div class="rmic"><div class="row"><label>Microfoon</label>${[['auto', 'Automatisch'], ['laptop', 'Laptop'], ['phone', 'Telefoon in de zaal']].map(([v, l]) => `<button class="sbtn ${(z.msrc || 'auto') === v ? 'on' : ''}" data-zmsrc="${v}">${l}</button>`).join('')}</div>
      <div class="row rmicqr"><div class="qr">${qrSvg(micLink())}</div><div><b>📱 Telefoon als microfoon</b><br><span class="note">Laat je vader deze QR-code scannen (of stuur hem de link) en op <b>Start microfoon</b> tikken. Pagina open en scherm aan laten. Hij stuurt alleen het geluidsniveau, geen geluid.</span><br><button class="sbtn" data-zmiccopy>Link kopiëren</button><div id="rmicSt" class="note"></div></div></div>
      <div class="row"><label>Gevoeligheid</label><input type="range" min="-20" max="20" step="1" value="${+z.msens || 0}" data-zmsens><output>${(+z.msens || 0) > 0 ? '+' : ''}${+z.msens || 0} dB</output></div>
      <p class="note"><b>Automatisch</b> = telefoon zodra die verbonden is, anders de laptop. Slaat de meter te snel helemaal uit? Gevoeligheid omlaag. Komt hij amper omhoog? Omhoog.</p></div>`,
    paparazzi: papaCard(z),
    videobel: `<div class="row"><label>Versiering</label><button class="sbtn ${!z.vbFm ? 'on' : ''}" data-zvbf="">Per gesprek meer</button>${['Niets', 'Slinger', 'Ballonnen', 'Confetti'].map((n, i) => `<button class="sbtn ${z.vbFm === String(i) ? 'on' : ''}" data-zvbf="${i}">${n}</button>`).join('')}</div>${f('caller', 'Wie belt', 50)}${f('csub', 'Onderregel', 70)}<div class="row"><label>Beeld</label><select data-zcall><option value="0">${z.callImg ? 'Foto (hieronder)' : 'Getekende minister'}</option>${S.inputs.map((x, i) => `<option value="${i + 1}" ${+z.callIn === i + 1 ? 'selected' : ''}>${i + 1}  ${esc(x.name)}</option>`).join('')}</select></div><div class="row"><label>Foto</label><select data-zimg><option value="">Geen foto</option>${live.media.filter((m) => m.kind === 'image').map((m) => `<option value="${esc(m.id)}" ${z.callImg === m.id ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select><span class="sbtn file">Nieuwe foto<input type="file" accept="image/*" data-zimgfile></span></div>${z.callImg ? `<div class="row"><label>Weergave</label><button class="sbtn ${z.callFace !== 'heel' ? 'on' : ''}" data-zcf="">Gezicht in poppetje</button><button class="sbtn ${z.callFace === 'heel' ? 'on' : ''}" data-zcf="heel">Hele foto</button></div>${z.callFace !== 'heel' ? vbSliders(z, 'c') : ''}` : ''}<div class="row"><label>Burgemeester</label><select data-zbimg><option value="">Getekend</option>${live.media.filter((m) => m.kind === 'image').map((m) => `<option value="${esc(m.id)}" ${z.bmImg === m.id ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select><span class="sbtn file">Nieuwe foto<input type="file" accept="image/*" data-zbimgfile></span></div>${z.bmImg ? vbSliders(z, 'b') : ''}<div class="row"><label>Wie praat</label>${[['', 'Om de beurt'], ['min', 'Minister'], ['bm', 'Burgemeester'], ['stil', 'Stil']].map(([v, n]) => `<button class="sbtn ${(z.talkw || '') === v ? 'on' : ''}" data-ztw="${v}">${n}</button>`).join('')}</div><div class="row"><label>Ophangen</label>${[['', 'Zelf drukken'], ['uit', 'Niet ophangen']].map(([v, n]) => `<button class="sbtn ${(z.vbOph || '') === v ? 'on' : ''}" data-zvo="${v}">${n}</button>`).join('')}</div><div class="row"><label>Indeling</label>${[['', 'Klein venster'], ['naast', 'Naast elkaar (even groot)']].map(([v, n]) => `<button class="sbtn ${(z.vbLay || '') === v ? 'on' : ''}" data-zvl="${v}">${n}</button>`).join('')}</div>${[['vbCs', 'Grootte minister', 0.6, 1.6], ...(z.vbLay === 'naast' ? [] : [['vbW', 'Venster burgemeester', 0.2, 0.55]]), ['vbBs', 'Grootte burgemeester', 0.6, 1.6]].map(([k, n, a, b]) => `<div class="row"><label>${n}</label><input type="range" min="${a}" max="${b}" step="0.01" value="${esc(z[k] || (k === 'vbW' ? '0.3' : '1'))}" data-zcfr="${k}" style="flex:1"></div>`).join('')}<div class="row"><canvas id="vbPrev" width="480" height="270" style="width:100%;border-radius:6px;background:#111"></canvas></div><p class="note">Schuif tot elk gezicht mooi in het hoofd past. <b>Mond</b> = de lijn tussen de lippen: daar gaat de mond open bij praten. Bij <b>Om de beurt</b> praten de minister en de burgemeester afwisselend en bewegen hun handen mee; wie praat krijgt een groen randje.</p><p class="note">Eerst gaat de telefoon over, na 3 seconden is er verbinding. Kies een camera (bv. de iPhone bij de minister) om haar live in beeld te hebben, of zet bij <b>Foto</b> een foto van haar: die beweegt licht mee alsof ze echt belt. De foto blijft alleen op deze laptop (media pool) en gaat niet op internet.</p>`,
    gsm: `${f('gsmWie', 'Wie wordt er gebeld', 14)}<p class="note">Een ouderwetse gsm gaat over (trilt, belt, groen schermpje met grove pixels): DE BURGEMEISTER BELT… ELMAR. Na 6,5 seconden: OPGENOMEN! en de teller loopt.</p>`,
    sjmiete: `<div class="row"><label>Team Appel: ${+z.sjA || 0}</label><button class="sbtn" data-sj="a+">+1 APPEL</button><button class="sbtn" data-sj="a-">−1</button></div>
      <div class="row"><label>Team Sien: ${+z.sjS || 0}</label><button class="sbtn" data-sj="s+">+1 SIEN</button><button class="sbtn" data-sj="s-">−1</button></div>
      <div class="row"><label>Einde</label><button class="sbtn ${z.sjW ? 'on' : ''}" data-sj="win">WINNAAR: HEEL SITTARD!</button><button class="sbtn" data-sj="reset">0 – 0</button></div>
      <p class="note">Scorebord voor de Appelsienesjmiete: tik een punt erbij (er valt een appel of sien in het bord), en na het grote sjmiete op WINNAAR of de <b>spatiebalk</b>: de twee borden botsen en worden samen één bord, HEEL SITTARD! Nog een keer drukken = het volgende punt. Kan ook vanaf de iPad. Begint op 0 – 0 als je de animatie start; ‘Opnieuw’ houdt de stand.</p>`,
    mooswief: `<p class="note">Het Mooswief gaat op het Vrijthof omhoog aan haar paal en danst daarna boven door tot je iets anders kiest. Ze begint meteen te stijgen als de animatie start: druk dus op ★ OMHOOG! op het moment dat ze in de zaal omhoog gaat. Het lotnummer op haar schort en de twee tekstregels pas je hieronder aan.</p><div class="row"><label>Teksten</label><button class="sbtn" data-txed="mooswief">✏ Lotnummer en teksten</button></div>`,
    vrijthof: `<p class="note">De hele Zaate Hermenie zoekt het Vrijthof (0:00–0:44): 25 muzikanten lopen achter de kaart aan door Maastricht, staan bij een wegwijzer die alle kanten op wijst, stoppen net op tijd voor de Maas, marcheren recht langs het Vrijthof en rennen elkaar voorbij. ${z.vrman ? 'Ze blijven zoeken tot jij op GEVONDEN! drukt (ook met de spatiebalk of op de iPad): dan gaan achter hen meteen de lichten aan.' : 'Na 38 seconden gaan achter hen vanzelf de lichten aan: GEVONDEN!'} Daarna blijven ze juichen tot je op VERDER drukt.</p><div class="row"><label>Gevonden</label><button class="sbtn ${z.vrman ? 'on' : ''}" data-zvrm="1">Zelf bepalen</button><button class="sbtn ${z.vrman ? '' : 'on'}" data-zvrm="">Vanzelf na 38 s</button></div>${z.vrman ? `<div class="row"><button class="sbtn zpunt" data-zvrf="1" ${vrZoekt() ? '' : 'disabled'}>★ GEVONDEN!</button></div>` : ''}<div class="row"><button class="sbtn on" data-txed="vrijthof">✏️ Teksten van deze animatie aanpassen</button></div>`,
    merci: `${f('bdP', 'Naam oud-Jeugprins', 24)}${f('bdA', 'Naam oud-Adjudant', 24)}${f('bdR', 'Regel onder MERCI!', 40)}<p class="note">Bedankt de oud-Jeugprins en oud-Adjudant: een droneshow boven Baek tekent eerst de steek van de Jeugprins en dan die van de adjudant, en na 15 seconden MERCI! met een kloppend hart. Vooraan liggen de echte steken op een kussen met de naam eronder. Eerst staat er JEUGPRINS en ADJUDANT. <b>Druk op AUWT! (spatiebalk)</b> en de bordjes draaien om naar AUWT JEUGPRINS en AUWT ADJUDANT. Nog een keer drukken = het volgende punt. De woorden pas je aan bij Alle teksten. Regel leeg = VEUR ALLES. Blijft staan tot je verder gaat.</p>`,
    duif: `${f('vkJ', 'Jongen: hoe verkleed (van het formulier)', 30)}${f('vkM', 'Meisje: hoe verkleed (van het formulier)', 30)}<p class="note">De postduif brengt een rolletje (roekoe!), dat rolt open tot een perkament met BEST VERKLEDE en twee rozetten: JONGEN en MEISJE. Wat je hier typt komt onder de rozet; leeg = alleen de rozet. Daarna blijft de duif op de rol zitten tot je verder gaat.</p>`,
    dans: `<p class="note">Groot telefoonscherm zoals een dansfilmpje: kinderen dansen op de maat, hartjes stijgen op en de likes lopen op tot 1.111 en verder. Loopt door zolang er gedanst wordt.</p>`,
    volkslied: `<p class="note">Voor als de Hofkapel <b>Limburg mien Vaderland</b> speelt: de Limburgse vlag wordt in 20 seconden rustig gehesen boven het heuvelland en blijft daarna wapperen tot je iets anders kiest. Halverwege komt de titel in beeld.</p>`,
    oppad: `<p class="note">De reportagebus vertrekt in Baek en rijdt over de kaart langs Vallekeberg, Venlo, Zitterd en Mestreech en weer terug. Bij elke plaats komt een speld en rechts wordt de act afgevinkt. Na 15 seconden zie je heel Limburg. Blijft staan tot je verdergaat. De namen van de acts zijn dezelfde als bij de ansichtkaarten.</p><div class="row"><label>Teksten</label><button class="sbtn" data-txed="oppad">✏️ Teksten aanpassen</button></div>`,
    straat: `<p class="note">Een donkere straat in Beek. Eerst gaat de kerkklok aan (elf over elf), dan de lantaarns en daarna een voor een de lichtslingers, steeds dichter naar de zaal toe. Na 15 seconden is alles aan en steekt achterin af en toe een wagen de straat over. Loopt door tot je verdergaat.</p>`,
    geheim: `<p class="note">In het donker zie je de kluis door de zoeker van een fototoestel. Vier flitsen, vier foto’s: een bewogen foto, de postduif voor de lens, een vinger voor de lens en eindelijk een goede. Na 5 seconden komt het stempel GEHEIM! en de vraag WAT ZIT ER IN DE KLUIS? Bij punt 20 staat eerst het logo; druk op <b>★ FLITS!</b> (spatiebalk) als ze stiekem foto’s maken. Blijft staan tot je verdergaat.</p><div class="row"><label>Teksten</label><button class="sbtn" data-txed="geheim">✏️ Teksten aanpassen</button></div>`,
    raket: `<p class="note">Aftellen 3-2-1 in Baek, de raket stijgt op tussen de rook, vliegt door de ruimte langs de aarde en landt op de maan. Een astronautje plant de vlag van Baek: BAEK OP DE MAON! ALLEWIEL!</p>`,
    draailogo: `<p class="note">Het logo draait links-rechts om zijn eigen as, als een draaideur, wacht even en draait weer verder. Het loopt eindeloos door.</p>`,
    ident: `<p class="note">EBU-intro: speelt het originele EBU-filmpje af (16 s, met geluid). Het geluid komt uit de regie-laptop, net als bij de intro-film. Het eindigt met BAEKER POTTENTAOTE en daaronder JEUGZITTING BAEK.</p>`,
    welkom: `${f('wtime', 'Tijdregel', 60)}${f('wmsg', 'Berichtjes', 300)}<p class="note">Rustig wachtscherm voor de deuren open gaan. Laat de tijdregel leeg voor ‘We beginne om ${esc(z.tgt || '14:11')} oer’ (de aftraptijd). Berichtjes scheid je met | en wisselen elke 6 seconden. Het loopt eindeloos door.</p>`,
    slot: `<p class="note">Het slotbeeld: vuurwerk boven de skyline van Baek met MERCI!, ‘en tot volgend jaor’ en ALLEWIEL!</p>`,
    prins: `<div class="row"><label>Titel</label>${['Jeugprins', 'Adjudant'].map((v) => `<button class="sbtn ${z.ptitle === v ? 'on' : ''}" data-zpt="${v}">${v}</button>`).join('')}</div>${f('pname', 'Naam', 40)}
      <div class="row"><label>Tempo</label><button class="sbtn ${z.pman ? '' : 'on'}" data-zpm="">Automatisch</button><button class="sbtn ${z.pman ? 'on' : ''}" data-zpm="1">Zelf klikken</button></div>${z.pman ? '<p class="note">Elke druk op <b>VOLGENDE</b> of de <b>spatiebalk</b> is een punt (J werkt ook). Na punt 11 gaat de Pottentaot vanzelf open. Daarna ga je met VOLGENDE verder.</p>' : ''}
      ${z.pman ? `<div class="row"><button class="sbtn zpunt" data-ztap="1" ${(z.ptap || []).length >= 11 ? 'disabled' : ''}>★ ${(z.ptap || []).length >= 11 ? 'Alle 11 punten' : `PUNT ${(z.ptap || []).length + 1}`} <small>(J)</small></button><button class="sbtn" data-ztap="-1" ${(z.ptap || []).length && (z.ptap || []).length < 11 ? '' : 'disabled'}>↶ Terug</button><span class="note">${(z.ptap || []).length} / 11</span></div>` : ''}
      <p class="note">Eerst tellen de 11 punten af: bij <b>Jeugprins</b> rond de <b>Pottentaot</b>, bij <b>Adjudant</b> op de <b>kluis</b>. Daarna volgt het uitroepen. <b>Zelf klikken</b>: elke klik (toets <b>J</b>, of op de iPad) = volgend punt, in jouw tempo. Na punt 11 gaat het beeld open en volgt het uitroepen vanzelf. Vul de naam pas vlak voor het moment in.</p>`,
  };
  /* instellingen van elke animatie, ook als hij niet speelt */
  const ed = live.zedit && A.SCENES.some(([q]) => q === live.zedit) ? live.zedit : z.scene, edName = (A.SCENES.find(([q]) => q === ed) || [, ed])[1];
  const sfxM = !!window.RegieSfx?.isMuted?.(ed), film = ed === 'intro' || ed === 'ident';
  const edBlock = `<div class="zedit${ed !== z.scene ? ' off' : ''}"><div class="row zedrow"><label>Instellingen van</label><select data-zedit>${A.SCENES.map(([q, m]) => `<option value="${q}" ${q === ed ? 'selected' : ''}>${q === z.scene ? '● ' : ''}${esc(m)}</option>`).join('')}</select>${ed === z.scene ? '<span class="zedst on">● speelt nu</span>' : `<span class="zedst">speelt nu niet – wijzigingen worden bewaard</span><button class="sbtn" data-zs="${ed}">▶ Start ${esc(edName)}</button>`}</div>
    <div class="row"><label class="zsnd"><input type="checkbox" data-sfxmute="${ed}" ${sfxM ? '' : 'checked'}> ${sfxM ? '🔇' : '🔊'} Geluid bij ${esc(edName)}${film ? ' (filmgeluid)' : ''}</label></div>
    ${['kaart', 'live', 'act'].includes(ed) && ACT_EXTRA[z.loc] && !hid.includes(ACT_EXTRA[z.loc][0]) ? `<div class="row"><label>Bij deze act</label><button class="sbtn" data-zs="${ACT_EXTRA[z.loc][0]}">▶ ${ACT_EXTRA[z.loc][1]}</button></div>` : ''}
    ${per[ed] || ''}</div>`;
  return `<div class="card" data-g="zaal"><h3>Zaal-tv <span class="note" style="margin-left:auto">staat altijd aan op ingang ${zaalIn() + 1 || '–'}</span></h3>
    <div class="zgrid">${A.SCENES.filter(([k]) => k !== 'eigen').map(([k, n]) => `<button class="sbtn zt ${z.scene === k ? 'on' : ''}" data-zs="${k}"><img src="thumbs/${k}.jpg" alt="" loading="lazy" decoding="async"><span>${esc(n)}</span>${ZN[k] ? `<em>📝 ${esc(ZN[k])}</em>` : ''}${window.RegieSfx?.isMuted?.(k) ? '<b class="zmute" title="Geluid uit">🔇</b>' : ''}<b class="zgear" data-zedit-k="${k}" title="Instellingen van deze animatie (zonder te starten)">⚙</b>${k === 'logo' ? '' : `<b class="zdel" data-zdel-k="${k}" title="Animatie verwijderen (met code)">🗑</b>`}${zNextOf(k) ? `<i class="znx">⏭ ${esc((A.SCENES.find(([q]) => q === zNextOf(k).next) || [, ''])[1])}</i>` : ''}</button>`).join('')}${myTiles()}</div>
    ${edBlock}
    <div class="row"><button class="sbtn" data-zgo>↻ Opnieuw</button><button class="sbtn" data-zwin>Zaal-tv venster</button><button class="sbtn ${z.oefen ? 'red on' : ''}" data-zoefen>${z.oefen ? '● Oefenmodus aan' : 'Oefenmodus'}</button></div>
    ${(() => { const sc = window.RegieSfx?.cfg || { on: true, vol: 0.8 }; return `<div class="row sfxrow"><label><input type="checkbox" data-sfxon ${sc.on ? 'checked' : ''}> 🔊 Geluid bij animaties</label><label class="sfxvol">volume <input type="range" min="0" max="100" value="${Math.round(sc.vol * 100)}" data-sfxvol><output>${Math.round(sc.vol * 100)}%</output></label><button class="sbtn" data-sfxtest>Test</button></div>`; })()}
    <div class="row"><button class="sbtn on" data-txed="${esc(z.scene)}" title="Elke tekst in elke animatie zelf aanpassen">✏️ Alle teksten aanpassen${Object.keys(S.zaal.txo || {}).length ? ` (${Object.keys(S.zaal.txo).length} eigen)` : ''}</button></div>
    <details class="ztrbox"${live.ztrOpen ? ' open' : ''}><summary>Overgangen per animatie</summary>
      <div class="ztrlist">${A.SCENES.map(([k, n]) => `<label><span>${esc(n)}</span><select data-ztr="${k}">${A.ZTR.map(([v, l]) => `<option value="${v}" ${A.ZTR_OF(z, k) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`).join('')}</div>
      <p class="note">Hoe elke animatie in beeld komt. <b>Overvloeien</b> = zacht (standaard), <b>Witte flits</b> = knal, <b>Confetti-veeg</b> = schuine veeg met confetti, <b>Bumper</b> = 2 tellen logo-filmpje met whoosh ertussen (handig tussen acts en intermezzo's), <b>Direct</b> = meteen.</p></details>
    <div class="row"><label>Ansichtkaart → Live vanoet → act</label><button class="sbtn ${z.zhand !== 'auto' ? 'on' : ''}" data-zhandset="">👆 Zelf tikken</button><button class="sbtn ${z.zhand === 'auto' ? 'on' : ''}" data-zhandset="auto">⏭ Vanzelf</button></div><p class="note">Bij <b>Zelf tikken</b> blijft elke animatie staan tot jij op de iPad op <b>▶ VERDER</b> tikt (de grote groene knop). Dan komt de volgende met dezelfde vloeiende overgang. Na de act gaat VOLGENDE weer naar het volgende punt van het draaiboek. Tijdens de oefenavond loopt het altijd vanzelf.</p>
    <details class="ztrbox"${live.zxOpen ? ' open' : ''} data-zx><summary>⏱ Hoe lang elke animatie duurt + wat er daarna vanzelf komt (animatie én 🎥 camera)</summary>
      <div class="zxlist">${A.SCENES.map(([k, n]) => { const r = zNextOf(k); return `<label><span>${esc(n)}</span><select data-zxn="${k}"><option value="">— niets, blijft staan —</option>${A.SCENES.filter(([q]) => q !== k).map(([q, m]) => `<option value="${q}" ${r?.next === q ? 'selected' : ''}>→ ${esc(m)}</option>`).join('')}</select><input type="number" min="0" max="3600" step="0.5" data-zxs="${k}" value="${zSecRaw(k) ?? ''}" placeholder="${ZNEXT_DEF[k] ?? 6}" title="na hoeveel seconden (leeg = als de animatie klaar is)"><small>s</small><button class="dbcam ${ZCAM[k] ? 'on' : ''}" data-zcam="${k}" title="Welke camera komt er als deze animatie klaar is">🎥 ${ZCAM[k] ? esc(camDesc(ZCAM[k], true) + ' · ' + camWhen({ w: 'end', ...ZCAM[k] })) : 'camera'}</button></label>`; }).join('')}</div>
      <p class="note"><b>Seconden</b> = hoe lang de animatie in beeld blijft voordat de volgende vanzelf begint (dit staat ook als ⏱ op de iPad, in de oefenavond en op het afgedrukte draaiboek). Leeg = de standaardtijd (grijs). Kies per animatie welke animatie er <b>direct daarna</b> vanzelf begint. Het getal is na hoeveel seconden; leeg = zodra de animatie klaar is (grijze waarde). Bij <b>Aftellen 14.11</b> tellen de seconden vanaf 14.11 uur, bij de <b>prins in eigen tempo</b> vanaf het 11e punt. Zelf een andere animatie kiezen stopt de automatische stap. Op de tegel zie je ⏭ wat er daarna komt.</p></details>
    ${hid.length ? `<details class="ztrbox zdelbox"${live.zdOpen ? ' open' : ''} data-zd><summary>🗑 Verwijderde animaties (${hid.length})</summary>
      <div class="zdlist">${hid.map((k) => `<div class="zdrow"><img src="thumbs/${k}.jpg" alt="" loading="lazy"><span>${esc(zName(k))}</span><button class="sbtn" data-zundel="${k}">↩ Terugzetten</button></div>`).join('')}</div>
      <p class="note">Verwijderde animaties staan niet meer bij de tegels, niet op de iPad en kunnen niet starten. Terugzetten kan altijd, met de code.</p></details>` : ''}
    <details class="ztrbox"${live.znOpen ? ' open' : ''} data-zn><summary>Notities per animatie</summary>
      <div class="znlist">${A.SCENES.map(([k, n]) => `<label><span>${esc(n)}</span><input type="text" maxlength="80" data-znote="${k}" value="${esc(ZN[k] || '')}" placeholder="bv. pas starten als Freddy zwaait"></label>`).join('')}</div>
      <p class="note">Alleen voor jou: de notitie staat geel onder de tegel, hier en op de afstandsbediening. Op de zaal-tv zie je er niets van.</p></details>
    <p class="note">Elke knop start de animatie direct. <b>Zaal-tv venster</b> = apart beeld voor de grote tv in de zaal (los van de uitzending). Wat je hier kiest zie je ook op <b>ingang ${zaalIn() + 1 || '3'}</b>: kies die in het programma om het in de uitzending te zetten. <b>Intro-film</b> speelt je intro (met geluid) en gaat daarna vanzelf over in het bewegende logo. De intro staat ook in de media pool als <i>Intro Vastelaovend.mp4</i>.</p>
  </div>`;
}
const grp = (e) => e.target.closest('.card')?.dataset.g;
const grpObj = (g) => (g === 'trans' ? S.trans : S[g]);
keyForm.addEventListener('input', (e) => {
  if (e.target.dataset.zcfr && VB_SLIDE.includes(e.target.dataset.zcfr)) { const k = e.target.dataset.zcfr; S.zaal[k] = String(e.target.value); clearTimeout(live.zcfT); live.zcfT = setTimeout(save, 400); return; }
  if (e.target.dataset.pp !== undefined) {
    fixPeople();
    const i = +e.target.dataset.pp, k = e.target.dataset.pk, p = S.dsk1.people[i];
    if (p) { p[k] = e.target.value; if (i === S.dsk1.cur) S.dsk1[k] = e.target.value; save(); }
    return;
  }
  if (e.target.dataset.sf === 'cut') { S.sting.cut = +e.target.value; e.target.nextElementSibling.textContent = `${Math.round(S.sting.cut * 100)}%`; save(); return; }
  const g = grp(e), f = e.target.dataset.f; if (!g || !f || ['logo', 'logomedia', 'sting'].includes(f)) return;
  if (e.target.tagName === 'SELECT') return;
  /* zaal-tv-teksten: eerst rustig typen, pas bij "Zet live" (of Enter) naar de zaal */
  if (g === 'zaal' && zTextKey(f)) { zPendMark(e.target, f); return; }
  const o = grpObj(g);
  o[f] = e.target.type === 'range' ? +e.target.value : e.target.value;
  if (e.target.type === 'range') e.target.nextElementSibling.textContent = FMT[e.target.dataset.fmt](+e.target.value);
  if (g === 'count' && f === 'mins' && !S.count.running) S.count.remain = S.count.mins * 60;
  if (g === 'trans' && f === 'bw' && (o.bw > 0) !== !!keyForm.querySelector('[data-f="bc"]')) setTimeout(renderKeysPane, 0);
  save();
});
async function loadLogo(id) {
  const rec = id ? await mediaBlob(id) : null;
  if (!rec) { const img = new Image(); img.src = 'logo-pottentaote.png'; live.logo = img; return; } /* standaard: watermerk Baeker Pottentaote */
  const img = new Image();
  img.onerror = () => { if (live.logo === img) toast('Logo kan niet geladen worden: kies het opnieuw bij Graphics › Logo (of open de show opnieuw)'); };
  img.src = URL.createObjectURL(rec.blob); live.logo = img;
}
keyForm.addEventListener('change', async (e) => {
  if (e.target.dataset.ppimg !== undefined) { papaArr()[+e.target.dataset.ppimg].img = e.target.value; papaLoad(); save(); return; }
  if (e.target.dataset.ppfile !== undefined) {
    const i = +e.target.dataset.ppfile, f = e.target.files?.[0]; if (!f) return;
    const m = await addMedia(f); if (!m || !m.id) return;
    papaArr()[i].img = m.id; papaLoad(); save(); renderKeysPane(); toast(`Foto staat in vakje ${i + 1} (alleen op deze laptop bewaard)`); return;
  }
  if (e.target.dataset.ppcap !== undefined) { papaArr()[+e.target.dataset.ppcap].cap = e.target.value.slice(0, 30); save(); return; }
  if (e.target.dataset.ppmulti !== undefined) { /* meerdere foto's: vullen de lege vakjes op volgorde */
    const fs = [...(e.target.files || [])]; if (!fs.length) return; const P = papaArr(); let put = 0, full = 0;
    for (const f of fs) { const i = P.findIndex((q) => !q.img); if (i < 0) { full++; continue; } const m = await addMedia(f); if (m && m.id) { P[i].img = m.id; put++; } }
    papaLoad(); save(); renderKeysPane(); toast(`${put} foto${put === 1 ? '' : "'s"} in het rolletje gezet${full ? ` (${full} pasten niet meer: alle 14 vakjes vol)` : ''} · alleen op deze laptop bewaard`); return;
  }
});
keyForm.addEventListener('toggle', (e) => { if (e.target.classList?.contains('ppfoto')) live.ppOpen = e.target.open; }, true);
keyForm.addEventListener('toggle', (e) => { if (e.target.classList?.contains('pporde')) live.ppOrdD = !e.target.open; }, true);
/* slepen in het volgordelijstje */
keyForm.addEventListener('pointerdown', (e) => {
  const g = e.target.closest?.('.ppg'), row = g?.closest('.ppo'); if (!row) return; e.preventDefault();
  const rows = [...row.parentNode.querySelectorAll('.ppo')], a = rows.indexOf(row), mid = rows.map((q) => { const r = q.getBoundingClientRect(); return r.top + r.height / 2; }); let b = a; row.classList.add('sleep');
  const mv = (ev) => { row.style.transform = `translateY(${ev.clientY - e.clientY}px)`; const y = mid[a] + ev.clientY - e.clientY; b = mid.reduce((m, q, i) => (Math.abs(q - y) < Math.abs(mid[m] - y) ? i : m), 0); rows.forEach((q, i) => q.classList.toggle('doel', i === b && b !== a)); };
  const up = (ev) => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); rows.forEach((q) => { q.classList.remove('sleep', 'doel'); q.style.transform = ''; }); if (ev.type === 'pointerup') papaMove(a, b); };
  addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
});
/* volgorde van de jongens aanpassen: vakje i een plek omhoog/omlaag (ook al gekozen jongens in de lopende animatie gaan mee) */
keyForm.addEventListener('click', (e) => {
  const b = e.target.closest?.('[data-ppmv]'); if (!b) return;
  const [i, d] = b.dataset.ppmv.split(':').map(Number), j = i + d, P = papaArr(); if (j < 0 || j >= PAPA_N) return;
  document.activeElement?.blur?.();
  [P[i], P[j]] = [P[j], P[i]];
  if (Array.isArray(S.zaal.pps)) S.zaal.pps = S.zaal.pps.map(([t, k]) => [t, k === i ? j : k === j ? i : k]);
  papaLoad(); save(); renderKeysPane(); sendTally(true);
  setTimeout(() => keyForm.querySelector(`[data-ppmv="${j}:${d}"]`)?.focus?.(), 30);
});
keyForm.addEventListener('click', (e) => { const b = e.target.closest?.('[data-ppclr]'); if (!b) return; if (!confirm("Alle foto's uit het rolletje halen? (Ze blijven in de media pool staan.)")) return; papaArr().forEach((q) => { q.img = ''; }); papaLoad(); save(); renderKeysPane(); });
keyForm.addEventListener('input', (e) => { if (e.target.dataset.ppcap !== undefined) { papaArr()[+e.target.dataset.ppcap].cap = e.target.value.slice(0, 30); clearTimeout(live.ppT); live.ppT = setTimeout(save, 400); } });
keyForm.addEventListener('change', async (e) => {
  if (e.target.dataset.zcall !== undefined) { S.zaal.callIn = +e.target.value | 0; save(); sendTally(true); }
  else if (e.target.dataset.zbimg !== undefined) { S.zaal.bmImg = e.target.value; save(); renderKeysPane(); }
  else if (e.target.dataset.zbimgfile !== undefined) {
    const f = e.target.files?.[0]; if (!f) return;
    const m = await addMedia(f); if (!m || !m.id) return;
    S.zaal.bmImg = m.id; save(); renderKeysPane(); toast('Foto van de burgemeester staat klaar (alleen op deze laptop bewaard)');
  }
  else if (e.target.dataset.zimg !== undefined) { S.zaal.callImg = e.target.value; callPicLoad(); save(); renderKeysPane(); }
  else if (e.target.dataset.zimgfile !== undefined) {
    const f = e.target.files?.[0]; if (!f) return;
    const m = await addMedia(f); if (!m || !m.id) return;
    S.zaal.callImg = m.id; S.zaal.callIn = 0; callPicLoad(); save(); renderKeysPane(); toast('Foto staat klaar voor de videobel (alleen op deze laptop bewaard)');
  }
});
keyForm.addEventListener('change', async (e) => {
  const f = e.target.dataset.f, g = grp(e);
  if (e.target.dataset.box !== undefined) { S.ss.boxes[+e.target.dataset.box] = +e.target.value; renderBuses(); save(); return; }
  if (g === 'key' && f === 'src') { S.key.src = +e.target.value; save(); }
  if (f === 'sting') { S.sting.mediaId = e.target.value; await loadSting(S.sting.mediaId); setTimeout(renderKeysPane, 600); save(); }
  if (f === 'presfile' && e.target.files.length) { await loadPresFiles(e.target.files); return; }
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
  else if (ds.gs) { S.dsk1.gs = ds.gs; logEv(`Huisstijl: ${ds.gs}`); }
  else if (ds.gsnd) S.dsk1.gsnd = S.dsk1.gsnd === '0' ? '1' : '0';
  else if (ds.dsko !== undefined) { S.dsk1.out = +ds.dsko; dskOutArm(); }
  else if (ds.person !== undefined) act('person', +ds.person);
  else if (ds.p2 !== undefined) { act('person2', +ds.p2); if (S.dsk1.cur2 >= 0 && !S.dsk1.on) act('on', 'dsk1'); }
  else if (ds.plive !== undefined) { act('person', +ds.plive); if (!S.dsk1.on) act('on', 'dsk1'); }
  else if (ds.pdel !== undefined) {
    fixPeople(); const d = S.dsk1, i = +ds.pdel;
    if (d.people.length > 1) { d.people.splice(i, 1); if (d.cur2 === i) d.cur2 = -1; else if (d.cur2 > i) d.cur2--; if (d.cur > i || d.cur >= d.people.length) d.cur = Math.max(0, d.cur - 1); pickPerson(d.cur); }
  }
  else if (ds.padd !== undefined) {
    fixPeople(); S.dsk1.people.push({ name: '', sub: '' });
    renderKeysPane(); save();
    const ins = $('#keyForm').querySelectorAll('[data-pk="name"]'); ins[ins.length - 1]?.focus();
    return;
  }
  else if (e.target.closest?.('[data-zdel-k]')) { zDel(e.target.closest('[data-zdel-k]').dataset.zdelK); return; }
  else if (ds.zundel) { zUndel(ds.zundel); return; }
  else if (e.target.closest?.('[data-zedit-k]')) { live.zedit = e.target.closest('[data-zedit-k]').dataset.zeditK; renderKeysPane(); keyForm.querySelector('.zedit')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
  else if (ds.zmsrc) { S.zaal.msrc = ds.zmsrc === 'auto' ? '' : ds.zmsrc; save(); renderKeysPane(); return; }
  else if (ds.zmiccopy !== undefined) { navigator.clipboard?.writeText(micLink()).then(() => toast('Link gekopieerd: stuur hem naar de telefoon in de zaal'), () => toast(micLink())); return; }
  else if (ds.rek) { rekDo(ds.rek); return; }
  else if (ds.akk) { S.zaal.akk = ds.akk === 'uit' ? 'uit' : ''; save(); sendTally(true); renderKeysPane(); return; }
  else if (ds.akkgo !== undefined) { akkGo(); return; }
  else if (ds.akl !== undefined) { if (S.zaal.akh) akkLogo(ds.akl === '1'); save(); sendTally(true); renderKeysPane(); return; }
  else if (ds.zs) { zaalGo(ds.zs); save(); return; }
  else if (ds.zoefen !== undefined) { S.zaal.oefen = S.zaal.oefen ? '' : '1'; save(); sendTally(true); renderKeysPane(); return; }
  else if (ds.zgo !== undefined) { zaalGo(S.zaal.scene); return; }
  else if (ds.zwin !== undefined) { openWin('zaal'); return; }
  else if (ds.zaloc !== undefined) { S.zaal.loc = +ds.zaloc; zActSync(); zaalGo('act'); save(); return; }
  else if (ds.zkloc !== undefined) { S.zaal.loc = +ds.zkloc; zActSync(); zaalGo('kaart'); save(); return; }
  else if (ds.zloc !== undefined) { S.zaal.loc = +ds.zloc; zActSync(); zaalGo('live'); save(); return; }
  else if (ds.zpt) S.zaal.ptitle = ds.zpt;
  else if (ds.zcf !== undefined) S.zaal.callFace = ds.zcf;
  else if (ds.ztw !== undefined) S.zaal.talkw = ds.ztw;
  else if (ds.zvo !== undefined) S.zaal.vbOph = ds.zvo;
  else if (ds.zvl !== undefined) S.zaal.vbLay = ds.zvl;
  else if (ds.zvbf !== undefined) { S.zaal.vbFm = ds.zvbf; S.zaal.vbFeest = vbFeestOf(DB_.idx); }
  else if (ds.zmouth) { mouthPick(ds.zmouth); return; }
  else if (ds.zknip) { knipAuto(ds.zknip, true); return; }
  else if (ds.zknipz) { knipZelf(ds.zknipz); return; }
  else if (ds.zknipx) { knipOvaal(ds.zknipx); return; }
  else if (ds.zmouthx) { S.zaal[ds.zmouthx === 'c' ? 'cmouth' : 'bmouth'] = ''; save(); renderKeysPane(); return; }
  else if (ds.ppom) { const [i, d] = ds.ppom.split(':').map(Number); papaMove(i, i + d); return; }
  else if (ds.pppick !== undefined) { papaPick(ds.pppick === 'terug' ? 'terug' : +ds.pppick); return; }
  else if (ds.zppm !== undefined) { S.zaal.ppman = ds.zppm; zaalGo('paparazzi'); save(); sendTally(true); return; }
  else if (ds.zvrm !== undefined) { S.zaal.vrman = ds.zvrm; zaalGo('vrijthof'); save(); sendTally(true); return; }
  else if (ds.zvrf !== undefined) { vrVind(); return; }
  else if (ds.zpm !== undefined) { S.zaal.pman = ds.zpm; zaalGo('prins'); save(); sendTally(true); return; }
  else if (ds.ztap !== undefined) { pTap(+ds.ztap); return; }
  else if (ds.sj) { sjDo(ds.sj); return; }
  else if (ds.corner) S.dsk2.corner = ds.corner;
  else if (ds.wipe) S.trans.wipe = ds.wipe;
  else if (ds.dve) S.trans.dve = ds.dve;
  else if (ds.dir) S.trans.dir = ds.dir;
  else if (ds.ptk !== undefined) { ptToggle(!live.pt); renderKeysPane(); return; }
  else if (ds.sluma !== undefined) S.sting.luma = !S.sting.luma;
  else if (ds.pmode) S.pres.mode = ds.pmode;
  else if (ds.psrc === 'file') S.pres.src = 'file';
  else if (ds.psrc === 'live' || ds.psrc === 'pick') {
    let i = typeof S.pres.src === 'number' && S.inputs[S.pres.src]?.type === 'screen' ? S.pres.src : S.inputs.findIndex((x) => x.type === 'screen');
    if (i < 0) i = S.inputs.findIndex((x) => x.type === 'none');
    if (i < 0) { toast('Geen vrije ingang: maak er een leeg bij Ingangen'); return; }
    const inp = S.inputs[i]; inp.type = 'screen'; inp.name = 'PowerPoint'; inp.mediaId = ''; S.pres.src = i;
    if (ds.psrc === 'pick' || !live.src[i]?.stream) startScreen(i).then(() => { renderKeysPane(); renderAll(); });
    renderAll();
  }
  else if (ds.pgo !== undefined) { presGo(ds.pgo); return; }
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
  if (A.v === 'ptz') return `<select data-mv>${S.inputs.map((x, i) => [0, 1, 2, 3, -1].map((k) => `<option value="${i}:${k}">${i + 1} ${esc(x.name)} · ${k < 0 ? 'reset' : 'P' + (k + 1)}</option>`).join('')).join('')}</select>`;
  if (A.v === 'person') { fixPeople(); return `<select data-mv>${S.dsk1.people.map((p, i) => `<option value="${i}">${i + 1} ${esc(p.name || '(leeg)')}</option>`).join('')}</select>`; }
  if (A.v === 'scene') return `<select data-mv>${scenes.length ? scenes.map((s) => `<option value="${esc(s.name)}">${esc(s.name)}</option>`).join('') : '<option value="">Geen scènes</option>'}</select>`;
  return `<input type="text" inputmode="decimal" data-mv value="1" style="flex:0 1 70px">`;
}
function renderMacros() {
  if (typing('#macroForm')) return;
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
    const ex = scenes.findIndex((s) => s.name === name), scn = { name, at: Date.now(), data: snapshot() };
    if (ex >= 0) scenes[ex] = scn; else scenes.push(scn);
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

/* ================= UI: regie pane (replay, auto-regie, berichten, logboek) ================= */
function renderDir() {
  if (!paneOn('dir') || typing('#dirForm')) return;
  const r = S.replay, a = S.autodir;
  const camIns = S.inputs.filter((x) => MEDIA_TYPES.includes(x.type) && x.type !== 'image');
  $('#dirForm').innerHTML = `
  <div class="card"><h3>Replay <button class="sbtn red ${r.on ? 'on' : ''}" data-ro="rpon" style="margin-left:auto">${r.on ? 'GEHEUGEN AAN' : 'Geheugen uit'}</button></h3>
    ${r.on ? '' : '<p class="note">Uit = de regie is sneller. Zet aan als je herhalingen wilt laten zien.</p>'}
    <div class="row"><label>Opnemen van</label><select data-r="src"><option value="pgm" ${r.src === 'pgm' ? 'selected' : ''}>Programma</option>${S.inputs.map((x, i) => `<option value="${i}" ${r.src === i ? 'selected' : ''}>${i + 1}  ${esc(x.name)}</option>`).join('')}</select></div>
    <div class="row"><label>Laatste</label>${[5, 8, 12, 20].map((v) => `<button class="sbtn ${r.len === v ? 'on' : ''}" data-rlen="${v}">${v} s</button>`).join('')}</div>
    <div class="row"><label>Snelheid</label>${[[0.25, '25%'], [0.5, '50%'], [1, '100%']].map(([v, n]) => `<button class="sbtn ${r.speed === v ? 'on' : ''}" data-rspd="${v}">${n}</button>`).join('')}</div>
    <div class="row"><button class="sbtn ${r.auto ? 'on' : ''}" data-ro="auto">Daarna terug</button><span class="note" id="rpBuf"></span></div>
    <div class="row"><button class="sbtn red big2" data-ro="air">Replay op programma</button><button class="sbtn big2" data-ro="pvw">In preview</button></div>
    <p class="note">Het geheugen bewaart steeds de laatste 30 seconden (als het aan staat). Toets P = replay.</p>
  </div>
  <div class="card"><h3>Auto-regie <button class="sbtn red ${a.on ? 'on' : ''}" data-ad="on" style="margin-left:auto">${a.on ? 'AAN' : 'Uit'}</button></h3>
    <div class="row"><label>Stand</label><button class="sbtn ${a.mode !== 'act' ? 'on' : ''}" data-admode="praat">🗣 Praten</button><button class="sbtn ${a.mode === 'act' ? 'on' : ''}" data-admode="act">💃 Act (dans &amp; muziek)</button></div>
    <p class="note">${a.mode === 'act' ? 'Act: kiest zelf het shot waar het meest beweegt, wisselt om de paar seconden (nooit twee keer hetzelfde) en pakt om de paar shots het totaalshot. Staat er een camera stil op een leeg stuk, dan gaat hij eerder weg. <b>Kies je zelf een shot</b> (bv. TOTAAL, ook via het draaiboek of de iPad), dan blijft dat staan: de auto-regie wisselt op die camera niet meer zelf, tot je hem opnieuw aanzet.' : "Praten: schakelt vanzelf naar de camera van wie er praat. Werkt met iPhone-camera's (hun microfoon) en video's."}</p>
    <div class="row"><label>Camera's</label>${S.inputs.map((x, i) => `<button class="sbtn ${a.cams.includes(i) ? 'on' : ''}" data-adcam="${i}" title="${esc(x.name)}">${i + 1}</button>`).join('')}</div>
    <div class="row"><label>Totaalshot</label><select data-ad="wide"><option value="">Geen</option>${S.inputs.map((x, i) => `<option value="${i}" ${a.wide !== '' && +a.wide === i ? 'selected' : ''}>${i + 1}  ${esc(x.name)}</option>`).join('')}</select></div>
    <div class="row"><label>Minimaal</label><input type="range" min="1" max="15" step="1" value="${a.hold}" data-ad="hold"><span class="val">${a.hold} s</span></div>
    <div class="row"><label>Gevoeligheid</label><input type="range" min="-70" max="-20" step="1" value="${a.sens}" data-ad="sens"><span class="val">${a.sens} dB</span></div>
    <div class="row"><label>Overgang</label><button class="sbtn ${a.style === 'cut' ? 'on' : ''}" data-adst="cut">Cut</button><button class="sbtn ${a.style === 'auto' ? 'on' : ''}" data-adst="auto">Zoals AUTO</button></div>
    <div class="row adlv" id="adLv"></div>
    <p class="note">Praten er twee tegelijk of is het stil, dan gaat hij naar het totaalshot. Zet je zelf iets anders live (graphics, SuperSource), dan wacht de auto-regie.</p>
    ${camIns.length ? '' : '<p class="note warn">Nog geen camera met geluid.</p>'}
  </div>
  <div class="card"><h3>Bericht aan alle camera's</h3>
    <div class="row talk">${SAY_QUICK.map((q) => `<button class="sbtn" data-sayall="${esc(q)}">${esc(q)}</button>`).join('')}</div>
    <div class="row"><input type="text" id="sayAll" maxlength="80" placeholder="Bericht" aria-label="Bericht aan alle camera's"><button class="sbtn" data-ro="sayall">Stuur</button></div>
    <p class="note">Verschijnt groot op de iPhones. Cameramensen kunnen antwoorden met OK of Probleem.</p>
  </div>
  <div class="card"><h3>Logboek</h3>
    <div class="row"><button class="sbtn" data-ro="chap">Kopieer YouTube-hoofdstukken</button><button class="sbtn" data-ro="logdl">Download</button></div>
    <ol class="steps log" id="logList"></ol>
  </div>`;
  renderDirLog();
}
function renderDirLog() {
  const el = $('#logList'); if (!el) return;
  const tm = (t) => new Date(t).toLocaleTimeString('nl-NL', { hour12: false });
  el.innerHTML = live.log.slice(-40).reverse().map((e) => `<li><span class="mono">${tm(e.t)}</span><span>${esc(e.text)}</span></li>`).join('') || '<li class="note">Nog niets gebeurd</li>';
}
function updateDirLive() {
  const b = $('#rpBuf'); if (b) b.textContent = `Geheugen: ${Math.round(rpSeconds())} s`;
  const l = $('#adLv');
  if (l) l.innerHTML = S.autodir.mode === 'act' ? [...new Set([...S.autodir.cams, ...(S.autodir.wide === '' ? [] : [+S.autodir.wide])])].map((i) => { const pc = clamp((ADM.m[i] ?? 0) / 12, 0, 1) * 100; return `<span class="adm ${S.pgm === i ? 'on' : ''}"><b>${i + 1}</b><i style="width:${pc}%"></i></span>`; }).join('') : S.autodir.cams.map((i) => { const d = AD.lv[i] ?? -90, pc = clamp((d + 70) / 50, 0, 1) * 100; return `<span class="adm ${S.pgm === i ? 'on' : ''}"><b>${i + 1}</b><i style="width:${pc}%"></i></span>`; }).join('');
}
const dirForm = $('#dirForm');
dirForm.addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset, a = S.autodir;
  if (d.rlen) S.replay.len = +d.rlen;
  else if (d.rspd) S.replay.speed = +d.rspd;
  else if (d.ro === 'auto') S.replay.auto = !S.replay.auto;
  else if (d.ro === 'rpon') { S.replay.on = !S.replay.on; toast(S.replay.on ? 'Replay-geheugen aan' : 'Replay-geheugen uit: regie sneller'); }
  else if (d.ro === 'air') { act('replay'); return; }
  else if (d.ro === 'pvw') { if (replayStart(false)) setPvw('rpl'); return; }
  else if (d.ro === 'sayall') { say('all', $('#sayAll').value); $('#sayAll').value = ''; return; }
  else if (d.sayall) { say('all', d.sayall); return; }
  else if (d.ro === 'chap') { const t = chapters(); try { await navigator.clipboard.writeText(t); toast('Hoofdstukken gekopieerd'); } catch (err) { toast(t.split('\n').slice(0, 3).join(' · ')); } return; }
  else if (d.ro === 'logdl') {
    const txt = live.log.map((x) => `${new Date(x.t).toLocaleString('nl-NL')}\t${x.text}`).join('\n') + `\n\nHoofdstukken:\n${chapters()}\n`;
    const url = URL.createObjectURL(new Blob([txt], { type: 'text/plain' }));
    const el = Object.assign(document.createElement('a'), { href: url, download: `regiebank-logboek-${stamp()}.txt` });
    document.body.appendChild(el); el.click(); el.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000); return;
  }
  else if (d.ad === 'on') { a.on = !a.on; if (a.on) live.vcHold = {}; AD.lastSwitch = 0; logEv(`Auto-regie ${a.on ? 'aan' : 'uit'}`); renderAutoSt(); }
  else if (d.adcam !== undefined) { const i = +d.adcam; a.cams = a.cams.includes(i) ? a.cams.filter((x) => x !== i) : [...a.cams, i].sort(); }
  else if (d.adst) a.style = d.adst;
  else if (d.admode) { a.mode = d.admode === 'act' ? 'act' : 'praat'; ADM.dur = 0; ADM.n = 0; logEv(`Auto-regie: stand ${a.mode === 'act' ? 'act (beweging)' : 'praten'}`); renderAutoSt(); }
  else return;
  save(); renderDir();
});
dirForm.addEventListener('input', (e) => {
  const f = e.target.dataset.ad; if (!f || e.target.tagName === 'SELECT') return;
  S.autodir[f] = +e.target.value;
  e.target.nextElementSibling.textContent = f === 'hold' ? `${e.target.value} s` : `${e.target.value} dB`;
  save();
});
dirForm.addEventListener('change', (e) => {
  if (e.target.dataset.r === 'src') { S.replay.src = e.target.value === 'pgm' ? 'pgm' : +e.target.value; live.rp.frames = []; save(); }
  if (e.target.dataset.ad === 'wide') { S.autodir.wide = e.target.value; save(); }
});
function renderAutoSt() { const el = $('#autoSt'); el.hidden = !S.autodir.on; el.textContent = S.autodir.mode === 'act' ? 'AUTO-REGIE · ACT' : 'AUTO-REGIE'; }
/* vanaf de iPad: uit, praten of act */
function adSet(v) { const a = S.autodir; if (v === 'uit') a.on = false; else { a.on = true; live.vcHold = {}; a.mode = v === 'act' ? 'act' : 'praat'; } AD.lastSwitch = 0; ADM.dur = 0; ADM.n = 0; logEv(a.on ? `Auto-regie aan (${a.mode === 'act' ? 'act' : 'praten'})` : 'Auto-regie uit'); renderAutoSt(); save(); if (paneOn('dir')) renderDir(); sendTally(true); }

/* ================= UI: output pane ================= */
let storageTxt = '';
/* opslag-voorspelling: hoeveel opname past er nog, met de huidige instellingen (bitrates zijn de bovengrens, dus eerder te zuinig dan te ruim) */
const recBps = () => {
  const pgm = H >= 4320 ? 100e6 : H >= 2160 ? 45e6 : H >= 1080 ? 12e6 : 6e6, act = S.actClip !== false ? (H >= 1080 ? 5e6 : 3.5e6) : 0;
  const iso = S.iso ? S.inputs.filter((x, i) => (x.type === 'camera' || x.type === 'remote') && live.src[i]?.stream).length * 5e6 : 0;
  return pgm + act + iso + 3 * 128e3;
};
const durTxt = (sec) => { const m = Math.floor(sec / 60); return m >= 60 ? `${Math.floor(m / 60)} u ${pad2(m % 60)} min` : `${m} min`; };
live.store = null;
async function updateStorage() {
  try {
    const e = await navigator.storage?.estimate?.();
    if (e) {
      const free = Math.max(0, (e.quota || 0) - (e.usage || 0)), sec = free / (recBps() / 8);
      live.store = { free, sec, t: Date.now() };
      storageTxt = `Opslag: ${mb(e.usage || 0)} gebruikt, ${mb(free)} vrij · ruimte voor nog ongeveer ${durTxt(sec)} opname`;
      /* tijdens de opname: op tijd waarschuwen */
      if (live.recorder) for (const [lim, msg] of [[20 * 60, 'nog maar ±20 min'], [5 * 60, 'nog maar ±5 min! Stop overbodige opnames of maak ruimte']]) {
        if (sec < lim && !(live.storeWarn || {})[lim]) { live.storeWarn = { ...(live.storeWarn || {}), [lim]: 1 }; toast(`⚠️ Opslag bijna vol: ${msg} opname`); logEv(`Opslag bijna vol (${durTxt(sec)} over)`); }
      }
    }
  } catch (err) { storageTxt = ''; }
}
setInterval(() => { updateStorage(); }, 30000);
function renderBackups() {
  const el = document.getElementById('bkList'); if (!el) return;
  const list = backups();
  el.innerHTML = fbkHtml() + `<div class="row"><button class="sbtn" data-o="bknow">Nu back-up maken</button><span class="note">${list.length} back-up${list.length === 1 ? '' : 's'}</span></div>`
    + list.map((b, i) => `<div class="row"><span class="mono" style="flex:1">${esc(new Date(b.at).toLocaleString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))}</span><button class="sbtn" data-o="bkrestore" data-i="${i}">Terugzetten</button></div>`).join('');
}
function renderOut() {
  if (!paneOn('out') || typing('#outForm')) return;
  setTimeout(renderBackups, 0);
  const mime = pickMime();
  $('#outForm').innerHTML = `
  <div class="card"><h3>Tv's via netwerk</h3>
    <p class="note">Open op een smart-tv, Fire TV, laptop of computer aan de tv dit adres. Vul de regiecode in en tik op Start. Je krijgt hier de vraag om het scherm toe te staan.</p>
    <div class="tvcode"><span class="mono">${esc(baseUrl().replace(/^https?:\/\//, ''))}tv.html</span><b class="mono">${esc(room)}</b></div>
    <div class="remote"><div class="qr">${qrSvg(tvLink('pgm'))}</div><div class="rinfo">
      <div class="row"><button class="sbtn" data-o="copytv">Link programma</button><button class="sbtn" data-o="copytvmv">Link multiview</button></div>
      <p class="note">Multiview is handig als regiemonitor naast je.</p></div></div>
    <div class="row"><span class="note">Tv-kwaliteit</span><button class="sbtn ${tvQ() === 'snel' ? 'on' : ''}" data-tvq="snel">Vloeiend (720p)</button><button class="sbtn ${tvQ() === 'scherp' ? 'on' : ''}" data-tvq="scherp">Scherp (volle resolutie)</button></div>
    ${Object.entries(live.tvs).map(([id, t]) => `<div class="row mrow"><span class="mk">${t.view === 'mv' ? 'MV' : 'PGM'}</span><span class="mname">${esc(t.name)}</span><span class="note" data-tvst="${esc(id)}">${esc(t.state)}</span><button class="sbtn x" data-tvstop="${esc(id)}">Stop</button></div>`).join('') || '<p class="note">Nog geen tv verbonden.</p>'}
    ${Object.keys(live.tvs).length > 2 ? '<p class="note warn">Elke tv kost rekenkracht. Meer dan 3 tegelijk kan de iPad warm en traag maken; gebruik dan een laptop als regie.</p>' : ''}
  </div>
  <div class="card"><h3>Opnemen</h3>
    <div class="row"><button class="sbtn red ${live.recorder ? 'on' : ''}" data-o="rec">${live.recorder ? 'Stop opname' : 'Start opname'}</button><span class="note">${mime ? esc(mime.split(';')[0]) + `, ${resName(S.res)}` : 'Niet ondersteund'}</span></div>
    <div class="row"><button class="sbtn ${S.actClip !== false ? 'on' : ''}" data-o="actclip">🎬 Filmpje per act</button><span class="note">Tijdens de opname komt er per draaiboekpunt ook een los filmpje (lichter, makkelijk te versturen). Stukjes korter dan 8 s worden niet bewaard.</span></div>
    ${(() => { const A = live.recs.filter((r) => r.act && r.done); return A.length ? `<div class="row"><button class="sbtn on" data-o="actshare">📤 Act-filmpjes delen (${A.length})</button><button class="sbtn" data-o="actdl">⬇ Alle act-filmpjes downloaden</button><span class="note">Delen opent het deelmenu (bv. WhatsApp-groep). ${mb(A.reduce((n, r) => n + (r.size || r.blob?.size || 0), 0))} in totaal.</span></div>` : ''; })()}
    <div class="row"><button class="sbtn ${S.iso ? 'on' : ''}" data-o="iso">ISO per camera</button><span class="note">Neemt camera's ook los op</span></div>
    <p class="note">Wordt elke seconde opgeslagen. Valt de iPad uit, dan blijft de opname tot dat moment bewaard. ${esc(storageTxt)}</p>
    <div class="recs">${live.recs.map((r, k) => `<div class="row rec-row"><span class="note" style="flex:1 1 100%">${esc(r.name)} · ${r.dur ? Math.round(r.dur) + ' s' : '—'} · ${mb(r.size || r.blob?.size || 0)}${r.done ? '' : ' · <span class="warn">bezig</span>'}</span>${r.done ? `<button class="sbtn" data-share="${k}">Bewaar / deel</button><button class="sbtn" data-dl="${k}">Download</button><button class="sbtn x" data-delrec="${k}">Verwijder</button>` : ''}</div>`).join('') || '<p class="note">Nog geen opnames.</p>'}</div>
  </div>
  <div class="card" data-g="beeld"><h3>Beeld</h3>
    <div class="row"><label>Resolutie</label><button class="sbtn ${S.res === '720' ? 'on' : ''}" data-res="720">720p</button><button class="sbtn ${S.res === '1080' ? 'on' : ''}" data-res="1080">1080p</button><button class="sbtn ${S.res === '2160' ? 'on' : ''}" data-res="2160">4K</button><button class="sbtn ${S.res === '4320' ? 'on' : ''}" data-res="4320">8K</button></div>
    <div class="row"><label>Beelden/sec</label>${[25, 30, 60].map((f) => `<button class="sbtn ${S.fps === f ? 'on' : ''}" data-fps="${f}">${f}</button>`).join('')}<span class="note">${live.perfMs ? `regie gebruikt ${Math.round(live.perfMs / (10 / S.fps))}% van de tijd per beeld` : ''}</span></div>
    <div class="row"><label>Mac-camera</label><button class="sbtn ${S.macCam ? 'on' : ''}" data-maccam="1">${S.macCam ? 'Aan' : 'Uit'}</button><span class="note">De ingebouwde camera van de laptop. Uit = sneller; gebruik een kabel- of iPhone-camera.</span></div>
    <div class="row"><label>Lichte modus</label><button class="sbtn ${S.lite ? 'on' : ''}" data-lite="1">${S.lite ? 'Aan' : 'Uit'}</button><span class="note">Multiview en replay-geheugen op halve snelheid; programma en tv blijven vloeiend.</span></div>
    <div class="row"><label>Bewaker</label><button class="sbtn ${S.bewaak !== false ? 'on' : ''}" data-bewaak="1">${S.bewaak !== false ? 'Aan' : 'Uit'}</button><span class="note">Hapert een animatie, dan wordt die ene vanzelf lichter gezet. De andere blijven op volle kwaliteit.</span></div>${anOn() ? '<div class="row"><label>Soepeltest</label><button class="sbtn" data-o="soep">Openen</button><span class="note">Speelt alle animaties kort af en meet of ze soepel lopen.</span></div>' : ''}
    ${H > 1080 ? `<p class="note">${resName(S.res)}: ${W}×${H}. Haal het scherpste beeld via de kabel-uitgang (HDMI) op een ${resName(S.res)}-tv. Camera's leveren meestal 1080p of 4K; dat wordt netjes opgeschaald, graphics en tekst zijn wél echt ${resName(S.res)}. Vraagt veel van de Mac: wordt hij warm of schokkerig, kies dan 4K of 1080p.</p>` : ''}
    <div class="row"><label>Rekenen</label><button class="sbtn ${S.gpu ? 'on' : ''}" data-o="gpu">Grafische chip</button><span class="note">${live.gl ? 'Actief (GPU)' : S.gpu ? 'Niet beschikbaar, processor wordt gebruikt' : 'Processor (CPU)'}</span></div>
    <div class="row"><label>Volledige regie</label><button class="sbtn" data-o="regieweg">${regieWeg() ? 'Terughalen' : 'Weghalen'}</button><span class="note">${regieWeg() ? "Camera's, CUT/AUTO en de multiview staan nu weg, maar alles is bewaard." : "Haalt camera's, CUT/AUTO en de multiview weg. Dan zie je alleen nog de animaties. Alles blijft bewaard."}</span></div>
  </div>
  <div class="card"><h3>Livestream (WHIP)</h3>
    <div class="row"><label>WHIP-adres</label><input type="text" data-st="url" value="${esc(S.stream.url)}" placeholder="https://…" autocomplete="off" spellcheck="false"></div>
    <div class="row"><label>Token</label><input type="text" data-st="token" value="${esc(S.stream.token)}" placeholder="optioneel" autocomplete="off" spellcheck="false" class="secret"></div>
    <div class="row"><button class="sbtn red ${live.whip ? 'on' : ''}" data-o="stream">${live.whip ? 'Stop stream' : 'Start stream'}</button><span class="note" id="streamState">${esc(streamState)}</span></div>
    <p class="note">Werkt met diensten die WHIP ondersteunen, zoals Cloudflare Stream. Die kan het weer doorsturen naar YouTube of Twitch.</p>
  </div>
  <div class="card"><h3>Show bewaren / openen</h3>
    <div class="row"><button class="sbtn on" data-o="showexp">Show exporteren</button><span class="sbtn file">Show openen<input type="file" accept=".regiebank" data-f="showimp"></span></div>
    <p class="note"><b>Automatisch opslaan staat altijd aan:</b> elke wijziging wordt meteen op dit apparaat bewaard (zie ✓ OPGESLAGEN bovenin). Elke 5 minuten maakt de regie ook een back-up in de browser, en elk uur een bestand op de Mac (als je dat hieronder aanzet). Hieronder kun je een eerdere stand terugzetten.</p>
    <div id="bkList"></div>
    <p class="note">Bewaart alles in één bestand: foto's, films, teksten, draaiboek, kleuren, notities, ATEM, geluiden, ingangen, graphics, macro's, toetsen en instellingen. Open het op een andere Mac, iPad of pc via regiebank.vercel.app › Uitvoer › Show openen. Opnames zitten er niet in (die download je los), wachtwoorden, de pincode en de koppeling met je iPad ook niet. Camera's kies je op het nieuwe apparaat opnieuw (knop bij Ingangen).</p>
  </div>
  <div class="card"><h3>Tv / beamer via kabel (geen wifi nodig)</h3>
    <div class="row"><button class="sbtn" data-o="win">Kabel-uitgang programma</button><button class="sbtn" data-o="winmv">Kabel-uitgang multiview</button></div>
    <div class="row"><button class="sbtn" data-o="fs">Schermvullend hier</button><button class="sbtn" data-o="still">Still</button></div>
    <p class="note">Sluit de tv aan met HDMI of USB-C, open een kabel-uitgang, sleep het venster naar de tv en klik erin voor schermvullend. <b>Belangrijk voor vloeiend beeld:</b> zet de tv als <b>uitgebreid scherm</b>, niet als spiegel (Systeeminstellingen › Beeldschermen › Gebruik als: Uitgebreid scherm). Spiegelen laat de Mac het hele regiescherm in tv-resolutie tekenen en maakt alles schokkerig. Een iPad kan ook als tv: zet hem via Sidecar (Mac › Beeldscherm) met een kabel als tweede scherm.</p>
    <p class="note">Camera's zonder wifi: een USB-webcam, een HDMI-naar-USB-capturestick of een iPhone met kabel (Continuity Camera) verschijnen bij Ingangen › Camera. De regie werkt na één keer openen ook zonder internet.</p>
  </div>
  <div class="card"><h3>Afstandsbediening</h3>
    <div class="remote"><div class="qr">${qrSvg(ctlLink())}</div><div class="rinfo"><p class="note">Scan met een telefoon om de regie op afstand te bedienen: schakelen, graphics, presentatie en macro's.</p>
    <div class="row"><button class="sbtn" data-o="copyctl">Kopieer link</button><button class="sbtn" data-o="panelwin">Paneel-venster (kabel)</button></div>
    <p class="note">Met een USB-C-kabel: zet de iPad als tweede scherm (Sidecar), klik op Paneel-venster en sleep dat venster naar de iPad. Werkt zonder internet.</p></div></div>
  </div>
  <div class="card"><h3>Apparaten</h3>
    <p class="note mono">Regie ${esc(room)}</p>
    ${approved.map((a, k) => `<div class="row mrow"><span class="mk">${a.kind === 'ctl' ? 'AFST' : a.kind === 'tv' ? 'TV' : 'CAM'}</span><span class="mname">${esc(a.name)}</span><button class="sbtn x" data-revoke="${k}">Intrekken</button></div>`).join('') || '<p class="note">Nog geen toegestane apparaten.</p>'}
    <div class="row"><button class="sbtn" data-o="newroom">Nieuwe regiecode</button></div>
  </div>
  <div class="card" data-g="turn"><h3>Camera via 4G / ander netwerk (TURN)</h3>
    <div class="row"><label>TURN-adres</label><input type="text" data-turn="url" value="${esc(S.turn.url)}" placeholder="turns:turn.voorbeeld.nl:443" autocomplete="off" spellcheck="false"></div>
    <div class="row"><label>Gebruiker</label><input type="text" data-turn="user" value="${esc(S.turn.user)}" autocomplete="off" spellcheck="false"></div>
    <div class="row"><label>Wachtwoord</label><input type="text" data-turn="cred" value="${esc(S.turn.cred)}" autocomplete="off" spellcheck="false" class="secret"></div>
    <p class="note">Nodig als iPhone en iPad niet op hetzelfde wifi zitten. Gegevens krijg je bij een TURN-dienst (bijv. Cloudflare of Metered). Ze worden alleen op dit apparaat bewaard en naar toegestane iPhones gestuurd.</p>
  </div>
  <div class="card"><h3>Overig</h3>
    <div class="row"><button class="sbtn ${SAFE.on ? 'on' : ''}" data-o="safe">Lege ingang blokkeren</button><span class="note">${SAFE.on ? 'Aan: een ingang zonder beeld gaat pas live als je nog een keer drukt; preview zonder beeld knippert rood' : 'Uit: alles gaat meteen live'}</span></div>
    <div class="row"><button class="sbtn ${FE.on ? 'on' : ''}" data-o="fe">Vier-ogen</button><span class="note">${FE.on ? 'Aan: herstellen, back-up terugzetten, andere show openen, showklok wissen, nieuwe koppelcode, code wijzigen en sneltoetsen terugzetten moeten ook op de iPad bevestigd worden (geen iPad = code typen)' : 'Uit: zware acties alleen op de regie bevestigen'}</span></div>
    <div class="row"><button class="sbtn" data-o="reset">Instellingen herstellen</button></div>
  </div>`;
}
$('#outForm').addEventListener('change', (e) => { if (e.target.dataset.f === 'showimp' && e.target.files[0]) { importShow(e.target.files[0]); e.target.value = ''; } if (e.target.dataset.f === 'fbkimp' && e.target.files[0]) { fbkOpen(e.target.files[0]); e.target.value = ''; } });
function macCamZet() {
  S.macCam = !S.macCam; save(); renderOut();
  S.inputs.forEach((x, i) => {
    if (x.type !== 'camera') return;
    const d = (live.devices || []).find((z) => z.deviceId === live.src[i]?.stream?.getVideoTracks()[0]?.getSettings().deviceId || z.deviceId === x.deviceId);
    if (!S.macCam ? isBuiltinCam(d) || !live.src[i]?.stream : !live.src[i]?.stream) startCamera(i);
  });
  toast(S.macCam ? 'Mac-camera mag weer gebruikt worden' : 'Mac-camera staat uit');
}
$('#outForm').addEventListener('input', (e) => {
  const k = e.target.dataset.st, t = e.target.dataset.turn;
  if (k) { S.stream[k] = e.target.value; save(); }
  if (t) { S.turn[t] = e.target.value; save(); }
});
$('#outForm').addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.share) return shareRec(live.recs[+b.dataset.share]);
  if (b.dataset.dl) return downloadRec(live.recs[+b.dataset.dl]);
  if (b.dataset.delrec) { if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Zeker?'; return; } return deleteRec(live.recs[+b.dataset.delrec]); }
  if (b.dataset.tvq) { try { localStorage.setItem('regiebank-tvq2', b.dataset.tvq); } catch (err) { /* */ } Object.keys(live.tvs).forEach((id) => { const t = live.tvs[id]; startTv({ from: id, view: t.view, name: t.name }); }); renderOut(); return; }
  if (b.dataset.revoke) { const a = approved.splice(+b.dataset.revoke, 1)[0]; if (a && live.tvs[a.id]) stopTv(a.id); saveApproved(); renderOut(); return; }
  if (b.dataset.tvstop) { live.sig?.send({ type: 'deny', to: b.dataset.tvstop }); stopTv(b.dataset.tvstop); return; }
  if (b.dataset.fps) { if (live.recorder || live.whip) { toast('Stop eerst opname/stream'); return; } S.fps = +b.dataset.fps; perfWarned = false; bewReset(); save(); renderOut(); return; }
  if (b.dataset.maccam) {
    macCamZet();
    return;
  }
  if (b.dataset.bewaak) { S.bewaak = S.bewaak === false; bewReset(); save(); renderOut(); return; }
  if (b.dataset.lite) { S.lite = !S.lite; perfWarned = true; save(); renderOut(); return; }
  if (b.dataset.res) {
    if (live.recorder || live.whip) { toast('Stop eerst opname/stream'); return; }
    setRes(b.dataset.res); save(); renderOut(); return;
  }
  const o = b.dataset.o;
  if (o === 'soep') { soepOpen(true); return; }
  if (o === 'regieweg') { const w = !regieWeg(); setRegieWeg(w); toast(w ? 'Alleen de animaties zijn er nog. Terughalen: ⚙ Instellingen › Kwaliteit' : 'De volledige regie is terug'); return; }
  if (o === 'rec') { act('rec'); setTimeout(renderOut, 50); }
  if (o === 'iso') { S.iso = !S.iso; save(); renderOut(); }
  if (o === 'actclip') { S.actClip = S.actClip === false; save(); if (live.recorder) { if (S.actClip) actRecStart(DB_.idx); else actRecStop(); } renderOut(); }
  if (o === 'actshare') actShare();
  if (o === 'actdl') { (async () => { for (const r of actRecs()) { await downloadRec(r); await new Promise((ok) => setTimeout(ok, 700)); } })(); }
  if (o === 'gpu') { S.gpu = !S.gpu; initGL(); save(); renderOut(); }
  if (o === 'stream') { if (live.whip) stopStream(); else startStream(); }
  if (o === 'fs') openFs();
  if (o === 'win') openWin();
  if (o === 'winmv') openWin('mv');
  if (o === 'showexp') exportShow();
  if (o === 'bkrestore') restoreBackup(+b.dataset.i);
  if (o === 'bknow') { makeBackup(true); renderBackups(); toast('Back-up gemaakt'); }
  if (o === 'fbkdir') fbkPick();
  if (o === 'fbkdl') { FBK.mode = 'dl'; fbkSave(); fbkWrite('klik'); toast('Elk uur komt er een back-up-bestand in Downloads'); }
  if (o === 'fbknow') { if (await fbkWrite('klik')) toast('Back-up-bestand bewaard'); }
  if (o === 'fbkoff') fbkOff();
  if (o === 'still') still();
  if (o === 'copytv' || o === 'copytvmv') { const l = tvLink(o === 'copytvmv' ? 'mv' : 'pgm'); try { await navigator.clipboard.writeText(l); toast('Link gekopieerd'); } catch (err) { toast(l); } }
  if (o === 'panelwin') { openPanel(); return; }
  if (o === 'copyctl') { try { await navigator.clipboard.writeText(ctlLink()); toast('Link gekopieerd'); } catch (err) { toast(ctlLink()); } }
  if (o === 'newroom') {
    fourEyes('Nieuwe koppelcode (alle iPads en camera\'s raken los)', () => {
      room = RBSignal.rid(8); try { localStorage.setItem('regiebank-room', room); } catch (err) { /* */ }
      live.sig?.close(); initSignal(); renderInputs(); renderOut(); toast(`Nieuwe code ${room}; scan de QR-codes opnieuw`);
    });
  }
  if (o === 'reset') {
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Zeker weten?'; return; }
    b.dataset.sure = ''; b.textContent = 'Instellingen herstellen';
    fourEyes('Alle instellingen herstellen', () => {
      for (let i = 0; i < N; i++) stopSource(i);
      try { localStorage.removeItem('regiebank'); localStorage.removeItem('regiebank-macros'); } catch (err) { /* */ }
      S.inputs = defInputs(); S.macros = defMacros(); S.pgm = 6; S.pvw = 0;
      S.inputs.forEach((x, i) => startInput(i));
      renderAll(); toast('Instellingen hersteld');
    });
  }
  if (o === 'fe') feSet(!FE.on);
  if (o === 'safe') { SAFE.on = !SAFE.on; try { localStorage.setItem('regiebank-safe', SAFE.on ? '1' : '0'); } catch (err) { /* */ } toast(SAFE.on ? 'Lege ingang blokkeren aan' : 'Lege ingang blokkeren uit'); logEv(`Lege ingang blokkeren ${SAFE.on ? 'aan' : 'uit'}`); renderOut(); sendTally(true); }
});

/* ================= toetsenbord (instelbaar) ================= */
const KB_ACTIONS = (() => {
  const L = [];
  for (let i = 0; i < N; i++) L.push([`pvw:${i}`, `Preview ${i + 1}`, 'Preview']);
  [['ss', 'SSRC'], ['rpl', 'RPL'], ['black', 'BLK'], ['bars', 'BARS']].forEach(([v, n]) => L.push([`pvw:${v}`, `Preview ${n}`, 'Preview']));
  for (let i = 0; i < N; i++) L.push([`pgm:${i}`, `Program ${i + 1}`, 'Program']);
  [['ss', 'SSRC'], ['rpl', 'RPL'], ['black', 'BLK'], ['bars', 'BARS']].forEach(([v, n]) => L.push([`pgm:${v}`, `Program ${n}`, 'Program']));
  L.push(['db:next', 'Draaiboek volgende', 'Draaiboek'], ['db:prev', 'Draaiboek vorige', 'Draaiboek'], ['panic', 'NOODKNOP (logo op alles)', 'Overgang'], ['cut', 'CUT', 'Overgang'], ['auto', 'AUTO', 'Overgang'], ['ftb', 'FTB', 'Overgang'], ['tbar:+', 'T-bar omlaag', 'Overgang'], ['tbar:-', 'T-bar omhoog', 'Overgang']);
  STYLES.forEach(([v, n]) => L.push([`style:${v}`, n, 'Overgang']));
  L.push(['pt', 'PREV TRANS aan/uit', 'Overgang']);
  L.push(['pauze', 'Pauzestand aan/uit', 'Overgang']);
  L.push(['ptap:1', '11 punten: volgend punt', 'Zaal-tv'], ['ptap:-1', '11 punten: punt terug', 'Zaal-tv']);
  L.push(['zkaart', 'Ansichtkaart (huidige plaats)', 'Zaal-tv']);
  [0.5, 1, 2].forEach((r) => L.push([`rate:${r}`, `Duur ${String(r).replace('.', ',')} s`, 'Overgang']));
  [['key', 'KEY 1'], ['dsk1', 'NAAM'], ['dsk2', 'LOGO'], ['ticker', 'TEKST'], ['pres', 'DIA'], ['count', 'KLOK'], ['brb', 'PAUZE']].forEach(([v, n]) => L.push([`tog:${v}`, n, 'Keys']));
  for (let i = 0; i < 8; i++) L.push([`macro:${i}`, `Macro ${i + 1}`, "Macro's"]);
  L.push(['replay', 'REPLAY', 'Overig'], ['rec', 'Opname start/stop', 'Overig'], ['still', 'Still maken', 'Overig'], ['fs', 'Schermvullend', 'Overig'], ['pres:prev', 'Vorige dia', 'Presentatie'], ['pres:next', 'Volgende dia', 'Presentatie'], ['pres:first', 'Eerste dia', 'Presentatie']);
  return L;
})();
const KB_DEFAULT = (() => {
  const m = {};
  for (let i = 0; i < N; i++) { m[`Digit${i + 1}`] = `pvw:${i}`; m[`Shift+Digit${i + 1}`] = `pgm:${i}`; m[`Numpad${i + 1}`] = `pvw:${i}`; }
  Object.assign(m, {
    Digit9: 'pvw:ss', 'Shift+Digit9': 'pgm:ss', Digit0: 'pvw:black', 'Shift+Digit0': 'pgm:black', Minus: 'pvw:rpl', 'Shift+Minus': 'pgm:rpl',
    Space: 'cut', Enter: 'auto', NumpadEnter: 'auto', Numpad0: 'cut', KeyF: 'ftb', ArrowDown: 'tbar:+', ArrowUp: 'tbar:-',
    KeyQ: 'style:mix', KeyW: 'style:dip', KeyE: 'style:wipe', KeyA: 'style:push', KeyD: 'style:sting', KeyY: 'style:dve', KeyU: 'pt', KeyJ: 'ptap:1', 'Shift+KeyJ': 'ptap:-1',
    KeyZ: 'rate:0.5', KeyX: 'rate:1', KeyV: 'rate:2',
    KeyK: 'tog:key', KeyN: 'tog:dsk1', KeyL: 'tog:dsk2', KeyT: 'tog:ticker', KeyS: 'tog:pres', KeyC: 'tog:count', KeyB: 'tog:brb',
    'Alt+Digit1': 'macro:0', 'Alt+Digit2': 'macro:1', 'Alt+Digit3': 'macro:2', 'Alt+Digit4': 'macro:3', 'Alt+Digit5': 'macro:4', 'Alt+Digit6': 'macro:5', 'Alt+Digit7': 'macro:6', 'Alt+Digit8': 'macro:7',
    Escape: 'panic', KeyP: 'replay', KeyR: 'rec', KeyG: 'still', KeyO: 'fs', BracketLeft: 'pres:prev', BracketRight: 'pres:next', PageUp: 'pres:prev', PageDown: 'pres:next', ArrowLeft: 'pres:prev', ArrowRight: 'pres:next', Home: 'pres:first',
  });
  return m;
})();
let kbMap = { ...KB_DEFAULT }, kbShow = true, kbLearn = null;
try { const k = JSON.parse(localStorage.getItem('regiebank-keys') || 'null'); if (k && k.map) { kbMap = k.map; kbShow = k.show !== false; for (const [c, v] of Object.entries(kbMap)) { if (v === 'tog:score') kbMap[c] = 'tog:pres'; else if (v === 'score:p0') kbMap[c] = 'pres:prev'; else if (v === 'score:p1') kbMap[c] = 'pres:next'; else if (/^score:/.test(v)) delete kbMap[c]; } for (const c of ['PageUp', 'PageDown', 'ArrowLeft', 'ArrowRight', 'Home', 'Escape', 'KeyJ', 'Shift+KeyJ']) if (!kbMap[c] && !Object.values(kbMap).includes(KB_DEFAULT[c])) kbMap[c] = KB_DEFAULT[c]; } } catch (e) { /* */ }
const kbSave = () => { try { localStorage.setItem('regiebank-keys', JSON.stringify({ map: kbMap, show: kbShow })); } catch (e) { /* */ } };
const kbCombo = (e) => `${e.ctrlKey ? 'Ctrl+' : ''}${e.metaKey ? 'Cmd+' : ''}${e.altKey ? 'Alt+' : ''}${e.shiftKey ? 'Shift+' : ''}${e.code}`;
const KB_NAMES = { Space: 'Spatie', Enter: '↵', NumpadEnter: 'Num↵', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backspace: '⌫', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\', Backquote: '`', Escape: 'Esc', Tab: 'Tab' };
function kbPretty(c) {
  const parts = c.split('+'), code = parts.pop();
  const mod = parts.map((x) => ({ Ctrl: '⌃', Cmd: '⌘', Alt: '⌥', Shift: '⇧' }[x] || x)).join('');
  const k = KB_NAMES[code] || code.replace(/^Key/, '').replace(/^Digit/, '').replace(/^Numpad/, 'Num').replace(/^F(\d+)$/, 'F$1');
  return mod + k;
}
const kbFor = (id) => Object.keys(kbMap).filter((c) => kbMap[c] === id);
function kbEl(id) {
  const [a, v] = id.split(':');
  if (a === 'pvw' || a === 'pgm') return $(`#${a}Bus .bk[data-s="${v}"] .cap`);
  if (a === 'tog') return $(`.key[data-k="${v}"]`);
  if (a === 'style') return $(`#styles [data-st="${v}"]`);
  if (a === 'rate') return $(`#rates [data-r="${v}"]`);
  if (a === 'macro') return $(`#macroBtns [data-m="${v}"]`);
  if (a === 'tbar') return $('#tbar .thandle');
  return { cut: $('#cutBtn'), auto: $('#autoBtn'), ftb: $('#ftbBtn'), replay: $('#rplBtn'), rec: $('#recBtn'), fs: $('#fullBtn') }[a] || null;
}
function keyHints() {
  $$('[data-kb]').forEach((el) => el.removeAttribute('data-kb'));
  if (!kbShow) return;
  for (const [id] of KB_ACTIONS) {
    const el = kbEl(id), c = kbFor(id).find((x) => !x.startsWith('Numpad')) || kbFor(id)[0];
    if (el && c && el.tagName !== 'DIV') el.dataset.kb = kbPretty(c);
  }
}
function kbRun(id) {
  const [a, v] = id.split(':');
  if (live.pauze && a !== 'pauze') { pauzeWarn(); return; }
  if (a === 'pvw' || a === 'pgm') act(a, parseSrc(v));
  else if (['cut', 'auto', 'ftb', 'rec', 'replay', 'panic'].includes(a)) { if ((a === 'ftb' || a === 'rec') && !kbTwice(a)) return; act(a); }
  else if (a === 'tog') act(S[v].on ? 'off' : 'on', v);
  else if (a === 'style') act('style', v);
  else if (a === 'rate') act('rate', +v);
  else if (a === 'macro') runMacro(+v);
  else if (a === 'db') dbGo(DB_.idx + (v === 'next' ? 1 : -1));
  else if (a === 'tbar') {
    if (S.stingRun) return;
    const dpos = v === '+' ? 0.1 : -0.1, dp = S.tFromTop ? dpos : -dpos;
    tbarSet(clamp(curP() + dp, 0, 1));
  }
  else if (a === 'pt') ptToggle(!live.pt);
  else if (a === 'zkaart') { zaalGo('kaart'); save(); sendTally(true); }
  else if (a === 'ptap') pTap(+v < 0 ? -1 : 1);
  else if (a === 'sj') sjDo(String(v));
  else if (a === 'pppick') papaPick(v === 'terug' ? 'terug' : +v);
  else if (a === 'ppord' && Array.isArray(v)) papaMove(+v[0], +v[1]);
  else if (a === 'ppth') papaThumbSend();
  else if (a === 'pauze') pauzeSet(!live.pauze);
  else if (a === 'pr') prCtl(String(v));
  else if (a === 'still') still();
  else if (a === 'fs') { if ($('#fs').hidden) openFs(); else closeFs(); }
  else if (a === 'pres') presGo(v);
  const el = kbEl(id);
  if (el) { el.classList.add('kpress'); setTimeout(() => el.classList.remove('kpress'), 140); }
}
document.addEventListener('keydown', (e) => {
  if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].includes(e.key)) return;
  if (kbLearn) {
    e.preventDefault(); e.stopPropagation();
    const id = kbLearn; kbLearn = null;
    if (e.code === 'Escape') { renderKbPane(); return; }
    if (e.code === 'Backspace' && !e.shiftKey) { kbFor(id).forEach((c) => delete kbMap[c]); }
    else { const c = kbCombo(e); kbFor(id).forEach((x) => delete kbMap[x]); kbMap[c] = id; toast(`${KB_ACTIONS.find((x) => x[0] === id)?.[1]}: ${kbPretty(c)}`); }
    kbSave(); keyHints(); renderKbPane(); return;
  }
  if (e.target.matches('input, select, textarea')) return;
  if (e.key === 'Escape' && !$('#fs').hidden) { closeFs(); return; }
  const id = kbMap[kbCombo(e)];
  if (!id || (regieWeg() && !/^(db:|ptap:|panic$|pauze$|zkaart$)/.test(id))) return;
  e.preventDefault();
  if (e.repeat && !id.startsWith('tbar')) return;
  kbRun(id);
}, true);
function renderKbPane() {
  if (!paneOn('kb')) return;
  const groups = [...new Set(KB_ACTIONS.map((x) => x[2]))];
  $('#kbForm').innerHTML = `<div class="card"><h3>Toetsenbord</h3>
    <p class="note">Werkt met elk toetsenbord: van een laptop, een Bluetooth-toetsenbord bij de iPad, een losse numpad of een knoppenpaneel dat toetsen verstuurt (zoals een Stream Deck). Tik op een toets hieronder en druk daarna op de knop die je wilt gebruiken.</p>
    <div class="row"><button class="sbtn ${kbShow ? 'on' : ''}" data-kbo="show">Toetsen op knoppen tonen</button><button class="sbtn" data-kbo="reset">Standaard herstellen</button></div></div>
    ${groups.map((g) => `<div class="card"><h3>${esc(g)}</h3>${KB_ACTIONS.filter((x) => x[2] === g).map(([id, n]) => {
      const cs = kbFor(id), learning = kbLearn === id;
      return `<div class="row kbrow"><span class="mname">${esc(n)}</span>${cs.map((c) => `<span class="kcap">${esc(kbPretty(c))}</span>`).join('')}<button class="sbtn ${learning ? 'on' : ''}" data-kbl="${esc(id)}">${learning ? 'Druk op een toets…' : cs.length ? 'Wijzig' : 'Kies'}</button></div>`;
    }).join('')}</div>`).join('')}
    <p class="note">Tijdens het kiezen: Esc = annuleren, ⌫ = toets wissen.</p>`;
}
$('#kbForm').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.kbl) { kbLearn = kbLearn === b.dataset.kbl ? null : b.dataset.kbl; b.blur(); renderKbPane(); return; }
  if (b.dataset.kbo === 'show') { kbShow = !kbShow; kbSave(); keyHints(); renderKbPane(); }
  if (b.dataset.kbo === 'reset') {
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Zeker weten?'; return; }
    b.dataset.sure = ''; b.textContent = 'Standaard herstellen';
    fourEyes('Alle sneltoetsen terugzetten', () => { kbMap = { ...KB_DEFAULT }; kbSave(); keyHints(); renderKbPane(); toast('Standaard toetsen hersteld'); });
  }
});

/* ================= misc ================= */
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 3200); }
function renderAll() {
  renderBuses(); renderTransSel(); renderKeys(); renderMacroBtns(); renderInputs(); renderMediaPool();
  if (paneOn('keys')) renderKeysPane();
  if (paneOn('audio')) renderAudio();
  if (paneOn('macros')) renderMacros();
  if (paneOn('dir')) renderDir();
}

/* ================= main loop ================= */
let last = performance.now();
const clockEl = $('#clock');
function approach(o, dt, rate) { const tgt = o.on ? 1 : 0, st = dt / rate; o.a = o.a < tgt ? Math.min(tgt, o.a + st) : Math.max(tgt, o.a - st); }
/* vaste beeldsnelheid (25/30/60): een Mac-scherm draait op 60 of zelfs 120 Hz, maar televisie is 25/30 beelden per seconde.
   Zo doet de regie niet twee tot vier keer zoveel werk als nodig. */
let nextAt = 0, perfAcc = 0, perfN = 0, perfWarned = false, mvTick = 0;
const uiState = {};
function setCls(id, cls, on) { const k = id + cls; if (uiState[k] === on) return; uiState[k] = on; $(id).classList.toggle(cls, on); }
/* zelflerend: meet op dít apparaat of de multiview sneller is via de grafische chip of via de gewone tekenlaag,
   en kies de snelste. Elke 2 minuten opnieuw (bv. als er camera's bij komen). */
const tune = { n: 0, gpu: 0, cpu: 0 };
function tuneMv(avg) {
  if (!live.gl) return;
  tune.n++;
  if (tune.n === 2) live.mvMode = 'gpu';
  else if (tune.n === 3) { tune.gpu = avg; live.mvMode = '2d'; }
  else if (tune.n === 4) { tune.cpu = avg; live.mvMode = tune.gpu <= tune.cpu * 1.05 ? 'gpu' : '2d'; live.mvTune = { gpu: +tune.gpu.toFixed(1), cpu: +tune.cpu.toFixed(1), mode: live.mvMode }; }
  else if (tune.n >= 34) tune.n = 1;
}
function frame(now) {
  requestAnimationFrame(frame);
  const step = 1000 / doelFps();
  if (now < nextAt - 2) return;
  nextAt = Math.max(nextAt + step, now - step);
  const t0 = performance.now();
  frame2(now);
  /* meet hoe zwaar het is; te zwaar? dan automatisch de lichte modus */
  perfAcc += performance.now() - t0; perfN++;
  if (perfN >= doelFps() * 4) {
    const avg = perfAcc / perfN; perfAcc = 0; perfN = 0;
    live.perfMs = avg;
    showPerf();
    if (live.soep) return;
    if (S.lite && avg > step * 0.9 && RES[S.res] > 1920 && !live.recorder && !live.whip) { setRes('1080'); save(); toast(`Regie bleef te zwaar: resolutie naar 1080p gezet (${regieWeg() ? 'Instellingen › Kwaliteit' : 'Uitvoer › Beeld'})`); if (paneOn('out')) renderOut(); }
    if (!S.lite && avg > step * 0.75 && !perfWarned) { perfWarned = true; S.lite = true; save(); toast(`Regie liep zwaar: lichte modus staat aan (${regieWeg() ? 'Instellingen › Kwaliteit' : 'Uitvoer › Beeld'})`); if (paneOn('out')) renderOut(); }
  }
}
function frame2(now) {
  fpsCnt++; if (now - fpsT >= 1000) { const dur = now - fpsT; fpsReal = Math.round(fpsCnt * 1000 / dur); fpsCnt = 0; fpsT = now; bewTik(dur); showPerf(); if (frameNo % 3 === 0) sendTally(); }
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  curT = now / 1000; frameNo++;
  if (S.stingRun) {
    const v = live.sting?.el, d = v?.duration;
    if (!v || v.ended || (isFinite(d) && v.currentTime >= d - 0.04)) finishTrans();
    else { S.prog = isFinite(d) && d > 0 ? clamp(v.currentTime / d, 0, 0.999) : 0; updateTbar(); }
  } else if (S.auto) { S.prog += dt / S.trans.rate; if (S.prog >= 1) finishTrans(); else updateTbar(); }
  if (live.ptAuto) { live.ptP = (live.ptP || 0) + dt / S.trans.rate; if (live.ptP >= 1) ptDone(); else updateTbar(); }
  approach(S.ftb, dt, S.trans.rate);
  for (const k of KEYERS) approach(S[k], dt, k === 'brb' ? 0.6 : 0.35);
  setCls('#ftbBtn', 'blink', S.ftb.on);
  setCls('#onAir', 'live', S.pgm !== 'black' && S.ftb.a < 1);
  if (S.count.running && countRemain() <= 0) { S.count.running = false; S.count.remain = 0; }
  live.keyFrameDone = false;
  stepZoom(dt);
  vcFollowTick(now);
  vcThumbs(now);
  meterTick();
  replayStep(dt);
  autoDirector(now);
  let done = false, mvGpu = false;
  live.fromGL = false;
  const mvNow = live.gl ? true : !S.lite || (mvTick++ & 1) === 0;
  /* alleen animaties: het oude programma- en preview-beeld ziet niemand, dus dat niet elk beeld mee tekenen (scheelt de helft of meer van het werk) */
  const rust = rustig() && frameNo % (live.thumbWant && Date.now() - live.thumbWant < 12000 ? 8 : 30) !== 0;
  if (!rust && live.gl && live.gl.frame()) {
    try {
      sizeGLC();
      composeGL(true);
      mvGpu = composeMvGL();
      /* programmabeeld alleen kopiëren als iets het als los beeld nodig heeft (opname, stream, tv via netwerk, still) */
      if (pgmNeeded()) pgmX.drawImage(glC, 0, 0, W, H, 0, 0, W, H);
      done = true; live.fromGL = true;
    } catch (e) { console.warn('GPU-weergave faalt, terug naar CPU', e); live.gl = null; }
  }
  if (!done && !rust) { compose(pgmX, W, H, curT, true); compose(pvwX, PW, PH, curT, false); }
  if (mvNow && !anOn()) drawMv(curT, mvGpu);
  anDraw();
  rpCapture(now);
  if (paneOn('dir') && frameNo % 6 === 0) updateDirLive();
  if (live.gl && frameNo % 20 === 0) placeGLC();
  if (!$('#fs').hidden) {
    const fw = Math.min(W, Math.round(screen.width * (window.devicePixelRatio || 1))) || W, fh = Math.round(fw * 9 / 16);
    if (fsC.width !== fw) { fsC.width = fw; fsC.height = fh; }
    drawPgmTo(fsX, fw, fh);
  }
  pushOuts();
  sendThumbs(now);
  applyAudio();
  if (paneOn('audio')) updateMeters();
  const cv = $('#ctView'); if (cv) cv.textContent = mmss(countRemain());
  const d = new Date(), tc = `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
  if (clockEl.textContent !== tc) { clockEl.textContent = tc; showTick(); }
  if (live.recorder) { const s = Math.floor((Date.now() - live.recStart) / 1000), st = live.store, left = st ? st.sec - (Date.now() - st.t) / 1000 : null, rt = $('#recTime');
    rt.textContent = `${pad2(Math.floor(s / 60))}:${pad2(s % 60)}${left != null ? ` · nog ${durTxt(Math.max(0, left))}` : ''}`; rt.classList.toggle('lowst', left != null && left < 20 * 60); }
}

/* ================= applausmeter: microfoon van de Mac meet het geklap ================= */
async function startMeter() {
  const m = live.meter = { last: Date.now() };
  try {
    const dev = S.audio?.mic?.deviceId;
    const st = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: dev ? { ideal: dev } : undefined, echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    if (live.meter !== m) { st.getTracks().forEach((tr) => tr.stop()); return; }
    const ac = ensureAudio(); const src = ac.createMediaStreamSource(st), an = ac.createAnalyser(); an.fftSize = 1024; src.connect(an);
    Object.assign(m, { st, src, an, buf: new Float32Array(an.fftSize), lvl: 0 });
  } catch (e) { m.err = 'Microfoon niet toegestaan: sta hem toe in Safari'; S.zaal.lvl = undefined; }
  if (paneOn('keys')) renderKeysPane();
}
function stopMeter() { const m = live.meter; if (!m) return; m.st?.getTracks().forEach((tr) => tr.stop()); try { m.src?.disconnect(); } catch (e) { /* */ } live.meter = null; delete S.zaal.lvl; delete S.zaal.peak; }
/* telefoon in de zaal als microfoon voor de klappemeter (mic.html stuurt 10× per seconde het geluidsniveau) */
const micLink = () => `${baseUrl()}mic.html#${room}`;
/* het geluid zelf komt via een directe verbinding (WebRTC): die loopt bij veel telefoons door als het scherm op slot gaat */
const rmicRtcOn = () => live.rmicRtc?.pc.connectionState === 'connected' && !!live.rmicRtc.an;
async function rmicRtcStart(m) {
  try { live.rmicRtc?.pc.close(); live.rmicRtc?.src?.disconnect(); } catch (e) { /* */ }
  const pc = new RTCPeerConnection({ iceServers: iceServers() }), r = live.rmicRtc = { pc, from: m.from, t: Date.now() };
  pc.ontrack = (e) => {
    if (live.rmicRtc !== r) return;
    const st = e.streams[0] || new MediaStream([e.track]);
    r.el = new Audio(); r.el.muted = true; r.el.srcObject = st; r.el.play().catch(() => {}); // Chrome geeft het geluid pas door als het aan een element hangt
    const ac = ensureAudio(); r.src = ac.createMediaStreamSource(st); r.an = ac.createAnalyser(); r.an.fftSize = 1024; r.buf = new Float32Array(r.an.fftSize); r.src.connect(r.an);
  };
  pc.onconnectionstatechange = () => { if (live.rmicRtc === r && pc.connectionState === 'connected') logEv('Klappemeter-telefoon: directe geluidsverbinding'); };
  try {
    await pc.setRemoteDescription({ type: 'offer', sdp: m.sdp });
    await pc.setLocalDescription(await pc.createAnswer());
    await gather(pc, 2000);
    if (live.rmicRtc !== r) return;
    live.sig?.send({ type: 'micanswer', to: m.from, sdp: pc.localDescription.sdp });
  } catch (e) { /* telefoon probeert het opnieuw */ }
}
function rmicRtcDb() {
  const r = live.rmicRtc; r.an.getFloatTimeDomainData(r.buf); let sum = 0; for (let i = 0; i < r.buf.length; i++) sum += r.buf[i] * r.buf[i];
  return 20 * Math.log10(Math.sqrt(sum / r.buf.length) + 1e-9);
}
const rmicOn = () => rmicRtcOn() || !!(live.rmic && Date.now() - live.rmic.t < 1500);
const meterPhone = () => { const src = S.zaal.msrc || 'auto'; return src === 'phone' || (src === 'auto' && rmicOn()); };
function rmicStatus() {
  const el = $('#rmicSt'); if (!el) return;
  const ph = rmicOn(), use = meterPhone(), l = live.meter?.lvl || 0;
  const pdb = rmicRtcOn() ? rmicRtcDb() : live.rmic?.db ?? -100;
  el.innerHTML = ph ? `<span class="ok">● Telefoon verbonden${rmicRtcOn() ? ' (direct geluid)' : ''}</span> ${use ? '– wordt gebruikt' : '– niet gebruikt (laptop gekozen)'} <span class="rmbar"><i style="width:${Math.round(clamp(((pdb + 52 + (+S.zaal.msens || 0)) / 42), 0, 1) * 100)}%"></i></span>${!rmicRtcOn() ? '<br><span class="warn">alleen niveau (geen directe verbinding): stopt als de telefoon op slot gaat</span>' : ''}`
    : `<span class="${use || live.rmic ? 'warn' : ''}">${live.rmic ? `○ Telefoon weg sinds ${Math.round((Date.now() - live.rmic.t) / 1000)} s (zijknop ingedrukt of pagina dicht?)` : use ? '○ Telefoon gekozen maar niet verbonden' : '○ Geen telefoon verbonden'}</span>${use ? '' : ` – meter gebruikt de laptop-microfoon${live.meter?.an && !live.meter.phone ? ` <span class="rmbar"><i style="width:${Math.round(l * 100)}%"></i></span>` : ''}`}`;
}
function meterTick() {
  const z = S.zaal, want = z.scene === 'meter' || live.zmeter, now = Date.now(), usePh = meterPhone();
  if (now - (live.rmicStT || 0) > 250) { live.rmicStT = now; rmicStatus(); }
  let db;
  if (usePh) {
    if (live.meter && !live.meter.phone) stopMeter();
    if (!want) { if (live.meter) stopMeter(); return; }
    if (!live.meter) live.meter = { phone: true, an: true, lvl: 0, last: now };
    const m = live.meter; m.last = now; m.err = rmicOn() ? '' : 'Telefoon niet verbonden';
    db = rmicRtcOn() ? (live.rmicDb = rmicRtcDb()) : rmicOn() ? live.rmic.db : -100;
  } else {
    if (live.meter?.phone) stopMeter();
    if (want) { if (!live.meter) startMeter(); else live.meter.last = now; }
    else if (live.meter && now - live.meter.last > 5000) stopMeter();
    const m = live.meter; if (!m?.an) return;
    m.an.getFloatTimeDomainData(m.buf); let sum = 0; for (let i = 0; i < m.buf.length; i++) sum += m.buf[i] * m.buf[i];
    db = 20 * Math.log10(Math.sqrt(sum / m.buf.length) + 1e-9);
  }
  const m = live.meter, target = clamp((db + 52 + (+z.msens || 0)) / 42, 0, 1);
  m.lvl = target > m.lvl ? m.lvl + (target - m.lvl) * 0.5 : m.lvl + (target - m.lvl) * 0.06;
  if (m.t0 !== z.t0) { m.t0 = z.t0; z.peak = 0; }
  z.lvl = m.lvl; z.peak = Math.max(z.peak || 0, m.lvl);
  zlvlShow(m);
}
/* WhatsApp-groep meelezen: haalt berichten op bij de WhatsApp-lezer op deze Mac (127.0.0.1).
   Alleen lezen, niets wordt opgeslagen: de berichten staan alleen in het geheugen van deze pagina. */
const WA = { url: 'http://127.0.0.1:8777', on: (() => { try { return localStorage.getItem('regiebank-wa') === '1'; } catch (e) { return false; } })(), msgs: [], last: 0, st: '', groep: '', unread: 0, open: false, busy: false, t: 0 };
function waRender() {
  const b = $('#waBtn'); if (!b) return;
  b.className = `wabtn${WA.on ? (WA.st === 'ok' ? ' on' : WA.st === 'err' ? ' err' : '') : ''}`;
  const n = $('#waN'); n.hidden = !WA.unread; n.textContent = WA.unread > 99 ? '99+' : WA.unread;
  b.title = !WA.on ? 'WhatsApp-groep meelezen: uit' : WA.st === 'ok' ? `WhatsApp: leest mee met ${WA.groep}` : 'WhatsApp: geen verbinding met de lezer op deze Mac';
  if (!WA.open) return;
  $('#waTitle').textContent = WA.on && WA.st === 'ok' ? WA.groep : 'WhatsApp-groep';
  $('#waDot').className = `wadot ${WA.on ? WA.st : ''}`;
  const L = $('#waList'), atEnd = L.scrollHeight - L.scrollTop - L.clientHeight < 40;
  let day = '', h = '';
  for (const m of WA.msgs) {
    const d = new Date(m.t), dk = d.toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short' });
    if (dk !== day) { day = dk; h += `<div class="waday">${esc(dk)}</div>`; }
    h += `<div class="wam${m.van === 'Ik' ? ' ik' : ''}${m.nw ? ' new' : ''}">${m.van === 'Ik' ? '' : `<i>${esc(m.van)}</i>`}${m.soort ? `<em>${esc(m.soort)}</em>${m.tekst ? '\n' : ''}` : ''}${esc(m.tekst)}<small>${d.toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })}</small></div>`;
  }
  if (!WA.msgs.length) h = `<p class="note" style="margin:auto;text-align:center">${WA.on ? (WA.st === 'ok' ? 'Nog geen berichten.' : 'Wacht op de WhatsApp-lezer…') : 'Meelezen staat uit.'}</p>`;
  L.innerHTML = h; if (atEnd || WA.jump) { L.scrollTop = L.scrollHeight; WA.jump = false; }
  $('#waFoot').innerHTML = (WA.on && WA.st !== 'ok' ? `<div><b>Geen verbinding met de lezer.</b><ol><li>Start op deze Mac <b>“Start WhatsApp-lezer”</b> (eenmalig downloaden en instellen, zie LEESMIJ).</li><li>Laat dat venster open. Dit paneel verbindt vanzelf.</li></ol></div>` : '')
    + `<div class="row2"><button data-wa="toggle">${WA.on ? 'Meelezen uit' : 'Meelezen aan'}</button>${WA.msgs.length ? '<button data-wa="clear">Lijst wissen</button>' : ''}<a class="wbtn" href="whatsapp-lezer.zip" download>Lezer downloaden</a></div>`
    + '<div>Alleen lezen. Er wordt niets verstuurd of opgeslagen; alleen deze Mac kan erbij.</div>';
}
async function waPoll() {
  if (!WA.on || WA.busy) return; WA.busy = true;
  try {
    const r = await fetch(`${WA.url}/berichten?na=${WA.last}&max=${WA.last ? 100 : 40}`, { cache: 'no-store' });
    const j = await r.json(); if (!j.ok) throw new Error(j.fout || 'fout');
    if (WA.st !== 'ok' || WA.groep !== j.groep) { WA.st = 'ok'; WA.groep = j.groep; }
    const nw = j.berichten || [], first = !WA.last;
    if (nw.length) {
      WA.msgs.forEach((m) => { m.nw = false; });
      for (const m of nw) { m.nw = !first; WA.msgs.push(m); WA.last = Math.max(WA.last, m.id); }
      if (WA.msgs.length > 300) WA.msgs.splice(0, WA.msgs.length - 300);
      const cnt = nw.filter((m) => m.van !== 'Ik').length;
      if (!first && !WA.open && cnt) { WA.unread += cnt; const b = $('#waBtn'); b.classList.remove('ping'); void b.offsetWidth; b.classList.add('ping'); }
      if (!first && cnt) { const m = nw[nw.length - 1]; if (!WA.open) toast(`💬 ${m.van}: ${(m.tekst || m.soort).slice(0, 80)}`); }
    }
  } catch (e) { WA.st = 'err'; }
  WA.busy = false; waRender();
}
setInterval(waPoll, 2000);
$('#waBtn')?.addEventListener('click', () => { WA.open = !WA.open; $('#waPan').hidden = !WA.open; if (WA.open) { WA.unread = 0; WA.jump = true; } waRender(); if (WA.open && WA.on) waPoll(); });
document.addEventListener('click', (e) => {
  if (e.target.closest('#waClose')) { WA.open = false; $('#waPan').hidden = true; waRender(); return; }
  const k = e.target.closest('#waPan [data-wa]')?.dataset.wa; if (!k) return;
  if (k === 'toggle') { WA.on = !WA.on; try { localStorage.setItem('regiebank-wa', WA.on ? '1' : '0'); } catch (er) { /* */ } if (!WA.on) { WA.st = ''; } else waPoll(); }
  else if (k === 'clear') { WA.msgs = []; }
  waRender();
});
waRender();
/* notities per animatie: alleen voor de regie (en de afstandsbediening), niet op de tv */
const ZN = (() => { try { return JSON.parse(localStorage.getItem('regiebank-znote') || '{}') || {}; } catch (e) { return {}; } })();
const znSave = () => { try { localStorage.setItem('regiebank-znote', JSON.stringify(ZN)); } catch (e) { /* */ } };
/* zaalgeluid in de bovenbalk: hoe hard klinkt de zaal, en ebt het applaus weg? */
live.zmeter = (() => { try { return localStorage.getItem('regiebank-zmeter') === '1'; } catch (e) { return false; } })();
function zlvlShow(m) {
  const b = $('#zlvl'); if (!b) return; const now = Date.now();
  if (!live.zmeter) { if (b.classList.contains('on')) { b.className = 'zlvl'; b.querySelector('i').style.width = '0'; b.querySelector('span').textContent = '🔊 ZAAL'; } return; }
  if (m && m.err) { b.className = 'zlvl on quiet'; b.querySelector('span').textContent = '🔊 GEEN MICROFOON'; return; }
  if (!m || !m.an || now - (live.zlT || 0) < 100) return; live.zlT = now;
  const h = live.zlH || (live.zlH = []); h.push([now, m.lvl]); while (h.length && now - h[0][0] > 4000) h.shift();
  const pk = Math.max(...h.map((v) => v[1])), l = m.lvl;
  const st = l > 0.55 ? ['loud', 'APPLAUS'] : pk > 0.5 && l < pk * 0.65 ? ['ebb', 'EBT WEG ↓'] : l < 0.22 ? ['quiet', 'STIL'] : ['loud', 'ROEZIG'];
  b.className = `zlvl on ${st[0]}`; b.querySelector('i').style.width = `${Math.round(l * 100)}%`; b.querySelector('span').textContent = `🔊 ${st[1]}`;
}
$('#zlvl')?.addEventListener('click', () => { live.zmeter = !live.zmeter; try { localStorage.setItem('regiebank-zmeter', live.zmeter ? '1' : '0'); } catch (e) { /* */ } live.zlH = []; zlvlShow(live.meter); toast(live.zmeter ? 'Zaalgeluid meten aan (microfoon van de regie)' : 'Zaalgeluid meten uit'); });
/* videobel-foto uit de media pool (blijft op deze laptop) */
const callPic = { id: '', img: null, url: '' }, bmPic = { id: '', img: null, url: '' };
async function picLoad(P, id) {
  if (id === P.id) return;
  P.id = id; if (P.url) URL.revokeObjectURL(P.url); P.img = null; P.url = '';
  if (!id) return;
  const rec = await mediaBlob(id); if (!rec || P.id !== id) return;
  const url = URL.createObjectURL(rec.blob), img = new Image(); img.onload = () => { if (P.id === id) { P.img = img; P.url = url; } else URL.revokeObjectURL(url); }; img.src = url;
}
function callPicLoad() { picLoad(callPic, S.zaal.callImg || ''); picLoad(bmPic, S.zaal.bmImg || ''); }
setInterval(callPicLoad, 1000);
const VB_SLIDE = ['cfx', 'cfy', 'cfz', 'cmy', 'bfx', 'bfy', 'bfz', 'bmy', 'vbW', 'vbCs', 'vbBs'];
function vbSliders(z, p) {
  const m = p === 'c' ? 'cmy' : 'bmy', mk = p === 'c' ? 'cmouth' : 'bmouth', id = p === 'c' ? z.callImg : z.bmImg, set = String(z[mk] || '').split('|')[0] === id;
  const kv = String(z[p + 'knip'] || '').split('|'), kaan = kv[0] === id && kv[1] && kv[1] !== '-';
  return `<div class="row"><label>Uitknippen</label><button class="sbtn ${kaan ? 'on' : ''}" data-zknip="${p}">${live.knipBezig ? 'Bezig…' : 'Alleen het gezicht'}</button><button class="sbtn" data-zknipz="${p}">Zelf omtrekken</button><button class="sbtn ${kaan ? '' : 'on'}" data-zknipx="${p}">Ovaal</button></div><div class="row"><label>Mond</label><button class="sbtn ${set ? 'on' : ''}" data-zmouth="${p}">👄 ${set ? 'Mond opnieuw aanwijzen' : 'Mond precies aanwijzen'}</button>${set ? `<button class="sbtn" data-zmouthx="${p}">Wissen</button>` : ''}</div>` + [[p + 'fz', 'Grootte', 0.05, 1.2], [p + 'fx', 'Links/rechts', 0.1, 0.9], [p + 'fy', 'Op/neer', 0.1, 0.9], ...(set ? [] : [[m, 'Mondlijn', 0.2, 0.9]])].map(([k, n, a, b]) => `<div class="row"><label>${n}</label><input type="range" min="${a}" max="${b}" step="0.005" value="${esc(z[k])}" data-zcfr="${k}" style="flex:1"></div>`).join('');
}
/* ===== alleen het gezicht: het hoofd langs de echte rand uitknippen =====
   Gebeurt één keer per foto, op deze Mac zelf (de foto gaat nergens heen). Bewaard als 'fotoId|rand|oude stand' ; '-' = bewust een ovaal. */
const knipPic = (p) => { const P = p === 'c' ? callPic : bmPic, id = p === 'c' ? S.zaal.callImg : S.zaal.bmImg; return id && P.id === id && P.img ? { id, img: P.img } : null; };
const knipOud = (p) => { const o = String(S.zaal[p + 'knip'] || '').split('|'), z = S.zaal; return o[0] === (p === 'c' ? z.callImg : z.bmImg) && o[2] ? o[2] : [z[p + 'fx'], z[p + 'fy'], z[p + 'fz']].join(','); };
function knipZet(p, id, pts, img) {
  const z = S.zaal, X = pts.map((q) => q[0]), Y = pts.map((q) => q[1]), a = Math.min(...X), b = Math.max(...X), c = Math.min(...Y), d = Math.max(...Y), oud = knipOud(p);
  z[p + 'knip'] = `${id}|${pts.map((q) => q[0].toFixed(4) + ',' + q[1].toFixed(4)).join(',')}|${oud}`;
  /* meteen passend: het hele hoofd net zo hoog als het oude ovaal, de kin op de kraag */
  z[p + 'fx'] = ((a + b) / 2).toFixed(4); z[p + 'fy'] = ((c + d) / 2).toFixed(4); z[p + 'fz'] = clamp(0.8 * (d - c) * img.naturalHeight / img.naturalWidth, 0.05, 1.2).toFixed(4);
  save(); sendTally(true); if (paneOn('keys')) renderKeysPane();
}
function knipOvaal(p) {
  const z = S.zaal, id = p === 'c' ? z.callImg : z.bmImg, o = knipOud(p).split(','); if (o.length === 3) [z[p + 'fx'], z[p + 'fy'], z[p + 'fz']] = o;
  z[p + 'knip'] = `${id}|-`; save(); sendTally(true); renderKeysPane();
}
async function knipAuto(p, zelf) {
  const q = knipPic(p); if (!q) { if (zelf) toast('De foto is nog niet geladen, probeer het zo nog eens'); return; }
  if (live.knipBezig) return; live.knipBezig = true; if (zelf) { renderKeysPane(); toast('Gezicht uitknippen… de eerste keer duurt dat even'); }
  try {
    if (!window.Knip) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'knip.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
    const pts = await window.Knip.hoofd(q.img); if (knipPic(p)?.id !== q.id) return;
    if (pts) { knipZet(p, q.id, pts, q.img); toast(`Gezicht van de ${p === 'c' ? 'minister' : 'burgemeester'} is uitgeknipt`); }
    else if (zelf) toast('Ik vind geen duidelijk gezicht op deze foto. Kies Zelf omtrekken');
  } catch (e) { console.warn('knip', e); if (zelf) toast('Uitknippen lukt nu niet: daarvoor is één keer internet nodig. Zelf omtrekken kan altijd'); }
  finally { live.knipBezig = false; if (zelf) renderKeysPane(); }
}
/* nieuwe foto: vanzelf één keer proberen, maar nooit als het videobellen op de tv staat */
const knipGeprobeerd = new Set();
setInterval(() => {
  if (live.knipBezig || S.zaal.scene === 'videobel' || document.hidden) return;
  for (const p of ['c', 'b']) { const q = knipPic(p); if (!q || (p === 'c' && S.zaal.callFace === 'heel') || String(S.zaal[p + 'knip'] || '').split('|')[0] === q.id || knipGeprobeerd.has(p + q.id)) continue; knipGeprobeerd.add(p + q.id); knipAuto(p); return; }
}, 3000);
/* zelf met de muis of vinger om het gezicht heen tekenen */
function knipZelf(p) {
  const q = knipPic(p); if (!q) { toast('De foto is nog niet geladen, probeer het zo nog eens'); return; }
  const img = q.img, iw = img.naturalWidth, ih = img.naturalHeight, ov = document.createElement('div'); ov.className = 'mpick';
  ov.innerHTML = `<style>.mpick{position:fixed;inset:0;z-index:9999;background:#0b0b0d;display:flex;flex-direction:column;color:#eee;font:600 16px -apple-system,system-ui}.mpick .bar{display:flex;gap:8px;align-items:center;padding:10px 12px;background:#18181b}.mpick .bar b{flex:1;font-size:18px;color:#f2b632}.mpick canvas{flex:1;width:100%;min-height:0;touch-action:none;cursor:crosshair}.mpick button{height:44px;padding:0 16px;border-radius:8px;border:1px solid #000;background:#333;color:#eee;font:600 15px -apple-system,system-ui}.mpick button.ok{background:#2fbf62;color:#012}.mpick button[disabled]{opacity:.35}</style><div class="bar"><b></b><button data-a="undo">Opnieuw</button><button data-a="cancel">Annuleren</button><button data-a="ok" class="ok" disabled>Opslaan</button></div><canvas></canvas>`;
  document.body.appendChild(ov);
  const cv = ov.querySelector('canvas'), x = cv.getContext('2d'), okB = ov.querySelector('[data-a="ok"]'), lab = ov.querySelector('b'); let L = [], bezig = false;
  const view = () => { const sc = Math.min(cv.width / iw, cv.height / ih); return { sc, ox: (cv.width - iw * sc) / 2, oy: (cv.height - ih * sc) / 2 }; };
  const klaar = () => !bezig && L.length >= 12;
  const draw = () => {
    const dpr = window.devicePixelRatio || 1, r = cv.getBoundingClientRect(), a = Math.round(r.width * dpr), b = Math.round(r.height * dpr); if (cv.width !== a || cv.height !== b) { cv.width = a; cv.height = b; }
    const v = view(); x.fillStyle = '#0b0b0d'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(img, v.ox, v.oy, iw * v.sc, ih * v.sc);
    if (L.length > 1) { x.beginPath(); L.forEach((q2, i) => x[i ? 'lineTo' : 'moveTo'](v.ox + q2[0] * iw * v.sc, v.oy + q2[1] * ih * v.sc)); if (klaar()) { x.closePath(); x.save(); x.rect(0, 0, cv.width, cv.height); x.fillStyle = 'rgba(0,0,0,.72)'; x.fill('evenodd'); x.restore(); } else { x.strokeStyle = '#f2b632'; x.lineWidth = 3 * dpr; x.lineJoin = 'round'; x.stroke(); } }
    lab.textContent = klaar() ? 'Goed zo? Tik op Opslaan' : 'Teken in één keer om het gezicht heen'; okB.disabled = !klaar();
  };
  const pt = (e) => { const r = cv.getBoundingClientRect(), d = cv.width / r.width, v = view(); return [clamp(((e.clientX - r.left) * d - v.ox) / v.sc / iw, 0, 1), clamp(((e.clientY - r.top) * d - v.oy) / v.sc / ih, 0, 1)]; };
  cv.addEventListener('pointerdown', (e) => { bezig = true; L = [pt(e)]; try { cv.setPointerCapture(e.pointerId); } catch (er) { /* */ } draw(); });
  cv.addEventListener('pointermove', (e) => { if (!bezig) return; const n = pt(e), o = L[L.length - 1]; if (Math.hypot((n[0] - o[0]) * iw, (n[1] - o[1]) * ih) > Math.max(iw, ih) * 0.004) { L.push(n); draw(); } });
  const los = () => { if (!bezig) return; bezig = false; draw(); }; cv.addEventListener('pointerup', los); cv.addEventListener('pointercancel', los);
  const sluit = () => { window.removeEventListener('resize', draw); ov.remove(); };
  ov.querySelector('[data-a="undo"]').onclick = () => { L = []; draw(); }; ov.querySelector('[data-a="cancel"]').onclick = sluit;
  okB.onclick = () => { const n = Math.min(120, L.length), P = Array.from({ length: n }, (_, i) => L[Math.floor(i * L.length / n)]); knipZet(p, q.id, P, img); sluit(); toast('Gezicht uitgeknipt'); };
  window.addEventListener('resize', draw); requestAnimationFrame(draw);
}
/* mond precies aanwijzen: eerst op de mond tikken (inzoomen), dan mondhoeken, midden tussen de lippen en kin */
function mouthPick(p) {
  const P = p === 'c' ? callPic : bmPic, id = p === 'c' ? S.zaal.callImg : S.zaal.bmImg, img = P.img;
  if (!img || P.id !== id) { toast('De foto is nog niet geladen, probeer het zo nog eens'); return; }
  const STEPS = ['Tik op de mond om in te zoomen', 'Tik op de LINKER mondhoek', 'Tik op de RECHTER mondhoek', 'Tik precies in het MIDDEN tussen de lippen', 'Tik op de punt van de KIN'];
  const ov = document.createElement('div'); ov.className = 'mpick';
  ov.innerHTML = `<style>.mpick{position:fixed;inset:0;z-index:9999;background:#0b0b0d;display:flex;flex-direction:column;color:#eee;font:600 16px -apple-system,system-ui}.mpick .bar{display:flex;gap:8px;align-items:center;padding:10px 12px;background:#18181b}.mpick .bar b{flex:1;font-size:18px;color:#f2b632}.mpick canvas{flex:1;width:100%;min-height:0;touch-action:none;cursor:crosshair}.mpick button{height:44px;padding:0 16px;border-radius:8px;border:1px solid #000;background:#333;color:#eee;font:600 15px -apple-system,system-ui}.mpick button.ok{background:#2fbf62;color:#012}.mpick button[disabled]{opacity:.35}</style><div class="bar"><b></b><button data-a="undo">↶ Terug</button><button data-a="cancel">Annuleren</button><button data-a="ok" class="ok" disabled>Opslaan</button></div><canvas></canvas>`;
  document.body.appendChild(ov);
  const cv = ov.querySelector('canvas'), x = cv.getContext('2d'), lab = ov.querySelector('b'), okB = ov.querySelector('[data-a="ok"]');
  const pts = []; let zoom = null; // zoom = {cx, cy} in fotopixels
  const iw = img.naturalWidth, ih = img.naturalHeight;
  const view = () => { const W = cv.width, H = cv.height, fit = Math.min(W / iw, H / ih); const sc = zoom ? fit * 3.2 : fit; const cx = zoom ? zoom.cx : iw / 2, cy = zoom ? zoom.cy : ih / 2; return { sc, ox: W / 2 - cx * sc, oy: H / 2 - cy * sc }; };
  const draw = () => {
    const dpr = window.devicePixelRatio || 1, r = cv.getBoundingClientRect(); if (cv.width !== Math.round(r.width * dpr) || cv.height !== Math.round(r.height * dpr)) { cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); }
    const v = view(); x.fillStyle = '#0b0b0d'; x.fillRect(0, 0, cv.width, cv.height); x.imageSmoothingQuality = 'high'; x.drawImage(img, v.ox, v.oy, iw * v.sc, ih * v.sc);
    const S2 = (q) => [v.ox + q[0] * iw * v.sc, v.oy + q[1] * ih * v.sc], cols = ['#ff4040', '#40a0ff', '#f2b632', '#3fd17a'], d = dpr;
    if (pts.length >= 3) { const [a, b, c] = [S2(pts[0]), S2(pts[2]), S2(pts[1])]; x.strokeStyle = 'rgba(242,182,50,.9)'; x.lineWidth = 2 * d; x.beginPath(); x.moveTo(a[0], a[1]); x.quadraticCurveTo(2 * b[0] - (a[0] + c[0]) / 2, 2 * b[1] - (a[1] + c[1]) / 2, c[0], c[1]); x.stroke(); }
    pts.forEach((q, i) => { const [px, py] = S2(q); x.strokeStyle = '#000'; x.lineWidth = 4 * d; x.beginPath(); x.arc(px, py, 9 * d, 0, 7); x.stroke(); x.strokeStyle = cols[i]; x.lineWidth = 2.5 * d; x.beginPath(); x.arc(px, py, 9 * d, 0, 7); x.moveTo(px - 14 * d, py); x.lineTo(px + 14 * d, py); x.moveTo(px, py - 14 * d); x.lineTo(px, py + 14 * d); x.stroke(); });
    lab.textContent = !zoom ? STEPS[0] : pts.length < 4 ? `${pts.length + 1}/4 · ${STEPS[pts.length + 1]}` : 'Klaar! Tik op Opslaan (of Terug om een punt te verbeteren)';
    okB.disabled = pts.length < 4;
  };
  const order = [0, 2, 1, 3]; // volgorde in de opslag: links, rechts, midden, kin
  cv.addEventListener('pointerdown', (e) => {
    const r = cv.getBoundingClientRect(), dpr = cv.width / r.width, v = view(), ux = ((e.clientX - r.left) * dpr - v.ox) / v.sc, uy = ((e.clientY - r.top) * dpr - v.oy) / v.sc;
    if (ux < 0 || uy < 0 || ux > iw || uy > ih) return;
    if (!zoom) { zoom = { cx: ux, cy: uy + ih * 0.03 }; draw(); return; }
    if (pts.length < 4) { pts.push([ux / iw, uy / ih]); draw(); }
  });
  const close = () => { window.removeEventListener('resize', draw); ov.remove(); };
  ov.querySelector('[data-a="undo"]').onclick = () => { if (pts.length) pts.pop(); else zoom = null; draw(); };
  ov.querySelector('[data-a="cancel"]').onclick = close;
  okB.onclick = () => {
    const [L, Rr, M, K] = pts; void order;
    if (!(L[0] < M[0] && M[0] < Rr[0])) { toast('Tik eerst de LINKER mondhoek, dan de RECHTER, dan het midden'); return; }
    if (!(K[1] > M[1])) { toast('De kin moet onder de mond liggen'); return; }
    S.zaal[p === 'c' ? 'cmouth' : 'bmouth'] = `${id}|${[...L, ...Rr, ...M, ...K].map((n) => n.toFixed(4)).join(',')}`;
    save(); sendTally(true); close(); renderKeysPane(); toast('Mond opgeslagen: hij gaat nu precies langs de lippen open');
  };
  window.addEventListener('resize', draw); requestAnimationFrame(draw);
}
/* voorbeeld in de videobel-kaart, zodat je het gezicht goed kunt zetten */
(function vbPrevLoop() {
  const c = document.getElementById('vbPrev');
  if (c && window.ZaalAnim) { try { ZaalAnim.draw(c.getContext('2d'), c.width, c.height, Date.now(), { ...S.zaal, scene: 'videobel', prev: '', vbH: 0, t0: Date.now() - 6000 }); } catch (e) { /* */ } }
  setTimeout(() => requestAnimationFrame(vbPrevLoop), c ? 40 : 500);
})();
if (window.ZaalAnim) ZaalAnim.feed = () => { const i = (S.zaal.callIn | 0) - 1; if (i >= 0 && S.inputs[i] && MEDIA_TYPES.includes(S.inputs[i].type)) return srcReady(i); return S.zaal.callImg && callPic.id === S.zaal.callImg ? callPic.img : null; };
const papaPics = Array.from({ length: PAPA_N }, () => ({ id: '', img: null, url: '' }));
function papaLoad() { const P = Array.isArray(S.zaal.papa) ? S.zaal.papa : []; papaPics.forEach((pc, i) => picLoad(pc, P[i]?.img || '')); }
setInterval(papaLoad, 1000);
/* fotootjes van de jongens voor de iPad: alleen rechtstreeks (zelfde toestel, wifi-direct of vaste koppeling), nooit via internet */
const papaTh = Array.from({ length: PAPA_N }, () => ({ id: '', d: '' }));
function papaThumbV() { return papaPics.map((pc, i) => (pc.img && papaTh[i].id === pc.id && papaTh[i].d ? pc.id : '')).join(',').replace(/^,+$/, ''); }
function papaThumbMake() {
  papaPics.forEach((pc, i) => {
    const T = papaTh[i]; if (!pc.img) { T.id = ''; T.d = ''; return; } if (T.id === pc.id && T.d) return;
    try {
      const c = document.createElement('canvas'), n = 120; c.width = n; c.height = n; const x = c.getContext('2d'), im = pc.img, w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, s = Math.min(w, h);
      x.drawImage(im, (w - s) / 2, Math.max(0, (h - s) * 0.3), s, s, 0, 0, n, n); T.d = c.toDataURL('image/jpeg', 0.72); T.id = pc.id;
    } catch (e) { T.id = ''; T.d = ''; }
  });
}
setInterval(() => { const v = papaThumbV(); papaThumbMake(); if (papaThumbV() !== v) sendTally(); }, 1000);
let papaThLast = 0;
function papaThumbSend() {
  if (Date.now() - papaThLast < 1500) return; papaThLast = Date.now();
  const m = { type: 'ppthumb', v: papaThumbV(), th: papaTh.map((T, i) => (papaPics[i].img && T.id === papaPics[i].id ? T.d : '')) };
  try { live.bc?.postMessage(m); } catch (e) { /* */ } for (const o of live.offl) if (o.kind === 'ctl' && o.dc && o.dc.readyState === 'open') { try { o.dc.send(JSON.stringify(m)); } catch (e) { /* */ } } lnBroadcast(JSON.stringify(m));
}
if (window.ZaalAnim) ZaalAnim.papaImg = (i, id) => (papaPics[i] && papaPics[i].id === id ? papaPics[i].img : null);
/* ansichtkaart: per plaats 4 foto's die de postduif na 'Groete vanoet …' op de kaart laat vallen (blijven op deze laptop, media pool) */
const KF_N = 4, KF_L = 5;
function kfArr(li) {
  const z = S.zaal; if (!Array.isArray(z.kfoto)) z.kfoto = [];
  for (let l = 0; l < KF_L; l++) { const a0 = Array.isArray(z.kfoto[l]) ? z.kfoto[l] : []; z.kfoto[l] = Array.from({ length: KF_N }, (_, i) => ({ img: String(a0[i]?.img || ''), cap: String(a0[i]?.cap ?? '').slice(0, 30), cr: String(a0[i]?.cr || '').slice(0, 60), boom: a0[i]?.boom == null ? (l === 0 && i === 3 ? '1' : '') : a0[i].boom === '1' ? '1' : '', leef: a0[i]?.leef === '0' ? '0' : '' })); }
  z.kfoto.length = KF_L; return li == null ? z.kfoto : z.kfoto[li];
}
const kfPics = Array.from({ length: KF_L }, () => Array.from({ length: KF_N }, () => ({ id: '', img: null, url: '' })));
function kfLoad() { const K = Array.isArray(S.zaal.kfoto) ? S.zaal.kfoto : []; kfPics.forEach((row, l) => row.forEach((pc, i) => picLoad(pc, (Array.isArray(K[l]) && K[l][i]?.img) || ''))); }
setInterval(kfLoad, 1000);
if (window.ZaalAnim) ZaalAnim.kfImg = (l, i, id) => { const pc = kfPics[l] && kfPics[l][i]; return pc && pc.id === id ? pc.img : null; };
function kfCard() {
  const LO = window.ZaalAnim?.LOCS || [], li = clamp(live.kfLoc ?? (S.zaal.loc | 0), 0, KF_L - 1), P = kfArr(li), imgs = live.media.filter((m) => m.kind === 'image'), n = P.filter((q) => q.img).length, fc = LO[li]?.fc || [];
  const tot = kfArr().map((r) => r.filter((q) => q.img).length);
  return `<details class="kffoto" ${live.kfOpen ? 'open' : ''}><summary>📷 Foto's van de plaatsen (${tot.reduce((a, b) => a + b, 0)} van ${KF_N * KF_L})</summary>
    <div class="row"><span class="sbtn file" title="Een bestand met alle foto's van alle plaatsen tegelijk (regiebank-kaartfotos.json)">📦 Alle foto's in één keer laden<input type="file" accept=".json,application/json" data-kfpack></span></div>
    <div class="row"><label>Plaats</label>${LO.map((l, i) => `<button class="sbtn ${li === i ? 'on' : ''}" data-kfloc="${i}">${esc(l.n)} ${tot[i] ? `(${tot[i]})` : ''}</button>`).join('')}</div>
    <p class="note">Na ‘Groete vanoet ${esc(LO[li]?.n || '')}’ komt de postduif terug en laat hij één voor één een polaroid met een foto op de kaart vallen (nu ${n || 'geen'}; vakjes zonder foto slaat hij over). Met 💥 stort het gebouw midden op die foto in elkaar, nadat de polaroid is geland. Met ✨ wordt de foto groot en komt hij even tot leven (Venlo: het bootje vaart weg, Sittard: avond in het stadion, Maastricht: avond op de Maasbrug, Baek: een vliegtuig stijgt op). De kaart duurt dan ${String(zDefOf('kaart', li)).replace('.', ',')} s. Leeg bijschrift = de naam die grijs in het vakje staat. De foto's blijven alleen op deze laptop. Hier een plaats kiezen speelt niets af.</p>
    ${P.map((q, i) => `<div class="row"><label>${i + 1}</label><select data-kfimg="${i}" style="flex:1;min-width:0"><option value="">Geen foto</option>${imgs.map((m) => `<option value="${esc(m.id)}" ${q.img === m.id ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select><span class="sbtn file" title="Foto kiezen">📷<input type="file" accept="image/*" data-kffile="${i}"></span><button class="sbtn ${q.boom ? 'on' : ''}" data-kfboom="${i}" title="Het gebouw midden op de foto stort in elkaar">💥 Stort in</button>${window.ZaalAnim?.leeft?.(kfPics[li]?.[i]?.img) ? `<button class="sbtn ${q.leef === '0' ? '' : 'on'}" data-kfleef="${i}" title="Deze foto wordt groot en komt even tot leven">✨ Leeft</button>` : ''}</div>
    <div class="row"><label></label><input type="text" data-kfcap="${i}" maxlength="30" placeholder="${esc(fc[i] || 'Bijschrift')}" value="${esc(q.cap)}" style="flex:1;min-width:0"></div>`).join('')}
    <div class="row"><canvas id="kfPrev" width="480" height="270" style="width:100%;border-radius:6px;background:#111"></canvas></div></details>`;
}
const kfLi = () => clamp(live.kfLoc ?? (S.zaal.loc | 0), 0, KF_L - 1);
keyForm.addEventListener('click', (e) => { const b = e.target.closest?.('[data-kfboom]'); if (!b) return; const q = kfArr(kfLi())[+b.dataset.kfboom]; q.boom = q.boom ? '' : '1'; save(); renderKeysPane(); });
keyForm.addEventListener('click', (e) => { const b = e.target.closest?.('[data-kfleef]'); if (!b) return; const q = kfArr(kfLi())[+b.dataset.kfleef]; q.leef = q.leef === '0' ? '' : '0'; save(); renderKeysPane(); });
keyForm.addEventListener('click', (e) => { const b = e.target.closest?.('[data-kfloc]'); if (!b) return; live.kfLoc = +b.dataset.kfloc; live.kfOpen = true; renderKeysPane(); });
keyForm.addEventListener('toggle', (e) => { if (e.target.classList?.contains('kffoto')) live.kfOpen = e.target.open; }, true);
/* fotopakket: één bestand met per plaats 4 foto's (+ bijschrift en 💥) in één keer in de vakjes zetten */
keyForm.addEventListener('change', async (e) => {
  if (e.target.dataset.kfpack === undefined) return;
  const f = e.target.files?.[0]; if (!f) return; await kfPak(f); live.kfOpen = true; renderKeysPane();
});
async function kfPak(f) {
  let P; try { P = JSON.parse(await f.text()); } catch (err) { toast('Dit is geen fotopakket van de Regiebank'); return; }
  if (!P || !Array.isArray(P.loc)) { toast('Dit is geen fotopakket van de Regiebank'); return; }
  toast("Foto's laden… even geduld (±15 s)"); let n = 0;
  for (let l = 0; l < KF_L; l++) {
    const row = Array.isArray(P.loc[l]) ? P.loc[l] : [];
    for (let i = 0; i < KF_N; i++) {
      const q = row[i]; if (!q || typeof q.data !== 'string' || !/^data:image\/(jpeg|png|webp);base64,/.test(q.data)) continue;
      try {
        const blob = await (await fetch(q.data)).blob(), m = await addMedia(new File([blob], String(q.name || `kaart-${l + 1}-${i + 1}.jpg`).slice(0, 80), { type: blob.type }));
        if (!m || !m.id) continue;
        const k = kfArr(l)[i]; k.img = m.id; if (typeof q.cap === 'string') k.cap = q.cap.slice(0, 30); if (q.boom != null) k.boom = q.boom ? '1' : ''; n++; toast(`Foto's laden… ${n} klaar`);
      } catch (err) { /* */ }
    }
  }
  kfLoad(); save(); toast(`${n} foto's in de ansichtkaarten gezet ✓ (alleen op deze laptop bewaard)`);
}
keyForm.addEventListener('change', async (e) => {
  const d = e.target.dataset; if (d.kfimg === undefined && d.kffile === undefined && d.kfcap === undefined && d.kfcr === undefined) return;
  const P = kfArr(kfLi());
  if (d.kfimg !== undefined) { P[+d.kfimg].img = e.target.value; kfLoad(); save(); renderKeysPane(); return; }
  if (d.kffile !== undefined) { const i = +d.kffile, f = e.target.files?.[0]; if (!f) return; const m = await addMedia(f); if (!m || !m.id) return; kfArr(kfLi())[i].img = m.id; kfLoad(); save(); renderKeysPane(); toast(`Foto staat in vakje ${i + 1} (alleen op deze laptop bewaard)`); return; }
  if (d.kfcap !== undefined) { P[+d.kfcap].cap = e.target.value.slice(0, 30); save(); return; }
  if (d.kfcr !== undefined) { P[+d.kfcr].cr = e.target.value.slice(0, 60); save(); }
});
keyForm.addEventListener('input', (e) => { const d = e.target.dataset; if (d.kfcap === undefined && d.kfcr === undefined) return; const P = kfArr(kfLi()); if (d.kfcap !== undefined) P[+d.kfcap].cap = e.target.value.slice(0, 30); else P[+d.kfcr].cr = e.target.value.slice(0, 60); clearTimeout(live.kfT); live.kfT = setTimeout(save, 400); });
/* voorbeeld van de foto's op de kaart: speelt het stuk met de duif steeds opnieuw af */
(function kfPrevLoop() {
  let c = document.getElementById('kfPrev'); if (c && (anOn() || !c.clientWidth)) c = null;
  if (c && window.ZaalAnim) { const now = Date.now(), li = kfLi(), st = { ...S.zaal, scene: 'kaart', prev: '', loc: li }, per = Math.round(ZaalAnim.kaartT(st) * 1000 - 5000), t0 = now - (now % Math.max(3000, per)) - 5600; try { ZaalAnim.draw(c.getContext('2d'), c.width, c.height, now, { ...st, t0 }); } catch (e) { /* */ } }
  setTimeout(() => requestAnimationFrame(kfPrevLoop), c ? 40 : 500);
})();
/* voorbeeld in de paparazzi-kaart: speelt de animatie steeds opnieuw af */
(function ppPrevLoop() {
  let c = document.getElementById('ppPrev'); if (c && (anOn() || !c.clientWidth)) c = null;
  if (c && window.ZaalAnim) { const now = Date.now(), liveP = S.zaal.scene === 'paparazzi', demo = { ...S.zaal, ppman: '' }, per = Math.round((ZaalAnim.papaT ? ZaalAnim.papaT(demo).dur : 7) * 1000 + 800), t0 = now - (now % per); try { ZaalAnim.draw(c.getContext('2d'), c.width, c.height, now, liveP ? { ...S.zaal, prev: '' } : { ...demo, scene: 'paparazzi', prev: '', t0 }); } catch (e) { /* */ } }
  setTimeout(() => requestAnimationFrame(ppPrevLoop), c ? 40 : 500);
})();
if (window.ZaalAnim) ZaalAnim.feed2 = () => (S.zaal.bmImg && bmPic.id === S.zaal.bmImg ? bmPic.img : null);

/* ================= draaiboek (loopt mee met de show, kan meeluisteren) ================= */
/* elk onderdeel: titel, korte notitie, zaal-tv-animatie (+ plaats), en woorden waarop hij vanzelf doorspringt */
const DRAAIBOEK = [
  { id: 'welkom', t: 'Binnenkomst', n: '13.00 u groepsfoto · 14.00 u alle vrijwilligers in de schminkruimte · deuren open, rustig wachtscherm', z: 'welkom', w: [] },
  { id: 'elf', t: 'Aftellen naar 14.11', n: 'Klok telt af; om 14.11 u knal + ALLEWIEL! · daarna aftrap: BG + CLD zichtbaar in hun kamertje, FF + SS interviewen in de zaal · Elmar&Co, HK, Bink en Senn, JR en grote prins klaar achter', z: 'elfelf', w: [] },
  { id: 'brief', t: 'Brief uit Den Haag', n: 'CLD schrijft en verzegelt de brief en maakt hem vast aan de postduif (aan een stok, roekoe-geluid) · de duivenmelker lokt de duif en levert de brief bij BG · BG piekert en stelt zich voor', z: 'brief', w: ['brief', 'den haag', 'postduif', 'duivenmelker', 'roekoe'] },
  { id: 'loos', t: 'Wat is loos in Baek', n: 'Elmar&Co, Bink en Senn + FF/SS komen op · Hofkapel speelt het Limburgs Volkslied · ‘Wordt de Vastelaovend afgeschaft?’ · FF+SS: ‘Wat is uw eerste reactie?’ · Bink: ‘Snel, de andere paparazzi komen eraan!’', z: 'volkslied', w: ['afgeschaft', 'elmar', 'wat is er loos', 'volkslied'] },
  { id: 'jr', t: 'Jeugraad als paparazzi', n: 'Elmar roept de Jeugraad op (oude camera’s, flitsers, verrekijkers, de echte grote camera) · daarna de grote prins naar voren · Bink en Senn = hoofdpaparazzi, blijven bij BG', z: 'paparazzi', w: ['jeugdraad', 'jeugraad', 'paparazzi', 'hoofdpaparazzi'] },
  { id: 'plan', t: 'Het plan: reporters op pad', n: 'BG nodigt CLD uit in Beek en stuurt FF+SS naar de locaties (via de stream) · Elmar gaat naar huis: ‘bel me maar’ · Elmar&Co, grote prins en FF+SS verlaten de bühne · act 1 klaarstaan', z: 'oppad', w: ['op pad', 'op stap', 'reporters', 'locaties'] },
  { id: 'bel1', t: 'BG belt CLD', n: 'BG belt CLD over het plan, zij komt naar het zuiden · CLD gaat onderlangs naar de andere kant · kantoor minister opruimen, act 1 klaarzetten · BG tegen Bink en Senn: alleen goede verhalen! · CLD komt binnen bij BG', z: 'videobel', w: ['belt', 'zuiden', 'livestreams'] },
  { id: 'a1', t: 'Act 1 · Valkenburg · Auwt Wieverbal', n: 'Introductiefilmpje Valkenburg · FF+SS in het Auwt Wieverbal · verkleedmuziek, crew gooit kleding op · liedjes: Boursin, In de hiemel, Vrunj is veur aeve, Hakke Takke · opwarmdans De Feesdaag · act 2 klaarstaan', z: 'kaart', loc: 0, w: ['valkenburg', 'wieverbal', 'wijverbal'] },
  { id: 'im1', t: 'Intermezzo', n: 'BG enthousiast · CLD: oude mensen voor schut? · BG tegen Bink en Senn: niet opschrijven! · BG zoekt contact met FF+SS: aangekomen in Venlo', z: 'videobel', w: [] },
  { id: 'a2', t: 'Act 2 · Venlo · Boerebroelof', n: 'Introductiefilmpje Venlo · op ‘Boeren broelof’ (Piet Peetjens) · bruidspaar op de kar, getrokken door een ‘echt’ paard · hooibalen, bloemenboog · ‘Joa!’ · oapeningsdans van Spik en Span · ‘en dat is worum Vastelaovend mot blieve!’', z: 'kaart', loc: 1, w: ['venlo', 'boerenbruiloft', 'boerebroelof', 'bruiloft'] },
  { id: 'lot2', t: 'Loterijnummer', n: 'FF en SS zien een nummer op de rug van een kind en maken het lotnummer bekend · kinderen af zonder muziek · act 3 klaarstaan', z: 'loterij', w: ['loterijnummer', 'lotnummer', 'het nummer'] },
  { id: 'bv', t: 'Postduif: best verklede', n: 'Intermezzo: BG laaiend, oude traditie · CLD: wat heeft trouwen met carnaval te maken? · ‘beetje fake news is niet erg’ · postduif + duivenmelker (roekoe): best verklede jongen en meisje · CLD wil vertrekken, BG: ‘We zijn nog niet klaar!’', z: 'duif', w: ['verklede', 'verkleed', 'best verklede', 'verkleid'] },
  { id: 'a3', t: 'Act 3 · Sittard · Appelsienesjmiete', n: 'Introfilmpje Sittard · kisten, appelsienen, jurybordjes appel/sien · estafette, balanceren, het grote sjmiete · winnaar: heel Sittard! · ‘Lang leve de Vastelaovend, Allewiel!’ · polonaise op Viva Tirol · act 4 klaarstaan', z: 'kaart', loc: 2, w: ['sittard', 'appelsien', 'sinaasappel'] },
  { id: 'sjm', t: 'Appelsienesjmiete · scorebord', n: 'Scorebord TEAM APPEL tegen TEAM SIEN, begint op 0 – 0 · tik +1 na elk spel: estafette, balanceren, het grote sjmiete · op het eind WINNAAR: heel Sittard!', z: 'sjmiete', loc: 2, w: ['scorebord', 'team appel', 'team sien', 'estafette'] },
  { id: 'im2', t: 'Intermezzo', n: 'CLD: wat is carnaval aan met eten gooien? · BG: niet Carnaval maar Vastelaovend! · muziek, eigen tradities, zelfs de hoofdstad Maastricht · BG schept op tegen Bink en Senn', z: 'videobel', w: ['vastelaovend', 'hoofdstad'] },
  { id: 'a4', t: 'Act 4 · Maastricht · Zaate hermenie', n: 'Introfilmpje Maastricht · harmonie speelt in de zaal, zoekt het Vrijthof, dan op het podium (0:00–0:40) · Mooswief omhoog op Snollebollekes (0:19–1:00) · lot 111 op het schort: 4e prijs · act 5 klaarstaan', z: 'kaart', loc: 3, w: ['maastricht', 'vrijthof', 'hermenie', 'harmonie', 'mooswief'] },
  { id: 'vrijt', t: 'Waar is het Vrijthof?', n: 'Tegelijk starten met de harmonie in de zaal · druk VERDER/spatie als ze het vinden: GEVONDEN! · nog eens VERDER voor de act-animatie Zaate hermenie', z: 'vrijthof', loc: 3, w: ['vrijthof'] },
  { id: 'lot4', t: 'Loterijnummer · Maastricht', n: 'Lot 111 op het schort van het Mooswief: de 4e prijs! · iedereen applaus', z: 'loterij', tx: '111', w: ['lot 111', 'vierde prijs', '4e prijs'] },
  { id: 'im3', t: 'Intermezzo', n: 'BG: donkere straten, prachtige wagens en verlichting, de oudste lichtstoet · CLD benieuwd · Bink en Senn maken foto’s van de kluis: ‘daar weg!’', z: 'straat', w: ['wagens', 'donkere straten'] },
  { id: 'a5', t: 'Act 5 · Baek · Leechsjtoet', n: 'Introfilmpje Beek · dansact met glow in the dark + kort toneelstukje · lotnummer op de locomotief · act blijft op de bühne staan', z: 'kaart', loc: 4, w: ['leechstoet', 'lichtstoet', 'optocht'] },
  { id: 'lot5', t: 'Loterijnummer · Baek', n: 'Het lotnummer op de wagen (locomotief) · vul het nummer in bij ‘Tekst in beeld’ in het draaiboek, of bij de zaal-tv', z: 'loterij', w: ['locomotief', 'op de wagen'] },
  { id: 'flash', t: 'Flashmob', n: 'Waarom blijven ze staan? Bink en Senn: ‘een TikTok-wedstrijd!’ · alle acts + JR doen mee · daarna JR achter de coulissen, Elmar&Co klaarstaan', z: 'dans', w: ['flashmob', 'flash mob', 'tiktok'] },
  { id: 'im4', t: 'Intermezzo + Elmar&Co', n: 'CLD mist nog een ultiem voorbeeld · BG: wie kan ik bellen? (Nokia-tune) · Elmar&Co komen naar voren: het uitroepen van de Jeugprins ontbreekt nog · de oude prinsen moeten aftreden', z: 'gsm', w: ['belangrijk item', 'inzichten', 'ultiem'] },
  { id: 'aftr', t: 'Aftreden Bink en Senn', n: 'Bink en Senn treden af · CLD ontroerd, neemt de Vastelaovend mee naar Den Haag met hulp van Bink en Senn · CLD + Bink en Senn verlaten de bühne · BG razend enthousiast', z: 'merci', w: ['aftreden', 'afscheid'] },
  { id: 'kluis', t: 'Kluis: 11 punten', n: 'Moment suprême: de 11 punten worden draaiend aan de kluis benoemd', z: 'prins', w: ['kluis', 'elf punten', '11 punten', 'moment suprême'] },
  { id: 'uitr', t: 'Uitroepen Jeugprins + Adjudant', n: 'Jeugprins uit de Pottentaot, adjudant uit de kluis · ouders/verzorgers naar voren', z: 'draailogo', w: ['jeugdprins', 'jeugprins', 'adjudant', 'nieuwe prins'] },
  { id: 'bedank', t: 'Bedankjes en medailles', n: 'Bedankjes uitdelen · medailles, eerst aan de vrijwilligers van de Jeugzitting!', z: 'tekst', w: ['medaille', 'medailles', 'bedankt', 'vrijwilligers'] },
  { id: 'slot', t: 'Slotbeeld', n: 'Vuurwerk boven Baek: merci en tot volgend jaor', z: 'slot', w: ['tot volgend jaar', 'slotbeeld', 'tot ziens', 'einde'] },
];
/* oude volgorde (versie 1): om opgeslagen woorden, autocue-teksten en camera's per punt mee te verhuizen */
const DB_OLD1 = ['elf', 'aftrap', 'brief', 'loos', 'jr', 'tl', 'a1', 'im1', 'a2', 'bv', 'a3', 'im2', 'a4', 'im3', 'a5', 'lot', 'flash', 'im4', 'aftr', 'kluis', 'uitr', 'bedank', 'slot'];
/* versie 2 (voor draaiboek 10): tl en lot zijn eruit, plan en bel1 erbij */
const DB_OLD2 = ['welkom', 'elf', 'aftrap', 'brief', 'loos', 'jr', 'tl', 'a1', 'im1', 'a2', 'lot2', 'bv', 'a3', 'im2', 'a4', 'im3', 'a5', 'lot', 'flash', 'im4', 'aftr', 'kluis', 'uitr', 'bedank', 'slot'];
const DB_REN = { tl: 'plan' };
const DB_VER = '3';
/* Limburgse (en verhaspelde) varianten: de spraakherkenning is Nederlands, dus Limburgs komt er soms anders uit */
const DB_LIMB = {
  'Brief uit Den Haag': ['breef', 'brif', 'de haag', 'haag', 'doef', 'duuf'],
  'Wat is loos in Baek': ['wat is los', 'aafgesjaf', 'afgesjaf', 'afgesjaft', 'loos in baek'],
  'Jeugraad als paparazzi': ['jeugraod', 'jeugdraod', 'paparazi'],
  'Het plan: reporters op pad': ['efkes later', 'op paad', 'onderweg', 'reportes'],
  'BG belt CLD': ['beld', 'zuie', 'zuje'],
  'Postduif: best verklede': ['bès verkleid', 'bes verkleid', 'verkleide', 'kostuum', 'doef', 'duuf'],
  'Act 1 · Valkenburg · Auwt Wieverbal': ['vallekeberg', 'valkeberg', 'valkebörg', 'valkeburg', 'wiever'],
  'Act 2 · Venlo · Boerebroelof': ['broelof', 'boerebrulof', 'boerebroelf', 'venloo'],
  'Brief: best verklede': ['bès verkleid', 'bes verkleid', 'verkleide', 'kostuum'],
  'Act 3 · Sittard · Appelsienesjmiete': ['zittert', 'sitterd', 'zitterd', 'appelsiene', 'sjmiete'],
  'Act 4 · Maastricht · Zaate hermenie': ['mestreech', 'mestreeg', 'maastreech', 'vriethof', 'zaate', 'zate hermenie'],
  'Intermezzo': [],
  'Act 5 · Baek · Leechsjtoet': ['lichstoet', 'leegstoet', 'leechsjtoet', 'stoet', 'optoch'],
  'Flashmob': ['flesjmob', 'flashmop', 'danse', 'dansen', 'tiktak', 'tik tok'],
  'Intermezzo + Elmar&Co': ['inzichte', 'belangriek'],
  'Aftreden Bink en Senn': ['aaftreje', 'aftreje', 'aafsjeid', 'afsjeid', 'aafscheid'],
  'Kluis: 11 punten': ['kluus', 'kloes', 'ellef punte', 'elf punte', 'ellef punten'],
  'Uitroepen Jeugprins + Adjudant': ['nuuje prins', 'nieje prins', 'nieuwe prins', 'prinske'],
  'Bedankjes en medailles': ['merci', 'medalje', 'medaljes', 'vriewilligers'],
  'Loterijnummer': ['loterienummer', 'lotnummer', 'lötje'],
  'Binnenkomst': [],
  'Slotbeeld': ['tot volgend jaor', 'houdoe', 'adjuu', 'slot'],
};
/* eigen woorden per onderdeel (in te vullen in het draaiboek) */
let DB_OWN = {};
try { DB_OWN = JSON.parse(localStorage.getItem('regiebank-dbwords') || '{}') || {}; } catch (e) { /* */ }
function dbWords(j) {
  const it = DRAAIBOEK[j]; if (!it) return [];
  const own = String(DB_OWN[j] || '').split(',').map((x) => x.trim().toLowerCase()).filter((x) => x.length > 1);
  return [...it.w, ...(DB_LIMB[it.t] || []), ...own];
}
/* klanken gelijk trekken: Limburgs, Nederlands en wat de herkenning ervan maakt komen zo dichter bij elkaar */
function dbNorm(t) {
  return ' ' + String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/ij|ei|y/g, 'i').replace(/sch|sj/g, 's').replace(/ch/g, 'g').replace(/oe/g, 'u').replace(/ao|oa|ae/g, 'a').replace(/ie/g, 'i').replace(/eu|ui|ö|ü/g, 'u')
    .replace(/dt\b|d\b/g, 't').replace(/[^a-z0-9 ]+/g, ' ').replace(/([a-z])\1+/g, '$1').replace(/ +/g, ' ').trim() + ' ';
}
function dbLev(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
  return p[b.length];
}
function dbMatch(txt, words) {
  const T = dbNorm(txt), toks = T.trim().split(' ');
  return words.some((w) => {
    if (txt.includes(w)) return true;
    const W = dbNorm(w).trim(); if (!W) return false;
    if (T.includes(' ' + W + ' ') || (W.length >= 6 && T.includes(W))) return true;
    const Wj = W.replace(/ /g, ''), n = W.split(' ').length;
    if (Wj.length < 5) return false;
    const max = Wj.length >= 8 ? 2 : 1;
    /* losse woorden, en woorden die de herkenning in stukken hakt (flash mob, valken burg) */
    for (let i = 0; i < toks.length; i++) for (const m of new Set([n, n + 1])) {
      if (i + m > toks.length) continue;
      const k = toks.slice(i, i + m).join('');
      if (k.length >= 4 && dbLev(k, Wj) <= max) return true;
    }
    return false;
  });
}
/* eigen draaiboek (zelf aangepast in de regie) vervangt het standaard-draaiboek */
const DB_STD = DRAAIBOEK.map((x) => ({ ...x, w: [...(x.w || [])] }));
/* eenmalig naar draaiboek 10: een zelf aangepast draaiboek krijgt de nieuwe punten en teksten; camera's per punt en eigen punten blijven */
let DB_MIGMAP = null;
try {
  const v = localStorage.getItem('regiebank-dbver') || '', e = JSON.parse(localStorage.getItem('regiebank-dbeigen') || 'null');
  if (v !== DB_VER && Array.isArray(e) && e.length) {
    const std = DRAAIBOEK.map((x) => ({ ...x, w: [...x.w] })), idOf = (x) => DB_REN[x?.id] || x?.id, known = new Set([...DB_OLD1, ...DB_OLD2, 'welkom', 'lot2']), out = [];
    std.forEach((x) => { const o = e.find((y) => y && idOf(y) === x.id); if (o && o.cam) x.cam = o.cam; out.push(x); });
    /* eigen punten: achter het bekende punt dat er in jouw versie vóór stond */
    let prev = null; const extra = [];
    e.forEach((y) => { if (!y || typeof y.t !== 'string') return; if (known.has(y.id)) { prev = idOf(y); return; } extra.push([prev, y]); });
    extra.reverse().forEach(([pid, y]) => { let at = pid ? out.findIndex((x) => x.id === pid) : -1; if (pid && at < 0) at = out.length - 1; out.splice(at + 1, 0, y); });
    DB_MIGMAP = e.map((y) => { const j = out.indexOf(y); return j >= 0 ? j : out.findIndex((x) => y && x.id === idOf(y) && known.has(y.id)); });
    localStorage.setItem('regiebank-dbeigen', JSON.stringify(out));
  }
} catch (e) { /* */ }
try { const e = JSON.parse(localStorage.getItem('regiebank-dbeigen') || 'null'); if (Array.isArray(e) && e.length) DRAAIBOEK.splice(0, DRAAIBOEK.length, ...e.filter((x) => x && typeof x.t === 'string').map((x) => ({ id: String(x.id || ''), t: x.t.slice(0, 80), n: String(x.n || '').slice(0, 300), z: String(x.z || ''), ...(x.loc >= 0 ? { loc: x.loc | 0 } : {}), ...(typeof x.tx === 'string' && x.tx.trim() ? { tx: x.tx.trim().slice(0, 90) } : {}), ...(x.atem >= 1 && x.atem <= 8 ? { atem: x.atem | 0 } : {}), ...(x.cam && x.cam.i >= 0 ? { cam: { i: x.cam.i | 0, k: x.cam.k == null ? -1 : x.cam.k | 0, w: ['end', 'sec'].includes(x.cam.w) ? x.cam.w : 'start', s: clamp(+x.cam.s || 10, 0.5, 600), b: clamp(+x.cam.b || 0, 0, 600), h: ['mix', 'cut', 'pvw'].includes(x.cam.h) ? x.cam.h : 'mix' } } : {}), w: Array.isArray(x.w) ? x.w.map(String).slice(0, 20) : [] }))); } catch (e) { /* */ }
/* eenmalig: het punt 'Aftrap Jeugzitting' (intro-film) is weg, ook in een zelf aangepast draaiboek. Het staat hier nog even op zijn oude plek;
   DB_WEG3 haalt het onderaan weg, zodat eigen woorden, autocue, camera's en de plek in de show meeschuiven */
let DB_WEG3 = false;
try {
  if (!localStorage.getItem('regiebank-geenaftrap')) {
    if (!localStorage.getItem('regiebank-dbeigen') && localStorage.getItem('regiebank-dbver') === DB_VER) DRAAIBOEK.splice(2, 0, { id: 'aftrap', t: 'Aftrap Jeugzitting', n: '', z: 'intro', w: [] });
    DB_WEG3 = true;
  }
} catch (e) { /* */ }
/* eenmalig: het scorebord (Sittard) en 'Waar is het Vrijthof?' (Maastricht) zijn eigen punten, ook in een zelf aangepast draaiboek */
const DB_NEW2 = ['sjm', 'vrijt'];
let DB_SHIFT2 = false;
try {
  if (!localStorage.getItem('regiebank-actpunten')) {
    DB_SHIFT2 = localStorage.getItem('regiebank-dbver') === DB_VER;
    [['a3', 'sjm'], ['a4', 'vrijt']].forEach(([na, id]) => { const k = DRAAIBOEK.findIndex((x) => x.id === na), it = DB_STD.find((x) => x.id === id); if (k >= 0 && !DRAAIBOEK.some((x) => x.id === id)) DRAAIBOEK.splice(k + 1, 0, { ...it, w: [...it.w] }); });
    if (localStorage.getItem('regiebank-dbeigen')) localStorage.setItem('regiebank-dbeigen', JSON.stringify(DRAAIBOEK));
    localStorage.setItem('regiebank-actpunten', '1');
  }
} catch (e) { /* */ }
/* eenmalig: punt 'Aftreden Bink en Senn' krijgt de animatie Eigen tekst, zodat je daar zelf een bedank-tekst intypt (ook in een zelf aangepast draaiboek, als daar nog applaus stond) */
/* eenmalig: 'BG belt Elmar' krijgt de gsm en de flashmob de danswedstrijd (ook in een zelf aangepast draaiboek, als daar nog de oude animatie stond) */
try { if (!localStorage.getItem('regiebank-gsmdans')) { DRAAIBOEK.forEach((x) => { if (x.id === 'im4' && x.z === 'logo') x.z = 'gsm'; if (x.id === 'flash' && x.z === 'allewiel') x.z = 'dans'; }); const ins = (after, it) => { const k = DRAAIBOEK.findIndex((x) => x.id === after); if (k >= 0 && !DRAAIBOEK.some((x) => x.id === it.id)) DRAAIBOEK.splice(k + 1, 0, it); }; ins('a4', { id: 'lot4', t: 'Loterijnummer · Maastricht', n: 'Lot 111 op het schort van het Mooswief: de 4e prijs! · iedereen applaus', z: 'loterij', tx: '111', w: ['lot 111', 'vierde prijs', '4e prijs'] }); ins('a5', { id: 'lot5', t: 'Loterijnummer · Baek', n: 'Het lotnummer op de wagen (locomotief) · vul het nummer in bij ‘Tekst in beeld’ in het draaiboek, of bij de zaal-tv', z: 'loterij', w: ['locomotief', 'op de wagen'] }); if (localStorage.getItem('regiebank-dbeigen')) localStorage.setItem('regiebank-dbeigen', JSON.stringify(DRAAIBOEK)); localStorage.setItem('regiebank-gsmdans', '1'); } } catch (e) { /* */ }
/* eenmalig: bij de postduif (best verklede) speelt de postduif-uitslag in plaats van de brief uit Den Haag */
try { if (!localStorage.getItem('regiebank-merci')) { DRAAIBOEK.forEach((x) => { if (x.id === 'aftr' && x.z === 'tekst' && !x.tx) x.z = 'merci'; }); if (localStorage.getItem('regiebank-dbeigen')) localStorage.setItem('regiebank-dbeigen', JSON.stringify(DRAAIBOEK)); localStorage.setItem('regiebank-merci', '1'); } } catch (e) { /* */ }
try { if (!localStorage.getItem('regiebank-duif')) { DRAAIBOEK.forEach((x) => { if (x.id === 'bv' && x.z === 'brief') x.z = 'duif'; }); if (localStorage.getItem('regiebank-dbeigen')) localStorage.setItem('regiebank-dbeigen', JSON.stringify(DRAAIBOEK)); localStorage.setItem('regiebank-duif', '1'); } } catch (e) { /* */ }
/* eenmalig: bij het intermezzo voor act 5 (donkere straten, verlichting) de lichtjes in de straat in plaats van het logo */
try { if (!localStorage.getItem('regiebank-straat')) { DRAAIBOEK.forEach((x) => { if (x.id === 'im3' && x.z === 'logo') x.z = 'straat'; }); if (localStorage.getItem('regiebank-dbeigen')) localStorage.setItem('regiebank-dbeigen', JSON.stringify(DRAAIBOEK)); localStorage.setItem('regiebank-straat', '1'); } } catch (e) { /* */ }
/* eenmalig: bij 'Wat is loos in Baek' speelt de Hofkapel het Limburgs volkslied: eerst de vlag, daarna (VERDER) Wat is loos in Baek */
try { if (!localStorage.getItem('regiebank-volkslied')) { DRAAIBOEK.forEach((x) => { if (x.id === 'loos' && x.z === 'nieuws') x.z = 'volkslied'; }); if (localStorage.getItem('regiebank-dbeigen')) localStorage.setItem('regiebank-dbeigen', JSON.stringify(DRAAIBOEK)); localStorage.setItem('regiebank-volkslied', '1'); } } catch (e) { /* */ }
try { if (!localStorage.getItem('regiebank-aftrtx')) { DRAAIBOEK.forEach((x) => { if (x.id === 'aftr' && (x.z === 'applaus' || !x.z)) x.z = 'tekst'; }); if (localStorage.getItem('regiebank-dbeigen')) localStorage.setItem('regiebank-dbeigen', JSON.stringify(DRAAIBOEK)); localStorage.setItem('regiebank-aftrtx', '1'); } } catch (e) { /* */ }
/* eenmalig: het punt 'Jeugraad als paparazzi' krijgt zijn eigen animatie (ook in een zelf aangepast draaiboek, als daar nog ALLEWIEL! stond) */
/* eenmalig: bij het uitroepen (punt 27) draait het logo; de onthulling is weggehaald (terug te zetten bij de weggehaalde animaties) */
try { if (!localStorage.getItem('regiebank-uitrlogo')) { DRAAIBOEK.forEach((x) => { if (x.id === 'uitr' && x.z === 'onthul') x.z = 'draailogo'; }); if (localStorage.getItem('regiebank-dbeigen')) localStorage.setItem('regiebank-dbeigen', JSON.stringify(DRAAIBOEK)); if (!DRAAIBOEK.some((x) => x.z === 'onthul')) { const h = zHidden(); if (!h.includes('onthul')) S.zaal.zhide = [...h, 'onthul'].join(','); } localStorage.setItem('regiebank-uitrlogo', '1'); } } catch (e) { /* */ }
/* eenmalig: het punt 'reporters op pad' krijgt zijn eigen animatie (als daar nog het logo stond) */
try { if (!localStorage.getItem('regiebank-oppad1')) { DRAAIBOEK.forEach((x) => { if (x.id === 'plan' && x.z === 'logo') x.z = 'oppad'; }); if (localStorage.getItem('regiebank-dbeigen')) localStorage.setItem('regiebank-dbeigen', JSON.stringify(DRAAIBOEK)); localStorage.setItem('regiebank-oppad1', '1'); } } catch (e) { /* */ }
/* de 11 punten staan voortaan standaard op zelf klikken (elke druk op VOLGENDE of spatie is een punt) */
try { if (!localStorage.getItem('regiebank-pman1')) { S.zaal.pman = '1'; localStorage.setItem('regiebank-pman1', '1'); } } catch (e) { /* */ }
try { if (!localStorage.getItem('regiebank-papa1')) { const e = JSON.parse(localStorage.getItem('regiebank-dbeigen') || 'null'); if (Array.isArray(e) && e.some((x) => x && x.id === 'jr' && x.z === 'allewiel')) { e.forEach((x) => { if (x && x.id === 'jr' && x.z === 'allewiel') x.z = 'paparazzi'; }); localStorage.setItem('regiebank-dbeigen', JSON.stringify(e)); DRAAIBOEK.forEach((x) => { if (x.id === 'jr' && x.z === 'allewiel') x.z = 'paparazzi'; }); } localStorage.setItem('regiebank-papa1', '1'); } } catch (e) { /* */ }
const DB_ = { idx: 0, follow: true, listen: false };
try { Object.assign(DB_, JSON.parse(localStorage.getItem('regiebank-draaiboek') || '{}')); } catch (e) { /* */ }
DB_.idx = clamp(DB_.idx | 0, 0, DRAAIBOEK.length - 1);
/* kleur per draaiboekpunt (op id, zodat hij meeverhuist als je punten verschuift) */
const DBCOLS = [['', 'geen'], ['#e53935', 'rood'], ['#b71c1c', 'donkerrood'], ['#fb8c00', 'oranje'], ['#f2b632', 'goud'], ['#fdd835', 'geel'], ['#c0ca33', 'limoen'], ['#43a047', 'groen'], ['#1b5e20', 'donkergroen'], ['#26a69a', 'turquoise'], ['#00bcd4', 'cyaan'], ['#64b5f6', 'lichtblauw'], ['#1e88e5', 'blauw'], ['#0d47a1', 'donkerblauw'], ['#5c6bc0', 'indigo'], ['#8e24aa', 'paars'], ['#ce93d8', 'lila'], ['#ec407a', 'roze'], ['#d81b60', 'magenta'], ['#8d6e63', 'bruin'], ['#9e9e9e', 'grijs']];
const DBCOL_OK = (c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
let DBCOL = {}; try { DBCOL = JSON.parse(localStorage.getItem('regiebank-dbkleur') || '{}') || {}; } catch (e) { DBCOL = {}; }
const dbKey = (x) => String(x?.id || x?.t || '');
const dbColOf = (i) => { const c = DBCOL[dbKey(DRAAIBOEK[i])]; return DBCOL_OK(c) ? c : ''; };
function dbColSet(i, c) { const k = dbKey(DRAAIBOEK[i]); if (!k) return; if (DBCOL_OK(c)) DBCOL[k] = c.toLowerCase(); else delete DBCOL[k]; try { localStorage.setItem('regiebank-dbkleur', JSON.stringify(DBCOL)); } catch (e) { /* */ } }
/* 'Geef alles een kleur': kleur naar soort punt */
const DBCAT = [['Act', '#e53935'], ['Intermezzo', '#1e88e5'], ['Brief / loterij', '#fdd835'], ['Begin van de show', '#fb8c00'], ['Prins, adjudant, kluis', '#f2b632'], ['Muziek / flashmob', '#ec407a'], ['Bedankjes / slot', '#43a047'], ['Overig', '#26a69a']];
function dbCatOf(x) {
  const t = String(x?.t || '').toLowerCase(), z = String(x?.z || '');
  if (/^act\b/.test(t) || ['kaart', 'act', 'live', 'sjmiete', 'vrijthof'].includes(z)) return 0;
  if (/intermezzo/.test(t)) return 1;
  if (/brief|loterij|lootje/.test(t) || ['brief', 'brievenbus', 'loterij'].includes(z)) return 2;
  if (/prins|adjudant|kluis|aftreden/.test(t) || ['prins', 'onthul'].includes(z)) return 4;
  if (/flashmob|dans|liedje|muziek/.test(t) || z === 'allewiel') return 5;
  if (/bedank|medaille|slot|einde/.test(t) || z === 'slot') return 6;
  if (/binnenkomst|aftellen|aftrap|welkom|opening/.test(t) || ['welkom', 'elfelf', 'intro'].includes(z)) return 3;
  return 7;
}
function dbColAll() {
  if (Object.keys(DBCOL).length && !confirm('Alle punten een kleur geven naar soort? Kleuren die je zelf hebt gekozen worden overschreven.')) return;
  DRAAIBOEK.forEach((x, i) => dbColSet(i, DBCAT[dbCatOf(x)][1]));
  live.dbLegend = true; renderKeysPane(); renderDb(); sendTally(true); toast('Alle punten hebben een kleur. Tik op een rondje om er één aan te passen.');
}
/* kleurenkaart bij het rondje */
function dbColPop(i, btn) {
  document.querySelector('.dbpop')?.remove();
  const pop = document.createElement('div'); pop.className = 'dbpop'; const cur = dbColOf(i);
  pop.innerHTML = `<div class="dbpopt">${esc(DRAAIBOEK[i]?.t || '')}</div><div class="dbsw">${DBCOLS.map(([c, n]) => `<button data-c="${c}" title="${n}" class="${c === cur || (!c && !cur) ? 'on' : ''}${c ? '' : ' none'}" style="${c ? `background:${c}` : ''}">${c ? '' : '✕'}</button>`).join('')}</div><label class="dbown">🎨 Eigen kleur… <input type="color" value="${cur || '#e53935'}"></label>`;
  document.body.appendChild(pop);
  const r = btn.getBoundingClientRect(), W = pop.offsetWidth, H = pop.offsetHeight;
  pop.style.left = `${Math.max(8, Math.min(innerWidth - W - 8, r.left))}px`; pop.style.top = `${r.bottom + H + 8 > innerHeight ? Math.max(8, r.top - H - 6) : r.bottom + 6}px`;
  const done = (c) => { dbColSet(i, c); pop.remove(); renderKeysPane(); renderDb(); sendTally(true); };
  pop.addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (b) done(b.dataset.c); });
  pop.querySelector('input').addEventListener('change', (e) => done(e.target.value));
  setTimeout(() => { const off = (e) => { if (!pop.contains(e.target)) { pop.remove(); document.removeEventListener('pointerdown', off, true); } }; document.addEventListener('pointerdown', off, true); }, 0);
}
const dbSave = () => { try { localStorage.setItem('regiebank-draaiboek', JSON.stringify({ idx: DB_.idx, follow: DB_.follow, listen: DB_.listen })); } catch (e) { /* */ } };
live.heard = ''; live.heardT = 0;
/* ================= showklok ================= */
const SHOW = { start: 0, marks: {}, end: '' };
try { Object.assign(SHOW, JSON.parse(localStorage.getItem('regiebank-show') || '{}')); } catch (e) { /* */ }
const showSave = () => { try { localStorage.setItem('regiebank-show', JSON.stringify(SHOW)); } catch (e) { /* */ } };
function showMark(i) {
  if (live.probe) return; /* probeermodus loopt het draaiboek door: telt niet mee */
  const now = Date.now();
  if (i === 0) { SHOW.start = 0; SHOW.marks = {}; } else if (!SHOW.start) SHOW.start = now;
  SHOW.marks[i] = now; showSave();
}
const shms = (ms) => { const t = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(t / 3600)}:${pad2(Math.floor(t / 60) % 60)}:${pad2(t % 60)}`; };
const mss = (ms) => { const t = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(t / 60)}:${pad2(t % 60)}`; };
const hhmm = (t) => { const d = new Date(t); return `${d.getHours()}.${pad2(d.getMinutes())}`; };
function showInfo() {
  if (!SHOW.start) return null;
  const now = Date.now(), N = DRAAIBOEK.length, i = DB_.idx, cur = Math.min(now, SHOW.marks[i] || now);
  const done = Math.max(0, i - 1), avg = done > 0 ? (cur - SHOW.start) / done : 8 * 60000;
  const est = Math.max(now, cur + avg * (N - i));
  let late = null;
  const m = /^(\d{1,2})[:.](\d{2})$/.exec(String(SHOW.end || '').trim());
  if (m) { const d = new Date(SHOW.start); d.setHours(+m[1], +m[2], 0, 0); if (d.getTime() < SHOW.start - 3 * 3600e3) d.setDate(d.getDate() + 1); late = Math.round((est - d.getTime()) / 60000); }
  return { el: now - SHOW.start, item: now - cur, est, late };
}
function showText(plain) {
  const I = showInfo();
  if (!I) return plain ? '' : null;
  const lt = I.late == null ? '' : I.late > 1 ? ` (+${I.late} min)` : I.late < -1 ? ` (${I.late} min)` : ' (op schema)';
  return plain ? `Show ${shms(I.el)} · dit onderdeel ${mss(I.item)} · einde ±${hhmm(I.est)}${lt}` : { I, lt };
}
let showLastHtml = '';
function showTick() {
  const el = $('#showClk'); if (!el) return;
  const r = showText();
  let h, cls = 'showclk';
  const cd = !r && typeof cdInfo === 'function' ? cdInfo() : null;
  if (!r && cd) {
    cls += ' cd' + (cd.left < 5 * 60e3 ? ' soon' : '');
    const dt = cd.doors > 5 && cd.dLeft > 0 ? ` · deuren ${cdFmt(cd.dLeft)}` : '';
    const RK = rekInfo(), rk = RK.h ? ` <span class="late">⏸ WACHT OP AKKOORD${RK.lg ? ' · LOGO' : ''}</span>` : RK.p ? ' <span class="late">⏸ STIL</span>' : RK.off ? ` <span class="late">+${rekTxt(RK.off * 1000)}</span>` : '';
    h = cd.left > 0 ? `<b>START</b> ${esc(String(S.zaal.tgt || '').replace(':', '.')) || hhmm(cd.T)} · nog ${cdFmt(cd.left)}${rk}${dt}` : `<b>SHOWTIJD</b> ${hhmm(cd.T)} · +${cdFmt(-cd.left)}`;
    el.title = `Aftellen naar de aftrap om ${hhmm(cd.T)}${cd.doors ? ` (deuren open ${cd.doors} min vooraf)` : ''}. Instellen in de startcontrole. Klik voor de startcontrole.`;
  }
  else if (!r) h = 'SHOW –';
  else {
    const { I, lt } = r; cls += ' run' + (I.late > 5 ? ' late' : '');
    const lm = I.late == null || Math.abs(I.late) <= 1 ? '' : I.late > 0 ? ` +${I.late}m` : ` ${I.late}m`;
    h = `<b>SHOW</b> ${shms(I.el).replace(/:\d\d$/, '')} ▸${mss(I.item)} →${hhmm(I.est)}${lm ? `<span class="${I.late > 1 ? 'late' : 'ok'}">${lm}</span>` : ''}`;
    el.title = `Showklok · ${showText(true)}. Klik voor de startcontrole.`;
  }
  if (h !== showLastHtml) { el.innerHTML = h; el.className = cls; showLastHtml = h; }
  if (!$('#chk').hidden) renderChk();
}

/* naar een onderdeel springen: zaal-tv volgt (als meelopen aan staat) */
/* VOLGENDE (grote knop op de iPad): volgend punt + de animatie op de zaal-tv (ook als meelopen uit staat) + eerste beeld op preview */
function dbVolgende(ver, druk) { /* ver = vanaf iPad of telefoon: die houdt dubbele tikken zelf al tegen */
  if (live.probe || live.soep) return;
  /* dubbel gedrukt (Mac, iPad of allebei tegelijk) telt als één keer, anders sla je een punt over. De 11 punten hebben hun eigen, kortere rem */
  { const n = druk || Date.now(); if (!pWacht() && Math.abs(n - (live.volgT || 0)) < 700) return; live.volgT = n; }
  if (zVerder(ver)) return;
  if (DB_.idx >= DRAAIBOEK.length - 1) { toast('Dit was het laatste punt van het draaiboek'); return; }
  const f = DB_.follow; DB_.follow = true; dbGo(DB_.idx + 1, 'volgende'); DB_.follow = f; dbSave();
}
function dbGo(i, why) {
  if (live.soep) return; /* de Soepeltest loopt */
  i = clamp(i | 0, 0, DRAAIBOEK.length - 1);
  if (i === DB_.idx && why !== 'force') return;
  DB_.idx = i; dbSave(); showMark(i); cueFrom(i);
  if (live.oefa) { live.oefa.until = Date.now() + oefDur(i); live.oefa.left = oefDur(i); }
  if (PR.follow && !live.probe) prSwitch(i);
  const it = DRAAIBOEK[i];
  if (DB_.follow && it.z) { if (it.loc != null) { S.zaal.loc = it.loc; zActSync(); } if (it.z === 'tekst' && it.tx) S.zaal.text = it.tx; if (it.z === 'loterij') { if (it.tx) { if (!live.numDb) live.numMan = S.zaal.num; live.numDb = true; S.zaal.num = it.tx.replace(/[^0-9]/g, '').slice(0, 6); } else if (live.numDb) { S.zaal.num = live.numMan || ''; live.numDb = false; } } zaalGo(it.z); }
  if (DB_.follow && it.atem && why !== 'test') { try { atemTake(it.atem); } catch (e) { /* */ } }
  camArm(i);
  logEv(`Draaiboek: ${it.t}${why === 'gehoord' ? ' (gehoord)' : ''}`);
  if (live.recorder) actRecStart(i);
  if (why === 'gehoord') toast(`Draaiboek → ${it.t} (gehoord: "${live.heard}")`);
  renderDb(); if (paneOn('keys')) renderKeysPane(); sendTally(true); save();
}
/* ---- oefenavond: het hele draaiboek loopt vanzelf door, met de animaties en 'OEFENEN' op de zaal-tv ---- */
function oefDur(i) {
  const O = live.oefa, it = DRAAIBOEK[i]; if (!O || !it) return 10000;
  /* lang genoeg om de animatie (en wat er vanzelf na komt) helemaal te zien */
  let need = 0, k = it.z, n = 0;
  while (k && n++ < 4) { const r = zNextOf(k); if (!r || !window.ZaalAnim?.SCENES.some(([q]) => q === r.next)) break; need += (r.sec ?? zDefOf(k) ?? 6) + (window.ZaalAnim?.bumpOf?.({ ...S.zaal, scene: r.next, prev: k }) ? 1.3 : 0); k = r.next; }
  if (!need && it.z && zDurOf(it.z) > 0) need = zDurOf(it.z);
  if (it.z === 'elfelf') need = 0; // het aftellen wacht op de echte klok
  return Math.max(O.tempo, need + 4) * 1000;
}
function oefAvond(tempo) {
  if (live.oefa) { oefStop(); return; }
  if (live.probe) { toast('Stop eerst de probeermodus'); return; }
  const zi = zaalIn();
  live.oefa = { tempo: tempo || 12, paused: false, left: 0, snap: { follow: DB_.follow, oefen: S.zaal.oefen, pgm: S.pgm, idx: DB_.idx } };
  DB_.follow = true; S.zaal.oefen = '1';
  if (zi >= 0 && S.pgm !== zi) { setPvw(zi); auto(); }
  logEv(`Oefenavond gestart (${live.oefa.tempo} s per punt)`); toast(`Oefenavond: het draaiboek loopt vanzelf door (${live.oefa.tempo} s per punt). ⏸ = pauze, ■ = stoppen`);
  dbGo(0, 'force'); live.oefa.until = Date.now() + oefDur(0);
  renderDb(); if (paneOn('keys')) renderKeysPane(); sendTally(true);
}
function oefStop(klaar) {
  const O = live.oefa; if (!O) return; live.oefa = null;
  DB_.follow = O.snap.follow; S.zaal.oefen = O.snap.oefen; dbSave(); save();
  logEv(klaar ? 'Oefenavond klaar' : 'Oefenavond gestopt'); toast(klaar ? 'Oefenavond klaar: het hele draaiboek is doorgelopen' : 'Oefenavond gestopt');
  renderDb(); if (paneOn('keys')) renderKeysPane(); sendTally(true);
}
function oefPause() { const O = live.oefa; if (!O) return; if (O.paused) { O.paused = false; O.until = Date.now() + O.left; } else { O.paused = true; O.left = Math.max(0, O.until - Date.now()); } renderDb(); sendTally(true); }
setInterval(() => {
  const O = live.oefa; if (!O) return;
  if (!O.paused && Date.now() >= O.until) { if (DB_.idx >= DRAAIBOEK.length - 1) { oefStop(true); return; } dbGo(DB_.idx + 1, 'oefa'); }
  const l = oefLeft(); if (l !== O.shown) { O.shown = l; renderDb(); if (l % 2 === 0) sendTally(true); }
}, 250);
const oefLeft = () => { const O = live.oefa; return O ? Math.ceil((O.paused ? O.left : Math.max(0, O.until - Date.now())) / 1000) : 0; };
/* meeluisteren met de microfoon van de Mac (spraakherkenning van de browser, Nederlands) */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
function dbListen(on) {
  DB_.listen = !!on; dbSave();
  if (!SR && on) { toast('Meeluisteren werkt niet in deze browser (gebruik Safari of Chrome)'); DB_.listen = false; renderDb(); return; }
  srEnsure(on ? 'Draaiboek luistert mee' : '');
}
/* één spraakherkenning voor draaiboek én autocue: loopt zolang één van beide hem nodig heeft */
const srWant = () => !!(DB_.listen || live.prVoice);
function srEnsure(msg) {
  if (!SR) { renderDb(); return; }
  if (!srWant()) { if (live.sr) { live.sr.onend = null; try { live.sr.stop(); } catch (e) { /* */ } live.sr = null; } renderDb(); sendTally(true); return; }
  if (live.sr) { if (msg) toast(msg); renderDb(); sendTally(true); return; }
  const r = new SR(); live.sr = r;
  r.lang = 'nl-NL'; r.continuous = true; r.interimResults = true; r.maxAlternatives = 3;
  r.onresult = (e) => {
    let txt = '';
    for (let k = e.resultIndex; k < e.results.length; k++) txt += ' ' + e.results[k][0].transcript;
    /* ook de andere gissingen van de spraakherkenning meenemen: Limburgs wordt vaak net anders verstaan */
    let alt = txt;
    for (let k = e.resultIndex; k < e.results.length; k++) for (let a = 1; a < e.results[k].length; a++) alt += ' | ' + e.results[k][a].transcript;
    txt = txt.toLowerCase().trim(); if (!txt) return;
    live.heard = txt.slice(-60); live.heardT = Date.now(); renderDbHeard();
    if (live.prVoice) prHear(txt, alt);
    if (!DB_.listen) return;
    /* alleen vooruit kijken (de volgende 3 onderdelen), zodat een woord van eerder hem niet terugzet */
    for (let j = DB_.idx + 1; j <= Math.min(DRAAIBOEK.length - 1, DB_.idx + 3); j++) {
      if (dbMatch(alt.toLowerCase(), dbWords(j))) { if (Date.now() - (live.dbHeardGo || 0) > 8000) { live.dbHeardGo = Date.now(); dbGo(j, 'gehoord'); } break; }
    }
  };
  r.onerror = (e) => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { toast('Microfoon niet toegestaan: sta hem toe om mee te luisteren'); live.sr = null; DB_.listen = false; live.prVoice = false; dbSave(); renderDb(); } };
  r.onend = () => { if (live.sr === r && srWant()) setTimeout(() => { try { r.start(); } catch (e) { /* */ } }, 300); };
  try { r.start(); if (msg) toast(msg); } catch (e) { /* */ }
  renderDb(); sendTally(true);
}
/* wat er na de animatie van dit punt vanzelf komt (ingesteld bij 'Daarna automatisch'), bv. 'Aftellen 14.11 → Intro-film na 4 s' */
function dbAuto(it) {
  if (!it || !it.z) return '';
  const r = zNextOf(it.z); if (!r || zIsHidden(r.next)) return '';
  if (zHandOf(it.z)) { const ch = [it.z, r.next]; let k = r.next, n = 0; while (zHandOf(k) && n++ < 3) { const q = zNextOf(k); if (!q || zIsHidden(q.next)) break; ch.push(q.next); k = q.next; } return ch.map(zName).join(' → ') + ' (jij tikt VERDER)'; }
  const sec = r.sec ?? zDefOf(it.z) ?? 6, from = it.z === 'elfelf' ? ' na 14.11' : it.z === 'prins' && pMan() ? ' na punt 11' : it.z === 'paparazzi' && S.zaal.ppman ? ' na ★ DE JEUGRAAD' : '';
  const ss = String(sec).replace('.', ',');
  return `${zName(it.z)} → ${zName(r.next)} ${from ? `${ss} s${from}` : `na ${ss} s`}${r.sec == null ? ' (als hij klaar is)' : ''}`;
}
function dbTally() { const it = DRAAIBOEK[DB_.idx], nx = DRAAIBOEK[DB_.idx + 1]; return { probe: live.probe ? `${live.probe.inf ? '∞ ' + cdFmt(Date.now() - live.probe.t0) : Math.round((Date.now() - live.probe.t0) / 1000) + ' s'} · ${live.probe.step}` : '', probeInf: !!live.probe?.inf, probeBad: live.probeRep && !live.probe ? live.probeRep.rep.filter((r) => !r[0]).map((r) => r[1]) : null, idx: DB_.idx, n: DRAAIBOEK.length, t: it.t, note: it.n, nz: nx ? [nx.z || '', nx.loc ?? -1, (window.ZaalAnim?.SCENES.find(([q]) => q === nx.z) || [, ''])[1]] : null, auto: dbAuto(it), autoH: !!(it && it.z && zHandOf(it.z)), spk: spiekNu(), rgl: regelNu(), next: nx ? nx.t : '', sk: showText(true), follow: DB_.follow, listen: !!(DB_.listen && live.sr), can: !!SR, heard: Date.now() - live.heardT < 8000 ? live.heard : '', list: DRAAIBOEK.map((x) => x.t), cols: DRAAIBOEK.map((x, i) => dbColOf(i)), zl: DRAAIBOEK.map((x) => [x.z || '', x.loc ?? -1]), cue: (() => { const c = cueNext(); return c ? `${c.i + 1} ${c.name}${c.later ? ` (${c.item})` : ''}` : ''; })(), cueOn: !!(CUE && CUE.on), oefa: live.oefa ? { left: oefLeft(), paused: live.oefa.paused } : null }; }
/* klein balkje bovenin de regie */
function renderDb() {
  const el = $('#dbBar'); if (!el) return;
  const it = DRAAIBOEK[DB_.idx], nx = DRAAIBOEK[DB_.idx + 1];
  if (live.probe) { el.innerHTML = `<span class="dbnow probe"><b>${live.probe.inf ? '∞ PROBEER ' + cdFmt(Date.now() - live.probe.t0) : 'PROBEER ' + Math.round((Date.now() - live.probe.t0) / 1000) + ' s'}</b> ${esc(live.probe.step)}</span><button data-db="probe" title="Stop de probeermodus">■</button>`; return; }
  const oe = live.oefa ? `<span class="dboef" title="Oefenavond loopt">🎭 ${live.oefa.paused ? 'pauze' : oefLeft() + ' s'}</span><button data-db="oefp" title="${live.oefa.paused ? 'Verder' : 'Pauze'}">${live.oefa.paused ? '▶' : '⏸'}</button><button data-db="oefa" title="Stop de oefenavond">■</button>` : '';
  el.innerHTML = oe + `<button data-db="prev" title="Vorige onderdeel">‹</button><span class="dbnow${dbColOf(DB_.idx) ? ' hasc' : ''}" style="${dbColOf(DB_.idx) ? `--dbc:${dbColOf(DB_.idx)}` : ''}" title="${esc(it.n)}${dbAuto(it) ? ' · ⏭ ' + esc(dbAuto(it)) : ''}${nx ? ' · Hierna: ' + esc(nx.t) : ''}"><b>${DB_.idx + 1}/${DRAAIBOEK.length}</b> ${esc(it.t)}${dbAuto(it) ? `<em class="dbauto"> ⏭ ${esc(dbAuto(it).split(' → ')[1])}</em>` : ''}${nx ? `<i> → ${esc(nx.t)}</i>` : ''}</span><button data-db="next" title="Volgende onderdeel">›</button>${(() => { const c = cueNext(); return c ? `<span class="dbcue" title="Staat vanzelf klaar in preview${c.later ? ` (voor ${esc(c.item)})` : ''}">PVW ▸ ${esc(`${c.i + 1} ${c.name}`)}</span>` : ''; })()}<button data-db="mic" class="dbmic ${DB_.listen && live.sr ? 'on' : ''}" title="Meeluisteren: springt vanzelf door als hij een woord uit het draaiboek hoort">🎤</button><span class="dbheard" id="dbHeard"></span>`;
  renderDbHeard();
}
function renderDbHeard() { const h = $('#dbHeard'); if (h) h.textContent = DB_.listen && live.sr && Date.now() - live.heardT < 6000 ? `“${live.heard.slice(-28)}”` : ''; }
setInterval(() => { if (live.probe) renderDb(); else renderDbHeard(); }, 1000);
$('#dbBar')?.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.db === 'prev') dbGo(DB_.idx - 1); else if (b.dataset.db === 'next') dbGo(DB_.idx + 1); else if (b.dataset.db === 'mic') dbListen(!(DB_.listen && live.sr)); else if (b.dataset.db === 'probe') probeer(); else if (b.dataset.db === 'oefa') oefAvond(); else if (b.dataset.db === 'oefp') oefPause();
});
/* draaiboek op papier: nette pagina om te printen of als PDF te bewaren */
function dbPrint() {
  const ZLOC = ['Valkenburg', 'Venlo', 'Sittard', 'Maastricht', 'Baek'], SC = new Map(window.ZaalAnim?.SCENES || []);
  const fs = (v) => `${String(Math.round(v * 10) / 10).replace('.', ',')} s`;
  const durT = (k) => { const d = zDurOf(k); return d === -1 ? `tot ${String(S.zaal.tgt || '14:11').replace(':', '.')}` : d === -2 ? 'zelf tikken' : d > 0 ? fs(d) : ''; };
  let tot = 0;
  const rows = DRAAIBOEK.map((x, i) => {
    const k = x.z, d = k ? zDurOf(k) : 0; if (d > 0) tot += d;
    const r = k ? zNextOf(k) : null, an = r && SC.get(r.next) ? ` → dan ${esc(SC.get(r.next))}` : '';
    const cues = (CUE.list[i] || []).map((q) => esc(S.inputs[q] ? `${q + 1} ${S.inputs[q].name}` : `In ${q + 1}`)).join(' › ');
    return `<tr><td class="nr"${dbColOf(i) ? ` style="border-left:8px solid ${dbColOf(i)}"` : ''}>${i + 1}</td><td class="ok"></td><td><b>${esc(x.t)}</b><div class="n">${esc(x.n || '')}</div>${cues ? `<div class="cue">Beeld: ${cues}</div>` : ''}${x.atem ? `<div class="cue">📺 ATEM ${x.atem} · ${esc(ATEM.names[x.atem - 1])}</div>` : ''}${x.cam && S.inputs[x.cam.i] ? `<div class="cue">🎥 ${esc(camWhen(x.cam, !!x.z))}: ${esc(camDesc(x.cam))}</div>` : ''}</td>
      <td class="z">${k ? `<img src="thumbs/${k}.jpg" alt=""><div><b>${esc(SC.get(k) || k)}</b>${x.loc >= 0 && ZLOC[x.loc] ? `<span>${ZLOC[x.loc]}</span>` : ''}<span class="d">${durT(k) ? '⏱ ' + durT(k) : ''}${an}</span></div>` : '<i>—</i>'}</td></tr>`;
  }).join('');
  const used = new Set(DRAAIBOEK.map((x) => x.z).filter(Boolean));
  const extra = (window.ZaalAnim?.SCENES || []).filter(([k]) => !used.has(k)).map(([k, n]) => { const r = zNextOf(k), an = r && SC.get(r.next) ? ` → dan ${esc(SC.get(r.next))}` : ''; return `<div class="ex"><img src="thumbs/${k}.jpg" alt=""><div><b>${esc(n)}</b>${zIsHidden(k) ? '<span>(verborgen op de iPad)</span>' : ''}<span class="d">${durT(k) ? '⏱ ' + durT(k) : ''}${an}</span></div></div>`; }).join('');
  const now = new Date(), dt = now.toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + ' ' + now.toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
  const html = `<!DOCTYPE html><html lang="nl"><head><meta charset="utf-8"><title>Draaiboek Jeugzitting Baek</title><base href="${location.href.replace(/[^/]*$/, '')}">
<style>@page{size:A4;margin:12mm}*{box-sizing:border-box}body{font:11px/1.35 -apple-system,"Helvetica Neue",Arial,sans-serif;color:#1a1610;margin:0}
header{display:flex;align-items:flex-end;gap:12px;border-bottom:3px solid #b3261e;padding-bottom:6px;margin-bottom:8px}header h1{font-size:22px;margin:0;color:#b3261e;letter-spacing:.02em}header p{margin:0 0 2px auto;color:#555;text-align:right}
table{width:100%;border-collapse:collapse}th{text-align:left;font-size:9px;text-transform:uppercase;letter-spacing:.08em;color:#777;border-bottom:1px solid #999;padding:3px 4px}
td{vertical-align:top;border-bottom:1px solid #ddd;padding:5px 4px}tr{break-inside:avoid}td.nr{font-weight:700;font-size:14px;width:26px;color:#b3261e}td.ok{width:18px}td.ok::before{content:"";display:block;width:12px;height:12px;border:1.5px solid #555;border-radius:2px;margin-top:2px}
td .n{color:#333;margin-top:2px}td .cue{margin-top:3px;font-weight:600;color:#1b5e20}td.z{width:250px;display:flex;gap:7px}td.z img{width:96px;height:54px;object-fit:cover;border-radius:3px;border:1px solid #ccc;flex:none}
td.z span{display:block;color:#555}td.z span.d{color:#8a5a00;font-weight:600}footer{margin-top:8px;color:#777;font-size:9px}h2{font-size:14px;color:#b3261e;margin:12px 0 6px;break-after:avoid}h2 small{font-size:10px;color:#777;font-weight:400;margin-left:6px}.exs{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.ex{display:flex;gap:6px;break-inside:avoid;border:1px solid #ddd;border-radius:4px;padding:4px}.ex img{width:80px;height:45px;object-fit:cover;border-radius:3px;flex:none}.ex span{display:block;color:#555}.ex span.d{color:#8a5a00;font-weight:600}
.bar{position:sticky;top:0;background:#1a1610;color:#fff;padding:8px;text-align:center}.bar button{font-size:14px;padding:6px 14px;margin:0 4px}@media print{.bar{display:none}}</style></head><body>
<div class="bar"><button onclick="print()">🖨 Afdrukken / bewaar als PDF</button><button onclick="close()">Sluiten</button></div>
<header><h1>Draaiboek Jeugzitting Baek</h1><p>${DRAAIBOEK.length} onderdelen · animaties samen ± ${Math.round(tot / 60)} min<br>Gemaakt ${esc(dt)}</p></header>
<table><thead><tr><th>#</th><th>✓</th><th>Onderdeel</th><th>Zaal-tv</th></tr></thead><tbody>${rows}</tbody></table>
${extra ? `<h2>Andere animaties <small>niet in het draaiboek, wel los te starten</small></h2><div class="exs">${extra}</div>` : ''}
<footer>Regiebank · ⏱ = hoe lang de animatie duurt (zoals nu ingesteld) · Beeld = de camera's die je bij dit punt klaarzet</footer>
<script>window.addEventListener('load',()=>setTimeout(()=>print(),400))<\/script></body></html>`;
  const w = window.open('', '_blank'); if (!w) { toast('Pop-up geblokkeerd: sta pop-ups toe voor de regiebank'); return; }
  w.document.open(); w.document.write(html); w.document.close(); logEv('Draaiboek afgedrukt');
}
/* ---------- camera daarna: per draaiboekpunt of per animatie kies je een camera + een virtuele-camerapositie ----------
   punt: DRAAIBOEK[i].cam = { i: ingang, k: shot (-1 = hele beeld), w: 'start' (meteen) | 'end' (na de animatie), h: 'mix' | 'cut' | 'pvw' }
   animatie: ZCAM[scene] = { i, k, h } (altijd zodra die animatie klaar is) */
let ZCAM = {}; try { ZCAM = JSON.parse(localStorage.getItem('regiebank-zcam') || '{}') || {}; } catch (e) { /* */ }
const zcamSave = () => { try { localStorage.setItem('regiebank-zcam', JSON.stringify(ZCAM)); } catch (e) { /* */ } };
const CAM_H = { mix: '📺 Mixen', cut: '✂ Direct', pvw: '👁 Op preview' };
const camSrcs = () => S.inputs.map((x, i) => [x, i]).filter(([x]) => x && x.type !== 'none' && x.type !== 'zaal');
const camShotName = (c) => (c.k == null || c.k < 0 ? 'hele beeld' : vcName(c.i, c.k));
const fsec = (v) => `${String(Math.round(v * 10) / 10).replace('.', ',')} s`;
/* wanneer: 'start' = meteen, 'sec' = na c.s seconden (vanaf het begin van de animatie; de animatie loopt op de zaal-tv gewoon door), 'end' = als de animatie klaar is. c.b = na zoveel seconden terug (0 = blijft staan) */
function camWhen(c, hasZ = true) { const w = c.w === 'sec' ? `na ${fsec(c.s || 10)}` : c.w === 'end' && hasZ ? 'na anim.' : 'meteen'; return c.b > 0 && c.h !== 'pvw' ? `${w} · ${fsec(c.b)} terug` : w; }
function camDesc(c, short) {
  if (!c || !S.inputs[c.i]) return '';
  const nm = `${c.i + 1} ${S.inputs[c.i].name || ''}`.trim();
  return short ? `${nm} · ${camShotName(c)}` : `${nm} · ${camShotName(c)} · ${(CAM_H[c.h] || CAM_H.mix).slice(2).trim().toLowerCase()}`;
}
/* is animatie k nu klaar? (zelfde klok als 'daarna automatisch') */
function zDoneNow(k, now = Date.now()) {
  const z = S.zaal; if (!z.t0 || z.scene !== k || !window.ZaalAnim) return false;
  let sec = zSecRaw(k) ?? zDefOf(k) ?? 6, el;
  if (k === 'elfelf') { if (+z.rekp) return false; el = (now - window.ZaalAnim.tgtAt(z, now).T) / 1000; if (zSecRaw(k) == null) sec = 4; }
  else if (k === 'prins' && pMan()) { const tp = Array.isArray(z.ptap) ? z.ptap : []; if (tp.length < 11) return false; el = (now - tp[10]) / 1000; if (zSecRaw(k) == null) sec = 4; }
  else if (k === 'vrijthof' && z.vrman) { if (!+z.vrT) return false; el = (now - z.vrT) / 1000; if (zSecRaw(k) == null) sec = 3; }
  else if (k === 'merci') { if (!+z.mcT) return false; el = Math.min(zEl(now) - sec, (now - z.mcT) / 1000 - 3); sec = 0; }
  else if (k === 'paparazzi' && z.ppman) { const f = papaFinAt(); if (!f) return false; el = (now - f) / 1000; if (zSecRaw(k) == null) sec = 3.6; }
  else el = (now - z.t0 - (window.ZaalAnim.bumpOf?.(z) ? window.ZaalAnim.BUMP_DELAY : 0)) / 1000;
  return el >= sec;
}
const zEl = (now = Date.now()) => { const z = S.zaal; return z.t0 ? (now - z.t0 - (window.ZaalAnim?.bumpOf?.(z) ? window.ZaalAnim.BUMP_DELAY : 0)) / 1000 : 0; };
/* komt er na animatie k nog vanzelf (of na VERDER) een andere animatie? dan is het punt nog niet klaar */
function zMore(k) { const r = zNextOf(k); return !!(r && window.ZaalAnim?.SCENES.some(([q]) => q === r.next) && !zIsHidden(r.next)); }
function camFire(c, why, n = 0) {
  if (!c || live.probe) return;
  const inp = S.inputs[c.i]; if (!inp || inp.type === 'none') { toast(`Camera daarna: ingang ${c.i + 1} bestaat niet meer`); return; }
  if (live.pauze) return;
  /* midden in een overgang: even wachten */
  if ((S.prog > 0 || S.auto || S.stingRun) && S.pgm !== c.i && n < 20) { setTimeout(() => camFire(c, why, n + 1), 150); return; }
  const onAir = S.pgm === c.i, from = S.pgm;
  clearTimeout(live.camBackT);
  /* tussendoor: na c.b seconden terug naar wat er ervoor stond (meestal de zaal-tv met de animatie die gewoon doorliep) */
  if (c.b > 0 && c.h !== 'pvw' && !onAir && from != null) live.camBackT = setTimeout(() => camBack(c, from), c.b * 1000);
  if (c.k != null && (c.k < 0 || inp.ptz?.[c.k])) { if (why !== 'probeer') live.vcHold[c.i] = true; ptzGo(`${c.i}:${c.k}`, onAir ? undefined : 'cut'); }
  if (!onAir) { setPvw(c.i); if (c.h === 'cut') cut(); else if (c.h !== 'pvw') auto(); }
  logEv(`Camera daarna (${why}): ${camDesc(c)}`); toast(`🎥 ${camDesc(c, true)}${c.h === 'pvw' ? ' staat klaar op preview' : ''}`);
  sendTally(true);
}
function camBack(c, from, n = 0) {
  if (S.pgm !== c.i || live.probe || live.pauze) return; // er is intussen zelf gewisseld: niets doen
  if ((S.prog > 0 || S.auto || S.stingRun) && n < 20) { live.camBackT = setTimeout(() => camBack(c, from, n + 1), 150); return; }
  setPvw(from); if (c.h === 'cut') cut(); else auto();
  logEv(`Camera tussendoor klaar: terug naar ${srcName(from)}`); sendTally(true);
}
/* wacht-taak voor 'na de animatie' / 'na x seconden' van een draaiboekpunt */
live.camJob = null;
function camArm(i) {
  live.camJob = null;
  const it = DRAAIBOEK[i], c = it?.cam; if (!c || live.probe) return;
  if (c.w === 'sec' && !it.z) { live.camJob = { c, idx: i, at: Date.now() + (c.s || 10) * 1000 }; return; }
  if (c.w !== 'end' && c.w !== 'sec' || !it.z) { setTimeout(() => camFire(c, `punt ${i + 1}`), 60); return; }
  live.camJob = { c, idx: i, start: it.z, seen: false };
}
setInterval(() => {
  const now = Date.now(), z = S.zaal, J = live.camJob;
  if (J) {
    if (DB_.idx !== J.idx) live.camJob = null;
    else if (J.at) { if (now >= J.at) { live.camJob = null; camFire(J.c, `punt ${J.idx + 1} na ${fsec(J.c.s || 10)}`); } }
    else if (!J.seen) { if (z.scene === J.start && z.t0) { J.seen = true; J.t0 = z.t0; } }
    /* na x seconden: telt vanaf het begin van de animatie; de animatie loopt op de zaal-tv gewoon door */
    else if (J.c.w === 'sec') { if (z.t0 !== J.t0 || zEl(now) >= (J.c.s || 10)) { live.camJob = null; live.zcamDone = z.t0; camFire(J.c, `punt ${J.idx + 1} na ${fsec(J.c.s || 10)}`); } }
    else if (!J.seen) { if (z.scene === J.start && z.t0) J.seen = true; }
    else if (z.scene && zDoneNow(z.scene, now) && !zMore(z.scene)) { live.camJob = null; live.zcamDone = z.t0; camFire(J.c, `na de animatie van punt ${J.idx + 1}`); }
  }
  /* per animatie: zodra hij klaar is */
  const zc = ZCAM[z.scene];
  if (zc && z.t0 && live.zcamDone !== z.t0 && !(live.camJob?.seen) && (zc.w === 'sec' ? zEl(now) >= (zc.s || 10) : zDoneNow(z.scene, now))) { live.zcamDone = z.t0; camFire(zc, zc.w === 'sec' ? `${zName(z.scene)} na ${fsec(zc.s || 10)}` : `na ${zName(z.scene)}`); }
}, 200);
/* ---- kiezer ---- */
const CPK = { src: '', key: '', c: null, raf: 0 };
function camPkEl() {
  let el = $('#camPk'); if (el) return el;
  el = document.createElement('div'); el.id = 'camPk'; el.className = 'campk'; el.hidden = true; document.body.appendChild(el);
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) { if (e.target === el) camPkClose(); return; }
    const c = CPK.c;
    const rn = e.target.closest('[data-cpren]');
    if (rn) { const [i, k] = rn.dataset.cpren.split(':').map(Number), v = prompt(`Nieuwe naam voor dit shot (bv. Bun 1):`, vcName(i, k)); if (v != null) { vcRename(i, k, v); camPkRender(); if (paneOn('keys')) renderKeysPane(); } return; }
    if (b.dataset.cpt) { const [i, k] = b.dataset.cpt.split(':').map(Number); CPK.c = { ...c, i, k }; camPkRender(); return; }
    if (b.dataset.cpw) { CPK.c = { ...c, w: b.dataset.cpw }; camPkRender(); return; }
    if (b.dataset.cph) { CPK.c = { ...c, h: b.dataset.cph }; camPkRender(); return; }
    if (b.dataset.cpb) { const v = +(el.querySelector('[data-cpbs]')?.value) || 5; CPK.c = { ...c, b: b.dataset.cpb === '1' ? v : 0 }; camPkRender(); return; }
    if (b.dataset.cpa === 'try') { if (c.i >= 0) camFire(c, 'probeer'); return; }
    if (b.dataset.cpa === 'none') { camPkStore(null); camPkClose(); return; }
    if (b.dataset.cpa === 'ok') { if (c.i < 0) { toast('Tik eerst op een camerapositie'); return; } camPkStore(c); camPkClose(); return; }
    if (b.dataset.cpa === 'close') camPkClose();
  });
  el.addEventListener('input', (e) => {
    const c = CPK.c, v = clamp(+e.target.value || 0, 0.5, 600);
    if (e.target.matches('[data-cps]')) CPK.c = { ...c, s: v, w: 'sec' };
    else if (e.target.matches('[data-cpbs]')) CPK.c = { ...c, b: v };
    else return;
    el.querySelectorAll('[data-cpw]').forEach((q) => q.classList.toggle('on', q.dataset.cpw === CPK.c.w));
    el.querySelectorAll('[data-cpb]').forEach((q) => q.classList.toggle('on', (q.dataset.cpb === '1') === (CPK.c.b > 0)));
    const sel = el.querySelector('.cpsel'); if (sel && CPK.c.i >= 0) sel.innerHTML = `Gekozen: <b>${esc(camDesc(CPK.c))}</b> · ${esc(camWhen(CPK.c, CPK.src !== 'db' || !!DRAAIBOEK[CPK.key]?.z))}`;
  });
  return el;
}
function camPkOpen(src, key) {
  const cur = src === 'db' ? DRAAIBOEK[key]?.cam : ZCAM[key];
  CPK.src = src; CPK.key = key; CPK.c = { i: -1, k: -1, w: 'end', h: 'mix', s: 10, b: 0, ...(cur || {}) };
  if (src === 'db' && !DRAAIBOEK[key]?.z) CPK.c.w = 'start';
  camPkEl().hidden = false; camPkRender();
  cancelAnimationFrame(CPK.raf); const loop = () => { if (camPkEl().hidden) return; camPkThumbs(); CPK.raf = setTimeout(() => requestAnimationFrame(loop), 500); }; loop();
}
function camPkClose() { const el = $('#camPk'); if (el) el.hidden = true; clearTimeout(CPK.raf); }
function camPkStore(c) {
  const v = c ? { i: c.i, k: c.k, h: c.h, w: c.w, s: clamp(+c.s || 10, 0.5, 600), b: c.h === 'pvw' ? 0 : clamp(+c.b || 0, 0, 600) } : null;
  if (CPK.src === 'db') {
    const it = DRAAIBOEK[CPK.key]; if (!it) return;
    if (v) it.cam = v; else delete it.cam;
    logEv(`Draaiboek ${CPK.key + 1} ${it.t}: ${v ? 'camera ' + camDesc(v) : 'geen camera meer'}`);
    dbEdSave(!$('#dbEd').hidden);
    if (CPK.key === DB_.idx && v) camArm(DB_.idx);
  } else {
    if (v) ZCAM[CPK.key] = v; else delete ZCAM[CPK.key];
    zcamSave(); logEv(`Animatie ${zName(CPK.key)}: ${v ? 'daarna camera ' + camDesc(v) : 'geen camera meer'}`);
  }
  if (paneOn('keys')) renderKeysPane(); renderDb(); sendTally(true);
}
function camPkRender() {
  const c = CPK.c, isDb = CPK.src === 'db', it = isDb ? DRAAIBOEK[CPK.key] : null;
  const ttl = isDb ? `Punt ${CPK.key + 1}: ${it?.t || ''}` : `Animatie: ${zName(CPK.key)}`;
  const srcs = camSrcs();
  const tiles = srcs.map(([x, i]) => {
    const sh = [{ k: -1, n: 'Hele beeld' }, ...vcShots(i)];
    return `<div class="cpsrc"><div class="cpnm"><b>${i + 1}</b> ${esc(x.name || '')}${vcShots(i).length ? '' : ' <small>(nog geen virtuele-camera-shots: alleen het hele beeld)</small>'}</div>
      <div class="cptiles">${sh.map((s) => `<button class="cpt ${c.i === i && c.k === s.k ? 'on' : ''}" data-cpt="${i}:${s.k}" style="--vc:${s.k < 0 ? '#9e9e9e' : VC_COL[s.k] || '#9e9e9e'}"><canvas width="192" height="108" data-cpc="${i}:${s.k}"></canvas><span>${esc(String(s.n))}</span>${s.k >= 0 ? `<i class="cpren" data-cpren="${i}:${s.k}" title="Naam veranderen">✎</i>` : ''}</button>`).join('')}</div></div>`;
  }).join('') || '<p class="note">Er zijn nog geen camera\'s ingesteld (Ingangen).</p>';
  camPkEl().innerHTML = `<div class="cpbox" role="dialog" aria-label="Camera daarna kiezen">
    <div class="cphead"><b>🎥 ${isDb ? 'Camera bij dit punt' : 'Camera na deze animatie'}</b><span>${esc(ttl)}</span><button data-cpa="close" title="Sluiten">✕</button></div>
    <div class="row"><label>Wanneer</label>${isDb ? `<button class="sbtn ${c.w === 'start' || (c.w === 'end' && !it?.z) ? 'on' : ''}" data-cpw="start">⚡ Meteen bij dit punt</button>` : ''}<button class="sbtn ${c.w === 'sec' ? 'on' : ''}" data-cpw="sec">⏱ Na</button><input class="cpnum" type="number" min="0.5" max="600" step="0.5" data-cps value="${c.s || 10}" aria-label="seconden"><small>s ${isDb && !it?.z ? 'na dit punt' : 'vanaf het begin van de animatie'}</small><button class="sbtn ${c.w === 'end' && (!isDb || it?.z) ? 'on' : ''}" data-cpw="end" ${!isDb || it?.z ? '' : 'disabled title="Dit punt heeft geen animatie"'}>⏭ ${isDb ? `Na de animatie${it?.z ? ` (${esc(zName(it.z))}${zMore(it.z) ? ' en wat erna vanzelf komt' : ''})` : ''}` : `Als hij klaar is (${fsec(zDurOf(CPK.key) > 0 ? zDurOf(CPK.key) : 4)})`}</button></div>
    <div class="row"><label>Daarna</label><button class="sbtn ${!(c.b > 0) || c.h === 'pvw' ? 'on' : ''}" data-cpb="0">📌 Camera blijft staan</button><button class="sbtn ${c.b > 0 && c.h !== 'pvw' ? 'on' : ''}" data-cpb="1" ${c.h === 'pvw' ? 'disabled' : ''}>↩ Terug naar de animatie na</button><input class="cpnum" type="number" min="0.5" max="600" step="0.5" data-cpbs value="${c.b > 0 ? c.b : 5}" aria-label="seconden terug" ${c.h === 'pvw' ? 'disabled' : ''}><small>s</small></div>
    <p class="note"><b>Tussendoor:</b> de animatie loopt op de zaal-tv altijd gewoon door. Met <b>⏱ Na 10 s</b> zie je eerst 10 seconden de animatie, dan de camera. Met <b>↩ Terug</b> gaat het beeld daarna weer naar de animatie (die nog loopt). Wissel je zelf intussen, dan gaat hij niet terug.${isDb ? '' : ' Dit geldt altijd voor deze animatie, ook buiten het draaiboek.'}</p>
    <div class="row"><label>Hoe</label>${Object.entries(CAM_H).map(([h, l]) => `<button class="sbtn ${c.h === h ? 'on' : ''}" data-cph="${h}">${l}</button>`).join('')}</div>
    <p class="note">Tik op de positie die je wilt: <b>Mixen</b> = met de overgang naar het programma, <b>Direct</b> = harde wissel, <b>Op preview</b> = alleen klaarzetten, jij drukt zelf op AUTO/CUT. De uitsnede staat al goed voordat hij live gaat.</p>
    <div class="cplist">${tiles}</div>
    <div class="row cpfoot"><span class="cpsel">${c.i >= 0 ? `Gekozen: <b>${esc(camDesc(c))}</b> · ${esc(camWhen(c, !isDb || !!it?.z))}` : 'Nog niets gekozen'}</span><button class="sbtn" data-cpa="try" ${c.i >= 0 ? '' : 'disabled'}>▶ Nu proberen</button><button class="sbtn" data-cpa="none">Geen camera</button><button class="sbtn on" data-cpa="ok">✓ Bewaren</button></div></div>`;
  camPkThumbs();
}
function camPkThumbs() {
  const el = $('#camPk'); if (!el || el.hidden) return;
  el.querySelectorAll('canvas[data-cpc]').forEach((cv) => {
    const [i, k] = cv.dataset.cpc.split(':').map(Number), x = cv.getContext('2d'), p = k < 0 ? Z0() : S.inputs[i]?.ptz?.[k];
    const keep = live.zoom[i]; live.zoom[i] = p ? { z: Math.max(1, +p.z || 1), x: +p.x, y: +p.y } : Z0();
    try { drawSrc(x, i, cv.width, cv.height, performance.now(), true); } catch (e) { /* */ }
    if (keep) live.zoom[i] = keep; else delete live.zoom[i];
  });
}
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('#camPk') && !$('#camPk').hidden) { e.preventDefault(); e.stopImmediatePropagation(); camPkClose(); } }, true);
window.__rbCamDbg = () => ({ pgm: S.pgm, pvw: S.pvw, zoom: live.zoom[0] || null, zt: !!live.zt[0], job: live.camJob ? { idx: live.camJob.idx, seen: live.camJob.seen } : null, scene: S.zaal.scene, idx: DB_.idx, follow: DB_.follow });
function dbCamHtml(i) { const c = DRAAIBOEK[i]?.cam; return `<button class="dbcam ${c ? 'on' : ''}" data-dbcam="${i}" title="Welke camera komt er bij dit punt (of na de animatie)">🎥 ${c ? `${esc(camDesc(c, true))} · ${esc(camWhen(c, !!DRAAIBOEK[i].z))}` : 'camera'}</button>`; }
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-dbcam],[data-zcam]'); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  if (b.dataset.dbcam != null) camPkOpen('db', +b.dataset.dbcam); else camPkOpen('z', b.dataset.zcam);
}, true);
/* ---------- draaiboek aanpassen ---------- */
const ZLOCS = ['Valkenburg', 'Venlo', 'Sittard', 'Maastricht', 'Baek'], ZLOC_Z = ['kaart', 'act', 'live'];
/* alles wat per punt bewaard is (eigen woorden, autocue, camera's, showklok) schuift mee: fn(oud) = nieuw of -1 */
function dbPerIdx(fn) {
  const mv = (o) => { const n = {}; for (const k in o || {}) { const j = fn(+k); if (j >= 0) n[j] = o[k]; } return n; };
  DB_OWN = mv(DB_OWN); try { localStorage.setItem('regiebank-dbwords', JSON.stringify(DB_OWN)); } catch (e) { /* */ }
  try { PR.texts = mv(PR.texts); localStorage.setItem('regiebank-prompt', JSON.stringify(PR)); } catch (e) { /* */ }
  try { CUE.list = mv(CUE.list); cueSave(); } catch (e) { /* */ }
  SHOW.marks = mv(SHOW.marks); showSave();
  const j = fn(DB_.idx); DB_.idx = clamp(j >= 0 ? j : DB_.idx, 0, DRAAIBOEK.length - 1); dbSave();
}
function dbEdSave(re = true) {
  try { localStorage.setItem('regiebank-dbeigen', JSON.stringify(DRAAIBOEK)); } catch (e) { /* */ }
  DB_.idx = clamp(DB_.idx, 0, DRAAIBOEK.length - 1);
  renderDb(); if (paneOn('keys')) renderKeysPane(); sendTally(true); if (re) renderDbEd();
}
function renderDbEd() {
  const SC = window.ZaalAnim?.SCENES || [];
  $('#dbEdN').textContent = `${DRAAIBOEK.length} punten${localStorage.getItem('regiebank-dbeigen') ? ' · eigen versie' : ' · standaard'}`;
  $('#dbEdList').innerHTML = DRAAIBOEK.map((x, i) => `<div class="dbed-row ${i === DB_.idx ? 'on' : ''}" data-dbr="${i}"><b>${i + 1}</b>
    <input data-dbf="t" value="${esc(x.t)}" maxlength="80" aria-label="Titel" placeholder="Titel">
    <div class="dbcol"><textarea data-dbf="n" maxlength="300" rows="1" aria-label="Uitleg" placeholder="Uitleg voor de crew">${esc(x.n || '')}</textarea>
    ${i ? `<input data-dbf="sp" value="${esc(spiekVan(x))}" maxlength="120" aria-label="Spiekregel" title="Spiekregel: wanneer druk je voor dit punt? (staat onder de grote knop, niet op de tv)" placeholder="👂 Wanneer druk je voor dit punt?">` : ''}
    <input data-dbf="tx" value="${esc(x.tx || '')}" maxlength="90" aria-label="${x.z === 'loterij' ? 'Lotnummer' : 'Tekst in beeld'}" placeholder="${x.z === 'loterij' ? 'Lotnummer (leeg = zaal-tv)' : 'Tekst in beeld'}" ${x.z === 'tekst' || x.z === 'loterij' ? '' : 'hidden'}></div>
    <select data-dbf="z" aria-label="Animatie"><option value="">— geen animatie —</option>${SC.map(([k, n]) => `<option value="${k}" ${x.z === k ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>
    <div class="dbcol"><select data-dbf="loc" aria-label="Plaats" ${ZLOC_Z.includes(x.z) ? '' : 'disabled'}><option value="-1">${ZLOC_Z.includes(x.z) ? '— plaats —' : '(geen plaats)'}</option>${ZLOCS.map((n, k) => `<option value="${k}" ${x.loc === k ? 'selected' : ''}>${n}</option>`).join('')}</select><select data-dbf="atem" aria-label="ATEM-ingang"><option value="0">ATEM: niet wisselen</option>${[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `<option value="${n}" ${x.atem === n ? 'selected' : ''}>ATEM ${n} · ${esc(ATEM.names[n - 1])}</option>`).join('')}</select></div>
    ${dbCamHtml(i)}<span class="btns"><button data-dbe="up" title="Omhoog" ${i ? '' : 'disabled'}>↑</button><button data-dbe="down" title="Omlaag" ${i < DRAAIBOEK.length - 1 ? '' : 'disabled'}>↓</button><button data-dbe="ins" title="Nieuw punt hieronder">＋</button><button class="x" data-dbe="del" title="Weghalen">✕</button></span></div>`).join('');
}
/* ===== tekst-editor: elke tekst op de zaal-tv zelf aanpassen ===== */
const TXED = { k: '', q: '', cache: {}, raf: 0, t0: 0 };
function txList(k) {
  if (!TXED.cache[k]) { const set = new Set(), locs = ['kaart', 'live', 'act'].includes(k) ? [0, 1, 2, 3, 4] : [S.zaal.loc | 0];
    for (const l of locs) for (const t of (window.ZaalAnim?.texts?.(k, { ...S.zaal, loc: l, act: (S.zaal.acts || {})[l] || '', txo: {} }) || [])) set.add(t);
    TXED.cache[k] = [...set]; }
  return TXED.cache[k];
}
const txDef = (t) => window.ZaalAnim?.TXL?.[t]?.[1] ?? t, txNaam = (t) => { const d = window.ZaalAnim?.TXL?.[t]; return d ? `${d[0]} · ${d[1]}` : t; };
function txScenes() { return (window.ZaalAnim?.SCENES || []).filter(([k]) => !zIsHidden(k) && k !== 'intro' && k !== 'ident'); }
function txCnt(k) { const O = S.zaal.txo || {}, L = TXED.cache[k]; return L ? L.filter((t) => O[t] != null).length : 0; }
function txHit(k, q) { const O = S.zaal.txo || {}, L = TXED.cache[k]; return !q || (L ? L.some((t) => txNaam(t).toLowerCase().includes(q) || String(O[t] ?? '').toLowerCase().includes(q)) : true); }
function renderTxS() {
  const O = S.zaal.txo || {}, q = TXED.q.trim().toLowerCase(), n = Object.keys(O).length;
  $('#txEdN').textContent = `${n} tekst${n === 1 ? '' : 'en'} aangepast`;
  const el = $('#txEdS'), hh = txScenes().map(([k, nm]) => `<button class="txs ${k === TXED.k ? 'on' : ''} ${txHit(k, q) ? '' : 'dim'}" data-txk="${k}"><img src="thumbs/${k}.jpg" alt=""><span>${esc(nm)}</span>${txCnt(k) ? `<em>${txCnt(k)}</em>` : ''}</button>`).join(''); if (el.__h !== hh) { el.innerHTML = hh; el.__h = hh; }
}
function renderTxEd() {
  const O = S.zaal.txo || {}, q = TXED.q.trim().toLowerCase(), sc = txScenes();
  if (!sc.some(([k]) => k === TXED.k)) TXED.k = sc[0]?.[0] || '';
  const L = txList(TXED.k), rows = L.filter((t) => !q || txNaam(t).toLowerCase().includes(q) || String(O[t] ?? '').toLowerCase().includes(q));
  renderTxS(); $('#txEdT').textContent = zName(TXED.k);
  $('#txEdL').innerHTML = rows.length ? rows.map((t) => `<label class="txr ${O[t] != null ? 'chg' : ''}"><small>${esc(txNaam(t))}</small><input data-txo="${esc(t)}" value="${esc(O[t] ?? txDef(t))}" spellcheck="false"><button class="sbtn" data-txr="${esc(t)}" title="Terug naar de oorspronkelijke tekst" ${O[t] == null ? "disabled" : ""}>TERUG</button></label>`).join('')
    : `<p class="note">${L.length ? 'Geen tekst gevonden met deze zoekterm.' : 'Deze animatie heeft geen eigen tekst (of de tekst zit in het logo-plaatje).'}</p>`;
}
/* de teksten van de andere animaties rustig op de achtergrond verzamelen (voor de tellers en het zoeken) */
function txFill() { if ($('#txEd').hidden) return; const k = txScenes().map(([q]) => q).find((q) => !TXED.cache[q]); if (!k) return; txList(k); renderTxS(); setTimeout(txFill, 40); }
function txPrev() {
  const c = $('#txEdC'); if (!c || $('#txEd').hidden) { TXED.raf = 0; return; }
  const now = Date.now(), d = Math.max(4, (zDurOf(TXED.k) > 0 ? zDurOf(TXED.k) : TXED.k === 'vrijthof' ? 41 : 8) + 3) * 1000; if (!TXED.t0 || now - TXED.t0 > d) TXED.t0 = now;
  try { window.ZaalAnim?.preview?.(c.getContext('2d'), c.width, c.height, now, { ...S.zaal, scene: TXED.k, prev: '', t0: TXED.t0, tx: null, vrman: '', pman: '', vbH: TXED.t0 + 9000 }); } catch (e) { /* */ }
  TXED.raf = requestAnimationFrame(txPrev);
}
function openTxEd(on, k) {
  $('#txEd').hidden = !on; if (!on) return;
  TXED.cache = {}; if (k) TXED.k = k; TXED.t0 = 0; renderTxEd(); setTimeout(txFill, 200); if (!TXED.raf) TXED.raf = requestAnimationFrame(txPrev);
}
function txSet(t, v) {
  const O = { ...(S.zaal.txo || {}) }; v = String(v ?? '').slice(0, 300);
  if (v === txDef(t)) delete O[t]; else O[t] = v;
  S.zaal.txo = O; save(); sendTally(true);
}
$('#txEd').addEventListener('input', (e) => {
  if (e.target.id === 'txEdQ') { TXED.q = e.target.value; renderTxEd(); return; }
  const t = e.target.dataset?.txo; if (t == null) return; txSet(t, e.target.value);
  const r = e.target.closest('.txr'); r.classList.toggle('chg', e.target.value !== txDef(t)); r.querySelector('[data-txr]').disabled = e.target.value === txDef(t);
  renderTxS();
});
/* tekstvak aanklikken: het voorbeeld springt naar het moment waarop die tekst in beeld is */
$('#txEd').addEventListener('focusin', (e) => { const d = window.ZaalAnim?.TXL?.[e.target.dataset?.txo]; if (d) TXED.t0 = Date.now() - d[2] * 1000; });
$('#txEd').addEventListener('change', (e) => { if (e.target.dataset?.txo != null) logEv(`Zaal-tv: tekst aangepast in ${zName(TXED.k)}`); });
$('#txEd').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.txk) { TXED.k = b.dataset.txk; TXED.t0 = 0; renderTxEd(); $('#txEdL').scrollTop = 0; return; }
  if (b.dataset.txr != null) { txSet(b.dataset.txr, txDef(b.dataset.txr)); renderTxEd(); return; }
  if (b.dataset.txa === 'close') { openTxEd(false); if (paneOn('keys')) renderKeysPane(); return; }
  if (b.dataset.txa === 'play') { TXED.t0 = 0; return; }
  if (b.dataset.txa === 'live') { openTxEd(false); zaalGo(TXED.k); save(); sendTally(true); return; }
  if (b.dataset.txa === 'reset') { const L = txList(TXED.k), O = { ...(S.zaal.txo || {}) }; if (!L.some((t) => O[t] != null) || !confirm(`Alle teksten van ${zName(TXED.k)} terugzetten?`)) return; L.forEach((t) => delete O[t]); S.zaal.txo = O; save(); sendTally(true); renderTxEd(); return; }
});
keyForm.addEventListener('click', (e) => { const b = e.target.closest('[data-txed]'); if (b) openTxEd(true, b.dataset.txed); });
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#txEd').hidden) { e.preventDefault(); e.stopImmediatePropagation(); openTxEd(false); } }, true);
function openDbEd(on) { $('#dbEd').hidden = !on; if (on) { renderDbEd(); setTimeout(() => $('#dbEdList .dbed-row.on')?.scrollIntoView({ block: 'center' }), 50); } }
$('#dbEd').addEventListener('change', (e) => {
  const f = e.target.dataset.dbf, row = e.target.closest('[data-dbr]'); if (!f || !row) return;
  const it = DRAAIBOEK[+row.dataset.dbr]; if (!it) return;
  if (f === 'sp') { spiekZet(it, e.target.value); e.target.value = spiekVan(it); return; }
  if (f === 't') it.t = e.target.value.trim().slice(0, 80) || 'Zonder titel';
  else if (f === 'n') it.n = e.target.value.trim().slice(0, 300);
  else if (f === 'atem') { const v = +e.target.value | 0; if (v >= 1 && v <= 8) it.atem = v; else delete it.atem; }
  else if (f === 'tx') { const v = e.target.value.trim().slice(0, 90); if (v) it.tx = v; else delete it.tx; }
  else if (f === 'z') { it.z = e.target.value; if (!ZLOC_Z.includes(it.z)) delete it.loc; }
  else if (f === 'loc') { const v = +e.target.value; if (v >= 0) it.loc = v; else delete it.loc; }
  dbEdSave(f === 'z');
});
$('#dbEd').addEventListener('click', (e) => {
  const b = e.target.closest('[data-dbe]'); if (!b) return;
  const k = b.dataset.dbe, row = b.closest('[data-dbr]'), i = row ? +row.dataset.dbr : -1;
  if (k === 'close') { openDbEd(false); return; }
  if (k === 'up' || k === 'down') {
    const j = k === 'up' ? i - 1 : i + 1; if (j < 0 || j >= DRAAIBOEK.length) return;
    [DRAAIBOEK[i], DRAAIBOEK[j]] = [DRAAIBOEK[j], DRAAIBOEK[i]]; dbPerIdx((q) => (q === i ? j : q === j ? i : q));
  } else if (k === 'del') {
    if (DRAAIBOEK.length < 2 || !confirm(`Punt ${i + 1} "${DRAAIBOEK[i].t}" weghalen?`)) return;
    DRAAIBOEK.splice(i, 1); dbPerIdx((q) => (q === i ? -1 : q > i ? q - 1 : q));
  } else if (k === 'ins' || k === 'add') {
    const at = k === 'add' ? DRAAIBOEK.length : i + 1;
    DRAAIBOEK.splice(at, 0, { id: `e${Date.now()}`, t: 'Nieuw punt', n: '', z: '', w: [] }); dbPerIdx((q) => (q >= at ? q + 1 : q));
    dbEdSave(); setTimeout(() => { const r = $(`#dbEdList [data-dbr="${at}"] input`); r?.focus(); r?.select(); r?.scrollIntoView({ block: 'center' }); }, 30); logEv('Draaiboek: punt toegevoegd'); return;
  } else if (k === 'std') {
    if (!confirm('Terug naar het standaard-draaiboek? Je eigen aanpassingen gaan weg.')) return;
    DRAAIBOEK.splice(0, DRAAIBOEK.length, ...DB_STD.map((x) => ({ ...x, w: [...x.w] }))); try { localStorage.removeItem('regiebank-dbeigen'); } catch (er) { /* */ }
    DB_.idx = clamp(DB_.idx, 0, DRAAIBOEK.length - 1); dbSave(); renderDb(); if (paneOn('keys')) renderKeysPane(); sendTally(true); renderDbEd(); toast('Standaard-draaiboek teruggezet'); return;
  } else return;
  dbEdSave(); logEv('Draaiboek aangepast');
});

/* ---------- aansluit-hulp: stap voor stap, met controle ---------- */
const WIZ = [
  { t: 'Capture-stick / camera', do: ['Steek de HDMI-kabel (van de ATEM of laptop) in de capture-stick.', 'Steek de stick in de MacBook.', 'Ga naar <b>Ingangen</b> en kies bij een ingang het type <b>Camera</b> met het apparaat <b>USB Video</b>.'], btn: [['Naar Ingangen', 'inputs']],
    chk() {
      const cams = S.inputs.map((x, i) => i).filter((i) => S.inputs[i].type === 'camera');
      if (!cams.length) return ['bad', 'Nog geen camera-ingang ingesteld', 'Kies bij Ingangen een vak en zet het type op Camera.'];
      const off = cams.filter((i) => !srcReady(i)); if (off.length === cams.length) return ['bad', `Geen beeld van ${off.map((i) => `${i + 1} ${S.inputs[i].name || ''}`).join(', ')}`, 'Trek de stick er even uit en steek hem terug. Kijk of het andere apparaat aan staat en echt beeld uitstuurt over HDMI.'];
      const low = cams.filter((i) => srcReady(i) && srcReady(i).videoHeight < 1080), r = srcReady(cams.find((i) => srcReady(i)));
      if (low.length) { const v = srcReady(low[0]); return ['warn', `Beeld komt binnen, maar onscherp (${v.videoWidth}×${v.videoHeight})`, 'Zet het apparaat dat beeld stuurt op <b>1920×1080</b>. Bij een Mac: Systeeminstellingen › Beeldschermen › kies bij de stick 1920×1080 (niet ‘standaard’). Klik daarna bij de ingang op opnieuw verbinden.']; }
      return ['ok', `Beeld komt binnen in ${r.videoWidth}×${r.videoHeight}${off.length ? ` · nog geen beeld van ${off.map((i) => i + 1).join(', ')}` : ''}`];
    } },
  { t: 'Zaal-tv (grote scherm)', do: ['Sluit de grote tv in de zaal met HDMI aan op de MacBook.', 'Klik op <b>Zaal-tv-venster openen</b>.', 'Staat het venster nog op de MacBook? Sleep het naar de tv en klik erin: dan wordt het schermvullend.'], btn: [['Zaal-tv-venster openen', 'zwin']],
    chk() { const o = (live.outs || []).find((x) => !x.win.closed && x.zaal); if (!o) return ['bad', 'Het zaal-tv-venster is nog niet open'];
      const st = outStatus(o); if (st.other === false) return ['warn', 'Het venster staat nog op het scherm van de MacBook', 'Sleep het naar de tv (of: Systeeminstellingen › Beeldschermen › niet ‘Synchrone weergave’).'];
      if (!st.fs) return ['warn', 'Open, maar nog niet schermvullend', 'Klik één keer in het venster op de tv.']; return ['ok', 'Zaal-tv staat schermvullend op de tv']; } },
  { t: 'Tv-venster (beamer / uitzending)', do: ['Alleen als je een tweede tv, beamer of livestream-scherm hebt. Anders: Volgende.', 'Sluit het scherm aan en klik op <b>Tv-venster openen</b>.', 'Sleep het naar dat scherm en klik erin.'], btn: [['Tv-venster openen', 'win']],
    chk() { const o = (live.outs || []).find((x) => !x.win.closed && !x.mv && !x.zaal); if (!o) return ['warn', 'Niet open (niet nodig zonder tweede scherm)'];
      const st = outStatus(o); if (st.other === false) return ['warn', 'Staat nog op het scherm van de MacBook', 'Sleep het venster naar het andere scherm.']; if (!st.fs) return ['warn', 'Open, nog niet schermvullend', 'Klik één keer in het venster.']; return ['ok', 'Tv-venster staat schermvullend']; } },
  { t: 'iPad koppelen', do: ['Zet de iPad op dezelfde wifi als de MacBook.', 'Klik op <b>iPad koppelen</b> en scan de code met de camera van de iPad.', 'Tik op de iPad één keer op het scherm, zodat hij wakker blijft.'], btn: [['iPad koppelen', 'pad']],
    chk() { const pad = Date.now() - (live.padLast || 0) < 15000; if (!pad) return ['bad', 'De iPad is nog niet verbonden'];
      return live.padWake ? ['ok', 'iPad verbonden en blijft wakker'] : ['warn', 'iPad verbonden, maar kan op zwart gaan', 'Tik één keer op de iPad. Zeker weten: Instellingen › Scherm en helderheid › Automatische vergrendeling › Nooit.']; } },
  { t: 'Geluid', do: ['Sluit de microfoon of het mengpaneel aan op de MacBook.', 'Ga naar <b>Audio</b>, zet de microfoon aan en praat even: de meter moet bewegen.'], btn: [['Naar Audio', 'audio']],
    chk() { const m = S.audio.mic; return !m.on ? ['bad', 'De microfoon staat uit'] : m.mute ? ['warn', 'De microfoon staat aan maar is gedempt'] : ['ok', 'Microfoon staat aan']; } },
  { t: 'Stroom, wakker en Niet storen', do: ['Steek de lader in de MacBook.', 'Klik op <b>Wakker houden</b>, zodat de MacBook niet in slaap valt.', 'Zet <b>Niet storen</b> aan: Bedieningspaneel rechtsboven › Focus › Niet storen. Anders kunnen berichtjes op de tv verschijnen. Klik daarna op <b>Niet storen staat aan</b>.'], btn: [['Wakker houden', 'wake'], ['Niet storen staat aan ✓', 'dnd']],
    chk() { const b = live.batt, aw = !!(live.wake && !live.wake.released), lader = !b || b.charging || b.level >= 1;
      if (!lader) return ['bad', `De MacBook draait op de accu (${Math.round(b.level * 100)}%)`, 'Steek de lader erin.'];
      let dnd = false; try { dnd = localStorage.getItem('regiebank-dnd') === new Date().toDateString(); } catch (e) { /* */ }
      if (aw && !dnd) return ['warn', 'Nog bevestigen: staat Niet storen aan?', 'Zet Niet storen aan en klik op de knop hierboven.']; return aw ? ['ok', `${b ? 'Aan de lader · ' : ''}MacBook blijft wakker`] : ['warn', 'Aan de lader, maar kan nog in slaap vallen', 'Klik op Wakker houden.']; } },
];
const WZ = { i: 0, last: {}, adv: 0 };
const wzH = (el, h) => { if (el.__h !== h) { el.innerHTML = h; el.__h = h; } };
function renderWiz() {
  const R = WIZ.map((w) => { try { return w.chk(); } catch (e) { return ['warn', 'Kan dit niet controleren']; } }), done = WZ.i >= WIZ.length;
  wzH($('#wizSteps'), WIZ.map((w, k) => `<li class="${R[k][0]} ${k === WZ.i ? 'cur' : ''}" data-wzi="${k}"><i>${R[k][0] === 'ok' ? '✓' : k + 1}</i>${esc(w.t)}</li>`).join('') + `<li class="${R.every((r) => r[0] !== 'bad') ? 'ok' : ''} ${done ? 'cur' : ''}" data-wzi="${WIZ.length}"><i>★</i>Klaar</li>`);
  if (done) { const bad = R.filter((r) => r[0] === 'bad').length;
    wzH($('#wizNow'), `<h3>${bad ? 'Bijna klaar' : 'Alles is aangesloten 🎉'}</h3><div class="wst ${bad ? 'bad' : 'ok'}">${bad ? `Nog ${bad} stap(pen) rood: tik er links op om het op te lossen` : 'Klaar voor de show. Doe nog de startcontrole voor de laatste check.'}</div><div class="row"><button class="sbtn on" data-wza="chk">Startcontrole openen</button></div>`);
    $('#wizNext').textContent = 'Sluiten'; return; }
  const w = WIZ[WZ.i], [st, msg, help] = R[WZ.i];
  wzH($('#wizNow'), `<h3>Stap ${WZ.i + 1} van ${WIZ.length}: ${esc(w.t)}</h3><ol class="do">${w.do.map((d) => `<li>${d}</li>`).join('')}</ol>
    <div class="row">${w.btn.map(([n, a]) => `<button class="sbtn" data-wza="${a}">${esc(n)}</button>`).join('')}</div>
    <div class="wst ${st}">${st === 'ok' ? '✓ ' : st === 'bad' ? '✗ ' : '! '}${esc(msg)}</div>${help && st !== 'ok' ? `<div class="help">${help}</div>` : ''}`);
  $('#wizNext').textContent = st === 'ok' ? 'Volgende →' : 'Overslaan →';
  /* gelukt? dan na een tel vanzelf door naar de volgende stap */
  if (st === 'ok' && WZ.last[WZ.i] && WZ.last[WZ.i] !== 'ok' && !WZ.adv) { const at = WZ.i; WZ.adv = setTimeout(() => { WZ.adv = 0; if (!$('#wiz').hidden && WZ.i === at) { WZ.i++; renderWiz(); } }, 1500); }
  WZ.last[WZ.i] = st;
}
function openWiz(on) { $('#wiz').hidden = !on; if (on) { WZ.i = 0; WZ.last = {}; renderWiz(); } }
setInterval(() => { if (!$('#wiz').hidden) renderWiz(); }, 800);
$('#wiz').addEventListener('click', (e) => {
  const st = e.target.closest('[data-wzi]'); if (st) { WZ.i = +st.dataset.wzi; WZ.last = {}; renderWiz(); return; }
  const z = e.target.closest('[data-wz]')?.dataset.wz;
  if (z === 'close') { openWiz(false); return; }
  if (z === 'prev') { WZ.i = Math.max(0, WZ.i - 1); renderWiz(); return; }
  if (z === 'next') { if (WZ.i >= WIZ.length) openWiz(false); else { WZ.i++; renderWiz(); } return; }
  const a = e.target.closest('[data-wza]')?.dataset.wza; if (!a) return;
  if (a === 'inputs' || a === 'audio') { openWiz(false); $(`.tab[data-tab="${a}"]`)?.click(); toast('Klaar? Open de aansluit-hulp opnieuw (CHECK › Aansluit-hulp)'); }
  else if (a === 'zwin') openWin('zaal');
  else if (a === 'win') openWin();
  else if (a === 'pad') { openWiz(false); showPadHint(true); }
  else if (a === 'wake') keepAwake().then(renderWiz);
  else if (a === 'dnd') { try { localStorage.setItem('regiebank-dnd', new Date().toDateString()); } catch (er) { /* */ } renderWiz(); }
  else if (a === 'chk') { openWiz(false); openChk(true); }
});
function dbCard() {
  return `<div class="card" data-g="db"><h3>Draaiboek <span class="note" style="margin-left:auto">${DB_.idx + 1} van ${DRAAIBOEK.length}</span></h3>
    <div class="row"><button class="sbtn big2" data-dbk="prev">◀ Vorige</button><button class="sbtn big2" data-dbk="next">Volgende ▶</button></div>
    <div class="row"><button class="sbtn red ${live.probe ? 'on' : ''}" data-dbk="probe">${live.probe ? '■ Stop probeermodus' : '▶ Probeermodus (1 minuut)'}</button>${live.probe ? '' : '<button class="sbtn" data-dbk="probeinf" title="Blijft rondes draaien tot je stopt: om te zien of alles het urenlang volhoudt">∞ Oneindig</button>'}</div>
    ${live.probeRep ? `<ul class="probe">${live.probeRep.rep.map(([g, t]) => `<li class="${g ? 'ok' : 'bad'}">${g ? '✓' : '✗'} ${esc(t)}</li>`).join('')}</ul><p class="note">${live.probeRep.inf ? `Oneindig: ${live.probeRep.rounds} ronde(s) · ${cdFmt(live.probeRep.secs * 1000)}` : `Probeer van ${new Date(live.probeRep.t).toLocaleTimeString('nl-NL', { hour12: false })}${live.probeRep.stopped ? ' (halverwege gestopt)' : ''} · ${live.probeRep.secs} s`}</p>` : '<p class="note">Probeermodus = alle ingangen, overgangen, graphics, het hele draaiboek met de zaal-tv en de noodknop één keer achter elkaar, in ongeveer een minuut. Gaat ook naar de tv\'s: doe het vóór de show. Daarna staat alles weer terug en zie je hier wat werkt.</p>'}
    <div class="row">${live.oefa ? `<button class="sbtn red on" data-dbk="oefa">■ Stop oefenavond</button><button class="sbtn" data-dbk="oefp">${live.oefa.paused ? '▶ Verder' : '⏸ Pauze'}</button>` : `<button class="sbtn" data-dbk="oefa" data-t="12" title="Elk punt minstens 12 seconden">🎭 Oefenavond · snel</button><button class="sbtn" data-dbk="oefa" data-t="30" title="Elk punt minstens 30 seconden">🎭 Oefenavond · rustig</button>`}</div>
    <div class="row"><button class="sbtn" data-dbk="edit" title="Punten toevoegen, weghalen, verschuiven en per punt de animatie kiezen">✎ Draaiboek aanpassen</button><button class="sbtn" data-dbk="print" title="Nette lijst met alle punten, animaties en tijden, om te printen of als PDF te bewaren">🖨 Draaiboek afdrukken / PDF</button><button class="sbtn" data-dbcolall="1" title="Elk punt een kleur naar soort: act, intermezzo, brief, …">🎨 Geef alles een kleur</button></div>
    ${live.dbLegend ? `<div class="dbleg">${DBCAT.map(([n, c]) => `<span><i style="background:${c}"></i>${n}</span>`).join('')}<button class="sbtn" data-dblegx="1" title="Uitleg verbergen">✕</button></div>` : ''}
    <div class="row"><button class="sbtn ${DB_.follow ? 'on' : ''}" data-dbk="follow">Zaal-tv loopt mee</button><button class="sbtn ${DB_.listen && live.sr ? 'on' : ''}" data-dbk="mic">🎤 Meeluisteren</button><button class="sbtn ${CUE.on ? 'on' : ''}" data-dbk="cue">Volgende beeld klaarzetten</button></div>
    <ol class="steps dblist">${DRAAIBOEK.map((x, i) => `<li class="${i === DB_.idx ? 'on' : i < DB_.idx ? 'done' : ''}${dbColOf(i) ? ' hasc' : ''}" data-dbi="${i}"${dbColOf(i) ? ` style="--dbc:${dbColOf(i)}"` : ''}><b><button class="dbcol" data-dbcol="${i}" title="Kleur van dit punt (tik om te wisselen)" style="${dbColOf(i) ? `background:${dbColOf(i)}` : ''}"></button>${esc(x.t)}</b><span>${esc(x.n)}</span>${cueHtml(i)}${dbCamHtml(i)}${i ? `<input class="dbw" data-dbw="${i}" type="text" maxlength="200" value="${esc(DB_OWN[i] || '')}" placeholder="Eigen woorden (komma ertussen) · hoort al: ${esc([...x.w, ...(DB_LIMB[x.t] || [])].slice(0, 5).join(', '))}…">` : ''}</li>`).join('')}</ol>
    <p class="note">Tik een onderdeel om erheen te springen. <b>Zaal-tv loopt mee</b> = bij elk onderdeel start de bijpassende animatie (bij een act met de juiste plaats). <b>Meeluisteren</b> = de Mac luistert via de microfoon en springt vanzelf naar het volgende onderdeel als hij een woord hoort zoals de plaatsnaam (Valkenburg, Venlo, …), "flashmob" of "kluis". Hij kijkt alleen vooruit en verstaat ook Limburgs (Mestreech, Zittert, Valkeberg, kluus, aafsjeid, …). Hoort hij een woord niet goed? Kijk wat er bij 🎤 staat en zet dat bij <b>Eigen woorden</b>. <b>Volgende beeld klaarzetten</b> = kies per onderdeel met <b>+ beeld</b> welke beelden je na elkaar gebruikt (bv. 1 CAM › 2 CAM › 3 ZAAL-TV). Na elke CUT of AUTO staat het volgende beeld vanzelf in preview; na het laatste beeld van een onderdeel het eerste van het volgende.</p>
  </div>`;
}
$('#keyForm').addEventListener('click', (e) => {
  if (e.target.closest('select,input.dbw')) return;
  const dc = e.target.closest('[data-dbcol]'); if (dc) { e.stopPropagation(); dbColPop(+dc.dataset.dbcol, dc); return; }
  if (e.target.closest('[data-dbcolall]')) { dbColAll(); return; }
  if (e.target.closest('[data-dblegx]')) { live.dbLegend = false; renderKeysPane(); return; }
  const rm = e.target.closest('[data-cuerm]');
  if (rm) { const [i, k] = rm.dataset.cuerm.split(':').map(Number); (CUE.list[i] || []).splice(k, 1); if (!(CUE.list[i] || []).length) delete CUE.list[i]; cueSave(); cueFrom(DB_.idx); renderKeysPane(); renderDb(); sendTally(true); return; }
  const t = e.target.closest('[data-dbk],[data-dbi]'); if (!t) return;
  const k = t.dataset.dbk;
  if (t.dataset.dbi !== undefined) dbGo(+t.dataset.dbi, 'force');
  else if (k === 'prev') dbGo(DB_.idx - 1); else if (k === 'next') dbGo(DB_.idx + 1);
  else if (k === 'follow') { DB_.follow = !DB_.follow; dbSave(); renderKeysPane(); sendTally(true); }
  else if (k === 'probe') { probeer(); setTimeout(renderKeysPane, 50); }
  else if (k === 'print') dbPrint();
  else if (k === 'edit') openDbEd(true);
  else if (k === 'oefa') oefAvond(+t.dataset.t || 12);
  else if (k === 'oefp') { oefPause(); renderKeysPane(); }
  else if (k === 'probeinf') { probeer(true); setTimeout(renderKeysPane, 50); }
  else if (k === 'mic') { dbListen(!(DB_.listen && live.sr)); renderKeysPane(); }
  else if (k === 'cue') { ctlExtra('cue'); sendTally(true); }
});
$('#keyForm').addEventListener('change', (e) => {
  const dw = e.target.closest('[data-dbw]');
  if (dw) { const i = +dw.dataset.dbw, v = dw.value.trim().slice(0, 200); if (v) DB_OWN[i] = v; else delete DB_OWN[i]; try { localStorage.setItem('regiebank-dbwords', JSON.stringify(DB_OWN)); } catch (er) { /* */ } toast(`Woorden bewaard voor: ${DRAAIBOEK[i].t}`); return; }
  const sel = e.target.closest('[data-cueadd]'); if (!sel || sel.value === '') return;
  const i = +sel.dataset.cueadd, v = +sel.value;
  if (!(i >= 0 && i < DRAAIBOEK.length) || !S.inputs[v]) return;
  (CUE.list[i] = CUE.list[i] || []).push(v); if (CUE.list[i].length > 12) CUE.list[i].length = 12;
  cueSave(); cueFrom(DB_.idx); renderKeysPane(); renderDb(); sendTally(true);
});

/* ================= probeermodus: in 1 minuut alles één keer laten zien en controleren ================= */
async function probeer(inf) {
  if (live.probe) { live.probe.stop = true; return; }
  inf = inf === true || inf === 'inf';
  if (live.recorder || live.whip) { toast('Stop eerst de opname/stream: de probeermodus gaat ook naar programma'); return; }
  if (live.panic) panic();
  const P = live.probe = { stop: false, t0: Date.now(), step: 'Start', fps: [], rep: [], inf, round: 0, agg: {}, errs: 0, mem0: performance.memory?.usedJSHeapSize || 0, slow: 0 };
  const onErr = () => { P.errs++; };
  window.addEventListener('error', onErr); window.addEventListener('unhandledrejection', onErr);
  if (inf) { try { if (navigator.wakeLock && (!live.wake || live.wake.released)) live.wake = await navigator.wakeLock.request('screen'); } catch (e) { /* */ } }
  const snap = { pgm: S.pgm, pvw: S.pvw, style: S.trans.style, rate: S.trans.rate, keys: Object.fromEntries(KEYERS.map((k) => [k, S[k].on])), zscene: S.zaal.scene, zloc: S.zaal.loc, db: DB_.idx, follow: DB_.follow };
  const wait = async (ms) => { const end = Date.now() + ms; while (Date.now() < end) { if (P.stop) throw new Error('stop'); P.fps.push(fpsReal); if (P.fps.length > 6000) P.fps.splice(0, 3000); await sleep(100); } };
  const step = (s) => { P.step = (inf ? `Ronde ${P.round} · ` : '') + s; renderDb(); sendTally(true); };
  const ok = (good, txt) => P.rep.push([good, txt]);
  /* per ronde de resultaten optellen: welk punt ging hoe vaak mis */
  const merge = () => { P.rep.forEach(([g, t]) => { const k = t.split(':')[0], a = P.agg[k] = P.agg[k] || { ok: 0, bad: 0, txt: t, badTxt: '' }; if (g) { a.ok++; if (!a.bad) a.txt = t; } else { a.bad++; a.badTxt = t; } }); P.rep = []; };
  toast(inf ? 'Oneindige probeermodus: blijft rondes draaien tot je op ■ drukt' : 'Probeermodus: 1 minuut lang alles proberen (nog een keer drukken = stoppen)');
  logEv(inf ? 'Oneindige probeermodus gestart' : 'Probeermodus gestart');
  try {
   do {
    P.round++;
    if (inf && P.round > 1) { const f = P.fps.slice(-300).filter((x) => x > 0), a = f.length ? f.reduce((s, x) => s + x, 0) / f.length : 0; if (P.round === 2) P.base = a; else if (a && P.base && a < P.base * 0.75) P.slow++; }
    /* 1. alle ingangen met verschillende overgangen (± 18 s) */
    const styles = ['mix', 'dip', 'wipe', 'push'];
    S.trans.rate = 0.5;
    for (let i = 0; i < N; i++) {
      step(`Ingang ${i + 1} · ${S.inputs[i].name}`);
      S.trans.style = styles[i % styles.length];
      setPvw(i); auto(); await wait(2200);
      const t = S.inputs[i].type, has = t === 'none' ? null : isMed(S.inputs[i]) ? !!srcReady(i) : true;
      if (has !== null) ok(has, `Ingang ${i + 1} (${S.inputs[i].name}): ${has ? 'beeld' : 'geen beeld – ' + (live.src[i]?.status || 'controleer de bron')}`);
    }
    /* 2. graphics één voor één (± 11 s) */
    for (const k of ['dsk1', 'dsk2', 'ticker', 'count', 'brb']) {
      step(`Graphics · ${KEYER_NAMES[k]}`);
      setKeyer(k, true); await wait(1500); setKeyer(k, false); await wait(600);
    }
    ok(!!live.logo?.naturalWidth || !S.dsk2.mediaId, S.dsk2.mediaId ? 'Logo: geladen' : 'Logo: watermerk Baeker Pottentaote (standaard)');
    /* 3. zaal-tv op programma en het hele draaiboek door (± 25 s) */
    const zi = zaalIn();
    if (zi >= 0) { S.trans.style = 'mix'; setPvw(zi); auto(); }
    DB_.follow = true;
    for (let i = 0; i < DRAAIBOEK.length; i++) { step(`Draaiboek ${i + 1}/${DRAAIBOEK.length} · ${DRAAIBOEK[i].t}`); DB_.idx = -1; dbGo(i, 'force'); await wait(1150); }
    ok(zi >= 0, zi >= 0 ? `Zaal-tv: op ingang ${zi + 1}` : 'Zaal-tv: geen ingang met Zaal-tv');
    /* 4. noodknop (± 3 s) */
    step('Noodknop'); panic(); await wait(1800); panic(); await wait(800);
    merge();
    if (inf) { step('Pauze tussen rondes'); await wait(1500); }
   } while (inf && !P.stop);
  } catch (e) { if (e.message !== 'stop') { console.warn(e); P.errs++; } }
  window.removeEventListener('error', onErr); window.removeEventListener('unhandledrejection', onErr);
  merge();
  /* alles terug zoals het was */
  if (live.panic) panic();
  stopSting(); S.prog = 0; S.auto = false;
  KEYERS.forEach((k) => { if (S[k].on !== snap.keys[k]) setKeyer(k, snap.keys[k]); });
  Object.assign(S.trans, { style: snap.style, rate: snap.rate });
  DB_.idx = snap.db; DB_.follow = snap.follow; dbSave();
  S.zaal.loc = snap.zloc; zActSync(); if (S.zaal.scene !== snap.zscene) zaalGo(snap.zscene);
  S.pvw = snap.pvw; setPgm(snap.pgm);
  const outs = (live.outs || []).filter((o) => !o.win.closed);
  const f = P.fps.filter((x) => x > 0), avg = f.length ? Math.round(f.reduce((s, x) => s + x, 0) / f.length) : 0, min = f.length ? Math.min(...f) : 0;
  ok(avg >= S.fps * 0.8, `Snelheid: gemiddeld ${avg} van ${S.fps} beelden/s (laagste ${min})${avg < S.fps * 0.8 ? ' – zet de tv op 1080p of de lichte modus aan' : ''}`);
  ok(outs.some((o) => !o.mv && !o.zaal), outs.some((o) => !o.mv && !o.zaal) ? 'Tv-venster (programma): open' : 'Tv-venster (programma): niet open (knop Tv-venster)');
  ok(outs.some((o) => o.zaal), outs.some((o) => o.zaal) ? 'Zaal-tv-venster: open' : 'Zaal-tv-venster: niet open (Graphics › Zaal-tv › Zaal-tv venster)');
  ok(!!SR, SR ? 'Meeluisteren: kan in deze browser' : 'Meeluisteren: niet in deze browser');
  merge();
  const rounds = P.round, done = P.stop ? Math.max(0, rounds - 1) : rounds;
  const rep = Object.entries(P.agg).map(([k, a]) => a.bad ? [false, inf && a.ok + a.bad > 1 ? `${a.badTxt} (${a.bad}× mis van ${a.ok + a.bad})` : a.badTxt] : [true, a.txt]);
  if (inf) {
    rep.push([!P.errs, P.errs ? `Fouten in het programma: ${P.errs}× (open de console)` : 'Geen fouten in het programma']);
    const mem = performance.memory?.usedJSHeapSize || 0, grow = P.mem0 && mem ? Math.round((mem - P.mem0) / 1048576) : null;
    if (grow !== null) rep.push([grow < 300, `Geheugen: ${grow >= 0 ? '+' : ''}${grow} MB na ${cdFmt(Date.now() - P.t0)}${grow >= 300 ? ' – herstart de regie voor de show' : ''}`]);
    rep.push([!P.slow, P.slow ? `Werd trager dan in het begin (${P.slow} ronde(s))` : 'Bleef de hele tijd even snel als in het begin']);
  }
  const secs = Math.round((Date.now() - P.t0) / 1000);
  live.probeRep = { t: Date.now(), stopped: P.stop && !inf, secs, rep, inf, rounds: done };
  live.probe = null;
  const bad = P.rep.filter((r) => !r[0]).length;
  if (inf) toast(bad ? `Oneindige probeermodus gestopt na ${done} ronde(s): ${bad} punt(en) om na te kijken` : `Oneindige probeermodus gestopt na ${done} ronde(s): alles bleef werken ✓`);
  else toast(P.stop ? 'Probeermodus gestopt: alles staat weer terug' : bad ? `Probeermodus klaar: ${bad} punt(en) om na te kijken (Graphics › Draaiboek)` : 'Probeermodus klaar: alles werkt ✓');
  logEv(inf ? `Oneindige probeermodus gestopt (${done} rondes, ${secs} s, ${bad} aandachtspunten)` : `Probeermodus ${P.stop ? 'gestopt' : 'klaar'} (${secs} s, ${bad} aandachtspunten)`);
  renderDb(); renderAll(); updateTbar(); sendTally(true); save();
}

/* ================= start ================= */
load();
try { const q = JSON.parse(localStorage.getItem('regiebank-zloop') || 'null'), z = S.zaal; if (q && q.scene === z.scene && q.t0 > 0 && Date.now() - q.at < 18e5 && Date.now() >= q.t0) { for (const k of LOOP_K) if (q[k] !== undefined) z[k] = q[k]; z.prev = ''; } } catch (e) { /* */ }
/* nieuwe indeling (eenmalig, ook voor bewaarde regies): 3 = intro-film, 7 = testbeeld, 8 = klok */
(function layout2() {
  try {
    if (localStorage.getItem('regiebank-layout2')) return;
    const I = S.inputs, blank = (i) => I[i].type === 'none';
    if (I[2].type === 'bars' && blank(6)) { Object.assign(I[6], { type: 'bars', name: 'Bars' }); Object.assign(I[2], { type: 'none', name: 'In 3' }); if (S.pgm === 2) S.pgm = 6; if (S.pvw === 2) S.pvw = 6; }
    if (I[3].type === 'demo' && blank(7)) { Object.assign(I[7], { type: 'demo', name: 'Klok' }); Object.assign(I[3], { type: 'none', name: 'In 4' }); if (S.pgm === 3) S.pgm = 7; if (S.pvw === 3) S.pvw = 7; }
    if (blank(2)) Object.assign(I[2], { type: 'video', name: 'INTRO', loop: true, startOnAir: false, mediaId: '' });
    localStorage.setItem('regiebank-layout2', '1'); save();
  } catch (e) { /* */ }
})();
/* intro gewoon laten doorspelen (op verzoek): niet wachten tot live, wel herhalen (eenmalig) */
(function introPlay() {
  try { if (localStorage.getItem('regiebank-introplay')) return; const I = S.inputs[2]; if (I.name === 'INTRO') { I.startOnAir = false; I.loop = true; } localStorage.setItem('regiebank-introplay', '1'); save(); } catch (e) { /* */ }
})();
/* intro (vierkant) passend tonen in plaats van afsnijden (eenmalig) */
(function introFit() {
  try { if (localStorage.getItem('regiebank-introfit')) return; const I = S.inputs[2]; if (I.name === 'INTRO' && I.fit === 'cover') I.fit = 'contain'; localStorage.setItem('regiebank-introfit', '1'); save(); } catch (e) { /* */ }
})();
/* zaal-tv als vaste ingang 3 (eenmalig): de animaties staan daar altijd aan, de losse ZAAL-knop bij graphics is weg */
(function zaalIn3() {
  try {
    if (localStorage.getItem('regiebank-zaal3')) return;
    const I = S.inputs[2];
    if (!S.inputs.some((x) => x.type === 'zaal')) Object.assign(I, { type: 'zaal', name: 'ZAAL-TV', mediaId: '', list: [] });
    S.zaal.on = false; S.zaal.a = 0;
    localStorage.setItem('regiebank-zaal3', '1'); save();
  } catch (e) { /* */ }
})();
/* snel én scherp (eenmalig): replay-geheugen uit, 1080p, lichte modus uit (de zware delen zijn nu weg; wordt het toch te zwaar, dan springt de lichte modus vanzelf weer aan) */
(function perf3() {
  try { if (localStorage.getItem('regiebank-perf3')) return; S.replay.on = false; if (S.res === '720') S.res = '1080'; S.lite = false; perfWarned = false; localStorage.setItem('regiebank-perf3', '1'); save(); } catch (e) { /* */ }
})();
/* zaal-tv in het Limburgs (eenmalig): oude standaardteksten omzetten */
(function limb1() {
  try {
    if (localStorage.getItem('regiebank-limb1')) return; const z = S.zaal;
    const M = { tl: ['Even later…', 'Efkes later…'], text: ['Bedankt vrijwilligers!', 'Merci vriewilligers!'], post: ['En de best verklede jongen of meisje is…', 'En ’t bès verkleide kindj is…'], mtitle: ['Applausmeter', 'Klappemeter'] };
    for (const k in M) if (z[k] === M[k][0]) z[k] = M[k][1];
    localStorage.setItem('regiebank-limb1', '1'); save();
  } catch (e) { /* */ }
})();
/* spelling volgens de redactie (Jorg): oude standaardteksten bijwerken, eigen teksten blijven staan */
(function limb2() {
  try {
    if (localStorage.getItem('regiebank-limb2')) return; const z = S.zaal;
    const M = { brief: ['Vastelaovend wordt afgeschaft!', 'Vastelaovend wurd aafgesjaf!'], text: ['Merci vriewilligers!', 'Bedank alle vriewilligers van de jeugzitting'], csub: ['Ministerie van Vastelaovend-zaken · Den Haag', 'Ministerie Vastelaoves Zaake · Den Haag'] };
    for (const k in M) if (z[k] === M[k][0]) z[k] = M[k][1];
    localStorage.setItem('regiebank-limb2', '1'); save();
  } catch (e) { /* */ }
})();
(function limb3() {
  try { if (localStorage.getItem('regiebank-limb3')) return; if (S.zaal.nieuws === 'Brief uit Den Haag: Vastelaovend in gevaar!') S.zaal.nieuws = 'Breef oet Den Haag: Vastelaovend in gevaar!'; localStorage.setItem('regiebank-limb3', '1'); save(); } catch (e) { /* */ }
})();
/* ================= startcontrole ================= */
try {
  navigator.getBattery?.().then((b) => {
    live.batt = b; let lastWarn = 101;
    /* lader eruit of accu bijna leeg: meteen een melding, ook midden in de show */
    b.addEventListener('chargingchange', () => {
      const pc = Math.round(b.level * 100);
      if (!b.charging) { toast(`⚡ Lader eruit! De Mac draait nu op de accu (${pc}%)`); logEv(`Lader losgekoppeld (${pc}%)`); try { window.RegieSfx?.gfx?.(true); } catch (e) { /* */ } }
      else { toast(`🔌 Lader zit er weer in (${pc}%)`); logEv('Lader weer aangesloten'); lastWarn = 101; }
      chkBadge();
    });
    b.addEventListener('levelchange', () => {
      const pc = Math.round(b.level * 100);
      if (!b.charging && pc <= 30 && pc <= lastWarn - 5) { lastWarn = pc; toast(`🪫 Accu van de Mac nog ${pc}%: steek de lader erin!`); logEv(`Accu Mac ${pc}%`); }
    });
  }).catch(() => {});
} catch (e) { /* */ }
/* klok-controle: vergelijk de klok van de Mac met de tijd van de server (het aftellen naar 14.11 loopt op de Mac-klok) */
async function clkCheck() {
  try {
    const t0 = Date.now(), r = await fetch(`sw.js?klok=${t0}`, { method: 'HEAD', cache: 'no-store' }), t1 = Date.now(), d = Date.parse(r.headers.get('date') || '');
    if (!isFinite(d)) return;
    /* de server geeft hele seconden: + 0,5 s is het midden van die seconde */
    live.clk = { off: (t0 + t1) / 2 - (d + 500), rtt: t1 - t0, t: t1 };
  } catch (e) { live.clk = live.clk && Date.now() - live.clk.t < 3600e3 ? live.clk : { off: null, t: Date.now() }; }
}
setTimeout(clkCheck, 3000); setInterval(clkCheck, 10 * 60e3);
/* Mac wakker houden: elke 30 s nakijken (macOS laat het slot soms los na een melding of schermwissel) */
setInterval(() => { if ($('#splash').hidden && document.visibilityState === 'visible') keepAwake(); }, 30000);
/* 40 minuten voor de aftrap gaat de startcontrole vanzelf open (één keer per dag) */
setInterval(() => {
  const [hh, mm] = String(S.zaal.tgt || '14:11').split(/[:.]/).map((n) => +n || 0), tg = new Date(); tg.setHours(hh, mm, 0, 0);
  const left = tg - Date.now(), key = 'regiebank-chkauto', day = new Date().toDateString();
  let was = ''; try { was = localStorage.getItem(key) || ''; } catch (e) { /* */ }
  if (left > 0 && left <= 40 * 60e3 && was !== day && $('#splash').hidden && $('#soep').hidden) {
    try { localStorage.setItem(key, day); } catch (e) { /* */ }
    openChk(true); toast('Nog 40 minuten tot de aftrap: tijd voor de startcontrole'); logEv('Startcontrole vanzelf geopend (40 min voor de aftrap)');
  }
}, 20000);
function storeCheck() { try { navigator.storage?.estimate?.().then((e) => { live.store = Math.max(0, (e.quota || 0) - (e.usage || 0)); }).catch(() => {}); } catch (e) { /* */ } }
storeCheck();
/* ================= camerabewaker: wifi-kwaliteit per iPhone, vanzelf 4K ↔ 1080p, kwaliteit en lens op afstand ================= */
const CQ = {};
const cqOf = (i) => (CQ[i] = CQ[i] || { auto: true, down: 1, bad: 0, good: 0, upAt: 0, block: 0, cam: null, st: null, prev: null });
const cqSend = (i, o) => { const e = live.pcs[i]; if (e) live.sig?.send({ type: 'camset', to: e.cid, ...o }); };
function cqCam(i, m) {
  const c = cqOf(i), was = c.cam;
  c.cam = { dk: !!m.dk, q: ['4k', '1080', '720'].includes(m.q) ? m.q : '1080', down: +m.down || 1, lenses: Array.isArray(m.lenses) ? m.lenses.map(Number).slice(0, 4) : [], lens: +m.lens || 1, wk: m.wk, fr: m.facing === 'user', t: Date.now() };
  c.down = c.cam.down;
  if (!was) cqPaint(i);
}
async function cqTick() {
  for (let i = 0; i < N; i++) {
    const e = live.pcs[i], c = CQ[i];
    if (!e || e.pc.connectionState !== 'connected') { if (c) { c.st = null; c.prev = null; } continue; }
    const q = cqOf(i);
    let v = null;
    try { (await e.pc.getStats()).forEach((x) => { if (x.type === 'inbound-rtp' && (x.kind || x.mediaType) === 'video') v = x; }); } catch (err) { /* */ }
    if (!v) continue;
    const now = performance.now(), p = q.prev;
    q.prev = { t: now, b: v.bytesReceived || 0, l: v.packetsLost || 0, r: v.packetsReceived || 0, fz: v.freezeCount || 0, fd: v.framesDecoded || 0 };
    if (!p) continue;
    const dt = Math.max(0.2, (now - p.t) / 1000), dl = Math.max(0, q.prev.l - p.l), dr = Math.max(0, q.prev.r - p.r);
    const st = { mbps: ((q.prev.b - p.b) * 8) / dt / 1e6, fps: v.framesPerSecond || (q.prev.fd - p.fd) / dt, w: v.frameWidth || 0, h: v.frameHeight || 0, loss: dl + dr ? (dl / (dl + dr)) * 100 : 0, fz: q.prev.fz - p.fz };
    const fk = window.__rbCq && window.__rbCq[i]; if (fk) Object.assign(st, fk);
    const want = q.cam?.q === '4k' ? 2160 : q.cam?.q === '720' ? 720 : 1080;
    st.lvl = st.loss >= 5 || st.fps < 10 || st.fz > 0 ? 'bad' : st.loss >= 1.5 || st.fps < 18 ? 'warn' : 'ok';
    st.low = q.cam && q.down === 1 && Math.min(st.w, st.h) && Math.min(st.w, st.h) < want * 0.9;
    q.st = st;
    /* automatisch: 6 s slecht in 4K → 1080p; 60 s goed → 4K opnieuw proberen; mislukt dat binnen 20 s, dan 5 min op 1080p */
    if (q.auto && q.cam && q.cam.q === '4k') {
      if (st.lvl === 'bad') { q.bad++; q.good = 0; } else if (st.lvl === 'ok') { q.good++; q.bad = 0; } else { q.bad = 0; }
      const nm = S.inputs[i].name || `CAM ${i + 1}`;
      if (q.down === 1 && q.bad >= 3) {
        q.down = 2; q.bad = 0; q.good = 0; cqSend(i, { down: 2, why: 'wifi' });
        if (Date.now() - q.upAt < 20000) q.block = Date.now() + 300000;
        toast(`${nm}: wifi te zwak voor 4K → even 1080p`); logEv(`${nm}: wifi zwak, automatisch naar 1080p`);
      } else if (q.down === 2 && q.good >= 30 && Date.now() > q.block) {
        q.down = 1; q.good = 0; q.upAt = Date.now(); cqSend(i, { down: 1, why: 'wifi' });
        toast(`${nm}: wifi weer goed → terug naar 4K`); logEv(`${nm}: wifi weer goed, terug naar 4K`);
      }
    }
    cqPaint(i);
  }
}
setInterval(cqTick, 2000);
function cqSet(i, v) {
  const q = cqOf(i);
  if (v === 'auto') { q.auto = true; q.down = 1; q.bad = q.good = 0; q.block = 0; cqSend(i, { q: '4k', down: 1 }); }
  else { q.auto = false; q.down = 1; cqSend(i, { q: v, down: 1 }); }
  if (q.cam) { q.cam.q = v === 'auto' ? '4k' : v; q.cam.down = 1; }
  cqPaint(i); sendTally(true);
}
/* ================= camerabewaker deel 2: verschoven camera, scherpte en licht ================= */
const GD_TYPES = ['camera', 'remote'];
const GD = { st: {}, ref: {} };
try { GD.ref = JSON.parse(localStorage.getItem('regiebank-gd') || '{}') || {}; } catch (e) { GD.ref = {}; }
const gdSave = () => { try { localStorage.setItem('regiebank-gd', JSON.stringify(GD.ref)); } catch (e) { /* */ } };
const GDW = 96, GDH = 54;
const gdC = document.createElement('canvas'); gdC.width = GDW; gdC.height = GDH;
const gdX = gdC.getContext('2d', { willReadFrequently: true });
const gfC = document.createElement('canvas'); gfC.width = 240; gfC.height = 135;
const gfX = gfC.getContext('2d', { willReadFrequently: true });
const gtC = document.createElement('canvas'); gtC.width = 192; gtC.height = 108;
/* test-haken: window.__rbGd = { i: { shift: [dx, dy], filter: 'blur(3px)' } } */
function gdDraw(x, el, w, h, i, sub) {
  const fk = window.__rbGd && window.__rbGd[i], sw = el.videoWidth || el.naturalWidth, sh = el.videoHeight || el.naturalHeight;
  x.save(); x.filter = fk?.filter || 'none'; x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
  const dx = fk?.shift ? fk.shift[0] * w / GDW : 0, dy = fk?.shift ? fk.shift[1] * h / GDH : 0;
  if (sub) x.drawImage(el, sw * 0.3, sh * 0.3, sw * 0.4, sh * 0.4, dx, dy, w, h); else x.drawImage(el, 0, 0, sw, sh, dx, dy, w, h);
  x.restore();
}
function gdGray(el, i) {
  gdDraw(gdX, el, GDW, GDH, i, false);
  const d = gdX.getImageData(0, 0, GDW, GDH).data, g = new Uint8Array(GDW * GDH);
  for (let k = 0, p = 0; k < d.length; k += 4, p++) g[p] = (d[k] * 77 + d[k + 1] * 150 + d[k + 2] * 29) >> 8;
  return g;
}
function gdGrad(g) {
  const o = new Float32Array(GDW * GDH);
  for (let y = 1; y < GDH - 1; y++) for (let x = 1; x < GDW - 1; x++) { const p = y * GDW + x; o[p] = Math.abs(g[p + 1] - g[p - 1]) + Math.abs(g[p + GDW] - g[p - GDW]); }
  return o;
}
/* beste verschuiving tussen vastgelegd en huidig beeld (op de randen, zodat bewegende mensen weinig uitmaken) */
function gdShift(a, b) {
  const R = 10; let best = Infinity, bx = 0, by = 0, d0 = 0;
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    let s = 0, n = 0;
    for (let y = R + 1; y < GDH - R - 1; y += 1) { const yb = y + dy; for (let x = R + 1; x < GDW - R - 1; x += 1) { s += Math.abs(a[y * GDW + x] - b[yb * GDW + x + dx]); n++; } }
    s /= n; if (dx === 0 && dy === 0) d0 = s;
    if (s < best - 1e-6 || (Math.abs(s - best) < 1e-6 && Math.abs(dx) + Math.abs(dy) < Math.abs(bx) + Math.abs(by))) { best = s; bx = dx; by = dy; }
  }
  return { dx: bx, dy: by, best, d0 };
}
const b64e = (u8) => { let t = ''; for (let k = 0; k < u8.length; k += 8192) t += String.fromCharCode.apply(null, u8.subarray(k, k + 8192)); return btoa(t); };
const b64d = (s2) => { const t = atob(s2), u = new Uint8Array(t.length); for (let k = 0; k < t.length; k++) u[k] = t.charCodeAt(k); return u; };
function gdThumb(el, i) { gdDraw(gtC.getContext('2d'), el, 192, 108, i, false); return gtC.toDataURL('image/jpeg', 0.7); }
function gdPin(i, quiet) {
  const el = srcReady(i); if (!el) { if (!quiet) toast('Geen beeld om vast te leggen'); return false; }
  const g = gdGray(el, i), st = GD.st[i] || {};
  GD.ref[i] = { g: b64e(g), th: gdThumb(el, i), t: Date.now(), sh: st.sharp || 0, lens: CQ[i]?.cam ? `${CQ[i].cam.lens}${CQ[i].cam.fr ? 'f' : ''}` : '' };
  GD.st[i] = { ...st, mv: 0, moved: null, base: st.sharp || 0 };
  gdSave(); if (!quiet) { toast(`${S.inputs[i].name}: positie vastgelegd`); logEv(`${S.inputs[i].name}: camerapositie vastgelegd`); }
  gdPaint(i); return true;
}
function gdPinAll() { let n = 0; S.inputs.forEach((x, i) => { if (GD_TYPES.includes(x.type) && gdPin(i, true)) n++; }); toast(n ? `${n} ${n === 1 ? 'camerapositie' : 'cameraposities'} vastgelegd` : 'Geen camera met beeld'); logEv(`${n} cameraposities vastgelegd`); renderInputs(); }
function gdAct(i, a) {
  const st = GD.st[i] = GD.st[i] || {};
  if (a === 'pin') gdPin(i);
  else if (a === 'unpin') { delete GD.ref[i]; st.moved = null; gdSave(); gdPaint(i); }
  else if (a === 'ok') { gdPin(i); }
  else if (a === 'ign') { st.ignUntil = Date.now() + 10 * 60e3; st.moved = null; gdPaint(i); }
  else if (a === 'hand') { const x = S.inputs[i]; x.gdHand = !x.gdHand; st.moved = null; save(); gdPaint(i); }
}
function gdLvl(i) {
  const st = GD.st[i]; if (!st) return [];
  const w = [];
  if (st.moved) w.push(['bad', `verschoven (${st.moved})`]);
  if (st.blur) w.push(['warn', 'wazig']);
  if (st.dark) w.push(['warn', 'te donker']);
  if (st.over) w.push(['warn', 'overbelicht']);
  return w;
}
function gdTick() {
  const now = Date.now();
  for (let i = 0; i < N; i++) {
    const inp = S.inputs[i];
    if (!GD_TYPES.includes(inp?.type)) continue;
    const el = srcReady(i), st = GD.st[i] = GD.st[i] || {};
    if (!el) { st.live = false; continue; }
    st.live = true;
    let lum = 0, clip = 0, blk = 0, sharp = 0;
    try {
      /* licht over het hele beeld */
      gdDraw(gfX, el, 240, 135, i, false);
      const d = gfX.getImageData(0, 0, 240, 135).data, n = d.length / 4;
      for (let k = 0; k < d.length; k += 4) { const y = (d[k] * 77 + d[k + 1] * 150 + d[k + 2] * 29) >> 8; lum += y; if (y > 248) clip++; if (y < 18) blk++; }
      lum /= n; clip /= n; blk /= n;
      /* scherpte in het midden, op ware grootte */
      gdDraw(gfX, el, 240, 135, i, true);
      const e = gfX.getImageData(0, 0, 240, 135).data, W = 240, G = new Float32Array(W * 135);
      for (let k = 0, p = 0; k < e.length; k += 4, p++) G[p] = e[k] * 0.3 + e[k + 1] * 0.59 + e[k + 2] * 0.11;
      let m = 0, m2 = 0, c = 0;
      for (let y = 1; y < 134; y++) for (let x = 1; x < W - 1; x++) { const p = y * W + x, l = 4 * G[p] - G[p - 1] - G[p + 1] - G[p - W] - G[p + W]; m += l; m2 += l * l; c++; }
      sharp = m2 / c - (m / c) ** 2;
    } catch (err) { continue; }
    st.lum = lum; st.sharp = sharp;
    /* basis voor scherpte: het beste van de laatste minuut (vergeten gaat langzaam) */
    st.base = Math.max(sharp, (st.base || sharp) * 0.995);
    const hold = (k, cond) => { st[k + 'N'] = cond ? (st[k + 'N'] || 0) + 1 : 0; return st[k + 'N'] >= 3; };
    const was = gdLvl(i).map((x) => x[1]).join();
    st.dark = hold('dk', lum < 38 && blk > 0.5);
    st.over = hold('ov', clip > 0.22);
    st.blN = st.base > 30 && sharp < st.base * 0.3 && !st.dark ? (st.blN || 0) + 1 : 0; st.blur = st.blN >= 5;
    /* verschoven? alleen als er een vastgelegde positie is en het geen handcamera is */
    const ref = GD.ref[i];
    if (ref && !inp.gdHand && !(st.ignUntil > now)) {
      const lensNow = CQ[i]?.cam ? `${CQ[i].cam.lens}${CQ[i].cam.fr ? 'f' : ''}` : '';
      if (ref.lens && lensNow && ref.lens !== lensNow) { st.moved = null; st.mv = 0; }
      else {
        const a = gdGrad(b64d(ref.g)), b = gdGrad(gdGray(el, i)), sh = gdShift(a, b);
        const big = Math.max(Math.abs(sh.dx), Math.abs(sh.dy)) >= 3 && sh.best < sh.d0 * 0.8;
        st.sh = sh;
        st.mv = big ? Math.min(6, (st.mv || 0) + 1) : Math.max(0, (st.mv || 0) - 1);
        if (st.mv >= 3 && !st.moved) {
          const dir = [sh.dx > 1 ? 'naar links' : sh.dx < -1 ? 'naar rechts' : '', sh.dy > 1 ? 'omhoog' : sh.dy < -1 ? 'omlaag' : ''].filter(Boolean).join(' en ');
          st.moved = dir || 'beeld anders'; st.now = gdThumb(el, i);
          toast(`⚠ ${inp.name}: camera is verschoven (${st.moved})`); logEv(`${inp.name}: camera verschoven (${st.moved})`);
        } else if (st.mv === 0 && st.moved) st.moved = null;
      }
    }
    const nw = gdLvl(i).filter((x) => x[1] !== 'verschoven').map((x) => x[1]).join();
    if (nw !== was) { const f = gdLvl(i).filter((x) => !/verschoven/.test(x[1])); if (f.length && !was.includes(f[0][1])) toast(`${inp.name}: ${f.map((x) => x[1]).join(', ')}`); sendTally(true); }
    gdPaint(i);
  }
}
setInterval(gdTick, 2000);
window.__rbGdDbg = () => Object.fromEntries(Object.entries(GD.st).map(([k, v]) => [k, { sharp: Math.round(v.sharp), base: Math.round(v.base), lum: Math.round(v.lum), sh: v.sh, mv: v.mv, moved: v.moved }]));
function gdHtml(i) {
  const st = GD.st[i] || {}, ref = GD.ref[i], inp = S.inputs[i];
  if (!st.live) return '<p class="note">Bewaker: wacht op beeld…</p>';
  const W = gdLvl(i).filter((x) => !/verschoven/.test(x[1]));
  const lightTxt = st.over ? 'overbelicht' : st.dark ? 'te donker' : 'licht goed';
  const sharpTxt = st.blur ? 'wazig' : 'scherp';
  const pill = (t, bad) => `<span class="gdp ${bad ? 'bad' : ''}">${bad ? '⚠' : '✓'} ${t}</span>`;
  let h = `<div class="gdrow">${pill(sharpTxt, st.blur)}${pill(lightTxt, st.over || st.dark)}${inp.gdHand ? '<span class="gdp">✋ uit de hand</span>' : ref ? pill(st.moved ? 'verschoven' : 'staat goed', !!st.moved) : ''}</div>`;
  if (st.blur) h += '<p class="note">Beeld is onscherp: tik op de iPhone op het onderwerp om scherp te stellen, of maak de lens schoon.</p>';
  if (st.dark) h += '<p class="note">Beeld is te donker: meer licht op het podium, of de camera dichterbij.</p>';
  if (st.over) h += '<p class="note">Een groot deel is wit uitgebeten: spot recht in de lens? Draai de camera iets of tik op de iPhone op een donkerder plek.</p>';
  if (st.moved && ref) h += `<div class="gdcmp"><figure><img src="${ref.th}"><figcaption>Vastgelegd</figcaption></figure><figure><img src="${st.now || ''}"><figcaption>Nu · ${esc(st.moved)}</figcaption></figure></div>
    <div class="row"><button class="sbtn on" data-gd="ok">Nieuwe positie is goed</button><button class="sbtn" data-gd="ign">10 min negeren</button></div>`;
  h += `<div class="row"><label>Positie</label><button class="sbtn ${ref ? 'on' : ''}" data-gd="pin">📌 ${ref ? 'Opnieuw vastleggen' : 'Leg vast'}</button>${ref ? '<button class="sbtn" data-gd="unpin">Los</button>' : ''}<button class="sbtn ${inp.gdHand ? 'on' : ''}" data-gd="hand" title="Camera wordt uit de hand bediend: geen verschuif-alarm">✋ Uit de hand</button></div>`;
  return h;
}
const gdLast = {};
function gdPaint(i) { const el = document.querySelector(`[data-gd="${i}"]`); if (!el || el.tagName === 'BUTTON') return; const h = gdHtml(i); if (gdLast[i] !== h || !el.innerHTML) { el.innerHTML = h; gdLast[i] = h; } }
function camRestart(i) {
  const e = live.pcs[i]; if (!e) { toast('Deze iPhone is niet verbonden'); return; }
  live.sig?.send({ type: 'camset', to: e.cid, restart: 1 });
  if (live.src[i]) live.src[i].status = 'Herstarten…';
  const q = CQ[i]; if (q) { q.st = null; q.prev = null; }
  toast(`${S.inputs[i].name || 'Camera'}: herstart gevraagd`); logEv(`${S.inputs[i].name || 'Camera'}: herstart op afstand`);
  renderInputs();
}
function cqLens(i, z) { const q = cqOf(i); cqSend(i, { lens: z }); if (q.cam) q.cam.lens = z; cqPaint(i); }
const CQ_COL = { ok: '#43a047', warn: '#f9a825', bad: '#e53935' };
function cqLabel(i) {
  const q = CQ[i], st = q?.st; if (!st) return null;
  const res = st.h >= 2000 ? '4K' : st.h ? `${st.h}p` : '…';
  const t = st.lvl === 'bad' ? 'wifi slecht' : st.lvl === 'warn' ? 'wifi matig' : 'wifi goed';
  return { lvl: st.lvl, res, t, txt: `${res} · ${t}${q.down === 2 ? ' · automatisch 1080p' : ''}` };
}
function cqHtml(i) {
  const q = cqOf(i), st = q.st, cam = q.cam;
  if (!st) return '<p class="note">Camerabewaker: meten…</p>';
  const bars = st.lvl === 'ok' ? 4 : st.lvl === 'warn' ? 2 : 1, col = CQ_COL[st.lvl];
  const bh = [1, 2, 3, 4].map((k) => `<i style="height:${k * 3 + 2}px;background:${k <= bars ? col : '#444'}"></i>`).join('');
  const why = q.down === 2 ? 'Wifi te zwak voor 4K: de iPhone stuurt even 1080p en gaat vanzelf terug naar 4K als het weer kan.' : st.low ? `De iPhone levert minder dan ${cam?.q === '4k' ? '4K' : cam?.q === '720' ? '720p' : '1080p'} (oudere iPhone of camera bezet?).` : st.lvl === 'bad' ? 'Beeld hapert: zet de iPhone dichter bij de wifi/hotspot of kies 1080p.' : st.lvl === 'warn' ? 'Wifi matig: houd het in de gaten.' : '';
  const qb = (v, n) => `<button class="sbtn ${(v === 'auto' ? q.auto : !q.auto && cam?.q === v) ? 'on' : ''}" data-cqq="${v}">${n}</button>`;
  const lz = cam && !cam.fr && cam.lenses.length > 1 ? `<div class="row"><label>Lens</label>${cam.lenses.map((z) => `<button class="sbtn ${cam.lens === z ? 'on' : ''}" data-cql="${z}">${z === 0.5 ? '0,5×' : z === 1 ? '1×' : 'Tele'}</button>`).join('')}</div>` : '';
  return `<div class="cqm"><span class="cqb">${bh}</span><b style="color:${col}">${esc(cqLabel(i).txt)}</b><span class="mono">${st.mbps.toFixed(1).replace('.', ',')} Mbit/s · ${st.w}×${st.h} · ${Math.round(st.fps)} b/s${st.loss >= 0.5 ? ` · ${st.loss.toFixed(1).replace('.', ',')}% verlies` : ''}</span></div>
    ${why ? `<p class="note">${why}</p>` : ''}${cam && cam.wk === false ? '<p class="note">⚠ Deze iPhone kan in slaap vallen: Instellingen › Scherm en helderheid › Automatische vergrendeling › Nooit.</p>' : ''}
    ${cam ? `<div class="row"><label>Kwaliteit</label>${qb('auto', 'Auto 4K')}${qb('1080', '1080p')}${qb('720', '720p')}</div>${lz}<div class="row"><label>Scherm</label><button class="sbtn ${cam.dk ? 'on' : ''}" data-cqd="${cam.dk ? 0 : 1}">🌑 ${cam.dk ? 'Zwart (tik: weer aan)' : 'Scherm iPhone zwart'}</button></div>` : '<p class="note">Oude camerapagina op de iPhone: herlaad hem voor kwaliteit en lens op afstand.</p>'}`;
}
const cqLast = {};
function cqPaint(i) { const el = document.querySelector(`[data-cq="${i}"]`); if (!el) return; const h = cqHtml(i); if (cqLast[i] !== h || !el.innerHTML) { el.innerHTML = h; cqLast[i] = h; } }
function cqTally() { const o = {}; for (const i in CQ) { const l = cqLabel(+i); if (l) o[i] = [l.lvl, l.txt]; } return o; }
const CHK_REGIE = ['Beeldbewaker', "Camera's", "Wifi-camera's", 'Camerabeeld', "Video's en beelden", 'Microfoon', 'Opslag', 'Opnemen', 'Opslagruimte', 'Testbeeld en toon', 'Proefdraai'];
function checks() {
  const weg = regieWeg(), C = [], add = (st, t, d, a) => { if (!weg || !CHK_REGIE.includes(t)) C.push({ st, t, d, a }); };
  const inName = (i) => `${i + 1} ${S.inputs[i].name || ''}`.trim();
  add(live.pin ? 'ok' : 'warn', 'Code op regie en iPad', live.pin ? 'Aan: openen, ontgrendelen en iPad koppelen gaan met je code' : 'Nog geen code ingesteld', [live.pin ? 'Wijzigen' : 'Instellen', 'pin']);
  add(saveOk ? 'ok' : 'bad', 'Instellingen opgeslagen', saveOk ? 'Alles staat veilig in deze browser' : 'Opslaan lukt niet (browseropslag vol of geblokkeerd)');
  if (live.batt) { const pc = Math.round(live.batt.level * 100); add(live.batt.charging ? 'ok' : pc < 50 ? 'bad' : 'warn', 'Mac aan de lader', live.batt.charging || pc >= 100 ? `Aan de lader (${pc}%)` : `Op de accu: ${pc}%. Steek de lader erin`); }
  if (live.clk) { const o = live.clk.off; add(o == null ? 'warn' : Math.abs(o) > 3000 ? 'bad' : 'ok', 'Klok van de Mac', o == null ? 'Niet te controleren zonder internet. Kijk zelf of de klok van de Mac goed staat' : Math.abs(o) > 3000 ? `Loopt ${Math.abs(o) >= 120e3 ? (Math.abs(o) >= 7200e3 ? Math.round(Math.abs(o) / 3600e3) + ' uur' : Math.round(Math.abs(o) / 60e3) + ' min') : Math.round(Math.abs(o) / 1000) + ' s'} ${o > 0 ? 'voor' : 'achter'}: het aftellen naar ${String(S.zaal.tgt || '14:11').replace(':', '.')} klopt dan niet. Zet in Systeeminstellingen › Algemeen › Datum en tijd ‘Automatisch’ aan` : `Klopt (${Math.abs(o) < 1000 ? 'minder dan 1 s' : Math.round(Math.abs(o) / 1000) + ' s'} verschil)`, ['Opnieuw', 'clk']); }
  add(S.zaal.bw === '0' ? 'warn' : 'ok', 'Beeldbewaker', S.zaal.bw === '0' ? 'Uit: valt een camera weg, dan blijft het beeld zwart of stil staan' : `Aan: valt de camera op programma weg, dan na 2 s naar ${BW_FB.find(([k]) => k === bwFb())[1].toLowerCase()}`, [S.zaal.bw === '0' ? 'Aanzetten' : `Reserve: ${BW_FB.find(([k]) => k === bwFb())[1]} ↻`, 'bw']);
  { const ok = (() => { try { return localStorage.getItem('regiebank-dnd') === new Date().toDateString(); } catch (e) { return false; } })();
    add(ok ? 'ok' : 'warn', 'Niet storen op de Mac', ok ? 'Bevestigd: geen meldingen op de tv' : 'Zet ‘Niet storen’ aan (Bedieningspaneel rechtsboven › Focus › Niet storen), anders kunnen berichtjes en meldingen op de tv verschijnen', ok ? null : ['Staat aan ✓', 'dnd']); }
  const awake = !!(live.wake && !live.wake.released);
  add(awake ? 'ok' : 'warn', 'Mac blijft wakker', awake ? 'Scherm en Mac gaan niet in slaap' : 'Nog niet actief', awake ? null : ['Aanzetten', 'wake']);
  const outs = (live.outs || []).filter((o) => !o.win.closed && !o.mv && !!o.zaal === weg), tvs = Object.keys(live.tvs || {}).length, ext = window.screen.isExtended;
  const os = outs[0] ? outStatus(outs[0]) : null, osBad = os && (!os.fs || os.other === false);
  add(outs.length || tvs ? (osBad ? 'warn' : 'ok') : 'bad', 'Tv-uitgang', outs.length ? `Tv-venster ${os.other === false ? 'staat nog op dit scherm' : os.other ? 'staat op de tv' : 'open'}${os.fs ? ', schermvullend' : ', nog niet schermvullend (klik erin)'}${tvs ? ` + ${tvs} draadloze tv` : ''}` : tvs ? `${tvs} draadloze tv verbonden` : ext === false ? 'Geen tv-venster en geen tweede scherm gevonden' : 'Nog geen tv-venster open', outs.length || tvs ? null : [weg ? 'Naar tv / ATEM' : 'Tv-venster openen', 'win']);
  const list = (types) => S.inputs.map((x, i) => i).filter((i) => types.includes(S.inputs[i].type));
  const cams = list(['camera', 'remote', 'screen']), coff = cams.filter((i) => !srcReady(i));
  add(!cams.length ? 'warn' : coff.length ? (coff.length === cams.length ? 'bad' : 'warn') : 'ok', "Camera's", !cams.length ? 'Geen camera-ingangen ingesteld' : coff.length ? `Geen beeld: ${coff.map(inName).join(', ')}` : `${cams.length} ${cams.length === 1 ? 'camera geeft' : "camera's geven"} beeld`, coff.length || !cams.length ? ['Ingangen', 'inputs'] : null);
  { const rs = list(['remote']).filter((i) => CQ[i]?.st), L = rs.map((i) => [i, cqLabel(i), CQ[i]]);
    if (rs.length) {
      const bad = L.filter(([, l]) => l.lvl === 'bad'), wn = L.filter(([, l, q]) => l.lvl === 'warn' || q.down === 2 || q.st.low || q.cam?.wk === false);
      add(bad.length ? 'bad' : wn.length ? 'warn' : 'ok', 'Wifi-camera\'s', L.map(([i, l, q]) => `${inName(i)}: ${l.txt}${q.cam?.wk === false ? ' · kan in slaap vallen' : ''}`).join(' · '), bad.length || wn.length ? ['Ingangen', 'inputs'] : null);
    } }
  { const cs = list(GD_TYPES).filter((i) => GD.st[i]?.live), L = cs.map((i) => [i, gdLvl(i)]).filter(([, w]) => w.length), unp = cs.filter((i) => !GD.ref[i] && !S.inputs[i].gdHand);
    if (cs.length) add(L.some(([, w]) => w.some((x) => x[0] === 'bad')) ? 'bad' : L.length || unp.length ? 'warn' : 'ok', 'Camerabeeld', L.length ? L.map(([i, w]) => `${inName(i)}: ${w.map((x) => x[1]).join(', ')}`).join(' · ') : unp.length ? `Scherp en goed belicht. Positie nog niet vastgelegd: ${unp.map(inName).join(', ')}` : 'Scherp, goed belicht en alle posities vastgelegd', unp.length ? ['📌 Alles vastleggen', 'gdpin'] : L.length ? ['Ingangen', 'inputs'] : null); }
  const med = list(['video', 'image', 'playlist']), moff = med.filter((i) => !srcReady(i));
  if (med.length) add(moff.length ? 'warn' : 'ok', "Video's en beelden", moff.length ? `Niet geladen: ${moff.map(inName).join(', ')}` : `${med.length} klaar`, moff.length ? ['Ingangen', 'inputs'] : null);
  const zi = S.inputs.findIndex((x) => x.type === 'zaal');
  add(zi >= 0 ? 'ok' : 'bad', 'Zaal-tv', zi >= 0 ? `Op ingang ${zi + 1} (${S.zaal.scene})` : 'Geen zaal-tv-ingang', zi >= 0 ? null : ['Ingangen', 'inputs']);
  const mic = S.audio.mic;
  add(mic.on && !mic.mute ? 'ok' : 'warn', 'Microfoon', mic.on ? (mic.mute ? 'Staat aan maar is gedempt' : 'Aan') : 'Staat uit', mic.on && !mic.mute ? null : ['Audio', 'audio']);
  if (live.store) add(live.store.sec < 45 * 60 ? 'bad' : live.store.sec < 3 * 3600 ? 'warn' : 'ok', 'Opslag', `Ruimte voor nog ongeveer ${durTxt(live.store.sec)} opname${live.store.sec < 3 * 3600 ? ': ruim oude opnames op (Uitvoer) voor een lange show' : ''}`);
  add(live.recorder ? 'ok' : window.MediaRecorder ? 'ok' : 'bad', 'Opnemen', live.recorder ? 'Opname loopt' : window.MediaRecorder ? 'Klaar: druk op REC (of R) bij de start' : 'Opnemen kan niet in deze browser');
  if (live.store != null) { const gb = live.store / 1e9; add(gb > 10 ? 'ok' : gb > 3 ? 'warn' : 'bad', 'Opslagruimte', `± ${gb >= 10 ? Math.round(gb) : gb.toFixed(1)} GB vrij voor opnames`); }
  const pad = Date.now() - (live.padLast || 0) < 15000;
  if (pad) {
    add(live.padWake ? 'ok' : 'warn', 'iPad blijft wakker', live.padWake ? 'De iPad gaat niet op zwart' : live.padWake === false ? 'Tik één keer op de iPad, dan blijft hij wakker. Zeker weten: Instellingen › Scherm en helderheid › Automatische vergrendeling › Nooit' : 'Deze iPad kan het niet zelf: zet Instellingen › Scherm en helderheid › Automatische vergrendeling op Nooit');
    if (Array.isArray(live.padBat)) { const [pc, ch] = live.padBat; add(ch ? 'ok' : pc < 30 ? 'bad' : 'warn', 'iPad aan de lader', ch ? `Aan de lader (${pc}%)` : `Op de accu: ${pc}%`); }
  }
  add(pad ? 'ok' : 'warn', 'iPad', pad ? (lnOpenCount() ? 'Verbonden · rechtstreeks over de wifi (werkt ook zonder internet)' : 'Verbonden via internet') : 'Niet verbonden (of nog niet herladen)', pad ? null : ['iPad koppelen', 'pad']);
  if (anOn() && Slot.klaar) add(Slot.nu ? (vastPad() && live.padVast !== Slot.nu.v ? 'warn' : 'ok') : 'warn', 'Versie op slot', Slot.nu ? `${Slot.nu.v} staat vast${vastPad() ? (live.padVast === Slot.nu.v ? ', ook op de iPad' : ', maar de iPad nog niet') : ''}` : 'Nog niet: doe dit na je laatste oefening', [Slot.nu ? 'Bekijken' : 'Op slot', 'vast']);
  if (live.offl.length) add('ok', 'Zonder internet gekoppeld', live.offl.map((x) => offLabel(x.kind, x.slot)).join(' · '));
  const net = netLast === 'online' && navigator.onLine;
  add(net || live.offl.length ? 'ok' : 'warn', 'Netwerk', net ? 'Online (nodig voor iPhones en iPad)' : live.offl.length ? 'Geen internet, maar gekoppelde toestellen werken rechtstreeks over de wifi' : "Geen internet: kabels en opnemen werken wel. iPhones en iPad koppel je met 📶 Zonder internet", net ? null : ['📶 Koppelen', 'offpair']);
  const pe = $('#perfSt'), pc = pe?.className || '';
  add(pc.includes('bad') ? 'bad' : pc.includes('warn') ? 'warn' : 'ok', 'Snelheid', pe?.textContent || '');
  if (anOn()) { const s = SOEP && soepSom(); add(!s ? 'warn' : s.st === 'ok' && !SOEP.tv ? 'warn' : s.st, 'Soepel beeld', !s ? 'Nog niet getest of alle animaties soepel lopen' : `${s.txt}${SOEP.tv ? '' : ' · nog zonder tv getest'}`, [s ? 'Bekijken' : 'Soepeltest', 'soep']); }
  add(live.test ? 'warn' : 'ok', 'Testbeeld en toon', live.test ? 'Staat nu op programma, met piep. Zet uit voor de show' : 'Kleurenbalk met piep: stel vooraf tv/beamer (randen, scherpte, kleur) en het geluid af', live.test ? ['Testbeeld uit', 'test'] : ['Testbeeld + toon', 'test']);
  add(live.panic || S.ftb.on ? 'bad' : 'ok', 'Noodknop en zwart', live.panic ? 'De noodknop staat aan' : S.ftb.on ? 'Het beeld staat op zwart (FTB)' : 'Allebei uit', live.panic ? ['Terug naar de show', 'panic'] : S.ftb.on ? ['Zwart uit', 'ftb'] : null);
  add(DB_.idx === 0 ? 'ok' : 'warn', 'Draaiboek', DB_.idx === 0 ? 'Staat op het begin' : `Staat op stap ${DB_.idx + 1}: ${DRAAIBOEK[DB_.idx].t}`, DB_.idx === 0 ? null : ['Naar het begin', 'db0']);
  { const v = vulLijst().filter((q) => !q.geheim && !q.v); add(v.length ? 'warn' : 'ok', 'Nog invullen', v.length ? v.map((q) => `${q.p} ${q.t}`).join(' · ') : 'Alle namen, nummers en foto\'s staan erin', ['📝 Invullen', 'vul']); }
  { const b = bkOud(); add(b && !b.oud ? 'ok' : 'warn', 'Back-up', b ? `Laatste: ${b.t}` : 'Nog geen back-up als bestand gemaakt', ['Back-up maken', 'bk']); }
  const pr = live.probeRep, prBad = pr ? pr.rep.filter((r) => !r[0]).length : 0;
  add(pr && !prBad && !pr.stopped ? 'ok' : 'warn', 'Proefdraai', !pr ? 'Nog niet gedaan (1 minuut)' : prBad ? `${prBad} punt(en) mislukt` : pr.stopped ? 'Afgebroken' : `Gelukt om ${hhmm(pr.t)}`, pr && !prBad && !pr.stopped ? null : ['Probeermodus', 'probe']);
  return C;
}
function chkSummary(C) {
  const bad = C.filter((c) => c.st === 'bad').length, warn = C.filter((c) => c.st === 'warn').length;
  return { st: bad ? 'bad' : warn ? 'warn' : 'ok', bad, warn, txt: bad ? `${bad} ${bad > 1 ? 'PROBLEMEN' : 'PROBLEEM'}${warn ? ` · ${warn} LET OP` : ''}` : warn ? `${warn} LET OP` : 'ALLES KLAAR' };
}
let chkLast = '';
/* ===== lijstje 'Nog invullen': alles wat nog leeg is op één scherm, meteen in te vullen ===== */
function vulLijst() {
  const L = [], z = S.zaal, add = (o) => L.push(o), gehad = {};
  const veld = (p, z0, k, t, leeg, ph, x = {}) => { if (gehad[k]) return; gehad[k] = 1; add({ id: `z:${k}`, p, z: z0, t, v: String(z[k] || ''), leeg, ph, max: k === 'pname' ? 40 : k[0] === 'b' ? 24 : 30, ...x }); };
  DRAAIBOEK.forEach((it, i) => {
    const p = i + 1;
    if (it.z === 'loterij') add({ id: `d:${i}`, p, z: it.z, t: `Lotnummer (${it.t.replace(/^Loterijnummer\W*/, '') || 'Venlo'})`, v: String(it.tx || ''), leeg: `Leeg = het nummer van de zaal-tv${z.num ? ` (nu ${z.num})` : ''}`, ph: 'bv. 123', max: 6, num: 1 });
    if (it.z === 'duif') { veld(p, it.z, 'vkJ', 'Best verklede jongen: als wat?', 'Leeg = alleen de rozet JONGEN', 'bv. piraat'); veld(p, it.z, 'vkM', 'Best verkleed meisje: als wat?', 'Leeg = alleen de rozet MEISJE', 'bv. piraat'); }
    if (it.z === 'merci') { veld(p, it.z, 'bdP', 'Naam oud-Jeugprins', 'Leeg = er staat alleen JEUGPRINS', 'Voornaam'); veld(p, it.z, 'bdA', 'Naam oud-Adjudant', 'Leeg = er staat alleen ADJUDANT', 'Voornaam'); }
    if (it.z === 'prins' || it.z === 'onthul') veld(p, it.z, 'pname', `Naam nieuwe ${z.ptitle || 'Jeugprins'}`, 'Leeg = ? ? ?', 'Naam', { geheim: 1 });
    if (it.z === 'tekst' && !it.tx && !z.text) add({ id: `d:${i}`, p, z: it.z, t: `Tekst bij ‘${it.t}’`, v: '', leeg: 'Leeg = er staat niets', ph: 'Tekst', max: 90 });
    if (ZLOC_Z.includes(it.z) && it.loc != null && !gehad[`k${it.loc}`]) { gehad[`k${it.loc}`] = 1; const n = ((Array.isArray(z.kfoto) && z.kfoto[it.loc]) || []).filter((q) => q && q.img).length; add({ id: `k:${it.loc}`, p, z: 'kaart', t: `Foto's ${ZLOCS[it.loc]}`, v: n ? `${n} van ${KF_N}` : '', leeg: 'Leeg = de ansichtkaart zonder foto\'s', foto: 1 }); }
  });
  return L;
}
function renderVul() {
  const L = vulLijst(), open = L.filter((q) => !q.geheim && !q.v), klaar = L.filter((q) => !q.geheim && q.v), gh = L.filter((q) => q.geheim);
  const rij = (q) => `<li class="${q.v ? 'ok' : q.geheim ? 'gh' : 'warn'}"><i>${q.v ? '✓' : q.geheim ? '🔒' : '!'}</i><b title="Punt ${q.p} van het draaiboek">${q.p}</b><label for="vul-${q.id}">${esc(q.t)}<small>${esc(q.v && !q.geheim ? '' : q.leeg)}</small></label>${q.foto ? `<span class="sbtn file vulf" title="Kies tot ${KF_N} foto's tegelijk, of het bestand met alle foto's (regiebank-kaartfotos.json)">📷 ${q.v ? esc(q.v) : 'Kiezen'}<input type="file" accept="image/*,.json,application/json" multiple data-vulfoto="${q.id.slice(2)}"></span>` : `<input id="vul-${q.id}" data-vul="${q.id}" type="text" ${q.num ? 'inputmode="numeric"' : ''} maxlength="${q.max}" value="${esc(q.v)}" placeholder="${esc(q.ph)}" autocomplete="off"><button class="sbtn" data-vulok="${q.id}">✓</button>`}</li>`;
  $('#vulSum').textContent = open.length ? `${open.length} LEEG` : 'ALLES INGEVULD'; $('#vulSum').className = `chksum ${open.length ? 'warn' : 'ok'}`;
  $('#vulList').innerHTML = `${open.length ? `<h4>NOG LEEG</h4><ul>${open.map(rij).join('')}</ul>` : ''}${gh.length ? `<h4>GEHEIM · PAS VLAK VOOR HET MOMENT</h4><ul>${gh.map(rij).join('')}</ul><div class="row vult"><span>Wie wordt er uitgeroepen?</span>${['Jeugprins', 'Adjudant'].map((v) => `<button class="sbtn ${S.zaal.ptitle === v ? 'on' : ''}" data-vult="${v}">${v}</button>`).join('')}</div>` : ''}${klaar.length ? `<h4>KLAAR</h4><ul>${klaar.map(rij).join('')}</ul>` : ''}`;
}
function vulBadge() { const n = vulLijst().filter((q) => !q.geheim && !q.v).length, b = $('#anVul'); const t = n ? `📝 Invullen (${n})` : '📝 Ingevuld ✓'; if (b.textContent !== t) b.textContent = t; b.classList.toggle('vol', !n); const c = $('#insN'); c.textContent = n || ''; c.hidden = !n; }
function vulZet(id, v) {
  v = String(v ?? '').trim();
  const q = vulLijst().find((o) => o.id === id); if (!q || q.v === v) return;
  if (id[0] === 'd') { const i = +id.slice(2), it = DRAAIBOEK[i]; if (q.num) v = v.replace(/[^0-9]/g, '').slice(0, 6); if (v) it.tx = v.slice(0, 90); else delete it.tx; if (i === DB_.idx && q.num && v) { if (!live.numDb) live.numMan = S.zaal.num; live.numDb = true; S.zaal.num = v; save(); } dbEdSave(false); }
  else zaalText(id.slice(2), v.slice(0, q.max));
  if (paneOn('keys')) renderKeysPane(); vulBadge();
}
function openVul(on) { $('#vul').hidden = !on; if (on) { renderVul(); const f = $('#vulList li.warn input[data-vul]'); if (f) f.focus(); } else vulBadge(); }
$('#anVul').addEventListener('click', () => openVul(true));
$('#vulClose').addEventListener('click', () => openVul(false));
$('#vul').addEventListener('click', (e) => {
  if (e.target.id === 'vul') { openVul(false); return; }
  const d = e.target.closest('button')?.dataset; if (!d) return;
  if (d.vulok !== undefined) { vulZet(d.vulok, document.getElementById(`vul-${d.vulok}`)?.value); renderVul(); $('#vulList li.warn input[data-vul]')?.focus(); }
  if (d.vult) { S.zaal.ptitle = d.vult; save(); sendTally(true); if (paneOn('keys')) renderKeysPane(); renderVul(); }
});
$('#vul').addEventListener('change', async (e) => {
  const l = e.target.dataset.vulfoto; if (l === undefined) return;
  const F = [...(e.target.files || [])], pak = F.find((f) => /\.json$/i.test(f.name));
  if (pak) await kfPak(pak);
  else { let i = kfArr(+l).findIndex((q) => !q.img), n = 0; if (i < 0) i = 0; for (const f of F.filter((g) => /^image\//.test(g.type)).slice(0, KF_N)) { try { const m = await addMedia(f); if (m && m.id) { kfArr(+l)[(i + n) % KF_N].img = m.id; n++; } } catch (er) { /* */ } } kfLoad(); save(); toast(n ? `${n} foto${n > 1 ? "'s" : ''} bij ${ZLOCS[+l]} gezet ✓` : 'Dat lukte niet: kies een foto (jpg of png)'); }
  renderVul(); vulBadge();
});
$('#vul').addEventListener('change', (e) => { const id = e.target.dataset.vul; if (id === undefined) return; vulZet(id, e.target.value); });
$('#vul').addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); openVul(false); return; } if (e.key !== 'Enter' || !e.target.dataset.vul) return; e.preventDefault(); vulZet(e.target.dataset.vul, e.target.value); renderVul(); $('#vulList li.warn input[data-vul]')?.focus(); });
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#vul').hidden) { e.preventDefault(); e.stopImmediatePropagation(); openVul(false); } }, true);
setInterval(vulBadge, 2000);
function renderChk() {
  const C = checks(), sm = chkSummary(C);
  const h = C.map((c, k) => `<li class="${c.st}"><i>${c.st === 'ok' ? '✓' : '!'}</i><b>${esc(c.t)}</b><span>${esc(c.d)}</span>${c.a ? `<button data-chk="${c.a[1]}">${esc(c.a[0])}</button>` : '<em></em>'}</li>`).join('');
  if (h !== chkLast) { $('#chkList').innerHTML = h; chkLast = h; }
  const s2 = $('#chkSum'); s2.textContent = sm.txt; s2.className = `chksum ${sm.st}`;
  const r = showText(); $('#chkShowTxt').textContent = r ? showText(true) : 'Nog niet begonnen';
}
function chkBadge() {
  const sm = chkSummary(checks()), b = $('#chkBtn');
  b.className = `tbtn chk ${sm.st}`; b.textContent = sm.st === 'ok' ? '✓ KLAAR' : sm.bad ? `CHECK · ${sm.bad}` : `CHECK · ${sm.warn}`;
  b.title = `Startcontrole: ${sm.txt.toLowerCase()}. Klik voor details.`;
}
function openChk(on) {
  $('#chk').hidden = !on;
  if (on) { storeCheck(); chkLast = ''; $('#chkEnd').value = SHOW.end || ''; $('#chkTgt').value = S.zaal.tgt || ''; $('#chkDoors').value = SHOW.doors ?? 30; renderChk(); renderStest(); }
}
$('#chkBtn').addEventListener('click', () => openChk(true));
$('#chkWiz').addEventListener('click', () => { openChk(false); openWiz(true); });
$('#showClk').addEventListener('click', () => openChk(true));
$('#chkClose').addEventListener('click', () => openChk(false));
$('#chk').addEventListener('click', (e) => {
  if (e.target.id === 'chk') { openChk(false); return; }
  const k = e.target.closest('[data-chk]')?.dataset.chk; if (!k) return;
  const tab = (t) => { $(`.tab[data-tab="${t}"]`)?.click(); openChk(false); };
  if (k === 'wake') keepAwake().then(() => renderChk());
  if (k === 'bw') { if (S.zaal.bw === '0') S.zaal.bw = '1'; else { const j = BW_FB.findIndex(([q]) => q === bwFb()); S.zaal.bwfb = BW_FB[(j + 1) % BW_FB.length][0]; } save(); }
  if (k === 'dnd') { try { localStorage.setItem('regiebank-dnd', new Date().toDateString()); } catch (er) { /* */ } }
  if (k === 'clk') clkCheck().then(() => { chkLast = ''; renderChk(); });
  else if (k === 'win') openWin(regieWeg() ? 'zaal' : undefined);
  else if (k === 'vul') { openChk(false); openVul(true); }
  else if (k === 'vast') { openChk(false); vastOpen(true); }
  else if (k === 'bk') exportShow();
  else if (k === 'soep') { openChk(false); soepOpen(true); }
  else if (k === 'inputs') tab('inputs');
  else if (k === 'audio') tab('audio');
  else if (k === 'pad') { openChk(false); if (regieWeg()) zakShow(true); else showPadHint(true); }
  else if (k === 'offpair') { openChk(false); offOpen(); }
  else if (k === 'gdpin') gdPinAll();
  else if (k === 'db0') dbGo(0, 'force');
  else if (k === 'panic') panic();
  else if (k === 'ftb') { if (S.ftb.on) act('ftb'); }
  else if (k === 'probe') { openChk(false); probeer(); }
  else if (k === 'test') testCard(!live.test);
  else if (k === 'pin') { openChk(false); fourEyes('Code van de regie wijzigen', () => pinAsk('Huidige code', 'Eerst je huidige code, daarna kies je een nieuwe.', () => pinSet(null))); }
  setTimeout(renderChk, 300);
});
$('#chkEnd').addEventListener('change', (e) => { const v = e.target.value.trim().replace(':', '.'); SHOW.end = /^\d{1,2}\.\d{2}$/.test(v) ? v : ''; e.target.value = SHOW.end; showSave(); showTick(); });
$('#chkTgt').addEventListener('change', (e) => { const v = e.target.value.trim().replace('.', ':'); if (/^\d{1,2}:\d{2}$/.test(v)) { S.zaal.tgt = v; save(); if (paneOn('keys')) renderKeysPane(); } e.target.value = S.zaal.tgt || ''; showLastHtml = ''; showTick(); sendTally(true); });
$('#chkDoors').addEventListener('change', (e) => { ctlExtra('doors', e.target.value); e.target.value = SHOW.doors; sendTally(true); });
$('#chkStart').addEventListener('click', () => { SHOW.start = Date.now(); SHOW.marks = { [DB_.idx]: SHOW.start }; showSave(); showTick(); renderChk(); });
/* Esc sluit eerst dit venster (en zet dan niet per ongeluk de noodknop aan) */
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && (!$('#dbEd').hidden || !$('#wiz').hidden)) { e.preventDefault(); e.stopImmediatePropagation(); openDbEd(false); openWiz(false); } }, true);
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#chk').hidden) { e.preventDefault(); e.stopImmediatePropagation(); openChk(false); } }, true);
setInterval(chkBadge, 2000);


/* ================= wat staat er op de tv: mini-monitor van de echte uitgangen ================= */
function outStatus(o) {
  const w = o.win; let fs = false, other = null;
  try { fs = !!(w.document.fullscreenElement || w.document.webkitFullscreenElement); } catch (e) { /* */ }
  try { const sx = w.screenX + w.outerWidth / 2, L = window.screen.availLeft ?? 0; const sy = w.screenY + w.outerHeight / 2, T = window.screen.availTop ?? 0; other = sx < L || sx > L + window.screen.width || sy < T - 40 || sy > T + window.screen.height; } catch (e) { /* */ }
  return { fs, other, label: o.zaal ? 'ZAAL-TV' : o.mv ? 'MULTIVIEW' : 'TV-BEELD' };
}
function renderOutMon() {
  const box = $('#outMon'); if (!box) return;
  const outs = (live.outs || []).filter((o) => !o.win.closed);
  if (!outs.length) { if (!box.hidden) { box.hidden = true; box.innerHTML = ''; } return; }
  box.hidden = false;
  if (box.childElementCount !== outs.length) {
    box.innerHTML = outs.map((o, k) => `<div class="om" data-om="${k}" title="Dit staat nu echt in het uitgangsvenster. Klik om dat venster naar voren te halen."><canvas width="192" height="108"></canvas><span></span></div>`).join('');
  }
  outs.forEach((o, k) => {
    const d = box.children[k]; if (!d) return;
    const cv = d.querySelector('canvas'), g = cv.getContext('2d');
    try { const c = o.win.document.getElementById('c'); if (c && c.width) g.drawImage(c, 0, 0, cv.width, cv.height); } catch (e) { g.fillStyle = '#300'; g.fillRect(0, 0, cv.width, cv.height); }
    const st = outStatus(o), sp = d.querySelector('span');
    const bad = !st.fs || st.other === false;
    const t = `${st.label} · ${st.other === false ? 'OP DIT SCHERM' : st.other ? 'OP DE TV' : ''}${st.fs ? ' · VOL' : ' · NIET VOL'}`;
    if (sp.textContent !== t) sp.textContent = t;
    d.classList.toggle('warn', bad);
  });
}
setInterval(renderOutMon, 500);
document.addEventListener('click', (e) => {
  const om = e.target.closest?.('[data-om]'); if (!om) return;
  const o = (live.outs || []).filter((x) => !x.win.closed)[+om.dataset.om]; try { o?.win.focus(); } catch (er) { /* */ }
});

/* ================= vergrendelen tegen per ongeluk klikken ================= */
function setLock(on) {
  live.locked = on; document.body.classList.toggle('locked', on);
  const b = $('#lockBtn'); b.textContent = on ? '🔒 OP SLOT' : '🔓'; b.classList.toggle('on', on);
  b.title = on ? (live.pin ? 'Regie staat op slot. Klik hier en tik de code om te ontgrendelen. De noodknop en de iPad werken gewoon.' : 'Regie staat op slot. Houd deze knop 1 seconde ingedrukt om te ontgrendelen. De noodknop en de iPad werken gewoon.') : 'Regie op slot zetten (tegen per ongeluk klikken)';
  $('#lockOv').hidden = !on;
}
{
  const b = $('#lockBtn'); let holdT = 0;
  const cancel = () => { clearTimeout(holdT); b.classList.remove('hold'); };
  b.addEventListener('pointerdown', (e) => {
    if (!live.locked || live.pin) return;
    e.preventDefault(); b.classList.add('hold');
    holdT = setTimeout(() => { b.classList.remove('hold'); setLock(false); b.dataset.just = '1'; setTimeout(() => { delete b.dataset.just; }, 600); toast('Regie ontgrendeld'); }, 1000);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => b.addEventListener(ev, cancel));
  b.addEventListener('click', () => { if (live.locked && live.pin) { pinAsk('Regie ontgrendelen', 'Tik de code om de regie van het slot te halen.', () => { setLock(false); toast('Regie ontgrendeld'); }); return; } if (!live.locked && !b.dataset.just) { setLock(true); toast(live.pin ? 'Regie op slot. Ontgrendelen: klik op 🔒 en tik de code' : 'Regie op slot. Ontgrendelen: houd 🔒 1 seconde ingedrukt'); } });
  let lastWarn = 0;
  const warn = () => { if (Date.now() - lastWarn > 2500) { lastWarn = Date.now(); toast(live.pin ? 'Regie staat op slot: klik op 🔒 en tik de code' : 'Regie staat op slot: houd 🔒 1 seconde ingedrukt om te ontgrendelen'); } };
  $('#lockOv').addEventListener('pointerdown', (e) => { e.preventDefault(); warn(); });
  window.addEventListener('keydown', (e) => {
    if (!live.locked || e.key === 'Escape' || ['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;
    if (!$('#chk').hidden || !$('#vul').hidden || !$('#ask').hidden || window.RBPin?.open()) return;
    e.preventDefault(); e.stopImmediatePropagation(); warn();
  }, true);
}

/* ================= werkt het zonder internet? ================= */
async function offlineReport() {
  const R = [], add = (st, t, d) => R.push({ st, t, d });
  let core = [], have = 0, fonts = 0;
  try {
    const txt = await (await fetch('sw.js', { cache: 'no-store' })).text(), m = /const CORE = \[([\s\S]*?)\];/.exec(txt);
    core = m ? [...m[1].matchAll(/'([^']+)'/g)].map((x) => new URL(x[1], location.href).href) : [];
    const cn = (/const CACHE = '([^']+)'/.exec(txt) || [])[1], c = cn && await caches.open(cn);
    if (c) { for (const u of core) if (await c.match(u, { ignoreVary: true })) have++; for (const u of core) if (/\/fonts\//.test(u) && await c.match(u, { ignoreVary: true })) fonts++; }
  } catch (e) { /* */ }
  const sw = !!navigator.serviceWorker?.controller;
  add(sw && core.length && have === core.length ? 'ok' : sw && have >= core.length - 2 ? 'warn' : 'bad', 'Regie start zonder internet', !sw ? 'Offline-opslag nog niet actief: herlaad de regie één keer' : `${have} van ${core.length} bestanden staan op deze Mac`);
  add(fonts ? 'ok' : 'warn', 'Lettertypes', fonts ? 'Opgeslagen op deze Mac' : 'Nog niet opgeslagen: herlaad de regie één keer met internet');
  add('ok', 'Werkt altijd zonder internet', 'Kabel-camera\'s, tv-uitgang (HDMI), zaal-tv, animaties, opnemen, draaiboek, noodknop, video\'s en de intro');
  add('warn', 'iPhone-camera\'s en iPad', 'Hebben internet nodig om te verbinden. Al verbonden? Dan blijven ze meestal werken zolang de wifi in de zaal aan blijft. Koppel ze dus vóór de show');
  add('warn', 'Zakbediening op je telefoon', 'Heeft internet nodig (wifi of 4G op de telefoon). Zonder internet: gewoon spatie of → op de Mac');
  add('warn', 'Draaiboek-meeluisteren', 'De spraakherkenning van Chrome heeft internet nodig; zonder internet gewoon met › of de iPad verder');
  if (S.stream?.url) add('bad', 'Livestream', 'Stopt zonder internet; de opname op de Mac loopt gewoon door');
  return R;
}
$('#chkOffBtn').addEventListener('click', async () => {
  const b = $('#chkOffBtn'); b.disabled = true; b.textContent = 'Bezig met testen…';
  const R = await offlineReport();
  $('#chkOff').innerHTML = R.map((c) => `<li class="${c.st}"><i>${c.st === 'ok' ? '✓' : '!'}</i><b>${esc(c.t)}</b><span>${esc(c.d)}</span><em></em></li>`).join('');
  b.disabled = false; b.textContent = 'Opnieuw testen';
});

/* ================= donkere regiestand ================= */
function setDark(on) { document.body.classList.toggle('dark', on); $('#darkBtn').classList.toggle('on', on); try { localStorage.setItem('regiebank-dark', on ? '1' : ''); } catch (e) { /* */ } }
$('#darkBtn').addEventListener('click', () => { const on = !document.body.classList.contains('dark'); setDark(on); toast(on ? 'Donkere regiestand aan' : 'Donkere regiestand uit'); });
try { setDark(!!localStorage.getItem('regiebank-dark')); } catch (e) { /* */ }

/* ================= gevaarlijke knoppen: even vasthouden ================= */
function dangerNeed(a) { return a === 'ftb' ? !S.ftb.on : a === 'rec' ? !!live.recorder : a === 'showreset' ? !!SHOW.start : false; }
const DANGER_TXT = { ftb: 'ALLES ZWART', rec: 'OPNAME STOPPEN', showreset: 'SHOWKLOK WISSEN' };
function holdify(el, a, run, ms = 700) {
  if (!el) return;
  let t = 0, done = false;
  const stop = () => { clearTimeout(t); el.classList.remove('holding'); };
  el.addEventListener('pointerdown', () => {
    done = false; if (!dangerNeed(a)) return;
    el.style.setProperty('--hold', ms + 'ms'); el.classList.add('holding');
    t = setTimeout(() => { done = true; stop(); run(); }, ms);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => el.addEventListener(ev, stop));
  el.addEventListener('click', (e) => {
    if (done) { done = false; return; }
    if (!dangerNeed(a)) { run(); return; }
    toast(`${DANGER_TXT[a]}: houd de knop even ingedrukt (veiligheid)`);
  });
}
holdify($('#ftbBtn'), 'ftb', () => act('ftb'));
holdify($('#recBtn'), 'rec', () => act('rec'));
holdify($('#chkReset'), 'showreset', () => fourEyes('Showklok wissen', () => { SHOW.start = 0; SHOW.marks = {}; showSave(); showLastHtml = ''; showTick(); renderChk(); toast('Showklok gewist'); }));
/* via het toetsenbord: twee keer drukken */
function kbTwice(a) {
  if (!dangerNeed(a)) return true;
  if (live.kb2 === a && Date.now() - live.kb2t < 1500) { live.kb2 = ''; return true; }
  live.kb2 = a; live.kb2t = Date.now(); toast(`${DANGER_TXT[a]}? Druk nog een keer om te bevestigen`); return false;
}

/* ================= zoeken (⌘K of /) ================= */
const SR_ = { open: false, sel: 0, list: [] };
function srcItems() {
  const L = [], add = (g, t, run, hint = '') => L.push({ g, t, run, hint });
  S.inputs.forEach((x, i) => add('Ingang', `${i + 1} ${x.name}`, (sh) => act(sh ? 'pgm' : 'pvw', i), '↵ preview · ⇧↵ programma'));
  [['bars', 'Testbeeld (BARS)'], ['black', 'Zwart (BLK)'], ['ss', 'SuperSource'], ['rpl', 'Replay']].forEach(([v, n]) => add('Ingang', n, (sh) => act(sh ? 'pgm' : 'pvw', v), '↵ preview · ⇧↵ programma'));
  DRAAIBOEK.forEach((d, k) => add('Draaiboek', `${k + 1}. ${d.t}`, () => dbGo(k, 'force'), d.n || ''));
  (window.ZaalAnim?.SCENES || []).forEach(([k, n]) => add('Zaal-tv', n, () => zaalGo(k), 'start op de zaal-tv'));
  [['key', 'Key 1'], ['dsk1', 'Naambalk'], ['dsk2', 'Logo'], ['ticker', 'Lichtkrant / tekst'], ['pres', 'Dia / presentatie'], ['count', 'Aftelklok'], ['brb', 'Pauzescherm']].forEach(([k, n]) => add('Graphics', n, () => act(S[k].on ? 'off' : 'on', k), S[k].on ? 'staat AAN · ↵ uit' : '↵ aan'));
  (S.dsk1.people || []).forEach((p, i) => add('Presentator', `${p.name || '(leeg)'}${p.sub ? ' · ' + p.sub : ''}`, (sh) => { act('person', i); if (sh && !S.dsk1.on) act('on', 'dsk1'); }, '↵ kiezen · ⇧↵ meteen live'));
  S.macros.forEach((m, i) => { if (m.steps.length) add('Macro', `M${i + 1} ${m.name}`, () => runMacro(i)); });
  scenes.forEach((s) => add('Scène', s.name, () => act('scene', s.name)));
  [['inputs', 'Ingangen'], ['audio', 'Audio'], ['keys', 'Graphics'], ['macros', "Macro's"], ['scenes', 'Scènes'], ['dir', 'Regie'], ['out', 'Uitvoer'], ['kb', 'Toetsen']].forEach(([t, n]) => add('Tabblad', n, () => $(`.tab[data-tab="${t}"]`)?.click()));
  add('Regie', 'Startcontrole (CHECK)', () => openChk(true));
  add('Regie', 'Aansluit-hulp (stap voor stap aansluiten)', () => openWiz(true));
  add('Regie', 'Draaiboek aanpassen', () => openDbEd(true));
  add('Zaal-tv', 'Alle teksten aanpassen', () => openTxEd(true, S.zaal.scene));
  add('Regie', 'Tv-venster openen', () => openWin());
  add('Regie', 'Testbeeld + piep', () => testCard(!live.test));
  add('Regie', 'Donkere regiestand', () => setDark(!document.body.classList.contains('dark')));
  add('Regie', 'Regie op slot', () => setLock(true));
  add('Regie', 'NOODKNOP: logo op alles', () => act('panic'));
  add('Regie', 'Aftelklok start', () => { countStart(); sendTally(true); });
  add('Regie', 'Aftelklok pauze', () => { countPause(); sendTally(true); });
  if (regieWeg()) return L.filter((q) => ['Draaiboek', 'Zaal-tv'].includes(q.g) || /^(Startcontrole|Draaiboek aanpassen|Donkere|Regie op slot|NOODKNOP)/.test(q.t));
  return L;
}
const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
function srFilter() {
  const q = norm($('#srIn').value).split(/\s+/).filter(Boolean), all = srcItems();
  SR_.list = (q.length ? all.filter((it) => { const h = norm(it.g + ' ' + it.t); return q.every((w) => h.includes(w)); }) : all).slice(0, 40);
  SR_.sel = Math.min(SR_.sel, Math.max(0, SR_.list.length - 1));
  $('#srList').innerHTML = SR_.list.length ? SR_.list.map((it, k) => `<li data-k="${k}" class="${k === SR_.sel ? 'sel' : ''}"><i>${esc(it.g)}</i><b>${esc(it.t)}</b><span>${esc(it.hint)}</span></li>`).join('') : '<li class="none">Niets gevonden</li>';
  $('#srList .sel')?.scrollIntoView({ block: 'nearest' });
}
function srOpen(on) {
  SR_.open = on; $('#sr').hidden = !on;
  if (on) { $('#srIn').value = ''; SR_.sel = 0; srFilter(); setTimeout(() => $('#srIn').focus(), 0); } else $('#srIn').blur();
}
function srRun(k, sh) { const it = SR_.list[k]; if (!it) return; srOpen(false); it.run(sh); toast(`${it.g}: ${it.t}`); sendTally(true); }
$('#srBtn').addEventListener('click', () => srOpen(true));
$('#srIn').addEventListener('input', () => { SR_.sel = 0; srFilter(); });
$('#srList').addEventListener('click', (e) => { const li = e.target.closest('li[data-k]'); if (li) srRun(+li.dataset.k, e.shiftKey); });
$('#sr').addEventListener('pointerdown', (e) => { if (e.target.id === 'sr') srOpen(false); });
window.addEventListener('keydown', (e) => {
  if (!SR_.open) {
    if (live.locked || e.target.matches?.('input, select, textarea') || !$('#chk').hidden || !$('#vul').hidden || !$('#ask').hidden) return;
    if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey) || e.key === '/' && !e.metaKey && !e.ctrlKey) { e.preventDefault(); e.stopImmediatePropagation(); srOpen(true); }
    return;
  }
  /* zolang het zoekvenster open is: geen sneltoetsen (Esc sluit alleen het venster, geen noodknop) */
  e.stopImmediatePropagation();
  if (e.key === 'Escape') { e.preventDefault(); srOpen(false); }
  else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const n = SR_.list.length; if (n) { SR_.sel = (SR_.sel + (e.key === 'ArrowDown' ? 1 : n - 1)) % n; srFilter(); } }
  else if (e.key === 'Enter') { e.preventDefault(); srRun(SR_.sel, e.shiftKey); }
}, true);

/* ================= verder waar je was (na herladen of een crash) ================= */
const SESS_KEY = 'regiebank-sess';
function sessSave() {
  if (!$('#splash').hidden || window.__rbNoSave) return;
  const d = {
    t: Date.now(), keys: KEYERS.filter((k) => k !== 'zaal' && S[k].on), ftb: !!S.ftb.on, mic: !!S.audio.mic.on, rec: !!live.recorder, lock: !!live.locked,
    outs: (live.outs || []).filter((o) => !o.win.closed).map((o) => (o.mv ? 'mv' : o.zaal ? 'zaal' : 'pgm')),
    count: { running: S.count.running, end: S.count.end, remain: S.count.remain }, listen: !!DB_.listen,
  };
  try { localStorage.setItem(SESS_KEY, JSON.stringify(d)); } catch (e) { /* */ }
}
setInterval(sessSave, 2000);
window.addEventListener('pagehide', sessSave);
const SESS = (() => { try { const d = JSON.parse(localStorage.getItem(SESS_KEY) || 'null'); return d && Date.now() - d.t < 3 * 3600e3 ? d : null; } catch (e) { return null; } })();
if (SESS) {
  const bits = [];
  if (SESS.outs.length) bits.push(SESS.outs.length > 1 ? `${SESS.outs.length} tv-vensters` : 'tv-venster');
  if (SESS.keys.length) bits.push(`${SESS.keys.length} graphic${SESS.keys.length > 1 ? 's' : ''} aan`);
  if (SESS.rec) bits.push('opname');
  if (SESS.mic) bits.push('microfoon');
  if (SESS.count.running) bits.push('aftelklok');
  if (SESS.ftb) bits.push('zwart (FTB)');
  bits.push(`draaiboek ${DB_.idx + 1}. ${DRAAIBOEK[DB_.idx]?.t || ''}`);
  $('#startBtn').textContent = 'Verder waar je was';
  $('#resumeTxt').textContent = `Laatst bezig om ${new Date(SESS.t).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })}: ${bits.join(' · ')}`;
  $('#resumeBox').hidden = false;
}
$('#freshBtn')?.addEventListener('click', () => { try { localStorage.removeItem(SESS_KEY); } catch (e) { /* */ } live.sessSkip = true; $('#startBtn').click(); });
/* uitgevoerd bij de Start-klik (een klik is nodig voor vensters, geluid en camera's) */
function sessOpenWins() { if (!SESS || live.sessSkip || !SESS.outs?.length) { if (window.screen.isExtended && !live.scrD) extScreen('zaal'); return; } [...new Set(SESS.outs)].forEach((k) => openWin(k === 'pgm' ? undefined : k)); }
function sessRestore() {
  if (!SESS || live.sessSkip) return;
  const d = SESS;
  d.keys.forEach((k) => { if (KEYERS.includes(k) && !S[k].on) act('on', k); });
  if (d.count.running && d.count.end > Date.now()) Object.assign(S.count, { running: true, end: d.count.end });
  else if (!d.count.running && d.count.remain >= 0) S.count.remain = d.count.remain;
  if (d.mic && !S.audio.mic.on) setMic(true);
  if (d.ftb && !S.ftb.on) act('ftb');
  if (d.lock) setLock(true);
  if (d.rec && !live.recorder) setTimeout(() => { if (!live.recorder) { act('rec'); toast('Opname loopt weer (nieuw bestand; het vorige is bewaard)'); } }, 2500);
  toast('Verder waar je was ✓');
  sendTally(true);
}

/* ================= live beeld voor de iPad ================= */
/* 1) echte live video (WebRTC, rechtstreeks over de wifi, ±25 beelden/s): programma en preview naast elkaar in één klein beeld
   2) reserve als video niet lukt: losse foto's via internet (±4 per seconde) */
const TW = 384, TH = 216;
const thC = mk(TW, TH), thX = thC.getContext('2d'), thC2 = mk(TW, TH), thX2 = thC2.getContext('2d');
const thV = mk(TW * 2, TH), thVX = thV.getContext('2d');
live.thPcs = {};
let thLast = 0;
function drawThumbs(xp, xv, ox) {
  drawPgmTo(xp, TW, TH);
  const pc = live.fromGL && mv.width && mvLayout.find((c) => c.id === 'pvw');
  if (ox) xv.save(), xv.translate(ox, 0);
  if (pc) xv.drawImage(glC, pc.x, H + pc.y, pc.w, pc.h, 0, 0, TW, TH);
  else if (!live.fromGL) xv.drawImage(pvwC, 0, 0, TW, TH);
  else compose(xv, TW, TH, curT, false);
  if (ox) xv.restore();
}
function sendThumbs(now) {
  const want = live.thumbWant && Date.now() - live.thumbWant < 12000;
  const ids = Object.keys(live.thPcs);
  if (ids.length) {
    /* video-beeld elke frame bijwerken (programma links, preview rechts) */
    try { drawThumbs(thVX, thVX, TW); } catch (e) { /* */ }
    ids.forEach((id) => { const t = live.thPcs[id]; if (Date.now() - t.seen > 15000 || ['failed', 'closed'].includes(t.pc.connectionState)) thStop(id); });
  }
  if (!want || live.thumbVid || now - thLast < 250 || (!live.sig && !live.bc)) return;
  thLast = now;
  try {
    drawThumbs(thX, thX2, 0);
    const msg = { type: 'thumb', p: thC.toDataURL('image/jpeg', 0.45), v: thC2.toDataURL('image/jpeg', 0.45) };
    live.sig?.send(msg); try { live.bc?.postMessage(msg); } catch (e) { /* */ } lnBroadcast(JSON.stringify(msg));
  } catch (e) { /* */ }
}
function thSend(t, msg) { if (t.bc) { try { live.bc?.postMessage(msg); } catch (e) { /* */ } } else if (!lnSend(msg.to, msg)) live.sig?.send(msg); }
function thStop(id) { const t = live.thPcs[id]; if (!t) return; delete live.thPcs[id]; try { t.pc.close(); } catch (e) { /* */ } }
async function thStart(id, bc) {
  thStop(id);
  if (!window.RTCPeerConnection || !thV.captureStream) return;
  if (!bc) await RBSignal.unlockIce();
  const pc = new RTCPeerConnection({ iceServers: bc ? [] : iceServers() });
  const stream = thV.captureStream(25);
  stream.getVideoTracks().forEach((tr) => { try { tr.contentHint = 'motion'; } catch (e) { /* */ } pc.addTrack(tr, stream); });
  RBSignal.preferH264(pc);
  try { const s = pc.getSenders()[0], p = s.getParameters(); p.encodings = p.encodings?.length ? p.encodings : [{}]; Object.assign(p.encodings[0], { maxBitrate: 1500e3, maxFramerate: 25 }); p.degradationPreference = 'maintain-framerate'; await s.setParameters(p).catch(() => {}); } catch (e) { /* */ }
  const t = { pc, bc, oid: RBSignal.rid(6), t: Date.now(), seen: Date.now(), ready: false, pending: [] };
  live.thPcs[id] = t;
  pc.onicecandidate = (e) => { if (e.candidate && live.thPcs[id] === t) thSend(t, { type: 'thice', to: id, oid: t.oid, cand: e.candidate.toJSON() }); };
  await pc.setLocalDescription(await pc.createOffer());
  await gather(pc, bc ? 300 : 1500);
  if (live.thPcs[id] !== t) return;
  thSend(t, { type: 'thoff', to: id, oid: t.oid, sdp: pc.localDescription.sdp, ice: bc ? [] : iceServers() });
}
/* berichten van de iPad hierover (komen via handleCtl, dus alleen van een toegestane iPad met de juiste code) */
function thCtl(m) {
  const id = m.from, t = live.thPcs[id];
  if (m.a === 'ping' && m.thumbs) {
    live.thumbVid = !!m.vid;
    if (t) t.seen = Date.now();
    const stale = t && !m.vid && Date.now() - t.t > 9000;
    if ((!t || stale) && m.rtc) thStart(id, !!m._bc);
    return false;
  }
  if (m.a === 'thans' && t && m.v && m.v.oid === t.oid && !t.ready) {
    t.ready = true;
    t.pc.setRemoteDescription({ type: 'answer', sdp: String(m.v.sdp || '') }).then(async () => { for (const c of t.pending) { try { await t.pc.addIceCandidate(c); } catch (e) { /* */ } } }).catch(() => thStop(id));
    return true;
  }
  if (m.a === 'thice' && t && m.v && m.v.oid === t.oid) { if (t.ready) t.pc.addIceCandidate(m.v.cand).catch(() => {}); else t.pending.push(m.v.cand); return true; }
  return m.a === 'thans' || m.a === 'thice';
}

/* ================= autocue: tekst voor de presentator, per act uit het draaiboek ================= */
const PR = Object.assign({ texts: {}, wpm: 140, size: 0.09, mirror: false, follow: true }, (() => { try { return JSON.parse(localStorage.getItem('regiebank-prompt') || '{}'); } catch (e) { return {}; } })());
live.pr = { i: DB_.idx, run: false, base: 0, t: 0 };
const prSave = () => { try { localStorage.setItem('regiebank-prompt', JSON.stringify(PR)); } catch (e) { toast('Autocue-tekst kon niet bewaard worden (opslag vol)'); } };
const prText = (i = live.pr.i) => String(PR.texts[i] || '');
function prPos() {
  const P = live.pr, n = prText().length;
  return Math.max(0, Math.min(n, P.base + (P.run ? RBPrompt.cps(PR.wpm) * (Date.now() - P.t) / 1000 : 0)));
}
function prSet(pos, run) { const P = live.pr; P.base = Math.max(0, Math.min(prText().length, pos)); P.t = Date.now(); P.run = !!run; prPush(); }
function prSwitch(i) { live.pr.i = clamp(i | 0, 0, DRAAIBOEK.length - 1); prSet(0, false); }
function prState() {
  const i = live.pr.i;
  return { i, title: DRAAIBOEK[i]?.t || '', txt: prText(i).slice(0, 12000), pos: Math.round(prPos() * 10) / 10, run: live.pr.run, wpm: PR.wpm, size: PR.size, mirror: PR.mirror, voice: !!live.prVoice, at: Date.now() };
}
let prBc = null; try { prBc = new BroadcastChannel('regiebank-prompt'); prBc.onmessage = (e) => { if (e.data?.type === 'ctl') prCtl(String(e.data.v)); else if (e.data?.type === 'hello') prPush(); }; } catch (e) { /* */ }
function prPush() { try { prBc?.postMessage({ type: 'state', ...prState() }); } catch (e) { /* */ } sendTally(true); if (paneOn('keys')) prCardSync(); }
setInterval(() => { try { prBc?.postMessage({ type: 'state', ...prState() }); } catch (e) { /* */ } }, 1000);
function prCtl(v) {
  const P = live.pr, cps = RBPrompt.cps(PR.wpm);
  if (v === 'play') { const p = prPos(); prSet(p >= prText().length - 1 ? 0 : p, !P.run); }
  else if (v === 'top') prSet(0, false);
  else if (v === 'back') prSet(prPos() - cps * 10, P.run);
  else if (v === 'fwd') prSet(prPos() + cps * 10, P.run);
  else if (v.startsWith('seek:')) prSet(+v.slice(5) || 0, P.run);
  else if (v === 'faster' || v === 'slower') { const p = prPos(); PR.wpm = clamp(PR.wpm + (v === 'faster' ? 10 : -10), 40, 300); prSave(); prSet(p, P.run); }
  else if (v === 'bigger' || v === 'smaller') { PR.size = clamp(Math.round((PR.size + (v === 'bigger' ? 0.01 : -0.01)) * 100) / 100, 0.04, 0.2); prSave(); prPush(); }
  else if (v === 'mirror') { PR.mirror = !PR.mirror; prSave(); prPush(); }
  else if (v === 'follow') { PR.follow = !PR.follow; prSave(); if (PR.follow) prSwitch(DB_.idx); else prPush(); }
  else if (v === 'next' || v === 'prev') prSwitch(live.pr.i + (v === 'next' ? 1 : -1));
  else if (v === 'win') prWin();
  else if (v === 'voice') {
    if (!SR) { toast('Stem volgen werkt niet in deze browser (gebruik Chrome of Safari op de regie-laptop)'); return; }
    PR.voice = live.prVoice = !live.prVoice; prSave(); if (live.prVoice) prSet(prPos(), false);
    srEnsure(live.prVoice ? 'Autocue volgt de stem van de presentator (microfoon van de regie-laptop)' : ''); prPush();
    if (paneOn('keys')) renderKeysPane();
  }
  if (paneOn('keys') && ['follow', 'mirror', 'next', 'prev'].includes(v)) renderKeysPane();
}
/* autocue volgt de stem: de laatst gehoorde woorden zoeken in de tekst vlak rond de leesregel */
live.prVoice = false; /* autocue is uitgezet */
let prWc = { txt: null, w: [] };
function prWordList() {
  const t = prText(); if (prWc.txt === t) return prWc.w;
  const w = []; const re = /\S+/g; let m;
  while ((m = re.exec(t))) { const n = dbNorm(m[0]).trim().replace(/ /g, ''); w.push({ n, c: m.index, e: m.index + m[0].length }); }
  prWc = { txt: t, w }; return w;
}
const prEq = (a, b) => !!a && !!b && (a === b || (a.length >= 4 && b.length >= 4 && dbLev(a, b) <= 1) || (a.length >= 7 && dbLev(a, b) <= 2));
function prHear(txt, alt) {
  const W = prWordList(); if (!W.length) return;
  const H0 = dbNorm(txt).trim().split(' ').filter(Boolean).slice(-7); if (!H0.length) return;
  const pos = prPos(); let ci = W.findIndex((w) => w.e > pos); if (ci < 0) ci = W.length - 1;
  /* varianten: zoals gehoord, laatste twee woorden aan elkaar ("dans groep" = "dansgroep"), of het laatste (half verstane) woord weglaten */
  const vars = [H0];
  if (H0.length >= 2) vars.push([...H0.slice(0, -2), H0[H0.length - 2] + H0[H0.length - 1]]);
  if (H0.length >= 3) vars.push(H0.slice(0, -1));
  if (H0.length >= 4) vars.push(H0.slice(0, -2));
  for (const H of vars) { const r = prFind(W, H, ci); if (r) { const np = W[r].e + 1; if (Math.abs(np - pos) >= 1) { live.prHeardT = Date.now(); prSet(np, false); } return; } }
}
function prFind(W, H, ci) {
  let best = -1, bs = 0;
  for (let j = Math.max(0, ci - 4); j <= Math.min(W.length - 1, ci + 30); j++) {
    if (!prEq(H[H.length - 1], W[j].n)) continue;
    /* hoeveel van de woorden daarvoor kloppen ook (in volgorde, een woord overslaan mag) */
    let sc = 1, wk = j - 1;
    for (let h = H.length - 2; h >= 0 && wk >= 0; h--) { for (let d = 0; d < 3 && wk - d >= 0; d++) if (prEq(H[h], W[wk - d].n)) { sc++; wk = wk - d - 1; break; } }
    if (sc > bs || (sc === bs && Math.abs(j - ci) < Math.abs(best - ci))) { bs = sc; best = j; }
  }
  if (best < 0) return null;
  const ok = bs >= 2 || (W[best].n.length >= 6 && best - ci <= 6 && best >= ci - 1);
  return ok ? best : null;
}

if (live.prVoice) setTimeout(() => srEnsure(''), 1500);
/* einde van de tekst: stoppen */
setInterval(() => { if (live.pr.run && prPos() >= prText().length) prSet(prText().length, false); }, 250);
async function prWin() {
  const sc = await extScreen(), ext = sc.ext;
  const feat = ext ? `popup,left=${ext.availLeft},top=${ext.availTop},width=${ext.availWidth},height=${ext.availHeight}` : 'popup,width=1100,height=700';
  const w = window.open('prompter.html', 'regiebank-autocue', feat);
  if (!w) { toast('Venster geblokkeerd: sta pop-ups toe voor deze site'); return; }
  toast(ext ? `Autocue staat op ${ext.label || 'het tweede scherm'}: klik erin voor schermvullend` : 'Autocue-venster open: sleep het naar het scherm bij de presentator en klik erin voor schermvullend');
}
function promptCard() {
  const i = live.pr.i, P = live.pr;
  return `<div class="card" data-g="prompt"><h3>Autocue</h3>
    <div class="row"><label>Act</label><select data-pri>${DRAAIBOEK.map((x, k) => `<option value="${k}" ${k === i ? 'selected' : ''}>${k + 1}. ${esc(x.t)}${PR.texts[k] ? ' ✎' : ''}</option>`).join('')}</select></div>
    <textarea data-prt rows="7" maxlength="12000" placeholder="Tekst voor de presentator bij deze act. Typ of plak hier; wordt meteen bewaard.">${esc(prText(i))}</textarea>
    <div id="prPrev" class="prprev"></div>
    <div class="row"><button class="sbtn ${P.run ? 'on' : ''}" data-pr="play" id="prPlay">${P.run ? '❚❚ Pauze' : '▶ Start'}</button><button class="sbtn" data-pr="top">⏮ Begin</button><button class="sbtn" data-pr="back">−10 s</button><button class="sbtn" data-pr="fwd">+10 s</button></div>
    <div class="row"><label>Snelheid</label><button class="sbtn" data-pr="slower">−</button><span class="val" id="prWpm" style="min-width:80px">${PR.wpm} w/min</span><button class="sbtn" data-pr="faster">+</button></div>
    <div class="row"><label>Letters</label><button class="sbtn" data-pr="smaller">A−</button><button class="sbtn" data-pr="bigger">A+</button><button class="sbtn ${PR.mirror ? 'on' : ''}" data-pr="mirror">Spiegelen</button><button class="sbtn ${PR.follow ? 'on' : ''}" data-pr="follow">Volgt draaiboek</button></div>
    <div class="row"><button class="sbtn ${live.prVoice ? 'on' : ''}" data-pr="voice">🎤 Volgt stem</button><span class="note">${live.prVoice ? (live.sr ? 'Luistert mee: de tekst schuift met de presentator mee' : 'Microfoon start…') : 'De tekst schuift mee met wat de presentator zegt (microfoon van deze laptop)'}</span></div>
    <div class="row"><button class="sbtn" data-pr="win">Autocue-scherm openen</button></div>
    <p class="note">Meerdere presentatoren: begin een regel met de naam in HOOFDLETTERS en een dubbele punt, bv. <b>FREDDY:</b> of <b>SOFIE:</b>. Elke naam krijgt een eigen kleur. Eigen scherm voor de presentator: <b>Autocue-scherm openen</b> (tweede scherm of tv) of op een iPad <b>MEER › AUTOCUE</b>. Spiegelen = voor een autocue-glas. "Volgt draaiboek" = bij een nieuwe act komt meteen de tekst van die act klaar. Sneltoetsen: tabblad Toetsen.</p>
  </div>`;
}
/* kleine updates zonder het hele paneel opnieuw te tekenen */
function prCardSync() {
  const b = $('#prPlay'); if (b) { b.classList.toggle('on', live.pr.run); b.textContent = live.pr.run ? '❚❚ Pauze' : '▶ Start'; }
  const w = $('#prWpm'); if (w) w.textContent = `${PR.wpm} w/min`;
}
live.prView = null;
(function prLoop() {
  const el = $('#prPrev');
  if (el) {
    if (!live.prView || live.prView.el !== el) live.prView = { el, v: RBPrompt(el) };
    live.prView.v.setText(prText(), 'Nog geen tekst voor deze act');
    live.prView.v.render(prPos(), PR.size * 1.6, false);
  }
  requestAnimationFrame(prLoop);
})();
keyForm.addEventListener('click', (e) => { const b = e.target.closest('[data-pr]'); if (b) prCtl(b.dataset.pr); });
keyForm.addEventListener('change', (e) => {
  const k = e.target.dataset?.ztr; if (!k) return;
  const m = new Map(String(S.zaal.ztr || '').split(';').filter(Boolean).map((p) => p.split(':')));
  if (e.target.value === 'fade') m.delete(k); else m.set(k, e.target.value);
  S.zaal.ztr = [...m].map((p) => p.join(':')).join(';'); save();
});
keyForm.addEventListener('toggle', (e) => { if (e.target.classList?.contains('ztrbox')) { if (e.target.hasAttribute('data-zn')) live.znOpen = e.target.open; else if (e.target.hasAttribute('data-zx')) live.zxOpen = e.target.open; else if (e.target.hasAttribute('data-zd')) live.zdOpen = e.target.open; else live.ztrOpen = e.target.open; } }, true);
keyForm.addEventListener('input', (e) => { if (e.target.matches?.('[data-zmsens]')) { S.zaal.msens = String(+e.target.value || 0); const o = e.target.nextElementSibling; if (o) o.textContent = `${+e.target.value > 0 ? '+' : ''}${+e.target.value} dB`; clearTimeout(live.msT); live.msT = setTimeout(save, 400); } });
keyForm.addEventListener('change', (e) => { if (e.target.matches?.('[data-zedit]')) { live.zedit = e.target.value; renderKeysPane(); } });
window.addEventListener('regiebank-sfxmute', () => { if (paneOn('keys')) renderKeysPane(); });
/* daarna automatisch: S.zaal.znext = 'scene:volgende:seconden;…' (seconden leeg = standaardduur van die animatie) */
keyForm.addEventListener('change', (e) => {
  const k = e.target.dataset?.zxn || e.target.dataset?.zxs; if (!k) return;
  const lab = e.target.closest('label'), next = lab.querySelector('[data-zxn]').value, sv = lab.querySelector('[data-zxs]').value.trim();
  const m = new Map(String(S.zaal.znext || '').split(';').filter(Boolean).map((p) => { const [a, ...r] = p.split(':'); return [a, r.join(':')]; }));
  if (next && window.ZaalAnim?.SCENES.some(([q]) => q === next)) m.set(k, `${next}:${sv === '' ? '' : Math.max(0, Math.min(3600, +sv || 0))}`); else if (sv !== '') m.set(k, `:${Math.max(0, Math.min(3600, +sv || 0))}`); else if (k === 'kaart' || k === 'live') m.set(k, ''); else m.delete(k);
  S.zaal.znext = [...m].map(([a, b]) => `${a}:${b}`).join(';'); save(); sendTally(true); renderKeysPane();
});
keyForm.addEventListener('click', (e) => { const b = e.target.closest('[data-zhandset]'); if (!b) return; S.zaal.zhand = b.dataset.zhandset; save(); sendTally(true); renderKeysPane(); });
keyForm.addEventListener('change', (e) => { const k = e.target.dataset?.znote; if (!k) return; const v = e.target.value.trim().slice(0, 80); if (v) ZN[k] = v; else delete ZN[k]; znSave(); sendTally(true); renderKeysPane(); });
keyForm.addEventListener('change', (e) => { if (e.target.matches('[data-pri]')) { live.pr.i = +e.target.value; prSet(0, false); renderKeysPane(); } });
let prTxtT = 0;
keyForm.addEventListener('input', (e) => {
  if (!e.target.matches('[data-prt]')) return;
  const i = live.pr.i, v = e.target.value.slice(0, 12000);
  if (v.trim()) PR.texts[i] = v; else delete PR.texts[i];
  clearTimeout(prTxtT); prTxtT = setTimeout(() => { prSave(); prPush(); }, 400);
});

/* ================= vier-ogen: zware acties pas na bevestiging op een tweede apparaat ================= */
const FE = { on: (() => { try { return localStorage.getItem('regiebank-4ogen') !== '0'; } catch (e) { return true; } })() };
const FE_MS = 45000;
live.fe = null;
const padOn = () => Date.now() - (live.padLast || 0) < 12000;
/* run = uitvoeren na akkoord; no = (optioneel) bij weigeren/verlopen */
function fourEyes(label, run, no) {
  if (!FE.on) { run(); return; }
  if (live.fe) { toast('Er wacht al een verzoek op bevestiging'); no && no(); return; }
  if (!padOn()) {
    /* geen iPad verbonden: dan is de code het tweede slot */
    if (live.pin) pinAsk('Vier-ogen', `${label}: er is geen iPad verbonden om mee te bevestigen. Typ je code.`, run);
    else if (confirm(`${label}?\n\nEr is geen iPad verbonden om mee te bevestigen (vier-ogen).`)) run(); else no && no();
    return;
  }
  live.fe = { id: Math.random().toString(36).slice(2, 10), label, run, no, t: Date.now(), from: 'regie' };
  logEv(`Vier-ogen gevraagd: ${label}`); feRender(); sendTally(true);
}
const feWait = (label) => new Promise((res) => fourEyes(label, () => res(true), () => res(false)));
function feAnswer(ok, who) {
  const f = live.fe; if (!f) return;
  live.fe = null; feRender(); sendTally(true);
  if (ok) { logEv(`Vier-ogen bevestigd (${who}): ${f.label}`); toast(`Bevestigd door ${who}: ${f.label}`); f.run(); }
  else { logEv(`Vier-ogen ${who === 'tijd' ? 'verlopen' : 'geweigerd (' + who + ')'}: ${f.label}`); toast(who === 'tijd' ? `Niet bevestigd binnen ${FE_MS / 1000} s: ${f.label} gaat niet door` : `${f.label}: niet bevestigd, gaat niet door`); f.no && f.no(); }
}
function feRender() {
  let el = $('#feBar');
  if (!live.fe) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'feBar'; el.className = 'febar'; el.setAttribute('role', 'alertdialog'); document.body.appendChild(el); }
  const f = live.fe, left = Math.max(0, Math.ceil((FE_MS - (Date.now() - f.t)) / 1000));
  el.innerHTML = f.from === 'regie'
    ? `<b>VIER-OGEN</b><span>${esc(f.label)}</span><em>Bevestig op de iPad, of hier met je code · nog ${left} s</em><div><button class="sbtn red" data-fe="code">Met code op de Mac</button><button class="sbtn" data-fe="0">Annuleren</button></div>`
    : `<b>DE IPAD VRAAGT</b><span>${esc(f.label)}</span><em>Bevestig hier op de regie (vier-ogen) · nog ${left} s</em><div><button class="sbtn red" data-fe="1">Bevestigen</button><button class="sbtn" data-fe="0">Weigeren</button></div>`;
}
document.addEventListener('click', (e) => { const b = e.target.closest('#feBar [data-fe]'); if (!b) return; if (b.dataset.fe === 'code') feCode(); else feAnswer(b.dataset.fe === '1', 'regie'); });
/* iPad niet bij de hand: op de Mac zelf bevestigen met de code (net als wanneer er geen iPad verbonden is) */
function feCode() {
  const f = live.fe; if (!f || f.from !== 'regie') return;
  const ja = () => { if (live.fe === f) feAnswer(true, 'code op de Mac'); else toast('Te laat of al beantwoord, probeer het opnieuw'); };
  f.t = Date.now(); /* weer de volle tijd om de code te typen */
  if (live.pin) pinAsk('Bevestigen', `${f.label}: typ je code.`, ja); else if (confirm(`${f.label}?`)) ja();
}
setInterval(() => { if (!live.fe) return; if (Date.now() - live.fe.t > FE_MS) feAnswer(false, 'tijd'); else feRender(); }, 1000);
function feSet(on) {
  if (on) { FE.on = true; try { localStorage.setItem('regiebank-4ogen', '1'); } catch (e) { /* */ } toast('Vier-ogen aan'); logEv('Vier-ogen aan'); renderOut(); return; }
  fourEyes('Vier-ogen uitzetten', () => { FE.on = false; try { localStorage.setItem('regiebank-4ogen', '0'); } catch (e) { /* */ } toast('Vier-ogen uit'); logEv('Vier-ogen uit'); renderOut(); });
}

/* ================= extra bediening vanaf de iPad ================= */
function ctlExtra(a, v) {
  if (a === 'atem' && Array.isArray(v)) { atemCmd(String(v[0]), +v[1]); return true; }
  if (a === 'aud' && Array.isArray(v)) {
    const [id, k, val] = v, c = id === 'master' ? null : id === 'mic' ? S.audio.mic : S.audio.ch[id];
    if (id === 'master' && k === 'db') S.audio.master = clamp(Math.round(+val || 0), -60, 10);
    else if (c && k === 'db') c.db = clamp(Math.round(+val || 0), -60, 10);
    else if (c && (k === 'mute' || k === 'afv')) c[k] = !c[k];
    else if (id === 'mic' && k === 'on') { setMic(!S.audio.mic.on); return true; }
    applyAudio(); save(); if (paneOn('audio')) renderAudio(); return true;
  }
  if (a === 'dark') { setDark(!document.body.classList.contains('dark')); return true; }
  if (a === 'lock') { setLock(!live.locked); return true; }
  if (a === 'fe' && v && live.fe && v.id === live.fe.id) { if (live.fe.from === 'regie') feAnswer(!!v.ok, 'iPad'); else if (!v.ok) feAnswer(false, 'iPad'); return true; }
  if (a === 'show' && v === 'reset' && FE.on && SHOW.start) {
    if (live.fe) return true;
    live.fe = { id: Math.random().toString(36).slice(2, 10), label: 'Showklok wissen', run: () => { SHOW.start = 0; SHOW.marks = {}; showLastHtml = ''; showSave(); showTick(); renderChk(); }, t: Date.now(), from: 'ipad' };
    logEv('Vier-ogen gevraagd door iPad: Showklok wissen'); feRender(); return true;
  }
  if (a === 'show') { if (v === 'start') { SHOW.start = Date.now(); SHOW.marks = { [DB_.idx]: SHOW.start }; } else if (v === 'reset') { SHOW.start = 0; SHOW.marks = {}; showLastHtml = ''; } showSave(); showTick(); return true; }
  if (a === 'win') { openWin(v || undefined); return true; }
  if (a === 'stest') { startTest(); return true; }
  if (a === 'stpong') { if (live.stPong == null && +v > 0) live.stPong = Math.max(0, performance.now() - +v); return true; }
  if (a === 'rek') { rekDo(String(v)); return true; }
  if (a === 'begin') { begKlaar('iPad'); return true; }
  if (a === 'vul' && Array.isArray(v)) { const q = vulLijst().find((o) => o.id === String(v[0])); if (q && !q.geheim && !q.foto) { vulZet(q.id, String(v[1] ?? '').slice(0, 90)); if (!$('#vul').hidden) renderVul(); sendTally(true); } return true; }
  if (a === 'akkoord') { akkGo(); return true; }
  if (a === 'autodir') { adSet(String(v)); return true; }
  if (a === 'vcset' && Array.isArray(v)) { vcSet(+v[0], String(v[1]), v[2]); return true; }
  if (a === 'akl') { if (S.zaal.akh) { akkLogo(v === '1' || v === 1); save(); sendTally(true); if (paneOn('keys')) renderKeysPane(); } return true; }
  if (a === 'akk') { S.zaal.akk = v === 'uit' ? 'uit' : ''; save(); sendTally(true); if (paneOn('keys')) renderKeysPane(); return true; }
  if (a === 'doors') { SHOW.doors = clamp(+v | 0, 0, 180); showSave(); showLastHtml = ''; showTick(); return true; }
  if (a === 'pr') { prCtl(String(v)); return true; }
  if (a === 'cue') { CUE.on = !CUE.on; cueSave(); if (CUE.on) cueFrom(DB_.idx); renderDb(); if (paneOn('keys')) renderKeysPane(); return true; }
  return false;
}
function ctlTally() {
  const C = checks(), sm = chkSummary(C);
  const aud = [['master', 'Master', S.audio.master, false, false], ['mic', 'Microfoon', S.audio.mic.db, !!S.audio.mic.mute, false, !!S.audio.mic.on]];
  S.inputs.forEach((x, i) => { const c = S.audio.ch[i]; if (live.nodes[i] && c) aud.push([i, `${i + 1} ${x.name}`, c.db, !!c.mute, !!c.afv]); });
  return { tvw: live.tvWeg || '', vast: Slot.klaar ? Slot.nu?.v || '' : null, pr: prState(), fe: live.fe ? { id: live.fe.id, label: live.fe.label, from: live.fe.from, left: Math.max(0, Math.ceil((FE_MS - (Date.now() - live.fe.t)) / 1000)) } : null, chk: { txt: sm.txt, st: sm.st, items: C.filter((c) => c.st !== 'ok').map((c) => [c.st, c.t, c.d]) }, aud, dark: document.body.classList.contains('dark'), locked: !!live.locked, showOn: !!SHOW.start, stest: live.stest ? live.stest.step : '', stRep: live.stRep ? { t: live.stRep.t, items: live.stRep.items } : null, cd: (() => { const I = cdInfo(); return I ? { at: I.T, doors: I.doors, tgt: hhmm(I.T) } : null; })(), doors: +SHOW.doors || 0, tgt: S.zaal.tgt, rek: rekInfo(), ad: { on: !!S.autodir.on, mode: S.autodir.mode || 'praat', cams: S.autodir.cams, wide: S.autodir.wide }, vc: vcTally(), cq: cqTally(), al: live.cdAlert && Date.now() - live.cdAlert.t < 15000 ? live.cdAlert : null };
}

/* ================= code op de regie en de iPad ================= */
live.pin = (() => { try { const d = JSON.parse(localStorage.getItem('regiebank-pin') || 'null'); return d && d.h ? d : null; } catch (e) { return null; } })();
live.pinOk = {}; live.pinBad = {};
let pinFails = 0, pinWait = 0;
function pinSave(d) { live.pin = d; try { if (d) localStorage.setItem('regiebank-pin', JSON.stringify(d)); else localStorage.removeItem('regiebank-pin'); } catch (e) { /* */ } live.pinOk = {}; Object.keys(live.lnPcs || {}).forEach((id) => lnStop(id)); try { live.sig?.send({ type: 'pinask', to: '*' }); } catch (e) { /* */ } }
/* nieuwe code kiezen (2× intikken), daarna een herstelcode laten opschrijven */
function pinSet(done, first) {
  RBPin.pad({
    title: first ? 'Kies een code voor de Regiebank' : 'Kies een nieuwe code', min: 4, max: 6,
    sub: 'Kies 4 tot 6 cijfers. Je hebt deze code nodig om de regie te openen, te ontgrendelen en om de iPad te koppelen.',
    submit: async (c1) => {
      RBPin.pad({
        title: 'Tik de code nog een keer', n: c1.length, sub: 'Ter controle.',
        extra: [['Opnieuw kiezen', () => pinSet(done, first)]],
        submit: async (c2) => {
          if (c2 !== c1) return 'Niet hetzelfde. Probeer opnieuw';
          let rc = ''; const b = new Uint8Array(8); crypto.getRandomValues(b); rc = [...b].map((x) => x % 10).join('');
          pinSave({ h: await RBPin.hash(c1), n: c1.length, r: await RBPin.hash('herstel:' + rc) });
          RBPin.note('Code ingesteld ✓', `<p class="sub">Schrijf deze <b>herstelcode</b> op en bewaar hem goed (niet bij de laptop). Ben je je code vergeten? Dan kom je hiermee weer binnen.</p><div class="rbpin-code">${rc.slice(0, 4)} ${rc.slice(4)}</div>`, 'Ik heb hem opgeschreven', () => { toast('Code staat aan op de regie en de iPad'); done && done(); });
          return true;
        },
      });
      return true;
    },
  });
}
/* code vragen; fn() als hij klopt */
function pinAsk(title, sub, fn) {
  if (!live.pin) { fn(); return; }
  RBPin.pad({
    title, sub, n: live.pin.n,
    extra: [['Code vergeten?', () => pinForgot(fn)]],
    submit: async (c) => {
      if (Date.now() < pinWait) return `Even wachten: nog ${Math.ceil((pinWait - Date.now()) / 1000)} s`;
      if (await RBPin.hash(c) === live.pin.h) { pinFails = 0; RBPin.close(); fn(); return true; }
      if (++pinFails >= 5) { pinFails = 0; pinWait = Date.now() + 30000; return 'Te vaak fout: 30 seconden wachten'; }
      return 'Verkeerde code';
    },
  });
}
function pinForgot(fn) {
  RBPin.pad({
    title: 'Herstelcode', n: 8, sub: 'Tik de herstelcode van 8 cijfers die je bij het instellen hebt opgeschreven. Daarna kies je een nieuwe code.',
    extra: [['Terug', () => pinAsk('Code van de regie', '', fn)]],
    submit: async (c) => {
      if (Date.now() < pinWait) return `Even wachten: nog ${Math.ceil((pinWait - Date.now()) / 1000)} s`;
      if (await RBPin.hash('herstel:' + c) === live.pin.r) { pinSet(fn); return true; }
      if (++pinFails >= 5) { pinFails = 0; pinWait = Date.now() + 60000; return 'Te vaak fout: 1 minuut wachten'; }
      return 'Verkeerde herstelcode';
    },
  });
}
/* bij openen: code vragen (of de eerste keer: kiezen) */
if (window.RBPin && window.crypto?.subtle) {
  if (live.pin) pinAsk('Code van de regie', 'Tik de code om de Regiebank te openen.', () => {});
  else pinSet(null, true);
}
/* iPad (bedieningspaneel via internet): code meesturen */
function pinCheckHello(m) {
  if (!live.pin || m.kind !== 'ctl') return true;
  const b = live.pinBad[m.from] || { n: 0, t: 0 };
  if (b.n >= 5 && Date.now() - b.t < 30000) { live.sig.send({ type: 'pinbad', to: m.from, wait: Math.ceil((30000 - (Date.now() - b.t)) / 1000) }); return false; }
  if (m.pin === live.pin.h) { live.pinOk[m.from] = 1; delete live.pinBad[m.from]; return true; }
  if (m.pin) { b.n = b.t && Date.now() - b.t > 30000 ? 1 : b.n + 1; b.t = Date.now(); live.pinBad[m.from] = b; }
  live.sig.send({ type: 'pinbad', to: m.from, wrong: !!m.pin, n: live.pin.n });
  return false;
}

/* ================= rechtstreekse lijn met de iPad (blijft werken als het internet wegvalt) ================= */
/* Na het koppelen (via internet) bouwt de regie een eigen WebRTC-datakanaal naar de iPad, rechtstreeks over de wifi.
   Bediening, tally, beeldjes en de video-onderhandeling gaan daarna daarover; internet is dan niet meer nodig. */
live.lnPcs = {};
function lnOpen(id) { const l = live.lnPcs[id]; return l && l.dc && l.dc.readyState === 'open' ? l : null; }
function lnOpenCount() { return Object.keys(live.lnPcs).filter((id) => lnOpen(id)).length; }
function lnSend(id, s) { const l = lnOpen(id); if (!l) return false; try { l.dc.send(typeof s === 'string' ? s : JSON.stringify(s)); return true; } catch (e) { return false; } }
function lnBroadcast(s) { for (const id in live.lnPcs) lnSend(id, s); }
function lnStop(id) { const l = live.lnPcs[id]; if (!l) return; delete live.lnPcs[id]; try { l.dc.close(); } catch (e) { /* */ } try { l.pc.close(); } catch (e) { /* */ } }
async function lnStart(id) {
  lnStop(id);
  if (!window.RTCPeerConnection || !live.sig) return;
  const l = { pc: null, dc: null, oid: RBSignal.rid(6), t: Date.now(), seen: Date.now(), ready: false, pending: [] };
  live.lnPcs[id] = l;
  await RBSignal.unlockIce();
  if (live.lnPcs[id] !== l) return;
  const pc = l.pc = new RTCPeerConnection({ iceServers: iceServers() });
  const dc = l.dc = pc.createDataChannel('regiebank', { ordered: true });
  dc.onopen = () => { if (live.lnPcs[id] !== l) return; logEv('iPad: rechtstreekse verbinding over de wifi (werkt ook zonder internet)'); sendTally(true); };
  dc.onclose = () => { if (live.lnPcs[id] === l) sendTally(true); };
  dc.onmessage = (e) => {
    if (live.lnPcs[id] !== l) return;
    let m; try { m = JSON.parse(e.data); } catch (err) { return; }
    if (!m || m.type !== 'ctl') return;
    l.seen = Date.now();
    if (live.pin && !live.pinOk[id]) return;
    m.from = id; m._bc = false; m._dc = true;
    handleCtl(m);
  };
  pc.onicecandidate = (e) => { if (e.candidate && live.lnPcs[id] === l) live.sig?.send({ type: 'lnice', to: id, oid: l.oid, cand: e.candidate.toJSON() }); };
  await pc.setLocalDescription(await pc.createOffer());
  await gather(pc, 1500);
  if (live.lnPcs[id] !== l) return;
  live.sig?.send({ type: 'lnoff', to: id, oid: l.oid, sdp: pc.localDescription.sdp, ice: iceServers() });
}
/* komt via handleCtl: alleen van een toegestane iPad met de juiste code */
function lnCtl(m) {
  if (m._bc) return false;
  const id = m.from, l = live.lnPcs[id];
  if (m.a === 'ping') {
    if (l) l.seen = Date.now();
    if (m.dc === undefined) return false; /* oude iPad-pagina */
    const up = !!lnOpen(id), dead = l && l.pc && ['failed', 'closed'].includes(l.pc.connectionState);
    if (!l || dead || (!up && !m.dc && Date.now() - l.t > 12000)) lnStart(id);
    return false;
  }
  if (m.a === 'lnans' && l && l.pc && m.v && m.v.oid === l.oid && !l.ready) {
    l.ready = true;
    l.pc.setRemoteDescription({ type: 'answer', sdp: String(m.v.sdp || '') }).then(async () => { for (const c of l.pending) { try { await l.pc.addIceCandidate(c); } catch (e) { /* */ } } }).catch(() => lnStop(id));
    return true;
  }
  if (m.a === 'lnice' && l && l.pc && m.v && m.v.oid === l.oid) { if (l.ready) l.pc.addIceCandidate(m.v.cand).catch(() => {}); else l.pending.push(m.v.cand); return true; }
  return m.a === 'lnans' || m.a === 'lnice';
}
setInterval(() => { for (const id in live.lnPcs) if (Date.now() - live.lnPcs[id].seen > 30000) lnStop(id); }, 5000);

/* ================= volgende beeld vanzelf klaar in preview (beeldenlijst per draaiboekpunt) ================= */
var CUE = { on: true, list: {}, p: 0 };
try { const d = JSON.parse(localStorage.getItem('regiebank-cue') || '{}'); if (typeof d.on === 'boolean') CUE.on = d.on; if (d.list && typeof d.list === 'object') CUE.list = d.list; } catch (e) { /* */ }
function cueSave() { try { localStorage.setItem('regiebank-cue', JSON.stringify({ on: CUE.on, list: CUE.list })); } catch (e) { /* */ } }
/* draaiboek kreeg nieuwe punten: alles wat per punt bewaard is schuift mee */
(function dbMigrate() {
  let v = ''; try { v = localStorage.getItem('regiebank-dbver') || ''; } catch (e) { /* */ }
  if (v === DB_VER) return;
  const OLD = v === '2' ? DB_OLD2 : DB_OLD1, to = (k) => { if (DB_MIGMAP) return DB_MIGMAP[k] ?? -1; const id = DB_REN[OLD[k]] || OLD[k]; return DRAAIBOEK.findIndex((x) => x.id === id); };
  const map = (o) => { const n = {}; for (const k in o) { const j = to(+k); if (j >= 0) n[j] = o[k]; } return n; };
  try {
    DB_OWN = map(DB_OWN); localStorage.setItem('regiebank-dbwords', JSON.stringify(DB_OWN));
    PR.texts = map(PR.texts || {}); localStorage.setItem('regiebank-prompt', JSON.stringify(PR));
    CUE.list = map(CUE.list || {}); cueSave();
    const raw = JSON.parse(localStorage.getItem('regiebank-draaiboek') || '{}'), j = to(raw.idx | 0);
    DB_.idx = j >= 0 && raw.idx ? j : 0; dbSave();
    for (const [a, b] of Object.entries(DB_REN)) if (DBCOL[a] && !DBCOL[b]) { DBCOL[b] = DBCOL[a]; localStorage.setItem('regiebank-dbkleur', JSON.stringify(DBCOL)); }
    localStorage.setItem('regiebank-dbver', DB_VER);
  } catch (e) { /* */ }
})();
/* alle beelden achter elkaar: [draaiboekpunt, ingang] */
/* de twee nieuwe punten: eigen woorden, autocue, camera's en de plek in de show schuiven mee */
if (DB_SHIFT2) { const oud = DRAAIBOEK.filter((x) => !DB_NEW2.includes(x.id)); dbPerIdx((k) => (oud[k] ? DRAAIBOEK.indexOf(oud[k]) : -1)); }
if (DB_WEG3) {
  const k = DRAAIBOEK.findIndex((x) => x.id === 'aftrap');
  if (k >= 0) { DRAAIBOEK.splice(k, 1); dbPerIdx((q) => (q === k ? -1 : q > k ? q - 1 : q)); }
  try { if (k >= 0 && localStorage.getItem('regiebank-dbeigen')) localStorage.setItem('regiebank-dbeigen', JSON.stringify(DRAAIBOEK)); localStorage.setItem('regiebank-geenaftrap', '1'); } catch (e) { /* */ }
}
function cueFlat() { const f = []; DRAAIBOEK.forEach((x, i) => (CUE.list[i] || []).forEach((s) => { if (S.inputs[s] && S.inputs[s].type !== 'none') f.push([i, s]); })); return f; }
function cueArm(f) {
  if (!CUE || !CUE.on || live.probe) return;
  f = f || cueFlat();
  const c = f[CUE.p];
  if (!c || c[1] === S.pgm || S.prog > 0 || S.auto || S.stingRun) return;
  if (S.pvw !== c[1]) { S.pvw = c[1]; renderBuses(); }
}
/* bij een ander draaiboekpunt: eerste beeld van dat punt (staat het al live, dan het volgende) */
function cueFrom(i) {
  if (!CUE) return;
  const f = cueFlat();
  let p = f.findIndex((c) => c[0] >= i); if (p < 0) p = f.length;
  if (f[p] && f[p][0] === i && f[p][1] === S.pgm) p++;
  CUE.p = p; cueArm(f);
}
/* na elke overgang: was het klaargezette beeld net live gegaan, dan door naar het volgende */
function cueAfterCut() {
  try {
    if (!CUE || !CUE.on || live.probe) return;
    const f = cueFlat();
    if (f[CUE.p] && f[CUE.p][1] === S.pgm) CUE.p++;
    cueArm(f); renderDb();
  } catch (e) { /* */ }
}
function cueNext() { if (!CUE || !CUE.on) return null; const c = cueFlat()[CUE.p]; return c ? { i: c[1], name: S.inputs[c[1]].name, item: DRAAIBOEK[c[0]].t, later: c[0] > DB_.idx } : null; }
function cueHtml(i) {
  const L = CUE.list[i] || [];
  return `<span class="cues">${L.map((s, k) => `<em data-cuerm="${i}:${k}" title="Weghalen">${esc(S.inputs[s] ? `${s + 1} ${S.inputs[s].name}` : `In ${s + 1}`)} ×</em>`).join('<i>›</i>')}<select data-cueadd="${i}" aria-label="Beeld toevoegen"><option value="">+ beeld</option>${S.inputs.map((x, k) => x.type === 'none' ? '' : `<option value="${k}">${k + 1} ${esc(x.name)}</option>`).join('')}</select></span>`;
}

/* ================= aftellen naar de showstart ================= */
if (SHOW.doors == null) SHOW.doors = 30;
function cdTarget() {
  const m = /^(\d{1,2})[:.](\d{2})$/.exec(String(S.zaal.tgt || '').trim()); if (!m) return 0;
  const off = rekOff(), d = new Date(Date.now() - off); d.setHours(+m[1], +m[2], 0, 0);
  let t = d.getTime(); if (t < Date.now() - off - 6 * 3600e3) t += 86400e3;
  return t + off;
}
const cdFmt = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return s >= 3600 ? `${Math.floor(s / 3600)}:${pad2(Math.floor(s / 60) % 60)}:${pad2(s % 60)}` : `${Math.floor(s / 60)}:${pad2(s % 60)}`; };
/* null = niet tonen (show loopt al, of de aftrap is ver weg of lang geleden) */
function cdInfo() {
  if (SHOW.start) return null;
  const T = cdTarget(), left = T - Date.now();
  if (!T || left > 12 * 3600e3 || left < -30 * 60e3) return null;
  return { T, left, doors: +SHOW.doors || 0, dLeft: left - (+SHOW.doors || 0) * 60e3 };
}
let cdFired = {};
try { cdFired = JSON.parse(localStorage.getItem('regiebank-cdfired') || '{}') || {}; } catch (e) { /* */ }
function cdAlert(title, sub) {
  live.cdAlert = { id: RBSignal.rid(6), title, sub, t: Date.now() };
  const el = $('#cdAl');
  if (el) { el.innerHTML = `<b>${esc(title)}</b><span>${esc(sub)}</span>`; el.hidden = false; clearTimeout(cdAlert.t); cdAlert.t = setTimeout(() => { el.hidden = true; }, 12000); }
  logEv(`Aftellen: ${title}`); sendTally(true);
}
function cdList(I) {
  const A = [];
  if (I.doors > 5) A.push(['deur', I.T - I.doors * 60e3, 'DEUREN OPEN', `Nog ${I.doors} minuten tot de aftrap om ${hhmm(I.T)}`]);
  A.push(['m5', I.T - 5 * 60e3, 'NOG 5 MINUTEN', 'Iedereen op zijn plek · camera\'s en zaal-tv klaar']);
  A.push(['m1', I.T - 60e3, 'NOG 1 MINUUT', 'Stand-by…']);
  A.push(['go', I.T, 'SHOWTIJD!', 'Allewiel! Veel plezier 🎉']);
  return A;
}
function cdTick() {
  const I = cdInfo(); if (!I || +S.zaal.rekp) return;
  const now = Date.now(), A = cdList(I);
  for (const [k, at, title, sub] of A) {
    const key = `${I.T}-${k}`;
    if (now >= at && now - at < 90e3 && !cdFired[key]) {
      cdFired[key] = now;
      for (const x in cdFired) if (now - cdFired[x] > 86400e3) delete cdFired[x];
      try { localStorage.setItem('regiebank-cdfired', JSON.stringify(cdFired)); } catch (e) { /* */ }
      cdAlert(title, sub);
    }
  }
}
setInterval(cdTick, 1000);

/* ================= aftellen rekken: de aftelklok (zaal-tv, piepjes, meldingen) later laten uitkomen of even stilzetten ================= */
function rekOff() { return window.ZaalAnim?.rekOff ? window.ZaalAnim.rekOff(S.zaal, Date.now()) : 0; }
function rekTxt(ms) { const s = Math.round(ms / 1000); return s >= 60 ? `${Math.floor(s / 60)}:${pad2(s % 60)}` : `${s} s`; }
function rekDo(v) {
  const z = S.zaal, now = Date.now(); let r = +z.rek || 0, p = +z.rekp || 0;
  if (v === 'pause') { if (p) { r += (now - p) / 1000; p = 0; if (z.akh) akkLogo(false); z.akh = ''; if (akkOn()) z.akkok = '1'; logEv(`Aftellen loopt weer (${rekTxt((r) * 1000)} gerekt)`); } else { p = now; logEv('Aftellen stilgezet'); } }
  else if (v === 'reset') { r = 0; p = 0; if (z.akh) akkLogo(false); z.akh = ''; logEv('Aftellen weer op de echte klok'); }
  else { const d = +v || 0; if (!d) return; r = Math.max(p ? -(now - p) / 1000 : 0, r + d); logEv(`Aftellen ${d > 0 ? 'gerekt' : 'ingekort'} met ${rekTxt(Math.abs(d) * 1000)} (totaal ${rekTxt(r * 1000 + (p ? now - p : 0))})`); }
  r = Math.round(r);
  z.rek = r ? String(r) : ''; z.rekp = p ? String(p) : ''; z.rekd = r || p ? new Date().toDateString() : '';
  /* meldingen die door het rekken al voorbij zijn niet nog eens geven */
  const I = cdInfo(); if (I) { for (const [k, at] of cdList(I)) if (at <= now) cdFired[`${I.T}-${k}`] = now; try { localStorage.setItem('regiebank-cdfired', JSON.stringify(cdFired)); } catch (e) { /* */ } }
  save(); showLastHtml = ''; showTick(); sendTally(true); if (paneOn('keys')) renderKeysPane();
}
/* een rek van een andere dag (oefenen) nooit meenemen naar de show */
if ((S.zaal.rek || S.zaal.rekp) && S.zaal.rekd !== new Date().toDateString()) { S.zaal.rek = ''; S.zaal.rekp = ''; S.zaal.rekd = ''; }
/* ================= akkoord: het aftellen wacht op 0:12 tot de regie akkoord geeft, pas dan de laatste 11 tellen + knal ================= */
const AKK_HOLD = 12;
function akkOn() { return S.zaal.akk !== 'uit'; }
/* elke keer dat het aftellen start is er een nieuw akkoord nodig */
function akkNew() { const z = S.zaal; z.akkok = ''; z.akl = ''; z.akl0 = ''; if (z.akh) { z.akh = ''; if (+z.rekp) { z.rek = String(Math.round((+z.rek || 0) + (Date.now() - +z.rekp) / 1000)); z.rekp = ''; } } }
function akkLogo(on) { const z = S.zaal, now = Date.now(); if (on) { if (!+z.akl) { z.akl = String(now); z.akl0 = ''; logEv('Wachten op akkoord: logo in beeld'); } } else if (+z.akl) { z.akl = ''; z.akl0 = String(now); logEv('Wachten op akkoord: aftellen weer in beeld'); } }
function akkGo() {
  const z = S.zaal; if (z.akkok) return;
  z.akkok = '1';
  if (z.akh && +z.rekp) { const now = Date.now(), lg = !!+z.akl; akkLogo(false); z.rek = String(Math.round((+z.rek || 0) + (now - +z.rekp) / 1000 + (lg ? 1 : 0))); z.rekp = ''; z.akh = ''; z.rekd = new Date().toDateString(); logEv('Akkoord gegeven: de laatste 11 tellen lopen'); toast('Akkoord: de laatste 11 tellen lopen, dan ALLEWIEL!'); }
  else logEv('Akkoord vooraf gegeven: het aftellen loopt door tot de knal');
  save(); showLastHtml = ''; showTick(); sendTally(true); if (paneOn('keys')) renderKeysPane();
}
setInterval(() => {
  const z = S.zaal; if (z.scene !== 'elfelf' || !akkOn() || z.akkok || +z.rekp || !window.ZaalAnim?.tgtAt) return;
  const now = Date.now(), A = window.ZaalAnim.tgtAt(z, now), rem = (A.T - now) / 1000;
  if (rem <= AKK_HOLD && rem > -1) {
    /* stilzetten precies op 0:12 */
    z.rekp = String(Math.round(A.T - AKK_HOLD * 1000)); z.akh = '1'; z.rekd = new Date().toDateString();
    logEv('Aftellen wacht op 0:12 op jouw akkoord'); toast('Aftellen wacht op jouw AKKOORD', 6000);
    save(); showLastHtml = ''; showTick(); sendTally(true); if (paneOn('keys')) renderKeysPane();
  }
}, 50);
function rekInfo() { const o = rekOff(); return { off: Math.round(o / 1000), p: !!+S.zaal.rekp, akk: akkOn(), ok: !!S.zaal.akkok, h: !!S.zaal.akh, lg: !!+S.zaal.akl }; }
function rekBtns(cls = 'sbtn') { const R = rekInfo(); return `<div class="row"><label>Akkoord</label><button class="${cls} ${R.akk ? 'on' : ''}" data-akk="aan">Wacht op 0:12 op akkoord</button><button class="${cls} ${R.akk ? '' : 'on'}" data-akk="uit">Loopt vanzelf door</button>${R.akk ? `<button class="${cls} ${R.h ? 'red on' : ''}" data-akkgo ${R.ok ? 'disabled' : ''}>${R.ok ? '✓ Akkoord gegeven' : '✅ AKKOORD'}</button>` : ''}</div>${R.h ? `<div class="row"><label>In beeld</label><button class="${cls} ${R.lg ? '' : 'on'}" data-akl="0">Aftellen (0:12)</button><button class="${cls} ${R.lg ? 'on' : ''}" data-akl="1">Logo</button></div><p class="note"><b>Het aftellen wacht op 0:12 op jouw akkoord.</b> Kies wat de zaal intussen ziet. Bij AKKOORD komt het aftellen terug en lopen de laatste 11 tellen.</p>` : ''}<div class="row rekrow"><label>Rekken</label><button class="${cls}" data-rek="-60">−1 min</button><button class="${cls}" data-rek="30">+30 s</button><button class="${cls}" data-rek="60">+1 min</button><button class="${cls}" data-rek="300">+5 min</button><button class="${cls} ${R.p ? 'red on' : ''}" data-rek="pause">${R.p ? '▶ Verder' : '⏸ Stilzetten'}</button>${R.off || R.p ? `<button class="${cls}" data-rek="reset">Echte klok</button>` : ''}</div><p class="note">${R.p ? '<b>Aftellen staat stil.</b> ' : ''}${R.off ? `Gerekt: <b>+${rekTxt(R.off * 1000)}</b>. ` : ''}Rekken laat de klok op de zaal-tv achterlopen, zodat het aftellen en de knal toch precies op ${esc(String(S.zaal.tgt || '14:11').replace(':', '.'))} uitkomen. De piepjes en de meldingen (nog 5 min, showtijd) schuiven mee.</p>`; }
$('#cdAl')?.addEventListener('click', () => { $('#cdAl').hidden = true; });

/* ================= starttest: alles één voor één nameten (er gaat niets naar de tv's) ================= */
live.stest = null; live.stRep = null;
const stC = document.createElement('canvas'); stC.width = 32; stC.height = 18;
const stX = stC.getContext('2d', { willReadFrequently: true });
function stLuma(el) {
  stX.drawImage(el, 0, 0, 32, 18);
  const d = stX.getImageData(0, 0, 32, 18).data, a = [];
  let mx = 0;
  for (let k = 0; k < d.length; k += 4) { const y = d[k] * 0.3 + d[k + 1] * 0.59 + d[k + 2] * 0.11; a.push(y); if (y > mx) mx = y; }
  return { a, mx };
}
const stFrames = (el) => { try { return el.getVideoPlaybackQuality ? el.getVideoPlaybackQuality().totalVideoFrames : null; } catch (e) { return null; } };
async function startTest() {
  if (live.stest || live.probe) return;
  const R = [], P = live.stest = { step: 'Start', t0: Date.now() };
  const add = (st, t, d) => R.push([st, t, d]);
  const step = async (s, ms) => { P.step = s; renderStest(); sendTally(true); await sleep(ms || 150); };
  logEv('Starttest gestart');
  try {
    /* 1. elke ingang: is er beeld, is het niet zwart, beweegt het nog? */
    for (let i = 0; i < N; i++) {
      const inp = S.inputs[i]; if (!inp || inp.type === 'none') continue;
      const nm = `Ingang ${i + 1} · ${inp.name}`;
      await step(nm);
      const cam = ['camera', 'remote', 'screen'].includes(inp.type), med = ['video', 'image', 'playlist'].includes(inp.type);
      if (!cam && !med) { add('ok', nm, inp.type === 'zaal' ? 'Zaal-tv-animaties: altijd klaar' : 'Gemaakt beeld: altijd klaar'); continue; }
      const el = srcReady(i);
      if (!el) { add(cam ? 'bad' : 'warn', nm, live.src[i]?.status || (cam ? 'Geen beeld' : 'Niet geladen')); continue; }
      if (!cam) { add('ok', nm, el.tagName === 'IMG' ? 'Beeld geladen' : `Video geladen${isFinite(el.duration) ? ` (${mss(el.duration * 1000)})` : ''}`); continue; }
      let a, b, f0, f1;
      try { f0 = stFrames(el); a = stLuma(el); await sleep(1000); f1 = stFrames(el); b = stLuma(el); } catch (e) { add('warn', nm, 'Kon het beeld niet meten'); continue; }
      const diff = a.a.reduce((s, v, k) => s + Math.abs(v - b.a[k]), 0) / a.a.length;
      const frozen = f0 != null && f1 != null && f0 > 0 ? f1 === f0 : diff === 0;
      if (b.mx < 28) add('bad', nm, 'Beeld is zwart: lensdop erop, camera afgedekt of geen licht?');
      else if (frozen && inp.type !== 'screen') add('bad', nm, 'Beeld staat stil (bevroren): camera opnieuw verbinden');
      else add('ok', nm, `Beeld komt binnen${el.videoHeight ? ` · ${el.videoHeight >= 2000 ? '4K' : el.videoHeight + 'p'}` : ''}`);
      if (inp.type === 'remote' && CQ[i]?.st) { const q = CQ[i], st = q.st; add(st.lvl === 'ok' && !st.low && q.down === 1 ? 'ok' : st.lvl === 'bad' ? 'bad' : 'warn', `${nm} · wifi`, `${cqLabel(i).txt} · ${st.mbps.toFixed(1).replace('.', ',')} Mbit/s${st.loss >= 0.5 ? ` · ${st.loss.toFixed(1).replace('.', ',')}% verlies` : ''}${q.cam?.wk === false ? ' · iPhone kan in slaap vallen' : ''}`); }
    }
    /* 2. uitgangen */
    await step('Tv-uitgang');
    const outs = (live.outs || []).filter((o) => !o.win.closed), pg = outs.filter((o) => !o.mv && !o.zaal), zw = outs.filter((o) => o.zaal);
    const tvs = Object.values(live.tvs || {}), tvOk = tvs.filter((t) => t.pc.connectionState === 'connected');
    if (pg.length) { const os = outStatus(pg[0]); add(os.fs && os.other !== false ? 'ok' : 'warn', 'Tv-venster (programma)', `Open${os.other === false ? ', maar staat nog op dit scherm' : os.other ? ', staat op de tv' : ''}${os.fs ? ', schermvullend' : ', nog niet schermvullend (klik erin)'}`); }
    else if (!tvs.length) add('bad', 'Tv-uitgang', 'Geen tv-venster open en geen draadloze tv');
    if (tvs.length) add(tvOk.length === tvs.length ? 'ok' : 'warn', 'Draadloze tv\'s', `${tvOk.length} van ${tvs.length} verbonden`);
    add(zw.length ? 'ok' : 'warn', 'Zaal-tv-venster', zw.length ? 'Open' : 'Niet open (Graphics › Zaal-tv › Zaal-tv venster)');
    /* 3. iPad: reageert hij, en werkt hij ook zonder internet? */
    await step('iPad');
    if (Date.now() - (live.padLast || 0) > 10000) add('warn', 'iPad', 'Niet verbonden');
    else {
      live.stPong = null;
      const msg = { type: 'stping', t: performance.now() };
      live.sig?.send(msg); lnBroadcast(JSON.stringify(msg)); try { live.bc?.postMessage(msg); } catch (e) { /* */ }
      for (let k = 0; k < 25 && live.stPong == null; k++) await sleep(100);
      add(live.stPong == null ? 'bad' : live.stPong > 500 ? 'warn' : 'ok', 'iPad reageert', live.stPong == null ? 'Geen antwoord binnen 2,5 s (iPad op slot of slechte wifi?)' : `In ${Math.round(live.stPong)} ms${live.stPong > 500 ? ' (traag: slechte wifi?)' : ''}`);
      const d = lnOpenCount() > 0;
      add(d ? 'ok' : 'warn', 'iPad zonder internet', d ? 'Rechtstreeks verbonden: blijft werken als het internet wegvalt' : 'Nog alleen via internet (herlaad de iPad, of wacht even)');
    }
    /* 4. internet */
    await step('Internet');
    const net = netLast === 'online' && navigator.onLine;
    add(net ? 'ok' : 'warn', 'Internet', net ? 'Online' : 'Geen internet: kabels, zaal-tv en opnemen werken wel; nieuwe iPhones/iPad koppelen niet');
    /* 5. snelheid: 2 seconden meten */
    await step('Snelheid meten', 50);
    const fs = []; for (let k = 0; k < 20; k++) { fs.push(fpsReal); await sleep(100); }
    const f = fs.filter((x) => x > 0), avg = f.length ? Math.round(f.reduce((s, x) => s + x, 0) / f.length) : 0, min = f.length ? Math.min(...f) : 0;
    add(avg >= S.fps * 0.8 ? 'ok' : avg >= S.fps * 0.55 ? 'warn' : 'bad', 'Snelheid', `${avg} van ${S.fps} beelden/s (laagste ${min})${avg < S.fps * 0.8 ? ': zet de lichte modus aan of de resolutie lager' : ''}`);
    /* 6. de rest uit de startcontrole */
    await step('Opslag en stroom');
    storeCheck(); await sleep(300);
    const keep = ['Code op regie en iPad', 'Instellingen opgeslagen', 'Mac aan de lader', 'Mac blijft wakker', 'Opslagruimte', 'Noodknop en zwart'];
    checks().filter((c) => keep.includes(c.t)).forEach((c) => add(c.st, c.t, c.d));
  } catch (e) { console.warn(e); }
  live.stRep = { t: Date.now(), secs: Math.round((Date.now() - P.t0) / 1000), items: R };
  live.stest = null;
  const bad = R.filter((r) => r[0] === 'bad').length, warn = R.filter((r) => r[0] === 'warn').length;
  toast(bad ? `Starttest: ${bad} ${bad > 1 ? 'problemen' : 'probleem'}${warn ? ` en ${warn} let op` : ''}` : warn ? `Starttest: alles werkt, ${warn} let op` : 'Starttest: alles werkt ✓');
  logEv(`Starttest klaar: ${bad} problemen, ${warn} let op`);
  renderStest(); sendTally(true);
}
function renderStest() {
  const el = $('#stList'), tx = $('#stTxt'), b = $('#stBtn'); if (!el) return;
  const P = live.stest, Rp = live.stRep;
  if (b) { b.disabled = !!P; b.textContent = P ? 'Bezig…' : Rp ? '▶ Opnieuw testen' : '▶ Starttest (± 15 s)'; }
  if (P) { tx.textContent = `Bezig: ${P.step}`; return; }
  if (!Rp) { tx.textContent = 'Nog niet gedaan'; el.innerHTML = ''; return; }
  const bad = Rp.items.filter((r) => r[0] === 'bad').length, warn = Rp.items.filter((r) => r[0] === 'warn').length;
  tx.textContent = `${bad ? `${bad} ${bad > 1 ? 'PROBLEMEN' : 'PROBLEEM'}` : 'ALLES WERKT'}${warn ? ` · ${warn} LET OP` : ''} · getest om ${new Date(Rp.t).toLocaleTimeString('nl-NL', { hour12: false })}`;
  el.innerHTML = Rp.items.map(([st, t, d]) => `<li class="${st}"><i>${st === 'ok' ? '✓' : '!'}</i><b>${esc(t)}</b><span>${esc(d)}</span><em></em></li>`).join('');
}
$('#stBtn')?.addEventListener('click', () => startTest());

fixPeople();
initGL();
setRes(S.res);
restorePres().then(() => { if (paneOn('keys')) renderKeysPane(); });
S.count.remain = S.count.mins * 60;
renderAll();
renderDb();
renderAutoSt();
refreshMedia().then(addIntroMedia);
recoverRecs();
updateStorage();
requestAnimationFrame(frame);
/* meteen online, ook als nog niemand op Start heeft geklikt: dan kan de iPad al verbinden */
initSignal();
lastSaved = (() => { try { return (localStorage.getItem('regiebank') || '') + (localStorage.getItem('regiebank-macros') || '') + (localStorage.getItem('regiebank-misc') || ''); } catch (e) { return ''; } })();
setInterval(() => autoSave(), 3000);
setInterval(() => { makeBackup(); if (paneOn('out')) renderBackups(); }, 5 * 60 * 1000);
setTimeout(() => makeBackup(), 20000);
setInterval(fbkTick, 60 * 1000); setTimeout(() => { fbkLoad(); fbkTick(); }, 25000);
setInterval(showSaved, 1500);
const flushSave = () => { autoSave(true); saveScenes(); };
window.addEventListener('pagehide', flushSave);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushSave(); });
showSaved();
$('#startBtn').addEventListener('click', async () => {
  if (!$('#splash').hidden) sessOpenWins();
  $('#splash').hidden = true;
  ensureAudio();
  keepAwake();
  if (DB_.listen) { DB_.listen = false; dbListen(true); }
  navigator.storage?.persist?.().catch(() => {});
  await listDevices();
  if (!live.sig) initSignal();
  S.inputs.forEach((x, i) => startInput(i));
  loadLogo(S.dsk2.mediaId);
  if (S.sting.mediaId) loadSting(S.sting.mediaId);
  if (S.audio.mic.on) setMic(true);
  renderAll();
  sessRestore();
});
document.addEventListener('pointerdown', () => { if (live.ac && live.ac.state === 'suspended') live.ac.resume(); }, { passive: true });
navigator.mediaDevices?.addEventListener?.('devicechange', async () => { await listDevices(); renderInputs(); });
/* niet per ongeluk sluiten of herladen (Cmd+W, Cmd+Q, Cmd+R, kruisje): de browser vraagt eerst of je het zeker weet, zodra de tv open is of het draaiboek loopt */
const wegVraag = () => !window.rbMagWeg && $('#splash').hidden && !!(live.recorder || live.whip || DB_.idx > 0 || (live.outs || []).some((o) => !o.win.closed));
window.addEventListener('beforeunload', (e) => { if (wegVraag()) { e.preventDefault(); e.returnValue = 'Weet je zeker dat je wilt sluiten?'; } });
if (!navigator.mediaDevices?.getUserMedia) toast('Camera vereist https');
Slot.start();
/* ================= ATEM Mini Extreme via Bitfocus Companion (gratis) =================
   Regiebank praat met Companion op deze Mac (HTTP-API). Companion praat met de ATEM.
   Op één Companion-pagina staan de knoppen: rij 0 = Program 1-8, rij 1 = Preview 1-8, rij 2 = CUT, AUTO, FTB.
   De stand van de ATEM (wat live staat) leest Regiebank uit de variabelen van Companion, ook als je op de ATEM zelf drukt. */
live.atem = { pgm: 0, pvw: 0, ok: null, err: '', busy: false, ftb: false };
const atemBase = () => String(ATEM.url || '').trim().replace(/\/+$/, '');
const atemName = (n) => (n >= 1 && n <= 8 ? ATEM.names[n - 1] || `Ingang ${n}` : n ? `Bron ${n}` : '—');
async function atemPress(row, col) {
  if (!ATEM.on) { toast('ATEM-koppeling staat uit (knop ATEM in de bovenbalk)'); return false; }
  try {
    const r = await fetch(`${atemBase()}/api/location/${ATEM.page | 0}/${row}/${col}/press`, { method: 'POST', signal: AbortSignal.timeout?.(1500) });
    if (!r.ok) { atemErr(r.status === 404 ? 'Companion kent die knop niet: staan de knoppen op de goede pagina?' : r.status === 403 ? 'Companion weigert: zet in Companion bij Settings de HTTP-API aan' : `Companion gaf fout ${r.status}`); return false; }
    return true;
  } catch (e) { atemErr(atemNetErr()); return false; }
}
const atemNetErr = () => `Geen verbinding met Companion op ${atemBase()}. Draait Companion op deze Mac? In Safari: gebruik het https-adres van Companion (zie uitleg) of open Regiebank in Chrome.`;
function atemErr(m) { const was = live.atem.ok; live.atem.ok = false; live.atem.err = m; if (was !== false) { toast('ATEM: ' + m); logEv('ATEM: ' + m); } atemUi(); sendTally(true); }
/* knoppen: soort = pgm | pvw | cut | auto | ftb, n = ingang 1-8 */
async function atemCmd(k, n) {
  n = n | 0;
  const at = k === 'pgm' ? [0, n - 1] : k === 'pvw' ? [1, n - 1] : k === 'cut' ? [2, 0] : k === 'auto' ? [2, 1] : k === 'ftb' ? [2, 2] : null;
  if (!at || ((k === 'pgm' || k === 'pvw') && (n < 1 || n > 8))) return;
  if (await atemPress(...at)) {
    if (k === 'pgm') live.atem.pgm = n; else if (k === 'pvw') live.atem.pvw = n;
    logEv(`ATEM: ${k === 'pgm' ? 'live ' + n + ' ' + atemName(n) : k === 'pvw' ? 'preview ' + n + ' ' + atemName(n) : k.toUpperCase()}`);
    atemUi(); sendTally(true); setTimeout(atemPoll, 150);
  }
}
/* draaiboek: deze ingang met een zachte overgang live zetten (preview + AUTO) */
async function atemTake(n) {
  if (!ATEM.on || !(n >= 1 && n <= 8) || live.atem.pgm === n) return;
  if (await atemPress(1, n - 1)) setTimeout(() => atemPress(2, 1).then((ok) => { if (ok) { logEv(`ATEM (draaiboek): ${n} ${atemName(n)} live`); setTimeout(atemPoll, 600); } }), 120);
}
async function atemPoll() {
  if (!ATEM.on || live.atem.busy) return;
  live.atem.busy = true;
  try {
    const get = (v) => fetch(`${atemBase()}/api/variable/${encodeURIComponent(ATEM.label || 'atem')}/${v}/value`, { signal: AbortSignal.timeout?.(1500) }).then((r) => (r.ok ? r.text() : Promise.reject(r.status)));
    const [p, v] = await Promise.all([get('pgm1_input_id'), get('pvw1_input_id')]);
    const pg = +p | 0, pv = +v | 0, ch = pg !== live.atem.pgm || pv !== live.atem.pvw || live.atem.ok !== true;
    live.atem.pgm = pg; live.atem.pvw = pv;
    if (live.atem.ok !== true) { live.atem.ok = true; live.atem.err = ''; toast('ATEM verbonden via Companion ✓'); logEv('ATEM verbonden via Companion'); }
    if (ch) { atemUi(); sendTally(true); }
  } catch (e) {
    atemErr(typeof e === 'number' ? (e === 404 ? `Companion kent de verbinding "${ATEM.label}" niet (of de ATEM is nog niet verbonden). Kijk bij Connections in Companion naar de naam (label).` : `Companion gaf fout ${e}`) : atemNetErr());
  } finally { live.atem.busy = false; }
}
setInterval(atemPoll, 300);
function atemTally() { try { return ATEM.on ? { on: 1, ok: live.atem.ok === true, pgm: live.atem.pgm, pvw: live.atem.pvw, names: ATEM.names } : null; } catch (e) { return null; } }
function atemUi() {
  const b = $('#atemBtn'); if (b) { b.classList.toggle('ok', ATEM.on && live.atem.ok === true); b.classList.toggle('err', ATEM.on && live.atem.ok === false); b.textContent = ATEM.on ? (live.atem.ok === true ? `ATEM ● ${live.atem.pgm || '–'}` : 'ATEM ⚠') : 'ATEM'; b.title = ATEM.on ? (live.atem.ok === true ? `ATEM verbonden · live: ${live.atem.pgm} ${atemName(live.atem.pgm)}` : live.atem.err || 'ATEM: verbinden…') : 'ATEM Mini Extreme koppelen (via Companion)'; }
  const bank = $('#atemBank'); if (bank && !$('#atemEd').hidden) bank.innerHTML = atemBankHtml();
  const s = $('#atemSt'); if (s && !$('#atemEd').hidden) { s.className = 'atem-st ' + (!ATEM.on ? '' : live.atem.ok === true ? 'ok' : live.atem.ok === false ? 'err' : ''); s.textContent = !ATEM.on ? 'Koppeling staat uit' : live.atem.ok === true ? `Verbonden ✓ · live: ${live.atem.pgm} ${atemName(live.atem.pgm)} · preview: ${live.atem.pvw} ${atemName(live.atem.pvw)}` : live.atem.err || 'Verbinden…'; }
}
function atemBankHtml() {
  const row = (k, cur) => Array.from({ length: 8 }, (_, i) => `<button class="ab ${k} ${cur === i + 1 ? 'on' : ''}" data-atc="${k}:${i + 1}"><b>${i + 1}</b><small>${esc(atemName(i + 1))}</small></button>`).join('');
  return `<div class="ab-l">PROGRAM</div><div class="ab-r">${row('pgm', live.atem.pgm)}</div><div class="ab-l">PREVIEW</div><div class="ab-r">${row('pvw', live.atem.pvw)}</div>
    <div class="ab-l"></div><div class="ab-r ab-t"><button class="ab t" data-atc="cut:0">CUT</button><button class="ab t" data-atc="auto:0">AUTO</button><button class="ab t ftb" data-atc="ftb:0">FTB</button></div>`;
}
function renderAtem() {
  const a = ATEM, wasOpen = [...document.querySelectorAll('#atemBody details')].map((d) => d.open);
  $('#atemBody').innerHTML = `
    <div class="row"><label>Koppeling</label><button class="sbtn ${a.on ? 'on' : ''}" data-ato="1">Aan</button><button class="sbtn ${a.on ? '' : 'on'}" data-ato="0">Uit</button><span id="atemSt" class="atem-st"></span></div>
    <div id="atemBank" class="atem-bank"></div>
    <p class="note">Rood = live op de ATEM, groen = preview. Drukken op de ATEM zelf zie je hier ook terug (en op de iPad). In het draaiboek kies je per punt welke ATEM-ingang live gaat.</p>
    <details class="atem-d" ${a.on ? '' : 'open'}><summary>📺 ATEM-stand: Regiebank-beeld naar de ATEM</summary>
      <div class="row"><button class="sbtn on" data-atw="1">Beeld schermvullend naar de HDMI-uitgang</button><span class="note">opent het schone programmabeeld (zonder menu's) op het tweede scherm = de ATEM</span></div>
      <ol class="atem-ol"><li>HDMI-kabel van de Mac (of USB-C-naar-HDMI) naar <b>ingang ${a.mac}</b> van de ATEM.</li><li>Mac: Systeeminstellingen › Beeldschermen › de ATEM als <b>uitgebreid scherm</b> (niet synchroon), 1920×1080, 50 Hz.</li><li>Camera's met HDMI in ingang 1 t/m ${a.mac - 1 || 7}.</li><li>ATEM <b>HDMI OUT 1</b> naar de beamer/zaal-tv, <b>HDMI OUT 2</b> naar je eigen monitor en zet die op multiview.</li><li>Netwerkkabel van de ATEM naar dezelfde router/switch als de Mac (voor Companion).</li><li>Geluid: de mengtafel in een MIC-ingang van de ATEM; zet in de ATEM de Mac-ingang op AFV als het geluid van de filmpjes mee moet.</li><li>Klik hierboven op <b>Beeld schermvullend</b> en kijk of het op de multiview bij ingang ${a.mac} staat.</li></ol></details>
    <details class="atem-d"><summary>⚙ Instellingen</summary>
      <div class="row"><label>Companion-adres</label><input type="text" data-atf="url" value="${esc(a.url)}" placeholder="http://127.0.0.1:8000"></div>
      <div class="row"><label>Naam verbinding</label><input type="text" data-atf="label" value="${esc(a.label)}" placeholder="atem"><label>Pagina</label><input type="number" data-atf="page" min="1" max="99" value="${a.page}"><label>Mac op ingang</label><input type="number" data-atf="mac" min="1" max="8" value="${a.mac}"></div>
      <div class="row atem-names">${a.names.map((n, i) => `<label>${i + 1}</label><input type="text" data-atn="${i}" maxlength="24" value="${esc(n)}">`).join('')}</div></details>
    <details class="atem-d"><summary>🧩 Eenmalig Companion klaarzetten (gratis, ±10 min)</summary><ol class="atem-ol">
      <li>Download <b>Bitfocus Companion</b> (gratis) van bitfocus.io/companion en start het op deze Mac.</li>
      <li>Companion › <b>Connections</b> › zoek <b>Blackmagic Design: ATEM</b> › Add. Vul het IP-adres van de ATEM in (staat in ATEM Software Control › Instellingen). Laat de naam (label) <b>${esc(a.label)}</b> staan.</li>
      <li>Companion › <b>Buttons</b> › ga naar pagina <b>${a.page}</b>. Open rechts <b>Presets</b> › ATEM:<br>• bovenste rij (rij 0), knop 1 t/m 8: <b>Program</b> 1 t/m 8 erop slepen<br>• rij 1, knop 1 t/m 8: <b>Preview</b> 1 t/m 8<br>• rij 2: knop 1 <b>CUT</b>, knop 2 <b>AUTO</b>, knop 3 <b>Fade to black</b></li>
      <li>Companion › <b>Settings</b> › HTTP-API (<i>HTTP Remote Control</i>) moet <b>aan</b> staan (staat standaard aan).</li>
      <li>Hier de koppeling op <b>Aan</b> zetten. Klik op een Program-knop: de ATEM moet wisselen.</li>
      <li>Gebruik je Safari en lukt het verbinden niet? Zet in Companion › Settings de <b>HTTPS</b>-webserver aan (zelf ondertekend), open één keer <i>https://127.0.0.1:8443</i> en accepteer het certificaat, en vul dat adres hierboven in. Of open Regiebank in Chrome.</li>
      <li>Een Stream Deck werkt ook gewoon met dezelfde Companion-pagina.</li></ol></details>`;
  if (wasOpen.length) document.querySelectorAll('#atemBody details').forEach((d, i) => { d.open = !!wasOpen[i]; });
  atemUi();
}
function openAtem(on) { $('#atemEd').hidden = !on; if (on) renderAtem(); }
$('#atemBtn')?.addEventListener('click', () => openAtem(true));
$('#atemEd')?.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.atclose !== undefined) { openAtem(false); return; }
  if (b.dataset.atc) { const [k, n] = b.dataset.atc.split(':'); atemCmd(k, +n); return; }
  if (b.dataset.ato) { ATEM.on = b.dataset.ato === '1'; live.atem.ok = null; live.atem.err = ''; atemSave(); logEv(`ATEM-koppeling ${ATEM.on ? 'aan' : 'uit'}`); renderAtem(); sendTally(true); if (ATEM.on) atemPoll(); return; }
  if (b.dataset.atw) { openWin(); return; }
});
$('#atemEd')?.addEventListener('change', (e) => {
  const t = e.target, f = t.dataset.atf;
  if (f === 'url') ATEM.url = t.value.trim() || 'http://127.0.0.1:8000';
  else if (f === 'label') ATEM.label = t.value.trim() || 'atem';
  else if (f === 'page') ATEM.page = clamp(+t.value | 0, 1, 99);
  else if (f === 'mac') ATEM.mac = clamp(+t.value | 0, 1, 8);
  else if (t.dataset.atn !== undefined) ATEM.names[+t.dataset.atn] = t.value.trim().slice(0, 24) || `Ingang ${+t.dataset.atn + 1}`;
  else return;
  live.atem.ok = null; atemSave(); renderAtem(); sendTally(true);
});
atemUi();
/* ================= alle instellingen op de iPad =================
   De iPad vraagt een pagina op en krijgt een lijst met velden; bij elk veld hoort hier één functie die de wijziging uitvoert.
   Anders dan op de Mac begint er nooit vanzelf iets op de tv door iets in te stellen: dat vraagt de iPad altijd eerst.
   Foto's en de geheime naam gaan alleen rechtstreeks over de wifi, nooit via internet. */
const instVeld = { onthul: [['pname', 'Naam', 40]], prins: [['pname', 'Naam', 40]], brief: [['brief', 'Tekst brief', 90]], nieuws: [['nieuws', 'Breakend-nuuts-balk', 120]], timelapse: [['tl', 'Tekst', 40]], loterij: [['num', 'Nummer', 6]], applaus: [['aword', 'Grote tekst (leeg = APPLAUS!)', 24], ['applaus', 'Onderregel', 60]], tekst: [['text', 'Tekst', 90]], elfelf: [['tgt', 'Aftrap om (bv. 14:11)', 5]], brievenbus: [['post', 'Tekst brief', 90]], meter: [['mtitle', 'Titel', 40]], videobel: [['caller', 'Wie belt', 50], ['csub', 'Onderregel', 70]], gsm: [['gsmWie', 'Wie wordt er gebeld', 14]], merci: [['bdP', 'Naam oud-Jeugprins', 24], ['bdA', 'Naam oud-Adjudant', 24], ['bdR', 'Regel onder MERCI!', 40]], duif: [['vkJ', 'Jongen: hoe verkleed', 30], ['vkM', 'Meisje: hoe verkleed', 30]], welkom: [['wtime', 'Tijdregel', 60], ['wmsg', 'Berichtjes (scheiden met |)', 300]], live: [['rep', 'Reporters', 80]] };
function instZetVeld(k, v) { v = String(v ?? '').trim(); if (k === 'num') live.numDb = false; if (zTextKey(k)) zaalText(k, v); else { S.zaal[k] = v.slice(0, 120); save(); } }
function instDuur(k, next, sec) {
  const m = new Map(String(S.zaal.znext || '').split(';').filter(Boolean).map((p) => { const [a, ...r] = p.split(':'); return [a, r.join(':')]; })), n = String(sec ?? '').trim().replace(',', '.'), s = n === '' || !isFinite(+n) ? '' : clamp(+n, 0, 3600);
  if (next && window.ZaalAnim.SCENES.some(([q]) => q === next)) m.set(k, `${next}:${s}`); else if (s !== '') m.set(k, `:${s}`); else if (k === 'kaart' || k === 'live') m.set(k, ''); else m.delete(k);
  S.zaal.znext = [...m].map(([a, b]) => `${a}:${b}`).join(';'); save();
}
const instMini = (img) => { if (!img) return ''; try { const c = document.createElement('canvas'); c.width = 128; c.height = 96; const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, s = Math.max(128 / w, 96 / h); c.getContext('2d').drawImage(img, (128 - w * s) / 2, (96 - h * s) / 2, w * s, h * s); return c.toDataURL('image/jpeg', 0.6); } catch (e) { return ''; } };
/* confirm() zou de Mac (en dus de tv) stilzetten tot iemand daar klikt: de iPad heeft de vraag dan al gesteld */
function instStil(fn) { const o = window.confirm; window.confirm = () => true; try { return fn(); } finally { window.confirm = o; } }
function instPag(pag, dicht) {
  const [srt, a0, b0] = String(pag).split(':'), z = S.zaal, A = window.ZaalAnim, R = [], doe = {}, P = { p: pag, t: '', r: R, doe };
  const add = (y, id, l, v, zet, x) => { R.push({ y, ...(id ? { i: id } : {}), l, ...(v !== undefined ? { v } : {}), ...x }); if (id && zet) doe[id] = zet; };
  const kop = (t) => add('h', '', t), uitleg = (t) => add('p', '', t), nav = (p, l, x) => add('nav', '', l, undefined, null, { p, ...x });
  const tekst = (id, l, v, max, zet, x) => add('t', id, l, String(v ?? ''), zet, { max, ...x }), aan = (id, l, v, zet) => add('c', id, l, v ? 1 : 0, zet), kies = (id, l, v, o, zet, x) => add('s', id, l, String(v ?? ''), zet, { o, ...x }), knop = (id, l, zet, x) => add('k', id, l, undefined, zet, x);
  const fotos = () => live.media.filter((m) => m.kind === 'image').map((m) => [m.id, m.name]);
  const foto = (id, l, v, img, zet) => (dicht ? add('f', id, l, v || '', zet, { o: fotos(), m: v ? instMini(img) : '' }) : null);
  const geenFoto = () => { if (!dicht) uitleg('Foto\'s kiezen kan zodra de iPad rechtstreeks via de wifi verbonden is (bovenin staat dan 📶). Zo gaan foto\'s nooit over internet.'); };
  const speelt = (k) => z.scene === k;
  /* een keuze die de animatie opnieuw laat beginnen: alleen als hij nu speelt, en pas na een ja */
  const metHerstart = (k, zet) => (v, ok) => { if (speelt(k) && !ok) return { vraag: `${zName(k)} staat nu op de tv en begint opnieuw. Doorgaan?` }; zet(v); save(); if (speelt(k)) zaalGo(k); };

  if (srt === 'geluid') {
    P.t = 'Geluid en tikken'; const c = window.RegieSfx?.cfg || { on: true, vol: 0.8 };
    aan('on', 'Geluid bij animaties', c.on, (v) => RegieSfx.setOn(!!v)); add('r', 'vol', 'Volume', Math.round(c.vol * 100), (v) => RegieSfx.setVol(clamp(+v || 0, 0, 100) / 100), { a: 0, b: 100, st: 1, e: '%' }); knop('test', 'Geluid testen', (v, ok) => { if (!ok) return { vraag: 'Je hoort het geluid in de zaal. Doorgaan?' }; RegieSfx.test(); });
    kop('Ansichtkaart, Live vanoet en act'); kies('hand', 'Volgende stap', z.zhand === 'auto' ? 'auto' : '', [['', 'Zelf tikken'], ['auto', 'Vanzelf']], (v) => { z.zhand = v === 'auto' ? 'auto' : ''; save(); });
    kop('Oefenen'); aan('oefen', 'Oefenmodus', z.oefen, (v) => { z.oefen = v ? '1' : ''; save(); });
    if (live.oefa) knop('oefx', 'Stop oefenavond', () => oefAvond()); else [['oef12', 'Oefenavond snel', 12], ['oef30', 'Oefenavond rustig', 30]].forEach(([i, l, t]) => knop(i, l, (v, ok) => { if (!ok) return { vraag: 'Het hele draaiboek speelt dan vanzelf af op de tv. Alleen vóór de show. Doorgaan?' }; oefAvond(t); }));
  } else if (srt === 'beeld') {
    P.t = 'Beeldkwaliteit'; const bezig = () => { if (live.recorder || live.whip) throw new Error('Stop eerst de opname'); };
    kies('res', 'Resolutie', S.res, [['720', '720p'], ['1080', '1080p'], ['2160', '4K'], ['4320', '8K']], (v, ok) => { bezig(); if (String(v) === S.res) return; if (!ok) return { vraag: 'Het beeld op de tv kan even haperen. Doorgaan?' }; setRes(v); save(); });
    kies('fps', 'Beelden per seconde', S.fps, [['25', '25'], ['30', '30'], ['60', '60']], (v) => { bezig(); if ([25, 30, 60].includes(+v)) { S.fps = +v; perfWarned = false; bewReset(); save(); } });
    if (live.perfMs) uitleg(`De Mac gebruikt nu ${Math.round(live.perfMs / (10 / S.fps))}% van de tijd per beeld. Boven 100% gaat het beeld schokken.`);
    aan('bewaak', 'Bewaker tegen haperen', S.bewaak !== false, (v) => { S.bewaak = !!v; bewReset(); save(); });
    aan('lite', 'Lichte modus', S.lite, (v) => { S.lite = !!v; perfWarned = true; save(); }); aan('gpu', 'Grafische chip gebruiken', S.gpu, (v, ok) => { if (!!v === S.gpu) return; if (!ok) return { vraag: 'Het beeld op de tv kan even haperen. Doorgaan?' }; S.gpu = !!v; initGL(); save(); }); aan('cam', 'Camera van de Mac', S.macCam, (v) => { if (!!v !== !!S.macCam) macCamZet(); });
  } else if (srt === 'db') {
    P.t = 'Draaiboek'; aan('follow', 'Zaal-tv loopt mee', DB_.follow, (v) => { DB_.follow = !!v; dbSave(); }); aan('mic', 'Meeluisteren met de microfoon', DB_.listen && live.sr, (v) => dbListen(!!v)); aan('cue', 'Volgende beeld klaarzetten', CUE.on, (v) => { if (!!v !== !!CUE.on) ctlExtra('cue'); });
    kop('De punten'); DRAAIBOEK.forEach((x, i) => nav(`d:${i}`, x.t, { n: i + 1, s: x.z ? zName(x.z) + (ZLOC_Z.includes(x.z) && x.loc != null ? ` · ${ZLOCS[x.loc]}` : '') : 'geen animatie', kl: dbColOf(i), nu: i === DB_.idx ? 1 : 0 }));
    kop('Alles tegelijk'); knop('kleur', 'Geef alles een kleur', (v, ok) => { if (!ok) return { vraag: 'Kleuren die je zelf hebt gekozen worden overschreven. Doorgaan?' }; instStil(dbColAll); });
    if (localStorage.getItem('regiebank-dbeigen')) knop('std', 'Terug naar het standaard-draaiboek', (v, ok) => { if (!ok) return { vraag: 'Al je eigen aanpassingen in het draaiboek gaan weg, ook de lotnummers. Zeker weten?' }; renderDbEd(); instStil(() => $('#dbEd [data-dbe="std"]').click()); }, { rood: 1 });
  } else if (srt === 'd' && DRAAIBOEK[+a0]) {
    const i = +a0, x = DRAAIBOEK[i], klik = (k) => { renderDbEd(); instStil(() => $(`#dbEdList [data-dbr="${i}"] [data-dbe="${k}"]`)?.click()); }, klaar = () => dbEdSave(!$('#dbEd').hidden);
    P.t = `Punt ${i + 1}`; P.terug = 'db'; tekst('t', 'Titel', x.t, 80, (v) => { x.t = v.trim() || 'Zonder titel'; klaar(); }); tekst('n', 'Uitleg voor de crew', x.n, 300, (v) => { x.n = v.trim(); klaar(); }, { lang: 1 });
    if (i) tekst('sp', 'Wanneer druk je voor dit punt?', spiekVan(x), 120, (v) => spiekZet(x, v), { ph: 'Staat in de groene knop' });
    if (x.z === 'tekst' || x.z === 'loterij') tekst('tx', x.z === 'loterij' ? 'Lotnummer' : 'Tekst in beeld', x.tx, 90, (v) => { v = v.trim(); if (x.z === 'loterij') { vulZet(`d:${i}`, v); return; } if (v) x.tx = v; else delete x.tx; klaar(); }, x.z === 'loterij' ? { num: 1, max: 6 } : {});
    add('a', 'z', 'Animatie', x.z || '', (v) => { if (v && !A.SCENES.some(([q]) => q === v)) return; x.z = v; if (!ZLOC_Z.includes(v)) delete x.loc; klaar(); }, { leeg: 'Geen animatie' });
    if (x.z) nav(`a:${x.z}${ZLOC_Z.includes(x.z) ? `:${x.loc ?? 0}` : ''}`, `Instellingen van ${zName(x.z)}`);
    if (ZLOC_Z.includes(x.z)) kies('loc', 'Plaats', x.loc ?? -1, [['-1', 'Geen'], ...ZLOCS.map((n, k) => [String(k), n])], (v) => { if (+v >= 0 && +v < 5) x.loc = +v; else delete x.loc; klaar(); });
    kies('atem', 'ATEM-ingang', x.atem || 0, [['0', 'Niet wisselen'], ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => [String(n), `${n} · ${ATEM.names[n - 1]}`])], (v) => { v = +v | 0; if (v >= 1 && v <= 8) x.atem = v; else delete x.atem; klaar(); });
    add('kl', 'kl', 'Kleur', dbColOf(i), (v) => { dbColSet(i, String(v)); renderDb(); }, { o: DBCOLS }); if (i) tekst('w', 'Eigen woorden voor meeluisteren (komma ertussen)', DB_OWN[i] || '', 200, (v) => { v = v.trim(); if (v) DB_OWN[i] = v; else delete DB_OWN[i]; try { localStorage.setItem('regiebank-dbwords', JSON.stringify(DB_OWN)); } catch (e) { /* */ } });
    kop('Volgorde'); if (i) knop('up', '↑ Eerder in de show', () => { klik('up'); return { naar: `d:${i - 1}` }; }); if (i < DRAAIBOEK.length - 1) knop('down', '↓ Later in de show', () => { klik('down'); return { naar: `d:${i + 1}` }; });
    knop('ins', 'Nieuw punt hierna', () => { klik('ins'); return { naar: `d:${i + 1}` }; }); if (DRAAIBOEK.length > 1) knop('del', 'Dit punt weghalen', (v, ok) => { if (!ok) return { vraag: `Punt ${i + 1} ‘${x.t}’ weghalen uit het draaiboek?` }; klik('del'); return { naar: 'db' }; }, { rood: 1 });
  } else if (srt === 'x' && A.SCENES.some(([q]) => q === a0)) {
    const k = a0, O = z.txo || {}, loc = b0 === undefined ? z.loc | 0 : clamp(+b0 | 0, 0, 4); P.t = `Teksten · ${zName(k)}`; P.terug = `a:${k}${b0 === undefined ? '' : `:${loc}`}`;
    const L = live.instX?.p === `${k}:${loc}` ? live.instX.L : []; uitleg(L.length ? 'Verander wat je wilt. Leeg maken en opslaan haalt de tekst weg. Met Herstel komt de oude terug.' : 'Deze animatie heeft geen eigen tekst.');
    L.forEach((t, j) => tekst(`x${j}`, txNaam(t), O[t] ?? txDef(t), 300, (v, ok, m) => { if (m && m !== t) throw new Error('De pagina was verouderd'); txSet(t, v); TXED.cache = {}; }, { st: txDef(t), k: t }));
  } else if (srt === 'a' && A.SCENES.some(([q]) => q === a0)) {
    const k = a0, plaats = ZLOC_Z.includes(k), loc = plaats ? clamp(b0 === undefined ? z.loc | 0 : +b0 | 0, 0, 4) : -1, weg = zIsHidden(k); P.t = zName(k); P.terug = 'anim'; P.img = k;
    if (speelt(k)) uitleg('● Deze animatie staat nu op de tv. Wat je aanpast zie je meteen.');
    if (weg) { knop('terug', 'Terugzetten', () => { z.zhide = zHidden().filter((q) => q !== k).join(','); logEv(`Zaal-tv: animatie ${zName(k)} teruggezet (iPad)`); save(); }); return P; }
    if (plaats) {
      R.push({ y: 'pl', l: 'Plaats', v: loc, o: ZLOCS, p: `a:${k}:` }); const zetAct = (v) => { v = v.trim().slice(0, 120); if ((z.loc | 0) === loc) zaalText('act', v); else { z.acts = { ...(z.acts || {}), [loc]: v }; save(); } };
      tekst('act', `Act-tekst ${ZLOCS[loc]}`, (z.acts || {})[loc] || '', 120, zetAct, { ph: A.LOCS[loc]?.act || '' });
    }
    if (k === 'prins' || k === 'onthul') {
      kies('ptitle', 'Wie wordt uitgeroepen?', z.ptitle || 'Jeugprins', [['Jeugprins', 'Jeugprins'], ['Adjudant', 'Adjudant']], (v) => { z.ptitle = v === 'Adjudant' ? 'Adjudant' : 'Jeugprins'; save(); });
      add('g', 'pname', 'Geheime naam', z.pname ? 1 : 0, dicht ? (v) => { if (speelt(k) && !String(v).trim()) throw new Error('Kan niet leeg terwijl hij speelt'); zaalText('pname', String(v).trim().slice(0, 40)); } : null, { max: 40, dicht: dicht ? 1 : 0 });
    } else (instVeld[k] || []).forEach(([f, l, m]) => tekst(`f_${f}`, l, z[f], m, (v) => instZetVeld(f, v), f === 'num' ? { num: 1 } : {}));
    if (k === 'prins') kies('pman', 'Tempo van de 11 punten', z.pman ? '1' : '', [['1', 'Zelf klikken'], ['', 'Automatisch']], metHerstart(k, (v) => { z.pman = v ? '1' : ''; }));
    if (k === 'vrijthof') kies('vrman', 'Wanneer vinden ze het Vrijthof?', z.vrman ? '1' : '', [['1', 'Zelf bepalen'], ['', 'Vanzelf na 38 s']], metHerstart(k, (v) => { z.vrman = v ? '1' : ''; }));
    if (k === 'elfelf') kies('akk', 'Bij 0:12', z.akk === 'uit' ? 'uit' : '', [['', 'Wacht op akkoord'], ['uit', 'Loopt vanzelf door']], (v) => { z.akk = v === 'uit' ? 'uit' : ''; save(); });
    if (k === 'meter') { kies('msrc', 'Microfoon', z.msrc || '', [['', 'Automatisch'], ['laptop', 'Laptop'], ['phone', 'Telefoon in de zaal']], (v) => { z.msrc = ['laptop', 'phone'].includes(v) ? v : ''; save(); }); add('r', 'msens', 'Gevoeligheid', +z.msens || 0, (v) => { z.msens = String(clamp(+v || 0, -20, 20)); save(); }, { a: -20, b: 20, st: 1, e: ' dB' }); }
    if (k === 'videobel') {
      const reeks = (f, l, a, b, d) => add('r', f, l, +(z[f] || d), (v) => { z[f] = String(clamp(+v || 0, a, b)); save(); }, { a, b, st: 0.01, e: '' });
      kies('vbFm', 'Versiering', z.vbFm || '', [['', 'Per gesprek meer'], ['0', 'Niets'], ['1', 'Slinger'], ['2', 'Ballonnen'], ['3', 'Confetti']], (v) => { z.vbFm = v; z.vbFeest = vbFeestOf(DB_.idx); save(); }); kies('talkw', 'Wie praat', z.talkw || '', [['', 'Om de beurt'], ['min', 'Minister'], ['bm', 'Burgemeester'], ['stil', 'Stil']], (v) => { z.talkw = v; save(); }); kies('vbOph', 'Ophangen', z.vbOph || '', [['', 'Zelf drukken'], ['uit', 'Niet ophangen']], (v) => { z.vbOph = v === 'uit' ? 'uit' : ''; save(); }); kies('vbLay', 'Indeling', z.vbLay || '', [['', 'Klein venster'], ['naast', 'Naast elkaar']], (v) => { z.vbLay = v; save(); });
      reeks('vbCs', 'Grootte minister', 0.6, 1.6, 1); if (z.vbLay !== 'naast') reeks('vbW', 'Venster burgemeester', 0.2, 0.55, 0.3); reeks('vbBs', 'Grootte burgemeester', 0.6, 1.6, 1);
      kies('callIn', 'Beeld van de minister', +z.callIn || 0, [['0', z.callImg ? 'Foto' : 'Getekend'], ...S.inputs.map((x, i) => [String(i + 1), `${i + 1} ${x.name}`])], (v) => { z.callIn = clamp(+v | 0, 0, N); save(); });
      kop('Foto\'s'); geenFoto(); foto('callImg', 'Minister', z.callImg, callPic.img, (v) => { z.callImg = v; if (v) z.callIn = 0; callPicLoad(); save(); }); if (z.callImg) { kies('callFace', 'Weergave', z.callFace === 'heel' ? 'heel' : '', [['', 'Gezicht in poppetje'], ['heel', 'Hele foto']], (v) => { z.callFace = v; save(); }); }
      foto('bmImg', 'Burgemeester', z.bmImg, bmPic.img, (v) => { z.bmImg = v; callPicLoad(); save(); });
      [['c', 'minister', z.callImg && z.callFace !== 'heel'], ['b', 'burgemeester', z.bmImg]].forEach(([q, n, on]) => { if (!on) return; const id = q === 'c' ? z.callImg : z.bmImg, set = String(z[q === 'c' ? 'cmouth' : 'bmouth'] || '').split('|')[0] === id; reeks(q + 'fz', `Gezicht ${n}: grootte`, 0.05, 1.2, 0.5); reeks(q + 'fx', `Gezicht ${n}: links/rechts`, 0.1, 0.9, 0.5); reeks(q + 'fy', `Gezicht ${n}: op/neer`, 0.1, 0.9, 0.5); if (!set) reeks(q + 'my', `Gezicht ${n}: mond`, 0.2, 0.9, 0.5); }); if (z.callImg || z.bmImg) uitleg('De mond precies aanwijzen op de foto doe je op de Mac.');
    }
    if (k === 'paparazzi') {
      kies('ppman', 'Wie komt', z.ppman ? '1' : '', [['1', 'Zelf kiezen'], ['', 'Automatisch op volgorde']], metHerstart(k, (v) => { z.ppman = v ? '1' : ''; }));
      const W = papaWho(); if (W.length > 1) { kop('Volgorde'); W.forEach(([, n], i) => add('o', `o${i}`, n, i + 1, (v) => papaMove(i, i + (+v < 0 ? -1 : 1)), { eind: i === W.length - 1 ? 1 : 0 })); }
      kop('Foto\'s en namen'); geenFoto(); const Q = papaArr(), vol = Q.filter((q) => q.img).length; Q.forEach((q, i) => { if (i > vol + 1 && !q.img && !q.cap) return; foto(`p${i}`, `Foto ${i + 1}`, q.img, papaPics[i].img, (v) => { papaArr()[i].img = v; papaLoad(); save(); }); tekst(`n${i}`, `Naam bij foto ${i + 1}`, q.cap, 30, (v) => { papaArr()[i].cap = v.trim().slice(0, 30); save(); }); });
    }
    if (k === 'kaart') {
      kop(`Foto's van ${ZLOCS[loc]}`); geenFoto(); kfArr(loc).forEach((q, i) => { foto(`k${i}`, `Foto ${i + 1}`, q.img, kfPics[loc][i].img, (v) => { kfArr(loc)[i].img = v; kfLoad(); save(); }); tekst(`c${i}`, `Bijschrift ${i + 1}`, q.cap, 30, (v) => { kfArr(loc)[i].cap = v.trim().slice(0, 30); save(); }, { ph: A.LOCS[loc]?.fc?.[i] || '' }); aan(`b${i}`, `Foto ${i + 1} stort in`, q.boom, (v) => { kfArr(loc)[i].boom = v ? '1' : ''; save(); }); if (A.leeft?.(kfPics[loc][i].img)) aan(`l${i}`, `Foto ${i + 1} komt tot leven`, q.leef !== '0', (v) => { kfArr(loc)[i].leef = v ? '' : '0'; save(); }); });
    }
    if (k !== 'intro' && k !== 'ident') nav(`x:${k}${plaats ? `:${loc}` : ''}`, 'Alle teksten in beeld');
    const r = zNextOf(k);
    kop('Verloop'); aan('snd', 'Geluid bij deze animatie', !window.RegieSfx?.isMuted?.(k), (v) => { RegieSfx.setMute(k, !v); window.dispatchEvent(new CustomEvent('regiebank-sfxmute')); }); kies('ztr', 'Hoe komt hij in beeld', A.ZTR_OF(z, k), A.ZTR, (v) => { const m = new Map(String(z.ztr || '').split(';').filter(Boolean).map((p) => p.split(':'))); if (v === 'fade') m.delete(k); else if (A.ZTR.some(([q]) => q === v)) m.set(k, v); z.ztr = [...m].map((p) => p.join(':')).join(';'); save(); });
    add('a', 'next', 'Wat komt er daarna vanzelf', r?.next || '', (v) => instDuur(k, v, zSecRaw(k) ?? ''), { leeg: 'Niets, blijft staan', niet: k }); tekst('sec', 'Na hoeveel seconden', zSecRaw(k) ?? '', 6, (v) => instDuur(k, zNextOf(k)?.next || '', v), { num: 1, ph: `Leeg = ${ZNEXT_DEF[k] ?? 6} s` });
    tekst('note', 'Notitie voor jezelf (niet op de tv)', ZN[k] || '', 80, (v) => { v = v.trim(); if (v) ZN[k] = v; else delete ZN[k]; znSave(); });
    kop(''); knop('start', '▶ Nu op de tv zetten', (v, ok) => { if (!ok) return { vraag: `${zName(k)} meteen op de tv zetten?` }; if (plaats) { z.loc = loc; zActSync(); } zaalGo(k); save(); });
    if (k !== 'logo') knop('weg', 'Animatie verwijderen', (v, ok) => { if (!ok) return { vraag: `${zName(k)} verwijderen? Je kunt hem later terugzetten.` }; const h = zHidden(); if (!h.includes(k)) h.push(k); z.zhide = h.join(','); if (live.zedit === k) live.zedit = null; if (speelt(k)) zaalGo('logo'); logEv(`Zaal-tv: animatie ${zName(k)} verwijderd (iPad)`); save(); return { naar: 'anim' }; }, { rood: 1 });
  } else {
    P.p = 'anim'; P.t = 'Animaties'; P.g = A.SCENES.filter(([q]) => q !== 'eigen').map(([q, n]) => [q, n, zIsHidden(q) ? 1 : 0, speelt(q) ? 1 : 0]);
  }
  return P;
}
function instStuur(m, o) {
  const msg = { type: 'inst', to: m.from, ...o };
  try { if (m._dc) lnSend(m.from, msg); else if (m._bc) live.bc?.postMessage(msg); else live.sig?.send(msg); } catch (e) { /* */ }
}
function instToon(m, pag, x) { const { doe, ...P } = instPag(pag, m._dc || m._bc); instStuur(m, { pag: P, an: window.ZaalAnim.SCENES.filter(([q]) => q !== 'eigen' && !zIsHidden(q)).map(([q, n]) => [q, n]), ...x }); }
/* de teksten zoeken = de animatie op 11 momenten tekenen: één per keer, zodat de tv intussen gewoon doorloopt */
async function instTeksten(m, pag, n) {
  const [, k, b0] = String(pag).split(':'), z = S.zaal, loc = b0 === undefined ? z.loc | 0 : clamp(+b0 | 0, 0, 4), set = new Set(), A = window.ZaalAnim, st = { ...z, loc, act: (z.acts || {})[loc] || '', txo: {}, pname: '' };
  for (const s of A.TX_SEC) { A.texts(k, st, [s]).forEach((t) => set.add(t)); await new Promise((r) => setTimeout(r, 45)); }
  const al = (instVeld[k] || []).map(([f]) => String(z[f] || '').toLowerCase()).filter(Boolean); live.instX = { p: `${k}:${loc}`, L: [...set].filter((t) => !al.includes(t.toLowerCase())) }; instToon(m, pag, { n });
}
function instCtl(m) {
  const v = m.v; if (!Array.isArray(v) || !window.ZaalAnim) return;
  if (v[0] === 'lees' && /^x:/.test(v[1]) && window.ZaalAnim.SCENES.some(([q]) => q === String(v[1]).split(':')[1])) { instTeksten(m, v[1], v[2]); return; }
  if (v[0] === 'lees') { instToon(m, v[1], { n: v[2] }); return; }
  if (v[0] !== 'zet') return; const [, pag, id, w, ok, sleutel, n] = v;
  try {
    const f = instPag(pag, m._dc || m._bc).doe[String(id)]; if (!f) throw new Error('Dit staat er niet meer');
    const r = f(typeof w === 'string' ? w.slice(0, 300) : w, !!ok, sleutel); if (r && r.vraag) { instStuur(m, { vraag: r.vraag, i: id, n }); return; }
    if (paneOn('keys')) renderKeysPane(); if (paneOn('out')) renderOut(); vulBadge(); sendTally(true); instToon(m, (r && r.naar) || pag, { klaar: id, n });
  } catch (e) { live.ctlNee = 'inst'; instStuur(m, { fout: e.message || 'Niet gelukt', i: id, n }); }
}
/* foto vanaf de iPad: komt in stukjes binnen, alleen rechtstreeks over de wifi */
async function instFoto(m) {
  if (!(m._dc || m._bc) || !Array.isArray(m.v)) return; const [n, i, tot, d, pag, id] = m.v; if (!(tot > 0 && tot < 200) || typeof d !== 'string') return;
  if (!live.instF || live.instF.n !== n || live.instF.van !== m.from) live.instF = { n, van: m.from, d: [] }; const F = live.instF; F.d[i] = d; if (F.d.filter((q) => q != null).length < tot) return; live.instF = null;
  try {
    const url = F.d.join(''); if (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(url)) throw new Error('Dit is geen foto');
    const blob = await (await fetch(url)).blob(), q = await addMedia(new File([blob], `iPad ${new Date().toLocaleTimeString('nl-NL', { hour12: false })}.jpg`, { type: 'image/jpeg' })); if (!q?.id) throw new Error('De foto kon niet bewaard worden');
    const f = instPag(pag, true).doe[String(id)]; if (!f) throw new Error('Dit staat er niet meer'); f(q.id, true); await new Promise((r) => setTimeout(r, 500)); if (paneOn('keys')) renderKeysPane(); sendTally(true); instToon(m, pag, { klaar: id, n });
  } catch (e) { instStuur(m, { fout: e.message || 'Niet gelukt', i: id, n }); }
}
/* ===== Soepeltest: speelt elke animatie van het draaiboek kort af en meet of het beeld soepel loopt, op de tv als die open is.
   Hapert er iets, dan zoekt hij de lichtste nodige stand en onthoudt die (de bewaker begint daar de volgende keer mee). Tijdens de test wordt er niets opgeslagen */
const SOEP_KEY = 'regiebank-soepel', SOEP_NM = ['', '30 beelden', 'iets kleiner getekend', 'kleiner getekend'];
let SOEP = null; try { SOEP = JSON.parse(localStorage.getItem(SOEP_KEY) || 'null'); if (!Array.isArray(SOEP?.rij)) SOEP = null; } catch (e) { /* */ }
function soepLaad() { if (SOEP && SOEP.fps === S.fps) for (const [k, l] of Object.entries(SOEP.per || {})) if (l > 0 && l < 4) BEW.per[k] = l; }
/* alle beelden uit het draaiboek, met wat er vanzelf of met VERDER na komt; dezelfde animatie met dezelfde plaats maar één keer */
function soepLijst() {
  const L = [], had = {}, i0 = DB_.idx, l0 = S.zaal.loc, kan = (k) => !zIsHidden(k) && window.ZaalAnim?.SCENES.some(([q]) => q === k);
  DRAAIBOEK.forEach((it, i) => {
    let k = it.z, n = 0; DB_.idx = i; if (it.loc != null) S.zaal.loc = it.loc;
    while (k && n++ < 5) { const id = ZLOC_Z.includes(k) || k === 'act' || k === 'live' ? `${k}|${S.zaal.loc}` : k; if (kan(k) && !had[id]) { had[id] = 1; L.push({ k, loc: S.zaal.loc, p: i + 1, i, tx: it.tx }); } const j = zNextOf(k)?.next; if (!j || j === k) break; k = j; }
  });
  DB_.idx = i0; S.zaal.loc = l0; return L;
}
const soepNaam = (q) => anScene(q.k) + (ZLOC_Z.includes(q.k) || q.k === 'act' || q.k === 'live' ? ` · ${ZLOCS[q.loc]}` : '');
const soepTv = () => (live.outs || []).find((o) => o.zaal && !o.win.closed);
/* beelden tellen: de momenten waarop er echt een nieuw beeld stond, op de Mac en in het tv-venster zelf */
function soepTel(P) {
  const o = soepTv(); let was = 0;
  const tik = () => { if (live.soep !== P || o.win.closed) return; if (anB && anB.t !== was) { was = anB.t; P.tv.push(performance.now()); } try { o.win.requestAnimationFrame(tik); } catch (e) { /* */ } };
  if (o) try { o.win.requestAnimationFrame(tik); } catch (e) { /* */ }
}
function soepReken(T, a, b, doel) {
  const q = T.filter((t) => t >= a && t <= b), g = [a, ...q, b]; let hik = 0, lang = 0;
  for (let i = 1; i < g.length; i++) { const d = g[i] - g[i - 1]; if (d > Math.max(110, 3300 / doel)) hik++; lang = Math.max(lang, d); }
  const fps = q.length * 1000 / (b - a); return { fps, hik, lang, goed: fps >= doel * 0.87 && (!hik || (hik === 1 && lang < 170)) };
}
async function soepMeet(P, q, deel, st) {
  const z = S.zaal, nu = Date.now();
  BEW.per[q.k] = st; z.loc = q.loc; zActSync(); if (q.tx && q.k === 'tekst') z.text = q.tx; if (q.tx && q.k === 'loterij') z.num = String(q.tx).replace(/[^0-9]/g, '').slice(0, 6);
  if (q.k === 'videobel') z.vbFeest = vbFeestOf(q.i);
  const d = zDurOf(q.k), dur = d > 0 ? d : 14, t0 = Math.round(nu - dur * deel * 1000);
  Object.assign(z, { scene: q.k, prev: '', prevT0: 0, t0, vbH: 0, vrT: 0, pps: [], mcT: q.k === 'merci' && deel > 0.7 ? nu - 1500 : 0, ptap: q.k === 'prins' ? Array.from({ length: Math.round(1 + deel * 9) }, (_, i, a) => nu - 700 * (9 - i)) : [] });
  await sleep(P.snel ? 500 : 1300); if (P.stop) return null;
  /* venster even weg of een ander bureaublad: wachten, anders lijkt alles te haperen */
  while (document.hidden && !P.stop) { P.wacht = true; soepTeken(); await sleep(400); } if (P.wacht) { P.wacht = false; await sleep(1200); }
  const a = performance.now(); P.mac = []; P.tv.length = 0; await sleep(P.snel ? 700 : 1700); if (P.stop) return null;
  const b = performance.now(), doel = doelFps(), M = soepReken(P.mac, a, b, doel), V = P.tv.length > 2 ? soepReken(P.tv, a, b, doel) : null; if (V) P.tvOk++;
  return { ...(V && V.fps < M.fps ? V : V && V.hik > M.hik ? V : M), st, deel };
}
async function soepStart(snel) {
  if (live.soep || !anOn()) return; if (live.probe || live.stest || live.oefa) { toast('Stop eerst de andere test'); return; } if (live.recorder || live.whip) { toast('Stop eerst de opname of stream'); return; }
  if (live.pauze) { pauzeWarn(); return; } if (live.panic) { toast('Zet eerst de noodknop uit'); return; }
  const L = soepLijst(), P = live.soep = { L, n: 0, rij: [], mac: [], tv: [], tvOk: 0, stop: false, snel: !!snel, t0: Date.now(), tvAan: !!soepTv() }, z0 = { ...S.zaal }, per0 = { ...BEW.per }, ns0 = window.__rbNoSave;
  autoSave(true); window.__rbNoSave = 1; window.regiebankStil = true; BEW.per = {}; Object.assign(S.zaal, { pname: '', oefen: '1', vrman: '', ppman: '', pman: '' });
  logEv('Soepeltest gestart'); soepTel(P); soepTeken(); sendTally(true);
  const per = {}, sts = S.fps > 30 ? [0, 1, 2, 3] : [0, 2, 3];
  try {
    for (const q of L) {
      if (P.stop) break; P.nu = q; soepTeken();
      const s0 = per[q.k] || 0; let W = null;
      for (const deel of [0.12, 0.45, 0.8]) { let m = await soepMeet(P, q, deel, s0); if (P.stop) break; if (m && !m.goed && m.fps >= doelFps() * 0.87) { const m2 = await soepMeet(P, q, deel, s0); /* één tik: nog eens kijken of het echt zo is */ if (P.stop) break; if (m2 && (m2.goed || m2.hik < m.hik)) m = m2; } if (m && (!W || (W.goed && !m.goed) || (W.goed === m.goed && m.fps < W.fps))) W = m; }
      if (P.stop || !W) break;
      let best = W;
      if (!W.goed) for (const st of sts.filter((x) => x > s0)) { P.zoek = st; soepTeken(); const m = await soepMeet(P, q, W.deel, st); if (P.stop || !m) break; if (m.goed) { best = m; break; } if (m.fps > best.fps * 1.15) best = m; }
      P.zoek = 0; if (P.stop) break;
      per[q.k] = Math.max(per[q.k] || 0, best.st); P.n++;
      P.rij.push({ p: q.p, t: soepNaam(q), k: q.k, st: best.st, fps: Math.round(best.fps), hik: best.hik, eerst: Math.round(W.fps), r: best.goed ? 'ok' : best.fps >= 18 ? 'warn' : 'bad' }); soepTeken();
    }
  } catch (e) { console.warn('soepeltest', e); P.stop = true; P.fout = true; }
  const klaar = !P.stop, S0 = S.zaal; for (const k of Object.keys(S0)) if (!(k in z0)) delete S0[k]; Object.assign(S0, z0); live.znDone = S0.t0; live.soep = null; window.regiebankStil = false; if (ns0) window.__rbNoSave = ns0; else delete window.__rbNoSave;
  BEW.per = per0; BEW.was = {}; BEW.vast = {}; BEW.k = '';
  if (klaar) {
    for (const k of Object.keys(per)) if (!per[k]) delete per[k];
    /* de stand geldt voor de hele animatie: is die bij een andere plaats lichter gezet, dan staat dat er overal bij */
    P.rij.forEach((q) => { q.st = per[q.k] || 0; });
    SOEP = { t: Date.now(), fps: S.fps, tv: P.tvOk > L.length, per, rij: P.rij }; try { localStorage.setItem(SOEP_KEY, JSON.stringify(SOEP)); } catch (e) { toast('Bewaren lukte niet: de lijst geldt tot je de regiebank sluit'); }
    S.bewaak = true; BEW.per = {}; soepLaad(); live.soepGestopt = '';
  } else live.soepGestopt = P.fout ? 'Er ging iets mis tijdens de test. Er is niets veranderd.' : 'Gestopt. Er is niets veranderd.';
  logEv(klaar ? `Soepeltest klaar: ${soepSom().txt}` : 'Soepeltest gestopt'); save(); sendTally(true); soepTeken(); showPerf(); chkBadge();
}
function soepStop() { const P = live.soep; if (P) P.stop = true; }
const soepSom = () => { const n = (r) => SOEP.rij.filter((q) => q.r === r).length, a = n('ok'), b = n('warn'), c = n('bad'); return { st: c ? 'bad' : b ? 'warn' : 'ok', txt: !b && !c ? `Alles soepel (${a})` : [`${a} soepel`, b ? `${b} ${b > 1 ? 'haperen' : 'hapert'} af en toe` : '', c ? `${c} ${c > 1 ? 'haperen' : 'hapert'}` : ''].filter(Boolean).join(', ') }; };
const soepWoord = (q) => (q.r === 'ok' ? (q.st ? `Soepel · lichter gezet: ${SOEP_NM[q.st]}` : 'Soepel') : `${q.r === 'warn' ? 'Hapert af en toe' : 'Hapert'}${q.st ? ` · al lichter gezet: ${SOEP_NM[q.st]}` : ''}`);
function soepTeken() {
  const m = $('#soep'), P = live.soep, B = $('#soepB'), K = $('#soepK'); if (m.hidden && !P) return;
  m.classList.toggle('loopt', !!P); const som = $('#soepSum');
  if (P) {
    const rest = Math.max(1, Math.round((P.L.length - P.n) * (P.n > 2 ? (Date.now() - P.t0) / P.n : 9500) / 60e3)), n = (r) => P.rij.filter((q) => q.r === r).length;
    som.textContent = `${Math.min(P.n + 1, P.L.length)} van ${P.L.length}`; som.className = 'chksum';
    B.innerHTML = `<p class="soepnu"><b>${esc(P.nu ? soepNaam(P.nu) : 'Start')}</b><span>${P.wacht ? 'Wacht: laat dit venster open en in beeld staan' : P.zoek ? 'Hapert. Zoekt een lichtere stand' : 'Aan het meten'}</span></p><div class="soepbalk"><i style="width:${(P.n / P.L.length * 100).toFixed(1)}%"></i></div><p class="note"><span class="sd ok"></span>${n('ok')} soepel <span class="sd warn"></span>${n('warn')} af en toe <span class="sd bad"></span>${n('bad')} hapert · nog ongeveer ${rest} ${rest > 1 ? 'minuten' : 'minuut'}</p>`;
    K.innerHTML = '<button class="sbtn on" data-soep="stop">Stop de test</button>'; return;
  }
  const tv = !!soepTv();
  if (SOEP && !live.soepOpnieuw) {
    const s = soepSom(), O = { bad: 0, warn: 1, ok: 2 }, R = [...SOEP.rij].sort((a, b) => O[a.r] - O[b.r] || a.p - b.p); som.textContent = s.txt; som.className = `chksum ${s.st}`;
    B.innerHTML = `${live.soepGestopt ? `<p class="soeplet">${esc(live.soepGestopt)} Dit is de vorige uitslag.</p>` : ''}<p>${s.st === 'ok' ? 'Alle animaties lopen soepel op deze Mac.' : 'Druk op Kopieer en plak de lijst in je gesprek met Claude. Van wat nog hapert komt dan een gewoon filmpje.'} ${SOEP.per && Object.keys(SOEP.per).length ? 'Wat lichter is gezet, blijft zo onthouden.' : ''}</p>${SOEP.tv ? '' : '<p class="soeplet">Alleen op de Mac gemeten, zonder tv. Doe de test nog een keer met de tv aan.</p>'}${SOEP.fps !== S.fps ? `<p class="soeplet">Je hebt daarna een ander aantal beelden per seconde gekozen (${S.fps}). Doe de test opnieuw.</p>` : ''}<ul class="chklist soepl">${R.map((q) => `<li class="${q.r}"><i>${q.r === 'ok' ? '✓' : '!'}</i><b title="Punt ${q.p} van het draaiboek">${q.p}. ${esc(q.t)}</b><span>${esc(soepWoord(q))}</span><em>${q.fps}</em></li>`).join('')}</ul><p class="note">Het getal rechts is het aantal beelden per seconde. Hoe hoger, hoe vloeiender. Getest op ${new Date(SOEP.t).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long' })} om ${hhmm(SOEP.t)}.</p>`;
    K.innerHTML = '<button class="sbtn" data-soep="weer">Opnieuw testen</button><button class="sbtn" data-soep="kopie">Kopieer</button><button class="sbtn on" data-soep="dicht">Klaar</button>'; return;
  }
  som.textContent = ''; const L = soepLijst(), min = Math.max(1, Math.round(L.length * 9.5 / 60));
  B.innerHTML = `${live.soepGestopt ? `<p class="soeplet">${esc(live.soepGestopt)}</p>` : ''}<p>Alle ${L.length} beelden van het draaiboek spelen kort af. De regiebank meet of ze soepel lopen en zet wat hapert vanzelf lichter. Dit duurt ongeveer ${min} minuten. Jij hoeft niets te doen.</p><ul class="soepr"><li>Doe dit alleen vóór de zitting: alles komt op de tv, ook de geheime dingen. De naam van de Jeugprins blijft verborgen.</li><li>Steek de lader in de Mac en sluit andere programma's.</li><li>Er is geen geluid en je draaiboek blijft staan waar het staat.</li></ul>${tv ? '' : '<p class="soeplet">De tv is nog niet open. Klik eerst op Naar tv / ATEM, dan wordt de tv ook gemeten.</p>'}`;
  K.innerHTML = `<button class="sbtn" data-soep="dicht">Annuleren</button><button class="sbtn on" data-soep="start">${tv ? 'Start de test' : 'Start zonder tv'}</button>`;
}
function soepOpen(on) { if (!on && live.soep) return; live.soepOpnieuw = false; if (on) live.soepGestopt = ''; $('#soep').hidden = !on; if (on) { soepTeken(); $('#soepK .on')?.focus(); } }
$('#soepBtn').addEventListener('click', () => soepOpen(true));
$('#soep').addEventListener('click', (e) => {
  if (e.target.id === 'soep') { soepOpen(false); return; }
  const k = e.target.closest('[data-soep]')?.dataset.soep; if (!k) return;
  if (k === 'start') soepStart(); else if (k === 'stop') soepStop(); else if (k === 'dicht') soepOpen(false);
  else if (k === 'weer') { live.soepOpnieuw = true; live.soepGestopt = ''; soepTeken(); live.soepOpnieuw = false; }
  else if (k === 'kopie') { const t = `Soepeltest ${new Date(SOEP.t).toLocaleString('nl-NL')} · ${SOEP.fps} beelden · ${SOEP.tv ? 'met tv' : 'zonder tv'}\n${SOEP.rij.map((q) => `${q.p}. ${q.t}: ${soepWoord(q)} (${q.fps}, eerst ${q.eerst})`).join('\n')}`; navigator.clipboard.writeText(t).then(() => toast('Gekopieerd: plak het in je bericht aan Claude'), () => toast('Kopiëren lukte niet. Maak een foto van de lijst')); }
});
/* tijdens de test doen spatie en de pijlen niets; Escape stopt */
window.addEventListener('keydown', (e) => { if ($('#soep').hidden) return; if (e.key === 'Escape') { e.preventDefault(); if (live.soep) soepStop(); else soepOpen(false); } else if (['Tab', 'Enter', ' '].includes(e.key) && e.target.closest?.('#soep')) { e.stopImmediatePropagation(); return; } else e.preventDefault(); e.stopImmediatePropagation(); }, true);
soepLaad();
/* ===== Versie op slot: na de laatste oefening blijft precies deze versie staan, op de Mac en op de iPad ===== */
const vastPad = () => Date.now() - (live.padVastT || 0) < 15000;
async function vastDoe(aan) {
  if (live.vastBezig) return; live.vastBezig = true; live.vastFout = ''; vastTeken();
  const d = document.getElementById('rbUpd') && aan ? { fout: 'nieuw' } : await Slot.vraag(aan ? 'aan' : 'uit'); live.vastBezig = false;
  if (d.fout) live.vastFout = d.fout === 'nieuw' ? 'Er staat een nieuwere versie klaar. Sluit de regiebank, open hem opnieuw en oefen daar eerst mee.' : d.fout === 'vol' ? 'De Mac heeft te weinig ruimte. Maak ruimte vrij en probeer het nog eens.' : d.fout === 'kan' ? 'Dat kan in deze browser niet. Open de regiebank in Chrome.' : 'Het ophalen lukte niet helemaal. Kijk of er internet is en probeer het nog eens.';
  else { logEv(aan ? `Versie op slot (${Slot.nu?.v})` : 'Versie van het slot'); toast(aan ? 'Versie op slot: er verandert niets meer' : 'Slot eraf: na opnieuw openen krijg je weer de nieuwste versie'); }
  vastTeken(); sendTally(true); chkBadge();
}
function vastTeken() {
  $('#vastBtn').textContent = Slot.nu ? '🔒 Versie op slot: aan' : '🔓 Versie op slot'; if ($('#vast').hidden) return; const n = Slot.nu, K = $('#vastK');
  $('#vastS').textContent = n ? `Op slot · ${n.v}` : ''; $('#vastS').className = `chksum${n ? ' ok' : ''}`;
  const html = (live.vastFout ? `<p class="soeplet">${esc(live.vastFout)}</p>` : '') + (live.vastBezig ? '<p>Bezig. Alle bestanden worden op deze Mac gezet. Laat dit venster even open.</p>' : n ? `<p>Deze versie staat vast sinds ${new Date(n.t).toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' })} om ${hhmm(n.t)}. Er verandert niets meer, ook niet als er online iets nieuws staat.</p><p>${vastPad() ? (live.padVast === n.v ? 'De iPad staat op dezelfde versie vast.' : 'De iPad is nog bezig of staat op een andere versie.') : 'De iPad gaat vanzelf op slot zodra hij verbonden is.'}</p>` : '<p>Precies deze versie blijft dan staan, op deze Mac en op je iPad. Ook als er online iets nieuws komt, verandert er bij jou niets.</p><p>Doe dit na je laatste oefening. Teksten, namen en foto\'s kun je daarna gewoon nog aanpassen.</p>');
  if (html === live.vastHtml && K.innerHTML) return; live.vastHtml = html; $('#vastB').innerHTML = html;
  K.innerHTML = live.vastBezig ? '' : n ? '<button class="sbtn" data-vast="uit">Slot eraf</button><button class="sbtn on" data-vast="dicht">Klaar</button>' : '<button class="sbtn" data-vast="dicht">Annuleren</button><button class="sbtn on" data-vast="aan">Zet op slot</button>';
}
function vastOpen(on) { if (!on && live.vastBezig) return; $('#vast').hidden = !on; live.vastFout = ''; live.vastHtml = ''; if (on) { Slot.vraag('stand').then(vastTeken); vastTeken(); $('#vastK .on')?.focus(); } }
$('#vastBtn').addEventListener('click', () => vastOpen(true));
$('#vast').addEventListener('click', (e) => { const k = e.target.closest('[data-vast]')?.dataset.vast; if (k === 'dicht' || e.target.id === 'vast') vastOpen(false); else if (k) vastDoe(k === 'aan'); });
window.addEventListener('keydown', (e) => { if ($('#vast').hidden) return; if (e.key === 'Escape') { e.preventDefault(); vastOpen(false); } else if (!['Tab', 'Enter', ' '].includes(e.key)) e.preventDefault(); e.stopImmediatePropagation(); }, true);
setInterval(vastTeken, 2000);
/* ===== tv-alarm: stond het beeld op de tv en is het weg (venster dicht of kabel eruit), dan een grote rode balk op de Mac en de iPad. Komt nooit op de tv zelf ===== */
const TVW = { goed: 0, mis: 0, aan: false };
function tvStaat() { const o = (live.outs || []).find((q) => q.zaal && !q.win.closed); if (!o) return 'dicht'; const st = outStatus(o); return st.other === null ? 'weet' : st.other ? '' : 'los'; }
function tvWacht() {
  const s = tvStaat(), nu = Date.now(); if (s === 'weet') return;
  if (!s) { TVW.mis = 0; TVW.goed ||= nu; if (nu - TVW.goed > 2500) TVW.aan = true; if (live.tvWeg) { live.tvWeg = ''; tvTeken(); toast('Er is weer beeld op de tv'); logEv('Er is weer beeld op de tv'); sendTally(true); } return; }
  TVW.goed = 0; if (!TVW.aan) return; TVW.mis ||= nu; if (nu - TVW.mis < 1500 || live.tvWeg === s) return;
  if (!live.tvWeg) logEv(s === 'dicht' ? 'Geen beeld op de tv: het venster is dicht' : 'Geen beeld op de tv: kabel of tv losgeraakt'); live.tvWeg = s; tvTeken(); sendTally(true);
}
function tvTeken() {
  const b = $('#tvWeg'), s = live.tvWeg; b.hidden = !s; if (!s) return;
  b.innerHTML = `<b>Geen beeld op de tv!</b><span>${s === 'dicht' ? 'Het venster op de tv is dicht.' : 'Steek de HDMI-kabel erin. Het beeld gaat dan vanzelf terug.'}</span><button data-tvw="terug">Zet beeld terug</button><button data-tvw="uit" class="kl">Dit klopt zo</button>`;
}
$('#tvWeg').addEventListener('click', (e) => {
  const k = e.target.closest('[data-tvw]')?.dataset.tvw; if (!k) return; e.target.blur();
  if (k === 'terug') openWin('zaal'); else { TVW.aan = false; TVW.mis = 0; live.tvWeg = ''; tvTeken(); sendTally(true); }
});
setInterval(tvWacht, 500);
window.__rb = { S, live, act, exec, DB, openWin, PR };
Object.defineProperty(window, 'regiebankZaal', { get: () => S.zaal });
/* het laatst getekende beeld, voor het venster op de tv (alleen in 'alleen animaties') */
Object.defineProperty(window, 'regiebankBeeld', { get: () => (anOn() ? anB : null) });
/* voor het zaalvenster: alleen de stand overnemen als de regie echt draait (niet tijdens opstarten na herladen) */
Object.defineProperty(window, 'regiebankZaalLive', { get: () => !!$('#splash')?.hidden });
}

/* glazen uitstraling van het animatiescherm: zie glas.js en glas.css */
Glas.kijk(['.top', '#anView', '#insM', '#beg', '#zakQr']); Glas.licht(() => document.getElementById('anC')); document.getElementById('insD').append(Glas.schuif());
