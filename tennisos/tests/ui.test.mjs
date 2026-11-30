// UI-test van het controlescherm (zonder OCR): laadt de app (los én gebundeld),
// controleert op JavaScript-fouten, en test dat er pas wordt opgeslagen na
// "Opslaan", dat onzekere velden leeg blijven tot "Gebruik", en dat
// correcties en vinkjes worden overgenomen.
import { chromium, startServer, newAppContext } from './harness.mjs';

let pass = 0, fail = 0; const failures = [];
const eq = (a, e, l) => { if (JSON.stringify(a) === JSON.stringify(e)) pass++; else { fail++; failures.push(`✗ ${l}\n    verwacht: ${JSON.stringify(e)}\n    gekregen: ${JSON.stringify(a)}`); } };

const sample = [
  { fields: { date: '2026-08-30', type: 'Enkel', opponent: 'Joel Schenkers', opponentRating: '7.4126', opponent2: '', opponent2Rating: '', partnerName: '', partnerRating: '', myRating: '6.9712', ratingChange: '-0.0850', postRating: '6.8862', score: '6-3, 2-6, 10-7', result: 'win', tournament: 'GTR GelaenBaek FRESHER TENNIS toernooi 2026', title: 'Tennis JE 17 t/m 18 · Finale', location: '' }, uncertain: {}, issues: [], excerpt: 'kaart 1', y: 100 },
  { fields: { date: '2026-08-30', type: 'Enkel', opponent: 'Stan Claassen', opponentRating: '7.4374', opponent2: '', opponent2Rating: '', partnerName: '', partnerRating: '', myRating: '7.0635', ratingChange: '', postRating: '', score: '', result: 'unknown', tournament: 'GTR', title: 'Halve finale', location: '' }, uncertain: { score: { suggestion: '6-0, 6-1', reason: 'Score in maar één scan gelezen; ter controle.' }, ratingChange: { suggestion: '0.0923', reason: 'Plus/min-teken niet gelezen.' } }, issues: ['test'], excerpt: 'kaart 2', y: 300 },
  { fields: { date: '', type: '', opponent: '', opponentRating: '', opponent2: '', opponent2Rating: '', partnerName: '', partnerRating: '', myRating: '7.1322', ratingChange: '-0.0687', postRating: '', score: '', result: 'unknown', tournament: '', title: '', location: '' }, uncertain: { opponent: { suggestion: 'Jesse Einig', reason: 'onzeker' } }, issues: ['Datum niet gevonden op deze kaart.'], excerpt: 'kaart 3', y: 500 }
];

const browser = await chromium.launch();
for (const app of ['index.html', 'dist/TennisOS_v27.html']) {
  const { server, url } = await startServer(app);
  const ctx = await newAppContext(browser, url);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(url + '/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  eq(errors, [], `${app}: geen JavaScript-fouten bij laden`);
  eq(await page.evaluate(() => typeof window.KNLTBParser.parseWords === 'function' && typeof window.TennisOSImport.analyseFile === 'function'), true, `${app}: parser en import geladen`);
  eq(await page.textContent('header h1'), 'TennisOS v27', `${app}: versielabel v27`);
  await page.click('[data-page=matches]');
  await page.evaluate(s => window.TennisOSImport.renderReview(document.getElementById('knltbReview'), s, { ownName: 'Xander Lacroix', existingMatches: [], onSave: window.TennisOSImport.saveRecords }), sample);
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('tennisos_v01') || '{"matches":[]}').matches);
  eq((await stored()).length, 0, `${app}: na herkennen nog niets opgeslagen`);
  eq(await page.locator('.kr-card').count(), 3, `${app}: drie kaarten in controlescherm`);
  eq(await page.inputValue('#kr-1-score'), '', `${app}: onzekere score staat niet ingevuld`);
  // Voorstel overnemen
  await page.click('.kr-use[data-rec="1"][data-field="score"]');
  eq(await page.inputValue('#kr-1-score'), '6-0, 6-1', `${app}: "Gebruik" vult het voorstel in`);
  eq(await page.inputValue('#kr-1-result'), 'win', `${app}: uitslag volgt uit overgenomen geldige score`);
  // Gebruiker corrigeert het teken zelf
  await page.fill('#kr-1-ratingChange', '-0.0923'); await page.dispatchEvent('#kr-1-ratingChange', 'change');
  eq(await page.inputValue('#kr-1-postRating'), '6.9712', `${app}: rating erna herberekend na correctie`);
  // Kaart 3 heeft geen datum: opslaan moet geweigerd worden zolang hij aan staat
  let dialog = null; page.once('dialog', d => { dialog = d.message(); d.accept(); });
  await page.click('#krSave');
  eq(!!dialog && /geen datum of tegenstander/.test(dialog), true, `${app}: opslaan geweigerd bij ontbrekende datum`);
  eq((await stored()).length, 0, `${app}: na weigering nog steeds niets opgeslagen`);
  await page.uncheck('[data-include="2"]');
  await page.click('#krSave');
  const saved = await stored();
  eq(saved.length, 2, `${app}: twee gekozen wedstrijden opgeslagen`);
  const stan = saved.find(m => m.opponent === 'Stan Claassen');
  eq([stan.score, stan.result, stan.ratingChange, stan.postRating], ['6-0, 6-1', 'win', '-0.0923', '6.9712'], `${app}: gecorrigeerde waarden opgeslagen`);
  eq(saved.every(m => !/Jesse/.test(m.opponent)), true, `${app}: uitgevinkte kaart niet opgeslagen`);
  eq(saved.find(m => m.opponent === 'Joel Schenkers').importStatus, 'Import volledig; door gebruiker bevestigd', `${app}: status volledig`);
  // Nogmaals importeren → als bestaand gemarkeerd en standaard uit
  await page.evaluate(s => window.TennisOSImport.renderReview(document.getElementById('knltbReview'), s, { ownName: 'Xander Lacroix', existingMatches: JSON.parse(localStorage.getItem('tennisos_v01')).matches, onSave: window.TennisOSImport.saveRecords }), sample);
  eq(await page.isChecked('[data-include="0"]'), false, `${app}: bestaande wedstrijd standaard niet opnieuw geselecteerd`);
  eq(await page.locator('.kr-badge', { hasText: 'staat al in TennisOS' }).count(), 2, `${app}: beide bestaande wedstrijden gemarkeerd`);
  // Wedstrijdlijst toont de opgeslagen wedstrijden
  eq(await page.locator('#matchesList .item').count(), 2, `${app}: wedstrijdlijst toont 2 wedstrijden`);
  // Mobiele breedte: geen horizontale scroll
  await page.setViewportSize({ width: 390, height: 844 });
  eq(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true, `${app}: geen horizontale scroll op 390 px breed`);
  eq(errors, [], `${app}: geen JavaScript-fouten tijdens de test`);
  await ctx.close(); server.close();
}
await browser.close();
console.log(failures.join('\n'));
console.log(`\nUI-tests: ${pass} geslaagd, ${fail} mislukt.`);
process.exit(fail ? 1 : 0);
