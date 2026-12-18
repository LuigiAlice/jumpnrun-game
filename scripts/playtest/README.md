# Kampagnenpilot

Der Pilot spielt mit den normalen Richtungstasten, Sprung, Sprint und Feuer. Die
Chromium-Seite läuft mit einer Testuhr und festen 60-Hz-Schritten. Jeder
Levelversuch beginnt separat mit drei Leben und null Münzen. Ein Erfolg zählt
erst nach dem echten Zielübergang. Position, Treffer, Münzen und Bosszustand
werden während eines Versuchs nicht gesetzt.

## Ausführen

Den Vite-Server in einem Terminal starten:

```sh
npm run dev -- --host 127.0.0.1 --port 5187
```

In einem zweiten Terminal laufen die ausgewählten Level oder alle 90:

```sh
node scripts/playtest/run.mjs 1-10
PLAYTEST_MAX_SECONDS=90 node scripts/playtest/run.mjs 1-90
PLAYTEST_DEBUG=1 PLAYTEST_MAX_SECONDS=90 node scripts/playtest/run.mjs 46,66,90
PLAYTEST_NO_DODGE=1 PLAYTEST_DELAY_MS=350 PLAYTEST_MAX_SECONDS=90 node scripts/playtest/run.mjs 1-90
```

`PLAYTEST_URL` überschreibt die Serveradresse. `PLAYTEST_MAX_SECONDS`
begrenzt die Spielzeit je Level. Bei Fehlern liefert der Prozess einen
Exitcode ungleich null. Im Debugmodus erscheinen zusätzlich die letzten
Eingaben und die Umgebung vor einem Tod oder am Ende eines erfolglosen Laufs.
`PLAYTEST_NO_DODGE=1` schaltet die vorausplanende Gegnervermeidung aus.
`PLAYTEST_DELAY_MS` verschiebt den Laufbeginn in der Spielzeit um höchstens
5000 ms, damit weitere Gegnerphasen geprüft werden können.

## Stand der Spielprobe vom 18.12.2026

Der letzte Lauf mit 90 Sekunden je Level erreichte **34 von 90** echten
Zielübergängen. Chromium meldete keine Seitenfehler. Erfolgreich waren
`1, 2, 4, 6, 8, 10, 19, 21, 24, 25, 28, 32, 33, 38, 43, 44, 45, 49, 50, 51, 56, 58, 60, 62, 63, 68, 70, 74, 76, 80, 81, 82, 86, 87`.
Die anderen 56 Level bleiben offen. Frühere gezielte Versuche erreichten
für die ersten zehn Level bis zu neun Ziele. Das ist keine Abnahme der
gesamten Kampagne.

Der statische Navigationsgraph fand für 88 Level einen Weg vom Start zum
Ziel. In 46 und 66 blieb er ohne vollständigen Weg. Der Graph berücksichtigt
bewegliche Flächen und ausgelöste Szenenplattformen nur eingeschränkt.
Seine Grenzen belegen keinen Fehler im Spiel. Der Pilot verfehlt außerdem
Landungen, reagiert auf Gegner teilweise zu spät und löst Münztore nicht
zuverlässig. In 90 erreichte er die gesperrte Fahne, ohne den Boss zu besiegen.
Das Freischalten durch Feuerkraft und das Treffen des Bosses sind weiterhin
offene Aufgaben der Steuerung.
