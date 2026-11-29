import { expect, it } from 'vitest';
import { orchardApplePosition } from '../src/engine/OrchardApple';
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
