/* ============================================================
   LEVEL 2 — KRISTALLGROTTEN (dunkel!)

   Eine Laterne tragen, Hebel in der richtigen Reihenfolge, zwei
   Schlüssel, drei Bergleute befreien, Kristalle für den Windlift
   sammeln und ihn dann verteidigen. Zum Schluss: der Gewitterwidder.
   ============================================================ */

HIMMEL.meldeLevel({
  id: 'kristallgrotten', nr: 2, name: 'Kristallgrotten', symbol: '💎',
  text: 'Tief im Inneren einer schwebenden Insel. Ohne Licht sieht man hier kaum die Hand vor Augen.',
  stufe: 3, wesenStufe: 3,
  dunkel: true, look: 'hoehle', musik: 'hoehle',
  zielzeit: 1000,
  boden: '_',

  raster: [
    '##############################################################',
    '##############################################################',
    '#############^___^_#############################^__^____######',
    '###########____________########################__________#####',
    '###########______X______######################____________####',
    '#########_M______________#####################^___f____x__####',
    '########_____x_____d_____________####___#####____c__c______###',
    '########___R_____________________####_i_####_____________N__##',
    '#########______d__________________###___####__________c_____##',
    '###########__________^^_#######___###___####______x_____b_^###',
    '#############___^##############^__###___####_____________#####',
    '###############################__^###__^####___##_____########',
    '###############################___###_______rrr###############',
    '###############################________________###############',
    '###############_____###########____#_____#_____###############',
    '#############_____2___#########__f_____________###############',
    '############___1_____3__######_____________f__#########__#####',
    '############__x__________#####______Q_________#######_____####',
    '############______________g____________________######______###',
    '############______________g____________H__#____######____Z__##',
    '############_f__________^_g__________________v_######__w____##',
    '############______u_____#####_____D____________######____f####',
    '############___________#######________________################',
    '#############__^_____###########_^________f____###############',
    '##################___###############___________###############',
    '##################___################______#___###############',
    '##################___################____###lll###############',
    '##################________###########___####___##_____^#######',
    '#####__^_########___________#########___####___#_________^####',
    '###______^__####________n_x___#######_j_####______________^###',
    '##___________###______n_______#######___####______e_____W__###',
    '#______C_____^_____t__________##############^_________y____###',
    '#__________________________p__##############_______________###',
    '##___S___G_______________n___###############____z___y____X####',
    '###__________#####__K__________k_________####^_________x__####',
    '###______L__######_____________k_________^####____x_______####',
    '###________^#######________######__________####_________f_####',
    '####______########################^____X__#######________#####',
    '##################################________####################',
    '##############################################################',
    '##############################################################'
  ],

  legende: {
    S: { art: 'start' },
    C: { art: 'lager', id: 'lager-eingang' },
    D: { art: 'lager', id: 'lager-halle' },
    G: { art: 'npc', id: 'grimma', name: 'Bergfrau Grimma', look: 'grimma', texte: [
      { wenn: [{ quest: 'bergleute' }], text: 'Alle drei sind wieder da! Ihr seid Gold wert. Nein — Kristall!' },
      { wenn: [{ zaehler: { 'merker:grimma': 1 } }], text: 'Nehmt die Laterne mit. Nebelschleicher kann man nur im Licht richtig treffen!' },
      { text: 'Psst! Der Sturm hat Nebelschleicher in unsere Stollen geweht, und drei von uns sitzen fest. Nehmt meine Laterne: Wer sie trägt, kann nicht kämpfen — aber alle anderen sehen dann, wohin sie hauen.', dann: [{ merker: 'grimma' }] }
    ] },
    Q: { art: 'npc', id: 'kuno', name: 'Liftmeister Kuno', look: 'kuno', texte: [
      { wenn: [{ quest: 'lift' }], text: 'Er läuft! Hinten in der Halle steht der Lift. Er bringt euch direkt zum Splitter.' },
      { wenn: [{ zaehler: { 'merker:kuno': 1 } }], text: 'Haltet sie vom Kristallherz fern, bis es geladen ist!' },
      { wenn: [{ quest: 'bergleute' }, { quest: 'kristalle' }], text: 'Alle da, und genug Kristalle! Ich lade jetzt das Herz vom Lift. Das leuchtet so hell, das merken DIE auch. Macht euch bereit!', dann: [{ merker: 'kuno' }, { verteidige: 'lift' }] },
      { text: 'Der Windlift zum Splitter steht still. Ich brauche fünf Kristalle — und ohne meine drei Bergleute fahre ich keinen Meter. Der rote Schlüssel liegt im Nordwesten, bei den Käfern.' }
    ] },
    L: { art: 'tragbar', id: 'laterne', licht: 5, look: 'laterne' },
    f: { art: 'lampe', id: 'lampe', licht: 5.5, look: 'leuchtkristall' },
    t: { art: 'tafel', id: 'tafel-kammer', titel: 'Alte Vorratskammer', text: 'Das Gitter im Osten bleibt nur offen, solange die Platte gedrückt ist.' },
    u: { art: 'tafel', id: 'tafel-hebel', titel: 'Spruch der Bergleute', text: 'Erst geht der MOND schlafen, dann steht die SONNE auf, und am Abend kommt der STERN.' },
    1: { art: 'hebel', id: 'hebel-sonne', zeichen: '☀️' },
    2: { art: 'hebel', id: 'hebel-stern', zeichen: '⭐' },
    3: { art: 'hebel', id: 'hebel-mond', zeichen: '🌙' },
    K: { art: 'tragbar', id: 'kiste', schwer: true, look: 'kiste' },
    p: { art: 'platte', id: 'platte' },
    k: { art: 'tor', id: 'gitter-kammer', look: 'gitter' },
    g: { art: 'tor', id: 'tor-halle', look: 'tor' },
    r: { art: 'tor', id: 'tor-rot', look: 'tor', schluessel: 'rot' },
    l: { art: 'tor', id: 'tor-blau', look: 'tor', schluessel: 'blau' },
    R: { art: 'schluessel', id: 'schluessel-rot', farbe: 'rot' },
    b: { art: 'schluessel', id: 'schluessel-blau', farbe: 'blau' },
    x: { art: 'fund', id: 'kristall', was: 'kristall', look: 'kristall' },
    X: { art: 'truhe', id: 'truhe', gold: 35, selten: 2 },
    M: { art: 'gefangener', id: 'mira', name: 'Mira', look: 'bergmann', text: 'Endlich! Ich dachte schon, ich muss die Käfer heiraten. Ich laufe zu Kuno!' },
    N: { art: 'gefangener', id: 'nils', name: 'Nils', look: 'bergmann', text: 'Danke! Passt auf, der blaue Schlüssel lag hier irgendwo herum.' },
    W: { art: 'gefangener', id: 'wanja', name: 'Wanja', look: 'bergmann', text: 'Frei! Sagt Kuno, er soll den Lift anwerfen!' },
    H: { art: 'herz', id: 'liftherz', look: 'kristallherz', name: 'Kristallherz' },
    i: { art: 'quelle', id: 'nord' },
    j: { art: 'quelle', id: 'sued' },
    v: { art: 'lift', id: 'lift-halle', ziel: 'lift-splitter' },
    w: { art: 'lift', id: 'lift-splitter', ziel: 'lift-halle' },
    Z: { art: 'fund', id: 'splitter', was: 'splitter', look: 'splitter' },
    n: { wesen: 'nebelschleicher', gruppe: 'eingang' },
    d: { wesen: 'donnerkaefer', gruppe: 'kaefer' },
    c: { wesen: 'blitzbrut', gruppe: 'brut' },
    y: { wesen: 'nebelschleicher', gruppe: 'tiefe' },
    e: { wesen: 'donnerkaefer', gruppe: 'tiefe' },
    z: { wesen: 'hagelwerfer', gruppe: 'tiefe' }
  },

  verteidigungen: {
    lift: {
      herz: 'liftherz', leben: 300, pause: 7,
      wellen: [
        [{ typ: 'wirbelwicht', anzahl: 4, von: 'nord' }, { typ: 'wirbelwicht', anzahl: 2, von: 'sued' }],
        [{ typ: 'blitzbrut', anzahl: 3, von: 'sued' }, { typ: 'hagelwerfer', anzahl: 1, von: 'nord' }],
        [{ typ: 'gewitterwidder', anzahl: 1, von: 'nord' }, { typ: 'wirbelwicht', anzahl: 2, von: 'sued' }]
      ]
    }
  },

  quests: [
    { id: 'hebel', titel: 'Öffnet das Tor zur großen Halle', zaehlt: 'merker:halle', anzahl: 1, start: true, lohn: { gold: 15, ep: 30 }, ort: 'hebel-mond',
      danach: [{ quest: 'bergleute' }, { quest: 'kristalle' }] },
    { id: 'bergleute', titel: 'Befreit die drei Bergleute', zaehlt: 'gerettet', anzahl: 3, lohn: { gold: 30, ep: 60 }, punkte: 200, ort: 'mira' },
    { id: 'kristalle', titel: 'Sammelt Kristalle für den Windlift', zaehlt: 'fund:kristall', anzahl: 5, lohn: { gold: 20, ep: 30 } },
    { id: 'lift', titel: 'Verteidigt das Kristallherz', zaehlt: 'verteidigt:lift', anzahl: 1, lohn: { gold: 50, ep: 80 }, punkte: 250, ort: 'kuno',
      danach: [{ oeffne: 'lift-halle' }, { oeffne: 'lift-splitter' }, { sage: 'Er läuft wieder! Steigt ein, der Lift bringt euch zum Splitter!', wer: 'Liftmeister Kuno' }, { quest: 'splitter' }] },
    { id: 'splitter', titel: 'Fahrt mit dem Windlift zum Splitter', zaehlt: 'fund:splitter', anzahl: 1, ort: 'lift-halle', danach: [{ geschafft: true }] },
    { id: 'truhen', titel: 'Findet alle Schatztruhen', zaehlt: 'truhe', anzahl: 3, start: true, freiwillig: true, lohn: { gold: 40, ep: 30 }, punkte: 150 }
  ],

  ausloeser: [
    { wenn: [{ folge: ['hebel-mond', 'hebel-sonne', 'hebel-stern'] }], dann: [{ oeffne: 'tor-halle' }, { merker: 'halle' }] },
    { wenn: [{ platten: ['platte'] }], dann: [{ oeffne: 'gitter-kammer' }], waehrend: true },
    { wenn: [{ quest: 'bergleute' }, { quest: 'kristalle' }], dann: [{ quest: 'lift' }, { sage: 'Hört ihr mich? Kommt zu mir in die Halle, wir können anfangen!', wer: 'Liftmeister Kuno' }] }
  ]
});
