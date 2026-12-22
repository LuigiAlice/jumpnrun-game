// Exercise the optional garden moments with real input and Arcade physics.
// The only teleport places Milli beside the marker at the beginning of a probe.
export function probeMoment(scene, id, step) {
  const moment = scene.gardenMoments;
  if (!moment?.site || !moment?.spec) return { id, ok: false, reason: 'missing site' };
  const { x, floor } = moment.site;
  const action = moment.spec.action;
  const body = scene.player.body;
  body.reset(x - 110, floor - body.halfHeight - 3);
  body.updateFromGameObject();
  body.prev.copy(body.position); body.prevFrame.copy(body.position);
  const input = (dir, jump) => {
    scene.cursors.left.isDown = dir < 0;
    scene.cursors.right.isDown = dir > 0;
    scene.cursors.up.isDown = false;
    scene.jumpKey.isDown = jump;
    scene.runKey.isDown = false;
  };
  const grounded = () => body.blocked.down || body.touching.down;
  let previousJump = false;
  let holdFrames = 0;
  const trace = [];
  for (let frame = 0; frame < 900 && !moment.hasResponded && !scene.isDead; frame++) {
    const s = moment.state;
    const dx = body.center.x - x;
    let target = 0, jump = false;
    switch (action) {
      case 'bloom':
        target = [-65, 0, 65][Math.min(2, s.step)];
        jump = grounded() && !previousJump && Math.abs(dx - target) < 14;
        break;
      case 'race':
        target = s.step ? 65 : -75;
        jump = s.step === 1 && grounded() && !previousJump && dx < -30;
        break;
      case 'knock':
        target = 0;
        jump = grounded() && !previousJump && Math.abs(dx) < 20 && s.elapsed % 1800 < 300;
        break;
      case 'feed':
        target = [-75, 0, 75][Math.min(2, s.step)];
        jump = grounded() && !previousJump && Math.abs(dx - target) < 14;
        break;
      case 'melody':
        target = [-80, 80, 0][Math.min(2, s.step)];
        break;
      case 'land':
        target = s.step ? 65 : -65;
        jump = grounded() && !previousJump && Math.abs(dx - target) < 14;
        break;
      case 'trace': target = [-80, 0, 80][Math.min(2, s.step)]; break;
      case 'turn': target = s.step === 1 ? 75 : -75; break;
      case 'hold': target = 0; break;
      case 'jump':
        target = s.step ? 40 : -40;
        jump = grounded() && !previousJump && Math.abs(dx - target) < 18;
        break;
      case 'follow': target = 78 * Math.sin(s.elapsed / 590 - Math.PI / 2); break;
      case 'push': target = 145; break;
      case 'echo': target = s.step === 0 ? -75 : s.step === 1 ? 75 : dx; break;
      case 'timing':
        target = 0;
        jump = grounded() && !previousJump && Math.abs(dx) < 22 && s.elapsed % 1800 < 570;
        break;
      case 'choose': target = s.choice ? 0 : -75; break;
      case 'shoot':
        target = 0; jump = grounded() && !previousJump && Math.abs(dx) < 20; break;
      case 'collect': {
        const i = [0, 1, 2].find(i => !(s.found & (1 << i))) ?? 0;
        target = [-80, 0, 80][i];
        jump = i === 1 && grounded() && !previousJump && Math.abs(dx - target) < 20;
        break;
      }
    }
    if (jump && !previousJump && holdFrames === 0) holdFrames = 20;
    jump = holdFrames > 0;
    if (holdFrames > 0) holdFrames--;
    const dir = Math.abs(dx - target) <= 3 ? 0 : Math.sign(target - dx);
    input(dir, jump);
    previousJump = jump;
    if (frame % 150 === 0) trace.push([frame, Math.round(dx), Math.round(body.bottom - floor), s.step, s.found]);
    if (process.env.MOMENT_DEBUG && frame < 110 && frame % 5 === 0) console.error({
      id, frame, site: moment.site, dx: Math.round(dx), feet: Math.round(body.bottom - floor),
      vy: Math.round(body.velocity.y), grounded: grounded(), jump, found: s.found,
      nearby: [scene.solidPlatforms, scene.platforms, scene.movingPlatforms, scene.questionBlocks]
        .flatMap(group => group.getChildren()).filter(o => o.body?.enable && Math.abs(o.body.center.x - x) < 70 &&
          Math.abs(o.body.top - floor) < 150)
        .map(o => [o.getData('sourcePlatformType'), Math.round(o.body.top - floor), Math.round(o.body.left - x), Math.round(o.body.right - x)])
    });
    step();
  }
  input(0, false);
  return { id, action, ok: moment.hasResponded && !scene.isDead,
    ...(moment.hasResponded && !scene.isDead ? {} : { trace, final: moment.state, dead: scene.isDead }) };
}
