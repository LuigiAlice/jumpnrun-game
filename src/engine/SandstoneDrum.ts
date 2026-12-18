import type Phaser from 'phaser';
import { standsOnMovingPlatform } from './MoverSupport';

export const SANDSTONE_DRUM = {
  startX: 2870,
  endX: 3210,
  floor: 736,
  radius: 32,
  width: 36,
  durationMs: 2300,
  triggerLeft: 2680,
  triggerRight: 3200,
} as const;

/** Age is negative before the drum starts rolling. Rotation follows distance. */
export function sandstoneDrumPose(age: number) {
  const { startX, endX, floor, radius, durationMs } = SANDSTONE_DRUM;
  const t = Math.max(0, Math.min(1, age / durationMs));
  const travel = t * t * (3 - 2 * t);
  const x = startX + (endX - startX) * travel;
  return {
    x,
    top: floor - 2 * radius,
    angle: (x - startX) / radius,
    locked: age >= durationMs,
  };
}

/**
 * Optional one-way step in L69. Its whole path lies over the permanent floor.
 * The player may pass through it from below and jump off at any time.
 */
export class SandstoneDrum {
  private readonly art: Phaser.GameObjects.Graphics;
  private readonly zone: Phaser.GameObjects.Zone;
  private readonly body: Phaser.Physics.Arcade.StaticBody;
  private readonly collider: Phaser.Physics.Arcade.Collider;
  private age = -1;
  private riding = false;
  private destroyed = false;
  private visible = true;
  private drawnAge = -1;

  static create(
    scene: Phaser.Scene, levelId: number, player: Phaser.Physics.Arcade.Sprite,
    note: (step: number) => void = () => {},
  ): SandstoneDrum | undefined {
    if (levelId !== 69) return undefined;
    return new SandstoneDrum(scene, player, note);
  }

  private constructor(
    scene: Phaser.Scene,
    private readonly player: Phaser.Physics.Arcade.Sprite,
    private readonly note: (step: number) => void,
  ) {
    const pose = sandstoneDrumPose(this.age);
    this.art = scene.add.graphics().setDepth(-1);
    this.zone = scene.add.zone(pose.x, pose.top + 5, SANDSTONE_DRUM.width, 10);
    scene.physics.add.existing(this.zone, true);
    this.body = this.zone.body as Phaser.Physics.Arcade.StaticBody;
    this.body.checkCollision.down = this.body.checkCollision.left = this.body.checkCollision.right = false;
    this.collider = scene.physics.add.collider(player, this.zone);
    this.draw();
  }

  /** Advance only during active play, with the same delta as the other movers. */
  update(delta: number): void {
    const playerBody = this.player.body as Phaser.Physics.Arcade.Body | null;
    if (this.destroyed || !playerBody?.enable) return;
    const old = sandstoneDrumPose(this.age);
    const supported = standsOnMovingPlatform(playerBody, {
      left: old.x - SANDSTONE_DRUM.width / 2,
      right: old.x + SANDSTONE_DRUM.width / 2,
      top: old.top,
    }, playerBody.blocked.down || playerBody.touching.down, playerBody.velocity.y);

    if (this.age < 0) {
      const { x } = playerBody.center;
      if (x >= SANDSTONE_DRUM.triggerLeft && x <= SANDSTONE_DRUM.triggerRight &&
          playerBody.bottom >= 540 && playerBody.top <= SANDSTONE_DRUM.floor + 24) {
        this.age = 0;
        this.note(0);
      }
    } else {
      const before = this.age;
      this.age = Math.min(SANDSTONE_DRUM.durationMs + 700, this.age + Math.max(0, delta));
      if (before < SANDSTONE_DRUM.durationMs && this.age >= SANDSTONE_DRUM.durationMs) this.note(1);
    }

    if (supported && !this.riding) this.note(2);
    this.riding = supported;
    const pose = sandstoneDrumPose(this.age);
    const dx = pose.x - old.x;
    if (dx) {
      this.zone.setX(pose.x);
      this.body.updateFromGameObject();
      // Do not change velocity, including on the frame a jump starts.
      if (supported) this.player.setX(this.player.x + dx);
    }

    const visible = Math.abs(playerBody.center.x - pose.x) < 1100;
    if (visible !== this.visible) {
      this.art.setVisible(visible);
      this.visible = visible;
    }
    // Keep the command buffer while the drum is at rest or off screen.
    // On re-entry, rebuild once if its motion or dust advanced while hidden.
    if (visible && this.drawnAge !== this.age) this.draw();
  }

  private draw(): void {
    const g = this.art.clear();
    this.drawnAge = this.age;
    const { x, angle, locked } = sandstoneDrumPose(this.age);
    const { floor, radius, startX, endX, durationMs } = SANDSTONE_DRUM;
    const y = floor - radius;

    // Shallow sockets mark the beginning and the stop on the existing floor.
    for (const socket of [startX, endX]) {
      g.fillStyle(0x805a42, 0.6).fillEllipse(socket, floor - 2, 78, 8);
      g.lineStyle(2, 0xd5a66f).strokeEllipse(socket, floor - 3, 74, 6);
    }
    g.fillStyle(0x664a39).fillCircle(x, y, radius);
    g.fillStyle(0xb98355).fillCircle(x, y - 1, radius - 3);
    g.lineStyle(3, 0xe7b77b).strokeCircle(x, y, radius - 5);
    g.fillStyle(0xcf9d67).fillCircle(x, y, radius - 10);
    g.lineStyle(2, 0x855b40).strokeCircle(x, y, radius - 11);

    // An asymmetric spiral makes the rotation legible even at a distance.
    let px = x, py = y;
    for (let i = 1; i <= 36; i++) {
      const a = angle + i * Math.PI / 10;
      const r = 1 + i * 0.49;
      const nx = x + Math.cos(a) * r;
      const ny = y + Math.sin(a) * r;
      g.lineStyle(2, 0x805539).lineBetween(px, py, nx, ny);
      px = nx;
      py = ny;
    }
    g.fillStyle(0x684a39).fillCircle(x, y, 4);
    g.fillStyle(0xf1c98b).fillCircle(x - 1, y - 1, 2);

    // A flat highlight matches the narrow one-way surface at the crown.
    g.lineStyle(3, 0xf0c78a).lineBetween(x - 16, y - radius + 1, x + 16, y - radius + 1);
    if (locked && this.age < durationMs + 700) {
      const fade = 1 - (this.age - durationMs) / 700;
      for (let i = 0; i < 6; i++) {
        const side = i % 2 ? -1 : 1;
        const spread = (1 - fade) * (18 + i * 5);
        g.fillStyle(0xe4b77a, 0.7 * fade)
          .fillCircle(x + side * (26 + spread), floor - 4 - Math.sin(Math.PI * fade) * (5 + i), 2 + i % 2);
      }
    }
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    if (this.collider.world) this.collider.destroy();
    this.zone.destroy();
    this.art.destroy();
  }
}
