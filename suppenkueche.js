/* ==========================================================
   SUPPENKÜCHE AALEN – Weihnachtsmarkt-Stand in Vogelperspektive
   Figur läuft zwischen den Stationen: schneiden → kochen → schöpfen → servieren → kassieren.
   Markttage, Ausbauten, Helfer (Idle) und Offline-Gewinn.
   SuppenkuecheAalen.mount(container, { onGameOver(tagesumsatz) }) -> { destroy(), setPaused(v) }
   ========================================================== */
(function () {
  'use strict';

  const WW = 360, WH = 640;                    // Spielwelt (Hochformat)
  const DAY_LEN = 150;                         // Sekunden pro Markttag
  const BURN_T = 20, BURN_WARN = 14;           // fertige Suppe im Kochtopf brennt nach 20 s an, Warnung ab 14 s
  const PATIENCE_HIT = 1;                      // Geduldsabzug für alle Wartenden, wenn ein Gast verärgert geht
  const PREP_LEN = 10;                         // Vorbereitung am Morgen (ohne Gäste), zusätzlich zum Markttag
  const OFFLINE_CAP = 8 * 3600;
  const SAVE_KEY = 'fun-engine.soup.v1';

  // ---------- Suppen ----------
  const SOUPS = {
    kuerbis: { name: 'Pastinake-Bratapfel',     icon: 'pastinake', price: 4,   cut: 3.2, cook: 10.5, color: '#c98a4b', lock: 0 },   // Kennung bleibt wegen Spielstand
    linsen:  { name: 'Blumenkohl trifft Orient', icon: 'blumenkohl', price: 5.5, cut: 3.8, cook: 14,   color: '#e3b52c', lock: 1 },
    gulasch: { name: 'Tomatensuppe',            icon: '🍅', price: 7.5, cut: 4.5, cook: 17.5, color: '#d2381f', lock: 2 }
  };

  // Eigene Symbole (SVG) für Suppen ohne passendes Emoji
  const SVG_ICONS = {
    pastinake: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M23 18c-10-2-19 6-19 18 0 11 8 22 18 22 3 0 4-1 6-1s3 1 6 1c9 0 14-10 14-19 0-13-9-23-19-21-2 1-4 1-6 0z" fill="#c43a26"/><path d="M10 32c1-6 5-9 9-10" stroke="#ff8f70" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M12 47c3 5 8 8 13 8" stroke="#8e2416" stroke-width="2" fill="none" stroke-linecap="round" opacity=".55"/><path d="M15 21c5 4 16 4 21 0 1 3 0 5-2 6v6c0 2-2 2-2 0v-4c-2 1-4 1-6 1v7c0 2-3 2-3 0v-7c-2 0-4-1-6-2v3c0 2-2 2-2 0v-5c-1-1-1-3 0-5z" fill="#e6a144"/><path d="M18 22c4 2 10 2 15 0" stroke="#f7cf7d" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M26 21c0-6 2-10 5-13" stroke="#6b4420" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M31 9c4-3 9-3 12 0-4 2-8 2-12 0z" fill="#5d9a36"/><path d="M46 20c-2-6-1-12 2-17 2 5 2 11 0 17z" fill="#5d9a36"/><path d="M48 21c1-6 4-11 9-14 0 6-3 11-7 15z" fill="#76b443"/><path d="M44 21c-3-5-8-8-13-8 2 5 7 8 12 10z" fill="#76b443"/><path d="M38 24c0-5 14-5 14 0 0 13 5 26 4 37-5-9-17-23-18-37z" fill="#efe0b6"/><path d="M41 25c1 11 8 22 13 31" stroke="#fff6dc" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M40 32l5-1M43 40l6-1M47 48l5-1" stroke="#c8b07f" stroke-width="1.6" stroke-linecap="round"/><ellipse cx="45" cy="24" rx="7" ry="2.2" fill="#e2cd98"/></svg>',
    blumenkohl: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M32 62C17 60 5 47 5 30c9 4 19 14 27 32z" fill="#4f8f34"/><path d="M32 62c15-2 27-15 27-32-9 4-19 14-27 32z" fill="#4f8f34"/><path d="M32 62C22 59 12 51 10 40c8 2 16 10 22 22z" fill="#6aac44"/><path d="M32 62c10-3 20-11 22-22-8 2-16 10-22 22z" fill="#6aac44"/><path d="M31 60c-5-6-11-11-17-14M33 60c5-6 11-11 17-14" stroke="#3d7327" stroke-width="1.4" fill="none" stroke-linecap="round"/><g fill="#efe7cf"><circle cx="19" cy="33" r="9"/><circle cx="45" cy="33" r="9"/><circle cx="32" cy="37" r="10"/><circle cx="25" cy="22" r="9"/><circle cx="39" cy="22" r="9"/><circle cx="32" cy="14" r="8"/></g><g fill="#fffaea"><circle cx="21" cy="30" r="4"/><circle cx="27" cy="19" r="4"/><circle cx="34" cy="11" r="3.5"/><circle cx="34" cy="34" r="4.5"/><circle cx="41" cy="19" r="4"/><circle cx="46" cy="30" r="3.5"/></g><g fill="none" stroke="#d6c9a2" stroke-width="1.3" stroke-linecap="round"><path d="M15 38c2 2 5 2 7 1M28 44c3 2 6 2 8 0M42 39c2 1 5 1 7-1M21 27c2 1 4 1 6 0M37 27c2 1 4 1 6 0M29 18c2 1 4 1 6 0"/></g><g fill="#e3a21c"><circle cx="25" cy="34" r="1.3"/><circle cx="37" cy="39" r="1.3"/><circle cx="31" cy="25" r="1.2"/><circle cx="43" cy="26" r="1.2"/><circle cx="19" cy="25" r="1.1"/><circle cx="36" cy="16" r="1.1"/><circle cx="48" cy="36" r="1.1"/></g></svg>'
  };
  const SVG_IMG = {}, SVG_URL = {};
  Object.keys(SVG_ICONS).forEach(k => {
    SVG_URL[k] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(SVG_ICONS[k]);
    if (typeof Image !== 'undefined') { const img = new Image(); img.src = SVG_URL[k]; SVG_IMG[k] = img; }
  });
  const icHtml = ic => SVG_URL[ic] ? '<img src="' + SVG_URL[ic] + '" alt="" style="width:30px;height:30px">' : ic;
  const SOUP_IDS = Object.keys(SOUPS);

  // ---------- Kochtöpfe ----------
  // Jede Herdplatte hat ihren eigenen Topf, der einzeln ausgebaut wird (Upgrade-ID 'pot' + Plattennummer).
  // needs: welches Upgrade die Platte freischaltet (null = von Anfang an da)
  const PLATES = [{ needs: null }, { needs: 'stove2' }];
  const POT_PORTIONS = [3, 4, 5];               // Portionen je Topfstufe
  const POT_COOK = [1, 1.15, 1.3];               // größerer Topf kocht etwas länger
  const POT_UPGRADES = PLATES.map((pl, i) => ({
    id: 'pot' + i, icon: '🍲', name: 'Größerer Kochtopf (Platte ' + (i + 1) + ')', max: 2, cost: [400, 600],
    needs: pl.needs, desc: l => 'Ergibt ' + POT_PORTIONS[l] + ' Portionen'
  }));

  // ---------- Ausbauten ----------
  const UPGRADES = [
    { id: 'knife',  icon: '🔪', name: 'Schärferes Messer',   max: 3, cost: [40, 160, 600],    desc: l => 'Schneiden ' + [0, 30, 50, 65][l] + ' % schneller' },
    { id: 'warmCap',icon: '♨️', name: 'Größerer Warmhaltetopf', max: 2, cost: [150, 600],     desc: l => 'Fasst ' + (4 + l * 3) + ' Portionen' },
    { id: 'warm2',  icon: '🥘', name: 'Zweiter Warmhaltetopf', max: 1, cost: [220],            desc: l => l ? 'Zwei Suppen gleichzeitig an der Theke' : 'Zwei Suppen gleichzeitig an der Theke' },
    { id: 'warm3',  icon: '🥘', name: 'Dritter Warmhaltetopf', max: 1, cost: [800],            desc: l => 'Drei Suppen gleichzeitig an der Theke' },
    { id: 'shoes',  icon: '👟', name: 'Flinke Schuhe',       max: 2, cost: [50, 300],         desc: l => 'Laufen ' + [0, 30, 60][l] + ' % schneller' },
    { id: 'tray',   icon: '🍽️', name: 'Tablett',             max: 2, cost: [300, 600],        desc: l => (1 + l) + ' Schale(n) auf einmal tragen' },
    { id: 'stove2', icon: '🔥', name: 'Zweite Herdplatte',   max: 1, cost: [500],             desc: l => l ? 'Zwei Töpfe gleichzeitig' : 'Nur ein Topf' },
    ...POT_UPGRADES,
    { id: 'linsen', icon: 'blumenkohl', name: 'Rezept: Blumenkohl trifft Orient', max: 1, cost: [180],             desc: l => l ? 'Auf der Karte (5,50 €)' : 'Neue Suppe für 5,50 €' },
    { id: 'gulasch',icon: '🍅', name: 'Rezept: Tomatensuppe', max: 1, cost: [700],             desc: l => l ? 'Auf der Karte (7,50 €)' : 'Neue Suppe für 7,50 €' },
    { id: 'electro1', icon: '📻', name: 'Electro-Track: Glühwein-Beat', max: 1, cost: [250],      desc: l => l ? 'Im Küchenradio auswählbar' : 'Neuer Track fürs Küchenradio' },
    { id: 'electro2', icon: '📻', name: 'Electro-Track: Spritzenhaus-Rave', max: 1, cost: [350],  desc: l => l ? 'Im Küchenradio auswählbar' : 'Neuer Track fürs Küchenradio' },
    { id: 'deko',   icon: '✨', name: 'Deko & Lichter',      max: 4, cost: [80, 260, 800, 2400], desc: l => 'Mehr Kundschaft, mehr Geduld (Stufe ' + l + ')' },
    { id: 'hCut',   icon: '🧑‍🍳', name: 'Helfer: Kochen', max: 1, cost: [1200], helper: true, desc: l => 'Schneidet, kocht und füllt in den Warmhaltetopf um' },
    { id: 'hServe', icon: '🥣', name: 'Helfer: Schöpfen & Servieren', max: 1, cost: [1800], helper: true, desc: l => 'Bedient Gäste aus dem Warmhaltetopf' },
    { id: 'hCash',  icon: '💶', name: 'Helfer: Kasse',       max: 1, cost: [900], helper: true, desc: l => l ? 'Kassiert von selbst' : 'Kassiert von selbst' }
  ];

  const CSS = `
  .sk-root{position:absolute;inset:0;background:#1c2a3a;overflow:hidden;user-select:none;-webkit-user-select:none;
    font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:#fff}
  .sk-root canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
  .sk-ov{position:absolute;inset:0;z-index:5;display:flex;align-items:center;justify-content:center;padding:14px;background:rgba(10,16,28,.62)}
  .sk-ov[hidden]{display:none}
  .sk-card{width:min(360px,94vw);max-height:calc(100dvh - 40px);overflow-y:auto;box-sizing:border-box;padding:18px;border-radius:18px;
    background:#24405c;box-shadow:0 10px 30px rgba(0,0,0,.45)}
  .sk-card h2{margin:0 0 8px;font-size:22px;text-align:center}
  .sk-card p{margin:6px 0;font-size:14px;line-height:1.45;color:#e3eef8}
  .sk-card ol{margin:6px 0 4px;padding-left:22px;font-size:14px;line-height:1.55;color:#e3eef8}
  .sk-btn{display:block;width:100%;margin-top:10px;padding:12px;border:0;border-radius:12px;background:#ffd84a;color:#3a2a00;
    font:700 15px system-ui,sans-serif;cursor:pointer}
  .sk-btn.sec{background:rgba(255,255,255,.15);color:#fff}
  .sk-stats{display:grid;grid-template-columns:1fr auto;gap:4px 12px;margin:8px 0;font-size:15px}
  .sk-stats b{text-align:right}
  .sk-shop{display:flex;flex-direction:column;gap:7px;margin-top:6px}
  .sk-it{display:flex;align-items:center;gap:10px;padding:9px;border-radius:12px;background:rgba(255,255,255,.08);cursor:pointer}
  .sk-it.can{background:rgba(255,255,255,.16);box-shadow:inset 0 0 0 1.5px rgba(255,216,74,.7)}
  .sk-it.no,.sk-it.max{opacity:.55;cursor:default}
  .sk-ic{width:40px;height:40px;flex:none;border-radius:10px;background:rgba(255,255,255,.12);display:flex;align-items:center;justify-content:center;
    font-size:22px;font-family:"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif}
  .sk-tx{flex:1;min-width:0}.sk-tx b{display:block;font-size:14px}.sk-tx small{display:block;font-size:12px;opacity:.8}
  .sk-pr{flex:none;font-weight:700;color:#ffd84a;font-size:14px;text-align:right}
  .sk-money{text-align:center;font-size:18px;font-weight:800;margin-bottom:4px}
  .sk-dev{position:absolute;left:8px;bottom:8px;z-index:4;padding:6px 10px;border:0;border-radius:10px;background:#c62828;color:#fff;
    font:700 13px system-ui,sans-serif;cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,.4)}
  .sk-step{display:flex;align-items:center;gap:6px;flex:none}
  .sk-step button{width:30px;height:30px;border:0;border-radius:8px;background:rgba(255,255,255,.2);color:#fff;font:700 17px system-ui,sans-serif;cursor:pointer}
  .sk-step button:disabled{opacity:.3;cursor:default}
  .sk-step b{min-width:22px;text-align:center;color:#ffd84a}`;

  function mount(container, opts) {
    opts = opts || {};
    const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
    const root = document.createElement('div'); root.className = 'sk-root';
    // DEV-Modus (index.html?dev): alles frei einstellbar, nichts wird gespeichert oder in Ranglisten eingetragen
    const DEV = !!opts.dev;
    root.innerHTML = '<canvas></canvas><div class="sk-ov" hidden><div class="sk-card"></div></div>' +
      (DEV ? '<button class="sk-dev" type="button">DEV ⏩ 1×</button>' : '');
    container.appendChild(root);
    const cv = root.querySelector('canvas'), ctx = cv.getContext('2d');
    const ov = root.querySelector('.sk-ov'), card = root.querySelector('.sk-card');

    // ---------- Speicherstand ----------
    const fresh = () => ({ money: 0, day: 1, lv: {}, best: 0, total: 0, served: 0, last: Date.now() });
    let S;
    if (DEV) S = fresh();                                      // DEV: Spielstand nur im Arbeitsspeicher
    else try { S = Object.assign(fresh(), JSON.parse(localStorage.getItem(SAVE_KEY) || 'null') || {}); } catch (e) { S = fresh(); }
    const save = () => {
      if (DEV) return;                                          // DEV: nie speichern
      S.last = Date.now();
      if (phase === 'day') S.run = snapshotRun();          // laufenden Markttag mitspeichern
      try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {}
    };
    const lv = id => S.lv[id] || 0;

    // abgeleitete Werte aus den Ausbauten
    const cutTime = soup => SOUPS[soup].cut * [1, 0.7, 0.5, 0.35][lv('knife')];
    const potSize = i => POT_PORTIONS[lv('pot' + i)];                       // Portionen von Topf i
    const cookTime = (soup, i) => SOUPS[soup].cook * POT_COOK[lv('pot' + i)];  // Kochzeit in Topf i
    const warmCount = () => 1 + lv('warm2') + lv('warm3');
    const warmCap = () => 4 + lv('warmCap') * 3;
    const ABLAGE_MAX = 4;
    const speed = () => 115 * [1, 1.3, 1.6][lv('shoes')];
    const carryMax = () => 1 + lv('tray');
    const potCount = () => 1 + lv('stove2');
    const unlockedSoups = () => SOUP_IDS.filter(id => id === 'kuerbis' || lv(id) > 0);
    const spawnEvery = () => Math.max(3.2, 7.5 - lv('deko') * 0.9 - Math.min(S.day - 1, 8) * 0.15) / 1.2;   // ÷ 1,2 = 20 % mehr Gäste
    const patience = () => 30 + lv('deko') * 4;
    const allHelpers = () => lv('hCut') && lv('hServe') && lv('hCash');

    // Wie viel verdient der Stand pro Minute ganz von allein? (für den Offline-Gewinn)
    function idleRatePerMin() {
      if (!allHelpers()) return 0;
      const soups = unlockedSoups();
      const avgPrice = soups.reduce((s, id) => s + SOUPS[id].price, 0) / soups.length;
      // Herd: jeder Topf liefert seine Portionen pro Kochvorgang (plus ca. 6 s fürs Befüllen und Leeren)
      let potPortionsPerMin = 0, avgPot = 0;
      for (let i = 0; i < potCount(); i++) {
        const avgCook = soups.reduce((s, id) => s + cookTime(id, i), 0) / soups.length;
        potPortionsPerMin += potSize(i) * 60 / (avgCook + 6);
        avgPot += potSize(i) / potCount();
      }
      // Kochhelfer: pro Ladung schneiden (1,4×), 4 Aktionen mit je 2 s Pause und rund 5 s Laufwege
      const avgCut = soups.reduce((s, id) => s + cutTime(id) * 1.4, 0) / soups.length;
      const cookHelperPerMin = avgPot * 60 / (avgCut + 4 * HELPER_WAIT + 5);
      // Servierhelfer: pro Gast schöpfen und bringen, 2 Pausen und rund 3 s Laufwege
      const serverPerMin = 60 / (2 * HELPER_WAIT + 3);
      const customersPerMin = 60 / spawnEvery();
      return Math.min(potPortionsPerMin, cookHelperPerMin, serverPerMin, customersPerMin) * avgPrice * 0.2;   // ohne dich etwas langsamer
    }

    // ---------- Weltobjekte ----------
    const CRATES = SOUP_IDS.map((id, i) => ({ soup: id, x: 18 + i * 46, y: 84, w: 40, h: 34 }));
    const BOARD = { x: 18, y: 124, w: 88, h: 44, spot: { x: 62, y: 196 } };
    const STOVE = { x: 172, y: 78, w: 172, h: 98 };
    const POTS = [
      { cx: 214, cy: 127, spot: { x: 214, y: 204 } },
      { cx: 300, cy: 127, spot: { x: 300, y: 204 } }
    ];
    const RADIO = { x: 14, y: 232, w: 38, h: 30, spot: { x: 74, y: 247 } };             // Küchenradio links an der Wand
    const BIN = { x: 16, y: 282, w: 34, h: 30, spot: { x: 72, y: 297 } };              // Mülleimer links über der Kasse (nur für dich)
    const KASSE = { x: 16, y: 318, w: 82, h: 48, spot: { x: 128, y: 392 } };   // flacher und höher, damit der linke Thekenplatz frei bleibt
    const ABLAGE = { x: 110, y: 124, w: 50, h: 44, spot: { x: 135, y: 196 } };           // Ablage rechts neben dem Schneidebrett
    const WARM_TABLE = { x: 296, y: 218, w: 56, h: 196 };                                   // eigene Arbeitsfläche rechts hinter der Theke
    const WARM = [250, 314, 378].map(y => ({ x: 324, y, spot: { x: 274, y } }));           // Warmhaltetöpfe untereinander
    const COUNTER_Y = 430;
    const SLOTS = [45, 99, 153, 207, 261, 315];                // 6 Plätze an der Theke, Abstand 54 (Tippbereich ±26)
    const fromLeft = slot => slot < SLOTS.length / 2;         // linke Hälfte kommt und geht nach links
    const CUST_Y = 548;

    // ---------- Laufzeit-Zustand ----------
    let phase = 'intro';                // intro | day | summary | shop
    let dayT = 0, prepT = 0, spawnT = 0, today = { earned: 0, served: 0, missed: 0 };
    const P = { x: 180, y: 300, tx: 180, ty: 300, dir: 1, walk: 0, carry: [], task: null, work: 0 };
    let board = { soup: null, prog: 0 };
    let pots = [0, 1].map(() => ({ st: 'empty', soup: null, t: 0, portions: 0, readyT: 0, clean: 0 }));
    let warm = [0, 1, 2].map(() => ({ soup: null, n: 0 }));
    let ablage = [];
    let cash = 0, cashShow = 0;
    let customers = [], pops = [], toasts = [];
    // Koch- und Servierhelfer sind eigene Figuren: laufen (Grundtempo), arbeiten, warten 2 s nach jeder Aktion
    const HELPER_SPEED = 115, HELPER_WAIT = 2;
    const HELPER_HOME = { cut: { x: 236, y: 250 }, serve: { x: 250, y: 380 } };
    const freshHelper = home => ({ x: home.x, y: home.y, tx: home.x, ty: home.y, dir: -1, walk: 0, task: null, carry: null, wait: HELPER_WAIT, work: 0 });   // auch zu Tagesbeginn erst 2 s warten
    const helpers = { cut: freshHelper(HELPER_HOME.cut), serve: freshHelper(HELPER_HOME.serve), cash: { t: 0 } };
    function resetHelpers() {
      Object.assign(helpers.cut, freshHelper(HELPER_HOME.cut));
      Object.assign(helpers.serve, freshHelper(HELPER_HOME.serve));
      helpers.cash.t = 0;
    }
    let time = 0;

    function resetDay() {
      dayT = DAY_LEN; prepT = PREP_LEN; spawnT = 1.5; today = { earned: 0, served: 0, missed: 0 };
      customers = []; pops = []; toasts = []; cash = 0;
      P.x = 180; P.y = 300; P.tx = 180; P.ty = 300; P.carry = []; P.task = null; P.work = 0;
      board = { soup: null, prog: 0 };
      pots = [0, 1].map(() => ({ st: 'empty', soup: null, t: 0, portions: 0, readyT: 0, clean: 0 }));
      warm = [0, 1, 2].map(() => ({ soup: null, n: 0 })); ablage = [];
      resetHelpers();
    }
    // passender Warmhaltetopf für eine Suppe (gleiche Sorte mit Platz, sonst ein leerer)
    function warmFor(soup) {
      let i = warm.findIndex((w, k) => k < warmCount() && w.soup === soup && w.n < warmCap());
      if (i < 0) i = warm.findIndex((w, k) => k < warmCount() && !w.soup);
      return i;
    }

    // ---------- Hilfen ----------
    const fmtEur = n => n.toLocaleString('de-DE', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' €';
    function toast(text, x, y) { toasts.push({ text, x: x == null ? P.x : x, y: y == null ? P.y - 46 : y, t: 0 }); }
    function pop(text, x, y, color) { pops.push({ text, x, y, t: 0, color: color || '#ffd84a' }); }
    // ---------- Geräusche (sound.js, fehlt die Datei, bleibt das Spiel stumm) ----------
    const SND = window.SKSound || { play() {}, setLoop() {}, silence() {} };
    const sfx = (name, vol) => SND.play(name, vol);
    const HV = 0.45;                                          // Helfer sind leiser als die eigene Figur
    let chopAcc = 0, scrubAcc = 0, hChopAcc = 0, hScrubAcc = 0;   // Takt für Schneiden und Putzen
    // Einstiegshilfe nur an Markttag 1: Schneidebrett blinkt bis zum ersten Schneiden (max. 20 s),
    // danach Kochtopf 5 s, und wenn die erste Suppe fertig ist, Warmhaltetopf 5 s. Zählt in Spielzeit.
    const TUT_BOARD = PREP_LEN + 10, TUT_STEP = 5;
    let tut = null;                     // { board, pot, warm }: Restzeit je Hinweis in Sekunden; null = aus
    const tutNext = (key) => { if (tut && tut[key] === undefined) tut[key] = TUT_STEP; };
    function warn(text, x, y) { toast(text, x, y); sfx('error'); }

    // ---------- Küchenradio (music.js, fehlt die Datei, gibt es keine Musik) ----------
    const MUS = window.SKMusic || null;
    const RADIO_ST = [
      { id: 'xmas', icon: '🎄', name: 'Weihnachtsmusik', desc: () => (MUS ? MUS.songCount : 17) + ' Lieder im Wechsel' },
      { id: 'electro1', icon: '⚡', name: 'Electro: Glühwein-Beat', need: 'electro1', cost: 250 },
      { id: 'electro2', icon: '⚡', name: 'Electro: Spritzenhaus-Rave', need: 'electro2', cost: 350 },
      { id: 'off', icon: '🔇', name: 'Radio aus', desc: () => 'Nur Küchengeräusche' }
    ];
    const stationOK = id => { const st = RADIO_ST.find(r => r.id === id); return !!st && (!st.need || lv(st.need) > 0); };
    let radioOpen = false;
    if (MUS) {
      if (!stationOK(MUS.station)) MUS.setStation('xmas');      // z. B. neuer Spielstand ohne gekaufte Tracks
      MUS.onSong = title => { if (phase === 'day') pop('♪ ' + title, RADIO.x + 70, RADIO.y - 8, '#ffe9a8'); };
    }
    function openRadio() {
      if (!MUS) { warn('Das Radio ist kaputt'); return; }
      radioOpen = true; paused = true;
      const render = () => {
        card.innerHTML = `<h2>📻 Küchenradio</h2>
          <p style="text-align:center;font-size:12px;margin-top:0">Musikrichtung wählen. Electro-Tracks gibt es im Ausbau-Shop.</p>
          <div class="sk-shop"></div>${DEV && MUS.station === 'xmas' ? '<button class="sk-btn sec" data-a="skip">⏭ DEV: Nächstes Lied</button>' : ''}
          <button class="sk-btn" data-a="close">▶ Weiter verkaufen</button>`;
        const list = card.querySelector('.sk-shop');
        RADIO_ST.forEach(st => {
          const ok = stationOK(st.id), on = MUS.station === st.id;
          const el = document.createElement('div');
          el.className = 'sk-it ' + (on ? 'can' : ok ? '' : 'no');
          el.innerHTML = `<div class="sk-ic">${st.icon}</div><div class="sk-tx"><b>${st.name}</b><small>${ok ? (st.desc ? st.desc() : 'Eigener Track, läuft in Schleife') : 'Im Ausbau-Shop freischalten'}</small></div>
            <div class="sk-pr">${on ? '▶ läuft' : ok ? '' : '🔒 ' + fmtEur(st.cost)}</div>`;
          if (ok) el.onclick = () => { MUS.setStation(st.id); sfx('ladle', 0.4); closeRadio(); };
          list.appendChild(el);
        });
        card.querySelector('[data-a=close]').onclick = closeRadio;
        const skip = card.querySelector('[data-a=skip]');
        if (skip) skip.onclick = () => { MUS.next(); closeRadio(); };
      };
      render(); ov.hidden = false;
    }
    function closeRadio() {
      radioOpen = false; paused = false; last = performance.now(); ov.hidden = true;
    }

    // ---------- Aktionen der Figur ----------
    function goTo(task, spot) {
      P.task = task; P.tx = spot.x; P.ty = spot.y; P.work = 0;
    }
    function atTarget() { return Math.hypot(P.x - P.tx, P.y - P.ty) < 2; }

    function onArrive(task) {
      if (task.type === 'cut') {
        if (P.carry.length) { warn(P.carry[0].kind === 'chopped' ? 'Erst ablegen oder in den Topf' : 'Hände voll!'); P.task = null; return; }
        if (board.soup && board.soup !== task.soup && board.prog > 0) board.prog = 0;   // andere Zutat: neu anfangen
        board.soup = task.soup;
        task.working = true;                                                           // Schneiden läuft in update()
      } else if (task.type === 'pot') {
        const pt = pots[task.i];
        const ch = P.carry[0];
        if (pt.st === 'burnt') { task.working = true; return; }                        // putzen
        if (ch && ch.kind === 'chopped') {
          if (pt.st !== 'empty') { warn('Topf ist nicht leer – Zutaten auf die Ablage'); P.task = null; return; }
          P.carry = []; pt.st = 'cooking'; pt.soup = ch.soup; pt.t = 0;
          pop('Kocht!', POTS[task.i].cx, POTS[task.i].cy - 40, '#fff'); sfx('plop');
        } else if (ch && ch.kind === 'batch' && pt.st === 'empty') {
          // Suppe wieder zurück auf den Herd stellen
          P.carry = []; pt.st = 'ready'; pt.soup = ch.soup; pt.portions = ch.n; pt.readyT = ch.readyT || 0; sfx('plop', 0.6);   // Anbrenn-Timer läuft weiter, wo er war
        } else if (pt.st === 'ready') {
          if (P.carry.length) { warn('Hände voll!'); }
          else { P.carry = [{ kind: 'batch', soup: pt.soup, n: pt.portions, readyT: pt.readyT }]; pt.st = 'empty'; pt.soup = null; pt.portions = 0; sfx('ladle'); toast('Ab nach vorne in den Warmhaltetopf!'); }
        } else if (pt.st === 'cooking') warn('Kocht noch …');
        else warn(P.carry.length ? 'Erst Zutaten schneiden!' : 'Topf ist leer – erst schneiden');
        P.task = null;
      } else if (task.type === 'serve') {
        const c = customers.find(c => c.id === task.cid && c.st === 'wait');
        if (!c) { P.task = null; return; }
        const bi = P.carry.findIndex(b => b.kind === 'bowl' && b.soup === c.soup);
        if (bi < 0) { warn(P.carry.some(b => b.kind === 'bowl') ? 'Falsche Suppe – bestellt: ' + (SVG_IMG[SOUPS[c.soup].icon] ? SOUPS[c.soup].name : SOUPS[c.soup].icon) : 'Keine Suppe dabei'); P.task = null; return; }
        P.carry.splice(bi, 1);
        serveCustomer(c, false);
        P.task = null;
      } else if (task.type === 'ablage') {
        const ch = P.carry[0];
        if (ch && ch.kind === 'chopped') {
          if (ablage.length >= ABLAGE_MAX) warn('Ablage ist voll');
          else { ablage.push(ch.soup); P.carry = []; sfx('chop', 0.5); }
        } else if (!P.carry.length) {
          if (ablage.length) { P.carry = [{ kind: 'chopped', soup: ablage.shift() }]; sfx('chop', 0.5); }
          else warn('Ablage ist leer');
        } else warn('Hier nur Zutaten ablegen');
        P.task = null;
      } else if (task.type === 'warm') {
        const w = warm[task.i], ch = P.carry[0];
        if (ch && ch.kind === 'batch') {
          if (w.soup && w.soup !== ch.soup) { warn('Hier ist ' + SOUPS[w.soup].name + ' drin'); }
          else if (w.n >= warmCap()) { warn('Warmhaltetopf ist voll'); }
          else {
            const k = Math.min(ch.n, warmCap() - w.n);
            w.soup = ch.soup; w.n += k; ch.n -= k;
            pop('+' + k + ' Portionen', WARM[task.i].x, WARM[task.i].y - 34, '#9ff3e6'); sfx('pour');
            if (ch.n <= 0) P.carry = []; else toast('Rest: ' + ch.n + ' Portionen');
          }
        } else if (!w.soup) { warn('Leer – erst Suppe vom Herd bringen'); }
        else if (P.carry.some(c => c.kind !== 'bowl')) { warn('Hände voll!'); }
        else if (P.carry.length >= carryMax()) { warn(carryMax() > 1 ? 'Tablett ist voll' : 'Du trägst schon eine Schale'); }
        else {
          // pro Antippen genau eine Schale (so lassen sich auch verschiedene Suppen mischen)
          P.carry.push({ kind: 'bowl', soup: w.soup }); w.n--; sfx('ladle');
          if (carryMax() > 1) pop('Schale ' + P.carry.length + '/' + carryMax(), WARM[task.i].x - 10, WARM[task.i].y - 34, '#fff');
          if (w.n <= 0) w.soup = null;
        }
        P.task = null;
      } else if (task.type === 'radio') {
        P.task = null; openRadio();
      } else if (task.type === 'bin') {
        if (P.carry.length) { P.carry = []; pop('Entsorgt', BIN.x + BIN.w / 2, BIN.y - 8, '#fff'); sfx('bin'); }   // alles Getragene weg
        else warn('Hände sind leer');
        P.task = null;
      } else if (task.type === 'cash') {
        if (cash > 0) { collectCash(false); } else warn('Kasse ist leer');
        P.task = null;
      }
    }

    function serveCustomer(c, byHelper) {
      const soup = SOUPS[c.soup];
      const tipShare = Math.max(0, c.pat / c.maxPat) * 0.5;
      const amount = Math.round(soup.price * (1 + tipShare) * 10) / 10;
      c.st = 'happy'; c.leaveT = 0; c.paid = amount;
      cash += amount; today.served++; S.served++;
      pop('+' + fmtEur(amount), c.x, CUST_Y - 52);
      if (!byHelper && tipShare > 0.3) pop('Trinkgeld!', c.x, CUST_Y - 70, '#9ff3e6');
      sfx('serve', byHelper ? HV : 1);
      if (tipShare > 0.3) sfx('coins', byHelper ? HV : 1);
    }
    function collectCash(byHelper) {
      if (cash <= 0) return;
      S.money += cash; today.earned += cash; S.total += cash;
      pop('+' + fmtEur(cash), KASSE.x + KASSE.w / 2, KASSE.y - 10);
      if (phase === 'day') sfx('cash', byHelper ? 0.3 : 1);
      cash = 0;
    }

    // ---------- Antippen ----------
    let scale = 1, ox = 0, oy = 0, dpr = 1, W = 0, H = 0;
    function resize() {
      const r = root.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2); W = r.width; H = r.height;
      cv.width = Math.max(1, Math.round(W * dpr)); cv.height = Math.max(1, Math.round(H * dpr));
      scale = Math.min(W / WW, H / WH); ox = (W - WW * scale) / 2; oy = (H - WH * scale) / 2;
    }
    const ro = new ResizeObserver(resize); ro.observe(root); resize();

    const inRect = (x, y, r, pad) => x >= r.x - (pad || 0) && x <= r.x + r.w + (pad || 0) && y >= r.y - (pad || 0) && y <= r.y + r.h + (pad || 0);
    function onTap(e) {
      if (phase !== 'day' || paused) return;
      const r = cv.getBoundingClientRect();
      const x = (e.clientX - r.left - ox) / scale, y = (e.clientY - r.top - oy) / scale;
      // Kunden
      for (const c of customers) {
        if (c.st === 'wait' && Math.abs(x - c.x) < 26 && y > CUST_Y - 70 && y < CUST_Y + 30) {
          goTo({ type: 'serve', cid: c.id }, { x: c.x, y: COUNTER_Y - 22 }); return;
        }
      }
      // Töpfe
      for (let i = 0; i < potCount(); i++) {
        if (Math.hypot(x - POTS[i].cx, y - POTS[i].cy) < 40) { goTo({ type: 'pot', i }, POTS[i].spot); return; }
      }
      if (inRect(x, y, STOVE) && potCount() < 2 && x > 258) { warn('Zweite Herdplatte im Ausbau-Shop', 300, 190); return; }
      // Kisten
      for (const cr of CRATES) {
        if (inRect(x, y, cr, 3)) {
          if (!unlockedSoups().includes(cr.soup)) { warn('Rezept im Ausbau-Shop freischalten', cr.x + 20, cr.y + 50); return; }
          if (P.task && P.task.type === 'cut' && P.task.soup === cr.soup && P.task.working) return;   // schneidet schon
          goTo({ type: 'cut', soup: cr.soup }, BOARD.spot); return;
        }
      }
      // Schneidebrett (schneidet die zuletzt gewählte Zutat)
      if (inRect(x, y, BOARD, 6)) {
        if (P.task && P.task.type === 'cut' && P.task.working) return;   // schneidet schon
        goTo({ type: 'cut', soup: board.soup || unlockedSoups()[0] }, BOARD.spot); return;
      }
      // Warmhaltetöpfe an der Theke
      for (let i = 0; i < 3; i++) {
        if (Math.abs(x - WARM[i].x) < 30 && Math.abs(y - WARM[i].y) < 30) {
          if (i >= warmCount()) { warn('Weiterer Warmhaltetopf im Ausbau-Shop', WARM[i].x - 60, WARM[i].y - 36); return; }
          goTo({ type: 'warm', i }, WARM[i].spot); return;
        }
      }
      // Ablage
      if (inRect(x, y, ABLAGE, 6)) { goTo({ type: 'ablage' }, ABLAGE.spot); return; }
      // Mülleimer (vor der Kasse prüfen, die Tippbereiche grenzen aneinander)
      if (inRect(x, y, RADIO, 4)) { goTo({ type: 'radio' }, RADIO.spot); return; }
      if (inRect(x, y, BIN, 4)) { goTo({ type: 'bin' }, BIN.spot); return; }
      // Kasse
      if (inRect(x, y, KASSE, 8)) { goTo({ type: 'cash' }, KASSE.spot); return; }
      // sonst einfach dorthin laufen (innerhalb der Küche)
      if (y > 70 && y < COUNTER_Y - 10) { P.task = null; P.tx = Math.max(20, Math.min(284, x)); P.ty = Math.max(190, Math.min(COUNTER_Y - 20, y)); }
    }
    cv.addEventListener('pointerdown', e => { e.preventDefault(); onTap(e); });

    // ---------- Helfer ----------
    const HSPOT = {                                            // eigene Standplätze, damit Helfer niemanden blockieren
      board: { x: 30, y: 200 },
      ablage: { x: 150, y: 206 },
      pot: i => ({ x: POTS[i].spot.x + 16, y: POTS[i].spot.y + 8 }),
      warm: i => ({ x: WARM[i].spot.x - 14, y: WARM[i].spot.y + 10 })
    };
    function hGo(h, task, spot) { h.task = task; h.tx = spot.x; h.ty = spot.y; h.work = 0; }
    // läuft zum Ziel; true, sobald angekommen
    function hMove(h, dt) {
      const dx = h.tx - h.x, dy = h.ty - h.y, d = Math.hypot(dx, dy);
      if (d <= 1.5) return true;
      const st = Math.min(d, HELPER_SPEED * dt);
      h.x += dx / d * st; h.y += dy / d * st; h.walk += dt;
      if (Math.abs(dx) > 2) h.dir = dx > 0 ? 1 : -1;
      return Math.hypot(h.tx - h.x, h.ty - h.y) <= 1.5;
    }
    function hDone(h) { h.task = null; h.wait = HELPER_WAIT; h.work = 0; }

    // Was hat die Spielerin / der Spieler gerade vor?
    const playerHoldsChopped = () => !!(P.carry[0] && P.carry[0].kind === 'chopped');
    const playerTakesReadyPot = i => !!(P.task && P.task.type === 'pot' && P.task.i === i && !P.carry.length && pots[i].st === 'ready');
    const playerCleansPot = i => !!(P.task && P.task.type === 'pot' && P.task.i === i && pots[i].st === 'burnt');
    const playerServes = cid => !!(P.task && P.task.type === 'serve' && P.task.cid === cid && P.carry.some(b => b.kind === 'bowl'));
    // Helfer füllt nur einen Topf, wenn du keine Zutaten trägst oder beide Töpfe frei sind
    const helperMayFill = () => !playerHoldsChopped() || pots.filter((pt, i) => i < potCount() && pt.st === 'empty').length >= 2;
    const freePot = () => pots.findIndex((pt, i) => i < potCount() && pt.st === 'empty');
    // Nur eine Suppe freigeschaltet? Dann gelten die „eine Sorte“-Regeln nicht.
    const singleSoup = () => unlockedSoups().length === 1;
    // Steht diese Sorte schon auf dem Herd (kochend oder fertig)?
    const onStove = id => pots.some((pt, i) => i < potCount() && pt.soup === id && (pt.st === 'cooking' || pt.st === 'ready'));
    const helperMayStart = id => singleSoup() || !onStove(id);
    const inWarm = id => warm.some((w, i) => i < warmCount() && w.soup === id);
    // Warmhaltetopf für den Helfer: gleiche Sorte mit Platz; einen leeren nur, wenn die Sorte in keinem anderen ist
    function helperWarmFor(id) {
      const i = warm.findIndex((w, k) => k < warmCount() && w.soup === id && w.n < warmCap());
      if (i >= 0) return i;
      if (!singleSoup() && inWarm(id)) return -1;
      return warm.findIndex((w, k) => k < warmCount() && !w.soup);
    }

    // Vorrat einer Suppe: Portionen in Kochtöpfen und Warmhaltetöpfen
    // (Zutaten unterwegs zählen wie ein volles Kochergebnis, damit nicht doppelt geschnitten wird)
    function soupStock(id) {
      let n = 0;
      pots.forEach((pt, i) => { if (i < potCount() && pt.soup === id) n += pt.st === 'cooking' ? potSize(i) : pt.st === 'ready' ? pt.portions : 0; });
      warm.forEach((w, i) => { if (i < warmCount() && w.soup === id) n += w.n; });
      const inFlight = ablage.filter(x => x === id).length + [P.carry[0], helpers.cut.carry].filter(c => c && c.kind === 'chopped' && c.soup === id).length;
      n += inFlight * potSize(0);
      [P.carry[0], helpers.cut.carry].forEach(c => { if (c && c.kind === 'batch' && c.soup === id) n += c.n; });
      return n;
    }
    // Portionen einer Suppe, die schon unterwegs zum Warmhaltetopf sind (Kochtöpfe, Ablage, Getragenes)
    function pipelinePortions(id) {
      let n = 0;
      pots.forEach((pt, i) => { if (i < potCount() && pt.soup === id) n += pt.st === 'cooking' ? potSize(i) : pt.st === 'ready' ? pt.portions : 0; });
      n += ablage.filter(x => x === id).length * potSize(0);
      [P.carry[0], helpers.cut.carry].forEach(c => { if (c && c.soup === id) n += c.kind === 'chopped' ? potSize(0) : c.kind === 'batch' ? c.n : 0; });
      return n;
    }
    // Passt von einer neuen Ladung dieser Suppe noch etwas in die Warmhaltetöpfe?
    // Suppen unterwegs ohne eigenen Warmhaltetopf belegen vorher je einen leeren.
    function warmPlanOK(id) {
      const active = warm.filter((w, i) => i < warmCount());
      let space = active.filter(w => w.soup === id).reduce((s, w) => s + warmCap() - w.n, 0);
      let emptyWarm = active.filter(w => !w.soup).length;
      const others = new Set();
      pots.forEach((pt, i) => { if (i < potCount() && pt.soup && (pt.st === 'cooking' || pt.st === 'ready')) others.add(pt.soup); });
      ablage.forEach(x => others.add(x));
      [P.carry[0], helpers.cut.carry].forEach(c => { if (c && (c.kind === 'chopped' || c.kind === 'batch')) others.add(c.soup); });
      others.delete(id);
      others.forEach(x => { if (!active.some(w => w.soup === x)) emptyWarm--; });
      if (singleSoup() || !active.some(w => w.soup === id)) space += Math.max(0, emptyWarm) * warmCap();
      return space > pipelinePortions(id);                   // mind. 1 Portion der neuen Ladung passt, den Rest trägt der Helfer
    }

    function updateCook(h, dt) {
      if (h.task) {
        if (!hMove(h, dt)) return;
        const t = h.task;
        if (t.type === 'cut') {                                // schneiden (1,4× langsamer als du), Brett bleibt frei
          h.work += dt;
          hChopAcc += dt; if (hChopAcc >= 0.3) { hChopAcc = 0; sfx('chop', HV * 0.7); }
          if (h.work >= cutTime(t.soup) * 1.4) { h.carry = { kind: 'chopped', soup: t.soup }; hDone(h); }
        } else if (t.type === 'pot') {                         // Zutaten in den Topf (wer zuerst kommt …)
          const pt = pots[t.i];
          if (pt.st === 'empty' && h.carry && helperMayStart(h.carry.soup)) { pt.st = 'cooking'; pt.soup = h.carry.soup; pt.t = 0; h.carry = null; pop('Kocht!', POTS[t.i].cx, POTS[t.i].cy - 40, '#fff'); sfx('plop', HV); }
          hDone(h);
        } else if (t.type === 'ablage') {
          if (h.carry && ablage.length < ABLAGE_MAX) { ablage.push(h.carry.soup); h.carry = null; sfx('chop', HV * 0.5); }
          hDone(h);
        } else if (t.type === 'fromAblage') {
          const j = ablage.findIndex(helperMayStart);
          if (!h.carry && j >= 0) h.carry = { kind: 'chopped', soup: ablage.splice(j, 1)[0] };
          hDone(h);
        } else if (t.type === 'clean') {                       // putzen wie du: 1,6 s
          const pt = pots[t.i];
          if (pt.st !== 'burnt') { hDone(h); return; }
          h.work += dt;
          hScrubAcc += dt; if (hScrubAcc >= 0.18) { hScrubAcc = 0; sfx('scrub', HV); }
          if (h.work >= 1.6) { pt.st = 'empty'; pt.soup = null; pt.clean = 0; hDone(h); }
        } else if (t.type === 'take') {                        // fertige Suppe vom Herd nehmen
          const pt = pots[t.i];
          if (pt.st === 'ready' && !h.carry) { h.carry = { kind: 'batch', soup: pt.soup, n: pt.portions, readyT: pt.readyT }; pt.st = 'empty'; pt.soup = null; pt.portions = 0; sfx('ladle', HV); }
          hDone(h);
        } else if (t.type === 'warm') {                        // in den Warmhaltetopf umfüllen
          const w = warm[t.i], c = h.carry;
          if (c && c.kind === 'batch' && (w.soup === c.soup || (!w.soup && (singleSoup() || !inWarm(c.soup)))) && w.n < warmCap()) {
            const k = Math.min(c.n, warmCap() - w.n);
            w.soup = c.soup; w.n += k; c.n -= k;
            pop('+' + k + ' Portionen', WARM[t.i].x, WARM[t.i].y - 34, '#9ff3e6'); sfx('pour', HV);
            if (c.n <= 0) h.carry = null;
          }
          hDone(h);
        }
        return;
      }
      if (h.wait > 0) { h.wait -= dt; return; }
      // ---- nächste Aufgabe wählen ----
      const c = h.carry;
      if (c && c.kind === 'chopped') {
        const i = freePot();
        if (i >= 0 && helperMayFill() && helperMayStart(c.soup)) return hGo(h, { type: 'pot', i }, HSPOT.pot(i));
        if (ablage.length < ABLAGE_MAX) return hGo(h, { type: 'ablage' }, HSPOT.ablage);
        return;                                                // warten, bis Platz ist
      }
      if (c && c.kind === 'batch') {
        const wi = helperWarmFor(c.soup);
        if (wi >= 0) return hGo(h, { type: 'warm', i: wi }, HSPOT.warm(wi));
        return;
      }
      for (let i = 0; i < potCount(); i++) if (pots[i].st === 'burnt' && !playerCleansPot(i)) return hGo(h, { type: 'clean', i }, HSPOT.pot(i));
      for (let i = 0; i < potCount(); i++) if (pots[i].st === 'ready' && !playerTakesReadyPot(i) && helperWarmFor(pots[i].soup) >= 0) return hGo(h, { type: 'take', i }, HSPOT.pot(i));
      const fp = freePot();
      if (ablage.some(helperMayStart) && fp >= 0 && helperMayFill()) return hGo(h, { type: 'fromAblage' }, HSPOT.ablage);
      if ((fp >= 0 && helperMayFill()) || ablage.length < ABLAGE_MAX) {
        // Suppe mit dem kleinsten Vorrat, für die später sicher ein Warmhaltetopf frei ist
        // keine Sorte, die schon auf dem Herd steht (außer es gibt nur eine Suppe)
        const soup = unlockedSoups().filter(id => helperMayStart(id) && warmPlanOK(id)).sort((a, b) => soupStock(a) - soupStock(b))[0];
        if (soup) return hGo(h, { type: 'cut', soup }, HSPOT.board);
      }
    }

    function updateServer(h, dt) {
      if (h.task) {
        if (!hMove(h, dt)) return;
        const t = h.task;
        if (t.type === 'warm') {                               // eine Schale schöpfen
          const w = warm[t.i];
          if (!h.carry && w.soup === t.soup && w.n > 0) { h.carry = { kind: 'bowl', soup: w.soup }; w.n--; if (w.n <= 0) w.soup = null; sfx('ladle', HV); }
        } else if (t.type === 'serve') {
          const cu = customers.find(x => x.id === t.cid && x.st === 'wait');
          if (cu && h.carry && h.carry.soup === cu.soup) { h.carry = null; serveCustomer(cu, true); }
        }
        hDone(h);
        return;
      }
      if (h.wait > 0) { h.wait -= dt; return; }
      const waiting = customers.filter(x => x.st === 'wait' && !playerServes(x.id));
      if (h.carry) {                                           // Schale zu einem passenden Gast bringen
        const cu = waiting.find(x => x.soup === h.carry.soup);
        if (cu) hGo(h, { type: 'serve', cid: cu.id }, { x: cu.x, y: COUNTER_Y - 22 });
        return;
      }
      for (const cu of waiting) {
        const i = warm.findIndex((w, k) => k < warmCount() && w.soup === cu.soup && w.n > 0);
        if (i >= 0) return hGo(h, { type: 'warm', i, soup: cu.soup }, HSPOT.warm(i));
      }
    }

    // ---------- Update ----------
    function update(dt) {
      time += dt;
      for (const p of pops) p.t += dt; pops = pops.filter(p => p.t < 1.1);
      for (const t of toasts) t.t += dt; toasts = toasts.filter(t => t.t < 1.6);
      cashShow += (cash - cashShow) * Math.min(1, dt * 8);
      if (phase !== 'day') return;

      // Figur laufen lassen
      const dx = P.tx - P.x, dy = P.ty - P.y, d = Math.hypot(dx, dy);
      if (d > 1.5) {
        const st = Math.min(d, speed() * dt);
        P.x += dx / d * st; P.y += dy / d * st; P.walk += dt;
        if (Math.abs(dx) > 2) P.dir = dx > 0 ? 1 : -1;
        if (Math.hypot(P.tx - P.x, P.ty - P.y) < 1.5 && P.task && !P.task.arrived) { P.task.arrived = true; onArrive(P.task); }
      } else if (P.task && !P.task.arrived) { P.task.arrived = true; onArrive(P.task); }

      // Arbeiten an der Station
      if (P.task && P.task.working && atTarget()) {
        if (P.task.type === 'cut') {
          board.prog += dt / cutTime(board.soup);
          chopAcc += dt; if (chopAcc >= 0.22) { chopAcc = 0; sfx('chop'); }
          if (board.prog >= 1) {
            P.carry = [{ kind: 'chopped', soup: board.soup }]; board.prog = 0;
            pop('Geschnitten!', BOARD.x + BOARD.w / 2, BOARD.y - 6, '#fff');
            P.task = null;
            if (tut) { tut.board = 0; tutNext('pot'); }
          }
        } else if (P.task.type === 'pot') {
          const pt = pots[P.task.i];
          pt.clean += dt;
          scrubAcc += dt; if (scrubAcc >= 0.16) { scrubAcc = 0; sfx('scrub'); }
          if (pt.clean >= 1.6) { pt.st = 'empty'; pt.soup = null; pt.clean = 0; P.task = null; toast('Wieder sauber'); }
        }
      }

      // Töpfe
      for (let i = 0; i < potCount(); i++) {
        const pt = pots[i];
        if (pt.st === 'cooking') { pt.t += dt; if (pt.t >= cookTime(pt.soup, i)) { pt.st = 'ready'; pt.portions = potSize(i); pt.readyT = 0; pop('Fertig!', POTS[i].cx, POTS[i].cy - 44, '#9ff3e6'); sfx('ding'); if (tut) tutNext('warm'); } }
        else if (pt.st === 'ready') { pt.readyT += dt; if (pt.readyT > BURN_T) { pt.st = 'burnt'; pt.portions = 0; pop('Angebrannt!', POTS[i].cx, POTS[i].cy - 44, '#ff7a5c'); sfx('burnt'); } }
      }
      // Blubbern im Topf und Zischen kurz vor dem Anbrennen
      let hiss = 0;
      for (let i = 0; i < potCount(); i++) {
        const pt = pots[i];
        if (pt.st === 'cooking') { if (Math.random() < dt * 6) sfx('bubble', 0.7); }
        else if (pt.st === 'ready') {
          if (Math.random() < dt * 2.5) sfx('bubble', 0.45);
          if (pt.readyT > BURN_WARN) hiss = Math.max(hiss, 0.3 + 0.7 * (pt.readyT - BURN_WARN) / (BURN_T - BURN_WARN));
        }
      }
      SND.setLoop('hiss', hiss);

      // Einstiegshilfe herunterzählen
      if (tut) for (const k in tut) tut[k] = Math.max(0, tut[k] - dt);

      // Kundschaft
      // Vorbereitung am Morgen: Uhr steht, noch keine Gäste (Figur, Töpfe und Helfer arbeiten normal)
      if (prepT > 0) {
        prepT -= dt;
        if (prepT <= 0) { prepT = 0; pop('Geöffnet!', WW / 2, COUNTER_Y - 30, '#9ff3e6'); sfx('open'); }
      } else {
        dayT -= dt;
        spawnT -= dt;
      }
      if (prepT <= 0 && dayT > 8 && spawnT <= 0) {
        spawnT = spawnEvery() * (0.75 + Math.random() * 0.5);
        const free = SLOTS.findIndex((x, i) => !customers.some(c => c.slot === i && c.st !== 'gone'));
        if (free >= 0) {
          const soups = unlockedSoups();
          customers.push({ id: Math.random(), slot: free, x: fromLeft(free) ? -30 : WW + 30, tx: SLOTS[free], soup: soups[Math.floor(Math.random() * soups.length)],
            pat: patience(), maxPat: patience(), st: 'come', look: Math.floor(Math.random() * 6), leaveT: 0 });
        }
      }
      for (const c of customers) {
        if (c.hitT > 0) c.hitT -= dt;
        if (c.st === 'come') { c.x += Math.sign(c.tx - c.x) * Math.min(Math.abs(c.tx - c.x), 90 * dt); if (Math.abs(c.tx - c.x) < 1) c.st = 'wait'; }
        else if (c.st === 'wait') {
          c.pat -= dt;
          if (c.pat <= 0) {
            c.st = 'angry'; c.leaveT = 0; today.missed++; pop('😠', c.x, CUST_Y - 56, '#fff'); sfx('sigh');
            // schlechte Stimmung steckt an: alle, die schon an der Theke warten, verlieren etwas Geduld
            for (const o of customers) if (o !== c && o.st === 'wait') { o.pat -= PATIENCE_HIT; o.hitT = 0.9; }
          }
        } else if (c.st === 'happy' || c.st === 'angry') {
          c.leaveT += dt;
          if (c.leaveT > 0.6) { c.x += (fromLeft(c.slot) ? -1 : 1) * 110 * dt; if (c.x < -40 || c.x > WW + 40) c.st = 'gone'; }
        }
      }
      customers = customers.filter(c => c.st !== 'gone');

      // Helfer (Idle-Teil)
      if (lv('hCut')) updateCook(helpers.cut, dt);
      if (lv('hServe')) updateServer(helpers.serve, dt);
      if (lv('hCash')) { helpers.cash.t += dt; if (helpers.cash.t >= 3 && cash > 0) { helpers.cash.t = 0; collectCash(true); } }

      if (dayT <= 0) endDay();
    }

    function endDay() {
      // Nicht abgeholtes Geld in der Kasse zählt am Abend nur zur Hälfte
      const lost = Math.round(cash * 0.5 * 10) / 10;
      today.lost = lost; cash -= lost;
      collectCash(true);
      phase = 'summary'; SND.silence();
      const earned = Math.round(today.earned * 10) / 10;
      const record = earned > S.best;
      if (record) S.best = earned;
      sfx(record && earned > 0 ? 'record' : 'close');
      S.day++; S.run = null; save();
      if (earned > 0 && typeof opts.onGameOver === 'function') { try { opts.onGameOver(Math.round(earned)); } catch (e) { console.error(e); } }
      card.innerHTML = `<h2>🌙 Markttag ${S.day - 1} vorbei</h2>
        <div class="sk-stats"><span>Umsatz heute</span><b>${fmtEur(earned)}${record ? ' 🏆' : ''}</b>
        <span>Bediente Gäste</span><b>${today.served}</b><span>Verpasste Gäste</span><b>${today.missed}</b>
        <span>Nicht kassiert (50 % verloren)</span><b style="color:#ff9a7a">−${fmtEur(today.lost || 0)}</b>
        <span>Kassenstand</span><b>${fmtEur(S.money)}</b></div>
        ${record ? '<p style="text-align:center">Neuer Tagesrekord!</p>' : ''}
        <button class="sk-btn" data-a="shop">🛒 Ausbauen & Helfer</button>
        <button class="sk-btn sec" data-a="next">▶ Tag ${S.day} starten</button>`;
      card.querySelector('[data-a=shop]').onclick = showShop;
      card.querySelector('[data-a=next]').onclick = startDay;
      ov.hidden = false;
    }

    function startDay() { resetDay(); S.run = null; phase = 'day'; ov.hidden = true; tut = S.day === 1 ? { board: TUT_BOARD } : null; }
    function resumeDay() { phase = 'day'; ov.hidden = true; tut = null; }

    // ---------- Laufenden Markttag speichern / wiederherstellen ----------
    function snapshotRun() {
      return {
        dayT, prepT, spawnT, today, cash, board, pots, warm, ablage, customers, helpers,
        P: { x: P.x, y: P.y, dir: P.dir, carry: P.carry }
      };
    }
    function restoreRun(r) {
      try {
        if (!r || !(r.dayT > 0)) return false;
        const cp = v => JSON.parse(JSON.stringify(v));
        dayT = r.dayT; prepT = r.prepT || 0; spawnT = r.spawnT || 0; today = cp(r.today); cash = r.cash || 0; cashShow = cash;
        board = cp(r.board); pots = cp(r.pots); warm = cp(r.warm); ablage = cp(r.ablage);
        customers = cp(r.customers);
        resetHelpers();                                          // alte Speicherstände: Helfer fangen frisch an
        if (r.helpers && r.helpers.cut && 'x' in r.helpers.cut) { Object.assign(helpers.cut, cp(r.helpers.cut)); Object.assign(helpers.serve, cp(r.helpers.serve)); }
        P.x = P.tx = r.P.x; P.y = P.ty = r.P.y; P.dir = r.P.dir || 1; P.carry = cp(r.P.carry || []); P.task = null; P.work = 0;
        return true;
      } catch (e) { resetDay(); return false; }
    }

    function showShop() {
      phase = 'shop';
      if (DEV) return showDevShop();
      const render = () => {
        card.innerHTML = `<h2>🛒 Ausbauen</h2><div class="sk-money">💶 ${fmtEur(S.money)}</div>
          <p style="text-align:center;font-size:12px;margin-top:0">Mit allen drei Helfern läuft der Stand auch, wenn du nicht spielst.</p>
          <div class="sk-shop"></div><button class="sk-btn" data-a="next">▶ Tag ${S.day} starten</button>`;
        const list = card.querySelector('.sk-shop');
        UPGRADES.forEach(u => {
          if (u.needs && !lv(u.needs)) return;          // z. B. Topf der zweiten Platte erst, wenn die Platte da ist
          const l = lv(u.id), maxed = l >= u.max, cost = maxed ? 0 : u.cost[l], can = !maxed && S.money >= cost;
          const el = document.createElement('div');
          el.className = 'sk-it ' + (maxed ? 'max' : can ? 'can' : 'no');
          el.innerHTML = `<div class="sk-ic">${icHtml(u.icon)}</div><div class="sk-tx"><b>${u.name}${u.max > 1 ? ' (' + l + '/' + u.max + ')' : ''}</b><small>${u.desc(maxed ? l : l + (u.helper || u.max === 1 ? 0 : 1))}</small></div>
            <div class="sk-pr">${maxed ? '✓' : fmtEur(cost)}</div>`;
          if (can) el.onclick = () => { S.money -= cost; S.lv[u.id] = l + 1; save(); sfx('buy'); render(); };
          list.appendChild(el);
        });
        card.querySelector('[data-a=next]').onclick = startDay;
      };
      render(); ov.hidden = false;
    }

    // DEV: Ausbaustufen und Markttag frei einstellen (ohne Kosten)
    function showDevShop() {
      const stepper = (val, min, max, key) =>
        `<div class="sk-step"><button data-k="${key}" data-d="-1" ${val <= min ? 'disabled' : ''}>−</button><b>${val}</b><button data-k="${key}" data-d="1" ${val >= max ? 'disabled' : ''}>+</button></div>`;
      const render = () => {
        card.innerHTML = `<h2>🛠 DEV: Ausbauten</h2>
          <p style="text-align:center;font-size:12px;margin-top:0">Nur zum Testen. Wird nicht gespeichert und nicht in die Rangliste eingetragen.</p>
          <div class="sk-shop"><div class="sk-it"><div class="sk-ic">📅</div><div class="sk-tx"><b>Markttag</b><small>beeinflusst den Gästeandrang bis Tag 9</small></div>${stepper(S.day, 1, 99, 'day')}</div></div>
          <button class="sk-btn" data-a="next">▶ Tag ${S.day} starten</button>`;
        const list = card.querySelector('.sk-shop');
        UPGRADES.forEach(u => {
          const l = lv(u.id), el = document.createElement('div');
          el.className = 'sk-it';
          el.innerHTML = `<div class="sk-ic">${icHtml(u.icon)}</div><div class="sk-tx"><b>${u.name}</b><small>${l ? u.desc(l) : 'nicht gekauft'}</small></div>${stepper(l, 0, u.max, u.id)}`;
          list.appendChild(el);
        });
        list.querySelectorAll('.sk-step button').forEach(b => b.onclick = () => {
          const k = b.dataset.k, d = +b.dataset.d;
          if (k === 'day') S.day = Math.max(1, Math.min(99, S.day + d));
          else S.lv[k] = Math.max(0, lv(k) + d);
          render();
        });
        card.querySelector('[data-a=next]').onclick = startDay;
      };
      render(); ov.hidden = false;
    }

    function showIntro(resuming) {
      const away = Math.min(OFFLINE_CAP, Math.max(0, (Date.now() - (S.last || Date.now())) / 1000));
      const offline = away > 60 ? idleRatePerMin() * away / 60 : 0;
      if (offline > 0) { S.money += offline; S.total += offline; save(); }
      card.innerHTML = (offline > 0
        ? `<h2>☕ Willkommen zurück!</h2><p style="text-align:center">Deine Helfer haben ohne dich weiterverkauft:<br><b style="font-size:22px;color:#ffd84a">+${fmtEur(Math.round(offline * 10) / 10)}</b></p>`
        : `<h2>🍲 Suppenküche Aalen${DEV ? ' · DEV' : ''}</h2>`) +
        `<p>Dein Stand auf dem Weihnachtsmarkt. So geht's:</p>
        <ol><li><b>Kiste</b> antippen → Zutaten <b>schneiden</b>. Zwischendurch geht auch die <b>Ablage</b> daneben.</li>
        <li><b>Kochtopf</b> antippen → Zutaten hinein, es <b>kocht</b> (3 Portionen, mit Ausbau mehr)</li>
        <li>Fertigen Kochtopf antippen → zum <b>Warmhaltetopf</b> rechts tragen</li>
        <li><b>Warmhaltetopf</b> antippen → <b>schöpfen</b> (pro Antippen eine Schale)</li>
        <li><b>Gast</b> antippen → Suppe <b>servieren</b></li>
        <li><b>Kasse</b> antippen → <b>kassieren</b></li></ol>
        <p>Vor dem Öffnen hast du 10 Sekunden Zeit zum Vorkochen. Schnell bedienen gibt Trinkgeld. Suppe im Kochtopf brennt nach 20 Sekunden an, im Warmhaltetopf nicht. Geld, das am Abend noch in der Kasse liegt, zählt nur zur Hälfte. Falsches kannst du im Mülleimer über der Kasse entsorgen.</p>
        <div class="sk-stats"><span>Tag</span><b>${S.day}</b><span>Kassenstand</span><b>${fmtEur(S.money)}</b><span>Bester Tag</span><b>${fmtEur(S.best)}</b></div>
        ${resuming
          ? `<button class="sk-btn" data-a="next">▶ Markttag ${S.day} fortsetzen</button>`
          : `<button class="sk-btn" data-a="next">▶ Markttag ${S.day} starten</button>
        <button class="sk-btn sec" data-a="shop">${DEV ? '🛠 DEV: Ausbauten & Markttag' : '🛒 Ausbauen & Helfer'}</button>`}`;
      card.querySelector('[data-a=next]').onclick = resuming ? resumeDay : startDay;
      if (!resuming) card.querySelector('[data-a=shop]').onclick = showShop;
      ov.hidden = false;
    }

    // =====================================================================
    // ZEICHNEN
    // =====================================================================
    const rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
    const circ = (x, y, r, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
    const ell = (x, y, rx, ry, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); };
    function emo(ch, x, y, size) {
      const img = SVG_IMG[ch];
      if (img) { const s = size * 1.3; if (img.complete && img.naturalWidth) ctx.drawImage(img, x - s / 2, y - s / 2, s, s); return; }
      ctx.font = size + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#000'; ctx.fillText(ch, x, y);
    }
    function txt(t, x, y, size, col, align, weight) {
      ctx.font = (weight || 700) + ' ' + size + 'px system-ui,-apple-system,"Segoe UI",sans-serif';
      ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillText(t, x + 1, y + 1.2);
      ctx.fillStyle = col; ctx.fillText(t, x, y);
    }
    function bar(x, y, w, h, f, col) {
      ctx.fillStyle = 'rgba(0,0,0,.45)'; rr(x, y, w, h, h / 2); ctx.fill();
      ctx.fillStyle = col; rr(x, y, Math.max(h, w * Math.max(0, Math.min(1, f))), h, h / 2); ctx.fill();
    }

    // Snowflakes
    const snow = []; for (let i = 0; i < 46; i++) snow.push({ x: Math.random() * WW, y: Math.random() * WH, s: 0.8 + Math.random() * 1.8, v: 8 + Math.random() * 14 });

    function drawBackground() {
      // Platz vor dem Stand: Kopfsteinpflaster mit Schnee
      ctx.fillStyle = '#5d6b78'; ctx.fillRect(0, COUNTER_Y, WW, WH - COUNTER_Y);
      for (let y = COUNTER_Y + 6; y < WH; y += 16) for (let x = ((y / 16) % 2) * 9; x < WW; x += 18) {
        ctx.fillStyle = (x * 7 + y) % 3 ? '#6b7a87' : '#55626e'; rr(x, y, 15, 12, 3); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,.55)';
      for (let i = 0; i < 18; i++) { const x = (i * 53) % WW, y = COUNTER_Y + 60 + (i * 37) % 120; ctx.beginPath(); ctx.ellipse(x, y, 14, 4, 0, 0, Math.PI * 2); ctx.fill(); }
      // Küchenboden: Holzdielen
      ctx.fillStyle = '#9a6a3e'; ctx.fillRect(0, 60, WW, COUNTER_Y - 60);
      for (let x = 0; x < WW; x += 30) {
        ctx.fillStyle = (x / 30) % 2 ? '#a57446' : '#93633a'; ctx.fillRect(x, 60, 29, COUNTER_Y - 60);
        ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(x + 29, 60, 1, COUNTER_Y - 60);
        for (let y = 60 + (x % 90); y < COUNTER_Y; y += 90) ctx.fillRect(x, y, 29, 1);
      }
      // Rückwand + Markise (von oben gesehen)
      for (let i = 0; i < 12; i++) { ctx.fillStyle = i % 2 ? '#f4f1ea' : '#c62828'; ctx.fillRect(i * 30, 0, 30, 60); }
      ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(0, 54, WW, 6);
    }

    function drawStations() {
      // Kisten mit Zutaten
      for (const cr of CRATES) {
        const open = unlockedSoups().includes(cr.soup);
        ctx.fillStyle = '#6b4220'; rr(cr.x, cr.y, cr.w, cr.h, 4); ctx.fill();
        ctx.fillStyle = '#8a5a2e'; rr(cr.x + 3, cr.y + 3, cr.w - 6, cr.h - 6, 3); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(cr.x + 3, cr.y + cr.h / 2 - 1, cr.w - 6, 2);
        ctx.globalAlpha = open ? 1 : 0.35; emo(SOUPS[cr.soup].icon, cr.x + cr.w / 2, cr.y + cr.h / 2, 20); ctx.globalAlpha = 1;
        if (!open) emo('🔒', cr.x + cr.w - 6, cr.y + 6, 12);
        if (board.soup === cr.soup && board.prog > 0) { ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 2; rr(cr.x, cr.y, cr.w, cr.h, 4); ctx.stroke(); }
      }
      // Schneidebrett-Tisch
      ctx.fillStyle = '#c9a27a'; rr(BOARD.x, BOARD.y, BOARD.w, BOARD.h, 6); ctx.fill();
      ctx.fillStyle = '#e8c79a'; rr(BOARD.x + 8, BOARD.y + 7, 60, 30, 5); ctx.fill();
      const cutting = P.task && P.task.type === 'cut' && P.task.working && atTarget();
      // Messer (hackt beim Schneiden)
      const chop = cutting ? Math.abs(Math.sin(time * 18)) * 7 : 0;
      ctx.fillStyle = '#d0d4da'; ctx.fillRect(BOARD.x + 74, BOARD.y + 8 - chop, 4, 20);
      ctx.fillStyle = '#3b2412'; ctx.fillRect(BOARD.x + 74, BOARD.y + 24 - chop, 4, 9);
      if (board.soup && board.prog > 0) {
        const n = Math.ceil(board.prog * 8);
        for (let i = 0; i < n; i++) circ(BOARD.x + 18 + (i % 4) * 11, BOARD.y + 16 + Math.floor(i / 4) * 10, 3.2, SOUPS[board.soup].color);
        bar(BOARD.x + 8, BOARD.y + BOARD.h + 4, BOARD.w - 16, 6, board.prog, '#ffd84a');
      } else {
        emo(SOUPS[board.soup || unlockedSoups()[0]].icon, BOARD.x + 38, BOARD.y + 22, 16);
      }
      // Ablage für geschnittene Zutaten
      ctx.fillStyle = '#b08a62'; rr(ABLAGE.x, ABLAGE.y, ABLAGE.w, ABLAGE.h, 6); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.12)'; rr(ABLAGE.x + 3, ABLAGE.y + 3, ABLAGE.w - 6, ABLAGE.h - 6, 4); ctx.fill();
      if (!ablage.length) txt('Ablage', ABLAGE.x + ABLAGE.w / 2, ABLAGE.y + ABLAGE.h / 2, 10, 'rgba(255,255,255,.75)');
      ablage.forEach((soup, i) => {
        const x = ABLAGE.x + 14 + (i % 2) * 22, y = ABLAGE.y + 14 + Math.floor(i / 2) * 18;
        ell(x, y, 10, 6, '#e8c79a');
        for (let k = 0; k < 4; k++) circ(x - 4 + (k % 2) * 8, y - 1 + Math.floor(k / 2) * 3, 2.2, SOUPS[soup].color);
      });
      // Herd
      ctx.fillStyle = '#3a3f48'; rr(STOVE.x, STOVE.y, STOVE.w, STOVE.h, 8); ctx.fill();
      ctx.fillStyle = '#4a505a'; rr(STOVE.x + 4, STOVE.y + 4, STOVE.w - 8, STOVE.h - 8, 6); ctx.fill();
      for (let i = 0; i < 2; i++) {
        const p = POTS[i], pt = pots[i], active = i < potCount();
        // Platte
        ctx.strokeStyle = active ? (pt.st === 'cooking' ? '#ff6b3d' : '#2a2e35') : '#2a2e35'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(p.cx, p.cy, 34, 0, Math.PI * 2); ctx.stroke();
        if (!active) { emo('🔒', p.cx, p.cy, 20); continue; }
        const g = lv('pot' + i) * 2;                                                     // ausgebauter Topf ist etwas größer
        if (pt.st === 'empty') {
          circ(p.cx, p.cy, 28 + g, '#6d727c'); circ(p.cx, p.cy, 23 + g, '#2f333a');
          continue;
        }
        // Topf mit Inhalt
        circ(p.cx, p.cy, 29 + g, '#8d939d'); circ(p.cx, p.cy, 24 + g, pt.st === 'burnt' ? '#1b1b1b' : SOUPS[pt.soup].color);
        ctx.fillStyle = '#8d939d'; ctx.fillRect(p.cx - 38 - g, p.cy - 4, 9, 8); ctx.fillRect(p.cx + 29 + g, p.cy - 4, 9, 8);   // Griffe
        if (pt.st === 'cooking') {
          // Blubbern + Fortschrittsring
          for (let b = 0; b < 4; b++) { const a = time * 2 + b * 1.6; circ(p.cx + Math.cos(a) * 11, p.cy + Math.sin(a * 1.3) * 9, 2.4 + Math.sin(time * 6 + b) * 1, 'rgba(255,255,255,.35)'); }
          ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 4; ctx.beginPath();
          ctx.arc(p.cx, p.cy, 34, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, pt.t / cookTime(pt.soup, i))); ctx.stroke();
        } else if (pt.st === 'ready') {
          const warn = pt.readyT > BURN_WARN;
          if (warn && Math.floor(time * 4) % 2) { ctx.strokeStyle = '#ff5f5f'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(p.cx, p.cy, 34, 0, Math.PI * 2); ctx.stroke(); }
          circ(p.cx + 22, p.cy - 22, 11, warn ? '#ff5f5f' : '#2fd4c2');
          txt(String(pt.portions), p.cx + 22, p.cy - 22, 12, '#fff');
          emo(SOUPS[pt.soup].icon, p.cx, p.cy, 16);
        } else if (pt.st === 'burnt') {
          for (let b = 0; b < 3; b++) circ(p.cx - 8 + b * 8, p.cy - 30 - ((time * 20 + b * 9) % 26), 5, 'rgba(60,60,60,.5)');
          if (pt.clean > 0) bar(p.cx - 24, p.cy + 38, 48, 6, pt.clean / 1.6, '#9ff3e6');
          else txt('putzen', p.cx, p.cy + 2, 11, '#fff');
        }
      }
      // Dampf über kochenden Töpfen
      for (let i = 0; i < potCount(); i++) if (pots[i].st === 'cooking' || pots[i].st === 'ready') {
        for (let s = 0; s < 3; s++) {
          const k = ((time * 0.7 + s / 3) % 1);
          ctx.fillStyle = 'rgba(255,255,255,' + (0.28 * (1 - k)) + ')';
          circ(POTS[i].cx - 8 + s * 8 + Math.sin(time * 2 + s) * 4, POTS[i].cy - 30 - k * 40, 6 + k * 8, ctx.fillStyle);
        }
      }
      // Arbeitsfläche mit Warmhaltetöpfen (rechts hinter der Theke)
      ctx.fillStyle = '#7a8492'; rr(WARM_TABLE.x, WARM_TABLE.y, WARM_TABLE.w, WARM_TABLE.h, 8); ctx.fill();
      ctx.fillStyle = '#9aa4b2'; rr(WARM_TABLE.x + 4, WARM_TABLE.y + 4, WARM_TABLE.w - 8, WARM_TABLE.h - 8, 6); ctx.fill();
      for (let i = 0; i < 3; i++) {
        const W2 = WARM[i], w = warm[i], open = i < warmCount();
        if (!open) {
          ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.5; rr(W2.x - 22, W2.y - 22, 44, 44, 8); ctx.stroke(); ctx.setLineDash([]);
          emo('🔒', W2.x, W2.y, 16); continue;
        }
        ctx.fillStyle = '#5b636f'; rr(W2.x - 23, W2.y - 23, 46, 46, 8); ctx.fill();
        ctx.fillStyle = '#c3c9d2'; rr(W2.x - 20, W2.y - 20, 40, 40, 7); ctx.fill();
        if (w.soup) {
          const f = w.n / warmCap();
          ctx.fillStyle = SOUPS[w.soup].color; rr(W2.x - 16, W2.y - 16, 32, 32, 5); ctx.fill();
          ctx.fillStyle = 'rgba(0,0,0,.25)'; rr(W2.x - 16, W2.y - 16, 32, 32 * (1 - f), 5); ctx.fill();   // Füllstand
          emo(SOUPS[w.soup].icon, W2.x, W2.y, 15);
          circ(W2.x - 20, W2.y - 20, 10, '#2fd4c2'); txt(String(w.n), W2.x - 20, W2.y - 20, 11, '#fff');
          for (let s2 = 0; s2 < 2; s2++) { const k = ((time * 0.6 + s2 / 2) % 1); circ(W2.x - 5 + s2 * 10, W2.y - 26 - k * 22, 4 + k * 5, 'rgba(255,255,255,' + (0.22 * (1 - k)) + ')'); }
        } else {
          ctx.fillStyle = '#8d96a3'; rr(W2.x - 16, W2.y - 16, 32, 32, 5); ctx.fill();
          txt('leer', W2.x, W2.y, 10, 'rgba(255,255,255,.8)');
        }
      }
      // Mülleimer: grauer Eimer mit Deckel
      ctx.fillStyle = 'rgba(0,0,0,.22)'; rr(BIN.x + 2, BIN.y + 4, BIN.w, BIN.h, 6); ctx.fill();
      ctx.fillStyle = '#6d737d'; rr(BIN.x + 3, BIN.y + 6, BIN.w - 6, BIN.h - 6, 5); ctx.fill();
      ctx.fillStyle = '#8d939d'; rr(BIN.x, BIN.y, BIN.w, 8, 4); ctx.fill();
      ctx.fillStyle = '#5b6370'; rr(BIN.x + BIN.w / 2 - 5, BIN.y - 3, 10, 4, 2); ctx.fill();
      emo('🗑️', BIN.x + BIN.w / 2, BIN.y + 19, 13);
      // Küchenradio: Gehäuse, Lautsprecher, Antenne; kleine Noten, solange Musik läuft
      const R = RADIO, playing = MUS && MUS.station !== 'off' && phase === 'day';
      ctx.fillStyle = 'rgba(0,0,0,.22)'; rr(R.x + 2, R.y + 4, R.w, R.h, 6); ctx.fill();
      ctx.strokeStyle = '#3a3a3a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(R.x + R.w - 8, R.y + 2); ctx.lineTo(R.x + R.w + 2, R.y - 10); ctx.stroke();
      ctx.fillStyle = '#b5482f'; rr(R.x, R.y, R.w, R.h, 6); ctx.fill();
      ctx.fillStyle = '#f2e6cf'; rr(R.x + 4, R.y + 5, 15, R.h - 10, 3); ctx.fill();
      ctx.fillStyle = '#7a6a55'; for (let gy = R.y + 8; gy < R.y + R.h - 6; gy += 3.5) ctx.fillRect(R.x + 6, gy, 11, 1.5);
      circ(R.x + 28, R.y + 11, 4.5, '#2a2a2a'); circ(R.x + 28, R.y + 11, 1.5, '#ffd84a');
      circ(R.x + 28, R.y + 22, 3, playing ? '#9ff3e6' : '#555');
      if (playing) for (let k = 0; k < 2; k++) {
        const ph = (time * 0.7 + k * 0.5) % 1;
        ctx.globalAlpha = 1 - ph; txt(k ? '♫' : '♪', R.x + R.w / 2 + 14 + k * 8, R.y - 4 - ph * 16, 11, '#ffe9a8'); ctx.globalAlpha = 1;
      }
      // Kasse
      ctx.fillStyle = '#2f3540'; rr(KASSE.x, KASSE.y, KASSE.w, KASSE.h, 8); ctx.fill();
      ctx.fillStyle = '#1b5e48'; rr(KASSE.x + 8, KASSE.y + 6, KASSE.w - 16, 18, 4); ctx.fill();
      ctx.font = '700 12px ui-monospace,Menlo,monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#9ff3c8'; ctx.fillText(fmtEur(Math.round(cashShow * 10) / 10), KASSE.x + KASSE.w / 2, KASSE.y + 15);
      for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) { ctx.fillStyle = '#5b6370'; rr(KASSE.x + 10 + c * 16, KASSE.y + 27 + r * 10, 12, 7, 2); ctx.fill(); }
      if (cash > 0) {
        const n = Math.min(6, Math.ceil(cash / 4));
        for (let i = 0; i < n; i++) emo('🪙', KASSE.x + KASSE.w + 6 + (i % 3) * 7, KASSE.y + 40 - Math.floor(i / 3) * 6, 13);
        if (Math.floor(time * 2) % 2) { ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 2; rr(KASSE.x - 2, KASSE.y - 2, KASSE.w + 4, KASSE.h + 4, 9); ctx.stroke(); }
      }
    }

    // Geschlechtsneutrale Spielfigur: Bommelmütze, Schal, Schürze – leicht schräg von oben
    function drawPerson(x, y, o) {
      const walking = o.walking, t = o.t || 0, dir = o.dir || 1;
      const bob = walking ? Math.abs(Math.sin(t * 12)) * 2 : 0;
      ell(x, y + 14, 15, 6, 'rgba(0,0,0,.22)');                                         // Schatten
      // Füße
      const fs = walking ? Math.sin(t * 12) * 4 : 0;
      ell(x - 6, y + 12 + fs * 0.3, 4.5, 3.2, '#2b2b33'); ell(x + 6, y + 12 - fs * 0.3, 4.5, 3.2, '#2b2b33');
      // Körper (Jacke) + Schürze
      ell(x, y + 2 - bob, 14, 13, o.coat);
      if (o.apron) { ctx.fillStyle = '#f4f1ea'; rr(x - 8, y - 1 - bob, 16, 15, 4); ctx.fill(); }
      // Arme
      const sw = walking ? Math.sin(t * 12) * 3 : 0;
      ell(x - 13, y + 2 - bob + sw, 4.5, 6, o.coat); ell(x + 13, y + 2 - bob - sw, 4.5, 6, o.coat);
      circ(x - 13, y + 7 - bob + sw, 3, o.skin); circ(x + 13, y + 7 - bob - sw, 3, o.skin);
      // Schal
      if (o.scarf) { ctx.fillStyle = o.scarf; rr(x - 10, y - 11 - bob, 20, 6, 3); ctx.fill(); ctx.fillRect(x + 3 * dir, y - 7 - bob, 4, 9); }
      // Kopf
      circ(x, y - 18 - bob, 10, o.skin);
      // Gesicht (Blickrichtung)
      circ(x + 3.5 * dir, y - 18 - bob, 1.4, '#2a1a12'); circ(x + 7 * dir, y - 18 - bob, 1.2, '#2a1a12');
      if (o.mood === 'happy') { ctx.strokeStyle = '#7a3b2a'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x + 4 * dir, y - 14 - bob, 3, 0.2, Math.PI - 0.2); ctx.stroke(); }
      if (o.mood === 'angry') { ctx.strokeStyle = '#7a3b2a'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x + 4 * dir, y - 11 - bob, 3, Math.PI + 0.3, -0.3); ctx.stroke(); }
      // Haare/Mütze
      if (o.hat) {
        ctx.fillStyle = o.hat; ctx.beginPath(); ctx.arc(x, y - 20 - bob, 10.5, Math.PI, 0); ctx.fill();
        ctx.fillStyle = o.hatBand || '#f4f1ea'; rr(x - 11, y - 22 - bob, 22, 5, 2.5); ctx.fill();
        circ(x, y - 31 - bob, 4.5, o.hatBand || '#f4f1ea');                                 // Bommel
      } else if (o.hair) {
        ctx.fillStyle = o.hair; ctx.beginPath(); ctx.arc(x, y - 20 - bob, 10.5, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
      }
    }

    const LOOKS = [
      { coat: '#2e5c8a', hat: '#c62828', hatBand: '#fff', scarf: '#f2c94c', skin: '#f0c8a0' },
      { coat: '#6b3fa0', hair: '#3b2618', scarf: '#2fd4c2', skin: '#d9a47e' },
      { coat: '#3e7d4a', hat: '#f2c94c', hatBand: '#3e7d4a', skin: '#8d5a3b' },
      { coat: '#8a4b2b', hair: '#d8b35a', scarf: '#c62828', skin: '#f0c8a0' },
      { coat: '#40444f', hat: '#2fd4c2', hatBand: '#fff', scarf: '#ff8a5c', skin: '#c48a64' },
      { coat: '#b8325e', hair: '#1e1e1e', skin: '#f3d2b5' }
    ];

    function drawCustomers() {
      for (const c of customers) {
        const L = LOOKS[c.look];
        drawPerson(c.x, CUST_Y, Object.assign({ walking: c.st === 'come' || c.leaveT > 0.6, t: time + c.id * 9, dir: 0, mood: c.st === 'happy' ? 'happy' : c.st === 'angry' ? 'angry' : '' }, L));
        if (c.st === 'wait' || c.st === 'come') {
          // Bestellblase + Geduld
          const bx = c.x, by = CUST_Y - 64;
          ctx.fillStyle = '#fff'; rr(bx - 19, by - 16, 38, 30, 10); ctx.fill();
          ctx.beginPath(); ctx.moveTo(bx - 5, by + 13); ctx.lineTo(bx + 5, by + 13); ctx.lineTo(bx, by + 20); ctx.fill();
          emo(SOUPS[c.soup].icon, bx, by - 1, 20);
          if (c.st === 'wait') {
            const f = c.pat / c.maxPat;
            bar(bx - 20, CUST_Y + 24, 40, 6, f, f > 0.5 ? '#7ddc6a' : f > 0.25 ? '#f2c94c' : '#ff5f5f');
            if (c.hitT > 0) emo('😒', c.x + 18, CUST_Y - 30, 16);   // Geduldsabzug durch verärgerten Gast
          }
        }
      }
    }

    function drawCounter() {
      ctx.fillStyle = '#5a3a1e'; ctx.fillRect(0, COUNTER_Y - 4, WW, 40);
      ctx.fillStyle = '#7a5130'; ctx.fillRect(0, COUNTER_Y - 4, WW, 10);
      ctx.fillStyle = '#c62828'; rr(WW / 2 - 92, COUNTER_Y + 10, 184, 22, 6); ctx.fill();
      txt('SUPPENKÜCHE AALEN', WW / 2, COUNTER_Y + 21, 13, '#fff');
      // Lichterkette an der Theke
      for (let i = 0; i < 13; i++) {
        const x = 12 + i * 28, y = COUNTER_Y + 2 + Math.sin(i * 1.3) * 2, on = (Math.floor(time * 2) + i) % 3 !== 0;
        circ(x, y, 3.2, on ? ['#ffd84a', '#ff6b6b', '#7ddc6a', '#5bb8ff'][i % 4] : 'rgba(255,255,255,.3)');
      }
    }

    function drawPlayer() {
      drawPerson(P.x, P.y, { walking: Math.hypot(P.tx - P.x, P.ty - P.y) > 1.5, t: P.walk, dir: P.dir,
        coat: '#2f6b5a', hat: '#ff8a3d', hatBand: '#fff3e0', scarf: '#ffd84a', skin: '#e8b48c', apron: true });
      drawCarried(P.carry, P.x, P.y);
    }
    // Getragenes über dem Kopf (Spielfigur und Helfer)
    function drawCarried(list, px, py) {
      list.forEach((c, i) => {
        const x = px + (i - (list.length - 1) / 2) * 20, y = py - 46;
        if (c.kind === 'batch') {
          circ(x, y + 2, 15, '#8d939d'); circ(x, y + 2, 11.5, SOUPS[c.soup].color);
          ctx.fillStyle = '#8d939d'; ctx.fillRect(x - 20, y, 6, 5); ctx.fillRect(x + 14, y, 6, 5);
          circ(x + 13, y - 10, 8, '#2fd4c2'); txt(String(c.n), x + 13, y - 10, 10, '#fff');
        } else if (c.kind === 'chopped') { ell(x, y + 4, 14, 8, '#c9a27a'); for (let k = 0; k < 6; k++) circ(x - 7 + (k % 3) * 7, y + 2 + Math.floor(k / 3) * 4, 2.6, SOUPS[c.soup].color); }
        else { ell(x, y + 4, 11, 7, '#f4efe4'); ell(x, y + 2, 8, 4.5, SOUPS[c.soup].color); emo(SOUPS[c.soup].icon, x, y - 9, 11); }
      });
    }

    function drawHelpers() {
      const drawH = (h, look) => {
        drawPerson(h.x, h.y, Object.assign({ walking: Math.hypot(h.tx - h.x, h.ty - h.y) > 1.5, t: h.walk, dir: h.dir, apron: true }, look));
        txt('Helfer', h.x, h.y + 25, 9, '#fff');
        if (h.carry) drawCarried([h.carry], h.x, h.y);
        const t = h.task, atT = Math.hypot(h.tx - h.x, h.ty - h.y) <= 1.5;
        if (t && atT && t.type === 'cut') bar(h.x - 16, h.y - 40, 32, 5, h.work / (cutTime(t.soup) * 1.4), '#ffd84a');
        if (t && atT && t.type === 'clean') bar(h.x - 16, h.y - 40, 32, 5, h.work / 1.6, '#9ff3e6');
      };
      if (lv('hCut')) drawH(helpers.cut, { coat: '#7a4bb3', hair: '#5a3a1e', skin: '#c48a64' });
      if (lv('hServe')) drawH(helpers.serve, { coat: '#b8325e', hat: '#2fd4c2', skin: '#f0c8a0' });
      if (lv('hCash')) { drawPerson(130, 360, { walking: false, t: time, dir: -1, coat: '#2e5c8a', hair: '#1e1e1e', skin: '#8d5a3b', apron: true }); txt('Helfer', 130, 385, 9, '#fff'); }
    }

    function drawHud() {
      ctx.fillStyle = 'rgba(15,22,34,.72)'; rr(70, 8, 220, 40, 12); ctx.fill();
      const prep = phase === 'day' && prepT > 0;
      const m = Math.max(0, Math.ceil(prep ? prepT : dayT)), timeStr = Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0');
      txt('Tag ' + S.day + (phase === 'day' ? (prep ? ' · Vorb. ' : ' · ') + timeStr : ''), prep ? 132 : 120, 28, 14, '#fff');
      txt('💶 ' + fmtEur(Math.round(S.money * 10) / 10), 238, 28, 14, '#ffd84a');
      if (prep) bar(80, 43, 200, 4, 1 - prepT / PREP_LEN, '#ffd84a');
      else if (phase === 'day') bar(80, 43, 200, 4, dayT / DAY_LEN, dayT < 20 ? '#ff7a5c' : '#2fd4c2');
      if (prep) {                                            // Hinweis über der Theke
        ctx.fillStyle = 'rgba(10,16,28,.7)'; rr(WW / 2 - 110, COUNTER_Y - 44, 220, 26, 13); ctx.fill();
        txt('Vorbereitung: noch keine Gäste', WW / 2, COUNTER_Y - 31, 12, '#ffd84a');
      }
      // Tagesumsatz unten
      ctx.fillStyle = 'rgba(15,22,34,.72)'; rr(WW / 2 - 90, WH - 38, 180, 28, 10); ctx.fill();
      txt('Heute: ' + fmtEur(Math.round(today.earned * 10) / 10) + ' · ' + today.served + ' Gäste', WW / 2, WH - 24, 12, '#fff');
    }

    // Einstiegshilfe: dezent orange pulsierende Kontur um die nächste Station
    function drawTutorial() {
      if (!tut || phase !== 'day') return;
      const a = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(time * 5));
      ctx.save(); ctx.strokeStyle = 'rgba(255,154,60,' + a + ')'; ctx.lineWidth = 2.5;
      ctx.shadowColor = 'rgba(255,154,60,' + a * 0.8 + ')'; ctx.shadowBlur = 8;
      if (tut.board > 0) { rr(BOARD.x - 4, BOARD.y - 4, BOARD.w + 8, BOARD.h + 8, 9); ctx.stroke(); }
      if (tut.pot > 0) for (let i = 0; i < potCount(); i++) { ctx.beginPath(); ctx.arc(POTS[i].cx, POTS[i].cy, 40, 0, Math.PI * 2); ctx.stroke(); }
      if (tut.warm > 0) for (let i = 0; i < warmCount(); i++) { rr(WARM[i].x - 27, WARM[i].y - 27, 54, 54, 10); ctx.stroke(); }
      ctx.restore();
    }

    function drawFx() {
      for (const p of pops) { ctx.globalAlpha = Math.max(0, 1 - p.t / 1.1); txt(p.text, p.x, p.y - p.t * 30, 14, p.color); }
      ctx.globalAlpha = 1;
      for (const t of toasts) {
        ctx.globalAlpha = Math.min(1, (1.6 - t.t) * 3);
        ctx.font = '700 12px system-ui,sans-serif'; const w = ctx.measureText(t.text).width + 16;
        const x = Math.max(w / 2 + 4, Math.min(WW - w / 2 - 4, t.x));
        ctx.fillStyle = 'rgba(15,22,34,.85)'; rr(x - w / 2, t.y - 11, w, 22, 8); ctx.fill();
        txt(t.text, x, t.y, 12, '#fff');
      }
      ctx.globalAlpha = 1;
      // Schnee
      ctx.fillStyle = 'rgba(255,255,255,.75)';
      for (const f of snow) { const y = (f.y + time * f.v) % WH; circ((f.x + Math.sin(time + f.y) * 6 + WW) % WW, y, f.s, 'rgba(255,255,255,.75)'); }
    }

    function draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#1c2a3a'; ctx.fillRect(0, 0, W, H);
      ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * ox, dpr * oy);
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, WW, WH); ctx.clip();
      drawBackground(); drawStations(); drawTutorial(); drawHelpers();
      // Figur und Kunden nach Tiefe
      drawPlayer(); drawCounter(); drawCustomers(); drawHud(); drawFx();
      ctx.restore();
      // Hinweis im Querformat
      if (W > H * 1.15) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = 'rgba(15,22,34,.8)'; rr(W / 2 - 120, H - 40, 240, 28, 14); ctx.fill();
        ctx.font = '600 13px system-ui,sans-serif'; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('📱↻  Hochformat für beste Sicht', W / 2, H - 26);
      }
    }

    // ---------- Schleife ----------
    let paused = false, alive = true, last = performance.now(), raf = 0, saveT = 0;
    let timeScale = 1;                                         // DEV-Zeitraffer: 1×, 2×, 4×
    if (DEV) {
      const tb = root.querySelector('.sk-dev');
      tb.addEventListener('click', () => { timeScale = timeScale >= 4 ? 1 : timeScale * 2; tb.textContent = 'DEV ⏩ ' + timeScale + '×'; });
    }
    function frame(now) {
      if (!alive) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!paused) {
        for (let k = 0; k < timeScale; k++) update(dt);        // mehrere kleine Schritte statt eines großen
        saveT += dt; if (saveT > 5) { saveT = 0; save(); }
      }
      if (MUS) MUS.setActive(phase === 'day' && (!paused || radioOpen));
      draw();
      raf = requestAnimationFrame(frame);
    }
    const onVis = () => { if (document.hidden) save(); };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pagehide', save);

    resetDay(); dayT = DAY_LEN;
    // Wurde mitten in einem Markttag aufgehört? Dann dort weitermachen.
    const resuming = restoreRun(S.run);
    if (!resuming) S.run = null;
    showIntro(resuming);
    raf = requestAnimationFrame(frame);

    return {
      destroy() {
        alive = false; cancelAnimationFrame(raf); save(); ro.disconnect(); SND.silence(); if (MUS) MUS.setActive(false);
        document.removeEventListener('visibilitychange', onVis); window.removeEventListener('pagehide', save);
        root.remove(); style.remove();
      },
      setPaused(v) { paused = !!v || radioOpen; last = performance.now(); if (paused) SND.silence(); }
    };
  }

  window.SuppenkuecheAalen = { mount };
})();

