/* ============================================================
   LEVEL 1 — WINDHAFEN (zum Kennenlernen)

   Laufen, kämpfen, sammeln; zwei Platten gleichzeitig; ein Leuchtfeuer
   gegen drei Wellen verteidigen. Dann liegt der erste Splitter frei.

   Wie so eine Datei aufgebaut ist, erklärt LIESMICH.md. Kurz: das Bild
   aus Zeichen ist die Karte, die Legende sagt, was die Buchstaben sind.
   ============================================================ */

HIMMEL.meldeLevel({
  id: 'windhafen', nr: 1, name: 'Windhafen', symbol: '⚓',
  text: 'Der Hafen über den Wolken. Hier legt euer Luftschiff an — und hier fängt alles an.',
  stufe: 1,                  // für welche Heldenstufe es gedacht ist (steht auf der Karte)
  wesenStufe: 1,             // so stark sind die Wesen
  dunkel: false, look: 'wiese', musik: 'ruhig',
  zielzeit: 900,             // Sekunden, bis es keinen Zeitbonus mehr gibt
  boden: '.',

  raster: [
    '                                                              ',
    '                                                              ',
    '          ...#                                                ',
    '        ...*....#.                                            ',
    '       .*.........*.                                          ',
    '      .*.......*....h                                         ',
    '     ...*.....T....V..                                        ',
    '   *..X.........v.....                              ..        ',
    '  *.T...............v.                       ..T#..n..TT      ',
    '  T..T.*.....,,...v...                     .............T     ',
    '  *T......*.,,,.......*                    ..............#    ',
    '   T.b....T.,,..T......       ...         ..*..*..*..*....*   ',
    '     ......,,,.T.....b.      .....        ........*..*.....T  ',
    '      .....,,.*...*...      T.....b       ........*.*.....*.  ',
    '        ..,,**....        ....m.m...      .............*..*.. ',
    '         ==              ...........1     ..................* ',
    '         ==              ...K...*.*...     ..D..P..L..**..o.  ',
    '         ==             ...............    ....,,,,,........  ',
    '         ==             .T........u.,,,BBBB,,,,,..,,.......   ',
    '         ==             *T......*,,,,..BBBB......*,,......    ',
    '      ....=             ##~~.*,,,,.....    .*.....,,......    ',
    '    .*T.*.,,...         .~~~~,,,,.T...T     ....*.,,.....     ',
    '   .....*.,,...T         .~~,,.,,...2.       .....,,....      ',
    '  .......,,.T..,,========,,,...,,.*...        ..s.,,....      ',
    ' ...t.S.C,,.,,,,.=========.....,,....           ..,,..T       ',
    '.*......,,,,,,...              ==                 ...         ',
    '.......,,,,,....               ==                  GG         ',
    '.......,,..O....               ==                  GG         ',
    ' ..T............            .*.,,.*..              GG         ',
    '  ..*.*....*....        .......,,....*#            GG.        ',
    '   .........**..       ...*T...,,T....TT       T.*......      ',
    '    .V..w.....*      T..X...*..,,...q...       .....*...      ',
    '     ..w......       ..........,,.q...V.      .........T      ',
    '      ...T..         ........TT.T.......       T....Z...      ',
    '                       TT.b.........q.i         .*....*       ',
    '                          ...TT....b..            .*..        ',
    '                            .TT....                           ',
    '                                                              '
  ],

  legende: {
    S: { art: 'start' },
    C: { art: 'lager', id: 'lager-hafen' },
    D: { art: 'lager', id: 'lager-turm' },
    O: { art: 'npc', id: 'orla', name: 'Hafenmeisterin Orla', look: 'orla', texte: [
      { wenn: [{ quest: 'leuchtfeuer' }], text: 'Ihr habt das Leuchtfeuer gerettet! Holt euch den Splitter, er liegt auf der kleinen Insel im Süden.' },
      { wenn: [{ quest: 'bruecke' }], text: 'Die Brücke steht! Drüben beim Leuchtturm wartet Bo auf euch.' },
      { wenn: [{ quest: 'vorrat' }], text: 'Mit dem Seil läuft die Brücke wieder. Geht zur Insel in der Mitte: Beide Steinplatten müssen GLEICHZEITIG gedrückt sein.' },
      { wenn: [{ quest: 'orla' }], text: 'Drei Kisten sind weg: eine hier am Strand, eine auf der Wiese im Norden, eine im Wäldchen im Süden.' },
      { text: 'Willkommen in Windhafen! Die Sturmwesen haben unsere drei Vorratskisten verschleppt — und in einer liegt das Seil für die Brücke. Helft ihr uns suchen?', dann: [{ merker: 'orla' }] }
    ] },
    P: { art: 'npc', id: 'bo', name: 'Leuchtturmwärter Bo', look: 'bo', texte: [
      { wenn: [{ quest: 'leuchtfeuer' }], text: 'Es leuchtet noch! Ihr seid die tapfersten Leute über den Wolken.' },
      { wenn: [{ zaehler: { 'merker:bo': 1 } }], text: 'Sie kommen! Bleibt nah am Leuchtfeuer!' },
      { text: 'Gut, dass ihr da seid! Der Sturm will mein Leuchtfeuer auspusten. Wenn es ausgeht, findet kein Schiff mehr heim. Stellt euch um das Feuer — es geht los!', dann: [{ merker: 'bo' }, { verteidige: 'leuchtfeuer' }] }
    ] },
    t: { art: 'tafel', id: 'tafel-hafen', titel: 'Für neue Helden', text: 'Tippe auf den Boden zum Laufen. Tippe auf ein Wesen zum Angreifen. Tippe auf Leute, Truhen und Tafeln. Rote Kreise am Boden? Schnell raus da!' },
    u: { art: 'tafel', id: 'tafel-bruecke', titel: 'Die alte Seilbrücke', text: 'Nur wenn auf BEIDEN Platten etwas steht, senkt sich die Brücke. Zu wenig Freunde? Eine Kiste ist auch schwer!' },
    V: { art: 'fund', id: 'vorrat', was: 'vorrat', look: 'kiste' },
    b: { art: 'fund', id: 'blume', was: 'blume', look: 'windblume' },
    X: { art: 'truhe', id: 'truhe', gold: 25, selten: 2 },
    K: { art: 'tragbar', id: 'kiste', schwer: true, look: 'kiste' },
    1: { art: 'platte', id: 'platte-nord' },
    2: { art: 'platte', id: 'platte-sued' },
    B: { art: 'tor', id: 'bruecke', look: 'bruecke' },
    G: { art: 'tor', id: 'steg', look: 'bruecke' },
    L: { art: 'herz', id: 'feuer', look: 'leuchtfeuer', name: 'Leuchtfeuer' },
    n: { art: 'quelle', id: 'nord' },
    s: { art: 'quelle', id: 'sued' },
    o: { art: 'quelle', id: 'ost' },
    Z: { art: 'fund', id: 'splitter', was: 'splitter', look: 'splitter' },
    w: { wesen: 'wirbelwicht', gruppe: 'strand', sicht: 3 },   // dösen noch: erst mal in Ruhe laufen lernen
    v: { wesen: 'wirbelwicht', gruppe: 'wiese' },
    h: { wesen: 'hagelwerfer', gruppe: 'wiese' },
    m: { wesen: 'wirbelwicht', gruppe: 'mitte' },
    q: { wesen: 'wirbelwicht', gruppe: 'wald' },
    i: { wesen: 'hagelwerfer', gruppe: 'wald' }
  },

  verteidigungen: {
    leuchtfeuer: {
      herz: 'feuer', leben: 240, pause: 7,
      wellen: [
        [{ typ: 'wirbelwicht', anzahl: 4, von: 'nord' }],
        [{ typ: 'wirbelwicht', anzahl: 4, von: 'sued' }, { typ: 'hagelwerfer', anzahl: 1, von: 'ost' }],
        [{ typ: 'wirbelwicht', anzahl: 3, von: 'nord' }, { typ: 'boeenriese', anzahl: 1, von: 'ost' }]
      ]
    }
  },

  quests: [
    { id: 'orla', titel: 'Sprich mit Hafenmeisterin Orla', zaehlt: 'merker:orla', anzahl: 1, start: true, punkte: 20,
      ort: 'orla', danach: [{ quest: 'vorrat' }] },
    { id: 'vorrat', titel: 'Findet die Vorratskisten', zaehlt: 'fund:vorrat', anzahl: 3, lohn: { gold: 20, ep: 30 }, ort: 'vorrat',
      danach: [{ sage: 'Ihr habt alle drei! Und da ist ja das Seil. Jetzt zur Insel in der Mitte — zwei Platten, beide zugleich!', wer: 'Hafenmeisterin Orla' }, { quest: 'bruecke' }] },
    { id: 'bruecke', titel: 'Lasst die Seilbrücke herunter', zaehlt: 'merker:bruecke', anzahl: 1, lohn: { gold: 10, ep: 25 }, ort: 'platte-nord',
      danach: [{ quest: 'leuchtfeuer' }] },
    { id: 'leuchtfeuer', titel: 'Verteidigt das Leuchtfeuer (Bo sagt, wann es losgeht)', zaehlt: 'verteidigt:leuchtfeuer', anzahl: 1, lohn: { gold: 40, ep: 60 }, punkte: 200, ort: 'bo',
      danach: [{ oeffne: 'steg' }, { sage: 'Geschafft! Seht ihr das Glitzern im Süden? Das ist ein Splitter vom Himmelskompass!', wer: 'Leuchtturmwärter Bo' }, { quest: 'splitter' }] },
    { id: 'splitter', titel: 'Holt den ersten Splitter', zaehlt: 'fund:splitter', anzahl: 1, ort: 'splitter',
      danach: [{ geschafft: true }] },
    { id: 'blumen', titel: 'Pflückt alle Windblumen', zaehlt: 'fund:blume', anzahl: 5, start: true, freiwillig: true, lohn: { gold: 30, ep: 20 }, punkte: 150 }
  ],

  ausloeser: [
    { wenn: [{ quest: 'vorrat', platten: ['platte-nord', 'platte-sued'] }], dann: [{ oeffne: 'bruecke' }, { merker: 'bruecke' }] }
  ]
});
