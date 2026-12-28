/* Glas: de uitstraling van 'alleen animaties' (Mac, iPad en de animatieknoppen).
   1. mooi(): gewone letters in plaats van HOOFDLETTERS en geen emoji's (de icoontjes staan in glas.css)
   2. licht(): het beeld van de animatie schijnt heel vaag door het hele scherm. Alles gebeurt op piepkleine plaatjes, dus het kost bijna niets */
window.Glas = (() => {
  const EMO = /[\u{1F300}-\u{1FAFF}\u2600-\u26FF\u2705\u2715\u23E9-\u23FA\u25A0\u25B6\u25C0\u25CB\u25CF\u2605\u270E\uFE0F]\s?/gu;
  const HOUD = new Set(['BG', 'CLD', 'FF', 'SS', 'ATEM', 'EBU', 'QR', 'TV', 'OK', 'LED', 'HDMI', 'PVW', 'FPS', 'NOS', 'USB', 'REC', 'AAN', 'UIT']);
  const NAAM = [[/\bvrijthof\b/g, 'Vrijthof'], [/\bsittard\b/g, 'Sittard'], [/\bwhatsapp\b/gi, 'WhatsApp'], [/\bebu\b/gi, 'EBU'], [/\batem\b/gi, 'ATEM'], [/\bipad\b/gi, 'iPad'], [/\bmac\b/g, 'Mac'], [/\bjeugprins\b/g, 'Jeugprins'], [/\badjudant\b/g, 'Adjudant']];
  const cap = (s) => s.replace(/\p{L}/u, (c) => c.toUpperCase());
  function mooi(s) {
    if (!/[\p{Lu}]{2}|[^\x00-\u024F]/u.test(s)) return s;
    let r = s.replace(EMO, '');
    if (/\p{Lu}{2}/u.test(r)) {
      if (!/\p{Ll}/u.test(r) && !HOUD.has(r.trim())) r = cap(r.toLowerCase());
      else r = r.replace(/(?<!\p{L})\p{Lu}{2,}(?:[ \-/]\p{Lu}{2,})*(?!\p{L})/gu, (w) => (w.split(/[ \-/]/).every((q) => HOUD.has(q)) ? w : cap(w.replace(/\p{Lu}+/gu, (q) => (HOUD.has(q) ? q : q.toLowerCase())))));
      for (const [a, b] of NAAM) r = r.replace(a, b);
    }
    return r;
  }
  const aan = () => { const c = document.body.classList; return c.contains('animonly') || c.contains('ani') || c.contains('anemb'); };
  const NIET = 'input, textarea, select, script, style, em, code, .side, #ask, [data-ruw]';
  const oud = new Map(); /* de echte tekst, om terug te zetten als de volledige regie terugkomt */
  function terug() { oud.forEach(([t, m], n) => { if (n.isConnected && n.data === m) n.data = t; }); oud.clear(); }
  setInterval(() => oud.forEach((_, n) => { if (!n.isConnected) oud.delete(n); }), 5000);
  function net(n) {
    if (n.nodeType === 3) { const p = n.parentElement; if (!p || p.closest(NIET)) return; const t = n.data, m = mooi(t); if (m !== t) { oud.set(n, [t, m]); n.data = m; } return; }
    if (n.nodeType !== 1 || n.closest(NIET)) return;
    const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT); let q; while ((q = w.nextNode())) net(q);
  }
  function kijk(roots) {
    const els = roots.map((q) => document.querySelector(q)).filter(Boolean), alles = () => { if (aan()) els.forEach(net); else if (oud.size) terug(); };
    const ob = new MutationObserver((L) => { if (!aan()) return; for (const m of L) { if (m.type === 'characterData') net(m.target); else m.addedNodes.forEach(net); } });
    els.forEach((e) => ob.observe(e, { subtree: true, childList: true, characterData: true }));
    new MutationObserver(alles).observe(document.body, { attributes: true, attributeFilter: ['class'] }); alles();
  }
  function licht(bron) {
    const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; return [c, x]; };
    const S = [[320, 180], [80, 45], [20, 12], [8, 5], [16, 10], [32, 20], [64, 40]].map(([w, h]) => mk(w, h)), bg = S[S.length - 1][0]; bg.id = 'glasBg'; bg.setAttribute('aria-hidden', 'true'); document.body.prepend(bg);
    const trap = () => {
      if (document.hidden || !aan()) return; const b = bron(); if (!b || !b.width) return;
      try { S.forEach(([c, x], i) => { x.globalAlpha = i === 3 ? 0.22 : 1; x.drawImage(i ? S[i - 1][0] : b, 0, 0, c.width, c.height); }); } catch (e) { /* */ }
    };
    /* bij een licht beeld (crème, wit) gaat de achtergrond zachter, zodat witte letters altijd goed leesbaar blijven */
    const meet = () => { if (document.hidden || !aan()) return; try { const d = S[3][1].getImageData(0, 0, 8, 5).data; let l = 0; for (let i = 0; i < d.length; i += 4) l += d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; bg.style.setProperty('--licht', (0.78 - 0.44 * l / 40 / 255).toFixed(2)); } catch (e) { /* */ } };
    setInterval(trap, 200); setInterval(meet, 1000); trap();
  }
  /* donkere stand: zwarte achtergrond plus een regelbare dimlaag over het hele bedienscherm. De tv krijgt een eigen beeld en dimt nooit mee */
  const DK = 'regiebank-helder', helder = () => { let v = 60; try { v = +localStorage.getItem(DK) || 60; } catch (e) { /* */ } return Math.min(100, Math.max(20, v)); };
  function dim() {
    let d = document.getElementById('glasDim'); if (!d) { d = document.createElement('div'); d.id = 'glasDim'; d.setAttribute('aria-hidden', 'true'); document.body.append(d); }
    const v = helder(); d.style.opacity = ((100 - v) / 100).toFixed(2);
    document.querySelectorAll('.helder').forEach((e) => { const i = e.querySelector('input'); if (+i.value !== v) i.value = v; i.style.setProperty('--v', `${(v - 20) / 0.8}%`); e.querySelector('output').textContent = `${v}%`; });
  }
  function schuif() {
    const l = document.createElement('label'); l.className = 'helder'; l.innerHTML = '<span>Helderheid</span><output></output><input type="range" min="20" max="100" step="5" aria-label="Helderheid van dit scherm">';
    const i = l.querySelector('input'); i.value = helder();
    i.addEventListener('input', () => { try { localStorage.setItem(DK, i.value); } catch (e) { /* */ } dim(); });
    i.addEventListener('change', () => i.blur()); setTimeout(dim); return l;
  }
  /* spoelen: de voortgangsbalk verslepen, net als bij een filmpje. Alleen slepen telt; een tik doet niets, zodat je tijdens de show niet per ongeluk springt.
     info() geeft {k: animatie, d: duur in seconden, id: starttijd} of null als deze animatie niet te spoelen is.
     Tijdens het slepen: voor(k, sec) = alleen zelf kijken; bij loslaten: zet(k, sec) = de tv springt; voor(null) = klaar met kijken. Esc = toch niet. */
  function spoel(el, info, zet, voor) {
    let P = null; const plek = (e, d) => { const r = el.getBoundingClientRect(); return Math.round(Math.min(Math.max(0, d - 0.3), Math.max(0, (e.clientX - r.left) / r.width * d)) * 100) / 100; };
    const nog = () => { const q = info(); return q && q.k === P.k && q.id === P.id0 ? q : null; };
    const eind = () => { const l = P && !P.los; P = null; el.classList.remove('sleept'); if (l) voor(null); };
    el.addEventListener('pointerdown', (e) => { const q = info(); if (!q || e.button || P) return; P = { id: e.pointerId, x: e.clientX, k: q.k, id0: q.id, los: true }; try { el.setPointerCapture(e.pointerId); } catch (er) { /* */ } });
    el.addEventListener('pointermove', (e) => { if (!P || e.pointerId !== P.id) return; if (P.los) { if (Math.abs(e.clientX - P.x) < 8) return; P.los = false; el.classList.add('sleept'); } const q = nog(); if (!q) { eind(); return; } voor(q.k, plek(e, q.d), q.d); });
    el.addEventListener('pointerup', (e) => { if (!P || e.pointerId !== P.id) return; const q = !P.los && nog(), s = q && plek(e, q.d); eind(); if (q) zet(q.k, s, true); });
    el.addEventListener('pointercancel', (e) => { if (P && e.pointerId === P.id) eind(); });
    window.addEventListener('keydown', (e) => { if (e.key !== 'Escape' || !P || P.los) return; e.preventDefault(); e.stopImmediatePropagation(); eind(); }, true);
  }
  return { mooi, kijk, licht, schuif, dim, spoel };
})();
