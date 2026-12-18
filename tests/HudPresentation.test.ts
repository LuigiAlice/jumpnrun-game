import { describe, expect, it, vi } from 'vitest';
import { GAME_WIDTH } from '../src/config';
import { drawHudCards, HUD_CARDS, HUD_CARD_WIDTH, HUD_TEXT_COLOR, HUD_TEXT_INSET, hudTextX, timerColor } from '../src/rendering/hud';

describe('readable status panels', () => {
  it('keeps every card inside the canvas with a margin', () => {
    expect(HUD_CARDS).toHaveLength(5);
    for (const card of HUD_CARDS) {
      expect(card.x).toBeGreaterThanOrEqual(10);
      expect(card.x + HUD_CARD_WIDTH).toBeLessThanOrEqual(GAME_WIDTH - 10);
    }
  });

  it('aligns each label and value to the inset of its own card', () => {
    expect(new Set(HUD_CARDS.map(card => card.icon)).size).toBe(5);
    for (const card of HUD_CARDS) {
      expect(hudTextX(card.icon)).toBe(card.x + HUD_TEXT_INSET);
      expect(hudTextX(card.icon)).toBeGreaterThan(card.x);
      expect(hudTextX(card.icon)).toBeLessThan(card.x + HUD_CARD_WIDTH);
    }
  });

  it('uses dark timer colors for normal, warning and urgent states', () => {
    expect(timerColor(100)).toBe(HUD_TEXT_COLOR);
    expect(timerColor(99)).toBe('#94500c');
    expect(timerColor(49)).toBe('#a32334');
    const luminance = (hex: string) => {
      const rgb = hex.match(/\w\w/g)!.map(c => parseInt(c, 16) / 255)
        .map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
      return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
    };
    for (const seconds of [200, 75, 20]) {
      expect((luminance('fffcf0') + 0.05) / (luminance(timerColor(seconds)) + 0.05)).toBeGreaterThan(4.5);
    }
  });

  it('draws five framed panels and their status symbols', () => {
    const g: Record<string, ReturnType<typeof vi.fn>> = {};
    for (const method of ['fillStyle', 'fillRoundedRect', 'lineStyle', 'strokeRoundedRect', 'fillCircle',
      'fillTriangle', 'strokeEllipse', 'lineBetween', 'strokeCircle']) g[method] = vi.fn(() => g);
    drawHudCards(g as any);
    expect(g.strokeRoundedRect).toHaveBeenCalledTimes(5);
    expect(g.strokeEllipse).toHaveBeenCalledOnce();
    expect(g.strokeCircle).toHaveBeenCalledOnce();
    expect(g.fillTriangle).toHaveBeenCalledTimes(3);
  });
});
