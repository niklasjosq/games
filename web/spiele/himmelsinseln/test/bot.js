/* ============================================================
   DIE BOTS — sie spielen jedes Level von allein durch.

   Sie kennen kein Level mit Namen, sondern schauen nur, was es gibt:
   Truhen öffnen, Leute ansprechen, Hebel umlegen, Kisten auf Platten
   stellen, Feuer anzünden, kämpfen. Baut jemand ein neues Level, können
   sie es deshalb sofort ausprobieren.

   koennen (0 bis 1): wie oft sie einem Warnkreis ausweichen.
   ============================================================ */

function neueBande(H, z, optionen) {
  const o = Object.assign({ koennen: 0.6, traenke: true, faehigkeiten: true }, optionen);
  const gemerkt = { ausweichen: {}, wuerfel: 12345, aufgabe: {} };
  const zufall = () => { gemerkt.wuerfel = (gemerkt.wuerfel * 1103515245 + 12345) & 0x7fffffff; return gemerkt.wuerfel / 0x7fffffff; };
  const weit = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const sag = (h, b) => H.befehl(z, h.id, b);

  function kommtHin(h, ziel) {
    if (H.abstandZumObjekt(h, ziel) < 1.4) return true;
    const w = H.findeWeg(z.karte, h.x, h.y, ziel.x, ziel.y).punkte;
    const ende = w[w.length - 1];
    return !!ende && (ziel.zellen ? H.abstandZumObjekt(ende, ziel) : Math.hypot(ende.x - ziel.x, ende.y - ziel.y)) < (ziel.art === 'platte' ? 0.4 : 1.4);
  }

  const kommtVon = (o, ziel) => { const w = H.findeWeg(z.karte, o.x, o.y, ziel.x, ziel.y).punkte, e = w[w.length - 1]; return weit(o, ziel) < 1.5 || (!!e && weit(e, ziel) < 1.5); };

  /* Welche Steine und Hebel sind noch falsch? */
  function raetsel(h) {
    const liste = [];
    z.level.ausloeser.forEach((a, i) => {
      if (z.ausgeloest[i]) return;
      for (const b of a.wenn || []) {
        if (b.runen) for (const id of Object.keys(b.runen)) if (z.objektNach[id].stand !== b.runen[id]) liste.push({ o: z.objektNach[id], tut: 'benutze', prio: 3 });
        if (b.folge) { const id = b.folge[z.folgen[b.folge.join()] || 0]; if (id) liste.push({ o: z.objektNach[id], tut: 'benutze', prio: 3 }); }
        // Läuft schon eine Uhr, muss es schnell gehen
        if (b.hebel && a.waehrend) { for (const id of b.hebel) if (!z.objektNach[id].an && a.dann.some((d) => d.oeffne && !z.objektNach[d.oeffne].fest)) liste.push({ o: z.objektNach[id], tut: 'benutze', prio: 5 }); continue; }
        if (b.hebel) { const eilt = b.hebel.some((id) => z.objektNach[id].an && z.objektNach[id].daten.dauer); for (const id of b.hebel) if (!z.objektNach[id].an) liste.push({ o: z.objektNach[id], tut: 'benutze', prio: eilt ? 0 : 2 }); }
        if (b.strahl) for (const o of falscheSpiegel(b.strahl)) liste.push({ o: o, tut: 'benutze', prio: 2 });
      }
    });
    return liste;
  }

  /* Aufzieh-Hebel müssen zugleich unten sein: jeder aus der Bande nimmt sich einen eigenen */
  function hebelTeilen(h, i) {
    for (let n = 0; n < z.level.ausloeser.length; n++) {
      const b = !z.ausgeloest[n] && (z.level.ausloeser[n].wenn || []).find((w) => w.hebel && w.hebel.length > 1 && w.hebel.every((id) => z.objektNach[id].daten.dauer));
      if (!b || !b.hebel.every((id) => kommtHin(h, z.objektNach[id]))) continue;
      const meiner = z.objektNach[b.hebel[i % b.hebel.length]];
      if (weit(h, meiner) > 1.3) return { o: meiner, tut: 'geh' };
      const bereit = b.hebel.every((id) => z.helden.some((f) => H.wach(f) && weit(f, z.objektNach[id]) < 1.4));
      return bereit && !meiner.an ? { o: meiner, tut: 'benutze' } : { warten: true };
    }
    return null;
  }

  /* Welche Spiegel muss man drehen, damit alle Augen Licht bekommen?
     Einfach alle Stellungen durchprobieren; die mit den wenigsten Drehungen gewinnt. */
  function falscheSpiegel(augen) {
    if (augen.every((id) => z.objektNach[id].an)) return [];
    const spiegel = z.objekte.filter((k) => k.art === 'spiegel'), strahler = z.objekte.filter((k) => k.art === 'strahler');
    let beste = null, wenig = 99;
    for (let m = 0; m < 1 << spiegel.length; m++) {
      const dreh = spiegel.filter((s, i) => m >> i & 1);
      if (dreh.length >= wenig) continue;
      const trifft = new Set();
      for (const s of strahler) for (const id of H.verfolgeStrahl(z.karte, s, z.objekte, (id) => { const k = z.objektNach[id]; return dreh.indexOf(k) !== -1 ? 1 - k.stand : k.stand; }).trifft) trifft.add(id);
      if (augen.every((id) => trifft.has(id))) { beste = dreh; wenig = dreh.length; }
    }
    return beste || [];
  }

  /* Platten: eine Kiste holen und draufstellen; für die letzte reicht man selbst */
  function platten(h) {
    for (let i = 0; i < z.level.ausloeser.length; i++) {
      const a = z.level.ausloeser[i];
      if (z.ausgeloest[i]) continue;
      const b = (a.wenn || []).find((w) => w.platten);
      if (!b) continue;
      if (a.waehrend && a.dann.every((d) => fertigDahinter(h, d.oeffne))) continue;
      const alle = b.platten.map((id) => z.objektNach[id]);
      const leer = alle.filter((p) => !p.an);
      if (leer.length === 0) continue;
      if (!alle.every((p) => kommtHin(h, p))) continue;
      const getragen = h.traegt ? z.objektNach[h.traegt] : null;
      if (getragen && getragen.daten.schwer) return { o: leer[0], tut: 'benutze', prio: 1 };
      const frei = z.objekte.filter((k) => k.art === 'tragbar' && k.daten.schwer && !k.traeger && kommtHin(h, k) &&
        !alle.some((p) => Math.hypot(p.x - k.x, p.y - k.y) < 0.6));
      if (frei.length && (a.waehrend || alle.length > 1)) {
        frei.sort((p, q) => weit(h, p) - weit(h, q));
        return { o: frei[0], tut: 'benutze', prio: 4 };
      }
      if (!a.waehrend) return { o: leer[0], tut: 'geh', prio: 4 };
    }
    return null;
  }
  /* Lohnt es sich, dieses Tor (oder diesen Lift) offen zu halten? */
  function fertigDahinter(h, id) {
    const t = z.objektNach[id];
    if (t.fest) return true;
    if (t.art === 'lift') { const ziel = z.objektNach[t.daten.ziel]; return kommtHin(h, ziel) && kommtHin(h, t); }
    if (z.objekte.some((o) => o.art === 'hebel' && o.an && z.level.ausloeser.some((a) => (a.wenn || []).some((b) => b.hebel && b.hebel.indexOf(o.id) !== -1) && a.dann.some((d) => d.oeffne === id)))) return true;
    return false;
  }

  /* Wartet am anderen Ende vom Lift noch etwas, wo man zu Fuß nicht hinkommt? */
  const offen = (k) => (k.art === 'fund' || k.art === 'schluessel') && !k.weg || ['truhe', 'gefangener', 'folger', 'feuer', 'hebel', 'lager'].indexOf(k.art) !== -1 && !k.an;
  const lohntSich = (h, dort) => z.objekte.some((k) => offen(k) && !kommtHin(h, k) && kommtVon(dort, k));

  /* Ein Tor, das gleich wieder zugeht: was dahinter liegt, zuerst! */
  function hinterDerUhr(h) {
    for (const a of z.level.ausloeser) {
      if (!a.waehrend || !(a.wenn || []).some((b) => b.hebel)) continue;
      for (const d of a.dann) {
        const tor = z.objektNach[d.oeffne];
        if (!tor || !tor.an || tor.fest || tor.art !== 'tor') continue;
        const da = z.objekte.filter((k) => offen(k) && kommtHin(h, k));
        H.setzeTor(z.karte, tor, false);
        const k = da.find((o) => !kommtHin(h, o));
        H.setzeTor(z.karte, tor, true);
        if (k) return { o: k, tut: k.art === 'folger' || k.art === 'fund' ? 'geh' : 'benutze' };
      }
    }
    return null;
  }

  function naechsteAufgabe(h) {
    const eilig = hinterDerUhr(h);
    if (eilig) return eilig;
    const liste = [];
    for (const k of z.objekte) {
      if ((k.art === 'fund' || k.art === 'schluessel') && !k.weg) liste.push({ o: k, tut: 'geh', prio: k.daten.was === 'splitter' ? 9 : 2 });
      if (k.art === 'npc' && H.npcHatNeues(z, k)) liste.push({ o: k, tut: 'benutze', prio: 2 });
      if (k.art === 'truhe' && !k.an) liste.push({ o: k, tut: 'benutze', prio: 2 });
      if (k.art === 'gefangener' && !k.an) liste.push({ o: k, tut: 'benutze', prio: 2 });
      if (k.art === 'feuer' && !k.an) liste.push({ o: k, tut: 'benutze', prio: 5 });
      if (k.art === 'tor' && !k.an && z.schluessel.indexOf(k.daten.schluessel) !== -1) liste.push({ o: k, tut: 'benutze', prio: 2 });
      if (k.art === 'lager' && !k.an) liste.push({ o: k, tut: 'geh', prio: 2 });
      if (k.art === 'folger' && !k.an) liste.push(k.folgt ? { o: z.objektNach[k.daten.ziel], tut: 'geh', prio: 0 } : { o: k, tut: 'geh', prio: 3 });
      if (k.art === 'tor' && k.daten.schmilzt && !k.an) {        // Eis: die Glut holen und hintragen
        const g = h.traegt && z.objektNach[h.traegt].daten.licht ? null : z.objekte.filter((a) => a.art === 'tragbar' && a.daten.licht && !a.traeger && kommtHin(h, a)).sort((a, b) => weit(a, k) - weit(b, k))[0];
        if (g) liste.push({ o: g, tut: 'benutze', prio: 7, dann: k }); else if (h.traegt) liste.push({ o: k, tut: 'geh', prio: 0 });
      }
      if (k.art === 'gebiet' && !k.an) liste.push({ o: k, tut: 'geh', prio: 3 });
      if (k.art === 'lift' && k.an && !kommtHin(h, z.objektNach[k.daten.ziel])) liste.push({ o: k, tut: 'benutze', prio: lohntSich(h, z.objektNach[k.daten.ziel]) ? 6 : 40 });
    }
    for (const r of raetsel(h)) liste.push(r);
    for (const w of z.wesen) if (!w.wach) liste.push({ o: w, tut: 'angriff', prio: w.schild ? 6 : 4 });
    const p = platten(h);
    if (p) liste.push(p);
    for (const a of liste) a.wert = a.prio * 14 + weit(h, a.o);
    liste.sort((a, b) => a.wert - b.wert);
    for (const a of liste) if (kommtHin(h, a.o)) return a;
    return null;
  }

  function kaempfe(h, wache) {
    const K = H.KLASSEN[h.held.klasse];
    const nah = (r) => wache.filter((w) => weit(h, w) <= r && !w.schild).length;
    const grosse = wache.some((w) => H.WESEN[w.typ].gross && !w.schild && weit(h, w) < 6);
    if (o.faehigkeiten && !h.traegt) {
      K.faehigkeiten.forEach((id, nr) => {
        const F = H.FAEHIGKEITEN[id];
        if (h.werte.stufe < F.ab || z.zeit < h.pausen[nr]) return;
        const freunde = z.helden.filter((f) => f.da && weit(f, h) <= (F.radius || 0));
        const los = F.art === 'schutz' ? nah(4) >= 2 :
          F.art === 'spott' ? nah(F.radius) >= 2 :
          F.art === 'mehrfach' || F.art === 'kette' ? nah(F.radius) >= 1 :
          F.art === 'wolke' ? nah(F.weite) >= 2 :
          F.art === 'heilung' ? freunde.some((f) => !f.ko && f.hp < f.hpMax * 0.65) :
          F.art === 'aufhelfen' ? freunde.some((f) => f.ko || f.hp < f.hpMax * 0.35) :
          F.art === 'begleiter' ? nah(7) >= 1 :
          F.art === 'sturz' ? nah(F.radius) >= 1 :
          F.art === 'bombe' ? nah(F.weite) >= 2 || grosse :
          F.art === 'wirbel' ? nah(F.radius) >= 2 || (grosse && nah(F.radius) >= 1) :
          F.art === 'tarnung' ? nah(4) >= 1 :
          F.art === 'staerke' ? nah(7) >= 2 || grosse :
          F.art === 'schlaf' ? nah(F.radius) >= 2 : false;
        if (los) sag(h, { art: 'faehigkeit', nr: nr });
      });
    }
    // Wer hinter einem zugefallenen Tor sitzt, zählt nicht — außer man kann hinschießen
    const ziele = wache.filter((w) => !w.schild && ((weit(h, w) <= K.angriff.reichweite && H.sichtFrei(z.karte, h.x, h.y, w.x, w.y)) || kommtHin(h, w)));
    if (ziele.length === 0) return false;
    ziele.sort((a, b) => weit(h, a) - weit(h, b));
    const jetzt = h.ziel && h.ziel.art === 'wesen' ? ziele.find((w) => w.id === h.ziel.id) : null;
    // Der Rostkoloss ist erst weich, wenn er im Licht stand: auf die andere Seite vom Strahl locken
    const hart = ziele[0];
    if (H.WESEN[hart.typ].nurImStrahl && z.zeit >= hart.weichBis - 1) {
      const platz = hinterDemStrahl(h, hart);
      if (platz) { if (weit(h, platz) > 0.6 && (!h.ziel || h.ziel.art !== 'punkt')) sag(h, { art: 'geh', x: platz.x, y: platz.y }); return true; }
    }
    if (!jetzt || weit(h, jetzt) > weit(h, ziele[0]) + 2) sag(h, { art: 'angriff', id: ziele[0].id });
    return true;
  }

  function hinterDemStrahl(h, w) {
    let bester = null, weite = 99;
    for (const s of z.strahlen) for (let i = 1; i < s.length; i++) {
      const a = { x: s[i - 1][0], y: s[i - 1][1] }, b = { x: s[i][0], y: s[i][1] }, n = weit(a, b);
      for (let k = 1; k < n; k++) {
        const x = a.x + (b.x - a.x) * k / n, y = a.y + (b.y - a.y) * k / n;
        // vom Wesen aus gesehen gleich hinter dem Licht
        const quer = a.x === b.x, vz = quer ? Math.sign(x - w.x) || 1 : Math.sign(y - w.y) || 1;
        const p = { x: x + (quer ? vz * 0.8 : 0), y: y + (quer ? 0 : vz * 0.8) };
        const d = weit(p, h) + weit(p, w);
        if (d < weite && H.passt(z.karte, p.x, p.y) && kommtHin(h, p2o(p))) { bester = p; weite = d; }
      }
    }
    return bester;
  }
  const p2o = (p) => ({ x: p.x, y: p.y, art: 'platte' });

  function weicheAus(h) {
    for (const s of z.zonen) {
      if (H.EIGENE_ZONEN.indexOf(s.art) !== -1 || Math.hypot(s.x - h.x, s.y - h.y) > s.r + 0.2) continue;
      const k = s.id + '/' + h.id;
      if (gemerkt.ausweichen[k] === undefined) gemerkt.ausweichen[k] = zufall() < o.koennen;
      if (!gemerkt.ausweichen[k]) continue;
      let dx = h.x - s.x, dy = h.y - s.y;
      const n = Math.hypot(dx, dy) || 1;
      if (n < 0.05) { dx = 1; dy = 0; }
      for (const dreh of [0, 0.8, -0.8, 1.6, -1.6, 2.6]) {
        const c = Math.cos(dreh), si = Math.sin(dreh);
        const x = s.x + (dx * c - dy * si) / n * (s.r + 0.7), y = s.y + (dx * si + dy * c) / n * (s.r + 0.7);
        if (H.passt(z.karte, x, y) && H.geradeFrei(z.karte, h.x, h.y, x, y)) { sag(h, { art: 'geh', x: x, y: y }); return true; }
      }
    }
    return false;
  }

  let takt = 0;
  return function denke() {
    if (takt++ % 5 !== 0) return;              // Kinder entscheiden auch nicht 20-mal pro Sekunde
    const wer = z.helden.filter(H.wach);
    if (!wer.length || z.status !== 'laeuft') return;
    const wache = z.wesen.filter((w) => w.wach && !w.heimweg);
    const schild = wache.find((w) => w.schild);
    const ableiter = z.objekte.filter((k) => k.art === 'ableiter');
    const chef = wer[0];
    wer.forEach((h, i) => {
      if (o.traenke && h.hp < h.hpMax * 0.4) sag(h, { art: 'trank' });
      if (weicheAus(h)) return;
      const um = wache.filter((w) => weit(h, w) < 9);
      const ko = z.helden.find((f) => f.da && f.ko && weit(f, h) < 14);
      if (ko && !um.some((w) => weit(w, ko) < 2.2)) { if (weit(ko, h) > 1) sag(h, { art: 'geh', x: ko.x, y: ko.y }); return; }
      if (schild && H.WESEN[schild.typ].schmilzt && weit(schild, h) < 22) {
        // Einer trägt die Glut zum Drachen, die anderen halten ihm den Rücken frei
        const glut = z.objekte.filter((k) => k.art === 'tragbar' && k.daten.licht).sort((a, b) => weit(a, schild) - weit(b, schild))[0];
        if (h === chef) {
          if (h.traegt === glut.id) sag(h, { art: 'geh', x: schild.x, y: schild.y });
          else if (!h.ziel || h.ziel.id !== glut.id) sag(h, { art: 'benutze', id: glut.id });
          return;
        }
        if (um.length && kaempfe(h, um)) return;
      } else if (schild && weit(schild, h) < 22) {
        // Der Schild muss weg: jeder nimmt sich einen anderen Ableiter vor
        const aus = ableiter.filter((k) => !k.an);
        if (aus.length) {
          aus.sort((a, b) => weit(h, a) - weit(h, b));
          const k = aus[wer.length > 1 ? i % aus.length : 0];
          if (!h.ziel || h.ziel.id !== k.id) sag(h, { art: 'benutze', id: k.id });
          return;
        }
      }
      // Beschäftigt mit dem Tragen? Nur kämpfen, wenn es wirklich eng wird
      if (um.length && kaempfe(h, um)) return;
      if (z.verteidigung) {
        const herz = H.herzVon(z, z.verteidigung.id);
        if (herz && weit(h, herz) > 2.5) sag(h, { art: 'geh', x: herz.x + 1 - i * 0.7, y: herz.y + 1.3 });
        return;
      }
      if (wer.length > 1 && !h.traegt) {
        const a = hebelTeilen(h, i);
        if (a) { if (!a.warten && !h.ziel) sag(h, a.tut === 'geh' ? { art: 'geh', x: a.o.x, y: a.o.y } : { art: 'benutze', id: a.o.id }); return; }
      }
      if (h !== chef) {
        if (weit(h, chef) > 2.5 && kommtHin(h, chef)) sag(h, { art: 'geh', x: chef.x + (i % 2 ? 0.8 : -0.8), y: chef.y + (i > 2 ? 0.8 : 0) });
        else if (weit(h, chef) > 2.5) { const l = z.objekte.find((k) => k.art === 'lift' && k.an && kommtHin(h, k) && kommtVon(z.objektNach[k.daten.ziel], chef)) || z.objekte.find((k) => k.art === 'lift' && k.an && kommtHin(h, k)); if (l && (!h.ziel || h.ziel.id !== l.id)) sag(h, { art: 'benutze', id: l.id }); }
        return;
      }
      const wild = h.ziel && h.ziel.art === 'wesen' ? z.wesen.find((w) => w.id === h.ziel.id) : null;
      if (wild && !kommtHin(h, wild)) h.ziel = null;      // das Tor ist inzwischen zu
      if (h.ziel || h.weg.length) return;       // erst zu Ende bringen, was angefangen ist
      // Durchgefroren? Erst ans nächste Feuer
      if (z.level.kaelte && h.warm < 0.3 && h.hp < h.hpMax * 0.6) {
        const f = z.licht.slice().sort((a, b) => weit(h, a) - weit(h, b))[0];
        if (f && weit(h, f) < 14 && weit(h, f) > f.r - 1) { sag(h, { art: 'geh', x: f.x, y: f.y + 1 }); return; }
        if (f && weit(h, f) <= f.r) return;
      }
      const a = naechsteAufgabe(h);
      if (!a) return;
      // Im Dunkeln mit Laterne los, wenn noch Nebelschleicher lauern
      const kiste = a.o.art === 'tragbar' || a.o.art === 'platte';
      if (z.dunkel && !h.traegt && !kiste && z.wesen.some((w) => H.WESEN[w.typ].nurImLicht && kommtHin(h, w))) {
        const l = z.objekte.find((k) => k.art === 'tragbar' && k.daten.licht && !k.traeger && kommtHin(h, k));
        if (l && weit(l, a.o) > 3) { sag(h, { art: 'benutze', id: l.id }); return; }
      }
      if (a.tut === 'geh') sag(h, { art: 'geh', x: a.o.x, y: a.o.y });
      else sag(h, { art: a.tut, id: a.o.id });
    });
  };
}

/* Wie ein Held aussieht, der bis zu diesem Level gespielt hat: Erfahrung
   aus den Leveln davor und ein paar Sachen vom Händler */
function typischerHeld(H, klasse, nr) {
  const held = H.neuerHeld(klasse);
  held.ep = [0, 0, 330, 850][nr] || (nr > 3 ? 850 + 500 * (nr - 3) : 0);
  const waffen = Object.keys(H.GEGENSTAENDE).filter((id) => H.GEGENSTAENDE[id].klasse === klasse);
  const an = [[], [], [waffen[1], 'federwams'], [waffen[2], 'wolkenwams', 'herzstein'], [waffen[2], 'sturmpanzer', 'herzstein'],
    [waffen[2], 'sturmpanzer', 'kompassnadel'], [waffen[3], 'sturmpanzer', 'kompassnadel']][Math.min(6, nr)];
  for (const id of an) { H.gibGegenstand(held, id); H.anlegen(held, id); }
  for (const l of H.LEVEL) if (l.nr < nr) held.level[l.id] = { sterne: 1, mal: 1, punkte: 100 };
  held.besitz.heiltrank = nr > 1 ? 4 : 2;
  return held;
}

/* Ein ganzes Level spielen. Gibt den Spielstand am Ende zurück. */
function spieleDurch(H, level, klassen, optionen) {
  const o = Object.assign({ seed: 7, schwierigkeit: 'normal', hoechstens: 45 * 60 }, optionen);
  const spieler = klassen.map((k, i) => {
    const held = o.held ? JSON.parse(JSON.stringify(o.held)) : typischerHeld(H, k, level.nr);
    held.klasse = k;
    return { id: 'h' + i, name: 'Bot ' + i, avatar: '🤖', held: held };
  });
  const z = H.neuesSpiel(level, spieler, o.seed, { schwierigkeit: o.schwierigkeit });
  const denke = o.untaetig ? function () {} : neueBande(H, z, o);
  const n = o.hoechstens / H.SCHRITT;
  for (let i = 0; i < n && !z.ergebnis; i++) {
    denke();
    H.rechne(z);
    if (o.beiEreignissen) o.beiEreignissen(H.nimmEreignisse(z), z); else z.ereignisse.length = 0;
  }
  return z;
}

module.exports = { neueBande, spieleDurch, typischerHeld };
