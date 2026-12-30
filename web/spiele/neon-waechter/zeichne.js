/* ============================================================
   TOWER DEFENCE — alles, was man sieht.

   Jede Welt hat ihren eigenen MALER (ganz unten in dieser Datei
   für Neon, in zeichne-burg.js für die Burg). Diese Datei malt den
   gemeinsamen Rahmen: welche Reihenfolge, Reichweiten-Kreise, das
   Aufblitzen bei Treffern, die Effekt-Maschine und die Banner.
   Der Maler einer Welt malt Hintergrund, Start, Kern, Türme, Wesen
   und was bei einem Ereignis zu sehen ist.

   Neon:

   Gemalt wird auf eine Leinwand mit 960 × 600 Punkten (16 × 10
   Felder zu je 60). Was sich nie bewegt — Raster, Leiterbahnen,
   Platinen-Muster, Hochhäuser — malen wir EINMAL auf ein eigenes
   Bild und kleben es dann nur noch auf. Das schont alte Tablets.

   Leuchten kostet viel Rechenzeit (shadowBlur). Darum leuchtet nur
   das einmal gemalte Hintergrundbild »echt«; alles, was sich bewegt,
   bekommt einen breiten, durchsichtigen Strich darunter und wird mit
   »lighter« gemalt — das sieht fast genauso aus und ist viel billiger.

   Die Effekte (Laserstrahlen, Konfetti, Noten, Banner) leben nur
   hier auf der Seite und haben mit den Regeln nichts zu tun.
   ============================================================ */

const FELD = 60;
const BREITE = 16 * FELD;
const HOEHE = 10 * FELD;

/* Grundfarben (die Werkstatt benutzt sie auch) */
const NEON = {
  nacht: '#060a1c',
  raster: 'rgba(58, 160, 255, 0.07)',
  bahn: '#ff3df2',
  bahnHell: '#ffd1fb',
  portal: '#3af0ff'
};

/* Jede Karte leuchtet in ihren eigenen Farben (karte.thema).
   mitte/rand: Verlauf des Hintergrunds, bahn: die Leiterbahn,
   graben: der dunkle Streifen darunter, muster: Platinen-Muster. */
const THEMEN = {
  magenta: { mitte: '#0d1538', rand: '#060a1c', raster: 'rgba(58, 160, 255, 0.07)',  bahn: '#ff3df2', bahnHell: '#ffd1fb', graben: '#150a2c', muster: '#3aa0ff' },
  gruen:   { mitte: '#06281f', rand: '#03110d', raster: 'rgba(57, 255, 136, 0.06)',  bahn: '#39ff88', bahnHell: '#dcffe9', graben: '#04170f', muster: '#39ff88' },
  gold:    { mitte: '#2a1a08', rand: '#120a03', raster: 'rgba(255, 200, 80, 0.06)',  bahn: '#ffc83d', bahnHell: '#fff3cf', graben: '#1e1204', muster: '#ffb02e' },
  lila:    { mitte: '#1b0f40', rand: '#09051d', raster: 'rgba(169, 112, 255, 0.08)', bahn: '#b07cff', bahnHell: '#efe4ff', graben: '#120829', muster: '#b07cff' },
  cyan:    { mitte: '#04253a', rand: '#02101c', raster: 'rgba(58, 240, 255, 0.07)',  bahn: '#3af0ff', bahnHell: '#dcfdff', graben: '#031b29', muster: '#3af0ff' },
  rot:     { mitte: '#2c0a1c', rand: '#12040b', raster: 'rgba(255, 77, 109, 0.07)',  bahn: '#ff4d6d', bahnHell: '#ffd9e0', graben: '#22050f', muster: '#ff4d6d' },
  eis:     { mitte: '#0c1d36', rand: '#050c19', raster: 'rgba(160, 220, 255, 0.08)', bahn: '#9ad8ff', bahnHell: '#f2fbff', graben: '#081426', muster: '#9ad8ff' },
  abend:   { mitte: '#2d0f3a', rand: '#110517', raster: 'rgba(255, 122, 61, 0.07)',  bahn: '#ff7a3d', bahnHell: '#ffe2d3', graben: '#200a1f', muster: '#ff5fa2' },
  blitz:   { mitte: '#141a2e', rand: '#070911', raster: 'rgba(255, 225, 77, 0.06)',  bahn: '#ffe14d', bahnHell: '#fffbe0', graben: '#0e1120', muster: '#8f9bd8' },
  pink:    { mitte: '#2e0a26', rand: '#130410', raster: 'rgba(255, 92, 184, 0.07)',  bahn: '#ff5cb8', bahnHell: '#ffe0f2', graben: '#22071c', muster: '#ff9ad5' },
  limette: { mitte: '#1c2808', rand: '#0b1103', raster: 'rgba(182, 255, 59, 0.06)',  bahn: '#b6ff3b', bahnHell: '#f1ffd9', graben: '#121b05', muster: '#d4ff7a' },
  koenigsblau: { mitte: '#0c1640', rand: '#050a1e', raster: 'rgba(77, 124, 255, 0.08)', bahn: '#4d7cff', bahnHell: '#e0e8ff', graben: '#08102e', muster: '#7aa0ff' },
  silber:  { mitte: '#1a1f2e', rand: '#0a0c14', raster: 'rgba(200, 210, 240, 0.07)', bahn: '#d6defa', bahnHell: '#ffffff', graben: '#10131f', muster: '#a9b8ff' },
  tuerkis: { mitte: '#04261f', rand: '#02100d', raster: 'rgba(45, 224, 180, 0.07)',  bahn: '#2de0b4', bahnHell: '#d9fff4', graben: '#031b16', muster: '#5fffd0' },
  lava:    { mitte: '#2a0d06', rand: '#120502', raster: 'rgba(255, 59, 31, 0.07)',   bahn: '#ff3b1f', bahnHell: '#ffd9cf', graben: '#1f0904', muster: '#ffb000' },
  sonne:   { mitte: '#2b1a05', rand: '#120a02', raster: 'rgba(255, 159, 28, 0.07)',  bahn: '#ff9f1c', bahnHell: '#ffe9c4', graben: '#1e1203', muster: '#ffd166' },
  gift:    { mitte: '#1c1030', rand: '#0a0614', raster: 'rgba(212, 255, 0, 0.06)',   bahn: '#d4ff00', bahnHell: '#f6ffcc', graben: '#120a20', muster: '#7bff6b' },
  kirsche: { mitte: '#05262a', rand: '#021012', raster: 'rgba(255, 46, 99, 0.07)',   bahn: '#ff2e63', bahnHell: '#ffd6e0', graben: '#031a1d', muster: '#2ee6d6' },
  mitternacht: { mitte: '#050b2e', rand: '#01030f', raster: 'rgba(122, 160, 255, 0.08)', bahn: '#f2f6ff', bahnHell: '#ffffff', graben: '#030820', muster: '#7aa0ff' }
};

/* Die Farben einer Karte — Neon-Themen hier, Burg-Themen in zeichne-burg.js */
function themaFuer(name) {
  if (Object.prototype.hasOwnProperty.call(THEMEN, name)) return THEMEN[name];
  if (typeof BURG_THEMEN !== 'undefined' && Object.prototype.hasOwnProperty.call(BURG_THEMEN, name)) return BURG_THEMEN[name];
  return THEMEN.magenta;
}

/* ============================================================
   DIE MALER — je Welt einer. MALER.neon steht ganz unten,
   MALER.burg in zeichne-burg.js.
   ============================================================ */
const MALER = {};

function malerFuer(welt) {
  return MALER[welt] || MALER.neon;
}

/* Wörter für Banner und Texte auf der Leinwand */
function weltWorte(welt) {
  const id = NEON_KARTEN.istWelt(welt) ? welt : 'neon';
  return NEON_KARTEN.WELTEN[id].worte;
}

/* Effekt-Arten, die ein Maler zusätzlich mitbringt: art → function (st, f, rest, dt) */
const EFFEKT_ARTEN = {};

const EFFEKTE = [];
const BANNER = [];
const TURM_BLICK = {};    // wohin ein Turm zuletzt gezielt hat (Winkel), nach Turm-Nummer
let TREFFER = {};         // letzte Lebensanzeige je Glitchie — fürs kurze Aufblitzen
const FUNKEN = [];        // Lichtpünktchen, die langsam über die Stadt schweben
let beben = 0;
let aufblitzen = 0;

/* Ein fester »Zufall« aus x, y und n — der Hintergrund soll jedes
   Mal gleich aussehen, darum hier kein Math.random */
function streu(x, y, n) {
  let h = Math.imul(x + 1, 374761393) ^ Math.imul(y + 7, 668265263) ^ Math.imul(n + 3, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/* ============================================================
   DER HINTERGRUND (einmal pro Runde)
   ============================================================ */

/* karte = {raster, wege, kern, starts, thema, welt} */
function baueHintergrund(karte) {
  return malerFuer(karte.welt).hintergrund(karte);
}

function baueNeonHintergrund(karte) {
  const farben = themaFuer(karte.thema);
  const bild = document.createElement('canvas');
  bild.width = BREITE;
  bild.height = HOEHE;
  const st = bild.getContext('2d');

  const verlauf = st.createRadialGradient(BREITE / 2, HOEHE / 2, 50, BREITE / 2, HOEHE / 2, BREITE * 0.7);
  verlauf.addColorStop(0, farben.mitte);
  verlauf.addColorStop(1, farben.rand);
  st.fillStyle = verlauf;
  st.fillRect(0, 0, BREITE, HOEHE);

  // Feines Raster
  st.strokeStyle = farben.raster;
  st.lineWidth = 1;
  st.beginPath();
  for (let x = 0; x <= BREITE; x += FELD) { st.moveTo(x + 0.5, 0); st.lineTo(x + 0.5, HOEHE); }
  for (let y = 0; y <= HOEHE; y += FELD) { st.moveTo(0, y + 0.5); st.lineTo(BREITE, y + 0.5); }
  st.stroke();

  // Bauplätze (mit Platinen-Muster) und Hochhäuser
  for (let y = 0; y < karte.raster.length; y++) {
    for (let x = 0; x < karte.raster[y].length; x++) {
      const c = karte.raster[y][x];
      if (c === '.') {
        zeichnePlatinenMuster(st, x, y, farben);
        st.fillStyle = 'rgba(255, 255, 255, 0.025)';
        st.strokeStyle = 'rgba(255, 255, 255, 0.10)';
        st.lineWidth = 1;
        rundesRechteck(st, x * FELD + 6, y * FELD + 6, FELD - 12, FELD - 12, 8);
        st.fill();
        st.stroke();
      } else if (c === 'x') {
        zeichneHochhaus(st, x, y);
      }
    }
  }

  // Die Leiterbahnen: leuchtender Rand, dunkler Graben, leuchtende Bahn, heller Kern
  st.lineCap = 'round';
  st.lineJoin = 'round';
  for (const weg of karte.wege) {
    wegLinie(st, weg);
    st.globalAlpha = 0.22;
    st.strokeStyle = farben.bahn;
    st.lineWidth = 42;
    st.stroke();
    st.globalAlpha = 1;
    st.strokeStyle = farben.graben;
    st.lineWidth = 34;
    st.stroke();
  }
  st.save();
  st.shadowColor = farben.bahn;
  st.shadowBlur = 18;
  for (const weg of karte.wege) {
    wegLinie(st, weg);
    st.strokeStyle = farben.bahn;
    st.lineWidth = 7;
    st.stroke();
  }
  st.restore();
  for (const weg of karte.wege) {
    wegLinie(st, weg);
    st.strokeStyle = farben.bahnHell;
    st.lineWidth = 2;
    st.stroke();
    // Lötpunkte an den Ecken
    const p = weg.punkte;
    for (let i = 1; i < p.length - 1; i++) {
      const knick = (p[i - 1].x - p[i].x) !== (p[i].x - p[i + 1].x) || (p[i - 1].y - p[i].y) !== (p[i].y - p[i + 1].y);
      if (!knick) continue;
      st.fillStyle = farben.bahnHell;
      st.beginPath();
      st.arc(p[i].x * FELD, p[i].y * FELD, 5, 0, Math.PI * 2);
      st.fill();
    }
  }

  // Dunkle Ecken lenken den Blick in die Mitte
  const vignette = st.createRadialGradient(BREITE / 2, HOEHE / 2, HOEHE * 0.45, BREITE / 2, HOEHE / 2, BREITE * 0.62);
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(1, 'rgba(0, 0, 0, 0.45)');
  st.fillStyle = vignette;
  st.fillRect(0, 0, BREITE, HOEHE);
  return bild;
}

/* Kleine Dinge auf der Platine: Lötpunkte, Leiterbahn-Stückchen und
   Mini-Chips. Ganz schwach, damit die Türme gut zu sehen bleiben. */
function zeichnePlatinenMuster(st, fx, fy, farben) {
  const x0 = fx * FELD, y0 = fy * FELD;
  const a = streu(fx, fy, 1), b = streu(fx, fy, 2), c = streu(fx, fy, 3);
  st.save();
  st.strokeStyle = farben.muster;
  st.fillStyle = farben.muster;
  st.globalAlpha = 0.16;
  st.lineWidth = 2;
  if (a < 0.35) {
    // Ein Leiterbahn-Stückchen mit Knick und Lötpunkt am Ende
    const sx = x0 + (b < 0.5 ? 0 : FELD), sy = y0 + 14 + Math.floor(c * 3) * 16;
    const mx = x0 + FELD / 2, ey = y0 + (c < 0.5 ? 12 : FELD - 12);
    st.beginPath();
    st.moveTo(sx, sy);
    st.lineTo(mx, sy);
    st.lineTo(mx, ey);
    st.stroke();
    st.beginPath();
    st.arc(mx, ey, 3.5, 0, Math.PI * 2);
    st.stroke();
  } else if (a < 0.55) {
    // Ein Mini-Chip mit Beinchen
    const cx = x0 + 18 + b * 12, cy = y0 + 20 + c * 10;
    st.globalAlpha = 0.22;
    st.fillRect(cx, cy, 14, 10);
    st.globalAlpha = 0.16;
    st.lineWidth = 1.5;
    st.beginPath();
    for (let i = 0; i < 3; i++) {
      st.moveTo(cx + 2 + i * 5, cy); st.lineTo(cx + 2 + i * 5, cy - 4);
      st.moveTo(cx + 2 + i * 5, cy + 10); st.lineTo(cx + 2 + i * 5, cy + 14);
    }
    st.stroke();
  } else if (a < 0.8) {
    // Ein paar Lötpunkte
    for (let i = 0; i < 3; i++) {
      if (streu(fx, fy, 10 + i) < 0.4) continue;
      st.beginPath();
      st.arc(x0 + 12 + streu(fx, fy, 20 + i) * 36, y0 + 12 + streu(fx, fy, 30 + i) * 36, 2.5, 0, Math.PI * 2);
      st.fill();
    }
  }
  st.restore();
}

function wegLinie(st, weg) {
  st.beginPath();
  weg.punkte.forEach(function (p, i) {
    if (i === 0) st.moveTo(p.x * FELD, p.y * FELD);
    else st.lineTo(p.x * FELD, p.y * FELD);
  });
}

function rundesRechteck(st, x, y, b, h, r) {
  st.beginPath();
  st.moveTo(x + r, y);
  st.arcTo(x + b, y, x + b, y + h, r);
  st.arcTo(x + b, y + h, x, y + h, r);
  st.arcTo(x, y + h, x, y, r);
  st.arcTo(x, y, x + b, y, r);
  st.closePath();
}

/* Ein kleines Neon-Hochhaus von oben — die Fenster leuchten in festen
   Farben, damit es jedes Mal gleich aussieht */
function zeichneHochhaus(st, fx, fy) {
  const x = fx * FELD + 10, y = fy * FELD + 6, b = FELD - 20, h = FELD - 12;
  // Schatten nach rechts unten: so wirkt das Haus hoch
  st.fillStyle = 'rgba(0, 0, 0, 0.35)';
  rundesRechteck(st, x + 5, y + 5, b, h, 4);
  st.fill();
  st.fillStyle = '#121a44';
  st.strokeStyle = 'rgba(155, 107, 255, 0.6)';
  st.lineWidth = 2;
  rundesRechteck(st, x, y, b, h, 4);
  st.fill();
  st.stroke();
  const farben = ['#ffe14d', '#3af0ff', '#ff3df2', '#2fd07a'];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 4; j++) {
      if ((fx * 7 + fy * 13 + i * 5 + j * 3) % 4 === 0) continue;
      st.fillStyle = farben[(fx + fy + i + j) % farben.length];
      st.globalAlpha = 0.75;
      st.fillRect(x + 6 + i * 10, y + 7 + j * 11, 5, 5);
    }
  }
  st.globalAlpha = 1;
  // Ein blinkendes Licht auf dem Dach gibt es in zeichneDachlichter
}

/* ============================================================
   DIE GANZE SZENE (jedes Bild)
   ============================================================ */

/* szene = { karte, hintergrund, ansicht, glitchies, zeit, dt, ich,
             vorschau: {x,y,typ,ok} | null, auswahlTurm: id | null,
             markiert: {x,y} | null, geister: [{x,y,typ}] } */
function zeichneSzene(st, szene) {
  const maler = malerFuer(szene.karte.welt);
  const farben = themaFuer(szene.karte.thema);
  st.save();
  if (beben > 0) {
    beben -= szene.dt;
    st.translate((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6);
  }

  if (szene.hintergrund) st.drawImage(szene.hintergrund, 0, 0);
  else { st.fillStyle = farben.rand; st.fillRect(0, 0, BREITE, HOEHE); }

  maler.umgebung(st, szene, farben);
  for (const s of szene.karte.starts) maler.start(st, s.x + 0.5, s.y + 0.5, szene.zeit);
  maler.kern(st, szene.karte.kern, szene.zeit, szene.ansicht);

  const spielerNach = {};
  for (const sp of szene.ansicht.spieler) spielerNach[sp.id] = sp;
  const mehrere = szene.ansicht.spieler.length > 1;

  // Markiertes Feld und Reichweiten liegen UNTER den Türmen
  if (szene.markiert) {
    st.strokeStyle = '#ffffff';
    st.lineWidth = 3;
    st.setLineDash([8, 6]);
    rundesRechteck(st, szene.markiert.x * FELD + 3, szene.markiert.y * FELD + 3, FELD - 6, FELD - 6, 10);
    st.stroke();
    st.setLineDash([]);
  }
  if (szene.auswahlTurm !== null && szene.auswahlTurm !== undefined) {
    const t = szene.ansicht.tuerme.find(function (x) { return x.id === szene.auswahlTurm; });
    if (t) zeichneReichweite(st, t.x, t.y, NEON_KARTEN.TUERME[t.typ].stufen[t.stufe].reichweite, true);
  }
  if (szene.vorschau) {
    const v = szene.vorschau;
    zeichneReichweite(st, v.x, v.y, NEON_KARTEN.TUERME[v.typ].stufen[0].reichweite, v.ok);
  }

  for (const t of szene.ansicht.tuerme) {
    const besitzer = spielerNach[t.besitzer];
    maler.turm(st, t, besitzer ? besitzer.farbe : '#888', szene.zeit, mehrere ? (besitzer && besitzer.avatar) : null, 1);
  }
  for (const g of szene.geister || []) {
    maler.turm(st, { x: g.x, y: g.y, typ: g.typ, stufe: 0 }, '#ffffff', szene.zeit, null, 0.45);
  }
  if (szene.vorschau) {
    maler.turm(st, { x: szene.vorschau.x, y: szene.vorschau.y, typ: szene.vorschau.typ, stufe: 0 },
               szene.vorschau.ok ? '#ffffff' : '#ff5470', szene.zeit, null, 0.5);
  }

  // Wer gerade getroffen wurde, blitzt kurz weiß auf
  const neueTreffer = {};
  for (const g of szene.glitchies) {
    const alt = TREFFER[g.id];
    const blitz = alt && g.hp < alt.hp ? 0.12 : alt ? Math.max(0, alt.blitz - szene.dt) : 0;
    neueTreffer[g.id] = { hp: g.hp, blitz: blitz };
  }
  TREFFER = neueTreffer;

  // Glitchies weiter unten zuletzt malen, damit sie »vorne« stehen
  const liste = szene.glitchies.map(function (g) {
    const weg = szene.karte.wege[g.weg];
    return { g: g, p: NEON_KARTEN.punktAufWeg(weg, g.s), q: NEON_KARTEN.punktAufWeg(weg, g.s + 0.2) };
  }).sort(function (a, b) { return a.p.y - b.p.y; });
  for (const e of liste) maler.wesen(st, e.g, e.p, e.q, szene.zeit, TREFFER[e.g.id].blitz / 0.12);

  zeichneEffekte(st, szene.dt);
  if (maler.vorne) maler.vorne(st, szene, farben);

  // Eine neue Welle lässt die ganze Stadt kurz aufleuchten
  if (aufblitzen > 0) {
    aufblitzen = Math.max(0, aufblitzen - szene.dt);
    st.save();
    st.globalCompositeOperation = 'lighter';
    st.globalAlpha = aufblitzen * 0.6;
    st.fillStyle = farben.bahn;
    st.fillRect(0, 0, BREITE, HOEHE);
    st.restore();
  }

  zeichneBanner(st, szene.dt, farben, maler);
  st.restore();
}

/* Neon: Funken, blinkende Dächer, die Bahn im Beat, Datenpakete */
function neonUmgebung(st, szene, farben) {
  zeichneFunken(st, szene.dt, farben);
  zeichneDachlichter(st, szene.karte, szene.zeit);
  zeichneBeatPuls(st, szene.karte, szene.zeit, farben);
  zeichneDatenfluss(st, szene.karte, szene.zeit);
}

function zeichneReichweite(st, fx, fy, reichweite, ok) {
  if (!reichweite) return;    // die Akku-Station hat keine Reichweite
  st.beginPath();
  st.arc((fx + 0.5) * FELD, (fy + 0.5) * FELD, reichweite * FELD, 0, Math.PI * 2);
  st.fillStyle = ok ? 'rgba(255, 255, 255, 0.07)' : 'rgba(255, 84, 112, 0.10)';
  st.fill();
  st.strokeStyle = ok ? 'rgba(255, 255, 255, 0.5)' : 'rgba(255, 84, 112, 0.7)';
  st.lineWidth = 2;
  st.setLineDash([6, 6]);
  st.stroke();
  st.setLineDash([]);
}

/* Lichtpünktchen schweben langsam nach oben — die Stadt »lebt« */
function zeichneFunken(st, dt, farben) {
  while (FUNKEN.length < 26) {
    FUNKEN.push({ x: Math.random() * BREITE, y: Math.random() * HOEHE, vy: 8 + Math.random() * 16,
                  vx: (Math.random() - 0.5) * 6, g: 1.5 + Math.random() * 2, a: 0.15 + Math.random() * 0.3,
                  phase: Math.random() * 6 });
  }
  st.save();
  st.globalCompositeOperation = 'lighter';
  st.fillStyle = farben.bahnHell;
  for (const f of FUNKEN) {
    f.y -= f.vy * dt;
    f.x += f.vx * dt;
    f.phase += dt * 2;
    if (f.y < -5) { f.y = HOEHE + 5; f.x = Math.random() * BREITE; }
    st.globalAlpha = f.a * (0.6 + 0.4 * Math.sin(f.phase));
    st.fillRect(f.x, f.y, f.g, f.g);
  }
  st.restore();
}

/* Auf jedem Hochhaus blinkt ein kleines Licht — jedes in seinem Takt */
function zeichneDachlichter(st, karte, zeit) {
  st.save();
  st.globalCompositeOperation = 'lighter';
  for (let y = 0; y < karte.raster.length; y++) {
    for (let x = 0; x < karte.raster[y].length; x++) {
      if (karte.raster[y][x] !== 'x') continue;
      const an = ((zeit * 0.8 + streu(x, y, 5) * 3) % 1.6) < 0.25;
      if (!an) continue;
      st.fillStyle = streu(x, y, 6) < 0.5 ? '#ff4d6d' : '#3af0ff';
      st.globalAlpha = 0.9;
      st.beginPath();
      st.arc(x * FELD + 15, y * FELD + 11, 3, 0, Math.PI * 2);
      st.fill();
      st.globalAlpha = 0.25;
      st.beginPath();
      st.arc(x * FELD + 15, y * FELD + 11, 8, 0, Math.PI * 2);
      st.fill();
    }
  }
  st.restore();
}

/* Auf jeden Beat leuchtet die Bahn kurz auf */
function zeichneBeatPuls(st, karte, zeit, farben) {
  const imTakt = (zeit % 0.5) / 0.5;
  const puls = Math.max(0, 1 - imTakt * 3);
  if (puls <= 0) return;
  st.save();
  st.globalCompositeOperation = 'lighter';
  st.globalAlpha = 0.3 * puls;
  st.strokeStyle = farben.bahn;
  st.lineWidth = 14;
  st.lineCap = 'round';
  st.lineJoin = 'round';
  for (const weg of karte.wege) {
    wegLinie(st, weg);
    st.stroke();
  }
  st.restore();
}

/* Kleine Datenpakete flitzen über die Bahn zum Kern */
function zeichneDatenfluss(st, karte, zeit) {
  st.save();
  st.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  st.lineWidth = 3;
  st.lineCap = 'round';
  st.setLineDash([3, 27]);
  st.lineDashOffset = -zeit * 45;
  for (const weg of karte.wege) {
    wegLinie(st, weg);
    st.stroke();
  }
  st.restore();
}

function zeichnePortal(st, fx, fy, zeit) {
  const x = fx * FELD, y = fy * FELD;
  st.save();
  st.translate(x, y);
  st.fillStyle = 'rgba(58, 240, 255, 0.15)';
  st.beginPath();
  st.arc(0, 0, 24 + Math.sin(zeit * 4) * 2, 0, Math.PI * 2);
  st.fill();
  st.strokeStyle = NEON.portal;
  st.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    st.beginPath();
    const start = zeit * 2.5 * (i % 2 ? -1 : 1) + i * (Math.PI * 2 / 3);
    st.arc(0, 0, 20 - i * 5, start, start + 1.6);
    st.stroke();
  }
  st.fillStyle = '#ffffff';
  st.beginPath();
  st.arc(0, 0, 3, 0, Math.PI * 2);
  st.fill();
  st.restore();
}

/* Der Beat-Kern: ein Diamant in Regenbogenfarben, der im Takt pocht */
function zeichneKern(st, kern, zeit, ansicht) {
  const x = kern.x * FELD, y = kern.y * FELD;
  const imTakt = (zeit % 0.5) / 0.5;
  const puls = 1 + 0.12 * Math.max(0, 1 - imTakt * 3);
  const farbe = 'hsl(' + Math.round((zeit * 60) % 360) + ', 100%, 65%)';
  const leer = ansicht.herzen <= 0;

  st.save();
  st.translate(x, y);
  st.fillStyle = leer ? 'rgba(120,120,140,0.2)' : 'rgba(255, 255, 255, 0.10)';
  st.beginPath();
  st.arc(0, 0, 30 * puls, 0, Math.PI * 2);
  st.fill();

  // Drei kleine Lichter kreisen um den Kern
  if (!leer) {
    st.save();
    st.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      const w = zeit * 2 + i * Math.PI * 2 / 3;
      st.fillStyle = REGENBOGEN[(i * 2) % REGENBOGEN.length];
      st.beginPath();
      st.arc(Math.cos(w) * 27, Math.sin(w) * 27 * 0.6, 3, 0, Math.PI * 2);
      st.fill();
    }
    st.restore();
  }

  st.rotate(zeit * 0.8);
  st.scale(puls, puls);
  st.shadowColor = farbe;
  st.shadowBlur = leer ? 0 : 20;
  st.fillStyle = leer ? '#5a5f7a' : farbe;
  st.beginPath();
  st.moveTo(0, -22); st.lineTo(16, 0); st.lineTo(0, 22); st.lineTo(-16, 0);
  st.closePath();
  st.fill();
  st.shadowBlur = 0;
  st.fillStyle = 'rgba(255, 255, 255, 0.85)';
  st.beginPath();
  st.moveTo(0, -9); st.lineTo(6, 0); st.lineTo(0, 9); st.lineTo(-6, 0);
  st.closePath();
  st.fill();
  st.restore();
}

/* ============================================================
   TÜRME
   ============================================================ */

function zeichneTurm(st, t, farbe, zeit, avatar, deckkraft) {
  const cx = (t.x + 0.5) * FELD, cy = (t.y + 0.5) * FELD;
  const daten = NEON_KARTEN.TUERME[t.typ];
  const stufe = t.stufe || 0;
  const blick = t.id !== undefined && TURM_BLICK[t.id] !== undefined ? TURM_BLICK[t.id] : -Math.PI / 2;
  const imTakt = (zeit % 0.5) / 0.5;

  st.save();
  st.globalAlpha = deckkraft;
  st.translate(cx, cy);

  // Weiches Leuchten in der Farbe des Turms
  st.save();
  st.globalCompositeOperation = 'lighter';
  st.globalAlpha = deckkraft * (0.10 + stufe * 0.05);
  st.fillStyle = daten.farbe;
  st.beginPath();
  st.arc(0, 0, 30, 0, Math.PI * 2);
  st.fill();
  st.restore();

  // Ganz oben: ein Ring aus Lichtstrichen dreht sich um den Turm
  if (stufe >= 2) {
    st.save();
    st.rotate(zeit * 0.9);
    st.strokeStyle = daten.farbe;
    st.globalAlpha = deckkraft * 0.75;
    st.lineWidth = 2.5;
    st.setLineDash([7, 7]);
    st.beginPath();
    st.arc(0, 0, 28, 0, Math.PI * 2);
    st.stroke();
    st.restore();
  }

  // Sockel in der Farbe des Kindes
  st.fillStyle = '#0d1433';
  st.strokeStyle = farbe;
  st.lineWidth = 3;
  rundesRechteck(st, -23, -23, 46, 46, 12);
  st.fill();
  st.stroke();
  if (stufe >= 1) {
    // Ab Stufe 2: Nieten in den Ecken
    st.fillStyle = farbe;
    for (const e of [[-17, -17], [17, -17], [-17, 17], [17, 17]]) {
      st.beginPath();
      st.arc(e[0], e[1], 2.2, 0, Math.PI * 2);
      st.fill();
    }
  }

  if (t.typ === 'laser') {
    st.rotate(blick + Math.PI / 2);
    st.fillStyle = '#e8f4ff';
    st.fillRect(-2.5, -21, 5, 12);                    // Lauf
    st.fillStyle = daten.farbe;
    st.beginPath();
    st.moveTo(0, -15); st.lineTo(13, 0); st.lineTo(0, 15); st.lineTo(-13, 0);
    st.closePath();
    st.fill();
    st.fillStyle = '#e8f4ff';
    st.beginPath();
    st.moveTo(0, -6); st.lineTo(5, 0); st.lineTo(0, 6); st.lineTo(-5, 0);
    st.closePath();
    st.fill();
  } else if (t.typ === 'bass') {
    const s = 1 + 0.14 * Math.max(0, 1 - imTakt * 4);
    st.scale(s, s);
    st.fillStyle = '#10301f';
    st.strokeStyle = daten.farbe;
    st.lineWidth = 3;
    st.beginPath(); st.arc(0, 0, 15, 0, Math.PI * 2); st.fill(); st.stroke();
    st.lineWidth = 1.5;
    st.beginPath(); st.arc(0, 0, 10, 0, Math.PI * 2); st.stroke();
    st.fillStyle = daten.farbe;
    st.beginPath(); st.arc(0, 0, 5, 0, Math.PI * 2); st.fill();
  } else if (t.typ === 'blitz') {
    st.strokeStyle = daten.farbe;
    st.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      st.beginPath();
      st.ellipse(0, 9 - i * 8, 12 - i * 2, 4, 0, 0, Math.PI * 2);
      st.stroke();
    }
    st.fillStyle = '#fff6b0';
    st.globalAlpha = deckkraft * (0.7 + 0.3 * Math.sin(zeit * 14));
    st.beginPath(); st.arc(0, -15, 4.5, 0, Math.PI * 2); st.fill();
  } else if (t.typ === 'disco') {
    st.rotate(zeit * 1.2);
    st.fillStyle = daten.farbe;
    st.beginPath(); st.arc(0, 0, 15, 0, Math.PI * 2); st.fill();
    const facetten = ['#ffffff', '#3af0ff', '#ff3df2', '#ffe14d'];
    for (let i = 0; i < 8; i++) {
      st.fillStyle = facetten[i % 4];
      st.globalAlpha = deckkraft * 0.8;
      st.fillRect(Math.cos(i * 0.785) * 8 - 2.5, Math.sin(i * 0.785) * 8 - 2.5, 5, 5);
    }
  } else if (t.typ === 'konfetti') {
    // Bunte Punkte auf dem Sockel, darüber ein dicker Kanonen-Lauf
    for (let i = 0; i < 6; i++) {
      st.fillStyle = REGENBOGEN[i];
      st.beginPath();
      st.arc(Math.cos(i * 1.047) * 15, Math.sin(i * 1.047) * 15, 2.5, 0, Math.PI * 2);
      st.fill();
    }
    st.fillStyle = '#3a2410';
    st.beginPath(); st.arc(0, 0, 10, 0, Math.PI * 2); st.fill();
    st.rotate(blick);
    st.fillStyle = daten.farbe;
    rundesRechteck(st, -4, -7, 22, 14, 5);
    st.fill();
    st.fillStyle = '#ffe14d';
    st.fillRect(14, -7, 4, 14);
  } else if (t.typ === 'antenne') {
    // Ein Mast mit Schüssel, die zum Ziel zeigt — und Funkwellen
    st.strokeStyle = '#c9d2f0';
    st.lineWidth = 2;
    st.beginPath();
    st.moveTo(-10, 12); st.lineTo(0, 0); st.lineTo(10, 12);
    st.moveTo(0, 0); st.lineTo(0, 14);
    st.stroke();
    st.rotate(blick);
    st.fillStyle = daten.farbe;
    st.beginPath();
    st.arc(-2, 0, 12, -Math.PI / 2, Math.PI / 2);
    st.closePath();
    st.fill();
    st.fillStyle = '#ffffff';
    st.beginPath(); st.arc(8, 0, 2.5, 0, Math.PI * 2); st.fill();
    st.strokeStyle = daten.farbe;
    st.lineWidth = 2;
    for (let i = 0; i < 2; i++) {
      const welle = ((zeit * 1.5 + i * 0.5) % 1);
      st.globalAlpha = deckkraft * (1 - welle);
      st.beginPath();
      st.arc(8, 0, 4 + welle * 12, -0.7, 0.7);
      st.stroke();
    }
  } else if (t.typ === 'spuler') {
    // Ein Band mit zwei Spulen, die sich rückwärts drehen
    st.fillStyle = '#082a33';
    st.strokeStyle = daten.farbe;
    st.lineWidth = 2;
    rundesRechteck(st, -17, -12, 34, 24, 5);
    st.fill();
    st.stroke();
    for (const sx of [-8, 8]) {
      st.save();
      st.translate(sx, -2);
      st.rotate(-zeit * 4);
      st.beginPath(); st.arc(0, 0, 5.5, 0, Math.PI * 2); st.stroke();
      st.beginPath();
      for (let i = 0; i < 3; i++) { st.moveTo(0, 0); st.lineTo(Math.cos(i * 2.094) * 5, Math.sin(i * 2.094) * 5); }
      st.stroke();
      st.restore();
    }
    st.fillStyle = daten.farbe;
    for (const sx of [-6, 2]) {
      st.beginPath();
      st.moveTo(sx, 9); st.lineTo(sx + 5, 6); st.lineTo(sx + 5, 12);
      st.closePath();
      st.fill();
    }
  } else if (t.typ === 'akku') {
    // Eine Batterie, die sich immer wieder vollädt
    st.fillStyle = '#16260c';
    st.strokeStyle = daten.farbe;
    st.lineWidth = 2.5;
    rundesRechteck(st, -10, -14, 20, 30, 4);
    st.fill();
    st.stroke();
    st.fillStyle = daten.farbe;
    st.fillRect(-4, -18, 8, 4);
    const voll = Math.floor((zeit * 1.2) % 4);
    for (let i = 0; i < 3; i++) {
      st.globalAlpha = deckkraft * (i < voll ? 0.95 : 0.2);
      st.fillRect(-6, 9 - i * 8, 12, 5);
    }
  } else if (t.typ === 'prisma') {
    // Ein Glas-Dreieck, in dem ein Regenbogen kreist; es zeigt zum Ziel
    st.rotate(blick + Math.PI / 2);
    st.fillStyle = 'rgba(255, 255, 255, 0.18)';
    st.strokeStyle = '#ffffff';
    st.lineWidth = 2;
    st.beginPath();
    st.moveTo(0, -17); st.lineTo(15, 11); st.lineTo(-15, 11);
    st.closePath();
    st.fill();
    st.stroke();
    for (let i = 0; i < 3; i++) {
      st.fillStyle = REGENBOGEN[(Math.floor(zeit * 6) + i * 2) % REGENBOGEN.length];
      st.beginPath();
      st.arc(-6 + i * 6, 4, 2.6, 0, Math.PI * 2);
      st.fill();
    }
    st.fillStyle = daten.farbe;
    st.beginPath(); st.arc(0, -17, 3, 0, Math.PI * 2); st.fill();
  } else if (t.typ === 'blase') {
    // Ein Pustering, aus dem immer wieder kleine Blasen aufsteigen
    st.strokeStyle = daten.farbe;
    st.lineWidth = 3;
    st.beginPath(); st.arc(0, 3, 10, 0, Math.PI * 2); st.stroke();
    st.fillStyle = 'rgba(155, 231, 255, 0.25)';
    st.fill();
    for (let i = 0; i < 3; i++) {
      const a = (zeit * 0.8 + i / 3) % 1;
      st.globalAlpha = deckkraft * (1 - a);
      st.strokeStyle = '#ffffff';
      st.lineWidth = 1.5;
      st.beginPath();
      st.arc(-8 + i * 8 + Math.sin(zeit * 3 + i) * 2, -4 - a * 16, 3 + i, 0, Math.PI * 2);
      st.stroke();
    }
  } else if (t.typ === 'scheinwerfer') {
    // Eine Lampe, deren Lichtkegel langsam im Kreis wandert
    const w = zeit * 1.4;
    st.save();
    st.globalCompositeOperation = 'lighter';
    st.globalAlpha = deckkraft * 0.22;
    st.fillStyle = daten.farbe;
    st.beginPath();
    st.moveTo(0, 0);
    st.arc(0, 0, NEON_KARTEN.TUERME.scheinwerfer.stufen[stufe].reichweite * FELD, w - 0.35, w + 0.35);
    st.closePath();
    st.fill();
    st.restore();
    st.fillStyle = '#3a3a1a';
    st.beginPath(); st.arc(0, 0, 12, 0, Math.PI * 2); st.fill();
    st.fillStyle = daten.farbe;
    st.beginPath(); st.arc(Math.cos(w) * 5, Math.sin(w) * 5, 7, 0, Math.PI * 2); st.fill();
  }
  st.restore();

  // Stufen-Punkte unten
  st.save();
  st.globalAlpha = deckkraft;
  st.fillStyle = '#ffffff';
  for (let i = 0; i <= stufe; i++) {
    st.beginPath();
    st.arc(cx - 8 + i * 8, cy + 19, 2.6, 0, Math.PI * 2);
    st.fill();
  }
  // Im Team: ein kleines Tierbild, damit man weiß, wem der Turm gehört
  if (avatar) {
    st.font = '15px system-ui, sans-serif';
    st.textAlign = 'center';
    st.textBaseline = 'middle';
    st.fillText(avatar, cx + 19, cy - 19);
  }
  st.restore();
}

/* ============================================================
   GLITCHIES — frech, wackelig, mit großen Augen. Nicht gruselig!
   ============================================================ */

function zeichneGlitchie(st, g, p, q, zeit, blitz) {
  const daten = NEON_KARTEN.GLITCHIES[g.typ];
  const r = daten.groesse * FELD;
  let rx = q.x - p.x, ry = q.y - p.y;
  const laenge = Math.sqrt(rx * rx + ry * ry) || 1;
  rx /= laenge; ry /= laenge;

  // Fliegende schweben ein Stück über der Bahn und schaukeln sanft
  const fliegt = !!daten.schwebt;
  const huepf = fliegt ? r * 0.9 + Math.sin(zeit * 4 + g.id) * r * 0.15
                       : Math.abs(Math.sin(zeit * 9 + g.id)) * r * 0.22;
  const quetsch = 1 + Math.sin(zeit * 18 + g.id) * 0.06;
  const x = p.x * FELD, y = p.y * FELD - huepf;

  st.save();
  // Schatten auf der Bahn (bei Fliegenden kleiner und blasser)
  st.fillStyle = fliegt ? 'rgba(0, 0, 0, 0.2)' : 'rgba(0, 0, 0, 0.35)';
  st.beginPath();
  st.ellipse(p.x * FELD, p.y * FELD + r * 0.8, r * (fliegt ? 0.55 : 0.8), r * 0.2, 0, 0, Math.PI * 2);
  st.fill();

  // Getarnte sind fast durchsichtig — außer im Licht eines Scheinwerfers
  if (daten.getarnt && !g.entdeckt) st.globalAlpha = 0.28 + 0.12 * Math.sin(zeit * 5 + g.id);
  const deckung = st.globalAlpha;

  st.translate(x, y);

  // Flügel hinter dem Körper
  if (fliegt) {
    const schlag = 0.35 + 0.65 * Math.abs(Math.sin(zeit * 16 + g.id));
    st.fillStyle = 'rgba(255, 255, 255, 0.55)';
    st.strokeStyle = daten.farbe;
    st.lineWidth = 2;
    for (const seite of [-1, 1]) {
      st.beginPath();
      st.ellipse(seite * r * 1.05, -r * 0.35, r * 0.75, r * 0.45 * schlag, seite * 0.5, 0, Math.PI * 2);
      st.fill();
      st.stroke();
    }
  }

  // Leichtes Leuchten
  st.fillStyle = daten.farbe;
  st.globalAlpha = 0.18 * deckung;
  st.beginPath();
  st.arc(0, 0, r * 1.45, 0, Math.PI * 2);
  st.fill();
  st.globalAlpha = deckung;

  // Flitzer ziehen Speedlines hinter sich her
  if (g.typ === 'flitzer') {
    st.strokeStyle = 'rgba(255, 225, 77, 0.6)';
    st.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      st.beginPath();
      st.moveTo(-rx * r * 1.2 + ry * i * 6, -ry * r * 1.2 - rx * i * 6);
      st.lineTo(-rx * r * 2.2 + ry * i * 6, -ry * r * 2.2 - rx * i * 6);
      st.stroke();
    }
  }

  // Ab und zu »glitcht« das Bild ein bisschen zur Seite
  const glitch = ((zeit * 2.7 + g.id * 0.37) % 1) < 0.06;
  if (glitch) {
    st.fillStyle = 'rgba(58, 240, 255, 0.6)';
    st.fillRect(-r * quetsch - 4, -r * 0.3, r * 2 * quetsch, r * 0.35);
  }

  // Körper
  st.fillStyle = daten.farbe;
  st.strokeStyle = 'rgba(0, 0, 0, 0.45)';
  st.lineWidth = 2;
  rundesRechteck(st, -r * quetsch, -r / quetsch, r * 2 * quetsch, r * 2 / quetsch, r * 0.45);
  st.fill();
  st.stroke();
  if (blitz > 0) {
    st.fillStyle = 'rgba(255, 255, 255, ' + (0.75 * blitz).toFixed(2) + ')';
    st.fill();
  }

  // Pixel-Ecken
  st.fillStyle = 'rgba(255, 255, 255, 0.35)';
  st.fillRect(-r * quetsch + 3, -r / quetsch + 3, r * 0.3, r * 0.3);

  if (g.typ === 'teiler') {
    st.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    st.setLineDash([3, 3]);
    st.beginPath(); st.moveTo(0, -r); st.lineTo(0, r); st.stroke();
    st.setLineDash([]);
  }
  if (g.typ === 'brummer') {
    st.strokeStyle = daten.farbe;
    st.lineWidth = 3;
    st.beginPath(); st.moveTo(0, -r); st.lineTo(r * 0.3, -r * 1.5); st.stroke();
    st.fillStyle = '#ffe14d';
    st.beginPath(); st.arc(r * 0.3, -r * 1.5, 4, 0, Math.PI * 2); st.fill();
  }
  if (g.typ === 'robo') {
    // Blechhelm mit Nieten und einer blinkenden Antenne
    st.fillStyle = '#5d6b8f';
    rundesRechteck(st, -r * quetsch, -r / quetsch, r * 2 * quetsch, r * 0.75, r * 0.4);
    st.fill();
    st.fillStyle = '#d9e2ff';
    for (const nx of [-0.6, 0, 0.6]) {
      st.beginPath(); st.arc(nx * r, -r * 0.62, 1.8, 0, Math.PI * 2); st.fill();
    }
    st.strokeStyle = '#5d6b8f';
    st.lineWidth = 2;
    st.beginPath(); st.moveTo(0, -r); st.lineTo(0, -r * 1.45); st.stroke();
    st.fillStyle = ((zeit * 3 + g.id) % 1) < 0.5 ? '#ff4d6d' : '#ffe14d';
    st.beginPath(); st.arc(0, -r * 1.5, 3, 0, Math.PI * 2); st.fill();
    // Ein Visier, hinter dem die Augen gucken
    st.fillStyle = 'rgba(58, 240, 255, 0.45)';
    rundesRechteck(st, -r * 0.85, -r * 0.42, r * 1.7, r * 0.55, 4);
    st.fill();
  }

  if (g.typ === 'heili') {
    // Ein Plus-Abzeichen über dem Kopf — der Heili heilt die anderen
    const by = -r * 1.35, br = r * 0.42;
    st.fillStyle = '#ffffff';
    st.beginPath(); st.arc(0, by, br, 0, Math.PI * 2); st.fill();
    st.fillStyle = '#2fd07a';
    st.fillRect(-br * 0.2, by - br * 0.65, br * 0.4, br * 1.3);
    st.fillRect(-br * 0.65, by - br * 0.2, br * 1.3, br * 0.4);
  }
  if (g.typ === 'tarni') {
    // Tarnflecken
    st.fillStyle = 'rgba(16, 60, 50, 0.35)';
    for (const f of [[-0.5, 0.45, 0.22], [0.45, 0.5, 0.18], [0.55, -0.6, 0.16]]) {
      st.beginPath(); st.arc(f[0] * r, f[1] * r, f[2] * r, 0, Math.PI * 2); st.fill();
    }
  }

  // Große Augen, die in Laufrichtung gucken
  const augeR = r * 0.3;
  for (const seite of [-1, 1]) {
    const ax = seite * r * 0.4, ay = -r * 0.15;
    st.fillStyle = '#ffffff';
    st.beginPath(); st.arc(ax, ay, augeR, 0, Math.PI * 2); st.fill();
    st.fillStyle = '#10142e';
    st.beginPath(); st.arc(ax + rx * augeR * 0.45, ay + ry * augeR * 0.45, augeR * 0.5, 0, Math.PI * 2); st.fill();
  }
  if (g.typ === 'mega') {
    // Sonnenbrille — der Boss ist cool, nicht gruselig
    st.fillStyle = '#10142e';
    rundesRechteck(st, -r * 0.8, -r * 0.4, r * 0.7, r * 0.45, 5); st.fill();
    rundesRechteck(st, r * 0.1, -r * 0.4, r * 0.7, r * 0.45, 5); st.fill();
    st.fillRect(-r * 0.15, -r * 0.3, r * 0.3, 3);
  }

  // Grinsen
  st.strokeStyle = '#10142e';
  st.lineWidth = 2;
  st.beginPath();
  st.arc(0, r * 0.25, r * 0.28, 0.15 * Math.PI, 0.85 * Math.PI);
  st.stroke();

  // Gebremst: blaue Schallwellen drumherum
  if (g.langsam) {
    st.strokeStyle = 'rgba(58, 240, 255, 0.7)';
    st.lineWidth = 2;
    st.beginPath();
    st.arc(0, 0, r * 1.3 + Math.sin(zeit * 12) * 2, 0, Math.PI * 2);
    st.stroke();
  }

  // Schildi: eine schimmernde Blase, darüber so viele Punkte, wie sie noch Treffer schluckt
  if (g.schild > 0) {
    st.fillStyle = 'rgba(90, 168, 255, 0.18)';
    st.strokeStyle = 'rgba(180, 220, 255, 0.85)';
    st.lineWidth = 2;
    st.beginPath(); st.arc(0, 0, r * 1.45, 0, Math.PI * 2); st.fill(); st.stroke();
    st.fillStyle = 'rgba(255, 255, 255, 0.7)';
    st.beginPath(); st.arc(-r * 0.6, -r * 0.7, r * 0.22, 0, Math.PI * 2); st.fill();
    for (let i = 0; i < g.schild; i++) {
      st.fillStyle = '#b4dcff';
      st.beginPath(); st.arc((i - (g.schild - 1) / 2) * 7, -r * 1.45 - 6, 2.6, 0, Math.PI * 2); st.fill();
    }
  }

  // Im Scheinwerferlicht: ein gelber Lichtrand (so sieht man, wer mehr Schaden bekommt)
  if (g.licht) {
    st.globalAlpha = 1;
    st.strokeStyle = 'rgba(255, 243, 160, 0.9)';
    st.lineWidth = 2.5;
    st.setLineDash([4, 4]);
    st.beginPath(); st.arc(0, 0, r * 1.25, 0, Math.PI * 2); st.stroke();
    st.setLineDash([]);
  }

  // In der Seifenblase gefangen
  if (g.gefangen) {
    st.globalAlpha = 1;
    const wackel = 1 + Math.sin(zeit * 10 + g.id) * 0.04;
    st.fillStyle = 'rgba(155, 231, 255, 0.2)';
    st.strokeStyle = 'rgba(220, 248, 255, 0.9)';
    st.lineWidth = 2;
    st.beginPath(); st.arc(0, 0, r * 1.75 * wackel, 0, Math.PI * 2); st.fill(); st.stroke();
    st.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    st.beginPath(); st.arc(0, 0, r * 1.4, -2.4, -1.6); st.stroke();
  }

  // Lebensbalken, sobald er etwas abbekommen hat
  if (g.hp < 100) {
    st.fillStyle = 'rgba(0, 0, 0, 0.5)';
    st.fillRect(-r, -r - 12, r * 2, 5);
    st.fillStyle = g.hp > 50 ? '#2fd07a' : g.hp > 25 ? '#ffe14d' : '#ff9a2e';
    st.fillRect(-r, -r - 12, r * 2 * g.hp / 100, 5);
  }
  st.restore();
}

/* Ein Wesen als kleines Bild — für das Lexikon und die Übersicht
   auf der Startseite. Genau so gemalt wie im Spiel. */
function maleGlitchieBild(leinwandKlein, typ) {
  const st = leinwandKlein.getContext && leinwandKlein.getContext('2d');
  if (!st) return;
  const daten = NEON_KARTEN.GLITCHIES[typ];
  st.clearRect(0, 0, leinwandKlein.width, leinwandKlein.height);
  st.save();
  const massstab = leinwandKlein.width / (FELD * 1.5);
  st.scale(massstab, massstab);
  const g = { id: 1, typ: typ, hp: 100, langsam: false, schild: daten.schild || 0, entdeckt: false };
  malerFuer(daten.welt).wesen(st, g, { x: 0.75, y: 0.9 }, { x: 0.95, y: 0.9 }, 0.3, 0);
  st.restore();
}

/* ============================================================
   EFFEKTE AUS DEN EREIGNISSEN
   ============================================================ */

const REGENBOGEN = ['#ff4d6d', '#ff9a2e', '#ffe14d', '#2fd07a', '#3aa0ff', '#b07cff'];

/* Der Turm dreht sich zu dem, was er gerade trifft */
function zielt(turm, x, y) {
  if (turm) TURM_BLICK[turm.id] = Math.atan2(y - (turm.y + 0.5), x - (turm.x + 0.5));
}

function konfettiWolke(x, y, anzahl, kraft, farbe) {
  const teile = [];
  for (let i = 0; i < anzahl; i++) {
    teile.push({ x: x, y: y, vx: (Math.random() - 0.5) * kraft, vy: -Math.random() * kraft * 0.85 - 40,
                 farbe: farbe && i % 2 ? farbe : REGENBOGEN[i % REGENBOGEN.length], g: 4 + Math.random() * 4 });
  }
  EFFEKTE.push({ art: 'konfetti', t: 0, dauer: 0.9, teile: teile });
}

/* Ein Ereignis aus den Regeln wird sichtbar: erst malt der Maler der
   Welt (Schüsse, Treffer …), dann kommen die gemeinsamen Banner.
   ansicht: um Türme und Spieler nachzuschlagen; karte: für den Kern */
function effektFuer(e, ansicht, karte, ich) {
  malerFuer(karte.welt).effekt(e, ansicht, karte, ich);
  effektBanner(e, ansicht, karte);
}

function effektNeon(e, ansicht, karte, ich) {
  const turm = e.turm !== undefined ? ansicht.tuerme.find(function (t) { return t.id === e.turm; }) : null;
  const tx = turm ? (turm.x + 0.5) * FELD : 0, ty = turm ? (turm.y + 0.5) * FELD : 0;
  const spieler = function (id) { return ansicht.spieler.find(function (s) { return s.id === id; }); };

  switch (e.art) {
    case 'schuss':
      zielt(turm, e.x, e.y);
      if (turm) EFFEKTE.push({ art: 'linie', t: 0, dauer: 0.12, punkte: [[tx, ty], [e.x * FELD, e.y * FELD]], farbe: '#7cc4ff', breite: 4 });
      break;
    case 'blitz':
      if (turm) {
        const punkte = [[tx, ty - 14]];
        for (const k of e.kette) punkte.push([k[0] * FELD, k[1] * FELD]);
        EFFEKTE.push({ art: 'blitz', t: 0, dauer: 0.22, punkte: zacken(punkte), farbe: '#fff27a' });
      }
      break;
    case 'puls':
      if (turm) {
        const r = NEON_KARTEN.TUERME[turm.typ].stufen[turm.stufe].reichweite * FELD;
        EFFEKTE.push({ art: 'ring', t: 0, dauer: 0.35, x: tx, y: ty, r: r, farbe: '#2fd07a' });
      }
      break;
    case 'disco':
      if (turm) {
        const r = NEON_KARTEN.TUERME[turm.typ].stufen[turm.stufe].reichweite * FELD;
        EFFEKTE.push({ art: 'strahlen', t: 0, dauer: 0.25, x: tx, y: ty, r: r, drehung: e.drehung });
      }
      break;
    case 'konfetti':
      zielt(turm, e.x, e.y);
      if (turm) {
        const r = NEON_KARTEN.TUERME[turm.typ].stufen[turm.stufe].flaeche * FELD;
        EFFEKTE.push({ art: 'bogen', t: 0, dauer: 0.3, von: [tx, ty], nach: [e.x * FELD, e.y * FELD] });
        EFFEKTE.push({ art: 'ring', t: 0, dauer: 0.3, x: e.x * FELD, y: e.y * FELD, r: r, farbe: '#ff9a2e' });
        konfettiWolke(e.x * FELD, e.y * FELD, 10, 220);
      }
      break;
    case 'antenne':
      zielt(turm, e.x, e.y);
      if (turm) {
        EFFEKTE.push({ art: 'linie', t: 0, dauer: 0.2, punkte: [[tx, ty], [e.x * FELD, e.y * FELD]], farbe: '#ff6b9a', breite: 3 });
        EFFEKTE.push({ art: 'ring', t: 0, dauer: 0.35, x: e.x * FELD, y: e.y * FELD, r: 26, farbe: '#ff6b9a' });
      }
      break;
    case 'spulen':
      zielt(turm, e.x, e.y);
      if (turm) EFFEKTE.push({ art: 'linie', t: 0, dauer: 0.18, punkte: [[tx, ty], [e.x * FELD, e.y * FELD]], farbe: '#3af0ff', breite: 3 });
      EFFEKTE.push({ art: 'ring', t: 0, dauer: 0.4, x: e.x * FELD, y: e.y * FELD, r: 30, farbe: '#3af0ff' });
      EFFEKTE.push({ art: 'text', t: 0, dauer: 0.7, x: e.x * FELD, y: e.y * FELD - 18, text: '⏪', farbe: '#3af0ff' });
      break;
    case 'ertrag':
      if (turm) {
        EFFEKTE.push({ art: 'ring', t: 0, dauer: 0.5, x: tx, y: ty, r: 36, farbe: '#9dff5c' });
        EFFEKTE.push({ art: 'text', t: 0, dauer: 1.4, x: tx, y: ty - 26, text: '+' + e.energie + '⚡', farbe: '#9dff5c' });
      }
      break;
    case 'prisma':
      // Ein Regenbogenstrahl — je heißer, desto dicker und weißer
      zielt(turm, e.x, e.y);
      if (turm) {
        EFFEKTE.push({ art: 'linie', t: 0, dauer: 0.26, punkte: [[tx, ty], [e.x * FELD, e.y * FELD]],
                       farbe: REGENBOGEN[(e.hitze * 2 + Math.floor(Math.random() * 2)) % REGENBOGEN.length], breite: 2 + e.hitze * 1.5 });
      }
      break;
    case 'blase':
      zielt(turm, e.x, e.y);
      EFFEKTE.push({ art: 'ring', t: 0, dauer: 0.4, x: e.x * FELD, y: e.y * FELD, r: 30, farbe: '#9be7ff' });
      break;
    case 'schild':
      // Die Blase vom Schildi zerplatzt in blaue Funken
      konfettiWolke(e.x * FELD, e.y * FELD, 8, 200, '#b4dcff');
      EFFEKTE.push({ art: 'ring', t: 0, dauer: 0.35, x: e.x * FELD, y: e.y * FELD, r: 28, farbe: '#b4dcff' });
      break;
    case 'heilen':
      EFFEKTE.push({ art: 'ring', t: 0, dauer: 0.6, x: e.x * FELD, y: e.y * FELD, r: NEON_KARTEN.GLITCHIES.heili.heilt.radius * FELD, farbe: '#c8ff6b' });
      EFFEKTE.push({ art: 'text', t: 0, dauer: 0.8, x: e.x * FELD, y: e.y * FELD - 22, text: '+', farbe: '#c8ff6b' });
      break;
    case 'entstoert': {
      const x = e.x * FELD, y = e.y * FELD;
      konfettiWolke(x, y, 12, 260, NEON_KARTEN.GLITCHIES[e.typ].farbe);
      EFFEKTE.push({ art: 'ring', t: 0, dauer: 0.3, x: x, y: y, r: 22, farbe: '#ffffff' });
      EFFEKTE.push({ art: 'note', t: 0, dauer: 0.9, x: x, y: y, zx: karte.kern.x * FELD, zy: karte.kern.y * FELD });
      if (e.energie) EFFEKTE.push({ art: 'text', t: 0, dauer: 0.9, x: x, y: y - 16, text: '+' + e.energie + '⚡', farbe: '#ffe14d' });
      break;
    }
    case 'kern':
      beben = 0.25;
      EFFEKTE.push({ art: 'ring', t: 0, dauer: 0.5, x: karte.kern.x * FELD, y: karte.kern.y * FELD, r: 70, farbe: '#ff9a2e' });
      EFFEKTE.push({ art: 'text', t: 0, dauer: 1.1, x: karte.kern.x * FELD, y: karte.kern.y * FELD - 36,
                     text: '−' + e.schaden + ' ❤️', farbe: '#ffb3c1' });
      break;
    case 'gebaut':
    case 'verbessert':
      if (turm) {
        const sp = spieler(e.spieler);
        EFFEKTE.push({ art: 'ring', t: 0, dauer: 0.4, x: tx, y: ty, r: 40, farbe: sp ? sp.farbe : '#ffffff' });
        if (e.art === 'verbessert') {
          EFFEKTE.push({ art: 'text', t: 0, dauer: 1, x: tx, y: ty - 26, text: '⬆️ Stufe ' + (turm.stufe + 1), farbe: '#ffffff' });
        }
      }
      break;
    case 'welle':
      aufblitzen = 0.25;
      break;
    case 'gewonnen':
      for (let i = 0; i < 6; i++) effektFuer({ art: 'entstoert', typ: 'pixel', x: 2 + i * 2.4, y: 2 + (i % 3) * 2, energie: 0 }, ansicht, karte, ich);
      break;
  }
}

/* Was in beiden Welten gleich aussieht: Banner, Zeichen, Geschenke —
   nur mit den Wörtern der Welt (Energie ⚡ / Gold 🪙 …) */
const BANNER_WORTE = {
  neon: { gewonnen: 'Der Beat-Kern spielt weiter!', verloren: 'Der Beat ist ausgegangen',
          heiss: 'Zu locker! Zähere Glitchies — und mehr Punkte', kuehl: 'Kurz durchatmen — die Glitchies sind etwas müder',
          pegelHoch: '🔥 Glitch-Pegel ', pegel: '🔥 Pegel ' },
  burg: { gewonnen: 'Der Kronschatz ist in Sicherheit!', verloren: 'Die Rabauken haben den Schatz',
          heiss: 'Zu locker! Frechere Rabauken — und mehr Punkte', kuehl: 'Kurz durchatmen — die Rabauken sind etwas müde',
          pegelHoch: '🔥 Übermut ', pegel: '🔥 Übermut ' }
};

function effektBanner(e, ansicht, karte) {
  const worte = weltWorte(karte.welt);
  const bw = BANNER_WORTE[karte.welt] || BANNER_WORTE.neon;
  const geld = ' ' + worte.geldSymbol;
  const spieler = function (id) { return ansicht.spieler.find(function (s) { return s.id === id; }); };

  switch (e.art) {
    case 'verkauft':
      delete TURM_BLICK[e.turm];
      EFFEKTE.push({ art: 'text', t: 0, dauer: 1, x: (e.x + 0.5) * FELD, y: (e.y + 0.5) * FELD,
                     text: '+' + e.energie + geld, farbe: '#ffe14d' });
      break;
    case 'welle':
      BANNER.push({ text: 'Welle ' + e.welle + '!', unter: e.bonus ? 'Früh gestartet: +' + e.bonus + geld : '', t: 0, dauer: 1.8 });
      break;
    case 'geschafft':
      BANNER.push({ text: 'Welle geschafft! 🎉', unter: '+' + e.energie + geld + ' für alle', t: 0, dauer: 2 });
      break;
    case 'tempo': {
      // Im Heimnetz: alle sehen, wer das Tempo geändert hat
      const sp = spieler(e.spieler);
      const wer = sp ? sp.avatar + ' ' + sp.name : '';
      BANNER.push(e.tempo > 1
        ? { text: '⏩ ' + e.tempo + '× schnell', unter: wer + ' dreht auf — gilt in den Wellen', t: 0, dauer: 1.6 }
        : { text: '▶ Normales Tempo', unter: wer + ' bremst wieder', t: 0, dauer: 1.6 });
      break;
    }
    case 'pegel':
      // Unter 0 kommt nie ein Ereignis — das Spiel hilft dort leise
      BANNER.push(e.hoch
        ? { text: bw.pegelHoch + e.pegel + '!', unter: bw.heiss, t: 0, dauer: 2.2 }
        : { text: bw.pegel + e.pegel, unter: bw.kuehl, t: 0, dauer: 1.8 });
      break;
    case 'gewonnen':
      BANNER.push({ text: '🏆 Gewonnen!', unter: bw.gewonnen, t: 0, dauer: 3 });
      break;
    case 'verloren':
      BANNER.push({ text: bw.verloren, unter: 'Gleich nochmal?', t: 0, dauer: 3 });
      break;
    case 'signal': {
      const sp = spieler(e.spieler);
      const symbol = { daumen: '👍', hilfe: '🆘', party: '🎉', warte: '⏳' }[e.signal] || '❓';
      const x = e.x !== undefined ? (e.x + 0.5) * FELD : BREITE / 2;
      const y = e.y !== undefined ? (e.y + 0.5) * FELD : 80;
      EFFEKTE.push({ art: 'blase', t: 0, dauer: 2.6, x: x, y: y, text: (sp ? sp.avatar + ' ' : '') + symbol,
                     farbe: sp ? sp.farbe : '#ffffff' });
      break;
    }
    case 'geschenkt': {
      const von = spieler(e.von), an = spieler(e.an);
      if (von && an) BANNER.push({ text: '🎁 ' + von.avatar + ' → ' + an.avatar, unter: von.name + ' schenkt ' + an.name + ' ' + e.energie + geld, t: 0, dauer: 2 });
      break;
    }
  }
}

/* Aus einer geraden Linie einen zackigen Blitz machen */
function zacken(punkte) {
  const neu = [punkte[0]];
  for (let i = 1; i < punkte.length; i++) {
    const a = punkte[i - 1], b = punkte[i];
    for (let k = 1; k <= 3; k++) {
      const f = k / 4;
      neu.push([a[0] + (b[0] - a[0]) * f + (Math.random() - 0.5) * 14, a[1] + (b[1] - a[1]) * f + (Math.random() - 0.5) * 14]);
    }
    neu.push(b);
  }
  return neu;
}

function zeichneEffekte(st, dt) {
  for (let i = EFFEKTE.length - 1; i >= 0; i--) {
    const f = EFFEKTE[i];
    f.t += dt;
    if (f.t >= f.dauer) { EFFEKTE.splice(i, 1); continue; }
    const rest = 1 - f.t / f.dauer;
    st.save();
    st.globalAlpha = rest;

    if (EFFEKT_ARTEN[f.art]) {
      EFFEKT_ARTEN[f.art](st, f, rest, dt);
    } else if (f.art === 'linie' || f.art === 'blitz') {
      st.globalCompositeOperation = 'lighter';
      st.strokeStyle = f.farbe;
      st.lineCap = 'round';
      st.lineJoin = 'round';
      st.beginPath();
      f.punkte.forEach(function (p, k) { if (k === 0) st.moveTo(p[0], p[1]); else st.lineTo(p[0], p[1]); });
      // Erst breit und durchsichtig (das Leuchten), dann schmal und hell
      st.globalAlpha = rest * 0.3;
      st.lineWidth = (f.art === 'blitz' ? 3 : f.breite) * 3.5;
      st.stroke();
      st.globalAlpha = rest;
      st.lineWidth = f.art === 'blitz' ? 3 : f.breite;
      st.stroke();
      st.strokeStyle = '#ffffff';
      st.lineWidth = 1.5;
      st.stroke();
    } else if (f.art === 'ring') {
      st.globalCompositeOperation = 'lighter';
      st.strokeStyle = f.farbe;
      const radius = f.r * (1 - rest * 0.7);
      st.globalAlpha = rest * 0.3;
      st.lineWidth = 10;
      st.beginPath();
      st.arc(f.x, f.y, radius, 0, Math.PI * 2);
      st.stroke();
      st.globalAlpha = rest;
      st.lineWidth = 3;
      st.stroke();
    } else if (f.art === 'strahlen') {
      st.globalCompositeOperation = 'lighter';
      st.lineWidth = 5;
      st.lineCap = 'round';
      for (let k = 0; k < 8; k++) {
        const winkel = k * Math.PI / 4 + (f.drehung ? Math.PI / 8 : 0);
        st.strokeStyle = REGENBOGEN[k % REGENBOGEN.length];
        st.beginPath();
        st.moveTo(f.x, f.y);
        st.lineTo(f.x + Math.cos(winkel) * f.r, f.y + Math.sin(winkel) * f.r);
        st.stroke();
      }
    } else if (f.art === 'bogen') {
      // Die Konfetti-Bombe fliegt im Bogen; dahinter eine Spur aus bunten Punkten
      const a = Math.min(1, f.t / (f.dauer * 0.5));
      const mx = (f.von[0] + f.nach[0]) / 2, my = Math.min(f.von[1], f.nach[1]) - 40;
      for (let k = 0; k <= 6; k++) {
        const s = a * k / 6;
        const bx = (1 - s) * (1 - s) * f.von[0] + 2 * (1 - s) * s * mx + s * s * f.nach[0];
        const by = (1 - s) * (1 - s) * f.von[1] + 2 * (1 - s) * s * my + s * s * f.nach[1];
        st.fillStyle = REGENBOGEN[k % REGENBOGEN.length];
        st.beginPath();
        st.arc(bx, by, k === 6 ? 5 : 2.5, 0, Math.PI * 2);
        st.fill();
      }
    } else if (f.art === 'konfetti') {
      for (const k of f.teile) {
        k.x += k.vx * dt;
        k.y += k.vy * dt;
        k.vy += 500 * dt;
        st.fillStyle = k.farbe;
        st.fillRect(k.x - k.g / 2, k.y - k.g / 2, k.g, k.g);
      }
    } else if (f.art === 'note') {
      const a = f.t / f.dauer;
      const x = f.x + (f.zx - f.x) * a, y = f.y + (f.zy - f.y) * a - Math.sin(a * Math.PI) * 40;
      st.globalAlpha = 1 - a * 0.5;
      st.fillStyle = '#ffffff';
      st.font = 'bold 20px system-ui, sans-serif';
      st.textAlign = 'center';
      st.fillText('♪', x, y);
    } else if (f.art === 'text') {
      st.fillStyle = f.farbe;
      st.font = 'bold 17px system-ui, sans-serif';
      st.textAlign = 'center';
      st.lineWidth = 3;
      st.strokeStyle = 'rgba(0, 0, 0, 0.55)';
      st.strokeText(f.text, f.x, f.y - (1 - rest) * 30);
      st.fillText(f.text, f.x, f.y - (1 - rest) * 30);
    } else if (f.art === 'blase') {
      const y = f.y - 34 - Math.min(f.t, 0.3) * 20;
      st.globalAlpha = Math.min(1, rest * 3);
      st.fillStyle = 'rgba(13, 20, 51, 0.9)';
      st.strokeStyle = f.farbe;
      st.lineWidth = 3;
      rundesRechteck(st, f.x - 40, y - 22, 80, 40, 14);
      st.fill();
      st.stroke();
      st.fillStyle = '#ffffff';
      st.font = '22px system-ui, sans-serif';
      st.textAlign = 'center';
      st.textBaseline = 'middle';
      st.fillText(f.text, f.x, y - 1);
    }
    st.restore();
  }
}

/* Wie ein Banner aussieht — Neon leuchtet; andere Welten bringen
   ihren eigenen Stil mit (maler.banner, z. B. Pergament in der Burg) */
const NEON_BANNER = {
  schrift: 'system-ui, sans-serif',
  box: function (st, b, h, farben) {
    st.fillStyle = 'rgba(6, 10, 28, 0.82)';
    st.strokeStyle = farben ? farben.bahn : '#3af0ff';
    st.lineWidth = 2;
    rundesRechteck(st, -260, -62, 520, h, 22);
    st.fill();
    st.stroke();
  },
  titel: '#ffffff', unter: '#ffe14d',
  leuchten: function (farben) { return farben ? farben.bahn : '#3af0ff'; }
};

function zeichneBanner(st, dt, farben, maler) {
  if (BANNER.length === 0) return;
  const stil = (maler && maler.banner) || NEON_BANNER;
  const b = BANNER[0];
  b.t += dt;
  if (b.t >= b.dauer) { BANNER.shift(); return; }
  const ein = Math.min(1, b.t / 0.25), aus = Math.min(1, (b.dauer - b.t) / 0.4);
  // Das Banner wächst beim Erscheinen ein bisschen auf
  const gross = 0.85 + 0.15 * ein;
  st.save();
  st.globalAlpha = Math.min(ein, aus);
  st.translate(BREITE / 2, HOEHE / 2);
  st.scale(gross, gross);
  // Lange Untertitel werden umgebrochen — die Box wächst mit
  st.font = 'bold 20px ' + stil.schrift;
  const zeilen = b.unter ? umbrechen(st, b.unter, 470) : [];
  stil.box(st, b, zeilen.length ? 88 + zeilen.length * 24 : 84, farben);
  // Neue Art: ihr Bild neben dem Titel
  if (b.typ) {
    st.save();
    st.translate(-245, -58);
    malerFuer(NEON_KARTEN.GLITCHIES[b.typ].welt).wesen(st,
      { id: 1, typ: b.typ, hp: 100, langsam: false, schild: NEON_KARTEN.GLITCHIES[b.typ].schild || 0, entdeckt: true },
      { x: 0.6, y: 0.75 }, { x: 0.8, y: 0.75 }, b.t, 0);
    st.restore();
  }
  st.textAlign = 'center';
  st.textBaseline = 'middle';
  const leuchten = stil.leuchten(farben);
  if (leuchten) {
    st.shadowColor = leuchten;
    st.shadowBlur = 16;
  }
  st.fillStyle = stil.titel;
  st.font = 'bold ' + (b.typ ? 38 : 44) + 'px ' + stil.schrift;
  st.fillText(b.text, b.typ ? 25 : 0, -22);
  if (zeilen.length) {
    st.shadowBlur = 0;
    st.fillStyle = stil.unter;
    st.font = 'bold 20px ' + stil.schrift;
    zeilen.forEach(function (z, i) { st.fillText(z, 0, 24 + i * 24); });
  }
  st.restore();
}

/* Einen Text in Zeilen zerlegen, die höchstens »breite« Punkte breit sind */
function umbrechen(st, text, breite) {
  const zeilen = [];
  let zeile = '';
  for (const wort of text.split(' ')) {
    const probe = zeile ? zeile + ' ' + wort : wort;
    if (zeile && st.measureText(probe).width > breite) { zeilen.push(zeile); zeile = wort; }
    else zeile = probe;
  }
  if (zeile) zeilen.push(zeile);
  return zeilen;
}

/* »Neu: Flatterling!« — wenn eine Glitchie-Art zum ersten Mal auftaucht */
function neuerGlitchieBanner(typ) {
  const g = NEON_KARTEN.GLITCHIES[typ];
  BANNER.push({ text: 'Neu: ' + g.name + '!', unter: g.text, typ: typ, t: 0, dauer: 3.5 });
}

function leereEffekte() {
  EFFEKTE.length = 0;
  BANNER.length = 0;
  FUNKEN.length = 0;
  TREFFER = {};
  for (const id of Object.keys(TURM_BLICK)) delete TURM_BLICK[id];
  beben = 0;
  aufblitzen = 0;
  for (const welt of Object.keys(MALER)) if (MALER[welt].leere) MALER[welt].leere();
}

/* Eine kleine Vorschau einer Karte: 10 × 10 Punkte pro Feld
   (für die Kartenwahl, die Lobby und die Werkstatt-Liste) */
function zeichneMiniKarte(leinwandKlein, raster, thema, welt) {
  const st = leinwandKlein.getContext && leinwandKlein.getContext('2d');
  if (!st) return;
  malerFuer(welt).mini(st, raster, thema);
}

function neonMini(st, raster, thema) {
  const t = themaFuer(thema);
  const farben = { '.': t.mitte, '#': t.bahn, 'S': '#3af0ff', 'K': '#ffffff', 'x': '#3a2a70' };
  for (let y = 0; y < raster.length; y++) {
    for (let x = 0; x < raster[y].length; x++) {
      st.fillStyle = farben[raster[y][x]] || '#000';
      st.fillRect(x * 10, y * 10, 10, 10);
    }
  }
}

/* ============================================================
   DER NEON-MALER
   ============================================================ */
MALER.neon = {
  hintergrund: baueNeonHintergrund,
  umgebung: neonUmgebung,
  start: zeichnePortal,
  kern: zeichneKern,
  turm: zeichneTurm,
  wesen: zeichneGlitchie,
  effekt: effektNeon,
  mini: neonMini,
  werkstatt: {
    bild: neonWerkstattBild,
    fluss: zeichneDatenfluss
  }
};

/* Die Werkstatt in Neon: dunkles Raster, Bahn als leuchtende Kacheln */
function neonWerkstattBild(r) {
  const bild = document.createElement('canvas');
  bild.width = BREITE;
  bild.height = HOEHE;
  const st = bild.getContext('2d');
  st.fillStyle = NEON.nacht;
  st.fillRect(0, 0, BREITE, HOEHE);
  st.strokeStyle = NEON.raster;
  st.beginPath();
  for (let x = 0; x <= BREITE; x += FELD) { st.moveTo(x + 0.5, 0); st.lineTo(x + 0.5, HOEHE); }
  for (let y = 0; y <= HOEHE; y += FELD) { st.moveTo(0, y + 0.5); st.lineTo(BREITE, y + 0.5); }
  st.stroke();
  for (let y = 0; y < r.length; y++) {
    for (let x = 0; x < r[y].length; x++) {
      const c = r[y][x];
      if (c === '.') {
        st.strokeStyle = 'rgba(120, 170, 255, 0.13)';
        rundesRechteck(st, x * FELD + 6, y * FELD + 6, FELD - 12, FELD - 12, 8);
        st.stroke();
      } else if (c === 'x') {
        zeichneHochhaus(st, x, y);
      } else {
        st.fillStyle = 'rgba(255, 61, 242, 0.55)';
        rundesRechteck(st, x * FELD + 8, y * FELD + 8, FELD - 16, FELD - 16, 10);
        st.fill();
      }
    }
  }
  return bild;
}
