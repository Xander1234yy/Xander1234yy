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
  return { connect, ICE, rid, unlockIce, ipUnlocked, webkit };
})();
