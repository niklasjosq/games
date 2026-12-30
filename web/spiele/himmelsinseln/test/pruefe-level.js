/* ============================================================
   DER LEVEL-PRÜFER — ist ein Level überhaupt zu schaffen?

   Erst schaut er, ob alles zusammenpasst (jedes Tor, jede Platte, jede
   Aufgabe, die irgendwo genannt wird, muss es geben). Dann löst er das
   Level im Kopf: Was ist vom Start aus zu erreichen? Welche Auslöser
   gehen damit? Was wird dadurch neu erreichbar? — so lange, bis sich
   nichts mehr ändert. Am Ende muss »geschafft« herauskommen, und zwar
   auch für ein Kind ganz allein (dann müssen Kisten die Freunde ersetzen).

     pruefeLevel(H, level) → [] oder eine Liste von Fehlern
   ============================================================ */

function pruefeLevel(H, level) {
  const fehler = [];
  const sag = (t) => fehler.push(t);

  /* ---------- Passt alles zusammen? ---------- */
  if (!/^[a-z0-9-]{1,30}$/.test(level.id || '')) sag('Die id »' + level.id + '« darf nur a–z, 0–9 und - haben.');
  const breite = level.raster[0].length;
  level.raster.forEach((z, y) => { if (z.length !== breite) sag('Zeile ' + y + ' ist ' + z.length + ' statt ' + breite + ' Zeichen lang.'); });
  if (fehler.length) return fehler;
  let karte;
  try { karte = H.baueSperren(H.leseLevel(level)); } catch (e) { return [e.message]; }
  const nach = {};
  for (const o of karte.objekte) nach[o.id] = o;
  const benutzt = new Set(level.raster.join('').split(''));
  for (const c of Object.keys(level.legende)) {
    if (H.hat(H.FELDER, c)) sag('Das Zeichen »' + c + '« ist schon ein Bodenfeld.');
    if (!benutzt.has(c)) sag('»' + c + '« steht in der Legende, aber nicht im Bild.');
    const e = level.legende[c];
    if (e.wesen && !H.hat(H.WESEN, e.wesen)) sag('Das Wesen »' + e.wesen + '« gibt es nicht.');
    if (e.wesen && !e.gruppe) sag('Dem Wesen »' + c + '« fehlt eine Gruppe.');
  }
  const starts = karte.objekte.filter((o) => o.art === 'start');
  if (starts.length !== 1) return fehler.concat('Es braucht genau einen Start, nicht ' + starts.length + '.');
  if (!karte.objekte.some((o) => o.art === 'lager')) sag('Es gibt kein Lagerfeuer.');

  const quests = {};
  for (const q of level.quests) {
    if (quests[q.id]) sag('Die Aufgabe »' + q.id + '« gibt es doppelt.');
    quests[q.id] = q;
    if (!(q.anzahl >= 1)) sag('Bei »' + q.id + '« fehlt die Anzahl.');
    if (q.ort && !nach[q.ort]) sag('Aufgabe »' + q.id + '«: den Ort »' + q.ort + '« gibt es nicht.');
  }
  const gruppen = new Set(karte.wesen.map((w) => w.gruppe));
  const verteidigungen = level.verteidigungen || {};
  const gibt = (id, art, wo) => {
    if (!nach[id]) sag(wo + ': »' + id + '« gibt es nicht.');
    else if (art && art.indexOf(nach[id].art) === -1) sag(wo + ': »' + id + '« ist kein(e) ' + art.join('/') + '.');
  };
  const pruefeWenn = (wenn, wo) => {
    for (const b of wenn || []) for (const art of Object.keys(b)) {
      if (H.BEDINGUNGEN.indexOf(art) === -1) sag(wo + ': die Bedingung »' + art + '« gibt es nicht.');
      else if (art === 'platten') b[art].forEach((id) => gibt(id, ['platte'], wo));
      else if (art === 'hebel' || art === 'folge') b[art].forEach((id) => gibt(id, ['hebel'], wo));
      else if (art === 'strahl') b[art].forEach((id) => gibt(id, ['auge'], wo));
      else if (art === 'feuer') b[art].forEach((id) => gibt(id, ['feuer'], wo));
      else if (art === 'runen') Object.keys(b[art]).forEach((id) => {
        gibt(id, ['rune'], wo);
        if (nach[id] && !nach[id].daten.zeichen[b[art][id]]) sag(wo + ': »' + id + '« hat kein Zeichen Nr. ' + b[art][id] + '.');
      });
      else if (art === 'quest' && !quests[b[art]]) sag(wo + ': die Aufgabe »' + b[art] + '« gibt es nicht.');
      else if (art === 'zaehler') Object.keys(b[art]).forEach((k) => pruefeZaehler(k, wo));
    }
  };
  const pruefeDann = (dann, wo) => {
    for (const a of dann || []) {
      const art = Object.keys(a).find((k) => H.AKTIONEN.indexOf(k) !== -1);
      if (!art) { sag(wo + ': unbekannte Aktion ' + JSON.stringify(a)); continue; }
      if (art === 'oeffne' || art === 'schliesse') gibt(a[art], ['tor', 'lift'], wo);
      if (art === 'quest' && !quests[a.quest]) sag(wo + ': die Aufgabe »' + a.quest + '« gibt es nicht.');
      if (art === 'wecke' && !gruppen.has(a.wecke)) sag(wo + ': die Gruppe »' + a.wecke + '« gibt es nicht.');
      if (art === 'verteidige' && !verteidigungen[a.verteidige]) sag(wo + ': die Verteidigung »' + a.verteidige + '« gibt es nicht.');
    }
  };
  function pruefeZaehler(k, wo) {
    const [art, rest] = k.split(':');
    if (art === 'fund' && !karte.objekte.some((o) => o.art === 'fund' && o.daten.was === rest)) sag(wo + ': niemand legt »' + rest + '« hin.');
    if (art === 'gebracht' && !karte.objekte.some((o) => o.art === 'folger' && o.daten.was === rest)) sag(wo + ': kein »' + rest + '« zum Nachlaufen da.');
    if (art === 'besiegt' && !gruppen.has(rest)) sag(wo + ': die Gruppe »' + rest + '« gibt es nicht.');
    if (art === 'verteidigt' && !verteidigungen[rest]) sag(wo + ': die Verteidigung »' + rest + '« gibt es nicht.');
    if (art === 'gebiet' && !nach[rest]) sag(wo + ': das Gebiet »' + rest + '« gibt es nicht.');
    if (['fund', 'besiegt', 'verteidigt', 'gebiet', 'merker', 'gerettet', 'feuer', 'truhe', 'gebracht'].indexOf(art) === -1) sag(wo + ': »' + k + '« zählt niemand.');
  }
  level.ausloeser.forEach((a, i) => { pruefeWenn(a.wenn, 'Auslöser ' + i); pruefeDann(a.dann, 'Auslöser ' + i); });
  for (const q of level.quests) { pruefeZaehler(q.zaehlt, 'Aufgabe »' + q.id + '«'); pruefeDann(q.danach, 'Aufgabe »' + q.id + '«'); }
  for (const o of karte.objekte) {
    if (o.art === 'npc') o.daten.texte.forEach((t) => { pruefeWenn(t.wenn, o.id); pruefeDann(t.dann, o.id); });
    if (o.art === 'lift') gibt(o.daten.ziel, ['lift'], o.id);
    if (o.art === 'folger') gibt(o.daten.ziel, null, o.id);
    if (o.art === 'strahler' && H.RICHTUNGEN.indexOf(o.daten.richtung) === -1) sag(o.id + ': die Richtung »' + o.daten.richtung + '« gibt es nicht.');
    if (o.art === 'feuer' && o.daten.wecke && !gruppen.has(o.daten.wecke)) sag(o.id + ': die Gruppe »' + o.daten.wecke + '« gibt es nicht.');
  }
  for (const typ of new Set(karte.wesen.map((w) => w.typ))) {
    if (H.hat(H.WESEN, typ) && H.WESEN[typ].schmilzt && !karte.objekte.some((o) => o.art === 'tragbar' && o.daten.licht)) sag('Für »' + typ + '« braucht es eine Glut zum Tragen.');
    if (H.hat(H.WESEN, typ) && H.WESEN[typ].nurImStrahl && !karte.objekte.some((o) => o.art === 'strahler')) sag('Für »' + typ + '« braucht es einen Lichtstrahl.');
  }
  for (const id of Object.keys(verteidigungen)) {
    gibt(verteidigungen[id].herz, ['herz'], 'Verteidigung ' + id);
    for (const welle of verteidigungen[id].wellen) for (const g of welle) {
      gibt(g.von, ['quelle'], 'Verteidigung ' + id);
      if (!H.hat(H.WESEN, g.typ)) sag('Verteidigung ' + id + ': das Wesen »' + g.typ + '« gibt es nicht.');
    }
  }
  if (fehler.length) return fehler;

  /* ---------- Im Kopf lösen ---------- */
  const b = karte.breite;
  const getan = new Set(), zaehler = {}, fertig = new Set(), aktiv = new Set(), schluessel = new Set(), liftAn = new Set();
  let geschafft = false, da = null, neu = true;
  const plus = (k) => { zaehler[k] = (zaehler[k] || 0) + 1; };
  const einmal = (was, fn) => { if (!getan.has(was)) { getan.add(was); neu = true; fn(); } };
  const feldDa = (x, y) => da[Math.floor(y) * b + Math.floor(x)] === 1;
  const nah = (o) => {
    const orte = o.zellen ? o.zellen.map((c) => [c[0], c[1]]) : [[Math.floor(o.x), Math.floor(o.y)]];
    return orte.some((c) => feldDa(c[0], c[1]) || feldDa(c[0] + 1, c[1]) || feldDa(c[0] - 1, c[1]) || feldDa(c[0], c[1] + 1) || feldDa(c[0], c[1] - 1));
  };
  const kisten = () => karte.objekte.filter((o) => o.art === 'tragbar' && o.daten.schwer && nah(o)).length;
  /* Lassen sich die Spiegel (nur die erreichbaren) so drehen, dass alle Augen Licht haben? */
  const strahlGeht = (augen) => {
    const spiegel = karte.objekte.filter((o) => o.art === 'spiegel' && nah(o));
    for (let m = 0; m < 1 << spiegel.length; m++) {
      const trifft = new Set();
      for (const s of karte.objekte) if (s.art === 'strahler') {
        for (const id of H.verfolgeStrahl(karte, s, karte.objekte, (id) => { const i = spiegel.indexOf(nach[id]), a = nach[id].daten.anfang || 0; return i !== -1 && m >> i & 1 ? 1 - a : a; }).trifft) trifft.add(id);
      }
      if (augen.every((id) => trifft.has(id))) return true;
    }
    return false;
  };
  const wieOft = (k) => zaehler[k] || 0;
  const stimmt = (wenn, waehrend) => (wenn || []).every((w) => Object.keys(w).every((art) => {
    const v = w[art];
    if (art === 'platten') return v.every((id) => nah(nach[id])) && v.length <= kisten() + (waehrend ? 0 : 1);
    if (art === 'hebel' || art === 'folge') return v.every((id) => nah(nach[id]));
    if (art === 'strahl') return strahlGeht(v);
    if (art === 'feuer') return v.every((id) => nah(nach[id]));
    if (art === 'runen') return Object.keys(v).every((id) => nah(nach[id]));
    if (art === 'zaehler') return Object.keys(v).every((k) => wieOft(k) >= v[k]);
    if (art === 'quest') return fertig.has(v);
    return false;
  }));
  const tue = (dann) => {
    for (const a of dann || []) {
      if (a.oeffne) { if (nach[a.oeffne].art === 'tor') H.setzeTor(karte, nach[a.oeffne], true); else liftAn.add(a.oeffne); }
      if (a.quest) aktiv.add(a.quest);
      if (a.merker) plus('merker:' + a.merker);
      if (a.wecke) getan.add('gruppe-da:' + a.wecke);
      if (a.geschafft) geschafft = true;
      if (a.verteidige) {
        const V = verteidigungen[a.verteidige];
        const alle = V.wellen.every((w) => w.every((g) => feldDa(nach[g.von].x, nach[g.von].y)));
        if (alle && nah(nach[V.herz])) plus('verteidigt:' + a.verteidige);
        else sag('Verteidigung ' + a.verteidige + ': die Wellen kommen gar nicht bis zum Herz.');
      }
    }
  };
  for (const q of level.quests) if (q.start) aktiv.add(q.id);
  for (const o of karte.objekte) if (o.art === 'lift' && o.daten.an) liftAn.add(o.id);      // manche laufen von Anfang an

  for (let runde = 0; runde < 300 && neu; runde++) {
    neu = false;
    da = H.erreichbar(karte, starts[0].x, starts[0].y);
    for (let n = 0; n < 6; n++) {
      for (const o of karte.objekte) {
        if (o.art !== 'lift' || !liftAn.has(o.id) || !nah(o)) continue;
        const z = nach[o.daten.ziel];
        if (feldDa(z.x, z.y)) continue;
        const dort = H.erreichbar(karte, z.x, z.y);
        for (let i = 0; i < dort.length; i++) if (dort[i]) da[i] = 1;
      }
    }
    for (const o of karte.objekte) {
      if (!nah(o)) continue;
      if (o.art === 'fund') einmal(o.id, () => plus('fund:' + o.daten.was));
      if (o.art === 'schluessel') einmal(o.id, () => schluessel.add(o.daten.farbe));
      if (o.art === 'gefangener') einmal(o.id, () => plus('gerettet'));
      if (o.art === 'feuer') einmal(o.id, () => { plus('feuer'); if (o.daten.wecke) getan.add('gruppe-da:' + o.daten.wecke); });
      if (o.art === 'truhe') einmal(o.id, () => plus('truhe'));
      if (o.art === 'gebiet') einmal(o.id, () => plus('gebiet:' + o.id));
      if (o.art === 'tor' && o.daten.schluessel && schluessel.has(o.daten.schluessel)) einmal(o.id, () => H.setzeTor(karte, o, true));
      if (o.art === 'folger' && nah(nach[o.daten.ziel])) einmal(o.id, () => plus('gebracht:' + o.daten.was));
      if (o.art === 'tor' && o.daten.schmilzt && karte.objekte.some((k) => k.art === 'tragbar' && k.daten.licht && nah(k))) einmal(o.id, () => H.setzeTor(karte, o, true));
      if (o.art === 'npc') {
        const i = o.daten.texte.findIndex((t) => stimmt(t.wenn));
        if (i !== -1) einmal(o.id + '#' + i, () => tue(o.daten.texte[i].dann));
      }
    }
    for (const g of gruppen) {
      const wesen = karte.wesen.filter((w) => w.gruppe === g);
      const kommen = wesen.every((w) => !w.wartet) || getan.has('gruppe-da:' + g) || /^phase\d$/.test(g);
      if (kommen && wesen.every((w) => feldDa(w.x, w.y))) einmal('besiegt:' + g, () => plus('besiegt:' + g));
    }
    level.ausloeser.forEach((a, i) => { if (stimmt(a.wenn, a.waehrend)) einmal('ausloeser' + i, () => tue(a.dann)); });
    for (const q of level.quests) {
      if (aktiv.has(q.id) && !fertig.has(q.id) && wieOft(q.zaehlt) >= q.anzahl) { fertig.add(q.id); neu = true; tue(q.danach); }
    }
  }

  if (!geschafft) sag('Das Level ist nicht zu schaffen. Erledigt: ' + [...fertig].join(', ') + '. Offen: ' + [...aktiv].filter((q) => !fertig.has(q)).join(', ') + '.');
  for (const q of level.quests) if (!fertig.has(q.id)) sag('Die Aufgabe »' + q.id + '« lässt sich nie erledigen.');
  for (const o of karte.objekte) {
    if (['fund', 'truhe', 'gefangener', 'npc', 'tafel', 'tragbar', 'schluessel', 'ableiter', 'lager', 'folger', 'spiegel', 'hebel', 'feuer', 'lift'].indexOf(o.art) !== -1 && !nah(o)) sag('»' + o.id + '« ist nie zu erreichen.');
  }
  for (const w of karte.wesen) if (!feldDa(w.x, w.y)) sag('Ein ' + w.typ + ' bei ' + w.x + '/' + w.y + ' ist nie zu erreichen.');
  return fehler;
}

module.exports = { pruefeLevel };
