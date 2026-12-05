/* Regiebank – codeslot (cijfertoetsen) voor de regie en het bedieningspaneel */
window.RBPin = (() => {
  const hash = async (s) => {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('regiebank-pin:' + s));
    return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
  };
  let styled = false, cur = null;
  function css() {
    if (styled) return; styled = true;
    const st = document.createElement('style');
    st.textContent = `.rbpin{position:fixed;inset:0;z-index:200;display:grid;place-items:center;background:rgba(6,6,7,.97);font-family:-apple-system,system-ui,sans-serif;color:#ddd;-webkit-user-select:none;user-select:none;padding:16px}
.rbpin-card{width:min(340px,100%);text-align:center}
.rbpin-card>b{display:block;letter-spacing:.2em;font-size:12px;color:#888;margin-bottom:6px}
.rbpin-card h3{margin:0 0 6px;font-size:20px;font-weight:600;color:#eee}
.rbpin-card p.sub{margin:0 0 14px;font-size:13px;color:#999;line-height:1.4}
.rbpin-dots{display:flex;justify-content:center;gap:12px;height:22px;margin:6px 0 6px}
.rbpin-dots i{width:16px;height:16px;border-radius:50%;border:2px solid #666}
.rbpin-dots i.on{background:#ffb21a;border-color:#ffb21a}
.rbpin-err{min-height:20px;margin:4px 0 8px;font-size:13px;color:#ff6b62}
.rbpin-keys{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.rbpin-keys button{height:62px;border-radius:10px;border:1px solid #000;background:linear-gradient(180deg,#3d3d40,#2a2a2c);color:#eee;font:600 24px -apple-system,system-ui;box-shadow:inset 0 1px 0 rgba(255,255,255,.12),0 2px 0 #000;touch-action:manipulation;cursor:pointer}
.rbpin-keys button:active{transform:translateY(1px);filter:brightness(1.25)}
.rbpin-keys button.ok{background:linear-gradient(180deg,#2fbf62,#14853d);font-size:18px}
.rbpin-keys button.bs{font-size:20px}
.rbpin-extra{margin-top:14px;display:flex;flex-direction:column;gap:6px;align-items:center}
.rbpin-extra button{background:none;border:0;color:#888;text-decoration:underline;font-size:13px;cursor:pointer}
.rbpin-code{font:700 30px ui-monospace,Menlo,monospace;letter-spacing:.18em;color:#ffb21a;background:#141416;border:1px dashed #555;border-radius:8px;padding:12px;margin:10px 0 14px}
.rbpin-big{height:52px;width:100%;border-radius:10px;border:0;background:#ffb21a;color:#1a1000;font:700 16px -apple-system,system-ui;cursor:pointer}
.rbpin.shake .rbpin-dots{animation:rbshake .35s}
@keyframes rbshake{25%{transform:translateX(-10px)}75%{transform:translateX(10px)}}`;
    document.head.appendChild(st);
  }
  /* o: { title, sub, n (vaste lengte: direct controleren), min, max, submit(code) -> true | 'foutmelding', extra: [[tekst, fn]] } */
  function pad(o) {
    css(); close();
    const min = o.n || o.min || 4, max = o.n || o.max || 6;
    let v = '';
    const el = document.createElement('div'); el.className = 'rbpin';
    el.innerHTML = `<div class="rbpin-card"><b>REGIEBANK</b><h3></h3><p class="sub"></p><div class="rbpin-dots"></div><div class="rbpin-err"></div>
      <div class="rbpin-keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => `<button data-d="${d}">${d}</button>`).join('')}<button class="bs" data-d="bs" aria-label="Wissen">⌫</button><button data-d="0">0</button><button class="ok" data-d="ok">OK</button></div>
      <div class="rbpin-extra"></div></div>`;
    el.querySelector('h3').textContent = o.title || 'Code';
    el.querySelector('.sub').textContent = o.sub || '';
    const ex = el.querySelector('.rbpin-extra');
    (o.extra || []).forEach(([t, fn]) => { const b = document.createElement('button'); b.textContent = t; b.onclick = fn; ex.appendChild(b); });
    if (o.n) el.querySelector('[data-d="ok"]').style.visibility = 'hidden';
    const dots = el.querySelector('.rbpin-dots'), err = el.querySelector('.rbpin-err');
    const draw = () => { const k = Math.max(v.length, min); dots.innerHTML = Array.from({ length: Math.min(max, o.n ? o.n : Math.max(k, v.length)) }, (_, i) => `<i class="${i < v.length ? 'on' : ''}"></i>`).join(''); };
    let busy = false;
    const fail = (msg) => { err.textContent = msg; v = ''; draw(); el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); if (navigator.vibrate) navigator.vibrate(120); };
    const go = async () => {
      if (busy) return;
      if (v.length < min) { fail(`Minstens ${min} cijfers`); return; }
      busy = true; const r = await o.submit(v); busy = false;
      if (r !== true && cur && cur.el === el) fail(typeof r === 'string' ? r : 'Verkeerde code');
    };
    const key = (d) => {
      if (busy) return;
      if (d === 'bs') v = v.slice(0, -1);
      else if (d === 'ok') { go(); return; }
      else if (v.length < max) { v += d; err.textContent = ''; }
      draw();
      if (o.n && v.length === o.n) setTimeout(go, 80);
    };
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (b) key(b.dataset.d); });
    const kd = (e) => {
      if (!el.isConnected) return;
      e.stopImmediatePropagation();
      if (/^[0-9]$/.test(e.key)) { e.preventDefault(); key(e.key); }
      else if (e.key === 'Backspace') { e.preventDefault(); key('bs'); }
      else if (e.key === 'Enter') { e.preventDefault(); key('ok'); }
      else if (e.key !== 'Tab') e.preventDefault();
    };
    window.addEventListener('keydown', kd, true);
    document.body.appendChild(el); draw();
    cur = { el, kd, error: (m) => fail(m) };
    return cur;
  }
  function close() { if (!cur) return; window.removeEventListener('keydown', cur.kd, true); cur.el.remove(); cur = null; }
  /* informatiekaart (bv. herstelcode tonen) */
  function note(title, html, btn, fn) {
    css(); close();
    const el = document.createElement('div'); el.className = 'rbpin';
    el.innerHTML = `<div class="rbpin-card"><b>REGIEBANK</b><h3></h3>${html}<button class="rbpin-big"></button></div>`;
    el.querySelector('h3').textContent = title; el.querySelector('.rbpin-big').textContent = btn;
    el.querySelector('.rbpin-big').onclick = () => { close(); fn && fn(); };
    const kd = (e) => { e.stopImmediatePropagation(); if (e.key === 'Enter') { e.preventDefault(); el.querySelector('.rbpin-big').click(); } };
    window.addEventListener('keydown', kd, true);
    document.body.appendChild(el);
    cur = { el, kd, error: () => {} };
  }
  return { hash, pad, close, note, open: () => !!(cur && cur.el.isConnected) };
})();
