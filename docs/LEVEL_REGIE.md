# 90 Level, 90 kleine Abenteuer

**Designvorschlag · 17. Dezember 2026** · [Levelplan](LEVEL_PLAN.md) · [Bereits eingebaute Szenen](WONDER_SPIELPLAN.md)

Wer nach einem Level erzählt „Ich bin durch die Wolken gefallen und habe den Wald entdeckt“, hat eine Geschichte aus dem eigenen Spiel mitgenommen. Das ist der Maßstab für diese Überarbeitung. Die Inspiration aus Super Mario liegt im leicht verständlichen Einstieg, im Vergnügen an der Bewegung und in der überraschenden zweiten Verwendung einer vertrauten Idee. Die Reise, Figuren, Bilder und Musik entwickeln wir aus unserer eigenen Bilderbuchwelt.

| Kapitel | Entwicklung | Ein Moment zum Ausprobieren |
|---|---|---|
| [1–5 · Wiese bis Wolken](REGIE_01_05.md) | Sprunghöhe, Blickrichtung und Landung selbst bestimmen | In 5-6 absichtlich die Wolke unter den Füßen zerbrechen lassen. |
| [6–10 · Wald bis Vulkan](REGIE_06_10.md) | Zwischen Wegen wechseln, einen Rhythmus erkennen und unter Zeitdruck anwenden | In 6-2 mitten im Baum vom Bodenweg in die Krone wechseln. |
| [11–15 · Spukvilla bis Burg](REGIE_11_15.md) | Gegner lenken, Räume wiedererkennen und bekannte Bewegungen kombinieren | In 11-5 die Verfolger in den Orchestergraben locken und über die Bühne entkommen. |

Jede Tabellenzeile beschreibt den angestrebten Hauptweg, die Inszenierung und einen freiwilligen Fund. Für Namen, bisherige Szenen und die zugehörigen Einzeltests jeweils den verlinkten Szenenplan hinzunehmen. Die Entwürfe sind keine Meldung über fertig gebaute oder abgenommene Level.

## Wo der Umbau am meisten bringt

Der [Datencheck](../scripts/audit-level-variety.ts) auf dem aktuellen Levelbestand ergibt 34 Strecken ab 12.000 Pixel Breite. In 13 von 15 Welten gehört das Finale zu den zwei längsten Strecken. In 12 Welten hat das fünfte Level die meisten Gegner, Gleichstände mitgezählt. 72 Level enthalten bewegliche Plattformen, 71 Federn und 63 Stacheln. Diese Zahlen zeigen, wo wir nach Wiederholungen suchen sollten. Spielzeit und Spielspaß müssen wir beobachten.

- **Zuerst die Strecke ohne Extras spielen.** Alle 90 Level haben reaktive Kulissen, 80 eine zusätzliche Kontaktstrecke. Beim ersten Durchlauf alle freiwilligen Wege auslassen. Wo zweimal dieselbe Folge aus Lücke, Patrouille und Münzbogen bleibt, den schwächeren Abschnitt streichen oder seine Aufgabe ändern.
- **Die 18 [bereits umgebauten Hauptwege](GAMEDESIGN.md#levelvielfalt--18-neue-hauptwege) als Ausgangspunkt nutzen.** Bei 5-4 etwa die vier Turmkehren erhalten und zuerst Sicht, Fallhöhe und Pausen prüfen. Bei den übrigen 72 jeweils entscheiden, ob ein einzelner Umbau reicht oder der ganze Weg eine neue Form braucht. Die Einführung in 1-1 und 1-2, die Gegnerbesetzung in 2-5 und die freie Bossarena in 15-6 erhalten.
- **Den fünften Platz und das Finale voneinander lösen.** In 4-5 ist der stille Grat eine Atempause vor den Eiszapfen. In 11-5 wird die Gegnergruppe selbst zum Werkzeug. In 1-6 reicht nach der überraschenden Windumkehr ein kurzer Auslauf. In 10-6 darf die steigende Lava dagegen länger Druck aufbauen.
- **Wiederkehrende Ideen verwandeln.** In 3-6 hilft die Flut beim Aufstieg, in 8-6 bestimmt die Ausstiegshöhe die erreichbare Fahne, in 10-6 zwingt die Lava zum Aufbruch. Die ersten beiden Oberflächen tragen, die dritte tötet. Bereits vom sicheren Start aus müssen Schaumkronen und glühende Fugen diesen Unterschied zeigen.

## Drei Spielproben vor dem großen Umbau

Die drei Abschnitte aus dem [Szenenplan](WONDER_SPIELPLAN.md) sind bereits angelegt. Erst den aktuellen Stand spielen und aufnehmen. Dann jeweils nur die beschriebene Änderung als einfache Teststrecke bauen und beide Fassungen vergleichen.

| Probe | Was ändern wir zuerst? | Woran erkennen wir eine Verbesserung? |
|---|---|---|
| 1-1 · Neugier | An der Wegvereinigung hohes Gras teilen, den Hintergrund hinter der Knospe beruhigen. Erst bei Kontakt öffnet sich die erste Krone. | Neue Spieler entdecken den Abzweig ohne Text. Nach einem absichtlich verfehlten zweiten Sprung laufen sie unten weiter. Bleibt die Knospe unbemerkt, zuerst die Blickachse verschieben. |
| 6-2 · Entscheidung | Vor der Gabel gleichzeitig eine hohe Landung und den niedrigen Durchlass zeigen. In der Mitte über einen gestuften Stamm einen Spurwechsel erlauben. | Oben werden lange Sprünge, unten kurze Hüpfer gebraucht. Wer herunterfällt, kann später wieder aufsteigen. Werden beide Wege gleich gespielt, zuerst die Decken und Abstände ändern. |
| 9-2 · Rhythmus | Vom sicheren Umgang eine ganze Kolbenfolge zeigen. Die Lampen kündigen den Hub an, ein Schlag markiert die tragende Position. Das rote Paket zeigt hinter Glas schon den nächsten Stock. | Die Folge gelingt auch stumm und nach einer Pause. Bei Fehlsprüngen prüfen, ob Licht, Kollision und Klang denselben Bewegungszustand melden. Der feste Weg bleibt offen. |

## So bekommt jede Welt ein eigenes Gesicht

**Ein Bild pro Abschnitt.** Für Einstieg, Wendung und Ziel je ein Standbild im Spielformat 1200 × 800 entwerfen. Ein großes Motiv lenkt den Blick, etwa die Windmühle, die Fächerkoralle oder das rote Paket. Dasselbe Motiv aus anderer Höhe oder Nähe wiederzeigen. Vor der Fahne einen Blick auf die nächste Welt freigeben. Die Fabriklichter am Strand bereiten so den Wechsel vom Plätschern zum Maschinentakt vor.

**Lesbare Tiefe.** Die sieben vorhandenen Hintergrundebenen nutzen. Ferne Formen heller und ruhiger halten, tragende Oberkanten mit klarer Kontur und Materialstruktur zeichnen. Vordergrundlaub vor Landungen zurücknehmen. Im entsättigten Standbild müssen Figur, Gefahr und nächster sicherer Tritt sofort auseinanderzuhalten sein. Bei schnellen Kamerafahrten die bewegte Dekoration rund um die Landung reduzieren.

**Klang mit einer Aufgabe.** Aus den 15 vorhandenen Musikthemen pro Welt eine kurze Antwort für gelungene Aktionen ableiten. Vor einer Gefahr Platz im Arrangement lassen. Bei einer ganzen Münzreihe den Abschluss betonen, damit die Melodie hörbar bleibt. Das vierstufige Blütenmotiv aus 1-1 kehrt nach dem letzten Bosstreffer im Morgenlicht wieder. Das Tor lässt sich sofort durchqueren.

**Ein Grund zum Wiederkommen.** Den Fund schon beim ersten Besuch andeuten, etwa durch den sichtbaren Schlüssel hinter dem Eis. Abwechselnd mit einer Aussicht, einer schnelleren Linie, einer kleinen Reaktion oder einem vorhandenen Bonus belohnen. Keine neue Sammelpflicht. Für die bestehenden 16 Münztore ausreichende reguläre Münzen und Rückwege einplanen. In 8-5 und 9-5 die verbleibende Zeit mit einem freiwilligen Rundweg füllen.

## Reihenfolge und Freigabe

| Etappe | Umfang | Entscheidung am Ende |
|---|---|---|
| A · Vergleichen | 1-1, 6-2, 9-2 · 3 Level | Welche Änderungen helfen auch ohne Erklärung und Ton? Nur diese auf weitere Strecken übertragen. |
| B · Einstieg | Rest der Welten 1–5 · 29 Level | Die ersten fünf Welten in Folge spielen. Besonders 2-5 gegen 3-5 und 2-6 gegen 4-6 vergleichen. Bei gleicher Lösung die zweite Begegnung umbauen. |
| C · Routen und Tempo | Rest der Welten 6–10 · 28 Level | Wechsel zwischen Kronen, Höfen und Buchten prüfen. Wartezeiten an Toren und Stellen ohne sichtbaren Ausweg beheben. |
| D · Finale | Welten 11–15 · 30 Level | Rückwege, geringe Schwerkraft und die letzten beiden Burghöfe prüfen. Boss mit verlorenem Feuerbonus und erneutem Start spielen. |

Pro Welt zuerst die sechs Hauptwege mit schlichten Flächen testen. Erst danach Gegner, freiwillige Funde, endgültige Bilder und Ton ergänzen. Neue Mechaniken wie gezielt ausgelöste Eiszapfen vorab isoliert erproben. Ein rein zeitgesteuerter Fall braucht eine andere Vorwarnung als eine durch Betreten ausgelöste Falle.

**Für jedes Level vor der Freigabe**

1. Ohne Einweisung spielen lassen. Ersten Halt, übersehene Landung, Todesursache und freiwilligen Umweg festhalten. Danach fragen „Was würdest du beim zweiten Mal anders machen?“ und „Welches Bild ist dir geblieben?“ Zwei benachbarte Level mit derselben Antwort gemeinsam überarbeiten.
2. Klein und groß ohne Sprint, mit und ohne Ton sowie ab jedem Checkpoint spielen. An der Wendung einmal bewusst scheitern. Die nächste sichere Aktion oder der Grund für den Fehler muss erkennbar sein. Dann einen schnellen zweiten Lauf ohne erzwungene Kamerapausen prüfen.
3. [Anforderungen](REQUIREMENTS.md) einschließlich R-087 erhalten. Hauptfahne über dauerhaft tragende Flächen, keine Pflichtfeder, keine automatische Reparatur, sichere Rückwege und 56 px Freiraum unter Frageblöcken. Münzen, Zeit, Bonusfahnen und Boss separat im Spiel prüfen.
4. Bei Umsetzung Leveldaten und Tests gemeinsam ändern. Neue Bewegungen über Spielzeit steuern, bei Neustart Effekte und Kollisionen freigeben. Mit `npm test`, `npm run build` und `npm run e2e:test` prüfen. Die technische Prüfung und die Spielprobe getrennt dokumentieren.

Protokoll je Durchgang im jeweiligen Kapitel ergänzen, sobald gespielt wurde.

| Level und Version | Beobachtung beim ersten Lauf | Zweiter Versuch und Fund | Änderung | Technik geprüft | Im Browser gespielt |
|---|---|---|---|---|---|
| 1-1 · Pilot | Die Knospe stand vor gleichfarbigen Blüten. | Die dritte Krone bringt einmalig 500 Punkte. | Lichtschein, geteiltes Gras und freier Boden | Unit-Tests | Blütentreppe per Tastatur |
| 6-2 · Pilot | Die massive Krone versperrte den direkten Aufstieg. | Links vom ersten Tritt liegt ein Nest. | Gestufter Stamm mit durchlässiger Krone und Specht | Sprungbahnen für beide Größen | Drei Sprünge vom Boden auf die Krone |
| 9-2 · Pilot | Beim zweiten Sprung unter der Metalldecke fiel die Figur auf den Umgang zurück. | Nach dem Umbau gelangen alle drei Sprünge. | Durchlässiges Gitter, freier Warteplatz, Lampen und Paket | Takt und Landeflächen | Ganze Folge ab dem zweiten Taktzyklus |

Die Browserproben starten direkt am jeweiligen Abschnitt und verwenden danach die Tastatur. Durchgehende Spielproben mit neuen Spielern und die Beurteilung des Klangs bleiben offen.
