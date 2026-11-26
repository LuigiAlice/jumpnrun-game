import { expect, it, vi } from 'vitest';
import { playBloomNote } from '../src/audio/bloomChime';

it('plays a rising phrase at the time of contact and releases every voice', () => {
  const param = () => ({ setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() });
  const tone = { frequency: param(), connect: vi.fn(), disconnect: vi.fn(), start: vi.fn(), stop: vi.fn(), onended: () => {} };
  const gain = { gain: param(), connect: vi.fn(), disconnect: vi.fn() };
  const context = { currentTime: 0, createOscillator: vi.fn(() => tone), createGain: () => gain };
  const notes: number[] = [];
  for (const [step, time] of [0.1, 0.92, 3.6, 4.3].entries()) {
    context.currentTime = time;
    playBloomNote(context as unknown as AudioContext, {} as AudioNode, step);
    const [pitch, start] = tone.frequency.setValueAtTime.mock.lastCall!;
    notes.push(pitch);
    expect(start).toBe(time);
    expect(tone.stop.mock.lastCall![0]).toBeGreaterThan(time);
    tone.onended();
  }
  expect(notes).toEqual([523.25, 659.25, 880, 1046.5]);
  expect(tone.disconnect).toHaveBeenCalledTimes(4);
  expect(gain.disconnect).toHaveBeenCalledTimes(4);
});
