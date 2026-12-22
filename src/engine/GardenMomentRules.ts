import type { LevelData, Platform } from '../data/levels';
import { getBiomeGravity } from '../config';
import { Physics } from './Physics';
import { findFormPocket } from './TemporaryFormRules';
import type { MomentAction } from './GardenMomentData';

export interface MomentSite { x: number; floor: number }
export interface MomentBody {
  x: number; top: number; bottom: number; vx: number; vy: number; grounded: boolean;
}
export interface MomentShot { x: number; y: number }
export interface MomentState {
  step: number; elapsed: number; held: number; airborne: boolean; grounded: boolean;
  found: number; choice: number; ball: number; speed: number; echo: number; complete: boolean;
}
export const initialMoment = (): MomentState => ({
  step: 0, elapsed: 0, held: 0, airborne: false, grounded: false,
  found: 0, choice: 0, ball: -65, speed: 0, echo: 0, complete: false,
});
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
export const followOffset = (ms: number) => 78 * Math.sin(ms / 590 - Math.PI / 2);
export const timingLit = (ms: number) => ms % 1800 < 760;
export const MARKS = [-80, 0, 80] as const;
export const COLLECT_HEIGHTS = [33, 95, 48] as const;
export const MELODY_ORDER = [0, 2, 1] as const;
export const FEED_HEIGHTS = [78, 100, 78] as const;

const floors = new Set(['grass', 'sandstone', 'sand', 'ice', 'snow', 'stone', 'cave', 'castle',
  'metal', 'wood', 'ruins', 'space', 'cloud']);

/**
 * Find a permanent, reachable stretch with room for a jump. These scenes never
 * create a collider or change the campaign route. Prefer an early stretch.
 */
export function findMomentSite(level: LevelData): MomentSite | undefined {
  const reachable = new Set(new Physics(level.platforms, level.width, level.height, level.movingPlatforms,
    getBiomeGravity(level.biome)).getReachablePlatforms(level.playerStart.x, level.playerStart.y));
  // Leave the entrance and the full width of each separate practice room clear.
  const roomLevels = [15, 20, 28, 29, 32, 33, 43, 54, 56, 64, 68, 74, 80, 82, 87, 88, 89];
  const room = roomLevels.includes(level.id) ? findFormPocket(level) : undefined;
  // The next terrace in 10-1 has two patrols approaching from opposite sides.
  const preferred = level.id === 55 ? 3300 : Math.max(level.playerStart.x + 450, level.width * 0.28);
  const candidates: { site: MomentSite; rank: number }[] = [];
  const overlaps = (p: Platform, left: number, right: number) =>
    p.x + p.w / 2 > left && p.x - p.w / 2 < right;
  for (const p of level.platforms) {
    if (!reachable.has(p)) continue;
    if (!floors.has(p.type) || p.crumble || p.conveyor || p.w < 210) continue;
    const floor = p.y - p.h / 2;
    const left = Math.max(p.x - p.w / 2 + 99, level.playerStart.x + 260);
    const right = Math.min(p.x + p.w / 2 - 99, level.goal.x - 280);
    if (left > right) continue;
    const positions = [clamp(preferred, left, right), (left + right) / 2, left, right];
    for (const x of positions) {
      if (room && Math.abs(room.floor - floor) < 260 && x + 100 > room.x - 24 &&
          x - 100 < room.x + room.width + 24) continue;
      // Exclude low ceilings, traps, enemies, and other solid terrain in the scene.
      if (level.platforms.some(q => q !== p && overlaps(q, x - 100, x + 100) &&
          q.y + q.h / 2 > floor - 165 && q.y - q.h / 2 < floor - 3)) continue;
      if (level.enemies.some(e => Math.abs(e.x - x) < 150 && Math.abs(e.y - floor) < 210) ||
          level.spikes?.some(e => Math.abs(e.x - x) < 125 && Math.abs(e.y - floor) < 180) ||
          level.questionBlocks.some(e => Math.abs(e.x - x) < 125 && Math.abs(e.y - floor) < 180) ||
          level.goal.x - x < 280) continue;
      if (level.stageEvents?.some(e => x + 100 > e.trigger.x && x - 100 < e.trigger.x + e.trigger.w &&
          floor > e.trigger.y && floor - 165 < e.trigger.y + e.trigger.h)) continue;
      candidates.push({ site: { x, floor }, rank: Math.abs(x - preferred) });
    }
  }
  candidates.sort((a, b) => a.rank - b.rank);
  return candidates[0]?.site;
}

/** State transitions use actual body positions and game time. */
export function advanceMoment(action: MomentAction, previous: MomentState, body: MomentBody,
  delta: number, shots: readonly MomentShot[] = []): MomentState {
  if (previous.complete) return previous;
  const dt = Math.max(0, Math.min(delta, 100));
  const s = { ...previous, elapsed: previous.elapsed + dt };
  const at = (x: number, radius = 30) => Math.abs(body.x - x) <= radius;
  const touch = (x: number, y: number, r = 17) =>
    Math.abs(body.x - x) <= 15 + r && body.top <= y + r && body.bottom >= y - r;
  const landed = body.grounded && !previous.grounded && previous.airborne;
  if (!body.grounded && body.vy < -20) s.airborne = true;
  if (body.grounded) s.airborne = false;
  const finish = () => { s.complete = true; };
  switch (action) {
    case 'bloom':
      if (landed && at([-65, 0, 65][s.step], 27)) {
        s.step++;
        if (s.step === 3) finish();
      }
      break;
    case 'race': {
      if (!s.step && body.grounded && at(-75, 24)) {
        s.step = 1; s.held = 0; s.ball = -65;
      } else if (s.step === 1) {
        s.held += dt;
        s.ball = -65 + 145 * Math.min(1, s.held / 1100);
        // A landing at the basket must follow a jump during the race.
        if (landed && at(65, 35) && s.ball < 72) { s.step = 2; finish(); }
        else if (s.held >= 1100) { s.step = 0; s.held = 0; s.ball = -65; }
      }
      break;
    }
    case 'knock':
      if (!body.grounded && body.vy < -20 && !previous.airborne && at(0, 35) && timingLit(s.elapsed)) {
        s.step++;
        if (s.step === 2) finish();
      }
      break;
    case 'feed':
      if (s.step > 0) {
        s.held += dt;
        if (s.held > 3000) { s.step = 0; s.held = 0; }
      }
      if (!body.grounded && touch([-75, 0, 75][s.step], -FEED_HEIGHTS[s.step])) {
        s.step++; s.held = 0;
        if (s.step === 3) finish();
      }
      break;
    case 'melody': {
      // The pipes demonstrate the phrase before accepting the player's notes.
      s.held += dt;
      if (!s.choice && s.held >= 1800) { s.choice = 1; s.held = 0; }
      else if (s.choice && s.held >= 7500) { s.choice = 0; s.step = 0; s.held = 0; }
      if (s.choice && body.grounded && at(MARKS[MELODY_ORDER[s.step]], 22)) {
        s.step++;
        if (s.step === 3) finish();
      }
      break;
    }
    case 'land': {
      const x = s.step === 0 ? -65 : 65;
      if (landed && at(x, 32)) { s.step++; if (s.step === 2) finish(); }
      break;
    }
    case 'trace':
      if (body.grounded && at(MARKS[Math.min(s.step, 2)])) {
        s.step++; if (s.step === 3) finish();
      }
      break;
    case 'turn':
      if (body.grounded && at(s.step === 1 ? 75 : -75)) {
        s.step++; if (s.step === 3) finish();
      }
      break;
    case 'hold':
      s.held = body.grounded && at(0, 35) ? s.held + dt : 0;
      if (s.held >= 850) finish();
      break;
    case 'jump':
      if (!body.grounded && touch(s.step === 0 ? -40 : 40, s.step === 0 ? -78 : -96)) {
        s.step++; if (s.step === 2) finish();
      }
      break;
    case 'follow': {
      const x = followOffset(s.elapsed);
      s.held = touch(x, -35, 29) ? s.held + dt : 0;
      if (s.held >= 700) finish();
      break;
    }
    case 'push': {
      if (body.grounded && Math.abs(body.x - s.ball) < 37 && Math.abs(body.vx) > 15) {
        s.speed = body.vx * 0.85;
      }
      s.ball = clamp(s.ball + s.speed * dt / 1000, -88, 88);
      s.speed *= Math.exp(-dt / 700);
      if (s.ball >= 80) finish();
      break;
    }
    case 'echo':
      if (s.step === 0 && body.grounded && at(-75)) s.step = 1;
      else if (s.step === 1 && body.grounded && at(75)) { s.step = 2; s.echo = 1; }
      else if (s.step === 2) {
        s.echo = Math.max(0, s.echo - dt / 850);
        if (!s.echo) finish();
      }
      break;
    case 'timing':
      if (timingLit(s.elapsed) && !body.grounded && at(0, 45) && body.bottom < -38) finish();
      break;
    case 'choose':
      if (!s.choice && body.grounded && at(-75, 28)) s.choice = -1;
      else if (!s.choice && body.grounded && at(75, 28)) s.choice = 1;
      else if (s.choice && body.grounded && at(0, 28)) finish();
      break;
    case 'shoot':
      if (shots.some(p => Math.abs(p.x) < 30 && Math.abs(p.y + 52) < 30) ||
          (!body.grounded && touch(0, -52))) finish();
      break;
    case 'collect':
      for (let i = 0; i < 3; i++) {
        if (touch(MARKS[i], -COLLECT_HEIGHTS[i])) s.found |= 1 << i;
      }
      if (s.found === 7) finish();
      break;
  }
  return s;
}
