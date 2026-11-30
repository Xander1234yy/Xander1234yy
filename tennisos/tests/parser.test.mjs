// Unittests voor knltb-parser.js met nagebootste OCR-woorden (tekst + bbox).
// Snel (geen OCR); de echte OCR wordt getest in tests/ocr-e2e.mjs.
import { createRequire } from 'node:module';
import { FIXTURE17 } from './synth/cases.mjs';
const require = createRequire(import.meta.url);
const P = require('../knltb-parser.js');

let pass = 0, fail = 0;
const failures = [];
function eq(actual, expected, label) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (ok) pass++; else { fail++; failures.push(`✗ ${label}\n    verwacht: ${JSON.stringify(expected)}\n    gekregen: ${JSON.stringify(actual)}`); }
}
const truthy = (v, label) => eq(!!v, true, label);

// ───────── nep-OCR ─────────
// lines: [[y, [[x, 'tekst'], …]], …] — elk woord krijgt een bbox (8 px per teken, 16 px hoog).
function words(lines, conf = 95) {
  const out = [];
  for (const [y, items] of lines) for (const [x, text] of items) {
    let cx = x;
    for (const w of text.split(' ')) { if (!w) { cx += 8; continue; } out.push({ text: w, x0: cx, x1: cx + w.length * 8, y0: y, y1: y + 16, conf }); cx += w.length * 8 + 8; }
  }
  return out;
}
function parse(lines, opts) { return P.finalize(P.mergeCandidates(P.parseWords(words(lines), opts).candidates)); }

/** Standaardkaart: kop, categorie, twee spelers met setkolommen, datumregel. */
function card(y0, { top = ['Joel Schenkers', '(7,4126)', '3 6 7'], bottom = ['Xander Lacroix', '(6,9712)', '6 2 10'], date = 'zo 30-8-2026', change = '-0,0850', head = 'GTR GelaenBaek FRESHER TENNIS toernooi 2026', sub = 'Tennis JE 17 t/m 18 · Finale', extra = [] } = {}) {
  const L = [[y0, [[10, head]]], [y0 + 22, [[10, sub]]]];
  let y = y0 + 50;
  for (const side of [top, bottom]) { L.push([y, [[10, `${side[0]} ${side[1]}`], [300, side[2] || '']]]); y += 26; }
  for (const e of extra) { L.push([y, e]); y += 22; }
  L.push([y + 6, [[10, `${date} 1u 23m`], [300, change]]]);
  return L;
}

// ───────── 1. scores en uitslagen ─────────
eq(P.resultFromScore('6-4 6-3'), 'win', 'twee sets met spatie');
eq(P.resultFromScore('6-4, 3-6, 10-8'), 'win', 'supertiebreak met komma');
eq(P.resultFromScore('1-6, 6-3, 10-12'), 'loss', 'supertiebreak boven 10 (10-12)');
eq(P.resultFromScore('7-6; 7-5'), 'win', 'puntkomma-scheiding');
eq(P.resultFromScore('3-5, 2-4'), 'unknown', 'onvolledige score → onbekend');
eq(P.resultFromScore('6-4, 6-4, 6-4'), 'unknown', 'derde set na 2-0 is onmogelijk');
eq(P.resultFromScore('6-5, 6-2'), 'unknown', '6-5 is geen geldige set');
eq(P.resultFromScore('10-9, 6-2'), 'unknown', 'tiebreak niet in eerste set');
eq(P.resultFromScore('6-3, 3-6, 11-10'), 'unknown', 'tiebreak 11-10 heeft geen 2 verschil');
eq(P.resultFromScore('Open'), 'unknown', '"Open" geeft geen uitslag');
eq(P.resultFromScore(''), 'unknown', 'lege score');
eq(P.interpretScore([{ digits: '6' }, { digits: '2' }, { digits: '10' }], [{ digits: '3' }, { digits: '6' }, { digits: '7' }]).pairs, [[6, 3], [2, 6], [10, 7]], 'losse kolommen met supertiebreak');
{ const x = P.interpretScore([{ digits: '6210' }], [{ digits: '367' }]); eq([x.status, x.pairs], ['split', [[6, 3], [2, 6], [10, 7]]], 'aan elkaar geplakte kolommen 6210/367: gesplitst, maar alleen als voorstel'); }
eq(P.interpretScore([{ digits: '7' }], [{ digits: '5' }]).status, 'none', 'één losse set wordt niet als score geaccepteerd');
eq(P.interpretScore([{ digits: '11' }], [{ digits: '66' }]).status === 'certain', false, '11 / 66 nooit een zekere stand');

// ───────── 2. de 17 profielregels via de parser (niet hardgecodeerd) ─────────
{
  const L = [[0, [[10, 'Xander Lacroix']]], [22, [[10, 'Huidige rating enkel (6,8862) · Startrating 7,2500']]], [44, [[10, 'Overzicht Toernooien Competities Meer']]]];
  let y = 90;
  const ordered = FIXTURE17.slice().reverse();
  for (const m of ordered) {
    const [d, mo, yr] = [Number(m.date.slice(8)), Number(m.date.slice(5, 7)), m.date.slice(0, 4)];
    const pairs = m.score ? m.score.split(',').map(s => s.trim().split('-')) : [];
    const own = ['Xander Lacroix', `(${m.myRating.replace('.', ',')})`, m.mode === 'cols' ? pairs.map(p => p[0]).join(' ') : ''];
    const opp = [m.opponent, `(${m.opponentRating.replace('.', ',')})`, m.mode === 'cols' ? pairs.map(p => p[1]).join(' ') : (m.mode === 'open' ? 'Open' : '')];
    const ch = Number(m.ratingChange);
    const extra = m.mode === 'team' ? [[[10, 'BRZ 1'], [150, '4-2'], [250, 'Rapid 2']]] : [];
    L.push(...card(y, { top: m.ownTop ? own : opp, bottom: m.ownTop ? opp : own, date: `zo ${d}-${mo}-${yr}`, change: (ch < 0 ? '-' : '+') + Math.abs(ch).toFixed(4).replace('.', ','), head: m.tournament, sub: m.title, extra }));
    y += 200;
  }
  const recs = parse(L);
  eq(recs.length, 17, 'fixture: exact 17 records');
  const byKey = new Map(recs.map(r => [`${r.fields.date}|${r.fields.opponent}`, r]));
  for (const m of FIXTURE17) {
    const r = byKey.get(`${m.date}|${m.opponent}`);
    truthy(r, `fixture ${m.id}: record ${m.date} ${m.opponent} aanwezig`);
    if (!r) continue;
    const f = r.fields;
    eq(f.myRating, m.myRating, `fixture ${m.id}: eigen rating`);
    eq(f.opponentRating, m.opponentRating, `fixture ${m.id}: rating tegenstander`);
    eq(f.ratingChange, Number(m.ratingChange).toFixed(4), `fixture ${m.id}: ratingverandering`);
    eq(f.postRating, (Number(m.myRating) + Number(m.ratingChange)).toFixed(4), `fixture ${m.id}: rating erna`);
    const partial = m.mode === 'cols' && m.result === 'unknown';
    eq(f.score, m.mode === 'cols' && !partial ? m.score : '', `fixture ${m.id}: score`);
    if (partial) eq(r.uncertain.score && r.uncertain.score.suggestion, m.score, `fixture ${m.id}: onvolledige score als voorstel`);
    eq(f.result, m.result, `fixture ${m.id}: uitslag`);
    eq(f.type, 'Enkel', `fixture ${m.id}: type`);
    eq(f.tournament, m.tournament, `fixture ${m.id}: toernooi`);
    eq(/brz|rapid|tennis|toernooi|knltb/i.test(f.opponent), false, `fixture ${m.id}: tegenstander is geen label`);
  }
  // Ratingketen: elke rating erna is de rating vooraf van de volgende wedstrijd.
  eq(recs.filter(r => r.chainConfirmed).length, 16, 'fixture: 16 schakels in de ratingketen bevestigd');
}

// ───────── 3. OCR-verwarring O/o ↔ 0, I/l/| ↔ 1 ─────────
{
  const r = parse(card(0, { top: ['Luca de Ponti', '(8,4060)', 'O o'], bottom: ['Xander Lacroix', '(6,9248)', '6 6'], date: 'zo 23-8-2O26', change: '-O,Ol73' }));
  eq(r.length, 1, 'O/0: één kaart');
  eq(r[0].fields.score, '6-0, 6-0', 'O en o in scorekolom gelezen als 0');
  eq(r[0].fields.date, '2026-08-23', 'O in jaartal gelezen als 0');
  eq(r[0].fields.ratingChange, '-0.0173', 'O en l in ratingverandering gelezen als 0 en 1');
  eq(r[0].fields.result, 'win', 'O/0: uitslag gewonnen');
}
{
  const r = parse(card(0, { top: ['Xander Lacroix', '(7,O635)', '6 6'], bottom: ['Stan Claassen', '(7,4374)', '0 |'], date: 'zo 3O-8-2026', change: '-0,0923' }));
  eq(r[0].fields.score, '6-0, 6-1', '| in scorekolom gelezen als 1');
  eq(r[0].fields.myRating, '7.0635', 'O in rating gelezen als 0');
  eq(r[0].fields.date, '2026-08-30', 'O in dag gelezen als 0');
}
{
  const r = parse(card(0, { top: ['Xander Lacroix', '(7,1322)', '6 6'], bottom: ['Jesse Einig', '(7,7351)', 'O l'], date: 'za 29-8-2026', change: '-0,0687' }));
  eq(r[0].fields.score, '6-0, 6-1', 'l in scorekolom gelezen als 1');
}
{
  const r = parse(card(0, { top: ['Xander Lacroix', '(71322)', '6 6'], bottom: ['Jesse Einig', '(7,7351)', '0 1'], date: 'za 29-8-2026', change: '-0,0687' }));
  eq(r[0].fields.myRating, '7.1322', 'rating zonder komma tussen haakjes hersteld: (71322) → 7.1322');
}
{
  // Kleine eerste letter door OCR
  const r = parse(card(0, { top: ['joel Schenkers', '(7,4126)', '3 6 7'] }));
  eq(r[0].fields.opponent, 'Joel Schenkers', 'naam met kleine eerste letter herkend en hersteld');
}

// ───────── 4. dicht op elkaar: naam+rating aaneen, datum en rating op één regel ─────────
{
  const L = [[0, [[10, 'GTR GelaenBaek FRESHER TENNIS toernooi 2026']]], [20, [[10, 'Tennis JE 17 t/m 18 · Finale']]],
    [40, [[10, 'Joel Schenkers(7,4126)'], [190, '3 6 7']]], [58, [[10, 'Xander Lacroix(6,9712)'], [190, '6 2 10']]], [76, [[10, 'zo 30-8-2026 1u 23m -0,0850']]]];
  const r = parse(L);
  eq(r.length, 1, 'dicht op elkaar: één kaart');
  eq([r[0].fields.opponent, r[0].fields.opponentRating, r[0].fields.myRating, r[0].fields.score, r[0].fields.date, r[0].fields.ratingChange], ['Joel Schenkers', '7.4126', '6.9712', '6-3, 2-6, 10-7', '2026-08-30', '-0.0850'], 'aaneengeplakte naam(rating), datum + duur + wijziging op één regel');
}
{
  // Naamwoorden mét tussenvoegsels en 't
  const r = parse(card(0, { top: ["Lucas van 't Hof", '(5,5223)', '6 5 10'], bottom: ['Xander Lacroix', '(6,3688)', '1 7 4'] }));
  eq(r[0].fields.opponent, "Lucas van 't Hof", "tussenvoegsel 't in naam");
  for (const n of ['Olivier van der Meer', 'Daan Park', 'Sem Plaats', 'Anna de Bos']) { const x = parse(card(0, { top: [n, '(7,2161)', '3 6 7'] })); eq(x[0].fields.opponent, n, `achternaam die ook een woord is: ${n}`); }
  eq(r[0].fields.score, '1-6, 7-5, 4-10', 'eigen perspectief: Xander onder, score omgedraaid t.o.v. bovenste rij');
  eq(r[0].fields.result, 'loss', 'verloren via supertiebreak');
}

// ───────── 5. scores op een aparte regel / over meerdere regels ─────────
{
  const r = parse(card(0, { top: ['Xander Lacroix', '(6,9712)', ''], bottom: ['Joel Schenkers', '(7,4126)', ''], extra: [[[10, '6-3, 2-6, 10-7']]] }));
  eq(r[0].fields.score, '', 'losse scoreregel wordt niet als zeker opgeslagen');
  eq(r[0].uncertain.score && r[0].uncertain.score.suggestion, '6-3, 2-6, 10-7', 'losse scoreregel wordt voorstel (jij boven)');
  eq(r[0].fields.result, 'unknown', 'losse scoreregel: uitslag niet automatisch');
}
{
  const r = parse(card(0, { top: ['Joel Schenkers', '(7,4126)', ''], bottom: ['Xander Lacroix', '(6,9712)', ''], extra: [[[10, '3-6, 6-2,']], [[[10, '7-10']]][0]] }));
  eq(r[0].uncertain.score && r[0].uncertain.score.suggestion, '6-3, 2-6, 10-7', 'score over twee regels, jij onder → omgedraaid voorstel');
}
{
  const r = parse(card(0, { top: ['Xander Lacroix', '(6,9712)', '6 4'], bottom: ['Joel Schenkers', '(7,4126)', '4 6'] }));
  eq(r[0].fields.score, '', '1-1 in sets zonder derde set: geen zekere score');
  eq(r[0].uncertain.score && r[0].uncertain.score.suggestion, '6-4, 4-6', '1-1 in sets: score als voorstel (mogelijk derde set gemist)');
  eq(r[0].fields.result, 'unknown', '1-1 in sets: uitslag onbekend');
}

// ───────── 6. labels nooit als tegenstander ─────────
for (const label of ['Tennis JE 17 t/m 18', 'GTR GelaenBaek', 'KNLTB voorjaar Tennis', 'BRZ 1', 'Rapid 2', 'Tappes Aope Junioren', 'Jongens 14 t/m 16 jaar', 'Halve finale', 'Groep A', 'Heren Enkel', 'TC Margraten', 'LTC Rapid']) {
  const r = parse(card(0, { top: [label, '(7,4126)', '3 6'], bottom: ['Xander Lacroix', '(6,9712)', '6 2'] }));
  eq(r.length ? (r[0].fields.opponent || (r[0].uncertain.opponent && r[0].uncertain.opponent.suggestion) || '') : '', '', `label "${label}" wordt geen tegenstander`);
}
{
  // Profielkop met eigen naam + rating zonder tegenstander is geen wedstrijd.
  const r = parse([[0, [[10, 'Xander Lacroix (6,8862)']]], [22, [[10, 'Startrating 7,2500 · Seizoen 2026']]], [44, [[10, 'Overzicht Toernooien Competities']]]]);
  eq(r.length, 0, 'profielkop levert geen wedstrijd op');
}
{
  // Teamuitslag naast clubnamen is geen individuele score
  const r = parse(card(0, { head: 'KNLTB voorjaar Tennis 2026', sub: 'Zondag - 2e klasse - Afdeling 34 · Ronde 1 · HE3', top: ['Nils van Mansum', '(7,9252)', ''], bottom: ['Xander Lacroix', '(7,0724)', ''], extra: [], date: 'ma 6-4-2026', change: '-0,0479' }).concat([[30, [[10, 'BRZ 1'], [150, '4-2'], [250, 'Rapid 2']]]]));
  eq([r[0].fields.score, r[0].uncertain.score ? 'voorstel' : ''], ['', ''], 'teamuitslag 4-2 naast clubnamen wordt geen score');
}

// ───────── 7. enkel en dubbel ─────────
{
  const L = [[0, [[10, 'Kerkrade Open 2026']]], [22, [[10, 'HD 7 · Achtste finale']]],
    [50, [[10, 'Xander Lacroix (6,6805)'], [300, '6 7']]], [70, [[10, 'Noah de Boer (7,6024)']]],
    [100, [[10, 'Siem Claessens (7,8725)'], [300, '0 5']]], [120, [[10, 'Noah Jansen (7,8002)']]],
    [150, [[10, 'di 3-3-2026 1u 31m'], [300, '-0,0863']]]];
  const r = parse(L);
  eq(r.length, 1, 'dubbel: één kaart');
  const f = r[0].fields;
  eq([f.type, f.partnerName, f.partnerRating, f.opponent, f.opponentRating, f.opponent2, f.opponent2Rating, f.score, f.result], ['Dubbel', 'Noah de Boer', '7.6024', 'Siem Claessens', '7.8725', 'Noah Jansen', '7.8002', '6-0, 7-5', 'win'], 'dubbel: partner, beide tegenstanders, score, uitslag');
}
{
  // Dubbel met beide namen van een team op één rij
  const L = [[0, [[10, 'Sittardse Tennisdagen 2026']]], [22, [[10, 'GD 8 · Finale']]],
    [50, [[10, 'Anna Bos (7,1000) / Xander Lacroix (6,9000)'], [420, '4 6 10']]],
    [76, [[10, 'Tim Smit (7,2000) / Sanne Kok (7,3000)'], [420, '6 3 8']]],
    [104, [[10, 'za 5-9-2026 1u 50m'], [420, '+0,0400']]]];
  const r = parse(L);
  const f = r[0].fields;
  eq([f.type, f.partnerName, f.opponent, f.opponent2, f.score, f.result], ['Dubbel', 'Anna Bos', 'Tim Smit', 'Sanne Kok', '4-6, 6-3, 10-8', 'win'], 'dubbel met teams per rij');
}
{
  // Drie spelers gelezen: indeling onzeker → niets als feit
  const L = [[0, [[10, 'Kerkrade Open 2026']]], [22, [[10, 'HD 7 · Finale']]], [50, [[10, 'Xander Lacroix (6,6805)'], [300, '6 7']]], [70, [[10, 'Noah de Boer (7,6024)']]], [100, [[10, 'Siem Claessens (7,8725)'], [300, '0 5']]], [150, [[10, 'di 3-3-2026 1u 31m'], [300, '-0,0863']]]];
  const r = parse(L);
  eq([r[0].fields.type, r[0].fields.opponent], ['', ''], 'drie spelers: type en tegenstander niet zeker ingevuld');
  truthy(r[0].uncertain.type, 'drie spelers: type als voorstel');
}

// ───────── 8. score alleen bij zekere koppeling ─────────
{
  // Scorecijfers precies tussen de twee spelers: niet toewijsbaar.
  const L = [[0, [[10, 'Kerkrade Open 2026']]], [22, [[10, 'HE 7 · Finale']]], [50, [[10, 'Xander Lacroix (6,6805)']]], [63, [[300, '6 4']]], [76, [[10, 'Tim Smit (7,2000)']]], [104, [[10, 'za 5-9-2026 1u 50m'], [300, '+0,0400']]]];
  const r = parse(L);
  eq(r[0].fields.score, '', 'scorecijfers midden tussen spelers worden niet gekoppeld');
}
{
  // Ambigue aaneengeplakte cijfers → voorstel, geen feit
  const r = parse(card(0, { top: ['Xander Lacroix', '(6,9712)', '6 7'], bottom: ['Joel Schenkers', '(7,4126)', '46'] }));
  eq(r[0].fields.score, '', 'ambigu "46" (4,6 of één getal) niet als zekere score');
}

// ───────── 9. lange screenshot: alle kaarten, gemiste datum ─────────
{
  let L = [];
  for (let i = 0; i < 25; i++) L = L.concat(card(i * 180, { top: ['Xander Lacroix', `(6,${String(9000 + i).padStart(4, '0')})`, '6 6'], bottom: [`Speler Nummer${String.fromCharCode(65 + i)}`, '(7,1111)', '1 2'], date: `zo ${1 + i}-7-2026` }));
  const r = parse(L);
  eq(r.length, 25, 'lange screenshot: 25 van 25 kaarten');
}
{
  // Datum van kaart 2 onleesbaar → twee kaarten, eentje zonder datum (niet de buurdatum!)
  const L = card(0, { date: 'zo 30-8-2026' }).concat(card(200, { top: ['Xander Lacroix', '(7,0635)', '6 6'], bottom: ['Stan Claassen', '(7,4374)', '0 1'], date: 'z@ ##-#-####', change: '' })).concat(card(400, { top: ['Xander Lacroix', '(7,1322)', '6 6'], bottom: ['Jesse Einig', '(7,7351)', '0 1'], date: 'za 29-8-2026', change: '-0,0687' }));
  const r = parse(L);
  eq(r.length, 3, 'onleesbare datum: kaart niet kwijt');
  const stan = r.find(x => x.fields.opponent === 'Stan Claassen');
  eq(stan && stan.fields.date, '', 'onleesbare datum wordt niet van de buurkaart overgenomen');
  eq(r.find(x => x.fields.opponent === 'Jesse Einig').fields.date, '2026-08-29', 'volgende kaart houdt eigen datum');
}
{
  // Datum boven de kaart in plaats van eronder
  const L = [];
  let y = 0;
  for (const [d, opp, rt] of [['30-8-2026', 'Joel Schenkers', '6,9712'], ['29-8-2026', 'Jesse Einig', '7,1322'], ['26-8-2026', 'Tim Smit', '6,9075']]) {
    L.push([y, [[10, `za ${d} 1u 20m`], [300, '-0,0100']]], [y + 20, [[10, 'GTR GelaenBaek FRESHER TENNIS toernooi 2026']]], [y + 40, [[10, 'Tennis JE 17 t/m 18 · Finale']]], [y + 66, [[10, `Xander Lacroix (${rt})`], [300, '6 6']]], [y + 90, [[10, `${opp} (7,4000)`], [300, '1 2']]]);
    y += 160;
  }
  const r = parse(L);
  eq(r.map(x => `${x.fields.date} ${x.fields.opponent}`), ['2026-08-30 Joel Schenkers', '2026-08-29 Jesse Einig', '2026-08-26 Tim Smit'], 'datum boven de kaart: juiste datum per kaart');
}

// ───────── 10. onzekerheden ─────────
{
  const r = parse(card(0, { change: '0,0850' }));
  eq(r[0].fields.ratingChange, '', 'ratingverandering zonder +/- niet als feit');
  eq(r[0].uncertain.ratingChange && r[0].uncertain.ratingChange.suggestion, '0.0850', 'ratingverandering zonder teken als voorstel');
}
{
  // Ratingketen lost ontbrekend plus/min op
  const L = card(0, { top: ['Xander Lacroix', '(6,9712)', '6 6'], bottom: ['Stan Claassen', '(7,4374)', '0 1'], date: 'zo 30-8-2026', change: '0,0850' })
    .concat(card(200, { top: ['Xander Lacroix', '(7,0562)', '6 6'], bottom: ['Jesse Einig', '(7,7351)', '0 1'], date: 'za 29-8-2026', change: '-0,0850' }));
  const r = parse(L);
  // 7.0562 - 0.0850 = 6.9712 → kaart 2 is bevestigd; kaart 1: 6.9712 ± 0.0850 = 7.0562 (bestaat) → teken +.
  eq(r[0].fields.ratingChange, '0.0850', 'ratingketen bepaalt het ontbrekende plusteken');
}
{
  // Verschillende passes die het oneens zijn → voorstel, geen feit
  const a = P.parseWords(words(card(0, { bottom: ['Xander Lacroix', '(6,9712)', '6 2 10'] })), { passId: 'a' }).candidates;
  const b = P.parseWords(words(card(0, { bottom: ['Xander Lacroix', '(6,9712)', '6 2 10'], top: ['Joel Schenkers', '(7,4126)', '3 5 7'] })), { passId: 'b' }).candidates;
  const m = P.finalize(P.mergeCandidates(a.concat(b)));
  eq(m[0].fields.score, '', 'passes oneens over score → geen zekere score');
  truthy(m[0].uncertain.score, 'passes oneens over score → voorstel met alternatieven');
}
{
  const r = parse(card(0, { top: ['Xander Lacroix', '(6,9712)', ''], bottom: ['Joel Schenkers', '(7,4126)', 'Open'] }));
  eq([r[0].fields.score, r[0].fields.result], ['', 'unknown'], '"Open": geen score en geen uitslag');
}
{
  const r = parse(card(0, { sub: 'Tennis JE 17 t/m 18 · Finale · W.O.' }));
  eq(r[0].fields.result, 'unknown', 'W.O.: uitslag niet automatisch');
  const r2 = parse(card(0, { date: 'wo 26-8-2026' }));
  eq(r2[0].fields.result, 'win', '"wo" (woensdag) is geen walkover');
}
{
  // Een andere eigen naam instellen
  const r = parse(card(0, { top: ['Joel Schenkers', '(7,4126)', '3 6 7'], bottom: ['Xander Lacroix', '(6,9712)', '6 2 10'] }), { ownName: 'Joel Schenkers' });
  eq([r[0].fields.opponent, r[0].fields.score, r[0].fields.result], ['Xander Lacroix', '3-6, 6-2, 7-10', 'loss'], 'eigen naam instelbaar: perspectief draait mee');
}
{
  // OCR-varianten van de eigen naam
  for (const v of ['Xander Lacroix', 'Xandcr Lacroix', 'Xander Lacrolx', 'XANDER LACROIX', 'xander lacroix']) eq(P.isOwnName(v, 'Xander Lacroix'), true, `eigen naam herkend: ${v}`);
  for (const v of ['Xander Peters', 'Alexander Lacroix-Smit', 'Sander Lacroux']) eq(P.isOwnName(v, 'Xander Lacroix'), false, `geen eigen naam: ${v}`);
}

console.log(failures.join('\n'));
console.log(`\nParser-unittests: ${pass} geslaagd, ${fail} mislukt (${pass + fail} controles).`);
process.exit(fail ? 1 : 0);
