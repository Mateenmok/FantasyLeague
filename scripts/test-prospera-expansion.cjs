const assert = require('node:assert/strict');

(async () => {
  const {parcels,venues,lots,bounds,arrival,entrance,landing,walkable,step,skyway,bridge,canalSpur,groundHeight}=await import('../company-town/hub/plaza.js');
  const {payout}=await import('../company-town/hub/club.js');
  const {move,newMotion}=await import('../company-town/hub/locomotion.js');
  assert.equal(parcels.length,16);assert.equal(parcels.filter(l=>l.reserved).length,4);
  assert.equal(new Set(lots.map(l=>l.id)).size,21);
  for(const quarter of new Set(parcels.map(l=>l.quarter))){
    assert.equal(parcels.filter(l=>l.quarter===quarter && !l.reserved).length,3);
  }
  for(const lot of parcels.filter(l=>l.reserved))assert.equal(arrival(lot.id),null);
  // Flood the actual collision map at walking height; each doorway has to connect to the plaza.
  const start=[0,5],seen=new Set(['0,5']),frontier=[start];
  for(let i=0;i<frontier.length;i++){
    const [x,z]=frontier[i];
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const px=x+dx,pz=z+dz,key=px+','+pz;
      if(!seen.has(key)&&walkable(px,pz)&&walkable(x+dx*.5,z+dz*.5)){seen.add(key);frontier.push([px,pz]);}
    }
  }
  for(const lot of lots){
    const p=entrance(lot);
    assert.ok(frontier.some(([x,z])=>Math.hypot(x-p.x,z-p.z)<1.6),lot.name);
    if(!lot.reserved)assert.ok(arrival(lot.id));
    assert.equal(landing(lot.x,lot.z,lot.h),null);
  }
  assert.equal(venues.length,5);
  assert.equal(landing(bounds.x+5,0,0),null);
  assert.equal(landing(0,5,0,[{x:0,z:5,y:0}]),null);
  assert.equal(landing(0,bridge.z,0),null);
  assert.equal(landing(0,bridge.z,groundHeight(0,bridge.z)).y,bridge.rise);
  const south={x:0,z:bridge.z,y:bridge.rise};step(south,0,canalSpur.end+1-bridge.z);
  assert.equal(south.z,canalSpur.end+1);assert.equal(south.y,0);
  step(south,0,bridge.z-south.z);assert.equal(south.y,bridge.rise);
  const {x,z,end,rise,width}=skyway;
  assert.equal(landing(x,z,0).level,'street');assert.equal(landing(x,z,rise).level,'skyway');
  assert.equal(landing(x,z,1.9),null);
  assert.equal(landing(x,z+11,0),null);
  const crossing={x,y:0,z:z+end+1};
  step(crossing,0,-end-1);assert.equal(crossing.level,'skyway');assert.ok(Math.abs(crossing.y-rise)<1e-6);
  step(crossing,width+2,0);assert.ok(crossing.x<x+width/2);
  step(crossing,0,-end-1);assert.equal(crossing.level,'street');assert.equal(crossing.y,0);
  const below={x:x-5,z,y:0};step(below,10,0);assert.ok(Math.abs(below.x-x-5)<1e-9);assert.equal(below.y,0);
  for(const hz of [30,60,144]){
    const p={x:0,y:0,z:5},m=newMotion();
    for(let f=0;f<hz;f++)move(m,p,1,0,1/hz,step);
    assert.ok(Math.abs(p.x-5.44)<.03);
  }
  const counts={};for(let a=0;a<4;a++)for(let b=0;b<4;b++)for(let c=0;c<4;c++){
    const paid=payout([a,b,c]);counts[paid]=(counts[paid]||0)+1;
  }
  assert.deepEqual(counts,{0:24,1:36,12:3,24:1});
  console.log('Passed all sixteen parcel sites and five venues, connected approaches, both skyway levels, occupied/invalid landings, three movement frame rates and all 64 slot outcomes.');
})().catch(error=>{console.error(error);process.exitCode=1;});
