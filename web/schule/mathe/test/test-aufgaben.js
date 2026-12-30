/* Test für die Mathe-Aufgaben.
   Wichtigster Punkt: Jede Aufgabe muss lösbar sein und die eigene
   Antwort muss als richtig durchgehen — sonst ärgern sich die Kinder. */
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const ORDNER = path.join(__dirname, '..') + path.sep;
const GETEILT = path.join(__dirname, '..', '..', '..', 'shared') + path.sep;

let fehler = 0;
function pruefe(bedingung, text) {
  if (bedingung) console.log('  ✅ ' + text);
  else { console.log('  ❌ ' + text); fehler++; }
}
function gleich(ist, soll, text) {
  pruefe(JSON.stringify(ist) === JSON.stringify(soll),
         text + '  (ist: ' + JSON.stringify(ist) + ', soll: ' + JSON.stringify(soll) + ')');
}

/* ---------------- Die Aufgaben-Dateien laden ---------------- */
const umgebung = { console: console, Math: Math, JSON: JSON, Object: Object, Number: Number, String: String };
umgebung.window = umgebung;
const K = vm.createContext(umgebung);
vm.runInContext(fs.readFileSync(GETEILT + 'schule.js', 'utf8'), K, { filename: 'schule.js' });
for (const datei of ['aufgaben.js', 'aufgaben-klasse3.js', 'aufgaben-klasse5.js']) {
  vm.runInContext(fs.readFileSync(ORDNER + datei, 'utf8'), K, { filename: datei });
}
const lauf = (code) => vm.runInContext(code, K);

/* ============================================================
   TEST 1: Zahlen einlesen (deutsche Schreibweise)
   ============================================================ */
console.log('\n=== TEST: Zahlen einlesen ===');
gleich(lauf('zahlAusText("42")'), 42, '"42" wird gelesen');
gleich(lauf('zahlAusText("3,5")'), 3.5, 'Komma ist das Dezimalzeichen');
gleich(lauf('zahlAusText("1.234")'), 1234, 'Punkt ist der Tausenderpunkt');
gleich(lauf('zahlAusText("1.234,5")'), 1234.5, 'Tausenderpunkt und Komma zusammen');
gleich(lauf('zahlAusText(" 7 ")'), 7, 'Leerzeichen stören nicht');
gleich(lauf('zahlAusText("-5")'), -5, 'negative Zahlen gehen auch');
gleich(lauf('zahlAusText("")'), null, 'leere Eingabe ist keine Zahl');
gleich(lauf('zahlAusText("hallo")'), null, 'Buchstaben sind keine Zahl');
gleich(lauf('zahlAusText("3,5,2")'), null, 'Unsinn wird abgelehnt');

/* ============================================================
   TEST 2: Antworten prüfen
   ============================================================ */
console.log('\n=== TEST: Antworten prüfen ===');
{
  const zahl = '{frage: "1+1", antwort: "2", eingabe: "zahl"}';
  pruefe(lauf(`pruefeAntwort(${zahl}, "2")`), 'richtige Zahl gilt');
  pruefe(!lauf(`pruefeAntwort(${zahl}, "3")`), 'falsche Zahl gilt nicht');
  pruefe(!lauf(`pruefeAntwort(${zahl}, "")`), 'leere Antwort gilt nicht');

  const komma = '{antwort: "2,5", eingabe: "zahl"}';
  pruefe(lauf(`pruefeAntwort(${komma}, "2,5")`), '2,5 mit Komma gilt');
  pruefe(lauf(`pruefeAntwort(${komma}, "2.5")`), '2.5 mit Punkt gilt auch');
  pruefe(lauf(`pruefeAntwort(${komma}, "2,50")`), '2,50 gilt auch (gleiche Zahl)');

  const text = '{antwort: "cm", eingabe: "text"}';
  pruefe(lauf(`pruefeAntwort(${text}, "cm")`), 'Text gilt');
  pruefe(lauf(`pruefeAntwort(${text}, " CM ")`), 'Groß/klein und Leerzeichen sind egal');
  pruefe(!lauf(`pruefeAntwort(${text}, "m")`), 'falscher Text gilt nicht');

  const rest = '{antwort: "9 R 2", eingabe: "rest"}';
  pruefe(lauf(`pruefeAntwort(${rest}, "9 R 2")`), 'Teilen mit Rest gilt');
  pruefe(lauf(`pruefeAntwort(${rest}, "9R2")`), 'auch ohne Leerzeichen');
  pruefe(!lauf(`pruefeAntwort(${rest}, "9 R 3")`), 'falscher Rest gilt nicht');
  pruefe(!lauf(`pruefeAntwort(${rest}, "8 R 2")`), 'falsches Ergebnis gilt nicht');

  const bruch = '{antwort: "3/4", eingabe: "bruch"}';
  pruefe(lauf(`pruefeAntwort(${bruch}, "3/4")`), 'Bruch gilt');
  pruefe(lauf(`pruefeAntwort(${bruch}, "6/8")`), 'gleichwertiger Bruch gilt (ohne Kürz-Pflicht)');
  pruefe(!lauf(`pruefeAntwort(${bruch}, "4/3")`), 'umgedrehter Bruch gilt nicht');
  pruefe(!lauf(`pruefeAntwort(${bruch}, "1/0")`), 'Nenner 0 wird abgelehnt');
  pruefe(!lauf(`pruefeAntwort(${bruch}, "drei viertel")`), 'ausgeschrieben gilt nicht');

  const gekuerzt = '{antwort: "3/4", eingabe: "bruch", gekuerzt: true}';
  pruefe(lauf(`pruefeAntwort(${gekuerzt}, "3/4")`), 'gekürzter Bruch gilt');
  pruefe(!lauf(`pruefeAntwort(${gekuerzt}, "6/8")`),
         'bei "Kürze den Bruch" gilt 6/8 nicht mehr');

  const begriff = '{antwort: "Quotient", auchRichtig: ["der Quotient"], eingabe: "text"}';
  pruefe(lauf(`pruefeAntwort(${begriff}, "quotient")`), 'Fachwort gilt auch klein geschrieben');
  pruefe(lauf(`pruefeAntwort(${begriff}, "der Quotient")`), 'auchRichtig: mit Artikel gilt auch');
  pruefe(!lauf(`pruefeAntwort(${begriff}, "Produkt")`), 'ein anderes Fachwort gilt nicht');

  const uhr = '{antwort: "17:30", eingabe: "uhrzeit"}';
  pruefe(lauf(`pruefeAntwort(${uhr}, "17:30")`), 'Uhrzeit mit Doppelpunkt gilt');
  pruefe(lauf(`pruefeAntwort(${uhr}, "17.30")`), 'mit Punkt gilt auch');
  pruefe(lauf(`pruefeAntwort(${uhr}, "17,30")`), 'mit Komma gilt auch');
  pruefe(lauf(`pruefeAntwort(${uhr}, "1730")`), 'ohne Trennzeichen gilt auch');
  pruefe(lauf(`pruefeAntwort(${uhr}, "17:30 Uhr")`), '"Uhr" dahinter stört nicht');
  pruefe(!lauf(`pruefeAntwort(${uhr}, "17:31")`), 'falsche Minute gilt nicht');
  const uhrFrueh = '{antwort: "9:05", eingabe: "uhrzeit"}';
  pruefe(lauf(`pruefeAntwort(${uhrFrueh}, "9:5")`), '9:5 wird als 9:05 verstanden');
  pruefe(!lauf(`pruefeAntwort(${uhr}, "25:30")`), 'Stunde 25 gibt es nicht');
  pruefe(!lauf(`pruefeAntwort(${uhr}, "quatsch")`), 'Unsinn gilt nicht');
}

/* ============================================================
   TEST 3: Noten
   ============================================================ */
console.log('\n=== TEST: Noten bei 10 Aufgaben ===');
gleich(lauf('berechneNote(10, 10)'), 1, '10 von 10 ist eine 1');
gleich(lauf('berechneNote(9, 10)'), 1, '9 von 10 ist eine 1');
gleich(lauf('berechneNote(8, 10)'), 2, '8 von 10 ist eine 2');
gleich(lauf('berechneNote(7, 10)'), 3, '7 von 10 ist eine 3');
gleich(lauf('berechneNote(6, 10)'), 3, '6 von 10 ist eine 3');
gleich(lauf('berechneNote(5, 10)'), 4, '5 von 10 ist eine 4');
gleich(lauf('berechneNote(4, 10)'), 5, '4 von 10 ist eine 5');
gleich(lauf('berechneNote(3, 10)'), 5, '3 von 10 ist eine 5');
gleich(lauf('berechneNote(2, 10)'), 6, '2 von 10 ist eine 6');
gleich(lauf('berechneNote(0, 10)'), 6, '0 von 10 ist eine 6');
gleich(lauf('berechneNote(0, 0)'), 6, 'ohne Aufgaben gibt es eine 6');
gleich(lauf('noteName(1)'), 'sehr gut', 'Note 1 heißt "sehr gut"');
gleich(lauf('noteName(6)'), 'ungenügend', 'Note 6 heißt "ungenügend"');

/* ============================================================
   TEST 4: Der Lektions-Katalog
   ============================================================ */
console.log('\n=== TEST: Lektionen ===');
gleich(lauf('alleLektionen("klasse3").length'), 8, 'die 3. Klasse hat 8 Lektionen');
gleich(lauf('alleLektionen("klasse5").length'), 9, 'die 5. Klasse hat 9 Lektionen');
for (const [klasse, id] of [['klasse3', 'gewichte'], ['klasse3', 'sachaufgaben-gewichte'],
                            ['klasse3', 'schriftlich'], ['klasse5', 'multiplizieren'],
                            ['klasse5', 'dividieren'], ['klasse5', 'rechenregeln']]) {
  pruefe(lauf(`findeLektion("${klasse}", "${id}") !== null`), 'die Lektion ' + klasse + '/' + id + ' gibt es');
}
gleich(lauf('findeLektion("klasse3", "einmaleins").titel'), 'Das kleine Einmaleins',
       'eine Lektion lässt sich finden');
gleich(lauf('findeLektion("klasse3", "gibtsnicht")'), null, 'unbekannte Lektion gibt null');
pruefe(lauf('alleLektionen("klasse3").every(l => l.titel && l.symbol && l.beschreibung)'),
       'jede Lektion hat Titel, Symbol und Beschreibung');
pruefe(lauf('alleLektionen("klasse3").concat(alleLektionen("klasse5"))' +
            '.every(l => l.testAnzahl >= 5 && l.testZeitSek >= 120)'),
       'jeder Test hat genug Aufgaben und genug Zeit');

/* ============================================================
   TEST 5: DER WICHTIGSTE TEST
   Jede Aufgabensorte 500-mal würfeln und nachrechnen.
   ============================================================ */
console.log('\n=== TEST: 500 Aufgaben je Lektion durchrechnen ===');
{
  const probleme = lauf('testeAufgaben(500)');
  if (probleme.length === 0) {
    pruefe(true, 'alle Aufgaben sind lösbar und ihre Antworten gelten als richtig');
  } else {
    for (const p of probleme.slice(0, 12)) { console.log('  ❌ ' + p); fehler++; }
    if (probleme.length > 12) console.log('  … und ' + (probleme.length - 12) + ' weitere');
  }
}

/* ============================================================
   TEST 6: Aufgaben sind kindgerecht
   Keine negativen Ergebnisse, keine ewig langen Kommazahlen,
   keine Frage ohne Fragezeichen-Sinn.
   ============================================================ */
console.log('\n=== TEST: Aufgaben sind kindgerecht ===');
{
  const meckern = lauf(`(function () {
    const probleme = [];
    for (const klasse of Object.keys(MATHE)) {
      for (const l of alleLektionen(klasse)) {
        for (let i = 0; i < 400; i++) {
          const a = l.macheAufgabe();
          const wo = klasse + '/' + l.id;

          if (String(a.frage).indexOf('undefined') !== -1 ||
              String(a.antwort).indexOf('undefined') !== -1) {
            probleme.push(wo + ': "undefined" in der Aufgabe — ' + a.frage);
            break;
          }
          if (String(a.frage).indexOf('NaN') !== -1 ||
              String(a.antwort).indexOf('NaN') !== -1 ||
              (a.hilfe && String(a.hilfe).indexOf('NaN') !== -1)) {
            probleme.push(wo + ': "NaN" in der Aufgabe — ' + a.frage + ' / ' + a.hilfe);
            break;
          }

          if ((a.eingabe || 'zahl') === 'zahl') {
            const wert = zahlAusText(a.antwort);
            if (wert !== null && wert < 0) {
              probleme.push(wo + ': negatives Ergebnis (' + a.antwort + ') bei ' + a.frage);
              break;
            }
            const komma = String(a.antwort).split(',')[1];
            if (komma && komma.length > 2) {
              probleme.push(wo + ': zu viele Stellen hinter dem Komma (' + a.antwort + ')');
              break;
            }
          }

          if (!a.hilfe) { probleme.push(wo + ': kein Tipp bei "' + a.frage + '"'); break; }
        }
      }
    }
    return probleme;
  })()`);

  if (meckern.length === 0) {
    pruefe(true, 'keine negativen Ergebnisse, keine NaN, überall ein Tipp dabei');
  } else {
    for (const p of meckern.slice(0, 12)) { console.log('  ❌ ' + p); fehler++; }
    if (meckern.length > 12) console.log('  … und ' + (meckern.length - 12) + ' weitere');
  }
}

/* ============================================================
   TEST 7: Die Aufgaben wiederholen sich nicht ständig
   ============================================================ */
console.log('\n=== TEST: Abwechslung ===');
{
  const wenigAbwechslung = lauf(`(function () {
    const schlimm = [];
    for (const klasse of Object.keys(MATHE)) {
      for (const l of alleLektionen(klasse)) {
        const gesehen = new Set();
        for (let i = 0; i < 200; i++) gesehen.add(l.macheAufgabe().frage);
        if (gesehen.size < 100) {
          schlimm.push(klasse + '/' + l.id + ': nur ' + gesehen.size +
                       ' verschiedene Aufgaben in 200 Versuchen');
        }
      }
    }
    return schlimm;
  })()`);

  if (wenigAbwechslung.length === 0) {
    pruefe(true, 'jede Lektion würfelt genug verschiedene Aufgaben');
  } else {
    for (const p of wenigAbwechslung) { console.log('  ❌ ' + p); fehler++; }
  }
}

/* ============================================================
   TEST 8: Zahlwörter und römische Zahlen
   ============================================================ */
console.log('\n=== TEST: Zahlwörter und römische Zahlen ===');
gleich(lauf('zahlwort(340507)'), 'dreihundertvierzigtausendfünfhundertsieben', '340 507 als Wort');
gleich(lauf('zahlwort(101)'), 'einhunderteins', '101 endet auf "eins"');
gleich(lauf('zahlwort(21)'), 'einundzwanzig', '21 heißt einundzwanzig');
gleich(lauf('zahlwort(1000)'), 'eintausend', '1000 heißt eintausend');
gleich(lauf('zahlwort(17017)'), 'siebzehntausendsiebzehn', 'siebzehn ohne "en"');
gleich(lauf('zahlwort(60016)'), 'sechzigtausendsechzehn', 'sechzig und sechzehn ohne "s"');
gleich(lauf('zahlwort(999999)'), 'neunhundertneunundneunzigtausendneunhundertneunundneunzig', 'die größte Zahl');
gleich(lauf('roemisch(1994)'), 'MCMXCIV', '1994 = MCMXCIV');
gleich(lauf('roemisch(2026)'), 'MMXXVI', '2026 = MMXXVI');
gleich(lauf('roemisch(49)'), 'XLIX', '49 = XLIX');
gleich(lauf('roemisch(3999)'), 'MMMCMXCIX', '3999 = MMMCMXCIX');
gleich(lauf('roemischZerlegt(1994)'), '1000 = M, 900 = CM, 90 = XC, 4 = IV', 'die Zerlegung im Tipp');

/* ============================================================
   TEST 9: Die Rechenwege stimmen — Kästchen für Kästchen
   Wir würfeln viele Rechnungen und lesen das Heft nach:
   stehen die Zahlen an der richtigen Stelle, stimmen die
   Überträge, steht unten das Ergebnis?
   ============================================================ */
console.log('\n=== TEST: Rechenwege ===');
{
  const probleme = lauf(`(function () {
    const p = [];
    const melde = (wo, was) => { if (p.length < 12) p.push(wo + ': ' + was); };

    function form(w, wo) {
      if (!w || !w.zeilen || !w.zeilen.length) { melde(wo, 'kein Rechenweg'); return false; }
      for (const z of w.zeilen) {
        if (z.text.length !== w.breite) melde(wo, 'Zeile nicht ' + w.breite + ' breit: "' + z.text + '"');
        if (z.strich && (z.strich[0] < 0 || z.strich[1] >= w.breite || z.strich[0] > z.strich[1])) {
          melde(wo, 'Strich außerhalb des Hefts');
        }
      }
      if (!w.schritte || !w.schritte.length) melde(wo, 'keine Schritte in Worten');
      for (const s of w.schritte) if (/undefined|NaN/.test(s)) melde(wo, 'kaputter Schritt: ' + s);
      return true;
    }
    const gross = (w) => w.zeilen.filter((z) => !z.klein);
    const klein = (w) => w.zeilen.filter((z) => z.klein)[0];
    // Ziffer in Spalte i einer Zeile (Leerzeichen = 0)
    const ziffer = (text, i) => (i >= 0 && /\\d/.test(text[i] || '')) ? Number(text[i]) : 0;

    // Stimmt die Spaltenrechnung mit den kleinen Überträgen?
    function uebertraegeStimmen(zeilen, ergebnis, uebertrag, breite) {
      let merke = 0;
      for (let k = 0; k < breite; k++) {
        const s = breite - 1 - k;
        let spalte = merke;
        for (const t of zeilen) spalte += ziffer(t, s);
        if (spalte % 10 !== ziffer(ergebnis, s)) return 'Spalte ' + k + ' ergibt nicht ' + ergebnis[s];
        merke = Math.floor(spalte / 10);
        if (k < breite - 1 && merke !== ziffer(uebertrag || '', s - 1)) return 'falscher Übertrag über Spalte ' + k;
      }
      return null;
    }

    for (let i = 0; i < 400; i++) {
      // ---- Addition
      const zahlen = [zufall(1, 99999), zufall(1, 9999), zufall(1, 999)].slice(0, zufall(2, 3));
      const summe = zahlen.reduce((s, z) => s + z, 0);
      const wa = wegAddition(zahlen);
      const woA = 'Addition ' + zahlen.join(' + ');
      if (form(wa, woA)) {
        const g = gross(wa);
        zahlen.forEach((z, j) => {
          if (g[j].text.replace('+', ' ').trim() !== String(z) || !g[j].text.endsWith(String(z))) {
            melde(woA, 'Zahl ' + z + ' steht nicht rechtsbündig');
          }
        });
        const unten = g[g.length - 1].text;
        if (unten.trim() !== String(summe) || !unten.endsWith(String(summe))) melde(woA, 'unten steht nicht ' + summe);
        const f = uebertraegeStimmen(g.slice(0, zahlen.length).map((z) => z.text.replace('+', ' ')),
                                     unten, klein(wa).text, wa.breite);
        if (f) melde(woA, f);
      }

      // ---- Subtraktion
      const a = zufall(100, 99999), b = zufall(1, a);
      const ws = wegSubtraktion(a, b);
      const woS = 'Subtraktion ' + a + ' − ' + b;
      if (form(ws, woS)) {
        const g = gross(ws);
        if (g[0].text.trim() !== String(a) || !g[0].text.endsWith(String(a))) melde(woS, 'oben steht nicht ' + a);
        if (g[1].text.replace('−', ' ').trim() !== String(b) || !g[1].text.endsWith(String(b))) melde(woS, 'b steht falsch');
        if (g[1].text.indexOf('−') === -1) melde(woS, 'kein Minuszeichen');
        if (g[2].text.trim() !== String(a - b) || !g[2].text.endsWith(String(a - b))) melde(woS, 'unten steht nicht ' + (a - b));
      }

      // ---- Multiplikation
      const m1 = zufall(2, 9999), m2 = zufallsElement([zufall(2, 9), zufall(10, 99), zufall(100, 999)]);
      const wm = wegMultiplikation(m1, m2);
      const woM = 'Multiplikation ' + m1 + ' · ' + m2;
      if (form(wm, woM)) {
        const g = gross(wm);
        const kopf = g[0].text;
        if (kopf.trim() !== m1 + '·' + m2) melde(woM, 'Kopfzeile ist "' + kopf.trim() + '"');
        const sb = String(m2);
        const zeilen = [];
        for (let j = 0; j < sb.length; j++) {
          const zeile = g[1 + j].text;
          const soll = String(m1 * Number(sb[j]));
          const spalteZiffer = kopf.indexOf('·') + 1 + j;           // unter dieser Ziffer von b
          if (zeile.trim() !== soll) melde(woM, (j + 1) + '. Zeile ist nicht ' + soll);
          if (zeile.replace(/\\s+$/, '').length - 1 !== spalteZiffer) melde(woM, (j + 1) + '. Zeile endet nicht unter der ' + sb[j]);
          zeilen.push(zeile);
        }
        const unten = g[g.length - 1].text;
        if (unten.trim() !== String(m1 * m2) || !unten.endsWith(String(m1 * m2))) melde(woM, 'unten steht nicht ' + (m1 * m2));
        if (sb.length > 1) {
          const f = uebertraegeStimmen(zeilen, unten, klein(wm).text, wm.breite);
          if (f) melde(woM, f);
        }
      }

      // ---- Division
      const t = zufallsElement([zufall(2, 9), zufall(11, 99)]);
      const dividend = t * zufall(1, 2000) + zufall(0, t - 1);
      const q = Math.floor(dividend / t), r = dividend % t;
      const wd = wegDivision(dividend, t);
      const woD = 'Division ' + dividend + ' : ' + t;
      if (form(wd, woD)) {
        const g = gross(wd);
        const kopf = g[0].text.replace(/\\s/g, '');
        if (kopf !== dividend + ':' + t + '=' + q + (r ? 'R' + r : '')) melde(woD, 'Kopfzeile ist "' + kopf + '"');
        if (g[g.length - 1].text.trim() !== String(r)) melde(woD, 'unten steht nicht der Rest ' + r);
        const ersteZiffer = g[0].text.search(/\\d/);
        const letzteSpalte = ersteZiffer + String(dividend).length - 1;
        const weg = g.filter((z) => z.text.indexOf('−') !== -1);
        if (weg.length !== String(q).length) melde(woD, weg.length + ' Minuszeilen, aber ' + String(q).length + ' Ziffern im Ergebnis');
        let vorher = -1;
        weg.forEach((z, j) => {
          const zahl = Number(z.text.replace('−', '').trim());
          if (zahl % t !== 0 || zahl / t !== Number(String(q)[j])) melde(woD, 'Minuszeile ' + zahl + ' passt nicht zur Ziffer ' + String(q)[j]);
          const ende = z.text.replace(/\\s+$/, '').length - 1;
          if (ende <= vorher) melde(woD, 'Minuszeilen rücken nicht nach rechts');
          vorher = ende;
        });
        if (vorher !== letzteSpalte) melde(woD, 'die letzte Minuszeile steht nicht unter der letzten Ziffer');
      }
    }

    // Jede Aufgabe mit Rechenweg hat einen ordentlichen Rechenweg
    for (const klasse of Object.keys(MATHE)) {
      for (const l of alleLektionen(klasse)) {
        for (let i = 0; i < 300; i++) {
          const auf = l.macheAufgabe();
          if (auf.rechenweg) form(auf.rechenweg, klasse + '/' + l.id + ' "' + auf.frage + '"');
        }
      }
    }
    return p;
  })()`);

  if (probleme.length === 0) {
    pruefe(true, 'Zahlen stehen stellengerecht, Überträge und Ergebnisse stimmen, jede Minuszeile passt');
  } else {
    for (const p of probleme) { console.log('  ❌ ' + p); fehler++; }
  }

  // Die schriftlichen Lektionen zeigen fast immer einen Rechenweg
  const mitWeg = lauf(`(function () {
    const zaehle = (klasse, id) => {
      let n = 0;
      for (let i = 0; i < 200; i++) if (findeLektion(klasse, id).macheAufgabe().rechenweg) n++;
      return n;
    };
    return { k3: zaehle('klasse3', 'schriftlich'), mal: zaehle('klasse5', 'multiplizieren'),
             geteilt: zaehle('klasse5', 'dividieren') };
  })()`);
  gleich(mitWeg.k3, 200, 'jede Aufgabe in "Schriftlich plus und minus" hat einen Rechenweg');
  pruefe(mitWeg.mal >= 150, 'fast jede Malaufgabe hat einen Rechenweg (' + mitWeg.mal + ' von 200)');
  pruefe(mitWeg.geteilt >= 150, 'fast jede Geteiltaufgabe hat einen Rechenweg (' + mitWeg.geteilt + ' von 200)');
}

/* ============================================================
   TEST 10: Die 3. Klasse bleibt im Zahlenraum bis 1000
   ============================================================ */
console.log('\n=== TEST: Zahlenraum der 3. Klasse ===');
{
  const zuGross = lauf(`(function () {
    const p = [];
    for (const id of ['plus-minus', 'schriftlich']) {
      for (let i = 0; i < 500; i++) {
        const a = findeLektion('klasse3', id).macheAufgabe();
        const zahlen = (a.frage.match(/\\d+/g) || []).map(Number).concat([zahlAusText(a.antwort)]);
        if (zahlen.some((z) => z > 1000)) { p.push(id + ': ' + a.frage + ' → ' + a.antwort); break; }
      }
    }
    return p;
  })()`);
  if (zuGross.length === 0) pruefe(true, 'Plus und Minus bleiben bis 1000 — in der Frage und im Ergebnis');
  else for (const p of zuGross) { console.log('  ❌ zu groß: ' + p); fehler++; }
}

/* ---------------- Ergebnis ---------------- */
if (fehler === 0) {
  console.log('\n🎉 ALLE TESTS BESTANDEN\n');
} else {
  console.log('\n💥 ' + fehler + ' TEST(S) FEHLGESCHLAGEN\n');
  process.exit(1);
}
