import type { Chord } from './biomeMusic';

// Each row describes an eight-note picking pattern. 0–2 are the triad, 3 is the octave.
const picking = {
  skip: [0, 2, 1, 2, 3, 2, 1, 2],
  ripple: [0, 1, 2, 3, 2, 1, 3, 2],
  march: [0, 2, 0, 1, 2, 0, 3, 2],
  sway: [0, 1, 2, 1, 3, 2, 0, 2],
  shadow: [3, 2, 1, 0, 2, 1, 0, 1],
};
type Style = keyof typeof picking;
const styles: Record<string, Style> = {
  grasslands: 'skip', desert: 'shadow', water: 'ripple', 'ice-snow': 'ripple',
  'sky-clouds': 'ripple', forest: 'skip', village: 'sway', 'beach-island': 'sway',
  factory: 'march', 'volcano-lava': 'march', 'haunted-mansion': 'shadow',
  ruins: 'shadow', 'canyon-base': 'skip', 'space-star': 'ripple', 'castle-final': 'march',
};

// Silence is part of each picking pattern. Positions are sixteenths inside the bar.
function pluckAt(biome: string, bar: number, pulse: number): boolean {
  switch (biome) {
    case 'beach-island': return pulse % 4 === 2;
    case 'village': return pulse % 4 === 2 || (bar % 2 === 1 && pulse === 12);
    case 'haunted-mansion': return pulse === (bar % 2 ? 12 : 4);
    case 'space-star': return pulse === 0 || (bar % 2 === 1 && pulse === 8);
    case 'water': return pulse !== (bar % 2 ? 4 : 12);
    case 'forest': return ![4, 8, 14].includes(pulse);
    case 'desert': return [0, 6, 10, 12].includes(pulse);
    case 'factory': return pulse % 8 !== 6;
    case 'volcano-lava': return bar % 4 === 3 || pulse < 8;
    case 'ruins': return pulse % 4 === 0 || pulse === 14;
    case 'sky-clouds': return pulse < 12;
    default: return true;
  }
}

// Keep inner voices close across chord changes, even when the bass leaps.
export function stringVoicing(chord: Chord): number[] {
  return [0, chord.type === 'minor' ? 3 : 4, 7]
    .map(interval => 55 + (chord.root + interval - 55 + 120) % 12)
    .sort((a, b) => a - b);
}

export function orchestration(biome: string, step: number, spacing: number) {
  const style = styles[biome] ?? 'ripple';
  const bar = Math.floor(step / 16) % 16;
  const pulse = step % 16;
  const bridge = bar >= 4 && bar < 8;
  const reprise = bar >= 8 && bar < 12;
  const accent = pulse === 0 ? 1.09 : pulse % 4 === 0 ? 1 : pulse % 2 === 0 ? 0.92 : 0.83;
  const index = Math.floor(step / spacing) % 8;
  const pick = picking[style][reprise ? 7 - index : index];
  const flowing = style === 'ripple' || style === 'shadow';
  return {
    pick,
    playPluck: pluckAt(biome, bar, pulse),
    lead: accent * (bridge ? 0.9 : reprise ? 1.05 : 1),
    bassLength: flowing ? 3.7 : style === 'march' ? 1.85 : 2.45,
    drums: (bridge && bar < 6 ? 0.46 : reprise ? 1.12 : 1) * accent,
    pluck: (bridge ? 0.55 : reprise ? 1.25 : 1) * (pulse % 4 === 2 ? 1.2 : 0.85),
    pan: (bar % 2 ? 1 : -1) * (flowing ? 0.48 : 0.28),
    // A very light sixteenth swing, with every beat anchored to the audio clock.
    delaySteps: pulse % 2 ? (style === 'sway' ? 0.22 : style === 'skip' ? 0.12 : 0) : 0,
  };
}
