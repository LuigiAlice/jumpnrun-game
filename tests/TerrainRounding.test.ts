import { describe, expect, it, vi } from 'vitest';
import { MAX_TERRAIN_TEXTURE_SIZE, terrainCornerRadii, TerrainTextures, type TerrainCorners } from '../src/rendering/terrain';

const all: TerrainCorners = { topLeft: true, topRight: true, bottomLeft: true, bottomRight: true };

function makeScene() {
  const images = new Map<string, { width: number; height: number }>([
    ['ground_grass', { width: 32, height: 32 }],
    ['ground_grass_detail', { width: 256, height: 128 }],
    ['ground_grass_detail_cap', { width: 256, height: 32 }],
  ]);
  const contexts = new Map<string, ReturnType<typeof makeContext>>();
  function makeContext() {
    return {
      imageSmoothingEnabled: true, save: vi.fn(), restore: vi.fn(), beginPath: vi.fn(),
      moveTo: vi.fn(), lineTo: vi.fn(), quadraticCurveTo: vi.fn(), closePath: vi.fn(),
      clip: vi.fn(), drawImage: vi.fn(),
    };
  }
  let shutdown = () => {};
  const remove = vi.fn();
  const createCanvas = vi.fn((key: string, width: number, height: number) => {
    const context = makeContext();
    contexts.set(key, context);
    images.set(key, { width, height });
    return { context, refresh: vi.fn() };
  });
  const scene = {
    events: { once: (_event: string, fn: () => void) => { shutdown = fn; } },
    textures: {
      get: (key: string) => ({ getSourceImage: () => images.get(key) }),
      exists: (key: string) => images.has(key), createCanvas, remove,
    },
  };
  return { scene, contexts, images, createCanvas, remove, shutdown: () => shutdown() };
}

describe('Rounded terrain surfaces', () => {
  it('rounds only exposed corners and limits the radius on small surfaces', () => {
    expect(terrainCornerRadii(200, 80, all)).toEqual({
      topLeft: 12, topRight: 12, bottomLeft: 8, bottomRight: 8,
    });
    expect(terrainCornerRadii(16, 12, { ...all, topRight: false, bottomLeft: false })).toEqual({
      topLeft: 4, topRight: 0, bottomLeft: 0, bottomRight: 4,
    });
  });

  it('clips exposed corners once and repeats native-size material without stretching', () => {
    const mock = makeScene();
    const terrain = new TerrainTextures(mock.scene as any);
    const corners = { ...all, topRight: false, bottomLeft: false };
    const key = terrain.roundedSurface('ground_grass', 600, 80, corners);
    const ctx = mock.contexts.get(key)!;
    const source = mock.images.get('terrain:ground_grass:80');
    expect(mock.createCanvas).toHaveBeenCalledWith(key, 600, 80);
    expect(ctx.moveTo).toHaveBeenCalledWith(12, 0);
    expect(ctx.quadraticCurveTo).toHaveBeenCalledWith(600, 0, 600, 0);
    expect(ctx.quadraticCurveTo).toHaveBeenCalledWith(600, 80, 592, 80);
    expect(ctx.clip).toHaveBeenCalledOnce();
    expect(ctx.drawImage.mock.calls).toEqual([
      [source, 0, 0, 256, 80, 0, 0, 256, 80],
      [source, 0, 0, 256, 80, 256, 0, 256, 80],
      [source, 0, 0, 88, 80, 512, 0, 88, 80],
    ]);
    expect(terrain.roundedSurface('ground_grass', 600, 80, corners)).toBe(key);
    expect(ctx.clip).toHaveBeenCalledOnce();
    mock.shutdown();
    expect(mock.remove).toHaveBeenCalledWith(key);
    expect(mock.remove).toHaveBeenCalledWith('terrain:ground_grass:80');
  });

  it('uses the repeating source for surfaces exceeding the GPU texture limit', () => {
    const mock = makeScene();
    const terrain = new TerrainTextures(mock.scene as any);
    const key = terrain.roundedSurface('ground_grass', MAX_TERRAIN_TEXTURE_SIZE + 1, 40, all);
    expect(key).toBe('terrain:ground_grass:40');
    expect(mock.createCanvas).not.toHaveBeenCalledWith(expect.stringContaining('terrain-rounded:'), expect.any(Number), 40);
  });
});
