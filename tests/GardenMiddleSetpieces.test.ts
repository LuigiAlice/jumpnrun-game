import { expect, describe, it, vi } from 'vitest';
import { ALL_LEVELS } from '../src/data/levels';
import { findFormPocket } from '../src/engine/TemporaryFormRules';
import { Physics } from '../src/engine/Physics';
import { getBiomeGravity } from '../src/config';
import { findMomentSite } from '../src/engine/GardenMomentRules';
import {
  GardenMiddleSetpieces, deckReady, middleTargets, startMiddleRoom, stepMiddleRoom,
  type MiddleContact,
} from '../src/engine/GardenMiddleSetpieces';

const stance = (x: number, feet = 0, grounded = true): MiddleContact => ({ x, feet, grounded, height: 32 });

describe('Garden middle setpieces', () => {
  it.each([54, 56, 68])('finds a clear reachable room in level %i', id => {
    const level = ALL_LEVELS[id - 1];
    const room = findFormPocket(level)!;
    const reachable = new Physics(level.platforms, level.width, level.height, level.movingPlatforms,
      getBiomeGravity(level.biome)).getReachablePlatforms(level.playerStart.x, level.playerStart.y);
    const other = findMomentSite(level)!;
    expect(room).toBeDefined();
    expect(Math.abs(other.floor - room.floor) > 250 ||
      other.x + 100 < room.x || other.x - 100 > room.x + room.width).toBe(true);
    expect(room.x + room.width).toBeLessThan(level.goal.x);
    expect(reachable.some(p => p.y - p.h / 2 === room.floor && p.x - p.w / 2 <= room.x && p.x + p.w / 2 >= room.x + room.width)).toBe(true);
  });

  it('lowers the shipment only after waiting and requires both moving parts in order', () => {
    let state = stepMiddleRoom(startMiddleRoom('train'), stance(25), 749);
    expect(state.phase).toBe('waiting');
    state = stepMiddleRoom(state, stance(90), 16);
    expect(state.elapsed).toBe(0);
    state = stepMiddleRoom(state, stance(25), 750);
    expect(deckReady(state)).toBe(false);
    state = stepMiddleRoom(state, stance(25), 480);
    expect(deckReady(state)).toBe(true);
    state = stepMiddleRoom(state, stance(200, 84), 16);
    expect(state.marks).toBe(0);
    const targets = middleTargets(state);
    state = stepMiddleRoom(state, stance(90), 650);
    expect(middleTargets(state)[0]).toBeGreaterThan(targets[0] + 20);
    for (const x of middleTargets(state)) state = stepMiddleRoom(state, stance(x, 84), 16);
    expect(state.phase).toBe('done');
  });

  it('starts cooling on a grounded valve press, melts in game time and can be retried', () => {
    let state = stepMiddleRoom(startMiddleRoom('basalt'), stance(76, 8, false), 20);
    expect(state.phase).toBe('waiting');
    state = stepMiddleRoom(state, stance(76), 16);
    expect(state.phase).toBe('building');
    state = stepMiddleRoom(state, stance(76), 480);
    state = stepMiddleRoom(state, stance(82, 84), 4399);
    expect(state.marks).toBe(1);
    expect(stepMiddleRoom(state, stance(82, 84), 0)).toEqual(state);
    state = stepMiddleRoom(state, stance(82, 84), 1);
    expect(deckReady(state)).toBe(false);
    expect(state.marks).toBe(0);
    state = stepMiddleRoom(state, stance(76), 16);
    expect(state.phase).toBe('building');
  });

  it('requires an airborne clock contact and a real crossing rather than the floor below', () => {
    let state = stepMiddleRoom(startMiddleRoom('arch'), stance(64), 1000);
    expect(state.phase).toBe('waiting');
    state = stepMiddleRoom(state, stance(64, 106, false), 16);
    expect(state.phase).toBe('building');
    state = stepMiddleRoom(state, stance(64, 139, false), 480);
    for (const x of middleTargets(state)) state = stepMiddleRoom(state, stance(x), 16);
    expect(state.marks).toBe(0);
    for (const x of middleTargets(state)) state = stepMiddleRoom(state, stance(x, 84), 16);
    expect(state.phase).toBe('done');
  });

  it.each([54, 56, 68])('supports an ordinary jump onto the deck and a walk across it for level %i', id => {
    const level = ALL_LEVELS[id - 1];
    const kind = id === 54 ? 'train' : id === 56 ? 'basalt' : 'arch';
    let state = startMiddleRoom(kind);
    const startX = id === 56 ? 76 : 64;
    if (kind === 'train') state = stepMiddleRoom(state, stance(25), 750);
    if (kind === 'basalt') state = stepMiddleRoom(state, stance(76), 16);
    for (let frame = 0; frame < 32; frame++) state = stepMiddleRoom(state, stance(startX), 16);
    let feet = 0;
    let vy = 900;
    for (let frame = 0; frame < 65; frame++) {
      vy -= getBiomeGravity(level.biome) * .016;
      const next = feet + vy * .016;
      if (deckReady(state) && feet > 84 && next <= 84) {
        feet = 84;
        break;
      }
      feet = next;
      state = stepMiddleRoom(state, stance(startX, feet, false), 16);
    }
    expect(feet).toBe(84);
    for (let x = startX; x <= 260; x += 300 * .016) state = stepMiddleRoom(state, stance(x, feet), 16);
    expect(state.phase).toBe('done');
  });

  it('keeps the one-way collider off until entry, awards once and releases both fixture and collider', () => {
    const level = ALL_LEVELS[55];
    const { x, floor } = findFormPocket(level)!;
    const player = { body: { center: { x: x + 25 }, bottom: floor, height: 32, blocked: { down: true }, enable: true } };
    const deck = { enable: true, checkCollision: { up: true, down: true, left: true, right: true } };
    const remove = vi.fn(), detach = vi.fn(), reward = vi.fn();
    const chain = new Proxy({}, { get: () => () => chain });
    const scene = {
      add: { graphics: () => chain, text: () => chain, rectangle: () => ({
        setVisible: () => ({ body: deck, destroy: remove }),
      }) },
      physics: { add: { existing: vi.fn(), collider: () => ({ destroy: detach }) } },
    };
    const room = GardenMiddleSetpieces.create(scene as never, player as never, level, vi.fn(), reward)!;
    expect(deck.enable).toBe(false);
    expect(deck.checkCollision).toEqual({ up: true, down: false, left: false, right: false });
    expect(room.canInteract()).toBe(true);
    expect(room.hasResponded).toBe(false);
    room.update(16, true);
    player.body.center.x = x + 76;
    room.update(16, false);
    room.update(480, false);
    expect(deck.enable).toBe(true);
    player.body.center.x = x + 320;
    room.update(16, false);
    expect(deck.enable).toBe(false);
    expect(reward).not.toHaveBeenCalled();
    for (let attempt = 0; attempt < 2; attempt++) {
      player.body.bottom = floor;
      player.body.center.x = x + 25;
      room.update(16, true);
      player.body.center.x = x + 76;
      room.update(16, false);
      room.update(480, false);
      expect(deck.enable).toBe(true);
      player.body.bottom = floor - 84;
      for (const dx of [82, 158, 234]) {
        player.body.center.x = x + dx;
        room.update(16, false);
      }
      room.leave();
      expect(deck.enable).toBe(false);
    }
    expect(reward).toHaveBeenCalledOnce();
    expect(room.hasResponded).toBe(true);
    room.destroy();
    expect(detach).toHaveBeenCalledOnce();
    expect(remove).toHaveBeenCalledOnce();
  });
});
