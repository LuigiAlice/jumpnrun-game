import type Phaser from 'phaser';
import { paintPlatformRibbon } from '../art/platformRibbons';

/** Native-size rows for the repeating material textures. */
export interface TerrainRow { y: number; height: number; fill: boolean }

/** Only exposed corners should be rounded where neighbouring terrain meets. */
export interface TerrainCorners {
  topLeft: boolean;
  topRight: boolean;
  bottomLeft: boolean;
  bottomRight: boolean;
}

/** Above this size the caller can clip the repeating surface with a geometry mask. */
export const MAX_TERRAIN_TEXTURE_SIZE = 4096;

/** Keep the visual bevel small compared with the rectangular Arcade body. */
export function terrainCornerRadii(width: number, height: number, corners: TerrainCorners): TerrainCornersRadii {
  const top = Math.min(12, width / 4, height / 3);
  const bottom = Math.min(8, width / 4, height / 3);
  return {
    topLeft: corners.topLeft ? top : 0,
    topRight: corners.topRight ? top : 0,
    bottomLeft: corners.bottomLeft ? bottom : 0,
    bottomRight: corners.bottomRight ? bottom : 0,
  };
}

type TerrainCornersRadii = { [K in keyof TerrainCorners]: number };
export function terrainRows(height: number, capHeight: number, fillHeight: number): TerrainRow[] {
  const rows: TerrainRow[] = [];
  let y = 0;
  while (y < height) {
    const fill = y > 0;
    const rowHeight = Math.min(fill ? fillHeight : capHeight, height - y);
    if (rowHeight <= 0) throw new Error('Terrain tiles must have positive dimensions');
    rows.push({ y, height: rowHeight, fill });
    y += rowHeight;
  }
  return rows;
}

const FILL_TEXTURES = new Set([
  'ground_grass', 'ground_snow', 'ground_sand', 'ground_cave', 'ground_castle',
  'ground_ruins', 'ground_metal', 'ground_space', 'ground_stone', 'ground_ice',
]);

/** Per-scene cache is released on shutdown, including level restarts. */
export class TerrainTextures {
  private keys = new Set<string>();
  constructor(private scene: Phaser.Scene) {
    scene.events.once('shutdown', () => {
      for (const key of this.keys) scene.textures.remove(key);
      this.keys.clear();
    });
  }

  /**
   * Compose one finite, native-scale surface with rounded exposed corners.
   * A finite source is needed because a TileSprite repeats its texture.
   * The caller keeps the original rectangular physics body and dimensions.
   */
  roundedSurface(textureKey: string, width: number, height: number, corners: TerrainCorners): string {
    const w = Math.max(1, Math.ceil(width));
    const h = Math.max(1, Math.ceil(height));
    // Keep a long floor as a repeating TileSprite. The caller clips its ends
    // with a geometry mask, avoiding a texture larger than the GPU limit.
    if (w > MAX_TERRAIN_TEXTURE_SIZE || h > MAX_TERRAIN_TEXTURE_SIZE) {
      return this.surface(textureKey, Math.min(h, MAX_TERRAIN_TEXTURE_SIZE));
    }
    const mask = Number(corners.topLeft) | (Number(corners.topRight) << 1) |
      (Number(corners.bottomLeft) << 2) | (Number(corners.bottomRight) << 3);
    if (!mask) return this.panel(textureKey, w, h);
    const key = `terrain-rounded:${textureKey}:${w}:${h}:${mask}`;
    if (this.keys.has(key)) return key;
    const columnKey = this.surface(textureKey, h);
    const column = this.scene.textures.get(columnKey).getSourceImage() as HTMLCanvasElement;
    const texture = this.scene.textures.createCanvas(key, w, h);
    if (!texture) return columnKey;
    const ctx = texture.context;
    const r = terrainCornerRadii(w, h, corners);
    ctx.imageSmoothingEnabled = false;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(r.topLeft, 0);
    ctx.lineTo(w - r.topRight, 0);
    ctx.quadraticCurveTo(w, 0, w, r.topRight);
    ctx.lineTo(w, h - r.bottomRight);
    ctx.quadraticCurveTo(w, h, w - r.bottomRight, h);
    ctx.lineTo(r.bottomLeft, h);
    ctx.quadraticCurveTo(0, h, 0, h - r.bottomLeft);
    ctx.lineTo(0, r.topLeft);
    ctx.quadraticCurveTo(0, 0, r.topLeft, 0);
    ctx.closePath();
    ctx.clip();
    if (!paintPlatformRibbon(ctx, textureKey, w, h)) {
      for (let x = 0; x < w; x += column.width) {
        const part = Math.min(column.width, w - x);
        ctx.drawImage(column, 0, 0, part, h, x, 0, part, h);
      }
    }
    ctx.restore();
    texture.refresh();
    this.keys.add(key);
    return key;
  }

  /** Dynamic Arcade sprites need a finite panel rather than a TileSprite component. */
  panel(textureKey: string, width: number, height: number): string {
    const w = Math.max(1, Math.ceil(width));
    const h = Math.max(1, Math.ceil(height));
    const key = `terrain-panel:${textureKey}:${w}:${h}`;
    if (this.keys.has(key)) return key;
    const columnKey = this.surface(textureKey, h);
    const column = this.scene.textures.get(columnKey).getSourceImage() as HTMLCanvasElement;
    const texture = this.scene.textures.createCanvas(key, w, h);
    if (!texture) return columnKey;
    texture.context.imageSmoothingEnabled = false;
    for (let x = 0; x < w; x += column.width) {
      const remaining = Math.min(column.width, w - x);
      texture.context.drawImage(column, 0, 0, remaining, h, x, 0, remaining, h);
    }
    texture.refresh();
    this.keys.add(key);
    return key;
  }

  surface(textureKey: string, height: number): string {
    const h = Math.max(1, Math.ceil(height));
    const key = `terrain:${textureKey}:${h}`;
    if (this.keys.has(key)) return key;
    const textures = this.scene.textures;
    const source = textures.get(textureKey).getSourceImage() as HTMLCanvasElement;
    const fillKey = `${textureKey}_fill`;
    const detailKey = `${textureKey}_detail`;
    const capKey = `${textureKey}_detail_cap`;
    const hasDetail = FILL_TEXTURES.has(textureKey) && textures.exists(detailKey) && textures.exists(capKey);
    const fill = hasDetail ? textures.get(detailKey).getSourceImage() as HTMLCanvasElement
      : FILL_TEXTURES.has(textureKey) && textures.exists(fillKey)
      ? textures.get(fillKey).getSourceImage() as HTMLCanvasElement : source;
    const width = hasDetail ? fill.width : source.width;
    const texture = textures.createCanvas(key, width, h);
    if (!texture) return textureKey;
    texture.context.imageSmoothingEnabled = false;
    for (const row of terrainRows(h, source.height, fill.height)) {
      const image = row.fill ? fill : source;
      for (let x = 0; x < width; x += image.width) {
        const w = Math.min(image.width, width - x);
        texture.context.drawImage(image, 0, 0, w, row.height, x, row.y, w, row.height);
      }
    }
    if (hasDetail) {
      const cap = textures.get(capKey).getSourceImage() as HTMLCanvasElement;
      const capHeight = Math.min(h, cap.height);
      texture.context.drawImage(cap, 0, 0, width, capHeight, 0, 0, width, capHeight);
    }
    texture.refresh();
    this.keys.add(key);
    return key;
  }
}
