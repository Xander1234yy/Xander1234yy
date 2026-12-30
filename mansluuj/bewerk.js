/* een dia aanpassen: teksten en plaatjes verslepen, groter maken, veranderen. Het resultaat wordt één plaatje, dus de tv hoeft niets extra's te kunnen */
const LETTERS = { Strak: 'Arial,Helvetica,sans-serif', Smal: '"IBM Plex Sans Condensed",Arial,sans-serif', Carnaval: 'Ultra,Georgia,serif' };
const ACHTER = { paars: 'Paars kader', wit: 'Wit', creme: 'Crème', rood: 'Rood', zwart: 'Zwart' };
const Dia = {
  im: {},
  async laad(el) { await Promise.all(el.filter((e) => e.s === 'img' && !this.im[e.id]).map(async (e) => { const i = new Image(); i.src = await Plaatjes.pak(e.id); await i.decode(); this.im[e.id] = i; })); await Promise.all(['700 40px "IBM Plex Sans Condensed"', '400 40px "IBM Plex Sans Condensed"', '400 40px Ultra'].map((f) => document.fonts.load(f).catch(() => {}))); },
  font: (e) => `${e.v && e.f !== 'Carnaval' ? 700 : 400} ${e.g}px ${LETTERS[e.f] || LETTERS.Strak}`,
  /* de plek van een onderdeel; tekst staat met zijn midden op x,y */
  vak(c, e) { if (e.s === 'img') return [e.x, e.y, e.w, e.h]; c.font = this.font(e); const r = e.t.split('\n'), w = Math.max(40, ...r.map((t) => c.measureText(t).width)), h = r.length * e.g * 1.15; return [e.x - w / 2, e.y - h / 2, w, h]; },
  teken(c, d) {
    c.fillStyle = { wit: '#fff', creme: '#fffaf0', rood: '#9d1f2b', zwart: '#000' }[d.bg] || '#6d358c'; c.fillRect(0, 0, 1920, 1080);
    if (d.bg === 'paars') { c.fillStyle = '#fff'; c.fillRect(122, 58, 1704, 922); }
    for (const e of d.el) {
      if (e.s === 'img') { const i = this.im[e.id]; if (i) c.drawImage(i, e.x, e.y, e.w, e.h); continue; }
      c.font = this.font(e); c.fillStyle = e.k; c.textAlign = 'center'; c.textBaseline = 'middle'; const r = e.t.split('\n'); r.forEach((t, i) => c.fillText(t, e.x, e.y + (i - (r.length - 1) / 2) * e.g * 1.15));
    }
  }
};
/* x = de sponsor; klaar(nieuw) krijgt wat er veranderd is */
function bewerkDia(x, { nieuwPlaatje, kiesBestand, toast, klaar }) {
  const $ = (i) => document.getElementById(i), mk = (t, p, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; };
  const kn = (t, f, p = {}) => mk('button', { type: 'button', onclick: f, ...p }, t), dlg = $('ed'), cv = mk('canvas', { width: 1920, height: 1080 }), c = cv.getContext('2d'), kad = mk('div', { className: 'kad', hidden: true }, mk('i', {})), po = mk('div', { className: 'po', tabIndex: 0 }, cv, kad), pan = mk('div', { className: 'pan' });
  po.setAttribute('aria-label', 'Voorbeeld van de dia. Klik iets aan en sleep het');
  const naam = mk('input', { value: x.naam }), sec = mk('input', { type: 'number', min: 2, max: 120, value: x.sec }), origineel = DIAS.find((d) => d.id === x.id);
  let d = null, kies = -1, oud = [], vast = '', bezig = false;
  const stand = () => JSON.stringify(d), leg = () => { const n = stand(); if (n !== vast) { oud.push(vast); if (oud.length > 60) oud.shift(); vast = n; } knoppen(); };
  const midden = () => d.bg === 'paars' ? [974, 519] : [960, 540];
  const verf = () => { Dia.teken(c, d); const e = d.el[kies]; kad.hidden = !e; if (e) { const v = Dia.vak(c, e); Object.assign(kad.style, { left: v[0] / 19.2 + '%', top: v[1] / 10.8 + '%', width: v[2] / 19.2 + '%', height: v[3] / 10.8 + '%' }); } };
  const terug = async () => { if (!oud.length) return; vast = oud.pop(); d = JSON.parse(vast); kies = -1; await Dia.laad(d.el).catch(() => {}); paneel(); };
  const weg = () => { if (kies < 0) return; d.el.splice(kies, 1); kies = -1; leg(); paneel(); };
  const bUit = kn('Ongedaan maken', terug), bOk = kn('Bewaren', bewaar, { className: 'hoofd', id: 'ed-ok' });
  const knoppen = () => { bUit.disabled = !oud.length; };
  /* opent de dia: eerder aangepast, uit de PowerPoint (logo losgeknipt van het kader), of een eigen plaatje */
  async function begin() {
    if (x.dia) d = structuredClone(x.dia);
    else if (origineel && x.img === origineel.img) {
      const b = new Image(); b.src = x.img; await b.decode(); d = { bg: origineel.vak ? 'paars' : 'zwart', el: [] };
      for (const v of origineel.vak || [[0, 0, 1920, 1080]]) {
        const k = mk('canvas', { width: v[2], height: v[3] }), q = k.getContext('2d'); q.drawImage(b, -v[0], -v[1]); q.fillStyle = '#fff'; for (const w of origineel.wis || []) q.fillRect(w[0] - v[0], w[1] - v[1], w[2], w[3]);
        const id = await nieuwPlaatje(await new Promise((ok) => k.toBlob(ok, 'image/png'))); d.el.push({ s: 'img', id, x: v[0], y: v[1], w: v[2], h: v[3] });
      }
      d.el.push(...structuredClone(origineel.tekst || []));
    } else { d = { bg: 'paars', el: [] }; if (x.img) await plaats(x.img, x.vol); else d.el.push(letters(x.naam)); }
    await Dia.laad(d.el);
  }
  const letters = (t) => ({ s: 'txt', t, x: midden()[0], y: midden()[1], g: 130, k: d.bg === 'rood' || d.bg === 'zwart' ? '#ffffff' : '#6d358c', f: 'Strak', v: true });
  async function plaats(id, vol) { const e = { s: 'img', id, x: 0, y: 0, w: 1920, h: 1080 }; await Dia.laad([e]); if (!vol) { const i = Dia.im[id], w = i.naturalWidth || 800, h = i.naturalHeight || 450, k = Math.min(1300 / w, 700 / h), m = midden(); e.w = w * k; e.h = h * k; e.x = m[0] - e.w / 2; e.y = m[1] - e.h / 2; } d.el.push(e); }
  function paneel() {
    const e = d.el[kies], rij = (...k) => mk('div', { className: 'ac' }, ...k), f = document.activeElement;
    const kl = (v, zet) => mk('input', { type: 'color', value: v, oninput: (q) => { zet(q.target.value); verf(); }, onchange: leg });
    const deel = !e ? [mk('p', { className: 'uit' }, d.el.length ? 'Klik in de dia op een tekst of plaatje om het te veranderen. Slepen verplaatst het.' : 'Deze dia is leeg. Zet er een tekst of plaatje op.')]
      : e.s === 'txt' ? [mk('label', {}, 'Tekst', mk('textarea', { id: 'ed-t', rows: 3, value: e.t, oninput: (q) => { e.t = q.target.value; verf(); }, onchange: leg })),
        mk('label', {}, 'Grootte', mk('input', { type: 'range', min: 24, max: 420, value: e.g, oninput: (q) => { e.g = +q.target.value; verf(); }, onchange: leg })),
        mk('label', {}, 'Letter', mk('select', { onchange: (q) => { e.f = q.target.value; verf(); leg(); } }, ...Object.keys(LETTERS).map((l) => mk('option', { value: l, selected: l === e.f }, l)))),
        mk('div', { className: 'twee' }, mk('label', {}, 'Kleur', kl(e.k, (v) => { e.k = v; })), mk('label', { className: 'vk' }, mk('input', { type: 'checkbox', checked: e.v, onchange: (q) => { e.v = q.target.checked; verf(); leg(); } }), 'Dik'))]
      : [mk('label', {}, 'Grootte', mk('input', { type: 'range', min: 60, max: 1920, value: e.w, oninput: (q) => { const w = +q.target.value, h = e.h * w / e.w; e.x -= (w - e.w) / 2; e.y -= (h - e.h) / 2; e.w = w; e.h = h; verf(); }, onchange: leg })), rij(kn('Ander plaatje', () => kiesBestand(false, async ([b]) => { try { const id = await nieuwPlaatje(b); await Dia.laad([{ s: 'img', id }]); const i = Dia.im[id], k = Math.min(e.w / (i.naturalWidth || 800), e.h / (i.naturalHeight || 450)), w = (i.naturalWidth || 800) * k, h = (i.naturalHeight || 450) * k; Object.assign(e, { id, x: e.x + (e.w - w) / 2, y: e.y + (e.h - h) / 2, w, h }); leg(); verf(); } catch (q) { toast('Dit plaatje kan ik niet openen'); } })))];
    pan.replaceChildren(rij(kn('Tekst erbij', () => { d.el.push(letters('Nieuwe tekst')); kies = d.el.length - 1; leg(); paneel(); $('ed-t').select(); }), kn('Plaatje erbij', () => kiesBestand(false, async ([b]) => { try { await plaats(await nieuwPlaatje(b)); kies = d.el.length - 1; leg(); paneel(); } catch (q) { toast('Dit plaatje kan ik niet openen'); } }))),
      ...deel, ...(e ? [rij(kn('In het midden', () => { const v = Dia.vak(c, e), m = midden(); e.x += m[0] - v[0] - v[2] / 2; e.y += m[1] - v[1] - v[3] / 2; leg(); verf(); }), ...(d.el.length > 1 ? [kn('Naar voren', () => { d.el.push(...d.el.splice(kies, 1)); kies = d.el.length - 1; leg(); verf(); })] : []), kn('Weghalen', weg))] : []),
      mk('label', {}, 'Achtergrond', mk('select', { id: 'ed-bg', onchange: (q) => { d.bg = q.target.value; leg(); verf(); } }, ...Object.entries(ACHTER).map(([k, l]) => mk('option', { value: k, selected: k === d.bg }, l)))),
      mk('div', { className: 'twee' }, mk('label', {}, 'Naam in de lijst', naam), mk('label', {}, 'Seconden', sec)),
      ...(origineel && x.img !== origineel.img ? [rij(kn('Terug naar de PowerPoint', () => { klaar({ naam: origineel.naam, sec: x.sec, img: origineel.img, dia: undefined, vol: undefined }); dicht(); }))] : []));
    verf(); knoppen(); if (f && f.isConnected) f.focus();
  }
  const plek = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 1920, (e.clientY - r.top) / r.height * 1080]; };
  po.onpointerdown = (ev) => {
    const p = plek(ev), hoek = ev.target.tagName === 'I'; if (!hoek) { let n = -1; d.el.forEach((e, i) => { const v = Dia.vak(c, e); if (p[0] >= v[0] && p[0] <= v[0] + v[2] && p[1] >= v[1] && p[1] <= v[1] + v[3]) n = i; }); if (document.activeElement && pan.contains(document.activeElement)) document.activeElement.blur(); kies = n; paneel(); }
    const e = d.el[kies]; if (!e) return; ev.preventDefault(); po.focus(); po.setPointerCapture(ev.pointerId); const s = { ...e }, v = Dia.vak(c, e), mx = v[0] + v[2] / 2, my = v[1] + v[3] / 2;
    po.onpointermove = (m) => {
      const q = plek(m);
      if (hoek) { const k = Math.max(.05, Math.hypot(q[0] - v[0], q[1] - v[1]) / Math.hypot(v[2], v[3])); if (s.s === 'img') { e.w = Math.max(40, s.w * k); e.h = s.h * e.w / s.w; } else { e.g = Math.max(16, Math.round(s.g * k)); const n = Dia.vak(c, e); e.x += v[0] - n[0]; e.y += v[1] - n[1]; } }
      else { let dx = q[0] - p[0], dy = q[1] - p[1]; const z = midden(); if (Math.abs(mx + dx - z[0]) < 14) dx = z[0] - mx; if (Math.abs(my + dy - z[1]) < 14) dy = z[1] - my; e.x = s.x + dx; e.y = s.y + dy; }
      verf();
    };
    po.onpointerup = po.onpointercancel = () => { po.onpointermove = po.onpointerup = po.onpointercancel = null; leg(); if (hoek) paneel(); };
  };
  po.ondblclick = () => { const t = $('ed-t'); if (t) t.select(); };
  dlg.onkeydown = (ev) => {
    if ((ev.metaKey || ev.ctrlKey) && ev.key === 'z' && !/^(INPUT|TEXTAREA)$/.test(ev.target.tagName)) { ev.preventDefault(); terug(); return; }
    const e = d && d.el[kies]; if (!e || ev.target !== po) return; const s = ev.shiftKey ? 40 : 5, r = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[ev.key];
    if (r) { ev.preventDefault(); e.x += r[0]; e.y += r[1]; leg(); verf(); } else if (ev.key === 'Backspace' || ev.key === 'Delete') { ev.preventDefault(); weg(); }
  };
  const dicht = () => { dlg.close(); dlg.replaceChildren(); };
  dlg.oncancel = (ev) => { if (oud.length) { ev.preventDefault(); toast('Klik op Bewaren of op Annuleren'); } };
  async function bewaar() {
    if (bezig) return; bezig = true;
    try {
      const n = { naam: naam.value.trim() || x.naam, sec: Math.max(2, +sec.value || 10) };
      if (oud.length || stand() !== vast || !x.img) { Dia.teken(c, d); const b = await new Promise((ok) => cv.toBlob(ok, 'image/jpeg', .92)); if (!b) throw 0; Object.assign(n, { img: await nieuwPlaatje(b), dia: structuredClone(d), vol: true }); }
      klaar(n); dicht();
    } catch (e) { toast('Bewaren lukt niet. Heeft de Mac nog ruimte?'); } bezig = false;
  }
  dlg.replaceChildren(mk('div', { className: 'kop' }, mk('b', {}, 'Dia aanpassen'), bUit, kn('Annuleren', () => dicht()), bOk), mk('div', { className: 'werk' }, mk('div', { className: 'vlakte' }, po), pan)); dlg.showModal();
  begin().then(() => { vast = stand(); paneel(); }).catch(() => { dicht(); toast('Deze dia kan ik niet openen'); });
}
