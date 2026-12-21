import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { probeDiscovery } from '../scripts/playtest/arcade-probes.mjs';

describe('Arcade play probes', () => {
  it.each(['1-foo', '1-0', '1-2-3', '5-2', '1-91', '1-2.5', '', '90'])(
    'rejects malformed or empty discovery selections %s', selection => {
      const result = spawnSync(process.execPath, ['scripts/playtest/arcade.mjs', selection, 'discoveries'],
        { encoding: 'utf8' });
      expect(result.status).toBe(1);
      expect(result.stderr).toMatch(/Ungültige Levelauswahl|Keine prüfbaren Level/);
    });

  it.each([[0, 500, false], [1, 500, true], [2, 500, false], [1, 250, false]] as const)(
    'checks %i payouts of %i independently of other points', (count, value, ok) => {
      const scene = {
        worldScenes0105: { sideDiscovery: { complete: true, steps: [{ x: 1, y: 1, action: 'land' }] } },
        scene: { isActive: () => true }, score: 0, makeInvincible() {},
        player: { body: { center: { x: 1 }, height: 32, reset() {} } },
        cursors: { left: {}, right: {}, up: {}, down: {} }, jumpKey: {}, runKey: {},
        awardDiscovery() { this.score += value; },
      };
      let frame = 0;
      const result = probeDiscovery(scene, 20, () => {
        scene.score += 100;
        if (frame++ < count) scene.awardDiscovery();
      }, 16);
      expect(result.ok).toBe(ok);
    });
});
