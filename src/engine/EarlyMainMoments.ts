import type Phaser from 'phaser';
import type { LevelData } from '../data/levels';

type Moment = { x: number; top: number; end?: number };

// A single early moment on the authored route. An end coordinate marks a
// landing area. Other moments respond when Milli crosses their position.
export const EARLY_MOMENTS: Readonly<Record<number, Moment>> = {
  1: { x: 350, top: 530 }, 2: { x: 1120, end: 1300, top: 490 },
  3: { x: 540, top: 540 }, 4: { x: 500, top: 740 },
  5: { x: 600, top: 640 }, 6: { x: 700, top: 640 },
  7: { x: 835, end: 935, top: 550 }, 8: { x: 750, end: 1020, top: 430 },
  9: { x: 600, top: 1280 }, 10: { x: 500, top: 680 },
  11: { x: 600, top: 640 }, 12: { x: 810, end: 890, top: 740 },
  13: { x: 1060, end: 1210, top: 410 }, 14: { x: 730, end: 930, top: 600 },
  15: { x: 700, end: 890, top: 500 }, 16: { x: 715, end: 905, top: 440 },
  17: { x: 790, end: 1070, top: 580 }, 18: { x: 800, end: 1050, top: 460 },
  19: { x: 1000, top: 560 }, 20: { x: 1000, top: 650 },
  21: { x: 1080, top: 600 }, 22: { x: 1270, end: 1390, top: 620 },
  23: { x: 1790, end: 1950, top: 620 }, 24: { x: 1050, top: 640 },
  25: { x: 590, end: 720, top: 545 }, 26: { x: 715, end: 1000, top: 600 },
  27: { x: 705, end: 850, top: 580 }, 28: { x: 400, top: 2600 },
  29: { x: 735, end: 875, top: 610 }, 30: { x: 715, end: 850, top: 680 },
};

const PALETTES = [
  [0xe797a8, 0xffe6a3, 0x699e6c],
  [0xd48b59, 0xffdf91, 0x8e6272],
  [0x67bbc2, 0xd4fff4, 0x4d8da9],
  [0x8fbad8, 0xf1fbff, 0x5b80b1],
  [0xa7c8e3, 0xffe3a5, 0x688ab5],
] as const;

/** Brief, non-colliding responses to the player's first passage or landing. */
export class EarlyMainMoments {
  private readonly art: Phaser.GameObjects.Graphics;
  private readonly moment?: Moment;
  private lastX?: number;
  private airborne = false;
  private responded = false;
  private age = 0;
  private clock = 0;
  private destroyed = false;

  constructor(scene: Phaser.Scene, private readonly player: Phaser.Physics.Arcade.Sprite, private readonly level: LevelData) {
    this.moment = EARLY_MOMENTS[level.id];
    this.art = scene.add.graphics().setDepth(-5);
  }

  get hasResponded(): boolean {
    return this.responded;
  }

  update(delta: number): void {
    if (this.destroyed || !this.moment) return;
    const body = this.player.body as Phaser.Physics.Arcade.Body | null;
    if (!body?.enable) return;
    const dt = Math.max(0, delta);
    this.clock += dt;
    const { bottom } = body;
    const center = body.center.x;
    const grounded = body.blocked.down || body.touching.down;
    const { x: mark, end, top } = this.moment;
    if (!this.responded) {
      if (end !== undefined) {
        if (!grounded && center >= mark - 450 && center <= end) this.airborne = true;
        if (grounded) {
          if (this.airborne && center >= mark && center <= end && Math.abs(bottom - top) < 4)
            this.responded = true;
          this.airborne = false;
        }
      } else if (this.lastX !== undefined && this.lastX < mark && center >= mark &&
          bottom >= top - 220 && bottom <= top + 18) {
        this.responded = true;
      }
      if (this.responded) this.age = 0;
    } else {
      this.age += dt;
    }
    this.lastX = center;
    this.art.clear();
    const px = end === undefined ? mark : (mark + end) / 2;
    if (Math.abs(center - px) > 720) return;
    this.draw(px, top - 42);
  }

  private draw(x: number, y: number): void {
    const g = this.art;
    const [main, light, dark] = PALETTES[Math.floor((this.level.id - 1) / 6)];
    const u = this.responded ? Math.min(1, this.age / 650) : 0;
    const wave = Math.sin(this.clock / 330);
    const line = (ax: number, ay: number, bx: number, by: number, color: number = dark) =>
      g.lineStyle(2, color, 0.9).lineBetween(x + ax, y + ay, x + bx, y + by);
    const oval = (dx: number, dy: number, w: number, h: number, color: number = main) =>
      g.fillStyle(color, 0.85).fillEllipse(x + dx, y + dy, w, h);
    const ring = (dx: number, dy: number, w: number, h: number, color: number = light) =>
      g.lineStyle(2, color, 0.85).strokeEllipse(x + dx, y + dy, w, h);
    const tri = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number, color: number = main) =>
      g.fillStyle(color, 0.85).fillTriangle(x + ax, y + ay, x + bx, y + by, x + cx, y + cy);

    // Keep the response readable at normal camera scale while its base stays on the terrain.
    g.save().translateCanvas(x, y).scaleCanvas(1.5, 1.5).translateCanvas(-x, -y);
    switch (this.level.id) {
      case 1:
        line(0, 0, 0, 30);
        for (let i = 0; i < 6; i++) {
          const a = i * Math.PI / 3, r = 4 + 11 * u;
          oval(Math.cos(a) * r, Math.sin(a) * r, 8 + u * 5, 7 + u * 4);
        }
        oval(0, 0, 8, 8, light);
        break;
      case 2:
        line(0, -28, 0, -10);
        oval(0, 0, 21, 21);
        oval(-5, -5, 7, 5, light);
        oval(7, -13, 12, 5, dark);
        if (u) oval(18 + u * 18, -4 - 9 * Math.sin(u * Math.PI), 12, 4, light);
        break;
      case 3:
        ring(0, 0, 29, 34, dark); ring(0, 0, 19, 24, light);
        for (let i = 0; i < 3; i++) oval(-10 + i * 10 + u * 14, -7 + i * 5, 8, 4);
        break;
      case 4:
        oval(0, 6, 43, 13, dark);
        for (let i = 0; i < 3; i++) {
          oval(-13 + i * 13, -2 - u * (4 + Math.sin(this.clock / 160 + i) * 3), 11, 10);
          tri(-10 + i * 13, -5 - u * 4, -5 + i * 13, -2 - u * 4, -10 + i * 13, 1 - u * 4, light);
        }
        break;
      case 5:
        for (let i = 0; i < 3; i++) {
          const dx = (i - 1) * 14, dy = Math.abs(i - 1) * 4;
          oval(dx, dy + 6, 6, 11, light); oval(dx, dy, 14 + u * 3, 8);
        }
        break;
      case 6:
        line(0, 9, 0, 29); ring(0, 0, 12, 12, light);
        for (let i = 0; i < 8; i++) {
          const a = i * Math.PI / 4, r = 11 + u * 10;
          line(0, 0, Math.cos(a) * r + u * 10, Math.sin(a) * r, light);
          oval(Math.cos(a) * r + u * 10, Math.sin(a) * r, 4, 4);
        }
        break;
      case 7:
        tri(-19, 14, -7, -14, 17, 14);
        for (let i = 0; i < 5; i++) oval(-6 + i * 4 + u * 7, -10 + ((this.clock / 65 + i * 6) % 23), 4, 3, light);
        break;
      case 8:
        ring(0, 5, 29 + u * 24, 8 + u * 4);
        tri(-10, -5, 0, -19, 10, -5);
        break;
      case 9:
        tri(-17, 12, 0, -20, 17, 12);
        line(-11, 1, 11, 1, light); line(-6, -8, 6, -8, light);
        oval(u * 18 - 9, -6, 6, 6, light);
        break;
      case 10:
        line(-19, 0, 18, 0);
        for (const side of [-1, 1]) oval(side * 7, -5 - u * 2, 13, 6, light);
        oval(13, 0, 7, 7);
        break;
      case 11:
        for (let i = 0; i < 3; i++) oval(-13 + i * 13, 8 - i % 2 * 7, 9, 5, dark);
        ring(0, 7, 25 + u * 25, 7);
        break;
      case 12:
        tri(-20, -14, 20, -14, 12, -5);
        for (let i = 0; i < 5; i++) oval(-14 + i * 7, -3 + ((this.clock / 70 + i * 5) % 25) * u, 3, 4, light);
        break;
      case 13:
        oval(0, 5, 32, 12);
        for (let i = -2; i <= 2; i++) line(0, 10, i * (6 + u * 2), -8 + Math.abs(i) * 3, light);
        break;
      case 14:
        for (let i = 0; i < 3; i++) {
          const dx = -10 + i * 10, dy = 8 - i * 9 - u * 5;
          ring(dx, dy, 10 + i * 2, 12 + i * 2);
          oval(dx - 3, dy - 4, 3, 3, light);
        }
        break;
      case 15:
        line(0, 18, 0, -6);
        for (let i = -2; i <= 2; i++) {
          line(0, 9, i * 7, -11 - u * 3, main);
          oval(i * 7, -11 - u * 3, 6, 8, light);
        }
        break;
      case 16:
        for (let i = 0; i < 4; i++) {
          const dx = -13 + i * 9;
          line(dx, 9, dx, -4 - i * 4, main);
          oval(dx, -4 - i * 4 - u * 3, 6, 6, light);
        }
        break;
      case 17:
        for (let i = 0; i < 3; i++) {
          const dx = -15 + i * 14 + u * 4, dy = i % 2 * 7;
          oval(dx, dy, 12, 6, light); tri(dx - 5, dy, dx - 11, dy - 4, dx - 11, dy + 4);
        }
        break;
      case 18:
        oval(0, 4, 28, 14); oval(7, -2, 18, 13);
        ring(8, -3, 8 + u * 8, 7 + u * 5);
        break;
      case 19:
        line(-8, 23, -8, -19); tri(-8, -19, 18, -13 + u * 4, -8, -5, light);
        break;
      case 20:
        for (let i = -1; i <= 1; i++) {
          const dx = i * 10, dy = Math.abs(i) * 5;
          tri(dx - 5, 10 + dy, dx, -14 - u * 3 + dy, dx + 5, 10 + dy);
          line(dx, -10 + dy, dx, 9 + dy, light);
        }
        break;
      case 21:
        ring(0, 0, 30, 30, main); ring(0, 0, 19 + u * 6, 19 + u * 6);
        oval(-7, -8, 6, 4, light);
        break;
      case 22:
        for (let i = 0; i < 3; i++) ring(0, 0, 10 + i * 9 + u * 8, 7 + i * 8 + u * 6, i % 2 ? main : light);
        break;
      case 23:
        for (let i = 0; i < 5; i++) {
          const dx = -18 + i * 9;
          line(dx, 12, dx + wave * 3, -9 - (i % 3) * 5 - u * 4, i % 2 ? main : light);
        }
        break;
      case 24:
        tri(-15, -12, 3, -12, -5, 12 + u * 3);
        tri(2, -11, 15, -11, 9, 7 + u * 4, light);
        break;
      case 25:
        for (let i = 0; i < 3; i++) ring(i * 9 - 9, -i * 3, 17 + u * 8, 8 + u * 4, i % 2 ? main : light);
        break;
      case 26:
        line(0, 8, -12, 28);
        tri(0, -19, -13, -4, 0, 9); tri(0, -19, 13, -4, 0, 9, light);
        line(0, 8, 12 + u * 4, 19);
        break;
      case 27:
        for (let i = 0; i < 3; i++) {
          const dx = -12 + i * 12;
          line(dx, 10, dx, -9 - i * 4, main);
          ring(dx, -10 - i * 4 - u * 5, 9 + u * 4, 5, light);
        }
        break;
      case 28:
        ring(0, 0, 25, 32); line(0, -15, 0, 15, light);
        line(-11, 0, 11, 0, light); oval(u * 8, -7, 7, 4, light);
        break;
      case 29:
        for (let i = 0; i < 3; i++) {
          const dx = -12 + i * 12 + u * 5, dy = i % 2 * 8;
          line(dx - 5, dy + 4, dx + 5, dy - 6, light);
          oval(dx, dy, 9, 4);
        }
        break;
      case 30:
        oval(-10, 0, 21, 13); oval(3, -5, 24, 18); oval(15, 1, 19, 12);
        ring(0, 7, 29 + u * 20, 7, light);
        break;
    }
    if (this.responded && this.age < 1100) {
      const p = this.age / 1100;
      for (let i = 0; i < 9; i++) {
        const a = i * Math.PI * 2 / 9;
        const dx = Math.cos(a) * p * 72, dy = Math.sin(a) * p * 32 - p * 16;
        if (this.level.id <= 6 || (this.level.id >= 13 && this.level.id <= 18))
          oval(dx, dy, 7 * (1 - p), 4 * (1 - p), light);
        else
          line(dx - 3 * (1 - p), dy + 3 * (1 - p), dx + 3 * (1 - p), dy - 3 * (1 - p), light);
      }
      if (this.level.id >= 19) ring(0, 3, 25 + p * 75, 8 + p * 16, light);
    }
    g.restore();
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.art.destroy();
  }
}
