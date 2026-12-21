import type Phaser from 'phaser';
import type { LevelData } from '../data/levels';
import { PIPE_BRICK, SECRET_LEDGE } from '../data/levels/earlyScenes';
import { swimSurface } from './WaterExit';

type Action = 'land' | 'turn' | 'pause' | 'jump' | 'touch' | 'swim' | 'key' | 'fall' | 'block';
export interface DiscoveryStep {
  readonly x: number;
  /** Collision top for land/turn/pause/jump/fall, body centre for touch/swim/key. */
  readonly y: number;
  readonly action: Action;
}
interface DiscoveryPlan {
  name: string;
  steps: readonly DiscoveryStep[];
  /** Existing game objects emit these steps after their real interactions. */
  eventDriven?: boolean;
}

const s = (action: Action, x: number, y: number): DiscoveryStep => ({ action, x, y });
const l = (x: number, y: number) => s('land', x, y);
const t = (x: number, y: number) => s('touch', x, y);
const r = (x: number, y: number) => s('turn', x, y);
const p = (x: number, y: number) => s('pause', x, y);
const j = (x: number, y: number) => s('jump', x, y);
const w = (x: number, y: number) => s('swim', x, y);
const b = (x: number, y: number) => s('block', x, y);

/**
 * Optional excursions, positioned on the authored terrain and existing routes.
 * The last step reveals the find. None of these markers is a collider or a gate.
 */
export const SIDE_DISCOVERIES_0105: Readonly<Record<number, DiscoveryPlan>> = {
  1: { name: 'Kronenfenster', eventDriven: true,
    steps: [t(4520, 503), l(4650, 435), l(4805, 330), l(4970, 230)] },
  2: { name: 'Obstkorb', steps: [l(5245, 430), r(5530, 480), l(5245, 430)] },
  3: { name: 'Blattnische', eventDriven: true,
    steps: [b(PIPE_BRICK.x, PIPE_BRICK.y), t(SECRET_LEDGE.x, SECRET_LEDGE.y)] },
  4: { name: 'Vogelnest', steps: [l(1850, 518), t(1939, 478)] },
  5: { name: 'Äußere Pilzrunde', steps: [l(3150, 562), l(3800, 748), l(4000, 688), l(4400, 708)] },
  6: { name: 'Pusteblumensichel', steps: [l(6300, 500), l(6480, 430), l(6660, 360)] },
  7: { name: 'Sandvorhang', steps: [l(3600, 640), l(3880, 640), r(4000, 640), l(3600, 640)] },
  8: { name: 'Palmeninsel', steps: [l(2290, 902), l(2555, 930), l(2780, 830)] },
  9: { name: 'Spiegelsims', steps: [l(2350, 1040), l(2680, 925), l(2350, 1040)] },
  10: { name: 'Libellenacht', steps: [l(2615, 550), r(3035, 540), l(2905, 610)] },
  11: { name: 'Staubfenster', steps: [l(3220, 504), p(3550, 480), l(3950, 480)] },
  12: { name: 'Pfeilerrücken', steps: [l(6160, 460), l(6400, 460), l(6550, 370)] },
  13: { name: 'Blasenring', steps: [w(3900, 550), t(4100, 510), l(4100, 460)] },
  14: { name: 'Luftglockendach', steps: [l(2135, 620), w(2335, 565), w(2490, 540)] },
  15: { name: 'Korallenspalt', steps: [w(5800, 556), t(5800, 556), l(5800, 620)] },
  16: { name: 'Harfenbogen', steps: [w(3375, 510), l(3375, 540), l(3825, 600)] },
  17: { name: 'Tiefe Sammelrunde', steps: [l(4970, 620), r(5470, 680), l(4970, 620)] },
  18: { name: 'Hohe Muschelbucht', steps: [l(9120, 220), l(9620, 180), p(10230, 260)] },
  19: { name: 'Roter Umkehrring', steps: [l(1300, 400), r(1700, 400), l(1500, 400)] },
  20: { name: 'Schneeinseln unten', steps: [l(3175, 520), l(3355, 490), l(3560, 535)] },
  21: { name: 'Eisspaltenschlüssel', steps: [s('key', 2150, 388), l(2222.5, 352), l(2371.5, 264)] },
  22: { name: 'Rückwärtsecho', steps: [l(3525, 545), l(3715, 480), r(3905, 415), l(3715, 480)] },
  23: { name: 'Schlafende Mulde', steps: [l(4620, 480), l(4890, 410), p(5230, 410)] },
  24: { name: 'Hoher Eissims', steps: [l(12775, 480), l(13525, 480), p(13800, 480)] },
  25: { name: 'Tiefe Wolkenbank', steps: [j(650, 545), l(555, 683), r(555, 683), l(650, 545)] },
  26: { name: 'Drachenschwanz', steps: [l(4925, 330), l(5125, 260), l(5325, 190), l(5525, 120)] },
  27: { name: 'Schlüsselring', steps: [s('key', 9800, 190), l(9800, 260), l(10150, 320)] },
  28: { name: 'Wetterfahne', steps: [l(1680, 980), l(1240, 800), l(800, 620), l(1170, 440), l(1590, 260), p(1880, 260)] },
  29: { name: 'Untere Wolkenreihe', steps: [l(3500, 288), l(3750, 228), l(4050, 200)] },
  30: { name: 'Münztrichter', steps: [l(6350, 408), l(6650, 388), s('fall', 6700, 680)] },
};

export interface DiscoveryState {
  index: number;
  dwell: number;
  direction: number;
  above: boolean;
}
export const initialDiscovery = (): DiscoveryState => ({ index: 0, dwell: 0, direction: 0, above: false });

/** Advance one step per frame using real body contacts and game time. */
export function advanceDiscovery(plan: DiscoveryPlan, state: DiscoveryState,
  body: Phaser.Physics.Arcade.Body, delta: number, keysCollected = 0, waterSurface?: number): DiscoveryState {
  if (plan.eventDriven) return state;
  const step = plan.steps[state.index];
  if (!step || !body.enable) return state;
  const x = body.center.x;
  const grounded = body.blocked.down || body.touching.down;
  const nearX = Math.abs(x - step.x) <= 48;
  const onTop = nearX && grounded && Math.abs(body.bottom - step.y) < 4;
  let { dwell, direction, above } = state;
  let done = false;
  switch (step.action) {
    case 'land': done = onTop; break;
    case 'pause':
      dwell = onTop && Math.abs(body.velocity.x) < 15 ? dwell + Math.max(0, delta) : 0;
      done = dwell >= 500;
      break;
    case 'turn': {
      const current = Math.abs(body.velocity.x) > 20 ? Math.sign(body.velocity.x) : 0;
      if (onTop && current) {
        if (direction && direction !== current) done = true;
        else direction = current;
      }
      if (!nearX || Math.abs(body.bottom - step.y) > 80) direction = 0;
      break;
    }
    case 'jump':
      done = nearX && !grounded && body.velocity.y < -100 &&
        body.bottom <= step.y + 8 && body.bottom >= step.y - 210;
      break;
    case 'touch':
      done = body.right >= step.x - 20 && body.left <= step.x + 20 &&
        body.bottom >= step.y - 20 && body.top <= step.y + 20;
      break;
    case 'swim':
      done = waterSurface !== undefined && nearX && !grounded && body.velocity.y < -30 &&
        Math.abs(body.center.y - step.y) < 48;
      break;
    case 'key':
      done = keysCollected > 0 && nearX && Math.abs(body.center.y - step.y) < 100;
      break;
    case 'fall':
      if (!grounded && body.velocity.y > 50 && body.bottom < step.y - 25 && nearX) above = true;
      done = above && onTop;
      break;
    case 'block': break;
  }
  return done ? { index: state.index + 1, dwell: 0, direction: 0, above: false } :
    { ...state, dwell, direction, above };
}

type Graphics = Phaser.GameObjects.Graphics;

/** Illustrated finds, each drawn around its own landing or discovery point. */
export class SideDiscoveries0105 {
  private readonly art: Graphics;
  private readonly plan?: DiscoveryPlan;
  private readonly waterBiome: boolean;
  private readonly waterZones: LevelData['waterZones'];
  private state = initialDiscovery();
  private age = 0;
  private clock = 0;
  private destroyed = false;

  constructor(scene: Phaser.Scene, level: LevelData,
    private readonly note: (step: number) => void, private readonly reward: () => void) {
    this.plan = SIDE_DISCOVERIES_0105[level.id];
    this.waterBiome = level.biome === 'water';
    this.waterZones = level.waterZones;
    this.id = level.id;
    this.art = scene.add.graphics().setDepth(-3);
  }
  private readonly id: number;

  get hasCompleted(): boolean { return !!this.plan && this.state.index === this.plan.steps.length; }

  get snapshot(): { readonly steps: readonly DiscoveryStep[]; readonly index: number; readonly complete: boolean } {
    return { steps: this.plan?.steps.map(step => ({ ...step })) ?? [],
      index: this.state.index, complete: this.hasCompleted };
  }

  /** Called by BloomTrail after the bud or a real flower landing. */
  bloomLanded(step: number): void {
    if (this.id === 1 && Number.isInteger(step)) this.recordEvent(step);
  }

  /** The caller has verified the underside collision with the marked brick. */
  blockHit(): void {
    if (this.id === 3) this.recordEvent(0);
  }

  /** The caller has verified the existing secret-ledge completion. */
  nicheReached(): void {
    if (this.id === 3) this.recordEvent(1);
  }

  private recordEvent(index: number): void {
    if (this.destroyed || !this.plan?.eventDriven || this.state.index !== index || !this.plan.steps[index]) return;
    this.state = { index: index + 1, dwell: 0, direction: 0, above: false };
    this.age = 0;
    // The original bloom and niche interactions already play their notes and award their points.
  }

  update(body: Phaser.Physics.Arcade.Body, delta: number, keysCollected = 0): void {
    if (this.destroyed || !this.plan || !body.enable) return;
    const dt = Math.max(0, delta);
    this.clock += dt;
    this.age += dt;
    const old = this.state.index;
    const surface = swimSurface(this.waterBiome, this.waterZones, body.center.x, body.center.y, body.halfHeight);
    this.state = advanceDiscovery(this.plan, this.state, body, dt, keysCollected, surface);
    if (old !== this.state.index) {
      this.age = 0;
      this.note((this.state.index - 1) % 4);
      if (this.hasCompleted) this.reward();
    }
    const g = this.art.clear();
    const [main, light, shade] = PALETTES[Math.floor((this.id - 1) / 6)];
    for (const [i, step] of this.plan.steps.entries()) {
      // The actual flowers already provide their own markers and landing graphics.
      if (this.id === 1) break;
      if (Math.abs(body.center.x - step.x) > 650) continue;
      const reached = i < this.state.index;
      const active = i === this.state.index;
      const a = reached ? 1 : active ? 0.9 : 0.48;
      const pointAction = step.action === 'touch' || step.action === 'swim' || step.action === 'key' || step.action === 'block';
      const y = step.y - (pointAction ? 0 : 7);
      // Small, distinct footprints indicate the next interaction without hiding terrain.
      if (!pointAction) {
        g.lineStyle(2, reached ? light : shade, a).strokeEllipse(step.x, y + 3, 38 + 3 * Math.sin(this.clock / 330), 7);
      }
      if (active || reached) drawFind(g, this.id, step.x, y - 28, reached ? 1 : 0, this.clock / 1000, main, light, shade, a);
      if (active && step.action === 'turn') {
        g.lineStyle(2, light, a).lineBetween(step.x - 17, y - 15, step.x + 17, y - 15)
          .lineBetween(step.x - 17, y - 15, step.x - 10, y - 21)
          .lineBetween(step.x + 17, y - 15, step.x + 10, y - 21);
      }
    }
    if (this.hasCompleted && this.age < 1800) {
      const last = this.plan.steps[this.plan.steps.length - 1];
      if (Math.abs(body.center.x - last.x) < 650) {
        const u = this.age / 1800;
        drawDiscoveryEvent(g, this.id, last.x, last.y - 30, u, main, light, shade);
      }
    }
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.art.destroy();
  }
}

/** Brief local story beats after the final step. Nothing drawn can be stood on. */
function drawDiscoveryEvent(g: Graphics, id: number, x: number, y: number, u: number,
  main: number, light: number, shade: number): void {
  const opacity = Math.min(1, (1 - u) * 2.5);
  const ease = 1 - (1 - u) ** 2;
  const line = (ax: number, ay: number, bx: number, by: number, c = light, width = 2) =>
    g.lineStyle(width, c, opacity).lineBetween(x + ax, y + ay, x + bx, y + by);
  const oval = (dx: number, dy: number, w: number, h: number, c = main) =>
    g.fillStyle(c, opacity).fillEllipse(x + dx, y + dy, w, h);
  const ring = (dx: number, dy: number, w: number, h: number, c = light) =>
    g.lineStyle(2, c, opacity).strokeEllipse(x + dx, y + dy, w, h);
  const leaf = (dx: number, dy: number, c = main) => {
    oval(dx, dy, 13, 6, c); line(dx - 5, dy + 1, dx + 5, dy - 1, light, 1);
  };
  const bird = (dx: number, dy: number, n: number) => {
    oval(dx, dy, 15, 8, main);
    g.fillStyle(light, opacity).fillTriangle(x + dx + 5, y + dy - 2, x + dx + 12, y + dy, x + dx + 5, y + dy + 2);
    line(dx - 3, dy, dx - 11, dy - 4 + Math.sin(u * 30 + n) * 5, shade, 2);
  };
  switch (id) {
    case 1: // The crown opens onto the hidden clearing.
      for (const side of [-1, 1]) for (let i = 0; i < 5; i++)
        leaf(side * (17 + i * 5 + ease * 13), -20 + i * 6 - ease * 8);
      // A tiny clearing is framed by the parted canopy above the third flower.
      oval(0, -3, 8 + 43 * ease, 10 + 27 * ease, light);
      if (ease > 0.25) {
        oval(0, 3, 5 + 32 * ease, 5 + 10 * ease, main);
        for (const side of [-1, 1]) {
          line(side * 13, 3, side * 11, -9, shade, 3);
          oval(side * 11, -9, 9, 6, main);
        }
        line(0, 4, 3, -1, light, 2);
      }
      ring(0, -3, 8 + 43 * ease, 10 + 27 * ease, shade);
      break;
    case 2: case 4: // Birds burst from the basket or nest.
      for (let i = 0; i < 3; i++)
        bird((i - 1) * (10 + 42 * ease), -10 - 30 * Math.sin(u * Math.PI) - i * 5, i);
      break;
    case 3: // Leaves race back to the hidden block.
      for (let i = 0; i < 8; i++) {
        const q = Math.max(0, ease - i * 0.035);
        leaf(-q * 85 + i * 3, -Math.sin(q * Math.PI) * 28 + i * 2);
      }
      break;
    case 5: // Mushrooms blossom along the downhill crescent.
      for (let i = 0; i < 5; i++) {
        const dx = (i - 2) * (10 + 9 * ease), dy = Math.abs(i - 2) * 4 - 9 * Math.sin(u * Math.PI);
        line(dx, dy + 7, dx, dy, light, 3); oval(dx, dy, 13, 7);
      }
      break;
    case 6: // Dandelion seeds ride the gust.
      for (let i = 0; i < 9; i++) {
        const dx = ease * 75 + i * 3 - 25, dy = Math.sin(i * 2 + u * 4) * 13 - i * 2;
        line(dx, dy, dx + 6, dy - 5, light, 1); oval(dx + 6, dy - 5, 5, 5, light);
      }
      break;
    case 7: // Sand falls away from the curtain.
      for (let i = 0; i < 14; i++)
        oval((i - 7) * (5 + 2 * ease), -18 + (i * 13 + u * 75) % 38, 3, 3, i % 2 ? main : light);
      break;
    case 8: // The island's reflection spreads.
      for (let i = 0; i < 3; i++) ring(0, 7 + i * 3, 12 + ease * (22 + i * 12), 4 + i * 2);
      break;
    case 9: // Mirror glints travel across the glass.
      for (let i = 0; i < 3; i++) {
        const dx = -24 + ease * 50 + i * 7;
        line(dx - 5, 9, dx + 6, -12, light, 3 - i * 0.5);
      }
      break;
    case 10: // Two dragonflies draw opposing loops.
      for (let i = 0; i < 2; i++) {
        const a = u * Math.PI * 2 + i * Math.PI;
        const dx = Math.sin(a) * 35, dy = Math.sin(a * 2) * 11;
        oval(dx, dy, 12, 3, shade); oval(dx - 1, dy - 3, 10, 4, light);
      }
      break;
    case 11: // Dust fans settle after the crossing.
      for (let i = -3; i <= 3; i++)
        line(0, 10, i * (4 + 8 * ease), -12 * Math.sin(u * Math.PI) + Math.abs(i) * 3, main, 2);
      break;
    case 12: // Sunlight runs over the pillar crown.
      for (let i = 0; i < 5; i++)
        line(-20 + i * 10, -20 + ease * i * 3, -13 + i * 10, -8 + ease * i * 3, light, 3);
      break;
    case 13: // Air rings rise under the arch.
      for (let i = 0; i < 4; i++) ring(Math.sin(i * 2) * 7, 10 - ease * 43 + i * 7, 9 + i * 2, 6 + i);
      break;
    case 14: // Air bells reflect the swimmer.
      for (let i = -1; i <= 1; i++) {
        const dx = i * 18, dy = -ease * 16 + Math.abs(i) * 4;
        ring(dx, dy, 15, 12); oval(dx - 4, dy - 3, 4, 3, light);
      }
      break;
    case 15: // Coral branches light in sequence.
      for (let i = -2; i <= 2; i++) {
        const q = Math.max(0, ease - Math.abs(i) * 0.12);
        line(0, 11, i * 9 * q, -16 * q, main, 3);
        oval(i * 9 * q, -16 * q, 5, 5, light);
      }
      break;
    case 16: // A harp runs up its strings.
      for (let i = -2; i <= 2; i++) {
        const dy = 10 - Math.max(0, ease - (i + 2) * 0.09) * 27;
        line(i * 7, 10, i * 7, -13, main, 1); oval(i * 7, dy, 5, 5, light);
      }
      break;
    case 17: // Lantern fish close their formation.
      for (let i = 0; i < 5; i++) {
        const dx = -35 + ease * 70 - i * 8, dy = Math.sin(i * 0.9 + u * 4) * (14 - i * 2);
        oval(dx, dy, 11, 5); oval(dx + 3, dy - 1, 2, 2, light);
      }
      break;
    case 18: // The shell horn sends out water rings.
      for (let i = 0; i < 3; i++)
        ring(12 + ease * (i + 1) * 12, -10 - ease * (i + 1) * 4, 8 + i * 3, 15 + i * 3);
      break;
    case 19: // Skate tracks curve through the red ring.
      ring(0, 0, 16 + ease * 36, 10 + ease * 14);
      for (let i = 0; i < 4; i++) line(-28 + i * 8, 8, -24 + i * 8, 5, main, 3);
      break;
    case 20: // Snow cushions show the landing imprint.
      for (let i = 0; i < 3; i++) ring((i - 1) * 13, 4, 8 + ease * 7, 3 + ease * 3);
      break;
    case 21: // Ice key glints in an arc.
      for (let i = 0; i < 6; i++)
        oval(-23 + i * 8, -Math.sin(ease * Math.PI + i * 0.3) * 16, 4, 4, light);
      break;
    case 22: // Echoes climb in staggered zigzags.
      for (let i = 0; i < 3; i++) {
        const dy = -i * 8 - ease * 14;
        line(-15, dy + 4, -4, dy - 3, light); line(-4, dy - 3, 5, dy + 2, light);
      }
      break;
    case 23: // The sleeping animal opens one eye.
      oval(5, -2, 15, 7, light); oval(7, -2, 3 + 3 * ease, 3 + 3 * ease, shade);
      for (let i = 0; i < 3; i++) ring(-16 - i * 5, -6 - ease * 16 - i * 4, 4 + i, 3 + i);
      break;
    case 24: // Ice chips scatter from the ledge.
      for (let i = -3; i <= 3; i++) {
        const dx = i * (4 + ease * 8), dy = -Math.sin(u * Math.PI) * (17 - Math.abs(i) * 3);
        g.fillStyle(light, opacity).fillTriangle(x + dx - 2, y + dy + 3, x + dx, y + dy - 4, x + dx + 3, y + dy + 2);
      }
      break;
    case 25: // The low cloud bank billows.
      for (let i = -2; i <= 2; i++) oval(i * (8 + ease * 4), 4 - Math.abs(i) * 3 - ease * 7, 15 + ease * 7, 8, light);
      break;
    case 26: // Three ribbons follow the kite's tail.
      for (let i = 0; i < 3; i++) {
        const dx = -20 + ease * 35 + i * 8, dy = i * 7 - 14 + Math.sin(u * 8 + i) * 3;
        line(dx - 5, dy, dx + 5, dy + 3, light, 3);
      }
      break;
    case 27: // The key ring sends a musical pulse upward.
      for (let i = 0; i < 3; i++) ring(0, 9 - ease * 34 + i * 5, 16 + i * 7, 5);
      break;
    case 28: // The vane swings and points back down the tower.
      line(0, 12, 0, -15, shade, 3);
      line(-16 * Math.cos(u * 7), -10, 16 * Math.cos(u * 7), -10, light, 3);
      oval(16 * Math.cos(u * 7), -10, 7, 5, main);
      break;
    case 29: // A lower cloud bank catches the falling wisps.
      for (let i = -2; i <= 2; i++) oval(i * 10, -22 + ease * 27 + Math.abs(i) * 2, 11 + ease * 6, 8);
      break;
    case 30: // The funnel sends a ring down through the cloud.
      for (let i = 0; i < 4; i++) ring(0, -15 + ease * 35 - i * 5, 33 - i * 6, 9 - i, i % 2 ? main : light);
      break;
  }
}

const PALETTES = [
  [0x9aca70, 0xffe6a3, 0x608864], [0xd49059, 0xffdf91, 0x986878],
  [0x66bdc3, 0xd5fff1, 0x54849a], [0x91bbdf, 0xf1fbff, 0x6485ad],
  [0xacc9e4, 0xffe6a4, 0x718ab4],
] as const;

/** Each find keeps its silhouette when it opens. The colours match its biome. */
function drawFind(g: Graphics, id: number, x: number, y: number, open: number, time: number,
  main: number, light: number, shade: number, alpha: number): void {
  const u = open ? 1 : 0;
  const wave = Math.sin(time * 2 + id) * 2;
  const line = (ax: number, ay: number, bx: number, by: number, c = shade, w = 2) =>
    g.lineStyle(w, c, alpha).lineBetween(x + ax, y + ay, x + bx, y + by);
  const oval = (dx: number, dy: number, w: number, h: number, c = main) =>
    g.fillStyle(c, alpha).fillEllipse(x + dx, y + dy, w, h);
  const ring = (dx: number, dy: number, w: number, h: number, c = light) =>
    g.lineStyle(2, c, alpha).strokeEllipse(x + dx, y + dy, w, h);
  const tri = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number, c = main) =>
    g.fillStyle(c, alpha).fillTriangle(x + ax, y + ay, x + bx, y + by, x + cx, y + cy);
  const leaf = (dx: number, dy: number) => {
    oval(dx, dy, 13, 6);
    line(dx - 5, dy + 1, dx + 5, dy - 1, light, 1);
  };
  const flower = (dx: number, dy: number, n: number, r: number) => {
    for (let i = 0; i < n; i++) {
      const a = i * Math.PI * 2 / n;
      oval(dx + Math.cos(a) * r, dy + Math.sin(a) * r, 8, 6, light);
    }
    oval(dx, dy, 7, 7, main);
  };
  const bird = (dx: number, dy: number) => {
    oval(dx, dy, 15, 9);
    tri(dx + 5, dy - 2, dx + 12, dy + 1, dx + 5, dy + 3, light);
    oval(dx + 3, dy - 2, 2, 2, shade);
    line(dx - 3, dy, dx - 10, dy - 5 - 8 * u + wave, shade);
  };
  switch (id) {
    case 1: // Crown window
      line(-16, 11, -16, -9, shade, 5); line(16, 11, 16, -9, shade, 5);
      ring(0, -8, 34, 24, main);
      for (let i = 0; i < 5; i++) leaf(-18 + i * 9, -15 - Math.sin(i / 4 * Math.PI) * 7 - u * 3);
      if (u) flower(0, -4, 5, 6);
      break;
    case 2: // Basket and birds
      oval(0, 7, 36, 12, shade); oval(0, 3, 37, 8, main);
      for (let i = -2; i <= 2; i++) line(i * 6 - 3, 2, i * 6 + 2, 10, light, 1);
      for (let i = 0; i < 3; i++) bird(-12 + i * 12 + (i - 1) * u * 12, -3 - u * (8 + i * 4) + wave);
      break;
    case 3: // Leaves lead into a niche
      for (let i = 0; i < 5; i++) {
        leaf(-18 + i * 9, 8 - i * 5 + wave * u);
      }
      ring(0, 0, 28 + u * 9, 28, shade);
      break;
    case 4: // Nestlings
      oval(0, 7, 37, 13, shade);
      for (let i = -1; i <= 1; i++) bird(i * 11, -2 - u * (5 + i % 2 * 3) + wave);
      break;
    case 5: // Daisy crescent
      for (let i = 0; i < 5; i++) {
        const a = i / 4 * Math.PI;
        flower(Math.cos(a) * 17, -Math.sin(a) * (12 + u * 4), 5, 4);
      }
      break;
    case 6: // Dandelion seeds
      line(0, 11, 0, -4, shade, 3);
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4, r = 10 + u * (7 + i);
        line(0, -6, Math.cos(a) * r, -6 + Math.sin(a) * r, light, 1);
        oval(Math.cos(a) * r, -6 + Math.sin(a) * r, 4, 4, light);
      }
      break;
    case 7: // Sand curtain
      line(-19, -15, 19, -15, shade, 5);
      for (let i = 0; i < 6; i++) {
        const dx = -15 + i * 6;
        line(dx, -12, dx + 2, 9 - u * (i % 3) * 5, main, 2);
        oval(dx + 2, 11 - u * (i % 3) * 5, 3, 3, light);
      }
      break;
    case 8: // Palm on an oasis island
      oval(0, 9, 37, 8, light); line(-2, 7, 2, -11, shade, 4);
      for (let i = -2; i <= 2; i++) {
        line(2, -11, i * 8, -14 + Math.abs(i) * 3 + u * wave, main, 3);
      }
      oval(3, -9, 6, 6, shade);
      break;
    case 9: // Mirror frame
      tri(-17, 10, 0, -18, 17, 10, shade);
      tri(-13, 7, 0, -13, 13, 7, main);
      line(-7, 4, 3 + u * 5, -7, light, 3);
      break;
    case 10: // Dragonfly figure eight
      ring(-9, 0, 17, 13, main); ring(9, 0, 17, 13, light);
      oval(u * 10, -5 + wave, 11, 3, shade);
      oval(u * 10 - 3, -8 + wave, 10, 3, light);
      break;
    case 11: // Dust fan
      for (let i = -2; i <= 2; i++) {
        line(0, 9, i * 7, -13 + Math.abs(i) * 2 - u * 3, main, 2);
        oval(i * 7, -13 + Math.abs(i) * 2 - u * 3, 4, 4, light);
      }
      oval(0, 10, 15, 5, shade);
      break;
    case 12: // Pillar crown
      g.fillStyle(shade, alpha).fillRoundedRect(x - 9, y - 10, 18, 23, 3);
      for (let i = -1; i <= 1; i++) line(i * 5, -7, i * 5, 9, main, 2);
      oval(0, -11 - u * 3, 29, 7, light);
      break;
    case 13: // Bubble ring
      ring(0, 0, 30 + u * 5, 23, main); ring(0, 0, 22, 16, light);
      oval(-9, -7 + wave, 6, 4, light);
      break;
    case 14: // Air bell
      oval(0, -2, 31, 24, main); oval(0, 8, 33, 5, shade);
      oval(-6, -8, 9, 5, light);
      if (u) ring(0, 3, 16, 8, light);
      break;
    case 15: // Fan coral
      for (let i = -2; i <= 2; i++) {
        line(0, 11, i * 7, -13 + Math.abs(i) * 3, main, 3);
        oval(i * 7, -13 + Math.abs(i) * 3, 5, 6, light);
      }
      break;
    case 16: // Harp arch
      ring(0, -1, 34, 28, main);
      for (let i = -2; i <= 2; i++) line(i * 5, -10 + Math.abs(i), i * 5, 10, light, 1);
      break;
    case 17: // Lantern fish
      for (let i = -1; i <= 1; i++) {
        const dx = i * 12 + u * i * 4, dy = Math.abs(i) * 4 + wave;
        oval(dx, dy, 13, 7, main); tri(dx - 5, dy, dx - 10, dy - 4, dx - 10, dy + 4, light);
        oval(dx + 3, dy - 1, 2, 2, shade);
      }
      break;
    case 18: // Conch horn
      oval(-3, 1, 25, 20, main);
      tri(0, -4, 16, -14 - u * 3, 12, 9, light);
      ring(-6, 1, 12, 10, shade); oval(-6, 1, 4, 4, light);
      break;
    case 19: // Skate mark
      line(-17, 7, 7, 7, main, 3); line(-13, 11, 15, 11, light, 2);
      tri(0, 4, 6, -7 - u * 4, 12, 4, main);
      break;
    case 20: // Snow cushions
      for (let i = -1; i <= 1; i++) {
        oval(i * 12, 5 - Math.abs(i) * 2, 17, 9, main);
        oval(i * 12 - 2, 2 - Math.abs(i) * 2, 10, 4, light);
      }
      break;
    case 21: // Ice key
      ring(-8, -4, 14, 14, light);
      line(-1, -3, 13, 8, main, 3); line(7, 3, 12, -2, main); line(11, 6, 16, 1, main);
      break;
    case 22: // Echo zigzag
      for (let i = 0; i < 3; i++) {
        const dx = -16 + i * 12;
        line(dx, 6 - i * 5, dx + 8, -2 - i * 5, light, 3);
      }
      break;
    case 23: // Sleeping animal in the snow
      oval(0, 3, 34, 16, main); oval(10, -1, 15, 13, light);
      line(7, -1, 12, 0, shade); tri(7, -7, 10, -15, 14, -6, main);
      break;
    case 24: // Ice ledge
      tri(-18, 8, -6, -12, 0, 8, main); tri(-4, 8, 7, -15, 18, 8, light);
      line(-13, 8, 14, 8, shade);
      break;
    case 25: // Cloud ring
      ring(0, -2, 34 + u * 4, 19, main);
      for (let i = -1; i <= 1; i++) oval(i * 9, 8, 16, 7, light);
      break;
    case 26: // Kite and its ribbons
      tri(0, -17, -12, -3, 0, 12, main); tri(0, -17, 12, -3, 0, 12, light);
      line(0, 12, 7 + u * 4, 18, shade); line(7 + u * 4, 18, 13, 23, shade);
      break;
    case 27: // Organ ring
      for (let i = -1; i <= 1; i++) {
        line(i * 9, 10, i * 9, -11 - (1 - Math.abs(i)) * 5, main, 4);
        ring(i * 9, -11 - (1 - Math.abs(i)) * 5 - u * 3, 9, 4, light);
      }
      break;
    case 28: // Weather vane
      line(0, 12, 0, -15, shade, 3); line(-17, -9, 17, -9, main);
      tri(4, -15, 18, -9, 4, -3, light);
      break;
    case 29: // Lower cloud bank
      for (let i = -1; i <= 1; i++) oval(i * 11, 5 - Math.abs(i) * 2, 18, 10, main);
      line(-15, 10, 16, 10, light);
      break;
    case 30: // Funnel through the second crack
      ring(0, -11, 36, 11, light);
      for (let i = 0; i < 3; i++) ring(0, -4 + i * 7, 26 - i * 7, 7, main);
      break;
  }
}
