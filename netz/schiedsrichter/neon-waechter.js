/* ============================================================
   SCHIEDSRICHTER FÜR TOWER DEFENCE (Neon- und Burg-Wächter)
   Das Spiel heißt intern weiter »neon-waechter« — so bleiben
   Ruhmeshalle, Bestwerte und gemerkte Pegel aus der Zeit, als es
   nur Neon gab, erhalten.

   Im Heimnetz rechnet der Server das Spiel — mit GENAU DENSELBEN
   Dateien wie der Browser beim Allein-Spielen (karten.js und
   regeln.js). Wir laden sie einmal in eine eigene kleine Umgebung,
   so wie es auch die Tests tun. Alle Räume teilen sie sich; das
   geht, weil die Regeln nichts Gemeinsames verändern (der Test
   test-regeln.js passt darauf auf).
   ============================================================ */

'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');

const ORDNER = path.join(__dirname, '..', '..', 'web', 'spiele', 'neon-waechter');

const umgebung = vm.createContext({
  Math: Math, Object: Object, Array: Array, Number: Number, Error: Error,
  Infinity: Infinity, JSON: JSON
});
for (const datei of ['karten.js', 'regeln.js']) {
  vm.runInContext(fs.readFileSync(path.join(ORDNER, datei), 'utf8'), umgebung, { filename: datei });
}
const K = umgebung.NEON_KARTEN;
const R = umgebung.NEON_REGELN;

/* Welche Karte? Eine eingebaute — oder eine selbst gemalte aus der
   Werkstatt; die prüft der Server mit derselben Funktion wie der Editor.
   Eine eigene Karte sagt, in welcher Welt sie liegt (ohne Angabe: Neon,
   so wie alte Karten aus der Zeit vor der Burg). */
function pruefeOptionen(optionen) {
  if (!optionen || typeof optionen !== 'object') return { ok: false, fehler: 'Wähle eine Karte.' };
  if (optionen.karte === 'eigene') {
    const welt = optionen.welt === undefined ? 'neon' : optionen.welt;
    if (!K.istWelt(welt)) return { ok: false, fehler: 'Diese Welt gibt es nicht.' };
    const pruefung = K.pruefeKarte(optionen.raster, welt);
    if (!pruefung.ok) return { ok: false, fehler: 'Diese Karte ist so nicht spielbar: ' + pruefung.fehler[0] };
    return { ok: true, optionen: { karte: 'eigene', raster: optionen.raster.slice(), welt: welt } };
  }
  const karte = typeof optionen.karte === 'string' ? K.karteNachId(optionen.karte) : null;
  if (!karte) return { ok: false, fehler: 'Diese Karte gibt es nicht.' };
  return { ok: true, optionen: { karte: karte.id } };
}

function starte(raum) {
  const o = raum.optionen;
  const karte = o.karte === 'eigene'
    ? { id: 'eigene', raster: o.raster, welt: K.weltVon(o), wellen: K.WELTEN[K.weltVon(o)].wellen }
    : K.karteNachId(o.karte);
  const spieler = raum.sitze.map(function (s) { return { id: s.id, name: s.name, avatar: s.avatar }; });
  return {
    // Das Team fängt bei 🔥 0 an — der Pegel steigt dann in der Runde
    // (Profile mit gemerktem Pegel gibt es nur auf den Geräten, nicht hier)
    z: R.neueRunde(karte, spieler, crypto.randomInt(1, 2 ** 31), 0),
    schritte: 0,
    ereignisse: [],
    tempo: 1,      // 1× bis 4× — gilt nur, während eine Welle läuft
    echt: 0        // echte Sekunden seit dem Start (danach malen die Geräte weich)
  };
}

const TEMPI = [1, 2, 3, 4];

/* Das Tempo ist kein Befehl der Regeln, sondern des Schiedsrichters:
   schneller machen darf nur, wer den Raum aufgemacht hat (wie bei der
   Karte) — langsamer auf 1× darf jedes Kind, wenn es ihm zu schnell wird. */
function befehl(spiel, sitzId, b, info) {
  if (b && typeof b === 'object' && b.art === 'tempo') {
    if (TEMPI.indexOf(b.tempo) === -1) return { ok: false, fehler: 'Dieses Tempo gibt es nicht.' };
    const gastgeber = !!(info && info.gastgeber);
    if (!gastgeber && b.tempo !== 1) return { ok: false, fehler: 'Schneller machen darf, wer den Raum aufgemacht hat.' };
    if (b.tempo !== spiel.tempo) {
      spiel.tempo = b.tempo;
      spiel.ereignisse.push({ art: 'tempo', tempo: b.tempo, spieler: sitzId });
    }
    return { ok: true };
  }
  return R.befehl(spiel.z, sitzId, b);
}

function setzeDa(spiel, sitzId, da) {
  R.setzeDa(spiel.z, sitzId, da);
}

/* Ein Zwanzigstel Sekunde weiter. Jeden zweiten Schritt (also 10-mal
   pro Sekunde) geht der Stand an alle — mit allem, was seitdem
   passiert ist. */
function schritt(spiel) {
  // Mit ⏩ rechnen wir während einer Welle mehrere Schritte auf einmal.
  // Die Bauzeit läuft immer normal schnell — da müssen sich alle absprechen.
  const mal = spiel.z.status === 'welle' ? spiel.tempo : 1;
  for (let i = 0; i < mal && !spiel.z.ergebnis; i++) {
    R.rechne(spiel.z, R.SCHRITT);
    for (const e of R.nimmEreignisse(spiel.z)) spiel.ereignisse.push(e);
  }
  spiel.schritte++;
  spiel.echt = Math.round((spiel.echt + R.SCHRITT) * 1000) / 1000;
  if (spiel.schritte % 2 !== 0 && !spiel.z.ergebnis) return null;
  const nachricht = standNachricht(spiel, spiel.ereignisse);
  spiel.ereignisse = [];
  return nachricht;
}

/* Der Stand für alle: die Ansicht mit dem Tempo, dazu die echte Zeit.
   Nach der echten Zeit malen die Geräte weich — die Spielzeit läuft
   bei 4× ja viermal so schnell. */
function standNachricht(spiel, ereignisse) {
  const ansicht = R.ansicht(spiel.z);
  ansicht.tempo = spiel.tempo;
  return { t: 'stand', ansicht: ansicht, ereignisse: ereignisse, echt: spiel.echt };
}

function stand(spiel) {
  return standNachricht(spiel, []);
}

function ergebnis(spiel) {
  return spiel.z.ergebnis;
}

/* In die Ruhmeshalle kommen nur Runden auf eingebauten Karten —
   bei selbst gemalten Karten wäre ein Vergleich nicht fair. */
function zaehltFuerRuhmeshalle(e) {
  return !!e && typeof e.karte === 'string' && K.karteNachId(e.karte) !== null;
}

module.exports = {
  id: 'neon-waechter',
  version: R.VERSION,
  maxSpieler: R.MAX_SPIELER,
  standardOptionen: { karte: 'platine' },
  pruefeOptionen: pruefeOptionen,
  starte: starte,
  befehl: befehl,
  setzeDa: setzeDa,
  schritt: schritt,
  stand: stand,
  ergebnis: ergebnis,
  zaehltFuerRuhmeshalle: zaehltFuerRuhmeshalle,
  // Für die Tests
  karten: K,
  regeln: R
};
