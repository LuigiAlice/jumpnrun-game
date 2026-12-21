import type Phaser from 'phaser';
import type { LevelData, Platform } from '../data/levels';
import { MotionTrace } from './MotionTrace';

type Sprite = Phaser.Physics.Arcade.Sprite;
type Graphics = Phaser.GameObjects.Graphics;
type Point = { x: number; y: number };

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const DANCE_STEPS = [3360, 3520, 3710, 4010, 4180];

/** A pause at every landing makes the dancer's next leap readable. */
export function dancerMotion(ms: number): Point & { step: number; resting: boolean } {
  const sequence = [...DANCE_STEPS, ...DANCE_STEPS.slice(1, -1).reverse()];
  const beat = 850;
  const phase = ((ms % (beat * sequence.length)) + beat * sequence.length) % (beat * sequence.length);
  const step = Math.floor(phase / beat);
  const t = clamp((phase % beat - 220) / (beat - 220));
  const ease = t * t * (3 - 2 * t);
  const x = sequence[step] + (sequence[(step + 1) % sequence.length] - sequence[step]) * ease;
  return { x, y: 800 - 120 * Math.sin(Math.PI * t), step, resting: t === 0 };
}

export function stampMotion(ms: number) {
  const phase = Math.max(0, ms) % 3200;
  if (phase < 700) return { phase: 'warn' as const, drop: 0 };
  if (phase < 980) return { phase: 'fall' as const, drop: ((phase - 700) / 280) ** 2 };
  if (phase < 1550) return { phase: 'down' as const, drop: 1 };
  return { phase: 'return' as const, drop: 1 - clamp((phase - 1550) / 1650) };
}

export function crumbleWarning(age: number) { return clamp(age / 800); }

const SAND_BOWLS = [
  { x: 900, floor: 530 }, { x: 1650, floor: 900 }, { x: 2050, floor: 1080 },
  { x: 2800, floor: 1260 }, { x: 3700, floor: 870 },
];
const CRYPT_STONES = [
  { x: 3440, floor: 900 }, { x: 9600, floor: 900 }, { x: 11000, floor: 900 },
];
const STAMP_X = 5350;
const STAMP_FLOOR = 736;
const STAMP_TOP = 500;
const PYRAMID_TERRACES = [
  { x: 7600, floor: 876 }, { x: 9500, floor: 836 }, { x: 11350, floor: 756 },
] as const;

/** The two choir positions are separated by the playable orchestra pit. */
export function choirPosition(x: number): 'stage' | 'pit' | undefined {
  if (x >= 2980 && x <= 3370) return 'stage';
  if (x >= 7750 && x <= 7960) return 'pit';
}

function onTop(body: Phaser.Physics.Arcade.Body, platform: Platform) {
  return (body.blocked.down || body.touching.down) &&
    Math.abs(body.bottom - (platform.y - platform.h / 2)) < 4 &&
    body.right >= platform.x - platform.w / 2 && body.left <= platform.x + platform.w / 2;
}

export const LATE_DIRECTION_1112_IDS = [61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72] as const;

/** Local artwork and responses for the mansion and ruins. Existing stage scenes remain independent. */
export class LateDirection1112 {
  private readonly art: Graphics;
  private readonly front: Graphics;
  private readonly crumbles: { platform: Platform; sprite?: Phaser.GameObjects.TileSprite }[];
  private elapsed = 0;
  private lastStep = -1;
  private wasGrounded = false;
  private keySeen = false;
  private keyOpened = false;
  private readonly choirSeen = new Set<'stage' | 'pit'>();
  private readonly choirOrigins = new WeakMap<Sprite, number>();
  private readonly moonTrace = new MotionTrace(650, 55);
  private moonPlayed = false;
  private readonly stonesSeen = new Set<number>();
  private readonly impactSeen = new Set<number>();
  private readonly bowls = new Map<number, number>();
  private readonly cracks = new Map<number, number>();
  private readonly terraces = new Map<number, number>();
  private stampAge = -1;
  private stampHit = -1;
  private stampOpened = false;
  private stampRewarded = false;
  private responded = false;
  private destroyed = false;

  get hasResponded(): boolean { return this.responded; }

  static create(scene: Phaser.Scene, level: LevelData, player: Sprite, enemies: Phaser.Physics.Arcade.Group,
    note: (step: number) => void = () => {}, hit: () => void = () => {}, reward: () => void = () => {}) {
    if (!(LATE_DIRECTION_1112_IDS as readonly number[]).includes(level.id)) return undefined;
    return new LateDirection1112(scene, level, player, enemies, note, hit, reward);
  }

  private constructor(scene: Phaser.Scene, private readonly level: LevelData, private readonly player: Sprite,
    private readonly enemies: Phaser.Physics.Arcade.Group, private readonly note: (step: number) => void,
    private readonly hit: () => void, private readonly reward: () => void) {
    this.art = scene.add.graphics().setDepth(-6);
    this.front = scene.add.graphics().setDepth(6);
    const sprites = level.id === 72 ? scene.children.list.filter(object =>
      object.data?.get('crumble') === true) as Phaser.GameObjects.TileSprite[] : [];
    this.crumbles = level.id === 72 ? level.platforms.filter(p => p.crumble).map(platform => ({
      platform, sprite: sprites.find(s => s.getData('sourcePlatformX') === platform.x &&
        s.getData('sourcePlatformY') === platform.y),
    })) : [];
  }

  update(delta: number, keysCollected = 0) {
    const body = this.player.body as Phaser.Physics.Arcade.Body | null;
    if (this.destroyed || !body?.enable) return;
    const dt = Math.max(0, delta);
    this.elapsed += dt;
    this.art.clear();
    this.front.clear();
    const x = body.center.x;
    const grounded = body.blocked.down || body.touching.down;
    switch (this.level.id) {
      case 61: this.carpet(x, grounded, body.bottom); break;
      case 62: this.mirrors(x); break;
      case 63: this.dancer(x, grounded, body.bottom); break;
      case 64: this.keyShadow(x, keysCollected); this.moonCourt(body, dt); break;
      case 65: this.choir(x); break;
      case 66: this.cryptDust(x); break;
      case 67: this.fossilDust(x, grounded, body.bottom); break;
      case 68: this.sunDust(x); break;
      case 70: this.sandBowls(x); break;
      case 71: this.stamp(body, dt); break;
      case 72: this.cracksAt(body); this.pyramidTerraces(body); break;
    }
    this.wasGrounded = grounded;
  }

  private carpet(x: number, grounded: boolean, feet: number) {
    if (x < 690 || x > 1650) return;
    // The existing carpet unfolds on the steps; these short marks answer footfalls.
    if (grounded && !this.wasGrounded && feet >= 370 && feet <= 730) { this.responded = true; this.note(0); }
    for (const [px, y] of [[830, 716], [997, 716], [1050, 616], [1145, 616], [1260, 496], [1345, 496], [1468, 376]]) {
      this.art.fillStyle(0xd6a169, 0.62).fillCircle(px, y + 3, 3);
    }
  }

  private mirrors(x: number) {
    const ghosts = this.enemies.getChildren() as Sprite[];
    for (const [i, mx, my] of [[0, 805, 695], [1, 2790, 388]]) {
      if (Math.abs(x - mx) > 400) continue;
      const ghost = ghosts.find(e => e.active && e.getData('type') === 'wisp' && Math.abs(e.x - mx) < 350);
      if (!ghost) continue;
      const still = (ghost.body?.velocity.x ?? 0) === 0;
      if (still && !this.stonesSeen.has(i)) { this.responded = true; this.stonesSeen.add(i); this.note(1); }
      this.art.lineStyle(3, 0xd5cced, still ? 0.72 : 0.28)
        .strokeEllipse(mx, my, 134, 96);
      if (still) for (let j = 0; j < 5; j++) {
        this.art.fillStyle(0xe4ddf8, 0.58).fillCircle(mx - 48 + j * 23, my - 35 + (j % 2) * 4, 3);
      }
    }
  }

  private dancer(x: number, grounded: boolean, feet: number) {
    if (x < 2750 || x > 4800) return;
    const p = dancerMotion(this.elapsed);
    const g = this.art;
    if (p.resting && p.step !== this.lastStep) {
      this.lastStep = p.step;
      if (Math.abs(x - p.x) < 550) this.note(p.step % 4);
    }
    if (grounded && !this.wasGrounded && x > 3250 && x < 4250 && Math.abs(feet - 800) < 4) {
      this.responded = true; this.note(2);
    }
    for (const px of DANCE_STEPS) {
      g.fillStyle(0xf2d6d5, 0.54).fillEllipse(px - 8, 796, 12, 4)
        .fillEllipse(px + 7, 796, 12, 4);
    }
    const dy = p.y;
    g.fillStyle(0xb9a5df, 0.24).fillEllipse(p.x, 797, 45, 7);
    g.fillStyle(0xb4a1db, 0.58).fillTriangle(p.x, dy - 50, p.x - 25, dy - 9, p.x + 25, dy - 9);
    g.fillStyle(0xf0c7d7, 0.82).fillEllipse(p.x, dy - 31, 24, 18)
      .fillCircle(p.x, dy - 58, 12);
    g.fillStyle(0x7d659e, 0.75).fillEllipse(p.x - 2, dy - 66, 23, 12);
    g.lineStyle(5, 0xcbb7ef, 0.8).lineBetween(p.x - 9, dy - 40, p.x - 30, dy - 46)
      .lineBetween(p.x + 9, dy - 40, p.x + 28, dy - 50);
    g.lineStyle(4, 0xe7bfce, 0.82).lineBetween(p.x - 7, dy - 10, p.x - 12, dy - 1)
      .lineBetween(p.x + 7, dy - 10, p.x + 11, dy - 1);
  }

  private keyShadow(x: number, keysCollected: number) {
    const key = this.level.keys?.[0];
    if (!key) return;
    if (Math.abs(x - key.x) < 600 && !this.keySeen) { this.keySeen = true; this.note(0); }
    if (keysCollected > 0 && !this.keyOpened) { this.responded = true; this.keyOpened = true; this.note(3); }
    if (Math.abs(x - key.x) < 760 && !this.keyOpened) {
      const g = this.art;
      g.fillStyle(0xa6c9e8, 0.17).fillTriangle(key.x - 120, key.y - 145, key.x + 10, key.y + 43, key.x + 128, key.y + 44);
      g.lineStyle(6, 0xe2c37e, 0.66).strokeCircle(key.x + 46, key.y + 3, 13)
        .lineBetween(key.x + 33, key.y + 3, key.x - 6, key.y + 3)
        .lineBetween(key.x, key.y + 3, key.x, key.y + 16)
        .lineBetween(key.x + 12, key.y + 3, key.x + 12, key.y + 13);
    }
    const door = this.level.doors?.[0];
    if (door && Math.abs(x - door.x) < 600) {
      this.art.fillStyle(this.keyOpened ? 0xa8e5bb : 0xe1b76e, 0.75)
        .fillCircle(door.x + door.w / 2 + 11, door.y - 16, 8);
    }
  }

  private moonCourt(body: Phaser.Physics.Arcade.Body, delta: number) {
    const x = body.center.x;
    if (x < 7550 || x > 8250 || !Number.isFinite(body.center.y)) {
      this.moonTrace.reset(); return;
    }
    const g = this.art;
    const mx = 7900, my = 480, radius = 115;
    g.fillStyle(0x756b98, 0.65).fillCircle(mx, my, radius + 5)
      .fillStyle(0xe4d8ec, 0.88).fillCircle(mx, my, radius)
      .fillStyle(0xb9a9d2, 0.6).fillCircle(mx - 47, my - 29, 15)
      .fillCircle(mx + 45, my + 17, 22).fillCircle(mx + 9, my - 61, 8);
    const grounded = body.blocked.down || body.touching.down;
    if (grounded) this.moonTrace.reset();
    else {
      this.moonTrace.update(x, body.center.y, delta);
      if (!this.moonPlayed && Math.hypot(x - mx, body.center.y - my) < radius) {
        this.moonPlayed = this.responded = true;
        this.note(2);
      }
    }
    const points = this.moonTrace.samples();
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i];
      g.lineStyle(3, 0x78628c, i / points.length * 0.6).lineBetween(a.x, a.y, b.x, b.y);
    }
  }

  private choir(x: number) {
    const ghosts = this.enemies.getChildren() as Sprite[];
    // The curtains follow the real pursuers. A passing player alone cannot
    // complete the scene, and a stationary ghost cannot open its curtain.
    for (const ghost of ghosts) {
      if (!ghost.active || !['wisp', 'ghost'].includes(ghost.getData('type'))) continue;
      if (!this.choirOrigins.has(ghost)) this.choirOrigins.set(ghost, ghost.x);
      if (Math.abs(ghost.x - this.choirOrigins.get(ghost)!) < 60) continue;
      const position = choirPosition(ghost.x);
      if (!position || this.choirSeen.has(position) || (position === 'pit' && !this.choirSeen.has('stage'))) continue;
      if (position === 'stage' ? Math.abs(x - 3200) > 500 : Math.abs(x - 7800) > 500) continue;
      if (Math.abs(ghost.y - (position === 'stage' ? 800 : 940)) > 180) continue;
      this.choirSeen.add(position);
      this.responded = true;
      this.note(position === 'stage' ? 1 : 3);
      if (position === 'pit') this.reward();
    }
    for (const [i, cx, floor] of [[0, 3200, 800], [1, 7800, 940]]) {
      if (Math.abs(x - cx) > 850) continue;
      const open = this.choirSeen.has(i === 0 ? 'stage' : 'pit') ? 1 : 0;
      const g = this.art;
      for (const side of [-1, 1]) for (let fold = 0; fold < 5; fold++) {
        const px = cx + side * (28 + fold * 21 + 100 * open);
        g.fillStyle(fold % 2 ? 0x804d70 : 0x9f6287, 0.75)
          .fillRoundedRect(px - 12, floor - 238, 24, 180 + fold * 8, 10);
      }
      for (const ghost of ghosts) {
        if (!ghost.active || !['wisp', 'ghost'].includes(ghost.getData('type')) || Math.abs(ghost.x - cx) > 700) continue;
        const gx = ghost.x, gy = ghost.y;
        g.lineStyle(2, i ? 0xd09bcf : 0xa9a2d9, 0.45).strokeEllipse(gx, gy + 18, 35, 7);
        if (choirPosition(gx)) {
          // A short beam connects the real singer to the stage or pit.
          g.fillStyle(i ? 0xd09bcf : 0xa9a2d9, 0.12)
            .fillTriangle(gx - 6, gy - 19, gx - 30, floor - 3, gx + 30, floor - 3);
          g.lineStyle(3, 0xffdfa8, 0.8).strokeEllipse(gx, floor - 3, 56, 9);
        }
      }
    }
  }

  private cryptDust(x: number) {
    const enemies = this.enemies.getChildren() as Sprite[];
    for (const [i, stone] of CRYPT_STONES.entries()) {
      if (Math.abs(x - stone.x) > 480) continue;
      const falling_stump = enemies.find(e => e.active && e.getData('type') === 'falling_stump' &&
        Math.abs((e.getData('origX') ?? e.x) - stone.x) < 5);
      if (!falling_stump) continue;
      const falling = Boolean(falling_stump.getData('isFalling'));
      const close = Math.abs(x - stone.x) < 160;
      if (close || falling) {
        const g = this.art;
        g.fillStyle(0xc9a98b, 0.18).fillTriangle(stone.x - 12, falling_stump.y + 25, stone.x - 57, stone.floor, stone.x + 57, stone.floor);
        for (let n = 0; n < 9; n++) {
          const t = (this.elapsed / (falling ? 550 : 1100) + n / 9) % 1;
          const px = stone.x + (n % 3 - 1) * (8 + 30 * t);
          const py = falling_stump.y + 28 + (stone.floor - falling_stump.y - 30) * t;
          g.fillStyle(0xe5c4a0, (1 - t) * 0.72).fillCircle(px, py, 2 + n % 3);
        }
      }
      const impact = falling && (falling_stump.body?.blocked.down || falling_stump.y > stone.floor - 60);
      if (impact && !this.impactSeen.has(i)) { this.responded = true; this.impactSeen.add(i); this.note(3); }
      if (!falling) this.impactSeen.delete(i);
    }
  }

  private fossilDust(x: number, grounded: boolean, feet: number) {
    if (x < 950 || x > 1700) return;
    if (grounded && !this.wasGrounded && feet > 840) { this.responded = true; this.note(1); }
    // Sand fans away from the head as the existing fossil is uncovered.
    for (let i = 0; i < 6; i++) {
      const t = (this.elapsed / 1700 + i / 6) % 1;
      this.art.fillStyle(0xd9b87f, 0.45 * (1 - t)).fillCircle(1218 + (i % 2 ? 1 : -1) * t * 43, 865 - 22 * Math.sin(t * Math.PI), 2);
    }
  }

  private sunDust(x: number) {
    for (const [cx, floor] of [[730, 980], [1400, 965], [2860, 982], [3510, 983]]) {
      if (Math.abs(x - cx) > 500) continue;
      const body = this.player.body as Phaser.Physics.Arcade.Body;
      if ((body.blocked.down || body.touching.down) && Math.abs(x - cx) < 45 && Math.abs(body.bottom - floor) < 12)
        this.responded = true;
      for (let i = 0; i < 7; i++) {
        const t = (this.elapsed / 2400 + i / 7) % 1;
        this.art.fillStyle(0xffe6ad, 0.45 * (1 - t)).fillCircle(cx - 45 + t * 110, floor - 120 + t * 110, 2);
      }
    }
  }

  private sandBowls(x: number) {
    for (const [i, bowl] of SAND_BOWLS.entries()) {
      const body = this.player.body as Phaser.Physics.Arcade.Body;
      if (Math.abs(x - bowl.x) < 125 && (body.blocked.down || body.touching.down) &&
          Math.abs(body.bottom - bowl.floor) < 8 && !this.bowls.has(i)) {
        this.responded = true;
        this.bowls.set(i, this.elapsed);
        this.note(i % 4);
      }
      if (!this.bowls.has(i) || Math.abs(x - bowl.x) > 600) continue;
      const age = this.elapsed - this.bowls.get(i)!;
      const u = clamp(age / 1400);
      const g = this.art;
      g.fillStyle(0x9f785c).fillEllipse(bowl.x, bowl.floor - 90, 50, 11)
        .fillStyle(0xe9c68e).fillEllipse(bowl.x + 5 * u, bowl.floor - 94 + 3 * u, 40, 6);
      if (u < 1) for (let j = 0; j < 12; j++) {
        const t = clamp(u * 1.4 - j / 24);
        g.fillStyle(0xeecf94, 0.8 * (1 - t)).fillCircle(bowl.x + 17 + Math.sin(j * 2) * t * 14, bowl.floor - 86 + 83 * t * t, 2);
      }
    }
    if (x > 2150 && x < 3050) {
      this.art.fillStyle(0x849ca0, 0.36).fillEllipse(2580, 1255, 530, 15)
        .lineStyle(2, 0xe9d5a5, 0.55).strokeEllipse(2580, 1254, 310, 9);
    }
  }

  private stamp(body: Phaser.Physics.Arcade.Body, dt: number) {
    const x = body.center.x;
    if (this.stampAge < 0 && Math.abs(x - STAMP_X) < 150 && body.bottom > STAMP_TOP + 50 && body.bottom < STAMP_FLOOR + 30) {
      this.responded = true;
      this.stampAge = 0;
      this.note(0);
    } else if (this.stampAge >= 0) this.stampAge += dt;
    if (Math.abs(x - STAMP_X) > 650) return;
    const state = stampMotion(Math.max(0, this.stampAge));
    const cycle = Math.floor(Math.max(0, this.stampAge) / 3200);
    const y = STAMP_TOP + state.drop * (STAMP_FLOOR - STAMP_TOP - 42);
    if (this.stampAge >= 0 && (state.phase === 'down' || state.phase === 'return') && this.stampOpened === false) {
      this.stampOpened = true;
      this.note(2);
    }
    if (this.stampAge >= 0 && state.drop > 0 && this.stampHit !== cycle &&
        body.right > STAMP_X - 26 && body.left < STAMP_X + 26 &&
        body.bottom > y && body.top < y + 42) {
      this.stampHit = cycle;
      this.hit();
    }
    if (this.stampOpened && !this.stampRewarded && Math.abs(x - (STAMP_X + 68)) < 20 &&
        Math.abs(body.bottom - STAMP_FLOOR) < 5 && (body.blocked.down || body.touching.down)) {
      this.stampRewarded = true;
      this.note(3);
      this.reward();
    }
    const g = this.art;
    g.lineStyle(5, 0x846d58).lineBetween(STAMP_X, STAMP_TOP - 75, STAMP_X, y);
    g.fillStyle(0x665d65).fillRoundedRect(STAMP_X - 32, y, 64, 42, 8)
      .fillStyle(0xb59c7b).fillRoundedRect(STAMP_X - 27, y + 3, 54, 30, 6)
      .fillStyle(0xe1c48b).fillRect(STAMP_X - 24, y + 27, 48, 7);
    if (this.stampAge >= 0 && state.phase === 'warn') {
      g.lineStyle(4, 0xd6a87c, 0.8).strokeEllipse(STAMP_X, STAMP_FLOOR - 2, 74, 9);
    }
    if (this.stampOpened) {
      g.fillStyle(0x785943).fillRoundedRect(STAMP_X + 42, STAMP_FLOOR - 12, 54, 12, 4);
      if (!this.stampRewarded) g.fillStyle(0xf4ca70).fillEllipse(STAMP_X + 68, STAMP_FLOOR - 19, 16, 21);
    }
  }

  private cracksAt(body: Phaser.Physics.Arcade.Body) {
    this.crumbles.forEach(({ platform: p, sprite }, i) => {
      if (onTop(body, p) && !this.cracks.has(i)) {
        this.responded = true; this.cracks.set(i, this.elapsed); this.note(i % 4);
      }
      if (!onTop(body, p)) this.cracks.delete(i);
      const start = this.cracks.get(i);
      if (Math.abs(body.center.x - p.x) > 550) return;
      const alpha = sprite ? sprite.alpha : 1;
      if (alpha <= 0) return;
      const stress = start === undefined ? 0 : crumbleWarning(this.elapsed - start);
      const y = p.y - p.h / 2;
      const g = this.front;
      for (let n = 0; n < 2; n++) {
        const x = p.x + (n ? 1 : -1) * p.w * 0.23;
        g.lineStyle(2 + 2 * stress, 0x594c51, 0.65 * alpha).beginPath().moveTo(x - 9, y + 2)
          .lineTo(x + 2, y + 8).lineTo(x - 4, y + 14).lineTo(x + 7, y + 20).strokePath();
        if (stress > 0 && stress < 1) g.fillStyle(0xd7b27c, stress).fillCircle(x + 10 * stress, y + 4 + 16 * stress, 2);
      }
    });
  }

  /** Sand falls away from each real terrace when the player lands there. */
  private pyramidTerraces(body: Phaser.Physics.Arcade.Body) {
    for (const [i, terrace] of PYRAMID_TERRACES.entries()) {
      if (Math.abs(body.center.x - terrace.x) < 105 && Math.abs(body.bottom - terrace.floor) < 5 &&
          (body.blocked.down || body.touching.down) && !this.terraces.has(i)) {
        this.terraces.set(i, this.elapsed);
        this.responded = true;
        this.note(i);
        if (this.terraces.size === PYRAMID_TERRACES.length) this.reward();
      }
      if (Math.abs(body.center.x - terrace.x) > 650) continue;
      const g = this.art;
      const seen = this.terraces.has(i);
      g.lineStyle(2, seen ? 0xf6d391 : 0x99745c, 0.75)
        .strokeEllipse(terrace.x, terrace.floor - 3, 92, 7);
      if (!seen) continue;
      const age = Math.min(1, (this.elapsed - this.terraces.get(i)!) / 900);
      for (let rib = -2; rib <= 2; rib++) {
        const x = terrace.x + rib * 13;
        g.lineStyle(2, 0xffdf9f, 0.85).lineBetween(x - 4, terrace.floor - 4, x + 3, terrace.floor - 9);
        if (age < 1) g.fillStyle(0xdcb57b, 1 - age)
          .fillCircle(x + rib * age * 10, terrace.floor - 10 - Math.sin(age * Math.PI) * 28, 2);
      }
    }
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.art.destroy();
    this.front.destroy();
  }
}
