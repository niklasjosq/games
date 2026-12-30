/* Test für die Spielregeln von Neon-Wächter — spielt ohne Browser.
   Wir laden karten.js und regeln.js in eine Mini-Umgebung, in der
   Math.random und die Uhr VERBOTEN sind: die Regeln müssen ohne sie
   auskommen, sonst könnten mehrere Räume auf dem Server sich stören. */
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const ORDNER = path.join(__dirname, '..') + path.sep;
const BOT = require('./bot.js');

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

/* ---------------- Strenge Umgebung ---------------- */
const strengeMathe = Object.create(Math);
strengeMathe.random = function () { throw new Error('Math.random ist in den Regeln verboten'); };
const kontext = vm.createContext({
  console: console, Math: strengeMathe, Object: Object, Array: Array, Number: Number,
  Error: Error, Infinity: Infinity, JSON: JSON,
  Date: { now: function () { throw new Error('Die Uhr ist in den Regeln verboten'); } }
});
for (const datei of ['karten.js', 'regeln.js']) {
  vm.runInContext(fs.readFileSync(ORDNER + datei, 'utf8'), kontext, { filename: datei });
}
const K = kontext.NEON_KARTEN;
const R = kontext.NEON_REGELN;
const PLATINE = K.karteNachId('platine');

function kinder(anzahl) {
  const liste = [];
  const tiere = ['🦊', '🐼', '🦄', '🐯'];
  for (let i = 0; i < anzahl; i++) liste.push({ id: 'k' + i, name: 'Kind' + i, avatar: tiere[i] });
  return liste;
}

function sekunden(z, sek) {
  const schritte = Math.round(sek / R.SCHRITT);
  for (let i = 0; i < schritte; i++) R.rechne(z, R.SCHRITT);
}

/* Felder, von denen aus man viel Weg sieht — die besten zuerst */
function gutePlaetze(karte) {
  const r = karte.raster, liste = [];
  for (let y = 0; y < K.ZEILEN; y++) {
    for (let x = 0; x < K.SPALTEN; x++) {
      if (r[y][x] !== '.') continue;
      let n = 0;
      for (let yy = 0; yy < K.ZEILEN; yy++) {
        for (let xx = 0; xx < K.SPALTEN; xx++) {
          if (K.istWeg(r[yy][xx]) && (xx - x) * (xx - x) + (yy - y) * (yy - y) <= 2.4 * 2.4) n++;
        }
      }
      liste.push({ x: x, y: y, n: n });
    }
  }
  return liste.sort(function (a, b) { return b.n - a.n || a.y - b.y || a.x - b.x; });
}

/* Ein geschickter Bot (bot.js): verteilt die Türme über die ganze Bahn,
   baut gemischt und verbessert danach. klug = false baut gar nichts. */
function spieleMitBot(karte, anzahl, seed, klug, turmMix, startPegel) {
  return BOT.spiele(K, R, karte, { anzahl: anzahl, seed: seed, art: klug ? 'geschickt' : 'faul',
                                   typen: turmMix, startPegel: startPegel });
}

/* Ein geübtes Kind sucht sich die passende Spielweise: verteilt bauen
   oder alles auf die besten Plätze. Eine von beiden muss gewinnen. */
function geuebtGewinnt(karte, seed) {
  for (const art of ['geschickt', 'klumpen']) {
    const z = BOT.spiele(K, R, karte, { anzahl: 1, seed: seed, art: art });
    if (z.status === 'gewonnen') return z;
  }
  return null;
}

/* ============================================================ */
console.log('\n=== TEST: Eine neue Runde ===');
{
  const z = R.neueRunde(PLATINE, kinder(1), 42);
  gleich(z.status, 'aufbau', 'eine Runde beginnt mit der Bauphase');
  gleich(z.herzen, 20, 'der Kern hat 20 Herzen');
  gleich(z.spieler[0].energie, R.START_ENERGIE, 'jedes Kind hat ' + R.START_ENERGIE + ' Energie');
  gleich(z.countdown, null, 'allein wartet die erste Welle, bis man »Los!« drückt');
  sekunden(z, 120);
  gleich(z.welle, 0, 'auch nach zwei Minuten kommt allein noch keine Welle');

  const team = R.neueRunde(PLATINE, kinder(3), 42);
  gleich(team.countdown, 60, 'im Team kommt die erste Welle spätestens nach 60 Sekunden');
  gleich(team.spieler.map(function (s) { return s.farbe; }).length, 3, 'drei Kinder, drei Farben');
  pruefe(new Set(team.spieler.map(function (s) { return s.farbe; })).size === 3, 'jedes Kind hat eine eigene Farbe');

  const langerName = R.neueRunde(PLATINE, [{ id: 'x', name: 'Maximilian-Alexander', avatar: '🦊' }], 1);
  gleich(langerName.spieler[0].name.length, 12, 'lange Namen werden auf 12 Zeichen gekürzt');

  const fuenf = R.neueRunde(PLATINE, kinder(4).concat([{ id: 'k9', name: 'Fünf' }]), 1);
  gleich(fuenf.spieler.length, 4, 'höchstens vier Kinder spielen mit');

  let geworfen = false;
  try { R.neueRunde({ id: 'kaputt', raster: ['S#K'] }, kinder(1), 1); } catch (e) { geworfen = true; }
  pruefe(geworfen, 'eine kaputte Karte wird nicht gestartet');
}

/* ============================================================ */
console.log('\n=== TEST: Bauen, verbessern, verkaufen ===');
{
  const z = R.neueRunde(PLATINE, kinder(2), 1);
  const ich = 'k0', du = 'k1';

  gleich(R.befehl(z, ich, { art: 'baue', typ: 'laser', x: 3, y: 1 }).ok, false, 'auf dem Weg kann man nicht bauen');
  gleich(R.befehl(z, ich, { art: 'baue', typ: 'laser', x: 1, y: 5 }).ok, false, 'auf einem Hochhaus auch nicht');
  gleich(R.befehl(z, ich, { art: 'baue', typ: 'laser', x: 16, y: 0 }).ok, false, 'außerhalb der Karte auch nicht');
  gleich(R.befehl(z, ich, { art: 'baue', typ: 'laser', x: 2.5, y: 2 }).ok, false, 'halbe Felder gibt es nicht');
  gleich(R.befehl(z, ich, { art: 'baue', typ: 'constructor', x: 2, y: 2 }).ok, false, 'der Turm "constructor" ist kein Turm');
  gleich(R.befehl(z, ich, { art: 'baue', typ: '__proto__', x: 2, y: 2 }).ok, false, 'der Turm "__proto__" auch nicht');
  gleich(R.befehl(z, 'fremd', { art: 'baue', typ: 'laser', x: 2, y: 2 }).ok, false, 'wer nicht mitspielt, darf nicht bauen');
  gleich(R.befehl(z, ich, null).ok, false, 'ein leerer Befehl wird abgelehnt');
  gleich(R.befehl(z, ich, { art: 'zaubern' }).ok, false, 'ein unbekannter Befehl wird abgelehnt');

  const gebaut = R.befehl(z, ich, { art: 'baue', typ: 'laser', x: 2, y: 2 });
  pruefe(gebaut.ok, 'ein Pixel-Laser neben dem Weg geht');
  gleich(z.spieler[0].energie, 100, 'das kostet 50 Energie');
  gleich(R.befehl(z, du, { art: 'baue', typ: 'laser', x: 2, y: 2 }).fehler, 'Hier steht schon ein Turm.',
         'auf einen Turm kann man keinen zweiten bauen');

  const teuer = R.befehl(z, ich, { art: 'baue', typ: 'disco', x: 3, y: 2 });
  pruefe(!teuer.ok && teuer.fehler.indexOf('Nicht genug Energie') === 0, 'mit 100 Energie gibt es keine Disco-Kugel (120)');

  gleich(R.befehl(z, du, { art: 'verbessere', turm: gebaut.turm }).ok, false, 'fremde Türme kann man nicht verbessern');
  gleich(R.befehl(z, du, { art: 'verkaufe', turm: gebaut.turm }).ok, false, 'und auch nicht verkaufen');

  pruefe(R.befehl(z, ich, { art: 'verbessere', turm: gebaut.turm }).ok, 'den eigenen Turm kann man verbessern');
  gleich(z.tuerme[0].stufe, 1, 'jetzt ist er auf Stufe 2');
  gleich(z.spieler[0].energie, 55, 'das hat 45 Energie gekostet');
  gleich(R.verkaufsWert(z.tuerme[0]), 66, 'er ist jetzt 66 Energie wert (70 % von 95)');

  const verkauft = R.befehl(z, ich, { art: 'verkaufe', turm: gebaut.turm });
  gleich(verkauft.energie, 66, 'beim Verkaufen gibt es 66 Energie zurück');
  gleich(z.tuerme.length, 0, 'der Turm ist weg');
  gleich(R.befehl(z, ich, { art: 'verkaufe', turm: gebaut.turm }).ok, false, 'zweimal verkaufen geht nicht');

  // Bis ganz oben verbessern
  z.spieler[0].energie = 1000;
  const l = R.befehl(z, ich, { art: 'baue', typ: 'blitz', x: 2, y: 2 });
  R.befehl(z, ich, { art: 'verbessere', turm: l.turm });
  R.befehl(z, ich, { art: 'verbessere', turm: l.turm });
  gleich(R.befehl(z, ich, { art: 'verbessere', turm: l.turm }).fehler, 'Der Turm ist schon ganz oben.', 'Stufe 3 ist die höchste');
  gleich(R.verbesserungsKosten(z.tuerme[0]), null, 'auf Stufe 3 kostet nichts mehr etwas');

  const ereignisse = R.nimmEreignisse(z).map(function (e) { return e.art; });
  pruefe(ereignisse.indexOf('gebaut') !== -1 && ereignisse.indexOf('verkauft') !== -1 && ereignisse.indexOf('verbessert') !== -1,
         'Bauen, Verbessern und Verkaufen werden gemeldet');
  gleich(R.nimmEreignisse(z), [], 'abgeholte Ereignisse sind danach weg');
}

/* ============================================================ */
console.log('\n=== TEST: Schenken und Zeichen geben ===');
{
  const z = R.neueRunde(PLATINE, kinder(2), 1);
  pruefe(R.befehl(z, 'k0', { art: 'schenke', an: 'k1' }).ok, 'ein Kind kann einem anderen Energie schenken');
  gleich([z.spieler[0].energie, z.spieler[1].energie], [125, 175], '25 Energie wandern von einem zum anderen');
  gleich(R.befehl(z, 'k0', { art: 'schenke', an: 'k0' }).ok, false, 'sich selbst schenken geht nicht');
  gleich(R.befehl(z, 'k0', { art: 'schenke', an: 'niemand' }).ok, false, 'Niemandem schenken geht nicht');
  z.spieler[0].energie = 10;
  gleich(R.befehl(z, 'k0', { art: 'schenke', an: 'k1' }).ok, false, 'wer keine 25 hat, kann nichts schenken');

  pruefe(R.befehl(z, 'k1', { art: 'signal', signal: 'hilfe', x: 4, y: 4 }).ok, 'ein Hilfe-Zeichen geht');
  gleich(R.befehl(z, 'k1', { art: 'signal', signal: 'schimpfen' }).ok, false, 'andere Zeichen gibt es nicht');
  const sig = R.nimmEreignisse(z).filter(function (e) { return e.art === 'signal'; });
  gleich(sig, [{ art: 'signal', spieler: 'k1', signal: 'hilfe', x: 4, y: 4 }], 'das Zeichen wird mit Ort gemeldet');
}

/* ============================================================ */
console.log('\n=== TEST: Bereit und die Wellen ===');
{
  const allein = R.neueRunde(PLATINE, kinder(1), 1);
  R.befehl(allein, 'k0', { art: 'bereit' });
  gleich(allein.status, 'welle', 'allein: »Los!« startet die erste Welle');
  gleich(allein.welle, 1, 'es ist Welle 1');

  const team = R.neueRunde(PLATINE, kinder(2), 1);
  R.befehl(team, 'k0', { art: 'bereit' });
  gleich(team.status, 'aufbau', 'im Team reicht ein Kind nicht');
  R.befehl(team, 'k1', { art: 'bereit' });
  gleich(team.status, 'welle', 'wenn beide bereit sind, geht es los');

  const weg = R.neueRunde(PLATINE, kinder(2), 1);
  R.befehl(weg, 'k0', { art: 'bereit' });
  R.setzeDa(weg, 'k1', false);
  sekunden(weg, 0.1);
  gleich(weg.status, 'welle', 'ist das andere Kind weg (Tablet eingeschlafen), geht es trotzdem los');

  const uhr = R.neueRunde(PLATINE, kinder(2), 1);
  sekunden(uhr, 59);
  gleich(uhr.status, 'aufbau', 'nach 59 Sekunden wird im Team noch gebaut');
  sekunden(uhr, 2);
  gleich(uhr.status, 'welle', 'nach 60 Sekunden kommt die erste Welle von selbst');

  // Früher starten bringt Energie
  const frueh = R.neueRunde(PLATINE, kinder(1), 1);
  frueh.spieler[0].energie = 2000;
  for (const p of gutePlaetze(PLATINE).slice(0, 8)) R.befehl(frueh, 'k0', { art: 'baue', typ: 'laser', x: p.x, y: p.y });
  R.befehl(frueh, 'k0', { art: 'bereit' });
  let n = 0;
  while (frueh.status !== 'aufbau' && n++ < 2000) R.rechne(frueh, R.SCHRITT);
  gleich(frueh.status, 'aufbau', 'nach Welle 1 ist wieder Bauzeit');
  gleich(frueh.countdown, 15, 'allein gibt es 15 Sekunden Bauzeit');
  const vorher = frueh.spieler[0].energie;
  sekunden(frueh, 5);
  R.befehl(frueh, 'k0', { art: 'bereit' });
  gleich(frueh.spieler[0].energie - vorher, 10, 'wer 10 Sekunden früher startet, bekommt 10 Energie');
  gleich(frueh.welle, 2, 'und Welle 2 läuft');
}

/* ============================================================ */
console.log('\n=== TEST: Glitchies ===');
{
  // Ein Teiler wird zu zwei Minis
  const z = R.neueRunde(PLATINE, kinder(1), 1);
  z.status = 'welle';
  z.welle = 1;
  z.warteschlange = [{ typ: 'teiler', warte: 0 }];
  R.rechne(z, R.SCHRITT);
  gleich(z.glitchies.map(function (g) { return g.typ; }), ['teiler'], 'ein Teiler läuft los');
  z.spieler[0].energie = 500;
  R.befehl(z, 'k0', { art: 'baue', typ: 'laser', x: 1, y: 2 });
  R.befehl(z, 'k0', { art: 'baue', typ: 'laser', x: 2, y: 2 });
  let teilte = false;
  for (let i = 0; i < 200 && !teilte; i++) {
    R.rechne(z, R.SCHRITT);
    teilte = z.glitchies.filter(function (g) { return g.typ === 'mini'; }).length === 2;
  }
  pruefe(teilte, 'entstört wird der Teiler zu zwei Minis');

  // Mehr Kinder = zähere Glitchies
  function hpBei(anzahl) {
    // Eine Karte ohne eigene staerke — so zählt nur die Zahl der Kinder
    const t = R.neueRunde({ id: 'test', raster: PLATINE.raster, wellen: 'normal' }, kinder(anzahl), 1);
    R.befehl(t, 'k0', { art: 'bereit' });
    for (let i = 1; i < anzahl; i++) R.befehl(t, 'k' + i, { art: 'bereit' });
    R.rechne(t, R.SCHRITT);
    return t.glitchies[0].hpMax;
  }
  gleich([hpBei(1), hpBei(2), hpBei(4)], [28, 45, 73], 'mit 1, 2 und 4 Kindern hat ein Pixel 28, 45 und 73 Leben');

  // Ohne Türme kommt alles am Kern an
  const leer = R.neueRunde(PLATINE, kinder(1), 1);
  R.befehl(leer, 'k0', { art: 'bereit' });
  let kernTreffer = 0;
  for (let i = 0; i < 2000 && leer.status === 'welle'; i++) {
    R.rechne(leer, R.SCHRITT);
    kernTreffer += R.nimmEreignisse(leer).filter(function (e) { return e.art === 'kern'; }).length;
  }
  gleich(kernTreffer, 10, 'ohne Türme erreichen alle 10 Glitchies der ersten Welle den Kern');
  gleich(leer.herzen, 10, 'der Kern hat dann nur noch 10 Herzen');

  // Eine Bass-Box bremst
  const bass = R.neueRunde(PLATINE, kinder(1), 1);
  R.befehl(bass, 'k0', { art: 'baue', typ: 'bass', x: 2, y: 2 });
  R.befehl(bass, 'k0', { art: 'bereit' });
  let gebremst = false;
  for (let i = 0; i < 100 && !gebremst; i++) {
    R.rechne(bass, R.SCHRITT);
    gebremst = R.ansicht(bass).glitchies.some(function (g) { return g.langsam; });
  }
  pruefe(gebremst, 'die Bass-Box bremst Glitchies in ihrer Nähe');
}

/* ============================================================ */
console.log('\n=== TEST: Eine ganze Runde ===');
{
  const z = spieleMitBot(PLATINE, 1, 7, true);
  gleich(z.status, 'gewonnen', 'ein geschickter Bot gewinnt die Platine');
  // Drei Sterne sind auch für Geübte nicht geschenkt — der Glitch-Pegel heizt ein
  pruefe(z.ergebnis.sterne >= 2, 'mit mindestens zwei Sternen (' + z.ergebnis.sterne + ')');
  pruefe(z.ergebnis.punkte > 1000, 'und vielen Punkten (' + z.ergebnis.punkte + ')');
  gleich(z.ergebnis.team, [{ name: 'Kind0', avatar: '🦊' }], 'das Ergebnis nennt das Team');
  gleich(R.befehl(z, 'k0', { art: 'bereit' }).ok, false, 'nach dem Ende nimmt das Spiel keine Befehle mehr an');

  const team = spieleMitBot(PLATINE, 3, 7, true);
  gleich(team.status, 'gewonnen', 'zu dritt gewinnt der Bot auch');

  const faul = spieleMitBot(PLATINE, 1, 7, false);
  gleich(faul.status, 'verloren', 'ohne Türme geht die Runde verloren');
  gleich(faul.herzen, 0, 'dann ist der Kern leer');
  gleich(faul.ergebnis.sterne, 0, 'und es gibt keine Sterne');

  // Jede eingebaute Karte muss zu schaffen sein (der Glitch-Pegel passt
  // sich dabei an!) — und ohne Türme verloren gehen
  for (const karte of K.KARTEN) {
    const sieg = geuebtGewinnt(karte, 3);
    pruefe(sieg !== null, 'ein geübter Bot gewinnt allein auf "' + karte.name + '"' +
           (sieg ? ' (' + sieg.herzen + ' Herzen, höchster Pegel ' + sieg.pegelMax + ')' : ''));
    gleich(spieleMitBot(karte, 2, 3, false).status, 'verloren', 'ohne Türme geht "' + karte.name + '" verloren');
  }

  const zaeh = R.neueRunde(K.karteNachId('turbo'), kinder(1), 1);
  pruefe(zaeh.staerke > 1, 'im Turbo-Tunnel sind die Glitchies zäher (' + zaeh.staerke + ')');
  const zuZaeh = R.neueRunde({ id: 'x', raster: PLATINE.raster, staerke: 99 }, kinder(1), 1);
  gleich(zuZaeh.staerke, 3, 'aber höchstens dreimal so zäh');

  const neu = spieleMitBot(PLATINE, 1, 5, true, ['laser', 'konfetti', 'bass', 'antenne', 'akku', 'spuler', 'blitz']);
  gleich(neu.status, 'gewonnen', 'ein Bot, der die neuen Türme mitbaut, gewinnt die Platine auch');

  const profi = geuebtGewinnt(K.karteNachId('marathon'), 3);
  gleich(profi && [profi.status, profi.ergebnis.welle, profi.ergebnis.wellen], ['gewonnen', 12, 12],
         'auf dem Mega-Marathon gewinnt man erst nach 12 Wellen');
}

/* ============================================================ */
console.log('\n=== TEST: Der Glitch-Pegel ===');
{
  /* Eine Welle »durchspielen«: Herzen am Ende und wie weit der weiteste kam */
  function welleVorbei(z, verloren, weitester) {
    z.status = 'welle';
    z.welle = Math.min(z.welle + 1, z.wellenGesamt - 1);
    z.herzenBeiWellenStart = z.herzen;
    z.herzen -= verloren;
    z.weitester = weitester === undefined ? 0.3 : weitester;
    z.warteschlange = [];
    z.glitchies = [];
    R.rechne(z, R.SCHRITT);         // keine Glitchies mehr → Welle geschafft
    return R.nimmEreignisse(z).filter(function (e) { return e.art === 'pegel'; });
  }

  const z = R.neueRunde(PLATINE, kinder(1), 1);
  gleich([z.pegel, R.ansicht(z).pegel], [0, 0], 'eine Runde beginnt bei Pegel 0');
  const hoch = welleVorbei(z, 0);
  gleich([z.pegel, hoch], [1, [{ art: 'pegel', pegel: 1, hoch: true }]], 'locker geschafft (kein Herz verloren) → Pegel 1, und es wird angesagt');
  welleVorbei(z, 0, 0.95);
  gleich(z.pegel, 1, 'kam ein Glitchie bis kurz vor den Kern, bleibt der Pegel — das war knapp');
  welleVorbei(z, 2);
  gleich(z.pegel, 1, '1 oder 2 verlorene Herzen: der Pegel bleibt');
  const runter = welleVorbei(z, 3);
  gleich([z.pegel, runter], [0, [{ art: 'pegel', pegel: 0, hoch: false }]], '3 verlorene Herzen → Pegel −1');

  // Unter 0 hilft das Spiel leise
  const leise = welleVorbei(z, 4);
  gleich([z.pegel, R.ansicht(z).pegel, leise], [-1, 0, []], 'unter 0 wird es leiser leichter: die Anzeige bleibt bei 0, nichts wird angesagt');
  welleVorbei(z, 7);
  gleich(z.pegel, R.PEGEL_MIN, 'viele verlorene Herzen (6 und mehr) → gleich 2 runter, aber nie unter ' + R.PEGEL_MIN);

  const heiss = R.neueRunde(PLATINE, kinder(1), 1);
  for (let i = 0; i < 15; i++) { heiss.herzen = 20; welleVorbei(heiss, 0); }
  gleich(heiss.pegel, R.PEGEL_MAX, 'höher als ' + R.PEGEL_MAX + ' geht es nicht');

  // Start-Pegel aus früheren Runden
  gleich([R.neueRunde(PLATINE, kinder(1), 1, 4).pegel, R.neueRunde(PLATINE, kinder(1), 1, 99).pegel,
          R.neueRunde(PLATINE, kinder(1), 1, -3).pegel, R.neueRunde(PLATINE, kinder(1), 1, 2.5).pegel],
         [4, R.PEGEL_MAX, 0, 0], 'der Start-Pegel liegt immer zwischen 0 und ' + R.PEGEL_MAX);

  // Was der Pegel ausmacht: mehr Leben, mehr Glitchies — aber nur ein Boss
  const ohneStaerke = { id: 'test', raster: PLATINE.raster, wellen: 'profi' };
  function ersteWelle(startPegel) {
    const t = R.neueRunde(ohneStaerke, kinder(1), 1, startPegel);
    R.befehl(t, 'k0', { art: 'bereit' });
    R.rechne(t, R.SCHRITT);
    return t;
  }
  const kalt = ersteWelle(0), warm = ersteWelle(2);
  gleich(warm.glitchies[0].hpMax, Math.round(kalt.glitchies[0].hpMax * (1 + 2 * R.PEGEL_HP)),
         'bei Pegel 2 haben die Glitchies ' + Math.round(2 * R.PEGEL_HP * 100) + ' % mehr Leben');
  pruefe(warm.warteschlange.length > kalt.warteschlange.length, 'und es kommen mehr (' +
         (kalt.warteschlange.length + 1) + ' → ' + (warm.warteschlange.length + 1) + ')');
  const boss = R.neueRunde(ohneStaerke, kinder(1), 1, R.PEGEL_MAX);
  boss.welle = 11;
  R.befehl(boss, 'k0', { art: 'bereit' });
  gleich(boss.warteschlange.filter(function (g) { return g.typ === 'mega'; }).length + boss.glitchies.filter(function (g) { return g.typ === 'mega'; }).length,
         2, 'auch ganz heiß gibt es in der letzten Profi-Welle nur zwei Mega-Glitches');

  // Heiß spielen bringt mehr Punkte
  function punkteFuerEinen(startPegel) {
    const t = ersteWelle(startPegel);
    t.glitchies[0].hp = 1;
    t.spieler[0].energie = 500;
    R.befehl(t, 'k0', { art: 'baue', typ: 'laser', x: 1, y: 2 });
    for (let i = 0; i < 60 && t.statistik.entstoert === 0; i++) R.rechne(t, R.SCHRITT);
    return t.punkte;
  }
  pruefe(punkteFuerEinen(3) > punkteFuerEinen(0), 'ein Glitchie bei Pegel 3 bringt mehr Punkte als bei Pegel 0 (' +
         punkteFuerEinen(3) + ' statt ' + punkteFuerEinen(0) + ')');

  // Das Ergebnis nennt den Pegel
  const ganz = spieleMitBot(PLATINE, 1, 7, true);
  pruefe(Number.isInteger(ganz.ergebnis.pegel) && ganz.ergebnis.pegel >= 0, 'das Ergebnis nennt den Pegel am Ende (' + ganz.ergebnis.pegel + ')');
  pruefe(ganz.ergebnis.pegelMax >= 3, 'ein geschickter Bot heizt die Platine richtig auf (höchster Pegel ' + ganz.ergebnis.pegelMax + ')');
  const anfaenger = BOT.spiele(K, R, PLATINE, { art: 'kind', seed: 2 });
  pruefe(anfaenger.pegelMax < ganz.ergebnis.pegelMax, 'ein Kind, das wild baut, bleibt kühler (höchster Pegel ' + anfaenger.pegelMax + ')');
}

/* ============================================================ */
console.log('\n=== TEST: Die neuen Türme ===');
{
  /* Einen Glitchie direkt auf den Weg setzen (bei s Feldern) */
  function setze(z, typ, s) {
    const daten = K.GLITCHIES[typ];
    const pos = K.punktAufWeg(z.wege[0], s);
    const g = { id: z.naechsteId++, typ: typ, weg: 0, s: s, hp: daten.hp, hpMax: daten.hp,
                langsam: 0, langsamBis: 0, x: pos.x, y: pos.y, fertig: false, gespult: 0,
                schild: daten.schild || 0, gefangenBis: 0, heilUhr: daten.heilt ? daten.heilt.alle : 0,
                entdeckt: false, licht: 0 };
    z.glitchies.push(g);
    return g;
  }
  /* Festhalten (wie in einer Seifenblase), damit er an seinem Platz bleibt */
  function festhalten(g) { g.gefangenBis = 1e9; return g; }
  /* Rechnen und alle Ereignisse einsammeln */
  function rechneSek(z, sek) {
    const alle = [];
    for (let i = 0; i < Math.round(sek / R.SCHRITT); i++) {
      R.rechne(z, R.SCHRITT);
      for (const e of R.nimmEreignisse(z)) alle.push(e);
    }
    return alle;
  }
  function welleLaeuft(anzahl) {
    const z = R.neueRunde(PLATINE, kinder(anzahl || 1), 1);
    z.status = 'welle';
    z.welle = 1;
    z.spieler.forEach(function (sp) { sp.energie = 1000; });
    return z;
  }
  /* Rechnen, bis ein bestimmtes Ereignis kommt (höchstens 5 Sekunden) */
  function bisEreignis(z, art) {
    for (let i = 0; i < 100; i++) {
      R.rechne(z, R.SCHRITT);
      const e = R.nimmEreignisse(z).find(function (x) { return x.art === art; });
      if (e) return e;
    }
    return null;
  }

  // Konfetti-Kanone: trifft alle rund um den Einschlag
  {
    const z = welleLaeuft();
    R.befehl(z, 'k0', { art: 'baue', typ: 'konfetti', x: 3, y: 2 });
    const a = setze(z, 'pixel', 3.0), b = setze(z, 'pixel', 2.5), weit = setze(z, 'pixel', 12);
    const e = bisEreignis(z, 'konfetti');
    pruefe(e !== null, 'die Konfetti-Kanone schießt');
    gleich([a.hpMax - a.hp, b.hpMax - b.hp], [12, 12], 'die Bombe trifft beide Glitchies, die nah beieinander sind');
    gleich(weit.hp, weit.hpMax, 'einer, der weit weg ist, bekommt nichts ab');
  }

  // Funk-Antenne: nimmt den Zähesten, nicht den Vordersten
  {
    const z = welleLaeuft();
    R.befehl(z, 'k0', { art: 'baue', typ: 'antenne', x: 3, y: 2 });
    const vorne = setze(z, 'pixel', 5), dick = setze(z, 'brummer', 2);
    const e = bisEreignis(z, 'antenne');
    pruefe(e !== null, 'die Funk-Antenne funkt');
    gleich([dick.hpMax - dick.hp, vorne.hp === vorne.hpMax], [45, true], 'sie trifft den dicken Brummer mit 45 — der Pixel vorne bleibt heil');
    gleich(K.TUERME.antenne.stufen[0].reichweite > 2 * K.TUERME.laser.stufen[0].reichweite * 0.8, true, 'sie reicht viel weiter als ein Laser');
  }

  // Rückspuler: ein Stück zurück, aber jeden höchstens 3-mal — den Boss nur halb so weit
  {
    const z = welleLaeuft();
    R.befehl(z, 'k0', { art: 'baue', typ: 'spuler', x: 3, y: 2 });
    const g = setze(z, 'pixel', 3);
    const vorher = g.s;
    const e = bisEreignis(z, 'spulen');
    pruefe(e !== null && g.s < vorher - 1, 'der Rückspuler spult den Glitchie zurück (von ' + vorher + ' auf ' + g.s.toFixed(2) + ')');
    gleich(g.gespult, 1, 'das wird mitgezählt');
    gleich(g.hp, g.hpMax, 'wehtun tut es nicht');

    g.gespult = K.MAX_ZURUECKSPULEN;
    z.tuerme[0].abklingen = 0;
    gleich(bisEreignis(z, 'spulen'), null, 'wer schon ' + K.MAX_ZURUECKSPULEN + '-mal zurückgespult wurde, läuft einfach weiter');

    const boss = welleLaeuft();
    R.befehl(boss, 'k0', { art: 'baue', typ: 'spuler', x: 3, y: 2 });
    const mega = setze(boss, 'mega', 3);
    R.rechne(boss, R.SCHRITT);
    const weit = 3 + K.GLITCHIES.mega.tempo * R.SCHRITT - mega.s;
    pruefe(Math.abs(weit - K.TUERME.spuler.stufen[0].zurueck / 2) < 0.001, 'den Mega-Glitch schafft er nur halb so weit zurück');
  }

  // Akku-Station: kämpft nicht, bringt aber nach jeder Welle Energie — nur dem eigenen Kind
  {
    const z = R.neueRunde(PLATINE, kinder(2), 1);
    const akku = R.befehl(z, 'k0', { art: 'baue', typ: 'akku', x: 3, y: 2 });
    R.nimmEreignisse(z);
    const vorher = z.spieler.map(function (sp) { return sp.energie; });
    R.befehl(z, 'k0', { art: 'bereit' });
    R.befehl(z, 'k1', { art: 'bereit' });
    const alle = [];
    for (let i = 0; i < 3000 && z.status === 'welle'; i++) {
      R.rechne(z, R.SCHRITT);
      for (const e of R.nimmEreignisse(z)) alle.push(e);
    }
    gleich(z.status, 'aufbau', 'die erste Welle ist vorbei');
    gleich(alle.filter(function (e) { return e.turm === akku.turm; }).map(function (e) { return e.art; }), ['ertrag'],
           'die Akku-Station schießt nie — sie meldet nur ihren Ertrag');
    const bonus = R.wellenBonus(1);
    gleich(z.spieler.map(function (sp, i) { return sp.energie - vorher[i]; }), [bonus + 15, bonus],
           'am Ende der Welle bekommt nur ihr Kind 15 Energie extra');
    z.spieler[0].energie = 1000;
    R.befehl(z, 'k0', { art: 'verbessere', turm: akku.turm });
    R.befehl(z, 'k0', { art: 'verbessere', turm: akku.turm });
    gleich(K.TUERME.akku.stufen[z.tuerme[0].stufe].ertrag, 45, 'ganz oben bringt sie 45 pro Welle');
  }

  // Robo: der Blechhelm schluckt 4 von jedem Treffer, aber nie alles
  {
    const z = welleLaeuft();
    R.befehl(z, 'k0', { art: 'baue', typ: 'laser', x: 3, y: 2 });
    const robo = setze(z, 'robo', 3);
    bisEreignis(z, 'schuss');
    gleich(robo.hpMax - robo.hp, K.TUERME.laser.stufen[0].schaden - K.GLITCHIES.robo.panzer, 'ein Laser macht beim Robo 4 weniger Schaden');

    const b = welleLaeuft();
    R.befehl(b, 'k0', { art: 'baue', typ: 'bass', x: 3, y: 2 });
    const r2 = setze(b, 'robo', 3);
    bisEreignis(b, 'puls');
    gleich(r2.hpMax - r2.hp, 1, 'ein kleiner Bass-Wumms macht immer noch 1 Schaden');
  }

  // Flatterling: fliegt — Bass-Box und Konfetti-Kanone wirken nur am Boden
  {
    const z = welleLaeuft();
    R.befehl(z, 'k0', { art: 'baue', typ: 'bass', x: 3, y: 2 });
    const flieger = festhalten(setze(z, 'flatterling', 3)), pixel = festhalten(setze(z, 'pixel', 3.3));
    bisEreignis(z, 'puls');
    gleich([flieger.hp === flieger.hpMax, pixel.hp < pixel.hpMax], [true, true], 'die Bass-Box trifft den Pixel, aber nicht den Flatterling');

    const k = welleLaeuft();
    R.befehl(k, 'k0', { art: 'baue', typ: 'konfetti', x: 3, y: 2 });
    const f2 = festhalten(setze(k, 'flatterling', 3));
    gleich([rechneSek(k, 3).filter(function (e) { return e.art === 'konfetti'; }).length, f2.hp], [0, f2.hpMax],
           'auf einen Flatterling allein schießt die Konfetti-Kanone gar nicht erst');

    const l = welleLaeuft();
    R.befehl(l, 'k0', { art: 'baue', typ: 'laser', x: 3, y: 2 });
    const f3 = festhalten(setze(l, 'flatterling', 3));
    bisEreignis(l, 'schuss');
    pruefe(f3.hp < f3.hpMax, 'ein Laser trifft Fliegende ganz normal');
  }

  // Schildi: die Blase schluckt die ersten 3 Treffer ganz
  {
    const z = welleLaeuft();
    R.befehl(z, 'k0', { art: 'baue', typ: 'laser', x: 3, y: 2 });
    const s = festhalten(setze(z, 'schildi', 3));
    gleich(R.ansicht(z).glitchies[0].schild, 3, 'die Ansicht zeigt die 3 Schild-Treffer');
    for (let i = 0; i < 3; i++) bisEreignis(z, 'schuss');
    gleich([s.schild, s.hp], [0, s.hpMax], 'nach 3 Laser-Schüssen ist die Blase weg — aber er hat noch keinen Schaden');
    bisEreignis(z, 'schuss');
    gleich(s.hpMax - s.hp, K.TUERME.laser.stufen[0].schaden, 'der vierte Schuss trifft voll');

    const a = welleLaeuft();
    R.befehl(a, 'k0', { art: 'baue', typ: 'antenne', x: 3, y: 2 });
    const s2 = festhalten(setze(a, 'schildi', 3));
    bisEreignis(a, 'antenne');
    gleich([s2.schild, s2.hp], [2, s2.hpMax], 'auch ein dicker Antennen-Treffer verpufft in der Blase');
  }

  // Tarni: nur aus der Nähe zu sehen — oder im Scheinwerferlicht
  {
    const z = welleLaeuft();
    R.befehl(z, 'k0', { art: 'baue', typ: 'laser', x: 3, y: 2 });
    const t = festhalten(setze(z, 'tarni', 1));      // 2,2 Felder weg: in Reichweite, aber zu weit zum Sehen
    gleich(rechneSek(z, 2).filter(function (e) { return e.art === 'schuss'; }).length, 0,
           'einen Tarni in 2,2 Feldern Abstand sieht der Laser nicht (sehen kann er nur ' + K.TARN_NAH + ' weit)');
    R.befehl(z, 'k0', { art: 'baue', typ: 'scheinwerfer', x: 2, y: 2 });
    bisEreignis(z, 'schuss');
    gleich(t.hpMax - t.hp, Math.round(K.TUERME.laser.stufen[0].schaden * (1 + K.TUERME.scheinwerfer.stufen[0].licht)),
           'im Scheinwerferlicht sieht der Laser ihn — und trifft 25 % stärker');
    const v = R.ansicht(z).glitchies[0];
    gleich([v.entdeckt, v.licht], [true, true], 'die Ansicht weiß, dass er entdeckt ist und im Licht steht');

    const nah = welleLaeuft();
    R.befehl(nah, 'k0', { art: 'baue', typ: 'laser', x: 2, y: 2 });
    const t2 = festhalten(setze(nah, 'tarni', 2));    // direkt neben dem Turm
    bisEreignis(nah, 'schuss');
    pruefe(t2.hp < t2.hpMax, 'direkt neben dem Turm wird ein Tarni auch ohne Licht getroffen');
  }

  // Heili: heilt alle 2 Sekunden die anderen um sich herum
  {
    const z = welleLaeuft();
    const heili = festhalten(setze(z, 'heili', 3)), pixel = festhalten(setze(z, 'pixel', 3.5));
    pixel.hp = 10;
    heili.hp = 20;
    const e = rechneSek(z, 2.1).filter(function (x) { return x.art === 'heilen'; });
    gleich([e.length, pixel.hp, heili.hp], [1, 10 + Math.round(28 * K.GLITCHIES.heili.heilt.anteil), 20],
           'nach 2 Sekunden heilt der Heili den Pixel neben sich (sich selbst aber nicht)');
  }

  // Blasen-Pumpe: hält den vordersten fest — den Boss aber nicht
  {
    const z = welleLaeuft();
    R.befehl(z, 'k0', { art: 'baue', typ: 'blase', x: 3, y: 2 });
    const g = setze(z, 'pixel', 2.5);
    bisEreignis(z, 'blase');
    const s0 = g.s;
    gleich(R.ansicht(z).glitchies[0].gefangen, true, 'der Pixel steckt in einer Seifenblase');
    rechneSek(z, 1);
    gleich(g.s, s0, 'und kommt eine Sekunde lang nicht vom Fleck');
    rechneSek(z, 0.5);
    pruefe(g.s > s0, 'danach läuft er weiter');

    const b = welleLaeuft();
    R.befehl(b, 'k0', { art: 'baue', typ: 'blase', x: 3, y: 2 });
    setze(b, 'mega', 2.5);
    gleich(rechneSek(b, 2).filter(function (e) { return e.art === 'blase'; }).length, 0, 'der Mega-Glitch ist zu groß für eine Seifenblase');
  }

  // Prisma-Strahl: wird heißer, je länger er denselben trifft
  {
    const z = welleLaeuft();
    R.befehl(z, 'k0', { art: 'baue', typ: 'prisma', x: 3, y: 2 });
    const dick = festhalten(setze(z, 'brummer', 3));
    const strahlen = rechneSek(z, 2).filter(function (e) { return e.art === 'prisma'; });
    gleich(strahlen.slice(0, 6).map(function (e) { return e.hitze; }), [0, 1, 2, 3, 4, 4], 'der Strahl wird bis zu 4 Stufen heißer');
    const vorher = dick.hp;
    bisEreignis(z, 'prisma');
    gleich(vorher - dick.hp, K.TUERME.prisma.stufen[0].schaden * (1 + K.PRISMA_MAX_HITZE * K.PRISMA_HITZE_JE),
           'ganz heiß macht er 3-mal so viel Schaden');
    const anderer = festhalten(setze(z, 'pixel', 4));
    dick.fertig = true;     // der Brummer ist weg …
    const neu = bisEreignis(z, 'prisma');
    gleich([neu.hitze, anderer.hp < anderer.hpMax], [0, true], '… ein neues Ziel fängt wieder kalt an');
  }

  /* ============================================================ */
  console.log('\n=== TEST: Burg-Wächter ===');
  const DORFWEG = K.karteNachId('dorfweg');
  function burgWelle() {
    const z = R.neueRunde(DORFWEG, kinder(1), 1);
    z.status = 'welle';
    z.welle = 1;
    z.spieler[0].energie = 1000;
    return z;
  }
  {
    const z = R.neueRunde(DORFWEG, kinder(1), 1);
    gleich([z.welt, z.wellenGesamt], ['burg', 10], 'der Dorfweg liegt in der Burg-Welt und hat 10 Wellen');
    gleich(R.befehl(z, 'k0', { art: 'baue', typ: 'laser', x: 3, y: 2 }).fehler, 'Diesen Turm gibt es in dieser Welt nicht.',
           'in der Burg gibt es keine Pixel-Laser');
    pruefe(R.befehl(z, 'k0', { art: 'baue', typ: 'bogen', x: 3, y: 2 }).ok, 'aber Bogentürme');
    gleich(R.befehl(R.neueRunde(PLATINE, kinder(1), 1), 'k0', { art: 'baue', typ: 'bogen', x: 2, y: 2 }).ok, false,
           'und in Neon keine Bogentürme');
    gleich(R.befehl(z, 'k0', { art: 'baue', typ: 'armbrust', x: 4, y: 2 }).fehler, 'Nicht genug Gold — du brauchst 120 🪙.',
           'in der Burg bezahlt man mit Gold');
    const team = R.neueRunde(DORFWEG, kinder(2), 1);
    team.spieler[0].energie = 10;
    gleich(R.befehl(team, 'k0', { art: 'schenke', an: 'k1' }).fehler, 'Du hast keine 25 🪙 zum Verschenken.', 'und schenkt sich Gold');

    // Ein Wellenplan aus der anderen Welt wird nicht benutzt
    const falsch = R.neueRunde({ id: 'eigene', raster: DORFWEG.raster, welt: 'burg', wellen: 'normal' }, kinder(1), 1);
    R.befehl(falsch, 'k0', { art: 'bereit' });
    R.rechne(falsch, R.SCHRITT);
    gleich(falsch.glitchies.map(function (g) { return g.typ; }), ['kobold'], 'eine Burg-Karte mit Neon-Wellen bekommt trotzdem Kobolde');
    const ohne = R.neueRunde({ id: 'eigene', raster: PLATINE.raster }, kinder(1), 1);
    gleich(ohne.welt, 'neon', 'eine Karte ohne Welt (alte eigene Karte) liegt in Neon');
  }

  // Jede Burg-Art tut dasselbe wie in Neon — und meldet dasselbe Ereignis
  const EREIGNIS = { schuss: 'schuss', kette: 'blitz', strahlen: 'disco', bombe: 'konfetti', fern: 'antenne',
                     dauer: 'prisma', fang: 'blase', zurueck: 'spulen', puls: 'puls' };
  for (const art of Object.keys(EREIGNIS)) {
    const z = burgWelle();
    const typ = K.turmFuerArt('burg', art);
    R.befehl(z, 'k0', { art: 'baue', typ: typ, x: 3, y: 2 });
    const g = setze(z, 'kobold', 3);
    if (art !== 'fang' && art !== 'zurueck') festhalten(g);
    const vorher = g.s;
    const e = bisEreignis(z, EREIGNIS[art]);
    const wirkt = art === 'fang' ? R.ansicht(z).glitchies[0].gefangen === true
                : art === 'zurueck' ? g.s < vorher
                : g.hp < g.hpMax;
    pruefe(e !== null && wirkt, K.TUERME[typ].name + ' (' + art + ') meldet »' + EREIGNIS[art] + '« und wirkt auf den Kobold');
  }
  {
    // Leuchtfeuer: Schleicher sieht man nur aus der Nähe — oder im Licht
    const z = burgWelle();
    R.befehl(z, 'k0', { art: 'baue', typ: 'bogen', x: 3, y: 2 });
    const s = festhalten(setze(z, 'schleicher', 1));
    gleich(rechneSek(z, 2).filter(function (e) { return e.art === 'schuss'; }).length, 0, 'einen Schleicher in 2,2 Feldern sieht der Bogenturm nicht');
    R.befehl(z, 'k0', { art: 'baue', typ: 'leuchtfeuer', x: 2, y: 2 });
    bisEreignis(z, 'schuss');
    gleich(s.hpMax - s.hp, Math.round(K.TUERME.bogen.stufen[0].schaden * (1 + K.TUERME.leuchtfeuer.stufen[0].licht)),
           'im Licht vom Leuchtfeuer trifft er ihn — und 25 % stärker');

    // Eisturm: nur am Boden
    const e = burgWelle();
    R.befehl(e, 'k0', { art: 'baue', typ: 'eis', x: 3, y: 2 });
    const flieger = festhalten(setze(e, 'flederich', 3)), kobold = festhalten(setze(e, 'kobold', 3.3));
    bisEreignis(e, 'puls');
    gleich([flieger.hp === flieger.hpMax, kobold.hp < kobold.hpMax, R.ansicht(e).glitchies[1].langsam],
           [true, true, true], 'der Eisturm friert den Kobold ein, aber nicht den Flederich');

    // Goldmine: nach der Welle Gold für ihr Kind
    const m = R.neueRunde(DORFWEG, kinder(1), 1);
    const mine = R.befehl(m, 'k0', { art: 'baue', typ: 'mine', x: 3, y: 2 });
    R.nimmEreignisse(m);
    R.befehl(m, 'k0', { art: 'bereit' });
    const alle = [];
    for (let i = 0; i < 3000 && m.status === 'welle'; i++) {
      R.rechne(m, R.SCHRITT);
      for (const x of R.nimmEreignisse(m)) alle.push(x);
    }
    gleich(alle.filter(function (x) { return x.turm === mine.turm; }).map(function (x) { return [x.art, x.energie]; }), [['ertrag', 15]],
           'die Goldmine schürft nach der Welle 15 Gold');

    // Glibber teilt sich in zwei Glibberchen, der Koboldkönig ist zu groß fürs Netz
    const t = burgWelle();
    R.befehl(t, 'k0', { art: 'baue', typ: 'bogen', x: 3, y: 2 });
    const glibber = setze(t, 'glibber', 3);
    glibber.hp = 1;
    bisEreignis(t, 'entstoert');
    gleich(t.glitchies.filter(function (g) { return g.typ === 'glibberchen'; }).length, 2, 'aus einem Glibber werden zwei Glibberchen');
    const n = burgWelle();
    R.befehl(n, 'k0', { art: 'baue', typ: 'netzwerfer', x: 3, y: 2 });
    setze(n, 'koenig', 2.5);
    gleich(rechneSek(n, 2).filter(function (x) { return x.art === 'blase'; }).length, 0, 'der Koboldkönig ist zu groß für ein Netz');
  }
  {
    const z = spieleMitBot(DORFWEG, 1, 7, true);
    gleich([z.status, z.ergebnis.welt, z.ergebnis.karte], ['gewonnen', 'burg', 'dorfweg'], 'das Ergebnis nennt Welt und Karte');
  }
}

/* ============================================================ */
console.log('\n=== TEST: Mehrere Räume stören sich nicht ===');
{
  // Allein gerechnet ...
  const a1 = spieleMitBot(PLATINE, 2, 11, true);
  const b1 = spieleMitBot(PLATINE, 1, 99, true);

  // ... und verschränkt: erst ein Stück a, dann ein Stück b, usw.
  const a2 = R.neueRunde(PLATINE, kinder(2), 11);
  const b2 = R.neueRunde(PLATINE, kinder(1), 99);
  const orteA = gutePlaetze(PLATINE).slice(0, 14);
  R.befehl(a2, 'k0', { art: 'baue', typ: 'laser', x: orteA[0].x, y: orteA[0].y });
  R.befehl(b2, 'k0', { art: 'baue', typ: 'laser', x: orteA[0].x, y: orteA[0].y });
  for (const s of a2.spieler) R.befehl(a2, s.id, { art: 'bereit' });
  R.befehl(b2, 'k0', { art: 'bereit' });
  for (let i = 0; i < 300; i++) { R.rechne(a2, R.SCHRITT); R.rechne(b2, R.SCHRITT); }

  const a3 = R.neueRunde(PLATINE, kinder(2), 11);
  R.befehl(a3, 'k0', { art: 'baue', typ: 'laser', x: orteA[0].x, y: orteA[0].y });
  for (const s of a3.spieler) R.befehl(a3, s.id, { art: 'bereit' });
  for (let i = 0; i < 300; i++) R.rechne(a3, R.SCHRITT);

  gleich(JSON.stringify(R.ansicht(a2)) === JSON.stringify(R.ansicht(a3)), true,
         'ein Raum rechnet gleich, egal ob nebenher ein zweiter läuft');
  pruefe(a1.status === 'gewonnen' && b1.status === 'gewonnen', 'beide Bot-Runden laufen bis zum Ende durch');
}

/* ============================================================ */
console.log('\n=== TEST: Die Ansicht ===');
{
  const z = R.neueRunde(PLATINE, kinder(2), 1);
  R.befehl(z, 'k0', { art: 'baue', typ: 'laser', x: 2, y: 2 });
  R.befehl(z, 'k0', { art: 'bereit' });
  R.befehl(z, 'k1', { art: 'bereit' });
  sekunden(z, 3);
  const a = R.ansicht(z);
  pruefe(JSON.parse(JSON.stringify(a)).spieler.length === 2, 'die Ansicht lässt sich als JSON verschicken');
  gleich(Object.keys(a.tuerme[0]), ['id', 'typ', 'stufe', 'x', 'y', 'besitzer'], 'ein Turm hat genau diese Felder');
  gleich(Object.keys(a.glitchies[0]), ['id', 'typ', 'weg', 's', 'hp', 'langsam'], 'ein Glitchie hat genau diese Felder');
  pruefe(a.spieler.every(function (s) { return !('bereit' in s) || typeof s.bereit === 'boolean'; }), 'bereit ist ja oder nein');
  pruefe(JSON.stringify(a).length < 8000, 'die Ansicht ist klein (' + JSON.stringify(a).length + ' Zeichen)');
}

/* ============================================================ */
console.log('');
if (fehler === 0) {
  console.log('🎉 Alle Regel-Tests bestanden!');
} else {
  console.log('💥 ' + fehler + ' Regel-Test(s) fehlgeschlagen.');
  process.exit(1);
}
