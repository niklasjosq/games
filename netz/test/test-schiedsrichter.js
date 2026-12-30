/* Test für die Schiedsrichter — ohne Netzwerk. Zuerst Neon-Wächter, unten Himmelsinseln.
   Hier geht es um das Tempo im Heimnetz: schneller machen darf nur,
   wer den Raum aufgemacht hat, bremsen darf jedes Kind, und schneller
   wird nur gerechnet, während eine Welle läuft. */
const path = require('path');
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

function neuesSpiel() {
  return NEON.starte({
    optionen: { karte: 'platine' },
    sitze: [{ id: 'emma', name: 'Emma', avatar: '🦊' }, { id: 'max', name: 'Max', avatar: '🐼' }]
  });
}
const GASTGEBER = { gastgeber: true }, GAST = { gastgeber: false };
const runde = (zahl) => Math.round(zahl * 1000) / 1000;

/* ============================================================ */
console.log('\n=== TEST: Wer darf das Tempo ändern? ===');
{
  const s = neuesSpiel();
  gleich(s.tempo, 1, 'eine Runde beginnt mit normalem Tempo');
  const nein = NEON.befehl(s, 'max', { art: 'tempo', tempo: 3 }, GAST);
  pruefe(!nein.ok && nein.fehler.indexOf('aufgemacht') !== -1, 'ein Gast darf nicht schneller machen');
  gleich(NEON.befehl(s, 'emma', { art: 'tempo', tempo: 3 }, GASTGEBER).ok, true, 'die Gastgeberin darf auf 3× schalten');
  gleich(s.tempo, 3, 'jetzt ist es 3×');
  gleich(s.ereignisse.filter((e) => e.art === 'tempo'), [{ art: 'tempo', tempo: 3, spieler: 'emma' }],
         'alle erfahren, wer das Tempo geändert hat');
  gleich(NEON.befehl(s, 'max', { art: 'tempo', tempo: 1 }, GAST).ok, true, 'zurück auf 1× darf aber jedes Kind');
  gleich(s.tempo, 1, 'und dann ist es wieder normal');
  gleich(NEON.befehl(s, 'emma', { art: 'tempo', tempo: 7 }, GASTGEBER).ok, false, '7× gibt es nicht');
  gleich(NEON.befehl(s, 'emma', { art: 'tempo', tempo: '2' }, GASTGEBER).ok, false, 'Text statt Zahl auch nicht');
  gleich(NEON.befehl(s, 'emma', { art: 'tempo', tempo: 4 }).ok, false, 'ohne Angabe, wer Gastgeber ist, gilt man als Gast');
}

/* ============================================================ */
console.log('\n=== TEST: Schneller gerechnet wird nur in den Wellen ===');
{
  const s = neuesSpiel();
  NEON.befehl(s, 'emma', { art: 'tempo', tempo: 4 }, GASTGEBER);
  const vorher = s.z.zeit;
  NEON.schritt(s);
  gleich(runde(s.z.zeit - vorher), 0.05, 'in der Bauzeit vergeht pro Takt nur ein normaler Schritt (alle müssen sich absprechen)');

  NEON.befehl(s, 'emma', { art: 'bereit' }, GASTGEBER);
  NEON.befehl(s, 'max', { art: 'bereit' }, GAST);
  gleich(s.z.status, 'welle', 'beide bereit: die Welle läuft');
  const t0 = s.z.zeit, e0 = s.echt;
  let staende = 0, passt = true;
  for (let i = 0; i < 20; i++) {
    const n = NEON.schritt(s);
    if (!n) continue;
    staende++;
    if (n.ansicht.tempo !== 4 || n.echt !== s.echt) passt = false;
  }
  gleich(runde(s.z.zeit - t0), 4, 'in der Welle vergehen bei 4× in einer echten Sekunde vier Spielsekunden');
  gleich(runde(s.echt - e0), 1, 'die echte Zeit läuft aber ganz normal weiter');
  gleich(staende, 10, 'Spielstände gehen weiterhin 10-mal pro Sekunde raus');
  pruefe(passt, 'jeder Spielstand sagt das Tempo und die echte Zeit');
  gleich(NEON.stand(s).ansicht.tempo, 4, 'auch wer neu dazukommt, sieht das Tempo');
}

/* ============================================================ */
console.log('\n=== TEST: Bei 4× geht nichts verloren ===');
{
  const s = neuesSpiel();
  NEON.befehl(s, 'emma', { art: 'baue', typ: 'laser', x: 2, y: 2 }, GASTGEBER);
  NEON.befehl(s, 'emma', { art: 'tempo', tempo: 4 }, GASTGEBER);
  NEON.befehl(s, 'emma', { art: 'bereit' }, GASTGEBER);
  NEON.befehl(s, 'max', { art: 'bereit' }, GAST);
  const arten = {};
  for (let i = 0; i < 400 && s.z.status === 'welle'; i++) {
    const n = NEON.schritt(s);
    if (n) for (const e of n.ereignisse) arten[e.art] = (arten[e.art] || 0) + 1;
  }
  // Was im letzten Takt passiert ist, geht mit dem nächsten Spielstand raus
  for (const e of s.ereignisse) arten[e.art] = (arten[e.art] || 0) + 1;
  gleich(s.z.status, 'aufbau', 'die erste Welle ist bei 4× schnell vorbei');
  pruefe(arten.schuss > 0 && arten.welle === 1 && arten.geschafft === 1, 'alle Ereignisse kommen an (Schüsse, Welle, geschafft)');
}

/* ============================================================ */
console.log('\n=== TEST: Welten ===');
{
  const dorfweg = NEON.karten.karteNachId('dorfweg');
  gleich(NEON.pruefeOptionen({ karte: 'dorfweg' }), { ok: true, optionen: { karte: 'dorfweg' } }, 'eine eingebaute Burg-Karte braucht nichts weiter');
  const eigen = NEON.pruefeOptionen({ karte: 'eigene', raster: dorfweg.raster, welt: 'burg' });
  gleich([eigen.ok, eigen.optionen && eigen.optionen.welt], [true, 'burg'], 'eine eigene Burg-Karte wird angenommen');
  const alt = NEON.pruefeOptionen({ karte: 'eigene', raster: dorfweg.raster });
  gleich(alt.optionen && alt.optionen.welt, 'neon', 'eine eigene Karte ohne Welt (alte Seite) liegt in Neon');
  const mond = NEON.pruefeOptionen({ karte: 'eigene', raster: dorfweg.raster, welt: 'mond' });
  gleich([mond.ok, mond.fehler], [false, 'Diese Welt gibt es nicht.'], 'eine unbekannte Welt wird abgelehnt');
  gleich(NEON.pruefeOptionen({ karte: 'eigene', raster: dorfweg.raster, welt: '__proto__' }).ok, false, '… auch eine freche');

  const s = NEON.starte({ optionen: eigen.optionen, sitze: [{ id: 'emma', name: 'Emma', avatar: '🦊' }] });
  gleich(s.z.welt, 'burg', 'die Runde läuft in der Burg');
  gleich(NEON.befehl(s, 'emma', { art: 'baue', typ: 'bogen', x: 3, y: 2 }, GASTGEBER).ok, true, 'dort baut man Bogentürme');
  gleich(NEON.befehl(s, 'emma', { art: 'baue', typ: 'laser', x: 4, y: 2 }, GASTGEBER).ok, false, 'und keine Pixel-Laser');
  NEON.befehl(s, 'emma', { art: 'bereit' }, GASTGEBER);
  for (let i = 0; i < 40; i++) NEON.schritt(s);
  pruefe(s.z.glitchies.length > 0 && s.z.glitchies.every((g) => NEON.karten.GLITCHIES[g.typ].welt === 'burg'), 'es laufen Rabauken, keine Glitchies');
  pruefe(NEON.zaehltFuerRuhmeshalle({ karte: 'dorfweg' }), 'eine Runde auf dem Dorfweg zählt für die Ruhmeshalle');
}

/* ============================================================ */
console.log('\n=== TEST: Himmelsinseln ===');
{
  const fs = require('fs');
  const INSELN = require(path.join(__dirname, '..', 'schiedsrichter', 'himmelsinseln.js'));
  const H = INSELN.regeln, ordner = path.join(__dirname, '..', '..', 'web', 'spiele', 'himmelsinseln', 'regeln', 'level');
  gleich(H.LEVEL.length, fs.readdirSync(ordner).filter((n) => n.endsWith('.js')).length, 'jede Datei in regeln/level/ ist von selbst dabei');
  gleich(INSELN.pruefeOptionen({ karte: 'windhafen' }).optionen, { karte: 'windhafen', schwierigkeit: 'normal' }, 'ohne Angabe ist es »normal«');
  gleich([{ karte: 'mond' }, { karte: 'windhafen', schwierigkeit: 'constructor' }, null, { karte: ['windhafen'] }].map((o) => INSELN.pruefeOptionen(o).ok),
         [false, false, false, false], 'unbekannte Level und Schwierigkeiten lehnt er ab');
  gleich(INSELN.pruefeOptionen(INSELN.standardOptionen).ok, true, 'die Voreinstellung ist gültig');

  const held = (klasse) => INSELN.pruefeGepaeck(H.neuerHeld(klasse)).gepaeck;
  const emma = held('sturmschild'), kopie = JSON.stringify(emma);
  const s = INSELN.starte({ optionen: { karte: 'windhafen', schwierigkeit: 'leicht' }, sitze: [
    { id: 'emma', name: 'Emma', avatar: '🦊', gepaeck: emma }, { id: 'max', name: 'Max', avatar: '🐼' }] });
  gleich(s.z.helden.map((h) => h.held.klasse), ['sturmschild', 'sturmschild'], 'wer kein Gepäck hat, bekommt einen frischen Helden');
  const t0 = s.z.zeit, pakete = [];
  for (let i = 0; i < 40; i++) pakete.push(INSELN.schritt(s));
  gleich(runde(s.z.zeit - t0), 2, '40 Schritte sind zwei Sekunden');
  pruefe(pakete.every((n) => n && n.t === 'stand'), 'jeder Schritt schickt ein Bild (20 pro Sekunde)');
  gleich(pakete.filter((n) => n.ansicht.helden[0].held).length, 2, 'der ganze Held reist nur einmal pro Sekunde mit');
  gleich(JSON.stringify(emma), kopie, 'das Gepäck in der Lobby bleibt, wie es war');
  gleich(INSELN.befehl(s, 'emma', { art: 'geh', x: s.z.helden[0].x + 1, y: s.z.helden[0].y }).ok, true, 'Befehle kommen bei den Regeln an');
  gleich([null, 5, { art: '__proto__' }, { art: 'geh', x: 'a' }, { art: 'geh', x: 1e99, y: NaN }].map((b) => INSELN.befehl(s, 'emma', b).ok),
         [false, false, false, false, false], 'Unsinn wird abgelehnt, ohne dass etwas umfällt');
  pruefe(INSELN.zaehltFuerRuhmeshalle({ karte: 'windhafen' }) && !INSELN.zaehltFuerRuhmeshalle({ karte: 'eigene' }), 'in die Ruhmeshalle kommen nur echte Level');
}

console.log('');
if (fehler === 0) {
  console.log('🎉 Alle Schiedsrichter-Tests bestanden!');
} else {
  console.log('💥 ' + fehler + ' Schiedsrichter-Test(s) fehlgeschlagen.');
  process.exit(1);
}
