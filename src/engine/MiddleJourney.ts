import type Phaser from 'phaser';
import type { LevelData, Platform } from '../data/levels';

export type JourneyAction = 'jump' | 'land' | 'pause' | 'turn' | 'pass';
export interface JourneySite {
  id: number;
  x: number;
  y: number;
  action: JourneyAction;
}

// A fixed piece of the main terrain anchors each scene. The chosen sites are
// separate from the optional contact routes in WorldScenes0610.
const SITES: readonly [number, JourneyAction][] = [
  [3150, 'jump'], [2200, 'land'], [2400, 'jump'], [5100, 'turn'], [3400, 'jump'], [5800, 'pause'],
  [2255, 'land'], [3400, 'land'], [3600, 'jump'], [2800, 'jump'], [3000, 'turn'], [2450, 'pause'],
  [2540, 'pass'], [2480, 'turn'], [5270, 'land'], [7100, 'land'], [12000, 'jump'], [10050, 'pass'],
  [2800, 'pass'], [1280, 'land'], [2300, 'jump'], [3950, 'land'], [5000, 'turn'], [5000, 'pause'],
  [2180, 'land'], [12200, 'jump'], [3230, 'pause'], [1770, 'land'], [6400, 'pause'], [7350, 'land'],
];

function isGround(p: Platform) {
  return p.w >= 65 && p.h >= 40 && !p.crumble && !p.type.startsWith('platform_') &&
    !['lava', 'water', 'pipe', 'pipe_top', 'hidden', 'brick', 'brick_multi', 'brick_secret'].includes(p.type);
}

/** Resolve to an actual permanent surface, even where a stepped profile has gaps. */
export function journeySite(level: LevelData): JourneySite | undefined {
  const spec = SITES[level.id - 31];
  if (!spec) return;
  const [preferred, action] = spec;
  const candidates = level.platforms.filter(isGround).map(p => {
    const inset = Math.min(45, p.w / 4);
    const x = Math.max(p.x - p.w / 2 + inset, Math.min(p.x + p.w / 2 - inset, preferred));
    return { x, y: p.y - p.h / 2, distance: Math.abs(x - preferred) };
  }).sort((a, b) => a.distance - b.distance ||
    // At the maintenance stamp in 9-2 the lower basement and roof overlap
    // the playable middle floor in x.
    (level.id === 50 ? Math.abs(a.y - 820) - Math.abs(b.y - 820) : b.y - a.y));
  const surface = candidates[0];
  return surface && { id: level.id, x: surface.x, y: surface.y, action };
}

export interface JourneyState {
  airborne: boolean;
  direction: number;
  held: number;
  age: number | null;
}

export const initialJourney = (): JourneyState => ({ airborne: false, direction: 0, held: 0, age: null });

/** A landing counts only on the marked surface itself, not on terrain above it. */
export const JOURNEY_LAND_TOLERANCE_PX = 4;

/** A response is earned from the real player body. Age and holds use game time. */
export function advanceJourney(
  site: JourneySite, state: JourneyState, body: Phaser.Physics.Arcade.Body, delta: number,
): { state: JourneyState; earned: boolean } {
  const dt = Math.max(0, delta);
  if (!body.enable) return { state, earned: false };
  if (state.age !== null) return { state: { ...state, age: state.age + dt }, earned: false };
  const x = body.center.x;
  const near = Math.abs(x - site.x) <= 135 && Math.abs(body.bottom - site.y) < 220;
  // Falling toward the band counts as airborne, so a landing on the first
  // near frame still earns. Any grounded frame clears it again.
  if (!near) return { state: { ...initialJourney(), airborne: !body.blocked.down && !body.touching.down }, earned: false };
  const grounded = body.blocked.down || body.touching.down;
  const direction = Math.abs(body.velocity.x) > 20 ? Math.sign(body.velocity.x) : 0;
  const held = grounded && Math.abs(body.velocity.x) < 15 ? state.held + dt : 0;
  const earned = site.action === 'jump' ? !grounded && body.velocity.y < -100
    : site.action === 'land' ? state.airborne && grounded && Math.abs(body.bottom - site.y) < JOURNEY_LAND_TOLERANCE_PX
    : site.action === 'pause' ? held >= 500
    : site.action === 'turn' ? direction !== 0 && state.direction !== 0 && direction !== state.direction
    : x >= site.x;
  return {
    state: { airborne: !grounded, held, direction: direction || state.direction, age: earned ? 0 : null },
    earned,
  };
}

type Graphics = Phaser.GameObjects.Graphics;
const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** Draw behind the player and terrain. Every shape stays attached to real ground. */
export function drawJourney(g: Graphics, site: JourneySite, state: JourneyState, time: number): void {
  const { x, y, id } = site;
  const t = state.age === null ? 0 : clamp(state.age / 900);
  const u = t * t * (3 - 2 * t);
  const wave = Math.sin(time / 330);
  const dark = 0x56443c, gold = 0xffdf91, cream = 0xffedc2;
  const line = (ax: number, ay: number, bx: number, by: number, color: number, w = 3, a = 1) =>
    g.lineStyle(w, color, a).lineBetween(x + ax, y + ay, x + bx, y + by);
  const oval = (dx: number, dy: number, w: number, h: number, color: number, a = 1) =>
    g.fillStyle(color, a).fillEllipse(x + dx, y + dy, w, h);
  const ring = (dx: number, dy: number, w: number, h: number, color: number, a = 1) =>
    g.lineStyle(3, color, a).strokeEllipse(x + dx, y + dy, w, h);
  const box = (dx: number, dy: number, w: number, h: number, c: number) =>
    g.fillStyle(c).fillRoundedRect(x + dx, y + dy, w, h, 5);
  const leaf = (dx: number, dy: number, c: number) => {
    oval(dx, dy, 24, 10, c);
    line(dx - 7, dy + 2, dx + 7, dy - 2, gold, 1, 0.65);
  };
  const sparks = (cx: number, cy: number, color: number) => {
    if (!u) return;
    for (let i = 0; i < 7; i++) {
      const angle = i * Math.PI * 2 / 7;
      oval(cx + Math.cos(angle) * (12 + 37 * u), cy + Math.sin(angle) * (8 + 27 * u),
        5, 5, color, 0.9 - u * 0.55);
    }
  };

  // The small marks invite a movement without adding another required gate.
  // They sit just above the actual ground, behind the player and terrain.
  if (state.age === null) {
    const glow = 0.48 + 0.12 * wave;
    switch (site.action) {
      case 'jump':
        line(-8, -15, 0, -25, gold, 2, glow);
        line(0, -25, 8, -15, gold, 2, glow);
        oval(0, -34, 4, 4, cream, glow);
        break;
      case 'land':
        ring(0, -4, 32 + wave * 3, 7, gold, glow);
        break;
      case 'pause':
        ring(0, -4, 42, 8, gold, glow);
        oval(0, -13, 4, 4, cream, glow);
        break;
      case 'turn':
        line(-18, -6, -6, -6, gold, 2, glow);
        line(-18, -6, -12, -12, gold, 2, glow);
        line(18, -6, 6, -6, gold, 2, glow);
        line(18, -6, 12, -12, gold, 2, glow);
        break;
      case 'pass':
        line(-16, -5, 16, -5, gold, 2, glow);
        break;
    }
  }

  switch (id) {
    case 31: // Root arch, shaken leaves
      line(-57, 0, -37, -56, dark, 13); line(-37, -56, 20, -69, dark, 13);
      line(20, -69, 53, -3, dark, 13);
      for (let i = 0; i < 5; i++) leaf(-39 + i * 19, -64 - Math.sin(i / 4 * Math.PI) * 13 + u * (i % 2 ? 17 : 8), 0x85ae5d);
      sparks(0, -63, gold);
      break;
    case 32: // Curtain opens onto the crown
      line(-64, 0, -64, -88, dark, 8); line(-65, -88, 65, -88, dark, 8);
      for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
        const dx = side * (9 + i * 13 + u * 19);
        leaf(dx, -75 + i % 2 * 11 + wave * 2, i % 2 ? 0x79a752 : 0x9bbd60);
      }
      sparks(0, -71, gold);
      break;
    case 33: // Light gathers into a honeycomb
      for (let i = 0; i < 8; i++) {
        const dx = -52 + i * 15, dy = -35 - 20 * Math.sin(i * 0.5 + time / 420);
        oval(dx, dy, 5, 5, gold);
        if (u) line(dx, dy, dx + 10, dy - 7, gold, 2, u);
      }
      ring(0, -53, 38 + 32 * u, 22 + 15 * u, gold, 0.45 + 0.5 * u);
      break;
    case 34: // Two winged seeds descend at different speeds
      for (let i = 0; i < 2; i++) {
        const dx = -38 + i * 73 + u * (i ? -22 : 14);
        const dy = -73 + i * 12 + u * (i ? 42 : 27);
        line(dx - 18, dy - wave * 5, dx + 18, dy + wave * 5, gold, 5);
        oval(dx, dy, 9, 15, 0xb87943);
      }
      sparks(25, -31, gold);
      break;
    case 35: // Hollow trunk and a shower of acorns
      box(-55, -58, 110, 58, 0x865b41); oval(-39, -29, 34, 48, 0x423730);
      ring(-39, -29, 35, 49, 0xc28b58);
      for (let i = 0; i < 5; i++) {
        const dx = -10 + i * 13, dy = -54 + Math.abs(Math.sin(time / 180 + i)) * 4 + u * 28;
        oval(dx, dy, 8, 11, 0xc9944f); oval(dx, dy - 4, 10, 4, dark);
      }
      break;
    case 36: // The leaf canopy opens after the sheltered pause
      line(-65, -7, 62, -7, dark, 14);
      for (let i = 0; i < 9; i++) leaf(-58 + i * 15, -72 + Math.abs(Math.sin(time / 480 + i)) * 8 + u * 13, 0xc77642);
      sparks(0, -57, 0xe7a25e);
      break;
    case 37: // Fountain jets rise
      box(-47, -11, 94, 11, 0x657a80); oval(0, -11, 85, 10, 0x6bbbc7);
      for (let i = -2; i <= 2; i++) {
        const dx = i * 15, h = (28 + (2 - Math.abs(i)) * 15) * (0.65 + 0.35 * u);
        line(0, -13, dx, -13 - h, 0x9fdae0, 3); oval(dx, -13 - h, 6, 8, cream);
      }
      break;
    case 38: // Striped awnings unfold
      for (let i = 0; i < 2; i++) {
        const dx = -57 + i * 65, w = 22 + 35 * u;
        box(dx, -68, w, 9, i ? 0x5c99ad : 0xd7757d);
        for (let j = 0; j < w - 5; j += 12) box(dx + j + 2, -68, 5, 12, cream);
        line(dx, -55, dx, -6, dark, 3);
      }
      sparks(14, -58, gold);
      break;
    case 39: // A bubble travels through the glass pipe
      box(-62, -44, 124, 17, 0x597c82); line(-56, -36, 56, -36, 0x95c6c7, 8);
      oval(-51 + 102 * u, -36, 13, 13, 0xd9f6ec);
      ring(57, -43 - u * 11, 29, 8, 0x8db8bd);
      break;
    case 40: // Chimneys release rings
      for (let i = 0; i < 3; i++) {
        const dx = -46 + i * 46, top = -34 - i * 12;
        box(dx - 10, top, 20, -top, 0x9a6e57);
        const rise = (time / 850 + i / 3) % 1;
        ring(dx + rise * 12, top - 7 - rise * (28 + 25 * u), 16 + rise * 14, 7 + rise * 5, cream, 1 - rise * 0.7);
      }
      break;
    case 41: // Market cart turns its wheels
      box(-44 + u * 13, -31, 78, 20, 0xa57951);
      for (const dx of [-28, 22]) { oval(dx + u * 13, -7, 17, 17, dark); oval(dx + u * 13, -7, 7, 7, gold); }
      sparks(0, -24, gold);
      break;
    case 42: // Laundry stretches in the gust
      line(-65, -82, 65, -78, dark, 2);
      for (let i = 0; i < 4; i++) {
        const dx = -48 + i * 29, sway = wave * (3 + 9 * u);
        g.fillStyle(i % 2 ? 0xe49583 : 0x75afbc).fillTriangle(x + dx, y - 79, x + dx + 21, y - 79, x + dx + 11 + sway, y - 53);
      }
      break;
    case 43: // Shell opens around the pearl
      oval(0, -10, 85, 17, 0xb46d67);
      oval(0, -19 - u * 14, 76, 22, 0xe79c89);
      oval(0, -16, 11 + 5 * u, 11 + 5 * u, cream); sparks(0, -20, cream);
      break;
    case 44: // Shells open along a wave
      for (let i = 0; i < 4; i++) {
        const dx = -48 + i * 32, dy = -9 - Math.sin(i * 1.2) * 6;
        oval(dx, dy, 27, 11, 0xc57870); oval(dx, dy - u * 5, 23, 8, 0xefae91);
      }
      ring(0, -5, 110, 9, cream, 0.35 + u * 0.5);
      break;
    case 45: // Coconut splash and ripples
      oval(0, -4, 76, 10, 0x67b7b6, 0.6); oval(0, -16 - u * 3, 25, 23, 0x8d6646);
      oval(-4, -20 - u * 3, 9, 8, 0xc09562);
      ring(0, -4, 37 + 64 * u, 8 + 7 * u, 0xb6ebe3); sparks(0, -15, cream);
      break;
    case 46: // Birds part over the cliff
      for (let i = 0; i < 3; i++) {
        const dx = (i - 1) * (31 + 23 * u), dy = -47 - i * 18 + wave * 3;
        line(dx - 13, dy - 5 - wave * 4, dx, dy, cream, 4);
        line(dx, dy, dx + 13, dy - 5 - wave * 4, cream, 4);
      }
      break;
    case 47: // Crab claws open and close
      oval(0, -12, 45, 20, 0xdc795b);
      for (const side of [-1, 1]) {
        line(side * 16, -12, side * 32, -26, 0xd47656, 5);
        line(side * 32, -26, side * (42 + 7 * u), -34, 0xe59869, 6);
        line(side * 32, -26, side * (44 + 5 * u), -18, 0xe59869, 6);
      }
      break;
    case 48: // Buoy and waterline
      line(0, 0, 0, -65, dark, 4); oval(0, -14 - u * 29, 32, 13, 0xf19e65);
      line(0, -16 - u * 29, 0, -38 - u * 29, cream, 3);
      ring(0, -5, 70 + 12 * wave, 9, 0x8dd3d0);
      break;
    case 49: // Package and red cord
      box(-28, -33, 56, 33, 0xaf6950); box(-4, -33, 8, 33, 0xe8a46d);
      line(-40, -36, -28 + 56 * u, -36, 0xc85645, 4);
      box(9, -25, 15, 10, cream); sparks(14, -20, gold);
      break;
    case 50: // Three piston heads travel together
      for (let i = 0; i < 3; i++) {
        const dx = -47 + i * 47, bottom = -14 - (1 - u) * (12 + 8 * Math.sin(time / 220 + i));
        box(dx - 5, -81, 10, bottom + 81, 0x879a9d); box(dx - 16, bottom, 32, 12, 0xb38a5b);
      }
      break;
    case 51: // Steam pipes
      for (let i = 0; i < 3; i++) {
        const dx = -48 + i * 48, top = -18 - i * 10;
        box(dx - 9, top, 18, -top, 0x9d7958); ring(dx, top, 22, 8, gold);
        const rise = (time / 750 + i / 3) % 1;
        oval(dx + rise * 8, top - 8 - rise * (29 + 20 * u), 12 + 9 * rise, 10 + 7 * rise, cream, (1 - rise) * 0.8);
      }
      break;
    case 52: // Opposing cages on a chain
      for (let i = 0; i < 2; i++) {
        const dx = -36 + i * 72, cy = -34 + (i ? 1 : -1) * wave * (8 + 12 * u);
        line(dx, -88, dx, cy - 15, dark, 2); box(dx - 15, cy - 15, 30, 30, 0x809397);
        line(dx - 8, cy - 10, dx - 8, cy + 10, cream, 2); line(dx + 8, cy - 10, dx + 8, cy + 10, cream, 2);
      }
      break;
    case 53: // Turntable with rotating spokes
      oval(0, -8, 110, 18, 0x667d88); ring(0, -10, 95, 14, gold);
      for (let i = 0; i < 4; i++) {
        const a = time / 500 + i * Math.PI / 2;
        line(0, -10, Math.cos(a) * 40, -10 + Math.sin(a) * 5, cream, 3);
      }
      sparks(0, -12, gold);
      break;
    case 54: // Press pauses over the parcel
      box(-46, -80, 92, 12, 0x657d89);
      box(-7, -68, 14, 33 + 18 * u, 0x8d9ea0); box(-27, -35 + 18 * u, 54, 11, 0xb68b60);
      box(-16, -12, 32, 12, 0xbf6d54);
      break;
    case 55: // Basalt cools and cracks lose their glow
      box(-49, -13, 98, 13, 0x56474b);
      line(-41, -7, -14, -9, 0xff9f50, 3, 1 - u * 0.75);
      line(-14, -9, 6, -5, 0xff9f50, 3, 1 - u * 0.75);
      line(6, -5, 38, -10, 0xff9f50, 3, 1 - u * 0.75);
      break;
    case 56: // Rafts cross on the lava
      for (let i = 0; i < 2; i++) {
        const dx = (i ? 1 : -1) * wave * (25 + u * 8);
        oval(dx, -13 - i * 18, 57, 12, 0x75554d); ring(dx, -7 - i * 18, 64, 8, 0xffb360, 0.6);
      }
      break;
    case 57: // Obsidian vents pulse
      for (let i = 0; i < 2; i++) {
        const dx = -27 + i * 54;
        box(dx - 16, -13, 32, 13, 0x56434a); ring(dx, -13, 32, 8, 0xf4a05f);
        oval(dx, -21 - (1 + wave) * (5 + 6 * u), 7, 12, 0xffad59);
      }
      break;
    case 58: // Crater rings catch the spark
      for (let i = 0; i < 4; i++) {
        const dy = -12 - i * 17;
        ring(0, dy, 44 - i * 5, 10, 0xffb268, 0.55 + u * 0.4);
      }
      oval(0, -12 - u * 50, 7, 9, cream);
      break;
    case 59: // Ash clears around the rock pillar
      box(-19, -67, 38, 67, 0x665158);
      for (let i = 0; i < 7; i++) {
        const dx = -61 + ((time / 35 + i * 19) % 122), dy = -15 - i * 8;
        line(dx, dy, dx + 15, dy - 2, 0xc99c86, 2, 0.65 * (1 - u * 0.8));
      }
      sparks(0, -63, gold);
      break;
    case 60: // Fissures light in sequence
      for (let i = 0; i < 4; i++) {
        const dx = -50 + i * 32, lit = clamp(u * 4 - i);
        line(dx, -3, dx + 8, -24, dark, 6); line(dx + 8, -24, dx + 2, -43, dark, 6);
        if (lit) { line(dx, -3, dx + 8, -24, 0xffaa57, 3, lit); line(dx + 8, -24, dx + 2, -43, 0xffaa57, 3, lit); }
      }
      break;
  }
}
