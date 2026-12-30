/* ============================================================
   TOWER DEFENCE — die Spielregeln (für beide Welten).

   Diese Datei weiß, was in einer Runde passiert: Wesen (Glitchies
   oder Rabauken) laufen, Türme besiegen sie, Energie (oder Gold)
   kommt rein, Wellen beginnen und enden.
   Sie kennt KEINE Seite und KEINE Leinwand.

   Was ein Turm tut, steht in seiner »art« (karten.js) — die Regeln
   fragen nie nach dem Namen eines Turms. So gelten in Neon-Wächter
   und Burg-Wächter genau dieselben Regeln. Auch die Ereignisse
   heißen in beiden Welten gleich (»schuss«, »puls«, …); welche Welt
   es war, sieht die Seite am Turm.

   Anders als beim Nikolaus gibt es hier kein globales SPIEL-Objekt.
   Warum? Dieselbe Datei läuft auch auf dem Heimserver (netz/), und
   der passt auf mehrere Räume gleichzeitig auf. Deshalb bekommt jede
   Funktion den Spielstand (»zustand«) mitgegeben, und hier oben liegt
   nichts, was sich während des Spiels ändert. Auch der Zufall wohnt
   im Zustand — Math.random und die Uhr werden nie benutzt.

   Die wichtigsten Funktionen:
     neueRunde(karte, spieler, seed, startPegel) → zustand
     befehl(zustand, spielerId, b)    → {ok} oder {ok:false, fehler}
     rechne(zustand, SCHRITT)         → ein Zwanzigstel Sekunde weiter
     ansicht(zustand)                 → was man zum Malen braucht
     nimmEreignisse(zustand)          → was seit dem letzten Mal passiert ist

   Der 🔥 GLITCH-PEGEL passt das Spiel an, während man spielt:
   Eine Welle ohne verlorenes Herz → Pegel +1: die Glitchies werden
   zäher, es kommen mehr, und jeder bringt mehr Punkte. Wer in einer
   Welle 3 oder mehr Herzen verliert → Pegel −1. Unter 0 (bis −2)
   werden die Glitchies ganz leise schwächer — das sieht man nicht,
   die Anzeige bleibt bei 0. So bleibt es für geübte Kinder spannend,
   und wer gerade erst anfängt, schafft trotzdem eine Runde.
   ============================================================ */

var NEON_REGELN = (function (K) {
  'use strict';

  const VERSION = 6;                 // zweite Welt (Burg-Wächter): alte Seiten bitte neu laden
  const SCHRITT = 0.05;              // immer in Zwanzigstel-Sekunden rechnen
  const BEAT = 0.5;                  // 120 Schläge pro Minute
  const START_HERZEN = 20;
  const START_ENERGIE = 150;
  const PAUSE_ALLEIN = 15;           // Sekunden Bauzeit zwischen den Wellen
  const PAUSE_ZUSAMMEN = 20;
  const ERSTE_WELLE_ZUSAMMEN = 60;   // im Team wartet die erste Welle höchstens so lange
  const SCHENK_MENGE = 25;
  const VERKAUF_ANTEIL = 0.7;
  const MAX_SPIELER = 4;
  const SPIELER_FAKTOR = [1, 1, 1.6, 2.1, 2.6];   // mehr Kinder = zähere Glitchies
  const SPIELER_FARBEN = ['#3aa0ff', '#ff9a2e', '#2fd07a', '#ff4d6d'];
  const NAME_MAX = 12;
  const GRUPPEN_PAUSE = 1.5;         // Luft zwischen zwei Gruppen einer Welle
  const WELLEN_ANSTIEG = 0.20;       // so viel zäher wird jede weitere Welle
  const WELLEN_BONUS_GRUND = 15;     // Energie nach einer geschafften Welle:
  const WELLEN_BONUS_JE = 4;         //   GRUND + JE × Wellennummer
  const KETTEN_SPRUNG = 1.6;         // so weit springt ein Blitz höchstens
  const STRAHL_BREITE = 0.4;         // so dicht muss ein Glitchie am Disco-Strahl sein
  const SIGNALE = ['daumen', 'hilfe', 'party', 'warte'];
  const PEGEL_MIN = -2;              // tiefer wird nicht geholfen
  const PEGEL_MAX = 10;
  // Vor allem mehr Leben: mehr Glitchies brächten auch mehr Energie und
  // würden sich so ein Stück weit selbst bezahlen
  const PEGEL_HP = 0.2;              // je Stufe 20 % mehr (unter 0: weniger) Leben
  const PEGEL_ANZAHL = 0.05;         // je Stufe über 0: 5 % mehr Glitchies pro Gruppe
  const PEGEL_PUNKTE = 0.2;          // je Stufe über 0: 20 % mehr Punkte pro Glitchie
  const PEGEL_SIEG = 0.1;            // je erreichter Stufe: 10 % mehr Sieg-Bonus
  const PEGEL_LOCKER_BIS = 0.8;      // Pegel +1 nur, wenn kein Glitchie weiter kam (Anteil der Bahn)
  const PEGEL_RUNTER_AB = 3;         // so viele verlorene Herzen in einer Welle → Pegel −1
  const PEGEL_STURZ_AB = 6;          // so viele → Pegel −2 (damit man sich schnell erholt)

  /* Acht Strahlrichtungen, abwechselnd gerade und um 22,5° gedreht.
     Fest ausgerechnet, damit kein sin/cos nötig ist. */
  const STRAHLEN = [
    [[1, 0], [0.7071, 0.7071], [0, 1], [-0.7071, 0.7071], [-1, 0], [-0.7071, -0.7071], [0, -1], [0.7071, -0.7071]],
    [[0.9239, 0.3827], [0.3827, 0.9239], [-0.3827, 0.9239], [-0.9239, 0.3827],
     [-0.9239, -0.3827], [-0.3827, -0.9239], [0.3827, -0.9239], [0.9239, -0.3827]]
  ];

  function hat(objekt, schluessel) {
    return typeof schluessel === 'string' && Object.prototype.hasOwnProperty.call(objekt, schluessel);
  }

  function runde2(zahl) { return Math.round(zahl * 100) / 100; }

  /* ---------- Zufall mit Gedächtnis (mulberry32) ----------
     Der Zustand des Würfels liegt im Spielstand selbst. */
  function wuerfel(z) {
    z.zufall = (z.zufall + 0x6D2B79F5) >>> 0;
    let t = z.zufall;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /* ============================================================
     EINE NEUE RUNDE
     karte:   {id, raster, wellen, welt}   (ohne welt: Neon)
     spieler: [{id, name, avatar}]   (1 bis 4)
     startPegel: 0 bis 10 (was frühere Runden gezeigt haben)
     ============================================================ */
  function neueRunde(karte, spielerListe, seed, startPegel) {
    const pegel = Number.isInteger(startPegel) ? Math.min(PEGEL_MAX, Math.max(0, startPegel)) : 0;
    const welt = K.weltVon(karte);
    const pruefung = K.pruefeKarte(karte.raster, welt);
    if (!pruefung.ok) throw new Error('Karte ungültig: ' + pruefung.fehler.join(' '));
    const liste = (spielerListe || []).slice(0, MAX_SPIELER);
    if (liste.length === 0) throw new Error('Ohne Spieler geht es nicht.');

    // Der Wellenplan muss zur Welt passen — sonst kämen Glitchies in die Burg
    const planName = K.wellenWelt(karte.wellen) === welt ? karte.wellen : K.WELTEN[welt].wellen;
    const wellen = K.WELLEN[planName];
    const zusammen = liste.length > 1;

    return {
      version: VERSION,
      welt: welt,
      karteId: String(karte.id || 'eigene'),
      raster: karte.raster.slice(),
      wege: pruefung.wege.wege,
      kern: pruefung.wege.kern,
      wellenPlan: wellen,
      wellenGesamt: wellen.length,
      zusammen: zusammen,
      spielerFaktor: SPIELER_FAKTOR[liste.length],
      // Manche Karten haben zähere Glitchies (höchstens dreimal so zäh) — lange Bahnen
      // sind sonst viel zu leicht, weil jeder Turm ein großes Stück davon sieht
      staerke: typeof karte.staerke === 'number' ? Math.min(3, Math.max(0.5, karte.staerke)) : 1,

      status: 'aufbau',               // 'aufbau' | 'welle' | 'gewonnen' | 'verloren'
      welle: 0,
      countdown: zusammen ? ERSTE_WELLE_ZUSAMMEN : null,   // allein: warten, bis »Los!«
      herzen: START_HERZEN,
      herzenBeiWellenStart: START_HERZEN,
      weitester: 0,                   // so weit (0 … 1) kam der weiteste Glitchie dieser Welle
      pegel: pegel,                   // −2 … 10; zu sehen ist nur 0 … 10
      pegelMax: pegel,
      punkte: 0,
      zeit: 0,
      letzterBeat: 0,

      spieler: liste.map(function (s, i) {
        return {
          id: String(s.id),
          name: String(s.name || 'Gast').slice(0, NAME_MAX),
          avatar: String(s.avatar || '👤').slice(0, 8),
          farbe: SPIELER_FARBEN[i],
          energie: START_ENERGIE,
          bereit: false,
          da: true
        };
      }),
      tuerme: [],
      glitchies: [],
      warteschlange: [],
      spawnUhr: 0,
      spawnZaehler: 0,
      naechsteId: 1,
      zufall: (seed >>> 0) || 1,
      ereignisse: [],
      statistik: { entstoert: 0, gebaut: 0, kernTreffer: 0 },
      ergebnis: null
    };
  }

  /* ---------- Was der Pegel ausmacht ---------- */
  function sichtbarerPegel(z) { return Math.max(0, z.pegel); }
  function pegelLeben(z) { return 1 + PEGEL_HP * z.pegel; }
  function pegelAnzahl(z) { return 1 + PEGEL_ANZAHL * sichtbarerPegel(z); }
  function pegelPunkte(z) { return 1 + PEGEL_PUNKTE * sichtbarerPegel(z); }

  function findeSpieler(z, id) {
    return z.spieler.find(function (s) { return s.id === id; }) || null;
  }

  function findeTurm(z, id) {
    return z.tuerme.find(function (t) { return t.id === id; }) || null;
  }

  function turmAuf(z, x, y) {
    return z.tuerme.find(function (t) { return t.x === x && t.y === y; }) || null;
  }

  function melde(z, ereignis) { z.ereignisse.push(ereignis); }

  function fehler(text) { return { ok: false, fehler: text }; }

  /* »Energie« und ⚡ — oder »Gold« und 🪙 */
  function worte(z) { return K.WELTEN[z.welt].worte; }

  /* ============================================================
     BEFEHLE — alles, was ein Kind tun kann.
     Hier wird ALLES geprüft: im Mehrspieler-Modus kommen die
     Befehle über das Netz, und der Server glaubt nichts ungeprüft.
     ============================================================ */
  function befehl(z, spielerId, b) {
    const sp = findeSpieler(z, spielerId);
    if (!sp) return fehler('Du spielst in dieser Runde nicht mit.');
    if (!b || typeof b !== 'object') return fehler('Unbekannter Befehl.');
    if (z.status === 'gewonnen' || z.status === 'verloren') return fehler('Die Runde ist schon vorbei.');

    switch (b.art) {
      case 'baue':       return baue(z, sp, b);
      case 'verbessere': return verbessere(z, sp, b);
      case 'verkaufe':   return verkaufe(z, sp, b);
      case 'bereit':     return bereit(z, sp);
      case 'schenke':    return schenke(z, sp, b);
      case 'signal':     return signal(z, sp, b);
      default:           return fehler('Unbekannter Befehl.');
    }
  }

  function baue(z, sp, b) {
    if (!hat(K.TUERME, b.typ)) return fehler('Diesen Turm gibt es nicht.');
    if (K.TUERME[b.typ].welt !== z.welt) return fehler('Diesen Turm gibt es in dieser Welt nicht.');
    const x = b.x, y = b.y;
    if (!Number.isInteger(x) || !Number.isInteger(y) ||
        x < 0 || y < 0 || x >= K.SPALTEN || y >= K.ZEILEN) return fehler('Da ist kein Feld.');
    if (z.raster[y][x] !== '.') return fehler('Hier kann man nicht bauen.');
    if (turmAuf(z, x, y)) return fehler('Hier steht schon ein Turm.');
    const kosten = K.TUERME[b.typ].kosten[0];
    if (sp.energie < kosten) return zuWenig(z, kosten);

    sp.energie -= kosten;
    const turm = {
      id: z.naechsteId++, typ: b.typ, stufe: 0, x: x, y: y,
      besitzer: sp.id, ausgegeben: kosten, abklingen: 0, drehung: 0,
      ziel: null, hitze: 0                    // nur für Dauerstrahlen (Prisma, Drache)
    };
    z.tuerme.push(turm);
    z.statistik.gebaut++;
    melde(z, { art: 'gebaut', turm: turm.id, spieler: sp.id });
    return { ok: true, turm: turm.id };
  }

  function zuWenig(z, kosten) {
    return fehler('Nicht genug ' + worte(z).geld + ' — du brauchst ' + kosten + ' ' + worte(z).geldSymbol + '.');
  }

  function eigenerTurm(z, sp, b) {
    const turm = findeTurm(z, b.turm);
    if (!turm) return { fehler: fehler('Diesen Turm gibt es nicht mehr.') };
    if (turm.besitzer !== sp.id) return { fehler: fehler('Das ist nicht dein Turm.') };
    return { turm: turm };
  }

  function verbessere(z, sp, b) {
    const r = eigenerTurm(z, sp, b);
    if (r.fehler) return r.fehler;
    const turm = r.turm;
    const daten = K.TUERME[turm.typ];
    if (turm.stufe >= daten.stufen.length - 1) return fehler('Der Turm ist schon ganz oben.');
    const kosten = daten.kosten[turm.stufe + 1];
    if (sp.energie < kosten) return zuWenig(z, kosten);
    sp.energie -= kosten;
    turm.ausgegeben += kosten;
    turm.stufe++;
    melde(z, { art: 'verbessert', turm: turm.id, spieler: sp.id });
    return { ok: true };
  }

  function verkaufe(z, sp, b) {
    const r = eigenerTurm(z, sp, b);
    if (r.fehler) return r.fehler;
    const zurueck = Math.floor(r.turm.ausgegeben * VERKAUF_ANTEIL);
    sp.energie += zurueck;
    z.tuerme = z.tuerme.filter(function (t) { return t !== r.turm; });
    melde(z, { art: 'verkauft', turm: r.turm.id, x: r.turm.x, y: r.turm.y, spieler: sp.id, energie: zurueck });
    return { ok: true, energie: zurueck };
  }

  function bereit(z, sp) {
    if (z.status !== 'aufbau') return fehler('Die Welle läuft schon.');
    sp.bereit = true;
    melde(z, { art: 'bereit', spieler: sp.id });
    if (alleBereit(z)) starteWelle(z);
    return { ok: true };
  }

  function schenke(z, sp, b) {
    const an = findeSpieler(z, b.an);
    if (!an || an === sp) return fehler('Such dir ein anderes Kind aus.');
    if (sp.energie < SCHENK_MENGE) return fehler('Du hast keine ' + SCHENK_MENGE + ' ' + worte(z).geldSymbol + ' zum Verschenken.');
    sp.energie -= SCHENK_MENGE;
    an.energie += SCHENK_MENGE;
    melde(z, { art: 'geschenkt', von: sp.id, an: an.id, energie: SCHENK_MENGE });
    return { ok: true };
  }

  function signal(z, sp, b) {
    if (SIGNALE.indexOf(b.signal) === -1) return fehler('Dieses Zeichen gibt es nicht.');
    const ereignis = { art: 'signal', spieler: sp.id, signal: b.signal };
    if (Number.isInteger(b.x) && Number.isInteger(b.y) &&
        b.x >= 0 && b.y >= 0 && b.x < K.SPALTEN && b.y < K.ZEILEN) {
      ereignis.x = b.x;
      ereignis.y = b.y;
    }
    melde(z, ereignis);
    return { ok: true };
  }

  /* Wer gerade verbunden ist, zählt beim »Alle bereit?« mit.
     (Der Server ruft das auf, wenn ein Tablet einschläft.) */
  function setzeDa(z, spielerId, da) {
    const sp = findeSpieler(z, spielerId);
    if (sp) sp.da = !!da;
  }

  function alleBereit(z) {
    const anwesend = z.spieler.filter(function (s) { return s.da; });
    return anwesend.length > 0 && anwesend.every(function (s) { return s.bereit; });
  }

  /* ============================================================
     WELLEN
     ============================================================ */
  function starteWelle(z) {
    // Wer früher loslegt, bekommt die restlichen Sekunden als Energie
    const bonus = z.countdown && z.welle > 0 ? Math.floor(z.countdown + 0.001) : 0;
    z.welle++;
    z.status = 'welle';
    z.countdown = null;
    z.warteschlange = [];
    z.herzenBeiWellenStart = z.herzen;
    z.weitester = 0;
    const gruppen = z.wellenPlan[z.welle - 1];
    gruppen.forEach(function (g, gi) {
      // Bei hohem Pegel kommen mehr — nur der Boss bleibt allein
      const anzahl = K.GLITCHIES[g.typ].boss ? g.anzahl : Math.max(1, Math.round(g.anzahl * pegelAnzahl(z)));
      for (let i = 0; i < anzahl; i++) {
        z.warteschlange.push({ typ: g.typ, warte: i === 0 && gi > 0 ? GRUPPEN_PAUSE : g.abstand });
      }
    });
    z.spawnUhr = 0;
    for (const s of z.spieler) {
      s.bereit = false;
      s.energie += bonus;
    }
    melde(z, { art: 'welle', welle: z.welle, bonus: bonus });
  }

  /* Jede Welle sind die Glitchies ein Stück zäher */
  function wellenFaktor(welle) { return 1 + WELLEN_ANSTIEG * (welle - 1); }

  /* Energie für alle, wenn eine Welle geschafft ist */
  function wellenBonus(welle) { return WELLEN_BONUS_GRUND + WELLEN_BONUS_JE * welle; }

  function neuerGlitchie(z, typ, weg, s) {
    const daten = K.GLITCHIES[typ];
    const hp = Math.max(1, Math.round(daten.hp * wellenFaktor(z.welle) * z.spielerFaktor * z.staerke * pegelLeben(z)));
    const pos = K.punktAufWeg(z.wege[weg], s);
    const g = {
      id: z.naechsteId++, typ: typ, weg: weg, s: s, hp: hp, hpMax: hp,
      langsam: 0, langsamBis: 0, x: pos.x, y: pos.y, fertig: false, gespult: 0,
      schild: daten.schild || 0,              // so viele Treffer schluckt die Blase noch
      gefangenBis: 0,                         // bis dahin steckt er in einer Seifenblase
      heilUhr: daten.heilt ? daten.heilt.alle : 0,
      entdeckt: false,                        // steht im Licht eines Scheinwerfers
      licht: 0                                // so viel mehr Schaden bekommt er gerade (Licht)
    };
    z.glitchies.push(g);
    return g;
  }

  function spawne(z, dt) {
    if (z.warteschlange.length === 0) return;
    z.spawnUhr -= dt;
    // Höchstens ein paar pro Schritt — so bleibt jede Schleife begrenzt
    for (let n = 0; n < 4 && z.warteschlange.length > 0 && z.spawnUhr <= 0; n++) {
      const naechster = z.warteschlange.shift();
      const weg = z.spawnZaehler++ % z.wege.length;
      neuerGlitchie(z, naechster.typ, weg, 0);
      // Ein kleines bisschen Zufall im Abstand, damit es lebendig aussieht
      const folgender = z.warteschlange[0];
      if (folgender) z.spawnUhr += folgender.warte * (0.9 + 0.2 * wuerfel(z));
    }
  }

  /* ============================================================
     GLITCHIES LAUFEN
     ============================================================ */
  function bewegeGlitchies(z, dt) {
    for (const g of z.glitchies) {
      if (g.fertig) continue;
      if (z.zeit < g.gefangenBis) continue;   // in der Seifenblase geht es nicht weiter
      const daten = K.GLITCHIES[g.typ];
      let tempo = daten.tempo;
      if (z.zeit < g.langsamBis) tempo *= 1 - (daten.boss ? g.langsam / 2 : g.langsam);
      g.s += tempo * dt;
      const weg = z.wege[g.weg];
      // Wie weit ist der weiteste Glitchie dieser Welle gekommen? (für den Pegel)
      z.weitester = Math.max(z.weitester, Math.min(1, g.s / weg.laenge));
      if (g.s >= weg.laenge) {
        g.fertig = true;
        z.herzen = Math.max(0, z.herzen - daten.schaden);
        z.statistik.kernTreffer++;
        melde(z, { art: 'kern', schaden: daten.schaden, typ: g.typ });
        continue;
      }
      const pos = K.punktAufWeg(weg, g.s);
      g.x = pos.x;
      g.y = pos.y;
    }
  }

  /* ============================================================
     TÜRME ARBEITEN
     ============================================================ */
  function abstand2(ax, ay, bx, by) {
    const dx = ax - bx, dy = ay - by;
    return dx * dx + dy * dy;
  }

  /* Kann dieser Turm diesen Glitchie überhaupt treffen?
     — Fliegende trifft nicht, wer nur am Boden wirkt (boden)
     — den Boss fängt keine Seifenblase (nichtBoss)
     — Getarnte sieht ein Turm nur aus der Nähe oder im Scheinwerferlicht
     Alle Türme fragen hier — so gilt überall dieselbe Regel. */
  function kannTreffen(t, g) {
    if (g.fertig) return false;
    const turm = K.TUERME[t.typ], daten = K.GLITCHIES[g.typ];
    if (turm.boden && daten.schwebt) return false;
    if (turm.nichtBoss && daten.boss) return false;
    if (daten.getarnt && !g.entdeckt &&
        abstand2(t.x + 0.5, t.y + 0.5, g.x, g.y) > K.TARN_NAH * K.TARN_NAH) return false;
    return true;
  }

  function inReichweite(t, g, reichweite) {
    return abstand2(t.x + 0.5, t.y + 0.5, g.x, g.y) <= reichweite * reichweite;
  }

  /* Der Glitchie, der dem Kern am nächsten ist, in Reichweite liegt und
     getroffen werden kann. passt (wenn angegeben) sortiert noch mehr aus. */
  function vordersterInReichweite(z, t, reichweite, passt) {
    let bester = null, besterRest = Infinity;
    for (const g of z.glitchies) {
      if (!inReichweite(t, g, reichweite) || !kannTreffen(t, g)) continue;
      if (passt && !passt(g)) continue;
      const rest = z.wege[g.weg].laenge - g.s;
      if (rest < besterRest) { bester = g; besterRest = rest; }
    }
    return bester;
  }

  /* Der zäheste Glitchie in Reichweite (für die Funk-Antenne).
     Gleich zäh? Dann der, der weiter vorne ist. */
  function staerksterInReichweite(z, t, reichweite) {
    let bester = null, besteHp = -1, besterRest = Infinity;
    for (const g of z.glitchies) {
      if (!inReichweite(t, g, reichweite) || !kannTreffen(t, g)) continue;
      const rest = z.wege[g.weg].laenge - g.s;
      if (g.hp > besteHp || (g.hp === besteHp && rest < besterRest)) { bester = g; besteHp = g.hp; besterRest = rest; }
    }
    return bester;
  }

  function nochSpulbar(g) { return g.gespult < K.MAX_ZURUECKSPULEN; }

  function triff(z, g, schaden) {
    if (g.fertig) return;
    // Die Blase vom Schildi schluckt ganze Treffer — egal wie stark
    if (g.schild > 0) {
      g.schild--;
      if (g.schild === 0) melde(z, { art: 'schild', x: runde2(g.x), y: runde2(g.y) });
      return;
    }
    // Im Scheinwerferlicht tut jeder Treffer mehr weh …
    const mitLicht = schaden * (1 + g.licht);
    // … und ein Blechhelm schluckt einen Teil davon — aber nie alles
    const panzer = K.GLITCHIES[g.typ].panzer || 0;
    g.hp -= Math.max(1, Math.round(mitLicht) - panzer);
    if (g.hp <= 0) entstoere(z, g);
  }

  /* Licht-Türme (Scheinwerfer, Leuchtfeuer): wer in ihrem Licht steht,
     ist entdeckt (auch Getarnte) und bekommt mehr Schaden. Jeden Schritt
     neu, denn alle bewegen sich. */
  function beleuchte(z) {
    const lampen = z.tuerme.filter(function (t) { return K.TUERME[t.typ].art === 'licht'; });
    for (const g of z.glitchies) {
      g.licht = 0;
      g.entdeckt = false;
      for (const t of lampen) {
        const werte = K.TUERME[t.typ].stufen[t.stufe];
        if (!inReichweite(t, g, werte.reichweite)) continue;
        g.entdeckt = true;
        g.licht = Math.max(g.licht, werte.licht);
      }
    }
  }

  /* Heilis heilen alle paar Sekunden die anderen Glitchies um sich herum */
  function heile(z, dt) {
    for (const h of z.glitchies) {
      const kraft = K.GLITCHIES[h.typ].heilt;
      if (!kraft || h.fertig) continue;
      h.heilUhr -= dt;
      if (h.heilUhr > 0) continue;
      h.heilUhr = kraft.alle;
      const r2 = kraft.radius * kraft.radius;
      let geheilt = 0;
      for (const g of z.glitchies) {
        if (g === h || g.fertig || g.hp >= g.hpMax || abstand2(h.x, h.y, g.x, g.y) > r2) continue;
        g.hp = Math.min(g.hpMax, g.hp + Math.max(1, Math.round(g.hpMax * kraft.anteil)));
        geheilt++;
      }
      if (geheilt > 0) melde(z, { art: 'heilen', x: runde2(h.x), y: runde2(h.y) });
    }
  }

  function entstoere(z, g) {
    g.fertig = true;
    const daten = K.GLITCHIES[g.typ];
    // Jedes Kind bekommt die volle Belohnung — egal, wessen Turm getroffen hat.
    for (const s of z.spieler) s.energie += daten.belohnung;
    z.punkte += Math.round(daten.belohnung * 5 * pegelPunkte(z));
    z.statistik.entstoert++;
    melde(z, { art: 'entstoert', typ: g.typ, x: runde2(g.x), y: runde2(g.y), energie: daten.belohnung });
    if (daten.teiltSich) {
      neuerGlitchie(z, daten.teiltSich, g.weg, g.s);
      neuerGlitchie(z, daten.teiltSich, g.weg, Math.max(0, g.s - 0.35));
    }
  }

  function tuermeArbeiten(z, dt) {
    const beat = Math.floor(z.zeit / BEAT);
    const neuerBeat = beat !== z.letzterBeat;
    z.letzterBeat = beat;

    for (const t of z.tuerme) {
      const art = K.TUERME[t.typ].art;
      const werte = K.TUERME[t.typ].stufen[t.stufe];

      if (art === 'puls') {
        if (!neuerBeat) continue;
        // Erst einsammeln, dann treffen (Minis aus einem Teiler zählen erst beim nächsten Beat)
        const getroffen = z.glitchies.filter(function (g) { return inReichweite(t, g, werte.reichweite) && kannTreffen(t, g); });
        for (const g of getroffen) {
          g.langsam = Math.max(z.zeit < g.langsamBis ? g.langsam : 0, werte.langsam);
          g.langsamBis = z.zeit + werte.dauer;
          triff(z, g, werte.schaden);
        }
        if (getroffen.length > 0) melde(z, { art: 'puls', turm: t.id });
        continue;
      }

      // Ertrags- und Licht-Türme schießen nicht (siehe welleGeschafft und beleuchte)
      if (art === 'ertrag' || art === 'licht') continue;

      t.abklingen -= dt;
      if (t.abklingen > 0) continue;
      const ziel = art === 'fern'    ? staerksterInReichweite(z, t, werte.reichweite)
                 : art === 'zurueck' ? vordersterInReichweite(z, t, werte.reichweite, nochSpulbar)
                 : art === 'fang'    ? vordersterInReichweite(z, t, werte.reichweite, function (g) { return z.zeit >= g.gefangenBis; })
                 : art === 'dauer'   ? prismaZiel(z, t, werte)
                 : vordersterInReichweite(z, t, werte.reichweite);
      if (!ziel) {
        if (art === 'dauer') { t.ziel = null; t.hitze = 0; }
        continue;
      }
      t.abklingen = werte.takt;

      if (art === 'schuss') {
        melde(z, { art: 'schuss', turm: t.id, x: runde2(ziel.x), y: runde2(ziel.y) });
        triff(z, ziel, werte.schaden);
      } else if (art === 'kette') {
        blitze(z, t, ziel, werte);
      } else if (art === 'strahlen') {
        strahlen(z, t, werte);
      } else if (art === 'bombe') {
        konfettiBombe(z, t, ziel, werte);
      } else if (art === 'fern') {
        melde(z, { art: 'antenne', turm: t.id, x: runde2(ziel.x), y: runde2(ziel.y) });
        triff(z, ziel, werte.schaden);
      } else if (art === 'zurueck') {
        spuleZurueck(z, t, ziel, werte);
      } else if (art === 'dauer') {
        prismaStrahl(z, t, ziel, werte);
      } else if (art === 'fang') {
        ziel.gefangenBis = z.zeit + werte.dauer;
        melde(z, { art: 'blase', turm: t.id, x: runde2(ziel.x), y: runde2(ziel.y) });
      }
    }
  }

  /* Der Prisma-Strahl bleibt an seinem Ziel, solange es geht —
     denn je länger er denselben Glitchie trifft, desto heißer wird er */
  function prismaZiel(z, t, werte) {
    if (t.ziel !== null && t.ziel !== undefined) {
      const alt = z.glitchies.find(function (g) { return g.id === t.ziel; });
      if (alt && inReichweite(t, alt, werte.reichweite) && kannTreffen(t, alt)) return alt;
    }
    return vordersterInReichweite(z, t, werte.reichweite);
  }

  function prismaStrahl(z, t, ziel, werte) {
    t.hitze = ziel.id === t.ziel ? Math.min(K.PRISMA_MAX_HITZE, t.hitze + 1) : 0;
    t.ziel = ziel.id;
    melde(z, { art: 'prisma', turm: t.id, x: runde2(ziel.x), y: runde2(ziel.y), hitze: t.hitze });
    triff(z, ziel, werte.schaden * (1 + K.PRISMA_HITZE_JE * t.hitze));
  }

  /* Die Bombe platzt, wo der vorderste Glitchie gerade ist,
     und trifft alle in der Nähe. Erst einsammeln, dann treffen —
     ein Teiler, der dabei zerplatzt, soll nicht gleich mitgetroffen werden. */
  function konfettiBombe(z, t, ziel, werte) {
    const zx = ziel.x, zy = ziel.y;
    const r2 = werte.flaeche * werte.flaeche;
    const getroffen = z.glitchies.filter(function (g) { return kannTreffen(t, g) && abstand2(zx, zy, g.x, g.y) <= r2; });
    melde(z, { art: 'konfetti', turm: t.id, x: runde2(zx), y: runde2(zy) });
    for (const g of getroffen) triff(z, g, werte.schaden);
  }

  /* Ein Stück zurück auf dem Weg. Der Boss ist schwer: nur halb so weit. */
  function spuleZurueck(z, t, g, werte) {
    const daten = K.GLITCHIES[g.typ];
    g.s = Math.max(0, g.s - (daten.boss ? werte.zurueck / 2 : werte.zurueck));
    g.gespult++;
    const pos = K.punktAufWeg(z.wege[g.weg], g.s);
    g.x = pos.x;
    g.y = pos.y;
    melde(z, { art: 'spulen', turm: t.id, x: runde2(g.x), y: runde2(g.y) });
  }

  function blitze(z, t, erstes, werte) {
    const kette = [erstes];
    const sprung2 = KETTEN_SPRUNG * KETTEN_SPRUNG;
    while (kette.length < werte.ketten) {
      const letztes = kette[kette.length - 1];
      let naechstes = null, bestes = sprung2;
      for (const g of z.glitchies) {
        if (!kannTreffen(t, g) || kette.indexOf(g) !== -1) continue;
        const d = abstand2(letztes.x, letztes.y, g.x, g.y);
        if (d <= bestes) { naechstes = g; bestes = d; }
      }
      if (!naechstes) break;
      kette.push(naechstes);
    }
    melde(z, { art: 'blitz', turm: t.id, kette: kette.map(function (g) { return [runde2(g.x), runde2(g.y)]; }) });
    for (const g of kette) triff(z, g, werte.schaden);
  }

  function strahlen(z, t, werte) {
    const mx = t.x + 0.5, my = t.y + 0.5;
    const richtungen = STRAHLEN[t.drehung];
    const r = werte.reichweite;
    const getroffen = [];
    for (const g of z.glitchies) {
      if (!kannTreffen(t, g)) continue;
      const dx = g.x - mx, dy = g.y - my;
      for (const ri of richtungen) {
        const laengs = dx * ri[0] + dy * ri[1];
        if (laengs <= 0 || laengs > r) continue;
        const quer = Math.abs(dx * ri[1] - dy * ri[0]);
        if (quer < STRAHL_BREITE) { getroffen.push(g); break; }
      }
    }
    melde(z, { art: 'disco', turm: t.id, drehung: t.drehung });
    t.drehung = 1 - t.drehung;
    for (const g of getroffen) triff(z, g, werte.schaden);
  }

  /* ============================================================
     EIN SCHRITT
     ============================================================ */
  function rechne(z, dt) {
    if (z.status === 'gewonnen' || z.status === 'verloren') return;
    z.zeit += dt;

    if (z.status === 'aufbau') {
      // Alle (verbundenen) Kinder bereit? Dann sofort los — auch wenn
      // gerade jemand weggegangen ist, der als Einziger noch fehlte.
      if (alleBereit(z)) { starteWelle(z); return; }
      if (z.countdown !== null) {
        z.countdown -= dt;
        if (z.countdown <= 0) { z.countdown = 0; starteWelle(z); }
      }
      return;
    }

    spawne(z, dt);
    bewegeGlitchies(z, dt);
    if (z.herzen <= 0) { ende(z, false); return; }
    beleuchte(z);
    heile(z, dt);
    tuermeArbeiten(z, dt);
    z.glitchies = z.glitchies.filter(function (g) { return !g.fertig; });

    if (z.warteschlange.length === 0 && z.glitchies.length === 0) welleGeschafft(z);
  }

  function welleGeschafft(z) {
    const bonus = wellenBonus(z.welle);
    for (const s of z.spieler) s.energie += bonus;
    z.punkte += 50;
    melde(z, { art: 'geschafft', welle: z.welle, energie: bonus });
    // Jede Akku-Station (Goldmine) bringt ihrem Kind Energie (Gold)
    for (const t of z.tuerme) {
      if (K.TUERME[t.typ].art !== 'ertrag') continue;
      const besitzer = findeSpieler(z, t.besitzer);
      if (!besitzer) continue;
      const ertrag = K.TUERME[t.typ].stufen[t.stufe].ertrag;
      besitzer.energie += ertrag;
      melde(z, { art: 'ertrag', turm: t.id, spieler: besitzer.id, energie: ertrag });
    }
    // Nach der letzten Welle zählt der Pegel noch (fürs Merken), wird aber nicht mehr angesagt
    passePegelAn(z, z.welle < z.wellenGesamt);
    if (z.welle >= z.wellenGesamt) { ende(z, true); return; }
    z.status = 'aufbau';
    z.countdown = z.zusammen ? PAUSE_ZUSAMMEN : PAUSE_ALLEIN;
  }

  /* Locker geschafft (kein Herz verloren UND kein Glitchie weit
     gekommen) → heißer; viele Herzen verloren → kühler.
     Gemeldet wird nur, was man sieht — unter 0 bleibt es still. */
  function passePegelAn(z, melden) {
    const verloren = z.herzenBeiWellenStart - z.herzen;
    const vorher = sichtbarerPegel(z);
    if (verloren === 0 && z.weitester < PEGEL_LOCKER_BIS) z.pegel = Math.min(PEGEL_MAX, z.pegel + 1);
    else if (verloren >= PEGEL_RUNTER_AB) z.pegel = Math.max(PEGEL_MIN, z.pegel - (verloren >= PEGEL_STURZ_AB ? 2 : 1));
    z.pegelMax = Math.max(z.pegelMax, z.pegel);
    const nachher = sichtbarerPegel(z);
    if (melden && nachher !== vorher) melde(z, { art: 'pegel', pegel: nachher, hoch: nachher > vorher });
  }

  function sterneFuer(z, gewonnen) {
    if (!gewonnen) return 0;
    if (z.herzen >= 18) return 3;
    if (z.herzen >= 10) return 2;
    return 1;
  }

  function ende(z, gewonnen) {
    z.status = gewonnen ? 'gewonnen' : 'verloren';
    // Wer heiß gespielt hat, bekommt mehr Sieg-Bonus
    if (gewonnen) z.punkte += Math.round((250 + z.herzen * 25) * (1 + PEGEL_SIEG * z.pegelMax));
    z.ergebnis = {
      gewonnen: gewonnen,
      sterne: sterneFuer(z, gewonnen),
      punkte: z.punkte,
      welle: z.welle,
      wellen: z.wellenGesamt,
      herzen: z.herzen,
      pegel: sichtbarerPegel(z),
      pegelMax: z.pegelMax,
      entstoert: z.statistik.entstoert,
      karte: z.karteId,
      welt: z.welt,
      team: z.spieler.map(function (s) { return { name: s.name, avatar: s.avatar }; })
    };
    z.warteschlange = [];
    melde(z, { art: gewonnen ? 'gewonnen' : 'verloren' });
  }

  /* ============================================================
     WAS MAN ZUM MALEN BRAUCHT
     Genau dieses Objekt geht im Mehrspieler-Modus übers Netz.
     ============================================================ */
  function ansicht(z) {
    return {
      zeit: Math.round(z.zeit * 1000) / 1000,
      status: z.status,
      welle: z.welle,
      wellenGesamt: z.wellenGesamt,
      countdown: z.countdown === null ? null : Math.ceil(z.countdown),
      herzen: z.herzen,
      punkte: z.punkte,
      pegel: sichtbarerPegel(z),
      spieler: z.spieler.map(function (s) {
        return { id: s.id, name: s.name, avatar: s.avatar, farbe: s.farbe,
                 energie: s.energie, bereit: s.bereit, da: s.da };
      }),
      tuerme: z.tuerme.map(function (t) {
        return { id: t.id, typ: t.typ, stufe: t.stufe, x: t.x, y: t.y, besitzer: t.besitzer };
      }),
      glitchies: z.glitchies.map(function (g) {
        const v = { id: g.id, typ: g.typ, weg: g.weg, s: runde2(g.s),
                    hp: Math.max(0, Math.round(g.hp / g.hpMax * 100)),
                    langsam: z.zeit < g.langsamBis };
        // Nur was gerade zutrifft — so bleibt der Spielstand im Netz klein
        if (g.schild > 0) v.schild = g.schild;
        if (g.entdeckt) v.entdeckt = true;
        if (g.licht > 0) v.licht = true;
        if (z.zeit < g.gefangenBis) v.gefangen = true;
        return v;
      }),
      ergebnis: z.ergebnis
    };
  }

  function nimmEreignisse(z) {
    const liste = z.ereignisse;
    z.ereignisse = [];
    return liste;
  }

  /* Was kostet / bringt ein Turm gerade? (für die Knöpfe) */
  function verbesserungsKosten(turm) {
    const daten = K.TUERME[turm.typ];
    return turm.stufe >= daten.stufen.length - 1 ? null : daten.kosten[turm.stufe + 1];
  }

  function verkaufsWert(turm) {
    const daten = K.TUERME[turm.typ];
    let summe = 0;
    for (let i = 0; i <= turm.stufe; i++) summe += daten.kosten[i];
    return Math.floor(summe * VERKAUF_ANTEIL);
  }

  return Object.freeze({
    VERSION: VERSION,
    SCHRITT: SCHRITT,
    BEAT: BEAT,
    START_HERZEN: START_HERZEN,
    START_ENERGIE: START_ENERGIE,
    SCHENK_MENGE: SCHENK_MENGE,
    MAX_SPIELER: MAX_SPIELER,
    NAME_MAX: NAME_MAX,
    SIGNALE: Object.freeze(SIGNALE.slice()),
    PEGEL_MIN: PEGEL_MIN,
    PEGEL_MAX: PEGEL_MAX,
    PEGEL_HP: PEGEL_HP,
    PEGEL_RUNTER_AB: PEGEL_RUNTER_AB,
    wellenBonus: wellenBonus,
    neueRunde: neueRunde,
    befehl: befehl,
    setzeDa: setzeDa,
    rechne: rechne,
    ansicht: ansicht,
    nimmEreignisse: nimmEreignisse,
    verbesserungsKosten: verbesserungsKosten,
    verkaufsWert: verkaufsWert
  });
})(NEON_KARTEN);
