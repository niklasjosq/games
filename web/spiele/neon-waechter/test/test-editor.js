/* Test für die Karten-Werkstatt von Tower Defence — ohne Browser.
   Malen nach den Regeln (höchstens 2 Portale, genau ein Kern),
   Speichern pro Profil, höchstens 10 Karten, und dass eine selbst
   gemalte Karte wirklich spielbar ist. */
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const ORDNER = path.join(__dirname, '..') + path.sep;
const GETEILT = path.join(__dirname, '..', '..', '..', 'shared') + path.sep;

let fehler = 0;
function pruefe(bedingung, text) {
  if (bedingung) console.log('  ✅ ' + text);
  else { console.log('  ❌ ' + text); fehler++; }
}
function gleich(ist, soll, text) {
  pruefe(JSON.stringify(ist) === JSON.stringify(soll),
         text + '  (ist: ' + JSON.stringify(ist) + ', soll: ' + JSON.stringify(soll) + ')');
}

function neuerSpeicher() {
  const daten = new Map();
  return {
    getItem: (k) => (daten.has(k) ? daten.get(k) : null),
    setItem: (k, v) => { daten.set(k, String(v)); },
    removeItem: (k) => { daten.delete(k); },
    key: (i) => [...daten.keys()][i] ?? null,
    get length() { return daten.size; }
  };
}

const kontext = vm.createContext({
  console: console, Math: Math, JSON: JSON, Date: Date, Object: Object, Array: Array, Number: Number,
  Error: Error, Infinity: Infinity, String: String,
  localStorage: neuerSpeicher(),
  document: { addEventListener: function () {} }   // die Werkstatt-Seite brauchen wir hier nicht
});
for (const datei of [GETEILT + 'speicher.js', GETEILT + 'profil.js', ORDNER + 'karten.js', ORDNER + 'regeln.js', ORDNER + 'editor.js']) {
  vm.runInContext(fs.readFileSync(datei, 'utf8'), kontext, { filename: path.basename(datei) });
}
const lauf = (code) => vm.runInContext(code, kontext);
const K = lauf('NEON_KARTEN');

/* Eine Bahn vom Portal (0,4) über Reihe 4 nach rechts und runter zum Kern (15,5) */
function maleBahn(raster) {
  lauf('var r = ' + JSON.stringify(raster));
  for (let x = 1; x <= 15; x++) lauf(`r = maleFeld(r, ${x}, 4, 'bahn').raster`);
  return lauf('r');
}

/* ============================================================ */
console.log('\n=== TEST: Eine leere Platine ===');
{
  const leer = lauf('leeresRaster()');
  gleich([leer.length, leer[0].length], [10, 16], 'die Platine hat 10 Zeilen mit 16 Feldern');
  gleich([lauf('zaehle(leeresRaster(), "S")'), lauf('zaehle(leeresRaster(), "K")')], [1, 1], 'es gibt schon ein Portal und einen Kern');
  pruefe(K.pruefeKarte(leer).fehler.indexOf('Der Weg vom Start erreicht den Kern nicht.') !== -1,
         'ohne Bahn sagt die Prüfung: der Weg erreicht den Kern nicht');
}

/* ============================================================ */
console.log('\n=== TEST: Malen ===');
{
  const fertig = maleBahn(lauf('leeresRaster()'));
  pruefe(K.pruefeKarte(fertig).ok, 'mit einer Bahn vom Portal zum Kern ist die Karte spielbar');
  gleich(fertig[5][15], 'K', 'der Kern ist noch da');

  lauf('var r2 = maleFeld(leeresRaster(), 3, 8, "start").raster');
  gleich(lauf('zaehle(r2, "S")'), 2, 'ein zweites Portal geht');
  const dritte = lauf('maleFeld(r2, 9, 9, "start")');
  pruefe(dritte.hinweis.indexOf('Höchstens 2') === 0, 'ein drittes Portal nicht — mit freundlichem Hinweis');
  gleich(lauf('zaehle(maleFeld(r2, 9, 9, "start").raster, "S")'), 2, 'und die Karte bleibt, wie sie war');

  lauf('var r3 = maleFeld(leeresRaster(), 7, 7, "kern").raster');
  gleich(lauf('zaehle(r3, "K")'), 1, 'einen zweiten Kern gibt es nicht — der alte zieht um');
  gleich(lauf('r3[7][7]'), 'K', 'der Kern steht jetzt an der neuen Stelle');

  lauf('var r4 = maleFeld(leeresRaster(), 5, 5, "hochhaus").raster');
  gleich(lauf('r4[5][5]'), 'x', 'Hochhäuser kann man malen');
  gleich(lauf('maleFeld(r4, 5, 5, "radierer").raster[5][5]'), '.', 'und wieder wegradieren');
  gleich(lauf('maleFeld(leeresRaster(), 0, 4, "radierer").raster[4][0]'), '.', 'der Radierer nimmt auch Portale weg');
  gleich(lauf('maleFeld(leeresRaster(), 99, 4, "bahn").raster'), lauf('leeresRaster()'), 'außerhalb der Platine passiert nichts');
  gleich(lauf('maleFeld(leeresRaster(), 2, 2, "zauberstab").raster'), lauf('leeresRaster()'), 'unbekannte Werkzeuge malen nicht');
  gleich(lauf('felderZwischen({ x: 1, y: 4 }, { x: 5, y: 4 })'), [{ x: 2, y: 4 }, { x: 3, y: 4 }, { x: 4, y: 4 }, { x: 5, y: 4 }],
         'wer schnell zieht, bekommt trotzdem jedes Feld dazwischen');
  gleich(lauf('felderZwischen({ x: 2, y: 2 }, { x: 2, y: 2 })'), [], 'auf der Stelle gibt es nichts dazwischen');
}

/* ============================================================ */
console.log('\n=== TEST: Speichern ===');
{
  const fertig = maleBahn(lauf('leeresRaster()'));
  const kaputt = lauf('leeresRaster()');
  const nein = lauf(`speichereEigeneKarte('Kaputt', ${JSON.stringify(kaputt)})`);
  pruefe(!nein.ok && nein.fehler.indexOf('noch nicht spielbar') !== -1, 'eine unspielbare Karte wird nicht gespeichert');

  const ja = lauf(`speichereEigeneKarte('  Emmas Rennstrecke für ganz schnelle Glitchies  ', ${JSON.stringify(fertig)})`);
  pruefe(ja.ok, 'eine spielbare Karte wird gespeichert');
  gleich(ja.karte.name, 'Emmas Rennstrecke fü', 'der Name wird auf 20 Zeichen gekürzt');
  gleich(lauf('eigeneKarten().length'), 1, 'sie steht in der Liste');

  const nochmal = lauf(`speichereEigeneKarte('Rennstrecke', ${JSON.stringify(fertig)}, '${ja.karte.nr}')`);
  gleich([nochmal.karte.nr, lauf('eigeneKarten().length')], [ja.karte.nr, 1], 'mit derselben Nummer wird die Karte überschrieben, nicht verdoppelt');
  gleich(lauf(`eigeneKarte('${ja.karte.nr}').name`), 'Rennstrecke', 'mit dem neuen Namen');
  gleich(lauf(`speichereEigeneKarte('', ${JSON.stringify(fertig)}).karte.name`), 'Meine Karte', 'ohne Namen heißt sie »Meine Karte«');

  for (let i = 0; i < 12; i++) lauf(`speichereEigeneKarte('K${i}', ${JSON.stringify(fertig)})`);
  gleich(lauf('eigeneKarten().length'), 10, 'höchstens 10 eigene Karten');
  pruefe(lauf(`speichereEigeneKarte('Elf', ${JSON.stringify(fertig)})`).fehler.indexOf('Lösche erst eine') !== -1,
         'die elfte bekommt eine freundliche Absage');
  lauf(`loescheEigeneKarte('${ja.karte.nr}')`);
  gleich([lauf('eigeneKarten().length'), lauf(`eigeneKarte('${ja.karte.nr}')`)], [9, null], 'löschen geht');

  // Jedes Profil hat seine eigenen Karten
  lauf('var emma = neuesProfil("Emma", "🦊", "1234"); meldeAn(emma.profil.id, "1234");');
  gleich(lauf('eigeneKarten().length'), 0, 'Emma sieht nicht die Karten vom Gast');
  lauf(`speichereEigeneKarte('Emmas', ${JSON.stringify(fertig)})`);
  gleich(lauf('eigeneKarten().length'), 1, 'sondern nur ihre eigenen');
  lauf('meldeAb()');
  gleich(lauf('eigeneKarten().length'), 9, 'der Gast hat seine wieder');

  // Jemand bastelt im Speicher herum: kaputte Einträge fallen raus
  lauf(`schreibeSpeicher(kartenSchluessel(), [{ nr: 'x', name: 'Böse', raster: ['S#K'] }, null, 42])`);
  gleich(lauf('eigeneKarten().length'), 0, 'kaputte Einträge im Speicher werden ignoriert');
}

/* ============================================================ */
console.log('\n=== TEST: Eine eigene Karte spielen ===');
{
  const fertig = maleBahn(lauf('leeresRaster()'));
  lauf(`var spielkarte = spielkarteAusEigener({ name: 'Probe', raster: ${JSON.stringify(fertig)} })`);
  gleich(lauf('spielkarte.id'), 'eigene', 'eine eigene Karte heißt für die Regeln »eigene«');
  lauf('var z = NEON_REGELN.neueRunde(spielkarte, [{ id: "k", name: "Kind", avatar: "🦊" }], 1)');
  gleich(lauf('z.status'), 'aufbau', 'die Regeln starten damit eine Runde');
  lauf('NEON_REGELN.befehl(z, "k", { art: "bereit" }); for (let i = 0; i < 200; i++) NEON_REGELN.rechne(z, NEON_REGELN.SCHRITT);');
  pruefe(lauf('z.glitchies.length') > 0, 'und Glitchies laufen auf der selbst gemalten Bahn');
}

/* ============================================================ */
console.log('\n=== TEST: Eigene Karten in der Burg ===');
{
  const fertig = maleBahn(lauf('leeresRaster()'));
  lauf('var r5 = maleFeld(leeresRaster(), 3, 8, "start").raster');
  pruefe(lauf('maleFeld(r5, 9, 9, "start", "burg").hinweis').indexOf('Höchstens 2 Höhlen') === 0, 'in der Burg heißt es »Höchstens 2 Höhlen«');
  const burg = lauf(`speichereEigeneKarte('Burgweg', ${JSON.stringify(fertig)}, null, 'burg')`);
  gleich([burg.ok, burg.karte.welt], [true, 'burg'], 'eine Karte merkt sich, dass sie in der Burg liegt');
  const wieder = lauf(`speichereEigeneKarte('Burgweg 2', ${JSON.stringify(fertig)}, '${burg.karte.nr}')`);
  gleich(wieder.karte.welt, 'burg', 'beim Überschreiben ohne Angabe bleibt sie in der Burg');
  // Eine alte Karte (vor der Burg gespeichert) hat keine Welt — sie liegt in Neon
  lauf(`var alle = leseSpeicher(kartenSchluessel(), []); alle.push({ nr: 'alt1', name: 'Alt', raster: ${JSON.stringify(fertig)} });
        schreibeSpeicher(kartenSchluessel(), alle);`);
  gleich(lauf("NEON_KARTEN.weltVon(eigeneKarte('alt1'))"), 'neon', 'eine alte Karte ohne Welt liegt in Neon');
  lauf(`var burgKarte = spielkarteAusEigener(eigeneKarte('${burg.karte.nr}'))`);
  gleich([lauf('burgKarte.welt'), lauf('burgKarte.wellen')], ['burg', 'burg'], 'gespielt wird sie mit Burg-Wellen');
  lauf('var zb = NEON_REGELN.neueRunde(burgKarte, [{ id: "k", name: "Kind", avatar: "🦊" }], 1)');
  lauf('NEON_REGELN.befehl(zb, "k", { art: "bereit" }); for (let i = 0; i < 40; i++) NEON_REGELN.rechne(zb, NEON_REGELN.SCHRITT);');
  gleich(lauf('zb.glitchies.map(g => g.typ)').filter(function (t, i, a) { return a.indexOf(t) === i; }), ['kobold'],
         'und auf der selbst gemalten Burg-Karte laufen Kobolde');
  gleich(lauf(`spielkarteAusEigener(eigeneKarte('alt1')).wellen`), 'normal', 'die alte Karte spielt mit den Neon-Wellen');
}

console.log('');
if (fehler === 0) {
  console.log('🎉 Alle Werkstatt-Tests bestanden!');
} else {
  console.log('💥 ' + fehler + ' Werkstatt-Test(s) fehlgeschlagen.');
  process.exit(1);
}
