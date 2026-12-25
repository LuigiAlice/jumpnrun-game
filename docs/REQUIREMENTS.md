# Requirements — Milli und das Zauberkörbchen

Alle funktionalen Anforderungen des Spiels, maschinell abgesichert über die
Traceability-Tabelle am Ende dieses Dokuments. Der Test
`tests/RequirementsCoverage.test.ts` prüft, dass jede gemappte Anforderung
durch mindestens einen real existierenden Test (Vitest oder Playwright)
gedeckt ist. Zeilen mit `—` sind dokumentierte Lücken (documented gaps).

Referenzen: [GAMEDESIGN.md](GAMEDESIGN.md), [LEVEL_PLAN.md](LEVEL_PLAN.md), [AGENTS.md](../AGENTS.md)

---

## 1. Kern-Gameplay

- **R-001** – Horizontale Bewegung: Der Spieler bewegt sich mit ←/→ (HORIZONTAL_SPEED 300); das Spiel reagiert sichtbar auf Tastatureingaben im Canvas.
- **R-002** – Sprungphysik: Sprünge werden aus JUMP_SPEED 900 und der (biome-abhängigen) Gravitation physikalisch berechnet; horizontale Sprungweite hängt von der Höhendifferenz ab.
- **R-003** – Physik-Limits: MAX_JUMP_DISTANCE = 800, MAX_JUMP_UP = 350, MAX_FALL_DOWN = 1000.
- **R-004** – Biome-Gravitation: space-star 1000, water 1200, sky-clouds/beach-island 1500, volcano-lava 2200, alle anderen 2000; Solver und Gameplay nutzen `getBiomeGravity`.
- **R-005** – Biome-Bewegungsmechaniken: Nur auf dem `ice`-Plattformtyp gelten bei Bodenkontakt Beschleunigung, Trägheit und zeitnormierter Eis-Rutsch (×0.96 pro 60-Hz-Frame); Schnee und andere Flächen im ice-snow-Biom steuern direkt. Im Biome water gilt ab `body.y > 500` Schwimmen (Gravity 600, ↑ → vY −250, horizontaler Drift ×0.95); `waterZones` aktivieren dasselbe Schwimmen auch außerhalb des water-Bioms.
- **R-006** – Milli verschießt mit dem Zauberstab über X/Space Sternenstaub, maximal alle 250 ms.
- **R-007** – Außerhalb des Vollbilds verlässt Esc zuerst den aktiven Bonusraum oder die Verwandlung. „Zurück“ auf Touch tut dasselbe. Ohne aktiven Raum oder Form führt Esc zum Titel. Gedrückthalten löst keinen zweiten Wechsel aus.

## 2. Spieler-Zustände & Power-ups

- **R-008** – Drei Spieler-Zustände: small (22×32, `player_idle`), big (24×48, `player_big`), fire (24×48, `player_fire`); der Big-Zustand ist Voraussetzung für Brick-Zerstörung und QB-Aktivierung.
- **R-009** – Milli öffnet Schatztruhen von unten (Spieler `touching.up`, Truhe `touching.down`). Die Textur wechselt zu `question_used`. Ein Pilz (`coin`) bringt 100 Punkte, ein Extraleben (`oneup`) erhöht die Leben um eins. Bei Erdbeere (`mushroom`), Zauberstab (`flower`) und goldenem Schmetterling (`star`) gibt es beim Öffnen 200 Punkte. Das Einsammeln bewirkt Wachstum, Sternenstaub oder fünf Sekunden Schutz.
- **R-010** – QB-Clearance: Zwischen QB-Oberkante und darüberliegender Plattform liegen mindestens 56 px (große Milli 48 px + 8 px Buffer); kein QB ist durch Plattformen unerreichbar.

## 3. Neue Elemente (Pilot-Features)

- **R-011** – Sprungfedern: Launch mit SPRING_VELOCITY −1350, Sprunghöhe ≈ 455 px (deutlich über normalen ~202 px).
- **R-012** – Federn sind Bonus-Elemente: Der Solver kennt sie nicht; alle Level müssen ohne Feder-Launch lösbar bleiben.
- **R-013** – Feder-Platzierung: Jede Feder sitzt exakt auf einer Plattform-Oberkante (nie über Lücken); in den Pilot-Biomen haben ≥ 5 von 6 Leveln mindestens eine Feder, Tutorial-Level genau eine.
- **R-014** – E2E: Eine Feder launcht den Spieler im Laufzeit-Browser mit Velocity ≤ −1300 und erzeugt einen Apex ≥ 300 px.
- **R-015** – Spikes: Overlap mit einer Stachelfalle tötet den Spieler sofort (wie Lava) und kostet ein Leben.
- **R-016** – Spike-Design-Regeln: ≥ 100 px Abstand zu QBs, ≥ 150 px zu playerStart, ≥ 96 px zum Goal, auf einer Plattform „grounded", nie auf Moving-Platforms, max. 4 pro Level, keine zwei Spikes an derselben Position.
- **R-017** – Breakable Bricks: Nur große Milli zerbricht 'brick'-Plattformen von unten (+50 Punkte); kleine Milli erzeugt nur einen Bonk; nicht-'brick'-Plattformen sind nie zerstörbar.
- **R-018** – Load-Bearing-Schutz: Bricks, deren Entfernung das Level unlösbar machte, zerbrechen nicht (`isBrickLoadBearing`), sondern wobblen; E2E verifiziert, dass ein tragender Brick einen Bonk überlebt.
- **R-019** – Pilz-Tor: Ist `coinGoal` gesetzt, bleibt das Goal gesperrt (transparent, aktiver Overlap-Körper für Kontaktfeedback) und `reachGoal` wird guardiert, bis der anrechenbare Pilzstand mindestens `coinGoal` beträgt; HUD und Hausschild erklären fehlende Pilze, danach erscheint „Haus offen!“.
- **R-020** – coinGoal ist > 0 und überschreitet nie die Pilz-Anzahl des Levels.
- **R-021** – `ensureSolvable` erhält Springs, Spikes und coinGoal unverändert.

## 4. Gegner & Kampf

- **R-022** – Gegner sind in stompbar (forest_imp, snail, robot, crab, ghost, squid, ufo — Sprung von oben tötet, +500 Punkte) und nicht-stompbar (hedgehog, woodpecker, falling_stump, wisp, owl, dart_acorn, fireball, boss — Kontakt verursacht Schaden, außer bei Schutz) geteilt.
- **R-023** – Gegner-AI: Bodengegner starten mit ihren Füßen auf sichtbaren tragenden Flächen und drehen vor Kanten um. Schnee und Eis tragen sie gleichermaßen. Die Prüfung nutzt aktive Kollisionskörper einschließlich beweglicher Plattformen. Normale Gegner laufen durcheinander, ohne sich zu blockieren. Spieler- und Bodenkollisionen bleiben erhalten. Bewegte Panzer besiegen andere normale Gegner weiterhin, der Boss bleibt geschützt. Spechte erscheinen nur an Pipes und warten bei Spielernähe; Fallstumpf fällt nur bei Spielerposition darunter; Waldgeist erstarrt bei Blickkontakt und folgt sonst; Eule wirft alle 3 s Igelkugeln; Gegner-Tempo ist biome-abhängig (80–130).
- **R-024** – Boss (L90): 3 HP, schießt alle 2 s zielsuchende Feuerbälle, ist nur durch Sternenstaub verletzbar (+200 pro Treffer), hat eine HP-Bar und wird von Arena-Wänden eingegrenzt. Das Haus öffnet erst nach seinem Tod; verlorene Zauberkraft bleibt erneut erhältlich. Nur der reguläre Abschluss nach dem dritten Treffer und dem Hauskontakt führt zum Sieg. N in 15-6 öffnet die Levelwahl.
- **R-025** – Alle in Leveln verwendeten Gegner-Typen mappen auf gültige, generierte Texturen.

## 5. Level-Struktur & Lösbarkeit

- **R-026** – Es gibt genau 90 Level in 15 Biomen (6 Level pro Biome); `getLevelCount()` und `ALL_LEVELS.length` stimmen überein.
- **R-027** – Alle 90 Level sind mit biome-bewusster BFS-Solvability lösbar und haben einen gültigen Pfad vom playerStart zum Goal.
- **R-028** – Vollständige Traversierbarkeit: Alle Plattformen vor dem Goal sind vom playerStart aus erreichbar (0 unerreichbare Plattformen).
- **R-029** – Jedes Level definiert playerStart (auf einer Plattform, ohne Body-Overlap), goal (auf einer Plattform) und timeBonus > 0.
- **R-030** – Moving Platforms (horizontal, vertikal, zirkular) werden vom Solver berücksichtigt (32 diskrete Positionen); Pilot-Levels nutzen alle 3 Bewegungstypen.
- **R-031** – Auto-Fixer `ensureSolvable`: fügt bei überschrittener Sprungweite automatisch 'platform_easy'-Tritte hinzu, hebt platY auf das QB-Clearance-Maximum aller betroffenen QBs, warnt genau einmal per `console.warn`, falls ein Level unlösbar bleibt, und mutiert die Original-Daten nicht.
- **R-032** – Secret Rooms: 15 Stück (eines pro Biome, im jeweiligen 1. Level), bestehend aus Plattform + 3–5 Coins + optionalem QB, physikalisch erreichbar.
- **R-033** – Pilot-Levels (1–12): jeder Level mixt ≥ 3 Plattform-Typen, nutzt variierte Moving-Platform-Typen und enthält Gegner-Horden (L11: 15–20 crab/robot/hedgehog).
- **R-034** – Biome-Finale: Jedes 6. Level eines Bioms (L6, L12, …, L84) hat eine eigene Finale-Mechanik (Windböen, fallende Hindernisse, steigendes Wasser/Lava, Eiszapfen, Bröckel-Plattformen).

## 6. Scoring & Progression

- **R-035** – Punktevergabe: Pilz +100, Stomp +500, Brick-Zerstörung +50, QB-Inhalt +200, Boss-Treffer +200.
- **R-036** – Ein regulärer Abschluss gibt zusätzlich zu den höhenabhängigen Kontaktpunkten einmalig 1000 Punkte plus Restzeit. N überspringt das Level ohne Abschlussbonus und ohne Eintrag in Bilderbuch, Garten oder „Weiter“.
- **R-037** – Leben & Tod: 3 Leben beim Start; Tod durch nicht-stompbaren Gegner, Lava, Spike, Timer-Ablauf oder Fall unter das Level; bei 0 Leben → GameOver-Szene; nach Treffer 2 s Unverwundbarkeit (Blinken).

## 7. UI / HUD

- **R-038** – HUD zeigt permanent World-Level, Punkte, Pilze, Zeit und Leben. Statuskarten und Timer bleiben lesbar, der Pilzzähler zeigt auch null. Levelname, Zielhinweis, Statuswerte und die Bossleiste in L90 bleiben am Desktop und auf Touchgeräten voneinander getrennt.
- **R-039** – Canvas 1200×800 mit FIT-Skalierung; das Spiel lädt ohne kritische Konsolen-Fehler.

## 8. Audio

- **R-040** – 15 handkomponierte Biome-Songs, deterministisch (kein Math.random), je ≥ 16 Takte à 16 Steps mit gleich langen melody/bassline/drums-Tracks.
- **R-041** – Song-Struktur: Hook (erste 32 Steps) kehrt später in der Melodie wieder; Drums enthalten Kick, Snare und HiHat; Snare ausschließlich auf Beats 2 und 4.
- **R-042** – Musik-Daten-Integrität: keine NaN/negativen Werte, BPM 84–196, Melodie-Register (Median) über dem Bass.
- **R-043** – Scheduler: Lookahead-Scheduling (25 ms Poll, 0.12 s Ahead) auf exakter `ctx.currentTime`-Timeline (stepTime); Musik startet beim ersten User-Input (AudioContext-Resume) und stoppt bei Tod, Pause und Levelwechsel.

## 9. Grafik / Assets

- **R-044** – Alle Plattform-, Dekorations- und Gegner-Typen, die in Leveln verwendet werden, mappen auf gültige (prozedural generierte) Texture-Namen.
- **R-045** – MIDI-Konvertierung: `midiToFreq(69)` = 440 Hz (A4), `midiToFreq(60)` ≈ 261.63 Hz (C4).

## 10. Level-Vielfalt (Phase 9)

- **R-046** – Helfer v2: deterministische Baukästen `staircase`, `plateauSection`, `pitFloor`, `twoTierSection`, `islandCluster`, `zigzagClimb`, `overhangSection` sowie Coin-Muster (`coinArc`, `coinDiamond`, `coinTrail`, `coinLadder`) erzeugen variierte Geometrie ohne Math.random.
- **R-047** – Geometrie-Vielfalt: Jedes Level hat ≥ 4 verschiedene Oberkanten-y, ≥ 3 verschiedene Plattform-Breiten und keinen (w,h)-Stempel über 65 %; kein Level ist mehr eine flache Ein-Linien-Anordnung.
- **R-048** – As-authored lösbar: Alle 90 Level sind ohne Auto-Fixer traversierbar; `ensureSolvable` fügt in keinem Level Plattformen hinzu.
- **R-049** – Crumble-Plattformen sind datengetrieben (`crumble: true`, 800 ms Standzeit, 3 s Respawn) und in den Finale-Biomen sky-clouds, ruins, canyon-base, space-star verbaut; jede Crumble-Stelle hat eine sichere Nicht-Crumble-Route.
- **R-050** – Eis-Plattformen (`PlatformType 'ice'`) rutschen stärker und kommen ausschließlich im Biom ice-snow vor (≥ 2 Level).
- **R-051** – Förderbänder (`conveyor`) wirken in factory-Leveln als Laufkraft in beide Richtungen.
- **R-052** – Checkpoints (`checkpoints`) stehen in langen Leveln (width ≥ 16000) auf Plattformen und verschieben nach dem Tod den Respawn dorthin.
- **R-053** – Wind-Zonen (`windZones`) gibt es in ≥ 4 windigen Biomen (u. a. grasslands, desert, sky-clouds, village, canyon-base), Wasser-Zonen (`waterZones`) in water und beach-island.
- **R-054** – Schlüssel/Türen sind immer gepaart, blockieren nie Start oder Goal und öffnen nur Bonusräume; Multi-Goal-Level bieten zusätzliche Zielflaggen mit eigenen Punktwerten.
- **R-055** – Kanonen (`cannons`) feuern in factory, castle-final und canyon-base tödliche Projektile; Zeit-Tore (`timeGate`) entsperren das Goal erst nach X Sekunden und sind innerhalb des Zeitbonus erreichbar.
- **R-056** – 1-UP-Blöcke (`oneup`) kommen in mehreren Leveln vor; die Plattformtypen `hidden`, `brick_secret` und `brick_multi` werden in ≥ 3 Biomen für Geheimnisse genutzt.
- **R-057** – Moving-Platform-Escape (Bugfix „Figur bleibt auf der Plattform kleben"): Die Mitnahme durch bewegliche Plattformen erfolgt ausschliesslich positionsbasiert (`setX`/`setY`) und darf `body.velocity` nie überschreiben — Sprung- und Laufeingaben müssen jederzeit greifen; `dx*60`-Velocity-Übergabe ist framezeitabhängig und verboten.
- **R-058** – Wasserlevel spielbar (Bugfix „Wasserlevel nicht durchspielbar"): Unsichtbare Notfallböden (`safePlat`) werden nur noch für bodengebundene Gegner erzeugt — schwebende Gegner (ghost/wisp/ufo/squid/owl/falling_stump/dart_acorn/fireball/boss) hinterlassen keine Hindernisse; Schwimmpfade bleiben offen.
- **R-059** – Hidden-Blöcke (`hidden`/`brick_secret`/`brick_multi`) werden durch Bonk von unten enthüllt und geben Bonusinhalte; die Enthüllung liest den echten `platformType` (nicht die Textur).
- **R-060** – Runtime-Smoke aller 15 Biome: je 2 Level pro Biome werden auf Spawn, Bodenkontakt, Sprung (gravity-abhängig), Laufen und lebende Mover geprüft; dazu verifizieren Element-Probes die Phase-9-Mechaniken zur Laufzeit (Crumble, Conveyor, Eis, Checkpoint, Wind, Schwimmzone, Schlüssel/Tür, Kanonen, Zeit-Tor, Multi-Goal, Rising, Hidden, 1-UP).
- **R-061** – Frame-Rate-Independenz der Bewegung: Mover (horizontal/vertikal/circular) und Gegner-Bob rechnen auf kumulierter Game-Time (`delta`-Akkumulator), nie auf der Wandzeit — bei Slow-Mo/Fokus-Cooldown (gekappte Phaser-Delta) dürfen Plattformen die Physik nicht überholen. Bei konstanten 60fps identisch zum alten Verhalten.

---

- **R-062** – Präzises Bewegungsgefühl: sofortige horizontale Geschwindigkeit, sofortiges Stoppen und Umkehren auch in der Luft; Beschleunigung/Rutschen ausschließlich auf Eis bei Bodenkontakt. Optionaler Shift-Sprint (400) erkennt auch vor dem Levelstart gehaltenes Shift und zeigt goldene Spuren während der Bewegung. Variable Sprunghöhe mit ↑/Z, 90 ms Coyote-Zeit, 120 ms Sprungpuffer, kein Auto-Bounce; externe Feder-/Stomp-Impulse bleiben erhalten.

- **R-063** – Klassischer L1-Einstieg: sicherer Bodenlauf unter optionaler Hügelroute, erreichbare Brick–Frageblock–Brick-Gruppen und massive Zieltreppe mit frei liegendem Pilzbogen.

- **R-064** – Melodische Biome-Musik: 15 unterschiedliche Motive mit harmonischen Taktankern, echten Notenlängen und Hook-Reprise; ruhige Biome mit weniger Percussion und langsameren Tempi als Action-Biome. Begleitdichte und Mischung sind pro Song steuerbar.
- **R-065** – Musik-Wiedergabe: Akkordflächen einmal pro Takt, notenlängentreuer Lead, taktsynchrones Delay, deterministische Percussion sowie vollständige Audio-Knoten-Freigabe beim Stoppen.

- **R-066** – Einheitliche Grafik mit maßgleichen Gegner-/Pilzanimationsphasen und eigenem Panzer. Terrain nutzt native Deck- und Füllkacheln. Jedes Biom erhält einen eigenen, wiederholbaren Himmel.
- **R-067** – Verlässliche Gegner-/Itemregeln: Treffer-Schutz ist kein Stern, bewegte Panzer von oben stoppbar, Igel gefährlich, Pfeileicheln ohne Gravitation, Spechte warten bei Nähe; Erdbeere/Zauberstab/Schmetterling bewegen sich unterschiedlich.
- **R-068** – Levelrhythmus aller 90 Level: kompakter gestaffelter Einstieg, individuelle Belohnungs-/Erholungsstellen, geschützte untere Routen und freiwillige Entdeckungsräume; alle Ziele und Bonusplattformen ohne Auto-Fixer erreichbar.
- **R-069** – Röhrenzugänge prüfen die Fußposition auf dem Deckel; tiefe Levelstarts bleiben in der Kamera sichtbar und Hintergründe decken auch lange Level ab.
- **R-070** – Physikalische Lösbarkeit verwendet die tatsächliche biomeabhängige Sprunghöhe und eine kürzere Flugzeit beim Aufwärtssprung; unerreichbare Höhen werden abgelehnt.

- **R-071** – Zusätzliche Gegnerrollen: Flügelschnecke verliert beim ersten Stomp die Flügel, Panzerkäfer widersteht Feuer und besitzt Panzerzustände, Bombengegner blinkt 1500 ms vor einer 90-px-Explosion; der Boss bleibt geschützt.
- **R-072** – Lianen erlauben optionales Klettern mit ↑/↓ oder den in Reichweite eingeblendeten Touch-Aktionen Klettern und Absteigen. Loslassen hält die Position, seitliche Bewegung verlässt die Ranke und Sprung oder Z löst den Absprung aus. Nur der eigene Klettermodus darf die Schwerkraft deaktivieren.
- **R-073** – Rotierende Feuerarme bewegen vorhandene Kollisionskörper auf Game-Time, verursachen Schaden und lassen eine sichere Bodenroute frei.
- **R-074** – Rote Pilzringe zeigen einen Game-Time-Countdown, belohnen einen vollständigen Satz genau einmal und erlauben nach Ablauf und Verlassen einen neuen Versuch.
- **R-075** – Die Erweiterung verteilt sich kuratiert auf 24 Level, bewahrt Einführungen, Pins und Bossarena sowie die tatsächliche Lösbarkeit aller 90 Level ohne die neuen Elemente; neue Figuren und Elemente haben gültige maßgleiche Texturen.

- **R-076** – Knuffige Bilderbuchgrafik: gerundete, schattierte Spieler-, Gegner- und Objektgrafiken; alle Texture-Keys, nativen Framegrößen und Fußpositionen bleiben erhalten.
- **R-077** – Stimmige Biome-Landschaften: sieben deterministische Hintergrundebenen je Biom mit unterschiedlichen geometrischen Motiven und passenden runden Dekorationen.

- **R-078** – Sicherer Zielabschluss: Nach erfolgreichem Zielkontakt bleibt die Figur bis zum Levelwechsel an ihrer erreichten Position; kein Herunterfallen oder Weiterlaufen. Timer pausiert, Abschlussbelohnung nur einmal, nach 2000 ms normaler Levelwechsel. Gesperrte Ziele bleiben spielbar.

- **R-079** – Zwölf eigenständige Hauptwege in L8/14/20/28/32/38/44/50/58/62/74/80: Schluchten, Galerien, Eisfelder, Turm, lange Verzweigungen, Dächer, Buchten, Maschinenetagen, Krater, Geistersäle, Felsbänder und Orbitinseln. Jeweils kompakt, ohne Pflicht-Sonderaktionen, alle Ziele und Bonusplattformen as-authored erreichbar. Keine Mover-/Feder-/Stachel-Vollausstattung dieser Rewrites; harte Pins bleiben erhalten.
- **R-080** – Die Kamera folgt auf umgebauten Wegen und bei optionalen Rückwegen auch nach links. Vertikale Weltgrenzen und sichere Zielabschlüsse bleiben gültig.

- **R-081** – Gesperrte Zielhäuser reagieren sichtbar auf Kontakt: fehlende Pilze bzw. Zeit/Boss werden im HUD, direkt am Ziel und mit gedrosseltem Kontakt-Popup angezeigt. Pilztor-Level erlauben Rückwege per Kamera; 1-5 endet ab 25 Pilzen beim Hauskontakt genau einmal. Mitgebrachte Pilze zählen standardmäßig mit. Nur in der Probe `?terrassen=lokal` zählen in 1-5 die Funde seit Eintritt. Der Korb bleibt erhalten, ebenso der lokale Zähler über R und Tod. Ein neuer Besuch beginnt lokal bei null.

- **R-082** – Sechs weitere eigenständige Hauptwege in L9/33/68/70/86/87: Pyramidenetagen, Wurzelkammern, Tempelhöfe, tiefe Grabung, Zugbrücke/Burggraben und Kerkerhöfe. Insgesamt 18 Identitäten; ohne Pflicht-Sonderaktionen, freie Rückwärtskamera, kleine/große Körper kollisionsfrei, gültige Coins/QBs und as-authored Lösbarkeit. L9 bewahrt Pilot-Feder und Käferrolle.

- **R-083** – Optionale Blütentreppe in Welt 1-1 mit aufeinanderfolgenden Landungen, vier Klangstufen und einmaliger Belohnung je Aktivierung.
- **R-084** – Reaktive Kulissen in allen 15 Biomen und unterscheidbare Aufstiegs- und Fallposen in allen drei Spielerformen.
- **R-085** – Einmalige Kontakt-Auslöser bewegen echte optionale Plattformwege auf optionalen Routen. Die Bossarena L90 bleibt frei von diesen Kontakt-Auslösern.

- **R-086** – Individuelle Spielszenen reagieren auf den Standort, tatsächliche Landungen und Treffer. Die Route durch Kronenweg, Kolbenhalle, Buchten und Bossarena erhält sichtbare Hinweise auf den nächsten Schritt.

- **R-087** – Haupt- und Bonusfahnen sind erreichbar. In jedem Level führt vom Start und von jedem Checkpoint ein Weg zur Hauptfahne über dauerhaft tragende Flächen. Nach jedem Checkpoint startet auch die große Figur außerhalb der Geometrie. Optionale Plattformrouten erlauben Hin- und Rückweg.

- **R-088** – Optionale Spielaufgaben reagieren in den Welten 1–15 auf tatsächliche Kontakte, Bewegungen oder Spielzeit. Die Aufgaben verwenden vorhandene Wege und Mechaniken. In der Burgarena bleibt der Bossablauf unverändert. Belohnungen werden einmal vergeben und Szenen beim Neustart freigegeben.
- **R-089** – Terrain zeigt materialabhängige Details auf nativen Texturen. Die Darstellung bleibt unabhängig von den Kollisionsflächen und verwendet deterministische Zeichnungen.
- **R-090** – Freie Ecken von Böden und Plattformen sind sichtbar abgerundet. Zusammenhängende Flächen bleiben geschlossen. Die Kollisionsmaße bleiben erhalten.

- **R-091** – Die 15 Weltenthemen haben eine dynamisch abgesetzte Reprise, eng geführte Streicher und rhythmische Akzente bei unverändertem Grundpuls.

- **R-092** – Alle 15 Welten erhalten eigene Besetzungen mit Solowechsel, harmonischer Gegenstimme, räumlich getrennten Akkordstimmen und ergänzender Percussion.

- **R-093** – Benachbarte Welten unterscheiden sich um mindestens 24 BPM. Jedes Biom besitzt einen eigenen Bass- und Schlagzeugrhythmus und eine neue Antwort auf das wiederkehrende Thema.

- **R-094** – Auf dem Handy im Querformat bleiben das Spielfeld und die Touch-Tasten für Links, Rechts, Sprung, Feuer und Sprint sichtbar. Die Bewegungspfeile und ihre Trefferflächen sind gleich groß. Die Daumentasten liegen etwas höher und bieten großzügige Trefferflächen. Hinein erscheint auf betretbaren Stämmen, Klettern und Absteigen erscheinen an Ranken. Dauerhafte Hoch- und Runter-Pfeile entfallen. Springen steuert auch das Aufsteigen im Wasser. Doppeltippen, Wischen und Zwei-Finger-Gesten ändern im Menü und im Spiel weder den Zoom noch die Position der Webseite. Mehrere Finger steuern Bewegung und Aktionen gleichzeitig. Hochformat pausiert das Spiel. Weltwahl, Pause, Neustart und Spielende sind ohne Tastatur bedienbar. Eine Duckfunktion gibt es nicht.

- **R-095** – Die mobile Spielansicht passt die Kamerahöhe an das Querformat an. Vollbild lässt sich im Menü und im Spiel umschalten, sofern der Browser es unterstützt. Touch-Steuerung und Statusanzeigen bleiben sichtbar.

- **R-096** – Beim Auftauchen ermöglicht eine gehaltene oder innerhalb von 120 ms erneut gedrückte Sprungtaste den Sprung an Land. Dies gilt für beide Figurgrößen, Tastatur und Touch. Überlappende Wasserbereiche lösen unter Wasser keinen Absprung aus.

## Milli und das Zauberkörbchen

- **R-097** – Milli trägt Zöpfe und ein Körbchen in jeder Pose. Hohle Stämme, Sprungblumen und Zielhäuser behalten ihre Kollisionsmaße.
- **R-098** – Jedes Biom hat eine eigene Pilzsorte. Die Korbanzeige füllt sich in fünf Stufen pro 25 Pilze. Ein Goldpilz zählt als ein Fund und schenkt ein Leben. Bei einem Neustart im selben Durchlauf bleibt der Bonus verbraucht.
- **R-099** – Sichtbare begehbare statische Flächen besitzen in allen 90 Leveln passende, aktive Spielerkollisionen. In 8-3 schließen feste Flächen unbeabsichtigte Bodennähte und fangen verfehlte Sprünge auf. Die sichtbare Kokosnuss trägt auch während des Falls. Weitere unbeabsichtigte Übergänge in 6-6, 7-1, 8-4, 9-6 und 15-4 sind geschlossen.
- **R-100** – Alle Figurenformen starten mit gleicher Fußhöhe und stabiler Bodenkollision in allen 90 Leveln. Ausgewählte frühe Treppen und Lücken in 1-4, 2-5, 4-4, 8-1, 8-4, 11-1 und 13-3 haben erreichbaren Auffangboden oder einen geschlossenen Übergang.

- **R-101** – Alle 90 Level bieten eine sichtbare Reaktion auf eine Spieleraktion. Frühe und mittlere Szenen nutzen geprüfte Bodenkontakte, Sprünge, Pausen oder Richtungswechsel. Späte Szenen reagieren auf Landungen, Gegner, Schlüssel und besondere Fundstellen. Freiwillige Aktionen sperren den Hauptweg nicht.
- **R-102** – Ein freigegebenes Ziel zeigt während des bestehenden Abschlusses das Motiv des nächsten Levels. Der letzte Abschluss zeigt den Rückblick auf die Wiese. Beim ersten Abschluss steht daneben das neue Gartenstück mit Bild und Namen. Gesperrte Ziele zeigen keine Vorschau.
- **R-103** – Millis Bilderbuch zeigt abgeschlossene Level und beobachtete Szenen. Im Hauptmenü öffnet die hervorgehobene Schaltfläche „Tagebuch öffnen“ per Klick oder Tipp die gewählte Welt. Am Desktop funktioniert auch T. Das Tagebuch zeigt sechs Einträge je Welt und erlaubt das Blättern zwischen den Welten. Ein Eintrag wählt das Level aus, ohne es zu starten. Beim Schließen über die Schaltfläche oder Esc bleibt die bisherige Auswahl erhalten. „Weiter“ setzt beim gespeicherten offenen Level fort. Wiederholungen erhalten späteren Fortschritt, die freie Levelwahl bleibt verfügbar. Bei gesperrtem Speicher bleibt die Sitzung spielbar.
- **R-104** – In 5-6, 6-2 und 15-2 werden obere und untere Wege nur bei bestätigtem Bodenkontakt auf einer zugehörigen Fläche festgehalten. Beide Varianten sind im Bilderbuch auswählbar, sobald sie gespielt wurden. Beim Wiedereinstieg am Kontrollpunkt bleibt der dort bestätigte Weg erhalten.
- **R-105** – Freiwillige Fundfolgen reagieren auf die vorgesehenen Aktionen und zeigen eine örtliche, einmalige Belohnung. Sie bleiben ohne Einfluss auf den Zugang zum Hauptziel. Die Bossarena in 15-6 behält ihren eigenen Abschluss.
- **R-106** – Die Projektdokumentation bleibt mit dem Spielstand konsistent: Markdown-Links zeigen nur auf Dateien, die nach einem Checkout vorhanden sind; Spieltitel und Figuren entsprechen dem Browserstand; Standardphysik, Welt- und Levelzuordnung, Fundfolge in Kampagnenreihenfolge und die Landungsanzahl in 11-1 sind dokumentiert.

- **R-107** – Reguläre Abschlüsse ergänzen genau ein Gartenstück je Level. Der grüne Knopf „Zaubergarten öffnen“ neben dem Tagebuch führt per Klick oder Tipp zur Gartenübersicht. Auch im kleinen Handyquerformat bleiben beide Knöpfe und die Levelwahl ohne Scrollen erreichbar. Am Desktop funktioniert auch G. Bei leerem Spielstand zeigt der Knopf ein neutrales Gartensymbol, sonst das Motiv des zuletzt abgeschlossenen Levels. Vollständige Welten öffnen wiederholbare Szenen. Nach fünf, zehn und fünfzehn vollständigen Welten erscheinen Teich, Wasserfall und Fest. Die freie Levelwahl bleibt erhalten.
- **R-108** – Alle 90 Level haben eine erreichbare feste Fläche für einen freiwilligen Spielmoment. Blüten und Apfelrennen reagieren auf tatsächliche Landungen. Die Hauptwege bleiben zugänglich.
- **R-109** – Acht zeitweilige Formen sind über markierte Räume erreichbar. Eingabe, Ausgang, Tod und Neustart stellen die reguläre Figur mit sicherer Fußposition wieder her.
- **R-110** – Freiwillige Begegnungen, drei Blattkristalle, Gänserettung, Perlenkammer und Medaillen vergeben ihre Zusatzbelohnungen ohne Duplikate. Die Federkappe ist im Garten an- und ablegbar.
- **R-111** – Neun gesonderte Bonusräume bieten Fisch, Scholle, Gewitter, Zug, Basaltbrücke, Zeitbogen, Kleinplanet, Zeitspur und Drehzimmer. Ihre Aktionen verwenden Spielzeit und lassen den Hauptweg offen.

## Einstieg, Orientierung und Neuversuch

- **R-112** – Die Levelwahl zeigt den Tastaturfokus. Links und rechts wählen das Level, oben und unten die Welt. Eingabe startet die Auswahl. Nach Niederlage startet R dasselbe Level mit drei Leben und null Punkten.
- **R-113** – In 1-1 markiert ein Lichtkreis den hohen Pilz. Erst nach zwei kurzen Sprüngen am Hügel erscheint einmal pro Versuch der Hinweis zum Gedrückthalten. Der untere Weg bleibt offen.
- **R-114** – In 5-6 zeigen Markierungen auf feste Wolken unter brüchigen Tritten. In 6-1 rollt eine Eichel voraus. In 6-2 sind beide Wege gleichzeitig erkennbar. Laub in 6-6 und der Schatten in 9-6 markieren die Fallspur 720 ms Spielzeit vor dem Hindernis. Ein Pfeil bleibt bei vertikaler Kamerafahrt im sichtbaren Bereich.
- **R-115** – In 8-4 fängt ein Tritt kurze Sprünge am Klippenausgang auf. In 11-6 ist der Grubenausgang vor der niedrigen Stufe erreichbar. Die zweite Laterne setzt kleine und große Milli außerhalb des Irrlichts ab.

## Traceability

Format: Eine Zeile pro Mapping (R-ID wird bei mehreren Tests wiederholt).
`—` in Datei+Testname = dokumentierte Lücke (kein Test vorhanden); maximal 8 erlaubt.
Die Prüfung erfolgt durch `tests/RequirementsCoverage.test.ts` (Substring-Match,
case-insensitive, im Dateiinhalt der jeweiligen Test-Datei).

| ID | Anforderung (kurz) | Test-Datei | Test-Name-Teilstring |
|----|--------------------|-----------|----------------------|
| R-001 | Bewegung ←/→ | e2e/game.test.ts | game responds to input |
| R-002 | Sprungphysik aus Konstanten | tests/Physics.test.ts | same height jump should return 246px |
| R-002 | Sprungphysik aus Konstanten | tests/GameLogic.test.ts | should allow upward jump within limit |
| R-003 | Physik-Limits 800/350/1000 | tests/GameLogic.test.ts | should have reasonable physics values |
| R-003 | Physik-Limits 800/350/1000 | tests/Physics.test.ts | max fall down should be 1000px |
| R-004 | Biome-Gravitation | tests/LevelInvariant.test.ts | all 90 levels should be fully traversable to goal (biome gravity) |
| R-004 | Biome-Gravitation | tests/LevelSolvability.test.ts | all levels should be solvable |
| R-005 | Eis-Rutsch & Schwimmen | tests/Phase9Features.test.ts | ice platforms exist in ice-snow and nowhere else |
| R-005 | Eis-Rutsch & Schwimmen | tests/Phase9Features.test.ts | water zones appear in water and beach-island |
| R-006 | Fire-Schuss 250ms | — | — |
| R-007 | ESC → Titelmenü | e2e/game.test.ts | ESC returns to title screen |
| R-008 | Spieler-Zustände small/big/fire | tests/GameLogic.test.ts | should break only for big player on breakable brick |
| R-009 | QB-Inhalte & Trigger | tests/GameLogic.test.ts | createQB should create valid question block |
| R-010 | QB-Clearance 56px | tests/GameLogic.test.ts | should report all unreachable question blocks |
| R-010 | QB-Clearance 56px | tests/LevelInvariant.test.ts | auto-added platforms must never block a question block (all 90 levels) |
| R-011 | Feder-Launch ~455px | tests/NewElements.test.ts | spring jump height should exceed normal jump and stay within limits |
| R-012 | Federn Bonus-only | tests/PilotElements.test.ts | levels must stay solvable without spring launches (springs ignored by solver) |
| R-013 | Feder-Platzierung | tests/PilotElements.test.ts | every spring sits exactly on a platform top edge |
| R-013 | Feder-Platzierung | tests/PilotElements.test.ts | at least 5 of 6 levels per pilot biome have at least one spring |
| R-014 | E2E Feder-Launch | e2e/elements.test.ts | spring launches player |
| R-015 | Spike-Overlap → Tod | e2e/elements.test.ts | spike overlap kills player |
| R-016 | Spike-Design-Regeln | tests/NewElements.test.ts | all levels with spikes must keep spikes at least 100px away |
| R-016 | Spike-Design-Regeln | tests/PilotElements.test.ts | spikes are at least 96px from goal and 100px from QBs |
| R-017 | Breakable Bricks (+50) | tests/GameLogic.test.ts | should break only for big player on breakable brick |
| R-017 | Breakable Bricks (+50) | e2e/elements.test.ts | big player destroys breakable brick |
| R-018 | Load-Bearing-Schutz | tests/GameLogic.test.ts | should flag a brick that is the only path across a gap |
| R-018 | Load-Bearing-Schutz | e2e/elements.test.ts | load-bearing brick survives bonk |
| R-018 | Load-Bearing-Schutz | tests/NewElements.test.ts | removing any brick either keeps the level traversable or is flagged load-bearing |
| R-019 | Pilz-Tor sperrt Goal | e2e/elements.test.ts | coin gate locks goal |
| R-020 | coinGoal ≤ Coins | tests/PilotElements.test.ts | coinGoal never exceeds the coin count of the level |
| R-021 | ensureSolvable erhält neue Felder | tests/NewElements.test.ts | ensureSolvable should preserve springs |
| R-021 | ensureSolvable erhält neue Felder | tests/PilotElements.test.ts | ensureSolvable keeps springs |
| R-022 | Stompbar/nicht-stompbar +500 | e2e/elements.test.ts | stomp |
| R-023 | Bodenspawn und Kanten | tests/EnemyGround.test.ts | aligns the full body above snow and ice |
| R-023 | Gegner in 4-5 | e2e/enemy-ground.test.ts | walkers stay on visible snow and ice |
| R-023 | Bodenhaftung aller Level | e2e/enemy-ground.test.ts | ground walkers retain support across all 90 levels |
| R-023 | Gegner blockieren einander nicht | e2e/enemy-behavior.test.ts | walkers pass through each other |
| R-024 | Sieg ab Start und Laterne | e2e/boss-journey.test.ts | wins with three real shots |
| R-025 | Gegner-Texturen gültig | tests/AssetCoverage.test.ts | all enemy types in levels should use valid texture names |
| R-026 | 90 Level / 15 Biome | tests/LevelSolvability.test.ts | should have all 15 biomes |
| R-026 | 90 Level / 15 Biome | tests/LevelInvariant.test.ts | getLevelCount() and ALL_LEVELS.length should both be 90 |
| R-027 | BFS-Lösbarkeit aller Level | tests/LevelSolvability.test.ts | all levels should be solvable |
| R-027 | BFS-Lösbarkeit aller Level | tests/LevelSolvability.test.ts | all levels should have a valid path to goal |
| R-027 | BFS-Lösbarkeit aller Level | tests/LevelInvariant.test.ts | all 90 levels should be fully traversable to goal (biome gravity) |
| R-028 | Vollständige Traversierbarkeit | tests/LevelSolvability.test.ts | all platforms up to goal should be reachable from start |
| R-029 | Level-Struktur Pflichtfelder | tests/LevelSolvability.test.ts | all levels should have playerStart on a valid platform |
| R-029 | Level-Struktur Pflichtfelder | tests/GameLogic.test.ts | all levels should have playerStart and goal defined |
| R-029 | Level-Struktur Pflichtfelder | tests/LevelSolvability.test.ts | all 90 levels should have goal on a platform |
| R-029 | Level-Struktur Pflichtfelder | tests/GameLogic.test.ts | all levels should have positive time bonus |
| R-030 | Moving Platforms im Solver | tests/GameLogic.test.ts | should solve level with large gap using horizontal moving platform |
| R-030 | Moving Platforms im Solver | tests/GameLogic.test.ts | should solve level with vertical moving platform |
| R-030 | Moving Platforms im Solver | tests/GameLogic.test.ts | should solve level with circular moving platform |
| R-030 | Moving Platforms im Solver | tests/PilotElements.test.ts | pilot levels use varied moving platform types |
| R-031 | Auto-Fixer ensureSolvable | tests/LevelSolvability.test.ts | multi-QB conflict: auto platform must satisfy the max clearance of ALL nearby QBs |
| R-031 | Auto-Fixer ensureSolvable | tests/LevelSolvability.test.ts | unfixable level: ensureSolvable must warn exactly once |
| R-031 | Auto-Fixer ensureSolvable | tests/LevelSolvability.test.ts | original level data must not be mutated by ensureSolvable |
| R-032 | Secret Rooms erreichbar | tests/PilotElements.test.ts | pilot levels keep the grasslands secret room intact and reachable |
| R-033 | Pilot-Level-Vielfalt | tests/PilotElements.test.ts | each pilot level mixes at least 3 platform types |
| R-033 | Pilot-Level-Vielfalt | tests/PilotElements.test.ts | desert level 11 keeps a crab/robot/hedgehog-heavy horde |
| R-034 | Biome-Finale-Mechaniken | tests/Phase9Features.test.ts | crumble platforms appear in the finale biomes |
| R-035 | Scoring-Tabelle | e2e/elements.test.ts | big player destroys breakable brick |
| R-035 | Scoring-Tabelle | e2e/elements.test.ts | stomp |
| R-036 | Einmaliger Abschlussbonus | e2e/campaign-rules.test.ts | terrace trial counts local finds |
| R-036 | Überspringen ohne Abschluss | e2e/campaign-rules.test.ts | skipping gives no bonus |
| R-037 | Leben & Tod (Lives--) | e2e/elements.test.ts | spike overlap kills player |
| R-038 | HUD-Karten und Timer-Kontrast | tests/HudPresentation.test.ts | uses dark timer colors for normal, warning and urgent states |
| R-038 | Kartenpositionen | tests/HudPresentation.test.ts | aligns each label and value to the inset of its own card |
| R-038 | Statussymbole | tests/HudPresentation.test.ts | draws five framed panels and their status symbols |
| R-038 | Zielhinweis in 9-5 am Desktop und auf dem Handy | e2e/hud-layout.test.ts | keeps the goal hint clear |
| R-038 | HUD und Bossleiste im Spiel | e2e/rendering-polish.test.ts | shows status values and the boss health bar |
| R-039 | Canvas fehlerfrei | e2e/game.test.ts | game canvas loads without errors |
| R-039 | Canvas fehlerfrei | e2e/game.test.ts | game runs without critical console errors |
| R-040 | 15 deterministische Songs | tests/Music.test.ts | every biome has a song |
| R-040 | 15 deterministische Songs | tests/Music.test.ts | song data is deterministic across imports |
| R-040 | 15 deterministische Songs | tests/Music.test.ts | every song has at least 16 bars and matching track lengths |
| R-041 | Hook- & Drum-Struktur | tests/Music.test.ts | hook reprise: first 32 steps reappear later in the melody |
| R-041 | Hook- & Drum-Struktur | tests/Music.test.ts | drums contain kick(1), hat(2) and snare(3) |
| R-041 | Hook- & Drum-Struktur | tests/Music.test.ts | snare only on beats 2 and 4 |
| R-042 | Musik-Daten-Integrität | tests/Music.test.ts | no NaN, no negative values in any track |
| R-042 | Musik-Daten-Integrität | tests/Music.test.ts | bpm within 84-196 for all songs |
| R-042 | Musik-Daten-Integrität | tests/Music.test.ts | melody register (median) between 60 and 96 |
| R-043 | Lookahead-Scheduler & Start/Stop | tests/Music.test.ts | stepTime: one 16th note at 150 bpm equals 0.1s |
| R-044 | Texturen generiert/gültig | tests/AssetCoverage.test.ts | all platform types in levels should use valid texture names |
| R-044 | Texturen generiert/gültig | tests/AssetCoverage.test.ts | all decoration types in levels should use valid texture names |
| R-045 | midiToFreq korrekt | tests/Music.test.ts | midiToFreq converts A4 to 440 Hz and C4 to ~261.63 Hz |
| R-046 | Helfer v2 & Coin-Muster | tests/Phase9Features.test.ts | staircase rises monotonically and stays jumpable |
| R-046 | Helfer v2 & Coin-Muster | tests/Phase9Features.test.ts | coin pattern helpers produce distinct deterministic layouts |
| R-047 | Geometrie-Vielfalt | tests/Phase9Features.test.ts | no level is a flat single-line layout anymore |
| R-047 | Geometrie-Vielfalt | tests/Phase9Features.test.ts | no level consists of one repeated platform stamp |
| R-047 | Geometrie-Vielfalt | tests/Phase9Features.test.ts | every level uses at least three distinct platform widths |
| R-048 | As-authored lösbar | tests/Phase9Features.test.ts | all levels are authored solvable (no ensureSolvable patchwork) |
| R-048 | As-authored lösbar | tests/BiomeAudit.test.ts | levels are authored solvable (ensureSolvable adds nothing) |
| R-049 | Crumble datengetrieben | tests/Phase9Features.test.ts | crumble platforms appear in the finale biomes |
| R-050 | Ice-Plattformen nur ice-snow | tests/Phase9Features.test.ts | ice platforms exist in ice-snow and nowhere else |
| R-051 | Conveyor-Bänder in factory | tests/Phase9Features.test.ts | conveyor belts exist in factory levels |
| R-052 | Checkpoints in langen Leveln | tests/Phase9Features.test.ts | checkpoints have safe support and protect every long level |
| R-053 | Wind- & Wasser-Zonen | tests/Phase9Features.test.ts | wind zones appear in at least four windy biomes |
| R-053 | Wind- & Wasser-Zonen | tests/Phase9Features.test.ts | water zones appear in water and beach-island |
| R-054 | Keys/Doors & Multi-Goal | tests/Phase9Features.test.ts | keys and doors are paired and never block start or goal |
| R-054 | Keys/Doors & Multi-Goal | tests/Phase9Features.test.ts | multi-goal levels offer extra scoring flags |
| R-055 | Cannons & Zeit-Tor | tests/Phase9Features.test.ts | cannons exist in factory, castle and canyon |
| R-055 | Cannons & Zeit-Tor | tests/Phase9Features.test.ts | time-gate levels are achievable within their time bonus |
| R-056 | 1-UP & Geheim-Bricks | tests/Phase9Features.test.ts | 1-UP question blocks appear in several levels |
| R-056 | 1-UP & Geheim-Bricks | tests/Phase9Features.test.ts | hidden and secret brick types are used in multiple biomes |
| R-057 | Moving-Platform-Escape | e2e/elements.test.ts | moving platform must not stomp |
| R-058 | Wasserlevel spielbar | e2e/element-features.test.ts | floating enemies leave no invisible ground |
| R-059 | Hidden-Blöcke per Bonk | e2e/element-features.test.ts | hidden brick reveals itself when bonked from below |
| R-060 | Runtime-Smoke aller Biome | e2e/biome-smoke.test.ts | spawn, ground, jump, run and movers work |
| R-060 | Runtime-Smoke aller Biome | e2e/element-features.test.ts | crumble platform breaks after 800ms and respawns after 3s |
| R-061 | Frame-Rate-Independenz Mover | e2e/biome-smoke.test.ts | movers work |
| R-061 | Frame-Rate-Independenz Mover | e2e/elements.test.ts | horizontal moving platform must not stomp |

| R-062 | Sprint und Solver-Walk | tests/PlayerMovement.test.ts | keeps the authored solver walk speed |
| R-062 | Variable Sprunghöhe | tests/PlayerMovement.test.ts | shortens only player-owned jumps |
| R-062 | Eingabepuffer und Kulanz | tests/PlayerMovement.test.ts | buffers a press just before landing |
| R-062 | Runtime-Sprint | e2e/player-feel.test.ts | Shift sprint reaches 400 |
| R-062 | Shift vor Szenenstart | tests/SprintKeyboard.test.ts | recognizes Shift already held |
| R-062 | Touch-Sprint | e2e/mobile-controls.test.ts | touch sprint changes actual movement speed |
| R-062 | Runtime-Sprunghöhe | e2e/player-feel.test.ts | holding jump rises higher |
| R-063 | Klassischer Leveleinstieg | tests/ClassicIntro.test.ts | provides a continuous safe running lane |
| R-063 | Blockgruppen | tests/ClassicIntro.test.ts | introduces reachable power-up |
| R-063 | Zieltreppe und Pilze | tests/ClassicIntro.test.ts | guides the final jump |
| R-064 | Echte Notenlängen | tests/MusicArrangement.test.ts | preserves written note lengths |
| R-064 | Biome-Motive | tests/MusicArrangement.test.ts | gives all fifteen biomes distinct hooks |
| R-064 | Harmonische Melodien | tests/MusicArrangement.test.ts | anchors melodic downbeats |
| R-064 | Biome-Stimmung | tests/MusicArrangement.test.ts | keeps calm biomes gentler |
| R-065 | Notenlängen und Delay | tests/MusicPlayer.test.ts | plays authored long notes with sustain |
| R-065 | Akkordwechsel | tests/MusicPlayer.test.ts | ends chord pads before the next bar |
| R-065 | Audio-Freigabe | tests/MusicPlayer.test.ts | disconnects completed voices |
| R-065 | Deterministische Percussion | tests/MusicPlayer.test.ts | creates bounded, repeatable non-silent |
| R-062 | Direkte Steuerung ohne Rutschen | tests/PlayerMovement.test.ts | stops and reverses immediately |
| R-066 | Native Animationsgrößen | tests/PixelAssets.test.ts | generates actual animation frames |
| R-066 | Terrain-Raster | tests/TerrainRendering.test.ts | repeats original-size pixels |
| R-066 | Runtime-Terrain | e2e/rendering-polish.test.ts | terrain repeats native pixels |
| R-066 | Eigenständige Himmel | tests/StorybookSkies.test.ts | draws fifteen distinct deterministic skies |
| R-067 | Treffer und Stern | tests/EnemyRules.test.ts | keeps hit protection separate |
| R-067 | Panzer und Stacheln | tests/EnemyRules.test.ts | stops moving shells from above |
| R-067 | Item-Bewegung | tests/EnemyRules.test.ts | gives flowers, walking mushrooms |
| R-067 | Specht-Nähe | tests/EnemyRules.test.ts | holds hidden woodpeckers near |
| R-067 | Bullet-Flug | e2e/enemy-behavior.test.ts | dart acorns keep horizontal flight |
| R-068 | Gestaffelter Einstieg | tests/WorldOneDesign.test.ts | introduces hills in a compact second level |
| R-068 | Naturwelten | tests/NatureLevelPolish.test.ts | gives all 42 nature levels |
| R-068 | Herausforderung | tests/ChallengeLevelPolish.test.ts | provides a broad recovery deck |
| R-068 | Freiwillige Entdeckungen | tests/ChallengeLevelPolish.test.ts | keeps the route solvable without |
| R-068 | Lösbarkeit aller Level | tests/StrictPhysicsAudit.test.ts | reaches every authored goal and bonus platform |
| R-069 | Fußbasierter Röhrenzugang | tests/EnemyRules.test.ts | enters pipes by foot position |
| R-069 | Tiefe Level und Hintergrund | e2e/rendering-polish.test.ts | deep level starts stay visible |
| R-070 | Aufwärtssprung | tests/Physics.test.ts | upward jump uses the shorter ballistic flight time |
| R-070 | Gesamte Levelprüfung | tests/StrictPhysicsAudit.test.ts | reaches every authored goal and bonus platform |
| R-024 | Finale Boss-Sperre | tests/GoalRules.test.ts | keeps the final flag locked |
| R-024 | Boss und Zauberkraft | e2e/rendering-polish.test.ts | final boss gates the flag |
| R-024 | Kampagnenabschluss | tests/GoalRules.test.ts | ends the campaign after the final level |
| R-071 | Flügelschnecke | tests/ClassicEnemyRules.test.ts | removes wings on the first stomp |
| R-071 | Feuerfester Käfer | tests/ClassicEnemyRules.test.ts | makes armored beetles resist fire |
| R-071 | Bombenwarnung | tests/ClassicEnemyRules.test.ts | arms bombs on a stomp or fireball |
| R-071 | Bombenzeit und Radius | tests/ClassicEnemyRules.test.ts | uses game-time fuse duration |
| R-071 | Runtime-Flügel | e2e/classic-expansion.test.ts | a winged snail loses its wings |
| R-072 | Lianensteuerung | tests/ClassicElements.test.ts | climbs vines, holds still, jumps off |
| R-072 | Runtime-Klettern | e2e/classic-expansion.test.ts | a vine supports climbing |
| R-072 | Klettern mit Touch | e2e/mobile-controls.test.ts | touch holds and releases vine climbing and can jump off |
| R-073 | Feuerarmbewegung | tests/ClassicElements.test.ts | rotates fire bars on game time |
| R-073 | Sicherer Bodenweg | tests/ClassicExpansion.test.ts | places slow fire arms overhead |
| R-074 | Einmalige Pilzbelohnung | tests/ClassicElements.test.ts | reveals timed red coins |
| R-074 | Ablauf und Wiederholung | tests/ClassicElements.test.ts | expires trials in game time |
| R-074 | Faire Sammlung | tests/ClassicExpansion.test.ts | offers timed red coins on contiguous safe shelves |
| R-075 | Kuratierter Rollout | tests/ClassicExpansion.test.ts | curates twenty-four levels |
| R-075 | Lösbarkeit | tests/ClassicExpansion.test.ts | keeps all ninety goals and bonus platforms solvable |
| R-075 | Echte Asset-Erzeugung | tests/ClassicAssets.test.ts | generates every runtime key |
| R-075 | Sauberer Shutdown | tests/ClassicElements.test.ts | releases groups and colliders once |

| R-076 | Spielergrößen und Fußhöhe | tests/StorybookPlayer.test.ts | keeps all native player canvases stable |
| R-076 | Runde Silhouetten ohne Zuschnitt | tests/StorybookPlayer.test.ts | draws rounded shaded silhouettes |
| R-077 | Sieben Ebenen je Biom | tests/StorybookScenery.test.ts | generates seven correctly sized |
| R-077 | Individuelle Motive | tests/StorybookScenery.test.ts | uses distinctive biome motifs |
| R-077 | Himmelsmotive | tests/StorybookSkies.test.ts | draws fifteen distinct deterministic skies |
| R-077 | Nahtlose Aurora | tests/StorybookSkies.test.ts | joins the ice aurora at both edges |
| R-077 | Ringplanet | tests/StorybookSkies.test.ts | draws a ringed planet and a constellation in space |

| R-078 | Stabiler Zielabschluss | tests/GoalFinish.test.ts | holds the player at the reached position |
| R-078 | Gesperrte Ziele | tests/GoalFinish.test.ts | leaves a locked goal fully playable |
| R-078 | Runtime-Zielkontakt | e2e/goal-finish.test.ts | crossing the goal freezes a falling runner |

| R-079 | Zwölf vollständige Rewrites | tests/VarietyRollout.test.ts | loads eighteen complete main-route identities |
| R-079 | Naturwege | tests/VarietyNature.test.ts | replaces six routes deterministically |
| R-079 | Maschinenetagen | tests/VarietyChallenge.test.ts | folds the machine route |
| R-079 | Wolkenturm | tests/VarietyVertical.test.ts | replaces the long cloud run |
| R-079 | Kollisionsfreie Wege | tests/VarietyTraversal.test.ts | provides a sampled collision-clear |
| R-079 | Runtime-Spawns | e2e/level-variety.test.ts | safe grounded spawn and camera bounds |
| R-080 | Rückwärtskamera | tests/CameraRules.test.ts | follows both directions |
| R-080 | Runtime-Turmsprung | e2e/level-variety.test.ts | the cloud tower first ascent |

| R-081 | Kontakt und fehlende Pilze | tests/GoalGateFeedback.test.ts | keeps level 1-5 contact detectable |
| R-081 | Popup-Drosselung | tests/GoalGateFeedback.test.ts | throttles contact popups |
| R-081 | Zielabschluss ab 25 Pilze | tests/GoalFinish.test.ts | finishes level 1-5 exactly |
| R-081 | Rückweg zum Sammeln | tests/CameraRules.test.ts | lets coin-gate players return |
| R-081 | Runtime-Hauskontakt | e2e/elements.test.ts | T5: coin gate locks goal |

| R-082 | 18 aktive Identitäten | tests/VarietyRollout.test.ts | loads eighteen complete main-route identities |
| R-082 | Kollisionsfreie Wege | tests/VarietyTraversal.test.ts | provides a sampled collision-clear |
| R-082 | Runtime-Spawns | e2e/level-variety.test.ts | safe grounded spawn and camera bounds |

| R-083 | Stufen und Belohnung | tests/BloomTrail.test.ts | unfolds one one-way flower per landing |
| R-083 | Vierstufiges Kontaktmotiv | tests/BloomChime.test.ts | plays a rising phrase |
| R-083 | Blütensprünge | e2e/bloom-trail.test.ts | climbs the three flowers |
| R-084 | Reaktive Flora | tests/BellGarden.test.ts | reacts in all ninety levels |
| R-084 | Bewegungssilhouette | tests/StorybookPlayer.test.ts | reads as a low contact step |
| R-085 | Stage-Event-Abdeckung | tests/StageEvents.test.ts | adds one optional contact action |
| R-085 | Bossarena bleibt elementefrei | tests/StageEvents.test.ts | leaves the boss arena interaction list empty |

| R-064 | Hörprobe der gewählten Welt | tests/TitleMusic.test.ts | previews the selected biome once |
| R-065 | Orchestrale Klangfarben | tests/MusicPlayer.test.ts | reuses the bowed string and pizzicato spectra |

| R-064 | Zielkadenz im Welttempo | tests/GoalFanfare.test.ts | lands together on a major chord |

| R-086 | Lichtung vor der Knospe | tests/BloomTrail.test.ts | parts the grass on approach |
| R-086 | Freie Landung unter den Blüten | tests/BloomTrail.test.ts | keeps patrols off the grass |
| R-086 | Aufstieg am Stamm | tests/WonderDetours.test.ts | climbs the diagonal trunk from the low path |
| R-086 | Specht | tests/CanopyFork.test.ts | answers each low landing |
| R-086 | Holz und Metall | tests/BloomChime.test.ts | plays a short wooden tap |
| R-086 | Kolben und Paket | tests/PistonHall.test.ts | sounds one strike per landing window |
| R-086 | Kopffreiheit in der Fabrik | tests/PistonHall.test.ts | leaves room above the first cap |
| R-086 | Wüste und Pilzschleifen | tests/DesertDirection.test.ts | can complete the two oasis loops |
| R-086 | Meer und Wasserfontäne | tests/SeaDirection.test.ts | reads the real fountain body |
| R-086 | Warnung vor Eiszapfen | tests/IceDirection.test.ts | warns before each icicle and lets a retreating player escape |
| R-086 | Apfel im Obstgarten | tests/OrchardApple.test.ts | rolls over the second hill |
| R-086 | Kronenweg | tests/CanopyFork.test.ts | opens the canopy at the upper fork |
| R-086 | Wolkensprung und Rückweg | tests/EarlyScenes.test.ts | shows a walk-speed jump arc from cloud contact and allows recovery from below |
| R-086 | Maschinenhalle | tests/PistonHall.test.ts | staggers the three visual cues |
| R-086 | Muschelspur | tests/MiddleWorldScenes.test.ts | reveals and rewards the optional shell trail |
| R-086 | Wappen in der Bossarena | tests/LateWonderScenes.test.ts | sheds one crest piece per hit |
| R-086 | Begehbare Eichel im Wald | tests/MiddleDirection.test.ts | rolls the acorn into a real landing |
| R-086 | Vorwarnung für fallende Äste | tests/MiddleDirection.test.ts | warns before a branch falls |
| R-086 | Panzer am hohlen Stamm | tests/MiddleDirection.test.ts | rewards a moving shell |
| R-086 | Auftrieb der Bojen | tests/RisingBuoys.test.ts | follows the water surface |
| R-086 | Bewegliche Landungen an Strand, Fabrik und Vulkan | tests/MiddleMovingLandmarks.test.ts | keeps every moving landing clear of authored fixed terrain throughout its cycle |
| R-086 | Perle und sammelbarer Pilzring | tests/PearlDiveRoute.test.ts | reveals six real pickups at the ring |
| R-086 | Paketfahrt durch die Fabrik | tests/ParcelRoute.test.ts | visits the lift, stack, rail and counter-belt in order |
| R-086 | Rollende Sandsteintrommel | tests/SandstoneDrum.test.ts | carries grounded riders without changing a jump |
| R-086 | Fallender Stempel | tests/LateDirection1112.test.ts | warns before the stamp falls |
| R-086 | Windhinweise | tests/LateDirection1314.test.ts | matches the direction and warning |
| R-086 | Turmglocke | tests/LateDirection15.test.ts | rings at actual tower landings |

| R-087 | Bonusfahnen und Weiterweg nach Checkpoints | tests/StrictPhysicsAudit.test.ts | reaches bonus flags and can still finish from every checkpoint |
| R-087 | Freier Respawn | tests/StrictPhysicsAudit.test.ts | spawns big players clear of terrain |
| R-087 | Sichtbare Rückwege | tests/CameraRules.test.ts | keeps return routes visible |
| R-087 | Kontaktplattformen in beiden Richtungen | tests/WonderStageEvents.test.ts | offers collision-clear normal-speed jumps |
| R-087 | Individuelle Nebenrouten | tests/WonderDetours.test.ts | finds walk-speed jumps into and back out |
| R-087 | Ausstieg aus beiden Buchten | tests/WonderDetours.test.ts | lets both body sizes collect the shell trail |
| R-061 | Bodenkontakt beim Mitfahren | tests/MoverSupport.test.ts | uses the actual feet and the platform footprint before it moves |
| R-087 | Feste Route in 9-3 | tests/PipeworksRoute.test.ts | crosses the Pipeworks without timing the lifts |
| R-087 | Auffangweg in 9-3 | tests/PipeworksRoute.test.ts | recovers a missed Pipeworks ascent |

| R-087 | Dauerhaft tragende Hauptrouten ab Start und Checkpoint | tests/StrictPhysicsAudit.test.ts | connects every start to the main flag on permanent terrain |
| R-087 | Sprungfolge am ersten Lavasee in 10-2 | tests/LavaCrossing.test.ts | crosses the first Magmasprünge lake |
| R-087 | Abgetastete Sprungbahnen für beide Körpergrößen | tests/VarietyTraversal.test.ts | has collision-clear fixed fallback routes for both player sizes |
| R-087 | Zusammenhängende Bodenprofile in Wald bis Vulkan | tests/MiddleRoutes.test.ts | reshapes each authored stretch into continuous, varied ground |
| R-087 | Feste Wege durch Spukhaus und Ruinen | tests/LateRoutes1112.test.ts | shapes nine distinct stretches |
| R-087 | Feste Wege durch Canyon und Weltraum | tests/LateRoutes1314.test.ts | keeps the fixed route to the goal reachable |
| R-087 | Burgwege und Bossarena | tests/LateDirection15.test.ts | reshapes three distinct stretches |
| R-088 | Kontaktfolgen in den ersten fünf Welten | tests/WorldScenes0105.test.ts | only responds to actual landings, and rewards a route once |
| R-088 | Kontaktfolgen in den mittleren Welten | tests/WorldScenes0610.test.ts | requires ground contact for landings and upward motion for jumps |
| R-088 | Freiwillige Fundaufgaben der späten Welten | tests/WorldScenes1115.test.ts | unfolds a one-way ledge and grants the prize only on landing, then cleans up |
| R-088 | Spiegelung zur Grabkammer | tests/MirrorBasin.test.ts | reveals only after a continuous pause on the basin floor |
| R-088 | Grabkammer im Spiel | e2e/mirror-basin.test.ts | opens the mirrored niche and reaches it with two jumps |
| R-088 | Goldene Borte und Uhrwerknische | tests/ClockCornice.test.ts | follows the gold trim in order using real landings |
| R-088 | Uhrwerknische im Spiel | e2e/clock-cornice.test.ts | follows the gold trim under the railing |
| R-088 | Empfangsring der Antenne | tests/AntennaSweep.test.ts | requires a falling airborne brush and pays once |
| R-088 | Antennenring im Spiel | e2e/antenna-sweep.test.ts | brushes the antenna ring while walking off the upper deck |
| R-088 | Panzerkegel | tests/CastleFinds.test.ts | kicks the physical shell from the side and pays once after the pins fall |
| R-088 | Blüte nach dem Boss | tests/CastleFinds.test.ts | requires a grounded pause after the boss and plays the four notes once |
| R-088 | Alle Levelstarts und Spielersteuerung | e2e/all-levels-runtime.test.ts | all 90 levels start, settle and accept a jump and a run |
| R-089 | Materialdetails und transparente Deckflächen | tests/TerrainDetails.test.ts | draws native-size material fills and transparent caps |
| R-089 | Terrain ohne Texturstreckung | tests/TerrainRendering.test.ts | composes the wider material and its transparent cap at native size |
| R-090 | Geschlossene Bodenübergänge | tests/TerrainTopology.test.ts | keeps continuous floor seams square |
| R-090 | Gerundete Materialflächen | tests/TerrainRounding.test.ts | clips exposed corners once and repeats native-size material without stretching |
| R-090 | Durchgehende Plattformkanten | tests/PlatformRibbons.test.ts | paints a continuous highlight and outline without seams between tiles |
| R-090 | Rundungen und Kollisionen im Spiel | e2e/rounded-terrain.test.ts | exposed terrain corners are rounded while bodies and shared seams stay intact |
| R-091 | Stimmführung bis zum Schleifenanfang | tests/Orchestration.test.ts | keeps every string triad in a compact register through the loop |
| R-091 | Dynamik und Rhythmus | tests/Orchestration.test.ts | varies the reprise and keeps swing on subdivisions across all worlds |
| R-092 | Besetzung und Stereo | tests/MusicPlayer.test.ts | switches soloists in every bridge |
| R-092 | Gegenstimmen | tests/Counterpoint.test.ts | reserves an independent inner voice |
| R-092 | Rhythmische Akzente | tests/RhythmSection.test.ts | gives each world its own sparse groove |
| R-093 | Tempokontrast und zweite Antwort | tests/MusicArrangement.test.ts | separates adjacent worlds by tempo |
| R-093 | Bass und Schlagzeug | tests/WorldGrooves.test.ts | distinguishes all fifteen openings |
| R-093 | Zielkadenz bei langsamen Tempi | tests/GoalFanfare.test.ts | before the flag transition |
| R-094 | Querformat und Drehpause | e2e/mobile-controls.test.ts | landscape fits the screen |
| R-094 | Mehrfingersteuerung und Abbruch | e2e/mobile-controls.test.ts | two fingers run and jump together |
| R-094 | Gleiche Bewegungspfeile | e2e/mobile-controls.test.ts | left and right touch arrows have equal hit areas in landscape |
| R-094 | Touch-Aktionen an Stamm und Ranke | e2e/mobile-controls.test.ts | touch shows contextual actions only near a pipe or vine |
| R-094 | Fester Bildausschnitt bei Touch-Gesten | e2e/mobile-controls.test.ts | touch gestures keep the viewport fixed |
| R-094 | Levelwahl und Pause | e2e/mobile-controls.test.ts | touch menu starts the selected level |
| R-094 | Neustart nach Spielende | e2e/mobile-controls.test.ts | touch retry returns to the failed level |
| R-095 | Vollbild über den Levelstart hinweg | e2e/mobile-controls.test.ts | touch fullscreen persists |
| R-095 | Angepasster Bildausschnitt | e2e/mobile-controls.test.ts | landscape fits the screen |
| R-096 | Wasseroberfläche und Uferhöhe | tests/WaterExit.test.ts | clears high banks |
| R-096 | Sprungfenster | tests/WaterExit.test.ts | allows a late press once |
| R-096 | Ausstieg mit Tastatur und Touch | e2e/water-exit.test.ts | swims onto dry land |
| R-097 | Milli | tests/StorybookPlayer.test.ts | shows Milli with woven basket |
| R-097 | Waldobjekte | tests/WoodlandProps.test.ts | keeps collision frames for cottages |
| R-098 | Pilzarten | tests/ForestFinds.test.ts | gives each biome its own mushroom |
| R-098 | Korbfüllung | tests/ForestFinds.test.ts | fills the basket in five stages |
| R-098 | Extraleben | e2e/forest-finds.test.ts | gold mushroom grants one life |
| R-099 | Sichtbare Spielerkollisionen | e2e/terrain-collisions.test.ts | visible terrain has a matching player collider in all 90 levels |
| R-099 | Lauf am Anfang von 8-3 | e2e/terrain-collisions.test.ts | L45 start islands have a reachable recovery floor |
| R-099 | Bodenübergänge | tests/TerrainSeams.test.ts | has continuous |
| R-100 | Start aller Figurenformen | e2e/start-terrain.test.ts | all 90 starts support small, big and fire Milli |
| R-100 | Frühe Landungen | e2e/early-recovery.test.ts | missed first climbs land on reachable recovery ground |
| R-100 | Startgeometrie | tests/LevelStartSafety.test.ts | places every level start immediately above a permanent, unobstructed landing surface |
| R-101 | Frühe Hauptwegreaktionen | tests/EarlyMainMoments.test.ts | places all thirty moments on authored collision surfaces |
| R-101 | Mittlere Hauptwegreaktionen | tests/MiddleJourney.test.ts | requires an actual jump or landing near the site |
| R-101 | Späte Sprungspuren | tests/MotionTrace.test.ts | interpolates game-time samples |
| R-102 | Vorschau für alle Level | tests/GoalPreview.test.ts | covers the entire campaign |
| R-102 | Freigegebener Zielkontakt | tests/GoalFinish.test.ts | records and previews only a successful goal |
| R-103 | Fortschritt und Wiedereinstieg | tests/CampaignProgress.test.ts | advances after a finish without losing later progress |
| R-103 | Bilderbuch | tests/AlbumArt.test.ts | distinguishes unplayed, completed and observed scenes |
| R-103 | Bilderbuch im Spiel | e2e/campaign-album.test.ts | album records real finishes and continues without losing progress on replay |
| R-103 | Tagebuch per Klick und Tastatur | e2e/diary.test.ts | desktop diary opens by click and T |
| R-103 | Tagebuch im Querformat | e2e/diary.test.ts | touch diary stays readable |
| R-101 | Landung auf dem markierten Stein | tests/MiddleJourney.test.ts | rejects landing on the wooden platform |
| R-104 | Route am Kontrollpunkt | tests/GoalFinish.test.ts | restores a checkpoint route |
| R-104 | Belegte Wege | tests/RouteMemory.test.ts | only uses probes on the authored collision surfaces |
| R-104 | Bildwechsel | e2e/campaign-album.test.ts | album switches between observed upper and lower routes |
| R-105 | Schneeinseln in 4-2 | tests/WorldScenes0105.test.ts | shares one snow island reward |
| R-105 | Punkte je Fund | tests/ArcadeProbes.test.ts | independently of other points |
| R-105 | Gültige Spielproben | tests/ArcadeProbes.test.ts | rejects malformed discovery selection |
| R-105 | Frühe Fundflächen | tests/SideDiscoveries0105.test.ts | places every ground interaction on a reachable authored surface |
| R-105 | Frühe Fundbelohnung | tests/SideDiscoveries0105.test.ts | completes each illustrated find only once |
| R-105 | Mittlere Fundwege | tests/SideDiscoveries0610.test.ts | keeps all landing stations geometrically reachable |
| R-105 | Späte Fundbilder | tests/LateDiscoveryIllustrations.test.ts | draws a finite themed find for discovery |
| R-106 | Doku-Links nach Checkout | tests/Documentation.test.ts | verlinkt nur Dateien |
| R-106 | Spieltitel und Figuren | tests/Documentation.test.ts | verwendet den Spieltitel |
| R-106 | Dokumentierte Standardphysik | tests/Documentation.test.ts | dokumentiert die Standardphysik |
| R-106 | Welt-Level-Zuordnung | tests/Documentation.test.ts | richtigen Level-IDs zu |
| R-106 | Fundfolge in Kampagnenreihenfolge | tests/Documentation.test.ts | genau einmal in Kampagnenreihenfolge |
| R-106 | Landungen in 11-1 | tests/Documentation.test.ts | erforderliche Anzahl an Landungen |
| R-107 | Gartenstücke und Ensembles | tests/GardenView.test.ts | uses exactly the 90 numbered illustrations |
| R-107 | Garten und Federkappe | tests/GardenView.test.ts | replays each complete ensemble |
| R-108 | Erreichbare Spielmomente | tests/GardenMomentRules.test.ts | findet für alle Level eine erreichbare feste Spielfläche |
| R-108 | Blüten und Apfelrennen | tests/GardenMomentRules.test.ts | setzt das Apfelrennen zurück |
| R-109 | Acht Formenräume | tests/TemporaryForms.test.ts | places each of the eight optional rooms |
| R-109 | Formenbewegung | tests/TemporaryForms.test.ts | provides glide, frog jumps |
| R-110 | Begegnungen | tests/GardenEncounters.test.ts | erkennt Schneemann, Krabbe, Roboter und Geist |
| R-110 | Belohnungen | tests/GardenEncounters.test.ts | bewahrt Belohnungen ohne Duplikate |
| R-110 | Perlenkammer | tests/GardenEncounters.test.ts | erlaubt einen vollständigen Sprungweg |
| R-110 | Ebbe und Flut | tests/GardenEncounters.test.ts | öffnet bei Ebbe und erlaubt Schwimmen zur Decke |
| R-111 | Frühe Bonusräume | tests/GardenEarlySetpieces.test.ts | setzt Fisch, Scholle und Gewitter |
| R-111 | Basaltbrücke | tests/GardenMiddleSetpieces.test.ts | starts cooling on a grounded valve press |
| R-111 | Zeitspur | tests/GardenLateSetpieces.test.ts | spielt die aufgezeichnete Strecke |
| R-111 | Drehzimmer | tests/GardenLateSetpieces.test.ts | dreht die Schwerkraft über alle vier |
| R-007 | Perlenkammer | e2e/room-escape.test.ts | one Escape returns from the Perlenkammer |
| R-007 | Kleinplanet | e2e/room-escape.test.ts | one Escape returns from the Kleinplanet |
| R-007 | Zurück auf Touch | e2e/room-escape.test.ts | touch Back closes an open room |
| R-019 | Lokaler Zähler in 1-5 | e2e/campaign-rules.test.ts | terrace trial counts local finds |
| R-024 | Kein Sieg durch N | e2e/campaign-rules.test.ts | skipping gives no bonus |
| R-081 | Mitgebrachte Pilze und Neustart | e2e/campaign-rules.test.ts | terrace trial counts local finds |
| R-102 | Vorschau mit Gartenstück | tests/GoalPreview.test.ts | shows the newly earned garden piece |
| R-107 | Gartenzugang am Desktop | e2e/magic-garden.test.ts | desktop garden gate opens by click |
| R-107 | Gartenzugang im Querformat | e2e/magic-garden.test.ts | touch garden gate fits beside the diary |
| R-107 | Kleine Handybildschirme und Vollbildtaste | e2e/magic-garden.test.ts | short landscape keeps all menu actions clear of fullscreen |
| R-107 | Gartenmotiv im Menü | e2e/magic-garden.test.ts | garden gate shows an earned piece |
| R-112 | Levelwahl | e2e/menu-keyboard.test.ts | desktop arrows choose a level |
| R-112 | Touchmenü mit Tastatur | e2e/menu-keyboard.test.ts | arrows move focus |
| R-112 | Neuversuch | e2e/menu-keyboard.test.ts | R retries the failed level |
| R-113 | Sprunghilfe | tests/HillJumpGuide.test.ts | zeigt die Sprunghilfe erst nach zwei kurzen Sprüngen |
| R-114 | Wolkenbruch | tests/EarlyScenes.test.ts | marks the permanent lower cloud |
| R-114 | Eichel | tests/MiddleDirection.test.ts | drops a leading acorn |
| R-114 | Waldgabel | tests/CanopyFork.test.ts | opens the canopy at the upper fork |
| R-114 | Fallspur | tests/EarlyScenes.test.ts | telegraphs the actual falling lane |
| R-114 | Sichtbarer Pfeil | tests/EarlyScenes.test.ts | keeps the warning visible on a moving phone camera |
| R-115 | Klippe und Laterne | e2e/early-recovery.test.ts | cliff exit catches a shortened jump |
| R-113 | Kurze und lange Sprünge in Phaser | e2e/campaign-rules.test.ts | two short jumps reveal the hill hint |
| R-115 | Sprung aus der Kryptagrube | e2e/early-recovery.test.ts | both sizes can jump out of the crypt pit |
