#!/usr/bin/env node
/* ============================================================
   DER HEIMSERVER — für Spiele mit mehreren Kindern im Heimnetz.

   Im Dauerbetrieb braucht er selbst kein Netzwerk: Er lauscht nur an
   einer Datei (Unix-Socket), die er sich mit einem Webserver teilt:

     node netz/server.js                       → /run/netz/netz.sock
     NETZ_SOCKET=/tmp/x.sock node netz/server.js

   Zum Ausprobieren auf dem eigenen Rechner gibt es den Bastelmodus.
   Dann liefert er auch die Webseite aus, und andere Geräte im
   gleichen WLAN können mitspielen:

     node netz/server.js --web                 → http://<dieser-rechner>:8000
     node netz/server.js --web --port 9000

   Er braucht nur node — keine Pakete.
   ============================================================ */

'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const { nimmAn } = require('./websocket');
const { Raumverwaltung } = require('./raeume');
const SCHIEDSRICHTER = require('./schiedsrichter');

const PING_MS = 20000;            // so oft fragen wir: »Bist du noch da?«
const STILLE_MS = 45000;          // wer so lange nichts sagt, ist weg
const TAKT_MS = 25;

/* ---------- Was wurde beim Start gewünscht? ---------- */
function leseAufruf(argumente) {
  const a = { web: false, port: 8000, host: '0.0.0.0', socket: process.env.NETZ_SOCKET || '/run/netz/netz.sock' };
  for (let i = 0; i < argumente.length; i++) {
    if (argumente[i] === '--web') a.web = true;
    else if (argumente[i] === '--port') a.port = Number(argumente[++i]);
    else if (argumente[i] === '--host') a.host = argumente[++i];
    else if (argumente[i] === '--socket') a.socket = argumente[++i];
  }
  return a;
}

/* ---------- Dateien ausliefern (nur im Bastelmodus) ---------- */
const WEB = path.join(__dirname, '..', 'web');
const ARTEN = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8'
};

function liefereDatei(pfad, antwort) {
  let datei;
  try {
    datei = path.resolve(WEB, '.' + decodeURIComponent(pfad));
  } catch (e) {
    antwort.writeHead(400); antwort.end(); return;
  }
  // Nie aus dem web/-Ordner heraus (../../etc/passwd und Co.)
  if (datei !== WEB && !datei.startsWith(WEB + path.sep)) {
    antwort.writeHead(403); antwort.end(); return;
  }
  fs.stat(datei, function (fehler, info) {
    if (!fehler && info.isDirectory()) datei = path.join(datei, 'index.html');
    fs.readFile(datei, function (fehler2, inhalt) {
      if (fehler2) { antwort.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); antwort.end('Nicht gefunden'); return; }
      antwort.writeHead(200, {
        'Content-Type': ARTEN[path.extname(datei).toLowerCase()] || 'application/octet-stream',
        'Cache-Control': 'no-cache'
      });
      antwort.end(inhalt);
    });
  });
}

/* Ein Browser darf nur von der eigenen Seite aus verbinden */
function herkunftOk(anfrage) {
  const herkunft = anfrage.headers.origin;
  if (!herkunft) return true;          // kein Browser (z. B. die Tests)
  try {
    return new URL(herkunft).host === anfrage.headers.host;
  } catch (e) {
    return false;
  }
}

/* ============================================================
   DEN SERVER BAUEN — als Funktion, damit die Tests ihn starten können
   ============================================================ */
const MAX_KOERPER = 1024 * 1024;   // ein Abgleich darf höchstens 1 MB groß sein

function json(antwort, status, inhalt) {
  antwort.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  antwort.end(JSON.stringify(inhalt));
}

/* Der Heimspeicher: Profile, Punkte und Lernstand für alle Geräte.
   GET liefert den Stand, POST schickt Änderungen und bekommt den Stand.
   POST nur mit »application/json« — das kann eine fremde Webseite nicht
   ohne Rückfrage des Browsers schicken, und die beantworten wir nie. */
function speicherAnfrage(speicher, anfrage, antwort) {
  if (!herkunftOk(anfrage)) { json(antwort, 403, { an: true, fehler: 'Fremde Seite.' }); return; }
  const adresse = new URL(anfrage.url, 'http://heim');
  if (anfrage.method === 'GET') {
    const seit = Number(adresse.searchParams.get('seit'));
    json(antwort, 200, speicher.stand(Number.isInteger(seit) ? seit : 0, adresse.searchParams.get('kennung') || undefined));
    return;
  }
  if (anfrage.method !== 'POST') { json(antwort, 405, { an: true, fehler: 'Nur GET und POST.' }); return; }
  if (!/^application\/json\b/i.test(anfrage.headers['content-type'] || '')) {
    json(antwort, 415, { an: true, fehler: 'Bitte als JSON schicken.' });
    return;
  }
  const teile = [];
  let laenge = 0, zuGross = false;
  anfrage.on('data', function (stueck) {
    laenge += stueck.length;
    if (laenge > MAX_KOERPER) { zuGross = true; return; }
    teile.push(stueck);
  });
  anfrage.on('end', function () {
    if (zuGross) { json(antwort, 413, { an: true, fehler: 'Zu groß.' }); return; }
    let inhalt;
    try { inhalt = JSON.parse(Buffer.concat(teile).toString('utf8')); } catch (e) { inhalt = null; }
    const ergebnis = speicher.abgleich(inhalt);
    json(antwort, ergebnis.fehler ? 400 : 200, ergebnis.fehler ? { an: true, fehler: ergebnis.fehler } : ergebnis);
  });
  anfrage.on('error', function () { /* Verbindung weg — egal */ });
}

function baueServer(optionen) {
  optionen = optionen || {};
  const spiele = optionen.spiele || SCHIEDSRICHTER;
  const halle = optionen.ruhmeshalle || null;
  const speicher = optionen.heimspeicher || null;

  // Endet eine Runde, trägt der Server sie selbst in die Ruhmeshalle ein
  // (wenn das Spiel sagt, dass sie zählt — eigene Karten zählen nicht).
  function beiErgebnis(raum, ergebnis) {
    if (!halle) return null;
    const modul = spiele[raum.spielId];
    if (modul.zaehltFuerRuhmeshalle && !modul.zaehltFuerRuhmeshalle(ergebnis)) return null;
    return halle.trageEin(raum.spielId, ergebnis);
  }

  const verwaltung = new Raumverwaltung({
    spiele: spiele,
    jetzt: optionen.jetzt || Date.now,
    beiErgebnis: beiErgebnis
  });
  const leitungen = new Set();

  const server = http.createServer(function (anfrage, antwort) {
    const pfad = new URL(anfrage.url, 'http://heim').pathname;
    if (pfad === '/netz/status') {
      antwort.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      antwort.end(JSON.stringify(verwaltung.status()));
      return;
    }
    if (pfad === '/netz/speicher') {
      if (speicher) { speicherAnfrage(speicher, anfrage, antwort); return; }
      json(antwort, 200, { an: false });      // ohne Heimspeicher: die Geräte bleiben bei sich
      return;
    }
    if (pfad === '/netz/ruhmeshalle') {
      if (halle) { halle.antworte(anfrage, antwort); return; }
      antwort.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      antwort.end(JSON.stringify({ an: true, eintraege: [] }));
      return;
    }
    if (optionen.web && !pfad.startsWith('/netz/')) { liefereDatei(pfad, antwort); return; }
    antwort.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    antwort.end('Nicht gefunden');
  });

  server.on('upgrade', function (anfrage, socket, kopfRest) {
    const pfad = new URL(anfrage.url, 'http://heim').pathname;
    if (pfad !== '/netz/ws') { socket.destroy(); return; }
    const leitung = nimmAn(anfrage, socket, kopfRest, { herkunftOk: herkunftOk });
    if (!leitung) return;
    const gast = verwaltung.verbunden(leitung);
    if (!gast) return;
    leitungen.add(leitung);
    leitung.on('nachricht', function (text) {
      try {
        verwaltung.nachricht(gast, text);
      } catch (e) {
        console.error('Fehler bei einer Nachricht:', e && e.message);
      }
    });
    leitung.on('zu', function () {
      leitungen.delete(leitung);
      verwaltung.getrennt(gast);
    });
  });

  // Der Takt für alle Räume
  const taktUhr = setInterval(function () {
    try { verwaltung.takt(); } catch (e) { console.error('Fehler im Takt:', e && e.message); }
  }, TAKT_MS);

  // Eingeschlafene Geräte finden
  const pingUhr = setInterval(function () {
    const jetzt = Date.now();
    for (const l of leitungen) {
      if (jetzt - l.letztesLebenszeichen > STILLE_MS) l.trenne();
      else l.ping();
    }
  }, PING_MS);

  function halt(fertig) {
    clearInterval(taktUhr);
    clearInterval(pingUhr);
    for (const l of leitungen) l.schliesse(1001, 'Server macht Pause');
    if (speicher) speicher.schreibeJetzt();     // nichts geht verloren
    server.close(fertig);
  }

  return { server: server, verwaltung: verwaltung, halt: halt };
}

/* ============================================================
   DIREKT AUFGERUFEN: losgehen
   ============================================================ */
if (require.main === module) {
  const aufruf = leseAufruf(process.argv.slice(2));
  const ordner = process.env.NETZ_DATEN || path.join(__dirname, 'daten');
  let halle = null, speicher = null;
  try {
    // Ruhmeshalle und Heimspeicher sind freiwillig — klappt es nicht, läuft der Rest trotzdem
    halle = require('./ruhmeshalle').oeffne(ordner);
  } catch (e) {
    console.error('Ruhmeshalle nicht verfügbar:', e.message);
  }
  try {
    speicher = require('./heimspeicher').oeffne(ordner);
  } catch (e) {
    console.error('Heimspeicher nicht verfügbar:', e.message);
  }

  const heim = baueServer({ web: aufruf.web, ruhmeshalle: halle, heimspeicher: speicher });

  if (aufruf.web) {
    heim.server.listen(aufruf.port, aufruf.host, function () {
      console.log('Bastelmodus: http://localhost:' + aufruf.port + '  (andere Geräte: http://<ip-dieses-rechners>:' + aufruf.port + ')');
    });
  } else {
    try { fs.unlinkSync(aufruf.socket); } catch (e) { /* war keiner da */ }
    heim.server.listen(aufruf.socket, function () {
      // Der Webserver läuft oft als anderer Benutzer und muss hineinschreiben dürfen
      fs.chmodSync(aufruf.socket, 0o666);
      console.log('Heimserver lauscht an ' + aufruf.socket);
    });
  }

  for (const signal of ['SIGTERM', 'SIGINT']) {
    process.on(signal, function () {
      heim.halt(function () { process.exit(0); });
      setTimeout(function () { process.exit(0); }, 3000).unref();
    });
  }
}

module.exports = { baueServer, leseAufruf, herkunftOk };
