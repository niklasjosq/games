/* ============================================================
   HIMMELSINSELN — die Kataloge.

   Hier steht, WAS es gibt: Klassen, Fähigkeiten, Wesen, Gegenstände,
   Bodenfelder, Stufen und Schwierigkeiten. WAS PASSIERT, steht in
   kampf.js, raetsel.js und regeln.js — und die fragen nie nach einem
   Namen, immer nur nach der »art« oder nach Zahlen von hier.

   Etwas Neues dazubauen?
     * ein Gegenstand  → ein Eintrag in GEGENSTAENDE
     * ein Wesen       → ein Eintrag in WESEN (dazu ein Bild in bilder.js oder bilder-ferne.js)
     * eine Fähigkeit  → ein Eintrag in FAEHIGKEITEN mit einer »art«,
                         die kampf.js kennt
     * ein Level       → eine Datei in regeln/level/ (siehe LIESMICH.md)

   Alle Dateien in regeln/ laufen im Browser UND auf dem Heimserver.
   Deshalb: keine Seite, keine Leinwand, keine Uhr, kein Math.random.
   ============================================================ */

var HIMMEL = typeof HIMMEL === 'undefined' ? {} : HIMMEL;

(function (H) {
  'use strict';

  /* Hochzählen, wenn Browser und Server sich sonst nicht mehr verstehen —
     alte offene Seiten bekommen dann »bitte neu laden« */
  H.VERSION = 2;
  H.SCHRITT = 0.05;                 // immer in Zwanzigstel-Sekunden rechnen
  H.MAX_SPIELER = 4;

  function friere(o) {
    for (const k of Object.keys(o)) if (o[k] && typeof o[k] === 'object') friere(o[k]);
    return Object.freeze(o);
  }
  H.friere = friere;

  H.hat = function (objekt, schluessel) {
    return typeof schluessel === 'string' && Object.prototype.hasOwnProperty.call(objekt, schluessel);
  };

  /* ============================================================
     BODEN — die festen Zeichen in den Level-Bildern.
     geh:   kann man darauf laufen?
     sicht: kann man (und ein Pfeil) darüber hinweg?
     ============================================================ */
  H.FELDER = friere({
    ' ': { look: 'himmel',   geh: false, sicht: true },
    '.': { look: 'gras',     geh: true,  sicht: true },
    '*': { look: 'blumen',   geh: true,  sicht: true },
    ',': { look: 'weg',      geh: true,  sicht: true },
    '=': { look: 'planken',  geh: true,  sicht: true },
    '_': { look: 'stein',    geh: true,  sicht: true },
    '#': { look: 'fels',     geh: false, sicht: false },
    'T': { look: 'baum',     geh: false, sicht: false },
    '~': { look: 'wasser',   geh: false, sicht: true },
    '^': { look: 'kristall', geh: false, sicht: true }
  });

  /* ============================================================
     KLASSEN
     angriff.art: 'nah' (schlägt) oder 'fern' (schießt)
     hilft: so viel schneller hilft diese Klasse anderen auf (1 = normal)
     ============================================================ */
  H.KLASSEN = friere({
    sturmschild: {
      name: 'Sturmschild', symbol: '🛡️', rolle: 'Beschützt die anderen',
      text: 'Hält am meisten aus und zieht die Wesen auf sich, damit die anderen in Ruhe zielen können.',
      leben: 140, schaden: 13, ruestung: 0.15, tempo: 3.6, hilft: 1,
      angriff: { art: 'nah', reichweite: 1.6, takt: 0.75, geschoss: null },
      faehigkeiten: ['schildwall', 'donnerruf'], startWaffe: 'holzschild'
    },
    windpfeil: {
      name: 'Windpfeil', symbol: '🏹', rolle: 'Trifft aus der Ferne',
      text: 'Schießt weit und ist am schnellsten. Am besten Abstand halten!',
      leben: 95, schaden: 11, ruestung: 0, tempo: 4.0, hilft: 1,
      angriff: { art: 'fern', reichweite: 6.5, takt: 0.7, geschoss: 'pfeil' },
      faehigkeiten: ['dreifachpfeil', 'windsprung'], startWaffe: 'haselbogen'
    },
    blitzweber: {
      name: 'Blitzweber', symbol: '⚡', rolle: 'Trifft viele auf einmal',
      text: 'Lässt Blitze springen und friert Wesen ein. Magie geht durch jeden Panzer.',
      leben: 90, schaden: 13, ruestung: 0, tempo: 3.7, hilft: 1,
      angriff: { art: 'fern', reichweite: 5.5, takt: 0.95, geschoss: 'blitz', magie: true },
      faehigkeiten: ['kettenblitz', 'eiswolke'], startWaffe: 'funkenstab'
    },
    tauhueter: {
      name: 'Tauhüter', symbol: '🌿', rolle: 'Heilt und hilft auf',
      text: 'Heilt alle in der Nähe und hilft doppelt so schnell wieder auf die Beine.',
      leben: 105, schaden: 10, ruestung: 0.05, tempo: 3.8, hilft: 2,
      angriff: { art: 'fern', reichweite: 5, takt: 0.75, geschoss: 'licht' },
      faehigkeiten: ['heilregen', 'aufwind'], startWaffe: 'tauzweig'
    },
    falkenruf: {
      name: 'Falkenruf', symbol: '🦅', rolle: 'Kämpft mit einem Falken',
      text: 'Pfeift einen Sturmfalken herbei, der von allein mitkämpft — und im Sturzflug Wesen betäubt.',
      leben: 100, schaden: 11, ruestung: 0, tempo: 3.9, hilft: 1,
      angriff: { art: 'fern', reichweite: 5, takt: 0.75, geschoss: 'feder' },
      faehigkeiten: ['sturmfalke', 'sturzflug'], startWaffe: 'falkenpfeife'
    },
    tueftler: {
      name: 'Funkentüftler', symbol: '🔧', rolle: 'Baut Türme und Knallkapseln',
      text: 'Stellt einen Blitzturm auf, der von selbst schießt, und wirft Knallkapseln mitten ins Gewimmel.',
      leben: 110, schaden: 11, ruestung: 0.05, tempo: 3.6, hilft: 1,
      angriff: { art: 'fern', reichweite: 5.5, takt: 0.85, geschoss: 'schraube' },
      faehigkeiten: ['blitzturm', 'knallkapsel'], startWaffe: 'schleuder'
    },
    nebeltaenzer: {
      name: 'Nebeltänzer', symbol: '🌀', rolle: 'Flink und kaum zu fassen',
      text: 'Wirbelt mitten hinein, trifft alle ringsum — und verschwindet im Nebel, bevor jemand zurückhaut.',
      leben: 115, schaden: 9, ruestung: 0.08, tempo: 4.2, hilft: 1,
      angriff: { art: 'nah', reichweite: 1.5, takt: 0.45, geschoss: null },
      faehigkeiten: ['wirbeltanz', 'nebelschritt'], startWaffe: 'papierfaecher'
    },
    liederfink: {
      name: 'Liederfink', symbol: '🎵', rolle: 'Macht alle stärker',
      text: 'Mit dem Mutlied treffen alle viel härter, und das Schlaflied schickt Wesen ins Land der Träume.',
      leben: 100, schaden: 11, ruestung: 0, tempo: 3.8, hilft: 1.5,
      angriff: { art: 'fern', reichweite: 5, takt: 0.8, geschoss: 'note' },
      faehigkeiten: ['mutlied', 'schlaflied'], startWaffe: 'hirtenfloete'
    }
  });
  H.KLASSEN_REIHE = friere(['sturmschild', 'windpfeil', 'blitzweber', 'tauhueter', 'falkenruf', 'tueftler', 'nebeltaenzer', 'liederfink']);

  /* ============================================================
     FÄHIGKEITEN
     ab:     ab welcher Stufe man sie kann
     pause:  Sekunden, bis sie wieder geht
     faktor: mal dem eigenen Schaden (oder der eigenen Heilkraft)
     ============================================================ */
  H.FAEHIGKEITEN = friere({
    schildwall:    { name: 'Schildwall', symbol: '🛡️', art: 'schutz', ab: 1, pause: 13, radius: 4, dauer: 5, wert: 0.55,
                     text: 'Alle in der Nähe nehmen 5 Sekunden lang nur halb so viel Schaden.' },
    donnerruf:     { name: 'Donnerruf', symbol: '📣', art: 'spott', ab: 3, pause: 11, radius: 5.5, dauer: 4.5, faktor: 1.2,
                     text: 'Alle Wesen in der Nähe gehen auf dich los statt auf die anderen.' },
    dreifachpfeil: { name: 'Dreifachpfeil', symbol: '🎯', art: 'mehrfach', ab: 1, pause: 7, radius: 7.5, anzahl: 3, faktor: 1.7,
                     text: 'Drei starke Pfeile auf einmal — auf drei Wesen oder alle auf eins.' },
    windsprung:    { name: 'Windsprung', symbol: '💨', art: 'sprung', ab: 3, pause: 8, weite: 4.5, dauer: 1.2,
                     text: 'Ein weiter Satz nach vorn. Dabei kann dich nichts treffen.' },
    kettenblitz:   { name: 'Kettenblitz', symbol: '⚡', art: 'kette', ab: 1, pause: 8, radius: 6.5, sprung: 3.5, anzahl: 5, faktor: 1.5,
                     text: 'Ein Blitz, der von Wesen zu Wesen springt — bis zu fünf.' },
    eiswolke:      { name: 'Eiswolke', symbol: '❄️', art: 'wolke', ab: 3, pause: 12, radius: 2.6, weite: 7, dauer: 5, faktor: 0.35,
                     text: 'Eine eisige Wolke: Wesen darin werden ganz langsam.' },
    heilregen:     { name: 'Heilregen', symbol: '💧', art: 'heilung', ab: 1, pause: 9, radius: 5, wert: 38,
                     text: 'Heilt dich und alle in der Nähe.' },
    aufwind:       { name: 'Aufwind', symbol: '🕊️', art: 'aufhelfen', ab: 3, pause: 24, radius: 6, dauer: 6, wert: 30,
                     text: 'Hilft allen in der Nähe sofort auf und gibt jedem einen Schild.' },
    sturmfalke:    { name: 'Sturmfalke', symbol: '🦅', art: 'begleiter', ab: 1, pause: 20, radius: 0, helfer: 'falke', dauer: 14, faktor: 0.75,
                     text: 'Dein Falke kommt und greift 14 Sekunden lang von allein an.' },
    sturzflug:     { name: 'Sturzflug', symbol: '☄️', art: 'sturz', ab: 3, pause: 11, radius: 7.5, faktor: 2.6, dauer: 2.5,
                     text: 'Der Falke stürzt sich auf ein Wesen: viel Schaden, und es ist kurz benommen.' },
    blitzturm:     { name: 'Blitzturm', symbol: '🗼', art: 'begleiter', ab: 1, pause: 16, radius: 0, helfer: 'turm', dauer: 12, faktor: 0.7,
                     text: 'Baut einen kleinen Turm auf, der 12 Sekunden lang auf alles schießt, was näher kommt.' },
    knallkapsel:   { name: 'Knallkapsel', symbol: '💣', art: 'bombe', ab: 3, pause: 9, radius: 2.3, weite: 7, dauer: 0.8, faktor: 2.2, benommen: 1.2,
                     text: 'Eine Kapsel mit Lunte: Kurz warten, dann macht es Wumm — und alle ringsum sind benommen.' },
    wirbeltanz:    { name: 'Wirbeltanz', symbol: '🌀', art: 'wirbel', ab: 1, pause: 7, radius: 2.3, faktor: 1.9, schub: 1.1,
                     text: 'Eine schnelle Drehung trifft alle ringsum und schubst sie weg.' },
    nebelschritt:  { name: 'Nebelschritt', symbol: '👻', art: 'tarnung', ab: 3, pause: 12, radius: 0, dauer: 4, faktor: 3,
                     text: 'Vier Sekunden lang sieht dich kein Wesen. Dein nächster Treffer zählt dreifach!' },
    mutlied:       { name: 'Mutlied', symbol: '🎶', art: 'staerke', ab: 1, pause: 14, radius: 6, dauer: 7, wert: 1.4,
                     text: 'Alle in der Nähe treffen 7 Sekunden lang viel härter und laufen schneller.' },
    schlaflied:    { name: 'Schlaflied', symbol: '💤', art: 'schlaf', ab: 3, pause: 15, radius: 4.5, dauer: 3.5,
                     text: 'Wesen in der Nähe schlafen kurz ein. Große gähnen nur ein bisschen.' }
  });
  /* Wer einem hilft (sturmfalke, blitzturm). tempo 0 = steht fest */
  H.HELFER = friere({
    falke: { tempo: 7.5, takt: 0.8, reichweite: 0.9, sicht: 8, geschoss: null },
    turm:  { tempo: 0,   takt: 0.7, reichweite: 6,   sicht: 6, geschoss: 'funke' }
  });
  H.MEISTER_AB = 6;                 // ab dieser Stufe sind alle Fähigkeiten stärker
  H.MEISTER_FAKTOR = 1.35;
  H.MEISTER_PAUSE = 0.8;

  /* ============================================================
     WESEN — die Sturmwesen.
     verhalten: 'nah'     läuft hin und haut
                'werfer'  hält Abstand und wirft (mit Warnkreis — ausweichen!)
                'ansturm' zielt, rennt los, ist danach benommen
                'fuerst'  der Sturmfürst mit Phasen und Schild
                'drache'  speit Frost und fliegt auf; Glut schmilzt seinen Schild
     panzerVorn: so viel Schaden kommt von vorn noch durch
     nurImLicht: so viel Schaden kommt im Dunkeln noch durch
     nurImStrahl: so viel Schaden kommt durch, solange es in keinem Lichtstrahl stand
     ruft:       holt sich ab und zu Verstärkung
     platzt:     knallt kurz nach dem Besiegen (mit Warnkreis)
     kuehlt:     so viele Sekunden läuft man nach einem Treffer langsamer
     ============================================================ */
  H.WESEN = friere({
    wirbelwicht: {
      name: 'Wirbelwicht', text: 'Klein, schnell und selten allein.',
      verhalten: 'nah', leben: 34, schaden: 7, takt: 1.1, reichweite: 1.0, tempo: 2.9, sicht: 6.5,
      gold: 4, ep: 6, punkte: 10
    },
    hagelwerfer: {
      name: 'Hagelwerfer', text: 'Wirft Hagel aus der Ferne. Raus aus dem roten Kreis!',
      verhalten: 'werfer', leben: 30, schaden: 13, takt: 2.6, reichweite: 6.5, abstand: 4, tempo: 2.2, sicht: 8,
      wurf: { radius: 1.1, warnung: 1.1 },
      gold: 6, ep: 9, punkte: 15
    },
    nebelschleicher: {
      name: 'Nebelschleicher', text: 'Im Dunkeln kaum zu treffen — bringt eine Laterne in seine Nähe!',
      verhalten: 'nah', leben: 48, schaden: 10, takt: 1.2, reichweite: 1.0, tempo: 2.7, sicht: 6, nurImLicht: 0.15,
      gold: 8, ep: 12, punkte: 20
    },
    donnerkaefer: {
      name: 'Donnerkäfer', text: 'Von vorn dick gepanzert. Greift von hinten an, nehmt Magie — oder wartet, bis er zuschlägt.',
      verhalten: 'nah', leben: 95, schaden: 16, takt: 2.3, reichweite: 1.2, tempo: 1.7, sicht: 6, panzerVorn: 0.3, offenNachSchlag: 1.1,
      gold: 12, ep: 18, punkte: 30
    },
    blitzbrut: {
      name: 'Blitzbrut', text: 'Zerplatzt in zwei Funken, wenn man sie besiegt.',
      verhalten: 'nah', leben: 46, schaden: 9, takt: 1.2, reichweite: 1.0, tempo: 2.4, sicht: 6.5, teiltSich: { typ: 'blitzfunke', anzahl: 2 },
      gold: 6, ep: 10, punkte: 20
    },
    blitzfunke: {
      name: 'Funke', text: 'Klein, aber flink.',
      verhalten: 'nah', leben: 16, schaden: 5, takt: 0.9, reichweite: 0.9, tempo: 3.3, sicht: 8,
      gold: 1, ep: 3, punkte: 5
    },
    boeenriese: {
      name: 'Böenriese', text: 'Groß, laut und stark. Stampft er auf, lauft aus dem Kreis!',
      verhalten: 'nah', gross: true, leben: 260, schaden: 15, takt: 1.6, reichweite: 1.5, tempo: 1.9, sicht: 9,
      stoss: { alle: 6, radius: 2.8, schaden: 22, warnung: 1.4 },
      gold: 40, ep: 45, punkte: 150
    },
    gewitterwidder: {
      name: 'Gewitterwidder', text: 'Rennt blindlings los. Prallt er gegen eine Wand, ist er benommen — dann drauf!',
      verhalten: 'ansturm', gross: true, leben: 420, schaden: 12, takt: 1.5, reichweite: 1.5, tempo: 2.0, sicht: 10,
      ansturm: { alle: 4.5, warnung: 1.1, tempo: 11, weite: 9, schaden: 26, benommen: 3, faktor: 1.6 },
      gold: 70, ep: 80, punkte: 300
    },
    sturmfuerst: {
      name: 'Der Sturmfürst', text: 'Sein Sturmschild hält alles ab. Nur wenn alle Blitzableiter zugleich leuchten, zerbricht er.',
      verhalten: 'fuerst', gross: true, leben: 1250, schaden: 18, takt: 1.5, reichweite: 1.9, tempo: 2.1, sicht: 12,
      stoss: { alle: 7, radius: 3.2, schaden: 26, warnung: 1.5 },
      hagel: { alle: 3.4, radius: 1.2, schaden: 16, warnung: 1.3, anzahl: 3 },
      // ab: Anteil der Lebenspunkte, bei dem die Phase beginnt. Jede Phase beginnt mit Schild.
      phasen: [{ ab: 1 }, { ab: 0.66 }, { ab: 0.33 }],
      benommen: 4.5, faktor: 1.3,
      gold: 200, ep: 220, punkte: 1000
    },
    /* --- Pilzwald --- */
    klettenigel: {
      name: 'Klettenigel', text: 'Rollt sich ein und kugelt los. Geh zur Seite, dann rollt er gegen den nächsten Baum!',
      verhalten: 'ansturm', leben: 52, schaden: 8, takt: 1.3, reichweite: 1.0, tempo: 2.3, sicht: 7,
      ansturm: { alle: 4, warnung: 0.9, tempo: 9, weite: 6, schaden: 15, benommen: 2, faktor: 1.5 },
      gold: 7, ep: 11, punkte: 20
    },
    pustepilz: {
      name: 'Pustepilz', text: 'Steht fest und pustet Sporen um sich. Schießt von Weitem — oder springt zwischen zwei Pustern hinein.',
      verhalten: 'nah', leben: 60, schaden: 5, takt: 2, reichweite: 1.0, tempo: 0, sicht: 4.5,
      stoss: { alle: 3, radius: 2.1, schaden: 13, warnung: 1.0 },
      gold: 7, ep: 11, punkte: 20
    },
    grummelmoos: {
      name: 'Grummelmoos', text: 'Ein uralter Moosriese mit schlechter Laune. Ruft Klettenigel zu Hilfe, wenn er stampft.',
      verhalten: 'nah', gross: true, leben: 760, schaden: 15, takt: 1.7, reichweite: 1.7, tempo: 1.7, sicht: 10,
      stoss: { alle: 6.5, radius: 3, schaden: 22, warnung: 1.4 },
      ruft: { alle: 13, typ: 'klettenigel', anzahl: 2, hoechstens: 4 },
      gold: 90, ep: 110, punkte: 400
    },
    /* --- Uhrwerkstadt --- */
    tickwanze: {
      name: 'Tickwanze', text: 'Zum Aufziehen. Besiegt? Dann schnell weg: Sie tickt noch kurz und knallt!',
      verhalten: 'nah', leben: 40, schaden: 9, takt: 1.1, reichweite: 1.0, tempo: 3.1, sicht: 7,
      platzt: { radius: 1.5, schaden: 14, warnung: 1.1 },
      gold: 7, ep: 11, punkte: 20
    },
    dampfdrossel: {
      name: 'Dampfdrossel', text: 'Ein Blechvogel, der heiße Dampfwolken spuckt. Raus aus dem Kreis!',
      verhalten: 'werfer', leben: 44, schaden: 14, takt: 2.2, reichweite: 7, abstand: 4.5, tempo: 2.7, sicht: 8,
      wurf: { radius: 1.2, warnung: 1.0 },
      gold: 9, ep: 13, punkte: 25
    },
    rostkoloss: {
      name: 'Rostkoloss', text: 'Seine Rostschicht hält fast alles ab. Lockt ihn in den Sonnenstrahl — dann glüht er und wird weich!',
      verhalten: 'nah', gross: true, leben: 980, schaden: 17, takt: 1.8, reichweite: 1.7, tempo: 1.9, sicht: 12, nurImStrahl: 0.15, weich: 5,
      stoss: { alle: 7, radius: 3, schaden: 24, warnung: 1.4 },
      ruft: { alle: 14, typ: 'tickwanze', anzahl: 2, hoechstens: 4 },
      gold: 120, ep: 140, punkte: 500
    },
    /* --- Frostgipfel --- */
    frostwolf: {
      name: 'Frostwolf', text: 'Schnell und nie allein. Sein Biss ist so kalt, dass du kurz langsamer läufst.',
      verhalten: 'nah', leben: 50, schaden: 9, takt: 1.1, reichweite: 1.0, tempo: 3.5, sicht: 7.5, kuehlt: 1.2,
      gold: 8, ep: 12, punkte: 25
    },
    schneeschleuder: {
      name: 'Schneeschleuder', text: 'Ein Schneemann mit Wurfarm. Wirft große Bälle, die alles auskühlen.',
      verhalten: 'werfer', leben: 56, schaden: 14, takt: 2.5, reichweite: 7, abstand: 4, tempo: 1.9, sicht: 8, kuehlt: 2,
      wurf: { radius: 1.3, warnung: 1.1 },
      gold: 9, ep: 14, punkte: 25
    },
    frostdrache: {
      name: 'Frostdrache Kalvi', text: 'Eine Kette aus Sturmeis macht ihn wild. Tragt die Glut zu ihm, dann schmilzt sie — und befreit ihn!',
      verhalten: 'drache', gross: true, leben: 1500, schaden: 18, takt: 1.7, reichweite: 2.0, tempo: 2.2, sicht: 13, kuehlt: 1.5,
      atem: { alle: 5.5, warnung: 1.2, schaden: 24 },
      flug: { alle: 17, dauer: 4.2, radius: 2.7, schaden: 24, warnung: 1.3 },
      phasen: [{ ab: 1 }, { ab: 0.66 }, { ab: 0.33 }],
      schmilzt: { radius: 3.2, dauer: 1.2 },
      benommen: 5, faktor: 1.3, frei: true,
      gold: 250, ep: 280, punkte: 1200
    }
  });

  /* ============================================================
     GEGENSTÄNDE
     platz: 'waffe' | 'ruestung' | 'schmuck' | 'trank'
     klasse: nur bei Waffen — wer damit umgehen kann
     werte: schaden, leben, ruestung (Anteil), tempo (Anteil), heilung (Anteil)
     ab: ab so vielen geschafften Leveln gibt es das (beim Händler und in Truhen)
     ============================================================ */
  H.GEGENSTAENDE = friere({
    /* Waffen */
    holzschild:   { name: 'Holzschild',        symbol: '🪵', platz: 'waffe', klasse: 'sturmschild', selten: 1, ab: 0, preis: 0,   werte: {} },
    wolkenschild: { name: 'Wolkenschild',      symbol: '🛡️', platz: 'waffe', klasse: 'sturmschild', selten: 2, ab: 0, preis: 90,  werte: { schaden: 4, leben: 15 } },
    donnerschild: { name: 'Donnerschild',      symbol: '🔱', platz: 'waffe', klasse: 'sturmschild', selten: 3, ab: 1, preis: 300, werte: { schaden: 9, leben: 30, ruestung: 0.05 } },
    haselbogen:   { name: 'Haselbogen',        symbol: '🪃', platz: 'waffe', klasse: 'windpfeil', selten: 1, ab: 0, preis: 0,   werte: {} },
    federbogen:   { name: 'Federbogen',        symbol: '🏹', platz: 'waffe', klasse: 'windpfeil', selten: 2, ab: 0, preis: 90,  werte: { schaden: 4, tempo: 0.03 } },
    sturmbogen:   { name: 'Sturmbogen',        symbol: '🎯', platz: 'waffe', klasse: 'windpfeil', selten: 3, ab: 1, preis: 300, werte: { schaden: 9, tempo: 0.05 } },
    funkenstab:   { name: 'Funkenstab',        symbol: '🪄', platz: 'waffe', klasse: 'blitzweber', selten: 1, ab: 0, preis: 0,   werte: {} },
    kristallstab: { name: 'Kristallstab',      symbol: '🔮', platz: 'waffe', klasse: 'blitzweber', selten: 2, ab: 0, preis: 90,  werte: { schaden: 5 } },
    gewitterstab: { name: 'Gewitterstab',      symbol: '🌩️', platz: 'waffe', klasse: 'blitzweber', selten: 3, ab: 1, preis: 300, werte: { schaden: 10, leben: 10 } },
    tauzweig:     { name: 'Tauzweig',          symbol: '🌱', platz: 'waffe', klasse: 'tauhueter', selten: 1, ab: 0, preis: 0,   werte: {} },
    lichtzweig:   { name: 'Lichtzweig',        symbol: '🌿', platz: 'waffe', klasse: 'tauhueter', selten: 2, ab: 0, preis: 90,  werte: { schaden: 3, heilung: 0.2 } },
    morgenzweig:  { name: 'Morgenzweig',       symbol: '🌸', platz: 'waffe', klasse: 'tauhueter', selten: 3, ab: 1, preis: 300, werte: { schaden: 8, heilung: 0.4 } },
    falkenpfeife: { name: 'Falkenpfeife',      symbol: '🪶', platz: 'waffe', klasse: 'falkenruf', selten: 1, ab: 0, preis: 0,   werte: {} },
    silberpfeife: { name: 'Silberpfeife',      symbol: '🎐', platz: 'waffe', klasse: 'falkenruf', selten: 2, ab: 0, preis: 90,  werte: { schaden: 4, tempo: 0.02 } },
    adlerhorn:    { name: 'Adlerhorn',         symbol: '📯', platz: 'waffe', klasse: 'falkenruf', selten: 3, ab: 1, preis: 300, werte: { schaden: 9, leben: 15 } },
    schleuder:    { name: 'Schraubenschleuder', symbol: '🔩', platz: 'waffe', klasse: 'tueftler', selten: 1, ab: 0, preis: 0,   werte: {} },
    kupferzange:  { name: 'Kupferschleuder',   symbol: '🔧', platz: 'waffe', klasse: 'tueftler', selten: 2, ab: 0, preis: 90,  werte: { schaden: 4, leben: 10 } },
    funkenhammer: { name: 'Funkenschleuder',   symbol: '⚙️', platz: 'waffe', klasse: 'tueftler', selten: 3, ab: 1, preis: 300, werte: { schaden: 9, ruestung: 0.04 } },
    papierfaecher: { name: 'Papierfächer',     symbol: '🎏', platz: 'waffe', klasse: 'nebeltaenzer', selten: 1, ab: 0, preis: 0,   werte: {} },
    seidenfaecher: { name: 'Seidenfächer',     symbol: '🎀', platz: 'waffe', klasse: 'nebeltaenzer', selten: 2, ab: 0, preis: 90,  werte: { schaden: 3, tempo: 0.03 } },
    sturmfaecher: { name: 'Sturmfächer',       symbol: '🌪️', platz: 'waffe', klasse: 'nebeltaenzer', selten: 3, ab: 1, preis: 300, werte: { schaden: 7, leben: 20 } },
    hirtenfloete: { name: 'Hirtenflöte',       symbol: '🎶', platz: 'waffe', klasse: 'liederfink', selten: 1, ab: 0, preis: 0,   werte: {} },
    silberfloete: { name: 'Silberflöte',       symbol: '🎼', platz: 'waffe', klasse: 'liederfink', selten: 2, ab: 0, preis: 90,  werte: { schaden: 4, leben: 10 } },
    himmelsharfe: { name: 'Himmelsharfe',      symbol: '🎻', platz: 'waffe', klasse: 'liederfink', selten: 3, ab: 1, preis: 300, werte: { schaden: 9, tempo: 0.04 } },
    /* Meisterstücke: gibt es erst weit draußen */
    himmelsschild: { name: 'Himmelsschild',    symbol: '🔰', platz: 'waffe', klasse: 'sturmschild', selten: 4, ab: 4, preis: 900, werte: { schaden: 15, leben: 50, ruestung: 0.08 } },
    kometenbogen: { name: 'Kometenbogen',      symbol: '🌠', platz: 'waffe', klasse: 'windpfeil', selten: 4, ab: 4, preis: 900, werte: { schaden: 16, tempo: 0.06 } },
    sternenstab:  { name: 'Sternenstab',       symbol: '✨', platz: 'waffe', klasse: 'blitzweber', selten: 4, ab: 4, preis: 900, werte: { schaden: 17, leben: 20 } },
    sonnenzweig:  { name: 'Sonnenzweig',       symbol: '🌻', platz: 'waffe', klasse: 'tauhueter', selten: 4, ab: 4, preis: 900, werte: { schaden: 14, heilung: 0.6 } },
    greifenruf:   { name: 'Greifenruf',        symbol: '🦅', platz: 'waffe', klasse: 'falkenruf', selten: 4, ab: 4, preis: 900, werte: { schaden: 16, leben: 25 } },
    donnerwerk:   { name: 'Donnerschleuder',   symbol: '🛠️', platz: 'waffe', klasse: 'tueftler', selten: 4, ab: 4, preis: 900, werte: { schaden: 16, ruestung: 0.06 } },
    mondfaecher:  { name: 'Mondfächer',        symbol: '🌙', platz: 'waffe', klasse: 'nebeltaenzer', selten: 4, ab: 4, preis: 900, werte: { schaden: 12, leben: 35 } },
    sphaerengeige: { name: 'Sphärengeige',     symbol: '🪕', platz: 'waffe', klasse: 'liederfink', selten: 4, ab: 4, preis: 900, werte: { schaden: 16, tempo: 0.05 } },
    /* Rüstungen */
    federwams:    { name: 'Federwams',         symbol: '🧥', platz: 'ruestung', selten: 1, ab: 0, preis: 60,  werte: { leben: 15 } },
    wolkenwams:   { name: 'Wolkenwams',        symbol: '🥋', platz: 'ruestung', selten: 2, ab: 1, preis: 150, werte: { leben: 25, ruestung: 0.06 } },
    sturmpanzer:  { name: 'Sturmpanzer',       symbol: '🦺', platz: 'ruestung', selten: 3, ab: 2, preis: 420, werte: { leben: 45, ruestung: 0.12 } },
    drachenmantel: { name: 'Drachenmantel',    symbol: '🐉', platz: 'ruestung', selten: 4, ab: 5, preis: 950, werte: { leben: 75, ruestung: 0.18 } },
    /* Schmuck */
    windfeder:    { name: 'Windfeder',         symbol: '🪶', platz: 'schmuck', selten: 1, ab: 0, preis: 70,  werte: { tempo: 0.08 } },
    herzstein:    { name: 'Herzstein',         symbol: '💗', platz: 'schmuck', selten: 2, ab: 0, preis: 120, werte: { leben: 30 } },
    blitzauge:    { name: 'Blitzauge',         symbol: '👁️', platz: 'schmuck', selten: 2, ab: 1, preis: 160, werte: { schaden: 4 } },
    tautropfen:   { name: 'Tautropfen',        symbol: '💧', platz: 'schmuck', selten: 2, ab: 1, preis: 160, werte: { leben: 15, heilung: 0.25 } },
    kompassnadel: { name: 'Alte Kompassnadel', symbol: '🧭', platz: 'schmuck', selten: 3, ab: 2, preis: 450, werte: { schaden: 6, leben: 20, tempo: 0.05 } },
    glueckspilz:  { name: 'Glückspilz',        symbol: '🍄', platz: 'schmuck', selten: 3, ab: 3, preis: 500, werte: { leben: 45, heilung: 0.2 } },
    taschenuhr:   { name: 'Goldene Taschenuhr', symbol: '⏱️', platz: 'schmuck', selten: 4, ab: 4, preis: 850, werte: { schaden: 10, leben: 25, tempo: 0.08 } },
    /* Zum Verbrauchen */
    heiltrank:    { name: 'Heiltrank',         symbol: '🧪', platz: 'trank', selten: 1, ab: 0, preis: 15, hoechstens: 5, werte: {}, heilt: 0.5 }
  });
  H.SELTENHEIT = friere({ 1: { name: 'gewöhnlich', farbe: '#cfe0f5' }, 2: { name: 'selten', farbe: '#5cc8ff' }, 3: { name: 'episch', farbe: '#ffc94a' }, 4: { name: 'legendär', farbe: '#ff9ae6' } });
  H.VERKAUF_ANTEIL = 0.5;
  H.TRANK_PAUSE = 5;

  /* So viele Erfahrungspunkte braucht man INSGESAMT für Stufe 1, 2, 3 … */
  H.STUFEN = friere([0, 100, 240, 430, 680, 1000, 1400, 1900, 2500, 3200, 4100, 5200]);
  H.STUFE_LEBEN = 0.09;             // je Stufe 9 % mehr Leben
  H.STUFE_SCHADEN = 0.09;           // je Stufe 9 % mehr Schaden

  /* ============================================================
     WIE SCHWER?
     ============================================================ */
  H.SCHWIERIGKEITEN = friere({
    leicht: { name: 'Leicht', symbol: '🟢', text: 'Zum Kennenlernen und für die Jüngsten.', leben: 0.75, schaden: 0.6, lohn: 0.9, punkte: 0.8 },
    normal: { name: 'Normal', symbol: '🟡', text: 'So ist es gedacht.', leben: 1, schaden: 1, lohn: 1, punkte: 1 },
    schwer: { name: 'Schwer', symbol: '🔴', text: 'Für eingespielte Banden. Mehr Gold und Punkte.', leben: 1.35, schaden: 1.4, lohn: 1.3, punkte: 1.5 }
  });
  H.SCHWIERIGKEITEN_REIHE = friere(['leicht', 'normal', 'schwer']);
  /* Mehr Kinder = zähere Wesen (und mehr davon in den Wellen) */
  H.TEAM_LEBEN = friere([1, 1, 1.65, 2.3, 2.95]);
  H.TEAM_ANZAHL = friere([1, 1, 1.35, 1.7, 2]);
  /* Allein stehen alle Wesen um einen herum, und keiner hilft auf — dafür hauen sie sanfter */
  H.TEAM_SCHADEN = friere([1, 0.6, 0.85, 1, 1.05]);
  /* Mut: nach jedem »zurück zum Lager« wird es ganz leise leichter (höchstens
     MUT_MAX-mal). Das steht nirgends — aber so kommt jede Bande irgendwann weiter. */
  H.MUT_MAX = 6;
  H.MUT_WERT = 0.1;
  /* Fällt das Herz einer Verteidigung, hält es beim nächsten Mal so viel mehr aus
     (sonst hängt fest, wer allein ist und nicht so hart zuhaut) */
  H.HERZ_MUT = 0.2;

  H.SIGNALE = friere(['daumen', 'hilfe', 'party', 'warte']);
  H.SPIELER_FARBEN = friere(['#3aa0ff', '#ff9a2e', '#2fd07a', '#ff5c9a']);

  /* ---------- Zufall mit Gedächtnis (mulberry32) ----------
     Der Würfel liegt im Spielstand selbst — so läuft jede Runde mit
     demselben Anfang gleich ab, im Browser und auf dem Server. */
  H.wuerfel = function (z) {
    z.zufall = (z.zufall + 0x6D2B79F5) >>> 0;
    let t = z.zufall;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  /* ---------- Die Level melden sich hier an (regeln/level/*.js) ---------- */
  const level = [];
  H.LEVEL = level;
  H.meldeLevel = function (l) {
    level.push(friere(l));
    level.sort(function (a, b) { return a.nr - b.nr; });
  };
  H.levelNachId = function (id) {
    for (const l of level) if (l.id === id) return l;
    return null;
  };
})(HIMMEL);
