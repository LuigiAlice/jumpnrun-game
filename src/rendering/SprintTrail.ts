import type Phaser from 'phaser';

/** A small, non-colliding trail that makes active sprinting visible. */
export class SprintTrail {
  private readonly graphics: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, player: Phaser.GameObjects.Sprite) {
    this.graphics = scene.add.graphics().setDepth(player.depth - 1).setVisible(false);
  }

  update(player: Phaser.GameObjects.Sprite, velocityX: number, active: boolean, time: number): void {
    if (!active || Math.abs(velocityX) < 310) {
      this.hide();
      return;
    }
    const g = this.graphics.clear().setVisible(true);
    const direction = Math.sign(velocityX);
    const phase = (time / 180) % 1;
    for (let i = 0; i < 3; i++) {
      const progress = (phase + i / 3) % 1;
      const x = player.x - direction * (player.displayWidth / 2 + 3 + progress * 23);
      const y = player.y + (i - 1) * player.displayHeight * 0.22;
      const length = 7 + 7 * (1 - progress);
      g.fillStyle(0xffe6a3, 0.8 * (1 - progress))
        .fillTriangle(x, y - 1.5, x, y + 1.5, x - direction * length, y);
    }
  }

  hide(): void { this.graphics.setVisible(false); }

  destroy(): void { this.graphics.destroy(); }
}
