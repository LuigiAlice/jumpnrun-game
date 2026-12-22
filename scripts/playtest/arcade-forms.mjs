// Exercises each optional form room with real GameScene input and Arcade physics.
// Only the starting position is placed near the entrance.
export function probeForms(scene, id, step) {
  const room = scene.forms;
  if (!room?.pocket || !room?.definition) return { id, ok: false, reason: 'missing room' };
  const { x, floor, width } = room.pocket;
  const form = room.definition.form;
  const body = scene.player.body;
  const keys = scene.cursors;
  const set = (right, jump, down = false) => {
    keys.right.isDown = right;
    keys.left.isDown = false;
    keys.up.isDown = false;
    keys.down.isDown = down;
    scene.jumpKey.isDown = jump;
    scene.runKey.isDown = false;
  };
  const tick = (count = 1) => { for (let i = 0; i < count; i++) step(); };
  body.reset(x + 25, floor - body.halfHeight - 3);
  body.updateFromGameObject();
  body.prevFrame.copy(body.position);
  set(false, false);
  tick(12);
  set(false, false, true);
  tick(2);
  const entered = room.inForm;
  set(false, false);
  tick(2);
  if (!entered) return { id, ok: false, reason: 'entry' };
  for (let frame = 0; frame < 360 && !room.rewarded && !scene.isDead; frame++) {
    const dx = body.center.x - x;
    let right = true, jump = false;
    if (form === 'bee') jump = dx >= 55 && frame % 12 < 5;
    else if (form === 'glider') jump = true;
    else if (form === 'frog') { jump = dx >= 92; if (dx > 220) right = false; }
    else if (form === 'bubble') { jump = true; if (dx > 172) right = false; }
    set(right, jump);
    step();
    if (dx > width + 10) break;
  }
  const rewarded = room.rewarded;
  const active = room.inForm;
  set(true, false);
  for (let i = 0; i < 100 && room.inForm && !scene.isDead; i++) step();
  set(false, false);
  return { id, form, entered, rewarded, exited: !room.inForm, alive: !scene.isDead,
    ok: entered && rewarded && active && !room.inForm && !scene.isDead };
}
