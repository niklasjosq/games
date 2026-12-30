/* ============================================================
   TOWER DEFENCE IM HEIMNETZ

   Bis zu vier Kinder an verschiedenen Geräten verteidigen zusammen
   einen Beat-Kern (oder den Kronschatz). Wer den Raum aufmacht,
   wählt Welt und Karte; alle anderen Geräte folgen der Welt der Karte. Gerechnet wird auf dem Heimserver — mit denselben
   Regeln wie beim Allein-Spielen. Diese Datei bringt:

     QuelleNetz   — die Quelle für die Seite: bekommt 10 Spielstände
                    pro Sekunde und malt sie weich (200 ms hinterher,
                    damit ein wackeliges WLAN nicht ruckelt)
     die Lobby    — Räume, Plätze, Kartenwahl (aus shared/spielraum.js)
   ============================================================ */

const NETZ_VERZOEGERUNG = 0.2;
let RAUMVERBINDUNG = null;
let RUHM_KARTE = null;        // welche Karte zeigt die Ruhmeshalle gerade?
let RUHM_PLATZ = null;        // welchen Platz hat unser Team zuletzt geschafft?

/* ============================================================
   QUELLE NETZ
   ============================================================ */

function QuelleNetz(verbindung, uhr) {
  this.verbindung = verbindung;
  this.ich = verbindung.ich;
  this.allein = false;
  this.puffer = neuerPuffer();
  this.versatz = null;       // wie weit liegt die Server-Zeit hinter unserer Uhr?
  this.uhr = uhr || function () { return performance.now() / 1000; };
  const selbst = this;
  this.abmelden = [
    verbindung.on('stand', function (n) { selbst.neuerStand(n); }),
    verbindung.on('willkommen', function (n) { selbst.ich = n.du; })
  ];
}

QuelleNetz.prototype.neuerStand = function (n) {
  // Weich gemalt wird nach der ECHTEN Zeit des Servers: mit ⏩ läuft die
  // Spielzeit 2- bis 4-mal so schnell, die echte Zeit aber nicht.
  // (Ein alter Server schickt keine echte Zeit — dann wie früher die Spielzeit.)
  const zeit = typeof n.echt === 'number' ? n.echt : n.ansicht.zeit;
  pufferRein(this.puffer, Object.assign({}, n.ansicht, { zeit: zeit }), n.ereignisse);
  // Der kleinste Abstand ist der ehrlichste (das Paket, das am
  // schnellsten durchkam). Langsam nachgeben, falls die Uhren driften;
  // nach einer großen Lücke (Server hat pausiert) ganz neu anfangen.
  const abstand = this.uhr() - zeit;
  if (this.versatz === null || abstand < this.versatz || abstand - this.versatz > 1) this.versatz = abstand;
  else this.versatz += (abstand - this.versatz) * 0.01;
};

QuelleNetz.prototype.malZeit = function () {
  if (this.versatz === null) return 0;
  return this.uhr() - this.versatz - NETZ_VERZOEGERUNG;
};

QuelleNetz.prototype.weiter = function () {};

QuelleNetz.prototype.bild = function () {
  const zeit = this.malZeit();
  return { ansicht: neuesteAnsicht(this.puffer), glitchies: glitchiesBei(this.puffer, zeit), zeit: zeit };
};

QuelleNetz.prototype.ereignisse = function () {
  return faelligeEreignisse(this.puffer, this.malZeit());
};

/* Befehle gehen an den Server; Fehler kommen später als »fehler« zurück */
QuelleNetz.prototype.befehl = function (b) {
  if (!this.verbindung.befehl(b)) return { ok: false, fehler: 'Keine Verbindung — einen Moment …' };
  return undefined;
};

QuelleNetz.prototype.verbunden = function () { return this.verbindung.zustand === 'offen'; };
QuelleNetz.prototype.setzePause = function () {};
QuelleNetz.prototype.setzeTempo = function () {};
QuelleNetz.prototype.beende = function () {
  for (const ab of this.abmelden) ab();
  this.abmelden = [];
};

/* ============================================================
   DIE VERBINDUNG UND WAS SIE AUSLÖST
   ============================================================ */

function holeRaumverbindung() {
  if (RAUMVERBINDUNG) return RAUMVERBINDUNG;
  const wir = wirSelbst();
  const v = new Spielraum({ spiel: 'neon-waechter', version: NEON_REGELN.VERSION, name: wir.name, avatar: wir.avatar });
  v.on('raum', function (n) {
    aufRaum(n.raum);
    zeigeRuhmeshalle(n.raum.optionen.karte, n.raum.status === 'ende');
  });
  v.on('ende', function (n) { RUHM_PLATZ = n.ruhmeshalle || null; });
  v.on('gestartet', function () { RUHM_PLATZ = null; });
  v.on('verlassen', function (n) {
    if (SEITE.quelle && !SEITE.quelle.allein) verlasseNetzRunde();
    if (n.grund) zeigeLobbyHinweis(n.grund);
  });
  v.on('fehler', function (n) {
    if ($('spiel').classList.contains('aktiv')) zeigeFehler(n.text);
    else zeigeLobbyHinweis(n.text);
  });
  v.on('version', function () {
    zeigeLobbyHinweis('Es gibt eine neue Version vom Spiel — bitte die Seite neu laden.', true);
  });
  RAUMVERBINDUNG = v;
  return v;
}

function binImRaum(r) {
  return !!RAUMVERBINDUNG && r.sitze.some(function (s) { return s.id === RAUMVERBINDUNG.ich; });
}

/* Der Raum hat sich geändert — müssen wir den Bildschirm wechseln? */
function aufRaum(r) {
  const netzRunde = SEITE.quelle && !SEITE.quelle.allein;
  // (Ist die Runde schon vorbei, wenn jemand wieder einsteigt, zeigt die
  // Lobby einfach »warte, bis alle zurückgeholt werden«.)
  if (r.status === 'laeuft' && !netzRunde && binImRaum(r)) {
    starteNetzRunde(r);            // gerade gestartet — oder wir kommen zurück
  } else if (r.status === 'warten' && netzRunde) {
    // Jemand hat »Zurück in den Raum« gedrückt. Wer noch seine Sterne
    // ansieht, darf das in Ruhe zu Ende tun und kommt per Knopf nach.
    const aufEnde = $('ende').classList.contains('aktiv');
    verlasseNetzRunde();
    if (!aufEnde) zeigeHeimnetzLobby();
  }
}

function starteNetzRunde(r) {
  const welt = weltDerOptionen(r.optionen);
  const karte = r.optionen.karte === 'eigene'
    ? { id: 'eigene', name: 'Eigene Karte', raster: r.optionen.raster, welt: welt, wellen: NEON_KARTEN.WELTEN[welt].wellen }
    : NEON_KARTEN.karteNachId(r.optionen.karte) || NEON_KARTEN.KARTEN[0];
  starteRunde(karte, new QuelleNetz(RAUMVERBINDUNG));
}

/* In welcher Welt liegt die Karte eines Raums? */
function weltDerOptionen(optionen) {
  if (!optionen) return 'neon';
  if (optionen.karte === 'eigene') return NEON_KARTEN.weltVon(optionen);
  const karte = NEON_KARTEN.karteNachId(optionen.karte);
  return karte ? karte.welt : 'neon';
}

/* Was schickt man dem Server für eine Karte aus der Kartenwahl? */
function optionenFuer(karteId) {
  if (karteId.indexOf('eigene:') === 0 && typeof eigeneKarte === 'function') {
    const eigene = eigeneKarte(karteId.slice(7));
    if (eigene) return { karte: 'eigene', raster: eigene.raster, welt: NEON_KARTEN.weltVon(eigene) };
  }
  return { karte: NEON_KARTEN.karteNachId(karteId) ? karteId : ersteKarte(SEITE.welt).id };
}

function verlasseNetzRunde() {
  if (SEITE.quelle) SEITE.quelle.beende();
  SEITE.quelle = null;
  stoppeBeat();
}

/* ============================================================
   DIE LOBBY
   ============================================================ */

function zeigeHeimnetzLobby() {
  zeigeLobbyHinweis('');
  setzeWeltAussehen(SEITE.welt);
  const v = holeRaumverbindung();
  zeigeRuhmeshalle(v.raum ? v.raum.optionen.karte : optionenFuer(SEITE.karteId).karte, true);
  zeigeLobby($('lobbyKasten'), holeRaumverbindung(), {
    maxSpieler: NEON_REGELN.MAX_SPIELER,
    standardOptionen: optionenFuer(SEITE.karteId),
    zeigeOptionen: zeigeKartenOptionen
  });
  zeigeBildschirm('lobby');
}

/* Die Kartenwahl im Raum: wer den Raum aufgemacht hat, darf Welt und
   Karte wählen — auch eine selbst gemalte Karte aus der eigenen Werkstatt.
   Alle Geräte sehen den Raum in den Farben der gewählten Welt. */
function zeigeKartenOptionen(kasten, optionen, darfAendern, aendere) {
  const welt = weltDerOptionen(optionen);
  SEITE.welt = welt;
  setzeWeltAussehen(welt);
  if (darfAendern) {
    kasten.appendChild(lobbyElement('h2', '', 'Wähle eine Welt'));
    const welten = lobbyElement('div', 'knopfreihe weltschalter');
    for (const w of NEON_KARTEN.WELT_REIHENFOLGE) {
      const W = NEON_KARTEN.WELTEN[w];
      const knopf = lobbyElement('button', 'klein' + (w === welt ? ' gewaehlt' : ''), W.symbol + ' ' + W.name);
      knopf.onclick = function () { if (w !== welt) aendere({ karte: SEITE.karteJeWelt[w] }); };
      welten.appendChild(knopf);
    }
    kasten.appendChild(welten);
  }
  kasten.appendChild(lobbyElement('h2', '', darfAendern ? 'Wähle eine Karte' : 'Gespielt wird auf'));
  const wahl = lobbyElement('div', 'kartenwahl');
  const gleicheEigene = function (raster) {
    return optionen.karte === 'eigene' && JSON.stringify(optionen.raster) === JSON.stringify(raster);
  };
  const karten = NEON_KARTEN.kartenDerWelt(welt).map(function (k) {
    return Object.assign(kartenEintrag(k), { gewaehlt: k.id === optionen.karte, neu: { karte: k.id } });
  });
  if (darfAendern && typeof eigeneKarten === 'function') {
    for (const k of eigeneKarten()) {
      if (NEON_KARTEN.weltVon(k) !== welt) continue;
      karten.push({ titel: '🖌️ ' + k.name, text: 'Selbst gemalt', raster: k.raster, welt: welt,
                    gewaehlt: gleicheEigene(k.raster), neu: { karte: 'eigene', raster: k.raster, welt: welt } });
    }
  }
  if (!darfAendern && optionen.karte === 'eigene') {
    karten.push({ titel: '🖌️ Eigene Karte', text: 'Selbst gemalt', raster: optionen.raster, welt: welt, gewaehlt: true });
  }
  let letzteStufe = null;
  for (const karte of karten) {
    if (!darfAendern && !karte.gewaehlt) continue;
    if (darfAendern) letzteStufe = stufenUeberschrift(wahl, karte, letzteStufe);
    const knopf = baueKartenKnopf(karte, karte.gewaehlt);
    knopf.disabled = !darfAendern;
    knopf.onclick = function () {
      if (karte.neu.karte !== 'eigene') SEITE.karteJeWelt[welt] = karte.neu.karte;
      aendere(karte.neu);
    };
    wahl.appendChild(knopf);
  }
  kasten.appendChild(wahl);
}

/* ============================================================
   RUHMESHALLE — die besten Teams auf dem Heimserver
   ============================================================ */

function zeigeRuhmeshalle(karteId, neuLaden) {
  if (!neuLaden && karteId === RUHM_KARTE) return;
  RUHM_KARTE = karteId;
  if (karteId === 'eigene') {
    $('ruhmTitel').textContent = '🏆 Ruhmeshalle';
    $('ruhmListe').innerHTML = '';
    $('ruhmListe').appendChild(lobbyElement('li', 'leer', 'Selbst gemalte Karten kommen nicht in die Ruhmeshalle — einfach Spaß haben!'));
    return;
  }
  const karte = NEON_KARTEN.karteNachId(karteId);
  $('ruhmTitel').textContent = '🏆 Ruhmeshalle' + (karte ? ' — ' + karte.symbol + ' ' + karte.name : '');
  if (typeof fetch !== 'function') return;
  fetch('/netz/ruhmeshalle?spiel=neon-waechter&karte=' + encodeURIComponent(karteId), { cache: 'no-store' })
    .then(function (a) { return a.json(); })
    .then(function (d) { if (RUHM_KARTE === karteId) maleRuhmeshalle(d.an === false ? null : d.eintraege || []); })
    .catch(function () { maleRuhmeshalle(null); });
}

function maleRuhmeshalle(eintraege) {
  const ol = $('ruhmListe');
  ol.innerHTML = '';
  if (!eintraege || eintraege.length === 0) {
    ol.appendChild(lobbyElement('li', 'leer', eintraege ? 'Noch keine Runde auf dieser Karte — werdet die Ersten!'
                                                       : 'Gerade nicht erreichbar.'));
    return;
  }
  const medaillen = ['🥇', '🥈', '🥉'];
  eintraege.forEach(function (e, i) {
    const li = document.createElement('li');
    const team = e.team.map(function (k) { return k.avatar + ' ' + k.name; }).join(', ');
    li.appendChild(lobbyElement('span', '', (medaillen[i] || (i + 1) + '.') + ' ' + team));
    li.appendChild(lobbyElement('b', '', '⭐'.repeat(e.sterne) + (e.pegel > 0 ? ' 🔥' + e.pegel : '') + ' ' + e.punkte));
    ol.appendChild(li);
  });
}

/* Für den Endbildschirm: hat es unser Team in die Ruhmeshalle geschafft? */
function ruhmZusatz() {
  return RUHM_PLATZ ? '🏆 Platz ' + RUHM_PLATZ + ' in der Ruhmeshalle!' : '';
}

function zeigeLobbyHinweis(text, neuLaden) {
  const hinweis = $('lobbyHinweis');
  hinweis.textContent = text;
  if (neuLaden) {
    const knopf = lobbyElement('button', 'klein', '🔄 Neu laden');
    knopf.onclick = function () { location.reload(); };
    hinweis.appendChild(document.createTextNode(' '));
    hinweis.appendChild(knopf);
  }
}

/* Nach dem Ende: zurück in den Raum — wer zuerst drückt, holt alle zurück */
function nochmalImHeimnetz() {
  const v = holeRaumverbindung();
  if (v.raum && v.raum.status === 'ende') v.nochmal();
  verlasseNetzRunde();
  zeigeHeimnetzLobby();
}

/* Darf dieses Gerät das Tempo hochdrehen? Nur wer den Raum aufgemacht hat
   (der Server prüft das noch einmal) */
function darfTempoBestimmen() {
  return !!RAUMVERBINDUNG && RAUMVERBINDUNG.binGastgeber();
}

function verlasseHeimnetz() {
  const v = holeRaumverbindung();
  if (v.raum) v.verlasse();
  verlasseNetzRunde();
  zeigeHeimnetzLobby();
}

/* Wackelt die Verbindung mitten im Spiel, sagen wir es auf der Leinwand */
function zeichneVerbindungsHinweis(st) {
  st.save();
  st.fillStyle = 'rgba(6, 10, 28, 0.7)';
  st.fillRect(0, 0, BREITE, HOEHE);
  st.fillStyle = '#ffffff';
  st.font = 'bold 34px system-ui, sans-serif';
  st.textAlign = 'center';
  st.textBaseline = 'middle';
  st.fillText('🔌 Verbindung weg — ich verbinde neu …', BREITE / 2, HOEHE / 2);
  st.restore();
}

document.addEventListener('DOMContentLoaded', function () {
  $('knopfHeimnetz').onclick = zeigeHeimnetzLobby;
  $('knopfVerlassen').onclick = verlasseHeimnetz;
  $('lobbyZurueck').onclick = function (e) {
    e.preventDefault();
    if (RAUMVERBINDUNG) {
      if (RAUMVERBINDUNG.raum) RAUMVERBINDUNG.verlasse();
      // Kurz warten, damit »verlasse« noch rausgeht, dann auflegen
      const v = RAUMVERBINDUNG;
      setTimeout(function () { if (!$('lobby').classList.contains('aktiv')) v.schliesse(); }, 300);
    }
    setzeWeltAussehen(SEITE.welt);
    zeichneLandingPage();
    zeigeBildschirm('start');
  };

  // Seite neu geladen, während dieser Tab in einem Raum saß? Gleich zurück hinein.
  if (warImSpielraum('neon-waechter')) zeigeHeimnetzLobby();
});
