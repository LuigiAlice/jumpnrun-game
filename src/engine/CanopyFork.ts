import type Phaser from 'phaser';

// Upper fork in the forest route. The supporting ledge ends at x1450.
// The grass ledge at x1530 is the first landing across the opening.
const BRANCH = { start: 1030, end: 1450, top: 430 };
const LANDING = { x: 1548, y: 480 };
const LEAVES = [0x2b7954, 0x479658, 0x6cb461, 0x9acd66];

export class CanopyFork {
  private readonly art: Phaser.GameObjects.Graphics;
  private bent = 0;
  private opening = 0;

  constructor(scene: Phaser.Scene, private readonly player: Phaser.Physics.Arcade.Sprite) {
    this.art = scene.add.graphics().setDepth(6);
    this.draw();
  }

  update(delta: number): void {
    const body = this.player.body;
    const onBranch = !!body?.enable && (body.blocked.down || body.touching.down) &&
      body.center.x >= BRANCH.start && body.center.x <= BRANCH.end &&
      Math.abs(body.bottom - BRANCH.top) < 3;
    const elapsed = Math.max(0, delta);
    const bent = approach(this.bent, onBranch ? 1 : 0, elapsed, 65);
    // Keep the opening visible across the jump and any return to the fork.
    const opening = onBranch || this.opening > 0
      ? approach(this.opening, 1, elapsed, 100)
      : 0;
    if (bent === this.bent && opening === this.opening) return;
    this.bent = bent;
    this.opening = opening;
    this.draw();
  }

  private draw(): void {
    const g = this.art.clear();
    const tipY = BRANCH.top + 9 + 11 * this.bent;
    g.lineStyle(13, 0x744d38).beginPath().moveTo(1176, BRANCH.top + 13)
      .lineTo(1280, BRANCH.top + 9).lineTo(1370, BRANCH.top + 7)
      .lineTo(1418, (tipY + BRANCH.top + 7) / 2).lineTo(1453, tipY).strokePath();
    g.fillStyle(0xb98251).fillEllipse(1448, tipY - 2, 19, 7);
    for (let i = 0; i < 4; i++) {
      g.fillStyle(LEAVES[i]).fillEllipse(1438 + i * 6, tipY + 4 + i * 3, 22, 8);
    }

    // Two curtains fold away from the view of the next ledge. Their lower
    // edge stays above the walkable gap even before the player reaches it.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        const row = i % 4;
        const x = 1498 + side * (13 + row * 9 + 57 * this.opening);
        const y = 274 + row * 31 - 56 * this.opening + (i >= 4 ? 19 : 0);
        g.fillStyle(LEAVES[i % LEAVES.length]).fillEllipse(x, y, 59 - row * 6, 30);
        g.fillStyle(0xb4de83, 0.68).fillEllipse(x - 6, y - 4, 24 - row * 2, 4);
      }
    }

    if (this.opening > 0.08) {
      for (let i = 0; i < 5; i++) {
        const t = i / 4;
        const x = 1459 + (LANDING.x - 1459) * t;
        const y = BRANCH.top - 19 + (LANDING.y - BRANCH.top) * t - 28 * Math.sin(Math.PI * t);
        g.fillStyle(0xffed9a, this.opening * (0.55 + t * 0.35)).fillCircle(x, y, 2.5 + 1.5 * t);
      }
    }
  }

  destroy(): void { this.art.destroy(); }
}

function approach(from: number, to: number, delta: number, timeConstant: number): number {
  const value = to + (from - to) * Math.exp(-delta / timeConstant);
  return Math.abs(value - to) < 0.002 ? to : value;
}
