import type { TerrainCorners } from './terrain';

/** Platform coordinates use the same centres and dimensions as level data. */
export interface TerrainRect { x: number; y: number; w: number; h: number }

const EPSILON = 0.01;

/** Find convex corners on the outside of adjoining terrain rectangles.
 * A neighbouring slab that covers either edge near a corner keeps the join flat. */
export function terrainCorners(platform: TerrainRect, neighbors: readonly TerrainRect[], radius = 12): TerrainCorners {
  const left = platform.x - platform.w / 2, right = platform.x + platform.w / 2;
  const top = platform.y - platform.h / 2, bottom = platform.y + platform.h / 2;
  const r = Math.max(0, Math.min(radius, platform.w / 4, platform.h / 3));
  const exposed = (x: number, y: number, sx: number, sy: number): boolean => {
    for (const other of neighbors) {
      if (other === platform) continue;
      const xs = [(other.x - other.w / 2 - x) * sx, (other.x + other.w / 2 - x) * sx];
      const ys = [(other.y - other.h / 2 - y) * sy, (other.y + other.h / 2 - y) * sy];
      const u0 = Math.min(...xs), u1 = Math.max(...xs);
      const v0 = Math.min(...ys), v1 = Math.max(...ys);
      const alongSide = u0 < -EPSILON && u1 >= -EPSILON &&
        Math.min(v1, r) - Math.max(v0, 0) > EPSILON;
      const alongFace = v0 < -EPSILON && v1 >= -EPSILON &&
        Math.min(u1, r) - Math.max(u0, 0) > EPSILON;
      if (alongSide || alongFace) return false;
    }
    return true;
  };
  return {
    topLeft: exposed(left, top, 1, 1), topRight: exposed(right, top, -1, 1),
    bottomLeft: exposed(left, bottom, 1, -1), bottomRight: exposed(right, bottom, -1, -1),
  };
}

/** Special objects retain their authored silhouettes and interaction graphics. */
export function isRoundedTerrain(type: string): boolean {
  return ['grass', 'ground', 'sand', 'sandstone', 'snow', 'ice', 'stone', 'cave', 'castle',
    'metal', 'wood', 'ruins', 'space', 'cloud', 'bubble',
    'platform_easy', 'platform_medium', 'platform_hard'].includes(type);
}
