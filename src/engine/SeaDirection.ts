import type Phaser from 'phaser';
import type { LevelData } from '../data/levels';
import { TEMPLE_ARCS } from '../data/levels/water';

type Sprite = Phaser.Physics.Arcade.Sprite;
type Group = Phaser.Physics.Arcade.Group;

const SHELLS = [{ x: 3950, y: 538 }, { x: 4140, y: 490 }, { x: 4260, y: 415 }, { x: 4360, y: 325 }] as const;
const BELL_X = [1218, 2476, 3988] as const;
const LIFT_MARKS = [600, 500, 375] as const;

export class SeaDirection {
  private readonly art: Phaser.GameObjects.Graphics;
  private readonly rows: Sprite[][];
  private readonly jet?: Sprite;
  private readonly squids: Sprite[];
  private elapsed = 0;
  private readonly played = new Set<number>();
  private openedAt?: number;
  private lastLiftTop = Infinity;
  private templeState = -1;

  constructor(scene: Phaser.Scene, private readonly player: Sprite, private readonly level: LevelData,
    coins: Phaser.Physics.Arcade.StaticGroup, private readonly note: (step: number) => void,
    enemies: Group, movers: Group) {
    this.art = scene.add.graphics().setDepth(-6);
    this.rows = level.id !== 16 ? [] : TEMPLE_ARCS.map(row =>
      (coins.getChildren() as Sprite[]).filter(c => row.some(p => p.x === c.x && p.y === c.y)));
    this.squids = level.id !== 17 ? [] : (enemies.getChildren() as Sprite[]).filter(e => e.getData('type') === 'squid');
    if (level.id === 18) this.jet = (movers.getChildren() as Sprite[]).find(m => m.x === 4470);
  }

  update(delta: number, keysCollected = 0): void {
    this.elapsed += Math.max(0, delta);
    // The temple paths only change when visibility or their lighting changes.
    if (this.level.id !== 16) this.art.clear();
    switch (this.level.id) {
      case 13: this.shellTrail(); break;
      case 14: this.airBells(); break;
      case 15: this.coral(keysCollected); break;
      case 16: this.temple(); break;
      case 17: this.shoal(); break;
      case 18: this.fountain(); break;
    }
  }

  private once(index: number, tone: number) {
    if (this.played.has(index)) return;
    this.played.add(index);
    this.note(tone);
  }

  private shellTrail() {
    if (Math.abs(this.player.x - 4100) > 1020) return;
    const g = this.art;
    const distance = Math.hypot(this.player.x - 3920, this.player.y - 422);
    if (distance < 49) this.openedAt ??= this.elapsed;
    for (let i = 0; i < 12; i++) {
      const t = i * Math.PI / 6 + this.elapsed / 2700;
      g.lineStyle(2, 0xd8ffff).strokeCircle(3920 + 49 * Math.cos(t), 422 + 49 * Math.sin(t), 4 + i % 3);
    }
    for (let i = 0; i < SHELLS.length; i++) {
      const { x, y } = SHELLS[i];
      const open = this.openedAt !== undefined && this.elapsed - this.openedAt >= i * 230;
      if (open) this.once(i, i);
      g.fillStyle(0x724771).fillEllipse(x, y, 42, 17)
        .fillStyle(0xff9a87).fillEllipse(x, y - (open ? 19 : 6), 39, open ? 22 : 14);
      if (open) g.fillStyle(0xffeda2, 0.3).fillCircle(x, y - 10, 26).fillStyle(0xfffde3).fillCircle(x, y - 9, 8);
    }
  }

  private airBells() {
    const g = this.art;
    // The last bell marks the late, narrow opening beyond the last submerged column.
    for (let i = 0; i < BELL_X.length; i++) {
      const x = BELL_X[i];
      if (Math.abs(this.player.x - x) > 720) continue;
      const y = this.level.waterZones![i].y;
      const dx = this.player.x - x;
      if (Math.abs(dx) < 38 && Math.abs(this.player.y - y) < 44) this.once(i, i + 1);
      const tuned = this.played.has(i);
      g.fillStyle(tuned ? 0xfff3a5 : 0xb9f9ff, 0.48).fillCircle(x, y, 36)
        .lineStyle(3, 0xe7fff7).strokeCircle(x, y, 36)
        .fillStyle(0xffffff).fillEllipse(x - 10, y - 22, 16, 7);
      if (Math.abs(dx) < 155 && this.player.y > y - 70) {
        const faceX = x + dx * 0.09;
        g.fillStyle(0x284456).fillEllipse(faceX - 6, y, 5, 9).fillEllipse(faceX + 6, y, 5, 9)
          .fillEllipse(faceX, y + 10, 7, tuned ? 3 : 7);
      }
    }
  }

  private coral(keys: number) {
    if (keys > 0) this.openedAt ??= this.elapsed;
    const g = this.art;
    const elapsed = this.openedAt === undefined ? -1 : this.elapsed - this.openedAt;
    for (let i = 0; i <= 12; i++) {
      const x = 5800 + 115 * i;
      if (Math.abs(x - this.player.x) > 780) continue;
      const y = i === 0 ? 620 : i <= 4 ? 300 : i <= 7 ? 360 : 420;
      const lit = elapsed >= 135 * i;
      if (lit && i % 4 === 0) this.once(i, i / 4);
      const size = i === 0 ? 2 : 1;
      for (let j = -2; j <= 2; j++) {
        const tx = x + 23 * j * size;
        const ty = y - (100 - 12 * Math.abs(j)) * size;
        g.lineStyle(8 * size, lit ? 0xe67b61 : 0x58728c).beginPath().moveTo(x, y)
          .lineTo(x + 12 * j * size, y - 38 * size).lineTo(tx, ty).strokePath()
          .fillStyle(lit ? 0xffdf8d : 0x98d4cc).fillCircle(tx, ty, 7 * size);
      }
    }
  }

  private temple() {
    let state = 0;
    for (let i = 0; i < this.rows.length; i++) {
      const row = this.rows[i];
      if (!row.length) continue;
      let complete = true;
      for (let j = 0; j < row.length; j++) {
        if (row[j].active) { complete = false; break; }
      }
      if (complete) this.once(i, i + 2);
      if (Math.abs(this.player.x - TEMPLE_ARCS[i][0].x) > 890) continue;
      // Two bits per arc encode hidden, dim, lit, or completed.
      state |= (complete ? 3 : this.player.y > 460 ? 2 : 1) << (i * 2);
    }
    if (state === this.templeState) return;
    this.templeState = state;
    const g = this.art.clear();
    for (let i = 0; i < this.rows.length; i++) {
      const light = (state >> (i * 2)) & 3;
      if (!light) continue;
      const alpha = light === 3 ? 0.9 : light === 2 ? 0.65 : 0.16;
      const points = TEMPLE_ARCS[i];
      g.lineStyle(5, 0xffec94, alpha).beginPath().moveTo(points[0].x, points[0].y);
      for (let j = 1; j < points.length; j++) g.lineTo(points[j].x, points[j].y);
      g.strokePath();
      for (let j = 0; j < points.length; j++) g.fillStyle(0xfffac6, alpha).fillCircle(points[j].x, points[j].y, 8);
    }
  }

  private shoal() {
    const g = this.art;
    for (const squid of this.squids) {
      if (!squid.active || Math.abs(this.player.x - squid.x) > 740) continue;
      const direction = Math.sign(squid.body?.velocity.x || 1);
      for (let i = 0; i < 6; i++) {
        const x = squid.x + direction * (48 + i * 17);
        const y = squid.y + (i % 2 ? 1 : -1) * (52 - i * 6) + Math.sin(this.elapsed / 200 + i) * 5;
        g.fillStyle(0xfff7a0).fillEllipse(x, y, 18, 9)
          .fillTriangle(x - direction * 6, y, x - direction * 15, y - 6, x - direction * 15, y + 6)
          .fillStyle(0x18536d).fillCircle(x + direction * 4, y - 1, 2);
      }
    }
    if (Math.abs(this.player.x - 2940) < 130 && Math.abs((this.player.body?.bottom ?? 0) - 500) < 3) this.once(0, 0);
  }

  private fountain() {
    if (!this.jet?.body) return;
    // Read the real mover top, including its initial phase and any frame-rate changes.
    const top = this.jet.body.top;
    const near = Math.abs(this.player.x - this.jet.x) < 750;
    if (near) {
      const g = this.art;
      g.fillStyle(0x2abbde, 0.45).fillRect(4393, top, 154, 700 - top);
      for (let i = 0; i < 7; i++) {
        const x = 4404 + 22 * i;
        g.fillStyle(0xeeffff, 0.87).fillEllipse(x, top, 25, 12 + Math.sin(this.elapsed / 150 + i) * 6);
        const y = 700 - (this.elapsed / 6 + i * 47) % 350;
        if (y > top) g.lineStyle(2, 0xbdfffa).strokeCircle(x, y, 6);
      }
      for (let i = 0; i < LIFT_MARKS.length; i++) {
        const mark = LIFT_MARKS[i];
        g.fillStyle(top <= mark ? 0xffef9c : 0x436d84).fillEllipse(4570, mark, 30, 12);
        if (this.lastLiftTop > mark && top <= mark) this.note(2 - i);
      }
    }
    this.lastLiftTop = top;
  }

  destroy(): void { this.art.destroy(); }
}
