# 👥 Der Heimserver — Spielen und Speichern für alle Geräte im Haus

Die Plattform selbst ist eine statische Webseite. Dieser kleine Server macht
zwei Dinge, für die es mehr als ein Gerät braucht:

* **Spiele mit mehreren Kindern** an verschiedenen Geräten (zuerst
  [Tower Defence](../web/spiele/neon-waechter/LIESMICH.md) — Neon- und Burg-Wächter —,
  dann [Himmelsinseln](../web/spiele/himmelsinseln/LIESMICH.md)).
* Der **Heimspeicher**: Profile, Punkte, Bestenlisten und Lernstand, die
  jedes Gerät im Haus sieht (siehe [unten](#heimspeicher)).

Er braucht nur `node`, **keine npm-Pakete**.

```
Tablet / Laptop                    Rechner im Haus
┌──────────────┐                   ┌──────── node ────────┐
│  Spielseite  │ ────────────────► │  /        Webseite    │
│  spielraum.js│ ◄── WebSocket ──► │  /netz/   Heimserver  │
└──────────────┘                   └───────────────────────┘
```

## Ausprobieren auf dem eigenen Rechner

```bash
node netz/server.js --web            # http://localhost:8000
node netz/server.js --web --port 9000
```

Im **Bastelmodus** liefert der Server auch die Webseite aus. Zum Testen mit
mehreren »Kindern« auf einem Rechner: mehrere Fenster öffnen, am besten
`http://localhost:8000` und `http://127.0.0.1:8000` (zwei Adressen = zwei
getrennte Profile). Andere Geräte im gleichen WLAN nehmen
`http://<ip-dieses-rechners>:8000` (die macOS-Firewall muss node erlauben;
Gäste-WLANs lassen Geräte oft nicht miteinander reden).

Heimspeicher und Ruhmeshalle landen im Bastelmodus in `netz/daten/` (steht in
`.gitignore`); mit `NETZ_DATEN=/anderer/ordner` woanders. `--host 127.0.0.1`
lässt den Bastelmodus nur auf diesem Rechner lauschen (so macht es der Rauchtest).

## Was er kann

| Datei | Aufgabe |
|---|---|
| `server.js` | HTTP und WebSocket; `/netz/status`, `/netz/speicher`, `/netz/ruhmeshalle`, `/netz/ws` |
| `heimspeicher.js` | Profile, Punkte, Bestenlisten und Lernstand für alle Geräte, als JSON-Datei |
| `websocket.js` | WebSocket nach RFC 6455, von Hand, nur Text bis 16 KB, ohne Kompression |
| `raeume.js` | der **Spielraum**: Räume, Plätze, Gastgeber, Wiederkommen, Takt |
| `ruhmeshalle.js` | die 10 besten Runden pro Spiel und Karte, als JSON-Datei |
| `schiedsrichter/` | ein Modul pro Spiel; das von Tower Defence (`neon-waechter.js`, beide Welten) lädt dieselben `karten.js` und `regeln.js` wie der Browser, das von Himmelsinseln alles aus `regeln/` samt allen Leveln |

**Der Server rechnet das Spiel, nicht der Browser.** So gibt es nur eine
Wahrheit, und es ist egal, wenn ein Tablet einschläft. Die Browser schicken
nur Befehle (»baue einen Laser auf Feld 4/2«), der Server prüft jeden davon
mit denselben Regeln und schickt 10-mal pro Sekunde den Spielstand an alle
(bei Himmelsinseln 20-mal, damit sich das Laufen direkt anfühlt).

**Einschlafen und wiederkommen.** Jeder Platz hat einen geheimen Schlüssel,
der im Tab gespeichert ist. Kommt ein Tablet zurück, bekommt es seinen Platz
(und seine Türme) wieder. Ohne Schlüssel (z. B. Startbildschirm-App auf dem
iPad) tippt das Kind in der Raumliste auf »Ich bin … — wieder einsteigen«.
Ist niemand mehr da, macht das Spiel Pause; nach zwei Minuten ohne Kinder
wird der Raum zugemacht.

**Gepäck.** Ein Spiel darf Kinder etwas Eigenes mitbringen lassen — bei
Himmelsinseln den Helden. Der Browser schickt es mit »hallo« und nach jeder
Änderung, `pruefeGepaeck` im Schiedsrichter-Modul prüft es. In der Lobby sehen
die anderen nur das `schild` davon (Klasse und Stufe). Beim Start liegt das
Gepäck an jedem Sitz (`raum.sitze[].gepaeck`); ein laufendes Spiel verändert es
nicht mehr.

**Für Kinder gemacht:** kein Freitext, kein Chat — Räume heißen automatisch
»Raum von 🦊 Emma«, statt Nachrichten gibt es vier Zeichen (👍 🆘 🎉 ⏳).
Namen sind höchstens 12 Zeichen lang und werden gesäubert. Wer den Raum
aufgemacht hat, startet; ist das Kind weg, übernimmt das nächste.

## Heimspeicher

Damit jedes Gerät im Haus alle Kinder und alle Punkte sieht. Jedes Gerät
speichert zuerst bei sich (`localStorage`) und gleicht sich im Hintergrund ab —
`web/shared/heimspeicher.js` auf der einen, `netz/heimspeicher.js` auf der
anderen Seite, über `GET`/`POST /netz/speicher`.

| Schlüssel | Was | Wer gewinnt |
|---|---|---|
| `profil.<id>` | ein Profil (Name, Tierbild, PIN-Prüfwert) | wer zuletzt beim Server ankommt |
| `p.<id>.…` | alles eines Kindes: Punkte, Noten, Lernbox, Stufen, Neon-Karten, Pegel, Himmelsinseln-Held | wer zuletzt ankommt (pro Schlüssel) |
| `bestenliste.<spiel>` | die besten Runden eines Spiels | niemand — Runden werden nur ergänzt (jede hat eine Nummer `nr`), die besten 10 bleiben |

* **»Zuletzt«** zählt der Server mit einer Versionsnummer — die Uhren der
  Tablets spielen keine Rolle. Ein Gerät fragt mit `seit=<version>` und
  bekommt nur, was sich seitdem geändert hat.
* **Nur auf dem Gerät** bleiben `aktivProfil` (wer angemeldet ist),
  Einstellungen (Ton …), Karten von Gästen und die Abgleich-Notizen `sync.*`.
* **Profil löschen** setzt eine Lösch-Markierung; der Server löscht dann alle
  `p.<id>.…` selbst und schickt das allen Geräten. Ein gelöschtes Profil kommt
  nie zurück, auch nicht von einem Gerät, das gerade aus war.
* **Erster Abgleich eines Geräts:** erst holen, dann hochladen. Gleicher Name
  und gleiche PIN wie ein Kind auf dem Server → dasselbe Kind (der höhere
  Bestwert zählt); gleicher Name, andere PIN → »Emma 2«.
* **Heimserver neu aufgesetzt** (Daten geleert)? Der Heimspeicher hat dann
  eine neue Kennung; die Geräte merken das und laden wieder hoch, statt etwas
  zu löschen.
* **Schutz:** nur Schlüssel nach diesen Mustern, höchstens 100 KB pro Wert,
  10 MB insgesamt, 1 MB pro Anfrage. `POST` nur mit `application/json` und nur
  von der eigenen Seite (Origin) — eine fremde Webseite im Browser eines
  Kindes kann so nichts hineinschreiben. Namen werden gesäubert. Echte
  Anmeldung gibt es nicht: wer im Heimnetz ist, darf lesen und schreiben —
  das passt zu einer Spieleseite im Kinderzimmer.

## Grenzen

| | |
|---|---|
| Räume gleichzeitig | 8 |
| Verbindungen | 40 |
| Kinder pro Raum | je nach Spiel (beide: 4) |
| Nachrichtengröße | 16 KB |
| Befehle pro Kind | etwa 20 pro Sekunde |

## Ein weiteres Spiel anschließen

1. Ein Modul in `schiedsrichter/` schreiben (die Fragen stehen oben in
   `raeume.js`: `starte`, `befehl`, `schritt`, `stand`, `ergebnis` …) und in
   `schiedsrichter/index.js` eintragen.
2. Auf der Spielseite `shared/spielraum.js` einbinden:
   `new Spielraum({spiel, version, name, avatar})` und
   `zeigeLobby(element, spielraum, {maxSpieler, zeigeOptionen})`. Bringen die
   Kinder etwas mit: `gepaeck` bzw. `setzeGepaeck(…)` und `zeigePlatz`.
3. Im Katalog `mehrspieler: '1–4'` ergänzen — dann zeigt die Kachel 👥.

## Tests

```bash
node netz/test/test-websocket.js     # Rahmen, Handschlag, Kaputtes, Ping/Pong
node netz/test/test-raeume.js        # Räume, Plätze, Wiederkommen (mit gedrehter Uhr)
node netz/test/test-ruhmeshalle.js   # Eintragen, Datei, Abfragen
node netz/test/test-schiedsrichter.js # die Schiedsrichter-Module beider Spiele
node netz/test/test-heimspeicher.js  # Heimspeicher: Versionen, Löschen, Bestenlisten, Schutz, Datei
node netz/test/test-ende-zu-ende.js  # echter Server, zwei echte WebSockets, Heimspeicher über HTTP
node web/shared/test/test-heimspeicher.js   # mehrere »Tablets« gleichen sich ab
```

Alle laufen auch in `./tests.sh`.

## Hinter einem Webserver

Ohne `--web` liefert der Heimserver keine Webseite aus, sondern lauscht nur an
einem Unix-Socket (`NETZ_SOCKET`). Ein Webserver davor kann `web/` ausliefern
und `/netz/` dorthin weiterreichen.
