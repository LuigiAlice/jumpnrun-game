import type Phaser from 'phaser';
import type { LevelData } from '../data/levels';
import { PEARL_DIVE_PATH, PEARL_RED_COINS, PEARL_RING } from '../data/levels/pearlDiveRoute';

type Player = Phaser.Physics.Arcade.Sprite;
type Point = { x: number; y: number };
type Phase = 'waiting' | 'following' | 'ring' | 'complete';

const segments = PEARL_DIVE_PATH.slice(1).map((end, i) => {
  const start = PEARL_DIVE_PATH[i];
  return { start, end, length: Math.hypot(end.x - start.x, end.y - start.y) };
});
export const PEARL_DIVE_LENGTH = segments.reduce((sum, segment) => sum + segment.length, 0);
export const PEARL_SPEED = 145;

/** Distance is measured along the path, so turns do not change the swimming pace. */
export function pearlPositionAt(distance: number, elapsed: number, out: Point = { x: 0, y: 0 }): Point {
  let remaining = Math.max(0, Math.min(PEARL_DIVE_LENGTH, distance));
  for (let i = 0; i < segments.length; i++) {
    const { start, end, length } = segments[i];
    if (remaining <= length) {
      const t = remaining / length;
      out.x = start.x + (end.x - start.x) * t;
      out.y = start.y + (end.y - start.y) * t + 2 * Math.sin(elapsed / 240);
      return out;
    }
    remaining -= length;
  }
  const end = PEARL_DIVE_PATH[PEARL_DIVE_PATH.length - 1];
  out.x = end.x;
  out.y = end.y + 2 * Math.sin(elapsed / 240);
  return out;
}

/** The pearl responds to a diver under the pier, then reveals six real coin pickups. */
export class PearlDiveRoute {
  private readonly pearl: Phaser.GameObjects.Graphics;
  private readonly trail: Phaser.GameObjects.Graphics;
  private readonly shell: Phaser.GameObjects.Graphics;
  private readonly ring: Phaser.GameObjects.Graphics;
  private readonly coins: Phaser.Physics.Arcade.StaticGroup;
  private readonly overlap: Phaser.Physics.Arcade.Collider;
  private phaseValue: Phase = 'waiting';
  private distance = 0;
  private elapsed = 0;
  private collected = 0;
  private destroyed = false;
  private trailVisible = false;
  private readonly point: Point = { x: 0, y: 0 };

  static create(scene: Phaser.Scene, player: Player, level: LevelData,
    note: (step: number) => void = () => {}, coin: (x: number, y: number) => void = () => {}) {
    if (level.id !== 43) return undefined;
    return new PearlDiveRoute(scene, player, note, coin);
  }

  private constructor(private readonly scene: Phaser.Scene, private readonly player: Player,
    private readonly note: (step: number) => void, private readonly onCoin: (x: number, y: number) => void) {
    this.shell = scene.add.graphics().setDepth(-5);
    this.trail = scene.add.graphics().setDepth(-4);
    this.ring = scene.add.graphics().setDepth(-3);
    this.pearl = scene.add.graphics().setDepth(4);
    this.pearl.fillStyle(0x6bbbc7, 0.3).fillCircle(0, 0, 15)
      .fillStyle(0x6399b7).fillCircle(0, 0, 9)
      .fillStyle(0xd9f4ed).fillCircle(-1, -2, 8)
      .fillStyle(0xffffff).fillEllipse(-4, -5, 6, 4);
    this.coins = scene.physics.add.staticGroup();
    for (const point of PEARL_RED_COINS) {
      const sprite = this.coins.create(point.x, point.y, 'red_coin') as Player;
      sprite.setActive(false).setVisible(false);
      sprite.body!.enable = false;
    }
    this.overlap = scene.physics.add.overlap(player, this.coins, (_player, object) => this.collect(object as Player));
    this.drawShell(false);
    this.drawRing();
    this.placePearl();
    scene.events.once('shutdown', this.destroy, this);
  }

  get phase(): Phase { return this.phaseValue; }

  update(delta: number): void {
    const body = this.player.body as Phaser.Physics.Arcade.Body | null;
    if (this.destroyed || !body?.enable) return;
    const dt = Math.max(0, delta);
    this.elapsed += dt;
    const { x, y } = body.center;
    if (this.phaseValue === 'waiting' && x >= 1500 && x <= 1625 && y >= 560 && y <= 635 &&
        Math.hypot(x - PEARL_DIVE_PATH[0].x, y - PEARL_DIVE_PATH[0].y) <= 90) {
      this.phaseValue = 'following';
      this.drawShell(true);
      this.note(0);
    }
    if (this.phaseValue === 'following') {
      const pearl = pearlPositionAt(this.distance, this.elapsed, this.point);
      if ((x - pearl.x) ** 2 + (y - pearl.y) ** 2 <= 220 ** 2) {
        this.distance = Math.min(PEARL_DIVE_LENGTH, this.distance + PEARL_SPEED * dt / 1000);
      }
      if (this.distance >= PEARL_DIVE_LENGTH) {
        this.phaseValue = 'ring';
        for (const coin of this.coins.getChildren() as Player[]) {
          coin.setActive(true).setVisible(true);
          coin.body!.enable = true;
        }
        this.drawRing();
        this.note(2);
      }
    }
    this.placePearl();
    if (this.phaseValue === 'following') {
      this.trail.clear();
      this.trailVisible = true;
      for (let i = 1; i <= 4; i++) {
        const p = pearlPositionAt(Math.max(0, this.distance - i * 13), this.elapsed, this.point);
        this.trail.lineStyle(2, 0xc3f5ef, 0.6 - i * 0.1).strokeCircle(p.x, p.y, 3 + i);
      }
    } else if (this.trailVisible) {
      this.trail.clear();
      this.trailVisible = false;
    }
  }

  private placePearl(): void {
    const p = pearlPositionAt(this.distance, this.elapsed, this.point);
    this.pearl.setPosition(p.x, p.y);
  }

  private collect(coin: Player): void {
    if (this.destroyed || this.phaseValue !== 'ring' || !coin.active || !coin.body?.enable) return;
    coin.body.enable = false;
    coin.setActive(false).setVisible(false);
    this.collected++;
    this.onCoin(coin.x, coin.y);
    if (this.collected === PEARL_RED_COINS.length) {
      this.phaseValue = 'complete';
      this.drawRing();
      this.note(3);
    }
  }

  private drawShell(closed: boolean): void {
    const g = this.shell.clear();
    g.fillStyle(0x774c6a).fillEllipse(1545, 622, 49, 17)
      .fillStyle(0xf1a692).fillEllipse(1545, closed ? 614 : 609, 46, closed ? 17 : 13);
    for (let i = -2; i <= 2; i++) {
      g.lineStyle(2, 0xffd5a5, 0.85).lineBetween(1545, 620, 1545 + i * 8, closed ? 609 : 605);
    }
  }

  private drawRing(): void {
    const g = this.ring.clear();
    const lit = this.phaseValue === 'ring' || this.phaseValue === 'complete';
    g.lineStyle(3, this.phaseValue === 'complete' ? 0xf6d88c : 0xe75d64, lit ? 0.8 : 0.25)
      .strokeEllipse(PEARL_RING.x, PEARL_RING.y, PEARL_RING.radiusX * 2, PEARL_RING.radiusY * 2);
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.scene.events.off('shutdown', this.destroy, this);
    if (this.overlap.world) this.overlap.destroy();
    this.coins.destroy(true);
    this.pearl.destroy();
    this.trail.destroy();
    this.shell.destroy();
    this.ring.destroy();
  }
}
