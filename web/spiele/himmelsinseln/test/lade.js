/* Lädt die Regeln von Himmelsinseln in eine eigene kleine Umgebung —
   so wie es auch der Heimserver tut. Für alle Tests in diesem Ordner. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const REGELN = path.join(__dirname, '..', 'regeln');
const DATEIEN = ['daten.js', 'held.js', 'welt.js', 'kampf.js', 'raetsel.js', 'regeln.js'];

function levelDateien() {
  return fs.readdirSync(path.join(REGELN, 'level')).filter((n) => n.endsWith('.js')).sort();
}

function lade(ohneLevel) {
  const umgebung = vm.createContext({});
  const alle = DATEIEN.concat(ohneLevel ? [] : levelDateien().map((n) => 'level/' + n));
  for (const datei of alle) vm.runInContext(fs.readFileSync(path.join(REGELN, datei), 'utf8'), umgebung, { filename: datei });
  return umgebung.HIMMEL;
}

/* Der kleine Prüf-Kasten, den alle Tests benutzen */
function pruefer() {
  const p = {
    fehler: 0,
    pruefe(bedingung, text) {
      if (bedingung) console.log('  ✅ ' + text);
      else { console.log('  ❌ ' + text); p.fehler++; }
    },
    gleich(ist, soll, text) {
      p.pruefe(JSON.stringify(ist) === JSON.stringify(soll),
               text + '  (ist: ' + JSON.stringify(ist) + ', soll: ' + JSON.stringify(soll) + ')');
    },
    ende() {
      console.log(p.fehler === 0 ? '\n🎉 ALLE TESTS BESTANDEN' : '\n💥 ' + p.fehler + ' TEST(S) FEHLGESCHLAGEN');
      process.exit(p.fehler === 0 ? 0 : 1);
    }
  };
  return p;
}

module.exports = { lade, levelDateien, pruefer, DATEIEN, REGELN };
