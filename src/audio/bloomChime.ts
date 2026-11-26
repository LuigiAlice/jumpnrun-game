// A four-note reply to the grassland theme, played at the runner's own pace.
const BLOOM_NOTES = [523.25, 659.25, 880, 1046.5] as const;

export function playBloomNote(context: AudioContext, output: AudioNode, step: number): void {
  const frequency = BLOOM_NOTES[step];
  if (frequency === undefined) return;
  const start = context.currentTime;
  const duration = step === BLOOM_NOTES.length - 1 ? 0.52 : 0.32;
  const tone = context.createOscillator();
  const envelope = context.createGain();
  tone.type = 'triangle';
  tone.frequency.setValueAtTime(frequency, start);
  envelope.gain.setValueAtTime(0.0001, start);
  envelope.gain.exponentialRampToValueAtTime(0.12, start + 0.012);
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
