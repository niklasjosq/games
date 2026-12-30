/* ============================================================
   BURG-WÄCHTER — die Pixel-Bilder.

   Alles wird in ganz kleiner Auflösung gemalt (ein Feld hat hier
   20 × 20 Pünktchen statt 60 × 60) und dann OHNE Glätten auf das
   Dreifache vergrößert. So sieht alles aus wie in einem alten
   Strategiespiel: dicke, klare Pixel.

   Jedes Bild wird nur EINMAL gemalt und dann aufgehoben (pro Turm,
   Stufe und Teamfarbe; pro Wesen und Schritt). Wer gemalt wird,
   bekommt zum Schluss automatisch einen dunklen Rand — das spart
   viel Malarbeit und sieht nach »echter« Pixel-Kunst aus.

   Alle Bilder sind für dieses Spiel selbst entworfen.
   ============================================================ */

const PIXEL = 3;                 // 1 Pünktchen = 3 × 3 Punkte auf der Leinwand
const BURG_FELD = FELD / PIXEL;  // 20 Pünktchen pro Feld

/* Die Farbkiste der Burg — warm, erdig, ein bisschen wie Bilderbuch */
const BF = {
  umriss: '#1d1611',
  stein: ['#d2cbbf', '#a69f94', '#787166', '#4f4941'],
  steinBlau: ['#d6e2ea', '#a6b8c6', '#738898', '#4b5a68'],
  steinDunkel: ['#a8a4b6', '#7c788e', '#57546a', '#3a384a'],
  steinRot: ['#e0b49a', '#c08466', '#8e5a42', '#5e3a2a'],
  putz: ['#f4efe2', '#ddd4c0', '#b0a690', '#7c735f'],
  holz: ['#cf9a5c', '#9c6a36', '#6a431e', '#432a12'],
  dach: ['#e06a44', '#b4442a', '#7a2a18'],
  stroh: ['#e8c46a', '#c09a42', '#8a6a24'],
  gold: ['#fff2a8', '#ffd23f', '#d69a1a', '#8a5a0c'],
  metall: ['#eef2f6', '#b4bec8', '#7a8694', '#4c5560'],
  eis: ['#ffffff', '#c4ecff', '#7fcaf2', '#3d8ac4'],
  gruen: ['#a6e05a', '#78bf3c', '#4f8f28', '#2f5c18'],
  haut: ['#ffd9b0', '#e8ad7c', '#b87a4c'],
  weiss: '#f6f2e6',
  auge: '#1d1611'
};

/* ---------- Der kleine Mal-Kasten ---------- */
function neueLeinwand(b, h) {
  const c = document.createElement('canvas');
  c.width = b;
  c.height = h;
  return c;
}

function pixelStift(st) {
  return {
    st: st,
    /* Rechteck */
    r: function (x, y, b, h, f) { st.fillStyle = f; st.fillRect(Math.round(x), Math.round(y), b, h); },
    /* ein Pünktchen */
    p: function (x, y, f) { st.fillStyle = f; st.fillRect(Math.round(x), Math.round(y), 1, 1); },
    /* gefüllte Ellipse um (cx, cy) */
    d: function (cx, cy, rx, ry, f) {
      st.fillStyle = f;
      for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) {
        for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
          const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
          if (dx * dx + dy * dy <= 1) st.fillRect(x, y, 1, 1);
        }
      }
    },
    /* Linie Pünktchen für Pünktchen */
    l: function (x0, y0, x1, y1, f) {
      st.fillStyle = f;
      x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
      const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
      let fehler = dx + dy;
      for (let n = 0; n < 200; n++) {
        st.fillRect(x0, y0, 1, 1);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * fehler;
        if (e2 >= dy) { fehler += dy; x0 += sx; }
        if (e2 <= dx) { fehler += dx; y0 += sy; }
      }
    }
  };
}

/* Um alles, was gemalt ist, einen dunklen Rand legen (4 Nachbarn) */
function umrande(st, b, h, farbe) {
  const bild = st.getImageData(0, 0, b, h);
  const d = bild.data;
  const voll = function (x, y) { return x >= 0 && y >= 0 && x < b && y < h && d[(y * b + x) * 4 + 3] > 40; };
  const rand = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < b; x++) {
      if (voll(x, y)) continue;
      if (voll(x - 1, y) || voll(x + 1, y) || voll(x, y - 1) || voll(x, y + 1)) rand.push(x, y);
    }
  }
  st.fillStyle = farbe;
  for (let i = 0; i < rand.length; i += 2) st.fillRect(rand[i], rand[i + 1], 1, 1);
}

/* Ein Bild malen (b × h Pünktchen) und mit Rand zurückgeben */
function pixelBild(b, h, malen, ohneRand) {
  const c = neueLeinwand(b, h);
  const st = c.getContext('2d');
  malen(pixelStift(st));
  if (!ohneRand) umrande(st, b, h, BF.umriss);
  return c;
}

/* Dasselbe Bild in einer Farbe (weiß zum Aufblitzen, hellblau für Eis) */
function weissesBild(quelle, farbe) {
  const c = neueLeinwand(quelle.width, quelle.height);
  const st = c.getContext('2d');
  st.drawImage(quelle, 0, 0);
  st.globalCompositeOperation = 'source-in';
  st.fillStyle = farbe || '#ffffff';
  st.fillRect(0, 0, c.width, c.height);
  return c;
}

/* Eine Farbe dunkler machen (für die zweite Teamfarbe) */
function dunkler(hex, anteil) {
  const n = parseInt(hex.slice(1), 16);
  const f = 1 - anteil;
  const r = Math.round(((n >> 16) & 255) * f), g = Math.round(((n >> 8) & 255) * f), b = Math.round((n & 255) * f);
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

/* ============================================================
   TÜRME — 16 × 18 Pünktchen. Unten der Körper (Stein oder Holz),
   oben, was den Turm ausmacht. team = Farbe des Kindes (Banner).
   ============================================================ */
const TURM_B = 16, TURM_H = 18;

function steinKoerper(p, team, stufe, ton) {
  const S = ton || BF.stein;
  p.r(3, 9, 10, 8, S[1]);
  for (let y = 10; y <= 16; y += 2) p.r(3, y, 10, 1, S[2]);                 // waagrechte Fugen
  for (let y = 9; y <= 16; y += 2) {
    for (let x = (y % 4 === 1 ? 5 : 7); x < 13; x += 4) p.p(x, y, S[2]);     // versetzte Steine
  }
  p.r(3, 9, 1, 8, S[0]);                                                     // Licht von links
  p.r(12, 9, 1, 8, S[3]);                                                    // Schatten rechts
  // Tür
  p.r(7, 13, 3, 4, BF.holz[3]);
  p.p(8, 13, BF.holz[2]);
  p.p(9, 15, BF.gold[2]);
  // Banner in der Farbe des Kindes
  p.r(4, 10, 2, 3, team);
  p.p(4, 13, team);
  p.p(5, 10, dunkler(team, 0.3));
  if (stufe >= 1) {
    for (let x = 3; x <= 12; x += 3) p.p(x, 9, BF.gold[1]);               // goldene Nieten
  }
}

/* Zinnen oben auf einem Steinturm */
function zinnen(p, S, mitte) {
  p.r(2, 8, 12, 1, S[0]);
  p.r(2, 6, 2, 2, S[1]); p.p(2, 6, S[0]);
  p.r(12, 6, 2, 2, S[2]);
  if (mitte) { p.r(7, 6, 2, 2, S[1]); p.p(7, 6, S[0]); }
}

function holzKoerper(p, team, stufe) {
  const H = BF.holz;
  // Pfosten
  p.r(3, 9, 2, 8, H[1]); p.r(3, 9, 1, 8, H[0]);
  p.r(11, 9, 2, 8, H[1]); p.r(12, 9, 1, 8, H[2]);
  // Kreuzstreben
  p.l(5, 10, 10, 15, H[2]);
  p.l(10, 10, 5, 15, H[2]);
  p.r(5, 12, 6, 1, H[1]);
  // Plattform
  p.r(2, 8, 12, 1, H[2]);
  p.r(2, 8, 12, 1, H[1]);
  p.r(2, 9, 12, 1, H[3]);
  // Banner
  p.r(7, 10, 2, 3, team);
  p.p(7, 13, team);
  p.p(8, 10, dunkler(team, 0.3));
  if (stufe >= 1) { p.p(3, 8, BF.gold[1]); p.p(12, 8, BF.gold[1]); p.p(7, 8, BF.gold[1]); }
}

const TURM_MALER = {
  bogen: function (p, team, stufe) {
    holzKoerper(p, team, stufe);
    // Spitzes Ziegeldach
    for (let y = 1; y <= 7; y++) {
      const halb = y;
      p.r(8 - halb, y, halb * 2, 1, BF.dach[1]);
      p.p(8 - halb, y, BF.dach[0]);
      p.p(7 + halb, y, BF.dach[2]);
    }
    for (let y = 3; y <= 7; y += 2) p.r(9 - y, y, (y - 1) * 2, 1, BF.dach[2]);
    p.r(1, 7, 14, 1, BF.dach[2]);
    if (stufe >= 1) p.r(7, 0, 2, 1, BF.gold[1]);
  },
  eis: function (p, team, stufe) {
    steinKoerper(p, team, stufe, BF.steinBlau);
    zinnen(p, BF.steinBlau);
    const E = BF.eis;
    p.r(7, 0, 2, 1, E[1]);
    p.r(6, 1, 4, 2, E[2]);
    p.r(5, 3, 6, 2, E[2]);
    p.r(6, 5, 4, 2, E[3]);
    p.r(7, 7, 2, 1, E[3]);
    p.r(6, 1, 2, 4, E[1]); p.p(7, 1, E[0]); p.p(6, 3, E[0]);
    p.r(9, 3, 2, 3, E[3]);
  },
  gewitter: function (p, team, stufe) {
    steinKoerper(p, team, stufe, BF.steinDunkel);
    zinnen(p, BF.steinDunkel);
    p.r(7, 3, 2, 5, BF.holz[1]);           // Kupferstange
    p.p(7, 3, BF.gold[2]);
    p.d(8, 2, 1.8, 1.8, BF.gold[1]);       // Kugel
    p.p(7, 1, BF.gold[0]);
  },
  armbrust: function (p, team, stufe) {
    holzKoerper(p, team, stufe);
    const M = BF.metall, H = BF.holz;
    // 8 Bolzen in alle Richtungen
    p.r(2, 4, 12, 1, H[1]); p.p(1, 4, M[1]); p.p(14, 4, M[1]);
    p.r(7, 1, 2, 7, H[1]); p.r(7, 0, 2, 1, M[1]);
    p.l(3, 1, 12, 7, H[2]); p.l(12, 1, 3, 7, H[2]);
    p.p(3, 1, M[1]); p.p(12, 1, M[1]);
    p.d(8, 4.5, 2.6, 2.4, H[2]);
    p.d(7.6, 4.1, 1.6, 1.4, H[0]);
    p.p(8, 4, M[0]);
  },
  kanone: function (p, team, stufe) {
    steinKoerper(p, team, stufe);
    zinnen(p, BF.stein);
    const M = BF.metall;
    p.r(5, 6, 2, 2, BF.holz[2]); p.r(10, 6, 2, 2, BF.holz[2]);   // Räder
    p.d(8, 4.5, 3, 2.6, M[3]);                                   // Kanone
    p.r(9, 3, 5, 3, M[3]);
    p.r(9, 3, 5, 1, M[2]);
    p.r(13, 3, 1, 3, M[2]);
    p.d(7, 3.8, 1.3, 1, M[2]);
    p.p(6, 3, M[1]);
  },
  balliste: function (p, team, stufe) {
    holzKoerper(p, team, stufe);
    const H = BF.holz, M = BF.metall;
    p.r(6, 3, 4, 5, H[2]); p.r(6, 3, 2, 5, H[1]);          // Gestell
    p.r(1, 4, 14, 2, H[3]);                                // dicker Bogen
    p.r(1, 4, 14, 1, H[1]);
    p.r(1, 6, 2, 1, H[3]); p.r(13, 6, 2, 1, H[3]);
    p.l(2, 6, 7, 7, M[1]); p.l(13, 6, 8, 7, M[1]);         // Sehne
    p.r(7, 0, 2, 7, H[0]);                                 // Bolzen
    p.r(7, 0, 2, 2, M[1]); p.p(7, 0, M[0]);
  },
  drache: function (p, team, stufe) {
    steinKoerper(p, team, stufe, BF.steinRot);
    zinnen(p, BF.steinRot);
    const G = BF.gruen;
    p.d(6.5, 4, 3.2, 3, G[2]);                 // Kopf
    p.d(6, 3.4, 2.4, 2, G[1]);
    p.r(8, 3, 5, 3, G[2]);                     // Schnauze
    p.r(8, 3, 5, 1, G[1]);
    p.r(9, 5, 4, 1, '#7a1e14');                // offenes Maul
    p.p(12, 5, BF.weiss); p.p(10, 5, BF.weiss);
    p.p(7, 2, BF.gold[1]);                     // Auge
    p.p(12, 3, G[3]);                          // Nasenloch
    p.l(4, 1, 3, 0, G[3]); p.l(6, 1, 6, 0, G[3]);   // Hörnchen
  },
  netzwerfer: function (p, team, stufe) {
    holzKoerper(p, team, stufe);
    const N = ['#efe4c0', '#cdbd8e', '#9c8a5a'];
    p.d(7.5, 4.5, 4, 3.2, N[1]);
    p.d(7, 4, 3, 2.2, N[0]);
    for (let i = 0; i < 4; i++) { p.l(4 + i * 2, 2, 6 + i * 2, 7, N[2]); p.l(10 - i * 2, 2, 8 - i * 2, 7, N[2]); }
    p.l(12, 1, 13, 3, BF.metall[2]);           // Haken
    p.p(12, 4, BF.metall[2]); p.p(11, 4, BF.metall[2]);
  },
  muehle: function (p, team, stufe) {
    steinKoerper(p, team, stufe, BF.putz);
    // Strohdach
    for (let y = 2; y <= 8; y++) {
      const halb = Math.min(6, y);
      p.r(8 - halb, y, halb * 2, 1, BF.stroh[1]);
      p.p(8 - halb, y, BF.stroh[0]);
      if (y % 2 === 0) p.r(8 - halb + 1, y, halb * 2 - 2, 1, BF.stroh[2]);
    }
    p.r(7, 1, 2, 1, BF.stroh[2]);
    p.d(8, 5, 1.4, 1.4, BF.holz[2]);           // Nabe (die Flügel malt der Maler, sie drehen sich)
  },
  leuchtfeuer: function (p, team, stufe) {
    steinKoerper(p, team, stufe);
    zinnen(p, BF.stein);
    const M = BF.metall;
    p.r(5, 5, 6, 2, M[3]);                     // Feuerschale
    p.r(5, 5, 6, 1, M[2]);
    p.r(6, 7, 4, 1, M[3]);
    p.r(6, 4, 4, 1, BF.holz[2]);               // Holzscheite (die Flamme flackert im Maler)
  },
  mine: function (p, team, stufe) {
    const S = BF.stein, H = BF.holz;
    p.d(8, 13, 7, 4, S[2]);                    // Felshügel
    p.d(7, 12, 5.5, 3, S[1]);
    p.p(4, 12, S[0]); p.p(5, 11, S[0]); p.p(11, 14, S[3]);
    p.r(6, 12, 4, 5, '#1a120c');               // Stolleneingang
    p.r(5, 11, 1, 6, H[1]); p.r(10, 11, 1, 6, H[2]); p.r(5, 11, 6, 1, H[1]);
    // Förderturm mit Rad (das Rad dreht sich im Maler)
    p.l(4, 10, 7, 2, H[2]); p.l(12, 10, 9, 2, H[2]);
    p.r(6, 2, 5, 1, H[1]);
    // Lore mit Gold
    p.r(11, 14, 4, 2, M_LORE);
    p.r(11, 13, 4, 1, BF.gold[1]); p.p(12, 12, BF.gold[0]); p.p(13, 13, BF.gold[2]);
    // Fähnchen in der Farbe des Kindes
    p.r(2, 7, 1, 5, H[3]); p.r(3, 7, 2, 2, team);
    if (stufe >= 1) { p.p(7, 15, BF.gold[1]); p.p(8, 14, BF.gold[1]); }
  }
};
const M_LORE = '#6d6a66';

const TURM_BILDER = {};

/* Das Bild eines Turms (gemerkt) — ganz: Körper + Spitze + Rand */
function burgTurmBild(typ, stufe, team) {
  const schluessel = typ + ':' + stufe + ':' + team;
  if (!TURM_BILDER[schluessel]) {
    const maler = TURM_MALER[typ];
    TURM_BILDER[schluessel] = pixelBild(TURM_B, TURM_H, function (p) { if (maler) maler(p, team, stufe); });
  }
  return TURM_BILDER[schluessel];
}

/* ============================================================
   RABAUKEN — schauen nach rechts (nach links wird gespiegelt).
   schritt 0 / 1 = die beiden Lauf-Bilder.
   ============================================================ */
const WESEN_MALER = {
  kobold: { b: 14, h: 14, malen: function (p, schritt) {
    const G = BF.gruen, H = BF.holz;
    beine(p, schritt, 5, 9, 12, H[3]);
    p.d(7, 9.5, 3.6, 2.6, H[1]);               // Kittel
    p.r(4, 10, 7, 1, H[3]);
    p.d(7, 5.5, 3.7, 3.3, G[2]);               // Kopf
    p.d(6.5, 5, 3, 2.7, G[1]);
    p.p(2, 4, G[1]); p.p(1, 3, G[1]); p.p(3, 5, G[1]);     // spitze Ohren
    p.p(11, 4, G[2]); p.p(12, 3, G[2]);
    auge(p, 8, 4);
    p.r(9, 7, 2, 1, '#2a1a10'); p.p(10, 7, BF.weiss);       // Grinsen mit Zahn
  } },
  wichtel: { b: 12, h: 13, malen: function (p, schritt) {
    beine(p, schritt, 4, 7, 11, '#3a2a18');
    p.d(6, 8.5, 2.8, 2.2, '#3f6fb8');          // Kittel
    p.d(6, 6, 2.6, 2.2, BF.haut[0]);           // Gesicht
    p.d(5, 7.5, 2.2, 1.4, BF.weiss);           // Bart
    // Zipfelmütze, die nach hinten weht
    p.r(3, 3, 6, 2, '#e0483a'); p.r(2, 2, 4, 1, '#e0483a'); p.p(1, 1, '#e0483a'); p.p(0, 1, '#b8302a');
    p.p(8, 3, '#ff7a5a');
    auge(p, 7, 5, true);
    p.p(9, 6, BF.haut[2]);                     // Nase
  } },
  brocken: { b: 20, h: 20, malen: function (p, schritt) {
    const S = BF.stein;
    beine(p, schritt, 6, 12, 17, S[3], 2);
    p.d(10, 10, 8, 6.8, S[2]);
    p.d(9, 9, 6.8, 5.6, S[1]);
    p.d(7, 7, 3, 2, S[0]);
    p.d(5, 5.5, 3, 1.6, '#6f9a3a');            // Moos
    p.p(13, 13, S[3]); p.p(14, 12, S[3]); p.p(4, 12, S[3]);
    auge(p, 12, 8); auge(p, 15, 8);
    p.r(13, 12, 3, 1, S[3]);                   // Mund
  } },
  glibber: { b: 16, h: 15, malen: function (p, schritt) {
    const Q = ['#b4f5d8', '#5fd3a8', '#2f9a78'];
    const breit = schritt ? 6.8 : 6, hoch = schritt ? 4.4 : 5.2;
    p.d(8, 13 - hoch, breit, hoch, Q[2]);
    p.d(7.4, 12.4 - hoch, breit - 1.2, hoch - 1, Q[1]);
    p.d(5.5, 10.5 - hoch, 1.6, 1.1, Q[0]);
    p.p(3, 13, Q[1]); p.p(13, 13, Q[2]);
    auge(p, 9, 12 - hoch * 1.2); auge(p, 12, 12 - hoch * 1.2);
  } },
  glibberchen: { b: 10, h: 10, malen: function (p, schritt) {
    const Q = ['#b4f5d8', '#5fd3a8', '#2f9a78'];
    const hoch = schritt ? 2.8 : 3.4;
    p.d(5, 8.5 - hoch, 3.8, hoch, Q[2]);
    p.d(4.6, 8.1 - hoch, 3, hoch - 0.6, Q[1]);
    p.p(3, 9 - hoch * 1.8, Q[0]);
    auge(p, 6, 8 - hoch * 1.3, true);
  } },
  ritter: { b: 15, h: 16, malen: function (p, schritt) {
    const M = BF.metall;
    beine(p, schritt, 5, 9, 14, M[3]);
    p.d(7.5, 10.5, 4, 3, M[2]);                // Rüstung
    p.d(7, 10, 3, 2.2, M[1]);
    p.r(4, 11, 7, 1, '#7a4a20');               // Gürtel
    p.d(7.5, 6, 3.6, 3.6, M[2]);               // Helm
    p.d(7, 5.5, 2.8, 2.8, M[1]);
    p.r(8, 6, 4, 1, M[3]);                     // Sehschlitz
    p.p(10, 6, '#ffe27a');                     // ein Auge blitzt heraus
    p.r(6, 1, 2, 2, '#e0483a'); p.p(5, 1, '#e0483a'); p.p(5, 0, '#b8302a');   // Federbusch
  } },
  flederich: { b: 15, h: 13, malen: function (p, schritt) {
    const L = ['#b893e8', '#9468d0', '#5e3a90'];
    // Flügel: oben oder unten
    if (schritt) {
      p.l(1, 4, 5, 7, L[2]); p.r(1, 5, 4, 2, L[1]); p.l(13, 4, 10, 7, L[2]); p.r(10, 5, 4, 2, L[1]);
    } else {
      p.l(1, 9, 5, 7, L[2]); p.r(1, 7, 4, 2, L[1]); p.l(13, 9, 10, 7, L[2]); p.r(10, 7, 4, 2, L[1]);
    }
    p.d(7.5, 7, 3.2, 3, L[1]);
    p.d(7, 6.5, 2.4, 2.2, L[0]);
    p.p(5, 3, L[1]); p.p(5, 2, L[2]); p.p(10, 3, L[1]); p.p(10, 2, L[2]);   // Öhrchen
    auge(p, 7, 6, true); auge(p, 9, 6, true);
    p.p(8, 9, BF.weiss);
  } },
  knappe: { b: 14, h: 14, malen: function (p, schritt) {
    beine(p, schritt, 5, 8, 12, '#4a3020');
    p.d(6.5, 9.5, 3.4, 2.6, '#c77d3a');        // Wams
    p.r(4, 10, 6, 1, '#7a4a20');
    p.d(6.5, 5.5, 3, 3, BF.haut[0]);           // Kopf
    p.d(5.5, 4, 3, 1.6, '#8a5a2e');            // Haare
    p.r(3, 3, 6, 1, '#8a5a2e');
    auge(p, 8, 5, true);
    p.p(9, 7, '#a8503a');
  } },
  schleicher: { b: 14, h: 14, malen: function (p, schritt) {
    const U = ['#8faa86', '#6f8a6a', '#4a5e46'];
    beine(p, schritt, 5, 8, 12, '#2e3a2c');
    p.d(7, 8.5, 4.4, 4, U[2]);                 // Umhang
    p.d(6.5, 8, 3.6, 3.2, U[1]);
    p.d(7, 5, 3.4, 3.2, U[2]);                 // Kapuze
    p.d(8, 5.5, 2.2, 2, '#1d2a1c');            // dunkles Gesicht
    p.p(8, 5, '#ffe27a'); p.p(10, 5, '#ffe27a');   // leuchtende Augen
    p.p(4, 3, U[0]); p.p(5, 2, U[0]);
  } },
  kraeuter: { b: 14, h: 15, malen: function (p, schritt) {
    const G = BF.gruen;
    beine(p, schritt, 5, 8, 13, '#5e3b1a');
    p.d(6.5, 10, 3.4, 2.6, '#8a6a3c');         // Kittel
    p.d(6.5, 6.5, 3, 2.8, BF.haut[0]);         // Kopf
    // Blätter-Haare
    p.d(4.5, 3.5, 2, 1.4, G[1]); p.d(7.5, 3, 2, 1.4, G[0]); p.d(5, 4.5, 2.4, 1, G[2]);
    p.p(9, 1, G[2]); p.p(8, 2, G[1]);
    auge(p, 8, 6, true);
    p.p(9, 8, '#a8503a');
    // Kräuterbüschel in der Hand
    p.r(10, 9, 1, 3, G[3]); p.p(11, 8, G[0]); p.p(10, 7, G[1]); p.p(12, 9, G[1]);
  } },
  koenig: { b: 22, h: 22, malen: function (p, schritt) {
    const G = BF.gruen;
    beine(p, schritt, 8, 13, 20, '#4a2a12', 2);
    p.d(10.5, 15, 6.5, 4.6, '#9a2a2a');        // Mantel
    p.d(10, 14.5, 5.4, 3.8, '#c83a3a');
    p.r(5, 17, 11, 1, BF.weiss);               // Pelzsaum
    p.d(11, 15, 3, 2.4, '#e8c08a');            // Bäuchlein
    p.d(10.5, 8.5, 5.4, 4.8, G[2]);            // großer Kopf
    p.d(10, 8, 4.6, 4, G[1]);
    p.p(4, 7, G[1]); p.p(3, 6, G[1]); p.p(2, 5, G[1]);   // Ohren
    p.p(16, 7, G[2]); p.p(17, 6, G[2]);
    auge(p, 12, 7); auge(p, 15, 7);
    p.r(12, 11, 4, 1, '#2a1a10'); p.p(13, 11, BF.weiss); p.p(15, 11, BF.weiss);
    // schiefe Krone
    p.r(7, 3, 7, 2, BF.gold[1]); p.r(7, 4, 7, 1, BF.gold[2]);
    p.p(7, 2, BF.gold[1]); p.p(10, 1, BF.gold[1]); p.p(10, 2, BF.gold[1]); p.p(13, 2, BF.gold[1]);
    p.p(10, 3, '#e0483a'); p.p(8, 3, '#3f86c0');
  } }
};

/* Zwei Beinchen, die sich abwechseln */
function beine(p, schritt, links, rechts, y, farbe, dick) {
  const b = dick || 1;
  const v = schritt ? 1 : 0;
  p.r(links + v, y, b, 2, farbe);
  p.r(rechts - v, y, b, 2, farbe);
}

/* Ein großes freundliches Auge, das nach rechts schaut */
function auge(p, x, y, klein) {
  if (klein) { p.p(x, y, BF.weiss); p.p(x + 1, y, BF.auge); return; }
  p.r(x, y, 2, 2, BF.weiss);
  p.p(x + 1, y + 1, BF.auge);
}

const WESEN_BILDER = {};

/* Das Bild eines Wesens (gemerkt): {bild, weiss, b, h} */
function burgWesenBild(typ, schritt) {
  const schluessel = typ + ':' + schritt;
  if (!WESEN_BILDER[schluessel]) {
    const w = WESEN_MALER[typ] || WESEN_MALER.kobold;
    const bild = pixelBild(w.b, w.h, function (p) { w.malen(p, schritt); });
    WESEN_BILDER[schluessel] = { bild: bild, weiss: weissesBild(bild), eis: weissesBild(bild, '#a8e4ff'), b: w.b, h: w.h };
  }
  return WESEN_BILDER[schluessel];
}
