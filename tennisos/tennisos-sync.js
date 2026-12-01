/*
 * TennisOS v27 · cloud-synchronisatie (Supabase)
 *
 * Inloggen met je e-mailadres en een 6-cijferige code (geen wachtwoord).
 * Al je TennisOS-gegevens worden als één document in jouw eigen rij van de
 * database bewaard; databaseregels (Row Level Security) zorgen dat alleen jij
 * die rij kunt lezen of wijzigen. Werkt ook zonder internet: wijzigingen
 * worden verstuurd zodra er weer verbinding is.
 *
 * Samenvoegen: als op twee apparaten tegelijk iets is gewijzigd, worden de
 * gegevens samengevoegd (niets gaat verloren; een op het andere apparaat
 * verwijderd item kan dan terugkomen).
 */
(function () {
  'use strict';
  // Publieke projectgegevens (de publishable key mag in de browser staan; de
  // beveiliging zit in de databaseregels). Leeg = cloud nog niet ingesteld.
  const CLOUD = window.TENNISOS_CLOUD || { url: '', key: '' };
  const KEY = 'tennisos_v01', SESSION = 'tennisos_cloud_session', META = 'tennisos_cloud_meta';
  const COLLECTIONS = ['matches', 'trainings', 'goals', 'observations', 'notes', 'planner', 'tacticalPatterns', 'coachNotes'];
  const $ = id => document.getElementById(id);
  // eslint-disable-next-line no-undef
  const getData = () => (typeof data !== 'undefined' ? data : window.data);
  // eslint-disable-next-line no-undef
  const setData = d => { try { data = d; } catch (e) { window.data = d; } }; // `data` is met let gedeclareerd in index.html
  const load = (k, f) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? f; } catch (e) { return f; } };
  const save = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* vol of geblokkeerd */ } };
  const device = () => (/iPhone|iPad/.test(navigator.userAgent) ? 'iPhone/iPad' : /Mac/.test(navigator.userAgent) ? 'Mac' : /Android/.test(navigator.userAgent) ? 'Android' : 'computer');
  let suppress = false, timer = null, busy = false;

  // ───────── samenvoegen ─────────
  const idOf = (coll, x) => coll === 'matches' ? `${x.date}|${String(x.opponent || '').trim().toLowerCase()}|${x.type || 'Enkel'}` : JSON.stringify(x);
  const filled = x => Object.values(x || {}).filter(v => v !== '' && v !== null && v !== undefined && v !== 'unknown').length;
  function merge(local, remote) {
    const out = { ...remote, ...local };
    for (const c of COLLECTIONS) {
      const map = new Map();
      for (const x of (remote[c] || [])) map.set(idOf(c, x), x);
      for (const x of (local[c] || [])) { const k = idOf(c, x); const r = map.get(k); map.set(k, !r || filled(x) >= filled(r) ? x : r); }
      out[c] = [...map.values()];
    }
    if (out.matches) out.matches.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    return out;
  }
  const isEmpty = d => !d || COLLECTIONS.every(c => !(d[c] || []).length);

  // ───────── Supabase via fetch (geen extra bibliotheek nodig) ─────────
  async function api(path, opts = {}, auth = true) {
    const headers = { apikey: CLOUD.key, 'Content-Type': 'application/json', ...(opts.headers || {}) };
    if (auth) { const s = await session(); if (!s) throw new Error('Niet ingelogd.'); headers.Authorization = `Bearer ${s.access_token}`; }
    const res = await fetch(CLOUD.url + path, { ...opts, headers });
    const text = await res.text();
    let body = null; try { body = text ? JSON.parse(text) : null; } catch (e) { body = text; }
    if (!res.ok) { const msg = (body && (body.msg || body.message || body.error_description || body.error)) || `HTTP ${res.status}`; const err = new Error(msg); err.status = res.status; throw err; }
    return body;
  }
  async function session() {
    let s = load(SESSION, null);
    if (!s) return null;
    if (Date.now() > (s.expires_at || 0) - 60000) {
      try {
        const r = await api('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: s.refresh_token }) }, false);
        s = keepSession(r);
      } catch (e) { if (e.status === 400 || e.status === 401) { save(SESSION, null); return null; } throw e; }
    }
    return s;
  }
  function keepSession(r) { const s = { access_token: r.access_token, refresh_token: r.refresh_token, expires_at: Date.now() + (r.expires_in || 3600) * 1000, email: r.user && r.user.email, user_id: r.user && r.user.id }; save(SESSION, s); return s; }

  async function sendCode(email) { await api('/auth/v1/otp?redirect_to=' + encodeURIComponent(location.origin + location.pathname), { method: 'POST', body: JSON.stringify({ email, create_user: true }) }, false); }
  async function verify(email, token) { keepSession(await api('/auth/v1/verify', { method: 'POST', body: JSON.stringify({ type: 'email', email, token }) }, false)); }
  async function pullRemote() { const rows = await api('/rest/v1/tennisos_data?select=data,updated_at,device'); return rows && rows[0] ? rows[0] : null; }
  async function pushRemote(d) {
    const s = await session();
    const rows = await api('/rest/v1/tennisos_data?on_conflict=user_id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=representation' }, body: JSON.stringify({ user_id: s.user_id, data: d, updated_at: new Date().toISOString(), device: device() }) });
    return rows && rows[0];
  }

  function applyLocal(d) {
    suppress = true;
    try {
      setData(d);
      localStorage.setItem(KEY, JSON.stringify(d));
      if (typeof window.render === 'function') window.render();
      window.dispatchEvent(new Event('tennisos:data-updated'));
    } finally { suppress = false; }
  }

  /** Hoofdroutine: haal op, voeg samen indien nodig, verstuur. */
  async function sync(reason) {
    if (!configured() || busy) return;
    if (!load(SESSION, null)) { status(); return; }
    if (!navigator.onLine) { status('Offline: wijzigingen worden verstuurd zodra er verbinding is.'); return; }
    busy = true; status('Synchroniseren…');
    try {
      const meta = load(META, {});
      const local = getData();
      const remote = await pullRemote();
      const remoteChanged = remote && remote.updated_at !== meta.remoteAt;
      let result = local, note = '';
      if (!remote) { if (!isEmpty(local)) { const r = await pushRemote(local); meta.remoteAt = r.updated_at; note = 'Je gegevens staan nu ook in de cloud.'; } }
      else if (!meta.remoteAt && !isEmpty(local) && !isEmpty(remote.data) && JSON.stringify(local) !== JSON.stringify(remote.data)) {
        // Eerste koppeling van een apparaat dat al gegevens had: samenvoegen.
        result = merge(local, remote.data); applyLocal(result);
        const r = await pushRemote(result); meta.remoteAt = r.updated_at; note = 'Gegevens van dit apparaat en de cloud zijn samengevoegd.';
      } else if (remoteChanged && !meta.dirty) { result = remote.data; applyLocal(result); meta.remoteAt = remote.updated_at; note = `Bijgewerkt met wijzigingen van ${remote.device || 'een ander apparaat'}.`; }
      else if (remoteChanged && meta.dirty) { result = merge(local, remote.data); applyLocal(result); const r = await pushRemote(result); meta.remoteAt = r.updated_at; note = 'Wijzigingen van twee apparaten samengevoegd.'; }
      else if (meta.dirty) { const r = await pushRemote(local); meta.remoteAt = r.updated_at; }
      meta.dirty = false; meta.lastSync = new Date().toISOString(); save(META, meta);
      status(note);
    } catch (e) {
      status(`Synchroniseren mislukt: ${e.message}. Je gegevens staan veilig op dit apparaat; TennisOS probeert het later opnieuw.`);
    } finally { busy = false; }
  }

  function configured() { return !!(CLOUD.url && CLOUD.key); }

  // ───────── scherm ─────────
  function status(extra) {
    const st = $('cloudStatus'), pill = $('cloudPill'); if (!st) return;
    const s = load(SESSION, null), meta = load(META, {});
    const loggedIn = !!s;
    $('cloudLogin').hidden = loggedIn || !configured();
    $('cloudLogged').hidden = !loggedIn;
    if (!configured()) st.textContent = 'De cloud is nog niet ingesteld in deze versie.';
    else if (loggedIn) st.textContent = `Ingelogd als ${s.email || 'onbekend'}.${meta.lastSync ? ' Laatste synchronisatie: ' + new Date(meta.lastSync).toLocaleString('nl-NL') + '.' : ''}${meta.dirty ? ' Nog niet verstuurde wijzigingen.' : ''}${extra ? ' ' + extra : ''}`;
    else st.textContent = extra || 'Niet ingelogd: je gegevens staan alleen op dit apparaat.';
    if (pill) { pill.textContent = loggedIn ? (meta.dirty ? '☁ wacht…' : '☁ gesynchroniseerd') : '☁ alleen dit apparaat'; pill.title = st.textContent; }
  }

  /** Inloggen via de link in de e-mail: Supabase stuurt je terug met tokens in de URL. */
  function sessionFromLink() {
    const h = new URLSearchParams(location.hash.replace(/^#/, ''));
    if (h.get('error_description')) { const msg = h.get('error_description'); history.replaceState(null, '', location.pathname); return 'Inloggen via de link mislukt: ' + msg + '. Vraag een nieuwe code aan.'; }
    if (!h.get('access_token') || !h.get('refresh_token')) return '';
    let user = {};
    try { const part = h.get('access_token').split('.')[1].replace(/-/g, '+').replace(/_/g, '/'); const j = JSON.parse(decodeURIComponent(escape(atob(part)))); user = { id: j.sub, email: j.email }; } catch (e) { user = {}; }
    keepSession({ access_token: h.get('access_token'), refresh_token: h.get('refresh_token'), expires_in: Number(h.get('expires_in')) || 3600, user });
    history.replaceState(null, '', location.pathname);
    return 'Ingelogd via de link in je e-mail.';
  }

  function init() {
    const linkNote = sessionFromLink();
    const dash = $('dashboard');
    if (!dash || $('cloudPanel')) return;
    const p = document.createElement('div');
    p.className = 'panel'; p.id = 'cloudPanel'; p.style.marginTop = '16px';
    p.innerHTML = `<h3>Je gegevens op al je apparaten</h3>
      <p class="small">Log in met je e-mailadres om je wedstrijden, trainingen en doelen veilig in de cloud te bewaren en op je iPhone én MacBook hetzelfde te zien. Je krijgt een code per e-mail; een wachtwoord is niet nodig. Alleen jij kunt je gegevens zien.</p>
      <div id="cloudLogin"><div class="formgrid"><div class="field"><label for="cloudEmail">E-mailadres</label><input id="cloudEmail" type="email" autocomplete="email" inputmode="email" placeholder="jij@voorbeeld.nl"></div>
      <div class="field" id="cloudCodeField" hidden><label for="cloudCode">Code uit de e-mail</label><input id="cloudCode" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="123456"></div></div>
      <div class="form-actions" style="justify-content:flex-start"><button type="button" class="green" id="cloudSend">Stuur code</button><button type="button" id="cloudVerify" hidden>Inloggen</button></div></div>
      <div id="cloudLogged" hidden><div class="form-actions" style="justify-content:flex-start"><button type="button" class="green" id="cloudSyncNow">Nu synchroniseren</button><button type="button" class="secondary" id="cloudLogout">Uitloggen op dit apparaat</button></div></div>
      <p class="small" id="cloudStatus" aria-live="polite"></p>`;
    dash.appendChild(p);
    const hr = document.querySelector('.header-right');
    if (hr && !$('cloudPill')) { const pill = document.createElement('button'); pill.type = 'button'; pill.className = 'secondary'; pill.id = 'cloudPill'; pill.onclick = () => { if (typeof window.showPage === 'function') window.showPage('dashboard', document.querySelector('[data-page=dashboard]')); p.scrollIntoView({ block: 'start' }); }; hr.prepend(pill); }
    $('cloudSend').onclick = async () => {
      const email = $('cloudEmail').value.trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { status('Vul een geldig e-mailadres in.'); return; }
      $('cloudSend').disabled = true;
      try { await sendCode(email); $('cloudCodeField').hidden = false; $('cloudVerify').hidden = false; $('cloudSend').textContent = 'Stuur nieuwe code'; status(`Code verstuurd naar ${email}. Kijk ook in je spammap.`); $('cloudCode').focus(); }
      catch (e) { status(`Code versturen mislukt: ${e.message}`); }
      finally { $('cloudSend').disabled = false; }
    };
    $('cloudVerify').onclick = async () => {
      try { await verify($('cloudEmail').value.trim(), $('cloudCode').value.replace(/\D/g, '')); status('Ingelogd.'); await sync('login'); }
      catch (e) { status(`Inloggen mislukt: ${e.message}. Controleer de code of vraag een nieuwe aan.`); }
    };
    $('cloudSyncNow').onclick = () => sync('knop');
    $('cloudLogout').onclick = () => { if (!confirm('Uitloggen op dit apparaat? Je gegevens blijven op dit apparaat en in de cloud staan.')) return; save(SESSION, null); save(META, null); status(); };
    window.addEventListener('tennisos:data-updated', () => {
      if (suppress || !load(SESSION, null)) return;
      const meta = load(META, {}); meta.dirty = true; save(META, meta); status();
      clearTimeout(timer); timer = setTimeout(() => sync('wijziging'), 2500);
    });
    window.addEventListener('online', () => sync('online'));
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') sync('zichtbaar'); });
    status(linkNote);
    sync('start');
  }

  window.TennisOSSync = { merge, sync, configured, _status: status };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
