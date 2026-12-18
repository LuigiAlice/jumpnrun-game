import { expect, it } from 'vitest';
import { PistonHall, PISTONS, PISTON_STAMP, pistonState } from '../src/engine/PistonHall';
import { ALL_LEVELS } from '../src/data/levels';
import { BIOME_GRAVITY } from '../src/config';

it('staggers the three visual cues and repeats each after a full cycle', () => {
  for (const index of [0, 1, 2]) {
    const onset = 540 * index;
    expect(pistonState(onset - 1, index)).toEqual({ lift: 0, lit: false, extended: false, beat: -1 });
    expect(pistonState(onset, index)).toEqual({ lift: 0, lit: true, extended: false, beat: 0 });
    expect(pistonState(onset + 250, index)).toMatchObject({ lift: 34, extended: true });
    expect(pistonState(onset + 3240, index)).toEqual({ lift: 0, lit: true, extended: false, beat: 1 });
  }
});

it('keeps every piston above the maintenance floor and within normal jump range', () => {
  const level = ALL_LEVELS[49];
  const ledge = level.platforms.find(p => p.y - p.h / 2 === PISTON_STAMP.y)!;
  const left = ledge.x - ledge.w / 2;
  const right = ledge.x + ledge.w / 2;
  let previous = { x: PISTON_STAMP.x, top: PISTON_STAMP.y, width: PISTON_STAMP.width };
  for (const piston of PISTONS) {
    expect(piston.x - piston.width / 2).toBeGreaterThan(left);
    expect(piston.x + piston.width / 2).toBeLessThan(right);
    const rise = previous.top - piston.top + 34;
    const g = BIOME_GRAVITY.factory ?? 2000;
    const flight = (900 + Math.sqrt(900 ** 2 - 2 * g * rise)) / g;
    const edgeGap = Math.abs(piston.x - previous.x) - (piston.width + previous.width) / 2;
    expect(edgeGap).toBeLessThan(flight * 300);
    previous = piston;
  }
  const end = PISTONS[2];
  expect(end.x - end.width / 2 - 1440).toBeLessThan(30);
  expect(end.top).toBeGreaterThan(460);
});

it('keeps all three caps fully extended throughout a common traversal window', () => {
  // The later cap needs 1080ms to hear its cue and 245ms to extend.
  // The first cap only starts retracting 500ms before its 3240ms reset.
  const start = 1325;
  const end = 2740;
  for (const elapsed of [start, (start + end) / 2, end]) {
    expect(PISTONS.every((_, index) => pistonState(elapsed, index).lift === 34)).toBe(true);
  }
  // A player starting on the stamp may take each staggered rise immediately.
  const g = BIOME_GRAVITY.factory ?? 2000;
  let arrival = 0;
  let top = PISTON_STAMP.y as number;
  for (const [index, piston] of PISTONS.entries()) {
    const finalTop = piston.top - 34;
    arrival += 1000 * (900 + Math.sqrt(900 ** 2 - 2 * g * (top - finalTop))) / g;
    expect(pistonState(arrival, index)).toMatchObject({ lift: 34, extended: true });
    top = finalTop;
  }
});

it('warns before each rise and only supports landing on a stationary cap', () => {
  for (const index of [0, 1, 2]) {
    const onset = 540 * index;
    expect(pistonState(onset + 119, index)).toMatchObject({ lit: true, lift: 0, extended: false });
    expect(pistonState(onset + 180, index).lift).toBeGreaterThan(0);
    expect(pistonState(onset + 244, index).extended).toBe(false);
    expect(pistonState(onset + 245, index)).toMatchObject({ lift: 34, extended: true });
    expect(pistonState(onset + 2741, index).extended).toBe(false);
  }
});

it('sounds one strike per landing window and delivers the parcel on the third strike', () => {
  const shape = () => ({
    y: 0, alpha: 1, destroyed: false,
    setPosition(_x: number, y: number) { return this.setY(y); },
    setY(y: number) { this.y = y; return this; },
    setAlpha(alpha: number) { this.alpha = alpha; return this; },
    setStrokeStyle() { return this; }, setDepth() { return this; },
    fillStyle() { return this; }, fillRoundedRect() { return this; },
    lineStyle() { return this; }, strokeRoundedRect() { return this; },
    lineBetween() { return this; }, fillRect() { return this; },
    setFillStyle() { return this; }, setScale() { return this; },
    setDisplaySize() { return this; }, destroy() { this.destroyed = true; },
  });
  const graphics: ReturnType<typeof shape>[] = [];
  const bodies: { enable: boolean }[] = [];
  const scene = {
    add: {
      rectangle: shape, circle: shape,
      graphics() { const g = shape(); graphics.push(g); return g; },
      zone() {
        const body = { enable: false, checkCollision: {}, updateFromGameObject() {} };
        bodies.push(body);
        return { ...shape(), body };
      },
    },
    physics: { add: { existing() {}, collider() { return {}; } } },
  };
  const player = { x: 1280, y: 804, body: { enable: true, blocked: { down: true }, bottom: 820, left: 1268, right: 1292 } };
  const strikes: number[] = [];
  const hall = new PistonHall(scene as unknown as Phaser.Scene,
    player as unknown as Phaser.Physics.Arcade.Sprite, index => {
      expect(bodies[index].enable).toBe(true);
      strikes.push(index);
    });
  const parcel = graphics[1];
  hall.update(16);
  hall.update(244);
  expect(strikes).toEqual([]);
  hall.update(1);
  hall.update(0);
  expect(strikes).toEqual([0]);
  expect(parcel.y).toBeGreaterThan(330);
  for (let i = 0; i < 6; i++) hall.update(180);
  expect(strikes).toEqual([0, 1, 2]);
  expect(parcel.y).toBe(330);
  hall.update(1175);
  expect(parcel.alpha).toBe(0);
  hall.update(985);
  expect(strikes).toEqual([0, 1, 2, 0]);
  hall.destroy();
  expect(graphics.every(g => g.destroyed)).toBe(true);
});

it('leaves room above the first cap and keeps the observation floor free of patrols', () => {
  const level = ALL_LEVELS[49];
  const first = PISTONS[0];
  const ceiling = level.platforms.filter(p => p.y < first.top && Math.abs(p.x - first.x) < p.w / 2 + first.width / 2);
  expect(ceiling.map(p => p.type)).toEqual(['platform_easy']);
  expect(level.enemies.some(e => e.y <= PISTON_STAMP.y && e.y > PISTON_STAMP.y - 48)).toBe(false);
});
