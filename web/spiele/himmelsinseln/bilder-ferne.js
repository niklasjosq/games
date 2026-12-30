/* ============================================================
   HIMMELSINSELN — die Bilder der fernen Inseln (Level 4 bis 6):
   Pilzwald, Uhrwerkstadt und Frostgipfel.

   Hier wird nur eingetragen; gemalt wird mit dem Mal-Kasten aus
   bilder.js. Wer eine neue Gegend erfindet, macht es genauso:
   LANDSCHAFT, dazu bei Bedarf BELAG, MAUERN, DAECHER, BAEUME,
   STEHENDES (das Bild für »^«) und die Wesen, Leute und Dinge.
   ============================================================ */

FARBE.messing = ['#ffe9a8', '#e0ac4c', '#a8742a', '#6a4418'];
FARBE.kupfer = ['#ffc49a', '#d9824a', '#a0532a', '#5e2c16'];
FARBE.rost = ['#e08a50', '#b0562c', '#7c371c', '#4a1f12'];
FARBE.schnee = ['#ffffff', '#e4f1fc', '#bcd6ee', '#86a8cc'];
FARBE.pilz = ['#ff9d8a', '#e8485a', '#b02a48', '#701a38'];

/* ============================================================
   GEGENDEN
   ============================================================ */
Object.assign(LANDSCHAFT, {
  dschungel: { felsSteht: true, belag: 'pflaster', blumen: ['#7dfce0', '#ff9ae6', '#ffe45c', '#b48cff'],
    gras: ['#3f9a6a', '#389062', '#5cb981', '#246648'], weg: ['#a58a6a', '#967b5c', '#7a6248'], stein: ['#93a89c', '#82988c', '#6b8076'],
    klippe: ['#7a5a6e', '#5e4258', '#432e42', '#2c1e2e'], wand: ['#7f9a8a', '#647e70', '#486054'], wasser: ['#3cc0b0', '#30a89c', '#b0fff0'],
    himmel: ['#3f7f9a', '#8fc8b8', '#f4e6c0'], wolke: '#f3f7e8' },
  uhrwerk: { belag: 'blech', mauer: 'haus',
    gras: ['#c9a86a', '#bb9a5e', '#ecd08e', '#7c5a2c'], weg: ['#b89868', '#a68858', '#8a6e44'], stein: ['#c2a878', '#b49a6c', '#d6bf90'],
    klippe: ['#7a5636', '#5c3e28', '#40291c', '#291a12'], wand: ['#b06a44', '#7a4632', '#4e2c22'], wasser: ['#4a8f9a', '#3c7c88', '#a8e8e0'],
    himmel: ['#e8955c', '#f6c07a', '#fde9b8'], wolke: '#fff2d8' },
  eis: { belag: 'schnee', mauer: 'eis',
    gras: ['#e4f1fc', '#d8e9f8', '#ffffff', '#9fc0de'], weg: ['#cddff0', '#bed3e8', '#a4bfda'], stein: ['#e6f1fb', '#dbe9f7', '#ffffff'],
    klippe: ['#8fb4d8', '#6a92bd', '#486f9c', '#2e4c74'], wand: ['#b4d4ee', '#84aed4', '#5580ac'], wasser: ['#4a9ad0', '#3f88c0', '#d4f2ff'],
    himmel: ['#5a86c4', '#9cc0e8', '#e8f0fc'], wolke: '#ffffff' }
});

BELAG.blech = function (s, L, X, Y, x, y) {
  // Große Messingplatten mit Nieten; hin und wieder ein Gitter oder ein Zahnrad
  const S = L.stein, gross = ((x >> 1) + (y >> 1)) % 2, k = feldZufall(x >> 1, y >> 1, 8);
  s.r(X, Y, 16, 16, gross ? S[0] : S[1]);
  koerner(s, X, Y, x, y, [S[2], L.weg[1]], 3, 20);
  if (x % 2 === 0) s.r(X, Y, 1, 16, L.weg[2]);
  if (y % 2 === 0) s.r(X, Y, 16, 1, L.weg[2]);
  if (x % 2 === 0) s.r(X + 1, Y, 1, 16, S[2]);
  if (y % 2 === 0) s.r(X, Y + 1, 16, 1, S[2]);
  s.p(X + (x % 2 ? 13 : 3), Y + (y % 2 ? 13 : 3), L.gras[3]);
  if (k > 0.86) for (let i = 3; i < 14; i += 3) s.r(X + 2, Y + i, 12, 1, L.klippe[1]);
  else if (k < 0.07) { s.d(X + 8, Y + 8, 5, 5, L.weg[1]); s.d(X + 8, Y + 8, 2, 2, L.klippe[1]); for (let i = 0; i < 8; i++) { const w = i * Math.PI / 4; s.r(X + 7 + Math.cos(w) * 5.6, Y + 7 + Math.sin(w) * 5.6, 2, 2, L.weg[1]); } }
};
BELAG.schnee = function (s, L, X, Y, x, y) {
  const S = L.stein, k = feldZufall(x, y, 6);
  s.r(X, Y, 16, 16, (x + y) % 2 ? S[0] : S[1]);
  koerner(s, X, Y, x, y, [S[2], L.gras[3], S[2]], 4, 20);
  if (k > 0.72) { const a = 2 + Math.floor(feldZufall(x, y, 7) * 5), b = 5 + Math.floor(feldZufall(x, y, 8) * 6); s.r(X + a, Y + b, 7, 1, L.weg[1]); s.r(X + a + 1, Y + b + 1, 5, 1, S[2]); }
  else if (k < 0.1) { s.d(X + 8, Y + 8, 6, 4, '#bfe0f6'); s.l(X + 5, Y + 7, X + 8, Y + 6, '#ffffff'); }
};
MAUERN.haus = function (s, L, X, Y, x, y) {
  // Hausfront: Ziegel, unten ein Sockel, oft ein warm leuchtendes Fenster
  const W = L.wand, k = feldZufall(x, y, 4);
  s.r(X, Y + 5, 16, 11, W[0]); s.r(X, Y + 5, 16, 1, FARBE.messing[1]);
  for (let j = 0; j < 3; j++) { s.r(X, Y + 8 + j * 3, 16, 1, W[1]); for (let i = 0; i < 2; i++) s.r(X + (i * 8 + (j % 2) * 4) % 16, Y + 6 + j * 3, 1, 2, W[1]); }
  s.r(X, Y + 15, 16, 1, W[2]);
  if (k > 0.5) { s.r(X + 4, Y + 6, 8, 8, W[2]); s.r(X + 5, Y + 7, 6, 6, k > 0.75 ? '#ffe38a' : '#8fd0d8'); s.r(X + 7, Y + 7, 1, 6, W[2]); s.r(X + 5, Y + 9, 6, 1, W[2]); }
  else if (k < 0.14) { s.r(X + 2, Y + 7, 12, 2, FARBE.kupfer[1]); s.r(X + 2, Y + 7, 12, 1, FARBE.kupfer[0]); s.r(X + 6, Y + 6, 2, 9, FARBE.kupfer[2]); }
};
DAECHER.haus = function (s, L, X, Y, x, y) {
  // Dächer aus Kupferschindeln, ab und zu ein Schornstein oder ein Zahnrad
  const D = ['#5f9a90', '#4c8078', '#37605c'], k = feldZufall(x, y, 14);
  s.r(X, Y, 16, 16, D[1]);
  for (let j = 0; j < 4; j++) { s.r(X, Y + j * 4 + 3, 16, 1, D[2]); for (let i = 0; i < 2; i++) s.r(X + (i * 8 + (j % 2) * 4) % 16, Y + j * 4, 1, 3, D[2]); if (feldZufall(x, y, 30 + j) > 0.6) s.r(X + 9, Y + j * 4, 4, 1, D[0]); }
  if (k > 0.94) { s.r(X + 5, Y + 3, 6, 9, L.wand[0]); s.r(X + 4, Y + 2, 8, 2, FARBE.messing[1]); s.r(X + 6, Y + 3, 4, 1, L.klippe[3]); }
  else if (k < 0.04) { s.d(X + 8, Y + 8, 5.4, 5.4, FARBE.messing[2]); s.d(X + 8, Y + 8, 4, 4, FARBE.messing[1]); s.d(X + 8, Y + 8, 1.5, 1.5, D[2]); }
};
MAUERN.eis = function (s, L, X, Y, x, y) {
  const W = L.wand;
  s.r(X, Y + 4, 16, 12, W[1]); s.r(X, Y + 3, 16, 2, '#ffffff'); s.r(X, Y + 5, 16, 1, W[0]);
  for (let i = 0; i < 4; i++) { const h = 4 + Math.floor(feldZufall(x * 4 + i, y, 4) * 6); s.r(X + i * 4 + 1, Y + 6, 2, h, W[0]); s.r(X + i * 4 + 1, Y + 6, 1, h - 1, '#ffffff'); }
  s.r(X, Y + 15, 16, 1, W[2]);
  for (let i = 0; i < 3; i++) { const a = Math.floor(feldZufall(x, y, 40 + i) * 14); s.r(X + a, Y + 5, 2, 2 + Math.floor(feldZufall(x, y, 44 + i) * 3), '#ffffff'); }
};
DAECHER.eis = function (s, L, X, Y, x, y) {
  s.r(X, Y, 16, 16, (x + y) % 2 ? '#d4e6f6' : '#cbe0f3');
  koerner(s, X, Y, x, y, ['#ffffff', L.wand[0]], 5, 90);
  if (feldZufall(x, y, 15) > 0.7) { s.l(X + 3, Y + 10, X + 8, Y + 4, L.wand[0]); s.l(X + 8, Y + 4, X + 13, Y + 9, '#ffffff'); }
};

/* Riesenpilze statt Bäume */
BAEUME.dschungel = { b: 34, h: 42, malen: function (s, nr) {
  const K = nr ? ['#c9a8ff', '#8f62dc', '#6338a8', '#3c2070'] : FARBE.pilz, S = ['#fff4dc', '#ead2ac', '#c0a078'];
  s.r(14, 20, 7, 18, S[1]); s.r(14, 20, 2, 18, S[0]); s.r(19, 20, 2, 18, S[2]); s.r(12, 36, 11, 2, S[2]); s.d(17, 24, 7, 2, S[2]);
  s.d(17, 14, 15, 9, K[1]); s.d(17, 18.5, 15, 4.5, K[2]); s.d(17, 20.5, 12, 2.2, S[1]); s.d(13, 9, 8, 4, K[0]);
  for (const [x, y, r] of nr ? [[8, 14, 2], [17, 8, 2.4], [26, 13, 2], [19, 16, 1.6]] : [[7, 14, 2.4], [16, 9, 3], [26, 13, 2.4], [18, 17, 1.8]]) s.d(x, y, r, r * 0.8, nr ? '#7dfce0' : '#ffffff');
  s.r(10, 38, 3, 1, FARBE.gruen[2]); s.r(22, 38, 4, 1, FARBE.gruen[2]);
} };
/* Verschneite Tannen */
BAEUME.eis = { b: 30, h: 42, malen: function (s, nr) {
  const G = ['#5f9a8c', '#3f7a74', '#285858'], W = FARBE.schnee;
  s.r(13, 33, 4, 6, FARBE.holz[2]);
  const stufen = nr ? [[32, 12], [24, 10], [16, 7.5], [9, 4.5]] : [[31, 13], [21, 10], [12, 6.5]];
  for (const [y, b] of stufen) {
    for (let j = 0; j < 10; j++) { const w = b * (1 - j / 11); s.r(15 - w, y - j, Math.round(w * 2), 1, j < 3 ? G[2] : G[1]); }
    s.d(14, y - 5, b * 0.62, 2.8, W[0]); s.d(17, y - 3, b * 0.5, 1.6, W[1]); s.r(15 - b + 1, y - 1, 3, 1, W[1]); s.r(15 + b - 5, y - 1, 3, 1, W[2]);
  }
  s.d(15, stufen[stufen.length - 1][0] - 9, 1.6, 2, W[0]);
} };
/* »^« in der Uhrwerkstadt: Dampfrohre und Zahnradhaufen, am Gipfel: Eiszacken */
STEHENDES.uhrwerk = { b: 22, h: 26, malen: function (s, nr) {
  const M = FARBE.messing, K = FARBE.kupfer;
  if (nr) {
    s.r(4, 8, 5, 15, K[1]); s.r(4, 8, 2, 15, K[0]); s.r(3, 6, 7, 3, K[2]); s.r(3, 14, 7, 2, K[2]); s.r(12, 12, 5, 11, K[1]); s.r(12, 12, 2, 11, K[0]); s.r(11, 10, 7, 3, K[2]);
    s.r(2, 22, 17, 2, K[3]); s.d(7, 3, 2.4, 2, '#ffffff'); s.d(10, 1.8, 1.8, 1.4, '#e8eef4');
  } else {
    const rad = function (x, y, r, a, b) { for (let i = 0; i < 9; i++) { const w = i / 9 * 6.283; s.d(x + Math.cos(w) * r, y + Math.sin(w) * r, 1.5, 1.5, a); } s.d(x, y, r, r, a); s.d(x - 0.6, y - 0.6, r - 1.6, r - 1.6, b); s.d(x, y, r * 0.35, r * 0.35, M[3]); };
    rad(13.5, 14.5, 5.6, M[2], M[1]); rad(7, 18, 4, K[2], K[1]); s.r(3, 23, 15, 1, K[3]);
  }
} };
STEHENDES.eis = { b: 20, h: 26, malen: function (s) { s.st.translate(1, 3); maleKristall(s, ['#ffffff', '#d4f2ff', '#8fd0f0', '#4f8fc0']); s.st.setTransform(1, 0, 0, 1, 0, 0); } };

/* Tore dieser Gegenden (ein Feld, 16 × 22) */
TORE.uhrwerk = function (s) {
  const M = FARBE.messing;
  s.r(0, 0, 16, 22, M[2]); s.r(0, 0, 16, 2, M[0]); s.r(0, 20, 16, 2, M[3]); for (let i = 0; i < 2; i++) { s.r(i * 8, 2, 7, 18, M[1]); s.r(i * 8, 2, 1, 18, M[0]); }
  for (let i = 0; i < 8; i++) { const w = i * Math.PI / 4; s.r(7 + Math.cos(w) * 5.5, 10 + Math.sin(w) * 5.5, 2, 2, M[3]); }
  s.d(8, 11, 4.8, 4.8, M[3]); s.d(8, 11, 3.4, 3.4, FARBE.kupfer[1]); s.d(8, 11, 1.2, 1.2, M[3]);
};
TORE.eis = function (s) {
  s.r(0, 0, 16, 22, '#86c4ec'); s.r(0, 0, 16, 3, '#ffffff'); s.r(0, 3, 16, 1, '#d4f2ff'); s.r(0, 20, 16, 2, '#4a86bc');
  for (const [x, h] of [[1, 14], [5, 10], [9, 16], [13, 9]]) { s.r(x, 4, 2, h, '#c4e8fc'); s.r(x, 4, 1, h - 2, '#ffffff'); }
  s.l(4, 18, 8, 12, '#5fa4d4'); s.l(8, 12, 12, 17, '#5fa4d4');
};
TORE.ranken = function (s) {
  const G = ['#7fce46', '#4f9a34', '#2f6628'];
  s.r(0, 4, 16, 18, '#1f4a30');
  for (let i = 0; i < 5; i++) for (let y = 0; y < 22; y++) s.r(i * 4 + Math.round(Math.sin(y * 0.6 + i * 2) * 1.6) - 1, y, 2, 1, i % 2 ? G[1] : G[2]);
  for (const [x, y] of [[2, 5], [9, 3], [13, 9], [5, 12], [11, 16], [2, 18]]) { s.d(x, y, 2, 1.4, G[0]); s.p(x + 1, y + 2, '#c43e5c'); }
};

/* ============================================================
   WESEN
   ============================================================ */
Object.assign(WESEN_BILDER, {
  klettenigel: { b: 26, h: 21, malen: function (s, t) {
    const B = ['#c9a06a', '#94683c', '#643f22', '#3f2614'];
    s.r(8, 17, 3, 3 - t, B[3]); s.r(16, 17, 3, 2 + t, B[3]);
    for (let i = 0; i < 15; i++) { const w = Math.PI * (0.82 + i / 15 * 1.12); s.l(12, 12, 12 + Math.cos(w) * 11.5, 12 + Math.sin(w) * 10.5, i % 2 ? B[2] : '#7fae46'); }
    s.d(12, 12, 8.6, 7, B[1]); s.d(11, 10, 6.5, 4.6, B[2]);
    for (const [x, y] of [[6, 8], [10, 6], [14, 7], [7, 12], [12, 11]]) { s.p(x, y, '#d8f08a'); s.p(x + 1, y - 1, '#a8d050'); }
    s.d(20, 14, 4.6, 3.8, B[0]); s.r(24, 13, 2, 2, FARBE.umriss); s.r(19, 11, 2, 3, FARBE.umriss); s.p(19, 11, '#ffffff'); s.l(17, 9, 21, 10, B[3]); s.p(20, 16, '#ff9c8a');
  } },
  pustepilz: { b: 28, h: 28, malen: function (s, t) {
    const S = ['#fff4dc', '#ead2ac', '#c0a078'], K = ['#d8f58a', '#9fcf4a', '#6a9a2c', '#3f661c'];
    s.r(8, 14, 12, 12, S[1]); s.r(8, 14, 3, 12, S[0]); s.r(18, 14, 2, 12, S[2]); s.d(14, 26, 8, 1.6, S[2]);
    s.d(14, 9 + t, 13, 7.6 - t * 0.6, K[1]); s.d(14, 13 + t * 0.5, 13, 3, K[2]); s.d(10, 6 + t, 6, 2.8, K[0]);
    for (const [x, y] of [[5, 9], [13, 5], [21, 8], [17, 11]]) s.d(x, y + t, 1.7, 1.4, '#7a4aa8');
    augen(s, 9, 17, 7, '#4a3a1a', '#8a6a3c'); s.d(14, 23, 2.4, 1.6 + t * 0.6, '#5a2a3a');
  } },
  grummelmoos: { b: 52, h: 48, malen: function (s, t) {
    const G = ['#a4d860', '#6aa83c', '#46782c', '#2a4e20'], S = FARBE.stein;
    s.r(15, 40, 8, 7 - t, S[3]); s.r(30, 40, 8, 6 + t, S[3]); s.r(14, 45, 10, 2, S[2]); s.r(29, 45, 10, 2, S[2]);
    s.d(26, 29, 18, 14, G[1]); s.d(26, 36, 16, 7, G[2]); s.d(21, 22, 12, 7, G[0]);
    s.d(6, 28 + t * 2, 6, 8, G[1]); s.d(46, 30 - t * 2, 6, 8, G[1]); s.d(6, 37 + t * 2, 5.6, 5, S[1]); s.d(46, 39 - t * 2, 5.6, 5, S[1]); s.d(5, 36 + t * 2, 3, 2, S[0]); s.d(45, 38 - t * 2, 3, 2, S[0]);
    for (let i = 0; i < 16; i++) s.r(10 + i * 2, 38 + (i * 5) % 4, 1, 4, i % 2 ? G[2] : G[3]);
    // Gesicht aus Stein, dicke Augenbrauen aus Moos
    s.d(26, 24, 11, 8, S[1]); s.d(24, 21, 8, 4.4, S[0]);
    s.r(18, 22, 5, 4, '#fff6c0'); s.r(29, 22, 5, 4, '#fff6c0'); s.r(20, 23, 2, 3, '#3a2c14'); s.r(30, 23, 2, 3, '#3a2c14');
    s.l(16, 18, 24, 21, G[3]); s.l(16, 19, 24, 22, G[2]); s.l(36, 18, 28, 21, G[3]); s.l(36, 19, 28, 22, G[2]);
    s.r(21, 29, 10, 2, S[3]); s.p(20, 30, S[3]); s.p(31, 30, S[3]);
    // Pilze und ein Blümchen auf dem Kopf
    s.d(26, 15, 13, 5, G[0]); s.r(17, 8, 2, 5, '#fff4dc'); s.d(18, 7, 4.4, 2.8, FARBE.pilz[1]); s.p(16, 6, '#ffffff'); s.p(19, 5, '#ffffff');
    s.r(33, 6, 2, 7, '#fff4dc'); s.d(34, 5, 5.4, 3.2, FARBE.pilz[1]); s.p(31, 4, '#ffffff'); s.p(35, 3, '#ffffff'); s.p(37, 5, '#ffffff');
    s.l(26, 11, 26, 7, G[2]); s.d(26, 6, 2, 2, '#ffd23f');
  } },
  tickwanze: { b: 24, h: 21, malen: function (s, t) {
    const M = FARBE.messing;
    for (let i = 0; i < 3; i++) { const x = 6 + i * 5; s.l(x, 15, x - 2 + ((i + t) % 2), 19, M[3]); s.l(x + 2, 15, x + 3 - ((i + t) % 2), 19, M[3]); }
    s.d(11, 12, 9, 6, M[1]); s.d(9, 10, 6, 3, M[0]); s.d(11, 15, 8, 2.6, M[2]); s.l(11, 6, 11, 17, M[3]);
    s.d(11, 12, 3.4, 3, '#fff8dc'); s.l(11, 12, t ? 13 : 11, t ? 12 : 10, '#c22c2c'); s.p(11, 12, M[3]);
    // Der Aufziehschlüssel dreht sich
    s.r(10, 3, 2, 4, FARBE.stahl[2]); if (t) { s.d(8, 2, 2, 1.8, FARBE.stahl[1]); s.d(14, 2, 2, 1.8, FARBE.stahl[1]); } else { s.r(9, 0, 4, 4, FARBE.stahl[1]); s.r(10, 1, 2, 2, FARBE.stahl[3]); }
    s.d(19, 13, 3.6, 3.6, M[2]); s.r(19, 11, 3, 3, '#ffffff'); s.r(21, 12, 1, 2, '#c22c2c'); s.l(20, 9, 23, 6, M[1]);
  } },
  dampfdrossel: { b: 30, h: 26, malen: function (s, t) {
    const K = FARBE.kupfer, F = FARBE.stahl;
    if (t) { s.d(10, 6, 7, 3, F[1]); s.l(4, 4, 14, 7, F[2]); s.l(5, 7, 14, 8, F[3]); } else { s.d(10, 17, 7, 3, F[1]); s.l(4, 19, 14, 15, F[2]); s.l(5, 16, 14, 14, F[3]); }
    s.l(1, 9, 7, 12, F[2]); s.l(1, 12, 7, 13, F[1]); s.l(2, 15, 7, 14, F[2]);
    s.d(13, 12, 8.5, 6, K[1]); s.d(11, 10, 6, 3, K[0]); s.d(13, 16, 7, 2.4, K[2]); for (const x of [9, 13, 17]) s.p(x, 13, K[3]);
    s.d(21, 9, 5, 4.8, K[1]); s.d(20, 7, 3, 2, K[0]); s.d(22, 8, 2, 2, '#fff6c0'); s.r(22, 7, 1, 2, FARBE.umriss);
    s.r(25, 9, 4, 2, FARBE.messing[1]); s.r(25, 11, 3, 1, FARBE.messing[2]);
    s.r(19, 1, 3, 5, K[2]); s.r(18, 1, 5, 1, K[1]); if (t) s.d(21, -0.4, 2.4, 1.2, '#ffffff');
    s.l(11, 18, 11, 21, F[3]); s.l(15, 18, 15, 21, F[3]);
  } },
  rostkoloss: { b: 56, h: 54, malen: function (s, t) {
    const R = FARBE.rost, M = FARBE.messing, F = FARBE.stahl;
    s.r(16, 42, 9, 10 - t, R[2]); s.r(31, 42, 9, 9 + t, R[2]); s.r(14, 50, 13, 3, R[3]); s.r(29, 50, 13, 3, R[3]); s.r(17, 44, 7, 1, F[2]); s.r(32, 44, 7, 1, F[2]);
    s.r(12, 21, 32, 23, R[1]); s.r(12, 21, 32, 3, R[0]); s.r(12, 40, 32, 4, R[2]); s.r(12, 21, 3, 23, R[0]); s.r(41, 21, 3, 23, R[2]);
    for (const [x, y] of [[14, 24], [41, 24], [14, 39], [41, 39]]) s.r(x, y, 2, 2, M[1]);
    for (const [x, y, b] of [[18, 27, 4], [35, 25, 5], [31, 38, 6], [16, 35, 3]]) { s.r(x, y, b, 2, R[2]); s.r(x + 1, y + 2, b - 2, 1, R[3]); }
    // Der Ofen im Bauch
    s.d(28, 32, 7.4, 7, R[3]); s.d(28, 32, 5.6, 5.2, FARBE.glut[3]); s.d(28, 33, 4, 3.6, FARBE.glut[2]); s.d(28, 34, 2.4, 2, FARBE.glut[1]); for (const x of [24, 28, 32]) s.r(x, 26, 1, 12, R[3]);
    // Arme mit Kolben, Fäuste wie Hämmer
    s.d(8, 25, 6, 5, R[1]); s.d(48, 25, 6, 5, R[1]); s.d(7, 23, 4, 2, R[0]); s.d(47, 23, 4, 2, R[0]);
    s.r(5, 29 + t, 4, 8, F[1]); s.r(47, 30 - t, 4, 8, F[1]); s.r(1, 36 + t, 12, 9, R[2]); s.r(1, 36 + t, 12, 2, R[0]); s.r(43, 37 - t, 12, 9, R[2]); s.r(43, 37 - t, 12, 2, R[0]);
    // Kopf mit Schornsteinen
    s.r(19, 8, 18, 13, R[1]); s.r(19, 8, 18, 2, R[0]); s.r(17, 12, 2, 5, M[2]); s.r(37, 12, 2, 5, M[2]);
    s.r(21, 12, 5, 4, R[3]); s.r(30, 12, 5, 4, R[3]); s.r(22, 13, 3, 2, '#ffe45c'); s.r(31, 13, 3, 2, '#ffe45c'); s.l(20, 10, 26, 12, R[3]); s.l(36, 10, 30, 12, R[3]);
    s.r(22, 18, 12, 2, R[3]); for (let i = 0; i < 4; i++) s.r(23 + i * 3, 18, 1, 2, F[1]);
    s.r(21, 1, 4, 7, R[2]); s.r(20, 1, 6, 1, R[0]); s.r(31, 3, 4, 5, R[2]); s.r(30, 3, 6, 1, R[0]);
  } },
  frostwolf: { b: 32, h: 24, malen: function (s, t) {
    const W = ['#ffffff', '#cfe2f6', '#94b2d8', '#5a78a6'];
    s.l(8, 16, t ? 4 : 9, 22, W[3]); s.l(9, 16, t ? 5 : 10, 22, W[2]); s.l(12, 17, t ? 13 : 10, 22, W[2]); s.l(20, 17, t ? 24 : 20, 22, W[3]); s.l(21, 17, t ? 25 : 21, 22, W[2]); s.l(18, 17, t ? 16 : 19, 22, W[2]);
    s.l(5, 12, 1, 6 + t, W[1]); s.l(5, 13, 0, 8 + t, W[2]); s.l(6, 11, 2, 5 + t, W[0]);
    s.d(13, 13, 9, 5, W[1]); s.d(12, 11, 7, 2.8, W[0]); s.d(13, 16, 7, 1.8, W[2]); s.d(19, 11, 5, 5, W[1]); s.l(8, 9, 16, 8, W[2]);
    s.d(24, 9, 4.6, 4, W[1]); s.r(27, 9, 4, 3, W[1]); s.r(30, 9, 1, 2, FARBE.umriss); s.r(26, 12, 4, 1, W[2]);
    s.l(21, 6, 20, 2, W[2]); s.l(22, 6, 21, 2, W[1]); s.l(25, 6, 25, 1, W[1]); s.l(26, 6, 26, 2, W[2]);
    s.r(25, 7, 2, 2, '#4fd0ff'); s.p(26, 8, '#103a5a'); s.p(28, 12, '#ffffff');
  } },
  schneeschleuder: { b: 32, h: 34, malen: function (s, t) {
    const W = FARBE.schnee, H = FARBE.holz;
    // Der Wurfarm hinter dem Rücken
    s.l(8, 24, t ? 3 : 6, t ? 9 : 6, H[1]); s.l(9, 24, t ? 4 : 7, t ? 9 : 6, H[2]); s.d(t ? 3 : 7, t ? 7 : 4, 3.6, 3.4, W[0]); s.d(t ? 4 : 8, t ? 8 : 5, 2, 1.8, W[2]);
    s.d(18, 26, 10, 7, W[1]); s.d(16, 23, 7, 4, W[0]); s.d(18, 31, 8, 1.8, W[2]); s.d(18, 15, 7, 6, W[1]); s.d(16, 13, 5, 3.4, W[0]);
    s.r(14, 13, 2, 3, FARBE.umriss); s.r(20, 13, 2, 3, FARBE.umriss); s.l(12, 10, 16, 12, '#5a6d92'); s.l(24, 10, 20, 12, '#5a6d92');
    s.r(18, 16, 7, 2, '#ff8a2b'); s.r(18, 17, 5, 1, '#d8661c'); s.r(15, 19, 6, 1, '#5a6d92');
    s.r(12, 20, 13, 2, '#7552c9'); s.r(21, 21, 3, 6, '#7552c9'); s.r(21, 26, 3, 1, '#a98af0'); s.p(18, 25, FARBE.umriss); s.p(18, 28, FARBE.umriss);
    s.l(27, 24, 31, 19, H[2]); s.l(30, 20, 31, 22, H[2]); s.r(12, 7, 12, 2, '#3d3263'); s.r(14, 2, 8, 5, '#5e4f8d'); s.r(14, 5, 8, 1, '#4fd0ff');
  } },
  frostdrache: { b: 78, h: 60, malen: function (s, t) {
    const E = ['#f0fbff', '#a8e0f8', '#5fb0e4', '#2f74b4', '#1d4a80'];
    // Flügel: auf und ab
    const fl = function (vz, hell) {
      const oy = t ? 6 : 20, x0 = 36;
      for (let i = 0; i < 22; i++) { const x = x0 + vz * (6 + i), hoch = oy + Math.abs(i - 9) * (t ? 0.5 : 0.35); s.r(x, hoch, 1, 28 - i * 0.7 - hoch + 8, i % 6 === 0 ? E[4] : hell); }
      s.l(x0 + vz * 6, 26, x0 + vz * 15, oy, E[4]); s.l(x0 + vz * 15, oy, x0 + vz * 27, oy + 7, E[4]); s.l(x0 + vz * 6, 27, x0 + vz * 15, oy + 1, E[3]);
    };
    fl(-1, E[3]); fl(1, E[2]);
    // Schwanz, Beine, Körper
    s.d(14, 46, 9, 4, E[2]); s.d(6, 42, 4, 4, E[2]); s.l(3, 40, 1, 34, E[1]); s.l(4, 40, 3, 34, E[2]); s.d(2, 33, 2.4, 2.4, E[0]);
    s.r(24, 48, 8, 9 - t, E[3]); s.r(41, 48, 8, 8 + t, E[3]); for (const x of [24, 27, 30, 41, 44, 47]) s.r(x, 56, 1, 2, '#ffffff');
    s.d(35, 40, 16, 13, E[2]); s.d(31, 34, 10, 6, E[1]); s.d(38, 44, 10, 8, E[0]); for (let i = 0; i < 4; i++) s.r(30, 39 + i * 3, 16, 1, E[1]);
    for (let i = 0; i < 5; i++) { const x = 20 + i * 5, y = 30 - i * 1.5; s.l(x, y + 4, x + 1, y, E[0]); s.l(x + 2, y + 4, x + 1, y, E[1]); }
    // Hals und Kopf
    s.d(50, 30, 7, 9, E[2]); s.d(53, 24, 6, 7, E[2]); s.d(51, 28, 4, 7, E[1]);
    s.d(58, 17, 9, 7.5, E[2]); s.d(56, 14, 6, 3.4, E[1]); s.d(68, 20, 7, 4.4, E[2]); s.d(67, 18, 5, 2, E[1]); s.r(62, 23, 12, 2, E[4]); s.p(65, 23, '#ffffff'); s.p(69, 23, '#ffffff'); s.p(72, 23, '#ffffff');
    s.r(73, 18, 1, 2, E[4]); s.r(59, 13, 5, 5, '#ffffff'); s.r(62, 14, 2, 4, '#ff8a2b'); s.l(57, 10, 65, 13, E[4]); s.l(57, 11, 65, 14, E[3]);
    s.l(52, 11, 45, 3, E[0]); s.l(53, 11, 46, 3, E[1]); s.l(56, 9, 51, 1, E[0]); s.l(57, 9, 52, 1, E[1]); s.d(51, 18, 2, 4, E[3]);
  } }
});
/* Die Eiskette, die den Drachen wild macht (liegt über seinem Bild) */
function kettenBild() {
  return bild('kette', 60, 30, function (s) {
    const L = ['#e6d8ff', '#a273f0', '#5e35a8'];
    for (let i = 0; i < 9; i++) {
      const x = 4 + i * 6, y = 14 + Math.sin(i / 8 * Math.PI) * 8;
      if (i % 2) { s.d(x, y, 4, 2.6, L[1]); s.d(x, y, 2.2, 1.1, L[2]); s.r(x - 2, y - 2, 3, 1, L[0]); } else { s.d(x, y, 2.4, 3.6, L[1]); s.d(x, y, 1, 2, L[2]); s.r(x - 1, y - 3, 1, 3, L[0]); }
    }
  });
}

/* ============================================================
   LEUTE
   ============================================================ */
Object.assign(LEUTE, {
  fenja: { rock: ['#4f9a5a', '#2f6a40'], haar: '#b8562a', hut: 'pilz' },
  tilda: { rock: ['#8a4a6a', '#5e2e48'], haar: '#d8d8e4', hut: 'lupe' },
  janko: { rock: ['#c23a3a', '#8a2430'], haar: '#6b4226', hut: 'fell', bart: '#8a5a34' },
  rentner: { rock: ['#5b469f', '#3a2c70'], haar: '#dbe4fb', hut: 'krone', bart: '#eef3ff' }
});
LEUTE_HUT.pilz = function (s) { s.d(11, 3, 9, 3.4, FARBE.pilz[1]); s.r(3, 4, 16, 1, FARBE.pilz[2]); s.p(6, 2, '#ffffff'); s.r(10, 1, 2, 1, '#ffffff'); s.p(15, 2, '#ffffff'); s.r(5, 8, 1, 5, '#b8562a'); s.r(16, 8, 1, 5, '#b8562a'); };
LEUTE_HUT.lupe = function (s) { s.d(11, 1, 4, 2, '#d8d8e4'); s.r(5, 5, 12, 1, FARBE.holz[3]); s.d(13, 8, 2.6, 2.6, FARBE.messing[1]); s.d(13, 8, 1.6, 1.6, '#c9f0ff'); s.p(13, 8, FARBE.umriss); s.r(7, 15, 3, 3, FARBE.messing[1]); s.p(8, 16, FARBE.messing[3]); };
LEUTE_HUT.fell = function (s) { s.r(4, 1, 14, 4, '#f4ece0'); s.r(5, 0, 12, 1, '#ffffff'); s.r(3, 4, 3, 5, '#e2d4c0'); s.r(16, 4, 3, 5, '#e2d4c0'); s.r(6, 12, 10, 2, '#f4ece0'); };
LEUTE_HUT.krone = function (s) {
  // Der Sturmfürst im Ruhestand: Krone schief, Schal, Stricknadeln
  s.r(7, 0, 9, 2, FARBE.gold[1]); s.p(7, -1, FARBE.gold[1]); s.p(11, -1, FARBE.gold[0]); s.p(15, -1, FARBE.gold[1]);
  s.r(5, 13, 12, 2, '#ff9ccf'); s.r(6, 17, 9, 4, '#ff9ccf'); for (let i = 0; i < 4; i++) s.p(7 + i * 2, 18, '#ffffff'); s.l(4, 15, 9, 19, FARBE.stahl[0]); s.l(17, 15, 12, 19, FARBE.stahl[0]);
};

/* ============================================================
   DINGE
   ============================================================ */
function maleZahnrad(s, x, y, r, F, dreh) {
  for (let i = 0; i < 8; i++) { const w = i / 8 * 6.283 + dreh; s.d(x + Math.cos(w) * r, y + Math.sin(w) * r, 1.7, 1.7, F[2]); }
  s.d(x, y, r, r, F[2]); s.d(x - 0.5, y - 0.5, r - 1.2, r - 1.2, F[1]); s.d(x - 1.5, y - 1.5, r * 0.4, r * 0.4, F[0]); s.d(x, y, r * 0.32, r * 0.32, F[3]);
}
Object.assign(DING_BILDER, {
  beere: { b: 14, h: 16, malen: function (s, t) {
    s.l(7, 5, 9, 1, FARBE.gruen[2]); s.d(10, 2, 2.6, 1.4, FARBE.gruen[1]);
    s.d(4.5, 9, 3, 3, '#ff7ab8'); s.d(9.5, 9.5, 3, 3, '#ff5c9a'); s.d(7, 12, 3, 3, '#ff9ccf'); s.p(4, 8, '#ffffff'); s.p(9, 8, '#ffffff'); s.p(6, 11, t % 2 ? '#ffffff' : '#ffe0f0');
  } },
  zahnrad: { b: 20, h: 20, malen: function (s, t) { maleZahnrad(s, 10, 10, 6.6, FARBE.messing, (t % 2) * 0.39); } },
  schraube: { b: 12, h: 16, malen: function (s, t) {
    const M = FARBE.gold;
    s.d(6, 4, 4.4, 2.8, M[1]); s.r(3, 3, 6, 1, M[t % 2 ? 0 : 3]); s.r(5, 6, 3, 8, M[1]); for (let i = 0; i < 3; i++) s.l(4, 8 + i * 2, 8, 7 + i * 2, M[2]); s.p(6, 14, M[2]);
  } },
  glut: { b: 20, h: 22, malen: function (s, t) {
    const K = FARBE.kupfer;
    s.d(10, 15, 8, 5, K[2]); s.d(9, 14, 6.6, 3.8, K[1]); s.r(2, 12, 16, 2, K[0]); s.r(6, 19, 8, 2, K[3]); s.r(1, 13, 2, 3, FARBE.stahl[2]); s.r(17, 13, 2, 3, FARBE.stahl[2]);
    s.d(10, 11, 6, 2, FARBE.glut[3]); s.d(7, 11, 2, 1.4, FARBE.glut[1]); s.d(12, 11, 2.4, 1.4, FARBE.glut[2]); maleFlamme(s, 10, 6, t * 2 + 1, 0.8);
  } },
  korb: { b: 30, h: 20, malen: function (s) {
    const H = FARBE.holz;
    s.d(15, 11, 13, 7.6, H[2]); s.d(15, 9.4, 12, 6, H[1]); s.d(15, 9, 9.6, 4.4, '#c43e5c'); s.d(13, 8, 6, 2, '#ec6f8c');
    for (let i = 0; i < 6; i++) { s.r(4 + i * 4, 13 + (i > 0 && i < 5 ? 1 : 0), 2, 3, H[0]); }
  } },
  /* Küken und Welpen, je zwei Schritte; sie schauen nach rechts */
  kueken: { b: 16, h: 17, malen: function (s, t) {
    const W = ['#ffffff', '#fff2b0', '#f8d860'], v = t % 2;
    s.r(5, 14, 1, 2 - v, '#ff8a2b'); s.r(9, 14, 1, 1 + v, '#ff8a2b');
    s.d(7, 10, 5.4, 4.6, W[1]); s.d(6, 9, 3.6, 2.6, W[0]); s.d(6, 11 - v, 3, 2, W[2]); s.d(10, 5.6, 3.8, 3.6, W[1]); s.d(9, 4.6, 2, 1.6, W[0]);
    s.r(11, 4, 1, 2, FARBE.umriss); s.r(14, 6, 2, 1, '#ff8a2b'); s.p(9, 1, W[2]); s.p(10, 0, W[2]); s.p(12, 7, '#ff9c8a');
  } },
  welpe: { b: 20, h: 17, malen: function (s, t) {
    const G = ['#ffffff', '#c4ccdc', '#7d8aa0', '#4f5a70'], v = t % 2;
    s.r(5, 12, 2, 4 - v, G[1]); s.r(8, 12, 2, 3 + v, G[0]); s.r(12, 12, 2, 4 - v, G[0]); s.l(4, 8, 1, 4 - v, G[2]); s.l(4, 9, 2, 4 - v, G[0]);
    s.d(8.5, 9.5, 5.4, 3.6, G[2]); s.d(9, 11.4, 4.6, 1.8, G[0]); s.d(14, 6.6, 3.8, 3.6, G[2]); s.d(15, 8, 3, 2.2, G[0]);
    s.l(11, 4, 11, 1, G[3]); s.l(12, 4, 12, 1, G[2]); s.l(16, 3, 17, 1, G[3]); s.r(14, 6, 1, 2, '#2f74b4'); s.r(18, 7, 1, 1, FARBE.umriss); s.p(17, 10, '#ff7a8c'); s.r(9, 7, 4, 1, '#e8394e');
  } },
  /* Der Falke vom Falkenruf */
  falke: { b: 28, h: 20, malen: function (s, t) {
    const B = ['#f3dcb0', '#b07a44', '#7a4c26', '#4a2c16'];
    if (t % 2) { s.l(13, 9, 5, 1, B[1]); s.l(14, 9, 6, 0, B[0]); s.l(12, 9, 3, 3, B[2]); s.l(15, 9, 21, 1, B[1]); s.l(16, 9, 23, 2, B[2]); s.d(10, 6, 3, 3, B[1]); s.d(18, 6, 3, 3, B[1]); }
    else { s.l(13, 10, 4, 14, B[1]); s.l(13, 11, 6, 16, B[2]); s.d(9, 12, 4, 2, B[1]); s.l(15, 10, 21, 14, B[1]); s.d(18, 12, 3, 2, B[2]); }
    s.d(14, 10, 5, 3, B[1]); s.d(15, 11, 4, 1.8, B[0]); s.l(9, 10, 4, 9, B[2]); s.l(9, 11, 4, 11, B[3]); s.d(20, 9, 3, 2.8, B[2]); s.r(21, 8, 1, 1, '#ffe45c'); s.r(23, 9, 2, 2, FARBE.gold[1]); s.d(20, 10, 1.4, 1, B[0]);
  } },
  /* Der Blitzturm vom Funkentüftler */
  turm: { b: 20, h: 30, malen: function (s, t) {
    const K = FARBE.kupfer;
    s.l(6, 28, 9, 18, FARBE.holz[1]); s.l(14, 28, 11, 18, FARBE.holz[1]); s.r(6, 23, 8, 1, FARBE.holz[2]);
    s.r(6, 13, 8, 6, K[1]); s.r(6, 13, 8, 1, K[0]); s.r(6, 18, 8, 1, K[3]); maleZahnrad(s, 10, 16, 2.2, FARBE.messing, t * 0.4);
    s.r(9, 6, 2, 7, FARBE.stahl[1]); for (const y of [8, 11]) s.r(7, y, 6, 1, K[0]);
    s.d(10, 4, 3.4, 3.4, t % 2 ? '#fff27a' : '#ffc845'); s.d(9, 3, 1.4, 1.4, '#ffffff');
  } }
});

/* Flüsterblume: zu = Knospe, offen = singt */
function blumenBild(an) {
  return bild('blume/' + an, 24, 26, function (s) {
    s.l(12, 12, 12, 23, FARBE.gruen[2]); s.l(13, 12, 13, 23, FARBE.gruen[3]); s.d(8, 20, 4, 1.8, FARBE.gruen[1]); s.d(17, 18, 4, 1.8, FARBE.gruen[1]); s.r(7, 23, 11, 2, FARBE.gruen[3]);
    if (an) { for (let i = 0; i < 7; i++) { const w = i / 7 * 6.283; s.d(12.5 + Math.cos(w) * 6, 9 + Math.sin(w) * 5.4, 3.2, 2.8, i % 2 ? '#ff9ae6' : '#ffc4f0'); } s.d(12.5, 9, 4.4, 4, '#fff3b0'); }
    else { s.d(12.5, 8, 5, 6.4, '#b06ad0'); s.d(11, 7, 2.4, 4.4, '#d79af0'); s.d(12.5, 12, 4.4, 2.4, FARBE.gruen[1]); }
  });
}
/* Ein Spiegel auf einem Drehfuß. stand 0 = / und 1 = \ */
function spiegelBild(stand) {
  return bild('spiegel/' + stand, 24, 26, function (s) {
    const M = FARBE.messing;
    s.d(12, 21, 8, 3.4, M[2]); s.d(12, 20, 7, 2.6, M[1]); s.d(12, 20, 2.4, 1.2, M[3]); s.r(11, 15, 2, 5, M[2]);
    for (let i = 0; i <= 14; i++) { const x = stand ? 5 + i : 19 - i, y = 3 + i * 0.8; s.r(x - 1, y - 2, 3, 5, M[2]); }
    for (let i = 1; i <= 13; i++) { const x = stand ? 5 + i : 19 - i, y = 3 + i * 0.8; s.r(x, y - 1, 1, 3, i % 5 < 2 ? '#ffffff' : '#bfeaff'); }
  });
}
/* Die Linse, aus der der Sonnenstrahl kommt */
function strahlerBild(t) {
  return bild('strahler/' + t, 24, 28, function (s) {
    const M = FARBE.messing;
    s.r(8, 18, 8, 7, M[2]); s.r(6, 24, 12, 2, M[3]); s.d(12, 11, 9, 9, M[2]); s.d(12, 11, 7.4, 7.4, M[1]); s.d(12, 11, 5.4, 5.4, t % 2 ? '#fff27a' : '#ffe45c'); s.d(11, 10, 2.6, 2.6, '#ffffff');
    for (let i = 0; i < 4; i++) { const w = i * Math.PI / 2 + 0.785; s.r(11 + Math.cos(w) * 8, 10 + Math.sin(w) * 8, 2, 2, M[0]); }
  });
}
/* Ein Kristallauge: zu, bis Licht darauf fällt */
function augeBild(an) {
  return bild('auge/' + an, 24, 26, function (s) {
    const S = FARBE.stein;
    s.r(7, 17, 10, 6, S[2]); s.r(5, 22, 14, 2, S[3]); s.d(12, 11, 10, 7.4, S[1]); s.d(12, 10, 8.6, 6, S[2]);
    if (an) { s.d(12, 11, 7.6, 4.8, '#ffffff'); s.d(12, 11, 3.8, 4.2, '#ffc845'); s.d(12, 11, 1.6, 2.6, FARBE.umriss); s.p(11, 9, '#ffffff'); }
    else { s.d(12, 11, 7.6, 4.6, '#5a5478'); s.r(5, 11, 14, 1, FARBE.umriss); for (const x of [6, 10, 14, 17]) s.r(x, 12, 1, 2, FARBE.umriss); }
  });
}

/* ============================================================
   LIFTE UND ANDERES GROSSES
   ============================================================ */
LIFTE.pilz = { b: 34, h: 26, malen: function (s, t) {
  const v = [0, 1, 2, 1][t], K = FARBE.pilz;
  s.r(12, 14, 10, 9, '#ead2ac'); s.r(12, 14, 3, 9, '#fff4dc'); s.d(17, 24, 9, 1.6, '#c0a078');
  s.d(17, 11 + v, 16, 7 - v * 0.6, K[1]); s.d(17, 14 + v, 15, 3, K[2]); s.d(17, 9 + v, 11, 3, K[0]); s.d(17, 9 + v, 6, 1.6, '#ffd8cc');
  for (const [x, y] of [[4, 10], [29, 10], [9, 14], [24, 14]]) s.d(x, y + v, 1.8, 1.2, '#ffffff');
} };
LIFTE.rohr = { b: 30, h: 34, malen: function (s, t) {
  const K = FARBE.kupfer, M = FARBE.messing;
  s.d(15, 28, 13, 4.4, K[3]); s.d(15, 27, 12, 4, K[1]); s.d(15, 27, 9, 2.8, '#2a1a1e');
  s.r(4, 4, 3, 23, K[1]); s.r(4, 4, 1, 23, K[0]); s.r(23, 4, 3, 23, K[2]); s.d(15, 5, 12, 4, K[1]); s.d(15, 4, 10, 2.6, K[0]);
  for (const y of [10, 19]) { s.r(3, y, 5, 2, M[1]); s.r(22, y, 5, 2, M[1]); }
  for (let i = 0; i < 3; i++) { const y = 24 - ((i * 6 + t * 4) % 18); s.r(11 + i * 3, y, 2, 3, '#ffffff'); }
} };
HERZEN.nest = { b: 46, h: 34, schein: '180,255,210', malen: function (s, t) {
  const H = FARBE.holz, W = FARBE.wolke;
  s.d(23, 26, 20, 7, H[3]); s.d(23, 24, 21, 7.4, H[1]); s.d(23, 22, 17, 5, H[3]);
  for (let i = 0; i < 18; i++) { const w = i / 18 * 6.283; s.l(23 + Math.cos(w) * 20, 24 + Math.sin(w) * 7, 23 + Math.cos(w + 0.5) * 17, 23 + Math.sin(w + 0.5) * 5, i % 2 ? H[0] : H[2]); }
  s.d(23, 20, 15, 4.4, W[1]); s.d(18, 18, 7, 3, W[0]); s.d(29, 19, 7, 3, W[0]);
  // Drei Eierschalen warten auf ihre Küken
  for (const [x, y, f] of [[14, 15, '#ffe8c0'], [23, 13, '#d8f4ff'], [32, 15, '#ffdcec']]) { const v = t === (x > 30 ? 3 : x > 20 ? 1 : 2) ? 1 : 0; s.d(x, y - v, 4, 4.4, f); s.d(x - 1, y - 1 - v, 1.6, 2, '#ffffff'); s.p(x + 2, y + 1 - v, '#c09868'); s.p(x, y + 3 - v, '#c09868'); }
} };
HERZEN.uhr = { b: 40, h: 58, schein: '255,225,140', malen: function (s, t) {
  const M = FARBE.messing, H = FARBE.holz;
  s.r(5, 50, 30, 6, H[3]); s.r(7, 26, 26, 25, H[1]); s.r(7, 26, 4, 25, H[0]); s.r(29, 26, 4, 25, H[2]); s.r(12, 30, 16, 18, '#3a2418');
  // Pendel
  const px = 20 + [-4, 0, 4, 0][t]; s.l(20, 30, px, 41, M[0]); s.d(px, 42, 3.4, 3.4, M[1]); s.p(px - 1, 41, '#ffffff');
  s.d(20, 16, 16, 15, M[2]); s.d(20, 16, 14.4, 13.4, M[1]); s.d(20, 16, 12, 11.2, '#fff8e4');
  for (let i = 0; i < 12; i++) { const w = i / 12 * 6.283; s.r(19.5 + Math.cos(w) * 10, 15.5 + Math.sin(w) * 9.2, 1, i % 3 ? 1 : 2, H[3]); }
  s.l(20, 16, 20 + Math.round(Math.sin(t * 1.57) * 7), 16 - Math.round(Math.cos(t * 1.57) * 7), H[3]); s.l(20, 16, 25, 13, '#c22c2c'); s.d(20, 16, 1.4, 1.4, M[2]);
  s.r(12, 0, 3, 4, M[1]); s.r(25, 0, 3, 4, M[1]); s.d(13.5, 1.6, 3.4, 2, M[0]); s.d(26.5, 1.6, 3.4, 2, M[0]);
} };
