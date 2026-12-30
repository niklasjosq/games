/* Test: Passen die Kataloge zusammen? Und ist ein Held unverwüstlich? */
const { lade, pruefer } = require('./lade.js');
const p = pruefer();
const H = lade();

console.log('\n=== TEST: Kataloge ===');
p.gleich(Object.keys(H.KLASSEN).sort(), H.KLASSEN_REIHE.slice().sort(), 'jede Klasse steht in der Reihe');
p.pruefe(H.KLASSEN_REIHE.every((k) => H.KLASSEN[k].faehigkeiten.length === 2 && H.KLASSEN[k].faehigkeiten.every((f) => H.FAEHIGKEITEN[f])), 'jede Klasse hat zwei Fähigkeiten, die es gibt');
p.pruefe(Object.values(H.FAEHIGKEITEN).every((f) => H.FAEHIGKEITS_ARTEN.indexOf(f.art) !== -1), 'jede Fähigkeit hat eine Art, die kampf.js kennt');
p.pruefe(Object.values(H.WESEN).every((w) => H.VERHALTEN.indexOf(w.verhalten) !== -1), 'jedes Wesen verhält sich so, wie kampf.js es kennt');
p.pruefe(Object.values(H.WESEN).every((w) => !w.teiltSich || H.WESEN[w.teiltSich.typ]), 'wer sich teilt, teilt sich in etwas, das es gibt');
p.pruefe(H.KLASSEN_REIHE.every((k) => { const w = H.GEGENSTAENDE[H.KLASSEN[k].startWaffe]; return w && w.platz === 'waffe' && w.klasse === k; }), 'die Anfangswaffe passt zur Klasse');
p.pruefe(H.KLASSEN_REIHE.every((k) => Object.values(H.GEGENSTAENDE).filter((g) => g.klasse === k).length >= 3), 'jede Klasse hat mindestens drei Waffen');
p.pruefe(Object.values(H.GEGENSTAENDE).every((g) => g.name && g.symbol && H.SELTENHEIT[g.selten] && ['waffe', 'ruestung', 'schmuck', 'trank'].indexOf(g.platz) !== -1), 'jeder Gegenstand ist vollständig');
p.pruefe(H.STUFEN.every((e, i) => i === 0 || e > H.STUFEN[i - 1]), 'jede Stufe braucht mehr Erfahrung als die davor');
p.pruefe(Object.isFrozen(H.KLASSEN) && Object.isFrozen(H.WESEN.wirbelwicht) && Object.isFrozen(H.LEVEL[0].legende), 'Kataloge und Level sind eingefroren (alle Räume teilen sie sich)');
const namen = Object.values(H.GEGENSTAENDE).map((g) => g.name).concat(Object.values(H.WESEN).map((w) => w.name));
p.gleich(new Set(namen).size, namen.length, 'kein Name kommt doppelt vor');

console.log('\n=== TEST: Ein neuer Held ===');
{
  const h = H.neuerHeld('windpfeil');
  p.gleich([h.klasse, H.stufeVon(h.ep), h.traegt.waffe.windpfeil], ['windpfeil', 1, 'haselbogen'], 'fängt mit Stufe 1 und Haselbogen an');
  p.gleich(H.neuerHeld('gibtsnicht').klasse, 'sturmschild', 'eine unbekannte Klasse wird zur ersten');
  p.gleich(H.sauberHeld(JSON.parse(JSON.stringify(h))), h, 'speichern und laden ändert nichts');
}

console.log('\n=== TEST: Kaputte Spielstände ===');
{
  for (const muell of [null, undefined, 7, 'hallo', [], {}, { besitz: 5, traegt: 'x', level: [1] }, { ep: 'viel', gold: NaN, klasse: {} }]) {
    let ok = true;
    try { H.werte(H.sauberHeld(muell)); } catch (e) { ok = false; }
    p.pruefe(ok, 'aus ' + JSON.stringify(muell) + ' wird ein gültiger Held');
  }
  const h = H.sauberHeld({ klasse: 'blitzweber', ep: 1e12, gold: -5, besitz: { heiltrank: 999, sonnenschwert: 1, windfeder: 1, constructor: 4 },
    traegt: { waffe: { blitzweber: 'gewitterstab', windpfeil: 'tauzweig' }, ruestung: 'windfeder', schmuck: 'windfeder' },
    level: { windhafen: { sterne: 9, mal: 0 }, 'BÖSE ID': { sterne: 1 } } });
  p.gleich([h.gold, h.besitz.heiltrank], [0, 5], 'Gold nie unter 0, Tränke höchstens 5');
  p.pruefe(!('sonnenschwert' in h.besitz) && !Object.prototype.hasOwnProperty.call(h.besitz, 'constructor'), 'unbekannte Gegenstände verschwinden still');
  p.gleich(h.traegt.waffe.blitzweber, 'funkenstab', 'eine Waffe, die man nicht hat, trägt man nicht');
  p.gleich(h.traegt.waffe.windpfeil, 'haselbogen', 'und keine von einer anderen Klasse');
  p.gleich([h.traegt.ruestung, h.traegt.schmuck], [null, 'windfeder'], 'Schmuck passt nicht auf den Rüstungsplatz');
  p.gleich(h.level, { windhafen: { sterne: 3, mal: 1, punkte: 0 } }, 'Level-Einträge werden zurechtgestutzt');
}

console.log('\n=== TEST: Stufen und Ausrüstung ===');
{
  const h = H.neuerHeld('sturmschild');
  const vorher = H.werte(h);
  p.gleich(H.gibEp(h, 99), 0, '99 Erfahrung reichen noch nicht');
  p.gleich(H.gibEp(h, 1), 1, 'bei 100 kommt Stufe 2');
  p.pruefe(H.werte(h).leben > vorher.leben && H.werte(h).schaden > vorher.schaden, 'Stufe 2 ist stärker');
  p.gleich(H.stufeVon(1e6), H.STUFEN.length, 'über die höchste Stufe geht es nicht hinaus');
  p.gleich(H.stufenAnteil(1e6), 1, 'und der Balken ist dann voll');
  h.gold = 100;
  p.pruefe(!H.kaufe(h, 'donnerschild').ok, 'der Donnerschild ist am Anfang noch nicht zu haben');
  p.pruefe(H.kaufe(h, 'wolkenschild').ok && h.gold === 10, 'der Wolkenschild kostet 90 Gold');
  p.pruefe(!H.kaufe(h, 'wolkenschild').ok, 'zweimal kaufen geht nicht');
  const s = H.werte(h).schaden;
  p.pruefe(H.anlegen(h, 'wolkenschild').ok && H.werte(h).schaden > s, 'angelegt macht er stärker');
  p.pruefe(!H.verkaufe(h, 'wolkenschild').ok, 'was man trägt, verkauft man nicht');
  H.anlegen(h, 'holzschild');
  p.pruefe(H.verkaufe(h, 'wolkenschild').ok && h.gold === 55 && !h.besitz.wolkenschild, 'verkaufen bringt die Hälfte');
  p.pruefe(!H.verkaufe(h, 'holzschild').ok, 'die Anfangswaffe kauft einem niemand ab');
  p.pruefe(!H.kaufe(h, 'federwams').ok && h.gold === 55, 'ohne genug Gold bleibt alles, wie es ist');
  H.wechsleKlasse(h, 'tauhueter');
  p.gleich([H.stufeVon(h.ep), h.gold, H.ausruestungVon(h)[0]], [2, 55, 'tauzweig'], 'Klasse wechseln: Stufe und Gold bleiben, die Waffe passt');
  const nr = h.nr;
  H.gibGold(h, 5);
  p.pruefe(h.nr > nr, 'jede Änderung zählt nr hoch');
}

console.log('\n=== TEST: Welche Level sind offen? ===');
{
  const h = H.neuerHeld();
  p.gleich(H.LEVEL.map((l) => H.istOffen(h, l.id)), H.LEVEL.map((l, i) => i < 1), 'am Anfang nur das erste');
  H.schliesseLevelAb(h, 'windhafen', 2, 500);
  p.gleich(H.LEVEL.map((l) => H.istOffen(h, l.id)), H.LEVEL.map((l, i) => i < 2), 'danach das zweite');
  H.schliesseLevelAb(h, 'windhafen', 1, 900);
  p.gleich(h.level.windhafen, { sterne: 2, mal: 2, punkte: 900 }, 'die besten Sterne und Punkte bleiben');
  p.pruefe(!H.istOffen(h, 'gibtsnicht'), 'ein unbekanntes Level ist nie offen');
}
p.ende();
