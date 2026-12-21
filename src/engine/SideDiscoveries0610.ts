import type Phaser from 'phaser';
import type { LevelData } from '../data/levels';
import { PEARL_DIVE_PATH } from '../data/levels/pearlDiveRoute';
import { COURTYARD_AWNINGS, COOLING_LEDGE, CRATER_RINGS, TIDAL_SHELLS } from './MiddleWorldScenes';
import { PARCEL_LABEL, PARCEL_STACK } from './ParcelRoute';
import { PISTON_STAMP, PISTONS } from './PistonHall';
import { middleLandmarkPoses } from './MiddleMovingLandmarks';

export type DiscoveryPoint = { x: number; y: number; width: number; kind: 'land' | 'near' | 'moving';
  lowY?: number; raft?: 0 | 1 };
type Point = DiscoveryPoint;
type Finish = 'hold' | 'turn' | 'jump' | 'touch';
export interface SideDiscoveryPlan {
  id: number;
  first: Point;
  last: Point;
  via: Point[];
  finish: Finish;
}

const land = (x: number, y: number, width: number): Point => ({ x, y, width, kind: 'land' });
const near = (x: number, y: number): Point => ({ x, y, width: 42, kind: 'near' });
const moving = (x: number, y: number, width: number, lowY: number): Point =>
  ({ x, y, width, lowY, kind: 'moving' });

// Each discovery has its own finishing gesture. It is always optional.
const FINISH: Record<number, Finish> = {
  31: 'jump', 32: 'hold', 33: 'jump', 34: 'turn', 35: 'hold', 36: 'hold',
  37: 'hold', 38: 'jump', 39: 'turn', 40: 'jump', 41: 'turn', 42: 'hold',
  43: 'touch', 44: 'touch', 45: 'jump', 46: 'hold', 47: 'jump', 48: 'hold',
  49: 'touch', 50: 'jump', 51: 'turn', 52: 'hold', 53: 'turn', 54: 'hold',
  55: 'hold', 56: 'touch', 57: 'hold', 58: 'hold', 59: 'jump', 60: 'hold',
};

/** Points refer to actual stage surfaces or to the existing special objects. */
export function sideDiscoveryPlan(level: LevelData): SideDiscoveryPlan | undefined {
  const finish = FINISH[level.id];
  if (!finish) return;
  let first: Point | undefined, last: Point | undefined;
  const via: Point[] = [];
  switch (level.id) {
    case 32: first = land(1300, 430, 110); last = land(1548, 480, 36); break;
    case 38: {
      const [a, b] = COURTYARD_AWNINGS.map(c => c.awning);
      // The courtyards open their awnings only after a real landing below.
      first = land(1650, 760, 90);
      via.push(land(a.x, a.y, a.width), land(3010, 780, 90));
      last = land(b.x, b.y, b.width); break;
    }
    case 43: first = near(PEARL_DIVE_PATH[0].x, PEARL_DIVE_PATH[0].y);
      via.push(near(PEARL_DIVE_PATH[3].x, PEARL_DIVE_PATH[3].y));
      last = near(PEARL_DIVE_PATH[5].x, PEARL_DIVE_PATH[5].y); break;
    case 44: first = near(TIDAL_SHELLS[0].x, TIDAL_SHELLS[0].y);
      for (const i of [2, 4, 7]) via.push(near(TIDAL_SHELLS[i].x, TIDAL_SHELLS[i].y));
      last = near(TIDAL_SHELLS[9].x, TIDAL_SHELLS[9].y); break;
    case 49: first = land(PARCEL_STACK.x, PARCEL_STACK.top, PARCEL_STACK.width);
      last = near(PARCEL_LABEL.x, PARCEL_LABEL.y); break;
    case 50: first = land(PISTON_STAMP.x, PISTON_STAMP.y, PISTON_STAMP.width);
      for (const p of PISTONS.slice(0, 2)) via.push(moving(p.x, p.top, p.width, p.top - 34));
      last = moving(PISTONS[2].x, PISTONS[2].top, PISTONS[2].width, PISTONS[2].top - 34); break;
    case 55:
      // The basalt crust cools only after landing on the upstream bank.
      first = land(2300, 410, 120);
      via.push(land(COOLING_LEDGE.x, COOLING_LEDGE.top, COOLING_LEDGE.width));
      last = land(2800, 540, 150); break;
    case 56:
      first = { ...moving(10000, 650, 78, 648), raft: 0 };
      last = { ...moving(10000, 674, 70, 672), raft: 1 }; break;
    case 58: {
      const a = CRATER_RINGS[0], b = CRATER_RINGS[4];
      for (const r of CRATER_RINGS.slice(1, 4)) via.push(land(r.x, r.y, r.width));
      first = land(a.x, a.y, a.width); last = land(b.x, b.y, b.width); break;
    }
    default: {
      const targets = level.stageEvents?.[0]?.targets;
      if (!targets || targets.length < 2) return;
      const a = targets[0], b = targets[targets.length - 1];
      first = land(a.x, a.y - a.h / 2, a.w);
      last = land(b.x, b.y - b.h / 2, b.w);
    }
  }
  return { id: level.id, first, last, via, finish };
}

export interface SideDiscoveryState {
  opened: boolean;
  finished: boolean;
  next: number;
  hold: number;
  direction: number;
  age: number;
  openAge: number;
  clock: number;
}
export const initialSideDiscovery = (): SideDiscoveryState =>
  ({ opened: false, finished: false, next: 0, hold: 0, direction: 0, age: 0, openAge: 0, clock: 0 });

/** Uses the same game-time pose as the two playable rafts. */
export function resolveSidePoint(point: Point, clock: number): Point {
  if (point.raft === undefined) return point;
  const pose = middleLandmarkPoses(56, clock, -1)[point.raft];
  return { ...point, x: pose.x, y: pose.top, lowY: pose.top };
}

export function touchesDiscovery(point: Point, body: Phaser.Physics.Arcade.Body, clock = 0): boolean {
  if (!body.enable) return false;
  point = resolveSidePoint(point, clock);
  if (point.kind === 'near') {
    return Math.hypot(body.center.x - point.x, body.center.y - point.y) < point.width;
  }
  const grounded = body.blocked.down || body.touching.down;
  const horizontal = body.right >= point.x - point.width / 2 && body.left <= point.x + point.width / 2;
  const low = point.lowY ?? point.y;
  return !!grounded && horizontal && body.bottom >= low - 4 && body.bottom <= point.y + 4;
}

/** All timing uses game delta. A finish is emitted only once per attempt. */
export function advanceSideDiscovery(plan: SideDiscoveryPlan, state: SideDiscoveryState,
  body: Phaser.Physics.Arcade.Body, delta: number): { state: SideDiscoveryState; finished: boolean; opened: boolean } {
  if (!body.enable) return { state, finished: false, opened: false };
  const dt = Math.max(0, delta);
  const clock = state.clock + dt;
  if (state.finished) return { state: { ...state, age: state.age + dt, clock }, finished: false, opened: false };
  const opened = !state.opened && touchesDiscovery(plan.first, body, clock);
  if (!state.opened) return {
    state: { ...state, opened, clock }, finished: false, opened,
  };
  const openAge = state.openAge + dt;
  if (state.next < plan.via.length) {
    const next = state.next + (touchesDiscovery(plan.via[state.next], body, clock) ? 1 : 0);
    return { state: { ...state, next, openAge: next === state.next ? openAge : 0, clock }, finished: false, opened: false };
  }
  const atLast = touchesDiscovery(plan.last, body, clock);
  const direction = Math.abs(body.velocity.x) > 20 ? Math.sign(body.velocity.x) : 0;
  let hold = 0, lastDirection = 0, finished = false;
  if (atLast) {
    if (plan.finish === 'touch') {
      finished = true;
    } else if (plan.finish === 'hold') {
      hold = Math.abs(body.velocity.x) < 30 && Math.abs(body.velocity.y) < 100 ? state.hold + dt : 0;
      finished = hold >= 500;
    } else if (plan.finish === 'turn') {
      lastDirection = direction || state.direction;
      finished = direction !== 0 && state.direction !== 0 && direction !== state.direction;
    } else {
      finished = !body.blocked.down && !body.touching.down && body.velocity.y < -100 &&
        body.bottom <= plan.last.y + 8;
    }
  } else if (plan.finish === 'jump' && state.hold > 0) {
    finished = !body.blocked.down && !body.touching.down && body.velocity.y < -100 &&
      Math.abs(body.center.x - plan.last.x) <= plan.last.width / 2 + 55 &&
      Math.abs(body.bottom - plan.last.y) < 70;
  }
  // Arm a jump while standing on the final surface, then observe the lift-off.
  if (plan.finish === 'jump' && atLast) hold = 1;
  return { state: { opened: true, finished, next: state.next, hold, direction: lastDirection, age: 0, openAge, clock }, finished, opened: false };
}

const ink = 0x56434a, cream = 0xffe6ae, gold = 0xf2ba62, leaf = 0x80b77b;
type G = Phaser.GameObjects.Graphics;

/** A little illustrated object at the side route, with a lasting response after the finish. */
export function drawSideDiscovery(g: G, plan: SideDiscoveryPlan, state: SideDiscoveryState, time: number): void {
  const { id } = plan;
  const first = resolveSidePoint(plan.first, state.clock), last = resolveSidePoint(plan.last, state.clock);
  const wave = Math.sin(time / 300);
  const progress = state.finished ? Math.min(1, state.age / 650) : 0;
  const drawAt = (point: Point, complete: boolean, scale: number) => {
    const x = point.x, y = point.kind === 'near' ? point.y : point.y - 27;
    const oval = (dx: number, dy: number, w: number, h: number, color: number) =>
      g.fillStyle(color).fillEllipse(x + dx * scale, y + dy * scale, w * scale, h * scale);
    const line = (ax: number, ay: number, bx: number, by: number, color: number, width = 2) =>
      g.lineStyle(width * scale, color).lineBetween(x + ax * scale, y + ay * scale, x + bx * scale, y + by * scale);
    const ring = (dx: number, dy: number, w: number, h: number, color: number) =>
      g.lineStyle(2 * scale, color).strokeEllipse(x + dx * scale, y + dy * scale, w * scale, h * scale);
    const tri = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number, color: number) =>
      g.fillStyle(color).fillTriangle(x + ax * scale, y + ay * scale, x + bx * scale, y + by * scale,
        x + cx * scale, y + cy * scale);
    const leaflet = (dx: number, dy: number, color: number) => {
      oval(dx, dy, 19, 8, color); line(dx - 6, dy + 1, dx + 6, dy - 1, ink, 1);
    };
    const flower = (dx: number, dy: number, color: number) => {
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * 2 / 5;
        oval(dx + 7 * Math.cos(a), dy + 7 * Math.sin(a), 9, 8, color);
      }
      oval(dx, dy, 7, 7, cream);
    };
    const shell = (dx: number, dy: number, color: number) => {
      oval(dx, dy, 32, 16, ink); oval(dx, dy - 2, 29, 15, color);
      for (let i = -2; i <= 2; i++) line(dx, dy + 4, dx + i * 5, dy - 7, cream, 1);
    };
    switch (id) {
      case 31: // Acorn at the fork, a vine curls around its cap.
        line(-16, 13, 16, 13, ink, 4); oval(0, 0, 21, 28, 0xb77b46);
        oval(0, -9, 26, 10, ink); oval(0, -11, 23, 8, gold);
        line(1, -14, 5, -20, ink); leaflet(11, -17, leaf);
        if (complete) { line(0, 13, 0, 22, ink); leaflet(-9, 19, leaf); } break;
      case 32: // Nest in the canopy
        oval(0, 9, 40, 12, 0x815b44); oval(0, 6, 34, 10, 0xc68a56);
        for (let i = -1; i <= 1; i++) oval(i * 9, 0, 8, 12, i ? cream : 0xa5d6cd);
        leaflet(-16, 5, leaf);
        if (complete) {
          for (const s of [-1, 1]) {
            line(s * 5, -11, s * 13, -17, cream, 3);
            line(s * 13, -17, s * 19, -13 + wave * 2, cream, 3);
          }
        } break;
      case 33: // A honeycomb grows from the firefly cluster.
        for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
          const dx = (i - 1) * 11 + j * 5, dy = j * 10 - 5;
          oval(dx, dy, 13, 12, ink); oval(dx, dy - 1, 10, 9, gold);
        }
        if (complete) oval(18, 8, 5, 5, cream); break;
      case 34: // Paired winged seeds
        for (const side of [-1, 1]) {
          const dy = complete ? side * 5 : 0;
          line(side * 4, dy, side * 18, -9 + dy + wave * 2, cream, 3);
          oval(side * 6, dy, 9, 13, gold); leaflet(side * 14, -8 + dy, leaf);
        } break;
      case 35: // Hollow trunk and falling acorns
        oval(0, 0, 39, 27, 0x98633e); oval(-11, 1, 13, 21, ink);
        for (let i = 0; i < 3; i++) oval(-1 + 8 * i, complete ? 9 + i * 2 : -7 + i * 5, 7, 9, gold);
        break;
      case 36: // Village lookout between branches
        line(-17, 12, -17, -11, ink, 4); line(17, 12, 17, -11, ink, 4);
        line(-17, 1, 17, 1, gold, 3); tri(-22, -9, 0, -22, 22, -9, leaf);
        oval(0, -5, 14, 10, cream);
        if (complete) { line(0, -21, 0, -32, ink); tri(0, -32, 13, -28 + wave * 2, 0, -25, gold); } break;
      case 37: // Fountain spray
        oval(0, 11, 40, 9, ink); oval(0, 8, 35, 7, 0x7ccbd3);
        for (let i = -1; i <= 1; i++) {
          const top = -13 + Math.abs(i) * 5 - (complete ? 7 : 0);
          line(0, 5, i * 13, top, 0xa8e4df);
          oval(i * 13, top, 5, 7, cream);
        } break;
      case 38: // Striped awning and an open window
        oval(0, 8, 35, 7, ink); line(-14, 7, -14, -8, ink); line(14, 7, 14, -8, ink);
        tri(-19, -6, -12, -18, 0, -6, 0x62aaba); tri(-6, -6, 0, -18, 7, -6, cream);
        tri(0, -18, 12, -18, 20, -6, 0x62aaba);
        if (complete) { oval(0, 1, 13, 10, gold); line(0, -4, 0, 6, ink); } break;
      case 39: // Bubble in the inspection glass
        ring(0, 0, 32, 32, ink); ring(0, 0, 26, 26, gold);
        oval(complete ? 7 : -4, complete ? -5 : 4, 10, 11, 0xa6e3dd);
        oval(-5, -7, 6, 3, cream); break;
      case 40: // Soot bird emerges from a chimney
        oval(0, 10, 28, 8, 0x936b55); line(-9, 10, -9, -1, ink, 3);
        oval(0, -4, 23, 15, ink); oval(10, -10, 11, 11, ink);
        tri(14, -10, 23, -7, 14, -5, gold); oval(11, -12, 3, 3, cream);
        if (complete) tri(-4, -5, -20, -17, 0, -11, 0x8c8290); break;
      case 41: // Bakery cart
        oval(-12, 11, 9, 9, ink); oval(12, 11, 9, 9, ink);
        line(-18, 4, 18, 4, ink, 5); oval(0, -1, 31, 12, 0xa7744b);
        for (let i = -1; i <= 1; i++) oval(i * 9, -8, 12, 9, gold);
        if (complete) { line(-15, -15, 15, -15, cream, 3); ring(0, -20, 10, 5, gold); } break;
      case 42: // Bell on a balcony
        line(0, -19, 0, -13, ink); oval(0, -3, 22, 23, gold);
        oval(0, 5, 30, 8, ink); oval(0, 3, 27, 6, cream); oval(wave * 3, 10, 6, 6, ink);
        if (complete) { ring(0, -3, 39 + wave * 2, 32, gold); } break;
      case 43: // Pearl shell
        shell(0, 4, 0xe59a88); oval(0, complete ? -11 : -5, 13, 13, cream);
        oval(-3, complete ? -14 : -8, 5, 4, 0xffffff);
        if (complete) ring(0, -11, 22, 22, cream); break;
      case 44: // Two shells make a wave
        shell(-11, 3, 0xe59986); shell(11, -3, 0xf1ad8c);
        if (complete) ring(0, 8, 41, 8, 0xa8ded9); break;
      case 45: // Coconut on its water ring
        ring(0, 12, 38, 7, 0xa1d8d0); oval(0, 0, 25, 25, 0x886141);
        oval(-5, -5, 13, 9, 0xbd9461); oval(5, 1, 4, 4, ink);
        if (complete) { ring(0, 14, 49, 9, cream); oval(-17, -5, 4, 7, cream); } break;
      case 46: // Birds open the view to the grotto
        oval(0, 7, 34, 13, ink); oval(0, 6, 28, 11, 0xa87e63);
        for (const s of [-1, 1]) {
          const dy = complete ? -10 : 0;
          line(s * 5, -6 + dy, s * 12, -11 + dy, cream, 3);
          line(s * 12, -11 + dy, s * 19, -7 + dy + wave * 2, cream, 3);
        } break;
      case 47: // Crab claw and treasure
        oval(0, 2, 24, 13, 0xdf805d);
        for (const s of [-1, 1]) {
          line(s * 8, 0, s * 17, -9, ink, 3); oval(s * 19, -10, 10, 10, 0xdf805d);
          tri(s * 19, -11, s * 24, -18, s * 16, -16, gold);
        } if (complete) oval(0, 9, 9, 5, gold); break;
      case 48: // Buoy
        oval(0, 9, 28, 8, 0x619ba9); line(0, 7, 0, -15, ink, 3);
        tri(0, -15, 14, -10 + wave * 2, 0, -6, gold); oval(0, 2, 16, 13, 0xe68565);
        if (complete) ring(0, 12, 38, 8, cream); break;
      case 49: // Parcel label
        oval(0, 7, 31, 8, ink); tri(-14, -10, 9, -14, 16, 5, gold);
        tri(-14, -10, 16, 5, -13, 7, cream); line(-8, -4, 8, -7, ink); line(-8, 0, 4, -3, ink);
        if (complete) oval(8, 3, 9, 9, 0xcc7156); break;
      case 50: // Three piston stamp
        for (let i = -1; i <= 1; i++) {
          line(i * 11, 10, i * 11, -4 - (complete ? (i + 1) * 3 : 0), ink, 4);
          oval(i * 11, -4 - (complete ? (i + 1) * 3 : 0), 11, 7, gold);
        } break;
      case 51: // Steam valve
        oval(0, 0, 26, 26, ink); ring(0, 0, 21, 21, gold);
        for (let i = 0; i < 4; i++) {
          const a = i * Math.PI / 2; line(0, 0, Math.cos(a) * 9, Math.sin(a) * 9, cream);
        }
        if (complete) { oval(0, 0, 7, 7, gold); ring(0, -19, 17 + wave * 2, 7, cream); } break;
      case 52: // Basket lift
        line(-14, -15, -14, 4, ink); line(14, -15, 14, 4, ink); line(-14, -15, 14, -15, gold);
        oval(0, 7, 32, 11, 0x9b7758);
        for (let i = -1; i <= 1; i++) line(i * 7, 2, i * 7, 10, cream);
        if (complete) oval(0, -9, 8, 8, gold); break;
      case 53: // Rotating service bridge
        oval(0, 8, 37, 10, ink); ring(0, 6, 29, 7, gold);
        line(-15, 1, 15, 1, cream, 4); oval(0, 0, 9, 9, gold);
        if (complete) ring(0, 2, 40, 15, cream); break;
      case 54: // Press stamps the parcel
        line(-16, -15, -16, 10, ink, 4); line(16, -15, 16, 10, ink, 4);
        line(-16, -15, 16, -15, ink, 4); oval(0, complete ? 2 : -6, 24, 8, gold);
        oval(0, 10, 31, 7, 0xb97852); break;
      case 55: // Cooling basalt
        oval(0, 5, 38, 14, ink); oval(0, 2, 34, 10, 0x79616a);
        line(-11, 1, -3, 4, complete ? cream : gold); line(-3, 4, 10, -1, complete ? cream : gold); break;
      case 56: // Raft crossing
        for (let i = -1; i <= 1; i++) line(i * 10 - 4, -3, i * 10 + 3, 8, gold, 4);
        line(-18, 4, 18, 4, ink, 3); ring(0, 12, 39, 6, 0xf2a36d);
        if (complete) ring(0, 15, 49, 8, cream); break;
      case 57: // Crystal chamber
        for (let i = -1; i <= 1; i++) {
          const x = i * 10, h = i ? -11 : -20;
          tri(x - 6, 7, x - 4, h, x + 5, 7, i ? 0xb990bc : 0xf2ab84);
          line(x - 4, h, x + 1, 3, cream);
        } break;
      case 58: // Singing stone ring
        ring(0, 0, 38, 15, ink); ring(0, -2, 32, 11, gold);
        if (complete) ring(0, -10, 38 + wave * 5, 15, cream); break;
      case 59: // Petrified blossom
        line(0, 13, 0, -3, ink, 3); leaflet(-8, 7, 0xb98d73);
        flower(0, -6, complete ? gold : 0xb98d73); break;
      case 60: // Crater lookout
        tri(-20, 10, -6, -10, 0, 10, ink); tri(-4, 10, 8, -16, 20, 10, 0x86616a);
        line(8, -16, 8, -24, cream); tri(8, -24, 21, -19 + wave * 2, 8, -15, gold);
        if (complete) { oval(-9, -19, 12, 12, gold); ring(-9, -19, 21, 21, cream); } break;
    }
  };
  drawAt(first, state.opened, 0.9);
  for (const [i, point] of plan.via.entries()) drawAt(point, i < state.next, 0.7);
  drawAt(last, state.finished, 1.2);
  if (state.opened && !state.finished) {
    const x = last.x, y = last.kind === 'near' ? last.y : last.y - 52;
    const p = Math.min(1, state.hold / 500);
    g.lineStyle(2, gold, 0.75).strokeEllipse(x, y, 22 + p * 12, 8 + p * 5);
    if (state.next === plan.via.length) {
      const arrow = (ax: number, ay: number, bx: number, by: number) =>
        g.lineStyle(2, cream, 0.95).lineBetween(x + ax, y + ay, x + bx, y + by);
      if (plan.finish === 'jump') {
        arrow(-5, -12, 0, -19); arrow(0, -19, 5, -12);
      } else if (plan.finish === 'turn') {
        arrow(-8, -14, 8, -14); arrow(-8, -14, -3, -19); arrow(8, -14, 3, -19);
      } else if (plan.finish === 'hold') {
        g.lineStyle(2, cream, 0.95).strokeEllipse(x, y - 15, 11, 11);
        arrow(0, -15, 0, -19); arrow(0, -15, 3, -13);
      }
    }
    const from = state.next ? plan.via[state.next - 1] : first;
    const to = plan.via[state.next] ?? last;
    const t = Math.min(1, state.openAge / 850);
    const px = from.x + (to.x - from.x) * t;
    const py = from.y + (to.y - from.y) * t - 32 - Math.sin(t * Math.PI) * 28;
    if (t < 1) g.fillStyle(cream, 0.85).fillCircle(px, py, 4);
  }
  if (state.finished && progress < 1) {
    const x = last.x, y = last.kind === 'near' ? last.y : last.y - 27;
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      g.fillStyle(cream, 1 - progress).fillCircle(x + Math.cos(a) * progress * 42,
        y + Math.sin(a) * progress * 25, 3 * (1 - progress));
    }
  }
}
