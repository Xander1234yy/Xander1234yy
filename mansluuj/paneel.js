{
const $ = (i) => document.getElementById(i), mk = (t, p, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; };
/* sha-256 van de code */
const HASH = '46635b56d3c7f0b7bb26adae2a1692debbfd145d4a0986a9137fe91e73e70360';
let S = Opslag.lees(), st = null, camKey = null, tvT = 0, tvw = null, scrD = null, toastT = 0;
const bc = new BroadcastChannel('zitting');
const toast = (t) => { const e = $('toast'); e.textContent = t; try { e.hidePopover(); e.showPopover(); } catch (x) { /* oude browser */ } e.classList.add('aan'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('aan'), 4500); };
const NM = { sponsors: 'Sponsors', logo: 'Logo', camera: 'Camera', welkom: 'Welkom' };
$('kan').append(...KANALEN.map((c, i) => { const m = mk('span', { className: 'mini' }), b = mk('button', { className: 'k', id: 'k-' + c, onclick: () => kies(c) }, m, mk('span', { className: 'n' }, NM[c], mk('span', { className: 't' }), mk('kbd', {}, String(i + 1)))); return b; }));
const groot = new Beeld($('groot')), mini = KANALEN.map((c) => new Beeld(document.querySelector(`#k-${c} .mini`), c)), alle = [groot, ...mini];
/* welke knop is nu op de tv, en bij automatisch: over hoeveel seconden de volgende */
function lampjes() { const k = kanaalNu(S, Date.now()); KANALEN.forEach((c) => { const a = !S.zwart && k.ch === c, e = $('k-' + c); e.classList.toggle('aan', a); e.setAttribute('aria-pressed', a); e.querySelector('.t').textContent = S.auto && k.ch === c ? k.rest + ' s' : ''; }); }
function toon() { alle.forEach((b) => b.zet(S)); lampjes(); $('auto').setAttribute('aria-pressed', !!S.auto); $('zwart').setAttribute('aria-pressed', !!S.zwart); $('titel').textContent = S.naam; $('tb-k').setAttribute('aria-pressed', !!S.tb.aan); }
function bewaar() { if (!Opslag.schrijf(S)) toast('Bewaren lukt niet: de browser heeft geen ruimte'); bc.postMessage({ s: S }); toon(); }
/* bij elke wissel eerst onthouden waar de sponsors gebleven waren */
function wissel(d) { const n = Date.now(), t = spTijd(S, n); Object.assign(S, d); S.spT = t; S.t0 = S.at0 = n; bewaar(); }
function kies(c) { if (c === 'camera' && !st) toast('Nog geen camera. Kies hem bij Instellingen › Camera. Tot die tijd staat het logo op de tv'); wissel({ ch: c, auto: false, zwart: false }); }
/* vorige of volgende sponsor */
function stap(r) {
  const l = S.sponsors, n = sponsorNu(S, Date.now()); if (!l.length || kanaalNu(S, Date.now()).ch !== 'sponsors') return;
  const j = (n.i + r + l.length) % l.length; wissel({}); S.spT = l.slice(0, j).reduce((x, y) => x + spSec(y), 0); bewaar();
}
$('vor').onclick = () => stap(-1); $('vlg').onclick = () => stap(1);
$('zwart').onclick = () => { S.zwart = !S.zwart; bewaar(); };
$('auto').onclick = () => {
  if (S.auto) { wissel({ ch: kanaalNu(S, Date.now()).ch, auto: false }); toast('Automatisch uit. Dit kanaal blijft staan'); }
  else { wissel({ auto: true, zwart: false }); toast('De regiebank wisselt nu zelf. Klik op een kanaal om het vast te zetten'); }
};
/* titelbalk: typen verandert de tv pas bij Enter of als je het vak verlaat, zo ziet de zaal geen halve woorden */
const tbLees = () => { S.tb.t = $('tb-t').value.trim(); S.tb.o = $('tb-o').value.trim(); if (!S.tb.t && !S.tb.o) S.tb.aan = false; };
for (const i of ['tb-t', 'tb-o']) $(i).onchange = () => { tbLees(); bewaar(); };
$('tb').onsubmit = (e) => { e.preventDefault(); tbLees(); bewaar(); document.activeElement.blur(); };
$('tb-k').onclick = () => { const w = !S.tb.aan; tbLees(); if (w && !S.tb.t && !S.tb.o) { $('tb-t').focus(); toast('Typ eerst een tekst voor de titelbalk'); return; } S.tb.aan = w; bewaar(); };
const tbVul = () => { $('tb-t').value = S.tb.t; $('tb-o').value = S.tb.o; }; tbVul();
const toets = (k) => { if (/^t$/i.test(k)) $('tb-k').click(); else if (k === '0') $('zwart').click(); else if (/^a$/i.test(k)) $('auto').click(); else if (k === 'ArrowRight') stap(1); else if (k === 'ArrowLeft') stap(-1); else kies(KANALEN[k - 1]); };
document.addEventListener('keydown', (e) => { if (document.body.classList.contains('dicht') || $('dlg').open || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return; if (/^[0-4at]$/i.test(e.key) || /^Arrow(Left|Right)$/.test(e.key)) toets(e.key); });
bc.onmessage = (e) => { const d = e.data; if (d.toets && !document.body.classList.contains('dicht')) toets(d.toets); if (d.tv) { tvT = Date.now(); $('lamp').className = d.vol ? 'ok' : ''; $('stand').textContent = d.vol ? 'Tv staat aan' : 'Tv-venster open, klik erin voor schermvullend'; } };
setInterval(() => { alle.forEach((b) => b.tik()); lampjes(); $('vor').hidden = $('vlg').hidden = !!S.zwart || kanaalNu(S, Date.now()).ch !== 'sponsors'; $('klok').textContent = new Date().toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' }); if (Date.now() - tvT > 5000) { $('lamp').className = ''; $('stand').textContent = 'Tv nog niet aan'; } }, 250);

/* ---- camera ---- */
async function cam(vraag) {
  if (!S.camAan && !vraag) return; if (st && st.active && camKey === S.camId) return;
  try { const n = await camStroom(S.camId); if (st) st.getTracks().forEach((t) => t.stop()); st = n; camKey = S.camId; alle.forEach((b) => b.stroom(st)); n.getVideoTracks()[0].onended = () => { if (st !== n) return; st = null; alle.forEach((b) => b.stroom(null)); toast('De camera is weg. Kijk of de kabel er goed in zit'); };
    if (!S.camAan) wissel({ camAan: true }); return true; }
  catch (e) { if (vraag) toast(e.name === 'NotAllowedError' ? 'De camera mag nog niet. Sta hem toe bij het slotje naast het webadres' : 'Geen camera gevonden. Zit de adapter erin?'); return false; }
}
setInterval(() => cam(), 3000);

/* ---- naar de tv ---- */
const ander = () => { const o = scrD ? scrD.screens.filter((x) => x !== scrD.currentScreen) : []; return o.find((x) => !x.isPrimary) || o[0]; };
$('tv').onclick = async () => {
  if (window.getScreenDetails && !scrD) try { scrD = await window.getScreenDetails(); } catch (e) { /* geen toestemming */ }
  const x = ander(); if (!tvw || tvw.closed) tvw = window.open('tv.html', 'zitting-tv', x ? `popup,left=${x.availLeft},top=${x.availTop},width=${x.availWidth},height=${x.availHeight}` : 'popup,width=1280,height=720');
  if (!tvw) { toast('Klik nog een keer op Naar tv. Vraagt de browser iets, kies dan Toestaan'); return; }
  for (let i = 0; i < 60 && !tvw.klaar; i++) await new Promise((q) => setTimeout(q, 50));
  if (x) { try { tvw.moveTo(x.availLeft, x.availTop); tvw.resizeTo(x.availWidth, x.availHeight); tvw.postMessage({ vol: { l: x.left, t: x.top } }, { targetOrigin: location.origin, delegate: 'fullscreen' }); } catch (e) { /* */ } toast('Het beeld staat op de tv'); }
  else toast('Geen tv gevonden. Zet de Mac op Uitgebreid scherm, of sleep het venster naar de tv en klik erin');
};

/* ---- instellingen ---- */
let tab = 'Sponsors';
const veld = (l, k, p = {}) => mk('label', {}, l, mk('input', { value: S[k], id: 'v-' + k, oninput: (e) => { S[k] = e.target.value; bewaar(); }, ...p }));
const kn = (t, f, a) => { const b = mk('button', { type: 'button', onclick: f }, t); if (a) b.setAttribute('aria-label', a); return b; };
const kiesBestand = (veel, f, soort = 'image/*') => { const i = mk('input', { type: 'file', accept: soort, multiple: veel, onchange: () => f([...i.files]) }); i.click(); };
const nieuwPlaatje = async (f) => { const id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); await Plaatjes.zet(id, f); return id; };
/* de lijst veranderen terwijl hij loopt: de dia die nu op de tv staat blijft gewoon staan */
function bij(f) {
  const n = Date.now(), a = sponsorNu(S, n), x = S.sponsors[a.i], t = spTijd(S, n); f(); let i = S.sponsors.indexOf(x), rest = a.in; if (i < 0) { i = Math.min(Math.max(a.i, 0), S.sponsors.length); rest = 0; }
  S.spT += S.sponsors.slice(0, i).reduce((s, y) => s + spSec(y), 0) + (S.sponsors[i] ? Math.min(rest, spSec(S.sponsors[i]) - 1) : 0) - t; bewaar();
}
const schuif = (l, i, d) => { const j = i + d; if (j < 0 || j >= l.length) return; bij(() => { [l[i], l[j]] = [l[j], l[i]]; }); blad(); };
const pas = (x, nieuw) => bewerkDia(x, { nieuwPlaatje, kiesBestand, toast, klaar: (n) => { bij(() => { Object.assign(x, n); if (nieuw) S.sponsors.push(x); }); blad(); if (nieuw) $('blad').querySelector('.r.sp:last-of-type')?.scrollIntoView({ block: 'center' }); toast('Dia bewaard'); } });
/* een plaatje dat al schermvullend is (een dia uit PowerPoint) komt zonder rand in beeld */
const isVol = async (f) => { try { const b = await createImageBitmap(f); return b.width >= 1200 && Math.abs(b.width / b.height - 16 / 9) < .03; } catch (e) { return false; } };
const BL = {
  Sponsors() {
    return [veld('Tekst onder nieuwe plaatjes', 'band'), ...S.sponsors.map((x, i) => { const im = mk('img', { className: 'th', alt: '' }); Plaatjes.pak(foto(x.img)).then((u) => { if (u) im.src = u; });
      const n = mk('input', { value: x.naam, oninput: (e) => { x.naam = e.target.value; bewaar(); } }), s = mk('input', { type: 'number', min: 2, max: 120, value: x.sec, oninput: (e) => { bij(() => { x.sec = +e.target.value || 10; }); } }); n.setAttribute('aria-label', 'Naam sponsor'); s.setAttribute('aria-label', 'Seconden in beeld'); s.title = 'Seconden in beeld';
      return mk('div', { className: 'r sp' }, im, n, s, mk('div', { className: 'kn' }, ...(x.img.endsWith('.mp4') ? [mk('em', {}, 'filmpje')] : [mk('button', { type: 'button', className: 'pas', onclick: () => pas(x) }, 'Aanpassen')]), kn('↑', () => schuif(S.sponsors, i, -1), 'Omhoog'), kn('↓', () => schuif(S.sponsors, i, 1), 'Omlaag'), kn('×', () => { bij(() => S.sponsors.splice(i, 1)); blad(); }, 'Weghalen'))); }),
    mk('p', { className: 'uit' }, 'Het getal is hoeveel seconden de sponsor blijft staan.'),
    mk('div', { className: 'ac' }, kn('Plaatjes toevoegen', () => kiesBestand(true, async (fs) => { try { for (const f of fs) { const img = await nieuwPlaatje(f); const vol = await isVol(f); bij(() => S.sponsors.push({ id: img, naam: f.name.replace(/\.\w+$/, ''), img, sec: 10, ...(vol ? { vol } : {}) })); } blad(); } catch (e) { toast('Dit plaatje kan ik niet bewaren'); } })), kn('Nieuwe dia', () => pas({ id: 'n' + Date.now(), naam: 'Nieuwe dia', img: '', sec: 10 }, true)), kn('Weggehaalde terugzetten', () => { bij(() => S.sponsors.push(...structuredClone(DIAS).filter((d) => !S.sponsors.some((x) => x.id === d.id)))); blad(); }))];
  },
  Logo() { return [veld('Naam van de zitting', 'naam'), veld('Tekst eronder', 'onder'), mk('div', { className: 'ac' }, kn(S.logo ? 'Ander logo kiezen' : 'Logo kiezen', () => kiesBestand(false, async ([f]) => { try { S.logo = await nieuwPlaatje(f); bewaar(); blad(); } catch (e) { toast('Dit plaatje kan ik niet bewaren'); } })), ...(S.logo ? [kn('Logo weghalen', () => { S.logo = ''; bewaar(); blad(); })] : []))]; },
  Automatisch() {
    return [mk('p', { className: 'uit' }, 'Zoveel seconden blijft elk kanaal staan als Automatisch aan is. Zet een kanaal op 0 om het over te slaan. De camera doet alleen mee als er een gekozen is.'),
      ...KANALEN.map((c) => mk('label', { className: 'r au' }, NM[c], mk('input', { type: 'number', min: 0, max: 900, value: S.duur[c], id: 'd-' + c, oninput: (e) => { wissel({ duur: { ...S.duur, [c]: Math.max(0, +e.target.value || 0) } }); } })))];
  },
  Camera() {
    const s = mk('select', { id: 'camkeus', onchange: async () => { wissel({ camId: s.value, camAan: true }); await cam(true); } });
    const vul = async () => { const l = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput' && d.deviceId); s.replaceChildren(...(l.length ? l : [{ deviceId: '', label: 'Nog geen camera gevonden' }]).map((d) => mk('option', { value: d.deviceId, selected: d.deviceId === S.camId }, d.label || 'Camera'))); if (l.length && !l.some((d) => d.deviceId === S.camId)) s.prepend(mk('option', { value: '', selected: true }, 'Kies een camera')); };
    vul().catch(() => {});
    return [mk('div', { className: 'ac' }, kn('Camera zoeken', async () => { if (await cam(true)) await vul(); })), mk('label', {}, 'Welke camera', s), mk('label', { className: 'vk' }, mk('input', { type: 'checkbox', checked: S.camVul, onchange: (e) => { S.camVul = e.target.checked; bewaar(); } }), 'Beeld vult het hele scherm'), mk('p', { className: 'uit' }, 'Kies de HDMI-adapter en niet de camera van de Mac zelf. Is de camera weg, dan komt vanzelf het logo op de tv.')];
  },
  Bewaren() {
    return [mk('p', { className: 'uit' }, 'Alles wordt vanzelf in deze browser bewaard. Maak een back-up als je naar een andere Mac wilt.'), mk('div', { className: 'ac' }, kn('Back-up opslaan', async () => { const p = {}; for (const id of new Set([S.logo, ...S.sponsors.flatMap((x) => [x.img, ...(x.dia ? x.dia.el.map((e) => e.id) : [])])])) { if (!id || id.startsWith('img/')) continue; const b = await Plaatjes.blob(id); if (b) p[id] = await new Promise((q) => { const r = new FileReader(); r.onload = () => q(r.result); r.readAsDataURL(b); }); }
      const a = mk('a', { href: URL.createObjectURL(new Blob([JSON.stringify({ zitting: 1, s: S, p })], { type: 'application/json' })), download: 'regiebank-zitting.json' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); }),
    kn('Back-up openen', () => kiesBestand(false, async ([f]) => { try { const o = JSON.parse(await f.text()); if (!o.zitting || !Array.isArray(o.s.sponsors)) throw 0; for (const id in o.p) await Plaatjes.zet(id, await (await fetch(o.p[id])).blob()); S = Opslag.bij(o.s); tbVul(); bewaar(); bc.postMessage({ plaatjes: 1 }); blad(); toast('Back-up staat erin'); } catch (e) { toast('Dit is geen back-up van deze regiebank'); } }, '.json')))];
  }
};
function blad() { $('tabs').replaceChildren(...Object.keys(BL).map((t) => { const b = kn(t, () => { tab = t; blad(); }); b.setAttribute('aria-pressed', t === tab); return b; })); $('blad').replaceChildren(...BL[tab]()); }
$('inst').onclick = () => { blad(); $('dlg').showModal(); }; $('klaar').onclick = () => $('dlg').close();

/* ---- code ---- */
const binnen = () => { document.body.classList.remove('dicht'); Opslag.schrijf(S); toon(); cam(); bc.postMessage({ hoe: 1 }); if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); if (navigator.wakeLock) navigator.wakeLock.request('screen').catch(() => {}); };
$('login').onsubmit = async (e) => { e.preventDefault(); const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode($('code').value.trim())))].map((x) => x.toString(16).padStart(2, '0')).join(''); if (h !== HASH) { $('fout').textContent = 'Die code klopt niet'; $('code').select(); return; } try { localStorage.setItem('zitting-in', h); } catch (x) { /* */ } binnen(); };
if (localStorage.getItem('zitting-in') === HASH) binnen();
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
