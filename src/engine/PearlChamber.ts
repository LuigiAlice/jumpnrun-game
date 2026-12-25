import type Phaser from 'phaser';

export interface ChamberInput {
  left: boolean;
  right: boolean;
  jump: boolean;
  cancel?: boolean;
}
interface Shelf { x: number; y: number; width: number }
const SHELVES: readonly Shelf[] = [
  { x: 0, y: 240, width: 640 }, { x: 125, y: 185, width: 120 },
  { x: 305, y: 128, width: 105 }, { x: 475, y: 170, width: 110 },
];
const PEARLS = [{ x: 185, y: 164 }, { x: 355, y: 107 }, { x: 530, y: 149 }] as const;
export interface ChamberState {
  x: number; feet: number; vy: number; grounded: boolean; pearls: number[]; jumpHeld: boolean; elapsed: number;
  complete: boolean;
}
export const initialChamberState = (): ChamberState => ({
  x: 42, feet: 240, vy: 0, grounded: true, pearls: [], jumpHeld: false, elapsed: 0, complete: false,
});

/** Water rises after the entrance opens, then recedes to make another attempt possible. */
export function chamberTide(ms: number): number {
  const t = Math.max(0, ms) % 10500;
  if (t < 1200) return 240;
  if (t < 5000) return 240 - (t - 1200) / 3800 * 182;
  if (t < 7000) return 58;
  return 58 + (t - 7000) / 3500 * 182;
}
export const isChamberEbb = (ms: number) => chamberTide(ms) >= 210;

/** A safe chamber with one-way shelves and a swimming exit through the ceiling. */
export function advanceChamber(previous: ChamberState, input: ChamberInput, delta: number): ChamberState {
  if (previous.complete) return previous;
  const ms = Math.min(50, Math.max(0, delta));
  const dt = ms / 1000;
  const elapsed = previous.elapsed + ms;
  const water = chamberTide(elapsed);
  const swimming = previous.feet - 12 >= water && water < 239;
  let vy = swimming ? (input.jump ? -210 : Math.min(85, previous.vy + 320 * dt))
    : input.jump && !previous.jumpHeld && previous.grounded ? -520 : previous.vy + 1400 * dt;
  const x = Math.max(12, Math.min(628, previous.x + (Number(input.right) - Number(input.left)) * 220 * dt));
  let feet = Math.max(40, previous.feet + vy * dt);
  let grounded = false;
  if (vy >= 0) {
    const shelf = SHELVES.filter(s => x + 9 > s.x && x - 9 < s.x + s.width &&
      previous.feet <= s.y && feet >= s.y).sort((a, b) => a.y - b.y)[0];
    if (shelf) { feet = shelf.y; vy = 0; grounded = true; }
  }
  const pearls = [...previous.pearls];
  PEARLS.forEach((p, index) => {
    if (!pearls.includes(index) && Math.abs(x - p.x) < 19 && feet >= p.y - 12 && feet - 30 <= p.y + 12) pearls.push(index);
  });
  return { x, feet, vy, grounded, pearls, elapsed, jumpHeld: input.jump,
    complete: pearls.length === PEARLS.length && x >= 608 && water <= 90 && feet <= 108 };
}

/** The chamber pauses world physics; exiting returns to the exact entrance position. */
export class PearlChamber {
  private state = initialChamberState();
  private readonly art: Phaser.GameObjects.Graphics;
  private readonly title: Phaser.GameObjects.Text;
  private readonly hint: Phaser.GameObjects.Text;
  private readonly closeButton: Phaser.GameObjects.Text;
  private readonly width: number;
  private readonly height: number;
  private readonly scale: number;
  private readonly ox: number;
  private readonly oy: number;
  private elapsed = 0;
  private ended = false;
  private readonly timeWasPaused: boolean;
  private readonly physicsWasPaused: boolean;

  constructor(private readonly scene: Phaser.Scene, private readonly onExit: (complete: boolean) => void) {
    const { width, height } = scene.scale;
    this.width = width; this.height = height;
    this.scale = Math.min((width - 32) / 640, (height - 110) / 300, 1.65);
    this.ox = (width - 640 * this.scale) / 2;
    this.oy = (height - 300 * this.scale) / 2 + 20;
    this.timeWasPaused = scene.time.paused;
    this.physicsWasPaused = scene.physics.world.isPaused;
    scene.time.paused = true;
    scene.physics.pause();
    this.art = scene.add.graphics().setScrollFactor(0).setDepth(2500);
    const font = Math.max(16, 22 * this.scale);
    this.title = scene.add.text(width / 2, this.oy - 15, 'Perlenkammer', {
      fontFamily: 'Trebuchet MS, sans-serif', fontSize: font, color: '#fff0bd', fontStyle: 'bold',
    }).setOrigin(0.5, 1).setScrollFactor(0).setDepth(2501);
    this.hint = scene.add.text(width / 2, this.oy + 285 * this.scale, '', {
      fontFamily: 'Trebuchet MS, sans-serif', fontSize: Math.max(13, 15 * this.scale), color: '#d9faff',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(2501);
    this.closeButton = scene.add.text(this.ox + 640 * this.scale, this.oy - 15, 'Escape · Zurück', {
      fontFamily: 'Trebuchet MS, sans-serif', fontSize: Math.max(14, 16 * this.scale), color: '#fff0bd',
      backgroundColor: '#285579', padding: { x: 8, y: 4 },
    }).setOrigin(1, 1).setScrollFactor(0).setDepth(2502).setInteractive({ useHandCursor: true });
    this.closeButton.on('pointerdown', () => this.close());
    this.draw();
  }

  update(delta: number, input: ChamberInput): void {
    if (this.ended) return;
    if (input.cancel) { this.end(false); return; }
    this.elapsed += Math.max(0, delta);
    this.state = advanceChamber(this.state, input, delta);
    if (this.state.complete) { this.end(true); return; }
    this.draw();
  }

  private draw(): void {
    const g = this.art;
    g.clear().fillStyle(0x10243b, 0.94).fillRect(0, 0, this.width, this.height);
    const x = (n: number) => this.ox + n * this.scale;
    const y = (n: number) => this.oy + n * this.scale;
    const s = this.scale;
    g.fillStyle(0x1d526c).fillRoundedRect(x(0), y(0), 640 * s, 262 * s, 12 * s);
    g.lineStyle(3 * s, 0x7dc7cf).strokeRoundedRect(x(0), y(0), 640 * s, 262 * s, 12 * s);
    for (let i = 0; i < 17; i++) {
      const px = 18 + (i * 73) % 600;
      const py = 14 + (i * 47 + this.elapsed / (45 + i * 4)) % 195;
      g.lineStyle(s, 0xa2e9ed, 0.4).strokeCircle(x(px), y(py), (2 + i % 3) * s);
    }
    for (const shelf of SHELVES) {
      g.fillStyle(0x467c94).fillRoundedRect(x(shelf.x), y(shelf.y), shelf.width * s, 15 * s, 5 * s);
      g.fillStyle(0xa6e3d5).fillRoundedRect(x(shelf.x), y(shelf.y), shelf.width * s, 5 * s, 2 * s);
    }
    const water = chamberTide(this.state.elapsed);
    if (water < 240) {
      g.fillStyle(0x43b7d1, .34).fillRect(x(0), y(water), 640 * s, (240 - water) * s);
      g.lineStyle(3 * s, 0x9fe5ed, .9).lineBetween(x(0), y(water), x(640), y(water));
    }
    PEARLS.forEach((p, i) => {
      if (this.state.pearls.includes(i)) return;
      g.fillStyle(0xe5edb6, 0.26).fillCircle(x(p.x), y(p.y), 17 * s);
      g.fillStyle(0xffe6a8).fillCircle(x(p.x), y(p.y), 10 * s);
      g.fillStyle(0xfffcdd).fillCircle(x(p.x - 3), y(p.y - 3), 4 * s);
    });
    g.lineStyle(4 * s, this.state.pearls.length === 3 ? 0xffe6a8 : 0x6a9baa)
      .strokeRoundedRect(x(600), y(48), 30 * s, 47 * s, 10 * s);
    const heroX = this.state.x, heroY = this.state.feet;
    g.fillStyle(0x604e73).fillEllipse(x(heroX), y(heroY - 5), 22 * s, 10 * s);
    g.fillStyle(0xf39b6d).fillRoundedRect(x(heroX - 10), y(heroY - 24), 20 * s, 19 * s, 7 * s);
    g.fillStyle(0xffce99).fillCircle(x(heroX), y(heroY - 25), 9 * s);
    g.fillStyle(0xe67e9c).fillEllipse(x(heroX), y(heroY - 31), 23 * s, 8 * s);
    this.hint.setText(this.state.pearls.length === 3 ? 'Bei Flut rechts hochschwimmen · Escape schließt'
      : `Perlen ${this.state.pearls.length}/3 · Sprung halten zum Schwimmen · Escape schließt`);
  }

  close(): void { this.end(false); }

  private end(complete: boolean): void {
    if (this.ended) return;
    this.ended = true;
    this.scene.time.paused = this.timeWasPaused;
    if (!this.physicsWasPaused) this.scene.physics.resume();
    this.art.destroy(); this.title.destroy(); this.hint.destroy(); this.closeButton.destroy();
    this.onExit(complete);
  }
  destroy(): void { this.close(); }
}
