/* ============================================================
   HIMMELSINSELN IM HEIMNETZ

   Bis zu vier Kinder an verschiedenen Geräten. Gerechnet wird auf dem
   Heimserver — mit denselben Dateien aus regeln/ wie beim Alleinspielen.

   Jedes Kind bringt seinen Helden als »Gepäck« mit in den Raum. Im
   Abenteuer ist der Server der Schiedsrichter: er schickt den Helden
   immer wieder mit, und dieses Gerät speichert ihn. So ist auch nach
   einem eingeschlafenen Tablet höchstens ein Augenblick verloren.
   ============================================================ */

const NETZ_VERZOEGERUNG = 0.11;      // so weit hinterher wird gemalt, damit ein wackeliges WLAN nicht ruckelt
let RAUMVERBINDUNG = null;
let RUHM_KARTE = null;
let RUHM_PLATZ = null;

/* ============================================================
   QUELLE NETZ — 20 Spielstände pro Sekunde vom Server
   ============================================================ */
function QuelleNetz(verbindung, uhr) {
  this.verbindung = verbindung;
  this.ich = verbindung.ich;
  this.allein = false;
  this.puffer = neuerPuffer();
  this.versatz = null;               // wie weit liegt die Server-Zeit hinter unserer Uhr?
  this.held = null;
  this.uhr = uhr || function () { return performance.now() / 1000; };
  const selbst = this;
  this.abmelden = [
    verbindung.on('stand', function (n) { selbst.neuerStand(n); }),
    verbindung.on('willkommen', function (n) { selbst.ich = n.du; })
  ];
}
QuelleNetz.prototype.neuerStand = function (n) {
  const zeit = n.ansicht.zeit, ich = this.ich;
  pufferRein(this.puffer, zeit, n.ansicht, n.ereignisse);
  const h = n.ansicht.helden.find(function (k) { return k.id === ich; });
  if (h && h.held) this.held = h.held;
  // Der kleinste Abstand ist der ehrlichste (das schnellste Paket). Langsam
  // nachgeben, falls die Uhren driften; nach einer großen Lücke neu anfangen.
  const abstand = this.uhr() - zeit;
  if (this.versatz === null || abstand < this.versatz || abstand - this.versatz > 1) this.versatz = abstand;
  else this.versatz += (abstand - this.versatz) * 0.01;
};
QuelleNetz.prototype.malZeit = function () { return this.versatz === null ? 0 : this.uhr() - this.versatz - NETZ_VERZOEGERUNG; };
QuelleNetz.prototype.weiter = function () {};
QuelleNetz.prototype.bild = function () { return ansichtBei(this.puffer, this.malZeit()); };
QuelleNetz.prototype.neueste = function () { return neuesteAnsicht(this.puffer); };
QuelleNetz.prototype.ereignisse = function () { return faelligeEreignisse(this.puffer, this.malZeit(), this.ich); };
/* Befehle gehen an den Server; Fehler kommen später als »fehler« zurück */
QuelleNetz.prototype.befehl = function (b) {
  return this.verbindung.befehl(b) ? undefined : { ok: false, fehler: 'Keine Verbindung — einen Moment …' };
};
QuelleNetz.prototype.meinHeld = function () { return this.held; };
QuelleNetz.prototype.setzePause = function () {};
QuelleNetz.prototype.verbunden = function () { return this.verbindung.zustand === 'offen'; };
QuelleNetz.prototype.beende = function () { for (const ab of this.abmelden) ab(); this.abmelden = []; };

/* ============================================================
   DIE VERBINDUNG
   ============================================================ */
function holeRaumverbindung() {
  if (RAUMVERBINDUNG) return RAUMVERBINDUNG;
  const wir = wirSelbst();
  const v = new Spielraum({ spiel: SPIEL_ID, version: HIMMEL.VERSION, name: wir.name, avatar: wir.avatar, gepaeck: ladeHeld() });
  v.on('raum', function (n) { aufRaum(n.raum); zeigeRuhmeshalle(n.raum.optionen.karte, n.raum.status === 'ende'); });
  v.on('ende', function (n) { RUHM_PLATZ = n.ruhmeshalle || null; });
  v.on('gestartet', function () { RUHM_PLATZ = null; });
  v.on('verlassen', function (n) {
    if (SEITE.quelle && !SEITE.quelle.allein) { verlasseAbenteuer(); zeigeHeimnetzLobby(); }
    if (n.grund) zeigeLobbyHinweis(n.grund);
  });
  v.on('fehler', function (n) { if ($('spiel').classList.contains('aktiv')) zeigeHinweis(n.text); else zeigeLobbyHinweis(n.text); });
  v.on('version', function () { zeigeLobbyHinweis('Es gibt eine neue Version vom Spiel — bitte die Seite neu laden.', true); });
  RAUMVERBINDUNG = v;
  return v;
}

/* Der Held hat sich geändert (Klasse gewechselt, etwas gekauft …) */
function gepaeckGeaendert(held) { if (RAUMVERBINDUNG) RAUMVERBINDUNG.setzeGepaeck(held); }

function binImRaum(r) { return !!RAUMVERBINDUNG && r.sitze.some(function (s) { return s.id === RAUMVERBINDUNG.ich; }); }

/* Der Raum hat sich geändert — müssen wir den Bildschirm wechseln? */
function aufRaum(r) {
  const imAbenteuer = SEITE.quelle && !SEITE.quelle.allein;
  if (r.status === 'laeuft' && !imAbenteuer && binImRaum(r)) {
    starteAbenteuer(HIMMEL.levelNachId(r.optionen.karte) ? r.optionen.karte : HIMMEL.LEVEL[0].id, new QuelleNetz(RAUMVERBINDUNG));
  } else if (r.status === 'warten' && imAbenteuer) {
    // Jemand hat alle zurückgeholt. Wer noch seine Sterne ansieht, kommt per Knopf nach.
    const aufEnde = $('ende').classList.contains('aktiv');
    verlasseAbenteuer();
    if (!aufEnde) zeigeHeimnetzLobby();
  }
}

/* ============================================================
   DIE LOBBY
   ============================================================ */
function zeigeHeimnetzLobby() {
  const held = ladeHeld() || HIMMEL.neuerHeld();
  if (!HIMMEL.istOffen(held, SEITE.levelId)) SEITE.levelId = naechstesLevel(held);
  zeigeLobbyHinweis('');
  const v = holeRaumverbindung();
  v.setzeGepaeck(held);
  maleLobbyHeld();
  zeigeRuhmeshalle(v.raum ? v.raum.optionen.karte : SEITE.levelId, true);
  zeigeLobby($('lobbyKasten'), v, {
    maxSpieler: HIMMEL.MAX_SPIELER,
    standardOptionen: { karte: SEITE.levelId, schwierigkeit: SEITE.schwierigkeit },
    zeigeOptionen: zeigeLevelOptionen,
    zeigePlatz: function (platz, sitz) {
      const s = sitz.schild;
      if (!s || !HIMMEL.hat(HIMMEL.KLASSEN, s.klasse)) return;
      platz.insertBefore(bildLeinwand(heldBild(s.klasse, HIMMEL.SPIELER_FARBEN[0], 'vorn', 0), 2), platz.children[1] || null);
      platz.appendChild(lobbyElement('small', '', HIMMEL.KLASSEN[s.klasse].symbol + ' ' + HIMMEL.KLASSEN[s.klasse].name + ' · Stufe ' + s.stufe));
    }
  });
  zeigeBildschirm('lobby');
}

function maleLobbyHeld() {
  const held = ladeHeld() || HIMMEL.neuerHeld();
  maleKlassenwahl($('lobbyKlassen'), held.klasse, function (id) {
    const h = ladeHeld() || HIMMEL.neuerHeld();
    HIMMEL.wechsleKlasse(h, id);
    speichereHeld(h);
    gepaeckGeaendert(h);
    maleLobbyHeld();
  });
}

/* Level und Schwierigkeit: wer den Raum aufgemacht hat, wählt aus */
function zeigeLevelOptionen(kasten, optionen, darfAendern, aendere) {
  const held = ladeHeld() || HIMMEL.neuerHeld();
  const neu = function (was) { aendere(Object.assign({ karte: optionen.karte, schwierigkeit: optionen.schwierigkeit }, was)); };
  kasten.appendChild(lobbyElement('h2', '', darfAendern ? 'Wohin geht die Reise?' : 'Die Reise geht nach'));
  const wahl = lobbyElement('div', 'levelwahl');
  for (const l of HIMMEL.LEVEL) {
    if (!darfAendern && l.id !== optionen.karte) continue;
    wahl.appendChild(levelKnopf(l, held, l.id === optionen.karte, function (id) { SEITE.levelId = id; neu({ karte: id }); }, darfAendern));
  }
  kasten.appendChild(wahl);
  const schwer = lobbyElement('div', 'knopfreihe schwer');
  maleSchwierigkeiten(schwer, optionen.schwierigkeit, function (id) { setzeSchwierigkeit(id); neu({ schwierigkeit: id }); }, darfAendern);
  kasten.appendChild(schwer);
}

function zeigeLobbyHinweis(text, neuLaden) {
  const h = $('lobbyHinweis');
  h.textContent = text;
  if (!neuLaden) return;
  const k = lobbyElement('button', 'klein', '🔄 Neu laden');
  k.onclick = function () { location.reload(); };
  h.appendChild(document.createTextNode(' '));
  h.appendChild(k);
}

function nochmalImHeimnetz() {
  const v = holeRaumverbindung();
  if (v.raum && v.raum.status === 'ende') v.nochmal();
  zeigeHeimnetzLobby();
}
function verlasseHeimnetz() {
  const v = holeRaumverbindung();
  verlasseAbenteuer();
  if (v.raum) v.verlasse();
  zeigeHeimnetzLobby();
}

/* ============================================================
   RUHMESHALLE — die besten Teams auf dem Heimserver
   ============================================================ */
function zeigeRuhmeshalle(levelId, neuLaden) {
  if (!neuLaden && levelId === RUHM_KARTE) return;
  RUHM_KARTE = levelId;
  const l = HIMMEL.levelNachId(levelId);
  $('ruhmTitel').textContent = '🏆 Ruhmeshalle' + (l ? ' — ' + l.symbol + ' ' + l.name : '');
  if (typeof fetch !== 'function') return;
  fetch('/netz/ruhmeshalle?spiel=' + SPIEL_ID + '&karte=' + encodeURIComponent(levelId), { cache: 'no-store' })
    .then(function (a) { return a.json(); })
    .then(function (d) { if (RUHM_KARTE === levelId) maleRuhmeshalle(d.an === false ? null : d.eintraege || []); })
    .catch(function () { maleRuhmeshalle(null); });
}
function maleRuhmeshalle(eintraege) {
  const ol = $('ruhmListe');
  ol.innerHTML = '';
  if (!eintraege || eintraege.length === 0) {
    ol.appendChild(lobbyElement('li', 'leer', eintraege ? 'Hier war noch kein Team — werdet die Ersten!' : 'Gerade nicht erreichbar.'));
    return;
  }
  eintraege.forEach(function (e, i) {
    const li = document.createElement('li');
    li.appendChild(lobbyElement('span', '', (['🥇', '🥈', '🥉'][i] || (i + 1) + '.') + ' ' + e.team.map(function (k) { return k.avatar + ' ' + k.name; }).join(', ')));
    li.appendChild(lobbyElement('b', '', '⭐'.repeat(e.sterne) + ' ' + e.punkte));
    ol.appendChild(li);
  });
}
function ruhmZusatz() { return RUHM_PLATZ ? '🏆 Platz ' + RUHM_PLATZ + ' in der Ruhmeshalle!' : ''; }

document.addEventListener('DOMContentLoaded', function () {
  $('lobbyZurueck').onclick = function (e) {
    e.preventDefault();
    if (RAUMVERBINDUNG) {
      if (RAUMVERBINDUNG.raum) RAUMVERBINDUNG.verlasse();
      // Kurz warten, damit »verlasse« noch rausgeht, dann auflegen
      const v = RAUMVERBINDUNG;
      setTimeout(function () { if (!$('lobby').classList.contains('aktiv')) v.schliesse(); }, 300);
    }
    oeffneLager();
  };
  // Seite neu geladen, während dieser Tab in einem Raum saß? Gleich zurück hinein.
  if (warImSpielraum(SPIEL_ID)) zeigeHeimnetzLobby();
});
