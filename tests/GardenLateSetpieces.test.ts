import { describe, expect, it } from 'vitest';
import { ALL_LEVELS } from '../src/data/levels';
import { getBiomeGravity } from '../src/config';
import { Physics } from '../src/engine/Physics';
import { findFormPocket } from '../src/engine/TemporaryFormRules';
import {
  LATE_ROOM_LEVELS, TURN_SWITCHES, advancePlanet, initialPlanet,
  advanceEcho, initialEcho, advanceTurn, initialTurn,
} from '../src/engine/GardenLateSetpieces';

const input = (dir: number, jump = false) => ({ left: dir < 0, right: dir > 0, jump });

describe('Späte optionale Spielräume', () => {
  it('setzt alle Eingänge auf erreichbaren festen Boden', () => {
    for (const id of Object.keys(LATE_ROOM_LEVELS).map(Number)) {
      const level = ALL_LEVELS[id - 1], pocket = findFormPocket(level);
      expect(pocket, `Level ${id}`).toBeDefined();
      const p = pocket!;
      const reachable = new Physics(level.platforms, level.width, level.height,
        level.movingPlatforms, getBiomeGravity(level.biome))
        .getReachablePlatforms(level.playerStart.x, level.playerStart.y);
      expect(reachable.some(s => !s.crumble && s.conveyor === undefined &&
        Math.abs(s.y - s.h / 2 - p.floor) < 1 &&
        p.x + 26 > s.x - s.w / 2 && p.x + 26 < s.x + s.w / 2)).toBe(true);
    }
  });

  it('erlaubt eine ganze Umrundung und zieht beim Sprung zum Planeten zurück', () => {
    const jump = advancePlanet(initialPlanet(), input(0, true), 16);
    expect(jump.radius).toBeGreaterThan(68);
    expect(jump.grounded).toBe(false);
    let p = initialPlanet();
    for (let i = 0; i < 1000 && !p.complete; i++) p = advancePlanet(p, input(1), 16);
    expect(p.complete).toBe(true);
    expect(p.lap).toBeGreaterThanOrEqual(Math.PI * 2);
    let back = initialPlanet();
    for (let i = 0; i < 200; i++) {
      back = advancePlanet(back, input(i % 40 < 20 ? 1 : -1), 16);
    }
    expect(back.complete).toBe(false);
  });

  it('spielt die aufgezeichnete Strecke ab und löst beide Hebel aus', () => {
    let e = initialEcho();
    const phases: string[] = [];
    for (let i = 0; i < 2000 && !e.complete; i++) {
      const target = e.phase === 'record' ? 485 : 145;
      const dir = Math.abs(e.x - target) < 3 ? 0 : Math.sign(target - e.x);
      const old = e.phase;
      e = advanceEcho(e, input(dir), 16);
      if (e.phase !== old) phases.push(e.phase);
    }
    expect(phases).toEqual(['record', 'return', 'playback', 'done']);
    expect(e.frames.length).toBeGreaterThan(10);
    expect(e.frames[0].x).toBeLessThan(160);
    expect(e.frames[e.frames.length - 1].x).toBeGreaterThan(460);
    expect(e.complete).toBe(true);
  });

  it('dreht die Schwerkraft über alle vier erreichbaren Schalter', () => {
    const gravity = [[0, 1], [-1, 0], [0, -1], [1, 0]];
    let t = initialTurn();
    const turns: number[] = [];
    for (let i = 0; i < 2500 && !t.complete; i++) {
      const g = gravity[t.rotation], target = TURN_SWITCHES[t.rotation];
      const tangent = (target.x - t.x) * g[1] - (target.y - t.y) * g[0];
      const old = t.rotation;
      t = advanceTurn(t, input(Math.abs(tangent) < 2 ? 0 : Math.sign(tangent)), 16);
      if (t.rotation !== old) turns.push(t.rotation);
    }
    expect(turns).toEqual([1, 2, 3]);
    expect(t.complete).toBe(true);
  });
});
