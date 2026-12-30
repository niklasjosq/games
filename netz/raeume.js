/* ============================================================
   RÄUME — der »Spielraum« für alle Spiele der Plattform.

   Ein Kind macht einen Raum auf, die anderen sehen ihn in der Liste
   und tippen auf »Beitreten«. Wer den Raum aufgemacht hat, wählt die
   Karte und startet. Diese Datei weiß nichts über Tower-Defense:
   was in einem Spiel passiert, regelt ein »Schiedsrichter«-Modul
   (siehe schiedsrichter/). So kann jedes künftige Spiel denselben
   Spielraum benutzen.

   Ein Schiedsrichter-Modul hat:
     id, version, maxSpieler, standardOptionen
     pruefeOptionen(optionen)        → {ok, optionen} oder {ok:false, fehler}
     starte(raum)                    → spiel (sein eigener Spielstand)
     befehl(spiel, sitzId, befehl, {gastgeber}) → {ok} oder {ok:false, fehler}
     setzeDa(spiel, sitzId, da)
     schritt(spiel)                  → Nachricht an alle oder null
     stand(spiel)                    → Nachricht für jemanden, der neu dazukommt
     ergebnis(spiel)                 → null, solange das Spiel läuft
   und wenn Kinder etwas Eigenes mitbringen (ihren Helden zum Beispiel):
     pruefeGepaeck(gepaeck)          → {gepaeck, schild}
         gepaeck: das Geprüfte; »starte« findet es bei raum.sitze[].gepaeck
         schild:  was die anderen in der Lobby davon sehen

   Die Uhr wird von außen hineingegeben — so können die Tests die
   Zeit vorspulen, ohne zu warten.
   ============================================================ */

'use strict';

const crypto = require('crypto');

const SCHRITT_MS = 50;                 // die Spiele rechnen in Zwanzigstel-Sekunden
const MAX_RAEUME = 8;
const MAX_GAESTE = 40;
const WIEDERKOMMEN_MS = 2 * 60 * 1000; // so lange bleibt ein Platz im laufenden Spiel frei
const LOBBY_PLATZ_MS = 30 * 1000;      // in der Lobby wird ein leerer Platz schneller frei
const LEERER_RAUM_MS = 2 * 60 * 1000;
const PULS_MS = 5000;                  // ein Lebenszeichen für die Browser
const NAME_MAX = 12;
const BEFEHLE_PRO_SEKUNDE = 20;
const RAUMFARBEN = ['BLAU', 'GRÜN', 'ROT', 'GELB', 'LILA', 'PINK', 'TÜRKIS', 'ORANGE'];

function zufallsId(bytes) { return crypto.randomBytes(bytes).toString('hex'); }

/* Namen und Tierbilder kommen von Kindern — nur kurzen, sauberen Text annehmen */
function sauber(text, max, ersatz) {
  const t = String(text === undefined || text === null ? '' : text)
    .replace(/[\u0000-\u001f\u007f<>]/g, '')
    .trim();
  return Array.from(t).slice(0, max).join('') || ersatz;
}

class Raumverwaltung {
  constructor(optionen) {
    this.spiele = optionen.spiele;                    // {id: Schiedsrichter-Modul}
    this.jetzt = optionen.jetzt || Date.now;
    this.beiErgebnis = optionen.beiErgebnis || function () {};
    this.gaeste = new Set();
    this.raeume = new Map();                          // code → raum
    this.letzterTakt = this.jetzt();
    this.letzterPuls = this.jetzt();
  }

  /* ============================================================
     VERBINDUNGEN
     leitung braucht nur: sende(text), belastet(), schliesse(code, grund)
     ============================================================ */
  verbunden(leitung) {
    if (this.gaeste.size >= MAX_GAESTE) {
      leitung.schliesse(1013, 'voll');
      return null;
    }
    const gast = {
      leitung: leitung, id: null, token: null, name: 'Gast', avatar: '👤', spiel: null, gepaeck: null,
      raum: null, eimer: BEFEHLE_PRO_SEKUNDE, eimerZeit: this.jetzt()
    };
    this.gaeste.add(gast);
    return gast;
  }

  getrennt(gast) {
    if (!this.gaeste.has(gast)) return;
    this.gaeste.delete(gast);
    const sitz = this.sitzVon(gast);
    if (!sitz) return;
    sitz.gast = null;
    sitz.da = false;
    sitz.wegSeit = this.jetzt();
    const raum = gast.raum;
    if (raum.spiel) this.spiele[raum.spielId].setzeDa(raum.spiel, sitz.id, false);
    this.pruefeGastgeber(raum);
    this.sendeRaum(raum);
    this.sendeRaumlisten(raum.spielId);
  }

  schicke(gast, nachricht) {
    if (gast && gast.leitung) gast.leitung.sende(JSON.stringify(nachricht));
  }

  fehler(gast, text) { this.schicke(gast, { t: 'fehler', text: text }); }

  /* ============================================================
     NACHRICHTEN VOM BROWSER
     ============================================================ */
  nachricht(gast, text) {
    let n;
    try { n = JSON.parse(text); } catch (e) { return this.fehler(gast, 'Das habe ich nicht verstanden.'); }
    if (!n || typeof n !== 'object' || typeof n.t !== 'string') return this.fehler(gast, 'Das habe ich nicht verstanden.');

    if (!this.genugLuft(gast)) return;       // jemand drückt viel zu oft
    if (n.t !== 'hallo' && !gast.id) return this.fehler(gast, 'Erst »hallo« sagen.');

    switch (n.t) {
      case 'hallo':    return this.hallo(gast, n);
      case 'raeume':   return this.schicke(gast, this.raumliste(gast.spiel));
      case 'erstelle': return this.erstelle(gast, n);
      case 'betrete':  return this.betrete(gast, n);
      case 'verlasse': return this.verlasse(gast);
      case 'bereit':   return this.lobbyBereit(gast);
      case 'gepaeck':  return this.gepaeck(gast, n);
      case 'optionen': return this.optionen(gast, n);
      case 'starte':   return this.starte(gast);
      case 'nochmal':  return this.nochmal(gast);
      case 'befehl':   return this.befehl(gast, n);
      default:         return this.fehler(gast, 'Das habe ich nicht verstanden.');
    }
  }

  /* Ein kleiner Eimer, der sich jede Sekunde wieder füllt */
  genugLuft(gast) {
    const jetzt = this.jetzt();
    gast.eimer = Math.min(BEFEHLE_PRO_SEKUNDE, gast.eimer + (jetzt - gast.eimerZeit) / 1000 * BEFEHLE_PRO_SEKUNDE);
    gast.eimerZeit = jetzt;
    if (gast.eimer < 1) return false;
    gast.eimer -= 1;
    return true;
  }

  hallo(gast, n) {
    const modul = Object.prototype.hasOwnProperty.call(this.spiele, n.spiel) ? this.spiele[n.spiel] : null;
    if (!modul) return this.fehler(gast, 'Dieses Spiel kennt der Server nicht.');
    if (n.version !== modul.version) {
      return this.schicke(gast, { t: 'fehler', art: 'version', text: 'Es gibt eine neue Version — bitte die Seite neu laden.' });
    }
    gast.spiel = modul.id;
    gast.name = sauber(n.name, NAME_MAX, 'Gast');
    gast.avatar = sauber(n.avatar, 4, '👤');
    this.packe(gast, n.gepaeck);

    // Kommt jemand zurück (Tablet war im Schlaf)? Dann denselben Platz wiedergeben.
    if (typeof n.token === 'string' && n.token.length > 0) {
      for (const raum of this.raeume.values()) {
        const sitz = raum.sitze.find((s) => s.token === n.token);
        if (sitz && raum.spielId === modul.id) {
          this.setzeAuf(gast, raum, sitz);
          this.schicke(gast, { t: 'willkommen', du: sitz.id, token: sitz.token, wieder: true });
          this.sendeRaum(raum);
          if (raum.spiel) this.schicke(gast, modul.stand(raum.spiel));
          this.sendeRaumlisten(raum.spielId);
          return;
        }
      }
    }
    gast.id = gast.id || zufallsId(6);
    gast.token = gast.token || zufallsId(16);
    this.schicke(gast, { t: 'willkommen', du: gast.id, token: gast.token, wieder: false });
    this.schicke(gast, this.raumliste(gast.spiel));
  }

  /* Gast nimmt auf einem Sitz Platz (neu oder wieder) */
  setzeAuf(gast, raum, sitz) {
    if (sitz.gast && sitz.gast !== gast) {
      // Der alte Browser-Tab hängt noch: er verliert den Platz
      const alter = sitz.gast;
      alter.raum = null;
      this.schicke(alter, { t: 'verlassen', grund: 'Du spielst jetzt in einem anderen Fenster weiter.' });
    }
    gast.id = sitz.id;
    gast.token = sitz.token;
    gast.raum = raum;
    sitz.gast = gast;
    sitz.da = true;
    sitz.wegSeit = null;
    this.legeInsFach(gast, sitz);
    if (raum.spiel) this.spiele[raum.spielId].setzeDa(raum.spiel, sitz.id, true);
    this.pruefeGastgeber(raum);
  }

  /* Gepäck: etwas, das ein Kind mitbringt. Welches Spiel was damit macht,
     weiß nur das Spiel — hier wird es geprüft aufbewahrt und beim Start
     übergeben. Ein laufendes Spiel verändert es nicht mehr. */
  packe(gast, gepaeck) {
    const modul = this.spiele[gast.spiel];
    if (!modul || !modul.pruefeGepaeck) return;
    // Nichts mitgeschickt (z. B. nach einem Verbindungsabbruch)? Dann bleibt, was da ist.
    if (gepaeck === undefined && gast.gepaeck) return;
    gast.gepaeck = modul.pruefeGepaeck(gepaeck);
  }

  gepaeck(gast, n) {
    this.packe(gast, n.gepaeck);
    const sitz = this.sitzVon(gast);
    if (!sitz || !gast.gepaeck) return;
    const vorher = JSON.stringify(sitz.schild);
    this.legeInsFach(gast, sitz);
    if (gast.raum.status !== 'laeuft' && JSON.stringify(sitz.schild) !== vorher) this.sendeRaum(gast.raum);
  }

  legeInsFach(gast, sitz) {
    if (!gast.gepaeck) return;
    sitz.gepaeck = gast.gepaeck.gepaeck;
    sitz.schild = gast.gepaeck.schild;
  }

  sitzVon(gast) {
    if (!gast.raum) return null;
    return gast.raum.sitze.find((s) => s.gast === gast) || null;
  }

  neuerCode() {
    for (let versuch = 0; versuch < 100; versuch++) {
      const code = RAUMFARBEN[crypto.randomInt(RAUMFARBEN.length)] + '-' + crypto.randomInt(1, 10);
      if (!this.raeume.has(code)) return code;
    }
    return 'RAUM-' + zufallsId(2);
  }

  erstelle(gast, n) {
    const modul = this.spiele[gast.spiel];
    if (gast.raum) this.verlasse(gast);
    if (this.raeume.size >= MAX_RAEUME) return this.fehler(gast, 'Es sind schon zu viele Räume offen.');
    const geprueft = modul.pruefeOptionen(n.optionen || modul.standardOptionen);
    const raum = {
      code: this.neuerCode(),
      spielId: modul.id,
      name: 'Raum von ' + gast.avatar + ' ' + gast.name,
      gruender: gast.id,             // wer den Raum aufgemacht hat
      gastgeber: gast.id,            // wer gerade den Start-Knopf hat
      optionen: geprueft.ok ? geprueft.optionen : modul.standardOptionen,
      sitze: [],
      spiel: null,
      status: 'warten',              // 'warten' | 'laeuft' | 'ende'
      leerSeit: null,
      akku: 0
    };
    this.raeume.set(raum.code, raum);
    const sitz = { id: gast.id, token: gast.token, name: gast.name, avatar: gast.avatar,
                   gast: null, da: false, bereit: false, wegSeit: null };
    raum.sitze.push(sitz);
    this.setzeAuf(gast, raum, sitz);
    this.sendeRaum(raum);
    this.sendeRaumlisten(raum.spielId);
  }

  betrete(gast, n) {
    const raum = typeof n.code === 'string' ? this.raeume.get(n.code) : null;
    if (!raum || raum.spielId !== gast.spiel) return this.fehler(gast, 'Diesen Raum gibt es nicht mehr.');
    if (gast.raum === raum) return this.sendeRaum(raum);

    // »Wieder einsteigen«: ein Kind tippt auf seinen eigenen, verwaisten Platz
    if (typeof n.platz === 'string') {
      const sitz = raum.sitze.find((s) => s.id === n.platz);
      if (!sitz || sitz.da) return this.fehler(gast, 'Dieser Platz ist nicht frei.');
      if (gast.raum) this.verlasse(gast);
      this.setzeAuf(gast, raum, sitz);
      this.schicke(gast, { t: 'willkommen', du: sitz.id, token: sitz.token, wieder: true });
      this.sendeRaum(raum);
      if (raum.spiel) this.schicke(gast, this.spiele[raum.spielId].stand(raum.spiel));
      this.sendeRaumlisten(raum.spielId);
      return;
    }

    if (raum.status !== 'warten') return this.fehler(gast, 'In diesem Raum wird schon gespielt.');
    if (raum.sitze.length >= this.spiele[raum.spielId].maxSpieler) return this.fehler(gast, 'Der Raum ist schon voll.');
    if (gast.raum) this.verlasse(gast);
    const sitz = { id: gast.id, token: gast.token, name: gast.name, avatar: gast.avatar,
                   gast: null, da: false, bereit: false, wegSeit: null };
    raum.sitze.push(sitz);
    this.setzeAuf(gast, raum, sitz);
    this.sendeRaum(raum);
    this.sendeRaumlisten(raum.spielId);
  }

  verlasse(gast) {
    const raum = gast.raum;
    if (!raum) return;
    const sitz = this.sitzVon(gast);
    gast.raum = null;
    if (sitz) {
      if (raum.status === 'warten') {
        raum.sitze = raum.sitze.filter((s) => s !== sitz);
      } else {
        // Im Spiel bleibt der Platz (und die Türme!) stehen — man kann wiederkommen
        sitz.gast = null;
        sitz.da = false;
        sitz.wegSeit = this.jetzt();
        if (raum.spiel) this.spiele[raum.spielId].setzeDa(raum.spiel, sitz.id, false);
      }
    }
    // Wer geht, bekommt beim nächsten Raum eine neue Kennung
    gast.id = zufallsId(6);
    gast.token = zufallsId(16);
    this.schicke(gast, { t: 'willkommen', du: gast.id, token: gast.token, wieder: false });
    this.schicke(gast, { t: 'verlassen', grund: '' });
    this.pruefeGastgeber(raum);
    if (raum.sitze.length === 0) this.raeume.delete(raum.code);
    else this.sendeRaum(raum);
    this.sendeRaumlisten(raum.spielId);
  }

  /* Wer den Raum aufgemacht hat, hat den Start-Knopf — solange das Kind da
     ist. Ist es weg, bekommt ihn der nächste da gebliebene Platz, und
     kommt es zurück, bekommt es ihn wieder. So bleibt es für Kinder klar. */
  pruefeGastgeber(raum) {
    const gruender = raum.sitze.find((s) => s.id === raum.gruender);
    if (gruender && gruender.da) { raum.gastgeber = gruender.id; return; }
    const gastgeber = raum.sitze.find((s) => s.id === raum.gastgeber);
    if (gastgeber && gastgeber.da) return;
    const naechster = raum.sitze.find((s) => s.da);
    if (naechster) raum.gastgeber = naechster.id;
    else if (!gastgeber && raum.sitze.length) raum.gastgeber = raum.sitze[0].id;
  }

  lobbyBereit(gast) {
    const sitz = this.sitzVon(gast);
    if (!sitz || gast.raum.status !== 'warten') return;
    sitz.bereit = !sitz.bereit;
    this.sendeRaum(gast.raum);
  }

  optionen(gast, n) {
    const raum = gast.raum;
    if (!raum || raum.gastgeber !== gast.id) return this.fehler(gast, 'Das darf nur, wer den Raum aufgemacht hat.');
    if (raum.status !== 'warten') return;
    const geprueft = this.spiele[raum.spielId].pruefeOptionen(n.optionen);
    if (!geprueft.ok) return this.fehler(gast, geprueft.fehler);
    raum.optionen = geprueft.optionen;
    this.sendeRaum(raum);
  }

  starte(gast) {
    const raum = gast.raum;
    if (!raum || raum.gastgeber !== gast.id) return this.fehler(gast, 'Starten darf nur, wer den Raum aufgemacht hat.');
    if (raum.status !== 'warten') return;
    const modul = this.spiele[raum.spielId];
    // Wer schon weg ist, spielt nicht mit
    raum.sitze = raum.sitze.filter((s) => s.da);
    try {
      raum.spiel = modul.starte(raum);
    } catch (e) {
      return this.fehler(gast, 'Das Spiel ließ sich nicht starten.');
    }
    raum.status = 'laeuft';
    raum.akku = 0;
    this.anAlle(raum, { t: 'gestartet', optionen: raum.optionen });
    this.anAlle(raum, modul.stand(raum.spiel));
    this.sendeRaum(raum);
    this.sendeRaumlisten(raum.spielId);
  }

  /* Nach dem Ende: alle zurück in den Raum, gleiche Plätze. Das darf
     jedes Kind — sonst wartet das Team, falls der Gastgeber gerade nicht
     hinsieht. */
  nochmal(gast) {
    const raum = gast.raum;
    if (!raum || !this.sitzVon(gast)) return;
    if (raum.status !== 'ende') return;
    raum.status = 'warten';
    raum.spiel = null;
    raum.sitze = raum.sitze.filter((s) => s.da);
    for (const s of raum.sitze) s.bereit = false;
    this.sendeRaum(raum);
    this.sendeRaumlisten(raum.spielId);
  }

  befehl(gast, n) {
    const raum = gast.raum;
    const sitz = this.sitzVon(gast);
    if (!raum || !sitz || raum.status !== 'laeuft') return this.fehler(gast, 'Gerade läuft kein Spiel.');
    let antwort;
    try {
      // Das Spiel erfährt auch, ob dieser Platz gerade Gastgeber ist (z. B. für das Tempo)
      antwort = this.spiele[raum.spielId].befehl(raum.spiel, sitz.id, n.befehl, { gastgeber: raum.gastgeber === sitz.id });
    } catch (e) {
      antwort = { ok: false, fehler: 'Das hat nicht geklappt.' };
    }
    if (antwort && !antwort.ok) this.fehler(gast, antwort.fehler);
  }

  /* ============================================================
     WAS ALLE ERFAHREN
     ============================================================ */
  raumBild(raum) {
    return {
      code: raum.code,
      spiel: raum.spielId,
      name: raum.name,
      gastgeber: raum.gastgeber,
      status: raum.status,
      optionen: raum.optionen,
      sitze: raum.sitze.map((s) => ({ id: s.id, name: s.name, avatar: s.avatar, bereit: s.bereit, da: s.da, schild: s.schild }))
    };
  }

  raumliste(spielId) {
    const raeume = [];
    let kinder = 0;
    for (const raum of this.raeume.values()) {
      if (raum.spielId !== spielId) continue;
      const bild = this.raumBild(raum);
      kinder += raum.sitze.filter((s) => s.da).length;
      raeume.push(bild);
    }
    return { t: 'raumliste', raeume: raeume, kinder: kinder };
  }

  sendeRaum(raum) {
    this.anAlle(raum, { t: 'raum', raum: this.raumBild(raum) });
  }

  /* Alle, die gerade in keinem Raum sind, sehen die neue Liste */
  sendeRaumlisten(spielId) {
    const liste = JSON.stringify(this.raumliste(spielId));
    for (const gast of this.gaeste) {
      if (gast.spiel === spielId && !gast.raum && gast.leitung) gast.leitung.sende(liste);
    }
  }

  /* Einmal in Text verwandeln, an alle dasselbe schicken */
  anAlle(raum, nachricht) {
    const text = JSON.stringify(nachricht);
    for (const s of raum.sitze) {
      if (s.gast && s.gast.leitung) s.gast.leitung.sende(text);
    }
  }

  /* ============================================================
     DER TAKT — der Server ruft das oft auf, die Spiele rechnen in
     festen 50-ms-Schritten, egal wie pünktlich der Aufruf kommt.
     ============================================================ */
  takt() {
    const jetzt = this.jetzt();
    const vergangen = Math.min(1000, Math.max(0, jetzt - this.letzterTakt));
    this.letzterTakt = jetzt;

    for (const raum of Array.from(this.raeume.values())) {
      this.raumTakt(raum, vergangen, jetzt);
    }

    if (jetzt - this.letzterPuls >= PULS_MS) {
      this.letzterPuls = jetzt;
      const puls = JSON.stringify({ t: 'puls' });
      for (const gast of this.gaeste) if (gast.leitung) gast.leitung.sende(puls);
    }
  }

  raumTakt(raum, vergangen, jetzt) {
    const anwesend = raum.sitze.filter((s) => s.da).length;

    // Verwaiste Plätze aufräumen — aber nie während des Spiels:
    // da gehören jedem Platz Türme, und das Kind kann wiederkommen.
    if (raum.status !== 'laeuft') {
      const frist = raum.status === 'warten' ? LOBBY_PLATZ_MS : WIEDERKOMMEN_MS;
      const vorher = raum.sitze.length;
      raum.sitze = raum.sitze.filter((s) => s.da || (jetzt - s.wegSeit) < frist);
      if (raum.sitze.length !== vorher) {
        this.pruefeGastgeber(raum);
        this.sendeRaum(raum);
        this.sendeRaumlisten(raum.spielId);
      }
    }

    // Raum ganz leer? Nach einer Weile zumachen.
    if (anwesend === 0) {
      if (raum.leerSeit === null) raum.leerSeit = jetzt;
      if (jetzt - raum.leerSeit >= LEERER_RAUM_MS || raum.sitze.length === 0) {
        this.raeume.delete(raum.code);
        this.sendeRaumlisten(raum.spielId);
      }
      return;             // niemand da = das Spiel macht Pause
    }
    raum.leerSeit = null;

    if (raum.status !== 'laeuft') return;
    const modul = this.spiele[raum.spielId];
    raum.akku += vergangen;
    for (let n = 0; raum.akku >= SCHRITT_MS && n < 20; n++) {
      raum.akku -= SCHRITT_MS;
      let nachricht = null;
      try {
        nachricht = modul.schritt(raum.spiel);
      } catch (e) {
        // Ein kaputtes Spiel darf die anderen Räume nicht mitreißen
        console.error('Fehler im Raum ' + raum.code + ':', e && e.message);
        raum.status = 'ende';
        this.anAlle(raum, { t: 'fehler', text: 'Im Spiel ist etwas schiefgegangen. Bitte neu starten.' });
        this.sendeRaum(raum);
        return;
      }
      if (nachricht) this.anAlle(raum, nachricht);
      const ergebnis = modul.ergebnis(raum.spiel);
      if (ergebnis) {
        raum.status = 'ende';
        let platz = null;
        try { platz = this.beiErgebnis(raum, ergebnis) || null; } catch (e) { console.error('Ruhmeshalle:', e && e.message); }
        this.anAlle(raum, { t: 'ende', ergebnis: ergebnis, ruhmeshalle: platz });
        this.sendeRaum(raum);
        this.sendeRaumlisten(raum.spielId);
        return;
      }
    }
  }

  /* Für /netz/status */
  status() {
    let kinder = 0;
    for (const raum of this.raeume.values()) kinder += raum.sitze.filter((s) => s.da).length;
    return { an: true, raeume: this.raeume.size, kinder: kinder, verbunden: this.gaeste.size };
  }
}

module.exports = { Raumverwaltung, SCHRITT_MS, MAX_RAEUME, WIEDERKOMMEN_MS, LOBBY_PLATZ_MS, LEERER_RAUM_MS, sauber };
