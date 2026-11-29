import { describe, expect, it, vi } from 'vitest';
import { BellGarden } from '../src/rendering/BellGarden';
import { ALL_LEVELS } from '../src/data/levels';

function capture() {
  const images: ReturnType<typeof image>[] = [];
  const textures = new Set<string>();
  function image(x: number, y: number, key: string) {
    return {
      x, y, key, angle: 0,
      setAngle(n: number) { this.angle = n; return this; },
      setTexture(k: string) { this.key = k; return this; },
      setScale() { return this; }, setDepth() { return this; }, setOrigin() { return this; },
      destroy: vi.fn(),
    };
  }
  const graphics = {
    clear: vi.fn(), fillStyle: vi.fn(), fillEllipse: vi.fn(), fillRoundedRect: vi.fn(), fillTriangle: vi.fn(), destroy: vi.fn(),
    generateTexture: (key: string) => textures.add(key),
  };
  const scene = {
    add: { image: (x: number, y: number, key: string) => {
      const sprite = image(x, y, key);
      images.push(sprite);
      return sprite;
    }, graphics: () => graphics }, textures: { exists: (key: string) => textures.has(key) },
  };
  return { images, scene, textures, graphics };
}

describe('BellGarden', () => {
  it('opens rooted bells in sequence near the player and folds them after departure', () => {
    const { images, scene, textures } = capture();
    const garden = new BellGarden(scene as any, ALL_LEVELS[0]);
    expect(textures.size).toBe(4);
    const [first, , third] = images;
    garden.update(first.x - 80, first.y - 28, 500, 500);
    expect(first.key).toMatch(/_3$/);
    expect(third.key).toMatch(/_1$/);
    expect(first.angle).toBeLessThan(0);
    garden.update(first.x, first.y - 400, 1000, 500);
    expect(first.angle).toBe(0);
    expect(first.key).toMatch(/_0$/);
    garden.destroy();
    garden.destroy();
    expect(first.destroy).toHaveBeenCalledOnce();
  });

  it('reacts in all ninety levels, uses distinct biome textures and reuses baked poses', () => {
    const palettes = new Set<string>();
    for (const level of ALL_LEVELS) {
      const { scene, images, graphics } = capture();
      const garden = new BellGarden(scene as any, level);
      expect(images.length).toBeGreaterThan(0);
      expect(images.length).toBeLessThanOrEqual(24);
      palettes.add(images[0].key);
      expect(graphics.fillEllipse.mock.calls.length + graphics.fillTriangle.mock.calls.length +
        graphics.fillRoundedRect.mock.calls.length).toBeGreaterThan(0);
      const [first] = images;
      garden.update(first.x, first.y - 28, 500, 500);
      expect(first.key, `L${level.id}`).toMatch(/_3$/);
      new BellGarden(scene as any, level);
      expect(graphics.destroy).toHaveBeenCalledOnce();
    }
    expect(palettes.size).toBe(15);
  });
});
