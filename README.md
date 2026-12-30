# Creif — Spiele, Quiz, Schule und Konzentration

Eine kleine Plattform fürs Heimnetz: Die Kinder öffnen im Browser eine Seite,
wählen ihr Profil und finden dort **Spiele**, **Quiz**, **Schule** und
**Konzentration** in je einem Reiter. Läuft auf einem eigenen Rechner im Haus —
ohne Internet, ohne Anmeldung bei irgendeinem Dienst, ohne Datenbank.

```
        ┌────────────────────────────────────────────────────┐
        │  🦊 Emma                   [Profil wechseln]       │
        ├────────────────────────────────────────────────────┤
        │  🎮 Spiele   🧠 Quiz   📚 Schule   🧩 Konzentration │
        ├────────────────────────────────────────────────────┤
        │  ┌───────────┐  ┌───────────┐  ┌──────────────┐    │
        │  │ 🎅        │  │ ⛏️        │  │ 🛡️           │    │
        │  │ Nikolaus  │  │ NiceCraft │  │ Tower Defence│    │
        │  │ 5 Level   │  │ 3D bauen  │  │ 2 Welten     │    │
        │  └───────────┘  └───────────┘  └──────────────┘    │
        └────────────────────────────────────────────────────┘
```

## Sofort ausprobieren

```bash
git clone https://github.com/niklasjosq/games.git Games
cd Games/web
python3 -m http.server 8000
```

Dann im Browser `http://localhost:8000` öffnen. Mehr braucht es nicht — kein
`npm install`, kein Build, keine Abhängigkeiten.

Für Spiele mit mehreren Kindern an verschiedenen Geräten (👥 auf der Kachel)
und für Profile und Punkte, die alle Geräte sehen, gibt es statt `http.server`
den Heimserver im Bastelmodus — auch er braucht nur `node`, keine Pakete:

```bash
node netz/server.js --web     # http://localhost:8000, andere Geräte: http://<ip>:8000
```

## Was gibt es?

### 🎮 Spiele

**Nikolaus vs. Mutanten-Minions** — [`web/spiele/nikolaus/`](web/spiele/nikolaus/)
Fünf Level: auf der Wiese durchhalten, eine Treppe hochhüpfen, über Wasserlöcher
springen, im Wettrennen Schokolade sammeln und zum Schluss den großen Turm
hinaufklettern, während Minions von oben fallen.
Steuerung: <kbd>←</kbd> <kbd>→</kbd> laufen, <kbd>↑</kbd> springen,
<kbd>Leertaste</kbd> werfen, <kbd>N</kbd> klettern, <kbd>P</kbd> Pause.

**NiceCraft** — [`web/spiele/nicecraft/`](web/spiele/nicecraft/)
Eine 3D-Welt zum Herumlaufen und Bauen: Klötze abbauen, Klötze setzen,
acht Sorten zur Auswahl. Steuerung: <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>
laufen, Maus umschauen, <kbd>Leertaste</kbd> springen, Maustasten bauen und abbauen.
Am besten mit einer echten Maus.

**Tower Defence** 👥 — [`web/spiele/neon-waechter/`](web/spiele/neon-waechter/)
Tower-Defense von oben für 8- bis 12-Jährige, in **zwei Welten**, die man am
Anfang wählt (oder direkt mit `#neon` / `#burg` in der Adresse):
**💠 Neon-Wächter** in einer Neon-Techno-Stadt und **🏰 Burg-Wächter** im Stil
der alten Fantasy-Strategiespiele — Pixel-Landschaft mit Wiesen, Wäldern,
Bächen und Burgmauern, Holz- und Pergament-Oberfläche, Gold statt Energie,
Trommel und Laute statt Techno. In der Burg wollen die **Rabauken** (Kobolde,
Wichtel, Glibber, Blechritter, Flederiche … und ihr Koboldkönig) den
**Kronschatz** stibitzen; elf Türme vom Bogenturm über Kanone und Drachenturm
bis zur Windmühle **verscheuchen** sie, und jeder lässt eine Goldmünze fallen.
Zwölf eigene Karten von Dorfweg bis zur Vulkanschlucht mit Lava-Flüssen. Beide Welten haben dieselben
Regeln (jede Turm-Art gibt es in beiden), dieselbe Bestenliste und das
Heimnetz.
Neon-Wächter: Freche, aber freundliche **Glitchies** hüpfen über leuchtende Leiterbahnen zum
**Beat-Kern**; elf Türme (vom Pixel-Laser über Prisma-Strahl und
Blasen-Pumpe bis zum Scheinwerfer) **entstören** sie, und aus jedem wird wieder
eine Note. Zehn Glitchie-Arten mit eigenen Stärken — fliegende, getarnte, mit
Schild, mit Blechhelm, heilende —, und die Startseite erklärt, welcher Turm
gegen welchen Glitchie hilft. Neunzehn Karten in fünf Stufen (leicht, mittel, schwer, profi und meister mit 15 Wellen) — von
Neon-Herz bis Glitch-Burg —, jede in
eigenen Neon-Farben, mit Bahnen bis 74 Felder lang; 10 Wellen (Profi: 12), eine
Runde dauert etwa 8 bis 12 Minuten, gewonnen ist mit bis zu drei Sternen. Dazu ein leiser Techno-Beat, auf den die Bass-Boxen
wummern. Mit Maus oder Finger spielbar.
Der **🔥 Glitch-Pegel** passt sich an: Wer eine Welle locker schafft, bekommt
zähere Glitchies und mehr Punkte; wer Herzen verliert, bekommt leise Hilfe.
Jedes Profil merkt sich pro Karte, wie heiß es beim nächsten Mal anfängt.
**Allein** — oder **im Heimnetz mit bis zu 4 Kindern an verschiedenen Geräten**:
jedes Kind mit eigener Energie und Farbe, ein gemeinsamer Kern, Energie
verschenken, Zeichen geben (👍 🆘 🎉 ⏳) und eine **Ruhmeshalle** der besten
Teams pro Karte. In der **Karten-Werkstatt** malen Kinder ihre eigene Platine,
spielen sie probe und nehmen sie mit in den Raum.
Details: [LIESMICH.md](web/spiele/neon-waechter/LIESMICH.md)

**Himmelsinseln** 👥 — [`web/spiele/himmelsinseln/`](web/spiele/himmelsinseln/)
Ein Abenteuer von oben für 8- bis 14-Jährige, **allein oder im Heimnetz mit bis
zu 4 Kindern an verschiedenen Geräten**: Der Himmelskompass ist zerbrochen, und
die Crew eines Luftschiffs holt die Splitter zurück. Rätsel lösen (zwei Platten
gleichzeitig, Hebel in der richtigen Reihenfolge, Runen, Sonnenlicht über Spiegel
lenken), Leuten helfen, verirrte Küken heimbringen, Leuchtfeuer und Kristallherz
gegen Wellen von Sturmwesen verteidigen, Schätze finden — und in jedem Level
wartet ein großer Gegner. **Acht Klassen** mit eigenen Aufgaben im Team
(Sturmschild, Windpfeil, Blitzweber, Tauhüter, Falkenruf, Funkentüftler,
Nebeltänzer, Liederfink), **sechs Level** — Windhafen, Kristallgrotten, Sturmfeste,
Pilzwald, Uhrwerkstadt, Frostgipfel —, drei Schwierigkeiten. **Stufe, Gold und
Schätze bleiben** — pro Profil gespeichert und auf allen Geräten im Haus da.
Zwischen den Leveln: Luftschiff mit Rucksack, Händler und Himmelskarte. Mit
Finger, Maus oder Tastatur (<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>).
Details und eigene Level: [LIESMICH.md](web/spiele/himmelsinseln/LIESMICH.md)

### 🧠 Quiz

**Rettet die ISS!** — [`web/quiz/rettet-die-iss/`](web/quiz/rettet-die-iss/)
Für 1 oder 2 Spieler: erst den Raumanzug auf der Raumstation suchen, dann die
ISS gegen fremde Raumschiffe verteidigen. Wer keine Munition mehr hat, muss ein
Rätsel lösen. Drei Schwierigkeitsstufen.
Details und eigene Rätsel: [LIESMICH.md](web/quiz/rettet-die-iss/LIESMICH.md)

### 📚 Schule

**Mathe** — [`web/schule/mathe/`](web/schule/mathe/)
Zwei Klassenstufen, je Lektion zwei Modi:

* **Üben** — endlos, sofortige Rückmeldung, bei Fehlern ein Tipp, Serienzähler
* **Test** — 10 Aufgaben, Uhr läuft, am Ende eine **Note von 1 bis 6** und ein
  Rückblick auf alle Aufgaben

| 3. Klasse (8 Jahre) | 5. Klasse (10 Jahre) |
|---|---|
| Plus und Minus bis 1000 (im Kopf, ergänzen, überschlagen, Zahlenmauern) | Große Zahlen (auch Zahlwörter und römische Zahlen) |
| Schriftlich plus und minus | Schriftlich multiplizieren |
| Das kleine Einmaleins | Schriftlich dividieren |
| Teilen mit Rest | Schriftlich rechnen — gemischt |
| Sachaufgaben | Klammern und Rechenregeln (auch Potenzen) |
| Geld, Zeit und Längen | Brüche |
| Gewichte (Gramm und Kilogramm) | Dezimalzahlen |
| Sachaufgaben mit Gewichten | Einheiten umrechnen (auch Maßstab) |
| | Umfang und Fläche |

**Rechenweg wie im Heft:** Bei den schriftlichen Aufgaben (plus, minus, mal,
geteilt) steht nach einem Fehler der ganze Rechenweg da — Kästchen für Kästchen
wie im Karoheft, mit Überträgen, Strichen und den Schritten in Worten
(„24 : 3 = 8, denn 8 · 3 = 24 … Hol die 6 herunter“). Im Testrückblick lässt
er sich bei jeder falschen Aufgabe aufklappen. Abgezogen wird mit Umtauschen
(„Tausche 1 Zehner in 10 Einer um“).

Die Aufgaben werden jedes Mal neu gewürfelt, es gibt also keine Lösung zum
Auswendiglernen. Bei den Eingaben sind wir großzügig: `3,5` und `3.5` gelten
beide, `17:30` genauso wie `1730`, `Quotient` genauso wie `der Quotient`.

**Englisch** — [`web/schule/englisch/`](web/schule/englisch/)
Fast 500 Vokabeln für die 5. Klasse in 12 Lektionen, sortiert nach den *Themes*
von **Camden Town** (Westermann, Ausgabe 2020 für Gymnasien). Drei Wege zu üben:

* **Üben** — endlos, mit sofortiger Rückmeldung und Serienzähler. Drei Richtungen
  zur Wahl: Englisch tippen, Deutsch tippen oder aus vier Möglichkeiten auswählen
* **Test** — 10 Vokabeln, Uhr läuft, deutsch sehen und englisch schreiben wie in
  der Schule, am Ende eine **Note von 1 bis 6**
* **Lernbox** — der Karteikasten mit **fünf Fächern**: Was du kannst, wandert ein
  Fach weiter und kommt später wieder dran (Fach 1 heute, dann morgen, nach 3
  Tagen, nach einer Woche, nach zwei Wochen). Was du nicht wusstest, geht zurück
  in Fach 1

| Themes von Camden Town 5 | Lektionen |
|---|---|
| Welcome to Camden Town! | Begrüßung, Farben, Zahlen |
| Theme 1 — New in Camden | Zuhause und Camden · Familie und Freunde |
| Theme 2 — At school | Schulsachen und Classroom phrases · Schulfächer und Kantine |
| Theme 3 — Hobbies and activities | Hobbys, Uhrzeit, Wochentage · Talentshow |
| Theme 4 — Birthdays | Geburtstag, Monate, Jahreszeiten · Einkaufen und Kleidung |
| Theme 5 — Pets and animals | Tiere und Körperteile · Im Tierheim |
| Theme 6 — Holidays in Britain | Ferien in Großbritannien (freiwillig) |

Bei den Eingaben zählt das Wort, nicht die Form: Groß- und Kleinschreibung ist
egal, `colour` und `color` gelten beide, `run` genauso wie `to run`, `Küche`
genauso wie `Kueche` und `die Küche`. Ein echter Tippfehler gilt aber nicht —
im Vokabeltest muss man die Wörter schreiben können.

Wenn das Gerät eine englische Stimme hat, gibt es einen 🔊-Knopf zum Anhören.
Ohne Stimme ist er einfach nicht da; Tondateien braucht es keine.

> Die Wortliste ist eine **eigene Auswahl** zu den Wortfeldern des Buchs, keine
> Abschrift der Verlags-Vokabelliste. Einzelne Wörter aus dem Buch fehlen
> deshalb, andere stehen zusätzlich drin.

### 🧩 Konzentration

**Konzentration** — [`web/konzentration/`](web/konzentration/)
Übungen für 8- bis 12-Jährige, bei denen es ums **Lernen** geht, nicht ums
Punktesammeln. Fünf Gruppen mit zwölf Übungen, jede mit dem Alter, für das sie
gedacht ist:

| Gruppe | Übung | Alter |
|---|---|---|
| 🧠 Gedächtnis | **Merkfolge** (Figuren nacheinander, später auch rückwärts) | 8–12 |
| | **Gitter merken** | 8–12 |
| ➡️ Muster | **Reihe fortsetzen** (Form, Farbe, Größe, Drehung, Anzahl, Platz) | 8–12 |
| | **Matrix 3×3** | 10–12 |
| 🔷 Formen | **Was passt nicht?** (Ecken, rechte Winkel, gleich lange Seiten, Symmetrie) | 8–12 |
| | **Spiegeln und Drehen** | 9–12 |
| 🃏 Lern-Memory | Form ↔ Name, Form ↔ Eigenschaft, Englisch ↔ Deutsch aus den Vokabeln der 5. Klasse | 8–12 |
| 🔍 Aufmerksamkeit | **Suchbild** (alle Sterne, alle „d“ zwischen b, p und q, alle großen Dreiecke …) | 8–10 |
| | **Fehlerbild** (Vorlage und Bild vergleichen: Form, Farbe, Größe, Drehung, Spiegelung) | 8–10 |
| | **Linien verfolgen** (wo kommt die Linie von B an?) | 8–12 |
| | **Zahlentabelle** (der Reihe nach antippen, rückwärts, Kreise und Quadrate im Wechsel) | 9–12 |
| | **Pfeil oder Wort?** (zählen, ohne sich vom Wort auf dem Pfeil ablenken zu lassen) | 10–12 |

* **Wie alt bist du?** — oben auf der Seite wählt das Kind sein Alter (8 bis
  12), dann stehen nur die passenden Übungen da. Die Wahl wird im Profil
  gemerkt, „Alle“ zeigt wieder alles. Auf jeder Übung steht ihr Alter

* **Stufen statt Noten** — jede Übung hat die Stufen 1 bis 8. Zwei Treffer
  hintereinander: eine Stufe schwerer. Zwei Fehler: eine Stufe leichter. Wer auf
  Stufe 1 zweimal danebenliegt, bekommt ab dann vor jeder Aufgabe einen Tipp
* Beim ersten Mal fragt die Seite nach der **Klasse** (3. bis 6.) und fängt
  passend an — ist das Alter schon gewählt, ist die Klasse vorausgewählt
* Vor jeder Runde stehen ein **Lernziel** und ein **Trick**, nach jedem Fehler
  eine **Erklärung**, die die Regel oder Eigenschaft beim Namen nennt — die
  Formen heißen immer richtig: Raute, Trapez, Drachenviereck …
* Am Ende einer Runde: die neue Stufe, ein Rückblick auf jede Aufgabe und ein
  Satz wie „Bei Drehungen warst du schon sicher, bei Farbwechseln lohnt sich
  noch Üben.“
* **Ohne Uhr** ist der Normalfall. Wer mag, schaltet „Mit Uhr“ ein
* Die Farben sind so gewählt, dass Kinder mit Rot-Grün-Schwäche sie möglichst
  auseinanderhalten — und keine Aufgabe hängt allein an der Farbe

Die Figuren werden als SVG gezeichnet, Aufgaben jedes Mal neu gewürfelt.

## Profile

Auf der Startseite legt sich jedes Kind ein Profil an: Name, ein Tierbild und
eine vierstellige PIN. Danach werden Punkte, Bestwerte und Noten pro Kind
gemerkt.

> **Zur PIN:** Sie ist ein Riegel gegen versehentliches Verwechseln, **kein
> echter Schutz**. Gespeichert wird nur ein Prüfwert, nicht die PIN selbst —
> bei 10 000 möglichen PINs ließe sich aber auch der zurückrechnen. Für eine
> Spieleseite im Kinderzimmer ist das genau richtig — für alles andere nicht.

**Profile, Punkte, Bestenlisten und Lernstand gibt es auf allen Geräten im
Haus.** Jedes Gerät speichert zuerst bei sich (`localStorage`) und gleicht
sich im Hintergrund mit dem **Heimspeicher** auf dem Heimserver ab
(`/netz/speicher`, siehe [netz/LIESMICH.md](netz/LIESMICH.md#heimspeicher)).
So sieht das Tablet alle Kinder, die am Laptop angelegt wurden, und jedes Kind
macht auf jedem Gerät da weiter, wo es aufgehört hat. Ist der Heimserver aus
(oder läuft die Seite nur über `python3 -m http.server`), spielt jedes Gerät
für sich weiter und gibt alles weiter, sobald er wieder da ist. Nur auf dem
Gerät bleiben: wer gerade angemeldet ist, Einstellungen wie der Ton und die
Karten von Gästen. Die Daten verlassen das Haus nie — sie liegen als
Dateien beim Heimserver.
Unter „Für Eltern“ auf der Startseite lassen sich Profile löschen und PINs
zurücksetzen — **das gilt dann für alle Geräte**.

## Aufbau des Repos

```
web/                        ← das liefert der Webserver aus
├── index.html, shell.js    Startseite: Profilwahl und die vier Reiter
├── shared/                 von allen Seiten benutzt
│   ├── basis.css           gemeinsames Aussehen
│   ├── profil.js           Profile anlegen, PIN prüfen, anmelden
│   ├── speicher.js         Punkte, Bestenlisten, Lernfortschritt, Lernbox, Stufen
│   ├── heimspeicher.js     gleicht Profile und Punkte im Hintergrund mit dem Heimserver ab
│   ├── katalog.js          alle Kacheln an einer Stelle
│   ├── spielraum.js/.css   Mehrspieler im Heimnetz: Verbindung und Lobby für alle Spiele
│   ├── schule.js           was alle Fächer teilen: Zufall, Noten, Lob
│   └── schule.css          wie Lektionen, Aufgaben und Ergebnis aussehen
├── spiele/nikolaus/        level.js (die Level) + spiel.js (Ablauf) + seite.js (Seite)
├── spiele/nicecraft/       welt.js + lib/ (three.js, mitgeliefert)
├── spiele/neon-waechter/   Tower Defence: karten.js + regeln.js (beide Welten, ohne Seite,
│                           testbar) + quelle.js + zeichne.js (Neon) + zeichne-burg.js
│                           + bilder-burg.js (Pixel-Kunst) + klang.js + seite.js + netz.js
│                           + editor.js
├── spiele/himmelsinseln/   regeln/ (Kataloge, Kampf, Rätsel, level/ — läuft auch auf dem
│                           Heimserver) + quelle.js + zeichne.js + bilder.js + klang.js
│                           + eingabe.js + lager.js (Luftschiff) + seite.js + netz.js
├── quiz/rettet-die-iss/    übernommen; die Bestenliste ist jetzt die gemeinsame
├── schule/mathe/           aufgaben.js (Kern) + aufgaben-klasse3/5.js + mathe.js
├── schule/englisch/        vokabeln.js (Kern) + vokabeln-klasse5.js + englisch.js
└── konzentration/          formen.js (Figuren, SVG, Gitter) + kern.js (Übungen, Stufen)
                            + gedaechtnis/muster/geometrie/memory/aufmerksamkeit.js
                            + konzentration.js

netz/                       der Heimserver im Haus (node, ohne Pakete)
├── server.js, websocket.js HTTP + WebSocket, Bastelmodus mit --web
├── heimspeicher.js         Profile, Punkte, Bestenlisten, Lernstand für alle Geräte
├── raeume.js               der Spielraum: Räume, Plätze, Wiederkommen
├── ruhmeshalle.js          die besten Teams pro Karte
└── schiedsrichter/         pro Spiel ein Modul (nutzt dieselben Regeln wie der Browser)

legacy/                     die alten Python-Spiele (nur Desktop)
tests.sh                    alle Selbsttests (braucht nur node)
rauchtest.sh                jede Seite in echtem Chrome laden
```

**Ein neues Spiel dazubauen?** Einen Ordner unter `web/spiele/` anlegen und in
[`web/shared/katalog.js`](web/shared/katalog.js) einen Eintrag ergänzen — dann
erscheint es als Kachel. Punkte speichern mit
`speichereErgebnis('mein-spiel', punkte)`. Soll es im Heimnetz mit mehreren
Kindern laufen: [netz/LIESMICH.md](netz/LIESMICH.md#ein-weiteres-spiel-anschließen).

**Eine neue Mathe-Aufgabe?** In `aufgaben-klasse3.js` oder `-klasse5.js` eine
Funktion in die passende Liste schreiben, die `{frage, antwort, eingabe, hilfe}`
zurückgibt — bei schriftlichen Aufgaben dazu `rechenweg: wegMultiplikation(a, b)`
(oder `wegAddition`, `wegSubtraktion`, `wegDivision` aus `aufgaben.js`).
`./tests.sh` rechnet sie dann 500-mal nach und liest auch den Rechenweg Kästchen
für Kästchen nach.

**Eine neue Vokabel?** In [`vokabeln-klasse5.js`](web/schule/englisch/vokabeln-klasse5.js)
`{ englisch: 'dog', deutsch: 'der Hund' }` in die passende Lektion schreiben.
Mehrere gültige Formen gehen als Liste: `englisch: ['colour', 'color']`.
`./tests.sh` prüft dann, dass es das Wort nicht schon gibt und dass es seine
eigene Antwort akzeptiert.

**Eine neue Konzentrationsübung?** In einer der Übungsdateien in
[`web/konzentration/`](web/konzentration/) mit
`uebung('meine-uebung', { gruppe, titel, symbol, alter: [8, 12], beschreibung, lernziel, tipps, stufen, beispiel, macheAufgabe })`
anmelden. `stufen` hat acht Einträge, `macheAufgabe(stufe)` gibt eine Aufgabe
wie in [`kern.js`](web/konzentration/kern.js) beschrieben zurück. `./tests.sh`
würfelt sie dann 300-mal pro Stufe und prüft jede nach.

## Tests

```bash
./tests.sh        # alle Selbsttests, braucht nur node — keine Pakete
./rauchtest.sh    # lädt jede Seite in echtem Chrome und sucht JS-Fehler
```

`tests.sh` prüft unter anderem: Profile und PINs, Punktespeicherung, alle fünf
Nikolaus-Level (inklusive Turmklettern bis zum Sieg), ganze Tower-Defence-Runden
mit einem Bot auf jeder Karte beider Welten (gewinnt mit Türmen, verliert ohne), den
Heimserver (WebSocket-Rahmen auch zerstückelt und kaputt, Räume und
Wiederkommen mit gedrehter Uhr, Ruhmeshalle, zwei echte WebSocket-Kinder spielen
eine Welle an), **500 gewürfelte Aufgaben
pro Mathe-Lektion** samt Nachrechnen der eigenen Lösung, die **Rechenwege im
Karoheft** (jede Zahl an der richtigen Stelle, jeder Übertrag, jede Minuszeile
beim Dividieren), **alle Englisch-Vokabeln**
auf Dubletten und darauf, dass jede ihre eigene Antwort akzeptiert, das Wandern
der Wörter durch die fünf Lernbox-Fächer, den kompletten Ablauf von Übung und
Test mit Notengebung, **300 gewürfelte Aufgaben pro Stufe und
Konzentrationsübung** (Lösung folgt aus der Regel, kein Ablenker ist zufällig
auch richtig, Spiegelbilder sind nie bloß Drehungen, jede Memory-Aussage passt
auf genau eine Form), das Steigen und Fallen der Stufen, und eine ganze
Quiz-Runde mit zwei Spielern.

In der Browser-Konsole geht außerdem:

```js
testeAufgaben(200)   // auf der Mathe-Seite: würfelt Aufgaben und rechnet nach
testeVokabeln()      // auf der Englisch-Seite: prüft alle Vokabeln
testeRaetsel(900)    // im Quiz: prüft die Quiz-Rätsel
testeUebungen(200)   // auf der Konzentrations-Seite: würfelt alle Übungen und prüft sie
```

## Die alten Python-Spiele

`nikolaus_spiel.py` und `nicecraft.py` liegen weiterhin in
[`legacy/`](legacy/). Sie brauchen einen Desktop mit OpenGL — für alle
anderen Geräte gibt es ja jetzt die Browser-Fassungen.

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r legacy/requirements.txt
python legacy/nikolaus_spiel.py
```

## Voraussetzungen

| Wofür | Was |
|---|---|
| Die Plattform benutzen | Ein Browser. Sonst nichts. |
| Lokal ausprobieren | Python 3 (für `python3 -m http.server`) — oder node für den Bastelmodus mit Mehrspieler |
| Die Tests laufen lassen | `node` ab Version 22 (ohne Pakete), für den Rauchtest zusätzlich Chrome |
| Die alten Python-Spiele | Python 3 mit `pygame` und `ursina`, siehe `legacy/` |

three.js (MIT-Lizenz) liegt in
[`web/spiele/nicecraft/lib/`](web/spiele/nicecraft/lib/) im Repo, damit die
Kinder-Geräte kein Internet brauchen.

## Lizenz

Creif steht unter der **MIT-Lizenz** — frei benutzen, verändern und
weitergeben, solange der Lizenzhinweis dabeibleibt. Der vollständige Text
steht in [`LICENSE`](LICENSE). Für three.js gilt dessen eigene Lizenz in
[`web/spiele/nicecraft/lib/LIZENZ-three.txt`](web/spiele/nicecraft/lib/LIZENZ-three.txt).
