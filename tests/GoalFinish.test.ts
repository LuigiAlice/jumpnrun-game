import { describe, expect, it, vi } from 'vitest';
vi.mock('phaser', () => ({ default: { Scene: class {} } }));
vi.mock('../src/rendering/GoalPreviewCard', () => ({ showGoalPreview: vi.fn() }));
vi.mock('../src/progress/campaignProgress', async importOriginal => ({ ...await importOriginal<typeof import('../src/progress/campaignProgress')>(), recordLevelCompletion: vi.fn() }));
import { goalConditionsMet } from '../src/engine/GoalRules';
import { recordLevelCompletion } from '../src/progress/campaignProgress';
import { showGoalPreview } from '../src/rendering/GoalPreviewCard';
import { GameScene } from '../src/scenes/GameScene';

function fixture(unlocked = true) {
  const body = {
    enable: true, moves: true, allowGravity: true,
    velocity: { x: 400, y: 550 }, acceleration: { x: 120, y: 200 },
    setVelocity(x: number, y: number) { this.velocity = { x, y }; },
    setAcceleration(x: number, y: number) { this.acceleration = { x, y }; },
    setAllowGravity(value: boolean) { this.allowGravity = value; },
  };
  const player = {
    x: 950, y: 420, body, texture: 'player_jump',
    setFlipX: vi.fn(), setScale: vi.fn().mockReturnThis(), setAlpha: vi.fn().mockReturnThis(),
    clearTint: vi.fn().mockReturnThis(), setTexture(key: string) { this.texture = key; },
  };
  const text = { y: 360, setOrigin: vi.fn().mockReturnThis(), setDepth: vi.fn().mockReturnThis() };
  const delayed: (() => void)[] = [];
  const scene = {
    levelIndex: 0, player, goal: { y: 450 }, isTransitioning: false, isDead: false, isQuitting: false,
    isPlayerBig: false, isPlayerFire: false, score: 0, lives: 3,
    timerEvent: { paused: false }, goalUnlocked: () => unlocked,
    showLockedGoalFeedback: vi.fn(), playGoalSound: vi.fn(), stopMusic: vi.fn(), showScorePopup: vi.fn(), nextLevel: vi.fn(),
    tweens: { killTweensOf: vi.fn(), add: vi.fn() }, add: { text: vi.fn(() => text) },
    time: { delayedCall: vi.fn((_ms: number, callback: () => void) => delayed.push(callback)) },
  };
  const finish = () => (GameScene.prototype as any).reachGoal.call(scene, 250);
  return { scene, body, player, delayed, finish };
}

describe('Safe goal finish', () => {
  it.each([
    [29, 1750, 408, 'upper'], [29, 1840, 590, 'lower'],
    [31, 1300, 430, 'upper'], [31, 1900, 850, 'lower'],
  ] as const)('restores a checkpoint route in level index %i at x=%i', (levelIndex, x, feet, variant) => {
    const game = new GameScene() as any;
    game.init({ levelIndex });
    game.routeMemory.observe({ x, feet, grounded: true });
    game.respawnPoint = { x: 4600, y: 400, route: game.routeMemory.checkpoint() };
    game.scene = { restart: (data: unknown) => game.init(data) };
    game.restartLevel();
    expect(game.routeMemory.variant).toBe(variant);
    const { scene, finish } = fixture();
    Object.assign(scene, { levelIndex, routeMemory: game.routeMemory });
    finish();
    expect(recordLevelCompletion).toHaveBeenLastCalledWith(levelIndex, variant);
    game.init({ levelIndex: 85, respawn: game.respawnPoint });
    expect(game.routeMemory.variant).toBeUndefined();
    game.init({ levelIndex });
    expect(game.routeMemory.variant).toBeUndefined();
  });

  it('restores the checkpoint snapshot, not a route confirmed afterwards', () => {
    const game = new GameScene() as any;
    game.init({ levelIndex: 29 });
    game.routeMemory.observe({ x: 1750, feet: 408, grounded: true });
    game.respawnPoint = { x: 4600, y: 400, route: game.routeMemory.checkpoint() };
    // The player commits to the other branch before dying at the checkpoint.
    game.routeMemory.observe({ x: 1840, feet: 590, grounded: true });
    expect(game.routeMemory.variant).toBe('lower');
    game.scene = { restart: (data: unknown) => game.init(data) };
    game.restartLevel();
    expect(game.routeMemory.variant).toBe('upper');
  });

  it('restores the checkpoint route in level index 85 (15-2)', () => {
    const game = new GameScene() as any;
    game.init({ levelIndex: 85 });
    game.routeMemory.observe({ x: 1400, feet: 420, grounded: true });
    game.respawnPoint = { x: 4600, y: 400, route: game.routeMemory.checkpoint() };
    game.scene = { restart: (data: unknown) => game.init(data) };
    game.restartLevel();
    expect(game.routeMemory.variant).toBe('upper');
  });

  it('pays a discovery bonus once and notifies the probe listener', () => {
    const game = new GameScene() as any;
    game.isDead = false;
    game.isTransitioning = false;
    game.score = 1000;
    game.player = { x: 500, y: 400 };
    game.showScorePopup = vi.fn();
    const payouts: number[] = [];
    game.discoveryAwardListener = (amount: number) => payouts.push(amount);
    game.awardDiscovery();
    expect(game.score).toBe(1500);
    expect(payouts).toEqual([500]);
    game.isDead = true;
    game.awardDiscovery();
    expect(game.score).toBe(1500);
    expect(payouts).toEqual([500]);
  });

  it('records and previews only a successful goal, once', () => {
    vi.mocked(recordLevelCompletion).mockClear();
    vi.mocked(showGoalPreview).mockClear();
    const { finish } = fixture(false);
    finish();
    expect(recordLevelCompletion).not.toHaveBeenCalled();
    const unlocked = fixture();
    unlocked.finish();
    unlocked.finish();
    expect(recordLevelCompletion).toHaveBeenCalledOnce();
    expect(recordLevelCompletion).toHaveBeenCalledWith(0, undefined);
    expect(showGoalPreview).toHaveBeenCalledOnce();
    expect(showGoalPreview).toHaveBeenCalledWith(unlocked.scene, 0, 90, true);
  });

  it('records an observed scene or the confirmed route without inventing a variant', () => {
    const seen = fixture();
    Object.assign(seen.scene, { worldScenes0105: { hasResponded: true } });
    seen.finish();
    expect(recordLevelCompletion).toHaveBeenLastCalledWith(0, 'seen');
    const route = fixture();
    Object.assign(route.scene, { levelIndex: 29, routeMemory: { variant: 'lower' }, worldScenes0105: { hasResponded: true } });
    route.finish();
    expect(recordLevelCompletion).toHaveBeenLastCalledWith(29, 'lower');
  });

  it('holds the player at the reached position through the entire finish without falling or walking off', () => {
    const { scene, body, player, delayed, finish } = fixture();
    finish();
    expect(body.velocity).toEqual({ x: 0, y: 0 });
    expect(body.acceleration).toEqual({ x: 0, y: 0 });
    expect([body.enable, body.moves, body.allowGravity]).toEqual([false, false, false]);
    expect(scene.tweens.killTweensOf).toHaveBeenCalledWith(player);
    expect(player.texture).toBe('player_idle');
    expect(scene.timerEvent.paused).toBe(true);
    // Run every finish callback, including any future tween completions. Neither may
    // restore player gravity or introduce a player-position tween before restart.
    for (const [tween] of scene.tweens.add.mock.calls as any[]) {
      expect(tween.targets).not.toBe(player);
      tween.onComplete?.();
    }
    delayed.forEach(callback => callback());
    expect([player.x, player.y]).toEqual([950, 420]);
    expect([body.enable, body.moves, body.allowGravity]).toEqual([false, false, false]);
    expect(scene.nextLevel).toHaveBeenCalledOnce();
    expect(scene.lives).toBe(3);
    const score = scene.score;
    finish();
    expect(scene.score).toBe(score);
    expect(scene.time.delayedCall).toHaveBeenCalledOnce();
  });

  it('leaves a locked goal fully playable and rejects dead or quitting players', () => {
    for (const state of ['locked', 'dead', 'quitting'] as const) {
      const { scene, body, finish } = fixture(state !== 'locked');
      scene.isDead = state === 'dead'; scene.isQuitting = state === 'quitting';
      finish();
      expect(scene.isTransitioning).toBe(false);
      expect([body.enable, body.moves, body.allowGravity]).toEqual([true, true, true]);
      expect(body.velocity).toEqual({ x: 400, y: 550 });
      expect(scene.time.delayedCall).not.toHaveBeenCalled();
    }
  });

  it('finishes level 1-5 exactly when its required twenty-five coins have been collected', () => {
    const { scene, finish, delayed } = fixture();
    let coins = 24;
    scene.goalUnlocked = () => goalConditionsMet(coins, 25, 0, undefined);
    finish();
    expect(scene.isTransitioning).toBe(false);
    expect(scene.showLockedGoalFeedback).toHaveBeenCalledOnce();
    coins = 25;
    finish();
    expect(scene.isTransitioning).toBe(true);
    delayed.forEach(callback => callback());
    expect(scene.nextLevel).toHaveBeenCalledOnce();
    expect(scene.lives).toBe(3);
  });

  it('keeps big and fire finish poses at their native player size', () => {
    for (const fire of [false, true]) {
      const { scene, player, finish } = fixture();
      scene.isPlayerBig = true; scene.isPlayerFire = fire;
      finish();
      expect(player.texture).toBe(fire ? 'player_fire_idle' : 'player_big_idle');
    }
  });
});
