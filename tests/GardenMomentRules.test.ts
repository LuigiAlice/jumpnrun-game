import { describe, expect, it } from 'vitest';
import { ALL_LEVELS } from '../src/data/levels';
import { GARDEN_MOMENTS, MOMENT_PALETTES } from '../src/engine/GardenMomentData';
import { advanceMoment, findMomentSite, initialMoment, type MomentBody } from '../src/engine/GardenMomentRules';

const floor: MomentBody = { x: 0, top: -32, bottom: 0, vx: 0, vy: 0, grounded: true };
const step = (action: Parameters<typeof advanceMoment>[0], state: ReturnType<typeof initialMoment>,
  body: Partial<MomentBody>, delta = 16) => advanceMoment(action, state, { ...floor, ...body }, delta);

describe('Zaubergarten-Spielmomente', () => {
  it('ordnet jedem Level einen benannten Moment zu', () => {
    expect(GARDEN_MOMENTS).toHaveLength(ALL_LEVELS.length);
    expect(new Set(GARDEN_MOMENTS.map(m => m.name)).size).toBe(90);
    expect(MOMENT_PALETTES).toHaveLength(15);
  });

  it('findet für alle Level eine erreichbare feste Spielfläche', () => {
    const missing = ALL_LEVELS.filter(level => !findMomentSite(level)).map(level => level.id);
    expect(missing).toEqual([]);
  }, 60000);

  it('erkennt Landungen erst nach einem Sprung', () => {
    let state = initialMoment();
    state = step('land', state, { x: -65 });
    expect(state.step).toBe(0);
    state = step('land', state, { x: -65, bottom: -50, top: -82, vy: -200, grounded: false });
    state = step('land', state, { x: -65 });
    expect(state.step).toBe(1);
    state = step('land', state, { x: 65, bottom: -50, top: -82, vy: -200, grounded: false });
    state = step('land', state, { x: 65 });
    expect(state.complete).toBe(true);
  });

  it('weckt die drei Blüten erst durch einzelne Landungen', () => {
    let state = initialMoment();
    for (const x of [-65, 0, 65]) {
      state = step('bloom', state, { x, grounded: false, vy: -200, bottom: -40 });
      state = step('bloom', state, { x });
    }
    expect(state).toMatchObject({ step: 3, complete: true });
  });

  it('setzt das Apfelrennen zurück und verlangt eine Landung vor dem Korb', () => {
    let state = step('race', initialMoment(), { x: -75 });
    state = advanceMoment('race', state, { ...floor, x: -75 }, 1100);
    for (let i = 0; i < 10; i++) state = step('race', state, { x: -75 }, 100);
    expect(state).toMatchObject({ step: 0, ball: -65 });
    state = step('race', state, { x: -75 });
    state = step('race', state, { x: 65, grounded: false, vy: -200, bottom: -45 });
    state = step('race', state, { x: 65 });
    expect(state.complete).toBe(true);
  });

  it('erkennt Klopfen, Füttern und die vorgeführte Pfeifenfolge', () => {
    let knock = initialMoment();
    for (let i = 0; i < 2; i++) {
      knock = step('knock', knock, { grounded: false, vy: -200 });
      knock = step('knock', knock, {});
    }
    expect(knock.complete).toBe(true);
    let feed = initialMoment();
    for (const [x, bottom] of [[-75, -78], [0, -100], [75, -78]]) {
      feed = step('feed', feed, { x, bottom, top: bottom - 32, grounded: false });
    }
    expect(feed.complete).toBe(true);
    let melody = initialMoment();
    for (let i = 0; i < 18; i++) melody = step('melody', melody, { x: 0 }, 100);
    expect(melody.choice).toBe(1);
    for (const x of [-80, 80, 0]) melody = step('melody', melody, { x });
    expect(melody.complete).toBe(true);
  });

  it('erfordert bei Halten und Drehen tatsächliche Aktionen', () => {
    let held = initialMoment();
    for (let i = 0; i < 10; i++) held = step('hold', held, {}, 100);
    expect(held.complete).toBe(true);
    let turn = initialMoment();
    for (const x of [-75, 75, -75]) turn = step('turn', turn, { x });
    expect(turn.complete).toBe(true);
  });

  it('akzeptiert einen Zaubertreffer und hält abgeschlossene Szenen stabil', () => {
    const s = advanceMoment('shoot', initialMoment(), floor, 16, [{ x: 0, y: -52 }]);
    expect(s.complete).toBe(true);
    expect(advanceMoment('shoot', s, floor, 16)).toBe(s);
  });
});
