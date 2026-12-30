/* ============================================================
   HIMMELSINSELN — kämpfen, heilen, Fähigkeiten und die Wesen.

   Alles hier bekommt den Spielstand »z« mitgegeben und fragt nur nach
   Zahlen und Arten aus daten.js, nie nach Namen. Was passiert, wird
   als Ereignis gemeldet (H.melde) — die Seite malt und klingt dazu.
   ============================================================ */

(function (H) {
  'use strict';

  const WECK_KREIS = 8;             // wird ein Wesen wach, weckt es seine Gruppe in diesem Umkreis
  const LEINE = 17;                 // so weit läuft ein Wesen höchstens von zu Hause weg
  const WEGE_PRO_SCHRITT = 6;       // Wegsuchen sind teuer — höchstens so viele auf einmal
  const LAMPEN_LICHT = 4.6;         // so weit leuchten Laternen und Feuer

  function abstand(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  H.abstand = abstand;
  H.LAMPEN_LICHT = LAMPEN_LICHT;
  /* Diese Zonen sind von uns — da muss kein Held weglaufen */
  H.EIGENE_ZONEN = Object.freeze(['eis', 'kapsel']);

  H.melde = function (z, art, daten) {
    const e = daten || {};
    e.art = art;
    z.ereignisse.push(e);
  };

  function auf1(n) { return Math.round(n * 10) / 10; }

  /* Wer spielt gerade mit und steht auf den Beinen? */
  H.wach = function (h) { return h.da && !h.ko; };
  function nachId(liste, id) {
    for (const e of liste) if (e.id === id) return e;
    return null;
  }
  H.nachId = nachId;

  /* ---------- Licht (nur wichtig in dunklen Leveln) ---------- */
  H.lampen = function (z) {
    const liste = [];
    for (const o of z.objekte) {
      if ((o.art === 'tragbar' && o.daten.licht) || o.art === 'lampe' || (o.art === 'feuer' && o.an) || o.art === 'lager') {
        liste.push({ x: o.x, y: o.y, r: o.daten.licht || LAMPEN_LICHT });
      }
    }
    return liste;
  };
  function imLicht(z, w) {
    if (!z.dunkel) return true;
    for (const l of z.licht) if (Math.hypot(l.x - w.x, l.y - w.y) <= l.r) return true;
    return false;
  }

  /* ============================================================
     SCHADEN UND HEILUNG
     ============================================================ */

  function mut(z) { return Math.min(H.MUT_MAX, z.rueckschlaege); }

  /* So hart trifft ein Held gerade (das Mutlied macht alle stärker) */
  H.kraft = function (z, h) { return h.werte.schaden * (z.zeit < h.mutBis ? h.mutWert : 1); };
  /* Wer im Nebel verschwunden ist, den sehen die Wesen nicht */
  H.zuSehen = function (z, h) { return H.wach(h) && z.zeit >= h.tarnBis; };
  function fliegt(w) { return !!w.tut && w.tut.art === 'fliegt'; }

  /* Kurz außer Gefecht. Große Wesen schütteln das schneller ab. */
  H.betaeube = function (z, w, dauer) {
    if (w.hp <= 0 || w.schild || fliegt(w)) return;
    const gross = H.WESEN[w.typ].gross;
    w.benommenBis = Math.max(w.benommenBis, z.zeit + dauer * (gross ? 0.35 : 1));
    if (w.tut && !gross) w.tut = null;
    w.weg = [];
  };

  /* held darf null sein (z. B. Blitzableiter). opt.magie: geht durch Panzer */
  H.schadeWesen = function (z, w, menge, held, opt) {
    if (w.hp <= 0 || fliegt(w)) return;
    const D = H.WESEN[w.typ];
    if (w.schild) {
      H.melde(z, 'abgeprallt', { x: auf1(w.x), y: auf1(w.y), grund: 'schild' });
      return;
    }
    let faktor = 1, grund = null;
    const magie = !!(opt && opt.magie);
    if (D.nurImLicht && !imLicht(z, w)) { faktor *= D.nurImLicht; grund = 'dunkel'; }
    const verwundbar = z.zeit < w.benommenBis || z.zeit < w.offenBis || z.zeit < w.langsamBis;
    if (D.panzerVorn && !magie && !verwundbar && held) {
      const dx = held.x - w.x, dy = held.y - w.y, n = Math.hypot(dx, dy) || 1;
      if ((dx * w.bx + dy * w.by) / n > 0.1) { faktor *= D.panzerVorn; grund = 'panzer'; }
    }
    if (D.nurImStrahl && z.zeit >= w.weichBis) { faktor *= D.nurImStrahl; grund = 'rost'; }
    if (z.zeit < w.benommenBis) faktor *= D.faktor || (D.ansturm && D.ansturm.faktor) || 1.2;
    const wert = Math.max(1, Math.round(menge * faktor * (1 + H.MUT_WERT * mut(z))));
    w.hp -= wert;
    if (held) held.schadenSumme += wert;
    H.melde(z, 'treffer', { x: auf1(w.x), y: auf1(w.y), wert: wert, wesen: w.id, grund: grund });
    H.wecke(z, w);

    if (D.phasen) {
      // Ein Phasenwechsel fängt den Schaden ab: der Schild kommt zurück
      const naechste = D.phasen[w.phase + 1];
      if (naechste && w.hp <= w.hpMax * naechste.ab) {
        w.hp = Math.round(w.hpMax * naechste.ab);
        H.neuePhase(z, w, w.phase + 1);
        return;
      }
    }
    if (w.hp <= 0) besiegt(z, w);
  };

  H.neuePhase = function (z, w, nr) {
    w.phase = nr;
    w.schild = true;
    w.benommenBis = 0;
    H.melde(z, 'phase', { wesen: w.id, phase: nr, x: auf1(w.x), y: auf1(w.y) });
    H.loescheAbleiter(z);
    // Level können zu jeder Phase eine Gruppe rufen: gruppe »phase1«, »phase2« …
    H.weckeGruppe(z, 'phase' + nr);
  };

  function besiegt(z, w) {
    w.hp = 0;
    const D = H.WESEN[w.typ];
    z.punkte += D.punkte;
    z.besiegt++;
    H.melde(z, 'besiegt', { x: auf1(w.x), y: auf1(w.y), typ: w.typ });
    H.gibAllen(z, 0, D.ep * z.lohn);
    H.legeBeute(z, 'gold', w.x, w.y, Math.max(1, Math.round(D.gold * z.lohn)));
    if (!D.gross && H.wuerfel(z) < 0.12) H.legeBeute(z, 'herz', w.x, w.y, 25);
    if (D.gross) H.legeBeute(z, 'herz', w.x, w.y, 60);
    if (D.platzt) warnZone(z, w.x, w.y, D.platzt.radius, D.platzt.warnung, D.platzt.schaden, 'knall');
    if (D.teiltSich) {
      for (let i = 0; i < D.teiltSich.anzahl; i++) {
        const dx = (i - (D.teiltSich.anzahl - 1) / 2) * 0.7;
        const ok = H.passt(z.karte, w.x + dx, w.y);
        const kind = H.neuesWesen(z, D.teiltSich.typ, ok ? w.x + dx : w.x, w.y, w.gruppe, w.welle);
        kind.wach = true;
      }
    }
    if (z.besiegtZaehler[w.gruppe] === undefined) z.besiegtZaehler[w.gruppe] = 0;
    z.besiegtZaehler[w.gruppe]++;
  }

  /* kuehlt: so viele Sekunden läuft er danach langsamer */
  H.schadeHeld = function (z, h, menge, kuehlt) {
    if (!H.wach(h) || z.zeit < h.unverwundbarBis || z.status !== 'laeuft') return;
    let wert = menge * z.schwer.schaden * z.wesenSchaden * H.TEAM_SCHADEN[z.team] * (1 - H.MUT_WERT * mut(z)) * (1 - h.werte.ruestung);
    if (z.zeit < h.schutzBis) wert *= h.schutzWert;
    wert = Math.max(1, Math.round(wert));
    h.letzterTreffer = z.zeit;
    if (h.schild > 0 && z.zeit < h.schildBis) {
      const weg = Math.min(h.schild, wert);
      h.schild -= weg;
      wert -= weg;
      if (wert <= 0) { H.melde(z, 'abgeprallt', { x: auf1(h.x), y: auf1(h.y), grund: 'schutz' }); return; }
    }
    if (kuehlt) h.kaltBis = Math.max(h.kaltBis, z.zeit + kuehlt);
    h.hp -= wert;
    H.melde(z, 'autsch', { x: auf1(h.x), y: auf1(h.y), wert: wert, held: h.id });
    if (h.hp <= 0) {
      h.hp = 0;
      h.ko = { hilfe: 0 };
      h.koZahl++;
      h.ziel = null;
      h.weg = [];
      H.stelleAb(z, h);
      H.melde(z, 'ko', { held: h.id, x: auf1(h.x), y: auf1(h.y) });
    }
  };

  H.heile = function (z, h, menge) {
    if (h.ko || !h.da) return 0;
    const wert = Math.min(h.hpMax - h.hp, Math.round(menge));
    if (wert <= 0) return 0;
    h.hp += wert;
    // Kälte nimmt auch halbe Herzen — angezeigt werden nur ganze
    H.melde(z, 'heilung', { x: auf1(h.x), y: auf1(h.y), wert: Math.round(wert), held: h.id });
    return wert;
  };

  H.hilfAuf = function (z, h, anteil) {
    h.ko = null;
    h.hp = Math.max(1, Math.round(h.hpMax * anteil));
    h.unverwundbarBis = z.zeit + 2;
    H.melde(z, 'auf', { held: h.id, x: auf1(h.x), y: auf1(h.y) });
  };

  /* Gold und Erfahrung bekommt jeder, der da ist, in voller Höhe —
     mit Freunden zu spielen kostet nichts, und keiner muss streiten. */
  H.gibAllen = function (z, gold, ep) {
    for (const h of z.helden) {
      if (!h.da) continue;
      if (gold > 0) { H.gibGold(h.held, gold); h.goldSumme += Math.round(gold); }
      if (ep > 0 && H.gibEp(h.held, ep) > 0) {
        H.rechneWerteNeu(h);
        if (!h.ko) h.hp = h.hpMax;
        H.melde(z, 'stufe', { held: h.id, stufe: h.werte.stufe, x: auf1(h.x), y: auf1(h.y) });
      }
    }
  };

  H.rechneWerteNeu = function (h) {
    const anteil = h.hpMax ? h.hp / h.hpMax : 1;
    h.werte = H.werte(h.held);
    h.hpMax = h.werte.leben;
    h.hp = h.ko ? 0 : Math.max(1, Math.round(h.hpMax * anteil));
  };

  H.legeBeute = function (z, art, x, y, wert) {
    const dx = (H.wuerfel(z) - 0.5) * 0.8, dy = (H.wuerfel(z) - 0.5) * 0.8;
    const ok = H.passt(z.karte, x + dx, y + dy);
    z.beute.push({ id: z.naechsteId++, art: art, x: ok ? x + dx : x, y: ok ? y + dy : y, wert: wert, seit: z.zeit });
  };

  /* ============================================================
     DIE HELDEN KÄMPFEN
     ============================================================ */

  function kannTreffen(z, h, w, reichweite) {
    return w.hp > 0 && !fliegt(w) && abstand(h, w) <= reichweite + (H.WESEN[w.typ].gross ? 0.6 : 0) &&
           H.sichtFrei(z.karte, h.x, h.y, w.x, w.y);
  }

  H.naechstesWesen = function (z, x, y, radius, nurWache) {
    let bestes = null, weite = radius;
    for (const w of z.wesen) {
      if (w.hp <= 0 || fliegt(w) || (nurWache && !w.wach)) continue;
      const d = Math.hypot(w.x - x, w.y - y);
      if (d < weite && H.sichtFrei(z.karte, x, y, w.x, w.y)) { bestes = w; weite = d; }
    }
    return bestes;
  };

  /* Angreifen, wenn etwas in Reichweite ist. true = hat ein Ziel zum Stehenbleiben */
  H.heldKaempft = function (z, h) {
    if (h.traegt) return false;
    const A = H.KLASSEN[h.held.klasse].angriff;
    let w = null;
    if (h.ziel && h.ziel.art === 'wesen') {
      w = nachId(z.wesen, h.ziel.id);
      if (!w || w.hp <= 0) {
        // Weiter mit dem nächsten in der Nähe — sonst müssten Kinder dauernd tippen
        w = H.naechstesWesen(z, h.x, h.y, Math.max(4.5, A.reichweite), true);
        h.ziel = w ? { art: 'wesen', id: w.id } : null;
        h.weg = [];
      }
    } else if (!h.ziel && h.weg.length === 0) {
      w = H.naechstesWesen(z, h.x, h.y, A.reichweite + 0.3, true);   // im Stehen wehrt man sich von selbst
    }
    if (!w || !kannTreffen(z, h, w, A.reichweite)) return false;
    h.blickX = w.x - h.x;
    h.blickY = w.y - h.y;
    if (z.zeit < h.angriffAb) return true;
    h.angriffAb = z.zeit + A.takt;
    h.schlagBis = z.zeit + 0.25;
    let kraft = H.kraft(z, h);
    if (z.zeit < h.tarnBis) { kraft *= h.tarnWert; h.tarnBis = 0; H.melde(z, 'ausdemnebel', { held: h.id, x: auf1(w.x), y: auf1(w.y) }); }
    if (A.art === 'nah') {
      H.melde(z, 'hieb', { held: h.id, x: auf1(w.x), y: auf1(w.y) });
      H.schadeWesen(z, w, kraft, h, { magie: A.magie });
    } else {
      schiesse(z, h, w, kraft, A.geschoss, A.magie);
    }
    return true;
  };

  /* von: wo der Schuss losfliegt (sonst beim Helden) */
  function schiesse(z, h, w, schaden, art, magie, von) {
    const v = von || h;
    z.schuesse.push({ id: z.naechsteId++, art: art, x: v.x, y: v.y - 0.2, ziel: w.id, zx: w.x, zy: w.y,
                      schaden: schaden, held: h.id, magie: !!magie, tempo: 13 });
    H.melde(z, 'schuss', { geschoss: art, held: h.id });
  }

  H.fliegeSchuesse = function (z, dt) {
    for (const s of z.schuesse) {
      const w = nachId(z.wesen, s.ziel);
      if (w && w.hp > 0) { s.zx = w.x; s.zy = w.y; }
      const dx = s.zx - s.x, dy = s.zy - s.y, d = Math.hypot(dx, dy);
      const weit = s.tempo * dt;
      if (d <= weit + 0.15) {
        s.weg = true;
        if (w && w.hp > 0) H.schadeWesen(z, w, s.schaden, nachId(z.helden, s.held), { magie: s.magie });
      } else {
        s.x += dx / d * weit;
        s.y += dy / d * weit;
      }
    }
    z.schuesse = z.schuesse.filter(function (s) { return !s.weg; });
  };

  /* ============================================================
     FÄHIGKEITEN — eine Funktion pro »art«
     Gibt false zurück, wenn gerade nichts zu treffen ist (dann läuft
     auch keine Pause los).
     ============================================================ */
  function freunde(z, h, radius) {
    return z.helden.filter(function (f) { return f.da && abstand(f, h) <= radius; });
  }
  function wesenUm(z, x, y, radius) {
    return z.wesen.filter(function (w) { return w.hp > 0 && Math.hypot(w.x - x, w.y - y) <= radius; });
  }

  const ARTEN = {
    schutz: function (z, h, F, stark) {
      for (const f of freunde(z, h, F.radius)) {
        f.schutzBis = z.zeit + F.dauer * stark;
        f.schutzWert = F.wert;
      }
      return true;
    },
    spott: function (z, h, F, stark) {
      const nah = wesenUm(z, h.x, h.y, F.radius);
      if (nah.length === 0) return false;
      for (const w of nah) {
        H.wecke(z, w);
        w.spottVon = h.id;
        w.spottBis = z.zeit + F.dauer * stark;
        H.schadeWesen(z, w, H.kraft(z, h) * F.faktor * stark, h, { magie: true });
      }
      return true;
    },
    mehrfach: function (z, h, F, stark) {
      const nah = wesenUm(z, h.x, h.y, F.radius).filter(function (w) { return H.sichtFrei(z.karte, h.x, h.y, w.x, w.y); });
      if (nah.length === 0) return false;
      const lieber = h.ziel && h.ziel.art === 'wesen' ? h.ziel.id : null;
      nah.sort(function (a, b) { return (b.id === lieber) - (a.id === lieber) || abstand(a, h) - abstand(b, h); });
      for (let i = 0; i < F.anzahl; i++) schiesse(z, h, nah[i % nah.length], H.kraft(z, h) * F.faktor * stark, 'pfeil', false);
      return true;
    },
    sprung: function (z, h, F, stark, x, y) {
      let dx, dy;
      if (x !== null) { dx = x - h.x; dy = y - h.y; }
      else if (h.weg.length) { dx = h.weg[0].x - h.x; dy = h.weg[0].y - h.y; }
      else { dx = h.blickX; dy = h.blickY; }
      const n = Math.hypot(dx, dy);
      if (n < 0.05) return false;
      dx /= n; dy /= n;
      const weit = Math.min(F.weite * stark, x !== null ? Math.max(1, n) : F.weite * stark);
      // Nie über einen Abgrund oder durch ein Tor — so weit, wie man auch laufen könnte
      let gut = 0;
      for (let d = 0.2; d <= weit; d += 0.2) {
        if (!H.passt(z.karte, h.x + dx * d, h.y + dy * d)) break;
        gut = d;
      }
      if (gut < 0.4) return false;
      H.melde(z, 'sprung', { held: h.id, x: auf1(h.x), y: auf1(h.y), zx: auf1(h.x + dx * gut), zy: auf1(h.y + dy * gut) });
      h.x += dx * gut;
      h.y += dy * gut;
      h.weg = [];
      if (h.ziel && h.ziel.art === 'punkt') h.ziel = null;
      h.unverwundbarBis = z.zeit + F.dauer * stark;
      return true;
    },
    kette: function (z, h, F, stark) {
      const lieber = h.ziel && h.ziel.art === 'wesen' ? nachId(z.wesen, h.ziel.id) : null;
      let w = lieber && kannTreffen(z, h, lieber, F.radius) ? lieber : H.naechstesWesen(z, h.x, h.y, F.radius, false);
      if (!w) return false;
      const getroffen = [], punkte = [[auf1(h.x), auf1(h.y)]];
      let staerke = H.kraft(z, h) * F.faktor * stark;
      while (w && getroffen.length < F.anzahl) {
        getroffen.push(w.id);
        punkte.push([auf1(w.x), auf1(w.y)]);
        const wx = w.x, wy = w.y;
        H.schadeWesen(z, w, staerke, h, { magie: true });
        staerke *= 0.88;
        w = null;
        let weite = F.sprung;
        for (const a of z.wesen) {
          if (a.hp <= 0 || getroffen.indexOf(a.id) !== -1) continue;
          const d = Math.hypot(a.x - wx, a.y - wy);
          if (d < weite) { w = a; weite = d; }
        }
      }
      H.melde(z, 'kette', { punkte: punkte });
      return true;
    },
    wolke: function (z, h, F, stark, x, y) {
      let zx = x, zy = y;
      if (x === null) {
        const w = (h.ziel && h.ziel.art === 'wesen' && nachId(z.wesen, h.ziel.id)) || H.naechstesWesen(z, h.x, h.y, F.weite, false);
        if (!w) return false;
        zx = w.x; zy = w.y;
      }
      const d = Math.hypot(zx - h.x, zy - h.y);
      if (d > F.weite) { zx = h.x + (zx - h.x) / d * F.weite; zy = h.y + (zy - h.y) / d * F.weite; }
      z.zonen.push({ id: z.naechsteId++, art: 'eis', x: zx, y: zy, r: F.radius, von: z.zeit, bis: z.zeit + F.dauer * stark,
                     schaden: H.kraft(z, h) * F.faktor * stark, held: h.id, naechster: z.zeit });
      return true;
    },
    heilung: function (z, h, F, stark) {
      for (const f of freunde(z, h, F.radius)) H.heile(z, f, F.wert * h.werte.heilung * stark);
      return true;
    },
    aufhelfen: function (z, h, F, stark) {
      for (const f of freunde(z, h, F.radius)) {
        if (f.ko) H.hilfAuf(z, f, 0.6);
        f.schild = Math.round(F.wert * h.werte.heilung * stark);
        f.schildBis = z.zeit + F.dauer;
      }
      return true;
    },
    begleiter: function (z, h, F, stark) {
      // Immer nur einer: ein neuer Turm löst den alten ab
      z.begleiter = z.begleiter.filter(function (b) { return b.held !== h.id; });
      let x = h.x, y = h.y;
      if (H.HELFER[F.helfer].tempo === 0) {
        const n = Math.hypot(h.blickX, h.blickY) || 1, vx = h.x + h.blickX / n * 0.9, vy = h.y + h.blickY / n * 0.9;
        if (H.passt(z.karte, vx, vy)) { x = vx; y = vy; }
      }
      z.begleiter.push({ id: z.naechsteId++, art: F.helfer, x: x, y: y, held: h.id, faktor: F.faktor * stark, seit: z.zeit,
                         bis: z.zeit + F.dauer * stark, angriffAb: z.zeit + 0.4, schlagBis: 0 });
      return true;
    },
    sturz: function (z, h, F, stark) {
      const lieber = h.ziel && h.ziel.art === 'wesen' ? nachId(z.wesen, h.ziel.id) : null;
      const w = lieber && kannTreffen(z, h, lieber, F.radius) ? lieber : H.naechstesWesen(z, h.x, h.y, F.radius, false);
      if (!w) return false;
      H.melde(z, 'sturz', { x: auf1(w.x), y: auf1(w.y), held: h.id });
      H.schadeWesen(z, w, H.kraft(z, h) * F.faktor * stark, h, { magie: true });
      H.betaeube(z, w, F.dauer * stark);
      return true;
    },
    bombe: function (z, h, F, stark, x, y) {
      let zx = x, zy = y;
      if (x === null) {
        const w = (h.ziel && h.ziel.art === 'wesen' && nachId(z.wesen, h.ziel.id)) || H.naechstesWesen(z, h.x, h.y, F.weite, false);
        if (!w) return false;
        zx = w.x; zy = w.y;
      }
      const d = Math.hypot(zx - h.x, zy - h.y);
      if (d > F.weite) { zx = h.x + (zx - h.x) / d * F.weite; zy = h.y + (zy - h.y) / d * F.weite; }
      z.zonen.push({ id: z.naechsteId++, art: 'kapsel', x: zx, y: zy, r: F.radius, von: z.zeit, bis: z.zeit + F.dauer,
                     schaden: H.kraft(z, h) * F.faktor * stark, held: h.id, benommen: F.benommen * stark });
      return true;
    },
    wirbel: function (z, h, F, stark) {
      const nah = wesenUm(z, h.x, h.y, F.radius + 0.3).filter(function (w) { return H.sichtFrei(z.karte, h.x, h.y, w.x, w.y); });
      if (nah.length === 0) return false;
      for (const w of nah) {
        H.schadeWesen(z, w, H.kraft(z, h) * F.faktor * stark, h);
        if (w.hp <= 0 || H.WESEN[w.typ].gross || H.WESEN[w.typ].tempo === 0) continue;
        const d = abstand(h, w) || 1, nx = w.x + (w.x - h.x) / d * F.schub, ny = w.y + (w.y - h.y) / d * F.schub;
        if (H.geradeFrei(z.karte, w.x, w.y, nx, ny)) { w.x = nx; w.y = ny; }
      }
      return true;
    },
    tarnung: function (z, h, F, stark) {
      h.tarnBis = z.zeit + F.dauer * stark;
      h.tarnWert = F.faktor;
      return true;
    },
    staerke: function (z, h, F, stark) {
      for (const f of freunde(z, h, F.radius)) { f.mutBis = z.zeit + F.dauer * stark; f.mutWert = F.wert; }
      return true;
    },
    schlaf: function (z, h, F, stark) {
      const nah = wesenUm(z, h.x, h.y, F.radius);
      if (nah.length === 0) return false;
      for (const w of nah) { H.wecke(z, w); H.betaeube(z, w, F.dauer * stark); }
      return true;
    }
  };
  H.FAEHIGKEITS_ARTEN = Object.freeze(Object.keys(ARTEN));

  H.setzeFaehigkeitEin = function (z, h, nr, x, y) {
    const id = H.KLASSEN[h.held.klasse].faehigkeiten[nr];
    if (!id) return { ok: false, fehler: 'Diese Fähigkeit gibt es nicht.' };
    const F = H.FAEHIGKEITEN[id];
    if (h.werte.stufe < F.ab) return { ok: false, fehler: F.name + ' kannst du ab Stufe ' + F.ab + '.' };
    if (h.traegt) return { ok: false, fehler: 'Stell erst ab, was du trägst.' };
    if (z.zeit < h.pausen[nr]) return { ok: false, fehler: F.name + ' braucht noch einen Moment.' };
    const meister = h.werte.stufe >= H.MEISTER_AB;
    if (!ARTEN[F.art](z, h, F, meister ? H.MEISTER_FAKTOR : 1, x, y)) return { ok: false, fehler: 'Gerade ist nichts in der Nähe.' };
    h.pausen[nr] = z.zeit + F.pause * (meister ? H.MEISTER_PAUSE : 1);
    h.schlagBis = z.zeit + 0.4;
    H.melde(z, 'faehigkeit', { was: id, held: h.id, x: auf1(h.x), y: auf1(h.y), r: F.radius || 0 });
    return { ok: true };
  };

  /* ============================================================
     HELFER — der Falke fliegt hin und pickt, der Turm steht und schießt
     ============================================================ */
  H.rechneBegleiter = function (z, dt) {
    for (const b of z.begleiter) {
      const D = H.HELFER[b.art], h = nachId(z.helden, b.held);
      if (!h || !h.da || z.zeit >= b.bis) { b.weg = true; H.melde(z, 'helferweg', { x: auf1(b.x), y: auf1(b.y), was: b.art }); continue; }
      const w = H.naechstesWesen(z, b.x, b.y, D.sicht, true) || (D.tempo ? H.naechstesWesen(z, h.x, h.y, D.sicht, true) : null);
      const nah = w && abstand(b, w) <= D.reichweite + (H.WESEN[w.typ].gross ? 0.5 : 0);
      if (D.tempo && !nah) {
        // Ohne Ziel kreist er über seinem Kind
        const k = z.zeit * 1.6, zx = w ? w.x : h.x + Math.cos(k) * 1.3, zy = w ? w.y : h.y - 0.4 + Math.sin(k) * 0.9;
        const d = Math.hypot(zx - b.x, zy - b.y), weit = Math.min(d, D.tempo * dt);
        if (d > 0.01) { b.x += (zx - b.x) / d * weit; b.y += (zy - b.y) / d * weit; }
      }
      if (!nah || z.zeit < b.angriffAb) continue;
      b.angriffAb = z.zeit + D.takt;
      b.schlagBis = z.zeit + 0.25;
      const kraft = H.kraft(z, h) * b.faktor;
      if (D.geschoss) schiesse(z, h, w, kraft, D.geschoss, true, b);
      else { H.melde(z, 'pick', { x: auf1(w.x), y: auf1(w.y) }); H.schadeWesen(z, w, kraft, h, { magie: true }); }
    }
    z.begleiter = z.begleiter.filter(function (b) { return !b.weg; });
  };

  /* ============================================================
     ZONEN — Warnkreise (Hagel, Stampfer) und die Eiswolke
     Eine Warnzone schlägt genau einmal ein, wenn ihre Zeit um ist:
     wer dann noch drinsteht, bekommt etwas ab.
     ============================================================ */
  function warnZone(z, x, y, r, warnung, schaden, art, kuehlt) {
    z.zonen.push({ id: z.naechsteId++, art: art, x: x, y: y, r: r, von: z.zeit, bis: z.zeit + warnung, schaden: schaden, kuehlt: kuehlt || 0 });
  }

  H.rechneZonen = function (z) {
    for (const zone of z.zonen) {
      if (zone.art === 'eis') {
        for (const w of wesenUm(z, zone.x, zone.y, zone.r)) {
          w.langsamBis = Math.max(w.langsamBis, z.zeit + 0.4);
          if (z.zeit >= zone.naechster) H.schadeWesen(z, w, zone.schaden, nachId(z.helden, zone.held), { magie: true });
        }
        if (z.zeit >= zone.naechster) zone.naechster = z.zeit + 1;
      } else if (zone.art === 'kapsel') {
        if (z.zeit < zone.bis) continue;
        H.melde(z, 'einschlag', { x: auf1(zone.x), y: auf1(zone.y), r: zone.r, zone: 'kapsel' });
        for (const w of wesenUm(z, zone.x, zone.y, zone.r + 0.2)) {
          H.schadeWesen(z, w, zone.schaden, nachId(z.helden, zone.held), { magie: true });
          H.betaeube(z, w, zone.benommen);
        }
      } else if (z.zeit >= zone.bis) {
        H.melde(z, 'einschlag', { x: auf1(zone.x), y: auf1(zone.y), r: zone.r, zone: zone.art });
        for (const h of z.helden) if (Math.hypot(h.x - zone.x, h.y - zone.y) <= zone.r + 0.15) H.schadeHeld(z, h, zone.schaden, zone.kuehlt);
        for (const o of z.objekte) {
          if (o.art === 'herz' && o.hp > 0 && Math.hypot(o.x - zone.x, o.y - zone.y) <= zone.r + 0.6) H.schadeHerz(z, o, zone.schaden * 0.7);
        }
      }
    }
    z.zonen = z.zonen.filter(function (zone) { return z.zeit < zone.bis; });
  };

  /* ============================================================
     DIE WESEN
     ============================================================ */

  H.neuesWesen = function (z, typ, x, y, gruppe, welle) {
    const D = H.WESEN[typ];
    const hp = Math.round(D.leben * z.schwer.leben * z.wesenLeben * (H.TEAM_LEBEN[z.team] || 1));
    const w = {
      id: z.naechsteId++, typ: typ, gruppe: gruppe || 'lose', welle: welle || null,
      x: x, y: y, heimX: x, heimY: y, hp: hp, hpMax: hp, wach: false, sicht: D.sicht,
      bx: 0, by: 1,                    // wohin es schaut
      weg: [], wegAb: 0, angriffAb: 0, stossAb: 0, hagelAb: 0,
      benommenBis: 0, langsamBis: 0, offenBis: 0, schlagBis: 0,
      spottVon: null, spottBis: 0, heimweg: false, tut: null, weichBis: 0, rufAb: 0, flugAb: 0, schmelz: 0
    };
    if (D.phasen) { w.phase = 0; w.schild = true; }
    z.wesen.push(w);
    return w;
  };

  H.wecke = function (z, w) {
    if (w.wach) return;
    w.wach = true;
    w.heimweg = false;
    const D = H.WESEN[w.typ];
    if (D.stoss) w.stossAb = z.zeit + D.stoss.alle * 0.6;
    if (D.ansturm) w.stossAb = z.zeit + 1.5;
    if (D.hagel) w.hagelAb = z.zeit + 2;
    if (D.atem) w.hagelAb = z.zeit + 2.5;
    if (D.ruft) w.rufAb = z.zeit + D.ruft.alle * 0.7;
    if (D.flug) w.flugAb = z.zeit + D.flug.alle * 0.6;
    H.melde(z, 'wach', { wesen: w.id, typ: w.typ, x: auf1(w.x), y: auf1(w.y) });
    for (const a of z.wesen) {
      if (!a.wach && a.hp > 0 && a.gruppe === w.gruppe && abstand(a, w) <= WECK_KREIS) H.wecke(z, a);
    }
  };

  /* Wartende Wesen einer Gruppe erscheinen lassen (aus einem Auslöser) */
  H.weckeGruppe = function (z, gruppe) {
    let n = 0;
    z.wartende = z.wartende.filter(function (e) {
      if (e.gruppe !== gruppe) return true;
      const w = H.neuesWesen(z, e.typ, e.x, e.y, gruppe);
      H.melde(z, 'erscheint', { x: e.x, y: e.y, typ: e.typ });
      H.wecke(z, w);
      n++;
      return false;
    });
    return n;
  };

  /* Wen will dieses Wesen? Verspottet → den Spötter. In einer Welle → das
     Herz, außer ein Held steht ganz nah. Sonst → den nächsten Helden. */
  function suchZiel(z, w) {
    if (z.zeit < w.spottBis) {
      const h = nachId(z.helden, w.spottVon);
      if (h && H.zuSehen(z, h)) return h;
    }
    let ziel = null, weite = Infinity;
    for (const h of z.helden) {
      if (!H.zuSehen(z, h)) continue;
      const d = abstand(h, w);
      if (d < weite) { ziel = h; weite = d; }
    }
    if (w.welle) {
      const herz = H.herzVon(z, w.welle);
      if (herz && (!ziel || weite > 2.6)) return herz;
    }
    return ziel;
  }

  function schaueZu(w, ziel) {
    const dx = ziel.x - w.x, dy = ziel.y - w.y, n = Math.hypot(dx, dy);
    if (n > 0.01) { w.bx = dx / n; w.by = dy / n; }
  }

  /* Auf ein Ziel zulaufen — geradeaus, wenn es geht, sonst mit Wegsuche */
  function laufeZu(z, w, x, y, tempo, dt) {
    if (z.zeit >= w.wegAb || (w.weg.length === 0 && Math.hypot(x - w.x, y - w.y) > 0.4)) {
      if (H.geradeFrei(z.karte, w.x, w.y, x, y)) {
        w.weg = [{ x: x, y: y }];
        w.wegAb = z.zeit + 0.25;
      } else if (z.wegeFrei > 0 && z.zeit >= w.wegAb) {
        z.wegeFrei--;
        w.weg = H.findeWeg(z.karte, w.x, w.y, x, y).punkte;
        w.wegAb = z.zeit + 0.7 + H.wuerfel(z) * 0.3;
      }
    }
    H.folgeWeg(z, w, tempo, dt);
  }

  /* Einen Weg entlanglaufen (Helden und Wesen). true = angekommen */
  H.folgeWeg = function (z, e, tempo, dt) {
    let rest = tempo * dt;
    while (rest > 0 && e.weg.length) {
      const p = e.weg[0];
      if (!H.frei(z.karte, p.x, p.y)) { e.weg = []; break; }     // inzwischen ist da ein Tor zu
      const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy);
      if (d <= rest) {
        e.x = p.x; e.y = p.y;
        rest -= d;
        e.weg.shift();
      } else {
        e.x += dx / d * rest;
        e.y += dy / d * rest;
        rest = 0;
      }
      if (d > 0.01) {
        if (e.bx !== undefined) { e.bx = dx / d; e.by = dy / d; }
        else { e.blickX = dx / d; e.blickY = dy / d; }
      }
    }
    return e.weg.length === 0;
  };

  function hau(z, w, ziel, D) {
    w.angriffAb = z.zeit + D.takt;
    w.schlagBis = z.zeit + 0.3;
    if (D.offenNachSchlag) w.offenBis = z.zeit + D.offenNachSchlag;
    H.melde(z, 'biss', { x: auf1(ziel.x), y: auf1(ziel.y), typ: w.typ });
    if (ziel.art === 'herz') H.schadeHerz(z, ziel, D.schaden);
    else H.schadeHeld(z, ziel, D.schaden, D.kuehlt);
  }

  /* Verstärkung holen — aber nie mehr als »hoechstens« gleichzeitig */
  function rufe(z, w, D) {
    if (!D.ruft || z.zeit < w.rufAb) return;
    w.rufAb = z.zeit + D.ruft.alle;
    const gruppe = 'gerufen:' + w.id;
    const da = z.wesen.filter(function (a) { return a.hp > 0 && a.gruppe === gruppe; }).length;
    const n = Math.min(D.ruft.hoechstens - da, Math.round(D.ruft.anzahl * (H.TEAM_ANZAHL[z.team] || 1)));
    for (let i = 0; i < n; i++) {
      const wi = H.wuerfel(z) * 6.28;
      let x = w.x, y = w.y;
      for (const weit of [2.4, 1.7, 1.1]) if (H.passt(z.karte, w.x + Math.cos(wi) * weit, w.y + Math.sin(wi) * weit)) { x = w.x + Math.cos(wi) * weit; y = w.y + Math.sin(wi) * weit; break; }
      const neu = H.neuesWesen(z, D.ruft.typ, x, y, gruppe);
      H.melde(z, 'erscheint', { x: auf1(x), y: auf1(y), typ: D.ruft.typ });
      H.wecke(z, neu);
    }
    if (n > 0) H.melde(z, 'ruft', { x: auf1(w.x), y: auf1(w.y) });
  }

  /* Ein Kreis um sich herum, dann BUMM (Böenriese, Sturmfürst) */
  function stampfe(z, w, D) {
    if (!D.stoss || z.zeit < w.stossAb) return false;
    const nah = z.helden.some(function (h) { return H.wach(h) && abstand(h, w) <= D.stoss.radius + 0.5; });
    if (!nah) return false;
    w.stossAb = z.zeit + D.stoss.alle;
    w.tut = { art: 'stampft', bis: z.zeit + D.stoss.warnung };
    warnZone(z, w.x, w.y, D.stoss.radius, D.stoss.warnung, D.stoss.schaden, 'stoss');
    H.melde(z, 'stampft', { x: auf1(w.x), y: auf1(w.y) });
    return true;
  }

  const VERHALTEN = {
    nah: function (z, w, D, ziel, tempo, dt) {
      rufe(z, w, D);
      if (stampfe(z, w, D)) return;
      const reichweite = D.reichweite + (ziel.art === 'herz' ? 0.6 : 0);
      if (abstand(w, ziel) <= reichweite) {
        w.weg = [];
        if (z.zeit >= w.angriffAb) { schaueZu(w, ziel); hau(z, w, ziel, D); }
        else if (z.zeit >= w.offenBis) schaueZu(w, ziel);
      } else if (z.zeit >= w.offenBis) {
        laufeZu(z, w, ziel.x, ziel.y, tempo, dt);
      }
    },
    werfer: function (z, w, D, ziel, tempo, dt) {
      const d = abstand(w, ziel);
      const sieht = d <= D.reichweite && H.sichtFrei(z.karte, w.x, w.y, ziel.x, ziel.y);
      if (sieht && z.zeit >= w.angriffAb) {
        schaueZu(w, ziel);
        w.angriffAb = z.zeit + D.takt;
        w.schlagBis = z.zeit + 0.4;
        w.weg = [];
        warnZone(z, ziel.x, ziel.y, D.wurf.radius, D.wurf.warnung, D.schaden, D.wurf.art || 'hagel', D.kuehlt);
        H.melde(z, 'wurf', { x: auf1(w.x), y: auf1(w.y), zx: auf1(ziel.x), zy: auf1(ziel.y), dauer: D.wurf.warnung });
      } else if (!sieht) {
        laufeZu(z, w, ziel.x, ziel.y, tempo, dt);
      } else if (d < D.abstand - 0.8 && ziel.art !== 'herz') {
        // Zu nah! Ein Stück zurück, wenn da Platz ist
        const nx = w.x + (w.x - ziel.x) / (d || 1) * tempo * dt, ny = w.y + (w.y - ziel.y) / (d || 1) * tempo * dt;
        if (H.passt(z.karte, nx, ny)) { w.x = nx; w.y = ny; }
        schaueZu(w, ziel);
      } else {
        w.weg = [];
        schaueZu(w, ziel);
      }
    },
    ansturm: function (z, w, D, ziel, tempo, dt) {
      const A = D.ansturm;
      if (w.tut && w.tut.art === 'zielt') {
        if (z.zeit >= w.tut.bis) {
          w.tut = { art: 'rennt', dx: w.tut.dx, dy: w.tut.dy, rest: A.weite, getroffen: [] };
          H.melde(z, 'ansturm', { x: auf1(w.x), y: auf1(w.y) });
        }
        return;
      }
      if (w.tut && w.tut.art === 'rennt') {
        const weit = A.tempo * dt;
        const nx = w.x + w.tut.dx * weit, ny = w.y + w.tut.dy * weit;
        if (!H.passt(z.karte, nx, ny)) {
          w.tut = null;
          w.benommenBis = z.zeit + A.benommen;
          w.stossAb = z.zeit + A.alle + A.benommen;
          H.melde(z, 'prallt', { x: auf1(w.x), y: auf1(w.y), wesen: w.id });
          return;
        }
        w.x = nx; w.y = ny;
        for (const h of z.helden) {
          if (w.tut.getroffen.indexOf(h.id) === -1 && abstand(h, w) < 1.1) {
            w.tut.getroffen.push(h.id);
            H.schadeHeld(z, h, A.schaden);
          }
        }
        w.tut.rest -= weit;
        if (w.tut.rest <= 0) { w.tut = null; w.stossAb = z.zeit + A.alle; }
        return;
      }
      const d = abstand(w, ziel);
      if (z.zeit >= w.stossAb && ziel.art !== 'herz' && d < 8.5 && d > 1.5 && H.sichtFrei(z.karte, w.x, w.y, ziel.x, ziel.y)) {
        schaueZu(w, ziel);
        w.weg = [];
        w.tut = { art: 'zielt', bis: z.zeit + A.warnung, dx: w.bx, dy: w.by, weite: A.weite };
        H.melde(z, 'zielt', { x: auf1(w.x), y: auf1(w.y) });
        return;
      }
      VERHALTEN.nah(z, w, D, ziel, tempo, dt);
    },
    fuerst: function (z, w, D, ziel, tempo, dt) {
      // Hagel auf mehrere Helden gleichzeitig — mit Schild öfter
      if (z.zeit >= w.hagelAb) {
        w.hagelAb = z.zeit + D.hagel.alle * (w.schild ? 1 : 1.5);
        w.schlagBis = z.zeit + 0.5;
        const wache = z.helden.filter(H.wach);
        for (let i = 0; i < D.hagel.anzahl + w.phase; i++) {
          const h = wache[i % wache.length];
          const streu = i < wache.length ? 0 : 2.2;
          const x = h.x + (H.wuerfel(z) - 0.5) * 2 * streu, y = h.y + (H.wuerfel(z) - 0.5) * 2 * streu;
          warnZone(z, x, y, D.hagel.radius, D.hagel.warnung, D.hagel.schaden, 'blitz');
        }
      }
      if (w.schild) {
        // Unter dem Schild bleibt er in seiner Mitte und wartet ab
        if (Math.hypot(w.heimX - w.x, w.heimY - w.y) > 0.5) laufeZu(z, w, w.heimX, w.heimY, tempo * 1.4, dt);
        else { schaueZu(w, ziel); stampfe(z, w, D); }
        return;
      }
      VERHALTEN.nah(z, w, D, ziel, tempo, dt);
    },
    drache: function (z, w, D, ziel, tempo, dt) {
      if (z.zeit >= w.flugAb) {          // auf und davon — er landet dort, wo jemand steht
        w.flugAb = z.zeit + D.flug.alle;
        w.weg = [];
        w.tut = { art: 'fliegt', bis: z.zeit + D.flug.dauer, zx: ziel.x, zy: ziel.y, landet: false };
        H.melde(z, 'fliegtauf', { x: auf1(w.x), y: auf1(w.y) });
        return;
      }
      if (z.zeit >= w.hagelAb && abstand(w, ziel) < 8) {
        // Der Atem: ein Streifen aus Kreisen, der nach vorn breiter wird
        w.hagelAb = z.zeit + D.atem.alle * (w.schild ? 1 : 1.3);
        schaueZu(w, ziel);
        w.weg = [];
        w.schlagBis = z.zeit + D.atem.warnung + 0.3;
        [[1.7, 0.9], [3.2, 1.15], [4.9, 1.4], [6.8, 1.65]].forEach(function (k, i) {
          warnZone(z, w.x + w.bx * k[0], w.y + w.by * k[0], k[1], D.atem.warnung + i * 0.12, D.atem.schaden, 'frost', D.kuehlt);
        });
        w.tut = { art: 'atmet', bis: z.zeit + D.atem.warnung + 0.4 };
        H.melde(z, 'atmet', { x: auf1(w.x), y: auf1(w.y) });
        return;
      }
      if (w.schild && Math.hypot(w.heimX - w.x, w.heimY - w.y) > 6) { laufeZu(z, w, w.heimX, w.heimY, tempo, dt); return; }
      VERHALTEN.nah(z, w, D, ziel, tempo, dt);
    }
  };

  /* In der Luft: erst schweben, dann fallen — mit großem Warnkreis darunter */
  function fliegeWeiter(z, w, D, dt) {
    const T = w.tut, F = D.flug;
    if (!T.landet) {
      const wer = z.helden.filter(function (h) { return H.zuSehen(z, h); });
      let ziel = null, weite = Infinity;
      for (const h of wer) { const d = Math.hypot(h.x - w.heimX, h.y - w.heimY); if (d < weite) { ziel = h; weite = d; } }
      if (ziel && weite < 13 && H.passt(z.karte, ziel.x, ziel.y)) { T.zx = ziel.x; T.zy = ziel.y; }
      if (z.zeit >= T.bis - F.warnung) {
        T.landet = true;
        warnZone(z, T.zx, T.zy, F.radius, F.warnung, F.schaden, 'stoss', D.kuehlt);
      }
    }
    const d = Math.hypot(T.zx - w.x, T.zy - w.y), weit = Math.min(d, 7 * dt);
    if (d > 0.05) { w.x += (T.zx - w.x) / d * weit; w.y += (T.zy - w.y) / d * weit; }
    if (z.zeit < T.bis) return;
    if (!H.passt(z.karte, w.x, w.y)) { w.x = T.zx; w.y = T.zy; }
    w.tut = null;
    w.stossAb = z.zeit + 2;
    H.melde(z, 'landet', { x: auf1(w.x), y: auf1(w.y) });
  }

  /* Glut in der Nähe schmilzt die Eiskette. Danach ist die Glut verbraucht
     und liegt wieder dort, wo sie herkam. */
  function schmelze(z, w, D, dt) {
    if (!D.schmilzt || !w.schild || fliegt(w)) return;
    const glut = z.objekte.find(function (o) { return o.art === 'tragbar' && o.daten.licht && Math.hypot(o.x - w.x, o.y - w.y) <= D.schmilzt.radius; });
    w.schmelz = glut ? w.schmelz + dt : Math.max(0, w.schmelz - dt);
    if (w.schmelz < D.schmilzt.dauer) return;
    w.schmelz = 0;
    H.brichSchild(z, w, [[glut.x, glut.y]]);
    if (glut.traeger) { const h = nachId(z.helden, glut.traeger); if (h) h.traegt = null; glut.traeger = null; }
    glut.x = glut.heimX; glut.y = glut.heimY;
    H.melde(z, 'verglueht', { id: glut.id, x: glut.x, y: glut.y });
  }

  H.brichSchild = function (z, w, von) {
    w.schild = false;
    w.tut = null;
    w.weg = [];
    w.benommenBis = z.zeit + (H.WESEN[w.typ].benommen || 3);
    H.melde(z, 'schildbricht', { wesen: w.id, x: w.x, y: w.y, von: von });
  };
  H.VERHALTEN = Object.freeze(Object.keys(VERHALTEN));

  H.rechneWesen = function (z, dt) {
    z.wegeFrei = WEGE_PRO_SCHRITT;
    const jemandDa = z.helden.some(H.wach);
    for (const w of z.wesen.slice()) {
      if (w.hp <= 0) continue;
      const D = H.WESEN[w.typ];
      if (!w.wach) {
        for (const h of z.helden) {
          if (H.zuSehen(z, h) && abstand(h, w) <= w.sicht && H.sichtFrei(z.karte, w.x, w.y, h.x, h.y)) { H.wecke(z, w); break; }
        }
        if (!w.wach) continue;
      }
      const tempo = D.tempo * (z.zeit < w.langsamBis ? 0.4 : 1);
      if (w.heimweg) {
        w.hp = Math.min(w.hpMax, w.hp + w.hpMax * 0.2 * dt);
        laufeZu(z, w, w.heimX, w.heimY, D.tempo * 1.6, dt);
        if (Math.hypot(w.heimX - w.x, w.heimY - w.y) < 0.6) { w.heimweg = false; w.wach = false; w.weg = []; }
        continue;
      }
      if (D.nurImStrahl && H.imStrahl(z, w.x, w.y, 0.9)) {
        if (z.zeit >= w.weichBis) H.melde(z, 'weich', { wesen: w.id, x: auf1(w.x), y: auf1(w.y) });
        w.weichBis = z.zeit + D.weich;
      }
      if (fliegt(w)) { fliegeWeiter(z, w, D, dt); continue; }
      schmelze(z, w, D, dt);
      if (z.zeit < w.benommenBis || !jemandDa) continue;
      if (w.tut && (w.tut.art === 'stampft' || w.tut.art === 'atmet')) {
        if (z.zeit >= w.tut.bis) w.tut = null;
        continue;
      }
      const ziel = suchZiel(z, w);
      if (!ziel) continue;
      // Zu weit weg von zu Hause? Dann reicht es ihm. (Wellen geben nicht auf.)
      if (!w.welle && Math.hypot(w.heimX - w.x, w.heimY - w.y) > LEINE && abstand(w, ziel) > 5) {
        w.heimweg = true;
        w.weg = [];
        continue;
      }
      VERHALTEN[D.verhalten](z, w, D, ziel, tempo, dt);
    }

    // Nicht alle auf einem Fleck: wache Wesen schieben sich ein wenig auseinander
    const wache = z.wesen.filter(function (w) { return w.hp > 0 && w.wach; });
    for (let i = 0; i < wache.length; i++) {
      for (let j = i + 1; j < wache.length; j++) {
        const a = wache[i], b = wache[j];
        const platz = (H.WESEN[a.typ].gross ? 0.55 : 0.32) + (H.WESEN[b.typ].gross ? 0.55 : 0.32);
        const dx = b.x - a.x, dy = b.y - a.y;
        if (Math.abs(dx) >= platz || Math.abs(dy) >= platz) continue;
        const d = Math.hypot(dx, dy);
        if (d >= platz) continue;
        const schub = (platz - d) * 0.25;
        const nx = d > 0.01 ? dx / d : 1, ny = d > 0.01 ? dy / d : 0;
        if (H.passt(z.karte, a.x - nx * schub, a.y - ny * schub)) { a.x -= nx * schub; a.y -= ny * schub; }
        if (H.passt(z.karte, b.x + nx * schub, b.y + ny * schub)) { b.x += nx * schub; b.y += ny * schub; }
      }
    }
    z.wesen = z.wesen.filter(function (w) { return w.hp > 0; });
  };
})(HIMMEL);
