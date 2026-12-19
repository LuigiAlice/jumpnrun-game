import { STORYBOOK as P, type storybookPainter } from './storybookPrimitives';

type Painter = ReturnType<typeof storybookPainter>;

// The flying snail keeps the same amber spiral when it folds its wings or rolls up.
export function spiral(p: Painter, x: number, y: number, size: number) {
  p.blob(0xffbb79, 0xcb6556, x, y, size, size);
  for (const [dx, dy, diameter, color] of [
    [0.2, 0.21, 0.64, 0xa34b61], [0.22, 0.32, 0.45, 0xffdd95], [0.38, 0.43, 0.23, 0xa34b61],
  ]) p.ellipse(color, x + dx * size, y + dy * size, size * diameter, size * diameter);
}

export function snail(p: Painter, phase: number, flying = false) {
  const flex = phase === 1 ? 1 : phase === 2 ? -1 : 0;
  const { ellipse, blob, round, eye, cheek, mouth } = p;
  if (flying) {
    const tip = 6 - flex * 4;
    blob(0xbde9ef, P.blue, 0, tip, 12, 16);
    blob(0xe4faf5, P.blue, 8, tip - 2, 10, 17);
    ellipse(P.cream, 4, tip + 4, 3, 8);
  }
  blob(0xa6e5cb, 0x5ca699, 1 + flex, 24, 30 - flex, 10);
  blob(0xa6e5cb, 0x5ca699, 17, 11 + flex, 15, 20);
  for (const x of [19, 26]) {
    round(P.outline, x + 1, 6 + flex, 3, 10);
    eye(x - 1, 3 + flex, 7, 9);
  }
  mouth(23, 18 + flex);
  cheek(20, 15 + flex, 4);
  spiral(p, 1, 9 + flex, 20);
}

export function amethyst(p: Painter, x: number, y: number, w: number, h: number) {
  const { triangle, round } = p;
  round(P.outline, x, y, w, h, h / 2);
  round(0x765dba, x + 1, y + 1, w - 2, h - 2, h / 2);
  triangle(0xbd9afa, x + 2, y + h / 2, x + w / 2, y + 1, x + w - 2, y + h / 2);
  triangle(0x5b4694, x + 2, y + h / 2, x + w / 2, y + h - 1, x + w - 2, y + h / 2);
  triangle(0x92e8f4, x + 3, y + h / 2, x + w / 2, y + 1, x + w * .4, y + h * .75);
  triangle(P.cream, x + w * .35, y + h / 3, x + w / 2, y + 2, x + w * .45, y + h * .48);
}
