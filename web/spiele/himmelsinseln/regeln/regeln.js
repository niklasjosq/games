/* ============================================================
   HIMMELSINSELN — ein Abenteuer von Anfang bis Ende.

   Dieselben Dateien rechnen allein im Browser und zu mehreren auf dem
   Heimserver. Jede Funktion bekommt den Spielstand »z« mitgegeben —
   hier oben liegt nichts, was sich während des Spiels ändert.

     neuesSpiel(level, spieler, seed, optionen) → z
         spieler: [{id, name, avatar, held}]   (1 bis 4)
         optionen: {schwierigkeit}
     befehl(z, spielerId, b)       → {ok} oder {ok:false, fehler}
     setzeDa(z, spielerId, da)     ein Kind ist weg oder wieder da
     rechne(z)                     → ein Zwanzigstel Sekunde weiter
     ansicht(z, mitHelden)         → was man zum Malen braucht
     nimmEreignisse(z)             → was seit dem letzten Mal passiert ist
     z.ergebnis                    → null, solange gespielt wird

   BEFEHLE (b.art):
     geh {x, y} · angriff {id} · benutze {id} · abstellen
     faehigkeit {nr, x, y} · trank · anlegen {id} · schenke {an}
     signal {zeichen} · ping {x, y}
   ============================================================ */

(function (H) {
  'use strict';

  const HILFE_DAUER = 3;            // so lange muss man bei jemandem stehen, um ihm aufzuhelfen
  const HILFE_NAEHE = 1.5;
  const RUHE = 5;                   // nach so vielen Sekunden ohne Treffer erholt man sich
  const JUBEL = 4;                  // nach dem Sieg noch kurz freuen
  const TRAGE_TEMPO = 0.78;
  const SCHLAF_WEITE = 15;          // so nah schickt der Server auch schlafende Wesen mit
  const PLAETZE = [[0, 0], [1, 0], [0, 1], [1, 1], [-1, 0], [0, -1], [-1, 1], [1, -1]];

  function auf2(n) { return Math.round(n * 100) / 100; }

  /* ============================================================
     ANFANGEN
     ============================================================ */
  H.neuesSpiel = function (level, spielerListe, seed, optionen) {
    const liste = (spielerListe || []).slice(0, H.MAX_SPIELER);
    if (liste.length === 0) throw new Error('Ohne Spieler geht es nicht.');
    const schwierigkeit = optionen && H.hat(H.SCHWIERIGKEITEN, optionen.schwierigkeit) ? optionen.schwierigkeit : 'normal';
    const karte = H.baueSperren(H.leseLevel(level));
    const stufe = (level.wesenStufe || 1) - 1;
    const z = {
      level: level,
      karte: karte,
      dunkel: !!level.dunkel,
      schwierigkeit: schwierigkeit,
      schwer: H.SCHWIERIGKEITEN[schwierigkeit],
      lohn: H.SCHWIERIGKEITEN[schwierigkeit].lohn,
      wesenLeben: 1 + 0.17 * stufe,
      wesenSchaden: 1 + 0.12 * stufe,
      team: liste.length,
      zufall: (seed >>> 0) || 1,
      zeit: 0,
      status: 'laeuft',                  // 'laeuft' | 'geschafft'
      ergebnis: null,
      naechsteId: 1,
      punkte: 0,
      besiegt: 0,
      rueckschlaege: 0, herzVerloren: 0,
      alleKoSeit: null,
      helden: [],
      wesen: [],
      wartende: [],                      // Wesen, die erst ein Auslöser ruft
      schuesse: [],
      zonen: [],
      begleiter: [],                     // Falken und Blitztürme
      strahlen: [],
      hatStrahlen: false,
      beute: [],
      objekte: karte.objekte,
      objektNach: null,
      licht: [],
      schluessel: [],
      zaehler: {},
      besiegtZaehler: {},
      folgen: {},
      folgenListe: [],
      ausgeloest: {},
      quests: {},
      lager: null,
      verteidigung: null,
      wegeFrei: 0,
      ereignisse: []
    };
    H.richteObjekteEin(z);
    z.hatStrahlen = z.objekte.some(function (o) { return o.art === 'strahler'; });
    for (const a of level.ausloeser) for (const b of a.wenn || []) if (b.folge) z.folgenListe.push(b.folge);
    for (const w of karte.wesen) {
      if (w.wartet) { z.wartende.push(w); continue; }
      const neu = H.neuesWesen(z, w.typ, w.x, w.y, w.gruppe);
      if (w.sicht) neu.sicht = w.sicht;       // manche dösen und merken einen erst spät
    }

    liste.forEach(function (s, i) {
      const held = H.sauberHeld(s.held);
      const werte = H.werte(held);
      z.helden.push({
        id: String(s.id), name: String(s.name || 'Gast'), avatar: String(s.avatar || '👤'), farbe: H.SPIELER_FARBEN[i],
        held: held, werte: werte, da: true,
        x: 0, y: 0, blickX: 0, blickY: 1, hp: werte.leben, hpMax: werte.leben, ko: null,
        ziel: null, weg: [], suchAb: 0, traegt: null,
        angriffAb: 0, schlagBis: 0, pausen: [0, 0], trankAb: 0, signalAb: 0,
        letzterTreffer: -99, unverwundbarBis: 0, schutzBis: 0, schutzWert: 1, schild: 0, schildBis: 0,
        mutBis: 0, mutWert: 1, tarnBis: 0, tarnWert: 1, kaltBis: 0, warm: 1,
        schadenSumme: 0, goldSumme: 0, koZahl: 0, gefunden: []
      });
    });
    const start = z.objekte.find(function (o) { return o.art === 'start'; });
    stelleUm(z, z.helden, start.x, start.y);
    for (const q of level.quests) if (q.start) z.quests[q.id] = 'aktiv';
    return z;
  };

  function stelleUm(z, helden, x, y) {
    let platz = 0;
    for (const h of helden) {
      while (platz < PLAETZE.length - 1 && !H.passt(z.karte, x + PLAETZE[platz][0], y + PLAETZE[platz][1])) platz++;
      const ok = H.passt(z.karte, x + PLAETZE[platz][0], y + PLAETZE[platz][1]);
      h.x = x + (ok ? PLAETZE[platz][0] : 0);
      h.y = y + (ok ? PLAETZE[platz][1] : 0);
      platz = Math.min(PLAETZE.length - 1, platz + 1);
    }
  }
  H.stelleAnsLager = function (z, helden) {
    const o = z.lager ? z.objektNach[z.lager] : z.objekte.find(function (a) { return a.art === 'start'; });
    stelleUm(z, helden, o.x, o.y + (z.lager ? 1 : 0));
  };

  /* ============================================================
     BEFEHLE
     ============================================================ */
  function nein(text) { return { ok: false, fehler: text }; }
  function zahl(n) { return typeof n === 'number' && Number.isFinite(n); }

  const BEFEHLE = {
    geh: function (z, h, b) {
      if (!zahl(b.x) || !zahl(b.y)) return nein('Wohin denn?');
      h.ziel = { art: 'punkt', x: b.x, y: b.y };
      h.weg = H.findeWeg(z.karte, h.x, h.y, b.x, b.y).punkte;
      return { ok: true };
    },
    angriff: function (z, h, b) {
      const w = H.nachId(z.wesen, b.id);
      if (!w) return nein('Das ist nicht mehr da.');
      if (h.traegt) H.stelleAb(z, h);           // mit vollen Händen kämpft es sich schlecht
      h.ziel = { art: 'wesen', id: w.id };
      h.weg = [];
      h.suchAb = 0;
      return { ok: true };
    },
    benutze: function (z, h, b) {
      const o = H.hat(z.objektNach, b.id) ? z.objektNach[b.id] : null;
      if (!o || H.BENUTZBAR.indexOf(o.art) === -1) return nein('Damit kann man nichts machen.');
      h.ziel = { art: 'objekt', id: o.id };
      h.weg = [];
      h.suchAb = 0;
      return { ok: true };
    },
    abstellen: function (z, h) {
      return H.stelleAb(z, h) ? { ok: true } : nein('Du trägst gerade nichts.');
    },
    faehigkeit: function (z, h, b) {
      const x = zahl(b.x) && zahl(b.y) ? b.x : null;
      return H.setzeFaehigkeitEin(z, h, b.nr === 1 ? 1 : 0, x, x === null ? null : b.y);
    },
    trank: function (z, h) {
      if (h.hp >= h.hpMax) return nein('Du hast doch alle Herzen.');
      if (z.zeit < h.trankAb) return nein('Einen Moment noch …');
      if (!H.verbrauche(h.held, 'heiltrank')) return nein('Du hast keinen Heiltrank mehr.');
      h.trankAb = z.zeit + H.TRANK_PAUSE;
      H.heile(z, h, h.hpMax * H.GEGENSTAENDE.heiltrank.heilt);
      H.melde(z, 'trank', { held: h.id, x: h.x, y: h.y });
      return { ok: true };
    },
    anlegen: function (z, h, b) {
      const antwort = H.anlegen(h.held, b.id);
      if (antwort.ok) H.rechneWerteNeu(h);
      return antwort;
    },
    schenke: function (z, h, b) {
      const f = H.nachId(z.helden, b.an);
      if (!f || f === h || !f.da) return nein('Wem denn?');
      if (!h.held.besitz.heiltrank) return nein('Du hast selbst keinen Heiltrank.');
      if (!H.gibGegenstand(f.held, 'heiltrank')) return nein(f.name + ' hat schon genug davon.');
      H.verbrauche(h.held, 'heiltrank');
      H.melde(z, 'geschenk', { von: h.id, fuer: f.id });
      return { ok: true };
    },
    signal: function (z, h, b) {
      if (H.SIGNALE.indexOf(b.zeichen) === -1) return nein('Dieses Zeichen gibt es nicht.');
      if (z.zeit < h.signalAb) return { ok: true };
      h.signalAb = z.zeit + 1;
      H.melde(z, 'signal', { held: h.id, zeichen: b.zeichen });
      return { ok: true };
    },
    ping: function (z, h, b) {
      if (!zahl(b.x) || !zahl(b.y)) return nein('Wohin denn?');
      if (z.zeit < h.signalAb) return { ok: true };
      h.signalAb = z.zeit + 1;
      H.melde(z, 'ping', { held: h.id, x: auf2(Math.min(z.karte.breite, Math.max(0, b.x))), y: auf2(Math.min(z.karte.hoehe, Math.max(0, b.y))) });
      return { ok: true };
    }
  };
  const IMMER = ['signal', 'ping', 'anlegen'];   // das geht auch, wenn man k. o. ist

  H.befehl = function (z, spielerId, b) {
    const h = H.nachId(z.helden, spielerId);
    if (!h || !b || typeof b !== 'object' || !H.hat(BEFEHLE, b.art)) return nein('Das habe ich nicht verstanden.');
    if (z.ergebnis) return nein('Das Abenteuer ist schon vorbei.');
    if (h.ko && IMMER.indexOf(b.art) === -1) return nein('Du bist k. o. — gleich hilft dir jemand auf.');
    return BEFEHLE[b.art](z, h, b);
  };

  H.setzeDa = function (z, spielerId, da) {
    const h = H.nachId(z.helden, spielerId);
    if (!h || h.da === da) return;
    if (!da) H.stelleAb(z, h);
    h.da = da;
    h.ziel = null;
    h.weg = [];
    z.team = Math.max(1, z.helden.filter(function (k) { return k.da; }).length);
    if (da) {
      // Wer wiederkommt, steht bei den anderen — nicht drei Inseln weiter hinten
      h.ko = null;
      h.hp = Math.max(h.hp, Math.round(h.hpMax * 0.6));
      h.unverwundbarBis = z.zeit + 3;
      if (z.lager) H.stelleAnsLager(z, [h]);
    }
  };

  /* ============================================================
     EIN SCHRITT
     ============================================================ */
  function heldSchritt(z, h, dt) {
    if (!h.da) return;
    if (h.ko) {
      let tempo = 0;
      for (const f of z.helden) {
        if (f !== h && H.wach(f) && H.abstand(f, h) <= HILFE_NAEHE) tempo += H.KLASSEN[f.held.klasse].hilft;
      }
      h.ko.hilfe = tempo > 0 ? h.ko.hilfe + tempo * dt / HILFE_DAUER : Math.max(0, h.ko.hilfe - dt / 6);
      if (h.ko.hilfe >= 1) H.hilfAuf(z, h, 0.5);
      return;
    }
    if (z.zeit - h.letzterTreffer > RUHE && h.hp < h.hpMax) h.hp = Math.min(h.hpMax, h.hp + h.hpMax * 0.045 * dt);

    if (H.heldKaempft(z, h)) { h.weg = []; return; }

    const ziel = h.ziel;
    if (ziel && ziel.art === 'wesen') {
      const w = H.nachId(z.wesen, ziel.id);
      if (w && z.zeit >= h.suchAb) {
        h.weg = H.findeWeg(z.karte, h.x, h.y, w.x, w.y).punkte;
        h.suchAb = z.zeit + 0.35;
      }
    } else if (ziel && ziel.art === 'objekt') {
      const o = z.objektNach[ziel.id];
      const naehe = H.reichweiteFuer(h, o);
      if (H.abstandZumObjekt(h, o) <= naehe) {
        h.ziel = null;
        h.weg = [];
        h.blickX = o.x - h.x; h.blickY = o.y - h.y;
        const antwort = H.benutze(z, h, o);
        if (!antwort.ok) H.melde(z, 'hinweis', { fuer: h.id, text: antwort.fehler });
        return;
      }
      if (z.zeit >= h.suchAb) {
        h.weg = H.findeWeg(z.karte, h.x, h.y, o.x, o.y).punkte;
        h.suchAb = z.zeit + 1;
        const ende = h.weg[h.weg.length - 1];
        if (!ende || H.abstandZumObjekt(ende, o) > naehe + 0.3) {
          H.melde(z, 'hinweis', { fuer: h.id, text: 'Da kommst du gerade nicht hin.' });
          h.ziel = ende ? { art: 'punkt', x: ende.x, y: ende.y } : null;
        }
      }
    }
    const tempo = h.werte.tempo * (h.traegt ? TRAGE_TEMPO : 1) * (z.zeit < h.kaltBis ? 0.65 : 1) *
                  (z.zeit < h.tarnBis ? 1.3 : z.zeit < h.mutBis ? 1.15 : 1);
    const angekommen = H.folgeWeg(z, h, tempo, dt);
    if (angekommen && h.ziel && h.ziel.art === 'punkt') h.ziel = null;
  }

  H.rechne = function (z) {
    if (z.ergebnis) return;
    const dt = H.SCHRITT;
    z.zeit += dt;
    if (z.status === 'geschafft') {
      for (const h of z.helden) H.folgeWeg(z, h, h.werte.tempo, dt);
      if (z.zeit >= z.jubelBis) z.ergebnis = baueErgebnis(z);
      return;
    }
    if (z.dunkel || z.level.kaelte) z.licht = H.lampen(z);
    for (const h of z.helden) heldSchritt(z, h, dt);
    H.rechneWesen(z, dt);
    if (z.begleiter.length) H.rechneBegleiter(z, dt);
    H.fliegeSchuesse(z, dt);
    H.rechneZonen(z);
    H.rechneRaetsel(z, dt);

    // Niemand mehr auf den Beinen? Kurz durchatmen, dann zurück zum Lagerfeuer
    const da = z.helden.filter(function (h) { return h.da; });
    if (da.length && da.every(function (h) { return h.ko; })) {
      if (z.alleKoSeit === null) z.alleKoSeit = z.zeit;
      else if (z.zeit - z.alleKoSeit >= 2.5) H.zurueckZumLager(z, 'ko');
    } else {
      z.alleKoSeit = null;
    }
  };

  /* ============================================================
     GESCHAFFT
     1 Stern: geschafft · +1: alle freiwilligen Aufgaben · +1: nie zurück zum Lager
     ============================================================ */
  H.levelGeschafft = function (z) {
    if (z.status !== 'laeuft') return;
    z.status = 'geschafft';
    z.jubelBis = z.zeit + JUBEL;
    z.verteidigung = null;
    z.zonen = [];
    z.schuesse = [];
    const freiwillig = z.level.quests.filter(function (q) { return q.freiwillig; });
    const alleFreiwilligen = freiwillig.every(function (q) { return z.quests[q.id] === 'fertig'; });
    z.sterne = 1 + (alleFreiwilligen ? 1 : 0) + (z.rueckschlaege === 0 ? 1 : 0);
    z.sterneFuer = { freiwillig: alleFreiwilligen, ohneRueckschlag: z.rueckschlaege === 0 };
    const zeitBonus = Math.max(0, Math.round(300 * (1 - z.zeit / (z.level.zielzeit || 900))));
    z.punkte = Math.max(0, Math.round((z.punkte + 200 * z.sterne + zeitBonus) * z.schwer.punkte));
    for (const h of z.helden) H.schliesseLevelAb(h.held, z.level.id, z.sterne, z.punkte);
    H.melde(z, 'geschafft', { sterne: z.sterne });
  };

  function baueErgebnis(z) {
    return {
      karte: z.level.id, gewonnen: true, punkte: z.punkte, sterne: z.sterne, sterneFuer: z.sterneFuer,
      schwierigkeit: z.schwierigkeit, zeit: Math.round(z.zeit), besiegt: z.besiegt, rueckschlaege: z.rueckschlaege,
      team: z.helden.map(function (h) {
        return { id: h.id, name: h.name, avatar: h.avatar, klasse: h.held.klasse, stufe: h.werte.stufe,
                 schaden: h.schadenSumme, gold: h.goldSumme, ko: h.koZahl, gefunden: h.gefunden.slice() };
      })
    };
  }

  /* ============================================================
     DIE ANSICHT — geht 20-mal pro Sekunde über das WLAN, deshalb kurze
     Namen und nur, was gerade zutrifft. Was im Level-Bild steht, wissen
     die Geräte schon; hier kommt nur, was sich geändert hat.
     ============================================================ */
  function objektStand(z, o) {
    switch (o.art) {
      case 'tragbar': return [auf2(o.x), auf2(o.y), o.traeger || 0];
      case 'rune': case 'spiegel': return o.stand || undefined;
      case 'hebel': return !o.an ? undefined : o.daten.dauer && o.bis > z.zeit ? Math.max(0.01, auf2((o.bis - z.zeit) / H.hebelDauer(z, o))) : 1;
      case 'folger': return [auf2(o.x), auf2(o.y), o.folgt || 0, o.an ? 1 : 0];
      case 'npc': return H.npcHatNeues(z, o) ? 1 : undefined;
      case 'ableiter': return o.an ? Math.max(0.01, auf2((o.bis - z.zeit) / 30)) : undefined;
      case 'herz': return z.verteidigung && z.level.verteidigungen[z.verteidigung.id].herz === o.id ? auf2(o.hp / o.hpMax) : undefined;
      case 'fund': case 'schluessel': return o.weg ? 1 : undefined;
      default: return o.an ? 1 : undefined;
    }
  }

  H.ansicht = function (z, mitHelden) {
    const o = {};
    for (const k of z.objekte) {
      const s = objektStand(z, k);
      if (s !== undefined) o[k.id] = s;
    }
    const q = {};
    for (const a of z.level.quests) {
      if (!z.quests[a.id]) continue;
      q[a.id] = z.quests[a.id] === 'fertig' ? a.anzahl : Math.min(a.anzahl - 1, H.zaehlerStand(z, a.zaehlt));
    }
    const bild = {
      zeit: auf2(z.zeit),
      status: z.status,
      punkte: z.punkte,
      lager: z.lager,
      schluessel: z.schluessel.slice(),
      helden: z.helden.map(function (h) {
        const v = { id: h.id, name: h.name, avatar: h.avatar, farbe: h.farbe, klasse: h.held.klasse, stufe: h.werte.stufe,
                    x: auf2(h.x), y: auf2(h.y), bx: auf2(h.blickX), by: auf2(h.blickY), hp: Math.ceil(h.hp), hpMax: h.hpMax, da: h.da,
                    pausen: h.pausen.map(function (p) { return Math.max(0, Math.round((p - z.zeit) * 10) / 10); }),
                    traenke: h.held.besitz.heiltrank || 0, gold: h.held.gold, ep: h.held.ep, nr: h.held.nr };
        if (h.ko) v.ko = Math.max(0.01, auf2(h.ko.hilfe));     // nie 0: »k. o.« soll man einfach abfragen können
        if (h.traegt) v.traegt = h.traegt;
        if (z.zeit < h.schlagBis) v.haut = 1;
        if (z.zeit < h.schutzBis) v.schutz = 1;
        if (h.schild > 0 && z.zeit < h.schildBis) v.schild = 1;
        if (z.zeit < h.mutBis) v.mut = 1;
        if (z.zeit < h.tarnBis) v.nebel = 1;
        if (z.zeit < h.kaltBis) v.kalt = 1;
        if (z.level.kaelte) v.warm = auf2(h.warm);
        if (h.ziel && h.ziel.art === 'wesen') v.zielt = h.ziel.id;
        if (mitHelden) v.held = h.held;
        return v;
      }),
      wesen: [],
      schuesse: z.schuesse.map(function (s) { return { id: s.id, art: s.art, x: auf2(s.x), y: auf2(s.y), zx: auf2(s.zx), zy: auf2(s.zy) }; }),
      zonen: z.zonen.map(function (s) {
        return { id: s.id, art: s.art, x: auf2(s.x), y: auf2(s.y), r: s.r, t: auf2((z.zeit - s.von) / (s.bis - s.von)) };
      }),
      begleiter: z.begleiter.map(function (b) {
        const v = { id: b.id, art: b.art, held: b.held, x: auf2(b.x), y: auf2(b.y), rest: auf2((b.bis - z.zeit) / (b.bis - b.seit)) };
        if (z.zeit < b.schlagBis) v.haut = 1;
        return v;
      }),
      beute: z.beute.map(function (b) { return { id: b.id, art: b.art, x: auf2(b.x), y: auf2(b.y) }; }),
      o: o,
      q: q,
      ergebnis: z.ergebnis
    };
    for (const w of z.wesen) {
      if (!w.wach && !z.helden.some(function (h) { return h.da && Math.abs(h.x - w.x) < SCHLAF_WEITE && Math.abs(h.y - w.y) < SCHLAF_WEITE; })) continue;
      const v = { id: w.id, typ: w.typ, x: auf2(w.x), y: auf2(w.y), bx: auf2(w.bx), by: auf2(w.by), hp: Math.max(1, Math.round(w.hp / w.hpMax * 100)) };
      if (!w.wach) v.schlaeft = 1;
      if (w.schild) v.schild = 1;
      if (z.zeit < w.benommenBis) v.benommen = 1;
      if (z.zeit < w.langsamBis) v.kalt = 1;
      if (z.zeit < w.offenBis) v.offen = 1;
      if (z.zeit < w.schlagBis) v.haut = 1;
      if (z.zeit < w.spottBis) v.spott = 1;
      if (z.zeit < w.weichBis) v.weich = 1;
      if (w.schmelz > 0) v.schmelz = 1;
      if (w.tut) v.tut = w.tut.art === 'zielt' ? ['zielt', auf2(w.tut.dx * w.tut.weite), auf2(w.tut.dy * w.tut.weite)] : [w.tut.art];
      bild.wesen.push(v);
    }
    if (z.verteidigung) {
      const v = z.verteidigung;
      bild.v = { id: v.id, welle: v.welle, wellen: z.level.verteidigungen[v.id].wellen.length,
                 pause: v.laeuft ? 0 : Math.max(0, Math.ceil(v.ab - z.zeit)) };
    }
    return bild;
  };

  H.nimmEreignisse = function (z) {
    const liste = z.ereignisse;
    z.ereignisse = [];
    return liste;
  };
})(HIMMEL);
