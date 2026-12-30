/* Test: Wegsuche, Level-Prüfer — und Bots spielen jedes Level durch.
   Ein neues Level in regeln/level/ wird hier von allein mitgeprüft. */
const fs = require('fs');
const path = require('path');
const { lade, levelDateien, pruefer } = require('./lade.js');
const { pruefeLevel } = require('./pruefe-level.js');
const { spieleDurch } = require('./bot.js');
const p = pruefer();
const H = lade();

function mini(raster, mehr) {
  return Object.assign({ id: 'mini', nr: 99, name: 'Mini', boden: '.', raster: raster,
    legende: { S: { art: 'start' }, C: { art: 'lager', id: 'c' }, Z: { art: 'fund', id: 'z', was: 'z' } }, quests: [
      { id: 'q', titel: 'Hol es', zaehlt: 'fund:z', anzahl: 1, start: true, danach: [{ geschafft: true }] }], ausloeser: [] }, mehr);
}

console.log('\n=== TEST: Wege finden ===');
{
  const k = H.baueSperren(H.leseLevel(mini(['S....#...', '.....#.C.', '.....#...', '.....#...', '........Z'])));
  const w = H.findeWeg(k, 0.5, 0.5, 7.5, 0.5);
  p.pruefe(w.da && w.punkte.length >= 2, 'um die Mauer herum geht es');
  let x = 0.5, y = 0.5, frei = true;
  for (const q of w.punkte) { if (!H.geradeFrei(k, x, y, q.x, q.y)) frei = false; x = q.x; y = q.y; }
  p.pruefe(frei, 'und kein Stück davon führt durch die Mauer');
  p.gleich(H.findeWeg(k, 0.5, 0.5, 3.2, 1.1).punkte, [{ x: 3.2, y: 1.1 }], 'ist nichts im Weg, geht es geradeaus');
  const zu = H.baueSperren(H.leseLevel(mini(['S....#...', '.....#.C.', '.....#..Z'])));
  const nah = H.findeWeg(zu, 0.5, 0.5, 7.5, 0.5);
  p.pruefe(!nah.da && nah.punkte.length > 0 && nah.punkte[nah.punkte.length - 1].x === 4.5, 'kommt man nicht hin, läuft man so nah wie möglich');
  p.pruefe(!H.sichtFrei(k, 0.5, 0.5, 7.5, 0.5) && H.sichtFrei(k, 0.5, 4.5, 8.5, 4.5), 'durch die Mauer sieht man nicht, daran vorbei schon');
}

console.log('\n=== TEST: Der Prüfer findet Fehler ===');
{
  p.gleich(pruefeLevel(H, mini(['S..C..Z'])), [], 'ein einfaches Level ist in Ordnung');
  p.pruefe(pruefeLevel(H, mini(['S..C', 'Z.'])).length > 0, 'ungleich lange Zeilen fallen auf');
  p.pruefe(pruefeLevel(H, mini(['S.C.#.Z'])).some((f) => f.indexOf('nicht zu schaffen') !== -1), 'ein eingemauertes Ziel fällt auf');
  p.pruefe(pruefeLevel(H, mini(['S.C.?Z'])).some((f) => f.indexOf('Unbekanntes Zeichen') !== -1), 'ein unbekanntes Zeichen fällt auf');
  const tor = (platten, kisten) => mini(['S.C.' + kisten + '.' + platten + '.B.Z'], { legende: { S: { art: 'start' }, C: { art: 'lager', id: 'c' }, Z: { art: 'fund', id: 'z', was: 'z' },
    K: { art: 'tragbar', id: 'k', schwer: true }, P: { art: 'platte', id: 'p' }, B: { art: 'tor', id: 'b', look: 'tor' } },
    ausloeser: [{ wenn: [{ platten: ['p', 'p-2'] }], dann: [{ oeffne: 'b' }] }] });
  p.pruefe(pruefeLevel(H, tor('PP', 'K')).length === 0, 'zwei Platten und eine Kiste: allein zu schaffen');
  p.pruefe(pruefeLevel(H, tor('PP', '.')).some((f) => f.indexOf('nicht zu schaffen') !== -1 || f.indexOf('nicht im Bild') !== -1), 'zwei Platten ohne Kiste: allein nicht zu schaffen');
}

console.log('\n=== TEST: Die eingebauten Level ===');
p.gleich(H.LEVEL.length, levelDateien().length, 'jede Datei in regeln/level/ meldet genau ein Level an');
p.gleich(H.LEVEL.map((l) => l.nr), H.LEVEL.map((l, i) => i + 1), 'die Level sind lückenlos durchnummeriert');
const seite = path.join(__dirname, '..', 'index.html');
if (fs.existsSync(seite)) {
  const html = fs.readFileSync(seite, 'utf8');
  p.pruefe(levelDateien().every((n) => html.indexOf('regeln/level/' + n) !== -1), 'index.html bindet jedes Level ein');
}
for (const l of H.LEVEL) {
  p.gleich(pruefeLevel(H, l), [], l.symbol + ' ' + l.name + ': der Prüfer findet nichts');
  p.pruefe(l.quests.some((q) => q.freiwillig), l.name + ' hat eine freiwillige Aufgabe (für den zweiten Stern)');
}

console.log('\n=== TEST: Bots spielen jedes Level durch ===');
const banden = H.KLASSEN_REIHE.map((k) => [k]).concat([['sturmschild', 'tauhueter'], ['windpfeil', 'blitzweber'], ['falkenruf', 'nebeltaenzer'], ['tueftler', 'liederfink'], H.KLASSEN_REIHE.slice(0, 4), H.KLASSEN_REIHE.slice(4)]);
for (const l of H.LEVEL) {
  for (const b of banden) {
    const z = spieleDurch(H, l, b);
    p.pruefe(z.ergebnis && z.ergebnis.gewonnen, l.name + ' mit ' + (b.length === 4 ? 'allen vier' : b.map((k) => H.KLASSEN[k].name).join(' und ')) +
      (z.ergebnis ? ' (' + Math.round(z.zeit / 6) / 10 + ' min, ' + '⭐'.repeat(z.sterne) + ')' : ' — hängt bei ' + JSON.stringify(z.quests)));
    if (z.ergebnis && !z.helden.every((h) => h.held.level[l.id])) p.pruefe(false, 'alle haben das Level im Spielstand');
  }
  const faul = spieleDurch(H, l, ['sturmschild'], { untaetig: true, hoechstens: 300 });
  p.pruefe(!faul.ergebnis, l.name + ': wer nichts tut, schafft es auch nicht');
}
for (const s of H.SCHWIERIGKEITEN_REIHE) {
  const z = spieleDurch(H, H.LEVEL[H.LEVEL.length - 1], H.KLASSEN_REIHE.slice(0, 4), { schwierigkeit: s });
  p.pruefe(z.ergebnis, 'das letzte Level geht auch auf ' + H.SCHWIERIGKEITEN[s].name + (z.ergebnis ? ' (' + z.rueckschlaege + '-mal zurück zum Lager)' : ''));
}
p.ende();
