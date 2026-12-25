# Milli und das Zauberkörbchen

## Spiel und Umfang

Das 2D-Jump-and-Run läuft im Browser. Milli sammelt Pilze, entdeckt Nebenwege und erreicht das Zielhaus. Die Kampagne umfasst **90 Level in 15 Welten** mit je sechs Leveln. In der letzten Burg muss Milli den Dachs besiegen, bevor sich das Ziel öffnet.

Die Weltwahl stellt die jeweilige Pilzsorte vor. Die [Fundwege](../SIDE_DISCOVERIES.md) beschreiben die freiwillige Aufgabe jedes Levels. Für die Hauptwege und ihre Abnahmekriterien gilt der [Levelplan](../LEVEL_PLAN.md).

Das Tagebuch im Hauptmenü zeigt die sechs Level jeder Welt und die erspielten Bilder. Daneben führt „Zaubergarten öffnen“ zur Sammlung. Der erste reguläre Abschluss jedes Levels ergänzt ein Stück. Vollständige Welten öffnen wiederholbare Szenen. Freiwillige Begegnungen, Formen, Räume und Medaillen ergänzen die Kampagne. Der [Motivationsplan](../MOTIVATION.md) erläutert Umfang und Prüfstand.

## Welten

| Welt | Biom im Code | Level-IDs |
|---|---|---|
| 1 | grasslands | 1-6 |
| 2 | desert | 7-12 |
| 3 | water | 13-18 |
| 4 | ice-snow | 19-24 |
| 5 | sky-clouds | 25-30 |
| 6 | forest | 31-36 |
| 7 | village | 37-42 |
| 8 | beach-island | 43-48 |
| 9 | factory | 49-54 |
| 10 | volcano-lava | 55-60 |
| 11 | haunted-mansion | 61-66 |
| 12 | ruins | 67-72 |
| 13 | canyon-base | 73-78 |
| 14 | space-star | 79-84 |
| 15 | castle-final | 85-90 |

## Darstellung und Technik

Das Spiel nutzt TypeScript, Phaser 3 mit Arcade Physics und Vite. Die Grundfläche misst 1200 × 800 Pixel. Auf dem Handy im Querformat variiert die sichtbare Höhe zwischen 480 und 800 logischen Pixeln. Im Hochformat pausiert das Spiel und fordert zum Drehen auf.

Die [Spielmechaniken](MECHANICS.md) erklären Steuerung, Sammeln und Kampf. Das [Game Design](../GAMEDESIGN.md) beschreibt außerdem Kamera, Plattformen, Gegner, Grafik und Musik.

## Prüfung vor der Veröffentlichung

- `npm test` prüft Dateien, TypeScript und die Vitest-Tests. Die [Anforderungen](../REQUIREMENTS.md) verweisen auf die zugehörigen Tests.
- Die Wegprüfung berechnet erreichbare Plattformen mit der Schwerkraft des jeweiligen Bioms. Für Timing, Gegner und das Zusammenspiel der Aktionen sind zusätzlich [Spieltests](../../scripts/playtest/README.md) vorgesehen.
- `npm run build` erzeugt die Produktionsdateien. Mit `npm run preview` lässt sich dieser Stand lokal spielen.
