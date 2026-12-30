/* ============================================================
   BURG-WÄCHTER — der Maler für die Burg-Welt.

   Gemalt wird wie in einem alten Strategiespiel von oben: Wiese,
   Feldwege, Wald, Bäche mit Brücken, Felsen und Burgmauern — alles
   aus dicken Pixeln (siehe bilder-burg.js). Die Landschaft wird
   EINMAL pro Runde in kleiner Auflösung gebaut und vergrößert.

   Was sich bewegt: Wolkenschatten, glitzerndes Wasser, blinzelnde
   Augen in den Höhlen, der Kronschatz (je weniger Herzen, desto
   kleiner der Goldhaufen), Türme mit Windmühlenflügeln, Flammen und
   Gewitterwolken, und natürlich die Rabauken.

   Niemand wird hier verletzt: verscheuchte Rabauken lösen sich in
   eine Staubwolke auf und lassen eine Goldmünze fallen.
   ============================================================ */

/* Die Landschaften. mitte/rand/bahn braucht auch die Seite (Rahmen,
   kleine Vorschau). gras/weg: vier Töne von hell nach dunkel.
   deko: was auf einem »x« wächst oder steht. */
const BURG_THEMEN = {
  wiese: {
    mitte: '#5f9e3c', rand: '#3b6e24', bahn: '#c99f62',
    gras: ['#79b84a', '#65a43e', '#579336', '#46802c'],
    weg: ['#e2c48e', '#c99f62', '#a8804a', '#7d5c32'],
    deko: ['baum', 'baum', 'baum', 'busch'], blumen: ['#ffe27a', '#ffffff', '#ff9ab0'], tiere: 'falter'
  },
  bach: {
    mitte: '#5a9a40', rand: '#386a26', bahn: '#c4a06a',
    gras: ['#74b44c', '#61a040', '#538e38', '#43782e'],
    weg: ['#dcc293', '#c4a06a', '#a3824e', '#7a5f36'],
    wasser: ['#9ad8f4', '#5fb0e0', '#3f8cc4', '#2c6a9a'], ufer: '#b8a06a',
    deko: ['baum', 'busch'], blumen: ['#ffffff', '#c4e0ff'], tiere: 'falter'
  },
  herbst: {
    mitte: '#8a9440', rand: '#5c6228', bahn: '#c09060',
    gras: ['#a8a84e', '#949644', '#80843a', '#6a6e30'],
    weg: ['#d8b088', '#c09060', '#9c7048', '#745232'],
    deko: ['herbstbaum', 'herbstbaum', 'fels'], blumen: ['#e0483a', '#ffb02e'], wetter: 'blaetter'
  },
  huegel: {
    mitte: '#6aa444', rand: '#447226', bahn: '#c8a46c',
    gras: ['#84c056', '#70ac48', '#5e983e', '#4c8232'],
    weg: ['#e0c494', '#c8a46c', '#a68450', '#7c6038'],
    deko: ['fels', 'busch', 'fels', 'baum'], blumen: ['#ffe27a', '#d8b0ff'], tiere: 'falter'
  },
  wald: {
    mitte: '#3a6a30', rand: '#1f4018', bahn: '#9a7a4e',
    gras: ['#4c7e3a', '#3e6e32', '#335e2a', '#284c22'],
    weg: ['#b8966a', '#9a7a4e', '#7c603a', '#5a4428'],
    deko: ['tanne', 'tanne', 'tanne', 'baumDunkel'], blumen: ['#e8e0b0'], wetter: 'gluehwuermchen'
  },
  sumpf: {
    mitte: '#56623a', rand: '#343c22', bahn: '#9c7444',
    gras: ['#6e7a48', '#5e6a3e', '#505c36', '#424c2c'],
    weg: ['#c08c52', '#9c7444', '#7a5a34', '#54401f'],
    wasser: ['#7ea08a', '#5a8270', '#446a5a', '#30524a'], ufer: '#6e6a40',
    deko: ['schilf', 'busch'], wegArt: 'steg', blumen: ['#e8e0b0', '#c8d870'], wetter: 'gluehwuermchen'
  },
  schnee: {
    mitte: '#e2eaf0', rand: '#a8b8c8', bahn: '#a89a8a',
    gras: ['#ffffff', '#eef4f8', '#dce6ee', '#c4d2de'],
    weg: ['#c8bcae', '#a89a8a', '#8a7c6e', '#6a5e52'],
    deko: ['schneetanne', 'schneefels', 'schneetanne'], wetter: 'schnee'
  },
  koenigsburg: {
    mitte: '#5c9a3e', rand: '#386a24', bahn: '#a8a298',
    gras: ['#76b44a', '#62a03e', '#548e36', '#447a2c'],
    weg: ['#c8c2b6', '#a8a298', '#88827a', '#5e5952'],
    deko: ['baum', 'busch', 'baum'], wegArt: 'pflaster', mauer: true, blumen: ['#ffe27a', '#ff9ab0'], tiere: 'falter'
  },
  heide: {
    mitte: '#8c8656', rand: '#5a5636', bahn: '#c8a878',
    gras: ['#a8a468', '#94905c', '#7e7a50', '#686444'],
    weg: ['#e0c8a0', '#c8a878', '#a68858', '#7a6240'],
    deko: ['birke', 'birke', 'fels', 'busch'], blumen: ['#b47ad8', '#d8a0f0', '#9a5ac0'], blumenDichte: 0.05, tiere: 'falter'
  },
  kueste: {
    mitte: '#c4bc78', rand: '#8a8450', bahn: '#d2bc84',
    gras: ['#d8d08a', '#c4bc78', '#aea866', '#968f54'],
    weg: ['#eedcae', '#d2bc84', '#b09a62', '#8a7648'],
    wasser: ['#bff4f8', '#4ab8d0', '#2e90b8', '#1e6a94'], ufer: '#f4e4b0',
    deko: ['palme', 'fels', 'palme', 'busch'], blumen: ['#ffffff', '#ffb0a0']
  },
  vulkan: {
    mitte: '#4a423c', rand: '#221c18', bahn: '#62564a',
    gras: ['#5c524a', '#4a423c', '#3e3732', '#302a26'],
    weg: ['#86766a', '#62564a', '#4a4038', '#2e2824'],
    wasser: ['#fff0a0', '#ffa62e', '#ff6a1e', '#c83214'], ufer: '#1e120e', glitzer: '#fff6c0',
    deko: ['lavafels', 'lavafels', 'fels'], wetter: 'glut'
  },
  gletscher: {
    mitte: '#e6f2fa', rand: '#9ab8d0', bahn: '#a0aab4',
    gras: ['#f8fcff', '#e6f2fa', '#d2e6f2', '#bcd6e8'],
    weg: ['#c8d0d8', '#a0aab4', '#808a96', '#5c6670'],
    wasser: ['#ffffff', '#d4f0fc', '#aee0f6', '#86c4e4'], ufer: '#eaf4fa', glitzer: '#ffffff',
    deko: ['schneetanne', 'schneefels'], mauer: true, wetter: 'schnee'
  }
};

/* ============================================================
   WAS AUF EINER KARTE WO IST (einmal pro Raster gerechnet)
   ============================================================ */
const BURG_INFO = {};

function istWegZeichen(c) { return c === '#' || c === 'S' || c === 'K'; }

function burgInfo(raster, thema) {
  const schluessel = thema + '|' + raster.join('');
  if (BURG_INFO[schluessel]) return BURG_INFO[schluessel];
  const th = themaFuer(thema);
  const Z = raster.length, Sp = raster[0].length;
  const bei = function (x, y) { return y >= 0 && y < Z && x >= 0 && x < Sp ? raster[y][x] : ''; };

  // Kern finden (für Burgmauern)
  let kern = null;
  for (let y = 0; y < Z; y++) for (let x = 0; x < Sp; x++) if (raster[y][x] === 'K') kern = { x: x, y: y };

  // Burgmauern: x-Felder ganz nah am Kern (nur in Themen mit mauer: true)
  const istMauer = function (x, y) {
    return !!(th.mauer && kern && Math.max(Math.abs(x - kern.x), Math.abs(y - kern.y)) <= 2);
  };

  // Wasser: zusammenhängende x-Felder (auch über Brücken hinweg), mindestens 3 groß —
  // Mauern sind nie Wasser
  const wasser = [];
  for (let y = 0; y < Z; y++) wasser.push(new Array(Sp).fill(false));
  if (th.wasser) {
    const gruppe = {};
    let nr = 0;
    const brueckeMoeglich = function (x, y) {
      return istWegZeichen(bei(x, y)) && ((bei(x - 1, y) === 'x' && bei(x + 1, y) === 'x') || (bei(x, y - 1) === 'x' && bei(x, y + 1) === 'x'));
    };
    for (let y = 0; y < Z; y++) {
      for (let x = 0; x < Sp; x++) {
        if (raster[y][x] !== 'x' || istMauer(x, y) || gruppe[x + ',' + y] !== undefined) continue;
        const liste = [], schlange = [[x, y]];
        gruppe[x + ',' + y] = nr;
        while (schlange.length) {
          const f = schlange.pop();
          if (bei(f[0], f[1]) === 'x' && !istMauer(f[0], f[1])) liste.push(f);
          for (const n of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = f[0] + n[0], ny = f[1] + n[1];
            if (gruppe[nx + ',' + ny] !== undefined) continue;
            const c = bei(nx, ny);
            // über eine Brücke geht es nur geradeaus weiter
            const wasserX = function (xx, yy) { return bei(xx, yy) === 'x' && !istMauer(xx, yy); };
            if (wasserX(nx, ny) || (brueckeMoeglich(nx, ny) && wasserX(nx + n[0], ny + n[1]))) {
              gruppe[nx + ',' + ny] = nr;
              schlange.push([nx, ny]);
            }
          }
        }
        if (liste.length >= 3) for (const f of liste) wasser[f[1]][f[0]] = true;
        nr++;
      }
    }
  }
  const istWasser = function (x, y) { return y >= 0 && y < Z && x >= 0 && x < Sp && wasser[y][x]; };

  // Brücken: Weg mit Wasser auf zwei gegenüberliegenden Seiten
  const bruecke = [];
  for (let y = 0; y < Z; y++) {
    bruecke.push([]);
    for (let x = 0; x < Sp; x++) {
      const quer = istWasser(x, y - 1) && istWasser(x, y + 1);
      const laengs = istWasser(x - 1, y) && istWasser(x + 1, y);
      bruecke[y].push(istWegZeichen(raster[y][x]) && (quer || laengs) ? (quer ? 'waagrecht' : 'senkrecht') : null);
    }
  }

  // Deko: was steht auf jedem x?
  const deko = [];
  const wasserFelder = [];
  for (let y = 0; y < Z; y++) {
    for (let x = 0; x < Sp; x++) {
      if (raster[y][x] !== 'x') continue;
      if (wasser[y][x]) { wasserFelder.push({ x: x, y: y }); continue; }
      let art = th.deko[Math.floor(streu(x, y, 41) * th.deko.length)];
      if (istMauer(x, y)) art = 'mauer';
      deko.push({ x: x, y: y, art: art, variante: Math.floor(streu(x, y, 43) * 3) });
    }
  }

  const info = { wasser: wasser, istWasser: istWasser, bruecke: bruecke, deko: deko, wasserFelder: wasserFelder, kern: kern };
  BURG_INFO[schluessel] = info;
  return info;
}

/* ============================================================
   DIE LANDSCHAFT (einmal pro Runde, in kleiner Auflösung)
   ============================================================ */

/* Weiches Rauschen: zwischen festen Zufallspunkten im Abstand »gross«
   wird sanft übergeblendet — so entstehen Grasflecken statt Kästchen */
function rauschen(x, y, gross, n) {
  const gx = x / gross, gy = y / gross;
  const x0 = Math.floor(gx), y0 = Math.floor(gy);
  const fx = gx - x0, fy = gy - y0;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = streu(x0, y0, n), b = streu(x0 + 1, y0, n), c = streu(x0, y0 + 1, n), d = streu(x0 + 1, y0 + 1, n);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
const FARB_ZAHL = {};
function farbZahl(hex) {
  if (!FARB_ZAHL[hex]) {
    const n = parseInt(hex.slice(1), 16);
    FARB_ZAHL[hex] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  return FARB_ZAHL[hex];
}

function baueBurgLandschaft(raster, thema) {
  const th = themaFuer(thema);
  const info = burgInfo(raster, thema);
  const F = BURG_FELD;
  const B = raster[0].length * F, H = raster.length * F;
  const klein = neueLeinwand(B, H);
  const st = klein.getContext('2d');
  const bild = st.createImageData(B, H);
  const d = bild.data;
  const RAND = 3;          // so breit bleibt Gras neben dem Weg
  const ECKE = 7;          // Rundung der Wegecken

  const wegBei = function (x, y) {
    if (y < 0 || y >= raster.length || x < 0 || x >= raster[0].length) return false;
    return istWegZeichen(raster[y][x]);
  };

  function setze(i, hex) {
    const c = farbZahl(hex);
    d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
  }

  function grasFarbe(px, py) {
    const n = rauschen(px, py, 11, 7) * 0.75 + rauschen(px, py, 4, 8) * 0.25;
    let ton = n < 0.36 ? 0 : n < 0.6 ? 1 : n < 0.78 ? 2 : 3;
    const fein = streu(px, py, 1);
    if (fein < 0.035) ton = Math.min(3, ton + 1);       // einzelne Halme
    else if (fein > 0.975) ton = Math.max(0, ton - 1);
    return th.gras[ton];
  }

  function wasserFarbe(px, py) {
    const welle = ((py + ((px >> 3) % 3)) % 6 === 0) && streu(px >> 1, py, 9) < 0.5;
    const tief = rauschen(px, py, 8, 11);
    return welle ? th.wasser[0] : tief < 0.4 ? th.wasser[2] : th.wasser[1];
  }

  /* Wie weit ist ein Punkt im Wegfeld vom Rand des Weges? */
  function wegAbstand(cx, cy, lx, ly) {
    const l = !wegBei(cx - 1, cy), r = !wegBei(cx + 1, cy), o = !wegBei(cx, cy - 1), u = !wegBei(cx, cy + 1);
    let abst = 99;
    if (l) abst = Math.min(abst, lx);
    if (r) abst = Math.min(abst, F - 1 - lx);
    if (o) abst = Math.min(abst, ly);
    if (u) abst = Math.min(abst, F - 1 - ly);
    const rund = function (ex, ey) { return ECKE - Math.hypot(ECKE - ex - 0.5, ECKE - ey - 0.5); };
    if (l && o && lx < ECKE && ly < ECKE) abst = Math.min(abst, rund(lx, ly));
    if (r && o && F - 1 - lx < ECKE && ly < ECKE) abst = Math.min(abst, rund(F - 1 - lx, ly));
    if (l && u && lx < ECKE && F - 1 - ly < ECKE) abst = Math.min(abst, rund(lx, F - 1 - ly));
    if (r && u && F - 1 - lx < ECKE && F - 1 - ly < ECKE) abst = Math.min(abst, rund(F - 1 - lx, F - 1 - ly));
    return abst;
  }

  function wegInnen(cx, cy, lx, ly, px, py) {
    const n = streu(px, py, 5);
    if (th.wegArt === 'pflaster') {
      const reihe = Math.floor(ly / 3);
      const fuge = ly % 3 === 0 || (lx + (reihe % 2) * 2) % 4 === 0;
      return fuge ? th.weg[3] : n < 0.3 ? th.weg[0] : n > 0.85 ? th.weg[2] : th.weg[1];
    }
    if (th.wegArt === 'steg') {
      const waagrecht = wegBei(cx - 1, cy) || wegBei(cx + 1, cy);
      const fuge = waagrecht ? lx % 4 === 0 : ly % 4 === 0;
      return fuge ? th.weg[3] : n < 0.15 ? th.weg[0] : th.weg[1];
    }
    if (n < 0.06) return th.weg[0];
    if (n > 0.95) return th.weg[2];
    // zwei Fahrrinnen
    const grob = streu(px >> 1, py >> 1, 13);
    return grob < 0.12 ? th.weg[2] : th.weg[1];
  }

  for (let py = 0; py < H; py++) {
    for (let px = 0; px < B; px++) {
      const i = (py * B + px) * 4;
      const cx = (px / F) | 0, cy = (py / F) | 0, lx = px % F, ly = py % F;
      const c = raster[cy][cx];

      if (info.wasser[cy][cx]) {
        // Ufer, wo das Wasser an Land stößt (nicht an Brücken)
        const land = function (x, y) { return !info.istWasser(x, y) && !(info.bruecke[y] && info.bruecke[y][x]); };
        const u = Math.min(land(cx - 1, cy) ? lx : 99, land(cx + 1, cy) ? F - 1 - lx : 99,
                           land(cx, cy - 1) ? ly : 99, land(cx, cy + 1) ? F - 1 - ly : 99);
        const zacke = streu(px, py, 17) < 0.35 ? 1 : 0;
        setze(i, u < 1 + zacke ? th.ufer : u < 2 + zacke ? th.wasser[3] : wasserFarbe(px, py));
        continue;
      }

      if (istWegZeichen(c)) {
        const abst = wegAbstand(cx, cy, lx, ly) + (streu(px, py, 3) < 0.3 ? -0.6 : 0);
        const bruecke = info.bruecke[cy][cx];
        if (abst < RAND) {
          setze(i, bruecke ? wasserFarbe(px, py) : abst > RAND - 1 ? th.gras[3] : grasFarbe(px, py));
        } else if (bruecke) {
          const waagrecht = bruecke === 'waagrecht';
          const fuge = waagrecht ? lx % 3 === 0 : ly % 3 === 0;
          setze(i, abst < RAND + 1 ? BF.holz[3] : fuge ? BF.holz[2] : streu(px, py, 19) < 0.2 ? BF.holz[0] : BF.holz[1]);
        } else if (abst < RAND + 1 && th.wegArt !== 'steg') {
          setze(i, th.weg[3]);
        } else if (abst < RAND + 2 && th.wegArt !== 'steg') {
          setze(i, th.weg[2]);
        } else if (th.wegArt === 'steg' && abst < RAND + 1) {
          setze(i, BF.holz[3]);
        } else {
          setze(i, wegInnen(cx, cy, lx, ly, px, py));
        }
        continue;
      }

      // Wiese — mit ein paar Blümchen und zarten Ecken an den Bauplätzen
      let farbe = grasFarbe(px, py);
      if (c === '.') {
        // ein helles Pünktchen in jeder Ecke eines Bauplatzes — ganz zart
        if ((lx === 1 || lx === F - 2) && (ly === 1 || ly === F - 2)) farbe = th.gras[0];
        else if (th.blumen && streu(px, py, 23) < (th.blumenDichte || 0.004)) farbe = th.blumen[Math.floor(streu(px, py, 29) * th.blumen.length)];
      }
      setze(i, farbe);
    }
  }
  st.putImageData(bild, 0, 0);

  // Geländer an den Brücken
  for (let y = 0; y < raster.length; y++) {
    for (let x = 0; x < raster[0].length; x++) {
      const art = info.bruecke[y][x];
      if (!art) continue;
      st.fillStyle = BF.holz[3];
      if (art === 'waagrecht') { st.fillRect(x * F, y * F + 2, F, 1); st.fillRect(x * F, y * F + F - 3, F, 1); }
      else { st.fillRect(x * F + 2, y * F, 1, F); st.fillRect(x * F + F - 3, y * F, 1, F); }
    }
  }

  // Höhlen an den Starts
  for (let y = 0; y < raster.length; y++) {
    for (let x = 0; x < raster[0].length; x++) {
      if (raster[y][x] === 'S') st.drawImage(burgHoehle(), x * F - 2, y * F - 4);
    }
  }

  // Deko von oben nach unten, damit vordere Bäume die hinteren verdecken
  const deko = info.deko.slice().sort(function (a, b) { return a.y - b.y || a.x - b.x; });
  for (const dk of deko) {
    if (dk.art === 'mauer') { maleMauer(st, raster, dk.x, dk.y); continue; }
    const sprite = burgDeko(dk.art, dk.variante);
    // Schatten nach rechts unten
    st.fillStyle = 'rgba(0, 0, 0, 0.22)';
    pixelStift(st).d(dk.x * F + 12, dk.y * F + 16, 7, 2.6, 'rgba(0, 0, 0, 0.22)');
    st.drawImage(sprite, dk.x * F + (F - sprite.width) / 2, dk.y * F + F - sprite.height + 1);
  }
  return { bild: klein, info: info };
}

/* Burgmauer — Steine, oben Zinnen; zu den Nachbarmauern hin ohne Rand */
function maleMauer(st, raster, x, y) {
  const F = BURG_FELD, S = BF.stein;
  const mauer = function (xx, yy) { return yy >= 0 && yy < raster.length && xx >= 0 && xx < raster[0].length && raster[yy][xx] === 'x'; };
  const x0 = x * F, y0 = y * F;
  st.fillStyle = S[1];
  st.fillRect(x0, y0 + 4, F, F - 4);
  st.fillStyle = S[2];
  for (let yy = y0 + 7; yy < y0 + F; yy += 4) st.fillRect(x0, yy, F, 1);
  for (let yy = y0 + 4, n = 0; yy < y0 + F; yy += 4, n++) {
    for (let xx = x0 + (n % 2 ? 2 : 6); xx < x0 + F; xx += 8) st.fillRect(xx, yy, 1, 3);
  }
  // Mauerkrone mit Zinnen
  st.fillStyle = S[0];
  st.fillRect(x0, y0 + 3, F, 2);
  for (let xx = x0; xx < x0 + F; xx += 6) st.fillRect(xx, y0, 4, 3);
  st.fillStyle = BF.umriss;
  if (!mauer(x - 1, y)) st.fillRect(x0, y0, 1, F);
  if (!mauer(x + 1, y)) st.fillRect(x0 + F - 1, y0, 1, F);
  if (!mauer(x, y + 1)) st.fillRect(x0, y0 + F - 1, F, 1);
  st.fillStyle = 'rgba(0, 0, 0, 0.25)';
  if (!mauer(x, y + 1)) st.fillRect(x0 + 1, y0 + F, F, 2);
}

/* ---------- Bilder für die Landschaft (gemerkt) ---------- */
const DEKO_BILDER = {};

function burgDeko(art, variante) {
  const schluessel = art + ':' + variante;
  if (DEKO_BILDER[schluessel]) return DEKO_BILDER[schluessel];
  const v = variante;
  let bild;
  const baum = function (farben, groesse) {
    const g = groesse;
    return pixelBild(26, 26, function (p) {
      p.r(12, 18, 3, 6, BF.holz[2]); p.p(12, 19, BF.holz[1]); p.p(14, 23, BF.holz[3]);
      // mehrere Laub-Kugeln, damit die Krone nicht rund wie ein Lolli ist
      p.d(13, 12, 8.6 * g, 7.4 * g, farben[3]);
      p.d(8.5, 12, 4.6 * g, 4.4 * g, farben[3]);
      p.d(17.5, 12.5, 4.6 * g, 4.2 * g, farben[3]);
      p.d(12.5, 10.5, 7.4 * g, 6.4 * g, farben[2]);
      p.d(9, 11, 3.8 * g, 3.4 * g, farben[2]);
      p.d(11.5, 9, 5.4 * g, 4.4 * g, farben[1]);
      p.d(15.5, 10, 3.2 * g, 2.6 * g, farben[1]);
      p.d(10, 7, 2.4 * g, 1.8 * g, farben[0]);
      p.p(14, 7, farben[0]); p.p(7, 10, farben[0]);
      p.p(16, 14, farben[3]); p.p(9, 15, farben[3]); p.p(12, 13, farben[2]);
    });
  };
  if (art === 'baum') {
    bild = baum([['#b4e06a', '#78bf3c', '#4f8f28', '#2f5c18'], ['#c4e87a', '#8acb48', '#5c9a30', '#36661c'],
                 ['#a8d860', '#6cb238', '#468424', '#2a5416']][v], [1, 0.92, 1.05][v]);
  } else if (art === 'baumDunkel') {
    bild = baum(['#6aa048', '#4a7e34', '#335e24', '#1e3c16'], 0.95);
  } else if (art === 'herbstbaum') {
    bild = baum([['#ffd46a', '#f29a2e', '#c4641c', '#7a3a12'], ['#ff9a6a', '#e0503a', '#a83424', '#6a1e14'],
                 ['#fff09a', '#e8c43a', '#b48a1e', '#6e5210']][v], [1, 0.95, 1.02][v]);
  } else if (art === 'tanne' || art === 'schneetanne') {
    const schnee = art === 'schneetanne';
    const G = ['#5c9a48', '#3e7a36', '#2a5a28', '#183a1a'];
    bild = pixelBild(22, 28, function (p) {
      p.r(10, 22, 2, 5, BF.holz[2]);
      for (let stufe = 0; stufe < 3; stufe++) {
        const oben = 2 + stufe * 6, breite = 4 + stufe * 2.6 + v * 0.4;
        for (let y = 0; y < 9; y++) {
          const halb = Math.round((y + 1) / 9 * breite);
          p.r(11 - halb, oben + y, halb * 2, 1, y % 3 === 2 ? G[3] : G[2]);
          p.p(11 - halb, oben + y, G[1]);
          if (schnee && y < 2) p.r(11 - halb, oben + y, halb * 2, 1, '#ffffff');
        }
      }
      p.p(10, 3, G[0]);
    });
  } else if (art === 'fels' || art === 'schneefels') {
    const S = BF.stein;
    bild = pixelBild(22, 18, function (p) {
      p.d(11, 11, 8 - v, 5.5, S[2]);
      p.d(10, 10, 6.6 - v, 4.4, S[1]);
      p.d(8, 8.5, 3, 2, S[0]);
      p.p(14, 13, S[3]); p.p(15, 12, S[3]);
      if (v === 2) { p.d(17, 13, 2.6, 2, S[2]); p.p(16, 12, S[1]); }
      if (art === 'schneefels') { p.d(10, 7.8, 5, 1.8, '#ffffff'); p.p(14, 9, '#ffffff'); }
      else p.d(6, 12, 2, 1.2, '#7aa040');
    });
  } else if (art === 'birke') {
    bild = baum(['#e8f09a', '#b8d860', '#86b23e', '#56802a'], [0.78, 0.72, 0.84][v]);
    // weißer Stamm mit schwarzen Flecken
    const st = bild.getContext('2d');
    st.fillStyle = BF.umriss; st.fillRect(11, 17, 5, 8);
    st.fillStyle = '#f4f0e6'; st.fillRect(12, 18, 3, 6);
    st.fillStyle = '#2a2420'; st.fillRect(12, 19, 2, 1); st.fillRect(13, 22, 2, 1);
  } else if (art === 'palme') {
    const G = BF.gruen;
    bild = pixelBild(26, 28, function (p) {
      for (let i = 0; i < 14; i++) p.r(12 + Math.round(Math.sin(i / 5) * 2 * (v - 1)), 12 + i, 3, 1, i % 3 ? BF.holz[1] : BF.holz[2]);
      p.l(13, 10, 3, 6, G[2]); p.l(13, 10, 23, 6, G[2]); p.l(13, 10, 5, 15, G[2]); p.l(13, 10, 21, 15, G[2]);
      p.l(13, 9, 4, 5, G[1]); p.l(13, 9, 22, 5, G[1]); p.l(13, 10, 13, 3, G[1]); p.l(14, 10, 14, 3, G[2]);
      p.r(4, 6, 3, 2, G[1]); p.r(19, 6, 3, 2, G[1]); p.r(5, 14, 2, 2, G[2]); p.r(19, 14, 2, 2, G[2]);
      p.d(13, 11, 2, 1.6, '#7a4a20'); p.p(12, 12, '#7a4a20'); p.p(15, 12, '#7a4a20');   // Kokosnüsse
    });
  } else if (art === 'lavafels') {
    bild = pixelBild(22, 18, function (p) {
      p.d(11, 11, 8 - v * 0.6, 5.5, '#2e2622');
      p.d(10, 10, 6.6 - v * 0.6, 4.4, '#463c36');
      p.d(8, 8.5, 2.6, 1.6, '#5e544c');
      p.l(9, 12, 12, 10, '#ff6a1e'); p.p(13, 10, '#ffb02e'); p.p(7, 13, '#c83214');
      if (v !== 1) { p.l(13, 13, 15, 12, '#ff6a1e'); }
    });
  } else if (art === 'busch') {
    const G = BF.gruen;
    bild = pixelBild(20, 16, function (p) {
      p.d(10, 9, 7.5, 5.2, G[3]);
      p.d(9, 8.4, 6.4, 4.2, G[2]);
      p.d(8, 7, 3.4, 2.2, G[1]);
      if (v === 1) { p.p(12, 8, '#e0483a'); p.p(7, 10, '#e0483a'); p.p(13, 11, '#e0483a'); }
      if (v === 2) { p.p(11, 7, '#ffffff'); p.p(6, 9, '#ffffff'); }
    });
  } else if (art === 'schilf') {
    bild = pixelBild(20, 22, function (p) {
      p.d(10, 18, 8, 3, '#4a6a50');
      for (let i = 0; i < 6; i++) {
        const x = 4 + i * 2.4 + (v * 0.7), h = 8 + ((i * 5 + v) % 4) * 2;
        p.r(x, 19 - h, 1, h, i % 2 ? '#6e8a3a' : '#8aa848');
        if (i % 2 === 0) p.r(x, 19 - h, 1, 3, '#7a4a20');
      }
    });
  } else {
    bild = pixelBild(4, 4, function () {});
  }
  DEKO_BILDER[schluessel] = bild;
  return bild;
}

let HOEHLEN_BILD = null;
function burgHoehle() {
  if (HOEHLEN_BILD) return HOEHLEN_BILD;
  const S = BF.stein;
  HOEHLEN_BILD = pixelBild(24, 24, function (p) {
    p.d(12, 13, 11, 9, S[2]);
    p.d(11, 11.5, 9.6, 7.6, S[1]);
    p.d(8, 8, 4, 2.6, S[0]);
    p.p(17, 9, S[0]); p.p(5, 15, S[3]); p.p(19, 17, S[3]);
    p.d(12, 15.5, 5, 5, '#120c08');            // dunkles Loch
    p.r(7, 15, 10, 6, '#120c08');
    p.d(12, 15, 3.6, 3.6, '#1f1610');
    p.d(5, 18, 2, 1.2, '#6f9a3a'); p.d(19, 19, 2.2, 1.2, '#6f9a3a');   // Moos
  });
  return HOEHLEN_BILD;
}

/* Die Landschaft auf die große Leinwand bringen (ohne Glätten) */
function vergroessere(klein) {
  const gross = neueLeinwand(BREITE, HOEHE);
  const g = gross.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(klein, 0, 0, BREITE, HOEHE);
  return gross;
}

function baueBurgHintergrund(karte) {
  const land = baueBurgLandschaft(karte.raster, karte.thema);
  const gross = vergroessere(land.bild);
  const g = gross.getContext('2d');
  // Ganz leicht dunklere Ränder — der Blick geht in die Mitte
  const vignette = g.createRadialGradient(BREITE / 2, HOEHE / 2, HOEHE * 0.5, BREITE / 2, HOEHE / 2, BREITE * 0.65);
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(1, 'rgba(20, 12, 0, 0.32)');
  g.fillStyle = vignette;
  g.fillRect(0, 0, BREITE, HOEHE);
  return gross;
}

/* ============================================================
   WAS SICH BEWEGT
   ============================================================ */
const BURG = {
  teilchen: [],        // Wetter: Blätter, Flocken, Glühwürmchen, Falter
  blick: {},           // in welche Richtung ein Rabauke zuletzt lief (nach id)
  hoehlenGlut: 0       // eine neue Welle: die Augen in den Höhlen leuchten auf
};

/* Ein Pünktchen in Pixelgröße auf die große Leinwand */
function px3(st, x, y, farbe, groesse) {
  st.fillStyle = farbe;
  const g = (groesse || 1) * PIXEL;
  st.fillRect(Math.round(x / PIXEL) * PIXEL, Math.round(y / PIXEL) * PIXEL, g, g);
}

function burgUmgebung(st, szene) {
  const karte = szene.karte, zeit = szene.zeit;
  const info = burgInfo(karte.raster, karte.thema);
  const th = themaFuer(karte.thema);

  // Glitzern auf dem Wasser
  if (th.wasser) {
    for (const f of info.wasserFelder) {
      for (let i = 0; i < 2; i++) {
        const phase = (zeit * 0.7 + streu(f.x, f.y, 50 + i)) % 1;
        if (phase > 0.5) continue;
        const x = f.x * FELD + 9 + streu(f.x, f.y, 60 + i) * 36 + phase * 12;
        const y = f.y * FELD + 9 + streu(f.x, f.y, 70 + i) * 38;
        st.globalAlpha = Math.max(0, 0.8 - phase * 1.4);
        px3(st, x, y, th.glitzer || '#ffffff');
        st.globalAlpha = Math.max(0, 0.5 - phase);
        px3(st, x + 3, y, th.glitzer || '#ffffff');
        st.globalAlpha = 1;
      }
    }
  }

  // Wolkenschatten ziehen langsam über das Land
  st.save();
  st.fillStyle = th.wetter === 'schnee' ? 'rgba(40, 60, 90, 0.07)' : 'rgba(10, 20, 0, 0.09)';
  for (let i = 0; i < 3; i++) {
    const breite = 260 + i * 70;
    const x = ((zeit * (10 + i * 3) + i * 420) % (BREITE + breite * 2)) - breite;
    const y = 90 + i * 170 + Math.sin(zeit * 0.1 + i) * 20;
    st.beginPath();
    st.ellipse(x, y, breite / 2, 60 + i * 10, 0, 0, Math.PI * 2);
    st.ellipse(x + breite * 0.3, y - 30, breite / 3, 50, 0, 0, Math.PI * 2);
    st.fill();
  }
  st.restore();
}

/* Augen in der Höhle, die ab und zu blinzeln */
function burgStart(st, fx, fy, zeit) {
  const x = fx * FELD, y = fy * FELD;
  const glut = BURG.hoehlenGlut;
  const auf = ((zeit * 0.6 + fx * 0.37 + fy * 0.21) % 3) > 0.15;
  if (!auf) return;
  const schaut = Math.sin(zeit * 0.8 + fx) > 0 ? 3 : 0;
  const farbe = glut > 0 ? '#ff9a3a' : '#ffe27a';
  px3(st, x - 9 + schaut, y + 9, farbe);
  px3(st, x + 3 + schaut, y + 9, farbe);
  if (glut > 0) {
    st.fillStyle = 'rgba(255, 154, 58, ' + (glut * 0.35).toFixed(2) + ')';
    st.fillRect(x - 15, y + 3, 30, 18);
  }
}

/* Der Kronschatz: eine Truhe mit Goldhaufen — je weniger Herzen, desto kleiner */
const SCHATZ_BILDER = {};
function schatzBild(stufe) {
  if (SCHATZ_BILDER[stufe]) return SCHATZ_BILDER[stufe];
  const H = BF.holz, G = BF.gold;
  const M = BF.metall;
  SCHATZ_BILDER[stufe] = pixelBild(22, 22, function (p) {
    // offener Deckel hinten
    p.r(3, 3, 16, 6, H[2]);
    p.r(4, 4, 14, 4, '#3a2410');
    p.r(3, 3, 16, 1, M[2]);
    p.r(6, 3, 2, 6, M[2]); p.r(14, 3, 2, 6, M[2]);
    // Gold in der Truhe — je mehr Herzen, desto höher
    if (stufe > 0) {
      const hoch = 1 + stufe;
      p.d(11, 11, 7.4, hoch, G[3]);
      p.d(11, 10.6, 6.6, hoch - 0.4, G[2]);
      p.d(10, 10.4 - hoch * 0.3, 4.4, Math.max(1, hoch * 0.6), G[1]);
      for (let i = 0; i < stufe * 2; i++) {
        const mx = 6 + (i * 7) % 11, my = 11 - (i % 2) - Math.floor(stufe * 0.7);
        p.p(mx, my, G[0]); p.p(mx + 1, my + 1, G[3]);
      }
      if (stufe >= 3) { p.p(8, 11 - stufe, '#ff5a4a'); p.p(14, 11 - stufe + 1, '#5ab0ff'); }
      if (stufe >= 4) p.p(11, 11 - stufe - 1, '#7aff8a');
    }
    // Vorderseite der Truhe
    p.r(3, 11, 16, 9, H[1]);
    p.r(3, 11, 16, 1, H[0]);
    p.r(3, 14, 16, 1, H[2]); p.r(3, 17, 16, 1, H[2]);
    p.r(3, 19, 16, 1, H[3]);
    p.r(6, 11, 2, 9, M[2]); p.r(6, 11, 1, 9, M[1]);
    p.r(14, 11, 2, 9, M[2]); p.r(14, 11, 1, 9, M[1]);
    p.r(10, 13, 2, 3, G[1]); p.p(10, 13, G[0]); p.p(11, 15, H[3]);   // Schloss
  });
  return SCHATZ_BILDER[stufe];
}

function burgKern(st, kern, zeit, ansicht) {
  const x = kern.x * FELD, y = kern.y * FELD;
  const herzen = ansicht ? ansicht.herzen : 20;
  const stufe = herzen <= 0 ? 0 : Math.min(4, Math.ceil(herzen / 5));
  const bild = schatzBild(stufe);
  st.save();
  st.imageSmoothingEnabled = false;
  st.fillStyle = 'rgba(0, 0, 0, 0.25)';
  st.beginPath();
  st.ellipse(x + 3, y + 22, 30, 8, 0, 0, Math.PI * 2);
  st.fill();
  st.drawImage(bild, x - 33, y - 39, bild.width * PIXEL, bild.height * PIXEL);
  // Funkeln
  if (stufe > 0) {
    for (let i = 0; i < 3; i++) {
      const phase = (zeit * 0.9 + i * 0.33) % 1;
      if (phase > 0.35) continue;
      const fx = x - 15 + streu(i, Math.floor(zeit * 0.9 + i * 0.33), 3) * 30, fy = y - 12 + streu(i, Math.floor(zeit), 5) * 9;
      px3(st, fx, fy, '#ffffff');
      px3(st, fx - 3, fy, 'rgba(255,255,255,0.6)'); px3(st, fx + 3, fy, 'rgba(255,255,255,0.6)');
      px3(st, fx, fy - 3, 'rgba(255,255,255,0.6)'); px3(st, fx, fy + 3, 'rgba(255,255,255,0.6)');
    }
  }
  st.restore();
}

/* ============================================================
   TÜRME
   ============================================================ */
function burgTurm(st, t, farbe, zeit, avatar, deckkraft) {
  const stufe = t.stufe || 0;
  const bild = burgTurmBild(t.typ, stufe, farbe);
  const x0 = t.x * FELD + (FELD - TURM_B * PIXEL) / 2;
  const y0 = t.y * FELD + FELD - TURM_H * PIXEL - 3;
  const mx = t.x * FELD + FELD / 2;

  st.save();
  st.globalAlpha = deckkraft;
  st.imageSmoothingEnabled = false;
  // Schatten
  st.fillStyle = 'rgba(0, 0, 0, 0.28)';
  st.fillRect(x0 + 9, y0 + TURM_H * PIXEL - 6, TURM_B * PIXEL - 12, 6);
  st.drawImage(bild, x0, y0, TURM_B * PIXEL, TURM_H * PIXEL);

  // Was sich an den Türmen bewegt
  const P = function (lx, ly, f, g) { px3(st, x0 + lx * PIXEL, y0 + ly * PIXEL, f, g); };
  if (t.typ === 'muehle') {
    const w = zeit * 1.6, nx = x0 + 8 * PIXEL, ny = y0 + 5 * PIXEL;
    for (let i = 0; i < 4; i++) {
      const a = w + i * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a);
      const qx = Math.cos(a + 1.57), qy = Math.sin(a + 1.57);
      for (let r = 3; r <= 8; r++) {
        const fx = nx + ca * r * PIXEL, fy = ny + sa * r * PIXEL;
        px3(st, fx + qx * PIXEL * 1.5, fy + qy * PIXEL * 1.5, BF.umriss);
        px3(st, fx + qx * PIXEL * 0.6, fy + qy * PIXEL * 0.6, r % 2 ? '#ffffff' : '#e8e0cc');
      }
      for (let r = 1; r <= 8; r++) px3(st, nx + ca * r * PIXEL, ny + sa * r * PIXEL, BF.holz[3]);
    }
    px3(st, nx - PIXEL, ny - PIXEL, BF.holz[2], 2);
  } else if (t.typ === 'leuchtfeuer') {
    const fl = Math.sin(zeit * 13) > 0 ? 1 : 0;
    P(6 + fl, 3, '#ff7a2e'); P(7, 2, '#ffb02e'); P(8, 3 - fl, '#ffb02e'); P(9 - fl, 3, '#ff7a2e');
    P(7 + fl, 1, '#ffe27a'); P(8, 2, '#fff2a8'); P(7, 3, '#ffe27a'); P(8, 3, '#ffffff');
    st.fillStyle = 'rgba(255, 200, 90, ' + (0.12 + 0.05 * fl) + ')';
    st.beginPath();
    st.arc(x0 + 8 * PIXEL, y0 + 3 * PIXEL, 26, 0, Math.PI * 2);
    st.fill();
  } else if (t.typ === 'gewitter') {
    // eine kleine dunkle Wolke schwebt über der Kugel
    const wy = y0 - 9 + Math.sin(zeit * 2 + t.x) * 2;
    st.fillStyle = '#5a5870';
    st.fillRect(x0 + 9, wy, 30, 9); st.fillRect(x0 + 15, wy - 6, 18, 6);
    st.fillStyle = '#7c7a92';
    st.fillRect(x0 + 12, wy - 3, 9, 3); st.fillRect(x0 + 18, wy - 6, 9, 3);
    if (((zeit * 2.3 + t.x * 0.7) % 1) < 0.08) { st.fillStyle = '#fff6a0'; st.fillRect(x0 + 21, wy + 9, 3, 6); }
  } else if (t.typ === 'drache') {
    const glut = 0.5 + 0.5 * Math.sin(zeit * 6 + t.x);
    P(10, 5, glut > 0.5 ? '#ffb02e' : '#e0602a');
    P(11, 5, glut > 0.7 ? '#ffe27a' : '#ff7a2e');
  } else if (t.typ === 'mine') {
    const w = zeit * 2.2, nx = x0 + 8 * PIXEL + 1, ny = y0 + 3 * PIXEL;
    for (let i = 0; i < 3; i++) {
      const a = w + i * 2.094;
      px3(st, nx + Math.cos(a) * 6, ny + Math.sin(a) * 6, BF.holz[2]);
      px3(st, nx + Math.cos(a + 1.05) * 6, ny + Math.sin(a + 1.05) * 6, BF.holz[1]);
    }
    px3(st, nx, ny, BF.metall[2]);
  } else if (t.typ === 'eis') {
    if (((zeit * 0.8 + t.x * 0.3) % 1) < 0.2) { P(6, 2, '#ffffff'); P(5, 2, 'rgba(255,255,255,0.6)'); P(7, 2, 'rgba(255,255,255,0.6)'); }
  }

  // Ganz oben: ein Wimpel in der Farbe des Kindes
  if (stufe >= 2) {
    const sx = x0 + PIXEL, sy = y0 - 6;
    st.fillStyle = BF.holz[3];
    st.fillRect(sx, sy, PIXEL, 21);
    const welle = Math.floor(zeit * 6 + t.x) % 2;
    st.fillStyle = farbe;
    st.fillRect(sx + 3, sy, 12, 6);
    st.fillRect(sx + 15, sy + welle * 3, 6, 3);
    st.fillStyle = BF.gold[1];
    st.fillRect(sx, sy - 3, PIXEL, PIXEL);
  }

  // Stufen-Pünktchen unten rechts
  for (let i = 0; i <= stufe; i++) {
    st.fillStyle = BF.umriss;
    st.fillRect(x0 + 36 + i * 6 - 1, y0 + TURM_H * PIXEL - 7, 5, 5);
    st.fillStyle = BF.gold[1];
    st.fillRect(x0 + 36 + i * 6, y0 + TURM_H * PIXEL - 6, 3, 3);
  }
  st.restore();

  if (avatar) {
    st.save();
    st.globalAlpha = deckkraft;
    st.font = '15px system-ui, sans-serif';
    st.textAlign = 'center';
    st.textBaseline = 'middle';
    st.fillText(avatar, mx + 19, t.y * FELD + 8);
    st.restore();
  }
}

/* ============================================================
   RABAUKEN
   ============================================================ */
function burgWesen(st, g, p, q, zeit, blitz) {
  const daten = NEON_KARTEN.GLITCHIES[g.typ];
  const fliegt = !!daten.schwebt;
  const tempo = fliegt ? 9 : daten.tempo > 2 ? 10 : 6;
  const schritt = Math.floor(zeit * tempo + g.id * 0.5) % 2;
  const b = burgWesenBild(g.typ, schritt);

  // Blickrichtung: nach links gespiegelt; senkrecht bleibt die letzte
  const dx = q.x - p.x;
  if (dx < -0.01) BURG.blick[g.id] = -1;
  else if (dx > 0.01) BURG.blick[g.id] = 1;
  const richtung = BURG.blick[g.id] || 1;

  const x = p.x * FELD, y = p.y * FELD;
  const breite = b.b * PIXEL, hoehe = b.h * PIXEL;
  const huepf = fliegt ? 18 + Math.round(Math.sin(zeit * 4 + g.id) * 1.5) * PIXEL : schritt * PIXEL;
  const unten = y + Math.min(15, hoehe * 0.42);

  st.save();
  st.imageSmoothingEnabled = false;
  // Schatten
  st.fillStyle = fliegt ? 'rgba(0, 0, 0, 0.18)' : 'rgba(0, 0, 0, 0.3)';
  st.beginPath();
  st.ellipse(x, unten, breite * (fliegt ? 0.28 : 0.38), 5, 0, 0, Math.PI * 2);
  st.fill();

  // Schleicher sind fast unsichtbar — außer im Licht
  if (daten.getarnt && !g.entdeckt) st.globalAlpha = 0.3 + 0.1 * Math.sin(zeit * 5 + g.id);
  if (g.licht) {
    st.fillStyle = 'rgba(255, 214, 120, 0.28)';
    st.beginPath();
    st.ellipse(x, unten - 2, breite * 0.55, 10, 0, 0, Math.PI * 2);
    st.fill();
  }

  const links = Math.round((x - breite / 2) / PIXEL) * PIXEL;
  const oben = Math.round((unten - hoehe + 3 - huepf) / PIXEL) * PIXEL;
  st.translate(links + breite / 2, 0);
  st.scale(richtung, 1);
  st.drawImage(b.bild, -breite / 2, oben, breite, hoehe);
  if (blitz > 0) {
    st.globalAlpha = 0.8 * blitz;
    st.drawImage(b.weiss, -breite / 2, oben, breite, hoehe);
    st.globalAlpha = 1;
  }
  // Eingefroren (Eisturm): hellblau getönt
  if (g.langsam) {
    st.globalAlpha = 0.5;
    st.drawImage(b.eis, -breite / 2, oben, breite, hoehe);
    st.globalAlpha = 1;
  }
  st.restore();

  st.save();
  const mitte = oben + hoehe / 2;
  if (daten.getarnt && !g.entdeckt) st.globalAlpha = 0.35;

  // Holzschild des Schildknappen — mit so vielen Nieten, wie es noch Treffer hält
  if (g.schild > 0) {
    const sx = x + richtung * breite * 0.28 - 9, sy = mitte - 6;
    st.fillStyle = BF.umriss; st.fillRect(sx - 3, sy - 3, 24, 27);
    st.fillStyle = BF.holz[1]; st.fillRect(sx, sy, 18, 21);
    st.fillStyle = BF.holz[0]; st.fillRect(sx, sy, 6, 21);
    st.fillStyle = BF.metall[2]; st.fillRect(sx, sy + 9, 18, 3);
    for (let i = 0; i < g.schild; i++) { st.fillStyle = BF.gold[1]; st.fillRect(sx + 3 + i * 5, sy + 3, 3, 3); }
  }

  // Eiskristalle glitzern um Eingefrorene
  if (g.langsam) {
    const t = Math.floor(zeit * 4) % 2;
    px3(st, links + 3 + t * 3, oben + 6, '#ffffff');
    px3(st, links + breite - 6, oben + hoehe - 12 + t * 3, '#c4ecff');
    px3(st, links + breite / 2, oben - 3, '#ffffff');
  }

  // Im Netz gefangen: ein Pixel-Netz über dem Rabauken
  if (g.gefangen) {
    const ng = Math.min(36, Math.max(24, breite - 6)), nx = Math.round((x - ng / 2) / PIXEL) * PIXEL, ny = Math.round((mitte - ng / 2) / PIXEL) * PIXEL;
    st.fillStyle = 'rgba(240, 228, 190, 0.9)';
    for (let i = 0; i <= ng; i += 9) {
      st.fillRect(nx + i, ny, 2, ng);
      st.fillRect(nx, ny + i, ng, 2);
    }
    st.fillStyle = BF.holz[1];
    st.fillRect(nx - 3, ny - 3, 6, 6); st.fillRect(nx + ng - 3, ny - 3, 6, 6);
  }

  // Lebensbalken wie in den alten Strategiespielen
  if (g.hp < 100) {
    const lb = Math.max(24, Math.min(42, breite - 6));
    const lx = Math.round(x - lb / 2), ly = oben - 9;
    st.fillStyle = BF.umriss;
    st.fillRect(lx - 2, ly - 2, lb + 4, 8);
    st.fillStyle = '#3a2a1a';
    st.fillRect(lx, ly, lb, 4);
    st.fillStyle = g.hp > 50 ? '#5ad04a' : g.hp > 25 ? '#ffd23f' : '#ff6a3a';
    st.fillRect(lx, ly, Math.round(lb * g.hp / 100 / PIXEL) * PIXEL, 4);
  }
  st.restore();
}

/* ============================================================
   EFFEKTE AUS DEN EREIGNISSEN
   ============================================================ */
function burgStaub(x, y, anzahl, farben, kraft, auf) {
  const teile = [];
  for (let i = 0; i < anzahl; i++) {
    const w = Math.random() * Math.PI * 2, v = (0.3 + Math.random() * 0.7) * kraft;
    teile.push({ x: x, y: y, vx: Math.cos(w) * v, vy: Math.sin(w) * v * 0.6 - (auf || 0),
                 farbe: farben[i % farben.length], g: Math.random() < 0.3 ? 2 : 1 });
  }
  EFFEKTE.push({ art: 'staub', t: 0, dauer: 0.6, teile: teile, schwer: auf ? 140 : -20 });
}

function effektBurg(e, ansicht, karte) {
  const turm = e.turm !== undefined ? ansicht.tuerme.find(function (t) { return t.id === e.turm; }) : null;
  const tx = turm ? (turm.x + 0.5) * FELD : 0, ty = turm ? turm.y * FELD + 14 : 0;
  const zx = e.x * FELD, zy = e.y * FELD;
  const spieler = function (id) { return ansicht.spieler.find(function (s) { return s.id === id; }); };
  const GELD = ' ' + NEON_KARTEN.WELTEN.burg.worte.geldSymbol;

  switch (e.art) {
    case 'schuss':      // Bogenturm: ein Pfeil
      if (turm) EFFEKTE.push({ art: 'pfeil', t: 0, dauer: 0.16, von: [tx, ty], nach: [zx, zy - 6], lang: 15, farbe: BF.holz[1] });
      break;
    case 'antenne':     // Balliste: ein dicker Bolzen
      if (turm) {
        EFFEKTE.push({ art: 'pfeil', t: 0, dauer: 0.12, von: [tx, ty - 6], nach: [zx, zy - 6], lang: 27, farbe: BF.holz[2], dick: true });
        EFFEKTE.push({ art: 'ring', t: 0, dauer: 0.3, x: zx, y: zy, r: 22, farbe: '#ffd23f' });
      }
      break;
    case 'blitz':       // Gewitterturm: aus der Wolke
      if (turm) {
        const punkte = [[tx, ty - 24]];
        for (const k of e.kette) punkte.push([k[0] * FELD, k[1] * FELD - 6]);
        EFFEKTE.push({ art: 'blitz', t: 0, dauer: 0.22, punkte: zacken(punkte), farbe: '#fff6a0' });
      }
      break;
    case 'puls':        // Eisturm: Frost breitet sich aus
      if (turm) {
        const r = NEON_KARTEN.TUERME[turm.typ].stufen[turm.stufe].reichweite * FELD;
        EFFEKTE.push({ art: 'frost', t: 0, dauer: 0.4, x: tx, y: (turm.y + 0.5) * FELD, r: r });
      }
      break;
    case 'disco':       // Rundum-Armbrust: 8 Bolzen
      if (turm) {
        const r = NEON_KARTEN.TUERME[turm.typ].stufen[turm.stufe].reichweite * FELD;
        EFFEKTE.push({ art: 'bolzen', t: 0, dauer: 0.22, x: tx, y: ty + 6, r: r, drehung: e.drehung });
      }
      break;
    case 'konfetti':    // Kanonenturm: Kugel im Bogen, dann Staub
      if (turm) {
        EFFEKTE.push({ art: 'kugel', t: 0, dauer: 0.28, von: [tx + 12, ty], nach: [zx, zy] });
        EFFEKTE.push({ art: 'ring', t: 0, dauer: 0.35, x: zx, y: zy, r: NEON_KARTEN.TUERME[turm.typ].stufen[turm.stufe].flaeche * FELD, farbe: '#c8a060' });
        burgStaub(zx, zy, 12, ['#c8b090', '#a08a6a', '#e8dcc0'], 150);
      }
      break;
    case 'prisma':      // Drachenturm: Feuer — je heißer, desto heller
      if (turm) EFFEKTE.push({ art: 'flamme', t: 0, dauer: 0.26, von: [tx + 15, ty + 3], nach: [zx, zy - 6], hitze: e.hitze });
      break;
    case 'blase':       // Netzwerfer
      if (turm) EFFEKTE.push({ art: 'netzwurf', t: 0, dauer: 0.22, von: [tx, ty], nach: [zx, zy] });
      break;
    case 'spulen':      // Windmühle: ein Windstoß
      if (turm) EFFEKTE.push({ art: 'wind', t: 0, dauer: 0.45, von: [tx, ty], nach: [zx, zy] });
      EFFEKTE.push({ art: 'text', t: 0, dauer: 0.7, x: zx, y: zy - 24, text: '💨', farbe: '#ffffff' });
      break;
    case 'ertrag':      // Goldmine
      if (turm) {
        burgStaub(tx, ty + 24, 8, [BF.gold[1], BF.gold[0], BF.gold[2]], 90, 120);
        EFFEKTE.push({ art: 'text', t: 0, dauer: 1.4, x: tx, y: ty - 12, text: '+' + e.energie + GELD, farbe: '#ffe27a' });
      }
      break;
    case 'schild':      // das Holzschild zerbricht
      burgStaub(zx, zy, 10, [BF.holz[0], BF.holz[1], BF.holz[2]], 160, 100);
      break;
    case 'heilen':
      EFFEKTE.push({ art: 'ring', t: 0, dauer: 0.6, x: zx, y: zy, r: NEON_KARTEN.GLITCHIES.kraeuter.heilt.radius * FELD, farbe: '#a6e05a' });
      burgStaub(zx, zy - 10, 8, ['#a6e05a', '#78bf3c'], 80, 60);
      EFFEKTE.push({ art: 'text', t: 0, dauer: 0.8, x: zx, y: zy - 26, text: '+', farbe: '#c4ff7a' });
      break;
    case 'entstoert': { // verscheucht: Staubwolke und eine Münze für den Schatz
      burgStaub(zx, zy, 14, ['#f0e8d8', '#c8bca8', '#a89c88'], 120, -10);
      if (karte.kern) EFFEKTE.push({ art: 'muenze', t: 0, dauer: 0.8, x: zx, y: zy - 6, zx: karte.kern.x * FELD, zy: karte.kern.y * FELD - 12 });
      if (e.energie) EFFEKTE.push({ art: 'text', t: 0, dauer: 0.9, x: zx, y: zy - 20, text: '+' + e.energie + GELD, farbe: '#ffe27a' });
      break;
    }
    case 'kern':
      beben = 0.25;
      EFFEKTE.push({ art: 'ring', t: 0, dauer: 0.5, x: karte.kern.x * FELD, y: karte.kern.y * FELD, r: 60, farbe: '#ffd23f' });
      burgStaub(karte.kern.x * FELD, karte.kern.y * FELD - 10, 8, [BF.gold[1], BF.gold[0]], 160, 140);
      EFFEKTE.push({ art: 'text', t: 0, dauer: 1.1, x: karte.kern.x * FELD, y: karte.kern.y * FELD - 40,
                     text: '−' + e.schaden + ' ❤️', farbe: '#ffd0c0' });
      break;
    case 'gebaut':
    case 'verbessert':
      if (turm) {
        const sp = spieler(e.spieler);
        burgStaub(tx, (turm.y + 1) * FELD - 6, 12, ['#d8c8a8', '#b8a888'], 120, 30);
        EFFEKTE.push({ art: 'ring', t: 0, dauer: 0.4, x: tx, y: (turm.y + 0.5) * FELD, r: 36, farbe: sp ? sp.farbe : '#ffffff' });
        if (e.art === 'verbessert') {
          EFFEKTE.push({ art: 'text', t: 0, dauer: 1, x: tx, y: ty - 16, text: '⬆️ Stufe ' + (turm.stufe + 1), farbe: '#ffffff' });
        }
      }
      break;
    case 'welle':
      BURG.hoehlenGlut = 1.2;
      break;
    case 'gewonnen':
      if (karte.kern) for (let i = 0; i < 4; i++) burgStaub(karte.kern.x * FELD, karte.kern.y * FELD - 10, 10, [BF.gold[0], BF.gold[1], BF.gold[2]], 220, 200);
      break;
  }
}

/* Die neuen Effekt-Arten der Burg (die Maschine steht in zeichne.js) */
EFFEKT_ARTEN.pfeil = function (st, f, rest) {
  const a = Math.min(1, f.t / f.dauer);
  const x = f.von[0] + (f.nach[0] - f.von[0]) * a, y = f.von[1] + (f.nach[1] - f.von[1]) * a - Math.sin(a * Math.PI) * 10;
  const w = Math.atan2(f.nach[1] - f.von[1], f.nach[0] - f.von[0]);
  st.globalAlpha = 1;
  st.translate(x, y);
  st.rotate(w);
  st.fillStyle = f.farbe;
  st.fillRect(-f.lang, f.dick ? -2 : -1, f.lang, f.dick ? 4 : 3);
  st.fillStyle = BF.metall[1];
  st.fillRect(0, f.dick ? -4 : -3, f.dick ? 8 : 5, f.dick ? 8 : 6);
  st.fillStyle = '#e8e0d0';
  st.fillRect(-f.lang, -4, 4, 8);
};
EFFEKT_ARTEN.kugel = function (st, f) {
  const a = Math.min(1, f.t / (f.dauer * 0.7));
  if (a >= 1) return;
  const x = f.von[0] + (f.nach[0] - f.von[0]) * a;
  const y = f.von[1] + (f.nach[1] - f.von[1]) * a - Math.sin(a * Math.PI) * 40;
  st.globalAlpha = 1;
  st.fillStyle = BF.umriss;
  st.fillRect(Math.round(x) - 6, Math.round(y) - 6, 12, 12);
  st.fillStyle = '#3a3a40';
  st.fillRect(Math.round(x) - 3, Math.round(y) - 6, 9, 9);
  st.fillStyle = '#8a8a96';
  st.fillRect(Math.round(x) - 3, Math.round(y) - 3, 3, 3);
};
EFFEKT_ARTEN.staub = function (st, f, rest, dt) {
  for (const k of f.teile) {
    k.x += k.vx * dt;
    k.y += k.vy * dt;
    k.vy += f.schwer * dt;
    k.vx *= 0.96;
    st.fillStyle = k.farbe;
    const g = k.g * PIXEL;
    st.fillRect(Math.round(k.x / PIXEL) * PIXEL, Math.round(k.y / PIXEL) * PIXEL, g, g);
  }
};
EFFEKT_ARTEN.muenze = function (st, f) {
  const a = f.t / f.dauer;
  const x = f.x + (f.zx - f.x) * a, y = f.y + (f.zy - f.y) * a - Math.sin(a * Math.PI) * 50;
  st.globalAlpha = 1;
  const dreh = Math.floor(f.t * 12) % 2;
  st.fillStyle = BF.umriss;
  st.fillRect(Math.round(x) - (dreh ? 3 : 6), Math.round(y) - 6, dreh ? 9 : 15, 15);
  st.fillStyle = BF.gold[1];
  st.fillRect(Math.round(x) - (dreh ? 0 : 3), Math.round(y) - 3, dreh ? 3 : 9, 9);
  st.fillStyle = BF.gold[0];
  st.fillRect(Math.round(x) - (dreh ? 0 : 3), Math.round(y) - 3, 3, 3);
};
EFFEKT_ARTEN.frost = function (st, f, rest) {
  const radius = f.r * (1 - rest * 0.75);
  const n = 24;
  for (let i = 0; i < n; i++) {
    const w = i / n * Math.PI * 2;
    px3(st, f.x + Math.cos(w) * radius, f.y + Math.sin(w) * radius * 0.8, i % 3 ? '#c4ecff' : '#ffffff');
  }
  st.globalAlpha = rest * 0.25;
  st.fillStyle = '#c4ecff';
  st.beginPath();
  st.ellipse(f.x, f.y, radius, radius * 0.8, 0, 0, Math.PI * 2);
  st.fill();
};
EFFEKT_ARTEN.bolzen = function (st, f) {
  const a = Math.min(1, f.t / f.dauer);
  st.globalAlpha = 1;
  for (let k = 0; k < 8; k++) {
    const w = k * Math.PI / 4 + (f.drehung ? Math.PI / 8 : 0);
    const r = 10 + (f.r - 10) * a;
    st.save();
    st.translate(f.x + Math.cos(w) * r, f.y + Math.sin(w) * r);
    st.rotate(w);
    st.fillStyle = BF.holz[1];
    st.fillRect(-12, -1, 12, 3);
    st.fillStyle = BF.metall[1];
    st.fillRect(0, -2, 4, 5);
    st.restore();
  }
};
EFFEKT_ARTEN.flamme = function (st, f, rest) {
  const farben = ['#e0502a', '#ff7a2e', '#ffb02e', '#ffe27a', '#fff6d0'];
  const heiss = Math.min(4, f.hitze || 0);
  const dx = f.nach[0] - f.von[0], dy = f.nach[1] - f.von[1];
  const n = 12;
  for (let i = 0; i <= n; i++) {
    const a = i / n;
    const breite = 1 + Math.floor(a * (2 + heiss * 0.5));
    const wackel = (Math.random() - 0.5) * 8 * a;
    const farbe = farben[Math.min(4, Math.floor((1 - a) * 2 + heiss * 0.6 + Math.random()))];
    px3(st, f.von[0] + dx * a + wackel, f.von[1] + dy * a + wackel, farbe, breite);
  }
};
EFFEKT_ARTEN.netzwurf = function (st, f) {
  const a = Math.min(1, f.t / f.dauer);
  const x = f.von[0] + (f.nach[0] - f.von[0]) * a, y = f.von[1] + (f.nach[1] - f.von[1]) * a - Math.sin(a * Math.PI) * 26;
  const g = 6 + a * 14;
  st.globalAlpha = 1;
  st.strokeStyle = '#efe4c0';
  st.lineWidth = 2;
  st.strokeRect(x - g, y - g, g * 2, g * 2);
  st.beginPath();
  st.moveTo(x - g, y); st.lineTo(x + g, y);
  st.moveTo(x, y - g); st.lineTo(x, y + g);
  st.stroke();
};
EFFEKT_ARTEN.wind = function (st, f, rest) {
  const a = f.t / f.dauer;
  const dx = f.nach[0] - f.von[0], dy = f.nach[1] - f.von[1];
  const laenge = Math.hypot(dx, dy) || 1;
  const qx = -dy / laenge, qy = dx / laenge;
  for (let s = -1; s <= 1; s++) {
    for (let i = 0; i < 5; i++) {
      const b = Math.min(1, a * 1.3 - i * 0.05);
      if (b < 0) continue;
      const welle = Math.sin(b * 10 + s) * 6;
      px3(st, f.von[0] + dx * b + qx * (s * 12 + welle), f.von[1] + dy * b + qy * (s * 12 + welle), i ? '#ffffff' : '#c4ecff');
    }
  }
};

/* ============================================================
   WETTER UND KLEINE TIERE (über allem, unter den Bannern)
   ============================================================ */
function burgVorne(st, szene) {
  const th = themaFuer(szene.karte.thema);
  if (BURG.hoehlenGlut > 0) BURG.hoehlenGlut = Math.max(0, BURG.hoehlenGlut - szene.dt);
  const art = th.wetter || th.tiere;
  if (!art) return;
  const anzahl = art === 'schnee' ? 40 : art === 'blaetter' ? 14 : art === 'falter' ? 4 : art === 'glut' ? 24 : 16;
  while (BURG.teilchen.length < anzahl) {
    BURG.teilchen.push({ x: Math.random() * BREITE, y: Math.random() * HOEHE, phase: Math.random() * 6,
                         v: 0.6 + Math.random() * 0.8, farbe: Math.random() });
  }
  const dt = szene.dt;
  for (const t of BURG.teilchen) {
    t.phase += dt;
    if (art === 'schnee') {
      t.y += 22 * t.v * dt; t.x += Math.sin(t.phase * 1.3) * 10 * dt;
      px3(st, t.x, t.y, 'rgba(255, 255, 255, 0.9)');
    } else if (art === 'blaetter') {
      t.y += 26 * t.v * dt; t.x += (Math.sin(t.phase * 2) * 30 + 12) * dt;
      const f = ['#f29a2e', '#e0503a', '#e8c43a'][Math.floor(t.farbe * 3)];
      px3(st, t.x, t.y, f);
      px3(st, t.x + (Math.sin(t.phase * 4) > 0 ? 3 : -3), t.y + 3, f);
    } else if (art === 'glut') {
      t.y -= 30 * t.v * dt; t.x += Math.sin(t.phase * 2 + t.farbe * 6) * 12 * dt;
      const hell = Math.max(0, 1 - ((t.phase * 0.4 + t.farbe) % 1));
      st.globalAlpha = hell;
      px3(st, t.x, t.y, t.farbe < 0.5 ? '#ffb02e' : '#ff6a1e');
      st.globalAlpha = 1;
    } else if (art === 'gluehwuermchen') {
      t.x += Math.sin(t.phase * 0.7 + t.farbe * 6) * 14 * dt; t.y += Math.cos(t.phase * 0.9) * 10 * dt;
      const hell = 0.5 + 0.5 * Math.sin(t.phase * 3 + t.farbe * 9);
      if (hell > 0.3) {
        st.fillStyle = 'rgba(220, 255, 120, ' + (0.15 * hell).toFixed(2) + ')';
        st.fillRect(Math.round(t.x) - 6, Math.round(t.y) - 6, 15, 15);
        px3(st, t.x, t.y, 'rgba(230, 255, 140, ' + hell.toFixed(2) + ')');
      }
    } else if (art === 'falter') {
      t.x += (Math.sin(t.phase * 0.5 + t.farbe * 7) * 40) * dt + 8 * dt;
      t.y += Math.cos(t.phase * 0.8) * 24 * dt;
      const flap = Math.floor(t.phase * 10) % 2;
      const f = t.farbe < 0.5 ? '#ffffff' : '#ffe27a';
      px3(st, t.x - 3, t.y - flap * 3, f); px3(st, t.x + 3, t.y - flap * 3, f); px3(st, t.x, t.y, BF.umriss);
    }
    if (t.y > HOEHE + 10) { t.y = -10; t.x = Math.random() * BREITE; }
    if (t.x > BREITE + 10) t.x = -10;
    if (t.x < -10) t.x = BREITE + 10;
    if (t.y < -10) t.y = HOEHE + 10;
  }
}

/* ============================================================
   BANNER — Pergament mit Holzrahmen
   ============================================================ */
const BURG_BANNER = {
  schrift: 'Georgia, "Palatino Linotype", "Book Antiqua", serif',
  box: function (st, b, h) {
    st.fillStyle = BF.holz[3];
    st.fillRect(-266, -68, 532, h + 12);
    st.fillStyle = BF.holz[1];
    st.fillRect(-262, -64, 524, h + 4);
    st.fillStyle = '#efdcae';
    st.fillRect(-254, -56, 508, h - 12);
    st.fillStyle = '#e0c690';
    st.fillRect(-254, -56 + h - 18, 508, 6);
    st.fillStyle = BF.gold[1];
    for (const ex of [-262, 256]) for (const ey of [-64, -64 + h - 2]) st.fillRect(ex, ey, 6, 6);
  },
  titel: '#3a2410', unter: '#8a2a10',
  leuchten: function () { return null; }
};

/* ============================================================
   KLEINE VORSCHAU UND WERKSTATT
   ============================================================ */
function burgMini(st, raster, thema) {
  const th = themaFuer(thema || 'wiese');
  const info = burgInfo(raster, thema || 'wiese');
  const deko = { baum: '#3f7a22', baumDunkel: '#2a4c1a', herbstbaum: '#c4641c', tanne: '#24502a', schneetanne: '#4a6a50',
                 fels: '#8a8278', schneefels: '#b8c0c8', busch: '#4a8a2c', schilf: '#6e8a3a', mauer: '#9d968b',
                 birke: '#86b23e', palme: '#4f8f28', lavafels: '#2e2622' };
  for (let y = 0; y < raster.length; y++) {
    for (let x = 0; x < raster[y].length; x++) {
      const c = raster[y][x];
      let f = th.gras[1];
      if (c === '#') f = th.bahn;
      else if (c === 'S') f = '#2a2018';
      else if (c === 'K') f = BF.gold[1];
      else if (c === 'x') {
        if (info.wasser[y][x]) f = th.wasser[1];
        else {
          const dk = info.deko.find(function (d) { return d.x === x && d.y === y; });
          f = dk ? deko[dk.art] || '#3f7a22' : '#3f7a22';
        }
      }
      st.fillStyle = f;
      st.fillRect(x * 10, y * 10, 10, 10);
    }
  }
}

/* Die Werkstatt malt die Landschaft so, wie sie im Spiel aussieht
   (gemerkt, solange sich das Raster nicht ändert) */
let WERKSTATT_LAND = { schluessel: null, bild: null };
function burgWerkstattBild(raster) {
  const schluessel = raster.join('');
  if (WERKSTATT_LAND.schluessel !== schluessel) {
    WERKSTATT_LAND = { schluessel: schluessel, bild: vergroessere(baueBurgLandschaft(raster, 'wiese').bild) };
  }
  return WERKSTATT_LAND.bild;
}

/* Fußspuren auf dem Weg zeigen, wie die Rabauken laufen würden */
function burgFussspuren(st, karte, zeit) {
  st.save();
  st.strokeStyle = 'rgba(70, 40, 10, 0.55)';
  st.lineWidth = 6;
  st.setLineDash([6, 24]);
  st.lineDashOffset = -zeit * 30;
  for (const weg of karte.wege) {
    st.beginPath();
    weg.punkte.forEach(function (p, i) {
      if (i === 0) st.moveTo(p.x * FELD, p.y * FELD);
      else st.lineTo(p.x * FELD, p.y * FELD);
    });
    st.stroke();
  }
  st.restore();
}

/* ============================================================
   DER BURG-MALER
   ============================================================ */
MALER.burg = {
  hintergrund: baueBurgHintergrund,
  umgebung: burgUmgebung,
  start: burgStart,
  kern: burgKern,
  turm: burgTurm,
  wesen: burgWesen,
  effekt: effektBurg,
  vorne: burgVorne,
  banner: BURG_BANNER,
  mini: burgMini,
  leere: function () {
    BURG.teilchen.length = 0;
    BURG.blick = {};
    BURG.hoehlenGlut = 0;
  },
  werkstatt: {
    bild: burgWerkstattBild,
    fluss: burgFussspuren
  }
};
