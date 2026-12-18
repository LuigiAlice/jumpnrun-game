import type Phaser from 'phaser';
import type { BloomTrailData } from '../data/levels';

export const BLOOM_WIDTH = 110;
const PETAL_COLORS = [0xff849f, 0xba9aff, 0xffb553];
const BUD_REACH = 26;
type Graphic = Phaser.GameObjects.Graphics;
type Point = { x: number; y: number };

interface Bloom {
  crown: Graphic;
  stem: Graphic;
  landing: Phaser.GameObjects.Zone;
  collider: Phaser.Physics.Arcade.Collider;
  age: number;
}

// Separate roots let the two tufts fold away without changing the walking surface.
function drawTuft(g: Graphic, side: number): void {
  for (let i = -3; i <= 3; i++) {
    const x = side * i * 6;
    const tip = x + side * (i * 3 - 10);
    const y = -67 + 4 * i * i + (i % 2) * 5;
    g.fillStyle(i % 2 ? 0x327862 : 0x51964e).fillTriangle(x - 9, 0, tip, y, x + 9, 0);
    g.fillStyle(0xa6d765).fillTriangle(x, -6, tip, y, x + 5, -8);
    g.fillStyle(i % 2 ? 0x98c85e : 0xffc15e).fillEllipse(tip, y, 9, 15);
    g.fillStyle(0xfff3bb).fillEllipse(tip - 1, y - 3, 4, 6);
  }
  g.fillStyle(0x549953).fillEllipse(0, -4, 60, 12);
  g.fillStyle(0xc5e77b).fillEllipse(side * 9, -6, 25, 5);
}

function drawBud(g: Graphic): void {
  g.fillStyle(0x25795c).fillEllipse(-5, 17, 23, 9).fillEllipse(8, 13, 19, 8);
  g.fillStyle(0x795991).fillEllipse(0, 0, 33, 36);
  g.fillStyle(0xff92a9).fillEllipse(-5, -1, 17, 28);
  g.fillStyle(0xffdb9d).fillEllipse(4, -4, 14, 23);
  g.fillStyle(0xfff4c6).fillTriangle(-2, -9, 4, -17, 7, -8);
}

function drawCrown(g: Graphic, color: number): void {
  g.fillStyle(0x316d64).fillEllipse(0, 10, BLOOM_WIDTH, 23);
  for (let i = -2; i <= 2; i++) {
    const x = i * 20;
    const y = 6 + Math.abs(i);
    g.fillStyle(0x9b5b81).fillEllipse(x, y + 2, 31, 19);
    g.fillStyle(color).fillEllipse(x, y, 30, 17);
    g.fillStyle(0xfff4d4, 0.8).fillEllipse(x - 3, y - 4, 14, 4);
  }
  g.fillStyle(0xffe37e).fillEllipse(0, 1, 33, 9);
}

function drawStem(g: Graphic, height: number, direction: number): void {
  // Local origin is the root. Facing alternate ways keeps the silhouettes distinct.
  for (const [width, color] of [[10, 0x447b72], [5, 0x7fbc88]]) {
    g.lineStyle(width, color).beginPath().moveTo(0, 0);
    for (let i = 1; i <= 20; i++) {
      const t = i / 20;
      g.lineTo(direction * Math.sin(t * Math.PI * 2) * 13, -height * t);
    }
    g.strokePath();
  }
  for (let i = 1; i <= 3; i++) {
    const t = i / 4;
    const side = i % 2 ? direction : -direction;
    const x = direction * Math.sin(t * Math.PI * 2) * 13;
    const y = -height * t;
    g.fillStyle(0x4ca982).fillEllipse(x + side * 13, y - 4, 31, 11);
    g.fillStyle(0xb6e49e).fillEllipse(x + side * 17, y - 6, 15, 4);
  }
}

/** Every landing wakes the next flower. The floor underneath remains a complete route. */
export class BloomTrail {
  private bud: Graphic;
  private readonly clearing: Graphic;
  private readonly tufts: Graphic[];
  private opening = 0;
  private blooms: Bloom[] = [];
  private picked = false;
  private landed = 0;
  private elapsed = 0;
  private destroyed = false;

  constructor(
    private scene: Phaser.Scene,
    private player: Phaser.Physics.Arcade.Sprite,
    private data: BloomTrailData,
    private reward: () => void,
    private onBloom?: (step: number) => void,
  ) {
    this.bud = scene.add.graphics().setPosition(data.bud.x, data.bud.y).setDepth(2);
    drawBud(this.bud);
    const { x, y } = data.bud;
    this.clearing = scene.add.graphics().setPosition(x, y).setDepth(-3);
    for (let i = 0; i < 5; i++) {
      this.clearing.fillStyle(0xfff6bd, 0.18).fillEllipse(0, -13, 184 - 22 * i, 144 - 18 * i);
    }
    for (const [px, py] of [[-21, -28], [5, -53], [22, -34]]) {
      this.clearing.fillStyle(0xfffcde).fillEllipse(px, py, 4, 15).fillEllipse(px, py, 11, 4);
    }
    this.tufts = [-1, 1].map(side => {
      const tuft = scene.add.graphics().setPosition(x + side * 32, y + 26).setDepth(-2);
      drawTuft(tuft, side);
      return tuft;
    });
  }

  private grow(point: Point, index: number): void {
    const rootY = this.data.bud.y + 26;
    const stem = this.scene.add.graphics().setPosition(point.x, rootY).setDepth(-0.5);
    drawStem(stem, rootY - point.y - 8, index % 2 ? -1 : 1);
    stem.setScale(1, 0.03);
    const crown = this.scene.add.graphics().setPosition(point.x, point.y).setDepth(2);
    drawCrown(crown, PETAL_COLORS[index % PETAL_COLORS.length]);

    // The whole landing area is ready as soon as its petals appear.
    const landing = this.scene.add.zone(point.x, point.y + 6, BLOOM_WIDTH, 12);
    this.scene.physics.add.existing(landing, true);
    const surface = landing.body as Phaser.Physics.Arcade.StaticBody;
    surface.checkCollision.down = surface.checkCollision.left = surface.checkCollision.right = false;
    const collider = this.scene.physics.add.collider(this.player, landing, () => {
      if (this.destroyed || this.landed !== index || !this.player.body?.touching.down) return;
      this.landed++;
      this.onBloom?.(this.landed);
      const next = this.data.flowers[this.landed];
      if (next) this.grow(next, this.landed);
      else this.reward();
    });
    this.blooms.push({ crown, stem, landing, collider, age: 0 });
  }

  update(delta: number): void {
    if (this.destroyed) return;
    const dt = Math.max(0, delta);
    if (!this.picked) {
      this.elapsed += dt;
      const wave = Math.sin(this.elapsed * 0.004);
      this.bud.setAngle(6 * wave).setY(this.data.bud.y + 3 * wave);
      const body = this.player.body;
      const { x, y } = this.data.bud;
      // Keep the path open after the first approach, even if the player jumps over the bud.
      if (body?.enable && this.opening < 1 && Math.abs((body.left + body.right) / 2 - x) < 280 &&
          Math.abs(body.bottom - y) < 150) {
        this.opening = Math.min(1, this.opening + dt / 350);
        const angle = 51 * (1 - (1 - this.opening) ** 3);
        this.tufts[0].setAngle(-angle);
        this.tufts[1].setAngle(angle);
      }
      if (body?.enable && x + BUD_REACH >= body.left && x - BUD_REACH <= body.right &&
        y + BUD_REACH >= body.top && y - BUD_REACH <= body.bottom && this.data.flowers.length) {
        this.picked = true;
        this.bud.setVisible(false);
        this.clearing.setVisible(false);
        this.tufts[0].setAngle(-51);
        this.tufts[1].setAngle(51);
        this.grow(this.data.flowers[0], 0);
        this.onBloom?.(0);
      }
    }
    for (const bloom of this.blooms) {
      if (bloom.age >= 320) continue;
      bloom.age = Math.min(320, bloom.age + dt);
      const t = bloom.age / 320;
      bloom.stem.setScale(1, 1 - (1 - t) ** 3);
      bloom.crown.setScale(1, 1 + Math.sin(t * Math.PI) * 0.35);
    }
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.bud.destroy();
    this.clearing.destroy();
    for (const tuft of this.tufts) tuft.destroy();
    for (const { crown, stem, landing, collider } of this.blooms) {
      if (collider.world) collider.destroy();
      landing.destroy();
      stem.destroy();
      crown.destroy();
    }
    this.blooms.length = 0;
  }
}
