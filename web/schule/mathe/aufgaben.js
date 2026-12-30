/* ============================================================
   MATHE — der Kern: Aufgaben prüfen.
   Noten, Zufall und Lob kommen aus shared/schule.js.

   Die Aufgaben selbst stehen in aufgaben-klasse3.js und
   aufgaben-klasse5.js. Eine Aufgabe sieht immer so aus:

     {
       frage:    '347 + 285 = ?',       // was dasteht
       antwort:  '632',                 // was rauskommen soll
       eingabe:  'zahl',                // wie getippt wird
       einheit:  '€',                   // steht hinter dem Feld (oder nichts)
       hilfe:    'Rechne erst 347 + 200 …'   // Tipp nach einem Fehler
     }

   Eingabe-Arten:
     'zahl'  — eine Zahl (Komma erlaubt: 3,5)
     'text'  — ein Wort
     'rest'  — zwei Felder: Ergebnis und Rest
     'bruch' — ein Bruch wie 3/4
   ============================================================ */

/* ---------- Kleine Helfer ----------
   zufall(), zufallsElement() und mischen() stehen in shared/schule.js. */

/* Eine Zahl deutsch schreiben: 3.5 -> "3,5", 1234 -> "1234" */
function deutsch(zahl) {
  return String(zahl).replace('.', ',');
}

/* Eine Zahl mit Tausenderpunkten: 1234567 -> "1.234.567" */
function mitPunkten(zahl) {
  return String(zahl).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/* Größter gemeinsamer Teiler — fürs Kürzen von Brüchen */
function ggt(a, b) {
  a = Math.abs(a); b = Math.abs(b);
  while (b) { const rest = a % b; a = b; b = rest; }
  return a || 1;
}

/* ============================================================
   ANTWORTEN PRÜFEN
   ============================================================ */

/* Eine getippte Zahl in eine echte Zahl verwandeln.
   Deutsche Schreibweise: Komma ist das Dezimalzeichen,
   Punkte sind Tausenderpunkte ("1.234,5"). */
function zahlAusText(text) {
  let t = String(text).replace(/\s/g, '');
  if (t === '') return null;

  if (t.indexOf(',') !== -1) {
    t = t.replace(/\./g, '').replace(',', '.');       // 1.234,5 -> 1234.5
  } else if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) {
    t = t.replace(/\./g, '');                          // 1.234 -> 1234
  }

  if (!/^-?\d+(\.\d+)?$/.test(t)) return null;
  return parseFloat(t);
}

/* Einen getippten Bruch zerlegen: "3/4" -> {z: 3, n: 4} */
function bruchAusText(text) {
  const t = String(text).replace(/\s/g, '');
  const treffer = t.match(/^(-?\d+)\/(\d+)$/);
  if (treffer) {
    const n = parseInt(treffer[2], 10);
    if (n === 0) return null;
    return { z: parseInt(treffer[1], 10), n: n };
  }
  // Eine ganze Zahl ist auch ein Bruch (5 = 5/1)
  const zahl = zahlAusText(t);
  if (zahl !== null && Number.isInteger(zahl)) return { z: zahl, n: 1 };
  return null;
}

/* Stimmt die Antwort? Gibt true oder false zurück. */
function pruefeAntwort(aufgabe, eingabe) {
  const art = aufgabe.eingabe || 'zahl';

  if (art === 'text') {
    // auchRichtig: weitere Schreibweisen, die ebenfalls gelten ("der Quotient")
    const moeglich = [aufgabe.antwort].concat(aufgabe.auchRichtig || []);
    return moeglich.some(function (m) { return normalText(eingabe) === normalText(m); });
  }

  if (art === 'bruch') {
    const a = bruchAusText(eingabe);
    const b = bruchAusText(aufgabe.antwort);
    if (!a || !b) return false;
    // Gleicher Wert?
    if (a.z * b.n !== b.z * a.n) return false;
    // Bei "Kürze den Bruch" muss er auch wirklich gekürzt sein
    if (aufgabe.gekuerzt && ggt(a.z, a.n) !== 1) return false;
    return true;
  }

  if (art === 'uhrzeit') {
    // Wir sind großzügig: 17:30, 17.30, 17,30 und 1730 gelten alle
    const a = uhrzeitAusText(eingabe);
    const b = uhrzeitAusText(aufgabe.antwort);
    return a !== null && a === b;
  }

  if (art === 'rest') {
    // Erwartet wird "9 R 2" — die Seite baut das aus zwei Feldern
    const a = restAusText(eingabe);
    const b = restAusText(aufgabe.antwort);
    if (!a || !b) return false;
    return a.ergebnis === b.ergebnis && a.rest === b.rest;
  }

  // 'zahl'
  const zahl = zahlAusText(eingabe);
  const soll = zahlAusText(aufgabe.antwort);
  if (zahl === null || soll === null) return false;
  return Math.abs(zahl - soll) < 1e-9;
}

function normalText(text) {
  return String(text).trim().toLowerCase().replace(/\s+/g, ' ');
}

/* Eine Uhrzeit auf eine einheitliche Form bringen: "7.05" -> "7:05" */
function uhrzeitAusText(text) {
  const t = String(text).replace(/\s|uhr/gi, '');
  let treffer = t.match(/^(\d{1,2})[:.,](\d{1,2})$/);
  if (!treffer) treffer = t.match(/^(\d{1,2})(\d{2})$/);      // 1730
  if (!treffer) return null;

  const std = parseInt(treffer[1], 10);
  const min = parseInt(treffer[2], 10);
  if (std > 23 || min > 59) return null;
  return std + ':' + String(min).padStart(2, '0');
}

function restAusText(text) {
  const treffer = String(text).replace(/\s/g, '').match(/^(-?\d+)R(\d+)$/i);
  if (!treffer) return null;
  return { ergebnis: parseInt(treffer[1], 10), rest: parseInt(treffer[2], 10) };
}

/* ============================================================
   DER RECHENWEG — so steht die Rechnung im Heft.

   Bei den schriftlichen Verfahren gibt es nach einem Fehler den
   ganzen Rechenweg zu sehen, Kästchen für Kästchen wie im
   Karoheft, und darunter die Schritte in Worten. Eine Aufgabe
   bekommt ihn als Feld `rechenweg`:

     {
       breite: 7,                                   // so viele Kästchen breit
       zeilen: [
         { text: '473·26 ' },                       // jedes Zeichen ein Kästchen
         { text: '  946  ', strich: [0, 6] },       // Strich unter Kästchen 0 bis 6
         { text: ' 1     ', klein: true }           // kleine Ziffern: die Überträge
       ],
       schritte: ['Einer: 3 + 8 = 11 …', …]         // Schritt für Schritt in Worten
     }

   Gebaut wird er auf einem "Blatt": Zahlen werden rechtsbündig
   eingetragen — ihre letzte Ziffer landet in einer bestimmten
   Spalte, wie beim Schreiben ins Heft. Zum Schluss wird alles so
   verschoben, dass links nichts übersteht.
   ============================================================ */

const STELLEN_NAMEN = ['Einer', 'Zehner', 'Hunderter', 'Tausender',
                       'Zehntausender', 'Hunderttausender', 'Millionen'];

function neuesBlatt() {
  const zeilen = [];
  return {
    /* text so eintragen, dass sein letztes Zeichen in Spalte `ende` steht */
    zeile(text, ende, extra) {
      const z = Object.assign({ zellen: {} }, extra || {});
      const s = String(text);
      for (let i = 0; i < s.length; i++) {
        if (s[i] !== ' ') z.zellen[ende - s.length + 1 + i] = s[i];
      }
      zeilen.push(z);
      return z;
    },
    /* noch etwas in eine schon angelegte Zeile schreiben */
    dazu(z, text, ende) {
      const s = String(text);
      for (let i = 0; i < s.length; i++) {
        if (s[i] !== ' ') z.zellen[ende - s.length + 1 + i] = s[i];
      }
    },
    fertig(schritte) {
      let min = Infinity, max = -Infinity;
      for (const z of zeilen) {
        for (const k of Object.keys(z.zellen)) { min = Math.min(min, +k); max = Math.max(max, +k); }
        if (z.strich) { min = Math.min(min, z.strich[0]); max = Math.max(max, z.strich[1]); }
      }
      if (min === Infinity) { min = 0; max = 0; }
      return {
        breite: max - min + 1,
        zeilen: zeilen.map(function (z) {
          let text = '';
          for (let s = min; s <= max; s++) text += z.zellen[s] !== undefined ? z.zellen[s] : ' ';
          const fertig = { text: text };
          if (z.strich) fertig.strich = [z.strich[0] - min, z.strich[1] - min];
          if (z.klein) fertig.klein = true;
          return fertig;
        }),
        schritte: schritte || []
      };
    }
  };
}

/* Die Ziffern einer Zahl von rechts: 473 -> [3, 7, 4] */
function ziffernVonRechts(zahl) {
  return String(zahl).split('').reverse().map(Number);
}

/* ---------- Schriftlich addieren (zwei oder mehr Zahlen) ---------- */
function wegAddition(zahlen) {
  const summe = zahlen.reduce(function (s, z) { return s + z; }, 0);
  const E = 20;                                  // Endspalte, wird am Ende verschoben
  const laengste = Math.max.apply(null, zahlen.map(function (z) { return String(z).length; }));
  const blatt = neuesBlatt();

  zahlen.forEach(function (z, i) {
    const zeile = blatt.zeile(z, E);
    if (i > 0) blatt.dazu(zeile, '+', E - laengste);
  });

  // Spalte für Spalte von rechts — mit Übertrag
  const ziffern = zahlen.map(ziffernVonRechts);
  const stellen = String(summe).length;
  const uebertraege = blatt.zeile('', E, {
    klein: true, strich: [Math.min(E - laengste, E - stellen + 1), E]
  });
  const schritte = [];
  let merke = 0;
  for (let k = 0; k < stellen; k++) {
    const teile = ziffern.map(function (z) { return z[k]; })
                         .filter(function (d) { return d !== undefined; });
    const spalte = teile.reduce(function (s, d) { return s + d; }, 0) + merke;
    const rechnung = teile.join(' + ') +
                     (merke ? (teile.length ? ' + ' : '') + merke + ' (Übertrag)' : '');
    const name = STELLEN_NAMEN[k];
    if (!teile.length) {
      schritte.push(name + ': nur noch der Übertrag ' + merke + ' → schreibe ' + merke + '.');
    } else if (spalte >= 10 && k < stellen - 1) {
      schritte.push(name + ': ' + rechnung + ' = ' + spalte + ' → schreibe ' + (spalte % 10) +
                    ', Übertrag ' + Math.floor(spalte / 10) + '.');
    } else {
      schritte.push(name + ': ' + rechnung + ' = ' + spalte + ' → schreibe ' + spalte + '.');
    }
    const neu = Math.floor(spalte / 10);
    if (neu && k < stellen - 1) blatt.dazu(uebertraege, neu, E - k - 1);
    merke = neu;
  }
  blatt.zeile(summe, E);
  return blatt.fertig(schritte);
}

/* ---------- Schriftlich subtrahieren (Abziehen mit Umtauschen) ---------- */
function wegSubtraktion(a, b) {
  const E = 20;
  const blatt = neuesBlatt();
  const breite = String(a).length;
  blatt.zeile(a, E);
  const unten = blatt.zeile(b, E, { strich: [E - breite, E] });
  blatt.dazu(unten, '−', E - breite);

  const oben = ziffernVonRechts(a);
  const weg = ziffernVonRechts(b);
  const schritte = [];
  for (let k = 0; k < oben.length; k++) {
    const name = STELLEN_NAMEN[k];
    const w = weg[k] || 0;
    if (k >= weg.length && oben[k] === 0 && k === oben.length - 1) break;   // führende 0
    if (oben[k] >= w) {
      schritte.push(name + ': ' + oben[k] + ' − ' + w + ' = ' + (oben[k] - w) + '.');
      continue;
    }
    // Geht nicht: links den nächsten Nicht-Null-Platz suchen und umtauschen
    let j = k + 1;
    while (oben[j] === 0) j++;
    const leer = [];
    for (let i = k + 1; i < j; i++) leer.push(STELLEN_NAMEN[i]);
    const vorher = oben[k];
    oben[j] -= 1;
    for (let i = k + 1; i < j; i++) oben[i] = 9;
    oben[k] += 10;
    let satz = name + ': ' + vorher + ' − ' + w + ' geht nicht. ';
    if (leer.length) {
      satz += 'Bei den ' + leer.map(function (n) { return n + 'n'; }).join(' und ') +
              ' ist nichts — tausche 1 ' + STELLEN_NAMEN[j] +
              ' um in ' + leer.slice().reverse().map(function (n) { return '9 ' + n; }).join(', ') +
              ' und 10 ' + name + ': ';
    } else {
      satz += 'Tausche 1 ' + STELLEN_NAMEN[j] + ' in 10 ' + name + ' um: ';
    }
    satz += oben[k] + ' − ' + w + ' = ' + (oben[k] - w) + '.';
    schritte.push(satz);
  }
  blatt.zeile(a - b, E);
  schritte.push('Probe: ' + (a - b) + ' + ' + b + ' = ' + a + ' ✓');
  return blatt.fertig(schritte);
}

/* ---------- Schriftlich multiplizieren ---------- */
function wegMultiplikation(a, b) {
  const sa = String(a), sb = String(b);
  const blatt = neuesBlatt();
  const kopf = sa + '·' + sb;
  const E = kopf.length - 1;                       // die letzte Ziffer von b
  blatt.zeile(kopf, E, { strich: [0, E] });

  const schritte = [];
  const teile = [];
  for (let j = 0; j < sb.length; j++) {
    const ziffer = Number(sb[j]);
    const ende = sa.length + 1 + j;                // unter dieser Ziffer von b endet die Zeile
    const teil = a * ziffer;
    teile.push({ wert: teil, ende: ende });
    blatt.zeile(teil, ende);
  }

  if (sb.length === 1) {
    // Einstellig: Ziffer für Ziffer erklären, das ist der Kern
    const ziffer = Number(sb);
    const za = ziffernVonRechts(a);
    let merke = 0;
    for (let k = 0; k < za.length; k++) {
      const p = za[k] * ziffer + merke;
      const letzte = k === za.length - 1;
      schritte.push(STELLEN_NAMEN[k] + ': ' + za[k] + ' · ' + ziffer + (merke ? ' + ' + merke + ' (gemerkt)' : '') +
                    ' = ' + p + ' → ' + (letzte ? 'schreibe ' + p + '.'
                                                 : 'schreibe ' + (p % 10) +
                                                   (p >= 10 ? ', merke ' + Math.floor(p / 10) : '') + '.'));
      merke = Math.floor(p / 10);
    }
    return blatt.fertig(schritte);
  }

  for (let j = 0; j < sb.length; j++) {
    schritte.push(a + ' · ' + sb[j] + ' = ' + teile[j].wert +
                  ' — die letzte Ziffer kommt genau unter die ' + sb[j] + '.');
  }

  // Die Zeilen zusammenzählen — mit Überträgen
  const ergebnis = a * b;
  const stellen = String(ergebnis).length;
  const uebertraege = blatt.zeile('', E, { klein: true, strich: [E - stellen + 1, E] });
  let merke = 0;
  for (let k = 0; k < stellen; k++) {
    let spalte = merke;
    for (const t of teile) {
      const verschoben = E - t.ende;               // so viele Stellen weiter links
      const stelle = k - verschoben;
      if (stelle >= 0) spalte += Math.floor(t.wert / Math.pow(10, stelle)) % 10;
    }
    merke = Math.floor(spalte / 10);
    if (merke && k < stellen - 1) blatt.dazu(uebertraege, merke, E - k - 1);
  }
  blatt.zeile(ergebnis, E);
  schritte.push('Zum Schluss alle Zeilen zusammenzählen (Überträge klein darüber): ' + ergebnis + '.');
  return blatt.fertig(schritte);
}

/* ---------- Schriftlich dividieren ---------- */
function wegDivision(dividend, teiler) {
  const ziffern = String(dividend).split('').map(Number);
  const quotient = Math.floor(dividend / teiler);
  const rest = dividend % teiler;
  const blatt = neuesBlatt();
  const n = ziffern.length;
  blatt.zeile(dividend + ':' + teiler + '=' + quotient + (rest ? ' R ' + rest : ''),
              n - 1 + (':' + teiler + '=' + quotient + (rest ? ' R ' + rest : '')).length);

  const schritte = [];
  // Erste Teilzahl: so viele Ziffern nehmen, bis der Teiler hineinpasst
  let i = 0;
  let jetzt = ziffern[0];
  while (jetzt < teiler && i < n - 1) { i++; jetzt = jetzt * 10 + ziffern[i]; }
  if (i > 0) {
    schritte.push('In die ' + String(dividend).slice(0, i) + ' passt die ' + teiler +
                  ' nicht hinein — nimm deshalb gleich ' + jetzt + '.');
  }

  let ersteZeile = true;
  let vorherRest = 0;
  for (; i < n; i++) {
    if (!ersteZeile) {
      jetzt = vorherRest * 10 + ziffern[i];
      blatt.zeile(String(vorherRest) + ziffern[i], i);
    }
    const q = Math.floor(jetzt / teiler);
    const weg = q * teiler;
    const breite = Math.max(String(jetzt).length + (ersteZeile ? 0 : (vorherRest === 0 ? 1 : 0)),
                            String(weg).length);
    blatt.zeile('−' + weg, i, { strich: [i - breite + 1, i] });
    const r = jetzt - weg;

    let satz = jetzt + ' : ' + teiler + ' = ' + q;
    if (q === 0) satz += ' — die ' + teiler + ' passt nicht in die ' + jetzt + '. Schreibe eine 0 ins Ergebnis!';
    else satz += ', denn ' + q + ' · ' + teiler + ' = ' + weg + '. ' + jetzt + ' − ' + weg + ' = ' + r + '.';
    if (i < n - 1) satz += ' Hol die ' + ziffern[i + 1] + ' herunter.';
    schritte.push(satz);

    vorherRest = r;
    ersteZeile = false;
  }
  blatt.zeile(rest, n - 1);
  schritte.push(rest
    ? 'Am Ende bleibt der Rest ' + rest + '. Probe: ' + quotient + ' · ' + teiler + ' + ' + rest +
      ' = ' + dividend + ' ✓'
    : 'Es geht auf. Probe: ' + quotient + ' · ' + teiler + ' = ' + dividend + ' ✓');
  return blatt.fertig(schritte);
}

/* ============================================================
   DER LEKTIONS-KATALOG

   Wird von aufgaben-klasse3.js und aufgaben-klasse5.js gefüllt.
   Deshalb steht hier erstmal nur das leere Gerüst.
   ============================================================ */

const MATHE = {
  klasse3: { titel: '3. Klasse', alter: '8 Jahre', lektionen: {} },
  klasse5: { titel: '5. Klasse', alter: '10 Jahre', lektionen: {} }
};

/* Eine Lektion anmelden */
function lektion(klasse, id, daten) {
  MATHE[klasse].lektionen[id] = Object.assign({
    id: id,
    klasse: klasse,
    testAnzahl: 10,
    testZeitSek: 300
  }, daten);
}

function alleLektionen(klasse) {
  return Object.values(MATHE[klasse].lektionen);
}

function findeLektion(klasse, id) {
  return MATHE[klasse] ? MATHE[klasse].lektionen[id] || null : null;
}

/* ============================================================
   SELBSTKONTROLLE

   Ruft jede Aufgaben-Sorte ganz oft auf und schaut, ob die
   eigene Antwort auch als richtig durchgeht. So finden wir
   kaputte Aufgaben, bevor die Kinder sie sehen.
   In der Browser-Konsole: testeAufgaben(200)
   ============================================================ */

function testeAufgaben(anzahl) {
  anzahl = anzahl || 200;
  const probleme = [];

  for (const klasse of Object.keys(MATHE)) {
    for (const l of alleLektionen(klasse)) {
      for (let i = 0; i < anzahl; i++) {
        let a;
        try {
          a = l.macheAufgabe();
        } catch (e) {
          probleme.push(klasse + '/' + l.id + ': Absturz — ' + e.message);
          break;
        }
        const wo = klasse + '/' + l.id;
        if (!a || !a.frage) { probleme.push(wo + ': keine Frage'); break; }
        if (a.antwort === undefined || a.antwort === null || a.antwort === '') {
          probleme.push(wo + ': keine Antwort bei "' + a.frage + '"'); break;
        }
        if (!pruefeAntwort(a, a.antwort)) {
          probleme.push(wo + ': eigene Antwort "' + a.antwort +
                        '" gilt als falsch bei "' + a.frage + '"');
          break;
        }
      }
    }
  }
  return probleme;
}
