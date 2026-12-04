/* Regiebank – signaalkanaal tussen regie (iPad) en camera's (iPhone).
   Alleen voor het opzetten van de WebRTC-verbinding en tally; beeld en geluid gaan rechtstreeks via het wifi-netwerk. */
window.RBSignal = (() => {
  const URL = 'https://erwrwqjqywrdljtvqgdu.supabase.co';
  const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVyd3J3cWpxeXdyZGxqdHZxZ2R1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ2NDkwMjksImV4cCI6MjExMDIyNTAyOX0.JEj0x3wE4kwD-rwEoXccvOPrLnb4Q0hkWHL7t6MyboM';
  const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];
  let client = null;
  function connect(room, onMsg, onStatus) {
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
  return { connect, ICE, rid, unlockIce, ipUnlocked, webkit, count, countSdp, fmt, preferH264 };
})();
