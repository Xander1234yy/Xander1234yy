// Gedeelde testhulpmiddelen: lokale server voor de app + tesseract-bestanden,
// en vergelijking van importresultaat met de verwachte uitkomst.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
export const { chromium } = require('playwright');
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NM = path.join(ROOT, 'node_modules');
const parser = require(path.join(ROOT, 'knltb-parser.js'));

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.wasm': 'application/wasm', '.gz': 'application/gzip', '.json': 'application/json', '.png': 'image/png' };

/** Statische server: app-bestanden + CDN-paden naar lokale node_modules. */
export function startServer(appFile = 'index.html') {
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    let file;
    if (p === '/' || p === '/index.html') file = path.join(ROOT, appFile);
    else if (p.startsWith('/cdn/')) file = cdnToLocal(p.slice(4));
    else file = path.join(ROOT, p);
    if (!file || !file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('nf ' + p); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'access-control-allow-origin': '*' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve({ server, url: `http://127.0.0.1:${server.address().port}` })));
}

function cdnToLocal(p) {
  // /npm/tesseract.js@5.1.1/dist/worker.min.js  →  node_modules/tesseract.js/dist/worker.min.js
  let m;
  if ((m = p.match(/^\/npm\/tesseract\.js@v?[\d.]+\/(.+)$/))) return path.join(NM, 'tesseract.js', m[1]);
  if ((m = p.match(/^\/npm\/tesseract\.js-core@v?[\d.]+\/(.+)$/))) return path.join(NM, 'tesseract.js-core', m[1]);
  if ((m = p.match(/^\/npm\/@tesseract\.js-data\/([a-z]+)\/(.+)$/))) return path.join(NM, '@tesseract.js-data', m[1], m[2]);
  return null;
}

/** Leid alle jsdelivr-verzoeken (ook uit de OCR-worker) om naar de lokale server. */
export async function newAppContext(browser, base) {
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 } });
  const served = { local: 0, network: 0 };
  await ctx.route(/cdn\.jsdelivr\.net/, async route => {
    const u = new URL(route.request().url());
    const local = cdnToLocal(u.pathname);
    if (local && fs.existsSync(local)) { served.local++; return route.fulfill({ path: local, headers: { 'access-control-allow-origin': '*', 'content-type': TYPES[path.extname(local)] || 'application/octet-stream' } }); }
    served.network++; return route.continue();
  });
  ctx.served = served;
  return ctx;
}

export async function analyseInPage(page, buffer, mime, name = 'screenshot.png') {
  return page.evaluate(async ({ b64, mime, name }) => {
    const bin = atob(b64); const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const file = new File([bytes], name, { type: mime });
    const t0 = performance.now();
    const res = await window.TennisOSImport.analyseFile(file, {});
    return { records: res.records.map(r => ({ fields: r.fields, uncertain: r.uncertain, issues: r.issues, chainConfirmed: !!r.chainConfirmed, y: r.y })), ms: performance.now() - t0, tiles: res.debug.tileCount, ocrText: res.debug.ocrText };
  }, { b64: buffer.toString('base64'), mime, name });
}

// ───────── vergelijken ─────────
const N = parser.norm;
const CHECK = ['date', 'type', 'opponent', 'opponentRating', 'myRating', 'ratingChange', 'score', 'result', 'partnerName', 'partnerRating', 'opponent2', 'opponent2Rating'];
const LABEL_RE = /\b(tennis|toernooi|competitie|finale|ronde|groep|knltb|gtr|brz|rapid|club|tc|ltc|jongens|meisjes|klasse|afdeling|junioren|je|hd|he)\b/i;

function eqField(f, a, b) {
  if (f === 'opponent' || f === 'opponent2' || f === 'partnerName') return N(a) === N(b);
  if (f.endsWith('Rating') || f === 'ratingChange') return Math.abs(Number(a) - Number(b)) < 0.00005;
  if (f === 'score') return String(a).replace(/\s/g, '') === String(b).replace(/\s/g, '');
  return String(a) === String(b);
}

export function compare(records, truth) {
  const used = new Set();
  const pairs = [];
  // Koppel op (datum, tegenstander, eigen rating) — elk record hoogstens één keer.
  const sim = (r, t) => (r.fields.date === t.date ? 3 : 0) + ([t.opponent, t.opponent2].filter(Boolean).some(o => N(r.fields.opponent || r.uncertain.opponent?.suggestion) === N(o)) ? 3 : 0) + (eqField('myRating', r.fields.myRating || r.uncertain.myRating?.suggestion || 0, t.myRating) ? 2 : 0);
  const cand = [];
  truth.forEach((t, ti) => records.forEach((r, ri) => { const s = sim(r, t); if (s >= 3) cand.push({ s, ti, ri }); }));
  cand.sort((a, b) => b.s - a.s);
  const tUsed = new Set();
  for (const c of cand) { if (tUsed.has(c.ti) || used.has(c.ri)) continue; tUsed.add(c.ti); used.add(c.ri); pairs.push(c); }
  const report = { expected: truth.length, found: records.length, missingMatches: truth.filter((_, i) => !tUsed.has(i)).map(t => `${t.date} ${t.opponent}`), extraRecords: records.filter((_, i) => !used.has(i)).map(r => `${r.fields.date || '?'} ${r.fields.opponent || r.uncertain.opponent?.suggestion || '?'}`), wrong: [], suggestedWrong: [], missing: 0, suggested: 0, correct: 0, labelAsOpponent: [] };
  for (const { ti, ri } of pairs) {
    let t = truth[ti]; const r = records[ri];
    // In dubbelspel is de volgorde van de twee tegenstanders niet van belang.
    const rOpp = r.fields.opponent || r.uncertain.opponent?.suggestion || '';
    if (t.opponent2 && N(rOpp) === N(t.opponent2)) t = { ...t, opponent: t.opponent2, opponentRating: t.opponent2Rating, opponent2: t.opponent, opponent2Rating: t.opponentRating };
    for (const f of CHECK) {
      const T = t[f] ?? '', V = r.fields[f] ?? '', S = r.uncertain[f]?.suggestion ?? '';
      const tEmpty = T === '' || (f === 'result' && T === 'unknown');
      const vEmpty = V === '' || (f === 'result' && V === 'unknown');
      if (f === 'result' && vEmpty && !tEmpty && S === '' && (r.fields.score === '' || !eqField('score', r.fields.score, t.score))) { report.missing++; continue; }
      if (!vEmpty) { if (!tEmpty && eqField(f, V, T)) report.correct++; else report.wrong.push(`${t.date} ${t.opponent}: ${f} = "${V}" (verwacht "${T}")`); }
      else if (tEmpty) report.correct++;
      else if (S !== '' && eqField(f, S, T)) report.suggested++;
      else if (S !== '') report.suggestedWrong.push(`${t.date} ${t.opponent}: ${f} voorstel "${S}" (verwacht "${T}")`);
      else report.missing++;
    }
    for (const f of ['opponent', 'opponent2', 'partnerName']) if (r.fields[f] && LABEL_RE.test(r.fields[f])) report.labelAsOpponent.push(r.fields[f]);
  }
  for (const r of records) if (r.fields.opponent && LABEL_RE.test(r.fields.opponent)) if (!report.labelAsOpponent.includes(r.fields.opponent)) report.labelAsOpponent.push(r.fields.opponent);
  report.critical = report.missingMatches.length + report.extraRecords.length + report.wrong.length + report.labelAsOpponent.length;
  return report;
}
