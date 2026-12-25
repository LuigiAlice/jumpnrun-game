# Milli und das Zauberkörbchen

## Steuerung

| Eingabe | Aktion |
|---|---|
| ← / → | Laufen |
| Shift | Während der Bewegung sprinten |
| ↑ / Z | Springen oder schwimmen. Kurzes Drücken verkürzt den Sprung. |
| ↑ / ↓ an der Ranke | Aufsteigen oder absteigen. Mit Z abspringen. |
| ↓ auf einem offenen Stamm | Hineinsteigen |
| X / Leertaste | Mit dem Zauberstab Sternenstaub verschießen |
| R | Ohne Lebensverlust vom Kontrollpunkt oder Levelanfang neu starten |
| N | Ohne Abschlussbonus oder Fortschritt überspringen. In 15-6 zur Levelwahl zurückkehren. |
| Esc | Außerhalb des Vollbilds zuerst Raum oder Verwandlung verlassen, sonst zur Titelansicht zurückkehren |
| Pfeile im Titelmenü | ← → wählen das Level, ↑ ↓ die Welt. Eingabe startet die Auswahl. |
| R nach einer Niederlage | Dasselbe Level mit drei Leben und null Punkten erneut spielen |

Auf Touchgeräten liegen die Bewegungstasten links und Sprung und Feuer rechts. Ein Tipp auf Sprint schaltet das höhere Tempo um. Die Tasten für Stämme und Ranken erscheinen bei Bedarf.

An markierten Bonuszugängen öffnet ↓ den Raum. Mit ↓ am Ausgang kehrt Milli zurück. Auf Touchgeräten erscheint eine Kontexttaste. „Zurück“ schließt den aktiven Raum. Der reguläre Hauptweg bleibt frei.

Ein Klick oder Tipp auf „Tagebuch öffnen“ zeigt die gewählte Welt. Am Desktop geht das auch mit T. Wer einen Eintrag auswählt, kann das Level anschließend im Menü starten. Beim Schließen mit der Schaltfläche oder Esc bleibt die bisherige Auswahl erhalten.

Klicke oder tippe im Hauptmenü neben dem Tagebuch auf „Zaubergarten öffnen“. Am Desktop öffnet auch G die Übersicht der 15 Welten. Der erste Abschluss zeigt das neue Gartenstück neben der Zielvorschau. Auf dem grünen Knopf erscheint das zuletzt erspielte Motiv. Tippen oder Auswählen zeigt die Aktion und bietet den Start des Levels an. Eine verdiente Federkappe lässt sich dort an- und ablegen.

## Pilze und Schatztruhen

Ein Pilz bringt 100 Punkte. Das Körbchen zeigt fünf Füllstufen und beginnt nach 25 Funden von vorn. Ein Goldpilz gibt zusätzlich ein Leben. Nach einem Neustart oder Tod liegt an seiner Stelle ein normaler Pilz.

Milli öffnet eine Schatztruhe durch einen Sprung von unten. Die internen Namen stammen aus den Leveldaten.

| Inhalt im Code | Wirkung im Spiel |
|---|---|
| `coin` | Ein Pilz für das Körbchen |
| `mushroom` | Eine Erdbeere lässt die kleine Milli wachsen |
| `flower` | Ein Zauberstab ermöglicht Schüsse mit Sternenstaub |
| `star` | Ein goldener Schmetterling schützt vorübergehend und besiegt normale Gegner bei Berührung |
| `oneup` | Ein zusätzliches Leben |

## Gegner und Ziel

Milli kann auf Wichtel springen. Bei Schnecken bleibt ein Panzer zurück, den sie seitlich anstoßen kann. Igel sind durch ihre Stacheln geschützt. Spechte bleiben im Stamm, wenn Milli zu nahe steht.

Milli startet mit drei Leben. Ein Tod kostet ein Leben. Solange Leben übrig sind, geht es am aktivierten Kontrollpunkt oder am Levelanfang weiter.

Im letzten Level braucht der Dachs drei Treffer mit Sternenstaub. Verliert Milli die Zauberkraft, stehen verbrauchte Zauberstabtruhen nach sechs Spielsekunden wieder bereit. Nach dem Sieg führt das Ziel zum Abschlussbildschirm.

## Bewegung und Wege

Milli läuft mit 300 px/s und sprintet mit 400 px/s. Shift wirkt auch, wenn die Taste bereits vor dem Levelstart gehalten wurde. Goldene Spuren zeigen den Sprint während der Bewegung an. Die Standardschwerkraft beträgt 2000 px/s². Die [Physikkonfiguration](../../src/config.ts) legt abweichende Werte für einzelne Biome fest. Die Wegprüfung geht vom normalen Lauftempo aus.

Die [Release-Übersicht](SPEC.md) ordnet die Level den Welten zu. Das [Game Design](../GAMEDESIGN.md) enthält die Detailregeln für Gegner, Sprünge, Hindernisse und Punkte.
