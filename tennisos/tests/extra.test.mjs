// Test van de extra's: opschonen (+ ongedaan maken), voorbereiding,
// ratingschatting, enkel/dubbel-statistieken en app-installatie (manifest/iconen).
import { chromium, startServer } from './harness.mjs';
import { FIXTURE17 } from './synth/cases.mjs';

let pass = 0, fail = 0; const failures = [];
const eq = (a, e, l) => { if (JSON.stringify(a) === JSON.stringify(e)) pass++; else { fail++; failures.push(`✗ ${l}\n    verwacht: ${JSON.stringify(e)}\n    gekregen: ${JSON.stringify(a)}`); } };
const ok = (v, l) => eq(!!v, true, l);

// De 17 profielwedstrijden als opgeslagen data + een paar bewust foute records.
const base = FIXTURE17.map(m => ({ date: m.date, opponent: m.opponent, type: 'Enkel', surface: 'Onbekend', score: m.result === 'unknown' ? '' : m.score, result: m.result, myRating: m.myRating, opponentRating: m.opponentRating, ratingChange: Number(m.ratingChange).toFixed(4), postRating: (Number(m.myRating) + Number(m.ratingChange)).toFixed(4), tournament: m.tournament, title: m.title, good: m.id === 14 ? 'Diep op de backhand' : '', improve: m.id === 14 ? 'Tweede service' : '', source: 'KNLTB-screenshot OCR (v27, door gebruiker gecontroleerd)' }));
const doubles = [
  { date: '2026-09-05', opponent: 'Tim Smit', opponent2: 'Sanne Kok', partnerName: 'Anna Bos', type: 'Dubbel', score: '4-6, 6-3, 10-8', result: 'win', myRating: '6.9000', opponentRating: '7.2000', opponent2Rating: '7.3000', partnerRating: '7.1000', ratingChange: '-0.0400', postRating: '6.8600' },
  { date: '2026-09-12', opponent: 'Joel Schenkers', opponent2: 'Tim Smit', partnerName: 'Anna Bos', type: 'Dubbel', score: '3-6, 4-6', result: 'loss', myRating: '6.8600', opponentRating: '7.3000', opponent2Rating: '7.2100', partnerRating: '7.0500', ratingChange: '0.0900', postRating: '6.9500' }
];
const bad = [
  { ...base[16], good: '', source: 'KNLTB-screenshot OCR' },                                            // dubbel (oude import, minder volledig)
  { date: '2026-08-29', opponent: 'Tennis JE 17 t/m 18', type: 'Enkel', score: '', result: 'unknown', source: 'KNLTB-screenshot OCR', importStatus: 'OCR-onvolledig; controle nodig', importMissingFields: ['score'] }, // label
  { date: '2026-07-01', opponent: 'Bram Visser', type: 'Enkel', score: '6-2, 6-3', result: 'loss', myRating: '6.9000', ratingChange: '0.0100', postRating: '6.9500' } // uitslag fout + rating erna fout
];
const matches = [...base, ...doubles, ...bad];

const { server, url } = await startServer();
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 } });
const page = await ctx.newPage();
const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(url + '/');
await page.evaluate(ms => { localStorage.clear(); localStorage.setItem('tennisos_v01', JSON.stringify({ matches: ms, trainings: [], goals: [], observations: [], notes: [], planner: [], tacticalPatterns: [], coachNotes: [] })); }, matches);
await page.reload();
eq(errors, [], 'geen JavaScript-fouten bij laden');

// ── opschonen ──
const issues = await page.evaluate(() => window.TennisOSExtra.findIssues(JSON.parse(localStorage.getItem('tennisos_v01')).matches).map(x => ({ i: x.index, kind: x.kind, sev: x.severity, action: x.action })));
const n = base.length + doubles.length;
ok(issues.some(x => x.i === n && x.kind === 'dubbel' && x.sev === 'fout'), 'dubbele wedstrijd gevonden (minder volledige oude import wordt verwijderd)');
eq(issues.some(x => x.i === 16 && x.kind === 'dubbel'), false, 'meest volledige versie van het duplicaat blijft staan');
ok(issues.some(x => x.i === n + 1 && x.kind === 'label' && x.sev === 'fout'), '"Tennis JE 17 t/m 18" als tegenstander gevonden');
ok(issues.some(x => x.i === n + 2 && x.kind === 'uitslag' && x.action === 'herstel-uitslag'), 'uitslag die niet bij de score past gevonden');
ok(issues.some(x => x.i === n + 2 && x.kind === 'rating'), 'rating erna ≠ vooraf + verandering gevonden');
eq(issues.filter(x => x.i < base.length && x.i !== 16).length, 0, 'geen valse meldingen bij de 17 juiste wedstrijden');
await page.click('[data-page=matches]');
await page.click('#toScan');
const checked = await page.locator('#toCleanup [data-issue]:checked').count();
ok(checked >= 3, 'foute punten standaard aangevinkt');
page.once('dialog', d => d.accept());
await page.click('#toApply');
const after = await page.evaluate(() => JSON.parse(localStorage.getItem('tennisos_v01')).matches);
eq(after.length, matches.length - 2, 'na opschonen: duplicaat en label verwijderd');
const bram = after.find(m => m.opponent === 'Bram Visser');
eq([bram.result, bram.postRating], ['win', '6.9500'], 'uitslag hersteld; rating erna onaangeroerd (die correctie was geel en niet aangevinkt)');
ok(await page.locator('#toUndo').count(), 'knop ongedaan maken zichtbaar');
page.once('dialog', d => d.accept());
await page.click('#toUndo');
eq((await page.evaluate(() => JSON.parse(localStorage.getItem('tennisos_v01')).matches)).length, matches.length, 'ongedaan maken zet alles terug');
// Daarna opnieuw schoonmaken voor de rest van de test
await page.click('#toScan'); page.once('dialog', d => d.accept()); await page.click('#toApply');

// ── voorbereiding ──
await page.click('[data-page=prep]');
await page.fill('#prepName', 'Joel Schenkers');
const prepText = await page.textContent('#prepResult');
ok(/1W – 2V/.test(prepText), 'voorbereiding: tegen Joel Schenkers 1 winst, 2 verlies (enkel + dubbel)');
ok(/3 ontmoeting/.test(prepText), 'voorbereiding: 3 ontmoetingen');
ok(/Tweede service/.test(prepText), 'voorbereiding: eigen wedstrijdnotities zichtbaar');
ok(/7,3000/.test(prepText), 'voorbereiding: laatst bekende rating (uit dubbel van 12-9)');
ok(/Bij winst/.test(prepText) && /Bij verlies/.test(prepText), 'ratingschatting voor winst en verlies getoond');
const prof = await page.evaluate(() => window.TennisOSExtra.opponentProfile(JSON.parse(localStorage.getItem('tennisos_v01')).matches, 'anna bos'));
eq([prof.opponent.length, prof.partner.length], [0, 2], 'partner wordt herkend als partner, niet als tegenstander');
const players = await page.evaluate(() => window.TennisOSExtra.knownPlayers(JSON.parse(localStorage.getItem('tennisos_v01')).matches));
ok(players.includes('Sanne Kok') && players.includes('Anna Bos') && !players.some(p => /Tennis JE/.test(p)), 'namenlijst bevat partners en 2e tegenstanders, geen labels');

// ── ratingschatting ──
const fc = await page.evaluate(() => window.TennisOSExtra.forecast(JSON.parse(localStorage.getItem('tennisos_v01')).matches, 'Enkel', 6.8862, 7.4126));
ok(fc.win.estimate < 0, `schatting: winst verlaagt (= verbetert) je rating (${fc.win.estimate?.toFixed(4)})`);
eq([fc.win.n, fc.loss.n], [4, 1], 'schatting gebruikt alleen enkelwedstrijden met uitslag en ratings');
eq(fc.loss.estimate, undefined, 'maar 1 verliespartij: geen schijnzekere schatting');
const fc2 = await page.evaluate(() => window.TennisOSExtra.forecast(JSON.parse(localStorage.getItem('tennisos_v01')).matches, 'Dubbel', 6.95, 7.2));
eq([fc2.win.n, fc2.loss.n], [1, 1], 'dubbel apart: 1 winst, 1 verlies');
const fit = await page.evaluate(() => window.TennisOSExtra.fit([{ x: 0, y: 1 }, { x: 1, y: 3 }, { x: 2, y: 5 }, { x: 3, y: 7 }]));
ok(Math.abs(fit.a - 1) < 1e-9 && Math.abs(fit.b - 2) < 1e-9 && fit.sd < 1e-9, 'regressie rekent exact op een rechte lijn');

// ── enkel/dubbel ──
await page.click('[data-page=stats]');
const ts = await page.evaluate(() => window.TennisOSExtra.typeStats(JSON.parse(localStorage.getItem('tennisos_v01')).matches));
eq([ts.Enkel.matches, ts.Enkel.wins, ts.Enkel.losses, ts.Dubbel.matches, ts.Dubbel.wins, ts.Dubbel.losses], [18, 5, 1, 2, 1, 1], 'aantallen en winst/verlies per type');
eq(ts.Dubbel.rating && ts.Dubbel.rating.value, 6.95, 'huidige dubbelrating = rating na laatste dubbel');
eq(ts.Enkel.rating && ts.Enkel.rating.value, 6.8862, 'huidige enkelrating = rating na laatste enkel');
eq([ts.Enkel.deciders, ts.Enkel.deciderWins], [2, 1], 'beslissende supertiebreaks in enkel: 1 van 2 gewonnen');
ok(/Enkel/.test(await page.textContent('#typeStats')) && /Dubbel/.test(await page.textContent('#typeStats')), 'statistiekenpagina toont enkel en dubbel');

// ── app-installatie ──
const mf = await (await page.request.get(url + '/manifest.webmanifest')).json();
eq([mf.name, mf.display, mf.icons.length], ['TennisOS', 'standalone', 3], 'manifest geldig');
for (const ic of [...mf.icons.map(i => i.src), 'icons/apple-touch-icon.png', 'sw.js']) eq((await page.request.get(`${url}/${ic}`)).status(), 200, `bestand bereikbaar: ${ic}`);
eq(await page.getAttribute('link[rel=apple-touch-icon]', 'href'), 'icons/apple-touch-icon.png', 'iPhone-icoon gekoppeld');

// ── mobiel ──
await page.setViewportSize({ width: 390, height: 844 });
for (const p of ['prep', 'stats', 'matches']) { await page.click(`[data-page=${p}]`); eq(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true, `geen horizontale scroll op 390 px: ${p}`); }
eq(errors, [], 'geen JavaScript-fouten tijdens de test');
await browser.close(); server.close();
console.log(failures.join('\n'));
console.log(`\nExtra-tests: ${pass} geslaagd, ${fail} mislukt.`);
process.exit(fail ? 1 : 0);
