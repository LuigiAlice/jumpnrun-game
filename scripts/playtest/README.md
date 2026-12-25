# Kampagnenpilot

## Offline-Spielprobe mit Phaser

Die Offline-Probe startet die echte Spielszene und Arcade-Physik mit festen
60-Hz-Schritten. Canvas-Ausgabe und Browserdarstellung werden ersetzt. Ein
Netzwerkport und Chromium sind dafür nicht erforderlich.

```sh
npm run playtest:arcade -- 1-90 starts
npm run playtest:arcade -- 1-89 discoveries
npm run playtest:arcade -- 1,2,61 journey
npm run playtest:arcade -- 1-90 moments
npm run playtest:arcade -- 28,32,33,43,64,74,82,89 forms
npm run playtest:arcade -- 15,20,29 setpieces
```

`moments` prüft die freiwilligen Markierungen mit Spieltasten und echter
Arcade-Physik. Der Pilot startet jeweils in der Nähe der Markierung. `forms`
prüft Eintritt, Formenaktion, Belohnung und Rückkehr. `setpieces` prüft Fisch,
Scholle und Gewitter. Die weiteren Räume haben eigene Zustands- und Bewegungstests
unter `tests/GardenMiddleSetpieces.test.ts`, `tests/GardenLateSetpieces.test.ts`
und `tests/GardenEncounters.test.ts`. Die Proben ersetzen keine vollständigen
Durchläufe, Sichtprüfung oder Touchprüfung. Die Browserfälle für den Garten
liegen in `e2e/magic-garden.test.ts`. Sie benötigen einen startfähigen Chromium.

`starts` prüft Stand, Lauf und Sprung am Levelanfang. `discoveries` beginnt
nahe der ersten Fundstation und schützt vor unabhängigen Gegnerangriffen.
Bei Bühnen wird der Auslöser über die Spielszene aktiviert. Anschließend
steuert die Probe ausschließlich über Spieltasten und prüft den Abschluss
der Fundfolge. Für jeden Fund muss genau einmal eine Gutschrift von 500 Punkten
erfolgen. Andere Punkte, etwa von Pilzen, zählen dabei separat. Ungültige
Bereiche und Auswahlen ohne prüfbare Level führen zum Abbruch. 15-6 besitzt eine eigene Bossprüfung und wird ausgelassen.
Diese Probe ersetzt keinen vollständigen Leveldurchlauf.

`journey` ist eine experimentelle Stichprobe. Sie nähert sich der Station
vom Levelstart ohne Schutz oder Positionswechsel. Der vorhandene Pilot kann
an Gegnern oder schwierigen Sprüngen scheitern. Ein fehlgeschlagener Versuch
belegt deshalb allein keinen Leveldefekt. Sichtbarkeit, Ton, Touch und die
Motivation von Menschen müssen im Browser beziehungsweise mit Personen
geprüft werden.

Am 21.12.2026 erreichte dieser Pilot in einem Versuch 18 von 89 vollständigen
Fundfolgen vom Start aus. 61 Versuche brachen auf dem Weg ab, sieben erreichten
die erste Station nicht, zwei scheiterten danach und einmal fehlte ein für den
Piloten geeigneter Bodenpunkt. Die Offline-Fundprobe prüfte separat 89 von 89
Folgen ab vorbereiteten Stationen. Eine vollständige Kampagnenabnahme folgt
aus diesen Ergebnissen noch nicht.

Bei Problemen zeigt `PLAYTEST_TRACE=1` zusätzliche Angaben. Die Probe endet
bei einem Fehler mit einem Exitcode ungleich null.

## Browserpilot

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

## Gezielte Spielprobe vom 25.12.2026

`PLAYTEST_CHECKPOINTS=1` ergänzt je Laterne einen unabhängigen Lauf mit der regulären Rückkehrposition 40 px darüber. `checkpoint` ist beim Start 0, danach die Nummer der Laterne. `lastGround` enthält die letzte sichere Position als x und Fußhöhe. `lastInput` enthält Richtung, Sprung, Sprint und Feuer. Bei `PLAYTEST_DEBUG=1` enthält `deathsAt` außerdem die letzten Bewegungen und nahe Gefahren.

`PLAYTEST_ROUTES=1` startet die Testuhr bei 10 s und ergänzt in 11-6 zwei erprobte Eingabefolgen. Unter dem fallenden Stamm lässt der Pilot die Sprungtaste früh los. An der letzten Treppe hält er sie länger und sprintet über die Lücke. Die ungeführte Probe bleibt separat. Ihre Ausweichprognose verwendet jetzt die tatsächliche Sprunggeschwindigkeit von 900 px/s.

```sh
PLAYTEST_ROUTES=1 PLAYTEST_CHECKPOINTS=1 PLAYTEST_DEBUG=1 PLAYTEST_DELAY_MS=350 PLAYTEST_MAX_SECONDS=115 node scripts/playtest/run.mjs 66,46
```

Der dokumentierte Lauf erreichte alle fünf Zielübergänge ohne Seitenfehler. Bei 1000 und 1400 ms Startverzögerung scheiterte der Pilot in einer weiteren Serie vom Kryptastart aus. Bei x 7895 sprang er nach rechts in ein fallendes Hindernis. Die feste Eingabefolge ist eine Machbarkeitsprobe. Den Schwierigkeitsgrad und die Sichtbarkeit der Warnungen auf echten Handys müssen Personen bewerten.

| Einstieg | Spielzeit bis zum Wechsel | Beobachtung bei Lebensverlust |
|---|---|---|
| 8-4 Start | 38 s | Kein Lebensverlust |
| 11-6 Start | 95 s | Von (11709, 600) nach rechts gesprungen, fallendes Hindernis bei x 11799 |
| 11-6 Laterne 1 | 51 s | Kein Lebensverlust |
| 11-6 Laterne 2 | 39 s | Von (13050, 900) nach rechts gesprungen, fallendes Hindernis bei x 13220 |
| 11-6 Laterne 3 | 36 s | Bei (15513, 550) nach rechts gelaufen, Kontakt mit einem Geist |

Für das Finale bei laufendem Vite auf Port 5173 `npm run e2e:test -- boss-journey.test.ts` verwenden. Beide Durchläufe erreichen den Sieg über drei Treffer und Hauskontakt. Der Startlauf umfasst den Verlust und die erneute Beschaffung des Zauberstabs. Der zweite Lauf beginnt an der Laterne. Der allgemeine Pilot löst den Bosskampf weiterhin nicht selbst.

Die Offline-Proben bestanden für 90 Starts, 90 vorbereitete Spielmomente und 89 vorbereitete Fundfolgen. Für den Vergleich mit Personen siehe [Verbesserungsplan](../../docs/LEVEL_PLAN.md#verbesserungsplan-für-milli).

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
