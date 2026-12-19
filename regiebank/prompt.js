/* Regiebank – autocue-weergave (gedeeld door iPad, los scherm en het voorbeeld op de regie).
   De plek in de tekst is een teken-positie: zo staat elk scherm op hetzelfde woord, hoe breed het ook is.
   Snelheid in woorden per minuut (± 6 tekens per woord). */
window.RBPrompt = function RBPrompt(root) {
  root.classList.add('rbp');
  if (!document.getElementById('rbp-css')) {
    const st = document.createElement('style'); st.id = 'rbp-css';
    st.textContent = `.rbp{position:relative;overflow:hidden;background:#000;color:#fff;user-select:none;-webkit-user-select:none}
.rbp .rbp-in{position:absolute;left:6%;right:6%;top:0;will-change:transform;font:600 1em/1.35 -apple-system,"Segoe UI",system-ui,sans-serif;white-space:pre-wrap;word-wrap:break-word}
.rbp .rbp-in .w{transition:color .25s;color:var(--c,#fff)}
.rbp .rbp-in .w.spk{color:var(--k,#fff);font-weight:800;letter-spacing:.04em}
.rbp .rbp-in .w.done{color:#8a8a8a}
.rbp .rbp-line{position:absolute;left:0;right:0;height:0;border-top:2px solid rgba(255,152,0,.55);pointer-events:none}
.rbp .rbp-arrow{position:absolute;left:1.2%;width:0;height:0;border:.45em solid transparent;border-left:.7em solid #ff9800;transform:translateY(-50%);pointer-events:none}
.rbp .rbp-empty{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#777;font:600 .6em/1.3 -apple-system,system-ui;text-align:center;padding:0 8%}
.rbp.mirror .rbp-in,.rbp.mirror .rbp-empty{transform:scaleX(-1)}`;
    document.head.appendChild(st);
  }
  const inner = document.createElement('div'); inner.className = 'rbp-in';
  const line = document.createElement('div'); line.className = 'rbp-line';
  const arrow = document.createElement('div'); arrow.className = 'rbp-arrow';
  const empty = document.createElement('div'); empty.className = 'rbp-empty';
  root.append(inner, line, arrow, empty);
  let txt = null, words = [], lines = [], dirty = true, lastW = 0, lastSize = 0, total = 0, lastDone = -1, shown = null;
  /* meerdere presentatoren: regel die begint met NAAM: (hoofdletters) = vanaf daar zijn/haar kleur */
  const SPK = [['#4fc3f7', '#d4efff'], ['#ff6fb5', '#ffdcee'], ['#69e07a', '#dbf7df'], ['#ffd54f', '#fff2c7'], ['#b388ff', '#ebe0ff'], ['#ffab40', '#ffe7c7']];
  const SPK_RE = /(^|\n)[ \t]*([A-ZÀ-Ý][A-ZÀ-Ý0-9'.&-]*(?: [A-ZÀ-Ý][A-ZÀ-Ý0-9'.&-]*){0,2}):/g;
  const READ = 0.3; /* leesregel op 30% van boven */
  function setText(t, emptyMsg) {
    t = String(t || '');
    empty.textContent = t.trim() ? '' : (emptyMsg || 'Geen tekst');
    if (t === txt) return;
    txt = t; inner.textContent = ''; words = []; shown = null;
    /* sprekers zoeken: [begin naam, einde dubbele punt, kleur] */
    const spk = [], names = {}; let sm; SPK_RE.lastIndex = 0;
    while ((sm = SPK_RE.exec(t))) { const nm = sm[2]; if (!(nm in names)) names[nm] = Object.keys(names).length % SPK.length; const a = sm.index + sm[1].length + (sm[0].length - sm[1].length - nm.length - 1); spk.push([a, a + nm.length + 1, SPK[names[nm]]]); }
    let si = -1;
    const re = /(\s+)|(\S+)/g; let m, c = 0; const frag = document.createDocumentFragment();
    while ((m = re.exec(t))) {
      if (m[1]) frag.appendChild(document.createTextNode(m[1]));
      else {
        while (si + 1 < spk.length && spk[si + 1][0] <= c) si++;
        const s = document.createElement('span'); s.className = 'w'; s.textContent = m[2];
        if (si >= 0) { const [a, b, col] = spk[si]; if (c >= a && c < b) { s.classList.add('spk'); s.style.setProperty('--k', col[0]); } else s.style.setProperty('--c', col[1]); }
        frag.appendChild(s); words.push({ el: s, c });
      }
      c += m[0].length;
    }
    total = c; inner.appendChild(frag); dirty = true; lastDone = -1;
  }
  /* regels opmeten: per regel de eerste teken-positie en de hoogte */
  function measure() {
    lines = []; let lastTop = -1;
    for (const w of words) { const top = w.el.offsetTop; if (top !== lastTop) { lines.push({ c: w.c, y: top }); lastTop = top; } }
    lines.push({ c: total + 1, y: inner.scrollHeight });
    dirty = false;
  }
  function yOf(pos) {
    if (!lines.length) return 0;
    let lo = 0, hi = lines.length - 1;
    while (lo < hi - 1) { const mid = (lo + hi) >> 1; if (lines[mid].c <= pos) lo = mid; else hi = mid; }
    const a = lines[lo], b = lines[lo + 1] || a;
    if (pos <= a.c || b === a) return a.y;
    return a.y + (b.y - a.y) * Math.min(1, (pos - a.c) / Math.max(1, b.c - a.c));
  }
  /* pos = teken-positie op de leesregel; size = lettergrootte als deel van de schermhoogte */
  function render(pos, size, mirror) {
    const h = root.clientHeight || 1, w = root.clientWidth, fs = Math.max(14, Math.round(h * (size || 0.09)));
    if (fs !== lastSize || w !== lastW) { root.style.fontSize = fs + 'px'; lastSize = fs; lastW = w; dirty = true; }
    root.classList.toggle('mirror', !!mirror);
    if (dirty) measure();
    /* zacht naar de nieuwe plek glijden (stem volgen of terugspoelen springt anders); grote sprongen meteen */
    pos = Math.max(0, pos);
    if (shown === null || Math.abs(pos - shown) > 400) shown = pos; else shown += (pos - shown) * 0.18;
    const ry = h * READ, y = yOf(shown);
    inner.style.transform = `translateY(${Math.round(ry - y - fs * 0.6)}px)${mirror ? ' scaleX(-1)' : ''}`;
    line.style.top = `${ry}px`; arrow.style.top = `${ry}px`;
    /* gelezen woorden iets grijzer */
    let k = 0; while (k < words.length && words[k].c < pos - 2) k++;
    if (k !== lastDone) { const a = Math.min(k, lastDone < 0 ? 0 : lastDone), b = Math.max(k, lastDone < 0 ? words.length : lastDone); for (let i = a; i < b; i++) words[i].el.classList.toggle('done', i < k); lastDone = k; }
  }
  return { setText, render, get total() { return total; }, refresh() { dirty = true; } };
};
/* gedeelde klok voor het scrollen: positie = basis + snelheid × tijd sinds basis */
window.RBPrompt.cps = (wpm) => (Math.max(20, Math.min(400, +wpm || 140)) * 6) / 60;
