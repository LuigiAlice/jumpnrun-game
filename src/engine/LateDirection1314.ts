import type Phaser from 'phaser';
import type { LevelData, Platform, WindZone } from '../data/levels';

type Player = Phaser.Physics.Arcade.Sprite;
type Graphics = Phaser.GameObjects.Graphics;
type WindStates = ReadonlyMap<object, { last: number; gusts: number }>;

export const CANYON_SPACE_DIRECTION_IDS = [73, 75, 76, 77, 78, 81, 82, 83, 84] as const;
const CLIMB = [
  { x: 1630, top: 710 }, { x: 1370, top: 620 }, { x: 1630, top: 530 },
  { x: 1370, top: 440 }, { x: 1630, top: 350 },
];
const ANTENNAS = [{ x: 2815, top: 208 }, { x: 3250, top: 248 }, { x: 4100, top: 280 }];
const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** Reflect the same gust direction and timer that drives the actual wind zone. */
export function windCue(time: number, zone: WindZone, state?: { last: number; gusts: number }) {
  if (!state) return { direction: 1, pulse: 0, warning: 0 };
  const age = Math.max(0, time - state.last);
  if (!state.gusts) return { direction: 1, pulse: 0, warning: clamp((age - ((zone.intervalMs ?? 3000) - 550)) / 550) };
  const direction = state.gusts % 2 ? 1 : -1;
  return {
    direction: age < 420 ? direction : -direction,
    pulse: clamp(1 - age / 420),
    warning: clamp((age - ((zone.intervalMs ?? 3000) - 550)) / 550),
  };
}

export function landedOnMark(body: Phaser.Physics.Arcade.Body, mark: { x: number; top: number }, width = 110) {
  return !!body.enable && (body.blocked.down || body.touching.down) &&
    body.right >= mark.x - width / 2 && body.left <= mark.x + width / 2 &&
    Math.abs(body.bottom - mark.top) < 4;
}

/** Directional scenery is driven by actual landings, enemies and wind state.
 * It remains behind the collision silhouettes. */
export class LateDirection1314 {
  private readonly art: Graphics;
  private elapsed = 0;
  private readonly visited = new Set<number>();
  private opened = 0;
  private chipAge = 1000;
  private chipTarget = 0;
  private readonly returning = new WeakMap<Player, boolean>();
  private readonly impacts: { x: number; y: number; age: number }[] = [];
  private readonly floorBins = new Map<number, Platform[]>();
  private readonly crumbles: Platform[];
  private responded = false;
  private destroyed = false;

  get hasResponded(): boolean { return this.responded; }

  constructor(scene: Phaser.Scene, private readonly player: Player, private readonly level: LevelData,
    private readonly enemies: Phaser.Physics.Arcade.Group, private readonly note: (step: number) => void = () => {}) {
    this.art = scene.add.graphics().setDepth(-12);
    this.crumbles = level.id === 84 ? level.platforms.filter(p => p.crumble) : [];
    if ([77, 78, 83].includes(level.id)) {
      for (const p of level.platforms) {
        if (p.type === 'lava') continue;
        const first = Math.floor((p.x - p.w / 2) / 256);
        const last = Math.floor((p.x + p.w / 2) / 256);
        for (let bin = first; bin <= last; bin++) {
          const platforms = this.floorBins.get(bin);
          if (platforms) platforms.push(p);
          else this.floorBins.set(bin, [p]);
        }
      }
    }
  }

  update(delta: number, time = this.elapsed + delta, windStates?: WindStates, keysCollected = 0): void {
    const body = this.player.body as Phaser.Physics.Arcade.Body | null;
    if (this.destroyed || !body?.enable) return;
    this.elapsed += Math.max(0, delta);
    const g = this.art.clear();
    switch (this.level.id) {
      case 73: this.flake(body.center.x, g); break;
      case 75: this.feathers(time, windStates, g); break;
      case 76: this.climb(body, delta, g); break;
      case 77: this.eagles(time, g); break;
      case 78: this.rockfall(delta, g); break;
      case 81: this.circuit(body.center.x, keysCollected, g); break;
      case 82: this.antennas(body, g); break;
      case 83: this.formation(g); break;
      case 84: this.nova(g); break;
    }
  }

  private flake(playerX: number, g: Graphics) {
    // The lip swings aside as the player approaches the key chamber.
    this.opened = Math.max(this.opened, clamp((playerX - 3970) / 300));
    if (this.opened >= 1 && playerX <= 4550) this.responded = true;
    const a = this.opened * Math.PI * 0.39;
    const hingeX = 4330, hingeY = 782;
    const tipX = hingeX + 140 * Math.cos(a), tipY = hingeY - 140 * Math.sin(a);
    g.fillStyle(0x75483c).fillTriangle(hingeX, hingeY, tipX, tipY, tipX + 18, tipY + 27);
    g.fillStyle(0xb87550).fillTriangle(hingeX + 3, hingeY - 5, tipX - 3, tipY - 8, tipX + 12, tipY + 14);
    g.lineStyle(3, 0xf0b77a).lineBetween(hingeX, hingeY - 4, tipX - 3, tipY - 8);
    if (this.opened > 0) {
      g.fillStyle(0xffda83, 0.17 * this.opened).fillTriangle(4450, 780, 4520, 935, 4650, 935);
    }
  }

  private feathers(time: number, states: WindStates | undefined, g: Graphics) {
    for (const zone of this.level.windZones ?? []) {
      if (Math.abs(this.player.x - zone.x - zone.w / 2) > zone.w / 2 + 680) continue;
      const { direction, pulse, warning } = windCue(time, zone, states?.get(zone));
      const body = this.player.body as Phaser.Physics.Arcade.Body;
      if (pulse > 0 && body.center.x >= zone.x && body.center.x <= zone.x + zone.w &&
          body.center.y >= zone.y && body.center.y <= zone.y + zone.h) this.responded = true;
      const strength = Math.max(pulse, warning * 0.55);
      for (let i = 0; i < 10; i++) {
        const cycle = (this.elapsed / 2200 + i / 10) % 1;
        const x = zone.x + zone.w * (direction > 0 ? cycle : 1 - cycle);
        const y = zone.y + zone.h * (0.25 + 0.055 * (i % 5)) + Math.sin(cycle * Math.PI * 2 + i) * 11;
        g.lineStyle(2, 0xf3d8a4, 0.35 + strength * 0.5).lineBetween(x - direction * 13, y + 5, x + direction * 12, y - 5);
        g.fillStyle(0xe4c89d, 0.6).fillTriangle(x, y, x + direction * 12, y - 5, x + direction * 5, y + 4);
        if (pulse > 0.2) g.lineStyle(2, 0xffe6bc, pulse * 0.6).lineBetween(x - direction * 31, y + 6, x - direction * 17, y + 6);
      }
    }
  }

  private climb(body: Phaser.Physics.Arcade.Body, delta: number, g: Graphics) {
    const index = CLIMB.findIndex(mark => landedOnMark(body, mark));
    if (index >= 0 && !this.visited.has(index)) {
      this.responded = true;
      this.visited.add(index);
      this.chipAge = 0;
      this.chipTarget = Math.min(index + 1, CLIMB.length - 1);
      this.note(index % 4);
    }
    this.chipAge += Math.max(0, delta);
    if (this.chipAge > 850) return;
    const mark = CLIMB[this.chipTarget], t = this.chipAge / 850;
    for (let i = 0; i < 6; i++) {
      const x = mark.x + (i - 2.5) * 9 + Math.sin(i * 3) * t * 9;
      const y = mark.top - 65 + t * t * 65 - i * 4;
      g.fillStyle(0xd58c62, 1 - t).fillTriangle(x - 3, y, x + 3, y + 2, x, y + 7);
    }
  }

  private eagles(time: number, g: Graphics) {
    for (const enemy of this.enemies.getChildren() as Player[]) {
      if (!enemy.active || enemy.getData('type') !== 'owl' || Math.abs(enemy.x - this.player.x) > 760) continue;
      const since = Math.max(0, time - (enemy.getData('lastEggTime') || 0));
      const warning = clamp((since - 2300) / 700);
      if (warning > 0 && Math.abs(enemy.x - this.player.x) < 160) this.responded = true;
      const floor = this.floorBelow(enemy.x, enemy.y);
      if (floor === undefined) continue;
      g.fillStyle(0x633f44, 0.17 + warning * 0.24).fillEllipse(enemy.x, floor - 2, 34 + warning * 14, 8);
      if (warning > 0) {
        g.lineStyle(3, 0xffcd86, warning).strokeEllipse(enemy.x, floor - 3, 24 + warning * 25, 8);
        g.fillStyle(0xffe2a2, warning).fillEllipse(enemy.x, enemy.y + 21, 10, 14);
      }
    }
  }

  private floorBelow(x: number, y: number) {
    let floor = Infinity;
    const platforms = this.floorBins.get(Math.floor(x / 256));
    if (!platforms) return undefined;
    for (const p of platforms) {
      const top = p.y - p.h / 2;
      if (Math.abs(p.x - x) <= p.w / 2 && top > y + 15) floor = Math.min(floor, top);
    }
    return Number.isFinite(floor) ? floor : undefined;
  }

  private rockfall(delta: number, g: Graphics) {
    for (const enemy of this.enemies.getChildren() as Player[]) {
      if (!enemy.active || enemy.getData('type') !== 'falling_stump') continue;
      const returning = !!enemy.getData('isReturning');
      if (returning && !this.returning.get(enemy)) {
        const floor = this.floorBelow(enemy.x, enemy.y - 36) ?? enemy.y + 24;
        this.impacts.push({ x: enemy.x, y: floor, age: 0 });
        if (Math.abs(enemy.x - this.player.x) < 700) { this.responded = true; this.note(0); }
      }
      this.returning.set(enemy, returning);
    }
    for (let i = this.impacts.length - 1; i >= 0; i--) {
      const impact = this.impacts[i];
      impact.age += Math.max(0, delta);
      if (impact.age > 750) { this.impacts.splice(i, 1); continue; }
      const t = impact.age / 750;
      for (const dir of [-1, 1]) {
        g.lineStyle(4, 0xefab73, 1 - t).beginPath().moveTo(impact.x, impact.y - 3)
          .lineTo(impact.x + dir * 34 * t, impact.y - 7)
          .lineTo(impact.x + dir * 65 * t, impact.y - 2)
          .lineTo(impact.x + dir * 100 * t, impact.y - 6).strokePath();
      }
    }
  }

  private circuit(playerX: number, keysCollected: number, g: Graphics) {
    const key = this.level.keys?.[0], door = this.level.doors?.[0];
    if (!key || !door || playerX < 2700 || playerX > 7600) return;
    const points = [
      { x: key.x, y: key.y + 22 }, { x: key.x + 115, y: key.y + 70 },
      { x: door.x - 100, y: door.y - 85 }, { x: door.x, y: door.y },
    ];
    const power = keysCollected > 0 ? 1 : 0;
    if (power) this.responded = true;
    g.lineStyle(5, 0x536879).beginPath().moveTo(points[0].x, points[0].y);
    for (const p of points.slice(1)) g.lineTo(p.x, p.y);
    g.strokePath();
    for (const [i, p] of points.entries()) {
      g.fillStyle(i / points.length < power ? 0xffca70 : 0x9bafb4).fillCircle(p.x, p.y, 5);
    }
  }

  private antennas(body: Phaser.Physics.Arcade.Body, g: Graphics) {
    for (const [i, a] of ANTENNAS.entries()) {
      if (Math.abs(body.center.x - a.x) > 620) continue;
      if (!this.visited.has(i) && landedOnMark(body, a, i === 0 ? 160 : i === 1 ? 400 : 600)) {
        this.responded = true;
        this.visited.add(i);
        this.note(i + 1);
      }
      const turn = clamp((body.center.x - a.x + 360) / 720);
      const x = a.x, y = a.top - 38;
      g.lineStyle(5, 0x819bb0).lineBetween(x, a.top, x, y);
      g.lineStyle(4, this.visited.has(i) ? 0xffe5a0 : 0x9fc3d1)
        .lineBetween(x - 18 + turn * 6, y - 12, x + 18 + turn * 6, y + 1);
      g.lineStyle(2, 0x9fc3d1, 0.75).strokeEllipse(x + turn * 10, y - 6, 40, 15);
      if (this.visited.has(i)) g.fillStyle(0xffeb9c, 0.28).fillCircle(x, y, 22);
    }
  }

  private formation(g: Graphics) {
    for (const enemy of this.enemies.getChildren() as Player[]) {
      if (!enemy.active || enemy.getData('type') !== 'ufo' || Math.abs(enemy.x - this.player.x) > 780) continue;
      const floor = this.floorBelow(enemy.x, enemy.y);
      if (floor === undefined) continue;
      const body = this.player.body as Phaser.Physics.Arcade.Body;
      if (Math.abs(body.center.x - enemy.x) < 42 && body.bottom >= enemy.y && body.top <= floor)
        this.responded = true;
      g.fillStyle(0x6ce1dc, 0.09).fillTriangle(enemy.x - 10, enemy.y + 8, enemy.x - 42, floor - 3, enemy.x + 42, floor - 3);
      g.lineStyle(2, 0x9cf3e7, 0.47).strokeEllipse(enemy.x, floor - 3, 85, 10);
    }
  }

  private nova(g: Graphics) {
    const core = { x: 5800, y: 368 };
    const t = (this.elapsed % 4400) / 4400;
    const r = 50 + t * 2200;
    g.lineStyle(8, 0xa999ec, (1 - t) * 0.32).strokeEllipse(core.x, core.y + 80, r * 2, r * 0.58);
    for (const p of this.crumbles) {
      if (Math.abs(p.x - this.player.x) > 800) continue;
      const top = p.y - p.h / 2;
      const light = clamp(1 - Math.abs(Math.abs(p.x - core.x) - r) / 180);
      const body = this.player.body as Phaser.Physics.Arcade.Body;
      if (light > 0 && landedOnMark(body, { x: p.x, top }, p.w)) this.responded = true;
      g.lineStyle(3, 0xcbb4f2, 0.48 + light * 0.45).beginPath().moveTo(p.x - 15, top + 2)
        .lineTo(p.x - 5, top + 8).lineTo(p.x + 3, top + 4).lineTo(p.x + 12, top + 12).strokePath();
    }
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.impacts.length = 0;
    this.art.destroy();
  }
}
