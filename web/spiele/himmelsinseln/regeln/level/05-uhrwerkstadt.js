/* ============================================================
   LEVEL 5 — UHRWERKSTADT

   Hier dreht sich alles um Licht und Zeit: Spiegel lenken Sonnenstrahlen
   um die Ecke, Aufzieh-Hebel springen nach ein paar Sekunden zurück.
   Drei Zahnräder für die große Uhr, dann die Uhr verteidigen — und der
   Rostkoloss, der erst im Sonnenstrahl weich wird.
   ============================================================ */

HIMMEL.meldeLevel({
  id: 'uhrwerkstadt', nr: 5, name: 'Uhrwerkstadt', symbol: '⚙️',
  text: 'Eine Stadt aus Messing und Zahnrädern. Doch die große Uhr steht still — und mit ihr die ganze Stadt.',
  stufe: 7, wesenStufe: 7,
  dunkel: false, look: 'uhrwerk', musik: 'uhrwerk',
  zielzeit: 1100,
  boden: '_',

  raster: [
    '                                                                          ',
    '     ###############################      ######################          ',
    '     ##############_R__#############      ######################          ',
    '  #################____################   ##_X_____^___^____^^___#        ',
    '  ##################nn#################   ##_____________________#        ',
    '  ##^_____________^____^____________g##   ##_____________________#  ___   ',
    '  ##_____e___________________d_______##   ##_____________K_______# _____  ',
    '  ##________d________________________##   ##_____________________bb______ ',
    '  ##_l_____________________________m_##   ##8________J___________bb__Z___ ',
    '  ##_________#__d_______x___#___e____##   ##_____________________# _____  ',
    '  ##__^______#____________u_#_______^##   ##_____________________#  ___   ',
    '  #####################___#############   ##_______________L____9#        ',
    '  #####################___##################_____________________#        ',
    '  #####################___##################_____w__________^___^#        ',
    '             ##########___####################__##################        ',
    '             ##____________^____^_############aa###################       ',
    '             ##_g_________________############__###################       ',
    '   ############___#___________#___#####________________######             ',
    '   ############____________c______#####_7___________I__######             ',
    ' ##############^__________________#####4____A__________######             ',
    ' ##__________##___D_______________#####________k_______######             ',
    ' ##1____2____##___________________#####__________H____6#___##             ',
    ' ##________t_##______________________y_________________o_R_##             ',
    ' ##__________pp_________U______________________________o___##             ',
    ' ##__S_______pp___________________#####v___________k___#___##             ',
    ' ##__________##______F____________#####_____B____G_____######             ',
    ' ##___C______##___________________#####____________E___######             ',
    ' ##__________##___________________#####________________######             ',
    ' ##_____3____##______________c____#####_g___________5__######             ',
    '    ###########^__#___c_______#___###########################             ',
    '    ###########_________________g_###########################             ',
    '    ###########____________^______########################                ',
    '    ###################___################################                ',
    '    ###################___################################                ',
    '    ###################_z_#################              ^____^_^         ',
    '    #######________^________^____________##            _____g______       ',
    '    #######__________________________h___##           _____________       ',
    '    ##____#___________________f__________##         __________j____       ',
    '    ##_R__s_______f______________________##        ________________       ',
    '    ##____s_____#____#_________#____#____##        ______________X_       ',
    '    ##____#________________i______f______##         ___Q___________       ',
    '    #######____h______f________________P_##          __________j___       ',
    '    #######_g_____^^_____^^_________^^___##            ___________        ',
    '       #################################                 _____^_          ',
    '       #################################                                  ',
    '                                                                          '
  ],

  legende: {
    S: { art: 'start' },
    C: { art: 'lager', id: 'lager-tor' },
    D: { art: 'lager', id: 'lager-platz' },
    E: { art: 'lager', id: 'lager-halle' },
    F: { art: 'npc', id: 'tilda', name: 'Uhrmacherin Tilda', look: 'tilda', texte: [
      { wenn: [{ quest: 'koloss' }], text: 'Ihr habt ihn einfach … eingeschmolzen? Daraus baue ich eine Rutsche für die Schule!' },
      { wenn: [{ quest: 'uhr' }], text: 'Rost ist hart, aber heißer Rost wird weich wie Butter. Dreht im Schrottplatz an den Spiegeln und lockt ihn ins Licht!' },
      { wenn: [{ zaehler: { 'merker:tilda': 1 } }], text: 'Haltet sie von der Uhr fern! Und weg da, wenn eine Tickwanze umfällt — die knallt noch!' },
      { wenn: [{ quest: 'raeder' }], text: 'Alle drei Räder! Dann setze ich sie jetzt ein. Das dauert ein bisschen, und es wird laut. Bereit?', dann: [{ merker: 'tilda' }, { verteidige: 'uhr' }] },
      { text: 'Die Uhr steht, und mit ihr alles andere. Mir fehlen drei Zahnräder: eins in der Werkstatt im Norden, eins im Spiegelsaal im Osten, eins in der Fabrik im Süden.' }
    ] },
    t: { art: 'tafel', id: 'tafel-tor', titel: 'Lichtschloss', text: 'Das Tor geht auf, sobald Sonnenlicht auf das Auge fällt. Spiegel kann man drehen: einfach antippen.' },
    u: { art: 'tafel', id: 'tafel-werkstatt', titel: 'Aufzieh-Hebel', text: 'Beide Hebel müssen ZUGLEICH unten sein. Sie springen nach ein paar Sekunden zurück — also verteilt euch und zählt bis drei! (Wer allein ist: rennen!)' },
    v: { art: 'tafel', id: 'tafel-spiegel', titel: 'Der Spiegelsaal', text: 'Zwei Strahlen, zwei Augen. Dreht einen Spiegel und schaut, wohin das Licht läuft. Ein Strahl darf den anderen ruhig kreuzen.' },
    w: { art: 'tafel', id: 'tafel-schrott', titel: 'Schrottplatz', text: 'Achtung, Koloss! Rost hält fast alles aus. Nur wenn er im Sonnenstrahl steht, wird er weich.' },
    1: { art: 'strahler', id: 'linse-tor', richtung: 'osten' },
    2: { art: 'spiegel', id: 'spiegel-tor', anfang: 0 },
    3: { art: 'auge', id: 'auge-tor' },
    4: { art: 'strahler', id: 'linse-west', richtung: 'osten' },
    5: { art: 'strahler', id: 'linse-sued', richtung: 'norden' },
    6: { art: 'auge', id: 'auge-ost' },
    7: { art: 'auge', id: 'auge-nord' },
    A: { art: 'spiegel', id: 'spiegel-a', anfang: 0 },
    B: { art: 'spiegel', id: 'spiegel-b', anfang: 0 },
    G: { art: 'spiegel', id: 'spiegel-c', anfang: 1 },
    H: { art: 'spiegel', id: 'spiegel-d', anfang: 0 },
    I: { art: 'spiegel', id: 'spiegel-e', anfang: 0 },
    8: { art: 'strahler', id: 'linse-arena', richtung: 'osten' },
    9: { art: 'strahler', id: 'linse-arena2', richtung: 'westen' },
    J: { art: 'spiegel', id: 'spiegel-arena', anfang: 1 },
    L: { art: 'spiegel', id: 'spiegel-arena2', anfang: 0 },
    l: { art: 'hebel', id: 'hebel-west', zeichen: '⏳', dauer: 8 },
    m: { art: 'hebel', id: 'hebel-ost', zeichen: '⏳', dauer: 8 },
    p: { art: 'tor', id: 'tor-platz', look: 'tor' },
    n: { art: 'tor', id: 'tor-nord', look: 'tor' },
    o: { art: 'tor', id: 'tor-ost', look: 'tor' },
    s: { art: 'tor', id: 'tor-sued', look: 'tor' },
    a: { art: 'tor', id: 'tor-arena', look: 'tor' },
    b: { art: 'tor', id: 'bruecke-splitter', look: 'bruecke' },
    U: { art: 'herz', id: 'uhr', look: 'uhr', name: 'Große Uhr' },
    x: { art: 'quelle', id: 'nord' },
    y: { art: 'quelle', id: 'ost' },
    z: { art: 'quelle', id: 'sued' },
    P: { art: 'lift', id: 'rohr-fabrik', ziel: 'rohr-dach', look: 'rohr', an: true },
    Q: { art: 'lift', id: 'rohr-dach', ziel: 'rohr-fabrik', look: 'rohr', an: true },
    R: { art: 'fund', id: 'zahnrad', was: 'zahnrad', look: 'zahnrad' },
    g: { art: 'fund', id: 'schraube', was: 'schraube', look: 'schraube' },
    X: { art: 'truhe', id: 'truhe', gold: 65, selten: 3 },
    Z: { art: 'fund', id: 'splitter', was: 'splitter', look: 'splitter' },
    c: { wesen: 'tickwanze', gruppe: 'platz' },
    d: { wesen: 'tickwanze', gruppe: 'werkstatt' },
    e: { wesen: 'dampfdrossel', gruppe: 'werkstatt' },
    f: { wesen: 'tickwanze', gruppe: 'fabrik' },
    h: { wesen: 'dampfdrossel', gruppe: 'fabrik' },
    i: { wesen: 'donnerkaefer', gruppe: 'fabrik' },
    j: { wesen: 'dampfdrossel', gruppe: 'dach' },
    k: { wesen: 'tickwanze', gruppe: 'saal' },
    K: { wesen: 'rostkoloss', gruppe: 'koloss' }
  },

  verteidigungen: {
    uhr: {
      herz: 'uhr', leben: 720, pause: 7,
      wellen: [
        [{ typ: 'tickwanze', anzahl: 3, von: 'nord' }, { typ: 'tickwanze', anzahl: 2, von: 'sued' }],
        [{ typ: 'dampfdrossel', anzahl: 2, von: 'ost' }, { typ: 'tickwanze', anzahl: 3, von: 'nord' }],
        [{ typ: 'donnerkaefer', anzahl: 2, von: 'sued' }, { typ: 'dampfdrossel', anzahl: 1, von: 'nord' }, { typ: 'tickwanze', anzahl: 2, von: 'ost' }]
      ]
    }
  },

  quests: [
    { id: 'tor', titel: 'Lenkt das Licht auf das Lichtschloss', zaehlt: 'merker:tor', anzahl: 1, start: true, lohn: { gold: 20, ep: 40 }, ort: 'spiegel-tor',
      danach: [{ quest: 'raeder' }] },
    { id: 'raeder', titel: 'Findet die drei Zahnräder der großen Uhr', zaehlt: 'fund:zahnrad', anzahl: 3, lohn: { gold: 60, ep: 110 }, punkte: 300,
      danach: [{ quest: 'uhr' }, { sage: 'Ihr habt alle drei? Dann kommt schnell zu mir auf den Platz!', wer: 'Uhrmacherin Tilda' }] },
    { id: 'uhr', titel: 'Beschützt die große Uhr', zaehlt: 'verteidigt:uhr', anzahl: 1, lohn: { gold: 60, ep: 110 }, punkte: 250, ort: 'tilda',
      danach: [{ oeffne: 'tor-arena' }, { sage: 'Dong! Dong! Sie schlägt wieder! Und das Tor zum Schrottplatz geht auf. Oh. Da drin … quietscht etwas Großes.', wer: 'Uhrmacherin Tilda' }, { quest: 'koloss' }] },
    { id: 'koloss', titel: 'Besiegt den Rostkoloss (lockt ihn ins Licht!)', zaehlt: 'besiegt:koloss', anzahl: 1, lohn: { gold: 110, ep: 130 }, punkte: 500, ort: 'spiegel-arena',
      danach: [{ oeffne: 'bruecke-splitter' }, { quest: 'splitter' }] },
    { id: 'splitter', titel: 'Holt den fünften Splitter', zaehlt: 'fund:splitter', anzahl: 1, ort: 'splitter', danach: [{ geschafft: true }] },
    { id: 'schrauben', titel: 'Sammelt die goldenen Schrauben', zaehlt: 'fund:schraube', anzahl: 6, start: true, freiwillig: true, lohn: { gold: 80, ep: 60 }, punkte: 200 }
  ],

  ausloeser: [
    { wenn: [{ strahl: ['auge-tor'] }], dann: [{ oeffne: 'tor-platz' }, { merker: 'tor' }] },
    { wenn: [{ hebel: ['hebel-west', 'hebel-ost'] }], dann: [{ oeffne: 'tor-nord' }, { sage: 'Klack, klack, klack — das Tor in der Werkstatt ist offen.', wer: '' }] },
    { wenn: [{ strahl: ['auge-nord', 'auge-ost'] }], dann: [{ oeffne: 'tor-ost' }, { sage: 'Beide Lichtschlösser leuchten: Das Tor im Spiegelsaal geht auf.', wer: '' }] },
    { wenn: [{ zaehler: { 'besiegt:fabrik': 1 } }], dann: [{ oeffne: 'tor-sued' }, { sage: 'Stille in der Fabrik. Hinten geht eine Klappe auf.', wer: '' }] }
  ]
});
