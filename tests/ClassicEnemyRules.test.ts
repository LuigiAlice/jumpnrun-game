import { describe, expect, it } from 'vitest';
import { enemyContact } from '../src/engine/EnemyRules';
import { advanceBombFuse, BOMB_FUSE_MS, fireHitEffect, isInBombBlast, wingedSnailOffset } from '../src/engine/ClassicEnemyRules';

describe('Classic enemy roles', () => {
  it('removes wings on the first stomp while an ordinary snail becomes a shell', () => {
    expect(enemyContact('winged_snail', 'walking', true, false, false)).toBe('dewing');
    expect(enemyContact('snail', 'walking', true, false, false)).toBe('stomp');
    expect(enemyContact('winged_snail', 'walking', false, false, false)).toBe('damage');
    expect(wingedSnailOffset(0)).toBeCloseTo(wingedSnailOffset(2400));
    expect(wingedSnailOffset(600)).toBe(48);
    expect(wingedSnailOffset(1800)).toBe(-48);
  });
  it('makes armored beetles resist fire but retain shell interactions', () => {
    expect(fireHitEffect('crystal_beetle')).toBe('resist');
    expect(fireHitEffect('winged_snail')).toBe('defeat');
    expect(enemyContact('crystal_beetle', 'walking', true, false, false)).toBe('stomp');
    expect(enemyContact('crystal_beetle', 'shell_moving', true, false, false)).toBe('stop-shell');
    expect(enemyContact('crystal_beetle', 'shell_idle', false, false, false)).toBe('kick');
    expect(enemyContact('crystal_beetle', 'walking', false, true, false)).toBe('star-kill');
  });
  it('arms bombs on a stomp or fireball and gives the player time to escape', () => {
    expect(enemyContact('pinecone', 'walking', true, false, false)).toBe('ignite');
    expect(enemyContact('pinecone', 'walking', false, false, false)).toBe('damage');
    expect(enemyContact('pinecone', 'fused', false, false, false)).toBe('ignore');
    expect(fireHitEffect('pinecone')).toBe('ignite');
    expect(advanceBombFuse(BOMB_FUSE_MS, 1499).explode).toBe(false);
    expect(advanceBombFuse(BOMB_FUSE_MS, 1500).explode).toBe(true);
    expect(advanceBombFuse(100, -20).remainingMs).toBe(100);
  });
  it('uses game-time fuse duration at different frame rates and bounds the blast', () => {
    for (const hz of [30, 60, 120]) {
      let remaining = BOMB_FUSE_MS;
      for (let i = 0; i < hz; i++) remaining = advanceBombFuse(remaining, 1000 / hz).remainingMs;
      expect(remaining).toBeCloseTo(500, 6);
    }
    expect(isInBombBlast(100, 100, 190, 100)).toBe(true);
    expect(isInBombBlast(100, 100, 191, 100)).toBe(false);
    expect(isInBombBlast(100, 100, 170, 170)).toBe(false);
  });
});
