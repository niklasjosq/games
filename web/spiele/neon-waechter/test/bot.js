/* Bots, die Tower Defence spielen (beide Welten) — für die Tests und
   fürs Einstellen der Schwierigkeit (balance.js). Sie benutzen nur die
   Befehle, die auch ein Kind hat (baue, verbessere, bereit).

   Die Bots wählen Türme nach ihrer ART (schuss, puls, …) — in jeder
   Welt bauen sie also dieselbe Mischung, nur eben mit Bogentürmen
   statt Pixel-Lasern.

     geschickt — verteilt die Türme so, dass jedes Stück Bahn bewacht
                 ist, baut gemischt und verbessert, wenn alles voll ist
                 (so spielt ein Kind, das das Spiel gut kennt)
     klumpen   — auch geübt, stellt aber alles auf die Plätze, die am
                 meisten Bahn sehen (gut auf langen, dichten Bahnen)
     kind      — stellt irgendwelche Türme irgendwo neben die Bahn und
                 verbessert ab und zu (so spielt ein Kind beim ersten Mal)
     faul      — baut gar nichts

   Der Zufall der Bots hängt am seed: dieselbe Runde geht immer gleich aus. */
'use strict';

const REICHWEITE = 2.4;
const GESCHICKT_ARTEN = ['schuss', 'puls', 'schuss', 'kette', 'bombe', 'strahlen', 'fern', 'schuss'];
const KLUMPEN_ARTEN = ['schuss', 'schuss', 'puls', 'kette', 'schuss', 'strahlen'];

/* Die Türme einer Welt für eine Liste von Arten */
function typenFuer(K, welt, arten) {
  return arten.map(function (art) { return K.turmFuerArt(welt, art); });
}

function wuerfel(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* Alle Bauplätze mit der Zahl der Wegfelder in Reichweite */
function bauplaetze(K, karte) {
  const r = karte.raster, wege = [], liste = [];
  for (let y = 0; y < K.ZEILEN; y++) {
    for (let x = 0; x < K.SPALTEN; x++) if (K.istWeg(r[y][x])) wege.push({ x: x, y: y });
  }
  for (let y = 0; y < K.ZEILEN; y++) {
    for (let x = 0; x < K.SPALTEN; x++) {
      if (r[y][x] !== '.') continue;
      const sieht = wege.filter(function (w) { return (w.x - x) ** 2 + (w.y - y) ** 2 <= REICHWEITE * REICHWEITE; });
      liste.push({ x: x, y: y, sieht: sieht });
    }
  }
  return liste;
}

/* Gierig verteilen: ein Wegfeld zählt nur so lange voll, bis ein Turm es sieht */
function verteiltePlaetze(K, karte, anzahl) {
  const kandidaten = bauplaetze(K, karte);
  const gewicht = {};
  for (const k of kandidaten) for (const w of k.sieht) gewicht[w.x + ',' + w.y] = 1;
  const wahl = [];
  for (let i = 0; i < anzahl && wahl.length < kandidaten.length; i++) {
    let bester = null, wert = -1;
    for (const k of kandidaten) {
      if (wahl.indexOf(k) !== -1) continue;
      let w = 0;
      for (const f of k.sieht) w += gewicht[f.x + ',' + f.y];
      if (w > wert) { wert = w; bester = k; }
    }
    wahl.push(bester);
    for (const f of bester.sieht) gewicht[f.x + ',' + f.y] *= 0.35;
  }
  return wahl;
}

/* Spielt eine ganze Runde. optionen: {anzahl, seed, art, typen, startPegel, plaetze} */
function spiele(K, R, karte, optionen) {
  const o = optionen || {};
  const anzahl = o.anzahl || 1;
  const seed = o.seed || 1;
  const art = o.art || 'geschickt';
  const kinder = [];
  for (let i = 0; i < anzahl; i++) kinder.push({ id: 'k' + i, name: 'Kind' + i, avatar: '🦊' });
  const z = R.neueRunde(karte, kinder, seed, o.startPegel || 0);
  const zufall = wuerfel(seed * 7919 + 13);

  let orte;
  if (art === 'kind') {
    orte = bauplaetze(K, karte).filter(function (p) { return p.sieht.length >= 3; });
    // mischen
    for (let i = orte.length - 1; i > 0; i--) {
      const j = Math.floor(zufall() * (i + 1));
      const t = orte[i]; orte[i] = orte[j]; orte[j] = t;
    }
  } else if (art === 'klumpen') {
    orte = bauplaetze(K, karte).sort(function (a, b) { return b.sieht.length - a.sieht.length || a.y - b.y || a.x - b.x; })
      .slice(0, o.plaetze || 14);
  } else {
    orte = verteiltePlaetze(K, karte, o.plaetze || 16);
  }
  const welt = K.weltVon(karte);
  const typen = o.typen || (art === 'kind' ? K.WELTEN[welt].tuerme
                          : typenFuer(K, welt, art === 'klumpen' ? KLUMPEN_ARTEN : GESCHICKT_ARTEN));
  let typNr = 0;

  for (let t = 0; t < 6000 && z.status !== 'gewonnen' && z.status !== 'verloren'; t++) {
    for (const s of z.spieler) {
      for (let versuch = 0; art !== 'faul' && versuch < 6; versuch++) {
        const typ = art === 'kind' ? typen[Math.floor(zufall() * typen.length)] : typen[typNr % typen.length];
        const frei = orte.find(function (p) { return !z.tuerme.some(function (tu) { return tu.x === p.x && tu.y === p.y; }); });
        const lieberVerbessern = art === 'kind' && z.tuerme.length >= 6 && zufall() < 0.4;
        if (frei && !lieberVerbessern && s.energie >= K.TUERME[typ].kosten[0]) {
          if (R.befehl(z, s.id, { art: 'baue', typ: typ, x: frei.x, y: frei.y }).ok) typNr++;
          continue;
        }
        if (!frei || lieberVerbessern) {
          const eigene = z.tuerme.filter(function (tu) { return tu.besitzer === s.id && R.verbesserungsKosten(tu) !== null; })
            .sort(function (a, b) { return R.verbesserungsKosten(a) - R.verbesserungsKosten(b); });
          if (eigene.length && s.energie >= R.verbesserungsKosten(eigene[0])) {
            R.befehl(z, s.id, { art: 'verbessere', turm: eigene[0].id });
            continue;
          }
        }
        break;
      }
      if (z.status === 'aufbau') R.befehl(z, s.id, { art: 'bereit' });
    }
    for (let i = 0; i < 20; i++) R.rechne(z, R.SCHRITT);   // eine Sekunde
    R.nimmEreignisse(z);
  }
  return z;
}

module.exports = { spiele: spiele, verteiltePlaetze: verteiltePlaetze, bauplaetze: bauplaetze };
