import type { LevelData, Platform } from '../src/data/levels';
import { getBiomeGravity } from '../src/config';
import { PLAYER_MOVEMENT } from '../src/engine/PlayerMovement';

export const surfaceTop = (p: Platform) => p.y - p.h / 2;
const left = (p: Platform) => p.x - p.w / 2;
const right = (p: Platform) => p.x + p.w / 2;

export function canTraverseStageRoute(level: LevelData, support: Platform, targets: Platform[], startX: number): boolean {
  const tops = [support, ...targets];
  const oneWay = new Set([...targets, ...level.platforms.filter(p => p.type.startsWith('platform_'))]);
  const blockers: Platform[] = [
    ...level.platforms,
    ...targets,
    ...level.questionBlocks.map(q => ({ ...q, w: 32, h: 32, type: 'brick' as const })),
    ...(level.doors ?? []).map(door => ({ ...door, type: 'metal' as const })),
    ...(level.spikes ?? []).map(spike => ({ ...spike, w: 28, h: 16, type: 'lava' as const })),
  ];
  const gravity = getBiomeGravity(level.biome);
  const jumpCuts = [Infinity, 0.12, 0.22, 0.32, 0];
  const speed = PLAYER_MOVEMENT.walkSpeed;
  const v0 = PLAYER_MOVEMENT.jumpVelocity;
  function canJump(from: Platform, to: Platform) {
    const startY = surfaceTop(from);
    const endY = surfaceTop(to);
    const minX = Math.min(left(from), left(to)) - 13;
    const maxX = Math.max(right(from), right(to)) + 13;
    const scene = blockers.filter(p => right(p) > minX && left(p) < maxX);
    const points = (p: Platform) => {
      const lo = Math.max(left(p) + 13, startX - 145);
      const hi = Math.min(right(p) - 13, startX + 540);
      if (lo > hi) return [];
      return [...new Set([lo, hi, (lo + hi) / 2, ...Array.from({ length: Math.floor((hi - lo) / 16) }, (_, i) => lo + (i + 1) * 16)])];
    };
    const inWater = (x: number, feet: number) => (level.biome === 'water' && feet - 48 > 500) ||
      level.waterZones?.some(zone => x >= zone.x && x <= zone.x + zone.w &&
        feet - 24 >= zone.y && feet - 24 <= zone.y + zone.h);
    const swimmingNearby = level.biome === 'water' && Math.max(startY, endY) > 548 ||
      level.waterZones?.some(zone => zone.x < maxX && zone.x + zone.w > minX &&
        zone.y < Math.max(startY, endY) && zone.y + zone.h > Math.min(startY, endY) - 440);
    if (swimmingNearby) {
      const dt = 1 / 120;
      for (const launch of points(from)) for (const aim of points(to)) {
        for (const hold of [0.12, 0.22, 0.32, 0.5, 0.75, 1, 1.35, 1.7, 2.1]) {
          let x = launch;
          let feet = startY;
          let ownJump = !inWater(x, feet);
          let velocity = ownJump ? v0 : -250;
          for (let frame = 1; frame <= 420; frame++) {
            const swimming = inWater(x, feet);
            if (swimming) {
              ownJump = false;
              if (frame * dt < hold) velocity = -250;
            } else if (ownJump && frame * dt >= hold) {
              velocity = Math.max(velocity, PLAYER_MOVEMENT.jumpCutVelocity);
              ownJump = false;
            }
            velocity += (swimming ? 600 : gravity) * dt;
            x += Math.sign(aim - x) * Math.min(Math.abs(aim - x), speed * dt * (swimming ? 0.95 : 1));
            const nextFeet = feet + velocity * dt;
            let hit: Platform | undefined;
            for (const obstacle of scene) {
              if (x + 13 <= left(obstacle) || x - 13 >= right(obstacle)) continue;
              const top = surfaceTop(obstacle);
              const crossed = velocity > 0 && feet <= top && nextFeet >= top;
              if (crossed || !oneWay.has(obstacle) && nextFeet > top + 0.1 && nextFeet - 50 < obstacle.y + obstacle.h / 2) {
                if (!hit || top < surfaceTop(hit)) hit = obstacle;
              }
            }
            if (hit) {
              if (hit === to && velocity > 0 && feet <= surfaceTop(to) && x >= left(to) + 13 && x <= right(to) - 13) return true;
              break;
            }
            feet = nextFeet;
          }
        }
      }
      return false;
    }
    for (const cut of jumpCuts) {
      const vCut = Math.max(PLAYER_MOVEMENT.jumpCutVelocity, v0 + gravity * cut);
      const cutY = startY + v0 * cut + gravity * cut * cut / 2;
      let endTime = (-v0 + Math.sqrt(v0 * v0 + 2 * gravity * (endY - startY))) / gravity;
      if (endTime > cut || !Number.isFinite(endTime)) {
        endTime = cut + (-vCut + Math.sqrt(vCut * vCut + 2 * gravity * (endY - cutY))) / gravity;
      }
      if (!Number.isFinite(endTime) || endTime < 0.2 || endTime > 1.7) continue;
      for (const launch of points(from)) for (const aim of points(to)) {
        if (Math.abs(aim - launch) > endTime * speed - 4) continue;
        let oldFeet = startY;
        let clear = true;
        for (let step = 1; step <= Math.ceil(endTime * 120); step++) {
          const t = Math.min(step / 120, endTime);
          const x = launch + Math.sign(aim - launch) * Math.min(Math.abs(aim - launch), t * speed);
          const feet = t <= cut ? startY + v0 * t + gravity * t * t / 2
            : cutY + vCut * (t - cut) + gravity * (t - cut) ** 2 / 2;
          for (const obstacle of scene) {
            if (obstacle === to && feet <= endY + 0.1 && (oneWay.has(to) || t >= endTime - 0.01)) continue;
            if (x + 13 <= left(obstacle) || x - 13 >= right(obstacle)) continue;
            const top = surfaceTop(obstacle);
            if (oneWay.has(obstacle)) {
              if (feet > oldFeet && oldFeet <= top && feet >= top) clear = false;
            } else if (feet > top + 0.1 && feet - 50 < obstacle.y + obstacle.h / 2) clear = false;
            if (!clear) break;
          }
          if (!clear) break;
          oldFeet = feet;
        }
        if (clear) return true;
      }
    }
    return false;
  }
  return tops.every((p, i) => i === 0 || canJump(tops[i - 1], p) && canJump(p, tops[i - 1]));
}
