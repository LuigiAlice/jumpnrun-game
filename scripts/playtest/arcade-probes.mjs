// Drives the real GameScene through its keyboard controls. Each probe starts
// near the first station; all subsequent movement uses Arcade Physics.
import { makePilot } from './pilot.js';
const grounded = b => b.blocked.down || b.touching.down;

function keys(scene, x, jump = false, up = false) {
  const px = scene.player.body.center.x;
  scene.cursors.left.isDown = x < px - 4;
  scene.cursors.right.isDown = x > px + 4;
  scene.cursors.up.isDown = up;
  scene.cursors.down.isDown = false;
  scene.jumpKey.isDown = jump;
  scene.runKey.isDown = false;
}

function supportAhead(scene, direction) {
  const b = scene.player.body;
  const x = b.center.x + direction * 34;
  const groups = [scene.solidPlatforms, scene.platforms, scene.movingPlatforms, scene.questionBlocks,
    { getChildren: () => scene.stageEvents?.platforms ?? [] },
    { getChildren: () => (scene.middleMovingLandmarks?.landings ?? []).map(l => l.zone) }];
  return groups.some(group => (group?.getChildren?.() ?? []).some(p => {
    const s = p.body;
    return s?.enable && x >= s.left - 4 && x <= s.right + 4 &&
      s.top >= b.bottom - 8 && s.top <= b.bottom + 50;
  }));
}

function middlePoint(point, clock) {
  if (point.raft === undefined) return point;
  const t = clock / 1000, side = point.raft === 0 ? 1 : -1;
  return { ...point, x: 10000 + side * 80 * Math.sin(t * 0.75),
    y: (point.raft === 0 ? 650 : 674) + side * 2 * Math.sin(t) };
}

// Use a short jump to clear gaps/risers. A jump is held long enough for a
// full-height arc. No position, velocity, collision or progress is changed.
function controller() {
  let hold = 0, lastTarget = '', turnDirection = 0, drop;
  return (scene, target, action) => {
    const b = scene.player.body, x = b.center.x, floor = b.bottom;
    const name = `${target.x}:${target.y}:${action}`;
    if (name !== lastTarget) { lastTarget = name; turnDirection = 0; drop = undefined; }
    let dest = target.x;
    if (action === 'turn') {
      if (!turnDirection) turnDirection = x <= target.x ? 1 : -1;
      if (Math.abs(x - target.x) < 14) {
        const vx = b.velocity.x;
        if (Math.abs(vx) > 20) turnDirection = -Math.sign(vx);
        else dest = target.x + turnDirection * 18;
      }
      if (Math.abs(x - target.x) >= 14) dest = target.x + turnDirection * 18;
    }
    // Drop off an intervening ledge when the requested surface is below it.
    // This uses only horizontal input and gravity.
    if (!drop && grounded(b) && Math.abs(x - target.x) < 12 && target.y > floor + 12 &&
        !['touch', 'swim', 'key', 'jump', 'fall'].includes(action)) {
      const groups = [scene.solidPlatforms, scene.platforms, scene.movingPlatforms,
        scene.questionBlocks, { getChildren: () => scene.stageEvents?.platforms ?? [] }];
      const support = groups.flatMap(g => g?.getChildren?.() ?? []).map(p => p.body)
        .filter(p => p?.enable && Math.abs(p.top - floor) < 5 && b.right > p.left && b.left < p.right)
        .sort((a, c) => (a.right - a.left) - (c.right - c.left))[0];
      if (support && support.right - support.left < 500) {
        const left = x - support.left, right = support.right - x;
        const dir = left < right ? -1 : 1;
        drop = { phase: 'exit', exit: dir < 0 ? support.left - b.halfWidth - 8 : support.right + b.halfWidth + 8,
          dir, start: floor, wait: x };
      }
    }
    if (drop) {
      if (drop.phase === 'exit' && (x - drop.exit) * drop.dir >= 0) {
        drop.phase = 'fall'; drop.wait = x;
      }
      if (drop.phase === 'fall' && floor >= drop.start + 40) drop.phase = 'return';
      dest = drop.phase === 'exit' ? drop.exit : drop.phase === 'fall' ? drop.wait : target.x;
      if (drop.phase === 'return' && (grounded(b) || floor >= target.y - 5)) drop = undefined;
      keys(scene, dest);
      return;
    }
    const dir = Math.abs(dest - x) > 5 ? Math.sign(dest - x) : 0;
    const swim = action === 'swim';
    const airAction = action === 'jump' || action === 'fall' || action === 'landJump';
    const near = Math.abs(x - target.x) < 30;
    const aimUp = action === 'touch' && near && b.center.y > target.y + 12 &&
      b.center.y < target.y + 210;
    const needJump = grounded(b) && (
      (airAction && near) || aimUp ||
      (action === 'block' && near && b.top > target.y + 16) ||
      (['land', 'pause', 'turn'].includes(action) && target.y < floor - 35 && Math.abs(x - target.x) < 240) ||
      (dir && (!supportAhead(scene, dir) || (dir > 0 ? b.blocked.right : b.blocked.left)))
    );
    if (needJump && hold === 0) hold = 28;
    if (hold > 0) hold--;
    const water = scene.currentLevelData.biome === 'water' ||
      (scene.currentLevelData.waterZones ?? []).some(z => x >= z.x && x <= z.x + z.w &&
        b.center.y >= z.y && b.center.y <= z.y + z.h);
    const jump = ((swim || (action === 'touch' && water && near)) &&
      b.center.y >= target.y - 5) || hold > 0;
    // Keep an upward marker in the body while jumping in place.
    if (airAction && near && hold > 0) dest = x;
    if (action === 'pause' && near && Math.abs(floor - target.y) < 5) dest = x;
    keys(scene, dest, jump, swim);
  };
}

function firstPosition(snapshot, id) {
  if (id <= 30) {
    const first = snapshot.steps[0];
    return { x: first.x, y: first.y, block: first.action === 'block',
      centre: ['touch', 'swim', 'key'].includes(first.action) };
  }
  if (id <= 60) {
    const first = snapshot.plan.first;
    return { x: first.x, y: first.y, centre: first.kind === 'near' };
  }
  const first = snapshot.marks[0];
  return { x: first.x, y: snapshot.ledge.top + 75, centre: false };
}

function floorBelow(scene, point) {
  const groups = [scene.solidPlatforms, scene.platforms, scene.movingPlatforms];
  const floor = groups.flatMap(g => g?.getChildren?.() ?? []).map(p => p.body)
    .filter(b => b?.enable && point.x >= b.left && point.x <= b.right && b.top >= point.y + 16)
    .sort((a, b) => a.top - b.top)[0];
  return floor?.top;
}

/** Probe a station fixture, or approach it from the real level start. */
export function probeDiscovery(scene, id, step, dt, natural = false) {
  // Measure only this find via the scene's explicit payout hook. Coins,
  // enemies and main-path bonuses also change the score but never notify it.
  const previousListener = scene.discoveryAwardListener;
  const payouts = [];
  scene.discoveryAwardListener = amount => { payouts.push(amount); };
  try {
    const result = runDiscovery(scene, id, step, dt, natural);
    if (!result.ok) return { ...result, payouts };
    // Keep contact for a few updates to catch repeated awards.
    for (let i = 0; i < 5 && !scene.isDead && scene.scene.isActive(); i++) step();
    if (scene.isDead)
      return { ...result, ok: false, reason: 'died after discovery completion', payouts };
    if (payouts.length !== 1 || payouts[0] !== 500)
      return { ...result, ok: false, reason: 'expected one 500-point discovery reward', payouts };
    return { ...result, reward: payouts[0] };
  } finally {
    scene.discoveryAwardListener = previousListener;
  }
}

function runDiscovery(scene, id, step, dt, natural) {
  const snapshot = () => id <= 30 ? scene.worldScenes0105?.sideDiscovery
    : id <= 60 ? scene.worldScenes0610?.sideDiscoverySnapshot
      : scene.worldScenes1115?.discoveryState;
  const initial = snapshot();
  if (!initial) return { id, ok: false, reason: 'no discovery' };
  // Isolate route contacts from unrelated enemy hits at artificial starts.
  if (!natural) scene.makeInvincible(60000);
  // Stage targets are initially disabled. Touch the real trigger and allow its
  // normal tween to finish before placing the probe at the first side station.
  const event = id >= 31 && id <= 60 ? scene.currentLevelData.stageEvents?.[0] : undefined;
  if (event && !natural) {
    const b = scene.player.body, trigger = event.trigger;
    b.reset(trigger.x + trigger.w / 2, trigger.y + trigger.h / 2);
    for (let i = 0; i < 5 && scene.stageEvents?.colliders?.at(-1)?.active; i++) step();
    if (scene.stageEvents?.colliders?.at(-1)?.active)
      return { id, ok: false, reason: 'stage trigger not reached' };
    const p = scene.currentLevelData.playerStart;
    b.reset(p.x, p.y);
    for (let i = 0; i < 80 && !scene.isDead; i++) step();
    if (process.env.PLAYTEST_TRACE) console.error(JSON.stringify({ id, stage:
      scene.stageEvents?.platforms?.map(p => [p.x, p.y, p.body.enable, p.body.left, p.body.top]),
      triggerActive: scene.stageEvents?.colliders?.at(-1)?.active,
      player: [scene.player.body.center.x, scene.player.body.center.y, scene.isDead] }));
  }
  const start = firstPosition(initial, id);
  if (start.block) {
    const floor = floorBelow(scene, start);
    if (floor === undefined) return { id, ok: false, reason: 'no floor below block' };
    start.y = floor;
  }
  if (process.env.PLAYTEST_TRACE) console.error(JSON.stringify({ id, initial,
    event: event && { trigger: event.trigger, targets: event.targets } }));
  const body = scene.player.body;
  if (natural) {
    const approachY = start.centre ? floorBelow(scene, start) : start.y;
    if (approachY === undefined) return { id, ok: false, reason: 'no floor below first station' };
    const level = scene.currentLevelData;
    const pilot = makePilot({ ...level, goal: { ...level.goal, x: start.x, y: approachY + 12 } },
      scene.physics.world.gravity.y, { avoidEnemies: true });
    let arrived = false;
    for (let frame = 0; frame < 5400; frame++) {
      if (scene.isDead || !scene.scene.isActive())
        return { id, ok: false, reason: scene.isDead ? 'died on approach' : 'scene ended on approach',
          frame, at: [Math.round(body.center.x), Math.round(body.bottom)] };
      if (Math.abs(body.center.x - start.x) < 30 && Math.abs(body.bottom - approachY) < 45) {
        arrived = true; break;
      }
      pilot.tick(scene, dt);
      step();
    }
    if (!arrived) return { id, ok: false, reason: 'pilot did not reach station',
      at: [Math.round(body.center.x), Math.round(body.bottom)], pilot: pilot.debug() };
  } else {
    body.reset(start.x, start.centre ? start.y : start.y - body.height / 2 - 2);
  }
  const control = controller();
  let last = '', stalled = 0;
  for (let frame = 0; frame < 1500; frame++) {
    const s = snapshot();
    if (!s || scene.isDead || !scene.scene.isActive()) return { id, ok: false, reason: 'death or scene ended', frame };
    let target, action;
    if (id <= 30) {
      if (s.complete) { keys(scene, body.center.x); return { id, ok: true, frame }; }
      target = s.steps[s.index]; action = target.action;
    } else if (id <= 60) {
      if (s.state.finished) { keys(scene, body.center.x); return { id, ok: true, frame }; }
      const via = s.state.opened && s.state.next < s.plan.via.length;
      target = middlePoint(!s.state.opened ? s.plan.first : via ? s.plan.via[s.state.next] : s.plan.last, s.state.clock);
      if (id === 38 && target.x > 3000 && scene.middleWorldScenes?.courtAge[1] < 420) {
        target = { x: 3050, y: 780, kind: 'land' };
        action = 'pause';
      }
      action ??= !s.state.opened || via ? (target.kind === 'near' ? 'touch' : 'land')
        : s.plan.finish === 'hold' ? 'pause' : s.plan.finish === 'touch' ? 'touch' : s.plan.finish;
    } else {
      if (s.claimed) { keys(scene, body.center.x); return { id, ok: true, frame }; }
      if (s.step >= s.total) {
        target = { x: s.ledge.x, y: s.ledge.top };
        action = s.ledge.open ? 'land' : 'pause';
      } else {
        const mark = s.marks[s.step];
        target = { x: mark.x, y: mark.kind === 'floor' ? mark.y : mark.y };
        action = mark.kind === 'air' ? 'jump' : s.action === 'pause' && s.step === 0 ? 'pause'
          : s.action === 'turn' && s.step === 2 ? 'turn' : s.action === 'land' ? 'landJump' : 'touch';
      }
    }
    const signature = JSON.stringify([target.x, target.y, action]);
    stalled = signature === last ? stalled + 1 : 0;
    last = signature;
    if (stalled > 450) return { id, ok: false, reason: 'stalled', action, target,
      at: [Math.round(body.center.x), Math.round(body.bottom)], frame,
      floors: [scene.solidPlatforms, scene.platforms, scene.movingPlatforms,
        ...((scene.stageEvents?.platforms ?? []).map(p => ({ getChildren: () => [p] })))]
        .flatMap(g => g?.getChildren?.() ?? []).map(p => p.body)
        .filter(b => b?.enable && target.x >= b.left && target.x <= b.right)
        .map(b => [Math.round(b.top), Math.round(b.bottom), Math.round(b.left), Math.round(b.right)])
        .sort((a, b) => a[0] - b[0]).slice(0, 12) };
    control(scene, target, action);
    step();
    if (process.env.PLAYTEST_TRACE && frame > 400 && frame % 50 === 0)
      console.error(JSON.stringify({ id, frame, target, at: [body.center.x, body.bottom],
        velocity: [body.velocity.x, body.velocity.y], grounded: grounded(body) }));
  }
  return { id, ok: false, reason: 'timeout', at: [Math.round(body.center.x), Math.round(body.bottom)] };
}
