import { describe, expect, it } from 'vitest';
import { BIOME_MUSIC } from '../src/audio/biomeMusic';
import { orchestration, stringVoicing } from '../src/audio/orchestration';

describe('World score', () => {
  it('keeps every string triad in a compact register through the loop', () => {
    for (const song of Object.values(BIOME_MUSIC)) {
      song.chords.forEach((chord, i) => {
        const voices = stringVoicing(chord);
        const next = stringVoicing(song.chords[(i + 1) % song.chords.length]);
        expect(voices.map(n => (n - chord.root + 120) % 12).sort()).toEqual([0, chord.type === 'minor' ? 3 : 4, 7]);
        voices.forEach((n, j) => expect(Math.abs(next[j] - n)).toBeLessThanOrEqual(4));
      });
    }
  });

  it('varies the reprise and keeps swing on subdivisions across all worlds', () => {
    for (const [biome, song] of Object.entries(BIOME_MUSIC)) {
      const part = (step: number) => orchestration(biome, step, song.arpEverySteps!);
      expect(part(64).drums).toBeLessThan(part(0).drums);
      expect(part(128).pluck).toBeGreaterThan(part(0).pluck);
      expect(part(256)).toEqual(part(0));
      for (let s = 0; s < 256; s += 2) expect(part(s).delaySteps).toBe(0);
    }
    expect(orchestration('village', 1, 2).delaySteps).toBeGreaterThan(0);
    expect(orchestration('factory', 1, 2).delaySteps).toBe(0);
  });
});
