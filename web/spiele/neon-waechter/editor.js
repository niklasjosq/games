/* ============================================================
   TOWER DEFENCE — die Karten-Werkstatt.

   Kinder malen ihre eigene Karte — in Neon eine Platine (Bahn,
   Start-Portale, Beat-Kern, Hochhäuser), in der Burg eine Landschaft
   (Weg, Höhlen, Kronschatz, Wald). Die Zeichen sind in beiden Welten
   dieselben; nur die Namen und das Aussehen sind anders. Eine
   gespeicherte Karte merkt sich ihre Welt.
   Ob die Karte spielbar ist, prüft live dieselbe
   Funktion, die auch der Heimserver benutzt (pruefeKarte).

   Gespeichert wird im Browser, pro Profil, höchstens 10 Karten.
   Eigene Karten kann man allein probespielen und im Heimnetz als
   Gastgeber auswählen — in die Ruhmeshalle kommen sie nicht.

   Oben die Logik (ohne Seite, wird getestet), unten die Werkstatt.
   ============================================================ */

const EDITOR_MAX_KARTEN = 10;
const EDITOR_NAME_MAX = 20;
const EDITOR_WERKZEUGE = [
  { id: 'bahn',     zeichen: '#', symbol: '🟪', name: 'Bahn' },
  { id: 'start',    zeichen: 'S', symbol: '🌀', name: 'Start' },
  { id: 'kern',     zeichen: 'K', symbol: '💎', name: 'Kern' },
  { id: 'hochhaus', zeichen: 'x', symbol: '🏢', name: 'Hochhaus' },
  { id: 'radierer', zeichen: '.', symbol: '🧽', name: 'Radierer' }
];
/* In der Burg heißen die Werkzeuge anders (die Zeichen bleiben gleich) */
const BURG_WERKZEUGE = {
  bahn:     { symbol: '🟫', name: 'Weg' },
  start:    { symbol: '🕳️', name: 'Höhle' },
  kern:     { symbol: '💰', name: 'Schatz' },
  hochhaus: { symbol: '🌲', name: 'Wald' },
  radierer: { symbol: '🧽', name: 'Radierer' }
};

function werkzeugFuer(w, welt) {
  return welt === 'burg' ? Object.assign({}, w, BURG_WERKZEUGE[w.id]) : w;
}

/* Eine leere Platine: links ein Portal, rechts der Kern — dazwischen malen */
function leeresRaster() {
  const zeilen = [];
  for (let y = 0; y < NEON_KARTEN.ZEILEN; y++) {
    let z = '';
    for (let x = 0; x < NEON_KARTEN.SPALTEN; x++) {
      z += (x === 0 && y === 4) ? 'S' : (x === NEON_KARTEN.SPALTEN - 1 && y === 5) ? 'K' : '.';
    }
    zeilen.push(z);
  }
  return zeilen;
}

function zaehle(raster, zeichen) {
  let n = 0;
  for (const z of raster) for (const c of z) if (c === zeichen) n++;
  return n;
}

function setzeZeichen(raster, x, y, zeichen) {
  const neu = raster.slice();
  neu[y] = neu[y].slice(0, x) + zeichen + neu[y].slice(x + 1);
  return neu;
}

/* Ein Feld bemalen. Gibt {raster, hinweis} zurück; hinweis erklärt,
   warum etwas nicht ging (dann bleibt das Raster gleich).
   welt sagt nur, wie der Hinweis klingt (»Start-Portale« / »Höhlen«). */
function maleFeld(raster, x, y, werkzeugId, welt) {
  const werkzeug = EDITOR_WERKZEUGE.find(function (w) { return w.id === werkzeugId; });
  if (!werkzeug || x < 0 || y < 0 || x >= NEON_KARTEN.SPALTEN || y >= NEON_KARTEN.ZEILEN) {
    return { raster: raster, hinweis: '' };
  }
  const alt = raster[y][x];
  if (alt === werkzeug.zeichen) return { raster: raster, hinweis: '' };

  if (werkzeug.zeichen === 'S' && zaehle(raster, 'S') >= NEON_KARTEN.MAX_STARTS) {
    const worte = NEON_KARTEN.WELTEN[NEON_KARTEN.istWelt(welt) ? welt : 'neon'].worte;
    return { raster: raster, hinweis: 'Höchstens ' + NEON_KARTEN.MAX_STARTS + ' ' + worte.starts + ' — radiere erst eins weg.' };
  }
  let neu = raster;
  if (werkzeug.zeichen === 'K') {
    // Es gibt genau einen Kern: der alte zieht um
    for (let yy = 0; yy < neu.length; yy++) {
      const xx = neu[yy].indexOf('K');
      if (xx !== -1) neu = setzeZeichen(neu, xx, yy, '#');
    }
  }
  return { raster: setzeZeichen(neu, x, y, werkzeug.zeichen), hinweis: '' };
}

/* ---------- Speichern (pro Profil, im Browser) ---------- */

function kartenSchluessel() {
  const profil = typeof aktivesProfil === 'function' ? aktivesProfil() : null;
  return (profil ? 'p.' + profil.id : 'gast') + '.neon-waechter.karten';
}

function eigeneKarten() {
  const liste = leseSpeicher(kartenSchluessel(), []);
  if (!Array.isArray(liste)) return [];
  // Nur, was auch wirklich spielbar ist (falls jemand im Speicher gebastelt hat).
  // Karten ohne Welt sind aus der Zeit, als es nur Neon gab.
  return liste.filter(function (k) {
    return k && typeof k.nr === 'string' && NEON_KARTEN.pruefeKarte(k.raster, NEON_KARTEN.weltVon(k)).ok;
  });
}

function eigeneKarte(nr) {
  return eigeneKarten().find(function (k) { return k.nr === nr; }) || null;
}

/* Gibt {ok, karte} oder {ok:false, fehler} zurück. welt: in welcher Welt
   die Karte liegt (ohne Angabe: Neon, oder wie sie schon gespeichert war) */
function speichereEigeneKarte(name, raster, nr, welt) {
  const pruefung = NEON_KARTEN.pruefeKarte(raster, welt);
  if (!pruefung.ok) return { ok: false, fehler: 'So ist die Karte noch nicht spielbar: ' + pruefung.fehler[0] };
  const liste = eigeneKarten();
  const sauberName = Array.from(String(name || '').trim()).slice(0, EDITOR_NAME_MAX).join('') || 'Meine Karte';
  let karte = nr ? liste.find(function (k) { return k.nr === nr; }) : null;
  if (!karte) {
    if (liste.length >= EDITOR_MAX_KARTEN) {
      return { ok: false, fehler: 'Du hast schon ' + EDITOR_MAX_KARTEN + ' Karten. Lösche erst eine.' };
    }
    karte = { nr: 'k' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36) };
    liste.push(karte);
  }
  karte.name = sauberName;
  karte.raster = raster.slice();
  karte.welt = NEON_KARTEN.istWelt(welt) ? welt : NEON_KARTEN.weltVon(karte);
  schreibeSpeicher(kartenSchluessel(), liste);
  return { ok: true, karte: karte };
}

function loescheEigeneKarte(nr) {
  schreibeSpeicher(kartenSchluessel(), eigeneKarten().filter(function (k) { return k.nr !== nr; }));
}

/* Aus einer gespeicherten Karte wird eine spielbare (für die Regeln) */
function spielkarteAusEigener(karte) {
  const welt = NEON_KARTEN.weltVon(karte);
  return { id: 'eigene', name: karte.name, symbol: '🖌️', raster: karte.raster, welt: welt,
           wellen: NEON_KARTEN.WELTEN[welt].wellen };
}

/* ============================================================
   DIE WERKSTATT (Seite)
   ============================================================ */

const WERKSTATT = {
  raster: null,
  welt: 'neon',        // in welcher Welt wird gemalt?
  nr: null,            // welche gespeicherte Karte wird bearbeitet? (null = neu)
  werkzeug: 'bahn',
  malt: false,
  letztesFeld: null,   // beim Ziehen: wo zuletzt gemalt wurde
  maus: null
};

function zeigeEditor(karte) {
  WERKSTATT.welt = karte && NEON_KARTEN.istWelt(karte.welt) ? karte.welt : SEITE.welt;
  WERKSTATT.raster = karte ? karte.raster.slice() : leeresRaster();
  WERKSTATT.nr = karte ? karte.nr : null;
  setzeWeltAussehen(WERKSTATT.welt);
  $('editorUntertitel').textContent = texteFuer(WERKSTATT.welt).editor;
  $('editorName').value = karte ? karte.name : '';
  zeichneWerkzeuge();
  zeichneEigeneKartenListe();
  aktualisiereWerkstatt('');
  zeigeBildschirm('editor');
}

function zeichneWerkzeuge() {
  const leiste = $('werkzeuge');
  leiste.innerHTML = '';
  for (const roh of EDITOR_WERKZEUGE) {
    const w = werkzeugFuer(roh, WERKSTATT.welt);
    const knopf = document.createElement('button');
    knopf.className = 'bauknopf' + (w.id === WERKSTATT.werkzeug ? ' gewaehlt' : '');
    const symbol = document.createElement('span');
    symbol.className = 'symbol';
    symbol.textContent = w.symbol;
    const name = document.createElement('span');
    name.className = 'name';
    name.textContent = w.name;
    knopf.appendChild(symbol);
    knopf.appendChild(name);
    knopf.onclick = function () { WERKSTATT.werkzeug = w.id; zeichneWerkzeuge(); };
    leiste.appendChild(knopf);
  }
}

function werkstattPruefung() {
  return NEON_KARTEN.pruefeKarte(WERKSTATT.raster, WERKSTATT.welt);
}

function aktualisiereWerkstatt(hinweis) {
  const pruefung = werkstattPruefung();
  const status = $('editorStatus');
  if (hinweis) {
    status.textContent = hinweis;
    status.className = 'spielhinweis fehler';
  } else if (pruefung.ok) {
    status.textContent = '✅ Die Karte ist spielbar!';
    status.className = 'spielhinweis gut';
  } else {
    status.textContent = '✏️ ' + pruefung.fehler[0];
    status.className = 'spielhinweis';
  }
  $('editorProbe').disabled = !pruefung.ok;
  $('editorSpeichern').disabled = !pruefung.ok;
  zeichneWerkstatt(pruefung.ok ? pruefung.wege : null);
}

function zeichneWerkstatt(wege) {
  const st = $('editorLeinwand').getContext('2d');
  const maler = malerFuer(WERKSTATT.welt);
  const r = WERKSTATT.raster;
  const zeit = performance.now() / 1000;
  st.drawImage(maler.werkstatt.bild(r), 0, 0);
  // Ist die Karte spielbar, zeigen wir schon, wie die Wesen laufen würden
  if (wege) maler.werkstatt.fluss(st, { wege: wege.wege }, zeit);
  for (let y = 0; y < r.length; y++) {
    for (let x = 0; x < r[y].length; x++) {
      if (r[y][x] === 'S') maler.start(st, x + 0.5, y + 0.5, zeit);
      if (r[y][x] === 'K') maler.kern(st, { x: x + 0.5, y: y + 0.5 }, zeit, { herzen: 20 });
    }
  }
  if (WERKSTATT.maus) {
    st.strokeStyle = '#ffffff';
    st.lineWidth = 2;
    st.setLineDash([6, 5]);
    rundesRechteck(st, WERKSTATT.maus.x * FELD + 3, WERKSTATT.maus.y * FELD + 3, FELD - 6, FELD - 6, 10);
    st.stroke();
    st.setLineDash([]);
  }
}

/* Alle Felder auf der Linie von a nach b — wer schnell zieht, soll
   keine Lücken in der Bahn bekommen (der Browser meldet nicht jedes Feld). */
function felderZwischen(a, b) {
  const schritte = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y));
  const felder = [];
  for (let i = 1; i <= schritte; i++) {
    felder.push({ x: Math.round(a.x + (b.x - a.x) * i / schritte), y: Math.round(a.y + (b.y - a.y) * i / schritte) });
  }
  return felder;
}

function malAuf(ereignis) {
  const rahmen = $('editorLeinwand').getBoundingClientRect();
  const x = Math.floor((ereignis.clientX - rahmen.left) / rahmen.width * NEON_KARTEN.SPALTEN);
  const y = Math.floor((ereignis.clientY - rahmen.top) / rahmen.height * NEON_KARTEN.ZEILEN);
  if (x < 0 || y < 0 || x >= NEON_KARTEN.SPALTEN || y >= NEON_KARTEN.ZEILEN) return;
  const felder = WERKSTATT.letztesFeld ? felderZwischen(WERKSTATT.letztesFeld, { x: x, y: y }) : [{ x: x, y: y }];
  WERKSTATT.letztesFeld = { x: x, y: y };
  let hinweis = '';
  let geaendert = false;
  for (const f of felder) {
    const ergebnis = maleFeld(WERKSTATT.raster, f.x, f.y, WERKSTATT.werkzeug, WERKSTATT.welt);
    if (ergebnis.raster !== WERKSTATT.raster) geaendert = true;
    if (ergebnis.hinweis) hinweis = ergebnis.hinweis;
    WERKSTATT.raster = ergebnis.raster;
  }
  if (geaendert || hinweis) aktualisiereWerkstatt(hinweis);
}

function zeichneEigeneKartenListe() {
  const kasten = $('eigeneKartenListe');
  kasten.innerHTML = '';
  const liste = eigeneKarten().filter(function (k) { return NEON_KARTEN.weltVon(k) === WERKSTATT.welt; });
  if (liste.length === 0) {
    const leer = document.createElement('p');
    leer.className = 'hinweistext';
    leer.textContent = 'Noch keine eigenen Karten in ' + NEON_KARTEN.WELTEN[WERKSTATT.welt].name + '. Mal eine und tippe auf »Speichern«!';
    kasten.appendChild(leer);
    return;
  }
  for (const karte of liste) {
    const kachel = document.createElement('div');
    kachel.className = 'kartenknopf' + (karte.nr === WERKSTATT.nr ? ' gewaehlt' : '');
    const vorschau = document.createElement('canvas');
    vorschau.width = 160;
    vorschau.height = 100;
    zeichneMiniKarte(vorschau, karte.raster, null, NEON_KARTEN.weltVon(karte));
    const name = document.createElement('b');
    name.textContent = '🖌️ ' + karte.name;
    const knoepfe = document.createElement('div');
    knoepfe.className = 'knopfreihe';
    const bearbeiten = document.createElement('button');
    bearbeiten.className = 'klein';
    bearbeiten.textContent = '✏️ Bearbeiten';
    bearbeiten.onclick = function () { zeigeEditor(karte); };
    const weg = document.createElement('button');
    weg.className = 'klein gefahr';
    weg.textContent = '🗑';
    weg.title = 'Karte löschen';
    weg.onclick = function () {
      if (weg.dataset.sicher !== '1') {
        // Zweimal tippen statt eines Bestätigungsfensters
        weg.dataset.sicher = '1';
        weg.textContent = '🗑 Wirklich?';
        return;
      }
      loescheEigeneKarte(karte.nr);
      if (WERKSTATT.nr === karte.nr) WERKSTATT.nr = null;
      zeichneEigeneKartenListe();
    };
    knoepfe.appendChild(bearbeiten);
    knoepfe.appendChild(weg);
    kachel.appendChild(vorschau);
    kachel.appendChild(name);
    kachel.appendChild(knoepfe);
    kasten.appendChild(kachel);
  }
}

document.addEventListener('DOMContentLoaded', function () {
  const leinwandE = $('editorLeinwand');
  leinwandE.addEventListener('pointerdown', function (e) {
    WERKSTATT.malt = true;
    WERKSTATT.letztesFeld = null;
    if (leinwandE.setPointerCapture) leinwandE.setPointerCapture(e.pointerId);
    malAuf(e);
  });
  leinwandE.addEventListener('pointermove', function (e) {
    const rahmen = leinwandE.getBoundingClientRect();
    WERKSTATT.maus = {
      x: Math.floor((e.clientX - rahmen.left) / rahmen.width * NEON_KARTEN.SPALTEN),
      y: Math.floor((e.clientY - rahmen.top) / rahmen.height * NEON_KARTEN.ZEILEN)
    };
    // Bahn, Hochhaus und Radierer kann man ziehen; Start und Kern setzt man einzeln
    if (WERKSTATT.malt && ['bahn', 'hochhaus', 'radierer'].indexOf(WERKSTATT.werkzeug) !== -1) malAuf(e);
    else zeichneWerkstatt(werkstattPruefung().wege);
  });
  const aufhoeren = function () { WERKSTATT.malt = false; WERKSTATT.letztesFeld = null; };
  leinwandE.addEventListener('pointerup', aufhoeren);
  leinwandE.addEventListener('pointercancel', aufhoeren);
  leinwandE.addEventListener('pointerleave', function () { WERKSTATT.maus = null; zeichneWerkstatt(werkstattPruefung().wege); });

  $('knopfWerkstatt').onclick = function () { zeigeEditor(null); };
  $('editorZurueck').onclick = function (e) {
    e.preventDefault();
    setzeWeltAussehen(SEITE.welt);
    zeichneLandingPage();
    zeigeBildschirm('start');
  };
  $('editorLeeren').onclick = function () {
    WERKSTATT.raster = leeresRaster();
    WERKSTATT.nr = null;
    $('editorName').value = '';
    zeichneEigeneKartenListe();
    aktualisiereWerkstatt('');
  };
  $('editorSpeichern').onclick = function () {
    const antwort = speichereEigeneKarte($('editorName').value, WERKSTATT.raster, WERKSTATT.nr, WERKSTATT.welt);
    if (!antwort.ok) { aktualisiereWerkstatt(antwort.fehler); return; }
    WERKSTATT.nr = antwort.karte.nr;
    zeichneEigeneKartenListe();
    $('editorStatus').textContent = '💾 Gespeichert! Du findest die Karte jetzt auch bei der Kartenwahl.';
    $('editorStatus').className = 'spielhinweis gut';
  };
  $('editorProbe').onclick = function () {
    const karte = spielkarteAusEigener({ name: $('editorName').value || 'Probe', raster: WERKSTATT.raster, welt: WERKSTATT.welt });
    SEITE.ausWerkstatt = true;
    starteRunde(karte, new QuelleLokal(karte, wirSelbst(), Math.floor(Math.random() * 1e9)));
  };
});
