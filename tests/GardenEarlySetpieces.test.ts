import { describe, expect, it } from 'vitest';
import { ALL_LEVELS } from '../src/data/levels';
import { BIOME_GRAVITY, PHYSICS } from '../src/config';
import { Physics } from '../src/engine/Physics';
import { findFormPocket } from '../src/engine/TemporaryFormRules';
import { EARLY_SETPIECES, earlySetpieceMotion, stormCharged } from '../src/engine/GardenEarlySetpieces';

describe('Frühe optionale Spielräume', () => {
  it('setzt Fisch, Scholle und Gewitter auf erreichbaren Boden', () => {
    for (const id of Object.keys(EARLY_SETPIECES).map(Number)) {
      const l = ALL_LEVELS[id - 1], p = findFormPocket(l);
      expect(p, `Level ${id}`).toBeDefined();
      if (!p) continue;
      const reachable = new Physics(l.platforms, l.width, l.height, l.movingPlatforms,
        BIOME_GRAVITY[l.biome] ?? PHYSICS.GRAVITY).getReachablePlatforms(l.playerStart.x, l.playerStart.y);
      expect(reachable.some(q => q.y - q.h / 2 === p.floor &&
        q.x - q.w / 2 <= p.x && q.x + q.w / 2 >= p.x + p.width), `Level ${id}`).toBe(true);
    }
  });

  it('bewegt Fisch und Eisscholle innerhalb der markierten Strecke', () => {
    expect(earlySetpieceMotion('fish', 0).x).toBe(85);
    for (let t = 0; t < 10000; t += 50) {
      expect(earlySetpieceMotion('fish', t).x).toBeGreaterThanOrEqual(71);
      expect(earlySetpieceMotion('fish', t).x).toBeLessThanOrEqual(99);
      expect(earlySetpieceMotion('floe', t).x).toBeGreaterThanOrEqual(68);
      expect(earlySetpieceMotion('floe', t).x).toBeLessThanOrEqual(234);
    }
    expect(earlySetpieceMotion('floe', 3000).x).toBe(234);
  });

  it('lädt den Blitz in einem sichtbaren, wiederkehrenden Zeitfenster', () => {
    expect(stormCharged(849)).toBe(false);
    expect(stormCharged(850)).toBe(true);
    expect(stormCharged(1249)).toBe(true);
    expect(stormCharged(1250)).toBe(false);
    expect(stormCharged(2450)).toBe(true);
  });
});
