/* ============================================================
   HIMMELSINSELN — die Insel unter den Füßen.

     leseLevel(level)    macht aus dem Text-Bild Boden, Objekte und Wesen
     findeWeg(…)         der kürzeste Weg um Felsen und Abgründe herum (A*)
     geradeFrei(…)       kann man einfach geradeaus laufen?
     sichtFrei(…)        ist etwas im Weg (für Pfeile und Blicke)?

   Ein Feld ist 1 × 1 groß; die Mitte von Feld (3, 5) liegt bei 3,5 / 5,5.
   ============================================================ */

(function (H) {
  'use strict';

  /* ============================================================
     DAS LEVEL-BILD LESEN
     Zeichen aus FELDER sind Boden. Alles andere erklärt die Legende
     des Levels: ein Objekt (art) oder ein Wesen (wesen).
     Kommt ein Objekt mehrmals vor, heißen sie id, id-2, id-3 …
     Nur Tore und Gebiete dürfen aus mehreren Feldern bestehen.
     ============================================================ */
  H.leseLevel = function (level) {
    const hoehe = level.raster.length;
    const breite = level.raster[0].length;
    const boden = [], objekte = [], wesen = [];
    const nachId = {}, wieOft = {};
    for (let y = 0; y < hoehe; y++) {
      let reihe = '';
      for (let x = 0; x < breite; x++) {
        const c = level.raster[y][x];
        if (H.hat(H.FELDER, c)) { reihe += c; continue; }
        const e = H.hat(level.legende, c) ? level.legende[c] : null;
        if (!e) throw new Error('Unbekanntes Zeichen »' + c + '« bei ' + x + '/' + y);
        reihe += e.boden || level.boden;
        if (e.wesen) {
          wesen.push({ typ: e.wesen, gruppe: e.gruppe, x: x + 0.5, y: y + 0.5, wartet: !!e.wartet, sicht: e.sicht });
          continue;
        }
        if (e.art === 'tor' && nachId[e.id]) { nachId[e.id].zellen.push([x, y]); continue; }
        wieOft[e.id] = (wieOft[e.id] || 0) + 1;
        const id = wieOft[e.id] === 1 ? e.id : e.id + '-' + wieOft[e.id];
        const o = { id: id, art: e.art, x: x + 0.5, y: y + 0.5, daten: e };
        if (e.art === 'tor') o.zellen = [[x, y]];
        nachId[id] = o;
        objekte.push(o);
      }
      boden.push(reihe);
    }
    for (const o of objekte) {
      if (!o.zellen) continue;
      o.x = o.zellen.reduce(function (s, z) { return s + z[0]; }, 0) / o.zellen.length + 0.5;
      o.y = o.zellen.reduce(function (s, z) { return s + z[1]; }, 0) / o.zellen.length + 0.5;
    }
    return { breite: breite, hoehe: hoehe, boden: boden, objekte: objekte, wesen: wesen };
  };

  /* Zwei schnelle Tafeln: wo kann man nicht laufen, wo nicht hindurchsehen? */
  H.baueSperren = function (karte) {
    const n = karte.breite * karte.hoehe;
    karte.sperre = new Uint8Array(n);
    karte.blind = new Uint8Array(n);
    for (let y = 0; y < karte.hoehe; y++) {
      for (let x = 0; x < karte.breite; x++) {
        const f = H.FELDER[karte.boden[y][x]];
        if (!f.geh) karte.sperre[y * karte.breite + x] = 1;
        if (!f.sicht) karte.blind[y * karte.breite + x] = 1;
      }
    }
    for (const o of karte.objekte) if (o.art === 'tor') H.setzeTor(karte, o, false);
    karte.suche = {
      lauf: 0, g: new Float32Array(n), von: new Int32Array(n),
      gesehen: new Uint32Array(n), fertig: new Uint32Array(n), haufen: [], kosten: []
    };
    return karte;
  };

  /* Ein Tor (oder eine Brücke) auf- oder zumachen. Eine Brücke versperrt nie die Sicht. */
  H.setzeTor = function (karte, tor, offen) {
    for (const z of tor.zellen) {
      const i = z[1] * karte.breite + z[0];
      karte.sperre[i] = offen ? 0 : 1;
      karte.blind[i] = offen || tor.daten.look === 'bruecke' || tor.daten.look === 'gitter' ? 0 : 1;
    }
  };

  H.frei = function (karte, x, y) {
    const cx = Math.floor(x), cy = Math.floor(y);
    if (cx < 0 || cy < 0 || cx >= karte.breite || cy >= karte.hoehe) return false;
    return karte.sperre[cy * karte.breite + cx] === 0;
  };

  function durchsichtig(karte, x, y) {
    const cx = Math.floor(x), cy = Math.floor(y);
    if (cx < 0 || cy < 0 || cx >= karte.breite || cy >= karte.hoehe) return false;
    return karte.blind[cy * karte.breite + cx] === 0;
  }

  const KOERPER = 0.27;             // so breit ist man beim Laufen (halbe Breite)

  H.passt = function (karte, x, y) {
    return H.frei(karte, x - KOERPER, y - KOERPER) && H.frei(karte, x + KOERPER, y - KOERPER) &&
           H.frei(karte, x - KOERPER, y + KOERPER) && H.frei(karte, x + KOERPER, y + KOERPER);
  };

  H.geradeFrei = function (karte, x0, y0, x1, y1) {
    const weite = Math.hypot(x1 - x0, y1 - y0);
    const n = Math.ceil(weite / 0.2);
    for (let i = 1; i <= n; i++) {
      if (!H.passt(karte, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) return false;
    }
    return true;
  };

  H.sichtFrei = function (karte, x0, y0, x1, y1) {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.25);
    for (let i = 1; i < n; i++) {
      if (!durchsichtig(karte, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) return false;
    }
    return true;
  };

  /* ---------- Ein kleiner Haufen (kleinste Kosten zuerst) ---------- */
  function rein(s, knoten, kosten) {
    const h = s.haufen, k = s.kosten;
    let i = h.length;
    h.push(knoten); k.push(kosten);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (k[p] <= kosten) break;
      h[i] = h[p]; k[i] = k[p];
      i = p;
    }
    h[i] = knoten; k[i] = kosten;
  }
  function raus(s) {
    const h = s.haufen, k = s.kosten;
    const oben = h[0], knoten = h.pop(), kosten = k.pop();
    const n = h.length;
    if (n > 0) {
      let i = 0;
      for (;;) {
        let c = 2 * i + 1;
        if (c >= n) break;
        if (c + 1 < n && k[c + 1] < k[c]) c++;
        if (k[c] >= kosten) break;
        h[i] = h[c]; k[i] = k[c];
        i = c;
      }
      h[i] = knoten; k[i] = kosten;
    }
    return oben;
  }

  const NACHBARN = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];

  /* Der Weg als Liste von Punkten. Kommt man nicht ganz hin, führt er
     so nah wie möglich — tippt ein Kind auf eine Wolke, läuft der Held
     eben bis an den Rand. ziel.da sagt, ob es ganz geklappt hat. */
  H.findeWeg = function (karte, x0, y0, x1, y1) {
    const b = karte.breite, hoehe = karte.hoehe, s = karte.suche;
    const sx = Math.min(b - 1, Math.max(0, Math.floor(x0))), sy = Math.min(hoehe - 1, Math.max(0, Math.floor(y0)));
    const zx = Math.min(b - 1, Math.max(0, Math.floor(x1))), zy = Math.min(hoehe - 1, Math.max(0, Math.floor(y1)));
    const zielFrei = karte.sperre[zy * b + zx] === 0;
    if (zielFrei && H.passt(karte, x1, y1) && H.geradeFrei(karte, x0, y0, x1, y1)) return { da: true, punkte: [{ x: x1, y: y1 }] };

    const start = sy * b + sx, ziel = zy * b + zx;
    const lauf = ++s.lauf;
    s.haufen.length = 0; s.kosten.length = 0;
    const rest = function (x, y) {
      const dx = Math.abs(x - zx), dy = Math.abs(y - zy);
      return Math.max(dx, dy) + 0.414 * Math.min(dx, dy);
    };
    s.g[start] = 0; s.von[start] = -1; s.gesehen[start] = lauf;
    rein(s, start, rest(sx, sy));
    let bester = start, besterRest = rest(sx, sy);

    while (s.haufen.length) {
      const k = raus(s);
      if (s.fertig[k] === lauf) continue;
      s.fertig[k] = lauf;
      const kx = k % b, ky = (k - kx) / b;
      const r = rest(kx, ky);
      if (r < besterRest) { bester = k; besterRest = r; }
      if (k === ziel) break;
      for (const n of NACHBARN) {
        const nx = kx + n[0], ny = ky + n[1];
        if (nx < 0 || ny < 0 || nx >= b || ny >= hoehe) continue;
        const i = ny * b + nx;
        if (karte.sperre[i] || s.fertig[i] === lauf) continue;
        // Nicht über Ecken schneiden
        if (n[0] && n[1] && (karte.sperre[ky * b + nx] || karte.sperre[ny * b + kx])) continue;
        const g = s.g[k] + n[2];
        if (s.gesehen[i] === lauf && g >= s.g[i]) continue;
        s.gesehen[i] = lauf;
        s.g[i] = g;
        s.von[i] = k;
        rein(s, i, g + rest(nx, ny));
      }
    }

    const da = bester === ziel;
    const felder = [];
    for (let k = bester; k !== -1 && k !== start; k = s.von[k]) felder.push({ x: k % b + 0.5, y: Math.floor(k / b) + 0.5 });
    felder.reverse();
    if (da && H.passt(karte, x1, y1)) felder.push({ x: x1, y: y1 });

    // Glätten: Punkte weglassen, zwischen denen man geradeaus laufen kann
    const punkte = [];
    let vonX = x0, vonY = y0, i = 0;
    while (i < felder.length) {
      let weit = i;
      for (let j = Math.min(felder.length - 1, i + 14); j > i; j--) {
        if (H.geradeFrei(karte, vonX, vonY, felder[j].x, felder[j].y)) { weit = j; break; }
      }
      punkte.push(felder[weit]);
      vonX = felder[weit].x; vonY = felder[weit].y;
      i = weit + 1;
    }
    return { da: da, punkte: punkte };
  };

  /* Alle Felder, die man von (x, y) aus erreicht — für den Level-Prüfer und die Tests */
  H.erreichbar = function (karte, x, y) {
    const b = karte.breite;
    const da = new Uint8Array(karte.sperre.length);
    const stapel = [Math.floor(y) * b + Math.floor(x)];
    if (karte.sperre[stapel[0]]) return da;
    da[stapel[0]] = 1;
    while (stapel.length) {
      const k = stapel.pop();
      const kx = k % b, ky = (k - kx) / b;
      for (let n = 0; n < 4; n++) {
        const nx = kx + NACHBARN[n][0], ny = ky + NACHBARN[n][1];
        if (nx < 0 || ny < 0 || nx >= b || ny >= karte.hoehe) continue;
        const i = ny * b + nx;
        if (karte.sperre[i] || da[i]) continue;
        da[i] = 1;
        stapel.push(i);
      }
    }
    return da;
  };
})(HIMMEL);
