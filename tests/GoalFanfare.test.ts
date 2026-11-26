import { expect, it, vi } from 'vitest';
import { playGoalFanfare } from '../src/audio/goalFanfare';
import { BIOME_MUSIC, midiToFreq } from '../src/audio/biomeMusic';

it('lands together on a major chord in each world before the flag transition', () => {
  for (const song of Object.values(BIOME_MUSIC)) {
    const oscillators = Array.from({ length: 9 }, () => ({
      frequency: { value: 0 }, connect: vi.fn(), disconnect: vi.fn(), start: vi.fn(), stop: vi.fn(),
    }));
    let index = 0;
    const ctx = { currentTime: 3, createOscillator: () => oscillators[index++], createGain: () => ({
      gain: { setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
      connect: vi.fn(), disconnect: vi.fn(),
    }) };
    playGoalFanfare(ctx as unknown as AudioContext, {} as GainNode, song);
    const tonic = 60 + song.chords[0].root % 12;
    for (const [i, interval] of [12, 4, -12].entries()) {
      const osc = oscillators[6 + i];
      expect(osc.frequency.value).toBeCloseTo(midiToFreq(tonic + interval));
      expect(osc.start.mock.calls[0][0]).toBeCloseTo(3 + 120 / song.bpm);
      expect(osc.stop.mock.calls[0][0]).toBeLessThan(5);
    }
  }
});
