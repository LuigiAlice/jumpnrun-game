import { describe, expect, it, vi } from 'vitest';
import { ALL_LEVELS } from '../src/data/levels';
import {
  matchesSceneStep0610, scenePlan0610, WorldScenes0610, type SceneStep0610,
} from '../src/engine/WorldScenes0610';
import { COOLING_LEDGE, COURTYARD_AWNINGS, CRATER_RINGS } from '../src/engine/MiddleWorldScenes';
import { LAGOON_BUOYS, buoyTop } from '../src/engine/RisingBuoys';
import { PISTON_STAMP, PISTONS } from '../src/engine/PistonHall';
import { PARCEL_STACK } from '../src/engine/ParcelRoute';
import { middleLandmarkPoses } from '../src/engine/MiddleMovingLandmarks';
import { journeySite } from '../src/engine/MiddleJourney';

function bodyAt(step: SceneStep0610): any {
  const y = step.action === 'near' ? step.y : step.y - 16;
  const bottom = step.action === 'near' ? y + 16 : step.y;
  return {
    enable: true, blocked: { down: true }, touching: { down: false },
    left: step.x - 11, right: step.x + 11, top: bottom - 32, bottom,
    center: { x: step.x, y }, velocity: { x: 0, y: 0 },
  };
}

function fixture(id: number) {
  const art: any = {};
  for (const method of [
    'setDepth', 'clear', 'lineStyle', 'lineBetween', 'strokeCircle', 'strokeEllipse',
    'fillStyle', 'fillCircle', 'fillEllipse', 'fillTriangle', 'fillRoundedRect', 'fillRect',
    'beginPath', 'moveTo', 'lineTo', 'strokePath',
  ]) art[method] = vi.fn().mockReturnThis();
  art.destroy = vi.fn();
  const body = bodyAt(scenePlan0610(ALL_LEVELS[id - 1])!.steps[0]);
  const note = vi.fn(), reward = vi.fn();
  const scene: any = { add: { graphics: () => art } };
  const runtime = WorldScenes0610.create(scene, { body } as any, ALL_LEVELS[id - 1], { note, reward })!;
  return { runtime, body, art, note, reward };
}

describe('World scenes 06–10', () => {
  it('records a real main-path response once for the album', () => {
    const { runtime, body, reward } = fixture(31);
    const site = journeySite(ALL_LEVELS[30])!;
    expect(site.action).toBe('jump');
    expect(runtime.hasResponded).toBe(false);
    Object.assign(body, {
      center: { x: site.x, y: site.y - 36 },
      bottom: site.y - 20, top: site.y - 52,
      left: site.x - 11, right: site.x + 11,
      blocked: { down: false }, touching: { down: false },
      velocity: { x: 0, y: -300 },
    });
    runtime.update(16);
    expect(runtime.hasResponded).toBe(true);
    runtime.update(500);
    expect(reward).toHaveBeenCalledOnce();
    runtime.destroy();
  });
  it('places each landing and pause on actual terrain or its authored dynamic support', () => {
    type Support = { x: number; y: number; width: number };
    for (const level of ALL_LEVELS.slice(30, 60)) {
      const event = level.stageEvents?.[0];
      const support: Support[] = level.platforms
        .filter(p => p.type !== 'lava' && p.type !== 'hidden' && !p.crumble)
        .map(p => ({ x: p.x, y: p.y - p.h / 2, width: p.w }));
      for (const p of event?.targets || []) support.push({ x: p.x, y: p.y - p.h / 2, width: p.w });
      if (level.id === 31 && event) support.push({
        x: event.trigger.x + event.trigger.w / 2 + 35,
        y: event.trigger.y + event.trigger.h - 34, width: 22,
      });
      if (level.id === 38) for (const { awning } of COURTYARD_AWNINGS) {
        support.push({ x: awning.x, y: awning.y, width: awning.width });
      }
      if ([45, 52, 56].includes(level.id)) {
        for (const time of [0, Math.PI / (2 * 0.75) * 1000, Math.PI / 0.85 * 1000]) {
          for (const p of middleLandmarkPoses(level.id, time, 2000)) {
            support.push({ x: p.x, y: p.top, width: p.width });
          }
        }
      }
      if (level.id === 48) for (const x of LAGOON_BUOYS) support.push({ x, y: buoyTop(780), width: 42 });
      if (level.id === 49) support.push({ x: PARCEL_STACK.x, y: PARCEL_STACK.top, width: PARCEL_STACK.width });
      if (level.id === 50) {
        support.push(PISTON_STAMP);
        for (const p of PISTONS) support.push({ x: p.x, y: p.top, width: p.width });
      }
      if (level.id === 55) support.push({ x: COOLING_LEDGE.x, y: COOLING_LEDGE.top, width: COOLING_LEDGE.width });
      if (level.id === 58) for (const r of CRATER_RINGS) support.push({ x: r.x, y: r.y, width: r.width });
      for (const step of scenePlan0610(level)!.steps) {
        if (!['land', 'hold', 'return', 'movingLand'].includes(step.action)) continue;
        const found = support.some(p =>
          Math.abs(p.x - step.x) < (p.width + step.width) / 2 &&
          (step.action === 'movingLand'
            ? p.y >= (step.minY ?? step.y) - 4 && p.y <= step.y + 4
            : Math.abs(p.y - step.y) < 4));
        expect(found, `L${level.id} ${step.action} at ${step.x}, ${step.y}`).toBe(true);
      }
    }
  });
  it('provides a distinct optional scene for each of the thirty levels', () => {
    const plans = ALL_LEVELS.slice(30, 60).map(scenePlan0610);
    expect(plans.every(p => p && p.steps.length >= 2)).toBe(true);
    expect(new Set(plans.map(p => p!.name)).size).toBe(30);
    for (const p of plans) for (const step of p!.steps) {
      expect(Number.isFinite(step.x) && Number.isFinite(step.y)).toBe(true);
      expect(step.x).toBeGreaterThan(0);
      expect(step.width).toBeGreaterThanOrEqual(0);
    }
    expect(scenePlan0610(ALL_LEVELS[29])).toBeUndefined();
    expect(scenePlan0610(ALL_LEVELS[60])).toBeUndefined();
  });

  it('requires ground contact for landings and upward motion for jumps', () => {
    const step: SceneStep0610 = { action: 'land', x: 100, y: 500, width: 80 };
    const body = bodyAt(step);
    expect(matchesSceneStep0610(step, body)).toBe(true);
    body.blocked.down = false;
    expect(matchesSceneStep0610(step, body)).toBe(false);
    body.velocity.y = -250;
    expect(matchesSceneStep0610({ ...step, action: 'rise' }, body)).toBe(true);
    body.velocity.y = 250;
    expect(matchesSceneStep0610({ ...step, action: 'rise' }, body)).toBe(false);
    body.enable = false;
    expect(matchesSceneStep0610({ ...step, action: 'enter' }, body)).toBe(false);
  });

  it('uses the moving landing height interval and checks floating contacts in both axes', () => {
    const moving: SceneStep0610 = { action: 'movingLand', x: 100, y: 500, minY: 466, width: 70 };
    const body = bodyAt(moving);
    body.bottom = 480;
    expect(matchesSceneStep0610(moving, body)).toBe(true);
    body.bottom = 510;
    expect(matchesSceneStep0610(moving, body)).toBe(false);
    const floating: SceneStep0610 = { action: 'near', x: 100, y: 500, width: 0, radius: 32 };
    body.center.y = 540;
    expect(matchesSceneStep0610(floating, body)).toBe(false);
    body.center.y = 500;
    expect(matchesSceneStep0610(floating, body)).toBe(true);
  });

  it('advances holds only with continuous game time and awards once', () => {
    const { runtime, body, note, reward, art } = fixture(32);
    runtime.update(300);
    expect(runtime.progress).toBe(0);
    body.blocked.down = false;
    runtime.update(100);
    body.blocked.down = true;
    runtime.update(300);
    expect(runtime.progress).toBe(0);
    runtime.update(150);
    expect(runtime.progress).toBe(1);
    const [, rise, land] = scenePlan0610(ALL_LEVELS[31])!.steps;
    Object.assign(body, bodyAt(rise));
    body.blocked.down = false;
    body.velocity.y = -400;
    runtime.update(16);
    expect(runtime.progress).toBe(2);
    Object.assign(body, bodyAt(land));
    runtime.update(16);
    runtime.update(16);
    expect(runtime.progress).toBe(3);
    expect(note).toHaveBeenCalledTimes(3);
    expect(reward).toHaveBeenCalledOnce();
    runtime.destroy();
    runtime.destroy();
    expect(art.destroy).toHaveBeenCalledOnce();
  });

  it('accepts each authored sequence and never rewards a distant player', () => {
    for (let id = 31; id <= 60; id++) {
      const { runtime, body, reward } = fixture(id);
      const steps = scenePlan0610(ALL_LEVELS[id - 1])!.steps;
      body.center.x = -10000;
      body.left = -10010;
      body.right = -9990;
      runtime.update(500);
      expect(runtime.progress, `L${id} distant`).toBe(0);
      for (const step of steps) {
        Object.assign(body, bodyAt(step));
        if (step.action === 'rise') {
          body.blocked.down = false;
          body.velocity.y = -400;
        }
        if (step.action === 'return') body.velocity.x = -300;
        runtime.update(step.action === 'hold' ? 450 : 16);
      }
      expect(runtime.progress, `L${id}`).toBe(steps.length);
      expect(runtime.hasResponded, `L${id} completed`).toBe(true);
      expect(reward, `L${id}`).toHaveBeenCalledOnce();
      runtime.destroy();
    }
  });
});
