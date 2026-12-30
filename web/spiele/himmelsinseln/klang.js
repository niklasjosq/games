/* ============================================================
   HIMMELSINSELN — Musik und Töne, ganz ohne Sound-Dateien.

   Jede Landschaft hat ihre eigene kleine Melodie (STUECKE): eine Stimme
   zum Zupfen, eine tiefe darunter. Wird gekämpft, kommt eine Trommel
   dazu. Nichts davon ist laut oder erschreckend.

   Geht im Browser kein Ton, läuft das Spiel trotzdem.
   ============================================================ */

const KLANG = { an: true, maschine: null, haupt: null, rauschen: null, uhr: null, stueck: null, naechster: 0, nr: 0, kampf: false, zuletzt: {} };

/* melodie: Halbtöne über dem Grundton (null = Pause), je ein Achtel.
   bass: ein Ton pro halbem Takt. */
const STUECKE = {
  lager:  { tempo: 0.27, grund: 293.7, art: 'triangle', laut: 0.034, trommel: 0.05,
            melodie: [0, null, 4, 7, 9, 7, 4, null, 2, null, 5, 9, 7, 5, 2, null, 0, null, 4, 7, 12, 9, 7, 4, 5, 4, 2, null, 0, null, null, null], bass: [0, 0, 5, 5, 0, 0, 7, 0] },
  ruhig:  { tempo: 0.3, grund: 261.6, art: 'triangle', laut: 0.03, trommel: 0,
            melodie: [0, null, null, 7, null, 4, null, null, 9, null, 7, null, 4, null, 2, null, 5, null, null, 9, null, 7, null, null, 4, null, 2, null, 0, null, null, null], bass: [0, 9, 5, 7, 5, 0, 7, 0] },
  hoehle: { tempo: 0.36, grund: 220, art: 'sine', laut: 0.04, trommel: 0,
            melodie: [0, null, null, null, 3, null, null, null, 7, null, null, 10, null, null, null, null, 8, null, null, null, 7, null, null, null, 3, null, null, 2, null, null, null, null], bass: [0, 0, 8, 8, 3, 3, 7, 7] },
  sturm:  { tempo: 0.24, grund: 220, art: 'triangle', laut: 0.034, trommel: 0.07,
            melodie: [0, null, 7, null, 8, 7, 3, null, 5, null, 3, 2, 0, null, null, null, 0, null, 7, null, 12, 10, 8, null, 7, null, 8, 7, 3, 2, 0, null], bass: [0, 0, 5, 0, 0, 8, 7, 0] },
  wald:   { tempo: 0.29, grund: 246.9, art: 'sine', laut: 0.045, trommel: 0.03,
            melodie: [0, null, 7, null, 4, null, 7, 9, null, null, 12, null, 9, null, 7, null, 5, null, 9, null, 12, null, 14, 12, null, null, 9, null, 7, null, 4, null], bass: [0, 0, 9, 9, 5, 5, 7, 7] },
  uhrwerk: { tempo: 0.23, grund: 293.7, art: 'triangle', laut: 0.034, trommel: 0.045, tick: true,
            melodie: [0, 7, null, 7, 4, 7, null, 7, 2, 7, null, 7, 5, 4, 2, null, 0, 7, null, 7, 9, 7, null, 4, 5, null, 2, null, 0, null, null, null], bass: [0, 0, 7, 7, 0, 9, 7, 0] },
  eis:    { tempo: 0.31, grund: 329.6, art: 'sine', laut: 0.04, trommel: 0.02,
            melodie: [0, null, null, 7, null, null, 3, null, 10, null, null, 7, null, null, null, null, 8, null, null, 5, null, null, 3, null, 2, null, null, 7, null, null, null, null], bass: [0, 0, 3, 3, 8, 8, 7, 7] }
};

function klangMaschine() {
  if (KLANG.maschine) return KLANG.maschine;
  try {
    const Maschine = window.AudioContext || window.webkitAudioContext;
    if (!Maschine) return null;
    KLANG.maschine = new Maschine();
    KLANG.haupt = KLANG.maschine.createGain();
    KLANG.haupt.gain.value = KLANG.an ? 0.6 : 0;
    KLANG.haupt.connect(KLANG.maschine.destination);
    const laenge = Math.floor(KLANG.maschine.sampleRate * 0.6);
    KLANG.rauschen = KLANG.maschine.createBuffer(1, laenge, KLANG.maschine.sampleRate);
    const daten = KLANG.rauschen.getChannelData(0);
    for (let i = 0; i < laenge; i++) daten[i] = Math.random() * 2 - 1;
  } catch (e) { KLANG.maschine = null; }
  return KLANG.maschine;
}
function setzeKlang(an) {
  KLANG.an = !!an;
  if (KLANG.haupt) KLANG.haupt.gain.value = KLANG.an ? 0.6 : 0;
}

/* Ein Ton: von Frequenz a nach b gleitend, weich ausklingend */
function ton(a, b, dauer, art, laut, spaeter) {
  const m = KLANG.maschine;
  if (!m || !KLANG.an) return;
  try {
    const t = m.currentTime + (spaeter || 0), o = m.createOscillator(), g = m.createGain();
    o.type = art || 'triangle';
    o.frequency.setValueAtTime(a, t);
    if (b && b !== a) o.frequency.exponentialRampToValueAtTime(b, t + dauer);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(laut || 0.05, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    o.connect(g); g.connect(KLANG.haupt);
    o.start(t); o.stop(t + dauer + 0.03);
  } catch (e) { /* kein Ton? Nicht schlimm. */ }
}
/* Ein Rauschen (Wind, Schlag, Hagel) */
function rausch(dauer, filterArt, frequenz, laut, spaeter) {
  const m = KLANG.maschine;
  if (!m || !KLANG.an || !KLANG.rauschen) return;
  try {
    const t = m.currentTime + (spaeter || 0), q = m.createBufferSource(), f = m.createBiquadFilter(), g = m.createGain();
    q.buffer = KLANG.rauschen; f.type = filterArt; f.frequency.value = frequenz;
    g.gain.setValueAtTime(laut, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    q.connect(f); f.connect(g); g.connect(KLANG.haupt);
    q.start(t); q.stop(t + dauer + 0.02);
  } catch (e) { /* egal */ }
}
function akkord(toene, abstand, dauer, laut) { toene.forEach(function (f, i) { ton(f, f, dauer, 'triangle', laut, i * abstand); }); }

/* ---------- Musik ---------- */
function starteMusik(name) {
  if (!klangMaschine()) return;
  if (KLANG.maschine.state === 'suspended') KLANG.maschine.resume();
  if (KLANG.stueck === name && KLANG.uhr) return;
  KLANG.stueck = STUECKE[name] ? name : 'ruhig';
  KLANG.nr = 0;
  KLANG.naechster = KLANG.maschine.currentTime + 0.1;
  if (!KLANG.uhr) KLANG.uhr = setInterval(planeMusik, 120);
}
function stoppeMusik() { if (KLANG.uhr) clearInterval(KLANG.uhr); KLANG.uhr = null; KLANG.stueck = null; KLANG.kampf = false; }
function planeMusik() {
  const m = KLANG.maschine;
  if (!m || !KLANG.stueck) return;
  if (!KLANG.an || m.state !== 'running') { KLANG.naechster = m.currentTime + 0.1; return; }
  if (KLANG.naechster < m.currentTime - 1) KLANG.naechster = m.currentTime + 0.05;
  const S = STUECKE[KLANG.stueck];
  while (KLANG.naechster < m.currentTime + 0.35) {
    const ab = KLANG.naechster - m.currentTime, n = KLANG.nr % S.melodie.length, h = S.melodie[n];
    if (h !== null) ton(S.grund * Math.pow(2, h / 12), 0, S.tempo * 3, S.art, S.laut, Math.max(0, ab));
    if (n % 4 === 0) { const b = S.bass[(n / 4) % S.bass.length]; ton(S.grund / 4 * Math.pow(2, b / 12), 0, S.tempo * 3.6, 'triangle', 0.045, Math.max(0, ab)); }
    if (S.tick) ton(n % 2 ? 1700 : 2100, 0, 0.03, 'square', 0.008, Math.max(0, ab));      // die Stadt tickt
    const trommel = Math.max(S.trommel, KLANG.kampf ? 0.12 : 0);
    if (trommel && n % 4 === 0) ton(120, 45, 0.16, 'sine', trommel, Math.max(0, ab));
    if (KLANG.kampf && n % 4 === 2) rausch(0.05, 'highpass', 6000, 0.02, Math.max(0, ab));
    KLANG.naechster += S.tempo;
    KLANG.nr++;
  }
}

/* ---------- Töne zu den Ereignissen ---------- */
function selten(name, sek) {
  const jetzt = KLANG.maschine ? KLANG.maschine.currentTime : 0;
  if (KLANG.zuletzt[name] !== undefined && jetzt - KLANG.zuletzt[name] < sek) return false;
  KLANG.zuletzt[name] = jetzt;
  return true;
}
const TOENE = {
  hieb: function () { if (selten('hieb', 0.06)) { rausch(0.08, 'bandpass', 1400, 0.09); ton(190, 90, 0.08, 'square', 0.02); } },
  schuss: function (e) {
    if (!selten('schuss' + e.geschoss, 0.07)) return;
    if (e.geschoss === 'pfeil') { rausch(0.09, 'highpass', 2600, 0.05); ton(520, 240, 0.07, 'triangle', 0.03); }
    else if (e.geschoss === 'blitz' || e.geschoss === 'funke') ton(900, 300, 0.12, 'sawtooth', 0.018);
    else if (e.geschoss === 'feder') { rausch(0.08, 'highpass', 3500, 0.04); ton(1500, 1900, 0.07, 'sine', 0.025); }
    else if (e.geschoss === 'schraube') { ton(260, 520, 0.06, 'square', 0.03); rausch(0.05, 'bandpass', 2000, 0.05); }
    else if (e.geschoss === 'note') { const f = [523, 587, 659, 784, 880][Math.floor(Math.random() * 5)]; ton(f, 0, 0.22, 'triangle', 0.045); }
    else ton(660, 990, 0.12, 'sine', 0.035);
  },
  treffer: function (e) { if (selten('treffer', 0.07)) ton(e.grund ? 260 : 330, e.grund ? 240 : 150, 0.07, e.grund ? 'sine' : 'square', 0.022); },
  abgeprallt: function () { if (selten('prall', 0.15)) ton(1250, 1100, 0.18, 'sine', 0.04); },
  autsch: function (e, ich) { if (e.held === ich) ton(240, 110, 0.16, 'square', 0.045); },
  ko: function () { akkord([392, 330, 262, 196], 0.12, 0.3, 0.05); },
  auf: function () { akkord([392, 523, 659], 0.07, 0.25, 0.05); },
  heilung: function (e) { if (e.wert > 5 && selten('heil', 0.3)) akkord([523, 659, 784], 0.06, 0.3, 0.035); },
  besiegt: function (e) { if (HIMMEL.WESEN[e.typ].gross) { ton(160, 40, 0.9, 'sawtooth', 0.09); rausch(0.8, 'lowpass', 500, 0.2); akkord([392, 494, 587, 784], 0.12, 0.6, 0.06); } else if (selten('weg', 0.05)) { ton(420, 120, 0.16, 'triangle', 0.05); rausch(0.14, 'bandpass', 900, 0.05); } },
  stufe: function (e, ich) { if (e.held === ich) akkord([523, 659, 784, 1047, 1319], 0.09, 0.5, 0.06); },
  kette: function () { for (let i = 0; i < 4; i++) ton(1400 - i * 160, 500, 0.09, 'sawtooth', 0.03, i * 0.05); },
  sprung: function () { rausch(0.25, 'bandpass', 1500, 0.1); },
  faehigkeit: function (e) {
    if (e.was === 'schildwall') akkord([196, 294, 392], 0.03, 0.5, 0.05);
    if (e.was === 'donnerruf') { ton(130, 60, 0.6, 'sawtooth', 0.09); rausch(0.5, 'lowpass', 400, 0.18); }
    if (e.was === 'eiswolke') { rausch(0.6, 'highpass', 4000, 0.05); akkord([1175, 988, 880], 0.08, 0.4, 0.025); }
    if (e.was === 'sturmfalke') { ton(1900, 2600, 0.18, 'sine', 0.05); ton(2500, 1500, 0.3, 'sine', 0.05, 0.18); }
    if (e.was === 'blitzturm') { for (let i = 0; i < 3; i++) ton(400 + i * 150, 0, 0.06, 'square', 0.035, i * 0.08); ton(700, 1500, 0.2, 'sawtooth', 0.03, 0.26); }
    if (e.was === 'knallkapsel') ton(500, 900, 0.3, 'triangle', 0.045);
    if (e.was === 'wirbeltanz') { rausch(0.35, 'bandpass', 1800, 0.13); ton(400, 900, 0.3, 'triangle', 0.04); }
    if (e.was === 'nebelschritt') { rausch(0.5, 'lowpass', 1500, 0.1); ton(800, 300, 0.4, 'sine', 0.035); }
    if (e.was === 'mutlied') [523, 659, 784, 1047, 784, 1047].forEach(function (f, i) { ton(f, 0, 0.24, 'triangle', 0.055, i * 0.11); });
    if (e.was === 'schlaflied') [659, 587, 523, 440, 392].forEach(function (f, i) { ton(f, 0, 0.45, 'sine', 0.05, i * 0.19); });
    if (e.was === 'aufwind') akkord([440, 554, 659, 880], 0.05, 0.5, 0.045);
  },
  einschlag: function (e) { if (selten('einschlag', 0.08)) { rausch(0.3, 'lowpass', e.zone === 'stoss' ? 350 : 1200, 0.16); ton(e.zone === 'stoss' ? 90 : 300, 50, 0.25, 'sine', 0.12); } },
  wach: function () { if (selten('wach', 0.5)) ton(330, 520, 0.14, 'square', 0.03); },
  stampft: function () { ton(70, 100, 0.9, 'sawtooth', 0.05); },
  zielt: function () { ton(110, 190, 0.8, 'sawtooth', 0.05); },
  prallt: function () { rausch(0.4, 'lowpass', 500, 0.25); ton(110, 40, 0.5, 'sine', 0.2); },
  phase: function () { ton(90, 180, 1, 'sawtooth', 0.08); },
  schildbricht: function () { rausch(0.7, 'highpass', 2500, 0.16); akkord([1568, 1175, 784, 523], 0.06, 0.4, 0.06); },
  sturz: function () { ton(2200, 500, 0.22, 'sine', 0.06); rausch(0.2, 'bandpass', 1300, 0.14, 0.16); },
  pick: function () { if (selten('pick', 0.2)) ton(1700, 1200, 0.07, 'sine', 0.03); },
  ausdemnebel: function () { ton(300, 1200, 0.14, 'triangle', 0.06); },
  ruft: function () { ton(150, 260, 0.35, 'sawtooth', 0.05); ton(150, 260, 0.35, 'sawtooth', 0.05, 0.4); },
  fliegtauf: function () { for (let i = 0; i < 3; i++) rausch(0.25, 'lowpass', 700, 0.16, i * 0.28); },
  atmet: function () { rausch(1.1, 'highpass', 2200, 0.08); ton(130, 240, 0.9, 'sawtooth', 0.04); },
  landet: function () { rausch(0.4, 'lowpass', 400, 0.22); },
  weich: function () { rausch(0.6, 'highpass', 3000, 0.08); akkord([392, 523, 784], 0.07, 0.4, 0.05); },
  verglueht: function () { rausch(0.5, 'highpass', 2600, 0.08); },
  spiegel: function () { ton(1500, 1700, 0.12, 'sine', 0.045); rausch(0.05, 'bandpass', 900, 0.08); },
  augeauf: function () { akkord([659, 988, 1319], 0.08, 0.5, 0.05); },
  augezu: function () { if (selten('augezu', 0.3)) ton(660, 440, 0.2, 'sine', 0.03); },
  hebelzurueck: function () { ton(320, 180, 0.12, 'square', 0.05); },
  folgt: function () { ton(1800, 2300, 0.08, 'sine', 0.05); ton(2000, 2600, 0.09, 'sine', 0.05, 0.12); },
  gebracht: function () { akkord([659, 784, 988, 1319], 0.07, 0.35, 0.05); },
  friert: function (e, ich) { if (e.fuer === ich) akkord([1175, 1109, 1047], 0.09, 0.4, 0.035); },
  gold: function () { if (selten('gold', 0.06)) { ton(1319, 0, 0.08, 'square', 0.022); ton(1760, 0, 0.16, 'square', 0.022, 0.06); } },
  truhe: function () { akkord([392, 523, 659, 784, 1047], 0.08, 0.5, 0.055); },
  fund: function () { akkord([784, 988, 1319], 0.06, 0.3, 0.045); },
  schluessel: function () { akkord([1047, 1319, 1568], 0.07, 0.25, 0.045); },
  hebel: function () { ton(200, 320, 0.1, 'square', 0.05); rausch(0.06, 'bandpass', 800, 0.1); },
  platte: function (e) { ton(e.an ? 180 : 140, e.an ? 120 : 170, 0.1, 'square', 0.04); },
  rune: function () { ton(440, 466, 0.2, 'sine', 0.05); rausch(0.15, 'lowpass', 500, 0.06); },
  falsch: function () { ton(220, 150, 0.25, 'square', 0.05); ton(160, 110, 0.3, 'square', 0.05, 0.18); },
  oeffnet: function () { rausch(0.7, 'lowpass', 600, 0.12); ton(100, 160, 0.6, 'triangle', 0.08); akkord([523, 784], 0.12, 0.4, 0.04); },
  lift: function (e) { if (e.look === 'pilz') { ton(160, 620, 0.32, 'triangle', 0.12); ton(320, 900, 0.3, 'sine', 0.05, 0.06); return; } rausch(0.7, 'bandpass', 1100, 0.14); ton(260, 780, 0.6, 'sine', 0.05); },
  feuer: function () { rausch(0.5, 'lowpass', 900, 0.16); ton(180, 360, 0.3, 'triangle', 0.05); },
  ableiter: function () { ton(300, 1200, 0.3, 'sawtooth', 0.04); },
  erlischt: function () { ton(700, 200, 0.3, 'triangle', 0.04); },
  lager: function () { akkord([330, 415, 494, 659], 0.09, 0.6, 0.045); },
  gerettet: function () { akkord([523, 659, 784, 1047], 0.08, 0.4, 0.05); },
  questfertig: function () { akkord([587, 740, 880, 1175], 0.09, 0.45, 0.05); },
  welle: function () { ton(147, 0, 0.8, 'sawtooth', 0.05); ton(220, 0, 0.8, 'sawtooth', 0.04, 0.25); },
  verteidigt: function () { akkord([392, 523, 659, 784], 0.1, 0.6, 0.06); },
  herztreffer: function () { if (selten('herz', 0.4)) ton(880, 440, 0.16, 'square', 0.03); },
  zurueck: function () { akkord([330, 294, 262], 0.16, 0.5, 0.05); },
  trank: function () { for (let i = 0; i < 4; i++) ton(300 + i * 90, 420 + i * 90, 0.09, 'sine', 0.06, i * 0.08); },
  geschenk: function () { akkord([659, 880], 0.08, 0.3, 0.05); },
  signal: function () { ton(880, 1100, 0.12, 'sine', 0.05); },
  ping: function () { ton(988, 0, 0.12, 'sine', 0.06); ton(988, 0, 0.2, 'sine', 0.06, 0.16); },
  geschafft: function () { akkord([523, 659, 784, 1047, 784, 1047, 1319], 0.14, 0.7, 0.06); },
  knopf: function () { ton(620, 760, 0.06, 'triangle', 0.035); }
};
function tonFuer(e, ich) {
  if (!KLANG.maschine || !KLANG.an || !Object.prototype.hasOwnProperty.call(TOENE, e.art)) return;
  TOENE[e.art](e, ich);
}
