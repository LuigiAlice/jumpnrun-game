import { describe, expect, it } from 'vitest';
import { ALL_LEVELS } from '../src/data/levels';
import {
  advanceEncounter, initialEncounter, encounterX, ENCOUNTER_PLANS,
  CRYSTAL_POINTS, GOOSE_POINTS, GOOSE_NEST, PEARL_GATE, type EncounterSample,
} from '../src/engine/GardenEncounters';
import { advanceChamber, chamberTide, initialChamberState, isChamberEbb } from '../src/engine/PearlChamber';
import {
  emptyGardenRewards, mergeGardenRewards, parseGardenRewards, gardenRewardLabel,
} from '../src/progress/gardenRewards';

const sample = (x: number, bottom: number, overrides: Partial<EncounterSample> = {}): EncounterSample => ({
  x, bottom, y: bottom - 16, vx: 300, vy: 0, grounded: true, ...overrides,
});

describe('Freiwillige Gartenaufgaben', () => {
  it('legt alle Markierungen auf vorhandene tragende Flächen', () => {
    const onSurface = (id: number, p: { x: number; top: number }) => {
      const level = ALL_LEVELS.find(l => l.id === id)!;
      return level.platforms.some(s => !s.crumble && !s.conveyor &&
        !['lava', 'water', 'pipe', 'pipe_top', 'hidden'].includes(s.type) &&
        Math.abs(s.y - s.h / 2 - p.top) < 1 && Math.abs(s.x - p.x) < s.w / 2);
    };
    for (const [id, point] of Object.entries(ENCOUNTER_PLANS)) {
      expect(onSurface(Number(id), point), `Level ${id}`).toBe(true);
    }
    for (const point of CRYSTAL_POINTS) expect(onSurface(3, point)).toBe(true);
    for (const point of [...GOOSE_POINTS, GOOSE_NEST]) expect(onSurface(41, point)).toBe(true);
    for (const point of [PEARL_GATE.valve, PEARL_GATE.door]) expect(onSurface(44, point)).toBe(true);
  });

  it('erkennt nur den Sprung über den aufgetauchten Maulwurf', () => {
    const plan = ENCOUNTER_PLANS[5];
    const state = { ...initialEncounter(), elapsed: 700 };
    const x = encounterX(plan, 716);
    expect(advanceEncounter(plan, state, sample(x, plan.top), 16).complete).toBe(false);
    expect(advanceEncounter(plan, state, sample(x, plan.top - 30, { grounded: false, vy: 200 }), 16).complete).toBe(true);
    expect(advanceEncounter(plan, initialEncounter(), sample(plan.x, plan.top - 30, { grounded: false, vy: 200 }), 16).complete).toBe(false);
  });

  it('erkennt Schneemann, Krabbe, Roboter und Geist anhand ihrer Aktionen', () => {
    const snow = ENCOUNTER_PLANS[23];
    const snowX = encounterX(snow, 16);
    expect(advanceEncounter(snow, initialEncounter(), sample(snowX, snow.top - 40, { grounded: false }), 16).complete).toBe(true);
    const crab = ENCOUNTER_PLANS[47];
    const approached = advanceEncounter(crab, initialEncounter(), sample(crab.x - 20, crab.top), 16);
    expect(approached.stage).toBe(1);
    expect(advanceEncounter(crab, approached, sample(crab.x - 140, crab.top, { vx: -300 }), 16).complete).toBe(true);
    const robot = ENCOUNTER_PLANS[53];
    const left = advanceEncounter(robot, initialEncounter(), sample(robot.x - 65, robot.top), 16);
    expect(advanceEncounter(robot, left, sample(robot.x + 65, robot.top), 16).complete).toBe(true);
    const ghost = ENCOUNTER_PLANS[62];
    const faced = advanceEncounter(ghost, initialEncounter(), sample(ghost.x - 60, ghost.top), 16);
    expect(advanceEncounter(ghost, faced, sample(ghost.x - 65, ghost.top, { vx: -300 }), 16).complete).toBe(true);
  });

  it('bewahrt Belohnungen ohne Duplikate und erlaubt das Ablegen der Kappe', () => {
    const one = mergeGardenRewards(emptyGardenRewards(), { crystals: [0, 0, 2], geeseRescued: true, featherCap: true });
    expect(one.crystals).toEqual([0, 2]);
    expect(one.featherEquipped).toBe(true);
    const two = mergeGardenRewards({ ...one, featherEquipped: false }, { crystals: [1, 2], medals: ['apple'], encounters: ['ghost'] });
    expect(two).toMatchObject({ crystals: [0, 1, 2], featherEquipped: false, medals: ['apple'], encounters: ['ghost'] });
    expect(parseGardenRewards(JSON.stringify(two))).toEqual(two);
    expect(parseGardenRewards('{kaputt')).toEqual(emptyGardenRewards());
    expect(parseGardenRewards('{"version":1,"featherCap":true}').featherCap).toBe(false);
    expect(gardenRewardLabel(40)).toContain('Federkappe');
    expect(gardenRewardLabel(0)).toBe('');
  });

  it('hält die Perlenkammer auch bei großen Zeitschritten sicher', () => {
    const start = initialChamberState();
    const jump = advanceChamber(start, { left: false, right: true, jump: true }, 16);
    expect(jump.vy).toBeLessThan(0);
    expect(jump.grounded).toBe(false);
    const held = advanceChamber(jump, { left: false, right: true, jump: true }, 10000);
    expect(held.feet).toBeLessThan(240);
    const exit = advanceChamber({ ...start, x: 620, feet: 100, grounded: false, elapsed: 5000, pearls: [0, 1, 2] },
      { left: false, right: false, jump: true }, 16);
    expect(exit.complete).toBe(true);
    const noPearls = advanceChamber({ ...start, x: 620 }, { left: false, right: false, jump: false }, 16);
    expect(noPearls.complete).toBe(false);
  });
  it('öffnet bei Ebbe und erlaubt Schwimmen zur Decke bei Flut', () => {
    expect(isChamberEbb(0)).toBe(true);
    expect(isChamberEbb(5000)).toBe(false);
    expect(isChamberEbb(10500)).toBe(true);
    expect(chamberTide(5000)).toBe(58);
    const high = { ...initialChamberState(), elapsed: 5000, feet: 130, grounded: false };
    const swim = advanceChamber(high, { left: false, right: false, jump: true }, 16);
    expect(swim.feet).toBeLessThan(high.feet);
  });
  it('erlaubt einen vollständigen Sprungweg durch die Perlenkammer', () => {
    let state = initialChamberState();
    const jumpAt = [43, 218, 360];
    let jumps = 0;
    for (let frame = 0; frame < 1000 && !state.complete; frame++) {
      const startJump = state.grounded && jumps < jumpAt.length && state.x >= jumpAt[jumps];
      const jump = startJump || state.x >= 600;
      if (startJump) jumps++;
      state = advanceChamber(state, { left: false, right: true, jump }, 16);
    }
    expect(state.pearls).toEqual([0, 1, 2]);
    expect(state.complete).toBe(true);
  });
});
