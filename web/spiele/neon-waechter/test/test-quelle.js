/* Test für die »Quelle« von Tower Defence — läuft ohne Browser.
   Prüft das Allein-Spielen (QuelleLokal) und den Puffer, der aus
   20 Ansichten pro Sekunde weiche Zwischenbilder macht. */
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const ORDNER = path.join(__dirname, '..') + path.sep;

let fehler = 0;
function pruefe(bedingung, text) {
  if (bedingung) console.log('  ✅ ' + text);
  else { console.log('  ❌ ' + text); fehler++; }
}
function gleich(ist, soll, text) {
  pruefe(JSON.stringify(ist) === JSON.stringify(soll),
         text + '  (ist: ' + JSON.stringify(ist) + ', soll: ' + JSON.stringify(soll) + ')');
}

const kontext = vm.createContext({ console: console, Math: Math, Object: Object, Array: Array,
                                   Number: Number, Error: Error, Infinity: Infinity, JSON: JSON });
for (const datei of ['karten.js', 'regeln.js', 'quelle.js']) {
  vm.runInContext(fs.readFileSync(ORDNER + datei, 'utf8'), kontext, { filename: datei });
}
const lauf = (code) => vm.runInContext(code, kontext);

/* ============================================================ */
console.log('\n=== TEST: Der Puffer ===');
{
  lauf(`var p = neuerPuffer();
        pufferRein(p, { zeit: 1.0, glitchies: [{ id: 1, typ: 'pixel', weg: 0, s: 2, hp: 100, langsam: false }] }, [{ art: 'a' }]);
        pufferRein(p, { zeit: 1.1, glitchies: [{ id: 1, typ: 'pixel', weg: 0, s: 3, hp: 90, langsam: false },
                                               { id: 2, typ: 'flitzer', weg: 0, s: 0, hp: 100, langsam: false }] }, [{ art: 'b' }]);`);
  gleich(lauf('glitchiesBei(p, 1.05)[0].s'), 2.5, 'in der Mitte zwischen zwei Ansichten steht der Glitchie in der Mitte');
  gleich(lauf('glitchiesBei(p, 1.05).length'), 2, 'ein neuer Glitchie ist gleich dabei');
  gleich(lauf('glitchiesBei(p, 5)[0].s'), 3, 'nach der neuesten Ansicht wird nicht weiter geraten');
  gleich(lauf('glitchiesBei(p, 0)[0].s'), 2, 'vor der ältesten bleibt es bei der ältesten');
  gleich(lauf('faelligeEreignisse(p, 1.05).map(e => e.art)'), ['a'], 'nur Ereignisse, deren Zeit gekommen ist');
  gleich(lauf('faelligeEreignisse(p, 1.2).map(e => e.art)'), ['b'], 'die übrigen kommen danach');
  gleich(lauf('faelligeEreignisse(p, 9).length'), 0, 'jedes Ereignis kommt nur einmal');
  gleich(lauf('neuesteAnsicht(p).zeit'), 1.1, 'die neueste Ansicht ist die letzte');

  lauf(`var sp = neuerPuffer();
        pufferRein(sp, { zeit: 1.0, glitchies: [{ id: 7, typ: 'schildi', weg: 0, s: 1, hp: 100, langsam: false, schild: 3 }] }, []);
        pufferRein(sp, { zeit: 1.1, glitchies: [{ id: 7, typ: 'schildi', weg: 0, s: 2, hp: 100, langsam: false, schild: 2, licht: true }] }, []);`);
  gleich(lauf('[glitchiesBei(sp, 1.05)[0].schild, glitchiesBei(sp, 1.05)[0].licht, glitchiesBei(sp, 1.05)[0].s]'), [2, true, 1.5],
         'Schild und Licht kommen beim weichen Rechnen mit, nur der Weg wird dazwischen gerechnet');

  lauf(`var gross = neuerPuffer(); for (let i = 0; i < 100; i++) pufferRein(gross, { zeit: i, glitchies: [] }, []);`);
  gleich(lauf('gross.bilder.length'), 40, 'der Puffer hebt höchstens 40 Ansichten auf');
}

/* ============================================================ */
console.log('\n=== TEST: Allein spielen ===');
{
  lauf(`var q = new QuelleLokal(NEON_KARTEN.karteNachId('platine'), { id: 'emma', name: 'Emma', avatar: '🦊' }, 5);`);
  gleich(lauf('q.ich'), 'emma', 'die Quelle weiß, wer spielt');
  gleich(lauf('q.allein'), true, 'allein ist allein');
  gleich(lauf('q.bild().ansicht.status'), 'aufbau', 'es beginnt mit der Bauzeit');

  gleich(lauf(`q.befehl({ art: 'baue', typ: 'laser', x: 4, y: 2 }).ok`), true, 'bauen geht über die Quelle');
  gleich(lauf('q.bild().ansicht.tuerme.length'), 1, 'der neue Turm ist sofort zu sehen');
  gleich(lauf(`q.befehl({ art: 'baue', typ: 'laser', x: 0, y: 1 }).ok`), false, 'Fehler kommen direkt zurück');

  lauf(`q.befehl({ art: 'bereit' }); q.weiter(1.0);`);
  gleich(lauf('q.bild().ansicht.welle'), 1, 'nach »Los!« läuft Welle 1');
  pruefe(lauf('q.ereignisse().some(e => e.art === "welle")'), 'das Ereignis »welle« kommt bei der Seite an');

  lauf('var vorher = q.z.zeit; q.setzePause(true); q.weiter(1.0);');
  gleich(lauf('q.z.zeit === vorher'), true, 'in der Pause bleibt die Zeit stehen');
  lauf('q.setzePause(false); q.setzeTempo(2); var t0 = q.z.zeit; for (let i = 0; i < 10; i++) q.weiter(0.1);');
  pruefe(Math.abs(lauf('q.z.zeit - t0') - 2) < 0.06, 'mit ⏩ vergeht in 1 Sekunde doppelt so viel Spielzeit');
  lauf('q.setzeTempo(1); var t1 = q.z.zeit; q.weiter(30);');
  pruefe(lauf('q.z.zeit - t1') <= 0.25 + 1e-9, 'ein langer Hänger (Tab im Hintergrund) rechnet höchstens eine Viertelsekunde nach');

  const mal = lauf('q.malZeit()');
  pruefe(mal <= lauf('q.z.zeit') && mal >= lauf('q.z.zeit') - 0.1, 'gemalt wird knapp hinter der Rechnung');

  lauf('q.setzeTempo(4); var t4 = q.z.zeit; for (let i = 0; i < 10; i++) q.weiter(0.1);');
  pruefe(Math.abs(lauf('q.z.zeit - t4') - 4) < 0.06, 'mit ⏩ 4× vergeht in 1 Sekunde viermal so viel Spielzeit');
  lauf('q.setzeTempo(3)');
  gleich(lauf('q.tempo'), 3, '3× geht auch');
  lauf('q.setzeTempo(7)');
  gleich(lauf('q.tempo'), 1, 'ein Tempo, das es nicht gibt, wird zu 1×');

  gleich(lauf('q.bild().ansicht.pegel'), 0, 'ohne gemerkten Pegel geht es bei 🔥 0 los');
  lauf(`var heiss = new QuelleLokal(NEON_KARTEN.karteNachId('platine'), { id: 'emma', name: 'Emma', avatar: '🦊' }, 5, 3);`);
  gleich([lauf('heiss.startPegel'), lauf('heiss.bild().ansicht.pegel')], [3, 3], 'mit gemerktem Pegel 3 startet die Runde bei 🔥 3');
}

/* ============================================================ */
console.log('\n=== TEST: Allein in der Burg ===');
{
  lauf(`var qb = new QuelleLokal(NEON_KARTEN.karteNachId('dorfweg'), { id: 'emma', name: 'Emma', avatar: '🦊' }, 5);`);
  gleich(lauf(`qb.befehl({ art: 'baue', typ: 'bogen', x: 3, y: 2 }).ok`), true, 'in der Burg baut man über die Quelle Bogentürme');
  gleich(lauf(`qb.befehl({ art: 'baue', typ: 'laser', x: 4, y: 2 }).ok`), false, 'aber keine Pixel-Laser');
  lauf(`qb.befehl({ art: 'bereit' }); for (let i = 0; i < 40; i++) qb.weiter(0.05);`);
  pruefe(lauf('qb.bild().glitchies.length') > 0 && lauf('qb.bild().glitchies.every(g => g.typ === "kobold")'), 'aus der Höhle kommen Kobolde');
  gleich(lauf('qb.bild().ansicht.tuerme[0].typ'), 'bogen', 'und die Ansicht zeigt den Bogenturm');
}

console.log('');
if (fehler === 0) {
  console.log('🎉 Alle Quellen-Tests bestanden!');
} else {
  console.log('💥 ' + fehler + ' Quellen-Test(s) fehlgeschlagen.');
  process.exit(1);
}
