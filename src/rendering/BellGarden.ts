import type Phaser from 'phaser';
import { storybookPainter } from '../art/storybookPrimitives';
import type { Biome, LevelData, PlatformType } from '../data/levels/index';

type Paint = ReturnType<typeof storybookPainter>;
type Motif = (pen: Paint, stage: number) => void;

interface BellVariety {
  name: string;
  petals: number;
  shade: number;
  beds: readonly PlatformType[];
  motif?: Motif;
  sway?: number;
}

const varieties: Record<Biome, BellVariety> = {
  grasslands: { name: 'apricot', petals: 0xffa77f, shade: 0xc75d76, beds: ['grass'] },
  forest: { name: 'orchid', petals: 0xde9def, shade: 0x965ab1, beds: ['grass', 'wood'], motif: mushrooms, sway: 2 },
  water: { name: 'lagoon', petals: 0x7fe2cf, shade: 0x4a9eb1, beds: ['water', 'sand', 'stone'], motif: anemone, sway: 7 },
  'beach-island': { name: 'sunset', petals: 0xffce7d, shade: 0xd27c65, beds: ['sand', 'grass'], motif: shell, sway: 0 },
  desert: { name: 'cactus', petals: 0xfc997d, shade: 0x8b6559, beds: ['sand', 'sandstone'], motif: cactus },
  'ice-snow': { name: 'frost', petals: 0xd7f8ff, shade: 0x529dc4, beds: ['snow', 'ice'], motif: frost, sway: 2 },
  'sky-clouds': { name: 'pinwheel', petals: 0xffe0a1, shade: 0x9d82bc, beds: ['cloud'], motif: pinwheel, sway: 9 },
  village: { name: 'shutters', petals: 0xffd892, shade: 0x995e76, beds: ['wood', 'stone', 'grass'], motif: shutters, sway: 0 },
  factory: { name: 'gauge', petals: 0xecb662, shade: 0x4f5f77, beds: ['metal'], motif: gauge, sway: 0 },
  'volcano-lava': { name: 'vent', petals: 0xffa662, shade: 0x773e50, beds: ['stone', 'cave'], motif: vent, sway: 0 },
  'haunted-mansion': { name: 'lantern', petals: 0xb4f9ca, shade: 0x795dae, beds: ['castle', 'cave', 'wood'], motif: lantern, sway: 3 },
  ruins: { name: 'glyph', petals: 0x95efd3, shade: 0x68817e, beds: ['ruins', 'stone'], motif: glyph, sway: 0 },
  'canyon-base': { name: 'windsock', petals: 0xf9ba79, shade: 0xc46f6e, beds: ['sandstone', 'stone'], motif: windsock, sway: 5 },
  'space-star': { name: 'dish', petals: 0x8deefa, shade: 0x786cb0, beds: ['space', 'metal'], motif: dish, sway: 4 },
  'castle-final': { name: 'banner', petals: 0xfcc174, shade: 0x7e4967, beds: ['castle', 'stone'], motif: banner, sway: 0 },

};

function mushrooms(p: Paint, stage: number) {
  p.round(0xd4a48f, 17, 25, 8, 25, 4);
  p.round(0xae8a82, 7, 37, 5, 13, 2);
  p.blob(0xbf91d3, 0x935dab, 2, 31, 14, 10);
  p.blob(0xebace4, 0xa469b5, 8 - stage, 19 - stage * 2, 26 + stage * 2, 15 + stage);
  p.ellipse(0xffedd4, 22, 23 - stage * 2, 4, 3);
  p.ellipse(0xffedd4, 15, 24 - stage * 2, 3, 2);
}

function anemone(p: Paint, stage: number) {
  p.blob(0x76c5ae, 0x5c9ea6, 6, 34, 30, 16);
  for (let arm = -2; arm <= 2; arm++) {
    const x = 18 + arm * (3 + stage);
    const y = 22 - stage * 3 + Math.abs(arm) * 4;
    p.round(0x87d8c8, x, y, 6, 41 - y, 3);
    p.ellipse(0xbdf6df, x, y, 6, 5);
  }
  if (stage > 1) p.ellipse(0xdaf7fa, 27 + stage, 7 - stage, 6, 7, 0.8);
}

function shell(p: Paint, stage: number) {
  p.blob(0xe2a882, 0xa56d75, 6, 30, 30, 19);
  p.ellipse(0x8f6074, 9, 32 - stage * 2, 24, 9 + stage);
  p.blob(0xf6bd8f, 0xd0877c, 5, 26 - stage * 5, 32, 12 + stage * 2);
  if (stage) p.ellipse(0xfff2cf, 18, 36 - stage * 2, 7, 7);
}

function cactus(p: Paint, stage: number) {
  p.round(0x417264, 14, 16, 14, 34, 6);
  p.round(0x79b681, 16, 17, 9, 31, 5);
  p.round(0x5c9874, 5, 23 - stage * 3, 12, 13 + stage * 3, 5);
  p.round(0x619d76, 26, 28 - stage * 2, 10, 14 + stage * 2, 5);
  p.blob(0xfd9e8a, 0xc66f78, 18 - stage, 9 - stage, 7 + stage * 2, 8 + stage);
}

function frost(p: Paint, stage: number) {
  p.triangle(0x529dc4, 8, 50, 20, 8 - stage * 2, 30, 50);
  p.triangle(0xc6f8ff, 13, 46, 20, 11 - stage * 2, 21, 46);
  p.triangle(0x85cbe9, 23, 50, 34 + stage, 24, 39, 50);
  if (stage > 0) p.blob(0xf4fdff, 0x9bd6ed, 6 + stage, 15 - stage * 3, 7, 7);
}

function pinwheel(p: Paint, stage: number) {
  p.round(0x8c7fa3, 19, 16, 4, 34, 2);
  const phase = stage * 0.37;
  for (let blade = 0; blade < 4; blade++) {
    const angle = phase + blade * Math.PI / 2;
    p.triangle(blade % 2 ? 0xf7a9d1 : 0xffd884, 21, 18,
      21 + Math.cos(angle) * 17, 18 + Math.sin(angle) * 17,
      21 + Math.cos(angle + 0.9) * 13, 18 + Math.sin(angle + 0.9) * 13);
  }
  p.ellipse(0xa9759d, 18, 15, 6, 6);
}

function shutters(p: Paint, stage: number) {
  p.triangle(0xad6872, 1, 24, 21, 8, 41, 24);
  p.round(0xbb8973, 6, 22, 30, 28, 4);
  p.round(stage ? 0xffd892 : 0x826272, 14, 25, 14, 17, 3);
  p.round(0x769586, 13 - stage * 2, 25, 7, 17, 2);
  p.round(0x769586, 22 + stage * 2, 25, 7, 17, 2);
}

function gauge(p: Paint, stage: number) {
  p.round(0x485b70, 16, 28, 10, 22, 3);
  p.blob(0xb9c3bd, 0x607686, 4, 5, 34, 34);
  p.ellipse(0x444f66, 12, 13, 18, 18);
  p.triangle(0xeeb26b, 20, 23, 22, 23, 13 + stage * 5, 14);
  p.ellipse(stage ? 0xffd26c : 0x44536d, 19, 26, 4, 4);
}

function vent(p: Paint, stage: number) {
  p.triangle(0x773e50, 3, 50, 18, 34, 39, 50);
  p.ellipse(0x3d2d48, 12, 39, 20, 6);
  for (let spark = 0; spark <= stage; spark++) {
    const lift = 7 * spark + stage * 2;
    p.ellipse(spark % 2 ? 0xffd684 : 0xf38764, 17 + (spark % 2) * 7, 34 - lift, 7, 8);
  }
}

function lantern(p: Paint, stage: number) {
  p.round(0x736180, 12, 11, 5, 39, 2);
  p.round(0x736180, 13, 11, 14, 4, 2);
  p.ellipse(0x98e5c4, 14 - stage, 14 - stage, 20 + stage * 2, 23 + stage * 4, stage * 0.12);
  p.round(0x675781, 19, 15, 11, 17, 3);
  p.round(stage ? 0xb4f9ca : 0x9b96b0, 21, 18, 7, 10, 2);
}

function glyph(p: Paint, stage: number) {
  p.round(0x68817e, 11, 8, 20, 42, 5);
  p.round(0x89958b, 14, 11, 14, 36, 3);
  const light = stage > 0 ? 0x95efd3 : 0x607f77;
  p.triangle(light, 16, 25, 21, 16, 26, 25);
  for (let bar = 0; bar <= stage; bar++) p.round(light, 16, 28 + bar * 4, 10 - bar, 2, 1);
}

function windsock(p: Paint, stage: number) {
  p.round(0x8b6d71, 11, 10, 4, 40, 2);
  const endX = 23 + stage * 5;
  const endY = 36 - stage * 7;
  p.triangle(0xc46f6e, 14, 13, 14, 25, endX, endY);
  p.triangle(0xf9ba79, 16, 16, 16, 21, endX - 1, endY - 1);
}

function dish(p: Paint, stage: number) {
  p.round(0x786cb0, 12, 41, 19, 9, 3);
  p.round(0x786cb0, 19, 29, 5, 17, 2);
  p.ellipse(0xa9a4de, 5, 19 - stage, 32, 17);
  p.ellipse(0x555980, 8, 20 - stage, 26, 9);
  p.round(0x8deefa, 20, 14 - stage, 3, 12, 1);
  for (let pulse = 0; pulse < stage; pulse++) p.ellipse(0x8deefa, 14 - pulse * 3, 11 - pulse * 4, 15 + pulse * 6, 2);
}

function banner(p: Paint, stage: number) {
  p.round(0x9e847d, 7, 3, 4, 47, 2);
  const width = 12 + stage * 6;
  p.round(0x7e4967, 10, 8, width, 24, 2);
  p.triangle(0x7e4967, 10, 31, 10 + width, 31, 11 + width / 2, 39 - stage * 2);
  p.triangle(0xfcc174, 12, 25, 11 + width / 2, 13, 8 + width, 25);
}

// All four poses have the same planted foot. Textures are shared across level restarts.
function bakeBell(scene: Phaser.Scene, variety: BellVariety, keys: string[]) {
  const pen = storybookPainter(scene);
  for (let stage = 0; stage < keys.length; stage++) {
    pen.make(keys[stage], 42, 50, () => {
      if (variety.motif) {
        variety.motif(pen, stage);
        return;
      }
      const headY = 19 - stage * 3;
      pen.round(0x478675, 19, headY + 5, 4, 44 - headY, 2);
      pen.blob(0x90cd85, 0x5d9f78, 5, 33, 16, 8);
      pen.blob(0xb9de82, 0x67a17c, 21, 29, 15, 8);
      // Three drooping bells fan out as the bud wakes up.
      for (const side of [-1, 1, 0]) {
        const x = 21 + side * (2 + stage * 2.8);
        const y = headY + (side === 0 ? 5 : 0);
        pen.blob(variety.petals, variety.shade, x - 6, y, 12, 12 + stage);
        if (stage > 0) {
          pen.ellipse(variety.shade, x - 4.5, y + 8, 9, 3 + stage);
          pen.ellipse(0xffe69b, x - 1.8, y + 9, 3.6, 3 + stage);
        }
      }
    });
  }
  pen.destroy();
}

/** Small rooted choruses behind the walking lane. All plants are display-only. */
export class BellGarden {
  private readonly plants: { sprite: Phaser.GameObjects.Image; opening: number; stage: number }[] = [];
  private readonly keys: string[];
  private readonly sway: number;

  constructor(scene: Phaser.Scene, level: LevelData) {
    const variety = varieties[level.biome];
    this.keys = Array.from({ length: 4 }, (_, stage) => `garden_${variety.name}_${stage}`);
    this.sway = variety.sway ?? 6;

    const matching = level.platforms.filter(p => p.w >= 150 && variety.beds.includes(p.type));
    const beds = (matching.length ? matching : level.platforms.filter(p =>
      p.w >= 150 && p.type !== 'lava' && p.type !== 'pipe' && p.type !== 'pipe_top',
    )).sort((a, b) => a.x - a.w / 2 - (b.x - b.w / 2));
    const positions: { x: number; y: number }[] = [];
    let previousX = -Infinity;
    for (const bed of beds) {
      const left = bed.x - bed.w / 2;
      const right = bed.x + bed.w / 2;
      const y = bed.y - bed.h / 2;
      for (let x = left + Math.min(150, bed.w * 0.35); x < right - 32; x += 730) {
        if (x < previousX + 540) continue;
        positions.push({ x, y });
        previousX = x;
      }
    }
    const count = Math.min(positions.length, 8);
    if (count && !scene.textures.exists(this.keys[0])) bakeBell(scene, variety, this.keys);
    for (let group = 0; group < count; group++) {
      const index = count < 2 ? 0 : Math.round(group * (positions.length - 1) / (count - 1));
      const { x, y } = positions[index];
      for (const [offset, scale] of [[-28, 0.72], [0, 1], [30, 0.83]]) {
        const sprite = scene.add.image(x + offset, y + 1, this.keys[0]);
        sprite.setOrigin(0.5, 1).setDepth(-6).setScale(scale);
        this.plants.push({ sprite, opening: 0, stage: 0 });
      }
    }
  }

  update(x: number, y: number, elapsed: number, delta: number) {
    const blend = 1 - Math.exp(-delta / 135);
    for (const plant of this.plants) {
      const sprite = plant.sprite;
      const dx = x - sprite.x;
      const dy = y - (sprite.y - 28);
      if (Math.abs(dx) > 200 || Math.abs(dy) > 190) {
        if (plant.opening === 0) continue;
        plant.opening = 0;
        plant.stage = 0;
        sprite.setTexture(this.keys[0]).setAngle(0);
        continue;
      }
      const proximity = Math.max(0, 1 - Math.hypot(dx, dy) / 190);
      plant.opening += (Math.min(1, proximity * 1.6) - plant.opening) * blend;
      const stage = Math.round(plant.opening * 3);
      if (stage !== plant.stage) {
        plant.stage = stage;
        sprite.setTexture(this.keys[stage]);
      }
      if (this.sway) {
        const nod = Math.sin(elapsed / 145 - sprite.x / 45);
        const lean = Math.max(-2, Math.min(2, dx / 30));
        sprite.setAngle(plant.opening * this.sway * (lean + nod));
      }
    }
  }

  destroy() {
    for (const plant of this.plants) plant.sprite.destroy();
    this.plants.length = 0;
  }
}
