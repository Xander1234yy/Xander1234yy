// End-to-end OCR-test: rendert synthetische KNLTB-achtige screenshots, laat de
// ECHTE app (index.html + knltb-import.js + tesseract.js 5.1.1) ze lezen in
// Chromium, en vergelijkt het resultaat met de verwachte waarden.
//
// Gebruik: node tests/ocr-e2e.mjs [set …]   (sets: fixture, variants, long, cards, all)
//          OCR_CONCURRENCY=3  OCR_LIMIT=10
import fs from 'node:fs';
import path from 'node:path';
import { chromium, startServer, newAppContext, analyseInPage, compare, ROOT } from './harness.mjs';
import { FIXTURE17, randomMatches, rng } from './synth/cases.mjs';
import { pageHtml, truthOf, screenshot, degrade } from './synth/render.mjs';

const OUT = path.join(ROOT, 'tests', 'out');
const args = process.argv.slice(2);
const sets = args.length ? args : ['fixture'];
const want = s => sets.includes(s) || sets.includes('all');

function buildCases() {
  const cases = [];
  const fx = FIXTURE17.slice().reverse(); // profiel: nieuwste bovenaan
  if (want('fixture')) cases.push({ id: 'fixture17', matches: fx, style: {}, d: {} });
  if (want('variants')) {
    const V = [
      ['fixture17-jpeg-q55', {}, { jpeg: 0.55 }],
      ['fixture17-lowcontrast', { lowContrast: true }, {}],
      ['fixture17-dark', { dark: true }, {}],
      ['fixture17-negatief', {}, { invert: true }],
      ['fixture17-ruis', {}, { noise: 18 }],
      ['fixture17-blur', {}, { blur: 1.2 }],
      ['fixture17-rotatie-0.6', {}, { rotate: 0.6 }],
      ['fixture17-klein-750px', { size: 13 }, { width: 750 }],
      ['fixture17-dpr2', {}, {}, { dpr: 2 }],
      ['fixture17-datum-boven', { dateTop: true, dateStyle: 'words' }, {}],
      ['fixture17-serif', { font: 'DejaVu Serif' }, {}],
      ['fixture17-krap', { cellGap: 4, gap: 4 }, {}],
      ['fixture17-grijs-contrast', {}, { gray: true, contrast: [70, 200] }]
    ];
    for (const [id, style, d, dims] of V) cases.push({ id, matches: fx, style, d, dims });
  }
  if (want('long')) {
    for (let i = 0; i < 8; i++) {
      const r = rng(1000 + i);
      const n = 10 + Math.floor(r() * 16);
      const matches = randomMatches(500 + i, n, { doubles: 0.25, open: 0.12, scoreline: 0.1, multiline: 0.06 }).reverse();
      const style = { dateStyle: ['dashed', 'words', 'padded'][i % 3], dark: i === 5, size: [15, 14, 16, 15][i % 4], font: ['Inter', 'FreeSans', 'Inter', 'DejaVu Sans'][i % 4] };
      const d = [{}, { jpeg: 0.7 }, { noise: 10 }, {}, { width: 828 }, {}, { blur: 0.7 }, { jpeg: 0.6, noise: 8 }][i];
      cases.push({ id: `long-${i + 1}-${n}wedstr`, matches, style, d });
    }
  }
  if (want('cards')) {
    // Korte screenshots (1–2 kaarten) met willekeurige vervormingen, zoals de v26-set van 100.
    const limit = Number(process.env.OCR_CARDS || 100);
    for (let i = 0; i < limit; i++) {
      const r = rng(9000 + i);
      const n = 1 + Math.floor(r() * 2);
      const matches = randomMatches(7000 + i, n, { doubles: 0.25, open: 0.1, scoreline: 0.1, multiline: 0.05 }).reverse();
      const fonts = ['Inter', 'FreeSans', 'DejaVu Sans', 'DejaVu Serif', 'Carlito', 'Caladea'];
      const style = { font: fonts[Math.floor(r() * fonts.length)], size: 12 + Math.floor(r() * 6), dark: r() < 0.12, lowContrast: r() < 0.12, dateStyle: ['dashed', 'words', 'padded'][Math.floor(r() * 3)], header: r() < 0.5, cellGap: r() < 0.2 ? 5 : 14 };
      const d = {};
      if (r() < 0.3) d.width = 360 + Math.floor(r() * 900);
      if (r() < 0.25) d.blur = +(0.3 + r() * 0.8).toFixed(2);
      if (r() < 0.25) d.noise = 4 + Math.floor(r() * 16);
      if (r() < 0.2) d.rotate = +((r() - 0.5) * 1.6).toFixed(2);
      if (r() < 0.25) d.jpeg = +(0.45 + r() * 0.4).toFixed(2);
      if (r() < 0.15) d.contrast = [60 + Math.floor(r() * 40), 180 + Math.floor(r() * 50)];
      if (r() < 0.08) d.invert = true;
      if (r() < 0.2) d.gray = true;
      cases.push({ id: `card-${String(i + 1).padStart(3, '0')}`, matches, style, d, dims: { dpr: [1, 2, 3][Math.floor(r() * 3)] } });
    }
  }
  return cases;
}

const cases = buildCases().slice(0, Number(process.env.OCR_LIMIT || 1e9));
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const { server, url } = await startServer(process.env.OCR_APP || 'index.html');
const conc = Number(process.env.OCR_CONCURRENCY || 3);
const results = [];
let next = 0;

async function runOne(c) {
  const png = await screenshot(browser, pageHtml(c.matches, c.style), c.dims || {});
  const img = await degrade(browser, png, c.d);
  const ext = img.mime === 'image/jpeg' ? 'jpg' : 'png';
  const truth = truthOf(c.matches);
  fs.writeFileSync(path.join(OUT, `${c.id}.${ext}`), img.buffer);
  fs.writeFileSync(path.join(OUT, `${c.id}.truth.json`), JSON.stringify(truth, null, 1));
  const ctx = await newAppContext(browser, url);
  const page = await ctx.newPage();
  page.on('pageerror', e => console.error(`[${c.id}] pageerror`, e.message));
  await page.goto(url + '/');
  const res = await analyseInPage(page, img.buffer, img.mime, `${c.id}.${ext}`);
  await ctx.close();
  const rep = compare(res.records, truth);
  fs.writeFileSync(path.join(OUT, `${c.id}.result.json`), JSON.stringify({ report: rep, records: res.records, ocrText: res.ocrText }, null, 1));
  return { id: c.id, ms: res.ms, tiles: res.tiles, ...rep };
}

async function workerLoop() {
  while (next < cases.length) {
    const c = cases[next++];
    try {
      const r = await runOne(c);
      results.push(r);
      const ok = r.critical === 0;
      console.log(`${ok ? 'OK  ' : 'FOUT'} ${r.id.padEnd(28)} ${String(r.found).padStart(2)}/${r.expected} kaarten · juist ${r.correct} · voorstel ${r.suggested} · leeg ${r.missing} · fout ${r.wrong.length} · voorstel-fout ${r.suggestedWrong.length} · ${(r.ms / 1000).toFixed(0)}s`);
      if (!ok || process.env.OCR_VERBOSE) { for (const k of ['missingMatches', 'extraRecords', 'wrong', 'labelAsOpponent']) if (r[k].length) console.log(`     ${k}: ${r[k].slice(0, 12).join(' | ')}`); }
      if (r.suggestedWrong.length && process.env.OCR_VERBOSE) console.log(`     suggestedWrong: ${r.suggestedWrong.slice(0, 8).join(' | ')}`);
    } catch (e) {
      results.push({ id: c.id, error: String(e && e.stack || e), critical: 1 });
      console.log(`ERR  ${c.id}: ${e && e.message}`);
    }
  }
}
await Promise.all(Array.from({ length: Math.min(conc, cases.length) }, workerLoop));
await browser.close(); server.close();

const sum = k => results.reduce((s, r) => s + (Array.isArray(r[k]) ? r[k].length : (r[k] || 0)), 0);
const summary = {
  datum: new Date().toISOString(), sets, afbeeldingen: results.length,
  afbeeldingenZonderKritiekeFout: results.filter(r => r.critical === 0).length,
  verwachteWedstrijden: sum('expected'), gevondenRecords: sum('found'), ontbrekendeWedstrijden: sum('missingMatches'), extraRecords: sum('extraRecords'),
  veldenJuist: sum('correct'), veldenAlsVoorstel: sum('suggested'), veldenLeeg: sum('missing'), veldenFout: sum('wrong'), voorstellenFout: sum('suggestedWrong'), labelAlsTegenstander: sum('labelAsOpponent'),
  fouten: results.filter(r => r.error).map(r => r.id)
};
fs.writeFileSync(path.join(OUT, `summary-${sets.join('+')}.json`), JSON.stringify({ summary, results }, null, 1));
console.log('\nSAMENVATTING', JSON.stringify(summary, null, 1));
process.exit(summary.afbeeldingenZonderKritiekeFout === results.length ? 0 : 1);
