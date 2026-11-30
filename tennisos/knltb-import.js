/*
 * TennisOS · KNLTB-screenshotimport (v27) — browserdeel.
 *
 * 1. Afbeelding laden en in overlappende horizontale tegels knippen, zodat
 *    ook zeer lange screenshots volledig gelezen worden (iOS Safari weigert
 *    canvassen groter dan ±16,7 megapixel).
 * 2. Per tegel twee OCR-passes (grijs met contrast, zwart-wit). Donkere
 *    screenshots worden automatisch omgekeerd.
 * 3. Elke gevonden wedstrijdkaart apart, vergroot, opnieuw lezen.
 * 4. Alles op positie samenvoegen (KNLTBParser) en tonen in een controlescherm.
 *    Er wordt NIETS opgeslagen voordat de gebruiker op "Opslaan" klikt.
 */
(function () {
  'use strict';
  const P = window.KNLTBParser;
  const TESSERACT_URL = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
  const MAX_TILE_PIXELS = 4.2e6;

  const $ = id => document.getElementById(id);
  // `data` is in index.html met `let` gedeclareerd: globaal bereikbaar, maar niet als window.data.
  // eslint-disable-next-line no-undef
  const getData = () => (typeof data !== 'undefined' ? data : window.data);
  const escHtml = v => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  // ───────────────────────── afbeeldingen ─────────────────────────
  async function loadImage(file) {
    if (typeof createImageBitmap === 'function') {
      try { return await createImageBitmap(file); } catch (e) { /* val terug op <img> */ }
    }
    const url = URL.createObjectURL(file);
    try {
      const img = new Image(); img.decoding = 'async'; img.src = url; await img.decode();
      return img;
    } finally { URL.revokeObjectURL(url); }
  }
  const imgW = img => img.naturalWidth || img.width;
  const imgH = img => img.naturalHeight || img.height;

  function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }

  /** Knip gebied (sx,sy,sw,sh) uit de bron, schaal met s en maak grijs. */
  function regionCanvas(img, sx, sy, sw, sh, s) {
    const c = makeCanvas(sw * s, sh * s);
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height);
    return c;
  }

  /** Grijswaarden + contrast rekken; keert om als de achtergrond donker is. */
  function grayStretch(canvas) {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const frame = ctx.getImageData(0, 0, canvas.width, canvas.height), d = frame.data;
    const n = canvas.width * canvas.height;
    const gray = new Uint8ClampedArray(n);
    const hist = new Uint32Array(256);
    let sum = 0;
    for (let i = 0, j = 0; j < n; i += 4, j++) { const v = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) | 0; gray[j] = v; hist[v]++; sum += v; }
    // Achtergrond = meest voorkomende helderheid. Donker → omkeren.
    let mode = 0; for (let v = 1; v < 256; v++) if (hist[v] > hist[mode]) mode = v;
    const invert = mode < 110;
    let lo = 0, hi = 255, acc = 0;
    const cut = n * 0.005;
    for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc > cut) { lo = v; break; } }
    acc = 0; for (let v = 255; v >= 0; v--) { acc += hist[v]; if (acc > cut) { hi = v; break; } }
    const range = Math.max(1, hi - lo);
    for (let i = 0, j = 0; j < n; i += 4, j++) {
      let v = ((gray[j] - lo) / range) * 255;
      if (invert) v = 255 - v;
      v = v < 0 ? 0 : v > 255 ? 255 : v;
      d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; gray[j] = v;
    }
    ctx.putImageData(frame, 0, 0);
    return { canvas, invert, mean: sum / n };
  }

  /** Otsu-drempel op een grijs canvas → nieuw zwart-witcanvas. */
  function binarize(grayCanvas) {
    const c = makeCanvas(grayCanvas.width, grayCanvas.height);
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(grayCanvas, 0, 0);
    const frame = ctx.getImageData(0, 0, c.width, c.height), d = frame.data;
    const hist = new Float64Array(256); const n = c.width * c.height;
    for (let i = 0; i < d.length; i += 4) hist[d[i]]++;
    let sumAll = 0; for (let t = 0; t < 256; t++) sumAll += t * hist[t];
    let sumB = 0, wB = 0, best = 0, thr = 128;
    for (let t = 0; t < 256; t++) {
      wB += hist[t]; if (!wB) continue; const wF = n - wB; if (!wF) break;
      sumB += t * hist[t];
      const mB = sumB / wB, mF = (sumAll - sumB) / wF;
      const between = wB * wF * (mB - mF) * (mB - mF);
      if (between > best) { best = between; thr = t; }
    }
    for (let i = 0; i < d.length; i += 4) { const v = d[i] <= thr ? 0 : 255; d[i] = d[i + 1] = d[i + 2] = v; }
    ctx.putImageData(frame, 0, 0);
    return c;
  }

  // ───────────────────────── OCR ─────────────────────────
  async function loadTesseract() {
    if (window.Tesseract) return window.Tesseract;
    await new Promise((resolve, reject) => {
      const sc = document.createElement('script'); sc.src = TESSERACT_URL; sc.onload = resolve;
      sc.onerror = () => reject(new Error('De OCR-bibliotheek kon niet worden geladen. Controleer de internetverbinding en probeer het opnieuw.'));
      document.head.appendChild(sc);
    });
    return window.Tesseract;
  }

  async function recognize(worker, canvas, psm) {
    await worker.setParameters({ tessedit_pageseg_mode: String(psm), preserve_interword_spaces: '1', user_defined_dpi: '300' });
    return worker.recognize(canvas);
  }

  /** Woorden die door een tegelrand doorgesneden zijn weglaten. */
  function dropCutWords(words, regionTop, regionBottom, imageH) {
    return words.filter(w => (regionTop <= 0 || w.y0 > regionTop + 1) && (regionBottom >= imageH || w.y1 < regionBottom - 1));
  }

  /**
   * Volledige analyse van één screenshot. Geeft {records, debug} terug.
   * onProgress(tekst, fractie) wordt tijdens het lezen aangeroepen.
   */
  async function analyseFile(file, options) {
    const opts = Object.assign({ ownName: P.DEFAULT_OWN_NAME, onProgress: () => {} }, options || {});
    const progress = opts.onProgress;
    progress('Afbeelding laden…', 0);
    const img = await loadImage(file);
    const W = imgW(img), H = imgH(img);
    if (!W || !H) throw new Error('De afbeelding kon niet worden gelezen.');
    const Tesseract = await loadTesseract();
    progress('OCR voorbereiden (taalbestanden laden)…', 0.02);
    const worker = await Tesseract.createWorker('nld+eng', 1, opts.workerOptions || {});
    const debug = { width: W, height: H, tiles: [], crops: [], texts: [] };
    try {
      // Schaal zodat de breedte ±1500 px is (kleine tekst vergroten, enorme verkleinen).
      const s = Math.min(2.5, Math.max(0.75, 1500 / W));
      const tileHOrig = Math.max(400, Math.floor(Math.min(2400 / s, MAX_TILE_PIXELS / (W * s * s))));
      const overlapOrig = Math.floor(tileHOrig * 0.33);
      const tiles = [];
      for (let top = 0; ; top += tileHOrig - overlapOrig) {
        const h = Math.min(tileHOrig, H - top);
        tiles.push({ top, h });
        if (top + h >= H) break;
      }
      debug.scale = s; debug.tileCount = tiles.length;
      const all = [];
      let hSum = [], cardH = [];
      const totalSteps = tiles.length * 2 + 1;
      let step = 0;
      for (let ti = 0; ti < tiles.length; ti++) {
        const t = tiles[ti];
        const base = grayStretch(regionCanvas(img, 0, t.top, W, t.h, s));
        const variants = [['grijs', base.canvas, 11], ['zw', binarize(base.canvas), 6]];
        for (const [label, canvas, psm] of variants) {
          progress(`Screenshot lezen: deel ${ti + 1}/${tiles.length} (${label})…`, 0.05 + 0.6 * (step++ / totalSteps));
          const res = await recognize(worker, canvas, psm);
          const words = dropCutWords(P.wordsFromTesseract(res, { x: 0, y: t.top, scale: s }), t.top, t.top + t.h, H);
          const parsed = P.parseWords(words, { ownName: opts.ownName, passId: `t${ti}-${label}`, weight: 1 });
          all.push(...parsed.candidates);
          if (parsed.hMed) hSum.push(parsed.hMed);
          if (parsed.typicalCard && parsed.candidates.length > 1) cardH.push(parsed.typicalCard);
          debug.texts.push(`── Deel ${ti + 1}/${tiles.length} · ${label} ──\n${res.data.text || '(geen tekst)'}`);
          debug.tiles.push({ ti, label, words: words.length, candidates: parsed.candidates.length, orientation: parsed.orientation });
        }
      }
      const hMed = hSum.length ? hSum.sort((a, b) => a - b)[Math.floor(hSum.length / 2)] : 14;
      const typicalCard = cardH.length ? cardH.sort((a, b) => a - b)[Math.floor(cardH.length / 2)] : hMed * 14;
      const tolerance = Math.max(hMed * 2.5, typicalCard * 0.3);
      let merged = P.mergeCandidates(all, { tolerance });

      // Elke kaart afzonderlijk en vergroot opnieuw lezen.
      const cropScale = Math.min(3, Math.max(1, 30 / Math.max(6, hMed)));
      const crops = merged.map(m => ({ top: Math.max(0, Math.floor(m.top - hMed * 1.2)), bottom: Math.min(H, Math.ceil(m.bottom + hMed * 1.2)), y: m.y }))
        .filter(c => c.bottom - c.top > hMed * 2);
      const cropCands = [];
      for (let ci = 0; ci < crops.length; ci++) {
        const c = crops[ci];
        progress(`Wedstrijdkaart ${ci + 1}/${crops.length} nauwkeurig lezen…`, 0.65 + 0.33 * (ci / Math.max(1, crops.length)));
        const cs = Math.min(cropScale, Math.sqrt(MAX_TILE_PIXELS / (W * (c.bottom - c.top))));
        const g = grayStretch(regionCanvas(img, 0, c.top, W, c.bottom - c.top, cs));
        const res = await recognize(worker, g.canvas, 6);
        const words = P.wordsFromTesseract(res, { x: 0, y: c.top, scale: cs });
        const parsed = P.parseWords(words, { ownName: opts.ownName, passId: `crop${ci}`, weight: 2 });
        // Alleen de kaart die bij deze uitsnede hoort (niet een stukje van de buurkaart).
        const own = parsed.candidates.filter(k => Math.abs(k.y - c.y) <= tolerance);
        cropCands.push(...own);
        debug.texts.push(`── Wedstrijdkaart ${ci + 1} (uitsnede) ──\n${res.data.text || '(geen tekst)'}`);
        debug.crops.push({ ci, top: c.top, bottom: c.bottom, candidates: own.length });
      }
      merged = P.mergeCandidates(all.concat(cropCands), { tolerance });
      const records = P.finalize(merged);
      progress('Klaar.', 1);
      debug.ocrText = debug.texts.join('\n\n');
      return { records, debug };
    } finally {
      try { await worker.terminate(); } catch (e) { /* al gestopt */ }
      if (img && typeof img.close === 'function') img.close();
    }
  }

  // ───────────────────────── controlescherm ─────────────────────────
  const FIELD_DEFS = [
    ['date', 'Datum', 'date'], ['type', 'Type', 'select:Enkel,Dubbel'], ['opponent', 'Tegenstander', 'text'], ['opponentRating', 'Rating tegenstander', 'num'],
    ['partnerName', 'Partner (dubbel)', 'text'], ['partnerRating', 'Rating partner', 'num'], ['opponent2', 'Tegenstander 2 (dubbel)', 'text'], ['opponent2Rating', 'Rating tegenstander 2', 'num'],
    ['myRating', 'Mijn rating vooraf', 'num'], ['ratingChange', 'Ratingverandering', 'num'], ['postRating', 'Mijn rating erna', 'num'],
    ['score', 'Score (jij eerst)', 'text'], ['result', 'Uitslag', 'select:unknown=Onbekend,win=Gewonnen,loss=Verloren'],
    ['tournament', 'Toernooi / competitie', 'text'], ['title', 'Ronde / titel', 'text'], ['location', 'Club / baan', 'text']
  ];

  let state = null;

  function existingKey(m) { return `${m.date}|${P.norm(m.opponent)}|${m.type}`; }

  function renderReview(container, records, ctx) {
    const existing = new Set((ctx.existingMatches || []).map(existingKey));
    state = { records: records.map((r, i) => ({ ...r, idx: i, include: true })), container, ctx };
    state.records.forEach(r => { r.duplicate = existing.has(`${r.fields.date}|${P.norm(r.fields.opponent)}|${r.fields.type}`) && !!r.fields.date && !!r.fields.opponent; if (r.duplicate) r.include = false; });
    draw();
  }

  function fieldInput(rec, [key, label, kind]) {
    const value = rec.fields[key] ?? '';
    const u = rec.uncertain[key];
    const id = `kr-${rec.idx}-${key}`;
    let input;
    if (kind.startsWith('select:')) {
      const opts = kind.slice(7).split(',').map(o => o.includes('=') ? o.split('=') : [o, o]);
      const withEmpty = key === 'type' ? [['', '— kies —'], ...opts] : opts;
      input = `<select id="${id}" data-rec="${rec.idx}" data-field="${key}">${withEmpty.map(([v, l]) => `<option value="${escHtml(v)}"${String(value) === v ? ' selected' : ''}>${escHtml(l)}</option>`).join('')}</select>`;
    } else {
      const type = kind === 'date' ? 'date' : 'text';
      input = `<input id="${id}" type="${type}" ${kind === 'num' ? 'inputmode="decimal"' : ''} value="${escHtml(value)}" data-rec="${rec.idx}" data-field="${key}" placeholder="${u ? 'onzeker — zie voorstel' : 'onbekend'}">`;
    }
    const sug = u ? `<div class="kr-sug"><span>Voorstel: <b>${escHtml(u.suggestion)}</b>${u.options && u.options.length > 1 ? ` <span class="kr-alt">(gelezen: ${u.options.map(escHtml).join(' / ')})</span>` : ''}</span><button type="button" class="secondary kr-use" data-rec="${rec.idx}" data-field="${key}">Gebruik</button><small>${escHtml(u.reason || '')}</small></div>` : '';
    const empty = !String(value).trim() || (key === 'result' && value === 'unknown');
    return `<div class="field kr-field${u ? ' kr-uncertain' : empty ? ' kr-empty' : ''}"><label for="${id}">${escHtml(label)}</label>${input}${sug}</div>`;
  }

  function draw() {
    const { records, container } = state;
    const selected = records.filter(r => r.include).length;
    const complete = records.filter(r => !P.missingFields({ fields: r.fields }).length && !Object.keys(r.uncertain).length).length;
    const html = [];
    html.push(`<div class="kr-summary"><strong>${records.length} wedstrijdkaart(en) herkend</strong> · ${complete} volledig en zeker · ${records.length - complete} met controlepunten. <br><span class="small">Er is nog niets opgeslagen. Controleer en corrigeer hieronder, en klik dan op <b>Opslaan</b>. Gele velden zijn onzeker: de waarde wordt pas gebruikt als jij op “Gebruik” klikt of hem zelf invult.</span></div>`);
    html.push(`<div class="kr-actions"><button type="button" class="green" id="krSave">Opslaan (${selected} geselecteerd)</button><button type="button" class="secondary" id="krAll">Alles selecteren</button><button type="button" class="secondary" id="krNone">Niets selecteren</button><button type="button" class="secondary" id="krCancel">Annuleren</button></div>`);
    records.forEach(rec => {
      const miss = P.missingFields({ fields: rec.fields });
      const showDoubles = rec.fields.type === 'Dubbel' || (rec.uncertain.type && rec.uncertain.type.suggestion === 'Dubbel') || rec.uncertain.partnerName || rec.uncertain.opponent2;
      const defs = FIELD_DEFS.filter(d => showDoubles || !['partnerName', 'partnerRating', 'opponent2', 'opponent2Rating'].includes(d[0]));
      html.push(`<details class="kr-card${rec.include ? '' : ' kr-off'}" ${rec.include && (miss.length || Object.keys(rec.uncertain).length) ? 'open' : ''}>
        <summary><label class="kr-check" onclick="event.stopPropagation()"><input type="checkbox" data-include="${rec.idx}" ${rec.include ? 'checked' : ''}> importeren</label>
        <span class="kr-title"><b>${rec.idx + 1}. ${escHtml(rec.fields.date || 'datum ?')}</b> · ${escHtml(rec.fields.opponent || (rec.uncertain.opponent && rec.uncertain.opponent.suggestion + ' ?') || 'tegenstander ?')} · ${escHtml(rec.fields.score || 'score ?')} · ${rec.fields.result === 'win' ? 'Gewonnen' : rec.fields.result === 'loss' ? 'Verloren' : 'uitslag ?'}</span>
        ${rec.duplicate ? '<span class="kr-badge">staat al in TennisOS</span>' : ''}${rec.chainConfirmed ? '<span class="kr-badge kr-ok">rating bevestigd door keten</span>' : ''}${miss.length || Object.keys(rec.uncertain).length ? '<span class="kr-badge kr-warn">controle nodig</span>' : '<span class="kr-badge kr-ok">volledig</span>'}</summary>
        <div class="formgrid">${defs.map(d => fieldInput(rec, d)).join('')}</div>
        ${rec.issues.length ? `<ul class="kr-issues">${rec.issues.map(i => `<li>${escHtml(i)}</li>`).join('')}</ul>` : ''}
        <details class="kr-raw"><summary>OCR-tekst van deze kaart</summary><pre>${escHtml(rec.excerpt || '')}</pre></details>
      </details>`);
    });
    container.innerHTML = html.join('');
    container.querySelectorAll('[data-field]').forEach(el => {
      if (el.classList.contains('kr-use')) return;
      el.addEventListener('change', () => {
        const rec = state.records[+el.dataset.rec];
        rec.fields[el.dataset.field] = el.value.trim();
        delete rec.uncertain[el.dataset.field];
        recompute(rec);
        draw();
      });
    });
    container.querySelectorAll('.kr-use').forEach(btn => btn.addEventListener('click', () => {
      const rec = state.records[+btn.dataset.rec], f = btn.dataset.field;
      rec.fields[f] = String(rec.uncertain[f].suggestion);
      delete rec.uncertain[f];
      recompute(rec);
      draw();
    }));
    container.querySelectorAll('[data-include]').forEach(cb => cb.addEventListener('change', () => { state.records[+cb.dataset.include].include = cb.checked; draw(); }));
    $('krAll').onclick = () => { state.records.forEach(r => { r.include = true; }); draw(); };
    $('krNone').onclick = () => { state.records.forEach(r => { r.include = false; }); draw(); };
    $('krCancel').onclick = () => { container.innerHTML = '<p class="small">Import geannuleerd. Er is niets opgeslagen.</p>'; state = null; };
    $('krSave').onclick = save;
  }

  function recompute(rec) {
    const f = rec.fields;
    if (f.ratingChange !== '' && f.myRating !== '' && Number.isFinite(Number(f.myRating)) && Number.isFinite(Number(f.ratingChange))) {
      f.ratingChange = String(f.ratingChange).replace(',', '.'); f.myRating = String(f.myRating).replace(',', '.');
      f.postRating = (Number(f.myRating) + Number(f.ratingChange)).toFixed(4);
    }
    // Uitslag volgt de score zolang de gebruiker hem niet zelf heeft gekozen.
    const derived = P.resultFromScore(f.score);
    if (derived !== 'unknown') f.result = derived;
  }

  function save() {
    const chosen = state.records.filter(r => r.include);
    if (!chosen.length) { alert('Er is geen wedstrijd geselecteerd.'); return; }
    const noDate = chosen.filter(r => !r.fields.date || !r.fields.opponent);
    if (noDate.length) { alert(`${noDate.length} geselecteerde wedstrijd(en) hebben nog geen datum of tegenstander. Vul die in of zet het vinkje uit.`); return; }
    const out = chosen.map(r => {
      const f = r.fields;
      const missing = P.missingFields({ fields: f });
      const record = {
        date: f.date, opponent: f.opponent, type: f.type || 'Enkel', surface: 'Onbekend', score: f.score || '', result: f.result === 'win' || f.result === 'loss' ? f.result : 'unknown',
        opponentRating: f.opponentRating || '', myRating: f.myRating || '', ratingChange: f.ratingChange || '', postRating: f.postRating || '',
        partnerName: f.type === 'Dubbel' ? (f.partnerName || '') : '', partnerRating: f.type === 'Dubbel' ? (f.partnerRating || '') : '',
        opponent2: f.type === 'Dubbel' ? (f.opponent2 || '') : '', opponent2Rating: f.type === 'Dubbel' ? (f.opponent2Rating || '') : '',
        tournament: f.tournament || '', title: f.title || '', location: f.location || '', good: '', improve: '',
        source: `${state.ctx.sourceLabel || 'KNLTB-screenshot OCR'} (v27, door gebruiker gecontroleerd)`, player: state.ctx.ownName || P.DEFAULT_OWN_NAME,
        importStatus: missing.length ? 'Import onvolledig; controle nodig' : 'Import volledig; door gebruiker bevestigd', importMissingFields: missing,
        importExcerpt: r.excerpt || ''
      };
      return record;
    });
    const result = state.ctx.onSave(out);
    state.container.innerHTML = `<p class="small"><b>${result.added} wedstrijd(en) opgeslagen</b>${result.skipped ? `, ${result.skipped} overgeslagen omdat ze al bestonden` : ''}.</p>`;
    state = null;
  }


  // ───────────────────────── knop "Naar TennisOS" (bladwijzer) ─────────────────────────
  // De knop draait op de MijnKNLTB-pagina (waar jij al bent ingelogd), verzamelt
  // alle zichtbare woorden mét hun positie en stuurt die naar TennisOS. TennisOS
  // gebruikt precies dezelfde parser als bij OCR, maar dan zonder leesfouten.
  // Er gaat niets naar een server; je wachtwoord wordt niet gebruikt.
  const KNOWN_SOURCE = /(^|\.)(toernooi\.nl|knltb\.nl|tennis\.nl)$/i;
  function appUrl() { return location.origin + location.pathname; }
  function bookmarkletSource(app) {
    const code = function (A) {
      var W = [], seen = new Map(), R = document.createRange(), T = document.createTreeWalker(document.body, 4), n, m, re;
      function vis(el) { if (seen.has(el)) return seen.get(el); var s = getComputedStyle(el), v = s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity !== 0; seen.set(el, v); return v; }
      while ((n = T.nextNode())) {
        var t = n.nodeValue, p = n.parentElement;
        if (!t || !t.trim() || !p || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(p.tagName) || !vis(p)) continue;
        re = /\S+/g;
        while ((m = re.exec(t))) {
          R.setStart(n, m.index); R.setEnd(n, m.index + m[0].length);
          var r = R.getClientRects()[0];
          if (!r || r.width < 1 || r.height < 1) continue;
          W.push([m[0], Math.round(r.left + scrollX), Math.round(r.top + scrollY), Math.round(r.right + scrollX), Math.round(r.bottom + scrollY)]);
        }
      }
      if (!W.length) { alert('TennisOS: geen tekst gevonden op deze pagina.'); return; }
      var w = window.open(A + '?van=knltb&t=' + Date.now() + '#knltb-bridge', 'tennisos');
      if (!w) { alert('TennisOS: de pop-up werd geblokkeerd. Sta pop-ups toe voor deze site en probeer het opnieuw.'); return; }
      var origin = A.replace(/^(https?:\/\/[^\/]+).*$/, '$1'), sent = false;
      var data = { type: 'tennisos-knltb-words', v: 1, url: location.href, title: document.title, words: W };
      function onMsg(e) { if (e.source === w && e.data && e.data.type === 'tennisos-ready') { w.postMessage(data, origin); sent = true; removeEventListener('message', onMsg); } }
      addEventListener('message', onMsg);
      setTimeout(function () { if (!sent) alert('TennisOS reageerde niet. Open TennisOS één keer gewoon en probeer het opnieuw.'); }, 30000);
    };
    return 'javascript:' + encodeURIComponent('(' + code.toString().replace(/\n\s*/g, ' ') + ')(' + JSON.stringify(app) + ');void 0');
  }

  /** Woorden uit de knop: [tekst, x0, y0, x1, y1] → parserwoorden. */
  function wordsFromBridge(list) {
    return (Array.isArray(list) ? list : []).filter(w => Array.isArray(w) && typeof w[0] === 'string' && w.slice(1, 5).every(Number.isFinite))
      .slice(0, 200000).map(([text, x0, y0, x1, y1]) => ({ text: text.slice(0, 80), x0, y0, x1, y1, conf: 99 }));
  }

  /** Geplakte tekst (Ctrl+A, Ctrl+C op MijnKNLTB) → nepwoorden met posities per regel. */
  function wordsFromText(text) {
    // Bij kopiëren komen kolommen vaak op een eigen regel: losse scorecijfers,
    // "Open", speelduur of ratingverandering. Die horen visueel bij de regel
    // erboven (rechts ernaast) en worden daar weer aan vastgemaakt.
    const ATTACH = /^\s*(?:[+\-−–]?\s*0[,.]\d{4}|\d{1,2}\s*[uh]\s*\d{1,2}\s*m(?:in)?|\d{1,2}|open)\s*$/i;
    const lines = [];
    for (const raw of String(text || '').replace(/\r/g, '').split('\n')) {
      const line = raw.replace(/\t/g, '    ').replace(/\s+$/, '');
      if (!line.trim()) { lines.push(null); continue; }
      const prev = lines.length && lines[lines.length - 1];
      if (prev && ATTACH.test(line)) { lines[lines.length - 1] = prev + '      ' + line.trim(); continue; }
      lines.push(line);
    }
    const out = []; let y = 0;
    for (const line of lines) {
      if (line === null) { y += 14; continue; }
      const re = /\S+/g; let m;
      while ((m = re.exec(line))) out.push({ text: m[0], x0: m.index * 9, x1: (m.index + m[0].length) * 9, y0: y, y1: y + 16, conf: 90 });
      y += 22;
    }
    return out;
  }

  function recordsFromWords(words, ownName) {
    const parsed = P.parseWords(words, { ownName, passId: 'tekst', weight: 1 });
    return P.finalize(P.mergeCandidates(parsed.candidates, { tolerance: Math.max(40, parsed.hMed * 2.5) }));
  }

  function showImportPanel() {
    const btn = document.querySelector('[data-page=matches]');
    if (typeof window.showPage === 'function') window.showPage('matches', btn);
    const panel = $('knltbImportPanel'); if (panel && panel.scrollIntoView) panel.scrollIntoView({ block: 'start' });
  }

  function handleWords(words, meta) {
    const status = $('knltbStatus'), review = $('knltbReview'), ownEl = $('knltbOwnName');
    const ownName = (ownEl && ownEl.value.trim()) || P.DEFAULT_OWN_NAME;
    const records = recordsFromWords(words, ownName);
    window.TennisOSImport.lastText = { records, meta };
    showImportPanel();
    if (!records.length) {
      status.textContent = `Geen wedstrijden met "${ownName}" gevonden in ${meta.label}. Er is niets opgeslagen.`;
      review.innerHTML = '<p class="small">Open in MijnKNLTB de pagina met je wedstrijdresultaten, scroll tot alle wedstrijden zichtbaar zijn, en probeer het opnieuw. Controleer ook of je naam hierboven goed gespeld is.</p>';
      return records;
    }
    status.textContent = `${records.length} wedstrijd(en) gelezen uit ${meta.label}. Controleer de gegevens hieronder; er is nog niets opgeslagen.`;
    renderReview(review, records, { ownName, sourceLabel: meta.source, existingMatches: (getData() || {}).matches || [], onSave: saveRecords });
    return records;
  }

  function initBridge() {
    const link = $('knltbBookmarklet'), copyBtn = $('knltbCopyBookmarklet');
    const code = bookmarkletSource(appUrl());
    if (link) { link.href = code; link.addEventListener('click', e => { e.preventDefault(); alert('Sleep deze knop naar je bladwijzerbalk. Klik er daarna op terwijl je op je MijnKNLTB-resultatenpagina bent.'); }); }
    if (copyBtn) copyBtn.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(code); copyBtn.textContent = 'Gekopieerd ✓'; }
      catch (e) { const ta = $('knltbBookmarkletCode'); if (ta) { ta.hidden = false; ta.value = code; ta.select(); } copyBtn.textContent = 'Selecteer en kopieer de code hieronder'; }
    });
    window.addEventListener('message', e => {
      const d = e.data;
      if (!d || d.type !== 'tennisos-knltb-words') return;
      let host = '';
      try { host = new URL(e.origin).hostname; } catch (err) { return; }
      if (!KNOWN_SOURCE.test(host) && !confirm(`TennisOS heeft gegevens ontvangen van ${host}. Dit is geen KNLTB-site. Toch bekijken? (Er wordt niets opgeslagen zonder jouw controle.)`)) return;
      handleWords(wordsFromBridge(d.words), { label: `de pagina "${String(d.title || host).slice(0, 80)}"`, source: 'MijnKNLTB-pagina via TennisOS-knop', url: d.url });
      try { history.replaceState(null, '', location.pathname); } catch (err) { /* niet erg */ }
    });
    if (location.hash === '#knltb-bridge' && window.opener) {
      try { window.opener.postMessage({ type: 'tennisos-ready' }, '*'); } catch (err) { /* opener weg */ }
      const st = $('knltbStatus'); if (st) st.textContent = 'Gegevens van MijnKNLTB ontvangen…';
      showImportPanel();
    }
    const pasteBtn = $('knltbPasteBtn');
    if (pasteBtn) pasteBtn.addEventListener('click', () => {
      const text = ($('knltbPaste') || {}).value || '';
      if (!text.trim()) { $('knltbStatus').textContent = 'Plak eerst de tekst van je MijnKNLTB-pagina.'; return; }
      handleWords(wordsFromText(text), { label: 'de geplakte tekst', source: 'Geplakte MijnKNLTB-tekst' });
    });
  }

  // ───────────────────────── koppeling aan de pagina ─────────────────────────
  function init() {
    try { initBridge(); } catch (e) { console.error('TennisOS-knop', e); }
    const fileEl = $('knltbImage'), readBtn = $('knltbReadBtn'), status = $('knltbStatus'), review = $('knltbReview');
    if (!fileEl || !readBtn || !status || !review || !P) return;
    const ownEl = $('knltbOwnName');
    window.TennisOSImport.last = null;
    readBtn.addEventListener('click', async () => {
      const file = fileEl.files && fileEl.files[0];
      if (!file) { status.textContent = 'Kies eerst een screenshot.'; return; }
      if (file.type && !file.type.startsWith('image/')) { status.textContent = 'Kies een afbeeldingsbestand (PNG, JPG, WebP of HEIC-export).'; return; }
      readBtn.disabled = true; review.innerHTML = '';
      const ownName = (ownEl && ownEl.value.trim()) || P.DEFAULT_OWN_NAME;
      const started = Date.now();
      try {
        const res = await analyseFile(file, { ownName, onProgress: (t, f) => { status.textContent = `${t} ${Math.round((f || 0) * 100)}%`; } });
        window.TennisOSImport.last = res;
        const secs = Math.round((Date.now() - started) / 1000);
        if (!res.records.length) {
          status.textContent = `Geen wedstrijdkaarten met "${ownName}" gevonden (${secs} s). Er is niets opgeslagen.`;
          review.innerHTML = `<p class="small">Controleer of de screenshot je wedstrijdresultaten toont (niet alleen het profieloverzicht) en of je naam hierboven goed gespeld is.</p><details><summary>Bekijk wat OCR heeft gelezen</summary><pre class="kr-pre">${escHtml(res.debug.ocrText)}</pre></details>`;
          return;
        }
        status.textContent = `OCR klaar in ${secs} s: ${res.records.length} wedstrijdkaart(en) gevonden in ${res.debug.tileCount} deel/delen van de screenshot. Controleer de gegevens hieronder.`;
        renderReview(review, res.records, { ownName, existingMatches: (getData() || {}).matches || [], onSave: saveRecords });
        const dbg = document.createElement('details'); dbg.innerHTML = `<summary>Technische controle: alle OCR-tekst</summary><pre class="kr-pre">${escHtml(res.debug.ocrText)}</pre>`;
        review.appendChild(dbg);
      } catch (err) {
        status.textContent = 'Import mislukt: ' + (err && err.message ? err.message : String(err)) + ' Er is niets opgeslagen.';
      } finally { readBtn.disabled = false; }
    });
  }

  function saveRecords(records) {
    const d = getData();
    const existing = new Set(d.matches.map(existingKey));
    let added = 0, skipped = 0;
    for (const r of records) {
      const k = existingKey(r);
      if (existing.has(k)) { skipped++; continue; }
      d.matches.unshift(r); existing.add(k); added++;
    }
    if (added && typeof window.persist === 'function') window.persist();
    return { added, skipped };
  }

  window.TennisOSImport = { analyseFile, renderReview, saveRecords, bookmarkletSource, wordsFromText, wordsFromBridge, recordsFromWords, handleWords, last: null };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
