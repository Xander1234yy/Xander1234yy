/*
 * TennisOS v27 · extra's
 *  1. Opschonen: dubbele wedstrijden, labels als tegenstander, uitslag die niet
 *     bij de score past, oude imports. Niets wordt verwijderd zonder jouw keuze;
 *     vooraf wordt een herstelpunt bewaard.
 *  2. Wedstrijdvoorbereiding: alles wat je over een tegenstander hebt vastgelegd.
 *  3. Ratingschatting: wat een winst of verlies ongeveer met je rating doet,
 *     berekend uit je EIGEN eerdere wedstrijden (geen officiële KNLTB-formule).
 *  4. Enkel en dubbel apart in de statistieken.
 */
(function () {
  'use strict';
  const P = window.KNLTBParser;
  // eslint-disable-next-line no-undef
  const getData = () => (typeof data !== 'undefined' ? data : window.data);
  const $ = id => document.getElementById(id);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = v => { if (v === null || v === undefined || String(v).trim() === '') return null; const n = Number(String(v).replace(',', '.')); return Number.isFinite(n) ? n : null; };
  const norm = s => (P ? P.norm(s) : String(s || '').toLowerCase().trim());
  const fmtDate = d => { if (!d) return 'geen datum'; const x = new Date(String(d).slice(0, 10) + 'T12:00:00'); return Number.isNaN(x.getTime()) ? 'geen datum' : x.toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', year: 'numeric' }); };
  const fmtR = v => (v === null || v === undefined ? '—' : Number(v).toLocaleString('nl-NL', { minimumFractionDigits: 4, maximumFractionDigits: 4 }));
  const fmtSigned = v => (v > 0 ? '+' : v < 0 ? '−' : '') + fmtR(Math.abs(v));
  const typeOf = m => (String(m.type || 'Enkel') === 'Dubbel' ? 'Dubbel' : 'Enkel');
  const byDate = (a, b) => String(a.date || '').localeCompare(String(b.date || ''));

  // ───────────────────────── 1. opschonen ─────────────────────────
  function filled(m) { return ['date', 'opponent', 'score', 'myRating', 'opponentRating', 'ratingChange', 'tournament', 'title', 'good', 'improve'].filter(k => String(m[k] || '').trim()).length + (m.result === 'win' || m.result === 'loss' ? 1 : 0); }
  const isImport = m => /OCR|import|KNLTB/i.test(String(m.source || '')) || /^(OCR|Import)/.test(String(m.importStatus || ''));
  const isOldImport = m => isImport(m) && !/v27/.test(String(m.source || ''));
  function labelLike(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return false;
    const words = P ? P.NON_NAME_WORDS : new Set();
    return parts.some(p => words.has(p.toLowerCase().replace(/[.,:;]+$/, ''))) || /\d/.test(name);
  }

  /** Zoek problemen. Geeft [{index, kind, severity, text, action}] — severity 'fout' wordt standaard aangevinkt. */
  function findIssues(matches) {
    const issues = [];
    const groups = new Map();
    matches.forEach((m, i) => {
      if (!m || !m.date || !String(m.opponent || '').trim()) return;
      const k = `${m.date}|${norm(m.opponent)}|${typeOf(m)}`;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(i);
    });
    for (const idxs of groups.values()) {
      if (idxs.length < 2) continue;
      // Bewaar de meest volledige; handmatig ingevoerd gaat voor op import.
      const keep = idxs.slice().sort((a, b) => (isImport(matches[a]) - isImport(matches[b])) || filled(matches[b]) - filled(matches[a]) || a - b)[0];
      for (const i of idxs) if (i !== keep) issues.push({ index: i, kind: 'dubbel', severity: 'fout', action: 'verwijder', text: `Dubbele wedstrijd: dezelfde datum, tegenstander en type als een andere wedstrijd (die minder complete kopie wordt verwijderd, de meest volledige blijft staan).` });
    }
    matches.forEach((m, i) => {
      if (!m) return;
      const opp = String(m.opponent || '').trim();
      if (opp && labelLike(opp)) issues.push({ index: i, kind: 'label', severity: isImport(m) ? 'fout' : 'controle', action: 'verwijder', text: `Tegenstander "${opp}" lijkt een club-, toernooi- of categorienaam, geen speler.` });
      const derived = P ? P.resultFromScore(m.score) : 'unknown';
      if (derived !== 'unknown' && (m.result === 'win' || m.result === 'loss') && derived !== m.result) issues.push({ index: i, kind: 'uitslag', severity: 'fout', action: 'herstel-uitslag', fix: { result: derived }, text: `Uitslag "${m.result === 'win' ? 'gewonnen' : 'verloren'}" past niet bij score ${m.score} (die geeft ${derived === 'win' ? 'gewonnen' : 'verloren'}).` });
      if (derived !== 'unknown' && m.result !== derived && !(m.result === 'win' || m.result === 'loss')) issues.push({ index: i, kind: 'uitslag-leeg', severity: 'controle', action: 'herstel-uitslag', fix: { result: derived }, text: `Uitslag staat op onbekend, maar score ${m.score} is een volledige stand (${derived === 'win' ? 'gewonnen' : 'verloren'}).` });
      const my = num(m.myRating), ch = num(m.ratingChange), post = num(m.postRating);
      if (my !== null && ch !== null && post !== null && Math.abs(my + ch - post) > 0.00015) issues.push({ index: i, kind: 'rating', severity: 'controle', action: 'herstel-rating', fix: { postRating: (my + ch).toFixed(4) }, text: `Rating erna (${fmtR(post)}) is niet gelijk aan rating vooraf + verandering (${fmtR(my + ch)}).` });
      if (isOldImport(m) && Array.isArray(m.importMissingFields) && m.importMissingFields.length) issues.push({ index: i, kind: 'oud', severity: 'controle', action: 'geen', text: `Oude import (v26 of eerder) met ontbrekende gegevens: ${m.importMissingFields.join(', ')}. Controleer of importeer opnieuw met de knop "Naar TennisOS".` });
    });
    const order = { fout: 0, controle: 1 };
    return issues.sort((a, b) => order[a.severity] - order[b.severity] || a.index - b.index);
  }

  function applyCleanup(matches, chosen) {
    const del = new Set(chosen.filter(c => c.action === 'verwijder').map(c => c.index));
    for (const c of chosen) if (c.fix && !del.has(c.index)) Object.assign(matches[c.index], c.fix);
    return matches.filter((_, i) => !del.has(i));
  }

  function renderCleanup() {
    const box = $('toCleanup'); if (!box) return;
    const d = getData(); if (!d) return;
    const issues = findIssues(d.matches);
    let undo = null; try { undo = JSON.parse(localStorage.getItem('tennisos_precleanup_backup') || 'null'); } catch (e) { undo = null; }
    const undoBtn = undo ? `<button type="button" class="secondary" id="toUndo">Opschonen ongedaan maken (${esc(new Date(undo.savedAt).toLocaleString('nl-NL'))})</button>` : '';
    if (!issues.length) { box.innerHTML = `<p class="small">Geen problemen gevonden in ${d.matches.length} wedstrijd(en).</p>${undoBtn}`; bindUndo(); return; }
    const label = { verwijder: 'verwijderen', 'herstel-uitslag': 'uitslag herstellen', 'herstel-rating': 'rating erna herstellen', geen: 'alleen melding' };
    box.innerHTML = `<p class="small">${issues.length} punt(en) gevonden. Rood = waarschijnlijk fout (standaard aangevinkt), geel = controleren. Er gebeurt niets tot je op de knop klikt; vooraf wordt een herstelpunt bewaard.</p>
      <div class="to-list">${issues.map((x, k) => { const m = d.matches[x.index]; return `<label class="to-issue to-${x.severity}"><input type="checkbox" data-issue="${k}" ${x.severity === 'fout' && x.action !== 'geen' ? 'checked' : ''} ${x.action === 'geen' ? 'disabled' : ''}><span><b>${esc(fmtDate(m.date))} · ${esc(m.opponent || 'geen tegenstander')}</b>${m.score ? ' · ' + esc(m.score) : ''} <small>${esc(m.source || 'handmatig')}</small><br>${esc(x.text)} <i>→ ${esc(label[x.action])}</i></span></label>`; }).join('')}</div>
      <div class="form-actions" style="justify-content:flex-start;flex-wrap:wrap"><button type="button" class="green" id="toApply">Voer aangevinkte acties uit</button>${undoBtn}</div>`;
    $('toApply').onclick = () => {
      const chosen = [...box.querySelectorAll('[data-issue]:checked')].map(cb => issues[+cb.dataset.issue]);
      if (!chosen.length) { alert('Er is niets aangevinkt.'); return; }
      const nDel = new Set(chosen.filter(c => c.action === 'verwijder').map(c => c.index)).size, nFix = chosen.filter(c => c.fix).length;
      if (!confirm(`${nDel} wedstrijd(en) verwijderen en ${nFix} correctie(s) uitvoeren? Je kunt dit daarna ongedaan maken.`)) return;
      localStorage.setItem('tennisos_precleanup_backup', JSON.stringify({ savedAt: new Date().toISOString(), matches: JSON.parse(JSON.stringify(d.matches)) }));
      d.matches = applyCleanup(d.matches, chosen);
      if (typeof window.persist === 'function') window.persist();
      renderCleanup();
    };
    bindUndo();
  }
  function bindUndo() {
    const b = $('toUndo'); if (!b) return;
    b.onclick = () => {
      let undo = null; try { undo = JSON.parse(localStorage.getItem('tennisos_precleanup_backup') || 'null'); } catch (e) { undo = null; }
      if (!undo || !confirm('Alle wedstrijden terugzetten naar de toestand van vóór het opschonen? Wijzigingen sindsdien gaan verloren.')) return;
      getData().matches = undo.matches; localStorage.removeItem('tennisos_precleanup_backup');
      if (typeof window.persist === 'function') window.persist();
      renderCleanup();
    };
  }

  // ───────────────────────── 2+3. voorbereiding en ratingschatting ─────────────────────────
  function currentRating(matches, type) {
    const rated = matches.filter(m => typeOf(m) === type && (num(m.postRating) || num(m.myRating)));
    if (!rated.length) return null;
    const lastDate = rated.map(m => String(m.date || '')).sort().pop();
    const sameDay = rated.filter(m => String(m.date || '') === lastDate);
    // Meerdere wedstrijden op dezelfde dag: de laatste is die waarvan de rating
    // erna niet de rating vooraf van een andere wedstrijd die dag is (ratingketen).
    const pre = new Set(sameDay.map(m => num(m.myRating)).filter(Boolean).map(v => v.toFixed(4)));
    const ends = sameDay.filter(m => num(m.postRating) === null || !pre.has(num(m.postRating).toFixed(4)));
    const last = { m: (ends.length === 1 ? ends[0] : sameDay[0]) };
    const v = num(last.m.postRating) ?? num(last.m.myRating);
    return { value: v, date: last.m.date, after: num(last.m.postRating) !== null };
  }

  function opponentProfile(matches, query) {
    const q = norm(query);
    if (!q) return null;
    const as = { opponent: [], partner: [] };
    for (const m of matches) {
      if (norm(m.opponent) === q || norm(m.opponent2) === q) as.opponent.push(m);
      else if (norm(m.partnerName) === q) as.partner.push(m);
    }
    const ratings = [];
    for (const m of as.opponent.concat(as.partner)) {
      const r = norm(m.opponent) === q ? num(m.opponentRating) : norm(m.opponent2) === q ? num(m.opponent2Rating) : num(m.partnerRating);
      if (r) ratings.push({ value: r, date: m.date, type: typeOf(m) });
    }
    ratings.sort(byDate);
    const decided = as.opponent.filter(m => m.result === 'win' || m.result === 'loss');
    return { opponent: as.opponent.sort(byDate).reverse(), partner: as.partner.sort(byDate).reverse(), wins: decided.filter(m => m.result === 'win').length, losses: decided.filter(m => m.result === 'loss').length, lastRating: ratings[ratings.length - 1] || null };
  }

  /** Lineaire regressie y = a + b·x met spreiding; null bij te weinig punten. */
  function fit(points) {
    const n = points.length;
    if (n < 2) return null;
    const mx = points.reduce((s, p) => s + p.x, 0) / n, my = points.reduce((s, p) => s + p.y, 0) / n;
    const sxx = points.reduce((s, p) => s + (p.x - mx) ** 2, 0);
    let a = my, b = 0;
    if (n >= 4 && sxx > 0.05) { b = points.reduce((s, p) => s + (p.x - mx) * (p.y - my), 0) / sxx; a = my - b * mx; }
    const resid = points.map(p => p.y - (a + b * p.x));
    const sd = Math.sqrt(resid.reduce((s, r) => s + r * r, 0) / Math.max(1, n - (b ? 2 : 1)));
    return { a, b, sd, n, linear: !!b, xmin: Math.min(...points.map(p => p.x)), xmax: Math.max(...points.map(p => p.x)) };
  }

  /**
   * Schat de ratingverandering bij winst en verlies tegen een tegenstander met
   * rating oppRating, op basis van je eigen eerdere wedstrijden van hetzelfde
   * type (verschil = rating tegenstander − jouw rating vooraf).
   */
  function forecast(matches, type, myRating, oppRating) {
    const hist = matches.filter(m => typeOf(m) === type && num(m.myRating) && num(m.opponentRating) && num(m.ratingChange) !== null && (m.result === 'win' || m.result === 'loss'));
    const diff = oppRating - myRating;
    const out = { diff, type, n: hist.length };
    for (const res of ['win', 'loss']) {
      const pts = hist.filter(m => m.result === res).map(m => ({ x: num(m.opponentRating) - num(m.myRating), y: num(m.ratingChange) }));
      const f = fit(pts);
      if (!f) { out[res] = { n: pts.length }; continue; }
      const est = f.a + f.b * diff;
      out[res] = { n: f.n, estimate: est, low: est - f.sd, high: est + f.sd, linear: f.linear, extrapolated: f.linear && (diff < f.xmin - 0.3 || diff > f.xmax + 0.3) };
    }
    return out;
  }

  function renderPrep() {
    const box = $('prepResult'); if (!box) return;
    const d = getData(); if (!d) return;
    const name = $('prepName').value.trim();
    const type = $('prepType').value;
    const cur = currentRating(d.matches, type);
    const prof = name ? opponentProfile(d.matches, name) : null;
    const oppInput = $('prepOppRating');
    if (prof && prof.lastRating && !oppInput.dataset.touched) oppInput.value = prof.lastRating.value.toFixed(4).replace('.', ',');
    const myInput = $('prepMyRating');
    if (cur && !myInput.dataset.touched) myInput.value = cur.value.toFixed(4).replace('.', ',');
    const my = num(myInput.value), opp = num(oppInput.value);
    const html = [];
    if (name && prof) {
      const matchRow = m => `<div class="rc-row"><div><strong>${esc(fmtDate(m.date))} · ${esc(typeOf(m))}${m.tournament ? ' · ' + esc(m.tournament) : ''}</strong><small>${m.score ? 'Score ' + esc(m.score) + ' · ' : ''}${m.title ? esc(m.title) : ''}${m.good ? '<br>Ging goed: ' + esc(m.good) : ''}${m.improve ? '<br>Verbeteren: ' + esc(m.improve) : ''}</small></div><span class="result ${m.result === 'win' ? 'win' : m.result === 'loss' ? 'loss' : ''}">${m.result === 'win' ? 'Winst' : m.result === 'loss' ? 'Verlies' : 'Open'}</span></div>`;
      html.push(`<div class="prep-head"><div><span class="small">Tegen ${esc(name)}</span><b>${prof.wins}W – ${prof.losses}V</b><span class="small">${prof.opponent.length} ontmoeting(en)${prof.partner.length ? ` · ${prof.partner.length}× je dubbelpartner` : ''}</span></div>${prof.lastRating ? `<div><span class="small">Laatst bekende rating</span><b>${fmtR(prof.lastRating.value)}</b><span class="small">${esc(fmtDate(prof.lastRating.date))} (${esc(prof.lastRating.type)})</span></div>` : '<div><span class="small">Rating</span><b>onbekend</b></div>'}${cur && prof.lastRating ? `<div><span class="small">Verschil met jou</span><b>${fmtSigned(prof.lastRating.value - cur.value)}</b><span class="small">${prof.lastRating.value > cur.value ? 'jij bent volgens rating sterker' : prof.lastRating.value < cur.value ? 'tegenstander is volgens rating sterker' : 'gelijk'} (lager = sterker)</span></div>` : ''}</div>`);
      if (prof.opponent.length) html.push(`<h4>Eerdere wedstrijden</h4><div class="rc-list">${prof.opponent.map(matchRow).join('')}</div>`);
      if (prof.partner.length) html.push(`<h4>Samen gespeeld (dubbel)</h4><div class="rc-list">${prof.partner.map(matchRow).join('')}</div>`);
      if (!prof.opponent.length && !prof.partner.length) html.push('<p class="small">Je hebt nog geen wedstrijden tegen of met deze speler opgeslagen.</p>');
    }
    if (my && opp) {
      const f = forecast(d.matches, type, my, opp);
      const line = (res, label) => { const r = f[res]; if (!r || r.estimate === undefined) return `<div class="prep-fc"><span>${label}</span><b>te weinig gegevens</b><small>${r ? r.n : 0} eerdere ${label.toLowerCase()} met ratings; minstens 2 nodig.</small></div>`; return `<div class="prep-fc ${res}"><span>${label}</span><b>${fmtSigned(r.estimate)}</b><small>≈ ${fmtR(my + r.estimate)} daarna · bandbreedte ${fmtSigned(r.low)} tot ${fmtSigned(r.high)} · uit ${r.n} eigen ${res === 'win' ? 'winstpartijen' : 'verliespartijen'}${r.linear ? '' : ' (gemiddelde)'}${r.extrapolated ? ' · let op: ratingverschil buiten je eerdere wedstrijden' : ''}</small></div>`; };
      html.push(`<h4>Ratingschatting (${esc(type.toLowerCase())})</h4><div class="prep-fcs">${line('win', 'Bij winst')}${line('loss', 'Bij verlies')}</div><p class="small">Een schatting op basis van je eigen eerdere wedstrijden met hetzelfde ratingverschil (tegenstander ${fmtSigned(opp - my)} t.o.v. jou). Geen officiële KNLTB-berekening: de echte formule is niet openbaar en de uitkomst kan afwijken. Lager is sterker, dus een negatieve verandering is goed.</p>`);
    } else if (!name) html.push('<p class="small">Typ de naam van je volgende tegenstander. Je ziet dan je eerdere resultaten, zijn of haar laatst bekende rating en een ratingschatting.</p>');
    else html.push('<p class="small">Vul je eigen rating en die van de tegenstander in voor een ratingschatting.</p>');
    box.innerHTML = html.join('');
  }

  function knownPlayers(matches) {
    const set = new Map();
    for (const m of matches) for (const k of ['opponent', 'opponent2', 'partnerName']) { const n = String(m[k] || '').trim(); if (n && !set.has(norm(n))) set.set(norm(n), n); }
    return [...set.values()].sort((a, b) => a.localeCompare(b, 'nl'));
  }

  // ───────────────────────── 4. enkel en dubbel ─────────────────────────
  function typeStats(matches) {
    const out = {};
    for (const type of ['Enkel', 'Dubbel']) {
      const ms = matches.filter(m => typeOf(m) === type);
      const decided = ms.filter(m => m.result === 'win' || m.result === 'loss');
      const wins = decided.filter(m => m.result === 'win').length;
      const oppR = ms.map(m => num(m.opponentRating)).filter(Boolean);
      const changes = ms.filter(m => num(m.ratingChange) !== null).sort(byDate);
      const last10 = changes.slice(-10).reduce((s, m) => s + num(m.ratingChange), 0);
      const sets = ms.map(m => (P ? P.parseScoreText(m.score) : null)).filter(Boolean);
      const tiebreaks = sets.filter(p => p.length === 3);
      const tbWins = tiebreaks.filter(p => p[2][0] > p[2][1]).length;
      out[type] = { matches: ms.length, decided: decided.length, wins, losses: decided.length - wins, winPct: decided.length ? Math.round(wins / decided.length * 100) : null, rating: currentRating(matches, type), avgOpp: oppR.length ? oppR.reduce((a, b) => a + b, 0) / oppR.length : null, last10: changes.length ? last10 : null, last10n: Math.min(10, changes.length), deciders: tiebreaks.length, deciderWins: tbWins };
    }
    return out;
  }

  function renderTypeStats() {
    const box = $('typeStats'); if (!box) return;
    const d = getData(); if (!d) return;
    const s = typeStats(d.matches);
    const col = (type, x) => `<div class="ts-col"><h4>${type}</h4>${x.matches ? `
      <div class="ts-row"><span>Wedstrijden</span><b>${x.matches}</b></div>
      <div class="ts-row"><span>Winst / verlies</span><b>${x.wins} – ${x.losses}</b></div>
      <div class="ts-row"><span>Winstpercentage</span><b>${x.winPct === null ? '—' : x.winPct + '%'}</b></div>
      <div class="ts-row"><span>Huidige rating</span><b>${x.rating ? fmtR(x.rating.value) : '—'}</b></div>
      <div class="ts-row"><span>Gem. rating tegenstander</span><b>${x.avgOpp ? fmtR(x.avgOpp) : '—'}</b></div>
      <div class="ts-row"><span>Ratingverandering laatste ${x.last10n}</span><b>${x.last10 === null ? '—' : fmtSigned(x.last10)}</b></div>
      <div class="ts-row"><span>Beslissende 3e set / tiebreak</span><b>${x.deciders ? `${x.deciderWins} van ${x.deciders} gewonnen` : '—'}</b></div>` : '<p class="small">Nog geen wedstrijden.</p>'}</div>`;
    box.innerHTML = `<div class="ts-grid">${col('Enkel', s.Enkel)}${col('Dubbel', s.Dubbel)}</div><p class="small">Lagere rating = sterker; een negatieve ratingverandering is dus vooruitgang. Alleen wedstrijden met ingevulde gegevens tellen mee.</p>`;
  }

  // ───────────────────────── pagina's toevoegen ─────────────────────────
  function init() {
    const css = document.createElement('style');
    css.textContent = `
      .to-list{display:grid;gap:8px;margin:10px 0}.to-issue{display:flex;gap:10px;align-items:flex-start;border:1px solid var(--line);border-left-width:4px;border-radius:12px;padding:10px 12px;font-size:13px;line-height:1.45;background:#fff}
      .to-issue.to-fout{border-left-color:#c0392b}.to-issue.to-controle{border-left-color:#e3b341}.to-issue small{color:var(--muted)}.to-issue i{color:#176744;font-style:normal;font-weight:650}
      .prep-head{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:12px 0}.prep-head>div{background:#f4f8f5;border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:3px}.prep-head b{font-size:22px;letter-spacing:-.5px}
      #prep h4,#typeStats h4{margin:16px 0 8px;font-size:15px}
      #prep .rc-list{display:grid;gap:0}#prep .rc-row{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:11px 0;border-bottom:1px solid var(--line)}#prep .rc-row:last-child{border-bottom:0}#prep .rc-row strong{display:block;font-size:13px;line-height:1.4}#prep .rc-row small{display:block;color:var(--muted);font-size:12px;line-height:1.45;margin-top:4px}#prep .rc-row .result{flex:0 0 auto}
      .prep-fcs{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px}.prep-fc{border:1px solid var(--line);border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:4px}.prep-fc b{font-size:24px}.prep-fc.win b{color:#08613e}.prep-fc.loss b{color:#a9382d}.prep-fc small{color:var(--muted);line-height:1.45}
      .ts-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.ts-col h4{margin-top:0}.ts-row{display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px solid var(--line);font-size:13px}.ts-row:last-child{border-bottom:0}
      @media(max-width:520px){.ts-grid{grid-template-columns:1fr}}`;
    document.head.appendChild(css);

    // Opschonen onder de wedstrijdlijst
    const importPanel = $('knltbImportPanel');
    if (importPanel && !$('toCleanupPanel')) {
      const p = document.createElement('div');
      p.className = 'panel'; p.id = 'toCleanupPanel'; p.style.marginTop = '16px';
      p.innerHTML = '<h3>Wedstrijden opschonen</h3><p class="small">Zoekt naar dubbele wedstrijden, club- of toernooinamen die als tegenstander zijn opgeslagen, uitslagen die niet bij de score passen en oude imports met ontbrekende gegevens.</p><div class="form-actions" style="justify-content:flex-start"><button type="button" class="secondary" id="toScan">Zoek problemen</button></div><div id="toCleanup"></div>';
      importPanel.after(p);
      $('toScan').addEventListener('click', renderCleanup);
    }

    // Enkel/dubbel op de statistiekenpagina
    const stats = $('stats');
    if (stats && !$('typeStats')) {
      const p = document.createElement('div');
      p.className = 'panel'; p.style.marginTop = '16px';
      p.innerHTML = '<h3>Enkel en dubbel apart</h3><div id="typeStats"></div>';
      const notice = stats.querySelector('.notice');
      if (notice) stats.insertBefore(p, notice); else stats.appendChild(p);
    }

    // Wedstrijdvoorbereiding als eigen pagina
    const nav = document.querySelector('.nav'), main = document.querySelector('main');
    if (nav && main && !$('prep')) {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.dataset.page = 'prep'; btn.innerHTML = '⚑ <span>Voorbereiding</span>';
      const foot = nav.querySelector('.navfoot'); if (foot) nav.insertBefore(btn, foot); else nav.appendChild(btn);
      btn.addEventListener('click', () => { if (typeof window.showPage === 'function') window.showPage('prep', btn); renderPrep(); });
      const page = document.createElement('section');
      page.className = 'page'; page.id = 'prep';
      page.innerHTML = `<div class="page-intro"><span class="page-kicker">VOLGENDE WEDSTRIJD</span><h2>Voorbereiding.</h2><p class="subtitle">Alles wat je over je tegenstander hebt vastgelegd, plus wat de wedstrijd ongeveer met je rating doet.</p></div>
        <div class="panel"><div class="formgrid"><div class="field full"><label for="prepName">Tegenstander</label><input id="prepName" list="prepNames" placeholder="Typ een naam…" autocomplete="off"><datalist id="prepNames"></datalist></div>
        <div class="field"><label for="prepType">Type</label><select id="prepType"><option>Enkel</option><option>Dubbel</option></select></div>
        <div class="field"><label for="prepMyRating">Jouw rating nu</label><input id="prepMyRating" inputmode="decimal" placeholder="bijv. 6,8862"></div>
        <div class="field"><label for="prepOppRating">Rating tegenstander</label><input id="prepOppRating" inputmode="decimal" placeholder="bijv. 7,4126"></div></div>
        <div id="prepResult" style="margin-top:8px"></div></div>`;
      main.appendChild(page);
      for (const id of ['prepName', 'prepType', 'prepMyRating', 'prepOppRating']) $(id).addEventListener('input', e => { if (id === 'prepMyRating' || id === 'prepOppRating') e.target.dataset.touched = '1'; if (id === 'prepName') delete $('prepOppRating').dataset.touched; if (id === 'prepType') delete $('prepMyRating').dataset.touched; renderPrep(); });
    }
    refresh();
    window.addEventListener('tennisos:data-updated', refresh);
  }
  function refresh() {
    const d = getData(); if (!d) return;
    const dl = $('prepNames'); if (dl) dl.innerHTML = knownPlayers(d.matches).map(n => `<option value="${esc(n)}">`).join('');
    renderTypeStats();
    if ($('prep') && $('prep').classList.contains('active')) renderPrep();
    if ($('toCleanup') && $('toCleanup').innerHTML) renderCleanup();
  }

  window.TennisOSExtra = { findIssues, applyCleanup, opponentProfile, forecast, typeStats, currentRating, knownPlayers, fit };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
