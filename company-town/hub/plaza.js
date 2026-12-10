// The door, sign, footprint and approach marker all use the same local axes.
export const lots = [
  { id:'draft', name:'Draft Exchange', x:0, z:-10.5, w:7.4, d:5, h:10, angle:0, neon:'#ff9654' },
  { id:'hq', name:'Corporate HQ', x:-8.6, z:-9.1, w:6.8, d:5, h:7, angle:.22, neon:'#eac277' },
  { id:'board', name:'League Broadcast', x:8.7, z:-9, w:7.2, d:4.7, h:6.8, angle:-.23, neon:'#68e3df' },
  { id:'studio', name:'The North Fake', x:-12.9, z:1.5, w:7.6, d:4.8, h:5.6, angle:1.04, neon:'#cd7dff', brand:'the-north-fake' },
  { id:'cafe', name:'Dunkin’ Ditto’s', x:12.8, z:1.6, w:7.6, d:4.6, h:5, angle:-1.04, neon:'#ff67ae', brand:'dunkin-dittos' },
];
export const planters = [{x:-6.8,z:.6},{x:6.8,z:.6}];
export const lamps = [[-14,7],[14,7],[-5,-9.8],[5,-10]];
export const bounds = { x:15.2, north:-11.1, south:9.9 };
export function fromLot(lot,x,z) {
  return {x:lot.x+x*Math.cos(lot.angle)+z*Math.sin(lot.angle), z:lot.z+z*Math.cos(lot.angle)-x*Math.sin(lot.angle)};
}
export function entrance(lot) { return fromLot(lot,0,lot.d/2+.95); }
export function nearestDoor(x,z) {
  let nearest=null, best=2.85;
  for(const lot of lots) {
    const door=entrance(lot), distance=Math.hypot(x-door.x,z-door.z);
    if(distance<best){nearest=lot;best=distance;}
  }
  return nearest;
}
export function walkable(x,z) {
  const radius=.65;
  if(Math.abs(x)>bounds.x-radius || z<bounds.north+radius || z>bounds.south-radius) return false;
  if (lamps.some(([lx,lz])=>Math.hypot(x-lx,z-lz)<radius+.13)) return false;
  if (planters.some(p=>Math.hypot(Math.max(0,Math.abs(x-p.x)-1.2),Math.max(0,Math.abs(z-p.z)-.75))<radius)) return false;
  return lots.every(lot=>{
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
    if(walkable(position.x+dx/slices,position.z)) position.x+=dx/slices;
    if(walkable(position.x,position.z+dz/slices)) position.z+=dz/slices;
  }
}

export function clearSight(focus,desired) {
  // Clip the camera boom against each rotated building slab before it can hide the character.
  let fraction=1;
  for(const lot of lots){
    const c=Math.cos(lot.angle),s=Math.sin(lot.angle);
    const x=focus.x-lot.x,z=focus.z-lot.z,dx=desired.x-focus.x,dz=desired.z-focus.z;
    const axes=[[x*c-z*s,dx*c-dz*s,lot.w/2+.15],[x*s+z*c,dx*s+dz*c,lot.d/2+.15],[focus.y-lot.h/2,desired.y-focus.y,lot.h/2+.18]];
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
