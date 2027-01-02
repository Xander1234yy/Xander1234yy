/* Versie op slot: vraagt de service worker om de vaste kopie aan of uit te zetten, en houdt bij of hij erop zit (zie sw.js) */
const Slot = {
  nu: null, nr: '', klaar: false,
  async vraag(a) {
    if (!('serviceWorker' in navigator)) return { fout: 'kan' };
    const reg = await Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(r, 6000))]), w = navigator.serviceWorker.controller || (reg && reg.active); if (!w) return { fout: 'kan' };
    const d = await new Promise((ok) => { const c = new MessageChannel(), t = setTimeout(() => ok({ fout: 'net' }), a === 'aan' ? 120000 : 6000); c.port1.onmessage = (e) => { clearTimeout(t); ok(e.data); }; w.postMessage({ slot: a }, [c.port2]); });
    if (d.nr) { this.nu = d.slot; this.nr = d.nr; this.klaar = true; } return d;
  },
  /* de gele knop 'Nieuwe versie': nooit zolang het slot erop zit */
  async meld() {
    await this.vraag('stand'); if (this.nu || document.getElementById('rbUpd')) return;
    const b = document.createElement('button'); b.id = 'rbUpd'; b.textContent = 'Nieuwe versie van de Regiebank – tik om te vernieuwen';
    b.style.cssText = 'position:fixed;left:50%;bottom:calc(14px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:99999;padding:14px 20px;border-radius:12px;border:0;background:#f2b632;color:#1a1000;font:700 15px -apple-system,system-ui;box-shadow:0 6px 24px rgba(0,0,0,.5)';
    b.onclick = () => { window.rbMagWeg = true; location.reload(); }; document.body.appendChild(b);
  },
  start() {
    if (!('serviceWorker' in navigator)) return; const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').then((r) => setInterval(() => { if (!this.nu) r.update().catch(() => {}); }, 300000)).catch(() => {});
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) this.meld(); });
    this.vraag('stand');
  },
};
