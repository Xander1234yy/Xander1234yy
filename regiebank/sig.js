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
  return { connect, ICE, rid };
})();
