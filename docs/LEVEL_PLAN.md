# Level Design Plan: Vielfalt statt Gleichförmigkeit

[Zum Verbesserungsplan für Milli](#verbesserungsplan-für-milli)

Bodengegner erhalten beim Laden eine Fußposition auf sichtbaren Flächen. In 4-5 bleiben alle 17 Wächter auf Schnee und Eis. Die Laufzeitprüfung steht in `e2e/enemy-ground.test.ts`.


## Pilzsuche in allen 15 Welten

Die 90 Level behalten ihre Wege und Sammelpositionen. Pro Level mit Pilzen wird der Fund nahe 65 % der Levelbreite zum Goldpilz. Er bleibt optional als Bonus und zählt einfach zum Sammelziel. Die Sorten wechseln von Honighütchen auf der Blumenwiese bis zu Kronenpilzen in der Königsburg. Die vormals als Fahnen und Röhren beschriebenen Ziele und Übergänge sind jetzt Häuser und hohle Baumstämme.

## ✅ Phase 1: DRY - Helfer zentralisieren (ABGESCHLOSSEN)

`helpers.ts` erweitert um:
- `gapWithPlatforms(S, startX, baseY, gapWidth, count)` - gestaffelte Plattformen über eine Lücke
- `pipeSection(S, startX, y, count)` - Pipe + PipeTop an regelmässigem Abstand
- `verticalClimb(S, startX, baseY)` - symmetrischer 7-Schritt-Bogen

Alle Biome-Dateien nutzen diese Helfer.

---

## ✅ Phase 2: 6 Level-Typen pro Biome (ABGESCHLOSSEN)

| Level | Typ | Struktur |
|-------|-----|----------|
| **1** | Tutorial | Linear: Ground → Ziel. Wenig Gegner, viel Platz zum Üben |
| **2** | Gap-Strecke | 4-5 große Lücken-Sektionen + 2-3 moving platforms dazwischen |
| **3** | Röhren-Labyrinth | 5-8 Pipe-Sektionen, viele Spechte, vertikale Pipe-Ausgänge |
| **4** | Vertikal-Kletterer | 3-4 verticalClimb Sektionen, Plattformen in vielen Höhen |
| **5** | Gegner-Horde | 15-20 Gegner, einfachere Plattformen, Kampf-Fokus |
| **6** | Biome-Finale | Einzigartige Challenge pro Biome (s. Phase 3) |

---

## ✅ Phase 3: Finale-Level pro Biome (ABGESCHLOSSEN)

| Biome | Level 6 Name | Mechanik |
|-------|-------------|----------|
| **grasslands** | Grasslands Dash | Windböen (seitlicher Schub alle 3s) |
| **desert** | Desert Finale | Fallende Hindernisse (Feuerbälle von oben) |
| **water** | Water Finale | Steigendes Wasser von unten |
| **ice-snow** | Frozen Finale | Fallende Eiszapfen |
| **sky-clouds** | Cloud Islands Finale | Bröckel-Plattformen |
| **forest** | Forest Finale | Fallende Äste |
| **village** | Village Finale | Windböen |
| **beach-island** | Beach Finale | Steigende Flut |
| **factory** | Factory Finale | Fallende Hindernisse |
| **volcano-lava** | Krater-Finale | Steigende Lava (0.4px/Frame) |
| **haunted-mansion** | Haunted Finale | Fallende Hindernisse |
| **ruins** | Fallender Tempel | Bröckel-Plattformen (800ms, 3s Respawn) |
| **canyon-base** | Felssturz-Finale | Bröckel-Plattformen |
| **space-star** | Space Finale | Bröckel-Plattformen |
| **castle-final** | Final Boss Arena | Bosskampf (HP-Bar, Projektile, Arena-Wände) |

---

## ✅ Phase 4: Biome-Mechaniken (ABGESCHLOSSEN)

| Biome | Mechanik | Implementierung |
|-------|----------|----------------|
| **ice-snow** | Rutschige Eisflächen | Nur `ice` bei Bodenkontakt: Beschleunigung/Trägheit, zeitnormierte Reibung ×0.96; Schnee bleibt griffig |
| **water** | Schwimmen | Gravity 600, Aufstieg −250 px/s, Absprung am Wasserspiegel −800 px/s, Drift ×0,95 |
| **space-star** | Low-Gravity | world gravity = 1000 |
| **sky-clouds** | Wind + Bröckel | Wind in Finale, Background-Animation |
| **volcano-lava** | Lava-Schaden | `lava` nicht in SOLID_TYPES, Kollision → `die()` |
| **Alle Finals** | s. Phase 3 | Individuelle Mechanik pro L6/L12/L18/.../L90 |

---

## ✅ Phase 5: Secret Rooms (ABGESCHLOSSEN)

- **15 Secret Rooms** (eines pro Biome, im 1. Level)
- Bestehend aus 1 Plattform + 3–5 Coins + optionalem QB
- Erreichbar per Sprung innerhalb MAX_PRACTICAL_JUMP (585px)

---

## 🟡 Phase 6: Level-End-Varianten (TEILWEISE UMGESETZT)

| Typ | Beschreibung | Status |
|-----|-------------|--------|
| **Flaggen-Ziel** | Standard: Flagge am Ende des Levels (aktuell) | ✅ |
| **Boss-Ziel** | Boss besiegen → Flagge erscheint | ✅ (L90) |
| **Pilze-Tor** | X Pilze gesammelt → Tor öffnet sich (`coinGoal` in LevelData) | ✅ (25 Level) |
| **Zeit-Tor** | Ziel entsperrt erst nach X Sekunden (`timeGate`) | ✅ (L47 beach, L53 factory) |
| **Multi-Goal** | Mehrere Ziele mit unterschiedlichen Punktwerten (`goals`) | ✅ (L12 desert, L48 beach, L53 factory) |

---

## ✅ Phase 6b: Neue Level-Elemente (ALLE 15 Biome, ABGESCHLOSSEN)

Implementiert (Engine: GameScene/helpers/config, Tests: NewElements + PilotElements + ElementMix):

| Element | Daten | Mechanik |
|---------|-------|----------|
| **Sprungfeder** | `springs: {x,y}[]`, y = Plattform-Oberkante | Launch `SPRING_VELOCITY -1350` (~455px), Bonus-Element (Solver-agnostisch) |
| **Stachel-Falle** | `spikes: {x,y}[]`, y = Oberkante − 8 | Overlap → Tod; Design-Regeln: ≥96px zu QBs/Goal, ≥150px zu playerStart, max 24px breit |
| **Zerstörbare Bricks** | 'brick'-Plattform | große Milli zerbricht von unten (+50); load-bearing Bricks wobble statt brechen (`isBrickLoadBearing`) |
| **Pilz-Tor** | `coinGoal: number` | Goal gesperrt bis X Coins, HUD-Hint |

**Rollout ABGESCHLOSSEN**: Alle 15 Biome (90 Level) mit Element-Mix (≥3 Plattform-Typen, variierte Moving-Plats, Coin-Muster, Gegner-Mix, 0-4 Spikes, 1-2 Springs, 1-2 coinGoal-Level pro Biome). L90-Bossarena elementefrei. Runtime-E2E: `e2e/elements.test.ts` (Springs, Spikes, Bricks, Coin-Gate + Stomp-Regression). Globaler Invariant-Test: `tests/ElementMix.test.ts`.

---

## 🔜 Phase 7 (geplant): Difficulty Scaling

- Enemy-Dichte erhöht sich pro Biome (je weiter, desto mehr Gegner)
- Moving-Platform-Geschwindigkeit steigt
- Zeitbonus sinkt (~200 → ~100)

---

## 🔜 Phase 8 (geplant): Power-Up-Balance

- Zauberstab in späteren Biomen häufiger
- Stern-Spawn-Rate anpassen
- Große-Milli-Pflichtpassagen (enge Röhren)

---

## 🔜 Phase 9 (Vorschlag): Level-Vielfalt — Befund & Massnahmen

### Befund (Ist-Stand, 90 Level)

- **Ein Rezept für alle**: Jedes der 15 Biome nutzt exakt dieselbe 6-Typen-Abfolge (Tutorial/Gap/Röhren/Vertikal/Horde/Finale) — Unterschiede nur über Plattform-Textur und Boden-y.
- **Eine Geometrie**: Pro Level ein Boden-y + feste Offsets (Ground h=40, Coins ≈ y−50 im 200px-Raster, Gegner/Deko y−40, Gap-Stufen −60/−80/−100). Keine Terrassen, Senken, Plateaus; nur achsenparallele Rechtecke.
- **Helfer-Wiederholung**: `gapWithPlatforms` >180×, `pipeSection` >45×, `verticalClimb` 19× mit jeweils identischer Geometrie. Extremfälle: sky L30 23× identische Brücken (`sky-clouds.ts:525-588`), forest L33 11× Gap + 6× Pipe (`forest.ts:208-250`), haunted 832 fast identische Bridge-Bricks, village L39 13× Gap (`village.ts:227-266`).
- **Biom-Mechanik unsichtbar**: water L13–15 liegen mit Ground y=500 oberhalb der Schwimmgrenze (`body.y > 500`); ice nur globaler Rutsch, `ice`-PlatformType 0× genutzt; factory-Conveyor reine Deko; space Low-Gravity geometrisch ungenutzt; castle-Arena nur L90.
- **Auto-Fix als Krücke**: `ensureSolvable()` patcht in der Stichprobe 13/24 Leveln Plattformen nach (u. a. castle L87 +4, ruins L72 +4) — die Level sind as-authored nicht vollständig solvable gebaut.

### Massnahmen

**Stufe 1 — Leveldaten (kein Engine-Risiko, Solver/Invarianten bleiben)**
- Pro Biom eigene 6 Archetypen statt globalem Rezept (z. B. water: Tauchgang/Strömung/Luftblasen/Grotte; factory: Förderband/Aufzug/Maschinenraum; ice: Rutschbahn/Eishöhle/Gletscherspalte).
- Terrain statt Linie: Terrassen, Plateaus, Senken, Gruben mit Rändern; Plattformbreiten 40–400px, Höhenstaffel 40–250px statt fixem 20px-Raster.
- Helfer entzerren: `gapWithPlatforms` mit Varianten (Breiten, dy-Muster, Typ-Mix) parametrisieren; neue Helfer `staircase`, `plateauSection`, `pitFloor`, `twoTierSection`, `islandCluster`, `zigzagClimb`, `overhang`.
- Dramaturgie: Spannungsbogen pro Level (ruhig → Hindernis → Belohnungsinsel → Eskalation → Finale), Risiko-Belohnung (High-Risk-Coins), Wahrzeichen pro Level.
- Coins entlang der Sprunglinie (Bögen, Rauten, Trails); Gegner als Wächter auf Plattformen, Patrouillen, Ambushes statt y=510-Linie.

Spannungsbogen, Wahrzeichen, Risiko-Belohnung sind qualitative Designziele — sie werden bei Reviews manuell geprüft, ohne automatisierten Test.

**Stufe 2 — Daten + kleine Engine-Erweiterungen (mit Tests)**
- `ice`-PlatformType nutzen → Rutschen nur auf Eisflächen statt global.
- Crumble als LevelData-Feld statt Level-ID; Bugfix, damit L30/L78/L84 tatsächlich bröckeln.
- RisingWater für L18/L48 aktivieren (Movement generalisieren statt nur id 60).
- Conveyor-Kraft (vX-Boost) für factory-Level.
- `hidden`/`brick_secret`/`brick_multi` in Daten nutzen (Engine-Code existiert, 0× verwendet).
- `oneup` in QBs, mehr `circular`-Moving-Plats; totes `goals`-Feld nutzen (Multi-Goal) oder entfernen.

**Stufe 3 — grössere Features (optional)**
- Checkpoints ab width >= 16000 (Pflicht), Wind-/Wasser-Zonen als LevelData, Multi-Goal/Zeit-Tor, Schlüssel/Türen, Kanonen.

### Umsetzungsspezifikation (Rollout)

**Status**: ABGESCHLOSSEN — Engine + Typen + Tests + alle 15 Biome umgebaut. Verifikation: `tests/Phase9Features.test.ts` (28 Tests), `tests/BiomeAudit.test.ts` (scoped pro Biom), `tests/ElementMix.test.ts`, `LEVEL_PLAN.md`-Spezifikation unten.

**Neue LevelData-Felder** (alle optional, Solver-agnostisch, dürfen nie Pflichtweg sein):
`checkpoints`, `windZones`, `waterZones`, `keys`, `doors`, `cannons`, `timeGate`, `rising` (Flut `kind: 'water'` reitbar/nicht tödlich, nur Lava `kind: 'lava'` tötet), `fallingHazards` (fallende Hindernisse-Finale, `{ intervalMs? }`); Plattform-Extras `crumble`, `conveyor`; `PlatformType` 'ice'; nutzbar: `hidden`, `brick_secret`, `brick_multi`; QB-Inhalt `oneup`; `goals` (Multi-Goal).

**Helfer v2** (`helpers.ts`, absolute Koordinaten, `baseTop` = Oberkante des Bodens):
- `seg(l, r, top, h, type)` — Segment aus linker/rechter Kante + Oberkante (gemeinsame Basis mehrerer Biome-Dateien)
- `staircase(startX, baseTop, steps, rise=70, width=140, gapX=40, type)`
- `plateauSection(startX, baseTop, specs[{dx,dy,w,h?,type?}])`
- `pitFloor(pitStart, baseTop, pitWidth, pitDepth=160, type)` — Grubenboden; die umliegende Erde bildet die Ränder
- `twoTierSection(startX, baseTop, length, lowerType?, upperType?)` — obere Route bei baseTop−160
- `islandCluster(startX, baseTop, specs[{dx,dy,w,type?}])`
- `zigzagClimb(startX, baseTop, steps=6, rise=90, width=110, swing=130, type)`
- `overhangSection(startX, baseTop, width, gapStart, gapWidth, type)`
- `coinArc(cx,cy,count=5,radius=70,height=70)`, `coinDiamond(cx,cy,size=60)`, `coinTrail(x1,y1,x2,y2,count)`, `coinLadder(x,yBottom,yTop,count=5)`
- `createCrumblePlat(x,y,w,h,type)`, `createConveyorPlat(x,y,w,h,type,dir,speed=80)`, `createIcePlat(x,y,w,h)`
- `createCheckpoint(x,y)`, `createWindZone(x,y,w,h,strength=140,intervalMs=3000)`, `createWaterZone(x,y,w,h)`, `createKey(x,y)`, `createDoor(x,y,w,h)`, `createCannon(x,y,dir,intervalMs=2500,speed=260)`
- `gapWithPlatforms(..., opts { widths?, dy?, types?, xOffsets? })` — für variierte Gap-Treppen

**Physik-Limits (sichere Design-Werte)**:

| Gravity (Biome) | max. Aufstieg | horizontal bei Δy=0 | Sicher planen |
|-----------------|---------------|---------------------|---------------|
| 1000 (space-star) | ~405px | ~515px | ≤330px hoch, ≤420px weit |
| 1200 (water) | ~335px | ~425px | ≤280px hoch, ≤350px weit |
| 1500 (sky-clouds, beach-island) | ~270px | ~335px | ≤220px hoch, ≤280px weit |
| 2000 (Standard) | ~200px | ~245px | ≤160px hoch, ≤210px weit |
| 2200 (volcano-lava) | ~185px | ~220px | ≤140px hoch, ≤190px weit |

Abwärts ist bis 1000px Fallhöhe immer möglich. Bei `body.y > 500` schwimmt der Spieler (water-Biom) bzw. in `waterZones`.

**Biom-Archetypen + Pflicht-Elemente** (Reihenfolge pro Biom frei, keine globale Schablone):

| Biom | 6 Archetypen (Vorschlag) | Pflicht |
|------|--------------------------|---------|
| grasslands | 1 Tutorial, 2 Hügel & Gruben, 3 Röhren & Geheimnisse, 4 Kletterpartie, 5 Horde, 6 Wind-Dash-Finale | Wind-Zonen, Checkpoints in langen Leveln (width >= 16000) |
| desert | 1 Dünen-Tutorial, 2 Sandsturm-Schlucht, 3 Pyramiden-Labyrinth, 4 Oasen-Kletterer, 5 Skorpion-Horde, 6 Pharaonen-Finale | Wind-Zonen, Keys+Doors (Bonusraum), Multi-Goal |
| water | 1 Lagunenpfad, 2 Tiden-Tunnel, 3 Korallen-Labyrinth, 4 Tauchgang, 5 Tiefsee-Horde, 6 Mariana-Finale | Water-Zonen, Rising-Water (L18) |
| ice-snow | 1 Schneepfad, 2 Gletscherspalten, 3 Eistunnel, 4 Gipfelsturm, 5 Polarhorde, 6 Eiszeit-Finale | Ice-Plattformen (≥2 Level) |
| sky-clouds | 1 Wolkenhopser, 2 Windkanal, 3 Wolkenröhren, 4 Himmelsleiter, 5 Luftschlacht, 6 Wolkenfinale | Crumble (L30), Wind-Zonen |
| forest | 1 Waldweg, 2 Lichtungssprünge, 3 Wurzel-Labyrinth, 4 Baumkronen, 5 Käferhorde, 6 Wipfelpfad | Crumble-Äste (optional), Vertikalität |
| village | 1 Dorfplatz, 2 Marktweg, 3 Kanalisation, 4 Schornsteine, 5 Stadthorde, 6 Dach-Rennen | Wind-Zonen, Keys+Doors, Checkpoints |
| beach-island | 1 Strandspaziergang, 2 Boardwalk, 3 Palmenhain, 4 Klippenkletterer, 5 Riff-Horde, 6 Flut-Finale | Water-Zonen, Rising-Water (L48) |
| factory | 1 Maschinenhalle, 2 Stahlträger, 3 Rohrwerk, 4 Schornstein-Aufzug, 5 Roboterhorde, 6 Förderband-Finale | Conveyor (≥2 Level), Cannons |
| volcano-lava | 1 Lavasteg, 2 Magmasprünge, 3 Obsidianröhren, 4 Kraterkletterer, 5 Aschesturm-Horde, 6 Eruptions-Finale | Rising-Lava (L60), kurze präzise Sprünge |
| haunted-mansion | 1 Eingangshalle, 2 Spiegelsäle, 3 Geistertreppen, 4 Verlies, 5 Banshee-Horde, 6 Krypta-Finale | Keys+Doors, hidden/secret Bricks |
| ruins | 1 Ausgrabung, 2 Tempelbrücken, 3 Säulengänge, 4 Stufenpyramide, 5 Wächter-Horde, 6 Fallender Tempel | Crumble (L72), Keys+Doors, hidden |
| canyon-base | 1 Abgrundpfad, 2 Felsspalten, 3 Windkanäle, 4 Kletterwände, 5 Adlerhorde, 6 Felssturz-Finale | Crumble (L78), Wind-Zonen, Cannons |
| space-star | 1 Orbit, 2 Asteroidenfeld, 3 Raumstation, 4 Satelliten-Kletterer, 5 UFO-Horde, 6 Nova-Finale | Crumble (L84), Low-Gravity-Weiten nutzen |
| castle-final | 1 Burghof, 2 Zugbrücke, 3 Kerkerkanäle, 4 Turm-Kletterer, 5 Boss-Horde (L89 coinGoal 33), 6 Bossarena (L90) | Cannons, Keys+Doors |

**Harte Pins** (dürfen nicht verändert werden):
- grasslands L1: genau 1 Spring, 0 Spikes, Geheim-Plattform exakt (520,400), `pipeWarps` behalten
- grasslands L3: zerbrechbarer Brick exakt (1950,420)
- grasslands L5: `coinGoal: 25`
- desert L10: `coinGoal: 30`
- desert L11: 15–20 Gegner inkl. crab, robot, hedgehog
- village L37: load-bearing `brick` exakt (2400,650)
- Pilot L1–L12: ≥5/6 Level je Biom mit Spring; vertikale UND circulare Moving-Plats; Spikes-Regeln

**Element-Regeln**: Spikes max 4/Level, ≥100px zu QBs, ≥96px zu Goal, ≥150px zu playerStart, immer auf solider Plattform; Springs exakt auf Plattform-Oberkante; coinGoal ≤ Coins; ≤3 coinGoal-Level/Biom; Bricks nur zerbrechbar, wenn `isBrickLoadBearing` false (Tests prüfen das). Checkpoints sind ab width >= 16000 Pflicht (BiomeAudit-Schwelle). Kein Level darf nach dem Umbau noch `ensureSolvable`-Flickwerk nötig haben (as-authored traversierbar bauen).

### Bugs/Inkonsistenzen (unabhängig von Phase 9 fixen)

| Bug | Beleg |
|-----|-------|
| forest L33: `goal.x=11100` > `width=9200` → Ziel ausserhalb der Kamera-Bounds | `forest.ts:201,341` |
| Crumble L30/L78/L84 wirkungslos (Update nur für id 72) | `GameScene.ts:1188` |
| RisingWater L18/L48 wirkungslos (Movement nur für id 60) | `GameScene.ts:1178` |
| AGENTS.md-Zuordnung falsch: L66=haunted, L72=ruins, L78=canyon, L84=space | `src/data/levels/index.ts` |

---

## Aufwand-Schätzung (Ist-Stand)

| Phase | Level | Code | Status |
|-------|-------|------|--------|
| **1: DRY** | 0 (cleanup) | helpers.ts + 7 Dateien | ✅ |
| **2: 6 Typen** | 90 | 14 Dateien | ✅ |
| **3: Finale-Level** | 15 | GameScene.ts | ✅ |
| **4: Mechaniken** | 0 | GameScene.ts | ✅ |
| **5: Secret Rooms** | 15 | 15 Level-Dateien | ✅ |
| **6: End-Varianten** | 5-10 Level | GameScene.ts | 🔜 |
| **7: Difficulty** | 0 | GameScene.ts | 🔜 |
| **8: Balance** | 0 | GameScene.ts | 🔜 |
| **9: Vielfalt** | 90 | 15 Level-Dateien + helpers.ts + GameScene + Tests | ✅ |

## Klassischer Einstieg (aktuell)

L1 erhält unter der bisherigen Hügelroute einen sicheren Bodenlauf, zwei Brick–Frageblock–Brick-Gruppen und eine massive vierstufige Treppe mit Pilzbogen vor der Flagge. Die Hügel bleiben als höhere Belohnungsroute erhalten. Geheim-Plattform, Warp-Röhren, genau eine Feder und null Stacheln bleiben erhalten. Sprint ist optional; alle Level bleiben ohne Sprint lösbar.

## Phase 10 — Landschaft und Spielrhythmus (umgesetzt)

Alle 90 Level wurden überarbeitet und erneut mit strenger Ballistik geprüft. Bestehende Pins, individuelle Finale-Mechaniken und biomeigene Gravitation bleiben erhalten.

| Gruppe | Änderungen |
|--------|------------|
| Welt 1 (L1–6) | Massive Erdflächen, gestaffelte Gegnerrollen, Bonusnischen; L2 auf 7300 px und sechs frühe Gegner reduziert. |
| Naturwelten (L7–48) | 42 einzeln kuratierte Belohnungs-/Ruheanker in `naturePolish.ts`; geschützte untere Wege, tiefere Landschaftsfundamente, natürliche Gegnerbesetzung, zusätzliche Nischen L7/L31. |
| Herausforderung (L49–89) | Individuelle Ruheinseln und entzerrte Gegnerwellen, 27 kleine Entdeckungen, massive Fundamente, Kammern L61/L67/L85, Rettungswege L50/L55. |
| Finale (L90) | Kompakte 7600-px-Arena, ein Boss, Bodenweg mit wieder erhältlichen Zauberstäben und gesperrter Flagge bis zum Sieg. |

Die sechs zu hoch angelegten Bonusplattformen in L73/L74/L75/L76/L86/L89 liegen jetzt 160 px über ihrer Bodenroute und sind ohne Feder erreichbar; Pilze wurden angepasst. Optionale Checkpoints sind auch in kurzen Leveln zulässig, ab width >= 16000 bleiben sie Pflicht. Lösbarkeit umfasst Ziel und Bonusplattformen; der Auto-Fixer darf nichts ergänzen.

## Phase 11 — zusätzliche Figuren und optionale Entdeckungen

24 kuratierte Level erhalten über `classicExpansion.ts` 21 ersetzte Gegnerspawns (Flügelschnecke, Panzerkäfer, Bombe), vier Lianen, vier langsame Feuerarme und sechs Rotmünzen-Challenges. L1/L2/L11/L90 bleiben unverändert. Bestehende Gegner werden gezielt ersetzt statt die Gegnerdichte pauschal zu erhöhen.

- Lianen: L4, L31, L34, L37; freie Kletterkorridore neben vorhandenen Bonuskanten, keine neue Pflichtplattform.
- Feuerarme: L49, L55, L67, L85; überschaubare Drehgeschwindigkeit und freier Bodenweg unter dem gesamten Kreis, Abstand zu Start, Checkpoint und Ziel.
- Rote Ringe: L10, L16, L19, L25, L43, L61; zusammenhängende sichere Plattformen, 6–8 Pilze, Reaktionsreserve im Zeitlimit, wiederholbar nach Ablauf, einmalige Erfolgsbelohnung.
- Alle 90 Ziele und Bonusplattformen bleiben mit tatsächlicher Ballistik ohne neue Elemente und ohne Auto-Fixer erreichbar.

## Phase 12 — Bilderbuchoptik

Alle 15 Biome erhalten je sieben neue Hintergrundebenen mit eigener Motivfamilie: Blütenbäume, Kakteen, Korallen, Schnee, Wolken, Wald, Pilzhäuser, Palmen, Spielzeugfabrik, Vulkane, Spukhäuser, Ruinen, Canyon, Planeten und Burg. Runde Figuren und Objekte, weiches Licht und helle Menükarten vereinheitlichen die Darstellung. Alle 90 Level behalten ihre Geometrie, Gegnerpositionen, Bonuswege und physikalische Lösbarkeit.

## Phase 13 — echte Levelidentitäten (zwölf Rewrites umgesetzt)

Referenzanalyse, Vorher-/Nachher-Metriken und Geometrieübersicht: [LEVEL_VARIETY_ANALYSIS.md](LEVEL_VARIETY_ANALYSIS.md). Die globale Sechs-Slot-Folge ist für künftige Rewrites kein Ziel mehr. Zwölf Level besitzen vollständig neue Hauptwege, die übrigen 78 bleiben unverändert.

- L8 Schluchtabstieg; L14 drei Korallenbecken mit Luftgalerien; L20 Eisfelder mit Schneeinseln.
- L28 kompakter 2200×2800-Wolkenturm mit 2340 px Aufstieg; L32 lange Wald-/Baumkronenverzweigung; L38 Dächer und zwei Innenhöfe.
- L44 zwei Buchten; L50 dreigeschossiger Maschinenweg mit Richtungswechseln; L58 Kraterabstieg.
- L62 verbundene Geistersäle; L74 oberes/unteres Felsband; L80 fünf große Orbitinseln.

Die Rewrites liegen in `src/data/levels/variety/{nature,challenge,vertical}.ts` und werden nach der bisherigen Biome-Politur/Klassik-Erweiterung über `applyLevelIdentity()` vollständig eingesetzt. Alle veralteten Elementkoordinaten entfallen. Zwölf Level brauchen keinen Mover und keine Pflichtfeder; L8 bewahrt die Pilot-Feder-Verteilung. Die früheren Landmark-Tests gelten nur noch für die nicht ersetzten Wege; neue Tests prüfen die neuen Hauptwege.

Die zwölf Level erlauben Rückwärtskamera (`cameraMode: 'bidirectional'`), damit Hin-/Rückwege sichtbar bleiben. Direkte Steuerung, alle harten Pins, finale Mechaniken und die 90-Level-Struktur bleiben erhalten. Neue Sonderaktionen sind weiter optional. Unit-/Biome-Tests und abgetastete Sprungkurven prüfen die Lösbarkeit; neue Runtime-Tests sind vorbereitet, echte Browser-Playtests wegen lokaler Server-Sperre noch offen.

## Zielkontakt in Pilztor-Leveln

L1-5 behält `coinGoal: 25`. Die Fahne erkennt auch bei fehlenden Pilze Kontakt und erklärt die Sperre im HUD und direkt am Ziel. In Pilztor-Leveln folgt die Kamera nach links, damit Pilze nachgeholt werden können. Nach erfüllten Bedingungen löst erneuter oder andauernder Kontakt den normalen sicheren Abschluss aus. Kein Geometrieumbau für diesen Fix.

## Phase 14 — sechs weitere Hauptwege (umgesetzt)

L9/33/68/70/86/87 ergänzen die erste Welle. Damit sind 18 von 90 Leveln vollständig umgebaut, 72 behalten ihre bisherigen Hauptwege.

| Level | Hauptidee | Geometrie |
|---|---|---|
| L9 (2-3) | In der Pyramide hin, zurück und zur Sonnenterrasse | 3560×1500, innere Etagen und offene Treppenwells |
| L33 (6-3) | Wurzelkammern und offene Lichtungen | 4480×1120, niedrige Gänge und getrennte Dachbelohnungen |
| L68 (12-2) | Tempelhöfe unter Steinarkaden | 4800×1320, breite Innenhöfe und oberer Säulenweg |
| L70 (12-4) | Versunkene Stufenpyramide | 4600×1740, 900 px Abstieg und konzentrierter Ausstieg |
| L86 (15-2) | Zugbrücke oder Burggraben | 4680×1440, exponierter oberer und geschützter tiefer Weg |
| L87 (15-3) | Kerkerkammern und Lichthöfe | 3780×1460, verbundene Räume und abschließender Rückweg |

Dateien: `variety/interiors.ts`, `temples.ts`, `fortress.ts`. Neue Wege bleiben ohne Federn/Mover/Sonderaktionen lösbar; L9 behält eine optionale Feder für die Pilotverteilung und einen Panzerkäfer. Die gemeinsamen Rollout-/Kollisionsprüfungen und E2E-Spawns decken alle 18 Identitäten ab. Frühere harte Pins und Einführungen bleiben erhalten.

## Phase 15 – Reaktive Welten

Welt 1-1 enthält eine optionale Blütentreppe über dem bestehenden Bodenweg. Die Einzelentwürfe für alle 90 Level, die Reihenfolge der Umsetzung und die Freigabekriterien stehen im [Spielplan für lebendigere Welten](WONDER_SPIELPLAN.md).

Die reaktiven Kulissen sind kampagnenweit eingebaut. Die aktuelle Liste der individuellen Szenen und die ausstehenden Spielproben stehen im [Spielplan](WONDER_SPIELPLAN.md).

Die Module `WorldScenes0105`, `WorldScenes0610` und `WorldScenes1115` ergänzen optionale Kontaktfolgen für L1–89. Sie nutzen Spielzeit und tatsächliche Spielerzustände. Die Bossarena in L90 behält ihren bestehenden Ablauf. Die konkreten Aufgaben und verbleibenden Unterschiede zu den Entwürfen stehen in den verlinkten Regieplänen.

Die Terrain-Texturen verwenden native Materialflächen mit eigenen Schichten, Fugen, Kristallen oder Spuren. Die Darstellung verändert keine Kollisionskörper.

Freie Terrain-Ecken werden visuell abgerundet. An verbundenen Flächen bleiben die Übergänge geschlossen. Bewegliche Plattformen und Kontaktplattformen nutzen dieselbe Rundung. Sehr große Flächen behalten ihre wiederholte Textur und erhalten eine geometrische Maske. Die Kollisionsmaße bleiben erhalten.

## Erreichbarkeit und Rückwege

Die Kampagnenprüfung sucht von jedem Start einen Weg zur Hauptfahne, ohne Lava oder versteckte Blöcke als Trittflächen zu verwenden. Sie prüft Bonusfahnen, den Weiterweg ab jedem Checkpoint und einen freien Respawn für die große Figur. Reguläre bewegliche Plattformen sind Teil dieser Prüfung. Für die Kontaktplattformen und die eigens gebauten Abzweige prüfen zusätzliche Tests Landungen und Rücksprünge mit abgetasteten Sprungbahnen.

In 10-2 führt eine tiefe Basaltspur über den ersten Lavasee. In 3-5 steht der Checkpoint neben der Röhre, in 11-6 auf der ersten Treppenstufe. Die Wasseroberflächen in 8-2 liegen hoch genug, um aus beiden Buchten auf die Ufer zu kommen.

### Übergänge in der Fabrik

In 9-3 liegen feste Wartungsstufen zwischen unterer Galerie und oberer Rohrebene. Tiefere Laufstege fangen Fehlversuche am Einstieg und an der Rohrgalerie ab. 9-4 erhält feste Stufen an drei Aufzugsschächten. In 9-6 verbinden feste Tritte die Förderbandebenen.

### Feste Wege in weiteren Welten

In den 24 geprüften Levels mit Lücken auf der festen Hauptroute sind neue Tritte und Zwischenpodeste eingebaut. In Wolkenland und Dorf ergänzen sie die Wolkeninseln, Kanalsohlen und Dächer. Im Vulkan und in den Ruinen verbinden sie Lavaufer und Tempelabsätze. In Canyon und Weltraum führen feste Felsvorsprünge und Wartungsdecks an beweglichen und bröckelnden Passagen vorbei.

Der globale Test prüft alle 90 Hauptwege vom Start und von jedem Checkpoint bis zur tragenden Fläche der Zielfahne. Für diese Prüfung werden bewegliche und bröckelnde Plattformen, Lava und versteckte Blöcke aus der Wegsuche entfernt. Abgetastete Sprungbahnen prüfen zusätzlich ausgewählte Übergänge mit den Körpermaßen beider Figurgrößen.

## Nächster Entwurf für alle 90 Level

Der [Regieplan](LEVEL_REGIE.md) ergänzt die reaktiven Szenen um konkrete Spielaufgaben auf dem Hauptweg, visuelle Höhepunkte und freiwillige Entdeckungen. Die ersten drei Pilotabschnitte in 1-1, 6-2 und 9-2 sind eingebaut. Die Beobachtungen aus den automatisierten Spielproben stehen im Regieplan.


### Ausbau der ersten fünf Welten

Die nächste Ausbaustufe ergänzt Wüsten-, Wasser- und Eisszenen sowie neue Wegstücke auf Wiese und im Wolkenland. Die Wüstenüberarbeitung wird nach den bestehenden Hauptweg-Rewrites angewendet. 4-6 löst Eiszapfen im ersten Abschnitt durch Betreten aus und behält später die angekündigten fallenden Gefahren. Die Wasserfontäne in 3-6 verwendet einen regulären beweglichen Träger. Details und der offene Spielabgleich stehen im [Spielplan](WONDER_SPIELPLAN.md).

### Ausbau der Welten 6–10

Nach den bestehenden Hauptweg-Rewrites formen 24 individuelle Profile Bodenstücke um. Die Profile erhalten Material und Anschlusshöhen und versetzen bodennahe Objekte mit. Die vorhandenen vollständigen Rewrites bleiben unberührt. `MiddleDirection` ergänzt Szenen an den optionalen Kontaktstrecken. Die Eichel in 6-1 trägt nach dem Rollen, ein Panzer kann in 6-5 den hohlen Stamm treffen, und in 6-6 warnt fallendes Laub vor einem Ast. Die einzelnen Zielbilder und offenen Spielproben stehen im [Regieplan](REGIE_06_10.md).

`MiddleMovingLandmarks` macht die Kokosnuss in 8-3, die Kabinen in 9-4 und die Flöße in 10-2 begehbar. Feste Wege bleiben erreichbar. `RisingBuoys` bindet die Bojen in 8-6 an die steigende Wasseroberfläche.

In 8-3 trägt die Kokosnuss während des Falls. Unter den ersten Inseln liegt ein Rettungsstrand mit Sandtritten zum Aufstieg. Feste Sandstücke schließen die Übergänge. Unter den Zickzack-Tritten führt ein Stein zurück zum Ufer. Die hohe Plattform lässt Sprünge von unten zu.

Die ersten Aufstiege in 1-4, 4-4 und 8-4 haben einen festen unteren Rückweg. In 2-5, 8-1 und 13-3 fangen tiefer liegende Flächen verfehlte Sprünge auf. In 11-1 ist die Hallenlücke geschlossen. Die oberen Tritte bleiben erreichbar. `e2e/early-recovery.test.ts` prüft die Landungen mit kleiner und großer Milli. `e2e/start-terrain.test.ts` prüft alle 90 Starts mit allen drei Formen.

`PearlDiveRoute` führt in 8-1 zu einem sammelbaren Pilzring mit Rückweg. `ParcelRoute` begleitet die Fahrt des Pakets in 9-1 über beide Bänder und die obere Schiene.

### Ausbau der Welten 11–15

`SandstoneDrum` ergänzt in 12-3 eine rollende, einseitig begehbare Trommel, die am Sockel einrastet.

22 lokale Bodenprofile ergänzen die bestehenden vollständigen Rewrites. Die Szenenklassen in `LateDirection1112`, `LateDirection1314` und `LateDirection15` reagieren auf Landungen, Gegner, Wind und Schlüssel. Der Stempel in 12-5 kündigt seinen Fall an. Die Turmglocke in 15-4 antwortet auf Landungen. Die Bossarena in 15-6 bleibt frei. Die [Regiepläne](REGIE_11_15.md) halten die offenen Spielproben fest.

## Motivation über alle 90 Level

Der [Motivationsplan](MOTIVATION.md) beschreibt für jedes Level die besondere Spieleraktion, ihre sichtbare Wirkung und den Übergang ins nächste Abenteuer. Er enthält die Reihenfolge der Spielproben.

Die Zielvorschau und Millis Bilderbuch sind umgesetzt. Über „Tagebuch öffnen“ im Hauptmenü lassen sich die 15 Welten durchblättern und einzelne Level vorwählen. Die Reaktionen und Routenbeobachtung stehen in den jeweiligen Szenen und in `RouteMemory`. Für die Bewertung der Motivation sind die Spielproben im [Motivationsplan](MOTIVATION.md) vorgesehen.

Die freiwilligen Fundwege sind für 1-1 bis 15-5 inszeniert. In 15-6 bleibt der Bossabschluss bestehen. Die [Fundübersicht](SIDE_DISCOVERIES.md) nennt die Aktionen. Mit der Offline-Spielprobe lassen sich die Fundfolgen in Phaser ab vorbereiteten Stationen prüfen. Die Browser- und Sichtprüfung bleibt Teil der weiteren Spielproben.

## Verbesserungsplan für Milli

**Umsetzungsstand vom 25. Dezember 2026** · Grundlage des Plans war der Quellstand `7ec36b2`. Die [Anforderungen](REQUIREMENTS.md) und die [Spielproben](../scripts/playtest/README.md) dokumentieren die umgesetzten Regeln.

- Der reguläre Sieg, Überspringen, Rückkehr aus Bonusräumen, Neuversuch und Tastaturauswahl sind getrennt geprüft. Der Sieg in 15-6 gelingt mit echter Spielphysik ab Start und Laterne.
- In 1-1 hilft der hohe Pilz nach zwei kurzen Sprüngen. Für den Vergleich schaltet `?sprunghilfe=aus` die Hilfe ab. In 1-5 ist A der Standard. B lässt sich über `?terrassen=lokal` spielen. Die Entscheidung über B bleibt bis zur Spielprobe mit Personen offen.
- Das neue Gartenstück erscheint in der zweisekündigen Zielvorschau und auf dem grünen Knopf „Zaubergarten öffnen“ neben dem Tagebuch. Die Wegzeichen in 5-6, 6-1 und 6-2 sowie die Warnungen in 6-6 und 9-6 sind eingebaut.
- In 8-4 gibt es einen Tritt am Klippenausgang. In 11-6 liegt vor der niedrigen Treppe ein sicherer Absatz. Die zweite Laterne steht außerhalb des Irrlichts. Beide Körpergrößen sind an den drei Stellen mit Arcade-Physik geprüft. Die geführte Browserprobe erreichte in 8-4 und 11-6 vom Start sowie in 11-6 von allen drei Laternen aus das Ziel. Der [Versuchsbericht](../scripts/playtest/README.md) nennt die gewählten Eingaben und die verbleibenden Schwierigkeiten.

Die folgenden Beobachtungen beschreiben die Ausgangsfassung. Die Vergleichsgruppe, die Spielproben auf echten Handys und die Bewertung durch fünf Personen stehen noch aus.

**Ziel für die nächste Version** ist eine erste Welt, in der neue Spieler selbst den hohen Sprung entdecken, verstehen, wann das Zielhaus öffnet, und im Garten ihre erste Riesenblume wiederfinden. Wer scheitert, soll direkt noch einmal spielen können. Der Sieg gehört dem Spieler, der den Burghüter besiegt und das Haus erreicht.

### 1. Zuerst den Spielverlauf absichern

| Priorität | Beobachtung und Vorschlag | Woran wir die Änderung prüfen |
|---|---|---|
| Sofort · Sieg | In [GameScene](../src/scenes/GameScene.ts) verwenden `N` und der Zielabschluss denselben Übergang. Überspringen vom erfolgreichen Abschluss trennen. In 15-6 soll `N` zur Levelwahl führen. | In 1-5 führt `N` ohne Abschlussbonus zum nächsten Level. In 15-6 erscheint dabei kein Sieg. In beiden Fällen bleiben Bilderbuch, Garten und „Weiter“ unverändert. Drei echte Sternenstaubtreffer und Hauskontakt lösen genau einen Sieg aus, auch bei freier Levelwahl. |
| Sofort prüfen · Räume | [Globale Esc-Taste](../src/main.ts) und Raumsteuerung reagieren auf dieselbe Eingabe. In der Perlenkammer (8-2) und auf dem Kleinplaneten (14-2) im Browser nachstellen. Dem Raum beim Verlassen Vorrang geben. | Außerhalb des Vollbilds bringt einmaliges Esc Milli sicher zum Eingang zurück. Zeit, Leben und Punkte bleiben erhalten. Erst ein neuer Tastendruck öffnet das Menü. Auf Touch führt „Zurück“ zum selben Ergebnis. Sichtbarer und vorgelesener Tastenname stimmen überein. |
| Danach · Neuversuch | Die [Ergebnisansicht](../src/scenes/GameOverScene.ts) bietet „Nochmal“ bereits auf Touch. Am Desktop nach einer Niederlage `R` dafür anbieten. In der Levelwahl einen sichtbaren Tastaturfokus, Pfeile und Eingabe ergänzen. | Ohne Maus 3-1 wählen, alle Leben verlieren und direkt wieder in 3-1 mit drei Leben und null Punkten beginnen. Esc und Leertaste führen weiterhin zur Auswahl. |

**Beleg aus der Offline-Probe.** Eine gezielte Variante der [Phaser-Spielprobe](../scripts/playtest/README.md) mit echter Ergebnisszene startete 15-6 mit drei Boss-Lebenspunkten, null Punkten und 600 Sekunden. Eine simulierte Eingabe von `N` löste den Sieg mit 1.600 Punkten aus. Die Probe prüfte den Szenenwechsel ohne Bildausgabe. Für den regulären Sieg zusätzlich vom Start und vom Kontrollpunkt spielen, einmal den Zauberstab verlieren und erneut beschaffen.

### 2. Die Blumenwiese als zusammenhängende Spielprobe

Zuerst die aktuelle Fassung von 1-1 bis zum Einstieg in 2-1 spielen lassen. Dann pro Vergleich nur **eine** Änderung erproben. So lässt sich erkennen, welche Hilfe tatsächlich etwas bewirkt.

**1-1 und 1-2 · Die Höhe selbst wählen.** An der ersten sicheren Hügelroute einen vorhandenen hohen Pilz als Sprungziel hervorheben. Nach zwei zu kurzen Versuchen einmal „Für den hohen Sprung gedrückt halten“ zeigen. Der untere Weg bleibt offen. Beim Apfelrennen in 1-2 beobachten, ob die Spieler die Sprunghöhe selbst variieren. Wenn sie schon in der Ausgangsfassung sicher zwischen beiden Höhen wechseln, den Hinweis weglassen.

**1-5 · Welche Pilze öffnen das Haus?** Im Offline-Vergleich war das Haus beim Direktstart mit null Pilzen gesperrt. Nach einem vorbereiteten Abschluss von 1-4 mit 25 Pilzen war es beim Eintritt bereits offen. Die [Zielprüfung](../src/engine/GoalRules.ts) erhält den fortgeführten Korbstand. Damit kann die Terrassensuche in der Kampagne entfallen.

- **Variante A** behält den Gesamtstand und zeigt deutlich, dass die mitgebrachten Pilze zählen.
- **Variante B** erhält alle Pilze im Korb und zeigt am Zielhinweis separat „Auf den Terrassen 0 / 25“. Nur Funde in 1-5 öffnen das Haus. Nach einem verlorenen Leben oder einem Neustart mit `R` bleibt der lokale Zähler erhalten. Bei einem neuen Besuch über die Levelwahl oder die Kampagne beginnt er bei null. Die vorhandenen Blüten und der Rückweghinweis zeigen, wo noch Pilze liegen.
- **Entscheidung** Für B prüfen, ob bei 24 lokalen Funden das Haus geschlossen bleibt und beim 25. öffnet. Direktstart, Kampagne und Rückkehr nach einem Tod vergleichen. B nur übernehmen, wenn die Spieler den Zähler erklären und die fehlenden Pilze ohne Hilfe finden. Wenn die Suche zu langen Rückwegen führt, zuerst die Pilzverteilung prüfen. Die übrigen 15 Pilztore bleiben bis zur Auswertung unverändert.

**Am Ziel · Zeigen, was im Garten wächst.** Die [Vorschau](../src/rendering/GoalPreviewCard.ts) behält das nächste Abenteuer. Beim ersten Abschluss daneben das neue Gartenstück mit Bild und Namen zeigen, etwa „Riesenblume“ nach 1-1. Dasselbe Bild am Gartentor wiederholen. Die zwei Sekunden bis zum automatischen Wechsel bleiben erhalten. Bei Wiederholungen kein zweites Stück ankündigen. Nach drei Abschlüssen beobachten, ob die Spieler den Garten selbst finden.

### 3. Abwechslung und faire Gefahren in weiteren Welten

| Spielprobe | Was wir ausprobieren | Entscheidung |
|---|---|---|
| 5-6 → 6-1 → 6-2 | Beim Wolkenbruch die sichere Landung darunter sichtbar machen. Eine fallende Eichel weist zum Wald und rollt dort voraus. In 6-2 an der Gabel gleichzeitig den unteren Durchlass und den ersten Kronentritt zeigen. | Können Spieler absichtlich nach unten fallen und später am gestuften Stamm wieder aufsteigen? Wenn beide Wege gleich gespielt werden, oben die Sprungweiten und unten die Durchlasshöhen einzeln prüfen. |
| 6-6 und 9-6 | Die periodischen Hindernisse fallen hier ohne die [Vorwarnung](../src/engine/EarlyScenes.ts) aus 2-6, 4-6 und 11-6. In 6-6 rieselt Laub über die Fallstelle, in 9-6 wächst dort ein rechteckiger Schatten. Mit 720 ms Spielzeit vor dem Fall beginnen. Den gesonderten Waldast mit eigener Warnung beibehalten. | Ohne Ton muss die Fallstelle vor dem Auslösen erkennbar sein. Warnung und Hindernis liegen auch nach einer Pause an derselben Stelle. Auf dem Handy darf die Warnung weder hinter Tasten noch außerhalb des sichtbaren Ausschnitts liegen. |
| 8-4, 11-6 und 15-6 | Vom Start und ab jeder Laterne bis zum Ziel spielen. Bei jedem Abbruch die letzte sichere Landung, die Eingabe und die Ursache festhalten. | Nur wiederholt beobachtete Probleme umbauen. Der [Browserpilot vom 18. Dezember](../scripts/playtest/README.md) erreichte 34 von 90 Zielen. Die übrigen Versuche sind offen. Aus dem Ergebnis lässt sich keine Fehlerquote der Level ableiten. |

### 4. Entscheidung über den weiteren Ausbau

Für die erste Runde gemäß [Motivationsplan](MOTIVATION.md) fünf Personen mit leerem Spielstand ohne Einweisung beginnen lassen. Tastatur und Handy im Querformat berücksichtigen. Nach dem ersten Ziel dürfen alle aufhören. Für den Vergleich mit einer geänderten Einführung neue Personen einladen, damit sie den Weg noch nicht kennen.

| Vorgeschlagene Schwelle | Falls sie verfehlt wird |
|---|---|
| Vier von fünf beschreiben eine besondere eigene Aktion. | Den ersten übersehenen Absprung oder Abzweig im Standbild prüfen und die Sicht freiräumen. |
| Vier von fünf beginnen freiwillig das nächste Level, mindestens drei spielen bis zur ersten eigenen Entscheidung. Der automatische Wechsel zählt nicht. | Den Übergang 1-1 → 1-2 prüfen. Ist die Verfolgung des Apfels bereits von der ersten Kuppe aus verständlich? |
| Drei von fünf finden ohne Hinweis den Garten und erkennen dort eine eigene Aktion wieder. | Zielbild und Gartentor besser aufeinander abstimmen und erneut testen. |

Pro Versuch Level, Version, Eingabegerät, ersten Halt, Todesursache, freiwillige Entscheidung und eine Aussage der Person festhalten. Die kleine Stichprobe dient der Gestaltung. Erst danach die weiteren Welten nach dem [Regieplan](LEVEL_REGIE.md) in Sechsergruppen mit dem Übergang zur Folgewelt prüfen.

**Technische Freigabe je Änderung.** Die betroffenen Regeln und Tests zusammen aktualisieren, insbesondere R-007 für Esc, R-019 und R-081 für Pilztore, R-024 und R-036 für den Abschluss sowie R-102 bis R-107 für Vorschau und Fortschritt. Feste Hauptwege ohne Sprint und ohne Bonusaktion ab Start und Kontrollpunkt erhalten. `npm test`, `npm run build` und die passenden Browserfälle mit `npm run e2e:test` ausführen. Vollständige Durchläufe mit und ohne Extras auf Tastatur und Touch getrennt von automatisierten Ergebnissen dokumentieren.
