import type Phaser from 'phaser';
import type { STORYBOOK_SCENERY } from './storybookScenery';

type Theme = keyof typeof STORYBOOK_SCENERY;
type Graphics = Phaser.GameObjects.Graphics;
type Point = { x: number; y: number };

const WIDTH = 1200;
const TAU = Math.PI * 2;

function oval(g: Graphics, x: number, y: number, w: number, h: number, color: number, alpha: number) {
  g.fillStyle(color, alpha);
  g.fillEllipse(x, y, w, h);
}

function polygon(g: Graphics, points: Point[], color: number, alpha: number) {
  g.fillStyle(color, alpha);
  g.fillPoints(points, true);
}

function line(g: Graphics, points: Point[], color: number, width: number, alpha: number) {
  g.lineStyle(width, color, alpha);
  for (let i = 1; i < points.length; i++) {
    g.lineBetween(points[i - 1].x, points[i - 1].y, points[i].x, points[i].y);
  }
}

/** Copy only the parts that can cross a repeat boundary. */
function repeat(x: number, reach: number, draw: (at: number) => void) {
  const local = ((x % WIDTH) + WIDTH) % WIDTH;
  for (const at of [local - WIDTH, local, local + WIDTH]) {
    if (at + reach >= 0 && at - reach <= WIDTH) draw(at);
  }
}

function arcPoints(x: number, y: number, rx: number, ry: number, from: number, to: number, tilt = 0): Point[] {
  const points: Point[] = [];
  const c = Math.cos(tilt), s = Math.sin(tilt);
  const steps = Math.max(8, Math.ceil(Math.abs(to - from) * 7));
  for (let i = 0; i <= steps; i++) {
    const a = from + (to - from) * i / steps;
    const dx = rx * Math.cos(a), dy = ry * Math.sin(a);
    points.push({ x: x + dx * c - dy * s, y: y + dx * s + dy * c });
  }
  return points;
}

function curve(g: Graphics, a: Point, b: Point, c: Point, color: number, width: number, alpha: number) {
  const points: Point[] = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12, u = 1 - t;
    points.push({ x: u * u * a.x + 2 * u * t * b.x + t * t * c.x,
      y: u * u * a.y + 2 * u * t * b.y + t * t * c.y });
  }
  line(g, points, color, width, alpha);
}

function halo(g: Graphics, x: number, y: number, radius: number, color: number, alpha: number) {
  for (let i = 7; i >= 1; i--) {
    const d = radius * (1 + i * 0.22) * 2;
    oval(g, x, y, d, d, color, alpha / 7);
  }
}

function sun(g: Graphics, x: number, y: number, radius: number, color: number, light: number, strength = 1) {
  halo(g, x, y, radius, color, 0.4 * strength);
  oval(g, x, y, radius * 2, radius * 2, color, 0.84 * strength);
  oval(g, x - radius * 0.23, y - radius * 0.28, radius * 1.35, radius * 1.15, light, 0.5 * strength);
  oval(g, x - radius * 0.35, y - radius * 0.4, radius * 0.48, radius * 0.24, 0xffffff, 0.28 * strength);
}

function cloud(g: Graphics, x: number, y: number, scale: number, color = 0xfff6e5) {
  oval(g, x, y + 8 * scale, 120 * scale, 29 * scale, 0xb5c9db, 0.28);
  oval(g, x - 34 * scale, y, 52 * scale, 30 * scale, color, 0.48);
  oval(g, x, y - 10 * scale, 72 * scale, 53 * scale, color, 0.57);
  oval(g, x + 37 * scale, y, 53 * scale, 32 * scale, color, 0.48);
  oval(g, x - 6 * scale, y - 21 * scale, 37 * scale, 13 * scale, 0xffffff, 0.32);
}

function glint(g: Graphics, x: number, y: number, radius: number, color: number, alpha: number) {
  polygon(g, [
    { x, y: y - radius }, { x: x + radius * 0.28, y: y - radius * 0.28 },
    { x: x + radius, y }, { x: x + radius * 0.28, y: y + radius * 0.28 },
    { x, y: y + radius }, { x: x - radius * 0.28, y: y + radius * 0.28 },
    { x: x - radius, y }, { x: x - radius * 0.28, y: y - radius * 0.28 },
  ], color, alpha);
}

function bird(g: Graphics, x: number, y: number, size: number, color: number) {
  curve(g, { x: x - size, y: y - size * 0.3 }, { x: x - size * 0.4, y: y - size * 0.46 }, { x, y }, color, 2, 0.52);
  curve(g, { x, y }, { x: x + size * 0.38, y: y - size * 0.54 }, { x: x + size, y: y - size * 0.4 }, color, 2, 0.52);
}

function wisp(g: Graphics, x: number, y: number, width: number, color: number, alpha: number) {
  curve(g, { x: x - width / 2, y }, { x, y: y - 13 }, { x: x + width / 2, y: y - 3 }, color, 3, alpha);
  curve(g, { x: x - width * 0.25, y: y + 7 }, { x: x + width * 0.08, y: y + 1 },
    { x: x + width * 0.39, y: y + 4 }, color, 1.5, alpha * 0.7);
}

function moon(g: Graphics, x: number, y: number, radius: number, color: number) {
  halo(g, x, y, radius, color, 0.27);
  const points = arcPoints(x, y, radius, radius, -Math.PI * 0.32, -Math.PI * 1.68);
  const first = points[0], last = points[points.length - 1];
  for (let i = 1; i <= 18; i++) {
    const t = i / 18, u = 1 - t;
    points.push({ x: u * u * last.x + 2 * u * t * (x - radius * 0.4) + t * t * first.x,
      y: u * u * last.y + 2 * u * t * y + t * t * first.y });
  }
  polygon(g, points, color, 0.84);
  oval(g, x - radius * 0.65, y - radius * 0.38, radius * 0.19, radius * 0.24, 0xfff8ec, 0.42);
}

function stars(g: Graphics, count: number, color: number, seed: number, bottom = 350) {
  // Integer arithmetic keeps the constellation unchanged on every texture generation.
  let state = seed >>> 0;
  const next = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
  for (let i = 0; i < count; i++) {
    const x = 20 + next() * 1160, y = 24 + next() * (bottom - 24);
    const r = 1.5 + next() * 3.5, alpha = 0.28 + next() * 0.4;
    if (i % 5 === 0) glint(g, x, y, r * 1.7, color, alpha);
    else oval(g, x, y, r, r, color, alpha);
  }
}

function aurora(g: Graphics, color: number, base: number, amplitude: number, phase: number) {
  const top: Point[] = [], bottom: Point[] = [], edge: Point[] = [];
  // The integer number of waves makes the position and tangent match at both edges.
  for (let x = -12; x <= WIDTH + 12; x += 12) {
    const y = base + amplitude * Math.sin(x / WIDTH * TAU * 2 + phase) +
      9 * Math.sin(x / WIDTH * TAU * 4 + phase);
    top.push({ x, y });
    edge.push({ x, y: y + 8 });
    bottom.push({ x, y: y + 32 + 10 * Math.cos(x / WIDTH * TAU * 2 + phase) });
  }
  polygon(g, [...top, ...bottom.reverse()], color, 0.22);
  line(g, edge, color, 2.5, 0.35);
}

function planet(g: Graphics, x: number, y: number) {
  const tilt = -0.24;
  halo(g, x, y, 57, 0xe9bdda, 0.3);
  line(g, arcPoints(x, y, 96, 22, 0, TAU, tilt), 0xd8c4ed, 5, 0.64);
  oval(g, x, y, 104, 104, 0xb695c6, 0.95);
  oval(g, x - 9, y - 11, 84, 76, 0xe1b4d7, 0.68);
  curve(g, { x: x - 42, y: y - 7 }, { x, y: y + 12 }, { x: x + 44, y: y - 8 }, 0xf0c7dd, 4, 0.56);
  curve(g, { x: x - 38, y: y + 18 }, { x, y: y + 31 }, { x: x + 39, y: y + 16 }, 0x997bb6, 3, 0.45);
  line(g, arcPoints(x, y, 96, 22, 0, Math.PI, tilt), 0xf0d4ef, 5, 0.8);
  line(g, arcPoints(x, y, 105, 26, 0.08, Math.PI - 0.08, tilt), 0xe2c8e8, 2, 0.55);
}

function gear(g: Graphics, x: number, y: number) {
  halo(g, x, y, 55, 0xf3cb9c, 0.25);
  for (let i = 0; i < 12; i++) {
    const a = i * TAU / 12, dx = Math.cos(a), dy = Math.sin(a);
    oval(g, x + dx * 51, y + dy * 51, 15, 15, 0xc3aa95, 0.64);
  }
  oval(g, x, y, 96, 96, 0xc7ad99, 0.78);
  oval(g, x, y, 75, 75, 0xf0cfaa, 0.85);
  oval(g, x, y, 50, 50, 0xe6b984, 0.82);
  oval(g, x - 6, y - 7, 28, 20, 0xffe6bc, 0.48);
}

/**
 * Decorative sky details for the 1200 × 800 repeating background layer.
 * Draw the sky gradient first, then these transparent shapes.
 */
export function drawStorybookSkyDetails(g: Graphics, theme: Theme): void {
  switch (theme) {
    case 'grasslands':
      sun(g, 884, 122, 42, 0xffe7a5, 0xfff7ce);
      for (const [x, y, s] of [[108, 157, 1.02], [493, 91, 0.7], [1090, 237, 0.8]]) {
        repeat(x, 100, at => cloud(g, at, y, s));
      }
      repeat(325, 60, x => { bird(g, x, 139, 14, 0x6d8ca0); bird(g, x + 29, 128, 10, 0x6d8ca0); });
      break;
    case 'desert':
      sun(g, 252, 147, 48, 0xffd18e, 0xffedb5);
      for (const [x, y, w] of [[616, 114, 216], [1002, 198, 250], [48, 252, 170]]) {
        repeat(x, w / 2 + 5, at => wisp(g, at, y, w, 0xffe1b5, 0.62));
      }
      repeat(632, 90, x => {
        line(g, arcPoints(x + 54, 105, 22, 11, Math.PI * 0.2, Math.PI * 1.65), 0xffe5bb, 2, 0.48);
        for (let i = 0; i < 7; i++) oval(g, x - 53 + i * 13, 135 + (i % 3) * 4, 3, 2, 0xffe2b1, 0.55);
      });
      break;
    case 'water':
      // Translucent shafts start above the frame and widen as they descend.
      for (const [x, width, drift] of [[24, 58, 105], [280, 100, 145], [654, 74, 120], [1000, 96, 165]]) {
        repeat(x, width + drift, at => {
          polygon(g, [{ x: at, y: -4 }, { x: at + width * 0.5, y: -4 },
            { x: at + drift + width, y: 465 }, { x: at + drift, y: 465 }], 0xc4f6e7, 0.085);
          polygon(g, [{ x: at + 8, y: -4 }, { x: at + width * 0.2, y: -4 },
            { x: at + drift + width * 0.4, y: 425 }, { x: at + drift + 15, y: 425 }], 0xd8faec, 0.055);
        });
      }
      for (const [x, y] of [[110, 150], [438, 225], [766, 115], [1065, 245]]) {
        repeat(x, 28, at => {
          for (let i = 0; i < 4; i++) {
            const bx = at + Math.sin(i * 2) * 11, by = y - i * 22, r = 3 + i * 1.6;
            g.lineStyle(1.5, 0xd6f6eb, 0.55);
            g.strokeEllipse(bx, by, r * 2, r * 2);
            oval(g, bx - r * 0.4, by - r * 0.4, r * 0.65, r * 0.46, 0xe6fff2, 0.62);
          }
        });
      }
      break;
    case 'ice':
      aurora(g, 0x94f0d7, 90, 29, 0.2);
      aurora(g, 0xe0b5ed, 135, 25, 1.3);
      aurora(g, 0xb4e9f4, 176, 21, 2.3);
      stars(g, 33, 0xf3faff, 2491, 290);
      break;
    case 'sky':
      sun(g, 250, 102, 34, 0xffe3ae, 0xfff6df, 0.82);
      for (const [x, y, s] of [[88, 207, 1.12], [438, 138, 0.82], [805, 208, 1.1], [1117, 84, 0.68]]) {
        repeat(x, 105, at => cloud(g, at, y, s));
      }
      repeat(642, 27, x => { glint(g, x, 88, 10, 0xffedc4, 0.8); glint(g, x + 21, 102, 5, 0xffe7cf, 0.6); });
      break;
    case 'forest':
      sun(g, 743, 104, 30, 0xffe6ac, 0xfff3ca, 0.7);
      for (const [x, y, w] of [[144, 172, 210], [479, 82, 152], [1046, 190, 220]]) {
        repeat(x, w / 2 + 10, at => wisp(g, at, y, w, 0xe1f0ce, 0.52));
      }
      for (let i = 0; i < 11; i++) {
        const x = 48 + i * 109, y = 100 + (i * 43) % 147;
        repeat(x, 12, at => {
          oval(g, at, y, 8, 3, 0xe6eac0, 0.66);
          oval(g, at + 3, y - 2, 4, 2, 0xfff2c8, 0.48);
        });
      }
      break;
    case 'village':
      sun(g, 925, 126, 35, 0xffdf9e, 0xfff0cc, 0.85);
      for (const [x, y, s] of [[139, 157, 0.82], [524, 105, 0.8], [1127, 222, 0.74]]) {
        repeat(x, 85, at => cloud(g, at, y, s));
      }
      repeat(365, 65, x => { bird(g, x, 185, 13, 0x748e9e); bird(g, x + 26, 172, 9, 0x748e9e); });
      break;
    case 'beach':
      sun(g, 960, 174, 42, 0xffd69a, 0xffefc6, 0.93);
      for (const [x, y, w] of [[188, 198, 170], [550, 108, 194], [1104, 248, 170]]) {
        repeat(x, w / 2 + 5, at => wisp(g, at, y, w, 0xf3f3de, 0.54));
      }
      repeat(365, 82, x => {
        bird(g, x, 124, 19, 0x6a8f9c); bird(g, x + 42, 142, 13, 0x6a8f9c);
        bird(g, x - 30, 157, 10, 0x6a8f9c);
      });
      break;
    case 'factory':
      gear(g, 893, 133);
      for (const [x, y] of [[129, 154], [399, 206], [594, 96], [1111, 190]]) {
        repeat(x, 90, at => {
          wisp(g, at, y, 140, 0xd4e1e4, 0.5);
          oval(g, at - 25, y - 18, 30, 9, 0xc6d4da, 0.38);
        });
      }
      break;
    case 'volcano':
      sun(g, 834, 148, 40, 0xffb080, 0xffcf9a, 0.83);
      for (const [x, y, w] of [[192, 154, 224], [495, 208, 160], [1100, 102, 190]]) {
        repeat(x, w / 2 + 5, at => wisp(g, at, y, w, 0xe9b1a5, 0.5));
      }
      for (let i = 0; i < 28; i++) {
        const x = 26 + (i * 167) % 1150, y = 38 + (i * 71) % 267;
        repeat(x, 5, at => oval(g, at, y, 2 + i % 3, 3 + i % 4, 0xffbe83, 0.54));
      }
      break;
    case 'haunted':
      moon(g, 892, 115, 43, 0xe8d8e6);
      stars(g, 23, 0xe5d1ef, 8273, 310);
      for (const [x, y, w] of [[162, 202, 230], [506, 146, 200], [1086, 234, 210]]) {
        repeat(x, w / 2 + 5, at => wisp(g, at, y, w, 0xc8b5dc, 0.38));
      }
      break;
    case 'ruins':
      sun(g, 325, 127, 37, 0xf0d09a, 0xffe8b6, 0.86);
      g.lineStyle(2, 0xf1dfb6, 0.48);
      g.strokeEllipse(325, 127, 108, 108);
      for (let i = 0; i < 8; i++) {
        const a = i * TAU / 8;
        repeat(325, 70, x => line(g, [{ x: x + Math.cos(a) * 55, y: 127 + Math.sin(a) * 55 },
          { x: x + Math.cos(a) * 64, y: 127 + Math.sin(a) * 64 }], 0xf1dfb6, 2, 0.55));
      }
      for (const [x, y] of [[649, 180], [1018, 117], [77, 228]]) {
        repeat(x, 85, at => wisp(g, at, y, 155, 0xf1e3c9, 0.48));
      }
      break;
    case 'canyon':
      sun(g, 967, 150, 45, 0xf5c299, 0xffdfb5, 0.9);
      for (const [x, y, w] of [[175, 130, 205], [513, 195, 260], [1081, 246, 190]]) {
        repeat(x, w / 2 + 5, at => wisp(g, at, y, w, 0xf4ddc9, 0.56));
      }
      repeat(590, 45, x => { bird(g, x, 116, 10, 0x997e83); bird(g, x + 24, 130, 8, 0x997e83); });
      break;
    case 'space':
      stars(g, 58, 0xf7dfec, 4597, 367);
      repeat(890, 115, at => planet(g, at, 145));
      repeat(267, 100, x => {
        const points = [{ x: x - 76, y: 131 }, { x: x - 29, y: 83 }, { x: x + 16, y: 110 },
          { x: x + 52, y: 65 }, { x: x + 83, y: 86 }];
        line(g, points, 0xd0b7e5, 1.5, 0.45);
        for (const p of points) glint(g, p.x, p.y, 5, 0xf3d9ec, 0.8);
      });
      break;
    case 'castle':
      halo(g, 885, 125, 44, 0xf1d1d6, 0.3);
      oval(g, 885, 125, 75, 75, 0xe8cbdc, 0.82);
      g.lineStyle(2, 0xf2d9d8, 0.6);
      g.strokeEllipse(885, 125, 95, 95);
      for (const [x, y] of [[120, 119], [447, 194], [661, 93], [1115, 220]]) {
        repeat(x, 25, at => {
          glint(g, at, y, 10, 0xf0d4b8, 0.73);
          glint(g, at + 19, y + 13, 4, 0xf4dce6, 0.54);
        });
      }
      break;
  }
}
