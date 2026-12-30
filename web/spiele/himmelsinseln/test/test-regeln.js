/* Test: die Spielregeln im Einzelnen — an winzigen Inseln, auf denen
   immer nur eine Sache passiert. */
const { lade, pruefer } = require('./lade.js');
const { spieleDurch } = require('./bot.js');
const p = pruefer();
const H = lade();

function insel(raster, legende, mehr) {
  return Object.assign({ id: 'test', nr: 1, name: 'Test', boden: '.', raster: raster, zielzeit: 100,
    legende: Object.assign({ S: { art: 'start' }, C: { art: 'lager', id: 'c' } }, legende), quests: [], ausloeser: [] }, mehr);
}
function spiel(level, klassen, optionen) {
  return H.neuesSpiel(level, klassen.map((k, i) => ({ id: 'h' + i, name: 'Kind' + i, avatar: '🦊', held: Object.assign(H.neuerHeld(k), (optionen && optionen.held) || {}) })), 3, optionen);
}
function laufe(z, sek) { const e = []; for (let i = 0; i < sek / H.SCHRITT; i++) { H.rechne(z); for (const x of H.nimmEreignisse(z)) e.push(x); } return e; }
const hat = (e, art) => e.some((x) => x.art === art);
const LEER = ['S.........', '..........', '..........', '..........'];

console.log('\n=== TEST: Laufen und Befehle ===');
{
  const z = spiel(insel(LEER), ['windpfeil']);
  p.pruefe(H.befehl(z, 'h0', { art: 'geh', x: 8.5, y: 2.5 }).ok, 'losgehen');
  laufe(z, 4);
  p.pruefe(Math.hypot(z.helden[0].x - 8.5, z.helden[0].y - 2.5) < 0.05, 'und ankommen');
  for (const b of [null, 5, {}, { art: 'zaubern' }, { art: 'constructor' }, { art: 'geh', x: NaN, y: 1 }, { art: 'geh', x: '3', y: 1 }, { art: 'geh', x: 1e308 * 10, y: 0 },
    { art: 'angriff', id: 99 }, { art: 'benutze', id: '__proto__' }, { art: 'faehigkeit', nr: 'x' }, { art: 'anlegen', id: 'toString' }, { art: 'signal', zeichen: 'doof' }]) {
    let antwort; try { antwort = H.befehl(z, 'h0', b); } catch (e) { antwort = { absturz: e.message }; }
    p.pruefe(antwort.ok === false, 'Unsinn wird freundlich abgelehnt: ' + JSON.stringify(b));
  }
  p.pruefe(!H.befehl(z, 'fremd', { art: 'geh', x: 1, y: 1 }).ok, 'wer nicht mitspielt, darf nichts befehlen');
  H.befehl(z, 'h0', { art: 'geh', x: -500, y: 9999 });
  laufe(z, 5);
  p.pruefe(H.frei(z.karte, z.helden[0].x, z.helden[0].y), 'auch bei verrückten Zielen bleibt man auf der Insel');
}

console.log('\n=== TEST: Kämpfen ===');
{
  const w = { w: { wesen: 'wirbelwicht', gruppe: 'g' } };
  for (const k of H.KLASSEN_REIHE) {
    const z = spiel(insel(['S....w....', '..........'], w), [k]);
    H.befehl(z, 'h0', { art: 'angriff', id: z.wesen[0].id });
    const e = laufe(z, 12);
    p.pruefe(z.wesen.length === 0 && hat(e, 'besiegt'), H.KLASSEN[k].name + ' besiegt einen Wirbelwicht');
    p.pruefe(z.helden[0].held.ep === 6 && z.helden[0].held.gold > 20, '… und bekommt Erfahrung und Gold');
  }
  const z = spiel(insel(['S....k....', '..........'], { k: { wesen: 'donnerkaefer', gruppe: 'g' } }), ['windpfeil', 'windpfeil']);
  const k = z.wesen[0];
  k.wach = true; k.bx = -1; k.by = 0;
  z.helden[1].x = 9.5; z.helden[1].y = 0.5;
  let hp = k.hp; H.schadeWesen(z, k, 20, z.helden[0]); const vorn = hp - k.hp;
  hp = k.hp; H.schadeWesen(z, k, 20, z.helden[1]); const hinten = hp - k.hp;
  hp = k.hp; H.schadeWesen(z, k, 20, z.helden[0], { magie: true }); const magie = hp - k.hp;
  p.gleich([vorn, hinten, magie], [6, 20, 20], 'Donnerkäfer: von vorn gepanzert, von hinten nicht, Magie geht durch');
  const d = spiel(insel(['S..n...L..', '..........'], { n: { wesen: 'nebelschleicher', gruppe: 'g' }, L: { art: 'tragbar', id: 'l', licht: 3 } }, { dunkel: true }), ['windpfeil']);
  d.licht = H.lampen(d);
  hp = d.wesen[0].hp; H.schadeWesen(d, d.wesen[0], 20, d.helden[0]); const dunkel = hp - d.wesen[0].hp;
  d.objektNach.l.x = 4.5; d.licht = H.lampen(d);
  hp = d.wesen[0].hp; H.schadeWesen(d, d.wesen[0], 20, d.helden[0]); const hell = hp - d.wesen[0].hp;
  p.gleich([dunkel, hell], [3, 20], 'Nebelschleicher: nur im Licht richtig zu treffen');
  const b = spiel(insel(['S...b.....', '..........'], { b: { wesen: 'blitzbrut', gruppe: 'g' } }), ['sturmschild']);
  H.schadeWesen(b, b.wesen[0], 999, b.helden[0]); H.rechne(b);
  p.gleich(b.wesen.map((x) => x.typ), ['blitzfunke', 'blitzfunke'], 'die Blitzbrut zerfällt in zwei Funken');
  const zone = spiel(insel(['S....h....', '..........', '..........'], { h: { wesen: 'hagelwerfer', gruppe: 'g' } }), ['sturmschild', 'sturmschild']);
  zone.helden.forEach((h) => { h.traegt = null; });
  let e2 = []; for (let i = 0; i < 100 && !zone.zonen.length; i++) { H.rechne(zone); }
  p.pruefe(zone.zonen.length > 0, 'der Hagelwerfer kündigt seinen Wurf mit einem Kreis an');
  const ziel = zone.helden.find((h) => Math.hypot(h.x - zone.zonen[0].x, h.y - zone.zonen[0].y) < 1);
  ziel.x = 0.5; ziel.y = 2.5; const vorher = ziel.hp; zone.wesen = []; ziel.ziel = null;
  e2 = laufe(zone, 1.5);
  p.pruefe(hat(e2, 'einschlag') && ziel.hp === vorher, 'wer aus dem Kreis geht, bekommt nichts ab');
}

console.log('\n=== TEST: Fähigkeiten ===');
{
  const w = { w: { wesen: 'donnerkaefer', gruppe: 'g' } };
  const mit = (k, ep, n) => spiel(insel(['S..w.w.w..', '..........', '..........'], w), Array(n || 1).fill(k), { held: { ep: ep } });
  let z = mit('windpfeil', 0);
  p.pruefe(!H.befehl(z, 'h0', { art: 'faehigkeit', nr: 1 }).ok, 'die zweite Fähigkeit gibt es erst ab Stufe 3');
  p.pruefe(H.befehl(z, 'h0', { art: 'faehigkeit', nr: 0 }).ok && z.schuesse.length === 3, 'Dreifachpfeil: drei Pfeile');
  p.pruefe(!H.befehl(z, 'h0', { art: 'faehigkeit', nr: 0 }).ok, 'danach braucht er eine Pause');
  z = mit('blitzweber', 0);
  const hp = z.wesen.map((x) => x.hp);
  H.befehl(z, 'h0', { art: 'faehigkeit', nr: 0 });
  p.pruefe(z.wesen.every((x, i) => x.hp < hp[i]), 'Kettenblitz trifft alle drei');
  z = mit('blitzweber', 300);
  H.befehl(z, 'h0', { art: 'faehigkeit', nr: 1, x: 5.5, y: 0.5 }); laufe(z, 0.2);
  p.pruefe(z.wesen.some((x) => z.zeit < x.langsamBis), 'Eiswolke macht langsam');
  z = mit('sturmschild', 300, 2);
  z.helden[1].x = 9.5; z.helden[1].y = 2.5;
  H.befehl(z, 'h0', { art: 'faehigkeit', nr: 1 }); laufe(z, 1);
  p.pruefe(z.wesen.filter((x) => x.spottVon === 'h0').length >= 2, 'Donnerruf zieht die Wesen auf den Sturmschild');
  z = mit('sturmschild', 0);
  H.schadeHeld(z, z.helden[0], 40); const ohne = z.helden[0].hpMax - z.helden[0].hp;
  z.helden[0].hp = z.helden[0].hpMax; H.befehl(z, 'h0', { art: 'faehigkeit', nr: 0 });
  H.schadeHeld(z, z.helden[0], 40); const mitSchild = z.helden[0].hpMax - z.helden[0].hp;
  p.pruefe(mitSchild < ohne * 0.65, 'Schildwall hält etwa die Hälfte ab (' + ohne + ' → ' + mitSchild + ')');
  z = mit('tauhueter', 300, 2); z.wesen = [];
  z.helden[1].hp = 10; H.befehl(z, 'h0', { art: 'faehigkeit', nr: 0 });
  p.pruefe(z.helden[1].hp > 40, 'Heilregen heilt auch die anderen');
  H.schadeHeld(z, z.helden[1], 9999);
  p.pruefe(!!z.helden[1].ko, 'k. o.');
  H.befehl(z, 'h0', { art: 'faehigkeit', nr: 1 });
  p.pruefe(!z.helden[1].ko && z.helden[1].schild > 0, 'Aufwind hilft sofort auf und gibt einen Schild');
  z = spiel(insel(['S...   ....', '....   ....'], {}), ['windpfeil'], { held: { ep: 300 } });
  z.helden[0].x = 2.5;
  H.befehl(z, 'h0', { art: 'faehigkeit', nr: 1, x: 9.5, y: 0.5 });
  p.pruefe(z.helden[0].x < 4 && H.frei(z.karte, z.helden[0].x, z.helden[0].y), 'mit dem Windsprung kommt man über keinen Abgrund');
}

console.log('\n=== TEST: K. o., aufhelfen, zurück zum Lager ===');
{
  let z = spiel(insel(LEER), ['sturmschild', 'windpfeil']);
  H.schadeHeld(z, z.helden[1], 9999);
  p.pruefe(z.helden[1].ko && !H.befehl(z, 'h1', { art: 'geh', x: 5, y: 1 }).ok, 'k. o.: laufen geht nicht');
  p.pruefe(H.befehl(z, 'h1', { art: 'signal', zeichen: 'hilfe' }).ok, 'aber um Hilfe rufen');
  let e = laufe(z, 3.2);
  p.pruefe(hat(e, 'auf') && !z.helden[1].ko, 'steht jemand 3 Sekunden daneben, geht es weiter');
  z = spiel(insel(LEER), ['tauhueter', 'windpfeil']);
  H.schadeHeld(z, z.helden[1], 9999); laufe(z, 1.7);
  p.pruefe(!z.helden[1].ko, 'der Tauhüter hilft doppelt so schnell auf');
  z = spiel(insel(['S........C', '..........', 'w.........'], { w: { wesen: 'wirbelwicht', gruppe: 'g' } }), ['sturmschild', 'windpfeil']);
  z.helden[0].x = 9.5; z.helden[0].y = 1.5; H.rechne(z);
  p.gleich(z.lager, 'c', 'am Lagerfeuer vorbeigehen reicht');
  const gold = z.helden[0].held.gold;
  z.wesen[0].hp = 5;
  z.helden.forEach((h) => { h.x = 2.5; h.y = 1.5; H.schadeHeld(z, h, 9999); });
  e = laufe(z, 3);
  p.pruefe(hat(e, 'zurueck') && z.rueckschlaege === 1, 'alle k. o.: zurück zum Lager');
  p.pruefe(z.helden.every((h) => !h.ko && h.x > 7), 'alle stehen wieder am Feuer');
  p.gleich(z.helden[0].held.gold, gold, 'Gold geht dabei keines verloren');
  p.pruefe(z.wesen[0].hp === z.wesen[0].hpMax && !z.wesen[0].wach, 'die Wesen sind wieder zu Hause');
}

console.log('\n=== TEST: Platten, Kisten, Hebel, Runen, Schlüssel ===');
{
  const L = { P: { art: 'platte', id: 'p' }, K: { art: 'tragbar', id: 'k', schwer: true }, B: { art: 'tor', id: 'b', look: 'bruecke' } };
  const nur = (waehrend) => insel(['S.PP.K.B..', '....... ..', '....... ..'], L, { ausloeser: [{ wenn: [{ platten: ['p', 'p-2'] }], dann: [{ oeffne: 'b' }], waehrend: waehrend }] });
  let z = spiel(nur(false), ['sturmschild', 'windpfeil']);
  p.pruefe(!H.frei(z.karte, 7.5, 0.5), 'die Brücke ist oben');
  z.helden[0].x = 2.5; z.helden[0].y = 0.5; z.helden[1].x = 0.5; z.helden[1].y = 2.5; laufe(z, 0.2);
  p.pruefe(!z.objektNach.b.an, 'einer allein reicht nicht');
  z.helden[1].x = 3.5; z.helden[1].y = 0.5; laufe(z, 0.2);
  p.pruefe(z.objektNach.b.an && H.frei(z.karte, 7.5, 0.5), 'zu zweit geht sie herunter');
  z.helden[1].x = 0.5; laufe(z, 0.2);
  p.pruefe(z.objektNach.b.an, 'und bleibt unten');
  z = spiel(nur(true), ['sturmschild', 'windpfeil']);
  z.helden[0].x = 2.5; z.helden[0].y = 0.5; z.helden[1].x = 3.5; z.helden[1].y = 0.5; laufe(z, 0.2);
  p.pruefe(z.objektNach.b.an, '»waehrend«: offen, solange beide draufstehen');
  z.helden[1].x = 0.5; laufe(z, 0.2);
  p.pruefe(!z.objektNach.b.an, '… und danach wieder zu');
  z = spiel(nur(false), ['sturmschild']);
  H.befehl(z, 'h0', { art: 'benutze', id: 'k' }); laufe(z, 3);
  p.gleich(z.helden[0].traegt, 'k', 'allein: eine Kiste aufheben');
  H.befehl(z, 'h0', { art: 'benutze', id: 'p-2' }); laufe(z, 3);
  p.pruefe(!z.helden[0].traegt && z.objektNach['p-2'].an, 'und auf die Platte stellen');
  H.befehl(z, 'h0', { art: 'geh', x: 2.5, y: 0.5 }); laufe(z, 2);
  p.pruefe(z.objektNach.b.an, 'dann reicht ein Kind');

  z = spiel(insel(['Sabc...', '.......'], { a: { art: 'hebel', id: 'a' }, b: { art: 'hebel', id: 'b' }, c: { art: 'hebel', id: 'c' } },
    { ausloeser: [{ wenn: [{ folge: ['b', 'a', 'c'] }], dann: [{ merker: 'auf' }] }] }), ['sturmschild']);
  const zieh = (id) => { z.helden[0].x = z.objektNach[id].x; z.helden[0].y = 1.5; H.befehl(z, 'h0', { art: 'benutze', id: id }); return laufe(z, 0.3); };
  zieh('b');
  p.pruefe(hat(zieh('c'), 'falsch') && !z.objektNach.b.an, 'falsche Reihenfolge: alle Hebel springen zurück');
  zieh('b'); zieh('a'); zieh('c');
  p.gleich(z.zaehler['merker:auf'], 1, 'richtige Reihenfolge: es klappt');

  z = spiel(insel(['Sr.....', '.......'], { r: { art: 'rune', id: 'r', zeichen: ['A', 'B', 'C'] } }, { ausloeser: [{ wenn: [{ runen: { r: 2 } }], dann: [{ merker: 'auf' }] }] }), ['sturmschild']);
  for (let i = 0; i < 2; i++) { H.befehl(z, 'h0', { art: 'benutze', id: 'r' }); laufe(z, 0.3); }
  p.gleich(z.zaehler['merker:auf'], 1, 'der Runenstein lässt sich auf das richtige Zeichen drehen');
  H.befehl(z, 'h0', { art: 'benutze', id: 'r' }); laufe(z, 0.3);
  p.gleich(z.objektNach.r.stand, 2, 'und sitzt danach fest');

  z = spiel(insel(['S..#..R', '...D...', '...#...'], { D: { art: 'tor', id: 'd', look: 'tor', schluessel: 'rot' }, R: { art: 'schluessel', id: 'r', farbe: 'rot' } }), ['sturmschild']);
  H.befehl(z, 'h0', { art: 'benutze', id: 'd' });
  p.pruefe(hat(laufe(z, 2), 'hinweis') && !z.objektNach.d.an, 'ohne Schlüssel bleibt das Tor zu — mit einem Hinweis');
  z.schluessel.push('rot'); H.befehl(z, 'h0', { art: 'benutze', id: 'd' }); laufe(z, 1);
  p.pruefe(z.objektNach.d.an, 'mit Schlüssel geht es auf');
}

console.log('\n=== TEST: Abstellen ===');
{
  const leute = { K: { art: 'tragbar', id: 'k', licht: 5 }, N: { art: 'npc', id: 'n', name: 'Kuno', look: 'kuno', texte: [{ text: 'Hallo' }] }, P: { art: 'platte', id: 'p' }, X: { art: 'truhe', id: 'x' } };
  const z = spiel(insel(['SK........', '...N...P..', '......X...', '..........'], leute), ['windpfeil']);
  const h = z.helden[0], k = z.objektNach.k;
  const stelleAuf = (id) => { h.x = k.x; h.y = k.y; H.benutze(z, h, k); h.x = z.objektNach[id].x; h.y = z.objektNach[id].y; H.rechne(z); H.befehl(z, 'h0', { art: 'abstellen' }); return Math.hypot(k.x - z.objektNach[id].x, k.y - z.objektNach[id].y); };
  p.pruefe(stelleAuf('n') >= 1 && stelleAuf('n') < 2.3, 'auf einer Person lässt sich nichts abstellen — es landet daneben');
  p.pruefe(stelleAuf('x') >= 1, 'auf einer Truhe auch nicht');
  p.gleich(stelleAuf('p'), 0, 'auf einer Platte schon, und zwar genau darauf');
  const eng = spiel(insel(['SK#', '##C', 'N##'], leute), ['windpfeil']), e = eng.helden[0], ke = eng.objektNach.k;
  e.x = ke.x; e.y = ke.y; H.benutze(eng, e, ke); e.x = eng.objektNach.n.x; e.y = eng.objektNach.n.y;
  p.pruefe(H.befehl(eng, 'h0', { art: 'abstellen' }).ok && !e.traegt, 'ist gar kein Platz daneben, bleibt es eben dort stehen');
}

console.log('\n=== TEST: Truhen — jeder bekommt etwas ===');
{
  const z = spiel(insel(['SX....', '......'], { X: { art: 'truhe', id: 'x', gold: 30, selten: 2 } }), ['sturmschild', 'windpfeil', 'blitzweber']);
  H.befehl(z, 'h0', { art: 'benutze', id: 'x' });
  const e = laufe(z, 1).filter((x) => x.art === 'fundstueck');
  p.gleich(e.map((x) => x.fuer).sort(), ['h0', 'h1', 'h2'], 'jedes Kind findet sein eigenes Stück');
  p.pruefe(z.helden.every((h) => h.held.gold >= 50), 'und jedes bekommt das ganze Gold');
  p.pruefe(z.helden.every((h) => h.gefunden.every((id) => !H.GEGENSTAENDE[id].klasse || H.GEGENSTAENDE[id].klasse === h.held.klasse)), 'Waffen passen immer zur eigenen Klasse');
}

console.log('\n=== TEST: Verteidigen ===');
{
  const V = insel(['S.............H....q', '....................', '...................C'], { H: { art: 'herz', id: 'herz' }, q: { art: 'quelle', id: 'q' } }, {
    verteidigungen: { v: { herz: 'herz', leben: 60, pause: 1, wellen: [[{ typ: 'wirbelwicht', anzahl: 2, von: 'q' }], [{ typ: 'wirbelwicht', anzahl: 2, von: 'q' }]] } },
    ausloeser: [{ wenn: [], dann: [{ verteidige: 'v' }] }] });
  let z = spiel(V, ['sturmschild']);
  let e = [];
  for (let i = 0; i < 90 && z.verteidigung !== null || i < 2; i++) { const w = z.wesen[0]; if (w && !z.helden[0].ziel) H.befehl(z, 'h0', { art: 'angriff', id: w.id }); e = e.concat(laufe(z, 0.5)); }
  p.gleich([e.filter((x) => x.art === 'welle').length, z.zaehler['verteidigt:v']], [2, 1], 'zwei Wellen, dann ist es geschafft');
  z = spiel(V, ['sturmschild']);
  z.helden[0].hpMax = z.helden[0].hp = 1e6; z.helden[0].angriffAb = 1e9;
  e = laufe(z, 40);        // steht weit weg am Start und schaut nur zu
  p.pruefe(e.some((x) => x.art === 'zurueck' && x.grund === 'herz') && z.objektNach.herz.hp > 0, 'fällt das Herz, beginnt die Welle neu — mit frischem Herz');
  p.pruefe(z.objektNach.herz.hpMax > 60 && z.objektNach.herz.hpMax <= 60 * (1 + H.HERZ_MUT * H.MUT_MAX), 'und jedes Mal hält es ein bisschen mehr aus (' + z.objektNach.herz.hpMax + ' statt 60)');
}

console.log('\n=== TEST: Der Sturmfürst ===');
{
  const z = spiel(insel(['S1.....2..', '....L.....', '..........', '..........'], { L: { wesen: 'sturmfuerst', gruppe: 'f' }, 1: { art: 'ableiter', id: 'a1' }, 2: { art: 'ableiter', id: 'a2' } }), ['sturmschild', 'windpfeil']);
  z.helden.forEach((h) => { h.hpMax = h.hp = 1e6; });
  const f = z.wesen[0]; laufe(z, 0.2);
  const hp = f.hp; H.schadeWesen(z, f, 100, z.helden[0]);
  p.gleich([f.schild, f.hp], [true, hp], 'der Schild hält alles ab');
  z.helden[0].x = 1.5; H.befehl(z, 'h0', { art: 'benutze', id: 'a1' }); laufe(z, 0.3);
  p.pruefe(f.schild && z.objektNach.a1.an, 'ein Ableiter allein reicht nicht');
  z.helden[1].x = 7.5; z.helden[1].y = 0.5; H.befehl(z, 'h1', { art: 'benutze', id: 'a2' });
  p.pruefe(hat(laufe(z, 0.3), 'schildbricht') && !f.schild, 'beide zugleich: der Schild bricht');
  H.schadeWesen(z, f, 1e5, z.helden[0]);
  p.gleich([f.phase, f.schild, f.hp > 0], [1, true, true], 'bei zwei Dritteln kommt der Schild zurück (auch bei Riesentreffern)');
}

console.log('\n=== TEST: Falkenruf, Funkentüftler, Nebeltänzer, Liederfink ===');
{
  const w = { w: { wesen: 'donnerkaefer', gruppe: 'g' } };
  const mit = (k, ep, n) => spiel(insel(['S..w.w.w..', '..........', '..........'], w), Array(n || 1).fill(k), { held: { ep: ep } });
  const kann = (z, nr, mehr) => H.befehl(z, 'h0', Object.assign({ art: 'faehigkeit', nr: nr }, mehr));
  let z = mit('falkenruf', 0);
  const voll = z.wesen.map((x) => x.hp);
  z.helden[0].angriffAb = 1e9;
  p.pruefe(kann(z, 0).ok && z.begleiter.length === 1, 'der Sturmfalke kommt');
  let e = laufe(z, 5);
  p.pruefe(z.wesen.length < 3 || z.wesen.some((x, i) => x.hp < voll[i]), 'und kämpft von allein');
  p.gleich(H.ansicht(z).begleiter.map((b) => [b.art, b.held]), [['falke', 'h0']], 'alle sehen ihn');
  laufe(z, 25); p.gleich(z.begleiter.length, 0, 'danach fliegt er wieder weg');
  z = mit('falkenruf', 300); const h1 = z.wesen[0].hp;
  p.pruefe(kann(z, 1).ok && z.wesen[0].hp < h1 && z.wesen[0].benommenBis > z.zeit, 'Sturzflug: Schaden und benommen');
  z = mit('tueftler', 0); kann(z, 0);
  const T = z.begleiter[0], wo = [T.x, T.y];
  z.helden[0].angriffAb = 1e9; e = laufe(z, 4);
  p.pruefe(e.some((x) => x.art === 'schuss' && x.geschoss === 'funke') && T.x === wo[0] && T.y === wo[1], 'der Blitzturm steht fest und schießt');
  z.helden[0].pausen && z.helden[0].pausen.fill(0); kann(z, 0);
  p.pruefe(z.begleiter.length <= 1, 'es gibt immer nur einen Turm');
  z = mit('tueftler', 300); const h2 = z.wesen.map((x) => x.hp);
  kann(z, 1, { x: 5.5, y: 0.5 });
  p.gleich(z.wesen.map((x) => x.hp), h2, 'die Knallkapsel wartet erst');
  e = laufe(z, 1.2);
  p.pruefe(e.some((x) => x.art === 'einschlag' && x.zone === 'kapsel') && z.wesen.some((x) => x.benommenBis > 0), 'dann knallt sie');
  p.pruefe(z.helden[0].hp > z.helden[0].hpMax * 0.7, 'dem Tüftler selbst tut sie nichts');
  z = mit('nebeltaenzer', 0); z.helden[0].x = 2.9; const h3 = z.wesen[0].hp, x3 = z.wesen[0].x;
  p.pruefe(kann(z, 0).ok && z.wesen[0].hp < h3 && z.wesen[0].x > x3, 'Wirbeltanz trifft und schubst');
  z = mit('nebeltaenzer', 300); kann(z, 1);
  e = laufe(z, 2);
  p.pruefe(z.wesen.every((x) => !x.wach) && H.ansicht(z).helden[0].nebel, 'im Nebelschritt bemerkt einen kein Wesen');
  H.befehl(z, 'h0', { art: 'angriff', id: z.wesen[0].id }); e = laufe(z, 1.8);
  p.pruefe(hat(e, 'ausdemnebel') && !H.ansicht(z).helden[0].nebel, 'der erste Treffer kommt überraschend und beendet ihn');
  z = mit('liederfink', 300, 2); const k0 = H.kraft(z, z.helden[1]);
  kann(z, 0);
  p.pruefe(H.kraft(z, z.helden[1]) > k0 * 1.3 && H.ansicht(z).helden[1].mut, 'das Mutlied macht auch die anderen stark');
  z = mit('liederfink', 300); z.helden[0].x = 4; kann(z, 1);
  p.pruefe(z.wesen.filter((x) => x.benommenBis > z.zeit + 3).length >= 2, 'das Schlaflied schläfert ein');
}

console.log('\n=== TEST: Küken, Lichtstrahlen, Aufzieh-Hebel ===');
{
  const K = insel(['S.k.......', '..........', '.........n'], { k: { art: 'folger', id: 'kueken', was: 'kueken', ziel: 'nest', name: 'Küken' }, n: { art: 'gebiet', id: 'nest', radius: 1 } });
  let z = spiel(K, ['windpfeil']);
  const o = z.objekte.find((x) => x.art === 'folger');
  laufe(z, 1); p.pruefe(!o.folgt, 'das Küken wartet, bis jemand kommt');
  H.befehl(z, 'h0', { art: 'geh', x: 2.5, y: 0.8 }); let e = laufe(z, 1.5);
  p.pruefe(hat(e, 'folgt') && o.folgt === 'h0', 'dann läuft es ihm nach');
  H.befehl(z, 'h0', { art: 'geh', x: 9.4, y: 2.3 }); e = laufe(z, 6);
  p.pruefe(hat(e, 'gebracht') && z.zaehler['gebracht:kueken'] === 1 && o.an, 'bis ins Nest');
  p.gleich(H.ansicht(z).o[o.id][3], 1, 'und das sehen auch die Geräte');

  z = spiel(insel(['S.........', 'q...m.....', '..........', '....a.....'], { q: { art: 'strahler', id: 'q', richtung: 'osten' }, m: { art: 'spiegel', id: 'm' }, a: { art: 'auge', id: 'a' } }), ['windpfeil']);
  laufe(z, 0.1); p.pruefe(!z.objektNach.a.an, 'der Spiegel lenkt das Licht erst in die falsche Richtung');
  z.helden[0].x = 3.5; z.helden[0].y = 1.5; H.befehl(z, 'h0', { art: 'benutze', id: 'm' }); e = laufe(z, 0.5);
  p.pruefe(z.objektNach.a.an && hat(e, 'augeauf'), 'gedreht trifft es das Sonnenauge');
  const S = H.verfolgeStrahl(z.karte, z.objektNach.q, z.karte.objekte, (id) => H.ansicht(z).o[id] || 0);
  p.gleich(S.punkte, z.strahlen[0], 'die Seite malt genau den Strahl, mit dem die Regeln rechnen');

  z = spiel(insel(['Sh..t.....', '####t#####', '..........'], { h: { art: 'hebel', id: 'h', dauer: 4 }, t: { art: 'tor', id: 't' } }, { ausloeser: [{ waehrend: [{ an: ['h'] }], dann: [{ auf: 't' }] }] }), ['windpfeil', 'windpfeil']);
  H.befehl(z, 'h0', { art: 'benutze', id: 'h' }); laufe(z, 1);
  const rest = H.ansicht(z).o.h;
  p.pruefe(z.objektNach.h.an && rest > 0.5 && rest < 1, 'der Aufzieh-Hebel läuft ab (' + rest + ')');
  e = laufe(z, 4); p.pruefe(!z.objektNach.h.an && hat(e, 'hebelzurueck'), 'und springt zurück');
}

console.log('\n=== TEST: Rostkoloss, Kälte und der Frostdrache ===');
{
  let z = spiel(insel(['S.........', 'q.........', '.......R..', '..........'], { q: { art: 'strahler', id: 'q', richtung: 'osten' }, R: { wesen: 'rostkoloss', gruppe: 'g' } }), ['windpfeil']);
  const r = z.wesen[0]; z.helden[0].hpMax = z.helden[0].hp = 1e6;
  let hp = r.hp; H.schadeWesen(z, r, 100, z.helden[0]); const hart = hp - r.hp;
  r.x = 6.5; r.y = 1.5; laufe(z, 0.1); hp = r.hp; H.schadeWesen(z, r, 100, z.helden[0]);
  p.pruefe(hp - r.hp > hart * 4, 'im Sonnenstrahl wird der Rostkoloss weich (' + Math.round(hart) + ' → ' + Math.round(hp - r.hp) + ')');
  p.pruefe(H.ansicht(z).wesen[0].weich, 'und das sieht man ihm an');

  z = spiel(insel(['S.................C', '...................', '...................'], {}, { kaelte: true }), ['windpfeil']);
  const h = z.helden[0]; let e = laufe(z, 120);
  p.pruefe(hat(e, 'friert') && h.warm === 0, 'ohne Feuer wird einem kalt');
  p.pruefe(!h.ko && h.hp >= h.hpMax * 0.29 && h.hp < h.hpMax, 'aber k. o. geht davon niemand');
  H.heile(z, h, 9999); e = H.nimmEreignisse(z).filter((x) => x.art === 'heilung');
  p.pruefe(e.length === 1 && Number.isInteger(e[0].wert) && Number.isInteger(H.ansicht(z).helden[0].hp), 'auch danach stehen nur ganze Zahlen auf dem Bildschirm');
  h.x = 17.5; laufe(z, 4); p.gleich(h.warm, 1, 'am Lagerfeuer ist man schnell wieder warm');

  z = spiel(insel(['S........g', '..........', '....F.....', '..........', '..........'], { F: { wesen: 'frostdrache', gruppe: 'f' }, g: { art: 'tragbar', id: 'glut', licht: 4, look: 'glut' } }, { kaelte: true }), ['sturmschild']);
  const d = z.wesen[0], g = z.objektNach.glut; z.helden[0].hpMax = z.helden[0].hp = 1e6;
  laufe(z, 0.2); hp = d.hp; H.schadeWesen(z, d, 100, z.helden[0]);
  p.gleich([d.schild, d.hp], [true, hp], 'die Eiskette hält alles ab');
  z.helden[0].x = 9.4; z.helden[0].y = 0.6; H.befehl(z, 'h0', { art: 'benutze', id: 'glut' }); laufe(z, 0.1);
  z.helden[0].x = d.x + 1.5; z.helden[0].y = d.y; e = laufe(z, 1.6);
  p.pruefe(hat(e, 'schildbricht') && !d.schild, 'die Glut schmilzt sie');
  p.pruefe(!z.helden[0].traegt && g.x === 9.5 && g.y === 0.5, 'danach liegt die Glut wieder an ihrem Platz');
}

console.log('\n=== TEST: Einschlafen, wiederkommen, Zufall ===');
{
  const z = spiel(insel(['SK........', '..........'], { K: { art: 'tragbar', id: 'k', schwer: true } }), ['sturmschild', 'windpfeil']);
  H.befehl(z, 'h1', { art: 'benutze', id: 'k' }); laufe(z, 1);
  H.setzeDa(z, 'h1', false);
  p.pruefe(!z.helden[1].traegt && z.objektNach.k.traeger === null, 'wer einschläft, lässt die Kiste stehen');
  p.gleich(z.team, 1, 'und zählt nicht mehr fürs Team');
  H.schadeHeld(z, z.helden[0], 9999);
  p.pruefe(hat(laufe(z, 3), 'zurueck'), 'ist der Letzte k. o., geht es zurück zum Lager — auch wenn einer schläft');
  H.setzeDa(z, 'h1', true);
  p.pruefe(z.helden[1].da && !z.helden[1].ko, 'wiederkommen geht immer');

  const a = spieleDurch(H, H.LEVEL[0], ['windpfeil', 'tauhueter'], { seed: 11, hoechstens: 60 });
  const b = spieleDurch(H, H.LEVEL[0], ['windpfeil', 'tauhueter'], { seed: 11, hoechstens: 60 });
  p.pruefe(JSON.stringify(H.ansicht(a, true)) === JSON.stringify(H.ansicht(b, true)), 'gleicher Anfang, gleiches Spiel (kein fremder Zufall, keine Uhr)');
}

console.log('\n=== TEST: Klein genug fürs WLAN, schnell genug für einen kleinen Rechner ===');
{
  const L = H.LEVEL[H.LEVEL.length - 1];
  let groesste = 0, zeit = 0, schritte = 0, meiste = 0;
  const spieler = H.KLASSEN_REIHE.slice(4).map((k, i) => ({ id: 'h' + i, name: 'Kind' + i, avatar: '🦊', held: Object.assign(H.neuerHeld(k), { ep: 900 }) }));
  const z = H.neuesSpiel(L, spieler, 5, { schwierigkeit: 'schwer' });
  // Schlimmer, als es je wird: 40 wache Wesen auf einmal, alle suchen Wege
  for (let i = 0; i < 40; i++) H.neuesWesen(z, ['wirbelwicht', 'hagelwerfer', 'donnerkaefer', 'blitzbrut'][i % 4], 19.5 + i % 9, 34.5 + Math.floor(i / 9), 'viele').wach = true;
  z.helden.forEach((h) => { h.hpMax = h.hp = 1e6; });
  for (let i = 0; i < 1200; i++) {
    const t = process.hrtime.bigint();
    H.rechne(z);
    const text = JSON.stringify(H.ansicht(z, i % 20 === 0));
    zeit += Number(process.hrtime.bigint() - t) / 1e6; schritte++;
    groesste = Math.max(groesste, Buffer.byteLength(text)); meiste = Math.max(meiste, z.wesen.length);
    z.ereignisse.length = 0;
  }
  p.pruefe(groesste < 12000, 'der größte Spielstand ist ' + groesste + ' Bytes (mit ' + meiste + ' Wesen)');
  p.pruefe(zeit / schritte < 1.5, 'ein Schritt samt Verpacken dauert hier im Schnitt ' + (zeit / schritte).toFixed(2) + ' ms (alle 50 ms einer)');
}
p.ende();
