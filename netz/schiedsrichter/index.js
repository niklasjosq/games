/* ============================================================
   WELCHE SPIELE KENNT DER SPIELRAUM?

   Ein neues Mehrspieler-Spiel? Hier ein Modul eintragen, das die
   Fragen aus raeume.js beantwortet (siehe dort oben). Ein Spiel,
   das nur Nachrichten weiterreichen will, braucht dafür kaum zehn
   Zeilen.
   ============================================================ */

'use strict';

const neonWaechter = require('./neon-waechter');

module.exports = {
  'neon-waechter': neonWaechter
};
