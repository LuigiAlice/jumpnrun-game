import { describe, expect, it } from 'vitest';
import { MotionTrace } from '../src/engine/MotionTrace';

describe('MotionTrace', () => {
  it('interpolates game-time samples and delayed positions across uneven frames', () => {
    const trace = new MotionTrace(1000, 50);
    trace.update(0, 100, 0);
    trace.update(30, 70, 30);
    trace.update(100, 0, 70);
    expect(trace.samples().map(p => [p.x, p.y, p.time])).toEqual([
      [0, 100, 0], [50, 50, 50], [100, 0, 100],
    ]);
    expect(trace.atAge(25)).toEqual({ x: 75, y: 25, time: 75 });
    expect(trace.atAge(101)).toBeUndefined();
  });

  it('bounds history and clears teleports, invalid samples and long suspensions', () => {
    const trace = new MotionTrace(200, 50);
    trace.update(0, 0, 0);
    for (let i = 1; i <= 20; i++) trace.update(i * 10, 0, 50);
    expect(trace.samples().length).toBeLessThanOrEqual(6);
    trace.update(9000, 0, 16);
    expect(trace.samples()).toHaveLength(1);
    expect(trace.atAge(50)).toBeUndefined();
    trace.update(9010, 0, 600);
    expect(trace.samples()).toHaveLength(1);
    trace.update(NaN, 0, 16);
    expect(trace.samples()).toHaveLength(0);
  });
});
