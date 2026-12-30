/* ============================================================
   HIMMELSINSELN — der Held wird gemerkt.

   Ein Held pro Profil, unter  p.<profil>.himmelsinseln.held . Der
   Heimspeicher gleicht ihn mit allen Geräten im Haus ab, ohne dass
   man hier etwas dafür tun muss. Wer als Gast spielt, hat seinen
   Helden nur, bis die Seite zugemacht wird.
   ============================================================ */

let GAST_HELD = null;

function heldSchluessel(profilId) { return 'p.' + profilId + '.himmelsinseln.held'; }

function heldenProfil() {
  const p = typeof aktivesProfil === 'function' ? aktivesProfil() : null;
  return p ? p.id : null;
}

/* null heißt: hier hat noch niemand einen Helden */
function ladeHeld(profilId) {
  if (profilId === undefined) profilId = heldenProfil();
  if (profilId === null) return GAST_HELD;
  const roh = leseSpeicher(heldSchluessel(profilId), null);
  return roh ? HIMMEL.sauberHeld(roh) : null;
}

function speichereHeld(held, profilId) {
  if (profilId === undefined) profilId = heldenProfil();
  const sauber = HIMMEL.sauberHeld(held);
  if (profilId === null) { GAST_HELD = sauber; return true; }
  // Die Stufe steckt schon in der Erfahrung. Sie steht nur für die Kachel auf
  // der Startseite dabei, die unsere Regeln nicht kennt.
  return schreibeSpeicher(heldSchluessel(profilId), Object.assign({ stufe: HIMMEL.stufeVon(sauber.ep) }, sauber));
}

/* Aus einem laufenden Abenteuer: nur schreiben, wenn wirklich etwas
   Neues passiert ist. So überschreibt ein alter Stand nie einen neuen. */
function speichereHeldWennNeuer(held, profilId) {
  if (!held) return false;
  const alt = ladeHeld(profilId);
  if (alt && !(held.nr > alt.nr)) return false;
  return speichereHeld(held, profilId);
}
