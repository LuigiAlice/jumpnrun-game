import type Phaser from 'phaser';
import type { MomentArt } from './GardenMomentData';

type Palette = readonly [number, number, number];

/** Draw small shaded storybook objects at a local origin on the ground. */
export function drawGardenArt(g: Phaser.GameObjects.Graphics, art: MomentArt, x: number, y: number,
  palette: Palette, clock: number, reaction = 0, scale = 1): void {
  const [base, light, accent] = palette;
  const dark = 0x40344c, white = 0xfff4db;
  const wobble = Math.sin(clock / 240) * (1 + reaction * 3);
  const c = (cx: number, cy: number, r: number, color = base) => {
    g.fillStyle(dark, 0.9).fillCircle(cx, cy, r + 1.5);
    g.fillStyle(color, 1).fillCircle(cx, cy, r);
    if (r > 7) g.fillStyle(white, 0.38).fillEllipse(cx - r * .28, cy - r * .42, r * .8, r * .32);
  };
  const oval = (cx: number, cy: number, w: number, h: number, color = base) => {
    g.fillStyle(dark, .9).fillEllipse(cx, cy, w + 3, h + 3);
    g.fillStyle(color, 1).fillEllipse(cx, cy, w, h);
    g.fillStyle(white, .32).fillEllipse(cx - w * .17, cy - h * .25, w * .46, h * .22);
  };
  const box = (cx: number, cy: number, w: number, h: number, color = base, r = 5) => {
    g.fillStyle(dark, .9).fillRoundedRect(cx - w / 2 - 1.5, cy - h / 2 - 1.5, w + 3, h + 3, r + 1);
    g.fillStyle(color, 1).fillRoundedRect(cx - w / 2, cy - h / 2, w, h, r);
    g.fillStyle(white, .3).fillRoundedRect(cx - w / 2 + 3, cy - h / 2 + 2, Math.max(2, w - 6), 3, 2);
  };
  const line = (ax: number, ay: number, bx: number, by: number, color = dark, width = 3) =>
    g.lineStyle(width, color, 1).lineBetween(ax, ay, bx, by);
  const tri = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number, color = base) => {
    g.fillStyle(color, 1).fillTriangle(ax, ay, bx, by, cx, cy);
    g.lineStyle(2, dark, .9).strokeTriangle(ax, ay, bx, by, cx, cy);
  };
  const eyes = (cx: number, cy: number, gap = 6) => {
    for (const dx of [-gap, gap]) {
      g.fillStyle(white, 1).fillEllipse(cx + dx, cy, 7, 9);
      g.fillStyle(dark, 1).fillCircle(cx + dx + 1, cy + 1, 2.4);
    }
  };
  const ring = (cx: number, cy: number, r: number, color = light) => {
    g.lineStyle(5, dark, .9).strokeCircle(cx, cy, r);
    g.lineStyle(3, color, 1).strokeCircle(cx, cy, r);
  };
  const star = (cx: number, cy: number, r: number, color = light) => {
    tri(cx, cy - r, cx - r * .75, cy + r * .5, cx + r * .75, cy + r * .5, color);
    tri(cx - r, cy - r * .2, cx + r, cy - r * .2, cx, cy + r, color);
  };
  const wheels = () => { c(-19, -7, 8, accent); c(19, -7, 8, accent); };
  const roof = () => { tri(-32, -40, 0, -68, 32, -40, accent); };
  g.save().translateCanvas(x, y).scaleCanvas(scale, scale);
  g.fillStyle(dark, .16).fillEllipse(0, -1, 64, 10);
  g.translateCanvas(0, wobble);
  switch (art) {
    case 'flower':
      line(0, -3, 0, -37, base, 5); oval(-10, -14, 19, 9); oval(10, -20, 19, 9);
      for (let i = 0; i < 7; i++) {
        const a = i * Math.PI * 2 / 7;
        oval(Math.cos(a) * 17, -40 + Math.sin(a) * 17, 15, 15, accent);
      }
      c(0, -40, 10, light); break;
    case 'fruit': case 'acorn':
      if (art === 'fruit') {
        c(-8, -24, 15, accent); c(8, -24, 15, accent); c(0, -18, 14, accent);
        line(0, -37, 3, -48); oval(11, -45, 17, 7, base);
      } else {
        oval(0, -19, 30, 34, accent); box(0, -34, 36, 12, base, 7); line(0, -40, 4, -48);
      } break;
    case 'wood': case 'earth': case 'cliff':
      if (art === 'wood') {
        box(0, -20, 50, 37); oval(20, -20, 17, 37, light);
        ring(20, -20, 6, accent); line(-20, -28, 4, -28, accent, 2);
      } else {
        tri(-34, -2, -15, -37, 2, -23); tri(-8, -2, 12, -48, 34, -2, accent);
        oval(0, -5, 58, 12, base);
      } break;
    case 'bird': case 'goose': case 'eagle':
      oval(0, -22, 46, 26, base); oval(-10, -22, 24, 14, accent);
      c(16, -35, 12, light); tri(26, -36, 38, -31, 26, -29, accent);
      g.fillStyle(dark, 1).fillCircle(19, -38, 2.5);
      if (art === 'eagle') tri(-5, -24, -42, -52 - reaction * 14, -20, -12, accent);
      break;
    case 'plant': case 'tree': case 'fern':
      box(0, -17, 11, 33, accent);
      if (art === 'fern') {
        line(0, -17, 0, -60, base, 4);
        for (let i = 0; i < 4; i++) { oval(-9 + i, -23 - i * 8, 18 - i * 2, 8); oval(9 - i, -27 - i * 8, 18 - i * 2, 8); }
      } else {
        c(-17, -36, 14); c(15, -37, 15); c(0, -47, 17);
        if (art === 'plant') { c(-11, -34, 4, light); c(12, -40, 4, accent); }
      } break;
    case 'wind': case 'wheel': case 'clock': case 'sun': case 'planet': case 'drum': {
      box(0, -12, 9, 24, accent);
      c(0, -33, 22, base); ring(0, -33, 17, light);
      const n = art === 'clock' || art === 'sun' ? 12 : art === 'planet' ? 3 : 6;
      for (let i = 0; i < n; i++) {
        const a = i * Math.PI * 2 / n + reaction * 2;
        line(Math.cos(a) * 6, -33 + Math.sin(a) * 6, Math.cos(a) * 16, -33 + Math.sin(a) * 16, accent, 2);
      }
      c(0, -33, 5, light);
      if (art === 'clock') { line(0, -33, 0, -46); line(0, -33, 10, -30); }
      break;
    }
    case 'temple': case 'tower': case 'chimney': case 'ruin': case 'castle': case 'station':
      box(0, -22, 49, 42, base); roof();
      box(0, -12, 13, 23, accent, 6);
      for (const dx of [-16, 16]) box(dx, -29, 8, 12, light, 4);
      if (art === 'castle') { box(-28, -24, 12, 43, accent); box(28, -24, 12, 43, accent); }
      break;
    case 'spring': case 'wave': case 'geyser': case 'lava':
      oval(0, -7, 58, 13, base);
      for (let i = 0; i < 3; i++) {
        const dx = (i - 1) * 15, h = 16 + (i === 1 ? 17 : 0) * (1 + reaction * .5);
        oval(dx, -9 - h / 2, 9, h, i === 1 ? light : accent);
      } break;
    case 'shell': case 'crystal': case 'ice': case 'egg':
      if (art === 'egg') { oval(0, -24, 29, 43, light); line(-11, -26, 0, -20, accent, 2); line(0, -20, 10, -29, accent, 2); }
      else if (art === 'shell') {
        oval(0, -20, 48, 34, base);
        for (let i = -2; i <= 2; i++) line(0, -5, i * 8, -34 + Math.abs(i) * 3, light, 2);
        c(0, -13, 6, accent);
      } else {
        tri(-18, -2, -25, -34, -8, -52, base); tri(-8, -52, 4, -37, -2, -3, light);
        tri(-1, -3, 9, -42, 24, -27, accent);
      } break;
    case 'fish': case 'octopus': case 'crab': case 'beetle': case 'squirrel':
      oval(0, -23, 36, 28, base);
      if (art === 'fish' || art === 'squirrel') tri(-15, -23, -32, -35, -30, -11, accent);
      else for (let i = -1; i <= 1; i++) { line(i * 9, -16, i * 15 - 5, -5, accent); }
      eyes(5, -26, 5); break;
    case 'bubble': case 'cloud': case 'ghost':
      if (art === 'bubble') { ring(-10, -18, 11, light); ring(9, -35, 15, accent); ring(22, -9, 5, light); }
      else if (art === 'cloud') { c(-18, -22, 11); c(0, -29, 17); c(18, -22, 12); oval(0, -15, 55, 17, base); }
      else { c(0, -29, 19, light); box(0, -16, 35, 20, light, 9); eyes(0, -30, 6); }
      break;
    case 'rainbow': case 'arch': case 'time': case 'bridge': case 'gate': case 'window':
      for (let i = 0; i < 3; i++) {
        g.lineStyle(6 - i, [base, accent, light][i], 1).beginPath()
          .arc(0, -8, 29 - i * 6, Math.PI, Math.PI * 2).strokePath();
      }
      box(-27, -6, 10, 12, base); box(27, -6, 10, 12, base);
      if (art === 'gate' || art === 'window') { line(0, -8, 0, -30, light); }
      break;
    case 'kite': case 'comet': case 'antenna': case 'crane': case 'lever':
      line(-16, -2, 4, -42, accent, 4);
      if (art === 'kite' || art === 'comet') {
        tri(4, -58, -13, -39, 20, -39, accent); tri(-13, -39, 20, -39, 4, -25, light);
      } else {
        c(4, -42, 9, light); line(4, -42, 24, -53, base, 4); c(24, -53, 5, accent);
      } break;
    case 'organ': case 'music': case 'choir':
      box(0, -10, 52, 17, accent);
      for (let i = 0; i < 4; i++) {
        const h = 16 + ((i + 1) % 4) * 6;
        box(-18 + i * 12, -15 - h / 2, 9, h, i % 2 ? light : base, 3);
      } break;
    case 'bee': case 'ant': case 'ufo':
      oval(0, -23, 34, 22, accent);
      if (art === 'ufo') { oval(0, -15, 54, 13, base); c(0, -29, 12, light); }
      else { oval(-9, -36, 17, 10, light); oval(8, -36, 17, 10, light); eyes(10, -24, 4); }
      break;
    case 'cart': case 'boat': case 'toy': case 'robot':
      box(0, -22, 48, 27, base, 7); wheels();
      if (art === 'boat') { line(0, -35, 0, -61); tri(2, -60, 2, -36, 25, -36, light); }
      else { box(-4, -39, 25, 12, accent); if (art === 'robot') eyes(0, -23, 6); }
      break;
    case 'bread': oval(0, -18, 52, 28, accent);
      for (const dx of [-14, 0, 14]) line(dx - 3, -28, dx + 3, -18, light, 3);
      break;
    case 'light': case 'lantern':
      line(0, -2, 0, -50); box(0, -30, 27, 30, base, 6); box(0, -30, 17, 19, light, 4);
      tri(-19, -44, 0, -55, 19, -44, accent); break;
    case 'piston': box(0, -12, 50, 20, base); box(0, -35, 14, 27, light); box(0, -49, 40, 10, accent); break;
    case 'dragon': case 'snowman':
      c(0, -16, 17, base); c(0, -39, 13, light); eyes(0, -40, 5);
      if (art === 'dragon') { tri(-14, -25, -35, -43, -27, -15, accent); tri(9, -49, 13, -58, 17, -45, accent); }
      else { box(0, -52, 27, 7, accent, 2); box(0, -57, 16, 8, accent, 2); }
      break;
    case 'mirror': case 'shield':
      box(0, -25, 35, 48, base, 12); box(0, -27, 25, 34, light, 9);
      line(-9, -19, 8, -36, accent, 3); break;
    case 'bone': case 'statue': case 'crown':
      if (art === 'crown') { box(0, -12, 43, 13, accent); tri(-22, -18, -18, -41, 0, -18, light); tri(-10, -18, 0, -49, 13, -18, light); tri(6, -18, 20, -41, 22, -18, light); }
      else { box(0, -16, 24, 29, base); c(0, -36, 13, light); eyes(0, -37, 5); }
      break;
    default: { const never: never = art; void never; star(0, -27, 22); }
  }
  g.restore();
}
