// A four-note reply to the grassland theme, played at the runner's own pace.
const BLOOM_NOTES = [523.25, 659.25, 880, 1046.5] as const;

export function playBloomNote(context: AudioContext, output: AudioNode, step: number): void {
  const frequency = BLOOM_NOTES[step];
  if (frequency === undefined) return;
  const duration = step === BLOOM_NOTES.length - 1 ? 0.52 : 0.32;
  playTone(context, output, frequency, duration);
}

/** A pitch drop gives the forest its wooden taps and the factory a heavier impact. */
export function playImpact(context: AudioContext, output: AudioNode, step: number, material: 'wood' | 'metal'): void {
  const pitch = material === 'wood' ? 840 : 320;
  playTone(context, output, pitch * 2 ** (step / 4), material === 'wood' ? 0.075 : 0.16, true);
}

function playTone(context: AudioContext, output: AudioNode, frequency: number, duration: number, impact = false): void {
  const start = context.currentTime;
  const tone = context.createOscillator();
  const envelope = context.createGain();
  tone.type = 'triangle';
  tone.frequency.setValueAtTime(frequency, start);
  if (impact) tone.frequency.exponentialRampToValueAtTime(frequency * 0.35, start + 0.045);
  envelope.gain.setValueAtTime(0.0001, start);
  envelope.gain.exponentialRampToValueAtTime(0.12, start + (impact ? 0.003 : 0.012));
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  tone.connect(envelope);
  envelope.connect(output);
  tone.onended = () => {
    tone.disconnect();
    envelope.disconnect();
  };
  tone.start(start);
  tone.stop(start + duration);
}
