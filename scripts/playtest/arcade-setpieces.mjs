// Exercises early optional set pieces with real input and Arcade physics.
export function probeSetpiece(scene, id, step) {
  const room = scene.earlySetpieces;
  if (!room?.pocket || !room?.kind) return { id, ok: false, reason: 'missing room' };
  const { x, floor, width } = room.pocket;
  const kind = room.kind;
  const b = scene.player.body;
  const set = (dir, jump, down = false) => {
    scene.cursors.right.isDown = dir > 0;
    scene.cursors.left.isDown = dir < 0;
    scene.cursors.up.isDown = false;
    scene.cursors.down.isDown = down;
    scene.jumpKey.isDown = jump;
    scene.runKey.isDown = false;
  };
  const tick = count => { for (let i = 0; i < count; i++) step(); };
  b.reset(x + 25, floor - b.halfHeight - 3);
  b.updateFromGameObject();
  b.prevFrame.copy(b.position);
  set(0, false);
  tick(12);
  set(0, false, true);
  tick(2);
  const entered = room.inRoom;
  set(0, false);
  tick(2);
  if (!entered) return { id, ok: false, reason: 'entry' };
  let wasJump = false;
  for (let frame = 0; frame < 450 && !room.rewarded && !scene.isDead; frame++) {
    const dx = b.center.x - x;
    let dir = 1, jump = false;
    if (kind === 'fish' || kind === 'floe') {
      const px = room.platform.x;
      if (kind === 'floe' && room.rideTime > 0) {
        dir = 0;
      } else if (!room.launched) {
        const d = px - b.center.x;
        dir = Math.abs(d) > 10 ? Math.sign(d) : 0;
        jump = (b.blocked.down || b.touching.down) && !wasJump && Math.abs(d) < 120;
      } else if (kind === 'fish' && dx > 220) dir = 0;
    } else {
      if (room.stormLaunch) dir = dx < 225 ? 1 : 0;
      else if (dx < 110) dir = 1;
      else dir = 0;
      const grounded = b.blocked.down || b.touching.down;
      jump = room.stormLaunch || (grounded && dx >= 110 && dx < 147 &&
        ((room.elapsed + 1000 / 60) % 1600 >= 850) && ((room.elapsed + 1000 / 60) % 1600 < 1250));
    }
    set(dir, jump);
    wasJump = jump;
    step();
    if (dx > width + 10) break;
  }
  const rewarded = room.rewarded;
  set(1, false);
  for (let i = 0; i < 100 && room.inRoom && !scene.isDead; i++) step();
  set(0, false);
  return { id, kind, entered, rewarded, exited: !room.inRoom, alive: !scene.isDead,
    ok: entered && rewarded && !room.inRoom && !scene.isDead };
}
