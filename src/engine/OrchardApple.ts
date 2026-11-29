import type Phaser from 'phaser';

const hill = { x: 5140, y: 430 };
const meadow = { x: 5580, y: 480 };
const travelMs = 1550;

export function orchardApplePosition(elapsedMs: number) {
  const progress = Math.min(1, Math.max(0, elapsedMs / travelMs));
  const x = hill.x + progress * (meadow.x - hill.x);
  const slope = Math.min(1, Math.max(0, (x - 5340) / 100));
  const hop = 25 * Math.abs(Math.sin(progress * Math.PI * 3)) * (1 - progress);
  return { x, y: hill.y + slope * (meadow.y - hill.y) - 21 - hop };
}

/** The apple previews the safe landing past the crest of the second hill. */
export class OrchardApple {
  private readonly apple: Phaser.GameObjects.Graphics;
  private elapsed = 0;

  constructor(scene: Phaser.Scene, private readonly player: Phaser.Physics.Arcade.Sprite) {
    this.apple = scene.add.graphics().setDepth(-6).setPosition(hill.x, hill.y - 21);
    this.apple.fillStyle(0x873b51).fillCircle(0, 0, 20);
    this.apple.fillStyle(0xea5571).fillEllipse(-2, -1, 34, 34);
    this.apple.fillStyle(0xffabb0).fillEllipse(-8, -7, 11, 7);
    this.apple.fillStyle(0x744732).fillRect(0, -25, 3, 10);
    this.apple.fillStyle(0x75b972).fillEllipse(7, -23, 13, 6);
  }

  update(delta: number): void {
    if (this.elapsed >= travelMs) return;
    if (this.elapsed === 0 && (Math.abs(this.player.x - hill.x) > 225 || Math.abs(this.player.y - hill.y) > 245)) return;
    this.elapsed = Math.min(travelMs, this.elapsed + delta);
    const { x, y } = orchardApplePosition(this.elapsed);
    this.apple.setPosition(x, y).setRotation((x - hill.x) / 20);
  }

  destroy(): void {
    this.apple.destroy();
  }
}
