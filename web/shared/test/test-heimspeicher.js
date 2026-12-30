/* Test für den Abgleich mit dem Heimserver (heimspeicher.js) — ohne Browser.
   Wir bauen mehrere »Tablets«: jedes hat seinen eigenen Speicher und
   spricht über ein nachgemachtes fetch mit dem ECHTEN Heimspeicher
   aus netz/heimspeicher.js. So sehen wir, was ein Kind am anderen
   Gerät wirklich zu sehen bekommt. */
const fs = require('fs');
const os = require('os');
const vm = require('vm');
const path = require('path');
const GETEILT = path.join(__dirname, '..') + path.sep;
const HEIMSERVER = require(path.join(__dirname, '..', '..', '..', 'netz', 'heimspeicher.js'));

let fehler = 0;
function pruefe(bedingung, text) {
  if (bedingung) console.log('  ✅ ' + text);
  else { console.log('  ❌ ' + text); fehler++; }
}
function gleich(ist, soll, text) {
  pruefe(JSON.stringify(ist) === JSON.stringify(soll),
         text + '  (ist: ' + JSON.stringify(ist) + ', soll: ' + JSON.stringify(soll) + ')');
}

/* ---------------- Der Heimserver (echt, im Temp-Ordner) ---------------- */
const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'heim-geraete-'));
const NETZ = { speicher: HEIMSERVER.oeffne(path.join(ordner, 'eins')), an: true, anfragen: [] };

function falschesFetch(adresse, optionen) {
  if (!NETZ.an) return Promise.reject(new Error('Heimserver aus'));
  const anfrage = JSON.parse(optionen.body);
  NETZ.anfragen.push(anfrage);
  const antwort = NETZ.speicher.abgleich(anfrage);
  return Promise.resolve({ ok: true, json: () => Promise.resolve(JSON.parse(JSON.stringify(antwort))) });
}

/* ---------------- Ein Tablet ---------------- */
function neuerSpeicher() {
  const daten = new Map();
  return {
    getItem: (k) => (daten.has(k) ? daten.get(k) : null),
    setItem: (k, v) => { daten.set(k, String(v)); },
    removeItem: (k) => { daten.delete(k); },
    key: (i) => [...daten.keys()][i] ?? null,
    get length() { return daten.size; }
  };
}

function tablet(name) {
  const kontext = vm.createContext({
    console: console, Math: Math, JSON: JSON, Date: Date, Object: Object, Array: Array, Number: Number,
    String: String, Error: Error, Promise: Promise, setTimeout: setTimeout, clearTimeout: clearTimeout,
    localStorage: neuerSpeicher(), fetch: falschesFetch
    // kein document: dann startet nichts von selbst — wir rufen heimAbgleich() selbst auf
  });
  for (const datei of ['speicher.js', 'profil.js', 'heimspeicher.js']) {
    vm.runInContext(fs.readFileSync(GETEILT + datei, 'utf8'), kontext, { filename: name + ':' + datei });
  }
  const t = {
    name: name,
    lauf: (code) => vm.runInContext(code, kontext),
    abgleich: () => vm.runInContext('heimAbgleich()', kontext),
    namen: () => vm.runInContext('ladeProfile().map(p => p.name).sort()', kontext)
  };
  return t;
}

async function los() {
  /* ============================================================ */
  console.log('\n=== TEST: Ein Kind auf Tablet A, zu sehen auf Tablet B ===');
  const a = tablet('A'), b = tablet('B');
  a.lauf(`var emma = neuesProfil('Emma', '🦊', '1234').profil; meldeAn(emma.id, '1234');
          speichereErgebnis('nikolaus', 500); schreibeSpeicher('neon-waechter.ton', false);`);
  gleich(await a.abgleich(), true, 'Tablet A erreicht den Heimserver');
  gleich(await b.abgleich(), true, 'Tablet B auch');
  gleich(b.namen(), ['Emma'], 'Tablet B kennt Emma, ohne dass sie dort angelegt wurde');
  const emmaId = a.lauf('emma.id');
  gleich(b.lauf(`holeBestenliste('nikolaus').map(e => e.name + ':' + e.punkte)`), ['Emma:500'], 'Emmas Runde steht in der Bestenliste von Tablet B');
  gleich(b.lauf(`holeBestwert('nikolaus', '${emmaId}')`), 500, 'und ihr Bestwert ist dort auch');
  gleich(b.lauf(`meldeAn('${emmaId}', '1234')`), true, 'Emma kann sich auf Tablet B mit ihrer PIN anmelden');
  gleich(b.lauf(`meldeAn('${emmaId}', '9999')`), false, 'mit einer falschen PIN nicht');

  const stand = NETZ.speicher.stand(0).aenderungen;
  pruefe(!Object.keys(stand).some((k) => /aktivProfil|ton|sync\./.test(k)), 'wer angemeldet ist, der Ton und die Abgleich-Notizen bleiben auf dem Gerät');
  pruefe(!JSON.stringify(stand).includes('"pin":"1234"') && /^[a-z0-9]+$/.test(stand['profil.' + emmaId].pinHash),
         'die PIN geht nicht im Klartext zum Heimserver, nur ihr Prüfwert');

  /* ============================================================ */
  console.log('\n=== TEST: Weiterspielen auf dem anderen Gerät ===');
  b.lauf(`speichereErgebnis('nikolaus', 700); schreibeSpeicher('p.${emmaId}.schule.mathe.3.1', { besteNote: 2 })`);
  await b.abgleich();
  await a.abgleich();
  gleich(a.lauf(`holeBestwert('nikolaus', '${emmaId}')`), 700, 'auf Tablet A ist jetzt der neue Bestwert von Tablet B');
  gleich(a.lauf(`holeBestenliste('nikolaus').map(e => e.punkte)`), [700, 500], 'beide Runden stehen in der Bestenliste — nichts überschreibt sich');
  gleich(a.lauf(`leseSpeicher('p.${emmaId}.schule.mathe.3.1', null)`), { besteNote: 2 }, 'auch der Lernstand aus der Schule ist mitgekommen');

  /* ============================================================ */
  console.log('\n=== TEST: Heimserver aus — und wieder an ===');
  NETZ.an = false;
  a.lauf(`speichereErgebnis('neon-waechter', 1200)`);
  gleich(await a.abgleich(), false, 'ist der Heimserver aus, merkt das Tablet es leise …');
  gleich(a.lauf(`holeBestwert('neon-waechter')`), 1200, '… und spielt ganz normal weiter');
  NETZ.an = true;
  await a.abgleich();
  await b.abgleich();
  gleich(b.lauf(`holeBestenliste('neon-waechter').map(e => e.punkte)`), [1200], 'sobald er wieder da ist, kommt die Runde bei allen an');
  gleich(a.lauf('Object.keys(heimOffen()).length + heimBestenOffen().length'), 0, 'danach ist auf Tablet A nichts mehr offen');

  /* ============================================================ */
  console.log('\n=== TEST: Dasselbe Kind war schon auf einem anderen Tablet ===');
  const c = tablet('C');
  c.lauf(`var emmaC = neuesProfil('Emma', '🦊', '1234').profil; meldeAn(emmaC.id, '1234');
          speichereErgebnis('nikolaus', 900);
          var benC = neuesProfil('Ben', '🐯', '4321').profil;`);
  await c.abgleich();
  gleich(c.namen(), ['Ben', 'Emma'], 'gleicher Name und gleiche PIN: auf Tablet C gibt es Emma nur einmal');
  gleich(c.lauf('aktivesProfil().id'), emmaId, 'sie ist jetzt das Profil vom Heimserver — und bleibt angemeldet');
  gleich(c.lauf(`holeBestwert('nikolaus')`), 900, 'der bessere Bestwert zählt (900 von Tablet C statt 700)');
  await a.abgleich();
  gleich([a.namen(), a.lauf(`holeBestwert('nikolaus', '${emmaId}')`)], [['Ben', 'Emma'], 900],
         'Tablet A sieht Ben und Emmas neuen Bestwert');

  const d = tablet('D');
  d.lauf(`neuesProfil('Emma', '🐼', '0000');`);
  await d.abgleich();
  gleich(d.namen(), ['Ben', 'Emma', 'Emma 2'], 'gleicher Name, andere PIN: zwei verschiedene Kinder — das neue heißt »Emma 2«');
  await a.abgleich();
  gleich(a.namen(), ['Ben', 'Emma', 'Emma 2'], 'und so sehen es alle Geräte');

  /* ============================================================ */
  console.log('\n=== TEST: Ein Profil löschen ===');
  b.lauf(`meldeAn('${emmaId}', '1234')`);
  a.lauf(`loescheProfil('${emmaId}')`);
  await a.abgleich();
  await b.abgleich();
  gleich(b.namen(), ['Ben', 'Emma 2'], 'auf Tablet A gelöscht — auf Tablet B ist Emma auch weg');
  gleich(b.lauf('aktivesProfil()'), null, 'war sie auf Tablet B angemeldet, ist dort jetzt ein Gast');
  gleich(b.lauf(`leseSpeicher('p.${emmaId}.schule.mathe.3.1', null)`), null, 'und ihr Lernstand ist auch dort weg');
  c.lauf(`speichereErgebnis('nikolaus', 50)`);   // Tablet C wusste es noch nicht
  await c.abgleich();
  gleich(c.namen(), ['Ben', 'Emma 2'], 'ein Tablet, das noch nichts davon wusste, holt sie nicht zurück');

  /* ============================================================ */
  console.log('\n=== TEST: Bestenliste aus dem Quiz ===');
  a.lauf(`merkeInBestenliste('rettet-die-iss', '<img src=x onerror=alert(1)>', 90, '🚀', 'mittel')`);
  await a.abgleich();
  await b.abgleich();
  const quiz = b.lauf(`holeBestenliste('rettet-die-iss')[0]`);
  gleich([quiz.name.includes('<'), quiz.punkte, quiz.zusatz], [false, 90, 'mittel'], 'eingetippte Namen kommen gesäubert an, mit der Stufe');

  /* ============================================================ */
  console.log('\n=== TEST: Der Heimserver wurde neu aufgesetzt ===');
  NETZ.speicher = HEIMSERVER.oeffne(path.join(ordner, 'zwei'));    // leer, neue Kennung
  await b.abgleich();
  gleich(b.namen(), ['Ben', 'Emma 2'], 'Tablet B wirft nichts weg …');
  const neuerStand = NETZ.speicher.stand(0).aenderungen;
  gleich(Object.keys(neuerStand).filter((k) => k.indexOf('profil.') === 0).length, 2, '… sondern lädt seine Profile auf den neuen Heimserver');

  fs.rmSync(ordner, { recursive: true, force: true });
  console.log('');
  if (fehler === 0) {
    console.log('🎉 Alle Abgleich-Tests bestanden!');
  } else {
    console.log('💥 ' + fehler + ' Abgleich-Test(s) fehlgeschlagen.');
    process.exit(1);
  }
}

los().catch(function (e) {
  console.log('  ❌ abgestürzt: ' + (e && e.stack));
  process.exit(1);
});
