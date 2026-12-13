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
    let dc = null, pc = null;
    const api = {
      offline: true,
      send: (m) => { if (dc && dc.readyState === 'open') { try { dc.send(JSON.stringify(m)); } catch (e) { /* */ } } else q.push(m); },
      close: () => { try { pc && pc.close(); } catch (e) { /* */ } },
    };
    (async () => {
      offUi('busy'); onStatus && onStatus('connecting');
      const offer = await unpack(OFF);
      await unlockIce();
      pc = new RTCPeerConnection({ iceServers: [] });
      pc.ondatachannel = (e) => {
        dc = e.channel;
        dc.onopen = () => { offUi('off'); onStatus && onStatus('online'); q.splice(0).forEach(api.send); };
        dc.onmessage = (ev) => { try { onMsg(JSON.parse(ev.data)); } catch (err) { console.error(err); } };
        dc.onclose = () => { offUi('lost'); onStatus && onStatus('error'); };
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
  return { connect, offerOffline, isOffline: () => !!OFF, ICE, rid, unlockIce, ipUnlocked, webkit, count, countSdp, fmt, preferH264 };
})();
