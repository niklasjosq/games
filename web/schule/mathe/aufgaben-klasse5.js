/* ============================================================
   MATHE 5. KLASSE (etwa 10 Jahre)

   Stoff: große Zahlen, schriftlich multiplizieren und dividieren
   (mit Rechenweg), Klammern und Rechenregeln, Brüche,
   Dezimalzahlen, Einheiten umrechnen und Geometrie
   (Umfang und Fläche).
   ============================================================ */

/* Eine Zahl bis 999 999 als Wort: 340507 -> "dreihundertvierzigtausendfünfhundertsieben" */
const ZW_EINER = ['', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun'];
const ZW_ZEHN = ['zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn',
                 'siebzehn', 'achtzehn', 'neunzehn'];
const ZW_ZEHNER = ['', '', 'zwanzig', 'dreißig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig',
                   'achtzig', 'neunzig'];

function zahlwortBis999(n) {
  const h = Math.floor(n / 100), r = n % 100;
  let w = h ? ZW_EINER[h] + 'hundert' : '';
  if (r >= 20) w += (r % 10 ? ZW_EINER[r % 10] + 'und' : '') + ZW_ZEHNER[Math.floor(r / 10)];
  else if (r >= 10) w += ZW_ZEHN[r - 10];
  else if (r > 0) w += ZW_EINER[r];
  return w;
}

function zahlwort(n) {
  const tausend = Math.floor(n / 1000), rest = n % 1000;
  let w = tausend ? zahlwortBis999(tausend) + 'tausend' : '';
  if (rest) w += zahlwortBis999(rest) + (rest % 100 === 1 ? 's' : '');   // …eins am Ende
  return w || 'null';
}

/* Römische Zahlen bis 3999 */
const ROEMISCH = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'],
                  [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];

function roemisch(n) {
  let s = '';
  for (const [wert, zeichen] of ROEMISCH) {
    while (n >= wert) { s += zeichen; n -= wert; }
  }
  return s;
}

/* 1994 -> "1000 = M, 900 = CM, 90 = XC, 4 = IV" */
function roemischZerlegt(n) {
  const teile = [];
  for (let stelle = 1000; stelle >= 1; stelle /= 10) {
    const t = Math.floor(n / stelle) % 10 * stelle;
    if (t) teile.push(t + ' = ' + roemisch(t));
  }
  return teile.join(', ');
}

/* ============================================================
   1. GROSSE ZAHLEN
   ============================================================ */

const K5_GROSSE_ZAHLEN = [
  // Stellenwert
  function () {
    const zahl = zufall(100000, 999999);
    const stellen = [
      { name: 'Hunderttausender', teiler: 100000 },
      { name: 'Zehntausender', teiler: 10000 },
      { name: 'Tausender', teiler: 1000 },
      { name: 'Hunderter', teiler: 100 },
      { name: 'Zehner', teiler: 10 }
    ];
    const s = zufallsElement(stellen);
    return {
      frage: 'Welche Ziffer steht bei ' + mitPunkten(zahl) + ' an der ' + s.name + '-Stelle?',
      antwort: String(Math.floor(zahl / s.teiler) % 10),
      eingabe: 'zahl',
      hilfe: 'Zähle von rechts: Einer, Zehner, Hunderter, Tausender, Zehntausender, Hunderttausender.'
    };
  },
  // Runden
  function () {
    const zahl = zufall(10000, 999999);
    const auf = zufallsElement([
      { name: 'Tausender', teiler: 1000 },
      { name: 'Zehntausender', teiler: 10000 },
      { name: 'Hunderter', teiler: 100 }
    ]);
    return {
      frage: 'Runde ' + mitPunkten(zahl) + ' auf ' + auf.name + '.',
      antwort: String(Math.round(zahl / auf.teiler) * auf.teiler),
      eingabe: 'zahl',
      hilfe: 'Schau auf die Stelle rechts daneben: ab 5 wird aufgerundet, sonst abgerundet.'
    };
  },
  // Plus und Minus mit großen Zahlen.
  // Beim Minus ist die erste Zahl immer die größere — negative
  // Ergebnisse kommen erst in einer späteren Klasse dran.
  function () {
    const plus = Math.random() < 0.5;
    const a = zufall(120000, 480000);
    const b = zufall(1000, plus ? 320000 : a - 1000);
    return {
      frage: mitPunkten(a) + (plus ? ' + ' : ' − ') + mitPunkten(b) + ' = ?',
      antwort: String(plus ? a + b : a - b),
      eingabe: 'zahl',
      hilfe: 'Schreibe die Zahlen stellenrichtig untereinander und rechne schriftlich.'
    };
  },
  // Vorgänger und Nachfolger
  function () {
    const zahl = zufall(10000, 999998);
    const nachfolger = Math.random() < 0.5;
    return {
      frage: 'Wie heißt der ' + (nachfolger ? 'Nachfolger' : 'Vorgänger') +
             ' von ' + mitPunkten(zahl) + '?',
      antwort: String(nachfolger ? zahl + 1 : zahl - 1),
      eingabe: 'zahl',
      hilfe: nachfolger ? 'Der Nachfolger ist eins mehr.' : 'Der Vorgänger ist eins weniger.'
    };
  },
  // Die größte von vier Zahlen
  function () {
    const zahlen = [];
    while (zahlen.length < 4) {
      const z = zufall(10000, 999999);
      if (!zahlen.includes(z)) zahlen.push(z);
    }
    const groesste = Math.random() < 0.5;
    return {
      frage: 'Welche Zahl ist die ' + (groesste ? 'größte' : 'kleinste') + '?\n' +
             zahlen.map(mitPunkten).join('   ·   '),
      antwort: String(groesste ? Math.max(...zahlen) : Math.min(...zahlen)),
      eingabe: 'zahl',
      hilfe: 'Vergleiche zuerst, wie viele Stellen die Zahlen haben, dann Stelle für Stelle von links.'
    };
  },
  // Zahl in Worten lesen
  function () {
    const tausender = zufall(2, 99);
    const rest = zufall(1, 999);
    const zahl = tausender * 1000 + rest;
    return {
      frage: 'Schreibe als Zahl:\n' + tausender + ' Tausender und ' + rest + ' Einer',
      antwort: String(zahl),
      eingabe: 'zahl',
      hilfe: '1 Tausender sind 1000. Rechne ' + tausender + ' · 1000 + ' + rest + '.'
    };
  },
  // Zahlwort lesen
  function () {
    const zahl = zufallsElement([zufall(1001, 99999), zufall(100001, 999999), zufall(10, 99) * 1000 + zufall(1, 99)]);
    return {
      frage: 'Schreibe als Zahl:\n' + zahlwort(zahl),
      antwort: String(zahl),
      eingabe: 'zahl',
      hilfe: 'Such das Wort „tausend“: Was davor steht, sind die Tausender, was danach kommt, ' +
             'der Rest. Fehlt eine Stelle, schreibst du eine 0.'
    };
  },
  // Römische Zahlen lesen
  function () {
    const zahl = zufallsElement([zufall(1, 99), zufall(100, 999), zufall(1900, 2030), zufall(1000, 3999)]);
    return {
      frage: 'Welche Zahl ist das?\n' + roemisch(zahl),
      antwort: String(zahl),
      eingabe: 'zahl',
      hilfe: 'I = 1, V = 5, X = 10, L = 50, C = 100, D = 500, M = 1000. Steht ein kleineres Zeichen ' +
             'vor einem größeren, wird es abgezogen (IV = 4, XC = 90). Hier: ' + roemischZerlegt(zahl) + '.'
    };
  },
  // Römische Zahlen schreiben
  function () {
    const zahl = zufallsElement([zufall(4, 49), zufall(50, 399), zufall(1990, 2030)]);
    return {
      frage: 'Schreibe ' + zahl + ' als römische Zahl.',
      antwort: roemisch(zahl),
      eingabe: 'text',
      hilfe: 'Zerlege die Zahl in Tausender, Hunderter, Zehner und Einer: ' + roemischZerlegt(zahl) + '.'
    };
  }
];

/* ============================================================
   2. SCHRIFTLICH MULTIPLIZIEREN
   ============================================================ */

/* Eine schriftliche Malaufgabe mit Rechenweg bauen */
function schriftlichMal(a, b, zusatz) {
  const einstellig = String(b).length === 1;
  return {
    frage: 'Rechne schriftlich:\n' + a + ' · ' + b + ' = ?',
    antwort: String(a * b),
    eingabe: 'zahl',
    hilfe: (einstellig
      ? 'Fang rechts an: jede Ziffer von ' + a + ' mal ' + b + '. Den Übertrag merkst du dir und zählst ihn bei der nächsten Stelle dazu.'
      : 'Nimm ' + a + ' nacheinander mit jeder Ziffer von ' + b + ' mal. Jede Zeile endet genau unter der Ziffer, ' +
        'mit der du gerade malnimmst — so rückt sie eine Stelle nach rechts. Zum Schluss alle Zeilen addieren.') +
      (zusatz ? ' ' + zusatz : ''),
    rechenweg: wegMultiplikation(a, b)
  };
}

/* Eine Zahl mit einer 0 in der Mitte: 305, 1058, 2704 … */
function zahlMitNull(stellen) {
  const ziffern = [zufall(1, 9)];
  for (let i = 1; i < stellen; i++) ziffern.push(zufall(1, 9));
  ziffern[zufall(1, stellen - 2)] = 0;
  return Number(ziffern.join(''));
}

const K5_MULTIPLIZIEREN = [
  // dreistellig · einstellig
  function () { return schriftlichMal(zufall(123, 989), zufall(3, 9)); },
  // vierstellig · einstellig
  function () { return schriftlichMal(zufall(1023, 9876), zufall(3, 9)); },
  // dreistellig · zweistellig
  function () { return schriftlichMal(zufall(123, 989), zufall(13, 98)); },
  function () { return schriftlichMal(zufall(123, 989), zufall(13, 98)); },
  // vierstellig · zweistellig
  function () { return schriftlichMal(zufall(1023, 9876), zufall(13, 89)); },
  // dreistellig · dreistellig
  function () { return schriftlichMal(zufall(123, 899), zufall(112, 789)); },
  // Achtung, Null! — im zweiten Faktor
  function () {
    const b = zahlMitNull(3);
    return schriftlichMal(zufall(123, 899), b,
      'Bei der 0 in ' + b + ' kommt eine 0 genau unter die 0 — rücke trotzdem weiter.');
  },
  // Achtung, Null! — im ersten Faktor
  function () {
    const a = zahlMitNull(zufall(3, 4));
    return schriftlichMal(a, zufall(12, 69),
      'Bei der 0 in ' + a + ' ist 0 · Ziffer = 0 — nur der Übertrag wird dort hingeschrieben.');
  },
  // Mit Endnullen geschickt rechnen
  function () {
    const a = zufall(12, 99), b = zufall(2, 9);
    const na = zufall(1, 2), nb = zufall(0, 3 - na);
    const fa = a * Math.pow(10, na), fb = b * Math.pow(10, nb);
    if (fb < 10) return K5_MULTIPLIZIEREN[8]();
    const nullen = na + nb;
    return {
      frage: 'Rechne geschickt:\n' + mitPunkten(fa) + ' · ' + mitPunkten(fb) + ' = ?',
      antwort: String(fa * fb),
      eingabe: 'zahl',
      hilfe: 'Lass die Nullen erst weg: ' + a + ' · ' + b + ' = ' + (a * b) + '. Dann hängst du alle ' +
             nullen + ' Nullen wieder an.'
    };
  },
  // Überschlagen
  function () {
    const a = zufall(150, 949), b = zufall(15, 94);
    const ra = Math.round(a / 100) * 100, rb = Math.round(b / 10) * 10;
    return {
      frage: 'Überschlage ' + a + ' · ' + b + ':\nRunde ' + a + ' auf Hunderter und ' + b +
             ' auf Zehner. Ungefähr wie viel kommt heraus?',
      antwort: String(ra * rb),
      eingabe: 'zahl',
      hilfe: a + ' ≈ ' + ra + ' und ' + b + ' ≈ ' + rb + '. Rechne ' + ra + ' · ' + rb +
             ': ' + (ra / 100) + ' · ' + (rb / 10) + ' = ' + (ra / 100 * rb / 10) + ', dann drei Nullen dran.'
    };
  },
  // Die erste Zeile verstehen
  function () {
    const a = zufall(123, 989), b = zufall(23, 98);
    if (b % 10 === 0) return K5_MULTIPLIZIEREN[10]();
    const zehner = Math.floor(b / 10);
    return {
      frage: 'Bei ' + a + ' · ' + b + ' rechnest du zuerst mit der ' + zehner + '.\n' +
             'Welche Zahl schreibst du in die erste Zeile?',
      antwort: String(a * zehner),
      eingabe: 'zahl',
      hilfe: 'Die erste Zeile ist ' + a + ' · ' + zehner + '. Weil die ' + zehner +
             ' ein Zehner ist, endet die Zeile unter der ' + zehner + ' — das ist schon die Verschiebung.',
      rechenweg: wegMultiplikation(a, b)
    };
  },
  // Sachaufgaben
  function () {
    const geschichten = [
      function () {
        const r = zufall(14, 32), p = zufall(16, 38);
        return { text: 'Ein Kinosaal hat ' + r + ' Reihen mit je ' + p + ' Plätzen.\nWie viele Plätze gibt es?',
                 a: r, b: p, einheit: 'Plätze' };
      },
      function () {
        const k = zufall(185, 420), t = zufall(12, 28);
        return { text: 'Eine Klassenfahrt kostet ' + k + ' € pro Kind. Es fahren ' + t + ' Kinder mit.\n' +
                       'Wie viel kostet die Fahrt für alle zusammen?', a: k, b: t, einheit: '€' };
      },
      function () {
        const p = zufall(64, 92);
        return { text: 'Ein Herz schlägt in Ruhe etwa ' + p + '-mal in der Minute.\nWie oft schlägt es in einer Stunde?',
                 a: p, b: 60, einheit: 'mal' };
      },
      function () {
        const km = zufall(712, 905), h = zufall(11, 14);
        return { text: 'Ein Flugzeug fliegt ' + km + ' km in einer Stunde.\nWie weit kommt es in ' + h + ' Stunden?',
                 a: km, b: h, einheit: 'km' };
      },
      function () {
        const bl = zufall(24, 48), pl = zufall(215, 640);
        return { text: 'Ein Stadion hat ' + bl + ' Blöcke mit je ' + pl + ' Sitzplätzen.\nWie viele Zuschauer passen hinein?',
                 a: pl, b: bl, einheit: 'Plätze' };
      },
      function () {
        const e = zufall(1250, 2480), w = zufall(12, 26);
        return { text: 'Eine Hühnerfarm sammelt jede Woche ' + e + ' Eier.\nWie viele Eier sind es in ' + w + ' Wochen?',
                 a: e, b: w, einheit: 'Eier' };
      }
    ];
    const g = zufallsElement(geschichten)();
    return {
      frage: g.text,
      antwort: String(g.a * g.b),
      eingabe: 'zahl',
      einheit: g.einheit,
      hilfe: 'Gleich viele, mehrmals: das ist eine Malaufgabe. Rechne ' + g.a + ' · ' + g.b + ' schriftlich.',
      rechenweg: wegMultiplikation(g.a, g.b)
    };
  }
];

/* ============================================================
   3. SCHRIFTLICH DIVIDIEREN
   ============================================================ */

/* Die Einmaleins-Reihe eines zweistelligen Teilers — hilft beim Schätzen */
function reiheVon(teiler) {
  const reihe = [];
  for (let i = 1; i <= 9; i++) reihe.push(teiler * i);
  return reihe.join(', ');
}

/* Eine schriftliche Divisionsaufgabe mit Rechenweg bauen */
function schriftlichGeteilt(dividend, teiler, zusatz) {
  const rest = dividend % teiler;
  const quotient = Math.floor(dividend / teiler);
  return {
    frage: 'Rechne schriftlich:\n' + dividend + ' : ' + teiler + ' = ?',
    antwort: rest ? quotient + ' R ' + rest : String(quotient),
    eingabe: rest ? 'rest' : 'zahl',
    hilfe: 'Von links nach rechts: Wie oft passt die ' + teiler + ' hinein? Malnehmen, abziehen, ' +
           'nächste Ziffer herunterholen.' +
           (teiler >= 10 ? ' Schreib dir die ' + teiler + 'er-Reihe auf: ' + reiheVon(teiler) + '.' : '') +
           (zusatz ? ' ' + zusatz : ''),
    rechenweg: wegDivision(dividend, teiler)
  };
}

const ZWEISTELLIGE_TEILER = [12, 13, 14, 15, 16, 18, 21, 23, 24, 25, 27, 32, 35, 36, 42, 45, 48, 54, 64, 75];

const K5_DIVIDIEREN = [
  // vierstellig : einstellig, geht auf
  function () {
    const t = zufall(3, 9), q = zufall(234, 1987);
    return schriftlichGeteilt(t * q, t);
  },
  function () {
    const t = zufall(3, 9), q = zufall(234, 1987);
    return schriftlichGeteilt(t * q, t);
  },
  // Achtung, Null im Ergebnis!
  function () {
    const t = zufall(3, 9), q = zahlMitNull(zufall(3, 4));
    return schriftlichGeteilt(t * q, t,
      'Achtung: Passt die ' + t + ' einmal nicht hinein, schreibst du eine 0 ins Ergebnis!');
  },
  // mit Rest, einstellig
  function () {
    const t = zufall(3, 9), q = zufall(123, 1456), r = zufall(1, t - 1);
    return schriftlichGeteilt(t * q + r, t);
  },
  // durch eine zweistellige Zahl, geht auf
  function () {
    const t = zufallsElement(ZWEISTELLIGE_TEILER), q = zufall(23, 389);
    return schriftlichGeteilt(t * q, t);
  },
  function () {
    const t = zufallsElement(ZWEISTELLIGE_TEILER), q = zufall(23, 389);
    return schriftlichGeteilt(t * q, t);
  },
  // durch eine zweistellige Zahl, mit Rest
  function () {
    const t = zufallsElement(ZWEISTELLIGE_TEILER), q = zufall(23, 289), r = zufall(1, t - 1);
    return schriftlichGeteilt(t * q + r, t);
  },
  // durch Zehnerzahlen: Nullen streichen
  function () {
    const t = zufall(2, 9), q = zufall(12, 389);
    const teiler = t * 10, dividend = teiler * q;
    return {
      frage: 'Rechne geschickt:\n' + dividend + ' : ' + teiler + ' = ?',
      antwort: String(q),
      eingabe: 'zahl',
      hilfe: 'Streiche bei beiden Zahlen eine Null: ' + (dividend / 10) + ' : ' + t + '. Das Ergebnis bleibt gleich.'
    };
  },
  // Umkehraufgabe: welche Zahl wurde geteilt?
  function () {
    const t = zufall(3, 9), q = zufall(123, 987);
    return {
      frage: '___ : ' + t + ' = ' + q + '\nWelche Zahl fehlt?',
      antwort: String(t * q),
      eingabe: 'zahl',
      hilfe: 'Rechne andersherum mit der Umkehraufgabe: ' + q + ' · ' + t + '.',
      rechenweg: wegMultiplikation(q, t)
    };
  },
  // Überschlagen
  function () {
    const k = zufall(2, 9), m = zufall(2, 9);
    const D = k * 10, H = k * m * 100;
    let dividend = H + zufall(-45, 45), teiler = D + zufall(-4, 4);
    if (teiler === D && dividend === H) dividend += 7;
    return {
      frage: 'Überschlage ' + dividend + ' : ' + teiler + ':\nRunde ' + dividend + ' auf Hunderter und ' + teiler +
             ' auf Zehner. Ungefähr wie viel kommt heraus?',
      antwort: String(H / D),
      eingabe: 'zahl',
      hilfe: dividend + ' ≈ ' + H + ' und ' + teiler + ' ≈ ' + D + '. Rechne ' + H + ' : ' + D +
             ' — streiche erst eine Null bei beiden: ' + (H / 10) + ' : ' + k + '.'
    };
  },
  // Sachaufgaben
  function () {
    const art = zufall(1, 5);
    if (art === 1) {
      // Busse: der Rest braucht noch einen Bus
      const proBus = zufallsElement([45, 48, 52, 56]), voll = zufall(12, 28), rest = zufall(3, proBus - 5);
      const kinder = proBus * voll + rest;
      return {
        frage: 'Zum Schulfest kommen ' + kinder + ' Kinder mit Bussen. In jeden Bus passen ' + proBus + ' Kinder.\n' +
               'Wie viele Busse braucht man mindestens?',
        antwort: String(voll + 1),
        eingabe: 'zahl',
        einheit: 'Busse',
        hilfe: kinder + ' : ' + proBus + ' = ' + voll + ' Rest ' + rest + '. Die ' + rest +
               ' übrigen Kinder brauchen auch noch einen Bus!',
        rechenweg: wegDivision(kinder, proBus)
      };
    }
    if (art === 2) {
      const kinder = zufall(18, 32), jedes = zufall(24, 86);
      return {
        frage: 'Beim Flohmarkt hat die Klasse ' + (kinder * jedes) + ' € eingenommen. Das Geld wird gerecht an alle ' +
               kinder + ' Kinder verteilt.\nWie viel Euro bekommt jedes Kind?',
        antwort: String(jedes),
        eingabe: 'zahl',
        einheit: '€',
        hilfe: 'Gerecht verteilen heißt teilen: ' + (kinder * jedes) + ' : ' + kinder + '.',
        rechenweg: wegDivision(kinder * jedes, kinder)
      };
    }
    if (art === 3) {
      const proTag = zufall(12, 25), tage = zufall(14, 32), rest = zufallsElement([0, zufall(1, proTag - 1)]);
      const seiten = proTag * tage + rest;
      return {
        frage: 'Ein Buch hat ' + seiten + ' Seiten. Lisa liest jeden Tag ' + proTag + ' Seiten.\n' +
               'Nach wie vielen Tagen ist sie fertig?',
        antwort: String(rest ? tage + 1 : tage),
        eingabe: 'zahl',
        einheit: 'Tage',
        hilfe: 'Rechne ' + seiten + ' : ' + proTag + '.' +
               (rest ? ' Es bleiben ' + rest + ' Seiten übrig — dafür braucht sie noch einen Tag.' : ''),
        rechenweg: wegDivision(seiten, proTag)
      };
    }
    if (art === 4) {
      const tage = zufall(12, 21), km = zufall(45, 95);
      return {
        frage: 'Ein Radfahrer fährt in ' + tage + ' Tagen ' + (tage * km) + ' km, jeden Tag gleich weit.\n' +
               'Wie viele Kilometer fährt er an einem Tag?',
        antwort: String(km),
        eingabe: 'zahl',
        einheit: 'km',
        hilfe: 'Die ganze Strecke wird auf ' + tage + ' Tage verteilt: ' + (tage * km) + ' : ' + tage + '.',
        rechenweg: wegDivision(tage * km, tage)
      };
    }
    const pro = zufallsElement([6, 10, 12, 15]), voll = zufall(134, 789), rest = zufall(1, pro - 1);
    const eier = pro * voll + rest;
    return {
      frage: 'Eine Hühnerfarm packt ' + eier + ' Eier in Kartons zu je ' + pro + ' Eiern.\n' +
             'Wie viele Kartons werden ganz voll?',
      antwort: String(voll),
      eingabe: 'zahl',
      einheit: 'Kartons',
      hilfe: eier + ' : ' + pro + ' = ' + voll + ' Rest ' + rest + '. Die ' + rest +
             ' Eier füllen keinen Karton mehr.',
      rechenweg: wegDivision(eier, pro)
    };
  }
];

/* ============================================================
   4. SCHRIFTLICH RECHNEN — alle vier Rechenarten gemischt
   ============================================================ */

const K5_SCHRIFTLICH = [
  // Schriftliche Addition (drei Zahlen)
  function () {
    const a = zufall(1200, 8900), b = zufall(1200, 8900), c = zufall(120, 890);
    return {
      frage: 'Rechne schriftlich:\n' + a + ' + ' + b + ' + ' + c + ' = ?',
      antwort: String(a + b + c),
      eingabe: 'zahl',
      hilfe: 'Stellen untereinander schreiben, von rechts anfangen, Überträge nicht vergessen.',
      rechenweg: wegAddition([a, b, c])
    };
  },
  // Schriftliche Subtraktion
  function () {
    const a = zufall(4000, 99999);
    const b = zufall(1000, a - 500);
    return {
      frage: 'Rechne schriftlich:\n' + a + ' − ' + b + ' = ?',
      antwort: String(a - b),
      eingabe: 'zahl',
      hilfe: 'Von rechts anfangen. Geht eine Stelle nicht, tausche 1 von der Stelle links daneben in 10 um.',
      rechenweg: wegSubtraktion(a, b)
    };
  },
  // Minus mit mehreren Zahlen
  function () {
    const a = zufall(20000, 90000), b = zufall(1200, 9000), c = zufall(1200, 9000);
    return {
      frage: 'Rechne schriftlich:\n' + a + ' − ' + b + ' − ' + c + ' = ?',
      antwort: String(a - b - c),
      eingabe: 'zahl',
      hilfe: 'Zähle erst die beiden Zahlen zusammen, die abgezogen werden: ' + b + ' + ' + c + ' = ' + (b + c) +
             '. Dann ' + a + ' − ' + (b + c) + '.',
      rechenweg: wegSubtraktion(a, b + c)
    };
  },
  // Mal und geteilt aus den eigenen Lektionen
  function () { return zufallsElement(K5_MULTIPLIZIEREN.slice(0, 8))(); },
  function () { return zufallsElement(K5_DIVIDIEREN.slice(0, 7))(); }
];

/* ============================================================
   5. KLAMMERN UND RECHENREGELN
   ============================================================ */

const HOCH = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
function hoch(n) { return String(n).split('').map(function (z) { return HOCH[z]; }).join(''); }

const K5_RECHENREGELN = [
  // Punkt vor Strich
  function () {
    const art = zufall(1, 3);
    if (art === 1) {
      const a = zufall(5, 90), b = zufall(3, 12), c = zufall(3, 12);
      return {
        frage: a + ' + ' + b + ' · ' + c + ' = ?',
        antwort: String(a + b * c),
        eingabe: 'zahl',
        hilfe: 'Punkt vor Strich: erst ' + b + ' · ' + c + ' = ' + (b * c) + ', dann ' + a + ' + ' + (b * c) + '.'
      };
    }
    if (art === 2) {
      const b = zufall(3, 12), c = zufall(3, 12), a = b * c + zufall(5, 80);
      return {
        frage: a + ' − ' + b + ' · ' + c + ' = ?',
        antwort: String(a - b * c),
        eingabe: 'zahl',
        hilfe: 'Punkt vor Strich: erst ' + b + ' · ' + c + ' = ' + (b * c) + ', dann ' + a + ' − ' + (b * c) + '.'
      };
    }
    const t = zufall(3, 9), q = zufall(4, 12), d = zufall(2, 9), e = zufall(2, 9);
    const c = zufall(1, q + d * e - 1);
    return {
      frage: (t * q) + ' : ' + t + ' + ' + d + ' · ' + e + ' − ' + c + ' = ?',
      antwort: String(q + d * e - c),
      eingabe: 'zahl',
      hilfe: 'Punkt vor Strich: erst ' + (t * q) + ' : ' + t + ' = ' + q + ' und ' + d + ' · ' + e + ' = ' + (d * e) +
             '. Dann von links nach rechts: ' + q + ' + ' + (d * e) + ' − ' + c + '.'
    };
  },
  // Klammern zuerst
  function () {
    const art = zufall(1, 4);
    if (art === 1) {
      const a = zufall(4, 30), b = zufall(3, 30), c = zufall(3, 9);
      return {
        frage: '(' + a + ' + ' + b + ') · ' + c + ' = ?',
        antwort: String((a + b) * c),
        eingabe: 'zahl',
        hilfe: 'Klammer zuerst: ' + a + ' + ' + b + ' = ' + (a + b) + '. Dann ' + (a + b) + ' · ' + c + '.'
      };
    }
    if (art === 2) {
      const c = zufall(3, 9), d = zufall(4, 15), b = zufall(3, 40), a = b + c * d;
      return {
        frage: '(' + a + ' − ' + b + ') : ' + c + ' = ?',
        antwort: String(d),
        eingabe: 'zahl',
        hilfe: 'Klammer zuerst: ' + a + ' − ' + b + ' = ' + (a - b) + '. Dann ' + (a - b) + ' : ' + c + '.'
      };
    }
    if (art === 3) {
      const b = zufall(10, 60), c = zufall(10, 60), a = b + c + zufall(5, 100);
      return {
        frage: a + ' − (' + b + ' + ' + c + ') = ?',
        antwort: String(a - b - c),
        eingabe: 'zahl',
        hilfe: 'Klammer zuerst: ' + b + ' + ' + c + ' = ' + (b + c) + '. Dann ' + a + ' − ' + (b + c) + '.'
      };
    }
    const a = zufall(3, 12), c = zufall(2, 9), b = c + zufall(2, 15), d = zufall(5, 50);
    return {
      frage: d + ' + ' + a + ' · (' + b + ' − ' + c + ') = ?',
      antwort: String(d + a * (b - c)),
      eingabe: 'zahl',
      hilfe: 'Erst die Klammer: ' + b + ' − ' + c + ' = ' + (b - c) + '. Dann Punkt vor Strich: ' +
             a + ' · ' + (b - c) + ' = ' + (a * (b - c)) + '. Zum Schluss ' + d + ' + ' + (a * (b - c)) + '.'
    };
  },
  // Rechenvorteile: vertauschen und geschickt zusammenfassen
  function () {
    if (Math.random() < 0.5) {
      const paar = zufallsElement([[25, 4], [4, 25], [2, 50], [50, 2], [125, 8], [5, 20], [20, 5]]);
      const n = zufall(3, 79);
      return {
        frage: 'Rechne geschickt:\n' + paar[0] + ' · ' + n + ' · ' + paar[1] + ' = ?',
        antwort: String(paar[0] * n * paar[1]),
        eingabe: 'zahl',
        hilfe: 'Beim Malnehmen darfst du vertauschen: ' + paar[0] + ' · ' + paar[1] + ' = ' +
               (paar[0] * paar[1]) + ', dann · ' + n + '.'
      };
    }
    const ziel = zufallsElement([100, 100, 1000]);
    const a = zufall(ziel / 10 + 1, ziel - ziel / 10 - 1), b = zufall(ziel / 20, ziel - 1);
    return {
      frage: 'Rechne geschickt:\n' + a + ' + ' + b + ' + ' + (ziel - a) + ' = ?',
      antwort: String(ziel + b),
      eingabe: 'zahl',
      hilfe: 'Beim Plusrechnen darfst du vertauschen: ' + a + ' + ' + (ziel - a) + ' = ' + ziel +
             ', dann + ' + b + '.'
    };
  },
  // Verteilungsgesetz
  function () {
    if (Math.random() < 0.5) {
      const n = zufall(3, 49), naehe = zufallsElement([98, 99, 101, 102, 19, 21, 49, 51]);
      const rund = Math.round(naehe / 10) * 10 || 100;
      const unterschied = naehe - rund;
      return {
        frage: 'Rechne geschickt:\n' + n + ' · ' + naehe + ' = ?',
        antwort: String(n * naehe),
        eingabe: 'zahl',
        hilfe: 'Zerlege ' + naehe + ' = ' + rund + (unterschied < 0 ? ' − ' : ' + ') + Math.abs(unterschied) + ': ' +
               n + ' · ' + rund + ' = ' + (n * rund) + ', ' + n + ' · ' + Math.abs(unterschied) + ' = ' +
               (n * Math.abs(unterschied)) + '. Dann ' + (n * rund) + (unterschied < 0 ? ' − ' : ' + ') +
               (n * Math.abs(unterschied)) + '.'
      };
    }
    const n = zufall(3, 49), a = zufall(11, 89), b = 100 - a;
    return {
      frage: 'Rechne geschickt:\n' + n + ' · ' + a + ' + ' + n + ' · ' + b + ' = ?',
      antwort: String(n * 100),
      eingabe: 'zahl',
      hilfe: 'Die ' + n + ' steckt in beiden Teilen. Klammere sie aus: ' + n + ' · (' + a + ' + ' + b + ') = ' +
             n + ' · 100.'
    };
  },
  // Potenzen und Quadratzahlen
  function () {
    const art = zufall(1, 3);
    if (art === 1) {
      const basis = zufallsElement([2, 2, 3, 5, 10]);
      const maxExp = { 2: 10, 3: 5, 5: 4, 10: 6 }[basis];
      const exp = zufall(2, maxExp);
      const lang = Array(exp).fill(basis).join(' · ');
      return {
        frage: basis + hoch(exp) + ' = ?',
        antwort: String(Math.pow(basis, exp)),
        eingabe: 'zahl',
        hilfe: basis + hoch(exp) + ' heißt: ' + exp + '-mal die ' + basis + ' malnehmen: ' + lang + '.'
      };
    }
    if (art === 2) {
      const n = zufall(11, 20);
      return {
        frage: n + hoch(2) + ' = ?',
        antwort: String(n * n),
        eingabe: 'zahl',
        hilfe: n + '² heißt ' + n + ' · ' + n + '. Zerlege: ' + n + ' · 10 = ' + (n * 10) + ' und ' +
               n + ' · ' + (n - 10) + ' = ' + (n * (n - 10)) + '.'
      };
    }
    const basis = zufall(2, 9), exp = zufall(3, 6);
    return {
      frage: 'Schreibe als Potenz: ' + Array(exp).fill(basis).join(' · ') + '\n' +
             'Welche Hochzahl (Exponent) bekommt die ' + basis + '?',
      antwort: String(exp),
      eingabe: 'zahl',
      hilfe: 'Zähle, wie oft die ' + basis + ' malgenommen wird — das ist die Hochzahl (der Exponent).'
    };
  },
  // Rechenausdrücke aus Worten
  function () {
    const art = zufall(1, 4);
    if (art === 1) {
      const a = zufall(3, 25), b = zufall(3, 25), c = zufall(2, 9);
      return {
        frage: 'Multipliziere die Summe aus ' + a + ' und ' + b + ' mit ' + c + '.',
        antwort: String((a + b) * c),
        eingabe: 'zahl',
        hilfe: 'Die Summe ist das Ergebnis beim Plusrechnen: (' + a + ' + ' + b + ') · ' + c + '.'
      };
    }
    if (art === 2) {
      const c = zufall(3, 9), q = zufall(3, 12), b = zufall(5, 40), a = b + c * q;
      return {
        frage: 'Dividiere die Differenz von ' + a + ' und ' + b + ' durch ' + c + '.',
        antwort: String(q),
        eingabe: 'zahl',
        hilfe: 'Die Differenz ist das Ergebnis beim Minusrechnen: (' + a + ' − ' + b + ') : ' + c + '.'
      };
    }
    if (art === 3) {
      const a = zufall(3, 12), b = zufall(3, 12), c = zufall(5, 60);
      return {
        frage: 'Addiere zum Produkt von ' + a + ' und ' + b + ' die Zahl ' + c + '.',
        antwort: String(a * b + c),
        eingabe: 'zahl',
        hilfe: 'Das Produkt ist das Ergebnis beim Malnehmen: ' + a + ' · ' + b + ' + ' + c + '.'
      };
    }
    const b = zufall(3, 9), q = zufall(5, 12), c = zufall(1, q - 1);
    return {
      frage: 'Subtrahiere vom Quotienten aus ' + (b * q) + ' und ' + b + ' die Zahl ' + c + '.',
      antwort: String(q - c),
      eingabe: 'zahl',
      hilfe: 'Der Quotient ist das Ergebnis beim Teilen: ' + (b * q) + ' : ' + b + ' − ' + c + '.'
    };
  },
  // Fachbegriffe
  function () {
    const begriffe = [
      { frage: 'Wie heißt das Ergebnis einer Plusaufgabe?', wort: 'Summe' },
      { frage: 'Wie heißt das Ergebnis einer Minusaufgabe?', wort: 'Differenz' },
      { frage: 'Wie heißt das Ergebnis einer Malaufgabe?', wort: 'Produkt' },
      { frage: 'Wie heißt das Ergebnis einer Geteiltaufgabe?', wort: 'Quotient' },
      { frage: 'In 3 · 8 = 24: Wie heißen 3 und 8?', wort: 'Faktoren', auch: ['Faktor'] },
      { frage: 'In 17 + 5 = 22: Wie heißen 17 und 5?', wort: 'Summanden', auch: ['Summand'] },
      { frage: 'In 2⁵: Wie heißt die kleine 5 oben?', wort: 'Exponent', auch: ['Hochzahl'] },
      { frage: 'In 2⁵: Wie heißt die 2 unten?', wort: 'Basis', auch: ['Grundzahl'] }
    ];
    const b = zufallsElement(begriffe);
    const auch = (b.auch || []).concat([b.wort]);
    const mitArtikel = [];
    for (const w of auch) for (const art of ['der ', 'die ', 'das ']) mitArtikel.push(art + w);
    return {
      frage: b.frage + '\nSchreibe das Fachwort.',
      antwort: b.wort,
      auchRichtig: auch.concat(mitArtikel),
      eingabe: 'text',
      hilfe: 'Summe (plus), Differenz (minus), Produkt (mal), Quotient (geteilt). ' +
             'Beim Malnehmen heißen die Zahlen Faktoren, beim Plusrechnen Summanden. ' +
             'Bei Potenzen: Basis unten, Exponent oben.'
    };
  }
];

/* ============================================================
   6. BRÜCHE
   ============================================================ */

const K5_BRUECHE = [
  // Bruch kürzen
  function () {
    const z = zufall(1, 9);
    const n = zufall(z + 1, 12);
    const faktor = zufall(2, 6);
    const teiler = ggt(z, n);
    return {
      frage: 'Kürze den Bruch so weit wie möglich:\n' + (z * faktor) + '/' + (n * faktor),
      antwort: (z / teiler) + '/' + (n / teiler),
      eingabe: 'bruch',
      gekuerzt: true,
      hilfe: 'Suche eine Zahl, durch die Zähler UND Nenner teilbar sind, und teile beide.'
    };
  },
  // Bruch erweitern
  function () {
    const z = zufall(1, 7);
    const n = zufall(z + 1, 9);
    const faktor = zufall(2, 6);
    return {
      frage: 'Erweitere ' + z + '/' + n + ' auf den Nenner ' + (n * faktor) + '.\n' +
             'Wie heißt der Zähler?',
      antwort: String(z * faktor),
      eingabe: 'zahl',
      hilfe: 'Der Nenner wurde mit ' + faktor + ' multipliziert — der Zähler auch.'
    };
  },
  // Gleichnamige Brüche addieren
  function () {
    const n = zufall(5, 12);
    const a = zufall(1, n - 2);
    const b = zufall(1, n - a - 1);
    const summe = a + b;
    const teiler = ggt(summe, n);
    return {
      frage: a + '/' + n + ' + ' + b + '/' + n + ' = ?\nKürze, wenn es geht.',
      antwort: (summe / teiler) + '/' + (n / teiler),
      eingabe: 'bruch',
      gekuerzt: true,
      hilfe: 'Bei gleichem Nenner zählst du nur die Zähler zusammen: ' + a + ' + ' + b + '.'
    };
  },
  // Bruch vom Ganzen
  function () {
    const n = zufallsElement([2, 3, 4, 5, 6, 8, 10]);
    const z = zufall(1, n - 1);
    const ganzes = n * zufall(2, 12);
    return {
      frage: 'Wie viel sind ' + z + '/' + n + ' von ' + ganzes + '?',
      antwort: String((ganzes / n) * z),
      eingabe: 'zahl',
      hilfe: 'Teile ' + ganzes + ' erst in ' + n + ' Teile (' + ganzes + ' : ' + n +
             ' = ' + (ganzes / n) + ') und nimm davon ' + z + '.'
    };
  },
  // Brüche vergleichen
  function () {
    const n = zufall(4, 12);
    let a = zufall(1, n - 1), b = zufall(1, n - 1);
    while (a === b) b = zufall(1, n - 1);
    return {
      frage: 'Welcher Bruch ist größer?\n' + a + '/' + n + '  oder  ' + b + '/' + n,
      antwort: Math.max(a, b) + '/' + n,
      eingabe: 'bruch',
      hilfe: 'Bei gleichem Nenner ist der Bruch mit dem größeren Zähler größer.'
    };
  },
  // Bruch als Dezimalzahl
  function () {
    const paar = zufallsElement([
      { b: '1/2', d: '0,5' }, { b: '1/4', d: '0,25' }, { b: '3/4', d: '0,75' },
      { b: '1/5', d: '0,2' }, { b: '2/5', d: '0,4' }, { b: '3/5', d: '0,6' },
      { b: '1/10', d: '0,1' }, { b: '7/10', d: '0,7' }, { b: '1/100', d: '0,01' }
    ]);
    return {
      frage: 'Schreibe ' + paar.b + ' als Dezimalzahl.',
      antwort: paar.d,
      eingabe: 'zahl',
      hilfe: 'Teile den Zähler durch den Nenner.'
    };
  },
  // Gleichnamige Brüche abziehen
  function () {
    const n = zufall(5, 12);
    const a = zufall(3, n - 1);
    const b = zufall(1, a - 1);
    const teiler = ggt(a - b, n);
    return {
      frage: a + '/' + n + ' − ' + b + '/' + n + ' = ?\nKürze, wenn es geht.',
      antwort: ((a - b) / teiler) + '/' + (n / teiler),
      eingabe: 'bruch',
      gekuerzt: true,
      hilfe: 'Bei gleichem Nenner ziehst du nur die Zähler ab: ' + a + ' − ' + b + ' = ' + (a - b) + '.'
    };
  },
  // Gemischte Zahl in einen unechten Bruch
  function () {
    const n = zufall(2, 9), ganz = zufall(1, 5), z = zufall(1, n - 1);
    return {
      frage: 'Schreibe ' + ganz + ' ' + z + '/' + n + ' als Bruch (ohne Ganze).',
      antwort: (ganz * n + z) + '/' + n,
      eingabe: 'bruch',
      hilfe: 'Ein Ganzes sind ' + n + '/' + n + '. ' + ganz + ' Ganze sind also ' + (ganz * n) + '/' + n +
             ', dazu noch ' + z + '/' + n + '.'
    };
  },
  // Bruchteile von Größen
  function () {
    const g = zufallsElement([
      { ganz: '1 Stunde', wert: 60, einheit: 'min', n: [2, 3, 4, 5, 6, 10, 12] },
      { ganz: '1 kg', wert: 1000, einheit: 'g', n: [2, 4, 5, 8, 10] },
      { ganz: '1 m', wert: 100, einheit: 'cm', n: [2, 4, 5, 10, 20] },
      { ganz: '1 €', wert: 100, einheit: 'ct', n: [2, 4, 5, 10, 20] },
      { ganz: '1 km', wert: 1000, einheit: 'm', n: [2, 4, 5, 8, 10] }
    ]);
    const n = zufallsElement(g.n), z = zufall(1, n - 1);
    const NAMEN = { 3: 'Drittel', 4: 'Viertel', 5: 'Fünftel', 6: 'Sechstel', 8: 'Achtel',
                    10: 'Zehntel', 12: 'Zwölftel', 20: 'Zwanzigstel' };
    const ein = n === 2 ? 'Die Hälfte' : 'Ein ' + NAMEN[n];
    return {
      frage: 'Wie viel sind ' + z + '/' + n + ' von ' + g.ganz + '?',
      antwort: String(g.wert / n * z),
      eingabe: 'zahl',
      einheit: g.einheit,
      hilfe: g.ganz + ' sind ' + g.wert + ' ' + g.einheit + '. ' + ein + ' davon: ' + g.wert + ' : ' + n +
             ' = ' + (g.wert / n) + ' ' + g.einheit + '.' +
             (z > 1 ? ' Du brauchst ' + z + ' davon: ' + z + ' · ' + (g.wert / n) + '.' : '')
    };
  }
];

/* ============================================================
   7. DEZIMALZAHLEN
   ============================================================ */

const K5_DEZIMALZAHLEN = [
  // Plus und Minus (beim Minus ist die erste Zahl immer die größere —
  // negative Zahlen kommen erst später dran)
  function () {
    const plus = Math.random() < 0.5;
    const a = zufall(1005, 9995) / 10;
    const b = zufall(15, 995) / 10;
    const ergebnis = plus ? a + b : a - b;
    return {
      frage: deutsch(a) + (plus ? ' + ' : ' − ') + deutsch(b) + ' = ?',
      antwort: deutsch(Math.round(ergebnis * 100) / 100),
      eingabe: 'zahl',
      hilfe: 'Schreibe Komma unter Komma, dann rechne wie gewohnt.'
    };
  },
  // Mal 10, 100, 1000
  function () {
    const a = zufall(105, 9995) / 100;
    const mal = zufallsElement([10, 100, 1000]);
    const stellen = String(mal).length - 1;
    return {
      frage: deutsch(a) + ' · ' + mal + ' = ?',
      antwort: deutsch(Math.round(a * mal * 100) / 100),
      eingabe: 'zahl',
      hilfe: 'Das Komma wandert um ' + stellen + ' Stelle(n) nach rechts.'
    };
  },
  // Geteilt durch 10, 100
  function () {
    const a = zufall(15, 9990);
    const durch = zufallsElement([10, 100]);
    return {
      frage: a + ' : ' + durch + ' = ?',
      antwort: deutsch(a / durch),
      eingabe: 'zahl',
      hilfe: 'Das Komma wandert um ' + (String(durch).length - 1) + ' Stelle(n) nach links.'
    };
  },
  // Vergleichen
  function () {
    const a = zufall(101, 999) / 100;
    let b = zufall(101, 999) / 100;
    while (a === b) b = zufall(101, 999) / 100;
    return {
      frage: 'Welche Zahl ist größer?\n' + deutsch(a) + '  oder  ' + deutsch(b),
      antwort: deutsch(Math.max(a, b)),
      eingabe: 'zahl',
      hilfe: 'Vergleiche erst die ganzen Zahlen vor dem Komma, dann Stelle für Stelle dahinter.'
    };
  },
  // Stellenwert nach dem Komma
  function () {
    const ganz = zufall(1, 99);
    const zehntel = zufall(0, 9);
    const hundertstel = zufall(1, 9);
    const zahl = ganz + zehntel / 10 + hundertstel / 100;
    const frageNach = Math.random() < 0.5;
    return {
      frage: 'Welche Ziffer steht bei ' + deutsch(Math.round(zahl * 100) / 100) +
             ' an der ' + (frageNach ? 'Zehntel' : 'Hundertstel') + '-Stelle?',
      antwort: String(frageNach ? zehntel : hundertstel),
      eingabe: 'zahl',
      hilfe: 'Direkt hinter dem Komma stehen die Zehntel, danach die Hundertstel.'
    };
  },
  // Kommazahl mit Geld
  function () {
    const preis = zufall(150, 4999) / 100;
    const anzahl = zufall(2, 6);
    const gesamt = Math.round(preis * anzahl * 100) / 100;
    return {
      frage: 'Ein Eis kostet ' + deutsch(preis) + ' €.\nWie viel kosten ' + anzahl + ' Eis?',
      antwort: deutsch(gesamt),
      eingabe: 'zahl',
      einheit: '€',
      hilfe: 'Rechne in Cent, wenn es leichter ist: ' + Math.round(preis * 100) +
             ' ct · ' + anzahl + '.'
    };
  },
  // Runden
  function () {
    const zahl = zufall(1001, 99999) / 1000;
    const aufZehntel = Math.random() < 0.5;
    const teiler = aufZehntel ? 10 : 100;
    return {
      frage: 'Runde ' + deutsch(zahl) + ' auf ' + (aufZehntel ? 'Zehntel' : 'Hundertstel') + '.',
      antwort: deutsch(Math.round(zahl * teiler + 1e-9) / teiler),
      eingabe: 'zahl',
      hilfe: 'Schau auf die Ziffer rechts neben der ' + (aufZehntel ? 'Zehntel' : 'Hundertstel') +
             '-Stelle: bei 0 bis 4 abrunden, bei 5 bis 9 aufrunden.'
    };
  },
  // Dezimalzahl als Bruch
  function () {
    const hundertstel = Math.random() < 0.5;
    const z = hundertstel ? zufall(11, 99) : zufall(1, 9);
    const n = hundertstel ? 100 : 10;
    return {
      frage: 'Schreibe ' + deutsch(z / n) + ' als Bruch.',
      antwort: z + '/' + n,
      eingabe: 'bruch',
      hilfe: 'Die erste Stelle nach dem Komma sind Zehntel, die zweite Hundertstel. ' +
             deutsch(z / n) + ' sind ' + z + ' ' + (hundertstel ? 'Hundertstel' : 'Zehntel') + '.'
    };
  }
];

/* ============================================================
   8. EINHEITEN UMRECHNEN
   ============================================================ */

const EINHEITEN_PAARE = [
  { gross: 'km', klein: 'm',   faktor: 1000 },
  { gross: 'm',  klein: 'cm',  faktor: 100 },
  { gross: 'm',  klein: 'mm',  faktor: 1000 },
  { gross: 'cm', klein: 'mm',  faktor: 10 },
  { gross: 'kg', klein: 'g',   faktor: 1000 },
  { gross: 't',  klein: 'kg',  faktor: 1000 },
  { gross: 'l',  klein: 'ml',  faktor: 1000 },
  { gross: '€',  klein: 'ct',  faktor: 100 },
  { gross: 'h',  klein: 'min', faktor: 60 },
  { gross: 'min', klein: 's',  faktor: 60 }
];

const K5_EINHEITEN = [
  // Von groß nach klein, mit Komma
  function () {
    const p = zufallsElement(EINHEITEN_PAARE);
    const wert = zufall(11, 995) / 10;                 // z. B. 3,5
    return {
      frage: deutsch(wert) + ' ' + p.gross + ' = ? ' + p.klein,
      antwort: deutsch(Math.round(wert * p.faktor * 100) / 100),
      eingabe: 'zahl',
      einheit: p.klein,
      hilfe: '1 ' + p.gross + ' sind ' + p.faktor + ' ' + p.klein +
             '. Rechne ' + deutsch(wert) + ' · ' + p.faktor + '.'
    };
  },
  // Von klein nach groß — nur Zehnereinheiten, damit höchstens zwei
  // Stellen hinter dem Komma stehen (bei 60 min käme 99,983 h heraus)
  function () {
    const p = zufallsElement(EINHEITEN_PAARE.filter(function (e) {
      return e.faktor % 10 === 0;
    }));
    const schritt = p.faktor >= 1000 ? p.faktor / 100 : 1;
    const wert = zufall(2, 99) * p.faktor + zufall(0, p.faktor / schritt - 1) * schritt;
    return {
      frage: wert + ' ' + p.klein + ' = ? ' + p.gross,
      antwort: deutsch(Math.round((wert / p.faktor) * 100) / 100),
      eingabe: 'zahl',
      einheit: p.gross,
      hilfe: p.faktor + ' ' + p.klein + ' sind 1 ' + p.gross +
             '. Teile also durch ' + p.faktor + '.'
    };
  },
  // Gemischte Schreibweise
  function () {
    const p = zufallsElement([
      { gross: 'm', klein: 'cm', faktor: 100 },
      { gross: 'kg', klein: 'g', faktor: 1000 },
      { gross: '€', klein: 'ct', faktor: 100 },
      { gross: 'h', klein: 'min', faktor: 60 }
    ]);
    const g = zufall(2, 9);
    const k = zufall(1, p.faktor - 1);
    return {
      frage: g + ' ' + p.gross + ' ' + k + ' ' + p.klein + ' = ? ' + p.klein,
      antwort: String(g * p.faktor + k),
      eingabe: 'zahl',
      einheit: p.klein,
      hilfe: 'Rechne erst die ' + p.gross + ' um: ' + g + ' · ' + p.faktor +
             ' = ' + (g * p.faktor) + ' ' + p.klein + '. Dann die ' + k + ' dazu.'
    };
  },
  // Zusammenzählen mit Einheiten
  function () {
    const p = zufallsElement([
      { gross: 'm', klein: 'cm', faktor: 100 },
      { gross: 'kg', klein: 'g', faktor: 1000 },
      { gross: 'l', klein: 'ml', faktor: 1000 }
    ]);
    const a = zufall(1, 8) * p.faktor;
    const b = zufall(50, p.faktor - 1);
    return {
      frage: (a / p.faktor) + ' ' + p.gross + ' + ' + b + ' ' + p.klein + ' = ? ' + p.klein,
      antwort: String(a + b),
      eingabe: 'zahl',
      einheit: p.klein,
      hilfe: 'Bring erst beide auf die gleiche Einheit.'
    };
  },
  // Zeitspanne
  function () {
    const std = zufall(1, 5);
    const min = zufall(5, 55);
    return {
      frage: 'Wie viele Minuten sind ' + std + ' h ' + min + ' min?',
      antwort: String(std * 60 + min),
      eingabe: 'zahl',
      einheit: 'min',
      hilfe: '1 h sind 60 min. Rechne ' + std + ' · 60 + ' + min + '.'
    };
  },
  // Maßstab
  function () {
    const karte = zufallsElement([
      { massstab: 10000, text: '1 : 10 000' },
      { massstab: 25000, text: '1 : 25 000' },
      { massstab: 50000, text: '1 : 50 000' },
      { massstab: 100000, text: '1 : 100 000' }
    ]);
    const cm = zufall(2, 12);
    const meter = cm * karte.massstab / 100;
    const inKm = meter % 1000 === 0;
    return {
      frage: 'Auf einer Karte im Maßstab ' + karte.text + ' sind zwei Orte ' + cm + ' cm voneinander entfernt.\n' +
             'Wie weit ist das in Wirklichkeit' + (inKm ? ' — in Kilometern?' : ' — in Metern?'),
      antwort: String(inKm ? meter / 1000 : meter),
      eingabe: 'zahl',
      einheit: inKm ? 'km' : 'm',
      hilfe: '1 cm auf der Karte sind ' + mitPunkten(karte.massstab) + ' cm in Wirklichkeit, also ' +
             (karte.massstab / 100) + ' m. Rechne ' + cm + ' · ' + (karte.massstab / 100) + ' m.'
    };
  },
  // Tonnen und Kilogramm gemischt
  function () {
    const t = zufall(1, 9), kg = zufall(1, 999);
    return {
      frage: t + ' t ' + kg + ' kg = ? kg',
      antwort: String(t * 1000 + kg),
      eingabe: 'zahl',
      einheit: 'kg',
      hilfe: '1 t sind 1000 kg. Also ' + t + ' t = ' + (t * 1000) + ' kg, dazu ' + kg + ' kg.' +
             (kg < 100 ? ' Achtung: Da gehört ' + (kg < 10 ? 'zweimal' : 'einmal') + ' die 0 dazwischen!' : '')
    };
  }
];

/* ============================================================
   9. GEOMETRIE — UMFANG UND FLÄCHE
   ============================================================ */

const K5_GEOMETRIE = [
  // Umfang Rechteck
  function () {
    const a = zufall(3, 40), b = zufall(3, 40);
    return {
      frage: 'Ein Rechteck ist ' + a + ' cm lang und ' + b + ' cm breit.\nWie groß ist der Umfang?',
      antwort: String(2 * (a + b)),
      eingabe: 'zahl',
      einheit: 'cm',
      hilfe: 'Der Umfang ist einmal rundherum: 2 · (' + a + ' + ' + b + ').'
    };
  },
  // Fläche Rechteck
  function () {
    const a = zufall(3, 25), b = zufall(3, 25);
    return {
      frage: 'Ein Rechteck ist ' + a + ' cm lang und ' + b + ' cm breit.\nWie groß ist die Fläche?',
      antwort: String(a * b),
      eingabe: 'zahl',
      einheit: 'cm²',
      hilfe: 'Fläche = Länge · Breite, also ' + a + ' · ' + b + '.'
    };
  },
  // Quadrat
  function () {
    const a = zufall(3, 30);
    const umfangGefragt = Math.random() < 0.5;
    return {
      frage: 'Ein Quadrat hat die Seitenlänge ' + a + ' cm.\nWie groß ist ' +
             (umfangGefragt ? 'der Umfang' : 'die Fläche') + '?',
      antwort: String(umfangGefragt ? 4 * a : a * a),
      eingabe: 'zahl',
      einheit: umfangGefragt ? 'cm' : 'cm²',
      hilfe: umfangGefragt
        ? 'Ein Quadrat hat 4 gleiche Seiten: 4 · ' + a + '.'
        : 'Fläche = Seite · Seite, also ' + a + ' · ' + a + '.'
    };
  },
  // Fehlende Seite
  function () {
    const a = zufall(3, 20), b = zufall(3, 20);
    return {
      frage: 'Ein Rechteck hat die Fläche ' + (a * b) + ' cm² und ist ' + a + ' cm lang.\n' +
             'Wie breit ist es?',
      antwort: String(b),
      eingabe: 'zahl',
      einheit: 'cm',
      hilfe: 'Teile die Fläche durch die Länge: ' + (a * b) + ' : ' + a + '.'
    };
  },
  // Sachaufgabe Fläche
  function () {
    const a = zufall(3, 12), b = zufall(2, 9);
    return {
      frage: 'Ein Zimmer ist ' + a + ' m lang und ' + b + ' m breit.\n' +
             'Wie viele Quadratmeter Teppich braucht man?',
      antwort: String(a * b),
      eingabe: 'zahl',
      einheit: 'm²',
      hilfe: 'Fläche = Länge · Breite.'
    };
  },
  // Zaun-Sachaufgabe
  function () {
    const a = zufall(5, 30), b = zufall(5, 30);
    return {
      frage: 'Ein Garten ist ' + a + ' m lang und ' + b + ' m breit und soll einen Zaun bekommen.\n' +
             'Wie viele Meter Zaun braucht man?',
      antwort: String(2 * (a + b)),
      eingabe: 'zahl',
      einheit: 'm',
      hilfe: 'Der Zaun geht einmal rundherum: 2 · (' + a + ' + ' + b + ').'
    };
  },
  // Zusammengesetzte Fläche (L-Form)
  function () {
    const a = zufall(6, 14), b = zufall(6, 14);
    const c = zufall(2, a - 3), d = zufall(2, b - 3);
    return {
      frage: 'Aus einem Rechteck (' + a + ' m lang, ' + b + ' m breit) wird an einer Ecke ein Stück ' +
             'herausgeschnitten: ' + c + ' m lang, ' + d + ' m breit.\nWie groß ist die Fläche, die übrig bleibt?',
      antwort: String(a * b - c * d),
      eingabe: 'zahl',
      einheit: 'm²',
      hilfe: 'Großes Rechteck: ' + a + ' · ' + b + ' = ' + (a * b) + ' m². Das Stück: ' + c + ' · ' + d +
             ' = ' + (c * d) + ' m². Dann abziehen.'
    };
  },
  // Flächeneinheiten umrechnen
  function () {
    const p = zufallsElement([
      { gross: 'm²', klein: 'dm²' }, { gross: 'dm²', klein: 'cm²' }, { gross: 'cm²', klein: 'mm²' }
    ]);
    const n = zufall(2, 95);
    if (Math.random() < 0.5) {
      return {
        frage: n + ' ' + p.gross + ' = ? ' + p.klein,
        antwort: String(n * 100),
        eingabe: 'zahl',
        einheit: p.klein,
        hilfe: 'Bei Flächen ist die Umrechnungszahl 100: 1 ' + p.gross + ' = 100 ' + p.klein + '.'
      };
    }
    return {
      frage: (n * 100) + ' ' + p.klein + ' = ? ' + p.gross,
      antwort: String(n),
      eingabe: 'zahl',
      einheit: p.gross,
      hilfe: 'Bei Flächen ist die Umrechnungszahl 100: 100 ' + p.klein + ' = 1 ' + p.gross + '. Teile durch 100.'
    };
  },
  // Aus dem Umfang zurückrechnen
  function () {
    if (Math.random() < 0.5) {
      const a = zufall(3, 30);
      return {
        frage: 'Ein Quadrat hat den Umfang ' + (4 * a) + ' cm.\nWie lang ist eine Seite?',
        antwort: String(a),
        eingabe: 'zahl',
        einheit: 'cm',
        hilfe: 'Ein Quadrat hat 4 gleich lange Seiten: ' + (4 * a) + ' : 4.'
      };
    }
    const a = zufall(4, 30), b = zufall(3, 25);
    return {
      frage: 'Ein Rechteck hat den Umfang ' + (2 * (a + b)) + ' cm und ist ' + a + ' cm lang.\nWie breit ist es?',
      antwort: String(b),
      eingabe: 'zahl',
      einheit: 'cm',
      hilfe: 'Länge und Breite zusammen sind der halbe Umfang: ' + (2 * (a + b)) + ' : 2 = ' + (a + b) +
             ' cm. Dann ' + (a + b) + ' − ' + a + '.'
    };
  }
];

/* ============================================================
   DIE LEKTIONEN ANMELDEN
   ============================================================ */

lektion('klasse5', 'grosse-zahlen', {
  titel: 'Große Zahlen',
  symbol: '🔟',
  beschreibung: 'Bis zu einer Million: Stellenwerte, runden, vergleichen, Zahlwörter und römische Zahlen.',
  macheAufgabe: eineVon(K5_GROSSE_ZAHLEN),
  testZeitSek: 420
});

lektion('klasse5', 'multiplizieren', {
  titel: 'Schriftlich multiplizieren',
  symbol: '✖️',
  beschreibung: 'Mit ein-, zwei- und dreistelligen Zahlen, mit Nullen, überschlagen und Sachaufgaben — ' +
                'nach einem Fehler siehst du den ganzen Rechenweg.',
  macheAufgabe: eineVon(K5_MULTIPLIZIEREN),
  testZeitSek: 900
});

lektion('klasse5', 'dividieren', {
  titel: 'Schriftlich dividieren',
  symbol: '➗',
  beschreibung: 'Durch ein- und zweistellige Zahlen, mit Rest, mit Null im Ergebnis und Sachaufgaben — ' +
                'nach einem Fehler siehst du den ganzen Rechenweg.',
  macheAufgabe: eineVon(K5_DIVIDIEREN),
  testZeitSek: 900
});

lektion('klasse5', 'schriftlich', {
  titel: 'Schriftlich rechnen — gemischt',
  symbol: '📝',
  beschreibung: 'Alle vier Rechenarten durcheinander, wie in der Klassenarbeit. Zettel und Stift bereithalten!',
  macheAufgabe: eineVon(K5_SCHRIFTLICH),
  testZeitSek: 720
});

lektion('klasse5', 'rechenregeln', {
  titel: 'Klammern und Rechenregeln',
  symbol: '🧮',
  beschreibung: 'Punkt vor Strich, Klammern zuerst, geschickt rechnen, Potenzen und die Fachwörter.',
  macheAufgabe: eineVon(K5_RECHENREGELN),
  testZeitSek: 480
});

lektion('klasse5', 'brueche', {
  titel: 'Brüche',
  symbol: '🍕',
  beschreibung: 'Kürzen, erweitern, plus und minus, gemischte Zahlen, Bruchteile von Größen.',
  macheAufgabe: eineVon(K5_BRUECHE),
  testZeitSek: 480
});

lektion('klasse5', 'dezimalzahlen', {
  titel: 'Dezimalzahlen',
  symbol: '🔸',
  beschreibung: 'Kommazahlen: rechnen, vergleichen, runden und Stellenwerte erkennen.',
  macheAufgabe: eineVon(K5_DEZIMALZAHLEN),
  testZeitSek: 420
});

lektion('klasse5', 'einheiten', {
  titel: 'Einheiten umrechnen',
  symbol: '📏',
  beschreibung: 'km und m, t, kg und g, Liter, Euro und Cent, Stunden und Minuten, Maßstab.',
  macheAufgabe: eineVon(K5_EINHEITEN),
  testZeitSek: 420
});

lektion('klasse5', 'geometrie', {
  titel: 'Umfang und Fläche',
  symbol: '📐',
  beschreibung: 'Rechteck und Quadrat, zusammengesetzte Flächen und Flächeneinheiten.',
  macheAufgabe: eineVon(K5_GEOMETRIE),
  testZeitSek: 480
});
