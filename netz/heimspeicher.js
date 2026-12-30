/* ============================================================
   HEIMSPEICHER — Profile, Punkte und Lernstand für alle Geräte.

   Jedes Tablet speichert weiter alles bei sich (localStorage) und
   spielt auch ohne Heimserver. Zusätzlich gleicht es sich hier ab:
   so sieht jedes Gerät im Haus alle Kinder und alle Bestenlisten,
   und jedes Kind kann auf jedem Gerät weitermachen.

   Gespeichert werden nur diese Schlüssel:
     profil.<id>          ein Profil (Name, Tierbild, PIN-Prüfwert)
     p.<id>.<irgendwas>   alles, was zu einem Profil gehört
     bestenliste.<spiel>  die besten Runden eines Spiels

   Wer gewinnt, wenn zwei Geräte denselben Schlüssel ändern? Wer zuletzt
   HIER ankommt. Dafür zählt der Server eine Versionsnummer hoch —
   falsch gehende Uhren auf den Tablets spielen so keine Rolle.
   Bestenlisten werden nie überschrieben, nur ergänzt (jede Runde hat
   eine eigene Nummer »nr«, doppelt geschickte zählen einmal).

   Wird ein Profil gelöscht, bleibt eine Lösch-Markierung (wert: null)
   eine Weile stehen, damit auch Geräte, die gerade aus waren, davon
   erfahren. Ein gelöschtes Profil kommt nie wieder zurück.

   Geschrieben wird wie bei der Ruhmeshalle: erst eine neue Datei, die
   dann die alte ersetzt — nie halb geschrieben.
   ============================================================ */

'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { sauber } = require('./raeume');

const PROFIL_MUSTER = /^profil\.(k[a-z0-9]{3,24})$/;
const DATEN_MUSTER = /^p\.(k[a-z0-9]{3,24})\.[a-z0-9.\-]{1,80}$/;
const SPIEL_MUSTER = /^[a-z0-9-]{1,30}$/;
const NR_MUSTER = /^[a-z0-9]{4,24}$/;
const MAX_WERT = 100 * 1024;              // ein Schlüssel: höchstens 100 KB
const MAX_GESAMT = 10 * 1024 * 1024;      // alles zusammen: höchstens 10 MB
const BESTEN_LAENGE = 10;
const LOESCH_TAGE = 60;                   // so lange bleiben Lösch-Markierungen stehen
const SCHREIB_PAUSE_MS = 1000;            // höchstens einmal pro Sekunde auf die Karte schreiben

function hat(objekt, schluessel) { return Object.prototype.hasOwnProperty.call(objekt, schluessel); }

function groesse(wert) {
  try { return Buffer.byteLength(JSON.stringify(wert), 'utf8'); } catch (e) { return Infinity; }
}

function neuerSpeicher() {
  return { kennung: crypto.randomBytes(6).toString('hex'), version: 0, grenze: 0, eintraege: {} };
}

/* Ein Profil so säubern, wie es alle Geräte sicher anzeigen können */
function sauberesProfil(id, p) {
  if (!p || typeof p !== 'object' || Array.isArray(p)) return null;
  const profil = {
    id: id,
    name: sauber(p.name, 12, ''),
    avatar: sauber(p.avatar, 8, '👤'),
    erstellt: sauber(p.erstellt, 12, '')
  };
  if (profil.name.length < 2) return null;
  if (typeof p.pinHash === 'string' && /^[a-z0-9]{4,32}$/.test(p.pinHash)) profil.pinHash = p.pinHash;
  else return null;      // ohne PIN-Prüfwert könnte sich niemand anmelden
  return profil;
}

/* Eine Runde für die Bestenliste — alles, was andere Geräte anzeigen, wird gesäubert */
function sauberEintrag(e) {
  if (!e || typeof e !== 'object') return null;
  if (typeof e.nr !== 'string' || !NR_MUSTER.test(e.nr)) return null;
  const punkte = Math.round(Number(e.punkte));
  if (!Number.isFinite(punkte) || punkte < 0 || punkte > 1e7) return null;
  const eintrag = {
    nr: e.nr,
    name: sauber(e.name, 12, 'Gast'),
    avatar: sauber(e.avatar, 4, '👤'),
    punkte: punkte,
    datum: sauber(e.datum, 12, '')
  };
  if (e.zusatz !== undefined && e.zusatz !== null) eintrag.zusatz = sauber(e.zusatz, 20, '');
  return eintrag;
}

function oeffne(ordner, optionen) {
  const jetzt = (optionen && optionen.jetzt) || Date.now;
  const datei = path.join(ordner, 'heimspeicher.json');
  let daten = neuerSpeicher();
  let schreibUhr = null;

  try {
    fs.mkdirSync(ordner, { recursive: true });
  } catch (e) { /* gibt es schon, oder wir dürfen nicht — dann merken wir es beim Schreiben */ }
  try {
    const gelesen = JSON.parse(fs.readFileSync(datei, 'utf8'));
    if (gelesen && typeof gelesen === 'object' && typeof gelesen.kennung === 'string' &&
        Number.isInteger(gelesen.version) && gelesen.eintraege && typeof gelesen.eintraege === 'object') {
      daten = gelesen;
      if (!Number.isInteger(daten.grenze)) daten.grenze = 0;
    } else {
      throw new Error('unbekanntes Format');
    }
  } catch (e) {
    if (e.code !== 'ENOENT') {
      // Kaputt? Zur Seite legen, damit nichts verloren geht, und neu anfangen.
      try { fs.copyFileSync(datei, path.join(ordner, 'heimspeicher.kaputt.json')); } catch (x) { /* egal */ }
      console.error('Heimspeicher war nicht lesbar und beginnt neu:', e.message);
    }
  }

  let gesamt = groesse(daten.eintraege);

  function schreibeJetzt() {
    if (schreibUhr) { clearTimeout(schreibUhr); schreibUhr = null; }
    const neu = datei + '.neu';
    try {
      fs.writeFileSync(neu, JSON.stringify(daten));
      fs.renameSync(neu, datei);
    } catch (e) {
      console.error('Heimspeicher konnte nicht gespeichert werden:', e.message);
    }
  }

  function schreibeBald() {
    if (schreibUhr) return;
    schreibUhr = setTimeout(schreibeJetzt, SCHREIB_PAUSE_MS);
    if (schreibUhr.unref) schreibUhr.unref();
  }

  function setze(schluessel, wert) {
    const alt = hat(daten.eintraege, schluessel) ? daten.eintraege[schluessel] : null;
    const neuGross = groesse(wert) + schluessel.length + 40;
    const altGross = alt ? groesse(alt.wert) + schluessel.length + 40 : 0;
    if (gesamt - altGross + neuGross > MAX_GESAMT) return false;
    daten.version++;
    daten.eintraege[schluessel] = { wert: wert, version: daten.version, zeit: jetzt() };
    gesamt += neuGross - altGross;
    return true;
  }

  function geloescht(id) {
    const e = daten.eintraege['profil.' + id];
    return !!e && e.wert === null;
  }

  /* Alte Lösch-Markierungen wegräumen. Wer danach mit einem älteren
     Stand kommt, bekommt einmal alles neu (voll). */
  function raeumeAuf() {
    const frist = jetzt() - LOESCH_TAGE * 24 * 3600 * 1000;
    for (const k of Object.keys(daten.eintraege)) {
      const e = daten.eintraege[k];
      if (e.wert === null && e.zeit < frist && !PROFIL_MUSTER.test(k)) {
        daten.grenze = Math.max(daten.grenze, e.version);
        delete daten.eintraege[k];
      }
    }
  }

  /* Was hat sich seit »seit« geändert? Mit voll: alles, was es gibt. */
  function stand(seit, kennung) {
    const fremd = typeof kennung === 'string' && kennung !== daten.kennung;
    const ab = Number.isInteger(seit) && seit >= 0 && !fremd ? seit : 0;
    const voll = ab < daten.grenze || ab > daten.version || ab === 0;
    const aenderungen = {};
    for (const k of Object.keys(daten.eintraege)) {
      const e = daten.eintraege[k];
      if (voll ? e.wert !== null || PROFIL_MUSTER.test(k) : e.version > ab) aenderungen[k] = e.wert;
    }
    return { an: true, kennung: daten.kennung, version: daten.version, voll: voll, aenderungen: aenderungen };
  }

  /* Ein Gerät meldet sich: es schickt seine Änderungen und bekommt alles
     Neue zurück. anfrage = { kennung, seit, aenderungen: {schluessel: wert|null},
     besten: [{spiel, eintrag}] } */
  function abgleich(anfrage) {
    if (!anfrage || typeof anfrage !== 'object' || Array.isArray(anfrage)) return { fehler: 'Unbekannte Anfrage.' };
    let abgelehnt = 0, geaendert = false;

    const aenderungen = anfrage.aenderungen && typeof anfrage.aenderungen === 'object' && !Array.isArray(anfrage.aenderungen)
      ? anfrage.aenderungen : {};
    for (const schluessel of Object.keys(aenderungen)) {
      const wert = aenderungen[schluessel];
      const profil = PROFIL_MUSTER.exec(schluessel);
      const zuProfil = DATEN_MUSTER.exec(schluessel);
      if (!profil && !zuProfil) { abgelehnt++; continue; }
      const id = profil ? profil[1] : zuProfil[1];
      if (geloescht(id)) { abgelehnt++; continue; }        // ein gelöschtes Profil kommt nie zurück
      if (wert !== null && groesse(wert) > MAX_WERT) { abgelehnt++; continue; }

      if (profil) {
        if (wert === null) {
          // Profil löschen — und alles, was dazugehört, auf allen Geräten
          setze(schluessel, null);
          for (const k of Object.keys(daten.eintraege)) {
            if (k.indexOf('p.' + id + '.') === 0 && daten.eintraege[k].wert !== null) setze(k, null);
          }
          geaendert = true;
          continue;
        }
        const sauberes = sauberesProfil(id, wert);
        if (!sauberes) { abgelehnt++; continue; }
        if (setze(schluessel, sauberes)) geaendert = true; else abgelehnt++;
        continue;
      }
      if (wert === null && !hat(daten.eintraege, schluessel)) continue;
      if (setze(schluessel, wert)) geaendert = true; else abgelehnt++;
    }

    const besten = Array.isArray(anfrage.besten) ? anfrage.besten.slice(0, 50) : [];
    for (const b of besten) {
      const eintrag = b && SPIEL_MUSTER.test(String(b.spiel)) ? sauberEintrag(b.eintrag) : null;
      if (!eintrag) { abgelehnt++; continue; }
      const schluessel = 'bestenliste.' + b.spiel;
      const liste = hat(daten.eintraege, schluessel) && Array.isArray(daten.eintraege[schluessel].wert)
        ? daten.eintraege[schluessel].wert.slice() : [];
      if (liste.some(function (e) { return e.nr === eintrag.nr; })) continue;   // schon da
      liste.push(eintrag);
      // Bei gleichen Punkten bleibt, wer zuerst da war, vorne
      liste.sort(function (a, c) { return c.punkte - a.punkte; });
      if (setze(schluessel, liste.slice(0, BESTEN_LAENGE))) geaendert = true;
    }

    if (geaendert) {
      raeumeAuf();
      schreibeBald();
    }
    const antwort = stand(anfrage.seit, anfrage.kennung);
    antwort.abgelehnt = abgelehnt;
    return antwort;
  }

  return {
    abgleich: abgleich,
    stand: stand,
    schreibeJetzt: schreibeJetzt,
    datei: datei,
    kennung: function () { return daten.kennung; }
  };
}

module.exports = { oeffne, MAX_WERT, BESTEN_LAENGE, LOESCH_TAGE };
