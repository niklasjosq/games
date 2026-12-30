/* Ende-zu-Ende-Test: der echte Heimserver, echte WebSockets.
   Zwei »Kinder« (der eingebaute WebSocket von node) machen einen
   Raum auf, spielen Neon-Wächter an, eins schläft ein und kommt
   wieder. Dazu: Webseite ausliefern, nicht aus web/ ausbrechen,
   und an einem Unix-Socket lauschen wie im Dauerbetrieb. */
const http = require('http');
const os = require('os');
const fs = require('fs');
const path = require('path');
const { baueServer, herkunftOk } = require(path.join(__dirname, '..', 'server.js'));
const NEON = require(path.join(__dirname, '..', 'schiedsrichter', 'neon-waechter.js'));
const INSELN = require(path.join(__dirname, '..', 'schiedsrichter', 'himmelsinseln.js'));

let fehler = 0;
function pruefe(bedingung, text) {
  if (bedingung) console.log('  ✅ ' + text);
  else { console.log('  ❌ ' + text); fehler++; }
}
function gleich(ist, soll, text) {
  pruefe(JSON.stringify(ist) === JSON.stringify(soll),
         text + '  (ist: ' + JSON.stringify(ist) + ', soll: ' + JSON.stringify(soll) + ')');
}

if (typeof WebSocket !== 'function') {
  console.log('⏭  Dieses node hat keinen eingebauten WebSocket (ab node 22) — Test übersprungen.');
  process.exit(0);
}

function holen(optionen) {
  return new Promise(function (fertig, kaputt) {
    http.get(optionen, function (antwort) {
      let text = '';
      antwort.on('data', (d) => { text += d; });
      antwort.on('end', () => fertig({ status: antwort.statusCode, text: text, kopf: antwort.headers }));
    }).on('error', kaputt);
  });
}

/* Etwas hinschicken (POST) — mit frei wählbaren Kopfzeilen */
function schicke(optionen, inhalt) {
  return new Promise(function (fertig, kaputt) {
    const anfrage = http.request(Object.assign({ method: 'POST' }, optionen), function (antwort) {
      let text = '';
      antwort.on('data', (d) => { text += d; });
      antwort.on('end', () => fertig({ status: antwort.statusCode, text: text, kopf: antwort.headers }));
    });
    anfrage.on('error', kaputt);
    anfrage.end(inhalt);
  });
}

function warte(ms) { return new Promise((f) => setTimeout(f, ms)); }

/* Ein Kind am Browser: sammelt alle Nachrichten, wartet auf bestimmte */
function kind(port, name, avatar, token, dazu) {
  return new Promise(function (fertig, kaputt) {
    const ws = new WebSocket('ws://127.0.0.1:' + port + '/netz/ws');
    const k = {
      ws: ws, post: [],
      sag(n) { ws.send(JSON.stringify(n)); },
      letzte(t) { const l = k.post.filter((n) => n.t === t); return l[l.length - 1]; },
      async warteAuf(pruefung, ms) {
        const bis = Date.now() + (ms || 3000);
        while (Date.now() < bis) {
          const treffer = k.post.find(pruefung);
          if (treffer) return treffer;
          await warte(20);
        }
        return null;
      }
    };
    ws.onmessage = (e) => k.post.push(JSON.parse(e.data));
    ws.onerror = () => kaputt(new Error('WebSocket-Fehler'));
    ws.onopen = function () {
      k.sag(Object.assign({ t: 'hallo', spiel: 'neon-waechter', version: NEON.version, name: name, avatar: avatar, token: token }, dazu));
      fertig(k);
    };
  });
}

async function los() {
  const heim = baueServer({ web: true });
  await new Promise((f) => heim.server.listen(0, '127.0.0.1', f));
  const port = heim.server.address().port;

  /* ============================================================ */
  console.log('\n=== TEST: Webseite und Status ===');
  const status = await holen({ host: '127.0.0.1', port: port, path: '/netz/status' });
  gleich(JSON.parse(status.text).an, true, '/netz/status meldet »an«');
  const seite = await holen({ host: '127.0.0.1', port: port, path: '/spiele/neon-waechter/' });
  pruefe(seite.status === 200 && seite.text.indexOf('Neon-Wächter') !== -1, 'im Bastelmodus wird die Spielseite ausgeliefert');
  gleich(seite.kopf['content-type'], 'text/html; charset=utf-8', 'als HTML');
  const js = await holen({ host: '127.0.0.1', port: port, path: '/spiele/neon-waechter/regeln.js' });
  gleich(js.kopf['content-type'], 'application/javascript; charset=utf-8', 'JavaScript als JavaScript');
  const ausbruch = await holen({ host: '127.0.0.1', port: port, path: '/%2e%2e/%2e%2e/netz/server.js' });
  pruefe(ausbruch.status === 403 || ausbruch.status === 404, 'aus web/ kommt man nicht heraus (' + ausbruch.status + ')');
  const ausbruch2 = await holen({ host: '127.0.0.1', port: port, path: '/..%2f..%2fnetz%2fserver.js' });
  pruefe(ausbruch2.status === 403 || ausbruch2.status === 404, 'auch nicht mit versteckten Schrägstrichen (' + ausbruch2.status + ')');
  const fehlt = await holen({ host: '127.0.0.1', port: port, path: '/gibts/nicht.html' });
  gleich(fehlt.status, 404, 'eine fehlende Datei gibt 404');

  pruefe(herkunftOk({ headers: { origin: 'http://heimserver.local:8080', host: 'heimserver.local:8080' } }), 'die eigene Seite darf verbinden');
  pruefe(!herkunftOk({ headers: { origin: 'http://boese.example', host: 'heimserver.local:8080' } }), 'eine fremde Seite nicht');
  pruefe(herkunftOk({ headers: { host: 'heimserver.local:8080' } }), 'ohne Herkunft (kein Browser) geht es');

  /* ============================================================ */
  console.log('\n=== TEST: Zwei Kinder spielen ===');
  const emma = await kind(port, 'Emma', '🦊');
  const max = await kind(port, 'Max', '🐼');
  pruefe(await emma.warteAuf((n) => n.t === 'willkommen'), 'Emma wird begrüßt');
  emma.sag({ t: 'erstelle', optionen: { karte: 'platine' } });
  const liste = await max.warteAuf((n) => n.t === 'raumliste' && n.raeume.length === 1);
  pruefe(liste, 'Max sieht Emmas Raum in der Liste');
  max.sag({ t: 'betrete', code: liste.raeume[0].code });
  pruefe(await emma.warteAuf((n) => n.t === 'raum' && n.raum.sitze.length === 2), 'Emma sieht: Max ist da');
  emma.sag({ t: 'starte' });
  pruefe(await max.warteAuf((n) => n.t === 'gestartet'), 'das Spiel startet bei Max');

  const maxId = max.letzte('willkommen').du;
  max.sag({ t: 'befehl', befehl: { art: 'baue', typ: 'laser', x: 2, y: 2 } });
  emma.sag({ t: 'befehl', befehl: { art: 'baue', typ: 'disco', x: 6, y: 5 } });
  emma.sag({ t: 'befehl', befehl: { art: 'bereit' } });
  max.sag({ t: 'befehl', befehl: { art: 'bereit' } });
  const laeuft = await emma.warteAuf((n) => n.t === 'stand' && n.ansicht.welle === 1 && n.ansicht.glitchies.length > 0);
  pruefe(laeuft, 'Welle 1 läuft und Glitchies sind unterwegs');
  if (laeuft) {
    gleich(laeuft.ansicht.tuerme.length, 2, 'beide Türme stehen');
    gleich(laeuft.ansicht.tuerme.find((t) => t.typ === 'laser').besitzer, maxId, 'der Laser gehört Max');
  }

  const vorher = emma.post.filter((n) => n.t === 'stand').length;
  await warte(1000);
  const proSekunde = emma.post.filter((n) => n.t === 'stand').length - vorher;
  pruefe(proSekunde >= 8 && proSekunde <= 12, 'etwa 10 Spielstände pro Sekunde (' + proSekunde + ')');

  /* ============================================================ */
  console.log('\n=== TEST: Einschlafen und wiederkommen ===');
  const maxToken = max.letzte('willkommen').token;
  max.ws.close();
  const weg = await emma.warteAuf((n) => n.t === 'stand' && n.ansicht.spieler.some((s) => s.id === maxId && !s.da), 2000);
  pruefe(weg, 'Emma sieht: Max ist weg');
  const abHier = emma.post.length;
  const max2 = await kind(port, 'Max', '🐼', maxToken);
  const wieder = await max2.warteAuf((n) => n.t === 'willkommen');
  gleich([wieder.du, wieder.wieder], [maxId, true], 'Max kommt mit seinem Schlüssel auf seinen Platz zurück');
  pruefe(await max2.warteAuf((n) => n.t === 'stand' && n.ansicht.tuerme.length === 2), 'und sieht gleich das laufende Spiel');
  const da = await emma.warteAuf((n) => emma.post.indexOf(n) >= abHier && n.t === 'stand' && n.ansicht.spieler.every((s) => s.da), 2000);
  pruefe(da, 'Emma sieht: Max ist wieder da');

  const status2 = JSON.parse((await holen({ host: '127.0.0.1', port: port, path: '/netz/status' })).text);
  gleich([status2.raeume, status2.kinder], [1, 2], '/netz/status zählt 1 Raum mit 2 Kindern');

  emma.ws.close();
  max2.ws.close();

  /* ============================================================ */
  console.log('\n=== TEST: Zwei Kinder fliegen nach Windhafen (Himmelsinseln) ===');
  {
    const H = INSELN.regeln, heldin = H.neuerHeld('blitzweber');
    heldin.gold = 123; heldin.nr = 40;
    const insel = { spiel: 'himmelsinseln', version: INSELN.version };
    const lea = await kind(port, 'Lea', '🦉', undefined, Object.assign({ gepaeck: heldin }, insel));
    const tim = await kind(port, 'Tim', '🐻', undefined, Object.assign({ gepaeck: H.neuerHeld('tauhueter') }, insel));
    await lea.warteAuf((n) => n.t === 'willkommen');
    lea.sag({ t: 'erstelle', optionen: { karte: 'windhafen', schwierigkeit: 'normal' } });
    const raeume = await tim.warteAuf((n) => n.t === 'raumliste' && n.raeume.length === 1);
    tim.sag({ t: 'betrete', code: raeume.raeume[0].code });
    await lea.warteAuf((n) => n.t === 'raum' && n.raum.sitze.length === 2);
    lea.sag({ t: 'starte' });
    const erster = await tim.warteAuf((n) => n.t === 'stand');
    gleich(erster.ansicht.helden.map((h) => [h.name, h.klasse, h.gold]), [['Lea', 'blitzweber', 123], ['Tim', 'tauhueter', 20]], 'beide sind mit ihren eigenen Helden da');

    const leaId = lea.letzte('willkommen').du, ort = erster.ansicht.helden[0];
    lea.sag({ t: 'befehl', befehl: { art: 'geh', x: ort.x + 2, y: ort.y } });
    pruefe(await tim.warteAuf((n) => n.t === 'stand' && n.ansicht.helden[0].x > ort.x + 1), 'Lea läuft los, und Tim sieht es');
    const v = tim.post.filter((n) => n.t === 'stand').length;
    await warte(1000);
    const bilder = tim.post.filter((n) => n.t === 'stand').length - v;
    pruefe(bilder >= 16 && bilder <= 24, 'etwa 20 Bilder pro Sekunde (' + bilder + ')');
    const zurueck = lea.post.filter((n) => n.t === 'stand').map((n) => n.ansicht.helden.find((h) => h.id === leaId).held).filter(Boolean);
    pruefe(zurueck.length >= 1 && zurueck.length <= 5, 'Leas Held kommt etwa einmal pro Sekunde zurück (' + zurueck.length + '-mal)');
    gleich([zurueck[0].gold, zurueck[0].klasse, zurueck[0].nr >= 40], [123, 'blitzweber', true], 'mit allem, was sie mitgebracht hat');
    gleich(H.sauberHeld(zurueck[0]), zurueck[0], 'und genau so, wie ihn das Gerät speichern kann');
    lea.ws.close();
    tim.ws.close();
  }
  await new Promise((f) => heim.halt(f));

  /* ============================================================ */
  console.log('\n=== TEST: Am Unix-Socket lauschen (wie im Dauerbetrieb) ===');
  const socket = path.join(os.tmpdir(), 'neon-test-' + process.pid + '.sock');
  try { fs.unlinkSync(socket); } catch (e) { /* egal */ }
  const heim2 = baueServer({});
  await new Promise((f) => heim2.server.listen(socket, f));
  const ueberSocket = await holen({ socketPath: socket, path: '/netz/status' });
  gleich(JSON.parse(ueberSocket.text).an, true, '/netz/status antwortet über den Socket');
  const keineSeite = await holen({ socketPath: socket, path: '/index.html' });
  gleich(keineSeite.status, 404, 'ohne Bastelmodus liefert der Server keine Webseite aus (das macht ein Webserver davor)');
  const ohneSpeicher = await holen({ socketPath: socket, path: '/netz/speicher' });
  gleich(JSON.parse(ohneSpeicher.text), { an: false }, 'ohne Heimspeicher sagt /netz/speicher freundlich »aus«');
  await new Promise((f) => heim2.halt(f));
  try { fs.unlinkSync(socket); } catch (e) { /* egal */ }

  /* ============================================================ */
  console.log('\n=== TEST: Der Heimspeicher über HTTP ===');
  // Eigener Socket — zum alten hält der HTTP-Vorrat von Node noch eine Verbindung offen
  const socket3 = socket + '.3';
  const datenOrdner = fs.mkdtempSync(path.join(os.tmpdir(), 'neon-heim-'));
  const speicher = require(path.join(__dirname, '..', 'heimspeicher.js')).oeffne(datenOrdner);
  const heim3 = baueServer({ heimspeicher: speicher });
  try { fs.unlinkSync(socket3); } catch (e) { /* egal */ }
  await new Promise((f) => heim3.server.listen(socket3, f));
  const json = { 'Content-Type': 'application/json', Host: 'heim' };
  const ueber = (extra) => Object.assign({ socketPath: socket3, path: '/netz/speicher', agent: false }, extra);
  const profilEmma = { id: 'kemma1', name: 'Emma', avatar: '🦊', erstellt: '2026-12-05', pinHash: 'abc123' };
  const hin = await schicke(ueber({ headers: json }), JSON.stringify({ seit: 0, aenderungen: { 'profil.kemma1': profilEmma } }));
  const hinAntwort = JSON.parse(hin.text);
  gleich([hin.status, hinAntwort.aenderungen['profil.kemma1']], [200, profilEmma], 'ein Gerät schickt ein Profil per POST');
  pruefe(hin.kopf['cache-control'] === 'no-store', 'die Antwort wird nie zwischengespeichert');
  const her = await holen(ueber({ path: '/netz/speicher?seit=0' }));
  gleich(JSON.parse(her.text).aenderungen['profil.kemma1'], profilEmma, 'ein anderes Gerät bekommt es per GET');
  const fremd = await schicke(ueber({ headers: Object.assign({ Origin: 'http://boese.example' }, json) }), '{}');
  gleich(fremd.status, 403, 'eine fremde Webseite darf nichts hineinschreiben');
  const text = await schicke(ueber({ headers: { 'Content-Type': 'text/plain' } }), '{}');
  gleich(text.status, 415, 'ohne »application/json« geht nichts (das könnte eine fremde Seite heimlich schicken)');
  const kaputt = await schicke(ueber({ headers: json }), '{ kaputt');
  gleich(kaputt.status, 400, 'kaputtes JSON bekommt einen Fehler');
  const riesig = await schicke(ueber({ headers: json }), 'x'.repeat(1024 * 1024 + 10));
  gleich(riesig.status, 413, 'mehr als 1 MB auf einmal wird abgelehnt');
  await new Promise((f) => heim3.halt(f));
  pruefe(fs.existsSync(speicher.datei), 'beim Anhalten schreibt der Server den Heimspeicher auf die Karte');
  try { fs.unlinkSync(socket3); } catch (e) { /* egal */ }
  fs.rmSync(datenOrdner, { recursive: true, force: true });

  console.log('');
  if (fehler === 0) {
    console.log('🎉 Alle Ende-zu-Ende-Tests bestanden!');
    process.exit(0);
  } else {
    console.log('💥 ' + fehler + ' Ende-zu-Ende-Test(s) fehlgeschlagen.');
    process.exit(1);
  }
}

los().catch(function (e) {
  console.log('  ❌ abgestürzt: ' + (e && e.stack));
  process.exit(1);
});
