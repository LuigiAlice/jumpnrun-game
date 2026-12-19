import { amethyst, snail } from './woodlandCreatures';
import type Phaser from 'phaser';
import { STORYBOOK as P, storybookPainter } from './storybookPrimitives';

/** Native canvases stay identical across states so Arcade hitboxes never jump with a pose. */
export const CLASSIC_TEXTURE_SIZES = {
  winged_snail: [32, 34], winged_snail_walk1: [32, 34], winged_snail_walk2: [32, 34],
  crystal_beetle: [32, 34], crystal_beetle_walk1: [32, 34], crystal_beetle_walk2: [32, 34], crystal_shell: [32, 34],
  pinecone: [28, 34], pinecone_walk1: [28, 34], pinecone_walk2: [28, 34], pinecone_lit: [28, 34],
  vine_segment: [24, 32], vine_top: [24, 32],
  firebar_orb: [16, 16], firebar_hub: [24, 24],
  red_ring: [48, 64], red_coin: [20, 28], red_coin_used: [20, 28],
} as const;

export function createClassicAssets(scene: Phaser.Scene): void {
  const p = storybookPainter(scene);
  const { g, ellipse, round, blob, eye, cheek, triangle } = p;
  const make = (key: keyof typeof CLASSIC_TEXTURE_SIZES, draw: () => void) => {
    const [width, height] = CLASSIC_TEXTURE_SIZES[key]; p.make(key, width, height, draw);
  };
  const feet = (width: number, phase: number) => {
    const stride = phase === 1 ? 1.8 : phase === 2 ? -1.8 : 0;
    blob(P.gold, P.goldShade, 3 + stride, 28, 10, 6);
    blob(P.gold, P.goldShade, width - 13 - stride, 28, 10, 6);
  };
  const para = (phase: number) => snail(p, phase, true);
  const beetle = (phase: number) => {
    feet(32, phase);
    blob(0x7867a5, P.outline, 3, 17, 26, 15);
    amethyst(p, 1, 6, 24, 20);
    blob(0x9fe5df, P.blueShade, 17, 15, 15, 16);
    eye(20, 18, 5, 7); eye(26, 18, 4, 7); cheek(19, 25, 4);
    triangle(P.blueShade, 22, 17, 30, 7, 28, 17);
    triangle(P.cream, 24, 16, 29, 10, 27, 16);
  };
  // A crackling pine cone opens its scales and glows before bursting.
  const bomb = (phase: number, lit = false) => {
    feet(28, phase);
    round(P.brown, 13, 3, 3, 8);
    if (lit) {
      triangle(P.redShade, 7, 9, 15, 0, 20, 10);
      blob(P.gold, P.red, 10, 3, 9, 8);
    } else {
      blob(P.green, P.greenShade, 5, 2, 10, 6);
      blob(P.green, P.greenShade, 14, 0, 10, 7);
    }
    blob(lit ? P.red : P.earth, P.brown, 2, 7, 24, 24);
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < 3; i++) {
        const x = 4 + 7 * i + row, y = 10 + 5 * row;
        triangle(lit ? P.gold : P.brown, x, y, x + 7, y, x + 3, y + 5);
      }
    }
    eye(9, 19, 6, 7); eye(17, 19, 6, 7); cheek(6, 25, 4);
  };
  for (const [key, draw] of [['winged_snail', para], ['crystal_beetle', beetle], ['pinecone', bomb]] as const) {
    make(key, () => draw(0));
    make(`${key}_walk1`, () => draw(1)); make(`${key}_walk2`, () => draw(2));
  }
  make('crystal_shell', () => amethyst(p, 2, 18, 28, 16)); make('pinecone_lit', () => bomb(0, true));
  const vine = (top: boolean) => {
    round(P.greenShade, 10, top ? 6 : 0, 5, top ? 26 : 32, 2);
    round(P.green, 11, top ? 7 : 0, 2, top ? 25 : 32, 1);
    blob(P.green, P.greenShade, 1, 6, 11, 8); blob(P.green, P.greenShade, 13, 18, 10, 8);
    ellipse(P.cream, 3, 8, 5, 2, 0.4); ellipse(P.cream, 16, 20, 4, 2, 0.4);
    if (top) blob(P.green, P.greenShade, 8, 0, 9, 10);
  };
  make('vine_segment', () => vine(false)); make('vine_top', () => vine(true));
  make('firebar_orb', () => {
    blob(P.red, P.redShade, 0, 0, 16, 16); ellipse(P.gold, 3, 2, 11, 12); ellipse(P.cream, 5, 3, 5, 7);
  });
  make('firebar_hub', () => {
    blob(P.blue, P.blueShade, 0, 0, 24, 24); blob(P.gold, P.goldShade, 7, 7, 10, 10);
    for (const x of [4, 18]) for (const y of [4, 18]) ellipse(P.cream, x, y, 2, 2);
  });
  make('red_ring', () => {
    // Ellipse strokes leave the central opening entirely transparent.
    g.lineStyle(6, P.redShade, 1); g.strokeEllipse(24, 32, 40, 56);
    g.lineStyle(3, P.red, 1); g.strokeEllipse(24, 31.5, 40, 55);
    ellipse(P.cream, 14, 2, 12, 2.5, 0.8); ellipse(P.gold, 3, 16, 2.5, 10);
  });
  const redMushroom = (used: boolean) => {
    round(P.outline, 5, 10, 10, 18, 5);
    round(P.cream, 7, 11, 6, 15, 3);
    blob(used ? P.blue : 0xe94a62, used ? P.blueShade : P.redShade, 0, 0, 20, 17);
    if (used) {
      triangle(P.cream, 4, 7, 9, 12, 16, 3);
    } else {
      round(P.gold, 6, 6, 8, 3, 1.5);
      round(P.gold, 8.5, 3.5, 3, 8, 1.5);
    }
  };
  make('red_coin', () => redMushroom(false)); make('red_coin_used', () => redMushroom(true));
  p.destroy();
}
