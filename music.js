/* ==========================================================
   SUPPENKÜCHE AALEN – Musik fürs Küchenradio
   Alles wird mit WebAudio im Browser erzeugt: keine Musikdateien, keine fremden Aufnahmen.
   - Weihnachtsmusik: 17 gemeinfreie Lieder als Chiptune (Melodie, Bass, Schellen), zufällige Reihenfolge.
     Melodien abgeglichen mit den Notensätzen der deutschen Wikipedia, alle nach C-Dur gesetzt
     (passt zu den Küchengeräuschen), Basslinie automatisch aus der Melodie abgeleitet.
   - Electro: zwei eigene Tracks in a-Moll, im Shop mit Spielgeld freizukaufen.
   Läuft über SKSound.musicBus() (eigene Lautstärke, gemeinsamer Ton-Schalter).

   SKMusic.setStation(id)   'xmas' | 'electro1' | 'electro2' | 'off'
   SKMusic.station          aktuelle Station
   SKMusic.setActive(v)     spielt nur, solange v true ist (Markttag läuft); hält die Stelle im Lied
   SKMusic.onSong = fn      wird mit dem Titel aufgerufen, wenn ein neues Lied beginnt
   ========================================================== */
(function () {
  'use strict';

  const KEY = 'suppenkueche.radio';
  const STATIONS = ['xmas', 'electro1', 'electro2', 'off'];
  let station = 'xmas';
  try { const s = localStorage.getItem(KEY); if (STATIONS.includes(s)) station = s; } catch (e) {}

  // ---------- Lieder (Länge in 16teln, Ton als MIDI-Nummer, 0 = Pause) ----------
  const SONGS = [
    { id: "allejahre", t: "Alle Jahre wieder", bpm: 92, seg: 8, partial: 0,
      n: "79:6 81:2 79:4 77:4 76:8 74:8 72:4 74:2 76:2 77:4 76:4 74:12 0:4 76:4 79:4 81:4 79:4 84:8 83:4 81:4 79:4 77:2 76:2 77:4 79:4 76:12 0:4",
      c: "C:8 C:8 C:8 G:8 C:8 F:8 G:8 G:8 C:8 F:8 F:8 G:8 C:8 F:8 C:8 C:8" },
    { id: "weihnachtsbaum", t: "Am Weihnachtsbaume die Lichter brennen", bpm: 108, seg: 12, partial: 6,
      n: "72:2 72:2 76:2 79:4 76:2 79:2 84:2 81:2 79:4 76:2 79:2 81:2 79:2 77:4 74:4 79:2 79:2 76:4 0:2 76:2 76:2 79:2 77:4 74:2 77:2 77:2 81:2 79:4 76:2 76:2 76:2 79:2 77:4 74:4 79:2 79:2 76:4 0:2",
      c: "C:6 C:12 C:12 Dm:12 C:12 F:12 C:12 Dm:12 C:6" },
    { id: "ros", t: "Es ist ein Ros' entsprungen", bpm: 96, seg: 8, partial: 0,
      n: "79:8 79:4 79:4 81:4 79:4 79:8 76:8 77:8 76:4 74:8 72:8 71:4 72:8 79:8 79:4 79:4 81:4 79:4 79:8 76:8 77:8 76:4 74:8 72:8 71:4 72:8 0:4 76:4 74:4 71:4 72:4 69:4 67:8 0:4 79:4 79:4 79:4 81:4 79:4 79:8 76:8 77:8 76:4 74:8 72:8 71:4 72:8",
      c: "C:8 C:8 F:8 C:8 C:8 F:8 C:8 C:8 C:8 C:8 C:8 C:8 F:8 C:8 C:8 F:8 C:8 C:8 C:8 C:8 C:8 G:8 F:8 C:8 C:8 C:8 F:8 C:8 C:8 F:8 C:8 C:8 C:8 C:8" },
    { id: "kinderlein", t: "Ihr Kinderlein, kommet", bpm: 104, seg: 8, partial: 2,
      n: "79:2 79:4 76:2 79:2 79:4 76:2 79:2 77:4 74:2 77:2 76:4 0:2 79:2 79:4 76:2 79:2 79:4 76:2 79:2 77:4 74:2 77:2 76:4 0:2 76:2 74:4 74:2 74:2 77:4 77:2 77:2 76:4 76:2 76:2 81:4 0:2 81:2 79:4 79:2 79:2 84:4 79:2 76:2 77:4 74:2 71:2 72:6",
      c: "C:2 C:8 C:8 Dm:8 C:8 C:8 C:8 Dm:8 C:8 G:8 F:8 C:8 F:8 C:8 C:8 Dm:8 C:6" },
    { id: "gloeckchen", t: "Kling, Glöckchen, klingelingeling", bpm: 88, seg: 8, partial: 0,
      n: "79:4 76:2 77:2 79:1 81:1 79:1 81:1 79:4 77:4 74:2 79:2 76:8 74:2 74:2 76:2 72:2 76:4 74:4 77:2 77:2 79:2 74:2 77:4 76:4 74:2 74:2 76:2 78:2 79:4 74:4 76:2 81:2 79:2 78:2 81:4 79:4 79:4 76:2 77:2 79:1 81:1 79:1 81:1 79:4 77:4 74:2 79:2 76:8",
      c: "C:8 C:8 Dm:8 C:8 G:8 C:8 Dm:8 F:8 G:8 G:8 C:8 F:8 C:8 C:8 Dm:8 C:8" },
    { id: "froh", t: "Lasst uns froh und munter sein", bpm: 128, seg: 8, partial: 0,
      n: "79:4 79:4 79:2 81:2 79:2 77:2 76:4 76:4 76:4 0:4 77:4 77:4 77:2 79:2 77:2 76:2 74:4 74:4 74:4 0:4 72:4 74:4 76:4 77:4 79:2 81:2 79:2 81:2 79:4 0:4 84:4 79:4 79:2 81:2 79:2 77:2 76:4 74:4 79:4 0:4 84:4 79:4 79:2 81:2 79:2 77:2 76:4 74:4 72:4 0:4",
      c: "C:8 C:8 C:8 C:8 F:8 F:8 G:8 G:8 C:8 C:8 C:8 C:8 C:8 C:8 C:8 C:8 C:8 C:8 C:8 C:8" },
    { id: "leise", t: "Leise rieselt der Schnee", bpm: 96, seg: 6, partial: 0,
      n: "76:4 76:2 74:2 76:2 74:2 72:10 0:2 72:4 69:2 72:2 71:2 69:2 67:10 0:2 74:2 73:2 74:2 77:2 76:2 74:2 72:10 0:2 74:3 69:1 69:2 71:2 69:2 71:2 72:10 0:2",
      c: "C:6 G:6 C:6 C:6 F:6 F:6 C:6 C:6 G:6 Dm:6 C:6 C:6 Dm:6 G:6 C:6 C:6" },
    { id: "machthoch", t: "Macht hoch die Tür", bpm: 132, seg: 12, partial: 0,
      n: "76:4 79:8 77:4 76:8 74:4 72:4 74:4 76:4 74:8 79:4 77:8 77:4 76:8 76:4 74:4 72:4 74:4 72:8 76:4 74:8 74:4 76:4 78:4 79:4 79:4 81:4 78:4 79:8 74:4 76:8 74:4 76:4 78:4 79:4 79:4 81:4 78:4 79:8 79:4 81:8 79:4 81:8 79:4 81:4 79:4 77:4 76:8 79:4 81:8 79:4 81:8 79:4 81:4 79:4 77:4 76:8 79:4 72:8 72:4 77:8 76:4 74:20 79:4 77:8 76:4 74:4 72:4 74:4 72:20",
      c: "C:12 C:12 G:12 G:12 G:12 C:12 C:12 C:12 C:12 G:12 G:12 G:12 G:12 G:12 G:12 G:12 G:12 G:12 G:12 C:12 C:12 C:12 C:12 C:12 C:12 F:12 C:12 G:12 G:12 C:12 C:12 C:12" },
    { id: "weihnachtsmann", t: "Morgen kommt der Weihnachtsmann", bpm: 132, seg: 8, partial: 0,
      n: "72:4 72:4 79:4 79:4 81:4 81:4 79:8 77:4 77:4 76:4 76:4 74:8 72:8 79:4 79:4 77:4 77:4 76:4 76:4 74:8 79:4 79:4 77:4 77:4 76:4 76:4 74:8 72:4 72:4 79:4 79:4 81:4 81:4 79:8 77:4 77:4 76:4 76:4 74:8 72:8",
      c: "C:8 C:8 F:8 C:8 F:8 C:8 G:8 C:8 C:8 F:8 C:8 G:8 G:8 F:8 C:8 G:8 C:8 C:8 F:8 C:8 F:8 C:8 G:8 C:8" },
    { id: "morgenkinder", t: "Morgen, Kinder, wird's was geben", bpm: 100, seg: 8, partial: 0,
      n: "72:2 72:2 72:2 67:2 76:2 76:2 76:2 72:2 79:2 79:2 77:2 77:2 76:2 76:2 74:4 72:2 72:2 72:2 67:2 76:2 76:2 76:2 72:2 79:2 79:2 77:2 77:2 76:2 76:2 74:4 79:2 79:2 76:2 72:2 81:2 81:2 79:4 84:3 79:1 76:2 72:2 79:2 79:2 72:4",
      c: "C:8 C:8 C:8 C:8 C:8 C:8 C:8 C:8 C:8 F:8 C:8 C:8" },
    { id: "tannenbaum", t: "O Tannenbaum", bpm: 100, seg: 12, partial: 0,
      n: "67:2 72:3 72:1 72:4 74:4 76:3 76:1 76:6 76:2 74:2 76:2 77:4 71:4 74:4 72:4 0:2 79:2 79:2 76:2 81:6 79:2 79:2 77:2 77:6 77:2 77:2 74:2 79:6 77:2 77:2 76:2 76:4 0:2 67:2 72:3 72:1 72:4 74:4 76:3 76:1 76:6 76:2 74:2 76:2 77:4 71:4 74:4 72:4 0:2",
      c: "C:12 C:12 C:12 G:12 C:12 F:12 G:12 C:12 C:12 C:12 C:12 C:12" },
    { id: "froehliche", t: "O du fröhliche", bpm: 132, seg: 8, partial: 0,
      n: "67:8 69:8 67:6 65:2 64:4 65:4 67:8 69:8 67:6 65:2 64:4 65:4 67:8 67:8 69:8 71:4 72:4 71:8 69:8 67:16 62:6 64:2 62:4 64:4 65:6 67:2 65:8 64:6 65:2 64:4 65:4 67:6 69:2 67:8 72:4 71:4 69:4 67:4 72:4 69:4 67:4 65:4 64:8 62:8 60:16",
      c: "C:8 F:8 C:8 C:8 C:8 F:8 C:8 C:8 C:8 C:8 F:8 G:8 G:8 F:8 C:8 C:8 G:8 G:8 F:8 F:8 C:8 C:8 C:8 C:8 C:8 F:8 F:8 C:8 C:8 G:8 C:8 C:8" },
    { id: "schneefloeckchen", t: "Schneeflöckchen, Weißröckchen", bpm: 112, seg: 12, partial: 4,
      n: "76:2 77:2 79:4 79:4 81:4 74:4 74:4 74:2 76:2 77:4 77:4 79:4 76:8 76:2 77:2 79:4 79:4 84:4 83:4 81:4 79:2 77:2 76:4 77:4 74:4 72:8",
      c: "C:4 C:12 G:12 F:12 C:12 C:12 G:12 C:12 C:8" },
    { id: "stillenacht", t: "Stille Nacht, heilige Nacht", bpm: 84, seg: 6, partial: 0,
      n: "67:3 69:1 67:2 64:6 67:3 69:1 67:2 64:6 74:4 74:2 71:6 72:4 72:2 67:6 69:4 69:2 72:3 71:1 69:2 67:3 69:1 67:2 64:6 69:4 69:2 72:3 71:1 69:2 67:3 69:1 67:2 64:6 74:4 74:2 77:3 74:1 71:2 72:6 76:6 72:3 67:1 64:2 67:3 65:1 62:2 60:12",
      c: "C:6 C:6 C:6 C:6 G:6 G:6 C:6 C:6 F:6 F:6 C:6 C:6 F:6 F:6 C:6 C:6 G:6 F:6 F:6 C:6 C:6 G:6 C:6 C:6" },
    { id: "suesser", t: "Süßer die Glocken nie klingen", bpm: 90, seg: 6, partial: 0,
      n: "76:3 76:1 76:2 76:2 74:2 76:2 79:4 77:2 74:6 74:3 74:1 74:2 74:2 72:2 74:2 76:10 0:2 79:3 79:1 79:2 79:2 76:2 72:2 84:4 81:2 81:6 79:3 81:1 79:2 79:2 77:2 74:2 72:10 0:2 74:3 74:1 77:2 76:2 76:2 79:2 79:3 77:1 76:2 74:6 74:3 74:1 77:2 76:2 76:2 79:2 79:3 77:1 76:2 74:6 79:3 77:1 76:2 76:2 74:2 72:2 84:6 81:4 79:3 81:1 79:2 79:2 77:2 74:2 72:10 0:2",
      c: "C:6 C:6 C:6 G:6 G:6 G:6 C:6 C:6 C:6 C:6 F:6 F:6 C:6 G:6 C:6 C:6 Dm:6 C:6 C:6 G:6 Dm:6 C:6 C:6 G:6 C:6 C:6 C:6 F:6 C:6 F:6 F:6 C:4" },
    { id: "vomhimmel", t: "Vom Himmel hoch, da komm' ich her", bpm: 150, seg: 8, partial: 8,
      n: "72:8 71:8 69:8 71:8 67:8 69:8 71:8 72:16 72:8 72:8 67:8 67:8 64:8 67:8 65:8 64:16 64:8 69:8 69:8 67:8 71:8 72:8 69:8 67:16 72:8 71:8 69:8 67:8 69:8 65:8 62:8 60:16",
      c: "C:8 G:8 F:8 G:8 G:8 F:8 G:8 C:8 C:8 C:8 C:8 C:8 C:8 C:8 C:8 F:8 C:8 C:8 C:8 F:8 F:8 C:8 G:8 C:8 F:8 C:8 C:8 C:8 G:8 F:8 C:8 F:8 F:8 G:8 C:8 C:8" },
    { id: "jingle", t: "Jingle Bells", bpm: 140, seg: 8, partial: 0,
      n: "76:4 76:4 76:8 76:4 76:4 76:8 76:4 79:4 72:6 74:2 76:16 77:4 77:4 77:6 77:2 77:4 76:4 76:4 76:2 76:2 76:4 74:4 74:4 76:4 74:8 79:8 76:4 76:4 76:8 76:4 76:4 76:8 76:4 79:4 72:6 74:2 76:16 77:4 77:4 77:4 77:4 77:4 76:4 76:4 76:2 76:2 79:4 79:4 77:4 74:4 72:16",
      c: "C:8 C:8 C:8 C:8 C:8 C:8 C:8 C:8 F:8 F:8 F:8 C:8 C:8 G:8 G:8 G:8 C:8 C:8 C:8 C:8 C:8 C:8 C:8 C:8 F:8 F:8 F:8 C:8 C:8 Dm:8 C:8 C:8" },
  ];

  // ---------- Audio ----------
  let ac = null, bus = null, noiseBuf = null, pulseWave = null;
  function init() {
    if (ac) return true;
    if (!window.SKSound) return false;
    bus = SKSound.musicBus(); if (!bus) return false;
    ac = bus.context;
    const len = ac.sampleRate;
    noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    // Pulswelle mit 25 % Tastverhältnis: der typische Chiptune-Klang
    const n = 32, re = new Float32Array(n), im = new Float32Array(n);
    for (let k = 1; k < n; k++) im[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * 0.25);
    pulseWave = ac.createPeriodicWave(re, im);
    return true;
  }
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);

  function voice(t, dur, o) {                              // o: { f, wave|type, v, a, r, lp, q, f2, lpEnv }
    const osc = ac.createOscillator(), g = ac.createGain();
    if (o.wave) osc.setPeriodicWave(o.wave); else osc.type = o.type || 'triangle';
    osc.frequency.setValueAtTime(o.f, t);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + dur);
    if (o.detune) osc.detune.value = o.detune;
    const a = o.a || 0.005, r = o.r || 0.04, v = o.v || 0.1;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + a);
    g.gain.setValueAtTime(v * (o.sus == null ? 0.8 : o.sus), t + Math.max(a, dur - r));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + r);
    let node = osc;
    if (o.lp) {
      const fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.Q.value = o.q || 1;
      fl.frequency.setValueAtTime(o.lp, t);
      if (o.lpEnv) fl.frequency.exponentialRampToValueAtTime(o.lpEnv, t + dur);
      osc.connect(fl); node = fl;
    }
    node.connect(g); g.connect(bus);
    osc.start(t); osc.stop(t + dur + r + 0.02);
  }
  function hit(t, o) {                                     // Rauschen: Schelle, Hi-Hat, Clap
    const src = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = noiseBuf;
    fl.type = o.type || 'highpass'; fl.frequency.value = o.f || 7000; fl.Q.value = o.q || 0.7;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(o.v || 0.05, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (o.d || 0.05));
    src.connect(fl); fl.connect(g); g.connect(bus);
    src.start(t, Math.random() * 0.5); src.stop(t + (o.d || 0.05) + 0.02);
  }
  function kick(t, v) {
    const osc = ac.createOscillator(), g = ac.createGain();
    osc.frequency.setValueAtTime(150, t); osc.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    osc.connect(g); g.connect(bus); osc.start(t); osc.stop(t + 0.3);
  }

  // ---------- Weihnachtslieder vorbereiten ----------
  const ROOT = { C: 0, F: 5, G: 7, Am: 9, Dm: 2, Em: 4 };
  const MINOR = { Am: 1, Dm: 1, Em: 1 };
  function prepare(song) {
    if (song.ev) return song;
    const notes = new Map(), bass = new Map();
    let t = 0;
    song.n.split(' ').forEach(tok => { const [m, l] = tok.split(':').map(Number); if (m) notes.set(t, [m, l]); t += l; });
    song.len = t;
    let s = 0;
    song.c.split(' ').forEach(tok => {
      const [name, l] = tok.split(':'), len = +l, root = 36 + ROOT[name], third = root + (MINOR[name] ? 3 : 4), fifth = root + 7;
      // Begleitung je nach Takt: Grundton auf der Eins, dann Quinte bzw. Nachschlag
      if (song.seg === 12) { bass.set(s, [root, 4]); if (len > 4) bass.set(s + 4, [third + 12, 2, fifth + 12]); if (len > 8) bass.set(s + 8, [third + 12, 2, fifth + 12]); }
      else if (song.seg === 6) { bass.set(s, [root, 3]); if (len > 3) bass.set(s + 3, [fifth, 3]); }
      else { bass.set(s, [root, Math.min(4, len)]); if (len > 4) bass.set(s + 4, [fifth, len - 4]); }
      s += len;
    });
    song.ev = { notes, bass };
    song.beat = song.seg === 6 ? 2 : 4;                    // Schellen: 6/8 auf jede Achtel, sonst auf jede Viertel
    return song;
  }
  function xmasStep(song, i, t, sd) {
    const n = song.ev.notes.get(i);
    if (n) voice(t, n[1] * sd * 0.92, { f: hz(n[0]), wave: pulseWave, v: 0.075, r: 0.05 });
    const b = song.ev.bass.get(i);
    if (b) {
      voice(t, b[1] * sd * 0.85, { f: hz(b[0]), type: 'triangle', v: 0.16, r: 0.04 });
      if (b[2]) voice(t, b[1] * sd * 0.85, { f: hz(b[2]), type: 'triangle', v: 0.1, r: 0.04 });
    }
    if (i % song.beat === 0) hit(t, { f: 8000, v: i % (song.beat * 2) === 0 ? 0.035 : 0.022, d: 0.06 });   // Schellenkranz
  }

  // ---------- Electro (a-Moll, 32 Takte, Schleife) ----------
  const PROG = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];   // Am – F – C – G
  const TRACKS = {
    electro1: {                                            // Glühwein-Beat: 124 BPM, rollender Acid-Bass, Arpeggio
      t: 'Glühwein-Beat', bpm: 124, len: 32 * 16,
      step(i, t, sd) {
        const bar = Math.floor(i / 16), s = i % 16, ch = PROG[bar % 4];
        const intro = bar < 4, brk = bar >= 16 && bar < 20;
        if (!intro && !brk && s % 4 === 0) kick(t, 0.5);
        if (!brk && s % 4 === 2) hit(t, { f: 7000, v: 0.04, d: 0.07 });                        // offene Hi-Hat
        if (!intro && !brk && (s === 4 || s === 12)) hit(t, { type: 'bandpass', f: 1500, q: 0.8, v: 0.12, d: 0.12 });   // Clap
        if (!brk) {                                                                          // Acid-Bass in Sechzehnteln
          const pat = [0, 0, 12, 0, 0, 7, 0, 12, 0, 0, 12, 0, 7, 0, 3, 12];
          const open = 600 + 1800 * (0.5 + 0.5 * Math.sin(i / 64 * Math.PI));
          voice(t, sd * 0.9, { f: hz(ch[0] - 24 + pat[s]), type: 'sawtooth', v: 0.06, lp: open, lpEnv: 180, q: 9, r: 0.02 });
        }
        if ((bar >= 8 || brk) && s % 2 === 0) {                                              // Arpeggio
          const arp = [ch[0], ch[1], ch[2], ch[1] + 12, ch[2], ch[1]];
          voice(t, sd * 1.6, { f: hz(arp[(i / 2) % 6] + 12), wave: pulseWave, v: brk ? 0.05 : 0.035, r: 0.05 });
        }
        if (brk && s === 0) ch.forEach(m => voice(t, sd * 15, { f: hz(m), type: 'sawtooth', v: 0.025, lp: 400 + (bar - 16) * 500, a: 0.3, r: 0.3 }));
      }
    },
    electro2: {                                            // Spritzenhaus-Rave: 130 BPM, Offbeat-Bass, Akkord-Stabs
      t: 'Spritzenhaus-Rave', bpm: 130, len: 32 * 16,
      step(i, t, sd) {
        const bar = Math.floor(i / 16), s = i % 16, ch = PROG[(bar >> 1) % 4];
        const intro = bar < 4, brk = bar >= 20 && bar < 24;
        if (!brk && s % 4 === 0) kick(t, intro ? 0.35 : 0.6);
        if (s % 2 === 1) hit(t, { f: 9000, v: 0.022, d: 0.03 });                               // geschlossene Hi-Hat
        if (!intro && !brk && s % 4 === 2) voice(t, sd * 1.8, { f: hz(ch[0] - 24), type: 'sawtooth', v: 0.07, lp: 900, lpEnv: 200, q: 4 });   // Offbeat-Bass
        if (!intro && !brk && (s === 3 || s === 10)) {                                      // Akkord-Stabs, leicht verstimmt
          ch.forEach(m => { voice(t, sd * 1.5, { f: hz(m + 12), type: 'sawtooth', v: 0.02, lp: 2400, detune: -8 }); voice(t, sd * 1.5, { f: hz(m + 12), type: 'sawtooth', v: 0.02, lp: 2400, detune: 8 }); });
        }
        if (bar >= 12 && !brk && s % 4 === 0) {                                              // Melodie-Hook
          const hook = [ch[2] + 12, ch[1] + 12, ch[2] + 12, ch[0] + 24];
          voice(t, sd * 3, { f: hz(hook[(s / 4) % 4]), wave: pulseWave, v: 0.04, r: 0.06 });
        }
        if (brk && s % 4 === 0) voice(t, sd * 3.5, { f: hz(ch[(s / 4) % 3] + 12), wave: pulseWave, v: 0.05, r: 0.15 });
        if (bar === 23 && s >= 8) hit(t, { type: 'bandpass', f: 1000 + (s - 8) * 600, q: 1, v: 0.05, d: 0.06 });   // Aufbau vor dem Drop
      }
    }
  };

  // ---------- Abspielen ----------
  let active = false, timer = 0, step = 0, nextT = 0;
  let order = [], songIdx = -1, song = null;
  function shuffle() {
    order = SONGS.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  }
  function nextSong() {
    if (!order.length || songIdx >= order.length - 1) { const last = song; shuffle(); if (last && SONGS[order[0]] === last) order.push(order.shift()); songIdx = -1; }
    song = prepare(SONGS[order[++songIdx]]); step = 0;
    if (typeof api.onSong === 'function') { try { api.onSong(song.t); } catch (e) {} }
  }
  function tick() {
    if (!active || station === 'off' || !init() || ac.state !== 'running') return;
    const ahead = ac.currentTime + 0.15;
    if (nextT < ac.currentTime) nextT = ac.currentTime + 0.05;
    while (nextT < ahead) {
      if (station === 'xmas') {
        if (!song) nextSong();
        const sd = 60 / song.bpm / 4;
        if (step < song.len) xmasStep(song, step, nextT, sd);
        nextT += sd; step++;
        if (step >= song.len + 8) nextSong();              // kurze Pause zwischen den Liedern
      } else {
        const tr = TRACKS[station], sd = 60 / tr.bpm / 4;
        tr.step(step % tr.len, nextT, sd);
        nextT += sd; step++;
      }
    }
  }
  function setActive(v) {
    v = !!v;
    if (v === active) return;
    active = v;
    if (active) { nextT = 0; tick(); timer = setInterval(tick, 30); }
    else clearInterval(timer);
  }
  function setStation(id) {
    if (!STATIONS.includes(id) || id === station) return;
    station = id; step = 0; nextT = 0;
    try { localStorage.setItem(KEY, id); } catch (e) {}
    if (id === 'xmas') { song = null; songIdx = order.length; }
    else if (TRACKS[id] && typeof api.onSong === 'function') { try { api.onSong(TRACKS[id].t); } catch (e) {} }
  }

  const api = {
    setActive, setStation,
    next() { if (station === 'xmas') { nextT = 0; nextSong(); } },   // DEV: Lied überspringen
    get station() { return station; },
    get songCount() { return SONGS.length; },
    trackName: id => TRACKS[id] ? TRACKS[id].t : '',
    onSong: null
  };
  window.SKMusic = api;
})();
