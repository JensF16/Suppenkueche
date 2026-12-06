/* ==========================================================
   SUPPENKÜCHE AALEN – Geräusche
   Alle Geräusche werden mit WebAudio im Browser erzeugt: keine Sound-Dateien, keine fremden Aufnahmen, keine Lizenzen.
   Tonale Geräusche (Ding, Gong, Glocke, Fanfare) liegen in C-Dur, damit sie später zur Musik passen.

   SKSound.unlock()            nach einer Berührung aufrufen (iPhone gibt Ton erst danach frei)
   SKSound.play(name, vol)     einzelnes Geräusch, vol 0…1 (Helfer z. B. leiser)
   SKSound.setLoop(name, lvl)  Dauergeräusch (z. B. 'hiss'), lvl 0 = aus
   SKSound.silence()           alle Dauergeräusche aus (Pause, Menüs)
   SKSound.setEnabled(v) / .enabled / .toggle()   Geräusche an/aus (gespeichert unter 'suppenkueche.ton')
   SKSound.musicBus()          eigener Lautstärkeweg für die spätere Musik
   ========================================================== */
(function () {
  'use strict';

  const KEY = 'suppenkueche.ton';
  let on = true;
  try { on = localStorage.getItem(KEY) !== '0'; } catch (e) {}

  let ac = null, master = null, sfx = null, music = null, noiseBuf = null, brownBuf = null;
  const loops = {};
  const lastPlay = {};
  let voices = 0;
  const MAX_VOICES = 14;

  // Töne in C-Dur
  const N = { C5: 523.25, E5: 659.25, G5: 783.99, A5: 880, C6: 1046.5, E6: 1318.51, G6: 1567.98 };
  const rnd = (a, b) => a + Math.random() * (b - a);

  function init() {
    if (ac) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    // iPhone: Lautlos-Schalter beachten und andere Wiedergabe (z. B. Musik-App) nicht unterbrechen
    try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) {}
    ac = new AC();
    const comp = ac.createDynamicsCompressor();                 // fängt Spitzen ab, wenn viel gleichzeitig passiert
    comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.25;
    master = ac.createGain(); master.gain.value = on ? 1 : 0;
    master.connect(comp); comp.connect(ac.destination);
    sfx = ac.createGain(); sfx.gain.value = 0.6; sfx.connect(master);
    music = ac.createGain(); music.gain.value = 0.35; music.connect(master);
    const len = ac.sampleRate * 2;
    noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    brownBuf = ac.createBuffer(1, len, ac.sampleRate);
    const b = brownBuf.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; b[i] = last * 3.5; }
    return true;
  }
  function unlock() {
    if (!init()) return;
    if (on && !document.hidden && ac.state !== 'running') ac.resume().catch(() => {});
  }
  document.addEventListener('visibilitychange', () => {
    if (!ac) return;
    if (document.hidden) ac.suspend().catch(() => {});
    else if (on) ac.resume().catch(() => {});
  });

  // ---------- Bausteine ----------
  // Hüllkurve: kurz anschwellen, dann abklingen
  function env(g, t, a, peak, d) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  function track(node, end) {
    voices++;
    node.onended = () => { voices--; };
    node.stop(end);
  }
  // Ton: o = { type, f, f2, t, a, d, v, lp }
  function tone(out, o) {
    const t = o.t, a = o.a || 0.005, d = o.d || 0.2;
    const osc = ac.createOscillator(), g = ac.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + a + d);
    env(g, t, a, o.v || 0.3, d);
    let n = osc;
    if (o.lp) { const fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = o.lp; osc.connect(fl); n = fl; }
    n.connect(g); g.connect(out);
    osc.start(t); track(osc, t + a + d + 0.05);
  }
  // Rauschen durch einen Filter: o = { t, a, d, v, type, f, f2, q }
  function noise(out, o) {
    const t = o.t, a = o.a || 0.005, d = o.d || 0.1;
    const src = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = noiseBuf;
    fl.type = o.type || 'bandpass';
    fl.frequency.setValueAtTime(o.f || 1000, t);
    if (o.f2) fl.frequency.exponentialRampToValueAtTime(o.f2, t + a + d);
    fl.Q.value = o.q || 1;
    env(g, t, a, o.v || 0.3, d);
    src.connect(fl); fl.connect(g); g.connect(out);
    src.start(t, Math.random() * 1.5); track(src, t + a + d + 0.05);
  }
  // Glocke: Grundton plus zwei leise, unharmonische Obertöne
  function bell(out, f, t, v, d) {
    tone(out, { f, t, a: 0.003, d, v });
    tone(out, { f: f * 2.76, t, a: 0.002, d: d * 0.4, v: v * 0.22 });
    tone(out, { f: f * 5.4, t, a: 0.001, d: d * 0.18, v: v * 0.08 });
  }
  // eine Münze: kurzes Klicken plus drei unharmonische Teiltöne
  function clink(out, t, v) {
    const f = rnd(2300, 4200);
    tone(out, { f, t, a: 0.001, d: rnd(0.05, 0.14), v });
    tone(out, { f: f * 1.47, t, a: 0.001, d: rnd(0.04, 0.09), v: v * 0.6 });
    tone(out, { f: f * 2.09, t, a: 0.001, d: rnd(0.02, 0.05), v: v * 0.35 });
    noise(out, { t, a: 0.001, d: 0.012, v: v * 0.8, type: 'highpass', f: 5000 });
  }
  function coins(out, t, n, v) {
    for (let i = 0; i < n; i++) clink(out, t + i * rnd(0.04, 0.07), v * rnd(0.7, 1));
  }

  // ---------- Geräusche ----------
  // gap: Mindestabstand in Sekunden zwischen zwei gleichen Geräuschen; low: wird bei vielen Stimmen weggelassen
  const SOUNDS = {
    chop: { gap: 0.06, low: true, n: 0, fn(o, t) {                 // Messer: Schnitt, Klopfen auf dem Brett, ab und zu Kratzen
      this.n++;
      noise(o, { t, a: 0.002, d: 0.035, v: 0.32, f: 6500, f2: 2600, q: 1.5 });            // Klinge geht durch
      for (let i = 0; i < 3; i++) noise(o, { t: t + rnd(0, 0.03), a: 0.001, d: 0.008, v: 0.18, type: 'highpass', f: 3500 });   // knackiges Gemüse
      noise(o, { t: t + 0.03, a: 0.002, d: 0.04, v: 0.22, f: rnd(1600, 2200), q: 1 });     // Klinge trifft das Brett
      tone(o, { f: rnd(150, 190), f2: 100, t: t + 0.03, a: 0.002, d: 0.05, v: 0.22 });      // leises Klopfen
      if (this.n % 4 === 0) noise(o, { t: t + 0.07, a: 0.03, d: 0.16, v: 0.16, f: 2400, f2: 3600, q: 2.5 });   // Zutaten zusammenkratzen
    } },
    bubble: { gap: 0.03, low: true, fn(o, t) {                     // Blubbern im Kochtopf: kleine und große Blasen, oft mehrere
      const n = Math.random() < 0.4 ? 2 + Math.floor(Math.random() * 2) : 1;
      for (let i = 0; i < n; i++) {
        const big = Math.random() < 0.35;
        const f = big ? rnd(140, 280) : rnd(450, 1000);
        tone(o, { f, f2: f * rnd(1.6, 2.8), t: t + i * rnd(0.03, 0.08), a: 0.004, d: big ? rnd(0.07, 0.12) : rnd(0.025, 0.05), v: big ? 0.2 : 0.11 });
      }
    } },
    plop: { gap: 0.08, fn(o, t) {                                  // Zutaten in den Topf
      tone(o, { f: 420, f2: 110, t, a: 0.005, d: 0.16, v: 0.45 });
      noise(o, { t, a: 0.005, d: 0.18, v: 0.22, type: 'lowpass', f: 900 });
    } },
    ding: { gap: 0.2, fn(o, t) { bell(o, N.C6, t, 0.32, 1.1); } }, // Suppe fertig (Küchenwecker)
    burnt: { gap: 0.2, fn(o, t) {                                  // Angebrannt: Puff und tiefer Ton
      noise(o, { t, a: 0.01, d: 0.5, v: 0.45, type: 'lowpass', f: 2500, f2: 200 });
      tone(o, { f: 120, f2: 60, t, a: 0.01, d: 0.4, v: 0.35 });
    } },
    scrub: { gap: 0.05, low: true, fn(o, t) {                      // Topf putzen
      noise(o, { t, a: 0.03, d: 0.09, v: 0.2, f: rnd(2600, 3400), q: 0.8 });
    } },
    pour: { gap: 0.15, fn(o, t) {                                  // Gluckern beim Umfüllen
      for (let i = 0; i < 4; i++) { const f = rnd(240, 360); tone(o, { f, f2: f * 2, t: t + i * 0.07, a: 0.005, d: 0.06, v: 0.26 }); }
      noise(o, { t, a: 0.02, d: 0.3, v: 0.1, type: 'lowpass', f: 700 });
    } },
    ladle: { gap: 0.06, fn(o, t) {                                 // Kelle / Schale
      noise(o, { t, a: 0.005, d: 0.1, v: 0.26, type: 'lowpass', f: 1400 });
      tone(o, { f: 300, f2: 180, t, a: 0.005, d: 0.08, v: 0.22 });
    } },
    serve: { gap: 0.08, fn(o, t) {                                 // Gast bedient: Zwei-Ton-Gong G → C
      tone(o, { type: 'triangle', f: N.G5, t, a: 0.005, d: 0.35, v: 0.22 });
      tone(o, { type: 'triangle', f: N.C6, t: t + 0.11, a: 0.005, d: 0.45, v: 0.22 });
    } },
    coins: { gap: 0.08, fn(o, t) { coins(o, t, 3, 0.1); } },       // Trinkgeld
    sigh: { gap: 0.3, fn(o, t) {                                   // Gast geht: hörbares Ausatmen „haaah“ mit fallender Stimme
      const f0 = rnd(130, 240), dur = rnd(0.65, 0.85);
      const formants = [[rnd(650, 800), 520], [rnd(1100, 1300), 880], [2500, 2300]];   // Vokal „a“ → „o“
      const voice = ac.createOscillator(); voice.type = 'sawtooth';
      voice.frequency.setValueAtTime(f0 * 1.12, t); voice.frequency.exponentialRampToValueAtTime(f0 * 0.78, t + dur);
      const breath = ac.createBufferSource(); breath.buffer = noiseBuf;
      const vg = ac.createGain(), bg = ac.createGain(), g = ac.createGain();
      vg.gain.value = 0.05; bg.gain.value = 0.55;
      voice.connect(vg); breath.connect(bg);
      formants.forEach(([f1, f2], i) => {
        const fl = ac.createBiquadFilter(); fl.type = 'bandpass'; fl.Q.value = i === 2 ? 6 : 9;
        fl.frequency.setValueAtTime(f1, t); fl.frequency.linearRampToValueAtTime(f2, t + dur);
        vg.connect(fl); bg.connect(fl);
        const fg = ac.createGain(); fg.gain.value = i === 2 ? 0.3 : 1; fl.connect(fg); fg.connect(g);
      });
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.5, t + 0.09);
      g.gain.linearRampToValueAtTime(0.32, t + dur * 0.55);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      g.connect(o);
      voice.start(t); breath.start(t, Math.random() * 1.2);
      track(voice, t + dur + 0.05); track(breath, t + dur + 0.05);
    } },
    cash: { gap: 0.1, fn(o, t) {                                   // Kasse: Schublade auf, Münzen klimpern hinein, Schublade zu
      noise(o, { t, a: 0.02, d: 0.12, v: 0.22, type: 'lowpass', f: 350, f2: 900 });          // Schublade gleitet auf
      tone(o, { f: 2900, t: t + 0.01, a: 0.001, d: 0.25, v: 0.05 });                          // kleines Glöckchen der Kasse
      for (let i = 0; i < 7; i++) clink(o, t + 0.08 + rnd(0, 0.24), rnd(0.06, 0.11));
      noise(o, { t: t + 0.36, a: 0.003, d: 0.08, v: 0.3, type: 'lowpass', f: 500 });          // Schublade zu
      tone(o, { f: 110, f2: 80, t: t + 0.36, a: 0.003, d: 0.07, v: 0.25 });
    } },
    bin: { gap: 0.1, fn(o, t) {                                    // Mülleimer: Plumps und Deckel
      noise(o, { t, a: 0.003, d: 0.14, v: 0.4, type: 'lowpass', f: 600 });
      tone(o, { f: 95, f2: 70, t, a: 0.003, d: 0.12, v: 0.4 });
      bell(o, 1200, t + 0.1, 0.05, 0.15);
    } },
    error: { gap: 0.25, fn(o, t) {                                 // Geht nicht (Hände voll, falsche Suppe …)
      tone(o, { type: 'triangle', f: 220, f2: 175, t, a: 0.005, d: 0.14, v: 0.2, lp: 900 });
    } },
    open: { gap: 0.5, fn(o, t) {                                   // „Geöffnet!“: Glocke C → G
      bell(o, N.C5, t, 0.3, 1.6); bell(o, N.G5, t + 0.18, 0.24, 1.6);
    } },
    close: { gap: 0.5, fn(o, t) {                                  // Tagesende: Glocke G → C
      bell(o, N.G5, t, 0.26, 1.4); bell(o, N.C5, t + 0.25, 0.26, 1.8);
    } },
    record: { gap: 0.5, fn(o, t) {                                 // neuer Tagesrekord: C–E–G–C
      [N.C5, N.E5, N.G5, N.C6].forEach((f, i) => tone(o, { type: 'triangle', f, t: t + i * 0.1, a: 0.005, d: 0.4, v: 0.2 }));
    } },
    buy: { gap: 0.1, fn(o, t) {                                    // Kauf im Shop
      coins(o, t, 4, 0.09);
      tone(o, { type: 'triangle', f: N.E6, t: t + 0.12, a: 0.005, d: 0.25, v: 0.12 });
    } }
  };

  function play(name, vol) {
    if (!ac || !on || ac.state !== 'running') return;
    const s = SOUNDS[name]; if (!s) return;
    const now = ac.currentTime;
    if (lastPlay[name] && now - lastPlay[name] < s.gap) return;
    if (s.low && voices > MAX_VOICES) return;
    lastPlay[name] = now;
    const out = ac.createGain(); out.gain.value = vol == null ? 1 : vol; out.connect(sfx);
    s.fn(out, now + 0.005);
    setTimeout(() => { try { out.disconnect(); } catch (e) {} }, 3000);
  }

  // ---------- Dauergeräusche ----------
  const LOOPS = {
    simmer: { vol: 0.16, make() {                                  // leises Köcheln unter den einzelnen Blasen
      const src = ac.createBufferSource(); src.buffer = brownBuf; src.loop = true;
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520;
      const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 90;
      const wob = ac.createGain(); wob.gain.value = 0.75;
      const lfo = ac.createOscillator(), depth = ac.createGain();   // leichtes Wogen, damit es nicht rauscht wie ein Ventilator
      lfo.frequency.value = 0.9; depth.gain.value = 0.25; lfo.connect(depth); depth.connect(wob.gain); lfo.start();
      const g = ac.createGain(); g.gain.value = 0;
      src.connect(lp); lp.connect(hp); hp.connect(wob); wob.connect(g); g.connect(sfx); src.start();
      return g;
    } },
    hiss: { vol: 0.09, make() {                                    // Zischen vor dem Anbrennen
      const src = ac.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
      const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2400;
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7000;
      const g = ac.createGain(); g.gain.value = 0;
      src.connect(hp); hp.connect(lp); lp.connect(g); g.connect(sfx); src.start();
      return g;
    } }
  };
  function setLoop(name, lvl) {
    if (!ac) return;
    const def = LOOPS[name]; if (!def) return;
    lvl = Math.max(0, Math.min(1, lvl || 0));
    if (!loops[name]) { if (lvl <= 0) return; loops[name] = def.make(); }
    loops[name].gain.setTargetAtTime(lvl * def.vol, ac.currentTime, 0.12);
  }
  function silence() { Object.keys(loops).forEach(k => setLoop(k, 0)); }

  function setEnabled(v) {
    on = !!v;
    try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {}
    if (ac) master.gain.setTargetAtTime(on ? 1 : 0, ac.currentTime, 0.05);
    if (on) unlock();
  }

  window.SKSound = {
    unlock, play, setLoop, silence, setEnabled,
    toggle() { setEnabled(!on); return on; },
    get enabled() { return on; },
    musicBus() { return init() ? music : null; }
  };
})();
