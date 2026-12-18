import type { Biome } from '../data/levels';
import { rhythmAccent } from './rhythmSection';

// Four groups of sixteenths per bar. Bass uses root, fifth and octave.
// Drum letters stand for kick, hat and snare. Each row pairs the two parts.
type Bar = readonly [bass: string, kit: string];
type Phrase = readonly [call: Bar, response: Bar, contrast: Bar];
const scores: Record<Biome, Phrase> = {
  grasslands: [
    ['R..5 ..8. R.5. ..8.', 'K.H. S..H K.H. S.H.'],
    ['R..5 ..R. 8..5 .5..', 'K.H. S.H. .KH. S.H.'],
    ['R... ..5. R... 8...', 'K... S... ..H. S...'],
  ],
  desert: [
    ['R..R ..5. ..R. .5..', 'K... ..H. K... S.H.'],
    ['R... .5.. R..R ..8.', 'K..H S... ..K. S.H.'],
    ['R... ...5 ..8. ....', 'K... ...H ..K. ....'],
  ],
  water: [
    ['R... .... ..5. ....', 'K... ..H. .... S...'],
    ['R... ..5. .... 8...', 'K... .... H... ..H.'],
    ['R... .... .... ....', '.... .... ..H. ....'],
  ],
  'ice-snow': [
    ['R... 5... ..8. ....', 'K.H. .... H... S...'],
    ['R... ..8. ..5. ..8.', 'K... S.H. .... .H..'],
    ['R... .... 5... ....', '.... H... K... ....'],
  ],
  'sky-clouds': [
    ['R... ..5. .... 8..5', 'K... S... ..H. .KH.'],
    ['R..5 ...8 .... 5...', 'K..H .... K.H. S...'],
    ['R... .... ..5. ..8.', 'K... .... ..H. ..H.'],
  ],
  forest: [
    ['R..5 .8.. ..5. R...', 'K.H. S..H ..K. S...'],
    ['R... ..5. .R.. 8..5', 'K..H S... K..H ..H.'],
    ['R..5 .... .R.. 5...', 'K... ...H ...H S...'],
  ],
  village: [
    ['R... 5... R... 5...', 'K... S.H. K... S.H.'],
    ['R... 5.8. R... 5.8.', 'K.H. S... K.H. S...'],
    ['R... 8... 5... 8...', '.... S... .... S...'],
  ],
  'beach-island': [
    ['R... ..5. ..R. ..8.', '..H. S... K.H. S.H.'],
    ['..R. ..5. R... ..5.', 'K.H. .... ..H. S.H.'],
    ['..R. ..5. ..8. ..5.', '..H. ..H. ..H. ..H.'],
  ],
  factory: [
    ['R.R. 5.5. R.R. 8.5.', 'K.H. S.K. K.H. S.K.'],
    ['R.R. 5.R. R.8. 5.8.', 'K.K. S.H. K.K. S.H.'],
    ['R... R... 5... 5...', 'K... K... K... K...'],
  ],
  'volcano-lava': [
    ['R..R ..8. R..R ..5.', 'K.H. S.K. K.H. S.H.'],
    ['R..R ..5. R.5. 8.5.', 'K.H. S.K. K.K. S.K.'],
    ['R... ..R. R... ..8.', 'K... ..K. K... S...'],
  ],
  'haunted-mansion': [
    ['R... ...5 .... ....', 'K... ...H .... S...'],
    ['R... .... .... .8..', '.... S... .... .H..'],
    ['.... 5... ...R ....', '.... .... K... ....'],
  ],
  ruins: [
    ['R... .5.. ..R. ...5', 'K... .H.. ..K. S...'],
    ['R... .5.. ..8. .5..', 'K... S... ..K. .H..'],
    ['R... .... R... ...5', 'K... .... K... ....'],
  ],
  'canyon-base': [
    ['R.5. ...8 R.5. ...8', 'K.H. S..K K.H. S..H'],
    ['R.5. ..8. R..5 ..8.', 'K.H. S..H K.K. S.H.'],
    ['R... ...5 R... ...5', 'K... ...H K... ...H'],
  ],
  'space-star': [
    ['R... .... .... ....', 'K... .... .... ....'],
    ['.... ..5. .... ..8.', '.... .... .... S...'],
    ['R... .... .... ..8.', '.... .... .... ....'],
  ],
  'castle-final': [
    ['R.5. R.8. R.5. R.8.', 'K.K. S.H. K.K. S.K.'],
    ['R.5. 8..5 R.R. 5.8.', 'K.H. S..K K.H. S.K.'],
    ['R... 5.R. .... 8.5.', 'K... S.K. .... S.H.'],
  ],
};

const notes: Record<string, number> = { '.': -1, R: 0, '5': 7, '8': 12 };
const hits: Record<string, number> = { '.': 0, K: 1, H: 2, S: 3 };

export function worldGroove(biome: string, bar: number): { bass: number[]; drums: number[] } {
  const phrase = scores[biome as Biome];
  if (!phrase) throw new Error(`Missing groove for ${biome}`);
  const b = bar % 16;
  // Thin out the bridge, answer first on the reprise, then bring back the full kit.
  const form = [0, 1, 0, 1, 2, 2, 0, 1, 1, 0, 1, 0, 2, 1, 0, 1] as const;
  const [line, kit] = phrase[form[b]];
  const bass = Array.from(line.replace(/ /g, ''), symbol => notes[symbol]);
  const drums = Array.from(kit.replace(/ /g, ''), (symbol, i) =>
    rhythmAccent(biome, b * 16 + i) ? 0 : hits[symbol]);
  if (b === 7 || b === 15) {
    drums[14] = drums[15] = 2;
    bass[14] = b === 7 ? 7 : 12;
    bass[15] = -1;
  }
  return { bass, drums };
}
