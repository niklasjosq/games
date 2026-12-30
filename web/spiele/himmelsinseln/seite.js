/* ============================================================
   HIMMELSINSELN — die Seite: Bildschirme, Anzeigen, Schleife.

   Gerechnet wird in regeln/, gemalt in zeichne.js. Diese Datei verbindet
   beides mit den Knöpfen und merkt sich den Helden.
   ============================================================ */

const SPIEL_ID = 'himmelsinseln';
const SPEICHER_TAKT = 4;             // so oft (Sekunden) wird der Held im Abenteuer gesichert

const SEITE = {
  quelle: null, szene: null, ansicht: null, level: null, profilId: null,
  levelId: HIMMEL.LEVEL[0].id, schwierigkeit: 'normal',
  pausiert: false, eingabe: null, reden: [], redeBis: 0, hinweisBis: 0, speicherAb: 0,
  endeGeplant: false, funde: [], letztesErgebnis: null, neueQuests: {}, tipps: {}
};

function $(id) { return document.getElementById(id); }
function zeigeBildschirm(id) {
  for (const b of document.querySelectorAll('.bildschirm')) b.classList.toggle('aktiv', b.id === id);
  document.body.style.overflow = id === 'spiel' ? 'hidden' : '';
  if (id !== 'spiel') window.scrollTo(0, 0);
}
function wirSelbst() {
  const p = aktivesProfil();
  return p ? { id: p.id, name: p.name, avatar: p.avatar } : { id: 'gast', name: 'Gast', avatar: '👤' };
}
function setzeText(id, text) { const e = $(id); if (e.textContent !== String(text)) e.textContent = text; }
function setzeBreite(id, anteil) { const b = Math.round(Math.max(0, Math.min(1, anteil)) * 100) + '%'; const e = $(id); if (e.style.width !== b) e.style.width = b; }

/* ============================================================
   LANDING-PAGE
   ============================================================ */
function zeichneLandingPage() {
  const held = ladeHeld(), profil = aktivesProfil();
  const kasten = $('startHeld');
  kasten.innerHTML = '';
  if (held) {
    kasten.appendChild(bildLeinwand(heldBild(held.klasse, HIMMEL.SPIELER_FARBEN[0], 'vorn', 0), 4));
    kasten.appendChild(el('p', '', HIMMEL.KLASSEN[held.klasse].symbol + ' ' + HIMMEL.KLASSEN[held.klasse].name + ' · Stufe ' + HIMMEL.stufeVon(held.ep)));
    kasten.appendChild(el('p', 'goldzeile', '🪙 ' + held.gold + ' · 🧭 ' + HIMMEL.geschaffteLevel(held) + ' Splitter'));
  } else kasten.appendChild(el('p', 'fliesstext', 'Dein Held wartet schon im Luftschiff auf dich.'));
  $('knopfSchiff').textContent = held ? 'Weiter im Luftschiff ⛵' : 'Abenteuer beginnen ⛵';
  $('werSpielt').textContent = profil ? profil.avatar + ' ' + profil.name + ' — dein Held wird auf allen Geräten im Haus gemerkt.'
    : 'Als Gast unterwegs — dein Held wird nicht gemerkt. Melde dich auf der Startseite an!';
  maleKlassenwahl($('startKlassen'), held ? held.klasse : null, function () { oeffneLager(); });
  zeichneLexikon(held);
  zeichneBestenliste('bestenliste');
  maleTitelbild();
}
/* In welchem Level begegnet man einem Wesen zum ersten Mal? */
function wesenLevel(id) {
  const kommt = function (typ) { const W = HIMMEL.WESEN[typ]; return typ === id || (W.ruft && W.ruft.typ === id) || (W.teiltSich && W.teiltSich.typ === id); };
  const l = HIMMEL.LEVEL.find(function (a) {
    return Object.values(a.legende).some(function (o) { return o.wesen && kommt(o.wesen); }) ||
           Object.values(a.verteidigungen || {}).some(function (v) { return v.wellen.some(function (w) { return w.some(function (g) { return kommt(g.typ); }); }); });
  });
  return l ? l.nr : 1;
}
/* Wem man noch nicht begegnet sein kann, der bleibt ein Schatten —
   die großen Gegner sogar, bis man sie besiegt hat */
function zeichneLexikon(held) {
  const kasten = $('wesenLexikon');
  kasten.innerHTML = '';
  for (const id of Object.keys(HIMMEL.WESEN)) {
    const W = HIMMEL.WESEN[id], geschafft = held ? HIMMEL.geschaffteLevel(held) : 0, geheim = wesenLevel(id) > geschafft + (W.gross ? 0 : 1);
    const k = el('div', 'wesenkarte' + (geheim ? ' geheim' : '')), d = el('div');
    k.appendChild(bildLeinwand(wesenBild(id, 0), 3));
    d.appendChild(el('b', '', geheim ? '???' : W.name));
    d.appendChild(document.createTextNode(geheim ? 'Dem seid ihr noch nicht begegnet …' : W.text));
    k.appendChild(d);
    kasten.appendChild(k);
  }
}
function zeichneBestenliste(id) {
  const ol = $(id), liste = holeBestenliste(SPIEL_ID);
  ol.innerHTML = '';
  if (!liste.length) ol.appendChild(el('li', 'leer', 'Noch keine Punkte — flieg los!'));
  liste.forEach(function (e, i) {
    const li = el('li');
    li.appendChild(el('span', '', (['🥇', '🥈', '🥉'][i] || (i + 1) + '.') + ' ' + (e.avatar || '👤') + ' ' + e.name));
    li.appendChild(el('b', '', e.punkte));
    ol.appendChild(li);
  });
}
/* Ein stilles Bild aus dem ersten Level mit allen Helden */
function maleTitelbild() {
  const c = $('titelbild'), st = c.getContext('2d'), L = HIMMEL.LEVEL[0];
  // Ein Abenteuer hat höchstens vier Plätze: also zwei Banden nebeneinander
  const bande = function (von) {
    const z = HIMMEL.neuesSpiel(L, HIMMEL.KLASSEN_REIHE.slice(von, von + HIMMEL.MAX_SPIELER).map(function (k, i) { return { id: 'h' + (von + i), name: '', avatar: '', held: HIMMEL.neuerHeld(k) }; }), 3);
    z.helden.forEach(function (h, i) { h.x = [8.4, 9.8, 13.2, 14.6][i] + (von ? -0.7 : 0) + (von && i > 1 ? 1.4 : 0); h.y = von ? 28.7 : 27.4; h.blickX = 0; h.blickY = 1; });
    return HIMMEL.ansicht(z);
  };
  const szene = neueSzene(L), a = bande(0);
  a.helden = a.helden.concat(bande(HIMMEL.MAX_SPIELER).helden);
  a.wesen = [];
  st.imageSmoothingEnabled = false;
  szene.kamera = { x: 4 * FELD - 100, y: 25.6 * FELD - 60, gx: 0, gy: 0 };
  st.save(); st.beginPath(); st.rect(0, 0, c.width, c.height); st.clip();
  maleHimmel(st, szene, 4);
  st.drawImage(szene.boden, -szene.kamera.x, -szene.kamera.y, szene.boden.width * PIXEL, szene.boden.height * PIXEL);
  const dinge = szene.fest.map(function (f) { return { y: f.y, f: f }; }).concat(a.helden.map(function (h) { return { y: h.y + 0.3, h: h }; }),
                szene.karte.objekte.filter(function (o) { return o.art !== 'tor' && o.art !== 'tragbar'; }).map(function (o) { return { y: o.y + 0.3, o: o }; }));
  a.o['lager-hafen'] = 1;
  dinge.sort(function (p, q) { return p.y - q.y; });
  for (const d of dinge) { if (d.f) stelle(st, szene, d.f.bild, d.f.x, d.f.y); else if (d.o) maleDing(st, szene, a, d.o, 1); else maleHeldBild(st, szene, a, d.h, false, 0); }
  st.restore();
}

/* ============================================================
   INS LUFTSCHIFF UND LOS
   ============================================================ */
function oeffneLager(reiter) {
  LAGER.reiter = reiter || 'karte';
  const held = ladeHeld();
  if (held) SEITE.levelId = naechstesLevel(held);
  zeigeLagerHinweis('');
  if (!held) { zeigeKlassenwahl(); return; }
  maleLager();
  zeigeBildschirm('lager');
  starteMusik('lager');
}
function setzeSchwierigkeit(id) {
  SEITE.schwierigkeit = id;
  schreibeSpeicher(SPIEL_ID + '.schwierigkeit', id);
}
function starteAllein() {
  const wir = wirSelbst(), held = ladeHeld() || HIMMEL.neuerHeld();
  const quelle = new QuelleLokal(HIMMEL.levelNachId(SEITE.levelId) || HIMMEL.LEVEL[0], { id: wir.id, name: wir.name, avatar: wir.avatar, held: held },
                                 Math.floor(Math.random() * 1e9), { schwierigkeit: SEITE.schwierigkeit });
  starteAbenteuer(SEITE.levelId, quelle);
}

function starteAbenteuer(levelId, quelle) {
  if (SEITE.quelle) SEITE.quelle.beende();
  const level = HIMMEL.levelNachId(levelId);
  Object.assign(SEITE, { quelle: quelle, level: level, szene: neueSzene(level), ansicht: null, profilId: heldenProfil(), pausiert: false,
                         reden: [], redeBis: 0, hinweisBis: 0, speicherAb: 0, endeGeplant: false, funde: [], neueQuests: {} });
  for (const id of ['tafel', 'rucksack', 'pause', 'signalLeiste', 'rede', 'hudBoss']) $(id).classList.add('versteckt');
  $('hinweis').classList.remove('hoch');
  $('knopfSignale').classList.toggle('versteckt', quelle.allein);
  $('knopfPause').textContent = quelle.allein ? '⏸' : '🚪';
  $('knopfPause').title = quelle.allein ? 'Pause (P)' : 'Raum verlassen';
  $('hudTeam').innerHTML = '';
  $('hudQuests').dataset.stand = '';
  zeigeHinweis(level.symbol + ' ' + level.name + ' — ' + level.text, 5);
  zeigeBildschirm('spiel');
  passeGroesseAn();
  einBild(performance.now() / 1000, 0);      // gleich das erste Bild, nicht erst beim nächsten Malen
  starteMusik(level.musik);
}

/* Held sichern. Der Server (oder die Regeln) sagen, wie er gerade aussieht. */
function sichereHeld() {
  if (!SEITE.quelle) return;
  const held = SEITE.quelle.meinHeld();
  if (held && speichereHeldWennNeuer(held, SEITE.profilId) && typeof gepaeckGeaendert === 'function') gepaeckGeaendert(held);
}

function verlasseAbenteuer() {
  sichereHeld();
  if (SEITE.quelle) SEITE.quelle.beende();
  SEITE.quelle = null;
  SEITE.szene = null;
  SEITE.ansicht = null;
  stoppeMusik();
}

/* ============================================================
   REDEN, HINWEISE, TAFELN
   ============================================================ */
function zeigeHinweis(text, sek) {
  if (!text) return;
  $('hinweis').textContent = text;
  $('hinweis').classList.add('da');
  SEITE.hinweisBis = performance.now() / 1000 + (sek || 2.6);
}
function sageEtwas(wer, text) {
  // Dasselbe nicht zweimal hintereinander
  if (SEITE.reden.length && SEITE.reden[SEITE.reden.length - 1].text === text) return;
  SEITE.reden.push({ wer: wer, text: text });
  if (SEITE.reden.length === 1) zeigeRede();
}
function zeigeRede() {
  const r = SEITE.reden[0];
  $('rede').classList.toggle('versteckt', !r);
  $('hinweis').classList.toggle('hoch', !!r);      // sonst verdeckt die Sprechblase den Hinweis
  if (!r) return;
  $('redeWer').textContent = r.wer;
  $('redeText').textContent = r.text;
  SEITE.redeBis = performance.now() / 1000 + Math.max(3, 1.8 + r.text.length * 0.055);
  const c = $('redeBild'), st = c.getContext('2d'), L = Object.values(SEITE.level.legende);
  st.clearRect(0, 0, c.width, c.height); st.imageSmoothingEnabled = false;
  const figur = L.find(function (o) { return o.name === r.wer && LEUTE[o.look]; }), wesen = r.wer && Object.keys(HIMMEL.WESEN).find(function (id) { const n = HIMMEL.WESEN[id].name; return n.indexOf(r.wer) !== -1 || r.wer.indexOf(n) !== -1; });
  const b = figur ? leuteBild(figur.look, 0) : wesen ? wesenBild(wesen, 0) : null;
  c.classList.toggle('versteckt', !b);
  if (b) { const mal = Math.min(4, Math.floor(c.height / Math.min(b.height, 34))); st.drawImage(b, Math.round((c.width - b.width * mal) / 2), wesen ? 0 : c.height - b.height * mal, b.width * mal, b.height * mal); }
}
function naechsteRede() { SEITE.reden.shift(); zeigeRede(); }

function zeigeTafel(id) {
  const o = SEITE.szene.objektNach[id];
  if (!o) return;
  $('tafelTitel').textContent = '📜 ' + o.daten.titel;
  $('tafelText').textContent = o.daten.text;
  $('tafel').classList.remove('versteckt');
}
/* Einmal pro Gerät und Tipp: kleine Hilfe im richtigen Moment */
function tipp(id, text) {
  if (SEITE.tipps[id]) return;
  SEITE.tipps[id] = 1;
  schreibeSpeicher(SPIEL_ID + '.tipps', SEITE.tipps);
  zeigeHinweis('💡 ' + text, 6);
}
function naheBei(ich, art, weite) { return SEITE.szene.karte.objekte.some(function (o) { return o.art === art && Math.hypot(o.x - ich.x, o.y - ich.y) < weite; }); }
function pruefeTipps(a, ich) {
  const nah = a.wesen.find(function (w) { return !w.schlaeft; });
  if (a.zeit > 5.5) tipp('laufen', 'Tippe auf den Boden, um zu laufen. Gedrückt halten geht auch!');
  if (a.zeit > 13) tipp('reden', 'Siehst du ein gelbes »!«? Geh hin — da hat dir jemand etwas zu erzählen.');
  if (nah && Math.hypot(nah.x - ich.x, nah.y - ich.y) < 7) tipp('kampf', 'Ein Sturmwesen! Tippe darauf oder drück ⚔️.');
  if (ich.ko) { if (!SEITE.quelle.allein) tipp('ko', 'K. o.! Stellt sich ein Freund neben dich, stehst du gleich wieder auf.'); return; }
  if (ich.hp < ich.hpMax * 0.4 && ich.traenke > 0) tipp('trank', 'Wenig Herzen? Mit 🧪 trinkst du einen Heiltrank.');
  if (a.zonen.some(function (z) { return HIMMEL.EIGENE_ZONEN.indexOf(z.art) === -1; })) tipp('kreis', 'Rote Kreise am Boden: Lauf schnell heraus!');
  const last = ich.traegt && SEITE.szene.objektNach[ich.traegt];
  if (last && last.daten.schwer) tipp('tragen', 'Tippe auf eine Steinplatte, um die Kiste genau darauf abzustellen.');
  if (last && last.daten.look === 'glut') tipp('glut', 'Die Glut hält dich warm und schmilzt Eis. Zum Kämpfen stellst du sie ab.');
  if (ich.warm !== undefined && ich.warm < 0.5) tipp('kaelte', 'Dir wird kalt! In den orangen Kreisen am Feuer wird dir wieder warm.');
  if (naheBei(ich, 'spiegel', 4)) tipp('spiegel', 'Tippe auf einen Spiegel, um ihn zu drehen — dann läuft das Licht um die andere Ecke.');
  if (SEITE.level.kaelte === undefined && a.begleiter.some(function (b) { return b.held === ich.id; })) tipp('begleiter', 'Dein Helfer kämpft von allein. Der Ring über ihm zeigt, wie lange er noch bleibt.');
}

/* Ereignisse, die nicht (nur) auf der Leinwand passieren */
function seitenEreignis(e, ich) {
  switch (e.art) {
    case 'sage': sageEtwas(e.wer, e.text); break;
    case 'tafel': zeigeTafel(e.id); break;
    case 'hinweis': zeigeHinweis(e.text); break;
    case 'quest': SEITE.neueQuests[e.id] = true; break;
    case 'questfertig': { const q = SEITE.level.quests.find(function (a) { return a.id === e.id; }); if (q) zeigeHinweis('✅ ' + q.titel + ' — geschafft!', 3.5); break; }
    case 'fundstueck': {
      if (e.gegenstand) { const g = HIMMEL.GEGENSTAENDE[e.gegenstand]; SEITE.funde.push(e.gegenstand); zeigeHinweis(g.symbol + ' Gefunden: ' + g.name + '! (Im 🎒 kannst du ihn anlegen)', 5); }
      else zeigeHinweis('🪙 Du hast schon alles — dafür gibt es ' + e.gold + ' Gold extra!', 4);
      break;
    }
    case 'schluessel': zeigeHinweis('🔑 Ihr habt den ' + ({ rot: 'roten', blau: 'blauen', gruen: 'grünen' }[e.farbe] || '') + ' Schlüssel!', 4); break;
    case 'lager': if (SEITE.ansicht.zeit > 4) zeigeHinweis('🔥 Lagerfeuer! Hier geht es weiter, falls etwas schiefgeht.', 3.5); break;
    case 'welle': zeigeHinweis('🌊 Welle ' + e.nr + ' von ' + e.wellen + '!', 3); break;
    case 'zurueck': zeigeHinweis(e.grund === 'herz' ? '💔 Das war knapp! Sammelt euch — die Welle kommt gleich noch einmal.' : '🔥 Kurz verschnauft — weiter geht es am Lagerfeuer!', 5); break;
    case 'geschenk': zeigeHinweis('🎁 Du hast einen Heiltrank geschenkt bekommen!', 3.5); break;
    case 'stufe': if (e.held === ich) {
      const K = HIMMEL.KLASSEN[SEITE.ansicht.helden.find(function (h) { return h.id === ich; }).klasse];
      const neu = K.faehigkeiten.map(function (f) { return HIMMEL.FAEHIGKEITEN[f]; }).find(function (f) { return f.ab === e.stufe; });
      zeigeHinweis('⬆️ Stufe ' + e.stufe + '!' + (neu ? ' Neu: ' + neu.symbol + ' ' + neu.name : ' Du bist stärker geworden.'), 5);
    } break;
    case 'phase': {
      const w = SEITE.ansicht.wesen.find(function (k) { return k.id === e.wesen; });
      if (w && HIMMEL.WESEN[w.typ].schmilzt) tipp('kette', 'Die Eiskette hält alles ab. Tragt die Glut ganz nah an den Drachen!');
      else tipp('ableiter', 'Sein Schild hält alles ab. Ladet alle Blitzableiter gleichzeitig auf!');
      break;
    }
    case 'folgt': if (e.held === ich) {
      const D = SEITE.szene.objektNach[e.id].daten;
      zeigeHinweis(D.name + ' läuft dir jetzt nach. ' + (D.look === 'welpe' ? 'Bring ihn in seinen Korb!' : 'Bring es ins Nest!'), 4);
    } break;
    case 'friert': zeigeHinweis('🥶 Brrr! Schnell ans nächste Feuer!', 3); break;
  }
}

/* ============================================================
   BEFEHLE
   ============================================================ */
function sende(b) {
  if (!SEITE.quelle || SEITE.pausiert) return;
  const antwort = SEITE.quelle.befehl(b);
  if (antwort && !antwort.ok) zeigeHinweis(antwort.fehler);
}
function greifeAn() {
  const w = SEITE.ansicht && naechsterFeind(SEITE.ansicht, SEITE.quelle.ich);
  if (w) sende({ art: 'angriff', id: w.id }); else zeigeHinweis('Hier ist gerade niemand.');
}
function tuEtwas() {
  const d = SEITE.ansicht && dingInDerNaehe(SEITE.szene, SEITE.ansicht, SEITE.quelle.ich);
  if (d) sende(d.art === 'abstellen' ? { art: 'abstellen' } : { art: 'benutze', id: d.id });
}
function setzeEin(nr, mitMaus) {
  const b = { art: 'faehigkeit', nr: nr }, m = mitMaus && !Object.keys(SEITE.eingabe.gedrueckt).length ? SEITE.eingabe.mausZiel() : null;
  if (m) { b.x = m.x; b.y = m.y; }
  sende(b);
}
function taste(code) {
  if (code === 'KeyP' || code === 'Escape') {
    if (code === 'Escape' && schliesseDecken()) return true;
    setzePause(!SEITE.pausiert);
    return true;
  }
  if (code === 'Space') { if (schliesseDecken()) return true; if (SEITE.reden.length && !naechsterFeind(SEITE.ansicht, SEITE.quelle.ich)) naechsteRede(); else greifeAn(); return true; }
  if (code === 'KeyE') { if (!schliesseDecken()) tuEtwas(); return true; }
  if (code === 'Digit1') { setzeEin(0, true); return true; }
  if (code === 'Digit2') { setzeEin(1, true); return true; }
  if (code === 'KeyQ') { sende({ art: 'trank' }); return true; }
  if (code === 'KeyI') { zeigeRucksack(); return true; }
  return false;
}
/* Kampfknöpfe wirken schon beim Drücken. Ein »click« käme später — und auf
   Tablets gar nicht, solange ein anderer Finger den Helden laufen lässt. */
function sofort(id, tu) {
  $(id).addEventListener('pointerdown', function (e) { if (e.button === 0) { e.preventDefault(); tu(); } });
  $(id).addEventListener('click', function (e) { if (e.detail === 0) tu(); });     // Tastatur
}
function schliesseDecken() {
  let war = false;
  for (const id of ['tafel', 'rucksack']) if (!$(id).classList.contains('versteckt')) { $(id).classList.add('versteckt'); war = true; }
  return war;
}

function zeigeRucksack() {
  const held = SEITE.quelle && SEITE.quelle.meinHeld();
  if (!held) return;
  const freunde = SEITE.ansicht.helden.filter(function (h) { return h.id !== SEITE.quelle.ich && h.da; });
  maleRucksack($('rucksackImSpiel'), held, {
    anlegen: function (id) { sende({ art: 'anlegen', id: id }); setTimeout(zeigeRucksack, SEITE.quelle && SEITE.quelle.allein ? 0 : 250); },
    schenke: function (an) { sende({ art: 'schenke', an: an }); setTimeout(zeigeRucksack, 250); }
  }, freunde);
  $('rucksack').classList.remove('versteckt');
}

/* Allein hält Pause die Zeit an. Im Heimnetz geht das Spiel weiter —
   da fragt der Kasten nur, ob man wirklich gehen will. */
function setzePause(an) {
  if (!SEITE.quelle || SEITE.endeGeplant) return;
  const allein = SEITE.quelle.allein;
  SEITE.pausiert = an;
  SEITE.quelle.setzePause(an);
  $('pauseTitel').textContent = allein ? '⏸ Pause' : '🚪 Raum verlassen?';
  $('pauseText').textContent = allein ? (aktivesProfil() ? 'Dein Held, sein Gold und seine Schätze sind gespeichert.' : 'Du spielst als Gast: Dein Held bleibt nur, solange diese Seite offen ist.') + ' Das Level beginnt beim nächsten Mal von vorn.'
    : 'Die anderen spielen weiter. Du kannst über »Im Heimnetz spielen« wieder einsteigen.';
  $('knopfAufgeben').textContent = allein ? 'Zurück ins Luftschiff' : 'Raum verlassen';
  $('pause').classList.toggle('versteckt', !an);
}

/* ============================================================
   ANZEIGEN
   ============================================================ */
function aktualisiereHud(a, ich) {
  const F = HIMMEL.KLASSEN[ich.klasse].faehigkeiten, stufe = ich.stufe;
  setzeText('hudStufe', stufe);
  setzeBreite('hudLeben', ich.hp / ich.hpMax);
  $('hudLeben').parentNode.classList.toggle('wenig', ich.hp / ich.hpMax < 0.35);
  setzeText('hudLebenText', ich.ko ? 'k. o.' : ich.hp + ' / ' + ich.hpMax);
  setzeBreite('hudEp', HIMMEL.stufenAnteil(ich.ep));
  $('warmBalken').classList.toggle('versteckt', ich.warm === undefined);
  $('hudTeam').classList.toggle('tiefer', ich.warm !== undefined);
  if (ich.warm !== undefined) { setzeBreite('hudWarm', ich.warm); $('warmBalken').classList.toggle('kalt', ich.warm < 0.35); }
  setzeText('hudGold', ich.gold);
  setzeText('hudPunkte', a.punkte);
  setzeText('hudSchluessel', (a.schluessel.length ? '🔑' : '') + a.schluessel.map(function (s) { return { rot: '🔴', blau: '🔵', gruen: '🟢' }[s]; }).join(''));

  [0, 1].forEach(function (nr) {
    const D = HIMMEL.FAEHIGKEITEN[F[nr]], k = $('tasteF' + (nr + 1)), zu = stufe < D.ab, rest = ich.pausen[nr];
    const symbol = zu ? '🔒' : D.symbol, s = k.querySelector('span');
    if (s.textContent !== symbol) { s.textContent = symbol; k.title = D.name + (zu ? ' (ab Stufe ' + D.ab + ')' : ' (' + (nr + 1) + '): ' + D.text); }
    k.classList.toggle('zu', zu || !!ich.ko);
    k.classList.toggle('bereit', !zu && rest === 0);
    const ganz = D.pause * (stufe >= HIMMEL.MEISTER_AB ? HIMMEL.MEISTER_PAUSE : 1);
    k.style.setProperty('--rest', Math.round(rest / ganz * 100) + '%');
    const t = k.querySelector('small'), text = zu ? 'St. ' + D.ab : rest > 0 ? String(Math.ceil(rest)) : String(nr + 1);
    if (t.textContent !== text) t.textContent = text;
  });
  setzeText('trankZahl', ich.traenke);
  $('tasteTrank').classList.toggle('zu', ich.traenke === 0);
  const d = dingInDerNaehe(SEITE.szene, a, ich.id);
  $('tasteTun').classList.toggle('versteckt', !d);
  if (d) setzeText('tunText', d.text);

  aktualisiereQuests(a);
  aktualisiereTeam(a, ich);
  const boss = a.wesen.find(function (w) { return HIMMEL.WESEN[w.typ].gross && !w.schlaeft; });
  $('hudBoss').classList.toggle('versteckt', !boss || SEITE.reden.length > 0);
  if (boss) { setzeText('bossName', (boss.schild ? '🛡️ ' : '') + HIMMEL.WESEN[boss.typ].name); setzeBreite('bossLeben', boss.hp / 100); }
}
function aktualisiereQuests(a) {
  const zeilen = [];
  if (a.v) zeilen.push(['welle', a.v.pause > 0 ? '🌊 Nächste Welle in ' + a.v.pause + ' …' : '🌊 Welle ' + a.v.welle + ' von ' + a.v.wellen]);
  for (const q of SEITE.level.quests) {
    const n = a.q[q.id];
    if (n === undefined || n >= q.anzahl) continue;
    zeilen.push([q.freiwillig ? 'frei' : '', (q.freiwillig ? '✨ ' : '⭐ ') + q.titel + (q.anzahl > 1 ? ' (' + n + '/' + q.anzahl + ')' : ''), q.id]);
  }
  const stand = JSON.stringify(zeilen), kasten = $('hudQuests');
  if (kasten.dataset.stand === stand) return;
  kasten.dataset.stand = stand;
  kasten.innerHTML = '';
  for (const z of zeilen) {
    const neu = z[2] && SEITE.neueQuests[z[2]];
    if (neu) delete SEITE.neueQuests[z[2]];
    kasten.appendChild(el('div', 'quest ' + z[0] + (neu ? ' neu' : ''), z[1]));
  }
}
function aktualisiereTeam(a, ich) {
  const kasten = $('hudTeam'), andere = a.helden.filter(function (h) { return h.id !== ich.id; });
  if (kasten.children.length !== andere.length) {
    kasten.innerHTML = '';
    for (const h of andere) {
      const d = el('div', 'teamkind'), b = el('div', 'balken leben');
      d.style.borderColor = h.farbe;
      d.appendChild(el('span', '')); b.appendChild(el('i')); d.appendChild(b);
      kasten.appendChild(d);
    }
  }
  andere.forEach(function (h, i) {
    const d = kasten.children[i], t = (h.da ? (h.ko !== undefined ? '🆘' : HIMMEL.KLASSEN[h.klasse].symbol) : '💤') + ' ' + h.name + ' · ' + h.stufe;
    if (d.firstChild.textContent !== t) d.firstChild.textContent = t;
    d.classList.toggle('weg', !h.da);
    d.querySelector('i').style.width = Math.round(h.hp / h.hpMax * 100) + '%';
  });
}

/* ============================================================
   DAS ENDE
   ============================================================ */
function pruefeEnde(a) {
  if (!a.ergebnis || SEITE.endeGeplant) return;
  SEITE.endeGeplant = true;
  const quelle = SEITE.quelle, ergebnis = a.ergebnis;
  sichereHeld();
  speichereErgebnis(SPIEL_ID, ergebnis.punkte);
  setTimeout(function () { if (SEITE.quelle === quelle) zeigeEnde(ergebnis); }, 700);
}
function zeigeEnde(e) {
  const ich = SEITE.quelle.ich, level = SEITE.level, allein = SEITE.quelle.allein, held = SEITE.quelle.meinHeld() || ladeHeld();
  SEITE.letztesErgebnis = e;
  $('endeTitel').textContent = level.symbol + ' ' + level.name + ' geschafft!';
  $('endeSterne').textContent = sterneText(e.sterne);
  $('endePunkte').textContent = e.punkte + ' Punkte';
  const g = $('endeGruende');
  g.innerHTML = '';
  g.appendChild(el('li', '', '⭐ Den Splitter geholt'));
  g.appendChild(el('li', '', (e.sterneFuer.freiwillig ? '⭐' : '☆') + ' Alle freiwilligen Aufgaben erledigt'));
  g.appendChild(el('li', '', (e.sterneFuer.ohneRueckschlag ? '⭐' : '☆') + ' Nie zurück zum Lagerfeuer gemusst'));
  g.appendChild(el('li', '', '⏱️ ' + Math.floor(e.zeit / 60) + ':' + String(e.zeit % 60).padStart(2, '0') + ' Minuten · ' + HIMMEL.SCHWIERIGKEITEN[e.schwierigkeit].symbol + ' ' + HIMMEL.SCHWIERIGKEITEN[e.schwierigkeit].name + ' · ' + e.besiegt + ' Sturmwesen'));
  $('endeRuhm').textContent = !allein && typeof ruhmZusatz === 'function' ? ruhmZusatz() : '';

  const team = $('endeTeam');
  team.innerHTML = '';
  e.team.forEach(function (k, i) {
    const d = el('div', 'endekind' + (k.id === ich ? ' ich' : ''));
    d.appendChild(bildLeinwand(heldBild(k.klasse, HIMMEL.SPIELER_FARBEN[i], 'vorn', 0), 3));
    d.appendChild(el('b', '', k.avatar + ' ' + k.name));
    d.appendChild(el('div', '', HIMMEL.KLASSEN[k.klasse].symbol + ' Stufe ' + k.stufe));
    d.appendChild(el('div', '', '⚔️ ' + k.schaden + ' · 🪙 ' + k.gold));
    team.appendChild(d);
  });
  const meine = (e.team.find(function (k) { return k.id === ich; }) || { gefunden: [] }).gefunden, funde = $('endeFunde');
  funde.innerHTML = '';
  $('endeFundTitel').classList.toggle('versteckt', meine.length === 0);
  for (const id of meine) funde.appendChild(gegenstandKarte(id));
  if (meine.length) funde.appendChild(el('p', 'hinweistext', 'Alles liegt in deinem Rucksack. Leg es im Luftschiff an!'));
  const weiter = held && naechstesLevel(held);
  $('knopfWeiterFliegen').textContent = allein ? (weiter && !held.level[weiter] ? 'Weiter: ' + HIMMEL.levelNachId(weiter).name + ' ⛵' : 'Ins Luftschiff ⛵') : 'Alle zurück in den Raum 👥';
  $('knopfNochmal').classList.toggle('versteckt', !allein);
  SEITE.warAllein = allein;
  verlasseAbenteuer();
  zeigeBildschirm('ende');
  starteMusik('lager');
}

/* ============================================================
   DIE SCHLEIFE
   ============================================================ */
let letztesBild = 0, stift = null;

function einBild(sek, dt) {
  SEITE.eingabe.weiter();
  SEITE.quelle.weiter(dt);
  const a = SEITE.quelle.bild();
  if (a) {
    SEITE.ansicht = a;
    const ichId = SEITE.quelle.ich, ich = a.helden.find(function (h) { return h.id === ichId; }) || a.helden[0];
    if (!SEITE.szene.kamera) fuehreKamera(SEITE.szene, ich, 1);
    for (const e of SEITE.quelle.ereignisse()) { effektFuer(SEITE.szene, e, a, ichId); tonFuer(e, ichId); seitenEreignis(e, ichId); }
    maleSzene(stift, SEITE.szene, a, ichId, SEITE.pausiert && SEITE.quelle.allein ? 0 : dt);
    if (!SEITE.quelle.verbunden()) maleVerbindungsHinweis(stift);
    KLANG.kampf = a.wesen.some(function (w) { return !w.schlaeft; });
    aktualisiereHud(a, ich);
    pruefeTipps(a, ich);
    if (sek >= SEITE.speicherAb) { SEITE.speicherAb = sek + SPEICHER_TAKT; sichereHeld(); }
    pruefeEnde(a);
  } else { stift.fillStyle = '#0a1434'; stift.fillRect(0, 0, BREITE, HOEHE); }
}

function schleife(jetzt) {
  const dt = letztesBild ? Math.min(0.1, (jetzt - letztesBild) / 1000) : 0, sek = jetzt / 1000;
  letztesBild = jetzt;
  if (SEITE.quelle && SEITE.szene && $('spiel').classList.contains('aktiv')) {
    einBild(sek, dt);
    if (SEITE.hinweisBis && sek > SEITE.hinweisBis) { SEITE.hinweisBis = 0; $('hinweis').classList.remove('da'); }
    if (SEITE.reden.length && sek > SEITE.redeBis && !SEITE.pausiert) naechsteRede();
  }
  requestAnimationFrame(schleife);
}

/* Die Leinwand so groß wie möglich; --e sagt den Anzeigen, wie groß ein Punkt ist */
function passeGroesseAn() {
  const e = Math.max(0.3, Math.min(window.innerWidth / BREITE, window.innerHeight / HOEHE));
  $('rahmen').style.setProperty('--e', e.toFixed(4) + 'px');
}

document.addEventListener('DOMContentLoaded', function () {
  stift = $('leinwand').getContext('2d');
  SEITE.schwierigkeit = leseSpeicher(SPIEL_ID + '.schwierigkeit', 'normal');
  if (!HIMMEL.hat(HIMMEL.SCHWIERIGKEITEN, SEITE.schwierigkeit)) SEITE.schwierigkeit = 'normal';
  SEITE.tipps = leseSpeicher(SPIEL_ID + '.tipps', {}) || {};
  setzeKlang(leseSpeicher(SPIEL_ID + '.ton', true));
  $('knopfTon').textContent = KLANG.an ? '🔊' : '🔇';

  SEITE.eingabe = neueEingabe($('leinwand'), {
    spiel: function () {
      const offen = SEITE.quelle && SEITE.szene && SEITE.ansicht && !SEITE.pausiert && $('spiel').classList.contains('aktiv');
      return offen ? { szene: SEITE.szene, ansicht: SEITE.ansicht, ich: SEITE.quelle.ich } : null;
    },
    sende: sende,
    karte: function (p) { if (!SEITE.quelle.allein) { sende({ art: 'ping', x: p.x, y: p.y }); zeigeHinweis('📍 Die anderen sehen: Hierher!'); } },
    taste: taste
  });
  document.addEventListener('keydown', function (e) { if (SEITE.pausiert && (e.code === 'KeyP' || e.code === 'Escape')) setzePause(false); });

  $('knopfSchiff').onclick = function () { klangMaschine(); oeffneLager(); };
  $('knopfHeimnetz').onclick = function () { klangMaschine(); if (!ladeHeld()) { oeffneLager(); return; } zeigeHeimnetzLobby(); };
  $('knopfLobby').onclick = function () { zeigeHeimnetzLobby(); };
  $('knopfAllein').onclick = starteAllein;
  $('lagerZurueck').onclick = function (e) { e.preventDefault(); stoppeMusik(); zeichneLandingPage(); zeigeBildschirm('start'); };
  for (const r of ['karte', 'rucksack', 'haendler']) $('reiter-' + r).onclick = function () { LAGER.reiter = r; zeigeLagerHinweis(''); maleLager(); };

  sofort('tasteAngriff', greifeAn);
  sofort('tasteF1', function () { setzeEin(0); });
  sofort('tasteF2', function () { setzeEin(1); });
  sofort('tasteTrank', function () { sende({ art: 'trank' }); });
  sofort('tasteTun', tuEtwas);
  $('rede').onclick = naechsteRede;
  $('tafelZu').onclick = $('rucksackZu').onclick = schliesseDecken;
  for (const id of ['tafel', 'rucksack']) $(id).onclick = function (e) { if (e.target === this) schliesseDecken(); };   // daneben tippen schließt auch
  $('knopfRucksack').onclick = zeigeRucksack;
  $('knopfTon').onclick = function () { setzeKlang(!KLANG.an); schreibeSpeicher(SPIEL_ID + '.ton', KLANG.an); $('knopfTon').textContent = KLANG.an ? '🔊' : '🔇'; };
  $('knopfPause').onclick = function () { setzePause(true); };
  $('knopfWeiter').onclick = function () { setzePause(false); };
  $('knopfAufgeben').onclick = function () {
    const allein = SEITE.quelle && SEITE.quelle.allein;
    SEITE.pausiert = false;
    if (allein) { verlasseAbenteuer(); oeffneLager(); } else verlasseHeimnetz();
  };
  $('knopfSignale').onclick = function () { $('signalLeiste').classList.toggle('versteckt'); };
  for (const s of HIMMEL.SIGNALE) {
    const k = knopf('rund', SIGNAL_BILD[s], function () { sende({ art: 'signal', zeichen: s }); $('signalLeiste').classList.add('versteckt'); });
    $('signalLeiste').appendChild(k);
  }
  $('knopfWeiterFliegen').onclick = function () { if (SEITE.warAllein) oeffneLager(); else nochmalImHeimnetz(); };
  $('knopfNochmal').onclick = function () { SEITE.levelId = SEITE.letztesErgebnis.karte; starteAllein(); };
  // Knöpfe über der Leinwand sollen nach dem Klick nicht die Leertaste schlucken
  for (const k of document.querySelectorAll('#rahmen button')) k.addEventListener('click', function () { k.blur(); });

  window.addEventListener('resize', passeGroesseAn);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) return;
    sichereHeld();
    if (SEITE.quelle && SEITE.quelle.allein && !SEITE.endeGeplant) setzePause(true);
  });
  window.addEventListener('pagehide', sichereHeld);
  // Kommt der Held von einem anderen Gerät an, malen wir neu
  if (typeof beiHeimspeicher === 'function') beiHeimspeicher(function () {
    if ($('start').classList.contains('aktiv')) zeichneLandingPage();
    else if ($('lager').classList.contains('aktiv')) maleLager();
  });

  zeichneLandingPage();
  // ?probe=windhafen startet sofort (zum Basteln und für Bilder)
  const probe = /[?&]probe=([a-z-]+)/.exec(location.search);
  if (probe && HIMMEL.levelNachId(probe[1])) { SEITE.levelId = probe[1]; starteAllein(); }
  requestAnimationFrame(schleife);
});
