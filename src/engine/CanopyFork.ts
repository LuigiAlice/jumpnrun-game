import type Phaser from 'phaser';

// Upper fork in the forest route. The supporting ledge ends at x1450.
// The green one-way ledge at x1530 is the first landing across the opening.
const BRANCH = { start: 1030, end: 1450, top: 430 };
const LANDING = { x: 1548, y: 480 };
const LEAVES = [0x2b7954, 0x479658, 0x6cb461, 0x9acd66];

export class CanopyFork {
  private readonly trunk: Phaser.GameObjects.Graphics;
  private readonly art: Phaser.GameObjects.Graphics;
  private grounded = false;
  private replyMs = 0;
  private bent = 0;
  private opening = 0;

  constructor(
    scene: Phaser.Scene,
    private readonly player: Phaser.Physics.Arcade.Sprite,
    private readonly note?: (step: number) => void,
  ) {
    // The trunk sits behind the player and the collidable branch edges.
    this.trunk = scene.add.graphics().setDepth(-10);
    this.drawTrunk(this.trunk);
    this.art = scene.add.graphics().setDepth(6);
    this.draw();
  }

  update(delta: number): void {
    const body = this.player.body;
    const grounded = !!body?.enable && (body.blocked.down || body.touching.down);
    const onBranch = grounded &&
      body.center.x >= BRANCH.start && body.center.x <= BRANCH.end &&
      Math.abs(body.bottom - BRANCH.top) < 3;
    const elapsed = Math.max(0, delta);
    if (this.replyMs > 0) {
      this.replyMs = Math.max(0, this.replyMs - elapsed);
      if (this.replyMs === 0) this.note?.(0);
    }
    if (grounded && !this.grounded && body.bottom >= 600 &&
        body.center.x >= 1050 && body.center.x <= 1830) {
      this.note?.(1);
      this.replyMs = 115;
    }
    this.grounded = grounded;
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

  private drawTrunk(g: Phaser.GameObjects.Graphics): void {
    // A diagonal trunk ties the lower stair to the permeable crown.
    for (const [width, color] of [[114, 0x684433], [93, 0x956346], [47, 0xae8054]]) {
      g.lineStyle(width, color).beginPath().moveTo(1447, 890)
        .lineTo(1540, 728).lineTo(1720, 612).lineTo(1767, 511).strokePath();
    }
    for (let i = 0; i < 6; i++) {
      g.fillStyle(LEAVES[i % 4]).fillEllipse(1570 + i * 58, 510 - i % 2 * 4, 79, 29);
      g.fillStyle(0xffed9a, 0.6).fillEllipse(1580 + i * 58, 509 - i % 2 * 4, 21, 5);
    }
    // A red-capped woodpecker clings to the hollow between the steps.
    g.fillStyle(0x50322c).fillEllipse(1610, 675, 43, 62);
    g.fillStyle(0x233d47).fillEllipse(1583, 680, 27, 38);
    g.fillStyle(0xffedc1).fillEllipse(1589, 680, 14, 29);
    g.fillStyle(0xd99135).fillEllipse(1598, 663, 23, 5);
    g.fillStyle(0x233d47).fillEllipse(1582, 661, 28, 26);
    g.fillStyle(0xffedc1).fillEllipse(1586, 662, 19, 17);
    g.fillStyle(0x233d47).fillEllipse(1589, 660, 5, 6);
    g.fillStyle(0xe65342).fillEllipse(1579, 651, 27, 11);

    // A woven nest on the shelf opposite the first step.
    g.fillStyle(0x754133).fillEllipse(1300, 638, 76, 26);
    g.fillStyle(0xe4aa5f).fillEllipse(1300, 630, 81, 15);
    g.fillStyle(0x603828).fillEllipse(1300, 629, 62, 10);
    for (let i = 0; i < 5; i++) {
      g.fillStyle(0xc28543).fillEllipse(1275 + i * 12, 639 + i % 2 * 3, 21, 4);
    }
  }

  private draw(): void {
    const g = this.art.clear();
    this.drawRouteHints(g);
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

  }

  private drawRouteHints(g: Phaser.GameObjects.Graphics): void {
    // Both choices are visible from the fork: leaf marks follow the low passage,
    // while the warm dotted arc ends on the first crown landing.
    const lower = [
      { x: 1080, y: 741 }, { x: 1140, y: 741 }, { x: 1205, y: 787 },
      { x: 1270, y: 787 }, { x: 1335, y: 787 },
    ];
    for (const [i, point] of lower.entries()) {
      g.fillStyle(i % 2 ? 0xb9d97a : 0xe2d58a, 0.72)
        .fillEllipse(point.x, point.y, 17, 7);
    }
    g.fillStyle(0xffdf91, 0.36).fillEllipse(LANDING.x, LANDING.y - 5, 88, 12);
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      const x = 1450 + (LANDING.x - 1450) * t;
      const y = BRANCH.top - 10 + (LANDING.y - BRANCH.top) * t - (18 + 10 * this.opening) * Math.sin(Math.PI * t);
      g.fillStyle(0xffed9a, 0.7 + 0.26 * this.opening).fillCircle(x, y, 3 + t);
    }
  }

  destroy(): void {
    this.trunk.destroy();
    this.art.destroy();
  }
}

function approach(from: number, to: number, delta: number, timeConstant: number): number {
  const value = to + (from - to) * Math.exp(-delta / timeConstant);
  return Math.abs(value - to) < 0.002 ? to : value;
}
