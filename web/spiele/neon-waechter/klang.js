/* ============================================================
   TOWER DEFENCE — Musik und Töne, ganz ohne Sound-Dateien.

   Neon: ein leiser Techno-Takt mit 120 Schlägen pro Minute —
   Bum (Bassdrum) auf jeden Schlag, Tss (Hi-Hat) dazwischen und eine
   kleine Basslinie.
   Burg: im selben Takt eine weiche Rahmentrommel und eine gezupfte
   Melodie wie auf einer Laute, dazu Pfeil-Surren, Kanonen-Wumms,
   Münz-Klimpern und ein Horn, wenn eine neue Welle kommt.
   Nichts davon ist laut oder erschreckend.

   Geht im Browser kein Ton, läuft das Spiel trotzdem.
   ============================================================ */

const KLANG = {
  an: true,
  welt: 'neon',     // welche Musik läuft?
  maschine: null,   // AudioContext — erst nach einem Klick erlaubt
  haupt: null,      // Gesamtlautstärke
  rauschen: null,   // für die Hi-Hat
  beatUhr: null,
  naechsterSchlag: 0,
  schlagNr: 0,
  letzterSchuss: 0
};

const BEAT_SEKUNDEN = 0.5;
const BASSLINIE = [55, 55, 65.41, 49];   // A, A, C, G — tief und weich

/* Burg: eine kleine Melodie in D-Dorisch, zwei Achtel pro Schlag
   (0 = Pause). Darunter ein tiefer Ton, der alle 4 Schläge wechselt. */
const BURG_MELODIE = [293.7, 0, 440, 349.2, 392, 0, 349.2, 329.6,
                      293.7, 0, 440, 523.3, 493.9, 440, 392, 0,
                      349.2, 0, 392, 440, 392, 349.2, 329.6, 0,
                      293.7, 329.6, 349.2, 0, 329.6, 0, 293.7, 0];
const BURG_BORDUN = [73.4, 73.4, 65.4, 82.4];   // D, D, C, E

function setzeKlangWelt(welt) {
  KLANG.welt = welt === 'burg' ? 'burg' : 'neon';
}

function klangMaschine() {
  if (KLANG.maschine) return KLANG.maschine;
  try {
    const Maschine = window.AudioContext || window.webkitAudioContext;
    if (!Maschine) return null;
    KLANG.maschine = new Maschine();
    KLANG.haupt = KLANG.maschine.createGain();
    KLANG.haupt.gain.value = KLANG.an ? 0.6 : 0;
    KLANG.haupt.connect(KLANG.maschine.destination);

    // Eine halbe Sekunde Rauschen, einmal gebaut, immer wieder benutzt
    const laenge = Math.floor(KLANG.maschine.sampleRate * 0.5);
    KLANG.rauschen = KLANG.maschine.createBuffer(1, laenge, KLANG.maschine.sampleRate);
    const daten = KLANG.rauschen.getChannelData(0);
    for (let i = 0; i < laenge; i++) daten[i] = Math.random() * 2 - 1;
  } catch (e) {
    KLANG.maschine = null;
  }
  return KLANG.maschine;
}

function setzeKlang(an) {
  KLANG.an = !!an;
  if (KLANG.haupt) KLANG.haupt.gain.value = KLANG.an ? 0.6 : 0;
}

/* ---------- Ein einzelner Ton ---------- */
function piep(frequenz, dauer, art, lautstaerke, wann) {
  const m = klangMaschine();
  if (!m || !KLANG.an) return;
  try {
    const t = wann || m.currentTime;
    const o = m.createOscillator();
    const g = m.createGain();
    o.type = art || 'square';
    o.frequency.setValueAtTime(frequenz, t);
    g.gain.setValueAtTime(lautstaerke || 0.05, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    o.connect(g);
    g.connect(KLANG.haupt);
    o.start(t);
    o.stop(t + dauer + 0.02);
  } catch (e) { /* kein Ton? Nicht schlimm. */ }
}

/* ---------- Der Beat ---------- */
function bassdrum(t) {
  const m = KLANG.maschine;
  const o = m.createOscillator();
  const g = m.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(140, t);
  o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
  g.gain.setValueAtTime(0.22, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
  o.connect(g);
  g.connect(KLANG.haupt);
  o.start(t);
  o.stop(t + 0.2);
}

function hihat(t) {
  const m = KLANG.maschine;
  const quelle = m.createBufferSource();
  quelle.buffer = KLANG.rauschen;
  const filter = m.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = 7000;
  const g = m.createGain();
  g.gain.setValueAtTime(0.035, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
  quelle.connect(filter);
  filter.connect(g);
  g.connect(KLANG.haupt);
  quelle.start(t);
  quelle.stop(t + 0.06);
}

function bassnote(t, frequenz) {
  const m = KLANG.maschine;
  const o = m.createOscillator();
  const filter = m.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 400;
  const g = m.createGain();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(frequenz, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.05, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
  o.connect(filter);
  filter.connect(g);
  g.connect(KLANG.haupt);
  o.start(t);
  o.stop(t + 0.25);
}

/* ---------- Die Burg-Musik ---------- */
function rahmentrommel(t, betont) {
  const m = KLANG.maschine;
  const o = m.createOscillator();
  const g = m.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(betont ? 110 : 150, t);
  o.frequency.exponentialRampToValueAtTime(60, t + 0.15);
  g.gain.setValueAtTime(betont ? 0.16 : 0.08, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
  o.connect(g);
  g.connect(KLANG.haupt);
  o.start(t);
  o.stop(t + 0.25);
  rausch(t, 0.05, 'bandpass', 900, betont ? 0.03 : 0.015);
}

/* Ein gezupfter Ton: schnell laut, dann weich ausklingend */
function zupfen(t, frequenz, laut, dauer) {
  const m = KLANG.maschine;
  const o = m.createOscillator();
  const filter = m.createBiquadFilter();
  const g = m.createGain();
  o.type = 'triangle';
  o.frequency.setValueAtTime(frequenz, t);
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(frequenz * 5, t);
  filter.frequency.exponentialRampToValueAtTime(frequenz * 1.5, t + 0.15);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(laut || 0.035, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + (dauer || 0.45));
  o.connect(filter);
  filter.connect(g);
  g.connect(KLANG.haupt);
  o.start(t);
  o.stop(t + (dauer || 0.45) + 0.05);
}

function bordun(t, frequenz) {
  const m = KLANG.maschine;
  const o = m.createOscillator();
  const filter = m.createBiquadFilter();
  const g = m.createGain();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(frequenz, t);
  filter.type = 'lowpass';
  filter.frequency.value = 260;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.025, t + 0.3);
  g.gain.exponentialRampToValueAtTime(0.0001, t + BEAT_SEKUNDEN * 4);
  o.connect(filter);
  filter.connect(g);
  g.connect(KLANG.haupt);
  o.start(t);
  o.stop(t + BEAT_SEKUNDEN * 4 + 0.05);
}

/* Ein kurzes Rauschen durch einen Filter (Surren, Wumms, Wind …) */
function rausch(t, dauer, typ, frequenz, laut, bisFrequenz) {
  const m = KLANG.maschine;
  if (!m || !KLANG.rauschen) return;
  const quelle = m.createBufferSource();
  quelle.buffer = KLANG.rauschen;
  const filter = m.createBiquadFilter();
  filter.type = typ;
  filter.frequency.setValueAtTime(frequenz, t);
  if (bisFrequenz) filter.frequency.exponentialRampToValueAtTime(bisFrequenz, t + dauer);
  const g = m.createGain();
  g.gain.setValueAtTime(laut, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
  quelle.connect(filter);
  filter.connect(g);
  g.connect(KLANG.haupt);
  quelle.start(t);
  quelle.stop(t + dauer + 0.02);
}

function burgSchlag(t, nr) {
  rahmentrommel(t, nr % 4 === 0);
  if (nr % 4 === 2) rahmentrommel(t + BEAT_SEKUNDEN * 0.75, false);
  for (let i = 0; i < 2; i++) {
    const ton = BURG_MELODIE[(nr * 2 + i) % BURG_MELODIE.length];
    if (ton) zupfen(t + i * BEAT_SEKUNDEN / 2, ton, 0.03);
  }
  if (nr % 4 === 0) bordun(t, BURG_BORDUN[(nr / 4) % BURG_BORDUN.length]);
}

/* Wir planen immer ein Stückchen voraus — so stolpert der Takt
   nicht, auch wenn der Browser mal kurz beschäftigt ist. */
function planeBeat() {
  const m = KLANG.maschine;
  if (!m) return;
  while (KLANG.naechsterSchlag < m.currentTime + 0.3) {
    const t = KLANG.naechsterSchlag;
    if (KLANG.an) {
      try {
        if (KLANG.welt === 'burg') {
          burgSchlag(t, KLANG.schlagNr);
        } else {
          bassdrum(t);
          hihat(t + BEAT_SEKUNDEN / 2);
          if (KLANG.schlagNr % 2 === 0) bassnote(t + BEAT_SEKUNDEN / 2, BASSLINIE[(KLANG.schlagNr / 2) % BASSLINIE.length]);
        }
      } catch (e) { /* egal */ }
    }
    KLANG.naechsterSchlag += BEAT_SEKUNDEN;
    KLANG.schlagNr++;
  }
}

function starteBeat() {
  const m = klangMaschine();
  if (!m || KLANG.beatUhr) return;
  if (m.state === 'suspended' && m.resume) m.resume();
  KLANG.naechsterSchlag = m.currentTime + 0.1;
  KLANG.schlagNr = 0;
  KLANG.beatUhr = setInterval(planeBeat, 100);
}

function stoppeBeat() {
  if (KLANG.beatUhr) clearInterval(KLANG.beatUhr);
  KLANG.beatUhr = null;
}

/* ---------- Töne zu den Ereignissen im Spiel ---------- */
function tonFuer(e) {
  const m = KLANG.maschine;
  if (!m || !KLANG.an) return;
  if (KLANG.welt === 'burg' && tonFuerBurg(e, m.currentTime)) return;
  const jetzt = m.currentTime;
  switch (e.art) {
    case 'schuss':
    case 'blitz':
    case 'disco':
    case 'konfetti':
    case 'antenne':
    case 'spulen':
    case 'prisma':
    case 'blase':
      // Viele Türme = viele Schüsse. Höchstens ~12 Pieps pro Sekunde.
      if (jetzt - KLANG.letzterSchuss < 0.08) return;
      KLANG.letzterSchuss = jetzt;
      // Der Prisma-Strahl summt höher, je heißer er wird
      if (e.art === 'prisma') piep(520 + e.hitze * 140, 0.05, 'sine', 0.012);
      if (e.art === 'blase')  { piep(600, 0.06, 'sine', 0.03); piep(900, 0.08, 'sine', 0.025, jetzt + 0.05); }
      if (e.art === 'schuss') piep(1200, 0.04, 'square', 0.012);
      if (e.art === 'blitz')  piep(300, 0.08, 'sawtooth', 0.02);
      if (e.art === 'disco')  piep(880, 0.08, 'triangle', 0.025);
      if (e.art === 'konfetti') { piep(160, 0.08, 'square', 0.03); piep(1320, 0.06, 'triangle', 0.02, jetzt + 0.05); }
      if (e.art === 'antenne') piep(1760, 0.07, 'sine', 0.03);
      if (e.art === 'spulen') { piep(900, 0.05, 'sawtooth', 0.015); piep(600, 0.07, 'sawtooth', 0.015, jetzt + 0.05); }
      break;
    case 'entstoert': {
      const ton = [523, 587, 659, 784, 880][Math.floor(Math.random() * 5)];
      piep(ton, 0.12, 'triangle', 0.04);
      break;
    }
    case 'kern':
      piep(180, 0.2, 'triangle', 0.07);
      break;
    case 'schild':
      piep(1400, 0.05, 'triangle', 0.03);
      piep(700, 0.08, 'triangle', 0.02, jetzt + 0.04);
      break;
    case 'heilen':
      piep(660, 0.1, 'sine', 0.015);
      piep(880, 0.12, 'sine', 0.015, jetzt + 0.08);
      break;
    case 'ertrag':
      piep(1047, 0.06, 'square', 0.02);
      piep(1568, 0.1, 'square', 0.02, jetzt + 0.06);
      break;
    case 'gebaut':
      piep(440, 0.08, 'square', 0.03);
      piep(660, 0.1, 'square', 0.03, jetzt + 0.07);
      break;
    case 'verbessert':
      piep(523, 0.08, 'square', 0.03);
      piep(659, 0.08, 'square', 0.03, jetzt + 0.07);
      piep(784, 0.12, 'square', 0.03, jetzt + 0.14);
      break;
    case 'verkauft':
      piep(784, 0.08, 'triangle', 0.03);
      piep(523, 0.12, 'triangle', 0.03, jetzt + 0.08);
      break;
    case 'welle':
      piep(392, 0.12, 'sawtooth', 0.03);
      piep(523, 0.12, 'sawtooth', 0.03, jetzt + 0.12);
      piep(659, 0.2, 'sawtooth', 0.03, jetzt + 0.24);
      break;
    case 'tempo':
      // Schneller: kurz hoch, langsamer: kurz runter
      if (e.tempo > 1) [523, 784].forEach(function (f, i) { piep(f, 0.08, 'square', 0.025, jetzt + i * 0.07); });
      else [784, 523].forEach(function (f, i) { piep(f, 0.08, 'triangle', 0.025, jetzt + i * 0.07); });
      break;
    case 'pegel':
      // Hoch: ein aufsteigendes Wusch, runter: zwei weiche Töne abwärts (nach dem »geschafft«-Jingle)
      if (e.hoch) [392, 523, 659, 880, 1175].forEach(function (f, i) { piep(f, 0.09, 'sawtooth', 0.025, jetzt + 0.5 + i * 0.06); });
      else [659, 494].forEach(function (f, i) { piep(f, 0.14, 'triangle', 0.03, jetzt + 0.5 + i * 0.12); });
      break;
    case 'geschafft':
      [523, 659, 784, 1047].forEach(function (f, i) { piep(f, 0.15, 'triangle', 0.045, jetzt + i * 0.1); });
      break;
    case 'gewonnen':
      [523, 659, 784, 1047, 784, 1047].forEach(function (f, i) { piep(f, 0.22, 'triangle', 0.05, jetzt + i * 0.15); });
      break;
    case 'verloren':
      [523, 440, 392, 330].forEach(function (f, i) { piep(f, 0.25, 'triangle', 0.04, jetzt + i * 0.2); });
      break;
    case 'signal':
    case 'geschenkt':
      piep(988, 0.08, 'sine', 0.04);
      piep(1319, 0.12, 'sine', 0.04, jetzt + 0.08);
      break;
  }
}

/* Die Burg klingt nach Holz, Eisen und Gold. Gibt true zurück, wenn
   das Ereignis hier seinen Ton bekommen hat (sonst klingt es wie in Neon). */
function tonFuerBurg(e, jetzt) {
  try {
    switch (e.art) {
      case 'schuss': case 'blitz': case 'disco': case 'konfetti': case 'antenne':
      case 'spulen': case 'prisma': case 'blase':
        if (jetzt - KLANG.letzterSchuss < 0.08) return true;
        KLANG.letzterSchuss = jetzt;
        if (e.art === 'schuss') rausch(jetzt, 0.07, 'highpass', 2500, 0.025);                       // Pfeil surrt
        if (e.art === 'antenne') { zupfen(jetzt, 110, 0.05, 0.25); rausch(jetzt, 0.1, 'bandpass', 600, 0.03); }   // Balliste
        if (e.art === 'disco') zupfen(jetzt, 220, 0.03, 0.2);                                         // Armbrust-Sehnen
        if (e.art === 'konfetti') { piep(70, 0.2, 'sine', 0.08); rausch(jetzt, 0.18, 'lowpass', 500, 0.05); }     // Kanone
        if (e.art === 'blitz') rausch(jetzt, 0.12, 'bandpass', 3000, 0.03, 600);                      // Donnerknistern
        if (e.art === 'prisma') rausch(jetzt, 0.08, 'lowpass', 900 + e.hitze * 300, 0.02);           // Feuer faucht
        if (e.art === 'blase') { piep(520, 0.05, 'triangle', 0.025); piep(380, 0.07, 'triangle', 0.02, jetzt + 0.05); }   // Netz
        if (e.art === 'spulen') rausch(jetzt, 0.35, 'bandpass', 400, 0.04, 1800);                    // Windstoß
        return true;
      case 'entstoert':                                                                              // Münze klimpert
        piep(1568, 0.06, 'square', 0.012);
        piep(2093, 0.12, 'sine', 0.025, jetzt + 0.05);
        return true;
      case 'kern':
        piep(98, 0.25, 'triangle', 0.08);
        rausch(jetzt, 0.2, 'bandpass', 1200, 0.03);
        return true;
      case 'puls':                                                                                   // Eis klirrt (nicht bei jedem Turm)
        if (jetzt - (KLANG.letzterPuls || 0) < 0.9) return true;
        KLANG.letzterPuls = jetzt;
        piep(2637, 0.05, 'sine', 0.012);
        piep(3136, 0.06, 'sine', 0.01, jetzt + 0.03);
        return true;
      case 'welle':                                                                                  // Horn ruft
        [293.7, 440, 587.3].forEach(function (f, i) { hornTon(jetzt + i * 0.18, f, i === 2 ? 0.5 : 0.18); });
        return true;
      case 'gebaut':
        rausch(jetzt, 0.08, 'lowpass', 700, 0.05);
        zupfen(jetzt + 0.05, 392, 0.04, 0.3);
        return true;
      case 'verbessert':
        [392, 493.9, 587.3].forEach(function (f, i) { zupfen(jetzt + i * 0.08, f, 0.04, 0.35); });
        return true;
      case 'ertrag':
        [1568, 1760, 2093].forEach(function (f, i) { piep(f, 0.08, 'sine', 0.02, jetzt + i * 0.06); });
        return true;
      case 'geschafft':
        [293.7, 370, 440, 587.3].forEach(function (f, i) { zupfen(jetzt + i * 0.1, f, 0.05, 0.5); });
        return true;
      case 'gewonnen':
        [293.7, 370, 440, 587.3, 440, 587.3].forEach(function (f, i) { hornTon(jetzt + i * 0.16, f, 0.2); });
        return true;
      case 'verloren':
        [440, 392, 349.2, 293.7].forEach(function (f, i) { zupfen(jetzt + i * 0.22, f, 0.05, 0.6); });
        return true;
    }
  } catch (fehler) { return true; }
  return false;
}

function hornTon(t, frequenz, dauer) {
  const m = KLANG.maschine;
  const o = m.createOscillator();
  const filter = m.createBiquadFilter();
  const g = m.createGain();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(frequenz * 0.97, t);
  o.frequency.linearRampToValueAtTime(frequenz, t + 0.04);
  filter.type = 'lowpass';
  filter.frequency.value = 1100;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.03, t + 0.03);
  g.gain.setValueAtTime(0.03, t + dauer * 0.7);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
  o.connect(filter);
  filter.connect(g);
  g.connect(KLANG.haupt);
  o.start(t);
  o.stop(t + dauer + 0.05);
}

function tonFehler() { piep(220, 0.15, 'triangle', 0.04); }
