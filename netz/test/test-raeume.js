/* Test für den Spielraum (Räume, Plätze, Wiederkommen) — ohne Netzwerk.
   Die »Leitungen« sind Spielzeug, die Uhr drehen wir selbst vor.
   Als Spiel nehmen wir ein winziges Zählspiel; am Ende prüfen wir
   noch, dass der echte Schiedsrichter für Neon-Wächter mitspielt. */
const path = require('path');
const { Raumverwaltung, WIEDERKOMMEN_MS, LOBBY_PLATZ_MS, LEERER_RAUM_MS } = require(path.join(__dirname, '..', 'raeume.js'));
const NEON = require(path.join(__dirname, '..', 'schiedsrichter', 'neon-waechter.js'));
const INSELN = require(path.join(__dirname, '..', 'schiedsrichter', 'himmelsinseln.js'));

let fehler = 0;
function pruefe(bedingung, text) {
  if (bedingung) console.log('  ✅ ' + text);
  else { console.log('  ❌ ' + text); fehler++; }
}
function gleich(ist, soll, text) {
  pruefe(JSON.stringify(ist) === JSON.stringify(soll),
         text + '  (ist: ' + JSON.stringify(ist) + ', soll: ' + JSON.stringify(soll) + ')');
}

/* ---------------- Ein winziges Zählspiel ---------------- */
const ZAEHLSPIEL = {
  id: 'zaehlen', version: 3, maxSpieler: 3, standardOptionen: { bis: 5 },
  pruefeOptionen(o) {
    if (!o || !Number.isInteger(o.bis) || o.bis < 1 || o.bis > 99) return { ok: false, fehler: 'Zahl von 1 bis 99.' };
    return { ok: true, optionen: { bis: o.bis } };
  },
  starte(raum) { return { zahl: 0, bis: raum.optionen.bis, schritte: 0, da: {} }; },
  befehl(spiel, sitzId, b, info) {
    if (!b || b.art !== 'plus') return { ok: false, fehler: 'Nur plus.' };
    spiel.zahl++;
    spiel.vonWem = (spiel.vonWem || []).concat([sitzId + (info && info.gastgeber ? ':gastgeber' : '')]);
    return { ok: true };
  },
  setzeDa(spiel, sitzId, da) { spiel.da[sitzId] = da; },
  schritt(spiel) { spiel.schritte++; return spiel.schritte % 2 === 0 ? { t: 'stand', zahl: spiel.zahl } : null; },
  stand(spiel) { return { t: 'stand', zahl: spiel.zahl }; },
  ergebnis(spiel) { return spiel.zahl >= spiel.bis ? { punkte: spiel.zahl } : null; }
};

/* ---------------- Welt mit Uhr und Spielzeug-Leitungen ---------------- */
function neueWelt() {
  const welt = { uhr: 1000000, ergebnisse: [] };
  welt.v = new Raumverwaltung({
    spiele: { zaehlen: ZAEHLSPIEL, 'neon-waechter': NEON, himmelsinseln: INSELN },
    jetzt: () => welt.uhr,
    beiErgebnis: (raum, e) => { welt.ergebnisse.push(e); return 2; }
  });
  welt.spule = function (ms) {
    // in kleinen Stücken, wie der echte Server
    for (let t = 0; t < ms; t += 25) { welt.uhr += 25; welt.v.takt(); }
  };
  welt.kind = function (name, avatar, spiel, token, gepaeck) {
    const leitung = {
      post: [], zu: null,
      sende(text) { this.post.push(JSON.parse(text)); return true; },
      belastet() { return false; },
      schliesse(code) { this.zu = code; }
    };
    const gast = welt.v.verbunden(leitung);
    const k = {
      leitung: leitung, gast: gast,
      sag(n) { welt.v.nachricht(gast, JSON.stringify(n)); },
      letzte(t) { const l = leitung.post.filter((n) => n.t === t); return l[l.length - 1]; },
      alle(t) { return leitung.post.filter((n) => n.t === t); },
      weg() { welt.v.getrennt(gast); }
    };
    k.sag({ t: 'hallo', spiel: spiel || 'zaehlen', version: spiel === 'neon-waechter' ? NEON.version : spiel === 'himmelsinseln' ? INSELN.version : 3,
            name: name, avatar: avatar, token: token, gepaeck: gepaeck });
    return k;
  };
  return welt;
}

/* ============================================================ */
console.log('\n=== TEST: Hallo sagen ===');
{
  const w = neueWelt();
  const emma = w.kind('Emma', '🦊');
  const willkommen = emma.letzte('willkommen');
  pruefe(willkommen && willkommen.du && willkommen.token, 'wer »hallo« sagt, bekommt eine Kennung und einen Schlüssel');
  gleich(emma.letzte('raumliste').raeume, [], 'und sieht die (noch leere) Raumliste');

  const alt = w.kind('Alt', '🐼');
  alt.leitung.post = [];
  alt.sag({ t: 'hallo', spiel: 'zaehlen', version: 2, name: 'Alt' });
  gleich(alt.letzte('fehler').art, 'version', 'eine alte Version bekommt »bitte neu laden«');

  const fremd = w.kind('X', '🐯', 'schach');
  pruefe(fremd.letzte('fehler').text.indexOf('kennt der Server nicht') !== -1, 'ein unbekanntes Spiel wird abgelehnt');

  const stumm = w.v.verbunden({ post: [], sende(t) { this.post.push(JSON.parse(t)); }, belastet() { return false; }, schliesse() {} });
  w.v.nachricht(stumm, JSON.stringify({ t: 'erstelle' }));
  pruefe(stumm.leitung.post[0].text.indexOf('hallo') !== -1, 'ohne »hallo« geht nichts');
  w.v.nachricht(stumm, 'kein json{');
  gleich(stumm.leitung.post[1].t, 'fehler', 'kaputtes JSON gibt eine freundliche Fehlermeldung');

  const frech = w.kind('<b>Maximilian-Alexander</b>', '🦊🦊🦊🦊🦊🦊');
  frech.sag({ t: 'erstelle' });
  const sitz = frech.letzte('raum').raum.sitze[0];
  gleich(sitz.name, 'bMaximilian-', 'Namen werden gesäubert und auf 12 Zeichen gekürzt');
  gleich(Array.from(sitz.avatar).length, 4, 'und das Tierbild auf ein paar Zeichen');
}

/* ============================================================ */
console.log('\n=== TEST: Raum aufmachen und beitreten ===');
{
  const w = neueWelt();
  const emma = w.kind('Emma', '🦊');
  const max = w.kind('Max', '🐼');
  emma.sag({ t: 'erstelle', optionen: { bis: 3 } });
  const raum = emma.letzte('raum').raum;
  pruefe(/^[A-ZÜ]+-[1-9]$/.test(raum.code), 'der Raum hat einen Code zum Vorlesen (' + raum.code + ')');
  gleich(raum.name, 'Raum von 🦊 Emma', 'der Raum heißt nach dem Kind, das ihn aufgemacht hat');
  gleich(raum.gastgeber, emma.letzte('willkommen').du, 'Emma ist die Gastgeberin');
  gleich(raum.optionen, { bis: 3 }, 'die Optionen wurden übernommen');
  gleich(max.letzte('raumliste').raeume.length, 1, 'Max sieht den Raum sofort in seiner Liste');
  gleich(max.letzte('raumliste').kinder, 1, 'und dass schon ein Kind da ist');

  max.sag({ t: 'betrete', code: raum.code });
  gleich(emma.letzte('raum').raum.sitze.map((s) => s.name), ['Emma', 'Max'], 'Max sitzt jetzt mit im Raum');

  max.sag({ t: 'optionen', optionen: { bis: 9 } });
  pruefe(max.letzte('fehler').text.indexOf('aufgemacht') !== -1, 'nur die Gastgeberin darf die Optionen ändern');
  emma.sag({ t: 'optionen', optionen: { bis: 'viel' } });
  gleich(emma.letzte('fehler').text, 'Zahl von 1 bis 99.', 'falsche Optionen prüft das Spiel');
  emma.sag({ t: 'optionen', optionen: { bis: 4 } });
  gleich(max.letzte('raum').raum.optionen, { bis: 4 }, 'richtige Optionen sehen alle');

  max.sag({ t: 'bereit' });
  gleich(emma.letzte('raum').raum.sitze[1].bereit, true, 'Max ist bereit');

  const lea = w.kind('Lea', '🦄');
  const tim = w.kind('Tim', '🐯');
  lea.sag({ t: 'betrete', code: raum.code });
  tim.sag({ t: 'betrete', code: raum.code });
  pruefe(tim.letzte('fehler').text.indexOf('voll') !== -1, 'das Zählspiel hat nur 3 Plätze — Tim bekommt »voll«');
  tim.sag({ t: 'betrete', code: 'GIBTS-0' });
  pruefe(tim.letzte('fehler').text.indexOf('nicht mehr') !== -1, 'einen unbekannten Raum gibt es nicht');

  max.sag({ t: 'starte' });
  pruefe(max.letzte('fehler').text.indexOf('aufgemacht') !== -1, 'nur die Gastgeberin darf starten');

  lea.sag({ t: 'verlasse' });
  gleich(emma.letzte('raum').raum.sitze.length, 2, 'wer in der Lobby geht, gibt den Platz frei');
  gleich(lea.letzte('verlassen').t, 'verlassen', 'und bekommt Bescheid');
}

/* ============================================================ */
console.log('\n=== TEST: Spielen ===');
{
  const w = neueWelt();
  const emma = w.kind('Emma', '🦊');
  emma.sag({ t: 'erstelle', optionen: { bis: 3 } });
  const code = emma.letzte('raum').raum.code;
  const max = w.kind('Max', '🐼');
  max.sag({ t: 'betrete', code: code });
  emma.sag({ t: 'starte' });
  gleich(max.letzte('gestartet').optionen, { bis: 3 }, 'nach dem Start bekommen alle »gestartet«');
  gleich(emma.letzte('raum').raum.status, 'laeuft', 'der Raum spielt jetzt');

  const vorher = max.alle('stand').length;
  w.spule(1000);
  const staende = max.alle('stand').length - vorher;
  pruefe(staende >= 9 && staende <= 11, 'etwa 10 Spielstände pro Sekunde (' + staende + ')');

  const neu = w.kind('Neu', '🐸');
  neu.sag({ t: 'betrete', code: code });
  pruefe(neu.letzte('fehler').text.indexOf('schon gespielt') !== -1, 'in ein laufendes Spiel kommt niemand Neues');

  max.sag({ t: 'befehl', befehl: { art: 'minus' } });
  gleich(max.letzte('fehler').text, 'Nur plus.', 'ein falscher Befehl geht als Fehler nur an den Absender');
  gleich(emma.alle('fehler').length, 0, 'Emma bekommt davon nichts mit');

  max.sag({ t: 'befehl', befehl: { art: 'plus' } });
  emma.sag({ t: 'befehl', befehl: { art: 'plus' } });
  w.spule(200);
  gleich(emma.letzte('stand').zahl, 2, 'die Befehle beider Kinder zählen');
  gleich(w.v.raeume.get(code).spiel.vonWem, [max.gast.id, emma.gast.id + ':gastgeber'],
         'das Spiel erfährt bei jedem Befehl, ob er von der Gastgeberin kommt');
  max.sag({ t: 'befehl', befehl: { art: 'plus' } });
  w.spule(100);
  gleich(emma.letzte('ende').ergebnis, { punkte: 3 }, 'am Ende bekommen alle das Ergebnis');
  gleich(w.ergebnisse, [{ punkte: 3 }], 'die Ruhmeshalle hört genau einmal davon');
  gleich(max.letzte('ende').ruhmeshalle, 2, 'und alle erfahren, welchen Platz das Team dort geschafft hat');
  gleich(emma.letzte('raum').raum.status, 'ende', 'der Raum ist jetzt fertig');

  max.sag({ t: 'nochmal' });
  gleich(emma.letzte('raum').raum.status, 'warten', 'nach »nochmal« (das darf jedes Kind) sind alle wieder in der Lobby');
  gleich(max.letzte('raum').raum.sitze.length, 2, 'auf denselben Plätzen');
}

/* ============================================================ */
console.log('\n=== TEST: Weg und wieder da ===');
{
  const w = neueWelt();
  const emma = w.kind('Emma', '🦊');
  emma.sag({ t: 'erstelle', optionen: { bis: 50 } });
  const code = emma.letzte('raum').raum.code;
  const max = w.kind('Max', '🐼');
  max.sag({ t: 'betrete', code: code });
  emma.sag({ t: 'starte' });
  const emmasToken = emma.letzte('willkommen').token;
  const emmasId = emma.letzte('willkommen').du;

  emma.weg();
  gleich(max.letzte('raum').raum.sitze[0].da, false, 'Emmas Tablet schläft ein — Max sieht, dass sie weg ist');
  gleich(max.letzte('raum').raum.gastgeber, max.letzte('willkommen').du, 'Max bekommt den Start-Knopf');
  w.spule(WIEDERKOMMEN_MS + 5000);
  gleich(max.letzte('raum').raum.sitze.length, 2, 'während des Spiels bleibt Emmas Platz (mit ihren Türmen) stehen');

  const emma2 = w.kind('Emma', '🦊', 'zaehlen', emmasToken);
  const w2 = emma2.letzte('willkommen');
  gleich([w2.du, w2.wieder], [emmasId, true], 'mit ihrem Schlüssel bekommt Emma ihren alten Platz zurück');
  gleich(max.letzte('raum').raum.gastgeber, emmasId, 'und weil sie den Raum aufgemacht hat, auch den Start-Knopf');
  pruefe(emma2.letzte('stand') !== undefined, 'und sofort den aktuellen Spielstand');
  gleich(max.letzte('raum').raum.sitze[0].da, true, 'Max sieht: Emma ist wieder da');

  // Wieder einsteigen ohne Schlüssel (Startbildschirm-App auf dem iPad vergisst ihn)
  max.weg();
  const max2 = w.kind('Max', '🐼');
  max2.sag({ t: 'betrete', code: code, platz: 'gibtsnicht' });
  pruefe(max2.letzte('fehler').text.indexOf('nicht frei') !== -1, 'einen fremden Platz gibt es nicht');
  const liste = max2.letzte('raumliste').raeume[0];
  const freierPlatz = liste.sitze.find((s) => !s.da);
  gleich(freierPlatz.name, 'Max', 'in der Raumliste steht Max’ verwaister Platz');
  max2.sag({ t: 'betrete', code: code, platz: freierPlatz.id });
  gleich(max2.letzte('willkommen').du, freierPlatz.id, 'Max tippt auf seinen Platz und ist wieder drin');
  emma2.sag({ t: 'betrete', code: code, platz: freierPlatz.id });
  pruefe(emma2.letzte('fehler') !== undefined || emma2.letzte('raum'), 'ein besetzter Platz kann nicht übernommen werden');

  // Ein zweites Fenster mit demselben Schlüssel übernimmt, das erste fliegt raus
  const emma3 = w.kind('Emma', '🦊', 'zaehlen', emmasToken);
  gleich(emma3.letzte('willkommen').du, emmasId, 'ein zweites Fenster mit Emmas Schlüssel übernimmt ihren Platz');
  pruefe(emma2.letzte('verlassen').grund.indexOf('anderen Fenster') !== -1, 'das alte Fenster bekommt Bescheid');
}

/* ============================================================ */
console.log('\n=== TEST: Aufräumen und Pause ===');
{
  const w = neueWelt();
  const emma = w.kind('Emma', '🦊');
  emma.sag({ t: 'erstelle' });
  const code = emma.letzte('raum').raum.code;
  const max = w.kind('Max', '🐼');
  max.sag({ t: 'betrete', code: code });
  max.weg();
  w.spule(LOBBY_PLATZ_MS - 1000);
  gleich(emma.letzte('raum').raum.sitze.length, 2, 'in der Lobby bleibt Max’ Platz kurz frei (falls er nur neu lädt)');
  w.spule(2000);
  gleich(emma.letzte('raum').raum.sitze.length, 1, 'nach 30 Sekunden ist der Platz frei');

  emma.sag({ t: 'starte' });
  emma.weg();
  const zaehler = w.v.raeume.get(code).spiel.schritte;
  w.spule(5000);
  gleich(w.v.raeume.get(code).spiel.schritte, zaehler, 'ist niemand mehr da, macht das Spiel Pause');
  w.spule(LEERER_RAUM_MS);
  gleich(w.v.raeume.has(code), false, 'nach zwei Minuten ohne Kinder wird der Raum zugemacht');
  const lena = w.kind('Lena', '🦄');
  gleich(lena.letzte('raumliste').raeume.length, 0, 'und steht nicht mehr in der Liste');
}

/* ============================================================ */
console.log('\n=== TEST: Grenzen ===');
{
  const w = neueWelt();
  const kinder = [];
  for (let i = 0; i < 9; i++) {
    const k = w.kind('K' + i, '🐝');
    k.sag({ t: 'erstelle' });
    kinder.push(k);
  }
  gleich(w.v.raeume.size, 8, 'höchstens 8 Räume gleichzeitig');
  pruefe(kinder[8].letzte('fehler').text.indexOf('zu viele') !== -1, 'das neunte Kind bekommt eine freundliche Absage');

  const hektisch = w.kind('Hektik', '🐙');
  for (let i = 0; i < 100; i++) hektisch.sag({ t: 'raeume' });
  const antworten = hektisch.alle('raumliste').length;
  pruefe(antworten <= 22, 'wer 100-mal auf einmal fragt, bekommt nur etwa 20 Antworten (' + antworten + ')');
  w.uhr += 2000;
  hektisch.sag({ t: 'raeume' });
  gleich(hektisch.alle('raumliste').length, antworten + 1, 'nach einer Pause geht es wieder');

  const pulsVorher = hektisch.alle('puls').length;
  w.spule(5100);
  pruefe(hektisch.alle('puls').length > pulsVorher, 'alle 5 Sekunden gibt es ein Lebenszeichen');
}

/* ============================================================ */
console.log('\n=== TEST: Mit dem echten Neon-Wächter ===');
{
  const w = neueWelt();
  const emma = w.kind('Emma', '🦊', 'neon-waechter');
  const max = w.kind('Max', '🐼', 'neon-waechter');
  emma.sag({ t: 'erstelle', optionen: { karte: 'gibtsnicht' } });
  gleich(emma.letzte('raum').raum.optionen, { karte: 'platine' }, 'eine unbekannte Karte wird zur Platine');
  const code = emma.letzte('raum').raum.code;
  max.sag({ t: 'betrete', code: code });
  emma.sag({ t: 'starte' });
  const start = max.letzte('stand').ansicht;
  gleich(start.spieler.map((s) => s.name), ['Emma', 'Max'], 'im Spiel sind beide Kinder');
  gleich(start.spieler[1].id, max.letzte('willkommen').du, 'Max’ Kennung im Spiel ist seine Platz-Kennung');

  max.sag({ t: 'befehl', befehl: { art: 'baue', typ: 'laser', x: 2, y: 2 } });
  emma.sag({ t: 'befehl', befehl: { art: 'baue', typ: 'laser', x: 2, y: 2 } });
  gleich(emma.letzte('fehler').text, 'Hier steht schon ein Turm.', 'wer zu spät kommt, bekommt einen freundlichen Hinweis');
  emma.sag({ t: 'befehl', befehl: { art: 'bereit' } });
  max.sag({ t: 'befehl', befehl: { art: 'bereit' } });
  w.spule(3000);
  const a = emma.letzte('stand').ansicht;
  gleich(a.welle, 1, 'wenn beide bereit sind, läuft Welle 1');
  gleich(a.tuerme.length, 1, 'Max’ Turm steht');
  pruefe(a.glitchies.length > 0, 'Glitchies sind unterwegs');
  pruefe(emma.alle('stand').some((s) => s.ereignisse.some((e) => e.art === 'welle')), 'das Ereignis »welle« kam bei Emma an');

  emma.weg();
  w.spule(200);
  gleich(max.letzte('stand').ansicht.spieler[0].da, false, 'im Spiel sieht man: Emma ist gerade weg (💤)');
}

/* ============================================================ */
console.log('\n=== TEST: Eine selbst gemalte Karte im Raum ===');
{
  const w = neueWelt();
  const emma = w.kind('Emma', '🦊', 'neon-waechter');
  emma.sag({ t: 'erstelle' });
  const eigene = ['................', 'S###############', '...............#', '...............#', '...............#',
                  '...............#', '...............#', '...............#', '...............#', '...............K'];
  emma.sag({ t: 'optionen', optionen: { karte: 'eigene', raster: ['S#K'] } });
  pruefe(emma.letzte('fehler').text.indexOf('nicht spielbar') !== -1, 'eine kaputte eigene Karte lehnt der Server ab');
  emma.sag({ t: 'optionen', optionen: { karte: 'eigene', raster: eigene } });
  gleich(emma.letzte('raum').raum.optionen, { karte: 'eigene', raster: eigene, welt: 'neon' },
         'eine spielbare eigene Karte nimmt er an (ohne Welt liegt sie in Neon)');
  emma.sag({ t: 'optionen', optionen: { karte: 'eigene', raster: eigene, welt: 'burg' } });
  gleich(emma.letzte('raum').raum.optionen.welt, 'burg', 'eine eigene Karte kann auch in der Burg liegen');
  emma.sag({ t: 'optionen', optionen: { karte: 'eigene', raster: eigene } });
  emma.sag({ t: 'starte' });
  emma.sag({ t: 'befehl', befehl: { art: 'bereit' } });
  w.spule(2000);
  const a = emma.letzte('stand').ansicht;
  pruefe(a.welle === 1 && a.glitchies.length > 0, 'auf der eigenen Karte laufen Glitchies');
  pruefe(!NEON.zaehltFuerRuhmeshalle({ karte: 'eigene' }), 'und die Runde zählt nicht für die Ruhmeshalle');
}

/* ============================================================ */
console.log('\n=== TEST: Gepäck — jedes Kind bringt seinen Helden mit ===');
{
  const H = INSELN.regeln, w = neueWelt();
  const heldin = H.neuerHeld('tauhueter');
  heldin.gold = 77; heldin.ep = H.STUFEN[3];
  const emma = w.kind('Emma', '🦊', 'himmelsinseln', undefined, heldin);
  const max = w.kind('Max', '🐼', 'himmelsinseln', undefined, { klasse: 'zauberer', gold: 'viel', besitz: { atombombe: 9 } });
  emma.sag({ t: 'erstelle' });
  gleich(emma.letzte('raum').raum.sitze[0].schild, { klasse: 'tauhueter', stufe: 4 }, 'in der Lobby sehen alle Klasse und Stufe');
  pruefe(JSON.stringify(emma.letzte('raum')).indexOf('besitz') === -1, 'aber nicht den ganzen Rucksack');
  max.sag({ t: 'betrete', code: emma.letzte('raum').raum.code });
  gleich(emma.letzte('raum').raum.sitze[1].schild, { klasse: 'sturmschild', stufe: 1 }, 'aus kaputtem Gepäck wird ein frischer Held');

  const vorher = emma.alle('raum').length;
  max.sag({ t: 'gepaeck', gepaeck: H.neuerHeld('windpfeil') });
  gleich(emma.letzte('raum').raum.sitze[1].schild.klasse, 'windpfeil', 'wechselt Max in der Lobby die Klasse, sieht Emma es sofort');
  max.sag({ t: 'gepaeck', gepaeck: H.neuerHeld('windpfeil') });
  gleich(emma.alle('raum').length, vorher + 1, 'ändert sich nichts Sichtbares, gibt es auch keine neue Nachricht');

  max.sag({ t: 'bereit' });
  emma.sag({ t: 'starte' });
  const stand = max.letzte('stand').ansicht;
  gleich(stand.helden.map((h) => [h.name, h.klasse, h.gold]), [['Emma', 'tauhueter', 77], ['Max', 'windpfeil', 20]], 'mit genau diesen Helden geht es los');

  const reich = H.neuerHeld('windpfeil');
  reich.gold = 9999;
  max.sag({ t: 'gepaeck', gepaeck: reich });
  w.spule(1000);
  gleich(max.letzte('stand').ansicht.helden[1].gold, 20, 'mitten im Abenteuer ändert neues Gepäck nichts mehr');

  const token = max.letzte('willkommen').token, wer = max.letzte('willkommen').du;
  max.weg();
  w.spule(500);
  gleich(emma.letzte('stand').ansicht.helden[1].da, false, 'schläft Max’ Tablet ein, sieht Emma das');
  const wieder = w.kind('Max', '🐼', 'himmelsinseln', token);
  gleich([wieder.letzte('willkommen').du, wieder.letzte('stand').ansicht.helden[1].klasse], [wer, 'windpfeil'], 'mit dem Schlüssel kommt er zu seinem Helden zurück');

  const zahl = w.kind('Lea', '🦉', 'zaehlen', undefined, { ganz: 'egal' });
  zahl.sag({ t: 'erstelle' });
  gleich(zahl.letzte('raum').raum.sitze[0].schild, undefined, 'Spiele ohne Gepäck merken davon nichts');
}

console.log('');
if (fehler === 0) {
  console.log('🎉 Alle Spielraum-Tests bestanden!');
} else {
  console.log('💥 ' + fehler + ' Spielraum-Test(s) fehlgeschlagen.');
  process.exit(1);
}
