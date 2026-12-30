/* ============================================================
   LEVEL 6 — FROSTGIPFEL (kalt!)

   Weit weg vom Feuer wird man langsam kalt. Eine Schale voll Glut wärmt
   unterwegs und schmilzt Eiswände. Vier Wärmefeuer anzünden: eins im Tal,
   eins hinter dem Lawinentor (rennen!), eins hinter dem Eisspiegel, eins
   auf der Hochebene. Ganz oben wartet Kalvi, der Frostdrache — der gar
   nicht böse ist, sondern in einer Kette aus Sturmeis steckt.
   ============================================================ */

HIMMEL.meldeLevel({
  id: 'frostgipfel', nr: 6, name: 'Frostgipfel', symbol: '🏔️',
  text: 'Eis, Wind und Wölfe. Bleibt nah am Feuer — und findet heraus, wer da oben auf dem Gipfel brüllt.',
  stufe: 9, wesenStufe: 8,
  dunkel: false, kaelte: true, look: 'eis', musik: 'eis',
  zielzeit: 1200,
  boden: '_',

  raster: [
    '                                                                            ',
    '                                                      _#^^_#                ',
    '                                                    _______^_^_             ',
    '                            ____                  _______________           ',
    '                           ______              ___y___________y___^         ',
    '                           __Z____sssssssss ^_#^____________________        ',
    '                           _______ssssssss_______________N___________       ',
    '                           ______        _______x____________________       ',
    '                           _____         ________________________x___       ',
    '                                         ____________________________       ',
    '         _                                ___________________________       ',
    '       __F___                              _______________________y_        ',
    '     _p_____k_                              ___________h____________        ',
    '   ____________                              #_#_____E______________        ',
    '########mm#######                              ###________w________         ',
    '########__#######           T____                     ___________           ',
    ' _______________      #####________T__                 ==                   ',
    ' T_____________T      #X__f______i_____                bb                   ',
    ' _______________     _#####____________^               bb                   ',
    ' _______________    ______T_________B__T           ^_^_==                   ',
    '  ____o_______u     ______________________      ___________#                ',
    '  _____________=====___________________i_      #_1___________               ',
    '   ____________=====__________D__________     __________q__####             ',
    '   ____________      ___________________======______________#__             ',
    '    ^________l_       ___________K______======______5_____4_#__r            ',
    '    ______o___         T______H______j__     _______________#___X           ',
    '      __T_____          _______________     ^_v_____________#____           ',
    '         T__             _###___###^_T     _________________n__G__          ',
    '                          ###___###_       _________6_______n_____          ',
    '                          ###___###        ^__________q_____#___r_          ',
    '                          ###___###         ________________#_r___          ',
    '                          ###eee###          ____2________3_#___            ',
    '                          ###___###            ______^______##              ',
    '                          ###___###               ^###_k_^                  ',
    '         ____           __###___###_                                        ',
    '       ^______        ^T__###___###_                                        ',
    '    T_T_______T      _____________T__                                       ',
    '  ______________    _____~~_________d                                       ',
    '  ____R_____t____  ___a_~~~~_____c____                                      ',
    ' ________C_______  ____________________                                     ',
    ' ________________=___________________c_                                     ',
    ' ________________==____________________                                     ',
    '  ____S___g_J____  _____a_________A__T                                      ',
    '  ______________      T_______c______                                       ',
    '   TT__T________          k______T_                                         ',
    '        ___^___              _TT_                                           ',
    '                                                                            ',
    '                                                                            '
  ],

  legende: {
    S: { art: 'start' },
    C: { art: 'lager', id: 'lager-huette' },
    D: { art: 'lager', id: 'lager-hochebene' },
    E: { art: 'lager', id: 'lager-gipfel' },
    J: { art: 'npc', id: 'janko', name: 'Hüttenwirt Janko', look: 'janko', texte: [
      { wenn: [{ quest: 'kalvi' }], text: 'Kalvi! Den kenne ich, seit er so klein war wie ein Schneeball. Danke, dass ihr ihm geholfen habt.' },
      { wenn: [{ zaehler: { 'merker:janko': 1 } }], text: 'Die Schale mit der Glut hält euch warm. Und Eis mag sie gar nicht: Stellt euch damit vor die Eiswand im Tal!' },
      { text: 'Rein mit euch, bevor ihr festfriert! Unsere vier Wärmefeuer sind aus, seit oben auf dem Gipfel etwas brüllt. Nehmt die Schale mit der Glut: Sie wärmt euch unterwegs — und schmilzt jedes Eis.', dann: [{ merker: 'janko' }, { quest: 'feuer' }] }
    ] },
    R: { art: 'npc', id: 'rentner', name: 'Sturmfürst a. D.', look: 'rentner', texte: [
      { wenn: [{ quest: 'kalvi' }], text: 'Die Kette war noch von mir. Aus meiner … schlechten Zeit. Danke. Kakao?' },
      { text: 'Guckt nicht so! Ich bin jetzt im Ruhestand. Ich stricke. Falls ihr zu dem Drachen wollt: Der ist nicht böse. Die Eiskette macht ihn wild. Die müsst ihr schmelzen, nicht ihn hauen!' }
    ] },
    t: { art: 'tafel', id: 'tafel-huette', titel: 'Hüttenregel Nr. 1', text: 'Wer friert, geht ans Feuer! Lagerfeuer, Wärmefeuer und die Glutschale machen warm. Ganz durchgefroren läuft man langsam und verliert Herzen.' },
    u: { art: 'tafel', id: 'tafel-lawine', titel: 'Lawinentor', text: 'Der Hebel zieht das Tor nur für ein paar Sekunden hoch. Einer zieht, die anderen rennen! Drinnen brennt das Wärmefeuer es für immer auf.' },
    v: { art: 'tafel', id: 'tafel-spiegel', titel: 'Der Eisspiegel', text: 'Die Sonne kommt nur morgens über den Grat. Aber ihr Licht läuft weiter, wenn man es richtig um die Ecke schickt.' },
    w: { art: 'tafel', id: 'tafel-gipfel', titel: 'Letzte Warnung', text: 'Speit er Frost: zur Seite! Fliegt er hoch: raus aus dem Schatten! Und die Glut gehört ganz nah an seine Kette.' },
    g: { art: 'tragbar', id: 'glut', licht: 4, look: 'glut' },
    h: { art: 'tragbar', id: 'glut-gipfel', licht: 4, look: 'glut' },
    e: { art: 'tor', id: 'eis-tal', look: 'eis', schmilzt: true },
    f: { art: 'tor', id: 'eis-schatz', look: 'eis', schmilzt: true },
    l: { art: 'hebel', id: 'hebel-lawine', zeichen: '⏳', dauer: 7 },
    m: { art: 'tor', id: 'tor-lawine', look: 'tor' },
    n: { art: 'tor', id: 'tor-spiegel', look: 'tor' },
    b: { art: 'tor', id: 'bruecke-gipfel', look: 'bruecke' },
    s: { art: 'tor', id: 'bruecke-splitter', look: 'bruecke' },
    A: { art: 'feuer', id: 'feuer-tal', look: 'schale', wecke: 'tal' },
    B: { art: 'feuer', id: 'feuer-ebene', look: 'schale', wecke: 'ebene' },
    F: { art: 'feuer', id: 'feuer-lawine', look: 'schale' },
    G: { art: 'feuer', id: 'feuer-spiegel', look: 'schale', wecke: 'grat' },
    1: { art: 'strahler', id: 'linse-grat', richtung: 'sueden' },
    2: { art: 'spiegel', id: 'spiegel-a', anfang: 0 },
    3: { art: 'spiegel', id: 'spiegel-b', anfang: 0 },
    4: { art: 'spiegel', id: 'spiegel-c', anfang: 1 },
    5: { art: 'spiegel', id: 'spiegel-d', anfang: 0 },
    6: { art: 'auge', id: 'auge-grat' },
    k: { art: 'folger', id: 'welpe', was: 'welpe', ziel: 'korb', look: 'welpe', name: 'Huskywelpe' },
    K: { art: 'gebiet', id: 'korb', look: 'korb', radius: 2 },
    H: { art: 'gebiet', id: 'hochebene', radius: 4 },
    X: { art: 'truhe', id: 'truhe', gold: 70, selten: 4 },
    Z: { art: 'fund', id: 'splitter', was: 'splitter', look: 'splitter' },
    a: { wesen: 'frostwolf', gruppe: 'weg' },
    c: { wesen: 'frostwolf', gruppe: 'tal', wartet: true },
    d: { wesen: 'schneeschleuder', gruppe: 'tal' },
    i: { wesen: 'frostwolf', gruppe: 'ebene', wartet: true },
    j: { wesen: 'schneeschleuder', gruppe: 'ebene', wartet: true },
    o: { wesen: 'frostwolf', gruppe: 'lawine' },
    p: { wesen: 'hagelwerfer', gruppe: 'lawine' },
    q: { wesen: 'schneeschleuder', gruppe: 'spiegel' },
    r: { wesen: 'frostwolf', gruppe: 'grat', wartet: true },
    x: { wesen: 'frostwolf', gruppe: 'phase1', wartet: true },
    y: { wesen: 'schneeschleuder', gruppe: 'phase2', wartet: true },
    N: { wesen: 'frostdrache', gruppe: 'kalvi' }
  },

  verteidigungen: {},

  quests: [
    { id: 'janko', titel: 'Wärmt euch in der Hütte auf', zaehlt: 'merker:janko', anzahl: 1, start: true, lohn: { gold: 15, ep: 30 }, ort: 'janko' },
    { id: 'feuer', titel: 'Zündet die vier Wärmefeuer an', zaehlt: 'feuer', anzahl: 4, lohn: { gold: 80, ep: 150 }, punkte: 350, ort: 'eis-tal',
      danach: [{ oeffne: 'bruecke-gipfel' }, { sage: 'Alle vier brennen! Seht ihr? Das Eis auf der Gipfelbrücke taut.', wer: 'Hüttenwirt Janko' }, { quest: 'kalvi' }] },
    { id: 'kalvi', titel: 'Befreit den Frostdrachen (schmelzt seine Kette!)', zaehlt: 'besiegt:kalvi', anzahl: 1, lohn: { gold: 140, ep: 160 }, punkte: 600, ort: 'glut-gipfel',
      danach: [{ oeffne: 'bruecke-splitter' }, { sage: 'Brrr … sie ist weg! Endlich ist mir wieder warm ums Herz. Verzeiht mir das Gebrüll. Der Splitter gehört euch, Freunde!', wer: 'Kalvi' }, { quest: 'splitter' }] },
    { id: 'splitter', titel: 'Holt den sechsten Splitter', zaehlt: 'fund:splitter', anzahl: 1, ort: 'splitter', danach: [{ geschafft: true }] },
    { id: 'welpen', titel: 'Bringt Jankos Huskywelpen in ihren Korb', zaehlt: 'gebracht:welpe', anzahl: 3, start: true, freiwillig: true, lohn: { gold: 90, ep: 70 }, punkte: 250 }
  ],

  ausloeser: [
    { wenn: [{ zaehler: { 'gebiet:hochebene': 1 } }], dann: [{ sage: 'Hört ihr das Fiepen? Wenn ihr meine Welpen findet: Ihr Korb steht hier oben am Lagerfeuer.', wer: 'Hüttenwirt Janko' }] },
    { wenn: [{ hebel: ['hebel-lawine'] }], dann: [{ oeffne: 'tor-lawine' }], waehrend: true },
    { wenn: [{ feuer: ['feuer-lawine'] }], dann: [{ oeffne: 'tor-lawine' }] },
    { wenn: [{ strahl: ['auge-grat'] }], dann: [{ oeffne: 'tor-spiegel' }, { sage: 'Das Licht trifft das Auge — und das Eistor klirrt auf.', wer: '' }] }
  ]
});
