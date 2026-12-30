/* ============================================================
   SPEICHER — alles, was sich die Plattform merkt.

   Gespeichert wird immer zuerst direkt im Browser (localStorage) —
   so läuft alles auch ganz ohne Server. Ist der Heimserver da, gleicht
   heimspeicher.js Profile, Punkte, Bestenlisten und Lernstand im
   Hintergrund mit allen Geräten im Haus ab. Dafür ruft dieser Speicher
   zwei kleine Haken auf (heimspeicherGeaendert, heimspeicherBestenEintrag),
   wenn es sie gibt. Ohne heimspeicher.js bleibt alles auf dem Gerät.
   ============================================================ */

/* Alle unsere Schlüssel fangen mit "plattform." an, damit wir dem
   Quiz nicht in die Bestenliste pfuschen. */
const PRAEFIX = 'plattform.';

/* Wie viele Namen stehen auf einer Bestenliste? */
const BESTENLISTE_LAENGE = 5;

/* Wie viele Testergebnisse pro Lektion behalten wir? */
const TEST_VERLAUF_LAENGE = 10;

/* ---------- Die zwei Grundbefehle: lesen und schreiben ----------
   Beide sind absichtlich "unzerbrechlich": Wenn der Browser das
   Speichern verbietet (privates Fenster), läuft alles trotzdem
   weiter — nur eben ohne sich etwas zu merken. */

function leseSpeicher(schluessel, standard) {
  try {
    const roh = localStorage.getItem(PRAEFIX + schluessel);
    if (roh === null) return standard;
    const wert = JSON.parse(roh);
    return wert === null ? standard : wert;
  } catch (e) {
    return standard;
  }
}

function schreibeSpeicher(schluessel, wert) {
  try {
    localStorage.setItem(PRAEFIX + schluessel, JSON.stringify(wert));
  } catch (e) {
    return false;
  }
  if (typeof heimspeicherGeaendert === 'function') heimspeicherGeaendert(schluessel, wert);
  return true;
}

function loescheSpeicher(schluessel) {
  try {
    localStorage.removeItem(PRAEFIX + schluessel);
  } catch (e) { /* egal */ }
  if (typeof heimspeicherGeaendert === 'function') heimspeicherGeaendert(schluessel, null);
}

/* Alles zu einem Profil wegräumen (wenn ein Profil gelöscht wird).
   Den Heimserver muss man nicht einzeln fragen: wird dort das Profil
   gelöscht, räumt er alles dazu selbst weg — auf allen Geräten. */
function loescheProfilDaten(profilId) {
  try {
    const anfang = PRAEFIX + 'p.' + profilId + '.';
    const weg = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.indexOf(anfang) === 0) weg.push(k);
    }
    for (const k of weg) localStorage.removeItem(k);
  } catch (e) { /* egal */ }
}

/* ---------- Der heutige Tag als kurzer Text (z. B. "2.9.2026") ---------- */
function heute() {
  const d = new Date();
  return d.getDate() + '.' + (d.getMonth() + 1) + '.' + d.getFullYear();
}

/* ============================================================
   PUNKTE FÜR SPIELE
   ============================================================ */

function spielSchluessel(profilId, spielId) {
  return 'p.' + profilId + '.spiele.' + spielId;
}

/* Nach jedem Spiel aufrufen. Ohne angemeldetes Profil (Gast) wird
   nur die Geräte-Bestenliste gefüttert, sonst nichts. */
function speichereErgebnis(spielId, punkte) {
  punkte = Math.max(0, Math.round(punkte || 0));
  const profil = typeof aktivesProfil === 'function' ? aktivesProfil() : null;

  if (profil) {
    const alt = leseSpeicher(spielSchluessel(profil.id, spielId), null) || {
      bestwert: 0, zuletzt: 0, anzahl: 0
    };
    alt.anzahl = (alt.anzahl || 0) + 1;
    alt.zuletzt = punkte;
    if (punkte > (alt.bestwert || 0)) alt.bestwert = punkte;
    alt.datum = heute();
    schreibeSpeicher(spielSchluessel(profil.id, spielId), alt);
  }

  merkeInBestenliste(spielId, profil ? profil.name : 'Gast', punkte,
                     profil ? profil.avatar : '👤');
  return punkte;
}

function holeBestwert(spielId, profilId) {
  if (profilId === undefined) {
    const profil = typeof aktivesProfil === 'function' ? aktivesProfil() : null;
    if (!profil) return 0;
    profilId = profil.id;
  }
  const eintrag = leseSpeicher(spielSchluessel(profilId, spielId), null);
  return eintrag ? (eintrag.bestwert || 0) : 0;
}

/* ---------- Bestenliste: für alle Geräte im Haus ----------
   Mit Heimserver sehen alle Geräte dieselbe Liste; jede Runde bekommt
   dafür eine eigene Nummer (nr), damit sie nie doppelt zählt. */

function holeBestenliste(spielId) {
  const liste = leseSpeicher('bestenliste.' + spielId, []);
  return Array.isArray(liste) ? liste.slice(0, BESTENLISTE_LAENGE) : [];
}

/* zusatz: eine kurze Angabe, die mit angezeigt wird (z. B. die Stufe im Quiz) */
function merkeInBestenliste(spielId, name, punkte, avatar, zusatz) {
  const eintrag = { nr: rundenNummer(), name: name, punkte: punkte, avatar: avatar || '👤', datum: heute() };
  if (zusatz !== undefined && zusatz !== null) eintrag.zusatz = String(zusatz);
  const liste = leseSpeicher('bestenliste.' + spielId, []);
  const neu = (Array.isArray(liste) ? liste : []).concat([eintrag]);
  neu.sort(function (a, b) { return b.punkte - a.punkte; });
  schreibeSpeicher('bestenliste.' + spielId, neu.slice(0, BESTENLISTE_LAENGE));
  if (typeof heimspeicherBestenEintrag === 'function') heimspeicherBestenEintrag(spielId, eintrag);
  return eintrag;
}

function rundenNummer() {
  return Date.now().toString(36) + Math.floor(Math.random() * 1679616).toString(36);
}

/* ============================================================
   FORTSCHRITT IN DER SCHULE
   ============================================================ */

/* Der Schlüssel enthält das Fach, damit Mathe und Englisch sich
   nicht in die Quere kommen:
     p.<profil>.schule.<fach>.<klasse>.<lektion>
   Für 'mathe' kommt genau der alte Schlüssel heraus — alte
   Noten bleiben also erhalten. */
function schulSchluessel(profilId, fach, klasse, lektion) {
  return 'p.' + profilId + '.schule.' + fach + '.' + klasse + '.' + lektion;
}

function leerFortschritt() {
  return {
    training: { gesamt: 0, richtig: 0, besteSerie: 0 },
    tests: [],
    besteNote: null
  };
}

function holeSchulFortschritt(fach, klasse, lektion, profilId) {
  if (profilId === undefined) {
    const profil = typeof aktivesProfil === 'function' ? aktivesProfil() : null;
    if (!profil) return leerFortschritt();
    profilId = profil.id;
  }
  const gespeichert = leseSpeicher(schulSchluessel(profilId, fach, klasse, lektion), null);
  if (!gespeichert) return leerFortschritt();
  // Fehlende Felder auffüllen, falls das Format mal wächst
  const f = leerFortschritt();
  if (gespeichert.training) Object.assign(f.training, gespeichert.training);
  if (Array.isArray(gespeichert.tests)) f.tests = gespeichert.tests;
  if (gespeichert.besteNote) f.besteNote = gespeichert.besteNote;
  return f;
}

/* Nach jeder Trainingsaufgabe: war sie richtig, und wie lang ist die Serie? */
function speichereTraining(fach, klasse, lektion, warRichtig, serie) {
  const profil = typeof aktivesProfil === 'function' ? aktivesProfil() : null;
  if (!profil) return null;

  const f = holeSchulFortschritt(fach, klasse, lektion, profil.id);
  f.training.gesamt += 1;
  if (warRichtig) f.training.richtig += 1;
  if ((serie || 0) > f.training.besteSerie) f.training.besteSerie = serie;
  schreibeSpeicher(schulSchluessel(profil.id, fach, klasse, lektion), f);
  return f;
}

/* Nach einem fertigen Test: {richtig, gesamt, note, dauerSek} */
function speichereTest(fach, klasse, lektion, ergebnis) {
  const profil = typeof aktivesProfil === 'function' ? aktivesProfil() : null;
  if (!profil) return null;

  const f = holeSchulFortschritt(fach, klasse, lektion, profil.id);
  f.tests.unshift({
    datum: heute(),
    richtig: ergebnis.richtig,
    gesamt: ergebnis.gesamt,
    note: ergebnis.note,
    dauerSek: Math.round(ergebnis.dauerSek || 0)
  });
  f.tests = f.tests.slice(0, TEST_VERLAUF_LAENGE);
  if (f.besteNote === null || ergebnis.note < f.besteNote) f.besteNote = ergebnis.note;
  schreibeSpeicher(schulSchluessel(profil.id, fach, klasse, lektion), f);
  return f;
}

/* ============================================================
   DIE LERNBOX (Karteikasten, bisher nur Englisch)

   Für jedes Wort merken wir uns, in welchem Fach es liegt und
   wann es wieder dran ist. Das steht bewusst unter einem
   EIGENEN Schlüssel — sonst würde die Notensuche auf der
   Startseite darüber stolpern.
     p.<profil>.schule.<fach>.lernbox.<klasse>.<lektion>
   ============================================================ */

function lernboxSchluessel(profilId, fach, klasse, lektion) {
  return 'p.' + profilId + '.schule.' + fach + '.lernbox.' + klasse + '.' + lektion;
}

function leereLernbox() {
  return { woerter: {} };
}

function holeLernbox(fach, klasse, lektion, profilId) {
  if (profilId === undefined) {
    const profil = typeof aktivesProfil === 'function' ? aktivesProfil() : null;
    if (!profil) return leereLernbox();
    profilId = profil.id;
  }
  const gespeichert = leseSpeicher(lernboxSchluessel(profilId, fach, klasse, lektion), null);
  if (!gespeichert || typeof gespeichert.woerter !== 'object' || !gespeichert.woerter) {
    return leereLernbox();
  }
  return { woerter: gespeichert.woerter };
}

/* Ein einzelnes Wort in der Lernbox weiterschieben.
   stand = { stufe, faellig, richtig, falsch } */
function speichereLernboxStand(fach, klasse, lektion, wortId, stand) {
  const profil = typeof aktivesProfil === 'function' ? aktivesProfil() : null;
  if (!profil) return null;

  const kasten = holeLernbox(fach, klasse, lektion, profil.id);
  kasten.woerter[wortId] = stand;
  schreibeSpeicher(lernboxSchluessel(profil.id, fach, klasse, lektion), kasten);
  return kasten;
}

/* ============================================================
   KONZENTRATION — Stufen statt Noten

   Für jede Übung (Merkfolge, Gitter, Reihe …) merken wir uns,
   auf welcher Stufe (1 bis 8) das Kind gerade übt, welche Stufe
   es schon einmal geschafft hat und wie viele Runden es war.
     p.<profil>.konzentration.<uebung>
   ============================================================ */

function konzentrationSchluessel(profilId, uebungId) {
  return 'p.' + profilId + '.konzentration.' + uebungId;
}

function leererKonzentrationsStand() {
  return {
    stufe: 1,
    hoechsteStufe: 1,
    aufgaben: 0,
    richtig: 0,
    runden: 0,
    zuletzt: null,
    letzteRunde: null
  };
}

function holeKonzentration(uebungId, profilId) {
  if (profilId === undefined) {
    const profil = typeof aktivesProfil === 'function' ? aktivesProfil() : null;
    if (!profil) return leererKonzentrationsStand();
    profilId = profil.id;
  }
  const gespeichert = leseSpeicher(konzentrationSchluessel(profilId, uebungId), null);
  const stand = leererKonzentrationsStand();
  if (gespeichert && typeof gespeichert === 'object') Object.assign(stand, gespeichert);
  return stand;
}

/* Nach jeder Aufgabe: auf welcher Stufe geht es weiter, und war sie richtig?
   Die höchste Stufe steigt nur, wenn auf dieser Stufe etwas geklappt hat. */
function speichereKonzentrationsAufgabe(uebungId, stufe, warRichtig, stufeGeloest) {
  const profil = typeof aktivesProfil === 'function' ? aktivesProfil() : null;
  if (!profil) return null;

  const s = holeKonzentration(uebungId, profil.id);
  s.aufgaben += 1;
  if (warRichtig) {
    s.richtig += 1;
    const geloest = stufeGeloest || stufe;
    if (geloest > s.hoechsteStufe) s.hoechsteStufe = geloest;
  }
  s.stufe = stufe;
  schreibeSpeicher(konzentrationSchluessel(profil.id, uebungId), s);
  return s;
}

/* Nach einer fertigen Runde: {stufe, richtig, gesamt, dauerSek, mitUhr} */
function speichereKonzentrationsRunde(uebungId, runde) {
  const profil = typeof aktivesProfil === 'function' ? aktivesProfil() : null;
  if (!profil) return null;

  const s = holeKonzentration(uebungId, profil.id);
  s.runden += 1;
  s.zuletzt = heute();
  if (runde.stufe) s.stufe = runde.stufe;
  s.letzteRunde = {
    datum: heute(),
    stufe: runde.stufe,
    richtig: runde.richtig,
    gesamt: runde.gesamt,
    dauerSek: Math.round(runde.dauerSek || 0),
    mitUhr: !!runde.mitUhr
  };
  schreibeSpeicher(konzentrationSchluessel(profil.id, uebungId), s);
  return s;
}

/* Wie alt ist das Kind? Damit zeigt die Seite die passenden Übungen.
   null = noch nicht gewählt bzw. „alle zeigen“. */
function holeKonzentrationsAlter() {
  const profil = typeof aktivesProfil === 'function' ? aktivesProfil() : null;
  if (!profil) return null;
  const jahre = leseSpeicher('p.' + profil.id + '.konzentrationsalter', null);
  return Number.isInteger(jahre) && jahre >= 8 && jahre <= 12 ? jahre : null;
}

function speichereKonzentrationsAlter(jahre) {
  const profil = typeof aktivesProfil === 'function' ? aktivesProfil() : null;
  if (!profil) return false;
  const schluessel = 'p.' + profil.id + '.konzentrationsalter';
  if (jahre === null) { loescheSpeicher(schluessel); return true; }
  return schreibeSpeicher(schluessel, jahre);
}

/* Für die Kachel: höchste Stufe und Runden über mehrere Übungen */
function hoechsteKonzentrationsStufe(uebungIds) {
  let hoechste = 1;
  let runden = 0;
  for (const id of uebungIds || []) {
    const s = holeKonzentration(id);
    if (s.hoechsteStufe > hoechste) hoechste = s.hoechsteStufe;
    runden += s.runden || 0;
  }
  return { hoechsteStufe: hoechste, runden: runden };
}

/* ============================================================
   DAS QUIZ HAT SEINE EIGENE BESTENLISTE (die lassen wir in Ruhe)
   Wir lesen sie nur, um sie auf der Kachel anzuzeigen.
   ============================================================ */

function holeQuizBestenliste() {
  try {
    const liste = JSON.parse(localStorage.getItem('weltraum-quiz-bestenliste'));
    return Array.isArray(liste) ? liste : [];
  } catch (e) {
    return [];
  }
}
