const assert = require('node:assert/strict');

(async () => {
  const { newMotion, move, footstep, strideLength, walkSpeed } = await import('../company-town/hub/locomotion.js');
  const { step, walkable, groundHeight, bridge, districtName, quayCamera, entrance, lots, clearSight } = await import('../company-town/hub/plaza.js');
  const dt = 1/120;
  const start = () => ({ state:newMotion(), p:{x:0,y:0,z:5} });
  function travel(actor,x,z,frames) {
    for(let i=0;i<frames;i++)move(actor.state,actor.p,x,z,dt,step);
  }
  const forward=start(), diagonal=start();
  travel(forward,0,-1,1);
  assert.ok(forward.state.speed>0 && forward.state.speed<walkSpeed*.12);
  travel(forward,0,-1,119);travel(diagonal,1,-1,120);
  const travelled=5-forward.p.z;
  assert.ok(Math.abs(travelled-Math.hypot(diagonal.p.x,diagonal.p.z-5))<1e-6);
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
  for(const [x,z] of [[0,14.2],[14.5,13.0],[-17,12.5]]){
    const tilt=quayCamera(x,z);
    const lineY=(8.55+4.5*tilt)/(14.3-5*tilt)*(bridge.z-bridge.width/2-z);
    assert.ok(lineY>=groundHeight(x,bridge.z)+1.04,'Camera clears the bridge handrail');
  }
  assert.equal(quayCamera(0,bridge.z),0);
  const ramp={x:24,y:0,z:bridge.z};
  step(ramp,-13,0);assert.equal(ramp.y,bridge.rise);
  step(ramp,0,-8);assert.equal(ramp.y,bridge.rise);assert.ok(ramp.z>bridge.z-bridge.width/2);
  assert.ok(!walkable(0,bridge.quay+1));assert.equal(groundHeight(17,bridge.z),bridge.rise/2);
  // Traverse a closed circuit, including both ramp ends, then visit the original plaza.
  const walker={x:0,y:0,z:5};
  const route=[[-9,9],[-10,12],[-12,14],[-24,14],[-24,20],[0,20],[24,20],[24,13],[9,12],[0,7],[0,5]];
  for(const [x,z] of route){
    step(walker,x-walker.x,z-walker.z);
    assert.ok(Math.hypot(walker.x-x,walker.z-z)<.01,'Blocked route to '+x+', '+z);
  }
  for(const lot of lots)assert.ok(walkable(entrance(lot).x,entrance(lot).z));
  assert.equal(districtName(-20,9),'Foundry Court');assert.equal(districtName(-20,1),'Freight Street');
  assert.equal(districtName(14,7),'Ditto Terrace');assert.equal(districtName(0,20),'Canal Walk');
  assert.ok(clearSight({x:0,y:1.65,z:-13.8},{x:0,y:8.5,z:1})<1);
  console.log('Passed acceleration, diagonal speed, turns, repeated stops, ground contact, blocked gait, ramps, route loop and camera clearance.');
})().catch(error=>{console.error(error);process.exitCode=1;});
