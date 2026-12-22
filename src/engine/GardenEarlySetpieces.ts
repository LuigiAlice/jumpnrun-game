import type Phaser from 'phaser';
import type { LevelData } from '../data/levels';
import { standsOnMovingPlatform } from './MoverSupport';
import { findFormPocket, type FormPocket } from './TemporaryFormRules';

type Kind = 'fish' | 'floe' | 'storm';
type Body = Phaser.Physics.Arcade.Body;
type Player = Phaser.Physics.Arcade.Sprite;

export const EARLY_SETPIECES: Readonly<Record<number, Kind>> = { 15: 'fish', 20: 'floe', 29: 'storm' };
const NAMES: Record<Kind, string> = { fish: 'Riesenfisch', floe: 'Eisscholle', storm: 'Gewitterimpuls' };
const HINTS: Record<Kind, string> = {
  fish: 'Auf den Fisch springen und mit der Fontäne zum Stern gelangen',
  floe: 'Auf die Scholle springen und vor dem Schnee zum Stern fahren',
  storm: 'Im hellen Blitzkreis springen und den Stern erreichen',
};

export function stormCharged(ms: number): boolean {
  const phase = ((ms % 1600) + 1600) % 1600;
  return phase >= 850 && phase < 1250;
}

export function earlySetpieceMotion(kind: Kind, ms: number) {
  const t = Math.max(0, ms);
  if (kind === 'fish') return { x: 85 + 14 * Math.sin(t / 450), y: -27 + 3 * Math.sin(t / 230) };
  if (kind === 'floe') return { x: 68 + Math.min(166, t * 0.083), y: -24 + 3 * Math.sin(t / 280) };
  return { x: 130, y: 0 };
}

/**
 * Optional rooms entered with Down. The normal route remains untouched while
 * the room is closed. Every moving surface uses Arcade collision and carry.
 */
export class GardenEarlySetpieces {
  private readonly kind?: Kind;
  private readonly pocket?: FormPocket;
  private readonly art: Phaser.GameObjects.Graphics;
  private readonly label: Phaser.GameObjects.Text;
  private readonly platform?: Phaser.GameObjects.Rectangle;
  private readonly collider?: Phaser.Physics.Arcade.Collider;
  private active = false;
  private down = false;
  private jumpWasDown = false;
  private elapsed = 0;
  private rideTime = 0;
  private launched = false;
  private rewarded = false;
  private stormLaunch = false;
  private lastX = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly player: Player,
    level: LevelData,
    private readonly reward: (x: number, y: number) => void = () => {},
  ) {
    this.kind = EARLY_SETPIECES[level.id];
    this.pocket = this.kind ? findFormPocket(level) : undefined;
    this.art = scene.add.graphics().setDepth(7);
    this.label = scene.add.text(0, 0, '', {
      fontFamily: 'Trebuchet MS, sans-serif', fontSize: '15px',
      color: '#fff5ce', stroke: '#4b3860', strokeThickness: 4, align: 'center',
    }).setOrigin(0.5, 1).setDepth(12).setVisible(false);
    if (!this.pocket || !this.kind) return;
    if (this.kind !== 'storm') {
      const { x, floor } = this.pocket;
      this.platform = scene.add.rectangle(x + 85, floor - 27, this.kind === 'fish' ? 72 : 68, 12, 0xffffff)
        .setVisible(false);
      scene.physics.add.existing(this.platform, true);
      const body = this.platform.body as Phaser.Physics.Arcade.StaticBody;
      body.checkCollision.down = body.checkCollision.left = body.checkCollision.right = false;
      body.enable = false;
      this.collider = scene.physics.add.collider(player, this.platform);
    }
    this.draw();
  }

  get inRoom(): boolean { return this.active; }

  canInteract(): boolean {
    if (!this.pocket) return false;
    const b = this.player.body as Body | null;
    if (!b || Math.abs(b.bottom - this.pocket.floor) > 40) return false;
    const { x, width } = this.pocket;
    return this.active
      ? Math.abs(b.center.x - x - 25) < 26 || Math.abs(b.center.x - x - width + 18) < 30
      : Math.abs(b.center.x - x - 25) < 28;
  }

  /** Down edge enters or leaves the room. True means the caller skips movement. */
  interact(down: boolean): boolean {
    const pressed = down && !this.down;
    this.down = down;
    if (!this.active && this.pocket) {
      const b = this.player.body as Body;
      this.label.setVisible(Math.abs(b.center.x - this.pocket.x - 25) < 200 &&
        Math.abs(b.center.y - this.pocket.floor) < 160);
    }
    if (pressed && this.canInteract()) {
      if (this.active) this.leave(true);
      else {
        this.active = true;
        this.elapsed = this.rideTime = 0;
        this.launched = this.stormLaunch = this.jumpWasDown = false;
        this.lastX = 0;
        this.placePlatform();
        this.draw();
      }
      return true;
    }
    if (this.active && this.pocket) {
      const b = this.player.body as Body;
      if (b.center.x < this.pocket.x - 35 || b.center.x > this.pocket.x + this.pocket.width + 35 ||
          b.top > this.pocket.floor + 60) {
        this.leave(true);
        return true;
      }
    }
    return false;
  }

  private placePlatform(): void {
    if (!this.platform || !this.pocket || !this.kind) return;
    const pos = earlySetpieceMotion(this.kind, this.elapsed);
    this.platform.setPosition(this.pocket.x + pos.x, this.pocket.floor + pos.y);
    const b = this.platform.body as Phaser.Physics.Arcade.StaticBody;
    b.updateFromGameObject();
    b.enable = this.active;
  }

  /** Call after ordinary movement and jump handling, with game-time delta. */
  update(delta: number, jumpDown: boolean, jumped: boolean): void {
    if (!this.active || !this.pocket || !this.kind) return;
    const b = this.player.body as Body;
    const { x, floor } = this.pocket;
    let riding = false;
    if (this.platform) {
      const p = this.platform.body as Phaser.Physics.Arcade.StaticBody;
      riding = standsOnMovingPlatform(b, p, b.blocked.down || b.touching.down, b.velocity.y);
      this.lastX = this.platform.x;
      const lastY = this.platform.y;
      this.elapsed += Math.max(0, delta);
      this.placePlatform();
      if (riding) {
        this.player.x += this.platform.x - this.lastX;
        this.player.y += this.platform.y - lastY;
        this.rideTime += Math.max(0, delta);
      }
    } else this.elapsed += Math.max(0, delta);

    if (this.kind === 'fish') {
      if (riding && !this.launched) {
        this.launched = true;
        b.setVelocityY(-720);
      }
      if (this.launched && Math.hypot(b.center.x - x - 219, b.center.y - floor + 125) < 44) this.claim();
    } else if (this.kind === 'floe') {
      // The soft snow front returns a missed attempt safely to the entrance.
      const front = Math.min(300, -45 + this.elapsed * 0.074);
      if (b.center.x - x < front && this.elapsed > 1100) {
        this.resetAttempt();
        return;
      }
      if (this.rideTime >= 650 && b.center.x > x + 210 && riding) this.claim();
    } else {
      const nearRing = Math.abs(b.center.x - x - 130) < 34;
      if (jumped && jumpDown && !this.jumpWasDown && nearRing && stormCharged(this.elapsed)) {
        b.setVelocityY(-1100);
        this.stormLaunch = true;
      }
      if (this.stormLaunch && Math.hypot(b.center.x - x - 225, b.center.y - floor + 160) < 50) this.claim();
    }
    this.jumpWasDown = jumpDown;
    this.draw();
  }

  private resetAttempt(): void {
    if (!this.pocket) return;
    this.elapsed = this.rideTime = 0;
    this.launched = this.stormLaunch = false;
    this.returnTo(this.pocket.x + 25);
    this.placePlatform();
    this.draw();
  }

  private returnTo(x: number): void {
    if (!this.pocket) return;
    const b = this.player.body as Body;
    const half = b.halfHeight;
    b.reset(x, this.pocket.floor - half - 2);
    b.updateFromGameObject();
    b.prev.copy(b.position);
    b.prevFrame.copy(b.position);
  }

  leave(returnToFloor: boolean): void {
    if (!this.pocket) return;
    this.active = false;
    if (this.platform) (this.platform.body as Phaser.Physics.Arcade.StaticBody).enable = false;
    if (returnToFloor) {
      const b = this.player.body as Body;
      const right = b.center.x > this.pocket.x + this.pocket.width / 2;
      this.returnTo(this.pocket.x + (right ? this.pocket.width - 18 : 25));
    }
    this.draw();
  }

  private claim(): void {
    if (this.rewarded || !this.pocket) return;
    this.rewarded = true;
    this.reward(this.pocket.x + 220, this.pocket.floor - 90);
  }

  private draw(): void {
    const g = this.art;
    g.clear();
    if (!this.pocket || !this.kind) { this.label.setVisible(false); return; }
    const { x, floor: y, width } = this.pocket;
    const { kind } = this;
    const color = kind === 'fish' ? 0x72d9e8 : kind === 'floe' ? 0xa2e9ff : 0xe9a1ff;
    const b = this.player.body as Body | null;
    this.label.setVisible(this.active || !!b && Math.abs(b.center.x - x - 25) < 200 &&
      Math.abs(b.center.y - y) < 160);
    g.fillStyle(0x453766, 0.85).fillRoundedRect(x + 6, y - 65, 38, 63, 16);
    g.lineStyle(3, color, 1).strokeRoundedRect(x + 6, y - 65, 38, 63, 16);
    g.fillStyle(color, 1).fillCircle(x + 25, y - 42, 10)
      .fillTriangle(x + 18, y - 24, x + 32, y - 24, x + 25, y - 15);
    if (!this.active) {
      this.label.setPosition(x + 25, y - 70).setText('↓ ' + NAMES[kind]);
      return;
    }
    g.fillStyle(color, 0.12).fillRoundedRect(x + 52, y - 248, width - 56, 246, 20);
    const targetY = y - (kind === 'fish' ? 125 : kind === 'floe' ? 55 : 160);
    const targetX = x + (kind === 'floe' ? 230 : 225);
    g.fillStyle(this.rewarded ? 0x83dc9e : 0xffdb73, 0.3).fillCircle(targetX, targetY, 20);
    g.lineStyle(3, this.rewarded ? 0x83dc9e : 0xffdb73, 1).strokeCircle(targetX, targetY, 15);
    g.fillStyle(0xffe6a0, 1).fillCircle(targetX, targetY, 6);
    if (kind === 'fish' && this.platform) {
      const fx = this.platform.x, fy = this.platform.y;
      // The fountain rises from the fish's mouth.
      g.fillStyle(0x62dce9, 0.4).fillRoundedRect(fx + 19, fy - 85, 15, 80, 8);
      for (let i = 0; i < 5; i++) {
        const py = fy - 12 - ((this.elapsed * 0.08 + i * 18) % 80);
        g.fillStyle(0xc9f9ff, 0.9).fillCircle(fx + 26 + Math.sin(i * 3) * 5, py, 3);
      }
      g.fillStyle(0x42aebd, 1).fillEllipse(fx, fy, 75, 35)
        .fillTriangle(fx - 30, fy, fx - 51, fy - 17, fx - 51, fy + 17);
      g.fillStyle(0xfaf0cd, 1).fillCircle(fx + 23, fy - 5, 8);
      g.fillStyle(0x374963, 1).fillCircle(fx + 25, fy - 5, 3);
    } else if (kind === 'floe' && this.platform) {
      const fx = this.platform.x, fy = this.platform.y;
      const front = x + Math.min(300, -45 + this.elapsed * 0.074);
      if (front > x) {
        g.fillStyle(0xe4f6ff, 0.8).fillRoundedRect(x, y - 28, front - x, 28, 12);
        for (let i = 0; i < 4; i++) g.fillStyle(0xffffff, 0.9)
          .fillCircle(front - 7 - i * 10, y - 20 - 7 * Math.sin(this.elapsed / 150 + i), 8);
      }
      g.fillStyle(0x80c7e4, 1).fillRoundedRect(fx - 34, fy - 6, 68, 18, 8);
      g.fillStyle(0xe1f8ff, 1).fillRoundedRect(fx - 34, fy - 7, 68, 9, 6);
    } else if (kind === 'storm') {
      const ready = stormCharged(this.elapsed);
      g.lineStyle(4, ready ? 0xffee8e : 0xb9a7ff, 1).strokeCircle(x + 130, y - 30, 25);
      g.fillStyle(ready ? 0xffee8e : 0xb9a7ff, 1)
        .fillTriangle(x + 135, y - 49, x + 119, y - 26, x + 132, y - 26)
        .fillTriangle(x + 132, y - 33, x + 126, y - 13, x + 142, y - 33);
    }
    g.lineStyle(3, 0x93e2b2, 1).strokeRoundedRect(x + width - 36, y - 52, 30, 50, 12);
    this.label.setPosition(x + width / 2, Math.max(28, y - 251))
      .setText(this.rewarded ? NAMES[kind] + ' · geschafft! · ↓ zurück' : HINTS[kind] + ' · ↓ zurück');
  }

  destroy(): void {
    this.active = false;
    if (this.collider?.world) this.collider.destroy();
    this.platform?.destroy();
    this.art.destroy();
    this.label.destroy();
  }
}
