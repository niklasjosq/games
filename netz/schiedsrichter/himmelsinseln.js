/* ============================================================
   SCHIEDSRICHTER FÜR HIMMELSINSELN

   Rechnet mit GENAU DENSELBEN Dateien wie der Browser beim
   Alleinspielen: alles aus web/spiele/himmelsinseln/regeln/. Neue
   Level in regeln/level/ findet er von selbst.

   Jedes Kind bringt seinen Helden als Gepäck mit (pruefeGepaeck). Im
   Abenteuer ändert nur der Server etwas daran; die Geräte bekommen den
   Helden regelmäßig zurück und speichern ihn.
   ============================================================ */

'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');

const ORDNER = path.join(__dirname, '..', '..', 'web', 'spiele', 'himmelsinseln', 'regeln');
const DATEIEN = ['daten.js', 'held.js', 'welt.js', 'kampf.js', 'raetsel.js', 'regeln.js'];
const HELDEN_ALLE = 20;              // einmal pro Sekunde reisen die Helden mit (für den Speicher)

const umgebung = vm.createContext({});
const level = fs.readdirSync(path.join(ORDNER, 'level')).filter(function (n) { return n.endsWith('.js'); }).sort();
for (const datei of DATEIEN.concat(level.map(function (n) { return 'level/' + n; }))) {
  vm.runInContext(fs.readFileSync(path.join(ORDNER, datei), 'utf8'), umgebung, { filename: datei });
}
const H = umgebung.HIMMEL;

function pruefeOptionen(optionen) {
  if (!optionen || typeof optionen !== 'object') return { ok: false, fehler: 'Wählt ein Level.' };
  const l = typeof optionen.karte === 'string' ? H.levelNachId(optionen.karte) : null;
  if (!l) return { ok: false, fehler: 'Dieses Level gibt es nicht.' };
  const schwer = optionen.schwierigkeit === undefined ? 'normal' : optionen.schwierigkeit;
  if (!H.hat(H.SCHWIERIGKEITEN, schwer)) return { ok: false, fehler: 'Diese Schwierigkeit gibt es nicht.' };
  return { ok: true, optionen: { karte: l.id, schwierigkeit: schwer } };
}

/* Das Gepäck ist der Held. Was davon alle in der Lobby sehen, steht auf dem Schild. */
function pruefeGepaeck(roh) {
  const held = H.sauberHeld(roh);
  return { gepaeck: held, schild: { klasse: held.klasse, stufe: H.stufeVon(held.ep) } };
}

function starte(raum) {
  const spieler = raum.sitze.map(function (s) { return { id: s.id, name: s.name, avatar: s.avatar, held: s.gepaeck }; });
  return {
    z: H.neuesSpiel(H.levelNachId(raum.optionen.karte), spieler, crypto.randomInt(1, 2 ** 31), { schwierigkeit: raum.optionen.schwierigkeit }),
    schritte: 0
  };
}

function befehl(spiel, sitzId, b) { return H.befehl(spiel.z, sitzId, b); }
function setzeDa(spiel, sitzId, da) { H.setzeDa(spiel.z, sitzId, da); }

/* Ein Zwanzigstel Sekunde weiter — und jedes Mal ein neues Bild für alle.
   Beim Tippen-und-Laufen merkt man jede Verzögerung, deshalb 20 statt 10. */
function schritt(spiel) {
  H.rechne(spiel.z);
  spiel.schritte++;
  const ereignisse = H.nimmEreignisse(spiel.z);
  const wichtig = spiel.schritte % HELDEN_ALLE === 0 || !!spiel.z.ergebnis ||
                  ereignisse.some(function (e) { return e.art === 'fundstueck' || e.art === 'geschafft'; });
  return { t: 'stand', ansicht: H.ansicht(spiel.z, wichtig), ereignisse: ereignisse };
}

function stand(spiel) { return { t: 'stand', ansicht: H.ansicht(spiel.z, true), ereignisse: [] }; }
function ergebnis(spiel) { return spiel.z.ergebnis; }
function zaehltFuerRuhmeshalle(e) { return !!e && typeof e.karte === 'string' && H.levelNachId(e.karte) !== null; }

module.exports = {
  id: 'himmelsinseln',
  version: H.VERSION,
  maxSpieler: H.MAX_SPIELER,
  standardOptionen: { karte: H.LEVEL[0].id, schwierigkeit: 'normal' },
  pruefeOptionen: pruefeOptionen,
  pruefeGepaeck: pruefeGepaeck,
  starte: starte,
  befehl: befehl,
  setzeDa: setzeDa,
  schritt: schritt,
  stand: stand,
  ergebnis: ergebnis,
  zaehltFuerRuhmeshalle: zaehltFuerRuhmeshalle,
  // Für die Tests
  regeln: H
};
