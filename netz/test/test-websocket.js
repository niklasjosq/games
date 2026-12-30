/* Test für die WebSocket-Leitung — ganz ohne Netzwerk.
   Ein »Spielzeug-Socket« sammelt, was der Server schreibt, und wir
   füttern ihn mit Rahmen, wie ein Browser sie schicken würde:
   auch zerstückelt, zusammengeklebt, zu groß oder kaputt. */
const { EventEmitter } = require('events');
const path = require('path');
const ws = require(path.join(__dirname, '..', 'websocket.js'));

let fehler = 0;
function pruefe(bedingung, text) {
  if (bedingung) console.log('  ✅ ' + text);
  else { console.log('  ❌ ' + text); fehler++; }
}
function gleich(ist, soll, text) {
  pruefe(JSON.stringify(ist) === JSON.stringify(soll),
         text + '  (ist: ' + JSON.stringify(ist) + ', soll: ' + JSON.stringify(soll) + ')');
}

/* ---------------- Spielzeug-Socket ---------------- */
function spielzeugSocket() {
  const s = new EventEmitter();
  s.geschrieben = [];
  s.beendet = false;
  s.zerstoert = false;
  s.writableLength = 0;
  s.write = function (daten) { s.geschrieben.push(Buffer.from(daten)); return true; };
  s.end = function (daten) { if (daten) s.write(daten); s.beendet = true; };
  s.destroy = function () { s.zerstoert = true; };
  s.setNoDelay = function () {};
  return s;
}

/* Ein Rahmen, wie ihn ein Browser schickt (immer maskiert) */
function browserRahmen(opcode, nutzlast, optionen) {
  optionen = optionen || {};
  const daten = Buffer.from(nutzlast);
  const maske = Buffer.from([0x12, 0x34, 0x56, 0x78]);
  let kopf;
  if (daten.length < 126) {
    kopf = Buffer.from([0, daten.length]);
  } else if (daten.length < 65536) {
    kopf = Buffer.alloc(4); kopf[1] = 126; kopf.writeUInt16BE(daten.length, 2);
  } else {
    kopf = Buffer.alloc(10); kopf[1] = 127; kopf.writeUInt32BE(0, 2); kopf.writeUInt32BE(daten.length, 6);
  }
  kopf[0] = (optionen.fin === false ? 0 : 0x80) | (optionen.rsv || 0) | opcode;
  if (optionen.unmaskiert) return Buffer.concat([kopf, daten]);
  kopf[1] |= 0x80;
  const maskiert = Buffer.alloc(daten.length);
  for (let i = 0; i < daten.length; i++) maskiert[i] = daten[i] ^ maske[i & 3];
  return Buffer.concat([kopf, maske, maskiert]);
}

/* Was hat der Server zurückgeschickt? (Server-Rahmen sind unmaskiert) */
function leseServerRahmen(puffer) {
  const rahmen = [];
  let pos = 0;
  while (pos < puffer.length) {
    const opcode = puffer[pos] & 0x0f;
    let laenge = puffer[pos + 1] & 0x7f;
    let start = pos + 2;
    if (laenge === 126) { laenge = puffer.readUInt16BE(pos + 2); start = pos + 4; }
    else if (laenge === 127) { laenge = puffer.readUInt32BE(pos + 6); start = pos + 10; }
    rahmen.push({ opcode: opcode, daten: puffer.subarray(start, start + laenge) });
    pos = start + laenge;
  }
  return rahmen;
}

function neueLeitung() {
  const socket = spielzeugSocket();
  const leitung = new ws.Leitung(socket, null, {});
  const nachrichten = [];
  const zu = [];
  leitung.on('nachricht', (t) => nachrichten.push(t));
  leitung.on('zu', (c) => zu.push(c));
  return { socket: socket, leitung: leitung, nachrichten: nachrichten, zu: zu,
           antworten: () => leseServerRahmen(Buffer.concat(socket.geschrieben)) };
}

/* ============================================================ */
console.log('\n=== TEST: Der Handschlag ===');
gleich(ws.annahmeSchluessel('dGhlIHNhbXBsZSBub25jZQ=='), 's3pPLMBiTxaQ9kYGzzhZRbK+xOo=',
       'das Beispiel aus RFC 6455 ergibt die richtige Antwort');

function anfrage(kopf) {
  return { method: 'GET', headers: Object.assign({
    upgrade: 'websocket', connection: 'Upgrade', 'sec-websocket-version': '13',
    'sec-websocket-key': 'dGhlIHNhbXBsZSBub25jZQ==', host: 'heimserver:8080'
  }, kopf || {}) };
}
{
  const s = spielzeugSocket();
  const leitung = ws.nimmAn(anfrage({ 'sec-websocket-extensions': 'permessage-deflate; client_max_window_bits' }), s, Buffer.alloc(0), {});
  const antwort = Buffer.concat(s.geschrieben).toString();
  pruefe(leitung !== null, 'eine richtige Anfrage wird angenommen');
  pruefe(antwort.indexOf('101 Switching Protocols') !== -1, 'die Antwort ist »101 Switching Protocols«');
  pruefe(antwort.indexOf('s3pPLMBiTxaQ9kYGzzhZRbK+xOo=') !== -1, 'mit dem richtigen Schlüssel');
  pruefe(antwort.toLowerCase().indexOf('sec-websocket-extensions') === -1, 'Kompression wird nicht angenommen');
  pruefe(antwort.toLowerCase().indexOf('sec-websocket-protocol') === -1, 'und kein Unterprotokoll');
}
{
  const s = spielzeugSocket();
  gleich(ws.nimmAn(anfrage({ 'sec-websocket-version': '8' }), s, null, {}), null, 'eine alte Protokoll-Version wird abgelehnt');
  pruefe(Buffer.concat(s.geschrieben).toString().indexOf('426') !== -1, 'mit »426 Upgrade Required«');

  const s2 = spielzeugSocket();
  gleich(ws.nimmAn(anfrage({ 'sec-websocket-key': 'kurz' }), s2, null, {}), null, 'ein kaputter Schlüssel wird abgelehnt');

  const s3 = spielzeugSocket();
  gleich(ws.nimmAn(anfrage({ upgrade: 'h2c' }), s3, null, {}), null, 'ein anderes Upgrade wird abgelehnt');

  const s4 = spielzeugSocket();
  gleich(ws.nimmAn(anfrage(), s4, null, { herkunftOk: () => false }), null, 'eine fremde Herkunft wird abgelehnt');
  pruefe(Buffer.concat(s4.geschrieben).toString().indexOf('403') !== -1, 'mit »403 Forbidden«');
}

/* ============================================================ */
console.log('\n=== TEST: Nachrichten lesen ===');
{
  const t = neueLeitung();
  t.socket.emit('data', browserRahmen(1, '{"t":"hallo"}'));
  gleich(t.nachrichten, ['{"t":"hallo"}'], 'eine kleine Nachricht kommt an');

  const ganz = browserRahmen(1, 'Glitchies 👾');
  t.socket.emit('data', ganz.subarray(0, 3));
  t.socket.emit('data', ganz.subarray(3, 9));
  gleich(t.nachrichten.length, 1, 'ein halber Rahmen wartet auf den Rest');
  t.socket.emit('data', ganz.subarray(9));
  gleich(t.nachrichten[1], 'Glitchies 👾', 'zerstückelt kommt die Nachricht trotzdem richtig an (auch mit Emoji)');

  t.socket.emit('data', Buffer.concat([browserRahmen(1, 'eins'), browserRahmen(1, 'zwei'), browserRahmen(1, 'drei')]));
  gleich(t.nachrichten.slice(2), ['eins', 'zwei', 'drei'], 'drei zusammengeklebte Rahmen ergeben drei Nachrichten');

  const mittel = 'x'.repeat(300);
  t.socket.emit('data', browserRahmen(1, mittel));
  gleich(t.nachrichten[5].length, 300, 'eine Nachricht mit 300 Zeichen (Länge in 2 Bytes) kommt an');

  const gross = 'y'.repeat(16 * 1024);
  t.socket.emit('data', browserRahmen(1, gross));
  gleich(t.nachrichten[6].length, 16384, 'genau 16 KB sind gerade noch erlaubt');
  gleich(t.zu, [], 'die Leitung ist dabei offen geblieben');
}
{
  // Daten, die schon mit dem Upgrade kamen
  const s = spielzeugSocket();
  const leitung = new ws.Leitung(s, browserRahmen(1, 'gleich mit dabei'), {});
  const erhalten = [];
  leitung.on('nachricht', (x) => erhalten.push(x));
  setImmediate(function () {
    gleich(erhalten, ['gleich mit dabei'], 'Daten, die schon beim Upgrade mitkamen, gehen nicht verloren');
    weiter();
  });
}

function weiter() {
  /* ============================================================ */
  console.log('\n=== TEST: Kaputtes und Verbotenes ===');
  {
    const t = neueLeitung();
    t.socket.emit('data', browserRahmen(1, 'z'.repeat(70000)).subarray(0, 20));
    gleich(t.zu, [1009], 'eine zu große Nachricht wird schon am Kopf erkannt (1009)');
    pruefe(t.socket.beendet, 'und die Leitung wird beendet');
  }
  {
    const t = neueLeitung();
    t.socket.emit('data', browserRahmen(1, 'hallo', { unmaskiert: true }));
    gleich(t.zu, [1002], 'unmaskierte Rahmen vom Browser sind verboten (1002)');
  }
  {
    const t = neueLeitung();
    t.socket.emit('data', browserRahmen(1, 'hallo', { rsv: 0x40 }));
    gleich(t.zu, [1002], 'ein komprimierter Rahmen (RSV1) wird abgelehnt');
  }
  {
    const t = neueLeitung();
    t.socket.emit('data', browserRahmen(1, 'hal', { fin: false }));
    gleich(t.zu, [1003], 'zerstückelte Nachrichten können wir nicht (1003)');
    gleich(t.nachrichten, [], 'und es kommt nichts Halbes an');
  }
  {
    const t = neueLeitung();
    t.socket.emit('data', browserRahmen(2, Buffer.from([1, 2, 3])));
    gleich(t.zu, [1003], 'Binärdaten werden abgelehnt');
  }
  {
    const t = neueLeitung();
    t.socket.emit('data', browserRahmen(9, 'x'.repeat(126)));
    gleich(t.zu, [1002], 'ein Ping über 125 Bytes ist kaputt');
  }

  /* ============================================================ */
  console.log('\n=== TEST: Ping, Pong und Schließen ===');
  {
    const t = neueLeitung();
    t.socket.emit('data', browserRahmen(9, 'tick'));
    const a = t.antworten();
    gleich(a.length, 1, 'auf einen Ping kommt genau eine Antwort');
    gleich([a[0].opcode, a[0].daten.toString()], [10, 'tick'], 'ein Pong mit demselben Inhalt');

    let pong = false;
    t.leitung.on('pong', () => { pong = true; });
    t.socket.emit('data', browserRahmen(10, ''));
    pruefe(pong, 'ein Pong vom Browser wird gemeldet');

    t.leitung.ping();
    gleich(t.antworten()[1].opcode, 9, 'der Server kann selbst pingen');

    pruefe(t.leitung.sende('{"t":"puls"}'), 'senden geht');
    const s = t.antworten()[2];
    gleich([s.opcode, s.daten.toString()], [1, '{"t":"puls"}'], 'als Text-Rahmen');

    const lang = 'w'.repeat(70000);
    t.leitung.sende(lang);
    gleich(t.antworten()[3].daten.length, 70000, 'auch große Nachrichten (Länge in 8 Bytes) gehen raus');
  }
  {
    const t = neueLeitung();
    const code = Buffer.alloc(2); code.writeUInt16BE(1001, 0);
    t.socket.emit('data', browserRahmen(8, code));
    const a = t.antworten();
    gleich(a[0].opcode, 8, 'wenn der Browser schließt, schließt der Server zurück');
    gleich(a[0].daten.readUInt16BE(0), 1001, 'mit demselben Code');
    gleich(t.zu, [1001], '»zu« wird mit dem Code gemeldet');
    pruefe(t.socket.beendet, 'die Leitung ist beendet');
    gleich(t.leitung.sende('noch was'), false, 'danach wird nichts mehr gesendet');
    t.socket.emit('close');
    gleich(t.zu.length, 1, '»zu« kommt nur einmal, auch wenn danach noch »close« kommt');
  }
  {
    const t = neueLeitung();
    t.socket.emit('error', new Error('ECONNRESET'));
    gleich(t.zu, [1006], 'ein Fehler am Socket (iPad zugeklappt) wird als »zu« gemeldet, nicht als Absturz');
  }
  {
    const t = neueLeitung();
    t.socket.writableLength = 10 * 1024 * 1024;
    pruefe(t.leitung.belastet(), 'staut es sich, merkt die Leitung das');
    gleich(t.leitung.sende('x'), false, 'und lässt die Nachricht lieber aus');
  }

  console.log('');
  if (fehler === 0) {
    console.log('🎉 Alle WebSocket-Tests bestanden!');
  } else {
    console.log('💥 ' + fehler + ' WebSocket-Test(s) fehlgeschlagen.');
    process.exit(1);
  }
  // Offene Schließ-Uhren nicht abwarten
  process.exit(0);
}
