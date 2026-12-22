import type Phaser from 'phaser';
import type { LevelData } from '../data/levels';
import {
  FORM_LEVELS, findFormPocket, formScale, stepFormMotion,
  type FormDefinition, type FormPocket, type TemporaryForm,
} from './TemporaryFormRules';

type Player = Phaser.Physics.Arcade.Sprite;
type Body = Phaser.Physics.Arcade.Body;
type Fixture = Phaser.GameObjects.Rectangle;

const COLORS: Record<TemporaryForm, number> = {
  bee: 0xffc64b, glider: 0xffa260, mini: 0x94df93, frog: 0x64d9a1,
  ghost: 0xb9a7ff, roll: 0xe7a075, bubble: 0x79dfff, giant: 0xf2ba62,
};

/**
 * Optional, returnable practice rooms. No fixture is enabled in the ordinary
 * level. Enter and leave with Down (or the context button on touch devices).
 */
export class TemporaryForms {
  private readonly definition?: FormDefinition;
  private readonly pocket?: FormPocket;
  private readonly art: Phaser.GameObjects.Graphics;
  private readonly label: Phaser.GameObjects.Text;
  private readonly fixtures: Fixture[] = [];
  private readonly colliders: Phaser.Physics.Arcade.Collider[] = [];
  private active = false;
  private down = false;
  private flaps = 0;
  private wasJumpDown = false;
  private progress = 0;
  private glided = false;
  private swam = false;
  private rewarded = false;
  private wall?: Fixture;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly player: Player,
    level: LevelData,
    private readonly large: () => boolean,
    private readonly reward: (x: number, y: number) => void = () => {},
  ) {
    this.definition = FORM_LEVELS[level.id];
    this.pocket = this.definition ? findFormPocket(level) : undefined;
    this.art = scene.add.graphics().setDepth(8);
    this.label = scene.add.text(0, 0, '', {
      fontFamily: 'Trebuchet MS, sans-serif', fontSize: '15px',
      color: '#fff5ce', stroke: '#4b3860', strokeThickness: 4, align: 'center',
    }).setOrigin(0.5, 1).setDepth(12).setVisible(false);
    if (!this.pocket || !this.definition) return;
    if (this.definition.form === 'mini' || this.definition.form === 'roll') {
      // A low roof makes the smaller silhouette useful while leaving the
      // main route completely unchanged when the room is closed.
      this.fixture(160, -50, 110, 42);
    } else if (this.definition.form === 'ghost') {
      this.wall = this.fixture(165, -66, 28, 132);
    } else if (this.definition.form === 'giant') {
      this.wall = this.fixture(165, -48, 30, 96, true);
    }
    this.draw();
  }

  private fixture(dx: number, dy: number, width: number, height: number, breakable = false): Fixture {
    const p = this.pocket!;
    const object = this.scene.add.rectangle(p.x + dx, p.floor + dy, width, height, 0xffdf8f)
      .setVisible(false);
    this.scene.physics.add.existing(object, true);
    const body = object.body as Phaser.Physics.Arcade.StaticBody;
    body.enable = false;
    this.fixtures.push(object);
    this.colliders.push(this.scene.physics.add.collider(this.player, object, () => {
      if (!breakable || !this.active || this.rewarded) return;
      const playerBody = this.player.body as Body;
      if (Math.abs(playerBody.center.y - object.y) > height / 2) return;
      this.progress = 1;
      body.enable = false;
      object.setVisible(false);
      this.claim();
    }));
    return object;
  }

  get inForm(): boolean { return this.active; }

  /** Whether the Down context action is available at the player's feet. */
  canInteract(): boolean {
    if (!this.pocket) return false;
    const body = this.player.body as Body | null;
    if (!body) return false;
    const { x, floor, width } = this.pocket;
    const nearFloor = Math.abs(body.bottom - floor) < 38;
    if (!nearFloor) return false;
    return this.active
      ? Math.abs(body.center.x - (x + width - 18)) < 30 || Math.abs(body.center.x - (x + 25)) < 25
      : Math.abs(body.center.x - (x + 25)) < 28;
  }

  /** Returns true on a room transition, so the caller can skip normal input. */
  interact(down: boolean): boolean {
    const pressed = down && !this.down;
    this.down = down;
    if (!this.active && this.pocket && this.definition) {
      const body = this.player.body as Body;
      this.label.setVisible(Math.abs(body.center.x - this.pocket.x - 25) < 200 &&
        Math.abs(body.center.y - this.pocket.floor) < 160);
    }
    if (pressed && this.canInteract()) {
      if (this.active) this.leave(true);
      else this.enter();
      return true;
    }
    if (this.active && this.pocket) {
      const body = this.player.body as Body;
      const { x, width, floor } = this.pocket;
      if (body.center.x < x - 35 || body.center.x > x + width + 35 || body.top > floor + 60) {
        this.leave(true);
        return true;
      }
    }
    return false;
  }

  private enter(): void {
    if (!this.pocket || !this.definition) return;
    this.active = true;
    this.flaps = 0;
    this.wasJumpDown = false;
    this.progress = this.rewarded ? 2 : 0;
    this.glided = false;
    this.swam = false;
    for (const fixture of this.fixtures) {
      const body = fixture.body as Phaser.Physics.Arcade.StaticBody;
      body.enable = !(fixture === this.wall && this.rewarded && this.definition.form === 'giant');
      // Only ghost form can pass through the marked wall.
      body.checkCollision.none = fixture === this.wall && this.definition.form === 'ghost';
    }
    this.resize(formScale(this.definition.form));
    this.draw();
  }

  /**
   * Change the Arcade body and sprite together, preserving the world-space
   * position of the feet, including when a large or fire form was carried in.
   */
  private resize(scale: { x: number; y: number }): void {
    const body = this.player.body as Body | null;
    if (!body) return;
    const feet = body.bottom;
    const large = this.large();
    this.player.setScale(scale.x, scale.y);
    body.setSize(large ? 24 : 22, large ? 48 : 32, true);
    body.updateFromGameObject();
    this.player.y += feet - body.bottom;
    body.updateFromGameObject();
    // A resize can happen during Scene.update, after Arcade's preUpdate.
    // Keep postUpdate from applying the change of body origin a second time.
    body.prev.copy(body.position);
    body.prevFrame.copy(body.position);
  }

  /** Safe room exit, also used before applying damage or restarting. */
  leave(returnToFloor = false): void {
    if (!this.active) return;
    this.active = false;
    for (const fixture of this.fixtures) {
      (fixture.body as Phaser.Physics.Arcade.StaticBody).enable = false;
      fixture.setVisible(false);
    }
    this.resize({ x: 1, y: 1 });
    if (returnToFloor && this.pocket) {
      const body = this.player.body as Body;
      const right = body.center.x > this.pocket.x + this.pocket.width / 2;
      const x = this.pocket.x + (right ? this.pocket.width - 18 : 25);
      const y = this.pocket.floor - (this.large() ? 24 : 16) - 2;
      body.reset(x, y);
      body.updateFromGameObject();
      body.prev.copy(body.position);
      body.prevFrame.copy(body.position);
    }
    this.draw();
  }

  /** Small pool in the frog room uses the normal swimming controls. */
  waterSurface(x: number, y: number, halfHeight: number): number | undefined {
    if (!this.active || this.definition?.form !== 'frog' || !this.pocket) return undefined;
    const p = this.pocket;
    if (x < p.x + 82 || x > p.x + 190 || y < p.floor - 72 || y > p.floor + 12) return undefined;
    return p.floor - 64 + halfHeight;
  }

  /**
   * Called after the ordinary jump and swim steps. Returns whether the glider
   * is braking a fall, useful for sound and testing.
   */
  motion(delta: number, jumpDown: boolean, grounded: boolean, jumped: boolean, swimming: boolean): void {
    if (!this.active || !this.definition || !this.pocket) return;
    const body = this.player.body as Body;
    const form = this.definition.form;
    const inputY = body.velocity.y;
    const motion = stepFormMotion({
      form, jumpDown, wasJumpDown: this.wasJumpDown, grounded, jumped,
      swimming, velocityY: inputY, flaps: this.flaps,
    });
    this.flaps = motion.flaps;
    this.wasJumpDown = jumpDown;
    body.setVelocityY(motion.velocityY);
    // The usual animation sets scale every frame. Reapply the form silhouette.
    const scale = formScale(form);
    this.player.setScale(scale.x, scale.y);
    if (form === 'glider' && jumpDown && !grounded && inputY > 115) this.glided = true;
    if (form === 'frog' && swimming && jumpDown) this.swam = true;
    this.checkFind(Math.max(0, delta));
    this.draw();
  }

  private near(x: number, y: number, radius: number): boolean {
    const body = this.player.body as Body;
    return Math.hypot(body.center.x - x, body.center.y - y) <= radius;
  }

  private checkFind(_delta: number): void {
    if (!this.pocket || !this.definition || this.rewarded) return;
    const { x, floor } = this.pocket;
    const body = this.player.body as Body;
    switch (this.definition.form) {
      case 'bee':
        if (this.progress === 0 && this.near(x + 105, floor - 90, 38)) this.progress = 1;
        if (this.progress === 1 && this.near(x + 215, floor - 170, 40)) this.claim();
        break;
      case 'glider':
        if (this.glided && this.near(x + 225, floor - 165, 45)) this.claim();
        break;
      case 'mini':
      case 'roll':
        if (body.center.x > x + 120 && body.center.x < x + 190 &&
            body.bottom > floor - 15 && body.top >= floor - 30) this.progress = 1;
        if (this.progress && body.center.x > x + 222) this.claim();
        break;
      case 'frog':
        if (this.swam && this.near(x + 225, floor - 95, 48)) this.claim();
        break;
      case 'ghost':
        if (Math.abs(body.center.x - (x + 165)) < 22 && body.top >= floor - 132) this.progress = 1;
        if (this.progress && body.center.x > x + 185) this.claim();
        break;
      case 'bubble':
        if (this.near(x + 175, floor - 190, 43)) this.claim();
        break;
      case 'giant':
        // The breakable wall claims the reward in its collision callback.
        break;
    }
  }

  private claim(): void {
    if (this.rewarded || !this.pocket) return;
    this.rewarded = true;
    this.progress = 2;
    this.reward(this.pocket.x + 215, this.pocket.floor - 80);
  }

  private draw(): void {
    this.art.clear();
    if (!this.pocket || !this.definition) { this.label.setVisible(false); return; }
    const p = this.pocket;
    const { form, name, hint } = this.definition;
    const color = COLORS[form];
    const g = this.art;
    const x = p.x, y = p.floor;
    const star = (cx: number, cy: number, r: number, fill: number) => {
      g.fillStyle(fill, 1).beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5;
        const rad = i % 2 ? r * 0.46 : r;
        const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
        if (!i) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.closePath().fillPath();
    };
    // Small arch and downward arrow mark the optional entrance.
    g.fillStyle(0x453766, 0.85).fillRoundedRect(x + 6, y - 65, 38, 63, 16);
    g.lineStyle(3, color, 1).strokeRoundedRect(x + 6, y - 65, 38, 63, 16);
    star(x + 25, y - 43, 12, color);
    g.fillStyle(0xfff3bf, 1).fillTriangle(x + 18, y - 24, x + 32, y - 24, x + 25, y - 15);
    const body = this.player.body as Body | null;
    const close = !!body && Math.abs(body.center.x - (x + 25)) < 200;
    this.label.setVisible(this.active || close);
    if (!this.active) {
      this.label.setPosition(x + 25, y - 70).setText('↓ ' + name);
      return;
    }
    g.fillStyle(color, 0.13).fillRoundedRect(x + 52, y - 250, p.width - 56, 248, 20);
    const ring = (cx: number, cy: number, r = 18) => {
      g.fillStyle(color, 0.23).fillCircle(cx, cy, r + 5);
      g.lineStyle(3, this.rewarded ? 0x91e5a5 : color, 1).strokeCircle(cx, cy, r);
      star(cx, cy, r * 0.55, this.rewarded ? 0x91e5a5 : 0xffe6a0);
    };
    switch (form) {
      case 'bee':
        ring(x + 105, y - 90); ring(x + 215, y - 170);
        break;
      case 'glider':
        ring(x + 225, y - 165, 23);
        break;
      case 'mini':
      case 'roll':
        g.fillStyle(0x795b54, 1).fillRoundedRect(x + 105, y - 71, 110, 42, 8);
        g.lineStyle(3, color, 1).strokeRoundedRect(x + 105, y - 71, 110, 42, 8);
        for (let i = 0; i < 4; i++) g.lineStyle(2, 0xb58a67, 1)
          .lineBetween(x + 115 + i * 26, y - 65, x + 128 + i * 26, y - 36);
        ring(x + 229, y - 20, 12);
        break;
      case 'frog':
        g.fillStyle(0x56bfc8, 0.45).fillRoundedRect(x + 82, y - 64, 108, 64, 10);
        g.lineStyle(2, 0xa5f8e1, 0.9).lineBetween(x + 84, y - 62, x + 188, y - 62);
        ring(x + 225, y - 95);
        break;
      case 'ghost':
        g.fillStyle(color, 0.35).fillRoundedRect(x + 151, y - 132, 28, 132, 8);
        g.lineStyle(3, color, 1).strokeRoundedRect(x + 151, y - 132, 28, 132, 8);
        ring(x + 216, y - 35, 14);
        break;
      case 'bubble':
        ring(x + 175, y - 190, 24);
        break;
      case 'giant':
        if (!this.rewarded) {
          g.fillStyle(0xcb9150, 1).fillRoundedRect(x + 150, y - 96, 30, 96, 4);
          g.lineStyle(3, 0xffdc92, 1).strokeRoundedRect(x + 150, y - 96, 30, 96, 4);
          for (let i = 1; i < 4; i++) g.lineBetween(x + 151, y - i * 24, x + 179, y - i * 24);
        } else ring(x + 210, y - 30, 14);
        break;
    }
    // Exit marker stays visible even if the player skips the challenge.
    g.lineStyle(3, 0x93e2b2, 1).strokeRoundedRect(x + p.width - 36, y - 52, 30, 50, 12);
    if (body) this.drawCostume(g, form, body.center.x, body.center.y, body.width, body.height, color);
    this.label.setPosition(x + p.width / 2, Math.max(28, y - 251))
      .setText(this.rewarded ? name + ' · geschafft! · ↓ zurück' : hint + ' · ↓ zurück');
  }

  private drawCostume(g: Phaser.GameObjects.Graphics, form: TemporaryForm, x: number, y: number,
    w: number, h: number, color: number): void {
    g.lineStyle(2, color, 0.95);
    if (form === 'bee' || form === 'glider') {
      g.fillStyle(0xfff0cc, 0.72)
        .fillEllipse(x - w / 2 - 5, y - h / 4, 17, 10)
        .fillEllipse(x + w / 2 + 5, y - h / 4, 17, 10);
    } else if (form === 'bubble' || form === 'ghost') {
      g.strokeEllipse(x, y, w + 16, h + 14);
      g.fillStyle(0xffffff, 0.8).fillCircle(x - w / 2 - 2, y - h / 3, 3);
    } else if (form === 'frog') {
      g.fillStyle(color, 0.95).fillEllipse(x - w / 2, y + h / 3, 12, 6)
        .fillEllipse(x + w / 2, y + h / 3, 12, 6);
    } else if (form === 'roll') {
      g.strokeEllipse(x, y, w + 9, h + 9);
    } else if (form === 'giant') {
      g.fillStyle(color, 1).fillTriangle(x - 9, y - h / 2 + 2, x + 9, y - h / 2 + 2, x, y - h / 2 - 10);
    }
  }

  destroy(): void {
    if (this.active) this.leave(false);
    for (const collider of this.colliders) if (collider.world) collider.destroy();
    for (const fixture of this.fixtures) fixture.destroy();
    this.art.destroy();
    this.label.destroy();
  }
}
