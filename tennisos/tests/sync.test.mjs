// Test van de cloud-synchronisatie tegen een NAGEBOOTSTE Supabase-server
// (auth met e-mailcode + één rij per gebruiker met rijbeveiliging).
// Twee browsercontexten spelen "iPhone" en "MacBook".
import http from 'node:http';
import { chromium, startServer } from './harness.mjs';

let pass = 0, fail = 0; const failures = [];
const eq = (a, e, l) => { if (JSON.stringify(a) === JSON.stringify(e)) pass++; else { fail++; failures.push(`✗ ${l}\n    verwacht: ${JSON.stringify(e)}\n    gekregen: ${JSON.stringify(a)}`); } };

// ── nep-Supabase ──
const users = new Map(), tokens = new Map(), rows = new Map(); let sent = [];
let failNext = 0;
const fake = http.createServer(async (req, res) => {
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET,POST,PATCH,OPTIONS' };
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
  let body = ''; for await (const c of req) body += c; const j = body ? JSON.parse(body) : {};
  const send = (code, obj) => { res.writeHead(code, { ...cors, 'content-type': 'application/json' }); res.end(JSON.stringify(obj)); };
  if (req.headers.apikey !== 'pk_test') return send(401, { message: 'geen apikey' });
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/auth/v1/otp') { if (!users.has(j.email)) users.set(j.email, 'uid-' + users.size); sent.push(j.email); return send(200, {}); }
  const issue = email => { const t = 'tok-' + Math.random().toString(36).slice(2), r = 'ref-' + Math.random().toString(36).slice(2); tokens.set(t, users.get(email)); tokens.set(r, users.get(email)); return send(200, { access_token: t, refresh_token: r, expires_in: 3600, user: { id: users.get(email), email } }); };
  if (u.pathname === '/auth/v1/verify') { if (j.token !== '123456' || !users.has(j.email)) return send(403, { msg: 'Token has expired or is invalid' }); return issue(j.email); }
  if (u.pathname === '/auth/v1/token') { const uid = tokens.get(j.refresh_token); if (!uid) return send(400, { msg: 'invalid' }); const email = [...users].find(([, v]) => v === uid)[0]; return issue(email); }
  if (u.pathname === '/rest/v1/tennisos_data') {
    if (failNext > 0) { failNext--; return send(503, { message: 'tijdelijk niet beschikbaar' }); }
    const uid = tokens.get(String(req.headers.authorization || '').replace('Bearer ', ''));
    if (!uid) return send(401, { message: 'JWT' });
    if (req.method === 'GET') return send(200, rows.has(uid) ? [rows.get(uid)] : []);
    if (req.method === 'POST') { if (j.user_id !== uid) return send(403, { message: 'new row violates row-level security policy' }); const row = { data: j.data, updated_at: new Date(Date.now() + rows.size).toISOString(), device: j.device }; rows.set(uid, row); return send(201, [row]); }
  }
  send(404, {});
});
await new Promise(r => fake.listen(0, '127.0.0.1', r));
const CLOUD = { url: `http://127.0.0.1:${fake.address().port}`, key: 'pk_test' };

const { server, url } = await startServer();
const browser = await chromium.launch();
async function device(name, matches) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(c => { window.TENNISOS_CLOUD = c; }, CLOUD);
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  page.on('dialog', d => d.accept());
  await page.goto(url + '/');
  await page.evaluate(ms => { localStorage.setItem('tennisos_v01', JSON.stringify({ matches: ms, trainings: [], goals: [], observations: [], notes: [], planner: [], tacticalPatterns: [], coachNotes: [] })); }, matches);
  await page.reload();
  return { page, errors, name };
}
const stored = p => p.evaluate(() => JSON.parse(localStorage.getItem('tennisos_v01')).matches.map(m => `${m.date} ${m.opponent}`).sort());
const login = async (d, email, code = '123456') => { await d.page.fill('#cloudEmail', email); await d.page.click('#cloudSend'); await d.page.waitForSelector('#cloudVerify:not([hidden])'); await d.page.fill('#cloudCode', code); await d.page.click('#cloudVerify'); };
const waitSynced = async d => d.page.waitForFunction(() => { const m = JSON.parse(localStorage.getItem('tennisos_cloud_meta') || '{}'); return m.lastSync && !m.dirty; }, null, { timeout: 15000 });

const A = await device('iPhone', [{ date: '2026-08-30', opponent: 'Joel Schenkers', type: 'Enkel', result: 'win', score: '6-3, 2-6, 10-7' }]);
const B = await device('MacBook', [{ date: '2026-08-29', opponent: 'Jesse Einig', type: 'Enkel', result: 'win', score: '6-0, 6-1' }]);
eq(await A.page.textContent('#cloudPill'), '☁ alleen dit apparaat', 'zonder login: alleen dit apparaat');

// Verkeerde code
await login(A, 'xander@voorbeeld.nl', '000000');
await A.page.waitForFunction(() => /Inloggen mislukt/.test(document.getElementById('cloudStatus').textContent));
eq(rows.size, 0, 'verkeerde code: niets in de cloud');
// Juiste code
await A.page.fill('#cloudCode', '123456'); await A.page.click('#cloudVerify'); await waitSynced(A);
eq(rows.size, 1, 'na login staat de data van apparaat 1 in de cloud');
await login(B, 'xander@voorbeeld.nl'); await waitSynced(B);
eq(await stored(B.page), ['2026-08-29 Jesse Einig', '2026-08-30 Joel Schenkers'], 'tweede apparaat: lokale en cloudgegevens samengevoegd');
await A.page.evaluate(() => window.TennisOSSync.sync('test')); await waitSynced(A);
eq(await stored(A.page), ['2026-08-29 Jesse Einig', '2026-08-30 Joel Schenkers'], 'eerste apparaat haalt samengevoegde gegevens op');

// Wijziging op A → zichtbaar op B
await A.page.evaluate(() => { data.matches.unshift({ date: '2026-09-05', opponent: 'Tim Smit', type: 'Enkel', result: 'loss', score: '4-6, 3-6' }); persist(); });
await A.page.waitForFunction(() => !JSON.parse(localStorage.getItem('tennisos_cloud_meta') || '{}').dirty, null, { timeout: 15000 });
await B.page.evaluate(() => window.TennisOSSync.sync('test')); await waitSynced(B);
eq((await stored(B.page)).includes('2026-09-05 Tim Smit'), true, 'nieuwe wedstrijd op iPhone verschijnt op MacBook');
eq(await B.page.locator('#matchesList .item').count(), 3, 'wedstrijdlijst op MacBook bijgewerkt');

// Verwijderen op B → ook weg op A (geen conflict)
await B.page.evaluate(() => { data.matches = data.matches.filter(m => m.opponent !== 'Jesse Einig'); persist(); });
await B.page.waitForFunction(() => !JSON.parse(localStorage.getItem('tennisos_cloud_meta') || '{}').dirty, null, { timeout: 15000 });
await A.page.evaluate(() => window.TennisOSSync.sync('test')); await waitSynced(A);
eq((await stored(A.page)).includes('2026-08-29 Jesse Einig'), false, 'verwijdering op het ene apparaat geldt ook op het andere');

// Server tijdelijk weg → wijziging blijft lokaal, wordt later verstuurd
failNext = 3;
await A.page.evaluate(() => { data.matches.unshift({ date: '2026-09-12', opponent: 'Bram Visser', type: 'Enkel', result: 'win', score: '6-1, 6-2' }); persist(); });
await A.page.waitForFunction(() => /mislukt/.test(document.getElementById('cloudStatus').textContent), null, { timeout: 15000 });
eq((await stored(A.page)).includes('2026-09-12 Bram Visser'), true, 'bij storing blijft de wedstrijd lokaal bewaard');
failNext = 0;
await A.page.evaluate(() => window.TennisOSSync.sync('test')); await waitSynced(A);
const uid = [...users.values()][0];
eq(rows.get(uid).data.matches.some(m => m.opponent === 'Bram Visser'), true, 'na herstel alsnog naar de cloud verstuurd');

// Ander account ziet niets van Xander
const C = await device('vreemde', []);
await login(C, 'iemand@anders.nl'); await C.page.waitForFunction(() => JSON.parse(localStorage.getItem('tennisos_cloud_session') || 'null'));
await C.page.evaluate(() => window.TennisOSSync.sync('test')); await C.page.waitForTimeout(500);
eq(await stored(C.page), [], 'ander account krijgt geen gegevens van Xander');

// Inloggen via de link in de e-mail (tokens in de URL)
{
  const D = await device('link', []);
  const t = 'tok-link', r = 'ref-link'; tokens.set(t, uid); tokens.set(r, uid);
  const payload = Buffer.from(JSON.stringify({ sub: uid, email: 'xander@voorbeeld.nl' })).toString('base64url');
  tokens.set(`h.${payload}.s`, uid);
  await D.page.goto(`${url}/?van=mail#access_token=h.${payload}.s&refresh_token=${r}&expires_in=3600&token_type=bearer&type=magiclink`);
  await D.page.evaluate(() => window.TennisOSSync.sync('test'));
  await D.page.waitForFunction(() => JSON.parse(localStorage.getItem('tennisos_v01') || '{"matches":[]}').matches.length > 0, null, { timeout: 15000 });
  eq((await stored(D.page)).includes('2026-09-12 Bram Visser'), true, 'inloggen via e-maillink haalt de cloudgegevens op');
  eq(await D.page.evaluate(() => location.hash), '', 'tokens worden direct uit de adresbalk verwijderd');
}
// Uitloggen laat lokale data staan
await A.page.click('#cloudLogout');
eq((await stored(A.page)).length > 0, true, 'uitloggen laat de gegevens op het apparaat staan');
eq(await A.page.textContent('#cloudPill'), '☁ alleen dit apparaat', 'na uitloggen: alleen dit apparaat');
eq([...A.errors, ...B.errors, ...C.errors], [], 'geen JavaScript-fouten');
await browser.close(); server.close(); fake.close();
console.log(failures.join('\n'));
console.log(`\nSync-tests (nagebootste Supabase): ${pass} geslaagd, ${fail} mislukt.`);
process.exit(fail ? 1 : 0);
