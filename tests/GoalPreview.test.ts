import { describe, expect, it, vi } from 'vitest';
import { drawPreviewArt, getPreviewMotif, goalPreviewFor, PREVIEW_COUNT } from '../src/rendering/goalPreview';
import { showGoalPreview } from '../src/rendering/GoalPreviewCard';
import { getLevelCount } from '../src/generator/LevelLoader';
import { gardenPieceDataUrl } from '../src/progress/gardenArt';

function drawing() {
  const calls: unknown[][] = [];
  let graphics: any;
  graphics = new Proxy({}, {
    get: (_target, method) => (...args: unknown[]) => {
      calls.push([method, ...args]);
      return graphics;
    },
  });
  return { graphics, calls };
}

describe('Goal previews and album illustrations', () => {
  it('covers the entire campaign with a named illustration and finite drawing commands', () => {
    expect(PREVIEW_COUNT).toBe(getLevelCount());
    const pictures = new Map<string, number>();
    const duplicates: number[][] = [];
    for (let i = 0; i < PREVIEW_COUNT; i++) {
      const { graphics, calls } = drawing();
      drawPreviewArt(graphics, i);
      expect(getPreviewMotif(i).label.length).toBeGreaterThan(0);
      expect(calls.length).toBeGreaterThan(10);
      for (const call of calls) {
        expect(call.slice(1).every(value => typeof value === 'number' && Number.isFinite(value))).toBe(true);
      }
      const key = JSON.stringify(calls);
      if (pictures.has(key)) duplicates.push([pictures.get(key)! + 1, i + 1]);
      pictures.set(key, i);
    }
    expect(duplicates).toEqual([]);
  });

  it('previews the next level and closes the journey after the last goal', () => {
    expect(goalPreviewFor(0, 90)).toMatchObject({ next: 1, ending: false, symbol: 'apple' });
    expect(goalPreviewFor(29, 90)).toMatchObject({ next: 30, ending: false, symbol: 'acorn' });
    expect(goalPreviewFor(89, 90)).toMatchObject({ next: 0, ending: true, symbol: 'flower' });
    expect(goalPreviewFor(-1, 90)).toBeUndefined();
    expect(goalPreviewFor(90, 90)).toBeUndefined();
    expect(goalPreviewFor(0, 0)).toBeUndefined();
  });

  it('places the preview on the screen and fades it in without changing the level timer', () => {
    const { graphics } = drawing();
    const objects: any[] = [];
    const make = () => {
      const obj: any = {
        setScrollFactor: vi.fn().mockReturnThis(), setDepth: vi.fn().mockReturnThis(),
        setPosition: vi.fn().mockReturnThis(), setAlpha: vi.fn().mockReturnThis(), setScale: vi.fn().mockReturnThis(),
      };
      for (const name of ['clear', 'fillStyle', 'fillRoundedRect', 'lineStyle', 'strokeRoundedRect',
        'fillEllipse', 'lineBetween', 'fillTriangle', 'strokeEllipse']) obj[name] = graphics[name];
      objects.push(obj);
      return obj;
    };
    const scene = { add: { graphics: make, text: make }, tweens: { add: vi.fn() } };
    showGoalPreview(scene as any, 0, 90);
    expect(objects).toHaveLength(4);
    for (const object of objects) expect(object.setScrollFactor).toHaveBeenCalledWith(0);
    expect(scene.tweens.add).toHaveBeenCalledWith(expect.objectContaining({ targets: objects, duration: 180 }));
  });

  it('shows the newly earned garden piece beside the next-level preview', () => {
    const { graphics } = drawing();
    const labels: string[] = [];
    const addedImages: any[] = [];
    const objects: any[] = [];
    const make = () => {
      const obj: any = {
        setScrollFactor: vi.fn().mockReturnThis(), setDepth: vi.fn().mockReturnThis(),
        setPosition: vi.fn().mockReturnThis(), setAlpha: vi.fn().mockReturnThis(), setScale: vi.fn().mockReturnThis(),
        setDisplaySize: vi.fn().mockReturnThis(),
      };
      for (const name of ['clear', 'fillStyle', 'fillRoundedRect', 'lineStyle', 'strokeRoundedRect',
        'fillEllipse', 'lineBetween', 'fillTriangle', 'strokeEllipse']) obj[name] = graphics[name];
      objects.push(obj);
      return obj;
    };
    const textureListeners = new Map<string, () => void>();
    let dataUrl = '';
    const textures = {
      exists: vi.fn(() => false),
      once: vi.fn((event: string, callback: () => void) => textureListeners.set(event, callback)),
      on: vi.fn(),
      off: vi.fn(),
      addBase64: vi.fn((_key: string, data: string) => {
        dataUrl = data;
        textureListeners.get('addtexture-garden-piece-0')?.();
      }),
    };
    const scene = {
      textures,
      events: { once: vi.fn() },
      sys: { isActive: () => true },
      add: {
        graphics: make,
        text: (_x: number, _y: number, text: string) => { labels.push(text); return make(); },
        image: vi.fn(() => { const image = make(); addedImages.push(image); return image; }),
      },
      tweens: { add: vi.fn() },
    };

    showGoalPreview(scene as any, 0, 90, true);

    expect(labels).toContain('Riesenblume');
    expect(dataUrl).toBe(gardenPieceDataUrl(0));
    expect(addedImages).toHaveLength(1);
    expect(addedImages[0].setDisplaySize).toHaveBeenCalledWith(74, 68);
    expect(scene.tweens.add).toHaveBeenCalledTimes(2);
  });
});
