import type Phaser from 'phaser';
import type { EnemyType, LevelData, Platform } from '../data/levels';

type Graphics = Phaser.GameObjects.Graphics;
type Player = Phaser.Physics.Arcade.Sprite;
type Enemies = Phaser.Physics.Arcade.Group;

const PENNANTS = [
  { x: 1050, y: 610 }, { x: 1450, y: 570 }, { x: 1780, y: 500 },
  { x: 2070, y: 432 }, { x: 2250, y: 380 },
] as const;
const LAMPS = [
  { x: 1860, y: 1080 }, { x: 2280, y: 1080 }, { x: 2720, y: 1080 },
  { x: 3120, y: 960 },
] as const;
const COURTS = [
  { x: 1320, y: 920 }, { x: 2270, y: 1180 },
  { x: 3250, y: 820 }, { x: 3400, y: 450 },
] as const;
const BANNERS = [
  { x: 2875, y: 720 }, { x: 5800, y: 720 }, { x: 9100, y: 660 },
  { x: 12350, y: 680 }, { x: 14500, y: 520 },
] as const;

/** The bell is behind the tower balconies. Its tip indicates the next side. */
export function towerBellPose(elapsed: number) {
  const angle = Math.sin(elapsed / 310) * 0.9;
  return { angle, x: 14300 + Math.sin(angle) * 240, y: 130 + Math.cos(angle) * 240 };
}

/** A foot must actually land on a balcony before it rings. */
export function towerBalcony(platforms: readonly Platform[], x: number, feet: number) {
  return platforms.findIndex(p => x >= p.x - p.w / 2 && x <= p.x + p.w / 2 &&
    Math.abs(feet - (p.y - p.h / 2)) < 4);
}

export class LateDirection15 {
  private readonly art: Graphics;
  private elapsed = 0;
  private started = -1;
  private readonly seen = new Set<number>();
  private readonly balconies: Platform[];
  private lastBalcony = -1;
  private lastRing = 0;
  private responded = false;
  private destroyed = false;

  get hasResponded(): boolean { return this.responded; }

  static create(scene: Phaser.Scene, level: LevelData, player: Player, enemies: Enemies,
    note: (step: number) => void = () => {}, coins: () => number = () => 0) {
    if (level.id < 85 || level.id > 89) return undefined;
    return new LateDirection15(scene, level, player, enemies, note, coins);
  }

  private constructor(scene: Phaser.Scene, private readonly level: LevelData, private readonly player: Player,
    private readonly enemies: Enemies, private readonly note: (step: number) => void,
    private readonly coins: () => number) {
    this.art = scene.add.graphics().setDepth(-12);
    this.balconies = level.id !== 88 ? [] : level.platforms.filter(p =>
      p.type === 'platform_medium' && p.x >= 14100 && p.x <= 14500 && p.w <= 220 &&
      p.y - p.h / 2 >= 170 && p.y - p.h / 2 <= 710
    ).sort((a, b) => b.y - a.y);
  }

  update(delta: number) {
    const body = this.player.body;
    if (this.destroyed || !body?.enable) return;
    this.elapsed += Math.max(0, delta);
    this.lastRing = Math.max(0, this.lastRing - Math.max(0, delta));
    this.art.clear();
    switch (this.level.id) {
      case 85: this.pennants(); break;
      case 86: this.moat(); break;
      case 87: this.courts(); break;
      case 88: this.tower(); break;
      case 89: this.banners(); break;
    }
  }

  private once(index: number, tone: number) {
    if (this.seen.has(index)) return;
    this.seen.add(index);
    this.responded = true;
    this.note(tone);
  }

  private pennants() {
    const x = this.player.x;
    if (this.started < 0 && x >= 1060) this.started = this.elapsed;
    if (x < 350 || x > 2950) return;
    const age = this.started < 0 ? 0 : this.elapsed - this.started;
    for (let i = 1; i < PENNANTS.length; i++) {
      const a = PENNANTS[i - 1], b = PENNANTS[i];
      const stretch = Math.max(0, Math.min(1, (age - (i - 1) * 260) / 260));
      const endX = a.x + (b.x - a.x) * stretch;
      const endY = a.y + (b.y - a.y) * stretch;
      this.art.lineStyle(3, 0x9b775e).lineBetween(a.x, a.y, endX, endY);
      if (stretch === 1) this.once(i, i % 4);
      for (let j = 1; j <= 3 && j / 3 <= stretch; j++) {
        const t = j / 3;
        const fx = a.x + (b.x - a.x) * t;
        const fy = a.y + (b.y - a.y) * t;
        const sway = Math.sin(this.elapsed / 270 + i + j) * 4;
        this.art.fillStyle((i + j) % 2 ? 0xc65365 : 0xe9b45e)
          .fillTriangle(fx - 12, fy, fx + 12, fy + 2, fx + sway, fy + 28);
        this.art.lineStyle(2, 0xffe6a5).lineBetween(fx - 7, fy + 4, fx + sway, fy + 17);
      }
    }
  }

  private moat() {
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const low = body.bottom > 820 && this.player.x >= 1450 && this.player.x <= 3500;
    if (low && (body.blocked.down || body.touching.down)) this.once(0, 1);
    for (const [i, lamp] of LAMPS.entries()) {
      if (Math.abs(this.player.x - lamp.x) > 720) continue;
      const near = low && Math.abs(this.player.x - lamp.x) < 280;
      if (near) this.once(i + 1, (i + 1) % 4);
      this.art.lineStyle(4, 0x685363).lineBetween(lamp.x, lamp.y - 17, lamp.x, lamp.y - 94);
      this.art.fillStyle(0x715365).fillRoundedRect(lamp.x - 12, lamp.y - 109, 24, 28, 5);
      this.art.fillStyle(0xffcb76, near ? 0.9 : 0.48).fillRoundedRect(lamp.x - 8, lamp.y - 104, 16, 18, 4);
      this.art.fillStyle(0xffcc79, near ? 0.2 : 0.09).fillEllipse(lamp.x, lamp.y - 94, 70, 57);
      this.art.fillStyle(0xffcc79, 0.22).fillEllipse(lamp.x, lamp.y - 3, 56, 7);
    }
  }

  private courts() {
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    for (const [i, court] of COURTS.entries()) {
      if (Math.abs(this.player.x - court.x) > 760) continue;
      if ((body.blocked.down || body.touching.down) && Math.abs(body.bottom - court.y) < 4 &&
          Math.abs(body.center.x - court.x) < 115) this.once(i, i % 4);
      const lit = this.seen.has(i);
      this.art.fillStyle(0x5e4d60).fillRoundedRect(court.x - 17, court.y - 78, 34, 41, 12);
      this.art.fillStyle(0xffd184, lit ? 0.95 : 0.4).fillRoundedRect(court.x - 12, court.y - 73, 24, 31, 9);
      if (lit) this.art.fillStyle(0xffcb79, 0.18)
        .fillTriangle(court.x - 10, court.y - 43, court.x + 12, court.y - 43, court.x + 90, court.y - 3);
    }
  }

  private tower() {
    if (Math.abs(this.player.x - 14300) > 720) return;
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    if (body.blocked.down || body.touching.down) {
      const index = towerBalcony(this.balconies, body.center.x, body.bottom);
      if (index >= 0 && index !== this.lastBalcony) {
        this.responded = true;
        this.lastBalcony = index;
        this.lastRing = 360;
        this.note(index % 4);
      }
    } else this.lastBalcony = -1;
    const bell = towerBellPose(this.elapsed);
    this.art.lineStyle(5, 0x846779).lineBetween(14300, 130, bell.x, bell.y);
    this.art.fillStyle(0x765367).fillCircle(14300, 130, 9);
    this.art.fillStyle(0xc28b5e).fillEllipse(bell.x, bell.y, 37, 45);
    this.art.fillStyle(0xf1bc72).fillEllipse(bell.x, bell.y + 13, 51, 15);
    this.art.fillStyle(0x98624d).fillCircle(bell.x, bell.y + 22, 6);
    if (this.lastRing > 0) this.art.lineStyle(3, 0xffd487, this.lastRing / 360)
      .strokeCircle(bell.x, bell.y + 9, 15 + (360 - this.lastRing) * 0.13);
    const next = this.balconies[this.lastBalcony + 1];
    if (next) this.art.lineStyle(3, 0xffd587, 0.65)
      .lineBetween(next.x - next.w / 2 + 5, next.y - next.h / 2 + 3,
        next.x + next.w / 2 - 5, next.y - next.h / 2 + 3);
  }

  private banners() {
    const x = this.player.x;
    const enemies = this.enemies.getChildren() as Player[];
    for (const [i, banner] of BANNERS.entries()) {
      if (Math.abs(x - banner.x) > 730) continue;
      const end = BANNERS[i + 1]?.x ?? this.level.goal.x + 500;
      let living: Player | undefined;
      for (const enemy of enemies) {
        if (enemy.active && enemy.x >= banner.x && enemy.x < end && (!living || enemy.x < living.x)) living = enemy;
      }
      if (x >= banner.x - 35 && x <= banner.x + 180) this.once(i, i % 4);
      this.art.lineStyle(5, 0x75536a).lineBetween(banner.x, banner.y - 105, banner.x, banner.y - 7);
      this.art.fillStyle(0xe9b56b).fillCircle(banner.x, banner.y - 108, 6);
      const sway = Math.sin(this.elapsed / 390 + i) * 4;
      this.art.fillStyle(living ? 0x923f59 : 0x528874)
        .fillTriangle(banner.x + 2, banner.y - 100, banner.x + 48 + sway, banner.y - 96, banner.x + 5, banner.y - 48);
      this.art.fillStyle(0xe9b56b).fillCircle(banner.x + 20, banner.y - 82, 10);
      this.emblem(banner.x + 20, banner.y - 82, living?.getData('type') as EnemyType | undefined);
    }
    const goal = this.level.goal;
    if (Math.abs(x - goal.x) < 650) {
      const count = Math.max(0, Math.min(33, this.coins()));
      for (let i = 0; i < 33; i++) {
        const px = goal.x - 58 + i % 11 * 11;
        const py = goal.y - 154 + Math.floor(i / 11) * 11;
        this.art.fillStyle(i < count ? 0xffdb83 : 0x6e5365, 0.9).fillCircle(px, py, 3.8);
      }
    }
  }

  private emblem(x: number, y: number, type?: EnemyType) {
    if (!type) {
      this.art.lineStyle(2, 0x7d5060).lineBetween(x - 5, y, x + 5, y)
        .lineBetween(x, y - 5, x, y + 5);
    } else if (type === 'hedgehog' || type === 'crystal_beetle') {
      this.art.fillStyle(0x805266).fillTriangle(x - 7, y + 4, x - 4, y - 7, x, y + 4)
        .fillTriangle(x - 1, y + 4, x + 3, y - 8, x + 7, y + 4);
    } else if (type === 'boss') {
      this.art.fillStyle(0x805266).fillTriangle(x - 7, y - 5, x - 4, y + 5, x + 7, y + 5)
        .fillTriangle(x - 7, y - 5, x, y + 1, x + 7, y - 5);
    } else {
      this.art.fillStyle(0x805266).fillEllipse(x, y + 2, 14, 9)
        .fillStyle(0xf6d598).fillCircle(x - 3, y + 1, 2).fillCircle(x + 3, y + 1, 2);
    }
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.art.destroy();
  }
}
