import type Phaser from 'phaser';
import type { LevelData } from '../data/levels';
import { PEARL_DIVE_PATH } from '../data/levels/pearlDiveRoute';
import { CRATER_RINGS, TIDAL_SHELLS } from './MiddleWorldScenes';
import { PISTON_STAMP, PISTONS } from './PistonHall';
import { resolveSceneRewards, type SceneRewardCallbacks } from './SceneRewards';
import { advanceJourney, drawJourney, initialJourney, journeySite, type JourneySite } from './MiddleJourney';
import {
  advanceSideDiscovery, drawSideDiscovery, initialSideDiscovery, sideDiscoveryPlan, type SideDiscoveryPlan,
} from './SideDiscoveries0610';

type Point = { x: number; y: number };
type Action = 'enter' | 'land' | 'rise' | 'hold' | 'return' | 'near' | 'movingLand';
type Motion = 'roll' | 'bend' | 'flutter' | 'float' | 'pulse' | 'flow' | 'swing' | 'lift';

export interface SceneStep0610 extends Point {
  action: Action;
  width: number;
  /** Moving landings can change height over this interval. */
  minY?: number;
  /** Distance from the body centre for a floating object. */
  radius?: number;
}

interface ScenePlan0610 {
  id: number;
  name: string;
  motion: Motion;
  color: number;
  steps: SceneStep0610[];
}

const forest = 0xffdc83, village = 0x9ee5e7, shore = 0xffc28d;
const factory = 0xf3c27b, volcano = 0xffa75e;

const land = (x: number, y: number, width = 32): SceneStep0610 => ({ action: 'land', x, y, width });
const hold = (x: number, y: number, width = 32): SceneStep0610 => ({ action: 'hold', x, y, width });
const rise = (p: SceneStep0610): SceneStep0610 => ({ ...p, action: 'rise', width: Math.max(65, p.width) });
const near = (p: Point, radius = 36): SceneStep0610 => ({ ...p, action: 'near', width: 0, radius });
const moving = (x: number, y: number, width: number, minY: number): SceneStep0610 =>
  ({ action: 'movingLand', x, y, width, minY });

/**
 * The existing stage events own their platforms. These plans give the optional
 * routes an additional, readable response to the way the player traverses them.
 * Coordinates are surface heights for land/hold and centres for near.
 */
export function scenePlan0610(level: LevelData): ScenePlan0610 | undefined {
  const event = level.stageEvents?.[0];
  const entry: SceneStep0610 | undefined = event && {
    action: 'enter', x: event.trigger.x + event.trigger.w / 2,
    y: event.trigger.y + event.trigger.h, width: event.trigger.w,
  };
  const target = (index: number): SceneStep0610 | undefined => {
    const p = event?.targets[index];
    return p && land(p.x, p.y - p.h / 2, p.w);
  };
  const a = target(0), b = target(1);
  const plan = (name: string, motion: Motion, color: number, ...steps: SceneStep0610[]): ScenePlan0610 =>
    ({ id: level.id, name, motion, color, steps });
  const stage = (name: string, motion: Motion, color: number,
    steps: (entry: SceneStep0610, a: SceneStep0610, b: SceneStep0610) => SceneStep0610[]) =>
    entry && a && b ? plan(name, motion, color, ...steps(entry, a, b)) : undefined;
  const waiting = (p: SceneStep0610): SceneStep0610 => ({ ...p, action: 'hold' });
  const returning = (p: SceneStep0610): SceneStep0610 => ({ ...p, action: 'return' });

  switch (level.id) {
    case 31: return stage('Eichel und Astgabel', 'roll', forest,
      (s, a, b) => [s, land(s.x + 35, s.y - 34, 22), a, b]);
    case 32: return plan('Blättervorhang', 'bend', forest,
      hold(1300, 430, 110), rise(land(1450, 430, 60)), land(1548, 480, 36));
    case 33: return stage('Glühwürmchenspalte', 'flutter', forest,
      (s, a, b) => [s, rise(a), a, b, returning(a)]);
    case 34: return stage('Flügelsamen', 'flutter', forest,
      (s, a, b) => [s, b, returning(a)]);
    case 35: return stage('Hohler Stamm', 'roll', forest,
      (s, a, b) => [s, waiting(a), b]);
    case 36: return stage('Laubpause', 'swing', forest,
      (s, a, b) => [s, waiting(a), b]);
    case 37: return stage('Brunnenbogen', 'flow', village,
      (s, a, b) => [s, a, b, waiting(b)]);
    case 38: return plan('Markisenhof', 'bend', village,
      hold(1650, 760, 90), land(1800, 689, 104),
      hold(3010, 780, 90), land(3180, 701, 104));
    case 39: return stage('Schauglas und Deckel', 'lift', village,
      (s, a, b) => [s, rise(s), a, b]);
    case 40: return stage('Schornsteinringe', 'pulse', village,
      (s, a, b) => [s, rise(a), a, rise(b), b]);
    case 41: return stage('Marktkarren', 'roll', village,
      (s, a, b) => [s, b, returning(a)]);
    case 42: return stage('Wäscheleine im Wind', 'swing', village,
      (s, a, b) => [s, waiting(s), a, b]);
    case 43: return plan('Perle unter dem Steg', 'float', shore,
      near(PEARL_DIVE_PATH[0], 45), near(PEARL_DIVE_PATH[3], 45), near(PEARL_DIVE_PATH[5], 45));
    case 44: return plan('Muschelfolge in beiden Buchten', 'flow', shore,
      ...[0, 2, 5, 8, 9].map(i => near(TIDAL_SHELLS[i], 32)));
    case 45: return plan('Schwimmende Kokosnuss', 'float', shore,
      land(2920, 511, 38), land(2990, 480, 100));
    case 46: return stage('Vogelnischen', 'flutter', shore,
      (s, a, b) => [s, a, b, waiting(b)]);
    case 47: return stage('Krabbenzange', 'swing', shore,
      (s, a, b) => [s, rise(a), a, b]);
    case 48: return plan('Steigende Bojen', 'lift', shore,
      ...[7840, 7990, 8390, 8540].map(x => moving(x, 762, 42, 400)));
    case 49: return plan('Paketetikett', 'roll', factory,
      land(4040, 656, 64), near({ x: 4540, y: 470 }, 28));
    case 50: return plan('Kolbenfolge', 'lift', factory,
      hold(PISTON_STAMP.x, PISTON_STAMP.y, PISTON_STAMP.width),
      ...PISTONS.map(p => moving(p.x, p.top, p.width, p.top - 34)));
    case 51: return stage('Dampfpfeifen', 'flow', factory,
      (s, a, b) => [s, rise(a), b]);
    case 52: return plan('Korb und Gegengewicht', 'lift', factory,
      moving(3920, 590, 72, 470), land(4000, 630, 80), moving(4080, 590, 72, 470));
    case 53: return stage('Drehbühne', 'swing', factory,
      (s, a, b) => [s, a, b, returning(a)]);
    case 54: return stage('Pressenpause', 'pulse', factory,
      (s, a, b) => [s, hold(4100, 660, 80), a, b]);
    case 55: return plan('Erkaltete Platte', 'pulse', volcano,
      hold(2400, 410, 120), land(2665, 456, 90), land(2800, 540, 150), returning(land(2665, 456, 90)));
    case 56: return plan('Floßwechsel', 'float', volcano,
      moving(10000, 652, 220, 647), moving(10000, 676, 220, 669),
      land(9920, 500, 100), land(10080, 475, 90));
    case 57: return stage('Obsidianmündungen', 'flow', volcano,
      (s, a, b) => [s, rise(s), a, b]);
    case 58: return plan('Kraterringe', 'pulse', volcano,
      ...CRATER_RINGS.map(r => land(r.x, r.y, r.width)));
    case 59: return stage('Asche und Felspfeiler', 'flow', volcano,
      (s, a, b) => [s, hold(4100, 560, 100), a, b]);
    case 60: return stage('Leuchtende Kraterfugen', 'pulse', volcano,
      (s, a, b) => [s, a, b, waiting(b)]);
    default: return undefined;
  }
}

/** Match actual body contacts or motion. No action changes the main route. */
export function matchesSceneStep0610(step: SceneStep0610, body: Phaser.Physics.Arcade.Body): boolean {
  if (!body.enable) return false;
  const grounded = body.blocked.down || body.touching.down;
  const horizontal = body.right >= step.x - step.width / 2 && body.left <= step.x + step.width / 2;
  if (step.action === 'near') {
    return Math.hypot(body.center.x - step.x, body.center.y - step.y) <= (step.radius ?? 36);
  }
  if (!horizontal) return false;
  if (step.action === 'enter') return body.bottom >= step.y - 74 && body.top <= step.y;
  if (step.action === 'rise') {
    return !grounded && body.velocity.y < -100 && body.bottom >= step.y - 210 && body.bottom <= step.y + 20;
  }
  if (!grounded) return false;
  if (step.action === 'return' && body.velocity.x >= -20) return false;
  if (step.action === 'movingLand') {
    return body.bottom >= (step.minY ?? step.y) - 4 && body.bottom <= step.y + 4;
  }
  return Math.abs(body.bottom - step.y) < 4;
}

/**
 * Optional, level-local scene responses. Existing modules supply all platforms,
 * enemies and rewards. The response follows completed actions in game time.
 */
export class WorldScenes0610 {
  static create(scene: Phaser.Scene, player: Phaser.Physics.Arcade.Sprite, level: LevelData,
    callbacks: SceneRewardCallbacks = {}): WorldScenes0610 | undefined {
    const plan = scenePlan0610(level);
    return plan && new WorldScenes0610(scene, player, plan, journeySite(level), sideDiscoveryPlan(level), callbacks);
  }

  private readonly art: Phaser.GameObjects.Graphics;
  private index = 0;
  private held = 0;
  private elapsed = 0;
  private pulse = 0;
  private destroyed = false;
  private visible = false;
  private journey = initialJourney();
  private discovery = initialSideDiscovery();
  private optionalRewarded = false;

  private readonly note: (step: number) => void;
  private readonly reward: () => void;
  private readonly discoveryReward: () => void;

  private constructor(scene: Phaser.Scene, private readonly player: Phaser.Physics.Arcade.Sprite,
    readonly plan: ScenePlan0610, private readonly site: JourneySite | undefined,
    private readonly sidePlan: SideDiscoveryPlan | undefined, callbacks: SceneRewardCallbacks = {}) {
    const resolved = resolveSceneRewards(callbacks);
    this.note = resolved.note;
    this.reward = resolved.reward;
    this.discoveryReward = resolved.discoveryReward;
    this.art = scene.add.graphics().setDepth(-4);
  }

  get progress(): number { return this.index; }
  /** Read-only snapshot for play probes and diagnostics. */
  get sideDiscoverySnapshot() {
    return this.sidePlan && { plan: { ...this.sidePlan, first: { ...this.sidePlan.first },
      last: { ...this.sidePlan.last }, via: this.sidePlan.via.map(p => ({ ...p })) }, state: { ...this.discovery } };
  }
  private awardOptional(): void {
    if (this.optionalRewarded) return;
    this.optionalRewarded = true;
    this.discoveryReward();
  }
  /** True after a main-path response or completion of the optional contact sequence. */
  get hasResponded(): boolean {
    return this.journey.age !== null || this.discovery.opened || this.index === this.plan.steps.length;
  }

  update(delta: number): void {
    const body = this.player.body as Phaser.Physics.Arcade.Body | null;
    if (this.destroyed || !body?.enable) return;
    const dt = Math.max(0, delta);
    this.elapsed += dt;
    if (this.site) {
      const response = advanceJourney(this.site, this.journey, body, dt);
      this.journey = response.state;
      if (response.earned) {
        this.note(2);
        this.reward();
      }
    }
    let sideFinished = false;
    if (this.sidePlan) {
      const response = advanceSideDiscovery(this.sidePlan, this.discovery, body, dt);
      this.discovery = response.state;
      if (response.finished) {
        sideFinished = true;
        this.awardOptional();
      }
    }
    const previousIndex = this.index;
    this.pulse = Math.max(0, this.pulse - dt);
    const step = this.plan.steps[this.index];
    if (step) {
      if (matchesSceneStep0610(step, body)) {
        this.held += dt;
        if (step.action !== 'hold' || this.held >= 450) {
          this.index++;
          this.held = 0;
          this.pulse = 600;
          this.note((this.index - 1) % 4);
          if (this.index === this.plan.steps.length) this.awardOptional();
        }
      } else this.held = 0;
    }
    if (sideFinished && this.index === previousIndex) this.note(3);

    // Keep the marks local, including when returning from the last station.
    const nearScene = this.plan.steps.some(p => Math.abs(body.center.x - p.x) < 800);
    const nearJourney = this.site && Math.abs(body.center.x - this.site.x) < 650;
    const nearDiscovery = this.sidePlan && (
      Math.abs(body.center.x - this.sidePlan.first.x) < 650 ||
      Math.abs(body.center.x - this.sidePlan.last.x) < 650 ||
      this.sidePlan.via.some(p => Math.abs(body.center.x - p.x) < 650));
    if (!nearScene && !nearJourney && !nearDiscovery) {
      if (this.visible) this.art.clear();
      this.visible = false;
      return;
    }
    this.visible = true;
    this.art.clear();
    if (nearScene) this.draw();
    if (nearJourney && this.site) drawJourney(this.art, this.site, this.journey, this.elapsed);
    if (nearDiscovery && this.sidePlan) drawSideDiscovery(this.art, this.sidePlan, this.discovery, this.elapsed);
  }

  private draw(): void {
    const g = this.art;
    const { id, steps, motion, color } = this.plan;
    const next = steps[Math.min(this.index, steps.length - 1)];
    const t = this.elapsed / 1000;
    for (let i = 0; i < steps.length; i++) {
      if (i > this.index) continue;
      const p = steps[i];
      // Floating actions are marked around the object, landings at their edges.
      const y = p.action === 'near' ? p.y : p.y - 4;
      const lit = i < this.index;
      const active = i === this.index;
      const alpha = lit ? 0.78 : active ? 0.85 : 0.28;
      if (p.action === 'near' || p.action === 'rise') {
        g.lineStyle(2, color, alpha).strokeCircle(p.x, y, (p.radius ?? 36) * 0.72);
      } else {
        const w = Math.min(42, p.width / 2);
        g.lineStyle(3, color, alpha).lineBetween(p.x - w, y, p.x - w + 9, y)
          .lineBetween(p.x + w - 9, y, p.x + w, y);
      }
    }
    // A small motif answers each action. Its movement makes the next station
    // visible without covering the player's collision edge.
    const prev = steps[Math.max(0, this.index - 1)];
    const target = this.index ? next : steps[0];
    const phase = this.pulse ? 1 - this.pulse / 600 : 1;
    const blend = phase * phase * (3 - 2 * phase);
    const x = prev.x + (target.x - prev.x) * blend;
    const py = prev.y + (target.y - prev.y) * blend;
    const arc = Math.sin(blend * Math.PI) * (motion === 'flutter' ? 24 : motion === 'roll' ? 8 : 13);
    const y = py - (target.action === 'near' ? 0 : 25) - arc;
    drawResponse0610(g, id, x, y, color, t, this.pulse / 600);
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.art.destroy();
  }
}

function drawResponse0610(g: Phaser.GameObjects.Graphics, id: number, x: number, y: number,
  color: number, time: number, pulse: number): void {
  const wave = Math.sin(time * 3);
  if (pulse > 0) g.lineStyle(2, color, pulse * 0.75).strokeEllipse(x, y, 18 + (1 - pulse) * 44, 9 + (1 - pulse) * 20);
  const dark = 0x654b45, light = 0xffedb5;
  switch (id) {
    case 31:
      g.fillStyle(0xb77b46).fillEllipse(x, y + 2, 13, 16)
        .fillStyle(dark).fillEllipse(x, y - 4, 17, 7)
        .lineStyle(2, dark).lineBetween(x, y - 7, x + 3, y - 11);
      break;
    case 32:
      g.lineStyle(4, dark).lineBetween(x - 13, y + 5, x + 12, y + 1 + wave * 2);
      leaf0610(g, x - 5, y, color); leaf0610(g, x + 6, y - 3 + wave * 2, 0x95c77c);
      break;
    case 33:
    case 36:
      for (let i = 0; i < 3; i++) {
        const dx = (i - 1) * 9, dy = Math.sin(time * 5 + i) * 5;
        if (id === 33) g.fillStyle(color, 0.3).fillCircle(x + dx, y + dy, 6)
          .fillStyle(light).fillCircle(x + dx, y + dy, 3);
        else leaf0610(g, x + dx, y + dy, i % 2 ? 0xd9894f : color);
      }
      break;
    case 34:
      g.lineStyle(3, light).lineBetween(x - 13, y - 5 + wave * 2, x + 13, y + 4 - wave * 2)
        .fillStyle(0xa57944).fillEllipse(x, y, 9, 14);
      break;
    case 35:
      g.fillStyle(0x92603e).fillRoundedRect(x - 12, y - 7, 24, 15, 6)
        .fillStyle(dark).fillEllipse(x - 8, y, 8, 12)
        .fillStyle(0xe4ae62).fillEllipse(x + 5, y + 3, 6, 7);
      break;
    case 37:
      g.lineStyle(3, 0x64b9d1).strokeEllipse(x, y + 5, 24, 6)
        .lineStyle(2, color).beginPath().moveTo(x - 10, y + 2).lineTo(x, y - 8 - wave * 2)
        .lineTo(x + 10, y + 2).strokePath();
      break;
    case 38:
      g.fillStyle(0xcc6883).fillRoundedRect(x - 12, y - 6, 24, 11, 4)
        .fillStyle(light).fillRect(x - 7, y - 5, 4, 10).fillRect(x + 3, y - 5, 4, 10)
        .lineStyle(2, dark).lineBetween(x - 12, y + 6, x + 12, y + 6);
      break;
    case 39:
      g.lineStyle(2, color).strokeCircle(x, y + wave, 8)
        .fillStyle(0xffffff).fillEllipse(x - 3, y - 4 + wave, 6, 3);
      break;
    case 40:
      g.lineStyle(3, 0xb5b3bb, 0.85).strokeEllipse(x, y - 2, 23 + wave * 2, 10)
        .strokeEllipse(x + 3, y + 5, 12, 5);
      break;
    case 41:
      g.fillStyle(0xa9744f).fillRoundedRect(x - 12, y - 7, 24, 11, 3)
        .fillStyle(dark).fillCircle(x - 7, y + 6, 4).fillCircle(x + 7, y + 6, 4)
        .fillStyle(light).fillCircle(x - 7, y + 6, 2).fillCircle(x + 7, y + 6, 2);
      break;
    case 42:
      g.lineStyle(2, dark).lineBetween(x - 13, y - 7, x + 13, y - 7)
        .fillStyle(0xe89584).fillTriangle(x - 9, y - 6, x + 1, y - 6, x - 3 + wave * 4, y + 7)
        .fillStyle(color).fillTriangle(x + 3, y - 6, x + 12, y - 6, x + 8 + wave * 4, y + 5);
      break;
    case 43:
      g.fillStyle(0xd78878).fillEllipse(x, y + 5, 23, 8)
        .fillStyle(0xffe8bc).fillCircle(x, y - 1, 6)
        .fillStyle(0xffffff).fillCircle(x - 2, y - 3, 2);
      break;
    case 44:
      g.fillStyle(0xe69579).fillEllipse(x, y, 23, 13);
      for (let i = -2; i <= 2; i++) g.lineStyle(2, light).lineBetween(x, y + 6, x + i * 4, y - 5);
      break;
    case 45:
      g.fillStyle(0x876144).fillCircle(x, y, 9)
        .fillStyle(0xc29d69).fillEllipse(x - 2, y - 2, 12, 10)
        .fillStyle(dark).fillCircle(x + 3, y + 2, 2);
      break;
    case 46:
      g.lineStyle(3, 0xffedce).beginPath().moveTo(x - 13, y - 3 - wave * 3)
        .lineTo(x, y + 2).lineTo(x + 13, y - 3 - wave * 3).strokePath()
        .fillStyle(0xeab16d).fillEllipse(x + 2, y + 3, 8, 4);
      break;
    case 47:
      g.fillStyle(0xe38262).fillEllipse(x, y + 1, 17, 10)
        .fillStyle(light).fillCircle(x - 4, y - 4, 2).fillCircle(x + 4, y - 4, 2)
        .lineStyle(3, 0xe38262).lineBetween(x - 7, y, x - 12, y - 5)
        .lineBetween(x + 7, y, x + 12, y - 5);
      break;
    case 48:
      g.fillStyle(0xe99566).fillEllipse(x, y + 5, 19, 7)
        .lineStyle(2, dark).lineBetween(x, y + 4, x, y - 10)
        .fillStyle(color).fillTriangle(x, y - 10, x + 9, y - 7, x, y - 4);
      break;
    case 49:
      g.fillStyle(0xc26550).fillRoundedRect(x - 10, y - 8, 20, 16, 3)
        .fillStyle(light).fillRect(x - 2, y - 8, 4, 16);
      break;
    case 50:
    case 54:
      g.fillStyle(0x82929b).fillRect(x - 4, y - 10, 8, 15)
        .fillStyle(id === 54 ? 0xc07e55 : color).fillRoundedRect(x - 12, y + 2 + wave, 24, 7, 3);
      break;
    case 51:
      g.fillStyle(0xc19464).fillRoundedRect(x - 7, y - 6, 14, 14, 4)
        .lineStyle(2, color).strokeCircle(x, y - 8, 4).strokeCircle(x + 8, y - 12 - wave * 2, 3);
      break;
    case 52:
      g.lineStyle(2, color).lineBetween(x - 8, y - 9, x - 8, y + 7)
        .lineBetween(x + 8, y - 9, x + 8, y + 7).lineBetween(x - 8, y - 9, x + 8, y - 9)
        .lineBetween(x - 8, y + 7, x + 8, y + 7);
      break;
    case 53:
      g.fillStyle(0x7894a4).fillRoundedRect(x - 10, y - 8, 20, 16, 5)
        .fillStyle(color).fillCircle(x - 4, y - 1, 3).fillCircle(x + 4, y - 1, 3);
      break;
    case 55:
    case 60:
      g.fillStyle(0x59464c).fillRoundedRect(x - 12, y - 5, 24, 12, 3)
        .lineStyle(2, color).beginPath().moveTo(x - 9, y).lineTo(x - 3, y + 2)
        .lineTo(x + 1, y - 3).lineTo(x + 8, y + 1).strokePath();
      break;
    case 56:
      g.fillStyle(0x826055).fillRoundedRect(x - 13, y - 2, 26, 9, 4)
        .lineStyle(2, color).lineBetween(x - 10, y - 1, x + 10, y - 1);
      break;
    case 57:
      g.fillStyle(0x55444c).fillRoundedRect(x - 10, y, 20, 8, 3)
        .fillStyle(color).fillEllipse(x, y - 4 - wave * 2, 7, 10);
      break;
    case 58:
      g.lineStyle(3, color).strokeEllipse(x, y, 24, 9)
        .lineStyle(2, light).strokeEllipse(x, y - 2, 16, 5);
      break;
    case 59:
      for (let i = 0; i < 3; i++) g.lineStyle(2, 0xc99880, 0.85 - i * 0.15)
        .lineBetween(x - 12 + i * 3, y - 4 + i * 5, x + 8 + wave * 3, y - 4 + i * 5);
      break;
  }
}

function leaf0610(g: Phaser.GameObjects.Graphics, x: number, y: number, color: number): void {
  g.fillStyle(color).fillEllipse(x, y, 11, 6)
    .lineStyle(1, 0x89664b).lineBetween(x - 3, y + 1, x + 3, y - 1);
}
