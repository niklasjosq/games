/* ============================================================
   SPIELRAUM — mit anderen Kindern im Heimnetz spielen.

   Für JEDES Spiel der Plattform, das mehrere Kinder an mehreren
   Geräten zusammenspielen lassen will. Zwei Teile:

     new Spielraum({spiel, version, name, avatar, gepaeck})
         die Verbindung zum Heimserver (WebSocket an /netz/ws)
         gepaeck: etwas Eigenes, das man mitbringt (z. B. der Held) —
         freiwillig, später änderbar mit setzeGepaeck(…)

     zeigeLobby(kasten, spielraum, {maxSpieler, zeigeOptionen, zeigePlatz})
         die fertige Lobby: offene Räume, Plätze, Bereit, Start

   Tablets schlafen gern ein, und iPads trennen die Verbindung dabei
   ohne Bescheid. Deshalb passt ein »Wachhund« auf: kommt zu lange
   nichts vom Server, wird neu verbunden — mit demselben Schlüssel,
   und der Server gibt den alten Platz zurück.

   Der Server ist freiwillig: Ist er nicht da, sagt die Lobby das
   freundlich, und allein spielen geht weiterhin.
   ============================================================ */

const SPIELRAUM_STILLE_IM_SPIEL = 3000;    // im Spiel kommen 10 Stände pro Sekunde
const SPIELRAUM_STILLE_IN_LOBBY = 15000;   // in der Lobby alle 5 s ein Puls
const SPIELRAUM_WARTEN_MAX = 5000;

function spielraumAdresse() {
  return (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/netz/ws';
}

function Spielraum(o) {
  this.spiel = o.spiel;
  this.version = o.version;
  this.name = o.name;
  this.avatar = o.avatar;
  this.gepaeck = o.gepaeck;
  this.adresse = o.adresse || spielraumAdresse();
  this.WS = o.WebSocket || (typeof WebSocket !== 'undefined' ? WebSocket : null);
  this.speicher = o.speicher !== undefined ? o.speicher : (typeof sessionStorage !== 'undefined' ? sessionStorage : null);
  this.uhr = o.uhr || function () { return Date.now(); };
  this.planer = o.planer || {
    spaeter: function (fn, ms) { return setTimeout(fn, ms); },
    immer: function (fn, ms) { return setInterval(fn, ms); },
    stopp: function (uhr) { clearTimeout(uhr); }
  };

  this.hoerer = {};
  this.ws = null;
  this.zustand = 'aus';          // 'aus' | 'verbinde' | 'offen' | 'getrennt'
  this.ich = null;
  this.raum = null;
  this.raumliste = null;
  this.imSpiel = false;
  this.warSchonVerbunden = false;
  this.fehlversuche = 0;
  this.letzteNachricht = 0;
  this.neuUhr = null;
  this.wachhund = null;
  this.gewolltZu = false;
}

/* ---------- Zuhören ---------- */
Spielraum.prototype.on = function (name, fn) {
  (this.hoerer[name] = this.hoerer[name] || []).push(fn);
  const hoerer = this.hoerer[name];
  return function () {
    const i = hoerer.indexOf(fn);
    if (i !== -1) hoerer.splice(i, 1);
  };
};

Spielraum.prototype.melde = function (name, daten) {
  for (const fn of (this.hoerer[name] || []).slice()) {
    try { fn(daten); } catch (e) { if (typeof console !== 'undefined') console.error(e); }
  }
  for (const fn of (this.hoerer['*'] || []).slice()) {
    try { fn(name, daten); } catch (e) { /* egal */ }
  }
};

/* ---------- Der Schlüssel, um nach dem Einschlafen wiederzukommen ---------- */
Spielraum.prototype.schluesselName = function () { return 'spielraum.' + this.spiel + '.schluessel'; };
Spielraum.prototype.leseSchluessel = function () {
  try { return this.speicher ? this.speicher.getItem(this.schluesselName()) : null; } catch (e) { return null; }
};
Spielraum.prototype.merkeSchluessel = function (token) {
  try { if (this.speicher) this.speicher.setItem(this.schluesselName(), token); } catch (e) { /* egal */ }
};

/* Saß dieser Tab in einem Raum? Dann kann die Seite nach dem Neuladen
   gleich wieder hinein, ohne dass das Kind etwas tippen muss. */
Spielraum.prototype.merkeRaum = function (imRaum) {
  try {
    if (!this.speicher) return;
    if (imRaum) this.speicher.setItem('spielraum.' + this.spiel + '.imRaum', '1');
    else this.speicher.removeItem('spielraum.' + this.spiel + '.imRaum');
  } catch (e) { /* egal */ }
};

function warImSpielraum(spiel, speicher) {
  try {
    speicher = speicher || (typeof sessionStorage !== 'undefined' ? sessionStorage : null);
    return !!speicher && speicher.getItem('spielraum.' + spiel + '.imRaum') === '1';
  } catch (e) {
    return false;
  }
}

/* ---------- Verbinden ---------- */
Spielraum.prototype.verbinde = function () {
  if (!this.WS) { this.zustand = 'getrennt'; this.melde('zustand', this.zustand); return; }
  if (this.ws && (this.zustand === 'offen' || this.zustand === 'verbinde')) return;
  this.gewolltZu = false;
  if (this.neuUhr) { this.planer.stopp(this.neuUhr); this.neuUhr = null; }
  this.zustand = 'verbinde';
  this.melde('zustand', this.zustand);

  let ws;
  try {
    ws = new this.WS(this.adresse);
  } catch (e) {
    this.getrennt();
    return;
  }
  this.ws = ws;
  const selbst = this;
  ws.onopen = function () {
    if (selbst.ws !== ws) return;
    selbst.zustand = 'offen';
    selbst.fehlversuche = 0;
    selbst.letzteNachricht = selbst.uhr();
    selbst.schicke({ t: 'hallo', spiel: selbst.spiel, version: selbst.version,
                     name: selbst.name, avatar: selbst.avatar, token: selbst.leseSchluessel() || undefined,
                     gepaeck: selbst.gepaeck });
    if (selbst.warSchonVerbunden) selbst.melde('wieder');
    selbst.warSchonVerbunden = true;
    selbst.melde('zustand', selbst.zustand);
  };
  ws.onmessage = function (e) {
    if (selbst.ws !== ws) return;
    selbst.letzteNachricht = selbst.uhr();
    let n;
    try { n = JSON.parse(e.data); } catch (x) { return; }
    selbst.empfange(n);
  };
  ws.onclose = function () {
    if (selbst.ws !== ws) return;
    selbst.getrennt();
  };
  ws.onerror = function () { /* danach kommt immer onclose */ };

  if (!this.wachhund) this.wachhund = this.planer.immer(function () { selbst.passAuf(); }, 1000);
  this.haengeSichtbarkeitAn();
};

Spielraum.prototype.getrennt = function () {
  this.ws = null;
  if (this.gewolltZu) {
    this.zustand = 'aus';
    this.melde('zustand', this.zustand);
    return;
  }
  this.zustand = 'getrennt';
  this.fehlversuche++;
  this.melde('zustand', this.zustand);
  this.melde('getrennt');
  // Immer wieder versuchen, aber nicht hektisch: 0,5 s, 1 s, 2 s, 4 s, 5 s, 5 s …
  const warten = Math.min(SPIELRAUM_WARTEN_MAX, 500 * Math.pow(2, Math.min(this.fehlversuche - 1, 4)));
  const selbst = this;
  if (this.neuUhr) this.planer.stopp(this.neuUhr);
  this.neuUhr = this.planer.spaeter(function () { selbst.neuUhr = null; selbst.verbinde(); }, warten);
};

/* Der Wachhund: kommt zu lange nichts, ist die Leitung wohl tot */
Spielraum.prototype.passAuf = function () {
  if (this.zustand !== 'offen' || !this.ws) return;
  const grenze = this.imSpiel ? SPIELRAUM_STILLE_IM_SPIEL : SPIELRAUM_STILLE_IN_LOBBY;
  if (this.uhr() - this.letzteNachricht > grenze) this.neuVerbinden();
};

Spielraum.prototype.neuVerbinden = function () {
  const alt = this.ws;
  this.ws = null;
  if (alt) { try { alt.close(); } catch (e) { /* egal */ } }
  this.zustand = 'getrennt';
  this.verbinde();
};

/* Wacht das Tablet auf, sofort nachsehen, ob die Leitung noch lebt */
Spielraum.prototype.haengeSichtbarkeitAn = function () {
  if (this.sichtbarkeitDran || typeof document === 'undefined' || !document.addEventListener) return;
  this.sichtbarkeitDran = true;
  const selbst = this;
  function aufgewacht() {
    if (selbst.gewolltZu) return;
    if (selbst.zustand !== 'offen') selbst.verbinde();
    else if (selbst.uhr() - selbst.letzteNachricht > SPIELRAUM_STILLE_IM_SPIEL) selbst.neuVerbinden();
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) aufgewacht(); });
  if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('pageshow', aufgewacht);
};

Spielraum.prototype.schliesse = function () {
  this.gewolltZu = true;
  if (this.neuUhr) { this.planer.stopp(this.neuUhr); this.neuUhr = null; }
  if (this.ws) { try { this.ws.close(); } catch (e) { /* egal */ } }
  this.ws = null;
  this.zustand = 'aus';
  this.melde('zustand', this.zustand);
};

/* ---------- Nachrichten ---------- */
Spielraum.prototype.schicke = function (n) {
  if (!this.ws || this.zustand !== 'offen') return false;
  try { this.ws.send(JSON.stringify(n)); return true; } catch (e) { return false; }
};

Spielraum.prototype.empfange = function (n) {
  switch (n.t) {
    case 'willkommen':
      this.ich = n.du;
      this.merkeSchluessel(n.token);
      break;
    case 'raumliste':
      this.raumliste = n;
      break;
    case 'raum':
      this.raum = n.raum;
      this.imSpiel = n.raum.status === 'laeuft';
      this.merkeRaum(true);
      break;
    case 'gestartet':
    case 'stand':
      this.imSpiel = true;
      break;
    case 'ende':
      this.imSpiel = false;
      break;
    case 'verlassen':
      this.raum = null;
      this.imSpiel = false;
      this.merkeRaum(false);
      break;
    case 'fehler':
      if (n.art === 'version') this.melde('version', n);
      break;
    case 'puls':
      return;
  }
  this.melde(n.t, n);
};

Spielraum.prototype.raeume = function () { return this.schicke({ t: 'raeume' }); };
Spielraum.prototype.erstelle = function (optionen) { return this.schicke({ t: 'erstelle', optionen: optionen }); };
Spielraum.prototype.betrete = function (code, platz) { return this.schicke({ t: 'betrete', code: code, platz: platz }); };
Spielraum.prototype.verlasse = function () { return this.schicke({ t: 'verlasse' }); };
Spielraum.prototype.bereit = function () { return this.schicke({ t: 'bereit' }); };
/* Das eigene Gepäck ändern — auch vor dem Verbinden, dann reist es mit »hallo« */
Spielraum.prototype.setzeGepaeck = function (gepaeck) {
  this.gepaeck = gepaeck;
  return this.schicke({ t: 'gepaeck', gepaeck: gepaeck });
};
Spielraum.prototype.setzeOptionen = function (optionen) { return this.schicke({ t: 'optionen', optionen: optionen }); };
Spielraum.prototype.starte = function () { return this.schicke({ t: 'starte' }); };
Spielraum.prototype.nochmal = function () { return this.schicke({ t: 'nochmal' }); };
Spielraum.prototype.befehl = function (b) { return this.schicke({ t: 'befehl', befehl: b }); };

Spielraum.prototype.binGastgeber = function () { return !!this.raum && this.raum.gastgeber === this.ich; };
Spielraum.prototype.meinPlatz = function () {
  const ich = this.ich;
  return this.raum ? this.raum.sitze.find(function (s) { return s.id === ich; }) || null : null;
};

/* ============================================================
   DIE LOBBY
   kasten:   ein leeres Element, in das die Lobby gemalt wird
   o.maxSpieler      wie viele Plätze ein Raum hat
   o.zeigeOptionen(element, optionen, darfAendern, aendere)
                     malt die Spiel-Einstellungen (z. B. die Karte)
   o.zeigePlatz(element, sitz)  malt etwas zu einem Platz dazu (z. B. sitz.schild)
   o.standardOptionen  womit ein neuer Raum beginnt
   ============================================================ */
function zeigeLobby(kasten, raum, o) {
  if (kasten.lobbyAbmelden) kasten.lobbyAbmelden();
  const abmelden = [];
  const neuMalen = function () { maleLobby(kasten, raum, o); };
  for (const name of ['zustand', 'raumliste', 'raum', 'verlassen', 'willkommen', 'fehler']) {
    abmelden.push(raum.on(name, neuMalen));
  }
  kasten.lobbyAbmelden = function () { for (const a of abmelden) a(); kasten.lobbyAbmelden = null; };
  if (raum.zustand === 'aus') raum.verbinde();
  else if (raum.zustand === 'offen') raum.raeume();
  neuMalen();
}

function lobbyElement(tag, klasse, text) {
  const el = document.createElement(tag);
  if (klasse) el.className = klasse;
  if (text !== undefined) el.textContent = text;
  return el;
}

function maleLobby(kasten, raum, o) {
  kasten.innerHTML = '';

  // Wie steht es um die Verbindung?
  const zeile = lobbyElement('p', 'lobbyzustand');
  if (raum.zustand === 'offen') {
    zeile.textContent = '🟢 Verbunden mit dem Heimserver';
  } else if (raum.fehlversuche >= 2 && !raum.warSchonVerbunden) {
    zeile.textContent = '🔴 Der Heimserver antwortet gerade nicht. Allein spielen geht trotzdem!';
    zeile.classList.add('aus');
  } else if (raum.zustand === 'getrennt') {
    zeile.textContent = '🟠 Verbindung weg — ich versuche es weiter …';
  } else {
    zeile.textContent = '🟠 Verbinde mit dem Heimserver …';
  }
  kasten.appendChild(zeile);
  if (raum.zustand !== 'offen') return;

  if (raum.raum) maleRaum(kasten, raum, o);
  else maleRaumliste(kasten, raum, o);
}

function maleRaumliste(kasten, raum, o) {
  const liste = raum.raumliste || { raeume: [], kinder: 0 };
  if (liste.kinder > 0) {
    kasten.appendChild(lobbyElement('p', 'lobbykinder',
      '👥 ' + liste.kinder + (liste.kinder === 1 ? ' Kind spielt' : ' Kinder spielen') + ' gerade im Heimnetz.'));
  }
  if (liste.raeume.length === 0) {
    kasten.appendChild(lobbyElement('p', 'hinweistext', 'Noch ist kein Raum offen. Mach einfach einen auf!'));
  }
  for (const r of liste.raeume) {
    const karte = lobbyElement('div', 'raumkarte');
    const kopf = lobbyElement('div', 'raumkopf');
    kopf.appendChild(lobbyElement('b', '', r.name));
    kopf.appendChild(lobbyElement('span', 'raumcode', r.code));
    karte.appendChild(kopf);

    const leute = lobbyElement('div', 'raumleute');
    for (const s of r.sitze) {
      leute.appendChild(lobbyElement('span', 'raumtier' + (s.da ? '' : ' weg'), s.avatar + ' ' + s.name));
    }
    karte.appendChild(leute);

    const voll = r.sitze.length >= (o.maxSpieler || 4);
    if (r.status === 'warten') {
      const knopf = lobbyElement('button', 'gross blau', voll ? 'Raum ist voll' : 'Beitreten →');
      knopf.disabled = voll;
      knopf.onclick = function () { raum.betrete(r.code); };
      karte.appendChild(knopf);
    } else {
      karte.appendChild(lobbyElement('p', 'hinweistext', r.status === 'laeuft' ? '🎮 Hier wird gerade gespielt.' : '🏁 Die Runde ist vorbei.'));
      // Wer rausgeflogen ist (Tablet eingeschlafen), tippt auf seinen Platz
      for (const s of r.sitze) {
        if (s.da) continue;
        const zurueck = lobbyElement('button', 'klein', '↩ Ich bin ' + s.avatar + ' ' + s.name + ' — wieder einsteigen');
        zurueck.onclick = function () { raum.betrete(r.code, s.id); };
        karte.appendChild(zurueck);
      }
    }
    kasten.appendChild(karte);
  }
  const neu = lobbyElement('button', 'gross', '➕ Neuen Raum aufmachen');
  neu.onclick = function () { raum.erstelle(o.standardOptionen); };
  kasten.appendChild(neu);
}

function maleRaum(kasten, raum, o) {
  const r = raum.raum;
  const gastgeber = r.sitze.find(function (s) { return s.id === r.gastgeber; });
  const binGastgeber = raum.binGastgeber();
  const meiner = raum.meinPlatz();

  const kopf = lobbyElement('div', 'raumkopf');
  kopf.appendChild(lobbyElement('h2', '', r.name));
  kopf.appendChild(lobbyElement('span', 'raumcode', 'Code: ' + r.code));
  kasten.appendChild(kopf);

  const plaetze = lobbyElement('div', 'plaetze');
  const anzahl = Math.max(o.maxSpieler || 4, r.sitze.length);
  for (let i = 0; i < anzahl; i++) {
    const s = r.sitze[i];
    if (!s) {
      plaetze.appendChild(lobbyElement('div', 'platz frei', 'frei'));
      continue;
    }
    const platz = lobbyElement('div', 'platz' + (s.da ? '' : ' weg') + (s.id === raum.ich ? ' ich' : ''));
    platz.appendChild(lobbyElement('span', 'platztier', s.avatar));
    platz.appendChild(lobbyElement('b', '', s.name + (s.id === raum.ich ? ' (du)' : '')));
    platz.appendChild(lobbyElement('small', '',
      (s.id === r.gastgeber ? '👑 ' : '') + (!s.da ? '💤 weg' : s.bereit ? '✅ bereit' : '⏳ noch nicht bereit')));
    if (o.zeigePlatz) o.zeigePlatz(platz, s);
    plaetze.appendChild(platz);
  }
  kasten.appendChild(plaetze);

  if (o.zeigeOptionen) {
    const optionen = lobbyElement('div', 'lobbyoptionen');
    o.zeigeOptionen(optionen, r.optionen, binGastgeber && r.status === 'warten', function (neu) { raum.setzeOptionen(neu); });
    kasten.appendChild(optionen);
  }

  const knoepfe = lobbyElement('div', 'knopfreihe');
  if (r.status === 'warten') {
    const bereit = lobbyElement('button', 'gross' + (meiner && meiner.bereit ? ' blau' : ''),
                                meiner && meiner.bereit ? '✅ Bereit! (nochmal tippen = doch nicht)' : '✋ Ich bin bereit');
    bereit.onclick = function () { raum.bereit(); };
    knoepfe.appendChild(bereit);
    if (binGastgeber) {
      const alleBereit = r.sitze.every(function (s) { return s.bereit || s.id === raum.ich; });
      const start = lobbyElement('button', 'gross', alleBereit ? '▶ Los geht’s!' : '▶ Trotzdem starten');
      start.onclick = function () { raum.starte(); };
      knoepfe.appendChild(start);
    }
  } else if (r.status === 'ende') {
    const nochmal = lobbyElement('button', 'gross', '🔁 Alle zurück in den Raum');
    nochmal.onclick = function () { raum.nochmal(); };
    knoepfe.appendChild(nochmal);
  }
  kasten.appendChild(knoepfe);

  if (!binGastgeber && gastgeber && r.status === 'warten') {
    kasten.appendChild(lobbyElement('p', 'hinweistext', 'Warte, bis ' + gastgeber.avatar + ' ' + gastgeber.name + ' startet.'));
  } else if (r.status === 'laeuft') {
    kasten.appendChild(lobbyElement('p', 'hinweistext', '🎮 In diesem Raum wird gerade gespielt.'));
  }

  const gehen = lobbyElement('button', 'klein', '🚪 Raum verlassen');
  gehen.onclick = function () { raum.verlasse(); };
  kasten.appendChild(gehen);
}
