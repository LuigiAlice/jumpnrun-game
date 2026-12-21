# Regie für die Welten 11 bis 15

[Gesamtplan](LEVEL_REGIE.md)

## Stand im Spiel

Für 22 Level sind lokale Bodenprofile eingebaut. Die vollständigen Hauptweg-Rewrites in 11-2, 12-2, 12-4, 13-2, 14-2, 15-2 und 15-3 bleiben erhalten. Die Bossarena in 15-6 bleibt unverändert.

`LateDirection1112`, `LateDirection1314` und `LateDirection15` ergänzen sichtbare Reaktionen auf Landungen, Gegner, Wind und Schlüssel. In 12-5 warnt der Stempel vor dem Fall. In 15-4 antwortet die Glocke auf Landungen, in 15-5 zeigt die Anzeige den Stand des Münztores. Die Tabellen beschreiben weiterhin weiterführende Spielhandlungen. Durchgehende Spielproben und die Abstimmung aller Bilder mit den geplanten Aufgaben stehen aus.

In 12-3 rollt die Sandsteintrommel über den Boden, rastet ein und trägt zur seitlichen Stufe.

Die [Szenen und Spielproben](WONDER_WELTEN_11_15.md) bleiben die Grundlage. Die Tabellen beschreiben, wie sich die Wege spielen sollen. Bei den bereits umgebauten Leveln 11-2, 12-2, 12-4, 13-2, 14-2, 15-2 und 15-3 zuerst die vorhandene Geometrie spielen und gezielt nachschärfen. Alle Münzziele müssen auch ohne die freiwilligen Funde erreichbar bleiben.

## Ergänzende Fundstellen

`WorldScenes1115` ergänzt in L61–89 eine freiwillige Interaktion auf festem Boden. Markierungen reagieren auf echte Landungen, Sprünge, eine Kehrtwende, einen kurzen Halt oder einen Zeitlauf. Die abgeschlossene Folge entfaltet eine einseitig begehbare Stufe. Erst die Landung auf der Stufe sammelt den Punktefund. Die Hauptwege, Münzanforderungen und vorhandenen Szenen bleiben erhalten. L90 nutzt die bestehende Bossarena und das Wappen.

| Level | Motiv | Handlung |
|---|---|---|
| 11-1 | Uhr | Durch beide erhöhten Marken springen |
| 11-2 | Spiegel | Die erste Marke erreichen, wenden und zurückkehren |
| 11-3 | Tanzschuhe | Auf drei Bodenmarken springen und landen |
| 11-4 | Schlüssel | Beide erhöhten Schattenmarken durchspringen |
| 11-5 | Chormaske | Auf den drei markierten Trommeln nacheinander landen |
| 11-6 | Gewölbe | Nach der ersten Marke rechtzeitig die zweite erreichen |
| 12-1 | Fossil | Drei Rippenmarken durch Landungen anspielen |
| 12-2 | Sonnenrad | Das wandernde Licht und die zweite Luftmarke treffen |
| 12-3 | Trommel | Die zweite Marke vor Ablauf der Anzeige erreichen |
| 12-4 | Sandschale | Auf der ersten Marke kurz stehen und weitergehen |
| 12-5 | Wächterauge | Die beiden Bodenmarken im Zeitfenster queren |
| 12-6 | Riss | Drei markierte Absätze durch Landungen anspielen |
| 13-1 | Felsschuppe | Auf dem festen Band umkehren und zurücklaufen |
| 13-2 | Echo | Zwei Echos in der Luft berühren |
| 13-3 | Feder | Die zweite Marke innerhalb des Zeitfensters erreichen |
| 13-4 | Kristall | Drei Bodenmarken mit Sprüngen verbinden |
| 13-5 | Adlerflügel | Dem wandernden Licht folgen und die Luftmarke treffen |
| 13-6 | Fels | Den kurzen Zeitlauf über das Band schaffen |
| 14-1 | Orbit | Beide erhöhten Orbitmarken durchspringen |
| 14-2 | Sternbild | Die drei Sterne durch Landungen verbinden |
| 14-3 | Leitung | Beide Luftmarken der Leitung aktivieren |
| 14-4 | Antenne | Vom hohen Mast fallen und den äußeren Empfangsring streifen |
| 14-5 | Formation | Zwischen den Bodenmarken wenden und zurücklaufen |
| 14-6 | Nova | Das Zeitfenster zwischen zwei Bodenmarken nutzen |
| 15-1 | Wimpel | Drei Bodenmarken durch Landungen verbinden |
| 15-2 | Kette | An der ersten Marke die Winde kurz halten und weitergehen |
| 15-3 | Kerkerfenster | Die Bodenmarken hin und zurück ablaufen |
| 15-4 | Glocke | Das wandernde Licht und die Luftmarke treffen |
| 15-5 | Banner | Durch beide erhöhten Marken springen. Auf der Seitentribüne den Panzer in die Kegelreihe kicken. |
| 15-6 | Bosswappen | Drei Treffer am Boss und der Weg zur Fahne. Danach im Lichtfleck kurz stehen bleiben. |

Die Fundstellen werden in `tests/WorldScenes1115.test.ts` auf sichere Grundflächen, Eingabefolgen, die Stufe und die einmalige Auszahlung geprüft. Die Prüfung umfasst alle Marken, den Bewegungsbereich des Lichts, beide Spielergrößen sowie Hindernisse durch bewegliche Plattformen, Bühnenereignisse und Türen. `e2e/world-scenes-1115.test.ts` spielt die Fundstelle in 12-4 mit Tastatur und echter Landung.

## Abgleich mit den ursprünglichen Szenen

In 12-4 spiegelt ein flaches Becken den Eingang zur Grabkammer. Eine kurze Pause auf dem Beckenboden lässt einen optionalen Tritt aufsteigen. Die Landung an der beleuchteten Nische bringt einmalig Punkte. `MirrorBasin` verwendet Spielzeit und die echte Bodenberührung. Tests stehen in `tests/MirrorBasin.test.ts` und `e2e/mirror-basin.test.ts`.

Die Fundstellen ergänzen die bestehenden Hauptwege. Sie ersetzen die folgenden Entwürfe der obigen Tabellen noch nicht vollständig.

- In der Spukvilla rollen Teppich und Vorhänge auf, Spiegel zeigen Waldgeist-Zustände, die Tänzerin bewegt sich zwischen den Stufen, und Stampfer geben Warnungen. Die neue Tanzfolge liegt an einer eigenen Fundstelle. Die Nische an der Teppichborte und das gezielte Locken beider Chorgruppen sind noch nicht als eigene Aufgaben abgebildet.
- In den Ruinen werden die Fossilrippen und die gerollte Trommel begehbar. Der Wächterstempel öffnet sein Seitenfach. Die Sonnenflecken und Sandschalen liefern visuelle Hinweise. Die Spiegelung in 12-4 führt nach einer Pause zur Grabkammer.
- Im Canyon reagieren Felsschuppe, Windzeichen, Adlerwarnungen und Stampferrisse auf ihre jeweiligen Zustände. Die neuen Fundaufgaben nutzen eigene Marken. Die Flugentscheidung und die Spur zur Höhle bleiben von der vorhandenen Geometrie abhängig.
- In der Sternenwelt entstehen Flugspuren und Sternlinien durch Sprünge und Landungen. Antennen drehen sich, die UFOs werfen Licht, und der Novaring streift Risse. In 14-4 antwortet der äußere Ring der Antenne bei einem Streifkontakt im Fall.
- In der Burg reagieren Zugbrücke, Lichtschächte, Glocke und Gegnerbanner. Die optionale Seitentribüne in 15-5 trägt einen kickbaren Panzer und drei Kegel. Das Umwerfen aller Kegel zahlt einmalig einen Fund aus. Die Bossarena behält das bestehende Wappen mit drei Treffern und die Fahne. Nach dem Sieg spielt ein kurzer Halt im Lichtfleck das vierstufige Blütenmotiv.

`tests/CastleFinds.test.ts` prüft die Tribünenfläche, den Panzerlauf, die einmalige Auszahlung und das Blütenmotiv nach dem Sieg. Die beiden Entdeckungen bleiben für den Levelabschluss freiwillig.

Der Empfangsring in L82 liegt um die Antenne auf dem festen Deck bei x=4100. Vom höheren Deck bei x=4475 führt ein kurzer Lauf und Fall über den äußeren Ring zurück auf das Antennendeck. `AntennaSweep` prüft den fallenden Körper gegen die Ringlinie. Ein Treffer spielt die vier Töne der Wiesenmelodie mit Spielzeitabständen und vergibt einmalig 500 Punkte. Die Ringlinie besitzt keine Kollision. `tests/AntennaSweep.test.ts` prüft beide Körpergrößen, den freien Fallweg, die Töne und die einmalige Auszahlung.

## Welt 11 · Spukvilla

Erst schaut man sich aus Neugier um, dann hält ein Blick zurück einen Geist auf. Im letzten Gewölbe muss man den Blick nach oben richten. Die Stille zwischen den Begegnungen macht das erste Rieseln hörbar.

| Level | Hauptweg und Wendung | Bild und Klang | Freiwillige Entdeckung |
|---|---|---|---|
| 11-1 | Vom Foyer über die Empore laufen und auf der anderen Seite der großen Standuhr wieder ins Foyer springen. Jetzt liegt der Ausgang direkt unter der ersten Treppe. | Der rote Teppich dämpft Schritte, die Dielen knarzen. | Der goldenen Borte über das Geländer zur Uhrwerknische folgen. |
| 11-2 | Im ersten Saal den Geist durch Umdrehen stoppen. Im letzten Saal die Treppe so betreten, dass man beim Weitergehen direkt zum Verfolger schaut. | Ovale Spiegel beschlagen am Rand, sobald der Geist erstarrt. Ein Glaston verklingt. | Vom ruhigen Absatz aus im Spiegel den Münzbogen über dem Türrahmen finden. |
| 11-3 | Erst zwei kurze Stufen, dann ein weiter Satz zum Gegenlauf. Auf der zweiten Treppe mit dem weiten Satz beginnen. | Die Tänzerin hinterlässt helle Schuhabdrücke im Staub. Jeder Absatz klingt wie eine Klaviertaste. | Zwei Kehren abkürzen und mit der Tänzerin auf der Loge landen. |
| 11-4 | Unter den Gittern mit kleinen Hüpfern über Sockel kommen. Im hohen Zellhof erstmals voll abspringen und über die Mauer hinaussteigen. | Blaues Streiflicht öffnet sich zum Mondkreis. Ketten klirren im Hof. | Dem Schlüsselschatten zur Galerie folgen und die Seitenzelle von innen beleuchten. |
| 11-5 | Die erste Gruppe auf die Bühne locken und unten durchlaufen. Die zweite in den Orchestergraben ziehen und über die Bühne entkommen. | Zwei Vorhänge öffnen sich versetzt. Tiefer und hoher Chor antworten einander. | Am Rand des Grabens die leeren Trommeln durch Landungen zum Spielen bringen. |
| 11-6 | Vom ersten Treppenabsatz einen Einschlag abwarten. Später zwei versetzte Durchgänge queren und im sicheren Mittelbogen die Seite wechseln. | Kalk rieselt vor dunklem Stein. Nach dem letzten Schlag hört man Vögel. | Durch den unbeschädigten Seitenbogen zum ersten Sonnenstrahl und einer Münzrosette steigen. |

In 11-1 führt die goldene Borte über sieben tatsächliche Landeflächen zur Uhrwerknische. `ClockCornice` zählt die Berührungen in Reihenfolge und zahlt den Fund einmalig aus. Zwischen Empore und den ansteigenden Sockeln führt der Weg unter dem Geländer hindurch. `tests/ClockCornice.test.ts` prüft die Flächen und die Reihenfolge, `e2e/clock-cornice.test.ts` den Sprungweg.

## Welt 12 · Ruinen

Vom kleinen Fund im Sand wächst der Maßstab bis zur ganzen Pyramide. Nach dem stillen Tiefpunkt wechselt die Aufgabe vom Erkunden zum Einsammeln unter Druck. Beide Münzfinalen brauchen unterschiedliche Wege.

| Level | Hauptweg und Wendung | Bild und Klang | Freiwillige Entdeckung |
|---|---|---|---|
| 12-1 | In die Grabung steigen, zwischen den Rippen hindurchlaufen und am Schwanz über den eigenen Weg zurück auf den oberen Rand springen. | Ockerfarbener Staub sinkt ab. Ein hohler Holzton wandert am Skelett entlang. | Über die Rippen bis zum Maul hüpfen und den Fundraum betreten. |
| 12-2 | Im ersten Hof die ganze Arkade von unten lesen. Im zweiten schon vor dem Scheitel wählen, ob man die Säulenkappen nimmt oder die Sockel umläuft. | Sonnenflecken ziehen über weißen Kalk. Die Schritte hallen nur unter den Bögen. | Auf der höchsten Kappe den Schatten eines Vogels bis zu seinem Nest verfolgen. |
| 12-3 | Erst neben der rollenden Trommel herlaufen. An der nächsten Mulde früh auf die seitliche Treppe wechseln oder die eingerastete Trommel als Stufe nutzen. | Das Spiralmuster an der Stirnseite stoppt mit einem satten Klack. | Wer vorausläuft, erreicht eine Aussichtsbank und sieht die Trommel von vorn einrasten. |
| 12-4 | Im Abstieg abwechselnd auf nahe und weiter außen liegende Stufen fallen. An der Sohle umkehren und dieselbe Silhouette von hinten in einem Zug hinaufsteigen. | Oben glitzert Sand, unten spiegelt ein stiller See die Treppe. Nur Tropfen bleiben hörbar. | In der Spiegelung die Lücke zur Grabkammer entdecken. |
| 12-5 | Für 40 Münzen zwei Höfe umrunden. Erst am Rand einen Stampfer auslösen und zurücktreten, dann direkt hinter dem Einschlag durch die Mitte laufen. | Die Wächter schließen beim Aufprall die Augen. Münzfächer springen hörbar auf. | Einen Wächter über dem gesprungenen Sockel aufsetzen lassen und das Seitenfach leeren. |
| 12-6 | Für 45 Münzen vom festen Mittelpfeiler auf drei Terrassen ausgreifen. Wer die brüchige Außenkante verlässt, kann über die Innentreppe jede Reihe nachholen. | Risse zeichnen sich dunkel ab. Beim Abstieg verstummt pro Etage eine Trommel. | Die drei Außenkanten ohne Halt verbinden und auf dem steinernen Tier aus der Grabung landen. |

## Welt 13 · Canyon

Der offene Horizont lässt die Tiefe früh erkennen. Zunächst entscheidet man selbst über die Landung, dann wirken Wind und Gegner auf die Entscheidung ein. Im Finale kehrt das vertraute untere Felsband als Rettungsweg zurück.

| Level | Hauptweg und Wendung | Bild und Klang | Freiwillige Entdeckung |
|---|---|---|---|
| 13-1 | Den gespaltenen Grat entlanglaufen. Wo die beiden Hälften auseinanderlaufen, über einen sichtbaren tieferen Sattel auf den zweiten Rücken wechseln. | Zwei rote Felsprofile trennen sich durch Parallaxe. Ein einzelner Pfiff kommt aus der Tiefe. | Unter der aufgeklappten Felsschuppe zum Schlüssel absteigen und über den Sattel zurückkehren. |
| 13-2 | Vom oberen Band spät abspringen oder bewusst auf das lange untere Band fallen. Auf halber Strecke vom unteren Weg wieder nach oben wechseln. | Helle Echos laufen hinter den Landekanten her. Die tiefere Wand antwortet später. | Durch einen Wechsel von oben nach unten beide Hälften eines Münzkreises mitnehmen. |
| 13-3 | Erst gegen die Böe anlaufen und in der Windpause queren. Mit Rückenwind früh die Sprungtaste lösen, um auf der nahen Terrasse zu bleiben. | Federn stauen sich vor dem Schub, das Gras legt sich mit einem Rascheln um. | Eine Böe bis zur Windfahne ausreiten und von dort zur Terrasse zurückspringen. |
| 13-4 | Im Kamin links und rechts auf feste Vorsprünge springen. Wo er sich weitet, erst auf derselben Wand eine Stufe höher steigen. | Roter Kies rieselt von der nächsten Kante. Das Echo wird nach oben kürzer. | Hinter einem doppelten Vorsprung eine Höhle mit klingenden Kristallen finden. |
| 13-5 | Den ersten Eiabwurf vom Plateau aus beobachten. Danach zum Abwurf an die Vorderkante laufen, zurückweichen und die freie Bahn darunter nutzen. | Weiche Flügelschatten kreisen, ein scharf umrissener Ring und ein Pfeifen warnen vor dem Ei. | Auf dem hohen Umweg bis auf Augenhöhe mit den kreisenden Adlern steigen. |
| 13-6 | Den Stampfer vom sicheren Rand aus locken. Nach dem Schlag über den rissigen Grat auf einen festen Sporn wechseln oder unten um den brüchigen Abschnitt herumlaufen. | Eine helle Staublinie folgt den Rissen. Am letzten Sporn löst sich der Donner in Wind auf. | Vom unteren Weg durch einen Felstunnel auf den Rücken des letzten Stampfers blicken. |

## Welt 14 · Sternenwelt

Bei halber Standardgravitation ist der lange Flug selbst das Vergnügen. Die Station unterbricht das Schweben mit engen Wegen. Danach wird aus der langen Flugzeit ein Risiko, weil Verfolger näher kommen und manche Landeflächen zerfallen.

| Level | Hauptweg und Wendung | Bild und Klang | Freiwillige Entdeckung |
|---|---|---|---|
| 14-1 | Einen Ring mit gehaltenem Sprung überfliegen. Beim nächsten Sprung früh loslassen und auf dem nahen Fels unter dem Ring landen. | Die Sternspur zeichnet die Flughöhe nach. Ein heller Ton steigt bis zum Scheitel. | Auf der nahen Insel durch den Ring zurückspringen und eine Mondsichel aus Münzen einsammeln. |
| 14-2 | Die fünf großen Inseln in weiten Bögen verbinden. Auf der mittleren Insel bis zur letzten Kante laufen und den Absprung zum höheren Nachbarn spät setzen. | Jede Landung ergänzt eine Linie und einen Ton des Sternbilds. | Vom hinteren Rand der fünften Insel das vollständige Sternbild im Panorama sehen. |
| 14-3 | Auf dem Wartungsdeck unter Querträgern laufen. Durch eine Decköffnung fallen und auf der unteren Etage in Gegenrichtung zum Dock gehen. | Bernsteinfarbene Leitungen verbinden beide Etagen. Metallische Schritte ersetzen den Flugton. | Der abzweigenden Leitung zum Schlüssel der Beobachtungskabine folgen. |
| 14-4 | Zwischen den Masten in kurzen Sätzen aufsteigen. Für den letzten Wechsel seitlich vom hohen Mast treten und im Fall auf die Nachbarschüssel lenken. | Schüsseln drehen sich zur Figur. Ein Funkknistern wird beim Annähern klar. | Im Fall den äußeren Empfangsring streifen und einen Gruß aus der Wiese hören. |
| 14-5 | Für 30 Münzen die Verfolger auf den oberen Steg ziehen, früh hinabfallen und unten gegen die Flugrichtung zurücklaufen. Eine feste Seitenschleife erlaubt das Nachsammeln. | Türkise Lichtkegel bleiben hinter den Gegnern. Ihre Motoren gleiten hörbar vorbei. | Beide Reihen in einem Umlauf sammeln und durch das Heckfenster die Formation davonziehen sehen. |
| 14-6 | Für 32 Münzen um einen festen Kern aufsteigen. Vor einer brüchigen Windung entscheiden, ob ein langer Satz lohnt oder ein kurzer Fall zur inneren Rampe zurückführt. | Ein Novaring streift dauerhaft sichtbare Risse. Ein tiefer Akkord schwillt an und klingt aus. | Von der letzten festen Windung aus die Burg als winzige Silhouette vor dem Mond entdecken. |

## Welt 15 · Burg

Von außen sieht man den Turm, im Kerker verliert man ihn aus dem Blick, oben erkennt man die bereits durchquerten Höfe. Der letzte Münzhof bündelt bekannte Gegner. In der Arena bleibt Platz für ein einziges Duell.

| Level | Hauptweg und Wendung | Bild und Klang | Freiwillige Entdeckung |
|---|---|---|---|
| 15-1 | Durch die Torbögen dem Turm entgegenlaufen. Am verschlossenen Mitteltor die niedrige Mauer übersteigen und von der anderen Seite in den Innenhof springen. | Wimpel zeichnen den Mauerverlauf nach. Ein fernes Glockenpaar antwortet vom Turm. | Über die Zinnen zum Schlüssel des Schatzraums springen. |
| 15-2 | Auf dem Pfeiler zwischen kurzen Sprüngen über feste Auflagen und dem Abstieg in den geschützten Graben wählen. Unter der hochgezogenen Brücke wieder aufsteigen. | Die Kette spannt sich mit drei Ratschenklicks. Unten spiegelt das Wasser die Planken. | Vom Wartungsweg aus durch ein Speichenfenster in die Winde schauen. |
| 15-3 | Durch niedrige Zellen in helle Höfe gelangen. Im letzten Hof umdrehen und auf der Galerie über den bereits besuchten Zellen zurücklaufen. | Die Gitter werfen je Etage andere Muster. Im Freien hört man die Glocken wieder. | Vom Rückweg durch einen Lichtschacht auf eine zuvor unerreichbare Fensterbank fallen. |
| 15-4 | Im Turm kurze Innensprünge mit weiten Sprüngen um die Balkone abwechseln. Oben auf einer breiten Fensterbank die Seite wechseln. | Der Klöppel schwingt im Hintergrund. Erst auf Höhe der Glocke ertönt der volle Schlag. | Von der äußeren Brüstung den Weg durch Hof, Graben und Kerkerfenster nachzeichnen. |
| 15-5 | Für 33 Münzen zwischen Tribüne und Kampfboden wechseln. Erst über eine Patrouille springen, dann unter einem Flügelgegner durchlaufen. Über die Ränge bleiben beide Höfe erreichbar. | Gestickte Gegnerprofile kündigen jede Begegnung an. Vor der Arena bricht der Marsch ab. | Einen Panzer durch die leere Kegelreihe auf der Seitentribüne schicken. |
| 15-6 | Auf freiem Boden den Schuss anlocken, ausweichen und mit Feuer antworten. Nach drei Treffern selbst zur Fahne laufen. Checkpoint, Arena und erreichbarer Blumennachschub bleiben erhalten. | Das Wappen zerfällt mit jedem Treffer. Durch die Öffnung fällt Morgenlicht auf den letzten Weg. | Wer nach dem Sieg am ersten Lichtfleck kurz innehält, hört das vierstufige Blütenmotiv aus 1-1. |
