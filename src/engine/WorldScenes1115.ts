import type Phaser from 'phaser';
import type { LevelData } from '../data/levels';
import { CastleBloomAftermath, CastleShellBowling } from './CastleFinds';
import { resolveSceneRewards, type SceneRewardCallbacks } from './SceneRewards';
import { drawLateDiscovery, drawLateDiscoveryFind } from './LateDiscoveryIllustrations';

type Player = Phaser.Physics.Arcade.Sprite;
type Graphics = Phaser.GameObjects.Graphics;
export type SceneAction = 'land' | 'turn' | 'time' | 'pause' | 'jump' | 'orbit';

// Coordinates mark a broad, permanent floor, clear of the main route's hazards.
// The small unfolding ledge is always optional.
export type SceneEntry = readonly [id: number, x: number, floor: number, action: SceneAction, motif: string];
export const WORLD_SCENES_1115: readonly SceneEntry[] = [
  [61, 3040, 460, 'jump', 'clock'],
  [62, 780, 610, 'turn', 'mirror'],
  [63, 6860, 400, 'land', 'shoes'],
  [64, 6560, 640, 'jump', 'key'],
  [65, 780, 800, 'land', 'mask'],
  [66, 7280, 900, 'time', 'vault'],
  [67, 3480, 736, 'land', 'fossil'],
  [68, 2240, 500, 'orbit', 'sun'],
  [69, 4180, 736, 'time', 'drum'],
  [70, 2000, 1080, 'pause', 'bowl'],
  [71, 5040, 736, 'time', 'eye'],
  [72, 7380, 876, 'land', 'crack'],
  [73, 5260, 760, 'turn', 'flake'],
  [74, 1880, 460, 'jump', 'echo'],
  [75, 4220, 740, 'time', 'feather'],
  [76, 5300, 620, 'land', 'crystal'],
  [77, 5560, 600, 'orbit', 'wing'],
  [78, 6520, 780, 'time', 'rock'],
  [79, 5880, 540, 'jump', 'orbit'],
  [80, 3990, 680, 'land', 'stars'],
  [81, 5240, 660, 'jump', 'circuit'],
  [82, 4260, 280, 'orbit', 'dish'],
  [83, 5040, 540, 'turn', 'ufo'],
  [84, 2960, 1040, 'time', 'nova'],
  [85, 4040, 640, 'land', 'pennant'],
  [86, 1900, 1080, 'pause', 'chain'],
  [87, 1280, 920, 'turn', 'window'],
  [88, 6140, 660, 'orbit', 'bell'],
  [89, 4560, 920, 'jump', 'banner'],
];

export interface SceneSample {
  x: number;
  top: number;
  bottom: number;
  vx: number;
  vy: number;
  grounded: boolean;
  delta: number;
  time: number;
}

export interface SceneProgress {
  step: number;
  age: number;
  held: number;
  airborne: boolean;
  grounded: boolean;
}

export const initialWorldSceneProgress = (): SceneProgress => ({
  step: 0, age: 0, held: 0, airborne: false, grounded: false,
});

export function worldSceneSteps(action: SceneAction): number {
  return action === 'land' || action === 'turn' ? 3 : 2;
}

/** The moving light used by the orbital encounters, in world coordinates. */
export function worldSceneLightX(x: number, time: number): number {
  return x + Math.sin(time / 440) * 55;
}

export interface WorldSceneMark {
  x: number;
  y: number;
  kind: 'floor' | 'air';
}

/** The same marks are used for input, drawing, and the level geometry audit. */
export function worldSceneMarks(entry: SceneEntry, time = 0): WorldSceneMark[] {
  const [, x, floor, action] = entry;
  const ground = (offset: number): WorldSceneMark => ({ x: x + offset, y: floor, kind: 'floor' });
  const air = (px: number, offset: number): WorldSceneMark => ({ x: px, y: floor - offset, kind: 'air' });
  switch (action) {
    case 'land': return [-85, 0, 85].map(ground);
    case 'turn': return [-75, 75, -75].map(ground);
    case 'time': return [-75, 75].map(ground);
    case 'pause': return [-55, 75].map(ground);
    case 'jump': return [air(x - 46, 85), air(x + 46, 105)];
    case 'orbit': return [air(worldSceneLightX(x, time), 90), air(x + 88, 78)];
  }
}

/** All transitions use game time and the player's actual grounded/jump state. */
export function advanceWorldScene(
  entry: SceneEntry, previous: SceneProgress, sample: SceneSample,
  marks = worldSceneMarks(entry, sample.time),
): SceneProgress {
  const [, x, floor, action] = entry;
  const dt = Math.max(0, sample.delta);
  const onFloor = sample.grounded && Math.abs(sample.bottom - floor) < 6;
  const near = (px: number) => onFloor && Math.abs(sample.x - px) < 23;
  const touches = (px: number, py: number) => !sample.grounded &&
    Math.abs(sample.x - px) < 22 && sample.top < py + 11 && sample.bottom > py - 11;
  let step = previous.step;
  let age = previous.age + dt;
  let held = previous.held;
  let airborne = previous.airborne || (!sample.grounded && sample.vy < -30);
  const landed = sample.grounded && !previous.grounded && airborne;
  if (sample.grounded) airborne = false;
  const advance = () => { step++; age = 0; held = 0; };

  if (step < worldSceneSteps(action)) {
    switch (action) {
      case 'land': {
        if (landed && near(marks[step].x)) advance();
        break;
      }
      case 'turn': {
        if (near(marks[step].x)) advance();
        break;
      }
      case 'time':
        if (step === 1 && age > 2300) { step = 0; age = 0; }
        if (step === 0 && near(marks[0].x)) advance();
        else if (step === 1 && near(marks[1].x)) advance();
        break;
      case 'pause':
        if (step === 0) {
          held = near(marks[0].x) && Math.abs(sample.vx) < 30 ? held + dt : 0;
          if (held >= 600) advance();
        } else if (near(marks[1].x)) advance();
        break;
      case 'jump':
        if (step === 0 && airborne && touches(marks[0].x, marks[0].y)) advance();
        else if (step === 1 && airborne && touches(marks[1].x, marks[1].y)) advance();
        break;
      case 'orbit':
        if (step === 0 && airborne && touches(marks[0].x, marks[0].y)) advance();
        else if (step === 1 && airborne && touches(marks[1].x, marks[1].y)) advance();
        break;
    }
  }
  return { step, age, held, airborne, grounded: sample.grounded };
}

const PALETTES = [
  [0x9c6a9c, 0xf1c5df, 0x64517e],
  [0xb78452, 0xffdc92, 0x765540],
  [0xb8674d, 0xffc48b, 0x704739],
  [0x528cc4, 0xb9edff, 0x4c567c],
  [0xb58a52, 0xffdf9a, 0x754a55],
] as const;

/** Small engraved symbols distinguish the encounter from ordinary terrain. */
export function drawWorldMotif(
  g: Graphics, motif: string, x: number, y: number, main: number, light: number, dark: number, open: number,
): void {
  const line = (ax: number, ay: number, bx: number, by: number, color = light, width = 2) =>
    g.lineStyle(width, color, 0.95).lineBetween(x + ax, y + ay, x + bx, y + by);
  const ring = (cx: number, cy: number, r: number, color = light) =>
    g.lineStyle(2, color, 0.95).strokeCircle(x + cx, y + cy, r);
  const dot = (cx: number, cy: number, r: number, color = light) =>
    g.fillStyle(color, 0.95).fillCircle(x + cx, y + cy, r);
  const triangle = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number, color = main) =>
    g.fillStyle(color, 0.95).fillTriangle(x + ax, y + ay, x + bx, y + by, x + cx, y + cy);
  const ellipse = (cx: number, cy: number, w: number, h: number, color = light) =>
    g.lineStyle(2, color, 0.95).strokeEllipse(x + cx, y + cy, w, h);
  const rect = (cx: number, cy: number, w: number, h: number, color = light) =>
    g.lineStyle(2, color, 0.95).strokeRoundedRect(x + cx, y + cy, w, h, 3);
  const radial = (count: number, radius: number, length: number, phase = 0) => {
    for (let i = 0; i < count; i++) {
      const a = i * Math.PI * 2 / count + phase;
      line(Math.cos(a) * radius, Math.sin(a) * radius,
        Math.cos(a) * (radius + length), Math.sin(a) * (radius + length));
    }
  };
  // A shallow carved rim sits behind the symbol.
  g.fillStyle(dark, 0.82).fillEllipse(x, y, 52, 48);
  g.lineStyle(2, main, 0.95).strokeEllipse(x, y, 52, 48);
  switch (motif) {
    case 'clock':
      ring(0, 0, 17); radial(8, 13, 3); line(0, 0, 0, -11); line(0, 0, 8, 4); dot(0, 0, 2);
      break;
    case 'mirror':
      ellipse(0, -2, 27, 35); ellipse(0, -2, 20, 28, main);
      line(-6, 3, 3, -9); line(-3, 7, 7, -5); line(0, 15, 0, 20);
      break;
    case 'shoes':
      ellipse(-8, -4, 10, 19); ellipse(8, 3, 10, 19);
      dot(-9, 8, 3); dot(8, 15, 3); line(-13, -8, -4, -10); line(3, -1, 13, -3);
      break;
    case 'key':
      ring(-8, -5, 8); line(-2, 1, 14, 14); line(6, 8, 11, 3); line(11, 12, 16, 7);
      break;
    case 'mask':
      triangle(-17, -10, 17, -10, 0, 15); ellipse(-7, -3, 7, 4, dark); ellipse(7, -3, 7, 4, dark);
      line(-5, 8, 5, 8, dark); line(-17, -10, -20, -17); line(17, -10, 20, -17);
      break;
    case 'vault':
      line(-17, 15, -17, -2); line(17, 15, 17, -2); line(-17, -2, -10, -13);
      line(-10, -13, 10, -13); line(10, -13, 17, -2); rect(-6, -3, 12, 15);
      break;
    case 'fossil':
      line(-18, 8, 15, -8); for (let i = 0; i < 4; i++) {
        const px = -11 + i * 7, py = 5 - i * 3;
        line(px, py, px - 3, py - 9); line(px, py, px + 3, py + 7);
      } ring(15, -9, 4);
      break;
    case 'sun':
      ring(0, 0, 9); radial(10, 13, 5, open * 0.12); dot(0, 0, 3);
      break;
    case 'drum':
      rect(-15, -10, 30, 21); ellipse(0, -10, 30, 8); ellipse(0, 10, 30, 8);
      for (let i = -10; i < 10; i += 10) { line(i, -6, i + 5, 7); line(i + 5, 7, i + 10, -6); }
      break;
    case 'bowl':
      ellipse(0, -4, 34, 10); line(-16, -2, -9, 11); line(-9, 11, 9, 11); line(9, 11, 16, -2);
      dot(0, -4, 3);
      break;
    case 'eye':
      ellipse(0, 0, 36, 16); ring(0, 0, 6); dot(0, 0, 2); line(-9, -12, 9, -12);
      break;
    case 'crack':
      line(-5, -17, 3, -6); line(3, -6, -4, 1); line(-4, 1, 6, 8); line(6, 8, 1, 17);
      line(3, -6, 13, -10); line(-4, 1, -14, 5);
      break;
    case 'flake':
      radial(6, 0, 17);
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3, cx = Math.cos(a) * 11, cy = Math.sin(a) * 11;
        line(cx, cy, cx + Math.cos(a + 2.2) * 5, cy + Math.sin(a + 2.2) * 5);
      }
      break;
    case 'echo':
      for (let i = 0; i < 3; i++) {
        const px = -12 + i * 8;
        line(px, -12 + i * 2, px + 6, 0); line(px + 6, 0, px, 12 - i * 2);
      }
      break;
    case 'feather':
      ellipse(0, -2, 17, 34, main); line(-9, 16, 8, -16);
      for (let i = 0; i < 4; i++) { const py = 9 - i * 6; line(-4 + i * 3, py, 5 + i * 2, py - 4); }
      break;
    case 'crystal':
      triangle(0, -18, -11, -6, 0, 15); triangle(0, -18, 11, -6, 0, 15, light);
      line(-11, -6, 11, -6, dark); line(0, -18, 0, 15, dark);
      break;
    case 'wing':
      triangle(-18, 3, 17, -15, 2, 13); line(-12, 5, 9, -6); line(-4, 9, 7, 1);
      break;
    case 'rock':
      triangle(-17, 10, -8, -15, 2, 12); triangle(-8, -15, 14, -8, 2, 12, light);
      triangle(14, -8, 18, 9, 2, 12); line(-8, -15, 2, 12, dark);
      break;
    case 'orbit':
      ring(0, 0, 8); ellipse(0, 0, 38, 15); dot(15, -5, 3);
      break;
    case 'stars':
      for (const [px, py, r] of [[-13, 5, 3], [0, -12, 4], [13, 4, 4], [0, 13, 3]]) {
        dot(px, py, r);
      }
      line(-13, 5, 0, -12); line(0, -12, 13, 4); line(13, 4, 0, 13);
      break;
    case 'circuit':
      line(-16, 12, -6, 12); line(-6, 12, -6, -9); line(-6, -9, 13, -9);
      ring(-16, 12, 3); ring(13, -9, 4); line(-6, 1, 8, 1); ring(11, 1, 3);
      break;
    case 'dish':
      line(-14, -10, 9, 10); line(-14, -10, -8, 4); line(-8, 4, 9, 10);
      line(0, 7, 0, 17); line(-8, 17, 8, 17); dot(1, -7, 3); line(1, -7, -4, 0);
      break;
    case 'ufo':
      ellipse(0, 4, 38, 12); ellipse(0, -3, 18, 14); dot(-10, 5, 2); dot(0, 7, 2); dot(10, 5, 2);
      break;
    case 'nova':
      ring(0, 0, 7); radial(8, 10, 7, open * 0.25); dot(0, 0, 3);
      break;
    case 'pennant':
      line(-11, 17, -11, -17); triangle(-9, -15, 17, -8, -9, 1);
      break;
    case 'chain':
      ellipse(-8, 5, 14, 19); ellipse(0, -1, 14, 19); ellipse(8, -7, 14, 19);
      break;
    case 'window':
      rect(-14, -5, 28, 20); line(-14, -5, -8, -15); line(-8, -15, 8, -15);
      line(8, -15, 14, -5); line(0, -15, 0, 15); line(-14, 2, 14, 2);
      break;
    case 'bell':
      triangle(0, -15, -12, 10, 12, 10); line(-16, 10, 16, 10); dot(0, 15, 3); ring(0, -16, 3);
      break;
    case 'banner':
      rect(-13, -16, 26, 24); triangle(-13, 8, 0, 16, 13, 8);
      triangle(0, -11, -7, 1, 7, 1, light);
      break;
  }
}

/** Local scenery follows the player's progress through the encounter. */
export function drawWorldResponse(
  g: Graphics, motif: string, x: number, floor: number, step: number, age: number,
  held: number, time: number, main: number, light: number, dark: number,
): void {
  const u = Math.min(1, step / 2);
  const pulse = step ? Math.max(0, 1 - age / 900) : 0;
  const wave = Math.sin(time / 270);
  const line = (ax: number, ay: number, bx: number, by: number, color = light, alpha = 0.6) =>
    g.lineStyle(2, color, alpha).lineBetween(x + ax, floor + ay, x + bx, floor + by);
  const arc = (cx: number, cy: number, rx: number, ry: number, start: number, end: number, alpha = 0.55) => {
    g.lineStyle(2, light, alpha).beginPath().moveTo(x + cx + Math.cos(start) * rx, floor + cy + Math.sin(start) * ry);
    for (let i = 1; i <= 12; i++) {
      const a = start + (end - start) * i / 12;
      const bx = cx + Math.cos(a) * rx, by = cy + Math.sin(a) * ry;
      g.lineTo(x + bx, floor + by);
    }
    g.strokePath();
  };
  const dot = (px: number, py: number, r: number, color = light, alpha = 0.7) =>
    g.fillStyle(color, alpha).fillCircle(x + px, floor + py, r);
  const tri = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number, color = main) =>
    g.fillStyle(color, 0.5).fillTriangle(x + ax, floor + ay, x + bx, floor + by, x + cx, floor + cy);

  switch (motif) {
    case 'clock': {
      arc(-68, -53, 19, 19, 0, Math.PI * 2);
      const a = -Math.PI / 2 + step * Math.PI / 2;
      line(-68, -53, -68 + Math.cos(a) * 15, -53 + Math.sin(a) * 15);
      break;
    }
    case 'mirror':
      for (const side of [-1, 1]) {
        arc(side * 67, -48, 15, 23, 0, Math.PI * 2);
        line(side * 67 - 5, -52, side * 67 + 5, -62 + step * 4);
      }
      break;
    case 'shoes':
      for (let i = 0; i < step; i++) {
        const px = -85 + i * 85;
        g.fillStyle(light, 0.5).fillEllipse(x + px - 7, floor - 8, 8, 4)
          .fillEllipse(x + px + 6, floor - 8, 8, 4);
      }
      break;
    case 'key': {
      const angle = -0.5 + u * 1.5;
      const kx = -65, ky = -57, dx = Math.cos(angle) * 25, dy = Math.sin(angle) * 25;
      arc(kx, ky, 7, 7, 0, Math.PI * 2);
      line(kx + 7, ky, kx + dx, ky + dy);
      line(kx + dx, ky + dy, kx + dx - 4, ky + dy + 8);
      break;
    }
    case 'mask':
      for (const side of [-1, 1]) {
        const px = side * (61 + u * 12);
        arc(px, -54, 13, 19, 0, Math.PI * 2);
        dot(px - 5, -58, 2); dot(px + 5, -58, 2);
        if (pulse) arc(px, -54, 17 + 10 * (1 - pulse), 23 + 9 * (1 - pulse), -0.8, 0.8, pulse);
      }
      break;
    case 'vault':
      arc(0, -49, 80, 57, Math.PI, Math.PI * 2);
      if (pulse) for (let i = 0; i < 7; i++) {
        const t = 1 - pulse, px = -60 + i * 20;
        dot(px + Math.sin(i * 3) * t * 9, -99 + t * t * 78 + i % 3 * 4, 2, main, pulse);
      }
      break;
    case 'fossil':
      line(-93, -20, 91, -20, main);
      for (let i = 0; i < 7; i++) {
        const px = -75 + i * 25;
        arc(px, -21, 10, 21, Math.PI, Math.PI * 2, i < step * 2 ? 0.85 : 0.3);
      }
      break;
    case 'sun': {
      const bx = -70 + wave * 20 + u * 40;
      tri(-88, -125, bx - 20, -8, bx + 24, -8, light);
      line(-88, -125, bx, -9, light, 0.35);
      break;
    }
    case 'drum': {
      const px = -76 + Math.min(1, (step ? age / 2300 : 0)) * 150;
      arc(px, -25, 16, 16, 0, Math.PI * 2);
      for (let i = 0; i < 4; i++) {
        const a = px / 16 + i * Math.PI / 2;
        line(px, -25, px + Math.cos(a) * 13, -25 + Math.sin(a) * 13);
      }
      break;
    }
    case 'bowl': {
      const tilt = Math.min(1, held / 600 + u);
      line(-80, -54, -42, -54 + tilt * 14);
      line(-80, -54, -69, -40); line(-69, -40, -48, -40 + tilt * 10);
      if (tilt) for (let i = 0; i < 6; i++) {
        const t = (time / 700 + i / 6) % 1;
        dot(-43 + i % 2 * 4, -40 + t * 35, 2, light, tilt * (1 - t));
      }
      break;
    }
    case 'eye':
      arc(-68, -51, 22, 12 * (1 - pulse * 0.85), 0, Math.PI * 2);
      dot(-68, -51, 4 * (1 - pulse * 0.8));
      break;
    case 'crack':
    case 'rock':
      for (let i = 0; i < 5; i++) {
        const px = -86 + i * 40;
        line(px, -3, px + 8, -9, main, 0.45);
        line(px + 8, -9, px + 17, -4, main, 0.45);
        if (step && i < step + 1) line(px + 8, -9, px + 3, -19 - pulse * 8);
      }
      break;
    case 'flake': {
      const tx = -75 + 45 * u;
      tri(-78, -8, tx, -43, -30, -10);
      line(-78, -8, tx, -43); line(tx, -43, -30, -10);
      break;
    }
    case 'echo':
      if (step) for (let i = 0; i < 3; i++) {
        const r = 17 + (1 - pulse) * 38 + i * 15;
        arc(-45, -72, r, r * 0.55, -0.65, 0.65, 0.25 + pulse * 0.5);
      }
      break;
    case 'feather':
      for (let i = 0; i < 5; i++) {
        const px = -80 + i * 34 + wave * 8 + u * 12, py = -37 - i % 3 * 15;
        line(px - 6, py + 4, px + 7, py - 4);
        line(px - 1, py, px - 3, py - 5);
      }
      break;
    case 'crystal':
      for (let i = 0; i < 3; i++) {
        const px = 52 + i * 13, top = -34 - i % 2 * 16;
        tri(px, top, px - 8, -13, px + 7, -13);
        line(px, top, px, -13, light, 0.25 + pulse * 0.6);
      }
      break;
    case 'wing':
      for (const side of [-1, 1]) {
        const tip = -54 - wave * 7 - pulse * 8;
        tri(side * 24, -32, side * 82, tip, side * 50, -27);
        line(side * 24, -32, side * 82, tip);
      }
      break;
    case 'orbit':
      arc(0, -53, 75, 29, Math.PI, Math.PI * 2, 0.35 + pulse * 0.4);
      dot(Math.cos(time / 450) * 75, -53 + Math.sin(time / 450) * 29, 3);
      break;
    case 'stars': {
      const nodes = [[-79, -47], [-27, -72], [30, -54], [82, -76]];
      for (let i = 0; i < nodes.length; i++) {
        dot(nodes[i][0], nodes[i][1], i <= step ? 4 : 2);
        if (i > 0 && i <= step) line(...nodes[i - 1] as [number, number], ...nodes[i] as [number, number]);
      }
      break;
    }
    case 'circuit':
      line(-90, -20, -48, -20, main); line(-48, -20, -48, -54, main);
      line(-48, -54, 66, -54, main); line(66, -54, 88, -20, main);
      if (step) dot(-48 + Math.min(1, (1 - pulse)) * 114, -54, 4);
      break;
    case 'dish': {
      const tipY = -54 + wave * 5 - u * 12;
      line(-80, -68, -55, tipY); line(-55, tipY, -32, -62);
      line(-55, tipY, -55, -23); dot(-55, tipY - 13, 3);
      if (pulse) arc(-55, tipY - 13, 23 + 20 * (1 - pulse), 23 + 20 * (1 - pulse), 3.8, 5.3, pulse);
      break;
    }
    case 'ufo':
      for (let i = 0; i < 3; i++) {
        const px = -66 + i * 42 + u * 15, py = -70 - i % 2 * 11 + wave * 3;
        arc(px, py, 15, 6, 0, Math.PI * 2);
        if (pulse) tri(px - 8, py + 5, px - 13, py + 25, px + 13, py + 25);
      }
      break;
    case 'nova':
      for (let i = 0; i < 3; i++) {
        const r = 19 + (time / 45 + i * 22) % 55;
        arc(0, -53, r, r * 0.55, 0, Math.PI * 2, 0.22 + pulse * 0.3);
      }
      break;
    case 'pennant':
      for (let i = 0; i < 5; i++) {
        const px = -87 + i * 39, py = -70 + Math.sin(time / 350 + i) * 3;
        if (i < 4) line(px, py, px + 39, py + 3, main);
        tri(px, py, px + 17, py + 3, px + 5, py + 18, i < step ? light : main);
      }
      break;
    case 'chain':
      for (let i = 0; i < 6; i++) {
        const px = -83 + i * 16, py = -56 + Math.sin(i * 0.55) * (8 + u * 12);
        arc(px, py, 7, 4, 0, Math.PI * 2, i < 3 + step ? 0.8 : 0.35);
      }
      break;
    case 'window':
      line(-82, -25, -82, -73); line(-82, -73, -55, -85); line(-55, -85, -28, -73); line(-28, -73, -28, -25);
      line(-55 - u * 21, -71, -55 - u * 21, -28);
      line(-55 + u * 21, -71, -55 + u * 21, -28);
      break;
    case 'bell': {
      const swing = wave * (5 + pulse * 12);
      line(-65, -91, -65 + swing, -53);
      tri(-65 + swing, -62, -78 + swing, -37, -52 + swing, -37);
      dot(-65 + swing, -33, 3);
      break;
    }
    case 'banner':
      for (let i = 0; i < 3; i++) {
        const px = -83 + i * 27, flip = Math.sin(time / 280 + i) * 3 + u * 5;
        line(px, -76, px, -31, main);
        tri(px, -75, px + 18 + flip, -68, px, -53, i < step + 1 ? light : main);
      }
      break;
  }
}

/** A local, optional encounter unfolds a one-way ledge and a score prize. */
export class WorldScenes1115 {
  private readonly art: Graphics;
  private readonly ledge?: Phaser.GameObjects.Zone;
  private readonly collider?: Phaser.Physics.Arcade.Collider;
  private readonly bowling?: CastleShellBowling;
  private readonly bloom?: CastleBloomAftermath;
  private readonly marks: WorldSceneMark[];
  private visible = false;
  private progress = initialWorldSceneProgress();
  private elapsed = 0;
  private claimed = false;
  private responded = false;
  private destroyed = false;

  get hasResponded(): boolean {
    return this.responded || Boolean(this.bowling?.hasResponded || this.bloom?.hasResponded);
  }

  /** Read-only snapshot for play probes and debugging. Coordinates are world positions. */
  get discoveryState() {
    if (this.bloom) return undefined;
    const [id, x, floor, action] = this.entry;
    return {
      id, action, step: this.progress.step, total: worldSceneSteps(action),
      marks: this.marks.map(mark => ({ ...mark })),
      ledge: { x: x + 75, top: floor - 75, open: Boolean((this.ledge?.body as Phaser.Physics.Arcade.StaticBody | undefined)?.enable) },
      claimed: this.claimed,
    };
  }

  static create(scene: Phaser.Scene, level: LevelData, player: Player,
    callbacks: SceneRewardCallbacks = {},
    enemies?: Phaser.Physics.Arcade.Group): WorldScenes1115 | undefined {
    if (level.id === 90) {
      const boss = (enemies?.getChildren() as Player[] | undefined)?.find(e => e.getData('type') === 'boss');
      if (boss) return new WorldScenes1115(scene, player, [90, 6000, 800, 'pause', 'bloom'], callbacks, boss);
      return;
    }
    const entry = WORLD_SCENES_1115.find(([id]) => id === level.id);
    if (entry) return new WorldScenes1115(scene, player, entry, callbacks);
  }

  private readonly note: (step: number) => void;
  private readonly reward: () => void;
  private readonly discoveryReward: () => void;

  private constructor(
    scene: Phaser.Scene, private readonly player: Player, private readonly entry: SceneEntry,
    callbacks: SceneRewardCallbacks = {}, boss?: Player,
  ) {
    const resolved = resolveSceneRewards(callbacks);
    this.note = resolved.note;
    this.reward = resolved.reward;
    this.discoveryReward = resolved.discoveryReward;
    const [, x, floor] = entry;
    this.art = scene.add.graphics().setDepth(-1);
    this.marks = worldSceneMarks(entry);
    if (boss) {
      this.bloom = new CastleBloomAftermath(this.art, player,
        () => !boss.active || Boolean(boss.getData('defeated')), this.note);
      return;
    }
    if (entry[0] === 89) this.bowling = new CastleShellBowling(scene, player, this.note, this.reward);
    this.ledge = scene.add.zone(x + 75, floor - 75 + 6, 68, 12);
    scene.physics.add.existing(this.ledge, true);
    const body = this.ledge.body as Phaser.Physics.Arcade.StaticBody;
    body.checkCollision.left = body.checkCollision.right = body.checkCollision.down = false;
    body.enable = false;
    this.collider = scene.physics.add.collider(player, this.ledge);
  }

  update(delta: number): void {
    if (this.destroyed) return;
    if (this.bloom) { this.bloom.update(delta); return; }
    this.bowling?.update(delta);
    const body = this.player.body as Phaser.Physics.Arcade.Body | null;
    if (this.destroyed || !body?.enable) return;
    this.elapsed += Math.max(0, delta);
    const [, x, floor, action, motif] = this.entry;
    if (Math.abs(body.center.x - x) > 700) {
      if (this.visible) this.art.clear();
      this.visible = false;
      const dt = Math.max(0, delta);
      this.progress.age += dt;
      if (action === 'time' && this.progress.step === 1 && this.progress.age > 2300) {
        this.progress.step = 0;
        this.progress.age = 0;
      }
      this.progress.held = 0;
      this.progress.airborne = false;
      this.progress.grounded = body.blocked.down || body.touching.down;
      if (this.ledge) (this.ledge.body as Phaser.Physics.Arcade.StaticBody).enable =
        this.progress.step >= worldSceneSteps(action) && this.progress.age >= 500;
      return;
    }
    this.visible = true;
    this.art.clear();
    if (action === 'orbit') this.marks[0].x = worldSceneLightX(x, this.elapsed);
    const oldStep = this.progress.step;
    this.progress = advanceWorldScene(this.entry, this.progress, {
      x: body.center.x, top: body.top, bottom: body.bottom,
      vx: body.velocity.x, vy: body.velocity.y,
      grounded: body.blocked.down || body.touching.down, delta, time: this.elapsed,
    }, this.marks);
    if (this.progress.step > oldStep) {
      this.responded = true;
      this.note(this.progress.step % 4);
    }
    const complete = this.progress.step >= worldSceneSteps(action);
    const ledgeBody = this.ledge!.body as Phaser.Physics.Arcade.StaticBody;
    const unfold = complete ? Math.min(1, this.progress.age / 500) : 0;
    ledgeBody.enable = unfold === 1;
    if (ledgeBody.enable && !this.claimed &&
        Math.abs(body.center.x - (x + 75)) < 22 && Math.abs(body.bottom - (floor - 75)) < 6 &&
        (body.blocked.down || body.touching.down)) {
      this.claimed = true;
      this.note(3);
      this.discoveryReward();
    }
    this.draw(x, floor, action, motif, unfold);
  }

  private draw(x: number, floor: number, action: SceneAction, motif: string, unfold: number): void {
    const g = this.art;
    const [main, light, dark] = PALETTES[Math.floor((this.entry[0] - 61) / 6)];
    const illustrated = drawLateDiscovery(g, this.entry[0], x, floor, this.progress.step,
      worldSceneSteps(action), this.progress.age, this.progress.held, this.elapsed, main, light, dark);
    if (!illustrated) {
      drawWorldResponse(g, motif, x, floor, this.progress.step, this.progress.age,
        this.progress.held, this.elapsed, main, light, dark);
    }
    const marks = this.marks;
    if (action === 'jump' || action === 'orbit') {
      marks.forEach(({ x: px, y: py }, i) => {
        const active = this.progress.step > i;
        g.lineStyle(active ? 4 : 2, active ? light : main, 0.9).strokeCircle(px, py, 13);
        g.fillStyle(active ? light : dark, 0.8).fillCircle(px, py, 5);
      });
    } else {
      (action === 'turn' ? marks.slice(0, 2) : marks).forEach(({ x: px }, i) => {
        const active = this.progress.step > i;
        g.fillStyle(dark, 0.85).fillRoundedRect(px - 22, floor - 5, 44, 5, 2);
        g.lineStyle(2, active ? light : main, 0.9).lineBetween(px - 15, floor - 4, px + 15, floor - 4);
        if (action === 'pause' && i === 0 && this.progress.held > 0) {
          g.lineStyle(3, light).lineBetween(px - 17, floor - 10, px - 17 + 34 * Math.min(1, this.progress.held / 600), floor - 10);
        }
      });
      if (action === 'time' && this.progress.step === 1) {
        g.lineStyle(3, light).lineBetween(x - 75, floor - 17, x - 75 + 150 * Math.max(0, 1 - this.progress.age / 2300), floor - 17);
      }
    }
    if (!illustrated) drawWorldMotif(g, motif, x, floor - 45, main, light, dark, unfold);
    if (unfold > 0) {
      const py = floor - 75 * unfold;
      g.fillStyle(dark).fillRoundedRect(x + 41, py, 68, 12, 4)
        .fillStyle(main).fillRoundedRect(x + 43, py, 64, 6, 3)
        .lineStyle(2, light).lineBetween(x + 47, py + 2, x + 103, py + 2);
      if (unfold === 1 && !this.claimed) {
        if (!drawLateDiscoveryFind(g, this.entry[0], x + 75, py - 19, main, light, dark)) {
          g.fillStyle(light, 0.95).fillTriangle(x + 75, py - 26, x + 65, py - 15, x + 85, py - 15)
            .fillTriangle(x + 75, py - 4, x + 65, py - 15, x + 85, py - 15)
            .lineStyle(2, main).strokeCircle(x + 75, py - 15, 15);
        }
      }
    }
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.bowling?.destroy();
    this.bloom?.destroy();
    if (this.collider?.world) this.collider.destroy();
    this.ledge?.destroy();
    this.art.destroy();
  }
}
