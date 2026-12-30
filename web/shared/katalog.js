/* ============================================================
   KATALOG — was es auf der Plattform alles gibt.

   Jeder Eintrag wird auf der Startseite zu einer Kachel.
   Neues Spiel dazubauen? Einfach hier einen Eintrag ergänzen.
   ============================================================ */

const KATEGORIEN = [
  { id: 'spiele', titel: 'Spiele',  symbol: '🎮' },
  { id: 'quiz',   titel: 'Quiz',    symbol: '🧠' },
  { id: 'schule', titel: 'Schule',  symbol: '📚' },
  { id: 'konzentration', titel: 'Konzentration', symbol: '🧩' }
];

const KATALOG = [

  /* ---------------- SPIELE ---------------- */
  {
    id: 'nikolaus',
    kategorie: 'spiele',
    symbol: '🎅',
    titel: 'Nikolaus vs. Mutanten-Minions',
    beschreibung: 'Wirf Schokolade auf die Minions, sammle Süßes und klettere im letzten Level den Turm hinauf. 5 Level.',
    pfad: 'spiele/nikolaus/index.html',
    punkte: 'spiel'          // Bestwert kommt aus dem Profil
  },
  {
    id: 'nicecraft',
    kategorie: 'spiele',
    symbol: '⛏️',
    titel: 'NiceCraft',
    beschreibung: 'Eine 3D-Welt zum Herumlaufen und Bauen. Mit Maus umschauen, mit WASD gehen.',
    pfad: 'spiele/nicecraft/index.html',
    punkte: 'keine'
  },
  {
    id: 'neon-waechter',      // heißt intern weiter so — sonst wären Bestwerte und Ruhmeshalle weg
    kategorie: 'spiele',
    symbol: '🛡️',
    titel: 'Tower Defence',
    beschreibung: 'Baue Türme an den Weg und halte alle auf, bevor sie ans Ziel kommen — in zwei Welten: 💠 Neon-Wächter (Glitchies in der Neon-Stadt) oder 🏰 Burg-Wächter (Rabauken wollen den Kronschatz). Allein oder mit bis zu 4 Kindern an verschiedenen Geräten. Je 11 Türme und 10 Wesen, 31 Karten von leicht bis meister (15 Wellen!), nichts Gruseliges.',
    pfad: 'spiele/neon-waechter/index.html',
    punkte: 'spiel',
    alter: '8–12 Jahre',
    mehrspieler: '1–4'       // im Heimnetz an mehreren Geräten zusammen
  },
  {
    id: 'himmelsinseln',
    kategorie: 'spiele',
    symbol: '🧭',
    titel: 'Himmelsinseln',
    beschreibung: 'Ein Abenteuer über den Wolken: Löst Rätsel, helft den Leuten auf den Inseln, haltet zusammen gegen die Sturmwesen und holt die Splitter des Himmelskompasses zurück. Sechs Inselreiche und acht Helden mit eigenen Fähigkeiten; Stufe, Gold und Schätze bleiben dir. Allein oder mit bis zu 4 Kindern an verschiedenen Geräten.',
    pfad: 'spiele/himmelsinseln/index.html',
    punkte: 'held',          // zeigt den gespeicherten Helden
    splitter: 6,             // so viele Level gibt es
    alter: '8–14 Jahre',
    mehrspieler: '1–4'
  },

  /* ---------------- QUIZ ---------------- */
  {
    id: 'rettet-die-iss',
    kategorie: 'quiz',
    symbol: '🚀',
    titel: 'Rettet die ISS!',
    beschreibung: 'Suche den Raumanzug und verteidige die Raumstation. Für 1 oder 2 Spieler, mit Rätseln zum Nachschub.',
    pfad: 'quiz/rettet-die-iss/index.html',
    punkte: 'quiz'           // hat seine eigene Bestenliste
  },

  /* ---------------- SCHULE ---------------- */
  {
    id: 'mathe-klasse3',
    kategorie: 'schule',
    symbol: '🔢',
    titel: 'Mathe — 3. Klasse',
    beschreibung: 'Für 8-Jährige: Plus und Minus bis 1000 im Kopf und schriftlich, das kleine Einmaleins, Teilen mit Rest, Sachaufgaben, Geld, Zeit, Längen und Gewichte.',
    pfad: 'schule/mathe/index.html#klasse3',
    punkte: 'schule',
    fach: 'mathe',
    klasse: 'klasse3'
  },
  {
    id: 'mathe-klasse5',
    kategorie: 'schule',
    symbol: '📐',
    titel: 'Mathe — 5. Klasse',
    beschreibung: 'Für 10-Jährige: große Zahlen, schriftlich multiplizieren und dividieren mit Rechenweg, Klammern und Rechenregeln, Brüche, Dezimalzahlen, Einheiten und Geometrie.',
    pfad: 'schule/mathe/index.html#klasse5',
    punkte: 'schule',
    fach: 'mathe',
    klasse: 'klasse5'
  },
  {
    id: 'englisch-klasse5',
    kategorie: 'schule',
    symbol: '🇬🇧',
    titel: 'Englisch — 5. Klasse',
    beschreibung: 'Für 10-Jährige: fast 500 Vokabeln zu den Themes von Camden Town — üben, Vokabeltest schreiben und mit der Lernbox wiederholen.',
    pfad: 'schule/englisch/index.html#klasse5',
    punkte: 'schule',
    fach: 'englisch',
    klasse: 'klasse5'
  },

  /* ---------------- KONZENTRATION ----------------
     Alle vier Kacheln führen auf dieselbe Seite, jede in ihre Gruppe.
     uebungen: welche Übungen zur Gruppe gehören (für die Stufe auf der Kachel)
     alter: für welches Alter die Übungen der Gruppe gedacht sind */
  {
    id: 'konz-gedaechtnis',
    kategorie: 'konzentration',
    symbol: '🧠',
    titel: 'Gedächtnis',
    beschreibung: 'Merkfolge und Gitter merken: Figuren kurz ansehen und in der richtigen Reihenfolge oder am richtigen Platz wiedergeben.',
    pfad: 'konzentration/index.html#gedaechtnis',
    punkte: 'konzentration',
    alter: '8–12 Jahre',
    uebungen: ['merkfolge', 'gitter']
  },
  {
    id: 'konz-muster',
    kategorie: 'konzentration',
    symbol: '➡️',
    titel: 'Muster',
    beschreibung: 'Reihen fortsetzen und das fehlende Feld im 3×3-Quadrat finden: Farbe, Form, Größe, Drehung und Anzahl folgen einer Regel.',
    pfad: 'konzentration/index.html#muster',
    punkte: 'konzentration',
    alter: '8–12 Jahre',
    uebungen: ['reihe', 'matrix']
  },
  {
    id: 'konz-formen',
    kategorie: 'konzentration',
    symbol: '🔷',
    titel: 'Formen',
    beschreibung: 'Was passt nicht? Ecken, rechte Winkel und Symmetrie erkennen — und Spiegeln von Drehen unterscheiden.',
    pfad: 'konzentration/index.html#formen',
    punkte: 'konzentration',
    alter: '8–12 Jahre',
    uebungen: ['ausreisser', 'spiegeln']
  },
  {
    id: 'konz-memory',
    kategorie: 'konzentration',
    symbol: '🃏',
    titel: 'Lern-Memory',
    beschreibung: 'Paare finden: Form und Name, Form und Eigenschaft oder englisches und deutsches Wort.',
    pfad: 'konzentration/index.html#memory',
    punkte: 'konzentration',
    alter: '8–12 Jahre',
    uebungen: ['memory']
  },
  {
    id: 'konz-aufmerksamkeit',
    kategorie: 'konzentration',
    symbol: '🔍',
    titel: 'Aufmerksamkeit',
    beschreibung: 'Suchbild und Fehlerbild (8–10), Linien verfolgen (8–12), Zahlentabelle (9–12) und Pfeil oder Wort (10–12): genau hinsehen und dranbleiben.',
    pfad: 'konzentration/index.html#aufmerksamkeit',
    punkte: 'konzentration',
    alter: '8–12 Jahre',
    uebungen: ['suchbild', 'fehlerbild', 'linien', 'zahlentabelle', 'pfeilwort']
  }
];

function katalogFuer(kategorie) {
  return KATALOG.filter(function (e) { return e.kategorie === kategorie; });
}

/* ---------- Was steht klein unten auf der Kachel? ----------
   Braucht speicher.js (und für 'schule' auch aufgaben.js-Wissen,
   deshalb lesen wir hier nur die gespeicherten Noten). */
function kachelInfo(eintrag) {
  if (eintrag.punkte === 'spiel') {
    const best = holeBestwert(eintrag.id);
    return best > 0 ? '🏅 Dein Bestwert: ' + best + ' Punkte' : 'Noch nicht gespielt';
  }

  if (eintrag.punkte === 'held') {
    const profil = aktivesProfil();
    const held = profil ? leseSpeicher('p.' + profil.id + '.' + eintrag.id + '.held', null) : null;
    if (!held) return 'Noch nicht gespielt';
    return '🧭 Stufe ' + (Math.floor(Number(held.stufe)) || 1) + ' · ' + Object.keys(held.level || {}).length +
           ' von ' + eintrag.splitter + ' Splittern';
  }

  if (eintrag.punkte === 'quiz') {
    const liste = holeQuizBestenliste();
    if (liste.length === 0) return 'Noch nicht gespielt';
    return '🏅 Beste Runde: ' + liste[0].punkte + ' Punkte (' + liste[0].name + ')';
  }

  if (eintrag.punkte === 'schule') {
    const noten = besteNotenDerKlasse(eintrag.fach, eintrag.klasse);
    if (noten.length === 0) return 'Noch kein Test geschrieben';
    const schnitt = noten.reduce(function (a, b) { return a + b; }, 0) / noten.length;
    return '📝 ' + noten.length + ' Lektion' + (noten.length === 1 ? '' : 'en') +
           ' getestet · Schnitt: Note ' + (Math.round(schnitt * 10) / 10).toString().replace('.', ',');
  }

  if (eintrag.punkte === 'konzentration') {
    const s = hoechsteKonzentrationsStufe(eintrag.uebungen);
    if (s.runden === 0) return 'Noch nicht geübt';
    return '🧩 Höchste Stufe: ' + s.hoechsteStufe + ' · ' + s.runden + ' Runde' + (s.runden === 1 ? '' : 'n');
  }

  return '';
}

/* Beste Noten aller Lektionen einer Klassenstufe (für die Kachel).
   Die Lektions-Namen kennt nur das jeweilige Fach — wir schauen deshalb
   direkt im Speicher nach, was schon da ist. Die Lernbox liegt unter
   einem anderen Schlüssel und stört hier nicht. */
function besteNotenDerKlasse(fach, klasse) {
  const profil = aktivesProfil();
  if (!profil) return [];
  const noten = [];
  try {
    const anfang = PRAEFIX + 'p.' + profil.id + '.schule.' + fach + '.' + klasse + '.';
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || k.indexOf(anfang) !== 0) continue;
      const wert = JSON.parse(localStorage.getItem(k));
      if (wert && wert.besteNote) noten.push(wert.besteNote);
    }
  } catch (e) { /* egal */ }
  return noten;
}
