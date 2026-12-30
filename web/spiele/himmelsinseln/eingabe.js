/* ============================================================
   HIMMELSINSELN — tippen, halten, Tasten.

     Auf den Boden tippen    → hinlaufen (gedrückt halten = hinterherlaufen)
     Auf ein Wesen tippen    → angreifen
     Auf ein Ding tippen     → hinlaufen und benutzen
     Auf die kleine Karte    → »Hierher!« für die anderen
     WASD oder Pfeiltasten   → laufen
     Leertaste               → das nächste Wesen angreifen
     E                       → benutzen, was gerade in der Nähe ist
     1, 2                    → Fähigkeiten · Q → Heiltrank

   Was getippt wurde, wird hier nur herausgefunden. Ob es erlaubt ist,
   entscheiden die Regeln.
   ============================================================ */

/* Was steht da, wo das Kind hingetippt hat? Reine Rechnung — ohne Seite,
   damit die Tests sie prüfen können. */
function findeZiel(szene, ansicht, ich, x, y) {
  let bestes = null, weite = Infinity;
  for (const w of ansicht.wesen) {
    const gross = HIMMEL.WESEN[w.typ].gross ? 1 : 0;
    if (Math.abs(x - w.x) > 0.7 + gross * 0.7 || y < w.y - 1.2 - gross * 1.8 || y > w.y + 0.65) continue;
    const d = Math.hypot(x - w.x, y - (w.y - 0.3 - gross * 0.6));
    if (d < weite) { weite = d; bestes = { art: 'angriff', id: w.id }; }
  }
  if (bestes) return bestes;
  const ichHeld = ansicht.helden.find(function (h) { return h.id === ich; });
  if (ichHeld && ichHeld.traegt && Math.hypot(x - ichHeld.x, y - (ichHeld.y - 0.6)) < 0.8) return { art: 'abstellen' };
  for (const o of szene.karte.objekte) {
    if (!istBenutzbar(ansicht, o, ich)) continue;
    if (o.art === 'tor') {
      if (o.zellen.some(function (z) { return Math.floor(x) === z[0] && Math.floor(y) === z[1]; })) return { art: 'benutze', id: o.id };
      continue;
    }
    const s = o.art === 'tragbar' ? ansicht.o[o.id] : null, ox = s ? s[0] : o.x, oy = s ? s[1] : o.y;
    const hoch = o.art === 'platte' ? 0.55 : o.art === 'ableiter' ? 2.2 : 1.05;
    if (Math.abs(x - ox) > 0.65 || y < oy - hoch || y > oy + 0.65) continue;
    // Kisten und Laternen gehen vor — sonst käme man nicht mehr an sie heran, wenn sie auf etwas stehen
    const d = Math.hypot(x - ox, y - oy + 0.2) + (o.art === 'platte' ? 0.4 : o.art === 'tragbar' ? -0.1 : 0);
    if (d < weite) { weite = d; bestes = { art: 'benutze', id: o.id }; }
  }
  return bestes || { art: 'geh', x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 };
}

/* Kann man damit gerade etwas anfangen? (Eine leere Truhe ist nur noch Deko) */
function istBenutzbar(ansicht, o, ich) {
  if (HIMMEL.BENUTZBAR.indexOf(o.art) === -1) return false;
  const s = ansicht.o[o.id];
  switch (o.art) {
    case 'tragbar': return !!s && !s[2];
    case 'tor': return !s && !!(o.daten.schluessel || o.daten.schmilzt);
    case 'hebel': return !s || (!!o.daten.dauer && s < 1);
    case 'truhe': case 'feuer': case 'gefangener': return !s;
    case 'ableiter': return ansicht.wesen.some(function (w) { return w.schild && !w.schlaeft; });
    default: return true;
  }
}

const TU_TEXT = {
  truhe: 'Öffnen', hebel: 'Ziehen', npc: 'Reden', tafel: 'Lesen', tragbar: 'Tragen', rune: 'Drehen', lift: 'Einsteigen',
  feuer: 'Anzünden', ableiter: 'Aufladen', gefangener: 'Befreien', tor: 'Aufschließen', spiegel: 'Drehen'
};
const TU_LOOK = { pilz: 'Springen', blume: 'Anstupsen' };
/* Das nächste Ding, mit dem man hier etwas machen kann (für die ✋-Taste) */
function dingInDerNaehe(szene, ansicht, ich) {
  const h = ansicht.helden.find(function (k) { return k.id === ich; });
  if (!h || h.ko) return null;
  if (h.traegt) return { art: 'abstellen', text: 'Abstellen' };
  let bestes = null, weite = 2.1;
  for (const o of szene.karte.objekte) {
    if (o.art === 'platte' || o.daten.schmilzt || !istBenutzbar(ansicht, o, ich)) continue;
    const s = o.art === 'tragbar' ? ansicht.o[o.id] : null;
    const d = o.art === 'tor' ? HIMMEL.abstandZumObjekt(h, o) : Math.hypot((s ? s[0] : o.x) - h.x, (s ? s[1] : o.y) - h.y) - (s ? 0.1 : 0);
    if (d < weite) { weite = d; bestes = { art: 'benutze', id: o.id, text: TU_LOOK[o.daten.look] || TU_TEXT[o.art] || 'Benutzen' }; }
  }
  return bestes;
}
function naechsterFeind(ansicht, ich) {
  const h = ansicht.helden.find(function (k) { return k.id === ich; });
  if (!h) return null;
  let bestes = null, weite = 9;
  for (const w of ansicht.wesen) {
    const d = Math.hypot(w.x - h.x, w.y - h.y) + (w.schlaeft ? 2.5 : 0) + (w.schild ? 3 : 0);
    if (d < weite) { weite = d; bestes = w; }
  }
  return bestes;
}
/* Wohin mit den Pfeiltasten? So weit geradeaus, wie es frei ist */
function tastenZiel(karte, h, dx, dy) {
  const n = Math.hypot(dx, dy) || 1;
  const probe = function (ax, ay) {
    let gut = 0;
    for (let d = 0.3; d <= 1.8; d += 0.3) { if (!HIMMEL.geradeFrei(karte, h.x, h.y, h.x + ax * d, h.y + ay * d)) break; gut = d; }
    return gut;
  };
  let ax = dx / n, ay = dy / n, d = probe(ax, ay);
  // Schräg gegen eine Wand? Dann an ihr entlangrutschen
  if (d < 0.3 && dx && dy) { const a = probe(Math.sign(dx), 0), b = probe(0, Math.sign(dy)); if (a >= b) { ax = Math.sign(dx); ay = 0; d = a; } else { ax = 0; ay = Math.sign(dy); d = b; } }
  return d < 0.3 ? null : { x: h.x + ax * d, y: h.y + ay * d };
}

/* ============================================================
   ANSCHLUSS AN DIE LEINWAND
   o.spiel()  → { szene, ansicht, ich } oder null, wenn gerade nichts geht
   o.sende(b) schickt einen Befehl · o.karte(p) auf die kleine Karte getippt
   ============================================================ */
const HALTEN_TAKT = 0.14;
const LAUF_TASTEN = { KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };

function neueEingabe(leinwand, o) {
  const E = { unten: null, maus: null, gedrueckt: {}, letztes: 0, lief: false };
  const punkt = function (e) {
    const r = leinwand.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * BREITE, y: (e.clientY - r.top) / r.height * HOEHE };
  };
  leinwand.addEventListener('pointerdown', function (e) {
    if (e.button > 0) return;
    e.preventDefault();
    const s = o.spiel();
    if (!s) return;
    const p = punkt(e), mini = miniPunkt(s.szene, p.x, p.y);
    if (mini) { o.karte(mini); return; }
    const w = weltPunkt(s.szene, p.x, p.y);
    if (!w) return;
    try { leinwand.setPointerCapture(e.pointerId); } catch (x) { /* egal */ }
    const ziel = findeZiel(s.szene, s.ansicht, s.ich, w.x, w.y);
    E.unten = { id: e.pointerId, p: p, start: p, folgt: ziel.art === 'geh' };
    if (ziel.art === 'geh') s.szene.zeiger = { x: w.x, y: w.y, seit: s.szene.zeit };
    o.sende(ziel);
    E.letztes = performance.now() / 1000;
  });
  leinwand.addEventListener('pointermove', function (e) {
    const p = punkt(e);
    if (e.pointerType === 'mouse') E.maus = p;
    if (!E.unten || E.unten.id !== e.pointerId) return;
    E.unten.p = p;
    if (!E.unten.folgt && Math.hypot(p.x - E.unten.start.x, p.y - E.unten.start.y) > 60) E.unten.folgt = true;
  });
  const los = function (e) { if (E.unten && E.unten.id === e.pointerId) E.unten = null; };
  leinwand.addEventListener('pointerup', los);
  leinwand.addEventListener('pointercancel', los);
  leinwand.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  document.addEventListener('keydown', function (e) {
    const s = o.spiel();
    if (!s || e.ctrlKey || e.metaKey || e.altKey) return;
    if (LAUF_TASTEN[e.code]) { E.gedrueckt[e.code] = true; e.preventDefault(); return; }
    if (!e.repeat && o.taste(e.code)) e.preventDefault();
  });
  document.addEventListener('keyup', function (e) { delete E.gedrueckt[e.code]; });
  window.addEventListener('blur', function () { E.gedrueckt = {}; E.unten = null; });

  /* Einmal pro Bild: wer hält, läuft weiter hinterher */
  E.weiter = function () {
    const s = o.spiel();
    if (!s) { E.unten = null; return; }
    const jetzt = performance.now() / 1000, ich = s.ansicht.helden.find(function (h) { return h.id === s.ich; });
    if (!ich || jetzt - E.letztes < HALTEN_TAKT) return;
    let dx = 0, dy = 0;
    for (const k of Object.keys(E.gedrueckt)) { dx += LAUF_TASTEN[k][0]; dy += LAUF_TASTEN[k][1]; }
    if (dx || dy) {
      const z = tastenZiel(s.szene.karte, ich, dx, dy);
      E.letztes = jetzt;
      if (z) { E.lief = true; o.sende({ art: 'geh', x: z.x, y: z.y }); }
      return;
    }
    if (E.lief) { E.lief = false; E.letztes = jetzt; o.sende({ art: 'geh', x: ich.x, y: ich.y }); return; }
    if (E.unten && E.unten.folgt) {
      const w = weltPunkt(s.szene, E.unten.p.x, E.unten.p.y);
      if (Math.hypot(w.x - ich.x, w.y - ich.y) < 0.35) return;
      E.letztes = jetzt;
      o.sende({ art: 'geh', x: w.x, y: w.y });
    }
  };
  /* Worauf zeigt die Maus? (für Fähigkeiten, die man irgendwohin wirft) */
  E.mausZiel = function () {
    const s = o.spiel();
    return s && E.maus ? weltPunkt(s.szene, E.maus.x, E.maus.y) : null;
  };
  return E;
}
