/* tekent de kanalen; dezelfde code voor de tv en voor de voorbeelden in het bedieningsscherm */
const KANALEN = ['sponsors', 'logo', 'camera', 'welkom'];
/* het welkomstfilmpje heeft een eigen knop en draait daar rond; tussen de sponsors zit het niet meer */
const WELKOM = 'img/d01.mp4';
const STANDAARD = { ch: 'logo', t0: 0, at0: 0, spT: 0, naam: 'Mansluujzitting', onder: '3 januari', logo: 'img/logo.png', band: 'Met dank aan onze sponsors', camId: '', camVul: true, auto: false, duur: { sponsors: 60, logo: 10, camera: 30, welkom: 0 }, tb: { aan: false, t: '', o: '', id: '', logo: true }, een: { t: '', o: '' }, titels: [], sponsors: DIAS.filter((d) => !d.uit) };
const Opslag = {
  /* wat al bewaard was blijft staan; alleen het welkomstfilmpje gaat één keer uit de sponsors */
  bij(o) {
    const s = { ...structuredClone(STANDAARD), ...o }; s.duur = { ...STANDAARD.duur, ...o.duur }; s.tb = { ...STANDAARD.tb, ...o.tb }; if (o.tb && !o.een) s.een = { t: s.tb.t, o: s.tb.o };
    if (o.sponsors && !o.v4) s.sponsors = o.sponsors.filter((x) => x.id !== 'd01');
    s.v4 = true; return s;
  },
  lees() { try { return this.bij(JSON.parse(localStorage.getItem('zitting') || '{}')); } catch (e) { return structuredClone(STANDAARD); } },
  schrijf(s) { try { localStorage.setItem('zitting', JSON.stringify(s)); return true; } catch (e) { return false; } }
};
const Plaatjes = {
  db: null, url: {},
  open() { return this.db ||= new Promise((ok, no) => { const r = indexedDB.open('zitting', 1); r.onupgradeneeded = () => r.result.createObjectStore('img'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); },
  async doe(mode, f) { const db = await this.open(); return new Promise((ok, no) => { const t = db.transaction('img', mode), q = f(t.objectStore('img')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); },
  zet(id, blob) { return this.doe('readwrite', (s) => s.put(blob, id)); },
  weg(id) { delete this.url[id]; return this.doe('readwrite', (s) => s.delete(id)); },
  blob(id) { return this.doe('readonly', (s) => s.get(id)); },
  /* 'img/..' is een vast bestand, de rest staat in de browser; filmpjes in één keer ophalen, dan lopen ze ook zonder internet */
  async pak(id) { if (!id) return ''; if (id.endsWith('.mp4')) return this.url[id] ||= await fetch(id).then((r) => { if (!r.ok) throw 0; return r.blob(); }).then((b) => URL.createObjectURL(b)).catch(() => ''); if (id.startsWith('img/')) return id; if (this.url[id]) return this.url[id]; const b = await this.blob(id).catch(() => null); return b ? (this.url[id] = URL.createObjectURL(b)) : ''; }
};
/* automatisch wisselen: bedieningsscherm en tv rekenen allebei hetzelfde uit met de klok, dus ze lopen altijd gelijk.
   Een kanaal op 0 doet niet mee, en de camera alleen als er een gekozen is. */
function kanaalNu(s, nu) {
  if (!s.auto) return { ch: s.ch, rest: 0 };
  const l = KANALEN.filter((c) => +s.duur[c] > 0 && (c !== 'camera' || s.camAan)); if (!l.length) return { ch: s.ch, rest: 0 };
  const d = l.map((c) => Math.max(3, +s.duur[c]) * 1000), tot = d.reduce((a, b) => a + b, 0);
  let t = (((nu - s.at0) % tot) + tot) % tot;
  for (let i = 0; i < l.length; i++) { if (t < d[i]) return { ch: l[i], rest: Math.ceil((d[i] - t) / 1000) }; t -= d[i]; }
  return { ch: l[0], rest: 0 };
}
/* hoe lang de sponsors al in beeld geweest zijn; staat er een ander kanaal op, dan wachten ze, zodat er geen enkele wordt overgeslagen */
function spTijd(s, nu) {
  if (!s.auto) return s.spT + (s.ch === 'sponsors' ? nu - s.t0 : 0);
  const mee = KANALEN.filter((c) => +s.duur[c] > 0 && (c !== 'camera' || s.camAan)); if (!mee.includes('sponsors')) return s.spT;
  const D = (c) => Math.max(3, +s.duur[c]) * 1000, tot = mee.reduce((x, c) => x + D(c), 0), e = Math.max(0, nu - s.at0);
  return s.spT + Math.floor(e / tot) * D('sponsors') + Math.min(e % tot, D('sponsors'));
}
const spSec = (x) => Math.max(2, +x.sec || 10) * 1000;
function sponsorNu(s, nu) {
  const l = s.sponsors, tot = l.reduce((x, y) => x + spSec(y), 0); if (!l.length) return { i: -1, in: 0 };
  let t = ((spTijd(s, nu) % tot) + tot) % tot;
  for (let i = 0; i < l.length; i++) { if (t < spSec(l[i])) return { i, in: t }; t -= spSec(l[i]); }
  return { i: 0, in: 0 };
}
/* bij elk filmpje hoort een plaatje met dezelfde naam */
const foto = (id) => id.replace(/\.mp4$/, '.webp');
class Beeld {
  constructor(el, vast) {
    this.vast = vast; el.classList.add('vlak');
    const vlag = Array.from({ length: 16 }, (_, i) => { const x = i * 124 - 30, y = 46 + Math.sin((i % 4 + .5) / 4 * Math.PI) * 30; return `<path d="M${x} ${y}h104l-52 86z" fill="${['#f6c02c', '#2f7d46', '#fffaf0'][i % 3]}"/>`; }).join('');
    const sl = `<svg class="slinger" viewBox="0 0 1920 175">${[0, 1, 2, 3].map((i) => `<path d="M${i * 496 - 40} 44q248 64 496 0" fill="none" stroke="#5e0f18" stroke-width="7"/>`).join('')}${vlag}</svg>`;
    el.innerHTML = `<div class="doek"><div class="laag logo"><div class="in"></div></div><div class="laag sponsors">${sl}<div class="kaart"></div><div class="kaart"></div><div class="band"><span></span><i></i></div></div><div class="laag cam"><video muted playsinline autoplay></video></div><div class="laag welkom"></div><div class="titel"><div class="lg"><img alt=""></div><div class="tk"><b></b><span></span></div></div><div class="laag zwart"></div></div>`;
    this.el = el; this.d = el.firstChild; this.q = (c) => this.d.querySelector(c); this.v = this.q('.cam video'); this.film(); this.beurt = 0; this.sp = '';
    this.ro = new ResizeObserver(() => this.maat()); this.ro.observe(el); this.maat();
  }
  maat() { const w = this.el.clientWidth, h = this.el.clientHeight, k = Math.min(w / 1920, h / 1080); this.d.style.transform = `translate(${(w - 1920 * k) / 2}px,${(h - 1080 * k) / 2}px) scale(${k})`; }
  async film() {
    const L = this.q('.welkom'); if (this.vast) { if (this.vast === 'welkom') L.append(Object.assign(new Image(), { src: 'img/welkom.webp' })); return; }
    const v = this.w = Object.assign(document.createElement('video'), { muted: true, playsInline: true, loop: true, poster: 'img/welkom.webp' }); L.append(v);
    v.src = await Plaatjes.pak(WELKOM) || WELKOM; if (L.classList.contains('aan')) v.play().catch(() => {});
  }
  stroom(s) { if (this.v.srcObject !== s) { this.v.srcObject = s; if (s) this.v.play().catch(() => {}); } this.heeft = !!s; if (this.s) this.kanaal(); }
  kanaal() {
    let c = this.vast || (this.s.zwart ? 'zwart' : kanaalNu(this.s, Date.now()).ch);
    if (c === 'camera') c = this.heeft ? 'cam' : 'logo'; /* geen camera: nooit een zwart scherm, maar het logo */
    for (const l of this.d.querySelectorAll('.laag')) l.classList.toggle('aan', l.classList.contains(c));
    const w = this.w; if (w && (c === 'welkom') !== this.wA) { this.wA = c === 'welkom'; clearTimeout(this.wU); if (this.wA) { w.currentTime = 0; w.play().catch(() => {}); } else this.wU = setTimeout(() => w.pause(), 700); }
  }
  async zet(s) {
    this.s = s; this.kanaal(); this.q('.cam').classList.toggle('vul', s.camVul);
    const T = this.q('.titel'), aan = !this.vast && s.tb.aan && !!(s.tb.t || s.tb.o); T.classList.toggle('aan', aan); this.d.classList.toggle('mettitel', aan);
    /* bij uitzetten blijft de tekst staan tot de balk weg is */
    if (aan) { const [t, o] = T.lastChild.children, lg = s.tb.logo && !!s.logo; T.classList.toggle('met', lg); if (lg && this.tlg !== s.logo) { this.tlg = s.logo; Plaatjes.pak(s.logo).then((u) => { T.querySelector('img').src = u || ''; }); } t.textContent = s.tb.t; o.textContent = s.tb.o; t.hidden = !s.tb.t; o.hidden = !s.tb.o; t.style.fontSize = ''; const w = t.scrollWidth, max = lg ? 1240 : 1560; if (w > max) t.style.fontSize = Math.floor(92 * max / w) + 'px'; }
    const [a, b] = this.q('.band').children; a.textContent = s.band;
    const lg = [s.logo, s.naam, s.onder].join('|'); if (lg !== this.lg) {
      this.lg = lg; const u = await Plaatjes.pak(s.logo), I = this.q('.in'); I.replaceChildren();
      if (u) { const i = new Image(); i.src = u; I.append(i); } else { const t = document.createElement('b'); t.textContent = s.naam; I.append(t); }
      if (s.onder) { const o = document.createElement('span'); o.textContent = s.onder; I.append(o); }
    }
    this.tik();
  }
  async tik() {
    if (!this.s) return; this.kanaal(); const n = sponsorNu(this.s, Date.now()), x = this.s.sponsors[n.i], k = x ? x.id + x.naam + x.img : '-';
    if (k === this.sp) return; this.sp = k;
    const film = x && x.img.endsWith('.mp4') && !this.vast, u = x ? await Plaatjes.pak(film ? x.img : foto(x.img)) : ''; if (this.sp !== k) return;
    const K = this.d.querySelectorAll('.kaart'), vol = !!(x && (x.vol || x.img.startsWith('img/'))); let el;
    if (film && u) { el = document.createElement('video'); el.muted = true; el.playsInline = true; el.src = u; el.currentTime = Math.max(0, sponsorNu(this.s, Date.now()).in / 1000); el.play().catch(() => {}); }
    else if (u) { el = new Image(); el.src = u; await el.decode().catch(() => {}); if (this.sp !== k) return; }
    else { el = document.createElement('b'); el.textContent = x ? x.naam : ''; }
    const nieuw = K[this.beurt ^= 1], oud = K[this.beurt ^ 1];
    nieuw.replaceChildren(el); nieuw.classList.toggle('dia', vol); nieuw.style.zIndex = 2; oud.style.zIndex = 1; nieuw.classList.add('aan');
    /* de oude dia blijft onder de nieuwe liggen tot die er helemaal staat, dan flitst er niets doorheen */
    clearTimeout(this.wt); this.wt = setTimeout(() => { oud.classList.remove('aan'); oud.replaceChildren(); }, 750);
    this.q('.sponsors').classList.toggle('isdia', vol); this.q('.band i').textContent = x && u && !vol ? x.naam : '';
  }
}
async function camStroom(id) { return navigator.mediaDevices.getUserMedia({ audio: false, video: { ...(id ? { deviceId: { exact: id } } : {}), width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 50 } } }); }
