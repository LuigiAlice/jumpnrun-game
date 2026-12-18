import type Phaser from 'phaser';

export const LAGOON_BUOYS = [7840, 7990, 8390, 8540] as const;

/** The buoy tops follow the same water surface used by the physics world. */
export function buoyTop(waterTop: number): number {
  return Math.round(Math.min(780, waterTop) - 18);
}

export class RisingBuoys {
  private readonly art: Phaser.GameObjects.Graphics;
  private destroyed = false;
  private readonly buoys: {
    x: number;
    top: number;
    zone: Phaser.GameObjects.Zone;
    body: Phaser.Physics.Arcade.StaticBody;
    collider: Phaser.Physics.Arcade.Collider;
    landed: boolean;
  }[];

  constructor(scene: Phaser.Scene, private readonly player: Phaser.Physics.Arcade.Sprite,
    private readonly waterTop: () => number | undefined, private readonly note: (step: number) => void) {
    this.art = scene.add.graphics().setDepth(-1);
    const top = buoyTop(waterTop() ?? 900);
    this.buoys = LAGOON_BUOYS.map(x => {
      const zone = scene.add.zone(x, top + 5, 42, 10);
      scene.physics.add.existing(zone, true);
      const body = zone.body as Phaser.Physics.Arcade.StaticBody;
      body.checkCollision.down = body.checkCollision.left = body.checkCollision.right = false;
      const collider = scene.physics.add.collider(player, zone);
      return { x, top, zone, body, collider, landed: false };
    });
    this.draw();
  }

  update(): void {
    if (this.destroyed) return;
    const body = this.player.body as Phaser.Physics.Arcade.Body | null;
    if (!body?.enable) return;
    const top = buoyTop(this.waterTop() ?? 900);
    let redraw = false;
    for (const [i, buoy] of this.buoys.entries()) {
      if (buoy.top !== top) {
        buoy.top = top;
        buoy.zone.setY(top + 5);
        buoy.body.updateFromGameObject();
        redraw = true;
      }
      if (!buoy.landed && (body.blocked.down || body.touching.down) &&
          Math.abs(body.bottom - top) < 4 && body.right >= buoy.x - 21 && body.left <= buoy.x + 21) {
        buoy.landed = true;
        this.note(i);
        redraw = true;
      }
    }
    if (redraw) this.draw();
  }

  private draw(): void {
    const g = this.art.clear();
    for (const [i, { x, top, landed }] of this.buoys.entries()) {
      g.fillStyle(0x9b624c).fillRoundedRect(x - 24, top + 2, 48, 12, 5);
      g.fillStyle(i % 2 ? 0xf0bb69 : 0xe88c72).fillRoundedRect(x - 21, top, 42, 9, 4);
      g.fillStyle(0xffe6a9).fillRoundedRect(x - 14, top + 1, 28, 3, 2);
      g.lineStyle(3, 0x746052).lineBetween(x + 13, top + 3, x + 13, top - 15);
      g.fillStyle(landed ? 0x80cc9e : 0xf3b568)
        .fillTriangle(x + 13, top - 16, x + 24, top - 11, x + 13, top - 7);
      g.lineStyle(2, 0xa6e9db, 0.8).strokeEllipse(x, top + 15, 59, 7);
    }
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    for (const { zone, collider } of this.buoys) {
      if (collider.world) collider.destroy();
      zone.destroy();
    }
    this.buoys.length = 0;
    this.art.destroy();
  }
}
