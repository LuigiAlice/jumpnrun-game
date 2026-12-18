import { describe, expect, it } from 'vitest';
import { BIOME_MUSIC } from '../src/audio/biomeMusic';
import { worldGroove } from '../src/audio/worldGrooves';
import { rhythmAccent } from '../src/audio/rhythmSection';

const worlds = Object.keys(BIOME_MUSIC);

describe('World grooves', () => {
  it('distinguishes all fifteen openings and varies bass and kit through the bridge and reprise', () => {
    const openings = new Set<string>();
    for (const world of worlds) {
      const bars = Array.from({ length: 16 }, (_, i) => worldGroove(world, i));
      openings.add(JSON.stringify(bars[0]));
      for (const part of ['drums', 'bass'] as const) {
        expect(new Set([0, 1, 4].map(i => bars[i][part].join(','))).size, world).toBe(3);
        expect(bars[8][part], world).toEqual(bars[1][part]);
        expect(bars[9][part], world).toEqual(bars[0][part]);
      }
      expect(worldGroove(world, 16)).toEqual(bars[0]);
    }
    expect(openings.size).toBe(15);
  });

  it('leaves room for accents and keeps the two pickups and harmonic bass intact', () => {
    for (const world of worlds) {
      for (let b = 0; b < 16; b++) {
        const { bass, drums } = worldGroove(world, b);
        expect(bass).toHaveLength(16);
        expect(drums).toHaveLength(16);
        expect(bass.every(n => [-1, 0, 7, 12].includes(n))).toBe(true);
        expect(drums.every(n => [0, 1, 2, 3].includes(n))).toBe(true);
        drums.forEach((hit, i) => {
          if (hit === 3) expect([4, 12]).toContain(i);
          if (rhythmAccent(world, b * 16 + i)) expect(hit, world).toBe(0);
        });
        if (b === 7 || b === 15) expect(drums.slice(14)).toEqual([2, 2]);
      }
    }
  });
});
