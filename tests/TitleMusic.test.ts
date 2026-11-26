import { expect, it, vi } from 'vitest';
import { BIOME_MUSIC } from '../src/audio/biomeMusic';

const start = vi.hoisted(() => vi.fn());
const stop = vi.hoisted(() => vi.fn());
vi.mock('phaser', () => ({ default: { Scene: class {} } }));
vi.mock('../src/audio/musicPlayer', () => ({
  MusicPlayer: class {
    getBiome() { return start.mock.lastCall?.[1]; }
    start = start;
    stop = stop;
  },
}));
import { TitleScene } from '../src/scenes/TitleScene';

it('previews the selected biome once and releases menu audio on exit', () => {
  const close = vi.fn(async () => {});
  const disconnect = vi.fn();
  class Audio {
    createGain() { return { gain: {}, connect: vi.fn(), disconnect }; }
    close = close;
  }
  vi.stubGlobal('AudioContext', Audio);
  try {
    const scene = new TitleScene() as any;
    scene.startMusic();
    scene.startMusic();
    scene.selectedBiome = 5;
    scene.startMusic();
    expect(start.mock.calls).toEqual([[BIOME_MUSIC.grasslands, 'grasslands'], [BIOME_MUSIC.forest, 'forest']]);
    scene.stopMusic();
    expect(stop).toHaveBeenCalledOnce();
    expect(close).toHaveBeenCalledOnce();
    expect(disconnect).toHaveBeenCalledOnce();
  } finally {
    vi.unstubAllGlobals();
  }
});
