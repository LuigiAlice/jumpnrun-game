import type Phaser from 'phaser';
import type { LevelData } from '../data/levels';

const LANES = [{ x: 1530, ceiling: 494 }, { x: 2510, ceiling: 504 }, { x: 2840, ceiling: 504 }];
const WIND_MARKS = [1070, 1700] as const;
const ICE_ISLANDS = [[3175, 520, 150], [3355, 490, 70], [3560, 535, 140]] as const;
const WARNING = 720;
const FALL = 300;

/** Local responses to the six snow crossings. The later blizzard uses EarlyScenes. */
export class IceDirection {
  private readonly art: Phaser.GameObjects.Graphics;
  private readonly lanes = LANES.map(p => ({ ...p, age: -1, hit: false }));
  private readonly steps;
  private last = -1;
  private age = 0;
  private destroyed = false;
  private staticVisible = false;

  constructor(scene: Phaser.Scene, private readonly player: Phaser.Physics.Arcade.Sprite,
    private readonly level: LevelData, _coins: Phaser.Physics.Arcade.StaticGroup,
    private readonly note: (step: number) => void, private readonly hit: () => void) {
    this.art = scene.add.graphics().setDepth(-2);
    this.steps = level.platforms.filter(p => p.type === 'platform_medium' && p.x < 1600)
      .sort((a, b) => b.y - a.y);
  }

  update(delta: number): void {
    const body = this.player.body;
    if (this.destroyed || !body?.enable) return;
    const g = this.art;
    // The first three scenes have fixed artwork. Keep its command buffer until
    // the player enters or leaves the scene; their contact sounds still update.
    if (this.level.id >= 22) g.clear();
    const x = body.center.x;
    const feet = body.bottom;
    const grounded = body.blocked.down || body.touching.down;
    const dt = Math.max(0, delta);
    this.age += dt;
    switch (this.level.id) {
      case 19:
        if (this.refreshStatic(x <= 2700)) {
          for (const mark of WIND_MARKS) {
            g.fillStyle(0x397596).fillRoundedRect(mark - 3, 493, 6, 67, 3);
            g.fillStyle(0xff8653).fillTriangle(mark, 493, mark + 36, 504, mark, 515);
            g.fillStyle(0xffefc9).fillEllipse(mark, 493, 10, 10);
          }
        }
        if (x > 2700) break;
        if (grounded && Math.abs(feet - 560) < 3) {
          const zone = x < 1200 ? 0 : x < 1800 ? 1 : 2;
          if (zone !== this.last && this.last >= 0) this.note(zone === 1 ? 3 : 0);
          this.last = zone;
        }
        break;
      case 20:
        if (this.refreshStatic(x >= 2400)) {
          for (const [cx, y, w] of ICE_ISLANDS) {
            g.fillStyle(0xd7faff).fillEllipse(cx, y + 15, w + 14, 35);
            g.fillStyle(0xa6cfe9).fillEllipse(cx, y + 26, w - 24, 19);
          }
        }
        if (x < 2400) break;
        for (const [cx, y, w] of ICE_ISLANDS) {
          if (grounded && Math.abs(feet - y) < 3 && Math.abs(x - cx) < w / 2 + 12 && this.last !== cx) {
            this.last = cx;
            this.note(0);
          }
        }
        break;
      case 21:
        if (this.refreshStatic(x >= 1200 && x <= 3300)) {
          g.fillStyle(0x6bbbe1, 0.39).fillRoundedRect(2050, 350, 500, 250, 32);
          for (let i = 0; i < 7; i++) {
            const cx = 2150 + 51 * i, cy = 388 + i * 27;
            const size = i ? 14 : 33;
            g.lineStyle(3, 0xe9fdff).strokeCircle(cx, cy, size);
            g.fillStyle(0xffffff).fillEllipse(cx - size / 3, cy - size / 2, 9, 5);
          }
        }
        if (x < 1200 || x > 3300) break;
        if (x > 2050 && x < 2550 && this.last < 0) {
          this.note(2);
          this.last = 0;
        }
        break;
      case 22: {
        if (x < 800 || x > 2200) break;
        let index = -1;
        for (let i = 0; i < this.steps.length; i++) {
          const p = this.steps[i];
          if (Math.abs(feet - p.y + p.h / 2) < 3 && Math.abs(x - p.x) <= p.w / 2 + 12) {
            index = i;
            break;
          }
        }
        if (grounded && index >= 0 && this.last !== index) {
          this.last = index;
          this.age = 0;
          this.note(index % 4);
        }
        const start = this.steps[this.last], end = this.steps[this.last + 1];
        if (!start || !end || this.age > 1500) break;
        g.lineStyle(4, 0xf3ffff).beginPath().moveTo(start.x, start.y - 36);
        for (let i = 1; i <= 12 && i * 30 <= this.age; i++) {
          g.lineTo(start.x + (end.x - start.x) * i / 12, start.y - 36 - 90 * i / 12 - (i % 2) * 10);
        }
        g.strokePath();
        if (this.age >= 360 && this.age - dt < 360) this.note((this.last + 1) % 4);
        break;
      }
      case 23: {
        if (x < 3700 || x > 6300) break;
        const open = Math.min(1, Math.max(0, (x - 4140) / 400));
        for (let i = 0; i < 54; i++) {
          const y = 278 - open * 125 + 55 * Math.sin(i / 7 + this.age / 1700);
          g.fillStyle(i % 3 ? 0x4fe9b6 : 0xadffbb, 0.29).fillRoundedRect(4360 + i * 25, y, 29, 128, 12);
        }
        g.fillStyle(0x9a654d).fillTriangle(5198, 756, 5204, 730, 5223, 755).fillEllipse(5230, 758, 67, 27);
        g.fillStyle(0xffe6c6).fillEllipse(5220, 763, 32, 12);
        g.fillStyle(0x402c42).fillEllipse(5210, 752, 9, 3);
        if (grounded && feet <= 480 && this.last < 0) {
          this.note(3);
          this.last = 0;
        }
        break;
      }
      case 24:
        for (const lane of this.lanes) {
          if (lane.age < 0) {
            if (Math.abs(x - lane.x) < 44 && feet > lane.ceiling) {
              lane.age = 0;
              this.note(2);
            }
          } else lane.age += dt;
          const sinceImpact = lane.age - WARNING - FALL;
          if (sinceImpact >= 0 && sinceImpact - dt >= 0) {
            if (sinceImpact < 320) {
              const u = sinceImpact / 320;
              for (let dir = -1; dir <= 1; dir += 2) {
                const px = lane.x + dir * 55 * u;
                const py = 636 - 140 * u * (1 - u);
                g.fillStyle(0x75bdea, 1 - u).fillTriangle(px - 8, py, px, py - 18, px + 6, py);
              }
            }
            continue;
          }
          if (lane.age >= 0 && lane.age < WARNING) {
            g.lineStyle(3, 0x984674).beginPath().moveTo(lane.x - 20, lane.ceiling)
              .lineTo(lane.x, lane.ceiling + 9).lineTo(lane.x + 7, lane.ceiling + 3)
              .lineTo(lane.x + 24, lane.ceiling + 10).strokePath();
          }
          const t = Math.max(0, Math.min(1, (lane.age - WARNING) / FALL));
          const y = lane.ceiling + (640 - lane.ceiling - 40) * t * t;
          const spread = 26 + Math.max(0, lane.age / WARNING) * 26;
          g.fillStyle(0x283767, 0.45).fillEllipse(lane.x, 638, spread, 8);
          g.fillStyle(lane.age < 0 ? 0x5586bc : 0xa44672).fillTriangle(lane.x - 15, y, lane.x + 15, y, lane.x, y + 40);
          g.fillStyle(0xdffaff).fillTriangle(lane.x - 10, y, lane.x, y, lane.x, y + 32);
          if (lane.age >= WARNING && !lane.hit && body.right > lane.x - 10 && body.left < lane.x + 10 &&
              body.top < y + 40 && body.bottom > y) {
            lane.hit = true;
            this.hit();
          }
          if (t === 1) this.note(0);
        }
    }
  }

  private refreshStatic(visible: boolean): boolean {
    if (visible === this.staticVisible) return false;
    this.staticVisible = visible;
    this.art.clear();
    return visible;
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.art.destroy();
  }
}
