import type Phaser from 'phaser';
import type { Biome } from '../data/levels';
import { storybookPainter, STORYBOOK as P } from './storybookPrimitives';

type Variety = [name: string, cap: number, shade: number, mark: number, form: 'bell' | 'fan' | 'dome' | 'crystal' | 'star'];
export const FUNGI: Record<Biome, Variety> = {
  grasslands: ['Honighütchen', 0xffaa56, 0xcc5345, 0xffed94, 'dome'],
  desert: ['Dünenfächer', 0xef7851, 0xa43e49, 0xffdda1, 'fan'],
  water: ['Korallenglöckchen', 0xff83ac, 0xae4268, 0xffefa8, 'bell'],
  'ice-snow': ['Frostkristall', 0x78e4ff, 0x3977cc, 0xffffff, 'crystal'],
  'sky-clouds': ['Wolkenstern', 0xdfafff, 0x935ace, 0xfffbaa, 'star'],
  forest: ['Moosling', 0xa4e45b, 0x388059, 0xfffe96, 'bell'],
  village: ['Rosenschirm', 0xff9ca5, 0xbe5775, 0xffdb9c, 'fan'],
  'beach-island': ['Muschelfächer', 0x47e3c9, 0x21818e, 0xfffcb6, 'fan'],
  factory: ['Kupferkopf', 0xff9946, 0xac4c42, 0x98f6fd, 'crystal'],
  'volcano-lava': ['Glutkappe', 0xff6945, 0xb9315e, 0xffff82, 'bell'],
  'haunted-mansion': ['Irrlicht', 0x92ffe9, 0x408caf, 0xffffff, 'dome'],
  ruins: ['Jadekristall', 0x7affaf, 0x25736f, 0xfaffc4, 'crystal'],
  'canyon-base': ['Sonnenhut', 0xffc859, 0xcc6644, 0xfffad6, 'fan'],
  'space-star': ['Sternenpilz', 0xcaa7ff, 0x7443cb, 0xffff9a, 'star'],
  'castle-final': ['Kronenpilz', 0xf681cd, 0x962c82, 0xffed85, 'star'],
};
const golden: Variety = ['Goldpilz', 0xffdf39, 0xda831e, 0xffffff, 'star'];

export function createForestFinds(scene: Phaser.Scene) {
  const p = storybookPainter(scene);
  const { ellipse: e, round: r, triangle: t, blob, make } = p;
  const draw = ([, cap, shade, mark, form]: Variety, phase: number) => {
    const y = [5, 4, 3, 4][phase];
    r(P.outline, 7, 14, 10, 16, 5);
    r(0xffcb93, 8, 15, 8, 14, 4);
    r(P.cream, 9, 17, 4, 11, 2);
    e(P.greenShade, 12, 25, 9, 4);
    e(P.green, 13, 24, 7, 3);
    if (form === 'crystal') {
      t(P.outline, 0, y + 15, 12, y - 2, 24, y + 15);
      t(shade, 2, y + 14, 12, y, 22, y + 14);
      t(cap, 2, y + 14, 12, y, 15, y + 14);
      t(mark, 6, y + 12, 12, y + 1, 10, y + 11);
    } else if (form === 'fan') {
      for (const x of [1, 13, 7]) blob(cap, shade, x, x === 7 ? y : y + 4, 10, 13);
      r(P.outline, 1, y + 12, 22, 6, 3);
      r(shade, 2, y + 13, 20, 4, 2);
      for (const x of [5, 11, 17]) r(mark, x, y + 8, 2, 6, 1);
    } else {
      const bell = form === 'bell';
      blob(cap, shade, bell ? 4 : 0, y, bell ? 16 : 24, 17);
      r(P.outline, 1, y + 11, 22, 7, 4);
      r(shade, 2, y + 12, 20, 5, 3);
      r(cap, 3, y + 10, 18, 5, 2);
      for (const x of [5, 9, 13, 17]) e(mark, x, y + 14, 2, 2);
      if (form === 'star') {
        t(mark, 7, y + 6, 17, y + 6, 12, y + 12);
        t(mark, 7, y + 10, 17, y + 10, 12, y + 2);
      } else r(mark, 8, y + 4, 6, 3, 1.5);
    }
    const sx = [2, 4, 18, 20][phase];
    r(0xffffff, sx, 0, 1.5, 6, 1);
    r(0xffffff, sx - 2, 2, 5.5, 1.5, 1);
  };
  make('coin', 24, 32, () => draw(FUNGI.grasslands, 0));
  for (let frame = 0; frame < 4; frame++) {
    make('coin_spin' + (frame + 1), 24, 32, () => draw(FUNGI.grasslands, frame));
    for (const [biome, variety] of Object.entries({...FUNGI, golden})) {
      make('find_' + biome + frame, 24, 32, () => draw(variety, frame));
    }
  }
  for (let fill = 0; fill <= 5; fill++) make('basket_' + fill, 40, 36, () => {
    e(0x865640, 6, 2, 28, 29);
    e(0xfff4d7, 9, 5, 22, 23);
    for (let i = 0; i < fill; i++) {
      const x = [14, 5, 23, 10, 19][i], y = [11, 9, 9, 4, 3][i];
      r(P.cream, x + 3, y + 4, 5, 10, 2);
      blob([0xff9858, 0x73c696, 0xcb98ef, 0xffc145, 0xf47d95][i], 0x9a5048, x, y, 12, 9);
    }
    r(0x724537, 4, 17, 32, 18, 8);
    r(0xe4a258, 6, 18, 28, 15, 6);
    for (const y of [23, 28]) for (const x of [8, 16, 24]) r(0xb4673d, x, y, 6, 3, 1);
    r(0x774632, 1, 15, 38, 7, 3);
    r(0xffd080, 2, 16, 36, 4, 2);
  });
  p.destroy();
}

export function basketTexture(count: number) {
  return 'basket_' + (count > 0 ? 1 + Math.floor(((count - 1) % 25) / 5) : 0);
}

// Use an authored pickup so the gold reward never changes route or gate counts.
export function goldenFind<T extends { x: number }>(finds: readonly T[], width: number) {
  const distance = (item: T) => Math.abs(item.x - width * 0.65);
  return finds.reduce<T | undefined>((best, item) =>
    !best || distance(item) < distance(best) ? item : best, undefined);
}
