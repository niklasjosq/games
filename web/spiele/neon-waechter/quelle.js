/* ============================================================
   NEON-WÄCHTER — woher kommt das Spiel?

   Die Seite malt immer nur das, was eine »Quelle« ihr gibt.
   Es gibt zwei Quellen mit denselben Funktionen:

     QuelleLokal  — rechnet die Regeln selbst, hier im Browser
                    (allein spielen, auch ganz ohne Server)
     QuelleNetz   — bekommt alles vom Heimserver (steht in netz.js)

   Beide legen ihre Ansichten in einen PUFFER. Daraus rechnen wir
   Zwischenbilder: die Regeln laufen nur 20-mal pro Sekunde, gemalt
   wird aber 60-mal — die Glitchies sollen trotzdem weich laufen.

   Diese Datei kennt keine Seite und keine Leinwand.
   ============================================================ */

/* ---------- Der Puffer ---------- */

const PUFFER_GROESSE = 40;

function neuerPuffer() {
  return { bilder: [], ereignisse: [] };
}

/* Eine neue Ansicht kommt rein, dazu ihre Ereignisse */
function pufferRein(puffer, ansicht, ereignisse) {
  puffer.bilder.push(ansicht);
  while (puffer.bilder.length > PUFFER_GROESSE) puffer.bilder.shift();
  for (const e of ereignisse || []) puffer.ereignisse.push({ zeit: ansicht.zeit, e: e });
}

function neuesteAnsicht(puffer) {
  return puffer.bilder.length ? puffer.bilder[puffer.bilder.length - 1] : null;
}

/* Die Glitchies zur Zeit »zeit« — zwischen zwei Ansichten wird
   weich gerechnet. Nach vorne raten wir nie: liegt die Zeit hinter
   der neuesten Ansicht, bleibt alles dort stehen. */
function glitchiesBei(puffer, zeit) {
  const b = puffer.bilder;
  if (b.length === 0) return [];
  if (zeit >= b[b.length - 1].zeit) return b[b.length - 1].glitchies;
  if (zeit <= b[0].zeit) return b[0].glitchies;

  let i = b.length - 1;
  while (i > 0 && b[i - 1].zeit > zeit) i--;
  const vorher = b[i - 1], nachher = b[i];
  const anteil = (zeit - vorher.zeit) / Math.max(0.0001, nachher.zeit - vorher.zeit);

  const alt = {};
  for (const g of vorher.glitchies) alt[g.id] = g;
  return nachher.glitchies.map(function (g) {
    const a = alt[g.id];
    if (!a || a.weg !== g.weg) return g;
    // Alles vom neueren Bild übernehmen (Schild, Licht, Blase …), nur s weich rechnen
    const weich = Object.assign({}, g);
    weich.s = a.s + (g.s - a.s) * anteil;
    return weich;
  });
}

/* Ereignisse, deren Zeit gekommen ist (sie sollen passen zu dem,
   was gerade zu sehen ist — nicht schon vorher aufblitzen) */
function faelligeEreignisse(puffer, zeit) {
  const faellig = [];
  while (puffer.ereignisse.length && puffer.ereignisse[0].zeit <= zeit) {
    faellig.push(puffer.ereignisse.shift().e);
  }
  return faellig;
}

/* ============================================================
   QUELLE LOKAL — allein spielen, alles hier im Browser
   ============================================================ */

/* startPegel: mit welchem 🔥 Glitch-Pegel es losgeht (aus koennen.js) */
function QuelleLokal(karte, spieler, seed, startPegel) {
  this.R = NEON_REGELN;
  this.z = this.R.neueRunde(karte, [spieler], seed, startPegel);
  this.startPegel = this.z.pegel;
  this.ich = String(spieler.id);
  this.allein = true;
  this.akku = 0;
  this.tempo = 1;
  this.pausiert = false;
  this.puffer = neuerPuffer();
  pufferRein(this.puffer, this.R.ansicht(this.z), []);
}

/* Echte Zeit vergeht — die Regeln laufen in festen Schritten hinterher */
QuelleLokal.prototype.weiter = function (dtEcht) {
  if (this.pausiert) return;
  this.akku += Math.min(dtEcht, 0.25) * this.tempo;
  const S = this.R.SCHRITT;
  for (let n = 0; this.akku >= S && n < 20; n++) {
    this.R.rechne(this.z, S);
    this.akku -= S;
    pufferRein(this.puffer, this.R.ansicht(this.z), this.R.nimmEreignisse(this.z));
  }
};

/* Gemalt wird einen Schritt hinter der Rechnung — so liegt das
   Bild immer zwischen zwei bekannten Ansichten. */
QuelleLokal.prototype.malZeit = function () {
  return this.z.zeit - this.R.SCHRITT + this.akku;
};

QuelleLokal.prototype.bild = function () {
  const zeit = this.malZeit();
  return { ansicht: neuesteAnsicht(this.puffer), glitchies: glitchiesBei(this.puffer, zeit), zeit: zeit };
};

QuelleLokal.prototype.ereignisse = function () {
  return faelligeEreignisse(this.puffer, this.malZeit());
};

/* Befehle wirken sofort; die Seite bekommt die Antwort direkt */
QuelleLokal.prototype.befehl = function (b) {
  const antwort = this.R.befehl(this.z, this.ich, b);
  // Die neue Lage gleich zeigen (z. B. der frisch gebaute Turm)
  const ansicht = this.R.ansicht(this.z);
  ansicht.zeit = neuesteAnsicht(this.puffer).zeit;
  this.puffer.bilder[this.puffer.bilder.length - 1] = ansicht;
  return antwort;
};

QuelleLokal.prototype.setzePause = function (an) { this.pausiert = !!an; };
/* 1×, 2×, 3× oder 4× so schnell (nur allein) */
const TEMPI = [1, 2, 3, 4];
QuelleLokal.prototype.setzeTempo = function (faktor) { this.tempo = TEMPI.indexOf(faktor) !== -1 ? faktor : 1; };
QuelleLokal.prototype.beende = function () {};
