// Test van de knop "Naar TennisOS" en de plak-tekst-route, zonder OCR.
// Een tweede lokale server speelt "MijnKNLTB" met synthetische pagina's
// (andere origin dan de app). De knopcode wordt op die pagina uitgevoerd,
// TennisOS opent in een pop-up, ontvangt de woorden en toont het controlescherm.
import http from 'node:http';
import { chromium, startServer, compare } from './harness.mjs';
import { FIXTURE17, randomMatches, rng } from './synth/cases.mjs';
import { pageHtml, truthOf } from './synth/render.mjs';

const pages = new Map();
pages.set('fixture17', { matches: FIXTURE17.slice().reverse(), style: {} });
pages.set('fixture17-datum-boven', { matches: FIXTURE17.slice().reverse(), style: { dateTop: true, dateStyle: 'words' } });
for (let i = 0; i < 8; i++) pages.set(`long-${i + 1}`, { matches: randomMatches(500 + i, 10 + Math.floor(rng(1000 + i)() * 16), { doubles: 0.25, open: 0.12, scoreline: 0.1, multiline: 0.06 }).reverse(), style: { dateStyle: ['dashed', 'words', 'padded'][i % 3], size: [15, 14, 16, 15][i % 4] } });
for (let i = 0; i < 100; i++) { const r = rng(9000 + i); pages.set(`card-${i + 1}`, { matches: randomMatches(7000 + i, 1 + Math.floor(r() * 2), { doubles: 0.25, open: 0.1, scoreline: 0.1, multiline: 0.05 }).reverse(), style: { size: 12 + Math.floor(r() * 6), header: r() < 0.5, cellGap: r() < 0.2 ? 5 : 14 } }); }

const knltb = http.createServer((req, res) => { const id = req.url.slice(1); const p = pages.get(id); if (!p) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end(pageHtml(p.matches, p.style)); });
await new Promise(r => knltb.listen(0, '127.0.0.1', r));
const KN = `http://localhost:${knltb.address().port}`; // andere origin dan 127.0.0.1-app
const { server, url } = await startServer();
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
ctx.on('page', p => p.on('dialog', d => d.accept()));
const app = await ctx.newPage();
await app.goto(url + '/');
const code = await app.evaluate(() => window.TennisOSImport.bookmarkletSource(location.origin + location.pathname));
const js = decodeURIComponent(code.replace(/^javascript:/, ''));

const tot = { bridge: { imgs: 0, ok: 0, expected: 0, found: 0, correct: 0, suggested: 0, missing: 0, wrong: 0, label: 0, extra: 0, miss: 0 }, paste: { imgs: 0, ok: 0, expected: 0, found: 0, correct: 0, suggested: 0, missing: 0, wrong: 0, label: 0, extra: 0, miss: 0 } };
const add = (t, r) => { t.imgs++; if (r.critical === 0) t.ok++; t.expected += r.expected; t.found += r.found; t.correct += r.correct; t.suggested += r.suggested; t.missing += r.missing; t.wrong += r.wrong.length; t.label += r.labelAsOpponent.length; t.extra += r.extraRecords.length; t.miss += r.missingMatches.length; };
const fails = [];
let first = true;
for (const [id, p] of pages) {
  const kn = await ctx.newPage();
  await kn.goto(`${KN}/${id}`);
  const popupP = ctx.waitForEvent('page');
  await kn.evaluate(js);
  const popup = await popupP;
  await popup.waitForFunction(() => window.TennisOSImport && window.TennisOSImport.lastText, null, { timeout: 30000 });
  const got = await popup.evaluate(() => ({ records: window.TennisOSImport.lastText.records.map(r => ({ fields: r.fields, uncertain: r.uncertain, issues: r.issues })), cards: document.querySelectorAll('.kr-card').length, saved: JSON.parse(localStorage.getItem('tennisos_v01') || '{"matches":[]}').matches.length, active: document.querySelector('#matches').classList.contains('active') }));
  const truth = truthOf(p.matches);
  const r = compare(got.records, truth);
  add(tot.bridge, r);
  if (first) { first = false; console.log(`knop: pop-up geopend, wedstrijdenpagina actief=${got.active}, ${got.cards} kaarten in controlescherm, opgeslagen vóór controle=${got.saved}`); if (got.saved !== 0 || got.cards !== 17 || !got.active) fails.push('knop: controlescherm/opslaan-voorwaarde'); }
  if (r.critical) fails.push(`knop ${id}: ${JSON.stringify({ missing: r.missingMatches, extra: r.extraRecords, wrong: r.wrong, label: r.labelAsOpponent })}`);
  // Plak-route: innerText van dezelfde pagina
  const text = await kn.evaluate(() => document.body.innerText);
  const pr = await app.evaluate(t => window.TennisOSImport.recordsFromWords(window.TennisOSImport.wordsFromText(t), 'Xander Lacroix').map(r => ({ fields: r.fields, uncertain: r.uncertain })), text);
  const r2 = compare(pr, truth);
  add(tot.paste, r2);
  if (r2.critical) fails.push(`plak ${id}: ${JSON.stringify({ missing: r2.missingMatches, extra: r2.extraRecords, wrong: r2.wrong, label: r2.labelAsOpponent })}`);
  await popup.close(); await kn.close();
}
await browser.close(); server.close(); knltb.close();
console.log(fails.slice(0, 30).join('\n'));
console.log('\nKNOP  ', JSON.stringify(tot.bridge));
console.log('PLAKKEN', JSON.stringify(tot.paste));
process.exit(fails.length ? 1 : 0);
