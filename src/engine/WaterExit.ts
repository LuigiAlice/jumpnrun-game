import type { Rect } from '../data/levels';

/** Surface in body-centre coordinates. The water biome uses the top of the body. */
export function swimSurface(waterBiome: boolean, zones: readonly Rect[] | undefined,
  x: number, y: number, halfHeight: number): number | undefined {
  let surface = waterBiome && y - halfHeight > 500 ? 500 + halfHeight : undefined;
  for (const zone of zones ?? []) {
    if (x >= zone.x && x <= zone.x + zone.w && y >= zone.y && y <= zone.y + zone.h) {
      surface = Math.min(surface ?? Infinity, zone.y);
    }
  }
  return surface;
}

export const EXIT_VELOCITY = -800;

export class WaterExit {
  private surface?: number;
  private grace = 0;
  private launched = false;

  /** One launch at the upper boundary, never on a sideways exit or an internal seam. */
  step(surface: number | undefined, y: number, vy: number, held: boolean, blocked: boolean, delta: number) {
    const previous = this.surface;
    this.surface = surface;
    if (!held || (surface !== undefined && y - surface > 32)) this.launched = false;
    if (blocked || surface !== undefined) {
      this.grace = 0;
      return false;
    }
    this.grace = Math.max(0, this.grace - delta);
    if (previous !== undefined && y <= previous && vy < 0 && !this.launched) this.grace = 120;
    if (!held || this.grace <= 0) return false;
    this.grace = 0;
    this.launched = true;
    return true;
  }
}
