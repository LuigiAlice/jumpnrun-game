import type { Platform } from '../data/levels';

const NON_WALKABLE = new Set(['lava', 'hidden', 'pipe']);

/** Surfaces that can visibly support a walking enemy. */
export function isWalkerSurface(type: string | undefined): boolean {
  return !!type && !NON_WALKABLE.has(type);
}

export interface WalkerSpawn { x: number; y: number }

/** Align the full Arcade body with a visible surface before the first physics step. */
export function walkerSpawn(
  origin: WalkerSpawn, width: number, height: number, platforms: readonly Platform[],
): WalkerSpawn | undefined {
  let best: WalkerSpawn | undefined;
  let bestCost = Infinity;
  for (const p of platforms) {
    if (!isWalkerSurface(p.type) || p.w < width + 4) continue;
    const left = p.x - p.w / 2 + width / 2 + 2;
    const right = p.x + p.w / 2 - width / 2 - 2;
    const x = Math.max(left, Math.min(right, origin.x));
    const top = p.y - p.h / 2;
    const y = top - height / 2 - 0.5;
    const dx = Math.abs(x - origin.x);
    const dy = Math.abs(y - origin.y);
    // Keep an invalid authored spawn near its intended location.
    if (dx > 400 || dy > 400) continue;
    const intersects = platforms.some(other => other !== p && isWalkerSurface(other.type) &&
      x + width / 2 > other.x - other.w / 2 + 0.1 &&
      x - width / 2 < other.x + other.w / 2 - 0.1 &&
      y + height / 2 > other.y - other.h / 2 + 0.1 &&
      y - height / 2 < other.y + other.h / 2 - 0.1);
    if (intersects) continue;
    const cost = dx * 1.5 + dy;
    if (cost < bestCost) { best = { x, y }; bestCost = cost; }
  }
  return best;
}

export interface GroundSpan { left: number; right: number; top: number }
export interface WalkerFeet { left: number; right: number; bottom: number }

/** Probe just ahead of the leading foot, including the next frame's movement. */
export function hasWalkerSupport(
  feet: WalkerFeet, velocityX: number, deltaMs: number, surfaces: readonly GroundSpan[],
): boolean {
  const ahead = 3 + Math.abs(velocityX) * Math.max(0, Math.min(deltaMs, 50)) / 1000;
  const x = velocityX < 0 ? feet.left - ahead : feet.right + ahead;
  return surfaces.some(p => x >= p.left && x <= p.right &&
    p.top >= feet.bottom - 5 && p.top <= feet.bottom + 7);
}
