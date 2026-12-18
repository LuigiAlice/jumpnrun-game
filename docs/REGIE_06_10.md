# Welten 6 bis 10 · Vom Waldboden zum Kraterrand

[Gesamtplan](LEVEL_REGIE.md)

## Stand im Spiel

Für 24 Level sind einzelne Bodenabschnitte mit eigenen Höhenfolgen eingebaut. Die sechs früheren Hauptweg-Rewrites bleiben bestehen. An den Kontaktstrecken ergänzen Wald-, Dorf-, Strand-, Fabrik- und Vulkanmotive die begehbaren Zusatzwege. In 6-1 trägt die gerollte Eichel, in 6-5 reagiert der hohle Stamm auf einen bewegten Panzer, in 6-6 warnt Laub vor dem fallenden Ast.

In 8-3 fällt eine Kokosnuss ins Wasser und wird zur Landung. In 9-4 fahren Korb und Gegengewicht gegenläufig. In 10-2 lassen sich zwei Flöße über der Lava wechseln. In 8-6 folgen begehbare Bojen der steigenden Wasseroberfläche. Die folgenden Tabellen bleiben der Maßstab für die weitere Spielabnahme. Die technischen Prüfungen decken Geometrie, Kontaktreaktionen und ausgewählte Browserabläufe ab. Durchgehende Spielproben aller sechs Level je Welt stehen aus.

In 8-1 führt die Perle nach dem Eintauchen zu einem Ring aus sechs sammelbaren Münzen. Eine Stufe ermöglicht die Rückkehr zum Ufer. In 9-1 folgt das Paket den Bändern und fährt über eine obere Schiene zurück. Das Etikett über der Rampe ist erreichbar und bringt einmalig Punkte.

## Zusätzliche Spielreaktionen

`WorldScenes0610` ergänzt die bestehenden Spezialmechaniken und Kontaktstrecken um optionale Folgen aus echten Landungen, Sprüngen, kurzen Pausen und Rückwegen. Ein kleines Motiv wandert zur nächsten Station. Die Antwort klingt beim jeweiligen Schritt und gibt am Ende einmalig Punkte. Die normalen Wege und ihre Kollisionen bleiben erhalten. Die Reaktionen verwenden Spielzeit.

| Welt | Freiwillige Folge je Level |
|---|---|
| Wald | 6-1 Eichel als Zwischenhalt und zwei Astlandungen · 6-2 auf dem Ast warten und zum nächsten Tritt springen · 6-3 durch die Spalte springen und zur ersten Krone zurückkehren · 6-4 am hohen Samen wenden · 6-5 auf der ersten Höhe die Käfer beobachten · 6-6 auf dem Stamm die Astpause nutzen |
| Dorf | 7-1 zwei Brunnensteine und Balkon · 7-2 beide Höfe und Markisen · 7-3 Schauglas von unten anstoßen und aufsteigen · 7-4 beide Rauchringe im Sprung kreuzen · 7-5 dem Karrenweg folgen und zurückkehren · 7-6 im Windschatten warten und über die Dächer springen |
| Strand | 8-1 Perle bis zum Münzring verfolgen · 8-2 Muscheln beider Buchten berühren · 8-3 auf der Kokosnuss zwischenlanden · 8-4 beide Vogelnischen erreichen · 8-5 die Krabbenlücke im Sprung queren · 8-6 über die steigenden Bojen wechseln |
| Fabrik | 9-1 Paketstapel und Etikett erreichen · 9-2 Stempel und drei Kolben nutzen · 9-3 über die Dampfpfeifen springen · 9-4 zwischen Korb, Balkon und Gegengewicht wechseln · 9-5 die Drehbühne hin und zurück queren · 9-6 auf der Wartungsinsel pausieren und weitersteigen |
| Vulkan | 10-1 die Kühlplatte über die Münzbucht zurück nutzen · 10-2 zwischen den Flößen auf die feste Stufe wechseln · 10-3 über die Röhrenmündungen springen · 10-4 die fünf Ringe anschlagen · 10-5 vom Pfeiler über die Aschestrecke springen · 10-6 die aufleuchtenden Fugen bis zum oberen Rand verfolgen |

Die Kontaktregeln und einmaligen Belohnungen prüft `tests/WorldScenes0610.test.ts` mit simulierten Körperkontakten. Die bestehenden Tests der beweglichen Landungen und Kontaktstrecken bleiben maßgeblich. Eine vollständige Spielprobe aller Wege ist davon getrennt zu bewerten.

Designvorschläge für L31–60. Die [geplanten Spielszenen und ihre Spielproben](WONDER_WELTEN_06_10.md) liefern die Motive. Hier geht es darum, was die Figur auf den festen Wegen tut, selbst wenn man jede Abkürzung auslässt. Münzziele bleiben allein auf diesen Wegen mit Reserve erreichbar.

## Welt 6 · Wald

Eine Eichel zeigt, wie tief der Wald ist. Erst erkundet man seine Stockwerke in Ruhe. Am Schluss entscheidet man im fallenden Laub, wann man den Schutz eines Stamms verlässt.

| Level | Hauptweg und Wendung | Bild und Klang | Freiwillige Entdeckung |
|---|---|---|---|
| 6-1 | Neben der Eichel in eine breite Senke laufen. In der zweiten Senke über die Wurzelkämme springen und die Eichel überholen. | Morgentau spritzt an den Füßen auf. Das Rollen endet mit einem hohlen Klopflaut. | Von der Mulde über die Eichel zur Astgabel und per Liane ins Versteck. |
| 6-2 | Oben weite Bögen zwischen Kronen springen, unten unter Ästen kurze Hüpfer setzen. Hinter dem Vorhang erlaubt ein schräg gestufter Stamm den Wechsel in beide Richtungen. | Oben streift Licht das Laub, unten antwortet ein Specht auf die Landungen. | Auf halber Stammhöhe links in ein verlassenes Vogelnest springen. |
| 6-3 | Unter dem ersten Wurzeldach flach springen. In der nächsten Lichtung mitten im Lauf zu einem hohen Sprung wechseln, um die nächste Kammer zu betreten. | Leuchtkäfer ziehen durch Wurzelspalten. In den Kammern klingen Schritte dumpf. | Über der ersten Kammer dem Schwarm bis zu einer Honigwabe folgen. |
| 6-4 | Von einer mächtigen Krone stufenweise absteigen. Beim zweiten Samen schon im Fall nach innen lenken, um auf einem breiten Seitenast zu landen. | Zwei geflügelte Samen drehen sich mit verschieden hohem Sirren. | Der langsame Samen weist zu einem tiefen Münznest mit Rücktreppe. |
| 6-5 | Erst über einen einzelnen Käfer springen. In der zweiten Arena auf dem Baumstumpf zwischen zwei gegenläufigen Patrouillen landen und die Seite wechseln. | Pilzkappen zittern im Takt der Käferschritte. | Einen Panzer in den hohlen Stamm rollen lassen und herabpurzelnde Eicheln einsammeln. |
| 6-6 | Zwischen Astschauern queren. Erst liegen Münzen vor dem Laufstück, später dahinter. Für die 40 Münzen vor dem letzten Stamm einen geschützten Rückweg anbieten. | Rostrotes Laub rieselt vor dem Ast. Unter den Stammkappen verstummt das Prasseln. | In der letzten Pause über die Rückseite des Stamms zur Aussicht aufs Dorf steigen. |

## Welt 7 · Dorf

Der Glockenturm bleibt vom Brunnen bis zu den Dächern sichtbar. Unter der Straße verrät das gedämpfte Läuten seine Nähe. Beim Finale läuft man auf Höhe der Glocke.

| Level | Hauptweg und Wendung | Bild und Klang | Freiwillige Entdeckung |
|---|---|---|---|
| 7-1 | Quer über den Platz laufen, dann über versetzte Marktstufen zum Torbogen steigen. Der tragende Ziegel bei (2400, 650) bleibt fest. | Die Wasserbögen des Brunnens spiegeln das helle Läuten. | Über drei Brunnensteine zum Blumenbalkon und zur Liane springen. |
| 7-2 | Vom ersten Dach in den Hof springen und zur Gegenseite aufsteigen. Im zweiten Hof gleich auf dem mittleren Sims abbremsen, um Höhe zu behalten. | Ockerfarbene Fassaden rahmen blau gestreifte Markisen, die hörbar aufschnappen. | Vom Hofboden über beide Markisen in die offene Dachstube steigen. |
| 7-3 | Im Kanal abwärts von Beckenrand zu Beckenrand wechseln. Unter dem Platz dreht der Weg um und führt über einen höher gelegenen Überlauf zurück ans Licht. | Im Schauglas wandert eine Blase dem gedämpften Glockenschlag entgegen. | Das Glas anstoßen und durch den Seitendeckel direkt zum Platz aufsteigen. |
| 7-4 | Zwischen den Kaminen erst niedrig unter einem Vorsprung hindurchspringen, dann hoch auf den Sims. Am letzten Kamin kehrt sich die Reihenfolge um. | Rauchkringel zeichnen die Bögen. Jeder Schlot pfeift in einer anderen Tonhöhe. | Drei Ringe in Folge treffen und einen Rußvogel aus dem letzten Schlot locken. |
| 7-5 | An der Kreuzung hinter der Patrouille einscheren. Im zweiten Block der Gruppe auf einer erhöhten Standreihe entgegenlaufen und hinter ihr abspringen. | Die Vordächer werfen gestreifte Schatten. Wagenräder rattern über Kopfsteinpflaster. | Hinter dem Karren bis zur geöffneten Backstube laufen. |
| 7-6 | Im Windschatten über kurze Dachstufen steigen. Am First zwischen sofortigem Abstieg aufs breite Folgedach und einem weiten Sprung mit Rückenwind wählen. | Gespannte Wäscheleinen kündigen jede Böe an. Am Turm schwingt die Glocke ins Bild. | Mit der Böe zum Glockenbalkon segeln und die Küste entdecken. |

## Welt 8 · Strand

Der erste Steg bietet einen trockenen Blick auf das Wasser. Nach Buchten und Klippen erkennt man dasselbe Wasser im Finale als Aufzug wieder.

| Level | Hauptweg und Wendung | Bild und Klang | Freiwillige Entdeckung |
|---|---|---|---|
| 8-1 | Vom Steg auf breite Auftauchsteine hinuntersteigen. Auf der Rückseite der Düne über die Köpfe der Pfähle zurück auf Steghöhe springen. | Eine Perle glänzt durch türkisfarbenes Wasser. Muscheln schließen sich mit einem Klick. | Der Perle unter den Steg folgen und am roten Münzring auftauchen. |
| 8-2 | Die erste Bucht unten durchqueren oder oben abkürzen. In der zweiten Bucht führt der untere Bogen direkt hinauf, oben muss man auf schmalen Felsen landen. | Die Gischt zieht sich von der Muschelspur zurück. Jede Muschel ergänzt einen Ton. | Aus beiden Buchten die ganze Muschelfolge mitnehmen. |
| 8-3 | Von Insel zu Insel springen. Auf der letzten Insel unter einer gebogenen Palme kurz abspringen und erst hinter dem Stamm den vollen Bogen nutzen. | Kokosnüsse platschen ins Wasser und werfen breite helle Ringe. | Von einer wippenden Nuss zur Sandbank hinter dem Palmenhain wechseln. |
| 8-4 | Im Zickzack aufsteigen. Über dem Nest entlang eines waagerechten Felsbands weit nach außen laufen, bevor die letzte Treppe nach innen führt. | Weiße Vögel zeichnen die Klippe nach. Die Brandung wird mit der Höhe leiser. | Am äußeren Ende des Felsbands in eine von unten sichtbare Grotte absteigen. |
| 8-5 | An der Krabbenzange drüberspringen oder durchtauchen. Beide Wege münden in einen beidseitig begehbaren Sammelrundweg für 35 Münzen und die Zeit bis zur Öffnung nach 45 Sekunden. | Scheren klappern vor der Engstelle. Eine Sonnenuhr am Riff zeigt die Restzeit. | Wer früh ankommt, kann der Krabbe über die Rückseite des Riffs zu einem Schatz folgen. |
| 8-6 | Am Ufer über Steinstufen aufsteigen. An der Mole früh auf den unteren Anleger springen oder sich mit der Flut bis zum oberen Anleger tragen lassen. | Bojen schlagen nacheinander an die Pfähle. Am Horizont gehen Fabriklichter an. | Die erste Bonusfahne auslassen und über die Bojen zur höher bewerteten zweiten Bonusfahne wechseln. |

## Welt 9 · Fabrik

Man begleitet ein Paket vom ersten Band bis zur Verladung. Erst läuft man neben ihm, dann kreuzt man seinen Weg auf mehreren Etagen. Zum Schluss muss man es vorbeilassen.

| Level | Hauptweg und Wendung | Bild und Klang | Freiwillige Entdeckung |
|---|---|---|---|
| 9-1 | Neben dem Paket die Rampe hochlaufen. Beim zweiten Band vor dessen Ende auf einen festen Absatz springen, während das Paket unten weiterfährt. | Ein roter Faden kennzeichnet das Paket. Beim Übergang zwischen Bändern poltert es zweimal. | Vom Paketstapel oberhalb der sicheren Bodenroute am rotierenden Feuerarm vorbei zum Etikett springen. |
| 9-2 | Auf drei Etagen hin, zurück und wieder vorwärts laufen. Am zweiten Wendepunkt den nächsten Absatz bereits aus der Gegenrichtung anvisieren. | Das rote Paket fährt hinter Drahtglas vorbei. Drei Kolben blinken und schlagen im selben Takt. | Alle drei Kolben in einer Folge überqueren. Der feste Umgang fängt Fehlversuche auf. |
| 9-3 | Unter der Rohrgalerie laufen, an der Wartungstreppe aufsteigen und die zuvor von unten gesehenen Mündungen einzeln überqueren. | Messingpfeifen heben sich nach dem Zischen. Die Rohrränder bleiben frei von Dampf. | Von der oberen Galerie auf den tiefen Fangsteg zurückfallen und ein Ventil zum Pfeifen bringen. |
| 9-4 | An drei Schächten die festen Treppen wechseln. Der mittlere Schacht hat zwei Ausgänge auf verschiedener Höhe, die sich am Zwischenbalkon treffen. | Das Gegengewicht verschwindet im blauen Dunst. Ketten rasseln beim Kreuzen der Kabinen. | Mit dem Korb bis zur Dachluke fahren und den Paketweg von oben sehen. |
| 9-5 | Beim Wenden des Roboters zwischen zwei gestaffelten Laufbahnen wechseln. Auf beiden Etagen führen Münzschleifen zu den Zielen mit 24 Münzen und 40 Sekunden Mindestzeit. | Bodenspuren zeigen die Wendepunkte. Ein Relais klickt beim Öffnen der Ziele. | Über die Wartungsbrücke zur zweiten Fahne gelangen. |
| 9-6 | Vom schnellen Band auf der festen Insel stoppen. Nach der Last auf dem Gegenband zurücklaufen, dann über feste Stufen zur Verladung aufsteigen. | Ein rechteckiger Schatten kündigt die Last an. Die Presse stempelt das rote Paket. | Der leeren Bandlücke bis zur Versandrutsche folgen und das Paket abfahren sehen. |

## Welt 10 · Vulkan

Die höhere Schwerkraft wird zuerst auf sicherem Basalt spürbar. Nach dem stillen Abstieg in den Krater führt das Finale über vertraute kurze Stufen wieder ans Tageslicht.

| Level | Hauptweg und Wendung | Bild und Klang | Freiwillige Entdeckung |
|---|---|---|---|
| 10-1 | Auf dem Ufer zwei kurze Stufen erproben, dann dieselben Höhen über Lava wiedererkennen. Nach dem Feuerarm führt der feste Rettungsweg zurück auf den Steg. | Erkalteter Stein wird kantig und dunkel. Die letzten Funken knistern aus. | Über die erkaltete Platte in die Münzbucht springen. |
| 10-2 | Auf der tiefen Basaltspur den See queren. Hinter der Ruheinsel zuerst aufsteigen und dann von Block zu Block abwärts springen. | Die Flöße ziehen glühende Spuren. An ihrer Kreuzung knirscht Gestein. | Beim Kreuzen das Floß wechseln und die Münzinsel erreichen. |
| 10-3 | Bei der ersten Röhre vor der Mündung warten. Im Doppelbogen nach dem ersten Sprung in der Mittelnische stoppen und den zweiten Ausstoß vorbeilassen. | Glut wandert über schwarze Rohrbögen. Ein Blubbern kündigt die Pflanze an. | Von der Mittelnische über seitliche Stufen in eine Kristallkammer steigen. |
| 10-4 | Zweimal zwischen tiefem Fall und kleinen Stufen wählen. Auf der stillen Talsohle erstmals wieder nach oben blicken und über eine kurze Gegentreppe hinaussteigen. | Die Felsringe klingen abwärts immer tiefer. Unten spiegelt sich der Himmel im Obsidian. | Auf dem Stufenweg jeden Ring anschlagen und die vollständige Tonfolge hören. |
| 10-5 | Hinter der ersten Welle bis zum Pfeiler laufen. Die zweite Welle auf versetzten Bänken überholen. Am Fuß beider Bänke fehlende Münzen für das 30er-Tor nachholen. | Aschestreifen ziehen hinter den Gegnern vorbei. Unter dem Pfeiler klingt nur der Bass. | Von der oberen Bank auf den Pfeiler zurückspringen und eine versteinerte Blüte freilegen. |
| 10-6 | Vor der steigenden Lava zwischen enger Innentreppe und breiten Außenstufen wählen. Am Checkpoint wechseln beide die Seite. Zum Schluss auf einem breiten Grat auslaufen. | Leuchtende Fugen steigen mit der Lava. Beim Austritt aus dem Krater weicht das Grollen dem Wind. | Über der letzten Gefahrenzone auf einen Aussichtsfels steigen und den Krater aus 10-4 von oben sehen. |
