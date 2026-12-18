import { expect, it, vi } from 'vitest';
import { playBloomNote, playImpact } from '../src/audio/bloomChime';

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

it('plays a short wooden tap and a deeper metal impact at contact', () => {
  const frequency = { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() };
  const voice = { frequency, connect: vi.fn(), start: vi.fn(), stop: vi.fn() };
  const context = { currentTime: 1, createOscillator: () => voice,
    createGain: () => ({ gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() }, connect: vi.fn() }) };
  for (const material of ['wood', 'metal'] as const) {
    playImpact(context as unknown as AudioContext, {} as AudioNode, 0, material);
  }
  expect(frequency.setValueAtTime.mock.calls).toEqual([[840, 1], [320, 1]]);
  expect(frequency.exponentialRampToValueAtTime.mock.calls).toEqual([[294, 1.045], [112, 1.045]]);
  expect(voice.stop.mock.calls).toEqual([[1.075], [1.16]]);
});
