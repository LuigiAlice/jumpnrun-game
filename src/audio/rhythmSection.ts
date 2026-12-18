import type { Biome } from '../data/levels';

type Accent = { kind: 'conga' | 'shaker' | 'rim' | 'tom'; level: number };
type Hit = readonly [step: number, kind: Accent['kind'], level: number];

// Two-bar call and response, placed in the gaps of each world's drum kit.
const grooves: Record<Biome, readonly Hit[]> = {
  grasslands: [[3, 'shaker', .42], [6, 'rim', .55], [19, 'shaker', .36], [27, 'rim', .62]],
  desert: [[3, 'conga', .7], [9, 'shaker', .45], [11, 'conga', .48], [22, 'conga', .76], [29, 'shaker', .44]],
  water: [[10, 'shaker', .34], [20, 'conga', .32]],
  'ice-snow': [[3, 'rim', .25], [26, 'shaker', .4]],
  'sky-clouds': [[6, 'shaker', .42], [21, 'shaker', .32], [27, 'shaker', .51]],
  forest: [[3, 'rim', .6], [5, 'rim', .31], [22, 'conga', .56], [25, 'rim', .37]],
  village: [[6, 'rim', .6], [11, 'shaker', .44], [19, 'rim', .52], [25, 'shaker', .4]],
  'beach-island': [[3, 'conga', .74], [6, 'shaker', .56], [11, 'conga', .65], [19, 'shaker', .52], [22, 'conga', .78], [29, 'conga', .45]],
  factory: [[1, 'rim', .44], [5, 'rim', .68], [9, 'rim', .44], [19, 'tom', .52], [25, 'rim', .62], [27, 'rim', .44]],
  'volcano-lava': [[3, 'tom', .8], [11, 'tom', .63], [19, 'tom', .72], [25, 'tom', .54], [29, 'tom', .82]],
  'haunted-mansion': [[9, 'rim', .32], [11, 'rim', .2], [24, 'tom', .34]],
  ruins: [[6, 'tom', .55], [19, 'rim', .48], [27, 'tom', .7]],
  'canyon-base': [[3, 'tom', .68], [6, 'rim', .44], [13, 'shaker', .5], [22, 'tom', .65], [27, 'shaker', .42]],
  'space-star': [[18, 'shaker', .32], [26, 'shaker', .26]],
  'castle-final': [[3, 'tom', .76], [9, 'rim', .51], [13, 'tom', .6], [21, 'tom', .74], [25, 'rim', .51], [29, 'tom', .86]],
};

export function rhythmAccent(biome: string, step: number): Accent | undefined {
  const bar = Math.floor(step / 16) % 16;
  // Leave the bridge entrance open, then reverse the call and response on the reprise.
  if (bar === 4 || bar === 5 || !Object.prototype.hasOwnProperty.call(grooves, biome)) return;
  const reprise = bar >= 8 && bar < 12;
  const pulse = (step + (reprise ? 16 : 0)) % 32;
  const hit = grooves[biome as Biome].find(([at]) => at === pulse);
  if (!hit) return;
  return { kind: hit[1], level: hit[2] * (reprise ? 1.1 : bar < 2 ? .8 : 1) };
}
