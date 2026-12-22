import { describe, expect, it, vi } from 'vitest';
import { ALL_LEVELS } from '../src/data/levels';
import { getBiomeGravity } from '../src/config';
import { Physics } from '../src/engine/Physics';
import {
  advanceJourney, drawJourney, initialJourney, journeySite, type JourneyAction, type JourneySite,
} from '../src/engine/MiddleJourney';

const site = (action: JourneyAction): JourneySite => ({ id: 31, x: 100, y: 500, action });
function body(x = 100, bottom = 500, grounded = true, vx = 0, vy = 0): any {
  return {
    enable: true, center: { x, y: bottom - 16 }, bottom,
    blocked: { down: grounded }, touching: { down: false }, velocity: { x: vx, y: vy },
  };
}

describe('Middle journey on permanent terrain', () => {
  it('rejects landing on the wooden platform above the marked stone in 7-2', () => {
    const stone = journeySite(ALL_LEVELS[37])!;
    expect(stone).toMatchObject({ action: 'land', y: 670 });
    const air = advanceJourney(stone, initialJourney(), body(3490, 550, false), 16);
    const wood = advanceJourney(stone, air.state, body(3490, 560), 16);
    expect(wood.earned).toBe(false);
    expect(advanceJourney(stone, wood.state, body(stone.x, stone.y), 16).earned).toBe(false);
    const falling = advanceJourney(stone, wood.state, body(stone.x, 655, false), 16);
    expect(advanceJourney(stone, falling.state, body(stone.x, stone.y), 16).earned).toBe(true);
  });

  it('earns a landing on the first near frame after falling in from outside the band', () => {
    const stone = journeySite(ALL_LEVELS[37])!;
    const outside = advanceJourney(stone, initialJourney(), body(stone.x - 400, stone.y - 120, false, 0, 600), 16);
    expect(outside.earned).toBe(false);
    expect(advanceJourney(stone, outside.state, body(stone.x, stone.y), 16).earned).toBe(true);
    // Walking in grounded never earns, even from inside the band.
    const onGround = advanceJourney(stone, initialJourney(), body(stone.x - 400, stone.y, true), 16);
    const walking = advanceJourney(stone, onGround.state, body(stone.x - 100, stone.y, true), 16);
    expect(walking.earned).toBe(false);
    expect(advanceJourney(stone, walking.state, body(stone.x, stone.y), 16).earned).toBe(false);
  });

  it('anchors all thirty sites to permanent terrain', () => {
    const sites = ALL_LEVELS.slice(30, 60).map(journeySite);
    expect(sites.every(Boolean)).toBe(true);
    expect(new Set(sites.map(s => s!.id)).size).toBe(30);
    expect(new Set(sites.map(s => s!.action)).size).toBe(5);
    for (const [i, s] of sites.entries()) {
      const p = s!;
      expect(ALL_LEVELS[30 + i].platforms.some(surface =>
        !surface.crumble && !surface.type.startsWith('platform_') &&
        !['lava', 'water', 'pipe', 'pipe_top', 'hidden', 'brick', 'brick_multi', 'brick_secret'].includes(surface.type) &&
        Math.abs(surface.y - surface.h / 2 - p.y) < 0.01 &&
        p.x >= surface.x - surface.w / 2 && p.x <= surface.x + surface.w / 2
      ), 'L' + p.id).toBe(true);
    }
    expect(journeySite(ALL_LEVELS[29])).toBeUndefined();
    expect(journeySite(ALL_LEVELS[60])).toBeUndefined();
    expect(journeySite(ALL_LEVELS[49])).toMatchObject({ x: 1280, y: 820 });
  });

  it('keeps every main-path response reachable from the level start', () => {
    for (const level of ALL_LEVELS.slice(30, 60)) {
      const site = journeySite(level)!;
      const platforms = level.platforms.filter(p =>
        !['lava', 'pipe', 'pipe_top', 'hidden', 'brick', 'brick_multi', 'brick_secret'].includes(p.type));
      const physics = new Physics(platforms, level.width, level.height, level.movingPlatforms ?? [], getBiomeGravity(level.biome));
      const reachable = physics.getReachablePlatforms(level.playerStart.x, level.playerStart.y);
      expect(reachable.some(p => p.x - p.w / 2 <= site.x && p.x + p.w / 2 >= site.x &&
        Math.abs(p.y - p.h / 2 - site.y) < 1), `L${level.id}: reachable response`).toBe(true);
    }
  }, 30000);

  it('requires an actual jump or landing near the site', () => {
    const jump = site('jump');
    expect(advanceJourney(jump, initialJourney(), body(100, 500, true, 0, -300), 16).earned).toBe(false);
    expect(advanceJourney(jump, initialJourney(), body(500, 500, false, 0, -300), 16).earned).toBe(false);
    expect(advanceJourney(jump, initialJourney(), body(100, 480, false, 0, -300), 16).earned).toBe(true);
    const land = site('land');
    const air = advanceJourney(land, initialJourney(), body(100, 470, false, 0, 100), 16);
    const landed = advanceJourney(land, air.state, body(), 16);
    expect(landed.earned).toBe(true);
    expect(advanceJourney(land, landed.state, body(), 1000).earned).toBe(false);
  });

  it('requires a continuous pause or an actual direction reversal', () => {
    const pause = site('pause');
    let state = advanceJourney(pause, initialJourney(), body(), 350).state;
    state = advanceJourney(pause, state, body(100, 500, true, 300), 10).state;
    expect(advanceJourney(pause, state, body(), 200).earned).toBe(false);
    state = advanceJourney(pause, state, body(), 200).state;
    expect(advanceJourney(pause, state, body(), 300).earned).toBe(true);
    const turn = site('turn');
    state = advanceJourney(turn, initialJourney(), body(90, 500, true, 300), 16).state;
    state = advanceJourney(turn, state, body(), 16).state;
    expect(advanceJourney(turn, state, body(90, 500, true, -300), 16).earned).toBe(true);
    expect(advanceJourney(site('pass'), initialJourney(), body(100), 16).earned).toBe(true);
  });

  it('draws all thirty motifs before and after the response', () => {
    const art: any = {};
    for (const method of ['lineStyle', 'lineBetween', 'fillStyle', 'fillEllipse',
      'strokeEllipse', 'fillRoundedRect', 'fillTriangle']) art[method] = vi.fn().mockReturnThis();
    for (const level of ALL_LEVELS.slice(30, 60)) {
      const s = journeySite(level)!;
      drawJourney(art, s, initialJourney(), 500);
      drawJourney(art, s, { ...initialJourney(), age: 600 }, 1100);
    }
    expect(art.fillEllipse).toHaveBeenCalled();
    expect(art.lineBetween).toHaveBeenCalled();
    expect(art.fillRoundedRect).toHaveBeenCalled();
  });
});
