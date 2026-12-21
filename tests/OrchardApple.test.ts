import { expect, it } from 'vitest';
import { advanceOrchardRace, ORCHARD_FINISH_X, ORCHARD_TRAVEL_MS, orchardApplePosition } from '../src/engine/OrchardApple';
import { ALL_LEVELS } from '../src/data/levels';

it('rolls over the second hill to show the broad lower landing', () => {
  const start = orchardApplePosition(0);
  const end = orchardApplePosition(1550);
  expect(start).toEqual({ x: 5140, y: 409 });
  expect(end).toEqual({ x: 5580, y: 459 });
  expect(orchardApplePosition(200).y).toBeLessThan(start.y);
  expect(orchardApplePosition(3000)).toEqual(end);
  expect(ALL_LEVELS[1].platforms.some(p =>
    Math.abs(p.x - end.x) <= p.w / 2 && p.y - p.h / 2 === end.y + 21,
  )).toBe(true);
});

it('starts at the hill and records a win only before the apple reaches the basket', () => {
  const idle = { elapsed: null, playerWon: null };
  expect(advanceOrchardRace(idle, 4900, 430, 100)).toEqual(idle);
  expect(advanceOrchardRace(idle, 5140, 900, 100)).toEqual(idle);
  const started = advanceOrchardRace(idle, 5140, 430, 100);
  expect(started).toEqual({ elapsed: 100, playerWon: null });
  expect(advanceOrchardRace(started, ORCHARD_FINISH_X, 900, 100).playerWon).toBeNull();
  const won = advanceOrchardRace(started, ORCHARD_FINISH_X, 480, 1200);
  expect(won.playerWon).toBe(true);
  expect(advanceOrchardRace(won, 6000, 500, 500)).toEqual({ elapsed: ORCHARD_TRAVEL_MS, playerWon: true });
  const lost = advanceOrchardRace(started, 5300, 430, ORCHARD_TRAVEL_MS);
  expect(lost.playerWon).toBe(false);
  expect(advanceOrchardRace(lost, ORCHARD_FINISH_X, 480, 16).playerWon).toBe(false);
});
