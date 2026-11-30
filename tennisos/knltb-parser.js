/*
 * TennisOS · KNLTB-screenshotparser (v27)
 *
 * Pure functies zonder DOM: zet Tesseract-woorden (tekst + bbox + confidence)
 * om in wedstrijdkandidaten. Werkt in de browser (window.KNLTBParser) en in
 * Node (module.exports) zodat dezelfde code getest wordt die de app gebruikt.
 *
 * Uitgangspunten:
 *  - Niets gokken. Een veld is óf zeker (value), óf een voorstel met reden
 *    (uncertain[field] = {suggestion, reason}), óf leeg.
 *  - Een tegenstander is alleen een tegenstander als er een naam + rating in
 *    een spelersrij staat. Club-, toernooi-, categorie- en rondeteksten
 *    worden nooit als speler gebruikt.
 *  - Een score wordt alleen gekoppeld als de scorecijfers op de spelersrij
 *    (of direct ernaast) staan en samen een geldige tennisstand vormen.
 *  - Elke wedstrijdkaart is één kandidaat; kaarten worden op positie
 *    samengevoegd, niet op (OCR-gevoelige) naam.
 */
(function (root) {
  'use strict';

  const DEFAULT_OWN_NAME = 'Xander Lacroix';

  const MONTHS = { jan: 1, januari: 1, january: 1, feb: 2, februari: 2, february: 2, mrt: 3, maart: 3, mar: 3, march: 3, apr: 4, april: 4, mei: 5, may: 5, jun: 6, juni: 6, june: 6, jul: 7, juli: 7, july: 7, aug: 8, augustus: 8, august: 8, sep: 9, sept: 9, september: 9, okt: 10, oct: 10, oktober: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12 };

  const PARTICLES = new Set(["'t", 'van', 'de', 'den', 'der', 'ten', 'ter', 'te', 'het', 'la', 'le', 'du', 'des', 'von', 'zu', 'da', 'di', 'dos', 'del', 'vd', 'v.d.', 'v/d', "van't", "'t", 'in', 'op', 'el', 'al', 'bin']);

  // Woorden die nooit in een spelersnaam voorkomen: labels, rondes,
  // categorieën, competities en clubnamen die in het project zijn gezien.
  const NON_NAME_WORDS = new Set(['tennis', 'padel', 'toernooi', 'toernooien', 'club', 'tc', 'ltc', 'tv', 'tvc', 'ltv', 'tennisclub', 'tennisvereniging', 'tennispark', 'vereniging', 'finale', 'halve', 'kwart', 'kwartfinale', 'achtste', 'achtstefinale', 'ronde', 'round', 'groep', 'poule', 'jongens', 'meisjes', 'heren', 'dames', 'gemengd', 'mix', 'enkel', 'enkelspel', 'dubbel', 'dubbelspel', 'klasse', 'afdeling', 'competitie', 'competities', 'voorjaar', 'najaar', 'voorjaarscompetitie', 'najaarscompetitie', 'zomeravondcompetitie', 'wintercompetitie', 'knltb', 'junioren', 'senioren', 'jeugd', 'open', 'kampioenschap', 'kampioenschappen', 'clubkampioenschappen', 'baan', 'je', 'jd', 'he', 'hd', 'dd', 'gd', 'md', 'me', 'team', 'zondag', 'zaterdag', 'vrijdag', 'donderdag', 'woensdag', 'dinsdag', 'maandag', 'overzicht', 'startrating', 'rating', 'ratings', 'huidige', 'wedstrijd', 'wedstrijden', 'profiel', 'mijn', 'gtr', 'brz', 'fresher', 'aope', 'tappes', 'gelaenbaek', 'rapid', 'margraten', 'kerkrade', 'sittard', 'sittardse', 'burght', 'ativu', 't/m', 'tm', 'jaar', 'winnaar', 'verliezer', 'uitslag', 'uitslagen', 'score', 'sets', 'games', 'opgave', 'walkover', 'seizoen', 'dss', 'categorie', 'speler', 'spelers', 'partner', 'tegenstander', 'bekijk', 'details', 'gespeeld', 'gepland', 'niet', 'tijd', 'datum', 'locatie', 'gewonnen', 'verloren', 'winst', 'verlies', 'won', 'lost', 'vs', 'tegen', 'bracket', 'schema', 'hoofdschema', 'troostronde', 'sportpark']);

  // Rondes / titels die in de metadata van een kaart staan.
  const ROUND_RE = /(halve\s*finale|kwart\s*finale|achtste\s*finale|\bfinale\b|\bfinal\b|ronde\s*\d+|round\s*\d+|groep\s*[a-z]\b|poule\s*[a-z0-9]+|troostronde|plaats\s*\d+\s*[\/-]\s*\d+|\b[hdgjm][ed]\s?[1-9]\b|\be[1-9]\b)/ig;
  const DOUBLES_CUE_RE = /\b(dubbel|dubbelspel|doubles|[hdgjm]d\s?[1-9]?|gemengd\s*dubbel)\b/i;
  const TEAM_COMP_RE = /(voorjaar|najaar|afdeling\s*\d+|\d+e\s*klasse|teamcompetitie|zomeravond)/i;
  // Let op: 'wo' zonder punt is ook woensdag; alleen W.O. met punt of hoofdletters zonder datum erachter.
  const SPECIAL_RESULT_RE = /(\bw\.\s?o\.?|\bwalk[-\s]?over\b|\bopgave\b|\bopgegeven\b|\bretired\b|\bniet\s+gespeeld\b|\bafgelast\b|\bgeannuleerd\b|\bWO\b(?!\s*\d))/i;
  const OPEN_RE = /^(open|gepland|nog\s+te\s+spelen)$/i;
  const NAV_ROW_RE = /^(toernooien|competities|overzicht|meer|knltb\s*dss|enkel|dubbel|wedstrijden|mijn\s*profiel|profiel|ratings?|resultaten|statistieken)$/i;

  // ───────────────────────── basis-hulpmiddelen ─────────────────────────
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const median = arr => { const a = arr.filter(Number.isFinite).slice().sort((x, y) => x - y); if (!a.length) return 0; const m = Math.floor(a.length / 2); return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
  const pad2 = n => String(n).padStart(2, '0');
  const fixDigitChars = s => String(s).replace(/[oOQD]/g, '0').replace(/[Il|!iL\]\[]/g, '1');

  function levenshtein(a, b) {
    a = String(a); b = String(b);
    const dp = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      let prev = dp[0]; dp[0] = i;
      for (let j = 1; j <= b.length; j++) {
        const tmp = dp[j];
        dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
        prev = tmp;
      }
    }
    return dp[b.length];
  }

  function isOwnName(name, ownName) {
    const a = norm(name).replace(/\s+/g, ''), b = norm(ownName).replace(/\s+/g, '');
    if (!a || !b) return false;
    if (a === b) return true;
    const tolerance = Math.max(1, Math.floor(b.length * 0.15));
    return Math.abs(a.length - b.length) <= tolerance && levenshtein(a, b) <= tolerance;
  }

  function validDate(d, m, y) {
    if (!(y >= 2000 && y <= 2099 && m >= 1 && m <= 12 && d >= 1)) return false;
    const dim = new Date(Date.UTC(y, m, 0)).getUTCDate();
    return d <= dim;
  }

  // ───────────────────────── OCR-invoer normaliseren ─────────────────────────
  /**
   * Zet een Tesseract-resultaat om naar woorden in coördinaten van de
   * oorspronkelijke afbeelding. region = {x, y, scale}: het OCR-canvas toont
   * het gebied vanaf (x, y) in de originele afbeelding, vergroot met scale.
   */
  function wordsFromTesseract(result, region) {
    const r = Object.assign({ x: 0, y: 0, scale: 1 }, region || {});
    const src = (result && result.data && result.data.words) || (result && result.words) || [];
    return src.map(w => {
      const b = w.bbox || {};
      const text = String(w.text || '').trim();
      return {
        text,
        x0: r.x + (Number(b.x0) || 0) / r.scale,
        x1: r.x + (Number(b.x1) || 0) / r.scale,
        y0: r.y + (Number(b.y0) || 0) / r.scale,
        y1: r.y + (Number(b.y1) || 0) / r.scale,
        conf: Number(w.confidence) || 0
      };
    }).filter(w => w.text && w.x1 > w.x0 && w.y1 > w.y0);
  }

  /** Groepeer woorden tot horizontale rijen (op verticale overlap). */
  function buildRows(words) {
    const ws = words.slice().sort((a, b) => ((a.y0 + a.y1) / 2) - ((b.y0 + b.y1) / 2) || a.x0 - b.x0);
    const hMed = median(ws.map(w => w.y1 - w.y0)) || 12;
    const rows = [];
    for (const w of ws) {
      const yc = (w.y0 + w.y1) / 2;
      let best = null, bestScore = 0;
      for (const row of rows.slice(-4)) {
        const overlap = Math.min(row.y1, w.y1) - Math.max(row.y0, w.y0);
        const minH = Math.min(row.y1 - row.y0, w.y1 - w.y0) || 1;
        const centerClose = Math.abs(row.yc - yc) <= hMed * 0.45;
        const s = overlap / minH;
        if ((s >= 0.5 || centerClose) && s >= bestScore) { best = row; bestScore = s; }
      }
      if (!best) { best = { words: [], y0: w.y0, y1: w.y1, yc }; rows.push(best); }
      best.words.push(w);
      best.y0 = Math.min(best.y0, w.y0); best.y1 = Math.max(best.y1, w.y1);
      best.yc = best.words.reduce((s, x) => s + (x.y0 + x.y1) / 2, 0) / best.words.length;
    }
    rows.sort((a, b) => a.yc - b.yc);
    rows.forEach((row, i) => {
      row.index = i;
      row.words.sort((a, b) => a.x0 - b.x0);
      // Rijtekst met een tekenpositie → woord-index, voor regex-hits op positie.
      let text = '', map = [];
      row.words.forEach((w, wi) => { if (text) { text += ' '; map.push(-1); } for (const ch of w.text) { text += ch; map.push(wi); } });
      row.text = text; row.charMap = map;
      row.h = median(row.words.map(w => w.y1 - w.y0)) || hMed;
    });
    return { rows, hMed };
  }

  function wordsInSpan(row, start, end) {
    const set = new Set();
    for (let i = start; i < end && i < row.charMap.length; i++) if (row.charMap[i] >= 0) set.add(row.charMap[i]);
    return [...set].sort((a, b) => a - b);
  }

  // ───────────────────────── rij-analyse ─────────────────────────
  const RATING_RE = /(\()?\s*([1-9])\s*([,.]?)\s*([0-9OoIl|]{4})(?![0-9])\s*(\))?/g;
  const CHANGE_RE = /(^|[^0-9(,.])([+\-−–—]?)\s*[0Oo]\s*[,.]\s*([0-9OoIl|]{4})(?![0-9])/g;
  const DATE_NUM_RE = /(^|[^0-9])([0-3]?[0-9OoIl|])\s*[-./]\s*([01]?[0-9OoIl|])\s*[-./]\s*((?:2|Z)[0O][0-9OoIl|]{2})(?![0-9])/g;
  const DATE_WORD_RE = /(^|[^0-9])([0-3]?[0-9])[\s\/.\-]*([A-Za-z]{3,10})\.?[\s,]*(20\d{2})(?![0-9])/g;
  const DURATION_RE = /\b\d{1,2}\s*[uh]\s*\d{1,2}\s*m(in)?\b|\b\d{1,2}[:.]\d{2}\b|\b\d{1,3}\s*min\b/gi;
  const PAIR_RE = /(?:^|[^0-9])(\d{1,2})\s*[-–—:]\s*(\d{1,2})(?![0-9])/g;

  function analyseRow(row) {
    const used = new Set();
    const info = { ratings: [], changes: [], dates: [], scoreTokens: [], pairs: [], specials: [], open: false };
    let m;
    RATING_RE.lastIndex = 0;
    while ((m = RATING_RE.exec(row.text))) {
      const hasParen = !!(m[1] || m[5]);
      const decimals = fixDigitChars(m[4]);
      if (!/^\d{4}$/.test(decimals)) continue;
      // Zonder haakjes accepteren we alleen het exacte KNLTB-formaat d,dddd.
      if (!hasParen && m[3] !== ',') continue;
      // Ontbrekende komma ("(71322)") alleen herstellen als beide haakjes er staan:
      // een KNLTB-rating is altijd één cijfer, komma, vier decimalen.
      if (!m[3] && !(m[1] && m[5])) continue;
      const start = m.index + m[0].indexOf(m[2]);
      const idx = wordsInSpan(row, m.index, m.index + m[0].length);
      idx.forEach(i => used.add(i));
      const ws = idx.map(i => row.words[i]);
      info.ratings.push({ value: `${m[2]}.${decimals}`, start, end: m.index + m[0].length, wordIdx: idx, x0: Math.min(...ws.map(w => w.x0)), x1: Math.max(...ws.map(w => w.x1)), conf: Math.min(...ws.map(w => w.conf)) - (m[3] ? 0 : 10), hasParen });
    }
    CHANGE_RE.lastIndex = 0;
    while ((m = CHANGE_RE.exec(row.text))) {
      const s = m.index + m[1].length;
      const idx = wordsInSpan(row, s, m.index + m[0].length);
      if (idx.some(i => used.has(i))) continue;
      idx.forEach(i => used.add(i));
      const ws = idx.map(i => row.words[i]);
      const signChar = m[2];
      const sign = signChar ? (signChar === '+' ? 1 : -1) : 0;
      info.changes.push({ abs: Number(`0.${fixDigitChars(m[3])}`), sign, x0: Math.min(...ws.map(w => w.x0)), x1: Math.max(...ws.map(w => w.x1)), conf: Math.min(...ws.map(w => w.conf)) });
    }
    DATE_NUM_RE.lastIndex = 0;
    while ((m = DATE_NUM_RE.exec(row.text))) {
      const d = Number(fixDigitChars(m[2])), mo = Number(fixDigitChars(m[3])), y = Number(fixDigitChars(m[4].replace(/Z/g, '2')));
      if (!validDate(d, mo, y)) continue;
      const s = m.index + m[1].length;
      const idx = wordsInSpan(row, s, m.index + m[0].length);
      idx.forEach(i => used.add(i));
      info.dates.push({ value: `${y}-${pad2(mo)}-${pad2(d)}`, conf: Math.min(...idx.map(i => row.words[i].conf)) });
    }
    DATE_WORD_RE.lastIndex = 0;
    while ((m = DATE_WORD_RE.exec(row.text))) {
      const word = m[3].toLowerCase();
      const mo = MONTHS[word] || MONTHS[word.slice(0, 3)];
      const d = Number(m[2]), y = Number(m[4]);
      if (!mo || !validDate(d, mo, y)) continue;
      const s = m.index + m[1].length;
      const idx = wordsInSpan(row, s, m.index + m[0].length);
      idx.forEach(i => used.add(i));
      info.dates.push({ value: `${y}-${pad2(mo)}-${pad2(d)}`, conf: Math.min(...idx.map(i => row.words[i].conf)) });
    }
    DURATION_RE.lastIndex = 0;
    while ((m = DURATION_RE.exec(row.text))) wordsInSpan(row, m.index, m.index + m[0].length).forEach(i => used.add(i));
    // Scores in het formaat 6-4 / 6:4 (eigen scoreregel of achter een speler).
    PAIR_RE.lastIndex = 0;
    while ((m = PAIR_RE.exec(row.text))) {
      const s = m.index + m[0].indexOf(m[1]);
      const idx = wordsInSpan(row, s, m.index + m[0].length);
      if (idx.some(i => used.has(i))) continue;
      idx.forEach(i => used.add(i));
      const ws = idx.map(i => row.words[i]);
      info.pairs.push({ a: Number(m[1]), b: Number(m[2]), x0: Math.min(...ws.map(w => w.x0)), conf: Math.min(...ws.map(w => w.conf)) });
    }
    // Voetregel van een kaart (datum onleesbaar, maar wel speelduur/weekdag + ratingverandering).
    info.footerLike = info.changes.length > 0 && (/\b\d{1,2}\s*[uh]\s*\d{1,2}\s*m/i.test(row.text) || /^(ma|di|wo|do|vr|za|zo)\b/i.test(row.text.trim()) || /\b(jan|feb|mrt|apr|mei|jun|jul|aug|sep|okt|nov|dec)\b/i.test(row.text));
    if (SPECIAL_RESULT_RE.test(row.text)) info.specials.push(row.text.match(SPECIAL_RESULT_RE)[0]);
    row.words.forEach((w, i) => {
      if (used.has(i)) return;
      const t = w.text.replace(/[.,;:]+$/, '');
      if (OPEN_RE.test(t)) { info.open = true; return; }
      if (/^[0-9OoIl|]{1,6}$/.test(t) && /[0-9]/.test(t + (t.length <= 2 ? '0' : ''))) {
        // Een losse letter O/I/l telt alleen als cijfer naast echte cijfers;
        // anders is het vaak een stukje tekst of een icoon.
        const digits = fixDigitChars(t);
        info.scoreTokens.push({ raw: t, digits, x0: w.x0, x1: w.x1, yc: (w.y0 + w.y1) / 2, conf: w.conf, pureDigits: /^\d+$/.test(t), wordIndex: i });
      }
    });
    info.used = used;
    row.info = info;
    return info;
  }

  function cleanNameWord(w) {
    return String(w || '').replace(/’/g, "'").replace(/^[^A-Za-zÀ-ÿ']+|[^A-Za-zÀ-ÿ'.]+$/g, '');
  }

  function properCase(name) {
    return name.split(' ').map((w, i) => {
      const lower = w.toLowerCase();
      if (i > 0 && PARTICLES.has(lower)) return lower;
      return w.charAt(0).toUpperCase() + w.slice(1);
    }).join(' ');
  }

  function nameLooksValid(parts) {
    if (parts.length < 2 || parts.length > 6) return false;
    const core = parts.filter(p => !PARTICLES.has(p.toLowerCase()));
    if (core.length < 2) return false;
    if (parts.some(p => NON_NAME_WORDS.has(p.toLowerCase().replace(/\.$/, '')))) return false;
    if (core.some(p => p.replace(/[^A-Za-zÀ-ÿ]/g, '').length < 2 && !/^'t$/i.test(p))) return false;
    // Een naam begint met een letter; afkortingen in hoofdletters (GTR, BRZ) zijn geen naam.
    if (core.every(p => p.length <= 4 && p === p.toUpperCase())) return false;
    return true;
  }

  /** Vind spelers (naam + rating) in een rij. */
  function playersInRow(row, ownName) {
    const info = row.info || analyseRow(row);
    const players = [];
    for (const rating of info.ratings) {
      const firstIdx = rating.wordIdx[0];
      // De rating kan aan het laatste naamwoord vastgeplakt zijn: "Lacroix(6,9712)".
      const firstWord = row.words[firstIdx];
      const glued = firstWord ? firstWord.text.split('(')[0] : '';
      const parts = [];
      const nameWords = [];
      if (glued && /[A-Za-zÀ-ÿ]{2,}/.test(glued)) { parts.unshift(cleanNameWord(glued)); nameWords.unshift(firstWord); }
      let prevX0 = nameWords.length ? nameWords[0].x0 : rating.x0;
      for (let i = firstIdx - 1; i >= 0 && parts.length < 6; i--) {
        const w = row.words[i];
        if (info.used.has(i) && !nameWords.includes(w)) break;
        const gap = prevX0 - w.x1;
        if (gap > row.h * 2.2) break;
        if (/[\/|&+]$/.test(w.text) || w.text === '/' || w.text === '|' || w.text === '&') break;
        const c = cleanNameWord(w.text).replace(/^’/, "'");
        if (!c || !(/^[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'’.\-]*$/.test(c) || /^'t$/i.test(c))) break;
        parts.unshift(c); nameWords.unshift(w); prevX0 = w.x0;
      }
      // Woorden vóór de eigenlijke naam (bijv. "Tennis" van een label) eraf halen
      // zolang de rest een geldige naam blijft.
      while (parts.length > 2 && NON_NAME_WORDS.has(parts[0].toLowerCase())) { parts.shift(); nameWords.shift(); }
      if (!nameLooksValid(parts)) continue;
      const name = properCase(parts.join(' ').replace(/\s+/g, ' ').trim());
      players.push({
        name, rating: rating.value, ratingConf: rating.conf, ratingHasParen: rating.hasParen,
        nameConf: Math.min(...nameWords.map(w => w.conf)),
        x0: nameWords[0].x0, x1: rating.x1, nameX1: nameWords[nameWords.length - 1].x1,
        row, yc: row.yc, own: isOwnName(name, ownName)
      });
    }
    // Eigen naam zonder leesbare rating: de kaart niet kwijtraken, rating leeg laten.
    if (!players.some(p => p.own)) {
      const ws = row.words;
      for (let i = 0; i + 1 < ws.length; i++) {
        if (info.used.has(i) || info.used.has(i + 1)) continue;
        const two = `${cleanNameWord(ws[i].text)} ${cleanNameWord(ws[i + 1].text)}`;
        if (isOwnName(two, ownName)) {
          players.push({ name: properCase(two), rating: '', ratingConf: 0, ratingHasParen: false, nameConf: Math.min(ws[i].conf, ws[i + 1].conf), x0: ws[i].x0, x1: ws[i + 1].x1 + row.h * 4, nameX1: ws[i + 1].x1, row, yc: row.yc, own: true, noRating: true });
          break;
        }
      }
    }
    return players;
  }

  // ───────────────────────── scores ─────────────────────────
  function setValid(a, b) {
    return a !== b && ((a === 6 && b <= 4) || (b === 6 && a <= 4) || (a === 7 && (b === 5 || b === 6)) || (b === 7 && (a === 5 || a === 6)));
  }
  function tiebreakValid(a, b) {
    const hi = Math.max(a, b), lo = Math.min(a, b);
    return hi >= 10 && hi - lo >= 2 && (hi === 10 || hi - lo === 2) && hi <= 40;
  }
  /** Beoordeel een reeks setparen (eigen perspectief eerst). */
  function evaluatePairs(pairs) {
    if (!pairs.length || pairs.length > 3) return { kind: 'invalid' };
    if (pairs.some(([a, b]) => !Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0)) return { kind: 'invalid' };
    const lastIdx = pairs.length - 1;
    const full = pairs.every(([a, b], i) => setValid(a, b) || (i === 2 && tiebreakValid(a, b)));
    if (full && pairs.length >= 2) {
      const winners = pairs.map(([a, b]) => (a > b ? 1 : -1));
      if (pairs.length === 2 && winners[0] === winners[1]) return { kind: 'full', result: winners[0] > 0 ? 'win' : 'loss' };
      if (pairs.length === 3 && winners[0] !== winners[1]) return { kind: 'full', result: winners[2] > 0 ? 'win' : 'loss' };
    }
    // Plausibel maar onvolledig/afwijkend (bijv. 3-5, 2-4 of verkorte sets).
    const plausible = pairs.every(([a, b], i) => Math.max(a, b) <= 7 || (i === lastIdx && pairs.length === 3 && tiebreakValid(a, b)));
    if (plausible && pairs.some(([a, b]) => a !== b)) return { kind: 'partial' };
    return { kind: 'invalid' };
  }

  /** Alle manieren om een cijfertoken te lezen (samengevoegde kolommen). */
  function tokenReadings(digits) {
    const out = [];
    function walk(i, vals, splits) {
      if (i === digits.length) { out.push({ vals: vals.slice(), splits }); return; }
      for (const width of [1, 2]) {
        if (i + width > digits.length) continue;
        const part = digits.slice(i, i + width);
        if (width === 2 && part[0] === '0') continue;
        const n = Number(part);
        if (n > 40) continue;
        walk(i + width, vals.concat(n), splits);
      }
    }
    walk(0, [], 0);
    return out.map(r => ({ vals: r.vals, splits: r.vals.length - 1 }));
  }

  /**
   * Combineer de scorecijfers van beide kanten tot een tennisstand.
   * Geeft {status:'certain'|'ambiguous'|'none', pairs, alternatives}.
   */
  function interpretScore(ownTokens, oppTokens) {
    if (!ownTokens.length || !oppTokens.length) return { status: 'none' };
    if (ownTokens.length > 6 || oppTokens.length > 6) return { status: 'none' };
    const expand = tokens => {
      let acc = [{ vals: [], splits: 0 }];
      for (const t of tokens) {
        const readings = tokenReadings(t.digits);
        const next = [];
        for (const a of acc) for (const r of readings) { const v = a.vals.concat(r.vals); if (v.length <= 3) next.push({ vals: v, splits: a.splits + r.splits }); }
        acc = next;
        if (!acc.length) break;
      }
      return acc;
    };
    const ownR = expand(ownTokens), oppR = expand(oppTokens);
    const options = [];
    for (const o of ownR) for (const p of oppR) {
      // Minstens twee sets: één losse 'set' is vaak een half gelezen score.
      if (o.vals.length !== p.vals.length || o.vals.length < 2) continue;
      const pairs = o.vals.map((v, i) => [v, p.vals[i]]);
      const ev = evaluatePairs(pairs);
      if (ev.kind === 'invalid') continue;
      options.push({ pairs, ev, splits: o.splits + p.splits });
    }
    if (!options.length) return { status: 'none' };
    const rank = x => x.splits * 10 + (x.ev.kind === 'full' ? 0 : 5);
    options.sort((a, b) => rank(a) - rank(b));
    const best = options[0];
    const sameRank = options.filter(x => rank(x) === rank(best) && formatPairs(x.pairs) !== formatPairs(best.pairs));
    const uniq = [...new Map(options.map(x => [formatPairs(x.pairs), x])).values()];
    if (sameRank.length) return { status: 'ambiguous', alternatives: uniq.slice(0, 4) };
    // Aan elkaar geplakte cijfers moesten gesplitst worden: nooit als feit, alleen als voorstel.
    if (best.splits > 0) return { status: 'split', pairs: best.pairs, ev: best.ev, alternatives: uniq.slice(0, 4) };
    return { status: 'certain', pairs: best.pairs, ev: best.ev, splits: best.splits, alternatives: uniq.slice(1, 4) };
  }

  function formatPairs(pairs) { return pairs.map(([a, b]) => `${a}-${b}`).join(', '); }

  /** Uitslag uit een opgeslagen scoretekst (eigen perspectief eerst). */
  function resultFromScore(text) {
    const pairs = parseScoreText(text);
    if (!pairs) return 'unknown';
    const ev = evaluatePairs(pairs);
    return ev.kind === 'full' ? ev.result : 'unknown';
  }
  function parseScoreText(text) {
    const t = String(text || '').trim();
    if (!t) return null;
    const pairs = [];
    const re = /(\d{1,2})\s*[-–—:]\s*(\d{1,2})/g; let m; let consumed = '';
    while ((m = re.exec(t))) { pairs.push([Number(m[1]), Number(m[2])]); consumed += m[0]; }
    if (!pairs.length || pairs.length > 3) return null;
    if (t.replace(/(\d{1,2})\s*[-–—:]\s*(\d{1,2})/g, '').replace(/[\s,;]/g, '') !== '') return null;
    return pairs;
  }

  // ───────────────────────── kaarten ─────────────────────────
  /**
   * Parseer één OCR-pass. Geeft kandidaten met positie (y in originele
   * afbeeldingscoördinaten) zodat passes later op positie samengevoegd worden.
   */
  function parseWords(words, options) {
    const opts = Object.assign({ ownName: DEFAULT_OWN_NAME, passId: 'pass', weight: 1 }, options || {});
    const { rows, hMed } = buildRows(words);
    rows.forEach(analyseRow);
    const players = [];
    rows.forEach(row => { row.players = playersInRow(row, opts.ownName); players.push(...row.players); });
    const dateRows = rows.filter(r => r.info.dates.length || (r.info.footerLike && !r.players.length));
    const ownPlayers = players.filter(p => p.own);

    // Oriëntatie: staat de datum onder of boven de spelers van een kaart?
    let below = 0, above = 0;
    for (const p of ownPlayers) {
      let best = null;
      for (const d of dateRows) { const dist = d.yc - p.yc; if (!best || Math.abs(dist) < Math.abs(best)) best = dist; }
      if (best === null) continue;
      if (best > 0) below++; else above++;
    }
    // Betrouwbaarder: witruimte. Binnen een kaart staan regels dicht op elkaar,
    // tussen kaarten zit extra ruimte. Staat er meer ruimte ónder de datumrij,
    // dan sluit de datum de kaart af (datum onder de spelers), en omgekeerd.
    let gapVote = 0, gapCount = 0;
    for (const d of dateRows) {
      const prev = rows[d.index - 1], next = rows[d.index + 1];
      if (!prev || !next) continue;
      const ga = d.y0 - prev.y1, gb = next.y0 - d.y1;
      if (gb > ga * 1.35 + 1) { gapVote++; gapCount++; } else if (ga > gb * 1.35 + 1) { gapVote--; gapCount++; }
    }
    const makeSegments = orient => {
      const segs = [];
      if (orient === 'below') {
        let prev = -Infinity;
        for (const d of dateRows) { segs.push({ top: prev, bottom: d.y1 + hMed * 0.2, dateRow: d }); prev = d.y1 + hMed * 0.2; }
        segs.push({ top: prev, bottom: Infinity, dateRow: null });
      } else {
        segs.push({ top: -Infinity, bottom: dateRows.length ? dateRows[0].y0 - hMed * 0.2 : Infinity, dateRow: null });
        dateRows.forEach((d, i) => segs.push({ top: d.y0 - hMed * 0.2, bottom: i + 1 < dateRows.length ? dateRows[i + 1].y0 - hMed * 0.2 : Infinity, dateRow: d }));
      }
      return segs;
    };
    // Kaarten (eigen speler + tegenstander) zonder datum bij een indeling.
    const orphans = segs => segs.filter(sg => !sg.dateRow && rows.some(r => r.yc > sg.top && r.yc <= sg.bottom && r.players.some(p => p.own)) && rows.some(r => r.yc > sg.top && r.yc <= sg.bottom && r.players.some(p => !p.own))).length;
    let orientation, orientationSure;
    if (gapCount >= 1 && Math.abs(gapVote) >= Math.max(1, gapCount * 0.5)) { orientation = gapVote > 0 ? 'below' : 'above'; orientationSure = true; }
    else {
      // Geen duidelijke witruimte (bijv. geplakte tekst): kies de indeling waarbij
      // geen kaart zonder datum overblijft. Blijft het onduidelijk, dan worden
      // de datums alleen voorstellen.
      const ob = orphans(makeSegments('below')), oa = orphans(makeSegments('above'));
      if (ob !== oa) { orientation = ob < oa ? 'below' : 'above'; orientationSure = true; }
      else { orientation = above > below ? 'above' : 'below'; orientationSure = false; }
    }
    opts.orientationSure = orientationSure;

    const separators = dateRows.map(r => r.yc);
    const segments = makeSegments(orientation);
    const gaps = separators.slice(1).map((y, i) => y - separators[i]).filter(g => g > hMed * 3);
    const typicalCard = median(gaps) || hMed * 14;

    const candidates = [];
    for (const seg of segments) {
      // Eerste/laatste segment begrenzen tot ongeveer één kaarthoogte, zodat
      // profielkop en navigatie niet als toernooinaam gelezen worden.
      let top = seg.top, bottom = seg.bottom;
      if (!Number.isFinite(top)) top = (Number.isFinite(bottom) ? bottom : 0) - typicalCard * 1.15;
      if (!Number.isFinite(bottom)) bottom = top + typicalCard * 1.15;
      const segRows = rows.filter(r => r.yc > top && r.yc <= bottom);
      const segPlayers = segRows.flatMap(r => r.players);
      const segOwn = segPlayers.filter(p => p.own);
      if (!segPlayers.length) continue;
      if (segOwn.length <= 1) {
        candidates.push(buildCandidate(segRows, segPlayers, seg.dateRow, orientation, opts, hMed, null));
        continue;
      }
      // Meer dan één eigen speler in één segment: er is een datum gemist.
      // Splits halverwege tussen de eigen spelers; alleen het deel dat aan de
      // datumrij grenst krijgt de datum.
      const sortedOwn = segOwn.slice().sort((a, b) => a.yc - b.yc);
      const cuts = sortedOwn.slice(1).map((p, i) => (p.yc + sortedOwn[i].yc) / 2);
      const bounds = [top, ...cuts, bottom];
      for (let i = 0; i < sortedOwn.length; i++) {
        const sRows = segRows.filter(r => r.yc > bounds[i] && r.yc <= bounds[i + 1]);
        const sPlayers = sRows.flatMap(r => r.players);
        const nearDate = orientation === 'below' ? i === sortedOwn.length - 1 : i === 0;
        candidates.push(buildCandidate(sRows, sPlayers, nearDate ? seg.dateRow : null, orientation, opts, hMed, nearDate ? null : 'Datum niet gevonden: kaart grensde aan een andere kaart zonder leesbare datum.'));
      }
    }
    return { candidates: candidates.filter(Boolean), orientation, rows: rows.length, typicalCard, hMed };
  }

  function sideOf(players, own) {
    // Bepaal wie bij de eigen speler hoort (partner) en wie tegenstander is.
    const sorted = players.slice().sort((a, b) => a.yc - b.yc || a.x0 - b.x0);
    const others = sorted.filter(p => p !== own);
    if (others.length === 1) return { partners: [], opponents: others, certain: true };
    if (others.length === 3) {
      const sameRow = others.filter(p => p.row === own.row);
      if (sameRow.length === 1) {
        const opp = others.filter(p => p.row !== own.row);
        if (opp.length === 2 && opp[0].row === opp[1].row) return { partners: sameRow, opponents: opp, certain: true };
      }
      const rowsDistinct = new Set(sorted.map(p => p.row)).size === 4;
      if (rowsDistinct) {
        const idx = sorted.indexOf(own);
        const mySide = idx < 2 ? sorted.slice(0, 2) : sorted.slice(2);
        const otherSide = idx < 2 ? sorted.slice(2) : sorted.slice(0, 2);
        return { partners: mySide.filter(p => p !== own), opponents: otherSide, certain: true };
      }
      return { partners: [], opponents: others, certain: false };
    }
    return { partners: [], opponents: others, certain: false };
  }

  function scoreTokensForSide(sidePlayers, otherPlayers, segRows, hMed) {
    if (!sidePlayers.length) return [];
    const yMin = Math.min(...sidePlayers.map(p => p.row.y0)), yMax = Math.max(...sidePlayers.map(p => p.row.y1));
    const centre = (yMin + yMax) / 2;
    const otherCentre = otherPlayers.length ? otherPlayers.reduce((s, p) => s + p.yc, 0) / otherPlayers.length : null;
    const nameRight = Math.max(...sidePlayers.map(p => p.x1));
    const rowsForSide = segRows.filter(r => {
      if (r.yc < yMin - hMed * 0.9 || r.yc > yMax + hMed * 0.9) return false;
      if (r.players.length && !sidePlayers.some(p => p.row === r)) return false;
      if (otherCentre !== null && Math.abs(r.yc - otherCentre) <= Math.abs(r.yc - centre)) return false;
      return true;
    });
    let best = [];
    let bestDist = Infinity;
    for (const r of rowsForSide) {
      const right = r.players.length ? Math.max(...r.players.map(p => p.x1)) : nameRight;
      const toks = r.info.scoreTokens.filter(t => t.x0 > right - 2);
      if (!toks.length) continue;
      const d = Math.abs(r.yc - centre);
      if (toks.length > best.length || (toks.length === best.length && d < bestDist)) { best = toks; bestDist = d; }
    }
    return best.slice().sort((a, b) => a.x0 - b.x0);
  }

  function buildCandidate(segRows, segPlayers, dateRow, orientation, opts, hMed, dateIssue) {
    const issues = [];
    const uncertain = {};
    const fields = { date: '', type: '', opponent: '', opponentRating: '', opponent2: '', opponent2Rating: '', partnerName: '', partnerRating: '', myRating: '', ratingChange: '', postRating: '', score: '', result: 'unknown', tournament: '', title: '', location: '' };
    const own = segPlayers.find(p => p.own);
    const ownCount = segPlayers.filter(p => p.own).length;
    const others = segPlayers.filter(p => !p.own);
    // Een losse eigen-spelerrij zonder tegenstander (profielkop, 'huidige
    // rating') is geen wedstrijd.
    if (!own && segPlayers.length < 2) return null;
    if (own && !others.length && !segRows.some(r => r.info.scoreTokens.length || r.info.pairs.length)) return null;
    if (!dateRow && !own) return null;

    const cardY = own ? own.yc : segPlayers.reduce((s, p) => s + p.yc, 0) / segPlayers.length;
    const cardTop = Math.min(...segRows.map(r => r.y0)), cardBottom = Math.max(...segRows.map(r => r.y1));
    const playerRows = new Set(segPlayers.map(p => p.row));

    // Datum
    if (dateRow && dateRow.info.dates.length) {
      const ds = [...new Set(dateRow.info.dates.map(d => d.value))];
      if (ds.length > 1) uncertain.date = { suggestion: ds[0], reason: 'Meerdere datums op dezelfde rij gelezen.' };
      else if (opts.orientationSure === false) uncertain.date = { suggestion: ds[0], reason: 'Niet zeker of de datum boven of onder de spelers van deze kaart staat; controleer of de datum bij deze wedstrijd hoort.' };
      else fields.date = ds[0];
    } else if (dateRow) {
      issues.push('Datum op deze kaart niet leesbaar.');
    } else {
      issues.push(dateIssue || 'Datum niet gevonden op deze kaart.');
    }

    // Spelers en kanten
    let opponents = [], partners = [];
    if (own) {
      fields.myRating = own.rating;
      if (own.noRating) issues.push('Eigen rating niet leesbaar op deze kaart.');
      const side = sideOf(segPlayers, own);
      opponents = side.opponents; partners = side.partners;
      if (!side.certain) issues.push(`Spelersindeling onzeker: ${others.length} andere spelers gevonden.`);
    } else {
      issues.push(`Eigen speler (${opts.ownName}) niet herkend op deze kaart. Kies handmatig.`);
      opponents = segPlayers;
    }
    const nOpp = opponents.length;
    const cardText = segRows.map(r => r.text).join(' \n ');
    const metaRows = segRows.filter(r => !playerRows.has(r) && r !== dateRow && !r.info.dates.length && !/(overzicht|toernooien|competities|startrating|huidige rating)/i.test(r.text));
    const metaText = metaRows.map(r => r.text).join(' \n ');
    const doublesCue = DOUBLES_CUE_RE.test(metaText);
    if (own && (nOpp === 2 && partners.length === 1)) fields.type = 'Dubbel';
    else if (own && nOpp === 1 && partners.length === 0 && !doublesCue) fields.type = 'Enkel';
    else { uncertain.type = { suggestion: (doublesCue || nOpp >= 2) ? 'Dubbel' : 'Enkel', reason: doublesCue && nOpp < 2 ? 'Dubbelspel genoemd, maar niet alle spelers gelezen.' : 'Aantal spelers op de kaart klopt niet met enkel of dubbel.' }; }

    const setPlayer = (nameField, ratingField, p, label) => {
      if (!p) return;
      const sure = own && (fields.type === 'Enkel' || fields.type === 'Dubbel');
      if (sure && p.nameConf >= 45) fields[nameField] = p.name; else uncertain[nameField] = { suggestion: p.name, reason: `${label}: naam of indeling onzeker (OCR-zekerheid ${Math.round(p.nameConf)}%).` };
      if (sure && p.ratingConf >= 45) fields[ratingField] = p.rating; else uncertain[ratingField] = { suggestion: p.rating, reason: `${label}: rating onzeker.` };
    };
    const oppSorted = opponents.slice().sort((a, b) => a.yc - b.yc || a.x0 - b.x0);
    setPlayer('opponent', 'opponentRating', oppSorted[0], 'Tegenstander');
    if (fields.type === 'Dubbel' || (uncertain.type && uncertain.type.suggestion === 'Dubbel')) {
      setPlayer('opponent2', 'opponent2Rating', oppSorted[1], 'Tegenstander 2');
      setPlayer('partnerName', 'partnerRating', partners[0], 'Partner');
    }
    if (own && own.ratingConf < 45) { uncertain.myRating = { suggestion: own.rating, reason: 'Eigen rating slecht leesbaar.' }; fields.myRating = ''; }

    // Ratingverandering: dichtst bij de eigen spelerrij / datumrij.
    const changes = [];
    // Bij voorkeur de ratingverandering op de eigen voet-/datumregel.
    const changeRows = dateRow && dateRow.info.changes.length ? [dateRow] : segRows;
    for (const r of changeRows) for (const c of r.info.changes) changes.push({ ...c, yc: r.yc });
    if (changes.length) {
      const refY = own ? own.yc : cardY;
      changes.sort((a, b) => Math.abs(a.yc - refY) - Math.abs(b.yc - refY));
      const distinct = [...new Set(changes.map(c => `${c.sign}|${c.abs}`))];
      const c = changes[0];
      if (distinct.length > 1) uncertain.ratingChange = { suggestion: (c.sign < 0 ? -c.abs : c.abs).toFixed(4), reason: 'Meerdere ratingveranderingen op de kaart gelezen.' };
      else if (c.sign === 0) uncertain.ratingChange = { suggestion: c.abs.toFixed(4), reason: 'Plus/min-teken niet gelezen.', unsigned: c.abs };
      else fields.ratingChange = (c.sign * c.abs).toFixed(4);
    }

    // Score
    const special = segRows.map(r => r.info.specials).flat()[0];
    const openLabel = segRows.some(r => r.info.open);
    if (own && opponents.length) {
      const mySide = [own, ...partners];
      const ownTokens = scoreTokensForSide(mySide, opponents, segRows, hMed);
      const oppTokens = scoreTokensForSide(opponents, mySide, segRows, hMed);
      const inlinePairsRows = segRows.filter(r => r.info.pairs.length && !r.info.ratings.length && r !== dateRow && !/[A-Za-zÀ-ÿ]{2,}/.test(r.text) && !r.players.length);
      if (ownTokens.length || oppTokens.length) {
        const interp = interpretScore(ownTokens, oppTokens);
        const minConf = Math.min(...ownTokens.concat(oppTokens).map(t => t.conf));
        if (interp.status === 'certain' && minConf >= 40 && interp.ev.kind === 'full') {
          fields.score = formatPairs(interp.pairs);
          fields.result = interp.ev.result;
        } else if (interp.status === 'certain' && interp.ev.kind === 'partial') {
          // Onvolledige stand (bijv. 3-5, 2-4, of een gemiste derde set): alleen als voorstel.
          uncertain.score = { suggestion: formatPairs(interp.pairs), reason: 'Geen volledige tennisuitslag gelezen (onvolledig, afgebroken of een set niet gelezen). Uitslag blijft onbekend.', partial: true };
        } else if (interp.status !== 'none') {
          const alts = interp.status === 'ambiguous' ? interp.alternatives : [{ pairs: interp.pairs }].concat((interp.alternatives || []).filter(a => formatPairs(a.pairs) !== formatPairs(interp.pairs)));
          uncertain.score = { suggestion: formatPairs(alts[0].pairs), options: alts.length > 1 ? alts.map(a => formatPairs(a.pairs)) : undefined, reason: interp.status === 'split' ? 'Scorecijfers stonden aan elkaar en zijn gesplitst; controleer.' : interp.status === 'certain' ? 'Scorecijfers slecht leesbaar.' : 'Scorecijfers kunnen op meerdere manieren gelezen worden.' };
        } else {
          issues.push('Scorecijfers naast de spelers gevonden, maar ze vormen geen geldige tennisstand.');
        }
      } else if (inlinePairsRows.length) {
        // Scoreregel los van de spelers ("6-4, 3-6, 10-8", eventueel over meerdere regels).
        const pairs = inlinePairsRows.flatMap(r => r.info.pairs.slice().sort((a, b) => a.x0 - b.x0).map(p => [p.a, p.b]));
        const ev = evaluatePairs(pairs);
        if (ev.kind !== 'invalid' && pairs.length >= 2) {
          const ownTop = opponents.every(o => own.yc < o.yc);
          const oriented = ownTop ? pairs : pairs.map(([a, b]) => [b, a]);
          uncertain.score = { suggestion: formatPairs(oriented), reason: `Score staat op een aparte regel; aangenomen is dat de bovenste speler eerst staat (${ownTop ? 'jij staat boven' : 'jij staat onder, dus omgedraaid'}). Controleer.` };
        }
      }
      if (special) { issues.push(`Bijzondere uitslag gelezen ("${special}"): uitslag niet automatisch bepaald.`); fields.result = 'unknown'; }
      if (!fields.score && !uncertain.score && openLabel) issues.push('Wedstrijd staat als "Open" in het overzicht: geen score afgeleid.');
    }
    if (TEAM_COMP_RE.test(metaText) && fields.score) {
      // Bij teamcompetities kunnen teamtotalen naast clubnamen staan. Alleen
      // cijfers op de eigen spelersrij tellen; toch extra laten controleren.
      issues.push('Teamcompetitie: controleer of de score de individuele partij is.');
    }

    // Toernooi, titel, locatie uit de overige regels.
    const textRows = metaRows.filter(r => /[A-Za-zÀ-ÿ]{3,}/.test(r.text) && !NAV_ROW_RE.test(r.text.trim()) && !/startrating|huidige rating|seizoen\s*20\d{2}/i.test(r.text));
    const firstPlayerY = Math.min(...segPlayers.map(p => p.row.y0));
    const headerRows = textRows.filter(r => r.yc < firstPlayerY);
    const cleaned = r => r.text.replace(/\s{2,}/g, ' ').replace(/\s+[:»•·|]\s+/g, ' · ').replace(/^[*+»«|:;\-–·•\s]+|[*+»«|:;\-–·•\s]+$/g, '').trim();
    const titleRows = [], tournamentRows = [], locationRows = [];
    const yearRows = metaRows.filter(r => /^(19|20)\d{2}$/.test(r.text.trim()));
    for (const r of (headerRows.length ? headerRows : textRows)) {
      let t = cleaned(r);
      // Een afgebroken toernooinaam: het jaartal staat op de volgende regel.
      const yr = yearRows.find(y => y.yc > r.yc && y.yc - r.yc < r.h * 2.2);
      if (yr && !tournamentRows.length && !/(19|20)\d{2}\s*$/.test(t)) t = `${t} ${yr.text.trim()}`;
      if (!t || /^(open|gepland)$/i.test(t)) continue;
      if (/\bbaan\s*\d+|\bcourt\s*\d+/i.test(t)) { locationRows.push(t); continue; }
      ROUND_RE.lastIndex = 0;
      if (ROUND_RE.test(t) && !tournamentRows.length && headerRows.length > 1 && r !== headerRows[0]) { titleRows.push(t); continue; }
      ROUND_RE.lastIndex = 0;
      if (!tournamentRows.length && !(ROUND_RE.test(t) && headerRows.length > 1 && r !== headerRows[0])) tournamentRows.push(t);
      else titleRows.push(t);
    }
    fields.tournament = tournamentRows.join(' · ');
    fields.title = titleRows.join(' · ');
    fields.location = locationRows.join(' · ');

    if (fields.myRating && fields.ratingChange) fields.postRating = (Number(fields.myRating) + Number(fields.ratingChange)).toFixed(4);
    if (ownCount > 1) issues.push('Eigen naam meerdere keren op de kaart gelezen.');

    return {
      passId: opts.passId, weight: opts.weight, y: cardY, top: cardTop, bottom: cardBottom, hasOwn: !!own,
      fields, uncertain, issues,
      players: segPlayers.map(p => ({ name: p.name, rating: p.rating, own: p.own })),
      excerpt: segRows.map(r => r.text).join('\n').slice(0, 1500)
    };
  }

  // ───────────────────────── passes samenvoegen ─────────────────────────
  const MERGE_FIELDS = ['date', 'type', 'opponent', 'opponentRating', 'opponent2', 'opponent2Rating', 'partnerName', 'partnerRating', 'myRating', 'ratingChange', 'score', 'tournament', 'title', 'location'];
  const STRICT_FIELDS = new Set(['date', 'opponentRating', 'opponent2Rating', 'partnerRating', 'myRating', 'ratingChange', 'score']);

  function clusterByPosition(cands, tolerance) {
    // Eerst kaarten mét eigen speler (betrouwbare y), daarna de rest.
    const sorted = cands.slice().sort((a, b) => (b.hasOwn ? 1 : 0) - (a.hasOwn ? 1 : 0) || a.y - b.y);
    const clusters = [];
    const overlap = (cl, c) => { const top = Math.max(cl.top, c.top), bot = Math.min(cl.bottom, c.bottom); return (bot - top) / Math.max(1, Math.min(cl.bottom - cl.top, c.bottom - c.top)); };
    for (const c of sorted) {
      let target = null;
      for (const cl of clusters) {
        if (cl.items.some(x => x.passId === c.passId)) continue;
        if (Math.abs(cl.y - c.y) <= tolerance || (!c.hasOwn && overlap(cl, c) >= 0.6)) { target = cl; break; }
      }
      if (!target) { target = { y: c.y, top: c.top, bottom: c.bottom, items: [] }; clusters.push(target); }
      target.items.push(c);
      const withOwn = target.items.filter(x => x.hasOwn);
      const ys = (withOwn.length ? withOwn : target.items);
      target.y = ys.reduce((s, x) => s + x.y, 0) / ys.length;
      target.top = Math.min(target.top, c.top); target.bottom = Math.max(target.bottom, c.bottom);
    }
    return clusters;
  }

  function vote(items, field) {
    const tally = new Map();
    let total = 0;
    for (const it of items) {
      const v = String(it.fields[field] || '').trim();
      const w = it.weight || 1;
      const TEXTY = field === 'opponent' || field === 'opponent2' || field === 'partnerName' || field === 'tournament' || field === 'title' || field === 'location';
      if (v) { const key = TEXTY ? norm(v) : v; const e = tally.get(key) || { value: v, w: 0, n: 0 }; e.w += w; e.n++; tally.set(key, e); total += w; }
      const u = it.uncertain[field];
      if (u && u.suggestion) { const key = TEXTY ? norm(u.suggestion) : String(u.suggestion); const e = tally.get(key) || { value: u.suggestion, w: 0, n: 0, weak: 0 }; e.weak = (e.weak || 0) + w; tally.set(key, e); }
    }
    return { ranked: [...tally.values()].sort((a, b) => b.w - a.w || (b.weak || 0) - (a.weak || 0)), total };
  }

  /**
   * Voeg kandidaten uit meerdere OCR-passes samen. Een veld is zeker als de
   * passes die het veld lazen het eens zijn; bij onenigheid wordt het veld
   * een voorstel met de gelezen alternatieven.
   */
  function mergeCandidates(allCandidates, options) {
    const opts = Object.assign({ tolerance: 80 }, options || {});
    const clusters = clusterByPosition(allCandidates, opts.tolerance);
    const merged = [];
    for (const cl of clusters) {
      const items = cl.items;
      const fields = { date: '', type: '', opponent: '', opponentRating: '', opponent2: '', opponent2Rating: '', partnerName: '', partnerRating: '', myRating: '', ratingChange: '', postRating: '', score: '', result: 'unknown', tournament: '', title: '', location: '' };
      const uncertain = {};
      const issues = new Set();
      for (const f of MERGE_FIELDS) {
        let { ranked } = vote(items, f);
        if (f === 'score') {
          const kind = v => { const p = parseScoreText(v); return p ? evaluatePairs(p).kind : 'invalid'; };
          const fullStrong = ranked.some(r => r.n >= 2 && kind(r.value) === 'full');
          // Een onmogelijke stand (bijv. 6-5) naast een herhaald geldige lezing is een leesfout.
          if (fullStrong) ranked = ranked.filter(r => kind(r.value) === 'full');
          // Als voorstel heeft een geldige volledige stand voorrang op een onmogelijke.
          ranked.sort((a, b) => (kind(b.value) === 'full') - (kind(a.value) === 'full') || b.w - a.w);
        }
        const sure = ranked.filter(r => r.w > 0);
        if (!sure.length) {
          const sug = ranked[0];
          if (sug) {
            const reasons = items.map(it => it.uncertain[f] && it.uncertain[f].reason).filter(Boolean);
            const optionsList = [...new Set(items.flatMap(it => (it.uncertain[f] && (it.uncertain[f].options || [it.uncertain[f].suggestion])) || []))];
            uncertain[f] = { suggestion: sug.value, options: optionsList.length > 1 ? optionsList : undefined, reason: reasons[0] || 'Onzeker gelezen.' };
          }
          continue;
        }
        const top = sure[0];
        const META = f === 'tournament' || f === 'title' || f === 'location';
        // Beschrijvende tekst: de best gewogen lezing (meestal de kaartuitsnede) wint;
        // alleen bij gelijke stand is het onzeker.
        const contradicted = sure.length > 1 && (!META || sure[1].w >= top.w);
        const weakConflict = ranked.some(r => r !== top && r.weak && !r.w);
        const singleOnly = STRICT_FIELDS.has(f) && top.n === 1 && items.length > 1 && (f === 'score');
        if (contradicted || (STRICT_FIELDS.has(f) && weakConflict) || singleOnly) {
          const opts2 = ranked.map(r => r.value);
          uncertain[f] = { suggestion: top.value, options: opts2.length > 1 ? opts2 : undefined, reason: contradicted ? `OCR-scans lezen verschillende waarden: ${opts2.join(' / ')}.` : singleOnly ? 'Score in maar één scan gelezen; ter controle.' : 'Niet alle scans lezen deze waarde hetzelfde.' };
        } else {
          fields[f] = top.value;
        }
      }
      for (const it of items) for (const i of it.issues) issues.add(i);
      if (fields.score) {
        const pairs = parseScoreText(fields.score);
        const ev = pairs ? evaluatePairs(pairs) : { kind: 'invalid' };
        fields.result = ev.kind === 'full' ? ev.result : 'unknown';
        const special = items.some(it => it.issues.some(i => /Bijzondere uitslag/.test(i)));
        if (special) fields.result = 'unknown';
      }
      // Issues die door een latere, betere lezing zijn opgelost niet tonen.
      if (fields.date) for (const i of [...issues]) if (/^Datum niet gevonden/.test(i)) issues.delete(i);
      if (fields.score) for (const i of [...issues]) if (/geen geldige tennisstand/.test(i)) issues.delete(i);
      if (fields.type === 'Enkel' || fields.type === 'Dubbel') for (const i of [...issues]) if (/Spelersindeling onzeker|Eigen speler .* niet herkend/.test(i)) issues.delete(i);
      if (fields.type === 'Enkel') { delete uncertain.opponent2; delete uncertain.opponent2Rating; delete uncertain.partnerName; delete uncertain.partnerRating; fields.opponent2 = fields.opponent2Rating = fields.partnerName = fields.partnerRating = ''; }
      if (fields.myRating && fields.ratingChange) fields.postRating = (Number(fields.myRating) + Number(fields.ratingChange)).toFixed(4);
      const best = items.slice().sort((a, b) => (b.weight || 1) - (a.weight || 1))[0];
      merged.push({
        y: cl.y, top: Math.min(...items.map(i => i.top)), bottom: Math.max(...items.map(i => i.bottom)),
        fields, uncertain, issues: [...issues], passes: items.map(i => i.passId), excerpt: best.excerpt
      });
    }
    // Kaarten zonder herkende eigen speler die alleen in één zwakke pass
    // voorkomen zijn vaak ruis; laat ze staan als ze een datum hebben.
    return merged.filter(m => m.fields.myRating || m.uncertain.myRating || m.fields.date || m.fields.opponent).sort((a, b) => a.y - b.y);
  }

  // ───────────────────────── ratingketen ─────────────────────────
  /**
   * Een KNLTB-profiel toont per wedstrijd de rating vóór de wedstrijd en de
   * verandering. Rating vóór + verandering = rating vóór de volgende
   * wedstrijd. Die keten bevestigt ratings en lost een ontbrekend +/- op.
   */
  function applyRatingChain(records) {
    const EPS = 0.00015;
    const byRating = new Map();
    records.forEach((r, i) => { const v = Number(r.fields.myRating || (r.uncertain.myRating && r.uncertain.myRating.suggestion)); if (Number.isFinite(v)) byRating.set(i, v); });
    const ratings = [...byRating.entries()];
    const hasNext = v => ratings.some(([, x]) => Math.abs(x - v) < EPS);
    let linked = 0;
    records.forEach((r, i) => {
      const my = byRating.get(i);
      if (!Number.isFinite(my)) return;
      const u = r.uncertain.ratingChange;
      if (!r.fields.ratingChange && u && Number.isFinite(Number(u.unsigned ?? u.suggestion))) {
        const abs = Math.abs(Number(u.unsigned ?? u.suggestion));
        const plus = hasNext(my + abs), minus = hasNext(my - abs);
        if (plus !== minus) {
          r.fields.ratingChange = (plus ? abs : -abs).toFixed(4);
          delete r.uncertain.ratingChange;
          r.issues.push('Plus/min-teken van de ratingverandering bepaald via de ratingketen (volgende wedstrijd).');
        }
      }
      if (r.fields.ratingChange) {
        const post = my + Number(r.fields.ratingChange);
        if (hasNext(post)) { r.chainConfirmed = true; linked++; }
      }
      if (r.fields.myRating && r.fields.ratingChange) r.fields.postRating = (Number(r.fields.myRating) + Number(r.fields.ratingChange)).toFixed(4);
    });
    return linked;
  }

  // ───────────────────────── review-records ─────────────────────────
  function missingFields(rec) {
    const f = rec.fields, miss = [];
    if (!f.date) miss.push('datum');
    if (!f.opponent) miss.push('tegenstander');
    if (!f.type) miss.push('type');
    if (f.type === 'Dubbel') { if (!f.partnerName) miss.push('partner'); if (!f.opponent2) miss.push('tegenstander 2'); }
    if (!f.myRating) miss.push('eigen rating');
    if (!f.opponentRating) miss.push('rating tegenstander');
    if (!f.ratingChange) miss.push('ratingverandering');
    if (!f.score) miss.push('score');
    if (!f.result || f.result === 'unknown') miss.push('uitslag');
    return miss;
  }

  function finalize(merged) {
    applyRatingChain(merged);
    // Dubbele kaarten (zelfde datum, tegenstander, ratings) door overlap van
    // tegels samenvoegen.
    const out = [];
    for (const m of merged) {
      const key = [m.fields.date, norm(m.fields.opponent), m.fields.myRating, m.fields.opponentRating, m.fields.score].join('|');
      const dup = m.fields.date && m.fields.opponent && out.find(o => [o.fields.date, norm(o.fields.opponent), o.fields.myRating, o.fields.opponentRating, o.fields.score].join('|') === key && Math.abs(o.y - m.y) < 400);
      if (dup) continue;
      m.missing = missingFields(m);
      out.push(m);
    }
    return out;
  }

  const api = { DEFAULT_OWN_NAME, norm, levenshtein, isOwnName, wordsFromTesseract, buildRows, analyseRow, playersInRow, nameLooksValid, tokenReadings, interpretScore, evaluatePairs, formatPairs, parseScoreText, resultFromScore, parseWords, mergeCandidates, applyRatingChain, finalize, missingFields, NON_NAME_WORDS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.KNLTBParser = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : null));
