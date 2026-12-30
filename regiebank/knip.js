/* Knip: zoekt op een foto het hoofd (gezicht, haar, bril) en geeft de rand terug als punten [x, y] van 0 tot 1.
   Alles gebeurt op dit toestel; alleen het gratis hulpprogramma (MediaPipe, Apache 2.0) wordt één keer opgehaald. */
window.Knip = (() => {
  const LIB = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14', MODEL = 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite';
  let seg = null;
  const klaar = () => (seg = seg || (async () => {
    const V = await import(`${LIB}/vision_bundle.mjs`), F = await V.FilesetResolver.forVisionTasks(`${LIB}/wasm`);
    return V.ImageSegmenter.createFromOptions(F, { baseOptions: { modelAssetPath: MODEL, delegate: 'CPU' }, runningMode: 'IMAGE', outputConfidenceMasks: true, outputCategoryMask: false });
  })().catch((e) => { seg = null; throw e; }));
  const N = 512;
  /* vierkant uit de foto (x, y, z in fotopixels) → per punt: hoe zeker is dit gezicht, haar of iets anders (bril)? */
  async function kijk(img, X, Y, Z) {
    const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, N, N); g.imageSmoothingQuality = 'high';
    const iw = img.naturalWidth, ih = img.naturalHeight, x0 = Math.max(0, X), y0 = Math.max(0, Y), x1 = Math.min(iw, X + Z), y1 = Math.min(ih, Y + Z), k = N / Z; g.drawImage(img, x0, y0, x1 - x0, y1 - y0, (x0 - X) * k, (y0 - Y) * k, (x1 - x0) * k, (y1 - y0) * k);
    const r = (await klaar()).segment(c), m = r.confidenceMasks.map((q) => new Float32Array(q.getAsFloat32Array())), w = r.confidenceMasks[0].width; r.close?.(); return { m, w };
  }
  /* grootste aaneengesloten vlek waar ok(i) waar is */
  function vlek(w, ok) {
    const L = new Int32Array(w * w); let best = 0, bn = 0, id = 0; const st = [];
    for (let i = 0; i < w * w; i++) { if (L[i] || !ok(i)) continue; id++; let n = 0; st.push(i); L[i] = id; while (st.length) { const q = st.pop(), x = q % w; n++; for (const a of [x ? q - 1 : -1, x < w - 1 ? q + 1 : -1, q - w, q + w]) if (a >= 0 && a < w * w && !L[a] && ok(a)) { L[a] = id; st.push(a); } } if (n > bn) { bn = n; best = id; } }
    return { n: bn, is: (i) => L[i] === best && best > 0 };
  }
  const doos = (w, is) => { let a = w, b = w, c = -1, d = -1; for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) if (is(y * w + x)) { a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); d = Math.max(d, y); } return [a, b, c, d]; };
  async function hoofd(img) {
    const iw = img.naturalWidth, ih = img.naturalHeight; let Z = Math.max(iw, ih), X = (iw - Z) / 2, Y = (ih - Z) / 2, G = null, D = null;
    /* eerst grof waar het gezicht zit, dan nog een keer van dichtbij voor een nette rand */
    for (let ronde = 0; ronde < 3; ronde++) {
      G = await kijk(img, X, Y, Z); const f = vlek(G.w, (i) => G.m[3][i] > 0.5); if (f.n < G.w * G.w * 0.0008) return null; D = { f, b: doos(G.w, f.is) };
      if (ronde === 2) break; const [a, b, c, d] = D.b, s = Z / G.w, h = Math.max(c - a, d - b) * s, mx = X + (a + c) / 2 * s, my = Y + (b + d) / 2 * s; Z = h * 2.1; X = mx - Z / 2; Y = my - Z * 0.55;
    }
    const w = G.w, [a, , c, d] = D.b, bw = c - a, m = G.m, kin = d + 1;
    /* hoofd = gezicht + haar + bril, niet lager dan de kin en haar niet te ver opzij */
    const S = new Float32Array(w * w); for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (y > kin || x < a - bw * 0.45 || x > c + bw * 0.45) continue; S[i] = m[3][i] + m[1][i] + (x > a - 4 && x < c + 4 ? m[5][i] : 0); }
    /* rand zacht maken, zodat er geen trapjes of losse plukjes overblijven */
    const R = Math.max(2, Math.round(w * 0.009)), T = new Float32Array(w * w), U = new Float32Array(w * w);
    const waas = (A, B, sx, sy) => { for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { let q = 0, n = 0; for (let k = -R; k <= R; k++) { const e = x + k * sx, f = y + k * sy; if (e >= 0 && f >= 0 && e < w && f < w) { q += A[f * w + e]; n++; } } B[y * w + x] = q / n; } };
    waas(S, T, 1, 0); waas(T, U, 0, 1);
    const H = vlek(w, (i) => U[i] > 0.56); if (H.n < w * w * 0.02) return null;
    /* de buitenrand volgen (met de klok mee), gaatjes binnenin tellen niet */
    const is = (x, y) => x >= 0 && y >= 0 && x < w && y < w && H.is(y * w + x); let sx = -1, sy = -1; for (let i = 0; i < w * w; i++) if (H.is(i)) { sx = i % w; sy = (i / w) | 0; break; }
    const DR = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]], P = []; let x = sx, y = sy, r = 0;
    for (let n = 0; n < w * 12; n++) { P.push([x, y]); let v = false; for (let k = 0; k < 8; k++) { const e = (r + 6 + k) % 8; if (is(x + DR[e][0], y + DR[e][1])) { x += DR[e][0]; y += DR[e][1]; r = e; v = true; break; } } if (!v || (x === sx && y === sy)) break; }
    if (P.length < 40) return null;
    /* gelijk verdelen, gladstrijken en terug naar de hele foto */
    const M = 110, g = Math.max(2, Math.round(P.length / M / 1.5)), uit = [];
    for (let i = 0; i < M; i++) { const c0 = Math.floor(i * P.length / M); let qx = 0, qy = 0; for (let k = -g; k <= g; k++) { const q = P[(c0 + k + P.length) % P.length]; qx += q[0]; qy += q[1]; } uit.push([Math.min(1, Math.max(0, (X + (qx / (2 * g + 1) + 0.5) * Z / w) / iw)), Math.min(1, Math.max(0, (Y + (qy / (2 * g + 1) + 0.5) * Z / w) / ih))]); }
    return uit;
  }
  return { hoofd };
})();
