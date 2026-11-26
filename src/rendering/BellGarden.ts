import type Phaser from 'phaser';
import { storybookPainter } from '../art/storybookPrimitives';
import type { Biome, LevelData, PlatformType } from '../data/levels/index';

interface BellVariety {
  name: string;
  petals: number;
  shade: number;
  beds: readonly PlatformType[];
}

const varieties: Partial<Record<Biome, BellVariety>> = {
  grasslands: { name: 'apricot', petals: 0xffa77f, shade: 0xc75d76, beds: ['grass'] },
  forest: { name: 'orchid', petals: 0xde9def, shade: 0x965ab1, beds: ['grass', 'wood'] },
  water: { name: 'lagoon', petals: 0x7fe2cf, shade: 0x4a9eb1, beds: ['water', 'sand', 'stone'] },
  'beach-island': { name: 'sunset', petals: 0xffce7d, shade: 0xd27c65, beds: ['sand', 'grass'] },
};

// All four poses have the same planted foot. Textures are shared across level restarts.
function bakeBell(scene: Phaser.Scene, variety: BellVariety, keys: string[]) {
  const pen = storybookPainter(scene);
  for (let stage = 0; stage < keys.length; stage++) {
    pen.make(keys[stage], 42, 50, () => {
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

  constructor(scene: Phaser.Scene, level: LevelData) {
    const variety = varieties[level.biome];
    this.keys = variety ? Array.from({ length: 4 }, (_, stage) => `garden_${variety.name}_${stage}`) : [];
    if (!variety) return;

    const beds = level.platforms.filter(p => p.w >= 240 && variety.beds.includes(p.type))
      .sort((a, b) => a.x - a.w / 2 - (b.x - b.w / 2));
    let previousX = -Infinity;
    for (const bed of beds) {
      const x = bed.x - bed.w / 2 + Math.min(150, bed.w * 0.35);
      const y = bed.y - bed.h / 2;
      if (x < previousX + 590) continue;
      if (!this.plants.length && !scene.textures.exists(this.keys[0])) bakeBell(scene, variety, this.keys);
      previousX = x;
      for (const [offset, scale] of [[-28, 0.72], [0, 1], [30, 0.83]]) {
        const sprite = scene.add.image(x + offset, y + 1, this.keys[0]);
        sprite.setOrigin(0.5, 1).setDepth(-6).setScale(scale);
        this.plants.push({ sprite, opening: 0, stage: 0 });
      }
      if (this.plants.length >= 24) break;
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
      const nod = 6 * Math.sin(elapsed / 145 - sprite.x / 45);
      sprite.setAngle(plant.opening * (Math.max(-12, Math.min(12, dx / 5)) + nod));
    }
  }

  destroy() {
    for (const plant of this.plants) plant.sprite.destroy();
    this.plants.length = 0;
  }
}
