const assert = require('node:assert/strict');

(async () => {
  const { newMotion, move, footstep, strideLength, walkSpeed } = await import('../company-town/hub/locomotion.js');
  const { step, halfSize } = await import('../company-town/hub/walking-area.js');
  const dt = 1/120;
  const start = () => ({ state:newMotion(), p:{x:0,y:0,z:0} });
  function travel(actor,x,z,frames) {
    for(let i=0;i<frames;i++)move(actor.state,actor.p,x,z,dt,step);
  }
  const forward=start(), diagonal=start();
  travel(forward,0,-1,1);
  assert.ok(forward.state.speed>0 && forward.state.speed<walkSpeed*.12);
  travel(forward,0,-1,119);travel(diagonal,1,-1,120);
  const travelled=-forward.p.z;
  assert.ok(Math.abs(travelled-Math.hypot(diagonal.p.x,diagonal.p.z))<1e-6);
  assert.ok(Math.abs(forward.state.phase-(.25+travelled/strideLength)%1)<1e-6);
  assert.ok(Math.abs(Math.cos(forward.state.facing)+1)<.001);
  const beforeTurn=forward.state.facing;travel(forward,0,1,1);
  assert.ok(Math.abs(forward.state.facing-beforeTurn)<.16);
  travel(forward,0,1,57);assert.ok(forward.state.vz>4 && Math.cos(forward.state.facing)>.90);
  for(let n=0;n<5;n++){
    travel(forward,1,0,24);const beforeStop=forward.p.x;
    travel(forward,0,0,95);
    assert.ok(forward.p.x-beforeStop>0 && forward.p.x-beforeStop<.35);
    assert.equal(forward.state.speed,0);assert.equal(forward.state.blend,0);
  }
  const wall=start();travel(wall,0,-1,650);const phase=wall.state.phase;
  travel(wall,0,-1,50);
  assert.equal(wall.state.phase,phase);assert.equal(wall.state.speed,0);
  // During stance the sole moves back by exactly the distance the player moves forward.
  assert.ok(Math.abs((footstep(.15).z-footstep(.31).z)-.16*strideLength)<1e-9);
  assert.equal(footstep(.25).lift,0);assert.ok(footstep(.75).lift>.2);
  const limit=halfSize-.65;
  for(const x of [-1,0,1])for(const z of [-1,0,1]){
    const p=start().p;
    step(p,x*100,z*100);
    assert.deepEqual(p,{x:x*limit,y:0,z:z*limit});
    step(p,x*100,z*100);
    assert.deepEqual(p,{x:x*limit,y:0,z:z*limit});
  }
  const edge={x:limit,y:0,z:0};step(edge,2,1);
  assert.deepEqual(edge,{x:limit,y:0,z:1});
  console.log('Passed starts, stops, turns, diagonal speed, ground contact, all square boundaries, and sliding along an edge.');
})().catch(error=>{console.error(error);process.exitCode=1;});
