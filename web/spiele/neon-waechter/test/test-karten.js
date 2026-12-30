/* Test für die Karten von Tower Defence (Neon- und Burg-Wächter) —
   läuft ohne Browser. Prüft, dass jede eingebaute Karte gültig ist,
   dass die Wege stimmen, dass kaputte Karten freundlich abgelehnt
   werden und dass jede Welt alles hat, was sie braucht. */
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const ORDNER = path.join(__dirname, '..') + path.sep;

/* ---------------- Test-Helfer ---------------- */
let fehler = 0;
function pruefe(bedingung, text) {
  if (bedingung) console.log('  ✅ ' + text);
  else { console.log('  ❌ ' + text); fehler++; }
}
function gleich(ist, soll, text) {
  pruefe(JSON.stringify(ist) === JSON.stringify(soll),
         text + '  (ist: ' + JSON.stringify(ist) + ', soll: ' + JSON.stringify(soll) + ')');
}

const kontext = vm.createContext({ console: console, Math: Math, Object: Object, Array: Array, Number: Number, Error: Error });
vm.runInContext(fs.readFileSync(ORDNER + 'karten.js', 'utf8'), kontext, { filename: 'karten.js' });
const K = kontext.NEON_KARTEN;

/* Eine Karte aus einer eingebauten machen und ein Feld ändern */
function mitFeld(raster, x, y, zeichen) {
  const neu = raster.slice();
  neu[y] = neu[y].slice(0, x) + zeichen + neu[y].slice(x + 1);
  return neu;
}

/* ============================================================ */
console.log('\n=== TEST: Die eingebauten Karten ===');
pruefe(K.KARTEN.length >= 1, 'es gibt mindestens eine Karte');
for (const karte of K.KARTEN) {
  const p = K.pruefeKarte(karte.raster, karte.welt);
  pruefe(p.ok, 'Karte "' + karte.name + '" ist gültig' + (p.ok ? '' : ': ' + p.fehler.join(' ')));
  pruefe(K.istWelt(karte.welt), 'Karte "' + karte.name + '" liegt in einer Welt (' + karte.welt + ')');
  pruefe(!!K.WELLEN[karte.wellen], 'Karte "' + karte.name + '" hat einen Wellenplan');
  gleich(K.wellenWelt(karte.wellen), karte.welt, 'Karte "' + karte.name + '": der Wellenplan schickt Wesen aus derselben Welt');
  pruefe([10, 12, 15].indexOf(K.WELLEN[karte.wellen].length) !== -1, 'Karte "' + karte.name + '" hat 10, 12 oder 15 Wellen');
  if (karte.schwierigkeit === 'meister') gleich(K.WELLEN[karte.wellen].length, 15, 'Meister-Karte "' + karte.name + '" hat 15 Wellen');
  pruefe(K.SCHWIERIGKEITEN.indexOf(karte.schwierigkeit) !== -1, 'Karte "' + karte.name + '" ist ' + karte.schwierigkeit);
  pruefe(typeof karte.thema === 'string' && karte.thema.length > 0, 'Karte "' + karte.name + '" hat eigene Farben (' + karte.thema + ')');
  pruefe(karte.raster.every(function (z) { return z.length === K.SPALTEN; }), 'alle Zeilen sind 16 Felder breit');
}
pruefe(K.karteNachId('platine') !== null, 'die Platine findet man über ihren Namen');
gleich(new Set(K.KARTEN.map(function (k) { return k.id; })).size, K.KARTEN.length, 'jede Karte hat einen eigenen Namen');
for (const welt of K.WELT_REIHENFOLGE) {
  const karten = K.kartenDerWelt(welt);
  for (const stufe of K.SCHWIERIGKEITEN) {
    pruefe(karten.filter(function (k) { return k.schwierigkeit === stufe; }).length >= 2,
           K.WELTEN[welt].name + ': es gibt mindestens zwei Karten für »' + stufe + '«');
  }
  const reihe = karten.map(function (k) { return K.SCHWIERIGKEITEN.indexOf(k.schwierigkeit); });
  pruefe(reihe.every(function (r, i) { return i === 0 || reihe[i - 1] <= r; }), K.WELTEN[welt].name + ': die Karten sind von leicht nach profi sortiert');
}
gleich(K.KARTEN.map(function (k) { return k.welt; }).filter(function (w, i, a) { return i === 0 || a[i - 1] !== w; }), ['neon', 'burg'],
       'erst kommen alle Neon-Karten, dann alle Burg-Karten');
{
  const laengste = Math.max.apply(null, K.KARTEN.map(function (k) { return Math.max.apply(null, K.findeWege(k.raster).wege.map(function (w) { return w.laenge; })); }));
  pruefe(laengste >= 70, 'es gibt richtig lange Bahnen (die längste hat ' + laengste + ' Felder)');
}
gleich(new Set(K.KARTEN.map(function (k) { return k.thema; })).size, K.KARTEN.length, 'jede Karte leuchtet in anderen Farben');

/* Läuft jeder Glitchie wirklich die gemalte Bahn? Ein Wegfeld, das kein
   Weg benutzt, hieße: irgendwo gibt es eine Abkürzung (zwei Bahnstücke
   liegen nebeneinander) — dann wäre die Karte kürzer, als sie aussieht. */
for (const karte of K.KARTEN) {
  const benutzt = {};
  for (const w of K.findeWege(karte.raster).wege) for (const p of w.punkte) benutzt[(p.x - 0.5) + ',' + (p.y - 0.5)] = true;
  let frei = 0;
  for (let y = 0; y < K.ZEILEN; y++) {
    for (let x = 0; x < K.SPALTEN; x++) if (K.istWeg(karte.raster[y][x]) && !benutzt[x + ',' + y]) frei++;
  }
  gleich(frei, 0, 'auf "' + karte.name + '" laufen die Glitchies jedes Bahnfeld ab (keine Abkürzung)');
}
gleich(K.karteNachId('gibtsnicht'), null, 'eine unbekannte Karte gibt null');
gleich([K.weltVon({}), K.weltVon(null), K.weltVon({ welt: 'burg' }), K.weltVon({ welt: 'mond' }), K.weltVon({ welt: 'constructor' })],
       ['neon', 'neon', 'burg', 'neon', 'neon'], 'Karten ohne (gültige) Welt liegen in Neon');

/* ============================================================ */
console.log('\n=== TEST: Wege finden ===');
{
  const platine = K.karteNachId('platine');
  const w = K.findeWege(platine.raster);
  gleich(w.wege.length, 1, 'die Platine hat genau einen Weg');
  gleich(w.wege[0].punkte[0], { x: 0.5, y: 1.5 }, 'der Weg beginnt in der Mitte des Start-Feldes');
  gleich(w.wege[0].punkte[w.wege[0].punkte.length - 1], { x: 14.5, y: 9.5 }, 'und endet im Kern');
  gleich(w.wege[0].laenge, 30, 'der Weg ist 30 Felder lang');

  // Jeder Schritt ist genau ein Feld weit — darauf verlässt sich punktAufWeg
  let alleEinFeld = true;
  for (let i = 1; i < w.wege[0].punkte.length; i++) {
    const a = w.wege[0].punkte[i - 1], b = w.wege[0].punkte[i];
    if (Math.abs(a.x - b.x) + Math.abs(a.y - b.y) !== 1) alleEinFeld = false;
  }
  pruefe(alleEinFeld, 'jeder Schritt auf dem Weg ist genau ein Feld');

  gleich(K.punktAufWeg(w.wege[0], 0), { x: 0.5, y: 1.5 }, 'bei s=0 steht man am Start');
  gleich(K.punktAufWeg(w.wege[0], 2.5), { x: 3, y: 1.5 }, 'bei s=2,5 steht man zwischen zwei Feldern');
  gleich(K.punktAufWeg(w.wege[0], 999), { x: 14.5, y: 9.5 }, 'weiter als der Weg geht es nicht');
  gleich(K.punktAufWeg(w.wege[0], -3), { x: 0.5, y: 1.5 }, 'und auch nicht hinter den Start');
}

/* Zwei Starts, die zusammenlaufen */
{
  const raster = [
    '..S.............',
    '..#.............',
    '..#....######...',
    '..#....#....#...',
    '..######....#...',
    '..#.........#...',
    '..#.........#...',
    '..#.........###K',
    '..#.............',
    '..S.............'
  ];
  const p = K.pruefeKarte(raster);
  pruefe(p.ok, 'eine Karte mit zwei Starts, die zusammenlaufen, ist gültig');
  gleich(p.wege.wege.length, 2, 'sie hat zwei Wege');
  const ende0 = p.wege.wege[0].punkte.slice(-3);
  const ende1 = p.wege.wege[1].punkte.slice(-3);
  gleich(ende0, ende1, 'beide Wege enden auf denselben Feldern');
}

/* ============================================================ */
console.log('\n=== TEST: Kaputte Karten ===');
{
  const gut = K.karteNachId('platine').raster;

  const ohneKern = mitFeld(gut, 14, 9, '#');
  pruefe(K.pruefeKarte(ohneKern).fehler.indexOf('Es fehlt der Beat-Kern.') !== -1, 'ohne Kern: "Es fehlt der Beat-Kern."');

  const ohneStart = mitFeld(gut, 0, 1, '.');
  pruefe(K.pruefeKarte(ohneStart).fehler.indexOf('Es fehlt ein Start-Portal.') !== -1, 'ohne Start: "Es fehlt ein Start-Portal."');

  const unterbrochen = mitFeld(gut, 5, 4, '.');
  pruefe(K.pruefeKarte(unterbrochen).fehler.indexOf('Der Weg vom Start erreicht den Kern nicht.') !== -1,
         'unterbrochener Weg: "Der Weg vom Start erreicht den Kern nicht."');

  let breit = mitFeld(gut, 6, 2, '#');
  breit = mitFeld(breit, 6, 1, '#');
  pruefe(K.pruefeKarte(breit).fehler.some(function (f) { return f.indexOf('zu breit') !== -1; }),
         'ein 2×2-Wegblock: "Der Weg ist zu breit"');

  const kurz = [
    '................',
    '................',
    '................',
    'S#####K.........',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................'
  ];
  pruefe(K.pruefeKarte(kurz).fehler.some(function (f) { return f.indexOf('zu kurz') !== -1; }),
         'ein kurzer Weg: "Der Weg ist zu kurz"');

  const lose = mitFeld(gut, 11, 6, '#');
  pruefe(K.pruefeKarte(lose).fehler.indexOf('Ein Wegstück hängt nirgends dran.') !== -1,
         'ein loses Wegstück wird gefunden');

  gleich(K.pruefeKarte(ohneKern, 'burg').fehler.indexOf('Es fehlt der Kronschatz.') !== -1, true,
         'in der Burg heißt es: "Es fehlt der Kronschatz."');
  gleich(K.pruefeKarte(ohneStart, 'burg').fehler.indexOf('Es fehlt eine Höhle.') !== -1, true, '… und "Es fehlt eine Höhle."');
  gleich(K.pruefeKarte(ohneKern, 'mond').fehler.indexOf('Es fehlt der Beat-Kern.') !== -1, true, 'eine unbekannte Welt spricht Neon');

  const komisch = mitFeld(gut, 3, 3, '?');
  pruefe(!K.pruefeKarte(komisch).ok, 'ein unbekanntes Zeichen macht die Karte ungültig');

  gleich(K.pruefeKarte(['abc']).ok, false, 'falsche Größe wird abgelehnt');
  gleich(K.pruefeKarte(null).ok, false, 'gar keine Karte wird abgelehnt');
  gleich(K.pruefeKarte('S#K').ok, false, 'ein Text statt einer Karte wird abgelehnt');
}

/* ============================================================ */
console.log('\n=== TEST: Alles ist eingefroren ===');
pruefe(Object.isFrozen(K), 'NEON_KARTEN selbst ist eingefroren');
pruefe(Object.isFrozen(K.TUERME.laser.stufen[0]), 'die Turm-Werte sind eingefroren');
pruefe(Object.isFrozen(K.KARTEN[0].raster), 'die Karten sind eingefroren');
pruefe(Object.isFrozen(K.WELLEN.normal[0][0]), 'die Wellen sind eingefroren');
pruefe(Object.isFrozen(K.WELTEN.burg.tuerme), 'die Welten sind eingefroren');
gleich(K.WELTEN.neon.tuerme, ['laser', 'bass', 'blitz', 'disco', 'konfetti', 'antenne', 'prisma', 'blase', 'spuler',
                              'scheinwerfer', 'akku'], 'Neon hat elf Türme');
gleich(K.WELTEN.burg.tuerme.length, 11, 'Burg hat auch elf Türme');
gleich(Object.keys(K.TUERME).sort(), K.WELTEN.neon.tuerme.concat(K.WELTEN.burg.tuerme).sort(),
       'jeder Turm steht in der Bauleiste genau einer Welt');
for (const welt of K.WELT_REIHENFOLGE) {
  const W = K.WELTEN[welt];
  gleich(W.tuerme.map(function (id) { return K.TUERME[id].art; }).sort(), K.ARTEN.slice().sort(),
         W.name + ': für jede Art gibt es genau einen Turm');
  for (const id of W.tuerme) {
    const t = K.TUERME[id];
    gleich(t.welt, welt, t.name + ' gehört zu ' + W.name);
    gleich(t.kosten.length, t.stufen.length, t.name + ': für jede Stufe gibt es einen Preis');
    pruefe(t.stufen.every(function (w) { return t.art === 'ertrag' ? w.ertrag > 0 : w.reichweite > 0; }),
           t.name + (t.art === 'ertrag' ? ': bringt auf jeder Stufe ' + W.worte.geld : ': hat auf jeder Stufe eine Reichweite'));
    pruefe(Array.isArray(t.gut) && Array.isArray(t.schwach) &&
           t.gut.concat(t.schwach).every(function (g) { return W.wesen.indexOf(g) !== -1; }),
           t.name + ': »gut gegen« und »schwach gegen« nennen nur ' + W.worte.wesenMehr + ' aus ' + W.name);
    pruefe(t.gut.every(function (g) { return t.schwach.indexOf(g) === -1; }), t.name + ': nichts ist gleichzeitig gut und schwach');
  }
  // Dieselbe Art hat in beiden Welten dieselben Grenzen (nur am Boden, nicht gegen den Boss, kämpft nicht)
  for (const art of K.ARTEN) {
    const n = K.TUERME[K.turmFuerArt('neon', art)], b = K.TUERME[K.turmFuerArt(welt, art)];
    gleich([!!b.boden, !!b.nichtBoss, b.kaempft !== false], [!!n.boden, !!n.nichtBoss, n.kaempft !== false],
           b.name + ' hat dieselben Grenzen wie ' + n.name);
  }
}
pruefe(K.GLITCHIES.robo.panzer > 0 && K.GLITCHIES.ritter.panzer > 0, 'Robo und Blechritter tragen Blech');

/* ============================================================ */
console.log('\n=== TEST: Wesen und wer gegen wen hilft ===');
for (const welt of K.WELT_REIHENFOLGE) {
  const W = K.WELTEN[welt];
  const kleine = W.wesen.map(function (g) { return K.GLITCHIES[g].teiltSich; }).filter(Boolean);
  gleich(Object.keys(K.GLITCHIES).filter(function (g) { return K.GLITCHIES[g].welt === welt; }).sort(),
         W.wesen.concat(kleine).sort(), W.name + ': jedes Wesen steht im Lexikon (die kleinen gehören zum großen)');
  for (const typ of W.wesen.concat(kleine)) {
    pruefe(typeof K.GLITCHIES[typ].text === 'string' && K.GLITCHIES[typ].text.length > 10, K.GLITCHIES[typ].name + ' hat eine kurze Erklärung');
  }
  for (const typ of W.wesen) {
    const helfer = W.tuerme.filter(function (t) { return K.wirkung(t, typ) === 'gut'; });
    pruefe(W.einfach.indexOf(typ) !== -1 || helfer.length >= 1,
           'gegen ' + K.GLITCHIES[typ].name + ' hilft mindestens ein Turm besonders gut (' + helfer.join(', ') + ')');
  }
  pruefe(W.einfach.every(function (g) { return K.GLITCHIES[g] && K.GLITCHIES[g].welt === welt; }), W.name + ': die »einfachen« Wesen gibt es');
  pruefe(K.WELLEN[W.wellen] && K.wellenWelt(W.wellen) === welt, W.name + ': eigene Karten bekommen einen Wellenplan dieser Welt');
  pruefe(['geld', 'geldSymbol', 'wesen', 'wesenMehr', 'besiegt', 'kern', 'start', 'starts', 'pegel'].every(function (w) {
    return typeof W.worte[w] === 'string' && W.worte[w].length > 0;
  }), W.name + ': hat alle Wörter');
}
for (const name of Object.keys(K.WELLEN)) {
  const welten = new Set();
  for (const welle of K.WELLEN[name]) for (const g of welle) welten.add(K.GLITCHIES[g.typ] ? K.GLITCHIES[g.typ].welt : '?');
  gleich([...welten], [K.wellenWelt(name)], 'der Wellenplan »' + name + '« schickt nur Wesen aus einer Welt');
  pruefe([10, 12, 15].indexOf(K.WELLEN[name].length) !== -1, 'der Wellenplan »' + name + '« hat 10, 12 oder 15 Wellen');
}
gleich([K.wirkung('eis', 'flederich'), K.wirkung('kanone', 'flederich')], ['nicht', 'nicht'],
       'Eisturm und Kanonenturm treffen keine Fliegenden');
gleich(K.wirkung('netzwerfer', 'koenig'), 'nicht', 'den Koboldkönig fängt kein Netz');
gleich([K.wirkung('leuchtfeuer', 'schleicher'), K.wirkung('leuchtfeuer', 'kobold'), K.wirkung('mine', 'kobold')],
       ['gut', 'licht', 'keine'], 'das Leuchtfeuer hilft allen, die Goldmine kämpft nicht');
gleich([K.turmFuerArt('burg', 'schuss'), K.turmFuerArt('neon', 'schuss'), K.turmFuerArt('mond', 'schuss')], ['bogen', 'laser', null],
       'zu jeder Art findet man den Turm einer Welt');
gleich([K.wirkung('bass', 'flatterling'), K.wirkung('konfetti', 'flatterling')], ['nicht', 'nicht'],
       'Bass-Box und Konfetti-Kanone treffen keine Fliegenden');
gleich(K.wirkung('blase', 'mega'), 'nicht', 'den Mega-Glitch fängt keine Seifenblase');
gleich([K.wirkung('scheinwerfer', 'tarni'), K.wirkung('scheinwerfer', 'pixel')], ['gut', 'licht'],
       'der Scheinwerfer ist gut gegen Tarnis und hilft gegen alle anderen');
gleich(K.wirkung('laser', 'tarni'), 'schwach', 'Getarnte sind für normale Türme schwer');
gleich(K.wirkung('akku', 'mega'), 'keine', 'die Akku-Station kämpft gar nicht');
{
  // Meister: in beiden Welten gleich schwer — jede Welle hat dieselben Gruppen, nur mit Rabauken
  const n = K.WELLEN.meister, b = K.WELLEN.burgMeister;
  pruefe(n.length === b.length && n.every(function (welle, i) {
    return welle.length === b[i].length && welle.every(function (g, j) { return g.anzahl === b[i][j].anzahl && g.abstand === b[i][j].abstand; });
  }), 'Burg-Meister und Neon-Meister sind gleich lang und gleich dicht');
  gleich(n[14].filter(function (g) { return g.typ === 'mega'; }).length, 3, 'in der letzten Meister-Welle kommen drei Mega-Glitches');
}
gleich(K.wirkung('laser', 'pixel'), 'normal', 'ein Laser gegen einen Pixel ist ganz normal');

/* ============================================================ */
console.log('');
if (fehler === 0) {
  console.log('🎉 Alle Karten-Tests bestanden!');
} else {
  console.log('💥 ' + fehler + ' Karten-Test(s) fehlgeschlagen.');
  process.exit(1);
}
