// Rendert synthetische, KNLTB-achtige profielscreenshots met Chromium.
// Geen echte MijnKNLTB-opmaak: een eigen benadering van de kaartindeling
// (toernooi, categorie/ronde, twee spelersrijen met setkolommen, datumregel).
import { OWN } from './cases.mjs';

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const comma = v => String(v).replace('.', ',');
const WD = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
const MON = ['jan.', 'feb.', 'mrt.', 'apr.', 'mei', 'jun.', 'jul.', 'aug.', 'sep.', 'okt.', 'nov.', 'dec.'];

function dateText(iso, style) {
  const [y, m, d] = iso.split('-').map(Number);
  const wd = WD[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  if (style === 'words') return `${wd} ${d} ${MON[m - 1]} ${y}`;
  if (style === 'padded') return `${wd} ${String(d).padStart(2, '0')}-${String(m).padStart(2, '0')}-${y}`;
  return `${wd} ${d}-${m}-${y}`;
}

function pairsOf(score) { return score ? score.split(',').map(s => s.trim().split('-').map(Number)) : []; }

function playerBlock(names, scores, opts) {
  // names: [[name, rating], …]; scores: array of numbers for this side
  const cells = opts.open ? `<div class="open">Open</div>` : scores.map(n => `<span class="sc">${n}</span>`).join('');
  const nameHtml = names.map(([n, r]) => `<div class="pl">${esc(n)} <span class="rt">(${comma(r)})</span></div>`).join('');
  return `<div class="side${names.length > 1 ? ' dbl' : ''}${opts.alignTop ? ' top' : ''}"><div class="names">${nameHtml}</div><div class="cells">${cells}</div></div>`;
}

export function cardHtml(m, style) {
  const pairs = pairsOf(m.score);
  const ownSide = m.type === 'Dubbel' ? [[OWN, m.myRating], [m.partnerName, m.partnerRating]] : [[OWN, m.myRating]];
  const oppSide = m.type === 'Dubbel' ? [[m.opponent, m.opponentRating], [m.opponent2, m.opponent2Rating]] : [[m.opponent, m.opponentRating]];
  const cols = m.mode === 'cols' || m.mode === 'team-cols';
  const ownScores = cols ? pairs.map(p => p[0]) : [], oppScores = cols ? pairs.map(p => p[1]) : [];
  const o = { open: m.mode === 'open' || m.mode === 'team', alignTop: m.stacked };
  if (m.mode === 'team') o.open = false;
  const own = playerBlock(ownSide, ownScores, { ...o, open: m.mode === 'open' && false }), opp = playerBlock(oppSide, oppScores, { ...o, open: m.mode === 'open' });
  const sides = m.ownTop ? own + opp : opp + own;
  // Bovenste speler eerst in een losse scoreregel.
  const topPairs = m.ownTop ? pairs : pairs.map(([a, b]) => [b, a]);
  let scoreLine = '';
  if (m.mode === 'scoreline') scoreLine = `<div class="sline">${topPairs.map(([a, b]) => `${a}-${b}`).join(', ')}</div>`;
  if (m.mode === 'multiline') { const parts = topPairs.map(([a, b]) => `${a}-${b}`); scoreLine = `<div class="sline">${parts.slice(0, -1).join(', ')},</div><div class="sline">${parts.slice(-1)}</div>`; }
  const team = m.mode === 'team' ? `<div class="teamrow"><span>BRZ 1</span><span class="ts">4 - 2</span><span>Rapid 2</span></div>` : '';
  const change = Number(m.ratingChange);
  const changeText = change < 0 ? `-${comma(Math.abs(change).toFixed(4))}` : `${m.unsignedPlus ? '' : '+'}${comma(change.toFixed(4))}`;
  const dateRow = `<div class="foot"><span>${dateText(m.date, style.dateStyle)}</span><span class="dur">1u ${10 + (m.id * 7) % 50}m</span><span class="chg ${change < 0 ? 'neg' : 'pos'}">${changeText}</span></div>`;
  const head = `<div class="tn">${esc(m.tournament)}</div><div class="sub">${esc(m.title)}${m.location ? ' · ' + esc(m.location) : ''}</div>`;
  const body = `${team}<div class="players">${sides}</div>${scoreLine}`;
  return `<div class="card">${style.dateTop ? dateRow + head + body : head + body + dateRow}</div>`;
}

export function pageHtml(matches, style = {}) {
  const s = Object.assign({ font: 'Inter', size: 15, dark: false, lowContrast: false, dateStyle: 'dashed', dateTop: false, header: true }, style);
  const fg = s.dark ? '#f2f2f7' : (s.lowContrast ? '#8a8f98' : '#1c1c1e');
  const bg = s.dark ? '#000' : (s.lowContrast ? '#e9eaee' : '#f2f2f7');
  const card = s.dark ? '#1c1c1e' : (s.lowContrast ? '#f1f2f4' : '#fff');
  const muted = s.dark ? '#8e8e93' : (s.lowContrast ? '#a3a7ae' : '#6b6b70');
  const css = `*{box-sizing:border-box}body{margin:0;background:${bg};color:${fg};font:${s.size}px/1.35 '${s.font}',sans-serif;padding:12px}
  .hdr{padding:8px 4px 14px}.hdr h1{font-size:${s.size + 7}px;margin:0 0 4px}.hdr .r{color:${muted};font-size:${s.size - 2}px}
  .tabs{display:flex;gap:14px;font-size:${s.size - 2}px;color:${muted};margin:10px 0 6px}.tabs b{color:${fg}}
  .card{background:${card};border-radius:12px;padding:12px 14px;margin:0 0 ${s.gap ?? 12}px}
  .tn{font-weight:700}.sub{color:${muted};font-size:${s.size - 2}px;margin:2px 0 8px}
  .teamrow{display:flex;justify-content:space-between;color:${muted};font-size:${s.size - 2}px;margin:0 0 6px}
  .side{display:flex;justify-content:space-between;align-items:center;padding:3px 0}.side.top{align-items:flex-start}
  .cells{display:flex;gap:${s.cellGap ?? 14}px;font-variant-numeric:tabular-nums}.sc{min-width:14px;text-align:right}
  .rt{color:${muted}}.open{color:${muted};font-size:${s.size - 2}px}
  .sline{color:${fg};font-size:${s.size - 1}px;margin:2px 0}
  .foot{display:flex;gap:12px;color:${muted};font-size:${s.size - 2}px;margin-top:8px}.foot .chg{margin-left:auto;font-weight:600}
  .chg.neg{color:${s.dark ? '#ff6b6b' : '#c0392b'}}.chg.pos{color:${s.dark ? '#5fd38d' : '#1e8449'}}`;
  const header = s.header ? `<div class="hdr"><h1>${OWN}</h1><div class="r">Huidige rating enkel (${comma(matches[0]?.myRating || '7.0000')}) · Startrating 7,2500 · Seizoen 2026</div><div class="tabs"><span>Overzicht</span><b>Toernooien</b><span>Competities</span><span>Meer</span></div><div class="r">Wedstrijden</div></div>` : '';
  return `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${header}${matches.map(m => cardHtml(m, s)).join('')}</body></html>`;
}

/** Bouw de verwachte uitkomst per wedstrijd. */
export function truthOf(matches) {
  return matches.map(m => ({
    date: m.date, type: m.type, opponent: m.opponent, opponentRating: m.opponentRating, myRating: m.myRating, ratingChange: Number(m.ratingChange).toFixed(4),
    partnerName: m.partnerName || '', partnerRating: m.partnerRating || '', opponent2: m.opponent2 || '', opponent2Rating: m.opponent2Rating || '',
    score: m.mode === 'open' || m.mode === 'team' ? '' : m.score,
    // Een losse scoreregel heeft een onzeker perspectief: de juiste uitkomst
    // is dan een voorstel, geen zekere waarde.
    scoreMode: m.mode,
    result: m.mode === 'open' || m.mode === 'team' ? 'unknown' : m.result,
    tournament: m.tournament, title: m.title
  }));
}

export async function screenshot(browser, html, { width = 390, dpr = 3 } = {}) {
  const page = await browser.newPage({ viewport: { width, height: 800 }, deviceScaleFactor: dpr });
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const buf = await page.screenshot({ fullPage: true, type: 'png' });
  await page.close();
  return buf;
}

/** Beelddegradaties: schaal, blur, contrast, ruis, rotatie, inversie, JPEG. */
export async function degrade(browser, png, d = {}) {
  if (!Object.keys(d).length) return { buffer: png, mime: 'image/png' };
  const page = await browser.newPage();
  const dataUrl = 'data:image/png;base64,' + png.toString('base64');
  const out = await page.evaluate(async ({ dataUrl, d }) => {
    const img = new Image(); img.src = dataUrl; await img.decode();
    const scale = d.width ? d.width / img.width : 1;
    const w = Math.round(img.width * scale), h = Math.round(img.height * scale);
    const rad = (d.rotate || 0) * Math.PI / 180;
    const W = Math.round(Math.abs(w * Math.cos(rad)) + Math.abs(h * Math.sin(rad))), H = Math.round(Math.abs(w * Math.sin(rad)) + Math.abs(h * Math.cos(rad)));
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    ctx.fillStyle = d.invert ? '#000' : '#f2f2f7'; ctx.fillRect(0, 0, W, H);
    if (d.blur) ctx.filter = `blur(${d.blur}px)`;
    ctx.translate(W / 2, H / 2); ctx.rotate(rad); ctx.drawImage(img, -w / 2, -h / 2, w, h); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.filter = 'none';
    const f = ctx.getImageData(0, 0, W, H), p = f.data;
    let seed = 12345; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    for (let i = 0; i < p.length; i += 4) {
      for (let k = 0; k < 3; k++) {
        let v = p[i + k];
        if (d.gray) v = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];
        if (d.contrast) v = d.contrast[0] + (v / 255) * (d.contrast[1] - d.contrast[0]);
        if (d.noise) v += (rnd() + rnd() + rnd() - 1.5) * d.noise * 2;
        if (d.invert) v = 255 - v;
        p[i + k] = v;
      }
    }
    ctx.putImageData(f, 0, 0);
    const type = d.jpeg ? 'image/jpeg' : 'image/png';
    return { url: c.toDataURL(type, d.jpeg || undefined), type };
  }, { dataUrl, d });
  await page.close();
  return { buffer: Buffer.from(out.url.split(',')[1], 'base64'), mime: out.type };
}
