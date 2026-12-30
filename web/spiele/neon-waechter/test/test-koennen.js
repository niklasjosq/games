/* Test für das Gedächtnis des Glitch-Pegels (koennen.js) — ohne Browser.
   Jedes Profil merkt sich pro Karte, mit welchem Pegel es nächstes Mal
   anfängt: nach einem Sieg 1 unter dem End-Pegel, nach einer
   Niederlage 2 unter dem Start-Pegel. Gäste und eigene Karten: immer 0. */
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
  localStorage: neuerSpeicher()
});
for (const datei of [GETEILT + 'speicher.js', GETEILT + 'profil.js', ORDNER + 'karten.js', ORDNER + 'regeln.js', ORDNER + 'koennen.js']) {
  vm.runInContext(fs.readFileSync(datei, 'utf8'), kontext, { filename: path.basename(datei) });
}
const lauf = (code) => vm.runInContext(code, kontext);
const MAX = lauf('NEON_REGELN.PEGEL_MAX');

/* ============================================================ */
console.log('\n=== TEST: Die Regel ===');
{
  gleich(lauf('naechsterStartPegel(3, { gewonnen: true, pegel: 6 })'), 5, 'gewonnen mit Pegel 6 am Ende → nächstes Mal Start bei 5');
  gleich(lauf('naechsterStartPegel(0, { gewonnen: true, pegel: 10 })'), 3,
         'aber höchstens 3 Stufen höher als beim letzten Start (von 0 auf 3, nicht gleich auf 9)');
  gleich(lauf('naechsterStartPegel(5, { gewonnen: false, pegel: 7 })'), 3, 'verloren nach Start bei 5 → nächstes Mal 3 (egal, wie hoch es zwischendurch war)');
  gleich(lauf('naechsterStartPegel(1, { gewonnen: false, pegel: 0 })'), 0, 'nie unter 0');
  gleich(lauf('naechsterStartPegel(9, { gewonnen: true, pegel: 999 })'), MAX, 'nie über ' + MAX);
  gleich(lauf('naechsterStartPegel(0, { gewonnen: true, pegel: 0 })'), 0, 'gewonnen bei Pegel 0 → bleibt 0');
  gleich(lauf('naechsterStartPegel(3, null)'), 3, 'ohne Ergebnis bleibt es, wie es war');
}

/* ============================================================ */
console.log('\n=== TEST: Gäste merken sich nichts ===');
{
  gleich(lauf('startPegelFuer("platine")'), 0, 'ein Gast fängt bei 0 an');
  gleich(lauf('merkePegel("platine", 0, { gewonnen: true, pegel: 8 })'), null, 'für Gäste wird nichts gemerkt');
  gleich(lauf('startPegelFuer("platine")'), 0, 'und es bleibt bei 0');
}

/* ============================================================ */
console.log('\n=== TEST: Ein Profil merkt sich seinen Pegel pro Karte ===');
{
  lauf('var emma = neuesProfil("Emma", "🦊", "1234").profil; meldeAn(emma.id, "1234");');
  gleich(lauf('startPegelFuer("platine")'), 0, 'auf einer neuen Karte fängt Emma bei 0 an');
  gleich(lauf('merkePegel("platine", 2, { gewonnen: true, pegel: 5 })'), 4, 'nach einem Sieg mit Pegel 5 wird 4 gemerkt');
  gleich(lauf('startPegelFuer("platine")'), 4, 'nächstes Mal startet Emma auf der Platine bei 4');
  gleich(lauf('startPegelFuer("turbo")'), 0, 'auf einer anderen Karte aber noch bei 0');
  gleich(lauf('merkePegel("dorfweg", 0, { gewonnen: true, pegel: 4 })'), 3, 'auch auf Burg-Karten merkt sich das Spiel den Pegel');
  gleich([lauf('startPegelFuer("dorfweg")'), lauf('startPegelFuer("platine")')], [3, 4], 'jede Karte für sich, egal in welcher Welt');
  gleich(lauf('merkePegel("platine", 4, { gewonnen: false, pegel: 6 })'), 2, 'verliert sie dann, geht es auf 2 runter');

  gleich(lauf('merkePegel("eigene", 0, { gewonnen: true, pegel: 9 })'), null, 'für selbst gemalte Karten wird nichts gemerkt');
  gleich(lauf('startPegelFuer("eigene")'), 0, 'die fangen immer bei 0 an');
  gleich(lauf('startPegelFuer("gibtsnicht")'), 0, 'unbekannte Karten auch');

  lauf('var ben = neuesProfil("Ben", "🐼", "5678").profil; meldeAn(ben.id, "5678");');
  gleich(lauf('startPegelFuer("platine")'), 0, 'Ben hat sein eigenes Gedächtnis');
  lauf('meldeAn(emma.id, "1234")');
  gleich(lauf('startPegelFuer("platine")'), 2, 'und Emma hat ihres behalten');

  // Jemand bastelt im Speicher herum
  lauf('schreibeSpeicher(koennenSchluessel(), { platine: "viel", turbo: 99, __proto__: 3, gibtsnicht: 4 })');
  gleich([lauf('startPegelFuer("platine")'), lauf('startPegelFuer("turbo")')], [0, MAX],
         'kaputte Einträge zählen als 0, zu große werden auf ' + MAX + ' gekürzt');
  lauf('schreibeSpeicher(koennenSchluessel(), [1, 2, 3])');
  gleich(lauf('startPegelFuer("turbo")'), 0, 'eine Liste statt einer Tabelle wird ignoriert');
  gleich(lauf('merkePegel("turbo", 0, { gewonnen: true, pegel: 3 })'), 2, 'und danach wird wieder sauber gemerkt');
  gleich(lauf('Object.keys(leseSpeicher(koennenSchluessel(), {}))'), ['turbo'], 'nur eingebaute Karten landen im Speicher');

  // Wird das Profil gelöscht, ist das Gedächtnis mit weg
  lauf('loescheProfil(emma.id); meldeAn(ben.id, "5678");');
  gleich(lauf('leseSpeicher("p." + emma.id + ".neon-waechter.pegel", null)'), null, 'wird ein Profil gelöscht, ist sein Pegel-Gedächtnis mit weg');
}

console.log('');
if (fehler === 0) {
  console.log('🎉 Alle Gedächtnis-Tests bestanden!');
} else {
  console.log('💥 ' + fehler + ' Gedächtnis-Test(s) fehlgeschlagen.');
  process.exit(1);
}
