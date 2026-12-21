import { expect, it, vi } from 'vitest';
import { ALL_LEVELS } from '../src/data/levels';
import { choirPosition, crumbleWarning, dancerMotion, LateDirection1112, LATE_DIRECTION_1112_IDS, stampMotion } from '../src/engine/LateDirection1112';

function fixture(id: number, sprites: any[] = []) {
  const graphics = () => {
    const g: any = {};
    for (const method of ['setDepth','clear','fillStyle','lineStyle','fillCircle','fillEllipse','fillTriangle',
      'fillRoundedRect','fillRect','lineBetween','strokeCircle','strokeEllipse','beginPath','moveTo','lineTo','strokePath']) {
      g[method] = vi.fn().mockReturnThis();
    }
    g.destroy = vi.fn();
    return g;
  };
  const art = graphics(), front = graphics();
  const scene: any = { add: { graphics: vi.fn().mockReturnValueOnce(art).mockReturnValueOnce(front) }, children: { list: sprites } };
  const body: any = { enable: true, blocked: { down: true }, touching: { down: false }, center: { x: 0 },
    left: 0, right: 20, top: 0, bottom: 32 };
  const enemies: any[] = [];
  const note = vi.fn(), hit = vi.fn(), reward = vi.fn();
  const runtime = LateDirection1112.create(scene, ALL_LEVELS[id - 1], { body } as any,
    { getChildren: () => enemies } as any, note, hit, reward)!;
  return { runtime, body, art, front, note, hit, reward, enemies };
}

it('keeps dancer pauses at the actual floor and returns along the steps', () => {
  expect(dancerMotion(0)).toMatchObject({ x: 3360, y: 800, resting: true });
  const leap = dancerMotion(535);
  expect(leap.x).toBeGreaterThan(3360);
  expect(leap.x).toBeLessThan(3520);
  expect(leap.y).toBeCloseTo(680);
  expect(dancerMotion(850)).toMatchObject({ x: 3520, y: 800, resting: true });
  expect(dancerMotion(8 * 850)).toEqual(dancerMotion(0));
});

it('warns before the stamp falls and rewards the opened side pocket once', () => {
  expect(stampMotion(699)).toEqual({ phase: 'warn', drop: 0 });
  expect(stampMotion(840).drop).toBeCloseTo(0.25);
  expect(stampMotion(980)).toEqual({ phase: 'down', drop: 1 });
  expect(stampMotion(3200)).toEqual({ phase: 'warn', drop: 0 });
  const { runtime, body, hit, reward } = fixture(71);
  Object.assign(body, { left: 5340, right: 5360, top: 704, bottom: 736 });
  body.center.x = 5350;
  runtime.update(16);
  runtime.update(699);
  expect(hit).not.toHaveBeenCalled();
  Object.assign(body, { top: 551, bottom: 583 });
  runtime.update(141);
  expect(hit).toHaveBeenCalledOnce();
  Object.assign(body, { left: 5408, right: 5428, top: 704, bottom: 736 });
  body.center.x = 5418;
  runtime.update(140);
  runtime.update(16);
  expect(reward).toHaveBeenCalledOnce();
  runtime.destroy();
});

it('opens both choir curtains only when the player leads moving singers to the stage and pit', () => {
  const { runtime, body, enemies, note, reward } = fixture(65);
  expect(runtime.hasResponded).toBe(false);
  const singer = { active: true, x: 2900, y: 700, getData: () => 'wisp' };
  enemies.push(singer);
  body.center.x = 3200;
  expect(choirPosition(3200)).toBe('stage');
  runtime.update(16);
  singer.x = 3200;
  runtime.update(16);
  expect(note.mock.calls).toEqual([[1]]);
  expect(runtime.hasResponded).toBe(true);
  body.center.x = 7800;
  singer.x = 7800;
  singer.y = 840;
  runtime.update(16);
  runtime.update(16);
  expect(note.mock.calls).toEqual([[1], [3]]);
  expect(reward).toHaveBeenCalledOnce();
  runtime.destroy();
});

it('answers a jump across the moon in the open courtyard', () => {
  const { runtime, body, note } = fixture(64);
  body.center.x = 7900;
  body.center.y = 624;
  runtime.update(16);
  expect(runtime.hasResponded).toBe(false);
  body.blocked.down = false;
  body.center.y = 530;
  runtime.update(16);
  expect(runtime.hasResponded).toBe(true);
  expect(note).toHaveBeenCalledWith(2);
  runtime.update(16);
  expect(note).toHaveBeenCalledTimes(1);
  runtime.destroy();
});

it('keeps cracks in sync with the real disappearing platform', () => {
  const p = ALL_LEVELS[71].platforms.find(p => p.crumble)!;
  const sprite = { alpha: 0, getData: (key: string) => key === 'sourcePlatformX' ? p.x : p.y,
    data: { get: (key: string) => key === 'crumble' } };
  const { runtime, body, front, note } = fixture(72, [sprite]);
  const top = p.y - p.h / 2;
  Object.assign(body, { left: p.x - 8, right: p.x + 8, bottom: top });
  body.center.x = p.x;
  runtime.update(16);
  expect(note).toHaveBeenCalledOnce();
  const firstCrack = [p.x - p.w * 0.23 - 9, top + 2];
  expect(front.moveTo).not.toHaveBeenCalledWith(...firstCrack);
  sprite.alpha = 1;
  runtime.update(400);
  expect(front.moveTo).toHaveBeenCalledWith(...firstCrack);
  expect(crumbleWarning(400)).toBe(0.5);
  runtime.destroy();
});

it('uncovers three pyramid terraces on real ground contacts and pays once', () => {
  const { runtime, body, reward } = fixture(72);
  for (const [x, floor] of [[7600, 876], [9500, 836], [11350, 756]]) {
    body.center.x = x;
    body.bottom = floor;
    body.blocked.down = false;
    runtime.update(16);
    body.blocked.down = true;
    runtime.update(16);
  }
  runtime.update(16);
  expect(reward).toHaveBeenCalledOnce();
  runtime.destroy();
});

it('draws and disposes every mansion and ruins scene', () => {
  for (const id of LATE_DIRECTION_1112_IDS) {
    const { runtime, art, front } = fixture(id);
    runtime.update(16, 0);
    runtime.destroy();
    runtime.destroy();
    expect(art.destroy).toHaveBeenCalledOnce();
    expect(front.destroy).toHaveBeenCalledOnce();
  }
});
