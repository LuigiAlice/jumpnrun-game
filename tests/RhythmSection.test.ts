import { describe, expect, it } from 'vitest';
import { BIOME_MUSIC } from '../src/audio/biomeMusic';
import { rhythmAccent } from '../src/audio/rhythmSection';

describe('Percussion accents', () => {
  it('gives each world its own sparse groove in the gaps of the drum kit', () => {
    const grooves = new Set<string>();
    for (const [biome, song] of Object.entries(BIOME_MUSIC)) {
      const phrase = song.drums.map((drum, step) => {
        const accent = rhythmAccent(biome, step);
        if (!accent) return;
        expect(drum, biome).toBe(0);
        expect(accent.level).toBeGreaterThan(0);
        expect(accent.level).toBeLessThanOrEqual(1);
        return accent.kind;
      });
      grooves.add(JSON.stringify(phrase.slice(0, 32)));
      expect(phrase.filter(Boolean).length).toBeLessThanOrEqual(42);
      expect(phrase.slice(64, 96).some(Boolean)).toBe(false);
      expect(phrase.slice(128, 160)).toEqual([...phrase.slice(16, 32), ...phrase.slice(0, 16)]);
    }
    expect(grooves.size).toBe(15);
  });

  it('loops deterministically and keeps unknown worlds silent', () => {
    for (const biome of Object.keys(BIOME_MUSIC)) {
      for (let s = 0; s < 256; s++) expect(rhythmAccent(biome, s + 256)).toEqual(rhythmAccent(biome, s));
    }
    expect(rhythmAccent('unknown', 3)).toBeUndefined();
  });
});
