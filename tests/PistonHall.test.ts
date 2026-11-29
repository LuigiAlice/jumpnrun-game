import { expect, it } from 'vitest';
import { PISTONS, PISTON_STAMP, pistonState } from '../src/engine/PistonHall';
import { ALL_LEVELS } from '../src/data/levels';
import { BIOME_GRAVITY } from '../src/config';

it('staggers the three visual cues and repeats each after a full cycle', () => {
  for (const index of [0, 1, 2]) {
    const onset = 540 * index;
    expect(pistonState(onset - 1, index)).toEqual({ lift: 0, lit: false, extended: false, beat: -1 });
    expect(pistonState(onset, index)).toEqual({ lift: 0, lit: true, extended: false, beat: 0 });
    expect(pistonState(onset + 250, index)).toMatchObject({ lift: 34, extended: true });
    expect(pistonState(onset + 3240, index)).toEqual({ lift: 0, lit: true, extended: false, beat: 1 });
  }
});

it('keeps every piston above the maintenance floor and within normal jump range', () => {
  const level = ALL_LEVELS[49];
  const ledge = level.platforms.find(p => p.y - p.h / 2 === PISTON_STAMP.y)!;
  const left = ledge.x - ledge.w / 2;
  const right = ledge.x + ledge.w / 2;
  let previous = { x: PISTON_STAMP.x, top: PISTON_STAMP.y, width: PISTON_STAMP.width };
  for (const piston of PISTONS) {
    expect(piston.x - piston.width / 2).toBeGreaterThan(left);
    expect(piston.x + piston.width / 2).toBeLessThan(right);
    const rise = previous.top - piston.top + 34;
    const g = BIOME_GRAVITY.factory ?? 2000;
    const flight = (900 + Math.sqrt(900 ** 2 - 2 * g * rise)) / g;
    const edgeGap = Math.abs(piston.x - previous.x) - (piston.width + previous.width) / 2;
    expect(edgeGap).toBeLessThan(flight * 300);
    previous = piston;
  }
  const end = PISTONS[2];
  expect(end.x - end.width / 2 - 1440).toBeLessThan(30);
  expect(end.top).toBeGreaterThan(460);
});

it('keeps all three caps fully extended throughout a common traversal window', () => {
  // The later cap needs 1080ms to hear its cue and 245ms to extend.
  // The first cap only starts retracting 500ms before its 3240ms reset.
  const start = 1325;
  const end = 2740;
  for (const elapsed of [start, (start + end) / 2, end]) {
    expect(PISTONS.every((_, index) => pistonState(elapsed, index).lift === 34)).toBe(true);
  }
  // A player starting on the stamp may take each staggered rise immediately.
  const g = BIOME_GRAVITY.factory ?? 2000;
  let arrival = 0;
  let top = PISTON_STAMP.y as number;
  for (const [index, piston] of PISTONS.entries()) {
    const finalTop = piston.top - 34;
    arrival += 1000 * (900 + Math.sqrt(900 ** 2 - 2 * g * (top - finalTop))) / g;
    expect(pistonState(arrival, index)).toMatchObject({ lift: 34, extended: true });
    top = finalTop;
  }
});
