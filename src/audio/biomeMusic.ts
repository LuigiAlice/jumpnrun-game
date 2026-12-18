import { worldGroove } from './worldGrooves';
import type { Biome } from '../data/levels/index';

export type ChordType = 'major' | 'minor';

export interface Chord {
  root: number;
  type: ChordType;
}

export interface BiomeSong {
  bpm: number;
  leadWave: OscillatorType;
  leadDouble: 'none' | 'sub' | 'oct';
  melody: number[];
  /** Authored duration in sixteenth-note steps; zero on rests and continuations. */
  melodyDurations?: number[];
  arpEverySteps?: number;
  percussionGain?: number;
  leadGain?: number;
  padGain?: number;
  delaySend?: number;
  bassline: number[];
  drums: number[];
  chords: Chord[];
}

export function midiToFreq(m: number): number {
  return 440 * Math.pow(2, (m - 69) / 12);
}

const NOTE_OFFSETS: Record<string, number> = {
  c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11,
};

interface Phrase { notes: number[]; durations: number[] }

// Note/rest lengths are retained: a quarter-note melody must not become a tiny beep.
function parseBar(src: string): Phrase {
  const notes: number[] = [];
  const durations: number[] = [];
  for (const token of src.trim().split(/\s+/)) {
    if (token.startsWith('.')) {
      const length = token.length > 1 ? Number(token.slice(1)) : 2;
      if (!Number.isInteger(length) || length < 1) throw new Error(`bad rest: ${token}`);
      notes.push(...Array(length).fill(0));
      durations.push(...Array(length).fill(0));
      continue;
    }
    const match = token.match(/^([a-g])([#b]?)(-?\d+)(?:\/(\d+))?$/);
    if (!match) throw new Error(`bad note: ${token}`);
    const accidental = match[2] === '#' ? 1 : match[2] === 'b' ? -1 : 0;
    const midi = 12 * (Number(match[3]) + 1) + NOTE_OFFSETS[match[1]] + accidental;
    const length = match[4] ? Number(match[4]) : 2;
    if (!Number.isInteger(length) || length < 1 || midi < 1 || midi > 127) throw new Error(`bad note: ${token}`);
    notes.push(midi, ...Array(length - 1).fill(0));
    durations.push(length, ...Array(length - 1).fill(0));
  }
  if (notes.length !== 16) throw new Error(`bar length ${notes.length}: ${src}`);
  return { notes, durations };
}

function seqBars(source: string): Phrase {
  const bars = source.split('|').map(bar => parseBar(bar.trim()));
  return { notes: bars.flatMap(bar => bar.notes), durations: bars.flatMap(bar => bar.durations) };
}

interface SongSpec {
  bpm: number;
  leadWave: OscillatorType;
  hook: string;
  response: string;
  reprise: string;
  bridge: string;
  ending: string;
  chords: Chord[];
  arpEverySteps?: number;
  percussionGain?: number;
  delaySend?: number;
}

function buildSong(biome: Biome, spec: SongSpec): BiomeSong {
  const hook = seqBars(spec.hook);
  const response = seqBars(spec.response);
  const reprise = seqBars(spec.reprise);
  const bridge = seqBars(spec.bridge);
  const ending = seqBars(spec.ending);
  if (hook.notes.length !== 32 || response.notes.length !== 32 || reprise.notes.length !== 32 || bridge.notes.length !== 64 || ending.notes.length !== 64 || spec.chords.length !== 16) {
    throw new Error('song must have a 2+2+4+2+2+4 bar form');
  }
  const form = [hook, response, bridge, hook, reprise, ending];
  const grooves = spec.chords.map((_, bar) => worldGroove(biome, bar));
  return {
    bpm: spec.bpm, leadWave: spec.leadWave, leadDouble: 'none',
    melody: form.flatMap(phrase => phrase.notes),
    melodyDurations: form.flatMap(phrase => phrase.durations),
    chords: spec.chords,
    bassline: spec.chords.flatMap((chord, bar) => grooves[bar].bass.map(offset => offset < 0 ? 0 : chord.root + offset)),
    drums: grooves.flatMap(groove => groove.drums),
    arpEverySteps: spec.arpEverySteps ?? 2,
    percussionGain: spec.percussionGain ?? 0.55,
    leadGain: 1.1,
    padGain: 0.8,
    delaySend: spec.delaySend ?? 0.12,
  };
}

function C(root: number, type: ChordType = 'major'): Chord { return { root, type }; }

// Entirely original themes. Each two-bar question returns in bars 9–10,
// with a contrasting middle and a cadence that leads naturally back into the loop.
export const BIOME_MUSIC: Record<Biome, BiomeSong> = {
  'grasslands': buildSong('grasslands', {
    bpm: 158, leadWave: 'triangle',
    hook: 'g4 c5 e5/3 .1 d5 e5 g5/4 | b4/3 d5/1 g5/4 .2 d5 a5 g5',
    response: 'e5/3 c5/1 a4 c5 e5/3 g5/1 a5/4 | a5 g5 f5/5 .1 c5 d5 f5',
    reprise: 'a4 c5 e5/4 .2 a5 g5 e5 | f5/3 e5/1 c5 a4 c5/4 .2 g4',
    bridge: 'g5/6 e5 c5/3 d5/1 e5 g5 | b5/6 a5 g5/4 .2 e5 | a5/3 g5/1 f5 c5 d5/3 e5/1 f5 a5 | g5/6 d5 b4/4 .2 g4',
    ending: 'c5 f5 a5/3 .1 g5 a5 c6/4 | b5/3 a5/1 g5 d5 f5/4 .2 d5 | e5 g5 e5 c5/5 .1 g4 e5 | d5/3 b4/1 g4/4 .4 b4 d5',
    chords: [C(48), C(43), C(45, 'minor'), C(41), C(48), C(40, 'minor'), C(41), C(43), C(48), C(43), C(45, 'minor'), C(41), C(41), C(43), C(48), C(43)],
    arpEverySteps: 2, percussionGain: 0.52, delaySend: 0.11,
  }),
  'desert': buildSong('desert', {
    bpm: 116, leadWave: 'triangle',
    hook: 'a4/3 bb4/1 c#5 d5/5 .1 f5 e5 | d5/6 f5 bb4/4 .2 a4',
    response: 'bb4/3 d5/1 g5/5 f5/1 eb5 d5 bb4 | c#5/3 d5/1 e5/6 .2 bb4 c#5',
    reprise: 'g4/3 bb4/1 d5/4 .2 eb5 d5 bb4 | a4/3 bb4/1 c#5/3 d5/1 e5/6 .2',
    bridge: 'd5/6 a4/3 .1 d5 e5 f5 | g5/3 a5/1 g5/4 e5/5 .1 c5 | d5 f5 bb5/5 a5/1 f5 d5 bb4 | a4/4 c#5/3 d5/1 e5/4 .4',
    ending: 'f5/3 g5/1 f5 d5 bb4/5 .1 d5 | g4/3 a4/1 bb4 d5/5 .1 eb5 d5 | f5/6 e5/1 d5/1 a5/4 f5 d5 | e5/3 f5/1 e5 c#5/5 .3 a4',
    chords: [C(50, 'minor'), C(46), C(43, 'minor'), C(45), C(50, 'minor'), C(48), C(46), C(45), C(50, 'minor'), C(46), C(43, 'minor'), C(45), C(46), C(43, 'minor'), C(50, 'minor'), C(45)],
    arpEverySteps: 2, percussionGain: 0.59, delaySend: 0.19,
  }),
  'water': buildSong('water', {
    bpm: 88, leadWave: 'sine',
    hook: 'c5/6 g5/4 e5/4 d5 | c5/8 .2 a4 c5 e5',
    response: 'a5/6 g5 e5/3 f5/1 c5/4 | b4/8 d5/4 .4',
    reprise: 'f5/8 e5/4 c5/4 | d5/6 .2 b4/4 g4/4',
    bridge: 'e5/3 g5/3 b5/6 .2 g5 | a5/3 e5/3 c5/6 .2 a4 | a4/6 c5/3 d5/1 f5/6 | d5/10 .2 b4 d5',
    ending: 'f5/6 c6/4 a5/4 g5 | d5/6 a5/4 g5/4 .2 | e5/3 g5/3 c5/8 .2 | b4/6 d5/3 e5/1 d5/4 .2',
    chords: [C(48), C(45, 'minor'), C(41), C(43), C(40, 'minor'), C(45, 'minor'), C(41), C(43), C(48), C(45, 'minor'), C(41), C(43), C(41), C(43), C(48), C(43)],
    arpEverySteps: 4, percussionGain: 0.18, delaySend: 0.27,
  }),
  'ice-snow': buildSong('ice-snow', {
    bpm: 128, leadWave: 'sine',
    hook: 'f#5/1 .1 a5/1 .1 d6/4 .2 a5 f#5 e5 | d5/6 b4 g5/4 .4',
    response: 'd5/1 .1 f#5/1 .1 b5/4 .2 a5 f#5 d5 | c#5/4 e5/6 .2 a4 c#5',
    reprise: 'b4 .2 d5 f#5 b5/3 .1 f#5 d5 | e5/3 .1 c#5/3 .1 a4/4 .4',
    bridge: 'd5 g5/4 b5 g5/3 .1 d5 e5 | f#5 a5/4 d6 a5/3 .1 f#5 d5 | e5/5 .1 b4 g5/5 .1 f#5 | e5/4 c#5/6 .4 a4',
    ending: 'b4 d5/4 g5 b5/4 .2 a5 | a5/3 g5/1 e5/4 c#5/6 .2 | d5/1 .1 f#5/1 .1 a5/4 d6/6 .2 | e5/6 c#5/4 .2 a4 e5',
    chords: [C(50), C(43), C(47, 'minor'), C(45), C(43), C(50), C(40, 'minor'), C(45), C(50), C(43), C(47, 'minor'), C(45), C(43), C(45), C(50), C(45)],
    arpEverySteps: 4, percussionGain: 0.32, delaySend: 0.21,
  }),
  'sky-clouds': buildSong('sky-clouds', {
    bpm: 166, leadWave: 'triangle',
    hook: 'c5/4 f5 g5 a5/6 c6 | g5/6 .2 e5 g5 c6/4',
    response: 'a5/4 d5 e5 f5/6 a5 | f5/6 .2 d5 f5 bb5/4',
    reprise: 'd5 f5 a5/4 c6/6 a5 | bb5/4 f5 d5 bb4/6 .2',
    bridge: 'bb5/3 a5/1 g5/6 d5 g5 a5 | g5/3 f5/1 e5/6 .2 c5 d5 | f5/3 g5/1 a5 c6 a5/5 .1 f5 | e5/8 .4 g4 c5',
    ending: 'd5/4 f5 g5 bb5/6 d6 | c6/6 .2 g5 e5 c5/4 | a4 c5 f5/4 a5 c6/4 a5 | g5/6 e5/4 .2 d5 e5',
    chords: [C(41), C(48), C(50, 'minor'), C(46), C(43, 'minor'), C(48), C(41), C(48), C(41), C(48), C(50, 'minor'), C(46), C(46), C(48), C(41), C(48)],
    arpEverySteps: 2, percussionGain: 0.38, delaySend: 0.18,
  }),
  'forest': buildSong('forest', {
    bpm: 110, leadWave: 'triangle',
    hook: 'c5/3 g4/1 .2 e5 d5/3 c5/1 g4/4 | a4/3 c5/1 .2 f5 e5/3 c5/1 a4/4',
    response: 'g4 c5/3 d5/1 e5 g5/4 e5 c5 | b4/6 d5 g4/4 .4',
    reprise: 'e5/3 .1 g5 e5 .2 c5 g4/4 | d5/3 b4/1 g4 d5 b4/4 .4',
    bridge: 'd5/5 e5/1 f5 a4/3 .1 d5 f5 | e5/5 d5/1 c5 a4/3 .1 c5 e5 | f5 a5/3 g5/1 e5 f5/4 c5 a4 | g#4/3 b4/1 e5/6 .2 b4 g#4',
    ending: 'a4/3 f4/1 .2 c5 f5/3 e5/1 c5/4 | d5/3 a4/1 .2 f5 a5/3 f5/1 d5/4 | e5/6 c5 b4/3 a4/1 e4/4 | g4 d5/3 c5/1 b4 g4/4 .4',
    chords: [C(48), C(41), C(48), C(43), C(50, 'minor'), C(45, 'minor'), C(41), C(40), C(48), C(41), C(48), C(43), C(41), C(50, 'minor'), C(45, 'minor'), C(43)],
    arpEverySteps: 2, percussionGain: 0.43, delaySend: 0.15,
  }),
  'village': buildSong('village', {
    bpm: 146, leadWave: 'triangle',
    hook: 'd5/3 b4/1 g4 b4 d5 g5/3 .1 d5 | f#5/3 e5/1 d5 a4 d5/4 .2 f#5',
    response: 'g5/3 e5/1 b4 e5 g5 b5/3 .1 g5 | e5/3 d5/1 c5 g4 c5/4 .2 e5',
    reprise: 'b4/3 g4/1 e4 g4 b4 e5/3 .1 b4 | c5 e5 g5/3 e5/1 c5/4 .2 g4',
    bridge: 'a4/4 c5/3 d5/1 e5 a5 g5 e5 | f#5/4 d5/3 e5/1 f#5 a5/3 .1 f#5 | g5 b5/3 a5/1 g5 d5/4 b4 g4 | a4/3 b4/1 d5/6 .2 a4 c5',
    ending: 'e5/3 c5/1 g4 c5 e5 g5/3 .1 e5 | f#5/3 d5/1 a4 d5 f#5 a5/3 .1 f#5 | g5/6 d5 b4/3 d5/1 g5 b5 | a5/3 g5/1 f#5 e5 d5/4 .4',
    chords: [C(43), C(50), C(40, 'minor'), C(48), C(45, 'minor'), C(50), C(43), C(50), C(43), C(50), C(40, 'minor'), C(48), C(48), C(50), C(43), C(50)],
    arpEverySteps: 2, percussionGain: 0.55, delaySend: 0.09,
  }),
  'beach-island': buildSong('beach-island', {
    bpm: 102, leadWave: 'triangle',
    hook: '.2 e5/3 g5/1 a5/4 g5/3 .1 e5 | c5/3 .1 a4 c5/4 f5/3 .1 e5',
    response: 'd5/3 .1 b4 d5/4 g5/3 .1 a5 | g5 e5/4 .2 c5/6 .2',
    reprise: '.2 b4 d5/3 .1 g5/3 .1 d5 b4 | .2 c5/3 .1 e5 g5/4 .2 e5',
    bridge: 'a4/3 c5/3 e5/4 a5 g5 e5 | a4/3 c5/3 f5/4 a5/4 .2 | d5/3 f5/3 a5/4 c6 a5 f5 | g5/3 .1 d5 b4/4 .2 d5 f5',
    ending: '.2 a4/3 c5/1 f5/4 a5/3 .1 g5 | b4/3 .1 d5 g5/4 b5/3 .1 a5 | g5/3 e5/3 c5/4 .2 g4 c5 | b4/3 d5/3 g5/4 .2 f5 d5',
    chords: [C(48), C(41), C(43), C(48), C(45, 'minor'), C(41), C(50, 'minor'), C(43), C(48), C(41), C(43), C(48), C(41), C(43), C(48), C(43)],
    arpEverySteps: 2, percussionGain: 0.61, delaySend: 0.12,
  }),
  'factory': buildSong('factory', {
    bpm: 154, leadWave: 'triangle',
    hook: 'e4 .1 b4/1 e5 .2 b4/1 b4/1 .2 g4 a4 | c5 .1 g4/1 e5 .2 d5/3 c5/1 .4',
    response: 'b4/3 g4/1 b4 d5 .2 d5/1 e5/1 g5/4 | f#5/3 d5/1 a4 .2 d5/3 .1 .4',
    reprise: 'g4/1 g4/1 .2 d5/1 .1 b4 g4/1 g4/1 .2 d5/4 | a4/1 .1 d5/1 .1 f#5/4 d5/1 .1 a4/1 .1 .4',
    bridge: 'g5/6 f#5 e5 .2 b4 e5 | g5/6 a5 g5 .2 e5 g5 | a5/3 e5/1 c5 a4 c5/3 e5/1 .2 a4 | b4/1 b4/1 .2 d#5/1 d#5/1 .2 f#5/4 .4',
    ending: 'c5 .1 g4/1 c5 .2 e5/1 e5/1 .2 g5 e5 | f#5 .1 d#5/1 b4 .2 d#5/3 f#5/1 .2 b4 | e5/6 b4 g4/3 a4/1 b4 e5 | d#5/3 b4/1 f#4 .2 b4/1 b4/1 .2 f#4 d#4',
    chords: [C(40, 'minor'), C(48), C(43), C(50), C(40, 'minor'), C(48), C(45, 'minor'), C(47), C(40, 'minor'), C(48), C(43), C(50), C(48), C(47), C(40, 'minor'), C(47)],
    arpEverySteps: 2, percussionGain: 0.81, delaySend: 0.05,
  }),
  'volcano-lava': buildSong('volcano-lava', {
    bpm: 190, leadWave: 'triangle',
    hook: 'd5/5 a4/1 d5 f5/3 e5/1 d5 a4 | bb4/5 f4/1 bb4 d5/5 .1 f5',
    response: 'g5/3 d5/1 g5/3 a5/1 bb5/4 a5 g5 | a5/6 e5 c#5/4 .4',
    reprise: 'bb4/3 d5/1 g5/4 d5 bb4 g4/4 | a4 c#5 e5/4 a5/6 .2',
    bridge: 'f5 d5 .2 a4 d5/6 f5 | e5 c5 .2 g4 c5/6 e5 | d5/3 g4/1 bb4/3 d5/1 g5/3 a5/1 bb5 g5 | a5/8 g5 e5 .4',
    ending: 'f5/5 d5/1 f5 bb5/3 a5/1 g5 f5 | g5/5 d5/1 g5 bb5/4 .2 g5 | a5/3 f5/1 d5/3 a4/1 d5/4 e5 f5 | e5/6 c#5 a4/4 .2 c#5',
    chords: [C(50, 'minor'), C(46), C(43, 'minor'), C(45), C(50, 'minor'), C(48), C(43, 'minor'), C(45), C(50, 'minor'), C(46), C(43, 'minor'), C(45), C(46), C(43, 'minor'), C(50, 'minor'), C(45)],
    arpEverySteps: 2, percussionGain: 0.77, delaySend: 0.07,
  }),
  'haunted-mansion': buildSong('haunted-mansion', {
    bpm: 84, leadWave: 'triangle',
    hook: 'bb4/3 .1 a4/1 bb4/1 d5/6 .4 | g4/3 .1 f#4/1 g4/1 bb4/6 .4',
    response: 'c5/6 .2 g4/3 ab4/1 g4 eb4 | f#4/8 .4 d4 .2',
    reprise: 'eb5/4 .4 c5/3 b4/1 c5/4 | a4/6 .2 f#4/4 .4',
    bridge: 'g4/4 .4 d5/3 eb5/1 d5 .2 | eb5/4 .4 bb4/3 b4/1 c5 .2 | eb5/3 .1 d5/1 eb5/1 g5/6 f5 eb5 | d5/6 a4 f#4/4 .4',
    ending: 'g4/3 .1 f#4/1 g4/1 eb5/6 .4 | c5/3 .1 b4/1 c5/1 eb5/6 d5 c5 | bb4/6 a4 g4/4 .2 d4 | f#4/6 .2 a4/3 bb4/1 a4 f#4',
    chords: [C(43, 'minor'), C(51), C(48, 'minor'), C(50), C(43, 'minor'), C(51), C(48, 'minor'), C(50), C(43, 'minor'), C(51), C(48, 'minor'), C(50), C(51), C(48, 'minor'), C(43, 'minor'), C(50)],
    arpEverySteps: 4, percussionGain: 0.17, delaySend: 0.29,
  }),
  'ruins': buildSong('ruins', {
    bpm: 120, leadWave: 'triangle',
    hook: 'a4/6 d5/3 e5/1 f5/4 .2 | d5/6 bb4/3 c5/1 d5/4 .2',
    response: 'e5/4 g5/6 e5 d5 c5 | a4/8 .4 e4 g4',
    reprise: 'g4/4 c5/3 d5/1 e5/6 .2 | e5/4 c5 a4 e4/6 .2',
    bridge: 'bb4/6 d5/3 f5/1 g5/4 .2 | f5/6 d5/3 e5/1 a5/4 .2 | bb5/4 a5 g5 f5/6 d5 | e5/8 c#5/4 .4',
    ending: 'd5/4 bb4/6 g4 a4 bb4 | f4/4 bb4/6 d5 e5 f5 | a5/6 f5/3 e5/1 d5/4 .2 | c#5/6 e5 a4/4 .4',
    chords: [C(50, 'minor'), C(46), C(48), C(45, 'minor'), C(43, 'minor'), C(50, 'minor'), C(46), C(45), C(50, 'minor'), C(46), C(48), C(45, 'minor'), C(43, 'minor'), C(46), C(50, 'minor'), C(45)],
    arpEverySteps: 2, percussionGain: 0.39, delaySend: 0.2,
  }),
  'canyon-base': buildSong('canyon-base', {
    bpm: 178, leadWave: 'triangle',
    hook: 'a4/3 c5/1 e5/6 .2 a5 g5 | f5/3 c5/1 a4/6 .2 c5 d5',
    response: 'e5 g5/4 e5 c5/3 d5/1 e5 g5 | b4/6 a4 g4/4 .4',
    reprise: 'c5/3 e5/1 g5/4 c6/4 g5 e5 | d5 b4 g4/4 d5/6 .2',
    bridge: 'd5/3 a4/1 d5 f5 a5/6 g5 | f5/3 c5/1 f5 g5 a5/6 c6 | a5/4 g5 e5 c5/4 .2 a4 | b4/3 e5/1 b4/4 g#4/4 .4',
    ending: 'a4/3 c5/1 f5/6 .2 a5 g5 | b4/3 d5/1 g5/6 .2 b5 g5 | c6/4 b5 a5 e5/3 c5/1 a4 c5 | b4/6 g#4 e4/4 .2 g#4',
    chords: [C(45, 'minor'), C(41), C(48), C(43), C(50, 'minor'), C(41), C(45, 'minor'), C(40), C(45, 'minor'), C(41), C(48), C(43), C(41), C(43), C(45, 'minor'), C(40)],
    arpEverySteps: 2, percussionGain: 0.64, delaySend: 0.13,
  }),
  'space-star': buildSong('space-star', {
    bpm: 94, leadWave: 'sine',
    hook: 'e5/8 .2 g5 c6/4 | b5/10 .2 g5 e5',
    response: 'c5/8 .2 e5 b5/4 | a5/10 .6',
    reprise: 'e5/10 c5/4 .2 | c5/6 a4/6 .4',
    bridge: 'a5/6 f5 d5/6 .2 | b4/6 d5 g5/6 .2 | e5/6 b4 g4/6 b4 | d5/10 .4 b4',
    ending: 'd5/8 .2 f5 a5/4 | g5/8 .2 d5 b4/4 | c5/6 e5 g5/6 c6 | b5/6 g5 d5/6 .2',
    chords: [C(48), C(40, 'minor'), C(45, 'minor'), C(41), C(50, 'minor'), C(43), C(40, 'minor'), C(43), C(48), C(40, 'minor'), C(45, 'minor'), C(41), C(50, 'minor'), C(43), C(48), C(43)],
    arpEverySteps: 4, percussionGain: 0.15, delaySend: 0.31,
  }),
  'castle-final': buildSong('castle-final', {
    bpm: 196, leadWave: 'square',
    hook: 'g4/3 c5/1 eb5/3 d5/1 c5 g4 c5/4 | ab4/3 c5/1 eb5/3 d5/1 c5/6 .2',
    response: 'bb4 eb5 g5/4 bb5/3 ab5/1 g5 eb5 | f5/6 d5 bb4/4 .4',
    reprise: 'eb5/3 bb4/1 g4 bb4 eb5 g5 bb5/4 | d5/3 f5/1 bb5/4 f5 d5 bb4/4',
    bridge: 'c5/3 f5/1 ab5/6 g5 f5 eb5 | g5/3 eb5/1 c5/6 bb4 c5 d5 | eb5/3 ab4/1 c5/3 eb5/1 ab5/4 g5 eb5 | d5/6 b4 g4/4 .4',
    ending: 'f5/3 c5/1 f5/3 g5/1 ab5 c6 ab5/4 | eb5/3 c5/1 eb5/3 f5/1 ab5/6 .2 | g5/3 c5/1 e5/3 g5/1 c6/6 g5 | b5/4 g5 d5 b4/4 .2 g4',
    chords: [C(48, 'minor'), C(44), C(51), C(46), C(41, 'minor'), C(48, 'minor'), C(44), C(43), C(48, 'minor'), C(44), C(51), C(46), C(41, 'minor'), C(44), C(48), C(43)],
    arpEverySteps: 2, percussionGain: 0.85, delaySend: 0.06,
  }),
};
