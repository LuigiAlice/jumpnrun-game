import { expect, it } from 'vitest';
import { ALL_LEVELS, type Platform } from '../src/data/levels';
import { canTraverseStageRoute } from './stageRouteJump';

it('crosses the first Magmasprünge lake on the lower basalt route at walking speed', () => {
  const level = ALL_LEVELS[55];
  const at = (x: number): Platform => {
    const platform = level.platforms.find(p => p.x === x && p.type === 'stone');
    if (!platform) throw new Error(`L56 basalt platform missing at x=${x}`);
    return platform;
  };
  const source = at(1990);
  const targets = [2560, 2820, 3080, 3340, 4000].map(at);
  // The route sampler bounds its search around the trigger, so recenter at each landing.
  for (let i = 0; i < targets.length; i++) {
    const from = i === 0 ? source : targets[i - 1];
    const to = targets[i];
    const anchor = from.x + from.w / 2 - 30;
    expect(canTraverseStageRoute(level, from, [to], anchor), `L56 hop ${from.x} → ${to.x}`).toBe(true);
  }
});
