import type Phaser from 'phaser';
import type { LevelData } from '../data/levels';

type Sprite = Phaser.Physics.Arcade.Sprite;
type Dust = { x: number; y: number; dir: number; age: number };

/** World two landmarks stay behind actors and never supply invisible collision. */
export class DesertDirection {
  private readonly art: Phaser.GameObjects.Graphics;
  private elapsed = 0;
  private readonly sounded = new Set<number>();
  private readonly laps: Sprite[][];
  private readonly facing = new WeakMap<Sprite, number>();
  private readonly dust: Dust[] = [];
  private drain = 0;
  private lastTap = -Infinity;

  constructor(
    scene: Phaser.Scene,
    private readonly player: Sprite,
    private readonly level: LevelData,
    coins: Phaser.Physics.Arcade.StaticGroup,
    private readonly note: (step: number) => void,
    private readonly enemies: Phaser.Physics.Arcade.Group,
  ) {
    this.art = scene.add.graphics().setDepth(-6);
    this.laps = level.id !== 10 ? [] : [-1, 1].map(side =>
      (coins.getChildren() as Sprite[]).filter(c => (c.x - 1910) * side > 0 && Math.abs(c.x - 1910) <= 440));
  }

  private chime(index: number) {
    if (this.sounded.has(index)) return;
    this.sounded.add(index);
    this.note(index);
  }

  update(delta: number) {
    if (!this.player.body?.enable) return;
    const dt = Math.max(0, delta);
    this.elapsed += dt;
    this.art.clear();
    const x = this.player.x;
    switch (this.level.id) {
      case 7: if (Math.abs(x - 3760) < 970) this.cascade(dt); break;
      case 8: if (Math.abs(x - 2400) < 950) this.island(); break;
      case 9: if (Math.abs(x - 2680) < 850) this.sunShelf(); break;
      case 10: if (Math.abs(x - 1910) < 1180) this.oasis(); break;
      case 11: this.patrols(dt); break;
      case 12: this.tomb(); break;
    }
  }

  private onShelf(x: number, y: number, halfWidth: number) {
    const body = this.player.body!;
    return (body.blocked.down || body.touching.down) && Math.abs(body.bottom - y) < 3 &&
      Math.abs(body.center.x - x) <= halfWidth;
  }

  private cascade(dt: number) {
    const g = this.art;
    if (this.player.x >= 3360) this.drain = Math.min(1, this.drain + dt / 1200);
    if (this.onShelf(3760, 640, 105)) this.chime(1);
    g.fillStyle(0x765276, 0.94).fillRoundedRect(3490, 466, 540, 184, 55)
      .fillStyle(0x49365d).fillRoundedRect(3520, 506, 480, 179, 60);
    for (let i = 0; i < 13; i++) {
      const x = 3630 + i * 22;
      const y = 505 + 132 * this.drain * (0.92 + 0.08 * Math.cos(i));
      g.fillStyle(i % 2 ? 0xf1af67 : 0xffcf85, 0.9).fillRect(x, y, 23, 640 - y);
      g.fillStyle(0xffdf96).fillEllipse(x, 638, 52, 16);
      g.fillStyle(0xffe6ac).fillCircle(x + 9, 510 + (this.elapsed * 0.18 + i * 31) % 120, 2);
    }
  }

  private island() {
    const g = this.art;
    g.fillStyle(0x41bdbd, 0.72).fillEllipse(2500, 1050, 720, 74);
    for (let i = 0; i < 7; i++) {
      g.fillStyle(0xdafafa, 0.85).fillEllipse(2190 + i * 98 + 10 * Math.sin(this.elapsed / 290 + i), 1030 + (i % 3) * 9, 46, 4);
    }
    g.lineStyle(13, 0xb5754f).lineBetween(2244, 903, 2223, 810);
    for (let i = -2; i <= 2; i++) {
      g.fillStyle(i % 2 ? 0x49956e : 0x91ce74).fillEllipse(2223 + i * 23, 800 + i * i * 6, 62, 24);
    }
    if (this.onShelf(2290, 902, 74)) this.chime(2);
  }

  private sunShelf() {
    const g = this.art;
    const lit = this.onShelf(2680, 925, 86);
    if (lit) this.chime(3);
    const alpha = this.sounded.has(3) ? 0.55 : 0.21;
    g.fillStyle(0xffef99, alpha).fillTriangle(2530, 776, 2594, 925, 2766, 925);
    g.fillStyle(0xfff3bd, alpha + 0.3).fillEllipse(2680, 921, 162, 16);
    for (let i = 0; i < 9; i++) {
      const t = (this.elapsed / 1700 + i / 9) % 1;
      g.fillStyle(0xfffaeb).fillCircle(2530 + t * (87 + i * 16), 776 + t * 144, 2);
    }
  }

  private oasis() {
    const g = this.art;
    for (const [i, lap] of this.laps.entries()) {
      if (lap.length && lap.every(coin => !coin.active)) this.chime(i + 1);
      const side = i ? 1 : -1;
      const cx = 1910 + side * 228;
      g.fillStyle(0x3da4af, 0.66).fillEllipse(cx, 682, 440, 88);
      const angle = this.elapsed / 800 + i * Math.PI;
      const x = cx + side * 210 * Math.cos(angle);
      const y = 515 + 107 * Math.sin(angle);
      g.fillStyle(0xfffacf, 0.86).fillEllipse(x - 7, y - 5, 23, 10).fillEllipse(x + 7, y - 5, 23, 10);
      g.fillStyle(this.sounded.has(i + 1) ? 0xffbd36 : 0x1e7568).fillEllipse(x, y, 27, 8).fillCircle(x + 12, y, 6);
      g.fillStyle(0xb9f9ee).fillEllipse(x, 660 + 6 * Math.sin(angle), 27, 4);
    }
  }

  private patrols(dt: number) {
    for (const enemy of this.enemies.getChildren() as Sprite[]) {
      if (!enemy.active || !enemy.body?.enable || Math.abs(enemy.x - this.player.x) > 720) continue;
      const dir = Math.sign(enemy.body.velocity.x);
      if (!dir) continue;
      if (this.facing.get(enemy) === -dir && enemy.body.blocked.down) {
        this.dust.push({ x: enemy.x, y: enemy.body.bottom, dir, age: 0 });
        if (Math.abs(enemy.x - this.player.x) < 280 && this.elapsed - this.lastTap > 500) {
          this.note(0);
          this.lastTap = this.elapsed;
        }
      }
      this.facing.set(enemy, dir);
    }
    for (let i = this.dust.length - 1; i >= 0; i--) {
      const puff = this.dust[i];
      puff.age += dt;
      const t = puff.age / 480;
      if (t >= 1) { this.dust.splice(i, 1); continue; }
      for (let j = 1; j <= 4; j++) {
        this.art.fillStyle(0xffd285, 1 - t).fillCircle(puff.x - puff.dir * j * t * 12, puff.y - t * (44 - j * 7), 5 + j);
      }
    }
  }

  private tomb() {
    const g = this.art;
    for (const [i, roof] of [[1230, 576, 740], [1810, 576, 740], [5480, 470, 620]].entries()) {
      const [x, top, floor] = roof;
      if (Math.abs(this.player.x - x) > 750) continue;
      if (this.onShelf(x, floor, 64)) this.chime(i);
      g.fillStyle(0x69475b, 0.83).fillRoundedRect(x - 81, top + 8, 162, floor - top, 24);
      for (const side of [-1, 1]) {
        g.fillStyle(0xe0a26a).fillRect(x + side * 70 - 7, top + 29, 14, floor - top - 29);
        g.fillStyle(0xffde96).fillEllipse(x + side * 70, top + 37, 30, 11);
      }
    }
    if (this.player.x > 5920) {
      for (let i = 0; i < 13; i++) {
        g.fillStyle(0x5bc6ce, 0.75).fillEllipse(6680 + i * 65, 596 + 7 * Math.sin(i + this.elapsed / 360), 112, 28);
      }
    }
  }

  destroy() {
    this.dust.length = 0;
    this.art.destroy();
  }
}
