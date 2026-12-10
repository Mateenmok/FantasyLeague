import * as T from '../studio/vendor/three.js';
import { makeBody, makeHead, shadow } from '../studio/model.js';

// Per-player pose and gait. The caller owns position and input.
export function createPlayer(appearance) {
  const root=new T.Group(), model=new T.Group(), body=makeBody(appearance), head=makeHead(appearance);
  model.add(body,head); root.add(shadow(),model);
  let stride=0;
  return {
    root,
    pose(time,dt,dx,dz,reduced) {
      const moving=dx!==0 || dz!==0;
      if(moving) {
        const angle=Math.atan2(dx,dz)-model.rotation.y;
        model.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*Math.min(1,dt*14);
        stride+=dt*10;
      }
      const swing=moving?Math.sin(stride):0;
      body.userData.feet.forEach((foot,i)=>{const phase=i?-swing:swing;foot.position.z=phase*.15;foot.position.y=Math.max(0,phase)*.07;});
      body.userData.arms.forEach((arm,i)=>{arm.rotation.x=(i?swing:-swing)*.31;});
      head.position.y=2.3+(reduced?0:moving?Math.abs(swing)*.055:Math.sin(time*2)*.018);
      head.rotation.z=reduced?0:Math.sin(time*1.2)*.016;
      head.userData.blink(!reduced && time%4.8>4.65);
    }
  };
}
