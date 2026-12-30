/* ============================================================
   HIMMELSINSELN — woher kommt das Spiel?

   Die Seite malt immer nur, was eine »Quelle« ihr gibt. Es gibt zwei
   mit denselben Funktionen:

     QuelleLokal  — rechnet die Regeln selbst, hier im Browser
                    (allein spielen, auch ganz ohne Server)
     QuelleNetz   — bekommt alles vom Heimserver (steht in netz.js)

   Beide legen ihre Ansichten in einen PUFFER. Gerechnet wird 20-mal
   pro Sekunde, gemalt 60-mal — dazwischen rechnen wir weich.

   Diese Datei kennt keine Seite und keine Leinwand.
   ============================================================ */

const PUFFER_GROESSE = 40;
const SPRUNG_WEITE = 2.2;         // weiter als das in einem Schritt: ein Windlift, kein Laufen

function neuerPuffer() { return { bilder: [], ereignisse: [] }; }

function pufferRein(puffer, zeit, ansicht, ereignisse) {
  puffer.bilder.push({ zeit: zeit, ansicht: ansicht });
  while (puffer.bilder.length > PUFFER_GROESSE) puffer.bilder.shift();
  for (const e of ereignisse || []) puffer.ereignisse.push({ zeit: zeit, e: e });
}

function neuesteAnsicht(puffer) {
  return puffer.bilder.length ? puffer.bilder[puffer.bilder.length - 1].ansicht : null;
}

/* Alles, was sich bewegt, zwischen zwei Ansichten weich rechnen.
   Alles andere (Herzen, Stufe, k. o. …) kommt vom neueren Bild. */
function weicheListe(alt, neu, anteil) {
  const vorher = {};
  for (const a of alt) vorher[a.id] = a;
  return neu.map(function (n) {
    const a = vorher[n.id];
    if (!a || Math.abs(a.x - n.x) > SPRUNG_WEITE || Math.abs(a.y - n.y) > SPRUNG_WEITE) return n;
    const w = Object.assign({}, n);
    w.x = a.x + (n.x - a.x) * anteil;
    w.y = a.y + (n.y - a.y) * anteil;
    w.laeuft = Math.abs(n.x - a.x) + Math.abs(n.y - a.y) > 0.02;
    return w;
  });
}

/* Das Bild zur Zeit »zeit«. Nach vorne raten wir nie: liegt die Zeit
   hinter der neuesten Ansicht, bleibt alles dort stehen. */
function ansichtBei(puffer, zeit) {
  const b = puffer.bilder;
  if (b.length === 0) return null;
  if (zeit >= b[b.length - 1].zeit) return b[b.length - 1].ansicht;
  if (zeit <= b[0].zeit) return b[0].ansicht;
  let i = b.length - 1;
  while (i > 0 && b[i - 1].zeit > zeit) i--;
  const alt = b[i - 1], neu = b[i];
  const anteil = (zeit - alt.zeit) / Math.max(0.0001, neu.zeit - alt.zeit);
  const bild = Object.assign({}, neu.ansicht);
  for (const liste of ['helden', 'wesen', 'schuesse', 'beute', 'begleiter']) {
    bild[liste] = weicheListe(alt.ansicht[liste] || [], neu.ansicht[liste] || [], anteil);
  }
  // Getragene Dinge bewegen sich mit dem, der sie trägt
  bild.o = Object.assign({}, neu.ansicht.o);
  // Küken und Welpen laufen selbst: auch sie sollen nicht ruckeln
  for (const id of Object.keys(bild.o)) {
    const n = bild.o[id], a = alt.ansicht.o[id];
    if (!Array.isArray(n) || !Array.isArray(a) || Math.hypot(n[0] - a[0], n[1] - a[1]) > 2) continue;
    bild.o[id] = [a[0] + (n[0] - a[0]) * anteil, a[1] + (n[1] - a[1]) * anteil].concat(n.slice(2));
  }
  for (const h of bild.helden) {
    if (h.traegt && Array.isArray(bild.o[h.traegt])) bild.o[h.traegt] = [h.x, h.y, h.id];
  }
  return bild;
}

/* Ereignisse, deren Zeit gekommen ist — sie sollen zu dem passen,
   was gerade zu sehen ist, und nicht schon vorher aufblitzen */
function faelligeEreignisse(puffer, zeit, ich) {
  const faellig = [];
  while (puffer.ereignisse.length && puffer.ereignisse[0].zeit <= zeit) {
    const e = puffer.ereignisse.shift().e;
    if (e.fuer === undefined || e.fuer === ich) faellig.push(e);
  }
  return faellig;
}

/* ============================================================
   QUELLE LOKAL — allein spielen, alles hier im Browser
   ============================================================ */
function QuelleLokal(level, spieler, seed, optionen) {
  this.H = HIMMEL;
  this.z = HIMMEL.neuesSpiel(level, [spieler], seed, optionen);
  this.ich = String(spieler.id);
  this.allein = true;
  this.akku = 0;
  this.pausiert = false;
  this.puffer = neuerPuffer();
  pufferRein(this.puffer, this.z.zeit, HIMMEL.ansicht(this.z), []);
}

/* Echte Zeit vergeht — die Regeln laufen in festen Schritten hinterher */
QuelleLokal.prototype.weiter = function (dtEcht) {
  if (this.pausiert || this.z.ergebnis) return;
  this.akku += Math.min(dtEcht, 0.25);
  const S = this.H.SCHRITT;
  for (let n = 0; this.akku >= S && n < 10; n++) {
    this.H.rechne(this.z);
    this.akku -= S;
    pufferRein(this.puffer, this.z.zeit, this.H.ansicht(this.z), this.H.nimmEreignisse(this.z));
  }
};

/* Gemalt wird einen Schritt hinter der Rechnung — so liegt das Bild
   immer zwischen zwei bekannten Ansichten. */
QuelleLokal.prototype.malZeit = function () {
  return this.z.ergebnis ? this.z.zeit : this.z.zeit - this.H.SCHRITT + this.akku;
};
QuelleLokal.prototype.bild = function () { return ansichtBei(this.puffer, this.malZeit()); };
QuelleLokal.prototype.neueste = function () { return neuesteAnsicht(this.puffer); };
QuelleLokal.prototype.ereignisse = function () { return faelligeEreignisse(this.puffer, this.malZeit(), this.ich); };
QuelleLokal.prototype.befehl = function (b) { return this.H.befehl(this.z, this.ich, b); };
/* Der eigene Held, wie er gerade ist (zum Speichern) */
QuelleLokal.prototype.meinHeld = function () { return this.z.helden[0].held; };
QuelleLokal.prototype.setzePause = function (an) { this.pausiert = !!an; };
QuelleLokal.prototype.verbunden = function () { return true; };
QuelleLokal.prototype.beende = function () {};
