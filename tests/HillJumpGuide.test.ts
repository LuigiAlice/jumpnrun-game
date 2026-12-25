import { describe, expect, it, vi } from 'vitest';
import { ALL_LEVELS } from '../src/data/levels';
import { HillJumpGuide } from '../src/engine/HillJumpGuide';

function guideFixture() {
  const halo = { setPosition: vi.fn().mockReturnThis(), setDepth: vi.fn().mockReturnThis(),
    lineStyle: vi.fn().mockReturnThis(), strokeCircle: vi.fn().mockReturnThis(),
    fillStyle: vi.fn().mockReturnThis(), fillCircle: vi.fn().mockReturnThis(),
    setAlpha: vi.fn(), destroy: vi.fn() };
  const hint = { setScrollFactor: vi.fn().mockReturnThis(), setOrigin: vi.fn().mockReturnThis(),
    setDepth: vi.fn().mockReturnThis(), destroy: vi.fn() };
  const text = vi.fn(() => hint);
  const items = ALL_LEVELS[0].coins.map(c => ({ ...c, active: true, depth: 0 }));
  const guide = HillJumpGuide.create({ add: { graphics: () => halo, text } } as any,
    { getChildren: () => items } as any)!;
  const jump = (x = 680, apex = 478) => {
    guide.update(x, 530, true, true, 16);
    guide.update(x, apex, false, false, 120);
    guide.update(x, 530, true, false, 120);
  };
  return { guide, text, hint, halo, jump, items };
}

describe('Hügel auf der Blumenwiese', () => {
  it('zeigt die Sprunghilfe erst nach zwei kurzen Sprüngen und nur einmal', () => {
    const { guide, text, hint, halo, jump } = guideFixture();
    jump(300);
    jump();
    guide.update(680, 530, true, false, 200);
    expect(text).not.toHaveBeenCalled();
    jump();
    expect(text).toHaveBeenCalledOnce();
    jump();
    guide.update(680, 530, true, false, 4000);
    guide.destroy();
    expect(hint.destroy).toHaveBeenCalledOnce();
    expect(halo.destroy).toHaveBeenCalledOnce();
    expect(text).toHaveBeenCalledOnce();
  });

  it('verschwindet nach einem hohen Sprung, beim Einsammeln und beim Weiterlaufen', () => {
    for (const action of ['high', 'found', 'walk']) {
      const { guide, jump, items, text, halo } = guideFixture();
      jump();
      if (action === 'high') jump(680, 335);
      if (action === 'found') items.forEach(item => item.active = false);
      guide.update(action === 'walk' ? 1100 : 680, 530, true, false, 16);
      jump();
      expect(halo.destroy).toHaveBeenCalledOnce();
      expect(text).not.toHaveBeenCalled();
    }
  });
});
