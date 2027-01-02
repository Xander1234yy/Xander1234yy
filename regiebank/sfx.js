/* Regiebank – geluid bij de zaal-tv-animaties.
   Alles wordt hier met Web Audio gemaakt (geen geluidsbestanden). Het geluid loopt mee met dezelfde klok als het beeld:
   elke animatie heeft een 'partituur' met momenten (knal, letters, envelop…). Het geluid komt uit de regie-laptop, net als de intro-film.
   Intro-film en EBU-intro hebben hun eigen geluid en krijgen hier niets extra. */
(function () {
  const KEY = 'regiebank-sfx';
  let cfg = { on: true, vol: 0.8, mute: {} };
  try { cfg = { ...cfg, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) { /* */ }
  if (!cfg.mute || typeof cfg.mute !== 'object') cfg.mute = {};
  const saveCfg = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) { /* */ } };

  let ac = null, master = null, bus = null, noiseBuf = null;
  function ctx() {
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return ac; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    ac = new AC();
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -10; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.2;
    master = ac.createGain(); master.gain.value = cfg.on ? cfg.vol : 0; const trim = ac.createGain(); trim.gain.value = 0.6; master.connect(trim); trim.connect(comp); comp.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    newBus();
    return ac;
  }
  /* elke animatie een eigen 'bus': bij een nieuwe animatie fadet het geluid van de vorige weg */
  /* zachte animaties iets harder, zodat alles ongeveer even luid klinkt */
  const GAIN = { oppad: 1.8, welkom: 2, logo: 2, draailogo: 2, tekst: 2, brievenbus: 1.8, meter: 1.8, videobel: 2, brief: 1.6, live: 1.3, timelapse: 1.3, nieuws: 1.2 };
  function newBus(scene) {
    if (bus) { const old = bus; try { old.gain.setTargetAtTime(0, ac.currentTime, 0.08); } catch (e) { /* */ } setTimeout(() => { try { old.disconnect(); } catch (e) { /* */ } }, 1500); }
    bus = ac.createGain(); bus.gain.value = GAIN[scene] || 1; bus.connect(master);
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach((ev) => window.addEventListener(ev, () => ctx(), { capture: true, passive: true }));

  /* ---------- bouwstenen ---------- */
  const mtof = (m) => 440 * 2 ** ((m - 69) / 12);
  function envGain(t, a, d, peak, out) { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); g.connect(out || bus); return g; }
  function tone(t, f, dur, { type = 'sine', vol = 0.3, f2 = null, a = 0.005, out = null, detune = 0, filt = null } = {}) {
    const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = detune;
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    const g = envGain(t, a, dur, vol, out);
    if (filt) { const bq = ac.createBiquadFilter(); bq.type = 'lowpass'; bq.frequency.setValueAtTime(filt[0], t); bq.frequency.exponentialRampToValueAtTime(filt[1], t + Math.min(dur, 0.25)); bq.Q.value = 2; o.connect(bq); bq.connect(g); } else o.connect(g);
    o.start(t); o.stop(t + a + dur + 0.05); return o;
  }
  function noise(t, dur, { vol = 0.3, type = 'bandpass', f = 1000, f2 = null, q = 1, a = 0.003, out = null } = {}) {
    const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const bq = ac.createBiquadFilter(); bq.type = type; bq.frequency.setValueAtTime(f, t); if (f2) bq.frequency.exponentialRampToValueAtTime(f2, t + dur); bq.Q.value = q;
    const g = envGain(t, a, dur, vol, out); s.connect(bq); bq.connect(g); s.start(t, Math.random()); s.stop(t + a + dur + 0.05); return s;
  }
  /* aanhoudend geluid met eigen in- en uitfade (raket, zaalgeroezemoes) */
  function swell(t, dur, { vol = 0.3, type = 'lowpass', f = 400, f2 = null, q = 0.7, fin = 0.3, fout = 0.6 } = {}) {
    const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const bq = ac.createBiquadFilter(); bq.type = type; bq.frequency.setValueAtTime(f, t); if (f2) bq.frequency.exponentialRampToValueAtTime(f2, t + dur); bq.Q.value = q;
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + fin); g.gain.setValueAtTime(vol, t + Math.max(fin, dur - fout)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(bq); bq.connect(g); g.connect(bus); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  const S = {
    kick: (t, v = 0.7) => { tone(t, 150, 0.22, { vol: v, f2: 42 }); noise(t, 0.02, { vol: v * 0.3, type: 'highpass', f: 3000 }); },
    snare: (t, v = 0.35) => { noise(t, 0.16, { vol: v, f: 1900, q: 0.8 }); tone(t, 210, 0.08, { vol: v * 0.5, f2: 160 }); },
    clap: (t, v = 0.3) => { for (let i = 0; i < 3; i++) noise(t + i * 0.011, 0.03, { vol: v, f: 1300, q: 1.4 }); noise(t + 0.033, 0.14, { vol: v * 0.8, f: 1200, q: 1 }); },
    boom: (t, v = 0.8) => { tone(t, 95, 1.2, { vol: v, f2: 30 }); noise(t, 1.4, { vol: v * 0.6, type: 'lowpass', f: 900, f2: 120 }); noise(t, 0.05, { vol: v * 0.4, type: 'highpass', f: 2000 }); },
    crash: (t, v = 0.3, dur = 1.6) => { noise(t, dur, { vol: v, type: 'highpass', f: 5000, q: 0.5 }); noise(t, dur * 0.6, { vol: v * 0.5, f: 9000, q: 0.6 }); },
    whoosh: (t, dur = 0.6, v = 0.25, up = true) => noise(t, dur, { vol: v, f: up ? 300 : 3000, f2: up ? 3500 : 300, q: 1.6, a: dur * 0.6 }),
    pop: (t, f = 700, v = 0.35) => tone(t, f, 0.09, { vol: v, f2: f * 0.3 }),
    thud: (t, v = 0.6) => { tone(t, 110, 0.25, { vol: v, f2: 50 }); noise(t, 0.12, { vol: v * 0.5, type: 'lowpass', f: 700 }); },
    click: (t, v = 0.25) => { noise(t, 0.015, { vol: v, type: 'highpass', f: 3500 }); tone(t, 1900, 0.02, { vol: v * 0.6 }); },
    tick: (t, v = 0.2, f = 2400) => { tone(t, f, 0.025, { vol: v, type: 'square', filt: [6000, 3000] }); },
    bell: (t, f = 880, v = 0.25, dur = 1.4) => { [[1, 1], [2.76, 0.4], [5.4, 0.2], [8.9, 0.08]].forEach(([m, g]) => tone(t, f * m, dur / m ** 0.4, { vol: v * g, a: 0.002 })); },
    sparkle: (t, v = 0.12, n = 8, len = 0.7) => { for (let i = 0; i < n; i++) S.bell(t + (i / n) * len + Math.random() * 0.04, 1800 + Math.random() * 2600, v, 0.5); },
    shutter: (t, v = 0.3) => { noise(t, 0.02, { vol: v, type: 'highpass', f: 2500 }); noise(t + 0.06, 0.03, { vol: v * 0.8, f: 1800, q: 2 }); },
    brass: (t, m, dur = 0.3, v = 0.18) => { const f = mtof(m); [-7, 7].forEach((dt) => tone(t, f, dur, { type: 'sawtooth', vol: v, a: 0.025, detune: dt, filt: [500, 3200] })); tone(t, f / 2, dur, { type: 'triangle', vol: v * 0.6, a: 0.02 }); },
    fanfare: (t, notes, v = 0.18) => notes.forEach(([dt, m, d]) => S.brass(t + dt, m, d, v)),
    stab: (t, ms, v = 0.14, dur = 0.35) => ms.forEach((m) => S.brass(t, m, dur, v)),
    whistle: (t, dur = 0.8, v = 0.07) => { const o = tone(t, 700, dur, { vol: v, f2: 2200, a: 0.05 }); const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 22; lg.gain.value = 40; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.1); },
    crackle: (t, dur = 1, v = 0.12, n = 26) => { for (let i = 0; i < n; i++) noise(t + Math.random() * dur, 0.012, { vol: v * (0.5 + Math.random()), type: 'highpass', f: 2500 + Math.random() * 4000 }); },
    firework: (t, v = 0.5) => { S.whistle(t, 0.75); S.boom(t + 0.8, v * 0.55); S.crackle(t + 0.85, 1.1, v * 0.25); },
    popper: (t, v = 0.4) => { noise(t, 0.05, { vol: v, f: 2500, q: 0.7 }); tone(t, 320, 0.06, { vol: v * 0.5, f2: 120 }); S.crackle(t + 0.05, 0.5, v * 0.2, 14); },
    drumroll: (t, dur, v = 0.22) => { const n = Math.floor(dur / 0.045); for (let i = 0; i < n; i++) noise(t + i * 0.045, 0.06, { vol: v * (0.35 + 0.65 * (i / n)), f: 1700 + (i % 2) * 300, q: 0.8 }); },
    applause: (t, dur, v = 0.22) => { const n = Math.floor(dur * 34); for (let i = 0; i < n; i++) { const p = i / n, e = p < 0.15 ? p / 0.15 : p > 0.7 ? (1 - p) / 0.3 : 1; noise(t + Math.random() * dur, 0.03 + Math.random() * 0.03, { vol: v * e * (0.4 + Math.random() * 0.6), f: 900 + Math.random() * 2200, q: 1.2 }); } swell(t, dur, { vol: v * 0.25, type: 'bandpass', f: 1500, q: 0.6, fin: dur * 0.15, fout: dur * 0.3 }); },
    splat: (t, v = 0.6) => { noise(t, 0.35, { vol: v, type: 'lowpass', f: 2200, f2: 200, q: 3 }); tone(t, 260, 0.3, { vol: v * 0.6, f2: 50 }); noise(t + 0.05, 0.5, { vol: v * 0.25, f: 600, q: 4 }); },
    hik: (t, v = 0.35) => { tone(t, 330, 0.14, { type: 'sawtooth', vol: v, f2: 560, a: 0.01, filt: [1500, 900] }); noise(t, 0.05, { vol: v * 0.4, f: 3000, q: 2 }); },
    kiss: (t, v = 0.3) => { tone(t, 1300, 0.07, { vol: v, f2: 600 }); noise(t + 0.06, 0.02, { vol: v * 0.8, type: 'highpass', f: 3000 }); },
    boing: (t, f = 180, v = 0.3) => { const o = tone(t, f, 0.45, { vol: v, type: 'triangle', f2: f * 2.4 }); const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 14; lg.gain.value = f * 0.12; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + 0.5); },
    ring: (t, v = 0.15) => { for (let i = 0; i < 12; i++) { const tt = t + i * 0.05; tone(tt, 1320, 0.04, { vol: v, type: 'triangle' }); tone(tt, 1650, 0.04, { vol: v * 0.7, type: 'triangle' }); } },
    beep: (t, f = 880, d = 0.12, v = 0.2) => tone(t, f, d, { vol: v, type: 'square', filt: [4000, 2000] }),
    chord: (t, ms, dur = 1.6, v = 0.08, type = 'triangle') => ms.forEach((m) => { tone(t, mtof(m), dur, { vol: v, type, a: 0.04 }); tone(t, mtof(m) * 1.003, dur, { vol: v * 0.6, type: 'sine', a: 0.06 }); }),
    marimba: (t, m, v = 0.25) => { tone(t, mtof(m), 0.35, { vol: v }); tone(t, mtof(m) * 4, 0.06, { vol: v * 0.3 }); },
    rumble: (t, dur, v = 0.4) => swell(t, dur, { vol: v, type: 'lowpass', f: 180, f2: 500, fin: 0.4, fout: 1.2 }),
    hoof: (t, v = 0.25) => { tone(t, 420, 0.05, { vol: v, f2: 260 }); noise(t, 0.03, { vol: v * 0.5, f: 1500, q: 2 }); },
    tuba: (t, m, v = 0.22) => tone(t, mtof(m), 0.28, { type: 'sawtooth', vol: v, a: 0.02, filt: [300, 700] }),
  };
  /* duif: roekoe */
  const coo = (t, v) => { tone(t, 540, 0.2, { type: 'triangle', vol: v, f2: 440, a: 0.03 }); tone(t + 0.24, 480, 0.36, { type: 'triangle', vol: v, f2: 320, a: 0.04 }); tone(t + 0.24, 960, 0.3, { type: 'sine', vol: v * 0.15, f2: 640, a: 0.04 }); };
  const JINGLE = [[0, 67, 0.14], [0.15, 72, 0.14], [0.3, 76, 0.14], [0.45, 79, 0.5]];
  const TATA = [[0, 72, 0.12], [0.13, 72, 0.12], [0.26, 72, 0.12], [0.4, 77, 0.55]];

  /* ---------- per animatie de momenten: P(t, fn) speelt fn op t seconden, E(per, off, fn, van, tot) herhaalt ---------- */
  const SCORE = {
    welkom: (P) => { P(0.1, (t) => { S.chord(t, [60, 64, 67, 72], 2.4, 0.05); S.sparkle(t + 0.2, 0.06, 6, 1.2); }); P(0.5, (t) => S.pop(t, 600, 0.2)); P(1.1, (t) => S.bell(t, 1046, 0.12)); },
    logo: (P) => { P(0, (t) => S.whoosh(t, 0.5, 0.2)); P(0.35, (t) => { S.bell(t, 784, 0.18); S.bell(t + 0.12, 1046, 0.15); S.sparkle(t + 0.2, 0.06); }); },
    draailogo: (P) => { P(0, (t) => S.whoosh(t, 0.6, 0.22)); P(0.5, (t) => { S.bell(t, 880, 0.16); S.sparkle(t + 0.1, 0.06); }); },
    allewiel: (P) => {
      [0.15, 0.8, 1.45].forEach((b, i) => P(b, (t) => { S.kick(t, 0.7); S.stab(t, [[60, 64, 67], [65, 69, 72], [67, 71, 74]][i], 0.13, 0.4); S.popper(t + 0.02, 0.35); S.popper(t + 0.05, 0.3); }));
      P(1.6, (t) => { S.fanfare(t, JINGLE, 0.16); S.crash(t + 0.45, 0.25); });
      P(2.0, (t) => S.applause(t, 3.5, 0.18));
    },
    brief: (P) => {
      P(0, (t) => S.whoosh(t, 0.8, 0.25)); P(0.85, (t) => S.thud(t, 0.4));
      /* lakzegel: kraakt en breekt */
      [1.58, 1.72, 1.9, 2.02, 2.14, 2.22].forEach((b, i) => P(b, (t) => { noise(t, 0.035, { vol: 0.2 + i * 0.03, type: 'highpass', f: 2600 + (i % 3) * 700 }); noise(t + 0.02, 0.05, { vol: 0.12, f: 1100 + i * 120, q: 2 }); }));
      P(2.35, (t) => { S.thud(t, 0.5); noise(t, 0.12, { vol: 0.5, f: 2200, f2: 900, q: 0.8 }); for (let i = 0; i < 9; i++) noise(t + 0.1 + i * 0.07 + (i % 3) * 0.02, 0.025, { vol: 0.13 * (1 - i / 11), type: 'highpass', f: 3000 + (i * 733) % 2200 }); });
      P(3.1, (t) => noise(t, 0.35, { vol: 0.2, f: 3000, f2: 1500, q: 0.8 })); P(3.6, (t) => noise(t, 0.6, { vol: 0.15, f: 2500, f2: 4500, q: 0.6, a: 0.2 }));
      P(4.4, (t) => { S.whoosh(t, 0.5, 0.15); S.fanfare(t + 0.3, TATA, 0.14); });
    },
    nieuws: (P, st, R) => {
      [0.2, 0.55, 0.9].forEach((b, i) => P(b, (t) => { S.kick(t, 0.6); S.stab(t, [[64, 67, 71], [62, 66, 69], [67, 71, 74]][i], 0.13, 0.3); }));
      P(1.3, (t) => S.crash(t, 0.2));
      for (let i = 0; i < 24; i++) { const tf = 0.3 + i * 0.27 + R(i) * 0.15; if (tf > 3 && R(i + 50) > 0.45) continue; P(tf, (t) => S.shutter(t, 0.22)); }
    },
    /* postduif: fladderen en roekoe, het rolletje valt, perkament rolt open, tata bij BEST VERKLEDE, twee pops bij de rozetten, en de duif roekoet af en toe */
    duif: (P) => {
      P(0.05, (t) => S.whoosh(t, 0.9, 0.16)); P(0.4, (t) => coo(t, 0.2)); P(1.5, (t) => S.whoosh(t, 0.4, 0.12)); P(1.95, (t) => S.thud(t, 0.3));
      P(2.2, (t) => noise(t, 0.65, { vol: 0.15, f: 2500, f2: 4500, q: 0.6, a: 0.2 })); P(2.85, (t) => S.fanfare(t, TATA, 0.15));
      [3.45, 3.8].forEach((b) => P(b, (t) => { S.pop(t, 700, 0.22); S.sparkle(t + 0.05, 0.05, 5, 0.8); }));
      [4.1, 7.3, 10.5, 13.7].forEach((b) => P(b, (t) => coo(t, 0.16)));
    },
    /* appelsienesjmiete: kort fanfaretje bij het bord; punten en winnaar klinken als je tikt */
    sjmiete: (P) => { P(0.1, (t) => S.whoosh(t, 0.5, 0.18)); P(0.45, (t) => { S.kick(t, 0.6); S.stab(t, [67, 71, 74], 0.13, 0.3); }); P(0.9, (t) => S.fanfare(t, JINGLE, 0.14)); },
    /* Vrijthof: zacht whoosh bij de kaart, vraag-toontjes bij het vastlopen, en een fanfare bij GEVONDEN (de harmonie speelt zelf de muziek) */
    merci: (P) => { /* droneshow: opstijgen, steek van de Jeugprins, steek van de adjudant, MERCI! met vonkenregen */
      P(0.1, (t) => S.chord(t, [48, 55, 60, 64], 5, 0.045)); P(1.1, (t) => S.whoosh(t, 2.4, 0.2)); [1.3, 1.7, 2.1, 2.5, 2.9].forEach((b) => P(b, (t) => S.sparkle(t, 0.05, 5, 0.8)));
      P(3.5, (t) => { S.chord(t, [60, 64, 67, 72], 3.6, 0.06); S.bell(t, 784, 0.14); S.sparkle(t + 0.1, 0.07, 7, 0.8); }); P(3.8, (t) => S.pop(t, 520, 0.2));
      P(7.2, (t) => { S.whoosh(t, 2.2, 0.18); S.sparkle(t + 0.6, 0.05, 6, 0.8); }); P(9.3, (t) => { S.chord(t, [62, 65, 69, 74], 3.6, 0.06); S.bell(t, 1046, 0.14); S.sparkle(t + 0.1, 0.07, 7, 0.8); }); P(9.4, (t) => S.pop(t, 600, 0.2));
      P(12.8, (t) => { S.whoosh(t, 2.2, 0.22); S.sparkle(t + 0.6, 0.05, 6, 0.8); }); P(15, (t) => { S.fanfare(t, JINGLE, 0.16); S.crash(t + 0.1, 0.22); S.crackle(t + 0.4, 2.6, 0.08); }); P(15.5, (t) => S.applause(t, 6, 0.24));
    },
    /* Mooswief: bij elk sprongetje een toontje hoger, boven een korte fanfare met vuurwerk (de muziek komt uit de zaal) */
    /* reporters op pad: het wijsje rijdt mee, toeter bij vertrek, belletje bij elke plaats */
    oppad: (P) => {
      const R = window.ZaalAnim.OP_R, E = window.ZaalAnim.OP_UIT; P(0.05, (t) => S.whoosh(t, 0.5, 0.16)); P(0.35, (t) => S.thud(t, 0.3)); P(0.6, (t) => S.thud(t, 0.4));
      P(1.15, (t) => { S.beep(t, 415, 0.13, 0.13); S.beep(t + 0.18, 415, 0.22, 0.13); });
      const W = [60, 64, 67, 72, 71, 67, 69, 65, 62, 65, 69, 67, 64, 60, 62, 67]; for (let i = 0, b = 1.6; b < E[1] - 0.2; i++, b += 0.24) { P(b, (t) => { if (i % 4 !== 3) S.marimba(t, W[i % 16], 0.12); if (i % 2 === 0) S.tuba(t, i % 4 ? 43 : 36, 0.1); }); }
      R.forEach((r, i) => { P(r[1], (t) => S.whoosh(t, 0.7, 0.07)); P(r[2], (t) => { S.thud(t, 0.35); S.bell(t + 0.08, [784, 880, 988, 1046, 1318][i], 0.16); S.bell(t + 0.2, [988, 1108, 1244, 1318, 1568][i], 0.12); }); });
      P(E[1], (t) => { S.fanfare(t, JINGLE, 0.15); S.crash(t + 0.45, 0.16); });
    },
    /* geheime foto's: sluipen, vier keer flits en klik, daarna het stempel */
    geheim: (P) => {
      [57, 60, 64, 60, 57, 60, 65, 63].forEach((m, i) => P(0.1 + i * 0.45, (t) => S.marimba(t, m, 0.12)));
      window.ZaalAnim.GH.flits.forEach((f) => { P(f - 0.3, (t) => S.beep(t, 2100, 0.05, 0.06)); P(f, (t) => { S.shutter(t, 0.45); S.whoosh(t + 0.12, 0.4, 0.12); }); P(f + 0.55, (t) => S.thud(t, 0.12)); });
      P(window.ZaalAnim.GH.stempel + 0.15, (t) => { S.thud(t, 0.7); S.stab(t, [45, 52, 57], 0.14, 0.7); }); P(window.ZaalAnim.GH.vraag, (t) => [57, 60, 63, 66].forEach((m, i) => S.marimba(t + i * 0.13, m, 0.16)));
    },
    mooswief: (P) => {
      for (let k = 0; k < 8; k++) P(0.44 + 0.98 * k, (t) => { S.whoosh(t, 0.5, 0.08); S.bell(t + 0.45, 392 * Math.pow(2, [0, 2, 4, 5, 7, 9, 11, 12][k] / 12), 0.1); });
      P(8.3, (t) => { S.crash(t, 0.2); S.fanfare(t, JINGLE, 0.16); S.popper(t + 0.05, 0.35); }); P(9.2, (t) => S.firework(t, 0.25)); P(11, (t) => S.firework(t, 0.2));
    },
    vrijthof: (P) => {
      P(0.2, (t) => S.whoosh(t, 0.6, 0.15));
      [9.2, 21.2].forEach((b) => P(b, (t) => { S.beep(t, 660, 0.12, 0.1); S.beep(t + 0.18, 520, 0.12, 0.1); }));
      P(38, (t) => { S.crash(t, 0.2); S.fanfare(t, JINGLE, 0.16); S.popper(t + 0.1, 0.3); });
    },
    /* ansichtkaart: zonder geluid (op verzoek) */
    kaart: () => {},
    live: (P) => {
      P(0, (t) => S.whoosh(t, 0.7, 0.22)); P(0.5, (t) => S.fanfare(t, [[0, 74, 0.1], [0.11, 79, 0.1], [0.22, 83, 0.35]], 0.12));
      P(0.8, (t) => S.stab(t, [55, 62, 67], 0.12, 0.5)); P(0.6, (t) => noise(t, 0.9, { vol: 0.08, f: 800, f2: 2400, q: 3, a: 0.3 }));
      P(1.4, (t) => { S.pop(t, 500, 0.35); S.thud(t + 0.05, 0.3); }); P(1.6, (t) => S.bell(t, 1318, 0.12));
    },
    timelapse: (P, st, R, E) => { P(0, (t) => S.whoosh(t, 0.6, 0.2)); P(0.4, (t) => { S.kick(t, 0.5); S.stab(t, [60, 65, 69], 0.1, 0.3); }); E(0.07, 0.5, (t, k) => S.tick(t, 0.12, k % 2 ? 2000 : 2600), 0.5, 3.5); P(0.5, (t) => noise(t, 3, { vol: 0.06, f: 600, f2: 3000, q: 4, a: 1.5 })); P(3.6, (t) => S.bell(t, 988, 0.15)); },
    loterij: (P, st) => {
      const n = Math.max(1, Math.min(6, String(st.num || '0').replace(/[^0-9]/g, '').length || 1)), stops = Array.from({ length: n }, (_, i) => 1.4 + i * 0.6), done = stops[n - 1] + 0.3;
      P(0.3, (t) => S.drumroll(t, done - 0.3, 0.2));
      stops.forEach((s, i) => P(s + 0.05, (t) => { S.thud(t, 0.35); S.bell(t + 0.02, mtof(72 + [0, 4, 7, 12, 16, 19][i]), 0.14, 0.8); }));
      P(done, (t) => { S.kick(t, 0.8); S.crash(t, 0.3); S.fanfare(t, JINGLE, 0.17); S.popper(t, 0.4); S.popper(t + 0.04, 0.4); });
      P(done + 0.9, (t) => S.applause(t, 4, 0.2));
    },
    prins: (P, st, R, E) => {
      if (!window.ZaalAnim.isPot(st)) { P(0, (t) => S.whoosh(t, 0.5, 0.2)); P(0.4, (t) => { S.fanfare(t, TATA, 0.16); S.crash(t + 0.4, 0.22); }); P(1.2, (t) => S.applause(t, 4, 0.2)); return; }
      const T = 0.6 + 11 * 0.42;
      P(0, (t) => S.whoosh(t, 0.6, 0.2));
      for (let i = 1; i <= 11; i++) P(0.6 + i * 0.42, (t) => { S.bell(t, mtof(60 + [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17][i - 1]), 0.16, 0.6); S.pop(t, 900, 0.12); });
      P(T - 1, (t) => S.rumble(t, 1.1, 0.35));
      P(T, (t) => { S.boom(t, 0.8); S.crash(t, 0.3); S.popper(t + 0.05, 0.4); });
      P(T + 0.3, (t) => { S.fanfare(t, JINGLE, 0.18); S.sparkle(t + 0.4, 0.08, 10, 1); });
      P(T + 1.5, (t) => S.applause(t, 5, 0.22));
    },
    applaus: (P, st) => {
      const word = String(st.aword || '').trim() || 'APPLAUS!';
      [...word].forEach((c, i) => P(0.18 + i * 0.07, (t) => S.pop(t, 500 + i * 70, 0.25)));
      P(0.6, (t) => { S.popper(t, 0.45); S.popper(t + 0.03, 0.45); S.stab(t, [60, 64, 67, 72], 0.12, 0.6); });
      P(0.7, (t) => S.applause(t, 6, 0.28));
    },
    act: (P, st, R, E) => {
      const li = Math.max(0, Math.min(4, st.loc | 0)), full = String(st.act || (window.ZaalAnim.LOCS[li] || {}).act || ''), name = full.split('·').pop().trim(), L = name.length;
      P(0, (t) => { S.whoosh(t, 0.9, 0.22); S.kick(t + 0.85, 0.4); });
      for (let i = 0; i < L; i++) if (name[i] !== ' ') P(0.35 + i * 0.05 + 0.3, (t) => S.tick(t, 0.07, 1500 + i * 40));
      const land = 0.35 + L * 0.05 + 0.3; P(land, (t) => { S.boom(t, 0.55); S.stab(t, [60, 64, 67, 72], 0.12, 0.6); });
      P(1.5, (t) => { S.popper(t, 0.4); S.popper(t + 0.04, 0.4); }); P(2.3, (t) => S.whoosh(t, 0.4, 0.15)); P(2.0, (t) => S.sparkle(t, 0.06, 8, 0.8));
      const END = 40;
      if (li === 0) { E(0.5, 2.5, (t, k) => { S.kick(t, 0.45); if (k % 2) S.clap(t, 0.15); noise(t + 0.25, 0.04, { vol: 0.06, type: 'highpass', f: 7000 }); }, 2.5, END); E(4, 2.5, (t) => S.sparkle(t, 0.05, 5, 0.5), 2.5, END); }
      if (li === 1) { E(5, 3.2, (t) => S.kiss(t, 0.3), 3, END); E(5, 4.5, (t) => S.firework(t, 0.35), 4, END); }
      if (li === 2) { E(6, 2.5, (t) => S.whoosh(t, 1.1, 0.25), 2.5, END); E(6, 3.6, (t) => S.splat(t, 0.6), 3, END); }
      if (li === 3) { const bass = [48, 55, 50, 55]; E(0.6, 2.4, (t, k) => { S.tuba(t, bass[k % 4], 0.18); S.snare(t + 0.3, 0.1); }, 2.4, END); }
      if (li === 4) { E(1.6, 2.6, (t) => S.firework(t, 0.4), 2.5, END); P(4, (t) => noise(t, 6, { vol: 0.06, type: 'lowpass', f: 300, f2: 900, a: 3 })); }
    },
    opkomst: (P, st, R, E) => {
      const ARR = 1.7;
      E(0.18, 0.3, (t, k) => S.hoof(t, 0.18 + (k % 3 === 0 ? 0.06 : 0)), 0.3, ARR);
      E(0.36, 0.3, (t, k) => (k % 2 ? S.snare(t, 0.14) : S.kick(t, 0.35)), 0.3, ARR);
      P(ARR, (t) => { S.boom(t, 0.6); S.crash(t, 0.28); S.fanfare(t, JINGLE, 0.18); });
      P(ARR + 0.2, (t) => S.boing(t, 200, 0.2));
      E(0.714, ARR + 0.8, (t, k) => { S.kick(t, 0.35); S.snare(t + 0.357, 0.12); if (k % 4 === 0) S.crash(t, 0.06, 0.6); }, ARR + 0.8, ARR + 10);
      P(ARR + 1, (t) => S.applause(t, 6, 0.2));
    },
    /* eigen animatie: geluidjes per regel (passend bij hoe hij binnenkomt) + één gekozen geluid */
    eigen: (P, st) => {
      const A = st.myA || {}, ZA = window.ZaalAnim, L = ZA && ZA.myLines ? ZA.myLines(A) : [], at = (l) => Math.max(0, +l.at || 0);
      const ends = L.map((l) => at(l) + ZA.myInDur(l)), end = ends.length ? Math.max(...ends) : 0.5, first = L.length ? Math.min(...L.map(at)) : 0;
      if (A.ls !== false) L.forEach((l) => {
        const t0 = at(l), n = String(l.t).replace(/\s/g, '').length, dt = Math.min(0.09, 2.2 / Math.max(1, n));
        if (l.fx === 'klap') { P(t0, (t) => S.whoosh(t, 0.25, 0.18, false)); P(t0 + 0.25, (t) => { S.kick(t, 0.7); S.thud(t, 0.5); }); }
        else if (l.fx === 'typ') { for (let i = 0; i < n; i++) P(t0 + i * dt, (t) => S.click(t, 0.28)); P(t0 + n * dt + 0.15, (t) => S.bell(t, 2093, 0.15, 1)); }
        else if (l.fx === 'letter') for (let i = 0; i < Math.min(n, 20); i++) P(t0 + i * dt * Math.max(1, n / 20), (t) => S.pop(t, 500 + (i % 6) * 120, 0.16));
        else if (l.fx === 'stuiter') for (let i = 0; i < Math.min(n, 14); i++) P(t0 + 0.35 + i * dt * 1.2 * Math.max(1, n / 14), (t) => S.boing(t, 160 + (i % 5) * 40, 0.14));
        else if (l.fx === 'wind') P(t0, (t) => noise(t, Math.min(2.5, n * dt + 0.8), { vol: 0.12, f: 400, f2: 1500, q: 1.2, a: 0.5 }));
        else if (l.fx === 'val') { P(t0, (t) => S.whoosh(t, 0.3, 0.16, false)); P(t0 + 0.32, (t) => S.thud(t, 0.45)); }
        else if (l.fx === 'neon') P(t0, (t) => { S.crackle(t, 0.7, 0.1, 14); tone(t + 0.6, 120, 1.5, { vol: 0.025, type: 'sawtooth', a: 0.05, filt: [400, 800] }); });
        else if (l.fx === 'zoom') P(t0, (t) => S.whoosh(t, 0.8, 0.18));
        else if (l.fx === 'zak') P(t0 + 0.9, (t) => tone(t, 300, 1.4, { vol: 0.12, type: 'triangle', f2: 140, a: 0.05 }));
        else { P(Math.max(0, t0 - 0.1), (t) => S.whoosh(t, 0.4, 0.15)); P(t0 + 0.3, (t) => S.pop(t, 650, 0.22)); }
      });
      const X = A.x || {};
      if (X.confetti) P(end + 0.1, (t) => { S.popper(t, 0.4); S.popper(t + 0.06, 0.35); });
      if (X.vuurwerk) { P(end, (t) => S.firework(t, 0.4)); P(end + 1.1, (t) => S.firework(t, 0.35)); }
      const g = A.snd || '';
      if (g === 'klap') P(end, (t) => { S.kick(t, 0.8); S.crash(t, 0.3, 1.6); });
      else if (g === 'badum') { P(end, (t) => S.snare(t, 0.4)); P(end + 0.3, (t) => { tone(t, 140, 0.3, { vol: 0.45, f2: 90 }); S.kick(t, 0.5); }); P(end + 0.6, (t) => { S.kick(t, 0.6); S.crash(t, 0.32, 1.8); }); }
      else if (g === 'trombone') [[0, 58, 0.4], [0.45, 57, 0.4], [0.9, 56, 0.4], [1.35, 55, 1.4]].forEach(([d0, m, d]) => P(end + d0, (t) => { const f = mtof(m); [-6, 6].forEach((dt) => { const o = tone(t, f, d, { type: 'sawtooth', vol: 0.15, a: 0.04, detune: dt, filt: [400, 1600] }); if (d > 1) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 6; lg.gain.value = f * 0.025; l.connect(lg); lg.connect(o.frequency); l.start(t + 0.2); l.stop(t + d + 0.1); } }); }));
      else if (g === 'drama') [[0, [50, 53, 57]], [0.6, [49, 52, 56]], [1.2, [38, 45, 50, 53]]].forEach(([d0, ms], i) => P(Math.max(0, first + d0), (t) => { S.stab(t, ms, 0.14, i === 2 ? 1.6 : 0.45); S.thud(t, 0.5); if (i === 2) S.boom(t, 0.5); }));
      else if (g === 'fanfare') P(end, (t) => S.fanfare(t, [[0, 67, 0.15], [0.15, 72, 0.15], [0.3, 76, 0.15], [0.45, 79, 0.7]], 0.15));
      else if (g === 'roffel') { P(0, (t) => S.drumroll(t, Math.max(0.6, end - 0.05), 0.22)); P(end, (t) => { S.kick(t, 0.7); S.crash(t, 0.3, 1.6); }); }
      else if (g === 'applaus') P(end, (t) => S.applause(t, 4, 0.22));
      else if (g === 'krekels') [0.8, 1.7, 2.6, 3.4].forEach((d0) => P(d0, (t) => { for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) tone(t + i * 0.35 + j * 0.035, 4300, 0.025, { vol: 0.06 }); }));
      else if (g === 'tada') P(end, (t) => { S.stab(t, [60, 64, 67], 0.12, 0.15); S.stab(t + 0.18, [65, 69, 72, 77], 0.14, 0.9); S.sparkle(t + 0.2, 0.06); });
    },
    paparazzi: (P, st) => {
      const T = (window.ZaalAnim && window.ZaalAnim.papaT) ? window.ZaalAnim.papaT(st) : { N: 5, step: 0.5, at: (i) => 0.85 + i * 0.5, last: 3.35 }, mv = T.mv || Math.min(0.32, T.step * 0.62);
      P(0, (t) => S.whoosh(t, 0.55, 0.14));                                                          // rolletje schuift in beeld
      for (let i = 0; i <= T.N; i++) { const at = T.at(i), n = Math.max(2, Math.round(mv / 0.07));
        P(at - mv, (t) => { for (let j = 0; j < n; j++) S.tick(t + j * 0.06, 0.07, 1400 + j * 60); });   // doorspoelen: rrrt
        P(at, (t) => { S.shutter(t, i === T.N ? 0.5 : 0.35); if (i < T.N) S.pop(t + 0.05, 700 + (i % 6) * 90, 0.1); }); }
      P(T.last, (t) => { S.kick(t, 0.6); S.crash(t, 0.25, 1.4); S.stab(t + 0.05, [55, 62, 67, 71], 0.13, 0.6); S.sparkle(t + 0.15, 0.06, 6, 0.6); });
      P(T.last + 0.9, (t) => S.whoosh(t, 0.4, 0.12));
      [1.8, 2.6, 3.3].forEach((d) => P(T.last + d, (t) => S.shutter(t, 0.22)));
    },
    tekst: (P) => { P(0.1, (t) => S.whoosh(t, 0.5, 0.18)); P(0.55, (t) => { S.pop(t, 650, 0.25); S.bell(t + 0.05, 1046, 0.12); }); },
    elfelf: (P, st, R, E, X) => {
      P(0, (t) => S.whoosh(t, 0.7, 0.18)); P(0.3, (t) => S.bell(t, 880, 0.12));
      /* op de wandklok: de laatste 11 tellen piepen, op 14.11 de knal */
      for (let i = 11; i >= 1; i--) X(-i, (t) => { S.beep(t, i <= 3 ? 1320 : 880, 0.14, i <= 3 ? 0.22 : 0.15); S.kick(t, 0.25); });
      X(-1.6, (t) => S.drumroll(t, 1.55, 0.2));
      X(0, (t) => { S.boom(t, 0.9); S.crash(t, 0.35, 2.2); S.fanfare(t + 0.1, JINGLE, 0.2); });
      [0, 0.7, 1.4].forEach((d) => X(d, (t) => { S.popper(t, 0.4); S.popper(t + 0.03, 0.35); }));
      X(1.6, (t) => S.applause(t, 6, 0.25));
    },
    brievenbus: (P) => {
      P(0.2, (t) => { S.click(t, 0.3); tone(t, 900, 0.12, { vol: 0.12, type: 'triangle', f2: 600 }); }); P(0.4, (t) => S.whoosh(t, 0.8, 0.15, false));
      P(1.3, (t) => S.thud(t, 0.35)); P(1.35, (t) => noise(t, 0.3, { vol: 0.15, f: 3000, f2: 1600, q: 0.8 }));
      P(1.9, (t) => noise(t, 0.5, { vol: 0.14, f: 2500, f2: 4500, q: 0.6, a: 0.15 })); P(2.3, (t) => { S.bell(t, 1046, 0.14); S.sparkle(t + 0.1, 0.06, 6, 0.6); });
    },
    onthul: (P, st) => {
      const pot = window.ZaalAnim.isPot(st), K = window.ZaalAnim.KLUIS, V = pot ? 2.4 : K.naam;
      if (!pot) { /* de kluis: neerploffen, wiel ratelt, drie sloten, zware deur, goud licht */
        P(0.38, (t) => S.thud(t, 0.5));
        K.klik.forEach((k, i) => { for (let j = 0; j < 9; j++) P(k - 0.62 + j * 0.062, (t) => S.tick(t, 0.1, 1500 + (i % 2 ? -1 : 1) * j * 40)); P(k, (t) => { S.click(t, 0.45); S.thud(t + 0.02, 0.35); S.bell(t + 0.05, [659, 784, 988][i], 0.14); }); });
        P(3.25, (t) => S.rumble(t, 1.6, 0.35)); P(K.open, (t) => { tone(t, 120, 1.4, { type: 'sawtooth', vol: 0.05, f2: 75, filt: [500, 250] }); S.whoosh(t, 1.4, 0.16); });
        P(K.open + 0.5, (t) => { S.chord(t, [72, 76, 79, 84], 3, 0.06, 'sine'); S.sparkle(t + 0.2, 0.07, 14, 2); }); P(K.wijd, (t) => S.thud(t, 0.35)); P(K.naam - 1, (t) => S.whoosh(t, 1, 0.2));
      } else {
      P(0, (t) => S.rumble(t, 1.7, 0.35)); P(0.2, (t) => { S.click(t, 0.35); S.thud(t + 0.08, 0.25); });
      P(0.8, (t) => tone(t, 140, 0.8, { type: 'sawtooth', vol: 0.06, f2: 90, filt: [600, 300] }));
      P(1.6, (t) => { S.thud(t, 0.45); S.chord(t, [72, 76, 79, 84], 2.5, 0.06, 'sine'); S.sparkle(t + 0.1, 0.07, 10, 1.2); });
      }
      const name = String(st.pname || 'Naam'); const lines = name.split(/\s*\n\s*|\s{2,}/); const n = Math.min(40, (lines[0] || name).length);
      P(V, (t) => S.drumroll(t, Math.max(0.4, 0.4 + n * 0.11), 0.16));
      for (let i = 0; i < n; i++) P(V + 0.4 + i * 0.11, (t) => S.tick(t, 0.1, 1800 + i * 25));
      const done = V + 0.4 + n * 0.11 + 0.3;
      P(done, (t) => { S.boom(t, 0.7); S.crash(t, 0.3); S.fanfare(t, JINGLE, 0.18); S.popper(t, 0.4); });
      P(done + 0.5, (t) => { S.firework(t, 0.4); S.firework(t + 0.9, 0.35); });
      P(done + 1, (t) => S.applause(t, 6, 0.24));
    },
    /* gsm: eigen beltoontje in de stijl van een oude gsm (blokgolf), drie keer, daarna een klikje als er wordt opgenomen */
    gsm: (P, st, R, E) => {
      const M = [[76, 0.12], [74, 0.12], [66, 0.24], [68, 0.24], [73, 0.12], [71, 0.12], [62, 0.24], [64, 0.24], [71, 0.12], [69, 0.12], [61, 0.24], [64, 0.24], [69, 0.5]];
      E(2.2, 0.5, (t) => { let a = 0; for (const [m, d] of M) { S.beep(t + a, mtof(m), d * 0.9, 0.13); a += d; } }, 0.5, 6.4);
      P(6.5, (t) => { noise(t, 0.03, { vol: 0.3, f: 2500, q: 2 }); S.bell(t + 0.08, 1318, 0.08); });
    },
    meter: (P) => { P(0, (t) => { S.bell(t, 988, 0.15); S.bell(t + 0.15, 1318, 0.15); }); }, // daarna stil: de microfoon meet de zaal
    videobel: (P, st, R, E) => { E(1.4, 0.3, (t) => S.ring(t, 0.14), 0.3, 3.2); E(1.4, 1.0, (t) => S.ring(t, 0.14), 1.0, 3.2); P(3.2, (t) => { S.marimba(t, 72, 0.2); S.marimba(t + 0.09, 79, 0.2); S.marimba(t + 0.18, 84, 0.22); }); },
    raket: (P) => {
      P(0, (t) => S.whoosh(t, 0.5, 0.15)); [0.6, 1.6, 2.6].forEach((a, i) => P(a, (t) => S.beep(t, [660, 660, 990][i], 0.2, 0.22)));
      P(3.3, (t) => S.drumroll(t, 0.3, 0.15)); P(3.6, (t) => { S.boom(t, 0.8); S.rumble(t, 3, 0.55); S.fanfare(t + 0.2, TATA, 0.16); });
      P(6.4, (t) => { S.whoosh(t, 2, 0.15); S.sparkle(t + 0.3, 0.05, 12, 1.8); S.chord(t, [64, 71, 76], 2.2, 0.05, 'sine'); });
      P(8.8, (t) => noise(t, 1.8, { vol: 0.12, f: 2000, f2: 300, q: 1.5, a: 1.2 })); P(10.6, (t) => S.thud(t, 0.6));
      [11.2, 11.8, 12.4].forEach((a) => P(a, (t) => S.boing(t, 160, 0.18)));
      P(12.9, (t) => { noise(t, 0.4, { vol: 0.15, f: 1200, q: 1 }); S.bell(t + 0.3, 1046, 0.15); });
      P(13.6, (t) => { S.fanfare(t, JINGLE, 0.18); S.crash(t + 0.45, 0.25); }); P(14.3, (t) => S.applause(t, 5, 0.2));
    },
    slot: (P, st, R, E) => {
      P(0, (t) => S.whoosh(t, 0.6, 0.2)); P(0.55, (t) => { S.kick(t, 0.6); S.stab(t, [60, 64, 67], 0.12, 0.4); }); P(0.8, (t) => S.sparkle(t, 0.07, 8, 0.6));
      P(1.5, (t) => { S.boom(t, 0.6); S.fanfare(t, JINGLE, 0.18); S.crash(t + 0.45, 0.28); });
      E(1.4, 1.6, (t, k) => S.firework(t, 0.35 + (k % 3) * 0.05), 1.6, 17);
      P(2.2, (t) => S.applause(t, 7, 0.24));
      /* daarna één ronde zachtjes mee met de andere beelden; is alles geweest, dan blijft het stil terwijl de zaal leegloopt */
      P(18, (t) => S.whoosh(t, 0.6, 0.12)); P(18.7, (t) => { S.stab(t, [60, 64, 67], 0.1, 0.4); S.sparkle(t + 0.2, 0.04, 8, 0.6); });
      E(0.5, 0, (t, k) => { tone(t, mtof([43, 50, 43, 47][k & 3]), 0.2, { type: 'triangle', vol: 0.13 }); if (k & 1) S.marimba(t, [67, 71, 74, 71][(k >> 1) & 3], 0.06); }, 19.5, 35);
      P(36, (t) => S.whoosh(t, 0.6, 0.12)); P(36.6, (t) => S.stab(t, [62, 65, 69], 0.1, 0.4));
      for (let i = 0; i < 5; i++) P(37.5 + ((i + 0.5) / 5 + 0.1) / 1.22 * 5.2, (t) => { S.pop(t, 520 + i * 70, 0.16); S.marimba(t, [72, 74, 76, 79, 84][i], 0.16); });
      P(45, (t) => S.sparkle(t, 0.05, 10, 0.9));
      P(52, (t) => S.whoosh(t, 0.6, 0.1, false)); [67, 64, 64, 65, 62, 60].forEach((m, i) => P(53.2 + i * 0.55, (t) => S.bell(t, mtof(m), 0.09)));
      for (let i = 0; i < 6; i++) P(55.4 + i * 1.15, (t) => S.pop(t, 900 - i * 90, 0.07));
      P(60.5, (t) => S.chord(t, [60, 64, 67], 3, 0.05, 'sine'));
    },
  };

  /* ---------- meelopen met de zaal-tv ---------- */
  let cur = null, lastU = 0, lastWall = 0;
  function tick() {
    if (!cfg.on || window.regiebankStil || !window.ZaalAnim?.uOf || !window.regiebankZaalLive) return;
    const st = window.regiebankZaal; if (!st || !st.scene) return;
    const c = ctx(); if (!c || c.state !== 'running') return;
    const now = Date.now(), key = st.scene + ':' + st.t0;
    const u = window.ZaalAnim.uOf(st, now), LOOK = 0.08;
    if (key !== cur) {
      const fresh = now - (st.t0 || 0) < 1500; // net gestart: vanaf 0; anders (pagina herladen) niets inhalen
      cur = key; newBus(st.scene); lastU = fresh ? -0.001 : u + LOOK; lastWall = now / 1000 + LOOK;
      if (!fresh) return;
    }
    const sc = SCORE[st.scene]; if (!sc) { lastU = u + LOOK; return; }
    const u1 = u + LOOK; if (st.scene === 'vrijthof' && u1 > lastU + 1.5) lastU = u; // GEVONDEN gedrukt: het stuk ertussen niet inhalen
    const u0 = lastU, base = c.currentTime;
    if (u1 < u0 - 0.5) { lastU = u1; return; } // tijd sprong terug (prins: tik teruggenomen)
    const at = (tt) => base + Math.max(0, tt - u);
    const P = (tt, fn) => { if (tt > u0 && tt <= u1) try { fn(at(tt)); } catch (e) { /* */ } };
    const E = (per, off, fn, from = 0, to = 1e9) => { const k = Math.floor((u1 - off) / per); for (let j = k; j >= k - 1; j--) { const tt = off + j * per; if (tt > u0 && tt <= u1 && tt >= from && tt < to) try { fn(at(tt), j); } catch (e) { /* */ } } };
    /* X: op de wandklok, ten opzichte van de doeltijd (aftellen naar 14.11) */
    const wall = now / 1000, w0 = lastWall, w1 = wall + LOOK;
    const X = (dt, fn) => {
      if (+st.rekp) return; // aftellen staat stil
      const tt = window.ZaalAnim.tgtAt(st, now).T / 1000 + dt; if (tt > w0 && tt <= w1) try { fn(base + Math.max(0, tt - wall)); } catch (e) { /* */ }
    };
    if (!cfg.mute[st.scene]) sc(P, st, window.ZaalAnim.rnd, E, X);
    lastU = Math.max(u0, u1); lastWall = w1;
  }
  setInterval(tick, 30);

  /* ---------- bediening (in het paneel Zaal-tv) ---------- */
  /* geluid per animatie uit/aan (ook het filmgeluid van intro-film en EBU-intro) */
  const isMuted = (k) => !!cfg.mute[k];
  function setMute(k, m) { if (m) cfg.mute[k] = true; else delete cfg.mute[k]; saveCfg(); if (m && bus && cur && cur.split(':')[0] === k) { try { bus.gain.setTargetAtTime(0, ac.currentTime, 0.05); } catch (e) { /* */ } } }
  function setOn(v) { cfg.on = !!v; saveCfg(); if (master) master.gain.setTargetAtTime(cfg.on ? cfg.vol : 0, ac.currentTime, 0.05); }
  function setVol(v) { cfg.vol = Math.max(0, Math.min(1, +v)); saveCfg(); if (master && cfg.on) master.gain.setTargetAtTime(cfg.vol, ac.currentTime, 0.05); }
  function test() { const c = ctx(); if (!c) return; newBus(); const t = c.currentTime + 0.05; S.kick(t); S.fanfare(t, JINGLE, 0.17); S.crash(t + 0.45, 0.25); }
  document.addEventListener('change', (e) => { if (e.target.matches?.('[data-sfxon]')) setOn(e.target.checked); if (e.target.matches?.('[data-sfxmute]')) { setMute(e.target.dataset.sfxmute, !e.target.checked); window.dispatchEvent(new CustomEvent('regiebank-sfxmute')); } });
  document.addEventListener('input', (e) => { if (e.target.matches?.('[data-sfxvol]')) { setVol(e.target.value / 100); const o = e.target.parentElement?.querySelector('output'); if (o) o.textContent = Math.round(cfg.vol * 100) + '%'; } });
  document.addEventListener('click', (e) => { if (e.target.closest?.('[data-sfxtest]')) { e.preventDefault(); test(); } });
  /* offline opnemen van één animatie (voor voorbeeldfilmpjes en testen) */
  function renderScore(scene, st, dur, xAt = 3) {
    const keep = { ac, master, bus, noiseBuf }, SR = 44100, oc = new OfflineAudioContext(2, Math.ceil(SR * dur), SR);
    ac = oc; noiseBuf = oc.createBuffer(1, SR * 2, SR); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const comp = oc.createDynamicsCompressor(); comp.threshold.value = -10; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.2;
    master = oc.createGain(); master.gain.value = 0.8 * 0.6; master.connect(comp); comp.connect(oc.destination); bus = oc.createGain(); bus.gain.value = GAIN[scene] || 1; bus.connect(master);
    const P = (tt, fn) => { if (tt >= 0 && tt < dur) fn(tt); };
    const E = (per, off, fn, from = 0, to = 1e9) => { for (let j = Math.ceil((Math.max(from, 0) - off) / per); ; j++) { const tt = off + j * per; if (tt >= Math.min(to, dur)) break; if (tt >= from) fn(tt, j); } };
    const X = (dt, fn) => P(xAt + dt, fn);
    try { SCORE[scene](P, { scene, ...st }, window.ZaalAnim.rnd, E, X); } finally { ({ ac, master, bus, noiseBuf } = keep); }
    return oc.startRendering();
  }
  /* huisstijl: vast geluidje als een graphic (naambalk, lichtkrant, aftelklok, pauzescherm) in of uit beeld gaat */
  function gfx(on) {
    if (!cfg.on || cfg.mute.gfx) return; const c = ctx(); if (!c || c.state !== 'running' || !master) return;
    const t = c.currentTime + 0.01;
    if (on) { noise(t, 0.32, { vol: 0.12, f: 400, f2: 4200, q: 1.4, a: 0.2, out: master }); tone(t + 0.2, 1568, 0.5, { vol: 0.07, out: master }); tone(t + 0.2, 2349, 0.35, { vol: 0.035, out: master }); }
    else noise(t, 0.28, { vol: 0.08, f: 3200, f2: 350, q: 1.4, a: 0.12, out: master });
  }
  /* bumper tussen twee animaties (zaal-tv-overgang 'Bumper'): whoosh, knal, en een whoosh bij het openen */
  let lastBump = 0;
  function bumpTick() {
    if (!cfg.on || window.regiebankStil || cfg.mute.bumper) return; const st = window.regiebankZaal; if (!st || !st.t0 || !window.regiebankZaalLive) return;
    if (st.t0 === lastBump || !window.ZaalAnim?.bumpOf?.(st)) return;
    lastBump = st.t0; if (Date.now() - st.t0 > 400) return;
    const c = ctx(); if (!c || c.state !== 'running' || !master) return; const t = c.currentTime + 0.01, o = { out: master };
    noise(t, 0.5, { vol: 0.16, f: 300, f2: 3800, q: 1.5, a: 0.35, ...o }); tone(t + 0.42, 70, 0.6, { vol: 0.35, f2: 40, ...o }); noise(t + 0.42, 0.5, { vol: 0.1, f: 5000, q: 0.5, ...o });
    tone(t + 0.55, 1046, 0.5, { vol: 0.06, ...o }); tone(t + 0.62, 1568, 0.5, { vol: 0.05, ...o });
    noise(t + 1.15, 0.45, { vol: 0.13, f: 3500, f2: 400, q: 1.5, a: 0.25, ...o });
  }
  setInterval(bumpTick, 40);
  /* appelsienesjmiete: een punt (plop + belletje) of de winnaar (tata, bekken, applaus) — los van de animatie, op het moment dat je tikt */
  /* aanloopje, KLAP (0,72 s), roffel, en dan HEEL SITTARD! */
  function sjWin(t) { S.whoosh(t + 0.3, 0.4, 0.22); S.boom(t + 0.72, 0.5); S.crash(t + 0.72, 0.18, 0.8); S.splat(t + 0.76, 0.25); S.drumroll(t + 1.0, 0.65, 0.12); S.kick(t + 1.88, 0.7); S.fanfare(t + 1.88, TATA, 0.17); S.crash(t + 2.3, 0.22); S.applause(t + 2.1, 4, 0.18); S.boing(t + 2.75, 180, 0.12); }
  function sj(kind) {
    if (!cfg.on || cfg.mute.sjmiete) return; const c = ctx(); if (!c || c.state !== 'running' || !master) return; if (!bus) newBus(); const t = c.currentTime + 0.02;
    if (kind === 'win') sjWin(t);
    else { S.pop(t, 520, 0.3); S.thud(t + 0.42, 0.35); S.bell(t + 0.5, 1046, 0.14); S.bell(t + 0.62, 1318, 0.12); }
  }
  window.RegieSfx = { get cfg() { return { ...cfg, mute: { ...cfg.mute } }; }, isMuted, setMute, setOn, setVol, test, SCORE: Object.keys(SCORE), _S: S, _ctx: ctx, _score: SCORE, renderScore, gfx, sj, sjWin };
})();
