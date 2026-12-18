import type { BiomeSong } from './biomeMusic';
import type { Biome } from '../data/levels';

// Two-bar contours. The third number is the intended register before harmonisation.
type Motif = readonly [pulse: number, length: number, target: number][];
const motifs = {
  lilt: [[2, 3, 60], [6, 2, 64], [10, 4, 67], [16, 5, 65], [22, 2, 62], [26, 4, 58]],
  tide: [[4, 6, 58], [10, 5, 63], [16, 8, 67], [26, 5, 64]],
  bells: [[6, 2, 67], [10, 2, 64], [12, 3, 60], [18, 5, 62], [26, 3, 66]],
  gears: [[2, 2, 55], [5, 2, 59], [8, 3, 62], [14, 2, 59], [18, 2, 57], [21, 2, 61], [24, 5, 64]],
  march: [[0, 5, 58], [6, 2, 61], [10, 4, 65], [16, 3, 67], [20, 3, 64], [24, 6, 59]],
  dusk: [[2, 6, 65], [10, 4, 60], [20, 6, 56], [28, 3, 60]],
} as const satisfies Record<string, Motif>;

const themes: Record<Biome, Motif> = {
  grasslands: motifs.lilt, desert: motifs.dusk, water: motifs.tide, 'ice-snow': motifs.bells,
  'sky-clouds': motifs.tide, forest: motifs.bells, village: motifs.lilt, 'beach-island': motifs.lilt,
  factory: motifs.gears, 'volcano-lava': motifs.march, 'haunted-mansion': motifs.dusk,
  ruins: motifs.dusk, 'canyon-base': motifs.gears, 'space-star': motifs.tide, 'castle-final': motifs.march,
};

/** Leave the opening and final cadence clear. Invert the contour on the hook's return. */
export function counterpoint(song: BiomeSong, biome: string, step: number): { midi: number; steps: number } | undefined {
  const motif = themes[biome as Biome];
  if (!motif || step < 64 || step >= 192 || step >= song.melody.length) return;
  const entry = motif.find(([pulse]) => pulse === step % 32);
  if (!entry) return;
  const [, steps, target] = entry;
  const chord = song.chords[Math.floor(step / 16)];
  if (!chord || step + steps > song.melody.length) return;
  const centre = step >= 128 ? 124 - target : target;
  const triad = [0, chord.type === 'minor' ? 3 : 4, 7];
  // Include notes already sounding at the entrance and passing notes during the sustain.
  const lead: number[] = [];
  for (let i = Math.floor(step / 16) * 16; i < step + steps; i++) {
    if (song.melody[i] && i + (song.melodyDurations?.[i] || 2) > step) lead.push(song.melody[i]);
  }
  let best = Infinity;
  let midi = 0;
  for (let note = 52; note <= 69; note++) {
    if (!triad.includes((note - chord.root + 120) % 12)) continue;
    if (lead.some(n => n - note < 3 || [1, 6, 11].includes((n - note) % 12))) continue;
    // Prefer a third or sixth to doubling the lead in octaves.
    const cost = Math.abs(note - centre) + (lead.some(n => (n - note) % 12 === 0) ? 4 : 0);
    if (cost < best) { best = cost; midi = note; }
  }
  if (midi) return { midi, steps };
}
