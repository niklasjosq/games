# 🛡️ Tower Defence — Neon-Wächter und Burg-Wächter

Tower-Defense von oben für Kinder von 8 bis 12, in **zwei Welten**. Wer das
Spiel öffnet, wählt zuerst die Welt; `#neon` oder `#burg` in der Adresse
überspringt die Wahl, »🔁 Welt wechseln« führt zurück.

| | 💠 Neon-Wächter | 🏰 Burg-Wächter |
|---|---|---|
| Look | leuchtende Neon-Stadt, Glow | Pixel-Landschaft wie in alten Fantasy-Strategiespielen, Holz und Pergament |
| Wesen | Glitchies | Rabauken |
| Ziel | Beat-Kern | Kronschatz (der Goldhaufen schrumpft mit den Herzen) |
| Geld | ⚡ Energie | 🪙 Gold |
| Musik | Techno-Beat | Rahmentrommel und gezupfte Laute |
| Karten | 19 | 12 |

Die Karten haben fünf Stufen: leicht, mittel, schwer, profi (12 Wellen) und
**meister** (15 Wellen, ein Boss in Welle 5, zwei in Welle 10, drei in der
letzten). Meister ist für Kinder, die alles andere schon schaffen.

Beide Welten haben **dieselben Regeln**: Jede Turm-Art (Schuss, Puls, Kette …)
gibt es in jeder Welt genau einmal, jedes Wesen hat eine Entsprechung. Gemeinsam
sind auch Bestwert und Bestenliste, das Heimnetz, die Ruhmeshalle (pro Karte)
und der Pegel. Intern heißt das Spiel weiter `neon-waechter` — so bleiben alle
Punkte, gemerkten Pegel, eigenen Karten und Ruhmeshallen-Einträge erhalten.

Die Kachel auf der Startseite heißt »Tower Defence«.

## 💠 Neon-Wächter

In Neonstadt spielt der **Beat-Kern** die Musik für die ganze Stadt. Freche
**Glitchies**, kleine Pixel-Wesen aus durcheinandergeratenen Daten, hüpfen über
die Leiterbahnen und wollen den Beat durcheinanderbringen. Türme neben der Bahn
**entstören** sie: Aus jedem Glitchie wird Konfetti und eine Note, die zurück
zum Kern fliegt. Niemand stirbt, nichts ist gruselig.

## Spielen

* Unten einen Turm wählen (oder <kbd>1</kbd>–<kbd>9</kbd>, <kbd>0</kbd>, <kbd>ß</kbd>), dann auf ein freies
  Feld neben der Bahn tippen. Mit der Maus wird sofort gebaut, mit dem Finger
  beim zweiten Tippen, damit niemand aus Versehen baut.
* Auf einen eigenen Turm tippen: **verbessern** (3 Stufen) oder **verkaufen**
  (70 % zurück).
* **Los!** (oder <kbd>Leertaste</kbd>) startet die nächste Welle. Zwischen den
  Wellen gibt es 15 Sekunden Bauzeit; wer früher startet, bekommt die
  restlichen Sekunden als Energie.
* Allein: <kbd>P</kbd> Pause, ⏩ (oder <kbd>T</kbd>) schaltet 2×, 3×, 4× und
  wieder normal. Wer das Fenster wechselt, ist automatisch in der Pause.
* Gewonnen ist nach 10 Wellen (auf den Profi-Karten nach 12, auf den Meister-Karten nach 15). ★ für den Sieg, ★★ mit mindestens 10 Herzen,
  ★★★ mit mindestens 18 Herzen.

| Karte | | Weg | Besonderheit |
|---|---|---|---|
| 🟢 Platine | leicht | 30 | ein kurviger Weg zum Reinkommen |
| 🐍 Neon-Schlange | leicht | 65 | superlange Schlangenlinie |
| 💖 Neon-Herz | leicht | 39 | die Glitchies laufen einmal um ein leuchtendes Herz |
| 🟡 Kreuzung | mittel | 25 | zwei Portale, deren Bahnen zusammenlaufen |
| 🌀 Datenstrudel | mittel | 73 | ein Wirbel bis in die Mitte |
| 👯 Zwillinge | mittel | 30 | zwei Zackenbahnen, die sich erst kurz vor dem Kern treffen |
| 🎢 Achterbahn | mittel | 54 | ein Berg nach dem anderen, rauf und runter |
| 🔌 Kabelsalat | mittel | 62 | zwei verknotete Kabel, die sich in der Mitte verbinden |
| 🔴 Turbo-Tunnel | schwer | 40 | Zickzack zwischen Hochhäusern, viele Flitzer |
| 🛣️ Datenautobahn | schwer | 75 | die längste Bahn, fünfmal hin und her, zwischen den Spuren nur schmale Lücken |
| 🪜 Doppeltreppe | schwer | 24 | zwei Zick-Zack-Treppen, die sich in der Mitte treffen, viele Flitzer |
| 🧩 Server-Labyrinth | schwer | 74 | langer Irrweg, zähe Glitchies |
| 💎 Kristall-Höhle | schwer | 23 | zwei Bahnen um einen Riesenkristall, bauen nur dicht an der Bahn |
| 🏝️ Inselhüpfen | schwer | 48 | Türme passen nur auf kleine Inseln zwischen den Bahnen |
| 🏁 Mega-Marathon | profi | 56 | zwei lange Bahnen, 12 Wellen, Robos, zwei Mega-Glitches |
| ⛈️ Glitch-Gewitter | profi | 20 | zwei kurze Blitz-Bahnen und 12 harte Wellen |
| 🏰 Glitch-Burg | profi | 19 | zwei kurze Wege zum Burgtor, der Kern sitzt in der Burg, 12 Wellen |
| 🧱 Firewall | meister | 23 | zwei kurze Zick-Zack-Bahnen hinter einer Server-Mauer, 15 Wellen |
| ⚛️ Quantenknoten | meister | 28 | zwei Bahnen, die erst kurz vor dem Kern verschmelzen, wenig Platz, 15 Wellen |

Die Kartenwahl ist nach Schwierigkeit gruppiert. `test-karten.js` prüft bei
jeder Karte auch, dass die Glitchies jedes gemalte Bahnfeld ablaufen — liegen
zwei Bahnstücke nebeneinander, gäbe es sonst eine unsichtbare Abkürzung.

Jede Karte leuchtet in eigenen Farben (`thema` in `karten.js`, die Farben
stehen in `THEMEN` in `zeichne.js`).

## 🏰 Burg-Wächter

Tief im Keller der Königsburg funkelt der **Kronschatz**. Im Dunkelwald wohnen
die **Rabauken** — freche Kobolde, flinke Wichtel, wackelnde Glibber und ihr
König mit der schiefen Krone — und wollen ihn stibitzen. Türme am Weg
**verscheuchen** sie: Jeder löst sich in eine Staubwolke auf und lässt eine
Goldmünze fallen, die zum Schatz fliegt. Niemand wird verletzt.

Alles ist in dicken Pixeln gemalt (1 Pünktchen = 3 × 3 Punkte): Gras mit
weichen Flecken, Feldwege mit runden Ecken, Bäche mit Brücken, Holzstege im
Sumpf, Kopfsteinpflaster und Mauern an der Burg, Höhlen mit blinzelnden Augen.
Wolkenschatten ziehen übers Land, im Herbst fallen Blätter, am Pass schneit es.
Alle Bilder sind eigens für dieses Spiel entworfen (`bilder-burg.js`).

| Karte | | Weg | Besonderheit |
|---|---|---|---|
| 🏡 Dorfweg | leicht | 36 | ein gemütlicher Weg durchs Dorf |
| 🌊 Mühlbach | leicht | 45 | der Weg geht dreimal über Brücken über den Bach |
| 🕳️ Zwei Höhlen | mittel | 27 | zwei Höhlen, deren Wege sich in der Mitte treffen |
| 🐌 Schneckenberg | mittel | 59 | ein Schneckenhaus bis ganz nach innen |
| 🌲 Dunkelwald | schwer | 43 | rauf und runter zwischen Tannen, gebaut wird auf Lichtungen |
| 🐸 Sumpfpfad | schwer | 24 | zwei Holzstege durchs Moor, nur kleine Inseln zum Bauen |
| 🌾 Heidepfad | schwer | 25 | zwei Wege aus den Bergen durch die blühende Heide |
| 🏔️ Drachenpass | profi | 45 | zwei lange Wege über den verschneiten Pass, 12 Wellen |
| 👑 Königsburg | profi | 22 | zwei kurze Wege zum Burgtor, der Schatz im Bergfried, 12 Wellen |
| ⚓ Küstenweg | profi | 48 | an der Küste entlang, über Lagunen und lange Brücken, gebaut wird am Strand, 12 Wellen |
| 🌋 Vulkanschlucht | meister | 17 | zwei ganz kurze Wege über Brücken, unter denen Lava fließt, 15 Wellen |
| 🧊 Frostfeste | meister | 74 | ein langer Weg rundherum bis in die Eisburg, zwischen gefrorenen Seen kaum Platz, 15 Wellen |

| Turm | Kosten | Was er kann | wie in Neon |
|---|---|---|---|
| 🏹 Bogenturm | 50 | schnelle Pfeile auf einen Rabauken | Pixel-Laser |
| ❄️ Eisturm | 70 | friert auf jeden Trommelschlag den Boden — trifft und bremst alle in der Nähe, nur am Boden | Bass-Box |
| 🌩️ Gewitterturm | 90 | Blitz aus der Wolke, springt von Rabauke zu Rabauke | Blitz-Spule |
| ✴️ Rundum-Armbrust | 120 | 8 Bolzen in alle Richtungen | Disco-Kugel |
| 💣 Kanonenturm | 85 | Kanonenkugel, trifft alle rund um den Einschlag, nur am Boden | Konfetti-Kanone |
| 🎯 Balliste | 100 | riesige Bolzen ganz weit, immer auf den dicksten | Funk-Antenne |
| 🐲 Drachenturm | 110 | Feuerstrahl, wird heißer, je länger er denselben trifft | Prisma-Strahl |
| 🕸️ Netzwerfer | 80 | Netz über den vordersten, auch Fliegende (nicht den König) | Blasen-Pumpe |
| 🌬️ Windmühle | 75 | pustet den vordersten zurück (jeden höchstens 3-mal) | Rückspuler |
| 🕯️ Leuchtfeuer | 90 | macht Schleicher sichtbar, mehr Schaden im Licht | Scheinwerfer |
| ⛏️ Goldmine | 80 | kämpft nicht, schürft nach jeder Welle Gold | Akku-Station |

| Rabauke | Besonderheit | wie in Neon |
|---|---|---|
| Kobold | ganz normal | Pixel |
| Wichtel | schnell, hält wenig aus | Flitzer |
| Brocken | wandelnder Fels, langsam, kostet 2 Herzen | Brummer |
| Glibber | wird zu zwei Glibberchen | Teiler |
| Blechritter | Rüstung: jeder Treffer 4 weniger (auf den Profi-Karten) | Robo |
| Flederich | fliegt — Eisturm und Kanone treffen ihn nicht | Flatterling |
| Schildknappe | Holzschild hält die ersten 3 Treffer ab | Schildi |
| Schleicher | unter dem Umhang nur aus der Nähe oder im Leuchtfeuer zu sehen | Tarni |
| Kräuterling | wirft Heilkräuter auf die anderen | Heili |
| Koboldkönig | der Boss mit der schiefen Krone, kostet 5 Herzen | Mega-Glitch |

Die Burg-Wellen haben je ein Thema (»Wichtel-Welle«, »Brocken und
Flederiche« …); die Zahlen der Türme liegen nah an Neon, mit kleinen
Unterschieden (Bogen etwas schneller und weiter, Eis bremst stärker).
Im Burg-Look sind auch die Seite, das HUD, die Bauleiste, die Banner
(Pergament) und der Endbildschirm.

## 🔥 Pegel — das Spiel passt sich an

(In Neon heißt er Glitch-Pegel, in der Burg Übermut-Pegel — es ist dasselbe.)

Ein Kind, das das Spiel gut kennt, und eins, das zum ersten Mal spielt, sind
weit auseinander — keine feste Schwierigkeit passt für beide. Darum passt
sich jede Runde an (alles in `regeln.js`, also allein und im Heimnetz gleich):

| Nach einer Welle | Pegel |
|---|---|
| kein Herz verloren **und** kein Glitchie kam weiter als 80 % der Bahn | +1 |
| 1–2 Herzen verloren (oder es war knapp) | bleibt |
| 3–5 Herzen verloren | −1 |
| 6 und mehr Herzen verloren | −2 |

* Je Stufe über 0: Glitchies **+20 % Leben**, **+5 % mehr** Glitchies pro
  Gruppe (der Boss bleibt allein), **+20 % Punkte** pro Glitchie, am Ende
  +10 % Sieg-Bonus je erreichter Stufe. Höchstens 🔥 10.
* Unter 0 (bis −2) werden die Glitchies **leise** schwächer (bis −40 % Leben).
  Das wird nicht angezeigt und nicht angesagt — die Anzeige bleibt bei 0.
* Warum »kam nicht weit« und nicht nur »kein Herz verloren«? Sonst steigt der
  Pegel bei jedem Kind in den leichten ersten Wellen und es verliert später.
  So steigt er nur, wenn eine Welle wirklich locker war.
* **Gedächtnis** (`koennen.js`): Ein angemeldetes Profil merkt sich pro Karte
  den Start-Pegel fürs nächste Mal — nach einem Sieg 1 unter dem End-Pegel,
  nach einer Niederlage 2 unter dem Start-Pegel. Die Kartenwahl zeigt dann
  »🔥 Start 3«. Gäste und eigene Karten fangen bei 0 an, im Heimnetz das Team.
* In der Ruhmeshalle steht neben den Sternen der höchste Pegel (🔥 7).
* Zum Ausprobieren: `?debug=1&pegel=6` startet allein mit 🔥 6.

**Wie schwer eine Karte ist,** stellt außerdem `staerke` ein (die Glitchies
halten so viel mehr aus, höchstens 3-mal so viel). Lange Bahnen brauchen mehr
`staerke`, weil dort jeder Turm ein großes Stück Weg sieht.

Eingestellt wird mit Bots (`test/bot.js`), die viele Runden spielen:

```bash
node web/spiele/neon-waechter/test/balance.js            # Tabelle für alle Karten
node web/spiele/neon-waechter/test/balance.js n=40 strudel=2.2 anstieg=0.21
```

Die Bots wählen Türme nach ihrer **Art** — in der Burg bauen sie also dieselbe
Mischung wie in Neon. `welt=burg` zeigt nur die Burg-Karten:

```bash
node web/spiele/neon-waechter/test/balance.js welt=burg n=40
```

Ziel (allein, Start bei 🔥 0): Der »Kind«-Bot, der Türme irgendwo neben die
Bahn stellt, gewinnt auf leicht etwa 3 von 4 Runden, auf mittel gut die Hälfte,
auf schwer etwa jede dritte, auf profi etwa jede fünfte. Geübte Bots gewinnen
jede Karte, heizen dabei aber bis 🔥 4–10 auf und verlieren ab »mittel«
Herzen. Die Spalte »Serie« spielt 5 Runden mit Gedächtnis hintereinander: auf
schweren Karten pendelt ein geübtes Kind dann zwischen Sieg und Niederlage —
genau an der Grenze dessen, was es kann.

Stand der Burg (Kind-Bot allein, 40 Runden): Dorfweg 28, Mühlbach 26,
Zwei Höhlen 20, Schneckenberg 26, Dunkelwald 19, Sumpfpfad 15, Heidepfad 15,
Drachenpass 12, Königsburg 9, Küstenweg 6, Vulkanschlucht 2, Frostfeste 3 —
also im selben Bereich wie die Neon-Karten. Geübte Bots gewinnen jede Karte.

**Meister** (Ziel: der Kind-Bot gewinnt höchstens jede zehnte Runde, geübte
Bots gewinnen ab 🔥 0, aber nicht mehr ab 🔥 5): Firewall 4, Quantenknoten 2,
Vulkanschlucht 2, Frostfeste 3 von 40. Neu bei schwer: Datenautobahn 16,
Doppeltreppe 11.

Achtung bei sehr langen Bahnen mit wenig Bauplätzen: Die geübten Bots bauen
höchstens 14–16 Türme, der Kind-Bot so viele, wie Platz ist. Dort gewinnt der
Kind-Bot deshalb manchmal öfter als die geübten — die Datenautobahn ist darum
»schwer« und nicht »profi«.

## Im Heimnetz (bis zu 4 Kinder)

»Im Heimnetz spielen« öffnet die Lobby: Ein Kind macht einen Raum auf, die
anderen tippen auf »Beitreten«. Wer den Raum aufgemacht hat, wählt **Welt** und
Karte und startet; die Geräte der anderen wechseln dann von selbst in die
Farben dieser Welt.

* Gerechnet wird auf dem Heimserver ([netz/](../../../netz/LIESMICH.md)), mit
  denselben Regeln wie allein.
* Jedes Kind hat **eigene Energie** und eine **eigene Farbe**; die Türme tragen
  das Tierbild des Kindes. Verbessern und verkaufen kann man nur die eigenen.
* Jeder entstörte Glitchie bringt **allen** die volle Energie — es gibt nichts
  zu streiten, wessen Turm getroffen hat.
* Mit 🎁 schenkt man einem anderen Kind 25 Energie. 👍 🆘 🎉 ⏳ sind Zeichen
  statt Chat (🆘 zeigt auf das markierte Feld).
* Keine Pause im Team; zwischen den Wellen gibt es 20 Sekunden Bauzeit, die
  endet, sobald alle ✅ bereit sind. Die erste Welle wartet bis zu 60 Sekunden.
* **Tempo ⏩ 2× / 3× / 4×**: schneller machen darf, wer den Raum aufgemacht hat
  (wie bei der Kartenwahl). Zurück auf 1× darf jedes Kind, dem es zu schnell
  wird — ein Banner sagt allen, wer das Tempo geändert hat. Schneller läuft
  nur die Welle; die Bauzeit bleibt immer normal, damit man sich absprechen
  kann. Der Server rechnet dann 2–4 Schritte pro Takt, schickt aber weiter
  10 Spielstände pro Sekunde, und die Geräte malen nach der echten Zeit
  (`echt`) weich — bei 4× ruckelt nichts.
* Mehr Kinder = zähere Glitchies (×1,6 / ×2,1 / ×2,6).
* Schläft ein Tablet ein oder wird die Seite neu geladen, geht es auf demselben
  Platz weiter — die Türme bleiben stehen.
* Die besten 10 Teams pro Karte kommen in die **Ruhmeshalle** (in der Lobby).

Gibt es keinen Heimserver (z. B. mit `python3 -m http.server`), sagt die Lobby
das freundlich; allein spielen geht immer.

## Karten-Werkstatt

»🖌️ Eigene Karte malen« auf der Startseite öffnet die Werkstatt für die
gewählte Welt: in Neon mit 🟪 Bahn, 🌀 Start (höchstens 2), 💎 Kern (genau
einer — ein neuer zieht um), 🏢 Hochhaus und 🧽 Radierer, in der Burg mit
🟫 Weg, 🕳️ Höhle, 💰 Schatz, 🌲 Wald und 🧽 Radierer. Die Burg-Werkstatt malt
die Landschaft gleich so, wie sie im Spiel aussieht. Eine gespeicherte Karte
merkt sich ihre Welt (alte Karten von früher liegen in Neon). Bahn, Hochhaus und Radierer
kann man ziehen; auch wer schnell wischt, bekommt keine Lücken.

* Unter dem Raster steht live, was noch fehlt (»Der Weg erreicht den Kern
  nicht«, »Der Weg ist zu breit«, »mindestens 16 Felder« …). Dahinter steckt
  dieselbe Prüfung, die auch der Heimserver benutzt.
* **Probespielen** startet sofort eine Runde allein; danach geht es zurück in
  die Werkstatt, genau so, wie die Karte vorher aussah.
* **Speichern** legt die Karte im Browser ab, pro Profil, höchstens 10. Sie
  erscheint dann bei der Kartenwahl — und im Heimnetz bei dem Kind, das den
  Raum aufmacht. Die anderen sehen sie dort als »Eigene Karte«.
* Eigene Karten zählen nicht für Bestwert, Bestenliste und Ruhmeshalle.
  Die Namen bleiben auf dem eigenen Gerät; über das Netz geht nur das Raster.

## Türme und Wesen — wer hilft gegen wen?

Auf der Startseite stehen zu jedem Turm der Schaden auf Stufe 1 · 2 · 3, Takt
und Reichweite, dazu 👍 gut gegen / 👎 schwach gegen / ✗ trifft nicht — mit
den Bildern der Glitchies. Darunter das Glitchie-Lexikon und eine Übersicht
»Welcher Turm hilft gegen welchen Glitchie?«. Im Spiel steht dasselbe beim
Antippen eines Turms und im Tooltip der Bauknöpfe. Taucht eine Glitchie-Art
zum allerersten Mal auf (pro Gerät), erklärt ein »Neu!«-Banner, was sie kann.

Alles kommt aus `karten.js`: `gut`/`schwach` stehen beim Turm, »trifft nicht«
ergibt sich aus denselben Eigenschaften, die auch die Regeln benutzen
(`boden`, `nichtBoss`, `schwebt`, `boss`) — `NEON_KARTEN.wirkung(turm, wesen)`
rechnet es aus, und `test-karten.js` passt auf, dass in jeder Welt jedes Wesen
einen Turm hat, der besonders gut gegen es hilft. Die Tabellen unten sind die
Neon-Welt; die Burg steht oben.

| Turm | Kosten | Was er kann | 👍 gut gegen |
|---|---|---|---|
| 🔷 Pixel-Laser | 50 | schießt schnell auf einen Glitchie | Flitzer, Schildi, Heili |
| 🔊 Bass-Box | 70 | wummert auf jeden Beat, trifft alle in der Nähe und bremst sie — nur am Boden | Flitzer, Teiler, Schildi |
| ⚡ Blitz-Spule | 90 | ein Blitz, der von Glitchie zu Glitchie springt | Teiler, Flatterling, Schildi |
| 🪩 Disco-Kugel | 120 | 8 Lichtstrahlen auf einmal, stark an Kurven | Teiler, Robo, Flatterling |
| 🎉 Konfetti-Kanone | 85 | Konfetti-Bomben: trifft alle rund um den Einschlag — nur am Boden | Pixel, Teiler, Schildi |
| 📡 Funk-Antenne | 100 | sehr weit, sucht sich immer den zähesten Glitchie aus | Brummer, Robo, Mega |
| 🔺 Prisma-Strahl | 110 | Dauerstrahl, wird bis 3-mal so stark, je länger er denselben trifft | Brummer, Schildi, Mega |
| 🧼 Blasen-Pumpe | 80 | hält den vordersten 1,2–2 s in einer Seifenblase fest, auch Fliegende (nicht den Boss) | Flitzer, Flatterling, Heili |
| ⏪ Rückspuler | 75 | spult den vordersten ein Stück zurück (jeden höchstens 3-mal, den Boss nur halb so weit) | Flitzer, Brummer |
| 🔦 Scheinwerfer | 90 | macht Getarnte sichtbar, alles in seinem Licht bekommt +25 / 35 / 50 % Schaden | Tarni (und hilft allen) |
| 🔋 Akku-Station | 80 | kämpft nicht, bringt ihrem Kind nach jeder Welle 15 / 28 / 45 Energie | – |

| Glitchie | Besonderheit |
|---|---|
| Pixel | ganz normal |
| Flitzer | schnell, hält wenig aus |
| Brummer | groß und langsam, kostet 2 Herzen |
| Teiler | wird zu zwei Minis |
| Robo | Blechhelm: jeder Treffer macht 4 weniger Schaden (auf den Profi-Karten) |
| Flatterling | fliegt — Bass-Box und Konfetti-Kanone treffen ihn nicht |
| Schildi | eine Blase schluckt die ersten 3 Treffer ganz (viele schnelle Treffer sind gut) |
| Tarni | getarnt — Türme sehen ihn nur aus 1,5 Feldern Nähe oder im Scheinwerferlicht |
| Heili | heilt alle 2 Sekunden die Glitchies um sich herum um 12 % |
| Mega-Glitch | der Boss in der letzten Welle, mit Sonnenbrille, kostet 5 Herzen |

Ab Welle 4 kommt auf allen Karten jede Welle eine neue Art dazu.

`?debug=1` an der Adresse gibt zum Ausprobieren 5000 Energie.

## Aufbau

| Datei | Was drin ist | Kennt die Seite? |
|---|---|---|
| `karten.js` | Welten, Karten, Türme, Wesen, Wellen; Wege finden, Karten prüfen | nein |
| `regeln.js` | was in einer Runde passiert (fragt nur nach der *Art* eines Turms) | nein |
| `quelle.js` | woher das Spiel kommt (allein: aus `regeln.js`), weiche Zwischenbilder | nein |
| `netz.js` | im Heimnetz: `QuelleNetz` (Spielstände vom Server, 200 ms weich gemalt), Lobby, Ruhmeshalle | ja |
| `editor.js` | Karten-Werkstatt: Malregeln und Speichern (oben, getestet), Werkstatt-Seite (unten) | teils |
| `zeichne.js` | gemeinsamer Rahmen (Reihenfolge, Effekt-Maschine, Banner), Maler-Verzeichnis `MALER`, der Neon-Maler | ja |
| `bilder-burg.js` | Pixel-Mal-Kasten (Rechteck, Kreis, Linie, automatischer Rand) und die Bilder der Burg-Türme und Rabauken | ja |
| `zeichne-burg.js` | der Burg-Maler: Landschaft, Höhlen, Kronschatz, Türme, Rabauken, Effekte, Wetter, Pergament-Banner | ja |
| `klang.js` | Techno-Beat und Burg-Musik, Töne je Welt, ohne Sound-Dateien | ja |
| `koennen.js` | merkt sich pro Profil und Karte den Start-Pegel | nein (nur Speicher) |
| `seite.js` | Weltwahl, Bildschirme, Texte je Welt, Anzeige, Bauleiste, Tippen | ja |

**Warum kein globales `SPIEL` wie beim Nikolaus?** `karten.js` und `regeln.js`
laufen auch auf dem Heimserver, der im Mehrspieler-Modus auf mehrere Räume
gleichzeitig aufpasst. Deshalb bekommt jede Regel-Funktion den
Spielstand mitgegeben, und der Zufall wohnt im Spielstand. `Math.random` und
die Uhr kommen in den Regeln nicht vor; der Test macht sie dort sogar
unbenutzbar.

Die Regeln rechnen 20-mal pro Sekunde in festen Schritten, gemalt wird 60-mal.
`quelle.js` hebt die letzten Ansichten auf und rechnet dazwischen, damit die
Glitchies trotzdem weich laufen.

## Eine neue Karte

In `karten.js` einen Eintrag in `NEON_KARTENLISTE` oder `BURG_KARTENLISTE`
ergänzen (sortiert nach Schwierigkeit): 10 Zeilen mit je 16 Zeichen, dazu
`schwierigkeit`, `thema`, `wellen` (Neon: `normal`, `turbo`, `profi` oder `meister`; Burg:
`burg`, `burgProfi` oder `burgMeister`) und eventuell `staerke`. `burgMeister`
wird aus `meister` erzeugt (jeder Glitchie bekommt sein Burg-Gegenstück), so
sind die Meister-Karten beider Welten gleich schwer. Burg-Themen (Farben, was auf
einem `x` wächst, Wetter) stehen in `BURG_THEMEN` in `zeichne-burg.js`; in
Wasser-Themen werden x-Gruppen ab 3 Feldern zu Wasser, und ein Weg zwischen
zwei Wasserfeldern wird zur Brücke.

```
.  Bauplatz      #  Weg       S  Start (höchstens 2)
K  Beat-Kern     x  Hochhaus (Deko, nicht bebaubar)
```

Der Weg ist immer ein Feld breit und mindestens 16 Felder lang. Zwei Starts
dürfen zusammenlaufen. `./tests.sh` prüft jede Karte mit `pruefeKarte` und lässt
den Bot darauf gewinnen. Wer eine Karte erst ausprobieren will: in der
Karten-Werkstatt malen, dann das Raster aus dem Speicher abschreiben.

## Eine neue Welt

1. In `karten.js` Türme (je einer pro `art`) und Wesen mit `inWelt('…', {…})`
   anlegen, Wellenpläne und Karten dazu, und einen Eintrag in `WELTEN` mit
   `tuerme`, `wesen`, `einfach`, `wellen` und `worte`.
2. Einen Maler `MALER['…']` schreiben (wie `zeichne-burg.js`): `hintergrund`,
   `umgebung`, `start`, `kern`, `turm`, `wesen`, `effekt`, `mini`, `werkstatt`,
   optional `vorne`, `banner`, `leere`.
3. In `seite.js` die Texte in `TEXTE` ergänzen, in `index.html` eine Weltkarte,
   in `stil.css` einen Block `body[data-welt="…"]`, in `klang.js` eigene Töne.

Die Regeln und der Heimserver brauchen nichts Neues. `test-karten.js` prüft
jede Welt automatisch (jede Art einmal, gleiche Grenzen wie Neon, Wellen nur
mit eigenen Wesen, jede Stufe mindestens zwei Karten).

## Tests

```bash
node web/spiele/neon-waechter/test/test-karten.js   # Welten, Karten, Wege, kaputte Karten
node web/spiele/neon-waechter/test/test-regeln.js   # Bauen, Wellen, ganze Runden mit Bot, jede Burg-Art
node web/spiele/neon-waechter/test/test-quelle.js   # Allein spielen, Zwischenbilder
node web/spiele/neon-waechter/test/test-editor.js   # Werkstatt: Malregeln, Speichern, Spielen
node web/spiele/neon-waechter/test/test-koennen.js  # Glitch-Pegel pro Profil und Karte merken
```
