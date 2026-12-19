# Spielplan für alle 90 Level

Jedes der 90 Level erhält eine eigene Szene, die verändert, was man beim Spielen tut. Auf der Wiese weckt jede Landung die nächste Blüte. Im Kronenweg verrät ein nachgebender Ast den nächsten Absprung. In der Maschinenhalle entscheidet der sichtbare Takt der Kolben, wann die obere Abkürzung offensteht.

| Kapitel | Level | Welten |
|---|---|---|
| [Welten 1–5](WONDER_WELTEN_01_05.md) | 1-1 bis 5-6 · L1–30 | Wiese, Wüste, Wasser, Eis und Wolken |
| [Welten 6–10](WONDER_WELTEN_06_10.md) | 6-1 bis 10-6 · L31–60 | Wald, Dorf, Strand, Fabrik und Vulkan |
| [Welten 11–15](WONDER_WELTEN_11_15.md) | 11-1 bis 15-6 · L61–90 | Spukhaus, Ruinen, Canyon, Weltraum und Burg |

**Stand der Umsetzung.** Alle 90 Level haben reaktive Kulissen. 80 Level haben eine zusätzliche, durch Kontakt ausgelöste Plattformroute. Eine Landung auf der markierten letzten Plattform bringt 200 Punkte. Die Regie ergänzt optionale Kontaktfolgen für L1–89. In L90 bleibt die Bossarena erhalten. Die Tabellen in den drei Kapiteln beschreiben den angestrebten Hauptweg und die freiwilligen Entdeckungen. Die zusätzlichen Kontaktfolgen decken diese Vorschläge teilweise ab. Die technischen Prüfungen ersetzen keine vollständige Spielabnahme.

**Spielprobe vom 18.12.2026.** Der Chromium-Lauf in `e2e/all-levels-runtime.test.ts` prüft Start, Bodenkontakt, Lauf und Sprung in allen 90 Leveln. Der separate Kampagnenpilot erreichte 34 von 90 Zielen. Die übrigen 56 Übergänge und vollständige Spielproben der geplanten Hauptwege bleiben offen. Aufruf und Grenzen stehen in `scripts/playtest/README.md`.

| Welt | Neue Szenen im Spiel |
|---|---|
| Wiese | Rollender Apfel, Ruf der Röhren, sichtbarer Lianenabzweig, Margeriten als Hinweis auf fehlende Münzen und sichtbare Windböen |
| Wüste, Eis und Wolken | Vögel zeigen zur Oase, Sonnenspiegel markieren Wendepunkte, Luftglocken zeigen den Wechsel aus dem Wasser, Steinschlag und Eiszapfen haben Vorwarnungen, Schnee zeigt Spuren, Wolkenringe zeigen den ersten Sprung in 5-1, Drachen zeigen Wind und Nebel gibt Turmbalkone frei |
| Wald, Dorf und Strand | Der Kronenweg öffnet einen Blättervorhang, Markisen tragen in den Innenhöfen, zwei Buchten zeigen eine sammelbare Muschelspur |
| Fabrik und Vulkan | Drei Kolben geben den Sprungrhythmus vor, eine erkaltete Platte öffnet einen Münzabzweig, Felsringe klingen beim Abstieg |
| Spukhaus bis Burg | Teppich und rollende Säulentrommel zeigen Abzweige. Spiegel zeigen Waldgeist, Staub kündigt Gefahren in der Krypta an, Felsbänder und Tempelhöfe geben Richtungshinweise, Landungen zeichnen Sternbilder, Winde und Gitter markieren Burgwege, Bosstreffer bauen das Wappen ab |

Die drei Pilotabschnitte sind im [Regieplan](LEVEL_REGIE.md) mit ihren ersten automatisierten Spielproben dokumentiert.

## Ausbau der Welten 6–10

Für 24 Level formen `middleRoutes.ts` bestehende Bodenabschnitte zu unterschiedlichen Höhenfolgen um. Die sechs bereits gestalteten Hauptwege bleiben erhalten. Die Kamera kann bei der Erkundung zurückfolgen.

`MiddleDirection` ergänzt an den Kontaktstrecken Wald-, Dorf-, Strand-, Fabrik- und Vulkanmotive. In 6-1 wird die gerollte Eichel nach dem Stillstand zur begehbaren Stufe. In 6-5 belohnt ein Panzer am hohlen Stamm die Begegnung. In 6-6 kündigt Laub den fallenden Ast an. Die bereits gebauten Szenen in 6-2, 7-2, 8-2, 9-2, 10-1 und 10-4 bleiben bestehen.

In 8-6 folgen begehbare Bojen der tatsächlichen Wasseroberfläche. In 8-1 führt eine bewegte Perle unter dem Steg zu sechs roten Münzen. Eine Trittstufe führt zurück ans Ufer. In 9-1 fährt das Paket über die Bänder, den Stapel und die obere Schiene zurück. Ein erreichbares Etikett bringt Punkte. Die technischen Prüfungen ersetzen keine durchgehenden Spielproben.

`MiddleMovingLandmarks` ergänzt begehbare Kokosnuss, gegenläufige Kabinen und zwei Lavaflöße in 8-3, 9-4 und 10-2. Die Browserproben prüfen Landung, Mitnahme und Absprung an diesen Stellen.

## Ausbau der Welten 11–15

22 lokale Bodenprofile ergänzen die bestehenden vollständigen Hauptweg-Rewrites. `LateDirection1112`, `LateDirection1314` und `LateDirection15` zeichnen unter anderem auf Landungen reagierende Spuren, Windhinweise, Gegnerzeichen und die Turmglocke. Der Stempel in 12-5 kündigt seinen Fall an. Das Münztor in 15-5 zeigt den Stand der gesammelten 33 Münzen. Der Bossablauf in 15-6 bleibt erhalten.

In 12-3 rollt eine begehbare Sandsteintrommel bis zum Sockel und ermöglicht den Sprung zur seitlichen Stufe.

Die Kapitelpläne nennen die weiterführenden Spielproben. Einzelne Bilder und Hinweise begleiten bereits vorhandene Wege. Die vollständige Umsetzung aller vorgeschlagenen Abkürzungen und Spielszenen bleibt offen.

## Ausbau der Welten 1–5

Wiese und Wolkenland haben zusätzliche Tritte, Sammelrouten und Windpassagen erhalten. Das Wiesenfinale endet früher. In der Wüste ergänzen Sandkaskade, Oasenwege und Schutzdächer die vorhandenen Strecken. Im Meer begleiten Muscheln, Korallen und eine reitbare Wasserfontäne die Routen. Im Eis kommen Markierungen, Schneeinseln, ein Polarlichtgrat und durch Kontakt ausgelöste Eiszapfen hinzu. Die ersten fünf Welten sind in Arbeit. Vollständige Spielproben und der Abgleich aller Szenen mit den Kapitelentwürfen stehen noch aus.

## 1. Die Blumenwiese als spielbarer Prototyp

**Im Projekt umgesetzt, Spielabnahme offen.** In Welt 1-1 steht hinter dem Abschnitt mit den zwei Wegen eine große rosa Knospe auf sicherem Boden. Eine Berührung öffnet die erste von drei begehbaren Blüten. Jede erste Landung lässt die nächste wachsen und spielt einen höheren Ton. Die dritte Landung bringt 500 Punkte. Wer einen Sprung verpasst, landet auf dem Wiesenweg und kann zur Fahne weiterlaufen.

Kleine Glockenblumen reagieren bereits am Anfang der Wiese auf die Nähe der Figur. Sie drehen sich zu ihr und öffnen sich beim Vorbeilaufen nacheinander. Wald, Wasserwelt und Strand haben eigene Farbvarianten. Die Spielfigur zeigt das Abfedern im Lauf, den Blick nach oben beim Absprung und den Blick nach unten im Fall. Ihr Schal macht die Bewegung auch in der kleinen Darstellung lesbar.

**Erste Spielprobe.** Welt 1-1 einmal ohne Vorwissen und einmal mit ausgeschaltetem Ton spielen. Wird die Knospe entdeckt? Versteht man nach der ersten Landung, dass die nächste Blüte trägt? Den mittleren Sprung absichtlich verfehlen und prüfen, wie gut der Rückweg zum Boden lesbar ist. Beobachtete Probleme zuerst an Position, Silhouette und Bewegung beheben. Danach entscheiden, ob die Knospe früher im Level stehen sollte.

## 2. Reihenfolge der Umsetzung

| Etappe | Umfang | Ergebnis |
|---|---|---|
| Spielgefühl abstimmen | 1-1, 6-2, 9-2 · 3 Level | Wachsen durch Landungen, verzweigte Wege und Rhythmus an drei unterschiedlichen Aufgaben erproben. |
| Erste fünf Welten ausarbeiten | Die übrigen Level der Welten 1–5 · 29 Level | Von 1-1 bis 5-6 lässt sich die überarbeitete Kampagne am Stück spielen. |
| Mittlere fünf Welten ausarbeiten | Die übrigen Level der Welten 6–10 · 28 Level | Wald, Dorf, Strand, Fabrik und Vulkan erhalten ihre vollständigen Levelabfolgen. |
| Späte Welten und Finale ausarbeiten | Alle Level der Welten 11–15 · 30 Level | Die letzten fünf Welten führen bis zum bestehenden Bosskampf. |

Nach jeder Welt alle sechs Level in Reihenfolge spielen. Fühlen sich zwei Abschnitte gleich an, zuerst die Sprungentscheidung, die Wegeführung oder das Verhalten eines Gegners ändern. Die Reihenfolge der Arbeiten kann sich nach den Spielproben ändern. Alle 90 Level gehören zum Umfang.

## 3. Bild, Gegner und Musik gezielt inszenieren

- **Bild.** Für jede geplante Szene eine Vorschau, einen klar erkennbaren Wechsel und ein sichtbares Ende gestalten. In der Blumenwiese könnte beim Aktivieren ein farbiger Bogen hinter den begehbaren Kronen erscheinen. Im Spiel prüfen, ob die Landekanten auch vor dem hellsten Hintergrund lesbar sind.
- **Gegner.** Im ersten Durchgang einer neuen Idee Platz zum Beobachten lassen. Erst bei der Wiederholung einen bekannten Gegner einsetzen, etwa einen Flügelgegner neben der zweiten Waldlichtung. Seine Flugbahn muss vor dem Absprung erkennbar sein.
- **Musik.** Die Wiesenblüten antworten bereits auf die tatsächliche Landung. In der Maschinenhalle steuert die Spielzeit Warnlicht, Hub, Schlag und Landefläche. Getrennt mit Ton, ohne Ton und nach einer Pause prüfen.

## 4. Abnahme und weiterer Ausbau

1. Jeden neuen Abschnitt als kleine und große Figur ohne Sprint durchspielen. Abzweig auslassen, mittendrin abstürzen, vom Checkpoint starten und anschließend die Fahne erreichen.
2. Die Plattformfolge jedes Hauptwegs im Solver ohne die neuen Effekte prüfen. Bestehende Zielbedingungen im Spiel gesondert abnehmen, etwa die 25 Münzen in 1-5 und den Boss in 15-6. Für neue Landungen, Wiederholungen, Punkte und Szenenwechsel Laufzeittests ergänzen. Ein Browserdurchlauf mit Tastatur gehört vor die Freigabe.
3. Nach dem Spielen drei Fragen beantworten lassen. „Was hat sich verändert?“ „Woran hast du den nächsten Sprung erkannt?“ „Was konntest du nach einem Fehlversuch tun?“ Die Antworten bestimmen die nächste Überarbeitung.
4. Die generische Plattformverwandlung schließt die einzelnen Szenenideen der Tabellen nicht ab. Für jedes Level getrennt festhalten, ob die beschriebene Szene implementiert, technisch geprüft und im Browser gespielt wurde. Eine Welt ist abgeschlossen, wenn alle sechs Einträge diese drei Schritte durchlaufen haben.
