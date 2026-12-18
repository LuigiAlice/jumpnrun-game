import { describe, expect, it, vi } from 'vitest';
import { ALL_LEVELS } from '../src/data/levels';
import { directParcelRoute, PARCEL_BELT_SPEEDS } from '../src/data/levels/parcelRouteData';
import { PARCEL_LABEL, PARCEL_STACK, ParcelRoute, parcelBeltHeight, parcelPlan, parcelPose } from '../src/engine/ParcelRoute';

const source = ALL_LEVELS[48];
const level = directParcelRoute(source);
const plan = parcelPlan(level);

function phaseTimes() {
  const found = new Map<string, number>();
  for (let ms = 0; ms < 40000; ms += 5) {
    const pose = parcelPose(ms, plan);
    if (!found.has(pose.phase)) found.set(pose.phase, ms);
    if (pose.phase === 'reset') break;
  }
  return found;
}

describe('factory parcel route', () => {
  it('changes only the two belt directions and permits looking back', () => {
    const snapshot = JSON.stringify(source);
    expect(directParcelRoute(ALL_LEVELS[47])).toBe(ALL_LEVELS[47]);
    expect(level.cameraMode).toBe('bidirectional');
    expect(level.platforms.filter(p => p.conveyor !== undefined).map(p => p.conveyor))
      .toEqual(level.platforms.filter(p => p.conveyor !== undefined).map(p =>
        p.conveyor! > 0 ? PARCEL_BELT_SPEEDS.outgoing : PARCEL_BELT_SPEEDS.returning));
    expect(directParcelRoute(level)).toEqual(level);
    expect(JSON.stringify(source)).toBe(snapshot);
  });

  it('follows the actual belt treads and clears the rising step', () => {
    expect(plan.first.map(s => s.top)).toEqual([520, 565, 605, 520]);
    expect(plan.second.map(s => s.top)).toEqual([560]);
    expect(parcelBeltHeight(2650, plan.first, plan.firstSpeed)).toBe(504);
    expect(parcelBeltHeight(2770, plan.first, plan.firstSpeed)).toBe(549);
    expect(parcelBeltHeight(2900, plan.first, plan.firstSpeed)).toBe(589);
    expect(parcelBeltHeight(3000, plan.first, plan.firstSpeed) + 16).toBeLessThan(520);
    expect(parcelBeltHeight(3100, plan.first, plan.firstSpeed)).toBe(504);
  });

  it('visits the lift, stack, rail and counter-belt in order at real belt speeds', () => {
    const times = phaseTimes();
    expect([...times.keys()]).toEqual(['hold', 'launch', 'outgoing', 'deck', 'pit', 'lift', 'stackHop',
      'stack', 'shelfHop', 'rampHop', 'ramp', 'hoist', 'rail', 'lower', 'feed', 'returning', 'unload', 'reset']);
    const outgoing = times.get('outgoing')! + 200;
    expect(parcelPose(outgoing + 1000, plan).x - parcelPose(outgoing, plan).x).toBeCloseTo(plan.firstSpeed);
    const returning = times.get('returning')! + 200;
    expect(parcelPose(returning + 1000, plan).x - parcelPose(returning, plan).x).toBeCloseTo(-plan.secondSpeed);
    const stack = parcelPose(times.get('stack')! + 100, plan);
    expect(stack).toMatchObject({ x: PARCEL_STACK.x, y: PARCEL_STACK.top - 16, alpha: 1 });
    expect(parcelPose(times.get('reset')! + 100, plan).alpha).toBe(0);
    expect(parcelPose(4000, plan)).toEqual(parcelPose(4000, plan));
    const reused = parcelPose(0, plan);
    expect(parcelPose(4000, plan, reused)).toBe(reused);
    expect(reused).toEqual(parcelPose(4000, plan));
  });

  it('places the optional stack and label within jumping distance of fixed ground', () => {
    const floorAt = (x: number, y: number) => level.platforms.some(p =>
      Math.abs(p.x - x) <= p.w / 2 && p.y - p.h / 2 === y);
    expect(floorAt(PARCEL_STACK.x, 720)).toBe(true);
    expect(floorAt(4160, 670)).toBe(true);
    expect(floorAt(4260, 560)).toBe(true);
    expect(floorAt(PARCEL_LABEL.x, 560)).toBe(true);
    expect(560 - PARCEL_LABEL.y).toBeLessThan(900 ** 2 / (2 * 2000));
    expect(level.fireBars?.some(bar => Math.abs(bar.x - PARCEL_LABEL.x) < 250)).toBe(true);
  });

  it('activates the top only while the parcel rests, awards the label once and frees all objects', () => {
    const graphics: any[] = [];
    const zones: any[] = [];
    const colliders: any[] = [];
    const shape = () => {
      const o: any = { destroy: vi.fn(), setText: vi.fn() };
      for (const name of ['setDepth','setOrigin','setPosition','setRotation','setAlpha','setVisible','clear','fillStyle',
        'fillRoundedRect','fillRect','lineStyle','lineBetween','fillCircle','strokeRoundedRect']) {
        o[name] = vi.fn().mockReturnValue(o);
      }
      return o;
    };
    const scene = {
      add: {
        graphics() { const g = shape(); graphics.push(g); return g; },
        text() { const t = shape(); graphics.push(t); return t; },
        zone() {
          const z = { body: { enable: true, checkCollision: {} }, destroy: vi.fn() };
          zones.push(z);
          return z;
        },
      },
      physics: { add: {
        existing() {},
        collider() { const c = { world: {}, destroy: vi.fn() }; colliders.push(c); return c; },
      } },
    };
    const body = { enable: true, center: { x: 1850 }, halfWidth: 11,
      left: 1839, right: 1861, top: 500, bottom: 532, blocked: { down: true }, touching: { down: false } };
    const note = vi.fn(), reward = vi.fn();
    const route = ParcelRoute.create(scene as any, { body } as any, level, note, reward)!;
    const drawCalls = graphics.map(g => g.fillStyle.mock.calls.length);
    expect(zones[1].body.enable).toBe(false);
    const stackTime = phaseTimes().get('stack')! + 10;
    route.update(stackTime);
    expect(graphics.map(g => g.fillStyle.mock.calls.length)).toEqual(drawCalls);
    expect(zones[1].body.enable).toBe(true);
    Object.assign(body, { left: PARCEL_STACK.x - 11, right: PARCEL_STACK.x + 11, bottom: 624 });
    body.center.x = PARCEL_STACK.x;
    route.update(0);
    expect(note).toHaveBeenCalledWith(2);
    Object.assign(body, { left: PARCEL_LABEL.x - 11, right: PARCEL_LABEL.x + 11,
      top: PARCEL_LABEL.y - 16, bottom: PARCEL_LABEL.y + 16 });
    body.center.x = PARCEL_LABEL.x;
    route.update(0);
    route.update(0);
    expect(reward).toHaveBeenCalledOnce();
    route.update(1000);
    expect(zones[1].body.enable).toBe(false);
    route.destroy();
    route.destroy();
    expect([...graphics, ...zones, ...colliders].every(o => o.destroy.mock.calls.length === 1)).toBe(true);
  });
});
