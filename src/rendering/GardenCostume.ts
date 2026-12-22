import type Phaser from 'phaser';
import { getGardenRewards } from '../progress/gardenRewards';

/** A cosmetic feather cap. The player's collision body stays unchanged. */
export class GardenCostume {
  static create(scene: Phaser.Scene, player: Phaser.Physics.Arcade.Sprite): GardenCostume | undefined {
    return getGardenRewards().featherEquipped ? new GardenCostume(scene, player) : undefined;
  }
  private readonly art: Phaser.GameObjects.Graphics;
  private constructor(scene: Phaser.Scene, private readonly player: Phaser.Physics.Arcade.Sprite) {
    this.art = scene.add.graphics().setDepth(player.depth + 1);
  }
  update(large: boolean, hidden: boolean): void {
    const g = this.art;
    g.clear().setVisible(!hidden && this.player.active);
    if (hidden || !this.player.active) return;
    const x = this.player.x, y = this.player.y + (large ? -23 : -12);
    const dir = this.player.flipX ? -1 : 1;
    g.fillStyle(0x563a55, 1).fillEllipse(x, y + 1, 23, 8);
    g.fillStyle(0x5ca783, 1).fillEllipse(x, y - 2, 20, 8);
    g.fillStyle(0xf4cb6c, 1).fillEllipse(x, y + 1, 23, 3);
    const bx = x - dir * 7;
    g.lineStyle(2, 0x614658).lineBetween(bx, y, bx - dir * 8, y - 13);
    g.fillStyle(0x9de0c1, 1).fillTriangle(bx, y - 2, bx - dir * 13, y - 16, bx - dir * 3, y - 13);
    g.fillStyle(0xe4f6b6, 1).fillTriangle(bx, y - 2, bx - dir * 13, y - 16, bx - dir * 10, y - 7);
    g.lineStyle(1, 0x487b68).lineBetween(bx, y - 2, bx - dir * 12, y - 15);
  }
  destroy(): void { this.art.destroy(); }
}
