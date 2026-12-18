import type Phaser from 'phaser';

/** The gold trim in the entrance hall leads to the clock niche. */
export const CLOCK_CORNICE = [
  { x: 1100, top: 620, width: 120 },
  { x: 1300, top: 500, width: 110 },
  { x: 1450, top: 720, width: 110 },
  { x: 1700, top: 720, width: 100 },
  { x: 1830, top: 650, width: 100 },
  { x: 2010, top: 580, width: 100 },
  { x: 2190, top: 510, width: 100 },
] as const;

export function advanceCornice(step: number, x: number, bottom: number, grounded: boolean): number {
  const mark = CLOCK_CORNICE[step];
  if (!mark || !grounded || Math.abs(bottom - mark.top) > 4 ||
      Math.abs(x - mark.x) > mark.width / 2) return step;
  return step + 1;
}

export class ClockCornice {
  static create(scene: Phaser.Scene, player: Phaser.Physics.Arcade.Sprite, levelId: number,
    note: (step: number) => void = () => {}, reward: () => void = () => {}): ClockCornice | undefined {
    if (levelId === 61) return new ClockCornice(scene, player, note, reward);
  }

  private step = 0;
  private elapsed = 0;
  private pulse = -Infinity;
  private destroyed = false;
  private readonly art: Phaser.GameObjects.Graphics;

  private constructor(scene: Phaser.Scene, private readonly player: Phaser.Physics.Arcade.Sprite,
    private readonly note: (step: number) => void, private readonly reward: () => void) {
    this.art = scene.add.graphics().setDepth(2);
  }

  update(delta: number): void {
    const body = this.player.body as Phaser.Physics.Arcade.Body | null;
    if (this.destroyed || !body?.enable) return;
    this.elapsed += Math.max(0, delta);
    const next = advanceCornice(this.step, body.center.x, body.bottom, body.blocked.down || body.touching.down);
    if (next !== this.step) {
      this.step = next;
      this.pulse = this.elapsed;
      this.note((next - 1) % 4);
      if (next === CLOCK_CORNICE.length) this.reward();
    }
    const g = this.art.clear();
    if (Math.abs(body.center.x - 1650) > 1150) return;
    for (const [i, mark] of CLOCK_CORNICE.entries()) {
      const lit = i < this.step;
      g.lineStyle(lit ? 3 : 2, lit ? 0xffdf8d : 0xb98967, lit ? 0.95 : 0.65)
        .lineBetween(mark.x - mark.width / 2, mark.top + 5, mark.x + mark.width / 2, mark.top + 5);
      for (let j = -2; j <= 2; j++) {
        const px = mark.x + j * 19;
        g.fillStyle(lit ? 0xffe6a8 : 0xc99c74, 0.8).fillCircle(px, mark.top + 9, 2);
      }
    }
    const niche = CLOCK_CORNICE[CLOCK_CORNICE.length - 1];
    g.fillStyle(0x65506c, 0.85).fillRoundedRect(niche.x - 16, niche.top - 52, 33, 47, 13)
      .lineStyle(2, 0xe9c887, 0.9).strokeRoundedRect(niche.x - 16, niche.top - 52, 33, 47, 13);
    const cx = niche.x, cy = niche.top - 34;
    g.lineStyle(2, 0xffe5a5, 0.9).strokeCircle(cx, cy, 10)
      .lineBetween(cx, cy, cx + Math.sin(this.elapsed / 700) * 6, cy - 6);
    if (this.step === CLOCK_CORNICE.length) {
      const age = Math.min(1, (this.elapsed - this.pulse) / 900);
      g.lineStyle(2, 0xffe5a5, 1 - age).strokeCircle(cx, cy, 12 + age * 22);
    }
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.art.destroy();
  }
}
