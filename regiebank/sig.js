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
      history.replaceState(null, '', location.pathname + location.search + h.slice(0, k));
      return h.slice(k + 3);
    } catch (e) { return null; }
  })();
  const b64u = (u8) => { let t = ''; for (let i = 0; i < u8.length; i += 8192) t += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const unb64u = (s) => { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/')); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  async function pack(sdp) {
    const lines = sdp.split(/\r?\n/).filter((l) => l && !/^a=(extmap|ssrc|rtcp-rsize|extmap-allow-mixed|ice-options|rtcp-xr)/.test(l)).join('\n');
    const cs = new CompressionStream('deflate-raw'), w = cs.writable.getWriter(); w.write(new TextEncoder().encode(lines)); w.close();
    return b64u(new Uint8Array(await new Response(cs.readable).arrayBuffer()));
  }
  async function unpack(code) {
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
      for (let n = 0; n < 3; n++) {
        try {
          const pc = new RTCPeerConnection({ certificates: [m.cert] }), dc = pc.createDataChannel('rbk', { negotiated: true, id: 1 }), s = { id: rnd(10), pc, dc };
          await pc.setLocalDescription(await pc.createOffer()); await gather(pc, 2500);
          s.sdp = pc.localDescription.sdp; await pc.setRemoteDescription({ type: 'answer', sdp: synth(s.sdp, rec.peer) });
          dc.onopen = () => { s.used = true; P.mine = P.mine.filter((x) => x !== s); attach(pc, dc, s.id); };
          P.mine.push(s); list.push({ id: s.id, sdp: s.sdp });
        } catch (e) { /* */ }
      }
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
  /* het scherm op het toestel met de antwoord-QR */
  function offUi(state, code) {
    let o = document.getElementById('rbOff');
    if (!o) {
      o = document.createElement('div'); o.id = 'rbOff';
      o.style.cssText = 'position:fixed;inset:0;z-index:100000;background:#fff;color:#111;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:16px;text-align:center;font:500 16px -apple-system,system-ui,sans-serif';
      document.body.appendChild(o);
    }
    if (state === 'off') { o.remove(); return; }
    if (state === 'qr') {
      let svg = '';
      try { const q = window.qrcode(0, 'L'); q.addData('RB1:' + code); q.make(); svg = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); } catch (e) { svg = '<p>QR-code maken lukt niet</p>'; }
      o.innerHTML = `<b style="font-size:20px">Stap 2 van 2</b><div style="width:min(78vmin,420px);aspect-ratio:1">${svg}</div><div>Houd dit scherm voor de camera van de Mac.<br>Schermhelderheid hoog, stil houden.</div>`;
      const sv = o.querySelector('svg'); if (sv) { sv.style.width = '100%'; sv.style.height = '100%'; }
    } else if (state === 'busy') o.innerHTML = '<b style="font-size:20px">Koppelen zonder internet…</b><div>Even geduld</div>';
    else if (state === 'lost') o.innerHTML = '<b style="font-size:20px">Verbinding met de regie weg</b><div>Kies op de Mac opnieuw <i>Koppelen zonder internet</i> en scan de nieuwe QR-code.</div>';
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
      const offer = await unpack(OFF);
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
    return { pc, dc, code: await pack(pc.localDescription.sdp), answer: async (txt) => { await pc.setRemoteDescription({ type: 'answer', sdp: await unpack(String(txt).replace(/^RB1:/, '')) }); } };
  }
  function connect(room, onMsg, onStatus) {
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
  return { connect, offerOffline, peer, kvGet, kvSet, kvDel, me, devHas, devForget, isOffline: () => !!OFF, ICE, rid, unlockIce, ipUnlocked, webkit, count, countSdp, fmt, preferH264 };
})();
