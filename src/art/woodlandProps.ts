import type { storybookPainter } from './storybookPrimitives';

/** Forest landmarks share the original physics frames, including the 40 × 50 goal. */
export function drawWoodlandProps(p: ReturnType<typeof storybookPainter>): void {
  const { ellipse: oval, round, triangle, make } = p;
  const bark = 0x78483f, shade = 0x51364a, wood = 0xbb714d, light = 0xf6be78;
  const jade = 0x357867, mint = 0x91ce67, straw = 0xffd26a, cream = 0xfff2bc;

  const sprig = (x: number, y: number) => {
    oval(jade, x, y + 2, 9, 5);
    oval(mint, x + 1, y + 2, 7, 3);
    oval(jade, x + 6, y, 5, 6);
    oval(0xbde87d, x + 7, y, 3, 4);
  };

  make('brick', 32, 32, () => {
    round(bark, 0, 0, 32, 32, 3);
    for (const y of [1, 16]) {
      round(y === 1 ? 0xdf955d : 0xcf8050, 1, y, 30, 14, 2);
      round(light, 2, y + 1, 28, 2, 1);
      round(wood, 3, y + 11, 25, 1.5, 0.75);
      const knot = y === 1 ? 20 : 6;
      oval(wood, knot, y + 4, 8, 6);
      oval(light, knot + 1, y + 5, 6, 3);
      oval(bark, knot + 2, y + 6, 4, 2);
      round(wood, y === 1 ? 5 : 16, y + 6, 10, 1.5, 0.75);
      for (const x of [2, 28]) oval(shade, x, y + 5, 2, 2);
    }
  });

  make('pipe', 64, 64, () => {
    round(shade, 0, 0, 64, 64, 5);
    round(bark, 1, 0, 62, 62, 4);
    for (const [x, w, color] of [[3, 11, wood], [15, 13, 0xcf8452], [30, 7, wood], [39, 12, 0xab6045], [53, 8, 0x94513d]]) {
      round(color, x, 0, w, 61, 3);
      round(light, x + 1, 4, 2, 19 + x % 9, 1, 0.56);
      round(bark, x + w - 3, 31 + x % 7, 2, 20, 1, 0.65);
    }
    oval(bark, 13, 24, 16, 21);
    oval(light, 15, 25, 12, 17);
    oval(wood, 17, 26, 9, 13);
    oval(bark, 19, 28, 5, 9);
    oval(shade, 20, 30, 4, 6);
    for (const [x, y] of [[2, 53], [9, 56], [49, 48], [43, 55]]) sprig(x, y);
  });

  // Layered cut wood and a shadowed hollow make the opening visible from above.
  for (const [key, width] of [['pipe_top', 80], ['decoration_pipe', 48]] as const) {
    make(key, width, 24, () => {
      round(shade, 0, 1, width, 23, 8);
      round(wood, 1, 2, width - 2, 20, 7);
      round(bark, 2, 1, width - 4, 18, 8);
      round(light, 3, 0, width - 6, 17, 8);
      round(cream, 5, 1, width - 10, 14, 7);
      round(wood, 7, 2, width - 14, 12, 6);
      round(shade, 9, 3, width - 18, 11, 5);
      round(0x352438, 11, 3, width - 22, 7, 3);
      for (let x = 14; x < width - 12; x += 8) round(bark, x, 18, 2, 5, 1);
      sprig(2, 14);
      sprig(width - 13, 16);
    });
  }

  make('spring', 32, 20, () => {
    round(jade, 14, 7, 4, 13, 2);
    oval(jade, 3, 12, 13, 7);
    oval(mint, 4, 12, 11, 4);
    oval(jade, 16, 12, 13, 7);
    oval(mint, 17, 12, 11, 4);
    for (const [x, y] of [[0, 2], [22, 2], [5, 4], [17, 4], [11, 5]]) {
      oval(0xad446f, x, y, 10, 9);
      oval(0xff84ac, x + 1, y + 1, 8, 6);
      oval(0xffced6, x + 2, y + 1, 6, 3);
    }
    oval(0xce7742, 7, 0, 18, 8);
    oval(straw, 8, 0, 16, 6);
    oval(cream, 11, 1, 8, 2);
  });

  const cottage = (base: number) => {
    round(shade, 4, base - 29, 32, 29, 5);
    round(0xffcb88, 6, base - 28, 28, 26, 4);
    round(cream, 7, base - 25, 25, 20, 3);
    round(bark, 26, base - 43, 7, 19, 2);
    round(wood, 25, base - 44, 9, 4, 1);
    triangle(shade, 0, base - 22, 20, base - 49, 40, base - 22);
    triangle(0xbd4e53, 2, base - 23, 20, base - 47, 38, base - 23);
    triangle(0xf98361, 4, base - 25, 20, base - 46, 34, base - 25);
    for (let x = 0; x <= 32; x += 8) {
      oval(bark, x, base - 26, 8, 6);
      oval(0xe06352, x, base - 27, 8, 5);
    }
    oval(shade, 14, base - 39, 12, 12);
    oval(straw, 16, base - 37, 8, 8);
    round(cream, 19, base - 37, 2, 8, 1);
    round(cream, 16, base - 34, 8, 2, 1);
    round(bark, 13, base - 19, 14, 19, 6);
    round(jade, 15, base - 17, 10, 16, 5);
    oval(straw, 18, base - 15, 4, 4);
    oval(cream, 21, base - 8, 3, 3);
    for (const x of [0, 29]) {
      sprig(x, base - 7);
      oval(0xf47380, x + 1, base - 9, 5, 5);
      oval(straw, x + 2, base - 8, 3, 3);
    }
  };
  make('flag', 40, 50, () => cottage(50));
  make('goal', 40, 64, () => cottage(64));

  make('rest_lantern', 40, 50, () => {
    round(bark, 17, 20, 6, 30, 3);
    round(light, 18, 31, 2, 16, 1);
    round(jade, 7, 12, 26, 21, 5);
    round(straw, 10, 14, 20, 16, 4);
    oval(cream, 13, 15, 14, 13);
    triangle(jade, 3, 14, 20, 1, 37, 14);
    triangle(mint, 8, 12, 20, 3, 30, 12);
    sprig(9, 41);
    sprig(20, 39);
  });

  make('grove_key', 32, 36, () => {
    round(bark, 12, 12, 8, 24, 3);
    round(bark, 14, 27, 13, 8, 2);
    round(straw, 14, 13, 4, 21, 2);
    round(straw, 15, 29, 10, 4, 1);
    oval(bark, 5, 0, 22, 21);
    oval(straw, 7, 1, 18, 18);
    oval(cream, 9, 2, 11, 6);
    oval(wood, 11, 5, 10, 10);
    oval(shade, 12, 6, 8, 8);
    sprig(18, 13);
  });
}
