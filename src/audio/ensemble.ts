import type { Biome } from '../data/levels';

export const partials = {
  flute: [1, 0.23, 0.12, 0.035, 0.012],
  clarinet: [1, 0.045, 0.56, 0.02, 0.23, 0.018, 0.075],
  bassoon: [0.75, 0.62, 0.5, 0.34, 0.17, 0.07, 0.035],
  horn: [0.72, 0.92, 0.65, 0.32, 0.14, 0.065],
  strings: [1, 0.57, 0.41, 0.33, 0.22, 0.16, 0.10, 0.065],
  pizzicato: [1, 0.62, 0.44, 0.18, 0.08, 0.045],
  marimba: [1, 0.045, 0.015, 0.26, 0.01, 0.01, 0.025],
  celesta: [1, 0.08, 0.32, 0.025, 0.045],
  harp: [1, 0.44, 0.12, 0.08, 0.08, 0.02],
  organ: [1, 0.72, 0.08, 0.4, 0.02, 0.13, 0, 0.075],
  reed: [0.72, 0.55, 0.92, 0.22, 0.42, 0.15, 0.2, 0.06],
  steelpan: [1, 0.67, 0.09, 0.15, 0.02, 0.09],
  electric: [1, 0.18, 0.065, 0.12, 0.02, 0.015],
  brass: [0.68, 0.95, 0.84, 0.7, 0.51, 0.32, 0.19, 0.1],
  upright: [1, 0.75, 0.35, 0.21, 0.12, 0.09, 0.04],
};
export type Instrument = keyof typeof partials;
type Band = [theme: Instrument, bridge: Instrument, pluck: Instrument, pad: Instrument];
const bands: Record<Biome, Band> = {
  grasslands: ['clarinet', 'marimba', 'pizzicato', 'strings'],
  desert: ['reed', 'flute', 'harp', 'strings'],
  water: ['electric', 'flute', 'harp', 'electric'],
  'ice-snow': ['celesta', 'strings', 'harp', 'flute'],
  'sky-clouds': ['flute', 'horn', 'harp', 'strings'],
  forest: ['marimba', 'clarinet', 'pizzicato', 'strings'],
  village: ['reed', 'clarinet', 'pizzicato', 'organ'],
  'beach-island': ['steelpan', 'flute', 'marimba', 'electric'],
  factory: ['bassoon', 'electric', 'steelpan', 'organ'],
  'volcano-lava': ['brass', 'strings', 'pizzicato', 'horn'],
  'haunted-mansion': ['bassoon', 'organ', 'celesta', 'organ'],
  ruins: ['horn', 'reed', 'harp', 'flute'],
  'canyon-base': ['clarinet', 'brass', 'marimba', 'horn'],
  'space-star': ['celesta', 'electric', 'electric', 'flute'],
  'castle-final': ['horn', 'organ', 'pizzicato', 'strings'],
};

export function ensemble(biome: string, step: number) {
  const [theme, solo, pluck, pad] = bands[biome as Biome] ?? bands.grasslands;
  const bridge = step >= 64 && step < 128;
  return { lead: bridge ? solo : theme, counter: bridge ? theme : solo, pluck, pad };
}

export function struck(instrument: Instrument) {
  return ['marimba', 'celesta', 'electric', 'harp', 'steelpan'].includes(instrument);
}
