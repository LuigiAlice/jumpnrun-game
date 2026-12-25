import type Phaser from 'phaser';

/** The second mushroom on the hill in 1-1. The ground route passes underneath it. */
export class HillJumpGuide {
  private attempts = 0;
  private airborne = false;
  private finished = false;
  private elapsed = 0;
  private hint?: Phaser.GameObjects.Text;
  private readonly halo: Phaser.GameObjects.Graphics;

  static create(scene: Phaser.Scene, coins: Phaser.Physics.Arcade.StaticGroup) {
    const target = coins.getChildren().find(item => {
      const { x, y } = item as Phaser.GameObjects.Sprite;
      return x > 850 && x < 880 && y > 350 && y < 390;
    }) as Phaser.GameObjects.Sprite | undefined;
    return target && new HillJumpGuide(scene, target);
  }

  private constructor(private scene: Phaser.Scene, private target: Phaser.GameObjects.Sprite) {
    this.halo = scene.add.graphics().setPosition(target.x, target.y).setDepth(target.depth + 1);
    this.halo.lineStyle(3, 0xfff6b8).strokeCircle(0, 0, 22)
      .fillStyle(0xfff6b8).fillCircle(-20, -14, 4).fillCircle(16, 18, 3);
  }

  update(x: number, feet: number, grounded: boolean, jumped: boolean, delta: number) {
    if (this.finished) return;
    if (!this.target.active || x > 1040 || (feet <= 390 && (this.airborne || (grounded && x >= 680)))) {
      this.destroy();
      return;
    }
    this.elapsed += delta;
    this.halo.setAlpha(0.8 + 0.2 * Math.sin(this.elapsed / 240));
    if (this.hint && this.elapsed >= 4000) {
      this.destroy();
      return;
    }
    // Count a launch only once, on landing. A buffered jump may start on that same frame.
    const near = x >= 600 && x <= 1000;
    if (grounded && this.airborne) {
      this.airborne = false;
      if (near && ++this.attempts === 2) {
        this.elapsed = 0;
        this.hint = this.scene.add.text(600, 135, 'Für den hohen Sprung gedrückt halten', {
          fontFamily: 'Fredoka, Trebuchet MS, sans-serif', fontSize: '23px', resolution: 2,
          color: '#264c50', backgroundColor: '#fff4dc', padding: { x: 16, y: 8 },
        }).setScrollFactor(0).setOrigin(0.5, 0).setDepth(1001);
      }
    }
    if (jumped && near) this.airborne = true;
  }

  destroy() {
    if (this.finished) return;
    this.finished = true;
    this.halo.destroy();
    this.hint?.destroy();
  }
}
