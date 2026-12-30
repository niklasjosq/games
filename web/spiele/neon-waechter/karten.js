/* ============================================================
   TOWER DEFENCE — Welten, Karten, Türme, Wesen und Wellen.

   Reine Daten und ein paar Prüfungen: keine Seite, keine Leinwand.
   Diese Datei läuft an ZWEI Stellen:
     * im Browser (allein spielen, Karten-Editor) und
     * auf dem Heimserver (netz/), der im Mehrspieler-Modus aufpasst.
   Deshalb hängt alles an EINEM Namen (NEON_KARTEN — so hieß das
   Spiel, als es nur eine Welt hatte), und alle Tabellen sind
   eingefroren: niemand kann sie aus Versehen ändern.

   Es gibt zwei WELTEN mit denselben Regeln, aber eigenen Türmen,
   Wesen, Karten und Wörtern:
     neon — 💠 Neon-Wächter: Glitchies in der Neon-Stadt
     burg — 🏰 Burg-Wächter: Rabauken aus dem Dunkelwald
   Jeder Turm und jedes Wesen hat einen eigenen Namen (id) und
   gehört zu genau einer Welt. Eine Karte sagt mit »welt«, wo sie
   liegt; Karten ohne Welt (alte eigene Karten) liegen in Neon.

   Eine Karte ist ein Raster aus 10 Zeilen mit je 16 Zeichen:
     .  Bauplatz          #  Weg
     S  Start             K  Kern (Beat-Kern / Kronschatz)
     x  Deko (Hochhaus, Baum, Fels, Wasser — hier kann man nicht bauen)

   thema sagt nur der Leinwand, in welchen Farben die Karte gemalt wird.
   ============================================================ */

var NEON_KARTEN = (function () {
  'use strict';

  const SPALTEN = 16;
  const ZEILEN = 10;
  const MIN_WEG_LAENGE = 16;     // so viele Felder muss ein Glitchie mindestens laufen
  const MIN_BAUPLAETZE = 12;
  const MAX_STARTS = 2;
  const ERLAUBTE_ZEICHEN = '.#SKx';

  /* Alles tief einfrieren — Karten und Tabellen sind nur zum Lesen da. */
  function friere(wert) {
    if (wert && typeof wert === 'object' && !Object.isFrozen(wert)) {
      Object.freeze(wert);
      for (const k of Object.keys(wert)) friere(wert[k]);
    }
    return wert;
  }

  /* Jedem Eintrag einer Tabelle sagen, zu welcher Welt er gehört */
  function inWelt(welt, tabelle) {
    for (const id of Object.keys(tabelle)) tabelle[id].welt = welt;
    return tabelle;
  }

  /* ============================================================
     TÜRME — kosten[0] ist der Bau, kosten[1] und kosten[2] die
     Verbesserungen auf Stufe 2 und 3. Reichweite in Feldern,
     takt in Sekunden zwischen zwei Schüssen.

     art sagt den Regeln, WAS ein Turm tut — jede Welt hat für jede
     Art genau einen Turm:
       schuss   — schießt schnell auf den vordersten
       puls     — trifft auf jeden Beat alle in der Nähe und bremst sie
       kette    — ein Blitz springt von einem zum nächsten
       strahlen — 8 Strahlen auf einmal
       bombe    — trifft alle rund um den Einschlag
       fern     — sehr weit, nimmt immer den zähesten
       dauer    — Dauerstrahl, wird heißer, je länger er denselben trifft
       fang     — hält den vordersten kurz fest
       zurueck  — schiebt den vordersten ein Stück zurück
       licht    — macht Getarnte sichtbar, alle im Licht bekommen mehr Schaden
       ertrag   — kämpft nicht, bringt nach jeder Welle »ertrag« Energie

     gut / schwach: gegen welche Wesen der Turm besonders gut
     oder eher schlecht ist — das steht auf der Startseite und im
     Spiel. »Trifft gar nicht« ergibt sich aus den Regeln selbst:
       boden: true     — wirkt nur am Boden, Fliegende bleiben heil
       nichtBoss: true — der Boss ist zu groß dafür
       kaempft: false  — macht gar keinen Schaden
     Getarnte sieht jeder Turm nur aus der Nähe (TARN_NAH) — außer
     sie stehen im Licht eines Licht-Turms.
     ============================================================ */
  const ARTEN = ['schuss', 'puls', 'kette', 'strahlen', 'bombe', 'fern', 'dauer', 'fang', 'zurueck', 'licht', 'ertrag'];

  const NEON_TUERME = inWelt('neon', {
    laser: {
      name: 'Pixel-Laser', symbol: '🔷', farbe: '#3aa0ff', art: 'schuss',
      text: 'Schießt schnell auf einen Glitchie. Der Allrounder.',
      kosten: [50, 45, 80],
      stufen: [
        { reichweite: 2.4, schaden: 9,  takt: 0.45 },
        { reichweite: 2.7, schaden: 16, takt: 0.40 },
        { reichweite: 3.0, schaden: 26, takt: 0.35 }
      ],
      gut: ['flitzer', 'schildi', 'heili'], schwach: ['robo']
    },
    bass: {
      name: 'Bass-Box', symbol: '🔊', farbe: '#2fd07a', art: 'puls',
      text: 'Wummert auf jeden Beat: trifft alle in der Nähe und bremst sie.',
      kosten: [70, 55, 90],
      stufen: [
        { reichweite: 1.6, schaden: 5,  langsam: 0.40, dauer: 0.8 },
        { reichweite: 1.8, schaden: 9,  langsam: 0.45, dauer: 1.0 },
        { reichweite: 2.0, schaden: 14, langsam: 0.50, dauer: 1.2 }
      ],
      boden: true,
      gut: ['flitzer', 'teiler', 'schildi'], schwach: ['robo', 'brummer']
    },
    blitz: {
      name: 'Blitz-Spule', symbol: '⚡', farbe: '#ffe14d', art: 'kette',
      text: 'Ein Blitz, der von Glitchie zu Glitchie springt.',
      kosten: [90, 70, 110],
      stufen: [
        { reichweite: 2.2, schaden: 14, takt: 1.0, ketten: 3 },
        { reichweite: 2.4, schaden: 22, takt: 0.9, ketten: 4 },
        { reichweite: 2.6, schaden: 34, takt: 0.8, ketten: 5 }
      ],
      gut: ['teiler', 'schildi', 'flatterling'], schwach: []
    },
    disco: {
      name: 'Disco-Kugel', symbol: '🪩', farbe: '#b07cff', art: 'strahlen',
      text: 'Schickt 8 Lichtstrahlen auf einmal los. Stark an Kurven.',
      kosten: [120, 90, 140],
      stufen: [
        { reichweite: 2.2, schaden: 16, takt: 1.1 },
        { reichweite: 2.5, schaden: 26, takt: 1.0 },
        { reichweite: 2.8, schaden: 40, takt: 0.9 }
      ],
      gut: ['teiler', 'robo', 'flatterling'], schwach: []
    },
    konfetti: {
      name: 'Konfetti-Kanone', symbol: '🎉', farbe: '#ff9a2e', art: 'bombe',
      text: 'Schießt Konfetti-Bomben: trifft alle Glitchies rund um den Einschlag.',
      kosten: [85, 65, 100],
      stufen: [
        { reichweite: 2.6, schaden: 12, takt: 1.4, flaeche: 0.9 },
        { reichweite: 2.8, schaden: 20, takt: 1.3, flaeche: 1.05 },
        { reichweite: 3.0, schaden: 32, takt: 1.2, flaeche: 1.2 }
      ],
      boden: true,
      gut: ['pixel', 'teiler', 'schildi'], schwach: ['robo']
    },
    antenne: {
      name: 'Funk-Antenne', symbol: '📡', farbe: '#ff6b9a', art: 'fern',
      text: 'Funkt ganz weit — und sucht sich immer den dicksten Glitchie aus.',
      kosten: [100, 80, 120],
      stufen: [
        { reichweite: 4.0, schaden: 45, takt: 1.7 },
        { reichweite: 4.5, schaden: 75, takt: 1.55 },
        { reichweite: 5.0, schaden: 120, takt: 1.4 }
      ],
      gut: ['brummer', 'robo', 'mega'], schwach: ['flitzer', 'schildi']
    },
    prisma: {
      name: 'Prisma-Strahl', symbol: '🔺', farbe: '#ff5fd2', art: 'dauer',
      text: 'Ein Dauerstrahl, der immer heißer wird, je länger er denselben Glitchie trifft.',
      kosten: [110, 85, 120],
      stufen: [
        { reichweite: 2.2, schaden: 5,  takt: 0.25 },
        { reichweite: 2.4, schaden: 8,  takt: 0.25 },
        { reichweite: 2.6, schaden: 12, takt: 0.25 }
      ],
      gut: ['brummer', 'schildi', 'mega'], schwach: ['flitzer', 'teiler']
    },
    blase: {
      name: 'Blasen-Pumpe', symbol: '🧼', farbe: '#9be7ff', art: 'fang',
      text: 'Fängt den vordersten Glitchie in einer Seifenblase — kurz bleibt er stehen. Auch Fliegende!',
      kosten: [80, 60, 90],
      stufen: [
        { reichweite: 2.2, takt: 3.0, dauer: 1.2 },
        { reichweite: 2.4, takt: 2.6, dauer: 1.6 },
        { reichweite: 2.6, takt: 2.2, dauer: 2.0 }
      ],
      nichtBoss: true,
      gut: ['flitzer', 'flatterling', 'heili'], schwach: []
    },
    spuler: {
      name: 'Rückspuler', symbol: '⏪', farbe: '#3af0ff', art: 'zurueck',
      text: 'Spult den vordersten Glitchie ein Stück zurück — jeden höchstens 3-mal.',
      kosten: [75, 60, 90],
      stufen: [
        { reichweite: 2.0, takt: 3.0, zurueck: 1.2 },
        { reichweite: 2.3, takt: 2.6, zurueck: 1.6 },
        { reichweite: 2.6, takt: 2.2, zurueck: 2.0 }
      ],
      gut: ['flitzer', 'brummer'], schwach: ['mega']
    },
    scheinwerfer: {
      name: 'Scheinwerfer', symbol: '🔦', farbe: '#fff3a0', art: 'licht',
      text: 'Macht getarnte Glitchies sichtbar — und alles in seinem Licht bekommt mehr Schaden.',
      kosten: [90, 70, 100],
      stufen: [
        { reichweite: 2.2, licht: 0.25 },
        { reichweite: 2.5, licht: 0.35 },
        { reichweite: 2.8, licht: 0.5 }
      ],
      gut: ['tarni'], schwach: []
    },
    akku: {
      name: 'Akku-Station', symbol: '🔋', farbe: '#9dff5c', art: 'ertrag',
      text: 'Kämpft nicht — lädt dir aber nach jeder Welle Extra-Energie auf.',
      kosten: [80, 70, 90],
      stufen: [
        { ertrag: 15 },
        { ertrag: 28 },
        { ertrag: 45 }
      ],
      kaempft: false,
      gut: [], schwach: []
    }
  });

  /* Burg-Wächter: Holz, Stein und ein bisschen Zauberei */
  const BURG_TUERME = inWelt('burg', {
    bogen: {
      name: 'Bogenturm', symbol: '🏹', farbe: '#d9a35b', art: 'schuss',
      text: 'Schießt schnell Pfeile auf einen Rabauken. Der Allrounder.',
      kosten: [50, 45, 80],
      stufen: [
        { reichweite: 2.5, schaden: 8,  takt: 0.40 },
        { reichweite: 2.8, schaden: 14, takt: 0.36 },
        { reichweite: 3.1, schaden: 23, takt: 0.32 }
      ],
      gut: ['wichtel', 'knappe', 'kraeuter'], schwach: ['ritter']
    },
    eis: {
      name: 'Eisturm', symbol: '❄️', farbe: '#8fd8ff', art: 'puls',
      text: 'Lässt bei jedem Trommelschlag den Boden frieren: trifft alle in der Nähe und macht sie langsam.',
      kosten: [70, 55, 90],
      stufen: [
        { reichweite: 1.6, schaden: 4,  langsam: 0.45, dauer: 0.9 },
        { reichweite: 1.8, schaden: 8,  langsam: 0.50, dauer: 1.1 },
        { reichweite: 2.0, schaden: 13, langsam: 0.55, dauer: 1.3 }
      ],
      boden: true,
      gut: ['wichtel', 'glibber', 'knappe'], schwach: ['ritter', 'brocken']
    },
    gewitter: {
      name: 'Gewitterturm', symbol: '🌩️', farbe: '#ffe066', art: 'kette',
      text: 'Ein Blitz aus der Wolke, der von Rabauke zu Rabauke springt.',
      kosten: [90, 70, 110],
      stufen: [
        { reichweite: 2.2, schaden: 14, takt: 1.0, ketten: 3 },
        { reichweite: 2.4, schaden: 22, takt: 0.9, ketten: 4 },
        { reichweite: 2.6, schaden: 34, takt: 0.8, ketten: 5 }
      ],
      gut: ['glibber', 'knappe', 'flederich'], schwach: []
    },
    armbrust: {
      name: 'Rundum-Armbrust', symbol: '✴️', farbe: '#e08a3c', art: 'strahlen',
      text: 'Schießt 8 Bolzen auf einmal in alle Richtungen. Stark an Kurven.',
      kosten: [120, 90, 140],
      stufen: [
        { reichweite: 2.2, schaden: 16, takt: 1.1 },
        { reichweite: 2.5, schaden: 26, takt: 1.0 },
        { reichweite: 2.8, schaden: 40, takt: 0.9 }
      ],
      gut: ['glibber', 'ritter', 'flederich'], schwach: []
    },
    kanone: {
      name: 'Kanonenturm', symbol: '💣', farbe: '#a0a8b0', art: 'bombe',
      text: 'Schießt Kanonenkugeln: trifft alle Rabauken rund um den Einschlag.',
      kosten: [85, 65, 100],
      stufen: [
        { reichweite: 2.7, schaden: 13, takt: 1.5, flaeche: 0.9 },
        { reichweite: 2.9, schaden: 21, takt: 1.4, flaeche: 1.05 },
        { reichweite: 3.1, schaden: 33, takt: 1.3, flaeche: 1.2 }
      ],
      boden: true,
      gut: ['kobold', 'glibber', 'knappe'], schwach: ['ritter']
    },
    balliste: {
      name: 'Balliste', symbol: '🎯', farbe: '#c9773a', art: 'fern',
      text: 'Schießt riesige Bolzen ganz weit — und zielt immer auf den dicksten Rabauken.',
      kosten: [100, 80, 120],
      stufen: [
        { reichweite: 4.0, schaden: 45, takt: 1.7 },
        { reichweite: 4.5, schaden: 75, takt: 1.55 },
        { reichweite: 5.0, schaden: 120, takt: 1.4 }
      ],
      gut: ['brocken', 'ritter', 'koenig'], schwach: ['wichtel', 'knappe']
    },
    drache: {
      name: 'Drachenturm', symbol: '🐲', farbe: '#ff7a2e', art: 'dauer',
      text: 'Ein Drachenkopf aus Stein speit Feuer — je länger er denselben trifft, desto heißer.',
      kosten: [110, 85, 120],
      stufen: [
        { reichweite: 2.2, schaden: 5,  takt: 0.25 },
        { reichweite: 2.4, schaden: 8,  takt: 0.25 },
        { reichweite: 2.6, schaden: 12, takt: 0.25 }
      ],
      gut: ['brocken', 'knappe', 'koenig'], schwach: ['wichtel', 'glibber']
    },
    netzwerfer: {
      name: 'Netzwerfer', symbol: '🕸️', farbe: '#e8dcb0', art: 'fang',
      text: 'Wirft ein Netz über den vordersten Rabauken — kurz bleibt er hängen. Auch Fliegende!',
      kosten: [80, 60, 90],
      stufen: [
        { reichweite: 2.2, takt: 3.0, dauer: 1.2 },
        { reichweite: 2.4, takt: 2.6, dauer: 1.6 },
        { reichweite: 2.6, takt: 2.2, dauer: 2.0 }
      ],
      nichtBoss: true,
      gut: ['wichtel', 'flederich', 'kraeuter'], schwach: []
    },
    muehle: {
      name: 'Windmühle', symbol: '🌬️', farbe: '#bfe6ff', art: 'zurueck',
      text: 'Pustet den vordersten Rabauken ein Stück zurück — jeden höchstens 3-mal.',
      kosten: [75, 60, 90],
      stufen: [
        { reichweite: 2.0, takt: 3.0, zurueck: 1.2 },
        { reichweite: 2.3, takt: 2.6, zurueck: 1.6 },
        { reichweite: 2.6, takt: 2.2, zurueck: 2.0 }
      ],
      gut: ['wichtel', 'brocken'], schwach: ['koenig']
    },
    leuchtfeuer: {
      name: 'Leuchtfeuer', symbol: '🕯️', farbe: '#ffcf6b', art: 'licht',
      text: 'Macht Schleicher sichtbar — und alles in seinem Licht bekommt mehr Schaden.',
      kosten: [90, 70, 100],
      stufen: [
        { reichweite: 2.2, licht: 0.25 },
        { reichweite: 2.5, licht: 0.35 },
        { reichweite: 2.8, licht: 0.5 }
      ],
      gut: ['schleicher'], schwach: []
    },
    mine: {
      name: 'Goldmine', symbol: '⛏️', farbe: '#ffd23f', art: 'ertrag',
      text: 'Kämpft nicht — schürft dir aber nach jeder Welle Extra-Gold.',
      kosten: [80, 70, 90],
      stufen: [
        { ertrag: 15 },
        { ertrag: 28 },
        { ertrag: 45 }
      ],
      kaempft: false,
      gut: [], schwach: []
    }
  });

  const TUERME = friere(Object.assign({}, NEON_TUERME, BURG_TUERME));

  const MAX_ZURUECKSPULEN = 3;   // so oft kann ein Wesen höchstens zurückgeschoben werden
  const TARN_NAH = 1.5;          // so nah muss ein Turm an einem Getarnten sein, um ihn zu sehen
  const PRISMA_MAX_HITZE = 4;    // ein Dauerstrahl (Prisma, Drache) wird bis zu 4 Stufen heißer …
  const PRISMA_HITZE_JE = 0.5;   // … und jede Stufe macht 50 % mehr Schaden (höchstens 3-mal so viel)

  /* ============================================================
     WESEN (Glitchies, Rabauken) — tempo in Feldern pro Sekunde,
     schaden = so viele Herzen kostet es, wenn es den Kern erreicht.
     Besonderheiten:
       panzer    — so viel weniger Schaden macht jeder einzelne Treffer
       schwebt   — fliegt: Türme mit boden: true treffen es nicht
       schild    — so viele Treffer schluckt sein Schild ganz
       getarnt   — Türme sehen es nur aus der Nähe oder im Licht
       heilt     — heilt alle paar Sekunden die Wesen um sich herum
       teiltSich — wird beim Besiegen zu zwei kleinen
       boss      — Bremsen und Zurückschieben wirken nur halb
     text steht im Lexikon und im »Neu!«-Banner im Spiel.
     ============================================================ */
  const NEON_GLITCHIES = inWelt('neon', {
    pixel:   { name: 'Pixel',       hp: 28,  tempo: 1.25, belohnung: 4,  schaden: 1, groesse: 0.30, farbe: '#2fd07a',
               text: 'Ganz normal — davon gibt es die meisten.' },
    flitzer: { name: 'Flitzer',     hp: 16,  tempo: 2.30, belohnung: 4,  schaden: 1, groesse: 0.24, farbe: '#ffe14d',
               text: 'Superschnell, hält aber wenig aus.' },
    brummer: { name: 'Brummer',     hp: 120, tempo: 0.75, belohnung: 10, schaden: 2, groesse: 0.40, farbe: '#b07cff',
               text: 'Groß, langsam und zäh. Kostet 2 Herzen.' },
    teiler:  { name: 'Teiler',      hp: 45,  tempo: 1.05, belohnung: 6,  schaden: 1, groesse: 0.34, farbe: '#ff9a2e', teiltSich: 'mini',
               text: 'Wird beim Entstören zu zwei flinken Minis.' },
    mini:    { name: 'Mini',        hp: 14,  tempo: 1.60, belohnung: 2,  schaden: 1, groesse: 0.20, farbe: '#ff9a2e',
               text: 'Klein und flink — kommt aus einem Teiler.' },
    robo:    { name: 'Robo',        hp: 60,  tempo: 0.95, belohnung: 7,  schaden: 1, groesse: 0.32, farbe: '#9fb4d8', panzer: 4,
               text: 'Blechhelm: Jeder Treffer macht 4 weniger Schaden. Kleine Treffer prallen fast ab.' },
    flatterling: { name: 'Flatterling', hp: 30, tempo: 1.5, belohnung: 5, schaden: 1, groesse: 0.27, farbe: '#ff8fd8', schwebt: true,
               text: 'Fliegt! Bass-Box und Konfetti-Kanone wirken nur am Boden und treffen ihn nicht.' },
    schildi: { name: 'Schildi',     hp: 40,  tempo: 1.0,  belohnung: 6,  schaden: 1, groesse: 0.31, farbe: '#5aa8ff', schild: 3,
               text: 'Seine Blase schluckt die ersten 3 Treffer ganz — viele schnelle Treffer lassen sie platzen.' },
    tarni:   { name: 'Tarni',       hp: 32,  tempo: 1.3,  belohnung: 6,  schaden: 1, groesse: 0.29, farbe: '#5fffd0', getarnt: true,
               text: 'Getarnt: Türme sehen ihn nur ganz aus der Nähe — oder im Licht vom Scheinwerfer.' },
    heili:   { name: 'Heili',       hp: 50,  tempo: 0.9,  belohnung: 8,  schaden: 1, groesse: 0.32, farbe: '#c8ff6b',
               heilt: { alle: 2.0, radius: 1.6, anteil: 0.12 },
               text: 'Heilt alle 2 Sekunden die Glitchies um sich herum. Am besten zuerst entstören!' },
    mega:    { name: 'Mega-Glitch', hp: 900, tempo: 0.55, belohnung: 80, schaden: 5, groesse: 0.52, farbe: '#ff4d6d', boss: true,
               text: 'Der Boss mit Sonnenbrille. Kostet 5 Herzen, Bremsen und Zurückspulen wirken nur halb.' }
  });

  /* Die Rabauken aus dem Dunkelwald: frech, aber nicht böse —
     sie wollen nur den Kronschatz stibitzen */
  const BURG_RABAUKEN = inWelt('burg', {
    kobold:   { name: 'Kobold',      hp: 28,  tempo: 1.2,  belohnung: 4,  schaden: 1, groesse: 0.30, farbe: '#7bbf4a',
                text: 'Ganz normal — davon gibt es die meisten.' },
    wichtel:  { name: 'Wichtel',     hp: 16,  tempo: 2.3,  belohnung: 4,  schaden: 1, groesse: 0.24, farbe: '#e0483a',
                text: 'Flitzt mit seiner Zipfelmütze superschnell, hält aber wenig aus.' },
    brocken:  { name: 'Brocken',     hp: 125, tempo: 0.7,  belohnung: 10, schaden: 2, groesse: 0.42, farbe: '#9a8f86',
                text: 'Ein wandelnder Felsbrocken: groß, langsam und zäh. Kostet 2 Herzen.' },
    glibber:  { name: 'Glibber',     hp: 45,  tempo: 1.05, belohnung: 6,  schaden: 1, groesse: 0.34, farbe: '#5fd3a8', teiltSich: 'glibberchen',
                text: 'Ein Wackelpudding-Schleim — wird beim Verscheuchen zu zwei flinken Glibberchen.' },
    glibberchen: { name: 'Glibberchen', hp: 14, tempo: 1.6, belohnung: 2,  schaden: 1, groesse: 0.21, farbe: '#5fd3a8',
                text: 'Klein und flink — kommt aus einem Glibber.' },
    ritter:   { name: 'Blechritter', hp: 60,  tempo: 0.95, belohnung: 7,  schaden: 1, groesse: 0.33, farbe: '#b8c4d0', panzer: 4,
                text: 'Klappert in einer Blechrüstung: Jeder Treffer macht 4 weniger Schaden. Kleine Treffer prallen fast ab.' },
    flederich: { name: 'Flederich',  hp: 30,  tempo: 1.55, belohnung: 5,  schaden: 1, groesse: 0.28, farbe: '#9468d0', schwebt: true,
                text: 'Fliegt! Eisturm und Kanonenturm wirken nur am Boden und treffen ihn nicht.' },
    knappe:   { name: 'Schildknappe', hp: 40, tempo: 1.0,  belohnung: 6,  schaden: 1, groesse: 0.31, farbe: '#c77d3a', schild: 3,
                text: 'Sein Holzschild hält die ersten 3 Treffer ganz ab — viele schnelle Treffer lassen ihn zerbrechen.' },
    schleicher: { name: 'Schleicher', hp: 32, tempo: 1.3,  belohnung: 6,  schaden: 1, groesse: 0.29, farbe: '#6f8a6a', getarnt: true,
                text: 'Schleicht unter einem Umhang: Türme sehen ihn nur ganz aus der Nähe — oder im Licht vom Leuchtfeuer.' },
    kraeuter: { name: 'Kräuterling', hp: 50,  tempo: 0.9,  belohnung: 8,  schaden: 1, groesse: 0.31, farbe: '#b6e05a',
                heilt: { alle: 2.0, radius: 1.6, anteil: 0.12 },
                text: 'Wirft alle 2 Sekunden Heilkräuter auf die Rabauken um sich herum. Am besten zuerst verscheuchen!' },
    koenig:   { name: 'Koboldkönig', hp: 900, tempo: 0.55, belohnung: 80, schaden: 5, groesse: 0.50, farbe: '#e8b020', boss: true,
                text: 'Der Boss mit der schiefen Krone. Kostet 5 Herzen, Bremsen und Wegpusten wirken nur halb.' }
  });

  const GLITCHIES = friere(Object.assign({}, NEON_GLITCHIES, BURG_RABAUKEN));

  /* ============================================================
     WELLEN — jede Welle ist eine Liste von Gruppen.
     abstand = Sekunden zwischen zwei Wesen derselben Gruppe.
     Ein Wellenplan gehört zu genau einer Welt (er nennt nur ihre Wesen).
     ============================================================ */
  const WELLEN_ROH = {
    // Ab Welle 4 kommt jede Welle eine neue Art dazu — Flatterling, Schildi, Tarni, Heili
    normal: [
      [{ typ: 'pixel', anzahl: 10, abstand: 1.0 }],
      [{ typ: 'pixel', anzahl: 14, abstand: 0.8 }],
      [{ typ: 'pixel', anzahl: 8, abstand: 0.8 }, { typ: 'flitzer', anzahl: 8, abstand: 0.6 }],
      [{ typ: 'teiler', anzahl: 6, abstand: 1.1 }, { typ: 'flatterling', anzahl: 6, abstand: 0.8 }, { typ: 'pixel', anzahl: 6, abstand: 0.7 }],
      [{ typ: 'brummer', anzahl: 4, abstand: 2.0 }, { typ: 'schildi', anzahl: 6, abstand: 0.9 }, { typ: 'pixel', anzahl: 6, abstand: 0.6 }],
      [{ typ: 'flitzer', anzahl: 16, abstand: 0.45 }, { typ: 'tarni', anzahl: 5, abstand: 1.0 }, { typ: 'pixel', anzahl: 4, abstand: 0.6 }],
      [{ typ: 'teiler', anzahl: 8, abstand: 0.9 }, { typ: 'heili', anzahl: 2, abstand: 1.5 }, { typ: 'brummer', anzahl: 4, abstand: 1.6 }],
      [{ typ: 'pixel', anzahl: 8, abstand: 0.5 }, { typ: 'flatterling', anzahl: 6, abstand: 0.6 }, { typ: 'flitzer', anzahl: 12, abstand: 0.4 },
       { typ: 'brummer', anzahl: 4, abstand: 1.6 }],
      [{ typ: 'brummer', anzahl: 7, abstand: 1.3 }, { typ: 'schildi', anzahl: 6, abstand: 0.8 }, { typ: 'tarni', anzahl: 4, abstand: 0.9 },
       { typ: 'teiler', anzahl: 6, abstand: 0.8 }],
      [{ typ: 'pixel', anzahl: 10, abstand: 0.6 }, { typ: 'heili', anzahl: 2, abstand: 1.2 }, { typ: 'mega', anzahl: 1, abstand: 0 },
       { typ: 'flitzer', anzahl: 12, abstand: 0.4 }, { typ: 'brummer', anzahl: 3, abstand: 1.5 }]
    ],
    // Für den Turbo-Tunnel: mehr Flitzer, Flatterlinge und Tarnis, dichter hintereinander
    turbo: [
      [{ typ: 'pixel', anzahl: 8, abstand: 0.9 }, { typ: 'flitzer', anzahl: 6, abstand: 0.6 }],
      [{ typ: 'flitzer', anzahl: 16, abstand: 0.5 }],
      [{ typ: 'pixel', anzahl: 10, abstand: 0.6 }, { typ: 'flatterling', anzahl: 8, abstand: 0.5 }],
      [{ typ: 'teiler', anzahl: 8, abstand: 0.9 }, { typ: 'flitzer', anzahl: 10, abstand: 0.4 }],
      [{ typ: 'tarni', anzahl: 8, abstand: 0.6 }, { typ: 'flitzer', anzahl: 12, abstand: 0.35 }],
      [{ typ: 'flitzer', anzahl: 22, abstand: 0.3 }, { typ: 'flatterling', anzahl: 8, abstand: 0.45 }],
      [{ typ: 'teiler', anzahl: 10, abstand: 0.7 }, { typ: 'schildi', anzahl: 6, abstand: 0.7 }, { typ: 'brummer', anzahl: 4, abstand: 1.4 }],
      [{ typ: 'flitzer', anzahl: 18, abstand: 0.3 }, { typ: 'tarni', anzahl: 6, abstand: 0.6 }, { typ: 'heili', anzahl: 2, abstand: 1.2 },
       { typ: 'brummer', anzahl: 4, abstand: 1.4 }],
      [{ typ: 'brummer', anzahl: 7, abstand: 1.2 }, { typ: 'flatterling', anzahl: 10, abstand: 0.45 }, { typ: 'teiler', anzahl: 8, abstand: 0.7 },
       { typ: 'flitzer', anzahl: 12, abstand: 0.3 }],
      [{ typ: 'flitzer', anzahl: 14, abstand: 0.3 }, { typ: 'heili', anzahl: 2, abstand: 1.0 }, { typ: 'mega', anzahl: 1, abstand: 0 },
       { typ: 'tarni', anzahl: 6, abstand: 0.6 }, { typ: 'brummer', anzahl: 4, abstand: 1.3 }]
    ],
    // Für die Profi-Karten: 12 Wellen, mit Robos im Blechhelm, allen neuen Arten und am Ende zwei Mega-Glitches
    profi: [
      [{ typ: 'pixel', anzahl: 12, abstand: 0.8 }],
      [{ typ: 'pixel', anzahl: 10, abstand: 0.7 }, { typ: 'flitzer', anzahl: 10, abstand: 0.5 }],
      [{ typ: 'robo', anzahl: 5, abstand: 1.4 }, { typ: 'flatterling', anzahl: 6, abstand: 0.7 }, { typ: 'pixel', anzahl: 6, abstand: 0.6 }],
      [{ typ: 'teiler', anzahl: 10, abstand: 0.9 }, { typ: 'schildi', anzahl: 6, abstand: 0.8 }],
      [{ typ: 'brummer', anzahl: 5, abstand: 1.6 }, { typ: 'robo', anzahl: 6, abstand: 1.1 }, { typ: 'tarni', anzahl: 4, abstand: 0.9 }],
      [{ typ: 'flitzer', anzahl: 20, abstand: 0.35 }, { typ: 'flatterling', anzahl: 8, abstand: 0.5 }, { typ: 'pixel', anzahl: 6, abstand: 0.5 }],
      [{ typ: 'robo', anzahl: 10, abstand: 0.9 }, { typ: 'heili', anzahl: 2, abstand: 1.4 }, { typ: 'teiler', anzahl: 8, abstand: 0.8 }],
      [{ typ: 'brummer', anzahl: 8, abstand: 1.2 }, { typ: 'schildi', anzahl: 8, abstand: 0.7 }, { typ: 'flitzer', anzahl: 12, abstand: 0.35 }],
      [{ typ: 'mega', anzahl: 1, abstand: 0 }, { typ: 'robo', anzahl: 8, abstand: 0.9 }, { typ: 'tarni', anzahl: 6, abstand: 0.7 },
       { typ: 'pixel', anzahl: 10, abstand: 0.45 }],
      [{ typ: 'teiler', anzahl: 12, abstand: 0.6 }, { typ: 'heili', anzahl: 3, abstand: 1.2 }, { typ: 'brummer', anzahl: 6, abstand: 1.2 },
       { typ: 'robo', anzahl: 6, abstand: 0.8 }],
      [{ typ: 'flitzer', anzahl: 20, abstand: 0.3 }, { typ: 'flatterling', anzahl: 10, abstand: 0.45 }, { typ: 'robo', anzahl: 10, abstand: 0.7 },
       { typ: 'brummer', anzahl: 5, abstand: 1.1 }],
      [{ typ: 'robo', anzahl: 10, abstand: 0.7 }, { typ: 'mega', anzahl: 1, abstand: 0 }, { typ: 'heili', anzahl: 2, abstand: 1.0 },
       { typ: 'brummer', anzahl: 6, abstand: 1.1 }, { typ: 'mega', anzahl: 1, abstand: 0 }, { typ: 'schildi', anzahl: 8, abstand: 0.6 },
       { typ: 'flitzer', anzahl: 12, abstand: 0.3 }]
    ],
    // Burg-Wächter: jede Welle hat ihr Thema — meist ein oder zwei Arten,
    // ab Welle 4 kommt jede Welle eine neue dazu (Flederich, Schildknappe, Schleicher, Kräuterling)
    burg: [
      [{ typ: 'kobold', anzahl: 10, abstand: 1.0 }],
      [{ typ: 'kobold', anzahl: 8, abstand: 0.8 }, { typ: 'wichtel', anzahl: 8, abstand: 0.6 }],
      [{ typ: 'wichtel', anzahl: 16, abstand: 0.5 }],
      [{ typ: 'glibber', anzahl: 6, abstand: 1.1 }, { typ: 'flederich', anzahl: 7, abstand: 0.8 }],
      [{ typ: 'brocken', anzahl: 4, abstand: 2.0 }, { typ: 'knappe', anzahl: 6, abstand: 0.9 }, { typ: 'kobold', anzahl: 6, abstand: 0.6 }],
      [{ typ: 'schleicher', anzahl: 6, abstand: 0.9 }, { typ: 'wichtel', anzahl: 14, abstand: 0.45 }],
      [{ typ: 'glibber', anzahl: 8, abstand: 0.9 }, { typ: 'kraeuter', anzahl: 2, abstand: 1.5 }, { typ: 'brocken', anzahl: 4, abstand: 1.6 }],
      [{ typ: 'flederich', anzahl: 10, abstand: 0.6 }, { typ: 'kobold', anzahl: 10, abstand: 0.5 }, { typ: 'brocken', anzahl: 3, abstand: 1.6 }],
      [{ typ: 'knappe', anzahl: 8, abstand: 0.8 }, { typ: 'schleicher', anzahl: 4, abstand: 0.9 }, { typ: 'brocken', anzahl: 6, abstand: 1.3 },
       { typ: 'glibber', anzahl: 4, abstand: 0.8 }],
      [{ typ: 'kobold', anzahl: 10, abstand: 0.6 }, { typ: 'kraeuter', anzahl: 2, abstand: 1.2 }, { typ: 'koenig', anzahl: 1, abstand: 0 },
       { typ: 'wichtel', anzahl: 12, abstand: 0.4 }, { typ: 'brocken', anzahl: 3, abstand: 1.5 }]
    ],
    // Burg-Wächter für Profis: 12 Wellen, mit Blechrittern und am Ende zwei Koboldkönigen
    burgProfi: [
      [{ typ: 'kobold', anzahl: 12, abstand: 0.8 }],
      [{ typ: 'wichtel', anzahl: 16, abstand: 0.45 }],
      [{ typ: 'ritter', anzahl: 6, abstand: 1.3 }, { typ: 'kobold', anzahl: 8, abstand: 0.6 }],
      [{ typ: 'flederich', anzahl: 10, abstand: 0.6 }, { typ: 'glibber', anzahl: 8, abstand: 0.9 }],
      [{ typ: 'knappe', anzahl: 8, abstand: 0.8 }, { typ: 'brocken', anzahl: 5, abstand: 1.6 }],
      [{ typ: 'schleicher', anzahl: 8, abstand: 0.7 }, { typ: 'wichtel', anzahl: 16, abstand: 0.35 }],
      [{ typ: 'ritter', anzahl: 10, abstand: 0.9 }, { typ: 'kraeuter', anzahl: 2, abstand: 1.4 }, { typ: 'glibber', anzahl: 8, abstand: 0.8 }],
      [{ typ: 'brocken', anzahl: 8, abstand: 1.2 }, { typ: 'flederich', anzahl: 10, abstand: 0.5 }],
      [{ typ: 'koenig', anzahl: 1, abstand: 0 }, { typ: 'ritter', anzahl: 8, abstand: 0.9 }, { typ: 'schleicher', anzahl: 6, abstand: 0.7 },
       { typ: 'kobold', anzahl: 10, abstand: 0.45 }],
      [{ typ: 'glibber', anzahl: 12, abstand: 0.6 }, { typ: 'kraeuter', anzahl: 3, abstand: 1.2 }, { typ: 'knappe', anzahl: 8, abstand: 0.7 },
       { typ: 'brocken', anzahl: 5, abstand: 1.2 }],
      [{ typ: 'wichtel', anzahl: 20, abstand: 0.3 }, { typ: 'flederich', anzahl: 10, abstand: 0.45 }, { typ: 'ritter', anzahl: 10, abstand: 0.7 },
       { typ: 'brocken', anzahl: 5, abstand: 1.1 }],
      [{ typ: 'ritter', anzahl: 10, abstand: 0.7 }, { typ: 'koenig', anzahl: 1, abstand: 0 }, { typ: 'kraeuter', anzahl: 2, abstand: 1.0 },
       { typ: 'brocken', anzahl: 6, abstand: 1.1 }, { typ: 'koenig', anzahl: 1, abstand: 0 }, { typ: 'knappe', anzahl: 8, abstand: 0.6 },
       { typ: 'wichtel', anzahl: 12, abstand: 0.3 }]
    ],
    // Für die Meister-Karten: 15 Wellen, jede gemischt, mit Blechhelm-Robos ab Welle 2,
    // einem Mega-Glitch in Welle 5, zwei in Welle 10 und drei in der letzten
    meister: [
      [{ typ: 'pixel', anzahl: 14, abstand: 0.7 }, { typ: 'flitzer', anzahl: 8, abstand: 0.5 }],
      [{ typ: 'flitzer', anzahl: 16, abstand: 0.4 }, { typ: 'robo', anzahl: 4, abstand: 1.2 }],
      [{ typ: 'teiler', anzahl: 8, abstand: 0.9 }, { typ: 'flatterling', anzahl: 8, abstand: 0.6 }, { typ: 'pixel', anzahl: 6, abstand: 0.5 }],
      [{ typ: 'robo', anzahl: 8, abstand: 1.0 }, { typ: 'schildi', anzahl: 8, abstand: 0.7 }],
      [{ typ: 'mega', anzahl: 1, abstand: 0 }, { typ: 'brummer', anzahl: 6, abstand: 1.4 }, { typ: 'tarni', anzahl: 6, abstand: 0.8 }],
      [{ typ: 'flitzer', anzahl: 22, abstand: 0.3 }, { typ: 'flatterling', anzahl: 10, abstand: 0.45 }, { typ: 'heili', anzahl: 2, abstand: 1.2 }],
      [{ typ: 'robo', anzahl: 12, abstand: 0.8 }, { typ: 'teiler', anzahl: 10, abstand: 0.7 }],
      [{ typ: 'brummer', anzahl: 10, abstand: 1.1 }, { typ: 'schildi', anzahl: 10, abstand: 0.6 }, { typ: 'tarni', anzahl: 6, abstand: 0.7 }],
      [{ typ: 'heili', anzahl: 3, abstand: 1.0 }, { typ: 'robo', anzahl: 10, abstand: 0.7 }, { typ: 'flitzer', anzahl: 16, abstand: 0.3 }],
      [{ typ: 'mega', anzahl: 1, abstand: 0 }, { typ: 'teiler', anzahl: 12, abstand: 0.6 }, { typ: 'mega', anzahl: 1, abstand: 0 },
       { typ: 'flatterling', anzahl: 12, abstand: 0.4 }],
      [{ typ: 'brummer', anzahl: 10, abstand: 1.0 }, { typ: 'robo', anzahl: 12, abstand: 0.6 }, { typ: 'heili', anzahl: 3, abstand: 1.0 }],
      [{ typ: 'tarni', anzahl: 10, abstand: 0.6 }, { typ: 'schildi', anzahl: 12, abstand: 0.5 }, { typ: 'flitzer', anzahl: 20, abstand: 0.3 }],
      [{ typ: 'robo', anzahl: 14, abstand: 0.6 }, { typ: 'brummer', anzahl: 10, abstand: 0.9 }, { typ: 'flatterling', anzahl: 12, abstand: 0.4 }],
      [{ typ: 'mega', anzahl: 1, abstand: 0 }, { typ: 'heili', anzahl: 4, abstand: 0.9 }, { typ: 'teiler', anzahl: 14, abstand: 0.5 },
       { typ: 'robo', anzahl: 10, abstand: 0.6 }],
      [{ typ: 'robo', anzahl: 12, abstand: 0.6 }, { typ: 'mega', anzahl: 1, abstand: 0 }, { typ: 'heili', anzahl: 3, abstand: 0.9 },
       { typ: 'brummer', anzahl: 8, abstand: 0.9 }, { typ: 'mega', anzahl: 1, abstand: 0 }, { typ: 'schildi', anzahl: 10, abstand: 0.5 },
       { typ: 'mega', anzahl: 1, abstand: 0 }, { typ: 'flitzer', anzahl: 16, abstand: 0.3 }]
    ]
  };

  /* Jeder Glitchie hat in der Burg sein Gegenstück — so kann ein Wellenplan
     in beiden Welten genau gleich schwer sein */
  const BURG_GEGENSTUECK = { pixel: 'kobold', flitzer: 'wichtel', brummer: 'brocken', teiler: 'glibber', mini: 'glibberchen',
                             robo: 'ritter', flatterling: 'flederich', schildi: 'knappe', tarni: 'schleicher',
                             heili: 'kraeuter', mega: 'koenig' };
  function alsBurgWellen(plan) {
    return plan.map(function (welle) {
      return welle.map(function (g) { return { typ: BURG_GEGENSTUECK[g.typ], anzahl: g.anzahl, abstand: g.abstand }; });
    });
  }
  // Burg-Meister: dieselben 15 Wellen, nur mit Rabauken
  WELLEN_ROH.burgMeister = alsBurgWellen(WELLEN_ROH.meister);

  const WELLEN = friere(WELLEN_ROH);

  /* ============================================================
     DIE KARTEN — erst Neon, dann Burg; in jeder Welt sortiert
     nach Schwierigkeit
     ============================================================ */
  function kartenInWelt(welt, liste) {
    for (const k of liste) k.welt = welt;
    return liste;
  }

  const NEON_KARTENLISTE = kartenInWelt('neon', [
    {
      id: 'platine',
      name: 'Platine',
      symbol: '🟢',
      schwierigkeit: 'leicht',
      thema: 'magenta',
      text: 'Ein kurviger Weg — gut zum Reinkommen.',
      wellen: 'normal',
      staerke: 0.64,
      raster: [
        '..............x.',
        'S#####..........',
        '.....#..........',
        '.....#..#######.',
        '.....#..#.....#.',
        '.x...#..#.....#.',
        '.....#..#.....#.',
        '.....####.....#.',
        '..............#.',
        'x.............K.'
      ]
    },
    {
      id: 'schlange',
      name: 'Neon-Schlange',
      symbol: '🐍',
      schwierigkeit: 'leicht',
      thema: 'gruen',
      text: 'Eine superlange Schlangenlinie — die Glitchies brauchen ewig.',
      wellen: 'normal',
      staerke: 1.18,
      raster: [
        'x..............x',
        'S#############..',
        '.............#..',
        '..############..',
        '..#.............',
        '..############..',
        '.............#..',
        '..############..',
        '..#............x',
        'x.###########K..'
      ]
    },
    {
      id: 'herz',
      name: 'Neon-Herz',
      symbol: '💖',
      schwierigkeit: 'leicht',
      thema: 'pink',
      text: 'Ein leuchtendes Herz — die Glitchies laufen einmal ganz herum.',
      wellen: 'normal',
      staerke: 1.05,
      raster: [
        'x..####..####..x',
        '..##..#..#..##..',
        '..#...S..K...#..',
        '..#..........#..',
        '..##........##..',
        '...##......##...',
        'x...##....##...x',
        '.....##..##.....',
        '......####......',
        'x..............x'
      ]
    },
    {
      id: 'kreuzung',
      name: 'Kreuzung',
      symbol: '🟡',
      schwierigkeit: 'mittel',
      thema: 'gold',
      text: 'Zwei Portale, deren Bahnen zusammenlaufen — passt auf beide auf!',
      wellen: 'normal',
      staerke: 0.85,
      raster: [
        '..S..........x..',
        '..#.............',
        '..#....######...',
        '..#....#....#...',
        '..######....#...',
        '..#.........#..x',
        '..#.........#...',
        '..#.........###K',
        '..#.............',
        'x.S.........x...'
      ]
    },
    {
      id: 'strudel',
      name: 'Datenstrudel',
      symbol: '🌀',
      schwierigkeit: 'mittel',
      thema: 'lila',
      text: 'Ein langer Wirbel, der sich bis in die Mitte dreht.',
      wellen: 'normal',
      staerke: 1.75,
      raster: [
        'S##############x',
        '..............#.',
        '.############.#.',
        '.#..........#.#.',
        '.#.######K..#.#.',
        '.#.#........#.#.',
        '.#.##########.#.',
        '.#............#.',
        '.##############.',
        'x......x.......x'
      ]
    },
    {
      id: 'zwillinge',
      name: 'Zwillinge',
      symbol: '👯',
      schwierigkeit: 'mittel',
      thema: 'cyan',
      text: 'Zwei Zackenbahnen, die sich erst kurz vor dem Kern treffen.',
      wellen: 'normal',
      staerke: 0.85,
      raster: [
        '.###..###..###.x',
        '.#.#..#.#..#.#..',
        'S#.####.####.#..',
        '.............#..',
        'x...x....x...##K',
        '.......x.....#..',
        '.............#..',
        'S#.####.####.#..',
        '.#.#..#.#..#.#..',
        '.###..###..###.x'
      ]
    },
    {
      id: 'achterbahn',
      name: 'Achterbahn',
      symbol: '🎢',
      schwierigkeit: 'mittel',
      thema: 'limette',
      text: 'Rauf und runter wie auf dem Rummel — ein Berg nach dem anderen.',
      wellen: 'normal',
      staerke: 1.15,
      raster: [
        '..x.........x...',
        '....###.........',
        '....#.#.........',
        '....#.#.....###.',
        '....#.#.....#.#.',
        '###.#.#.....#.#.',
        '#.#.#.#..x..#.#.',
        '#.#.#.#.###.#.#.',
        '#.#.#.#.#.#.#.#.',
        'S.###.###.###.K.'
      ]
    },
    {
      id: 'kabelsalat',
      name: 'Kabelsalat',
      symbol: '🔌',
      schwierigkeit: 'mittel',
      thema: 'koenigsblau',
      text: 'Zwei verknotete Kabel, die sich in der Mitte zu einem verbinden.',
      wellen: 'normal',
      staerke: 1.55,
      raster: [
        '..x......x.....x',
        'S####.#####.###.',
        '....#.#...#.#.#.',
        '#####.#.###.#.#.',
        '#.....#.#...#.#.',
        '#######.#.###.#.',
        '....#...#.#...#.',
        '....###.#.#.###.',
        '......#.#.#.#...',
        'S######.###.##K.'
      ]
    },
    {
      id: 'turbo',
      name: 'Turbo-Tunnel',
      symbol: '🔴',
      schwierigkeit: 'schwer',
      thema: 'rot',
      text: 'Ein Zickzack-Tunnel zwischen Hochhäusern — hier kommen die Flitzer.',
      wellen: 'turbo',
      staerke: 1.22,
      raster: [
        '................',
        '................',
        'S#############..',
        'x.x.x.x.x.x..#..',
        '.x.x.x.x.x.x.#..',
        '..############..',
        '..#x.x.x.x.x.x..',
        '..#.x.x.x.x.x.x.',
        '..##########K...',
        '................'
      ]
    },
    {
      id: 'labyrinth',
      name: 'Server-Labyrinth',
      symbol: '🧩',
      schwierigkeit: 'schwer',
      thema: 'eis',
      text: 'Ein langer Irrweg zwischen Server-Schränken. Zähe Glitchies!',
      wellen: 'normal',
      staerke: 1.9,
      raster: [
        'S.#####.#######x',
        '#.#.x.#.#..x..#.',
        '###.###.#.#####.',
        'x...#...#.#..x..',
        '#####.###.#.###.',
        '#.....#...#.#.#x',
        '#.#####.###.#.#.',
        '#.#..x..#...#.#.',
        '###...x.#####.K.',
        '..x....x....x...'
      ]
    },
    {
      id: 'kristall',
      name: 'Kristall-Höhle',
      symbol: '💎',
      schwierigkeit: 'schwer',
      thema: 'silber',
      text: 'Zwei Bahnen um einen Riesenkristall — bauen geht nur dicht an der Bahn.',
      wellen: 'normal',
      staerke: 0.9,
      raster: [
        'xxx...####...xxx',
        'x...###..###...x',
        '..###......###..',
        'S##...xxxx...##.',
        '....xxxxxxxx..#K',
        '....xxxxxxxx...#',
        'S##...xxxx...###',
        '..###......###..',
        'x...###..###...x',
        'xxx...####...xxx'
      ]
    },
    {
      id: 'inseln',
      name: 'Inselhüpfen',
      symbol: '🏝️',
      schwierigkeit: 'schwer',
      thema: 'tuerkis',
      text: 'Ein Neon-Meer mit kleinen Inseln — nur dort passen Türme hin.',
      wellen: 'normal',
      staerke: 1.3,
      raster: [
        'xx..xxxx..xxxx..',
        'S##############.',
        'x..xx..xx..xx.#x',
        'x..xx..xx..xx.#x',
        '.##############.',
        'x#.xx..xx..xx..x',
        'x#.xx..xx..xx..x',
        '.##############.',
        'xx..xx..xx..xx#x',
        'xx..xx..xx..xxK.'
      ]
    },
    {
      id: 'autobahn',
      name: 'Datenautobahn',
      symbol: '🛣️',
      schwierigkeit: 'schwer',
      thema: 'gift',
      text: 'Die längste Bahn von allen, fünfmal hin und her — zwischen den Spuren ist nur in schmalen Lücken Platz.',
      wellen: 'normal',
      staerke: 2.3,
      raster: [
        'S##############.',
        'xxxxx.xxxx.xxx#.',
        '.##############.',
        '.#xx.xxxx.xxxxx.',
        '.##############.',
        '.xx.xxxx.xxxx.#.',
        '.##############.',
        '.#..xxxx.xxx.xx.',
        '.##############K',
        '................'
      ]
    },
    {
      id: 'treppe',
      name: 'Doppeltreppe',
      symbol: '🪜',
      schwierigkeit: 'schwer',
      thema: 'sonne',
      text: 'Zwei Zick-Zack-Treppen, die sich in der Mitte treffen — die Flitzer nehmen jede Stufe im Sprung.',
      wellen: 'turbo',
      staerke: 1.0,
      raster: [
        'S##.........x...',
        '..###...........',
        '....###.......K.',
        '......###.....#.',
        '........#...###.',
        '..x.....#.###...',
        '......#####.....',
        '....###.........',
        '..###.........x.',
        'S##.............'
      ]
    },
    {
      id: 'marathon',
      name: 'Mega-Marathon',
      symbol: '🏁',
      schwierigkeit: 'profi',
      thema: 'abend',
      text: '12 Wellen, zwei lange Bahnen, Robos und zwei Mega-Glitches. Für echte Profis!',
      wellen: 'profi',
      staerke: 1.5,
      raster: [
        'S##############x',
        '......x.......#.',
        '..###########.#.',
        '..#.........#.#.',
        'K.#########.###.',
        '#.........#...#x',
        '###########.x.#.',
        '........x.....#.',
        'S##############.',
        'x....x....x....x'
      ]
    },
    {
      id: 'gewitter',
      name: 'Glitch-Gewitter',
      symbol: '⛈️',
      schwierigkeit: 'profi',
      thema: 'blitz',
      text: 'Zwei kurze Blitz-Bahnen und 12 harte Wellen. Hier zählt jeder Turm!',
      wellen: 'profi',
      staerke: 0.64,
      raster: [
        'S##.........xx..',
        '..###......xxxx.',
        '....###.........',
        'x.....###.......',
        'xx......#######K',
        'x.......#.......',
        '......###.......',
        '....###.........',
        '..###......xxxx.',
        'S##.........xx..'
      ]
    },
    {
      id: 'burg',
      name: 'Glitch-Burg',
      symbol: '🏰',
      schwierigkeit: 'profi',
      thema: 'lava',
      text: 'Zwei kurze Wege zum Burgtor — der Kern sitzt mitten in der Burg. 12 Wellen!',
      wellen: 'profi',
      staerke: 0.6,
      raster: [
        'S###........###S',
        '...#........#...',
        '...#........#...',
        '...#.xxxxx..#...',
        '...#.x...x..#...',
        '...#.x.K.x..#...',
        '...#.x.#.x..#...',
        '...#.xx#xx..#...',
        '...##########...',
        'x..............x'
      ]
    },
    {
      id: 'firewall',
      name: 'Firewall',
      symbol: '🧱',
      schwierigkeit: 'meister',
      thema: 'kirsche',
      text: 'Zwei kurze Zick-Zack-Bahnen hinter einer Mauer aus Servern. 15 Wellen und drei Mega-Glitches zum Schluss — nur für Meister!',
      wellen: 'meister',
      staerke: 0.7,
      raster: [
        'S#####....#####S',
        'xx.xx#.xx.#xx.xx',
        'x.####.xx.####.x',
        'x.#.x..xx..x.#.x',
        'x.#####..#####.x',
        'xx.x..#xx#..x.xx',
        'x....x#..#x....x',
        'xx.xxx#xx#xxx.xx',
        'x....x#..#x....x',
        'xxxxxx#K##xxxxxx'
      ]
    },
    {
      id: 'quantenknoten',
      name: 'Quantenknoten',
      symbol: '⚛️',
      schwierigkeit: 'meister',
      thema: 'mitternacht',
      text: 'Zwei Bahnen umkreisen sich und verschmelzen erst kurz vor dem Kern. Wenig Platz, 15 Wellen — nur für Meister!',
      wellen: 'meister',
      staerke: 0.8,
      raster: [
        'xx.x.xx.xx.x.xxx',
        'S############.xx',
        'x.x.x..x.x.x#.x.',
        'xx.##########.x.',
        'x.x#xx.xx.xx.x.x',
        'K###x.xx.xx.x.xx',
        'xx.##########.x.',
        'x.x.x..x.x.x#.x.',
        'S############.xx',
        'xx.x.xx.xx.x.xxx'
      ]
    }
  ]);

  /* Burg-Wächter: x ist hier Wald, Fels oder Wasser (je nach thema) —
     liegt Wasser über und unter einem Wegfeld, wird daraus eine Brücke */
  const BURG_KARTENLISTE = kartenInWelt('burg', [
    {
      id: 'dorfweg',
      name: 'Dorfweg',
      symbol: '🏡',
      schwierigkeit: 'leicht',
      thema: 'wiese',
      text: 'Ein gemütlicher Weg durchs Dorf — gut zum Reinkommen.',
      wellen: 'burg',
      staerke: 0.85,
      raster: [
        'x......x......x.',
        'S######.........',
        '......#...x.....',
        '..x...#.........',
        '......#######...',
        '............#.x.',
        '..x.........#...',
        '.....########...',
        '.....#........x.',
        'x....#########K.'
      ]
    },
    {
      id: 'muehlbach',
      name: 'Mühlbach',
      symbol: '🌊',
      schwierigkeit: 'leicht',
      thema: 'bach',
      text: 'Der Weg schlängelt sich dreimal über den Mühlbach.',
      wellen: 'burg',
      staerke: 0.92,
      raster: [
        '...x.......x....',
        'S##############.',
        '...........x..#.',
        '.x.........xx.#.',
        '..#############.',
        '..#........x...x',
        '..#.....x..x....',
        '..############..',
        'x..........x.#..',
        '.....x.....x.K..'
      ]
    },
    {
      id: 'zweitore',
      name: 'Zwei Höhlen',
      symbol: '🕳️',
      schwierigkeit: 'mittel',
      thema: 'herbst',
      text: 'Zwei Höhlen, deren Wege sich in der Mitte treffen — passt auf beide auf!',
      wellen: 'burg',
      staerke: 0.85,
      raster: [
        '....x.....x....x',
        'S######.........',
        '......#...#####.',
        '.x....#...#...#.',
        '......#...#.x.#.',
        '......#####...#.',
        '..x...#.......#.',
        '......#....x..#K',
        'S######.........',
        'x.......x......x'
      ]
    },
    {
      id: 'schnecke',
      name: 'Schneckenberg',
      symbol: '🐌',
      schwierigkeit: 'mittel',
      thema: 'huegel',
      text: 'Der Weg dreht sich wie ein Schneckenhaus bis ganz nach innen.',
      wellen: 'burg',
      staerke: 1.5,
      raster: [
        '.......x......x.',
        '.#############..',
        '.#...........#..',
        '.#.#########.#..',
        '.#.#.......#.#.x',
        '.#.#..x....#.#..',
        '.#.#.K######.#..',
        '.#.#.........#..',
        'S#.###########..',
        'x.....x.......x.'
      ]
    },
    {
      id: 'dunkelwald',
      name: 'Dunkelwald',
      symbol: '🌲',
      schwierigkeit: 'schwer',
      thema: 'wald',
      text: 'Rauf und runter zwischen dunklen Tannen — gebaut wird auf den Lichtungen.',
      wellen: 'burg',
      staerke: 1.35,
      raster: [
        'xxxx..xxxx..xxxx',
        'S###..####..###K',
        'xx.#.x#..#.x#.xx',
        'x..#x.#.x#x.#..x',
        'xx.#..#x.#..#.xx',
        'x..#.x#..#x.#..x',
        'xx.#x.#.x#.x#.xx',
        'x..#..#..#..#..x',
        'xx.####..####.xx',
        'xxxxx.x..x.xxxxx'
      ]
    },
    {
      id: 'sumpf',
      name: 'Sumpfpfad',
      symbol: '🐸',
      schwierigkeit: 'schwer',
      thema: 'sumpf',
      text: 'Zwei Pfade durchs Moor — gebaut wird nur auf kleinen Inseln.',
      wellen: 'burg',
      staerke: 0.75,
      raster: [
        '.S.x.xx..xx.x.S.',
        'x#..x.xxxx.x..#x',
        '.#.###.xx.###.#.',
        'x#.#.#.xx.#.#.#x',
        'x#x#.#x..x#.#x#x',
        '.#.#x#.xx.#x#.#.',
        'x###.#.xx.#.###x',
        'xx..x#....#x..xx',
        'xxx..######..xxx',
        'xxxx.x.K.x.xxxxx'
      ]
    },
    {
      id: 'heide',
      name: 'Heidepfad',
      symbol: '🌾',
      schwierigkeit: 'schwer',
      thema: 'heide',
      text: 'Zwei Wege aus den Bergen schlängeln sich durch die Heide und treffen sich vor dem Schatz.',
      wellen: 'burg',
      staerke: 1.2,
      raster: [
        'S###........###S',
        '...#........#...',
        '.x.#..x..x..#.x.',
        '...#.######.#...',
        '...#.#.#..#.#...',
        '.x.#.#.#.x#.#.x.',
        '...#.#.#..#.#...',
        '...###.#..###...',
        '.x.....#.....x..',
        'x......K......x.'
      ]
    },
    {
      id: 'drachenpass',
      name: 'Drachenpass',
      symbol: '🏔️',
      schwierigkeit: 'profi',
      thema: 'schnee',
      text: '12 Wellen, zwei lange Wege über den Pass, Blechritter und zwei Koboldkönige.',
      wellen: 'burgProfi',
      staerke: 1.3,
      raster: [
        'S##############x',
        '..x.....x.....#.',
        '.##############.',
        'x#..x.....x....x',
        '.#############K.',
        'x#....x....x...x',
        '.#..x.....x....x',
        '.##############.',
        '..x.....x.....#.',
        'S##############x'
      ]
    },
    {
      id: 'koenigsburg',
      name: 'Königsburg',
      symbol: '👑',
      schwierigkeit: 'profi',
      thema: 'koenigsburg',
      text: 'Zwei kurze Wege zum Burgtor — der Kronschatz liegt im Bergfried. 12 Wellen!',
      wellen: 'burgProfi',
      staerke: 0.65,
      raster: [
        '..x..xxxxx..x...',
        '.....xxKxx.....x',
        '.....x.#.x......',
        'x....xx#xx....x.',
        '..x....#....x...',
        '.##############.',
        '.#.x........x.#.',
        '.####......####.',
        'x...#..xx..#...x',
        'S####......####S'
      ]
    },
    {
      id: 'kueste',
      name: 'Küstenweg',
      symbol: '⚓',
      schwierigkeit: 'profi',
      thema: 'kueste',
      text: 'Ein langer Weg an der Küste, über Lagunen und Brücken — gebaut wird am Strand. 12 Wellen!',
      wellen: 'burgProfi',
      staerke: 1.1,
      raster: [
        '..x....xx....x..',
        'S##############.',
        '..x.xxxxxxxx..#.',
        '.x..xxxxxxxx..#.',
        '.##############.',
        '.#..xxxxxxxx.x..',
        '.#..xxxxxxxx...x',
        '.##############.',
        'x.....xxxx....#.',
        '..x....xx.....K.'
      ]
    },
    {
      id: 'vulkan',
      name: 'Vulkanschlucht',
      symbol: '🌋',
      schwierigkeit: 'meister',
      thema: 'vulkan',
      text: 'Zwei kurze Wege über Brücken, unter denen die Lava glüht. 15 Wellen und drei Koboldkönige — nur für Meister!',
      wellen: 'burgMeister',
      staerke: 0.6,
      raster: [
        'S###........###S',
        '.x.#..x..x..#.x.',
        '...#........#...',
        'xxx#xxxxxxxx#xxx',
        'xxx#xxxxxxxx#xxx',
        '...#..x..x..#...',
        '.x.#........#.x.',
        '...####..####...',
        '.x....#..#....x.',
        'xxxxxx#K##xxxxxx'
      ]
    },
    {
      id: 'frostfeste',
      name: 'Frostfeste',
      symbol: '🧊',
      schwierigkeit: 'meister',
      thema: 'gletscher',
      text: 'Ein langer Weg rundherum bis in die Eisburg — zwischen gefrorenen Seen ist kaum Platz. 15 Wellen — nur für Meister!',
      wellen: 'burgMeister',
      staerke: 1.3,
      raster: [
        'S##############.',
        'x.x..x...x..x.#x',
        '.############.#.',
        '.#xxxxx.xxxx#.#.',
        '.#.#######Kx#.#.',
        '.#.#xxx.xxxx#.#.',
        '.#.##########.#.',
        '.#xxxx.xxxxxx.#.',
        '.##############.',
        '.x..x....x..x...'
      ]
    }
  ]);

  const KARTEN = friere(NEON_KARTENLISTE.concat(BURG_KARTENLISTE));

  /* Die Schwierigkeitsstufen in ihrer Reihenfolge */
  const SCHWIERIGKEITEN = friere(['leicht', 'mittel', 'schwer', 'profi', 'meister']);

  function karteNachId(id) {
    return KARTEN.find(function (k) { return k.id === id; }) || null;
  }

  /* ============================================================
     WELTEN — was zu einer Welt gehört und wie man dort redet.
       tuerme  — die Türme in der Reihenfolge der Bauleiste
       wesen   — die Wesen im Lexikon (die kleinen aus »teiltSich«
                 gehören zum großen und haben keine eigene Spalte)
       einfach — die braucht niemand zu erklären (kein »Neu!«-Banner)
       wellen  — der Wellenplan für Karten ohne eigenen (eigene Karten)
       worte   — Wörter, die die Regeln und die Seite brauchen
     ============================================================ */
  const WELTEN = friere({
    neon: {
      id: 'neon', name: 'Neon-Wächter', symbol: '💠',
      tuerme: ['laser', 'bass', 'blitz', 'disco', 'konfetti', 'antenne', 'prisma', 'blase', 'spuler', 'scheinwerfer', 'akku'],
      wesen: ['pixel', 'flitzer', 'brummer', 'teiler', 'robo', 'flatterling', 'schildi', 'tarni', 'heili', 'mega'],
      einfach: ['pixel', 'mini'],
      wellen: 'normal',
      worte: {
        geld: 'Energie', geldSymbol: '⚡',
        wesen: 'Glitchie', wesenMehr: 'Glitchies', besiegt: 'entstört',
        kern: 'Beat-Kern', start: 'Start-Portal', starts: 'Start-Portale',
        pegel: 'Glitch-Pegel',
        fehltKern: 'Es fehlt der Beat-Kern.',
        nurEinKern: 'Es darf nur einen Beat-Kern geben.',
        fehltStart: 'Es fehlt ein Start-Portal.',
        erreichtNicht: 'Der Weg vom Start erreicht den Kern nicht.'
      }
    },
    burg: {
      id: 'burg', name: 'Burg-Wächter', symbol: '🏰',
      tuerme: ['bogen', 'eis', 'gewitter', 'armbrust', 'kanone', 'balliste', 'drache', 'netzwerfer', 'muehle', 'leuchtfeuer', 'mine'],
      wesen: ['kobold', 'wichtel', 'brocken', 'glibber', 'ritter', 'flederich', 'knappe', 'schleicher', 'kraeuter', 'koenig'],
      einfach: ['kobold', 'glibberchen'],
      wellen: 'burg',
      worte: {
        geld: 'Gold', geldSymbol: '🪙',
        wesen: 'Rabauke', wesenMehr: 'Rabauken', besiegt: 'verscheucht',
        kern: 'Kronschatz', start: 'Höhle', starts: 'Höhlen',
        pegel: 'Übermut-Pegel',
        fehltKern: 'Es fehlt der Kronschatz.',
        nurEinKern: 'Es darf nur einen Kronschatz geben.',
        fehltStart: 'Es fehlt eine Höhle.',
        erreichtNicht: 'Der Weg von der Höhle erreicht den Kronschatz nicht.'
      }
    }
  });

  const WELT_REIHENFOLGE = friere(['neon', 'burg']);

  function istWelt(welt) {
    return typeof welt === 'string' && Object.prototype.hasOwnProperty.call(WELTEN, welt);
  }

  /* Zu welcher Welt gehört eine Karte? Ohne (gültige) Angabe: Neon —
     so bleiben alte selbst gemalte Karten, was sie waren. */
  function weltVon(karte) {
    return karte && istWelt(karte.welt) ? karte.welt : 'neon';
  }

  function kartenDerWelt(welt) {
    return KARTEN.filter(function (k) { return k.welt === welt; });
  }

  /* Zu welcher Welt gehört ein Wellenplan? (an seinem ersten Wesen zu erkennen) */
  function wellenWelt(name) {
    if (typeof name !== 'string' || !Object.prototype.hasOwnProperty.call(WELLEN, name)) return null;
    return GLITCHIES[WELLEN[name][0][0].typ].welt;
  }

  /* Welcher Turm einer Welt hat diese Art? (z. B. burg + schuss → bogen) */
  function turmFuerArt(welt, art) {
    if (!istWelt(welt)) return null;
    return WELTEN[welt].tuerme.find(function (id) { return TUERME[id].art === art; }) || null;
  }

  /* ============================================================
     WEGE FINDEN
     Vom Kern aus wird jedes Wegfeld nummeriert: wie viele Schritte
     ist es noch bis zum Kern? Ein Glitchie läuft dann vom Start aus
     immer zum Nachbarn mit der kleineren Zahl. So klappt es auch,
     wenn zwei Wege zusammenlaufen.
     ============================================================ */
  const NACHBARN = [[1, 0], [0, 1], [-1, 0], [0, -1]];

  function istWeg(zeichen) { return zeichen === '#' || zeichen === 'S' || zeichen === 'K'; }

  function zeichenBei(raster, x, y) {
    if (y < 0 || y >= raster.length || x < 0 || x >= raster[y].length) return '';
    return raster[y][x];
  }

  function abstandsFeld(raster, kern) {
    const abstand = {};
    abstand[kern.x + ',' + kern.y] = 0;
    const schlange = [kern];
    for (let i = 0; i < schlange.length; i++) {
      const f = schlange[i];
      for (const n of NACHBARN) {
        const x = f.x + n[0], y = f.y + n[1];
        const schluessel = x + ',' + y;
        if (abstand[schluessel] === undefined && istWeg(zeichenBei(raster, x, y))) {
          abstand[schluessel] = abstand[f.x + ',' + f.y] + 1;
          schlange.push({ x: x, y: y });
        }
      }
    }
    return abstand;
  }

  /* Gibt die Wege zurück: je Start eine Liste von Feldmitten
     (in Feldern, also 3.5 = Mitte des vierten Feldes). Zwei
     benachbarte Punkte sind immer genau 1 Feld voneinander weg. */
  function findeWege(raster) {
    const starts = [];
    let kern = null;
    for (let y = 0; y < raster.length; y++) {
      for (let x = 0; x < raster[y].length; x++) {
        if (raster[y][x] === 'S') starts.push({ x: x, y: y });
        if (raster[y][x] === 'K') kern = { x: x, y: y };
      }
    }
    if (!kern) return null;
    const abstand = abstandsFeld(raster, kern);

    const wege = [];
    for (const s of starts) {
      if (abstand[s.x + ',' + s.y] === undefined) return null;
      const punkte = [{ x: s.x + 0.5, y: s.y + 0.5 }];
      let f = s;
      // Höchstens so viele Schritte, wie es Felder gibt — so kann keine Schleife hängen.
      for (let schritte = 0; schritte < SPALTEN * ZEILEN && (f.x !== kern.x || f.y !== kern.y); schritte++) {
        const hier = abstand[f.x + ',' + f.y];
        let weiter = null;
        for (const n of NACHBARN) {
          const x = f.x + n[0], y = f.y + n[1];
          if (abstand[x + ',' + y] === hier - 1) { weiter = { x: x, y: y }; break; }
        }
        f = weiter;
        punkte.push({ x: f.x + 0.5, y: f.y + 0.5 });
      }
      wege.push({ punkte: punkte, laenge: punkte.length - 1 });
    }
    return { wege: wege, kern: { x: kern.x + 0.5, y: kern.y + 0.5 }, starts: starts, abstand: abstand };
  }

  /* Wo ist ein Wesen, das s Felder weit gelaufen ist? */
  function punktAufWeg(weg, s) {
    const p = weg.punkte;
    if (s <= 0) return { x: p[0].x, y: p[0].y };
    if (s >= weg.laenge) return { x: p[p.length - 1].x, y: p[p.length - 1].y };
    const i = Math.floor(s);
    const rest = s - i;
    return {
      x: p[i].x + (p[i + 1].x - p[i].x) * rest,
      y: p[i].y + (p[i + 1].y - p[i].y) * rest
    };
  }

  /* ============================================================
     KARTE PRÜFEN — für den Editor und für den Server.
     Gibt {ok, fehler: [Sätze für Kinder], wege} zurück.
     welt sagt nur, mit welchen Wörtern die Fehler erklärt werden
     (»Beat-Kern« oder »Kronschatz«); ohne Welt: Neon.
     ============================================================ */
  function pruefeKarte(raster, welt) {
    const worte = WELTEN[istWelt(welt) ? welt : 'neon'].worte;
    const fehler = [];
    if (!Array.isArray(raster) || raster.length !== ZEILEN ||
        raster.some(function (z) { return typeof z !== 'string' || z.length !== SPALTEN; })) {
      return { ok: false, fehler: ['Die Karte muss ' + ZEILEN + ' Zeilen mit je ' + SPALTEN + ' Feldern haben.'], wege: null };
    }

    let starts = 0, kerne = 0, bauplaetze = 0, unbekannt = false;
    for (const zeile of raster) {
      for (const c of zeile) {
        if (ERLAUBTE_ZEICHEN.indexOf(c) === -1) unbekannt = true;
        if (c === 'S') starts++;
        if (c === 'K') kerne++;
        if (c === '.') bauplaetze++;
      }
    }
    if (unbekannt) fehler.push('Auf der Karte ist ein unbekanntes Zeichen.');
    if (kerne === 0) fehler.push(worte.fehltKern);
    if (kerne > 1) fehler.push(worte.nurEinKern);
    if (starts === 0) fehler.push(worte.fehltStart);
    if (starts > MAX_STARTS) fehler.push('Höchstens ' + MAX_STARTS + ' ' + worte.starts + '.');
    if (bauplaetze < MIN_BAUPLAETZE) fehler.push('Lass mindestens ' + MIN_BAUPLAETZE + ' Bauplätze frei.');

    // Breite Wege (2×2 Wegfelder) machen die Wesen wirr
    for (let y = 0; y + 1 < ZEILEN; y++) {
      for (let x = 0; x + 1 < SPALTEN; x++) {
        if (istWeg(raster[y][x]) && istWeg(raster[y][x + 1]) &&
            istWeg(raster[y + 1][x]) && istWeg(raster[y + 1][x + 1])) {
          fehler.push('Der Weg ist zu breit — mal ihn immer nur ein Feld breit.');
          y = ZEILEN; break;
        }
      }
    }

    let ergebnis = null;
    if (kerne === 1 && starts >= 1 && starts <= MAX_STARTS) {
      ergebnis = findeWege(raster);
      if (!ergebnis) {
        fehler.push(worte.erreichtNicht);
      } else {
        for (const w of ergebnis.wege) {
          if (w.laenge < MIN_WEG_LAENGE) {
            fehler.push('Der Weg ist zu kurz (mindestens ' + MIN_WEG_LAENGE + ' Felder).');
            break;
          }
        }
        // Wegstücke, die nirgends dranhängen
        for (let y = 0; y < ZEILEN; y++) {
          for (let x = 0; x < SPALTEN; x++) {
            if (raster[y][x] === '#' && ergebnis.abstand[x + ',' + y] === undefined) {
              fehler.push('Ein Wegstück hängt nirgends dran.');
              y = ZEILEN; break;
            }
          }
        }
      }
    }

    return { ok: fehler.length === 0, fehler: fehler, wege: fehler.length === 0 ? ergebnis : null };
  }

  /* ============================================================
     WER HILFT GEGEN WEN? — für die Übersicht auf der Startseite.
     Gibt zurück:
       'nicht'  — trifft ihn gar nicht (fliegt / zu groß)
       'gut'    — besonders gut dagegen
       'schwach'— eher schlecht dagegen (Getarnte: nur aus der Nähe)
       'licht'  — Licht-Turm: macht den Schaden aller Türme größer
       'keine'  — kämpft gar nicht (Akku-Station, Goldmine)
       'normal' — sonst
     »nicht« kommt aus denselben Eigenschaften, die auch die Regeln
     benutzen (boden, nichtBoss, schwebt, boss) — so kann die
     Übersicht nie etwas anderes sagen als das Spiel.
     ============================================================ */
  function wirkung(turmId, glitchieId) {
    const t = TUERME[turmId], g = GLITCHIES[glitchieId];
    if (!t || !g) return 'normal';
    if (t.kaempft === false) return 'keine';
    if ((t.boden && g.schwebt) || (t.nichtBoss && g.boss)) return 'nicht';
    if (t.gut.indexOf(glitchieId) !== -1) return 'gut';
    if (t.stufen[0].licht) return 'licht';
    if (t.schwach.indexOf(glitchieId) !== -1 || g.getarnt) return 'schwach';
    return 'normal';
  }

  return friere({
    SPALTEN: SPALTEN,
    ZEILEN: ZEILEN,
    MIN_WEG_LAENGE: MIN_WEG_LAENGE,
    MIN_BAUPLAETZE: MIN_BAUPLAETZE,
    MAX_STARTS: MAX_STARTS,
    TUERME: TUERME,
    ARTEN: friere(ARTEN.slice()),
    MAX_ZURUECKSPULEN: MAX_ZURUECKSPULEN,
    TARN_NAH: TARN_NAH,
    PRISMA_MAX_HITZE: PRISMA_MAX_HITZE,
    PRISMA_HITZE_JE: PRISMA_HITZE_JE,
    SCHWIERIGKEITEN: SCHWIERIGKEITEN,
    GLITCHIES: GLITCHIES,
    WELTEN: WELTEN,
    WELT_REIHENFOLGE: WELT_REIHENFOLGE,
    istWelt: istWelt,
    weltVon: weltVon,
    kartenDerWelt: kartenDerWelt,
    wellenWelt: wellenWelt,
    turmFuerArt: turmFuerArt,
    wirkung: wirkung,
    WELLEN: WELLEN,
    KARTEN: KARTEN,
    karteNachId: karteNachId,
    findeWege: findeWege,
    punktAufWeg: punktAufWeg,
    pruefeKarte: pruefeKarte,
    istWeg: istWeg
  });
})();
