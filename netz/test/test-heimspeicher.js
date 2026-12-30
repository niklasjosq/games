/* Test für den Heimspeicher (Profile, Punkte, Lernstand für alle Geräte).
   Ohne Netzwerk: wir rufen die Funktionen direkt auf, mit einer Uhr,
   die wir selbst vorstellen, und einem Ordner im Temp-Verzeichnis. */
const fs = require('fs');
const os = require('os');
const path = require('path');
const HEIM = require(path.join(__dirname, '..', 'heimspeicher.js'));

let fehler = 0;
function pruefe(bedingung, text) {
  if (bedingung) console.log('  ✅ ' + text);
  else { console.log('  ❌ ' + text); fehler++; }
}
function gleich(ist, soll, text) {
  pruefe(JSON.stringify(ist) === JSON.stringify(soll),
         text + '  (ist: ' + JSON.stringify(ist) + ', soll: ' + JSON.stringify(soll) + ')');
}

const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'heimspeicher-'));
let uhr = Date.UTC(2026, 11, 5);
const jetzt = () => uhr;
const EMMA = { id: 'kemma1', name: 'Emma', avatar: '🦊', erstellt: '2026-12-05', pinHash: 'abc123' };

/* ============================================================ */
console.log('\n=== TEST: Schreiben, lesen, wer zuletzt kommt, gewinnt ===');
{
  const h = HEIM.oeffne(path.join(ordner, 'a'), { jetzt });
  const leer = h.stand(0);
  gleich([leer.an, leer.version, leer.voll, leer.aenderungen], [true, 0, true, {}], 'ein neuer Heimspeicher ist leer');

  const a = h.abgleich({ seit: 0, aenderungen: { 'profil.kemma1': EMMA, 'p.kemma1.spiele.nikolaus': { bestwert: 500 } } });
  gleich(a.version, 2, 'zwei Änderungen, zwei Versionen');
  gleich(a.aenderungen['profil.kemma1'], EMMA, 'das Profil kommt so zurück, wie es ist');

  const b = h.abgleich({ seit: 2, aenderungen: { 'p.kemma1.spiele.nikolaus': { bestwert: 700 } } });
  gleich(b.aenderungen, { 'p.kemma1.spiele.nikolaus': { bestwert: 700 } }, 'mit »seit« kommt nur, was neu ist');
  gleich(b.voll, false, 'und nicht alles von vorne');
  gleich(h.stand(0).aenderungen['p.kemma1.spiele.nikolaus'], { bestwert: 700 }, 'wer zuletzt ankommt, gewinnt');
  gleich(h.stand(3, 'falsch').voll, true, 'wer eine fremde Kennung mitbringt, bekommt alles (der Server wurde neu aufgesetzt)');
  gleich(h.stand(99).voll, true, 'wer einen Stand aus der Zukunft hat, auch');
}

/* ============================================================ */
console.log('\n=== TEST: Was nicht hineindarf ===');
{
  const h = HEIM.oeffne(path.join(ordner, 'b'), { jetzt });
  // So, wie es übers Netz kommt (JSON.parse macht aus "__proto__" einen echten Schlüssel)
  const aenderungen = JSON.parse('{"__proto__": 1}');
  Object.assign(aenderungen, {
    'aktivProfil': 'kemma1',                       // gehört dem Gerät
    'neon-waechter.ton': true,                     // auch
    'p.kemma1.x': 'x'.repeat(HEIM.MAX_WERT + 10),  // zu groß
    'profil.kmax1': { id: 'kmax1', name: 'M', pinHash: 'abc123' },   // Name zu kurz
    'profil.kmia1': { id: 'kmia1', name: 'Mia', avatar: '🐼' }       // ohne PIN
  });
  const r = h.abgleich({ aenderungen: aenderungen });
  gleich([r.abgelehnt, Object.keys(r.aenderungen).length], [6, 0], 'Geräte-Einstellungen, zu große Werte und kaputte Profile werden abgelehnt');

  const sauber = h.abgleich({ aenderungen: { 'profil.kben1': { id: 'kfalsch', name: '  <b>Ben</b>  ', avatar: '🐯', pinHash: 'ffff00', extra: 'weg' } } });
  gleich(sauber.aenderungen['profil.kben1'], { id: 'kben1', name: 'bBen/b', avatar: '🐯', erstellt: '', pinHash: 'ffff00' },
         'Profile werden gesäubert: richtige Nummer, keine spitzen Klammern, keine fremden Felder');
  gleich(h.abgleich('kaputt').fehler, 'Unbekannte Anfrage.', 'eine kaputte Anfrage bekommt einen Fehler');
}

/* ============================================================ */
console.log('\n=== TEST: Ein Profil löschen ===');
{
  const h = HEIM.oeffne(path.join(ordner, 'c'), { jetzt });
  h.abgleich({ aenderungen: { 'profil.kemma1': EMMA, 'p.kemma1.spiele.nikolaus': { bestwert: 5 },
                              'p.kemma1.schule.mathe.3.1': { besteNote: 1 } } });
  const vorher = h.stand(0).version;
  const r = h.abgleich({ seit: vorher, aenderungen: { 'profil.kemma1': null } });
  gleich(r.aenderungen, { 'profil.kemma1': null, 'p.kemma1.spiele.nikolaus': null, 'p.kemma1.schule.mathe.3.1': null },
         'mit dem Profil verschwindet alles, was dazugehört — auch was dieses Gerät gar nicht kannte');
  const zurueck = h.abgleich({ seit: r.version, aenderungen: { 'profil.kemma1': EMMA, 'p.kemma1.spiele.nikolaus': { bestwert: 9 } } });
  gleich([zurueck.abgelehnt, Object.keys(zurueck.aenderungen).length], [2, 0],
         'ein Gerät, das noch nichts vom Löschen weiß, holt das Profil nicht zurück');
  gleich(h.stand(0).aenderungen, { 'profil.kemma1': null }, 'alles von vorne: nur die Lösch-Markierung des Profils steht noch da');

  // Nach 60 Tagen verschwinden die Markierungen der Profil-Daten
  uhr += (HEIM.LOESCH_TAGE + 1) * 24 * 3600 * 1000;
  h.abgleich({ aenderungen: { 'profil.kneu1': Object.assign({}, EMMA, { id: 'kneu1', name: 'Neu' }) } });
  gleich(h.stand(vorher + 1).voll, true, 'wer so lange weg war, bekommt einmal alles neu');
}

/* ============================================================ */
console.log('\n=== TEST: Bestenlisten werden nur ergänzt ===');
{
  const h = HEIM.oeffne(path.join(ordner, 'd'), { jetzt });
  const runde = (nr, punkte, name) => ({ spiel: 'nikolaus', eintrag: { nr: nr, name: name || 'Emma', avatar: '🦊', punkte: punkte, datum: '5.12.2026' } });
  h.abgleich({ besten: [runde('aaaa1', 300), runde('aaaa2', 500)] });
  const r = h.abgleich({ besten: [runde('bbbb1', 400, 'Ben'), runde('aaaa1', 300)] });
  gleich(r.aenderungen['bestenliste.nikolaus'].map((e) => e.punkte), [500, 400, 300],
         'zwei Geräte ergänzen dieselbe Liste; doppelt geschickte Runden zählen einmal');
  const viele = [];
  for (let i = 0; i < 15; i++) viele.push(runde('cccc' + i, i));
  h.abgleich({ besten: viele });
  gleich(h.stand(0).aenderungen['bestenliste.nikolaus'].length, HEIM.BESTEN_LAENGE, 'höchstens ' + HEIM.BESTEN_LAENGE + ' Runden pro Spiel');
  const frech = h.abgleich({ besten: [{ spiel: 'nikolaus', eintrag: { nr: 'dddd1', name: '<img src=x onerror=alert(1)>', punkte: 9e9 } },
                                      { spiel: '../etc', eintrag: { nr: 'dddd2', punkte: 1 } },
                                      { spiel: 'quiz', eintrag: { nr: 'x', punkte: 1 } }] });
  gleich(frech.abgelehnt, 3, 'zu viele Punkte, komische Spielnamen und kaputte Nummern werden abgelehnt');
  h.abgleich({ besten: [{ spiel: 'rettet-die-iss', eintrag: { nr: 'eeee1', name: '<b>Lea</b>', punkte: 90, zusatz: 'mittel' } }] });
  gleich(h.stand(0).aenderungen['bestenliste.rettet-die-iss'][0], { nr: 'eeee1', name: 'bLea/b', avatar: '👤', punkte: 90, datum: '', zusatz: 'mittel' },
         'Namen aus dem Quiz werden gesäubert, der Zusatz (die Stufe) bleibt');
}

/* ============================================================ */
console.log('\n=== TEST: Auf der Karte gespeichert ===');
{
  const ort = path.join(ordner, 'e');
  const h = HEIM.oeffne(ort, { jetzt });
  h.abgleich({ aenderungen: { 'profil.kemma1': EMMA } });
  h.schreibeJetzt();
  const wieder = HEIM.oeffne(ort, { jetzt });
  gleich([wieder.kennung(), wieder.stand(0).aenderungen['profil.kemma1']], [h.kennung(), EMMA],
         'nach einem Neustart ist alles noch da — mit derselben Kennung');
  pruefe(!fs.existsSync(h.datei + '.neu'), 'keine halb geschriebene Datei bleibt liegen');

  fs.writeFileSync(h.datei, '{ kaputt');
  const neu = HEIM.oeffne(ort, { jetzt });
  pruefe(neu.kennung() !== h.kennung() && neu.stand(0).version === 0, 'eine kaputte Datei: neu anfangen …');
  pruefe(fs.existsSync(path.join(ort, 'heimspeicher.kaputt.json')), '… und die kaputte zur Seite legen');
}

fs.rmSync(ordner, { recursive: true, force: true });
console.log('');
if (fehler === 0) {
  console.log('🎉 Alle Heimspeicher-Tests bestanden!');
} else {
  console.log('💥 ' + fehler + ' Heimspeicher-Test(s) fehlgeschlagen.');
  process.exit(1);
}
