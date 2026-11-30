// Synthetische testgevallen. LET OP: dit zijn zelf gegenereerde, KNLTB-achtige
// kaarten; geen echte MijnKNLTB-screenshots. De echte layout kan afwijken.

export const OWN = 'Xander Lacroix';

// De 17 profielregels uit het overdrachtsdocument (chronologisch).
export const FIXTURE17 = [
  ['2026-04-06', 'Nils van Mansum', '7.0724', '7.9252', '-0.0479', '', 'unknown', 'KNLTB voorjaar Tennis 2026', 'Zondag - 2e klasse - Afdeling 34 · Ronde 1 · HE3', 'team'],
  ['2026-04-12', 'Mauro Joosten', '7.0245', '7.5302', '-0.0782', '', 'unknown', 'KNLTB voorjaar Tennis 2026', 'Zondag - 2e klasse - Afdeling 34 · Ronde 2 · HE2', 'team'],
  ['2026-04-19', 'Mats Willems', '6.9463', '7.6523', '-0.0595', '', 'unknown', 'KNLTB voorjaar Tennis 2026', 'Junioren 11 t/m 14 jaar · Ronde 3 · E1', 'team'],
  ['2026-05-10', 'Luuk Rust', '6.8868', '9.0116', '-0.0056', '', 'unknown', 'KNLTB voorjaar Tennis 2026', 'Zondag - 2e klasse - Afdeling 34 · Ronde 4 · HE4', 'team'],
  ['2026-05-17', 'Lucas Essers', '6.8812', '8.2343', '-0.0215', '', 'unknown', 'KNLTB voorjaar Tennis 2026', 'Zondag - 2e klasse - Afdeling 34 · Ronde 5 · HE3', 'team'],
  ['2026-05-25', 'Zef van den Bosch', '6.8597', '7.3295', '-0.0819', '', 'unknown', 'KNLTB voorjaar Tennis 2026', 'Zondag - 2e klasse - Afdeling 34 · Ronde 6 · HE3', 'team'],
  ['2026-05-31', 'Yord Smeets', '6.7778', '6.9379', '0.1574', '', 'unknown', 'KNLTB voorjaar Tennis 2026', 'Zondag - 2e klasse - Afdeling 34 · Ronde 7 · HE3', 'team'],
  ['2026-06-06', 'Simon Swarts', '6.9352', '8.0607', '-0.0313', '', 'unknown', 'Tappes Aope Junioren + Groen', 'Tennis JE 13 t/m 14 · Ronde 1', 'open'],
  ['2026-06-06', 'Thibald Adriaensen', '6.9039', '7.6972', '-0.0524', '', 'unknown', 'Tappes Aope Junioren + Groen', 'Tennis JE 13 t/m 14 · Ronde 2', 'open'],
  ['2026-06-06', 'Ezra Kurbegovic', '6.8515', '8.4462', '-0.0142', '', 'unknown', 'Tappes Aope Junioren + Groen', 'Tennis JE 13 t/m 14 · Ronde 3', 'open'],
  ['2026-06-07', 'Jesse Einig', '6.8373', '7.7463', '-0.0440', '', 'unknown', 'Tappes Aope Junioren + Groen', 'Tennis JE 13 t/m 14 · Kwartfinale', 'open'],
  ['2026-06-07', 'Laurens Vanhout', '6.7933', '6.7453', '0.1315', '3-5, 2-4', 'unknown', 'Tappes Aope Junioren + Groen', 'Tennis JE 13 t/m 14 · Halve finale', 'cols'],
  ['2026-08-23', 'Luca de Ponti', '6.9248', '8.4060', '-0.0173', '6-0, 6-0', 'win', 'GTR GelaenBaek FRESHER TENNIS toernooi 2026', 'Tennis JE 17 t/m 18 · Groep A · Ronde 1', 'cols'],
  ['2026-08-26', 'Joel Schenkers', '6.9075', '7.7275', '0.2247', '1-6, 6-3, 10-12', 'loss', 'GTR GelaenBaek FRESHER TENNIS toernooi 2026', 'Tennis JE 17 t/m 18 · Groep A · Ronde 3', 'cols'],
  ['2026-08-29', 'Jesse Einig', '7.1322', '7.7351', '-0.0687', '6-0, 6-1', 'win', 'GTR GelaenBaek FRESHER TENNIS toernooi 2026', 'Tennis JE 17 t/m 18 · Kwartfinale', 'cols'],
  ['2026-08-30', 'Stan Claassen', '7.0635', '7.4374', '-0.0923', '6-0, 6-1', 'win', 'GTR GelaenBaek FRESHER TENNIS toernooi 2026', 'Tennis JE 17 t/m 18 · Halve finale', 'cols'],
  ['2026-08-30', 'Joel Schenkers', '6.9712', '7.4126', '-0.0850', '6-3, 2-6, 10-7', 'win', 'GTR GelaenBaek FRESHER TENNIS toernooi 2026', 'Tennis JE 17 t/m 18 · Finale', 'cols']
].map(([date, opponent, myRating, opponentRating, ratingChange, score, result, tournament, title, mode], i) => ({
  id: i + 1, date, opponent, myRating, opponentRating, ratingChange, score, result, tournament, title, mode, type: 'Enkel',
  ownTop: [false, true, true, false, true, false, true, true, false, true, false, true, true, false, true, true, false][i]
}));

// ───────── willekeurige wedstrijden ─────────
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const FIRST = ['Daan', 'Sem', 'Lucas', 'Milan', 'Levi', 'Luuk', 'Bram', 'Thijs', 'Jesse', 'Ruben', 'Stijn', 'Tim', 'Noah', 'Finn', 'Joep', 'Teun', 'Mees', 'Siem', 'Jens', 'Gijs', 'Ilias', 'Mohamed', 'Kian', 'Olivier', 'Wout', 'Tygo', 'Pepijn', 'Joris', 'Hidde', 'Floris', 'Emma', 'Julia', 'Sophie', 'Anna', 'Lotte', 'Noor', 'Fleur', 'Sanne'];
const LAST = ['de Vries', 'Jansen', 'van den Berg', 'Bakker', 'Visser', 'Smit', 'Meijer', 'de Boer', 'Mulder', 'de Groot', 'Bos', 'Vos', 'Peters', 'Hendriks', 'van Leeuwen', 'Dekker', 'Brouwer', 'de Wit', 'Dijkstra', 'Smits', 'de Graaf', 'van der Meer', 'van der Linden', 'Kok', 'Jacobs', 'de Haan', 'Vermeulen', 'van den Heuvel', 'van der Veen', 'van Dijk', 'Schouten', 'Willems', 'Hoekstra', 'Maas', 'Verhoeven', 'Koster', 'Prins', 'Kuipers', "van 't Hof", 'Claessens', 'Ramaekers', 'Lemmens'];
const TOURNAMENTS = ['Open Kampioenschappen Heerlen 2026', 'LTC Rapid Zomertoernooi 2026', 'TC Margraten Jeugdtoernooi', 'Sittardse Tennisdagen 2026', 'Kerkrade Open 2026', 'GTR GelaenBaek FRESHER TENNIS toernooi 2026', 'TV De Burght Najaarstoernooi'];
const CATS = ['Tennis JE 17 t/m 18', 'Tennis JE 15 t/m 16', 'HE 7', 'HE 6', 'Jongens 14 t/m 16 jaar'];
const ROUNDS = ['Ronde 1', 'Ronde 2', 'Achtste finale', 'Kwartfinale', 'Halve finale', 'Finale', 'Groep B · Ronde 2', 'Poule A'];

function randomSet(r, winner) {
  const opts = [[6, 0], [6, 1], [6, 2], [6, 3], [6, 4], [7, 5], [7, 6]];
  const [a, b] = opts[Math.floor(r() * opts.length)];
  return winner ? [a, b] : [b, a];
}
export function randomScore(r) {
  const x = r();
  const iWin = r() < 0.55;
  if (x < 0.55) return [randomSet(r, iWin), randomSet(r, iWin)];
  const tbHi = r() < 0.8 ? 10 : 11 + Math.floor(r() * 4);
  const tbLo = tbHi === 10 ? Math.floor(r() * 9) : tbHi - 2;
  return [randomSet(r, iWin), randomSet(r, !iWin), iWin ? [tbHi, tbLo] : [tbLo, tbHi]];
}
const fmt = pairs => pairs.map(([a, b]) => `${a}-${b}`).join(', ');
const resOf = pairs => { let w = 0, l = 0; for (const [a, b] of pairs) a > b ? w++ : l++; return w > l ? 'win' : 'loss'; };
const rating = r => (5.2 + r() * 3.8).toFixed(4);
const name = (r, used) => { for (;;) { const n = `${FIRST[Math.floor(r() * FIRST.length)]} ${LAST[Math.floor(r() * LAST.length)]}`; if (!used.has(n) && n !== OWN) { used.add(n); return n; } } };

/** Genereer n wedstrijden met een consistente ratingketen (nieuwste eerst teruggegeven). */
export function randomMatches(seed, n, mix = {}) {
  const r = rng(seed);
  const used = new Set();
  let my = 6.5 + r() * 1.5;
  let day = new Date(Date.UTC(2026, 2, 1));
  const out = [];
  for (let i = 0; i < n; i++) {
    day = new Date(day.getTime() + Math.floor(r() * 9) * 86400000);
    const date = day.toISOString().slice(0, 10);
    const doubles = r() < (mix.doubles ?? 0.2);
    const modeRoll = r();
    let mode = 'cols';
    if (modeRoll < (mix.open ?? 0.12)) mode = 'open';
    else if (modeRoll < (mix.open ?? 0.12) + (mix.scoreline ?? 0.12)) mode = 'scoreline';
    else if (modeRoll < (mix.open ?? 0.12) + (mix.scoreline ?? 0.12) + (mix.multiline ?? 0.06)) mode = 'multiline';
    const pairs = randomScore(r);
    const change = ((r() < 0.5 ? -1 : 1) * (0.0010 + r() * 0.2)).toFixed(4);
    const m = {
      id: i + 1, date, type: doubles ? 'Dubbel' : 'Enkel', myRating: my.toFixed(4), ratingChange: change,
      opponent: name(r, used), opponentRating: rating(r),
      tournament: TOURNAMENTS[Math.floor(r() * TOURNAMENTS.length)],
      title: `${CATS[Math.floor(r() * CATS.length)]} · ${ROUNDS[Math.floor(r() * ROUNDS.length)]}`,
      mode, ownTop: r() < 0.5,
      score: mode === 'open' ? '' : fmt(pairs), result: mode === 'open' ? 'unknown' : resOf(pairs),
      stacked: doubles && r() < 0.5, unsignedPlus: r() < 0.3
    };
    if (doubles) { m.partnerName = name(r, used); m.partnerRating = rating(r); m.opponent2 = name(r, used); m.opponent2Rating = rating(r); m.title = m.title.replace(/^[^·]+/, 'HD 7 '); }
    if (doubles) { m.myRatingDoubles = true; }
    out.push(m);
    my = Number((my + Number(change)).toFixed(4));
    if (my < 1.5) my = 3;
  }
  return out;
}
