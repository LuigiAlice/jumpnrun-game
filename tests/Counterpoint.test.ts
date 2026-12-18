import { describe, expect, it } from 'vitest';
import { BIOME_MUSIC } from '../src/audio/biomeMusic';
import { counterpoint } from '../src/audio/counterpoint';

describe('Counterpoint', () => {
  it('reserves an independent inner voice for the bridge and reprise of all fifteen themes', () => {
    const rhythms = new Set<string>();
    for (const [biome, song] of Object.entries(BIOME_MUSIC)) {
      const line = song.melody.map((_, step) => counterpoint(song, biome, step));
      expect(line.slice(0, 64).some(Boolean)).toBe(false);
      expect(line.slice(192).some(Boolean)).toBe(false);
      for (const start of [64, 128]) {
        const pitches = line.slice(start, start + 64).filter(Boolean).map(n => n!.midi);
        expect(new Set(pitches).size, biome).toBeGreaterThanOrEqual(3);
      }
      rhythms.add(line.map(n => n?.steps ?? 0).join(','));
    }
    expect(rhythms.size).toBeGreaterThanOrEqual(6);
  });

  it('stays within each triad and below every sustained lead note without crossing the bar', () => {
    for (const [biome, song] of Object.entries(BIOME_MUSIC)) {
      let end = 0;
      song.melody.forEach((_, step) => {
        const voice = counterpoint(song, biome, step);
        if (!voice) return;
        expect(step).toBeGreaterThanOrEqual(end);
        end = step + voice.steps;
        expect(step % 16 + voice.steps).toBeLessThanOrEqual(16);
        const chord = song.chords[Math.floor(step / 16)];
        expect([0, chord.type === 'minor' ? 3 : 4, 7]).toContain((voice.midi - chord.root + 120) % 12);
        song.melody.forEach((note, i) => {
          if (!note || i >= end || i + song.melodyDurations![i] <= step) return;
          expect(note - voice.midi).toBeGreaterThanOrEqual(3);
          expect([1, 6, 11]).not.toContain((note - voice.midi) % 12);
        });
      });
    }
  });
});
