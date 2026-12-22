import { describe, expect, it } from 'vitest';
import { probeDiscovery } from '../scripts/playtest/arcade-probes.mjs';
import { parseLevelSelection } from '../scripts/playtest/selection.mjs';

describe('Arcade play probes', () => {
  it.each(['1-foo', '1-0', '1-2-3', '5-2', '1-91', '1-2.5', ''] as const)(
    'rejects malformed discovery selection %s', selection => {
      expect(() => parseLevelSelection(selection, 'discoveries')).toThrow(/Ungültige Levelauswahl/);
    });

  it('rejects selections without a testable level', () => {
    expect(() => parseLevelSelection('90', 'discoveries')).toThrow(/Keine prüfbaren Level/);
    expect(() => parseLevelSelection('1-90', 'bogus')).toThrow(/Modus muss/);
  });

  it('parses ranges and excludes the boss aftermath outside starts', () => {
    expect(parseLevelSelection('1-3', 'starts')).toEqual([1, 2, 3]);
    expect(parseLevelSelection('89-90', 'discoveries')).toEqual([89]);
    expect(parseLevelSelection('90', 'starts')).toEqual([90]);
  });

  it.each([[0, 500, false], [1, 500, true], [2, 500, false], [1, 250, false]] as const)(
    'checks %i payouts of %i independently of other points', (count, value, ok) => {
      const scene: any = {
        worldScenes0105: { sideDiscovery: { complete: true, steps: [{ x: 1, y: 1, action: 'land' }] } },
        scene: { isActive: () => true }, score: 0, makeInvincible() {},
        player: { body: { center: { x: 1 }, height: 32, reset() {} } },
        cursors: { left: {}, right: {}, up: {}, down: {} }, jumpKey: {}, runKey: {},
        awardDiscovery() { this.score += value; this.discoveryAwardListener?.(value); },
      };
      let frame = 0;
      const result = probeDiscovery(scene, 20, () => {
        scene.score += 100;
        if (frame++ < count) scene.awardDiscovery();
      }, 16);
      expect(result.ok).toBe(ok);
      expect(scene.discoveryAwardListener).toBeUndefined();
    });

  it('fails when the player dies during the post-completion hold', () => {
    const scene: any = {
      worldScenes0105: { sideDiscovery: { complete: true, steps: [{ x: 1, y: 1, action: 'land' }] } },
      scene: { isActive: () => true }, score: 0, isDead: false, makeInvincible() {},
      player: { body: { center: { x: 1 }, height: 32, reset() {} } },
      cursors: { left: {}, right: {}, up: {}, down: {} }, jumpKey: {}, runKey: {},
      awardDiscovery() { this.score += 500; this.discoveryAwardListener?.(500); },
    };
    let paid = false;
    const result = probeDiscovery(scene, 20, () => {
      if (!paid) { paid = true; scene.awardDiscovery(); return; }
      scene.isDead = true;
    }, 16);
    expect(result.ok).toBe(false);
    expect(result.reason).toMatch(/died after/);
    expect(result.payouts).toEqual([500]);
  });
});
