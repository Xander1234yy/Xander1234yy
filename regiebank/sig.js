/* Regiebank – signaalkanaal tussen regie (iPad) en camera's (iPhone).
   Alleen voor het opzetten van de WebRTC-verbinding en tally; beeld en geluid gaan rechtstreeks via het wifi-netwerk. */
window.RBSignal = (() => {
  const URL = 'https://erwrwqjqywrdljtvqgdu.supabase.co';
  const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVyd3J3cWpxeXdyZGxqdHZxZ2R1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ2NDkwMjksImV4cCI6MjExMDIyNTAyOX0.JEj0x3wE4kwD-rwEoXccvOPrLnb4Q0hkWHL7t6MyboM';
  const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];
  let client = null;
  /* ---------- koppelen zonder internet (QR heen, QR terug) ----------
     De regie zet een kleine verbinding klaar en toont een QR-code met een link (…#ROOM~x=code).
     Het toestel opent die link (uit de cache, geen internet nodig), maakt een antwoord en toont dat als QR-code;
     de camera van de Mac leest hem. Daarna loopt al het berichtenverkeer rechtstreeks over de wifi. */
  const OFF = (() => {
    try {
      const h = location.hash, k = h.indexOf('~x=');
      if (k < 0) return null;
      history.replaceState(null, '', location.pathname + location.search.replace(/[?&]k=\d+/, '').replace(/^&/, '?') + h.slice(0, k));
      return h.slice(k + 3);
    } catch (e) { return null; }
  })();
  const b64u = (u8) => { let t = ''; for (let i = 0; i < u8.length; i += 8192) t += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const unb64u = (s) => { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/')); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  /* korte code: alleen wat écht nodig is (ice-naam/wachtwoord, vingerafdruk, adressen). De rest van de verbinding
     is altijd hetzelfde en wordt aan de andere kant weer aangevuld. Zo wordt de QR-code veel minder dicht en scant hij makkelijk. */
  async function pack(sdp) {
    const g = (re) => (sdp.match(re) || [])[1], u = g(/a=ice-ufrag:(\S+)/), p = g(/a=ice-pwd:(\S+)/), fp = g(/a=fingerprint:sha-256 ([0-9A-Fa-f:]+)/);
    if (u && p && fp && /^[A-Za-z0-9+/]+$/.test(u + p) && /m=application [^\r\n]*webrtc-datachannel/.test(sdp)) {
      const cs = [];
      sdp.split(/\r?\n/).forEach((l) => { const m = l.match(/^a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ (host|srflx)/i); if (m && cs.length < 6 && !cs.includes(m[1] + '@' + m[2])) cs.push(m[1] + '@' + m[2]); });
      return ['2', u, p, b64u(new Uint8Array(fp.split(':').map((h) => parseInt(h, 16)))), cs.join(';')].join(',');
    }
    const lines = sdp.split(/\r?\n/).filter((l) => l && !/^a=(extmap|ssrc|rtcp-rsize|extmap-allow-mixed|ice-options|rtcp-xr)/.test(l)).join('\n');
    const cs = new CompressionStream('deflate-raw'), w = cs.writable.getWriter(); w.write(new TextEncoder().encode(lines)); w.close();
    return b64u(new Uint8Array(await new Response(cs.readable).arrayBuffer()));
  }
  async function unpack(code, type) {
    code = String(code).trim(); try { code = decodeURIComponent(code); } catch (e) { /* */ }
    if (/^2,/.test(code)) {
      const [, u, p, f, c] = code.split(','), fp = [...unb64u(f)].map((b) => b.toString(16).padStart(2, '0').toUpperCase()).join(':');
      let s = 'v=0\r\no=- 4611731400430051336 2 IN IP4 127.0.0.1\r\ns=-\r\nt=0 0\r\na=group:BUNDLE 0\r\na=msid-semantic: WMS\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\nc=IN IP4 0.0.0.0\r\n';
      (c || '').split(';').filter(Boolean).forEach((x, i) => { const k = x.lastIndexOf('@'); s += `a=candidate:${i + 1} 1 udp ${2122260223 - i} ${x.slice(0, k)} ${x.slice(k + 1)} typ host generation 0\r\n`; });
      return s + `a=ice-ufrag:${u}\r\na=ice-pwd:${p}\r\na=fingerprint:sha-256 ${fp}\r\na=setup:${type === 'answer' ? 'active' : 'actpass'}\r\na=mid:0\r\na=sctp-port:5000\r\na=max-message-size:262144\r\n`;
    }
    const ds = new DecompressionStream('deflate-raw'), w = ds.writable.getWriter(); w.write(unb64u(code)); w.close();
    return (await new Response(ds.readable).text()).split('\n').join('\r\n') + '\r\n';
  }
  const gather = (pc, ms) => new Promise((res) => { if (pc.iceGatheringState === 'complete') return res(); const t = setTimeout(res, ms); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); res(); } }); });
  /* ---------- vaste koppeling: één keer koppelen (QR), daarna vanzelf opnieuw verbinden ----------
     Een browser kiest bij elke verbinding een nieuw netwerkpoort, dus een 'adres' bewaren werkt niet.
     Daarom houden beide kanten een paar reserve-ingangen open en geven die vooraf aan elkaar door (via de lopende verbinding).
     Valt de verbinding weg of herlaadt één van de twee, dan belt die kant een reserve-ingang van de ander: zonder QR, zonder internet.
     Alleen als beide kanten tegelijk dicht zijn geweest, moet je één keer opnieuw koppelen. */
  function kv(mode, fn) {
    return new Promise((res, rej) => {
      const r = indexedDB.open('regiebank-kv', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onerror = () => rej(r.error);
      r.onsuccess = () => { const t = r.result.transaction('kv', mode), q = fn(t.objectStore('kv')); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); };
    });
  }
  const kvGet = (k) => kv('readonly', (s) => s.get(k)).catch(() => null);
  const kvSet = (k, v) => kv('readwrite', (s) => s.put(v, k)).catch(() => null);
  const kvDel = (k) => kv('readwrite', (s) => s.delete(k)).catch(() => null);
  const rnd = (n) => { const a = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', b = new Uint8Array(n); crypto.getRandomValues(b); return [...b].map((v) => a[v % a.length]).join(''); };
  const munge = (sdp, u, p) => sdp.replace(/a=ice-ufrag:.*\r\n/g, `a=ice-ufrag:${u}\r\n`).replace(/a=ice-pwd:.*\r\n/g, `a=ice-pwd:${p}\r\n`);
  /* het antwoord dat de ander straks zal geven: zijn vaste ice-gegevens en certificaat, nog zonder adressen (die leert de verbinding vanzelf) */
  const synth = (offer, id) => offer.replace(/a=ice-ufrag:.*\r\n/g, `a=ice-ufrag:${id.u}\r\n`).replace(/a=ice-pwd:.*\r\n/g, `a=ice-pwd:${id.p}\r\n`).replace(/a=fingerprint:.*\r\n/g, `a=fingerprint:${id.fp}\r\n`)
    .replace(/a=setup:actpass/g, 'a=setup:active').replace(/a=candidate:.*\r\n/g, '').replace(/a=end-of-candidates\r\n/g, '').replace(/a=ice-options:.*\r\n/g, '');
  let meP = null;
  /* eigen vaste identiteit van dit toestel: certificaat + ice-naam/wachtwoord, bewaard in de browser */
  function me() {
    return meP || (meP = (async () => {
      let m = await kvGet('rbk-me');
      if (!m || !m.cert || !(m.cert.expires > Date.now() + 7 * 864e5)) {
        let cert; try { cert = await RTCPeerConnection.generateCertificate({ name: 'ECDSA', namedCurve: 'P-256', expires: 365 * 864e5 }); } catch (e) { cert = await RTCPeerConnection.generateCertificate({ name: 'ECDSA', namedCurve: 'P-256' }); }
        m = { cert, u: rnd(8), p: rnd(24) }; await kvSet('rbk-me', m);
      }
      const pc = new RTCPeerConnection({ certificates: [m.cert] }); pc.createDataChannel('x'); const o = await pc.createOffer(); pc.close();
      m.fp = (o.sdp.match(/a=fingerprint:(.*)\r\n/) || [])[1] || ''; return m;
    })().catch((e) => { meP = null; throw e; }));
  }
  /* één gekoppelde tegenpartij. rec = { pid, peer: {fp,u,p} | null, spares: [{id, sdp}], meta }. hooks: save(rec), onOpen(), onMsg(m), onDown() */
  function peer(rec, hooks) {
    const P = { rec, cur: null, mine: [], dialing: false, stopped: false, tries: 0 };
    const save = () => { try { hooks.save && hooks.save(rec); } catch (e) { /* */ } };
    const send = (L, m) => { try { if (L && L.dc.readyState === 'open') { L.dc.send(JSON.stringify(m)); return true; } } catch (e) { /* */ } return false; };
    P.send = (m) => send(P.cur, m);
    P.open = () => !!(P.cur && P.cur.dc.readyState === 'open');
    async function spares() {
      if (!rec.peer || P.stopped) return;
      const m = await me(), old = P.mine; P.mine = [];
      old.forEach((s) => { if (!s.used) try { s.pc.close(); } catch (e) { /* */ } });
      const list = [];
      await Promise.all([0, 1, 2].map(async () => {
        try {
          const pc = new RTCPeerConnection({ certificates: [m.cert] }), dc = pc.createDataChannel('rbk', { negotiated: true, id: 1 }), s = { id: rnd(10), pc, dc };
          await pc.setLocalDescription(await pc.createOffer()); await gather(pc, 2500);
          s.sdp = pc.localDescription.sdp; await pc.setRemoteDescription({ type: 'answer', sdp: synth(s.sdp, rec.peer) });
          dc.onopen = () => { s.used = true; P.mine = P.mine.filter((x) => x !== s); attach(pc, dc, s.id); };
          P.mine.push(s); list.push({ id: s.id, sdp: s.sdp });
        } catch (e) { /* */ }
      }));
      if (P.cur) send(P.cur, { type: 'rbk-spares', list });
    }
    function attach(pc, dc, id) {
      if (P.stopped) { try { pc.close(); } catch (e) { /* */ } return; }
      const L = { pc, dc, id, rx: Date.now() };
      /* twee verbindingen tegelijk (beide kanten belden): de kleinste id blijft, aan beide kanten dezelfde keuze */
      if (P.cur && P.cur.dc.readyState === 'open') { if (String(id) < String(P.cur.id)) { const o = P.cur; P.cur = null; drop(o, true); } else { try { pc.close(); } catch (e) { /* */ } return; } }
      P.cur = L; P.tries = 0;
      dc.onmessage = (ev) => { L.rx = Date.now(); let m; try { m = JSON.parse(ev.data); } catch (e) { return; } if (!m || typeof m !== 'object') return;
        if (m.type === 'rbk-ping') return;
        if (m.type === 'rbk-id') { if (m.id && m.id.fp) { rec.peer = m.id; if (m.pid && !rec.pid) rec.pid = m.pid; if (m.meta) rec.meta = { ...(rec.meta || {}), ...m.meta }; save(); spares(); } return; }
        if (m.type === 'rbk-spares') { if (Array.isArray(m.list)) { rec.spares = m.list.slice(0, 6); save(); } return; }
        if (m.type === 'rbk-bye') { P.forget && P.forget(true); return; }
        try { hooks.onMsg && hooks.onMsg(m); } catch (e) { console.error(e); } };
      dc.onclose = () => drop(L);
      pc.addEventListener('connectionstatechange', () => { if (pc.connectionState === 'failed' || pc.connectionState === 'closed') drop(L); });
      me().then((m) => send(L, { type: 'rbk-id', id: { fp: m.fp, u: m.u, p: m.p }, pid: rec.pid, meta: hooks.meta ? hooks.meta() : undefined })).catch(() => {});
      try { hooks.onOpen && hooks.onOpen(); } catch (e) { console.error(e); }
    }
    function drop(L, quiet) {
      try { L.pc.close(); } catch (e) { /* */ }
      if (P.cur !== L) return;
      P.cur = null;
      if (!quiet) try { hooks.onDown && hooks.onDown(); } catch (e) { /* */ }
    }
    /* hartslag: merkt een verbinding die stil is weggevallen (scherm op slot, wifi even weg) */
    P.hb = setInterval(() => {
      const L = P.cur; if (!L) return;
      if (Date.now() - L.rx > 8000) { drop(L); return; }
      send(L, { type: 'rbk-ping' });
    }, 2000);
    /* niet verbonden: een reserve-ingang van de ander bellen (de nieuwste eerst) */
    async function dial() {
      if (P.stopped || P.cur || P.dialing || !rec.spares || !rec.spares.length) return;
      P.dialing = true;
      const s = rec.spares.pop(); save();
      let pc;
      try {
        await unlockIce();
        const m = await me(); pc = new RTCPeerConnection({ certificates: [m.cert] });
        const dc = pc.createDataChannel('rbk', { negotiated: true, id: 1 });
        const ok = new Promise((res) => { dc.onopen = () => res(true); setTimeout(() => res(false), 9000); });
        await pc.setRemoteDescription({ type: 'offer', sdp: s.sdp });
        const a = await pc.createAnswer(); await pc.setLocalDescription({ type: 'answer', sdp: munge(a.sdp, m.u, m.p) });
        if (await ok && !P.stopped) { attach(pc, dc, s.id); pc = null; }
      } catch (e) { /* */ }
      if (pc) try { pc.close(); } catch (e) { /* */ }
      P.dialing = false;
    }
    P.dialT = setInterval(dial, 1500);
    /* de eerste verbinding (via de QR-codes) overnemen */
    P.adopt = (pc, dc) => attach(pc, dc, '0');
    P.stop = () => { P.stopped = true; clearInterval(P.hb); clearInterval(P.dialT); P.mine.forEach((s) => { try { s.pc.close(); } catch (e) { /* */ } }); P.mine = []; if (P.cur) { const L = P.cur; P.cur = null; try { L.pc.close(); } catch (e) { /* */ } } };
    P.state = () => (P.open() ? 'open' : rec.spares && rec.spares.length ? 'zoekt' : 'wacht');
    setTimeout(dial, 200);
    return P;
  }
  /* toestel-kant: welke vaste koppeling hoort bij deze pagina */
  const devKey = () => 'rbk-dev:' + location.pathname.replace(/.*\//, '') + (location.hash || '');
  const devHas = () => { try { return localStorage.getItem(devKey()) === '1'; } catch (e) { return false; } };
  function devForget() { try { localStorage.removeItem(devKey()); } catch (e) { /* */ } return kvDel(devKey()); }
  /* toestel met vaste koppeling: rechtstreeks met de regie; lukt dat 20 s niet en is er internet, dan ook via internet */
  function connectRemembered(room, onMsg, onStatus) {
    let P = null, net = null, netOn = false;
    const st = (s) => { try { onStatus && onStatus(s); } catch (e) { /* */ } };
    const api = {
      remembered: true,
      send: (m) => { if (P && P.open()) P.send(m); else if (net && netOn) net.send(m); },
      close: () => { if (P) P.stop(); if (net) net.close(); },
      forget: async () => { if (P) { P.send({ type: 'rbk-bye' }); P.stop(); } await devForget(); },
    };
    st('connecting');
    (async () => {
      const rec = await kvGet(devKey());
      if (!rec) { try { localStorage.removeItem(devKey()); } catch (e) { /* */ } startNet(); return; }
      await unlockIce();
      P = peer(rec, {
        save: (r) => kvSet(devKey(), r),
        onOpen: () => { if (net) { net.close(); net = null; netOn = false; } st('online'); },
        onMsg: (m) => onMsg(m),
        onDown: () => st('connecting'),
      });
      P.forget = () => { P.stop(); devForget(); st('error'); };
      setTimeout(() => { if (!P.open() && !net) startNet(); }, 20000);
    })();
    function startNet() {
      if (!window.supabase || net) return;
      net = connectNet(room, (m) => { if (!(P && P.open())) onMsg(m); }, (s) => { netOn = s === 'online'; if (!(P && P.open())) st(s); });
    }
    return api;
  }
  /* ---------- koppelen vanuit een webapp op het beginscherm ----------
     iOS geeft een webapp op het beginscherm een eigen opslag, los van Safari. Een QR-link die je met de camera-app opent,
     gaat naar Safari en de koppeling komt dus niet in de webapp. Daarom kan het toestel de QR-code van de Mac ook zelf scannen. */
  const DEV_PAGE = /(camera|remote|mic|tv)\.html$/.test(location.pathname);
  const standalone = !!(navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches));
  let rbOnline = false;
  function pairBtnPaint() {
    if (!DEV_PAGE || !document.body) return;
    let b = document.getElementById('rbPairBtn');
    if (!b) {
      b = document.createElement('button'); b.id = 'rbPairBtn'; b.type = 'button';
      b.style.cssText = 'position:fixed;left:calc(10px + env(safe-area-inset-left));bottom:calc(10px + env(safe-area-inset-bottom));z-index:99990;font:600 14px -apple-system,system-ui,sans-serif;padding:10px 14px;border-radius:22px;border:1px solid #ffb21a;background:rgba(20,20,20,.88);color:#ffb21a;box-shadow:0 2px 10px #0008';
      b.textContent = '📶 Koppelen zonder internet';
      b.title = 'Scan de QR-code op de Mac (📶 › Stap 1). Nodig als je de regiebank als app op je beginscherm gebruikt.';
      b.addEventListener('click', () => scanPair());
      document.body.appendChild(b);
    }
    /* staat er op het scherm al een eigen wifi-knop (instellingen, startscherm), dan is deze zwevende knop niet nodig */
    const own = [...document.querySelectorAll('[data-rbpair]')].some((e) => e.offsetParent !== null);
    b.hidden = rbOnline || own || !!document.getElementById('rbOff');
  }
  if (DEV_PAGE) setInterval(pairBtnPaint, 1000);
  if (DEV_PAGE) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pairBtnPaint); else setTimeout(pairBtnPaint, 0); }
  const setOnline = (s) => { rbOnline = s === 'online'; pairBtnPaint(); };
  function loadJsQR() {
    if (window.jsQR) return Promise.resolve(true);
    return new Promise((res) => { const sc = document.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js'; sc.onload = () => res(!!window.jsQR); sc.onerror = () => res(false); document.head.appendChild(sc); });
  }
  /* QR gelezen: naar dezelfde pagina met de koppelcode (blijft binnen de webapp) */
  function pairGo(txt) {
    let u; try { u = new window.URL(String(txt).trim(), location.href); } catch (e) { return false; }
    if (!/~x=/.test(u.hash) || !/(camera|remote|mic|tv)\.html$/.test(u.pathname)) return false;
    location.replace(u.pathname.replace(/^.*\//, '') + '?k=' + Date.now() + u.hash);
    return true;
  }
  async function scanPair(opts) {
    opts = opts || {};
    let o = document.getElementById('rbScan'); if (o) return;
    o = document.createElement('div'); o.id = 'rbScan';
    o.style.cssText = 'position:fixed;inset:0;z-index:100001;background:#000;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:safe center;gap:8px;padding:10px;overflow:auto;text-align:center;font:500 15px -apple-system,system-ui,sans-serif';
    o.innerHTML = '<b style="font-size:18px">Koppelen zonder internet</b><div>Kies op de Mac <b>📶</b> en dit toestel. Richt deze camera op de QR-code van <b>Stap 1</b>.</div><video playsinline muted autoplay style="width:min(92vw,620px);height:min(52vh,46vw);border-radius:8px;background:#222;object-fit:contain;flex:none"></video><div id="rbScanMsg" style="color:#ffb21a">Camera starten…</div><div style="font-size:13px;color:#aaa">Houd het toestel zo dat de QR-code ongeveer de helft van het beeld vult. Lukt het niet? Maak een foto.</div><div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center"><label id="rbScanFoto" style="font:600 15px system-ui;padding:10px 18px;border-radius:20px;background:#ffb21a;color:#111;cursor:pointer">📷 Foto maken<input type="file" accept="image/*" capture="environment" style="display:none"></label><button type="button" id="rbScanStop" style="font:600 15px system-ui;padding:10px 18px;border-radius:20px;border:0">Annuleren</button></div>';
    document.body.appendChild(o);
    const v = o.querySelector('video'), msg = (t) => { const m = document.getElementById('rbScanMsg'); if (m) m.textContent = t; };
    let stream = null, T = 0, done = false;
    const stop = () => { const was = done; done = true; clearInterval(T); if (stream) stream.getTracks().forEach((t) => t.stop()); o.remove(); pairBtnPaint(); if (!was && opts.onClose) opts.onClose(); };
    o.querySelector('#rbScanStop').addEventListener('click', stop);
    found = (t) => {
      if (done || !t) return false;
      if (/^RB1:/.test(t)) { msg('Dit is de code van een toestel: scan de code op de Mac (Stap 1).'); return false; }
      if (pairGo(t)) { msg('Gelezen ✓ Koppelen…'); done = true; return true; }
      msg('Dit is geen koppelcode van de regiebank.'); return false;
    };
    o.querySelector('#rbScanFoto input').addEventListener('change', async (e) => {
      const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
      msg('Foto lezen…');
      if (!(await loadJsQR())) { msg('De QR-lezer is niet geladen. Open deze app één keer mét internet.'); return; }
      try {
        const im = await createImageBitmap(f), r = qrReadAll(im, im.width, im.height);
        if (r) { if (found(r) && stream) stream.getTracks().forEach((t) => t.stop()); }
        else msg('Geen QR-code gevonden op de foto. Probeer nog eens: recht ervoor, scherp, de QR-code groot in beeld.');
      } catch (err) { msg('Foto lezen lukt niet.'); }
    });
    window.__rbScanFeed = (t) => { if (!done && pairGo(t)) { msg('Gelezen ✓'); done = true; } };
    if (!(await loadJsQR())) { msg('De QR-lezer is niet geladen. Open deze app één keer mét internet, dan werkt het daarna ook zonder.'); return; }
    try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false }); }
    catch (e) { msg('De camera mag niet: sta de camera toe voor deze app (Instellingen).'); return; }
    if (done) { stream.getTracks().forEach((t) => t.stop()); return; }
    v.srcObject = stream; v.play().catch(() => {}); msg('Zoeken naar de QR-code…');
    try { const tr = stream.getVideoTracks()[0], cap = tr.getCapabilities ? tr.getCapabilities() : {}; if ((cap.focusMode || []).includes('continuous')) tr.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {}); } catch (e) { /* */ }
    let busy = false, n = 0;
    T = setInterval(() => {
      if (busy || done || !v.videoWidth) return; busy = true;
      const r = qrRead(v, v.videoWidth, v.videoHeight, n++);
      if (r && found(r)) { clearInterval(T); stream.getTracks().forEach((t) => t.stop()); }
      busy = false;
    }, 250);
  }
  /* één beeld op verschillende manieren proberen: heel, kleiner (minder ruis), en het midden ingezoomd */
  const qrCv = document.createElement('canvas'), qrX = qrCv.getContext('2d', { willReadFrequently: true });
  function qrTry(src, sx, sy, sw, sh, w) {
    const h = Math.round(w * sh / sw); qrCv.width = w; qrCv.height = h;
    qrX.imageSmoothingEnabled = true; qrX.imageSmoothingQuality = 'high';
    qrX.drawImage(src, sx, sy, sw, sh, 0, 0, w, h);
    const d = qrX.getImageData(0, 0, w, h), r = window.jsQR(d.data, w, h, { inversionAttempts: 'dontInvert' });
    return r && r.data ? r.data : '';
  }
  function qrRead(src, W, H, i) {
    const m = Math.min(W, H), plans = [
      () => qrTry(src, 0, 0, W, H, Math.min(W, 1280)),
      () => qrTry(src, (W - m * 0.75) / 2, (H - m * 0.75) / 2, m * 0.75, m * 0.75, Math.min(Math.round(m * 0.75), 1100)),
      () => qrTry(src, 0, 0, W, H, Math.min(W, 1920)),
      () => qrTry(src, 0, 0, W, H, Math.min(W, 800)),
      () => qrTry(src, (W - m) / 2, (H - m) / 2, m, m, Math.min(m, 1400)),
    ];
    try { return plans[i % plans.length](); } catch (e) { return ''; }
  }
  /* een gemaakte foto (scherper dan het live beeld): alle manieren achter elkaar */
  function qrReadAll(src, W, H) { for (let i = 0; i < 5; i++) { const r = qrRead(src, W, H, i); if (r) return r; } return ''; }
  let found = () => false;
  /* het scherm op het toestel met de antwoord-QR */
  function offUi(state, code) {
    let o = document.getElementById('rbOff');
    if (!o) {
      o = document.createElement('div'); o.id = 'rbOff';
      o.style.cssText = 'position:fixed;inset:0;z-index:100000;background:#fff;color:#111;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:16px;text-align:center;font:500 16px -apple-system,system-ui,sans-serif';
      document.body.appendChild(o);
    }
    setTimeout(pairBtnPaint, 0);
    if (state === 'off') { o.remove(); return; }
    if (state === 'qr') {
      let svg = '';
      try { const q = window.qrcode(0, 'L'); q.addData('RB1:' + code); q.make(); svg = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); } catch (e) { svg = '<p>QR-code maken lukt niet</p>'; }
      o.innerHTML = `<b style="font-size:20px">Stap 2 van 2</b><div style="width:min(78vmin,420px);aspect-ratio:1">${svg}</div><div>Houd dit scherm voor de camera van de Mac.<br>Schermhelderheid hoog, stil houden.</div>`;
      const sv = o.querySelector('svg'); if (sv) { sv.style.width = '100%'; sv.style.height = '100%'; }
    } else if (state === 'busy') o.innerHTML = '<b style="font-size:20px">Koppelen zonder internet…</b><div>Even geduld</div>';
    else if (state === 'lost') o.innerHTML = '<b style="font-size:20px">Verbinding met de regie weg</b><div>Kies op de Mac opnieuw <i>Koppelen zonder internet</i> en scan de nieuwe QR-code (in een app op het beginscherm: tik hier linksonder op 📶).</div>';
    else o.innerHTML = `<b style="font-size:20px">Koppelen mislukt</b><div>${state}</div>`;
  }
  function connectOffline(onMsg, onStatus) {
    const q = [];
    let dc = null, pc = null, P = null;
    const api = {
      offline: true, remembered: true,
      send: (m) => { if (P && P.open()) P.send(m); else if (!P) q.push(m); },
      close: () => { if (P) P.stop(); else try { pc && pc.close(); } catch (e) { /* */ } },
      forget: async () => { if (P) { P.send({ type: 'rbk-bye' }); P.stop(); } await devForget(); },
    };
    (async () => {
      offUi('busy'); onStatus && onStatus('connecting');
      const offer = await unpack(OFF, 'offer');
      await unlockIce();
      pc = new RTCPeerConnection({ iceServers: [] });
      pc.ondatachannel = (e) => {
        dc = e.channel;
        dc.onopen = () => {
          offUi('off');
          /* vanaf nu een vaste koppeling: deze pagina verbindt de volgende keer vanzelf */
          const rec = { pid: '', peer: null, spares: [] };
          try { localStorage.setItem(devKey(), '1'); } catch (err) { /* */ }
          kvSet(devKey(), rec);
          P = peer(rec, { save: (r) => kvSet(devKey(), r), onOpen: () => onStatus && onStatus('online'), onMsg: (m) => onMsg(m), onDown: () => onStatus && onStatus('connecting') });
          P.forget = () => { P.stop(); devForget(); onStatus && onStatus('error'); };
          P.adopt(pc, dc);
          q.splice(0).forEach(api.send);
        };
      };
      await pc.setRemoteDescription({ type: 'offer', sdp: offer });
      await pc.setLocalDescription(await pc.createAnswer());
      await gather(pc, 2500);
      const code = await pack(pc.localDescription.sdp); window.__rbOffCode = 'RB1:' + code;
      offUi('qr', code);
    })().catch((e) => offUi(String(e && e.message || e)));
    return api;
  }
  /* regie-kant: één koppeling klaarzetten; geeft de code voor de link en neemt het antwoord aan */
  async function offerOffline() {
    const pc = new RTCPeerConnection({ iceServers: [] });
    const dc = pc.createDataChannel('rb');
    await pc.setLocalDescription(await pc.createOffer());
    await gather(pc, 2500);
    return { pc, dc, code: await pack(pc.localDescription.sdp), answer: async (txt) => { await pc.setRemoteDescription({ type: 'answer', sdp: await unpack(String(txt).replace(/^RB1:/, ''), 'answer') }); } };
  }
  function connect(room, onMsg, onStatus0) {
    const onStatus = (s) => { setOnline(s); if (onStatus0) onStatus0(s); };
    if (OFF) return connectOffline(onMsg, onStatus);
    if (devHas()) return connectRemembered(room, onMsg, onStatus);
    return connectNet(room, onMsg, onStatus);
  }
  function connectNet(room, onMsg, onStatus) {
    if (!window.supabase) { onStatus && onStatus('offline'); return null; }
    client = client || window.supabase.createClient(URL, KEY, { realtime: { params: { eventsPerSecond: 40 } } });
    const ch = client.channel(`regiebank-${room}`, { config: { broadcast: { self: false, ack: false } } });
    ch.on('broadcast', { event: 'sig' }, ({ payload }) => { try { onMsg(payload); } catch (e) { console.error(e); } });
    ch.subscribe((st) => onStatus && onStatus(st === 'SUBSCRIBED' ? 'online' : st === 'CHANNEL_ERROR' || st === 'TIMED_OUT' ? 'error' : 'connecting'));
    return {
      send: (payload) => ch.send({ type: 'broadcast', event: 'sig', payload }),
      close: () => client.removeChannel(ch),
    };
  }
  const rid = (n = 6) => {
    const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', b = new Uint8Array(n);
    crypto.getRandomValues(b);
    return [...b].map((v) => a[v % a.length]).join('');
  };
  /* Safari (Mac, iPad, iPhone) verbergt het lokale wifi-adres zolang de pagina geen camera/microfoon-toestemming heeft.
     Zonder dat adres kunnen twee Apple-apparaten op hetzelfde netwerk elkaar vaak niet vinden.
     Een korte microfoontoestemming (direct weer uit, er wordt niets opgenomen) geeft het adres vrij. */
  const webkit = /AppleWebKit/.test(navigator.userAgent) && !/Chrome\/|Chromium|Edg\/|Android/.test(navigator.userAgent);
  let unlocked = !webkit, unlocking = null;
  function unlockIce() {
    if (unlocked) return Promise.resolve(true);
    if (unlocking) return unlocking;
    const md = navigator.mediaDevices;
    if (!md || !md.getUserMedia) return Promise.resolve(false);
    unlocking = md.getUserMedia({ audio: true }).then((s) => { s.getTracks().forEach((t) => t.stop()); unlocked = true; return true; })
      .catch(() => false).finally(() => { unlocking = null; });
    return unlocking;
  }
  const ipUnlocked = () => unlocked;
  /* telt netwerkadressen: L = lokaal ip, M = lokaal verborgen (.local), I = via internet, T = turn */
  function count(c, k) {
    const s = typeof c === 'string' ? c : (c && c.candidate) || '';
    const t = (s.match(/ typ (\w+)/) || [])[1]; if (!t) return;
    const a = s.split(' ')[4] || '';
    const key = t === 'host' ? (/\.local$/.test(a) ? 'M' : 'L') : t === 'srflx' || t === 'prflx' ? 'I' : t === 'relay' ? 'T' : '';
    if (key) k[key] = (k[key] || 0) + 1;
  }
  const countSdp = (sdp, k) => (sdp || '').split(/\r?\n/).forEach((l) => { if (l.startsWith('a=candidate:')) count(l.slice(2), k); });
  const fmt = (k) => `L${k.L || 0} M${k.M || 0} I${k.I || 0}${k.T ? ' T' + k.T : ''}`;
  /* H.264 eerst: Apple-apparaten coderen/decoderen dat in hardware (scherper bij dezelfde bitrate, minder warm) */
  function preferH264(pc) {
    try {
      const caps = RTCRtpSender.getCapabilities && RTCRtpSender.getCapabilities('video');
      const tr = pc.getTransceivers().find((x) => x.sender.track && x.sender.track.kind === 'video');
      if (!caps || !tr || !tr.setCodecPreferences) return;
      const isH = (c) => /h264/i.test(c.mimeType), high = (c) => /profile-level-id=(64|4d)/.test(c.sdpFmtpLine || '') ? 1 : 0;
      const h = caps.codecs.filter(isH).sort((a, b) => high(b) - high(a));
      if (h.length) tr.setCodecPreferences([...h, ...caps.codecs.filter((c) => !isH(c))]);
    } catch (e) { /* standaardvolgorde */ }
  }
  /* stand voor een instellingenscherm: vaste koppeling bewaard? nu verbonden? */
  const pairState = () => ({ remembered: devHas(), online: rbOnline });
  return { connect, scanPair, pairState, offerOffline, peer, kvGet, kvSet, kvDel, me, devHas, devForget, isOffline: () => !!OFF, ICE, rid, unlockIce, ipUnlocked, webkit, count, countSdp, fmt, preferH264 };
})();
