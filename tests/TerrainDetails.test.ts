import { describe, expect, it, vi } from 'vitest';
import {
  createTerrainDetails, TERRAIN_MATERIALS, TERRAIN_DETAIL_HEIGHT, TERRAIN_DETAIL_WIDTH,
} from '../src/art/terrainDetails';

function capture() {
  const textures = new Map<string, { size: number[]; calls: unknown[][] }>();
  let calls: unknown[][] = [];
  const record = (name: string) => (...args: unknown[]) => { calls.push([name, ...args]); };
  const graphics = {
    clear: () => { calls = []; },
    fillStyle: record('fillStyle'), fillRect: record('rect'),
    fillEllipse: record('ellipse'), fillCircle: record('circle'), fillTriangle: record('triangle'),
    lineStyle: record('lineStyle'), lineBetween: record('line'), strokeEllipse: record('ellipseLine'),
    strokeRoundedRect: record('panel'), beginPath: record('begin'), moveTo: record('move'),
    lineTo: record('lineTo'), strokePath: record('stroke'),
    generateTexture: (key: string, w: number, h: number) => textures.set(key, { size: [w, h], calls: [...calls] }),
    destroy: vi.fn(),
  };
  return { textures, graphics, scene: { add: { graphics: () => graphics } } };
}

describe('Storybook terrain details', () => {
  it('draws native-size material fills and transparent caps for every terrain', () => {
    const { textures, graphics, scene } = capture();
    createTerrainDetails(scene as any);
    expect(textures.size).toBe(Object.keys(TERRAIN_MATERIALS).length * 2);
    for (const name of Object.keys(TERRAIN_MATERIALS)) {
      const fill = textures.get('ground_' + name + '_detail')!;
      const cap = textures.get('ground_' + name + '_detail_cap')!;
      expect(fill.size).toEqual([TERRAIN_DETAIL_WIDTH, TERRAIN_DETAIL_HEIGHT]);
      expect(cap.size).toEqual([TERRAIN_DETAIL_WIDTH, 32]);
      expect(fill.calls.some(c => c[0] === 'rect')).toBe(true);
      expect(cap.calls.some(c => c[0] === 'rect')).toBe(false);
      expect(cap.calls.length).toBeGreaterThan(10);
    }
    expect(graphics.destroy).toHaveBeenCalledOnce();
  });

  it('keeps material details deterministic and uses distinct shapes', () => {
    const first = capture(), second = capture();
    createTerrainDetails(first.scene as any);
    createTerrainDetails(second.scene as any);
    expect([...first.textures]).toEqual([...second.textures]);
    const geometry = (name: string) => first.textures.get('ground_' + name + '_detail')!.calls
      .filter(c => c[0] !== 'fillStyle' && c[0] !== 'lineStyle');
    for (const [a, b] of [['grass', 'castle'], ['ice', 'space'], ['cave', 'ice'], ['metal', 'ruins']]) {
      expect(geometry(a)).not.toEqual(geometry(b));
    }
  });
});
