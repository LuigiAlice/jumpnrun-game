import type Phaser from 'phaser';

export const MIRROR_BASIN = {
  water: { x: 2300, y: 1260, width: 140 },
  ledge: { x: 2330, top: 1158, width: 70 },
  niche: { x: 2540, top: 1120, width: 56 },
} as const;

export interface BasinSample {
  x: number;
  bottom: number;
  vx: number;
  grounded: boolean;
  delta: number;
}

export interface BasinState {
  still: number;
  revealed: boolean;
  found: boolean;
}

export const initialBasinState = (): BasinState => ({ still: 0, revealed: false, found: false });

/** The reflection opens when the player studies the water from its floor. */
export function advanceBasin(state: BasinState, player: BasinSample): BasinState {
  const { water, niche } = MIRROR_BASIN;
  const onWater = player.grounded && Math.abs(player.bottom - water.y) < 5 &&
    Math.abs(player.x - water.x) <= water.width / 2 && Math.abs(player.vx) < 25;
  const still = onWater ? Math.min(650, state.still + Math.max(0, player.delta)) : 0;
  const revealed = state.revealed || still >= 650;
  const found = state.found || (revealed && player.grounded &&
    Math.abs(player.bottom - niche.top) < 5 && Math.abs(player.x - niche.x) < niche.width / 2);
  return { still, revealed, found };
}

/** A reflection at the foot of the pyramid reveals a route to the burial niche. */
export class MirrorBasin {
  static create(scene: Phaser.Scene, player: Phaser.Physics.Arcade.Sprite, levelId: number,
    note: (step: number) => void = () => {}, reward: () => void = () => {}): MirrorBasin | undefined {
    if (levelId === 70) return new MirrorBasin(scene, player, note, reward);
  }

  private state = initialBasinState();
  private elapsed = 0;
  private opened = 0;
  private destroyed = false;
  private readonly art: Phaser.GameObjects.Graphics;
  private readonly ledge: Phaser.GameObjects.Zone;
  private readonly collider: Phaser.Physics.Arcade.Collider;

  private constructor(scene: Phaser.Scene, private readonly player: Phaser.Physics.Arcade.Sprite,
    private readonly note: (step: number) => void, private readonly reward: () => void) {
    this.art = scene.add.graphics().setDepth(2);
    const { x, top, width } = MIRROR_BASIN.ledge;
    this.ledge = scene.add.zone(x, top + 6, width, 12);
    scene.physics.add.existing(this.ledge, true);
    const body = this.ledge.body as Phaser.Physics.Arcade.StaticBody;
    body.checkCollision.left = body.checkCollision.right = body.checkCollision.down = false;
    body.enable = false;
    this.collider = scene.physics.add.collider(player, this.ledge);
  }

  update(delta: number): void {
    const body = this.player.body as Phaser.Physics.Arcade.Body | null;
    if (this.destroyed || !body?.enable) return;
    const dt = Math.max(0, delta);
    this.elapsed += dt;
    const previous = this.state;
    this.state = advanceBasin(previous, {
      x: body.center.x, bottom: body.bottom, vx: body.velocity.x,
      grounded: body.blocked.down || body.touching.down, delta: dt,
    });
    if (!previous.revealed && this.state.revealed) this.note(1);
    if (!previous.found && this.state.found) { this.note(3); this.reward(); }
    this.opened = this.state.revealed ? Math.min(1, this.opened + dt / 450) : 0;
    (this.ledge.body as Phaser.Physics.Arcade.StaticBody).enable = this.opened === 1;
    const g = this.art.clear();
    const { water, ledge, niche } = MIRROR_BASIN;
    if (Math.abs(body.center.x - water.x) > 850) return;
    const wave = Math.sin(this.elapsed / 380) * 2;
    // The thin water line lies on the floor, with the arch reflected below it.
    g.fillStyle(0x578f9c, 0.8).fillEllipse(water.x, water.y + 2, water.width * 2, 13);
    g.fillStyle(0x9bd5d2, 0.8).fillEllipse(water.x, water.y, water.width * 2 - 12, 8);
    g.lineStyle(2, 0xe2f8dc, 0.85).lineBetween(water.x - 100, water.y - 2, water.x - 35 + wave, water.y - 2);
    for (let i = 0; i < 9; i++) {
      const px = water.x - 55 + i * 14;
      const py = water.y + 7 + Math.sin(i * 0.5 + this.elapsed / 600) * 2;
      g.lineStyle(2, 0xd5e9cd, 0.65).lineBetween(px, py, px + 8, py);
    }
    const progress = this.state.still / 650;
    if (progress > 0) {
      g.lineStyle(3, 0xffe6a4, 0.95)
        .lineBetween(water.x - 45, water.y - 9, water.x - 45 + 90 * progress, water.y - 9);
    }
    // A mirrored arch appears in the water before the path unfolds.
    const glow = this.state.revealed ? 0.95 : 0.45;
    g.lineStyle(2, 0xffdfa0, glow).strokeEllipse(water.x + 22 + wave, water.y + 7, 42, 9);
    if (this.opened > 0) {
      const y = water.y + (ledge.top - water.y) * this.opened;
      g.fillStyle(0x8e765a).fillRoundedRect(ledge.x - ledge.width / 2, y + 3, ledge.width, 9, 3)
        .fillStyle(0xe4c99b).fillRoundedRect(ledge.x - ledge.width / 2, y, ledge.width, 5, 2);
      const x = niche.x, bottom = niche.top;
      g.fillStyle(0x66556a, 0.9).fillRoundedRect(x - 20, bottom - 46, 40, 46, 14)
        .lineStyle(3, 0xe7bd7d, 0.9).strokeRoundedRect(x - 20, bottom - 46, 40, 46, 14);
      if (!this.state.found) {
        g.fillStyle(0xffdf8d, 0.95).fillTriangle(x, bottom - 32 + wave, x - 5, bottom - 23, x + 5, bottom - 23)
          .fillTriangle(x, bottom - 15, x - 5, bottom - 23, x + 5, bottom - 23);
      } else {
        g.fillStyle(0xffe6a4, 0.75).fillRoundedRect(x - 12, bottom - 37, 24, 35, 9);
      }
    }
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    if (this.collider.world) this.collider.destroy();
    this.ledge.destroy();
    this.art.destroy();
  }
}
