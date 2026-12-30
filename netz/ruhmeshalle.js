/* ============================================================
   RUHMESHALLE — die besten Teams im Heimnetz.

   Das Einzige, was der Heimserver auf Dauer aufhebt: pro Spiel und
   Karte die 10 besten Runden, mit Vornamen und Tierbildern des Teams.
   Eine kleine JSON-Datei im Datenordner (NETZ_DATEN).

   Eingetragen wird NUR vom Server selbst, wenn eine Runde endet —
   ein Browser kann keine Punkte hineinschummeln.

   Geschrieben wird erst in eine neue Datei im selben Ordner, die dann
   die alte ersetzt. So ist die Datei nie halb geschrieben, auch wenn
   mitten drin der Strom ausgeht.
   ============================================================ */

'use strict';

const fs = require('fs');
const path = require('path');
const { sauber } = require('./raeume');

const PRO_KARTE = 10;
const ID_MUSTER = /^[a-z0-9-]{1,30}$/;

function oeffne(ordner) {
  const datei = path.join(ordner, 'ruhmeshalle.json');
  let daten = {};
  try {
    fs.mkdirSync(ordner, { recursive: true });
  } catch (e) { /* gibt es schon, oder wir dürfen nicht — dann merken wir es beim Schreiben */ }
  try {
    const gelesen = JSON.parse(fs.readFileSync(datei, 'utf8'));
    if (gelesen && typeof gelesen === 'object' && !Array.isArray(gelesen)) daten = gelesen;
  } catch (e) {
    if (e.code !== 'ENOENT') {
      // Kaputt? Einmal zur Seite legen, damit nichts verloren geht, und neu anfangen.
      try { fs.copyFileSync(datei, path.join(ordner, 'ruhmeshalle.kaputt.json')); } catch (x) { /* egal */ }
      console.error('Ruhmeshalle war nicht lesbar und beginnt neu:', e.message);
    }
  }

  function schreibe() {
    const neu = datei + '.neu';
    try {
      fs.writeFileSync(neu, JSON.stringify(daten, null, 1));
      fs.renameSync(neu, datei);
    } catch (e) {
      console.error('Ruhmeshalle konnte nicht gespeichert werden:', e.message);
    }
  }

  function liste(spielId, karte) {
    const spiel = Object.prototype.hasOwnProperty.call(daten, spielId) ? daten[spielId] : null;
    if (!spiel || !Object.prototype.hasOwnProperty.call(spiel, karte)) return [];
    return spiel[karte].slice();
  }

  /* Eine Runde eintragen. Gibt den Platz zurück (1 = beste) oder null. */
  function trageEin(spielId, ergebnis, jetzt) {
    if (!ID_MUSTER.test(String(spielId)) || !ergebnis || !ID_MUSTER.test(String(ergebnis.karte))) return null;
    const eintrag = {
      punkte: Math.max(0, Math.round(Number(ergebnis.punkte) || 0)),
      sterne: Math.max(0, Math.min(3, Math.round(Number(ergebnis.sterne) || 0))),
      welle: Math.max(0, Math.round(Number(ergebnis.welle) || 0)),
      gewonnen: !!ergebnis.gewonnen,
      // Neon-Wächter: der höchste 🔥 Glitch-Pegel der Runde (andere Spiele: 0)
      pegel: Math.max(0, Math.min(10, Math.round(Number(ergebnis.pegelMax) || 0))),
      team: (Array.isArray(ergebnis.team) ? ergebnis.team : []).slice(0, 4).map(function (k) {
        return { name: sauber(k && k.name, 12, 'Gast'), avatar: sauber(k && k.avatar, 4, '👤') };
      }),
      datum: new Date(jetzt || Date.now()).toISOString().slice(0, 10)
    };
    if (!Object.prototype.hasOwnProperty.call(daten, spielId)) daten[spielId] = {};
    const spiel = daten[spielId];
    const bisher = Object.prototype.hasOwnProperty.call(spiel, ergebnis.karte) ? spiel[ergebnis.karte] : [];
    bisher.push(eintrag);
    // Bei gleichen Punkten bleibt, wer zuerst da war, vorne
    bisher.sort(function (a, b) { return b.punkte - a.punkte; });
    spiel[ergebnis.karte] = bisher.slice(0, PRO_KARTE);
    const platz = spiel[ergebnis.karte].indexOf(eintrag);
    schreibe();
    return platz === -1 ? null : platz + 1;
  }

  /* GET /netz/ruhmeshalle?spiel=neon-waechter&karte=platine */
  function antworte(anfrage, antwort) {
    const url = new URL(anfrage.url, 'http://heim');
    const spielId = url.searchParams.get('spiel') || '';
    const karte = url.searchParams.get('karte') || '';
    antwort.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    antwort.end(JSON.stringify({ an: true, spiel: spielId, karte: karte, eintraege: liste(spielId, karte) }));
  }

  return { trageEin: trageEin, liste: liste, antworte: antworte, datei: datei };
}

module.exports = { oeffne, PRO_KARTE };
