/* ============================================================
   LEVEL 4 — PILZWALD

   Drei Wolkenküken sind aus dem Nest gefallen. Sie laufen jedem nach,
   der sie findet. Eins sitzt hinter den Sprungpilzen, eins hinter einem
   Rankentor, das nur ein Lied öffnet. Dann das Nest verteidigen — und
   zum Schluss das Grummelmoos, das von all dem Lärm wach geworden ist.
   ============================================================ */

HIMMEL.meldeLevel({
  id: 'pilzwald', nr: 4, name: 'Pilzwald', symbol: '🍄',
  text: 'Pilze, so hoch wie Häuser! Hier wohnen die Wolkenküken — aber ihr Nest ist leer.',
  stufe: 6, wesenStufe: 6,
  dunkel: false, look: 'dschungel', musik: 'wald',
  zielzeit: 1000,
  boden: '.',

  raster: [
    '                                                                  ',
    '                                                                  ',
    '                  .....         ..*T.                             ',
    '                  .....      ........T*.*..*         .T....       ',
    '                 *..Z..sssss..........*.*...#        ........     ',
    '                  .....sss...*.....*.........T      .......k..    ',
    '                          ...................T     ....o.......   ',
    '                         *...g..*....G......*      ...........T   ',
    '       ##########        #.*.......,,..*...*.      ..X.....o...   ',
    '       #..X...g.#         .#*......,,..*....T       ...........   ',
    '      .#........#.          ......,,...*.....       ....b...T.    ',
    '    ...#####z####.TT         T*...,,........         #....        ',
    '   *..k.......w......         .T.E,,......T                       ',
    '   T.......*.....K...           .,,....T                          ',
    '   TT....i.....*.....            ==                               ',
    '   .TT......i......*.            qq                               ',
    '   *......T.,,,,.....            ==                   .T...       ',
    '    *.......,,,i,,,.             ==                  ......T      ',
    '    #..o....,,...., ======= T..T..=                 T.......T     ',
    '     .....p.,,..*.. =======,........              T....1......    ',
    '     ...T...,,*...        ,,,....,,.T            ..........2..g   ',
    '      ....T.,,..T.       T..,,...,,...          *...v.*..W.....   ',
    '        ....,,*.*      T....,,,.,,,*...         T..............   ',
    '           .,,..      ......D,,.,,......        ......W......3.   ',
    '            ==       .....*...,,,,..,,,y========.,,,,,,,,,h....   ',
    '            ==       *..x.*.*....,,,,...=========.......,,.~~.#   ',
    '            ==       ..........N........         ...4.*.,,.~~.T   ',
    '            ==       .....*...,,.......T          T....,,u....    ',
    '            ==        T..~~.,,,.........            ...,,..a.     ',
    '            ==        ..~~~~,..*......*.               == ..      ',
    '         #  ==      ===.,,,,........g.T                ==         ',
    '   ..*T......=      =e==,,...*.........                rr         ',
    '  *.T.........      ====  T*.T........         .T..T.# ==         ',
    ' .T.........,,,===e=====                    T.........,,,.        ',
    ' ..*.t..C.,,,,..========                 .............,,*..*      ',
    '  .T....,,,,.T...                      ..*.o........,,,.....      ',
    '  .....,,,......                       ......*..d..,,j.....       ',
    '  ....S.*.F...*.                       .T.k.......,,....*.g       ',
    '  *.g...T......                          .....j.*.....*....       ',
    '  .......*...                             .~~~~....j.*...X        ',
    '    *..*....                                .T............        ',
    '      ..*..                                   T....TT.T.          ',
    '                                                                  ',
    '                                                                  '
  ],

  legende: {
    S: { art: 'start' },
    C: { art: 'lager', id: 'lager-ufer' },
    D: { art: 'lager', id: 'lager-nest' },
    E: { art: 'lager', id: 'lager-lichtung' },
    F: { art: 'npc', id: 'fenja', name: 'Waldhüterin Fenja', look: 'fenja', texte: [
      { wenn: [{ quest: 'nest' }], text: 'Das Nest steht noch, und alle drei sind drin! Aber passt auf: Oben auf der Lichtung ist jemand aufgewacht …' },
      { wenn: [{ quest: 'kueken' }], text: 'Schnell, zum Nest! Die Sturmwesen haben das Piepsen gehört.' },
      { wenn: [{ zaehler: { 'merker:fenja': 1 } }], text: 'Geht nah an ein Küken heran, dann läuft es euch nach. Bringt es zum großen Nest in der Mitte. Eins ist oben im Norden, eins hinter den Sprungpilzen, eins hinter dem Rankentor.' },
      { text: 'Gut, dass ihr da seid! Der Sturm hat drei Wolkenküken aus dem Nest geweht. Sie sind noch zu klein zum Fliegen. Wer eins findet, dem läuft es hinterher — bringt sie bitte nach Hause!', dann: [{ merker: 'fenja' }, { quest: 'kueken' }] }
    ] },
    t: { art: 'tafel', id: 'tafel-ufer', titel: 'Kleine Waldkunde', text: 'Klettenigel rollen los wie eine Kugel. Geht im letzten Moment zur Seite! Pustepilze können nicht laufen, aber pusten: Bleibt draußen aus dem Kreis.' },
    u: { art: 'tafel', id: 'tafel-pilz', titel: 'Sprungpilz', text: 'Draufstellen, Knie beugen, hui! Der Pilz schleudert euch hinauf zur Nachbarinsel. Zurück geht es genauso.' },
    v: { art: 'tafel', id: 'tafel-lied', titel: 'Das Lied der Flüsterblumen', text: 'Am Morgen reckt sich die TULPE, mittags lacht die SONNENBLUME, abends duftet die ROSE. Und kommt der MOND heraus, singt die Glockenblume alle in den Schlaf.' },
    w: { art: 'tafel', id: 'tafel-beet', titel: 'Fenjas Vorratsbaum', text: 'Der Zaun bleibt nur offen, solange die Platte gedrückt ist. Eine Kiste tut es auch.' },
    1: { art: 'hebel', id: 'blume-rose', zeichen: '🌹', look: 'blume' },
    2: { art: 'hebel', id: 'blume-tulpe', zeichen: '🌷', look: 'blume' },
    3: { art: 'hebel', id: 'blume-glocke', zeichen: '🌙', look: 'blume' },
    4: { art: 'hebel', id: 'blume-sonne', zeichen: '🌻', look: 'blume' },
    k: { art: 'folger', id: 'kueken', was: 'kueken', ziel: 'nest', look: 'kueken', name: 'Wolkenküken' },
    N: { art: 'herz', id: 'nest', look: 'nest', name: 'Wolkennest' },
    a: { art: 'lift', id: 'pilz-unten', ziel: 'pilz-oben', look: 'pilz', an: true },
    b: { art: 'lift', id: 'pilz-oben', ziel: 'pilz-unten', look: 'pilz', an: true },
    r: { art: 'tor', id: 'ranken-lied', look: 'ranken' },
    q: { art: 'tor', id: 'ranken-lichtung', look: 'ranken' },
    z: { art: 'tor', id: 'zaun', look: 'gitter' },
    s: { art: 'tor', id: 'bruecke-splitter', look: 'bruecke' },
    p: { art: 'platte', id: 'platte' },
    K: { art: 'tragbar', id: 'kiste', schwer: true, look: 'kiste' },
    X: { art: 'truhe', id: 'truhe', gold: 60, selten: 3 },
    g: { art: 'fund', id: 'beere', was: 'beere', look: 'beere' },
    Z: { art: 'fund', id: 'splitter', was: 'splitter', look: 'splitter' },
    x: { art: 'quelle', id: 'west' },
    y: { art: 'quelle', id: 'ost' },
    e: { wesen: 'klettenigel', gruppe: 'ufer' },
    i: { wesen: 'klettenigel', gruppe: 'nord' },
    o: { wesen: 'pustepilz', gruppe: 'pilze' },
    h: { wesen: 'hagelwerfer', gruppe: 'ost' },
    W: { wesen: 'wirbelwicht', gruppe: 'ost' },
    d: { wesen: 'donnerkaefer', gruppe: 'sued' },
    j: { wesen: 'klettenigel', gruppe: 'sued' },
    G: { wesen: 'grummelmoos', gruppe: 'moos' }
  },

  verteidigungen: {
    nest: {
      herz: 'nest', leben: 420, pause: 7,
      wellen: [
        [{ typ: 'wirbelwicht', anzahl: 4, von: 'west' }, { typ: 'klettenigel', anzahl: 2, von: 'ost' }],
        [{ typ: 'hagelwerfer', anzahl: 2, von: 'ost' }, { typ: 'klettenigel', anzahl: 3, von: 'west' }],
        [{ typ: 'boeenriese', anzahl: 1, von: 'west' }, { typ: 'wirbelwicht', anzahl: 4, von: 'ost' }]
      ]
    }
  },

  quests: [
    { id: 'fenja', titel: 'Sprecht mit der Waldhüterin', zaehlt: 'merker:fenja', anzahl: 1, start: true, lohn: { gold: 10, ep: 20 }, ort: 'fenja' },
    { id: 'kueken', titel: 'Bringt die drei Wolkenküken ins Nest', zaehlt: 'gebracht:kueken', anzahl: 3, lohn: { gold: 50, ep: 90 }, punkte: 250,
      danach: [{ quest: 'nest' }, { sage: 'Alle drei zu Hause! Oh nein — hört ihr das Rascheln? Beschützt das Nest!', wer: 'Waldhüterin Fenja' }, { verteidige: 'nest' }] },
    { id: 'nest', titel: 'Verteidigt das Wolkennest', zaehlt: 'verteidigt:nest', anzahl: 1, lohn: { gold: 50, ep: 100 }, punkte: 250, ort: 'nest',
      danach: [{ oeffne: 'ranken-lichtung' }, { sage: 'WER … MACHT … HIER … SO … EINEN … LÄRM?', wer: 'Das Grummelmoos' }, { quest: 'moos' }] },
    { id: 'moos', titel: 'Besänftigt das Grummelmoos auf der Lichtung', zaehlt: 'besiegt:moos', anzahl: 1, lohn: { gold: 90, ep: 110 }, punkte: 400, ort: 'lager-lichtung',
      danach: [{ oeffne: 'bruecke-splitter' }, { sage: 'Uff. Jetzt … ist mir … gleich viel leichter ums Moos. Nehmt das Glitzerding mit. Und seid leise.', wer: 'Das Grummelmoos' }, { quest: 'splitter' }] },
    { id: 'splitter', titel: 'Holt den vierten Splitter', zaehlt: 'fund:splitter', anzahl: 1, ort: 'splitter', danach: [{ geschafft: true }] },
    { id: 'beeren', titel: 'Pflückt Glühbeeren für Fenja', zaehlt: 'fund:beere', anzahl: 6, start: true, freiwillig: true, lohn: { gold: 70, ep: 50 }, punkte: 200 }
  ],

  ausloeser: [
    { wenn: [{ folge: ['blume-tulpe', 'blume-sonne', 'blume-rose', 'blume-glocke'] }], dann: [{ oeffne: 'ranken-lied' }, { sage: 'Die Blumen singen — und die Ranken rollen sich zusammen.', wer: '' }] },
    { wenn: [{ platten: ['platte'] }], dann: [{ oeffne: 'zaun' }], waehrend: true }
  ]
});
