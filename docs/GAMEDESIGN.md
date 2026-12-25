# Jump & Run Game - Game Design Document

## Milli und das Zauberkörbchen

Milli sammelt in jeder Welt eine andere Pilzsorte, die in der Weltwahl vorgestellt wird. Jeder Fund bringt 100 Punkte und fliegt in ihr Körbchen. Das HUD zeigt fünf Füllstufen und beginnt nach 25 Funden mit dem nächsten Korb. Ein Goldpilz gibt zusätzlich ein Leben. Nach Tod oder Neustart liegt dort ein normaler Pilz, damit das Sammelziel erreichbar bleibt.

Schatztruhen enthalten unter anderem Erdbeeren zum Wachsen, Zauberstäbe für Sternenstaub und goldene Schmetterlinge für kurzzeitigen Schutz. Milli springt auf Blumen, reist durch hohle Stämme, aktiviert Laternen und erreicht das Zielhaus. Zu den Waldwesen gehören Wichtel, Flügelschnecken, Spechte, Eulen und der Dachs in der Burg.

> Anforderungen mit Test-Traceability (R-001 ff.): [REQUIREMENTS.md](REQUIREMENTS.md)

## Projektübersicht
- **Name**: Milli und das Zauberkörbchen
- **Typ**: 2D Browser-Platformer
- **Core-Feature**: 90 deterministische Level mit automatischer Wegprüfung
- **Zielgruppe**: Casual Gamer

## Technologie
- TypeScript + Vite + Phaser 3 + Vitest (ES Modules)
- Arcade Physics
- Alle Texturen prozedural generiert (BootScene + src/art/storybook*.ts + src/art/pixelAssets.ts)

## Physik-Konstanten (Standard)

```
TILE_SIZE:           32
GRAVITY:             2000 (Standard)
JUMP_VELOCITY:       -900
MAX_JUMP_DISTANCE:   800px (horizontal)
MAX_JUMP_UP:         350px (vertikal)
MAX_FALL_DOWN:       1000px (vertikal)
PLAYER_MOVE_SPEED:   300
```

### Biome-Gravitation (überschreibt GRAVITY)

| Biome | Gravity |
|-------|---------|
| space-star | 1000 |
| sky-clouds | 1500 |
| water | 1200 |
| beach-island | 1500 |
| volcano-lava | 2200 |
| Alle anderen | 2000 |

### Klassisches Plattformspiel-Gefühl
- Direkte horizontale Steuerung: sofortige Lauf-/Sprintgeschwindigkeit, sofortiger Stopp beim Loslassen und sofortiger Richtungswechsel; gilt auch in der Luft.
- Laufen 300 px/s, Sprint mit Shift 400 px/s; Solver und Level bleiben auf 300 px/s ausgelegt. Die Steuerung erkennt auch bereits vor dem Levelstart gehaltenes Shift. Beim Sprinten zeigen kurze goldene Spuren das höhere Tempo an.
- Sprung nur auf neuen Tastendruck (kein automatisches Dauerspringen), 90 ms Kulanz nach einer Kante und 120 ms Eingabepuffer vor Landung.
- Loslassen begrenzt eigene Aufwärtsgeschwindigkeit einmalig auf −360 px/s; Federn und Stomp-Bounces behalten ihren Impuls.
- Trägheit und Beschleunigung nur bei Bodenkontakt auf einer echten `ice`-Plattform; alle anderen Flächen einschließlich Schnee steuern direkt.
- Knuffige seitliche Bilderbuchfigur mit runden Silhouetten, freundlichem Gesicht, farbigen Schatten und weichen Glanzlichtern. Antialiasing und lineare Texturfilterung; feste native Frame- und Kollisionsgrößen.

### Eis-Rutsch-Effekt (`ice`-Plattformen)
- Nur auf `ice`: Beschleunigung, allmähliches Umkehren und Ausgleiten beim Loslassen (×0.96 pro 60-Hz-Frame, über Game-Time normalisiert).
- `snow` und andere Plattformen im ice-snow-Biom bleiben griffig; nach dem Absprung gilt sofort wieder direkte Luftsteuerung.

### Schwimmen (water biome)
- Aktiv bei `body.y > 500`
- Gravity reduziert auf 600 (via `body.setGravityY`)
- ↑, Z oder die Touch-Sprungtaste halten, um mit −250 px/s aufzusteigen. An der Oberfläche löst Halten oder erneutes Drücken innerhalb von 120 ms einen Absprung mit −800 px/s aus. Dabei in Richtung Ufer steuern. Seitliches Verlassen einer Zone unter Wasser löst keinen Absprung aus.
- Horizontale Trägheit: `vX * 0.95` pro Frame

## Steuerung

| Taste | Aktion |
|-------|--------|
| ← → | Bewegen |
| ↑ / Z | Springen / Schwimmen (Wasser); halten = voller Sprung, kurz drücken = flacher Sprung |
| Shift | Sprinten (400 px/s statt 300 px/s) |
| ↑ / ↓ an Lianen | Klettern / absteigen; Z springt ab, ←/→ verlässt die Ranke |
| ↓ auf einem betretbaren Stamm | In den Stamm hineinsteigen |
| X / Space | Schießen (Milli mit Zauberstab) |
| R | Level neu starten. Nach einer Niederlage dasselbe Level mit drei Leben und null Punkten wiederholen. |
| N | Ohne Abschluss, Bonus oder Fortschritt überspringen. In 15-6 zurück zur Auswahl. |
| Esc | Außerhalb des Vollbilds zuerst Bonusraum oder Verwandlung verlassen, sonst zum Titelmenü. |
| Pfeile im Titelmenü | ← → wählen das Level, ↑ ↓ die Welt. Eingabe startet die Auswahl. |
| T und G im Titelmenü | Am Desktop öffnet T das Tagebuch und G den Zaubergarten. |

In Bonusräumen bietet die Touchsteuerung „Zurück“ an. Ein einzelnes Esc schließt nur den Raum. Erst nach dem Loslassen führt ein erneutes Esc zur Auswahl. Nach einer Niederlage führen Esc und Leertaste zur Auswahl.

### Einstieg und Sammelziel

In 1-1 hebt ein Lichtkreis einen hohen Pilz hervor. Nach zwei zu kurzen Sprüngen am ersten Hügel erscheint „Für den hohen Sprung gedrückt halten“ für höchstens vier Sekunden. Der Bodenweg bleibt offen. Mit `?sprunghilfe=aus` lässt sich die Stelle ohne diese Hilfe vergleichen.

In 1-5 zählen auch mitgebrachte Pilze zu den 25 erforderlichen Funden. Das HUD erklärt dies beim Eintritt mit gefülltem Korb. Die Vergleichsfassung `?terrassen=lokal` zeigt die Funde in diesem Level separat an. R und Tod behalten diesen Stand. Bei erneutem Eintritt zählt die Suche wieder ab null. Der Korb und alle übrigen Pilztore behalten ihre Regeln.

### Handy im Querformat

Im Querformat nutzt das Spiel bei 1200 logischen Pixeln Breite eine variable Kamerahöhe von 480 bis 800 Pixeln. Dadurch erscheinen die Figur und die Umgebung auf breiten Handys größer. Die Kamera folgt vertikal, die Weltgrenzen bleiben erhalten. Die Vollbildtaste oben rechts schaltet auf unterstützten Geräten die Browserleisten aus. Als Alternative lässt sich das Spiel vom Home-Bildschirm starten.

In den Menüs und im Spiel bleibt die Seite beim Doppeltippen, Wischen und Spreizen oder Zusammenziehen zweier Finger an derselben Stelle und in derselben Größe. Wer eine Richtungstaste gedrückt hält, kann mit einem zweiten Finger gleichzeitig springen.

Links liegen die Tasten für Bewegung nach links und rechts. Rechts liegen Sprung und Feuer. Ein Tipp auf Sprint schaltet das höhere Lauftempo bis zum erneuten Tippen oder Neustart um. Kurzes Antippen und Halten erzeugen unterschiedliche Sprunghöhen. Im Wasser steigt Milli bei gehaltener Sprungtaste auf.

Die beiden Bewegungspfeile sind gleich groß und haben gleich große Trefferflächen. Die Daumentasten sitzen etwas höher und bieten eine großzügige Fläche zum Antippen.

Hinein erscheint auf einem betretbaren Stamm. An einer Ranke erscheinen die Pfeile zum Hochklettern und Absteigen. Die jeweilige Taste wird für die Bewegung gehalten. Ein neuer Sprung löst den Absprung von der Ranke aus. Hoch- und Runter-Pfeile sind auf dem Touchfeld nicht dauerhaft sichtbar. Ducken ist nicht vorgesehen.

Im Hochformat pausiert das Spiel und zeigt einen Drehhinweis. Die Pausentaste öffnet Weiter, Neu starten und Levelwahl. Nach einem verlorenen Spiel startet Nochmal das zuletzt gespielte Level mit drei Leben.

## Spieler-Zustände

| Zustand | Größe (body) | Texture | Verhalten |
|---------|-------------|---------|-----------|
| kleine Milli | 22x32 | player_idle | Normal |
| große Milli | 24x48 | player_big | Kann Gegner stompen, QB-Inhalt triggern |
| Milli mit Zauberstab | 24x48 | player_fire | Kann Sternenstaub verschießen (alle 250ms) |

## Sprungfedern (`springs`)

| Eigenschaft | Wert |
|-------------|------|
| Texture | `spring` (32×20) |
| Position | y = Plattform-Oberkante (Feder-Body 28×12 top-aligned) |
| Launch | `SPRING_VELOCITY = -1350` → Sprunghöhe ~455px (vs. normal ~202px) |
| Feedback | Squash-Tween (scaleY 0.6→1, 120ms) + Sound |
| Regel | Bonus-Element — Solver kennt Federn nicht, Level müssen ohne Feder lösbar bleiben |

## Stachel-Fallen (`spikes`)

| Eigenschaft | Wert |
|-------------|------|
| Texture | `spike` (24×16, 3 Zacken) |
| Position | y = Plattform-Oberkante − 8 (Sprite-Zentrum) |
| Schaden | Overlap → sofortiger Tod (`die()`, wie Lava) |
| Design-Regeln | ≥ 96px Abstand zu QBs/Goal, ≥ 150px zu playerStart, nie über Lücken, nie auf Moving-Platforms, max 1 Sprite pro Position |

## Zerstörbare Bricks

- große Milli zerbricht 'brick'-Plattformen beim Sprung von unten (`canBreakBrick()`) → +50 Punkte, Debris-Partikel
- kleine Milli: nur Bonk (Wobble)
- **Load-Bearing-Schutz**: Bricks, deren Fehlen das Level unlösbar machen würde, zerbrechen nicht (`isBrickLoadBearing()`, on-demand BFS ~50-100ms pro Bonk) — Wobble-Tween stattdessen

## Pilz-Tor (`coinGoal`)

- Optional in LevelData: Goal-Flag bleibt optisch gesperrt (alpha 0.4) bis `coins >= coinGoal`; ihr Overlap-Körper bleibt aktiv, `reachGoal()` verhindert den Abschluss bis zur Freigabe
- HUD und Schild direkt am Zielhaus zeigen „Ziel gesperrt: noch N Pilze (X / Y)“. Kontakt zeigt denselben Hinweis als Popup, höchstens alle 1500 ms Game-Time. Freigabe: „Haus offen!“ / „Ziel frei!“ + Glow-Tween + Arpeggio.
- Pilztor-Level erlauben Rückwärtskamera, damit fehlende Pilze nachgeholt werden können; L1-5 verlangt weiterhin 25 Pilze.
- Regeln: `coinGoal ≤ Coins im Level` (~60-70% der Coins empfohlen)

## Level-Elemente Phase 9 (datengetrieben)

Alle Elemente sind optional in `LevelData`, solver-agnostisch und dürfen nie Pflichtweg sein:

| Element | LevelData | Verhalten |
|---------|-----------|-----------|
| **Crumble-Plattformen** | `Platform.crumble: true` | 800ms nach Betreten bröckeln, 3s Respawn; Finale-Biome sky/ruins/canyon/space; jede Stelle hat sichere Alternativroute |
| **Eis-Plattformen** | `PlatformType 'ice'` | Nur bei Bodenkontakt: Beschleunigung/Trägheit und Rutschfaktor ×0.96 (zeitnormiert); `snow` bleibt griffig |
| **Förderbänder** | `Platform.conveyor: px/s` | Schiebt den Spieler beim Stehen (positiv = rechts); factory-Level, beide Richtungen |
| **Checkpoints** | `checkpoints: {x,y}[]` | Overlap aktiviert Respawn-Punkt (Flagge wird gelb); nach Tod Respawn dort, weiterhin 1 Leben Abzug; Pflicht ab width ≥ 16000 |
| **Wind-Zonen** | `windZones: {x,y,w,h,strength,intervalMs}[]` | Periodischer seitlicher Schub (Default alle 3s, ±strength) nur innerhalb des Rechtecks; transluzente Markierung |
| **Wasser-Zonen** | `waterZones: {x,y,w,h}[]` | Aktiviert Schwimm-Physik (Gravity 600, ↑ −250, Drift ×0.95) innerhalb des Rechtecks; bläuliches Overlay |
| **Schlüssel & Türen** | `keys: {x,y}[]`, `doors: {x,y,w,h}[]` | Alle Schlüssel sammeln öffnet sämtliche Türen (Alpha 0.2, Body disabled); nur Bonusräume, nie Start/Goal blockierend |
| **Kanonen** | `cannons: {x,y,dir,intervalMs,speed}[]` | Feuern tödliche Projektile (Default alle 2,5s); Schusslinien nie direkt auf Pflicht-Landeplätze |
| **Zeit-Tor** | `timeGate: number` | Goal bleibt gesperrt, bis X Sekunden vergangen sind; HUD-Countdown "Zeit-Tor: Xs" |
| **Multi-Goal** | `goals: Goal[]` | Zusätzliche goldene Flaggen mit eigenen Punkten; Berühren beendet das Level mit Bonus |
| **1-UP-Block** | `QuestionBlockContent 'oneup'` | QB gibt +1 Leben (1-UP-Popup + Arpeggio) |
| **Geheim-Bricks** | `hidden`, `brick_secret`, `brick_multi` | `hidden` wird beim Bonk sichtbar (+Pilz), `brick_secret` gibt Pilz, `brick_multi` mehrfach (300ms Cooldown) |

- Steigende Lava/Flut (L60/L18/L48) ist datengetrieben (`rising: { kind: 'lava' | 'water', speed? }`), folgt dem Spieler mit Chase-Abstand 560px und kann ihn nicht einkesseln; Flut (`kind: 'water'`) ist reitbar/nicht tödlich — nur Lava (`kind: 'lava'`) tötet bei Berührung
- Crumble via `Platform.crumble`, Windböen via `windZones`, fallende Hindernisse via `fallingHazards`-LevelData-Feld — keine Level-ID-Hardcodes

## Power-ups (Question Blocks)

| Inhalt | Wirkung | Punkte beim Öffnen |
|---|---|---|
| `coin` | Ein Pilz für das Körbchen | 100 |
| `mushroom` | Erdbeere zum Wachsen | 200 |
| `flower` | Zauberstab für Sternenstaub | 200 |
| `star` | Goldener Schmetterling für 5 Sekunden Schutz | 200 |
| `oneup` | Ein zusätzliches Leben | 0 |

## Spieler-Leben & Tod

- **3 Leben** beim Start
- **Unverwundbarkeit**: 2s nach Treffer (mit Blinken)
- **Tod durch**: Enemy-Kontakt (nicht-stompbar/seitlich), Lava, Timer-Ablauf, Fall unter Level
- **Level-Restart**: R startet am letzten Kontrollpunkt oder am Levelanfang neu und erhält die Leben. Ein Tod kostet ein Leben.
- **Game Over**: Leben = 0 → GameOver-Szene

## Fragezeichen-Blöcke (Question Blocks)

- **Mindestabstand**: 56px zwischen QB-Oberseite und darüberliegender Plattform (große Milli = 48px + 8px Buffer)
- **Triggern**: Spieler muss von UNTEN springen (player.body.touching.up && block.body.touching.down)
- **Inhaltstypen** der [Schatztruhen](release/MECHANICS.md) sind `coin`, `mushroom`, `flower`, `star` und `oneup`.
- **Nach Benutzung**: Wechselt zu `question_used` Texture

## Kamera

- Folgt Spieler horizontal (smooth lerp: 0.1)
- Bounds: 0, 0, level.width, max(GAME_HEIGHT, level.height); Startkamera zentriert den Spieler auch in tiefen Leveln.
- Die Grundgröße beträgt 1200 × 800 Pixel mit FIT-Skalierung. Auf dem Handy im Querformat passt sich die Höhe an.
- Parallax-Hintergrund: 7 bildschirmfeste Layers pro Biome; die Texturen scrollen mit Faktor 0–0.4 innerhalb der Flächen, damit lange Level keine Hintergrundlücken bekommen.

## Gegner-Typen

Igel ist wegen seiner Stacheln nicht stompbar. Schnecke: Stomp → eigener Panzer; laufenden Panzer von oben stoppen, seitlich kicken. Treffer-Schutz verhindert Schaden, nur der goldene Schmetterling besiegt Gegner durch Berührung.

Normale Gegner laufen durch andere Gegner hindurch und blockieren ihre Wege dadurch nicht. Ihre Kontakte mit Spieler und Boden bleiben erhalten. Bewegte Panzer besiegen andere normale Gegner weiterhin, der Boss bleibt geschützt.

### Stompbare Gegner (Spieler springt von oben drauf → +500 Punkte)

| Typ | Verhalten |
|-----|-----------|
| forest_imp | Läuft hin und her (edge-detection) |
| snail | Läuft hin und her |
| robot | Läuft hin und her |
| crab | Läuft seitlich |
| ghost | Schwebt, folgt Spieler langsam (+ Sinus-Bob) |
| squid | Schwebt im Wasser, folgt Spieler (+ Bob) |
| ufo | Schwebt, folgt Spieler langsam (+ Bob) |

### Nicht-stompbare Gegner (tödlich bei Kontakt)

| Typ | Verhalten |
|-----|-----------|
| woodpecker | Kommt aus Röhren (Pipes), auf/ab Tween |
| falling_stump | Startet unbeweglich, fällt wenn Spieler drunter, tweened zurück |
| wisp | Schwebt, erstarrt wenn Spieler hinschaut, folgt wenn wegschaut |
| owl | Schwebt über Spieler, folgt X-Achse, wirft Igelkugeln alle 3s |
| dart_acorn | Fliegt von rechts (konstante Geschw.) |
| fireball | Feuergeschoss der Gegner |
| boss | 3 HP, schiesst zielsuchende Feuerbälle alle 2s, nur Sternenstaub schadet ihm |

### Specht Mechanik

| Phase | Dauer |
|-------|-------|
| Aufsteigen | 1500ms |
| Oben bleiben | 3000ms |
| Absteigen | 1500ms |
| Pause | 2000ms |

- **hiddenY**: PipeTopY + 35
- **peekY**: PipeTopY - 50
- Müssen immer mit einer Pipe-Plattform verbunden sein

### Enemy-Edge-Detection

Bodengegner stehen beim Start mit der Unterkante ihres Arcade-Körpers auf der sichtbaren Oberfläche. Eine vorausschauende Fußprobe dreht sie vor Kanten um. Sie berücksichtigt aktive statische und bewegliche Kollisionskörper, einschließlich Eis. Unsichtbare Hilfsplattformen werden nicht erzeugt. Tests in EnemyGround und e2e/enemy-ground.test.ts.

- Boden-Gegner (velocity != 0) erkennen Kanten und drehen um
- Floating-Enemies haben keine Edge-Detection

### Enemy-Geschwindigkeit (biome-abhängig)

| Biome | Speed |
|-------|-------|
| Default | 80 |
| factory | 100 |
| volcano-lava | 100 |
| ruins | 110 |
| canyon-base | 120 |
| space-star | 100 |
| castle-final | 130 |

## Plattform-Typen

### Feste Plattformen (Solid)
`grass` `stone` `brick` `cave` `castle` `metal` `wood` `sand` `snow` `ruins` `space` `sandstone` `ground` `cloud` `water` `bubble`

- Solid-Plattformen: Player + Enemies kollidieren von allen Seiten
- Enemies drehen um bei Kanten

### Lava-Plattformen
`lava`

- NICHT in SOLID_TYPES (in `this.platforms`-Gruppe)
- Berührung → sofortiger Tod (`this.die()`)
- Auch für Rising-Lava-Mechanik genutzt

### One-Way Plattformen

Bewegliche Plattformen können mit `oneWay: true` ebenfalls nur von oben tragen. Der kreisende Aufzug in 12-3 nutzt das Feld, damit Sprünge von der Sandsteintrommel zur Seitenstufe von unten frei bleiben.
`platform_easy` `platform_medium` `platform_hard`

- Spieler kann nur von oben landen (checkCollision.down/left/right = false)
- Enemies kollidieren von allen Seiten

### Spezielle Plattformen
`pipe` (64x64) - Röhren für Spechte
`pipe_top` (80x24) - Röhren-Lippe, muss über pipe sein

## Bewegliche Plattformen

| MoveType | Bewegung |
|----------|----------|
| horizontal | `sin(time * 0.00002 * speed) * range` |
| vertical | `sin(time * 0.00002 * speed) * range` |
| circular | `cos/sin` mit `angle += speed * 0.0002` |

- Spieler wird mitgetragen — ausschliesslich positionsbasiert (`setX`/`setY`); `body.velocity` wird dabei nie überschrieben (Bugfix „Figur klebt auf dem Mover", R-057)
- Keine Gravity, immovable Body
- In 72 Leveln vorhanden; die 18 Hauptweg-Rewrites aus Phase 13/14 sind bewusst statisch und benötigen keinen Mover.

## Level-Struktur

### 90 Level, 15 Biomes, 6 Levels pro Biome

> **Level-Upgrade-Status (Phase 6b — ABGESCHLOSSEN)**: ALLE 15 Biome (90 Level) sind mit dem Element-Mix aufgebaut (Springs, Spikes, Breakable Bricks, Coin-Muster, variierte Moving-Plats, coinGoal-Levels; L90-Bossarena elementefrei). Invariant-Tests über alle 90 Level: `tests/ElementMix.test.ts`.

| Biome | Levels | Plattformen | Dekorationen |
|-------|--------|-------------|--------------|
| grasslands | 1-6 | grass, dirt | tree, bush |
| desert | 7-12 | sand, sandstone | cactus, rock, skull, pyramid |
| water | 13-18 | bubble, water | seaweed, bubble, coral, shell |
| ice-snow | 19-24 | snow, ice | snowflake, icicle, iceberg, penguin |
| sky-clouds | 25-30 | cloud | balloon, bird, sun, rainbow |
| forest | 31-36 | grass, dirt, wood | tree, bush, mushroom, log, vine |
| village | 37-42 | grass, dirt, brick | house, fence, barrel |
| beach-island | 43-48 | sand | palm, seagull, shell |
| factory | 49-54 | metal, brick | conveyor, crane, gear, smoke |
| volcano-lava | 55-60 | lava, stone | fire, ember, lava-rock |
| haunted-mansion | 61-66 | stone, brick | cobweb, tombstone, web, ghost |
| ruins | 67-72 | ruins, stone | pillar, statue, moss |
| canyon-base | 73-78 | stone, sandstone | canyon-rock, formation, eagle |
| space-star | 79-84 | space, metal | planet, rocket, asteroid, satellite |
| castle-final | 85-90 | castle, brick | banner, chain, torch, boss-flag |

### Biome-Finale Mechaniken

| Level | Biome | Mechanik |
|-------|-------|----------|
| L6 | grasslands | Windböen (seitlicher Schub alle 3s) |
| L12 | desert | Fallende Hindernisse (Fireball-Textur) |
| L18 | water | Steigendes Wasser (Plattform von unten) |
| L24 | ice-snow | Fallende Eiszapfen |
| L30 | sky-clouds | Bröckel-Plattformen (800ms, 3s Respawn) |
| L36 | forest | Fallende Äste |
| L42 | village | Windböen |
| L48 | beach-island | Steigende Flut |
| L54 | factory | Fallende Hindernisse |
| L60 | volcano-lava | Steigende Lava (0.4px/Frame) |
| L66 | haunted-mansion | Fallende Hindernisse |
| L72 | ruins | Bröckel-Plattformen |
| L78 | canyon-base | Bröckel-Plattformen |
| L84 | space-star | Bröckel-Plattformen |
| L90 | castle-final | Bosskampf (HP-Bar, Projektile, Arena-Wände) |

### Secret Rooms
- **15 Stück** (eines pro Biome, im 1. Level)
- Bestehend aus 1 Plattform + 3–5 Coins + optionalem QB
- Physikalisch erreichbar innerhalb MAX_PRACTICAL_JUMP

### Level-Anforderungen
- Die Breitensuche in `Physics.ts` prüft die Plattformwege aller 90 Level. Gegnerkontakte, Timing und freiwillige Aufgaben erfordern zusätzliche Spieltests.
- Jedes Level hat: Platforms, Coins, QuestionBlocks, Enemies, Decorations, MovingPlatforms, playerStart, goal, timeBonus
- HUD zeigt: `World-Level` (z.B. `1-1`, `9-3`), Score, Coins, Time, Lives
- BFS Solver berücksichtigt sowohl statische als auch bewegliche Plattformen
- Alle Coins und Plattformen und QBs sind erreichbar vom Spieler (0 unreachable QBs)

## Biome-Partikel-Effekte

| Biome | Partikel | Farbe |
|-------|----------|-------|
| volcano-lava | Asche | orange (#ff4400) |
| ice-snow | Schnee | weiss (#ffffff) |
| space-star | Sternenstaub | blau (#88ccff) |
| sky-clouds | Wolken | hellblau (#eeeeff) |
| haunted-mansion | Nebel | lila (#9966cc) |

## Dekorations-Animationen

| Type | Animation |
|------|-----------|
| fire / ember | Flackern (scaleX 0.8–1, scaleY 1–1.2, alpha 0.8–1) |
| bubble / seaweed | Schweben (y -= 6, Sine-Ease, random delay) |
| ghost / cobweb | Pulsieren (alpha 0.5–1, Sine-Ease) |

## Background-Animation
- **water / beach-island**: tilePositionY scrollt (Welle)
- **sky-clouds / space-star**: tilePositionX scrollt (Parallax)

## Punkte & Scoring

| Aktion | Punkte |
|--------|--------|
| Pilz sammeln | 100 |
| Gegner stompen | 500 |
| Boss-Treffer (Sternenstaub) | 200 |
| Schatztruhe öffnen | Je nach Inhalt 0, 100 oder 200 |
| Zielkontakt | Je nach Höhe 100, 2000 oder 5000 plus eventuelle Bonuspunkte |
| Level abschließen | 1000 plus verbleibende Sekunden, mindestens 1000 |

## Audio

Die Suite „Weltenreise“ umfasst 15 neu komponierte Themen. Die gezupfte Begleitung wechselt je nach Welt zwischen fünf Figuren. Der Mittelteil beginnt mit zurückgenommenem Schlagzeug. In der Reprise kehrt die Zupffigur in umgekehrter Reihenfolge zurück. Die Streicher führen ihre Stimmen in enger Lage. Kurze Reflexionen verteilen den Soloklang im Stereobild. Eis, Weltraum, Strand, Wald und Fabrik erhalten eigene Anschläge mit zusätzlichen Obertönen.

Die Themen laufen je nach Welt mit 84 bis 196 BPM. Jedes Biom hat drei eigene Takte für Bass und Schlagzeug, die sich als Ruf, Antwort und Kontrast abwechseln. In Takt 11–12 erklingt eine neue melodische Antwort. Die Zielfanfare kürzt bei langsamen Tempi den Schlussakkord auf die verbleibende Zeit vor dem Szenenwechsel. In geeigneten Melodiepausen antwortet ein Holzbläser mit zwei kurzen Akkordtönen. Am Zielhaus endet jede Welt mit einer eigenen Durkadenz auf ihrem Grundton und in ihrem Tempo.

- **15 eigenständige handkomponierte Biome-Songs** (`src/audio/biomeMusic.ts`), mit eingängigen Motiven, Antwortphrasen und Hook-Reprise in Takt 9; 16 Takte × 16 Steps. Keine Nintendo-Melodien.
- **Tondauern**: `melodyDurations` erhält die komponierten Notenlängen in Steps; 0 im Melodie-Track bedeutet Pause oder Fortsetzung ohne neuen Anschlag. Längere Noten klingen tatsächlich aus.
- **Arrangement pro Biom**: `arpEverySteps`, `percussionGain`, `leadGain`, `padGain`, `delaySend` steuern Dichte und Mischung. Die Melodie bleibt vorn, ruhige Biome haben weniger Schlagzeug und mehr Raum.
- **Harmonie**: Bassfiguren berücksichtigen Dur/Moll; Akkordflächen wechseln einmal pro Takt, statt sich vierfach über Akkordwechsel zu überlagern.
- Jede Welt hat eine eigene Besetzung. In Takt 5–8 wechselt das Soloinstrument. In Takt 5–12 ergänzt eine tiefere Gegenstimme die Melodie. Marimba, Celesta, Steelpan, E-Piano und Harfe haben einen schnellen Anschlag und klingen ab. Die drei Akkordstimmen verteilen sich auf Mitte, links und rechts. Congas, Shaker, Randschläge und Toms ergänzen die freien Plätze im Schlagzeugmuster. Ein gezupfter Bass mit zusätzlichem Grundton und wechselnde Arpeggien begleiten die gehaltenen Akkorde. Im Titelmenü spielt die Auswahl einer Welt ihr Arrangement an.
- **Scheduler**: `src/audio/musicPlayer.ts` — Lookahead-Scheduling (25ms-Poll, 0.12s Ahead) auf exakter `ctx.currentTime`-Timeline. Audio-Knoten werden bei Ende/Stop freigegeben; Percussion-Noise verwendet einen festen Seed.
- **SFX** separat via GameScene playNote/playChord (Coin, Gate-Arpeggio, QB).
- Start bei erstem User-Input (AudioContext-Resume), Stop bei Tod/Pause/Levelwechsel.

| Biom | BPM | Musikalische Stimmung |
|------|----:|-----------------------|
| grasslands | 158 | Fröhlich, federnd, einprägsame Abenteuermelodie |
| desert | 116 | Geheimnisvoll, orientalisch gefärbte Melodik |
| water | 88 | Fließend, sanft und schwebend |
| ice-snow | 128 | Glitzernd, leicht und klar |
| sky-clouds | 166 | Luftig, aufsteigende Melodiebögen |
| forest | 110 | Warm, verspielt und märchenhaft |
| village | 146 | Gemütlich, tänzerisch und freundlich |
| beach-island | 102 | Sonnig und beschwingt |
| factory | 154 | Rhythmisch, präzise und vorwärtsdrängend |
| volcano-lava | 190 | Treibend und spannungsvoll |
| haunted-mansion | 84 | Gespenstisch und zurückhaltend |
| ruins | 120 | Geheimnisvoll und erkundend |
| canyon-base | 178 | Weit, abenteuerlich und beweglich |
| space-star | 94 | Funkelnd, ruhig und schwerelos |
| castle-final | 196 | Dramatisch, entschlossen und melodisch |

## Level Solver (Physics.ts BFS)

- BFS-Pathfinding mit `isSolvable()`, `findPath()`, `getReachablePlatforms()`
- Berücksichtigt Moving Platforms (32 diskrete Positionen, volle 360° Abdeckung)
- Prüft: MAX_JUMP_DISTANCE, MAX_JUMP_UP, MAX_FALL_DOWN
- `findPlatformUnderPoint()` findet Start-Plattform

## Hilfsfunktionen (Level-Generierung)

```
createPlat(x, y, w, h, type)  - Plattform
createCoin(x, y)              - Pilz
createQB(x, y, contents)      - Fragezeichen-Block
createEnemy(x, y, type)       - Gegner
createDeco(x, y, type)        - Dekoration
createGoal(x, y, pts)         - Ziel
createMovingPlat(x, y, w, h, type, moveType, range, speed) - Bewegliche Plattform
```

## UI/Menüs

- **Titelmenü**: Biome-Auswahl (Tabs), Level-Buttons, Steuerungsinfo
- **HUD**: Score, Coins, World, Time, Lives (oben)
- **Boss-HP-Bar**: Graphics-Rectangle (L90, über HUD, Depth 1001)
- **Game Over**: Score-Anzeige
- **Level Clear**: Nach freigeschaltetem Zielkontakt bleibt die Figur an ihrer erreichten Position in Idle-Pose stehen. Spieler-Tweens werden beendet, Bewegung und Physikkörper deaktiviert; keine erneute Schwerkraft und kein automatisches Weiterlaufen. Timer pausiert; Abschlussanzeige, Punkte und Auto-Übergang nach 2000 ms bleiben erhalten. Gesperrte Ziele ändern die Steuerung nicht. Beim ersten Abschluss zeigt die Zielkarte neben dem nächsten Abenteuer das Gartenstück mit Bild und Namen. Das Gartentor im Titelmenü zeigt das zuletzt abgeschlossene Motiv.

## Landschaft, Bilderbuchgrafik und Dramaturgie

- `src/art/pixelAssets.ts` erzeugt einheitliche weiche, gerundete Grafiken: Laufphasen für fünf Bodengegner, eigenes Schneckenhaus, Specht- und Waldgeist-Zustände, vier Pilzphasen sowie lesbare Power-ups.
- `src/rendering/terrain.ts` kachelt Bodenflächen in nativer Kachelgröße; Deckkachel einmal oben, separate Füllkacheln darunter. Statische TileSprites behalten die vollständige Kollisionsfläche. Mover nutzen gleich große gekachelte Panels. Röhrenlippen verwenden `pipe_top`, Eis hat eine eigene Grafik.
- Welt 1 führt Gegnerrollen schrittweise ein. L2 ist 7300 px lang, mit sechs Waldwichtel/Schnecke, zusammenhängenden Hügeln, kurzen Lücken und einer begehbaren Bonusnische. Weitere Welt-1-Nischen und massive Erdflächen erhalten die optionalen Höhenwege.
- Alle weiteren 84 Level haben individuell gewählte Ruhe- und Belohnungsbereiche, biomtypische Gegner und Pilzführungen; massives Terrain lässt untere Routen frei. L50/L55 besitzen zusätzliche Rettungswege, L61/L67/L85 Seitenkammern.
- Erdbeeren rollen, Zauberstäbe bleiben stehen, Schmetterlinge hüpfen. Power-ups erscheinen zunächst über dem Block; die Physik startet nach dem Auftauchen. Versteckte Einzelblöcke geben nur einmal einen Pilz.
- Spechte bleiben bei Spielernähe in der Röhre; Game-Time-Zyklus: verborgen 1800 ms, aufsteigen 650 ms, offen 1400 ms, absteigen 650 ms.
- Röhrenzugang: ↓ auf dem Deckel; Prüfung anhand der Füße, für kleine und große Figur identisch. L1-Warps behalten ihre Ziellevel.
- L90: 7600 px, ein Boss mit 3 HP, keine Nebenpatrouillen. Zauberstäbe sind auf dem Bodenweg erreichbar; verbrauchte Zauberstabtruhen regenerieren nach sechs Spielsekunden ohne Zauberkraft. Die Flagge bleibt bis zum Boss-Sieg gesperrt; HP-Bar skaliert auf die tatsächlichen Start-HP. Nach der letzten Flagge erscheint der Siegesbildschirm statt eines erneuten Bosslevels.
- Die Hauptfahne muss ab dem Levelstart und ab jedem Checkpoint über feste Trittflächen erreichbar sein. Bewegliche und bröckelnde Plattformen bieten zusätzliche Varianten.
- Solver prüft Auf- und Abwärtssprünge mit vorzeichenrichtiger Ballistik. Aufstieg ist durch min(MAX_JUMP_UP, v²/(2g)) begrenzt; höhere Ziele erhalten keine fiktive Flugzeit. Alle 90 Level bestehen die Prüfung ohne automatische Zusatzplattformen.

## Klassische Figuren und Bonuselemente

In 24 ausgewählten Leveln ergänzen drei neue Gegnerrollen und drei optionale Elemente die vorhandenen Mechaniken. L1/L2 bleiben als Einführung übersichtlich, L11 behält seinen Gegner-Pin, L90 bleibt eine reine Bossarena. Das Level-Array wird deterministisch durch `classicExpansion.ts` ergänzt; die solide Pflichtgeometrie bleibt unverändert.

| Figur / Element | Verhalten |
|-----------------|-----------|
| Flügelschnecke (`winged_snail`) | Schwebt auf einer festen vertikalen Bahn mit 48 px Amplitude. Erster Stomp entfernt Flügel und macht ihn zum normalen bodengebundenen Schnecke; erst der nächste Stomp erzeugt einen Panzer. |
| Panzerkäfer (`crystal_beetle`) | Läuft auf dem Boden, widersteht Sternenstaub und wird beim Stomp zu einem eigenen kickbaren Panzer. Bewegte Käferpanzer lassen sich wie Schneckenhaus von oben stoppen. |
| Bombengegner (`pinecone`) | Stomp oder Sternenstaub zündet eine blinkende Lunte für 1500 ms Game-Time. Danach Explosion im Radius 90 px; Schaden am Spieler, andere normale Gegner werden besiegt, der Boss bleibt geschützt. |
| Lianen (`vines`) | Vier Kletterabkürzungen zu vorhandenen Bonuswegen. ↑/↓ klettert mit 180 px/s, loslassen hält; Z springt mit −450 px/s ab, seitliche Richtung verlässt die Ranke sofort. Außerhalb der Ranke bleibt die direkte Steuerung unverändert. |
| Feuerarme (`fireBars`) | Vier rotierende Arme mit vier Kugeln im 16-px-Abstand, langsamer positiver oder negativer Winkelgeschwindigkeit. Kollision verursacht Schaden; Bodenweg darunter bleibt frei. |
| Rote Pilzringe (`redCoinChallenges`) | Sechs Ringe starten 6–8 sichtbare rote Pilze und 10–14 Sekunden Game-Time. Alle sammeln gibt 1-UP oder 1000 Punkte; einzelne rote Pilze zählen regulär. Nach Ablauf kann nach Verlassen und erneutem Betreten des Rings wiederholt werden. Ein vollständig geschaffter Ring belohnt nur einmal pro Levelversuch. |

Neue Grafiken in `src/art/classicAssets.ts`: 18 maßgleiche, weich schattierte Texturen für Figuren, Panzer, Statusbilder und Elemente. `ClassicElements.ts` verwaltet Lianen, Feuerarme, Challenges und Shutdown; `ClassicEnemyRules.ts` enthält testbare Regeln für Flügel, Feuerresistenz, Bombenlunte und Explosionsradius. Keine neue Mechanik sperrt das Levelziel oder wird für die Solver-Lösbarkeit vorausgesetzt.

## Aktuelle Grafikrichtung — knuffige Bilderbuchwelt

Die Grafik orientiert sich an der freundlichen, ausdrucksstarken Stimmung moderner Jump-and-Runs: runde Formen, warme Pastellfarben, große Augen und farbige Schatten. `storybookPlayer.ts` erzeugt alle Spielerposen; `storybookPrimitives.ts` bündelt weiche Formen für Gegner, Blöcke, Pilze und Power-ups. Die Framegrößen und Fußpositionen bleiben erhalten. Die Render-Konfiguration nutzt Antialiasing ohne Pixelrundung.

`storybookScenery.ts` erzeugt sieben Parallax-Ebenen je Biom (105 Texturen) mit individuellen Motiven, sanftem Himmelslicht und nahtlos wiederholten Rändern. Neun zentrale Dekotexturen erhalten passende runde Silhouetten. Menü, HUD und Ergebnisbildschirm verwenden helle, gerundete Karten und gut lesbare dunkle Schrift. Levelgeometrie, Kollisionsgrößen und direkte Steuerung bleiben unverändert. Es handelt sich um eine eigene prozedurale 2D-Bilderbuchoptik.

`storybookSkies.ts` zeichnet die Himmelsmotive der 15 Biome, darunter Polarlicht, Unterwasserstrahlen, ein Fabrikzahnrad und einen Ringplaneten. Die Motive werden mit der ersten Hintergrundebene erzeugt und wiederholen sich an den Bildrändern. Sie haben keine Kollisionen.

Die Statuskarten in `src/rendering/hud.ts` besitzen eigene Symbole und bleiben mit Rand innerhalb des Bildes. Die Zeit nutzt dunkle Farben für Warnstufen. Leveltitel und Steuerung erhalten helle Hintergründe, damit sie vor allen Biomen lesbar bleiben. `HudPresentation` prüft Kartenränder, Symbole und Schriftkontrast. Die Levelkarte zeigt Titel und Zielhinweis am Desktop zwischen Zeit und Leben, auf Touchgeräten nebeneinander unter den Statuskarten. Die Bossleiste sitzt unter der Levelkarte. Regressionstest in `e2e/hud-layout.test.ts`.

## Levelvielfalt — 18 neue Hauptwege

Referenzanalyse und Umsetzung: [LEVEL_VARIETY_ANALYSIS.md](LEVEL_VARIETY_ANALYSIS.md). L8/9/14/20/28/32/33/38/44/50/58/62/68/70/74/80/86/87 besitzen vollständig neue Geometrie: Schlucht, Becken/Galerien, Eisfelder, Turm, lange Verzweigungen, Dächer, Buchten, Maschinenetagen, Krater, Spuksäle, Felsbänder und Orbitinseln. Alle 18 sind unter 5000 px breit; der Turm ist 2800 px hoch. Sie haben individuelle Abschnittslängen und Checkpoints statt gleicher Vollausstattung mit Movern/Federn/Stacheln.

Die Kamera folgt in diesen Leveln und bei optionalen Rückwegen in beide Laufrichtungen. Die alte gleiche Abfolge von sechs Levelrollen je Biom ist kein weiteres Designziel. Direkte Steuerung, biomebewusste Lösbarkeit und verbindliche Pins bleiben erhalten. Die 18 Hauptwege benötigen keine Sonderaktionen. Zusätzliche Kollisionskurvenprüfungen berücksichtigen kleine und große Körper; echte Runtime-Playtests bleiben neben den vorbereiteten E2E-Fällen notwendig.

Die zweite Welle ergänzt L9 als Pyramide mit inneren Rückwegen, L33 mit Wurzelkammern und Lichtungen, L68 mit Tempelhöfen und Steinarkaden, L70 mit einer tiefen Grabung und Stufenpyramide, L86 mit oberer Zugbrücke und tiefem Wartungsweg sowie L87 mit Kerkerkammern und Lichthöfen. Alle veralteten Objektkoordinaten werden vollständig ersetzt.

## Reaktive Landschaft und Blütentreppe

Die erste Wiese führt eine optionale Folge von drei begehbaren Blüten mit einem vierstufigen Klangmotiv ein. Eine Berührung der Knospe beginnt die Folge. Die dritte Blüte belohnt ihre erste Landung mit 500 Punkten. Kleine Glockenpflanzen reagieren in allen 15 Biomen auf die Nähe der Figur. Die Figuren in allen drei Formen zeigen eigene Aufstiegs- und Fallposen. Die Entwürfe für alle 90 Level und ihre Abnahmekriterien stehen im [Spielplan für lebendigere Welten](WONDER_SPIELPLAN.md).

Der Kronenweg in 6-2 legt beim Betreten des Astes die Sicht auf den nächsten Absatz frei. Die rhythmische Kolbenfolge in 9-2 verbindet den Wartungsgang mit der oberen Etage. Lampen und Klänge melden das Ausfahren der Kolben.

### Erste drei Pilotabschnitte des Regieplans

In 1-1 öffnet sich das Gras bei Annäherung innerhalb von 350 ms. Erst die Berührung der Knospe erzeugt die erste Blüte. Der Wiesenboden darunter bleibt frei von Patrouillen. In 6-2 führt ein schräger Stamm vom unteren Weg durch eine einseitig begehbare Krone. Links liegt ein Nest. Auf Landungen am unteren Stamm antwortet der Specht mit zwei kurzen Holzschlägen.

In 9-2 startet die Bodenplatte einen Zyklus von 3240 ms. Die drei Warnlampen folgen im Abstand von 540 ms. Nach 120 ms beginnt der Hub. 245 ms nach dem jeweiligen Lichtsignal ist der Kolben oben, trägt die Figur und klingt. Das rote Paket erreicht mit dem dritten Schlag das obere Stockwerk. Ein Gitter lässt die Figur von unten durchspringen. Der feste Weg über die Westtreppe bleibt offen.

### Weitere Szenen in Wald bis Vulkan

Die Kokosnuss in 8-3, die Kabinen in 9-4 und die Flöße in 10-2 tragen die Figur auf ihren sichtbaren Bahnen. In 8-6 bewegen sich die Bojen mit der steigenden Wasseroberfläche.

Die Kokosnuss trägt bereits am Stamm und während des Falls. Der Wasserring erscheint beim Aufprall. In 8-3 fängt ein tiefer Strand verfehlte Sprünge zwischen den ersten Inseln auf. Sandtritte führen zurück nach oben. Feste Sandstücke schließen die schmalen Übergänge. Unter dem Zickzackweg liegt ein Auffangboden mit einem Tritt zurück zum Ufer.

Die Startkoordinaten bezeichnen die Mitte der kleinen Milli. Die große Milli und Milli mit Zauberstab starten acht Pixel höher, damit ihre Füße dieselbe Höhe behalten. Das gilt auch beim Wiedereinstieg am Kontrollpunkt. Unter den frühen Treppen in 1-4, 4-4 und 8-4 liegen tragende Rückwege. Weitere Auffangflächen liegen in 2-5, 8-1 und 13-3. In 11-1 schließt ein Stück Boden die Lücke unter der Treppe.

In 8-1 führt eine Perle zu sechs roten Pilzen unter dem Steg. Eine Trittstufe führt zurück ans Ufer. In 9-1 fährt ein Paket über beide Bänder und eine Schiene. Das Etikett über der Rampe bringt einmalig Punkte. In 12-3 rastet eine rollende Sandsteintrommel ein und dient als Tritt zur seitlichen Stufe.

24 Bodenprofile ergänzen die bestehenden Hauptwege der Welten 6–10. An den freiwilligen Kontaktstrecken folgen Motive aus den jeweiligen Biomen. Die Eichel in 6-1 trägt erst nach dem Stillstand. Ein bewegter Panzer kann in 6-5 den hohlen Stamm treffen. Der Ast in 6-6 zeigt vor dem Fall Laub und einen Schatten. Die Szenen verwenden Spielzeit und geben Grafik sowie gegebenenfalls Kollisionen beim Szenenwechsel frei. Die noch offenen Spielhandlungen sind im [Regieplan](REGIE_06_10.md) vermerkt.
## Material und Spielaufgaben

Die Landschaft erhält pro Material eigene Schichten und Oberflächendetails. Gras zeigt Wurzeln und Kiesel, Ruinen zeigen Fugen und Risse, Eis zeigt Adern und Metall zeigt Nieten. Die Grafik folgt den bestehenden Kollisionsflächen.

Freiliegende Ecken von Böden und Plattformen erhalten sanfte Rundungen. Zusammenhängende Flächen behalten geschlossene Übergänge. Schwebende Plattformen erhalten durchgehende Farbverläufe und Lichtkanten. Die Kollisionsflächen und Sprungwege bleiben unverändert.

Die Regiepläne ergänzen freiwillige Aufgaben an vorhandenen Wegen. Kontakte, Sprünge, Pausen und Rückwege lösen sichtbare und hörbare Antworten aus. Der Punktefund ist einmalig. Die Hauptfahne bleibt ohne diese Aufgaben erreichbar. In der Burgarena bleibt der Bosskampf unverändert. Die Kapitelpläne halten die konkreten Aufgaben und offenen Spielproben fest.

## Motivation und Bilderbuch

Jedes Level erhält eine sichtbare Reaktion auf Bewegung oder eine vorhandene Spielaktion. In den Welten 1–5 liegen die markierten Reaktionen auf geprüften Flächen. In den Welten 6–10 folgen die Szenen tatsächlichen Sprüngen, Landungen, Wendungen oder Pausen. Die späten Welten nutzen unter anderem Gegner, Schlüssel, Sprungspuren und Landungen. Die Reaktionen ändern die feste Kollisionsgeometrie nicht.

Ein freigegebenes Ziel zeigt für die Dauer des normalen Abschlusses eine illustrierte Vorschau. Die Bilderbuchübersicht in der Levelwahl zeigt abgeschlossene Level und beobachtete Szenen. Ein vollständiges Weltbild erscheint nach sechs Abschlüssen. „Weiter“ startet das gespeicherte offene Level. Die freie Levelwahl bleibt erhalten. Der Fortschritt wird lokal gespeichert. Ohne verfügbaren Speicher bleibt er für die Sitzung erhalten.

Ein Klick oder Tipp auf „Tagebuch öffnen“ schlägt Millis Bilderbuch bei der gewählten Welt auf. Jede Seite zeigt sechs Einträge. Beim Blättern bleibt die Levelwahl im Hintergrund unverändert. Ein Klick auf einen Eintrag wählt das Level aus, ohne es zu starten. Wer das Tagebuch schließt oder Esc drückt, kehrt zur bisherigen Auswahl zurück.

Die drei getrennten Routen in 5-6, 6-2 und 15-2 können als obere oder untere Variante gesammelt werden. Ohne belegte Landung bleibt die Route unmarkiert. Die einzelnen Zielbilder und offenen Spielproben stehen im [Motivationsplan](MOTIVATION.md).

Freiwillige Fundfolgen geben den Wegen ein zweites Ziel. Ihre Markierungen reagieren auf die jeweilige Bewegung und zeigen am Ende eine lokale Illustration. Der Hauptweg bleibt frei. Die [Fundübersicht](SIDE_DISCOVERIES.md) führt die Aktionen pro Level auf.

## Zaubergarten und freiwillige Räume

Im Hauptmenü steht der grüne Knopf „Zaubergarten öffnen“ neben dem Tagebuch. Ein Klick oder Tipp darauf öffnet die Übersicht der 15 Welten. Reguläre Abschlüsse füllen die 90 Plätze. Sechs Stücke einer Welt ermöglichen ihre wiederholbare Szene. Nach fünf, zehn und fünfzehn vollständigen Welten erscheinen Teich, Wasserfall und Laternenfest. Die Auswahl bietet Hinweise und startet auf Wunsch das zugehörige Level.

Markierungen im Level reagieren auf Landungen, Bewegung, Pausen oder andere Aktionen. An gesonderten Eingängen öffnet ↓ einen freiwilligen Raum. Auf Touchgeräten erscheint dafür eine Kontexttaste. Zeitweilige Formen, bewegliche Träger und die kurzen Bonusräume lassen sich verlassen, ohne den Hauptweg zu verändern. Die Perlenkammer und die Räume mit veränderter Schwerkraft verwenden eigene Spielzeit und setzen danach am Eingang fort.

Kristalle, Begegnungen, Rettung, Geheimausgang und Medaillen werden beim regulären Ziel gespeichert. Die Federkappe ist im Garten an- und ablegbar. Der [Motivationsplan](MOTIVATION.md) enthält die Levelideen und den Umsetzungsstand.
