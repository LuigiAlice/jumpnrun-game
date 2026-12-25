# AGENTS.md - Jump & Run Game

## Milli und das Zauberkörbchen

Die Feldnamen `coins`, `coinGoal`, `pipe`, `flag` und `question` stehen intern für Pilze, Sammelziel, hohlen Stamm, Zielhaus und Schatztruhe. Die Gegner-IDs folgen den Waldwesen. Die Bildgrößen erhalten die bestehenden Kollisionen. Für neue Biome die Pilzpalette in `src/art/forestFinds.ts` ergänzen. R-097 und R-098 decken Figur, Waldobjekte und Pilze ab.

Lies zu Beginn den [Dokumentationsindex](docs/README.md). Für Änderungen am Spiel gelten das [Game Design](docs/GAMEDESIGN.md), der [Levelplan](docs/LEVEL_PLAN.md) und die [Anforderungen](docs/REQUIREMENTS.md). Lies die dort verlinkten Themenpläne vor Änderungen am jeweiligen Bereich.
Aktualisiere selbständig dieses Dokument und alle anderen, falls sich Anforderungen ändern vom Programmierer.

Teile deine Arbeit auf mehrere Subagenten auf.


## Tech Stack
- TypeScript + Vite + Phaser 3 + Vitest
- ES modules (`"type": "module"` in package.json)

## Commands
- `npm run dev` - Start dev server
- `npm run build` - Production build (mit TypeScript Check)
- `npm run preview` - Preview production build
- `npm test` - Run Vitest tests (mit TypeScript Check)
- `npm run typecheck` - Nur TypeScript Check
- `npm run e2e:test` - E2E Tests headlessly
- `npm run e2e:test:headed` - E2E Tests mit sichtbarem Browser

## Test Setup
- Vitest configured with jsdom environment
- Tests run from `tests/**/*.test.ts`
- Run single test: `npm test -- LevelSolvability.test.ts`
- TypeScript Fehler müssen vor test/build behoben werden
- Unit- und Datentests in `tests/**/*.test.ts`, einschließlich echter Grafik-Drawcalls, Terrain-Rendering, Gegnerregeln, WorldOneDesign, NatureLevelPolish, ChallengeLevelPolish und StrictPhysicsAudit. BiomeAudit läuft scoped via `BIOME=<biom> npx vitest run tests/BiomeAudit.test.ts` (ohne ENV 10 skipped).
- E2E in `e2e/**/*.test.ts`: Spiel, Elemente, Biome-Smoke, direkte Steuerung, Gegner/Panzer/Röhren, Terrain/Kamera und Boss-Goal. Zugriffe via `window.__game`; benötigt Chromium und erlaubten Browser-/Serverstart.
- **Traceability**: `docs/REQUIREMENTS.md` listet alle Anforderungen mit IDs (R-001 ff.); `tests/RequirementsCoverage.test.ts` prüft, dass jedes Mapping auf eine existierende Test-Datei + Testnamen-Teilstring zeigt (Gaps `—` max. 8)

## Architecture
- **Zaubergarten**: `src/progress/garden.ts` leitet die 90 Stücke aus dem Kampagnenstand ab. `GardenView.ts` und `gardenArt.ts` zeigen die 15 Gartenbereiche. Freiwillige Zusatzbelohnungen liegen getrennt in `gardenRewards.ts` und werden beim regulären Ziel gespeichert.
- **Spielmomente und Räume**: `GardenMomentData.ts`, `GardenMomentRules.ts` und `GardenMoments.ts` verwalten die lokalen Aktionen. `TemporaryForms.ts`, `Garden*Setpieces.ts` und `GardenEncounters.ts` ergänzen Formen und Bonusräume. Hauptwege bleiben zugänglich. Die [Spielproben](scripts/playtest/README.md) und R-107 bis R-111 prüfen die Erweiterungen.
- **Entry**: `src/main.ts` initializes Phaser.Game
- **Scenes**: `src/scenes/` contains BootScene, TitleScene, GameScene, GameOverScene
- **Physics**: Arcade physics, biome-abhängige Gravity (s. `BIOME_GRAVITY`), `JUMP_VELOCITY: -900`, `PLAYER_SPEED: 300`
- **Solver**: `src/engine/Physics.ts` – BFS path-finding mit biome-bewusster Gravitation. `Physics(platforms, w, h, movingPlatforms, gravity)` akzeptiert optionalen gravity-Parameter. Max-Sprungweite wird rein physikalisch berechnet (kein MAX_PRACTICAL_JUMP mehr). `MAX_JUMP_UP: 350`, `MAX_FALL_DOWN: 1000`
- **Musik**: `src/audio/biomeMusic.ts` – 15 eigenständige handkomponierte Biome-Themen, 16 Takte ×16 Steps, Hook Takte1–2/Reprise9–10. `melodyDurations` bewahrt echte Notenlängen; `arpEverySteps`, `percussionGain`, `leadGain`, `padGain`, `delaySend` steuern die Biome-Stimmung. Bass verwendet harmonische Grundtöne/Quinten/Oktaven. Keine Nintendo-Melodien, deterministische Songdaten.
- `worldGrooves.ts` setzt für jedes Biom eigene Bass- und Schlagzeugfiguren. Die Musik reicht von 84 bis 196 BPM. Takt 11–12 beantwortet die Reprise mit einer eigenen Phrase. Der Schlussakkord der Zielfanfare endet vor dem Szenenwechsel.
- `src/audio/orchestration.ts` steuert die fünf Zupfmuster, Akzente, Swing und Streicherlagen der 15 Themen. Die kurzen Stereoreflexionen beim Stoppen freigeben. Tests in `Orchestration` und `MusicPlayer`.
- `ensemble.ts` definiert Instrumente und Besetzungen. `counterpoint.ts` setzt Gegenstimmen in Takt 5–12. `rhythmSection.ts` ergänzt freie Schlagzeugpositionen. Neue Stimmen über den Lebenszyklus von `MusicPlayer` freigeben.
- **MusicPlayer**: `src/audio/musicPlayer.ts` – Lookahead25ms/Ahead0.12s auf AudioContext-Timeline. Biomabhängige Bläsermelodie, gezupfter Bass, Pizzicato-Arpeggio, ein gestrichener Akkord pro Takt, temposynchrones Delay. Deterministischer Noise-Seed; alle Voice-Knoten sowie Delay-Feedback bei Stop freigeben. Tests: Music, MusicArrangement und MusicPlayer. GameScene-Biome-Auswahl und SFX-Pfad bleiben erhalten.
- **Konstanten**: `src/config.ts` – `PHYSICS.GRAVITY: 2000`, `JUMP_SPEED: 900`, `HORIZONTAL_SPEED: 300`, `MAX_JUMP_DISTANCE: 800`, `SPRING_VELOCITY: -1350` (Sprungfeder, Sprunghöhe ~455px bei g=2000)
- **Zeit-Basen (R-061)**: GameScene rechnet Bewegung ausschliesslich auf Game-Time — Mover über `moveAccum += delta` (Sinus + Circular-Winkel), Gegner-Bobs (ghost/ufo/squid) über denselben Akkumulator. Wandzeit (`time`-Argument) nur für Timeout-Vergleiche (Shoot-Cooldown, Crumble-Start 800ms, Wind-Gusts, Eier-/Boss-/Hazard-Intervalle). Grund: Phaser `TimeStep` kappt `delta` bei Fokus-Cooldown/Slow-Mo, während `time` echt weiterläuft — Wandzeit-Mover hätten die Physik überholt (frameabhängige Carries, verfehlte Landungen). E2E-Waits sind deshalb zustandsbasiert (grounded/Apex/Polling mit Budget) und nie feste Wandzeit-Schlafwerte; Headless läuft typisch mit 5–15fps.
Neue Elemente (LevelData-Felder: `springs?: {x,y}[]`, `spikes?: {x,y}[]`, `coinGoal?: number`): Springs (y = Plattform-Oberkante, Launch via `SPRING_VELOCITY` + Squash-Tween, GameScene ~774; Body-Hinweis: nach `refreshBody()` muss `setSize(28,12)` + `setOffset(2,-6)` gesetzt werden, sonst liegt die Body-Oberkante exakt auf der Plattform-Oberkante → 0 Overlap → Launch triggert nie, da Solid-Separation zuerst läuft), Spikes (y = Oberkante − 8, Overlap → `die()`, GameScene ~786), Zerstörbare Bricks (große Milli zerstört 'brick' von unten via `canBreakBrick()`, load-bearing Bricks → Wobble-Schutz via `isBrickLoadBearing()` — GameScene:622 übergibt `{x, y, type: platType}` als Plain-Object, NICHT den Sprite (dessen `type` ist 'Sprite' → Match schlägt immer fehl → Schutz wirkungslos), +50 Punkte, GameScene ~616), Pilz-Tor (`coinGoal` sperrt Goal bis X Coins, HUD-Hint, GameScene ~568/964/1516). Runtime-E2E-Verifikation aller 4 Elemente: `e2e/elements.test.ts` (Headless-Browser, Zugriffe via `window.__game`). Helper: `createSpring`, `createSpike` in helpers.ts (re-exportiert in levels/index.ts). Solver kennt neue Elemente NICHT — Elemente dürfen nie Pflicht sein. Rollout: Pilot grasslands/desert (1-12) + Phase 6b space-star (79-84) & castle-final (85-90, L90-Bossarena elementefrei; space: Feder-Hub ~910px bei g=1000 → sparsam, Sternen-Konstellations-Coin-Cluster, langsame Circular-Bahnen; castle: coinGoal L89 = 33). Tests: `tests/NewElements.test.ts` (Invariante „keine neuen Felder" gilt für alle Nicht-Upgrade-Level, Boundary i>=78), `tests/PilotElements.test.ts`.
- **Phase 9 Level-Elemente** (alle datengetrieben, solver-agnostisch, nie Pflichtweg): `Platform.crumble` (800ms/3s, data-driven über explizite Flags, keine Level-ID-Listen), `Platform.conveyor` (px/s Laufkraft, GameScene `getGroundPlatform()`), PlatformType `ice` (Rutsch ×0.96, nur ice-snow), `checkpoints` (Respawn nach Tod via `respawnPoint`, `scene.restart({respawn})`), `windZones`/`waterZones` (Rechtecke; Wind nur via `windZones`, Wasser aktiviert Schwimm-Physik), `keys`/`doors` (alle Keys → Türen öffnen, nur Bonusräume; Türen sind metal-Plattformen mit `setData('door', true)`-Marker), `cannons` (Projektile in `fallingHazards`-Gruppe), `fallingHazards?: { intervalMs? }` (fallende Hindernisse-Finale, data-driven), `timeGate` (Goal erst nach X Sekunden), `goals` (Multi-Goal-Zusatzflaggen, `reachGoal(bonus)`), QB-Inhalt `oneup` (+1 Leben), `hidden`/`brick_secret`/`brick_multi`, `rising` (L60/L18/L48: steigende Lava/Flut, Chase-Abstand 560px; Flut reitbar/nicht tödlich, nur Lava tötet bei Berührung). Helfer v2 in `helpers.ts`: `staircase`, `plateauSection`, `pitFloor`, `twoTierSection`, `islandCluster`, `zigzagClimb`, `overhangSection`, `coinArc/Diamond/Trail/Ladder`, `createCrumblePlat`, `createConveyorPlat`, `createIcePlat`, `createCheckpoint`, `createWindZone`, `createWaterZone`, `createKey`, `createDoor`, `createCannon`, `gapWithPlatforms(..., opts)`. Tests: `tests/Phase9Features.test.ts` (32) + `tests/BiomeAudit.test.ts`.
- **Biome Gravity**: `BIOME_GRAVITY` in `config.ts` (space-star: 1000, water: 1200, sky-clouds/beach-island: 1500, volcano-lava: 2200)
- **Level Auto-Fixer**: `src/data/levels/index.ts` → `ensureSolvable()` (exportiert) fügt bei `getLevel()` automatisch Trittplattformen hinzu, falls biome-bewusste Max-Sprungweite überschritten wird. Typ: 'platform_easy'. QB-Clearance: platY wird auf das MINIMUM der minPlatY-Werte aller betroffenen Question Blocks gehoben; nach dem Loop wird per `console.warn` gewarnt, falls das Level nicht vollständig lösbar gemacht werden konnte. Exportiert: `ALL_LEVELS`, `ensureSolvable`, `getLevel`, `getLevelCount`, `getBiome`. Invariant-Tests: `tests/LevelInvariant.test.ts`. **Seit Phase 9 sind alle 90 Level as-authored lösbar — `ensureSolvable` ergänzt in keinem Level mehr eine Plattform** (Test: `Phase9Features.test.ts` → "no ensureSolvable patchwork").
- **Level Data**: 90 levels across 15 biomes in `src/data/levels/`

## Key Config
- Canvas: 1200x800, scale FIT, auto center, Antialiasing, pixelArt: false, roundPixels: false
- Build outDir: `dist/`
- TypeScript: strict mode, ESNext modules

## Key Types
- PlatformType: grass, stone, brick, brick_secret, brick_multi, pipe, pipe_top, cloud, platform_easy/medium/hard, lava, wood, sand, snow, ice, ruins, space, water, bubble, ground, cave, castle, metal, sandstone, hidden
- SOLID_TYPES: alles ausser lava, pipe, pipe_top, platform_* (lava ist in `this.platforms`, nicht solid)
- EnemyType: forest_imp, snail, woodpecker, hedgehog, wisp, falling_stump, owl, dart_acorn, fireball, crab, robot, ghost, squid, ufo, boss, winged_snail, crystal_beetle, pinecone
- Stompbare Gegner: forest_imp, snail, robot, crab, ghost, squid, ufo
- Nicht stompbar: hedgehog, woodpecker, falling_stump, wisp, owl, dart_acorn, fireball, boss

## Enemy AI (GameScene.ts update)

Bodengegner über `src/engine/EnemyGround.ts` an sichtbaren Oberflächen ausrichten. `GameScene` prüft die führende Fußkante gegen aktive Kollisionskörper. Bei fehlender Unterstützung den Spawn verwerfen. Welt 4-5 wird in `e2e/enemy-ground.test.ts` geprüft.

Normale Gegner laufen durcheinander und dürfen sich gegenseitig nicht blockieren. Kollisionen mit Spieler und Boden bleiben erhalten. Bewegte Panzer besiegen andere normale Gegner weiterhin, der Boss bleibt geschützt. Der Durchlauf wird in `e2e/enemy-behavior.test.ts` geprüft.

- **forest_imp/snail/hedgehog/robot/crab**: Edge-detection, laufen hin/her mit `BIOME_ENEMY_SPEED`
- **ghost**: Schwebt, folgt Spieler (+ Sinus-Bob)
- **ufo**: Schwebt, folgt Spieler langsam (+ Bob)
- **squid**: Schwebt im Wasser, folgt Spieler (+ Bob)
- **wisp**: Schwebt, erstarrt wenn Spieler hinschaut, folgt wenn wegschaut
- **falling_stump**: Startet unbeweglich, fällt wenn Spieler drunter ist, reset nach Aufprall
- **owl**: Schwebt über Spieler, spawnt Igelkugeln alle 3s
- **boss**: 3 HP, schiesst zielsuchende Feuerbälle alle 2s, nur mit Sternenstaub besiegbar

## Biome Finale Mechaniken
- **L6 (grasslands)**: Windböen – seitlicher Schub alle 3s
- **L12 (desert)**: Fallende Hindernisse aus der Decke (Fireball-Textur)
- **L18 (water)**: Steigendes Wasser – Wasser-Plattform steigt von unten
- **L24 (ice-snow)**: Fallende Eiszapfen
- **L30 (sky-clouds)**: Bröckel-Plattformen (wie L72)
- **L36 (forest)**: Fallende Äste
- **L42 (village)**: Windböen
- **L48 (beach-island)**: Steigende Flut
- **L54 (factory)**: Fallende Hindernisse
- **L60 (volcano-lava)**: Steigende Lava (0.4px/Frame)
- **L66 (haunted-mansion)**: Fallende Hindernisse
- **L72 (ruins)**: Bröckel-Plattformen (800ms Standzeit, 3s Respawn)
- **L78 (canyon-base)**: Bröckel-Plattformen
- **L84 (space-star)**: Bröckel-Plattformen
- **L90 (castle-final)**: Bosskampf mit HP-Bar, Arena-Wänden, Boss-Projektilen

## Biome Gravity (`BIOME_GRAVITY`)
- Default: 2000
- space-star: 1000
- sky-clouds: 1500
- water: 1200
- beach-island: 1500
- volcano-lava: 2200

## Biome Particles (`BIOME_PARTICLE_CONFIG`)
- volcano-lava: orange Asche
- ice-snow: weisser Schnee
- space-star: blaue Sterne
- sky-clouds: hellblaue Wolken
- haunted-mansion: lila Nebel

## Biome Enemy Speed (`BIOME_ENEMY_SPEED`)
- Default: 80
- factory: 100, volcano-lava: 100, ruins: 110, canyon-base: 120, space-star: 100, castle-final: 130

## Swimming (Water Biome)
- Auslöser: `body.y > 500`
- Gravity reduziert auf 600
- `cursors.up` → `vY = -250`
- Horizontal-Drift: `vX * 0.95` pro Frame

- `WaterExit.ts` verbindet die Biomgrenze und Wasserzonen. Beim Auftauchen mit gehaltener Sprungtaste oder innerhalb von 120 ms folgt ein einmaliger Absprung mit −800 px/s. Zustand bei Levelstart zurücksetzen. Tests in `WaterExit` und `e2e/water-exit.test.ts`.

## Secret Rooms
- **15 Stück** (eines pro Biome, im 1. Level)
- Bestehend aus 1 Plattform + 3–5 Coins + optionalem QB
- Erreichbar per Sprung (innerhalb physikalischer Limits)

## Dekorations-Animationen
- **fire/ember**: Flackern (scale + alpha tween)
- **bubble/seaweed**: Schweben (y-tween)
- **ghost/cobweb**: Pulsieren (alpha-tween)

## Background Animation
- **water/beach-island**: tilePositionY scrollt (Wellen)
- **sky-clouds/space-star**: tilePositionX scrollt (Parallax)

## Guidelines
- add tests for all new features
- add tests for all requirements (user stories / bug reports)
- Code Reviews laufen über den projektspezifischen Skill `jumpnrun-code-review` (`.agents/skills/jumpnrun-code-review/SKILL.md`): 3 parallele Achsen — Spec & Docs, Standards & Smells, Game Quality (Physik/Feel, Level-Invarianten, E2E-Anker, Determinismus, Performance/Memory, Assets)
- TypeScript muss fehlerfrei sein vor commit
- Spechte müssen eine Pipe in der Nähe haben (Code handled gracefully)
- Question Blocks brauchen 56px Mindestabstand für große Milli

## Handy im Querformat
- R-094 gilt auch für die Menüs. Browserzoom durch Doppeltippen und Zwei-Finger-Gesten sowie Verschieben der Seite durch Wischen verhindern. Gleichzeitige Eingaben wie Laufen und Springen müssen erhalten bleiben.
- `src/input/touchControls.ts` und `touch.css` ergänzen Mehrfingersteuerung, umschaltbaren Sprint, Drehpause und Menüs. Canvas mit FIT und mobiler Kamerahöhe von 480–800 bei 1200 Breite. Vor dem Anpassen die Elterngröße aktualisieren. Beim Verlassen des Levels 1200 × 800 wiederherstellen. Vollbild über das Dokument anfordern, damit die DOM-Tasten sichtbar bleiben. Beim Shutdown alle Pointer und DOM-Elemente freigeben. Touch und Tastatur nutzen dieselben Bewegungsregeln. Tests in `e2e/mobile-controls.test.ts`.
- Auf Touchgeräten bleiben Links, Rechts, Sprung, Feuer und Sprint sichtbar. Hinein auf betretbaren Stämmen sowie Klettern und Absteigen an Ranken erscheinen nur in Reichweite. Sprung halten lässt Milli schwimmen, ein neuer Sprung an der Ranke springt ab. Eine Duckfunktion gibt es nicht.
- Links und Rechts haben gleich große Pfeile und Trefferflächen. Die Daumentasten liegen etwas oberhalb des unteren Bildschirmrands und bieten großzügige Trefferflächen.

## Klassisches Bewegungsgefühl
- `src/engine/PlayerMovement.ts`: reine Game-Time-Steuerung; Walk 300, Shift-Sprint 400; sofortiges Starten/Stoppen/Umkehren auch in der Luft. Nur auf `ice` mit Bodenkontakt: Beschleunigung, Trägheit und zeitnormierte Eisreibung ×0.96. Schnee bleibt griffig.
- ↑/Z: variable Sprunghöhe, Coyote 90 ms, Buffer 120 ms; kein Auto-Bounce. Springs/Stomps markieren `externalLaunchPending`, damit Jump-Cut externe Impulse nicht kürzt.
- Tests: `tests/PlayerMovement.test.ts`, Runtime-Verkabelung in `e2e/player-feel.test.ts`.

## Landschafts- und Gegnerpolitur
- Sichtbare begehbare Flächen müssen einen passenden aktiven Spielerkörper-Kollider haben. `e2e/terrain-collisions.test.ts` prüft die statischen Flächen in allen 90 Leveln. In 8-3 fangen feste Flächen verfehlte Sprünge auf. `tests/TerrainSeams.test.ts` sichert ausgewählte Bodennähte und erhält geplante Sprunglücken.
- Terrain: `src/rendering/terrain.ts` (native Deck-/Füllkacheln, StaticGroup-TileSprites, Mover-Panels, Cachefreigabe beim Shutdown). Für TileSprites ist die Quelltextur `displayTexture`, nicht die interne Rendertextur `texture`.
- HUD: `src/rendering/hud.ts` zeichnet die fünf gerahmten Statuskarten mit Symbolen und kontrastreichen Timer-Farben. Pilze zeigen auch bei null einen Wert. `tests/HudPresentation.test.ts` prüft Ränder, Drawcalls und Kontrast. Die Levelkarte zeigt Titel und Zielhinweis am Desktop zwischen Zeit und Leben, auf Touchgeräten nebeneinander unter den Statuskarten. Die Bossleiste sitzt unter der Levelkarte. Regressionstest in `e2e/hud-layout.test.ts`.
- Himmel: `src/art/storybookSkies.ts` zeichnet die wiederholbaren Motive der 15 Biome in Ebene 0. `tests/StorybookSkies.test.ts` prüft die Motive und ihre deterministische Ausgabe.
- Grafik: `src/art/pixelAssets.ts` + `storybookPrimitives.ts` (weiche runde Formen, alle Animationsframes maßgleich). `storybookPlayer.ts` erzeugt alle Spielerposen bei unveränderten Fußpositionen und Canvasgrößen; `storybookScenery.ts` erzeugt 105 Hintergrundebenen und neun Dekotexturen. BootScene delegiert die Erzeugung. Tests: StorybookPlayer, StorybookScenery, PixelAssets und ClassicAssets prüfen echte Drawcalls, Größen und Freigabe. Die knuffige Bilderbuchoptik ersetzt den früheren Pixelrasterstil; keine Änderung an Steuerung oder Kollisionen.
- `EnemyRules.ts` trennt Treffer- und Sternschutz, Shell-Kontakte, Power-up-Bewegung und Specht-Phasen. Stern-/Schutzdauer läuft auf Game-Time. Versteckte Blöcke synchronisieren `platformType` und Data; `sourcePlatformType` erhält den tragenden Brick-Schutz nach Zustandswechseln.
- Zielabschluss: `reachGoal()` beendet Spieler-Tweens, setzt Velocity/Acceleration auf null, deaktiviert Gravity, moves und Body bis zum Scene-Restart; Spielerposition bleibt erhalten. Kein Slide-/Weiterlauf-Tween. Tests: GoalFinish und `e2e/goal-finish.test.ts`.
- `CameraRules.ts` erlaubt sichtbare Rückwege in Rewrites sowie bei Pilztoren, Schlüsselrouten und optionalen Spielszenen. Tests: CameraRules, VarietyRollout, VarietyTraversal, VarietyNature/Challenge/Vertical/Interiors/Temples/Fortress und `e2e/level-variety.test.ts`. Die Hauptfahne muss vom Start und von jedem Checkpoint über dauerhaft tragende Flächen erreichbar sein. `StrictPhysicsAudit.test.ts` prüft das für alle 90 Level.
- `GoalRules.ts` kombiniert Pilze, Zeit und Boss-HP. Gesperrte Zielhäuser behalten ihren Overlap-Body aktiv; `reachGoal` guardiert den Abschluss und zeigt gedrosseltes Kontaktfeedback (1500 ms Game-Time). HUD und lokales Schild nennen fehlende Pilze. `CameraRules` erlaubt auch bei gesetztem coinGoal Rückwege; L1-5 bleibt bei 25 Pilze. Tests: GoalGateFeedback, GoalFinish, CameraRules und Elements-T5. L90-Flagge erst nach Boss-Sieg; HP-Bar und Grafikreferenzen bei Restart zurücksetzen.
- Welt/Kamera-Höhe ist max(GAME_HEIGHT, level.height), Hintergründe bleiben bildschirmfüllend. Direkte Steuerung auf Normalboden und in der Luft bleibt unverändert.
- Physik-Solver: signed deltaY auch bei Aufwärtssprüngen; maximale Aufstiegshöhe min(350, v²/(2g)). Kein Level darf Auto-Fixer-Plattformen benötigen.

## Zusätzliche klassische Rollen
- `classicExpansion.ts` ergänzt 24 kuratierte Level deterministisch; keine Pflichtgeometrie ändern, L1/L2/L11/L90 bleiben unverändert.
- `winged_snail`: erster Stomp entfernt Flügel. `crystal_beetle`: feuerfest, Stomp macht eigenen Panzer. `pinecone`: Stomp/Feuer zündet 1500 ms Game-Time-Lunte, 90 px Explosionsradius; Boss ausnehmen.
- `LevelData.vines`: `{x,y,height}`, y ist der Fuß. `fireBars`: `{x,y,length,angularSpeed?,phase?}` (rad/s, Radiant, 16 px Kugelabstand). `redCoinChallenges`: `{x,y,coins,durationMs?,reward?}`.
- `ClassicElements` nach Player-Setup anlegen; `handleClimbing` vor `stepJump`, Klettern unterdrückt normalen Sprung, Z-Absprung markiert externen Launch. `update(delta)` nur im aktiven Spiel; Shutdown zerstört Gruppen/Collider idempotent und reaktiviert keinen toten Spieler.
- Neue Assets: `src/art/classicAssets.ts`, alle Animationsphasen in gleicher nativer Größe. Neue Tests: ClassicAssets, ClassicEnemyRules, ClassicElements, ClassicExpansion und `e2e/classic-expansion.test.ts`.

## Aktuelle Priorität: Levelvarianz
- Vor weiteren Leveländerungen `docs/LEVEL_VARIETY_ANALYSIS.md` und Phase 13 in LEVEL_PLAN lesen. Rewrites müssen den Hauptweg und die tatsächlichen Spieleraufgaben unterscheiden, nicht ausschließlich Bonusobjekte auf bestehende Geometrie legen.
- Die alte Sechs-Slot-Abfolge je Welt ist kein Designziel für neue Rewrites. Weniger Standardausstattung mit Federn/Stacheln/Movern ist erwünscht; bestehende Verteilungstests beim konkreten Rewrite samt Anforderungen aktualisieren, harte Pins erhalten.
- Kompakte Vertikal-, Raum-, Verzweigungs- und Abstiegslevel sind zulässig. Zahlen zu Breite, Elementen oder Höhen ersetzen keine Playtests. Phase 13/14 umfasst 18 vollständige Hauptweg-Rewrites: `src/data/levels/variety/` ersetzt die Hauptwege nach ClassicExpansion; `LEVEL_IDENTITIES` listet IDs und Ideen. Weitere Level erhalten lokale Bodenprofile. Alte Nature-/Challenge-Landmarktests gelten außerhalb der vollständigen Rewrites.
- Die Regieausarbeitung ergänzt die mittleren und späten Welten mit `middleRoutes.ts`, `lateRoutes1112.ts`, `lateRoutes1314.ts` und `lateRoutes15.ts`. Die Profile erhalten feste Anschlüsse und verschieben bodennahe Objekte mit. Hauptweg-, Checkpoint- und Kollisionsprüfungen bleiben maßgeblich.

## Reaktive Landschaft
- Der [Spielplan für lebendigere Welten](docs/WONDER_SPIELPLAN.md) ist für alle 90 Level ausgearbeitet und unterscheidet den Wiesenprototyp von geplanten Szenen. `BloomTrail` steuert die optionale Blütentreppe aus Leveldaten. `BellGarden` zeichnet rein dekorative Glockenpflanzen. Beim Szenenwechsel beide freigeben.

- `BellGarden` liefert reaktive Motive für alle 15 Biome. `StageEvents` schaltet die Landekollision am Ende der Bewegung frei. Die individuellen Szenen verwenden Game-Time und geben ihre Darstellung und Kollisionen im Shutdown frei.
- In 5-1 zeichnet `EarlyScenes` den ersten Wolkensprung aus Gehtempo, Sprunggeschwindigkeit und Biomgravitation. Unter dem Übergang liegt eine feste Wolkenbank mit Rückweg zum nächsten Tritt.
- [Regieplan](docs/LEVEL_REGIE.md) für alle 90 Level. Pilotabschnitte in 1-1, 6-2 und 9-2 mit Tastaturtests in `e2e/bloom-trail.test.ts` und `e2e/level-regie.test.ts`. Die Krone am Stamm und das Gitter über dem ersten Kolben müssen Sprünge von unten erlauben. Die Blüten und die Kolben bleiben optional.
- `MiddleDirection`, `RisingBuoys` und `MiddleMovingLandmarks` ergänzen Wald bis Vulkan. `LateDirection1112`, `LateDirection1314` und `LateDirection15` ergänzen Spukhaus bis Burg. Bei Bewegungen bleiben Spielzeit, echte Landungen, Gegner- und Windzustände maßgeblich. Alle Grafik- und Kollisionsobjekte beim Shutdown freigeben. Die Bossarena in L90 behält `LateWonderScenes`.
- `ClockCornice` zählt die Landungen an der Borte in L61, `MirrorBasin` öffnet in L70 einen optionalen Tritt und `AntennaSweep` prüft den fallenden Körper gegen den Ring in L82. `CastleFinds` ergänzt Panzerkegel in L89 und die Blüte nach dem Boss in L90. Die Szenen vergeben ihre Belohnungen einmalig und geben ihre Grafikobjekte beim Shutdown frei.
- `WorldScenes0105`, `WorldScenes0610` und `WorldScenes1115` ergänzen optionale Kontaktfolgen für L1–89. `GameScene` leitet Spielzeit, Blockkontakte, Schlüssel und die Wasserhöhe der Fontäne weiter. Punkte werden einmal vergeben. In L90 bleibt die Bossarena unverändert.
- `src/art/terrainDetails.ts` erzeugt deterministische Materialflächen mit 256 × 128 px und transparente Deckdetails. `TerrainTextures` setzt sie in nativer Größe zusammen. Die Kollisionsflächen bleiben unverändert. Tests stehen in `TerrainDetails` und `TerrainRendering`.
- `terrainCorners` erkennt freie Ecken und hält Terrain-Übergänge geschlossen. `TerrainTextures` rundet die sichtbaren Flächen ab und gibt seine Texturen beim Shutdown frei. Sehr große Flächen verwenden eine Geometriemaske. `platformRibbons.ts` zeichnet durchgehende Plattformkanten. Die rechteckigen Kollisionskörper behalten ihre Maße. Tests stehen in `TerrainTopology`, `TerrainRounding`, `PlatformRibbons` und `e2e/rounded-terrain.test.ts`.
- `PearlDiveRoute` führt in L43 zum roten Pilzring. `ParcelRoute` zeigt in L49 die Fahrt über beide Bänder. `SandstoneDrum` trägt in L69 nach dem Rollen zur seitlichen Stufe. Die Module nach dem Spieleraufbau anlegen und beim Shutdown freigeben.

## Start- und Auffangflächen (R-100)
- `setupPlayer` hält bei der großen Milli und bei Milli mit Zauberstab die Fußhöhe der kleinen Form ein, auch am Kontrollpunkt. Den Arcade-Körper nach dem Setzen der Größe synchronisieren.
- Die ersten Aufstiege in L4, L22 und L46 haben einen unteren Rückweg. L11, L43, L61 und L75 haben einen geschlossenen Übergang oder eine tiefere Landung. `tests/LevelStartSafety.test.ts` prüft die Startgeometrie und ausgewählte Übergänge. `e2e/start-terrain.test.ts` prüft alle 90 Starts in drei Formen, `e2e/early-recovery.test.ts` die frühen Landungen mit echter Arcade-Physik.

## Motivation über alle 90 Level

Vor Änderungen an Levelhöhepunkten und Übergängen den [Motivationsplan](docs/MOTIVATION.md) lesen. Die Besonderheit jedes Levels soll auf dem Hauptweg erlebbar sein. Bilderbuch und Zielvorschau sind eingebaut.

## Motivation und Bilderbuch (R-101 bis R-105)

„Tagebuch öffnen“ zeigt Millis Bilderbuch für die gewählte Welt. Am Desktop funktioniert auch T. Das Tagebuch liest den vorhandenen Spielstand. Ein Eintrag übernimmt nur die Levelwahl. Schließen und Esc erhalten die vorherige Auswahl. Tests in `e2e/diary.test.ts`.

„Zaubergarten öffnen“ steht als grüner Knopf neben dem Tagebuch. Klick, Tipp und am Desktop G öffnen dieselbe Gartenübersicht. Das neutrale Gartensymbol weicht nach dem ersten Abschluss dem jeweils letzten Gartenstück. Tests in `e2e/magic-garden.test.ts` (R-107).

`EarlyMainMoments`, `MiddleJourney` und die späten Regieszenen reagieren auf echte Spielaktionen. Bei Änderungen die geometrischen Prüfungen und die Szenenreaktionen erhalten. `RouteMemory` erfasst bestätigte Landungen auf getrennten Wegen. `campaignProgress` speichert Abschlüsse und beobachtete Varianten lokal. `GoalPreviewCard` verwendet dieselben Illustrationen wie das Bilderbuch. Nach gesperrtem Zielkontakt und beim Levelüberspringen keinen Abschluss speichern. Die Spielproben im [Motivationsplan](docs/MOTIVATION.md) bleiben Teil der Gestaltung.

## Freiwillige Fundfolgen

`SideDiscoveries0105` und `SideDiscoveries0610` steuern die frühen und mittleren Fundfolgen. `LateDiscoveryIllustrations` ergänzt die späten Fundstellen. Die [Fundübersicht](docs/SIDE_DISCOVERIES.md) nennt die eingebauten Aktionen. Belohnungen nur einmal pro Versuch vergeben und optionale Wege vom Hauptziel unabhängig halten.

`node scripts/playtest/arcade.mjs 1-90 starts` prüft die Starts mit Phaser. `node scripts/playtest/arcade.mjs 1-89 discoveries` prüft die Fundfolgen ab vorbereiteten Stationen. Die [Spielproben](scripts/playtest/README.md) erklären die Grenzen und den Browserpilot. Sichtprüfung und Spielproben mit Personen bleiben erforderlich.

## Einstieg und Spielverlauf (R-112 bis R-115)

Vor Änderungen den [Verbesserungsplan](docs/LEVEL_PLAN.md#verbesserungsplan-für-milli) lesen. `HillJumpGuide` reagiert in 1-1 auf zwei kurze Sprünge. Vergleich über `?sprunghilfe=aus`. Nur bei `?terrassen=lokal` in 1-5 den Eintrittsstand `entryCoins` vom Korb abziehen. R und Tod behalten den Eintrittsstand. N darf weder `reachGoal` noch den Abschlussbonus auslösen. In 15-6 führt N zum Titel. Esc über `escapeRouting` zuerst an den aktiven Raum geben. Die Zielvorschau und das Gartentor teilen sich die Bilder aus `gardenArt`.

`EarlyScenes` warnt in 6-6 und 9-6 auf Spielzeit vor fallenden Hindernissen. Beim Test der Klippe in 8-4 und der zweiten Laterne in 11-6 beide Körpergrößen berücksichtigen. `PLAYTEST_CHECKPOINTS=1` ergänzt die Browserprobe ab jeder Laterne. Die getrennten Siegtests in `e2e/boss-journey.test.ts` steuern ab dem Start oder der Laterne nur über Spieltasten.
