import { chromium } from '@playwright/test';

const ids = process.argv[2] ? process.argv[2].split(',').flatMap(part => {
  const [a,b]=part.split('-').map(Number);
  return b ? Array.from({length:b-a+1},(_,i)=>a+i) : [a];
}) : Array.from({length:90},(_,i)=>i+1);
const url=process.env.PLAYTEST_URL || 'http://127.0.0.1:5187';
const maxSeconds=Number(process.env.PLAYTEST_MAX_SECONDS || 180);
const startDelay=Math.max(0, Math.min(5000, Number(process.env.PLAYTEST_DELAY_MS) || 0));
const avoidEnemies=process.env.PLAYTEST_NO_DODGE !== '1';
const guided=process.env.PLAYTEST_ROUTES==='1';
const browser=await chromium.launch({headless:true});
const page=await browser.newPage();
let errors=[];
page.on('pageerror', e=>errors.push(e.message));
try {
  await page.goto(url);
  await page.waitForFunction(()=>window.__game?.scene.isActive('Title'));
  await page.evaluate(async guided => {
    const moduleUrl='/scripts/playtest/pilot.js?playtest='+Math.random().toString(36).slice(2);
    window.__makePilot=(await import(moduleUrl)).makePilot;
    window.__game.loop.sleep();
    // Keep the guided trial independent of browser boot time. As in a normal
    // campaign, the game has already been running before the finale starts.
    window.__pilotTime=guided ? 10000 : performance.now();
    const epoch=Date.now();
    window.__pilotDate=epoch;
    Date.now=()=>Math.floor(window.__pilotDate);
  },guided);
  const results=[];
  const debug=!!process.env.PLAYTEST_DEBUG;
  const runs=ids.map(id=>({id,checkpoint:0}));
  for(const {id,checkpoint} of runs) {
    const result=await page.evaluate(({id,checkpoint,debug,maxSeconds,startDelay,avoidEnemies,guided}) => {
      const game=window.__game, dt=1000/60;
      let t=window.__pilotTime;
      const step=()=>{
        window.__pilotDate+=dt;
        game.headlessStep(t+=dt,dt);
        if(game.scene.isActive('Game')) game.scene.getScene('Game').cameras.main.preRender();
      };
      game.scene.stop('Game');game.scene.stop('GameOver');game.scene.stop('Title');
      game.scene.start('Game',{levelIndex:id-1,lives:3,score:0,coinCount:0});
      let scene=game.scene.getScene('Game');
      for(let i=0;i<10 && (!scene.scene.isActive() || scene.currentLevelData?.id!==id);i++) step();
      if(!scene.scene.isActive() || scene.currentLevelData?.id!==id) throw Error('Levelstart '+id);
      const level=scene.currentLevelData;
      if(checkpoint) {
        const cp=level.checkpoints[checkpoint-1];
        scene.scene.restart({levelIndex:id-1,lives:3,score:0,coinCount:0,respawn:{x:cp.x,y:cp.y-40}});
        step();
        step();
      }
      const gravity=scene.physics.world.gravity.y;
      const pilot=window.__makePilot(level,gravity,{avoidEnemies});
      for (let i=0; i<Math.round(startDelay/dt) && game.scene.isActive('Game'); i++) step();
      let goalReached=false, next=false, lastLives=3, deaths=0, frame=0;
      const deathsAt=[], history=[];
      let wasDead=false, lastGround, lastInput;
      function snapshot() {
        const p=scene.player,b=p?.body;
        if(!b) return null;
        const around=group=>(group?.getChildren?.()||[]).filter(e=>e.active && e.body?.enable &&
          Math.abs(e.x-p.x)<180 && Math.abs(e.y-p.y)<120).slice(0,8).map(e=>[
            e.getData?.('type') || e.texture?.key,Math.round(e.x),Math.round(e.y),
            Math.round(e.body.velocity.x),Math.round(e.body.velocity.y)]);
        return {frame,x:Math.round(p.x),bottom:Math.round(b.bottom),vy:Math.round(b.velocity.y),
          ground:!!(b.blocked.down||b.touching.down),pilot:pilot.debug(),
          enemies:around(scene.enemies),hazards:around(scene.fallingHazards),shots:around(scene.bossProjectiles)};
      }
      for(;frame<60*maxSeconds;frame++) {
        if(!game.scene.isActive('Game')) {if(goalReached && id===90 && game.scene.isActive('GameOver')) next=true;break;}
        scene=game.scene.getScene('Game');
        if(scene.currentLevelData?.id!==id) {next=goalReached;break;}
        if(scene.isTransitioning && Math.abs(scene.player.x-level.goal.x)<100) goalReached=true;
        if(scene.lives<lastLives) {deaths+=lastLives-scene.lives;lastLives=scene.lives;}
        if(!goalReached) pilot.tick(scene,dt);
        if(!scene.isDead && !goalReached) {
          const b=scene.player.body;
          if(guided && id===66) {
            const x=scene.player.x;
            // Release early under the falling stump. At the last flight of
            // stairs, clear the wisp and sprint across the gap.
            if(x>=3335 && x<3580 && b.bottom<820) {
              scene.jumpKey.isDown=false;
              scene.cursors.right.isDown=true;
              scene.cursors.left.isDown=false;
            }
            if(x>=14800 && x<15330) {
              scene.cursors.right.isDown=true;
              scene.cursors.left.isDown=false;
              scene.runKey.isDown=x>=15100;
              scene.jumpKey.isDown=x>=15020 && x<15300;
            }
          }
          if(b.blocked.down || b.touching.down) lastGround=[Math.round(scene.player.x),Math.round(b.bottom)];
          lastInput={direction:Number(scene.cursors.right.isDown)-Number(scene.cursors.left.isDown),
            jump:scene.jumpKey.isDown,sprint:scene.runKey.isDown,fire:scene.shootKey.isDown};
        }
        const before=debug && !scene.isDead ? snapshot() : null;
        if(debug && !scene.isDead) {
          const p=scene.player,b=p.body,d=pilot.debug();
          history.push([frame,Math.round(p.x),Math.round(b.bottom),Math.round(b.velocity.y),
            !!(b.blocked.down||b.touching.down),d.phase,d.current,d.path?.[0],
            !!scene.jumpKey.isDown,Number(scene.cursors.right.isDown)-Number(scene.cursors.left.isDown)]);
          if(history.length>120) history.shift();
        }
        step();
        if(scene.isDead && !wasDead) {
          if(debug) deathsAt.push({...before,history:[...history]});
          wasDead=true;
        } else if(!scene.isDead) wasDead=false;
      }
      window.__pilotTime=t;
      return {id,checkpoint,guided,startDelay,checkpoints:level.checkpoints?.length??0,lastGround,lastInput,
        goalReached,next,frames:frame,seconds:Math.round(frame/60),deaths,
        x:Math.round(scene.player?.x??0),bottom:Math.round(scene.player?.body?.bottom??0),
        coins:scene.coinCount,need:level.coinGoal||0,dead:scene.isDead,debug:pilot.debug(),
        ...(debug?{deathsAt,...(!next?{history}: {})}: {})};
    },{id,checkpoint,debug,maxSeconds,startDelay,avoidEnemies,guided});
    if(!checkpoint && process.env.PLAYTEST_CHECKPOINTS==='1') {
      for(let i=1;i<=result.checkpoints;i++) runs.push({id,checkpoint:i});
    }
    results.push(result);
    console.log(JSON.stringify(result));
  }
  console.log(JSON.stringify({passed:results.filter(r=>r.next).length,total:results.length,errors}));
  if(results.some(r=>!r.next)||errors.length) process.exitCode=1;
} finally { await browser.close(); }
