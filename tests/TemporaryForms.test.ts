import { describe, expect, it } from 'vitest';
import { ALL_LEVELS } from '../src/data/levels';
import { BIOME_GRAVITY, PHYSICS } from '../src/config';
import { Physics } from '../src/engine/Physics';
import {
  FORM_LEVELS, findFormPocket, formScale, stepFormMotion, type FormMotionInput,
} from '../src/engine/TemporaryFormRules';

const input = (changes: Partial<FormMotionInput>): FormMotionInput => ({
  form: 'bee', jumpDown: false, wasJumpDown: false, grounded: false,
  jumped: false, swimming: false, velocityY: 200, flaps: 0, ...changes,
});

describe('Temporary forms', () => {
  it('places each of the eight optional rooms on a reachable static surface', () => {
    expect(new Set(Object.values(FORM_LEVELS).map(d => d.form)).size).toBe(8);
    for (const id of Object.keys(FORM_LEVELS).map(Number)) {
      const level = ALL_LEVELS[id - 1];
      const pocket = findFormPocket(level);
      expect(pocket, `Level ${id}`).toBeDefined();
      if (!pocket) continue;
      const physics = new Physics(level.platforms, level.width, level.height,
        level.movingPlatforms, BIOME_GRAVITY[level.biome] ?? PHYSICS.GRAVITY);
      const surfaces = physics.getReachablePlatforms(level.playerStart.x, level.playerStart.y);
      expect(surfaces.some(p =>
        Math.abs(p.y - p.h / 2 - pocket.floor) < 1 &&
        p.x - p.w / 2 <= pocket.x && p.x + p.w / 2 >= pocket.x + pocket.width
      ), `Level ${id}`).toBe(true);
      expect(pocket.floor).toBeGreaterThanOrEqual(220);
    }
  });

  it('limits bee flaps and restores them on landing', () => {
    expect(stepFormMotion(input({ jumpDown: true }))).toEqual({ velocityY: -520, flaps: 1 });
    expect(stepFormMotion(input({ jumpDown: true, wasJumpDown: true, flaps: 2 }))).toEqual({ velocityY: 200, flaps: 2 });
    expect(stepFormMotion(input({ jumpDown: true, flaps: 4 }))).toEqual({ velocityY: 200, flaps: 4 });
    expect(stepFormMotion(input({ grounded: true, flaps: 4 })).flaps).toBe(0);
  });

  it('provides glide, frog jumps and controlled bubble ascent', () => {
    expect(stepFormMotion(input({ form: 'glider', jumpDown: true })).velocityY).toBe(115);
    expect(stepFormMotion(input({ form: 'glider', jumpDown: false })).velocityY).toBe(200);
    expect(stepFormMotion(input({ form: 'frog', jumped: true })).velocityY).toBe(-1250);
    expect(stepFormMotion(input({ form: 'frog', swimming: true, jumpDown: true })).velocityY).toBe(-420);
    expect(stepFormMotion(input({ form: 'bubble', jumpDown: true, velocityY: -900 })).velocityY).toBe(-240);
    expect(stepFormMotion(input({ form: 'bubble', jumpDown: true })).velocityY).toBe(-160);
  });

  it('uses smaller tunnel forms and a larger giant', () => {
    expect(48 * formScale('mini').y).toBeLessThan(29);
    expect(48 * formScale('roll').y).toBeLessThan(29);
    expect(formScale('giant').y).toBeGreaterThan(1);
    expect(formScale('ghost')).toEqual({ x: 1, y: 1 });
  });
});
