/* ============================================================
   MATHE 3. KLASSE (etwa 8 Jahre)

   Stoff: Zahlenraum bis 1000, Plus und Minus im Kopf und
   schriftlich, kleines Einmaleins, Teilen mit Rest, Sachaufgaben,
   Geld, Zeit und Längen, Gewichte (Gramm und Kilogramm).

   Jede macheAufgabe() gibt eine fertige Aufgabe zurück.
   Neue Aufgabensorte? Einfach eine Funktion in die Liste
   der passenden Lektion schreiben.
   ============================================================ */

/* Hilfsfunktion: eine Sorte aus einer Liste ziehen und ausführen */
function eineVon(sorten) {
  return function () { return zufallsElement(sorten)(); };
}

/* Ein Gewicht in Gramm so schreiben, wie es in der 3. Klasse
   dasteht: 2350 -> "2 kg 350 g", 3000 -> "3 kg", 750 -> "750 g" */
function gewichtText(gramm) {
  const kg = Math.floor(gramm / 1000);
  const g = gramm % 1000;
  if (kg && g) return kg + ' kg ' + g + ' g';
  if (kg) return kg + ' kg';
  return g + ' g';
}

/* Einen Geldbetrag in Cent als Euro mit zwei Stellen: 370 -> "3,70" */
function euroText(cent) {
  return Math.floor(cent / 100) + ',' + String(cent % 100).padStart(2, '0');
}

/* Eine Zahl in Hunderter, Zehner, Einer zerlegen: 356 -> [300, 50, 6] (ohne Nullen) */
function zerlegeHZE(zahl) {
  return [Math.floor(zahl / 100) * 100, Math.floor((zahl % 100) / 10) * 10, zahl % 10]
    .filter(function (t) { return t > 0; });
}

/* ============================================================
   1. PLUS UND MINUS BIS 1000 — im Kopf und halbschriftlich
   ============================================================ */

const K3_PLUS_MINUS = [
  // Glatte Hunderter
  function () {
    if (Math.random() < 0.5) {
      const a = zufall(1, 9), b = zufall(1, 10 - a);
      return {
        frage: (a * 100) + ' + ' + (b * 100) + ' = ?',
        antwort: String((a + b) * 100),
        eingabe: 'zahl',
        hilfe: 'Rechne mit Hundertern wie mit Einern: ' + a + ' + ' + b + ' = ' + (a + b) +
               ', also ' + (a + b) + ' Hunderter.'
      };
    }
    const a = zufall(2, 10), b = zufall(1, a - 1);
    return {
      frage: (a * 100) + ' − ' + (b * 100) + ' = ?',
      antwort: String((a - b) * 100),
      eingabe: 'zahl',
      hilfe: 'Rechne mit Hundertern wie mit Einern: ' + a + ' − ' + b + ' = ' + (a - b) +
             ', also ' + (a - b) + ' Hunderter.'
    };
  },
  // Zehner dazu oder weg — über den Hunderter
  function () {
    const h = zufall(1, 8), e = zufallsElement([0, 0, zufall(1, 9)]);
    if (Math.random() < 0.5) {
      const z = zufall(2, 9);
      const zz = zufall(11 - z, 9);
      const a = h * 100 + z * 10 + e, b = zz * 10;
      const erst = (10 - z) * 10;
      return {
        frage: a + ' + ' + b + ' = ?',
        antwort: String(a + b),
        eingabe: 'zahl',
        hilfe: 'Zerlege die ' + b + ' in ' + erst + ' und ' + (b - erst) + ': ' +
               a + ' + ' + erst + ' = ' + (a + erst) + ', dann + ' + (b - erst) + '.'
      };
    }
    const z = zufall(1, 7);
    const zz = zufall(z + 1, 9);
    const a = h * 100 + z * 10 + e, b = zz * 10;
    return {
      frage: a + ' − ' + b + ' = ?',
      antwort: String(a - b),
      eingabe: 'zahl',
      hilfe: 'Zerlege die ' + b + ' in ' + (z * 10) + ' und ' + (b - z * 10) + ': ' +
             a + ' − ' + (z * 10) + ' = ' + (a - z * 10) + ', dann − ' + (b - z * 10) + '.'
    };
  },
  // Einer dazu oder weg — über den Zehner
  function () {
    const h = zufall(1, 8), z = zufall(0, 9);
    if (Math.random() < 0.5) {
      const e = zufall(2, 9);
      const b = zufall(11 - e, 9);
      const a = h * 100 + z * 10 + e;
      const erst = 10 - e;
      return {
        frage: a + ' + ' + b + ' = ?',
        antwort: String(a + b),
        eingabe: 'zahl',
        hilfe: 'Erst bis zum nächsten Zehner: ' + a + ' + ' + erst + ' = ' + (a + erst) +
               ', dann noch + ' + (b - erst) + '.'
      };
    }
    const e = zufall(1, 7);
    const b = zufall(e + 1, 9);
    const a = h * 100 + z * 10 + e;
    return {
      frage: a + ' − ' + b + ' = ?',
      antwort: String(a - b),
      eingabe: 'zahl',
      hilfe: 'Erst zurück bis zum Zehner: ' + a + ' − ' + e + ' = ' + (a - e) +
             ', dann noch − ' + (b - e) + '.'
    };
  },
  // Dreistellig plus dreistellig — Schritt für Schritt
  function () {
    const a = zufall(110, 680);
    const b = zufall(110, 999 - a);
    const teile = zerlegeHZE(b);
    let zwischen = a;
    const schritte = teile.map(function (t) { zwischen += t; return '+ ' + t + ' = ' + zwischen; });
    return {
      frage: a + ' + ' + b + ' = ?',
      antwort: String(a + b),
      eingabe: 'zahl',
      hilfe: 'Schritt für Schritt: ' + a + ' ' + schritte.join(', ') + '.'
    };
  },
  // Dreistellig minus dreistellig — Schritt für Schritt
  function () {
    const a = zufall(300, 999);
    const b = zufall(110, a - 40);
    const teile = zerlegeHZE(b);
    let zwischen = a;
    const schritte = teile.map(function (t) { zwischen -= t; return '− ' + t + ' = ' + zwischen; });
    return {
      frage: a + ' − ' + b + ' = ?',
      antwort: String(a - b),
      eingabe: 'zahl',
      hilfe: 'Schritt für Schritt: ' + a + ' ' + schritte.join(', ') + '.'
    };
  },
  // Ergänzen bis zum nächsten Hunderter oder bis 1000
  function () {
    if (Math.random() < 0.5) {
      const a = zufall(101, 989);
      if (a % 100 === 0) return K3_PLUS_MINUS[5]();
      const hunderter = Math.ceil(a / 100) * 100;
      return {
        frage: a + ' + ___ = ' + hunderter,
        antwort: String(hunderter - a),
        eingabe: 'zahl',
        hilfe: 'Erst bis zum nächsten Zehner, dann bis ' + hunderter + '. ' +
               'Oder rechne andersherum: ' + hunderter + ' − ' + a + '.'
      };
    }
    const a = zufall(110, 899);
    if (a % 100 === 0) return K3_PLUS_MINUS[5]();
    const hunderter = Math.ceil(a / 100) * 100;
    return {
      frage: a + ' + ___ = 1000',
      antwort: String(1000 - a),
      eingabe: 'zahl',
      hilfe: 'Erst bis zum nächsten Hunderter: ' + a + ' + ' + (hunderter - a) + ' = ' + hunderter +
             '. Dann bis 1000: + ' + (1000 - hunderter) + '. Zusammen: ' +
             (hunderter - a) + ' + ' + (1000 - hunderter) + '.'
    };
  },
  // Platzhalter: welche Zahl fehlt?
  function () {
    const art = zufall(1, 3);
    const a = zufall(120, 600), b = zufall(40, 350);
    if (art === 1) {
      return {
        frage: '___ − ' + b + ' = ' + a,
        antwort: String(a + b),
        eingabe: 'zahl',
        hilfe: 'Rechne andersherum mit der Umkehraufgabe: ' + a + ' + ' + b + '.'
      };
    }
    if (art === 2) {
      return {
        frage: (a + b) + ' − ___ = ' + a,
        antwort: String(b),
        eingabe: 'zahl',
        hilfe: 'Wie viel fehlt von ' + a + ' bis ' + (a + b) + '? Rechne ' + (a + b) + ' − ' + a + '.'
      };
    }
    return {
      frage: '___ + ' + b + ' = ' + (a + b),
      antwort: String(a),
      eingabe: 'zahl',
      hilfe: 'Rechne andersherum mit der Umkehraufgabe: ' + (a + b) + ' − ' + b + '.'
    };
  },
  // Überschlagen: erst runden, dann rechnen
  function () {
    if (Math.random() < 0.5) {
      const a = zufall(110, 590), b = zufall(110, 380);
      const ra = Math.round(a / 100) * 100, rb = Math.round(b / 100) * 100;
      return {
        frage: 'Überschlage: ' + a + ' + ' + b + '\nRunde beide Zahlen auf Hunderter und rechne dann.',
        antwort: String(ra + rb),
        eingabe: 'zahl',
        hilfe: a + ' wird zu ' + ra + ', ' + b + ' wird zu ' + rb + '. Also ' + ra + ' + ' + rb + '.'
      };
    }
    const a = zufall(560, 980), b = zufall(110, 440);
    const ra = Math.round(a / 100) * 100, rb = Math.round(b / 100) * 100;
    return {
      frage: 'Überschlage: ' + a + ' − ' + b + '\nRunde beide Zahlen auf Hunderter und rechne dann.',
      antwort: String(ra - rb),
      eingabe: 'zahl',
      hilfe: a + ' wird zu ' + ra + ', ' + b + ' wird zu ' + rb + '. Also ' + ra + ' − ' + rb + '.'
    };
  },
  // Zahlenmauer
  function () {
    let a, b, c;
    do {
      a = zufall(4, 60) * 5; b = zufall(4, 60) * 5; c = zufall(4, 60) * 5;
    } while (a + 2 * b + c > 1000);
    return {
      frage: 'Zahlenmauer: Unten liegen die Steine ' + a + ', ' + b + ' und ' + c + '.\n' +
             'Jeder Stein ist die Summe der zwei Steine darunter.\nWelche Zahl steht ganz oben?',
      antwort: String(a + 2 * b + c),
      eingabe: 'zahl',
      hilfe: 'Erst die mittlere Reihe: ' + a + ' + ' + b + ' = ' + (a + b) + ' und ' +
             b + ' + ' + c + ' = ' + (b + c) + '. Dann ' + (a + b) + ' + ' + (b + c) + '.'
    };
  },
  // Verdoppeln und halbieren
  function () {
    if (Math.random() < 0.5) {
      const a = zufall(50, 480);
      return {
        frage: 'Verdopple die Zahl ' + a + '.',
        antwort: String(a * 2),
        eingabe: 'zahl',
        hilfe: 'Verdoppeln heißt: die Zahl plus sich selbst. Verdopple Hunderter, Zehner und Einer einzeln.'
      };
    }
    const a = zufall(50, 480) * 2;
    // Zerlegen in einen geraden Hunderter (oder 100) und den Rest
    const gross = Math.floor(a / 200) * 200 || 100, rest = a - gross;
    return {
      frage: 'Halbiere die Zahl ' + a + '.',
      antwort: String(a / 2),
      eingabe: 'zahl',
      hilfe: rest
        ? 'Zerlege geschickt: ' + a + ' = ' + gross + ' + ' + rest + '. Die Hälfte von ' + gross +
          ' ist ' + (gross / 2) + ', die Hälfte von ' + rest + ' ist ' + (rest / 2) + '.'
        : 'Halbiere die Hunderter: die Hälfte von ' + (a / 100) + ' Hundertern sind ' + (a / 200) + ' Hunderter.'
    };
  },
  // Runden auf Zehner oder Hunderter
  function () {
    const a = zufall(112, 987);
    if (Math.random() < 0.5) {
      return {
        frage: 'Runde ' + a + ' auf Hunderter.',
        antwort: String(Math.round(a / 100) * 100),
        eingabe: 'zahl',
        hilfe: 'Schau auf die Zehnerstelle: bei 0 bis 4 abrunden, bei 5 bis 9 aufrunden.'
      };
    }
    return {
      frage: 'Runde ' + a + ' auf Zehner.',
      antwort: String(Math.round(a / 10) * 10),
      eingabe: 'zahl',
      hilfe: 'Schau auf die Einerstelle: bei 0 bis 4 abrunden, bei 5 bis 9 aufrunden.'
    };
  },
  // Stellenwerte: Zahl aus Hundertern, Zehnern und Einern bauen
  function () {
    const h = zufall(1, 9), z = zufallsElement([0, zufall(1, 9), zufall(1, 9)]), e = zufall(0, 9);
    const teile = [{ n: h, name: 'Hunderter' }, { n: z, name: 'Zehner' }, { n: e, name: 'Einer' }]
      .filter(function (t) { return t.n > 0; });
    mischen(teile);
    const text = teile.map(function (t) { return t.n + ' ' + t.name; });
    const liste = text.length > 1 ? text.slice(0, -1).join(', ') + ' und ' + text[text.length - 1] : text[0];
    return {
      frage: 'Welche Zahl hat ' + liste + '?',
      antwort: String(h * 100 + z * 10 + e),
      eingabe: 'zahl',
      hilfe: 'Schreibe in die Stellentafel: H | Z | E. Wo nichts ist, steht eine 0.'
    };
  },
  // Nachbarzehner und Nachbarhunderter
  function () {
    let a = zufall(101, 989);
    if (a % 10 === 0) a += 3;
    const hunderter = Math.random() < 0.5;
    const danach = Math.random() < 0.5;
    const schritt = hunderter ? 100 : 10;
    const antwort = danach ? Math.ceil(a / schritt) * schritt : Math.floor(a / schritt) * schritt;
    return {
      frage: 'Welcher ' + (hunderter ? 'Hunderter' : 'Zehner') + ' kommt direkt ' +
             (danach ? 'nach ' : 'vor ') + a + '?',
      antwort: String(antwort),
      eingabe: 'zahl',
      hilfe: 'Die Nachbar' + (hunderter ? 'hunderter' : 'zehner') + ' von ' + a + ' sind ' +
             (Math.floor(a / schritt) * schritt) + ' und ' + (Math.ceil(a / schritt) * schritt) + '.'
    };
  }
];

/* Plus und Minus kommen öfter dran als Runden und Stellenwerte */
const K3_PLUS_MINUS_GEWICHTET = K3_PLUS_MINUS.concat([
  K3_PLUS_MINUS[1], K3_PLUS_MINUS[2], K3_PLUS_MINUS[3], K3_PLUS_MINUS[4],
  K3_PLUS_MINUS[5], K3_PLUS_MINUS[6]
]);

/* ============================================================
   2. SCHRIFTLICH PLUS UND MINUS
   Mit Rechenweg zum Vergleichen, wenn etwas schiefging.
   ============================================================ */

const SCHRIFTLICH_TIPP_PLUS = 'Schreibe die Zahlen genau untereinander: Einer unter Einer, ' +
  'Zehner unter Zehner. Fang rechts bei den Einern an und vergiss die Überträge nicht.';
const SCHRIFTLICH_TIPP_MINUS = 'Schreibe die kleinere Zahl genau unter die größere. Fang rechts an. ' +
  'Geht eine Stelle nicht, tausche 1 von der Stelle links daneben in 10 um.';

const K3_SCHRIFTLICH = [
  // Zwei Zahlen
  function () {
    const a = zufall(125, 780);
    const b = zufall(115, 999 - a);
    return {
      frage: 'Rechne schriftlich:\n' + a + ' + ' + b + ' = ?',
      antwort: String(a + b),
      eingabe: 'zahl',
      hilfe: SCHRIFTLICH_TIPP_PLUS,
      rechenweg: wegAddition([a, b])
    };
  },
  // Drei Zahlen, manchmal ist eine nur zweistellig
  function () {
    const a = zufall(105, 450);
    const b = zufall(105, 300);
    const c = Math.random() < 0.4 ? zufall(12, 98) : zufall(105, Math.max(106, 999 - a - b));
    if (a + b + c > 999) return K3_SCHRIFTLICH[1]();
    return {
      frage: 'Rechne schriftlich:\n' + a + ' + ' + b + ' + ' + c + ' = ?',
      antwort: String(a + b + c),
      eingabe: 'zahl',
      hilfe: SCHRIFTLICH_TIPP_PLUS + (c < 100 ? ' Die ' + c + ' hat keine Hunderter — schreib sie ganz nach rechts!' : ''),
      rechenweg: wegAddition([a, b, c])
    };
  },
  // Minus
  function () {
    const a = zufall(400, 999);
    const b = zufall(108, a - 30);
    return {
      frage: 'Rechne schriftlich:\n' + a + ' − ' + b + ' = ?',
      antwort: String(a - b),
      eingabe: 'zahl',
      hilfe: SCHRIFTLICH_TIPP_MINUS,
      rechenweg: wegSubtraktion(a, b)
    };
  },
  // Minus mit Nullen oben — da muss man über zwei Stellen umtauschen
  function () {
    const art = zufall(1, 3);
    let a;
    if (art === 1) a = zufall(3, 9) * 100;                       // 700
    else if (art === 2) a = zufall(3, 9) * 100 + zufall(1, 9);   // 805
    else a = 1000;
    const b = zufall(111, a - 25);
    if (b % 10 === 0) return K3_SCHRIFTLICH[3]();
    return {
      frage: 'Rechne schriftlich:\n' + a + ' − ' + b + ' = ?',
      antwort: String(a - b),
      eingabe: 'zahl',
      hilfe: SCHRIFTLICH_TIPP_MINUS + ' Steht links daneben eine 0, musst du noch eine Stelle weiter gehen.',
      rechenweg: wegSubtraktion(a, b)
    };
  },
  // Kleine Geschichten zum schriftlichen Rechnen
  function () {
    const geschichten = [
      function () {
        const a = zufall(215, 560), b = zufall(180, 999 - a);
        return { text: 'Im Zoo waren am Samstag ' + a + ' Besucher, am Sonntag ' + b + '.\n' +
                       'Wie viele Besucher waren es zusammen?', a: a, b: b, plus: true };
      },
      function () {
        const a = zufall(250, 480), b = zufall(118, a - 60);
        return { text: 'Ein Buch hat ' + a + ' Seiten. Lea hat schon ' + b + ' Seiten gelesen.\n' +
                       'Wie viele Seiten fehlen ihr noch?', a: a, b: b, plus: false };
      },
      function () {
        const a = zufall(520, 980), b = zufall(135, a - 100);
        return { text: 'Der Bäcker hat heute ' + a + ' Brötchen gebacken. ' + b + ' sind schon verkauft.\n' +
                       'Wie viele Brötchen sind noch da?', a: a, b: b, plus: false };
      },
      function () {
        const a = zufall(285, 540), b = zufall(128, 999 - a);
        return { text: 'Familie Kaya fährt in den Urlaub: am ersten Tag ' + a + ' km, am zweiten Tag ' + b + ' km.\n' +
                       'Wie viele Kilometer sind sie gefahren?', a: a, b: b, plus: true, einheit: 'km' };
      },
      function () {
        const b = zufall(312, 878);
        return { text: 'Ein neues Klettergerüst für den Schulhof kostet 1000 €. Beim Schulfest wurden ' +
                       b + ' € gesammelt.\nWie viel Geld fehlt noch?', a: 1000, b: b, plus: false, einheit: '€' };
      }
    ];
    const g = zufallsElement(geschichten)();
    return {
      frage: g.text,
      antwort: String(g.plus ? g.a + g.b : g.a - g.b),
      eingabe: 'zahl',
      einheit: g.einheit,
      hilfe: (g.plus ? 'Hier wird zusammengezählt: ' + g.a + ' + ' + g.b + '. '
                     : 'Hier wird abgezogen: ' + g.a + ' − ' + g.b + '. ') + 'Rechne schriftlich.',
      rechenweg: g.plus ? wegAddition([g.a, g.b]) : wegSubtraktion(g.a, g.b)
    };
  }
];

/* ============================================================
   3. DAS KLEINE EINMALEINS (und ein bisschen mehr)
   ============================================================ */

const K3_EINMALEINS = [
  // Malaufgabe
  function () {
    const a = zufall(2, 10), b = zufall(2, 10);
    return {
      frage: a + ' · ' + b + ' = ?',
      antwort: String(a * b),
      eingabe: 'zahl',
      hilfe: a + ' · ' + b + ' heißt: ' + a + '-mal die ' + b + '. Kennst du ' +
             (a > 5 ? '5 · ' + b + ' = ' + (5 * b) + '? Dann noch ' + (a - 5) + ' · ' + b + ' dazu.'
                    : 'die Tauschaufgabe ' + b + ' · ' + a + '?')
    };
  },
  // Umkehraufgabe: was fehlt?
  function () {
    const a = zufall(2, 10), b = zufall(2, 10);
    return {
      frage: '___ · ' + a + ' = ' + (a * b),
      antwort: String(b),
      eingabe: 'zahl',
      hilfe: 'Teile zurück: ' + (a * b) + ' : ' + a + '.'
    };
  },
  // Geteilt
  function () {
    const a = zufall(2, 10), b = zufall(2, 10);
    return {
      frage: (a * b) + ' : ' + a + ' = ?',
      antwort: String(b),
      eingabe: 'zahl',
      hilfe: 'Frage dich: Wie oft passt die ' + a + ' in die ' + (a * b) + '? Also ___ · ' + a + ' = ' + (a * b) + '.'
    };
  },
  // Reihe fortsetzen
  function () {
    const schritt = zufall(2, 9);
    const start = schritt * zufall(1, 5);
    const reihe = [start, start + schritt, start + 2 * schritt, start + 3 * schritt];
    return {
      frage: 'Wie geht die Reihe weiter?\n' + reihe.join(', ') + ', ___',
      antwort: String(start + 4 * schritt),
      eingabe: 'zahl',
      hilfe: 'Von einer Zahl zur nächsten sind es immer ' + schritt + '.'
    };
  },
  // Mit Zehnerzahlen malnehmen: 3 · 40
  function () {
    const a = zufall(2, 9), b = zufall(2, 9);
    return {
      frage: a + ' · ' + (b * 10) + ' = ?',
      antwort: String(a * b * 10),
      eingabe: 'zahl',
      hilfe: 'Rechne erst ' + a + ' · ' + b + ' = ' + (a * b) + '. Weil es Zehner sind, kommt eine Null dran.'
    };
  },
  // Zehnerzahlen teilen: 240 : 6
  function () {
    const a = zufall(2, 9), b = zufall(2, 9);
    return {
      frage: (a * b * 10) + ' : ' + a + ' = ?',
      antwort: String(b * 10),
      eingabe: 'zahl',
      hilfe: 'Denk an ' + (a * b) + ' : ' + a + ' = ' + b + '. Hier sind es Zehner, also ' + b + ' Zehner.'
    };
  },
  // Halbschriftlich malnehmen: 6 · 23
  function () {
    const a = zufall(2, 9);
    let b = zufall(12, 49);
    if (b % 10 === 0) b += 1;
    const zehner = Math.floor(b / 10) * 10, einer = b % 10;
    return {
      frage: a + ' · ' + b + ' = ?',
      antwort: String(a * b),
      eingabe: 'zahl',
      hilfe: 'Zerlege die ' + b + ': ' + a + ' · ' + zehner + ' = ' + (a * zehner) + ' und ' +
             a + ' · ' + einer + ' = ' + (a * einer) + '. Dann zusammenzählen.'
    };
  },
  // Halbschriftlich teilen: 84 : 4
  function () {
    const a = zufall(2, 9);
    const zehner = zufall(1, 2) * 10;
    const einer = zufall(1, 9);
    const zahl = a * (zehner + einer);
    return {
      frage: zahl + ' : ' + a + ' = ?',
      antwort: String(zehner + einer),
      eingabe: 'zahl',
      hilfe: 'Zerlege die ' + zahl + ' in ' + (a * zehner) + ' und ' + (a * einer) + ': ' +
             (a * zehner) + ' : ' + a + ' = ' + zehner + ' und ' + (a * einer) + ' : ' + a + ' = ' + einer + '.'
    };
  },
  // Zwei Schritte: Punkt vor Strich
  function () {
    const a = zufall(2, 9), b = zufall(2, 5), c = zufall(2, 20);
    return {
      frage: a + ' · ' + b + ' + ' + c + ' = ?',
      antwort: String(a * b + c),
      eingabe: 'zahl',
      hilfe: 'Punkt vor Strich: Rechne erst ' + a + ' · ' + b + ' = ' + (a * b) + ', dann + ' + c + '.'
    };
  }
];

/* ============================================================
   4. TEILEN MIT REST
   ============================================================ */

const K3_DIVISION_REST = [
  function () {
    const teiler = zufall(2, 9);
    const ergebnis = zufall(2, 9);
    const rest = zufall(1, teiler - 1);
    const zahl = teiler * ergebnis + rest;
    return {
      frage: zahl + ' : ' + teiler + ' = ?',
      antwort: ergebnis + ' R ' + rest,
      eingabe: 'rest',
      hilfe: 'Die ' + teiler + ' passt ' + ergebnis + '-mal in die ' + zahl +
             ' (' + teiler + ' · ' + ergebnis + ' = ' + (teiler * ergebnis) + '). ' +
             'Dann bleiben noch ' + rest + ' übrig.'
    };
  },
  // Auch mal ohne Rest — man muss aufpassen!
  function () {
    const teiler = zufall(2, 9);
    const ergebnis = zufall(2, 9);
    return {
      frage: (teiler * ergebnis) + ' : ' + teiler + ' = ?',
      antwort: ergebnis + ' R 0',
      eingabe: 'rest',
      hilfe: 'Hier geht es genau auf — der Rest ist 0.'
    };
  },
  // Nur nach dem Rest gefragt
  function () {
    const teiler = zufall(3, 9);
    const ergebnis = zufall(2, 9);
    const rest = zufall(1, teiler - 1);
    const zahl = teiler * ergebnis + rest;
    return {
      frage: 'Welcher Rest bleibt bei ' + zahl + ' : ' + teiler + '?',
      antwort: String(rest),
      eingabe: 'zahl',
      hilfe: 'Suche die größte Zahl aus der ' + teiler + 'er-Reihe, die noch in die ' + zahl +
             ' passt: ' + (teiler * ergebnis) + '. Was fehlt bis ' + zahl + '?'
    };
  },
  // Aufteil-Geschichte
  function () {
    const kinder = zufall(3, 6);
    const rest = zufall(1, kinder - 1);
    const jedes = zufall(2, 8);
    const gesamt = kinder * jedes + rest;
    const dinge = zufallsElement(['Bonbons', 'Kekse', 'Sticker', 'Gummibärchen', 'Nüsse']);
    return {
      frage: gesamt + ' ' + dinge + ' werden gerecht an ' + kinder +
             ' Kinder verteilt.\nWie viele bekommt jedes Kind, und wie viele bleiben übrig?',
      antwort: jedes + ' R ' + rest,
      eingabe: 'rest',
      hilfe: 'Rechne ' + gesamt + ' : ' + kinder + '. Was nicht mehr aufgeht, bleibt übrig.'
    };
  },
  // Aufrunden: es braucht noch eins mehr
  function () {
    const proAuto = zufall(3, 5);
    const voll = zufall(3, 8);
    const rest = zufall(1, proAuto - 1);
    const kinder = proAuto * voll + rest;
    return {
      frage: kinder + ' Kinder fahren zum Schwimmbad. In jedes Auto passen ' + proAuto + ' Kinder.\n' +
             'Wie viele Autos braucht man mindestens?',
      antwort: String(voll + 1),
      eingabe: 'zahl',
      hilfe: kinder + ' : ' + proAuto + ' = ' + voll + ' Rest ' + rest + '. Die ' + rest +
             ' übrigen Kinder brauchen auch noch ein Auto!'
    };
  },
  // Abrunden: nur volle Packungen zählen
  function () {
    const pro = zufallsElement([4, 6, 8, 10]);
    const voll = zufall(3, 9);
    const rest = zufall(1, pro - 1);
    const eier = pro * voll + rest;
    return {
      frage: 'Auf dem Bauernhof liegen ' + eier + ' Eier. In eine Packung passen ' + pro + ' Eier.\n' +
             'Wie viele Packungen werden ganz voll?',
      antwort: String(voll),
      eingabe: 'zahl',
      hilfe: eier + ' : ' + pro + ' = ' + voll + ' Rest ' + rest + '. Die ' + rest +
             ' Eier machen keine volle Packung mehr.'
    };
  }
];

/* ============================================================
   5. SACHAUFGABEN
   ============================================================ */

const K3_SACHAUFGABEN = [
  // Einkaufen
  function () {
    const anzahl = zufall(3, 8);
    const preis = zufall(2, 9);
    const ding = zufallsElement(['Hefte', 'Stifte', 'Radiergummis', 'Lineale', 'Blöcke']);
    return {
      frage: 'Anna kauft ' + anzahl + ' ' + ding + '. Jedes kostet ' + preis + ' €.\n' +
             'Wie viel muss sie bezahlen?',
      antwort: String(anzahl * preis),
      eingabe: 'zahl',
      einheit: '€',
      hilfe: 'Rechne ' + anzahl + ' · ' + preis + ' €.'
    };
  },
  // Wechselgeld
  function () {
    const gezahlt = zufallsElement([10, 20, 50]);
    const preis = zufall(3, gezahlt - 2);
    return {
      frage: 'Ein Buch kostet ' + preis + ' €. Tim bezahlt mit ' + gezahlt + ' €.\n' +
             'Wie viel Wechselgeld bekommt er?',
      antwort: String(gezahlt - preis),
      eingabe: 'zahl',
      einheit: '€',
      hilfe: 'Rechne ' + gezahlt + ' € − ' + preis + ' €.'
    };
  },
  // Dazu und weg
  function () {
    const start = zufall(120, 500);
    const dazu = zufall(30, 200);
    const weg = zufall(20, 100);
    return {
      frage: 'In der Bibliothek stehen ' + start + ' Bücher.\n' +
             dazu + ' Bücher kommen neu dazu, ' + weg + ' werden ausgeliehen.\n' +
             'Wie viele stehen jetzt im Regal?',
      antwort: String(start + dazu - weg),
      eingabe: 'zahl',
      hilfe: 'Erst dazuzählen: ' + start + ' + ' + dazu + ' = ' + (start + dazu) +
             '. Dann abziehen: − ' + weg + '.'
    };
  },
  // Gerecht teilen
  function () {
    const gruppen = zufall(3, 8);
    const jede = zufall(3, 9);
    const ding = zufallsElement(['Luftballons', 'Murmeln', 'Karten', 'Blumen']);
    return {
      frage: (gruppen * jede) + ' ' + ding + ' werden gleichmäßig in ' + gruppen +
             ' Tüten gepackt.\nWie viele sind in jeder Tüte?',
      antwort: String(jede),
      eingabe: 'zahl',
      hilfe: 'Rechne ' + (gruppen * jede) + ' : ' + gruppen + '.'
    };
  },
  // Vergleichen
  function () {
    const a = zufall(150, 800);
    const unterschied = zufall(20, 140);
    return {
      frage: 'Lena hat ' + a + ' Sticker, Ben hat ' + (a + unterschied) + ' Sticker.\n' +
             'Wie viele Sticker hat Ben mehr?',
      antwort: String(unterschied),
      eingabe: 'zahl',
      hilfe: 'Rechne ' + (a + unterschied) + ' − ' + a + '.'
    };
  },
  // Zweischrittig mit Mal
  function () {
    const packungen = zufall(3, 7);
    const proPackung = zufall(4, 9);
    const gegessen = zufall(2, 8);
    return {
      frage: 'Papa kauft ' + packungen + ' Packungen Kekse mit je ' + proPackung + ' Keksen.\n' +
             'Die Kinder essen ' + gegessen + ' Kekse.\nWie viele Kekse sind noch da?',
      antwort: String(packungen * proPackung - gegessen),
      eingabe: 'zahl',
      hilfe: 'Erst mal: ' + packungen + ' · ' + proPackung + ' = ' +
             (packungen * proPackung) + '. Dann − ' + gegessen + '.'
    };
  },
  // Mehr und weniger — drei Kinder
  function () {
    const mia = zufall(120, 600);
    const mehr = zufall(2, 9) * 10;
    const weniger = zufall(1, 9) * 5;
    return {
      frage: 'Beim Spiel hat Mia ' + mia + ' Punkte. Ben hat ' + mehr + ' Punkte mehr als Mia.\n' +
             'Lena hat ' + weniger + ' Punkte weniger als Ben.\nWie viele Punkte hat Lena?',
      antwort: String(mia + mehr - weniger),
      eingabe: 'zahl',
      hilfe: 'Erst Ben: ' + mia + ' + ' + mehr + ' = ' + (mia + mehr) + '. Dann Lena: ' +
             (mia + mehr) + ' − ' + weniger + '.'
    };
  },
  // Sitzplätze
  function () {
    const reihen = zufall(5, 9), plaetze = zufall(6, 10);
    const besetzt = zufall(10, reihen * plaetze - 5);
    return {
      frage: 'Im Theater gibt es ' + reihen + ' Reihen mit je ' + plaetze + ' Plätzen.\n' +
             besetzt + ' Plätze sind schon besetzt. Wie viele Plätze sind noch frei?',
      antwort: String(reihen * plaetze - besetzt),
      eingabe: 'zahl',
      hilfe: 'Erst alle Plätze: ' + reihen + ' · ' + plaetze + ' = ' + (reihen * plaetze) +
             '. Dann die besetzten abziehen: − ' + besetzt + '.'
    };
  },
  // Klassenkasse
  function () {
    const kinder = zufall(18, 28), preis = zufall(3, 9);
    const zehner = Math.floor(kinder / 10) * 10, einer = kinder % 10;
    return {
      frage: 'Für den Ausflug bezahlt jedes der ' + kinder + ' Kinder ' + preis + ' €.\n' +
             'Wie viel Geld kommt zusammen?',
      antwort: String(kinder * preis),
      eingabe: 'zahl',
      einheit: '€',
      hilfe: 'Rechne ' + kinder + ' · ' + preis + '. Zerlege: ' + zehner + ' · ' + preis + ' = ' + (zehner * preis) +
             (einer ? ' und ' + einer + ' · ' + preis + ' = ' + (einer * preis) + '.' : '.')
    };
  },
  // Schulweg hin und zurück
  function () {
    const weg = zufall(4, 10) * 10 + zufallsElement([0, 5]);
    const tage = 5;
    return {
      frage: 'Ben wohnt ' + weg + ' m von der Schule weg. Er geht jeden Tag hin und zurück.\n' +
             'Wie viele Meter läuft er an ' + tage + ' Schultagen?',
      antwort: String(weg * 2 * tage),
      eingabe: 'zahl',
      einheit: 'm',
      hilfe: 'Hin und zurück an einem Tag: ' + weg + ' + ' + weg + ' = ' + (2 * weg) +
             ' m. An ' + tage + ' Tagen: ' + tage + ' · ' + (2 * weg) + ' m.'
    };
  },
  // Üben jeden Tag
  function () {
    const minuten = zufallsElement([10, 15, 20, 25, 30]);
    const ding = zufallsElement(['Flöte', 'Klavier', 'Lesen', 'Einmaleins']);
    return {
      frage: 'Emma übt jeden Tag ' + minuten + ' Minuten ' + ding + '.\n' +
             'Wie viele Minuten sind das in einer Woche?',
      antwort: String(minuten * 7),
      eingabe: 'zahl',
      einheit: 'min',
      hilfe: 'Eine Woche hat 7 Tage. Rechne 7 · ' + minuten + '.'
    };
  }
];

/* ============================================================
   6. GELD, ZEIT UND LÄNGEN
   ============================================================ */

const K3_GELD_ZEIT_LAENGEN = [
  // Euro und Cent
  function () {
    const euro = zufall(1, 9);
    const cent = zufall(1, 99);
    return {
      frage: 'Wie viele Cent sind ' + euro + ' € und ' + cent + ' ct?',
      antwort: String(euro * 100 + cent),
      eingabe: 'zahl',
      einheit: 'ct',
      hilfe: '1 € sind 100 ct. Also ' + euro + ' · 100 = ' + (euro * 100) + ' ct, plus ' + cent + ' ct.'
    };
  },
  function () {
    const cent = zufall(2, 9) * 100 + zufall(1, 99);
    return {
      frage: cent + ' ct sind wie viele Euro?\nSchreibe es so: 3,45',
      antwort: euroText(cent),
      eingabe: 'zahl',
      einheit: '€',
      hilfe: 'Immer 100 ct sind 1 €. Setze das Komma zwei Stellen von rechts.'
    };
  },
  // Wechselgeld mit Komma
  function () {
    const schein = zufallsElement([5, 10, 20]);
    const preis = zufall(105, schein * 100 - 25);
    return {
      frage: 'Ein Spiel kostet ' + euroText(preis) + ' €. Du bezahlst mit ' + schein + ' €.\n' +
             'Wie viel Geld bekommst du zurück?',
      antwort: euroText(schein * 100 - preis),
      eingabe: 'zahl',
      einheit: '€',
      hilfe: 'Rechne in Cent: ' + (schein * 100) + ' ct − ' + preis + ' ct = ' + (schein * 100 - preis) +
             ' ct. Dann wieder in Euro mit Komma.'
    };
  },
  // Uhrzeit: wann ist es zu Ende?
  function () {
    const start = zufall(7, 18);
    const startMin = zufallsElement([0, 15, 30, 45]);
    const dauer = zufallsElement([30, 45, 60, 75, 90, 120]);
    const gesamt = start * 60 + startMin + dauer;
    const endeStd = Math.floor(gesamt / 60);
    const endeMin = gesamt % 60;
    return {
      frage: 'Der Film beginnt um ' + start + ':' + String(startMin).padStart(2, '0') +
             ' Uhr und dauert ' + dauer + ' Minuten.\nWann ist er zu Ende? (z. B. 17:30)',
      antwort: endeStd + ':' + String(endeMin).padStart(2, '0'),
      eingabe: 'uhrzeit',
      hilfe: 'Eine Stunde hat 60 Minuten. ' + dauer + ' Minuten sind ' +
             Math.floor(dauer / 60) + ' Stunde(n) und ' + (dauer % 60) + ' Minuten.'
    };
  },
  // Zeitspanne: wie lange dauert es?
  function () {
    const std = zufall(8, 17);
    const min = zufall(0, 11) * 5;
    const dauer = zufall(2, 11) * 5;
    const ende = std * 60 + min + dauer;
    const uhr = function (m) { return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };
    const vollStunde = (std + 1) * 60;
    return {
      frage: 'Die Turnstunde geht von ' + uhr(std * 60 + min) + ' Uhr bis ' + uhr(ende) + ' Uhr.\n' +
             'Wie viele Minuten dauert sie?',
      antwort: String(dauer),
      eingabe: 'zahl',
      einheit: 'min',
      hilfe: ende > vollStunde
        ? 'Erst bis zur vollen Stunde: von ' + uhr(std * 60 + min) + ' bis ' + uhr(vollStunde) + ' sind ' +
          (vollStunde - std * 60 - min) + ' Minuten. Dann noch bis ' + uhr(ende) + '.'
        : 'Zähle die Minuten von ' + uhr(std * 60 + min) + ' bis ' + uhr(ende) + '.'
    };
  },
  function () {
    const art = zufall(1, 3);
    if (art === 1) {
      const std = zufall(2, 9);
      return {
        frage: 'Wie viele Minuten sind ' + std + ' Stunden?',
        antwort: String(std * 60),
        eingabe: 'zahl',
        einheit: 'min',
        hilfe: 'Eine Stunde hat 60 Minuten. Rechne ' + std + ' · 60.'
      };
    }
    if (art === 2) {
      const min = zufall(2, 9);
      return {
        frage: 'Wie viele Sekunden sind ' + min + ' Minuten?',
        antwort: String(min * 60),
        eingabe: 'zahl',
        einheit: 's',
        hilfe: 'Eine Minute hat 60 Sekunden. Rechne ' + min + ' · 60.'
      };
    }
    const wochen = zufall(2, 9);
    return {
      frage: 'Wie viele Tage sind ' + wochen + ' Wochen?',
      antwort: String(wochen * 7),
      eingabe: 'zahl',
      einheit: 'Tage',
      hilfe: 'Eine Woche hat 7 Tage. Rechne ' + wochen + ' · 7.'
    };
  },
  // Längen umrechnen
  function () {
    const art = zufall(1, 3);
    if (art === 1) {
      const m = zufall(2, 9);
      return {
        frage: 'Wie viele Zentimeter sind ' + m + ' m?',
        antwort: String(m * 100),
        eingabe: 'zahl',
        einheit: 'cm',
        hilfe: '1 m sind 100 cm. Rechne ' + m + ' · 100.'
      };
    }
    if (art === 2) {
      const cm = zufall(2, 30);
      return {
        frage: 'Wie viele Millimeter sind ' + cm + ' cm?',
        antwort: String(cm * 10),
        eingabe: 'zahl',
        einheit: 'mm',
        hilfe: '1 cm sind 10 mm. Rechne ' + cm + ' · 10.'
      };
    }
    const km = zufall(2, 9);
    return {
      frage: 'Wie viele Meter sind ' + km + ' km?',
      antwort: String(km * 1000),
      eingabe: 'zahl',
      einheit: 'm',
      hilfe: '1 km sind 1000 m.'
    };
  },
  // Gemischte Längen: 3 m 45 cm
  function () {
    const m = zufall(1, 9);
    const cm = zufallsElement([zufall(1, 9), zufall(10, 99), zufall(10, 99)]);
    return {
      frage: m + ' m ' + cm + ' cm = ? cm',
      antwort: String(m * 100 + cm),
      eingabe: 'zahl',
      einheit: 'cm',
      hilfe: m + ' m sind ' + (m * 100) + ' cm. Dazu noch ' + cm + ' cm.' +
             (cm < 10 ? ' Achtung: ' + cm + ' cm sind nur Einer — da gehört eine 0 dazwischen!' : '')
    };
  },
  // Was fehlt bis zum Meter oder Kilometer?
  function () {
    if (Math.random() < 0.5) {
      const cm = zufall(5, 95);
      return {
        frage: cm + ' cm + ___ cm = 1 m',
        antwort: String(100 - cm),
        eingabe: 'zahl',
        einheit: 'cm',
        hilfe: '1 m sind 100 cm. Rechne 100 − ' + cm + '.'
      };
    }
    const m = zufall(1, 19) * 50;
    return {
      frage: m + ' m + ___ m = 1 km',
      antwort: String(1000 - m),
      eingabe: 'zahl',
      einheit: 'm',
      hilfe: '1 km sind 1000 m. Rechne 1000 − ' + m + '.'
    };
  },
  // Längen vergleichen — mal ist das eine länger, mal das andere
  function () {
    const meter = zufall(2, 8);
    const unterschied = zufall(1, 99);
    const cmGewinnt = Math.random() < 0.5;
    const zentimeter = meter * 100 + (cmGewinnt ? unterschied : -unterschied);
    return {
      frage: 'Was ist länger: ' + meter + ' m oder ' + zentimeter + ' cm?\n' +
             'Antworte mit "m" oder "cm".',
      antwort: cmGewinnt ? 'cm' : 'm',
      eingabe: 'text',
      hilfe: 'Rechne beides in cm um: ' + meter + ' m sind ' + (meter * 100) + ' cm.'
    };
  }
];

/* ============================================================
   7. GEWICHTE — Gramm und Kilogramm
   ============================================================ */

/* Was wiegt etwa wie viel? Zum Schätzen, ob g oder kg passt. */
const GEWICHT_DINGE = [
  { ding: 'Ein Apfel', wert: 150, einheit: 'g' },
  { ding: 'Eine Tafel Schokolade', wert: 100, einheit: 'g' },
  { ding: 'Ein Päckchen Butter', wert: 250, einheit: 'g' },
  { ding: 'Ein Ei', wert: 60, einheit: 'g' },
  { ding: 'Ein Brief', wert: 20, einheit: 'g' },
  { ding: 'Eine Erdbeere', wert: 15, einheit: 'g' },
  { ding: 'Ein Bleistift', wert: 5, einheit: 'g' },
  { ding: 'Eine Banane', wert: 120, einheit: 'g' },
  { ding: 'Ein Fahrrad', wert: 12, einheit: 'kg' },
  { ding: 'Ein voller Schulranzen', wert: 5, einheit: 'kg' },
  { ding: 'Ein Hund', wert: 25, einheit: 'kg' },
  { ding: 'Ein Kind aus der 3. Klasse', wert: 28, einheit: 'kg' },
  { ding: 'Eine Wassermelone', wert: 4, einheit: 'kg' },
  { ding: 'Ein Sack Kartoffeln', wert: 10, einheit: 'kg' },
  { ding: 'Eine Katze', wert: 4, einheit: 'kg' },
  { ding: 'Ein Kürbis', wert: 3, einheit: 'kg' }
];

const K3_GEWICHTE = [
  // kg in g
  function () {
    const kg = zufall(2, 9);
    return {
      frage: kg + ' kg = ? g',
      antwort: String(kg * 1000),
      eingabe: 'zahl',
      einheit: 'g',
      hilfe: '1 kg sind 1000 g. Also ' + kg + ' kg = ' + kg + ' · 1000 g.'
    };
  },
  // g in kg
  function () {
    const kg = zufall(2, 9);
    return {
      frage: (kg * 1000) + ' g = ? kg',
      antwort: String(kg),
      eingabe: 'zahl',
      einheit: 'kg',
      hilfe: 'Immer 1000 g sind 1 kg. Wie oft steckt 1000 in ' + (kg * 1000) + '?'
    };
  },
  // Gemischt: 2 kg 350 g = ? g
  function () {
    const kg = zufall(1, 9);
    const g = zufallsElement([zufall(1, 19) * 50, zufall(10, 990), zufall(1, 9) * 10]);
    return {
      frage: kg + ' kg ' + g + ' g = ? g',
      antwort: String(kg * 1000 + g),
      eingabe: 'zahl',
      einheit: 'g',
      hilfe: kg + ' kg sind ' + (kg * 1000) + ' g. Dazu noch ' + g + ' g.' +
             (g < 100 ? ' Achtung: ' + g + ' g hat keine Hunderter — da gehört eine 0 dazwischen!' : '')
    };
  },
  // Andersherum: 4750 g = 4 kg ? g
  function () {
    const kg = zufall(1, 9);
    const g = zufallsElement([zufall(1, 19) * 50, zufall(10, 990)]);
    return {
      frage: (kg * 1000 + g) + ' g = ' + kg + ' kg und ? g',
      antwort: String(g),
      eingabe: 'zahl',
      einheit: 'g',
      hilfe: kg + ' kg sind ' + (kg * 1000) + ' g. Was bleibt übrig? ' + (kg * 1000 + g) + ' − ' + (kg * 1000) + '.'
    };
  },
  // Halbe, Viertel, Dreiviertel
  function () {
    const teile = [
      { wort: 'Ein halbes Kilogramm (½ kg)', g: 500, tipp: 'Die Hälfte von 1000 g.' },
      { wort: 'Ein Viertelkilogramm (¼ kg)', g: 250, tipp: 'Ein Viertel von 1000 g: 1000 : 4.' },
      { wort: 'Ein Dreiviertelkilogramm (¾ kg)', g: 750, tipp: 'Drei Viertel: 250 g + 250 g + 250 g.' },
      { wort: 'Eineinhalb Kilogramm (1½ kg)', g: 1500, tipp: '1 kg und ein halbes: 1000 g + 500 g.' },
      { wort: 'Zweieinhalb Kilogramm (2½ kg)', g: 2500, tipp: '2 kg und ein halbes: 2000 g + 500 g.' },
      { wort: 'Zwei halbe Kilogramm', g: 1000, tipp: 'Zwei Hälften sind ein Ganzes.' },
      { wort: 'Drei Viertelkilogramm', g: 750, tipp: 'Ein Viertel sind 250 g, drei davon: 3 · 250 g.' }
    ];
    const t = zufallsElement(teile);
    return {
      frage: t.wort + ' = ? g',
      antwort: String(t.g),
      eingabe: 'zahl',
      einheit: 'g',
      hilfe: '1 kg sind 1000 g. ' + t.tipp
    };
  },
  // Ergänzen bis 1 kg
  function () {
    const g = zufallsElement([zufall(1, 19) * 50, zufall(11, 99) * 10, zufall(101, 989)]);
    return {
      frage: g + ' g + ___ g = 1 kg',
      antwort: String(1000 - g),
      eingabe: 'zahl',
      einheit: 'g',
      hilfe: '1 kg sind 1000 g. Was fehlt von ' + g + ' bis 1000? Rechne 1000 − ' + g + '.'
    };
  },
  // Gewichtsstücke auf der Waage zusammenzählen
  function () {
    const stuecke = [];
    const anzahl = zufall(3, 5);
    for (let i = 0; i < anzahl; i++) stuecke.push(zufallsElement([500, 200, 200, 100, 50, 20, 10, 1000]));
    stuecke.sort(function (a, b) { return b - a; });
    const summe = stuecke.reduce(function (s, x) { return s + x; }, 0);
    return {
      frage: 'Auf der Waage liegen diese Gewichtsstücke:\n' +
             stuecke.map(gewichtText).join(', ') + '\nWie viel Gramm sind das zusammen?',
      antwort: String(summe),
      eingabe: 'zahl',
      einheit: 'g',
      hilfe: 'Rechne alles in Gramm (1 kg = 1000 g) und zähle der Reihe nach zusammen.'
    };
  },
  // Die Waage ins Gleichgewicht bringen
  function () {
    const links = zufallsElement([1000, 1000, 2000, 1500]);
    const schon = [zufallsElement([500, 200, 100]), zufallsElement([200, 100, 50, 20])];
    const summe = schon[0] + schon[1];
    return {
      frage: 'Links auf der Waage liegt ' + gewichtText(links) + '. Rechts liegen schon ' +
             schon[0] + ' g und ' + schon[1] + ' g.\nWie viel Gramm fehlen rechts noch, ' +
             'damit die Waage gerade steht?',
      antwort: String(links - summe),
      eingabe: 'zahl',
      einheit: 'g',
      hilfe: 'Rechts sind schon ' + schon[0] + ' g + ' + schon[1] + ' g = ' + summe + ' g. ' +
             gewichtText(links) + ' sind ' + links + ' g. Was fehlt bis ' + links + '?'
    };
  },
  // Was ist schwerer?
  function () {
    const kg = zufall(1, 5);
    const art = zufall(1, 3);
    const g = art === 1 ? kg * 1000 + zufall(1, 9) * 50
            : art === 2 ? kg * 1000 - zufall(1, 9) * 50
            : kg * 1000;
    const antwort = g > kg * 1000 ? 'g' : g < kg * 1000 ? 'kg' : 'gleich';
    return {
      frage: 'Was ist schwerer: ' + kg + ' kg oder ' + g + ' g?\n' +
             'Antworte mit "kg", "g" oder "gleich".',
      antwort: antwort,
      eingabe: 'text',
      hilfe: 'Rechne beides in Gramm um: ' + kg + ' kg sind ' + (kg * 1000) + ' g. Vergleiche dann mit ' + g + ' g.'
    };
  },
  // Welches Paket ist am schwersten?
  function () {
    let werte;
    do {
      const basis = zufall(1, 3) * 1000;
      werte = [basis + zufall(1, 9) * 50, basis + zufall(1, 9) * 50, basis + zufall(1, 9) * 50];
    } while (new Set(werte).size < 3);
    const leichteste = Math.random() < 0.4;
    const ziel = leichteste ? Math.min.apply(null, werte) : Math.max.apply(null, werte);
    const namen = ['A', 'B', 'C'];
    // Mal steht das Gewicht in g, mal in kg und g da
    const texte = werte.map(function (w, i) { return namen[i] + ': ' + (i === 1 ? w + ' g' : gewichtText(w)); });
    return {
      frage: 'Welches Paket ist am ' + (leichteste ? 'leichtesten' : 'schwersten') + '?\n' +
             texte.join('   ') + '\nAntworte mit A, B oder C.',
      antwort: namen[werte.indexOf(ziel)],
      eingabe: 'text',
      hilfe: 'Schreibe alle Gewichte in Gramm: ' + werte.map(function (w, i) {
        return namen[i] + ' = ' + w + ' g';
      }).join(', ') + '.'
    };
  },
  // g oder kg?
  function () {
    const d = zufallsElement(GEWICHT_DINGE);
    return {
      frage: d.ding + ' wiegt etwa ' + d.wert + ' ___.\nPasst "g" oder "kg"?',
      antwort: d.einheit,
      eingabe: 'text',
      hilfe: d.einheit === 'g'
        ? d.wert + ' kg wären viel zu schwer — schon 1 kg wiegen 4 Päckchen Butter. Leichte Dinge wiegt man in Gramm.'
        : d.wert + ' g wären viel zu leicht — eine Tafel Schokolade wiegt schon 100 g. Schwere Dinge wiegt man in Kilogramm.'
    };
  },
  // Plus und Minus mit Gewichten
  function () {
    if (Math.random() < 0.5) {
      const a = zufall(1, 15) * 50, b = zufall(1, 19) * 50;
      return {
        frage: gewichtText(a) + ' + ' + gewichtText(b) + ' = ? g',
        antwort: String(a + b),
        eingabe: 'zahl',
        einheit: 'g',
        hilfe: 'Zähle die Gramm zusammen: ' + a + ' g + ' + b + ' g.'
      };
    }
    const a = zufall(2, 5) * 1000, b = zufall(1, 19) * 50 + zufallsElement([0, 1000]);
    return {
      frage: gewichtText(a) + ' − ' + gewichtText(b) + ' = ? g',
      antwort: String(a - b),
      eingabe: 'zahl',
      einheit: 'g',
      hilfe: 'Rechne erst alles in Gramm: ' + a + ' g − ' + b + ' g.'
    };
  }
];

/* ============================================================
   8. SACHAUFGABEN MIT GEWICHTEN
   ============================================================ */

const EINKAUF_GEWICHTE = [
  { ding: 'Butter', g: 250 }, { ding: 'Mehl', g: 1000 }, { ding: 'Zucker', g: 500 },
  { ding: 'Nudeln', g: 500 }, { ding: 'Käse', g: 200 }, { ding: 'Äpfel', g: 750 },
  { ding: 'Kartoffeln', g: 2000 }, { ding: 'Reis', g: 1000 }, { ding: 'Möhren', g: 500 },
  { ding: 'Kaffee', g: 250 }, { ding: 'Trauben', g: 400 }, { ding: 'Quark', g: 250 }
];

const K3_SACH_GEWICHTE = [
  // Einkaufstasche
  function () {
    const dinge = mischen(EINKAUF_GEWICHTE.slice()).slice(0, zufall(3, 4));
    const summe = dinge.reduce(function (s, d) { return s + d.g; }, 0);
    const name = zufallsElement(['Mama', 'Papa', 'Oma', 'Opa', 'Tante Lisa']);
    return {
      frage: name + ' kauft ein: ' + dinge.map(function (d) { return gewichtText(d.g) + ' ' + d.ding; }).join(', ') + '.\n' +
             'Wie viel Gramm sind in der Einkaufstasche?',
      antwort: String(summe),
      eingabe: 'zahl',
      einheit: 'g',
      hilfe: 'Schreibe alles in Gramm und zähle zusammen: ' +
             dinge.map(function (d) { return d.g + ' g'; }).join(' + ') + '.'
    };
  },
  // Mehrere gleiche Packungen
  function () {
    const sorte = zufallsElement([
      { ding: 'Packungen Mehl', jede: 'Jede', g: [500, 1000] },
      { ding: 'Tüten Nüsse', jede: 'Jede', g: [125, 200, 250] },
      { ding: 'Becher Joghurt', jede: 'Jeder', g: [150, 250, 500] },
      { ding: 'Dosen Mais', jede: 'Jede', g: [150, 300] },
      { ding: 'Päckchen Butter', jede: 'Jedes', g: [250] },
      { ding: 'Gläser Honig', jede: 'Jedes', g: [250, 500] }
    ]);
    const packung = zufallsElement(sorte.g);
    const anzahl = zufall(2, 8);
    const gesamt = packung * anzahl;
    const inKg = gesamt % 1000 === 0 && Math.random() < 0.6;
    return {
      frage: 'Im Regal stehen ' + anzahl + ' ' + sorte.ding + '. ' + sorte.jede + ' wiegt ' + packung + ' g.\n' +
             'Wie schwer sind sie zusammen' + (inKg ? ' — in Kilogramm?' : '?'),
      antwort: String(inKg ? gesamt / 1000 : gesamt),
      eingabe: 'zahl',
      einheit: inKg ? 'kg' : 'g',
      hilfe: 'Rechne ' + anzahl + ' · ' + packung + ' g = ' + gesamt + ' g.' +
             (inKg ? ' 1000 g sind 1 kg.' : '')
    };
  },
  // Wie viel schwerer?
  function () {
    const tiere = [
      { gross: 'der Hund', klein: 'die Katze', von: 12, bis: 35, kVon: 2, kBis: 6 },
      { gross: 'das Pony', klein: 'der Hund', von: 150, bis: 300, kVon: 15, kBis: 40 },
      { gross: 'der Hase' }
    ];
    const gross = function (t) { return t.charAt(0).toUpperCase() + t.slice(1); };
    const t = zufallsElement(tiere);
    if (!t.klein) {
      const hase = 2000 + zufall(1, 19) * 50, schwein = zufall(8, 19) * 50;
      return {
        frage: 'Der Hase wiegt ' + gewichtText(hase) + ', das Meerschweinchen ' + schwein + ' g.\n' +
               'Wie viel Gramm ist der Hase schwerer?',
        antwort: String(hase - schwein),
        eingabe: 'zahl',
        einheit: 'g',
        hilfe: gewichtText(hase) + ' sind ' + hase + ' g. Rechne ' + hase + ' g − ' + schwein + ' g.'
      };
    }
    const g = zufall(t.von, t.bis), k = zufall(t.kVon, t.kBis);
    return {
      frage: gross(t.gross) + ' wiegt ' + g + ' kg, ' + t.klein + ' ' + k + ' kg.\n' +
             'Wie viel Kilogramm ist ' + t.gross + ' schwerer?',
      antwort: String(g - k),
      eingabe: 'zahl',
      einheit: 'kg',
      hilfe: 'Den Unterschied findest du mit Minus: ' + g + ' kg − ' + k + ' kg.'
    };
  },
  // Rucksack: wie viel darf noch hinein?
  function () {
    const grenze = zufallsElement([3, 4, 5]) * 1000;
    const sachen = mischen([
      { ding: 'Trinkflasche', g: zufallsElement([500, 750]) },
      { ding: 'Brotdose', g: zufallsElement([250, 300, 400]) },
      { ding: 'Buch', g: zufallsElement([350, 400, 600]) },
      { ding: 'Regenjacke', g: zufallsElement([450, 500, 650]) },
      { ding: 'Federmäppchen', g: zufallsElement([150, 200, 250]) }
    ]).slice(0, 3);
    const summe = sachen.reduce(function (s, d) { return s + d.g; }, 0);
    return {
      frage: 'Für den Ausflug darf der Rucksack höchstens ' + gewichtText(grenze) + ' wiegen.\n' +
             'Drin sind schon: ' + sachen.map(function (d) { return d.ding + ' ' + d.g + ' g'; }).join(', ') + '.\n' +
             'Wie viel Gramm darf noch hinein?',
      antwort: String(grenze - summe),
      eingabe: 'zahl',
      einheit: 'g',
      hilfe: 'Erst zusammenzählen: ' + sachen.map(function (d) { return d.g; }).join(' + ') + ' = ' + summe +
             ' g. Dann ' + grenze + ' g − ' + summe + ' g.'
    };
  },
  // Kuchenrezept, auch für mehrere Kuchen
  function () {
    const mehl = zufallsElement([200, 250, 300]);
    const zucker = zufallsElement([100, 125, 150]);
    const butter = zufallsElement([100, 125, 200]);
    const einer = mehl + zucker + butter;
    const kuchen = zufall(1, 3);
    return {
      frage: 'Für einen Kuchen braucht man ' + mehl + ' g Mehl, ' + zucker + ' g Zucker und ' + butter + ' g Butter.\n' +
             (kuchen === 1 ? 'Wie viel Gramm sind das zusammen?'
                           : 'Lukas backt ' + kuchen + ' Kuchen. Wie viel Gramm braucht er von allem zusammen?'),
      antwort: String(einer * kuchen),
      eingabe: 'zahl',
      einheit: 'g',
      hilfe: 'Für einen Kuchen: ' + mehl + ' + ' + zucker + ' + ' + butter + ' = ' + einer + ' g.' +
             (kuchen > 1 ? ' Für ' + kuchen + ' Kuchen: ' + kuchen + ' · ' + einer + ' g.' : '')
    };
  },
  // Gerecht aufteilen
  function () {
    const tueten = zufallsElement([2, 4, 5]);
    const jede = zufallsElement([100, 200, 250, 300, 400, 500]);
    const gesamt = tueten * jede;
    const ding = zufallsElement(['Bonbons', 'Nüsse', 'Kirschen', 'Erdbeeren']);
    return {
      frage: gewichtText(gesamt) + ' ' + ding + ' werden gleichmäßig auf ' + tueten + ' Tüten verteilt.\n' +
             'Wie viel Gramm kommen in jede Tüte?',
      antwort: String(jede),
      eingabe: 'zahl',
      einheit: 'g',
      hilfe: gewichtText(gesamt) + ' sind ' + gesamt + ' g. Rechne ' + gesamt + ' : ' + tueten + '.'
    };
  },
  // Die Wippe
  function () {
    const papa = zufall(75, 95);
    const mia = zufall(22, 35), ben = zufall(20, 35);
    return {
      frage: 'Auf der einen Seite der Wippe sitzt Papa, er wiegt ' + papa + ' kg.\n' +
             'Auf der anderen Seite sitzen Mia (' + mia + ' kg) und Ben (' + ben + ' kg).\n' +
             'Wie viele Kilogramm fehlen den Kindern, damit die Wippe gerade ist?',
      antwort: String(papa - mia - ben),
      eingabe: 'zahl',
      einheit: 'kg',
      hilfe: 'Mia und Ben zusammen: ' + mia + ' + ' + ben + ' = ' + (mia + ben) + ' kg. Dann ' +
             papa + ' − ' + (mia + ben) + '.'
    };
  },
  // Der Aufzug
  function () {
    const grenze = zufallsElement([400, 450, 500, 630]);
    const leute = [];
    for (let i = 0; i < 4; i++) leute.push(zufall(25, 85));
    const summe = leute.reduce(function (s, x) { return s + x; }, 0);
    return {
      frage: 'Ein Aufzug darf höchstens ' + grenze + ' kg tragen. Drin stehen 4 Leute: ' +
             leute.join(' kg, ') + ' kg.\nWie viele Kilogramm dürfen noch dazukommen?',
      antwort: String(grenze - summe),
      eingabe: 'zahl',
      einheit: 'kg',
      hilfe: 'Erst alle zusammen: ' + leute.join(' + ') + ' = ' + summe + ' kg. Dann ' +
             grenze + ' − ' + summe + '.'
    };
  },
  // Kisten auf dem Markt
  function () {
    const kiste = zufall(4, 9);
    const anzahl = zufall(3, 9);
    const obst = zufallsElement(['Äpfeln', 'Birnen', 'Tomaten', 'Kartoffeln', 'Orangen']);
    if (Math.random() < 0.5) {
      return {
        frage: 'Eine Kiste mit ' + obst + ' wiegt ' + kiste + ' kg.\n' +
               'Wie schwer sind ' + anzahl + ' Kisten?',
        antwort: String(kiste * anzahl),
        eingabe: 'zahl',
        einheit: 'kg',
        hilfe: 'Rechne ' + anzahl + ' · ' + kiste + ' kg.'
      };
    }
    return {
      frage: 'Auf dem Markt stehen Kisten mit ' + obst + '. Zusammen wiegen sie ' + (kiste * anzahl) + ' kg.\n' +
             'Jede Kiste wiegt ' + kiste + ' kg. Wie viele Kisten sind es?',
      antwort: String(anzahl),
      eingabe: 'zahl',
      einheit: 'Kisten',
      hilfe: 'Wie oft passt ' + kiste + ' in ' + (kiste * anzahl) + '? Rechne ' + (kiste * anzahl) + ' : ' + kiste + '.'
    };
  },
  // Zweischrittig: mehrere Packungen und noch etwas dazu
  function () {
    const packung = zufallsElement([250, 500]);
    const anzahl = zufall(2, 4);
    const extra = zufallsElement([1000, 2000, 1500]);
    const gesamt = packung * anzahl + extra;
    return {
      frage: 'Oma kauft ' + anzahl + ' Packungen Mehl zu je ' + packung + ' g und ' + gewichtText(extra) + ' Zucker.\n' +
             'Wie viel Gramm wiegt ihr Einkauf?',
      antwort: String(gesamt),
      eingabe: 'zahl',
      einheit: 'g',
      hilfe: 'Erst das Mehl: ' + anzahl + ' · ' + packung + ' g = ' + (packung * anzahl) + ' g. Dann ' +
             gewichtText(extra) + ' = ' + extra + ' g dazu.'
    };
  }
];

/* ============================================================
   DIE LEKTIONEN ANMELDEN
   ============================================================ */

lektion('klasse3', 'plus-minus', {
  titel: 'Plus und Minus bis 1000',
  symbol: '➕',
  beschreibung: 'Im Kopf und Schritt für Schritt: mit und ohne Übergang, ergänzen, überschlagen, Zahlenmauern.',
  macheAufgabe: eineVon(K3_PLUS_MINUS_GEWICHTET),
  testZeitSek: 360
});

lektion('klasse3', 'schriftlich', {
  titel: 'Schriftlich plus und minus',
  symbol: '📝',
  beschreibung: 'Untereinander rechnen mit Übertrag — nach einem Fehler siehst du den ganzen Rechenweg.',
  macheAufgabe: eineVon(K3_SCHRIFTLICH),
  testZeitSek: 600
});

lektion('klasse3', 'einmaleins', {
  titel: 'Das kleine Einmaleins',
  symbol: '✖️',
  beschreibung: 'Mal und geteilt, Umkehraufgaben, Zehnerzahlen und Zerlegen wie bei 6 · 23.',
  macheAufgabe: eineVon(K3_EINMALEINS),
  testZeitSek: 300
});

lektion('klasse3', 'division-rest', {
  titel: 'Teilen mit Rest',
  symbol: '➗',
  beschreibung: 'Wie oft passt es hinein — und was bleibt übrig? Auch: Wie viele Autos braucht man?',
  macheAufgabe: eineVon(K3_DIVISION_REST),
  testZeitSek: 300
});

lektion('klasse3', 'sachaufgaben', {
  titel: 'Sachaufgaben',
  symbol: '📖',
  beschreibung: 'Kleine Geschichten aus dem Alltag: einkaufen, teilen, vergleichen, mehrere Schritte.',
  macheAufgabe: eineVon(K3_SACHAUFGABEN),
  testZeitSek: 480
});

lektion('klasse3', 'geld-zeit-laengen', {
  titel: 'Geld, Zeit und Längen',
  symbol: '🕐',
  beschreibung: 'Euro und Cent mit Komma, Uhrzeiten und Zeitspannen, Meter, Zentimeter und Kilometer.',
  macheAufgabe: eineVon(K3_GELD_ZEIT_LAENGEN),
  testZeitSek: 420
});

lektion('klasse3', 'gewichte', {
  titel: 'Gewichte',
  symbol: '⚖️',
  beschreibung: 'Gramm und Kilogramm: umrechnen, halbe und viertel Kilos, Waage, vergleichen und schätzen.',
  macheAufgabe: eineVon(K3_GEWICHTE),
  testZeitSek: 420
});

lektion('klasse3', 'sachaufgaben-gewichte', {
  titel: 'Sachaufgaben mit Gewichten',
  symbol: '🧺',
  beschreibung: 'Einkaufstasche, Rucksack, Kuchenrezept, Wippe und Aufzug — wie schwer ist das?',
  macheAufgabe: eineVon(K3_SACH_GEWICHTE),
  testZeitSek: 540
});
