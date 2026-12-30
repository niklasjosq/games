/* Test für shared/spielraum.js — die Verbindung zum Heimserver,
   ohne Browser und ohne Server. Ein »Spielzeug-WebSocket« spielt
   den Server, die Uhr und die Wecker drehen wir selbst. */
const fs = require('fs');
const vm = require('vm');
const path = require('path');

let fehler = 0;
function pruefe(bedingung, text) {
  if (bedingung) console.log('  ✅ ' + text);
  else { console.log('  ❌ ' + text); fehler++; }
}
function gleich(ist, soll, text) {
  pruefe(JSON.stringify(ist) === JSON.stringify(soll),
         text + '  (ist: ' + JSON.stringify(ist) + ', soll: ' + JSON.stringify(soll) + ')');
}

/* ---------------- Spielzeug: WebSocket, Speicher, Uhr ---------------- */
const sockets = [];
function SpielzeugWS(adresse) {
  this.adresse = adresse;
  this.gesendet = [];
  this.zu = false;
  sockets.push(this);
}
SpielzeugWS.prototype.send = function (t) { this.gesendet.push(JSON.parse(t)); };
SpielzeugWS.prototype.close = function () { this.zu = true; };
SpielzeugWS.prototype.oeffne = function () { this.onopen && this.onopen(); };
SpielzeugWS.prototype.sag = function (n) { this.onmessage && this.onmessage({ data: JSON.stringify(n) }); };
SpielzeugWS.prototype.reisst = function () { this.zu = true; this.onclose && this.onclose(); };

function speicher() {
  const d = new Map();
  return { getItem: (k) => (d.has(k) ? d.get(k) : null), setItem: (k, v) => d.set(k, String(v)), removeItem: (k) => d.delete(k) };
}

const welt = { uhr: 0, wecker: [] };
const planer = {
  spaeter(fn, ms) { const w = { fn: fn, um: welt.uhr + ms, an: true }; welt.wecker.push(w); return w; },
  immer(fn, ms) { const w = { fn: fn, um: welt.uhr + ms, alle: ms, an: true }; welt.wecker.push(w); return w; },
  stopp(w) { if (w) w.an = false; }
};
function spule(ms) {
  const bis = welt.uhr + ms;
  while (welt.uhr < bis) {
    welt.uhr += 100;
    for (const w of welt.wecker.slice()) {
      if (w.an && w.um <= welt.uhr) {
        if (w.alle) w.um += w.alle; else w.an = false;
        w.fn();
      }
    }
  }
}

const kontext = vm.createContext({ console: console, JSON: JSON, Math: Math, Object: Object, Array: Array,
                                   location: { protocol: 'http:', host: 'heimserver.local:8080' } });
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'spielraum.js'), 'utf8'), kontext, { filename: 'spielraum.js' });

function neuerRaum(sp) {
  return new kontext.Spielraum({ spiel: 'neon-waechter', version: 1, name: 'Emma', avatar: '🦊',
                                 WebSocket: SpielzeugWS, speicher: sp || speicher(), uhr: () => welt.uhr, planer: planer });
}

/* ============================================================ */
console.log('\n=== TEST: Verbinden und Hallo ===');
{
  gleich(vm.runInContext('spielraumAdresse()', kontext), 'ws://heimserver.local:8080/netz/ws', 'die Adresse ist /netz/ws auf demselben Gerät wie die Seite');
  const sp = speicher();
  const r = neuerRaum(sp);
  const meldungen = [];
  r.on('*', (name) => meldungen.push(name));
  r.verbinde();
  const ws = sockets[sockets.length - 1];
  gleich(r.zustand, 'verbinde', 'erst »verbinde«');
  ws.oeffne();
  gleich(r.zustand, 'offen', 'dann »offen«');
  gleich(ws.gesendet[0].t, 'hallo', 'als Erstes sagt der Browser »hallo«');
  gleich([ws.gesendet[0].name, ws.gesendet[0].avatar, ws.gesendet[0].version], ['Emma', '🦊', 1], 'mit Name, Tierbild und Version');

  ws.sag({ t: 'willkommen', du: 'abc', token: 'geheim1' });
  gleich(r.ich, 'abc', 'die Kennung wird gemerkt');
  gleich(sp.getItem('spielraum.neon-waechter.schluessel'), 'geheim1', 'der Schlüssel liegt im Tab-Speicher');

  ws.sag({ t: 'raum', raum: { code: 'BLAU-1', gastgeber: 'abc', status: 'warten', sitze: [{ id: 'abc', bereit: false }] } });
  pruefe(r.binGastgeber(), 'wer den Raum aufmacht, ist Gastgeber');
  gleich(r.meinPlatz().id, 'abc', 'und findet seinen Platz');
  gleich(vm.runInContext('warImSpielraum', kontext)('neon-waechter', sp), true, 'der Tab merkt sich: ich sitze in einem Raum');
  pruefe(meldungen.indexOf('raum') !== -1, 'die Seite hört von »raum«');

  r.befehl({ art: 'baue' });
  gleich(ws.gesendet[ws.gesendet.length - 1], { t: 'befehl', befehl: { art: 'baue' } }, 'Befehle gehen als »befehl« raus');
  r.betrete('ROT-2', 'platz7');
  gleich(ws.gesendet[ws.gesendet.length - 1], { t: 'betrete', code: 'ROT-2', platz: 'platz7' }, '»Wieder einsteigen« schickt den Platz mit');

  ws.sag({ t: 'verlassen', grund: '' });
  gleich(r.raum, null, 'nach »verlassen« sitzt man in keinem Raum mehr');
  gleich(vm.runInContext('warImSpielraum', kontext)('neon-waechter', sp), false, 'und der Tab vergisst den Raum');
  r.schliesse();
}

/* ============================================================ */
console.log('\n=== TEST: Verbindung reißt ab ===');
{
  const sp = speicher();
  const r = neuerRaum(sp);
  r.verbinde();
  const ws1 = sockets[sockets.length - 1];
  ws1.oeffne();
  ws1.sag({ t: 'willkommen', du: 'k1', token: 'mein-schluessel' });
  let wieder = 0;
  r.on('wieder', () => wieder++);

  ws1.reisst();
  gleich(r.zustand, 'getrennt', 'reißt die Leitung, steht da »getrennt«');
  const anzahl = sockets.length;
  spule(400);
  gleich(sockets.length, anzahl, 'nicht sofort neu versuchen …');
  spule(200);
  gleich(sockets.length, anzahl + 1, '… sondern nach einer halben Sekunde');
  const ws2 = sockets[sockets.length - 1];
  ws2.oeffne();
  gleich(ws2.gesendet[0].token, 'mein-schluessel', 'beim Wiederverbinden geht der alte Schlüssel mit');
  gleich(wieder, 1, 'die Seite hört »wieder«');

  // Der Server ist ganz weg: immer längere Pausen, höchstens 5 Sekunden
  ws2.reisst();
  const abstaende = [];
  let letzte = welt.uhr;
  for (let i = 0; i < 6; i++) {
    const vorher = sockets.length;
    while (sockets.length === vorher) spule(100);
    abstaende.push(Math.round((welt.uhr - letzte) / 100) / 10);
    letzte = welt.uhr;
    sockets[sockets.length - 1].reisst();
  }
  pruefe(abstaende[1] > abstaende[0] && abstaende[2] > abstaende[1], 'die Pausen werden länger (' + abstaende.join(' s, ') + ' s)');
  pruefe(Math.max.apply(null, abstaende) <= 5.1, 'aber nie länger als 5 Sekunden');

  r.schliesse();
  const nachSchluss = sockets.length;
  spule(20000);
  gleich(sockets.length, nachSchluss, 'nach »schliesse« wird nicht mehr neu verbunden');
  gleich(r.zustand, 'aus', 'der Zustand ist »aus«');
}

/* ============================================================ */
console.log('\n=== TEST: Der Wachhund ===');
{
  const r = neuerRaum();
  r.verbinde();
  const ws = sockets[sockets.length - 1];
  ws.oeffne();
  ws.sag({ t: 'willkommen', du: 'k1', token: 's' });
  spule(10000);
  gleich(ws.zu, false, 'in der Lobby sind 10 Sekunden Stille in Ordnung');
  ws.sag({ t: 'puls' });
  spule(14000);
  gleich(ws.zu, false, 'ein Puls setzt den Wachhund zurück');
  spule(2000);
  gleich(ws.zu, true, 'nach über 15 Sekunden ohne Nachricht wird neu verbunden');

  const ws2 = sockets[sockets.length - 1];
  ws2.oeffne();
  ws2.sag({ t: 'stand', ansicht: {}, ereignisse: [] });
  gleich(r.imSpiel, true, 'kommt ein Spielstand, ist man im Spiel');
  spule(2000);
  gleich(ws2.zu, false, 'im Spiel sind 2 Sekunden Stille noch in Ordnung');
  spule(2000);
  gleich(ws2.zu, true, 'aber nach über 3 Sekunden ohne Spielstand ist die Leitung wohl tot (eingeschlafenes iPad)');
  r.schliesse();
}

/* ============================================================ */
console.log('\n=== TEST: Gepäck (etwas Eigenes mitbringen) ===');
{
  const r = neuerRaum();
  r.setzeGepaeck({ klasse: 'windpfeil' });
  r.verbinde();
  const ws = sockets[sockets.length - 1];
  ws.oeffne();
  gleich([ws.gesendet[0].t, ws.gesendet[0].gepaeck], ['hallo', { klasse: 'windpfeil' }], 'vor dem Verbinden gepackt, reist es mit »hallo«');
  r.setzeGepaeck({ klasse: 'blitzweber' });
  gleich(ws.gesendet[ws.gesendet.length - 1], { t: 'gepaeck', gepaeck: { klasse: 'blitzweber' } }, 'später geht eine Änderung gleich raus');
  ws.reisst();
  spule(20000);
  const ws2 = sockets[sockets.length - 1];
  ws2.oeffne();
  gleich(ws2.gesendet[0].gepaeck, { klasse: 'blitzweber' }, 'nach einem Abriss kommt das neueste Gepäck wieder mit');
  r.schliesse();
  const ohne = neuerRaum();
  ohne.verbinde();
  const ws3 = sockets[sockets.length - 1];
  ws3.oeffne();
  gleich('gepaeck' in ws3.gesendet[0], false, 'Spiele ohne Gepäck schicken auch keins');
  ohne.schliesse();
}

/* ============================================================ */
console.log('\n=== TEST: Ohne WebSocket und mit kaputten Nachrichten ===');
{
  const r = new kontext.Spielraum({ spiel: 'x', version: 1, WebSocket: null, speicher: null, planer: planer });
  r.WS = null;
  r.verbinde();
  gleich(r.zustand, 'getrennt', 'ein Browser ohne WebSocket bleibt freundlich »getrennt«');
  gleich(r.schicke({ t: 'raeume' }), false, 'und schickt nichts');

  const r2 = neuerRaum();
  r2.verbinde();
  const ws = sockets[sockets.length - 1];
  ws.oeffne();
  ws.onmessage({ data: 'kein json' });
  pruefe(true, 'kaputtes JSON vom Server wirft nichts um');
  let version = false;
  r2.on('version', () => { version = true; });
  ws.sag({ t: 'fehler', art: 'version', text: 'neu laden' });
  pruefe(version, 'eine alte Version wird als »version« gemeldet');
  r2.schliesse();
}

console.log('');
if (fehler === 0) {
  console.log('🎉 Alle Spielraum-Tests (Browser-Seite) bestanden!');
} else {
  console.log('💥 ' + fehler + ' Spielraum-Test(s) fehlgeschlagen.');
  process.exit(1);
}
