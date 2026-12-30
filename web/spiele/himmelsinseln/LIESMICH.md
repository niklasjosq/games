# 🧭 Himmelsinseln — Abenteuer über den Wolken

Ein Abenteuerspiel von oben für 8- bis 14-Jährige, **allein oder mit bis zu
vier Kindern an verschiedenen Geräten**. Der Himmelskompass, der die Inseln
zusammenhält, ist zerbrochen; der Sturmfürst hat die Splitter verstreut. Als
Crew eines Luftschiffs löst ihr Rätsel, helft den Leuten auf den Inseln,
verteidigt euch gegen die Sturmwesen — und holt in jedem Level einen Splitter
zurück. Es darf spannend werden (dunkle Höhlen, ein finsterer Endgegner), aber
es gibt kein Blut und keinen Grusel.

Direkt ausprobieren: `index.html?probe=windhafen` startet sofort ein Level
(auch `kristallgrotten` und `sturmfeste`).

## So wird gespielt

| | Finger / Maus | Tastatur |
|---|---|---|
| Laufen | auf den Boden tippen, halten = hinterherlaufen | <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> oder Pfeile |
| Angreifen | auf ein Wesen tippen oder ⚔️ | <kbd>Leertaste</kbd> |
| Benutzen, reden, tragen | auf das Ding tippen oder ✋ | <kbd>E</kbd> |
| Fähigkeiten | die runden Knöpfe | <kbd>1</kbd> <kbd>2</kbd> |
| Heiltrank | 🧪 | <kbd>Q</kbd> |
| Rucksack, Pause | 🎒 ⏸ | <kbd>I</kbd> <kbd>P</kbd> |
| »Hierher!« | auf die kleine Karte tippen | |

**Vier Klassen:** 🛡️ Sturmschild (beschützt), 🏹 Windpfeil (Ferne), ⚡ Blitzweber
(viele auf einmal, durch jeden Panzer), 🌿 Tauhüter (heilt). Die zweite Fähigkeit
gibt es ab Stufe 3, ab Stufe 6 werden beide stärker. Stufe, Gold und Schätze
gelten für alle Klassen — im Luftschiff darf man jederzeit wechseln.

**Damit niemand weint**

* Gold und Erfahrung bekommen immer alle. In jeder Truhe liegt für jedes Kind
  ein eigener Fund; Schlüssel gehören dem ganzen Team.
* Wer k. o. ist, dem hilft ein Freund auf (drei Sekunden danebenstehen). Sind
  alle k. o. oder fällt das Leuchtfeuer, geht es am letzten Lagerfeuer weiter.
  Das kostet einen Stern, sonst nichts.
* Leicht, Normal, Schwer — und mehr Kinder heißt zähere Wesen. Wer oft zurück
  muss, bekommt ganz leise Hilfe (»Mut«, steht nirgends).
* Allein geht alles: Platten hält man mit Kisten gedrückt.

**Drei Sterne:** Splitter geholt · alle freiwilligen Aufgaben · nie zurück ans
Lagerfeuer.

| Level | Neu darin |
|---|---|
| 1 ⚓ Windhafen | laufen, kämpfen, sammeln; zwei Platten gleichzeitig; Leuchtfeuer gegen drei Wellen halten |
| 2 💎 Kristallgrotten | dunkel: Laterne tragen; Hebel in der richtigen Reihenfolge; Schlüssel; Bergleute befreien |
| 3 🌩️ Sturmfeste | sich aufteilen (einer hält den Windlift); Runenrätsel; der Sturmfürst mit Schild |

## Der Held wird gemerkt

Ein Held pro Profil, unter `p.<profil>.himmelsinseln.held`. Der Heimspeicher
gleicht ihn mit allen Geräten im Haus ab. Gäste haben ihren Helden, bis sie die
Seite zumachen. Wie so ein Held aussieht, steht oben in
[regeln/held.js](regeln/held.js); `sauberHeld()` bessert alte oder kaputte
Spielstände still aus.

Im Heimnetz bringt jedes Kind seinen Helden als **Gepäck** mit in den Raum
(siehe [netz/LIESMICH.md](../../../netz/LIESMICH.md)). Im Abenteuer ist der
Server der Schiedsrichter. Er schickt den Helden einmal pro Sekunde, bei jedem
Fund und am Ende zurück; das Gerät speichert ihn, wenn seine Nummer `nr` höher
ist als die gespeicherte.

## Aufbau

```
regeln/            läuft im Browser UND auf dem Heimserver — keine Seite, keine Uhr,
                   kein Math.random (der Würfel liegt im Spielstand)
  daten.js         die Kataloge: Klassen, Fähigkeiten, Wesen, Gegenstände, Boden, Stufen
  held.js          ein Held: Werte, Stufen, anlegen, kaufen, ausbessern
  welt.js          Karte lesen, Wege suchen, freie Sicht
  kampf.js         Angriffe, Fähigkeiten, wie sich Wesen verhalten
  raetsel.js       Objekte, Auslöser, Aufgaben, Verteidigung
  regeln.js        ein Spiel: neuesSpiel, befehl, rechne, ansicht
  level/*.js       pro Level eine Datei
quelle.js          allein spielen; Zwischenbilder
netz.js            Heimnetz: Lobby, Verbindung, Ruhmeshalle
heldspeicher.js    Held laden und speichern
lager.js           das Luftschiff: Heldenkarte, Rucksack, Händler, Himmelskarte
eingabe.js         tippen, halten, Tasten
zeichne.js         malen · bilder.js  Pixelbilder aus Programmtext · klang.js  Töne und Musik
seite.js           Bildschirme, Anzeigen, Schleife
```

Die Regeln fragen nie nach einem Namen, immer nur nach einer `art` oder nach
Zahlen aus dem Katalog.

## Ein neues Level

1. Eine Datei in `regeln/level/` anlegen, am besten `01-windhafen.js` kopieren:
   `04-mein-level.js`, mit neuem `id`, `nr`, `name`, `symbol`.
2. In `index.html` eine Zeile `<script src="regeln/level/04-mein-level.js"></script>`
   ergänzen und in [`web/shared/katalog.js`](../../shared/katalog.js) bei
   Himmelsinseln `splitter` um eins erhöhen. Der Heimserver findet die Datei
   von selbst.
3. `node web/spiele/himmelsinseln/test/test-level.js` — der Prüfer sagt, was
   fehlt (unerreichbare Truhe, Tor ohne Schlüssel, Tippfehler in einem Namen …),
   und Bots spielen das Level allein, zu zweit und zu viert durch.

Der Kompass hat acht Spitzen, es ist also noch Platz für fünf Level.

**Das Bild.** `raster` ist die Karte, ein Zeichen pro Feld:

| Zeichen | Boden | |
|---|---|---|
| Leerzeichen | Himmel | nicht begehbar, man schaut darüber hinweg |
| `.` `*` `,` `_` `=` | Gras, Blumen, Weg, Stein, Planken | begehbar |
| `#` `T` | Fels, Baum | nicht begehbar, versperrt die Sicht |
| `~` `^` | Wasser, Kristall | nicht begehbar, man schaut darüber hinweg |

Alle anderen Zeichen erklärt die `legende`. Unter ihnen liegt das Feld aus
`boden`. Steht ein Zeichen mehrmals da, ist es mehrmals dasselbe Ding; bei einem
Tor (`art: 'tor'`) bilden alle Felder zusammen ein Tor.

| `art` | Was es ist | Angaben |
|---|---|---|
| `start` | hier kommt das Team an | |
| `lager` | Lagerfeuer zum Weitermachen | |
| `npc` | jemand zum Reden | `name`, `look`, `texte` (der erste passende wird gesagt) |
| `tafel` | Schild zum Lesen | `titel`, `text` |
| `truhe` | Fund für jedes Kind | `gold`, `selten` (1 bis 3) |
| `fund` | zum Einsammeln | `was`, `look` |
| `schluessel` | öffnet Tore dieser Farbe | `farbe`: `rot`, `blau`, `gruen` |
| `tor` | Gitter, Tor oder Brücke | `look`, dazu `schluessel`, wenn man aufschließen muss |
| `platte` | gedrückt, solange etwas draufsteht | |
| `hebel` | umlegen | `zeichen` |
| `rune` | Stein mit drehbaren Zeichen | `anfang` |
| `tragbar` | zum Tragen | `schwer` (drückt Platten), `licht` |
| `feuer`, `lampe` | anzünden · leuchtet immer | `licht` |
| `lift` | Windlift | `ziel` (id des anderen Lifts) |
| `gefangener` | befreien | `name`, `look`, `text` |
| `gebiet` | merkt, wenn jemand hier war | |
| `herz`, `quelle` | was verteidigt wird · woher die Wesen kommen | |
| `ableiter` | Blitzableiter gegen den Schild des Sturmfürsten | |

Sturmwesen stehen als `{ wesen: 'wirbelwicht', gruppe: 'wiese' }` in der Legende.
Dazu gehen `wartet: true` (erscheint erst mit `wecke`) und `sicht: 3` (döst und
merkt einen erst aus der Nähe).

**Aufgaben und Auslöser.** Ein Level braucht keinen Programmtext, nur Regeln der
Form *wenn → dann*:

```js
ausloeser: [
  { wenn: [{ platten: ['platte-nord', 'platte-sued'] }], dann: [{ oeffne: 'bruecke' }] },
  { wenn: [{ platten: ['platte'] }], dann: [{ oeffne: 'gitter' }], waehrend: true }   // nur, solange gedrückt
]
```

Alle Bedingungen und Aktionen stehen oben in [regeln/raetsel.js](regeln/raetsel.js).
Eine Aufgabe (`quests`) zählt etwas (`zaehlt: 'fund:vorrat', anzahl: 3`), gibt
einen `lohn` und löst mit `danach` das Nächste aus. Eine Verteidigung
(`verteidigungen`) hat ein `herz` und eine Liste von `wellen`.

## Noch mehr davon

* **Gegenstand:** ein Eintrag in `GEGENSTAENDE` (daten.js). Händler, Truhen und
  Rucksack kennen ihn dann. `ab` sagt, nach wie vielen Leveln es ihn gibt.
* **Wesen:** ein Eintrag in `WESEN` mit einem `verhalten`, das kampf.js kennt,
  und ein Bild in bilder.js.
* **Fähigkeit oder Klasse:** ein Eintrag mit einer `art`, die kampf.js kennt.
* **Neue Rätsel-Art:** in raetsel.js bei `BENUTZE`, `BEDINGUNGEN` oder `AKTIONEN`
  ergänzen; das Bild kommt in `maleDing` (zeichne.js).

Ändert sich etwas daran, wie Browser und Server miteinander reden, `H.VERSION`
in daten.js hochzählen. Offene alte Seiten bekommen dann »bitte neu laden«.

## Tests

```bash
node web/spiele/himmelsinseln/test/test-daten.js    # Kataloge, Held, Händler, kaputte Spielstände
node web/spiele/himmelsinseln/test/test-level.js    # Level prüfen, Bots spielen alles durch
node web/spiele/himmelsinseln/test/test-regeln.js   # Kampf, Fähigkeiten, Rätsel, Verteidigen, Tempo
node web/spiele/himmelsinseln/test/test-quelle.js   # Eingabe, Zwischenbilder, Heimnetz-Quelle, Merken
```

Alle laufen auch in `./tests.sh`.
