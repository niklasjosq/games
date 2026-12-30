/* Test für die Ruhmeshalle des Heimservers — schreibt in einen
   Ordner unter /tmp, nie in netz/daten/. */
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const ruhmeshalle = require(path.join(__dirname, '..', 'ruhmeshalle.js'));
const { baueServer } = require(path.join(__dirname, '..', 'server.js'));
const NEON = require(path.join(__dirname, '..', 'schiedsrichter', 'neon-waechter.js'));

let fehler = 0;
function pruefe(bedingung, text) {
  if (bedingung) console.log('  ✅ ' + text);
  else { console.log('  ❌ ' + text); fehler++; }
}
function gleich(ist, soll, text) {
  pruefe(JSON.stringify(ist) === JSON.stringify(soll),
         text + '  (ist: ' + JSON.stringify(ist) + ', soll: ' + JSON.stringify(soll) + ')');
}

const ORDNER = fs.mkdtempSync(path.join(os.tmpdir(), 'ruhmeshalle-test-'));
const team = [{ name: 'Emma', avatar: '🦊' }, { name: 'Max', avatar: '🐼' }];
function runde(punkte, karte) {
  return { karte: karte || 'platine', punkte: punkte, sterne: 2, welle: 10, gewonnen: true, team: team };
}

/* ============================================================ */
console.log('\n=== TEST: Eintragen und sortieren ===');
{
  const halle = ruhmeshalle.oeffne(ORDNER);
  gleich(halle.liste('neon-waechter', 'platine'), [], 'am Anfang ist die Halle leer');
  gleich(halle.trageEin('neon-waechter', runde(3000)), 1, 'die erste Runde ist Platz 1');
  gleich(halle.trageEin('neon-waechter', runde(5000)), 1, 'eine bessere Runde schiebt sich davor');
  gleich(halle.trageEin('neon-waechter', runde(4000)), 2, 'eine mittlere landet in der Mitte');
  gleich(halle.liste('neon-waechter', 'platine').map((e) => e.punkte), [5000, 4000, 3000], 'die Liste ist nach Punkten sortiert');
  gleich(halle.liste('neon-waechter', 'kreuzung'), [], 'jede Karte hat ihre eigene Liste');

  for (let i = 0; i < 12; i++) halle.trageEin('neon-waechter', runde(100 + i));
  gleich(halle.liste('neon-waechter', 'platine').length, 10, 'pro Karte bleiben die besten 10');
  gleich(halle.trageEin('neon-waechter', runde(1)), null, 'eine Runde, die es nicht in die 10 schafft, bekommt keinen Platz');

  const e = halle.liste('neon-waechter', 'platine')[0];
  gleich(Object.keys(e), ['punkte', 'sterne', 'welle', 'gewonnen', 'pegel', 'team', 'datum'], 'ein Eintrag hat genau diese Felder');
  gleich(e.pegel, 0, 'ohne Glitch-Pegel im Ergebnis steht dort 0');
  pruefe(/^\d{4}-\d{2}-\d{2}$/.test(e.datum), 'mit Datum');

  halle.trageEin('neon-waechter', {
    karte: 'platine', punkte: 99999, sterne: 7, pegelMax: 9999, team: [{ name: '<script>alert(1)</script>', avatar: '🦊🦊🦊🦊🦊' },
      { name: 'b' }, { name: 'c' }, { name: 'd' }, { name: 'e' }]
  });
  const frech = halle.liste('neon-waechter', 'platine')[0];
  gleich(frech.sterne, 3, 'mehr als 3 Sterne gibt es nicht');
  gleich(frech.pegel, 10, 'und kein Glitch-Pegel über 10');
  gleich(frech.team.length, 4, 'höchstens 4 Kinder im Team');
  pruefe(frech.team[0].name.indexOf('<') === -1 && frech.team[0].name.length <= 12, 'Namen werden gesäubert');
  gleich(halle.trageEin('neon-waechter', runde(10, '../../etc')), null, 'komische Kartennamen werden nicht eingetragen');
  gleich(halle.trageEin('../x', runde(10)), null, 'komische Spielnamen auch nicht');
}

/* ============================================================ */
console.log('\n=== TEST: Datei ===');
{
  const datei = path.join(ORDNER, 'ruhmeshalle.json');
  pruefe(fs.existsSync(datei), 'die Ruhmeshalle liegt als Datei im Ordner');
  pruefe(!fs.existsSync(datei + '.neu'), 'es bleibt keine halbe Zwischendatei liegen');
  const wieder = ruhmeshalle.oeffne(ORDNER);
  gleich(wieder.liste('neon-waechter', 'platine')[0].punkte, 99999, 'nach einem Neustart ist alles noch da');

  fs.writeFileSync(datei, '{ kaputt');
  const neu = ruhmeshalle.oeffne(ORDNER);
  gleich(neu.liste('neon-waechter', 'platine'), [], 'eine kaputte Datei bringt den Server nicht um — die Halle beginnt neu');
  pruefe(fs.existsSync(path.join(ORDNER, 'ruhmeshalle.kaputt.json')), 'die kaputte Datei wird zur Sicherheit aufgehoben');
  gleich(neu.trageEin('neon-waechter', runde(10)), 1, 'und danach geht Eintragen wieder');
}

/* ============================================================ */
console.log('\n=== TEST: Was zählt? ===');
pruefe(NEON.zaehltFuerRuhmeshalle({ karte: 'platine' }), 'eine Runde auf der Platine zählt');
pruefe(!NEON.zaehltFuerRuhmeshalle({ karte: 'eigene' }), 'eine Runde auf einer selbst gemalten Karte zählt nicht');
pruefe(!NEON.zaehltFuerRuhmeshalle(null), 'kein Ergebnis zählt nicht');

/* ============================================================ */
console.log('\n=== TEST: Über den Server abfragen ===');
(async function () {
  const halle = ruhmeshalle.oeffne(ORDNER);
  const heim = baueServer({ ruhmeshalle: halle });
  await new Promise((f) => heim.server.listen(0, '127.0.0.1', f));
  const port = heim.server.address().port;
  const text = await new Promise((f, k) => {
    http.get({ host: '127.0.0.1', port: port, path: '/netz/ruhmeshalle?spiel=neon-waechter&karte=platine' }, (a) => {
      let t = ''; a.on('data', (d) => { t += d; }); a.on('end', () => f(t));
    }).on('error', k);
  });
  const antwort = JSON.parse(text);
  gleich([antwort.an, antwort.eintraege.length], [true, 1], '/netz/ruhmeshalle liefert die Einträge einer Karte');
  gleich(antwort.eintraege[0].team[0].name, 'Emma', 'mit dem Team');

  const ohne = baueServer({});
  await new Promise((f) => ohne.server.listen(0, '127.0.0.1', f));
  const leer = await new Promise((f) => {
    http.get({ host: '127.0.0.1', port: ohne.server.address().port, path: '/netz/ruhmeshalle?spiel=neon-waechter&karte=platine' }, (a) => {
      let t = ''; a.on('data', (d) => { t += d; }); a.on('end', () => f(JSON.parse(t)));
    });
  });
  gleich(leer.eintraege, [], 'ohne Ruhmeshalle gibt es eine leere Liste statt eines Fehlers');

  heim.halt(() => {});
  ohne.halt(() => {});
  fs.rmSync(ORDNER, { recursive: true, force: true });

  console.log('');
  if (fehler === 0) {
    console.log('🎉 Alle Ruhmeshallen-Tests bestanden!');
    process.exit(0);
  } else {
    console.log('💥 ' + fehler + ' Ruhmeshallen-Test(s) fehlgeschlagen.');
    process.exit(1);
  }
})();
