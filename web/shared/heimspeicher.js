/* ============================================================
   HEIMSPEICHER (Geräte-Seite) — Profile und Punkte für alle Geräte.

   Alle Spiele lesen und schreiben weiter ganz normal im Browser
   (speicher.js). Diese Datei gleicht im Hintergrund mit dem Heimserver
   ab (/netz/speicher), damit jedes Gerät im Haus alle Kinder, alle
   Bestenlisten und den eigenen Lernstand sieht.

   Geteilt wird:   profile (als profil.<id>), p.<id>.* und Bestenlisten
   Nur hier:       aktivProfil (wer an DIESEM Gerät angemeldet ist),
                   Ton und andere Einstellungen, Karten von Gästen

   Wie es abläuft:
     * Jede Änderung an etwas Geteiltem kommt auf eine Liste »offen«
       (überlebt auch ein Neuladen) — gleich danach wird abgeglichen.
     * Abgeglichen wird beim Laden, kurz nach Änderungen, wenn die
       Seite wieder sichtbar wird und alle 30 Sekunden.
     * Der Server schickt alles zurück, was sich seit dem letzten Mal
       geändert hat. Was hier inzwischen schon wieder anders ist, bleibt
       und geht beim nächsten Mal mit.
     * Ist kein Heimserver da (aus, oder die Seite kommt vom einfachen
       Python-Server), passiert nichts — alles bleibt auf dem Gerät und
       geht später mit.
     * Beim allerersten Abgleich eines Geräts wird erst nur geholt. Gibt
       es ein Kind mit gleichem Namen schon auf dem Server, wird
       zusammengelegt, wenn auch die PIN gleich ist (die besten Punkte
       zählen); sonst heißt das Kind auf diesem Gerät dann »Emma 2«.

   Seiten, die nach einem Abgleich neu malen wollen, melden sich mit
   beiHeimspeicher(funktion) an.
   ============================================================ */

const HEIM = {
  adresse: '/netz/speicher',
  laeuft: null,          // die Anfrage, die gerade unterwegs ist (Promise)
  nochmal: false,        // währenddessen kam etwas Neues dazu
  uhr: null,             // kurz warten, damit viele Änderungen zusammen gehen
  stumm: false,          // während wir Server-Daten eintragen: nichts als »offen« merken
  zaehler: 0,            // jede Änderung bekommt eine Nummer (»ist das neuer als gesendet?«)
  beiNeu: [],
  profilBild: null,      // zuletzt bekannte Profile (um Änderungen zu erkennen)
  an: null               // war der Heimserver beim letzten Mal da?
};

const HEIM_DATEN = /^p\.k[a-z0-9]{3,24}\.[a-z0-9.\-]{1,80}$/;

/* ---------- Ohne Haken lesen und schreiben (sonst würde alles wieder »offen«) ---------- */
function heimLese(schluessel, standard) { return leseSpeicher(schluessel, standard); }
function heimSchreibe(schluessel, wert) {
  try { localStorage.setItem(PRAEFIX + schluessel, JSON.stringify(wert)); } catch (e) { /* voll oder verboten */ }
}
function heimLoesche(schluessel) {
  try { localStorage.removeItem(PRAEFIX + schluessel); } catch (e) { /* egal */ }
}

function heimProfile() {
  const liste = heimLese('profile', []);
  return Array.isArray(liste) ? liste : [];
}

function heimProfilBild(liste) {
  const bild = {};
  for (const p of liste) if (p && p.id) bild[p.id] = JSON.stringify(p);
  return bild;
}

/* ---------- Was ist noch nicht beim Server? ---------- */
function heimOffen() {
  const o = heimLese('sync.offen', {});
  return o && typeof o === 'object' && !Array.isArray(o) ? o : {};
}

function heimMerkeOffen(schluessel) {
  const offen = heimOffen();
  offen[schluessel] = ++HEIM.zaehler + Date.now() * 1000;   // wächst immer, auch über Neuladen hinweg
  heimSchreibe('sync.offen', offen);
}

function heimBestenOffen() {
  const b = heimLese('sync.besten', []);
  return Array.isArray(b) ? b : [];
}

/* ---------- Die Haken aus speicher.js ---------- */
function heimspeicherGeaendert(schluessel, wert) {
  if (HEIM.stumm) return;
  if (schluessel === 'profile') {
    // Welche Profile sind neu, anders oder weg?
    const neu = heimProfilBild(Array.isArray(wert) ? wert : []);
    const alt = HEIM.profilBild || {};
    for (const id of Object.keys(neu)) if (neu[id] !== alt[id]) heimMerkeOffen('profil.' + id);
    for (const id of Object.keys(alt)) if (!(id in neu)) heimMerkeOffen('profil.' + id);
    HEIM.profilBild = neu;
  } else if (HEIM_DATEN.test(schluessel)) {
    heimMerkeOffen(schluessel);
  } else {
    return;               // gehört nur diesem Gerät (oder ist eine Bestenliste, die geht als Eintrag)
  }
  heimPlane(800);
}

function heimspeicherBestenEintrag(spielId, eintrag) {
  const liste = heimBestenOffen();
  liste.push({ spiel: spielId, eintrag: eintrag });
  heimSchreibe('sync.besten', liste.slice(-50));
  heimPlane(800);
}

/* Seiten melden sich hier, um nach einem Abgleich neu zu malen */
function beiHeimspeicher(funktion) { HEIM.beiNeu.push(funktion); }

function heimPlane(ms) {
  if (HEIM.uhr) clearTimeout(HEIM.uhr);
  HEIM.uhr = setTimeout(function () { HEIM.uhr = null; heimAbgleich(); }, ms);
}

/* Der aktuelle Wert, so wie ihn der Server bekommen soll */
function heimWertFuer(schluessel) {
  if (schluessel.indexOf('profil.') === 0) {
    const id = schluessel.slice(7);
    return heimProfile().find(function (p) { return p.id === id; }) || null;
  }
  return heimLese(schluessel, null);
}

/* Beim ersten Mal (oder nach einem neu aufgesetzten Server): alles hier hochladen */
function heimAllesOffen() {
  for (const p of (typeof ladeProfile === 'function' ? ladeProfile() : heimProfile())) heimMerkeOffen('profil.' + p.id);
  const besten = heimBestenOffen();
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const voll = localStorage.key(i);
      if (!voll || voll.indexOf(PRAEFIX) !== 0) continue;
      const k = voll.slice(PRAEFIX.length);
      if (HEIM_DATEN.test(k)) heimMerkeOffen(k);
      if (k.indexOf('bestenliste.') === 0) {
        // Alte Bestenlisten von diesem Gerät mitnehmen (jede Runde bekommt eine Nummer)
        const liste = heimLese(k, []);
        if (!Array.isArray(liste)) continue;
        for (const e of liste) {
          if (!e || typeof e !== 'object') continue;
          if (!e.nr) e.nr = typeof rundenNummer === 'function' ? rundenNummer() : String(Math.random()).slice(2, 12);
          besten.push({ spiel: k.slice(12), eintrag: e });
        }
        heimSchreibe(k, liste);
      }
    }
  } catch (e) { /* kein localStorage — dann eben nicht */ }
  heimSchreibe('sync.besten', besten.slice(-50));
}

/* ============================================================
   EIN ABGLEICH — gibt ein Promise zurück (true = der Server war da)
   ============================================================ */
function heimAbgleich() {
  if (HEIM.laeuft) { HEIM.nochmal = true; return HEIM.laeuft; }
  if (typeof fetch !== 'function') return Promise.resolve(false);
  const ersterKontakt = !heimLese('sync.kennung', null);
  HEIM.laeuft = heimRunde(ersterKontakt)
    .catch(function () { HEIM.an = false; return false; })
    .then(function (da) {
      HEIM.laeuft = null;
      if (HEIM.nochmal && da) { HEIM.nochmal = false; return heimAbgleich(); }
      HEIM.nochmal = false;
      return da;
    });
  return HEIM.laeuft;
}

function heimRunde(ersterKontakt) {
  // Beim allerersten Mal nur holen — erst zusammenlegen, dann hochladen
  const offen = ersterKontakt ? {} : heimOffen();
  const besten = ersterKontakt ? [] : heimBestenOffen();
  const aenderungen = {};
  for (const k of Object.keys(offen)) aenderungen[k] = heimWertFuer(k);
  const anfrage = {
    kennung: heimLese('sync.kennung', undefined) || undefined,
    seit: ersterKontakt ? 0 : heimLese('sync.version', 0),
    aenderungen: aenderungen,
    besten: besten
  };
  return fetch(HEIM.adresse, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(anfrage),
    cache: 'no-store'
  }).then(function (r) {
    return r && r.ok ? r.json() : null;
  }).then(function (antwort) {
    if (!antwort || antwort.an !== true || typeof antwort.kennung !== 'string') { HEIM.an = false; return false; }
    HEIM.an = true;
    heimUebernimm(antwort, offen, besten, ersterKontakt);
    return true;
  });
}

/* Die Antwort des Servers eintragen */
function heimUebernimm(antwort, gesendet, gesendeteBesten, ersterKontakt) {
  const bekannt = heimLese('sync.kennung', null);
  if (bekannt && bekannt !== antwort.kennung) {
    // Der Heimserver wurde neu aufgesetzt: nichts wegwerfen, alles von hier hochladen
    heimSchreibe('sync.kennung', antwort.kennung);
    heimSchreibe('sync.version', 0);
    heimAllesOffen();
    HEIM.nochmal = true;
    return;
  }

  const daten = antwort.aenderungen && typeof antwort.aenderungen === 'object' ? antwort.aenderungen : {};
  if (ersterKontakt) heimLegeZusammen(daten);

  // Was seit dem Absenden hier schon wieder geändert wurde, behalten wir
  const offenJetzt = heimOffen();
  const nochOffen = function (k) { return k in offenJetzt && !(k in gesendet && gesendet[k] === offenJetzt[k]); };

  HEIM.stumm = true;
  let geaendert = false;
  let liste = heimProfile();
  try {
    for (const k of Object.keys(daten)) {
      if (nochOffen(k)) continue;
      const wert = daten[k];
      if (k.indexOf('profil.') === 0) {
        const id = k.slice(7);
        const vorher = liste.findIndex(function (p) { return p.id === id; });
        if (wert === null) {
          if (vorher !== -1) { liste.splice(vorher, 1); geaendert = true; }
          if (typeof loescheProfilDaten === 'function') loescheProfilDaten(id);
        } else if (vorher === -1) {
          liste.push(wert); geaendert = true;
        } else if (JSON.stringify(liste[vorher]) !== JSON.stringify(wert)) {
          liste[vorher] = wert; geaendert = true;
        }
      } else if (k.indexOf('bestenliste.') === 0) {
        const spiel = k.slice(12);
        const eigene = heimBestenOffen().filter(function (b) { return b.spiel === spiel; }).map(function (b) { return b.eintrag; });
        const zusammen = (Array.isArray(wert) ? wert : []).slice();
        for (const e of eigene) if (!zusammen.some(function (x) { return x.nr === e.nr; })) zusammen.push(e);
        zusammen.sort(function (a, b) { return b.punkte - a.punkte; });
        heimSchreibe(k, zusammen.slice(0, 10));
        geaendert = true;
      } else if (HEIM_DATEN.test(k)) {
        if (wert === null) heimLoesche(k); else heimSchreibe(k, wert);
        geaendert = true;
      }
    }
    if (antwort.voll) {
      // Alles, was der Server nicht (mehr) hat und hier nicht neu ist, ist anderswo gelöscht worden
      if (!ersterKontakt) {
        liste = liste.filter(function (p) {
          const bleibt = ('profil.' + p.id) in daten || nochOffen('profil.' + p.id);
          if (!bleibt) geaendert = true;
          return bleibt;
        });
        for (const k of heimGeteilteSchluessel()) {
          if (!(k in daten) && !nochOffen(k)) { heimLoesche(k); geaendert = true; }
        }
      }
    }
    heimSchreibe('profile', liste);
  } finally {
    HEIM.stumm = false;
  }
  HEIM.profilBild = heimProfilBild(liste);

  // Was der Server bekommen hat, ist nicht mehr offen
  const offen = heimOffen();
  for (const k of Object.keys(gesendet)) if (offen[k] === gesendet[k]) delete offen[k];
  heimSchreibe('sync.offen', offen);
  const gesendeteNr = gesendeteBesten.map(function (b) { return b.eintrag && b.eintrag.nr; });
  heimSchreibe('sync.besten', heimBestenOffen().filter(function (b) { return gesendeteNr.indexOf(b.eintrag && b.eintrag.nr) === -1; }));

  heimSchreibe('sync.kennung', antwort.kennung);
  heimSchreibe('sync.version', antwort.version);

  if (ersterKontakt) {
    // Jetzt erst hochladen, was dieses Gerät mitbringt
    heimAllesOffen();
    HEIM.nochmal = true;
  }
  if (geaendert) {
    for (const f of HEIM.beiNeu) { try { f(); } catch (e) { /* eine Seite darf die anderen nicht stören */ } }
  }
}

function heimGeteilteSchluessel() {
  const liste = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const voll = localStorage.key(i);
      if (voll && voll.indexOf(PRAEFIX) === 0 && HEIM_DATEN.test(voll.slice(PRAEFIX.length))) liste.push(voll.slice(PRAEFIX.length));
    }
  } catch (e) { /* egal */ }
  return liste;
}

/* ============================================================
   BEIM ERSTEN KONTAKT: gleiche Kinder zusammenlegen
   ============================================================ */
function heimLegeZusammen(daten) {
  const aufServer = [];
  for (const k of Object.keys(daten)) {
    if (k.indexOf('profil.') === 0 && daten[k]) aufServer.push(daten[k]);
  }
  const liste = typeof ladeProfile === 'function' ? ladeProfile() : heimProfile();
  const bleiben = [];
  let veraendert = false;
  for (const p of liste) {
    if (aufServer.some(function (s) { return s.id === p.id; })) { bleiben.push(p); continue; }
    const gleich = aufServer.find(function (s) { return s.name.toLowerCase() === String(p.name).toLowerCase(); });
    if (!gleich) { bleiben.push(p); continue; }
    veraendert = true;
    if (gleich.pinHash && gleich.pinHash === p.pinHash) {
      heimZieheUm(p.id, gleich.id, daten);      // dasselbe Kind: alles zum Profil vom Server
    } else {
      // Gleicher Name, andere PIN: zwei verschiedene Kinder — dieses bekommt eine Nummer
      const vergeben = aufServer.concat(liste).map(function (x) { return String(x.name).toLowerCase(); });
      let nr = 2;
      while (vergeben.indexOf((p.name + ' ' + nr).toLowerCase()) !== -1) nr++;
      p.name = String(p.name).slice(0, 9) + ' ' + nr;
      bleiben.push(p);
    }
  }
  if (veraendert) {
    HEIM.stumm = true;
    heimSchreibe('profile', bleiben);
    HEIM.stumm = false;
  }
}

/* Alle Daten von Profil »von« zu Profil »nach« (das vom Server) umziehen */
function heimZieheUm(von, nach, daten) {
  const anfang = 'p.' + von + '.';
  for (const k of heimGeteilteSchluessel()) {
    if (k.indexOf(anfang) !== 0) continue;
    const ziel = 'p.' + nach + '.' + k.slice(anfang.length);
    const hier = heimLese(k, null);
    const dort = ziel in daten ? daten[ziel] : null;
    let wert = hier;
    if (dort !== null && dort !== undefined) {
      wert = dort;
      // Bei Punkten zählt der höhere Bestwert, und die Spiele werden zusammengezählt
      if (/\.spiele\./.test(k) && hier && typeof hier === 'object' && typeof dort === 'object') {
        wert = Object.assign({}, dort, {
          bestwert: Math.max(hier.bestwert || 0, dort.bestwert || 0),
          anzahl: (hier.anzahl || 0) + (dort.anzahl || 0)
        });
      }
    }
    heimSchreibe(ziel, wert);
    daten[ziel] = wert;            // damit das Eintragen gleich danach nichts zurückdreht
    heimLoesche(k);
  }
  if (heimLese('aktivProfil', null) === von) heimSchreibe('aktivProfil', nach);
}

/* ============================================================
   LOSGEHEN
   ============================================================ */
HEIM.profilBild = heimProfilBild(heimProfile());

if (typeof document !== 'undefined' && document.addEventListener) {
  // Beim Laden einmal abgleichen — die Seite malt erst, was das Gerät schon weiß
  heimAbgleich();
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') heimAbgleich();
  });
  if (typeof window !== 'undefined' && window.addEventListener) {
    // Beim Verlassen noch schnell schicken, was offen ist (ohne auf Antwort zu warten)
    window.addEventListener('pagehide', function () {
      const offen = heimOffen();
      if (!Object.keys(offen).length && !heimBestenOffen().length) return;
      if (!heimLese('sync.kennung', null) || typeof navigator === 'undefined' || !navigator.sendBeacon) return;
      const aenderungen = {};
      for (const k of Object.keys(offen)) aenderungen[k] = heimWertFuer(k);
      const text = JSON.stringify({ kennung: heimLese('sync.kennung', undefined), seit: heimLese('sync.version', 0),
                                    aenderungen: aenderungen, besten: heimBestenOffen() });
      try { navigator.sendBeacon(HEIM.adresse, new Blob([text], { type: 'application/json' })); } catch (e) { /* egal */ }
    });
  }
  setInterval(function () {
    if (document.visibilityState !== 'hidden') heimAbgleich();
  }, 30000);
}
