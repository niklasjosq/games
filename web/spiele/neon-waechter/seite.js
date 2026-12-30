/* ============================================================
   TOWER DEFENCE — die Seite drumherum.
   Weltwahl, Landing-Page, Anzeige oben (HUD), Bauleiste, Tippen
   auf die Leinwand, Pause und Endbildschirm.

   Zuerst wählt man eine Welt (💠 Neon-Wächter oder 🏰 Burg-Wächter).
   Alles danach — Karten, Türme, Lexikon, Wörter, Farben — kommt aus
   dieser Welt. #neon oder #burg in der Adresse überspringt die Wahl.

   Woher das Spiel kommt, entscheidet die »Quelle« (quelle.js):
   allein rechnet der Browser selbst, im Heimnetz der Server.
   Die Seite malt einfach, was die Quelle ihr gibt.
   ============================================================ */

function $(id) { return document.getElementById(id); }

function zeigeBildschirm(id) {
  for (const b of document.querySelectorAll('.bildschirm')) b.classList.remove('aktiv');
  $(id).classList.add('aktiv');
}

const SEITE = {
  welt: 'neon',         // welche Welt ist gewählt? (für Landing-Page und Werkstatt)
  karteJeWelt: { neon: 'platine', burg: 'dorfweg' },   // die zuletzt gewählte Karte jeder Welt
  quelle: null,
  schonErklaert: {},    // welche Wesen-Arten das »Neu!«-Banner schon erklärt hat
  karteId: 'platine',
  karte: null,          // {raster, wege, kern, starts, thema, welt} für zeichne.js
  hintergrund: null,
  ansicht: null,        // die neueste Ansicht (für Knöpfe und Anzeige)
  bauTyp: null,         // welcher Turm ist unten gewählt?
  markiert: null,       // {x, y} — angetipptes freies Feld
  auswahlTurm: null,    // id des angetippten Turms
  maus: null,           // {x, y} — wo die Maus gerade ist
  geister: [],          // Türme, die der Server noch bestätigen muss
  endeGeplant: false,
  hinweisUhr: null,
  pausiert: false,
  tempo: 1,
  ausWerkstatt: false   // Probespielen aus der Werkstatt? Dann geht es dorthin zurück
};

const SIGNAL_SYMBOLE = { daumen: '👍', hilfe: '🆘', party: '🎉', warte: '⏳' };

/* Was in jeder Welt anders erzählt wird (die Wörter wie »Gold« oder
   »Rabauken« stehen in karten.js unter WELTEN[…].worte) */
const TEXTE = {
  neon: {
    untertitel: 'Baut Neon-Türme und rettet den Beat von Neonstadt!',
    geschichte: 'In Neonstadt spielt der <b>Beat-Kern</b> die Musik für die ganze Stadt. ' +
      'Freche <b>Glitchies</b> — kleine Pixel-Wesen aus durcheinandergeratenen Daten — ' +
      'hüpfen über die Leiterbahnen und wollen den Beat durcheinanderbringen. ' +
      'Baue Türme neben die Bahn: Sie <b>entstören</b> die Glitchies, und aus jedem ' +
      'wird wieder eine fröhliche Note. Übersteht der Kern alle Wellen, habt ihr gewonnen!',
    wirkungTitel: '📋 Übersicht: Welcher Turm hilft gegen welchen Glitchie?',
    wirkungHinweis: '👍 besonders gut · · ganz normal · 👎 eher schwach · ✗ trifft gar nicht · 💡 hilft den anderen Türmen · – kämpft nicht. ' +
      'Getarnte (Tarni) sieht jeder Turm nur ganz aus der Nähe — außer im Licht vom Scheinwerfer.',
    nebenWeg: 'neben der Bahn', amWeg: 'an der Bahn',
    aufDeko: 'Auf Hochhäusern kann man nicht bauen.',
    aufWeg: 'Auf der Bahn kann man nicht bauen — tippe daneben.',
    pegel: 'Schafft ihr eine Welle locker (kein Herz verloren, kein Glitchie kam weit), steigt der Pegel: Die Glitchies ' +
      'werden zäher, es kommen mehr — und jeder bringt mehr Punkte. Wer Herzen verliert, kühlt ihn wieder ab. ' +
      'Mit Profil merkt sich das Spiel für jede Karte, wie heiß du anfängst.',
    heimnetz: 'Jedes Kind hat eigene Energie und eine eigene Farbe. Jeder entstörte Glitchie bringt <b>allen</b> Energie. ' +
      'Mit 🎁 schenkt ihr euch Energie, mit 👍 🆘 🎉 ⏳ gebt ihr euch Zeichen.',
    geldTitel: 'Deine Energie zum Bauen',
    gewonnen: 'Der Beat-Kern spielt weiter — Neonstadt tanzt!',
    verloren: '💫 Der Beat ist ausgegangen',
    editor: 'Mal deine eigene Platine: eine Bahn vom Portal 🌀 zum Kern 💎.',
    lobby: 'Bis zu 4 Kinder an verschiedenen Geräten verteidigen zusammen einen Beat-Kern.'
  },
  burg: {
    untertitel: 'Baut Türme am Burgweg und beschützt den Kronschatz!',
    geschichte: 'Tief im Keller der Königsburg funkelt der <b>Kronschatz</b>. ' +
      'Im Dunkelwald wohnen die <b>Rabauken</b> — freche Kobolde, flinke Wichtel, wackelnde Glibber ' +
      'und ihr König mit der schiefen Krone. Sie wollen den Schatz stibitzen! ' +
      'Baue Türme an den Weg: Sie <b>verscheuchen</b> die Rabauken, und jeder lässt eine Goldmünze fallen. ' +
      'Ist der Schatz nach allen Wellen noch da, habt ihr gewonnen!',
    wirkungTitel: '📋 Übersicht: Welcher Turm hilft gegen welchen Rabauken?',
    wirkungHinweis: '👍 besonders gut · · ganz normal · 👎 eher schwach · ✗ trifft gar nicht · 💡 hilft den anderen Türmen · – kämpft nicht. ' +
      'Schleicher sieht jeder Turm nur ganz aus der Nähe — außer im Licht vom Leuchtfeuer.',
    nebenWeg: 'neben dem Weg', amWeg: 'am Weg',
    aufDeko: 'Zwischen Bäumen, Felsen und Wasser kann man nicht bauen.',
    aufWeg: 'Auf dem Weg kann man nicht bauen — tippe daneben.',
    pegel: 'Schafft ihr eine Welle locker (kein Herz verloren, kein Rabauke kam weit), werden die Rabauken übermütig: ' +
      'Sie halten mehr aus, es kommen mehr — und jeder bringt mehr Punkte. Wer Herzen verliert, beruhigt sie wieder. ' +
      'Mit Profil merkt sich das Spiel für jede Karte, wie übermütig sie am Anfang sind.',
    heimnetz: 'Jedes Kind hat eigenes Gold und eine eigene Farbe. Jeder verscheuchte Rabauke bringt <b>allen</b> Gold. ' +
      'Mit 🎁 schenkt ihr euch Gold, mit 👍 🆘 🎉 ⏳ gebt ihr euch Zeichen.',
    geldTitel: 'Dein Gold zum Bauen',
    gewonnen: 'Der Kronschatz ist in Sicherheit — die ganze Burg feiert!',
    verloren: '🙈 Der Schatz ist stibitzt',
    editor: 'Mal deine eigene Landschaft: einen Weg von der Höhle 🕳️ zum Kronschatz 💰.',
    lobby: 'Bis zu 4 Kinder an verschiedenen Geräten beschützen zusammen den Kronschatz.'
  }
};

function texteFuer(welt) { return TEXTE[welt] || TEXTE.neon; }
function worteFuer(welt) { return NEON_KARTEN.WELTEN[NEON_KARTEN.istWelt(welt) ? welt : 'neon'].worte; }

/* Die Welt der laufenden Runde — sonst die gewählte */
function rundenWelt() { return SEITE.karte ? SEITE.karte.welt : SEITE.welt; }

function standardHinweis() {
  return 'Wähle unten einen Turm und tippe dann auf ein freies Feld ' + texteFuer(rundenWelt()).nebenWeg + '.';
}

/* Seite in den Farben einer Welt (stil.css: body[data-welt="burg"]) */
function setzeWeltAussehen(welt) {
  document.body.dataset.welt = NEON_KARTEN.istWelt(welt) ? welt : 'neon';
  $('lobbyUntertitel').textContent = texteFuer(welt).lobby;
}

/* ============================================================
   WELT WÄHLEN
   ============================================================ */

function waehleWelt(welt, adresseLassen) {
  if (!NEON_KARTEN.istWelt(welt)) welt = 'neon';
  SEITE.welt = welt;
  SEITE.karte = null;
  setzeWeltAussehen(welt);
  document.title = NEON_KARTEN.WELTEN[welt].name + ' — Tower Defence';
  schreibeSpeicher('neon-waechter.welt', welt);
  if (!adresseLassen && window.history && history.replaceState) history.replaceState(null, '', '#' + welt);
  SEITE.karteId = SEITE.karteJeWelt[welt];
  zeichneLandingPage();
  zeigeBildschirm('start');
}

function zeigeWeltwahl() {
  SEITE.karte = null;
  document.body.dataset.welt = 'neon';
  document.title = 'Tower Defence';
  if (window.history && history.replaceState) history.replaceState(null, '', location.pathname + location.search);
  const zuletzt = leseSpeicher('neon-waechter.welt', null);
  for (const welt of NEON_KARTEN.WELT_REIHENFOLGE) {
    const knopf = $('welt' + welt.charAt(0).toUpperCase() + welt.slice(1));
    if (!knopf) continue;
    const W = NEON_KARTEN.WELTEN[welt];
    const karten = NEON_KARTEN.kartenDerWelt(welt);
    zeichneMiniKarte(knopf.querySelector('canvas'), karten[0].raster, karten[0].thema, welt);
    knopf.querySelector('.weltzeile').textContent = W.tuerme.length + ' Türme · ' + W.wesen.length + ' ' + W.worte.wesenMehr +
      ' · ' + karten.length + ' Karten' + (welt === zuletzt ? ' · zuletzt gespielt' : '');
    knopf.classList.toggle('gewaehlt', welt === zuletzt);
  }
  zeigeBildschirm('weltwahl');
}

/* Wer spielt? Das angemeldete Profil — oder ein Gast */
function wirSelbst() {
  const profil = typeof aktivesProfil === 'function' ? aktivesProfil() : null;
  return profil
    ? { id: profil.id, name: profil.name, avatar: profil.avatar }
    : { id: 'gast', name: 'Gast', avatar: '👤' };
}

function ichInAnsicht(ansicht) {
  if (!ansicht || !SEITE.quelle) return null;
  return ansicht.spieler.find(function (s) { return s.id === SEITE.quelle.ich; }) || null;
}

/* ============================================================
   LANDING-PAGE
   ============================================================ */

/* Die Texte der Landing-Page in den Worten der gewählten Welt */
function zeichneWeltTexte() {
  const welt = SEITE.welt, W = NEON_KARTEN.WELTEN[welt], T = texteFuer(welt);
  $('startTitel').textContent = W.symbol + ' ' + W.name;
  $('startUntertitel').textContent = T.untertitel;
  $('startGeschichte').innerHTML = T.geschichte;       // eigener, fester Text — keine Eingabe von außen
  $('turmHinweis').textContent = '💥 Schaden auf Stufe 1 · 2 · 3 — und gegen welche ' + W.worte.wesenMehr +
    ' ein Turm besonders gut (👍) oder eher schwach (👎) ist.';
  $('wesenTitel').textContent = 'Die ' + W.worte.wesenMehr;
  $('wirkungTitel').textContent = T.wirkungTitel;
  $('wirkungHinweis').textContent = T.wirkungHinweis;
  $('soBauen').textContent = 'auf ein freies Feld ' + T.nebenWeg + ' tippen (am Tablet zweimal)';
  $('soWelle').innerHTML = '<b>Los!</b> oder <kbd>Leertaste</kbd> — früher starten bringt Extra-' + W.worte.geld;
  $('soPegelName').textContent = '🔥 ' + W.worte.pegel;
  $('soPegel').textContent = T.pegel;
  $('soHeimnetz').innerHTML = T.heimnetz;
  $('editorUntertitel').textContent = T.editor;
}

function zeichneLandingPage() {
  zeichneWeltTexte();
  const profil = aktivesProfil();
  if (profil) {
    const best = holeBestwert('neon-waechter');
    $('deinBestwert').textContent = best > 0 ? best + ' Punkte' : 'noch nichts';
    $('werSpielt').textContent = 'Angemeldet als ' + profil.avatar + ' ' + profil.name +
                                 ' — deine Punkte werden gespeichert.';
  } else {
    $('deinBestwert').textContent = '–';
    $('werSpielt').innerHTML = 'Als Gast unterwegs — Punkte werden nicht gespeichert. ' +
                               '<a href="../../index.html">Profil auswählen</a>';
  }
  zeichneKartenWahl();
  zeichneTurmListe();
  zeichneGlitchieLexikon();
  zeichneWirkungsTabelle();
  zeichneBestenliste('bestenliste');
}

/* Wie eine eingebaute Karte auf ihrem Knopf heißt */
function kartenEintrag(k) {
  return { id: k.id, titel: k.symbol + ' ' + k.name, schwierigkeit: k.schwierigkeit, text: k.text,
           raster: k.raster, thema: k.thema, welt: k.welt, wellen: NEON_KARTEN.WELLEN[k.wellen].length };
}

/* Alle Karten der gewählten Welt: die eingebauten und die selbst gemalten */
function waehlbareKarten() {
  const liste = NEON_KARTEN.kartenDerWelt(SEITE.welt).map(kartenEintrag);
  if (typeof eigeneKarten === 'function') {
    for (const k of eigeneKarten()) {
      if (NEON_KARTEN.weltVon(k) !== SEITE.welt) continue;
      liste.push({ id: 'eigene:' + k.nr, titel: '🖌️ ' + k.name, text: 'Selbst gemalt', raster: k.raster, welt: SEITE.welt, eigene: k });
    }
  }
  return liste;
}

/* Die erste Karte einer Welt (falls die gemerkte nicht mehr passt) */
function ersteKarte(welt) { return NEON_KARTEN.kartenDerWelt(welt)[0]; }

/* Ein Knopf mit Vorschau, Name, Schwierigkeit und Weglänge —
   für die Kartenwahl hier und in der Lobby (netz.js) */
function baueKartenKnopf(karte, gewaehlt, mitStartPegel) {
  const knopf = document.createElement('button');
  knopf.className = 'kartenknopf' + (gewaehlt ? ' gewaehlt' : '');
  const vorschau = document.createElement('canvas');
  vorschau.width = 160;
  vorschau.height = 100;
  zeichneMiniKarte(vorschau, karte.raster, karte.thema, karte.welt);
  knopf.appendChild(vorschau);
  const titel = document.createElement('b');
  titel.textContent = karte.titel;
  knopf.appendChild(titel);
  const zeile = document.createElement('span');
  zeile.className = 'kartenzeile';
  if (karte.schwierigkeit) {
    const marke = document.createElement('span');
    marke.className = 'stufenmarke ' + karte.schwierigkeit;
    marke.textContent = karte.schwierigkeit;
    zeile.appendChild(marke);
  }
  const wege = NEON_KARTEN.findeWege(karte.raster);
  if (wege) {
    const laenge = Math.max.apply(null, wege.wege.map(function (w) { return w.laenge; }));
    zeile.appendChild(document.createTextNode('🛤️ ' + laenge + ' Felder' + (karte.wellen ? ' · 🌊 ' + karte.wellen : '')));
  }
  // Allein: hier fängt dieses Kind schon heißer an (koennen.js)
  const start = mitStartPegel && typeof startPegelFuer === 'function' ? startPegelFuer(karte.id) : 0;
  if (start > 0) {
    const pegel = document.createElement('span');
    pegel.className = 'pegelmarke';
    pegel.textContent = '🔥 Start ' + start;
    pegel.title = 'So heiß fängst du hier an — weil du beim letzten Mal so gut warst';
    zeile.appendChild(pegel);
  }
  knopf.appendChild(zeile);
  const text = document.createElement('small');
  text.textContent = karte.text;
  knopf.appendChild(text);
  return knopf;
}

/* Vor die erste Karte jeder Schwierigkeit eine kleine Überschrift —
   bei so vielen Karten findet man sich so schneller zurecht */
const STUFEN_TITEL = { leicht: '🟢 Leicht', mittel: '🟡 Mittel', schwer: '🟠 Schwer', profi: '🔴 Profi',
                       meister: '🟣 Meister — 15 Wellen, für alle, die schon alles geschafft haben', eigene: '🖌️ Selbst gemalt' };

function stufenUeberschrift(kasten, karte, letzte) {
  const stufe = karte.schwierigkeit || 'eigene';
  if (stufe === letzte) return letzte;
  const titel = document.createElement('h3');
  titel.className = 'stufentitel';
  titel.textContent = STUFEN_TITEL[stufe] || stufe;
  kasten.appendChild(titel);
  return stufe;
}

function zeichneKartenWahl() {
  const kasten = $('kartenWahl');
  kasten.innerHTML = '';
  const liste = waehlbareKarten();
  if (!liste.some(function (k) { return k.id === SEITE.karteId; })) SEITE.karteId = ersteKarte(SEITE.welt).id;
  let letzteStufe = null;
  for (const karte of liste) {
    letzteStufe = stufenUeberschrift(kasten, karte, letzteStufe);
    const knopf = baueKartenKnopf(karte, karte.id === SEITE.karteId, true);
    knopf.onclick = function () {
      SEITE.karteId = karte.id;
      SEITE.karteJeWelt[SEITE.welt] = karte.id;
      zeichneKartenWahl();
    };
    kasten.appendChild(knopf);
  }
}

/* Die gewählte Karte als spielbares Objekt für die Regeln */
function gewaehlteKarte() {
  if (SEITE.karteId.indexOf('eigene:') === 0 && typeof eigeneKarte === 'function') {
    const eigene = eigeneKarte(SEITE.karteId.slice(7));
    if (eigene) return spielkarteAusEigener(eigene);
  }
  const karte = NEON_KARTEN.karteNachId(SEITE.karteId);
  return karte && karte.welt === SEITE.welt ? karte : ersteKarte(SEITE.welt);
}

/* ============================================================
   ERKLÄRUNGEN — Türme, Wesen und wer gegen wen hilft.
   Alles kommt aus karten.js (Werte, gut/schwach) und aus
   NEON_KARTEN.wirkung — die Erklärung kann also nie etwas
   anderes sagen als das Spiel.
   ============================================================ */

/* 2.4 → »2,4«, 0.45 → »0,45« */
function kommazahl(zahl) { return String(Math.round(zahl * 100) / 100).replace('.', ','); }

/* Die drei Stufen eines Werts: »9 · 16 · 26« */
function dreiStufen(t, feld, faktor) {
  return t.stufen.map(function (w) { return kommazahl(w[feld] * (faktor || 1)); }).join(' · ');
}

/* Was ein Turm genau kann — Schaden und Co. auf Stufe 1 · 2 · 3 */
function turmWerteText(id) {
  const t = NEON_KARTEN.TUERME[id], s = t.stufen, w = worteFuer(t.welt);
  const reichweite = s[0].reichweite ? ' · 🎯 ' + kommazahl(s[0].reichweite) + '–' + kommazahl(s[2].reichweite) + ' Felder' : '';
  const takt = s[0].takt ? ' · alle ' + kommazahl(s[0].takt) + (s[0].takt !== s[2].takt ? '–' + kommazahl(s[2].takt) : '') + ' s' : '';
  switch (t.art) {
    case 'puls':     return '💥 ' + dreiStufen(t, 'schaden') + ' auf jeden ' + (t.welt === 'burg' ? 'Trommelschlag' : 'Beat') +
                            ', an alle in der Nähe · bremst ' + dreiStufen(t, 'langsam', 100) + ' %' + reichweite;
    case 'kette':    return '💥 ' + dreiStufen(t, 'schaden') + ' an ' + s[0].ketten + '–' + s[2].ketten + ' ' + w.wesenMehr + takt + reichweite;
    case 'strahlen': return '💥 ' + dreiStufen(t, 'schaden') + (t.welt === 'burg' ? ' pro Bolzen, 8 Bolzen' : ' pro Strahl, 8 Strahlen') + takt + reichweite;
    case 'bombe':    return '💥 ' + dreiStufen(t, 'schaden') + ' an alle rund um den Einschlag' + takt + reichweite;
    case 'dauer':    return '💥 ' + dreiStufen(t, 'schaden') + ', wird bis zu ' +
                            kommazahl(1 + NEON_KARTEN.PRISMA_MAX_HITZE * NEON_KARTEN.PRISMA_HITZE_JE) + '-mal so stark' + takt + reichweite;
    case 'fang':     return (t.welt === 'burg' ? '🕸️' : '🧼') + ' hält ' + dreiStufen(t, 'dauer') + ' s fest' + takt + reichweite;
    case 'zurueck':  return (t.welt === 'burg' ? '🌬️' : '⏪') + ' ' + dreiStufen(t, 'zurueck') + ' Felder zurück' + takt + reichweite;
    case 'licht':    return '💡 +' + dreiStufen(t, 'licht', 100) + ' % Schaden für alle im Licht' + reichweite;
    case 'ertrag':   return w.geldSymbol + ' +' + dreiStufen(t, 'ertrag') + ' ' + w.geld + ' nach jeder Welle';
    default:         return '💥 ' + dreiStufen(t, 'schaden') + takt + reichweite;
  }
}

/* Ein kleines Glitchie-Bild mit Namen (für »gut gegen« usw.) */
function glitchieMarke(typ, gross) {
  const marke = document.createElement('span');
  marke.className = 'glitchiemarke';
  const bild = document.createElement('canvas');
  bild.width = bild.height = gross || 28;
  maleGlitchieBild(bild, typ);
  marke.appendChild(bild);
  marke.appendChild(document.createTextNode(NEON_KARTEN.GLITCHIES[typ].name));
  return marke;
}

function zeichneTurmListe() {
  const kasten = $('turmListe');
  kasten.innerHTML = '';
  const W = NEON_KARTEN.WELTEN[SEITE.welt];
  for (const id of W.tuerme) {
    const t = NEON_KARTEN.TUERME[id];
    const div = document.createElement('div');
    div.className = 'turmkarte';
    const name = document.createElement('b');
    name.textContent = t.symbol + ' ' + t.name + ' — ' + t.kosten[0] + ' ' + W.worte.geldSymbol;
    div.appendChild(name);
    div.appendChild(document.createTextNode(t.text));
    const werte = document.createElement('small');
    werte.className = 'turmwerte';
    werte.textContent = turmWerteText(id);
    div.appendChild(werte);

    const listen = wirkungsListen(id);
    const zeilen = [['👍 gut gegen', listen.gut, 'gut'], ['👎 schwach gegen', listen.schwach, 'schwach'],
                    ['✗ trifft nicht', listen.nicht, 'nicht']];
    for (const z of zeilen) {
      if (!z[1].length) continue;
      const zeile = document.createElement('div');
      zeile.className = 'wirkzeile ' + z[2];
      const titel = document.createElement('span');
      titel.textContent = z[0] + ':';
      zeile.appendChild(titel);
      for (const typ of z[1]) zeile.appendChild(glitchieMarke(typ));
      div.appendChild(zeile);
    }
    if (t.art === 'licht') {
      const zeile = document.createElement('div');
      zeile.className = 'wirkzeile gut';
      zeile.textContent = '💡 hilft allen anderen Türmen in seinem Licht';
      div.appendChild(zeile);
    }
    kasten.appendChild(div);
  }
}

/* Das Lexikon: Bild, Name, was es kann, wie viele Herzen es kostet */
function zeichneGlitchieLexikon() {
  const kasten = $('glitchieLexikon');
  kasten.innerHTML = '';
  const W = NEON_KARTEN.WELTEN[SEITE.welt];
  for (const typ of W.wesen) {
    const g = NEON_KARTEN.GLITCHIES[typ];
    const div = document.createElement('div');
    div.className = 'glitchiekarte';
    const bild = document.createElement('canvas');
    bild.width = bild.height = 56;
    maleGlitchieBild(bild, typ);
    div.appendChild(bild);
    const text = document.createElement('div');
    const name = document.createElement('b');
    name.textContent = g.name + ' · ' + '❤️'.repeat(g.schaden);
    text.appendChild(name);
    text.appendChild(document.createTextNode(g.text));
    // Wer hilft besonders gut gegen ihn?
    const helfer = W.tuerme.filter(function (t) { return NEON_KARTEN.wirkung(t, typ) === 'gut'; });
    if (helfer.length) {
      const zeile = document.createElement('small');
      zeile.textContent = '👍 ' + helfer.map(function (t) { return NEON_KARTEN.TUERME[t].symbol + ' ' + NEON_KARTEN.TUERME[t].name; }).join(', ');
      text.appendChild(zeile);
    }
    div.appendChild(text);
    kasten.appendChild(div);
  }
}

/* Die große Übersicht: Zeilen = Türme, Spalten = Glitchies */
const WIRKUNG_ZEICHEN = { gut: '👍', schwach: '👎', nicht: '✗', normal: '·', licht: '💡', keine: '–' };
const WIRKUNG_WORT = { gut: 'besonders gut', schwach: 'eher schwach', nicht: 'trifft gar nicht', normal: 'ganz normal',
                       licht: 'hilft den anderen Türmen', keine: 'kämpft nicht' };

function zeichneWirkungsTabelle() {
  const tabelle = $('wirkungsTabelle');
  tabelle.innerHTML = '';
  const W = NEON_KARTEN.WELTEN[SEITE.welt];
  const kopf = document.createElement('tr');
  kopf.appendChild(document.createElement('th'));
  for (const typ of W.wesen) {
    const th = document.createElement('th');
    th.title = NEON_KARTEN.GLITCHIES[typ].name;
    const bild = document.createElement('canvas');
    bild.width = bild.height = 34;
    maleGlitchieBild(bild, typ);
    th.appendChild(bild);
    const name = document.createElement('small');
    name.textContent = NEON_KARTEN.GLITCHIES[typ].name;
    th.appendChild(name);
    kopf.appendChild(th);
  }
  tabelle.appendChild(kopf);
  for (const id of W.tuerme) {
    const t = NEON_KARTEN.TUERME[id];
    const zeile = document.createElement('tr');
    const name = document.createElement('th');
    name.textContent = t.symbol + ' ' + t.name;
    zeile.appendChild(name);
    for (const typ of W.wesen) {
      const w = NEON_KARTEN.wirkung(id, typ);
      const td = document.createElement('td');
      td.className = 'wirkung-' + w;
      td.textContent = WIRKUNG_ZEICHEN[w];
      td.title = t.name + ' gegen ' + NEON_KARTEN.GLITCHIES[typ].name + ': ' + WIRKUNG_WORT[w];
      zeile.appendChild(td);
    }
    tabelle.appendChild(zeile);
  }
}

function zeichneBestenliste(id) {
  const liste = holeBestenliste('neon-waechter');
  const ol = $(id);
  ol.innerHTML = '';
  if (liste.length === 0) {
    ol.innerHTML = '<li class="leer">Noch keine Punkte — sei die oder der Erste!</li>';
    return;
  }
  const medaillen = ['🥇', '🥈', '🥉', '4.', '5.'];
  liste.forEach(function (e, i) {
    const li = document.createElement('li');
    const wer = document.createElement('span');
    wer.textContent = medaillen[i] + ' ' + (e.avatar || '') + ' ' + e.name;
    const punkte = document.createElement('b');
    punkte.textContent = e.punkte;
    li.appendChild(wer);
    li.appendChild(punkte);
    ol.appendChild(li);
  });
}

/* ============================================================
   EINE RUNDE STARTEN
   ============================================================ */

/* karte: {id, raster, wellen, welt}; quelle: QuelleLokal oder QuelleNetz */
function starteRunde(karte, quelle) {
  if (SEITE.quelle) SEITE.quelle.beende();
  const wege = NEON_KARTEN.findeWege(karte.raster);
  const welt = NEON_KARTEN.weltVon(karte);
  const W = NEON_KARTEN.WELTEN[welt];
  SEITE.quelle = quelle;
  SEITE.karte = { raster: karte.raster, wege: wege.wege, kern: wege.kern, starts: wege.starts,
                  thema: karte.thema || (welt === 'burg' ? 'wiese' : 'magenta'), welt: welt };
  setzeWeltAussehen(welt);
  $('hudGeldSymbol').textContent = W.worte.geldSymbol;
  $('hudGeldKasten').title = texteFuer(welt).geldTitel;
  $('hudHerzenKasten').title = 'So viele Herzen hat der ' + W.worte.kern + ' noch';
  $('hudPegelKasten').title = W.worte.pegel + ': steigt, wenn ihr eine Welle locker schafft';
  if (typeof setzeKlangWelt === 'function') setzeKlangWelt(welt);
  SEITE.hintergrund = baueHintergrund(SEITE.karte);
  // Auch der Rahmen um die Leinwand leuchtet in den Farben der Karte
  const farben = themaFuer(SEITE.karte.thema);
  // Neon: der Rahmen leuchtet in den Farben der Karte. Burg: ein Holzrahmen (stil.css)
  $('leinwand').style.borderColor = welt === 'neon' ? farben.bahn + '80' : '';
  $('leinwand').style.boxShadow = welt === 'neon' ? '0 0 30px ' + farben.bahn + '40, 0 12px 40px rgba(0, 0, 0, .5)' : '';
  SEITE.bauTyp = null;
  SEITE.markiert = null;
  SEITE.auswahlTurm = null;
  SEITE.geister = [];
  SEITE.endeGeplant = false;
  SEITE.pausiert = false;
  SEITE.tempo = 1;
  leereEffekte();

  $('knopfPause').classList.toggle('versteckt', !quelle.allein);
  $('knopfTempo').classList.remove('versteckt');    // allein und im Heimnetz
  zeigeTempo();
  $('knopfVerlassen').classList.toggle('versteckt', quelle.allein);
  $('teamLeiste').classList.toggle('versteckt', quelle.allein);
  $('teamLeiste').dataset.stand = '';
  $('signalLeiste').classList.toggle('versteckt', quelle.allein);
  zeichneSignalLeiste();
  zeichneBauLeiste();
  $('turmInfo').classList.add('versteckt');
  zeigeHinweis(standardHinweis());
  zeigeBildschirm('spiel');
  starteBeat();
}

function starteAllein() {
  SEITE.ausWerkstatt = false;
  const karte = gewaehlteKarte();
  // Mit dem gemerkten Pegel anfangen (eigene Karten und Gäste: 0).
  // Zum Ausprobieren: ?debug=1&pegel=5
  const gemerkt = typeof startPegelFuer === 'function' ? startPegelFuer(SEITE.karteId) : 0;
  const probe = debugAn() && /[?&]pegel=(\d+)/.exec(location.search);
  const quelle = new QuelleLokal(karte, wirSelbst(), Math.floor(Math.random() * 1e9), probe ? Number(probe[1]) : gemerkt);
  if (debugAn()) quelle.z.spieler[0].energie = 5000;
  starteRunde(karte, quelle);
}

function debugAn() {
  return location.search.indexOf('debug=1') !== -1;
}

/* ============================================================
   BAUEN UND TIPPEN
   ============================================================ */

/* Die Türme der Welt, in der gerade gespielt wird */
function rundenTuerme() { return NEON_KARTEN.WELTEN[rundenWelt()].tuerme; }

function zeichneBauLeiste() {
  const leiste = $('bauLeiste');
  leiste.innerHTML = '';
  const geld = ' ' + worteFuer(rundenWelt()).geldSymbol;
  rundenTuerme().forEach(function (id, i) {
    const t = NEON_KARTEN.TUERME[id];
    const knopf = document.createElement('button');
    knopf.className = 'bauknopf';
    knopf.dataset.typ = id;
    knopf.innerHTML = '<span class="symbol"></span><span class="name"></span>' +
                      '<span class="preis"></span><kbd></kbd>';
    knopf.querySelector('.symbol').textContent = t.symbol;
    knopf.querySelector('.name').textContent = t.name;
    knopf.querySelector('.preis').textContent = t.kosten[0] + geld;
    knopf.querySelector('kbd').textContent = TURM_TASTEN_NAMEN[i] || '';
    knopf.title = t.name + ': ' + t.text + '\n' + wirkungsText(id);
    knopf.onclick = function () { waehleTurm(id); };
    leiste.appendChild(knopf);
  });
}

/* Gegen wen ist ein Turm gut, gegen wen schwach, wen trifft er nicht?
   (aus NEON_KARTEN.wirkung — dieselben Regeln wie im Spiel) */
function wirkungsListen(turmId) {
  const listen = { gut: [], schwach: [], nicht: [] };
  for (const typ of NEON_KARTEN.WELTEN[NEON_KARTEN.TUERME[turmId].welt].wesen) {
    const w = NEON_KARTEN.wirkung(turmId, typ);
    // Getarnte sind für (fast) alle schwer — das sagt das Lexikon, nicht jede Turm-Zeile
    if (w === 'schwach' && NEON_KARTEN.GLITCHIES[typ].getarnt) continue;
    if (listen[w]) listen[w].push(typ);
  }
  return listen;
}

function wirkungsText(turmId) {
  const t = NEON_KARTEN.TUERME[turmId];
  if (t.kaempft === false) return 'Kämpft nicht.';
  const name = function (typ) { return NEON_KARTEN.GLITCHIES[typ].name; };
  const l = wirkungsListen(turmId);
  const teile = [];
  if (l.gut.length) teile.push('👍 gut gegen ' + l.gut.map(name).join(', '));
  if (l.schwach.length) teile.push('👎 schwach gegen ' + l.schwach.map(name).join(', '));
  if (l.nicht.length) teile.push('✗ trifft nicht: ' + l.nicht.map(name).join(', '));
  return teile.join(' · ');
}

function aktualisiereBauLeiste(energie) {
  for (const knopf of $('bauLeiste').children) {
    const typ = knopf.dataset.typ;
    knopf.classList.toggle('gewaehlt', typ === SEITE.bauTyp);
    knopf.classList.toggle('zuteuer', energie < NEON_KARTEN.TUERME[typ].kosten[0]);
  }
}

function waehleTurm(typ) {
  SEITE.auswahlTurm = null;
  $('turmInfo').classList.add('versteckt');
  if (SEITE.markiert) {
    // Erst Feld angetippt, dann Turm gewählt → gleich bauen
    baue(typ, SEITE.markiert.x, SEITE.markiert.y);
    SEITE.markiert = null;
    return;
  }
  SEITE.bauTyp = SEITE.bauTyp === typ ? null : typ;
  const daten = NEON_KARTEN.TUERME[typ];
  zeigeHinweis(!SEITE.bauTyp ? standardHinweis()
    : daten.symbol + ' ' + daten.name + ' gewählt — tippe auf ein freies Feld' +
      (daten.art === 'ertrag' ? ' (die ' + daten.name + ' muss nicht ' +
                                texteFuer(daten.welt).amWeg + ' stehen).' : '.'));
}

function baue(typ, x, y) {
  const antwort = SEITE.quelle.befehl({ art: 'baue', typ: typ, x: x, y: y });
  if (antwort && !antwort.ok) { zeigeFehler(antwort.fehler); return; }
  if (!antwort) {
    // Im Heimnetz: so lange einen »Geist« zeigen, bis der Server antwortet
    SEITE.geister.push({ x: x, y: y, typ: typ, bis: performance.now() + 1500 });
  }
  zeigeHinweis(standardHinweis());
}

/* Ein Feld wurde angetippt. maus = mit der Maus (dann sofort bauen),
   sonst (Finger) erst beim zweiten Tippen — so baut niemand aus Versehen. */
function tippeFeld(x, y, maus) {
  const ansicht = SEITE.ansicht;
  if (!ansicht) return;
  const turm = ansicht.tuerme.find(function (t) { return t.x === x && t.y === y; });
  if (turm) {
    SEITE.markiert = null;
    SEITE.auswahlTurm = SEITE.auswahlTurm === turm.id ? null : turm.id;
    zeigeTurmInfo();
    return;
  }
  SEITE.auswahlTurm = null;
  $('turmInfo').classList.add('versteckt');

  const zeichen = SEITE.karte.raster[y][x];
  if (zeichen !== '.') {
    SEITE.markiert = null;
    const T = texteFuer(rundenWelt());
    zeigeHinweis(zeichen === 'x' ? T.aufDeko : T.aufWeg);
    return;
  }
  const schonMarkiert = SEITE.markiert && SEITE.markiert.x === x && SEITE.markiert.y === y;
  if (SEITE.bauTyp && (maus || schonMarkiert)) {
    baue(SEITE.bauTyp, x, y);
    SEITE.markiert = null;
  } else if (SEITE.bauTyp) {
    SEITE.markiert = { x: x, y: y };
    zeigeHinweis('Nochmal tippen zum Bauen.');
  } else {
    SEITE.markiert = schonMarkiert ? null : { x: x, y: y };
    zeigeHinweis(SEITE.markiert ? 'Welcher Turm soll hierhin? Wähle unten.' : standardHinweis());
  }
}

function zeigeTurmInfo() {
  const ansicht = SEITE.ansicht;
  const turm = ansicht && ansicht.tuerme.find(function (t) { return t.id === SEITE.auswahlTurm; });
  if (!turm) {
    SEITE.auswahlTurm = null;
    $('turmInfo').classList.add('versteckt');
    return;
  }
  const daten = NEON_KARTEN.TUERME[turm.typ];
  const eigener = turm.besitzer === SEITE.quelle.ich;
  const besitzer = ansicht.spieler.find(function (s) { return s.id === turm.besitzer; });
  const kosten = NEON_REGELN.verbesserungsKosten(turm);

  $('turmInfoText').textContent = daten.symbol + ' ' + daten.name + ' · Stufe ' + (turm.stufe + 1) +
    (eigener || !besitzer ? '' : ' · gehört ' + besitzer.avatar + ' ' + besitzer.name);
  $('turmInfoWirkung').textContent = wirkungsText(turm.typ);
  $('knopfVerbessern').classList.toggle('versteckt', !eigener);
  $('knopfVerkaufen').classList.toggle('versteckt', !eigener);
  $('knopfVerbessern').disabled = kosten === null;
  const geld = ' ' + worteFuer(daten.welt).geldSymbol;
  $('knopfVerbessern').textContent = kosten === null ? '⭐ Ganz oben' : '⬆️ Verbessern (' + kosten + geld + ')';
  $('knopfVerkaufen').textContent = '💰 Verkaufen (+' + NEON_REGELN.verkaufsWert(turm) + geld + ')';
  $('turmInfo').classList.remove('versteckt');
}

function turmBefehl(art) {
  if (SEITE.auswahlTurm === null) return;
  const antwort = SEITE.quelle.befehl({ art: art, turm: SEITE.auswahlTurm });
  if (antwort && !antwort.ok) { zeigeFehler(antwort.fehler); return; }
  if (art === 'verkaufe') {
    SEITE.auswahlTurm = null;
    $('turmInfo').classList.add('versteckt');
  }
}

function losOderBereit() {
  if (!SEITE.ansicht || SEITE.ansicht.status !== 'aufbau') return;
  const antwort = SEITE.quelle.befehl({ art: 'bereit' });
  if (antwort && !antwort.ok) zeigeFehler(antwort.fehler);
}

function zeigeHinweis(text) {
  if (SEITE.hinweisUhr) return;     // eine Fehlermeldung bleibt kurz stehen
  $('hinweis').textContent = text;
  $('hinweis').classList.remove('fehler');
}

function zeigeFehler(text) {
  tonFehler();
  if (SEITE.hinweisUhr) clearTimeout(SEITE.hinweisUhr);
  $('hinweis').textContent = text;
  $('hinweis').classList.add('fehler');
  SEITE.hinweisUhr = setTimeout(function () {
    SEITE.hinweisUhr = null;
    zeigeHinweis(standardHinweis());
  }, 2200);
}

/* Wo auf der Leinwand wurde getippt? (Die Leinwand ist per CSS skaliert) */
function feldAus(ereignis) {
  const rahmen = $('leinwand').getBoundingClientRect();
  const x = Math.floor((ereignis.clientX - rahmen.left) / rahmen.width * NEON_KARTEN.SPALTEN);
  const y = Math.floor((ereignis.clientY - rahmen.top) / rahmen.height * NEON_KARTEN.ZEILEN);
  if (x < 0 || y < 0 || x >= NEON_KARTEN.SPALTEN || y >= NEON_KARTEN.ZEILEN) return null;
  return { x: x, y: y };
}

/* ============================================================
   ANZEIGE OBEN UND TEAM
   ============================================================ */

function setzeText(id, text) {
  const el = $(id);
  if (el.textContent !== String(text)) el.textContent = text;
}

function aktualisiereHud(ansicht) {
  const ich = ichInAnsicht(ansicht);
  setzeText('hudHerzen', ansicht.herzen);
  setzeText('hudWelle', ansicht.welle);
  setzeText('hudWellen', ansicht.wellenGesamt);
  setzeText('hudEnergie', ich ? ich.energie : 0);
  setzeText('hudPunkte', ansicht.punkte);
  setzeText('hudPegel', ansicht.pegel || 0);
  // Im Heimnetz kommt das Tempo vom Server
  if (!SEITE.quelle.allein && SEITE.tempo !== (ansicht.tempo || 1)) {
    SEITE.tempo = ansicht.tempo || 1;
    zeigeTempo();
  }
  $('hudPegelKasten').classList.toggle('heiss', ansicht.pegel > 0);
  aktualisiereBauLeiste(ich ? ich.energie : 0);

  const los = $('knopfLos');
  const bauzeit = ansicht.status === 'aufbau';
  los.classList.toggle('versteckt', !bauzeit);
  if (bauzeit) {
    const sek = ansicht.countdown !== null ? ' (' + ansicht.countdown + ')' : '';
    if (ich && ich.bereit) {
      setzeText('knopfLos', '⏳ Warte auf die anderen' + sek);
      los.disabled = true;
    } else {
      setzeText('knopfLos', (SEITE.quelle.allein ? 'Los! ▶' : '✅ Bereit') + sek);
      los.disabled = false;
    }
  }

  if (!SEITE.quelle.allein) aktualisiereTeam(ansicht);
  if (SEITE.auswahlTurm !== null) zeigeTurmInfo();
}

/* Für das Team: wer ist dabei, wie viel Energie, wer ist bereit? */
function aktualisiereTeam(ansicht) {
  const leiste = $('teamLeiste');
  const schluessel = JSON.stringify(ansicht.spieler) + ansicht.status;
  if (leiste.dataset.stand === schluessel) return;
  leiste.dataset.stand = schluessel;
  leiste.innerHTML = '';
  const geld = ' ' + worteFuer(rundenWelt()).geldSymbol;
  for (const s of ansicht.spieler) {
    const kind = document.createElement('div');
    kind.className = 'teamkind' + (s.da ? '' : ' weg');
    kind.style.borderColor = s.farbe;
    const tier = document.createElement('span');
    tier.className = 'tier';
    tier.textContent = s.avatar;
    const text = document.createElement('span');
    text.textContent = s.name + ' · ' + s.energie + geld +
      (ansicht.status === 'aufbau' && s.bereit ? ' · ✅' : '') + (s.da ? '' : ' · 💤');
    kind.appendChild(tier);
    kind.appendChild(text);
    if (s.id !== SEITE.quelle.ich) {
      const schenken = document.createElement('button');
      schenken.className = 'klein';
      schenken.textContent = '🎁 ' + NEON_REGELN.SCHENK_MENGE + geld;
      schenken.title = s.name + ' ' + NEON_REGELN.SCHENK_MENGE + ' ' + worteFuer(rundenWelt()).geld + ' schenken';
      schenken.onclick = function () {
        const antwort = SEITE.quelle.befehl({ art: 'schenke', an: s.id });
        if (antwort && !antwort.ok) zeigeFehler(antwort.fehler);
      };
      kind.appendChild(schenken);
    }
    leiste.appendChild(kind);
  }
}

function zeichneSignalLeiste() {
  const leiste = $('signalLeiste');
  leiste.innerHTML = '';
  for (const art of NEON_REGELN.SIGNALE) {
    const knopf = document.createElement('button');
    knopf.className = 'klein';
    knopf.textContent = SIGNAL_SYMBOLE[art];
    knopf.title = { daumen: 'Super!', hilfe: 'Hilfe hier!', party: 'Juhu!', warte: 'Wartet kurz!' }[art];
    knopf.onclick = function () {
      const b = { art: 'signal', signal: art };
      // Hilfe-Zeichen zeigen auf das markierte Feld, wenn es eins gibt
      if (SEITE.markiert) { b.x = SEITE.markiert.x; b.y = SEITE.markiert.y; }
      SEITE.quelle.befehl(b);
    };
    leiste.appendChild(knopf);
  }
}

/* ============================================================
   ENDE
   ============================================================ */

function pruefeEnde(ansicht) {
  if (!ansicht.ergebnis || SEITE.endeGeplant) return;
  SEITE.endeGeplant = true;
  // Selbst gemalte Karten zählen nicht für Bestwert und Bestenliste
  if (ansicht.ergebnis.karte !== 'eigene') speichereErgebnis('neon-waechter', ansicht.ergebnis.punkte);
  const quelle = SEITE.quelle;
  // Allein: den Start-Pegel fürs nächste Mal merken (null = Gast oder eigene Karte)
  SEITE.naechsterPegel = quelle.allein && typeof merkePegel === 'function'
    ? merkePegel(ansicht.ergebnis.karte, quelle.startPegel, ansicht.ergebnis) : null;
  setTimeout(function () {
    // Inzwischen woanders (z. B. alle zurück in den Raum)? Dann nicht dazwischenfunken.
    if (SEITE.quelle !== quelle) return;
    stoppeBeat();
    zeigeEndbildschirm(ansicht.ergebnis);
  }, 3200);
}

function zeigeEndbildschirm(ergebnis) {
  const welt = NEON_KARTEN.istWelt(ergebnis.welt) ? ergebnis.welt : rundenWelt();
  const T = texteFuer(welt), w = worteFuer(welt);
  const titel = $('endeTitel');
  titel.textContent = ergebnis.gewonnen ? '🏆 Gewonnen!' : T.verloren;
  titel.className = 'titel ' + (ergebnis.gewonnen ? 'gruen' : 'lila');
  $('endeSterne').textContent = '⭐'.repeat(ergebnis.sterne) + '☆'.repeat(3 - ergebnis.sterne);
  $('endePunkte').textContent = ergebnis.punkte + ' Punkte';
  $('endeGrund').textContent = ergebnis.gewonnen
    ? T.gewonnen + ' Noch ' + ergebnis.herzen + ' von 20 Herzen übrig.'
    : 'Bis Welle ' + ergebnis.welle + ' von ' + (ergebnis.wellen || 10) + ' gekommen. Nicht schlimm — gleich nochmal!';
  $('endeZusatz').textContent = ergebnis.entstoert + ' ' + w.wesenMehr + ' ' + w.besiegt + '.' +
    (ergebnis.gewonnen && ergebnis.sterne < 3 ? ' Für 3 Sterne müssen am Ende noch 18 Herzen übrig sein.' : '');
  const naechster = SEITE.naechsterPegel;
  $('endePegel').textContent = '🔥 Höchster ' + w.pegel + ': ' + (ergebnis.pegelMax || 0) +
    (naechster === null || naechster === undefined ? ''
      : naechster > 0 ? ' — nächstes Mal fängst du hier bei 🔥 ' + naechster + ' an.'
      : ' — nächstes Mal fängst du hier bei 🔥 0 an.');

  const team = $('endeTeam');
  team.innerHTML = '';
  if (ergebnis.team.length > 1) {
    for (const k of ergebnis.team) {
      const span = document.createElement('span');
      span.textContent = k.avatar + ' ' + k.name;
      team.appendChild(span);
    }
  }
  zeichneBestenliste('endeBestenliste');
  const imNetz = SEITE.quelle && !SEITE.quelle.allein;
  $('endeRuhm').textContent = imNetz && typeof ruhmZusatz === 'function' ? ruhmZusatz() : '';
  $('knopfNochmal').textContent = imNetz ? 'Zurück in den Raum 🔁' : 'Nochmal spielen 🔁';
  $('knopfAndereKarte').classList.toggle('versteckt', imNetz);
  $('knopfAndereKarte').textContent = SEITE.ausWerkstatt ? '🖌️ Zurück in die Werkstatt' : 'Andere Karte';
  setzePause(false);
  zeigeBildschirm('ende');
}

/* Nach einer Runde allein: zurück zur Kartenwahl — oder in die
   Werkstatt, wenn es nur ein Probespiel war */
function zurueckNachDemSpiel() {
  if (SEITE.ausWerkstatt && typeof zeigeEditor === 'function') {
    SEITE.ausWerkstatt = false;
    // Genau so, wie die Karte vor dem Probespiel aussah — auch ungespeichert
    zeigeEditor({ nr: WERKSTATT.nr, name: $('editorName').value, raster: WERKSTATT.raster, welt: WERKSTATT.welt });
    return;
  }
  SEITE.karte = null;
  setzeWeltAussehen(SEITE.welt);
  zeichneLandingPage();
  zeigeBildschirm('start');
}

/* ============================================================
   PAUSE UND TEMPO (nur allein)
   ============================================================ */

function setzePause(an) {
  if (!SEITE.quelle || !SEITE.quelle.allein) an = false;
  SEITE.pausiert = an;
  if (SEITE.quelle && SEITE.quelle.setzePause) SEITE.quelle.setzePause(an);
  $('pause').classList.toggle('offen', an);
}

/* ⏩ schaltet weiter: 1× → 2× → 3× → 4× → wieder 1×.
   Allein sofort hier im Browser. Im Heimnetz entscheidet der Server:
   schneller machen darf, wer den Raum aufgemacht hat — zurück auf 1×
   darf jedes Kind, dem es zu schnell wird. */
function schalteTempo() {
  if (!SEITE.quelle) return;
  if (SEITE.quelle.allein) {
    SEITE.tempo = SEITE.tempo >= 4 ? 1 : SEITE.tempo + 1;
    SEITE.quelle.setzeTempo(SEITE.tempo);
    zeigeTempo();
    return;
  }
  const darf = typeof darfTempoBestimmen === 'function' && darfTempoBestimmen();
  if (!darf && SEITE.tempo === 1) { zeigeFehler('Schneller machen darf, wer den Raum aufgemacht hat.'); return; }
  const neu = darf ? (SEITE.tempo >= 4 ? 1 : SEITE.tempo + 1) : 1;
  const antwort = SEITE.quelle.befehl({ art: 'tempo', tempo: neu });
  if (antwort && !antwort.ok) zeigeFehler(antwort.fehler);
}

function zeigeTempo() {
  const knopf = $('knopfTempo');
  knopf.classList.toggle('gewaehlt', SEITE.tempo > 1);
  knopf.textContent = SEITE.tempo > 1 ? '⏩ ' + SEITE.tempo + '×' : '⏩';
  const imNetz = SEITE.quelle && !SEITE.quelle.allein;
  const darf = !imNetz || (typeof darfTempoBestimmen === 'function' && darfTempoBestimmen());
  knopf.title = !darf ? (SEITE.tempo > 1 ? 'Wieder normal schnell (T)' : 'Schneller machen darf, wer den Raum aufgemacht hat')
    : SEITE.tempo >= 4 ? 'Zurück auf normales Tempo (T)'
    : 'Schneller: ' + (SEITE.tempo + 1) + '× (T)' + (imNetz ? ' — gilt in den Wellen, die Bauzeit bleibt normal' : '');
}

function schalteTon() {
  setzeKlang(!KLANG.an);
  $('knopfTon').textContent = KLANG.an ? '🔊' : '🔇';
  schreibeSpeicher('neon-waechter.ton', KLANG.an);
}

/* ============================================================
   TASTEN UND TIPPEN
   ============================================================ */

/* Tasten für die Türme: 1–9, 0 und die Taste rechts daneben (ß bzw. -) */
const TURM_TASTEN = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus'];
const TURM_TASTEN_NAMEN = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'ß'];

document.addEventListener('keydown', function (e) {
  if (!$('spiel').classList.contains('aktiv')) return;
  if (e.code === 'KeyP') { setzePause(!SEITE.pausiert); e.preventDefault(); return; }
  if (SEITE.pausiert) return;

  const turmNr = TURM_TASTEN.indexOf(e.code);
  if (turmNr !== -1 && turmNr < rundenTuerme().length) {
    waehleTurm(rundenTuerme()[turmNr]);
    e.preventDefault();
  } else if (e.code === 'KeyT') {
    schalteTempo();
    e.preventDefault();
  } else if (e.code === 'Space') {
    losOderBereit();
    e.preventDefault();
  } else if (e.code === 'Escape') {
    SEITE.bauTyp = null;
    SEITE.markiert = null;
    SEITE.auswahlTurm = null;
    $('turmInfo').classList.add('versteckt');
    zeigeHinweis(standardHinweis());
  } else if (e.code === 'KeyU' && SEITE.auswahlTurm !== null) {
    turmBefehl('verbessere');
  }
});

/* Allein: Wer das Fenster wechselt, macht automatisch Pause */
document.addEventListener('visibilitychange', function () {
  if (document.hidden && SEITE.quelle && SEITE.quelle.allein &&
      $('spiel').classList.contains('aktiv') && !SEITE.endeGeplant) setzePause(true);
});

/* ============================================================
   DIE SCHLEIFE
   ============================================================ */

let letztesBild = 0;
let leinwand = null;
let stift = null;

function seitenSchleife(jetzt) {
  const dt = letztesBild ? Math.min(0.1, (jetzt - letztesBild) / 1000) : 0;
  letztesBild = jetzt;

  if (SEITE.quelle && $('spiel').classList.contains('aktiv')) {
    SEITE.quelle.weiter(dt);
    const bild = SEITE.quelle.bild();
    if (bild.ansicht) {
      SEITE.ansicht = bild.ansicht;
      for (const e of SEITE.quelle.ereignisse()) {
        effektFuer(e, bild.ansicht, SEITE.karte, SEITE.quelle.ich);
        tonFuer(e);
      }
      meldeNeueGlitchies(bild.glitchies);
      SEITE.geister = SEITE.geister.filter(function (g) {
        return g.bis > jetzt && !bild.ansicht.tuerme.some(function (t) { return t.x === g.x && t.y === g.y; });
      });
      zeichneSzene(stift, {
        karte: SEITE.karte,
        hintergrund: SEITE.hintergrund,
        ansicht: bild.ansicht,
        glitchies: bild.glitchies,
        zeit: bild.zeit,
        dt: SEITE.pausiert ? 0 : dt,
        ich: SEITE.quelle.ich,
        vorschau: vorschau(bild.ansicht),
        auswahlTurm: SEITE.auswahlTurm,
        markiert: SEITE.bauTyp ? null : SEITE.markiert,
        geister: SEITE.geister
      });
      if (!SEITE.quelle.allein && !SEITE.quelle.verbunden()) zeichneVerbindungsHinweis(stift);
      aktualisiereHud(bild.ansicht);
      pruefeEnde(bild.ansicht);
    } else if (!SEITE.quelle.allein) {
      // Noch kein Spielstand vom Server da
      stift.fillStyle = '#060a1c';
      stift.fillRect(0, 0, BREITE, HOEHE);
    }
  }
  requestAnimationFrame(seitenSchleife);
}

/* Taucht eine Wesen-Art zum allerersten Mal auf (auf diesem Gerät),
   erklärt ein Banner kurz, was sie kann. Die »einfachen« (Pixel, Mini,
   Kobold, Glibberchen) kennt jeder. */
function meldeNeueGlitchies(glitchies) {
  for (const g of glitchies) {
    const daten = NEON_KARTEN.GLITCHIES[g.typ];
    if (!daten || NEON_KARTEN.WELTEN[daten.welt].einfach.indexOf(g.typ) !== -1 || SEITE.schonErklaert[g.typ]) continue;
    SEITE.schonErklaert[g.typ] = true;
    schreibeSpeicher('neon-waechter.gesehen', Object.keys(SEITE.schonErklaert));
    neuerGlitchieBanner(g.typ);
  }
}

/* Der »Geisterturm« unter der Maus oder auf dem markierten Feld */
function vorschau(ansicht) {
  if (!SEITE.bauTyp) return null;
  const feld = SEITE.markiert || SEITE.maus;
  if (!feld || SEITE.karte.raster[feld.y][feld.x] !== '.') return null;
  if (ansicht.tuerme.some(function (t) { return t.x === feld.x && t.y === feld.y; })) return null;
  const ich = ichInAnsicht(ansicht);
  return { x: feld.x, y: feld.y, typ: SEITE.bauTyp,
           ok: !!ich && ich.energie >= NEON_KARTEN.TUERME[SEITE.bauTyp].kosten[0] };
}

/* ============================================================
   LOSLEGEN
   ============================================================ */

/* Neues vom Heimserver (Punkte, eigene Karten, Pegel von anderen Geräten):
   Startseite neu malen, wenn sie offen ist */
if (typeof beiHeimspeicher === 'function') {
  beiHeimspeicher(function () {
    if ($('start').classList.contains('aktiv')) zeichneLandingPage();
    if ($('weltwahl').classList.contains('aktiv')) zeigeWeltwahl();
  });
}

document.addEventListener('DOMContentLoaded', function () {
  leinwand = $('leinwand');
  stift = leinwand.getContext('2d');

  KLANG.an = leseSpeicher('neon-waechter.ton', true) !== false;
  const gesehen = leseSpeicher('neon-waechter.gesehen', []);
  if (Array.isArray(gesehen)) {
    for (const typ of gesehen) if (Object.prototype.hasOwnProperty.call(NEON_KARTEN.GLITCHIES, typ)) SEITE.schonErklaert[typ] = true;
  }
  $('knopfTon').textContent = KLANG.an ? '🔊' : '🔇';

  $('knopfAllein').onclick = starteAllein;
  $('weltNeon').onclick = function () { waehleWelt('neon'); };
  $('weltBurg').onclick = function () { waehleWelt('burg'); };
  $('knopfWeltWechseln').onclick = zeigeWeltwahl;
  $('knopfNochmal').onclick = function () {
    if (SEITE.quelle && !SEITE.quelle.allein && typeof nochmalImHeimnetz === 'function') nochmalImHeimnetz();
    else if (SEITE.ausWerkstatt) $('editorProbe').onclick();
    else starteAllein();
  };
  $('knopfAndereKarte').onclick = function () {
    if (SEITE.quelle) SEITE.quelle.beende();
    SEITE.quelle = null;
    zurueckNachDemSpiel();
  };
  $('knopfLos').onclick = losOderBereit;
  $('knopfPause').onclick = function () { setzePause(true); };
  $('knopfWeiter').onclick = function () { setzePause(false); };
  $('knopfAufgeben').onclick = function () {
    setzePause(false);
    stoppeBeat();
    if (SEITE.quelle) SEITE.quelle.beende();
    SEITE.quelle = null;
    zurueckNachDemSpiel();
  };
  $('knopfTempo').onclick = schalteTempo;
  $('knopfTon').onclick = schalteTon;
  $('knopfVerbessern').onclick = function () { turmBefehl('verbessere'); };
  $('knopfVerkaufen').onclick = function () { turmBefehl('verkaufe'); };
  $('knopfTurmZu').onclick = function () {
    SEITE.auswahlTurm = null;
    $('turmInfo').classList.add('versteckt');
  };

  leinwand.addEventListener('pointerdown', function (e) {
    const feld = feldAus(e);
    if (feld && !SEITE.pausiert) tippeFeld(feld.x, feld.y, e.pointerType === 'mouse');
  });
  leinwand.addEventListener('pointermove', function (e) {
    SEITE.maus = e.pointerType === 'mouse' ? feldAus(e) : null;
  });
  leinwand.addEventListener('pointerleave', function () { SEITE.maus = null; });

  // #neon oder #burg in der Adresse: gleich in diese Welt — sonst erst wählen
  const gewuenscht = location.hash.slice(1);
  if (NEON_KARTEN.istWelt(gewuenscht)) waehleWelt(gewuenscht, true);
  else {
    const zuletzt = leseSpeicher('neon-waechter.welt', null);
    if (NEON_KARTEN.istWelt(zuletzt)) { SEITE.welt = zuletzt; SEITE.karteId = SEITE.karteJeWelt[zuletzt]; }
    zeigeWeltwahl();
  }
  requestAnimationFrame(seitenSchleife);
});

/* Ändert sich nur #neon / #burg in der Adresse (Link, Lesezeichen),
   lädt der Browser die Seite nicht neu — dann wechseln wir selbst.
   Mitten in einer Runde oder im Heimnetz bleibt alles, wie es ist. */
window.addEventListener('hashchange', function () {
  const welt = location.hash.slice(1);
  const frei = $('weltwahl').classList.contains('aktiv') || $('start').classList.contains('aktiv');
  if (NEON_KARTEN.istWelt(welt) && frei && (welt !== SEITE.welt || !$('start').classList.contains('aktiv'))) waehleWelt(welt, true);
});
