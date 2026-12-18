import { midiToFreq, type BiomeSong } from './biomeMusic';

/** An upbeat and a short dominant-to-tonic cadence in the world's tempo and key. */
export function playGoalFanfare(ctx: AudioContext, master: GainNode, song: BiomeSong): void {
  const tonic = 60 + song.chords[0].root % 12;
  const pulse = 60 / song.bpm / 4;
  const start = ctx.currentTime;
  function note(step: number, length: number, interval: number, bass = false) {
    const t = start + step * pulse;
    const end = t + length * pulse;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = bass ? 'sine' : 'triangle';
    osc.frequency.value = midiToFreq(tonic + interval);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(bass ? 0.09 : 0.075, t + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, end);
    osc.connect(env);
    env.connect(master);
    osc.onended = () => { osc.disconnect(); env.disconnect(); };
    osc.start(t);
    osc.stop(end);
  }
  note(0, 1, 7);
  note(1, 1, 9);
  note(2, 2, 11);
  note(2, 2, -5, true);
  note(4, 2.5, 16);
  note(7, 1, 14);
  // Leave room for the scene transition at two seconds, even at 84 BPM.
  const release = Math.min(5, 1.94 / pulse - 8);
  note(8, release, 12);
  note(8, release, 4);
  note(8, release, -12, true);
}
