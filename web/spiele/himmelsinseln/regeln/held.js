/* ============================================================
   HIMMELSINSELN — ein Held und was er besitzt.

   So sieht ein gespeicherter Held aus (p.<profil>.himmelsinseln.held):

     { v: 1,                     Format — für spätere Umbauten
       nr: 17,                   zählt bei jeder Änderung hoch
       klasse: 'windpfeil',
       ep: 260,                  Erfahrung; die Stufe wird daraus berechnet
       gold: 85,
       besitz: { heiltrank: 2, federbogen: 1, … },
       traegt: { waffe: { windpfeil: 'federbogen' }, ruestung: null, schmuck: 'windfeder' },
       level: { windhafen: { sterne: 3, mal: 2, punkte: 1840 } } }

   Stufe, Gold und Besitz gelten für alle Klassen — man darf im
   Luftschiff jederzeit die Klasse wechseln. Nur Waffen gehören zu
   einer Klasse, deshalb merkt sich jede ihre eigene.

   Alles, was von einem Gerät kommt, läuft durch sauberHeld(). Fehlt
   etwas oder gibt es einen Gegenstand nicht mehr, wird es still
   ausgebessert — ein alter Spielstand geht so nie kaputt.
   ============================================================ */

(function (H) {
  'use strict';

  const HELD_VERSION = 1;
  const MAX_GOLD = 99999;
  const MAX_EP = 1000000;

  function ganz(wert, min, max, sonst) {
    const n = Math.floor(Number(wert));
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : sonst;
  }

  function hoechstens(id) { return H.GEGENSTAENDE[id].hoechstens || 1; }

  H.neuerHeld = function (klasse) {
    const k = H.hat(H.KLASSEN, klasse) ? klasse : 'sturmschild';
    const held = { v: HELD_VERSION, nr: 0, klasse: k, ep: 0, gold: 20,
                   besitz: { heiltrank: 2 }, traegt: { waffe: {}, ruestung: null, schmuck: null }, level: {} };
    return startWaffen(held);
  };

  /* Jede Klasse hat immer mindestens ihre Anfangswaffe */
  function startWaffen(held) {
    for (const k of H.KLASSEN_REIHE) {
      const w = H.KLASSEN[k].startWaffe;
      held.besitz[w] = 1;
      if (!held.traegt.waffe[k]) held.traegt.waffe[k] = w;
    }
    return held;
  }

  /* Aus irgendetwas einen gültigen Helden machen */
  H.sauberHeld = function (roh) {
    if (!roh || typeof roh !== 'object' || Array.isArray(roh)) return H.neuerHeld();
    const held = H.neuerHeld(roh.klasse);
    held.nr = ganz(roh.nr, 0, 1e9, 0);
    held.ep = ganz(roh.ep, 0, MAX_EP, 0);
    held.gold = ganz(roh.gold, 0, MAX_GOLD, 0);

    held.besitz = {};
    const besitz = roh.besitz && typeof roh.besitz === 'object' ? roh.besitz : {};
    for (const id of Object.keys(besitz)) {
      if (!H.hat(H.GEGENSTAENDE, id)) continue;          // gibt es nicht (mehr)
      const n = ganz(besitz[id], 0, hoechstens(id), 0);
      if (n > 0) held.besitz[id] = n;
    }

    const traegt = roh.traegt && typeof roh.traegt === 'object' ? roh.traegt : {};
    const waffen = traegt.waffe && typeof traegt.waffe === 'object' ? traegt.waffe : {};
    held.traegt = { waffe: {}, ruestung: null, schmuck: null };
    for (const k of H.KLASSEN_REIHE) {
      const w = waffen[k];
      if (H.hat(held.besitz, w) && H.GEGENSTAENDE[w].platz === 'waffe' && H.GEGENSTAENDE[w].klasse === k) held.traegt.waffe[k] = w;
    }
    for (const platz of ['ruestung', 'schmuck']) {
      const g = traegt[platz];
      if (H.hat(held.besitz, g) && H.GEGENSTAENDE[g].platz === platz) held.traegt[platz] = g;
    }
    startWaffen(held);

    held.level = {};
    const level = roh.level && typeof roh.level === 'object' ? roh.level : {};
    for (const id of Object.keys(level).slice(0, 60)) {
      const l = level[id];
      if (!/^[a-z0-9-]{1,30}$/.test(id) || !l || typeof l !== 'object') continue;
      held.level[id] = { sterne: ganz(l.sterne, 1, 3, 1), mal: ganz(l.mal, 1, 9999, 1), punkte: ganz(l.punkte, 0, 1e6, 0) };
    }
    return held;
  };

  /* ---------- Stufe ---------- */
  H.stufeVon = function (ep) {
    let s = 1;
    while (s < H.STUFEN.length && ep >= H.STUFEN[s]) s++;
    return s;
  };
  /* Wie weit ist es bis zur nächsten Stufe? 0 … 1 (1 = höchste Stufe erreicht) */
  H.stufenAnteil = function (ep) {
    const s = H.stufeVon(ep);
    if (s >= H.STUFEN.length) return 1;
    return (ep - H.STUFEN[s - 1]) / (H.STUFEN[s] - H.STUFEN[s - 1]);
  };

  /* ---------- Was kann der Held gerade? ---------- */
  H.ausruestungVon = function (held) {
    return [held.traegt.waffe[held.klasse], held.traegt.ruestung, held.traegt.schmuck].filter(Boolean);
  };

  H.werte = function (held) {
    const K = H.KLASSEN[held.klasse];
    const stufe = H.stufeVon(held.ep);
    let schaden = K.schaden * (1 + H.STUFE_SCHADEN * (stufe - 1));
    let leben = K.leben * (1 + H.STUFE_LEBEN * (stufe - 1));
    let ruestung = K.ruestung, tempo = 1, heilung = 1 + 0.08 * (stufe - 1);
    for (const id of H.ausruestungVon(held)) {
      const w = H.GEGENSTAENDE[id].werte;
      schaden += w.schaden || 0;
      leben += w.leben || 0;
      ruestung += w.ruestung || 0;
      tempo += w.tempo || 0;
      heilung += w.heilung || 0;
    }
    return { stufe: stufe, schaden: Math.round(schaden * 10) / 10, leben: Math.round(leben),
             ruestung: Math.min(0.6, ruestung), tempo: K.tempo * tempo, heilung: heilung };
  };

  /* ---------- Etwas ändern: jede Änderung zählt nr hoch ---------- */
  function geaendert(held) { held.nr++; return { ok: true }; }
  function nein(text) { return { ok: false, fehler: text }; }

  /* Gibt zurück, wie viele Stufen dazukamen */
  H.gibEp = function (held, ep) {
    const vorher = H.stufeVon(held.ep);
    held.ep = Math.min(MAX_EP, held.ep + Math.max(0, Math.round(ep)));
    geaendert(held);
    return H.stufeVon(held.ep) - vorher;
  };
  H.gibGold = function (held, gold) {
    held.gold = Math.min(MAX_GOLD, held.gold + Math.max(0, Math.round(gold)));
    geaendert(held);
  };
  /* false, wenn davon nichts mehr in den Rucksack passt */
  H.gibGegenstand = function (held, id) {
    const n = held.besitz[id] || 0;
    if (n >= hoechstens(id)) return false;
    held.besitz[id] = n + 1;
    geaendert(held);
    return true;
  };

  H.wechsleKlasse = function (held, klasse) {
    if (!H.hat(H.KLASSEN, klasse)) return nein('Diese Klasse gibt es nicht.');
    held.klasse = klasse;
    return geaendert(held);
  };

  H.traegtGerade = function (held, id) {
    return held.traegt.ruestung === id || held.traegt.schmuck === id ||
           H.KLASSEN_REIHE.some(function (k) { return held.traegt.waffe[k] === id; });
  };

  H.anlegen = function (held, id) {
    if (!H.hat(held.besitz, id)) return nein('Das hast du nicht.');
    const g = H.GEGENSTAENDE[id];
    if (g.platz === 'waffe') held.traegt.waffe[g.klasse] = id;
    else if (g.platz === 'ruestung' || g.platz === 'schmuck') held.traegt[g.platz] = held.traegt[g.platz] === id ? null : id;
    else return nein('Das kann man nicht anziehen.');
    return geaendert(held);
  };

  H.verbrauche = function (held, id) {
    if (!held.besitz[id]) return false;
    held.besitz[id]--;
    if (held.besitz[id] === 0) delete held.besitz[id];
    geaendert(held);
    return true;
  };

  /* ---------- Beim Händler im Luftschiff ---------- */
  H.geschaffteLevel = function (held) { return Object.keys(held.level).filter(function (id) { return H.levelNachId(id); }).length; };

  H.haendlerWaren = function (held) {
    const weit = H.geschaffteLevel(held);
    return Object.keys(H.GEGENSTAENDE).filter(function (id) {
      const g = H.GEGENSTAENDE[id];
      return g.preis > 0 && g.ab <= weit;
    });
  };

  H.kaufe = function (held, id) {
    if (!H.hat(H.GEGENSTAENDE, id) || H.haendlerWaren(held).indexOf(id) === -1) return nein('Das gibt es hier nicht.');
    const g = H.GEGENSTAENDE[id];
    if ((held.besitz[id] || 0) >= hoechstens(id)) return nein(g.platz === 'trank' ? 'Mehr passen nicht in den Rucksack.' : 'Das hast du schon.');
    if (held.gold < g.preis) return nein('Dafür fehlen dir noch ' + (g.preis - held.gold) + ' Gold.');
    held.gold -= g.preis;
    held.besitz[id] = (held.besitz[id] || 0) + 1;
    return geaendert(held);
  };

  H.verkaufsWert = function (id) { return Math.floor(H.GEGENSTAENDE[id].preis * H.VERKAUF_ANTEIL); };

  H.verkaufe = function (held, id) {
    if (!H.hat(held.besitz, id)) return nein('Das hast du nicht.');
    if (H.verkaufsWert(id) <= 0) return nein('Das kauft dir niemand ab.');
    if (H.traegtGerade(held, id)) return nein('Das trägst du gerade.');
    H.verbrauche(held, id);
    held.gold = Math.min(MAX_GOLD, held.gold + H.verkaufsWert(id));
    return { ok: true };
  };

  /* ---------- Welche Level sind offen? Immer eins mehr als geschafft. ---------- */
  H.istOffen = function (held, levelId) {
    for (const l of H.LEVEL) {
      if (l.id === levelId) return true;
      if (!H.hat(held.level, l.id)) return false;
    }
    return false;
  };
  H.wieWeit = function (held) {
    return H.LEVEL.filter(function (l) { return H.istOffen(held, l.id); }).length;
  };

  H.schliesseLevelAb = function (held, levelId, sterne, punkte) {
    const alt = held.level[levelId];
    held.level[levelId] = { sterne: Math.max(sterne, alt ? alt.sterne : 1), mal: (alt ? alt.mal : 0) + 1,
                            punkte: Math.max(punkte, alt ? alt.punkte : 0) };
    geaendert(held);
  };
})(HIMMEL);
