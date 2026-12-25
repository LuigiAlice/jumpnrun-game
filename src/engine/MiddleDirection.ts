import type Phaser from 'phaser';
import type { LevelData, StageEvent } from '../data/levels';
import { FOREST_ACORN, forestAcornPose } from '../data/levels/earlyScenes';
import { FOREST_HOLLOW_TRUNK } from '../data/levels/middleRoutes';

type Graphics = Phaser.GameObjects.Graphics;
type Sprite = Phaser.Physics.Arcade.Sprite;

// The scenes use the same contact-triggered side routes as StageEvents.
// Positions are relative to the authored trigger, so the landings stay legible.
export const MIDDLE_DIRECTION_IDS = [
  31, 33, 34, 35, 36, 37, 39, 40, 41, 42, 43, 45, 46, 47, 48,
  49, 51, 52, 53, 54, 56, 57, 59, 60,
] as const;

export function middleLanding(body: Phaser.Physics.Arcade.Body, target: StageEvent['targets'][number]) {
  const top = target.y - target.h / 2;
  return !!body.enable && (body.blocked.down || body.touching.down) &&
    body.right >= target.x - target.w / 2 && body.left <= target.x + target.w / 2 &&
    Math.abs(body.bottom - top) < 4;
}

/** A branch shakes for a full warning period before falling. Times use game time. */
export function branchMotion(age: number) {
  const phase = Math.max(0, age) % 3100;
  const fall = Math.max(0, Math.min(1, (phase - 900) / 420));
  return { phase, fall: fall * fall, warning: phase < 900, visible: phase < 1650 };
}

function overlapsTrigger(body: Phaser.Physics.Arcade.Body, event: StageEvent) {
  const r = event.trigger;
  return body.right >= r.x && body.left <= r.x + r.w &&
    body.bottom >= r.y && body.top <= r.y + r.h;
}

const TAU = Math.PI * 2;
const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** Local, themed illustrations accompany the playable side routes in worlds 6–10. */
export class MiddleDirection {
  private readonly art: Graphics;
  private readonly event: StageEvent;
  private readonly x: number;
  private readonly y: number;
  private elapsed = 0;
  private age = -1;
  private branchAge = -1;
  private branchHit = -1;
  private shellReward = false;
  private acornLanded = false;
  private readonly acornLanding?: {
    zone: Phaser.GameObjects.Zone;
    body: Phaser.Physics.Arcade.StaticBody;
    collider: Phaser.Physics.Arcade.Collider;
  };
  private readonly landed = new Set<number>();
  private destroyed = false;

  constructor(scene: Phaser.Scene, private readonly player: Sprite, private readonly level: LevelData,
    private readonly enemies: Phaser.Physics.Arcade.Group,
    private readonly note: (step: number) => void, private readonly hit: () => void,
    private readonly reward: () => void) {
    this.event = level.stageEvents![0];
    const trigger = this.event.trigger;
    this.x = trigger.x + trigger.w / 2;
    this.y = trigger.y + trigger.h;
    // Keep scenery behind enemies, the player and the edges of platforms.
    this.art = scene.add.graphics().setPosition(this.x, this.y).setDepth(-6);
    if (level.id === 31) {
      // The stopped acorn is a real one-way step into the optional branch.
      const zone = scene.add.zone(this.x + 35, this.y - 30, 22, 8);
      scene.physics.add.existing(zone, true);
      const body = zone.body as Phaser.Physics.Arcade.StaticBody;
      body.checkCollision.down = body.checkCollision.left = body.checkCollision.right = false;
      body.enable = false;
      const collider = scene.physics.add.collider(player, zone);
      this.acornLanding = { zone, body, collider };
    }
  }

  update(delta: number) {
    const body = this.player.body as Phaser.Physics.Arcade.Body | null;
    if (this.destroyed || !body?.enable) return;
    const dt = Math.max(0, delta);
    this.elapsed += dt;
    if (this.age < 0 && overlapsTrigger(body, this.event)) {
      this.age = 0;
      this.note(0);
    } else if (this.age >= 0) this.age += dt;

    if (this.acornLanding && this.age >= 1500) {
      this.acornLanding.body.enable = true;
      if (!this.acornLanded && (body.blocked.down || body.touching.down) &&
          Math.abs(body.bottom - (this.y - 34)) < 4 &&
          body.right >= this.x + 24 && body.left <= this.x + 46) {
        this.acornLanded = true;
        this.note(2);
      }
    }

    this.event.targets.forEach((target, i) => {
      if (this.age < 0 || this.landed.has(i) || !middleLanding(body, target)) return;
      this.landed.add(i);
      this.note((i + 1) % 4);
    });

    if (this.level.id === 36 && Math.abs(body.center.x - (this.x + 120)) < 420) {
      if (this.branchAge < 0) this.branchAge = 0;
      else this.branchAge += dt;
      const { phase, fall, warning } = branchMotion(this.branchAge);
      const cycle = Math.floor(this.branchAge / 3100);
      const branchX = this.x + 120;
      const branchY = this.y - 190 + fall * 175;
      if (!warning && fall < 1 && this.branchHit !== cycle &&
          body.right > branchX - 20 && body.left < branchX + 20 &&
          body.bottom > branchY - 12 && body.top < branchY + 12) {
        this.branchHit = cycle;
        this.hit();
      }
      // A soft leaf sound precedes each fall.
      if (phase < dt && this.branchAge > dt) this.note(1);
    }

    if (this.level.id === 35 && !this.shellReward) {
      const shell = (this.enemies.getChildren() as Sprite[]).find(e =>
        e.active && e.body?.enable && e.getData('state') === 'shell_moving' &&
        Math.abs(e.x - FOREST_HOLLOW_TRUNK.x) < 34 &&
        Math.abs(e.y - (FOREST_HOLLOW_TRUNK.top - 20)) < 35);
      if (shell) {
        this.shellReward = true;
        shell.setData('shellDir', (shell.body?.velocity.x ?? 0) > 0 ? 1 : -1)
          .setData('state', 'shell_idle').setData('shellTimer', 4000)
          .setData('noEdgeDetection', false).setVelocity(0, 0);
        this.note(3);
        this.reward();
      }
    }

    this.art.clear();
    if (this.level.id === 31 && this.age < 0) this.drawForestAcorn(body.center.x);
    if (Math.abs(body.center.x - this.x) > 1050) return;
    this.draw();
  }

  private drawForestAcorn(playerX: number): void {
    const pose = forestAcornPose(this.elapsed);
    if (Math.abs(playerX - pose.x) > 820) return;
    const x = pose.x - this.x, y = pose.y - this.y;
    if (!pose.landed) {
      for (let i = 0; i < 3; i++) {
        const progress = (this.elapsed / 520 + i / 3) % 1;
        this.art.fillStyle(i % 2 ? 0x9ebd66 : 0xe7d887, 0.8 - progress * 0.32)
          .fillEllipse(x + Math.sin(this.elapsed / 170 + i) * 11, y - 25 - progress * 24, 10, 5);
      }
    } else {
      for (let i = 0; i < 3; i++) {
        leaf(this.art, x - 27 - i * 13, y + 7 + Math.sin(this.elapsed / 180 + i) * 2, 6, 0x8cad55);
      }
    }
    acorn(this.art, x, y, 17, pose.angle);
  }

  private target(index: number) {
    const t = this.event.targets[Math.min(index, this.event.targets.length - 1)];
    return { x: t.x - this.x, y: t.y - t.h / 2 - this.y };
  }

  private draw() {
    const g = this.art;
    const time = this.elapsed / 1000;
    const u = this.age < 0 ? 0 : clamp(this.age / 1500);
    const first = this.target(0);
    const last = this.target(this.event.targets.length - 1);
    switch (this.level.id) {
      case 31: {
        const x = -115 + 150 * u;
        const y = -18 - 12 * Math.abs(Math.sin(u * TAU * 2)) * (1 - u);
        if (this.age >= 0) acorn(g, x, y, 16, u * TAU * 2);
        for (let i = 0; i < 5; i++) leaf(g, 14 + i * 19, -7 + i % 2 * 4, 9, 0x7f9d4b);
        break;
      }
      case 33:
        // Fireflies slip through the root chamber towards its next ledge.
        for (let i = 0; i < 9; i++) {
          const t = (time * 0.18 + i / 9) % 1;
          const x = -72 + t * (last.x + 118);
          const y = -42 + t * (last.y + 21) + 10 * Math.sin(time * 2 + i);
          glow(g, x, y, 3 + i % 2, 0xffe98a);
        }
        break;
      case 34:
        for (let i = 0; i < 2; i++) {
          const t = clamp(u * (i ? 0.65 : 1));
          const x = -32 + i * 56 + t * (i ? last.x : first.x);
          const y = -125 + t * (i ? 125 : 150) + Math.sin(t * TAU * 2) * 12;
          seed(g, x, y, time * (i ? 2 : 4) + i, i ? 0xceb06b : 0xe7bf6b);
        }
        break;
      case 35: {
        const x = FOREST_HOLLOW_TRUNK.x - this.x, y = FOREST_HOLLOW_TRUNK.top - this.y;
        trunk(g, x, y);
        if (this.shellReward) for (let i = 0; i < 5; i++) {
          acorn(g, x - 65 + i * 23, y - 28 - 17 * Math.abs(Math.sin(time * 3 + i)), 8, 0);
        }
        break;
      }
      case 36: {
        if (this.branchAge < 0) break;
        const { fall, warning, visible } = branchMotion(this.branchAge);
        if (!visible) break;
        const x = 120, y = -190 + fall * 175;
        if (warning) for (let i = 0; i < 5; i++) {
          leaf(g, x - 22 + i * 10, y + 12 + ((time * 45 + i * 17) % 35), 7, 0xc9743e);
        }
        g.lineStyle(15, 0x694334).lineBetween(x - 25, y - 4, x + 24, y + 5);
        g.lineStyle(5, 0xae7849).lineBetween(x - 18, y - 8, x + 15, y);
        leaf(g, x + 14, y - 9, 13, 0xba693b);
        if (warning) g.fillStyle(0x714833, 0.35).fillEllipse(x, -2, 52, 7);
        break;
      }
      case 37:
        g.fillStyle(0x657783).fillEllipse(0, 0, 92, 20);
        g.fillStyle(0x86c8cd).fillEllipse(0, -4, 76, 11);
        for (let i = 0; i < 5; i++) {
          const t = (time * 0.7 + i / 5) % 1;
          const dx = (i - 2) * 19 * t;
          const y = -9 - (28 + 85 * u) * 4 * t * (1 - t);
          g.lineStyle(2, 0x79c4d5, 0.65).lineBetween(dx * 0.9, y + 5, dx, y);
          g.fillStyle(0xc8f6f1).fillCircle(dx, y, 3);
        }
        break;
      case 39: {
        pipe(g, 10, -33, Math.max(90, last.x + 10));
        const x = 10 + u * (last.x - 10);
        bubble(g, x, -34, 12);
        g.lineStyle(4, 0x496b77).strokeEllipse(last.x, last.y - 6 - u * 22, 53, 13);
        break;
      }
      case 40:
        for (let i = 0; i < 3; i++) {
          const x = 35 + i * 95, y = -30 - i * 23;
          g.fillStyle(0x906451).fillRoundedRect(x - 12, y - 20, 24, 28, 4);
          const t = (time * 0.32 + i / 3) % 1;
          g.lineStyle(3, 0xb9a2a3, 0.8 - t * 0.55).strokeEllipse(x + 24 * t, y - 22 - 60 * t, 14 + 23 * t, 7 + 11 * t);
        }
        break;
      case 41:
        cart(g, -85 + u * (last.x + 65), -16);
        break;
      case 42:
        for (let i = 0; i < 3; i++) {
          const x = -85 + i * 116;
          g.lineStyle(2, 0x886f66).lineBetween(x, -116, x + 116, -104);
          const sway = Math.sin(time * 3 - i) * (5 + 13 * u);
          g.fillStyle(i % 2 ? 0xe58c86 : 0x74aabd).fillTriangle(x + 28, -112, x + 70, -108, x + 58 + sway, -75);
          g.fillStyle(0xffe7be).fillTriangle(x + 32, -110, x + 40, -110, x + 39 + sway, -85);
        }
        break;
      case 43: {
        const x = 25 + u * last.x, y = -17 + u * last.y;
        shell(g, x, y, 20, u);
        glow(g, x, y - 5, 5, 0xffe6a7);
        break;
      }
      case 46:
        for (let i = 0; i < 3; i++) {
          const t = (time * 0.13 + i / 3) % 1;
          const x = -80 + t * (last.x + 95);
          const y = -42 + t * (last.y - 12) - 25 * Math.sin(t * Math.PI);
          bird(g, x, y, Math.sin(time * 7 + i));
        }
        break;
      case 47:
      case 53:
        // Direction marks follow the real patrols, including their turns.
        for (const e of this.enemies.getChildren() as Sprite[]) {
          if (!e.active || !e.body?.enable || Math.abs(e.x - this.x) > 410) continue;
          if (this.level.id === 47 && e.getData('type') !== 'crab') continue;
          if (this.level.id === 53 && e.getData('type') !== 'robot') continue;
          const dir = Math.sign(e.body.velocity.x);
          if (!dir) continue;
          const x = e.x - this.x - dir * 22, y = e.y - this.y + 15;
          g.fillStyle(this.level.id === 47 ? 0xf2a275 : 0x8db6ce, 0.7)
            .fillTriangle(x, y - 5, x + dir * 13, y, x, y + 5);
        }
        break;
      case 51:
        for (let i = 0; i < 3; i++) {
          const x = 15 + i * 105;
          pipe(g, x, -20 - i * 14, 38);
          const t = (time * 0.56 + i * 0.28) % 1;
          if (t < 0.65) for (let j = 0; j < 4; j++) {
            g.fillStyle(0xd5e9e9, 0.46 * (1 - t))
              .fillEllipse(x + j * 3, -23 - i * 14 - t * 49 - j * 9, 10 + j * 4, 7 + j * 3);
          }
        }
        break;
      case 54:
        for (let i = 0; i < 3; i++) {
          const x = 5 + i * 100;
          const y = -73 + 22 * Math.max(0, Math.sin(time * 2.3 - i));
          g.fillStyle(0x657a8b).fillRect(x - 9, -140, 18, y + 140);
          g.fillStyle(0xb18a58).fillRoundedRect(x - 26, y, 52, 13, 3);
          if (u > 0) parcel(g, x, y + 25);
        }
        break;
      case 57:
        for (let i = 0; i < 3; i++) {
          const x = 15 + i * 100;
          pipe(g, x, -13 - i * 9, 32);
          const t = (time * 0.48 + i * 0.3) % 1;
          glow(g, x, -22 - i * 9 - 56 * Math.sin(t * Math.PI), 5, 0xff9d4e);
        }
        break;
      case 59:
        for (let i = 0; i < 22; i++) {
          const x = -100 + ((i * 43 + time * 54) % 490);
          const y = -28 - (i * 37 % 115) + 5 * Math.sin(time + i);
          g.lineStyle(2, 0xc49983, 0.43).lineBetween(x, y, x + 13, y - 2);
        }
        break;
      case 60:
        for (let i = 0; i < 4; i++) {
          const x = 10 + i * 85;
          const open = this.age < 0 ? 0 : clamp((this.age - i * 210) / 480);
          g.lineStyle(8, 0x533c48).beginPath().moveTo(x, -7)
            .lineTo(x + 9, -28).lineTo(x - 2, -46).lineTo(x + 12, -69).strokePath();
          if (open) g.lineStyle(3, 0xffae57, open).beginPath().moveTo(x, -7)
            .lineTo(x + 9, -28).lineTo(x - 2, -46).lineTo(x + 12, -69).strokePath();
        }
        break;
    }
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    if (this.acornLanding) {
      if (this.acornLanding.collider.world) this.acornLanding.collider.destroy();
      this.acornLanding.zone.destroy();
    }
    this.art.destroy();
  }
}

function glow(g: Graphics, x: number, y: number, r: number, color: number) {
  g.fillStyle(color, 0.19).fillCircle(x, y, r * 3)
    .fillStyle(color, 0.48).fillCircle(x, y, r * 1.8)
    .fillStyle(0xfff4c3).fillCircle(x, y, r);
}

function leaf(g: Graphics, x: number, y: number, r: number, color: number) {
  g.fillStyle(color).fillEllipse(x, y, r * 2, r)
    .lineStyle(1, 0xf2c579, 0.7).lineBetween(x - r / 2, y + 1, x + r / 2, y - 1);
}

function acorn(g: Graphics, x: number, y: number, r: number, angle: number) {
  g.fillStyle(0x73432e).fillCircle(x, y, r);
  g.fillStyle(0xd8984d).fillEllipse(x, y + r * 0.2, r * 1.55, r * 1.5);
  const dx = Math.sin(angle) * r * 0.25;
  g.fillStyle(0x785038).fillEllipse(x + dx, y - r * 0.42, r * 1.8, r * 0.7)
    .fillStyle(0xf4bf73).fillEllipse(x - r * 0.35, y + r * 0.05, r * 0.4, r * 0.65);
}

function seed(g: Graphics, x: number, y: number, a: number, color: number) {
  const dx = Math.cos(a) * 24, dy = Math.sin(a) * 13;
  g.lineStyle(5, color).lineBetween(x - dx, y - dy, x + dx, y + dy);
  g.fillStyle(0x8b603c).fillEllipse(x, y, 10, 15);
}

function trunk(g: Graphics, x: number, y: number) {
  g.fillStyle(0x79513d).fillRoundedRect(x - 26, y - 64, 52, 66, 17)
    .fillStyle(0xb27b4c).fillEllipse(x - 7, y - 31, 32, 57)
    .fillStyle(0x49332f).fillEllipse(x - 10, y - 26, 22, 40);
}

function pipe(g: Graphics, x: number, y: number, width: number) {
  g.fillStyle(0x415767).fillRoundedRect(x - 7, y - 9, width + 14, 18, 8)
    .fillStyle(0x8da1a7).fillRoundedRect(x, y - 5, width, 9, 4)
    .fillStyle(0xc5c6b7).fillRect(x + 7, y - 10, 6, 20);
}

function bubble(g: Graphics, x: number, y: number, r: number) {
  g.fillStyle(0x84d8d9, 0.65).fillCircle(x, y, r)
    .lineStyle(2, 0xd8fff0).strokeCircle(x, y, r)
    .fillStyle(0xffffff, 0.8).fillEllipse(x - r / 3, y - r / 2, r / 2, r / 3);
}

function cart(g: Graphics, x: number, y: number) {
  g.fillStyle(0x9b6244).fillRoundedRect(x - 29, y - 18, 58, 24, 5)
    .lineStyle(3, 0xd4a365).lineBetween(x - 26, y - 10, x + 26, y - 10);
  for (const dx of [-17, 17]) g.fillStyle(0x514b49).fillCircle(x + dx, y + 9, 7)
    .fillStyle(0xc5a06f).fillCircle(x + dx, y + 9, 3);
}

function shell(g: Graphics, x: number, y: number, r: number, open: number) {
  g.fillStyle(0xa66374).fillEllipse(x, y + 5, r * 2, r * 0.7)
    .fillStyle(0xf09d8c).fillEllipse(x, y - 3 - open * 8, r * 1.9, r * 0.8);
  for (let i = -2; i <= 2; i++) g.lineStyle(2, 0xffc7a6).lineBetween(x, y, x + i * r / 3, y - 9 - open * 8);
}

function bird(g: Graphics, x: number, y: number, wing: number) {
  g.lineStyle(4, 0xf4e7d0).beginPath().moveTo(x - 18, y - 3 - 10 * wing)
    .lineTo(x, y).lineTo(x + 17, y - 3 - 10 * wing).strokePath();
  g.fillStyle(0xffdf9a).fillEllipse(x + 2, y + 2, 10, 5);
}

function parcel(g: Graphics, x: number, y: number) {
  g.fillStyle(0x813e3f).fillRoundedRect(x - 20, y - 15, 40, 30, 5)
    .fillStyle(0xe56852).fillRoundedRect(x - 17, y - 13, 34, 25, 4)
    .fillStyle(0xffcb82).fillRect(x - 3, y - 13, 6, 25);
}

