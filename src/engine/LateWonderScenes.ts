import type Phaser from 'phaser';
import type { LevelData, Platform } from '../data/levels';
import { MotionTrace, type TracePoint } from './MotionTrace';

type Player = Phaser.Physics.Arcade.Sprite;
type Enemies = Phaser.Physics.Arcade.Group;
type Graphics = Phaser.GameObjects.Graphics;

interface Moment {
  readonly hasResponded?: boolean;
  update(delta: number): void;
  destroy(): void;
}

export function wispFacesPlayer(playerX: number, facingLeft: boolean, wispX: number): boolean {
  return (playerX < wispX) !== facingLeft;
}

export function orbitLanding(platforms: readonly Platform[], x: number, feet: number): number {
  return platforms.findIndex(platform => Math.abs(platform.x - x) <= platform.w / 2 &&
    Math.abs(platform.y - platform.h / 2 - feet) < 3);
}

export class LateWonderScenes {
  private constructor(private readonly moment: Moment) {}

  get hasResponded(): boolean { return this.moment.hasResponded ?? false; }

  static create(scene: Phaser.Scene, level: LevelData, player: Player, enemies: Enemies): LateWonderScenes | undefined {
    const moment = this.createMoment(scene, level, player, enemies);
    if (moment) return new LateWonderScenes(moment);
  }

  update(delta: number): void { this.moment.update(delta); }

  destroy(): void { this.moment.destroy(); }

  private static createMoment(scene: Phaser.Scene, level: LevelData, player: Player, enemies: Enemies): Moment | undefined {
    switch (level.id) {
      case 61: return galleryCarpet(scene, player);
      case 62: return mirrorGallery(scene, player, enemies);
      case 67: return excavationFossil(scene, player);
      case 68: return sunCourts(scene, player);
      case 69: return rollingColumn(scene, player);
      case 74: return canyonEcho(scene, player);
      case 79: return orbitTrail(scene, player);
      case 80: return orbitConstellation(scene, level, player);
      case 86: return drawbridge(scene, player);
      case 87: return dungeonCourts(scene, player);
      case 90: return bossCrest(scene, level, enemies);
      default: return undefined;
    }
  }
}

function galleryCarpet(scene: Phaser.Scene, player: Player): Moment {
  const g = scene.add.graphics().setDepth(7);
  const path = [
    { x: 830, y: 716 }, { x: 997, y: 716 }, { x: 1050, y: 616 }, { x: 1145, y: 616 },
    { x: 1260, y: 496 }, { x: 1345, y: 496 }, { x: 1468, y: 376 }, { x: 1594, y: 376 },
  ];
  const length = path.slice(1).reduce((value, point, index) =>
    value + Math.hypot(point.x - path[index].x, point.y - path[index].y), 0);
  let distance = 0;
  return {
    get hasResponded() { return distance > 0; },
    update(delta) {
      if (distance >= length || (distance === 0 && (player.x < 735 || player.x > 920 || player.y < 570))) return;
      distance = Math.min(length, distance + delta * 0.62);
      g.clear();
      let remaining = distance;
      for (let i = 1; i < path.length && remaining > 0; i++) {
        const from = path[i - 1], target = path[i];
        const span = Math.hypot(target.x - from.x, target.y - from.y);
        const t = Math.min(1, remaining / span);
        const x = from.x + (target.x - from.x) * t, y = from.y + (target.y - from.y) * t;
        g.lineStyle(7, 0x552c53).lineBetween(from.x, from.y, x, y);
        g.lineStyle(4, 0xc65d72).lineBetween(from.x, from.y, x, y);
        g.lineStyle(1, 0xffd394).lineBetween(from.x, from.y - 1, x, y - 1);
        if (t < 1 || i === path.length - 1) g.fillStyle(0xe29681).fillCircle(x, y, 6);
        remaining -= span;
      }
    },
    destroy() { g.destroy(); },
  };
}

export const COLUMN_DRUM = { startX: 2670, stopX: 3260, floor: 736, radius: 40, duration: 1600 };

function rollingColumn(scene: Phaser.Scene, player: Player): Moment {
  const { startX, stopX, floor, radius, duration } = COLUMN_DRUM;
  const g = scene.add.graphics().setDepth(-4).setPosition(startX, floor - radius);
  g.fillStyle(0x56464e).fillCircle(0, 0, radius);
  g.fillStyle(0xc0a189).fillCircle(-1, -1, radius - 4);
  g.lineStyle(3, 0x856855).strokeCircle(0, 0, radius - 8);
  for (let spoke = 0; spoke < 8; spoke++) {
    const angle = spoke * Math.PI / 4;
    g.fillStyle(0x7d6357).fillCircle(Math.sin(angle) * 24, Math.cos(angle) * 24, 4);
  }
  g.fillStyle(0xf7d18a).fillCircle(0, 0, 8);

  const landing = scene.add.zone(stopX, floor - radius * 2 + 8, radius * 2 - 10, 16);
  scene.physics.add.existing(landing, true);
  const body = landing.body as Phaser.Physics.Arcade.StaticBody;
  body.checkCollision.left = body.checkCollision.right = body.checkCollision.down = false;
  body.enable = false;
  const collider = scene.physics.add.collider(player, landing);
  let elapsed = 0;
  return {
    get hasResponded() { return elapsed > 0; },
    update(delta) {
      if (body.enable || (elapsed === 0 && (player.x < 2450 || player.x > startX + 120 || player.y < 515))) return;
      elapsed = Math.min(duration, elapsed + delta);
      const progress = elapsed / duration;
      const travelled = (stopX - startX) * (1 - (1 - progress) ** 1.25);
      g.setX(startX + travelled).setRotation(travelled / radius);
      if (elapsed === duration) {
        g.setDepth(4);
        body.enable = true;
      }
    },
    destroy() {
      if (collider.world) collider.destroy();
      landing.destroy();
      g.destroy();
    },
  };
}

function mirrorGallery(scene: Phaser.Scene, player: Player, enemies: Enemies): Moment {
  const mirrors = [
    { x: 805, y: 695, radius: 330 },
    { x: 2790, y: 388, radius: 350 },
  ];
  const glass = scene.add.graphics().setDepth(-7);
  const reflections = mirrors.map(() => scene.add.graphics().setDepth(-6).setVisible(false));
  for (const { x, y } of mirrors) {
    glass.fillStyle(0x2c223e).fillRoundedRect(x - 81, y - 61, 162, 122, 38);
    glass.fillStyle(0xb482a2).fillRoundedRect(x - 76, y - 56, 152, 112, 34);
    glass.fillStyle(0x302844).fillRoundedRect(x - 70, y - 50, 140, 100, 28);
    glass.fillStyle(0x65768e).fillRoundedRect(x - 66, y - 46, 132, 92, 25);
    glass.lineStyle(2, 0xcad9ec, 0.53).lineBetween(x - 53, y + 8, x - 19, y - 32);
    glass.lineStyle(2, 0xcad9ec, 0.36).lineBetween(x - 44, y + 10, x - 26, y - 11);
  }
  let responded = false;
  return {
    get hasResponded() { return responded; },
    update() {
      const ghosts = enemies.getChildren() as Player[];
      for (const [index, mirror] of mirrors.entries()) {
        const g = reflections[index];
        const nearPlayer = Math.abs(player.x - mirror.x) <= mirror.radius &&
          Math.abs(player.y - mirror.y) < 185;
        if (!nearPlayer) { g.setVisible(false); continue; }

        const ghost = ghosts.find(enemy => enemy.active && enemy.getData('type') === 'wisp' &&
          !enemy.getData('defeated') && Math.abs(enemy.x - mirror.x) <= mirror.radius &&
          Math.abs(enemy.y - mirror.y) < 170);
        if (!ghost) { g.setVisible(false); continue; }

        const x = mirror.x + (ghost.x - mirror.x) * 0.12;
        const y = mirror.y + (ghost.y - mirror.y) * 0.11;
        const shy = wispFacesPlayer(player.x, player.flipX, ghost.x);
        if (shy) responded = true;
        g.setVisible(true).clear();
        g.fillStyle(0xe7defa, 0.93).fillCircle(x, y, 17);
        g.fillStyle(0xd4c2eb, 0.9).fillEllipse(x - 9, y + 7, 18, 9);
        g.fillStyle(0x473857).fillEllipse(x - 5, y - 4, 3, shy ? 2 : 6);
        g.fillEllipse(x + 5, y - 4, 3, shy ? 2 : 6);
        g.fillEllipse(x, y + 6, shy ? 4 : 8, shy ? 2 : 7);
        if (shy) {
          g.fillStyle(0xf7e9fc).fillCircle(x - 7, y, 4).fillCircle(x + 7, y, 4);
        }
      }
    },
    destroy() {
      glass.destroy();
      for (const reflection of reflections) reflection.destroy();
    },
  };
}

function drawbridge(scene: Phaser.Scene, player: Player): Moment {
  const planks = scene.add.graphics().setDepth(-6).setPosition(820, 465);
  const chain = scene.add.graphics().setDepth(-7);
  for (let x = 0; x >= -105; x -= 21) {
    planks.fillStyle(0x754d51).fillRoundedRect(x - 20, -10, 21, 20, 3);
    planks.fillStyle(0xb28061).fillRect(x - 17, -8, 16, 7);
    planks.fillStyle(0xf9d28f).fillCircle(x - 14, -2, 2);
  }
  let elapsed = 0;
  const draw = (lift: number) => {
    const angle = 0.44 + 1.04 * lift;
    planks.setRotation(angle);
    chain.clear().lineStyle(3, 0xbf9ca3).lineBetween(835, 317, 820 - 101 * Math.cos(angle), 465 - 101 * Math.sin(angle));
    chain.fillStyle(0xf6bf91, 0.87).fillCircle(835, 317, 8);
    if (lift > 0) {
      chain.fillStyle(0xf8cd86, lift * 0.85).fillCircle(887, 440, 4);
      chain.fillStyle(0x91c4c7, lift * 0.9).fillCircle(978, 624, 5);
    }
  };
  draw(0);
  return {
    get hasResponded() { return elapsed > 0; },
    update(delta) {
      if (elapsed >= 490 || (elapsed === 0 && (player.x < 535 || player.x > 795 || player.y > 550))) return;
      elapsed = Math.min(490, elapsed + delta);
      draw(Math.sin(elapsed / 490 * Math.PI / 2));
    },
    destroy() { planks.destroy(); chain.destroy(); },
  };
}

function dungeonCourts(scene: Phaser.Scene, player: Player): Moment {
  const g = scene.add.graphics().setDepth(-16);
  const windows = [
    { left: 1750, right: 1970, top: 846, floor: 1050, color: 0xffdc96, style: 0 },
    { left: 2030, right: 2560, top: 950, floor: 1180, color: 0xffbc89, style: 1 },
    { left: 2620, right: 2840, top: 845, floor: 1060, color: 0xc9e0a8, style: 2 },
    { left: 3160, right: 3500, top: 600, floor: 820, color: 0xffe799, style: 3 },
    { left: 3200, right: 3700, top: 240, floor: 450, color: 0xffe799, style: 4 },
  ];
  let last = '';
  let elapsed = 0;
  let responded = false;
  const footprints = new Map<number, { x: number; y: number; window: number }>();
  return {
    get hasResponded() { return responded; },
    update(delta) {
      elapsed += delta;
      const visible = windows.filter(w => player.x >= w.left - 660 && player.x <= w.right + 660 && Math.abs(player.y - w.floor) < 590);
      const body = player.body;
      const lit = windows.findIndex(w => player.x >= w.left && player.x <= w.right &&
        !!body?.enable && (body.blocked.down || body.touching.down) && Math.abs(body.bottom - w.floor) < 5);
      if (lit >= 0 && body) {
        responded = true;
        // Keep the visited cells visible when the player returns along the gallery.
        const key = Math.floor(body.center.x / 25) + lit * 10000;
        footprints.set(key, { x: body.center.x, y: body.bottom, window: lit });
      }
      const signature = lit + ':' + visible.map(w => w.style).join(',');
      if (signature === last && elapsed < 75) return;
      last = signature;
      elapsed = 0;
      g.clear();
      for (const w of visible) {
        const x = (w.left + w.right) / 2;
        const brightest = windows[lit] === w;
        g.fillStyle(w.color, brightest ? 0.31 : 0.15).fillTriangle(x - 37, w.top, x + 48, w.floor, x + 158, w.floor);
        g.fillStyle(0x51435a).fillRoundedRect(x - 38, w.top - 35, 76, 84, 22);
        g.fillStyle(w.color, brightest ? 0.95 : 0.7).fillRoundedRect(x - 31, w.top - 28, 62, 70, 18);
        g.lineStyle(4, 0x51435a);
        for (let bar = -1; bar <= 1; bar++) {
          const offset = bar * 15;
          g.lineBetween(x + offset, w.top - 26, x + offset + (w.style % 2 ? 9 : 0), w.top + 42);
        }
        for (let rung = 0; rung <= w.style; rung++) {
          const y = w.top + 18 - rung * 12;
          g.lineBetween(x - 28, y, x + 28, y);
        }
      }
      for (const foot of footprints.values()) {
        if (!visible.includes(windows[foot.window])) continue;
        g.fillStyle(windows[foot.window].color, 0.6).fillEllipse(foot.x, foot.y - 3, 10, 4)
          .fillCircle(foot.x + 7, foot.y - 4, 2);
      }
    },
    destroy() { g.destroy(); },
  };
}

function bossCrest(scene: Phaser.Scene, level: LevelData, enemies: Enemies): Moment {
  const g = scene.add.graphics().setDepth(-8);
  const home = level.enemies.find(enemy => enemy.type === 'boss');
  const center = { x: home?.x ?? level.goal.x - 600, y: (home?.y ?? level.goal.y) - 150 };
  const openings = [0, 0, 0];
  let previousHp = -1;
  return {
    get hasResponded() { return previousHp < 3 && previousHp >= 0; },
    update(delta) {
      const boss = (enemies.getChildren() as Player[]).find(enemy => enemy.getData('type') === 'boss');
      const hp = boss && !boss.getData('defeated') ? (boss.getData('hp') ?? 3) as number : 0;
      let dirty = hp !== previousHp;
      previousHp = hp;
      for (let piece = 0; piece < openings.length; piece++) {
        if (piece < 3 - hp && openings[piece] < 1) {
          openings[piece] = Math.min(1, openings[piece] + delta / 620);
          dirty = true;
        }
      }
      if (!dirty) return;
      const { x, y } = center;
      g.clear();
      g.fillStyle(0x302c49).fillRoundedRect(x - 142, y - 143, 284, 258, 55);
      g.lineStyle(8, 0x8e779b).strokeRoundedRect(x - 132, y - 133, 264, 236, 50);
      const light = (openings[0] + openings[1] + openings[2]) / 3;
      g.fillStyle(0xffdc88, light * 0.36).fillEllipse(x, y - 12, 215, 196);
      if (hp === 0) {
        g.fillStyle(0xffd885, light * 0.12).fillTriangle(x - 88, y - 120, level.goal.x + 85, level.goal.y, x + 68, y + 76);
        g.fillStyle(0xffdf91, light * 0.24).fillEllipse(level.goal.x, level.goal.y - 78, 230, 160);
        g.lineStyle(8, 0xffdf91, light * 0.84).strokeRoundedRect(level.goal.x - 61, level.goal.y - 118, 122, 117, 36);
      }
      for (const [piece, progress] of openings.entries()) {
        if (progress >= 1) continue;
        const px = x + (piece - 1) * 56 + (piece - 1) * progress * 42;
        const py = y - 5 + (piece === 1 ? 0 : -17) + progress * progress * 200;
        g.fillStyle(0x57516b, 1 - progress).fillRoundedRect(px - 29, py - 83, 58, 166, 8);
        g.fillStyle(0xa395ad, 1 - progress).fillRoundedRect(px - 25, py - 79, 50, 146, 7);
        g.fillStyle(0x665b76, 1 - progress).fillTriangle(px - 22, py - 38, px, py - 63, px + 22, py - 38);
        g.fillStyle(0xc2adc1, 1 - progress).fillRect(px - 21, py + 6, 42, 5);
        if (progress > 0) for (let grain = 0; grain < 5; grain++) {
          g.fillStyle(0xffd092, 1 - progress).fillCircle(px + (grain - 2) * (18 + progress * 26), py - 58 - grain * 11, 2 + grain % 2);
        }
      }
    },
    destroy() { g.destroy(); },
  };
}

export const FOSSIL_RIBS = [
  { x: 1158, top: 817, width: 84 },
  { x: 1282, top: 742, width: 96 },
  { x: 1438, top: 665, width: 106 },
];

function excavationFossil(scene: Phaser.Scene, player: Player): Moment {
  const art = scene.add.graphics().setDepth(3);
  const landings: { zone: Phaser.GameObjects.Zone; collider: Phaser.Physics.Arcade.Collider }[] = [];
  art.fillStyle(0xc9ae80, 0.7).fillEllipse(1218, 876, 68, 8);
  let uncovered = false;
  return {
    get hasResponded() { return uncovered; },
    update() {
      const body = player.body;
      if (uncovered || !body?.enable || !(body.blocked.down || body.touching.down) ||
          body.center.x < 1100 || body.center.x > 1340 || Math.abs(body.bottom - 876) > 3) return;
      uncovered = true;
      art.clear().fillStyle(0x886452).fillEllipse(1218, 864, 92, 24);
      art.fillStyle(0xf0d5a2).fillEllipse(1218, 860, 87, 27);
      art.fillStyle(0x846657).fillEllipse(1236, 855, 15, 9);
      for (const { x, top, width } of FOSSIL_RIBS) {
        art.fillStyle(0x917261).fillRoundedRect(x - width / 2, top, width, 13, 6);
        art.fillStyle(0xffe0aa).fillRoundedRect(x - width / 2 + 2, top, width - 4, 9, 4);
        art.lineStyle(9, 0xceaa81).beginPath().moveTo(x - width * 0.36, top + 10)
          .lineTo(x - width * 0.14, top + 31).lineTo(x + width * 0.19, top + 35)
          .lineTo(x + width * 0.36, top + 15).strokePath();
        const zone = scene.add.zone(x, top + 6, width, 12);
        scene.physics.add.existing(zone, true);
        const rib = zone.body as Phaser.Physics.Arcade.StaticBody;
        rib.checkCollision.left = rib.checkCollision.right = rib.checkCollision.down = false;
        landings.push({ zone, collider: scene.physics.add.collider(player, zone) });
      }
    },
    destroy() {
      for (const { zone, collider } of landings) {
        if (collider.world) collider.destroy();
        zone.destroy();
      }
      art.destroy();
    },
  };
}

function sunCourts(scene: Phaser.Scene, player: Player): Moment {
  const g = scene.add.graphics().setDepth(-19);
  const arches = [
    { x: 730, top: 980, nextX: 865, nextY: 640 },
    { x: 1400, top: 965, nextX: 1580, nextY: 880 },
    { x: 2860, top: 982, nextX: 3250, nextY: 700 },
    { x: 3510, top: 983, nextX: 3725, nextY: 860 },
  ];
  let responded = false;
  return {
    get hasResponded() { return responded; },
    update() {
      g.clear();
      for (const arch of arches) {
        const distance = player.x - arch.x;
        if (Math.abs(distance) > 530) continue;
        const step = Math.max(0, Math.min(1, (distance + 260) / 420));
        const x = arch.x + (arch.nextX - arch.x) * step;
        const y = arch.top + (arch.nextY - arch.top) * step;
        const body = player.body;
        if (body?.enable && (body.blocked.down || body.touching.down) &&
            Math.abs(body.center.x - x) < 55 && Math.abs(body.bottom - y) < 10) responded = true;
        g.fillStyle(0xffe7a1, 0.17).fillTriangle(arch.x - 75, y - 190, x - 56, y, x + 58, y);
        g.fillStyle(0xffd87d, 0.36).fillEllipse(x, y - 6, 118, 22);
        g.fillStyle(0xffef9d, 0.56).fillEllipse(x, y - 9, 74, 10);
      }
    },
    destroy() { g.destroy(); },
  };
}

function canyonEcho(scene: Phaser.Scene, player: Player): Moment {
  const g = scene.add.graphics().setDepth(-12);
  const trace = new MotionTrace(1100, 40);
  let elapsed = 0;
  let jumpStart = -Infinity;
  let jumpEnd = -Infinity;
  let wasGrounded = false;
  let responded = false;
  return {
    get hasResponded() { return responded; },
    update(delta) {
      const body = player.body;
      g.clear();
      if (!body?.enable || !Number.isFinite(body.center?.x) || !Number.isFinite(body.center?.y) ||
          body.center.x < 610 || body.center.x > 3000) {
        trace.reset(); jumpStart = jumpEnd = -Infinity; wasGrounded = false; return;
      }
      elapsed += Math.max(0, delta);
      trace.update(body.center.x, body.center.y, delta);
      const grounded = Boolean(body?.blocked.down || body?.touching.down);
      if (wasGrounded && !grounded && body && body.velocity.y < -100 && player.x >= 610 && player.x <= 3000) {
        jumpStart = elapsed;
        jumpEnd = Infinity;
        responded = true;
      }
      if (grounded && !wasGrounded && jumpEnd === Infinity) jumpEnd = elapsed;
      wasGrounded = grounded;
      // Each wall answers with the actual jump arc, at a different delay.
      for (const [i, delay] of [175, 390].entries()) {
        const color = i ? 0xe3b6af : 0xffdfa1;
        let last: TracePoint | undefined;
        for (let tail = 5; tail >= 0; tail--) {
          const age = delay + tail * 36;
          const stamp = elapsed - age;
          const point = stamp >= jumpStart && stamp <= jumpEnd ? trace.atAge(age) : undefined;
          if (point && last) g.lineStyle(4, color, 0.15 + (5 - tail) * 0.075)
            .lineBetween(last.x, last.y, point.x, point.y);
          if (point && tail === 0) g.lineStyle(2, color, 0.7).strokeCircle(point.x, point.y, 9);
          last = point;
        }
      }
    },
    destroy() { g.destroy(); },
  };
}

function orbitTrail(scene: Phaser.Scene, player: Player): Moment {
  const g = scene.add.graphics().setDepth(-6);
  const ring = scene.add.graphics().setDepth(-8);
  ring.lineStyle(4, 0xffdf9a, 0.84).strokeCircle(610, 670, 28);
  ring.lineStyle(2, 0xfff2cf, 0.8).strokeCircle(610, 670, 22);
  ring.fillStyle(0xffe29b, 0.6).fillEllipse(610, 816, 85, 9);
  const trace = new MotionTrace(650, 55);
  let wasGrounded = true;
  let ringGlow = 0;
  let responded = false;
  return {
    get hasResponded() { return responded; },
    update(delta) {
      const body = player.body;
      g.clear();
      if (!body?.enable || !Number.isFinite(body.center?.x) || !Number.isFinite(body.center?.y)) {
        trace.reset(); return;
      }
      const grounded = body.blocked.down || body.touching.down;
      if (grounded) trace.reset();
      else {
        if (wasGrounded) trace.reset();
        trace.update(body.center.x, body.center.y, delta);
      }
      wasGrounded = grounded;
      ringGlow = Math.max(0, ringGlow - Math.max(0, delta));
      const points = trace.samples();
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1], b = points[i];
        const alpha = i / points.length;
        g.lineStyle(2, 0xffdd94, alpha * 0.6).lineBetween(a.x, a.y, b.x, b.y)
          .fillStyle(0xffedaa, alpha * 0.85).fillCircle(b.x, b.y, 1 + alpha * 2);
      }
      const p = points[points.length - 1];
      if (!grounded && p && Math.abs(Math.hypot(p.x - 610, p.y - 670) - 28) < 15) {
        ringGlow = 550;
        responded = true;
      }
      if (ringGlow > 0) {
        const alpha = ringGlow / 550;
        g.lineStyle(3, 0xfff0b5, alpha).strokeCircle(610, 670, 28 + (1 - alpha) * 18);
      }
    },
    destroy() { g.destroy(); ring.destroy(); },
  };
}

function orbitConstellation(scene: Phaser.Scene, level: LevelData, player: Player): Moment {
  const islands = level.platforms.filter(platform => platform.w >= 500).sort((a, b) => a.x - b.x);
  const seen = new Set<number>();
  const landings: { x: number; y: number }[] = [];
  const paths: { x: number; y: number }[][] = [];
  const trace = new MotionTrace(1600, 70);
  let lastLandingTime = -Infinity;
  const g = scene.add.graphics().setDepth(-13);
  return {
    get hasResponded() { return seen.size >= 2; },
    update(delta) {
      const body = player.body;
      if (body?.enable && Number.isFinite(body.center?.x) && Number.isFinite(body.bottom))
        trace.update(body.center.x, body.bottom - 16, delta);
      if (!body?.enable || !(body.blocked.down || body.touching.down)) return;
      const island = orbitLanding(islands, body.center.x, body.bottom);
      if (island < 0 || seen.has(island)) return;
      seen.add(island);
      const landing = { x: body.center.x, y: body.bottom - 16 };
      if (landings.length) {
        const previous = landings[landings.length - 1];
        const points = trace.samples().filter(p => p.time > lastLandingTime).map(({ x, y }) => ({ x, y }));
        paths.push([previous, ...points, landing]);
      }
      landings.push(landing);
      const points = trace.samples();
      lastLandingTime = points[points.length - 1]?.time ?? -Infinity;
      g.clear();
      for (const path of paths) {
        g.lineStyle(2, 0xc5d7f2, 0.7).beginPath().moveTo(path[0].x, path[0].y);
        for (const p of path.slice(1)) g.lineTo(p.x, p.y);
        g.strokePath();
      }
      for (const p of landings) g.fillStyle(0xffec9e, 0.85).fillCircle(p.x, p.y, 5);
    },
    destroy() { g.destroy(); },
  };
}
