/* ============================================================
   WEBSOCKET — die Leitung zwischen Browser und Heimserver.

   Von Hand geschrieben nach RFC 6455, ohne npm-Pakete. Wir können
   absichtlich nur das, was die Spiele brauchen:

     * Textnachrichten bis 16 KB (JSON)
     * Ping/Pong, damit eingeschlafene Tablets auffallen
     * sauberes Schließen

   Was wir NICHT können und deshalb ablehnen: Binärdaten, in Stücke
   zerlegte Nachrichten, Kompression (permessage-deflate) und
   Unterprotokolle. Browser schicken unsere kleinen Nachrichten
   ohnehin immer am Stück.

   Ganz wichtig: ein Fehler auf EINER Leitung (z. B. ein iPad, das
   mitten im Spiel den Deckel zuklappt) darf nie den ganzen Server
   umwerfen. Deshalb fängt jede Leitung ihre Fehler selbst.
   ============================================================ */

'use strict';

const crypto = require('crypto');
const { EventEmitter } = require('events');

const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const MAX_NACHRICHT = 16 * 1024;
const STAU_GRENZE = 128 * 1024;      // so viel darf sich höchstens anstauen
const SCHLIESS_WARTEZEIT = 2000;

/* Aus dem Schlüssel des Browsers wird die Antwort (RFC 6455, 1.3) */
function annahmeSchluessel(schluessel) {
  return crypto.createHash('sha1').update(schluessel + GUID).digest('base64');
}

/* Ein Rahmen vom Server an den Browser — Server-Rahmen sind nie maskiert */
function rahmen(opcode, nutzlast) {
  const laenge = nutzlast.length;
  let kopf;
  if (laenge < 126) {
    kopf = Buffer.alloc(2);
    kopf[1] = laenge;
  } else if (laenge < 65536) {
    kopf = Buffer.alloc(4);
    kopf[1] = 126;
    kopf.writeUInt16BE(laenge, 2);
  } else {
    kopf = Buffer.alloc(10);
    kopf[1] = 127;
    kopf.writeUInt32BE(0, 2);
    kopf.writeUInt32BE(laenge, 6);
  }
  kopf[0] = 0x80 | opcode;
  return Buffer.concat([kopf, nutzlast]);
}

function lehneAb(socket, status, text) {
  try {
    socket.end('HTTP/1.1 ' + status + ' ' + text + '\r\nConnection: close\r\nContent-Length: 0\r\n\r\n');
  } catch (e) { /* egal */ }
}

/* Eine Upgrade-Anfrage annehmen. Gibt eine Leitung zurück — oder
   null, wenn die Anfrage nicht passt (dann ist schon geantwortet). */
function nimmAn(anfrage, socket, kopfRest, optionen) {
  optionen = optionen || {};
  socket.on('error', function () { /* wird unten von der Leitung übernommen */ });

  const h = anfrage.headers;
  const schluessel = h['sec-websocket-key'];
  const upgrade = String(h.upgrade || '').toLowerCase();
  const verbindung = String(h.connection || '').toLowerCase();

  if (anfrage.method !== 'GET' || upgrade !== 'websocket' || verbindung.indexOf('upgrade') === -1) {
    lehneAb(socket, 400, 'Bad Request');
    return null;
  }
  if (h['sec-websocket-version'] !== '13') {
    try { socket.end('HTTP/1.1 426 Upgrade Required\r\nSec-WebSocket-Version: 13\r\nContent-Length: 0\r\n\r\n'); } catch (e) { /* egal */ }
    return null;
  }
  if (typeof schluessel !== 'string' || Buffer.from(schluessel, 'base64').length !== 16) {
    lehneAb(socket, 400, 'Bad Request');
    return null;
  }
  if (optionen.herkunftOk && !optionen.herkunftOk(anfrage)) {
    lehneAb(socket, 403, 'Forbidden');
    return null;
  }

  // Absichtlich KEIN Sec-WebSocket-Extensions und KEIN Sec-WebSocket-Protocol:
  // so schickt uns der Browser nichts komprimiert.
  socket.write(
    'HTTP/1.1 101 Switching Protocols\r\n' +
    'Upgrade: websocket\r\n' +
    'Connection: Upgrade\r\n' +
    'Sec-WebSocket-Accept: ' + annahmeSchluessel(schluessel) + '\r\n\r\n'
  );
  return new Leitung(socket, kopfRest, optionen);
}

/* ============================================================
   EINE LEITUNG
   Ereignisse: 'nachricht' (text), 'pong', 'zu' (code) — 'zu' kommt
   genau einmal, egal wie die Leitung endet.
   ============================================================ */
class Leitung extends EventEmitter {
  constructor(socket, kopfRest, optionen) {
    super();
    this.socket = socket;
    this.puffer = kopfRest && kopfRest.length ? Buffer.from(kopfRest) : Buffer.alloc(0);
    this.offen = true;
    this.zuGemeldet = false;
    this.maxNachricht = (optionen && optionen.maxNachricht) || MAX_NACHRICHT;
    this.letztesLebenszeichen = Date.now();
    this.schliessUhr = null;

    if (typeof socket.setNoDelay === 'function') socket.setNoDelay(true);
    socket.removeAllListeners('error');
    socket.on('error', () => { this.offen = false; this.meldeZu(1006); });
    socket.on('close', () => { this.offen = false; this.meldeZu(1006); });
    socket.on('data', (stueck) => this.daten(stueck));

    // Der Browser kann schon mit dem Upgrade Daten geschickt haben
    if (this.puffer.length) setImmediate(() => this.lese());
  }

  daten(stueck) {
    if (!this.offen) return;
    this.letztesLebenszeichen = Date.now();
    this.puffer = this.puffer.length ? Buffer.concat([this.puffer, stueck]) : stueck;
    this.lese();
  }

  lese() {
    while (this.offen) {
      const p = this.puffer;
      if (p.length < 2) return;
      const fin = (p[0] & 0x80) !== 0;
      const rsv = p[0] & 0x70;
      const opcode = p[0] & 0x0f;
      const maskiert = (p[1] & 0x80) !== 0;
      let laenge = p[1] & 0x7f;
      let pos = 2;

      if (rsv !== 0) return this.schliesse(1002, 'RSV');
      if (!maskiert) return this.schliesse(1002, 'unmaskiert');
      if (laenge === 126) {
        if (p.length < 4) return;
        laenge = p.readUInt16BE(2);
        pos = 4;
      } else if (laenge === 127) {
        if (p.length < 10) return;
        if (p.readUInt32BE(2) !== 0) return this.schliesse(1009, 'zu groß');
        laenge = p.readUInt32BE(6);
        pos = 10;
      }
      // Die Größe prüfen, BEVOR wir auf den Rest warten und ihn sammeln
      if (laenge > this.maxNachricht) return this.schliesse(1009, 'zu groß');
      if (opcode >= 0x8 && (laenge > 125 || !fin)) return this.schliesse(1002, 'Steuerrahmen');
      if (p.length < pos + 4 + laenge) return;

      const maske = p.subarray(pos, pos + 4);
      pos += 4;
      const nutzlast = Buffer.allocUnsafe(laenge);
      for (let i = 0; i < laenge; i++) nutzlast[i] = p[pos + i] ^ maske[i & 3];
      this.puffer = p.subarray(pos + laenge);

      if (opcode === 0x0 || (!fin && opcode < 0x8)) return this.schliesse(1003, 'keine Stücke');
      switch (opcode) {
        case 0x1:
          this.emit('nachricht', nutzlast.toString('utf8'));
          break;
        case 0x2:
          return this.schliesse(1003, 'nur Text');
        case 0x8: {
          // Der Browser macht zu: Code zurückschicken und Leitung beenden
          const code = nutzlast.length >= 2 ? nutzlast.readUInt16BE(0) : 1000;
          const antwort = code === 1005 || code === 1006 || code < 1000 ? 1000 : code;
          this.schreibe(rahmen(0x8, zweiByte(antwort)));
          this.offen = false;
          try { this.socket.end(); } catch (e) { /* egal */ }
          this.meldeZu(code);
          return;
        }
        case 0x9:
          this.schreibe(rahmen(0xA, nutzlast));
          break;
        case 0xA:
          this.emit('pong');
          break;
        default:
          return this.schliesse(1002, 'unbekannt');
      }
    }
  }

  schreibe(daten) {
    try {
      this.socket.write(daten);
      return true;
    } catch (e) {
      return false;
    }
  }

  /* Staut es sich bei diesem Gerät? Dann lassen wir lieber mal einen
     Spielstand aus — der nächste ersetzt ihn ja sowieso. */
  belastet() {
    return (this.socket.writableLength || 0) > STAU_GRENZE;
  }

  sende(text) {
    if (!this.offen || this.belastet()) return false;
    return this.schreibe(rahmen(0x1, Buffer.from(text, 'utf8')));
  }

  ping() {
    if (this.offen) this.schreibe(rahmen(0x9, Buffer.alloc(0)));
  }

  /* Wir machen zu: Schluss-Rahmen schicken, kurz auf den Browser
     warten, dann hart trennen. */
  schliesse(code, grund) {
    if (!this.offen) return;
    this.offen = false;
    const text = Buffer.from(String(grund || '').slice(0, 100), 'utf8');
    this.schreibe(rahmen(0x8, Buffer.concat([zweiByte(code || 1000), text])));
    try { this.socket.end(); } catch (e) { /* egal */ }
    this.schliessUhr = setTimeout(() => { try { this.socket.destroy(); } catch (e) { /* egal */ } }, SCHLIESS_WARTEZEIT);
    if (this.schliessUhr.unref) this.schliessUhr.unref();
    this.meldeZu(code || 1000);
  }

  trenne() {
    this.offen = false;
    try { this.socket.destroy(); } catch (e) { /* egal */ }
    this.meldeZu(1006);
  }

  meldeZu(code) {
    if (this.zuGemeldet) return;
    this.zuGemeldet = true;
    this.emit('zu', code);
  }
}

function zweiByte(zahl) {
  const b = Buffer.alloc(2);
  b.writeUInt16BE(zahl, 0);
  return b;
}

module.exports = { nimmAn, annahmeSchluessel, rahmen, Leitung, MAX_NACHRICHT };
