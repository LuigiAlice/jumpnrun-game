// A game-time keyboard pilot for Chromium playtests. It only presses normal
// game keys. Geometry is read from the level; all movement uses Arcade Physics.
const SOLID = new Set(['grass','stone','brick','brick_secret','brick_multi','cave','castle','metal','wood','sand','snow','ruins','space','sandstone','ground','cloud','water','hidden','pipe','pipe_top','ice']);
const EPS = 0.1;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function rect(p) {
  return { l: p.x-p.w/2, r:p.x+p.w/2, t:p.y-p.h/2, b:p.y+p.h/2, type:p.type };
}
function intersects(a, b) {
  return a.l < b.r-EPS && a.r > b.l+EPS && a.t < b.b-EPS && a.b > b.t+EPS;
}

export function makePilot(level, gravity, options = {}) {
  const height = 32, halfWidth = 11, speed = 300, jump = 900;
  const surfaces = level.platforms.filter(p => p.type !== 'lava' && p.type !== 'hidden' && !p.crumble)
    .map(rect);
  const solids = level.platforms.filter(p => SOLID.has(p.type)).map(rect);
  // Question blocks have solid bodies too.
  for (const q of level.questionBlocks) {
    const block=rect({ ...q, w:32, h:32, type:'question' });
    solids.push(block);
    surfaces.push(block);
  }
  const spikes = (level.spikes || []).map(p => ({l:p.x-12,r:p.x+12,t:p.y-8,b:p.y+8}));
  const lava = level.platforms.filter(p => p.type === 'lava').map(rect);
  const stageSurfaces=(level.stageEvents||[]).flatMap(e=>e.targets)
    .map(p=>({...rect(p),type:'platform_stage'}));
  const oneWaySurfaces=surfaces.filter(s=>s.type.startsWith('platform_'));
  const cells = new Map(), cellSize=240;
  for (const s of solids) for(let c=Math.floor(s.l/cellSize); c<=Math.floor(s.r/cellSize); c++) {
    if(!cells.has(c)) cells.set(c, []); cells.get(c).push(s);
  }
  const nearby = x => cells.get(Math.floor(x/cellSize)) || [];
  const surfaceCells = new Map();
  for(const s of surfaces) for(let c=Math.floor(s.l/cellSize);c<=Math.floor(s.r/cellSize);c++) {
    if(!surfaceCells.has(c)) surfaceCells.set(c,[]);
    surfaceCells.get(c).push(s);
  }
  const localSurfaces = x => surfaceCells.get(Math.floor(x/cellSize)) || [];
  const clear = (x, bottom) => {
    const body={l:x-halfWidth+1,r:x+halfWidth-1,t:bottom-height+1,b:bottom-1};
    return !nearby(x).some(s => intersects(body,s));
  };
  const supported = (x, top) => localSurfaces(x).some(s => Math.abs(s.t-top)<2 && x>s.l-4 && x<s.r+4);
  const dangerous = (x,bottom) => spikes.some(s => intersects({l:x-halfWidth,r:x+halfWidth,t:bottom-height,b:bottom},s));
  const nodes=[];
  const add = (x, y) => {
    if (!clear(x,y) || dangerous(x,y)) return;
    if(nodes.some(n => Math.abs(n.x-x)<2 && Math.abs(n.y-y)<2)) return;
    nodes.push({x,y,edges:[]});
  };
  for (const s of surfaces) {
    if(s.r-s.l<12) continue;
    // Arcade bodies can jump from the very edge of a surface.
    const inset=Math.min(1,(s.r-s.l)/3);
    add(s.l+inset,s.t); add(s.r-inset,s.t);
    for(let x=Math.ceil((s.l+inset)/64)*64; x<s.r-inset; x+=64) add(x,s.t);
  }
  // Exact goal and coin positions make the final overlap predictable.
  for(const p of [level.goal, ...level.coins, level.playerStart]) {
    const under=surfaces.filter(s=>p.x>s.l+8 && p.x<s.r-8 && s.t>=p.y-36 && s.t<=p.y+100)
      .sort((a,b)=>a.t-b.t)[0];
    if(under) add(p.x,under.t);
  }
  function walkable(a,b) {
    if(Math.abs(a.y-b.y)>2 || Math.abs(a.x-b.x)>105) return false;
    const count=Math.ceil(Math.abs(a.x-b.x)/8);
    for(let i=1;i<=count;i++) {
      const x=a.x+(b.x-a.x)*i/count;
      if(!supported(x,a.y)||!clear(x,a.y)||dangerous(x,a.y)) return false;
    }
    return true;
  }
  function jumpEdge(a,b,avoidStage=false) {
    const dy=b.y-a.y, disc=jump*jump+2*gravity*dy;
    if(disc<=0 || dy>950) return null;
    const duration=(jump+Math.sqrt(disc))/gravity;
    const dx=b.x-a.x, dist=Math.abs(dx), dir=Math.sign(dx);
    // Allow a short delay before steering to clear a wall or an overhang.
    for(const delay of [0,0.12,0.24,0.36]) {
      if(dist > (duration-delay)*speed-8) continue;
      let valid=true, ceiling=false;
      const steps=Math.ceil(duration*45);
      for(let k=1;k<steps;k++) {
        const t=duration*k/steps;
        const x=a.x+dir*Math.min(dist,Math.max(0,t-delay)*speed);
        const bottom=a.y-jump*t+gravity*t*t/2;
        if(!clear(x,bottom)) {
          const previous= a.y-jump*(t-duration/steps)+gravity*(t-duration/steps)**2/2;
          ceiling=nearby(x).some(s=>x+halfWidth>s.l && x-halfWidth<s.r &&
            previous-height>=s.b-EPS && bottom-height<s.b);
          valid=false;break;
        }
        if(dangerous(x,bottom)) {valid=false;break;}
        // A one-way surface would land the player before the intended one.
        const crosses=s=>x>s.l-8 && x<s.r+8 && bottom>=s.t && bottom<s.t+gravity*t*duration/steps+2;
        if(t>jump/gravity && k<steps-2 && (oneWaySurfaces.some(crosses) ||
          (avoidStage && stageSurfaces.some(crosses)))) {
          valid=false; break;
        }
      }
      if(valid) return {to:b, kind:'jump', delay, duration, cost:duration+0.28};
      // An overhang can shorten a jump. Simulate the head contact before
      // rejecting the edge, including the subsequent fall.
      if(ceiling) {
        const shortened=jumpUnderCeiling(a,b,delay,avoidStage);
        if(shortened) return shortened;
      }
    }
    return null;
  }
  function jumpUnderCeiling(a,b,delay,avoidStage) {
    const direction=Math.sign(b.x-a.x), distance=Math.abs(b.x-a.x), dt=1/90;
    let bottom=a.y, vy=-jump, hitCeiling=false, x=a.x;
    for(let i=1;i<=180;i++) {
      const t=i*dt, nx=a.x+direction*Math.min(distance,Math.max(0,t-delay)*speed);
      if(!clear(nx,bottom)) return null;
      x=nx;
      vy+=gravity*dt;
      let next=bottom+vy*dt;
      if(vy<0) {
        for(const s of nearby(x)) {
          if(x+halfWidth<=s.l+EPS || x-halfWidth>=s.r-EPS) continue;
          if(bottom-height>=s.b-EPS && next-height<s.b) {
            next=s.b+height;vy=0;hitCeiling=true;
          }
        }
      } else {
        let floor=Infinity;
        const check=s=>{
          if(x+halfWidth<=s.l+EPS || x-halfWidth>=s.r-EPS) return;
          if(bottom<=s.t+2 && next>=s.t) floor=Math.min(floor,s.t);
        };
        localSurfaces(x).forEach(check);
        if(avoidStage) stageSurfaces.forEach(check);
        if(floor!==Infinity) {
          if(!hitCeiling || Math.abs(floor-b.y)>4 || Math.abs(x-b.x)>12) return null;
          return {to:b,kind:'jump',delay,duration:t,cost:t+0.28};
        }
      }
      bottom=next;
      if(dangerous(x,bottom) || lava.some(s=>intersects({l:x-halfWidth,r:x+halfWidth,t:bottom-height,b:bottom},s))) return null;
    }
    return null;
  }
  nodes.sort((a,b)=>a.x-b.x || a.y-b.y);
  for(let i=0;i<nodes.length;i++) {
    const a=nodes[i];
    for(let j=0;j<nodes.length;j++) {
      if(i===j) continue;
      const b=nodes[j], dx=Math.abs(b.x-a.x);
      if(dx>850 || b.y-a.y < -jump*jump/(2*gravity)+3 || b.y-a.y>950) continue;
      if(walkable(a,b)) a.edges.push({to:b,kind:'walk',cost:dx/speed+0.01});
      else {
        const edge=jumpEdge(a,b);
        if(edge) a.edges.push(edge);
      }
    }
  }
  const nearest = (x,y,maxX=Infinity) => {
    let best=null, score=Infinity;
    for(const n of nodes) {
      const d=Math.abs(n.x-x)+Math.abs(n.y-y)*4;
      if(Math.abs(n.y-y)<5 && Math.abs(n.x-x)<=maxX && d<score) {best=n;score=d;}
    }
    return best;
  };
  function pathFrom(start, target) {
    if(!start||!target) return null;
    if(start===target) return [];
    const dist=new Map([[start,0]]), prev=new Map(), open=new Set([start]);
    while(open.size) {
      let n, best=Infinity;
      for(const v of open) if(dist.get(v)<best) {n=v;best=dist.get(v);}
      open.delete(n);
      if(n===target) {
        const path=[];
        while(n!==start) {const entry=prev.get(n);path.unshift(entry.edge);n=entry.from;}
        return path;
      }
      for(const edge of n.edges) {
        const d=best+edge.cost;
        if(d < (dist.get(edge.to)??Infinity)) {dist.set(edge.to,d);prev.set(edge.to,{from:n,edge});open.add(edge.to);}
      }
    }
    return null;
  }
  function graphSummary(x,y) {
    const start=nearest(x,y), visited=new Set(start?[start]:[]), queue=start?[start]:[];
    for(let i=0;i<queue.length;i++) for(const e of queue[i].edges) {
      if(!visited.has(e.to)) {visited.add(e.to);queue.push(e.to);}
    }
    const far=[...visited].sort((a,b)=>Math.abs(a.x-level.goal.x)-Math.abs(b.x-level.goal.x))[0];
    return {nodes:nodes.length,reachable:visited.size,goal:goal&&[goal.x,goal.y],
      frontier:far&&[far.x,far.y],goalReachable:visited.has(goal)};
  }
  const goal = nearest(level.goal.x,
    surfaces.filter(s=>level.goal.x>=s.l && level.goal.x<=s.r && s.t>=level.goal.y-40)
      .sort((a,b)=>a.t-b.t)[0]?.t ?? Infinity);
  let path=[], current=null, phase='idle', elapsed=0, jumpHeld=false, launched=false;
  let previousDead=false, lastX=0, stuckMs=0, reversals=0, frames=0, trace=[];
  let dodge=null;
  let target=goal, seekCoins=false;
  function steer(scene, x, jumpDown=false, sprint=false) {
    const keys=scene.cursors, px=scene.player.x;
    keys.left.isDown=x<px-4; keys.right.isDown=x>px+4;
    keys.up.isDown=false; keys.down.isDown=false;
    scene.jumpKey.isDown=jumpDown; scene.runKey.isDown=sprint;
    scene.shootKey.isDown=!!scene.isPlayerFire;
  }
  function replan(scene, alternate=false) {
    const body=scene.player.body;
    current=nearest(scene.player.x, body.bottom, 45);
    if(!current && body.enable && (body.blocked.down || body.touching.down)) {
      // Movers and newly revealed platforms are not part of the static graph.
      // Connect the actual supported position to the permanent route.
      current={x:scene.player.x,y:body.bottom,edges:[]};
      for(const n of nodes) {
        const dx=Math.abs(n.x-current.x), dy=n.y-current.y;
        if(dx>850 || dy < -jump*jump/(2*gravity)+3 || dy>950) continue;
        if(walkable(current,n)) current.edges.push({to:n,kind:'walk',cost:dx/speed+0.01});
        else {
          const onStage=stageSurfaces.some(s=>Math.abs(s.t-current.y)<5 && current.x>s.l-15 && current.x<s.r+15);
          const edge=jumpEdge(current,n,onStage);
          if(edge) current.edges.push(edge);
        }
      }
    }
    if(!current) return false;
    target=goal;
    const need=(level.coinGoal||0)-scene.coinCount;
    if(need>0 && (seekCoins || Math.abs(scene.player.x-level.goal.x)<160)) {
      let best=Infinity, bestPath=null, bestTarget=null;
      for(const coin of scene.coins.getChildren()) {
        if(!coin.active || !coin.body?.enable) continue;
        const floor=surfaces.filter(s=>coin.x>s.l+10 && coin.x<s.r-10 && s.t>=coin.y-20 && s.t<coin.y+160)
          .sort((a,b)=>a.t-b.t)[0];
        if(!floor) continue;
        const n=nearest(coin.x,floor.t);
        if(!n || n===current) continue;
        const p=pathFrom(current,n);
        if(!p) continue;
        const cost=p.reduce((sum,e)=>sum+e.cost,0) + (coin.x<scene.player.x ? 0.5:0);
        if(cost<best) {best=cost;bestPath=p;bestTarget=n;}
      }
      if(bestPath) {path=bestPath;target=bestTarget;phase='approach';return true;}
    }
    const p=pathFrom(current, target);
    if(!p) {path=[];phase='failed';return false;}
    path=p; phase='approach'; return true;
  }

  // Predict a short manoeuvre with the same direct controls and gravity as
  // the game. Unlike the long-range graph, head bumps and side walls are
  // resolved here, so a short jump can still work under a low ceiling.
  function predictDodge(scene, threats, control, direction, seconds=0.95) {
    const body=scene.player.body, hw=body.halfWidth || 11, h=body.height || 32;
    let x=scene.player.x, bottom=body.bottom, vy=body.velocity.y;
    let cut=false, hit=false, safeTime=0, landed=false, grounded=false;
    const origin=x, dt=1/60;
    const bounds=(cx,cy)=>({l:cx-hw+0.5,r:cx+hw-0.5,t:cy-h+0.5,b:cy-0.5});
    for(let i=1;i<=Math.ceil(seconds/dt);i++) {
      const t=i*dt, moving=t>control.delay;
      let dir=moving ? direction : (control.back ? -direction : 0);
      if(control.still) dir=0;
      if(moving && control.targetX!==undefined && (control.targetX-x)*direction<=3) dir=0;
      const nx=x+dir*speed*dt;
      const local=nearby(nx);
      if(!local.some(s=>intersects(bounds(nx,bottom),s))) x=nx;
      const holding=t>control.jumpAt && t<=control.jumpAt+control.hold;
      if(i===1 && holding) vy=-jump;
      else if(t>control.jumpAt && t-dt<=control.jumpAt) vy=-jump;
      if(!holding && vy<0 && t>control.jumpAt+control.hold && !cut) {
        vy=Math.max(vy,-360); cut=true;
      }
      vy+=gravity*dt;
      let next=bottom+vy*dt;
      if(vy<0) {
        for(const s of local) {
          if(x+hw<=s.l+EPS || x-hw>=s.r-EPS) continue;
          if(bottom-h>=s.b-EPS && next-h<s.b) {next=s.b+h;vy=0;}
        }
      } else {
        grounded=false;
        for(const s of localSurfaces(x)) {
          if(x+hw<=s.l+EPS || x-hw>=s.r-EPS) continue;
          if(bottom<=s.t+2 && next>=s.t && s.t<next+EPS) {
            next=Math.min(next,s.t);vy=0;landed=true;grounded=true;
          }
        }
      }
      bottom=next;
      const box=bounds(x,bottom);
      if(spikes.some(s=>intersects(box,s)) || lava.some(s=>intersects(box,s)) ||
         bottom>level.height+70) break;
      for(const e of threats) {
        const eb=e.body, ex=eb.x+(eb.velocity?.x||0)*t, ey=eb.y+(eb.velocity?.y||0)*t;
        const pad=12;
        const other={l:ex-pad,r:ex+eb.width+pad,t:ey-pad,b:ey+eb.height+pad};
        if(intersects(box,other)) {hit=true;break;}
      }
      if(hit) break;
      safeTime=t;
    }
    return {safeTime, progress:(x-origin)*direction, landed, grounded, x, bottom, hit};
  }
  function tryDodge(scene, direction, willJump, targetX) {
    if (options.avoidEnemies === false) return false;
    const p=scene.player, body=p.body;
    if(!direction || scene.isInvincible) return false;
    const threats=[scene.enemies,scene.bossProjectiles,scene.fallingHazards]
      .flatMap(g=>g?.getChildren?.()||[])
      .filter(e=>e.active && e.body?.enable && !e.getData?.('defeated') &&
        Math.abs(e.x-p.x)<(willJump?520:300) && Math.abs(e.y-p.y)<300);
    if(!threats.length) return false;
    const normal={delay:0,jumpAt:willJump ? 0 : Infinity,hold:1,back:false,still:false,
      targetX:willJump ? targetX : undefined};
    const baseline=predictDodge(scene,threats,normal,direction,willJump?1.15:0.65);
    if(!baseline.hit) return false;
    const candidates=[];
    for(const hold of [0.14,0.25,0.45,1.1]) {
      for(const [delay,back] of [[0,false],[0.12,false],[0.24,false],[0.36,false],[0.18,true]]) {
        candidates.push({delay,jumpAt:0,hold,back,still:false});
      }
    }
    for(const delay of [0.15,0.3,0.45,0.6]) {
      candidates.push({delay,jumpAt:delay,hold:0.35,back:false,still:false});
    }
    for(const delay of [0.15,0.3,0.45]) {
      candidates.push({delay,jumpAt:Infinity,hold:0,back:false,still:false});
    }
    const endpoints=nodes.filter(n=>(n.x-p.x)*direction>65 && (n.x-p.x)*direction<290 &&
      n.y-body.bottom>=-195 && n.y-body.bottom<180)
      .sort((a,b)=>Math.abs(a.x-p.x-direction*185)-Math.abs(b.x-p.x-direction*185))
      .slice(0,5);
    let best=null, bestScore=-Infinity;
    for(const endpoint of endpoints) for(const base of candidates) {
      const control={...base,targetX:endpoint.x};
      const result=predictDodge(scene,threats,control,direction,1.15);
      // Never choose a dodge that ends in a pit or on the wrong surface.
      if(result.safeTime<1.13 || !result.grounded || Math.abs(result.bottom-endpoint.y)>5 ||
        Math.abs(result.x-endpoint.x)>15) continue;
      const score=result.progress - control.delay*15 - Math.abs(endpoint.y-body.bottom)*0.15;
      if(score>bestScore) {bestScore=score;best=control;}
    }
    if(!best) return false;
    dodge={...best,direction,elapsed:0,launched:false};
    phase='dodge';
    const firstJump=best.jumpAt===0;
    jumpHeld=firstJump;
    steer(scene,p.x+direction*(best.back?-100:best.delay?0:100),firstJump);
    return true;
  }
  return {
    graphSummary,
    tick(scene,dt) {
      frames++;
      const p=scene.player, body=p?.body;
      if(!body) return;
      if(scene.isDead || scene.isTransitioning) {steer(scene,p.x,false); previousDead=true;return;}
      if(previousDead) {phase='idle';path=[];previousDead=false;stuckMs=0;}
      const grounded=body.blocked.down || body.touching.down;
      if(!grounded && phase==='idle') {
        const dir=Math.sign((target?.x??level.goal.x)-p.x) || 1;
        const ahead=path.find(e=>(e.to.x-p.x)*dir>30);
        steer(scene,ahead?.to.x ?? (p.x+dir*90),false);return;
      }
      if(phase==='idle' || phase==='failed') {
        if(!grounded) {steer(scene,p.x);return;}
        if(!replan(scene)) {steer(scene,p.x);return;}
      }
      if(frames%60===0) {trace.push([Math.round(p.x), Math.round(body.bottom),phase]); if(trace.length>16)trace.shift();}
      if(Math.abs(p.x-lastX)<0.3 && grounded) stuckMs+=dt; else stuckMs=0;
      lastX=p.x;
      if(stuckMs>1500) {
        seekCoins=!!level.coinGoal; phase='idle';stuckMs=0;reversals++;
        if(reversals>15) {steer(scene,p.x);return;}
      }
      if(phase==='dodge') {
        dodge.elapsed+=dt/1000;
        if(!grounded) dodge.launched=true;
        const done=(dodge.launched && grounded && body.velocity.y>=0) || dodge.elapsed>1.3;
        if(done) {phase='idle';jumpHeld=false;dodge=null;steer(scene,p.x,false);return;}
        let dir=dodge.elapsed<dodge.delay ? (dodge.back?-dodge.direction:0) : dodge.direction;
        if(dodge.elapsed>=dodge.delay && (dodge.targetX-p.x)*dodge.direction<=3) dir=0;
        const down=dodge.elapsed>=dodge.jumpAt && dodge.elapsed<dodge.jumpAt+dodge.hold;
        steer(scene,p.x+dir*100,down);
        return;
      }
      if(grounded && (phase==='walk' || phase==='approach') && path.length) {
        const next=phase==='walk'?current:path[0].to;
        const dir=Math.sign(next.x-p.x);
        const willJump=phase==='approach' && path[0].kind==='jump' && Math.abs(p.x-current.x)<=12;
        if(tryDodge(scene,dir,willJump,next.x)) return;
      }
      if(phase==='approach') {
        if(!grounded) {steer(scene,p.x,false);return;}
        if(!current || Math.abs(body.bottom-current.y)>5) {phase='idle';return;}
        if(Math.abs(p.x-current.x)>12) {steer(scene,current.x);return;}
        if(!path.length) {
          if(target!==goal) {seekCoins=true;phase='idle';}
          else if(level.coinGoal && scene.coinCount<level.coinGoal) {seekCoins=true;phase='idle';}
          steer(scene,level.goal.x);return;
        }
        const edge=path[0];
        if(edge.kind==='walk') {
          current=edge.to;path.shift();phase='walk';target=target;
          steer(scene,current.x);return;
        }
        if(jumpHeld) {jumpHeld=false;steer(scene,p.x,false);return;}
        phase='jump';elapsed=0;launched=false;jumpHeld=true;
        steer(scene,edge.delay>0?p.x:edge.to.x,true);return;
      }
      if(phase==='walk') {
        if(!grounded) {phase='idle';steer(scene,current.x+Math.sign(current.x-p.x || 1)*120);return;}
        if(Math.abs(p.x-current.x)<=12) {phase='approach';steer(scene,p.x);return;}
        steer(scene,current.x);return;
      }
      if(phase==='jump') {
        const edge=path[0]; elapsed+=dt;
        if(!grounded) launched=true;
        if(launched && grounded && body.velocity.y>=0) {
          jumpHeld=false;
          if(Math.abs(body.bottom-edge.to.y)<7 && Math.abs(p.x-edge.to.x)<30) {
            current=edge.to;path.shift();phase='approach';
          } else phase='idle';
          steer(scene,p.x,false);return;
        }
        if(elapsed>3500) {phase='idle';jumpHeld=false;steer(scene,p.x,false);return;}
        steer(scene,elapsed/1000<edge.delay?p.x:edge.to.x,true);return;
      }
    },
    debug:()=>({phase, current:current&&[current.x,current.y],target:target&&[target.x,target.y],
      path:path.slice(0,5).map(e=>[e.kind,e.to.x,e.to.y]),reversals,trace,frames,nodes:nodes.length}),
  };
}
