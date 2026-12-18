import { expect, it } from 'vitest';
import { EXIT_VELOCITY, swimSurface, WaterExit } from '../src/engine/WaterExit';

it('clears high banks for both player sizes and ignores overlapping water boundaries', () => {
  for (const half of [16, 24]) {
    const zones = [{ x: 6100, y: 500, w: 400, h: 180 }];
    const exit = new WaterExit();
    for (const y of [550, 512, 500, 497]) {
      const surface = swimSurface(true, zones, 6450, y, half);
      expect(exit.step(surface, y, -250, true, false, 16)).toBe(y === 497);
    }
    expect(500 + half - EXIT_VELOCITY ** 2 / 2400).toBeLessThan(320);
    expect(swimSurface(true, [], 700, 500 + half, half)).toBeUndefined();
    expect(swimSurface(true, [], 700, 501 + half, half)).toBe(500 + half);
  }
});

it('allows a late press once and prevents repeated jumps while holding at the surface', () => {
  const exit = new WaterExit();
  exit.step(568, 570, -250, false, false, 16);
  expect(exit.step(undefined, 567, -230, false, false, 16)).toBe(false);
  expect(exit.step(undefined, 550, -80, true, false, 100)).toBe(true);
  expect(exit.step(undefined, 540, -780, true, false, 16)).toBe(false);
  exit.step(568, 570, 600, true, false, 16);
  expect(exit.step(undefined, 567, -240, true, false, 16)).toBe(false);
});

it('rejects side exits, expired input, blocked heads and downward crossings', () => {
  for (const [y, vy, blocked] of [[600, -250, false], [567, -250, true], [567, 50, false], [567, -250, false]] as const) {
    const exit = new WaterExit();
    exit.step(568, 571, -250, false, false, 16);
    exit.step(undefined, y, vy, false, blocked, 16);
    expect(exit.step(undefined, y, vy, true, false, y === 567 && vy < 0 && !blocked ? 121 : 16)).toBe(false);
  }
});
