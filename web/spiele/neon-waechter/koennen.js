/* ============================================================
   NEON-WÄCHTER — wie gut spielt dieses Kind?

   Jedes Profil merkt sich pro Karte, mit welchem 🔥 Glitch-Pegel es
   beim nächsten Mal anfängt. So muss ein geübtes Kind nicht jedes
   Mal bei 0 beginnen, und wer verloren hat, fängt leichter an.

     gewonnen → nächstes Mal 1 unter dem Pegel am Ende
     verloren → nächstes Mal 2 unter dem Pegel vom Start

   Warum nach einer Niederlage vom START aus? Am Anfang einer Runde
   sind die Wellen leicht, da steigt der Pegel fast immer. Wer erst
   spät verliert, hat am Ende oft noch einen hohen Pegel — würde man
   sich den merken, finge man wieder zu schwer an und verlöre wieder.

   Gäste und selbst gemalte Karten fangen immer bei 0 an.
   Im Heimnetz fängt das Team bei 0 an (dort gibt es keine Profile).
   Gespeichert wird unter p.<profil>.neon-waechter.pegel — wird das
   Profil gelöscht, ist das mit weg.
   ============================================================ */

/* Nach einem Sieg geht es höchstens so viele Stufen höher als beim letzten Start —
   wer einmal bis 🔥 10 heizt, fängt nicht gleich bei 9 an, sondern steigt Schritt für Schritt */
const KOENNEN_MAX_SPRUNG = 3;

/* Die Regel selbst — ohne Speicher, damit balance.js sie auch benutzt */
function naechsterStartPegel(start, ergebnis) {
  const max = typeof NEON_REGELN !== 'undefined' ? NEON_REGELN.PEGEL_MAX : 10;
  const vorher = Number.isInteger(start) ? start : 0;
  if (!ergebnis) return Math.min(max, Math.max(0, vorher));
  const ende = Number.isInteger(ergebnis.pegel) ? ergebnis.pegel : 0;
  const neu = ergebnis.gewonnen ? Math.min(ende - 1, vorher + KOENNEN_MAX_SPRUNG) : vorher - 2;
  return Math.min(max, Math.max(0, neu));
}

function koennenSchluessel() {
  const profil = typeof aktivesProfil === 'function' ? aktivesProfil() : null;
  return profil ? 'p.' + profil.id + '.neon-waechter.pegel' : null;
}

/* Alles Gemerkte — nur eingebaute Karten mit ganzen Zahlen, der Rest fällt raus */
function gemerktePegel() {
  const schluessel = koennenSchluessel();
  const gelesen = schluessel ? leseSpeicher(schluessel, {}) : {};
  const sauber = {};
  if (!gelesen || typeof gelesen !== 'object' || Array.isArray(gelesen)) return sauber;
  for (const id of Object.keys(gelesen)) {
    if (NEON_KARTEN.karteNachId(id) && Number.isInteger(gelesen[id])) sauber[id] = naechsterStartPegel(gelesen[id], null);
  }
  return sauber;
}

/* Mit welchem Pegel fängt dieses Kind auf dieser Karte an? */
function startPegelFuer(karteId) {
  if (typeof karteId !== 'string' || !NEON_KARTEN.karteNachId(karteId)) return 0;
  const gemerkt = gemerktePegel();
  return Object.prototype.hasOwnProperty.call(gemerkt, karteId) ? gemerkt[karteId] : 0;
}

/* Nach einer Runde allein aufrufen. Gibt den neuen Start-Pegel
   zurück — oder null, wenn nichts gemerkt wird (Gast, eigene Karte). */
function merkePegel(karteId, start, ergebnis) {
  const schluessel = koennenSchluessel();
  if (!schluessel || typeof karteId !== 'string' || !NEON_KARTEN.karteNachId(karteId)) return null;
  const alle = gemerktePegel();
  alle[karteId] = naechsterStartPegel(start, ergebnis);
  schreibeSpeicher(schluessel, alle);
  return alle[karteId];
}
