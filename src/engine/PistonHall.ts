import type Phaser from 'phaser';

export const PISTON_STAMP = { x: 1280, y: 820, width: 96 };
export const PISTONS = [
  { x: 1370, top: 712, width: 116 },
  { x: 1550, top: 605, width: 108 },
  { x: 1495, top: 506, width: 88 },
] as const;
const BEAT_MS = 540;
const PERIOD_MS = 3240;
const STROKE = 34;
const WARNING_MS = 120;
const IMPACT_MS = 245;
const RETRACT_MS = 500;

/** The onset, cap motion and lamp share a clock. First rise is staggered across the hall. */
export function pistonState(elapsed: number, index: number) {
  const age = elapsed - index * BEAT_MS;
  const beat = Math.floor(age / PERIOD_MS);
  if (age < 0) return { lift: 0, lit: false, extended: false, beat };
  const phase = age % PERIOD_MS;
  const rise = Math.max(0, (phase - WARNING_MS) / (IMPACT_MS - WARNING_MS));
  const lift = Math.min(1, rise, (PERIOD_MS - phase) / RETRACT_MS);
  return { lift: STROKE * lift, lit: phase < 490, extended: lift === 1, beat };
}

/** A lift behind wired glass delivers the parcel to the upper floor on the third strike. */
function freightLift(scene: Phaser.Scene) {
  const x = 1660;
  const glass = scene.add.graphics().setPosition(x, 0).setDepth(-10);
  glass.fillStyle(0x23506a, 0.26).fillRoundedRect(-38, 290, 76, 456, 14)
    .lineStyle(5, 0x426078).strokeRoundedRect(-38, 290, 76, 456, 14)
    .lineStyle(2, 0xd5fbff, 0.2);
  for (let y = 302; y <= 720; y += 24) {
    glass.lineBetween(-34, y, 34, y + 18).lineBetween(-34, y + 18, 34, y);
  }
  glass.fillStyle(0xe4fdff, 0.3).fillRoundedRect(-32, 305, 5, 425, 2);

  const parcel = scene.add.graphics().setPosition(x, 710).setDepth(-11);
  parcel.fillStyle(0x7d2c40).fillRoundedRect(-25, -19, 50, 40, 6)
    .fillStyle(0xf64e41).fillRoundedRect(-23, -17, 46, 34, 5)
    .fillStyle(0xff8670).fillRoundedRect(-23, -17, 46, 9, 4)
    .fillStyle(0xffdc92).fillRect(-4, -17, 8, 34).fillRect(8, 2, 11, 8);

  return {
    update(elapsed: number) {
      const phase = elapsed % PERIOD_MS;
      const progress = phase >= 2500 ? 0 : Math.min(1, phase / (2 * BEAT_MS + IMPACT_MS));
      parcel.setY(710 - 380 * progress);
      // Conceal the return trip, then reveal a fresh parcel before the next cycle.
      parcel.setAlpha(Math.min(1, Math.max(0, Math.abs(phase - 2500) - 200) / 300));
    },
    destroy() {
      parcel.destroy();
      glass.destroy();
    },
  };
}

/** Three one-way piston caps connect the maintenance gallery to the exit floor. */
export class PistonHall {
  private elapsed = -1;
  private readonly freight;
  private readonly plate: Phaser.GameObjects.Rectangle;
  private readonly pistons;

  constructor(
    scene: Phaser.Scene,
    private readonly player: Phaser.Physics.Arcade.Sprite,
    private readonly note: (index: number) => void,
  ) {
    this.freight = freightLift(scene);
    this.plate = scene.add.rectangle(PISTON_STAMP.x, PISTON_STAMP.y - 3, PISTON_STAMP.width, 8, 0xf3b447)
      .setStrokeStyle(2, 0x513a48).setDepth(6);
    this.pistons = PISTONS.map(({ x, top, width }) => {
      const shaft = scene.add.rectangle(x, top + 25, 22, 58, 0x8195a5)
        .setStrokeStyle(3, 0x394454).setDepth(-1);
      const cap = scene.add.rectangle(x, top + 8, width, 16, 0x637c93)
        .setStrokeStyle(3, 0x303951).setDepth(6);
      const lamp = scene.add.circle(x, top + 8, 6, 0x526174)
        .setStrokeStyle(2, 0x303951).setDepth(7);
      const landing = scene.add.zone(x, top + 7, width, 14);
      scene.physics.add.existing(landing, true);
      const body = landing.body as Phaser.Physics.Arcade.StaticBody;
      body.checkCollision.down = body.checkCollision.left = body.checkCollision.right = false;
      body.enable = false;
      const collider = scene.physics.add.collider(player, landing);
      return { cap, lamp, shaft, landing, body, collider, beat: -1 };
    });
  }

  update(delta: number): void {
    if (this.elapsed < 0) {
      const body = this.player.body;
      if (!body?.enable || !body.blocked.down || Math.abs(body.bottom - PISTON_STAMP.y) > 3 ||
          body.right < PISTON_STAMP.x - PISTON_STAMP.width / 2 || body.left > PISTON_STAMP.x + PISTON_STAMP.width / 2) return;
      this.elapsed = 0;
      this.plate.setFillStyle(0xa4e192);
    } else {
      this.elapsed += Math.max(0, delta);
    }
    this.freight.update(this.elapsed);
    for (const [index, piston] of this.pistons.entries()) {
      const { top } = PISTONS[index];
      const { lift, lit, extended, beat } = pistonState(this.elapsed, index);
      const capTop = top - lift;
      piston.cap.setY(capTop + 8).setFillStyle(extended ? 0x80bfc0 : 0x637c93);
      piston.lamp.setY(capTop + 8).setScale(lit ? 1.4 : 1)
        .setFillStyle(extended ? 0xc3ffad : lit ? 0xffd467 : 0x526174);
      piston.shaft.setDisplaySize(22, 58 + lift).setY(top + 25 - lift / 2);
      piston.landing.setY(capTop + 7);
      piston.body.updateFromGameObject();
      piston.body.enable = extended;
      if (extended && beat > piston.beat) {
        piston.beat = beat;
        if (this.hallIsNear()) this.note(index);
      }
    }
  }

  private hallIsNear(): boolean {
    return Math.abs(this.player.x - PISTON_STAMP.x) < 800 && Math.abs(this.player.y - PISTON_STAMP.y) < 560;
  }

  destroy(): void {
    for (const piston of this.pistons) {
      if (piston.collider.world) piston.collider.destroy();
      piston.landing.destroy();
      piston.lamp.destroy();
      piston.cap.destroy();
      piston.shaft.destroy();
    }
    this.pistons.length = 0;
    this.freight.destroy();
    this.plate.destroy();
  }
}
