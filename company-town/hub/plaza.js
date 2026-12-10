import { parcels, venues, infill, squares, avenueLights, streetTrees, outposts } from './parcels.js';
export { parcels, venues };
export const lots = [...venues,...parcels];
export const planters = [{x:-6.8,z:.6},{x:6.8,z:.6},{x:-15.3,z:11.2},{x:-21.5,z:11.2},{x:19.8,z:-7}];
export const lamps = [[-14,5.8],[14,7],[-5,-9.8],[5,-10],[-24,6],[-9,13],[8,13],[24,6],[23.9,-4],...avenueLights];
export const bounds = { x:113, north:-71, south:68 };
export const bridge = { z:20, width:4.6, end:22, crest:12, rise:3.1, quay:15 };
export const canalSpur={width:4.4,crest:27,end:39};
export const terraceTables = [[12,7.9],[16.2,8.6],[20.3,8.6]];
export const freight = [[-25,-1.4],[-23.1,-1.6],[-24.8,.45]];
export const courtClock = { x:-18.5, z:10.45 };
export const signposts = [[-7.3,9.8],[21.3,10.8]];
const furniture=outposts.map(prop=>{
  const lot=lots.find(l=>l.id===prop.lot),p=fromLot(lot,prop.x,prop.z);
  return {...p,angle:lot.angle,w:prop.kind==='menu'?.7:2.9,d:prop.kind==='menu'?.55:1.75,h:1.9};
});
const obstacles=[...lots,...infill,...furniture];
const radius = .65;

// The promenade crosses an open street. The two elevations have separate walkable surfaces.
export const skyway={x:27,z:-43,end:21,crest:12,width:4.6,rise:5.2};
export function skyHeight(z){
  return skyway.rise * Math.max(0,Math.min(1,(skyway.end-Math.abs(z-skyway.z))/(skyway.end-skyway.crest)));
}
export function onSkyway(x,z){
  return Math.abs(x-skyway.x)<=skyway.width/2-radius && Math.abs(z-skyway.z)<=skyway.end;
}
export function groundHeight(x,z,level='street') {
  if(level==='skyway')return skyHeight(z);
  if(Math.abs(x)<=canalSpur.width/2 && z>bridge.z && z<canalSpur.end)
    return bridge.rise*Math.min(1,(canalSpur.end-z)/(canalSpur.end-canalSpur.crest));
  if (Math.abs(z - bridge.z) > bridge.width / 2) return 0;
  return bridge.rise * Math.max(0, Math.min(1, (bridge.end - Math.abs(x)) / (bridge.end - bridge.crest)));
}

// Steepen the camera on the quay just enough to see the GM's shoes over the near handrail.
export function quayCamera(x,z) {
  if (Math.abs(x) > bridge.end || z > bridge.quay) return 0;
  const gap = bridge.z - bridge.width / 2 - z;
  const slope = (groundHeight(x,bridge.z) + 1.55) / gap;
  return Math.max(0, Math.min(1, (14.3*slope - 8.55) / (4.5 + 5.0*slope)));
}

export function districtName(x,z) {
  const front=nearestDoor(x,z);if(front?.quarter)return front.quarter;
  if(Math.abs(x)<=canalSpur.width/2 && z>bridge.z && z<canalSpur.end)return 'Canal Walk';
  if(Math.abs(x)<=bridge.end+3 && z>=bridge.quay && z<=25)return 'Canal Walk';
  if(x < -27 || z>27 && x<0)return z>0?'Crown Avenue':'Freight Street';
  if(x>27 || z>27 && x>=0)return z>=0?'Ditto Terrace':'Neon Promenade';
  if(z < -19)return x>=15?'Neon Promenade':'Exchange Plaza';
  if (x < -12 && z > 5) return 'Foundry Court';
  if (x < -15) return 'Freight Street';
  if (x > 9 && z > 4) return 'Ditto Terrace';
  if (z > 11.5) return 'Canal Quay';
  return 'Exchange Plaza';
}
export function fromLot(lot,x,z) {
  return {x:lot.x+x*Math.cos(lot.angle)+z*Math.sin(lot.angle), z:lot.z+z*Math.cos(lot.angle)-x*Math.sin(lot.angle)};
}
export function entrance(lot) { return fromLot(lot,0,lot.d/2+.95); }
export function nearestDoor(x,z) {
  let nearest=null, best=2.85;
  for(const lot of lots) {
    if(lot.reserved)continue;
    const door=entrance(lot), distance=Math.hypot(x-door.x,z-door.z);
    if(distance<best){nearest=lot;best=distance;}
  }
  return nearest;
}
export function walkable(x,z,level='street') {
  if(level==='skyway')return onSkyway(x,z);
  const along=Math.abs(z-skyway.z),across=Math.abs(x-skyway.x);
  if(across<skyway.width/2+radius && along<skyway.end-.28 && along>skyway.crest-.5)return false;
  if(across<.65+radius && Math.abs(along-11)<.7+radius)return false;
  if(Math.abs(z+18)<.7+radius && [-25,-17,-9,-1,7,15,23].some(px=>Math.abs(px-x)<.425+radius))return false;
  // The branch leaves a gap in the deck railing and descends on a solid embankment to the southern circuit.
  if(z>=bridge.z && z<canalSpur.end){
    if(Math.abs(x)<=canalSpur.width/2-radius)return true;
    if(z>bridge.z+bridge.width/2-radius && z<canalSpur.end-.28 && Math.abs(x)<canalSpur.width/2+radius)return false;
  }
  // The canal has a continuous north parapet. The bridge is entered at its two ends.
  if (Math.abs(x) < bridge.end + radius && z > bridge.quay - radius && z<25+radius &&
      Math.abs(z - bridge.z) > bridge.width / 2 - radius - .10) return false;
  if(squares.some(([sx,sz])=>Math.abs(x-sx)<2.9+radius && Math.abs(z-sz)<1.6+radius))return false;
  if(streetTrees.some(([tx,tz])=>Math.abs(x-tx)<.94+radius && Math.abs(z-tz)<.80+radius))return false;
  if (terraceTables.some(([tx,tz]) => Math.hypot(x-tx,z-tz) < 1.12 + radius)) return false;
  if (freight.some(([px,pz]) => Math.abs(x-px) < .82+radius && Math.abs(z-pz) < .75+radius)) return false;
  if (Math.hypot(x-courtClock.x,z-courtClock.z) < .96+radius) return false;
  if (signposts.some(([sx,sz]) => Math.hypot(x-sx,z-sz) < .18 + radius)) return false;
  if(Math.abs(x)>bounds.x-radius || z<bounds.north+radius || z>bounds.south-radius) return false;
  if (lamps.some(([lx,lz])=>Math.hypot(x-lx,z-lz)<radius+.13)) return false;
  if (planters.some(p=>Math.hypot(Math.max(0,Math.abs(x-p.x)-1.2),Math.max(0,Math.abs(z-p.z)-.75))<radius)) return false;
  return obstacles.every(lot=>{
    const dx=x-lot.x, dz=z-lot.z, c=Math.cos(lot.angle), s=Math.sin(lot.angle);
    const edgeX=Math.max(0,Math.abs(dx*c-dz*s)-lot.w/2);
    const edgeZ=Math.max(0,Math.abs(dx*s+dz*c)-lot.d/2);
    return Math.hypot(edgeX,edgeZ)>=radius;
  });
}
export function step(position,dx,dz) {
  // Substeps keep a fast frame or diagonal corner from tunnelling through a facade.
  const slices=Math.ceil(Math.hypot(dx,dz)/.25);
  for(let i=0;i<slices;i++){
    function advance(x,z) {
      let level=position.level || 'street';
      const along=Math.abs(z-skyway.z);
      if(level==='skyway' && along>=skyway.end)level='street';
      else if(level==='street' && onSkyway(x,z) && along>skyway.end-.5)level='skyway';
      if(!walkable(x,z,level))return;
      position.x=x;position.z=z;position.level=level;
    }
    advance(position.x+dx/slices,position.z);
    advance(position.x,position.z+dz/slices);
  }
  position.y = groundHeight(position.x,position.z,position.level);
}

// The clock and the two terrace parasols can also pass between the GM and camera.
const cameraBlockers = [...obstacles,
  {x:skyway.x,z:skyway.z,w:skyway.width,d:skyway.crest*2,base:skyway.rise-.35,h:.38,angle:0},
  ...streetTrees.map(([x,z])=>({x,z,w:2.8,d:2.8,h:1.9,base:2.3,angle:0})),
  { ...courtClock, w:1.83, d:.7, h:1.85, base:3.59, angle:0 },
  ...[terraceTables[0],terraceTables[2]].map(([x,z])=>({x,z,w:2.65,d:2.65,base:2.99,h:.52,angle:0}))
];

export function clearSight(focus,desired) {
  // Clip the camera boom against each rotated building slab before it can hide the character.
  let fraction=1;
  for(const lot of cameraBlockers){
    const c=Math.cos(lot.angle),s=Math.sin(lot.angle);
    const x=focus.x-lot.x,z=focus.z-lot.z,dx=desired.x-focus.x,dz=desired.z-focus.z;
    const axes=[[x*c-z*s,dx*c-dz*s,lot.w/2+.15],[x*s+z*c,dx*s+dz*c,lot.d/2+.15],[focus.y-(lot.base || 0)-lot.h/2,desired.y-focus.y,lot.h/2+.18]];
    let near=0,far=1;
    for(const [origin,delta,radius] of axes){
      if(Math.abs(delta)<.00001){if(Math.abs(origin)>radius){far=-1;break;}continue;}
      const a=(-radius-origin)/delta,b=(radius-origin)/delta;
      near=Math.max(near,Math.min(a,b));far=Math.min(far,Math.max(a,b));
    }
    if(near<=far && near>0) fraction=Math.min(fraction,Math.max(.07,near-.025));
  }
  return fraction;
}

export function landing(x,z,height,occupied=[]) {
  if(![x,z,height].every(Number.isFinite))return null;
  const level=onSkyway(x,z) && Math.abs(height-skyHeight(z))<.26?'skyway':'street';
  const y=groundHeight(x,z,level);
  if(Math.abs(height-y)>.27 || !walkable(x,z,level))return null;
  if(occupied.some(p=>Math.abs(p.y-y)<3.5 && Math.hypot(p.x-x,p.z-z)<1.25))return null;
  return {x,y,z,level};
}
export function arrival(id){
  if(id==='plaza')return {x:0,y:0,z:4.6,level:'street'};
  const lot=lots.find(l=>l.id===id && !l.reserved);
  if(!lot)return null;
  const p=entrance(lot);
  return landing(p.x,p.z,groundHeight(p.x,p.z));
}
