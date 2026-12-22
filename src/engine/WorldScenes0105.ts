import type Phaser from 'phaser';
import type { LevelData, Rect } from '../data/levels';
import { TERRACES, PIPE_BRICK, SECRET_LEDGE, SUN_MIRRORS } from '../data/levels/earlyScenes';
import { TEMPLE_ARCS } from '../data/levels/water';
import { windPhase } from './EarlyScenes';
import { advanceOrchardRace, ORCHARD_TRAVEL_MS, type OrchardRace } from './OrchardApple';
import { SideDiscoveries0105 } from './SideDiscoveries0105';
import { resolveSceneRewards, type SceneRewardCallbacks } from './SceneRewards';

type Body = Phaser.Physics.Arcade.Body;
type Sprite = Phaser.Physics.Arcade.Sprite;
type Point = { x: number; y: number; w?: number };
type SceneKind = 'bloom' | 'orchard' | 'block' | 'vine' | 'coins' | 'wind' |
  'cave' | 'land' | 'mirror' | 'patrol' | 'water' | 'key' | 'rise' |
  'slide' | 'turn' | 'crumble' | 'drop';

type ScenePlan = { kind: SceneKind; motif: string; color: number; accent: number; bonus?: boolean;
  /** The scene finish is the discovery payout, not a separate scene bonus. */
  finishPaysDiscovery?: boolean;
  /** The snow-island landings are the discovery steps: completion routes through `finish()` once. */
  sharedDiscovery?: boolean };

/** Every chapter has its own activity. Points for the landing activities are the
 * actual stage-route surfaces, rather than a second, invisible set of platforms. */
export const WORLD_SCENES_0105: Readonly<Record<number, ScenePlan>> = {
  1:  { kind: 'bloom',   motif: 'Blütenkrone', color: 0xee87a2, accent: 0xffe6a3 },
  2:  { kind: 'orchard', motif: 'Obstkorb', color: 0xd78a50, accent: 0xffd69a },
  3:  { kind: 'block',   motif: 'Blattkranz', color: 0x70ac65, accent: 0xffe79a, bonus: true, finishPaysDiscovery: true },
  4:  { kind: 'vine',    motif: 'Vogelnest', color: 0x83a953, accent: 0xffdf83, bonus: true },
  5:  { kind: 'coins',   motif: 'Margeriten', color: 0xf6eac0, accent: 0xf6bd50 },
  6:  { kind: 'wind',    motif: 'Pusteblumen', color: 0x9aca83, accent: 0xffedb5, bonus: true },
  7:  { kind: 'cave',    motif: 'Sandkaskade', color: 0xd5935d, accent: 0xffda8b, bonus: true },
  8:  { kind: 'land',    motif: 'Oasenbach', color: 0x65bfc1, accent: 0xffe9aa, bonus: true },
  9:  { kind: 'mirror',  motif: 'Sonnenspiegel', color: 0xe6a751, accent: 0xfff0a8, bonus: true },
  10: { kind: 'coins',   motif: 'Libellen', color: 0x57b8b0, accent: 0xffd276 },
  11: { kind: 'patrol',  motif: 'Staubfächer', color: 0xc89262, accent: 0xffdd9b, bonus: true },
  12: { kind: 'land',    motif: 'Grabkammer', color: 0xb47863, accent: 0xffd78b, bonus: true },
  13: { kind: 'water',   motif: 'Muscheln', color: 0xf09284, accent: 0xbef5ed, bonus: true },
  14: { kind: 'water',   motif: 'Luftglocken', color: 0x83dce0, accent: 0xe3ffff, bonus: true },
  15: { kind: 'key',     motif: 'Fächerkoralle', color: 0xeb846d, accent: 0xffdba0, bonus: true },
  16: { kind: 'coins',   motif: 'Harfenbogen', color: 0x8bc8bd, accent: 0xffe1a2 },
  17: { kind: 'patrol',  motif: 'Leuchtfische', color: 0xf6bd6d, accent: 0xffffb1, bonus: true },
  18: { kind: 'rise',    motif: 'Muschelhorn', color: 0x69bbcc, accent: 0xffe2aa, bonus: true },
  19: { kind: 'slide',   motif: 'Schleifspur', color: 0x79aacf, accent: 0xff956b, bonus: true },
  20: { kind: 'land',    motif: 'Schneeinseln', color: 0xb7d8ed, accent: 0xf3ffff, bonus: true, finishPaysDiscovery: true, sharedDiscovery: true },
  21: { kind: 'key',     motif: 'Eisfenster', color: 0x83bcd9, accent: 0xe4ffff, bonus: true },
  22: { kind: 'land',    motif: 'Eisriss', color: 0x80bce2, accent: 0xf3ffff, bonus: true },
  23: { kind: 'coins',   motif: 'Polarlicht', color: 0x61d7b1, accent: 0xe5fcb0 },
  24: { kind: 'land',    motif: 'Eissplitter', color: 0x88b6d9, accent: 0xf0fbff, bonus: true },
  25: { kind: 'land',    motif: 'Wolkenringe', color: 0x8ab4d6, accent: 0xffefb7 },
  26: { kind: 'wind',    motif: 'Papierdrachen', color: 0xe889a7, accent: 0xffe4a4, bonus: true },
  27: { kind: 'key',     motif: 'Orgelringe', color: 0x8ebfdf, accent: 0xffdc90 },
  28: { kind: 'turn',    motif: 'Nebelfenster', color: 0xb0ccdf, accent: 0xffe0a1, bonus: true },
  29: { kind: 'crumble', motif: 'Flugschatten', color: 0x8aa9cb, accent: 0xffde9c, bonus: true },
  30: { kind: 'drop',    motif: 'Wolkenbruch', color: 0xb0cce3, accent: 0xb4e99e, bonus: true },
};

const clamp = (n: number) => Math.max(0, Math.min(1, n));
const grounded = (body: Body) => body.blocked.down || body.touching.down;
const MIRRORS = [SUN_MIRRORS[1], SUN_MIRRORS[0]];
const BLOCK_ROUTE: readonly Point[] = [PIPE_BRICK, { x: 2600, y: 430 }, { x: 2950, y: 430 },
  { x: 3300, y: 430 }, { x: 3450, y: 390 }];

export function landsOnScenePoint(body: Body, point: Point): boolean {
  return !!body.enable && grounded(body) && Math.abs(body.bottom - point.y) < 4 &&
    body.right >= point.x - (point.w ?? 70) / 2 && body.left <= point.x + (point.w ?? 70) / 2;
}

export function insideSceneRect(body: Body, rect: Rect): boolean {
  return body.center.x >= rect.x && body.center.x <= rect.x + rect.w &&
    body.center.y >= rect.y && body.center.y <= rect.y + rect.h;
}

function touches(body: Body, p: Point, radius = 30): boolean {
  return body.right >= p.x - radius && body.left <= p.x + radius &&
    body.bottom >= p.y - radius && body.top <= p.y + radius;
}

function stagePoints(level: LevelData): Point[] {
  return (level.stageEvents?.[0]?.targets ?? []).map(t => ({ x: t.x, y: t.y - t.h / 2, w: t.w }));
}

function platformPoints(level: LevelData): Point[] {
  if (level.id === 1) return (level.bloomTrail?.flowers ?? []).map(p => ({ ...p, w: 110 }));
  if (level.id === 8) {
    // Landing tops under the original oasis flight paths.
    return [[917, 397], [1271, 551], [1638, 723], [2040, 888], [2460, 1016]]
      .flatMap(([x, y]) => {
        const p = level.platforms.filter(p => !['lava', 'pipe', 'pipe_top', 'hidden', 'brick', 'brick_multi', 'brick_secret'].includes(p.type) &&
          Math.abs(p.x - x) <= p.w / 2 - 15 && Math.abs(p.y - p.h / 2 - y) < 100)
          .sort((a, b) => Math.abs(a.y - a.h / 2 - y) - Math.abs(b.y - b.h / 2 - y))[0];
        return p ? [{ x, y: p.y - p.h / 2, w: 65 }] : [];
      });
  }
  if (level.id === 20) return [
    { x: 3175, y: 520, w: 150 }, { x: 3355, y: 490, w: 70 }, { x: 3560, y: 535, w: 140 },
  ];
  if (level.id === 25) return [{ x: 310, y: 580, w: 130 }, { x: 650, y: 545, w: 130 }];
  if (level.id === 29 || level.id === 30) return level.platforms.filter(p => p.crumble)
    .sort((a, b) => a.x - b.x).map(p => ({ x: p.x, y: p.y - p.h / 2, w: p.w }));
  return stagePoints(level);
}

function coinGroups(level: LevelData, coins: Sprite[]): Sprite[][] {
  if (level.id === 5) return TERRACES.map(t => coins.filter(c => c.x >= t.left && c.x < t.right && c.y >= t.top && c.y <= t.bottom));
  if (level.id === 10) return [-1, 1].map(side => coins.filter(c => (c.x - 1910) * side > 0 && Math.abs(c.x - 1910) <= 440));
  if (level.id === 16) return TEMPLE_ARCS.map(row => coins.filter(c => row.some(p => p.x === c.x && p.y === c.y)));
  if (level.id === 23) return [0, 1, 2].map(i => coins.filter(c => c.x >= 4100 + i * 700 && c.x < 4800 + i * 700));
  return [];
}

/**
 * Optional scenes read real game state. No terrain, player velocity, enemy,
 * coin, or collision state is changed here. All animation uses game delta.
 */
export class WorldScenes0105 {
  readonly plan: ScenePlan;
  readonly points: Point[];
  private readonly art: Phaser.GameObjects.Graphics;
  private readonly discoveries: SideDiscoveries0105;
  private readonly groups: Sprite[][];
  private readonly pipeTops: LevelData['platforms'];
  private readonly iceSurfaces: LevelData['platforms'];
  private readonly marks: Point[];
  private readonly kiteCoins: Sprite[];
  private readonly visited = new Set<number>();
  private readonly patrols = new Map<Sprite, { velocity: number; side: number; turned: boolean }>();
  private elapsed = 0;
  private started = false;
  private startedAt = 0;
  private orchardRace: OrchardRace = { elapsed: null, playerWon: null };
  private complete = false;

  get hasResponded(): boolean { return this.complete || this.discoveries.hasCompleted; }
  get sideDiscovery() { return this.discoveries.snapshot; }

  /** Forward only actual bud and flower interactions from BloomTrail. */
  bloomLanded(step: number): void {
    if (this.destroyed || this.plan.kind !== 'bloom' || !Number.isInteger(step)) return;
    if (step === 0 && !this.started) {
      this.started = true;
      this.startedAt = this.elapsed;
    } else if (this.started && step === this.visited.size + 1 && step <= this.points.length) {
      this.visited.add(step - 1);
      this.pulse = this.elapsed;
      if (step === this.points.length) this.complete = true;
    }
    this.discoveries.bloomLanded(step);
  }
  private pulse = -Infinity;
  private previousX?: number;
  private lastDirection = 0;
  private lastTurnY = Infinity;
  private lastTurnX?: number;
  private turns = 0;
  private waterInside = new Set<number>();
  private windStates = new Set<string>();
  private readonly pipeNotes = new Map<number, number>();
  private caveEntry = 0;
  private sliding = false;
  private snowStopped = false;
  private dropped = false;
  private readonly firstCrumble?: Point;
  private destroyed = false;
  // Cache only scenes whose geometry is static between state changes and pulses.
  private drawingCached = false;
  private cachedMarks = 0;
  private cachedDetails = 0;
  private cachedVisited = 0;
  private cachedStarted = false;
  private cachedComplete = false;

  private readonly note: (step: number) => void;
  private readonly reward: () => void;
  private readonly discoveryReward: () => void;

  constructor(scene: Phaser.Scene, private readonly player: Sprite, private readonly level: LevelData,
    coins: Phaser.Physics.Arcade.StaticGroup, private readonly enemies: Phaser.Physics.Arcade.Group,
    callbacks: SceneRewardCallbacks = {}) {
    const resolved = resolveSceneRewards(callbacks);
    this.note = resolved.note;
    this.reward = resolved.reward;
    this.discoveryReward = resolved.discoveryReward;
    this.plan = WORLD_SCENES_0105[level.id];
    this.points = platformPoints(level);
    this.firstCrumble = this.points[0];
    this.groups = coinGroups(level, coins.getChildren() as Sprite[]).map(group => group.sort((a, b) => a.x - b.x));
    this.pipeTops = level.id === 27 ? level.platforms.filter(p => p.type === 'pipe_top') : [];
    this.iceSurfaces = this.plan.kind === 'slide' ? level.platforms.filter(p => p.type === 'ice' || p.type === 'snow') : [];
    this.marks = this.staticMarks();
    this.kiteCoins = level.id === 26 ? (coins.getChildren() as Sprite[]).filter(c =>
      c.x >= 1060 && c.x <= 1360 && c.y < 300) : [];
    this.art = scene.add.graphics().setDepth(-2);
    // The snow islands share their contacts, notes and prize with the landing scene.
    this.discoveries = this.plan.sharedDiscovery
      ? new SideDiscoveries0105(scene, level, () => {}, () => this.finish())
      : new SideDiscoveries0105(scene, level, this.note, this.discoveryReward);
  }

  /** Called alongside the normal block interaction. */
  hitBlock(x: number, y: number): void {
    if (this.destroyed || this.level.id !== 3 || Math.abs(x - PIPE_BRICK.x) > 2 || Math.abs(y - PIPE_BRICK.y) > 2) return;
    if (!this.started) { this.started = true; this.startedAt = this.elapsed; this.signal(0); }
    this.discoveries.blockHit();
  }

  private signal(step: number) {
    this.pulse = this.elapsed;
    this.note(step % 4);
  }

  private finish() {
    if (this.complete) return;
    this.complete = true;
    this.signal(3);
    if (this.plan.finishPaysDiscovery) this.discoveryReward();
    else if (this.plan.bonus) this.reward();
  }

  update(delta: number, keysCollected = 0, risingWaterTop?: number): void {
    if (this.destroyed || !this.plan) return;
    const body = this.player.body as Body | null;
    if (!body?.enable) return;
    this.elapsed += Math.max(0, delta);
    const x = body.center.x;
    const y = body.center.y;
    switch (this.plan.kind) {
      case 'bloom':
        // BloomTrail reports the actual bud and flower collisions through bloomLanded.
        break;
      case 'orchard': {
        this.orchardRace = advanceOrchardRace(this.orchardRace, x, y, delta);
        if (this.orchardRace.elapsed !== null && !this.started) {
          this.started = true;
          this.signal(0);
        }
        if (this.orchardRace.elapsed === ORCHARD_TRAVEL_MS) this.finish();
        break;
      }
      case 'block':
        if (this.started && touches(body, SECRET_LEDGE, 52)) {
          this.finish();
          this.discoveries.nicheReached();
        }
        break;
      case 'vine': {
        const vine = this.level.vines?.[0];
        if (!vine) break;
        if (Math.abs(x - vine.x) < 36 && body.bottom > vine.y - vine.height - 30) this.started = true;
        if (this.started && Math.abs(x - vine.x) < 50 && body.bottom <= vine.y - vine.height + 35) this.finish();
        break;
      }
      case 'coins':
        for (const [i, group] of this.groups.entries()) {
          if (group.length && !this.visited.has(i) && group.every(c => !c.active)) {
            this.visited.add(i); this.signal(i);
          }
        }
        if (this.groups.length && this.groups.every((g, i) => !g.length || this.visited.has(i))) this.finish();
        break;
      case 'wind':
        for (const [i, zone] of (this.level.windZones ?? []).entries()) {
          if (!insideSceneRect(body, zone) || grounded(body)) continue;
          const phase = windPhase(this.elapsed, zone.intervalMs ?? 3000, i);
          const state = phase.blowing ? (phase.direction > 0 ? 'right' : 'left') : 'calm';
          if (!this.windStates.has(state)) { this.windStates.add(state); this.signal(i); }
        }
        if (this.level.id === 26) {
          if (this.windStates.size && this.kiteCoins.filter(c => !c.active).length >= 3) this.finish();
        } else if (this.windStates.has('left') && this.windStates.has('right')) this.finish();
        break;
      case 'cave':
        if (body.bottom >= 560 && body.bottom <= 650) {
          if (!this.caveEntry && x >= 3560 && x <= 3700) this.caveEntry = 1;
          if (!this.caveEntry && x >= 3920 && x <= 4020) this.caveEntry = -1;
          if ((this.caveEntry === 1 && x >= 3860 && x <= 4020) ||
              (this.caveEntry === -1 && x >= 3560 && x <= 3700)) this.finish();
        }
        break;
      case 'land':
      case 'crumble':
        this.landings(body);
        break;
      case 'mirror': {
        for (const [i, p] of MIRRORS.entries()) {
          if (touches(body, p, 60) && !this.visited.has(i)) { this.visited.add(i); this.signal(i); }
        }
        if (this.visited.size === 2) this.finish();
        break;
      }
      case 'patrol':
        this.updatePatrol(body);
        break;
      case 'water':
        for (const [i, zone] of (this.level.waterZones ?? []).entries()) {
          if (insideSceneRect(body, zone)) this.waterInside.add(i);
          else if (this.waterInside.has(i) && !this.visited.has(i) && y < zone.y + 5 &&
              x >= zone.x - 45 && x <= zone.x + zone.w + 45) {
            this.visited.add(i); this.signal(i);
          }
        }
        if (this.visited.size === (this.level.waterZones?.length ?? -1)) this.finish();
        break;
      case 'key':
        if (this.level.id === 27) {
          for (const p of this.pipeTops) {
            if (Math.abs(x - p.x) < 42 && Math.abs(y - (p.y - p.h / 2)) < 130 && !this.pipeNotes.has(p.x)) {
              this.pipeNotes.set(p.x, this.elapsed);
              this.signal(this.pipeNotes.size - 1);
            }
          }
        }
        if (keysCollected > 0 && !this.started) { this.started = true; this.signal(1); }
        if (this.started && (this.level.doors ?? []).some(d => Math.abs(x - d.x) < 90 &&
            Math.abs(y - d.y) < 120)) this.finish();
        break;
      case 'rise':
        if (risingWaterTop !== undefined && Number.isFinite(risingWaterTop)) {
          // The fountain platform is an actual mover. Its top is supplied by the
          // scene, so its horn follows the same phase as the collision body.
          if (x >= 4350 && x <= 4680 && Math.abs(body.bottom - risingWaterTop) < 12 && grounded(body)) {
            if (!this.started) { this.started = true; this.signal(1); }
            if (risingWaterTop <= 500) this.finish();
          }
        }
        this.landings(body);
        break;
      case 'slide':
        if (grounded(body)) {
          const surface = this.iceSurfaces.find(p => x >= p.x - p.w / 2 && x <= p.x + p.w / 2 &&
            Math.abs(body.bottom - (p.y - p.h / 2)) < 4);
          if (surface?.type === 'ice' && Math.abs(body.velocity.x) > 25) this.sliding = true;
          if (this.sliding && surface?.type === 'snow' && Math.abs(body.velocity.x) < 25) this.snowStopped = true;
          if (this.snowStopped && this.lastDirection && Math.sign(body.velocity.x) === -this.lastDirection) this.finish();
        }
        if (Math.abs(body.velocity.x) > 25) this.lastDirection = Math.sign(body.velocity.x);
        break;
      case 'turn':
        if (grounded(body)) {
          if (this.lastTurnX === undefined) {
            this.lastTurnX = x;
            this.lastTurnY = body.bottom;
          } else if (body.bottom < this.lastTurnY - 55) {
            // Count changes between successive higher landings. Turning in
            // place before a jump must not consume the next balcony's turn.
            const dir = Math.sign(x - this.lastTurnX);
            if (dir && this.lastDirection && dir !== this.lastDirection) {
              this.turns++;
              this.signal(this.turns);
              if (this.turns >= 4) this.finish();
            }
            if (dir) this.lastDirection = dir;
            this.lastTurnX = x;
            this.lastTurnY = body.bottom;
          }
        }
        break;
      case 'drop': {
        const p = this.firstCrumble;
        if (!p) break;
        if (landsOnScenePoint(body, p)) this.started = true;
        if (this.started && body.bottom > p.y + 25 && Math.abs(x - p.x) < 250) this.dropped = true;
        if (this.dropped && grounded(body) && body.bottom > p.y + 25 && Math.abs(x - p.x) < 300) this.finish();
        break;
      }
    }
    this.discoveries.update(body, delta, keysCollected);
    this.previousX = x;
    this.drawIfChanged(body);
  }

  private drawIfChanged(body: Body): void {
    const kind = this.plan.kind;
    const cacheable = kind === 'bloom' || kind === 'mirror' || kind === 'slide' || kind === 'land' ||
      kind === 'crumble' || kind === 'drop' || kind === 'rise' || kind === 'block';
    // The moving motifs, water, wind, and player-following marks must keep
    // drawing every frame. Pulses and the block's travelling leaves do too.
    const animating = this.elapsed - this.pulse < 700 ||
      (kind === 'block' && this.started && this.elapsed - this.startedAt < 3310);
    if (!cacheable || animating || this.marks.length > 30) {
      this.drawingCached = false;
      this.draw(body);
      return;
    }

    // Marks are drawn within 900px and landing details within 850px. The
    // masks capture precisely when either set changes as the player moves.
    const x = body.center.x;
    let marks = 0, details = 0;
    for (let i = 0; i < this.marks.length; i++) {
      const distance = Math.abs(this.marks[i].x - x);
      if (distance <= 900) marks |= 1 << i;
      if (distance < 850) details |= 1 << i;
    }
    if (this.drawingCached && this.cachedMarks === marks && this.cachedDetails === details &&
        this.cachedVisited === this.visited.size && this.cachedStarted === this.started &&
        this.cachedComplete === this.complete) return;
    this.draw(body);
    this.drawingCached = true;
    this.cachedMarks = marks;
    this.cachedDetails = details;
    this.cachedVisited = this.visited.size;
    this.cachedStarted = this.started;
    this.cachedComplete = this.complete;
  }

  private landings(body: Body) {
    for (const [i, p] of this.points.entries()) {
      if (this.visited.has(i) || !landsOnScenePoint(body, p)) continue;
      this.visited.add(i);
      if (this.plan.kind !== 'bloom') this.signal(i);
    }
    const needed = this.points.length;
    if (needed && this.visited.size === needed) this.finish();
  }

  private updatePatrol(body: Body) {
    const x = body.center.x;
    for (const [enemy] of this.patrols) {
      if (!enemy.active || Math.abs(enemy.x - x) > 400) this.patrols.delete(enemy);
    }
    for (const enemy of this.enemies.getChildren() as Sprite[]) {
      const eb = enemy.body as Body | null;
      if (!enemy.active || !eb?.enable || Math.abs(enemy.x - x) > 330 || Math.abs(eb.center.y - body.center.y) > 180) continue;
      if (this.level.id === 17 && enemy.getData('type') !== 'squid') continue;
      if (this.level.id === 11 && ['squid', 'ufo', 'ghost'].includes(String(enemy.getData('type')))) continue;
      const velocity = Math.sign(eb.velocity.x);
      const side = Math.sign(x - enemy.x);
      const prev = this.patrols.get(enemy);
      if (prev) {
        if (velocity && prev.velocity && velocity !== prev.velocity) { prev.turned = true; this.signal(1); }
        const passed = prev.side && side && prev.side !== side && this.previousX !== undefined && Math.abs(x - this.previousX) > 1;
        if (passed && (prev.turned || this.level.id === 17)) {
          this.started = true;
          if (this.level.id !== 17 || body.center.y > eb.center.y + 10) this.finish();
        }
        prev.velocity = velocity || prev.velocity;
        prev.side = side || prev.side;
      } else this.patrols.set(enemy, { velocity, side, turned: false });
    }
  }

  private staticMarks(): Point[] {
    const { kind } = this.plan;
    const marks: Point[] = [];
    if (['land', 'bloom', 'crumble', 'drop', 'rise'].includes(kind)) marks.push(...this.points);
    if (kind === 'orchard') marks.push({ x: 5580, y: 480 });
    if (kind === 'block') marks.push(SECRET_LEDGE);
    if (kind === 'vine' && this.level.vines?.[0]) {
      const v = this.level.vines[0]; marks.push({ x: v.x, y: v.y - v.height });
    }
    if (kind === 'mirror') marks.push(...MIRRORS);
    if (kind === 'key' && this.level.doors?.[0]) {
      const d = this.level.doors[0]; marks.push({ x: d.x, y: d.y });
    }
    if (kind === 'cave') marks.push({ x: 3600, y: 640 }, { x: 3880, y: 640 });
    if (kind === 'slide') marks.push({ x: 1800, y: 560 });
    if (kind === 'wind') for (const z of this.level.windZones ?? []) marks.push({ x: z.x + z.w / 2, y: z.y + z.h / 2 });
    if (kind === 'water') for (const z of this.level.waterZones ?? []) marks.push({ x: z.x + z.w / 2, y: z.y });
    if (kind === 'coins') {
      for (const group of this.groups) if (group.length) {
        const c = group[0]; marks.push({ x: c.x, y: c.y });
      }
    }
    return marks;
  }

  private draw(body: Body) {
    const g = this.art.clear();
    const x = body.center.x;
    const { color, accent, kind } = this.plan;
    const pulse = clamp((this.elapsed - this.pulse) / 700);
    // Keep only moving marks in the per-frame list.
    const marks = this.level.id === 5 ? [] : kind === 'turn' || kind === 'patrol' ? [...this.marks] : this.marks;
    if (kind === 'turn') marks.push({ x: x + (this.lastDirection || 1) * 55, y: body.bottom - 34 });
    if (kind === 'patrol') for (const enemy of this.enemies.getChildren() as Sprite[]) {
      if (enemy.active && enemy.body?.enable && Math.abs(enemy.x - x) < 500)
        marks.push({ x: enemy.x, y: enemy.y + 30 });
    }
    for (const [i, p] of marks.entries()) {
      if (Math.abs(p.x - x) > 900) continue;
      const lit = this.complete || this.visited.has(i) || this.started;
      const intensity = lit ? 0.95 : 0.62;
      drawMotif(g, this.level.id, p.x, p.y - 20, color, accent, intensity, this.elapsed / 1000);
      if (pulse < 1 && lit) {
        g.lineStyle(2, accent, 1 - pulse).strokeEllipse(p.x, p.y - 9, 20 + pulse * 48, 7 + pulse * 13);
      }
    }
    this.drawSceneDetails(body);
  }

  /** Draw the changing parts behind the actors and below the terrain edges. */
  private drawSceneDetails(body: Body) {
    const g = this.art;
    const x = body.center.x;
    const { color, accent, kind } = this.plan;
    const t = this.elapsed / 1000;
    const near = (px: number, radius = 850) => Math.abs(x - px) < radius;
    if (kind === 'orchard' && near(5580)) {
      // The basket is quiet until the apple has rolled and the player lands.
      g.fillStyle(0x875338).fillEllipse(5580, 472, 66, 23)
        .fillStyle(color).fillRoundedRect(5548, 449, 64, 23, 8)
        .fillStyle(0x72442e).fillEllipse(5580, 450, 61, 11);
      for (let i = 0; i < 5; i++) {
        g.lineStyle(2, accent).lineBetween(5554 + i * 11, 455, 5560 + i * 10, 469);
      }
      for (let i = 0; i < 3; i++) {
        const age = this.complete ? Math.max(0, (this.elapsed - this.pulse) / 1000) : 0;
        const u = clamp(age / 1.8);
        const bx = 5560 + i * 20 + (i - 1) * u * 78;
        const by = 443 - Math.sin(u * Math.PI) * 55 - u * 16;
        g.fillStyle(0x647792).fillEllipse(bx, by, 15, 8)
          .fillStyle(accent).fillTriangle(bx + 5, by - 2, bx + 11, by, bx + 5, by + 2);
        if (u > 0) g.lineStyle(2, 0x647792).lineBetween(bx - 3, by, bx - 12, by - 4 * Math.sin(t * 20));
      }
      if (this.complete && this.orchardRace.playerWon) {
        // A small leaf crown marks the win at the basket.
        const cy = 420 + Math.sin(t * 3) * 2;
        g.fillStyle(accent).fillTriangle(5567, cy + 6, 5570, cy - 5, 5578, cy + 3)
          .fillTriangle(5575, cy + 4, 5580, cy - 9, 5586, cy + 4)
          .fillTriangle(5583, cy + 4, 5591, cy - 5, 5594, cy + 6)
          .fillRoundedRect(5567, cy + 4, 27, 4, 2);
      }
    }
    if (kind === 'block' && this.started) {
      const age = (this.elapsed - this.startedAt) / 1000;
      for (let i = 0; i < 7 && age < 3.31; i++) {
        const p = clamp((age - i * 0.085) / 2.8) * (BLOCK_ROUTE.length - 1);
        if (p <= 0 || p >= BLOCK_ROUTE.length - 1) continue;
        const j = Math.floor(p), f = p - j;
        const lx = BLOCK_ROUTE[j].x + (BLOCK_ROUTE[j + 1].x - BLOCK_ROUTE[j].x) * f;
        const ly = BLOCK_ROUTE[j].y + (BLOCK_ROUTE[j + 1].y - BLOCK_ROUTE[j].y) * f - 22 * Math.sin(f * Math.PI);
        if (near(lx)) g.fillStyle(i % 2 ? color : accent).fillEllipse(lx, ly, 13, 5);
      }
    }
    if (kind === 'vine' && this.level.vines?.[0]) {
      const v = this.level.vines[0], top = v.y - v.height;
      if (near(v.x)) {
        g.fillStyle(0x79523c).fillEllipse(v.x + 42, top - 4, 49, 16)
          .fillStyle(accent).fillEllipse(v.x + 42, top - 10, 43, 7);
        if (this.complete) {
          for (let i = 0; i < 3; i++) {
            const bx = v.x + 29 + i * 13, by = top - 16 - 4 * Math.abs(Math.sin(t * 3 + i));
            g.fillStyle(color).fillEllipse(bx, by, 13, 12)
              .fillStyle(accent).fillTriangle(bx + 4, by - 2, bx + 11, by, bx + 4, by + 2)
              .fillStyle(0x594637).fillCircle(bx + 2, by - 2, 1.5);
          }
        }
      }
    }
    if (kind === 'cave' && near(3760)) {
      const reveal = clamp((x - 3460) / 270);
      for (let i = 0; i < 16; i++) {
        const sx = 3600 + i * 20;
        const sy = 512 + ((t * 76 + i * 29) % 121);
        g.fillStyle(i % 2 ? accent : color, 0.7 * (1 - 0.75 * reveal)).fillCircle(sx, sy, 2 + i % 2);
      }
    }
    if (kind === 'wind') {
      for (const [i, z] of (this.level.windZones ?? []).entries()) {
        if (!near(z.x + z.w / 2, z.w / 2 + 600)) continue;
        const phase = windPhase(this.elapsed, z.intervalMs ?? 3000, i);
        const speed = phase.blowing ? 160 : 35;
        for (let j = 0; j < 12; j++) {
          const q = ((t * speed + j * 57) % z.w) / z.w;
          const sx = z.x + (phase.direction > 0 ? q : 1 - q) * z.w;
          const sy = z.y + z.h * (0.25 + (j % 4) * 0.17) + 4 * Math.sin(t * 3 + j);
          g.fillStyle(accent, phase.warning ? 0.85 : 0.42).fillCircle(sx, sy, 2.5);
          if (phase.blowing) g.lineStyle(2, color, 0.6).lineBetween(sx - phase.direction * 12, sy + 3, sx, sy);
        }
      }
    }
    if (kind === 'water') {
      for (const [i, z] of (this.level.waterZones ?? []).entries()) {
        if (!near(z.x + z.w / 2, z.w / 2 + 500)) continue;
        const lit = this.visited.has(i);
        for (let j = 0; j < 7; j++) {
          const bx = z.x + (j + 1) * z.w / 8;
          const by = z.y + z.h - ((t * 31 + j * 41) % z.h);
          g.lineStyle(2, lit ? accent : color, lit ? 0.8 : 0.45).strokeCircle(bx, by, 3 + j % 3);
        }
        g.lineStyle(3, lit ? accent : color, 0.8).lineBetween(z.x + 12, z.y, z.x + z.w - 12, z.y);
      }
    }
    if (kind === 'key' && this.level.keys?.[0] && this.level.doors?.[0]) {
      const key = this.level.keys[0], door = this.level.doors[0];
      const dx = door.x, dy = door.y;
      if (near(key.x) || near(dx)) {
        const progress = this.started ? clamp((this.elapsed - this.pulse) / 1200) : 0;
        for (let i = 0; i <= 16; i++) {
          const u = i / 16;
          const px = key.x + (dx - key.x) * u;
          if (!near(px, 650)) continue;
          const py = key.y + (dy - key.y) * u - 38 * Math.sin(u * Math.PI);
          const lit = this.started && (progress >= 1 || u <= progress || this.complete);
          g.fillStyle(lit ? accent : color, lit ? 0.9 : 0.35).fillCircle(px, py, lit ? 4 : 2);
        }
        if (near(dx)) {
          g.lineStyle(3, this.started ? accent : color, 0.85).strokeCircle(dx - 5, dy - 7, 7)
            .lineBetween(dx + 1, dy - 2, dx + 9, dy + 8)
            .lineBetween(dx + 5, dy + 3, dx + 11, dy);
        }
      }
    }
    if (this.level.id === 27) {
      for (const p of this.pipeTops) {
        if (!near(p.x, 550)) continue;
        const age = this.pipeNotes.get(p.x);
        const top = p.y - p.h / 2;
        const u = age === undefined ? 0 : clamp((this.elapsed - age) / 1100);
        if (u >= 1) continue;
        const ry = top - 8 - u * 75, rw = 17 + 18 * u;
        g.lineStyle(3, accent, age === undefined ? 0.4 : 1 - u).strokeEllipse(p.x, ry, rw, 9);
        if (age !== undefined) g.lineStyle(2, color, 1 - u).strokeEllipse(p.x, ry - 9, rw * 0.68, 7);
      }
    }
    if (kind === 'coins') {
      for (const [i, group] of this.groups.entries()) {
        if (!group.length) continue;
        const visible = group.some(c => near(c.x, 550));
        if (!visible) continue;
        const lit = this.visited.has(i);
        const points = group;
        if (this.level.id === 5) continue;
        if (this.level.id === 16 || this.level.id === 10) {
          g.lineStyle(2, lit ? accent : color, lit ? 0.8 : 0.23).beginPath().moveTo(points[0].x, points[0].y + 12);
          for (const p of points.slice(1)) g.lineTo(p.x, p.y + 12);
          g.strokePath();
        }
        if (this.level.id === 23) {
          const cx = points.reduce((sum, p) => sum + p.x, 0) / points.length;
          const cy = Math.min(...points.map(p => p.y)) - 40;
          for (let j = 0; j < 7; j++) {
            const px = cx + (j - 3) * 19;
            g.fillStyle(j % 2 ? accent : color, lit ? 0.66 : 0.21)
              .fillEllipse(px, cy + Math.sin(t * 0.8 + j / 2) * 9, 17, 50);
          }
        }
      }
    }
    if (['land', 'crumble', 'drop', 'rise'].includes(kind)) {
      // A landing sends a short visible wave toward the next marked surface.
      for (const i of this.visited) {
        const p = this.points[i];
        if (!p || !near(p.x)) continue;
        const wave = clamp((this.elapsed - this.pulse) / 700);
        g.lineStyle(2, accent, 0.75).strokeEllipse(p.x, p.y - 2, 28 + 35 * wave, 6 + 4 * wave);
        if (this.level.id === 20) {
          // Keep the visited snow islands visibly distinct from untouched ones.
          g.fillStyle(0x79aacf, 0.65).fillEllipse(p.x - 6, p.y - 4, 8, 3)
            .fillEllipse(p.x + 5, p.y - 5, 8, 3);
        }
      }
      if (this.level.id === 22 && this.visited.size > 1) {
        g.lineStyle(2, accent, 0.5).beginPath();
        const visitedPoints = [...this.visited].map(i => this.points[i]).filter(Boolean);
        g.moveTo(visitedPoints[0].x, visitedPoints[0].y - 10);
        for (const p of visitedPoints.slice(1)) g.lineTo(p.x, p.y - 10);
        g.strokePath();
      }
      const recent = clamp((this.elapsed - this.pulse) / 700);
      if (recent < 1 && this.visited.size) {
        const i = [...this.visited].pop()!;
        const a = this.points[i], b = this.points[i + 1];
        if (a && b && near(a.x)) {
          const px = a.x + (b.x - a.x) * recent;
          const py = a.y + (b.y - a.y) * recent - 18 * Math.sin(recent * Math.PI);
          g.fillStyle(accent, 0.9).fillCircle(px, py - 8, 5);
        }
      }
    }
    if (kind === 'turn') {
      const px = x + (this.lastDirection || 1) * 70, py = body.bottom - 34;
      for (let i = 0; i < 5; i++) {
        g.fillStyle(i % 2 ? accent : color, 0.34).fillEllipse(px + i * 6, py - i * 4, 32, 12);
      }
    }
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.patrols.clear();
    this.discoveries.destroy();
    this.art.destroy();
  }
}

/** Small, distinct silhouettes leave collision edges and actors unobscured. */
function drawMotif(g: Phaser.GameObjects.Graphics, id: number, x: number, y: number,
  color: number, accent: number, alpha: number, time: number): void {
  g.fillStyle(color, alpha).lineStyle(2, accent, alpha);
  switch (id) {
    case 1: case 5: case 6: case 20:
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3;
        g.fillEllipse(x + 10 * Math.cos(a), y + 8 * Math.sin(a), 10, 7);
      }
      g.fillStyle(accent, alpha).fillCircle(x, y, 4);
      break;
    case 2: case 4:
      g.fillEllipse(x, y + 4, 33, 12).fillStyle(accent, alpha).fillEllipse(x, y, 29, 6);
      g.lineBetween(x - 14, y + 4, x + 12, y + 9).lineBetween(x - 12, y + 9, x + 13, y + 4);
      break;
    case 3: case 7: case 11: case 12:
      g.fillTriangle(x - 12, y - 7, x + 12, y - 7, x, y + 11);
      for (let i = 0; i < 3; i++) g.fillStyle(accent, alpha).fillCircle(x - 7 + i * 7, y + 2 + i * 3, 2);
      break;
    case 8: case 13: case 14: case 18:
      g.strokeEllipse(x, y, 27, 15).strokeCircle(x - 5, y - 9, 4).strokeCircle(x + 5, y - 13, 3);
      if (id === 13 || id === 18) g.fillStyle(accent, alpha).fillTriangle(x - 10, y + 4, x, y - 5, x + 10, y + 4);
      break;
    case 9:
      g.fillTriangle(x - 12, y + 6, x + 11, y + 6, x + 4, y - 8)
        .fillStyle(accent, alpha).fillEllipse(x + 2, y - 3, 17, 5);
      break;
    case 10: case 17:
      g.fillEllipse(x, y, 20, 7).fillTriangle(x - 8, y, x - 16, y - 6, x - 16, y + 6)
        .fillStyle(accent, alpha).fillCircle(x + 5, y - 1, 2);
      break;
    case 15: case 16:
      for (let i = -2; i <= 2; i++) {
        g.lineBetween(x, y + 8, x + i * 6, y - 7 - (2 - Math.abs(i)) * 3);
        g.fillStyle(color, alpha).fillCircle(x + i * 6, y - 7 - (2 - Math.abs(i)) * 3, 3);
      }
      break;
    case 19: case 21: case 22: case 24:
      g.fillTriangle(x - 9, y + 7, x - 2, y - 12, x + 3, y + 6)
        .fillTriangle(x, y + 7, x + 8, y - 8, x + 12, y + 7)
        .fillStyle(accent, alpha).fillCircle(x - 2, y - 5, 2);
      break;
    case 23:
      for (let i = 0; i < 4; i++) g.fillStyle(i % 2 ? accent : color, alpha * 0.8)
        .fillEllipse(x + i * 5 - 8, y + Math.sin(time + i) * 3, 8, 22);
      break;
    case 25: case 28: case 29: case 30:
      g.fillEllipse(x - 9, y + 2, 17, 9).fillEllipse(x + 1, y - 3, 19, 13).fillEllipse(x + 11, y + 2, 16, 9)
        .lineBetween(x - 13, y + 7, x + 15, y + 7);
      if (id === 30) g.fillStyle(accent, alpha).fillTriangle(x - 3, y + 7, x + 4, y + 7, x, y + 15);
      break;
    case 26: case 27:
      g.fillTriangle(x, y - 13, x - 10, y, x, y + 8)
        .fillStyle(accent, alpha).fillTriangle(x, y - 13, x + 10, y, x, y + 8)
        .lineBetween(x, y + 8, x + 5, y + 15);
      break;
    default:
      g.fillCircle(x, y, 6).fillStyle(accent, alpha).fillCircle(x, y, 3);
  }
}
