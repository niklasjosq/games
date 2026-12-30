#!/bin/bash
# Rauchtest: jede Seite in einem echten Browser laden und prüfen, ob das
# JavaScript wirklich durchgelaufen ist. Wir suchen dazu nach Inhalten,
# die es ERST ZUR LAUFZEIT erzeugt — steht der Text da, hat es geklappt.
#
#   ./rauchtest.sh
#
# Braucht Google Chrome. Andere Stelle? CHROME=... ./rauchtest.sh
set -u
cd "$(dirname "$0")"

CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
PORT="${PORT:-8765}"
BASIS="http://127.0.0.1:$PORT"
ARBEIT="$(mktemp -d)"
FEHLER=0

if [ ! -x "$CHROME" ]; then
  echo "⏭  Chrome nicht gefunden ($CHROME) — Rauchtest übersprungen."
  echo "   Die normalen Tests laufen ohne Browser: ./tests.sh"
  exit 0
fi

# Den Heimserver im Bastelmodus starten (liefert web/ aus UND /netz/…,
# z. B. den Heimspeicher für Profile und Punkte) — mit eigenem, leerem
# Datenordner, damit der Test nichts von echten Profilen sieht oder ändert.
# Am Ende wird alles wieder abgeräumt.
( NETZ_DATEN="$ARBEIT/daten" exec node netz/server.js --web --host 127.0.0.1 --port "$PORT" ) >/dev/null 2>&1 &
SERVER=$!
aufraeumen() {
  kill "$SERVER" 2>/dev/null
  wait "$SERVER" 2>/dev/null      # sonst meldet die Shell "Terminated"
  rm -rf "$ARBEIT"
}
trap aufraeumen EXIT
sleep 1.5

lade() {   # lade <url> <ausgabedatei>
  local profil="$ARBEIT/p$RANDOM"
  ( "$CHROME" --headless=new --disable-gpu --enable-unsafe-swiftshader \
      --no-first-run --no-default-browser-check \
      --dump-dom --virtual-time-budget=6000 --user-data-dir="$profil" \
      "$1" > "$2" 2> "$2.err" &
    local pid=$!
    for _ in $(seq 1 30); do kill -0 $pid 2>/dev/null || break; sleep 1; done
    kill -9 $pid 2>/dev/null )
}

pruefe() {  # pruefe <datei> <suchtext> <beschreibung>
  if grep -q -- "$2" "$1"; then
    echo "  ✅ $3"
  else
    echo "  ❌ $3   (nicht gefunden: $2)"
    FEHLER=$((FEHLER + 1))
  fi
}

fehlerfrei() {  # fehlerfrei <datei>
  local treffer
  treffer=$(grep -iE "uncaught|SyntaxError|ReferenceError|TypeError|Failed to load resource|net::ERR" \
            "$1.err" 2>/dev/null | head -3)
  if [ -z "$treffer" ]; then
    echo "  ✅ keine JavaScript-Fehler"
  else
    echo "  ❌ JavaScript-Fehler:"
    echo "$treffer" | sed 's/^/       /'
    FEHLER=$((FEHLER + 1))
  fi
}

echo "▶ Startseite (Profilwahl)"
lade "$BASIS/" "$ARBEIT/d1.html"
pruefe "$ARBEIT/d1.html" 'id="profilwahl" class="bildschirm aktiv"' 'die Profilwahl ist der erste Bildschirm'
pruefe "$ARBEIT/d1.html" 'Noch keine Profile' 'JavaScript hat die Profilliste gebaut'
fehlerfrei "$ARBEIT/d1.html"

echo "▶ Nikolaus vs. Mutanten-Minions"
lade "$BASIS/spiele/nikolaus/index.html" "$ARBEIT/d2.html"
pruefe "$ARBEIT/d2.html" 'sei die oder der Erste' 'JavaScript hat die Bestenliste gebaut'
pruefe "$ARBEIT/d2.html" 'Als Gast unterwegs' 'der Gast-Hinweis steht da'
pruefe "$ARBEIT/d2.html" 'id="start" class="bildschirm aktiv"' 'die Landing-Page ist offen'
fehlerfrei "$ARBEIT/d2.html"

echo "▶ Tower Defence (Weltwahl)"
lade "$BASIS/spiele/neon-waechter/index.html" "$ARBEIT/d12.html"
pruefe "$ARBEIT/d12.html" 'id="weltwahl" class="bildschirm aktiv"' 'zuerst wählt man die Welt'
pruefe "$ARBEIT/d12.html" '11 Türme · 10 Rabauken' 'JavaScript hat die Welten beschrieben'
fehlerfrei "$ARBEIT/d12.html"

echo "▶ Tower Defence: Neon-Wächter (#neon)"
lade "$BASIS/spiele/neon-waechter/index.html#neon" "$ARBEIT/d13.html"
pruefe "$ARBEIT/d13.html" 'kartenknopf' 'JavaScript hat die Kartenwahl gebaut'
pruefe "$ARBEIT/d13.html" 'Pixel-Laser' 'die Neon-Türme werden erklärt'
pruefe "$ARBEIT/d13.html" 'id="start" class="bildschirm aktiv"' 'die Landing-Page ist offen'
pruefe "$ARBEIT/d13.html" 'Im Heimnetz spielen' 'der Knopf fürs Heimnetz ist da'
fehlerfrei "$ARBEIT/d13.html"

echo "▶ Tower Defence: Burg-Wächter (#burg)"
lade "$BASIS/spiele/neon-waechter/index.html#burg" "$ARBEIT/d14.html"
pruefe "$ARBEIT/d14.html" 'data-welt="burg"' 'die Seite trägt die Burg-Farben'
pruefe "$ARBEIT/d14.html" 'Bogenturm' 'die Burg-Türme werden erklärt'
pruefe "$ARBEIT/d14.html" 'Dorfweg' 'die Burg-Karten stehen zur Wahl'
pruefe "$ARBEIT/d14.html" 'Koboldkönig' 'das Rabauken-Lexikon ist da'
fehlerfrei "$ARBEIT/d14.html"

echo "▶ Himmelsinseln (Startseite)"
lade "$BASIS/spiele/himmelsinseln/index.html" "$ARBEIT/d15.html"
pruefe "$ARBEIT/d15.html" 'id="start" class="bildschirm aktiv"' 'die Landing-Page ist offen'
pruefe "$ARBEIT/d15.html" 'Sturmschild' 'JavaScript hat die Heldenklassen gebaut'
pruefe "$ARBEIT/d15.html" 'Liederfink' 'auch die letzte der acht'
pruefe "$ARBEIT/d15.html" 'Wirbelwicht' 'das Wesen-Lexikon ist da'
pruefe "$ARBEIT/d15.html" 'Als Gast unterwegs' 'der Gast-Hinweis steht da'
fehlerfrei "$ARBEIT/d15.html"

echo "▶ Himmelsinseln: mitten im Abenteuer (?probe=windhafen)"
lade "$BASIS/spiele/himmelsinseln/index.html?probe=windhafen" "$ARBEIT/d16.html"
pruefe "$ARBEIT/d16.html" 'id="spiel" class="bildschirm aktiv"' 'das Level läuft'
pruefe "$ARBEIT/d16.html" 'Sprich mit Hafenmeisterin Orla' 'die erste Aufgabe steht oben'
fehlerfrei "$ARBEIT/d16.html"

for WELT in "pilzwald|Sprecht mit der Waldhüterin" "uhrwerkstadt|Lenkt das Licht auf das Lichtschloss" "frostgipfel|Wärmt euch in der Hütte auf"; do
  echo "▶ Himmelsinseln: ${WELT%%|*}"
  lade "$BASIS/spiele/himmelsinseln/index.html?probe=${WELT%%|*}" "$ARBEIT/d16-${WELT%%|*}.html"
  pruefe "$ARBEIT/d16-${WELT%%|*}.html" "${WELT##*|}" 'das Level läuft, die erste Aufgabe steht oben'
  fehlerfrei "$ARBEIT/d16-${WELT%%|*}.html"
done

echo "▶ NiceCraft (3D mit three.js)"
lade "$BASIS/spiele/nicecraft/index.html" "$ARBEIT/d3.html"
pruefe "$ARBEIT/d3.html" 'klotzknopf' 'three.js geladen und Klotz-Auswahl gebaut'
pruefe "$ARBEIT/d3.html" 'Klötze:' 'die Schleife läuft'
pruefe "$ARBEIT/d3.html" '<canvas' 'die 3D-Leinwand wurde erzeugt'
fehlerfrei "$ARBEIT/d3.html"

echo "▶ NiceCraft ohne WebGL (altes Tablet)"
( "$CHROME" --headless=new --blink-settings=webGLEnabled=false \
    --disable-webgl --disable-webgl2 \
    --no-first-run --no-default-browser-check --dump-dom --virtual-time-budget=6000 \
    --user-data-dir="$ARBEIT/pnogl" "$BASIS/spiele/nicecraft/index.html" \
    > "$ARBEIT/d3b.html" 2>/dev/null &
  pid=$!; for _ in $(seq 1 30); do kill -0 $pid 2>/dev/null || break; sleep 1; done
  kill -9 $pid 2>/dev/null )
pruefe "$ARBEIT/d3b.html" 'Kein 3D möglich' 'es kommt eine freundliche Erklärung'

echo "▶ Mathe (3. Klasse)"
lade "$BASIS/schule/mathe/index.html" "$ARBEIT/d4.html"
pruefe "$ARBEIT/d4.html" 'Das kleine Einmaleins' 'die Lektionen der 3. Klasse sind da'
pruefe "$ARBEIT/d4.html" 'klassentab' 'die Klassenwahl wurde gebaut'
fehlerfrei "$ARBEIT/d4.html"

echo "▶ Mathe (5. Klasse über #klasse5)"
lade "$BASIS/schule/mathe/index.html#klasse5" "$ARBEIT/d5.html"
pruefe "$ARBEIT/d5.html" 'Umfang und Fläche' 'der Link öffnet direkt die 5. Klasse'
fehlerfrei "$ARBEIT/d5.html"

echo "▶ Englisch (5. Klasse)"
lade "$BASIS/schule/englisch/index.html#klasse5" "$ARBEIT/d7.html"
pruefe "$ARBEIT/d7.html" 'At the corner shop' 'die Vokabel-Lektionen sind da'
pruefe "$ARBEIT/d7.html" 'Deine Lernbox' 'die Lernbox-Karte wurde gebaut'
pruefe "$ARBEIT/d7.html" 'Welcome to Camden Town' 'die Themes stehen als Überschriften da'
fehlerfrei "$ARBEIT/d7.html"

echo "▶ Konzentration (Gedächtnis über #gedaechtnis)"
lade "$BASIS/konzentration/index.html#gedaechtnis" "$ARBEIT/d8.html"
pruefe "$ARBEIT/d8.html" 'gruppentab' 'die Gruppenwahl wurde gebaut'
pruefe "$ARBEIT/d8.html" 'Merkfolge' 'die Übungen der Gruppe Gedächtnis sind da'
fehlerfrei "$ARBEIT/d8.html"

echo "▶ Konzentration (Einführung über #spiegeln)"
lade "$BASIS/konzentration/index.html#spiegeln" "$ARBEIT/d9.html"
pruefe "$ARBEIT/d9.html" 'id="einfuehrung" class="bildschirm aktiv"' 'ein Link auf eine Übung öffnet die Einführung'
pruefe "$ARBEIT/d9.html" '<svg' 'die Formen werden als SVG gezeichnet'
fehlerfrei "$ARBEIT/d9.html"

echo "▶ Konzentration (Aufmerksamkeit über #aufmerksamkeit)"
lade "$BASIS/konzentration/index.html#aufmerksamkeit" "$ARBEIT/d10.html"
pruefe "$ARBEIT/d10.html" 'Zahlentabelle' 'die neuen Übungen der Gruppe Aufmerksamkeit sind da'
pruefe "$ARBEIT/d10.html" 'altersmarke' 'jede Übung zeigt ihr Alter'
pruefe "$ARBEIT/d10.html" 'alterknopf' 'die Altersauswahl wurde gebaut'
fehlerfrei "$ARBEIT/d10.html"

echo "▶ Konzentration (Einführung über #linien)"
lade "$BASIS/konzentration/index.html#linien" "$ARBEIT/d11.html"
pruefe "$ARBEIT/d11.html" 'id="einfuehrung" class="bildschirm aktiv"' 'ein Link auf Linien verfolgen öffnet die Einführung'
pruefe "$ARBEIT/d11.html" 'linienbild' 'das Beispielbild mit Linien wird gezeichnet'
fehlerfrei "$ARBEIT/d11.html"

echo "▶ Quiz: Rettet die ISS"
lade "$BASIS/quiz/rettet-die-iss/index.html" "$ARBEIT/d6.html"
pruefe "$ARBEIT/d6.html" 'Rettet die ISS' 'das Quiz lädt'
pruefe "$ARBEIT/d6.html" 'id="start" class="bildschirm aktiv"' 'der Startbildschirm ist offen'
fehlerfrei "$ARBEIT/d6.html"

echo ""
if [ $FEHLER -eq 0 ]; then
  echo "════════════════════════════════════════"
  echo "  🎉 RAUCHTEST BESTANDEN"
  echo "════════════════════════════════════════"
else
  echo "  💥 $FEHLER PROBLEM(E) IM RAUCHTEST"
  exit 1
fi
