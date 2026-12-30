/* ============================================================
   HIMMELSINSELN — die Pixel-Bilder.

   Alles wird ganz klein gemalt (ein Feld = 16 × 16 Pünktchen) und dann
   ohne Glätten auf das Dreifache vergrößert. Jedes Bild entsteht nur
   einmal und wird aufgehoben. Fast alle bekommen zum Schluss von allein
   einen dunklen Rand — das macht sie klar lesbar.

   Neues Wesen? Ein Eintrag in WESEN_BILDER. Neues Fundstück oder eine
   neue Figur? Ein Eintrag in DING_BILDER oder LEUTE. Eine neue Gegend?
   Ein Eintrag in LANDSCHAFT. Alles für die fernen Inseln (Pilzwald,
   Uhrwerkstadt, Frostgipfel) steht in bilder-ferne.js.

   Alle Bilder sind für dieses Spiel selbst entworfen.
   ============================================================ */

const PIXEL = 3;                  // 1 Pünktchen = 3 × 3 Punkte auf der Leinwand
const KACHEL = 16;                // so viele Pünktchen hat ein Feld
const FELD = KACHEL * PIXEL;      // 48 Punkte

const FARBE = {
  umriss: '#1a1626',
  haut: ['#ffd9b0', '#e6a97a'],
  holz: ['#d39c5e', '#a06c38', '#6e4520', '#442a14'],
  stein: ['#d7dbe6', '#a7adc0', '#747b93', '#4a5068'],
  stahl: ['#f2f6fb', '#b9c4d3', '#7d8aa0', '#4f5a70'],
  gold: ['#fff3b0', '#ffd23f', '#d8971c', '#8c5a0e'],
  gruen: ['#b4ec6c', '#7fce46', '#4f9a34', '#2f6628'],
  eis: ['#ffffff', '#c9f0ff', '#86d0f7', '#4590cf'],
  lila: ['#d9b8ff', '#a273f0', '#6d42b8', '#402472'],
  wolke: ['#ffffff', '#dfe9f7', '#b1c2dc', '#7a8cad'],
  glut: ['#fff6c0', '#ffc845', '#ff8a2b', '#d8421c']
};

/* ---------- Der kleine Mal-Kasten ---------- */
function neueLeinwand(b, h) {
  const c = document.createElement('canvas');
  c.width = b; c.height = h;
  return c;
}

function pixelStift(st) {
  const s = {
    st: st,
    r: function (x, y, b, h, f) { st.fillStyle = f; st.fillRect(Math.round(x), Math.round(y), b, h); },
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
    l: function (x0, y0, x1, y1, f) {
      st.fillStyle = f;
      x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
      for (let i = 0; i <= n; i++) st.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 1);
    },
    /* Ein Bild aus Zeichen: farben = { a: '#…' }, Punkt oder Leerzeichen = nichts */
    m: function (x, y, reihen, farben) {
      reihen.forEach(function (reihe, j) {
        for (let i = 0; i < reihe.length; i++) {
          const f = farben[reihe[i]];
          if (f) { st.fillStyle = f; st.fillRect(x + i, y + j, 1, 1); }
        }
      });
    }
  };
  return s;
}

/* Um alles, was gemalt ist, einen dunklen Rand legen */
function umrande(st, b, h, farbe) {
  const bild = st.getImageData(0, 0, b, h), d = bild.data;
  const voll = function (x, y) { return x >= 0 && y >= 0 && x < b && y < h && d[(y * b + x) * 4 + 3] > 60; };
  st.fillStyle = farbe || FARBE.umriss;
  const rand = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) {
    if (!voll(x, y) && (voll(x - 1, y) || voll(x + 1, y) || voll(x, y - 1) || voll(x, y + 1))) rand.push([x, y]);
  }
  for (const r of rand) st.fillRect(r[0], r[1], 1, 1);
}

const BILD_LAGER = {};
/* Ein Bild holen — beim ersten Mal malen, danach aus dem Lager */
function bild(name, b, h, malen, ohneRand) {
  if (BILD_LAGER[name]) return BILD_LAGER[name];
  const c = neueLeinwand(b, h);
  const st = c.getContext('2d', { willReadFrequently: true });
  malen(pixelStift(st));
  if (!ohneRand) umrande(st, b, h);
  BILD_LAGER[name] = c;
  return c;
}

/* Farbe heller (> 0) oder dunkler (< 0) */
function toene(farbe, um) {
  const n = parseInt(farbe.slice(1), 16);
  const k = function (w) { return Math.max(0, Math.min(255, Math.round(um > 0 ? w + (255 - w) * um : w * (1 + um)))); };
  return '#' + ((1 << 24) | (k(n >> 16) << 16) | (k((n >> 8) & 255) << 8) | k(n & 255)).toString(16).slice(1);
}

/* Immer derselbe »Zufall« für ein Feld — damit die Wiese nicht flimmert */
function feldZufall(x, y, n) {
  let h = Math.imul(x + 11, 374761393) ^ Math.imul(y + 7, 668265263) ^ Math.imul((n || 0) + 3, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/* ============================================================
   DIE HELDEN
   richtung: 'vorn' | 'hinten' | 'seite' (nach rechts; links = gespiegelt)
   haltung:  0, 1 = Schritte · 2 = haut zu
   ============================================================ */
const HELD_B = 26, HELD_H = 27;       // die Füße stehen bei (13, 24)

const TRACHT = {
  sturmschild: { rock: ['#8fa3c4', '#5f7499', '#3d4d6e'], haar: '#6b4226' },
  windpfeil:   { rock: ['#7bd0a4', '#3f9f7b', '#256a54'], haar: '#d98a3a' },
  blitzweber:  { rock: ['#a98af0', '#7552c9', '#4b3190'], haar: '#2f2a4a' },
  tauhueter:   { rock: ['#f4f6e8', '#cfdcb6', '#93ab78'], haar: '#8a5230' },
  falkenruf:   { rock: ['#dba468', '#a8703a', '#74481f'], haar: '#3a2a22' },
  tueftler:    { rock: ['#6f95d8', '#4568ac', '#2c4478'], haar: '#c9502c' },
  nebeltaenzer: { rock: ['#b4dfe6', '#6aa3b4', '#3c6878'], haar: '#e6e0f6' },
  liederfink:  { rock: ['#ffe28c', '#e2aa38', '#a06f1a'], haar: '#6b3a86' }
};
/* Wer ein langes Gewand trägt statt Hosen */
const ROBEN = ['blitzweber', 'tauhueter', 'liederfink'];

function maleHeld(s, klasse, farbe, richtung, haltung) {
  const T = TRACHT[klasse], R = T.rock, H0 = FARBE.haut[0], H1 = FARBE.haut[1];
  const F = farbe, Fd = toene(farbe, -0.35), Fh = toene(farbe, 0.4);
  const vorn = richtung === 'vorn', hinten = richtung === 'hinten', seite = richtung === 'seite';
  const hau = haltung === 2;
  const a = haltung === 0 ? 0 : haltung === 1 ? 1 : 0;
  const robe = ROBEN.indexOf(klasse) !== -1;

  // Umhang in der eigenen Farbe (von hinten ganz zu sehen)
  if (hinten) { s.r(8, 13, 10, 9, F); s.r(8, 20, 10, 2, Fd); s.r(12, 14, 1, 7, Fd); }
  else if (seite) { s.r(7, 13, 4, 8 + a, F); s.r(7, 13, 1, 8 + a, Fd); }
  else { s.r(7, 13, 2, 7, Fd); s.r(17, 13, 2, 7, Fd); }

  // Beine
  const bein = klasse === 'sturmschild' ? '#4a5570' : '#4a3a34', schuh = '#3a2a24';
  if (robe) {
    if (!hinten) { s.r(9, 18, 8, 5, R[1]); s.r(9, 21, 8, 2, R[2]); }
    s.r(10 - (a ? 1 : 0), 23, 3, 2, schuh); s.r(14 - (a ? 1 : 0), 23, 3, 2, schuh);
  } else {
    const h1 = a ? 1 : 0;
    s.r(9, 19, 3, 4 - h1, bein); s.r(14, 19, 3, 3 + h1, bein);
    s.r(9, 23 - h1, 3, 2, schuh); s.r(14, 22 + h1, 3, 2, schuh);
  }

  // Rumpf
  if (!hinten) {
    s.r(9, 13, 8, 7, R[0]); s.r(9, 17, 8, 3, R[1]);
    if (seite) s.r(9, 13, 2, 7, R[1]);
    s.r(9, 18, 8, 1, F);                         // Gürtel in Teamfarbe
    if (vorn) s.p(13, 18, FARBE.gold[1]);
    if (klasse === 'sturmschild') { s.r(9, 13, 8, 2, FARBE.stahl[1]); s.r(8, 13, 2, 2, FARBE.stahl[0]); s.r(16, 13, 2, 2, FARBE.stahl[0]); }
    if (klasse === 'tauhueter' && vorn) { s.r(12, 14, 2, 4, FARBE.gruen[1]); }
    if (klasse === 'tueftler') { s.r(10, 14, 6, 5, FARBE.holz[1]); s.r(10, 14, 6, 1, FARBE.holz[0]); if (vorn) { s.p(11, 16, FARBE.gold[1]); s.p(14, 16, FARBE.gold[1]); } }
    if (klasse === 'falkenruf') { s.l(9, 13, 15, 18, R[2]); s.r(9, 13, 8, 1, '#f3ead6'); }
    if (klasse === 'nebeltaenzer') { s.l(9, 14, 16, 18, R[2]); s.l(9, 15, 15, 19, R[0]); }
    if (klasse === 'liederfink' && vorn) { s.r(12, 13, 2, 5, '#c43e5c'); s.p(12, 14, FARBE.gold[0]); s.p(12, 16, FARBE.gold[0]); }
    if (klasse === 'blitzweber' && vorn) { s.p(13, 14, FARBE.gold[1]); s.p(12, 15, FARBE.gold[1]); s.p(13, 16, FARBE.gold[1]); }
    s.r(9, 12, 8, 1, F); if (!seite) s.r(11, 13, 4, 1, Fd);    // Halstuch
  }

  // Kopf
  s.r(8, 5, 10, 8, H0);
  s.r(8, 11, 10, 2, H1);
  if (hinten) s.r(8, 5, 10, 8, T.haar);
  else {
    if (vorn) { s.r(10, 8, 2, 3, FARBE.umriss); s.r(14, 8, 2, 3, FARBE.umriss); s.p(10, 8, '#ffffff'); s.p(14, 8, '#ffffff'); s.p(9, 11, '#ff9c8a'); s.p(16, 11, '#ff9c8a'); s.r(12, 12, 2, 1, '#b8604a'); }
    else { s.r(14, 8, 2, 3, FARBE.umriss); s.p(14, 8, '#ffffff'); s.p(17, 9, H1); s.p(16, 11, '#ff9c8a'); s.r(8, 5, 3, 7, T.haar); }
    s.r(8, 4, 10, 3, T.haar);
    if (vorn) { s.p(8, 7, T.haar); s.p(17, 7, T.haar); }
  }

  // Kopfbedeckung — daran erkennt man die Klasse
  if (klasse === 'sturmschild') {
    s.r(8, 2, 10, 4, FARBE.stahl[1]); s.r(9, 1, 8, 1, FARBE.stahl[0]); s.r(8, 5, 10, 1, FARBE.stahl[2]);
    if (vorn) { s.r(12, 5, 2, 4, FARBE.stahl[1]); }
    if (hinten) s.r(8, 5, 10, 5, FARBE.stahl[2]);
    if (seite) s.r(8, 5, 3, 5, FARBE.stahl[2]);
    s.r(12, 0, 3, 2, F); s.r(seite ? 9 : 12, 0, 3, 1, Fh); if (seite) s.r(8, 1, 3, 2, Fd);
  } else if (klasse === 'windpfeil') {
    s.r(7, 3, 12, 3, R[1]); s.r(8, 1, 10, 3, R[0]); s.r(7, 5, 2, 7, R[1]); if (!seite) s.r(17, 5, 2, 7, R[1]);
    if (hinten) { s.r(7, 3, 12, 9, R[1]); s.r(11, 11, 4, 3, R[2]); }
    if (seite) s.r(7, 5, 4, 7, R[1]);
    s.l(17, 1, 20, -1, '#ffffff'); s.l(17, 2, 20, 0, Fh); s.r(8, 5, 10, 1, F);
  } else if (klasse === 'blitzweber') {
    s.r(5, 5, 16, 2, R[2]); s.r(8, 3, 10, 2, R[1]); s.r(10, 1, 7, 2, R[1]); s.r(seite ? 9 : 12, -1, 4, 2, R[1]);
    s.r(8, 4, 10, 1, F); s.p(13, 2, FARBE.gold[0]); s.p(12, 1, FARBE.gold[1]);
    if (hinten) s.r(9, 7, 8, 4, T.haar);
  } else if (klasse === 'falkenruf') {
    // Lederkappe mit einem Kamm aus drei Federn
    s.r(8, 2, 10, 4, R[1]); s.r(9, 1, 8, 1, R[0]); s.r(7, 4, 2, 7, R[1]); if (!seite) s.r(17, 4, 2, 7, R[1]);
    if (hinten) s.r(8, 2, 10, 9, R[1]);
    s.r(8, 5, 10, 1, F);
    if (seite) { s.l(10, 1, 6, -1, '#ffffff'); s.l(9, 2, 4, 1, Fh); s.l(8, 3, 4, 3, F); }
    else { s.l(13, 1, 13, -1, '#ffffff'); s.l(11, 1, 9, -1, Fh); s.l(15, 1, 17, -1, F); }
  } else if (klasse === 'tueftler') {
    // Wuscheliges Haar und eine dicke Schutzbrille auf der Stirn
    s.r(7, 1, 12, 5, T.haar); s.r(9, 0, 3, 1, T.haar); s.r(14, 0, 3, 1, T.haar); s.r(6, 3, 2, 6, T.haar); if (!seite) s.r(18, 3, 2, 6, T.haar);
    if (hinten) s.r(7, 3, 12, 8, T.haar);
    else if (seite) { s.r(8, 5, 10, 1, FARBE.holz[3]); s.d(16, 5, 2.4, 2, FARBE.gold[2]); s.d(16, 5, 1.4, 1.2, FARBE.eis[1]); }
    else { s.r(7, 5, 12, 1, FARBE.holz[3]); s.d(11, 5, 2.4, 2, FARBE.gold[2]); s.d(15.5, 5, 2.4, 2, FARBE.gold[2]); s.d(11, 5, 1.4, 1.2, FARBE.eis[1]); s.d(15.5, 5, 1.4, 1.2, FARBE.eis[1]); }
    s.r(9, 1, 8, 1, toene(T.haar, 0.25));
  } else if (klasse === 'nebeltaenzer') {
    // Stirnband, langer Zopf und ein Tuch vor dem Mund
    s.r(8, 2, 10, 3, T.haar); s.r(9, 1, 8, 1, '#ffffff'); s.r(8, 4, 10, 2, F); s.p(9, 4, Fh);
    if (hinten) { s.r(8, 6, 10, 5, T.haar); s.r(12, 10, 3, 8, T.haar); s.r(12, 12, 3, 1, F); }
    else if (seite) { s.r(6, 4, 3, 2, T.haar); s.l(6, 5, 4, 12, T.haar); s.l(7, 5, 5, 12, toene(T.haar, -0.15)); s.r(12, 10, 6, 3, F); s.r(12, 10, 6, 1, Fh); }
    else { s.r(18, 3, 3, 2, T.haar); s.r(19, 5, 2, 7, T.haar); s.r(8, 10, 10, 3, F); s.r(8, 10, 10, 1, Fh); }
  } else if (klasse === 'liederfink') {
    // Barett mit einer großen Feder
    s.r(7, 6, 2, 6, T.haar); if (!seite) s.r(17, 6, 2, 6, T.haar);
    if (hinten) s.r(8, 5, 10, 8, T.haar);
    s.d(13, 3, 7, 2.8, '#c43e5c'); s.d(11, 2, 4, 1.4, '#ec6f8c'); s.r(8, 5, 10, 1, F);
    s.l(17, 3, 21, 0, '#ffffff'); s.l(18, 3, 22, 1, FARBE.gold[1]);
  } else {
    s.r(8, 3, 10, 2, T.haar);
    for (let i = 0; i < 5; i++) { s.p(8 + i * 2 + (i % 2), 3, FARBE.gruen[0]); s.r(8 + i * 2, 4, 2, 1, FARBE.gruen[1]); }
    s.p(13, 2, '#ff9ccf'); s.p(12, 3, '#ff9ccf'); s.p(14, 3, '#ff9ccf'); s.p(13, 3, FARBE.gold[1]);
    if (hinten) s.r(9, 6, 8, 8, T.haar);
    else { s.r(7, 6, 2, 8, T.haar); if (!seite) s.r(17, 6, 2, 8, T.haar); }
  }

  // Hände und Waffe
  const wx = seite ? 17 : 18, wy = hau ? 11 : 15;
  if (klasse === 'sturmschild') {
    // Keule rechts, großer runder Schild links (von der Seite: vorne)
    if (!hinten) {
      s.r(wx, wy, 2, 3, H0);
      if (hau) { s.l(wx + 1, 11, wx + 5, 7, FARBE.holz[1]); s.r(wx + 4, 5, 3, 3, FARBE.stahl[1]); }
      else { s.l(wx + 1, 16, wx + 3, 11, FARBE.holz[1]); s.r(wx + 2, 8, 3, 3, FARBE.stahl[1]); }
    }
    const sx = seite ? 12 : hinten ? 19 : 6;
    s.d(sx + 0.5, 17, hinten ? 2 : 4.6, 4.8, F);
    if (!hinten) { s.d(sx + 0.5, 17, 3.2, 3.4, FARBE.stahl[1]); s.d(sx + 0.5, 17, 1.4, 1.5, Fh); }
  } else if (klasse === 'windpfeil') {
    if (!hinten) s.r(wx, wy + 1, 2, 2, H0);
    const bx = hinten ? 6 : seite ? 19 : 20;
    s.l(bx, 9, bx + 2, 12, FARBE.holz[1]); s.l(bx + 2, 12, bx + 2, 18, FARBE.holz[0]); s.l(bx + 2, 18, bx, 21, FARBE.holz[1]);
    s.l(bx - (hau ? 2 : 0), 15, bx, 9, '#f3f0e0'); s.l(bx - (hau ? 2 : 0), 15, bx, 21, '#f3f0e0');
    if (hinten) { s.r(14, 10, 3, 8, FARBE.holz[2]); s.r(14, 8, 1, 2, '#ffffff'); s.r(16, 8, 1, 2, Fh); }
    if (!seite && !hinten) s.r(6, 15, 2, 3, H0);
  } else if (klasse === 'falkenruf') {
    // Dicker Handschuh links, rechts die Pfeife (beim Rufen am Mund)
    if (!hinten) { s.r(5, 14, 3, 5, FARBE.holz[2]); s.r(5, 14, 3, 1, FARBE.holz[0]); s.r(wx, wy + 1, 2, 3, H0); }
    if (hau) { s.r(wx, 11, 5, 2, FARBE.stahl[1]); s.p(wx + 5, 11, FARBE.stahl[0]); s.p(wx + 6, 9, '#ffffff'); s.p(wx + 6, 13, '#ffffff'); }
    else if (!hinten) { s.r(wx + 2, wy, 1, 4, FARBE.stahl[1]); s.r(wx + 2, wy + 3, 2, 2, FARBE.stahl[0]); }
    if (hinten) { s.r(6, 15, 3, 4, FARBE.holz[2]); s.l(18, 11, 20, 16, '#ffffff'); s.l(19, 11, 21, 15, Fh); }
  } else if (klasse === 'tueftler') {
    // Die Schraubenschleuder: eine Astgabel aus Kupfer, hinten der Rucksack mit Zahnrad
    if (hinten) { s.r(8, 12, 10, 8, FARBE.holz[1]); s.r(8, 12, 10, 2, FARBE.holz[0]); s.d(13, 17, 2.6, 2.6, FARBE.gold[1]); s.d(13, 17, 1, 1, FARBE.holz[3]); }
    if (seite) { s.r(5, 12, 4, 7, FARBE.holz[1]); s.r(5, 12, 4, 1, FARBE.holz[0]); }
    if (!hinten) {
      s.r(wx, wy + 1, 2, 3, H0); if (vorn) s.r(6, 15, 2, 3, H0);
      const K = ['#ffb27a', '#c8692e'];
      s.r(wx + 2, wy, 1, 6, K[1]); s.l(wx + 2, wy, wx, wy - 4, K[0]); s.l(wx + 3, wy, wx + 5, wy - 4, K[0]);
      s.l(wx, wy - 4, hau ? wx - 3 : wx + 2, wy - 2, '#5a2a1a'); s.l(wx + 5, wy - 4, hau ? wx - 2 : wx + 3, wy - 2, '#5a2a1a');
      if (!hau) s.r(wx + 2, wy - 3, 2, 2, FARBE.stahl[0]);
    }
  } else if (klasse === 'nebeltaenzer') {
    // Zwei Fächer
    const faecher = function (x, y, auf, vz) {
      for (let i = 0; i <= 6; i++) { const w = -Math.PI / 2 + (i / 6 - 0.5) * auf; s.l(x, y, x + Math.cos(w) * 5.6 * vz, y + Math.sin(w) * 6, i % 2 ? Fh : F); }
      s.p(x, y, FARBE.gold[1]);
    };
    if (!hinten) { s.r(wx, wy + 1, 2, 2, H0); if (vorn) s.r(6, 15, 2, 3, H0); }
    faecher(wx + 2, hau ? 14 : 18, hau ? 3.4 : 2.4, 1);
    if (!seite) faecher(6, hau ? 13 : 18, hau ? 3.4 : 2.4, 1);
  } else if (klasse === 'liederfink') {
    // Die Flöte: quer am Mund, wenn gespielt wird
    if (hau && !hinten) { s.r(seite ? 14 : 11, 12, 11, 2, FARBE.holz[0]); s.r(seite ? 14 : 11, 13, 11, 1, FARBE.holz[1]); for (let i = 0; i < 4; i++) s.p((seite ? 17 : 14) + i * 2, 12, FARBE.holz[3]); s.r(wx - 1, 13, 2, 2, H0); s.r(wx + 2, 13, 2, 2, H0); }
    else if (!hinten) { s.r(wx, wy, 2, 2, R[0]); s.r(wx, wy + 2, 2, 2, H0); s.l(wx + 2, 11, wx + 2, 22, FARBE.holz[0]); s.l(wx + 3, 11, wx + 3, 22, FARBE.holz[1]); if (vorn) { s.r(6, 14, 2, 4, R[0]); s.r(6, 17, 2, 2, H0); } }
    else { s.l(8, 19, 17, 10, FARBE.holz[0]); s.l(8, 20, 17, 11, FARBE.holz[1]); }
  } else {
    const licht = klasse === 'blitzweber' ? [FARBE.gold[0], FARBE.gold[1]] : ['#ffd3ea', '#ff9ccf'];
    const oben = hau ? 5 : 8;
    if (!hinten) { s.r(6, 14, 2, 4, R[0]); if (vorn) s.r(6, 17, 2, 2, H0); }
    s.r(wx, wy - 1, 2, 2, R[0]); s.r(wx, wy + 1, 2, 2, H0);
    s.l(wx + 2, oben + 3, wx + 2, 23, klasse === 'blitzweber' ? FARBE.holz[2] : FARBE.holz[1]);
    if (klasse === 'blitzweber') { s.d(wx + 2.5, oben + 1, 2.6, 2.6, licht[1]); s.r(wx + 2, oben, 1, 2, licht[0]); }
    else { s.p(wx + 2, oben, licht[1]); s.r(wx + 1, oben + 1, 3, 1, licht[1]); s.p(wx + 2, oben + 1, FARBE.gold[1]); s.p(wx + 2, oben + 2, licht[1]); s.r(wx + 3, oben + 4, 2, 1, FARBE.gruen[1]); s.r(wx, oben + 6, 2, 1, FARBE.gruen[1]); }
  }
}

function heldBild(klasse, farbe, richtung, haltung) {
  return bild('held/' + klasse + farbe + richtung + haltung, HELD_B, HELD_H, function (s) {
    s.st.translate(0, 1);
    maleHeld(s, klasse, farbe, richtung, haltung);
    s.st.setTransform(1, 0, 0, 1, 0, 0);
  });
}

/* ============================================================
   DIE STURMWESEN
   Jedes: Breite, Höhe (die Füße stehen unten in der Mitte) und malen(s, t);
   t ist 0 oder 1 (die zwei Bewegungsbilder).
   ============================================================ */
function augen(s, x, y, abstand, farbe, boese) {
  for (const dx of [0, abstand]) {
    s.r(x + dx, y, 2, 3, '#ffffff'); s.r(x + dx + (dx ? 0 : 1), y + 1, 1, 2, farbe || FARBE.umriss);
  }
  if (boese) { s.l(x - 1, y - 2, x + 1, y - 1, boese); s.l(x + abstand, y - 1, x + abstand + 2, y - 2, boese); }
}

const WESEN_BILDER = {
  wirbelwicht: { b: 20, h: 20, malen: function (s, t) {
    const W = FARBE.wolke, v = t ? 1 : -1;
    s.d(10 + v, 17, 2.5, 1.6, W[3]); s.d(10 - v, 14.5, 4, 1.9, W[2]); s.d(10 + v, 11.5, 5.4, 2.4, W[1]);
    s.d(10, 7.5, 7, 3.4, W[0]); s.d(10, 5, 6, 2, W[1]); s.d(10, 4.6, 4, 1.1, W[2]);
    s.l(5, 12 + t, 14, 13 - t, W[2]); s.l(6, 15, 13, 16, W[3]);
    augen(s, 6, 6, 6, '#2b4a8a', '#5a6d92'); s.r(9, 10, 2, 1, '#5a6d92');
  } },
  hagelwerfer: { b: 24, h: 23, malen: function (s, t) {
    const W = FARBE.wolke;
    s.d(6, 12, 5, 4.6, W[2]); s.d(18, 12, 5, 4.6, W[2]); s.d(12, 9, 7, 6, W[1]); s.d(12, 13, 9, 4.6, W[1]); s.d(10, 7, 4, 3, W[0]);
    for (let i = 0; i < 4; i++) { s.r(5 + i * 4, 17, 2, 2 + ((i + t) % 2) * 2, FARBE.eis[2]); s.p(5 + i * 4, 17, FARBE.eis[0]); }
    augen(s, 8, 10, 6, '#2c3f6b', '#54658c'); s.r(10, 15, 4, 1, '#54658c');
    s.d(21, 6 - t * 2, 2.6, 2.6, FARBE.eis[1]); s.p(20, 5 - t * 2, FARBE.eis[0]); s.l(19, 9, 20, 8 - t, W[2]);
  } },
  nebelschleicher: { b: 20, h: 24, malen: function (s, t) {
    const L = ['#8a7bb8', '#5e4f8d', '#3d3263', '#251d42'];
    s.d(10, 9, 7, 7.5, L[1]); s.r(3, 9, 14, 9, L[1]); s.d(10, 9, 5, 5.5, L[3]); s.d(8, 5, 4, 3, L[0]);
    for (let i = 0; i < 4; i++) s.r(3 + i * 4, 18, 2, 2 + ((i + t) % 2) * 2, L[2]);
    s.r(3, 12, 2, 6, L[2]); s.r(15, 12, 2, 6, L[2]);
    s.r(6, 8, 3, 3, '#ffe95c'); s.r(11, 8, 3, 3, '#ffe95c'); s.r(8, 9, 1, 2, '#ff7a2b'); s.r(11, 9, 1, 2, '#ff7a2b');
    s.r(1, 13 + t, 3, 2, L[0]); s.r(16, 14 - t, 3, 2, L[0]);
  } },
  donnerkaefer: { b: 28, h: 23, malen: function (s, t) {
    const P = ['#6f8bd6', '#41569c', '#283669', '#171f42'];
    for (let i = 0; i < 3; i++) { const x = 7 + i * 5; s.l(x, 17, x - 2 + ((i + t) % 2), 21, P[3]); s.l(x + 2, 17, x + 3 - ((i + t) % 2), 21, P[3]); }
    s.d(11.5, 11.5, 10, 7.5, P[1]); s.d(10, 9, 7, 4, P[0]); s.d(11.5, 15, 9, 3.4, P[2]); s.l(11, 4, 11, 18, P[3]);
    s.l(5, 8, 8, 11, FARBE.gold[1]); s.l(8, 11, 6, 13, FARBE.gold[1]); s.l(6, 13, 9, 16, FARBE.gold[1]);
    s.l(14, 7, 17, 10, FARBE.gold[1]); s.l(17, 10, 15, 12, FARBE.gold[1]); s.l(15, 12, 18, 15, FARBE.gold[1]);
    s.d(21, 13, 4, 4.4, P[2]); s.r(21, 11, 3, 3, '#ffffff'); s.r(23, 12, 1, 2, '#c22c2c');
    s.l(22, 9, 26, 5, FARBE.stahl[1]); s.l(23, 9, 27, 5, FARBE.stahl[2]); s.l(24, 16, 26, 18, FARBE.stahl[1]);
  } },
  blitzbrut: { b: 22, h: 21, malen: function (s, t) {
    const G = FARBE.glut;
    for (let i = 0; i < 10; i++) { const w = i / 10 * Math.PI * 2 + t * 0.3; s.l(11, 11, 11 + Math.cos(w) * 9.5, 11 + Math.sin(w) * 8.5, i % 2 ? G[1] : G[2]); }
    s.d(11, 11, 6.6, 6.2, G[1]); s.d(10, 9, 4, 3, G[0]); s.l(11, 4, 9, 9, G[3]); s.l(9, 9, 13, 12, G[3]); s.l(13, 12, 10, 17, G[3]);
    augen(s, 6, 10, 8, '#7a2a10');
  } },
  blitzfunke: { b: 14, h: 14, malen: function (s, t) {
    const G = FARBE.glut;
    for (let i = 0; i < 6; i++) { const w = i / 6 * Math.PI * 2 + t * 0.5; s.l(7, 7, 7 + Math.cos(w) * 5.6, 7 + Math.sin(w) * 5.6, G[1]); }
    s.d(7, 7, 3.6, 3.6, G[1]); s.d(6.5, 6, 2, 1.6, G[0]); s.r(5, 7, 1, 2, '#7a2a10'); s.r(8, 7, 1, 2, '#7a2a10');
  } },
  boeenriese: { b: 44, h: 42, malen: function (s, t) {
    const W = ['#e4ebf7', '#a9b8d4', '#7485aa', '#4a5a80'];
    s.r(14, 34, 6, 6 - t, W[3]); s.r(25, 34, 6, 5 + t, W[3]);
    s.d(22, 25, 14, 12, W[1]); s.d(18, 21, 9, 7, W[0]); s.d(22, 32, 11, 5, W[2]);
    s.d(6, 24 + t * 2, 5, 6, W[1]); s.d(38, 26 - t * 2, 5, 6, W[1]); s.d(6, 30 + t * 2, 4.5, 4, W[2]); s.d(38, 32 - t * 2, 4.5, 4, W[2]);
    s.d(22, 11, 10, 8, W[1]); s.d(19, 8, 6, 4, W[0]); s.d(14, 7, 4, 3, W[0]); s.d(30, 7, 4, 3, W[1]);
    s.r(15, 10, 4, 4, '#ffffff'); s.r(25, 10, 4, 4, '#ffffff'); s.r(17, 11, 2, 3, '#22345e'); s.r(25, 11, 2, 3, '#22345e');
    s.l(13, 7, 19, 9, W[3]); s.l(14, 6, 19, 8, W[3]); s.l(30, 7, 24, 9, W[3]); s.l(29, 6, 24, 8, W[3]);
    s.r(17, 16, 10, 2, '#33446e'); s.r(18, 16, 2, 1, '#ffffff'); s.r(24, 16, 2, 1, '#ffffff');
    s.l(16, 26, 21, 28, W[2]); s.l(21, 28, 27, 25, W[2]);
  } },
  gewitterwidder: { b: 46, h: 38, malen: function (s, t) {
    const W = ['#8d93ad', '#636a88', '#434963', '#2a2e44'];
    for (const [x, v] of [[11, t], [17, 1 - t], [25, t], [30, 1 - t]]) s.r(x, 28, 4, 7 - v, W[3]);
    s.d(20, 20, 15, 10, W[1]); s.d(12, 15, 6, 5, W[0]); s.d(21, 12, 7, 5, W[0]); s.d(28, 16, 5, 5, W[0]); s.d(20, 26, 13, 4, W[2]);
    s.l(12, 15, 16, 20, FARBE.gold[1]); s.l(16, 20, 13, 23, FARBE.gold[1]); s.l(22, 14, 26, 19, FARBE.gold[1]); s.l(26, 19, 23, 23, FARBE.gold[1]);
    s.d(36, 20, 6.5, 6.5, W[2]); s.r(38, 23, 6, 4, W[1]); s.r(42, 24, 1, 1, FARBE.umriss);
    s.r(38, 17, 3, 4, '#ffffff'); s.r(40, 18, 1, 3, '#d8281c'); s.l(36, 15, 41, 16, FARBE.umriss);
    s.d(33, 15, 6, 6, FARBE.gold[2]); s.d(33, 15, 4.4, 4.4, FARBE.gold[1]); s.d(34, 16, 2.6, 2.6, W[2]); s.d(33, 14, 1.4, 1.4, FARBE.gold[0]);
    s.l(37, 11, 43, 12, FARBE.gold[1]); s.l(43, 12, 44, 16, FARBE.gold[2]);
  } },
  sturmfuerst: { b: 52, h: 56, malen: function (s, t) {
    const L = ['#8f78d8', '#5b469f', '#3a2c70', '#211845'];
    s.d(26, 45, 20, 8, L[2]); s.r(9, 26, 34, 20, L[1]); s.d(26, 27, 17, 8, L[1]);
    for (let i = 0; i < 7; i++) s.r(7 + i * 6, 47, 4, 3 + ((i + t) % 2) * 3, L[2]);
    s.r(22, 24, 8, 24, L[3]); s.l(26, 28, 23, 34, FARBE.gold[1]); s.l(23, 34, 29, 38, FARBE.gold[1]); s.l(29, 38, 25, 45, FARBE.gold[1]);
    s.d(10, 24, 8, 6, FARBE.stahl[2]); s.d(42, 24, 8, 6, FARBE.stahl[2]); s.d(9, 22, 5, 3, FARBE.stahl[1]); s.d(41, 22, 5, 3, FARBE.stahl[1]);
    s.d(6, 35 + t, 5, 6, L[0]); s.d(46, 36 - t, 5, 6, L[0]); s.d(6, 40 + t, 4, 3.6, '#c8d4ff'); s.d(46, 41 - t, 4, 3.6, '#c8d4ff');
    s.d(26, 16, 9.5, 8.5, '#c3cdee'); s.d(26, 20, 7, 5, '#98a6d2');
    s.r(19, 14, 5, 4, L[3]); s.r(28, 14, 5, 4, L[3]); s.r(20, 15, 3, 2, '#fff27a'); s.r(29, 15, 3, 2, '#fff27a');
    s.l(17, 11, 24, 14, L[3]); s.l(35, 11, 28, 14, L[3]); s.l(17, 10, 24, 13, L[3]); s.l(35, 10, 28, 13, L[3]);
    s.r(22, 21, 8, 2, L[3]); s.p(23, 21, '#ffffff'); s.p(28, 21, '#ffffff');
    s.d(20, 24, 3, 3, '#eef3ff'); s.d(32, 24, 3, 3, '#eef3ff'); s.d(26, 26, 5, 4, '#dbe4fb');
    s.r(16, 6, 20, 4, FARBE.gold[1]); s.r(16, 9, 20, 1, FARBE.gold[2]);
    for (const x of [16, 22, 28, 34]) { s.r(x, 2, 2, 4, FARBE.gold[1]); s.p(x, 1, FARBE.gold[0]); }
    s.r(25, 0, 2, 6, FARBE.gold[0]); s.p(18, 7, '#5cc8ff'); s.p(26, 7, '#ff5c9a'); s.p(33, 7, '#5cc8ff');
  } }
};

function wesenBild(typ, t) {
  const W = WESEN_BILDER[typ] || WESEN_BILDER.wirbelwicht;
  return bild('wesen/' + typ + t, W.b + 2, W.h + 2, function (s) {
    s.st.translate(1, 1); W.malen(s, t); s.st.setTransform(1, 0, 0, 1, 0, 0);
  });
}

/* ============================================================
   DIE LEUTE AUF DEN INSELN
   ============================================================ */
const LEUTE = {
  orla:     { rock: ['#3f6fc4', '#28498a'], haar: '#c8c8d4', hut: 'kapitaen' },
  bo:       { rock: ['#ffd23f', '#d8971c'], haar: '#f0f0f4', hut: 'suedwester', bart: '#f0f0f4' },
  grimma:   { rock: ['#e07a3a', '#a04c1e'], haar: '#b5502a', hut: 'helm' },
  kuno:     { rock: ['#7b6a5a', '#54463a'], haar: '#4a3524', hut: 'brille', bart: '#4a3524' },
  juna:     { rock: ['#3fae9a', '#26786a'], haar: '#2a2238', hut: 'tuch' },
  bergmann: { rock: ['#8a94a8', '#5c657a'], haar: '#6b4226', hut: 'helm' }
};

const LEUTE_HUT = {};
function maleLeute(s, wer, t) {
  const L = LEUTE[wer] || LEUTE.bergmann, H0 = FARBE.haut[0];
  s.r(7, 20, 3, 3, '#4a3a34'); s.r(12, 20, 3, 3, '#4a3a34');
  s.r(6, 12, 10, 9, L.rock[0]); s.r(6, 18, 10, 3, L.rock[1]); s.r(10, 13, 2, 7, L.rock[1]);
  s.r(4, 13 - t, 2, 5, L.rock[0]); s.r(16, 13, 2, 5, L.rock[0]); s.r(4, 18 - t, 2, 2, H0); s.r(16, 18, 2, 2, H0);
  s.r(6, 4, 10, 8, H0); s.r(8, 7, 2, 3, FARBE.umriss); s.r(12, 7, 2, 3, FARBE.umriss); s.p(8, 7, '#fff'); s.p(12, 7, '#fff');
  s.r(6, 3, 10, 3, L.haar); s.r(5, 5, 1, 5, L.haar); s.r(16, 5, 1, 5, L.haar);
  if (L.bart) { s.r(6, 10, 10, 3, L.bart); s.r(8, 13, 6, 2, L.bart); s.r(10, 10, 2, 1, '#b8604a'); } else s.r(10, 11, 2, 1, '#b8604a');
  if (L.hut === 'kapitaen') { s.r(4, 3, 14, 2, '#1f2f55'); s.r(6, 0, 10, 3, '#ffffff'); s.r(10, 1, 2, 2, FARBE.gold[1]); }
  if (L.hut === 'suedwester') { s.r(3, 4, 16, 2, L.rock[1]); s.r(6, 0, 10, 4, L.rock[0]); }
  if (L.hut === 'helm') { s.r(5, 1, 12, 4, FARBE.gold[2]); s.r(6, 0, 10, 2, FARBE.gold[1]); s.r(9, 1, 4, 3, '#fffbe0'); }
  if (L.hut === 'brille') { s.r(5, 3, 12, 2, '#5a3a22'); s.d(8, 4, 2, 1.8, FARBE.eis[2]); s.d(14, 4, 2, 1.8, FARBE.eis[2]); }
  if (LEUTE_HUT[L.hut]) LEUTE_HUT[L.hut](s, L);
  if (L.hut === 'tuch') { s.r(5, 1, 12, 3, '#ff7aa8'); s.r(16, 3, 3, 5, '#ff7aa8'); }
}
function leuteBild(wer, t) {
  return bild('leute/' + wer + t, 24, 26, function (s) { s.st.translate(1, 1); maleLeute(s, wer, t); s.st.setTransform(1, 0, 0, 1, 0, 0); });
}

/* ============================================================
   DINGE — alles, was auf den Inseln steht und liegt
   malen(s, t): t ist 0 … 3 (Bewegung), bei manchen auch »an«
   ============================================================ */
function maleFlamme(s, x, y, t, gross) {
  const G = FARBE.glut, v = [0, 1, 0, -1][t % 4], g = gross || 1;
  s.d(x, y, 3.4 * g, 4 * g, G[2]); s.d(x + v * 0.6, y - 2.6 * g, 2.2 * g, 3.4 * g, G[2]); s.d(x, y + 0.8, 2.3 * g, 2.6 * g, G[1]);
  s.d(x + v * 0.4, y - 1, 1.3 * g, 2 * g, G[0]); s.p(x + v, y - 6 * g, G[1]);
}

const DING_BILDER = {
  kiste: { b: 18, h: 18, malen: function (s) {
    const H = FARBE.holz;
    s.r(2, 4, 14, 12, H[1]); s.r(2, 4, 14, 3, H[0]); s.r(2, 13, 14, 3, H[2]); s.r(2, 4, 2, 12, H[2]); s.r(14, 4, 2, 12, H[2]);
    s.l(4, 7, 13, 12, H[2]); s.l(13, 7, 4, 12, H[2]); s.r(2, 7, 14, 1, H[2]); s.p(3, 5, FARBE.gold[1]); s.p(14, 5, FARBE.gold[1]);
  } },
  windblume: { b: 16, h: 18, malen: function (s, t) {
    const v = t % 2;
    s.l(8, 9, 8, 16, FARBE.gruen[2]); s.r(9, 13, 3, 1, FARBE.gruen[1]); s.r(5, 14, 3, 1, FARBE.gruen[1]);
    for (let i = 0; i < 4; i++) { const w = i * Math.PI / 2 + v * 0.7; s.d(8 + Math.cos(w) * 3.6, 7 + Math.sin(w) * 3.6, 2.2, 2.2, i % 2 ? '#ffffff' : '#8fd8ff'); }
    s.d(8, 7, 1.8, 1.8, FARBE.gold[1]);
  } },
  splitter: { b: 20, h: 22, malen: function (s, t) {
    const y = [0, 1, 1, 0][t], G = FARBE.gold;
    s.l(10, 1 + y, 5, 11 + y, G[1]); s.l(10, 1 + y, 15, 11 + y, G[1]); s.l(5, 11 + y, 10, 19 + y, G[2]); s.l(15, 11 + y, 10, 19 + y, G[2]);
    for (let j = 2; j < 18; j++) { const b = j < 11 ? (j - 1) / 2 : (19 - j) / 1.7; s.r(10 - b, j + y, Math.round(b), 1, G[0]); s.r(10, j + y, Math.max(1, Math.round(b)), 1, G[1]); }
    s.d(10, 11 + y, 2, 2, '#5cc8ff'); s.p(9, 10 + y, '#ffffff');
  } },
  laterne: { b: 14, h: 18, malen: function (s, t) {
    s.r(5, 1, 4, 1, FARBE.stahl[2]); s.r(4, 2, 1, 3, FARBE.stahl[2]); s.r(9, 2, 1, 3, FARBE.stahl[2]);
    s.r(3, 5, 8, 2, FARBE.stahl[2]); s.r(3, 14, 8, 2, FARBE.stahl[3]); s.r(4, 7, 6, 7, t % 2 ? '#ffe98a' : '#fff3b0'); s.r(6, 8, 2, 5, '#ffffff');
    s.r(3, 7, 1, 7, FARBE.stahl[2]); s.r(10, 7, 1, 7, FARBE.stahl[2]);
  } },
  leuchtkristall: { b: 18, h: 22, malen: function (s) { maleKristall(s, ['#eafff8', '#8ff5d6', '#3fc7a8', '#1f7f74']); } },
  kristall: { b: 14, h: 16, malen: function (s, t) {
    const y = t % 2, E = ['#ffffff', '#ffb8ea', '#ea6fc6', '#9c3a8c'];
    for (let j = 0; j < 12; j++) { const b = j < 4 ? j + 1 : (12 - j) * 0.6; s.r(7 - b, 2 + j + y, Math.ceil(b), 1, E[1]); s.r(7, 2 + j + y, Math.ceil(b), 1, E[2]); }
    s.r(5, 4 + y, 1, 4, E[0]); s.l(3, 6 + y, 10, 6 + y, E[3]);
  } },
  wappen: { b: 16, h: 18, malen: function (s, t) {
    s.r(3, 2, 10, 8, '#c23a4e'); s.r(4, 10, 8, 2, '#c23a4e'); s.r(5, 12, 6, 2, '#a02a3c'); s.r(7, 14, 2, 2, '#a02a3c');
    s.r(3, 2, 10, 1, FARBE.gold[1]); s.r(3, 2, 1, 8, FARBE.gold[1]); s.r(12, 2, 1, 8, FARBE.gold[2]);
    s.l(5, 7, 8, 4, FARBE.gold[t % 2]); s.l(8, 4, 10, 7, FARBE.gold[t % 2]); s.r(7, 6, 2, 4, FARBE.gold[1]);
  } },
  schluessel: { b: 16, h: 16, malen: null },
  tafel: { b: 18, h: 20, malen: function (s) {
    const H = FARBE.holz;
    s.r(8, 11, 2, 8, H[2]); s.r(2, 2, 14, 10, H[1]); s.r(2, 2, 14, 2, H[0]); s.r(2, 11, 14, 1, H[2]);
    s.r(4, 5, 9, 1, H[3]); s.r(4, 7, 10, 1, H[3]); s.r(4, 9, 6, 1, H[3]);
  } },
  quelle: { b: 22, h: 14, ohneRand: true, malen: function (s, t) {
    s.d(11, 7, 9.5, 5.5, 'rgba(30,20,60,.45)'); s.d(11, 7, 7.5, 4.2, '#2a1f4e'); s.d(11, 7, 5, 2.8, '#17102e');
    for (let i = 0; i < 5; i++) { const w = i * 1.256 + t * 0.5; s.p(11 + Math.cos(w) * 6.5, 7 + Math.sin(w) * 3.5, '#a98af0'); }
  } }
};

function maleKristall(s, E) {
  const zacke = function (x, y, b, h) {
    for (let j = 0; j < h; j++) { const w = Math.min(b, 1 + j * 0.7); s.r(x - w / 2, y - h + j, Math.ceil(w / 2), 1, E[1]); s.r(x, y - h + j, Math.ceil(w / 2), 1, E[2]); }
    s.r(x - 1, y - h + 3, 1, Math.max(1, h - 6), E[0]);
  };
  zacke(5, 19, 4, 9); zacke(13, 20, 4, 11); zacke(9, 20, 6, 17); s.r(3, 19, 12, 2, E[3]);
}

const SCHLUESSEL_FARBEN = { rot: ['#ff8a8a', '#e8394e', '#96202f'], blau: ['#9fd4ff', '#3a8ef0', '#1f559c'], gruen: ['#b4ec6c', '#4fae34', '#2f6628'] };

function dingBild(name, t) {
  const D = DING_BILDER[name] || DING_BILDER.kiste;
  return bild('ding/' + name + t, D.b, D.h, function (s) { D.malen(s, t || 0); }, D.ohneRand);
}
function schluesselBild(farbe) {
  const F = SCHLUESSEL_FARBEN[farbe] || SCHLUESSEL_FARBEN.rot;
  return bild('schluessel/' + farbe, 18, 12, function (s) {
    s.d(5, 6, 3.8, 3.8, F[1]); s.d(5, 6, 1.6, 1.6, F[2]); s.r(3, 3, 2, 1, F[0]); s.r(8, 5, 8, 2, F[1]); s.r(8, 5, 8, 1, F[0]); s.r(12, 7, 2, 2, F[1]); s.r(15, 7, 1, 2, F[1]);
  });
}
function truhenBild(auf) {
  return bild('truhe/' + auf, 20, 20, function (s) {
    const H = FARBE.holz, G = FARBE.gold;
    if (auf) { s.r(3, 2, 14, 6, H[2]); s.r(4, 3, 12, 4, H[3]); s.r(3, 8, 14, 3, '#2a1a10'); s.r(5, 9, 10, 1, G[2]); }
    else { s.r(3, 4, 14, 7, H[1]); s.r(4, 3, 12, 2, H[0]); s.r(3, 10, 14, 1, H[3]); }
    s.r(3, 11, 14, 7, H[1]); s.r(3, 16, 14, 2, H[2]); s.r(3, 11, 2, 7, G[2]); s.r(15, 11, 2, 7, G[2]);
    if (!auf) { s.r(3, 4, 2, 7, G[2]); s.r(15, 4, 2, 7, G[2]); }
    s.r(9, 10, 2, 4, G[1]); s.p(9, 10, G[0]);
  });
}
function hebelBild(an, look) {
  if (look === 'blume') return blumenBild(an);
  return bild('hebel/' + an, 18, 20, function (s) {
    const S = FARBE.stein;
    s.r(4, 13, 10, 5, S[1]); s.r(4, 13, 10, 2, S[0]); s.r(4, 17, 10, 1, S[3]);
    s.l(9, 13, an ? 14 : 4, 5, FARBE.holz[1]); s.l(8, 13, an ? 13 : 3, 5, FARBE.holz[2]);
    s.d(an ? 14 : 4, 4, 2.4, 2.4, an ? '#4ee08a' : '#ff6a5c');
  });
}
function runenBild() {
  return bild('rune', 22, 28, function (s) {
    const S = FARBE.stein;
    s.r(3, 6, 16, 20, S[1]); s.r(5, 3, 12, 3, S[1]); s.r(5, 3, 12, 2, S[0]); s.r(3, 6, 2, 18, S[0]); s.r(17, 6, 2, 20, S[2]); s.r(3, 23, 16, 3, S[2]);
    s.r(6, 8, 10, 12, '#2b2f4a'); s.r(6, 8, 10, 1, S[3]);
  });
}
function lagerBild(an, t) {
  return bild('lager/' + an + (an ? t : 0), 22, 24, function (s) {
    for (let i = 0; i < 7; i++) { const w = i / 7 * Math.PI * 2; s.d(11 + Math.cos(w) * 7.5, 18 + Math.sin(w) * 3.4, 2.2, 1.8, FARBE.stein[i % 2 ? 1 : 2]); }
    s.l(6, 19, 15, 16, FARBE.holz[1]); s.l(6, 16, 15, 19, FARBE.holz[2]); s.l(7, 20, 15, 18, FARBE.holz[1]);
    if (an) maleFlamme(s, 11, 13, t, 1.25);
  });
}
function schaleBild(an, t) {
  return bild('schale/' + an + (an ? t : 0), 22, 28, function (s) {
    const S = FARBE.stein;
    s.r(9, 18, 4, 7, S[2]); s.r(6, 24, 10, 2, S[1]); s.r(3, 14, 16, 3, S[1]); s.r(3, 13, 16, 1, S[0]); s.r(5, 17, 12, 2, S[2]); s.r(5, 13, 12, 1, '#2a2436');
    if (an) maleFlamme(s, 11, 9, t, 1.4);
  });
}
function leuchtfeuerBild(t) {
  return bild('leuchtfeuer/' + t, 30, 44, function (s) {
    const S = FARBE.stein;
    s.r(7, 22, 16, 18, S[1]); s.r(7, 22, 5, 18, S[0]); s.r(19, 22, 4, 18, S[2]); s.r(5, 38, 20, 4, S[2]); s.r(5, 38, 20, 1, S[1]);
    s.r(12, 26, 6, 1, S[2]); s.r(9, 31, 5, 1, S[2]); s.r(15, 34, 6, 1, S[2]); s.r(4, 18, 22, 4, FARBE.gold[2]); s.r(4, 18, 22, 1, FARBE.gold[1]);
    maleFlamme(s, 15, 12, t, 1.9);
  });
}
/* Was man verteidigt */
function herzBild(look, t) {
  if (HERZEN[look]) return bild('herz/' + look + t, HERZEN[look].b, HERZEN[look].h, function (s) { HERZEN[look].malen(s, t); });
  return look === 'kristallherz' ? kristallherzBild(t) : leuchtfeuerBild(t);
}
const HERZEN = {}, LIFTE = {}, TORE = {};
function kristallherzBild(t) {
  return bild('kristallherz/' + t, 32, 40, function (s) {
    const E = ['#ffffff', '#a8f0ff', '#4fc4f0', '#1f78b8'], y = [0, 1, 2, 1][t];
    s.r(7, 34, 18, 4, FARBE.stein[2]); s.r(9, 31, 14, 3, FARBE.stein[1]);
    for (let j = 0; j < 28; j++) { const b = j < 9 ? 2 + j * 1.05 : (28 - j) * 0.58; s.r(16 - b, 1 + j + y, Math.ceil(b), 1, E[1]); s.r(16, 1 + j + y, Math.ceil(b), 1, E[2]); }
    s.l(16, 1 + y, 16, 28 + y, E[3]); s.l(6, 10 + y, 25, 10 + y, E[3]); s.r(10, 5 + y, 2, 6, E[0]); s.p(13, 3 + y, E[0]);
  });
}
function ableiterBild(an) {
  return bild('ableiter/' + an, 20, 40, function (s) {
    const S = FARBE.stein, M = FARBE.stahl;
    s.r(4, 33, 12, 5, S[1]); s.r(4, 33, 12, 1, S[0]); s.r(4, 37, 12, 1, S[3]); s.r(6, 30, 8, 3, S[2]);
    s.r(9, 8, 2, 22, M[1]); s.r(10, 8, 1, 22, M[2]); for (const y of [14, 19, 24]) s.r(7, y, 6, 2, FARBE.holz[1]);
    s.d(10, 6, 4, 4, an ? '#fff27a' : M[2]); s.d(9, 5, 1.8, 1.8, an ? '#ffffff' : M[0]); s.r(9, 0, 2, 3, M[1]);
  });
}
function liftBild(an, t, look) {
  if (LIFTE[look]) return bild('lift/' + look + (t % 4), LIFTE[look].b, LIFTE[look].h, function (s) { LIFTE[look].malen(s, t % 4); });
  return bild('lift/' + an + (an ? t : 0), 28, 20, function (s) {
    s.d(14, 11, 12.5, 7.5, FARBE.stein[2]); s.d(14, 10, 12, 7, FARBE.stein[1]); s.d(14, 10, 9.5, 5.4, an ? '#2f6fae' : FARBE.stein[3]);
    for (let i = 0; i < 14; i++) {
      const w = i * 0.55 + (an ? t * 0.8 : 0), r = i / 14;
      s.p(14 + Math.cos(w) * 9 * r, 10 + Math.sin(w) * 5 * r, an ? (i % 2 ? '#ffffff' : '#a8e4ff') : FARBE.stein[2]);
    }
  });
}
function plattenBild(an) {
  return bild('platte/' + an, 18, 18, function (s) {
    const S = FARBE.stein, y = an ? 1 : 0;
    s.r(1, 2, 16, 15, S[3]); s.r(2, 2 + y, 14, 13 - y, an ? '#7fe0a0' : S[1]); s.r(2, 2 + y, 14, 1, an ? '#c8ffd8' : S[0]);
    s.d(9, 9, 4, 3.6, an ? '#3fae6a' : S[2]); s.d(9, 9, 2.4, 2, an ? '#c8ffd8' : S[1]);
  });
}
function kaefigBild(an) {
  return bild('kaefig/' + an, 26, 30, function (s) {
    const M = FARBE.stahl;
    s.r(2, 3, 22, 2, M[2]); s.r(2, 26, 22, 2, M[3]);
    if (an) { s.r(2, 5, 1, 21, M[1]); s.r(23, 5, 1, 21, M[1]); }
    else for (let i = 0; i < 6; i++) s.r(2 + i * 4 + (i > 4 ? 1 : 0), 5, 1, 21, i % 2 ? M[1] : M[2]);
  });
}
function gitterBild(farbe) {        // ein Feld eines Gitters
  return bild('gitter', 16, 22, function (s) {
    const M = FARBE.stahl;
    for (let i = 0; i < 4; i++) { s.r(1 + i * 4, 1, 2, 20, M[2]); s.r(1 + i * 4, 1, 1, 20, M[1]); }
    s.r(0, 5, 16, 2, M[3]); s.r(0, 15, 16, 2, M[3]);
  });
}
function torBild(schluessel, look, landschaft) {      // ein Feld eines Tors
  const T = TORE[look] || TORE[landschaft];
  if (T) return bild('tor/' + (TORE[look] ? look : landschaft), 16, 22, T, true);
  return bild('tor/' + (schluessel || ''), 16, 22, function (s) {
    const H = FARBE.holz;
    s.r(0, 0, 16, 22, H[1]); for (let i = 0; i < 4; i++) { s.r(i * 4, 0, 1, 22, H[2]); s.r(i * 4 + 1, 0, 1, 22, H[0]); }
    s.r(0, 4, 16, 2, FARBE.stahl[3]); s.r(0, 16, 16, 2, FARBE.stahl[3]);
    if (schluessel) { const F = SCHLUESSEL_FARBEN[schluessel]; s.d(8, 11, 4, 4, F[1]); s.d(8, 10, 1.4, 1.4, FARBE.umriss); s.r(7, 11, 2, 3, FARBE.umriss); }
  }, true);
}

/* ============================================================
   BODEN — einmal fürs ganze Level gemalt, 16 Pünktchen pro Feld
   ============================================================ */
/* Dazu ein paar Eigenschaften:
     felsSteht:  Felsen stehen als Bild auf dem Gras (sonst sind es Mauern)
     belag:      'pflaster' | 'erde' | 'blech' | 'schnee' — so sieht »_« aus
     mauer:      'ziegel' | 'grob' | 'haus' | 'eis' — so sehen Wände von vorn aus
     blumen:     Farben für »*«
     innen:      true = Höhle, die Inseln haben keine helle Kante */
const LANDSCHAFT = {
  wiese:  { felsSteht: true, belag: 'pflaster', blumen: ['#ffffff', '#ffd23f', '#ff8fb8', '#b48cff'],
             gras: ['#79c452', '#73bd4c', '#8fd663', '#589a3b'], weg: ['#e2c58d', '#d3b277', '#b8945a'], stein: ['#b9bfcc', '#a3aabb', '#878ea2'],
            klippe: ['#a97f52', '#86613c', '#5f432b', '#3d2c20'], wand: ['#9aa2b5', '#7d8599', '#5b6278'], wasser: ['#4fb4e8', '#3f9fd8', '#a8e4ff'],
            himmel: ['#6fb8f0', '#a8d8f8', '#dff1fd'], wolke: '#ffffff' },
  hoehle: { belag: 'erde', mauer: 'grob', innen: true,
            gras: ['#4c6a62', '#45625b', '#587a70', '#365049'], weg: ['#7a6a5c', '#6e5f52', '#584b41'], stein: ['#5d6484', '#555c7a', '#6b7294'],
            klippe: ['#3c4060', '#2f3350', '#232640', '#181a2e'], wand: ['#3a3f60', '#2a2e4a', '#1b1e34'], wasser: ['#2f6f9e', '#285f8a', '#7fd0f0'],
            himmel: ['#0c0f22', '#12162e', '#1a1f3c'], wolke: '#3a4270' },
  feste:  { belag: 'pflaster', mauer: 'ziegel',
            gras: ['#6d7f8e', '#627384', '#7d909e', '#4f5f6e'], weg: ['#a99fb4', '#9b91a8', '#7f768e'], stein: ['#a39cb8', '#958eab', '#b3adc6'],
            klippe: ['#6e6684', '#544d6c', '#3c3653', '#28233c'], wand: ['#7d7596', '#615a7c', '#453f5e'], wasser: ['#4a6fb4', '#4063a4', '#a0c4f0'],
            himmel: ['#2b2850', '#4a4478', '#7a6ea4'], wolke: '#9a90c4' }
};

/* Alles, was sich im Level nie ändert, auf EINE kleine Leinwand malen */
function baueBoden(karte, look) {
  const L = LANDSCHAFT[look] || LANDSCHAFT.wiese;
  const c = neueLeinwand(karte.breite * KACHEL, (karte.hoehe + 2) * KACHEL);
  const s = pixelStift(c.getContext('2d'));
  const F = function (x, y) { return x < 0 || y < 0 || x >= karte.breite || y >= karte.hoehe ? ' ' : karte.boden[y][x]; };
  const istBruecke = {};
  for (const o of karte.objekte) if (o.art === 'tor' && o.daten.look === 'bruecke') for (const z of o.zellen) istBruecke[z[0] + '/' + z[1]] = true;
  const land = function (x, y) { const f = F(x, y); return f !== ' ' && f !== '=' && !istBruecke[x + '/' + y]; };

  // Erst die Klippen unter den Inseln: sie hängen in den Himmel hinein
  for (let y = 0; y < karte.hoehe + 2; y++) for (let x = 0; x < karte.breite; x++) {
    if (land(x, y)) continue;
    const tief = land(x, y - 1) ? 0 : land(x, y - 2) ? 1 : -1;
    if (tief === -1) continue;
    const X = x * KACHEL, Y = y * KACHEL;
    for (let i = 0; i < KACHEL; i++) {
      const laenge = tief === 0 ? 16 : Math.round(3 + feldZufall(x * 16 + (i >> 1), y, 1) * 9 * (0.4 + feldZufall(x, y, 2)));
      const farbe = feldZufall((x * 16 + i) >> 2, y - tief, 3);
      for (let j = 0; j < laenge; j++) {
        const k = tief === 0 ? (j < 3 ? 0 : j < 9 + farbe * 4 ? 1 : 2) : 2 + (j > 5 ? 1 : 0);
        s.p(X + i, Y + j, L.klippe[Math.min(3, k + (farbe > 0.72 ? 1 : 0))]);
      }
    }
  }

  for (let y = 0; y < karte.hoehe; y++) for (let x = 0; x < karte.breite; x++) {
    if (istBruecke[x + '/' + y]) continue;
    maleFeld(s, karte, L, look, F, x, y);
  }
  // Heller Rand an den Kanten der Inseln
  for (let y = 0; y < karte.hoehe; y++) for (let x = 0; x < karte.breite; x++) {
    if (!land(x, y) || F(x, y) === '#') continue;
    const X = x * KACHEL, Y = y * KACHEL, hell = L.gras[2], dunkel = L.gras[3];
    if (L.innen) continue;
    if (!land(x, y - 1)) s.r(X, Y, KACHEL, 1, hell);
    if (!land(x - 1, y)) s.r(X, Y, 1, KACHEL, hell);
    if (!land(x + 1, y)) s.r(X + 15, Y, 1, KACHEL, dunkel);
    if (!land(x, y + 1)) { s.r(X, Y + 14, KACHEL, 2, dunkel); for (let i = 0; i < 16; i += 2) if (feldZufall(x * 16 + i, y, 5) > 0.4) s.r(X + i, Y + 16, 2, 2, dunkel); }
    // Ecken abrunden, damit die Inseln nicht wie Klötzchen aussehen
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      if (land(x + dx, y) || land(x, y + dy) || F(x + dx, y) === '=' || F(x, y + dy) === '=') continue;
      const ecke = [6, 4, 3, 2, 1, 1];
      ecke.forEach(function (b, i) { s.st.clearRect(dx < 0 ? X : X + 16 - b, dy < 0 ? Y + i : Y + 15 - i, b, 1); });
      if (dy < 0) ecke.forEach(function (b, i) { s.p(dx < 0 ? X + b : X + 15 - b, Y + i, dx < 0 ? hell : dunkel); });
    }
  }
  return c;
}

function koerner(s, X, Y, x, y, farben, wieviele, n) {
  for (let i = 0; i < wieviele; i++) {
    const a = feldZufall(x, y, n + i * 3), b = feldZufall(x, y, n + i * 3 + 1), f = farben[Math.floor(feldZufall(x, y, n + i * 3 + 2) * farben.length)];
    s.r(X + Math.floor(a * 14), Y + Math.floor(b * 15), 1 + Math.round(a), 1, f);
  }
}

/* Beläge, Mauern und Dächer der fernen Inseln tragen sich in bilder-ferne.js ein */
const BELAG = {}, MAUERN = {}, DAECHER = {}, BAEUME = {}, STEHENDES = {};

function maleFeld(s, karte, L, look, F, x, y) {
  const f = F(x, y), X = x * KACHEL, Y = y * KACHEL;
  if (f === ' ') return;
  const gras = function () {
    s.r(X, Y, 16, 16, (x + y) % 2 ? L.gras[0] : L.gras[1]);
    koerner(s, X, Y, x, y, [L.gras[2], L.gras[3], L.gras[2]], 5, 10);
    if (feldZufall(x, y, 40) > 0.6) { const a = Math.floor(feldZufall(x, y, 41) * 11) + 2, b = Math.floor(feldZufall(x, y, 42) * 9) + 4; s.p(X + a, Y + b, L.gras[3]); s.p(X + a + 1, Y + b - 1, L.gras[2]); s.p(X + a + 2, Y + b, L.gras[3]); }
  };
  const stein = function () {
    const S = L.stein;
    if (L.belag === 'erde') { s.r(X, Y, 16, 16, feldZufall(x, y, 6) > 0.5 ? S[0] : S[1]); koerner(s, X, Y, x, y, [S[2], L.klippe[0], S[1]], 7, 20); return; }
    if (BELAG[L.belag]) { BELAG[L.belag](s, L, X, Y, x, y); return; }
    s.r(X, Y, 16, 16, S[1]);
    // Pflastersteine, jede Reihe versetzt
    for (let j = 0; j < 2; j++) for (let i = -1; i < 3; i++) {
      const v = ((y * 2 + j) % 2) * 4, px = X + i * 8 + v, k = feldZufall(x * 2 + i, y * 2 + j, 8);
      const von = Math.max(X, px + 1), bis = Math.min(X + 16, px + 8);
      if (bis > von) { s.r(von, Y + j * 8 + 1, bis - von, 7, k > 0.66 ? S[2] : k > 0.33 ? S[0] : S[1]); }
      if (px >= X && px < X + 16) s.r(px, Y + j * 8, 1, 8, L.klippe[1]);
    }
    s.r(X, Y, 16, 1, L.klippe[1]); s.r(X, Y + 8, 16, 1, L.klippe[1]);
  };
  const grund = function () { if (karte.standard === '_') stein(); else gras(); };

  switch (f) {
    case '.': gras(); break;
    case '*': {
      gras();
      const bunt = L.blumen || ['#c9f0ff', '#d9b8ff'];
      for (let i = 0; i < 3; i++) {
        const a = 2 + Math.floor(feldZufall(x, y, 50 + i) * 11), b = 3 + Math.floor(feldZufall(x, y, 60 + i) * 10), c = bunt[Math.floor(feldZufall(x, y, 70 + i) * bunt.length)];
        s.p(X + a, Y + b - 1, c); s.p(X + a - 1, Y + b, c); s.p(X + a + 1, Y + b, c); s.p(X + a, Y + b + 1, c); s.p(X + a, Y + b, '#ffb52e');
      }
      break;
    }
    case ',': {
      s.r(X, Y, 16, 16, L.weg[0]); koerner(s, X, Y, x, y, [L.weg[1], L.weg[2], L.weg[1]], 7, 30);
      // Ausgefranster Rand zur Wiese
      const rand = [[0, -1], [0, 1], [-1, 0], [1, 0]];
      for (const [dx, dy] of rand) {
        const n = F(x + dx, y + dy);
        if (n !== '.' && n !== '*' && n !== 'T') continue;
        for (let i = 0; i < 16; i += 2) {
          const t = Math.floor(feldZufall(x * 16 + i, y * 16 + dx * 3 + dy * 5, 9) * 4);
          if (dy === -1) s.r(X + i, Y, 2, t, L.gras[1]); else if (dy === 1) s.r(X + i, Y + 16 - t, 2, t, L.gras[1]);
          else if (dx === -1) s.r(X, Y + i, t, 2, L.gras[1]); else s.r(X + 16 - t, Y + i, t, 2, L.gras[1]);
        }
      }
      break;
    }
    case '=': malePlanken(s, X, Y, plankenRichtung(F, x, y), F, x, y); break;
    case '_': stein(); break;
    case '~':
      s.r(X, Y, 16, 16, L.wasser[0]); koerner(s, X, Y, x, y, [L.wasser[1]], 5, 80);
      if (F(x, y - 1) !== '~' && F(x, y - 1) !== ' ') { s.r(X, Y, 16, 3, L.klippe[1]); s.r(X, Y + 3, 16, 1, L.wasser[2]); }
      break;
    case '^': grund(); break;            // der Kristall selbst steht als Bild darauf
    case 'T': grund(); break;
    case '#': {
      if (L.felsSteht) { gras(); break; }
      // Mauer oder Höhlenwand: oben dunkel, vorne eine helle Kante
      const W = L.wand, unten = F(x, y + 1) !== '#' && F(x, y + 1) !== ' ';
      s.r(X, Y, 16, 16, W[1]); koerner(s, X, Y, x, y, [W[0], W[2], W[2]], L.mauer === 'grob' ? 5 : 2, 90);
      if (DAECHER[L.mauer] && !unten) DAECHER[L.mauer](s, L, X, Y, x, y);
      if (unten) {
        s.r(X, Y + 5, 16, 11, W[0]); s.r(X, Y + 5, 16, 1, L.stein[2]); s.r(X, Y + 14, 16, 2, W[2]);
        if (MAUERN[L.mauer]) MAUERN[L.mauer](s, L, X, Y, x, y);
        else if (L.mauer === 'ziegel') { s.r(X, Y + 9, 16, 1, W[1]); s.r(X + 4, Y + 6, 1, 3, W[1]); s.r(X + 12, Y + 6, 1, 3, W[1]); s.r(X + 8, Y + 10, 1, 4, W[1]); s.r(X, Y + 10, 1, 4, W[1]); s.r(X, Y, 5, 5, W[0]); s.r(X + 8, Y, 5, 5, W[0]); }
        else for (let i = 0; i < 16; i += 3) s.r(X + i, Y + 6 + Math.floor(feldZufall(x * 5 + i, y, 4) * 3), 1, 7, W[1]);
      } else {
        if (F(x, y - 1) !== '#') s.r(X, Y, 16, 1, W[0]);
      }
      if (F(x - 1, y) !== '#') s.r(X, Y, 1, 16, W[0]);
      if (F(x + 1, y) !== '#') s.r(X + 15, Y, 1, 16, W[2]);
      break;
    }
  }
}

/* Laufen die Bretter quer zur Brücke? Die längere Seite ist die Laufrichtung */
function plankenRichtung(F, x, y) {
  const lauf = function (dx, dy) { let n = 0; for (let i = 1; i < 14 && F(x + dx * i, y + dy * i) === '='; i++) n++; return n; };
  return lauf(1, 0) + lauf(-1, 0) >= lauf(0, 1) + lauf(0, -1) ? 'quer' : 'hoch';
}
function malePlanken(s, X, Y, richtung, F, x, y) {
  const H = FARBE.holz;
  if (richtung === 'quer') {
    for (let i = 0; i < 4; i++) { s.r(X + i * 4, Y, 3, 16, (i + x) % 2 ? H[0] : H[1]); s.r(X + i * 4 + 3, Y, 1, 16, H[3]); }
    if (F(x, y - 1) !== '=') { s.r(X, Y, 16, 2, H[2]); s.r(X + 6, Y - 3, 2, 5, H[2]); }
    if (F(x, y + 1) !== '=') { s.r(X, Y + 14, 16, 2, H[2]); s.r(X + 6, Y + 12, 2, 5, H[3]); }
  } else {
    for (let i = 0; i < 4; i++) { s.r(X, Y + i * 4, 16, 3, (i + y) % 2 ? H[0] : H[1]); s.r(X, Y + i * 4 + 3, 16, 1, H[3]); }
    if (F(x - 1, y) !== '=') s.r(X, Y, 2, 16, H[2]);
    if (F(x + 1, y) !== '=') s.r(X + 14, Y, 2, 16, H[3]);
  }
}
/* Ein Feld einer Brücke, die herunterkommt */
function brueckenBild(richtung, a, b) {
  return bild('bruecke/' + richtung + a + b, 16, 20, function (s) {
    const F = function (x, y) { return richtung === 'quer' ? (y < 0 ? (a ? ' ' : '=') : (b ? ' ' : '=')) : (x < 0 ? (a ? ' ' : '=') : (b ? ' ' : '=')); };
    s.st.translate(0, 3);
    malePlanken(s, 0, 0, richtung, F, 0, 0);
    s.st.setTransform(1, 0, 0, 1, 0, 0);
  }, true);
}

/* Bäume und Felsen stehen als eigene Bilder da — man kann dahinter laufen */
function baumBild(look, nr) {
  if (BAEUME[look]) return bild('baum/' + look + nr, BAEUME[look].b, BAEUME[look].h, function (s) { BAEUME[look].malen(s, nr); });
  return bild('baum/' + look + nr, 30, 38, function (s) {
    const G = look === 'feste' ? ['#8d93c0', '#686d9c', '#474b76', '#30335a'] : FARBE.gruen, H = FARBE.holz;
    s.r(13, 25, 4, 10, H[2]); s.r(13, 25, 2, 10, H[1]); s.r(11, 33, 8, 2, H[2]);
    if (nr === 0) { s.d(15, 17, 12, 10, G[2]); s.d(15, 14, 10.5, 9, G[1]); s.d(11, 10, 6, 5, G[0]); s.d(21, 19, 4, 3, G[3]); s.d(9, 21, 4, 2, G[3]); }
    else { s.d(15, 23, 12, 5.5, G[3]); s.d(15, 20, 11, 5.5, G[2]); s.d(15, 14, 9, 5.5, G[2]); s.d(14, 12, 8, 4.5, G[1]); s.d(15, 7, 6, 5, G[1]); s.d(13, 5, 3, 2.4, G[0]); s.d(10, 18, 5, 2, G[1]); }
    if (look === 'wiese' && nr === 0) for (const [x, y] of [[8, 14], [19, 10], [16, 20], [22, 16]]) s.r(x, y, 2, 2, '#ff6a5c');
  });
}
function felsBild(nr) {
  return bild('fels/' + nr, 24, 24, function (s) {
    const S = FARBE.stein;
    s.d(12, 15, 9.5, 7, S[2]); s.d(11, 13, 8.5, 6.5, S[1]); s.d(9, 10, 5, 3.6, S[0]);
    if (nr) { s.d(18, 18, 4, 3.4, S[1]); s.d(17, 17, 2, 1.4, S[0]); }
    s.l(12, 12, 15, 17, S[2]); s.r(4, 19, 4, 1, FARBE.gruen[2]); s.r(15, 20, 5, 1, FARBE.gruen[2]);
  });
}
function kristallFelsBild(look, nr) {
  if (STEHENDES[look]) return bild('stehendes/' + look + nr, STEHENDES[look].b, STEHENDES[look].h, function (s) { STEHENDES[look].malen(s, nr); });
  return bild('kristallfels/' + look, 18, 22, function (s) { maleKristall(s, look === 'feste' ? ['#ffffff', '#c9b8ff', '#8f74e8', '#4a3490'] : ['#ffffff', '#a8dcff', '#4f8fe0', '#27488c']); });
}
