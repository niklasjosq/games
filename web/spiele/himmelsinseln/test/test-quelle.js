/* Test für alles zwischen Regeln und Bildschirm — ohne Browser:
   Zwischenbilder, Ereignisse zur rechten Zeit, was ein Tippen bedeutet,
   die Quelle fürs Heimnetz und das Merken des Helden. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { levelDateien, pruefer, DATEIEN, REGELN } = require('./lade.js');
const p = pruefer();

const SPIEL = path.join(__dirname, '..');
const GETEILT = path.join(SPIEL, '..', '..', 'shared');

function neuerSpeicher() {
  const daten = new Map();
  return {
    getItem: (k) => (daten.has(k) ? daten.get(k) : null), setItem: (k, v) => { daten.set(k, String(v)); },
    removeItem: (k) => { daten.delete(k); }, key: (i) => [...daten.keys()][i] ?? null, get length() { return daten.size; }
  };
}
const K = vm.createContext({ console: console, localStorage: neuerSpeicher(), document: { addEventListener() {} } });
for (const datei of [path.join(GETEILT, 'speicher.js'), path.join(GETEILT, 'profil.js'), path.join(GETEILT, 'katalog.js')]
  .concat(DATEIEN.map((n) => path.join(REGELN, n)), levelDateien().map((n) => path.join(REGELN, 'level', n)),
          ['quelle.js', 'heldspeicher.js', 'eingabe.js', 'netz.js'].map((n) => path.join(SPIEL, n)))) {
  vm.runInContext(fs.readFileSync(datei, 'utf8'), K, { filename: path.basename(datei) });
}
const lauf = (code) => vm.runInContext(code, K);
const H = lauf('HIMMEL');
const rund = (n) => Math.round(n * 1000) / 1000;
const LEVEL = H.levelNachId('windhafen');
const mia = (held) => ({ id: 'mia', name: 'Mia', avatar: '🦊', held: held || H.neuerHeld('windpfeil') });

/* ============================================================ */
console.log('\n=== TEST: Zwischenbilder ===');
{
  const puffer = K.neuerPuffer();
  p.gleich(K.ansichtBei(puffer, 1), null, 'ohne Ansicht gibt es noch nichts zu malen');
  const bild = (x, o) => ({ zeit: 0, helden: [{ id: 'a', x: x, y: 2, traegt: o ? 'kiste' : undefined }], wesen: [], schuesse: [], beute: [], o: o ? { kiste: [x, 2, 'a'] } : {} });
  K.pufferRein(puffer, 1, bild(4, true), []);
  K.pufferRein(puffer, 1.05, bild(5, true), []);
  const mitte = K.ansichtBei(puffer, 1.025);
  p.gleich(rund(mitte.helden[0].x), 4.5, 'zwischen zwei Ansichten läuft der Held weich');
  p.gleich(rund(mitte.o.kiste[0]), 4.5, 'und was er trägt, läuft mit');
  p.gleich(K.ansichtBei(puffer, 9).helden[0].x, 5, 'nach vorne wird nie geraten');
  p.gleich(K.ansichtBei(puffer, 0).helden[0].x, 4, 'und nach hinten auch nicht');
  K.pufferRein(puffer, 1.1, bild(20), []);
  p.gleich(K.ansichtBei(puffer, 1.075).helden[0].x, 20, 'mit dem Windlift gleitet man nicht quer über den Himmel, man springt');
  for (let i = 0; i < 200; i++) K.pufferRein(puffer, 2 + i, bild(1), []);
  p.pruefe(puffer.bilder.length <= 40, 'der Puffer wächst nicht endlos');
}

/* ============================================================ */
console.log('\n=== TEST: Ereignisse zur rechten Zeit ===');
{
  const puffer = K.neuerPuffer();
  const a = { helden: [], wesen: [], schuesse: [], beute: [], o: {} };
  K.pufferRein(puffer, 1, a, [{ art: 'treffer' }, { art: 'fundstueck', fuer: 'ben' }, { art: 'fundstueck', fuer: 'mia' }]);
  K.pufferRein(puffer, 2, a, [{ art: 'welle' }]);
  p.gleich(K.faelligeEreignisse(puffer, 0.5, 'mia'), [], 'nichts blitzt auf, bevor es zu sehen ist');
  p.gleich(K.faelligeEreignisse(puffer, 1.2, 'mia').map((e) => e.art + (e.fuer || '')), ['treffer', 'fundstueckmia'], 'Funde der anderen meldet nur ihr eigenes Gerät');
  p.gleich(K.faelligeEreignisse(puffer, 3, 'mia').length, 1, 'jedes Ereignis kommt genau einmal');
}

/* ============================================================ */
console.log('\n=== TEST: Allein spielen ===');
{
  const q = new K.QuelleLokal(LEVEL, mia(), 5, { schwierigkeit: 'normal' });
  const start = q.bild().helden[0];
  p.pruefe(start && q.allein && q.verbunden(), 'das erste Bild ist sofort da');
  q.befehl({ art: 'geh', x: start.x + 3, y: start.y });
  for (let i = 0; i < 60; i++) q.weiter(1 / 60);
  const nach = q.bild().helden[0];
  p.pruefe(nach.x - start.x > 1.5, 'nach einer Sekunde ist der Held ein gutes Stück gelaufen (' + rund(nach.x - start.x) + ' Felder)');
  p.pruefe(Math.abs(q.z.zeit - 1) < 0.06, 'eine Sekunde im Browser ist eine Sekunde im Spiel');
  q.setzePause(true);
  const t = q.z.zeit;
  for (let i = 0; i < 60; i++) q.weiter(1 / 60);
  p.gleich(q.z.zeit, t, 'in der Pause steht die Zeit');
  q.setzePause(false);
  q.weiter(60);
  p.pruefe(q.z.zeit - t <= 0.3, 'war der Tab eine Minute weg, wird sie nicht nachgeholt');
  p.gleich(q.befehl({ art: 'quatsch' }).ok, false, 'ein unsinniger Befehl gibt eine Antwort, keinen Absturz');
}

/* ============================================================ */
console.log('\n=== TEST: Was bedeutet dieses Tippen? ===');
{
  const karte = H.baueSperren(H.leseLevel(LEVEL)), z = H.neuesSpiel(LEVEL, [mia()], 5, {});
  const szene = { karte: karte };
  const a = H.ansicht(z), ich = a.helden[0], orla = karte.objekte.find((o) => o.id === 'orla');
  const wo = (x, y) => K.findeZiel(szene, a, 'mia', x, y);
  {
    // Steht eine Kiste doch einmal genau auf jemandem, kommt man trotzdem an sie heran
    const kiste = karte.objekte.find((o) => o.art === 'tragbar'), orla = karte.objekte.find((o) => o.art === 'npc');
    const b = Object.assign({}, a, { o: Object.assign({}, a.o, { [kiste.id]: [orla.x, orla.y, 0] }), helden: [Object.assign({}, a.helden[0], { x: orla.x, y: orla.y + 1, traegt: undefined })], wesen: [] });
    p.gleich([K.findeZiel(szene, b, 'mia', orla.x, orla.y).id, K.dingInDerNaehe(szene, b, 'mia').id], [kiste.id, kiste.id], 'eine Kiste auf einer Person lässt sich wieder aufheben (Finger und ✋)');
  }
  p.gleich(wo(ich.x + 2, ich.y).art, 'geh', 'auf den Boden: hinlaufen');
  p.gleich(wo(orla.x, orla.y - 0.5), { art: 'benutze', id: 'orla' }, 'auf Orlas Mütze: mit ihr reden');
  a.wesen.push({ id: 99, typ: 'wirbelwicht', x: orla.x + 0.3, y: orla.y });
  p.gleich(wo(orla.x + 0.2, orla.y - 0.3), { art: 'angriff', id: 99 }, 'steht ein Wesen davor, geht der Angriff vor');
  p.gleich(K.naechsterFeind(a, 'mia').id, 99, '⚔️ nimmt das nächste Wesen');
  p.gleich(K.naechsterFeind(Object.assign({}, a, { wesen: [] }), 'mia'), null, 'ist keines da, passiert nichts');

  const truhe = karte.objekte.find((o) => o.art === 'truhe');
  p.gleich(wo(truhe.x, truhe.y), { art: 'benutze', id: truhe.id }, 'auf eine Truhe: öffnen');
  a.o[truhe.id] = 1;
  p.gleich(wo(truhe.x, truhe.y).art, 'geh', 'eine leere Truhe ist nur noch Deko');

  ich.x = orla.x - 1; ich.y = orla.y;
  p.gleich(K.dingInDerNaehe(szene, a, 'mia'), { art: 'benutze', id: 'orla', text: 'Reden' }, '✋ zeigt, was in der Nähe geht');
  ich.traegt = 'kiste1';
  p.gleich(K.dingInDerNaehe(szene, a, 'mia').art, 'abstellen', 'mit Kiste in der Hand heißt ✋ »Abstellen«');
  p.gleich(wo(ich.x, ich.y - 0.6).art, 'abstellen', 'und auf sich selbst tippen auch');
  delete ich.traegt;
  ich.ko = 1;
  p.gleich(K.dingInDerNaehe(szene, a, 'mia'), null, 'wer k. o. ist, kann nichts benutzen');
}
{
  const insel = { id: 'x', nr: 99, boden: '.', legende: {}, raster: ['       ', ' ..... ', ' ..... ', '       '] };
  const karte = H.baueSperren(H.leseLevel(insel));
  const z = K.tastenZiel(karte, { x: 3.5, y: 1.5 }, 1, 0);
  p.pruefe(z && z.x > 3.7 && z.y === 1.5, 'Taste D: ein Stück nach rechts');
  p.gleich(K.tastenZiel(karte, { x: 3.5, y: 1.35 }, 0, -1), null, 'gegen die Kante geht es nicht weiter');
  const schraeg = K.tastenZiel(karte, { x: 3.5, y: 1.35 }, 1, -1);
  p.pruefe(schraeg && schraeg.x > 3.7 && schraeg.y === 1.35, 'schräg gegen die Kante rutscht man an ihr entlang');
}

/* ============================================================ */
console.log('\n=== TEST: Die Quelle fürs Heimnetz ===');
{
  const hoerer = {}, geschickt = [];
  const leitung = {
    ich: 'mia', zustand: 'offen',
    on(name, fn) { hoerer[name] = fn; return () => { delete hoerer[name]; }; },
    befehl(b) { geschickt.push(b); return this.zustand === 'offen'; }
  };
  let uhr = 100;
  const q = new K.QuelleNetz(leitung, () => uhr);
  p.gleich(q.bild(), null, 'vor dem ersten Paket gibt es kein Bild');
  const z = H.neuesSpiel(LEVEL, [mia()], 5, {});
  const paket = (mitHeld) => { H.rechne(z); return { ansicht: JSON.parse(JSON.stringify(H.ansicht(z, mitHeld))), ereignisse: H.nimmEreignisse(z) }; };
  hoerer.stand(paket(true));
  p.gleich(q.meinHeld().klasse, 'windpfeil', 'der eigene Held kommt vom Server');
  for (let i = 0; i < 20; i++) { uhr += 0.05; hoerer.stand(paket(false)); }
  p.gleich(q.meinHeld().klasse, 'windpfeil', 'und bleibt da, wenn er mal nicht mitreist');
  const hinterher = q.neueste().zeit - q.malZeit();
  p.pruefe(hinterher > 0.09 && hinterher < 0.13, 'gemalt wird gut 100 ms hinter dem neuesten Paket (' + rund(hinterher) + ' s)');
  uhr += 0.04; hoerer.stand(paket(false)); uhr += 0.06; hoerer.stand(paket(false));
  p.pruefe(q.neueste().zeit - q.malZeit() < 0.16, 'ein verspätetes Paket bringt die Uhr nicht aus dem Takt');
  uhr += 30; hoerer.stand(paket(false));
  p.pruefe(Math.abs(q.neueste().zeit - q.malZeit() - 0.11) < 0.02, 'nach einem langen Schlaf fängt die Uhr neu an');
  leitung.zustand = 'getrennt';
  p.gleich([q.verbunden(), q.befehl({ art: 'geh', x: 1, y: 1 }).ok], [false, false], 'ohne Verbindung sagt der Befehl Bescheid');
  q.beende();
  p.gleich(Object.keys(hoerer), [], 'am Ende hört niemand mehr zu');
}

/* ============================================================ */
console.log('\n=== TEST: Der Held wird gemerkt ===');
{
  p.gleich(lauf('ladeHeld()'), null, 'am Anfang gibt es keinen Helden');
  lauf("speichereHeld(HIMMEL.neuerHeld('tauhueter'))");
  p.gleich([lauf('ladeHeld().klasse'), lauf('localStorage.length')], ['tauhueter', 0], 'ein Gast hat seinen Helden nur, solange die Seite offen ist');

  const emma = lauf('neuesProfil("Emma", "🦊", "1234")').profil;
  lauf(`meldeAn("${emma.id}", "1234")`);
  p.gleich(lauf('ladeHeld()'), null, 'wer sich anmeldet, bekommt nicht den Helden vom Gast');
  lauf("(() => { const h = HIMMEL.neuerHeld('blitzweber'); h.gold = 80; h.ep = HIMMEL.STUFEN[2]; h.nr = 5; speichereHeld(h); })()");
  p.gleich(lauf('[ladeHeld().klasse, ladeHeld().gold]'), ['blitzweber', 80], 'mit Profil liegt er im Speicher');
  p.gleich(lauf('heldSchluessel(heldenProfil())'), 'p.' + emma.id + '.himmelsinseln.held', 'unter dem Schlüssel des Profils (so kommt er auf alle Geräte)');
  p.pruefe(!('stufe' in lauf('ladeHeld()')), 'die Stufe fürs Startbild gehört nicht zum Helden');

  const wenn = (nr, gold) => lauf(`(() => { const h = ladeHeld(); h.nr = ${nr}; h.gold = ${gold}; return speichereHeldWennNeuer(h); })()`);
  p.gleich([wenn(4, 1), lauf('ladeHeld().gold')], [false, 80], 'ein älterer Stand überschreibt keinen neueren');
  p.gleich([wenn(5, 1), lauf('ladeHeld().gold')], [false, 80], 'derselbe auch nicht');
  p.gleich([wenn(6, 95), lauf('ladeHeld().gold')], [true, 95], 'ein neuerer schon');

  const kachel = lauf("KATALOG.find((e) => e.id === 'himmelsinseln')");
  p.gleich(lauf("kachelInfo(KATALOG.find((e) => e.id === 'himmelsinseln'))"), '🧭 Stufe ' + H.stufeVon(H.STUFEN[2]) + ' · 0 von ' + H.LEVEL.length + ' Splittern', 'die Kachel auf der Startseite zeigt ihn');
  p.gleich(kachel.splitter, H.LEVEL.length, 'und die Zahl der Splitter im Katalog stimmt mit den Leveln überein');
}

p.ende();
