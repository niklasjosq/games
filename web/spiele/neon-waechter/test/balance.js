/* Wie schwer sind die Karten? — ein Werkzeug zum Einstellen, kein Test.
   Lässt Bots (siehe bot.js) viele Runden spielen und zeigt pro Karte:

     geschickt     Siege / Herzen am Ende / höchster 🔥 Pegel (Start bei 0)
     Profi @4      ein geübtes Kind, das schon mit 🔥 4 anfängt
     kind 1 / 2    Siege des »Kind«-Bots allein und zu zweit

   Aufruf:
     node web/spiele/neon-waechter/test/balance.js
     node web/spiele/neon-waechter/test/balance.js welt=burg n=40
     node web/spiele/neon-waechter/test/balance.js n=40 strudel=2.6 platine
     node web/spiele/neon-waechter/test/balance.js anstieg=0.21 bonus=15,4

   karte=zahl probiert eine andere staerke aus, ein Kartenname allein
   zeigt nur diese Karte, welt=neon oder welt=burg nur die Karten
   dieser Welt. anstieg/bonus/pegelhp ersetzen die Werte aus
   regeln.js nur für diesen Lauf — nichts wird gespeichert. */
'use strict';

const fs = require('fs');
const vm = require('vm');
const path = require('path');
const BOT = require('./bot.js');
const ORDNER = path.join(__dirname, '..') + path.sep;

const args = process.argv.slice(2);
const einstellung = {};
for (const a of args) { const [k, v] = a.split('='); einstellung[k] = v === undefined ? true : v; }

let regeln = fs.readFileSync(ORDNER + 'regeln.js', 'utf8');
function ersetze(name, wert) {
  const muster = new RegExp('const ' + name + ' = [0-9.]+;');
  if (!muster.test(regeln)) throw new Error(name + ' nicht in regeln.js gefunden');
  regeln = regeln.replace(muster, 'const ' + name + ' = ' + wert + ';');
}
if (einstellung.anstieg) ersetze('WELLEN_ANSTIEG', einstellung.anstieg);
if (einstellung.bonus) {
  const [grund, je] = einstellung.bonus.split(',');
  ersetze('WELLEN_BONUS_GRUND', grund);
  ersetze('WELLEN_BONUS_JE', je);
}
if (einstellung.pegelhp) ersetze('PEGEL_HP', einstellung.pegelhp);
if (einstellung.pegelanzahl) ersetze('PEGEL_ANZAHL', einstellung.pegelanzahl);
if (einstellung.pegelmax) ersetze('PEGEL_MAX', einstellung.pegelmax);
if (einstellung.locker) ersetze('PEGEL_LOCKER_BIS', einstellung.locker);

const kontext = vm.createContext({ console: console, Math: Math, Object: Object, Array: Array, Number: Number,
                                   Error: Error, Infinity: Infinity, JSON: JSON });
vm.runInContext(fs.readFileSync(ORDNER + 'karten.js', 'utf8'), kontext);
vm.runInContext(regeln, kontext);
const K = kontext.NEON_KARTEN;
const R = kontext.NEON_REGELN;

const N = Number(einstellung.n || 20);
const nurDiese = K.KARTEN.filter(function (k) { return einstellung[k.id] === true; });
const karten = (nurDiese.length ? nurDiese : K.KARTEN).filter(function (k) {
  return !einstellung.welt || k.welt === einstellung.welt;
}).map(function (k) {
  const st = einstellung[k.id];
  return st && st !== true ? Object.assign({}, k, { staerke: Number(st) }) : k;
});

function runden(karte, art, anzahl, seeds, startPegel) {
  let siege = 0, herzen = 0, pegel = 0;
  for (let seed = 1; seed <= seeds; seed++) {
    const z = BOT.spiele(K, R, karte, { art: art, anzahl: anzahl, seed: seed, startPegel: startPegel });
    if (z.status === 'gewonnen') { siege++; herzen += z.herzen; }
    pegel += z.pegelMax;
  }
  return { siege: siege, herzen: siege ? herzen / siege : 0, pegel: pegel / seeds };
}

const PROFI_START = Number(einstellung.profi || 5);
const spalte = function (r, n) {
  return (r.siege + '/' + n).padStart(5) + ' ' + (r.siege ? r.herzen.toFixed(0).padStart(2) + '♥' : ' – ');
};
/* Von zwei geübten Spielweisen zählt die bessere — ein geübtes Kind
   sucht sich auch die passende aus */
function geuebt(karte, startPegel) {
  const a = runden(karte, 'geschickt', 1, 5, startPegel), b = runden(karte, 'klumpen', 1, 5, startPegel);
  const besser = a.siege > b.siege || (a.siege === b.siege && a.herzen >= b.herzen) ? a : b;
  besser.wer = besser === a ? 'v' : 'k';
  return besser;
}
/* Eine Serie wie zu Hause: 5 Runden hintereinander auf derselben Karte,
   jede startet mit dem gemerkten Pegel — genau nach der Regel aus
   koennen.js (naechsterStartPegel). Zeigt den Start-Pegel jeder Runde
   und ✓ gewonnen / ✗ verloren. */
vm.runInContext(fs.readFileSync(ORDNER + 'koennen.js', 'utf8'), kontext);
function serie(karte, art) {
  let start = 0, text = '';
  for (let i = 0; i < 5; i++) {
    const z = BOT.spiele(K, R, karte, { art: art, anzahl: 1, seed: 100 + i, startPegel: start });
    text += start + (z.status === 'gewonnen' ? '✓' : '✗') + ' ';
    start = kontext.naechsterStartPegel(start, z.ergebnis);
  }
  return text;
}

console.log('Karte (staerke)        Stufe   | geübt, Start 0 (🔥max) | geübt, Start ' + PROFI_START +
            ' | kind 1 (🔥max) | kind 2   | Serie geübt     | Serie kind');
for (const karte of karten) {
  const g = geuebt(karte, 0);
  const p = geuebt(karte, PROFI_START);
  const k1 = runden(karte, 'kind', 1, N, 0);
  const k2 = runden(karte, 'kind', 2, Math.max(5, N / 2), 0);
  console.log((karte.name + ' (' + (karte.staerke || 1) + ')').padEnd(23) + karte.schwierigkeit.padEnd(8) + '| ' +
    spalte(g, 5) + ' ' + g.wer + ' (' + g.pegel.toFixed(1).padStart(4) + ')   | ' + spalte(p, 5) + ' ' + p.wer + '   | ' +
    spalte(k1, N) + ' (' + k1.pegel.toFixed(1) + ') | ' + spalte(k2, Math.max(5, N / 2)) + ' | ' +
    serie(karte, g.wer === 'v' ? 'geschickt' : 'klumpen') + '| ' + serie(karte, 'kind'));
}
console.log('v = verteilt gebaut, k = auf den besten Plätzen geklumpt; Serie: Start-Pegel und ✓ gewonnen / ✗ verloren');
