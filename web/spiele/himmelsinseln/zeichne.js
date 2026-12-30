/* ============================================================
   HIMMELSINSELN — die Welt auf die Leinwand malen.

   neueSzene(level)              alles Unbewegliche einmal vorbereiten
   maleSzene(st, szene, ansicht, ich, dt)     ein Bild
   effektFuer(szene, ereignis, ansicht, ich)  Zahlen, Funken, Ringe
   weltPunkt(szene, px, py)      Leinwand-Punkt → Feld in der Welt

   Die Leinwand ist 960 × 600 Punkte groß, ein Feld 48 × 48 — man sieht
   also 20 × 12,5 Felder rund um den eigenen Helden.
   ============================================================ */

const BREITE = 960, HOEHE = 600;
const MINI = 3;                         // Punkte pro Feld auf der kleinen Karte
const SICHTWEITE = 8;                   // so weit deckt man die kleine Karte auf
const SCHRIFT = 'system-ui, "Segoe UI", sans-serif';

const WESEN_HOCH = {};                  // wie hoch sitzt der Lebensbalken?

function neueSzene(level) {
  const karte = HIMMEL.baueSperren(HIMMEL.leseLevel(level));
  karte.standard = level.boden;
  const look = level.look;
  const szene = {
    level: level, karte: karte, look: look, boden: baueBoden(karte, look),
    objektNach: {}, fest: [], flach: [], kamera: null, zeit: 0,
    entdeckt: new Uint8Array(karte.breite * karte.hoehe), entdeckeAb: 0,
    mini: neueLeinwand(karte.breite, karte.hoehe),
    dunkel: level.dunkel ? neueLeinwand(BREITE / 3, HOEHE / 3) : null,
    teilchen: [], zahlen: [], ringe: [], blitze: [], blasen: {}, pings: [], blinkt: {}, warnt: {}, hoehe: {},
    wackeln: 0, rot: 0, verlauf: null, zeiger: null
  };
  for (const o of karte.objekte) szene.objektNach[o.id] = o;
  // Bäume, Felsen und Kristalle stehen aufrecht: sie werden mit den Helden zusammen sortiert
  for (let y = 0; y < karte.hoehe; y++) for (let x = 0; x < karte.breite; x++) {
    const f = karte.boden[y][x], nr = feldZufall(x, y, 77) > 0.5 ? 1 : 0;
    let b = null;
    if (f === 'T') b = baumBild(look, nr);
    else if (f === '#' && LANDSCHAFT[look].felsSteht) b = felsBild(nr);
    else if (f === '^') b = kristallFelsBild(look, nr);
    if (b) szene.fest.push({ x: x + 0.5 + (feldZufall(x, y, 78) - 0.5) * 0.25, y: y + 0.92, bild: b });
  }
  // Brückenfelder merken sich, wo ihr Geländer hinkommt
  for (const o of karte.objekte) {
    if (o.art !== 'tor' || o.daten.look !== 'bruecke') continue;
    const da = {};
    for (const z of o.zellen) da[z[0] + '/' + z[1]] = true;
    const xs = o.zellen.map(function (z) { return z[0]; }), ys = o.zellen.map(function (z) { return z[1]; });
    const quer = brueckeQuer(karte, xs, ys);
    o.felder = o.zellen.map(function (z) {
      return quer ? { x: z[0], y: z[1], bild: brueckenBild('quer', !da[z[0] + '/' + (z[1] - 1)], !da[z[0] + '/' + (z[1] + 1)]) }
                  : { x: z[0], y: z[1], bild: brueckenBild('hoch', !da[(z[0] - 1) + '/' + z[1]], !da[(z[0] + 1) + '/' + z[1]]) };
    });
    o.ausgefahren = 0;
  }
  return szene;
}

/* Führt die Brücke von links nach rechts? Dort, wo Land anschließt */
function brueckeQuer(karte, xs, ys) {
  const x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
  let seite = 0, oben = 0;
  const land = function (x, y) { const r = karte.boden[y]; return r && r[x] && r[x] !== ' ' ? 1 : 0; };
  for (let y = y0; y <= y1; y++) seite += land(x0 - 1, y) + land(x1 + 1, y);
  for (let x = x0; x <= x1; x++) oben += land(x, y0 - 1) + land(x, y1 + 1);
  return seite >= oben;
}

/* Welche Tore sind offen? (für die Wegsuche mit den Tasten und die Bilder) */
function gleicheToreAb(szene, ansicht) {
  for (const o of szene.karte.objekte) {
    if (o.art !== 'tor') continue;
    const offen = !!ansicht.o[o.id];
    if (o.offen === offen) continue;
    if (o.offen === undefined) o.ausgefahren = offen ? 1 : 0;
    o.offen = offen;
    HIMMEL.setzeTor(szene.karte, o, offen);
    for (const z of o.zellen) if (szene.entdeckt[z[1] * szene.karte.breite + z[0]]) maleMiniFeld(szene, z[0], z[1]);
  }
}

/* ---------- Umrechnen ---------- */
function bildX(szene, x) { return Math.round(x * FELD - szene.kamera.x); }
function bildY(szene, y) { return Math.round(y * FELD - szene.kamera.y); }
function weltPunkt(szene, px, py) {
  if (!szene.kamera) return null;
  return { x: (px + szene.kamera.x) / FELD, y: (py + szene.kamera.y) / FELD };
}
function miniKasten(szene) {
  return { x: BREITE - szene.karte.breite * MINI - 14, y: 14, b: szene.karte.breite * MINI, h: szene.karte.hoehe * MINI };
}
function miniPunkt(szene, px, py) {
  const k = miniKasten(szene);
  if (px < k.x || py < k.y || px > k.x + k.b || py > k.y + k.h) return null;
  return { x: (px - k.x) / MINI, y: (py - k.y) / MINI };
}

function fuehreKamera(szene, held, dt) {
  const K = szene.karte, rand = 1.5 * FELD;
  const zx = Math.max(-rand, Math.min(K.breite * FELD - BREITE + rand, held.x * FELD - BREITE / 2));
  const zy = Math.max(-rand, Math.min(K.hoehe * FELD - HOEHE + rand, held.y * FELD - HOEHE / 2 - 10));
  if (!szene.kamera || Math.hypot(zx - szene.kamera.gx, zy - szene.kamera.gy) > 700) szene.kamera = { gx: zx, gy: zy };
  const anteil = 1 - Math.exp(-9 * dt);
  szene.kamera.gx += (zx - szene.kamera.gx) * anteil;
  szene.kamera.gy += (zy - szene.kamera.gy) * anteil;
  const w = szene.wackeln;
  szene.kamera.x = Math.round(szene.kamera.gx + (w ? (Math.random() - 0.5) * w * 16 : 0));
  szene.kamera.y = Math.round(szene.kamera.gy + (w ? (Math.random() - 0.5) * w * 16 : 0));
}

/* ============================================================
   EIN BILD
   ============================================================ */
function maleSzene(st, szene, ansicht, ich, dt) {
  szene.zeit += dt;
  const t = szene.zeit;
  const ichHeld = ansicht.helden.find(function (h) { return h.id === ich; }) || ansicht.helden[0];
  szene.wackeln = Math.max(0, szene.wackeln - dt * 2.5);
  szene.rot = Math.max(0, szene.rot - dt * 2);
  gleicheToreAb(szene, ansicht);
  fuehreKamera(szene, ichHeld, dt);
  entdecke(szene, ansicht);

  st.imageSmoothingEnabled = false;
  maleHimmel(st, szene, t);
  const kx = szene.kamera.x, ky = szene.kamera.y;
  st.drawImage(szene.boden, -kx, -ky, szene.boden.width * PIXEL, szene.boden.height * PIXEL);
  maleWasserGlitzer(st, szene, t);

  // Was flach am Boden liegt
  for (const o of szene.karte.objekte) maleFlach(st, szene, ansicht, o, t, dt);
  for (const z of ansicht.zonen) maleZone(st, szene, z, t);
  for (const w of ansicht.wesen) if (w.tut && w.tut[0] === 'zielt') maleZiellinie(st, szene, w, t);
  if (szene.level.kaelte) maleWaerme(st, szene, ansicht, t);
  maleStrahlen(st, szene, ansicht, t);
  maleRinge(st, szene, dt, true);

  // Alles Stehende, von hinten nach vorn
  const oben = ky / FELD - 1, unten = (ky + HOEHE) / FELD + 2.5, links = kx / FELD - 2, rechts = (kx + BREITE) / FELD + 2;
  const sicht = function (d) { return d.y > oben && d.y < unten && d.x > links && d.x < rechts; };
  const stehend = [];
  for (const f of szene.fest) if (sicht(f)) stehend.push({ y: f.y, art: 'fest', d: f });
  for (const o of szene.karte.objekte) {
    if (o.art === 'tragbar') { const s = ansicht.o[o.id]; if (s && !s[2] && sicht({ x: s[0], y: s[1] })) stehend.push({ y: s[1] + 0.3, art: 'ding', d: o }); }
    else if (o.art === 'folger') { const s = ansicht.o[o.id]; if (s && sicht({ x: s[0], y: s[1] })) stehend.push({ y: s[1] + 0.2, art: 'folger', d: o }); }
    else if (o.art === 'tor') { if (o.daten.look !== 'bruecke') for (const z of o.zellen) stehend.push({ y: z[1] + 0.95, art: 'tor', d: o, z: z }); }
    else if (sicht(o)) stehend.push({ y: o.y + 0.3, art: 'ding', d: o });
  }
  for (const b of ansicht.beute) stehend.push({ y: b.y, art: 'beute', d: b });
  for (const w of ansicht.wesen) if (sicht(w)) stehend.push({ y: w.y + 0.3, art: 'wesen', d: w });
  for (const b of ansicht.begleiter || []) if (sicht(b)) stehend.push({ y: b.y + (b.art === 'falke' ? 0.9 : 0.3), art: 'begleiter', d: b });
  for (const h of ansicht.helden) if (h.da) stehend.push({ y: h.y + 0.3, art: 'held', d: h });
  stehend.sort(function (a, b) { return a.y - b.y; });
  for (const s of stehend) {
    if (s.art === 'fest') stelle(st, szene, s.d.bild, s.d.x, s.d.y);
    else if (s.art === 'ding') maleDing(st, szene, ansicht, s.d, t);
    else if (s.art === 'tor') maleTor(st, szene, s.d, s.z, dt);
    else if (s.art === 'beute') maleBeute(st, szene, s.d, t);
    else if (s.art === 'wesen') maleWesen(st, szene, s.d, t, dt);
    else if (s.art === 'begleiter') maleBegleiter(st, szene, ansicht, s.d, t);
    else if (s.art === 'folger') maleFolger(st, szene, ansicht, s.d, t);
    else maleHeldBild(st, szene, ansicht, s.d, s.d.id === ich, t);
  }

  for (const s of ansicht.schuesse) maleSchuss(st, szene, s, t);
  maleTeilchen(st, szene, dt);
  maleBlitze(st, szene, dt);
  maleRinge(st, szene, dt, false);

  if (szene.dunkel) maleDunkelheit(st, szene, ansicht, t);
  else if (WETTER[szene.look]) WETTER[szene.look](st, szene, t);
  if (ichHeld.warm !== undefined && ichHeld.warm < 0.45) maleFrostrand(st, 1 - ichHeld.warm / 0.45);

  for (const w of ansicht.wesen) maleWesenZeichen(st, szene, w, t);
  for (const h of ansicht.helden) if (h.da) maleHeldZeichen(st, szene, ansicht, h, h.id === ich, t);
  maleObjektZeichen(st, szene, ansicht, t);
  maleZeiger(st, szene, ansicht, ichHeld, t);
  maleZahlen(st, szene, dt);
  malePings(st, szene, ansicht, t, dt);
  maleWegweiser(st, szene, ansicht, ichHeld, t);

  if (szene.rot > 0) {
    const g = st.createRadialGradient(BREITE / 2, HOEHE / 2, 240, BREITE / 2, HOEHE / 2, 580);
    g.addColorStop(0, 'rgba(255,60,80,0)'); g.addColorStop(1, 'rgba(255,60,80,' + (0.5 * szene.rot).toFixed(2) + ')');
    st.fillStyle = g; st.fillRect(0, 0, BREITE, HOEHE);
  }
  maleMini(st, szene, ansicht, ich, t);
}

/* Ein Bild aufstellen: (x, y) ist, wo die Füße stehen */
function stelle(st, szene, b, x, y, gespiegelt, hoch) {
  const px = bildX(szene, x), py = bildY(szene, y) - (hoch || 0), bb = b.width * PIXEL, bh = b.height * PIXEL;
  if (px + bb < 0 || px - bb > BREITE || py < -20 || py - bh > HOEHE) return;
  if (gespiegelt) {
    st.save(); st.translate(px, 0); st.scale(-1, 1);
    st.drawImage(b, -Math.round(bb / 2), py - bh, bb, bh);
    st.restore();
  } else {
    st.drawImage(b, px - Math.round(bb / 2), py - bh, bb, bh);
  }
}
function schatten(st, szene, x, y, b) {
  st.fillStyle = 'rgba(16,14,40,.28)';
  st.beginPath(); st.ellipse(bildX(szene, x), bildY(szene, y) + 1, b, b * 0.38, 0, 0, 7); st.fill();
}
/* Dasselbe Bild, aber eingefärbt (vereist, getroffen …) */
function gefaerbt(b, name, farbe) {
  if (BILD_LAGER[name]) return BILD_LAGER[name];
  const c = neueLeinwand(b.width, b.height), s = c.getContext('2d');
  s.drawImage(b, 0, 0); s.globalCompositeOperation = 'source-atop'; s.fillStyle = farbe; s.fillRect(0, 0, b.width, b.height);
  BILD_LAGER[name] = c;
  return c;
}
function schreibe(st, text, x, y, groesse, farbe, dick) {
  st.font = (dick || 'bold') + ' ' + groesse + 'px ' + SCHRIFT;
  st.textAlign = 'center'; st.textBaseline = 'middle'; st.lineJoin = 'round';
  st.lineWidth = Math.max(3, groesse / 4.5); st.strokeStyle = 'rgba(14,12,34,.85)';
  st.strokeText(text, x, y); st.fillStyle = farbe; st.fillText(text, x, y);
}

/* ============================================================
   HIMMEL UND WETTER
   ============================================================ */
function wolkenBild(look) {
  return bild('wolke/' + look, 70, 26, function (s) {
    const W = LANDSCHAFT[look].wolke, H1 = toene(W, W === '#ffffff' || W > '#e' ? -0.08 : 0.12);
    s.d(18, 17, 16, 7, H1); s.d(34, 12, 17, 10, W); s.d(52, 17, 15, 7, H1); s.d(36, 18, 28, 6, W);
  }, true);
}
function maleHimmel(st, szene, t) {
  if (!szene.verlauf) {
    const F = LANDSCHAFT[szene.look].himmel;
    szene.verlauf = st.createLinearGradient(0, 0, 0, HOEHE);
    szene.verlauf.addColorStop(0, F[0]); szene.verlauf.addColorStop(0.6, F[1]); szene.verlauf.addColorStop(1, F[2]);
  }
  st.fillStyle = szene.verlauf;
  st.fillRect(0, 0, BREITE, HOEHE);
  if (LANDSCHAFT[szene.look].innen) return;
  const b = wolkenBild(szene.look);
  for (let i = 0; i < 11; i++) {
    const tiefe = 0.25 + (i % 4) * 0.13, gross = 2 + (i % 3) * 1.5;
    const breite = BREITE + 500, x = ((feldZufall(i, 1, 1) * breite + t * (6 + i % 5 * 3) - szene.kamera.x * tiefe) % breite + breite) % breite - 250;
    const hoch = HOEHE + 240, y = ((feldZufall(i, 2, 1) * hoch - szene.kamera.y * tiefe) % hoch + hoch) % hoch - 120;
    st.globalAlpha = 0.35 + tiefe * 0.7;
    st.drawImage(b, Math.round(x), Math.round(y), b.width * gross, b.height * gross);
  }
  st.globalAlpha = 1;
}
function maleRegen(st, szene, t) {
  st.strokeStyle = 'rgba(200,215,255,.22)'; st.lineWidth = 2;
  st.beginPath();
  for (let i = 0; i < 60; i++) {
    const x = (feldZufall(i, 5, 1) * 1100 - t * 160 + 9000 * 11) % 1100 - 70, y = (feldZufall(i, 6, 1) * 700 + t * 620) % 700 - 50;
    st.moveTo(x, y); st.lineTo(x - 5, y + 20);
  }
  st.stroke();
  // Ab und zu wetterleuchtet es ganz sanft — kein Flackern
  const w = t % 13;
  if (w < 0.7) { st.fillStyle = 'rgba(220,225,255,' + (0.14 * Math.sin(w / 0.7 * Math.PI)).toFixed(3) + ')'; st.fillRect(0, 0, BREITE, HOEHE); }
}
/* Pilzwald: leuchtende Sporen schweben nach oben */
function maleSporen(st, szene, t) {
  for (let i = 0; i < 34; i++) {
    const tiefe = 0.5 + (i % 3) * 0.3, B = BREITE + 80, Ho = HOEHE + 80;
    const x = (((feldZufall(i, 7, 1) * B + Math.sin(t * 0.6 + i) * 26 - szene.kamera.x * tiefe) % B) + B) % B - 40, y = (((feldZufall(i, 8, 1) * Ho - t * (9 + i % 4 * 5) - szene.kamera.y * tiefe) % Ho) + Ho) % Ho - 40;
    st.globalAlpha = 0.35 + 0.35 * Math.sin(t * 2 + i * 1.7);
    st.fillStyle = ['#b0fff0', '#ffd8f4', '#fff3b0'][i % 3];
    const g = i % 5 === 0 ? 6 : 3; st.fillRect(Math.round(x), Math.round(y), g, g);
  }
  st.globalAlpha = 1;
}
/* Frostgipfel: dicke Flocken im Wind */
function maleSchnee(st, szene, t) {
  st.fillStyle = '#ffffff';
  for (let i = 0; i < 80; i++) {
    const tiefe = 0.6 + (i % 3) * 0.3, B = BREITE + 60, Ho = HOEHE + 60;
    const x = (((feldZufall(i, 9, 1) * B - t * (50 + i % 5 * 18) + Math.sin(t + i) * 14 - szene.kamera.x * tiefe) % B) + B) % B - 30, y = (((feldZufall(i, 10, 1) * Ho + t * (60 + i % 4 * 25) - szene.kamera.y * tiefe) % Ho) + Ho) % Ho - 30;
    st.globalAlpha = 0.45 + tiefe * 0.35;
    const g = 3 + (i % 3) * 1.5; st.fillRect(Math.round(x), Math.round(y), g, g);
  }
  st.globalAlpha = 1;
}
/* Uhrwerkstadt: aus den Rohren steigt Dampf */
function maleDampf(st, szene, t) {
  for (let i = 0; i < 9; i++) {
    const p = (t * 0.16 + feldZufall(i, 11, 1)) % 1, B = szene.karte.breite * FELD;
    const x = feldZufall(i, 12, 1) * B - szene.kamera.x, y = feldZufall(i, 13, 1) * szene.karte.hoehe * FELD - szene.kamera.y - p * 120;
    if (x < -60 || x > BREITE + 60 || y < -60 || y > HOEHE + 60) continue;
    st.fillStyle = 'rgba(255,250,238,' + (0.3 * Math.sin(p * Math.PI)).toFixed(3) + ')';
    st.beginPath(); st.arc(x + Math.sin(t + i) * 10, y, 16 + p * 26, 0, 7); st.arc(x + 18, y - 12, 12 + p * 18, 0, 7); st.fill();
  }
}
const WETTER = { feste: maleRegen, dschungel: maleSporen, eis: maleSchnee, uhrwerk: maleDampf };

/* Wer friert, sieht Eisblumen am Bildrand (0 … 1) */
function maleFrostrand(st, stark) {
  const g = st.createRadialGradient(BREITE / 2, HOEHE / 2, 260, BREITE / 2, HOEHE / 2, 590);
  g.addColorStop(0, 'rgba(210,240,255,0)'); g.addColorStop(1, 'rgba(210,240,255,' + (0.75 * Math.min(1, stark)).toFixed(2) + ')');
  st.fillStyle = g; st.fillRect(0, 0, BREITE, HOEHE);
}
/* Wo es warm ist, sieht man einen sanften Kreis am Boden */
function maleWaerme(st, szene, ansicht, t) {
  for (const o of szene.karte.objekte) {
    const s = ansicht.o[o.id], glut = o.art === 'tragbar' && o.daten.licht;
    if (!(glut && s) && o.art !== 'lager' && !(o.art === 'feuer' && s) && o.art !== 'lampe') continue;
    const x = bildX(szene, glut ? s[0] : o.x), y = bildY(szene, glut ? s[1] : o.y), r = (o.daten.licht || HIMMEL.LAMPEN_LICHT) * FELD;
    if (x < -r || y < -r || x > BREITE + r || y > HOEHE + r) continue;
    st.fillStyle = 'rgba(255,170,80,.13)'; st.strokeStyle = 'rgba(255,150,60,' + (0.4 + 0.12 * Math.sin(t * 3)).toFixed(2) + ')'; st.lineWidth = 3;
    st.beginPath(); st.ellipse(x, y, r, r, 0, 0, 7); st.fill(); st.setLineDash([12, 12]); st.stroke(); st.setLineDash([]);
  }
}
/* Sonnenstrahlen — mit derselben Rechnung wie in den Regeln */
function maleStrahlen(st, szene, ansicht, t) {
  for (const o of szene.karte.objekte) {
    if (o.art !== 'strahler') continue;
    const S = HIMMEL.verfolgeStrahl(szene.karte, o, szene.karte.objekte, function (id) { return ansicht.o[id] || 0; });
    st.lineCap = 'round'; st.lineJoin = 'round';
    for (const [breit, farbe] of [[22, 'rgba(255,226,110,.28)'], [11, 'rgba(255,236,150,' + (0.6 + 0.12 * Math.sin(t * 5)).toFixed(2) + ')'], [4, 'rgba(255,255,240,.95)']]) {
      st.strokeStyle = farbe; st.lineWidth = breit; st.beginPath();
      S.punkte.forEach(function (p, i) { const x = bildX(szene, p[0]), y = bildY(szene, p[1]) - 14; if (i) st.lineTo(x, y); else st.moveTo(x, y); });
      st.stroke();
    }
    st.lineCap = 'butt';
    const p = S.punkte[S.punkte.length - 1];
    if (!S.trifft.length && Math.random() < 0.3) funke(szene, p[0], p[1] - 0.3, '#fff3b0', 0.5);
  }
}
function maleWasserGlitzer(st, szene, t) {
  const K = szene.karte, x0 = Math.max(0, Math.floor(szene.kamera.x / FELD)), y0 = Math.max(0, Math.floor(szene.kamera.y / FELD));
  st.fillStyle = LANDSCHAFT[szene.look].wasser[2];
  for (let y = y0; y < Math.min(K.hoehe, y0 + 14); y++) for (let x = x0; x < Math.min(K.breite, x0 + 22); x++) {
    if (K.boden[y][x] !== '~') continue;
    const p = (t * 0.5 + feldZufall(x, y, 3)) % 1, b = Math.round(Math.sin(p * Math.PI) * 5) * PIXEL;
    if (b > 0) st.fillRect(bildX(szene, x + 0.2 + feldZufall(x, y, 4) * 0.4), bildY(szene, y + 0.3 + feldZufall(x, y, 5) * 0.4), b, PIXEL);
  }
}

/* ============================================================
   AM BODEN
   ============================================================ */
function maleFlach(st, szene, ansicht, o, t, dt) {
  const an = !!ansicht.o[o.id];
  if (o.art === 'tor' && o.daten.look === 'bruecke') {
    o.ausgefahren += Math.max(-dt * 1.6, Math.min(dt * 1.6, (an ? 1 : 0) - o.ausgefahren));
    o.felder.forEach(function (f, i) {
      const x = bildX(szene, f.x), y = bildY(szene, f.y);
      if (x < -60 || y < -60 || x > BREITE + 10 || y > HOEHE + 10) return;
      const p = Math.max(0, Math.min(1, o.ausgefahren * (1 + o.felder.length * 0.08) - i * 0.08));
      if (p <= 0) {        // nur zwei Seile: hier kommt mal eine Brücke hin
        st.fillStyle = 'rgba(255,255,255,.28)';
        st.fillRect(x + 20, y + 20, 8, 8);
        return;
      }
      st.globalAlpha = p;
      st.drawImage(f.bild, x, y - 9 + Math.round((1 - p) * 40), 48, 60);
      st.globalAlpha = 1;
    });
    return;
  }
  const s = function (b) {
    const x = bildX(szene, o.x), y = bildY(szene, o.y);
    if (x < -90 || y < -90 || x > BREITE + 90 || y > HOEHE + 90) return;
    st.drawImage(b, x - Math.round(b.width * 1.5), y - Math.round(b.height * 1.5), b.width * 3, b.height * 3);
  };
  if (o.art === 'platte') s(plattenBild(an));
  else if (o.art === 'lift') { if (!LIFTE[o.daten.look]) s(liftBild(an, Math.floor(t * 8) % 8)); }
  else if (o.art === 'gebiet' && o.daten.look) s(dingBild(o.daten.look, 0));
  else if (o.art === 'quelle') { if (ansicht.v) s(dingBild('quelle', Math.floor(t * 6) % 4)); }
}

const ZONEN_FARBE = { hagel: ['255,80,90', '255,190,190'], stoss: ['255,120,50', '255,210,150'], blitz: ['255,220,80', '255,250,200'],
                       knall: ['255,90,60', '255,220,120'], frost: ['110,180,255', '255,130,150'], kapsel: ['120,220,140', '220,255,220'] };
function maleZone(st, szene, z, t) {
  const x = bildX(szene, z.x), y = bildY(szene, z.y), r = z.r * FELD;
  if (z.art === 'eis') {
    st.fillStyle = 'rgba(150,215,255,.28)';
    st.beginPath(); st.ellipse(x, y, r, r * 0.86, 0, 0, 7); st.fill();
    st.fillStyle = 'rgba(240,250,255,.8)';
    for (let i = 0; i < 16; i++) {
      const w = i * 2.4 + t * (0.6 + i % 3 * 0.3), a = (0.2 + (i * 0.37 % 0.8)) * r;
      st.fillRect(Math.round(x + Math.cos(w) * a), Math.round(y + Math.sin(w) * a * 0.86), 6 - i % 2 * 3, 6 - i % 2 * 3);
    }
    return;
  }
  // Warnkreis: füllt sich von innen — ist er voll, kracht es
  const F = ZONEN_FARBE[z.art] || ZONEN_FARBE.hagel, k = 0.92;
  st.fillStyle = 'rgba(' + F[0] + ',.2)';
  st.beginPath(); st.ellipse(x, y, r, r * k, 0, 0, 7); st.fill();
  st.fillStyle = 'rgba(' + F[0] + ',.38)';
  st.beginPath(); st.ellipse(x, y, r * z.t, r * z.t * k, 0, 0, 7); st.fill();
  st.strokeStyle = 'rgba(' + F[1] + ',' + (0.65 + 0.35 * Math.sin(t * 16)) + ')'; st.lineWidth = 4;
  st.beginPath(); st.ellipse(x, y, r, r * k, 0, 0, 7); st.stroke();
  if (z.art === 'kapsel') {          // die eigene Knallkapsel: hüpft und zischt
    const h = Math.abs(Math.sin(z.t * 9)) * 26 * (1 - z.t);
    st.fillStyle = '#1a1626'; st.beginPath(); st.arc(x, y - 12 - h, 13, 0, 7); st.fill(); st.fillStyle = '#4568ac'; st.beginPath(); st.arc(x, y - 12 - h, 10, 0, 7); st.fill();
    st.fillStyle = '#ffd23f'; st.fillRect(x - 3, y - 17 - h, 6, 6); if (Math.random() < 0.5) funke(szene, z.x, z.y - 0.6, '#ffc845', 0.6);
  }
  if (z.art === 'hagel' && z.t > 0.45) {
    const h = (1 - z.t) / 0.55 * 330;
    st.fillStyle = '#ffffff'; st.fillRect(x - 9, y - 18 - h, 18, 18); st.fillStyle = '#86d0f7'; st.fillRect(x - 3, y - 12 - h, 12, 12);
  }
}
function maleZiellinie(st, szene, w, t) {
  const x = bildX(szene, w.x), y = bildY(szene, w.y), dx = w.tut[1] * FELD, dy = w.tut[2] * FELD, n = Math.hypot(dx, dy) || 1;
  const qx = -dy / n * 34, qy = dx / n * 34;
  st.fillStyle = 'rgba(255,90,70,' + (0.26 + 0.12 * Math.sin(t * 18)) + ')';
  st.beginPath(); st.moveTo(x + qx, y + qy); st.lineTo(x + dx + qx, y + dy + qy); st.lineTo(x + dx * 1.08, y + dy * 1.08); st.lineTo(x + dx - qx, y + dy - qy); st.lineTo(x - qx, y - qy); st.fill();
}

/* ============================================================
   DINGE UND LEUTE
   ============================================================ */
function maleDing(st, szene, ansicht, o, t) {
  const an = !!ansicht.o[o.id], vier = Math.floor(t * 7) % 4, zwei = Math.floor(t * 1.6 + o.x) % 2;
  switch (o.art) {
    case 'tragbar': { const s = ansicht.o[o.id]; if (o.daten.look === 'glut') maleSchein(st, szene, s[0], s[1], 80, '255,170,80', t); schatten(st, szene, s[0], s[1] + 0.3, 22); stelle(st, szene, dingBild(o.daten.look || 'kiste', vier % 2), s[0], s[1] + 0.42); break; }
    case 'fund': {
      if (an) return;
      const hoch = o.daten.look === 'kiste' ? 0 : 6 + Math.sin(t * 2.4 + o.x) * 5;
      schatten(st, szene, o.x, o.y + 0.3, 18);
      if (o.daten.look === 'splitter') { maleSchein(st, szene, o.x, o.y - 0.3, 90, '255,220,110', t); stelle(st, szene, dingBild('splitter', Math.floor(t * 4) % 4), o.x, o.y + 0.35, false, hoch); }
      else stelle(st, szene, dingBild(o.daten.look || 'kristall', zwei), o.x, o.y + 0.38, false, hoch);
      break;
    }
    case 'schluessel': if (!an) { schatten(st, szene, o.x, o.y + 0.25, 18); stelle(st, szene, schluesselBild(o.daten.farbe), o.x, o.y + 0.2, false, 8 + Math.sin(t * 2.4) * 5); } break;
    case 'npc': schatten(st, szene, o.x, o.y + 0.38, 21); stelle(st, szene, leuteBild(o.daten.look, zwei), o.x, o.y + 0.45); break;
    case 'gefangener': {
      const st2 = o.freiSeit ? (t - o.freiSeit) : 0;
      if (an && !o.freiSeit) o.freiSeit = t;
      if (!an || st2 < 4) {
        schatten(st, szene, o.x, o.y + 0.38, 24);
        st.globalAlpha = an ? Math.max(0, 1 - st2 / 4) : 1;
        stelle(st, szene, leuteBild(o.daten.look, zwei), o.x, o.y + 0.42, false, an ? Math.abs(Math.sin(t * 9)) * 9 : 0);
        st.globalAlpha = 1;
      }
      stelle(st, szene, kaefigBild(an), o.x, o.y + 0.5);
      break;
    }
    case 'truhe': schatten(st, szene, o.x, o.y + 0.4, 26); stelle(st, szene, truhenBild(an), o.x, o.y + 0.45); break;
    case 'hebel': {
      const rest = ansicht.o[o.id];
      stelle(st, szene, hebelBild(an, o.daten.look), o.x, o.y + 0.45);
      if (o.daten.zeichen) emoji(st, szene, o.daten.zeichen, o.x, o.y + 0.32, 17);
      if (o.daten.dauer && rest && rest < 1) uhrRing(st, szene, o.x, o.y - 1.3, rest, rest < 0.35 ? '#ff7a8c' : '#fff27a');
      break;
    }
    case 'spiegel': schatten(st, szene, o.x, o.y + 0.3, 24); stelle(st, szene, spiegelBild(ansicht.o[o.id] || 0), o.x, o.y + 0.42); break;
    case 'strahler': maleSchein(st, szene, o.x, o.y - 0.4, 90, '255,230,120', t); stelle(st, szene, strahlerBild(zwei), o.x, o.y + 0.42); break;
    case 'auge': if (an) maleSchein(st, szene, o.x, o.y - 0.3, 80, '255,230,120', t); stelle(st, szene, augeBild(an), o.x, o.y + 0.42); break;
    case 'lift': if (LIFTE[o.daten.look]) { schatten(st, szene, o.x, o.y + 0.4, 34); stelle(st, szene, liftBild(an, Math.floor(t * 5) % 4, o.daten.look), o.x, o.y + 0.5); } break;
    case 'rune': {
      stelle(st, szene, runenBild(), o.x, o.y + 0.5);
      emoji(st, szene, o.daten.zeichen[ansicht.o[o.id] || 0], o.x, o.y - 0.42, 26);
      break;
    }
    case 'tafel': stelle(st, szene, dingBild('tafel', 0), o.x, o.y + 0.42); break;
    case 'lager': if (an) maleSchein(st, szene, o.x, o.y, 100, '255,180,90', t); stelle(st, szene, lagerBild(an, vier), o.x, o.y + 0.5); break;
    case 'feuer': if (an) maleSchein(st, szene, o.x, o.y - 0.5, 110, '255,170,80', t); stelle(st, szene, schaleBild(an, vier), o.x, o.y + 0.5); break;
    case 'ableiter': {
      if (an) maleSchein(st, szene, o.x, o.y - 1.4, 100, '255,240,120', t);
      stelle(st, szene, ableiterBild(an), o.x, o.y + 0.5);
      if (an) uhrRing(st, szene, o.x, o.y - 2.35, ansicht.o[o.id], '#fff27a');      // so lange leuchtet er noch
      break;
    }
    case 'herz': {
      const H = HERZEN[o.daten.look], b = herzBild(o.daten.look, o.daten.look === 'uhr' ? Math.floor(t * 2) % 4 : vier);
      maleSchein(st, szene, o.x, o.y - (o.daten.look === 'nest' ? 0.2 : 1), 130, H ? H.schein : o.daten.look === 'kristallherz' ? '130,220,255' : '255,180,90', t);
      schatten(st, szene, o.x, o.y + 0.4, 40); stelle(st, szene, b, o.x, o.y + 0.5);
      break;
    }
    case 'lampe': maleSchein(st, szene, o.x, o.y - 0.2, 90, '120,255,220', t); stelle(st, szene, dingBild('leuchtkristall', 0), o.x, o.y + 0.42); break;
  }
}
/* Eine kleine Uhr, die abläuft (anteil: 1 = gerade gestartet) */
function uhrRing(st, szene, wx, wy, anteil, farbe) {
  const x = bildX(szene, wx), y = bildY(szene, wy);
  st.lineWidth = 6; st.strokeStyle = 'rgba(20,16,40,.6)'; st.beginPath(); st.arc(x, y, 14, 0, 7); st.stroke();
  st.strokeStyle = farbe; st.beginPath(); st.arc(x, y, 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, anteil)); st.stroke();
}
/* Küken und Welpen: hüpfen dem hinterher, der sie gefunden hat */
function maleFolger(st, szene, ansicht, o, t) {
  const s = ansicht.o[o.id], da = !!s[3];
  if (!szene.folger) szene.folger = {};
  const m = szene.folger[o.id] || (szene.folger[o.id] = { x: s[0], y: s[1], links: false, lief: 0 });
  if (Math.abs(s[0] - m.x) > 0.004) m.links = s[0] < m.x;
  if (Math.hypot(s[0] - m.x, s[1] - m.y) > 0.004) m.lief = t;
  m.x = s[0]; m.y = s[1];
  const laeuft = t - m.lief < 0.15, i = szene.karte.objekte.filter(function (a) { return a.art === 'folger'; }).indexOf(o);
  // Zu Hause sitzen sie nebeneinander im Nest oder im Korb
  const ziel = szene.objektNach[o.daten.ziel], x = da ? ziel.x + (i - 1) * 0.55 : s[0], y = da ? ziel.y + 0.12 : s[1];
  if (!da) schatten(st, szene, x, y + 0.2, 13);
  stelle(st, szene, dingBild(o.daten.look, laeuft ? Math.floor(t * 9) % 2 : 0), x, y + 0.3, da ? i > 1 : m.links, laeuft ? Math.abs(Math.sin(t * 13)) * 8 : !da && !s[2] ? Math.max(0, Math.sin(t * 4 + i)) * 7 : 0);
}
/* Falke und Blitzturm */
function maleBegleiter(st, szene, ansicht, b, t) {
  const h = ansicht.helden.find(function (k) { return k.id === b.held; });
  if (b.art === 'falke') {
    schatten(st, szene, b.x, b.y + 0.2, 14);
    if (!szene.falke) szene.falke = {};
    const m = szene.falke[b.id] || (szene.falke[b.id] = { x: b.x, links: false });
    if (Math.abs(b.x - m.x) > 0.01) m.links = b.x < m.x;
    m.x = b.x;
    stelle(st, szene, dingBild('falke', Math.floor(t * 9) % 2), b.x, b.y, m.links, b.haut ? 14 : 44 + Math.sin(t * 4) * 5);
  } else {
    schatten(st, szene, b.x, b.y + 0.35, 20);
    stelle(st, szene, dingBild('turm', b.haut ? 1 : 0), b.x, b.y + 0.42);
    if (b.haut) maleSchein(st, szene, b.x, b.y - 1.2, 50, '255,240,120', t);
  }
  uhrRing(st, szene, b.x, b.y - (b.art === 'falke' ? 1.7 : 2.2), b.rest, h ? h.farbe : '#ffffff');
}
function emoji(st, szene, zeichen, x, y, groesse) {
  st.font = groesse + 'px ' + SCHRIFT; st.textAlign = 'center'; st.textBaseline = 'middle'; st.fillStyle = '#ffffff';
  st.fillText(zeichen, bildX(szene, x), bildY(szene, y));
}
function scheinBild(farbe) {
  const name = 'schein/' + farbe;
  if (BILD_LAGER[name]) return BILD_LAGER[name];
  const c = neueLeinwand(64, 64), s = c.getContext('2d'), g = s.createRadialGradient(32, 32, 2, 32, 32, 32);
  g.addColorStop(0, 'rgba(' + farbe + ',.55)'); g.addColorStop(1, 'rgba(' + farbe + ',0)');
  s.fillStyle = g; s.fillRect(0, 0, 64, 64);
  BILD_LAGER[name] = c;
  return c;
}
function maleSchein(st, szene, x, y, r, farbe, t) {
  const R = r * (1 + 0.06 * Math.sin(t * 5 + x));
  st.imageSmoothingEnabled = true;
  st.drawImage(scheinBild(farbe), bildX(szene, x) - R, bildY(szene, y) - R, R * 2, R * 2);
  st.imageSmoothingEnabled = false;
}
function maleTor(st, szene, o, z, dt) {
  if (z === o.zellen[0]) o.ausgefahren += Math.max(-dt * 2, Math.min(dt * 2, (o.offen ? 1 : 0) - o.ausgefahren));
  if (o.ausgefahren >= 1) return;
  const x = bildX(szene, z[0]), y = bildY(szene, z[1]);
  if (x < -60 || y < -80 || x > BREITE || y > HOEHE + 40) return;
  const mitte = o.zellen[Math.floor(o.zellen.length / 2)] === z;
  const b = o.daten.look === 'gitter' ? gitterBild() : torBild(mitte ? o.daten.schluessel : '', o.daten.look, szene.look);
  const h = Math.round(22 * (1 - o.ausgefahren));           // versinkt im Boden
  if (h > 0) st.drawImage(b, 0, 0, 16, h, x, y + 48 - h * 3, 48, h * 3);
}
function maleBeute(st, szene, b, t) {
  const hoch = Math.abs(Math.sin(t * 3 + b.id)) * 8;
  schatten(st, szene, b.x, b.y + 0.1, 11);
  const x = bildX(szene, b.x), y = bildY(szene, b.y) - 10 - hoch;
  if (b.art === 'gold') {
    const br = Math.max(1, Math.round(Math.abs(Math.cos(t * 4 + b.id)) * 3));
    st.fillStyle = '#8c5a0e'; st.fillRect(x - br * 3 - 3, y - 12, br * 6 + 6, 24); st.fillStyle = '#ffd23f'; st.fillRect(x - br * 3, y - 9, br * 6, 18); st.fillStyle = '#fff3b0'; st.fillRect(x - br * 3, y - 9, 3, 12);
  } else {
    st.font = '26px ' + SCHRIFT; st.textAlign = 'center'; st.textBaseline = 'middle'; st.fillText('❤️', x, y);
  }
}

/* ============================================================
   WESEN UND HELDEN
   ============================================================ */
const SCHWEBT = ['wirbelwicht', 'blitzfunke', 'hagelwerfer', 'nebelschleicher', 'dampfdrossel'];
function maleWesen(st, szene, w, t, dt) {
  const D = HIMMEL.WESEN[w.typ], schritt = w.schlaeft ? 0 : Math.floor(t * (D.tempo * 2.4) + w.id) % 2;
  let b = wesenBild(w.typ, schritt), name = 'wesen/' + w.typ + schritt;
  if (!WESEN_HOCH[w.typ]) WESEN_HOCH[w.typ] = b.height * PIXEL;
  if (szene.blinkt[w.id] > szene.zeit) b = gefaerbt(b, name + 'weiss', 'rgba(255,255,255,.75)');
  else if (w.kalt) b = gefaerbt(b, name + 'kalt', 'rgba(120,200,255,.5)');
  else if (w.weich) b = gefaerbt(b, name + 'weich', 'rgba(255,150,50,.45)');          // der Rostkoloss glüht
  const breit = b.width * PIXEL, x = bildX(szene, w.x), y = bildY(szene, w.y);
  schatten(st, szene, w.x, w.y + 0.36, breit * 0.34);
  // Der Drache hebt ab und landet weich, nicht ruckartig
  const oben = w.tut && w.tut[0] === 'fliegt' ? 1 : 0;
  if (oben || szene.hoehe[w.id]) szene.hoehe[w.id] = Math.max(0, Math.min(1, (szene.hoehe[w.id] || 0) + (oben ? 1.4 : -4) * (dt || 0)));
  let hoch = (szene.hoehe[w.id] || 0) * 210;
  if (SCHWEBT.indexOf(w.typ) !== -1) hoch = 6 + Math.sin(t * 5 + w.id) * 5;
  if (w.haut) hoch += 10;
  if (w.tut && w.tut[0] === 'atmet') { hoch += Math.sin(t * 40) * 3; for (let i = 0; i < 2; i++) funke(szene, w.x + w.bx * 1.6, w.y + w.by * 1.2 - 1.1, i ? '#ffffff' : '#a8e0f8', 1.6); }
  if (w.weich && Math.random() < 0.3) funke(szene, w.x + (Math.random() - 0.5) * 1.6, w.y - 1, '#ff8a2b', 0.9);
  if (w.tut && w.tut[0] === 'stampft' && D.tempo) hoch += 16 + Math.sin(t * 20) * 4;
  // Ein Donnerkäfer zeigt deutlich, wo sein Panzer ist
  if (D.panzerVorn && !w.schlaeft) {
    const wi = Math.atan2(w.by, w.bx);
    st.lineWidth = 6; st.strokeStyle = w.offen || w.benommen || w.kalt ? 'rgba(255,120,120,.25)' : 'rgba(140,190,255,.8)';
    st.beginPath(); st.arc(x, y - 6, 42, wi - 0.8, wi + 0.8); st.stroke();
  }
  stelle(st, szene, b, w.x, w.y + 0.45, w.bx < -0.05, hoch);
  if (w.schild && D.schmilzt) {       // seine Kette: Glut lässt sie dampfen
    if (hoch < 60) stelle(st, szene, kettenBild(), w.x + (w.bx < -0.05 ? 0.1 : -0.1), w.y - 0.15 + (w.schmelz ? Math.sin(t * 50) * 0.04 : 0));
    if (w.schmelz) for (let i = 0; i < 2; i++) funke(szene, w.x + (Math.random() - 0.5) * 2.4, w.y - 0.6, i ? '#ffffff' : '#ff8a2b', 1.4);
  } else if (w.schild) {
    const r = breit * 0.62;
    st.fillStyle = 'rgba(110,190,255,.2)'; st.strokeStyle = 'rgba(190,230,255,' + (0.7 + 0.25 * Math.sin(t * 6)) + ')'; st.lineWidth = 5;
    st.beginPath(); st.ellipse(x, y - b.height * 1.25, r, r * 1.02, 0, 0, 7); st.fill(); st.stroke();
  }
}

/* Lebensbalken, Schlaf, Sternchen — über der Dunkelheit, damit man es sieht */
function maleWesenZeichen(st, szene, w, t) {
  const x = bildX(szene, w.x), oben = bildY(szene, w.y + 0.45) - (WESEN_HOCH[w.typ] || 60) - 14, D = HIMMEL.WESEN[w.typ];
  if (x < -60 || x > BREITE + 60 || oben < -160 || oben > HOEHE + 80) return;
  if (szene.dunkel && D.nurImLicht && !imHellen(szene, w.x, w.y)) {
    st.fillStyle = '#ffe95c'; st.fillRect(x - 11, oben + 42, 8, 8); st.fillRect(x + 4, oben + 42, 8, 8);
    return;
  }
  if (szene.dunkel && !imHellen(szene, w.x, w.y, 1.5) && w.schlaeft) return;
  if (w.schlaeft) { schreibe(st, 'z', x + 14 + Math.sin(t * 2) * 3, oben + 4 - (t * 12 + w.id * 5) % 16, 15, '#cfe0f5'); return; }
  if (w.hp < 100 && !D.gross) {
    st.fillStyle = 'rgba(14,12,34,.8)'; st.fillRect(x - 23, oben, 46, 9);
    st.fillStyle = w.hp > 50 ? '#7fe05a' : w.hp > 25 ? '#ffd23f' : '#ff5470'; st.fillRect(x - 21, oben + 2, Math.max(2, 42 * w.hp / 100), 5);
  }
  if (w.benommen) for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1; st.font = '18px ' + SCHRIFT; st.textAlign = 'center'; st.textBaseline = 'middle'; st.fillText('⭐', x + Math.cos(a) * 26, oben + 14 + Math.sin(a) * 8); }
  if (w.spott) schreibe(st, '📣', x + 26, oben + 4, 17, '#fff');
}

function maleHeldBild(st, szene, ansicht, h, binIch, t) {
  const richtung = Math.abs(h.bx) > Math.abs(h.by) * 0.85 ? 'seite' : h.by < 0 ? 'hinten' : 'vorn';
  const haltung = h.haut ? 2 : h.laeuft ? Math.floor(t * 8) % 2 : 0;
  const b = heldBild(h.klasse, h.farbe, richtung, haltung), x = bildX(szene, h.x), y = bildY(szene, h.y);
  if (h.ko) {        // liegt da und wartet auf Hilfe
    schatten(st, szene, h.x, h.y + 0.3, 30);
    st.save(); st.translate(x, y + 4); st.rotate(-Math.PI / 2); st.globalAlpha = 0.85;
    st.drawImage(heldBild(h.klasse, h.farbe, 'vorn', 0), -39, -40, HELD_B * 3, HELD_H * 3);
    st.restore();
    return;
  }
  if (binIch) {      // ein Ring unter den eigenen Füßen
    st.strokeStyle = h.farbe; st.lineWidth = 4; st.globalAlpha = 0.75;
    st.beginPath(); st.ellipse(x, y + 16, 25, 11, 0, 0, 7); st.stroke(); st.globalAlpha = 1;
  }
  if (h.mut) {
    st.strokeStyle = 'rgba(255,210,63,' + (0.5 + 0.3 * Math.sin(t * 8)).toFixed(2) + ')'; st.lineWidth = 5; st.beginPath(); st.ellipse(x, y + 16, 32, 15, 0, 0, 7); st.stroke();
    const p = (t * 0.8 + x * 0.01) % 1; st.globalAlpha = 1 - p; emoji(st, szene, '🎵', h.x + 0.55, h.y - 0.7 - p * 0.9, 17); st.globalAlpha = 1;
  }
  schatten(st, szene, h.x, h.y + 0.34, 20);
  if (h.schutz) { st.fillStyle = 'rgba(120,190,255,.25)'; st.beginPath(); st.arc(x, y - 16, 44, 0, 7); st.fill(); }
  const getroffen = szene.blinkt[h.id] > szene.zeit;
  const name = 'held/' + h.klasse + h.farbe + richtung + haltung;
  if (h.nebel) { st.globalAlpha = binIch ? 0.5 : 0.35; if (Math.random() < 0.4) funke(szene, h.x + (Math.random() - 0.5) * 0.8, h.y, '#dfe9f7', 0.4); }
  stelle(st, szene, getroffen ? gefaerbt(b, name + 'rot', 'rgba(255,80,90,.6)') : h.kalt ? gefaerbt(b, name + 'kalt', 'rgba(120,200,255,.45)') : b,
         h.x, h.y + 0.52, richtung === 'seite' && h.bx < 0, h.laeuft ? Math.abs(Math.sin(t * 13)) * 4 : 0);
  st.globalAlpha = 1;
  if (h.schild) { st.strokeStyle = 'rgba(180,255,220,.8)'; st.lineWidth = 4; st.beginPath(); st.arc(x, y - 16, 40, 0, 7); st.stroke(); }
  if (h.traegt) {
    const o = szene.objektNach[h.traegt];
    if (o && o.daten.look === 'glut') maleSchein(st, szene, h.x, h.y - 1.1, 80, '255,170,80', t);
    if (o) stelle(st, szene, dingBild(o.daten.look || 'kiste', Math.floor(t * 7) % 2), h.x, h.y - 0.85);
  }
}

function maleHeldZeichen(st, szene, ansicht, h, binIch, t) {
  let x = bildX(szene, h.x), y = bildY(szene, h.y) - 74 - (h.traegt ? 46 : 0);
  if (h.ko) {
    const p = h.ko;            // 0 … 1: so weit ist die Hilfe schon
    schreibe(st, 'k. o.!', x, y + 32, 18, '#ffb3c1');
    st.lineWidth = 7; st.strokeStyle = 'rgba(20,16,40,.7)'; st.beginPath(); st.arc(x, y + 74, 34, 0, 7); st.stroke();
    if (p > 0) { st.strokeStyle = '#7fe05a'; st.beginPath(); st.arc(x, y + 74, 34, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p); st.stroke(); }
  }
  if (ansicht.helden.length > 1 && !h.ko) {
    schreibe(st, h.avatar + ' ' + h.name, x, y - 4, 14, binIch ? '#ffffff' : h.farbe);
    if (!binIch) {
      st.fillStyle = 'rgba(14,12,34,.8)'; st.fillRect(x - 23, y + 6, 46, 7);
      st.fillStyle = h.hp / h.hpMax > 0.35 ? '#7fe05a' : '#ff5470'; st.fillRect(x - 21, y + 8, 42 * h.hp / h.hpMax, 3);
    }
  }
  const blase = szene.blasen[h.id];
  if (blase && blase.bis > szene.zeit) {
    st.fillStyle = '#ffffff'; st.strokeStyle = '#1a1626'; st.lineWidth = 3;
    st.beginPath(); st.arc(x + 30, y - 22, 22, 0, 7); st.fill(); st.stroke();
    st.font = '24px ' + SCHRIFT; st.textAlign = 'center'; st.textBaseline = 'middle'; st.fillStyle = '#000'; st.fillText(blase.text, x + 30, y - 21);
  }
}

/* »!« über Leuten mit Neuigkeiten, Lebensbalken vom Kristallherz */
function maleObjektZeichen(st, szene, ansicht, t) {
  for (const o of szene.karte.objekte) {
    const s = o.art === 'folger' ? ansicht.o[o.id] : null, x = bildX(szene, s ? s[0] : o.x), y = bildY(szene, s ? s[1] : o.y);
    if (s && !s[2] && !s[3]) schreibe(st, o.daten.look === 'welpe' ? 'Wuff!' : 'Piep!', x, y - 48 + Math.sin(t * 4 + o.x) * 4, 15, '#ffffff');
    if (x < -40 || x > BREITE + 40 || y < -40 || y > HOEHE + 140) continue;
    if (o.art === 'npc' && ansicht.o[o.id]) schreibe(st, '!', x, y - 72 - Math.abs(Math.sin(t * 4)) * 10, 34, '#ffd23f', '900');
    if (o.art === 'gefangener' && !ansicht.o[o.id]) schreibe(st, 'Hilfe!', x, y - 74 + Math.sin(t * 3) * 3, 15, '#ffffff');
    if (o.art === 'herz' && ansicht.o[o.id] !== undefined) {
      const p = ansicht.o[o.id];
      st.fillStyle = 'rgba(14,12,34,.85)'; st.fillRect(x - 47, y - 122, 94, 14);
      st.fillStyle = p > 0.5 ? '#7fe05a' : p > 0.25 ? '#ffd23f' : '#ff5470'; st.fillRect(x - 44, y - 119, 88 * p, 8);
    }
  }
}

/* Wo habe ich hingetippt? Ein kleiner Ring zeigt es */
function maleZeiger(st, szene, ansicht, ich, t) {
  const ziel = ich.zielt ? ansicht.wesen.find(function (w) { return w.id === ich.zielt; }) : null;
  if (ziel) {
    const r = 26 + (HIMMEL.WESEN[ziel.typ].gross ? 26 : 0) + Math.sin(t * 8) * 3, x = bildX(szene, ziel.x), y = bildY(szene, ziel.y + 0.3);
    st.strokeStyle = '#ff5470'; st.lineWidth = 4; st.setLineDash([14, 10]); st.lineDashOffset = -t * 30;
    st.beginPath(); st.ellipse(x, y, r, r * 0.5, 0, 0, 7); st.stroke(); st.setLineDash([]);
  }
  const z = szene.zeiger;
  if (z && szene.zeit - z.seit < 0.5) {
    const p = (szene.zeit - z.seit) / 0.5;
    st.strokeStyle = 'rgba(255,255,255,' + (1 - p).toFixed(2) + ')'; st.lineWidth = 4;
    st.beginPath(); st.ellipse(bildX(szene, z.x), bildY(szene, z.y), 8 + p * 20, 4 + p * 11, 0, 0, 7); st.stroke();
  }
}

const SCHUSS_FARBE = { pfeil: ['#f3e2b8', '#8a5a2a'], blitz: ['#fff6c0', '#ffc845'], licht: ['#ffffff', '#ff9ccf'],
                       feder: ['#ffffff', '#5cc8ff'], schraube: ['#fff3b0', '#d8971c'], note: ['#fff3b0', '#ec6f8c'], funke: ['#ffffff', '#ffe45c'] };
function maleSchuss(st, szene, s, t) {
  const F = SCHUSS_FARBE[s.art] || SCHUSS_FARBE.pfeil, x = bildX(szene, s.x), y = bildY(szene, s.y) - 18;
  const w = Math.atan2(s.zy - s.y, s.zx - s.x);
  if (s.art === 'pfeil') {
    st.save(); st.translate(x, y); st.rotate(w);
    st.fillStyle = F[1]; st.fillRect(-15, -2, 26, 4); st.fillStyle = '#eef2f6'; st.fillRect(9, -4, 8, 8); st.fillStyle = '#ffffff'; st.fillRect(-18, -5, 8, 3); st.fillRect(-18, 2, 8, 3);
    st.restore();
  } else if (s.art === 'feder' || s.art === 'schraube') {
    st.save(); st.translate(x, y); st.rotate(s.art === 'feder' ? w : t * 18);
    if (s.art === 'feder') { st.fillStyle = F[1]; st.fillRect(-15, -4, 24, 8); st.fillStyle = F[0]; st.fillRect(-15, -1, 30, 3); }
    else { st.fillStyle = '#6a4418'; st.fillRect(-10, -6, 20, 12); st.fillStyle = F[1]; st.fillRect(-8, -4, 16, 8); st.fillStyle = F[0]; st.fillRect(3, -8, 6, 16); }
    st.restore();
  } else if (s.art === 'note') {
    st.font = 'bold 27px ' + SCHRIFT; st.textAlign = 'center'; st.textBaseline = 'middle'; st.lineWidth = 5; st.strokeStyle = '#701a38';
    const n = s.id % 2 ? '♪' : '♫', ny = y + Math.sin(t * 16) * 5; st.strokeText(n, x, ny); st.fillStyle = F[0]; st.fillText(n, x, ny);
  } else {
    st.fillStyle = F[1]; st.globalAlpha = 0.5; st.beginPath(); st.arc(x, y, 12 + Math.sin(t * 30) * 2, 0, 7); st.fill(); st.globalAlpha = 1;
    st.fillStyle = F[1]; st.fillRect(x - 6, y - 6, 12, 12); st.fillStyle = F[0]; st.fillRect(x - 3, y - 3, 6, 6);
    if (Math.random() < 0.6) funke(szene, s.x, s.y - 0.35, F[1], 0.6);
  }
}

/* ============================================================
   DUNKELHEIT — eine schwarze Decke mit Löchern aus Licht
   ============================================================ */
function lichtScheibe() {
  if (BILD_LAGER.licht) return BILD_LAGER.licht;
  const c = neueLeinwand(128, 128), s = c.getContext('2d'), g = s.createRadialGradient(64, 64, 6, 64, 64, 64);
  g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.6, 'rgba(0,0,0,.92)'); g.addColorStop(0.85, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  s.fillStyle = g; s.fillRect(0, 0, 128, 128);
  BILD_LAGER.licht = c;
  return c;
}
/* Dieselben Lampen wie in kampf.js, aber aus der Ansicht gelesen */
function lichterAus(szene, ansicht) {
  const L = [];
  for (const o of szene.karte.objekte) {
    if (o.art === 'tragbar' && o.daten.licht) { const s = ansicht.o[o.id]; if (s) L.push({ x: s[0], y: s[1], r: o.daten.licht }); }
    else if (o.art === 'lampe' || (o.art === 'feuer' && ansicht.o[o.id]) || o.art === 'lager') L.push({ x: o.x, y: o.y, r: o.daten.licht || HIMMEL.LAMPEN_LICHT });
    else if (o.art === 'herz') L.push({ x: o.x, y: o.y - 0.5, r: 3.6 });
    else if (o.art === 'fund' && !ansicht.o[o.id]) L.push({ x: o.x, y: o.y, r: 1.3 });
    else if (o.art === 'lift' && ansicht.o[o.id]) L.push({ x: o.x, y: o.y, r: 2.2 });
  }
  return L;
}
function imHellen(szene, x, y, mehr) {
  return (szene.lichter || []).some(function (l) { return Math.hypot(l.x - x, l.y - y) <= l.r + (mehr || 0); });
}
function maleDunkelheit(st, szene, ansicht, t) {
  szene.lichter = lichterAus(szene, ansicht);
  const d = szene.dunkel.getContext('2d'), f = lichtScheibe();
  d.globalCompositeOperation = 'source-over';
  d.clearRect(0, 0, szene.dunkel.width, szene.dunkel.height);
  d.fillStyle = 'rgba(7,8,26,.9)'; d.fillRect(0, 0, szene.dunkel.width, szene.dunkel.height);
  d.globalCompositeOperation = 'destination-out';
  const loch = function (x, y, r, stark) {
    const R = r * KACHEL * 1.18, X = (x * FELD - szene.kamera.x) / 3, Y = (y * FELD - szene.kamera.y) / 3;
    if (X + R < 0 || Y + R < 0 || X - R > 320 || Y - R > 200) return;
    d.globalAlpha = stark; d.drawImage(f, X - R, Y - R, R * 2, R * 2);
  };
  szene.lichter.forEach(function (l, i) { loch(l.x, l.y, l.r + Math.sin(t * 6 + i * 2) * 0.08, 1); });
  for (const h of ansicht.helden) if (h.da) loch(h.x, h.y - 0.3, 2.7, 0.72);
  for (const s of ansicht.schuesse) loch(s.x, s.y, 1.3, 0.6);
  for (const z of ansicht.zonen) loch(z.x, z.y, z.r + 0.3, 0.7);
  for (const w of ansicht.wesen) if (w.typ === 'blitzbrut' || w.typ === 'blitzfunke') loch(w.x, w.y, 1.2, 0.5);
  d.globalAlpha = 1;
  st.imageSmoothingEnabled = true;
  st.drawImage(szene.dunkel, 0, 0, BREITE, HOEHE);
  st.imageSmoothingEnabled = false;
}

/* ============================================================
   DIE KLEINE KARTE — deckt sich auf, wo jemand war
   ============================================================ */
function maleMiniFeld(szene, x, y) {
  const st = szene.mini.getContext('2d'), f = szene.karte.boden[y][x], L = LANDSCHAFT[szene.look];
  let farbe = null;
  if (f === '#') farbe = L.felsSteht ? '#8a92a6' : L.wand[2];
  else if (f === '.' || f === '*') farbe = L.gras[0];
  else if (f === ',') farbe = L.weg[0];
  else if (f === '_') farbe = L.stein[0];
  else if (f === '=') farbe = '#c08a4e';
  else if (f === '~') farbe = L.wasser[0];
  else if (f === '^') farbe = '#8fb8ff';
  else if (f === 'T') farbe = L.gras[3];
  for (const o of szene.karte.objekte) {
    if (o.art !== 'tor' || !o.zellen.some(function (z) { return z[0] === x && z[1] === y; })) continue;
    farbe = o.daten.look === 'bruecke' ? (o.offen ? '#c08a4e' : null) : o.offen ? L.stein[0] : { eis: '#ffffff', ranken: '#1f4a30' }[o.daten.look] || '#7a4a22';
  }
  st.clearRect(x, y, 1, 1);
  if (farbe) { st.fillStyle = farbe; st.fillRect(x, y, 1, 1); }
}
function entdecke(szene, ansicht) {
  if (szene.zeit < szene.entdeckeAb) return;
  szene.entdeckeAb = szene.zeit + 0.3;
  const K = szene.karte;
  for (const h of ansicht.helden) {
    if (!h.da) continue;
    for (let y = Math.max(0, Math.floor(h.y - SICHTWEITE)); y <= Math.min(K.hoehe - 1, h.y + SICHTWEITE); y++) {
      for (let x = Math.max(0, Math.floor(h.x - SICHTWEITE)); x <= Math.min(K.breite - 1, h.x + SICHTWEITE); x++) {
        const i = y * K.breite + x;
        if (szene.entdeckt[i] || Math.hypot(x + 0.5 - h.x, y + 0.5 - h.y) > SICHTWEITE) continue;
        szene.entdeckt[i] = 1;
        maleMiniFeld(szene, x, y);
      }
    }
  }
}
function istEntdeckt(szene, x, y) {
  const i = Math.floor(y) * szene.karte.breite + Math.floor(x);
  return !!szene.entdeckt[i];
}
function maleMini(st, szene, ansicht, ich, t) {
  const k = miniKasten(szene);
  st.fillStyle = 'rgba(12,14,40,.72)'; st.fillRect(k.x - 5, k.y - 5, k.b + 10, k.h + 10);
  st.strokeStyle = 'rgba(200,220,255,.55)'; st.lineWidth = 2; st.strokeRect(k.x - 5, k.y - 5, k.b + 10, k.h + 10);
  st.drawImage(szene.mini, k.x, k.y, k.b, k.h);
  const punkt = function (x, y, r, farbe) { st.fillStyle = 'rgba(14,12,34,.9)'; st.fillRect(k.x + x * MINI - r - 1.5, k.y + y * MINI - r - 1.5, r * 2 + 3, r * 2 + 3); st.fillStyle = farbe; st.fillRect(k.x + x * MINI - r, k.y + y * MINI - r, r * 2, r * 2); };
  for (const o of szene.karte.objekte) {
    if (!istEntdeckt(szene, o.x, o.y)) continue;
    if (o.art === 'npc') punkt(o.x, o.y, ansicht.o[o.id] ? 3 : 2, ansicht.o[o.id] ? '#ffd23f' : '#ffffff');
    else if (o.art === 'lager' && ansicht.o[o.id]) punkt(o.x, o.y, 2, '#ff8a2b');
    else if (o.art === 'truhe' && !ansicht.o[o.id]) punkt(o.x, o.y, 2, '#d8971c');
    else if (o.art === 'lift') punkt(o.x, o.y, 2, '#a8e4ff');
    else if (o.art === 'spiegel') punkt(o.x, o.y, 1.5, '#bfeaff');
    else if (o.art === 'feuer' && !ansicht.o[o.id]) punkt(o.x, o.y, 1.5, '#ffb13f');
  }
  for (const o of szene.karte.objekte) {
    const s = o.art === 'folger' ? ansicht.o[o.id] : null;
    if (s && !s[3] && (s[2] || istEntdeckt(szene, s[0], s[1]))) punkt(s[0], s[1], 2, '#fff2b0');
  }
  for (const w of ansicht.wesen) if (istEntdeckt(szene, w.x, w.y) && !(szene.dunkel && w.schlaeft)) punkt(w.x, w.y, HIMMEL.WESEN[w.typ].gross ? 3 : 1.5, '#ff5470');
  for (const z of questZiele(szene, ansicht, ich)) { const an = Math.sin(t * 5) > -0.3; if (an) punkt(z.x, z.y, 3, '#ffd23f'); }
  for (const p of szene.pings) punkt(p.x, p.y, 3 + Math.sin(t * 10) * 1.5, p.farbe);
  for (const h of ansicht.helden) if (h.da) punkt(h.x, h.y, h.id === ich ? 3 : 2.5, h.ko ? '#ff5470' : h.farbe);
}

/* Wo geht es weiter? Nur für die Hauptaufgaben, die gerade laufen */
function questZiele(szene, ansicht, ich) {
  const ziele = [];
  for (const q of szene.level.quests) {
    if (ansicht.q[q.id] === undefined || ansicht.q[q.id] >= q.anzahl) continue;
    // Läuft mir ein Küken nach, zeigt der Pfeil nach Hause
    if (q.zaehlt.indexOf('gebracht:') === 0) {
      const mit = szene.karte.objekte.find(function (o) { const s = o.art === 'folger' && o.daten.was === q.zaehlt.slice(9) && ansicht.o[o.id]; return s && s[2] && s[2] === ich && !s[3]; });
      if (mit) { const o = szene.objektNach[mit.daten.ziel]; ziele.push({ x: o.x, y: o.y }); }
      continue;
    }
    if (q.freiwillig || !q.ort) continue;
    let o = szene.objektNach[q.ort];
    // Gibt es mehrere davon (vier Feuer, drei Bergleute …), zeigt der Pfeil auf eins, das noch fehlt
    if (o && ansicht.o[o.id] && ['feuer', 'gefangener', 'hebel', 'fund'].indexOf(o.art) !== -1) {
      const art = o.art;
      o = szene.karte.objekte.find(function (a) { return a.art === art && !ansicht.o[a.id]; }) || o;
    }
    if (o) ziele.push({ x: o.x, y: o.y, ruft: o.art === 'npc' && !!ansicht.o[o.id] });
  }
  return ziele;
}
/* Liegt das Ziel (oder ein Freund) außerhalb vom Bild, zeigt ein Pfeil hin */
function maleWegweiser(st, szene, ansicht, ich, t) {
  const pfeil = function (x, y, farbe, text) {
    const px = bildX(szene, x), py = bildY(szene, y);
    if (px > 20 && py > 20 && px < BREITE - 20 && py < HOEHE - 20) return false;
    const w = Math.atan2(py - HOEHE / 2, px - BREITE / 2);
    const rx = BREITE / 2 - 48, ry = HOEHE / 2 - 60, k = Math.min(rx / Math.abs(Math.cos(w) || 0.001), ry / Math.abs(Math.sin(w) || 0.001));
    const X = BREITE / 2 + Math.cos(w) * k, Y = HOEHE / 2 + Math.sin(w) * k;
    st.save(); st.translate(X, Y); st.rotate(w); st.translate(Math.sin(t * 5) * 4, 0);
    st.fillStyle = 'rgba(14,12,34,.75)'; st.beginPath(); st.moveTo(24, 0); st.lineTo(-10, -19); st.lineTo(-10, 19); st.fill();
    st.fillStyle = farbe; st.beginPath(); st.moveTo(17, 0); st.lineTo(-6, -12); st.lineTo(-6, 12); st.fill();
    st.restore();
    if (text) { st.font = '20px ' + SCHRIFT; st.textAlign = 'center'; st.textBaseline = 'middle'; st.fillText(text, X - Math.cos(w) * 28, Y - Math.sin(w) * 28); }
    return true;
  };
  for (const z of questZiele(szene, ansicht, ich.id)) {
    if (!pfeil(z.x, z.y, '#ffd23f', '⭐') && !z.ruft && Math.hypot(z.x - ich.x, z.y - ich.y) > 1.8) {
      const x = bildX(szene, z.x), y = bildY(szene, z.y) - 96 - Math.abs(Math.sin(t * 4)) * 8;
      st.fillStyle = 'rgba(14,12,34,.7)'; st.beginPath(); st.moveTo(x, y + 20); st.lineTo(x - 17, y - 9); st.lineTo(x + 17, y - 9); st.fill();
      st.fillStyle = '#ffd23f'; st.beginPath(); st.moveTo(x, y + 13); st.lineTo(x - 11, y - 5); st.lineTo(x + 11, y - 5); st.fill();
    }
  }
  for (const h of ansicht.helden) if (h.da && h.id !== ich.id) pfeil(h.x, h.y, h.farbe, h.ko ? '🆘' : h.avatar);
}

/* ============================================================
   EFFEKTE
   ============================================================ */
function funke(szene, x, y, farbe, kraft) {
  if (szene.teilchen.length > 260) return;
  const w = Math.random() * 7, v = (0.6 + Math.random()) * (kraft || 1);
  szene.teilchen.push({ x: x, y: y, vx: Math.cos(w) * v * 2, vy: Math.sin(w) * v * 2 - 1, bis: 0.35 + Math.random() * 0.4, alter: 0, farbe: farbe, r: Math.random() < 0.5 ? 6 : 3 });
}
function funken(szene, x, y, farben, anzahl, kraft) { for (let i = 0; i < anzahl; i++) funke(szene, x, y, farben[i % farben.length], kraft); }
function maleTeilchen(st, szene, dt) {
  for (const p of szene.teilchen) {
    p.alter += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 4 * dt;
    st.globalAlpha = Math.max(0, 1 - p.alter / p.bis); st.fillStyle = p.farbe;
    st.fillRect(bildX(szene, p.x), bildY(szene, p.y), p.r, p.r);
  }
  st.globalAlpha = 1;
  szene.teilchen = szene.teilchen.filter(function (p) { return p.alter < p.bis; });
}
function zahl(szene, x, y, text, farbe, groesse) {
  // Stehen schon Zahlen da, rutscht die neue etwas zur Seite
  const nah = szene.zahlen.filter(function (z) { return z.alter < 0.35 && Math.abs(z.x - x) < 0.8 && Math.abs(z.y - y) < 0.8; }).length;
  szene.zahlen.push({ x: x + (nah % 3 - 1) * 0.35 * (nah ? 1 : 0), y: y - 0.9 - nah * 0.12, text: text, farbe: farbe, groesse: groesse || 20, alter: 0 });
  if (szene.zahlen.length > 40) szene.zahlen.shift();
}
function maleZahlen(st, szene, dt) {
  for (const z of szene.zahlen) {
    z.alter += dt;
    st.globalAlpha = Math.max(0, Math.min(1, (1.1 - z.alter) * 2.5));
    schreibe(st, z.text, bildX(szene, z.x), bildY(szene, z.y - z.alter * 0.9), z.groesse * (z.alter < 0.12 ? 1.25 : 1), z.farbe);
  }
  st.globalAlpha = 1;
  szene.zahlen = szene.zahlen.filter(function (z) { return z.alter < 1.1; });
}
function ring(szene, x, y, r, farbe, dauer, unten) { szene.ringe.push({ x: x, y: y, r: r, farbe: farbe, dauer: dauer || 0.5, alter: 0, unten: !!unten }); }
function maleRinge(st, szene, dt, unten) {
  for (const r of szene.ringe) {
    if (r.unten !== unten) continue;
    r.alter += dt;
    const p = Math.min(1, r.alter / r.dauer);
    st.globalAlpha = 1 - p; st.strokeStyle = r.farbe; st.lineWidth = 7 * (1 - p) + 2;
    st.beginPath(); st.ellipse(bildX(szene, r.x), bildY(szene, r.y), r.r * FELD * (0.25 + 0.75 * p), r.r * FELD * (0.25 + 0.75 * p) * 0.9, 0, 0, 7); st.stroke();
  }
  st.globalAlpha = 1;
  if (!unten) szene.ringe = szene.ringe.filter(function (r) { return r.alter < r.dauer; });
}
function blitz(szene, punkte, farbe, dauer) { szene.blitze.push({ punkte: punkte, farbe: farbe, dauer: dauer || 0.3, alter: 0 }); }
function maleBlitze(st, szene, dt) {
  for (const b of szene.blitze) {
    b.alter += dt;
    st.globalAlpha = Math.max(0, 1 - b.alter / b.dauer);
    for (const [breite, farbe] of [[9, b.farbe], [3, '#ffffff']]) {
      st.strokeStyle = farbe; st.lineWidth = breite; st.lineJoin = 'round'; st.beginPath();
      b.punkte.forEach(function (p, i) {
        const x = bildX(szene, p[0]), y = bildY(szene, p[1]) - 18;
        if (i === 0) { st.moveTo(x, y); return; }
        const a = b.punkte[i - 1], ax = bildX(szene, a[0]), ay = bildY(szene, a[1]) - 18;
        for (let k = 1; k < 5; k++) st.lineTo(ax + (x - ax) * k / 5 + (feldZufall(i, k, 1) - 0.5) * 34, ay + (y - ay) * k / 5 + (feldZufall(k, i, 2) - 0.5) * 34);
        st.lineTo(x, y);
      });
      st.stroke();
    }
  }
  st.globalAlpha = 1;
  szene.blitze = szene.blitze.filter(function (b) { return b.alter < b.dauer; });
}
function malePings(st, szene, ansicht, t, dt) {
  for (const p of szene.pings) {
    p.alter += dt;
    const x = bildX(szene, p.x), y = bildY(szene, p.y), w = (t * 1.6) % 1;
    st.strokeStyle = p.farbe; st.lineWidth = 5; st.globalAlpha = 1 - w;
    st.beginPath(); st.ellipse(x, y, 14 + w * 40, 8 + w * 24, 0, 0, 7); st.stroke(); st.globalAlpha = 1;
    schreibe(st, 'Hierher!', x, y - 34 - Math.abs(Math.sin(t * 5)) * 8, 19, p.farbe);
  }
  szene.pings = szene.pings.filter(function (p) { return p.alter < 5; });
}

const SIGNAL_BILD = { daumen: '👍', hilfe: '🆘', party: '🎉', warte: '⏳' };
const GRUND_TEXT = { panzer: 'Panzer!', dunkel: 'zu dunkel!', rost: 'Rostschicht!' };

/* Ein Ereignis der Regeln wird sichtbar */
function effektFuer(szene, e, ansicht, ich) {
  const Z = szene.zeit, held = function (id) { return ansicht.helden.find(function (h) { return h.id === id; }); };
  switch (e.art) {
    case 'treffer':
      szene.blinkt[e.wesen] = Z + 0.09;
      zahl(szene, e.x, e.y, String(e.wert), e.grund ? '#b9c4d3' : '#ffe98a', e.grund ? 16 : 16 + Math.min(14, e.wert / 4));
      if (e.grund && !(szene.warnt[e.wesen] > Z)) { szene.warnt[e.wesen] = Z + 1.6; zahl(szene, e.x, e.y - 0.5, GRUND_TEXT[e.grund] || '', '#9fd4ff', 15); }
      break;
    case 'abgeprallt': if (!(szene.warnt[e.grund] > Z)) { szene.warnt[e.grund] = Z + 0.8; zahl(szene, e.x, e.y - 0.6, e.grund === 'schild' ? 'Schild!' : 'abgewehrt', '#9fd4ff', 17); } ring(szene, e.x, e.y - 0.4, 0.8, '#bfe4ff', 0.25); break;
    case 'autsch':
      szene.blinkt[e.held] = Z + 0.12;
      zahl(szene, e.x, e.y, '−' + e.wert, '#ff7a8c', e.held === ich ? 22 : 16);
      if (e.held === ich) { szene.rot = Math.min(1, 0.35 + e.wert / 60); szene.wackeln = Math.min(0.6, szene.wackeln + e.wert / 70); }
      break;
    case 'heilung': if (e.wert >= 2) zahl(szene, e.x, e.y, '+' + e.wert, '#8df58a', 18); break;
    case 'besiegt': {
      const gross = HIMMEL.WESEN[e.typ].gross;
      funken(szene, e.x, e.y - 0.4, ['#ffffff', '#b1c2dc', '#a273f0', '#ffd23f'], gross ? 60 : 14, gross ? 3 : 1.4);
      ring(szene, e.x, e.y - 0.3, gross ? 3 : 1, '#ffffff', gross ? 0.9 : 0.35);
      if (gross) szene.wackeln = 1;
      break;
    }
    case 'ko': ring(szene, e.x, e.y, 1.5, '#ff5470', 0.7); break;
    case 'auf': ring(szene, e.x, e.y, 1.5, '#7fe05a', 0.7); funken(szene, e.x, e.y - 0.5, ['#7fe05a', '#ffffff'], 14, 1.3); break;
    case 'stufe': zahl(szene, e.x, e.y - 0.7, 'Stufe ' + e.stufe + '!', '#ffd23f', 30); ring(szene, e.x, e.y, 2, '#ffd23f', 0.9); funken(szene, e.x, e.y - 0.5, ['#ffd23f', '#fff3b0'], 26, 2); break;
    case 'hieb': funken(szene, e.x, e.y - 0.4, ['#ffffff', '#ffe98a'], 4, 1); break;
    case 'biss': funken(szene, e.x, e.y - 0.4, ['#ff7a8c', '#ffffff'], 4, 1); break;
    case 'sprung': for (let i = 0; i < 12; i++) funke(szene, e.x + (e.zx - e.x) * i / 12, e.y + (e.zy - e.y) * i / 12, '#dff1fd', 0.5); break;
    case 'kette': blitz(szene, e.punkte, '#ffc845', 0.4); break;
    case 'faehigkeit': {
      const F = { schildwall: '#8fc6ff', donnerruf: '#ffb13f', heilregen: '#8df58a', aufwind: '#c8ffe8', wirbeltanz: '#b4dfe6', mutlied: '#ffd23f', schlaflied: '#c9a8ff' }[e.was];
      if (F) { ring(szene, e.x, e.y, e.r, F, 0.7, true); ring(szene, e.x, e.y, e.r * 0.7, F, 0.5, true); }
      if (e.was === 'heilregen') for (let i = 0; i < 26; i++) funke(szene, e.x + (Math.random() - 0.5) * e.r * 1.6, e.y - 1 + (Math.random() - 0.5) * e.r * 1.2, i % 2 ? '#8df58a' : '#c9f0ff', 0.4);
      if (e.was === 'wirbeltanz') for (let i = 0; i < 24; i++) { const w = i / 24 * 6.28; funke(szene, e.x + Math.cos(w) * e.r * 0.8, e.y + Math.sin(w) * e.r * 0.7, i % 2 ? '#ffffff' : '#6aa3b4', 1); }
      if (e.was === 'nebelschritt') { funken(szene, e.x, e.y - 0.3, ['#ffffff', '#dfe9f7', '#b1c2dc'], 26, 1.4); ring(szene, e.x, e.y, 1.6, '#ffffff', 0.5); }
      if (e.was === 'schlaflied') zahl(szene, e.x, e.y - 0.8, '💤', '#ffffff', 28);
      if (e.was === 'mutlied') zahl(szene, e.x, e.y - 0.8, '🎶', '#ffffff', 28);
      if (e.was === 'sturmfalke' || e.was === 'blitzturm') { ring(szene, e.x, e.y, 1.3, '#ffe98a', 0.5); funken(szene, e.x, e.y - 0.6, ['#ffffff', '#ffe98a'], 12, 1.2); }
      if (e.was === 'donnerruf') szene.wackeln = Math.max(szene.wackeln, 0.25);
      break;
    }
    case 'einschlag': if (e.zone === 'kapsel' || e.zone === 'knall') {
        ring(szene, e.x, e.y, e.r, '#ffb13f', 0.45, true); funken(szene, e.x, e.y - 0.2, ['#ffc845', '#ff8a2b', '#ffffff', '#7a8cad'], 30, 2.4); zahl(szene, e.x, e.y - 0.4, 'Knall!', '#ffd23f', 24);
        szene.wackeln = Math.max(szene.wackeln, 0.3); break;
      }
      ring(szene, e.x, e.y, e.r, e.zone === 'stoss' ? '#ffb13f' : '#ffffff', 0.4, true); funken(szene, e.x, e.y, e.zone === 'stoss' ? ['#a07850', '#d8b888'] : ['#ffffff', '#86d0f7'], e.zone === 'stoss' ? 26 : 12, 1.8); if (e.zone === 'stoss') szene.wackeln = Math.max(szene.wackeln, 0.5); break;
    case 'wach': zahl(szene, e.x, e.y - 0.5, '!', '#ff7a8c', 28); break;
    case 'erscheint': ring(szene, e.x, e.y, 1, '#a273f0', 0.5); funken(szene, e.x, e.y - 0.3, ['#6d42b8', '#d9b8ff'], 10, 1.2); break;
    case 'prallt': szene.wackeln = Math.max(szene.wackeln, 0.6); funken(szene, e.x, e.y - 0.3, ['#d8b888', '#ffffff'], 22, 2); zahl(szene, e.x, e.y - 1, 'Bumm!', '#ffd23f', 26); break;
    case 'phase': szene.wackeln = 0.7; ring(szene, e.x, e.y - 0.8, 4, '#86d0f7', 0.9); break;
    case 'schildbricht': szene.wackeln = 1; for (const v of e.von || []) blitz(szene, [[v[0], v[1] - 1.4], [e.x, e.y - 0.6]], '#ffe95c', 0.8); funken(szene, e.x, e.y - 0.8, ['#bfe4ff', '#ffffff'], 50, 3); zahl(szene, e.x, e.y - 1.8, 'Jetzt drauf!', '#ffd23f', 30); break;
    case 'ausdemnebel': zahl(szene, e.x, e.y - 1, 'Überrascht!', '#b4dfe6', 24); break;
    case 'sturz': ring(szene, e.x, e.y, 1.2, '#ffffff', 0.35); funken(szene, e.x, e.y - 0.5, ['#b07a44', '#ffffff', '#f3dcb0'], 18, 1.8); break;
    case 'pick': funken(szene, e.x, e.y - 0.5, ['#ffffff', '#b07a44'], 5, 1); break;
    case 'helferweg': funken(szene, e.x, e.y - 0.6, ['#ffffff', '#dfe9f7'], 10, 1); break;
    case 'ruft': zahl(szene, e.x, e.y - 2, 'Zu Hilfe!', '#ff9a8a', 22); break;
    case 'fliegtauf': szene.wackeln = Math.max(szene.wackeln, 0.4); funken(szene, e.x, e.y, ['#ffffff', '#c9f0ff'], 30, 2.4); break;
    case 'landet': szene.wackeln = 0.9; break;
    case 'weich': zahl(szene, e.x, e.y - 1.8, 'Weich — jetzt drauf!', '#ffd23f', 28); funken(szene, e.x, e.y - 1, ['#ff8a2b', '#ffd23f'], 26, 2); break;
    case 'verglueht': ring(szene, e.x, e.y, 1.2, '#ffb13f', 0.8); funken(szene, e.x, e.y - 0.3, ['#ff8a2b', '#ffd23f'], 14, 1.2); break;
    case 'augeauf': ring(szene, e.x, e.y - 0.3, 1.6, '#ffe45c', 0.7); funken(szene, e.x, e.y - 0.4, ['#ffe45c', '#ffffff'], 20, 1.6); break;
    case 'spiegel': funken(szene, e.x, e.y - 0.4, ['#ffffff', '#bfeaff'], 8, 1); break;
    case 'hebelzurueck': zahl(szene, e.x, e.y - 0.4, 'Zu langsam!', '#ff9a8a', 18); break;
    case 'folgt': zahl(szene, e.x, e.y - 0.5, '♥', '#ff7ab8', 26); break;
    case 'gebracht': funken(szene, e.x, e.y - 0.5, ['#ff7ab8', '#ffffff', '#ffd23f'], 26, 1.8); zahl(szene, e.x, e.y - 1, 'Zu Hause!', '#ffd23f', 26); break;
    case 'gold': zahl(szene, e.x, e.y, '+' + e.wert + ' 🪙', '#ffd23f', 17); break;
    case 'truhe': funken(szene, e.x, e.y - 0.5, ['#ffd23f', '#fff3b0', '#ffffff'], 30, 2); ring(szene, e.x, e.y, 1.4, '#ffd23f', 0.6); break;
    case 'fund': funken(szene, e.x, e.y - 0.4, ['#ffffff', '#ffd23f', '#8fd8ff'], 16, 1.4); break;
    case 'gerettet': case 'feuer': case 'lager': funken(szene, e.x, e.y - 0.5, ['#ffd23f', '#ff8a2b', '#ffffff'], 24, 1.7); ring(szene, e.x, e.y, 2, '#ffc845', 0.7); break;
    case 'falsch': zahl(szene, e.x, e.y - 0.4, 'Klack … falsch!', '#ff7a8c', 20); break;
    case 'lift': if (e.look === 'pilz') zahl(szene, e.x, e.y - 0.6, 'Boing!', '#ffd8cc', 26);
      for (const p of [[e.x, e.y], [e.zx, e.zy]]) { ring(szene, p[0], p[1], 1.4, '#a8e4ff', 0.6); funken(szene, p[0], p[1] - 0.5, ['#ffffff', '#a8e4ff'], 18, 1.6); } break;
    case 'herztreffer': szene.warnt.herz = Z + 0.3; funken(szene, e.x, e.y - 1, ['#ff7a8c', '#ffffff'], 6, 1.2); break;
    case 'oeffnet': ring(szene, e.x, e.y, 1.8, '#ffe98a', 0.7); break;
    case 'signal': szene.blasen[e.held] = { text: SIGNAL_BILD[e.zeichen] || '👍', bis: Z + 2.6 }; break;
    case 'ping': { const h = held(e.held); szene.pings = szene.pings.filter(function (p) { return p.von !== e.held; }); szene.pings.push({ x: e.x, y: e.y, von: e.held, farbe: h ? h.farbe : '#ffffff', alter: 0 }); break; }
    case 'geschafft': { const h = held(ich); if (h) for (let i = 0; i < 4; i++) funken(szene, h.x + (Math.random() - 0.5) * 6, h.y - 2, ['#ffd23f', '#ff5c9a', '#5cc8ff', '#7fe05a'], 30, 3); break; }
  }
}

/* Wackelt die Verbindung mitten im Spiel, sagen wir es auf der Leinwand */
function maleVerbindungsHinweis(st) {
  st.fillStyle = 'rgba(6,10,28,.7)'; st.fillRect(0, 0, BREITE, HOEHE);
  schreibe(st, '🔌 Verbindung weg — ich verbinde neu …', BREITE / 2, HOEHE / 2, 32, '#ffffff');
}
