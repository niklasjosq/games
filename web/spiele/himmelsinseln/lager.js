/* ============================================================
   HIMMELSINSELN — das Luftschiff: zu Hause zwischen den Abenteuern.

   Hier wählt man Klasse und Ausrüstung, kauft beim Händler ein und
   sucht auf der Himmelskarte das nächste Level aus. Alles geschieht
   auf dem eigenen Gerät und geht auch ohne Heimserver.

   Der Rucksack (maleRucksack) wird auch mitten im Abenteuer benutzt —
   dort laufen die Änderungen dann über die Regeln.
   ============================================================ */

function el(tag, klasse, text) {
  const e = document.createElement(tag);
  if (klasse) e.className = klasse;
  if (text !== undefined && text !== null) e.textContent = text;
  return e;
}
function knopf(klasse, text, fn, zu) {
  const k = el('button', klasse, text);
  k.type = 'button';
  if (zu) k.disabled = true;
  k.onclick = function () { TOENE.knopf(); fn(); };
  return k;
}
/* Ein Pixel-Bild als kleine Leinwand für die Seite */
function bildLeinwand(b, mal, klasse) {
  const c = el('canvas', klasse || '');
  c.width = b.width * mal; c.height = b.height * mal;
  const st = c.getContext('2d');
  st.imageSmoothingEnabled = false;
  st.drawImage(b, 0, 0, c.width, c.height);
  return c;
}

/* ---------- Was bringt ein Gegenstand? ---------- */
function werteText(id) {
  const g = HIMMEL.GEGENSTAENDE[id], w = g.werte, t = [];
  if (g.heilt) t.push('heilt die Hälfte aller Herzen');
  if (w.schaden) t.push('+' + w.schaden + ' Schaden');
  if (w.leben) t.push('+' + w.leben + ' Leben');
  if (w.ruestung) t.push('+' + Math.round(w.ruestung * 100) + ' % Schutz');
  if (w.tempo) t.push('+' + Math.round(w.tempo * 100) + ' % Tempo');
  if (w.heilung) t.push('+' + Math.round(w.heilung * 100) + ' % Heilkraft');
  return t.join(' · ') || 'Zum Anfangen genau richtig';
}
const PLATZ_NAME = { waffe: 'Waffe', ruestung: 'Rüstung', schmuck: 'Schmuck', trank: 'Trank' };

function gegenstandKarte(id, zusatz) {
  const g = HIMMEL.GEGENSTAENDE[id], S = HIMMEL.SELTENHEIT[g.selten];
  const k = el('div', 'gegenstand selten' + g.selten);
  k.appendChild(el('span', 'gsymbol', g.symbol));
  const text = el('div', 'gtext');
  const name = el('b', '', g.name + (zusatz || ''));
  name.style.color = S.farbe;
  text.appendChild(name);
  text.appendChild(el('small', '', (g.klasse ? 'Waffe für ' + HIMMEL.KLASSEN[g.klasse].name : PLATZ_NAME[g.platz]) + ' · ' + S.name));
  text.appendChild(el('small', 'gwerte', werteText(id)));
  k.appendChild(text);
  return k;
}

/* Der Rucksack. tu: { anlegen(id), verkaufe(id)?, schenke(id, freund)? } */
function maleRucksack(kasten, held, tu, freunde) {
  kasten.innerHTML = '';
  const reihe = Object.keys(HIMMEL.GEGENSTAENDE).filter(function (id) { return held.besitz[id]; });
  const an = HIMMEL.ausruestungVon(held);
  const rang = function (id) {
    const g = HIMMEL.GEGENSTAENDE[id];
    return (g.platz === 'trank' ? 0 : an.indexOf(id) !== -1 ? 1 : g.klasse && g.klasse !== held.klasse ? 3 : 2) * 10 - g.selten;
  };
  reihe.sort(function (a, b) { return rang(a) - rang(b); });
  for (const id of reihe) {
    const g = HIMMEL.GEGENSTAENDE[id], traegt = an.indexOf(id) !== -1;
    const k = gegenstandKarte(id, g.platz === 'trank' ? ' × ' + held.besitz[id] : '');
    if (traegt) k.classList.add('angelegt');
    const knoepfe = el('div', 'gknoepfe');
    if (g.platz === 'trank') {
      for (const f of (tu.schenke && freunde) || []) knoepfe.appendChild(knopf('klein', '🎁 ' + f.avatar + ' ' + f.name, function () { tu.schenke(f.id); }));
    } else if (traegt && g.platz === 'waffe') {
      knoepfe.appendChild(el('span', 'marke', '✅ in der Hand'));
    } else if (!g.klasse || g.klasse === held.klasse) {
      knoepfe.appendChild(knopf('klein', traegt ? 'Ablegen' : 'Anlegen', function () { tu.anlegen(id); }));
    }
    if (tu.verkaufe && HIMMEL.verkaufsWert(id) > 0 && !HIMMEL.traegtGerade(held, id)) {
      knoepfe.appendChild(knopf('klein', 'Verkaufen +' + HIMMEL.verkaufsWert(id) + ' 🪙', function () { tu.verkaufe(id); }));
    }
    k.appendChild(knoepfe);
    kasten.appendChild(k);
  }
}

/* ---------- Der Heldenbogen ---------- */
function maleHeldenkarte(kasten, held) {
  kasten.innerHTML = '';
  const K = HIMMEL.KLASSEN[held.klasse], w = HIMMEL.werte(held), wir = wirSelbst();
  const kopf = el('div', 'heldkopf');
  kopf.appendChild(bildLeinwand(heldBild(held.klasse, HIMMEL.SPIELER_FARBEN[0], 'vorn', 0), 5, 'heldgross'));
  const text = el('div', 'heldtext');
  text.appendChild(el('b', 'heldname', wir.avatar + ' ' + wir.name));
  text.appendChild(el('span', '', K.symbol + ' ' + K.name + ' · Stufe ' + w.stufe));
  const balken = el('div', 'balken ep'), fuell = el('i');
  fuell.style.width = Math.round(HIMMEL.stufenAnteil(held.ep) * 100) + '%';
  balken.appendChild(fuell);
  text.appendChild(balken);
  text.appendChild(el('small', '', w.stufe >= HIMMEL.STUFEN.length ? 'Höchste Stufe erreicht!' : 'Noch ' + (HIMMEL.STUFEN[w.stufe] - held.ep) + ' Erfahrung bis Stufe ' + (w.stufe + 1)));
  text.appendChild(el('span', 'goldzeile', '🪙 ' + held.gold + ' Gold'));
  kopf.appendChild(text);
  kasten.appendChild(kopf);
  const zeile = el('div', 'wertezeile');
  const werte = [['❤️', w.leben, 'Leben'], ['⚔️', kommazahl(w.schaden), 'Schaden'], ['🛡️', Math.round(w.ruestung * 100) + ' %', 'Schutz'], ['👟', kommazahl(w.tempo), 'Tempo']];
  if (K.faehigkeiten.some(function (f) { return HIMMEL.FAEHIGKEITEN[f].art === 'heilung'; })) werte.push(['💧', Math.round(w.heilung * 100) + ' %', 'Heilkraft']);
  for (const [s, n, t] of werte) { const d = el('div', 'wert'); d.title = t; d.appendChild(el('b', '', s + ' ' + n)); d.appendChild(el('small', '', t)); zeile.appendChild(d); }
  kasten.appendChild(zeile);
  const liste = el('div', 'faehigkeiten');
  for (const id of K.faehigkeiten) {
    const F = HIMMEL.FAEHIGKEITEN[id], offen = w.stufe >= F.ab, f = el('div', 'faehigkeit' + (offen ? '' : ' zu'));
    f.appendChild(el('span', 'gsymbol', offen ? F.symbol : '🔒'));
    const d = el('div', 'gtext');
    d.appendChild(el('b', '', F.name + (offen ? '' : ' — ab Stufe ' + F.ab)));
    d.appendChild(el('small', '', F.text));
    f.appendChild(d);
    liste.appendChild(f);
  }
  kasten.appendChild(liste);
}
function kommazahl(n) { return String(Math.round(n * 10) / 10).replace('.', ','); }

/* Für jede Klasse ein Knopf. waehle(id) wird beim Antippen gerufen. */
function maleKlassenwahl(kasten, gewaehlt, waehle, ausfuehrlich) {
  kasten.innerHTML = '';
  HIMMEL.KLASSEN_REIHE.forEach(function (id, i) {
    const K = HIMMEL.KLASSEN[id];
    const k = knopf('klassenknopf' + (id === gewaehlt ? ' gewaehlt' : ''), null, function () { waehle(id); });
    k.dataset.klasse = id;
    k.appendChild(bildLeinwand(heldBild(id, HIMMEL.SPIELER_FARBEN[i % HIMMEL.SPIELER_FARBEN.length], 'vorn', 0), 3));
    k.appendChild(el('b', '', K.symbol + ' ' + K.name));
    k.appendChild(el('small', '', K.rolle));
    if (ausfuehrlich) k.appendChild(el('small', 'leise', K.text));
    kasten.appendChild(k);
  });
}

/* ============================================================
   DIE HIMMELSKARTE
   ============================================================ */
function maleKompass(leinwand, held) {
  const st = leinwand.getContext('2d'), g = leinwand.width, m = g / 2;
  st.clearRect(0, 0, g, g);
  st.fillStyle = 'rgba(10,20,50,.6)'; st.beginPath(); st.arc(m, m, m - 3, 0, 7); st.fill();
  st.strokeStyle = '#d8971c'; st.lineWidth = 5; st.stroke();
  for (let i = 0; i < 8; i++) {
    const l = HIMMEL.LEVEL[i], da = l && held.level[l.id], w = i * Math.PI / 4 - Math.PI / 2, lang = m * (i % 2 ? 0.62 : 0.84);
    st.save(); st.translate(m, m); st.rotate(w);
    st.fillStyle = da ? '#fff3b0' : 'rgba(255,255,255,.12)'; st.beginPath(); st.moveTo(lang, 0); st.lineTo(m * 0.16, -m * 0.13); st.lineTo(0, 0); st.fill();
    st.fillStyle = da ? '#ffb52e' : 'rgba(255,255,255,.06)'; st.beginPath(); st.moveTo(lang, 0); st.lineTo(m * 0.16, m * 0.13); st.lineTo(0, 0); st.fill();
    st.restore();
  }
  st.fillStyle = '#5cc8ff'; st.beginPath(); st.arc(m, m, m * 0.12, 0, 7); st.fill();
}
/* Eine kleine Vorschau: die ganze Insel aus der Luft */
function maleVorschau(leinwand, level) {
  const c = baueBoden(Object.assign(HIMMEL.leseLevel(level), { standard: level.boden }), level.look), st = leinwand.getContext('2d');
  const F = LANDSCHAFT[level.look].himmel, v = st.createLinearGradient(0, 0, 0, leinwand.height);
  v.addColorStop(0, F[0]); v.addColorStop(1, F[2]);
  st.fillStyle = v; st.fillRect(0, 0, leinwand.width, leinwand.height);
  const mal = Math.min(leinwand.width / c.width, leinwand.height / c.height);
  st.imageSmoothingEnabled = true;
  st.drawImage(c, (leinwand.width - c.width * mal) / 2, (leinwand.height - c.height * mal) / 2, c.width * mal, c.height * mal);
}
const VORSCHAU = {};
function vorschauFuer(level) {
  if (!VORSCHAU[level.id]) { VORSCHAU[level.id] = neueLeinwand(300, 190); maleVorschau(VORSCHAU[level.id], level); }
  const c = neueLeinwand(300, 190);
  c.getContext('2d').drawImage(VORSCHAU[level.id], 0, 0);
  return c;
}
function sterneText(n) { return '⭐'.repeat(n) + '☆'.repeat(3 - n); }

function levelKnopf(level, held, gewaehlt, waehle, darf) {
  const offen = HIMMEL.istOffen(held, level.id), fertig = held.level[level.id];
  const k = knopf('levelknopf' + (gewaehlt ? ' gewaehlt' : '') + (offen ? '' : ' zu'), null, function () { waehle(level.id); }, !offen || darf === false);
  k.dataset.level = level.id;
  k.appendChild(vorschauFuer(level));
  k.appendChild(el('b', '', level.nr + '. ' + level.symbol + ' ' + level.name));
  k.appendChild(el('small', '', offen ? level.text : '🔒 Schafft erst das Level davor.'));
  k.appendChild(el('span', 'levelzeile', fertig ? sterneText(fertig.sterne) + ' · ' + fertig.punkte + ' Punkte' : 'ab Stufe ' + level.stufe));
  return k;
}
function maleSchwierigkeiten(kasten, gewaehlt, waehle, darf) {
  kasten.innerHTML = '';
  for (const id of HIMMEL.SCHWIERIGKEITEN_REIHE) {
    const S = HIMMEL.SCHWIERIGKEITEN[id];
    if (darf === false && id !== gewaehlt) continue;
    const k = knopf('klein' + (id === gewaehlt ? ' gewaehlt' : ''), S.symbol + ' ' + S.name, function () { waehle(id); }, darf === false);
    k.title = S.text;
    kasten.appendChild(k);
  }
  kasten.appendChild(el('span', 'schwertext', HIMMEL.SCHWIERIGKEITEN[gewaehlt].text));
}

/* ============================================================
   DAS LUFTSCHIFF ALS GANZES
   ============================================================ */
const LAGER = { reiter: 'karte' };

function aendereHeld(fn) {
  const held = ladeHeld() || HIMMEL.neuerHeld();
  const antwort = fn(held);
  if (antwort && antwort.ok === false) { zeigeLagerHinweis(antwort.fehler); return; }
  zeigeLagerHinweis('');
  speichereHeld(held);
  if (typeof gepaeckGeaendert === 'function') gepaeckGeaendert(held);
  maleLager();
}
function zeigeLagerHinweis(text) { $('lagerHinweis').textContent = text || ''; }

function maleLager() {
  const held = ladeHeld();
  if (!held) { zeigeKlassenwahl(); return; }
  if (!HIMMEL.istOffen(held, SEITE.levelId)) SEITE.levelId = naechstesLevel(held);
  maleHeldenkarte($('heldenkarte'), held);
  maleKlassenwahl($('lagerKlassen'), held.klasse, function (id) { aendereHeld(function (h) { return HIMMEL.wechsleKlasse(h, id); }); });
  for (const r of ['karte', 'rucksack', 'haendler']) {
    $('reiter-' + r).classList.toggle('gewaehlt', LAGER.reiter === r);
    $('lager-' + r).classList.toggle('versteckt', LAGER.reiter !== r);
  }
  if (LAGER.reiter === 'karte') maleHimmelskarte(held);
  else if (LAGER.reiter === 'rucksack') {
    maleRucksack($('rucksackListe'), held, {
      anlegen: function (id) { aendereHeld(function (h) { return HIMMEL.anlegen(h, id); }); },
      verkaufe: function (id) { aendereHeld(function (h) { return HIMMEL.verkaufe(h, id); }); }
    });
  } else maleHaendler(held);
}

/* Das erste Level, das noch nicht geschafft ist (oder das letzte) */
function naechstesLevel(held) {
  const l = HIMMEL.LEVEL.find(function (a) { return !held.level[a.id]; });
  return (l || HIMMEL.LEVEL[HIMMEL.LEVEL.length - 1]).id;
}

function maleHimmelskarte(held) {
  maleKompass($('kompass'), held);
  const n = HIMMEL.geschaffteLevel(held);
  $('kompassText').textContent = n === 0 ? 'Der Himmelskompass ist zerbrochen. Sucht seine Splitter!'
    : n < HIMMEL.LEVEL.length ? n + ' von 8 Splittern gefunden. Weiter geht’s!'
    : 'Alle ' + n + ' Splitter dieser Gegend gefunden! Die übrigen liegen noch im Nebel verborgen …';
  const kasten = $('levelWahl');
  kasten.innerHTML = '';
  for (const l of HIMMEL.LEVEL) kasten.appendChild(levelKnopf(l, held, l.id === SEITE.levelId, function (id) { SEITE.levelId = id; maleLager(); }));
  maleSchwierigkeiten($('schwierigkeitWahl'), SEITE.schwierigkeit, function (id) { setzeSchwierigkeit(id); maleLager(); });
}

function maleHaendler(held) {
  const kasten = $('haendlerListe');
  kasten.innerHTML = '';
  $('haendlerGold').textContent = '🪙 ' + held.gold + ' Gold';
  const waren = HIMMEL.haendlerWaren(held);
  const rang = function (id) { const g = HIMMEL.GEGENSTAENDE[id]; return (g.platz === 'trank' ? 0 : g.klasse === held.klasse ? 1 : !g.klasse ? 2 : 3) * 1000 + g.preis; };
  waren.sort(function (a, b) { return rang(a) - rang(b); });
  for (const id of waren) {
    const g = HIMMEL.GEGENSTAENDE[id], hat = held.besitz[id] || 0, voll = hat >= (g.hoechstens || 1);
    const k = gegenstandKarte(id, g.platz === 'trank' ? ' (du hast ' + hat + ')' : '');
    const knoepfe = el('div', 'gknoepfe');
    if (voll) knoepfe.appendChild(el('span', 'marke', g.platz === 'trank' ? 'Rucksack voll' : '✅ hast du'));
    else knoepfe.appendChild(knopf('klein kauf', 'Kaufen ' + g.preis + ' 🪙', function () { aendereHeld(function (h) { return HIMMEL.kaufe(h, id); }); }, held.gold < g.preis));
    k.appendChild(knoepfe);
    kasten.appendChild(k);
  }
  const alle = Object.keys(HIMMEL.GEGENSTAENDE).filter(function (id) { return HIMMEL.GEGENSTAENDE[id].preis > 0; }).length;
  if (waren.length < alle) kasten.appendChild(el('p', 'hinweistext', '🔒 Noch ' + (alle - waren.length) + ' weitere Schätze — die gibt es, wenn du mehr Level geschafft hast.'));
}

/* Ganz am Anfang: Wer willst du sein? */
function zeigeKlassenwahl() {
  maleKlassenwahl($('ersteKlassen'), null, function (id) {
    speichereHeld(HIMMEL.neuerHeld(id));
    SEITE.levelId = HIMMEL.LEVEL[0].id;
    maleLager();
    zeigeBildschirm('lager');
  }, true);
  zeigeBildschirm('klassenwahl');
}
