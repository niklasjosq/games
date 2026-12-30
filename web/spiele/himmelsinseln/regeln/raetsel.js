/* ============================================================
   HIMMELSINSELN — Objekte, Rätsel, Aufgaben und Auslöser.

   Ein neues Level braucht KEINEN neuen Programmtext: es sagt nur, welche
   Objekte wo stehen, und verbindet sie mit Auslösern:

     { wenn: [{ platten: ['p1', 'p2'] }], dann: [{ oeffne: 'bruecke' }] }

   BEDINGUNGEN (wenn — alle müssen stimmen):
     platten: [ids]     auf allen steht gerade jemand (oder eine Kiste)
     hebel:   [ids]     alle umgelegt
     folge:   [ids]     in genau dieser Reihenfolge umgelegt
     runen:   {id: n}   jeder Runenstein zeigt sein richtiges Zeichen
     feuer:   [ids]     alle angezündet
     zaehler: {schluessel: n}   so oft ist etwas passiert:
              fund:<was>  gebiet:<id>  verteidigt:<id>  besiegt:<gruppe>
              gerettet  merker:<name>  truhe
     quest:   id        diese Aufgabe ist erledigt

   AKTIONEN (dann):
     oeffne / schliesse: id      Tor, Brücke oder Windlift
     sage: text, wer: name       alle hören es
     quest: id                   eine Aufgabe beginnt
     wecke: gruppe               wartende Wesen erscheinen
     verteidige: id              die Wellen beginnen
     merker: name                etwas merken (für spätere Bedingungen)
     gib: {gold, ep}
     geschafft: true             das Level ist gewonnen

   Mit »waehrend: true« gilt ein Auslöser nur, SOLANGE die Bedingung
   stimmt: das Tor geht wieder zu, wenn jemand von der Platte geht.
   ============================================================ */

(function (H) {
  'use strict';

  const HAND = 1.4;                 // so nah muss man für einen Hebel oder eine Truhe sein
  const AUFHEBEN = 0.8;             // Fundstücke hebt man im Vorbeigehen auf
  const MAGNET = 1.3;               // Gold und Herzen fliegen einem ein Stück entgegen
  const BEUTE_LIEGT = 25;           // danach sammelt sich Beute von selbst ein

  /* ---------- Objekte einrichten ---------- */
  H.richteObjekteEin = function (z) {
    z.objektNach = {};
    for (const o of z.objekte) {
      z.objektNach[o.id] = o;
      if (o.art === 'rune') o.stand = o.daten.anfang || 0;
      else if (o.art === 'tragbar') { o.traeger = null; }
      else if (o.art === 'npc') o.gesagt = {};
      else if (o.art === 'lift') o.an = !!o.daten.an;
      else if (o.art === 'schluessel' || o.art === 'fund') o.weg = false;
      else if (o.art === 'herz') { o.hpMax = 1; o.hp = 1; }
      else o.an = false;
    }
  };

  /* ============================================================
     ZÄHLEN UND BEDINGUNGEN
     ============================================================ */
  H.zaehle = function (z, schluessel) { z.zaehler[schluessel] = (z.zaehler[schluessel] || 0) + 1; };

  H.zaehlerStand = function (z, schluessel) {
    if (schluessel.indexOf('besiegt:') === 0) {
      const g = schluessel.slice(8);
      const lebt = z.wesen.some(function (w) { return w.gruppe === g && w.hp > 0; }) ||
                   z.wartende.some(function (e) { return e.gruppe === g; });
      return !lebt && z.besiegtZaehler[g] > 0 ? 1 : 0;
    }
    return z.zaehler[schluessel] || 0;
  };

  const BEDINGUNGEN = {
    platten: function (z, ids) { return ids.every(function (id) { return z.objektNach[id].an; }); },
    hebel: function (z, ids) { return ids.every(function (id) { return z.objektNach[id].an; }); },
    feuer: function (z, ids) { return ids.every(function (id) { return z.objektNach[id].an; }); },
    folge: function (z, ids) { return (z.folgen[ids.join()] || 0) >= ids.length; },
    runen: function (z, soll) { return Object.keys(soll).every(function (id) { return z.objektNach[id].stand === soll[id]; }); },
    zaehler: function (z, soll) { return Object.keys(soll).every(function (k) { return H.zaehlerStand(z, k) >= soll[k]; }); },
    quest: function (z, id) { return z.quests[id] === 'fertig'; }
  };
  H.BEDINGUNGEN = Object.freeze(Object.keys(BEDINGUNGEN));

  H.stimmt = function (z, wenn) {
    for (const b of wenn || []) {
      for (const art of Object.keys(b)) if (!BEDINGUNGEN[art](z, b[art])) return false;
    }
    return true;
  };

  /* ============================================================
     AKTIONEN
     ============================================================ */
  function schalte(z, id, an) {
    const o = z.objektNach[id];
    if (o.an === an) return;
    if (o.art === 'tor') {
      // Nie jemanden einklemmen: steht wer im Tor, bleibt es noch offen
      if (!an && z.helden.some(function (h) { return h.da && imTor(o, h); })) return;
      H.setzeTor(z.karte, o, an);
    }
    o.an = an;
    H.melde(z, an ? 'oeffnet' : 'schliesst', { id: id, x: o.x, y: o.y });
  }
  function imTor(tor, e) {
    return tor.zellen.some(function (c) { return Math.abs(c[0] + 0.5 - e.x) < 0.85 && Math.abs(c[1] + 0.5 - e.y) < 0.85; });
  }

  const AKTIONEN = {
    // »fest«: ab jetzt bleibt es offen, auch wenn es vorher nur »waehrend« offen war
    oeffne: function (z, id) { schalte(z, id, true); z.objektNach[id].fest = true; },
    schliesse: function (z, id) { z.objektNach[id].fest = false; schalte(z, id, false); },
    sage: function (z, text, a) { H.melde(z, 'sage', { wer: a.wer || '', text: text }); },
    quest: function (z, id) {
      if (z.quests[id]) return;
      z.quests[id] = 'aktiv';
      H.melde(z, 'quest', { id: id });
    },
    wecke: function (z, gruppe) { H.weckeGruppe(z, gruppe); },
    verteidige: function (z, id) { starteVerteidigung(z, id, 0, 4); },
    merker: function (z, name) { H.zaehle(z, 'merker:' + name); },
    gib: function (z, was) { H.gibAllen(z, (was.gold || 0) * z.lohn, (was.ep || 0) * z.lohn); },
    geschafft: function (z) { H.levelGeschafft(z); }
  };
  H.AKTIONEN = Object.freeze(Object.keys(AKTIONEN));

  H.tue = function (z, liste) {
    for (const a of liste || []) {
      for (const art of Object.keys(a)) if (AKTIONEN[art]) AKTIONEN[art](z, a[art], a);
    }
  };

  /* ============================================================
     TRAGEN UND ABSTELLEN
     Kisten halten Platten unten, Laternen leuchten — auch abgestellt.
     ============================================================ */
  H.stelleAb = function (z, h) {
    if (!h.traegt) return false;
    const o = z.objektNach[h.traegt];
    // In die Mitte des Feldes, damit eine Platte sicher gedrückt ist
    const mx = Math.floor(h.x) + 0.5, my = Math.floor(h.y) + 0.5;
    const ok = H.frei(z.karte, mx, my);
    o.x = ok ? mx : h.x;
    o.y = ok ? my : h.y;
    o.traeger = null;
    h.traegt = null;
    H.melde(z, 'abgestellt', { id: o.id, held: h.id });
    return true;
  };

  /* ============================================================
     BENUTZEN — was passiert, wenn man etwas antippt?
     ============================================================ */
  function nein(text) { return { ok: false, fehler: text }; }
  const GUT = Object.freeze({ ok: true });

  function gibFundstueck(z, h, selten) {
    const weit = Math.max(H.geschaffteLevel(h.held), z.level.nr - 1);
    const passt = function (id) {
      const g = H.GEGENSTAENDE[id];
      return g.platz !== 'trank' && g.preis > 0 && g.ab <= weit && g.selten <= selten &&
             (!g.klasse || g.klasse === h.held.klasse) && !h.held.besitz[id];
    };
    const wahl = Object.keys(H.GEGENSTAENDE).filter(passt);
    if (wahl.length === 0) {
      // Hat schon alles? Dann gibt es Gold
      const gold = 40 * selten;
      H.gibGold(h.held, gold);
      h.goldSumme += gold;
      H.melde(z, 'fundstueck', { fuer: h.id, gold: gold });
      return;
    }
    // Lieber etwas Gutes: die seltensten zuerst, dazwischen entscheidet der Würfel
    const beste = Math.max.apply(null, wahl.map(function (id) { return H.GEGENSTAENDE[id].selten; }));
    const topf = H.wuerfel(z) < 0.65 ? wahl.filter(function (id) { return H.GEGENSTAENDE[id].selten === beste; }) : wahl;
    const id = topf[Math.floor(H.wuerfel(z) * topf.length)];
    H.gibGegenstand(h.held, id);
    h.gefunden.push(id);
    H.melde(z, 'fundstueck', { fuer: h.id, gegenstand: id });
  }

  const BENUTZE = {
    hebel: function (z, h, o) {
      const folge = z.folgenListe.find(function (f) { return f.indexOf(o.id) !== -1; });
      if (!folge) {
        if (o.an) return nein('Der Hebel ist schon umgelegt.');
        o.an = true;
        H.melde(z, 'hebel', { id: o.id });
        return GUT;
      }
      const k = folge.join();
      const n = z.folgen[k] || 0;
      if (n >= folge.length || o.an) return nein('Der Hebel ist schon umgelegt.');
      if (folge[n] === o.id) {
        o.an = true;
        z.folgen[k] = n + 1;
        H.melde(z, 'hebel', { id: o.id });
      } else {
        for (const id of folge) z.objektNach[id].an = false;
        z.folgen[k] = 0;
        H.melde(z, 'falsch', { id: o.id, x: o.x, y: o.y });
      }
      return GUT;
    },
    rune: function (z, h, o) {
      const fertig = z.level.ausloeser.some(function (a, i) {
        return z.ausgeloest[i] && (a.wenn || []).some(function (b) { return b.runen && H.hat(b.runen, o.id); });
      });
      if (fertig) return nein('Der Stein sitzt schon fest.');
      o.stand = (o.stand + 1) % o.daten.zeichen.length;
      H.melde(z, 'rune', { id: o.id });
      return GUT;
    },
    tragbar: function (z, h, o) {
      if (h.traegt === o.id) { H.stelleAb(z, h); return GUT; }
      if (o.traeger) return nein('Das trägt gerade jemand anderes.');
      if (h.traegt) H.stelleAb(z, h);
      o.traeger = h.id;
      h.traegt = o.id;
      H.melde(z, 'aufgehoben', { id: o.id, held: h.id });
      return GUT;
    },
    platte: function (z, h) {
      H.stelleAb(z, h);             // wer etwas trägt, stellt es genau hier ab
      return GUT;
    },
    truhe: function (z, h, o) {
      if (o.an) return nein('Die Truhe ist leer.');
      o.an = true;
      H.zaehle(z, 'truhe');
      H.melde(z, 'truhe', { id: o.id, x: o.x, y: o.y });
      const gold = Math.round((o.daten.gold || 20) * z.lohn);
      H.gibAllen(z, gold, 0);
      H.melde(z, 'gold', { x: o.x, y: o.y, wert: gold });
      for (const f of z.helden) if (f.da) gibFundstueck(z, f, o.daten.selten || 1);
      return GUT;
    },
    tor: function (z, h, o) {
      if (o.an) return GUT;
      const farbe = o.daten.schluessel;
      if (!farbe) return nein(o.daten.look === 'bruecke' ? 'Die Brücke ist eingezogen.' : 'Verschlossen. Hier muss es einen anderen Weg geben, es aufzumachen.');
      if (z.schluessel.indexOf(farbe) === -1) return nein('Dafür braucht ihr den passenden Schlüssel.');
      schalte(z, o.id, true);
      return GUT;
    },
    lift: function (z, h, o) {
      if (!o.an) return nein('Der Windlift steht still. Etwas muss ihn antreiben.');
      const ziel = z.objektNach[o.daten.ziel];
      H.melde(z, 'lift', { held: h.id, x: o.x, y: o.y, zx: ziel.x, zy: ziel.y });
      h.x = ziel.x; h.y = ziel.y;
      h.weg = [];
      return GUT;
    },
    feuer: function (z, h, o) {
      if (o.an) return nein('Das brennt schon.');
      o.an = true;
      H.zaehle(z, 'feuer');
      H.melde(z, 'feuer', { id: o.id, x: o.x, y: o.y });
      if (o.daten.wecke) H.weckeGruppe(z, o.daten.wecke);
      return GUT;
    },
    ableiter: function (z, h, o) {
      if (!z.wesen.some(function (w) { return w.schild && w.wach; })) return nein('Gerade ist kein Blitz in der Luft.');
      o.bis = z.zeit + ableiterDauer(z);
      o.an = true;
      H.melde(z, 'ableiter', { id: o.id, x: o.x, y: o.y });
      return GUT;
    },
    gefangener: function (z, h, o) {
      if (o.an) return GUT;
      o.an = true;
      H.zaehle(z, 'gerettet');
      H.melde(z, 'gerettet', { id: o.id, x: o.x, y: o.y });
      if (o.daten.text) H.melde(z, 'sage', { wer: o.daten.name || '', text: o.daten.text });
      return GUT;
    },
    tafel: function (z, h, o) {
      H.melde(z, 'tafel', { fuer: h.id, id: o.id });
      return GUT;
    },
    npc: function (z, h, o) {
      const i = H.npcText(z, o);
      if (i === -1) return GUT;
      const t = o.daten.texte[i];
      H.melde(z, 'sage', { wer: o.daten.name, text: t.text, npc: o.id });
      if (!o.gesagt[i]) {
        o.gesagt[i] = true;
        H.tue(z, t.dann);
      }
      return GUT;
    }
  };
  H.BENUTZBAR = Object.freeze(Object.keys(BENUTZE));

  /* Was würde diese Figur jetzt sagen? Der erste Text, dessen Bedingung stimmt. */
  H.npcText = function (z, o) {
    for (let i = 0; i < o.daten.texte.length; i++) if (H.stimmt(z, o.daten.texte[i].wenn)) return i;
    return -1;
  };
  /* Hat sie etwas Neues zu sagen? Dann schwebt ein »!« über ihr */
  H.npcHatNeues = function (z, o) {
    const i = H.npcText(z, o);
    return i !== -1 && !!o.daten.texte[i].dann && !o.gesagt[i];
  };

  H.reichweiteFuer = function (h, o) {
    if (o.art === 'platte') return 0.2;
    if (o.art === 'lift') return 0.7;
    if (o.art === 'tor') return 1.6;
    return HAND;
  };
  H.abstandZumObjekt = function (h, o) {
    if (o.art !== 'tor') return Math.hypot(o.x - h.x, o.y - h.y);
    return Math.min.apply(null, o.zellen.map(function (c) { return Math.hypot(c[0] + 0.5 - h.x, c[1] + 0.5 - h.y); }));
  };
  H.benutze = function (z, h, o) {
    return H.hat(BENUTZE, o.art) ? BENUTZE[o.art](z, h, o) : GUT;
  };

  /* ============================================================
     BLITZABLEITER — nur wenn alle zugleich leuchten, zerbricht der
     Schild. Allein bekommt man viel mehr Zeit als zu viert.
     ============================================================ */
  function ableiterDauer(z) { return [30, 30, 18, 14, 12][z.team] || 12; }
  H.loescheAbleiter = function (z) {
    for (const o of z.objekte) if (o.art === 'ableiter') { o.an = false; o.bis = 0; }
  };
  function rechneAbleiter(z) {
    let alle = 0, an = 0;
    for (const o of z.objekte) {
      if (o.art !== 'ableiter') continue;
      alle++;
      if (o.an && z.zeit >= o.bis) { o.an = false; H.melde(z, 'erlischt', { id: o.id }); }
      if (o.an) an++;
    }
    if (alle === 0 || an < alle) return;
    for (const w of z.wesen) {
      if (!w.schild || !w.wach) continue;
      w.schild = false;
      w.tut = null;
      w.weg = [];
      w.benommenBis = z.zeit + (H.WESEN[w.typ].benommen || 3);
      const strahlen = z.objekte.filter(function (o) { return o.art === 'ableiter'; }).map(function (o) { return [o.x, o.y]; });
      H.melde(z, 'schildbricht', { wesen: w.id, x: w.x, y: w.y, von: strahlen });
    }
    H.loescheAbleiter(z);
  }

  /* ============================================================
     VERTEIDIGEN — Wellen gegen etwas, das nicht kaputtgehen darf
     level.verteidigungen[id] = { herz, leben, pause, wellen: [[{typ, anzahl, von}]] }
     ============================================================ */
  function starteVerteidigung(z, id, welle, wartet) {
    const V = z.level.verteidigungen[id];
    const herz = z.objektNach[V.herz];
    herz.hpMax = Math.round(V.leben * (1 + 0.25 * (z.team - 1)));
    herz.hp = herz.hpMax;
    z.verteidigung = { id: id, welle: welle, ab: z.zeit + wartet, kommen: [], laeuft: false };
    H.melde(z, 'verteidigung', { id: id, wellen: V.wellen.length });
  }

  H.herzVon = function (z, id) {
    const V = z.level.verteidigungen && z.level.verteidigungen[id];
    const herz = V ? z.objektNach[V.herz] : null;
    return herz && herz.hp > 0 ? herz : null;
  };

  H.schadeHerz = function (z, o, menge) {
    if (!z.verteidigung || o.hp <= 0) return;
    o.hp = Math.max(0, o.hp - Math.max(1, Math.round(menge * z.schwer.schaden * z.wesenSchaden)));
    H.melde(z, 'herztreffer', { id: o.id, x: o.x, y: o.y });
    if (o.hp === 0) H.zurueckZumLager(z, 'herz');
  };

  function rechneVerteidigung(z) {
    const v = z.verteidigung;
    if (!v) return;
    const V = z.level.verteidigungen[v.id];
    if (!v.laeuft) {
      if (z.zeit < v.ab) return;
      v.laeuft = true;
      let warte = 0;
      for (const g of V.wellen[v.welle]) {
        const gross = H.WESEN[g.typ].gross;
        const n = gross ? g.anzahl : Math.round(g.anzahl * (H.TEAM_ANZAHL[z.team] || 1));
        for (let i = 0; i < n; i++) v.kommen.push({ typ: g.typ, von: g.von, um: z.zeit + 0.5 * i + warte });
        warte += 0.6;
      }
      v.welle++;
      H.melde(z, 'welle', { nr: v.welle, wellen: V.wellen.length });
    }
    v.kommen = v.kommen.filter(function (k) {
      if (z.zeit < k.um) return true;
      const q = z.objektNach[k.von];
      const w = H.neuesWesen(z, k.typ, q.x, q.y, 'welle:' + v.id, v.id);
      H.melde(z, 'erscheint', { x: q.x, y: q.y, typ: k.typ });
      H.wecke(z, w);
      return false;
    });
    if (v.kommen.length || z.wesen.some(function (w) { return w.gruppe === 'welle:' + v.id && w.hp > 0; })) return;
    if (v.welle >= V.wellen.length) {
      z.verteidigung = null;
      H.zaehle(z, 'verteidigt:' + v.id);
      H.melde(z, 'verteidigt', { id: v.id });
    } else {
      v.laeuft = false;
      v.ab = z.zeit + (V.pause || 6);
      H.melde(z, 'wellenpause', { naechste: v.welle + 1 });
    }
  }

  /* Alle k. o. oder das Herz verloren: zurück zum letzten Lagerfeuer.
     Was schon geschafft ist, bleibt geschafft. */
  H.zurueckZumLager = function (z, grund) {
    z.rueckschlaege++;
    z.alleKoSeit = null;
    H.melde(z, 'zurueck', { grund: grund });
    for (const h of z.helden) {
      H.stelleAb(z, h);
      h.ko = null;
      h.hp = h.hpMax;
      h.schild = 0;
      h.unverwundbarBis = z.zeit + 3;
      h.ziel = null;
      h.weg = [];
      h.pausen = h.pausen.map(function () { return 0; });
    }
    H.stelleAnsLager(z, z.helden);
    z.zonen = [];
    z.schuesse = [];
    const v = z.verteidigung;
    if (v) {
      // Dieselbe Welle noch einmal, mit frischem Herz und etwas Luft vorher
      z.wesen = z.wesen.filter(function (w) { return w.welle !== v.id; });
      starteVerteidigung(z, v.id, v.laeuft ? v.welle - 1 : v.welle, 10);
    }
    for (const w of z.wesen) {
      if (!w.wach) continue;
      const D = H.WESEN[w.typ];
      w.x = w.heimX; w.y = w.heimY;
      w.wach = false;
      w.heimweg = false;
      w.weg = [];
      w.tut = null;
      w.benommenBis = 0;
      w.hp = D.phasen ? Math.round(w.hpMax * D.phasen[w.phase].ab) : w.hpMax;
      if (D.phasen) w.schild = true;
    }
    H.loescheAbleiter(z);
  };

  /* ============================================================
     JEDER SCHRITT
     ============================================================ */
  function rechneBeute(z, dt) {
    for (const b of z.beute) {
      let h = null, weite = Infinity;
      for (const k of z.helden) {
        if (!H.wach(k)) continue;
        if (b.art === 'herz' && k.hp >= k.hpMax) continue;
        const d = Math.hypot(k.x - b.x, k.y - b.y);
        if (d < weite) { h = k; weite = d; }
      }
      const alt = z.zeit - b.seit > BEUTE_LIEGT;
      if (h && weite < MAGNET && weite > 0.3) {
        b.x += (h.x - b.x) / weite * 7 * dt;
        b.y += (h.y - b.y) / weite * 7 * dt;
      } else if ((h && weite <= 0.3) || (alt && b.art === 'gold')) {
        b.weg = true;
        if (b.art === 'gold') {
          H.gibAllen(z, b.wert, 0);
          H.melde(z, 'gold', { x: b.x, y: b.y, wert: b.wert });
        } else {
          H.heile(z, h, b.wert);
        }
      } else if (alt) {
        b.weg = true;
      }
    }
    z.beute = z.beute.filter(function (b) { return !b.weg; });
  }

  H.rechneRaetsel = function (z, dt) {
    for (const h of z.helden) {
      if (!h.traegt) continue;
      const o = z.objektNach[h.traegt];
      o.x = h.x; o.y = h.y;
    }
    for (const o of z.objekte) {
      if (o.art === 'platte') {
        const an = z.helden.some(function (h) { return h.da && Math.abs(h.x - o.x) < 0.6 && Math.abs(h.y - o.y) < 0.6; }) ||
                   z.objekte.some(function (k) { return k.art === 'tragbar' && k.daten.schwer && !k.traeger &&
                                                        Math.abs(k.x - o.x) < 0.6 && Math.abs(k.y - o.y) < 0.6; });
        if (an !== o.an) { o.an = an; H.melde(z, 'platte', { id: o.id, an: an }); }
      } else if (o.art === 'fund' || o.art === 'schluessel') {
        if (o.weg) continue;
        const wer = z.helden.find(function (h) { return H.wach(h) && Math.hypot(h.x - o.x, h.y - o.y) < AUFHEBEN; });
        if (!wer) continue;
        o.weg = true;
        if (o.art === 'schluessel') { z.schluessel.push(o.daten.farbe); H.melde(z, 'schluessel', { farbe: o.daten.farbe, held: wer.id }); }
        else { H.zaehle(z, 'fund:' + o.daten.was); H.melde(z, 'fund', { was: o.daten.was, held: wer.id, x: o.x, y: o.y }); }
      } else if (o.art === 'gebiet') {
        if (o.an || !z.helden.some(function (h) { return H.wach(h) && Math.hypot(h.x - o.x, h.y - o.y) < (o.daten.radius || 3); })) continue;
        o.an = true;
        H.zaehle(z, 'gebiet:' + o.id);
      } else if (o.art === 'lager') {
        if (z.lager === o.id || !z.helden.some(function (h) { return H.wach(h) && Math.hypot(h.x - o.x, h.y - o.y) < 2.6; })) continue;
        // Nur vorwärts: ein früheres Lager wird nicht wieder zum aktuellen
        if (o.an) continue;
        o.an = true;
        z.lager = o.id;
        H.melde(z, 'lager', { id: o.id, x: o.x, y: o.y });
        for (const h of z.helden) if (H.wach(h) && Math.hypot(h.x - o.x, h.y - o.y) < 6) H.heile(z, h, h.hpMax);
      }
    }
    rechneBeute(z, dt);
    rechneAbleiter(z);
    rechneVerteidigung(z);
    rechneAusloeser(z);
    rechneQuests(z);
  };

  function rechneAusloeser(z) {
    z.level.ausloeser.forEach(function (a, i) {
      if (a.waehrend) {
        const an = H.stimmt(z, a.wenn);
        for (const t of a.dann) if (t.oeffne && !z.objektNach[t.oeffne].fest) schalte(z, t.oeffne, an);
        return;
      }
      if (z.ausgeloest[i] || !H.stimmt(z, a.wenn)) return;
      z.ausgeloest[i] = true;
      H.tue(z, a.dann);
    });
  }

  function rechneQuests(z) {
    for (const q of z.level.quests) {
      if (z.quests[q.id] !== 'aktiv') continue;
      if (H.zaehlerStand(z, q.zaehlt) < q.anzahl) continue;
      z.quests[q.id] = 'fertig';
      z.punkte += q.punkte || 100;
      H.melde(z, 'questfertig', { id: q.id });
      if (q.lohn) H.gibAllen(z, (q.lohn.gold || 0) * z.lohn, (q.lohn.ep || 0) * z.lohn);
      H.tue(z, q.danach);
    }
  }
})(HIMMEL);
