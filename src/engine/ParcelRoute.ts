import type Phaser from 'phaser';
import type { LevelData, Platform } from '../data/levels';

const HALF_WIDTH = 22;
const HALF_HEIGHT = 16;
const GRAVITY = 2000;
const STACK = { x: 4040, top: 656, width: 64 } as const;
export const PARCEL_LABEL = { x: 4540, y: 470, width: 34, height: 24 } as const;
export const PARCEL_STACK = STACK;

type Section = { left: number; right: number; top: number };
export interface ParcelPlan {
  first: Section[];
  second: Section[];
  firstSpeed: number;
  secondSpeed: number;
  legs: Leg[];
  duration: number;
}
export type ParcelPhase = 'hold' | 'launch' | 'outgoing' | 'deck' | 'pit' | 'lift' |
  'stackHop' | 'stack' | 'shelfHop' | 'rampHop' | 'ramp' | 'hoist' | 'rail' |
  'lower' | 'feed' | 'returning' | 'unload' | 'reset';
export interface ParcelPose { phase: ParcelPhase; x: number; y: number; angle: number; alpha: number }

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const section = (p: Platform): Section => ({
  left: p.x - p.w / 2, right: p.x + p.w / 2, top: p.y - p.h / 2,
});

/** Read the actual conveyor contours, including the sunken sections. */
export function parcelPlan(level: LevelData): ParcelPlan {
  const outgoing = level.platforms.filter(p => (p.conveyor ?? 0) > 0).sort((a, b) => a.x - b.x);
  const returning = level.platforms.filter(p => (p.conveyor ?? 0) < 0).sort((a, b) => a.x - b.x);
  if (!outgoing.length || !returning.length) throw new Error('Parcel route requires two conveyor directions');
  const belts = {
    first: outgoing.map(section), second: returning.map(section),
    firstSpeed: outgoing[0].conveyor!, secondSpeed: -returning[0].conveyor!,
  };
  const legs = parcelLegs(belts);
  return { ...belts, legs, duration: legs.reduce((sum, leg) => sum + leg.duration, 0) };
}

/** A parcel falls off a descending tread and is kicked over an ascending step. */
export function parcelBeltHeight(x: number, sections: readonly Section[], speed: number): number {
  let y = sections[0].top - HALF_HEIGHT;
  for (let i = 1; i < sections.length; i++) {
    const previous = sections[i - 1], next = sections[i], boundary = next.left;
    const target = next.top - HALF_HEIGHT;
    if (target < y) {
      const start = boundary - 60, end = boundary + 40;
      if (x < start) return y;
      if (x < end) {
        const t = clamp((x - start) / (end - start));
        return lerp(y, target, t) - 4 * 45 * t * (1 - t);
      }
    } else {
      const start = boundary + HALF_WIDTH;
      if (x < start) return y;
      const seconds = (x - start) / speed;
      const falling = Math.min(target, previous.top - HALF_HEIGHT + GRAVITY * seconds * seconds / 2);
      if (falling < target) return falling;
    }
    y = target;
  }
  return y;
}

type Point = { x: number; y: number };
type Leg = { phase: ParcelPhase; duration: number; from: Point; to: Point;
  motion?: 'arc' | 'fall' | 'lift' | 'belt' | 'hidden'; arc?: number };

function parcelLegs(plan: Pick<ParcelPlan, 'first' | 'second' | 'firstSpeed' | 'secondSpeed'>): Leg[] {
  const first = plan.first, second = plan.second;
  const entry = first[0].left + HALF_WIDTH;
  const exit = first[first.length - 1].right + HALF_WIDTH;
  const returnEntry = second[second.length - 1].right - HALF_WIDTH;
  const returnExit = second[0].left + HALF_WIDTH;
  const firstY = first[0].top - HALF_HEIGHT;
  const exitY = first[first.length - 1].top - HALF_HEIGHT;
  const returnY = second[0].top - HALF_HEIGHT;
  const outgoing = Math.max(1, plan.firstSpeed), returning = Math.max(1, plan.secondSpeed);
  const p = (x: number, y: number) => ({ x, y });
  return [
    { phase: 'hold', duration: 550, from: p(2420, 524), to: p(2420, 524) },
    { phase: 'launch', duration: 650, from: p(2420, 524), to: p(entry, firstY), motion: 'arc', arc: 38 },
    { phase: 'outgoing', duration: (exit - entry) / outgoing * 1000, from: p(entry, firstY), to: p(exit, exitY), motion: 'belt' },
    { phase: 'deck', duration: (3820 - exit) / 180 * 1000, from: p(exit, exitY), to: p(3820, 544), motion: 'fall' },
    { phase: 'pit', duration: 150 / 180 * 1000, from: p(3820, 544), to: p(3970, 704), motion: 'fall' },
    { phase: 'lift', duration: 700, from: p(3970, 704), to: p(3970, 640), motion: 'lift' },
    { phase: 'stackHop', duration: 420, from: p(3970, 640), to: p(STACK.x, 640), motion: 'arc', arc: 18 },
    { phase: 'stack', duration: 900, from: p(STACK.x, 640), to: p(STACK.x, 640) },
    { phase: 'shelfHop', duration: 500, from: p(STACK.x, 640), to: p(4160, 654), motion: 'arc', arc: 35 },
    { phase: 'rampHop', duration: 580, from: p(4160, 654), to: p(4260, 544), motion: 'arc', arc: 35 },
    { phase: 'ramp', duration: 240 / 180 * 1000, from: p(4260, 544), to: p(4500, 544) },
    { phase: 'hoist', duration: 1300, from: p(4500, 544), to: p(4500, 344), motion: 'lift' },
    { phase: 'rail', duration: 6250, from: p(4500, 344), to: p(5500, 344) },
    { phase: 'lower', duration: 1300, from: p(5500, 344), to: p(5500, returnY), motion: 'lift' },
    { phase: 'feed', duration: (5500 - returnEntry) / returning * 1000, from: p(5500, returnY), to: p(returnEntry, returnY) },
    { phase: 'returning', duration: (returnEntry - returnExit) / returning * 1000, from: p(returnEntry, returnY), to: p(returnExit, returnY) },
    { phase: 'unload', duration: 600, from: p(returnExit, returnY), to: p(4820, 610), motion: 'lift' },
    { phase: 'reset', duration: 1400, from: p(2420, 524), to: p(2420, 524), motion: 'hidden' },
  ];
}

/** Pure game-time motion. A supplied output object avoids per-frame allocation. */
export function parcelPose(elapsed: number, plan: ParcelPlan, out?: ParcelPose): ParcelPose {
  const pose: ParcelPose = out ?? { phase: 'hold', x: 2420, y: 524, angle: 0, alpha: 1 };
  let age = Math.max(0, elapsed) % plan.duration;
  for (const leg of plan.legs) {
    if (age >= leg.duration) { age -= leg.duration; continue; }
    const t = clamp(age / leg.duration);
    const eased = leg.motion === 'lift' ? (1 - Math.cos(t * Math.PI)) / 2 : t;
    const x = lerp(leg.from.x, leg.to.x, eased);
    let y = lerp(leg.from.y, leg.to.y, eased);
    if (leg.motion === 'arc') y -= 4 * (leg.arc ?? 0) * t * (1 - t);
    if (leg.motion === 'fall') {
      const seconds = age / 1000;
      y = Math.min(leg.to.y, leg.from.y + GRAVITY * seconds * seconds / 2);
    }
    if (leg.motion === 'belt') y = parcelBeltHeight(x, plan.first, plan.firstSpeed);
    const angle = leg.phase === 'launch' ? t * Math.PI * 2 :
      leg.phase === 'stackHop' || leg.phase === 'shelfHop' || leg.phase === 'rampHop' ? Math.sin(t * Math.PI) * 0.3 : 0;
    pose.phase = leg.phase;
    pose.x = x;
    pose.y = y;
    pose.angle = angle;
    pose.alpha = leg.motion === 'hidden' ? 0 : leg.phase === 'unload' ? 1 - t : 1;
    return pose;
  }
  pose.phase = 'hold'; pose.x = 2420; pose.y = 524; pose.angle = 0; pose.alpha = 1;
  return pose;
}

function drawCrate(g: Phaser.GameObjects.Graphics): void {
  g.fillStyle(0x713b40).fillRoundedRect(-22, -16, 44, 32, 5)
    .fillStyle(0xd65b45).fillRoundedRect(-20, -14, 40, 28, 4)
    .fillStyle(0xf28a60).fillRoundedRect(-18, -12, 36, 7, 3)
    .fillStyle(0xffc880).fillRect(-3, -13, 6, 26)
    .lineStyle(2, 0x9a3e39).lineBetween(-16, 9, -7, 0).lineBetween(7, 0, 16, 9);
}

function drawGear(g: Phaser.GameObjects.Graphics, x: number, y: number, angle: number) {
  g.fillStyle(0x846b51).fillCircle(x, y, 23).fillStyle(0xb99865).fillCircle(x, y, 17)
    .fillStyle(0x655a52).fillCircle(x, y, 6);
  for (let n = 0; n < 8; n++) {
    const t = angle + n * Math.PI / 4;
    g.fillStyle(0xd9b57a).fillCircle(x + Math.cos(t) * 23, y + Math.sin(t) * 23, 4);
  }
}

/** A looping freight parcel, an optional landing and a collectible label. */
export class ParcelRoute {
  private readonly rear: Phaser.GameObjects.Graphics;
  private readonly stackArt: Phaser.GameObjects.Graphics;
  private readonly moving: Phaser.GameObjects.Graphics;
  private readonly detail: Phaser.GameObjects.Graphics;
  private readonly carrier: Phaser.GameObjects.Graphics;
  private readonly gears: Phaser.GameObjects.Graphics[] = [];
  private readonly pose: ParcelPose = { phase: 'hold', x: 2420, y: 524, angle: 0, alpha: 1 };
  private readonly label: Phaser.GameObjects.Text;
  private readonly base: Phaser.GameObjects.Zone;
  private readonly cap: Phaser.GameObjects.Zone;
  private readonly colliders: Phaser.Physics.Arcade.Collider[] = [];
  private readonly plan: ParcelPlan;
  private elapsed = 0;
  private started = false;
  private collected = false;
  private onStack = false;
  private lastBeltStep = -1;
  private lastPhase: ParcelPhase = 'hold';
  private destroyed = false;

  static create(scene: Phaser.Scene, player: Phaser.Physics.Arcade.Sprite, level: LevelData,
    note: (step: number) => void = () => {}, reward: () => void = () => {}) {
    return level.id === 49 ? new ParcelRoute(scene, player, level, note, reward) : undefined;
  }

  private constructor(scene: Phaser.Scene, private readonly player: Phaser.Physics.Arcade.Sprite,
    level: LevelData, private readonly note: (step: number) => void, private readonly reward: () => void) {
    this.plan = parcelPlan(level);
    this.rear = scene.add.graphics().setDepth(-9);
    this.stackArt = scene.add.graphics().setDepth(3);
    this.moving = scene.add.graphics().setDepth(4);
    this.detail = scene.add.graphics().setDepth(2);
    this.carrier = scene.add.graphics().setDepth(2);
    this.carrier.lineStyle(5, 0xa58c69).lineBetween(-26, 0, 26, 0).setVisible(false);
    const gearPositions = [{ x: 2420, y: 540 }];
    for (let i = 1; i < this.plan.first.length; i++) {
      const a = this.plan.first[i - 1], b = this.plan.first[i];
      if (b.top < a.top) gearPositions.push({ x: b.left - 20, y: a.top + 10 });
    }
    for (const { x, y } of gearPositions) {
      const gear = scene.add.graphics().setDepth(2).setPosition(x, y);
      drawGear(gear, 0, 0, 0);
      this.gears.push(gear);
    }
    drawCrate(this.moving);
    this.label = scene.add.text(PARCEL_LABEL.x, PARCEL_LABEL.y - 20, 'ETIKETT', {
      fontFamily: 'monospace', fontSize: '13px', color: '#ffe6ad', stroke: '#583846', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(5);
    this.base = this.makeLanding(scene, STACK.x, STACK.top, STACK.width, 64);
    this.cap = this.makeLanding(scene, STACK.x, STACK.top - 32, 44, 32);
    (this.cap.body as Phaser.Physics.Arcade.StaticBody).enable = false;
    this.drawFixed();
    this.drawLabel();
    this.drawPose(parcelPose(0, this.plan, this.pose));
  }

  private makeLanding(scene: Phaser.Scene, x: number, top: number, width: number, height: number) {
    const zone = scene.add.zone(x, top + height / 2, width, height);
    scene.physics.add.existing(zone, true);
    const body = zone.body as Phaser.Physics.Arcade.StaticBody;
    body.checkCollision.down = body.checkCollision.left = body.checkCollision.right = false;
    this.colliders.push(scene.physics.add.collider(this.player, zone));
    return zone;
  }

  private drawFixed() {
    const g = this.rear;
    // The enclosed rail and vertical shafts connect both conveyor directions.
    g.lineStyle(7, 0x586579).lineBetween(4500, 360, 5500, 360)
      .lineStyle(3, 0xa2b4b2).lineBetween(4500, 355, 5500, 355);
    for (let x = 4500; x <= 5500; x += 65) {
      g.lineStyle(3, 0x627384).lineBetween(x, 359, x + 12, 372);
      g.fillStyle(0xc9a774).fillCircle(x, 359, 3);
    }
    for (const [x, top, bottom] of [[3970, 656, 720], [4500, 360, 560], [5500, 360, 560]]) {
      g.lineStyle(4, 0x596477).lineBetween(x - 29, top, x - 29, bottom)
        .lineBetween(x + 29, top, x + 29, bottom);
      g.lineStyle(2, 0xa28b77).lineBetween(x - 24, top, x - 24, bottom);
    }
    g.lineStyle(3, 0x806950).lineBetween(PARCEL_LABEL.x, 360, PARCEL_LABEL.x, PARCEL_LABEL.y - 12);
    const s = this.stackArt;
    for (const cy of [704, 672]) {
      s.fillStyle(0x745044).fillRoundedRect(STACK.x - 32, cy - 16, 64, 32, 4)
        .fillStyle(0xc88456).fillRoundedRect(STACK.x - 29, cy - 13, 58, 26, 3)
        .lineStyle(3, 0xf0bc77).lineBetween(STACK.x - 24, cy - 9, STACK.x + 24, cy + 9)
        .lineBetween(STACK.x - 24, cy + 9, STACK.x + 24, cy - 9);
    }
  }

  private drawLabel() {
    const d = this.detail.clear();
    const label = PARCEL_LABEL;
    d.fillStyle(this.collected ? 0x83b998 : 0xf0b95e)
      .fillRoundedRect(label.x - label.width / 2, label.y - label.height / 2, label.width, label.height, 5)
      .lineStyle(2, 0x77523c).strokeRoundedRect(label.x - label.width / 2, label.y - label.height / 2, label.width, label.height, 5);
    d.lineStyle(2, 0xffe6aa).lineBetween(label.x - 9, label.y - 3, label.x + 8, label.y - 3)
      .lineBetween(label.x - 9, label.y + 3, label.x + 4, label.y + 3);
    // The return hatch receives the parcel before the next cycle begins.
    d.fillStyle(0x4c5362).fillRoundedRect(4790, 551, 58, 12, 4)
      .fillStyle(0x272d3b).fillRoundedRect(4797, 553, 43, 7, 3)
      .lineStyle(2, 0xd7b477).lineBetween(4793, 551, 4845, 551);
  }

  private drawPose(pose: ParcelPose) {
    this.moving.setPosition(pose.x, pose.y).setRotation(pose.angle).setAlpha(pose.alpha);
    for (const gear of this.gears) gear.setRotation(this.elapsed / 180);
    const lifted = pose.phase === 'lift' || pose.phase === 'hoist' || pose.phase === 'lower';
    this.carrier.setVisible(lifted);
    if (lifted) this.carrier.setPosition(pose.x, pose.y + HALF_HEIGHT + 3);
  }

  update(delta: number) {
    const body = this.player.body as Phaser.Physics.Arcade.Body | null;
    if (this.destroyed || !body?.enable) return;
    if (!this.started && body.center.x >= 1850) this.started = true;
    if (this.started) this.elapsed += Math.max(0, delta);
    const pose = parcelPose(this.elapsed, this.plan, this.pose);
    if (pose.phase === 'outgoing') {
      let step = -1;
      for (const s of this.plan.first) if (pose.x >= s.left + HALF_WIDTH) step++;
      if (step > this.lastBeltStep && step > 0 && Math.abs(body.center.x - pose.x) < 850) this.note(step % 4);
      this.lastBeltStep = step;
    } else this.lastBeltStep = -1;
    if (pose.phase !== this.lastPhase) {
      const cue: Partial<Record<ParcelPhase, number>> = { launch: 0, lift: 1, stack: 2, hoist: 3, unload: 1 };
      const tone = cue[pose.phase];
      if (tone !== undefined && Math.abs(body.center.x - pose.x) < 850) this.note(tone);
      this.lastPhase = pose.phase;
    }
    (this.cap.body as Phaser.Physics.Arcade.StaticBody).enable = pose.phase === 'stack';
    const onStack = (body.blocked.down || body.touching.down) &&
      Math.abs(body.center.x - STACK.x) < STACK.width / 2 + body.halfWidth &&
      (Math.abs(body.bottom - STACK.top) < 4 || Math.abs(body.bottom - (STACK.top - 32)) < 4);
    if (onStack && !this.onStack) this.note(2);
    this.onStack = onStack;
    const label = PARCEL_LABEL;
    if (!this.collected && body.right >= label.x - label.width / 2 && body.left <= label.x + label.width / 2 &&
        body.bottom >= label.y - label.height / 2 && body.top <= label.y + label.height / 2) {
      this.collected = true;
      this.label.setText('ERFASST');
      this.drawLabel();
      this.note(3);
      this.reward();
    }
    this.drawPose(pose);
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    for (const collider of this.colliders) if (collider.world) collider.destroy();
    this.base.destroy();
    this.cap.destroy();
    this.rear.destroy();
    this.stackArt.destroy();
    this.moving.destroy();
    this.detail.destroy();
    this.carrier.destroy();
    for (const gear of this.gears) gear.destroy();
    this.label.destroy();
  }
}
